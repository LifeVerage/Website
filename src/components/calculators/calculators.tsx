"use client";

import { useState } from "react";
import { StackedChart } from "@/components/charts/stacked-chart";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { compound, emi, inflation, netWorth, savingsGoal, sip } from "@/lib/calculators";
import { formatINR, formatMonths } from "@/lib/format";
import { NumberField, useField, type FieldSpec } from "./field";
import { CalculatorShell, FixInputs, Results } from "./shell";

const CRORE = 1e7;
const rate = (label: string, max = 30, min = 0): FieldSpec => ({ label, min, max, step: 0.1, unit: "%" });
const years = (label: string, max = 50, sliderMax = 40): FieldSpec => ({ label, min: 1, max, sliderMax, unit: "years", integer: true });

export function SipCalculator() {
  const monthly = useField(10000, { label: "Monthly investment", min: 100, max: CRORE, sliderMax: 100000, step: 500, unit: "₹" });
  const annual = useField(10, rate("Expected annual return"));
  const duration = useField(15, years("Investment duration"));
  const ready = monthly.value !== null && annual.value !== null && duration.value !== null;
  const r = ready ? sip(monthly.value!, annual.value!, duration.value!) : null;
  return (
    <CalculatorShell inputs={<><NumberField field={monthly} /><NumberField field={annual} /><NumberField field={duration} /></>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Estimated maturity value", value: formatINR(r.maturity) }}
            rows={[{ label: "Total invested", value: formatINR(r.invested) }, { label: "Estimated returns", value: formatINR(r.returns) }]}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Invested" extraLabel="Estimated returns" caption="Invested amount and estimated returns by year" /></div>
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function EmiCalculator() {
  const amount = useField(2500000, { label: "Loan amount", min: 1000, max: 100 * CRORE, sliderMax: CRORE, step: 10000, unit: "₹" });
  const annual = useField(8.5, rate("Annual interest rate"));
  const tenure = useField(20, years("Loan tenure", 40, 30));
  const ready = amount.value !== null && annual.value !== null && tenure.value !== null;
  const r = ready ? emi(amount.value!, annual.value!, tenure.value! * 12) : null;
  return (
    <CalculatorShell inputs={<><NumberField field={amount} /><NumberField field={annual} /><NumberField field={tenure} /></>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Monthly EMI", value: formatINR(r.payment) }}
            rows={[{ label: "Principal", value: formatINR(amount.value!) }, { label: "Total interest", value: formatINR(r.interest) }, { label: "Total repayment", value: formatINR(r.total) }]}
          />
          <div className="mt-7"><StackedChart kind="bars" data={r.series} baseLabel="Principal" extraLabel="Interest" caption="Principal and interest paid in each year" /></div>
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

const FREQUENCIES = [["1", "Yearly"], ["2", "Half-yearly"], ["4", "Quarterly"], ["12", "Monthly"], ["365", "Daily"]];

export function CompoundCalculator() {
  const principal = useField(100000, { label: "Principal", min: 1, max: 100 * CRORE, sliderMax: 1000000, step: 1000, unit: "₹" });
  const annual = useField(7, rate("Annual interest rate"));
  const duration = useField(10, years("Duration"));
  const [frequency, setFrequency] = useState("4");
  const ready = principal.value !== null && annual.value !== null && duration.value !== null;
  const r = ready ? compound(principal.value!, annual.value!, duration.value!, Number(frequency)) : null;
  return (
    <CalculatorShell
      inputs={
        <>
          <NumberField field={principal} />
          <NumberField field={annual} />
          <NumberField field={duration} />
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="frequency">Compounding frequency</Label>
            <Select value={frequency} onValueChange={setFrequency}>
              <SelectTrigger id="frequency" className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>{FREQUENCIES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </>
      }
    >
      {r ? (
        <>
          <Results
            headline={{ label: "Future value", value: formatINR(r.future) }}
            rows={[{ label: "Principal", value: formatINR(principal.value!) }, { label: "Total interest earned", value: formatINR(r.interest) }]}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Principal" extraLabel="Interest earned" caption="Principal and interest earned by year" /></div>
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function InflationCalculator() {
  const amount = useField(50000, { label: "Current amount", min: 1, max: 100 * CRORE, sliderMax: 500000, step: 1000, unit: "₹" });
  const annual = useField(6, rate("Annual inflation rate", 25));
  const duration = useField(15, years("Number of years"));
  const ready = amount.value !== null && annual.value !== null && duration.value !== null;
  const r = ready ? inflation(amount.value!, annual.value!, duration.value!) : null;
  return (
    <CalculatorShell inputs={<><NumberField field={amount} /><NumberField field={annual} /><NumberField field={duration} /></>}>
      {r ? (
        <>
          <Results
            headline={{ label: "Future equivalent amount", value: formatINR(r.future) }}
            rows={[{ label: "Cost today", value: formatINR(amount.value!) }, { label: "Increase in cost", value: formatINR(r.increase) }]}
            note={<>Looked at the other way: {formatINR(amount.value!)} kept as cash would buy about what {formatINR(r.purchasingPower)} buys today.</>}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Cost today" extraLabel="Added by inflation" caption="Equivalent cost by year" /></div>
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

export function SavingsCalculator() {
  const target = useField(1000000, { label: "Savings target", min: 1, max: 100 * CRORE, sliderMax: 5000000, step: 10000, unit: "₹" });
  const current = useField(100000, { label: "Current savings", min: 0, max: 100 * CRORE, sliderMax: 2000000, step: 5000, unit: "₹" });
  const annual = useField(6, rate("Expected annual return"));
  const monthly = useField(10000, { label: "Monthly contribution", min: 0, max: CRORE, sliderMax: 100000, step: 500, unit: "₹" });
  const ready = [target, current, annual, monthly].every((f) => f.value !== null);
  const r = ready ? savingsGoal(target.value!, current.value!, annual.value!, monthly.value!) : null;
  return (
    <CalculatorShell inputs={<>{[target, current, annual, monthly].map((f) => <NumberField key={f.spec.label} field={f} />)}</>}>
      {!r ? <FixInputs /> : r.months === null ? (
        <p role="status" className="flex min-h-60 items-center justify-center text-center text-muted-foreground">
          With these numbers the target is not reached within 100 years. Raise the monthly contribution or lower the target.
        </p>
      ) : r.months === 0 ? (
        <p role="status" className="flex min-h-60 items-center justify-center text-center text-muted-foreground">Your current savings already cover this target.</p>
      ) : (
        <>
          <Results
            headline={{ label: "Estimated time to reach your target", value: formatMonths(r.months) }}
            rows={[{ label: "You put in, including current savings", value: formatINR(r.contributed) }, { label: "Estimated growth", value: formatINR(r.growth) }]}
          />
          <div className="mt-7"><StackedChart data={r.series} baseLabel="Your money" extraLabel="Estimated growth" caption="Savings balance by year until the target" /></div>
        </>
      )}
    </CalculatorShell>
  );
}

const money = (label: string): FieldSpec => ({ label, min: 0, max: 1000 * CRORE, unit: "₹", slider: false });

export function NetWorthCalculator() {
  const cash = useField(20000, money("Cash"));
  const bank = useField(250000, money("Bank balances"));
  const investments = useField(600000, money("Investments"));
  const property = useField(4500000, money("Property"));
  const loans = useField(2800000, money("Loans"));
  const other = useField(35000, money("Other liabilities"));
  const fields = [cash, bank, investments, property, loans, other];
  const ready = fields.every((f) => f.value !== null);
  const r = ready
    ? netWorth({ cash: cash.value!, bank: bank.value!, investments: investments.value!, property: property.value!, loans: loans.value!, other: other.value! })
    : null;
  return (
    <CalculatorShell
      inputs={
        <>
          <fieldset className="space-y-3">
            <legend className="mb-3 font-display font-semibold">What you own</legend>
            {fields.slice(0, 4).map((f) => <NumberField key={f.spec.label} field={f} />)}
          </fieldset>
          <fieldset className="space-y-3">
            <legend className="mb-3 font-display font-semibold">What you owe</legend>
            {fields.slice(4).map((f) => <NumberField key={f.spec.label} field={f} />)}
          </fieldset>
        </>
      }
    >
      {r ? (
        <>
          <Results
            headline={{ label: "Net worth", value: formatINR(r.net) }}
            rows={[{ label: "Total assets", value: formatINR(r.assets) }, { label: "Total liabilities", value: formatINR(r.liabilities) }]}
            note={r.net < 0 ? "You owe more than you own right now. That is common early in a home or education loan; what matters is the direction from month to month." : undefined}
          />
          <div className="mt-7 space-y-6">
            <Breakdown title="Assets" fields={fields.slice(0, 4)} max={Math.max(r.assets, r.liabilities)} className="bg-chart-base" />
            <Breakdown title="Liabilities" fields={fields.slice(4)} max={Math.max(r.assets, r.liabilities)} className="bg-chart-extra" />
          </div>
        </>
      ) : <FixInputs />}
    </CalculatorShell>
  );
}

function Breakdown({ title, fields, max, className }: { title: string; fields: ReturnType<typeof useField>[]; max: number; className: string }) {
  return (
    <section>
      <h3 className="text-sm">{title}</h3>
      <ul className="mt-2 space-y-2.5">
        {fields.map((f) => (
          <li key={f.spec.label} className="text-sm">
            <div className="flex justify-between text-muted-foreground"><span>{f.spec.label}</span><span className="nums text-foreground">{formatINR(f.value ?? 0)}</span></div>
            <div aria-hidden className="mt-1 h-2 rounded-r-[4px] bg-surface">
              <div className={`h-full rounded-r-[4px] transition-[width] duration-300 ${className}`} style={{ width: `${max ? ((f.value ?? 0) / max) * 100 : 0}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
