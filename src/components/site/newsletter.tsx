"use client";

import { useState } from "react";
import { Check, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { useCountry } from "@/components/site/country";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/client-api";

export function NewsletterSection() {
  const { country, meta } = useCountry();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const result = await apiRequest<{ subscribed: boolean }>("/api/newsletter", {
      method: "POST",
      body: { email, country, consent },
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setDone(true);
    setEmail("");
    toast.success("Subscribed to LifeVerage updates!");
  }

  return (
    <section className="border-t bg-[#0f1d33] py-16 text-white sm:py-20">
      <div className="wrap grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#e2c074] uppercase">Weekly Clarity · {meta.name}</p>
          <h2 className="mt-2 text-3xl text-white sm:text-4xl">Get New Toolkits &amp; Lessons First</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
            Receive practical personal finance frameworks, new Excel workbooks, and {meta.name}-specific wealth lessons whenever Marcus publishes a new guide. Zero spam. Unsubscribe anytime.
          </p>
        </div>

        <div className="rounded-xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm">
          {done ? (
            <div className="flex items-center gap-3 text-sm text-white">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success text-white">
                <Check className="size-4" />
              </span>
              <p>You&apos;re subscribed for {meta.name} toolkit releases and lessons.</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3.5">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <label htmlFor="newsletter-email" className="sr-only">Email address</label>
                <Input
                  id="newsletter-email"
                  type="email"
                  required
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 border-white/20 bg-white text-[#0f1d33] placeholder:text-slate-500"
                />
                <Button type="submit" size="lg" className="h-11 shrink-0 font-semibold" disabled={busy}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                  Subscribe
                </Button>
              </div>
              <label className="flex items-start gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  required
                  className="mt-0.5 accent-[#c49a45]"
                />
                <span>I agree to receive educational finance emails and new toolkit announcements from LifeVerage.</span>
              </label>
              {error && <p role="alert" className="text-xs text-[#f89b92]">{error}</p>}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
