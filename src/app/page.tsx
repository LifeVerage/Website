import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ExternalLink, FileSpreadsheet, Play, ShieldCheck, Sparkles } from "lucide-react";
import { HeroSip } from "@/components/calculators/hero-sip";
import { ToolkitCard } from "@/components/toolkit/toolkit-card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { CALCULATORS } from "@/lib/calculator-info";
import { publicEnv } from "@/lib/env";
import { getPublishedToolkits } from "@/lib/queries";

const FAQS = [
  {
    q: "Are the LifeVerage Excel toolkits really free?",
    a: "Yes. Every toolkit published alongside a LifeVerage YouTube video is 100% free to download. Just enter your name, email, and phone number and subscribe to the LifeVerage YouTube channel to unlock instant access.",
  },
  {
    q: "Do the workbooks work in Excel, Google Sheets, and Mac Numbers?",
    a: "Yes. Our .xlsx workbooks use standard, unlocked formulas so you can open them in Microsoft Excel, import them directly into Google Sheets, or use them in Apple Numbers — and inspect every formula yourself.",
  },
  {
    q: "Do I need to create an account or sign in to download?",
    a: "No. You do not need to create a password or sign in with Google to use the calculators or unlock the 2027 Money Reset Toolkit.",
  },
  {
    q: "Who is Marcus?",
    a: "Marcus is the signature voice and guiding personality of LifeVerage, representing 30 years of accumulated financial perspective. For full transparency, Marcus is an AI-created fictional persona — not a licensed financial adviser claiming personal employment history.",
  },
  {
    q: "Is the content on LifeVerage personal financial or tax advice?",
    a: "No. All videos, calculators, and spreadsheets are strictly for educational and organizational use. US and Canadian tax and retirement rules differ — always verify local rules and consult a qualified professional when making major financial decisions.",
  },
];

export default async function HomePage() {
  const toolkits = await getPublishedToolkits();
  const flagship = toolkits.find((t) => t.slug === "2027-money-reset") ?? toolkits[0] ?? null;
  const otherToolkits = toolkits.filter((t) => t.id !== flagship?.id).slice(0, 3);
  const channelUrl = publicEnv.channelUrl ?? "https://www.youtube.com/@LifeVerage/";

  return (
    <>
      {/* Hero */}
      <section className="wrap grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <Link
            href="/about#marcus"
            className="inline-flex items-center gap-2.5 rounded-full border bg-card py-1.5 pr-4 pl-1.5 text-xs font-medium text-foreground shadow-xs transition-colors hover:border-brass/60"
          >
            <Image
              src="/images/marcus.jpg"
              alt="Marcus"
              width={28}
              height={28}
              className="size-7 rounded-full object-cover object-top"
            />
            <span>With Marcus · 30 Years of Financial Perspective</span>
          </Link>

          <h1 className="mt-5 text-[2.5rem] leading-[1.06] font-bold sm:text-6xl">
            Understand Money. Master Your Decisions. Build Your Wealth.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            Calm, analytical personal finance lessons on YouTube paired with free Excel workbooks and interactive calculators — built for clarity, not hype.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Button asChild size="lg">
              <Link href={flagship ? `/toolkit/${flagship.slug}` : "/toolkits"}>
                Get the 2027 Money Reset Toolkit <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href={channelUrl} target="_blank" rel="noopener noreferrer">
                <Play className="size-4 fill-current text-[#cc0000]" /> Watch on YouTube
              </a>
            </Button>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-xs font-medium text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <FileSpreadsheet className="size-4 text-brass" /> Free Excel Workbooks
            </li>
            <li className="flex items-center gap-1.5">
              <Sparkles className="size-4 text-brass" /> 6 Interactive Calculators
            </li>
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-brass" /> Open Formulas · No Sign-In
            </li>
          </ul>
        </div>

        <HeroSip />
      </section>

      {/* Flagship Toolkit Spotlight with Marcus Studio Visual */}
      <section className="border-t bg-surface py-16 sm:py-20">
        <div className="wrap">
          <SectionHeading title="Featured free toolkit" href="/toolkits" link="All toolkits">
            Watch the lesson, then put the exact workbook to work with your own numbers.
          </SectionHeading>

          <div className="mt-8 grid overflow-hidden rounded-xl border bg-card shadow-card lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <div className="relative min-h-[260px] bg-surface">
              <Image
                src="/images/marcus.jpg"
                alt="Marcus presenting the 2027 Money Reset Toolkit"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-center"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
                  <FileSpreadsheet className="size-3.5 text-[#e6c473]" /> 9-Sheet Excel Workbook · Free Download
                </span>
                <p className="mt-2 font-display text-2xl font-bold">2027 Money Reset: 7 Money Moves</p>
              </div>
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <p className="text-xs font-semibold tracking-wider text-brass uppercase">Flagship Video Toolkit</p>
                <h3 className="mt-2 text-2xl sm:text-3xl">
                  {flagship?.title ?? "2027 Money Reset Toolkit"}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Organize your entire year in one clean, auto-linked spreadsheet. Built for US &amp; Canadian households to track every dollar with zero guesswork.
                </p>
                <ul className="mt-5 grid gap-2.5 text-sm sm:grid-cols-2">
                  {[
                    "Auto-Linked Reset Dashboard",
                    "Move 1: Money Wrapped Audit",
                    "Move 2: Recurring Bills Cut",
                    "Move 3: Personal Inflation",
                    "Move 4: Dec vs Jan Paycheck",
                    "Move 5–7: Debt, Payday & Goals",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-4 border-t pt-6">
                <Button asChild size="lg">
                  <Link href={flagship ? `/toolkit/${flagship.slug}` : "/toolkit/2027-money-reset"}>
                    Unlock Free Workbook <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <span className="text-xs text-muted-foreground">Instant .xlsx download · Unlocked formulas</span>
              </div>
            </div>
          </div>

          {otherToolkits.length > 0 && (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {otherToolkits.map((t) => (
                <ToolkitCard key={t.id} toolkit={t} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Finance Calculators */}
      <section className="py-16 sm:py-20">
        <div className="wrap">
          <SectionHeading title="Free finance calculators" href="/calculators" link="All calculators">
            Run your own numbers right in the browser. Every formula and assumption is transparent.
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

      {/* Meet Marcus Editorial Section */}
      <section className="border-t bg-surface py-16 sm:py-20">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-14">
          <div className="overflow-hidden rounded-xl border bg-card shadow-card">
            <Image
              src="/images/marcus.jpg"
              alt="Marcus, the AI-created guiding personality of LifeVerage"
              width={604}
              height={338}
              className="h-auto w-full object-cover"
            />
            <div className="border-t px-5 py-3.5 text-xs text-muted-foreground">
              <strong className="font-medium text-foreground">Marcus · LifeVerage</strong> — Personal Finance, Wealth &amp; Decision Mastery
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-brass uppercase">The Voice of LifeVerage</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">About Marcus</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Marcus is the signature voice, financial mind, and guiding personality of LifeVerage. He represents 30 years of accumulated perspective on personal finance, wealth creation, business, investing, and money management. He doesn&apos;t chase trends or promise overnight wealth — he teaches the principles, decisions, and habits that build lasting financial independence.
            </p>
            <blockquote className="mt-5 border-l-2 border-brass pl-4 font-display text-lg font-semibold text-foreground">
              &ldquo;Marcus doesn&apos;t just talk about money. He teaches people how to think about it.&rdquo;
            </blockquote>
            <p className="mt-4 rounded-md bg-card px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              <strong className="font-medium text-foreground">Transparency note:</strong> Marcus is an AI-created fictional persona representing LifeVerage&apos;s 30-year knowledge perspective, not a real financial professional claiming 30 years of personal employment experience.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Button asChild variant="outline">
                <Link href="/about#marcus">
                  Read full story <ArrowRight className="size-4" />
                </Link>
              </Button>
              <a
                href={`${channelUrl.replace(/\/$/, "")}/?sub_confirmation=1`}
                target="_blank"
                rel="noopener noreferrer"
                className="link inline-flex items-center gap-1.5 text-sm font-medium"
              >
                Subscribe to LifeVerage on YouTube <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Why LifeVerage */}
      <section className="border-t py-16 sm:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brass uppercase">The Method</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">Why LifeVerage</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Most money advice stops at the theory. Every LifeVerage toolkit carries on from there: you watch the explanation, then work through it with your own real numbers.
            </p>
          </div>
          <dl className="divide-y border-y">
            <Reason term="Clarity over hype">Every video breaks down one financial decision at a time using calm, analytical frameworks — never get-rich-quick noise.</Reason>
            <Reason term="Real working files">Our Excel templates have unlocked, inspectable formulas and our calculators show their exact math so you always know how a result is calculated.</Reason>
            <Reason term="Built for action">From auditing recurring bills to mapping a five-year goal, each workbook turns a 15-minute video into a repeatable system.</Reason>
          </dl>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t bg-surface py-16 sm:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brass uppercase">Questions</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">Frequently asked</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Quick answers about our free workbooks, calculators, and how LifeVerage works.
            </p>
          </div>
          <Accordion type="single" collapsible className="w-full rounded-xl border bg-card px-6 shadow-card">
            {FAQS.map((item, i) => (
              <AccordionItem key={item.q} value={`faq-${i}`}>
                <AccordionTrigger className="text-left font-display text-base font-semibold">{item.q}</AccordionTrigger>
                <AccordionContent className="leading-relaxed text-muted-foreground">{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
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
