import { describe, expect, it } from "vitest";
import {
  compound,
  creditCardPayoff,
  effectiveTaxEstimate,
  emergencyFund,
  emi,
  inflation,
  mortgageAffordability,
  mortgagePayoff,
  netWorth,
  retirementAccount,
  retirementIncome,
  savingsGoal,
  sip,
} from "@/lib/calculators";
import { formatINR, formatINRShort, formatMonths } from "@/lib/format";

/** Independent month-by-month simulations check the closed-form formulas. */
describe("calculators", () => {
  it("SIP matches a simulation and a known value", () => {
    let balance = 0;
    for (let i = 0; i < 180; i++) balance = (balance + 10000) * (1 + 0.12 / 12);
    const r = sip(10000, 12, 15);
    expect(r.maturity).toBeCloseTo(balance, 4);
    expect(Math.round(r.maturity)).toBe(5045760); // widely published figure for 10,000 x 15 years at 12%
    expect(r.invested).toBe(1800000);
    expect(r.series).toHaveLength(16);
  });
  it("SIP with a zero return is just the money put in", () => expect(sip(500, 0, 2).maturity).toBe(12000));

  it("EMI matches a known value and pays the loan off exactly", () => {
    const r = emi(1000000, 10, 120);
    expect(r.payment).toBeCloseTo(13215.07, 2);
    let balance = 1000000;
    for (let i = 0; i < 120; i++) balance = balance * (1 + 0.1 / 12) - r.payment;
    expect(balance).toBeCloseTo(0, 3);
    expect(r.series.reduce((s, p) => s + p.base, 0)).toBeCloseTo(1000000, 3);
    expect(r.series.reduce((s, p) => s + p.extra, 0)).toBeCloseTo(r.interest, 3);
  });
  it("EMI at 0% divides the loan evenly", () => expect(emi(120000, 0, 12)).toMatchObject({ payment: 10000, interest: 0 }));

  it("compounds at each frequency", () => {
    expect(compound(100000, 10, 2, 1).future).toBeCloseTo(121000, 6);
    expect(compound(100000, 8, 1, 4).future).toBeCloseTo(108243.216, 3);
    expect(compound(1000, 5, 3, 12).future).toBeGreaterThan(compound(1000, 5, 3, 1).future);
  });
  it("inflates and deflates consistently", () => {
    const r = inflation(1000, 6, 10);
    expect(r.future).toBeCloseTo(1790.85, 2);
    expect(r.purchasingPower).toBeCloseTo(1000 / 1.06 ** 10, 6);
  });
  it("finds the month a savings goal is reached", () => {
    expect(savingsGoal(12000, 0, 0, 1000).months).toBe(12);
    expect(savingsGoal(100, 100, 5, 10).months).toBe(0);
    expect(savingsGoal(1e6, 0, 0, 0).months).toBeNull();
    const r = savingsGoal(1000000, 100000, 6, 10000);
    let balance = 100000;
    for (let i = 0; i < r.months! - 1; i++) balance = balance * 1.005 + 10000;
    expect(balance).toBeLessThan(1000000);
    expect(balance * 1.005 + 10000).toBeGreaterThanOrEqual(1000000);
  });
  it("net worth can be negative", () => {
    expect(netWorth({ cash: 1, bank: 2, investments: 3, property: 4, loans: 20, other: 5 })).toEqual({ assets: 10, liabilities: 25, net: -15 });
  });
  it("formats Indian currency", () => {
    expect(formatINR(1234567.6)).toBe("₹12,34,568");
    expect(formatINR(-0.2)).toBe("₹0");
    expect([1500, 250000, 32000000].map(formatINRShort)).toEqual(["₹1.5 K", "₹2.5 L", "₹3.2 Cr"]);
    expect([formatMonths(0), formatMonths(13), formatMonths(24)]).toEqual(["0 months", "1 year 1 month", "2 years"]);
  });
  it("Phase 4: retirementAccount calculates employer match and compounding", () => {
    const r = retirementAccount({ currentBalance: 10000, annualContribution: 6000, employerMatchAnnual: 2400, annualRate: 0, years: 10 });
    expect(r.selfContributed).toBeCloseTo(70000, 0);
    expect(r.employerMatchTotal).toBeCloseTo(24000, 0);
    expect(r.futureValue).toBeCloseTo(94000, 0);
    const grown = retirementAccount({ currentBalance: 10000, annualContribution: 6000, annualRate: 8, years: 20 });
    expect(grown.futureValue).toBeGreaterThan(grown.totalContributed);
  });
  it("Phase 4: mortgage, credit card, emergency fund, retirement income & tax formulas", () => {
    const aff = mortgageAffordability({ annualIncome: 120000, monthlyDebts: 500, downPayment: 60000, annualRate: 6, years: 30 });
    expect(aff.maxMonthlyPayment).toBeCloseTo(2800, 0);
    expect(aff.maxHomePrice).toBeGreaterThan(aff.downPayment);

    const mp = mortgagePayoff(300000, 6, 2000, 400);
    expect(mp.monthsSaved!).toBeGreaterThan(50);
    expect(mp.interestSaved!).toBeGreaterThan(50000);

    const cc = creditCardPayoff(5000, 20, 250);
    expect(cc.months).toBe(25);
    expect(creditCardPayoff(5000, 24, 50).months).toBeNull();

    const ef = emergencyFund(4000, 6, 8000, 800);
    expect(ef.target).toBe(24000);
    expect(ef.gap).toBe(16000);
    expect(ef.monthsToGoal).toBe(20);

    const ri = retirementIncome({ portfolio: 1000000, withdrawalRatePct: 4, annualReturnPct: 5, years: 30, otherMonthlyIncome: 2000 });
    expect(ri.totalMonthlyIncome).toBeCloseTo(5333.33, 1);
    expect(ri.depletedYear).toBeNull();

    const tax = effectiveTaxEstimate(100000, 15000, 15, 5);
    expect(tax.taxableIncome).toBe(85000);
    expect(tax.totalTax).toBeCloseTo(17000, 2);
    expect(tax.netAnnual).toBeCloseTo(83000, 2);
  });
});
