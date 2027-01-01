"use client";

import { StackedChart } from "@/components/charts/stacked-chart";
import { useCountry } from "@/components/site/country";
import {
  creditCardPayoff,
  effectiveTaxEstimate,
  emergencyFund,
  mortgageAffordability,
  mortgagePayoff,
  retirementAccount,
  retirementIncome,
} from "@/lib/calculators";
import { formatMoney } from "@/lib/country";
import { formatMonths } from "@/lib/format";
import { CalculatorActions } from "./actions";
import { NumberField, useField, type FieldSpec } from "./field";
import { CalculatorShell, FixInputs, Results } from "./shell";

const MAX = 1e8;
const rate = (label: string, max = 35, min = 0): FieldSpec => ({ label, min, max, step: 0.1, unit: "%" });
const yrs = (label: string, max = 50, sliderMax = 40): FieldSpec => ({ label, min: 1, max, sliderMax, unit: "years", integer: true });

export function Calc401k() {
  const balance = useField(25000, { label: "Current 401(k) balance", min: 0, max: MAX, sliderMax: 500000, step: 1000, unit: "$" });
  const salary = useField(85000, { label: "Annual gross salary", min: 1000, max: MAX, sliderMax: 300000, step: 1000, unit: "$" });
  const empPct = useField(10, rate("Your contribution (% of salary)", 50));
  const matchPct = useField(4, rate("Employer match (% of salary)", 20));
  const ret = useField(8, rate("Expected annual return", 20));
  const years = useField(25, yrs("Years until retirement"));
  const ready = [balance, salary, empPct, matchPct, ret, years].every((f) => f.value !== null);
  const annualSelf = ready ? (salary.value! * empPct.value!) / 100 : 0;
  const annualMatch = ready ? (salary.value! * matchPct.value!) / 100 : 0;
  const r = ready
    ? retirementAccount({ currentBalance: balance.value!, annualContribution: annualSelf, employerMatchAnnual: annualMatch, annualRate: ret.value!, years: years.value! })
    : null;
  const fmt = (n: number) => formatMoney(n, "US");
  return (
    <CalculatorShell inputs={<>{[balance, salary, empPct, matchPct, ret, years].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Projected 401(k) balance", value: fmt(r.futureValue) }}
            rows={[
              { label: "Your contributions + starting balance", value: fmt(r.selfContributed) },
              { label: "Employer match total", value: fmt(r.employerMatchTotal) },
              { label: "Estimated investment growth", value: fmt(r.growth) },
            ]}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Contributions" extraLabel="Investment growth" caption="401(k) balance by year" /></div>
          <CalculatorActions slug="401k" label="401(k) Calculator" country="US" inputs={{ Salary: fmt(salary.value!), "Your %": `${empPct.value}%`, "Match %": `${matchPct.value}%`, Years: years.value! }} outputs={{ "Projected Balance": fmt(r.futureValue), "Employer Match": fmt(r.employerMatchTotal), Growth: fmt(r.growth) }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function CalcRothIra() {
  const balance = useField(10000, { label: "Current Roth IRA balance", min: 0, max: MAX, sliderMax: 250000, step: 1000, unit: "$" });
  const annual = useField(7000, { label: "Annual contribution", min: 0, max: 50000, sliderMax: 15000, step: 250, unit: "$" });
  const ret = useField(8, rate("Expected annual return", 20));
  const years = useField(25, yrs("Years until retirement"));
  const ready = [balance, annual, ret, years].every((f) => f.value !== null);
  const r = ready ? retirementAccount({ currentBalance: balance.value!, annualContribution: annual.value!, annualRate: ret.value!, years: years.value! }) : null;
  const fmt = (n: number) => formatMoney(n, "US");
  return (
    <CalculatorShell inputs={<>{[balance, annual, ret, years].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Projected tax-free balance", value: fmt(r.futureValue) }}
            rows={[{ label: "Total contributed", value: fmt(r.totalContributed) }, { label: "Tax-free growth", value: fmt(r.growth) }]}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Contributed" extraLabel="Tax-free growth" caption="Roth IRA balance by year" /></div>
          <CalculatorActions slug="roth-ira" label="Roth IRA Calculator" country="US" inputs={{ "Starting Balance": fmt(balance.value!), "Annual Contribution": fmt(annual.value!), Return: `${ret.value}%`, Years: years.value! }} outputs={{ "Projected Balance": fmt(r.futureValue), "Total Contributed": fmt(r.totalContributed), "Tax-Free Growth": fmt(r.growth) }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function CalcTraditionalIra() {
  const balance = useField(10000, { label: "Current Traditional IRA balance", min: 0, max: MAX, sliderMax: 250000, step: 1000, unit: "$" });
  const annual = useField(7000, { label: "Annual contribution", min: 0, max: 50000, sliderMax: 15000, step: 250, unit: "$" });
  const ret = useField(8, rate("Expected annual return", 20));
  const years = useField(25, yrs("Years until retirement"));
  const taxNow = useField(22, rate("Current marginal tax rate", 50));
  const taxLater = useField(15, rate("Estimated retirement tax rate", 50));
  const ready = [balance, annual, ret, years, taxNow, taxLater].every((f) => f.value !== null);
  const r = ready ? retirementAccount({ currentBalance: balance.value!, annualContribution: annual.value!, annualRate: ret.value!, years: years.value! }) : null;
  const fmt = (n: number) => formatMoney(n, "US");
  return (
    <CalculatorShell inputs={<>{[balance, annual, ret, years, taxNow, taxLater].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Projected pre-tax balance", value: fmt(r.futureValue) }}
            rows={[
              { label: "Est. annual tax deduction today", value: fmt((annual.value! * taxNow.value!) / 100) },
              { label: "Illustrative after-tax value", value: fmt(r.futureValue * (1 - taxLater.value! / 100)) },
              { label: "Total growth", value: fmt(r.growth) },
            ]}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Contributed" extraLabel="Tax-deferred growth" caption="Traditional IRA balance by year" /></div>
          <CalculatorActions slug="traditional-ira" label="Traditional IRA Calculator" country="US" inputs={{ "Annual Contribution": fmt(annual.value!), Years: years.value!, "Current Tax %": `${taxNow.value}%` }} outputs={{ "Pre-Tax Balance": fmt(r.futureValue), "Est. Annual Tax Savings": fmt((annual.value! * taxNow.value!) / 100) }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function CalcUsTax() {
  const gross = useField(95000, { label: "Annual gross income", min: 1000, max: MAX, sliderMax: 400000, step: 1000, unit: "$" });
  const ded = useField(15000, { label: "Pre-tax deductions (401k, IRA, standard)", min: 0, max: MAX, sliderMax: 100000, step: 500, unit: "$" });
  const fed = useField(14, rate("Your effective Federal tax rate", 45));
  const state = useField(5, rate("Your effective State tax rate", 20));
  const ready = [gross, ded, fed, state].every((f) => f.value !== null);
  const r = ready ? effectiveTaxEstimate(gross.value!, ded.value!, fed.value!, state.value!) : null;
  const fmt = (n: number) => formatMoney(n, "US");
  return (
    <CalculatorShell inputs={<>{[gross, ded, fed, state].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Estimated annual take-home", value: fmt(r.netAnnual) }}
            rows={[
              { label: "Estimated monthly take-home", value: fmt(r.netMonthly) },
              { label: "Taxable income", value: fmt(r.taxableIncome) },
              { label: "Estimated Federal tax", value: fmt(r.federalTax) },
              { label: "Estimated State tax", value: fmt(r.regionalTax) },
              { label: "Combined effective rate on gross", value: `${r.combinedRatePct.toFixed(1)}%` },
            ]}
          />
          <CalculatorActions slug="us-tax-estimator" label="US Tax Estimator" country="US" inputs={{ Gross: fmt(gross.value!), Deductions: fmt(ded.value!), "Federal %": `${fed.value}%`, "State %": `${state.value}%` }} outputs={{ "Net Annual": fmt(r.netAnnual), "Net Monthly": fmt(r.netMonthly), "Total Tax": fmt(r.totalTax) }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function CalcRrsp() {
  const balance = useField(20000, { label: "Current RRSP balance (CAD)", min: 0, max: MAX, sliderMax: 500000, step: 1000, unit: "$" });
  const annual = useField(10000, { label: "Annual RRSP contribution (CAD)", min: 0, max: 100000, sliderMax: 35000, step: 500, unit: "$" });
  const ret = useField(7, rate("Expected annual return", 20));
  const years = useField(25, yrs("Years until retirement"));
  const marginal = useField(30, rate("Marginal tax rate (Fed + Prov)", 55));
  const ready = [balance, annual, ret, years, marginal].every((f) => f.value !== null);
  const r = ready ? retirementAccount({ currentBalance: balance.value!, annualContribution: annual.value!, annualRate: ret.value!, years: years.value! }) : null;
  const fmt = (n: number) => formatMoney(n, "CA");
  return (
    <CalculatorShell inputs={<>{[balance, annual, ret, years, marginal].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Projected RRSP balance", value: fmt(r.futureValue) }}
            rows={[
              { label: "Est. annual tax reduction", value: fmt((annual.value! * marginal.value!) / 100) },
              { label: "Total contributed", value: fmt(r.totalContributed) },
              { label: "Tax-deferred growth", value: fmt(r.growth) },
            ]}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Contributed" extraLabel="Tax-deferred growth" caption="RRSP balance by year (CAD)" /></div>
          <CalculatorActions slug="rrsp" label="RRSP Calculator" country="CA" inputs={{ "Annual RRSP": fmt(annual.value!), Years: years.value!, "Marginal Tax %": `${marginal.value}%` }} outputs={{ "Projected Balance": fmt(r.futureValue), "Est. Annual Tax Savings": fmt((annual.value! * marginal.value!) / 100) }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function CalcTfsa() {
  const balance = useField(15000, { label: "Current TFSA balance (CAD)", min: 0, max: MAX, sliderMax: 250000, step: 1000, unit: "$" });
  const annual = useField(7000, { label: "Annual TFSA contribution (CAD)", min: 0, max: 50000, sliderMax: 15000, step: 250, unit: "$" });
  const ret = useField(7.5, rate("Expected annual return", 20));
  const years = useField(20, yrs("Investment horizon"));
  const ready = [balance, annual, ret, years].every((f) => f.value !== null);
  const r = ready ? retirementAccount({ currentBalance: balance.value!, annualContribution: annual.value!, annualRate: ret.value!, years: years.value! }) : null;
  const fmt = (n: number) => formatMoney(n, "CA");
  return (
    <CalculatorShell inputs={<>{[balance, annual, ret, years].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Projected tax-free TFSA value", value: fmt(r.futureValue) }}
            rows={[{ label: "Total contributed", value: fmt(r.totalContributed) }, { label: "Tax-free growth", value: fmt(r.growth) }]}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Contributed" extraLabel="Tax-free growth" caption="TFSA balance by year (CAD)" /></div>
          <CalculatorActions slug="tfsa" label="TFSA Calculator" country="CA" inputs={{ "Starting Balance": fmt(balance.value!), "Annual Contribution": fmt(annual.value!), Years: years.value! }} outputs={{ "Projected Balance": fmt(r.futureValue), "Tax-Free Growth": fmt(r.growth) }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function CalcFhsa() {
  const balance = useField(0, { label: "Current FHSA balance (CAD)", min: 0, max: 100000, sliderMax: 40000, step: 500, unit: "$" });
  const annual = useField(8000, { label: "Annual FHSA contribution (CAD)", min: 0, max: 16000, sliderMax: 8000, step: 250, unit: "$" });
  const ret = useField(6, rate("Expected annual return", 15));
  const years = useField(5, yrs("Years until home purchase", 15, 15));
  const marginal = useField(30, rate("Marginal tax rate (Fed + Prov)", 55));
  const ready = [balance, annual, ret, years, marginal].every((f) => f.value !== null);
  const r = ready ? retirementAccount({ currentBalance: balance.value!, annualContribution: annual.value!, annualRate: ret.value!, years: years.value! }) : null;
  const fmt = (n: number) => formatMoney(n, "CA");
  return (
    <CalculatorShell inputs={<>{[balance, annual, ret, years, marginal].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Projected tax-free home fund", value: fmt(r.futureValue) }}
            rows={[
              { label: "Est. annual tax savings", value: fmt((annual.value! * marginal.value!) / 100) },
              { label: "Total contributed", value: fmt(r.totalContributed) },
              { label: "Tax-free growth", value: fmt(r.growth) },
            ]}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Contributed" extraLabel="Tax-free growth" caption="FHSA balance by year (CAD)" /></div>
          <CalculatorActions slug="fhsa" label="FHSA Calculator" country="CA" inputs={{ "Annual FHSA": fmt(annual.value!), Years: years.value!, "Marginal Tax %": `${marginal.value}%` }} outputs={{ "Projected Home Fund": fmt(r.futureValue), "Est. Annual Tax Savings": fmt((annual.value! * marginal.value!) / 100) }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function CalcCanadaTax() {
  const gross = useField(95000, { label: "Annual gross income (CAD)", min: 1000, max: MAX, sliderMax: 400000, step: 1000, unit: "$" });
  const ded = useField(10000, { label: "RRSP / FHSA deductions (CAD)", min: 0, max: MAX, sliderMax: 80000, step: 500, unit: "$" });
  const fed = useField(15, rate("Your effective Federal tax rate", 40));
  const prov = useField(9, rate("Your effective Provincial tax rate", 30));
  const ready = [gross, ded, fed, prov].every((f) => f.value !== null);
  const r = ready ? effectiveTaxEstimate(gross.value!, ded.value!, fed.value!, prov.value!) : null;
  const fmt = (n: number) => formatMoney(n, "CA");
  return (
    <CalculatorShell inputs={<>{[gross, ded, fed, prov].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Estimated annual take-home", value: fmt(r.netAnnual) }}
            rows={[
              { label: "Estimated monthly take-home", value: fmt(r.netMonthly) },
              { label: "Taxable income", value: fmt(r.taxableIncome) },
              { label: "Estimated Federal tax", value: fmt(r.federalTax) },
              { label: "Estimated Provincial tax", value: fmt(r.regionalTax) },
              { label: "Combined effective rate on gross", value: `${r.combinedRatePct.toFixed(1)}%` },
            ]}
          />
          <CalculatorActions slug="canada-tax-estimator" label="Canada Tax Estimator" country="CA" inputs={{ Gross: fmt(gross.value!), Deductions: fmt(ded.value!), "Federal %": `${fed.value}%`, "Provincial %": `${prov.value}%` }} outputs={{ "Net Annual": fmt(r.netAnnual), "Net Monthly": fmt(r.netMonthly), "Total Tax": fmt(r.totalTax) }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function CalcMortgageAffordability() {
  const { country } = useCountry();
  const income = useField(110000, { label: "Annual household gross income", min: 10000, max: MAX, sliderMax: 500000, step: 2500, unit: "$" });
  const debts = useField(400, { label: "Existing monthly debt payments", min: 0, max: 50000, sliderMax: 5000, step: 50, unit: "$" });
  const down = useField(60000, { label: "Down payment", min: 0, max: MAX, sliderMax: 500000, step: 2500, unit: "$" });
  const annual = useField(6.2, rate("Mortgage interest rate", 15));
  const years = useField(30, yrs("Amortization period", 35, 30));
  const ready = [income, debts, down, annual, years].every((f) => f.value !== null);
  const r = ready ? mortgageAffordability({ annualIncome: income.value!, monthlyDebts: debts.value!, downPayment: down.value!, annualRate: annual.value!, years: years.value! }) : null;
  const fmt = (n: number) => formatMoney(n, country);
  return (
    <CalculatorShell inputs={<>{[income, debts, down, annual, years].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Estimated max home price", value: fmt(r.maxHomePrice) }}
            rows={[
              { label: "Estimated max mortgage", value: fmt(r.maxLoan) },
              { label: "Down payment", value: fmt(r.downPayment) },
              { label: "Est. monthly principal & interest", value: fmt(r.maxMonthlyPayment) },
            ]}
          />
          <CalculatorActions slug="mortgage-affordability" label="Mortgage Affordability" country={country} inputs={{ Income: fmt(income.value!), "Monthly Debts": fmt(debts.value!), "Down Payment": fmt(down.value!), Rate: `${annual.value}%` }} outputs={{ "Max Home Price": fmt(r.maxHomePrice), "Max Mortgage": fmt(r.maxLoan), "Max Monthly Payment": fmt(r.maxMonthlyPayment) }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function CalcMortgagePayoff() {
  const { country } = useCountry();
  const balance = useField(320000, { label: "Remaining mortgage balance", min: 1000, max: MAX, sliderMax: 1500000, step: 5000, unit: "$" });
  const annual = useField(6.2, rate("Interest rate", 15));
  const current = useField(2100, { label: "Current monthly P&I payment", min: 100, max: 100000, sliderMax: 10000, step: 50, unit: "$" });
  const extra = useField(300, { label: "Extra monthly principal payment", min: 0, max: 50000, sliderMax: 3000, step: 50, unit: "$" });
  const ready = [balance, annual, current, extra].every((f) => f.value !== null);
  const r = ready ? mortgagePayoff(balance.value!, annual.value!, current.value!, extra.value!) : null;
  const fmt = (n: number) => formatMoney(n, country);
  return (
    <CalculatorShell inputs={<>{[balance, annual, current, extra].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {!r ? <FixInputs /> : r.baseline.months === null || r.accelerated.months === null ? (
        <p role="status" className="flex min-h-60 items-center justify-center text-center text-muted-foreground">
          Monthly payment must exceed the first month&apos;s interest ({fmt((balance.value! * annual.value!) / 1200)}) to pay down the balance.
        </p>
      ) : (
        <>
          <Results
            headline={{ label: "Total interest saved", value: fmt(r.interestSaved ?? 0) }}
            rows={[
              { label: "Time saved", value: formatMonths(r.monthsSaved ?? 0) },
              { label: "New payoff time", value: formatMonths(r.accelerated.months) },
              { label: "Original payoff time", value: formatMonths(r.baseline.months) },
            ]}
          />
          <div className="mt-7"><StackedChart kind="bars" data={r.accelerated.series} baseLabel="Principal" extraLabel="Interest" caption="Accelerated annual principal vs interest" /></div>
          <CalculatorActions slug="mortgage-payoff" label="Mortgage Payoff" country={country} inputs={{ Balance: fmt(balance.value!), Rate: `${annual.value}%`, "Extra Monthly": fmt(extra.value!) }} outputs={{ "Interest Saved": fmt(r.interestSaved ?? 0), "Time Saved": formatMonths(r.monthsSaved ?? 0) }} />
        </>
      )}
    </CalculatorShell>
  );
}

export function CalcCreditCardPayoff() {
  const { country } = useCountry();
  const balance = useField(8500, { label: "Credit card balance", min: 100, max: 500000, sliderMax: 50000, step: 100, unit: "$" });
  const apr = useField(21.9, rate("Card APR", 40));
  const payment = useField(350, { label: "Planned monthly payment", min: 25, max: 50000, sliderMax: 3000, step: 25, unit: "$" });
  const ready = [balance, apr, payment].every((f) => f.value !== null);
  const r = ready ? creditCardPayoff(balance.value!, apr.value!, payment.value!) : null;
  const fmt = (n: number) => formatMoney(n, country);
  return (
    <CalculatorShell inputs={<>{[balance, apr, payment].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {!r ? <FixInputs /> : r.months === null ? (
        <p role="status" className="flex min-h-60 items-center justify-center text-center text-muted-foreground">
          Your payment is lower than monthly interest ({fmt((balance.value! * apr.value!) / 1200)}). Increase the monthly payment to pay off this card.
        </p>
      ) : (
        <>
          <Results
            headline={{ label: "Time to debt-free", value: formatMonths(r.months) }}
            rows={[{ label: "Total interest paid", value: fmt(r.totalInterest ?? 0) }, { label: "Total amount repaid", value: fmt(r.totalPaid ?? 0) }]}
          />
          <div className="mt-7"><StackedChart kind="bars" data={r.series} baseLabel="Principal" extraLabel="Interest" caption="Annual principal vs interest paid" /></div>
          <CalculatorActions slug="credit-card-payoff" label="Credit Card Payoff" country={country} inputs={{ Balance: fmt(balance.value!), APR: `${apr.value}%`, "Monthly Payment": fmt(payment.value!) }} outputs={{ "Months to Payoff": r.months, "Total Interest": fmt(r.totalInterest ?? 0) }} />
        </>
      )}
    </CalculatorShell>
  );
}

export function CalcEmergencyFund() {
  const { country } = useCountry();
  const essentials = useField(4000, { label: "Monthly essential expenses", min: 200, max: 100000, sliderMax: 15000, step: 100, unit: "$" });
  const targetMonths = useField(6, { label: "Target months of cover", min: 1, max: 18, sliderMax: 12, unit: "months", integer: true });
  const current = useField(6000, { label: "Current emergency savings", min: 0, max: MAX, sliderMax: 100000, step: 500, unit: "$" });
  const monthly = useField(600, { label: "Monthly amount you can save", min: 0, max: 50000, sliderMax: 5000, step: 50, unit: "$" });
  const ready = [essentials, targetMonths, current, monthly].every((f) => f.value !== null);
  const r = ready ? emergencyFund(essentials.value!, targetMonths.value!, current.value!, monthly.value!) : null;
  const fmt = (n: number) => formatMoney(n, country);
  return (
    <CalculatorShell inputs={<>{[essentials, targetMonths, current, monthly].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Target emergency fund", value: fmt(r.target) }}
            rows={[
              { label: "Current progress", value: `${r.fundedPct.toFixed(0)}% funded` },
              { label: "Remaining gap", value: fmt(r.gap) },
              { label: "Time to reach target", value: r.monthsToGoal === null ? "Add a monthly contribution" : r.monthsToGoal === 0 ? "Fully funded" : formatMonths(r.monthsToGoal) },
            ]}
          />
          <CalculatorActions slug="emergency-fund" label="Emergency Fund Calculator" country={country} inputs={{ "Monthly Essentials": fmt(essentials.value!), "Target Months": targetMonths.value!, "Current Savings": fmt(current.value!) }} outputs={{ Target: fmt(r.target), Gap: fmt(r.gap), Funded: `${r.fundedPct.toFixed(0)}%` }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function CalcRetirementIncome() {
  const { country } = useCountry();
  const portfolio = useField(800000, { label: "Retirement portfolio", min: 10000, max: MAX, sliderMax: 5000000, step: 25000, unit: "$" });
  const wd = useField(4, rate("Annual withdrawal rate", 12, 1));
  const ret = useField(5.5, rate("Expected annual portfolio return", 15));
  const years = useField(30, yrs("Years in retirement", 50, 40));
  const other = useField(1800, { label: country === "CA" ? "Monthly CPP / OAS / pension" : "Monthly Social Security / pension", min: 0, max: 20000, sliderMax: 6000, step: 100, unit: "$" });
  const ready = [portfolio, wd, ret, years, other].every((f) => f.value !== null);
  const r = ready ? retirementIncome({ portfolio: portfolio.value!, withdrawalRatePct: wd.value!, annualReturnPct: ret.value!, years: years.value!, otherMonthlyIncome: other.value! }) : null;
  const fmt = (n: number) => formatMoney(n, country);
  return (
    <CalculatorShell inputs={<>{[portfolio, wd, ret, years, other].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Estimated monthly income", value: fmt(r.totalMonthlyIncome) }}
            rows={[
              { label: "From portfolio withdrawals", value: `${fmt(r.monthlyPortfolioDraw)} / mo` },
              { label: "From pension / government benefits", value: `${fmt(other.value!)} / mo` },
              { label: `Projected balance after ${years.value} yrs`, value: r.depletedYear ? `Depleted in year ${r.depletedYear}` : fmt(r.endingBalance) },
            ]}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Remaining portfolio" extraLabel="Annual withdrawal" caption="Projected portfolio balance across retirement" /></div>
          <CalculatorActions slug="retirement-income" label="Retirement Income Planner" country={country} inputs={{ Portfolio: fmt(portfolio.value!), "Withdrawal %": `${wd.value}%`, Years: years.value! }} outputs={{ "Monthly Income": fmt(r.totalMonthlyIncome), "Ending Balance": fmt(r.endingBalance) }} />
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}
