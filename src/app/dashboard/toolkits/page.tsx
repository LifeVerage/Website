import type { Metadata } from "next";
import Link from "next/link";
import { Empty } from "@/components/site/page";
import { ToolkitCard } from "@/components/toolkit/toolkit-card";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/auth";
import { getDashboard } from "@/lib/dashboard";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "My Toolkits" };

export default async function MyToolkitsPage() {
  const profile = await requireProfile("/dashboard/toolkits");
  const { unlocked, grantedAt } = await getDashboard(profile.id);
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">My Toolkits</h1>
      <div className="mt-7">
        {unlocked.length ? (
          <div className="grid gap-6 sm:grid-cols-2">
            {unlocked.map((t) => <ToolkitCard key={t.id} toolkit={t} footer={<span className="text-muted-foreground">Unlocked {formatDate(grantedAt(t.id)!)}</span>} />)}
          </div>
        ) : (
          <Empty title="No toolkits unlocked yet" action={<Button asChild><Link href="/toolkits">Explore toolkits</Link></Button>}>Each toolkit page shows what is needed to open its files.</Empty>
        )}
      </div>
    </>
  );
}
