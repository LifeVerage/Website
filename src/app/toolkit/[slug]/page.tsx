import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Check, Circle, LockOpen } from "lucide-react";
import { LeadYouTubeGate } from "@/components/toolkit/lead-youtube-gate";
import { LearningPlayer } from "@/components/toolkit/learning-player";
import { QuizPanel } from "@/components/toolkit/quiz-panel";
import { ResourceRow } from "@/components/toolkit/resource-row";
import { SubscriptionPanel } from "@/components/toolkit/subscription-panel";
import { ViewBeacon } from "@/components/toolkit/view-beacon";
import { ToolkitCover } from "@/components/toolkit/cover";
import { Button } from "@/components/ui/button";
import { getProfile } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { isGoogleConfigured, isSubscriptionCheckConfigured } from "@/lib/env.server";
import { findClaimedOtherToolkit, readLead } from "@/lib/leads";
import { getLearnerState, getToolkit, hasActiveQuiz } from "@/lib/queries";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const toolkit = await getToolkit(slug);
  if (!toolkit) return { title: "Toolkit not found" };
  const description = toolkit.description.slice(0, 160);
  const image = toolkit.video?.thumbnail_url;
  return {
    title: toolkit.title,
    description,
    alternates: { canonical: `/toolkit/${slug}` },
    openGraph: { title: toolkit.title, description, url: `/toolkit/${slug}`, ...(image && { images: [image] }) },
    ...(!toolkit.is_published && { robots: { index: false } }),
  };
}

const YOUTUBE_NOTICE: Record<string, string> = {
  connected: "YouTube is connected.",
  cancelled: "YouTube was not connected.",
  failed: "YouTube could not be connected. Please try again.",
};

export default async function ToolkitPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [toolkit, profile, lead] = await Promise.all([getToolkit(slug), getProfile(), readLead()]);
  if (!toolkit) notFound();
  if (profile && profile.account_status !== "active") redirect("/suspended");

  const isAdmin = profile?.role === "admin";
  const claimedOtherToolkit = isAdmin
    ? null
    : await findClaimedOtherToolkit({
        currentToolkitId: toolkit.id,
        lead,
        userId: profile?.id ?? null,
        email: profile?.email ?? null,
      });

  const isLeadYouTube = toolkit.unlock_rule === "lead_youtube" || !isGoogleConfigured;
  const learner = profile ? await getLearnerState(toolkit, profile.id) : null;
  const path = `/toolkit/${toolkit.slug}`;
  const signInHref = `/sign-in?next=${encodeURIComponent(path)}`;
  const needsMilestone = toolkit.unlock_rule === "milestone";
  const unlocked = claimedOtherToolkit
    ? false
    : isLeadYouTube
      ? Boolean(lead?.youtube_subscribed || isAdmin || learner?.unlocked)
      : (learner?.unlocked ?? false);
  const quiz = needsMilestone ? (learner?.quiz ?? null) : null;

  const quizAhead = !profile && needsMilestone && (await hasActiveQuiz(toolkit.id));

  const steps = [
    { label: "Sign in with Google", done: Boolean(profile) },
    ...(needsMilestone ? [{ label: "Watch half of the video", done: learner?.milestone ?? false }] : []),
    ...(quiz ? [{ label: `Pass the short quiz (${quiz.passing_score}%)`, done: quiz.passed }] : []),
    ...(quizAhead ? [{ label: "Pass a short quiz", done: false }] : []),
  ];

  return (
    <div className="wrap py-10 sm:py-14">
      {toolkit.is_published ? <ViewBeacon slug={toolkit.slug} /> : (
        <p className="mb-6 rounded-md border border-brass/50 px-4 py-3 text-sm">Draft: only admins can see this page. Progress and downloads for learners start after publishing.</p>
      )}
      <header className="max-w-3xl">
        <h1 className="text-4xl leading-tight sm:text-5xl">{toolkit.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{toolkit.description}</p>
      </header>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Video">
          {toolkit.video ? (
            <>
              <LearningPlayer
                key={toolkit.video.id}
                video={{ id: toolkit.video.id, youtubeId: toolkit.video.youtube_video_id, title: toolkit.video.title, duration: toolkit.video.duration_seconds, thumbnail: toolkit.video.thumbnail_url }}
                signedIn={Boolean(profile)}
                signInHref={signInHref}
                needsMilestone={needsMilestone}
                hideSignInPrompt={isLeadYouTube}
                initial={{ watched: learner?.watched ?? 0, position: learner?.position ?? 0, milestone: learner?.milestone ?? false }}
              />
              <h2 className="mt-8 text-xl">{toolkit.video.title}</h2>
              {toolkit.video.description && <p className="mt-2 leading-relaxed whitespace-pre-line text-muted-foreground">{toolkit.video.description}</p>}
            </>
          ) : <ToolkitCover seed={toolkit.slug} className="rounded-lg border" />}
        </section>

        {isLeadYouTube ? (
          <LeadYouTubeGate
            toolkitId={toolkit.id}
            returnTo={path}
            channelUrl={publicEnv.channelUrl ?? "https://www.youtube.com/@LifeVerage/"}
            subscriptionConfigured={isSubscriptionCheckConfigured}
            initialLead={lead}
            unlocked={unlocked}
            claimedOtherToolkit={claimedOtherToolkit}
            youtubeNotice={query.youtube}
          />
        ) : (
          <aside className="rounded-lg border bg-card p-6 shadow-card lg:sticky lg:top-24">
            <h2 className="flex items-center gap-2 text-xl">
              {unlocked ? <><LockOpen aria-hidden className="size-5 text-success" /> Unlocked</> : "Unlock the files"}
            </h2>
            <ol className="mt-5 space-y-3.5">
              {steps.map((step) => (
                <li key={step.label} className={cn("flex items-start gap-3", step.done && "text-muted-foreground")}>
                  {step.done ? <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-success" /> : <Circle aria-hidden className="mt-0.5 size-5 shrink-0 text-input" />}
                  <span>{step.label}<span className="sr-only">{step.done ? " (done)" : " (to do)"}</span></span>
                </li>
              ))}
            </ol>
            {!profile && <Button asChild size="lg" className="mt-6 w-full"><Link href={signInHref}>Sign in with Google</Link></Button>}
            {unlocked && <Button asChild size="lg" className="mt-6 w-full"><a href="#resources">Go to the files</a></Button>}
            {learner && !unlocked && steps.every((s) => s.done) && <p className="mt-5 text-sm text-muted-foreground">Access to this toolkit is not active on your account.</p>}
          </aside>
        )}
      </div>

      {quiz && (
        <section className="mt-14 max-w-3xl border-t pt-10" aria-labelledby="quiz-title">
          <h2 id="quiz-title" className="mb-5 text-2xl">Quick quiz</h2>
          <QuizPanel quiz={quiz} available={learner?.milestone ?? false} />
        </section>
      )}

      <section id="resources" className="mt-14 scroll-mt-24">
        <h2 className="text-2xl">In this toolkit</h2>
        {toolkit.resources.length ? (
          <ul className="mt-4 border-t">{toolkit.resources.map((r) => <ResourceRow key={r.id} resource={r} unlocked={unlocked} limitReached={Boolean(claimedOtherToolkit)} />)}</ul>
        ) : <p className="mt-3 text-muted-foreground">Files for this toolkit are being prepared.</p>}
      </section>

      <section className="mt-14 border-t pt-10" aria-labelledby="related-calcs-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="related-calcs-title" className="text-2xl">Related financial calculators</h2>
            <p className="mt-1 text-sm text-muted-foreground">Run quick scenarios alongside your workbook (USA &amp; Canada).</p>
          </div>
          <Link href="/calculators" className="link text-sm font-medium">View all 19 calculators</Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/calculators/emergency-fund", title: "Emergency Fund", desc: "Size your 3–12 month safety buffer." },
            { href: "/calculators/credit-card-payoff", title: "Credit Card Payoff", desc: "Months & interest to zero balance." },
            { href: "/calculators/401k", title: "401(k) Calculator (US)", desc: "Model employer match & growth." },
            { href: "/calculators/tfsa", title: "TFSA Calculator (CA)", desc: "Model tax-free Canadian growth." },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="rounded-lg border bg-card p-4 transition-colors hover:border-brass">
              <p className="font-display text-sm font-semibold">{c.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{c.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {!isLeadYouTube && profile && isSubscriptionCheckConfigured && (
        <section className="mt-14 max-w-3xl border-t pt-8" aria-labelledby="yt-title">
          <h2 id="yt-title" className="mb-3 text-xl">YouTube subscription (optional)</h2>
          <SubscriptionPanel returnTo={path} connectedNotice={query.youtube ? YOUTUBE_NOTICE[query.youtube] : undefined} />
        </section>
      )}
    </div>
  );
}
