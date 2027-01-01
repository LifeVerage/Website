import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/site/page";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CALCULATORS, type CalculatorInfo } from "@/lib/calculator-info";

export const metadata: Metadata = {
  title: "USA & Canada Financial Calculators",
  description: "19 free financial calculators for USA (401(k), Roth IRA, Traditional IRA, US Tax) and Canada (RRSP, TFSA, FHSA, Canada Tax), plus mortgage, debt, and retirement planners.",
  alternates: { canonical: "/calculators" },
};

function CalcList({ items }: { items: CalculatorInfo[] }) {
  return (
    <ul className="mt-6 border-t">
      {items.map((c) => (
        <li key={c.slug} className="border-b">
          <Link href={`/calculators/${c.slug}`} className="group grid items-center gap-x-8 gap-y-2 py-5 md:grid-cols-[1fr_1.3fr_auto]">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-[10px]">
                  {c.country === "US" ? "USA · USD" : c.country === "CA" ? "Canada · CAD" : "USA & Canada"}
                </Badge>
                <span className="text-xs text-muted-foreground">{c.category}</span>
              </div>
              <h2 className="mt-1.5 text-xl transition-colors group-hover:text-brass">{c.name}</h2>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">{c.description}</p>
            <span className="flex items-center gap-1.5 text-sm font-medium whitespace-nowrap">
              Open <ArrowRight aria-hidden className="size-4 text-brass transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function CalculatorsPage() {
  const us = CALCULATORS.filter((c) => c.country === "US" || c.country === "BOTH");
  const ca = CALCULATORS.filter((c) => c.country === "CA" || c.country === "BOTH");
  return (
    <div className="wrap py-12 sm:py-16">
      <PageHeader title="Financial Calculators">
        19 transparent, free calculators for the United States and Canada. No account required — every formula and assumption is shown openly.
      </PageHeader>
      <Tabs defaultValue="all" className="mt-8">
        <TabsList>
          <TabsTrigger value="all">All ({CALCULATORS.length})</TabsTrigger>
          <TabsTrigger value="us">USA · USD ({us.length})</TabsTrigger>
          <TabsTrigger value="ca">Canada · CAD ({ca.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="all"><CalcList items={CALCULATORS} /></TabsContent>
        <TabsContent value="us"><CalcList items={us} /></TabsContent>
        <TabsContent value="ca"><CalcList items={ca} /></TabsContent>
      </Tabs>
    </div>
  );
}
