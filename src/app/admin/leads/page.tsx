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

type LeadStats = {
  total_leads: number;
  today_leads: number;
  verified_subscribers: number;
  today_downloads: number;
  total_downloads: number;
};

export default async function AdminLeadsPage() {
  await requireAdmin();
  const [stats, leads] = await Promise.all([
    db.one<LeadStats>(
      `select
         count(*) as total_leads,
         sum(case when created_at >= current_date() then 1 else 0 end) as today_leads,
         sum(case when youtube_subscribed = 1 then 1 else 0 end) as verified_subscribers,
         sum(case when last_download_at >= current_date() then 1 else 0 end) as today_downloads,
         sum(case when last_download_at is not null then 1 else 0 end) as total_downloads
       from toolkit_leads`,
    ),
    db.rows<LeadAdminRow>(
      `select l.id, l.full_name, l.email, l.phone, l.youtube_subscribed, l.youtube_verified_at, l.last_download_at, l.created_at, t.title as toolkit_title
       from toolkit_leads l
       left join toolkits t on t.id = l.toolkit_id
       order by l.created_at desc
       limit 200`,
    ),
  ]);

  const cards = [
    { label: "Today's Details Submitted", value: Number(stats?.today_leads ?? 0) },
    { label: "Today's Downloads", value: Number(stats?.today_downloads ?? 0) },
    { label: "Verified YT Subscribers", value: Number(stats?.verified_subscribers ?? 0) },
    { label: "Total Leads (All Time)", value: Number(stats?.total_leads ?? 0) },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl">Leads &amp; Downloads</h1>
          <p className="mt-1 text-sm text-muted-foreground">Live count of everyone who submitted their details, verified YouTube, and downloaded toolkits.</p>
        </div>
        <Button asChild variant="outline">
          <a href="/api/admin/leads/export">
            <Download className="size-4" /> Export CSV
          </a>
        </Button>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border bg-card p-4 shadow-card">
            <dt className="text-xs font-medium text-muted-foreground">{c.label}</dt>
            <dd className="nums mt-1.5 font-display text-3xl font-bold">{c.value}</dd>
          </div>
        ))}
      </dl>

      {leads.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No leads yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Toolkit</TableHead>
                <TableHead>YouTube</TableHead>
                <TableHead>Downloaded</TableHead>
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
                  <TableCell className="nums text-muted-foreground">
                    {lead.last_download_at ? formatDate(lead.last_download_at) : "Not yet"}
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
