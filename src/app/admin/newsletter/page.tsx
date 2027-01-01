import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Newsletter Subscribers" };

type Row = { id: string; email: string; country: string; status: string; created_at: string };

export default async function AdminNewsletterPage() {
  await requireAdmin();
  const rows = await db.rows<Row>("select id, email, country, status, created_at from newsletter_subscribers order by created_at desc limit 200");
  return (
    <div>
      <h1 className="text-3xl">Newsletter Subscribers</h1>
      <p className="mt-1 text-sm text-muted-foreground">{rows.length} total subscribers with explicit email consent.</p>
      {rows.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No newsletter subscribers yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Subscribed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.email}</TableCell>
                  <TableCell><Badge variant="secondary">{r.country === "CA" ? "Canada (CAD)" : "USA (USD)"}</Badge></TableCell>
                  <TableCell><Badge variant={r.status === "active" ? "default" : "secondary"}>{r.status}</Badge></TableCell>
                  <TableCell className="nums text-muted-foreground">{formatDate(r.created_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
