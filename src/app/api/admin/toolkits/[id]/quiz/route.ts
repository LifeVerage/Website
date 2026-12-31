import { NextResponse } from "next/server";
import { saveQuiz } from "@/lib/admin-data";
import { type IdContext, readId, readJson, requireAdminApi, route } from "@/lib/api";
import { quizSchema } from "@/lib/validation";

export const PUT = route<IdContext>(async (request, context) => {
  const admin = await requireAdminApi(request);
  const id = await saveQuiz(admin.id, await readId(context), await readJson(request, quizSchema));
  return NextResponse.json({ quiz: { id } });
});
