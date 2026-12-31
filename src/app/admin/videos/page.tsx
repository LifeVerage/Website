import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { DeleteButton } from "@/components/admin/form";
import { AdminHeader, Status } from "@/components/admin/parts";
import { VideoDialog } from "@/components/admin/video-form";
import { Empty } from "@/components/site/page";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminPage } from "@/lib/admin-queries";
import { formatClock } from "@/lib/format";
import type { Video } from "@/lib/queries";

export const metadata: Metadata = { title: "Videos" };

export default async function VideosPage() {
  const { db } = await adminPage("/admin/videos");
  type Row = Video & { is_published: boolean; toolkit_id: string | null; toolkit_title: string | null };
  const data = await db.rows<Row>(`select v.id, v.youtube_video_id, v.title, v.description, v.thumbnail_url, v.duration_seconds, v.is_published, t.id as toolkit_id, t.title as toolkit_title
    from youtube_videos v left join toolkits t on t.video_id = v.id order by v.created_at desc, v.title`);
  const add = <VideoDialog><Button><Plus /> Add video</Button></VideoDialog>;
  return (
    <>
      <AdminHeader title="Videos" action={add}>Add the video here, then choose it in its toolkit.</AdminHeader>
      {data.length === 0 ? <Empty title="No videos yet">Add your first YouTube video to build a toolkit page around it.</Empty> : (
        <Table>
          <TableHeader><TableRow><TableHead>Video</TableHead><TableHead>Length</TableHead><TableHead>Toolkit</TableHead><TableHead>Status</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
          <TableBody>
            {data.map(({ toolkit_id, toolkit_title, ...v }) => {
              return (
                <TableRow key={v.id}>
                  <TableCell className="min-w-56 whitespace-normal"><a href={`https://www.youtube.com/watch?v=${v.youtube_video_id}`} target="_blank" rel="noopener noreferrer" className="font-medium hover:text-brass">{v.title}</a></TableCell>
                  <TableCell className="nums">{formatClock(v.duration_seconds)}</TableCell>
                  <TableCell>{toolkit_id ? <Link href={`/admin/toolkits/${toolkit_id}`} className="link">{toolkit_title}</Link> : <span className="text-muted-foreground">Not used</span>}</TableCell>
                  <TableCell><Status on={v.is_published} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <VideoDialog video={v}><Button variant="outline" size="sm" aria-label={`Edit ${v.title}`}>Edit</Button></VideoDialog>
                      <DeleteButton path={`/api/admin/videos/${v.id}`} what={v.title} warning="All saved watch progress for this video is deleted, and its toolkit is left without a video. Toolkits that people already unlocked stay unlocked." />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </>
  );
}
