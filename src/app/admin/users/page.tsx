import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, Status } from "@/components/admin/parts";
import { Pager } from "@/components/admin/pager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminClient } from "@/lib/admin-queries";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Users" };
const SIZE = 25;

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { supabase } = await adminClient("/admin/users");
  const params = await searchParams;
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  // Only plain name/email characters reach the filter, so its syntax cannot be altered.
  const q = (params.q ?? "").replace(/[^\p{L}\p{N}@.+\- ]/gu, "").trim().slice(0, 80);
  let query = supabase.from("profiles").select("id, email, full_name, role, account_status, created_at", { count: "exact" });
  if (q) query = query.or(`email.ilike."%${q}%",full_name.ilike."%${q}%"`);
  const { data, count, error } = await query.order("created_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1);
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  return (
    <>
      <AdminHeader title="Users" />
      <form className="mb-6 flex max-w-md gap-2" role="search">
        <Input name="q" type="search" defaultValue={q} placeholder="Name or email" aria-label="Search users by name or email" />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      {!data?.length ? <p className="text-sm text-muted-foreground">{q ? `No users match “${q}”.` : "Nobody has signed in yet."}</p> : (
        <Table>
          <TableHeader><TableRow><TableHead>User</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Joined</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
          <TableBody>
            {data.map((u) => (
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
      <Pager page={page} pages={Math.ceil((count ?? 0) / SIZE)} href={(p) => `/admin/users?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`} />
    </>
  );
}
