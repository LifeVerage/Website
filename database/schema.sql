-- LifeVerage database for MySQL 8 / MariaDB 10.6 or newer.
-- Import once into an empty database: hPanel > Databases > phpMyAdmin > Import, or `npm run db:setup`.
-- All times are UTC. IDs are created by the website.
set names utf8mb4;

create table profiles (
  id char(36) character set ascii collate ascii_bin not null primary key,
  google_sub varchar(255) character set ascii collate ascii_bin not null unique, -- Google's permanent account number
  email varchar(320) not null,
  full_name varchar(120) null,
  avatar_url varchar(1000) null check (avatar_url like 'https://%'),
  role varchar(10) not null default 'user' check (role in ('user', 'admin')),
  account_status varchar(10) not null default 'active' check (account_status in ('active', 'suspended')),
  email_updates boolean not null default false,
  last_sign_in_at datetime(3) null,
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  key profiles_email_idx (email(191)),
  key profiles_created_idx (created_at)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

-- Only a SHA-256 of each session cookie is stored, so a copy of this table cannot be used to sign in.
create table sessions (
  token_hash char(64) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  created_at datetime(3) not null default current_timestamp(3),
  expires_at datetime(3) not null,
  key sessions_expires_idx (expires_at),
  constraint sessions_user_fk foreign key (user_id) references profiles (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table youtube_videos (
  id char(36) character set ascii collate ascii_bin not null primary key,
  youtube_video_id char(11) character set ascii collate ascii_bin not null unique, -- upper and lower case matter
  title varchar(200) not null check (title <> ''),
  description text not null,
  thumbnail_url varchar(500) null check (thumbnail_url like 'https://%'),
  duration_seconds int not null check (duration_seconds between 1 and 86400),
  is_published boolean not null default false,
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table toolkits (
  id char(36) character set ascii collate ascii_bin not null primary key,
  title varchar(160) not null check (title <> ''),
  slug varchar(80) character set ascii collate ascii_bin not null unique,
  description text not null,
  video_id char(36) character set ascii collate ascii_bin null unique,
  unlock_rule varchar(20) not null default 'signed_in' check (unlock_rule in ('milestone', 'signed_in', 'lead_youtube')),
  is_published boolean not null default false,
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  constraint toolkits_video_fk foreign key (video_id) references youtube_videos (id) on delete set null
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table resources (
  id char(36) character set ascii collate ascii_bin not null primary key,
  toolkit_id char(36) character set ascii collate ascii_bin not null,
  title varchar(160) not null check (title <> ''),
  description text not null,
  preview_points text not null, -- JSON list
  thumbnail_url varchar(500) null check (thumbnail_url like 'https://%'),
  file_path varchar(190) character set ascii collate ascii_bin not null unique, -- never sent to browsers
  file_type varchar(5) not null check (file_type in ('xlsx', 'xls', 'pdf', 'csv', 'docx', 'zip')),
  file_size int not null check (file_size >= 0),
  category varchar(40) not null check (category in ('Budget Planning', 'Investment Planning', 'Retirement Planning',
    'Savings Management', 'Loan Management', 'Tax Planning', 'Wealth Management', 'Financial Education')),
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  key resources_category_idx (category),
  constraint resources_toolkit_fk foreign key (toolkit_id) references toolkits (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table watch_sessions (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  video_id char(36) character set ascii collate ascii_bin not null,
  started_at datetime(3) not null,
  last_heartbeat_at datetime(3) not null,
  session_status varchar(12) not null default 'active' check (session_status in ('active', 'paused', 'ended', 'superseded')),
  last_position_seconds decimal(9, 2) not null default 0,
  credited_seconds decimal(9, 2) not null default 0,
  rejected_heartbeats int not null default 0,
  key watch_sessions_user_idx (user_id, last_heartbeat_at),
  constraint watch_sessions_user_fk foreign key (user_id) references profiles (id) on delete cascade,
  constraint watch_sessions_video_fk foreign key (video_id) references youtube_videos (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table watch_progress (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  video_id char(36) character set ascii collate ascii_bin not null,
  watched_ranges mediumtext not null, -- JSON: merged [from, to] parts, so a replay never counts twice
  valid_watched_seconds decimal(9, 2) not null default 0,
  progress_percentage decimal(5, 2) not null default 0 check (progress_percentage between 0 and 100),
  last_position_seconds decimal(9, 2) not null default 0,
  milestone_completed boolean not null default false,
  milestone_completed_at datetime(3) null,
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  unique key watch_progress_user_video (user_id, video_id),
  key watch_progress_milestone_idx (milestone_completed_at),
  constraint watch_progress_user_fk foreign key (user_id) references profiles (id) on delete cascade,
  constraint watch_progress_video_fk foreign key (video_id) references youtube_videos (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table learning_quizzes (
  id char(36) character set ascii collate ascii_bin not null primary key,
  toolkit_id char(36) character set ascii collate ascii_bin not null unique,
  questions mediumtext not null, -- JSON with the answers: only admins and the marking code read it
  passing_score int not null default 60 check (passing_score between 1 and 100),
  is_active boolean not null default false,
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  constraint learning_quizzes_toolkit_fk foreign key (toolkit_id) references toolkits (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table quiz_attempts (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  quiz_id char(36) character set ascii collate ascii_bin not null,
  score int not null check (score between 0 and 100),
  passed boolean not null,
  created_at datetime(3) not null default current_timestamp(3),
  key quiz_attempts_user_idx (user_id, quiz_id, created_at),
  constraint quiz_attempts_user_fk foreign key (user_id) references profiles (id) on delete cascade,
  constraint quiz_attempts_quiz_fk foreign key (quiz_id) references learning_quizzes (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

-- expires_at in the past means an admin revoked access; it is never granted again automatically.
create table access_grants (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  toolkit_id char(36) character set ascii collate ascii_bin not null,
  grant_reason varchar(20) not null check (grant_reason in ('milestone', 'milestone_and_quiz', 'signed_in', 'admin')),
  granted_at datetime(3) not null default current_timestamp(3),
  expires_at datetime(3) null,
  unique key access_grants_user_toolkit (user_id, toolkit_id),
  constraint access_grants_user_fk foreign key (user_id) references profiles (id) on delete cascade,
  constraint access_grants_toolkit_fk foreign key (toolkit_id) references toolkits (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table download_logs (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  resource_id char(36) character set ascii collate ascii_bin not null,
  downloaded_at datetime(3) not null default current_timestamp(3),
  key download_logs_user_idx (user_id, downloaded_at),
  key download_logs_day_idx (downloaded_at),
  constraint download_logs_user_fk foreign key (user_id) references profiles (id) on delete cascade,
  constraint download_logs_resource_fk foreign key (resource_id) references resources (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table toolkit_view_counts (
  toolkit_id char(36) character set ascii collate ascii_bin not null,
  day date not null,
  views int not null default 0,
  primary key (toolkit_id, day),
  constraint toolkit_view_counts_fk foreign key (toolkit_id) references toolkits (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table audit_logs (
  id bigint not null auto_increment primary key,
  actor_id char(36) character set ascii collate ascii_bin null,
  action varchar(20) not null,
  entity varchar(40) not null,
  entity_id varchar(64) null,
  details mediumtext not null, -- JSON
  created_at datetime(3) not null default current_timestamp(3),
  constraint audit_logs_actor_fk foreign key (actor_id) references profiles (id) on delete set null
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table oauth_accounts (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  provider varchar(20) not null check (provider in ('youtube')),
  encrypted_refresh_token text not null, -- AES-256-GCM; the key is held only by the web server
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  unique key oauth_accounts_user_provider (user_id, provider),
  constraint oauth_accounts_user_fk foreign key (user_id) references profiles (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table rate_limits (
  id varchar(190) character set ascii collate ascii_bin not null primary key,
  window_start datetime(3) not null,
  hits int not null,
  key rate_limits_window_idx (window_start)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

-- Visitors who submit Name, Email and Phone to unlock a toolkit after verifying YouTube subscription.
create table toolkit_leads (
  id char(36) character set ascii collate ascii_bin not null primary key,
  session_token_hash char(64) character set ascii collate ascii_bin not null unique,
  toolkit_id char(36) character set ascii collate ascii_bin null,
  downloaded_toolkit_id char(36) character set ascii collate ascii_bin null,
  full_name varchar(120) not null check (full_name <> ''),
  email varchar(320) not null check (email <> ''),
  phone varchar(30) not null check (phone <> ''),
  youtube_subscribed boolean not null default false,
  youtube_verified_at datetime(3) null,
  encrypted_refresh_token text null,
  last_download_at datetime(3) null,
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  key toolkit_leads_email_idx (email(191)),
  key toolkit_leads_created_idx (created_at),
  key toolkit_leads_downloaded_idx (downloaded_toolkit_id),
  constraint toolkit_leads_toolkit_fk foreign key (toolkit_id) references toolkits (id) on delete set null
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table newsletter_subscribers (
  id char(36) character set ascii collate ascii_bin not null primary key,
  email varchar(320) not null unique,
  country char(2) character set ascii collate ascii_bin not null default 'US' check (country in ('US', 'CA')),
  consent boolean not null default true,
  status varchar(16) not null default 'active' check (status in ('active', 'unsubscribed')),
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  key newsletter_created_idx (created_at)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;
