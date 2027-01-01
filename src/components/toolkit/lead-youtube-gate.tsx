"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Download, ExternalLink, Loader2, Lock, LockOpen, Play, RefreshCw } from "lucide-react";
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
  claimedOtherToolkit?: { title: string; slug: string } | null;
  youtubeNotice?: string;
};

const NOTICE_TEXT: Record<string, { text: string; tone: "ok" | "warn" }> = {
  subscribed: { text: "YouTube subscription verified! Your workbook is now unlocked.", tone: "ok" },
  not_subscribed: { text: "We didn't find a LifeVerage subscription on that account yet. Subscribe on YouTube first, then verify again.", tone: "warn" },
  unavailable: { text: "Could not verify subscriptions on that Google account. Try again with the account you subscribed with.", tone: "warn" },
  cancelled: { text: "Verification was cancelled. Complete YouTube verification to unlock your workbook.", tone: "warn" },
  failed: { text: "Verification could not be completed. Please try again.", tone: "warn" },
};

export function LeadYouTubeGate({ toolkitId, returnTo, channelUrl, subscriptionConfigured, initialLead, unlocked, claimedOtherToolkit, youtubeNotice }: Props) {
  const router = useRouter();
  const [lead, setLead] = useState<LeadState | null>(initialLead);
  const [editing, setEditing] = useState(!initialLead);
  const [fullName, setFullName] = useState(initialLead?.full_name ?? "");
  const [email, setEmail] = useState(initialLead?.email ?? "");
  const [phone, setPhone] = useState(initialLead?.phone ?? "");
  const [busy, setBusy] = useState(false);
  const [subState, setSubState] = useState<"idle" | "checking" | "ready">("idle");
  const [confirming, setConfirming] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);

  useEffect(() => {
    if (subState !== "checking") return;
    const t = setTimeout(() => setSubState("ready"), 3000);
    return () => clearTimeout(t);
  }, [subState]);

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
    const result = await apiRequest<{ lead: LeadState; claimedOtherToolkit?: { title: string; slug: string } | null }>("/api/leads", {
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
    if (result.data.claimedOtherToolkit) {
      toast.info(`You already claimed ${result.data.claimedOtherToolkit.title}. Limit is one free toolkit per member.`);
    } else {
      toast.success("Details saved! Complete Step 2 to unlock your workbook.");
    }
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
    toast.success("Workbook unlocked! Click Download below.");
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
      toast.success("YouTube subscription verified! Workbook unlocked.");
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

  const step1Done = Boolean(lead);

  if (claimedOtherToolkit) {
    return (
      <aside className="overflow-hidden rounded-xl border bg-card shadow-card lg:sticky lg:top-24">
        <div className="flex items-center gap-3 border-b bg-surface/70 px-5 py-4">
          <Image
            src="/images/marcus.jpg"
            alt="Marcus"
            width={40}
            height={40}
            className="size-10 shrink-0 rounded-full border object-cover object-top"
          />
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 text-base font-bold">
              <Lock aria-hidden className="size-4 text-brass" /> Free Toolkit Claimed
            </h2>
            <p className="text-xs text-muted-foreground">Limit: 1 free toolkit per member</p>
          </div>
        </div>
        <div className="space-y-4 p-5 text-sm">
          <p className="leading-relaxed text-muted-foreground">
            You have already downloaded <strong className="text-foreground">{claimedOtherToolkit.title}</strong>. Each member is eligible for one free LifeVerage toolkit download.
          </p>
          <Button asChild variant="outline" size="lg" className="h-11 w-full font-semibold">
            <Link href={`/toolkit/${claimedOtherToolkit.slug}`}>Open Your Claimed Toolkit</Link>
          </Button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="overflow-hidden rounded-xl border bg-card shadow-card lg:sticky lg:top-24">
      {/* Top accent header */}
      <div className="flex items-center gap-3 border-b bg-surface/70 px-5 py-4">
        <Image
          src="/images/marcus.jpg"
          alt="Marcus"
          width={40}
          height={40}
          className="size-10 shrink-0 rounded-full border object-cover object-top"
        />
        <div className="min-w-0">
          <h2 className="flex items-center gap-1.5 text-base font-bold">
            {isUnlocked ? (
              <>
                <LockOpen aria-hidden className="size-4 text-success" /> Workbook Unlocked
              </>
            ) : (
              "Free Toolkit Access"
            )}
          </h2>
          <p className="text-xs text-muted-foreground">
            {isUnlocked ? "Ready for instant .xlsx download" : "2 quick steps · No sign-in needed"}
          </p>
        </div>
      </div>

      <div className="p-5">
        {/* Compact 2-step progress pills */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-md border px-2.5 py-2 font-medium",
              step1Done ? "border-success/40 bg-success/10 text-foreground" : "border-brass/50 bg-surface text-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                step1Done ? "bg-success text-white" : "bg-primary text-primary-foreground",
              )}
            >
              {step1Done ? <Check className="size-2.5" /> : "1"}
            </span>
            <span className="truncate">Your details</span>
          </div>
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-md border px-2.5 py-2 font-medium",
              isUnlocked
                ? "border-success/40 bg-success/10 text-foreground"
                : step1Done
                  ? "border-brass/50 bg-surface text-foreground"
                  : "border-border bg-background text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                isUnlocked ? "bg-success text-white" : step1Done ? "bg-[#cc0000] text-white" : "bg-muted text-muted-foreground",
              )}
            >
              {isUnlocked ? <Check className="size-2.5" /> : "2"}
            </span>
            <span className="truncate">Subscribe</span>
          </div>
        </div>

        {notice && (
          <p
            role="status"
            className={cn(
              "mt-4 rounded-md border px-3 py-2.5 text-xs leading-relaxed",
              notice.tone === "ok"
                ? "border-success/40 bg-success/10 text-foreground"
                : "border-destructive/40 bg-destructive/10 text-foreground",
            )}
          >
            {notice.text}
          </p>
        )}

        {isUnlocked ? (
          <div className="mt-5 space-y-3">
            {!notice && (
              <p className="rounded-lg border border-success/30 bg-success/10 px-3.5 py-3 text-xs leading-relaxed text-foreground">
                You&apos;re all set! Thank you for subscribing to LifeVerage — your Excel workbook is ready below.
              </p>
            )}
            <Button asChild size="lg" className="h-11 w-full font-semibold">
              <a href="#resources">
                <Download className="size-4" /> Download Workbook
              </a>
            </Button>
          </div>
        ) : editing || !lead ? (
          <form onSubmit={submitLead} className="mt-5 space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="lead-name" className="text-xs font-medium">Full name</Label>
              <Input
                id="lead-name"
                name="full_name"
                autoComplete="name"
                placeholder="Your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                minLength={2}
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-email" className="text-xs font-medium">Email ID</Label>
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
              <Label htmlFor="lead-phone" className="text-xs font-medium">Phone number</Label>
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
            <Button type="submit" size="lg" className="h-11 w-full font-semibold" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              Continue to Step 2
            </Button>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            {/* Saved details card */}
            <div className="rounded-lg border bg-surface/60 px-3.5 py-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold text-foreground">{lead.full_name}</span>
                <button type="button" onClick={() => setEditing(true)} className="link shrink-0 text-[11px]">
                  Edit
                </button>
              </div>
              <p className="mt-0.5 truncate text-muted-foreground">{lead.email}</p>
            </div>

            {/* Step 2 instructions & crisp buttons */}
            <div className="space-y-2.5">
              <Button
                asChild
                size="lg"
                className="h-11 w-full bg-[#cc0000] px-4 font-semibold text-white shadow-xs hover:bg-[#b30000]"
              >
                <a
                  href={subscribeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSubState((s) => (s === "ready" ? "ready" : "checking"))}
                >
                  <Play className="size-4 shrink-0 fill-current" />
                  <span className="truncate">Subscribe to @LifeVerage</span>
                  <ExternalLink className="size-3.5 shrink-0 opacity-85" />
                </a>
              </Button>

              {subscriptionConfigured ? (
                lead.has_youtube_token ? (
                  <div className="space-y-2">
                    <Button size="lg" className="h-11 w-full px-4 font-semibold" onClick={recheckSubscription} disabled={rechecking}>
                      {rechecking ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4 shrink-0" />}
                      <span>Re-check Subscription</span>
                    </Button>
                    <form action="/api/youtube/connect" method="post">
                      <input type="hidden" name="return_to" value={returnTo} />
                      <input type="hidden" name="mode" value="lead" />
                      <Button type="submit" variant="ghost" size="sm" className="w-full text-xs text-muted-foreground">
                        Switch Google account
                      </Button>
                    </form>
                  </div>
                ) : (
                  <form action="/api/youtube/connect" method="post">
                    <input type="hidden" name="return_to" value={returnTo} />
                    <input type="hidden" name="mode" value="lead" />
                    <Button type="submit" size="lg" className="h-11 w-full px-4 font-semibold">
                      <LockOpen className="size-4 shrink-0" />
                      <span>Verify &amp; Unlock</span>
                    </Button>
                  </form>
                )
              ) : (
                <>
                  <Button
                    type="button"
                    size="lg"
                    variant={subState === "ready" ? "default" : "outline"}
                    className="h-11 w-full px-4 font-semibold"
                    disabled={subState !== "ready" || confirming}
                    onClick={confirmSubscribed}
                  >
                    {confirming || subState === "checking" ? (
                      <>
                        <Loader2 className="size-4 shrink-0 animate-spin" />
                        <span>{subState === "checking" ? "Confirming..." : "Unlocking..."}</span>
                      </>
                    ) : subState === "ready" ? (
                      <>
                        <LockOpen className="size-4 shrink-0" />
                        <span>Unlock Free Workbook</span>
                      </>
                    ) : (
                      <>
                        <Lock className="size-4 shrink-0" />
                        <span>Unlock Free Workbook</span>
                      </>
                    )}
                  </Button>
                  <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                    {subState === "idle"
                      ? "Click Subscribe above first, then return here to unlock your download."
                      : subState === "checking"
                        ? "Subscribe on YouTube in the new tab — unlocking in a moment..."
                        : "Ready! Click Unlock Free Workbook above for instant download."}
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
