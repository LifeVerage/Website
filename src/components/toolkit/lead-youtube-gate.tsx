"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Circle, ExternalLink, Loader2, LockOpen, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/client-api";
import { cn } from "@/lib/utils";

type LeadState = {
  full_name: string;
  email: string;
  phone: string;
  youtube_subscribed: boolean;
  has_youtube_token: boolean;
};

type Props = {
  toolkitId: string;
  returnTo: string;
  channelUrl: string;
  subscriptionConfigured: boolean;
  initialLead: LeadState | null;
  unlocked: boolean;
  youtubeNotice?: string;
};

export function LeadYouTubeGate({ toolkitId, channelUrl, initialLead, unlocked }: Props) {
  const router = useRouter();
  const [lead, setLead] = useState<LeadState | null>(initialLead);
  const [editing, setEditing] = useState(!initialLead);
  const [fullName, setFullName] = useState(initialLead?.full_name ?? "");
  const [email, setEmail] = useState(initialLead?.email ?? "");
  const [phone, setPhone] = useState(initialLead?.phone ?? "");
  const [busy, setBusy] = useState(false);
  const [clickedSubscribe, setClickedSubscribe] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subscribeHref = (() => {
    try {
      const u = new URL(channelUrl);
      u.searchParams.set("sub_confirmation", "1");
      return u.toString();
    } catch {
      return "https://www.youtube.com/@LifeVerage/?sub_confirmation=1";
    }
  })();

  const isUnlocked = unlocked || Boolean(lead?.youtube_subscribed);

  async function submitLead(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const result = await apiRequest<{ lead: LeadState }>("/api/leads", {
      method: "POST",
      body: { full_name: fullName, email, phone, toolkit_id: toolkitId },
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setLead(result.data.lead);
    setEditing(false);
    toast.success("Details saved! Now subscribe on YouTube to unlock your free download.");
    router.refresh();
  }

  async function confirmSubscribed() {
    setConfirming(true);
    const result = await apiRequest<{ unlocked: boolean }>("/api/leads/confirm-subscribe", {
      method: "POST",
    });
    setConfirming(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setLead((prev) => (prev ? { ...prev, youtube_subscribed: true } : prev));
    toast.success("Unlocked! You can download your toolkit now.");
    router.refresh();
  }

  const steps = [
    { label: "Enter your name, email & phone", done: Boolean(lead) },
    { label: "Subscribe to LifeVerage on YouTube", done: isUnlocked },
  ];

  return (
    <aside className="rounded-lg border bg-card p-6 shadow-card lg:sticky lg:top-24">
      <h2 className="flex items-center gap-2 text-xl">
        {isUnlocked ? (
          <>
            <LockOpen aria-hidden className="size-5 text-success" /> Download Unlocked
          </>
        ) : (
          "Get this free toolkit"
        )}
      </h2>

      <ol className="mt-5 space-y-3.5 text-sm">
        {steps.map((step) => (
          <li key={step.label} className={cn("flex items-start gap-3", step.done && "text-muted-foreground")}>
            {step.done ? (
              <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
            ) : (
              <Circle aria-hidden className="mt-0.5 size-5 shrink-0 text-input" />
            )}
            <span>
              {step.label}
              <span className="sr-only">{step.done ? " (done)" : " (to do)"}</span>
            </span>
          </li>
        ))}
      </ol>

      {isUnlocked ? (
        <div className="mt-6 space-y-3">
          <p className="rounded-md border border-success/40 bg-success/10 px-3 py-2.5 text-xs leading-relaxed text-foreground">
            Thanks for subscribing to LifeVerage! Your toolkit files are ready to download below.
          </p>
          <Button asChild size="lg" className="w-full">
            <a href="#resources">Go to Download</a>
          </Button>
        </div>
      ) : editing || !lead ? (
        <form onSubmit={submitLead} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="lead-name">Full name</Label>
            <Input
              id="lead-name"
              name="full_name"
              autoComplete="name"
              placeholder="Your name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={2}
              maxLength={120}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lead-email">Email ID</Label>
            <Input
              id="lead-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={320}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lead-phone">Phone number</Label>
            <Input
              id="lead-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+1 555 000 0000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              minLength={7}
              maxLength={30}
            />
          </div>
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            Continue to Step 2
          </Button>
        </form>
      ) : (
        <div className="mt-6 space-y-3">
          <div className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium text-foreground">{lead.full_name}</span>
              <button type="button" onClick={() => setEditing(true)} className="link shrink-0">
                Edit
              </button>
            </div>
            <p className="truncate">{lead.email} · {lead.phone}</p>
          </div>

          <Button asChild size="lg" className="w-full bg-[#cc0000] text-white hover:bg-[#b30000]">
            <a
              href={subscribeHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setClickedSubscribe(true)}
            >
              <Play className="size-4 fill-current" /> 1. Subscribe on YouTube <ExternalLink className="size-3.5" />
            </a>
          </Button>

          <Button
            type="button"
            size="lg"
            variant={clickedSubscribe ? "default" : "outline"}
            className="w-full"
            disabled={!clickedSubscribe || confirming}
            onClick={confirmSubscribed}
          >
            {confirming ? <Loader2 className="animate-spin" /> : <Check className="size-4" />}
            2. I&apos;ve Subscribed — Unlock Download
          </Button>

          {!clickedSubscribe && (
            <p className="text-center text-xs text-muted-foreground">
              Subscribe to the LifeVerage YouTube channel above first, then click Unlock Download.
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
