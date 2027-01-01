"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Circle, ExternalLink, Loader2, LockOpen, Play, RefreshCw } from "lucide-react";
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

const NOTICE_TEXT: Record<string, { text: string; tone: "ok" | "warn" }> = {
  subscribed: { text: "YouTube subscription verified! Your download is now unlocked.", tone: "ok" },
  not_subscribed: { text: "We checked your YouTube account and didn't find a subscription to LifeVerage yet. Subscribe on YouTube first, then click Verify again.", tone: "warn" },
  unavailable: { text: "Could not verify your YouTube subscriptions on this Google account. Make sure you are signed into the Google account you subscribed with and try again.", tone: "warn" },
  cancelled: { text: "YouTube verification was cancelled. Verify your subscription to unlock the download.", tone: "warn" },
  failed: { text: "Verification could not be completed. Please try again.", tone: "warn" },
};

export function LeadYouTubeGate({ toolkitId, returnTo, channelUrl, subscriptionConfigured, initialLead, unlocked, youtubeNotice }: Props) {
  const router = useRouter();
  const [lead, setLead] = useState<LeadState | null>(initialLead);
  const [editing, setEditing] = useState(!initialLead);
  const [fullName, setFullName] = useState(initialLead?.full_name ?? "");
  const [email, setEmail] = useState(initialLead?.email ?? "");
  const [phone, setPhone] = useState(initialLead?.phone ?? "");
  const [busy, setBusy] = useState(false);
  const [clickedSubscribe, setClickedSubscribe] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);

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
  const notice = liveStatus ? NOTICE_TEXT[liveStatus] : youtubeNotice ? NOTICE_TEXT[youtubeNotice] : null;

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

  async function recheckSubscription() {
    setRechecking(true);
    setLiveStatus(null);
    const result = await apiRequest<{ status: string }>("/api/youtube/subscription?mode=lead");
    setRechecking(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    if (result.data.status === "subscribed") {
      setLead((prev) => (prev ? { ...prev, youtube_subscribed: true } : prev));
      setLiveStatus("subscribed");
      toast.success("YouTube subscription verified! Download unlocked.");
      router.refresh();
    } else if (result.data.status === "not_found") {
      setLiveStatus("not_subscribed");
    } else if (result.data.status === "reconnect" || result.data.status === "not_connected") {
      setLead((prev) => (prev ? { ...prev, has_youtube_token: false } : prev));
      setLiveStatus("failed");
    } else {
      setLiveStatus("unavailable");
    }
  }

  const steps = [
    { label: "Enter your name, email & phone", done: Boolean(lead) },
    {
      label: subscriptionConfigured ? "Subscribe to LifeVerage on YouTube & verify" : "Subscribe to LifeVerage on YouTube",
      done: isUnlocked,
    },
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

      {notice && (
        <p
          role="status"
          className={cn(
            "mt-5 rounded-md border px-3 py-2.5 text-xs leading-relaxed",
            notice.tone === "ok"
              ? "border-success/40 bg-success/10 text-foreground"
              : "border-destructive/40 bg-destructive/10 text-foreground",
          )}
        >
          {notice.text}
        </p>
      )}

      {isUnlocked ? (
        <div className="mt-6 space-y-3">
          {!notice && (
            <p className="rounded-md border border-success/40 bg-success/10 px-3 py-2.5 text-xs leading-relaxed text-foreground">
              Thanks for subscribing to LifeVerage! Your toolkit files are ready to download below.
            </p>
          )}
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

          {subscriptionConfigured ? (
            lead.has_youtube_token ? (
              <div className="space-y-2">
                <Button size="lg" className="w-full" onClick={recheckSubscription} disabled={rechecking}>
                  {rechecking ? <Loader2 className="animate-spin" /> : <RefreshCw className="size-4" />}
                  2. Re-check YouTube Subscription
                </Button>
                <form action="/api/youtube/connect" method="post">
                  <input type="hidden" name="return_to" value={returnTo} />
                  <input type="hidden" name="mode" value="lead" />
                  <Button type="submit" variant="ghost" size="sm" className="w-full text-xs text-muted-foreground">
                    Switch Google / YouTube account
                  </Button>
                </form>
              </div>
            ) : (
              <form action="/api/youtube/connect" method="post">
                <input type="hidden" name="return_to" value={returnTo} />
                <input type="hidden" name="mode" value="lead" />
                <Button type="submit" size="lg" className="w-full">
                  2. Verify YouTube Subscription
                </Button>
              </form>
            )
          ) : (
            <>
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
            </>
          )}
        </div>
      )}
    </aside>
  );
}
