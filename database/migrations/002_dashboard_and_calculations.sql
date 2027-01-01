-- Migration 002: Platform upgrade tables (additive, non-destructive)
-- Preserves all existing Toolkit, Video, Resource, Profile, and Lead tables untouched.
-- Rollback:
--   DROP TABLE IF EXISTS ai_conversations;
--   DROP TABLE IF EXISTS articles;
--   DROP TABLE IF EXISTS debt_accounts;
--   DROP TABLE IF EXISTS budget_items;
--   DROP TABLE IF EXISTS financial_goals;
--   DROP TABLE IF EXISTS user_financial_profiles;
--   DROP TABLE IF EXISTS saved_calculations;

set names utf8mb4;

create table if not exists saved_calculations (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  calculator_slug varchar(60) character set ascii collate ascii_bin not null,
  country char(2) character set ascii collate ascii_bin not null default 'US' check (country in ('US', 'CA')),
  label varchar(140) not null check (label <> ''),
  inputs_json mediumtext not null,
  outputs_json mediumtext not null,
  created_at datetime(3) not null default current_timestamp(3),
  key saved_calc_user_idx (user_id, created_at),
  constraint saved_calc_user_fk foreign key (user_id) references profiles (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table if not exists user_financial_profiles (
  user_id char(36) character set ascii collate ascii_bin not null primary key,
  country char(2) character set ascii collate ascii_bin not null default 'US' check (country in ('US', 'CA')),
  monthly_income decimal(14, 2) not null default 0,
  monthly_expenses decimal(14, 2) not null default 0,
  total_assets decimal(14, 2) not null default 0,
  total_debt decimal(14, 2) not null default 0,
  emergency_fund decimal(14, 2) not null default 0,
  retirement_savings decimal(14, 2) not null default 0,
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  constraint ufp_user_fk foreign key (user_id) references profiles (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table if not exists financial_goals (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  title varchar(120) not null check (title <> ''),
  category varchar(40) not null default 'Savings',
  target_amount decimal(14, 2) not null default 0,
  current_amount decimal(14, 2) not null default 0,
  target_date date null,
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  key goals_user_idx (user_id, created_at),
  constraint goals_user_fk foreign key (user_id) references profiles (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table if not exists budget_items (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  category varchar(60) not null check (category <> ''),
  kind varchar(12) not null default 'expense' check (kind in ('income', 'expense', 'saving')),
  monthly_amount decimal(14, 2) not null default 0,
  created_at datetime(3) not null default current_timestamp(3),
  key budget_user_idx (user_id, kind),
  constraint budget_user_fk foreign key (user_id) references profiles (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table if not exists debt_accounts (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin not null,
  label varchar(100) not null check (label <> ''),
  balance decimal(14, 2) not null default 0,
  apr decimal(6, 3) not null default 0,
  minimum_payment decimal(14, 2) not null default 0,
  created_at datetime(3) not null default current_timestamp(3),
  key debt_user_idx (user_id, created_at),
  constraint debt_user_fk foreign key (user_id) references profiles (id) on delete cascade
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table if not exists ai_conversations (
  id char(36) character set ascii collate ascii_bin not null primary key,
  user_id char(36) character set ascii collate ascii_bin null,
  country char(2) character set ascii collate ascii_bin not null default 'US' check (country in ('US', 'CA')),
  question text not null,
  answer mediumtext not null,
  provider varchar(20) not null default 'knowledge_base',
  created_at datetime(3) not null default current_timestamp(3),
  key ai_conv_created_idx (created_at),
  constraint ai_conv_user_fk foreign key (user_id) references profiles (id) on delete set null
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;

create table if not exists articles (
  id char(36) character set ascii collate ascii_bin not null primary key,
  title varchar(200) not null check (title <> ''),
  slug varchar(100) character set ascii collate ascii_bin not null unique,
  country char(4) character set ascii collate ascii_bin not null default 'BOTH' check (country in ('US', 'CA', 'BOTH')),
  category varchar(60) not null default 'Personal Finance',
  summary text not null,
  body mediumtext not null,
  is_published boolean not null default false,
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;
