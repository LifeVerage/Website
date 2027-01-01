"use client";

import { useState } from "react";
import { StackedChart } from "@/components/charts/stacked-chart";
import { useCountry } from "@/components/site/country";
import { Slider } from "@/components/ui/slider";
import { sip } from "@/lib/calculators";
import { formatMoney } from "@/lib/country";

const ASSUMED_RETURN = 8;

/** A working calculator in the hero rather than a picture of one. */
export function HeroSip() {
  const { country, meta } = useCountry();
  const [monthly, setMonthly] = useState(500);
  const [years, setYears] = useState(20);
  const result = sip(monthly, ASSUMED_RETURN, years);
  return (
    <section aria-label="Try the monthly investing calculator" className="rounded-xl border bg-card p-6 shadow-card sm:p-7">
      <div className="mb-4 flex items-center justify-between gap-2 border-b pb-3">
        <span className="text-xs font-semibold tracking-wider text-brass uppercase">Interactive Wealth Preview</span>
        <span className="rounded bg-surface px-2 py-0.5 text-xs font-medium text-foreground">{meta.shortLabel}</span>
      </div>
      <div className="grid grid-cols-2 gap-5">
        <Control label="Invest every month" value={formatMoney(monthly, country)}>
          <Slider aria-label="Monthly investment" min={100} max={5000} step={50} value={[monthly]} onValueChange={([v]) => setMonthly(v)} />
        </Control>
        <Control label="Time horizon" value={`${years} years`}>
          <Slider aria-label="Years" min={5} max={35} step={1} value={[years]} onValueChange={([v]) => setYears(v)} />
        </Control>
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-t pt-5" aria-live="polite">
        <div>
          <p className="text-sm text-muted-foreground">Estimated future value</p>
          <p className="nums font-display text-3xl font-bold tracking-tight sm:text-4xl">{formatMoney(result.maturity, country)}</p>
        </div>
        <p className="nums text-sm text-muted-foreground">{formatMoney(result.invested, country)} contributed by you</p>
      </div>
      <div className="mt-5">
        <StackedChart data={result.series} baseLabel="Invested" extraLabel="Estimated growth" caption="Invested amount and estimated growth by year" height={200} showTable={false} />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Illustrates a steady {ASSUMED_RETURN}% annual return ({meta.currency}). Real market returns vary and are not guaranteed.</p>
    </section>
  );
}

const Control = ({ label, value, children }: { label: string; value: string; children: React.ReactNode }) => (
  <div>
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className="nums mb-2 font-display text-lg font-semibold">{value}</p>
    <div className="py-2">{children}</div>
  </div>
);
