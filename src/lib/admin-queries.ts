import "server-only";
import { type Metrics, readMetrics } from "./admin-data";
import { requireAdmin } from "./auth";
import { db } from "./db";
import type { AuditRow } from "@/components/admin/audit-list";

export type { Metrics };

/** Every admin page checks the role itself: a layout alone does not protect nested pages. */
export async function adminPage(path: string) {
  return { profile: await requireAdmin(path), db };
}

export async function getMetrics(path: string): Promise<Metrics> {
  return readMetrics((await requireAdmin(path)).id);
}

export async function getAuditRows(path: string, limit: number, offset = 0): Promise<AuditRow[]> {
  await requireAdmin(path);
  type Joined = Omit<AuditRow, "details" | "actor"> & { details: string; actor_name: string | null; actor_email: string | null };
  const rows = await db.rows<Joined>(
    `select a.id, a.action, a.entity, a.details, a.created_at, p.full_name as actor_name, p.email as actor_email
     from audit_logs a left join profiles p on p.id = a.actor_id order by a.id desc limit ? offset ?`,
    [limit, offset],
  );
  return rows.map(({ actor_name, actor_email, details, ...row }) => ({ ...row, details: JSON.parse(details), actor: actor_email ? { full_name: actor_name, email: actor_email } : null }));
}
