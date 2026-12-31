import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CompoundCalculator, EmiCalculator, InflationCalculator, NetWorthCalculator, SavingsCalculator, SipCalculator } from "@/components/calculators/calculators";
import { PageHeader } from "@/components/site/page";
import { CALCULATORS } from "@/lib/calculator-info";

const COMPONENTS: Record<string, React.ComponentType> = {
  sip: SipCalculator,
  emi: EmiCalculator,
  "compound-interest": CompoundCalculator,
  inflation: InflationCalculator,
  savings: SavingsCalculator,
  "net-worth": NetWorthCalculator,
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
  return (
    <div className="wrap py-12 sm:py-16">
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
      <nav aria-label="Other calculators" className="mt-14 border-t pt-6">
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {CALCULATORS.filter((c) => c.slug !== slug).map((c) => <li key={c.slug}><Link href={`/calculators/${c.slug}`} className="link inline-block py-1">{c.name}</Link></li>)}
        </ul>
      </nav>
    </div>
  );
}
