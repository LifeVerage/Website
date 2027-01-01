import type { Metadata } from "next";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { Empty, PageHeader } from "@/components/site/page";
import { Library } from "@/components/toolkit/library";
import { Button } from "@/components/ui/button";
import { getProfile } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { readLead } from "@/lib/leads";
import { getActiveGrants, getPublishedToolkits } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Free finance toolkits",
  description: "Practical Excel workbooks, budget planners, and financial guides built for LifeVerage YouTube videos.",
  alternates: { canonical: "/toolkits" },
};

async function getUnlockedIds(toolkitIds: string[]) {
  const [profile, lead] = await Promise.all([getProfile(), readLead()]);
  if (lead?.youtube_subscribed) return toolkitIds;
  return profile ? (await getActiveGrants(profile.id)).map((g) => g.toolkit_id) : [];
}

export default async function ToolkitsPage() {
  const toolkits = await getPublishedToolkits();
  const unlockedIds = await getUnlockedIds(toolkits.map((t) => t.id));
  const channelUrl = publicEnv.channelUrl ?? "https://www.youtube.com/@LifeVerage/";

  return (
    <div className="wrap py-12 sm:py-16">
      <PageHeader title="Free Finance Toolkits">
        Practical Excel workbooks, planners, and checklists paired with Marcus&apos;s YouTube lessons.
      </PageHeader>

      <div className="mt-8 flex flex-wrap items-center gap-5 rounded-xl border bg-card p-5 shadow-card sm:flex-nowrap">
        <Image
          src="/images/marcus.jpg"
          alt="Marcus from LifeVerage"
          width={96}
          height={96}
          className="size-16 shrink-0 rounded-full border object-cover object-top sm:size-20"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wider text-brass uppercase">Curated by Marcus · LifeVerage</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Every workbook has unlocked formulas so you can inspect the math and adapt it to your own income, bills, and goals.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <a href={`${channelUrl.replace(/\/$/, "")}/?sub_confirmation=1`} target="_blank" rel="noopener noreferrer">
            Subscribe on YouTube <ExternalLink className="size-3.5" />
          </a>
        </Button>
      </div>

      <div className="mt-10">
        {toolkits.length ? <Library toolkits={toolkits} unlockedIds={unlockedIds} /> : <Empty title="No toolkits have been published yet">Please check back soon.</Empty>}
      </div>
    </div>
  );
}
