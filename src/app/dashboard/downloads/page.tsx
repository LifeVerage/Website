import type { Metadata } from "next";
import { DownloadList } from "@/components/dashboard/parts";
import { Empty } from "@/components/site/page";
import { requireProfile } from "@/lib/auth";
import { getDashboard } from "@/lib/dashboard";

export const metadata: Metadata = { title: "My Downloads" };

export default async function DownloadsPage() {
  const profile = await requireProfile("/dashboard/downloads");
  const { downloads, unlocked } = await getDashboard(profile.id);
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">My Downloads</h1>
      <div className="mt-7">
        {downloads.length ? <DownloadList downloads={downloads} unlockedIds={unlocked.map((t) => t.id)} /> : <Empty title="Nothing downloaded yet">Files you download from a toolkit are listed here, so you can get them again.</Empty>}
      </div>
    </>
  );
}
