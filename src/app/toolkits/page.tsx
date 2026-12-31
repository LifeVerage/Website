import type { Metadata } from "next";
import { Empty, PageHeader } from "@/components/site/page";
import { Library } from "@/components/toolkit/library";
import { getProfile } from "@/lib/auth";
import { getPublishedToolkits } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Free finance toolkits",
  description: "Budget workbooks, investment planners, loan comparisons and PDF guides, grouped by the video they belong to.",
  alternates: { canonical: "/toolkits" },
};

async function getUnlockedIds() {
  const profile = await getProfile();
  if (!profile) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("access_grants").select("toolkit_id, expires_at").eq("user_id", profile.id);
  return (data ?? []).filter((g) => !g.expires_at || new Date(g.expires_at) > new Date()).map((g) => g.toolkit_id);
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
