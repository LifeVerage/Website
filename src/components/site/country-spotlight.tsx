"use client";

import Link from "next/link";
import { ArrowRight, ExternalLink, Landmark } from "lucide-react";
import { CountrySelector, useCountry } from "@/components/site/country";
import { Button } from "@/components/ui/button";

export function CountrySpotlight() {
  const { meta } = useCountry();
  return (
    <section className="border-t bg-surface py-16 sm:py-20">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-brass uppercase">Country-Specific Planning</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">Built Separately for USA &amp; Canada</h2>
            <p className="mt-2 text-muted-foreground">
              US and Canadian tax, retirement, and housing rules differ fundamentally. Choose your country below — we never mix USD and CAD systems.
            </p>
          </div>
          <CountrySelector />
        </div>

        <div className="mt-8 rounded-xl border bg-card p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded bg-surface px-2.5 py-1 text-xs font-semibold text-foreground">
                <Landmark className="size-3.5 text-brass" /> {meta.name} · {meta.currency} · {meta.taxLabel}
              </span>
              <h3 className="mt-2 text-2xl">{meta.name} Core Wealth Accounts</h3>
            </div>
            <Button asChild variant="outline">
              <Link href={meta.href}>
                Open {meta.name} Hub <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {meta.accounts.map((acc) => (
              <div key={acc.name} className="rounded-lg border bg-surface/50 p-4">
                <p className="font-display text-base font-semibold text-foreground">{acc.name}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{acc.summary}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Official references:</span>
            {meta.officialSources.map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-foreground hover:underline"
              >
                {src.label} <ExternalLink className="size-3" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
