import { NextResponse } from "next/server";
import { ApiError, assertSameOrigin, rateLimit, readJson, requireUser, route } from "@/lib/api";
import { submitQuiz } from "@/lib/learning";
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
  const result = await submitQuiz(profile.id, input.quiz_id, input.answers);
  const problem = PROBLEMS[result.status];
  if (problem) throw new ApiError(problem[0], result.status, problem[1]);
  return NextResponse.json(result);
});
