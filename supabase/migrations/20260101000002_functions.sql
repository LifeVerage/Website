-- Business rules live here so they hold no matter which client calls the API.

-- ---------------------------------------------------------------- helpers
create function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = (select auth.uid()) and account_status = 'active');
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = (select auth.uid()) and role = 'admin' and account_status = 'active');
$$;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.profiles for each row execute function private.touch_updated_at();
create trigger touch before update on public.youtube_videos for each row execute function private.touch_updated_at();
create trigger touch before update on public.toolkits for each row execute function private.touch_updated_at();
create trigger touch before update on public.resources for each row execute function private.touch_updated_at();
create trigger touch before update on public.learning_quizzes for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------- profiles
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- raw_user_meta_data is user-controlled: only display fields are read from it, never a role.
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, coalesce(new.email, ''),
          left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 120),
          case when new.raw_user_meta_data ->> 'avatar_url' ~ '^https://' then new.raw_user_meta_data ->> 'avatar_url' end)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.sync_user_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function private.sync_user_email();

-- Signed-in callers can only reach role/status through an admin, and never on their own row.
create function private.guard_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    return new; -- server key or direct SQL
  end if;
  if new.id <> old.id or new.created_at <> old.created_at then
    raise exception 'immutable profile field' using errcode = '42501';
  end if;
  if new.role <> old.role or new.account_status <> old.account_status then
    if not public.is_admin() then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    if old.id = (select auth.uid()) then
      raise exception 'admins cannot change their own role or status' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger guard_profile before update on public.profiles
  for each row execute function private.guard_profile();

-- ---------------------------------------------------------------- access
-- Grants access when the toolkit's unlock rule is met. An existing grant (even an expired one,
-- i.e. revoked by an admin) is never overwritten.
create function private.evaluate_access(p_user uuid, p_toolkit uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  t public.toolkits;
  q public.learning_quizzes;
  g public.access_grants;
  reason text;
begin
  select * into g from public.access_grants where user_id = p_user and toolkit_id = p_toolkit;
  if found then
    return g.expires_at is null or g.expires_at > now();
  end if;

  select * into t from public.toolkits where id = p_toolkit and is_published;
  if not found then return false; end if;

  if t.unlock_rule = 'signed_in' then
    reason := 'signed_in';
  else
    if not exists (select 1 from public.watch_progress
                   where user_id = p_user and video_id = t.video_id and milestone_completed) then
      return false;
    end if;
    reason := 'milestone';
    select * into q from public.learning_quizzes where toolkit_id = t.id and is_active;
    if found then
      if not exists (select 1 from public.quiz_attempts
                     where user_id = p_user and quiz_id = q.id and passed) then
        return false;
      end if;
      reason := 'milestone_and_quiz';
    end if;
  end if;

  insert into public.access_grants (user_id, toolkit_id, grant_reason)
  values (p_user, p_toolkit, reason) on conflict (user_id, toolkit_id) do nothing;
  return true;
end $$;

create function public.check_toolkit_access(p_toolkit uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_active_user() then return false; end if;
  return private.evaluate_access((select auth.uid()), p_toolkit);
end $$;

-- Server only: resolves a file path after checking the given (already authenticated) user.
create function public.authorize_download(p_user uuid, p_resource uuid)
returns table (allowed boolean, reason text, file_path text, title text, file_type text)
language plpgsql security definer set search_path = '' as $$
declare
  r public.resources;
  p public.profiles;
begin
  select * into p from public.profiles where id = p_user;
  if not found or p.account_status <> 'active' then
    return query select false, 'suspended', null::text, null::text, null::text; return;
  end if;
  select res.* into r from public.resources res join public.toolkits t on t.id = res.toolkit_id
    where res.id = p_resource and (t.is_published or p.role = 'admin');
  if not found then
    return query select false, 'not_found', null::text, null::text, null::text; return;
  end if;
  if p.role <> 'admin' and not private.evaluate_access(p_user, r.toolkit_id) then
    return query select false, 'locked', null::text, null::text, null::text; return;
  end if;
  return query select true, 'ok', r.file_path, r.title, r.file_type;
end $$;

-- ---------------------------------------------------------------- watch tracking
-- Validates one heartbeat against the server clock and the previous heartbeat.
-- Never trusts elapsed time, duration or percentages from the browser.
create function public.record_watch_heartbeat(
  p_video uuid, p_session uuid, p_position numeric, p_playing boolean, p_rate numeric default 1
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v public.youtube_videos;
  s public.watch_sessions;
  w public.watch_progress;
  ts timestamptz := clock_timestamp();
  pos numeric;
  rate numeric := least(greatest(coalesce(p_rate, 1), 0.25), 2);
  elapsed numeric;
  delta numeric;
  outcome text := 'started';
  tk uuid;
  unlocked boolean := false;
begin
  if uid is null or not public.is_active_user() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into v from public.youtube_videos where id = p_video and is_published;
  if not found then
    raise exception 'video not found' using errcode = 'P0002';
  end if;
  if p_position is null or p_position = 'NaN'::numeric or p_position < 0 or p_position > 86400 then
    raise exception 'invalid position' using errcode = '22023';
  end if;
  pos := round(least(p_position, v.duration_seconds), 2);

  insert into public.watch_progress (user_id, video_id) values (uid, v.id)
    on conflict (user_id, video_id) do nothing;
  -- Serialises all heartbeats of this user, whichever video they are for.
  perform 1 from public.profiles where id = uid for no key update;
  select * into w from public.watch_progress where user_id = uid and video_id = v.id for update;

  if p_session is null then
    -- Only one playback at a time can earn progress: a new one retires all others.
    update public.watch_sessions set session_status = 'superseded'
      where user_id = uid and session_status in ('active', 'paused');
    insert into public.watch_sessions (user_id, video_id, started_at, last_heartbeat_at, last_position_seconds, session_status)
      values (uid, v.id, ts, ts, pos, case when p_playing then 'active' else 'paused' end)
      returning * into s;
  else
    select * into s from public.watch_sessions
      where id = p_session and user_id = uid and video_id = v.id for update;
    if not found or s.session_status in ('superseded', 'ended') then
      return jsonb_build_object('outcome', 'session_closed', 'session_id', p_session,
        'valid_watched_seconds', w.valid_watched_seconds, 'progress_percentage', w.progress_percentage,
        'milestone_completed', w.milestone_completed, 'last_position_seconds', w.last_position_seconds,
        'unlocked', false);
    end if;

    elapsed := extract(epoch from ts - s.last_heartbeat_at);
    delta := pos - s.last_position_seconds;

    if s.session_status <> 'active' then
      outcome := 'resumed';        -- was paused: nothing to credit, take a new baseline
    elsif elapsed > 75 then
      outcome := 'stale';          -- too long without contact to vouch for the gap
    elsif delta <= 0 then
      outcome := 'no_progress';    -- rewound or buffering
    elsif delta > elapsed * rate * 1.1 + 0.35 then
      outcome := 'rejected_skip';  -- moved further than playback allows
    elsif s.credited_seconds + delta > extract(epoch from ts - s.started_at) * 2 + 1 then
      outcome := 'rejected_rate';  -- session as a whole is faster than 2x
    else
      outcome := 'credited';
      w.watched_ranges := w.watched_ranges + nummultirange(numrange(s.last_position_seconds, pos));
      select coalesce(sum(upper(r) - lower(r)), 0) into w.valid_watched_seconds from unnest(w.watched_ranges) r;
      s.credited_seconds := s.credited_seconds + delta;
    end if;

    update public.watch_sessions set
      last_heartbeat_at = ts, last_position_seconds = pos,
      credited_seconds = s.credited_seconds,
      rejected_heartbeats = rejected_heartbeats + (outcome like 'rejected%')::int,
      session_status = case when p_playing then 'active' else 'paused' end
    where id = s.id;
  end if;

  w.progress_percentage := least(100, round(w.valid_watched_seconds / v.duration_seconds * 100, 2));
  if not w.milestone_completed and w.valid_watched_seconds >= v.duration_seconds * 0.5 then
    w.milestone_completed := true;
    w.milestone_completed_at := ts;
  end if;
  update public.watch_progress set
    watched_ranges = w.watched_ranges, valid_watched_seconds = w.valid_watched_seconds,
    progress_percentage = w.progress_percentage, last_position_seconds = pos,
    milestone_completed = w.milestone_completed, milestone_completed_at = w.milestone_completed_at,
    updated_at = ts
  where id = w.id;

  if w.milestone_completed then
    select id into tk from public.toolkits where video_id = v.id;
    if tk is not null then unlocked := private.evaluate_access(uid, tk); end if;
  end if;

  return jsonb_build_object('outcome', outcome, 'session_id', s.id,
    'valid_watched_seconds', w.valid_watched_seconds, 'progress_percentage', w.progress_percentage,
    'milestone_completed', w.milestone_completed, 'last_position_seconds', pos, 'unlocked', unlocked);
end $$;

-- ---------------------------------------------------------------- quiz
-- Questions without the answer key.
create function public.get_toolkit_quiz(p_toolkit uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare q public.learning_quizzes;
begin
  select lq.* into q from public.learning_quizzes lq join public.toolkits t on t.id = lq.toolkit_id
    where lq.toolkit_id = p_toolkit and lq.is_active and t.is_published;
  if not found then return null; end if;
  return jsonb_build_object('id', q.id, 'passing_score', q.passing_score,
    'passed', exists (select 1 from public.quiz_attempts
                      where quiz_id = q.id and user_id = (select auth.uid()) and passed),
    'questions', (select coalesce(jsonb_agg(jsonb_build_object('question', x.e -> 'question', 'options', x.e -> 'options') order by x.n), '[]')
                  from jsonb_array_elements(q.questions) with ordinality as x(e, n)));
end $$;

create function public.submit_quiz(p_quiz uuid, p_answers integer[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  q public.learning_quizzes;
  t public.toolkits;
  total integer;
  correct integer;
  pct integer;
  ok boolean;
begin
  if uid is null or not public.is_active_user() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into q from public.learning_quizzes where id = p_quiz and is_active;
  if not found then raise exception 'quiz not found' using errcode = 'P0002'; end if;
  select * into t from public.toolkits where id = q.toolkit_id and is_published;
  if not found then raise exception 'quiz not found' using errcode = 'P0002'; end if;

  perform 1 from public.profiles where id = uid for no key update;
  if not exists (select 1 from public.watch_progress
                 where user_id = uid and video_id = t.video_id and milestone_completed) then
    return jsonb_build_object('status', 'milestone_required');
  end if;
  if (select count(*) from public.quiz_attempts
      where user_id = uid and quiz_id = q.id and created_at > now() - interval '1 hour') >= 5 then
    return jsonb_build_object('status', 'too_many_attempts');
  end if;
  total := jsonb_array_length(q.questions);
  if total = 0 or coalesce(array_length(p_answers, 1), 0) <> total then
    return jsonb_build_object('status', 'invalid_answers');
  end if;

  select count(*) into correct
    from jsonb_array_elements(q.questions) with ordinality as x(e, n)
    where (x.e ->> 'correct_index')::int = p_answers[x.n];
  pct := round(correct * 100.0 / total);
  ok := pct >= q.passing_score;
  insert into public.quiz_attempts (user_id, quiz_id, score, passed) values (uid, q.id, pct, ok);

  return jsonb_build_object('status', 'graded', 'score', pct, 'correct', correct, 'total', total,
    'passed', ok, 'unlocked', private.evaluate_access(uid, t.id),
    -- explanations only after passing, so a failed try does not leak the key
    'explanations', case when ok then (select jsonb_agg(coalesce(x.e ->> 'explanation', '') order by x.n)
      from jsonb_array_elements(q.questions) with ordinality as x(e, n)) end);
end $$;

-- ---------------------------------------------------------------- server-only utilities
create function public.consume_rate_limit(p_key text, p_limit integer, p_window_seconds integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  insert into private.rate_limits as rl (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when rl.window_start < now() - make_interval(secs => p_window_seconds) then 1 else rl.hits + 1 end,
    window_start = case when rl.window_start < now() - make_interval(secs => p_window_seconds) then now() else rl.window_start end
  returning hits into n;
  if random() < 0.01 then
    delete from private.rate_limits where window_start < now() - interval '1 day';
  end if;
  return n <= p_limit;
end $$;

create function public.count_toolkit_view(p_slug text) returns void
language sql security definer set search_path = '' as $$
  insert into public.toolkit_view_counts as c (toolkit_id, views)
  select id, 1 from public.toolkits where slug = p_slug and is_published
  on conflict (toolkit_id, day) do update set views = c.views + 1;
$$;

create function public.oauth_token_save(p_user uuid, p_provider text, p_token text) returns void
language sql security definer set search_path = '' as $$
  insert into private.oauth_accounts (user_id, provider, encrypted_refresh_token) values (p_user, p_provider, p_token)
  on conflict (user_id, provider) do update set encrypted_refresh_token = excluded.encrypted_refresh_token, updated_at = now();
$$;
create function public.oauth_token_get(p_user uuid, p_provider text) returns text
language sql stable security definer set search_path = '' as $$
  select encrypted_refresh_token from private.oauth_accounts where user_id = p_user and provider = p_provider;
$$;
create function public.oauth_token_delete(p_user uuid, p_provider text) returns void
language sql security definer set search_path = '' as $$
  delete from private.oauth_accounts where user_id = p_user and provider = p_provider;
$$;

-- ---------------------------------------------------------------- admin
create function public.admin_metrics() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'active_users', (select count(*) from public.profiles p where
        exists (select 1 from auth.users u where u.id = p.id and u.last_sign_in_at > now() - interval '30 days')
        or exists (select 1 from public.watch_sessions s where s.user_id = p.id and s.last_heartbeat_at > now() - interval '30 days')),
    'toolkits', (select count(*) from public.toolkits),
    'videos', (select count(*) from public.youtube_videos),
    'resources', (select count(*) from public.resources),
    'downloads', (select count(*) from public.download_logs),
    'milestones', (select count(*) from public.watch_progress where milestone_completed),
    'daily', (select jsonb_agg(jsonb_build_object('day', d::date,
        'downloads', (select count(*) from public.download_logs where downloaded_at >= d and downloaded_at < d + interval '1 day'),
        'views', (select coalesce(sum(views), 0) from public.toolkit_view_counts where day = d::date),
        'milestones', (select count(*) from public.watch_progress where milestone_completed_at >= d and milestone_completed_at < d + interval '1 day')
      ) order by d) from generate_series(current_date - 29, current_date, interval '1 day') d),
    'top_toolkits', (select coalesce(jsonb_agg(x), '[]') from (
        select t.title as label, coalesce(sum(c.views), 0)::int as value from public.toolkits t
        left join public.toolkit_view_counts c on c.toolkit_id = t.id group by t.id order by 2 desc, 1 limit 8) x),
    'top_resources', (select coalesce(jsonb_agg(x), '[]') from (
        select r.title as label, count(l.id)::int as value from public.resources r
        left join public.download_logs l on l.resource_id = r.id group by r.id order by 2 desc, 1 limit 8) x),
    'top_videos', (select coalesce(jsonb_agg(x), '[]') from (
        select v.title as label, count(w.id) filter (where w.valid_watched_seconds > 0)::int as value,
               count(w.id) filter (where w.milestone_completed)::int as completed
        from public.youtube_videos v left join public.watch_progress w on w.video_id = v.id
        group by v.id order by 2 desc, 1 limit 8) x));
end $$;

-- Every admin write is recorded by the database itself, so no code path can skip it.
create function private.write_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) else '{}' end;
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) else '{}' end;
  diff jsonb;
begin
  if actor is null or not public.is_admin() then return null; end if;
  -- an admin editing their own display name is not an admin operation
  if tg_table_name = 'profiles' and (n ->> 'role') = (o ->> 'role') and (n ->> 'account_status') = (o ->> 'account_status') then
    return null;
  end if;
  -- ordinary learning by an admin account also creates grants
  if tg_table_name = 'access_grants' and coalesce(n ->> 'grant_reason', o ->> 'grant_reason') <> 'admin' and tg_op = 'INSERT' then
    return null;
  end if;
  select coalesce(jsonb_object_agg(k, jsonb_build_object('from', o -> k, 'to', n -> k)), '{}') into diff
    from (select jsonb_object_keys(o || n) k) keys
    where (o -> k) is distinct from (n -> k) and k not in ('updated_at', 'created_at', 'questions', 'file_path');
  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
  values (actor, lower(tg_op), tg_table_name, coalesce(n ->> 'id', o ->> 'id'), diff);
  return null;
end $$;
create trigger audit after insert or update or delete on public.youtube_videos for each row execute function private.write_audit();
create trigger audit after insert or update or delete on public.toolkits for each row execute function private.write_audit();
create trigger audit after insert or update or delete on public.resources for each row execute function private.write_audit();
create trigger audit after insert or update or delete on public.learning_quizzes for each row execute function private.write_audit();
create trigger audit after insert or update or delete on public.access_grants for each row execute function private.write_audit();
create trigger audit after update on public.profiles for each row execute function private.write_audit();
