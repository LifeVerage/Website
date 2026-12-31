-- Row Level Security and explicit privileges. Nothing is readable unless granted here.

alter table public.profiles enable row level security;
alter table public.youtube_videos enable row level security;
alter table public.toolkits enable row level security;
alter table public.resources enable row level security;
alter table public.watch_sessions enable row level security;
alter table public.watch_progress enable row level security;
alter table public.learning_quizzes enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.access_grants enable row level security;
alter table public.download_logs enable row level security;
alter table public.toolkit_view_counts enable row level security;
alter table public.audit_logs enable row level security;
alter table private.oauth_accounts enable row level security;
alter table private.rate_limits enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all tables in schema private from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant usage on schema private to service_role;
grant all on all tables in schema public to service_role;
grant all on all tables in schema private to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------- profiles
grant select on public.profiles to authenticated;
grant update (full_name, email_updates, role, account_status) on public.profiles to authenticated;
create policy "read own profile or any as admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
-- guard_profile() additionally blocks role/status changes by non-admins
create policy "update own profile or any as admin" on public.profiles for update to authenticated
  using ((id = (select auth.uid()) and (select public.is_active_user())) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- ---------------------------------------------------------------- content
grant select on public.youtube_videos, public.toolkits to anon, authenticated;
grant insert, update, delete on public.youtube_videos, public.toolkits, public.resources to authenticated;
-- file_path is deliberately not selectable from the browser
grant select (id, toolkit_id, title, description, preview_points, thumbnail_url, file_type, file_size, category, created_at, updated_at)
  on public.resources to anon, authenticated;

create policy "published videos are public" on public.youtube_videos for select to anon, authenticated
  using (is_published or (select public.is_admin()));
create policy "published toolkits are public" on public.toolkits for select to anon, authenticated
  using (is_published or (select public.is_admin()));
create policy "resources of published toolkits are public" on public.resources for select to anon, authenticated
  using ((select public.is_admin()) or exists (select 1 from public.toolkits t where t.id = toolkit_id and t.is_published));

create policy "admin insert" on public.youtube_videos for insert to authenticated with check ((select public.is_admin()));
create policy "admin update" on public.youtube_videos for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin delete" on public.youtube_videos for delete to authenticated using ((select public.is_admin()));
create policy "admin insert" on public.toolkits for insert to authenticated with check ((select public.is_admin()));
create policy "admin update" on public.toolkits for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin delete" on public.toolkits for delete to authenticated using ((select public.is_admin()));
create policy "admin insert" on public.resources for insert to authenticated with check ((select public.is_admin()));
create policy "admin update" on public.resources for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin delete" on public.resources for delete to authenticated using ((select public.is_admin()));

-- Quizzes contain the answer key: learners go through get_toolkit_quiz() / submit_quiz().
grant select, insert, update, delete on public.learning_quizzes to authenticated;
create policy "admin only" on public.learning_quizzes for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------- learner data: read own, written only by functions
grant select on public.watch_sessions, public.watch_progress, public.quiz_attempts, public.access_grants, public.download_logs to authenticated;
create policy "read own" on public.watch_sessions for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "read own" on public.watch_progress for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "read own" on public.quiz_attempts for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "read own" on public.access_grants for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "read own" on public.download_logs for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

grant insert, update on public.access_grants to authenticated;
create policy "admin insert" on public.access_grants for insert to authenticated with check ((select public.is_admin()));
create policy "admin update" on public.access_grants for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------- operations
grant select on public.toolkit_view_counts, public.audit_logs to authenticated;
create policy "admin read" on public.toolkit_view_counts for select to authenticated using ((select public.is_admin()));
create policy "admin read" on public.audit_logs for select to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------- functions
grant execute on function public.is_admin(), public.is_active_user() to anon, authenticated, service_role;
grant execute on function public.get_toolkit_quiz(uuid) to authenticated, service_role;
grant execute on function public.check_toolkit_access(uuid),
  public.record_watch_heartbeat(uuid, uuid, numeric, boolean, numeric),
  public.submit_quiz(uuid, integer[]), public.admin_metrics() to authenticated;
grant execute on function public.authorize_download(uuid, uuid), public.consume_rate_limit(text, integer, integer),
  public.count_toolkit_view(text), public.oauth_token_save(uuid, text, text),
  public.oauth_token_get(uuid, text), public.oauth_token_delete(uuid, text) to service_role;
