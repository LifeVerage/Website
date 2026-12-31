import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/site/page";
import { CALCULATORS } from "@/lib/calculator-info";

export const metadata: Metadata = {
  title: "Finance calculators",
  description: "SIP, EMI, compound interest, inflation, savings goal and net worth calculators in rupees, with formulas and assumptions shown.",
  alternates: { canonical: "/calculators" },
};

export default function CalculatorsPage() {
  return (
    <div className="wrap py-12 sm:py-16">
      <PageHeader title="Calculators">Pick the question you want answered. No account needed, and what you type stays in your browser.</PageHeader>
      <ul className="mt-10 border-t">
        {CALCULATORS.map((c) => (
          <li key={c.slug} className="border-b">
            <Link href={`/calculators/${c.slug}`} className="group grid items-center gap-x-10 gap-y-1 py-6 md:grid-cols-[1fr_1.3fr_auto]">
              <h2 className="text-2xl transition-colors group-hover:text-brass">{c.question}</h2>
              <p className="text-muted-foreground">{c.description}</p>
              <span className="mt-2 flex items-center gap-2 text-sm font-medium whitespace-nowrap md:mt-0">
                {c.name} <ArrowRight aria-hidden className="size-4 text-brass transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
