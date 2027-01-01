// Pure functions, unit tested in tests/unit/calculators.test.ts.

export type YearPoint = { year: number; base: number; extra: number };

/** Monthly contributions at the start of each month; monthly rate = annual rate / 12. */
export function sip(monthly: number, annualRate: number, years: number) {
  const r = annualRate / 1200;
  const valueAt = (months: number) =>
    r === 0 ? monthly * months : (monthly * (Math.pow(1 + r, months) - 1) * (1 + r)) / r;
  const invested = monthly * years * 12;
  const maturity = valueAt(years * 12);
  const series: YearPoint[] = Array.from({ length: years + 1 }, (_, year) => {
    const base = monthly * year * 12;
    return { year, base, extra: valueAt(year * 12) - base };
  });
  return { invested, maturity, returns: maturity - invested, series };
}

/** Reducing-balance loan with equal monthly instalments. */
export function emi(principal: number, annualRate: number, months: number) {
  const r = annualRate / 1200;
  const factor = Math.pow(1 + r, months);
  const payment = r === 0 ? principal / months : (principal * r * factor) / (factor - 1);
  const series: YearPoint[] = [];
  let balance = principal;
  let yearPrincipal = 0;
  let yearInterest = 0;
  for (let m = 1; m <= months; m++) {
    const interest = balance * r;
    balance -= payment - interest;
    yearInterest += interest;
    yearPrincipal += payment - interest;
    if (m % 12 === 0 || m === months) {
      series.push({ year: Math.ceil(m / 12), base: yearPrincipal, extra: yearInterest });
      yearPrincipal = yearInterest = 0;
    }
  }
  const total = payment * months;
  return { payment, total, interest: total - principal, series };
}

export function compound(principal: number, annualRate: number, years: number, perYear: number) {
  const valueAt = (y: number) => principal * Math.pow(1 + annualRate / 100 / perYear, perYear * y);
  const future = valueAt(years);
  const series: YearPoint[] = Array.from({ length: years + 1 }, (_, year) => ({
    year,
    base: principal,
    extra: valueAt(year) - principal,
  }));
  return { future, interest: future - principal, series };
}

export function inflation(amount: number, annualRate: number, years: number) {
  const valueAt = (y: number) => amount * Math.pow(1 + annualRate / 100, y);
  const future = valueAt(years);
  const series: YearPoint[] = Array.from({ length: years + 1 }, (_, year) => ({
    year,
    base: amount,
    extra: valueAt(year) - amount,
  }));
  return { future, increase: future - amount, purchasingPower: (amount * amount) / future, series };
}

const MAX_MONTHS = 1200;

/** Simulated month by month: growth on the balance, then the contribution. Null = not reached in 100 years. */
export function savingsGoal(target: number, current: number, annualRate: number, monthly: number) {
  const r = annualRate / 1200;
  let balance = current;
  let contributed = current;
  let months = 0;
  const series: YearPoint[] = [{ year: 0, base: current, extra: 0 }];
  // half a paisa of tolerance so exact division (12 x 1000 = 12000) is not pushed a month later
  while (balance < target - 0.005 && months < MAX_MONTHS) {
    balance = balance * (1 + r) + monthly;
    contributed += monthly;
    months++;
    if (months % 12 === 0) series.push({ year: months / 12, base: contributed, extra: balance - contributed });
  }
  if (balance < target - 0.005) return { months: null, contributed: null, growth: null, series: [] };
  if (months % 12) series.push({ year: months / 12, base: contributed, extra: balance - contributed });
  return { months, contributed, growth: balance - contributed, series };
}

export type NetWorthInput = {
  cash: number;
  bank: number;
  investments: number;
  property: number;
  loans: number;
  other: number;
};

export function netWorth(input: NetWorthInput) {
  const assets = input.cash + input.bank + input.investments + input.property;
  const liabilities = input.loans + input.other;
  return { assets, liabilities, net: assets - liabilities };
}

// ---------------------------------------------------------------- Phase 4: USA & Canada Financial Engine

/** Generic retirement account growth (401k, Roth IRA, Traditional IRA, RRSP, TFSA, FHSA). */
export function retirementAccount(input: {
  currentBalance: number;
  annualContribution: number;
  employerMatchAnnual?: number;
  annualRate: number;
  years: number;
}) {
  const { currentBalance, annualContribution, employerMatchAnnual = 0, annualRate, years } = input;
  const r = annualRate / 1200;
  const monthlySelf = annualContribution / 12;
  const monthlyMatch = employerMatchAnnual / 12;
  let balance = currentBalance;
  let selfTotal = currentBalance;
  let matchTotal = 0;
  const series: YearPoint[] = [{ year: 0, base: currentBalance, extra: 0 }];
  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + r) + monthlySelf + monthlyMatch;
      selfTotal += monthlySelf;
      matchTotal += monthlyMatch;
    }
    const contributed = selfTotal + matchTotal;
    series.push({ year: y, base: contributed, extra: Math.max(0, balance - contributed) });
  }
  const totalContributed = selfTotal + matchTotal;
  return {
    futureValue: balance,
    selfContributed: selfTotal,
    employerMatchTotal: matchTotal,
    totalContributed,
    growth: Math.max(0, balance - totalContributed),
    series,
  };
}

/** Mortgage affordability based on gross income, housing ratio %, existing monthly debts, and down payment. */
export function mortgageAffordability(input: {
  annualIncome: number;
  monthlyDebts: number;
  downPayment: number;
  annualRate: number;
  years: number;
  housingRatioPct?: number;
  totalDebtRatioPct?: number;
}) {
  const monthlyIncome = input.annualIncome / 12;
  const maxHousing = monthlyIncome * ((input.housingRatioPct ?? 28) / 100);
  const maxTotalDebt = monthlyIncome * ((input.totalDebtRatioPct ?? 36) / 100) - input.monthlyDebts;
  const maxMonthlyPayment = Math.max(0, Math.min(maxHousing, maxTotalDebt));
  const months = input.years * 12;
  const r = input.annualRate / 1200;
  const maxLoan =
    maxMonthlyPayment <= 0
      ? 0
      : r === 0
        ? maxMonthlyPayment * months
        : (maxMonthlyPayment * (1 - Math.pow(1 + r, -months))) / r;
  return {
    maxMonthlyPayment,
    maxLoan,
    maxHomePrice: maxLoan + input.downPayment,
    downPayment: input.downPayment,
  };
}

/** Compares standard mortgage payoff vs adding an extra monthly payment. */
export function mortgagePayoff(balance: number, annualRate: number, monthlyPayment: number, extraMonthly: number) {
  const simulate = (payment: number) => {
    const r = annualRate / 1200;
    if (payment <= balance * r) return { months: null, totalInterest: null, series: [] as YearPoint[] };
    let rem = balance;
    let months = 0;
    let totalInterest = 0;
    let yearPrincipal = 0;
    let yearInterest = 0;
    const series: YearPoint[] = [];
    while (rem > 0.01 && months < MAX_MONTHS) {
      const interest = rem * r;
      const principalPaid = Math.min(rem, payment - interest);
      rem -= principalPaid;
      totalInterest += interest;
      yearPrincipal += principalPaid;
      yearInterest += interest;
      months++;
      if (months % 12 === 0 || rem <= 0.01) {
        series.push({ year: Math.ceil(months / 12), base: yearPrincipal, extra: yearInterest });
        yearPrincipal = yearInterest = 0;
      }
    }
    return { months, totalInterest, series };
  };
  const baseline = simulate(monthlyPayment);
  const accelerated = simulate(monthlyPayment + extraMonthly);
  const monthsSaved = baseline.months !== null && accelerated.months !== null ? Math.max(0, baseline.months - accelerated.months) : null;
  const interestSaved = baseline.totalInterest !== null && accelerated.totalInterest !== null ? Math.max(0, baseline.totalInterest - accelerated.totalInterest) : null;
  return { baseline, accelerated, monthsSaved, interestSaved };
}

/** Credit card payoff timeline and total interest at fixed monthly payment. */
export function creditCardPayoff(balance: number, apr: number, monthlyPayment: number) {
  const r = apr / 1200;
  if (balance <= 0) return { months: 0, totalInterest: 0, totalPaid: 0, series: [] as YearPoint[] };
  if (monthlyPayment <= balance * r) return { months: null, totalInterest: null, totalPaid: null, series: [] as YearPoint[] };
  let rem = balance;
  let months = 0;
  let totalInterest = 0;
  let yearPrincipal = 0;
  let yearInterest = 0;
  const series: YearPoint[] = [];
  while (rem > 0.01 && months < MAX_MONTHS) {
    const interest = rem * r;
    const principalPaid = Math.min(rem, monthlyPayment - interest);
    rem -= principalPaid;
    totalInterest += interest;
    yearPrincipal += principalPaid;
    yearInterest += interest;
    months++;
    if (months % 12 === 0 || rem <= 0.01) {
      series.push({ year: Math.ceil(months / 12), base: yearPrincipal, extra: yearInterest });
      yearPrincipal = yearInterest = 0;
    }
  }
  return { months, totalInterest, totalPaid: balance + totalInterest, series };
}

/** Emergency fund sizing and timeline. */
export function emergencyFund(monthlyEssentials: number, targetMonths: number, currentSavings: number, monthlyContribution: number) {
  const target = monthlyEssentials * targetMonths;
  const gap = Math.max(0, target - currentSavings);
  const monthsToGoal = gap === 0 ? 0 : monthlyContribution > 0 ? Math.ceil(gap / monthlyContribution) : null;
  const fundedPct = target > 0 ? Math.min(100, (currentSavings / target) * 100) : 100;
  return { target, gap, monthsToGoal, fundedPct };
}

/** Retirement income sustainability projection. */
export function retirementIncome(input: {
  portfolio: number;
  withdrawalRatePct: number;
  annualReturnPct: number;
  years: number;
  otherMonthlyIncome: number;
}) {
  const annualPortfolioDraw = input.portfolio * (input.withdrawalRatePct / 100);
  const monthlyPortfolioDraw = annualPortfolioDraw / 12;
  const totalMonthlyIncome = monthlyPortfolioDraw + input.otherMonthlyIncome;
  const r = input.annualReturnPct / 100;
  let bal = input.portfolio;
  const series: YearPoint[] = [{ year: 0, base: bal, extra: 0 }];
  let depletedYear: number | null = null;
  for (let y = 1; y <= input.years; y++) {
    const growth = bal * r;
    bal = Math.max(0, bal + growth - annualPortfolioDraw);
    if (bal === 0 && depletedYear === null) depletedYear = y;
    series.push({ year: y, base: bal, extra: annualPortfolioDraw });
  }
  return { monthlyPortfolioDraw, totalMonthlyIncome, annualTotalIncome: totalMonthlyIncome * 12, endingBalance: bal, depletedYear, series };
}

/** Transparent effective-rate tax estimator (uses user-entered rates — never invents official brackets). */
export function effectiveTaxEstimate(grossIncome: number, preTaxDeductions: number, federalEffectivePct: number, regionalEffectivePct: number) {
  const taxableIncome = Math.max(0, grossIncome - preTaxDeductions);
  const federalTax = taxableIncome * (federalEffectivePct / 100);
  const regionalTax = taxableIncome * (regionalEffectivePct / 100);
  const totalTax = federalTax + regionalTax;
  const netAnnual = Math.max(0, grossIncome - totalTax);
  const combinedRatePct = grossIncome > 0 ? (totalTax / grossIncome) * 100 : 0;
  return { taxableIncome, federalTax, regionalTax, totalTax, netAnnual, netMonthly: netAnnual / 12, combinedRatePct };
}
