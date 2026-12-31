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
