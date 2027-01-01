export type CalculatorInfo = {
  slug: string;
  name: string;
  question: string;
  description: string;
  formula: string;
  method: string;
  assumptions: string[];
};

export const CALCULATORS: CalculatorInfo[] = [
  {
    slug: "sip",
    name: "Monthly Investing Calculator",
    question: "What could a fixed monthly investment grow to?",
    description: "Estimate the future value of consistent monthly investing (dollar-cost averaging) from your monthly amount, assumed return, and time horizon.",
    formula: "M = P × [((1 + i)ⁿ − 1) ÷ i] × (1 + i)",
    method: "P is the monthly investment, i is the annual return divided by 12, and n is the number of months. Each contribution is treated as invested at the start of the month and compounded monthly.",
    assumptions: ["The return is the same every month. Real markets rise and fall, and a year can end in a loss.", "Fund expense ratios, brokerage fees and taxes are not deducted.", "No contribution is missed and nothing is withdrawn."],
  },
  {
    slug: "emi",
    name: "Loan Payment Calculator",
    question: "What will this loan cost each month, and in total?",
    description: "Work out the monthly payment, total interest and total repayment on a mortgage, auto or personal loan.",
    formula: "Payment = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1)",
    method: "P is the loan amount, r is the annual interest rate divided by 12, and n is the number of monthly payments. Interest is charged on the remaining principal each month.",
    assumptions: ["The interest rate stays fixed for the full loan term.", "Origination fees, property taxes, insurance and extra payments are not included.", "A lender may round monthly payments slightly differently."],
  },
  {
    slug: "compound-interest",
    name: "Compound Interest Calculator",
    question: "How much difference does compounding make?",
    description: "See how a single deposit grows, and how yearly, quarterly, monthly or daily compounding changes the result.",
    formula: "A = P × (1 + r ÷ n)^(n × t)",
    method: "P is the principal, r is the annual rate as a decimal, n is how many times interest is added each year, and t is the number of years.",
    assumptions: ["The rate does not change and all interest stays invested.", "Tax on interest, including TDS, is not deducted.", "No further deposits or withdrawals are made."],
  },
  {
    slug: "inflation",
    name: "Inflation Calculator",
    question: "What will today's expenses cost in the future?",
    description: "Convert an amount in today's money into its future equivalent at a steady rate of inflation.",
    formula: "F = A × (1 + i)ᵗ",
    method: "A is the amount today, i is the annual inflation rate as a decimal, and t is the number of years.",
    assumptions: ["Inflation is the same every year. Actual inflation varies.", "Your own costs, such as school fees or medical bills, may rise faster than the general rate."],
  },
  {
    slug: "savings",
    name: "Savings Goal Calculator",
    question: "How long until I reach my target?",
    description: "Find out how many months of saving a goal needs, given what you already have and what you can add.",
    formula: "Balance next month = Balance × (1 + r) + Contribution",
    method: "r is the annual return divided by 12. The calculator repeats this step month by month until the balance reaches the target.",
    assumptions: ["Growth is added monthly and each contribution is made at the end of the month.", "The return is constant and taxes are not deducted.", "The target is not adjusted for inflation."],
  },
  {
    slug: "net-worth",
    name: "Net Worth Calculator",
    question: "Where do I stand today?",
    description: "Add up what you own, subtract what you owe, and get one number to track over time.",
    formula: "Net worth = Total assets − Total liabilities",
    method: "Assets are cash, bank balances, investments and property. Liabilities are the outstanding loan balances and anything else you owe, such as credit card dues.",
    assumptions: ["Use current market values, not what you originally paid.", "Enter the outstanding loan balance, not the original loan amount.", "What you type stays in your browser. It is not sent or saved."],
  },
];
