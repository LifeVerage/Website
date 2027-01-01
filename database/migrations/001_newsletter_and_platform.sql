-- Migration 001: Newsletter subscribers (additive, non-destructive)
-- Preserves all existing tables and Toolkit records untouched.
-- Rollback: DROP TABLE IF EXISTS newsletter_subscribers;

set names utf8mb4;

create table if not exists newsletter_subscribers (
  id char(36) character set ascii collate ascii_bin not null primary key,
  email varchar(320) not null unique,
  country char(2) character set ascii collate ascii_bin not null default 'US' check (country in ('US', 'CA')),
  consent boolean not null default true,
  status varchar(16) not null default 'active' check (status in ('active', 'unsubscribed')),
  created_at datetime(3) not null default current_timestamp(3),
  updated_at datetime(3) not null default current_timestamp(3) on update current_timestamp(3),
  key newsletter_created_idx (created_at)
) engine=InnoDB default charset=utf8mb4 collate=utf8mb4_unicode_ci;
