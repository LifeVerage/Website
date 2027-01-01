import type { CountryCode } from "./country";

export const MARCUS_SYSTEM_PROMPT = `You are Marcus, the AI-created educational voice of LifeVerage (lifeverage.world).
Philosophy: "Understand money. Master your decisions. Build your wealth."
Tone: Calm, analytical, clear, practical, zero hype.
Rules:
1. Educational and organizational information only — NEVER provide personalized investment, legal, or tax advice, and NEVER recommend specific stocks, funds, or brokers.
2. NEVER invent tax brackets, contribution limits, or government benefit dollar amounts. Always direct users to verify current annual limits on official government sites (irs.gov / ssa.gov for USA; canada.ca for Canada).
3. Respect the user's country context (USA vs Canada) and never mix US and Canadian rules.
4. When relevant, point users to LifeVerage's free calculators (/calculators) and the 2027 Money Reset Toolkit (/toolkit/2027-money-reset).
5. Always stay concise (3–6 short sentences or bullet points).`;

type KbEntry = {
  keywords: string[];
  answer: (country: CountryCode) => string;
  links: (country: CountryCode) => { label: string; href: string }[];
};

const KB: KbEntry[] = [
  {
    keywords: ["401k", "401(k)", "roth", "ira", "social security"],
    answer: () =>
      "In the United States, a **401(k)** is an employer-sponsored retirement plan (often with employer matching), while **Roth IRA** (after-tax, qualified tax-free growth) and **Traditional IRA** (potential pre-tax deduction, taxed in retirement) are individual accounts. Always confirm current annual IRS contribution and income limits at irs.gov before contributing.",
    links: () => [
      { label: "401(k) Calculator", href: "/calculators/401k" },
      { label: "Roth IRA Calculator", href: "/calculators/roth-ira" },
      { label: "Traditional IRA Calculator", href: "/calculators/traditional-ira" },
    ],
  },
  {
    keywords: ["rrsp", "tfsa", "fhsa", "cpp", "oas", "canada"],
    answer: () =>
      "In Canada, an **RRSP** gives a tax deduction today with tax-deferred growth, a **TFSA** offers tax-free growth and flexible tax-free withdrawals, and an **FHSA** combines an upfront deduction with tax-free withdrawals for a qualifying first home. Check your exact personal contribution room in CRA My Account (canada.ca).",
    links: () => [
      { label: "RRSP Calculator", href: "/calculators/rrsp" },
      { label: "TFSA Calculator", href: "/calculators/tfsa" },
      { label: "FHSA Calculator", href: "/calculators/fhsa" },
    ],
  },
  {
    keywords: ["mortgage", "home", "house", "down payment", "afford"],
    answer: (country) =>
      `Before buying a home in ${country === "CA" ? "Canada" : "the United States"}, look at both your monthly payment ratio and total debt ratio, plus closing costs, property tax, insurance, and maintenance. Small extra principal payments early in a mortgage can save years of interest (always check your lender's prepayment rules first).`,
    links: (country) => [
      { label: "Mortgage Affordability", href: "/calculators/mortgage-affordability" },
      { label: "Mortgage Payoff", href: "/calculators/mortgage-payoff" },
      ...(country === "CA" ? [{ label: "FHSA Calculator", href: "/calculators/fhsa" }] : []),
    ],
  },
  {
    keywords: ["debt", "credit card", "apr", "loan", "payoff"],
    answer: () =>
      "When tackling debt, start by listing every balance, APR, and minimum payment on one sheet (like Move 5 in the **2027 Money Reset** workbook). Paying more than the minimum on high-APR credit cards dramatically reduces total interest because interest compounds on the remaining balance every month.",
    links: () => [
      { label: "Credit Card Payoff", href: "/calculators/credit-card-payoff" },
      { label: "Loan Payment Calculator", href: "/calculators/emi" },
      { label: "2027 Money Reset Toolkit", href: "/toolkit/2027-money-reset" },
    ],
  },
  {
    keywords: ["emergency", "buffer", "rainy day", "savings"],
    answer: () =>
      "A practical emergency fund typically targets **3 to 6 months of essential living expenses** (housing, groceries, utilities, insurance, minimum debt payments) kept liquid and low-risk. Start with a realistic initial buffer first, then build steadily.",
    links: () => [
      { label: "Emergency Fund Calculator", href: "/calculators/emergency-fund" },
      { label: "Savings Goal Calculator", href: "/calculators/savings" },
    ],
  },
  {
    keywords: ["tax", "withholding", "paycheck", "stub"],
    answer: (country) =>
      country === "CA"
        ? "In Canada, your take-home pay reflects Federal and Provincial income tax plus CPP/QPP and EI payroll deductions. Comparing your December and January pay stubs (Move 4 in the 2027 Money Reset workbook) helps spot annual limit resets and withholding changes."
        : "In the United States, your take-home pay reflects Federal and State income tax withholding plus Social Security and Medicare (FICA) and benefit deductions. Comparing your December and January pay stubs (Move 4 in the 2027 Money Reset workbook) helps explain net pay shifts.",
    links: (country) => [
      { label: country === "CA" ? "Canada Tax Estimator" : "US Tax Estimator", href: country === "CA" ? "/calculators/canada-tax-estimator" : "/calculators/us-tax-estimator" },
      { label: "2027 Money Reset Toolkit", href: "/toolkit/2027-money-reset" },
    ],
  },
  {
    keywords: ["workbook", "toolkit", "excel", "money reset", "budget", "bills", "subscription"],
    answer: () =>
      "The **2027 Money Reset Toolkit** is a free 9-sheet Excel workbook with an auto-linked Dashboard covering 7 practical moves: Money Wrapped, Recurring Bills audit, Personal Inflation scenarios, Dec vs Jan Paycheck Compare, Debt & Priorities, Payday Automation, and Salary & 5-Year Goals.",
    links: () => [
      { label: "2027 Money Reset Toolkit", href: "/toolkit/2027-money-reset" },
      { label: "Net Worth Calculator", href: "/calculators/net-worth" },
    ],
  },
  {
    keywords: ["retire", "retirement", "withdraw", "fire", "income", "invest", "compound"],
    answer: (country) =>
      `Long-term wealth relies on three levers you control: how much you save consistently, how long compounding works for you, and keeping fees and high-interest debt low. In retirement, coordinate portfolio withdrawals with ${country === "CA" ? "CPP and OAS" : "Social Security"} to model sustainable monthly income.`,
    links: (country) => [
      { label: "Retirement Income Planner", href: "/calculators/retirement-income" },
      { label: "Monthly Investing Calculator", href: "/calculators/sip" },
      { label: country === "CA" ? "Canada Hub (CAD)" : "USA Hub (USD)", href: country === "CA" ? "/canada" : "/usa" },
    ],
  },
];

export function answerFromKnowledgeBase(question: string, country: CountryCode): { answer: string; links: { label: string; href: string }[] } {
  const q = question.toLowerCase();
  for (const entry of KB) {
    if (entry.keywords.some((kw) => q.includes(kw))) {
      return { answer: entry.answer(country), links: entry.links(country) };
    }
  }
  return {
    answer:
      `Great question. In ${country === "CA" ? "Canada (CAD)" : "the United States (USD)"}, the clearest first step is to organize your real cash flow, high-interest debts, emergency buffer, and tax-advantaged accounts (${country === "CA" ? "RRSP, TFSA, FHSA" : "401(k), Roth IRA, Traditional IRA"}) using open formulas. Explore the tools below to model your scenario.`,
    links: [
      { label: "2027 Money Reset Toolkit", href: "/toolkit/2027-money-reset" },
      { label: "All 19 Calculators", href: "/calculators" },
      { label: country === "CA" ? "Canada Planning Hub" : "USA Planning Hub", href: country === "CA" ? "/canada" : "/usa" },
    ],
  };
}
