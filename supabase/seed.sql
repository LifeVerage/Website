-- Sample content. The three videos are PLACEHOLDERS (public Google / Blender Foundation videos);
-- replace each one with your own video in Admin > Videos. Run `npm run seed:files` afterwards to upload the files.
insert into public.youtube_videos (id, youtube_video_id, title, description, duration_seconds, is_published) values
('11111111-1111-4111-8111-000000000001', 'M7lc1UVf-VE', 'Placeholder video: Personal Finance Basics', 'Replace this with your own YouTube video in Admin > Videos.', 1344, true),
('11111111-1111-4111-8111-000000000002', 'eRsGyueVLvQ', 'Placeholder video: Investing for Beginners', 'Replace this with your own YouTube video in Admin > Videos.', 888, true),
('11111111-1111-4111-8111-000000000003', 'aqz-KE-bpKQ', 'Placeholder video: Wealth Building Guide', 'Replace this with your own YouTube video in Admin > Videos.', 635, true)
on conflict do nothing;

insert into public.toolkits (id, title, slug, description, video_id, is_published) values
('22222222-2222-4222-8222-000000000001', 'Personal Finance Basics', 'personal-finance-basics',
 'See where a month of income actually goes, then give every rupee a job. Includes a budget workbook, an expense log and a one-page guide to building an emergency fund.',
 '11111111-1111-4111-8111-000000000001', true),
('22222222-2222-4222-8222-000000000002', 'Investing for Beginners', 'investing-for-beginners',
 'Understand what a monthly investment can and cannot do before you start one. Plan contributions year by year and compare how fees and returns change the result.',
 '11111111-1111-4111-8111-000000000002', true),
('22222222-2222-4222-8222-000000000003', 'Wealth Building Guide', 'wealth-building-guide',
 'Put everything you own and owe on one page, choose which debt to clear first, and review your progress once a month.',
 '11111111-1111-4111-8111-000000000003', true)
on conflict do nothing;

insert into public.resources (id, toolkit_id, title, description, preview_points, file_path, file_type, file_size, category) values
('33333333-3333-4333-8333-000000000001', '22222222-2222-4222-8222-000000000001', 'Monthly Budget Planner', 'Plan income and spending for the month, then compare the plan with what really happened.', array['Income and spending categories with planned and actual columns','Automatic difference for every line','Needs, wants and savings split against a 50/30/20 reference'], 'seed/monthly-budget-planner.xlsx', 'xlsx', 0, 'Budget Planning'),
('33333333-3333-4333-8333-000000000002', '22222222-2222-4222-8222-000000000001', 'Daily Expense Log', 'A plain CSV that opens in Excel, Google Sheets or any budgeting app.', array['Date, category, description, payment method and amount columns','Example rows showing how to fill it in'], 'seed/daily-expense-log.csv', 'csv', 0, 'Budget Planning'),
('33333333-3333-4333-8333-000000000003', '22222222-2222-4222-8222-000000000001', 'Emergency Fund Guide', 'How to size an emergency fund, where to keep it and how to build it in stages.', array['Working out one month of essential expenses','Choosing between three and six months of cover','A staged plan and checklist'], 'seed/emergency-fund-guide.pdf', 'pdf', 0, 'Savings Management'),
('33333333-3333-4333-8333-000000000004', '22222222-2222-4222-8222-000000000002', 'SIP Year-by-Year Planner', 'Enter a monthly amount, a return assumption and a yearly step-up to see each year of the plan.', array['Inputs for amount, assumed return and yearly step-up','30-year table: invested amount and estimated value','Formulas are unlocked so you can check them'], 'seed/sip-year-by-year-planner.xlsx', 'xlsx', 0, 'Investment Planning'),
('33333333-3333-4333-8333-000000000005', '22222222-2222-4222-8222-000000000002', 'Investing Terms Explained', 'Short, plain definitions of the words that appear in fund documents.', array['Risk, return, volatility and inflation','NAV, expense ratio, exit load and index fund','Questions to ask before investing'], 'seed/investing-terms-explained.pdf', 'pdf', 0, 'Financial Education'),
('33333333-3333-4333-8333-000000000006', '22222222-2222-4222-8222-000000000002', 'Retirement Gap Worksheet', 'Estimate what your current expenses could cost at retirement and how much of that is covered.', array['Expenses adjusted for inflation','Projected value of current savings','Estimated gap and the monthly amount to close it'], 'seed/retirement-gap-worksheet.xlsx', 'xlsx', 0, 'Retirement Planning'),
('33333333-3333-4333-8333-000000000007', '22222222-2222-4222-8222-000000000003', 'Net Worth Tracker', 'Record assets and liabilities each month and watch the difference.', array['Twelve monthly columns','Asset and liability groups with totals','Net worth line for the year'], 'seed/net-worth-tracker.xlsx', 'xlsx', 0, 'Wealth Management'),
('33333333-3333-4333-8333-000000000008', '22222222-2222-4222-8222-000000000003', 'Loan Payoff Comparison', 'Compare your current EMI with a higher payment and see the interest difference.', array['EMI formula for up to five loans','Effect of an extra monthly payment','Total interest side by side'], 'seed/loan-payoff-comparison.xlsx', 'xlsx', 0, 'Loan Management'),
('33333333-3333-4333-8333-000000000009', '22222222-2222-4222-8222-000000000003', 'Monthly Money Review', 'A 20-minute checklist for the same day every month.', array['What to update and in which order','Five questions to answer in writing','A yearly document checklist'], 'seed/monthly-money-review.pdf', 'pdf', 0, 'Financial Education')
on conflict do nothing;

insert into public.learning_quizzes (toolkit_id, passing_score, is_active, questions) values
('22222222-2222-4222-8222-000000000002', 60, true, '[
 {"question":"What does compounding mean?","options":["Returns are earned on earlier returns as well as on the original amount","The bank doubles your deposit every year","You pay interest only once"],"correct_index":0,"explanation":"Each period''s return is added to the balance, so later returns are calculated on a larger amount."},
 {"question":"A calculator shows a 12% yearly return. What is that figure?","options":["A guaranteed result","An assumption used to illustrate a scenario","The minimum the fund must pay"],"correct_index":1,"explanation":"Market returns vary and can be negative. The figure is only an input."},
 {"question":"If inflation is 6% and your savings earn 4%, what happens to purchasing power?","options":["It rises","It stays the same","It falls"],"correct_index":2,"explanation":"Prices grow faster than the savings do."}]')
on conflict do nothing;
