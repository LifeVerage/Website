import type { Metadata } from "next";
import Link from "next/link";
import { LearningRow } from "@/components/dashboard/parts";
import { Empty } from "@/components/site/page";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/auth";
import { getDashboard } from "@/lib/dashboard";
import type { Quiz } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Learning" };

export default async function LearningPage() {
  const profile = await requireProfile("/dashboard/learning");
  const { learning, attempts } = await getDashboard(profile.id);
  const supabase = await createClient();
  const quizzes = await Promise.all(learning.map((l) => supabase.rpc("get_toolkit_quiz", { p_toolkit: l.toolkit.id })));
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">My Learning</h1>
      <div className="mt-7">
        {learning.length ? (
          <ul className="border-t">
            {learning.map((l, i) => {
              const quiz = quizzes[i].data as Quiz | null;
              const best = Math.max(-1, ...attempts.filter((a) => a.quiz_id === quiz?.id).map((a) => a.score));
              const status = !quiz ? undefined : quiz.passed ? `Quiz passed (${best}%)` : best >= 0 ? `Quiz not passed yet (best ${best}%)` : "Quiz not taken";
              return <LearningRow key={l.progress.video_id} {...l} quizStatus={status} />;
            })}
          </ul>
        ) : (
          <Empty title="No videos started yet" action={<Button asChild><Link href="/toolkits">Explore toolkits</Link></Button>}>Watch a video on its toolkit page and your place is saved here.</Empty>
        )}
      </div>
    </>
  );
}
