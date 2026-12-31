import Link from "next/link";
import { AdminHeader } from "@/components/admin/parts";
import { AuditList, type AuditRow } from "@/components/admin/audit-list";
import { Stats } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { adminClient, getMetrics } from "@/lib/admin-queries";

export default async function AdminOverview() {
  const { supabase } = await adminClient("/admin");
  const [m, audit, unfinished] = await Promise.all([
    getMetrics("/admin"),
    supabase.from("audit_logs").select("id, action, entity, details, created_at, actor:profiles(full_name, email)").order("id", { ascending: false }).limit(6),
    supabase.from("toolkits").select("id, title, is_published, video:youtube_videos(is_published), resources(id)"),
  ]);
  const todo = (unfinished.data ?? []).flatMap((t) => {
    const video = t.video as unknown as { is_published: boolean } | null;
    const problems = [
      !t.is_published && "is a draft",
      t.is_published && !video && "has no video",
      t.is_published && video && !video.is_published && "is linked to an unpublished video",
      t.resources.length === 0 && "has no files",
    ].filter(Boolean);
    return problems.length ? [{ id: t.id, title: t.title, text: problems.join(" and ") }] : [];
  });
  return (
    <>
      <AdminHeader title="Overview" action={<Button asChild><Link href="/admin/toolkits">Manage toolkits</Link></Button>} />
      <Stats
        items={[
          { label: "Registered users", value: m.users },
          { label: "Active in 30 days", value: m.active_users },
          { label: "Toolkits", value: m.toolkits },
          { label: "Videos", value: m.videos },
          { label: "Downloads", value: m.downloads },
          { label: "Completed milestones", value: m.milestones },
        ]}
      />
      {todo.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg">Needs attention</h2>
          <ul className="mt-3 border-t text-sm">
            {todo.map((t) => <li key={t.id} className="border-b py-3"><Link href={`/admin/toolkits/${t.id}`} className="link">{t.title}</Link> {t.text}.</li>)}
          </ul>
        </section>
      )}
      <section className="mt-10">
        <div className="mb-3 flex items-baseline justify-between"><h2 className="text-lg">Recent changes</h2><Link href="/admin/audit" className="link text-sm">Full audit log</Link></div>
        <AuditList rows={(audit.data ?? []) as unknown as AuditRow[]} />
      </section>
    </>
  );
}
