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
import { adminPage } from "@/lib/admin-queries";
import { RESOURCE_COLUMNS, type Toolkit, toResource } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit toolkit" };

export default async function EditToolkitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await adminPage(`/admin/toolkits/${id}`);
  const isNew = id === "new";
  if (!isNew && !z.uuid().safeParse(id).success) notFound();

  const [videos, links] = await Promise.all([
    db.rows<{ id: string; title: string }>("select id, title from youtube_videos order by created_at desc, title"),
    db.rows<{ id: string; title: string; video_id: string | null }>("select id, title, video_id from toolkits order by title"),
  ]);
  const used = new Set(links.filter((t) => t.id !== id).map((t) => t.video_id));
  const free = videos.filter((v) => !used.has(v.id));
  if (isNew) return (<><AdminHeader title="New toolkit" /><ToolkitForm videos={free} /></>);

  const [t, resources, quiz] = await Promise.all([
    db.one<Omit<Toolkit, "video" | "resources"> & { video_id: string | null }>("select id, title, slug, description, video_id, unlock_rule, is_published, created_at, updated_at from toolkits where id = ?", [id]),
    db.rows<Parameters<typeof toResource>[0]>(`select ${RESOURCE_COLUMNS} from resources where toolkit_id = ? order by created_at, id`, [id]),
    db.one<Omit<QuizDraft, "questions"> & { questions: string }>("select is_active, passing_score, questions from learning_quizzes where toolkit_id = ?", [id]),
  ]);
  if (!t) notFound();
  return (
    <>
      <AdminHeader title={t.title} action={<div className="flex gap-1"><Button asChild variant="outline" size="sm"><Link href={`/toolkit/${t.slug}`}>View page</Link></Button><DeleteButton path={`/api/admin/toolkits/${t.id}`} what={t.title} warning="Its page, files, quiz and everyone's access are deleted." onDeleted="/admin/toolkits" /></div>} />
      <ToolkitForm key={t.updated_at} toolkit={t} videos={free} />
      <section className="mt-14 border-t pt-8"><ResourceTable heading="Files" resources={resources.map(toResource)} toolkits={links} toolkitId={t.id} /></section>
      <section className="mt-14 border-t pt-8">
        <h2 className="text-xl">Quiz (optional)</h2>
        <p className="mt-1.5 mb-6 max-w-2xl text-sm text-muted-foreground">{t.unlock_rule === "milestone" ? "When the quiz is on, learners must pass it after the 50% milestone to unlock the files." : "This toolkit unlocks by sign-in, so the quiz is not shown."}</p>
        <QuizEditor toolkitId={t.id} initial={quiz && { ...quiz, questions: JSON.parse(quiz.questions) }} />
      </section>
    </>
  );
}
