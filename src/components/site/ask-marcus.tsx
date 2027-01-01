"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Loader2, Send } from "lucide-react";
import { CountrySelector, useCountry } from "@/components/site/country";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/client-api";

type Turn = {
  role: "user" | "marcus";
  text: string;
  links?: { label: string; href: string }[];
};

const STARTERS = {
  US: [
    "How does a 401(k) employer match compare with a Roth IRA?",
    "How do I size an emergency fund for my household?",
    "How does the 2027 Money Reset Excel workbook work?",
    "How much interest can extra mortgage payments save?",
  ],
  CA: [
    "What is the difference between RRSP, TFSA, and FHSA?",
    "How do I estimate Canadian Federal and Provincial take-home pay?",
    "How does the 2027 Money Reset Excel workbook work?",
    "How should I prioritize high-APR credit card debt?",
  ],
};

export function AskMarcusChat() {
  const { country, meta } = useCountry();
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([
    {
      role: "marcus",
      text: "Hello — I'm Marcus, LifeVerage's AI educational guide. Ask me about personal finance concepts, USA or Canadian accounts, calculators, or how to use the 2027 Money Reset workbook.",
      links: [
        { label: "2027 Money Reset Toolkit", href: "/toolkit/2027-money-reset" },
        { label: "Browse 19 Calculators", href: "/calculators" },
      ],
    },
  ]);

  async function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setQuestion("");
    setTurns((prev) => [...prev, { role: "user", text: trimmed }]);
    setBusy(true);
    const res = await apiRequest<{ answer: string; links: { label: string; href: string }[] }>("/api/marcus", {
      method: "POST",
      body: { question: trimmed, country },
    });
    setBusy(false);
    if (!res.ok) {
      setTurns((prev) => [...prev, { role: "marcus", text: res.message }]);
      return;
    }
    setTurns((prev) => [...prev, { role: "marcus", text: res.data.answer, links: res.data.links }]);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
      <aside className="space-y-5">
        <div className="overflow-hidden rounded-xl border bg-card shadow-card">
          <Image src="/images/marcus.jpg" alt="Marcus, LifeVerage AI educational guide" width={604} height={338} className="h-auto w-full object-cover" />
          <div className="p-5">
            <p className="text-xs font-semibold tracking-wider text-brass uppercase">AI Educational Guide</p>
            <h2 className="mt-1 text-xl">Ask Marcus</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Currently answering with <strong className="text-foreground">{meta.name} ({meta.currency})</strong> context.
            </p>
            <CountrySelector compact className="mt-3" />
          </div>
        </div>
        <div className="rounded-xl border bg-surface p-4 text-xs leading-relaxed text-muted-foreground">
          <strong className="font-semibold text-foreground">AI &amp; Financial Education Notice:</strong> Marcus is an AI-created fictional educational persona, not a licensed human financial adviser, CPA, or broker. Responses explain general concepts and hypothetical scenarios only — verify official tax rules at irs.gov or canada.ca.
        </div>
      </aside>

      <div className="flex flex-col rounded-xl border bg-card shadow-card">
        <div className="flex-1 space-y-4 p-5 sm:p-6">
          {turns.map((t, i) => (
            <div key={i} className={t.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div
                className={
                  t.role === "user"
                    ? "max-w-[85%] rounded-xl bg-[#0f1d33] px-4 py-3 text-sm text-white"
                    : "max-w-[90%] rounded-xl border bg-surface/70 px-4 py-3.5 text-sm leading-relaxed text-foreground"
                }
              >
                <p className="whitespace-pre-line">{t.text}</p>
                {t.links && t.links.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t pt-2.5">
                    {t.links.map((l) => (
                      <Link key={l.href} href={l.href} className="inline-flex items-center gap-1 rounded-md border bg-card px-2.5 py-1 text-xs font-medium hover:border-brass">
                        {l.label} <ArrowRight className="size-3 text-brass" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> Marcus is thinking...
            </p>
          )}
        </div>

        <div className="border-t bg-surface/50 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap gap-2">
            {STARTERS[country].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void ask(s)}
                className="rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-brass hover:text-foreground"
              >
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(question);
            }}
            className="flex gap-2"
          >
            <Input
              placeholder={`Ask Marcus a ${meta.name} personal finance question...`}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={800}
              className="h-11 bg-card"
            />
            <Button type="submit" size="lg" className="h-11 shrink-0" disabled={busy || !question.trim()}>
              <Send className="size-4" /> Ask
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
