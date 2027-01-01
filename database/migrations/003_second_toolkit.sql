-- Migration 003: Add 2nd Toolkit (Wealth & Leverage Playbook) + 1-Toolkit-Per-Person tracking
-- Additive only: preserves all existing toolkits, slugs, files, and download records untouched.
--
-- Rollback plan:
--   DELETE FROM resources WHERE id IN ('33333333-3333-4333-8333-000000000010', '33333333-3333-4333-8333-000000000011');
--   DELETE FROM toolkits WHERE id = '22222222-2222-4222-8222-000000000010';
--   ALTER TABLE toolkit_leads DROP COLUMN downloaded_toolkit_id;

set names utf8mb4;

-- 1) Track which toolkit a visitor actually downloaded (for 1-person = 1-free-toolkit rule).
alter table toolkit_leads
  add column downloaded_toolkit_id char(36) character set ascii collate ascii_bin null after toolkit_id,
  add key toolkit_leads_downloaded_idx (downloaded_toolkit_id);

-- Backfill existing visitors who already downloaded Toolkit #1 so they cannot claim a 2nd toolkit.
update toolkit_leads
set downloaded_toolkit_id = coalesce(toolkit_id, '22222222-2222-4222-8222-000000000000')
where last_download_at is not null and downloaded_toolkit_id is null;

-- 2) Insert 2nd Toolkit (100% original LifeVerage companion playbook & Excel action worksheet).
insert ignore into toolkits (id, title, slug, description, video_id, unlock_rule, is_published, created_at) values
('22222222-2222-4222-8222-000000000010',
 'Wealth & Leverage Playbook',
 'wealth-leverage-playbook',
 'An original LifeVerage study guide and 5-sheet Excel action workbook on building owned assets, applying modern leverage (code, media, capital, labor), mapping specific knowledge, and sharpening long-term financial judgment.',
 null,
 'lead_youtube',
 true,
 now(3));

-- 3) Insert the 2 original downloadable resources for Toolkit #2.
insert ignore into resources (id, toolkit_id, title, description, preview_points, file_path, file_type, file_size, category) values
('33333333-3333-4333-8333-000000000010',
 '22222222-2222-4222-8222-000000000010',
 'Wealth, Leverage & Clear Judgment Playbook (PDF)',
 'Original LifeVerage 5-pillar study guide covering Wealth vs. Status, Specific Knowledge, Modern Leverage, Clear Judgment, and Happiness Habits, with link to the official free Navalmanack edition.',
 '["Wealth vs. Money vs. Status: shifting from renting time to owning compounding assets", "Specific Knowledge, Accountability & the 4 Pillars of Modern Leverage", "Clear Judgment frameworks, long-term compounding & happiness habits"]',
 'seed/wealth-leverage-playbook.pdf',
 'pdf',
 9261,
 'Financial Education'),
('33333333-3333-4333-8333-000000000011',
 '22222222-2222-4222-8222-000000000010',
 'Wealth & Leverage Action Worksheet (Excel)',
 '5-sheet interactive Excel workbook with Aspirational Hourly Rate calculator, 4-Pillar Leverage Audit, Specific Knowledge Map, and Long-Term Decision Filter.',
 '["Aspirational Hourly Rate & Delegation Calculator with automatic net-value formulas", "Four Types of Leverage Audit (Code, Media, Capital, Labor) with 90-day targets", "Specific Knowledge Map & 20-point Long-Term Decision Filter"]',
 'seed/wealth-leverage-worksheet.xlsx',
 'xlsx',
 13768,
 'Wealth Management');
