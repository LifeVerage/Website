import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Saved Calculations" };

type SavedRow = {
  id: string;
  calculator_slug: string;
  country: string;
  label: string;
  inputs_json: string;
  outputs_json: string;
  created_at: string;
};

export default async function SavedCalculationsPage() {
  const user = await requireProfile("/dashboard/calculations");
  const rows = await db.rows<SavedRow>(
    "select id, calculator_slug, country, label, inputs_json, outputs_json, created_at from saved_calculations where user_id = ? order by created_at desc limit 50",
    [user.id],
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl">Saved Calculations</h1>
          <p className="mt-1 text-sm text-muted-foreground">Snapshots you saved from LifeVerage financial calculators.</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/calculators">Open Calculators <ArrowRight className="size-4" /></Link>
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No saved calculations yet. Open any calculator and click &ldquo;Save Calculation&rdquo;.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {rows.map((r) => {
            const outputs = JSON.parse(r.outputs_json) as Record<string, string | number>;
            return (
              <li key={r.id} className="rounded-xl border bg-card p-5 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{r.country === "CA" ? "Canada · CAD" : "USA · USD"}</Badge>
                    <h2 className="text-lg">{r.label}</h2>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDate(r.created_at)}</span>
                </div>
                <dl className="mt-3 grid gap-3 sm:grid-cols-3">
                  {Object.entries(outputs).map(([k, v]) => (
                    <div key={k} className="rounded-md bg-surface px-3 py-2">
                      <dt className="text-xs text-muted-foreground">{k}</dt>
                      <dd className="nums font-display font-semibold">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-3">
                  <Link href={`/calculators/${r.calculator_slug}`} className="link text-xs font-medium">
                    Re-open {r.label} →
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
