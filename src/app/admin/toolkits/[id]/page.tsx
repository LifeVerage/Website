import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DeleteButton } from "@/components/admin/form";
import { AdminHeader } from "@/components/admin/parts";
import { QuizEditor, type QuizDraft } from "@/components/admin/quiz-editor";
import { ResourceTable } from "@/components/admin/resource-table";
import { ToolkitForm } from "@/components/admin/toolkit-form";
import { Button } from "@/components/ui/button";
import { adminClient } from "@/lib/admin-queries";
import type { Resource } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit toolkit" };

export default async function EditToolkitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await adminClient(`/admin/toolkits/${id}`);
  const isNew = id === "new";
  if (!isNew && !z.uuid().safeParse(id).success) notFound();

  const [videos, links] = await Promise.all([
    supabase.from("youtube_videos").select("id, title").order("created_at", { ascending: false }),
    supabase.from("toolkits").select("id, title, video_id").order("title"),
  ]);
  const used = new Set(links.data?.filter((t) => t.id !== id).map((t) => t.video_id));
  const free = (videos.data ?? []).filter((v) => !used.has(v.id));
  if (isNew) return (<><AdminHeader title="New toolkit" /><ToolkitForm videos={free} /></>);

  const [toolkit, resources, quiz] = await Promise.all([
    supabase.from("toolkits").select("*").eq("id", id).maybeSingle(),
    supabase.from("resources").select("id, toolkit_id, title, description, preview_points, thumbnail_url, file_type, file_size, category, created_at, updated_at").eq("toolkit_id", id).order("created_at"),
    supabase.from("learning_quizzes").select("is_active, passing_score, questions").eq("toolkit_id", id).maybeSingle(),
  ]);
  if (!toolkit.data) notFound();
  const t = toolkit.data;
  return (
    <>
      <AdminHeader title={t.title} action={<div className="flex gap-1"><Button asChild variant="outline" size="sm"><Link href={`/toolkit/${t.slug}`}>View page</Link></Button><DeleteButton path={`/api/admin/toolkits/${t.id}`} what={t.title} warning="Its page, files, quiz and everyone's access are deleted." onDeleted="/admin/toolkits" /></div>} />
      <ToolkitForm key={t.updated_at} toolkit={t} videos={free} />
      <section className="mt-14 border-t pt-8"><ResourceTable heading="Files" resources={(resources.data ?? []) as Resource[]} toolkits={links.data ?? []} toolkitId={t.id} /></section>
      <section className="mt-14 border-t pt-8">
        <h2 className="text-xl">Quiz (optional)</h2>
        <p className="mt-1.5 mb-6 max-w-2xl text-sm text-muted-foreground">{t.unlock_rule === "milestone" ? "When the quiz is on, learners must pass it after the 50% milestone to unlock the files." : "This toolkit unlocks by sign-in, so the quiz is not shown."}</p>
        <QuizEditor toolkitId={t.id} initial={quiz.data as unknown as QuizDraft | null} />
      </section>
    </>
  );
}
