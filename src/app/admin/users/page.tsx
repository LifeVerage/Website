import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, Status } from "@/components/admin/parts";
import { Pager } from "@/components/admin/pager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminPage } from "@/lib/admin-queries";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Users" };
const SIZE = 25;

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { db } = await adminPage("/admin/users");
  const params = await searchParams;
  const page = Math.min(100_000, Math.max(1, Math.floor(Number(params.page)) || 1));
  const q = (params.q ?? "").trim().slice(0, 80);
  const like = `%${q.replace(/[!%_]/g, "!$&")}%`;
  const where = q ? "where email like ? escape '!' or full_name like ? escape '!'" : "";
  const values = q ? [like, like] : [];
  const [users, total] = await Promise.all([
    db.rows<{ id: string; email: string; full_name: string | null; role: string; account_status: string; created_at: string }>(
      `select id, email, full_name, role, account_status, created_at from profiles ${where} order by created_at desc, id limit ? offset ?`,
      [...values, SIZE, (page - 1) * SIZE],
    ),
    db.one<{ n: number }>(`select count(*) as n from profiles ${where}`, values),
  ]);
  return (
    <>
      <AdminHeader title="Users" />
      <form className="mb-6 flex max-w-md gap-2" role="search">
        <Input name="q" type="search" defaultValue={q} placeholder="Name or email" aria-label="Search users by name or email" />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      {!users.length ? <p className="text-sm text-muted-foreground">{q ? `No users match “${q}”.` : "Nobody has signed in yet."}</p> : (
        <Table>
          <TableHeader><TableRow><TableHead>User</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Joined</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="whitespace-normal"><span className="font-medium">{u.full_name || "No name"}</span><span className="block text-xs break-all text-muted-foreground">{u.email}</span></TableCell>
                <TableCell>{u.role === "admin" ? "Admin" : "User"}</TableCell>
                <TableCell><Status on={u.account_status === "active"} yes="Active" no="Suspended" /></TableCell>
                <TableCell className="nums">{formatDate(u.created_at)}</TableCell>
                <TableCell className="text-right"><Button asChild variant="outline" size="sm"><Link href={`/admin/users/${u.id}`} aria-label={`Open ${u.full_name || u.email}`}>Open</Link></Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Pager page={page} pages={Math.ceil(total!.n / SIZE)} href={(p) => `/admin/users?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`} />
    </>
  );
}
