-- Sample content (optional). Import once, after schema.sql.
-- The three videos are PLACEHOLDERS (public Google / Blender Foundation videos): replace each one with your own in
-- Admin > Videos. The nine files are in ./seed-files and travel with the website.
set names utf8mb4;

insert into youtube_videos (id, youtube_video_id, title, description, duration_seconds, is_published) values
('11111111-1111-4111-8111-000000000000', 'vogN90Fx18g', '2027 Money Reset: 7 Money Moves', 'A practical walkthrough of seven money moves to organise and direct your money in 2027.', 900, true),
('11111111-1111-4111-8111-000000000001', 'M7lc1UVf-VE', 'Placeholder video: Personal Finance Basics', 'Replace this with your own YouTube video in Admin > Videos.', 1344, true),
('11111111-1111-4111-8111-000000000002', 'eRsGyueVLvQ', 'Placeholder video: Investing for Beginners', 'Replace this with your own YouTube video in Admin > Videos.', 888, true),
('11111111-1111-4111-8111-000000000003', 'aqz-KE-bpKQ', 'Placeholder video: Wealth Building Guide', 'Replace this with your own YouTube video in Admin > Videos.', 635, true);

insert into toolkits (id, title, slug, description, video_id, unlock_rule, is_published, created_at) values
('22222222-2222-4222-8222-000000000000', '2027 Money Reset Toolkit', '2027-money-reset',
 'A practical 9-sheet workbook to use alongside the video: seven money moves covering Money Wrapped, Recurring Bills, Personal Inflation, Paycheck Compare, Debt & Priorities, Payday Automation, and Salary & Goals.',
 '11111111-1111-4111-8111-000000000000', 'lead_youtube', true, now(3) + interval 1 second);

insert into toolkits (id, title, slug, description, video_id, is_published) values
('22222222-2222-4222-8222-000000000001', 'Personal Finance Basics', 'personal-finance-basics',
 'See where a month of income actually goes, then give every rupee a job. Includes a budget workbook, an expense log and a one-page guide to building an emergency fund.',
 '11111111-1111-4111-8111-000000000001', true),
('22222222-2222-4222-8222-000000000002', 'Investing for Beginners', 'investing-for-beginners',
 'Understand what a monthly investment can and cannot do before you start one. Plan contributions year by year and compare how fees and returns change the result.',
 '11111111-1111-4111-8111-000000000002', true),
('22222222-2222-4222-8222-000000000003', 'Wealth Building Guide', 'wealth-building-guide',
 'Put everything you own and owe on one page, choose which debt to clear first, and review your progress once a month.',
 '11111111-1111-4111-8111-000000000003', true);

insert into resources (id, toolkit_id, title, description, preview_points, file_path, file_type, file_size, category) values
('33333333-3333-4333-8333-000000000000', '22222222-2222-4222-8222-000000000000', 'LifeVerage 2027 Money Reset Workbook', 'Complete 9-sheet Excel workbook with auto-linked Dashboard and all 7 Money Moves.', '["Auto-linked Dashboard summarising all 7 money moves", "Money Wrapped, Recurring Bills audit, Personal Inflation & Paycheck Compare", "Debt & Priorities checklist, Payday Automation & Salary/Goals planner"]', 'seed/2027-money-reset.xlsx', 'xlsx', 20331, 'Budget Planning'),
('33333333-3333-4333-8333-000000000001', '22222222-2222-4222-8222-000000000001', 'Monthly Budget Planner', 'Plan income and spending for the month, then compare the plan with what really happened.', '["Income and spending categories with planned and actual columns", "Automatic difference for every line", "Needs, wants and savings split against a 50/30/20 reference"]', 'seed/monthly-budget-planner.xlsx', 'xlsx', 8110, 'Budget Planning'),
('33333333-3333-4333-8333-000000000002', '22222222-2222-4222-8222-000000000001', 'Daily Expense Log', 'A plain CSV that opens in Excel, Google Sheets or any budgeting app.', '["Date, category, description, payment method and amount columns", "Example rows showing how to fill it in"]', 'seed/daily-expense-log.csv', 'csv', 283, 'Budget Planning'),
('33333333-3333-4333-8333-000000000003', '22222222-2222-4222-8222-000000000001', 'Emergency Fund Guide', 'How to size an emergency fund, where to keep it and how to build it in stages.', '["Working out one month of essential expenses", "Choosing between three and six months of cover", "A staged plan and checklist"]', 'seed/emergency-fund-guide.pdf', 'pdf', 3864, 'Savings Management'),
('33333333-3333-4333-8333-000000000004', '22222222-2222-4222-8222-000000000002', 'SIP Year-by-Year Planner', 'Enter a monthly amount, a return assumption and a yearly step-up to see each year of the plan.', '["Inputs for amount, assumed return and yearly step-up", "30-year table: invested amount and estimated value", "Formulas are unlocked so you can check them"]', 'seed/sip-year-by-year-planner.xlsx', 'xlsx', 8544, 'Investment Planning'),
('33333333-3333-4333-8333-000000000005', '22222222-2222-4222-8222-000000000002', 'Investing Terms Explained', 'Short, plain definitions of the words that appear in fund documents.', '["Risk, return, volatility and inflation", "NAV, expense ratio, exit load and index fund", "Questions to ask before investing"]', 'seed/investing-terms-explained.pdf', 'pdf', 3305, 'Financial Education'),
('33333333-3333-4333-8333-000000000006', '22222222-2222-4222-8222-000000000002', 'Retirement Gap Worksheet', 'Estimate what your current expenses could cost at retirement and how much of that is covered.', '["Expenses adjusted for inflation", "Projected value of current savings", "Estimated gap and the monthly amount to close it"]', 'seed/retirement-gap-worksheet.xlsx', 'xlsx', 7515, 'Retirement Planning'),
('33333333-3333-4333-8333-000000000007', '22222222-2222-4222-8222-000000000003', 'Net Worth Tracker', 'Record assets and liabilities each month and watch the difference.', '["Twelve monthly columns", "Asset and liability groups with totals", "Net worth line for the year"]', 'seed/net-worth-tracker.xlsx', 'xlsx', 8524, 'Wealth Management'),
('33333333-3333-4333-8333-000000000008', '22222222-2222-4222-8222-000000000003', 'Loan Payoff Comparison', 'Compare your current EMI with a higher payment and see the interest difference.', '["EMI formula for up to five loans", "Effect of an extra monthly payment", "Total interest side by side"]', 'seed/loan-payoff-comparison.xlsx', 'xlsx', 7936, 'Loan Management'),
('33333333-3333-4333-8333-000000000009', '22222222-2222-4222-8222-000000000003', 'Monthly Money Review', 'A 20-minute checklist for the same day every month.', '["What to update and in which order", "Five questions to answer in writing", "A yearly document checklist"]', 'seed/monthly-money-review.pdf', 'pdf', 3250, 'Financial Education');

insert into learning_quizzes (id, toolkit_id, passing_score, is_active, questions) values
('44444444-4444-4444-8444-000000000002', '22222222-2222-4222-8222-000000000002', 60, true, '[
 {"question":"What does compounding mean?","options":["Returns are earned on earlier returns as well as on the original amount","The bank doubles your deposit every year","You pay interest only once"],"correct_index":0,"explanation":"Each period''s return is added to the balance, so later returns are calculated on a larger amount."},
 {"question":"A calculator shows a 12% yearly return. What is that figure?","options":["A guaranteed result","An assumption used to illustrate a scenario","The minimum the fund must pay"],"correct_index":1,"explanation":"Market returns vary and can be negative. The figure is only an input."},
 {"question":"If inflation is 6% and your savings earn 4%, what happens to purchasing power?","options":["It rises","It stays the same","It falls"],"correct_index":2,"explanation":"Prices grow faster than the savings do."}]');

insert ignore into toolkits (id, title, slug, description, video_id, unlock_rule, is_published, created_at) values
('22222222-2222-4222-8222-000000000010', 'Wealth & Leverage Playbook', 'wealth-leverage-playbook',
 'An original LifeVerage study guide and 5-sheet Excel action workbook on building owned assets, applying modern leverage (code, media, capital, labor), mapping specific knowledge, and sharpening long-term financial judgment.',
 null, 'lead_youtube', true, now(3));

insert ignore into resources (id, toolkit_id, title, description, preview_points, file_path, file_type, file_size, category) values
('33333333-3333-4333-8333-000000000010', '22222222-2222-4222-8222-000000000010', 'Wealth, Leverage & Clear Judgment Playbook (PDF)', 'Original LifeVerage 5-pillar study guide covering Wealth vs. Status, Specific Knowledge, Modern Leverage, Clear Judgment, and Happiness Habits, with link to the official free Navalmanack edition.', '["Wealth vs. Money vs. Status: shifting from renting time to owning compounding assets", "Specific Knowledge, Accountability & the 4 Pillars of Modern Leverage", "Clear Judgment frameworks, long-term compounding & happiness habits"]', 'seed/wealth-leverage-playbook.pdf', 'pdf', 9261, 'Financial Education'),
('33333333-3333-4333-8333-000000000011', '22222222-2222-4222-8222-000000000010', 'Wealth & Leverage Action Worksheet (Excel)', '5-sheet interactive Excel workbook with Aspirational Hourly Rate calculator, 4-Pillar Leverage Audit, Specific Knowledge Map, and Long-Term Decision Filter.', '["Aspirational Hourly Rate & Delegation Calculator with automatic net-value formulas", "Four Types of Leverage Audit (Code, Media, Capital, Labor) with 90-day targets", "Specific Knowledge Map & 20-point Long-Term Decision Filter"]', 'seed/wealth-leverage-worksheet.xlsx', 'xlsx', 13768, 'Wealth Management');
