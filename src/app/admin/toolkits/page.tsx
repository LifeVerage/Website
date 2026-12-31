import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminHeader, Status } from "@/components/admin/parts";
import { Empty } from "@/components/site/page";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminPage } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Toolkits" };

export default async function ToolkitsAdminPage() {
  const { db } = await adminPage("/admin/toolkits");
  type Row = { id: string; title: string; slug: string; unlock_rule: string; is_published: boolean; video_title: string | null; files: number };
  const data = await db.rows<Row>("select t.id, t.title, t.slug, t.unlock_rule, t.is_published, v.title as video_title, (select count(*) from resources r where r.toolkit_id = t.id) as files from toolkits t left join youtube_videos v on v.id = t.video_id order by t.created_at desc, t.title");
  return (
    <>
      <AdminHeader title="Toolkits" action={<Button asChild><Link href="/admin/toolkits/new"><Plus /> New toolkit</Link></Button>} />
      {data.length === 0 ? <Empty title="No toolkits yet">Create one for each video you want to support with files.</Empty> : (
        <Table>
          <TableHeader><TableRow><TableHead>Toolkit</TableHead><TableHead>Video</TableHead><TableHead>Files</TableHead><TableHead>Unlocks by</TableHead><TableHead>Status</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
          <TableBody>
            {data.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="min-w-44 whitespace-normal"><Link href={`/admin/toolkits/${t.id}`} className="font-medium hover:text-brass">{t.title}</Link></TableCell>
                <TableCell className="max-w-56 truncate text-muted-foreground">{t.video_title ?? "None"}</TableCell>
                <TableCell className="nums">{t.files}</TableCell>
                <TableCell>{t.unlock_rule === "milestone" ? "50% milestone" : "Sign-in"}</TableCell>
                <TableCell><Status on={t.is_published} /></TableCell>
                <TableCell><div className="flex justify-end gap-1"><Button asChild variant="outline" size="sm"><Link href={`/admin/toolkits/${t.id}`} aria-label={`Edit ${t.title}`}>Edit</Link></Button><Button asChild variant="ghost" size="sm"><Link href={`/toolkit/${t.slug}`} aria-label={`View ${t.title}`}>View</Link></Button></div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
