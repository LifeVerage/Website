import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminHeader } from "@/components/admin/parts";
import { AccountControls, GrantButton } from "@/components/admin/user-controls";
import { Stats } from "@/components/dashboard/parts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminPage } from "@/lib/admin-queries";
import { formatClock, formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "User" };
const REASON: Record<string, string> = { milestone: "50% milestone", milestone_and_quiz: "Milestone and quiz", signed_in: "Sign-in", admin: "Given by an admin" };

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, profile } = await adminPage(`/admin/users/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const [u, progress, grants, downloads, total, toolkits] = await Promise.all([
    db.one<{ id: string; email: string; full_name: string | null; role: string; account_status: string; created_at: string }>("select id, email, full_name, role, account_status, created_at from profiles where id = ?", [id]),
    db.rows<{ video_id: string; title: string; valid_watched_seconds: number; progress_percentage: number; milestone_completed: boolean; updated_at: string }>("select p.video_id, v.title, p.valid_watched_seconds, p.progress_percentage, p.milestone_completed, p.updated_at from watch_progress p join youtube_videos v on v.id = p.video_id where p.user_id = ? order by p.updated_at desc", [id]),
    db.rows<{ toolkit_id: string; grant_reason: string; granted_at: string; expires_at: string | null }>("select toolkit_id, grant_reason, granted_at, expires_at from access_grants where user_id = ?", [id]),
    db.rows<{ id: string; title: string; downloaded_at: string }>("select l.id, r.title, l.downloaded_at from download_logs l join resources r on r.id = l.resource_id where l.user_id = ? order by l.downloaded_at desc limit 20", [id]),
    db.one<{ n: number }>("select count(*) as n from download_logs where user_id = ?", [id]),
    db.rows<{ id: string; title: string }>("select id, title from toolkits order by title"),
  ]);
  if (!u) notFound();
  const now = new Date();
  const isActive = (g?: { expires_at: string | null }) => Boolean(g && (!g.expires_at || new Date(g.expires_at) > now));
  return (
    <>
      <AdminHeader title={u.full_name || u.email}>{u.email}. Joined {formatDate(u.created_at)}. {u.role === "admin" ? "Admin" : "User"}, {u.account_status}.</AdminHeader>
      {u.id === profile.id ? <p className="text-sm text-muted-foreground">This is your own account. Another admin has to change its role or status.</p> : <AccountControls id={u.id} role={u.role} status={u.account_status} />}
      <div className="mt-8">
        <Stats items={[
          { label: "Unlocked toolkits", value: grants.filter(isActive).length },
          { label: "Completed milestones", value: progress.filter((p) => p.milestone_completed).length },
          { label: "Downloads", value: total!.n },
        ]} />
      </div>
      <section className="mt-10">
        <h2 className="mb-3 text-lg">Toolkit access</h2>
        <Table>
          <TableHeader><TableRow><TableHead>Toolkit</TableHead><TableHead>Access</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
          <TableBody>
            {toolkits.map((t) => {
              const grant = grants.find((g) => g.toolkit_id === t.id);
              const active = isActive(grant);
              return (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-normal">{t.title}</TableCell>
                  <TableCell className="text-muted-foreground">{active ? `${REASON[grant!.grant_reason]}, ${formatDate(grant!.granted_at)}` : grant ? "Revoked" : "Locked"}</TableCell>
                  <TableCell><GrantButton userId={u.id} toolkitId={t.id} title={t.title} active={active} /></TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>
      <section className="mt-10">
        <h2 className="mb-3 text-lg">Learning progress</h2>
        {!progress.length ? <p className="text-sm text-muted-foreground">No videos started.</p> : (
          <Table>
            <TableHeader><TableRow><TableHead>Video</TableHead><TableHead>Watched</TableHead><TableHead>Milestone</TableHead><TableHead>Last active</TableHead></TableRow></TableHeader>
            <TableBody>
              {progress.map((p) => (
                <TableRow key={p.video_id}>
                  <TableCell className="whitespace-normal">{p.title}</TableCell>
                  <TableCell className="nums">{Math.round(p.progress_percentage)}% ({formatClock(p.valid_watched_seconds)})</TableCell>
                  <TableCell>{p.milestone_completed ? "Complete" : "Not yet"}</TableCell>
                  <TableCell className="nums">{formatDate(p.updated_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
      <section className="mt-10">
        <h2 className="mb-3 text-lg">Recent downloads</h2>
        {!downloads.length ? <p className="text-sm text-muted-foreground">No downloads.</p> : (
          <ul className="border-t text-sm">{downloads.map((d) => <li key={d.id} className="flex justify-between gap-4 border-b py-3"><span>{d.title}</span><span className="nums text-muted-foreground">{formatDate(d.downloaded_at)}</span></li>)}</ul>
        )}
      </section>
    </>
  );
}
