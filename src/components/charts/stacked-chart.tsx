"use client";

import { useEffect, useId, useRef, useState } from "react";
import { formatCurrency, formatCurrencyShort } from "@/lib/format";
import { cn } from "@/lib/utils";

export type StackedPoint = { year: number; base: number; extra: number };

type Props = {
  data: StackedPoint[];
  baseLabel: string;
  extraLabel: string;
  /** area: a balance growing over time. bars: separate yearly amounts. */
  kind?: "area" | "bars";
  caption: string;
  height?: number;
  showTable?: boolean;
};

const PAD = { top: 12, right: 8, bottom: 26, left: 54 };

function niceTicks(max: number) {
  if (max <= 0) return [0, 1];
  const raw = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

const yearLabel = (year: number) => (Number.isInteger(year) ? `Year ${year}` : `Year ${year.toFixed(1)}`);

export function StackedChart({ data, baseLabel, extraLabel, kind = "area", caption, height = 260, showTable = true }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  const [active, setActive] = useState<number | null>(null);
  const titleId = useId();

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (data.length === 0) return null;
  const innerW = width - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const ticks = niceTicks(Math.max(...data.map((d) => d.base + Math.max(0, d.extra))));
  const top = ticks[ticks.length - 1];
  const y = (v: number) => PAD.top + innerH * (1 - v / top);
  const minYear = data[0].year;
  const span = Math.max(data[data.length - 1].year - minYear, 1);
  const band = innerW / data.length;
  const x = (i: number) =>
    kind === "area" ? PAD.left + ((data[i].year - minYear) / span) * innerW : PAD.left + band * (i + 0.5);

  const line = (value: (d: StackedPoint) => number) => data.map((d, i) => `${x(i)},${y(value(d))}`);
  const total = (d: StackedPoint) => d.base + d.extra;
  const barW = Math.min(24, Math.max(2, band - 2));
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(innerW / 46))));

  const pick = (clientX: number) => {
    const px = clientX - box.current!.getBoundingClientRect().left;
    let best = 0;
    data.forEach((_, i) => {
      if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    });
    setActive(best);
  };
  const index = active === null ? null : Math.min(active, data.length - 1);
  const point = index === null ? null : data[index];

  return (
    <figure>
      <figcaption id={titleId} className="sr-only">{caption}</figcaption>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <Key className="bg-chart-base" label={baseLabel} />
        <Key className="bg-chart-extra" label={extraLabel} />
      </ul>
      <div
        ref={box}
        className="relative touch-pan-y rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        tabIndex={0}
        role="group"
        aria-labelledby={titleId}
        aria-describedby={`${titleId}-tip`}
        onPointerMove={(e) => pick(e.clientX)}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          setActive((i) => Math.min(data.length - 1, Math.max(0, (i ?? -1) + (e.key === "ArrowRight" ? 1 : -1))));
        }}
      >
        <svg width={width} height={height} className="block max-w-full" aria-hidden>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-chart-grid" />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="nums fill-muted-foreground text-[11px]">{formatCurrencyShort(t)}</text>
            </g>
          ))}
          {data.map((d, i) =>
            i % every === 0 && Number.isInteger(d.year) ? (
              <text key={d.year} x={x(i)} y={height - 6} textAnchor={kind === "area" && i === 0 ? "start" : kind === "area" && i === data.length - 1 ? "end" : "middle"} className="nums fill-muted-foreground text-[11px]">
                {d.year}
              </text>
            ) : null,
          )}
          {kind === "area" ? (
            <>
              <polygon points={[...line((d) => d.base), `${x(data.length - 1)},${y(0)}`, `${x(0)},${y(0)}`].join(" ")} className="fill-chart-base/25" />
              <polygon points={[...line(total), ...line((d) => d.base).reverse()].join(" ")} className="fill-chart-extra/25" />
              <polyline points={line((d) => d.base).join(" ")} className="fill-none stroke-chart-base stroke-2" strokeLinejoin="round" />
              <polyline points={line(total).join(" ")} className="fill-none stroke-chart-extra stroke-2" strokeLinejoin="round" />
            </>
          ) : (
            data.map((d, i) => (
              <g key={d.year} opacity={index === null || index === i ? 1 : 0.45}>
                <rect x={x(i) - barW / 2} width={barW} y={y(d.base)} height={Math.max(0, y(0) - y(d.base))} className="fill-chart-base" />
                <path
                  d={topRounded(x(i) - barW / 2, y(total(d)), barW, Math.max(0, y(d.base) - y(total(d)) - 2))}
                  className="fill-chart-extra"
                />
              </g>
            ))
          )}
          {kind === "area" && index !== null && point && (
            <>
              <line x1={x(index)} x2={x(index)} y1={PAD.top} y2={y(0)} className="stroke-muted-foreground/60" />
              <circle cx={x(index)} cy={y(point.base)} r={4.5} className="fill-chart-base stroke-card stroke-2" />
              <circle cx={x(index)} cy={y(total(point))} r={4.5} className="fill-chart-extra stroke-card stroke-2" />
            </>
          )}
        </svg>
        <div
          id={`${titleId}-tip`}
          aria-live="polite"
          className={cn(
            "pointer-events-none absolute top-1 z-10 w-44 rounded-md border bg-popover p-2.5 text-xs shadow-card",
            !point && "invisible",
          )}
          style={index === null ? undefined : x(index) > width / 2 ? { right: width - x(index) + 12 } : { left: x(index) + 12 }}
        >
          {point && (
            <>
              <p className="font-medium">{yearLabel(point.year)}</p>
              <TipRow className="bg-chart-extra" label={extraLabel} value={point.extra} />
              <TipRow className="bg-chart-base" label={baseLabel} value={point.base} />
              <p className="nums mt-1.5 flex justify-between border-t pt-1.5 font-medium">
                <span>Total</span>
                {formatCurrency(total(point))}
              </p>
            </>
          )}
        </div>
      </div>
      {showTable && (
        <details className="mt-3 text-sm">
          <summary className="w-fit py-1 text-muted-foreground hover:text-foreground">Show as a table</summary>
          <div className="mt-2 max-h-64 overflow-auto rounded-md border">
            <table className="nums w-full text-right text-xs">
              <thead className="sticky top-0 bg-surface">
                <tr>
                  <th className="p-2 text-left font-medium">Year</th>
                  <th className="p-2 font-medium">{baseLabel}</th>
                  <th className="p-2 font-medium">{extraLabel}</th>
                  <th className="p-2 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.map((d) => (
                  <tr key={d.year} className="border-t">
                    <th scope="row" className="p-2 text-left font-normal">{Number.isInteger(d.year) ? d.year : d.year.toFixed(1)}</th>
                    <td className="p-2">{formatCurrency(d.base)}</td>
                    <td className="p-2">{formatCurrency(d.extra)}</td>
                    <td className="p-2">{formatCurrency(total(d))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}

function topRounded(x: number, y: number, w: number, h: number) {
  if (h <= 0) return "";
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

const Key = ({ className, label }: { className: string; label: string }) => (
  <li className="flex items-center gap-2">
    <span aria-hidden className={cn("size-2.5 rounded-[2px]", className)} />
    {label}
  </li>
);

const TipRow = ({ className, label, value }: { className: string; label: string; value: number }) => (
  <p className="nums mt-1 flex items-center gap-1.5 text-muted-foreground">
    <span aria-hidden className={cn("size-2 rounded-[2px]", className)} />
    <span className="mr-auto">{label}</span>
    <span className="text-foreground">{formatCurrency(value)}</span>
  </p>
);
