import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroSip } from "@/components/calculators/hero-sip";
import { Empty } from "@/components/site/page";
import { ToolkitCard } from "@/components/toolkit/toolkit-card";
import { Button } from "@/components/ui/button";
import { CALCULATORS } from "@/lib/calculator-info";
import { getPublishedToolkits } from "@/lib/queries";

export default async function HomePage() {
  const toolkits = (await getPublishedToolkits()).slice(0, 3);
  return (
    <>
      <section className="wrap grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
        <div>
          <p className="text-xs font-semibold tracking-wider text-brass uppercase">LifeVerage · With Marcus</p>
          <h1 className="mt-3 text-[2.5rem] leading-[1.08] font-bold sm:text-6xl">Understand Money. Master Your Decisions. Build Your Wealth.</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            30 years of financial perspective turned into clear YouTube lessons, free calculators, and practical Excel toolkits — no sign-in required.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Button asChild size="lg"><Link href="/toolkit/2027-money-reset">Get Free 2027 Money Reset Toolkit</Link></Button>
            <Link href="/toolkits" className="link py-2 font-medium">Browse all toolkits</Link>
          </div>
        </div>
        <HeroSip />
      </section>

      <section className="border-t bg-surface py-16 sm:py-20">
        <div className="wrap">
          <SectionHeading title="Featured toolkits" href="/toolkits" link="All toolkits">
            Each video comes with the spreadsheets and guides used in it.
          </SectionHeading>
          {toolkits.length ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{toolkits.map((t) => <ToolkitCard key={t.id} toolkit={t} />)}</div>
          ) : (
            <div className="mt-8"><Empty title="The first toolkit is on its way">The calculators below are ready to use now.</Empty></div>
          )}
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="wrap">
          <SectionHeading title="Finance calculators" href="/calculators" link="All calculators">
            Free to use without an account. Every formula and assumption is shown.
          </SectionHeading>
          <ul className="mt-8 grid border-t md:grid-cols-2 md:gap-x-12">
            {CALCULATORS.map((c) => (
              <li key={c.slug} className="border-b">
                <Link href={`/calculators/${c.slug}`} className="group flex items-center gap-4 py-5">
                  <span className="min-w-0">
                    <span className="block font-display text-lg font-semibold transition-colors group-hover:text-brass">{c.name}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{c.question}</span>
                  </span>
                  <ArrowRight aria-hidden className="ml-auto size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-brass" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t bg-surface py-16 sm:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16">
          <div>
            <h2 className="text-3xl sm:text-4xl">Why LifeVerage</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Most money advice stops at the idea. A toolkit carries on from there: you watch the explanation, then work through it with your own numbers.
            </p>
          </div>
          <dl className="divide-y border-y">
            <Reason term="Understand the concept">Videos explain one topic at a time, from budgeting to compounding, using everyday examples and plain words.</Reason>
            <Reason term="See it with your numbers">Workbooks have open formulas and calculators show their working, so you can check how a result was reached.</Reason>
            <Reason term="Keep it organised">Your unlocked files, downloads and video progress stay in one dashboard, ready for your monthly review.</Reason>
          </dl>
        </div>
      </section>

      <section className="border-t py-16 sm:py-20">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-14">
          <div className="overflow-hidden rounded-lg border bg-surface shadow-card">
            <Image
              src="/images/marcus.jpg"
              alt="Marcus, the AI-created guiding personality of LifeVerage"
              width={604}
              height={338}
              className="h-auto w-full object-cover"
            />
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wider text-brass uppercase">The Voice of LifeVerage</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">About Marcus</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Marcus is the signature voice, financial mind, and guiding personality of LifeVerage. Calm, articulate, and deeply analytical, he transforms complex financial concepts into clear, practical lessons — teaching the principles, decisions, and habits that build lasting financial independence.
            </p>
            <p className="mt-3 font-display text-lg font-semibold text-foreground">
              Understand money. Master your decisions. Build your wealth.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Marcus is an AI-created fictional persona representing LifeVerage&apos;s 30-year knowledge perspective, not a real financial professional claiming personal employment experience.
            </p>
            <Link href="/about#marcus" className="link mt-5 inline-flex items-center gap-1.5 text-sm font-medium">
              Read more about Marcus <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHeading({ title, children, href, link }: { title: string; children: React.ReactNode; href: string; link: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div>
        <h2 className="text-3xl sm:text-4xl">{title}</h2>
        <p className="mt-2 text-muted-foreground">{children}</p>
      </div>
      <Link href={href} className="link py-1 text-sm font-medium">{link}</Link>
    </div>
  );
}

const Reason = ({ term, children }: { term: string; children: React.ReactNode }) => (
  <div className="grid gap-1 py-6 sm:grid-cols-[13rem_1fr] sm:gap-6">
    <dt className="font-display text-lg font-semibold">{term}</dt>
    <dd className="leading-relaxed text-muted-foreground">{children}</dd>
  </div>
);
