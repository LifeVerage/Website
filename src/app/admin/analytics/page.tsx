import type { Metadata } from "next";
import { DailyColumns, RankedBars } from "@/components/admin/charts";
import { AdminHeader } from "@/components/admin/parts";
import { getMetrics } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const m = await getMetrics("/admin/analytics");
  const series = (key: "views" | "downloads" | "milestones") => m.daily.map((d) => ({ day: d.day, value: Number(d[key]) }));
  return (
    <>
      <AdminHeader title="Analytics">Toolkit views count one visit per browser session. They are separate from YouTube&apos;s own statistics.</AdminHeader>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <DailyColumns title="Toolkit views" data={series("views")} />
        <DailyColumns title="Downloads" data={series("downloads")} />
        <DailyColumns title="Completed milestones" data={series("milestones")} />
      </div>
      <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-2">
        <RankedBars title="Most viewed toolkits" unit="views" rows={m.top_toolkits} />
        <RankedBars title="Most downloaded resources" unit="downloads" rows={m.top_resources} />
        <RankedBars title="Most watched videos" unit="learners" detail="completed" rows={m.top_videos} />
      </div>
    </>
  );
}
