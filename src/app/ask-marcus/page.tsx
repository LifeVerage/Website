import type { Metadata } from "next";
import { AskMarcusChat } from "@/components/site/ask-marcus";
import { PageHeader } from "@/components/site/page";

export const metadata: Metadata = {
  title: "Ask Marcus AI",
  description: "Ask Marcus, LifeVerage's AI educational guide, about US & Canadian personal finance concepts, calculators, and Excel toolkits.",
  alternates: { canonical: "/ask-marcus" },
};

export default function AskMarcusPage() {
  return (
    <div className="wrap py-12 sm:py-16">
      <PageHeader title="Ask Marcus AI">
        Understand personal finance concepts, compare US and Canadian accounts, and find the right LifeVerage calculator or workbook.
      </PageHeader>
      <div className="mt-8">
        <AskMarcusChat />
      </div>
    </div>
  );
}
