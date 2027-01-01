import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader, Prose } from "@/components/site/page";

export const metadata: Metadata = {
  title: "About",
  description: "Meet Marcus, the guiding voice of LifeVerage, and learn how our finance toolkits work.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="wrap py-12 sm:py-16">
      <PageHeader title="About LifeVerage">
        LifeVerage makes educational videos about everyday money decisions. This site holds the working files that go with them.
      </PageHeader>

      <section id="marcus" className="mt-12 grid items-start gap-8 rounded-lg border bg-card p-6 shadow-card sm:p-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-10">
        <div className="overflow-hidden rounded-lg border bg-surface">
          <Image
            src="/images/marcus.jpg"
            alt="Marcus, the AI-created signature voice and guiding personality of LifeVerage"
            width={604}
            height={338}
            className="h-auto w-full object-cover"
            priority
          />
        </div>
        <div className="space-y-4">
          <p className="text-xs font-semibold tracking-wider text-brass uppercase">Meet the Voice of LifeVerage</p>
          <h2 className="text-3xl sm:text-4xl">About Marcus</h2>
          <p className="leading-relaxed text-muted-foreground">
            Marcus is the signature voice, financial mind, and guiding personality of LifeVerage. He represents 30 years of accumulated perspective on personal finance, wealth creation, business, investing, and money management. Calm, intelligent, articulate, and deeply analytical, Marcus transforms complex financial concepts into clear, practical lessons that people can understand and apply. He doesn&apos;t chase financial trends or promise overnight wealth; he teaches the principles, decisions, and habits that build lasting financial independence.
          </p>
          <blockquote className="border-l-2 border-brass pl-4 font-display text-lg font-semibold text-foreground">
            &ldquo;Understand money. Master your decisions. Build your wealth.&rdquo;
          </blockquote>
          <p className="leading-relaxed text-muted-foreground">
            Marcus doesn&apos;t just talk about money. He teaches people how to think about it.
          </p>
          <p className="rounded-md bg-muted/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <strong className="font-medium text-foreground">Brand positioning &amp; transparency:</strong> Marcus is an AI-created fictional persona representing LifeVerage&apos;s 30-year knowledge perspective, not a real financial professional claiming 30 years of personal employment experience.
          </p>
        </div>
      </section>

      <div className="mt-12">
        <Prose>
          <h2>How a toolkit works</h2>
          <p>
            Every video has its own page with the working spreadsheets and guides used in it. Complete the unlock steps shown on the toolkit page to download the files, and track your progress as you learn.
          </p>
          <h2>How progress is counted</h2>
          <p>
            Only the parts you actually play are counted. Skipping ahead does not count, and watching the same section twice counts once. Tracking shows that a video was played; it cannot show that anyone paid attention, and we do not claim that it does.
          </p>
          <h2>What this site is not</h2>
          <p>
            LifeVerage is not a bank, broker, tax adviser or investment adviser. The examples and calculators explain ideas and do not recommend any product. Please read the <Link href="/disclaimer">financial disclaimer</Link> before relying on a number.
          </p>
        </Prose>
      </div>
    </div>
  );
}
