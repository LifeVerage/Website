import Link from "next/link";
import { DownloadList, LearningRow, Stats } from "@/components/dashboard/parts";
import { Empty } from "@/components/site/page";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/auth";
import { getDashboard } from "@/lib/dashboard";

export default async function OverviewPage() {
  const profile = await requireProfile("/dashboard");
  const d = await getDashboard(profile.id);
  const firstName = profile.full_name?.split(" ")[0];
  const inProgress = d.learning.filter((l) => !l.progress.milestone_completed).slice(0, 3);
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">Welcome{firstName ? `, ${firstName}` : ""}</h1>
      <div className="mt-7">
        <Stats
          items={[
            { label: "Unlocked toolkits", value: d.unlocked.length },
            { label: "Completed milestones", value: d.milestones },
            { label: "Available resources", value: d.availableResources },
            { label: "Downloads", value: d.downloadCount },
          ]}
        />
      </div>
      {d.learning.length === 0 && d.unlocked.length === 0 ? (
        <div className="mt-10">
          <Empty title="Start with your first toolkit" action={<Button asChild><Link href="/toolkits">Explore toolkits</Link></Button>}>
            Your progress, unlocked files and downloads will appear here.
          </Empty>
        </div>
      ) : (
        <>
          {inProgress.length > 0 && (
            <section className="mt-12">
              <h2 className="text-xl">Continue learning</h2>
              <ul className="mt-3 border-t">{inProgress.map((l) => <LearningRow key={l.progress.video_id} {...l} />)}</ul>
            </section>
          )}
          <section className="mt-12">
            <h2 className="mb-3 text-xl">Recent downloads</h2>
            {d.downloads.length ? <DownloadList downloads={d.downloads.slice(0, 5)} unlockedIds={d.unlocked.map((t) => t.id)} /> : <p className="text-muted-foreground">Files you download will be listed here.</p>}
          </section>
        </>
      )}
    </>
  );
}
