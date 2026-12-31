import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminHeader } from "@/components/admin/parts";
import { AccountControls, GrantButton } from "@/components/admin/user-controls";
import { Stats } from "@/components/dashboard/parts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminClient } from "@/lib/admin-queries";
import { formatClock, formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "User" };
const REASON: Record<string, string> = { milestone: "50% milestone", milestone_and_quiz: "Milestone and quiz", signed_in: "Sign-in", admin: "Given by an admin" };

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await adminClient(`/admin/users/${id}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const [user, progress, grants, downloads, toolkits] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, role, account_status, created_at").eq("id", id).maybeSingle(),
    supabase.from("watch_progress").select("video_id, valid_watched_seconds, progress_percentage, milestone_completed, updated_at, video:youtube_videos(title)").eq("user_id", id).order("updated_at", { ascending: false }),
    supabase.from("access_grants").select("toolkit_id, grant_reason, granted_at, expires_at").eq("user_id", id),
    supabase.from("download_logs").select("id, downloaded_at, resource:resources(title)", { count: "exact" }).eq("user_id", id).order("downloaded_at", { ascending: false }).limit(20),
    supabase.from("toolkits").select("id, title").order("title"),
  ]);
  if (!user.data) notFound();
  const u = user.data;
  const now = new Date();
  const isActive = (g?: { expires_at: string | null }) => Boolean(g && (!g.expires_at || new Date(g.expires_at) > now));
  return (
    <>
      <AdminHeader title={u.full_name || u.email}>{u.email}. Joined {formatDate(u.created_at)}. {u.role === "admin" ? "Admin" : "User"}, {u.account_status}.</AdminHeader>
      {u.id === profile.id ? <p className="text-sm text-muted-foreground">This is your own account. Another admin has to change its role or status.</p> : <AccountControls id={u.id} role={u.role} status={u.account_status} />}
      <div className="mt-8">
        <Stats items={[
          { label: "Unlocked toolkits", value: (grants.data ?? []).filter(isActive).length },
          { label: "Completed milestones", value: (progress.data ?? []).filter((p) => p.milestone_completed).length },
          { label: "Downloads", value: downloads.count ?? 0 },
        ]} />
      </div>
      <section className="mt-10">
        <h2 className="mb-3 text-lg">Toolkit access</h2>
        <Table>
          <TableHeader><TableRow><TableHead>Toolkit</TableHead><TableHead>Access</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
          <TableBody>
            {(toolkits.data ?? []).map((t) => {
              const grant = grants.data?.find((g) => g.toolkit_id === t.id);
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
        {!progress.data?.length ? <p className="text-sm text-muted-foreground">No videos started.</p> : (
          <Table>
            <TableHeader><TableRow><TableHead>Video</TableHead><TableHead>Watched</TableHead><TableHead>Milestone</TableHead><TableHead>Last active</TableHead></TableRow></TableHeader>
            <TableBody>
              {progress.data.map((p) => (
                <TableRow key={p.video_id}>
                  <TableCell className="whitespace-normal">{(p.video as unknown as { title: string } | null)?.title}</TableCell>
                  <TableCell className="nums">{Math.round(Number(p.progress_percentage))}% ({formatClock(Number(p.valid_watched_seconds))})</TableCell>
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
        {!downloads.data?.length ? <p className="text-sm text-muted-foreground">No downloads.</p> : (
          <ul className="border-t text-sm">{downloads.data.map((d) => <li key={d.id} className="flex justify-between gap-4 border-b py-3"><span>{(d.resource as unknown as { title: string } | null)?.title}</span><span className="nums text-muted-foreground">{formatDate(d.downloaded_at)}</span></li>)}</ul>
        )}
      </section>
    </>
  );
}
