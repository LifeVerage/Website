import Link from "next/link";
import { AdminHeader } from "@/components/admin/parts";
import { AuditList } from "@/components/admin/audit-list";
import { Stats } from "@/components/dashboard/parts";
import { Button } from "@/components/ui/button";
import { adminPage, getAuditRows, getMetrics } from "@/lib/admin-queries";

export default async function AdminOverview() {
  const { db } = await adminPage("/admin");
  type Row = { id: string; title: string; is_published: boolean; video_published: boolean | null; files: number };
  const [m, audit, toolkits] = await Promise.all([
    getMetrics("/admin"),
    getAuditRows("/admin", 6),
    db.rows<Row>("select t.id, t.title, t.is_published, v.is_published as video_published, (select count(*) from resources r where r.toolkit_id = t.id) as files from toolkits t left join youtube_videos v on v.id = t.video_id order by t.title"),
  ]);
  const todo = toolkits.flatMap((t) => {
    const problems = [
      !t.is_published && "is a draft",
      t.is_published && t.video_published === null && "has no video",
      t.is_published && t.video_published === false && "is linked to an unpublished video",
      t.files === 0 && "has no files",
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
        <AuditList rows={audit} />
      </section>
    </>
  );
}
