-- LifeVerage Finance Toolkit Hub: tables, constraints, indexes.

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text check (char_length(full_name) <= 120),
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  account_status text not null default 'active' check (account_status in ('active', 'suspended')),
  email_updates boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_email_idx on public.profiles (lower(email));
create index profiles_created_idx on public.profiles (created_at desc);

-- ---------------------------------------------------------------- content
create table public.youtube_videos (
  id uuid primary key default gen_random_uuid(),
  youtube_video_id text not null unique check (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  thumbnail_url text check (thumbnail_url is null or thumbnail_url ~ '^https://'),
  duration_seconds integer not null check (duration_seconds between 1 and 86400),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.toolkits (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  description text not null default '',
  -- one toolkit per video: every video has its own landing page
  video_id uuid unique references public.youtube_videos (id) on delete set null,
  -- 'milestone' = 50% learning milestone (plus quiz when active); 'signed_in' = any signed-in account
  unlock_rule text not null default 'milestone' check (unlock_rule in ('milestone', 'signed_in')),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index toolkits_published_idx on public.toolkits (is_published, created_at desc);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  toolkit_id uuid not null references public.toolkits (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  -- what is inside the file, shown in the preview before unlocking
  preview_points text[] not null default '{}',
  thumbnail_url text check (thumbnail_url is null or thumbnail_url ~ '^https://'),
  file_path text not null unique,
  file_type text not null check (file_type in ('xlsx', 'xls', 'pdf', 'csv', 'docx', 'zip')),
  file_size bigint not null check (file_size >= 0),
  category text not null check (category in (
    'Budget Planning', 'Investment Planning', 'Retirement Planning', 'Savings Management',
    'Loan Management', 'Tax Planning', 'Wealth Management', 'Financial Education')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index resources_toolkit_idx on public.resources (toolkit_id);
create index resources_category_idx on public.resources (category);

-- ---------------------------------------------------------------- learning
create table public.watch_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  video_id uuid not null references public.youtube_videos (id) on delete cascade,
  started_at timestamptz not null default now(),
  last_heartbeat_at timestamptz not null default now(),
  session_status text not null default 'active' check (session_status in ('active', 'paused', 'ended', 'superseded')),
  last_position_seconds numeric(9, 2) not null default 0,
  credited_seconds numeric(9, 2) not null default 0,
  rejected_heartbeats integer not null default 0
);
create index watch_sessions_user_idx on public.watch_sessions (user_id, video_id, last_heartbeat_at desc);
create index watch_sessions_video_idx on public.watch_sessions (video_id);

create table public.watch_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  video_id uuid not null references public.youtube_videos (id) on delete cascade,
  -- union of the parts of the video actually played: replays and overlaps can never count twice
  watched_ranges nummultirange not null default '{}'::nummultirange,
  valid_watched_seconds numeric(9, 2) not null default 0,
  progress_percentage numeric(5, 2) not null default 0 check (progress_percentage between 0 and 100),
  last_position_seconds numeric(9, 2) not null default 0,
  milestone_completed boolean not null default false,
  milestone_completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, video_id)
);
create index watch_progress_video_idx on public.watch_progress (video_id, milestone_completed);

create table public.learning_quizzes (
  id uuid primary key default gen_random_uuid(),
  toolkit_id uuid not null unique references public.toolkits (id) on delete cascade,
  -- [{ "question": text, "options": [text], "correct_index": int, "explanation": text }]
  questions jsonb not null default '[]' check (jsonb_typeof(questions) = 'array'),
  passing_score integer not null default 60 check (passing_score between 1 and 100),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  quiz_id uuid not null references public.learning_quizzes (id) on delete cascade,
  score integer not null check (score between 0 and 100),
  passed boolean not null,
  created_at timestamptz not null default now()
);
create index quiz_attempts_user_idx on public.quiz_attempts (user_id, quiz_id, created_at desc);
create index quiz_attempts_quiz_idx on public.quiz_attempts (quiz_id);

-- ---------------------------------------------------------------- access
create table public.access_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  toolkit_id uuid not null references public.toolkits (id) on delete cascade,
  grant_reason text not null check (grant_reason in ('milestone', 'milestone_and_quiz', 'signed_in', 'admin')),
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (user_id, toolkit_id)
);
create index access_grants_toolkit_idx on public.access_grants (toolkit_id);

create table public.download_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete cascade,
  downloaded_at timestamptz not null default now()
);
create index download_logs_user_idx on public.download_logs (user_id, downloaded_at desc);
create index download_logs_resource_idx on public.download_logs (resource_id, downloaded_at desc);

-- ---------------------------------------------------------------- operations
create table public.toolkit_view_counts (
  toolkit_id uuid not null references public.toolkits (id) on delete cascade,
  day date not null default current_date,
  views integer not null default 0,
  primary key (toolkit_id, day)
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id);

-- Kept out of the API-exposed "public" schema on purpose.
create table private.oauth_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null check (provider in ('youtube')),
  encrypted_refresh_token text not null, -- AES-256-GCM, key held only by the app server
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

create table private.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  hits integer not null
);
create index rate_limits_window_idx on private.rate_limits (window_start);

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit)
values ('toolkit-resources', 'toolkit-resources', false, 26214400)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;
-- Only the server's secret key can read or write this bucket. "Restrictive" means this holds even if
-- someone later adds a broad storage policy for another bucket.
create policy "toolkit files are server only" on storage.objects as restrictive for all to anon, authenticated
  using (bucket_id <> 'toolkit-resources') with check (bucket_id <> 'toolkit-resources');
