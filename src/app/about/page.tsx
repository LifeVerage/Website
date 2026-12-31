import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Prose } from "@/components/site/page";

export const metadata: Metadata = { title: "About", description: "What LifeVerage is, how the toolkits work and what they are not.", alternates: { canonical: "/about" } };

export default function AboutPage() {
  return (
    <div className="wrap py-12 sm:py-16">
      <PageHeader title="About LifeVerage">LifeVerage makes educational videos about everyday money decisions. This site holds the working files that go with them.</PageHeader>
      <Prose>
        <h2>How a toolkit works</h2>
        <p>Every video has its own page. Sign in and its files are yours to download. If you watch the video there while signed in, your progress is saved so you can pick up where you left off. If a toolkit ever needs something more, its page says so.</p>
        <h2>How progress is counted</h2>
        <p>Only the parts you actually play are counted. Skipping ahead does not count, and watching the same section twice counts once. Tracking shows that a video was played; it cannot show that anyone paid attention, and we do not claim that it does.</p>
        <h2>What this site is not</h2>
        <p>LifeVerage is not a bank, broker, tax adviser or investment adviser. The examples and calculators explain ideas and do not recommend any product. Please read the <Link href="/disclaimer">financial disclaimer</Link> before relying on a number.</p>
      </Prose>
    </div>
  );
}
