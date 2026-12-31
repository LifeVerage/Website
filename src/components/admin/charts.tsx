"use client";

import { useState } from "react";
import { formatDate, formatNumber } from "@/lib/format";

/** One measure per chart, one column per day. */
export function DailyColumns({ title, data }: { title: string; data: { day: string; value: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const point = active === null ? null : data[active];
  return (
    <figure className="rounded-lg border bg-card p-5">
      <figcaption className="text-sm text-muted-foreground">{title}</figcaption>
      <p aria-live="polite" className="nums mt-1 flex items-baseline gap-2">
        <span className="font-display text-2xl font-bold">{formatNumber(point ? point.value : total)}</span>
        <span className="text-xs text-muted-foreground">{point ? formatDate(point.day) : "last 30 days"}</span>
      </p>
      <div
        className="mt-4 flex h-24 items-end border-b border-chart-grid outline-none focus-visible:ring-2 focus-visible:ring-ring"
        tabIndex={0}
        role="group"
        aria-label={`${title}, daily. Use the arrow keys to read each day.`}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          setActive((i) => Math.min(data.length - 1, Math.max(0, (i ?? (e.key === "ArrowRight" ? -1 : data.length)) + (e.key === "ArrowRight" ? 1 : -1))));
        }}
      >
        {data.map((d, i) => (
          <div key={d.day} className="flex h-full flex-1 items-end px-px" onPointerEnter={() => setActive(i)}>
            <div
              className="w-full rounded-t-[3px] bg-chart-base transition-opacity"
              style={{ height: d.value ? `max(3px, ${(d.value / max) * 100}%)` : 0, opacity: active === null || active === i ? 1 : 0.4 }}
            />
          </div>
        ))}
      </div>
      <div className="nums mt-1.5 flex justify-between text-[11px] text-muted-foreground"><span>{formatDate(data[0].day)}</span><span>{formatDate(data[data.length - 1].day)}</span></div>
      <details className="mt-3 text-xs">
        <summary className="w-fit text-muted-foreground hover:text-foreground">Show as a table</summary>
        <table className="nums mt-2 w-full">
          <tbody>
            {data.filter((d) => d.value > 0).map((d) => <tr key={d.day} className="border-t"><th scope="row" className="py-1 text-left font-normal">{formatDate(d.day)}</th><td className="text-right">{formatNumber(d.value)}</td></tr>)}
            {total === 0 && <tr><td className="py-1 text-muted-foreground">No activity in this period.</td></tr>}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

export function RankedBars({ title, unit, rows, detail }: { title: string; unit: string; rows: { label: string; value: number; completed?: number }[]; detail?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section>
      <h2 className="text-lg">{title}</h2>
      {rows.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nothing to show yet.</p> : (
        <ol className="mt-3 space-y-3.5">
          {rows.map((r, i) => (
            <li key={`${r.label}-${i}`} className="text-sm">
              <div className="flex justify-between gap-4">
                <span className="min-w-0 truncate" title={r.label}>{r.label}</span>
                <span className="nums shrink-0 text-muted-foreground">{formatNumber(r.value)} {r.value === 1 ? unit.replace(/s$/, "") : unit}{detail && r.completed !== undefined && `, ${formatNumber(r.completed)} ${detail}`}</span>
              </div>
              <div className="mt-1.5 h-2 rounded-[3px] bg-surface"><div className="h-full rounded-[3px] bg-chart-base" style={{ width: `${(r.value / max) * 100}%` }} /></div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
