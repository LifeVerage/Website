import type { Metadata } from "next";
import { AuditList, type AuditRow } from "@/components/admin/audit-list";
import { AdminHeader } from "@/components/admin/parts";
import { Pager } from "@/components/admin/pager";
import { adminClient } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Audit log" };
const SIZE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { supabase } = await adminClient("/admin/audit");
  const page = Math.max(1, Math.floor(Number((await searchParams).page)) || 1);
  const { data, count, error } = await supabase
    .from("audit_logs")
    .select("id, action, entity, details, created_at, actor:profiles(full_name, email)", { count: "exact" })
    .order("id", { ascending: false })
    .range((page - 1) * SIZE, page * SIZE - 1);
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  return (
    <>
      <AdminHeader title="Audit log">Every change made by an admin. The database writes this list and nobody can edit it here.</AdminHeader>
      <AuditList rows={(data ?? []) as unknown as AuditRow[]} />
      <Pager page={page} pages={Math.ceil((count ?? 0) / SIZE)} href={(p) => `/admin/audit?page=${p}`} />
    </>
  );
}
