import { NextResponse } from "next/server";
import { type IdContext, readId, readJson, requireAdminApi, route, throwDbError } from "@/lib/api";
import { quizSchema } from "@/lib/validation";

export const PUT = route<IdContext>(async (request, context) => {
  const { supabase } = await requireAdminApi(request);
  const toolkit_id = await readId(context);
  const input = await readJson(request, quizSchema);
  const { data, error } = await supabase.from("learning_quizzes").upsert({ toolkit_id, ...input }, { onConflict: "toolkit_id" }).select("id").single();
  if (error) throwDbError(error);
  return NextResponse.json({ quiz: data });
});
