import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminHeader, Status } from "@/components/admin/parts";
import { Empty } from "@/components/site/page";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminClient } from "@/lib/admin-queries";

export const metadata: Metadata = { title: "Toolkits" };

export default async function ToolkitsAdminPage() {
  const { supabase } = await adminClient("/admin/toolkits");
  const { data, error } = await supabase.from("toolkits").select("id, title, slug, unlock_rule, is_published, video:youtube_videos(title), resources(id)").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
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
                <TableCell className="max-w-56 truncate text-muted-foreground">{(t.video as unknown as { title: string } | null)?.title ?? "None"}</TableCell>
                <TableCell className="nums">{t.resources.length}</TableCell>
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
