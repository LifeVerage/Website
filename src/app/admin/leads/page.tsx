import type { Metadata } from "next";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Leads" };

type LeadAdminRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  youtube_subscribed: number | boolean;
  youtube_verified_at: string | null;
  last_download_at: string | null;
  created_at: string;
  toolkit_title: string | null;
};

export default async function AdminLeadsPage() {
  await requireAdmin();
  const leads = await db.rows<LeadAdminRow>(
    `select l.id, l.full_name, l.email, l.phone, l.youtube_subscribed, l.youtube_verified_at, l.last_download_at, l.created_at, t.title as toolkit_title
     from toolkit_leads l
     left join toolkits t on t.id = l.toolkit_id
     order by l.created_at desc
     limit 200`,
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl">Leads</h1>
          <p className="mt-1 text-sm text-muted-foreground">Visitors who submitted their details to unlock a toolkit.</p>
        </div>
        <Button asChild variant="outline">
          <a href="/api/admin/leads/export">
            <Download className="size-4" /> Export CSV
          </a>
        </Button>
      </div>

      {leads.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No leads yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Toolkit</TableHead>
                <TableHead>YouTube</TableHead>
                <TableHead>Submitted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="font-medium">{lead.full_name}</TableCell>
                  <TableCell>{lead.email}</TableCell>
                  <TableCell className="nums">{lead.phone}</TableCell>
                  <TableCell>{lead.toolkit_title ?? "—"}</TableCell>
                  <TableCell>
                    {lead.youtube_subscribed ? (
                      <Badge variant="default">Subscribed</Badge>
                    ) : (
                      <Badge variant="secondary">Pending</Badge>
                    )}
                  </TableCell>
                  <TableCell className="nums text-muted-foreground">{formatDate(lead.created_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
