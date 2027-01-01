import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, FileSpreadsheet } from "lucide-react";
import { CompoundCalculator, EmiCalculator, InflationCalculator, NetWorthCalculator, SavingsCalculator, SipCalculator } from "@/components/calculators/calculators";
import {
  Calc401k,
  CalcCanadaTax,
  CalcCreditCardPayoff,
  CalcEmergencyFund,
  CalcFhsa,
  CalcMortgageAffordability,
  CalcMortgagePayoff,
  CalcRetirementIncome,
  CalcRothIra,
  CalcRrsp,
  CalcTfsa,
  CalcTraditionalIra,
  CalcUsTax,
} from "@/components/calculators/north-america";
import { PageHeader } from "@/components/site/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CALCULATORS } from "@/lib/calculator-info";
import { publicEnv } from "@/lib/env";

const COMPONENTS: Record<string, React.ComponentType> = {
  sip: SipCalculator,
  emi: EmiCalculator,
  "compound-interest": CompoundCalculator,
  inflation: InflationCalculator,
  savings: SavingsCalculator,
  "net-worth": NetWorthCalculator,
  "401k": Calc401k,
  "roth-ira": CalcRothIra,
  "traditional-ira": CalcTraditionalIra,
  "us-tax-estimator": CalcUsTax,
  rrsp: CalcRrsp,
  tfsa: CalcTfsa,
  fhsa: CalcFhsa,
  "canada-tax-estimator": CalcCanadaTax,
  "mortgage-affordability": CalcMortgageAffordability,
  "mortgage-payoff": CalcMortgagePayoff,
  "credit-card-payoff": CalcCreditCardPayoff,
  "emergency-fund": CalcEmergencyFund,
  "retirement-income": CalcRetirementIncome,
};

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const info = CALCULATORS.find((c) => c.slug === slug);
  if (!info) return {};
  return { title: info.name, description: info.description, alternates: { canonical: `/calculators/${slug}` } };
}

export default async function CalculatorPage({ params }: Props) {
  const { slug } = await params;
  const info = CALCULATORS.find((c) => c.slug === slug);
  const Calculator = COMPONENTS[slug];
  if (!info || !Calculator) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: info.name,
    description: info.description,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Any",
    url: `${publicEnv.siteUrl}/calculators/${slug}`,
    offers: { "@type": "Offer", price: "0", priceCurrency: info.country === "CA" ? "CAD" : "USD" },
  };

  return (
    <div className="wrap py-12 sm:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mb-3 flex items-center gap-2">
        <Badge variant="secondary">
          {info.country === "US" ? "United States · USD" : info.country === "CA" ? "Canada · CAD" : "USA & Canada"}
        </Badge>
        <span className="text-xs text-muted-foreground">{info.category}</span>
      </div>
      <PageHeader title={info.name}>{info.description}</PageHeader>
      <div className="mt-10"><Calculator /></div>

      <div className="mt-14 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <section>
          <h2 className="text-2xl">How it is calculated</h2>
          <p className="mt-4 overflow-x-auto rounded-md bg-surface px-4 py-3 font-medium">{info.formula}</p>
          <p className="mt-4 leading-relaxed text-muted-foreground">{info.method}</p>
        </section>
        <section>
          <h2 className="text-2xl">What this assumes</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">{info.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
          <p className="mt-5 text-sm text-muted-foreground">
            This is an educational estimate, not a guaranteed result or personal financial advice. <Link href="/disclaimer" className="link">Read the disclaimer</Link>
          </p>
        </section>
      </div>

      {/* Related Toolkit CTA (preserves existing /toolkit/2027-money-reset) */}
      <section className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-surface p-6">
        <div className="flex items-start gap-3.5">
          <FileSpreadsheet className="mt-1 size-6 shrink-0 text-brass" />
          <div>
            <p className="font-display text-lg font-semibold">Want to organize all your numbers in one Excel workbook?</p>
            <p className="mt-0.5 text-sm text-muted-foreground">Get Marcus&apos;s free 9-sheet 2027 Money Reset Workbook alongside the YouTube walkthrough.</p>
          </div>
        </div>
        <Button asChild>
          <Link href="/toolkit/2027-money-reset">
            Open Free Toolkit <ArrowRight className="size-4" />
          </Link>
        </Button>
      </section>

      <nav aria-label="Other calculators" className="mt-12 border-t pt-6">
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {CALCULATORS.filter((c) => c.slug !== slug).map((c) => <li key={c.slug}><Link href={`/calculators/${c.slug}`} className="link inline-block py-1">{c.name}</Link></li>)}
        </ul>
      </nav>
    </div>
  );
}
