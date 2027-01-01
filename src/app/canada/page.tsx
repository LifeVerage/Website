import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink, Landmark } from "lucide-react";
import { PageHeader } from "@/components/site/page";
import { Button } from "@/components/ui/button";
import { CALCULATORS } from "@/lib/calculator-info";
import { COUNTRIES } from "@/lib/country";

export const metadata: Metadata = {
  title: "Canada Financial Planning Hub (CAD)",
  description: "Personal finance education, CAD calculators, RRSP, TFSA, FHSA, CPP, OAS, and Federal & Provincial tax planning resources for Canada.",
  alternates: { canonical: "/canada" },
};

export default function CanadaHubPage() {
  const ca = COUNTRIES.CA;
  return (
    <div className="wrap py-12 sm:py-16">
      <PageHeader title="Canada Financial Hub (CAD)">
        Clear, practical Canadian personal finance frameworks covering RRSP, TFSA, FHSA, CPP, OAS, mortgages, debt management, and Federal &amp; Provincial tax concepts — never mixed with US rules.
      </PageHeader>

      <section className="mt-10 grid gap-5 sm:grid-cols-2">
        {ca.accounts.map((acc) => (
          <div key={acc.name} className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="text-xl">{acc.name}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{acc.summary}</p>
          </div>
        ))}
      </section>

      <section className="mt-12 rounded-xl border bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brass uppercase">CAD Calculators &amp; Workbooks</p>
            <h2 className="mt-1 text-2xl sm:text-3xl">Run Your Canadian Numbers</h2>
          </div>
          <Button asChild>
            <Link href="/toolkit/2027-money-reset">
              2027 Money Reset Workbook <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CALCULATORS.map((c) => (
            <Link key={c.slug} href={`/calculators/${c.slug}`} className="group rounded-lg border bg-card p-4 transition-colors hover:border-brass">
              <p className="font-display font-semibold group-hover:text-brass">{c.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{c.question}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12 border-t pt-8">
        <h2 className="flex items-center gap-2 text-xl">
          <Landmark className="size-5 text-brass" /> Official Canadian Government References
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Contribution rooms, tax brackets, and CPP/OAS thresholds update annually. Always verify current rules directly on official Government of Canada sources:
        </p>
        <ul className="mt-4 flex flex-wrap gap-3">
          {ca.officialSources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-md border bg-card px-3.5 py-2 text-sm font-medium hover:border-brass">
                {s.label} <ExternalLink className="size-3.5 text-muted-foreground" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
