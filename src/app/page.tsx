import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Calculator, Check, Compass, ExternalLink, FileSpreadsheet, MessageSquare, PieChart, Play, ShieldCheck, Sparkles, TrendingUp, Wallet } from "lucide-react";
import { HeroSip } from "@/components/calculators/hero-sip";
import { CountrySpotlight } from "@/components/site/country-spotlight";
import { NewsletterSection } from "@/components/site/newsletter";
import { ToolkitCard } from "@/components/toolkit/toolkit-card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { CALCULATORS } from "@/lib/calculator-info";
import { publicEnv } from "@/lib/env";
import { getPublishedToolkits } from "@/lib/queries";

const CATEGORIES = [
  { icon: Wallet, title: "Cash Flow & Budgeting", desc: "Give every dollar a job, audit recurring bills, and track personal inflation pressure." },
  { icon: TrendingUp, title: "Long-Term Investing", desc: "Compounding, index investing fundamentals, asset allocation, and consistent monthly habits." },
  { icon: Compass, title: "Retirement Strategy", desc: "US 401(k), Roth/Traditional IRA, Social Security — and Canadian RRSP, TFSA, CPP & OAS." },
  { icon: ShieldCheck, title: "Debt & Credit Mastery", desc: "Compare payoff methods, eliminate high-APR balances, and build a 3–6 month safety buffer." },
  { icon: PieChart, title: "Mortgages & Housing", desc: "Affordability math, down-payment planning (including FHSA in Canada), and accelerated payoff." },
  { icon: BookOpen, title: "Tax Awareness", desc: "Understand Federal, State, and Provincial tax mechanics so you keep more of what you earn." },
];

const FAQS = [
  {
    q: "Are the LifeVerage Excel toolkits really free?",
    a: "Yes. Every toolkit published alongside a LifeVerage YouTube video is 100% free to download. Complete the quick unlock steps on the toolkit page to access the full Excel workbook.",
  },
  {
    q: "Do the workbooks work in Excel, Google Sheets, and Apple Numbers?",
    a: "Yes. Our .xlsx workbooks use standard, unlocked formulas so you can open them in Microsoft Excel, import them into Google Sheets, or use Apple Numbers — and inspect every formula yourself.",
  },
  {
    q: "Can I switch between USA (USD) and Canada (CAD)?",
    a: "Yes. Use the USA / Canada selector in the top bar or homepage to view country-specific currency, retirement accounts (401(k)/IRA vs RRSP/TFSA/FHSA), and official government references without mixing rules.",
  },
  {
    q: "Who is Marcus?",
    a: "Marcus is the signature voice and guiding personality of LifeVerage, representing 30 years of accumulated financial perspective. For full transparency, Marcus is an AI-created fictional persona — not a licensed human financial adviser.",
  },
  {
    q: "Is the content on LifeVerage personal financial or tax advice?",
    a: "No. All videos, calculators, AI explanations, and spreadsheets are strictly for educational and organizational use. Always verify local rules and consult a qualified professional before making major financial decisions.",
  },
];

export default async function HomePage() {
  const toolkits = await getPublishedToolkits();
  const flagship = toolkits.find((t) => t.slug === "2027-money-reset") ?? toolkits[0] ?? null;
  const otherToolkits = toolkits.filter((t) => t.id !== flagship?.id).slice(0, 3);
  const channelUrl = publicEnv.channelUrl ?? "https://www.youtube.com/@LifeVerage/";

  return (
    <>
      {/* 1. Premium Hero Section */}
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

          <h1 className="mt-5 text-[2.45rem] leading-[1.08] font-bold sm:text-5xl lg:text-[3.4rem]">
            Understand Money. Master Your Decisions. Build Your Wealth.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            A calm, analytical financial education platform for the United States and Canada — pairing YouTube lessons with free Excel workbooks and transparent calculators.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Button asChild size="lg">
              <Link href={flagship ? `/toolkit/${flagship.slug}` : "/toolkit/2027-money-reset"}>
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
              <Calculator className="size-4 text-brass" /> USA &amp; Canada Calculators
            </li>
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-brass" /> Open Formulas · Zero Hype
            </li>
          </ul>
        </div>

        <HeroSip />
      </section>

      {/* 2. Country Selector & USA / Canada Separate Experiences */}
      <CountrySpotlight />

      {/* 3. Existing Toolkit Showcase (Preserving all URLs & files) */}
      <section className="border-t py-16 sm:py-20">
        <div className="wrap">
          <SectionHeading title="Featured free toolkit" href="/toolkits" link="All toolkits">
            Watch the YouTube walkthrough, then apply the exact working spreadsheet to your own numbers.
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
                  <FileSpreadsheet className="size-3.5 text-[#e6c473]" /> 9-Sheet Excel Workbook · USA &amp; Canada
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
                  Organize your entire year in one clean, auto-linked Excel workbook. Built for US and Canadian households to audit cash flow, bills, paychecks, debt, and 5-year goals.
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

      {/* 4. Featured Financial Calculators */}
      <section className="border-t bg-surface py-16 sm:py-20">
        <div className="wrap">
          <SectionHeading title="Free financial calculators" href="/calculators" link="All calculators">
            Use every calculator right in the browser with no mandatory registration. Formulas and assumptions are always shown.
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

      {/* 5. Financial Education Categories */}
      <section className="border-t py-16 sm:py-20">
        <div className="wrap">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-brass uppercase">Core Curriculum</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">Six Pillars of Lasting Wealth</h2>
            <p className="mt-2 text-muted-foreground">
              Structured around real household decisions — not market noise or overnight promises.
            </p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-xl border bg-card p-6 shadow-card">
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-surface text-brass">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-lg">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Meet Marcus & Ask Marcus AI Preview + Personal Planning */}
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
            <div className="mt-6 flex flex-wrap items-center gap-3.5">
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
                Subscribe on YouTube <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* My LifeVerage & Ask Marcus Feature Cards */}
        <div className="wrap mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border bg-card p-6 shadow-card sm:p-7">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-sage uppercase">
              <Sparkles className="size-3.5" /> Personal Wealth Hub
            </span>
            <h3 className="mt-2 text-2xl">My LifeVerage Dashboard</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Track your unlocked toolkits, downloads, video learning progress, and personal financial planning milestones in one private workspace.
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link href="/dashboard">
                Open Dashboard <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>

          <div className="rounded-xl border bg-card p-6 shadow-card sm:p-7">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-brass uppercase">
              <MessageSquare className="size-3.5" /> Educational AI Guide
            </span>
            <h3 className="mt-2 text-2xl">Ask Marcus AI</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Explore personal finance terminology, compare US &amp; Canadian accounts, and understand how to apply LifeVerage workbooks to hypothetical scenarios.
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link href="/ask-marcus">
                Ask Marcus AI <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 7. Newsletter Subscription */}
      <NewsletterSection />

      {/* 8. FAQ */}
      <section className="border-t py-16 sm:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16">
          <div>
            <p className="text-xs font-semibold tracking-wider text-brass uppercase">Questions</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">Frequently asked</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Quick answers about our free workbooks, USA &amp; Canada calculators, and how LifeVerage works.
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
