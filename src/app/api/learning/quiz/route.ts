import { NextResponse } from "next/server";
import { ApiError, assertSameOrigin, rateLimit, readJson, requireUser, route } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";
import { quizSubmitSchema } from "@/lib/validation";

const PROBLEMS: Record<string, [number, string]> = {
  milestone_required: [403, "Watch half of the video before taking the quiz."],
  too_many_attempts: [429, "You have used five attempts in the last hour. Please try again later."],
  invalid_answers: [400, "Answer every question. If the quiz has changed, reload the page."],
};

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const profile = await requireUser();
  const input = await readJson(request, quizSubmitSchema);
  await rateLimit(`quiz:${profile.id}`, 20, 60);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_quiz", { p_quiz: input.quiz_id, p_answers: input.answers });
  if (error?.code === "P0002") throw new ApiError(404, "not_found", "This quiz is no longer available.");
  if (error) throw error;
  const result = data as { status: string };
  const problem = PROBLEMS[result.status];
  if (problem) throw new ApiError(problem[0], result.status, problem[1]);
  return NextResponse.json(result);
});
