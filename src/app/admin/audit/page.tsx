import type { Metadata } from "next";
import { AuditList } from "@/components/admin/audit-list";
import { AdminHeader } from "@/components/admin/parts";
import { Pager } from "@/components/admin/pager";
import { adminPage, getAuditRows } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Audit log" };
const SIZE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { db } = await adminPage("/admin/audit");
  const page = Math.min(100_000, Math.max(1, Math.floor(Number((await searchParams).page)) || 1));
  const [rows, total] = await Promise.all([getAuditRows("/admin/audit", SIZE, (page - 1) * SIZE), db.one<{ n: number }>("select count(*) as n from audit_logs")]);
  return (
    <>
      <AdminHeader title="Audit log">Every change made by an admin. Entries are saved together with the change itself and cannot be edited here.</AdminHeader>
      <AuditList rows={rows} />
      <Pager page={page} pages={Math.ceil(total!.n / SIZE)} href={(p) => `/admin/audit?page=${p}`} />
    </>
  );
}
