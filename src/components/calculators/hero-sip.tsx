"use client";

import { useState } from "react";
import { StackedChart } from "@/components/charts/stacked-chart";
import { Slider } from "@/components/ui/slider";
import { sip } from "@/lib/calculators";
import { formatINR } from "@/lib/format";

const ASSUMED_RETURN = 10;

/** A working calculator in the hero rather than a picture of one. */
export function HeroSip() {
  const [monthly, setMonthly] = useState(10000);
  const [years, setYears] = useState(20);
  const result = sip(monthly, ASSUMED_RETURN, years);
  return (
    <section aria-label="Try the SIP calculator" className="rounded-lg border bg-card p-5 shadow-card sm:p-7">
      <div className="grid grid-cols-2 gap-5">
        <Control label="Every month" value={formatINR(monthly)}>
          <Slider aria-label="Monthly investment" min={1000} max={50000} step={1000} value={[monthly]} onValueChange={([v]) => setMonthly(v)} />
        </Control>
        <Control label="For" value={`${years} years`}>
          <Slider aria-label="Years" min={5} max={35} step={1} value={[years]} onValueChange={([v]) => setYears(v)} />
        </Control>
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-t pt-5" aria-live="polite">
        <div>
          <p className="text-sm text-muted-foreground">Estimated value</p>
          <p className="nums font-display text-3xl font-bold tracking-tight sm:text-4xl">{formatINR(result.maturity)}</p>
        </div>
        <p className="nums text-sm text-muted-foreground">{formatINR(result.invested)} of that is your own money</p>
      </div>
      <div className="mt-5">
        <StackedChart data={result.series} baseLabel="Invested" extraLabel="Estimated returns" caption="Invested amount and estimated returns by year" height={200} showTable={false} />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Assumes a steady {ASSUMED_RETURN}% a year. Real returns vary and are not guaranteed.</p>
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
