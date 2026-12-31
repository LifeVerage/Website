import { cn } from "@/lib/utils";

export function CalculatorShell({ inputs, children }: { inputs: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid overflow-hidden rounded-lg border bg-card shadow-card lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <form className="space-y-7 border-b p-5 sm:p-7 lg:border-r lg:border-b-0" onSubmit={(e) => e.preventDefault()}>
        {inputs}
      </form>
      <div className="p-5 sm:p-7">{children}</div>
    </div>
  );
}

export type ResultRow = { label: string; value: string };

/** One headline figure, then the lines that add up to it, laid out like a statement. */
export function Results({ headline, rows, note }: { headline: ResultRow; rows: ResultRow[]; note?: React.ReactNode }) {
  return (
    <div aria-live="polite" aria-atomic="true">
      <p className="text-sm text-muted-foreground">{headline.label}</p>
      <p className="nums mt-1 font-display text-4xl font-bold tracking-tight break-words sm:text-5xl">{headline.value}</p>
      <dl className="mt-5 border-t">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4 border-b py-2.5 text-sm">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="nums font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-3 text-sm text-muted-foreground">{note}</p>}
    </div>
  );
}

export const FixInputs = ({ className }: { className?: string }) => (
  <p role="status" className={cn("flex min-h-60 items-center justify-center text-center text-muted-foreground", className)}>
    Correct the highlighted field to see the result.
  </p>
);
