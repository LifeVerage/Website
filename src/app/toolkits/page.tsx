import type { Metadata } from "next";
import { Empty, PageHeader } from "@/components/site/page";
import { Library } from "@/components/toolkit/library";
import { getProfile } from "@/lib/auth";
import { getActiveGrants, getPublishedToolkits } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Free finance toolkits",
  description: "Budget workbooks, investment planners, loan comparisons and PDF guides, grouped by the video they belong to.",
  alternates: { canonical: "/toolkits" },
};

async function getUnlockedIds() {
  const profile = await getProfile();
  return profile ? (await getActiveGrants(profile.id)).map((g) => g.toolkit_id) : [];
}

export default async function ToolkitsPage() {
  const [toolkits, unlockedIds] = await Promise.all([getPublishedToolkits(), getUnlockedIds()]);
  return (
    <div className="wrap py-12 sm:py-16">
      <PageHeader title="Toolkits">Spreadsheets, templates and guides, grouped by the video they belong to.</PageHeader>
      <div className="mt-10">
        {toolkits.length ? <Library toolkits={toolkits} unlockedIds={unlockedIds} /> : <Empty title="No toolkits have been published yet">Please check back soon.</Empty>}
      </div>
    </div>
  );
}
