import { NextResponse } from "next/server";
import { filePaths, removeFiles } from "@/lib/admin-files";
import { type IdContext, readId, readJson, requireAdminApi, route, throwDbError } from "@/lib/api";
import { toolkitSchema } from "@/lib/validation";

export const PATCH = route<IdContext>(async (request, context) => {
  const { supabase } = await requireAdminApi(request);
  const id = await readId(context);
  const input = await readJson(request, toolkitSchema);
  const { data, error } = await supabase.from("toolkits").update(input).eq("id", id).select().single();
  if (error) throwDbError(error);
  return NextResponse.json({ toolkit: data });
});

export const DELETE = route<IdContext>(async (request, context) => {
  const { supabase } = await requireAdminApi(request);
  const id = await readId(context);
  const paths = await filePaths({ toolkit: id });
  const { error } = await supabase.from("toolkits").delete().eq("id", id).select("id").single();
  if (error) throwDbError(error);
  await removeFiles(paths);
  return NextResponse.json({ ok: true });
});
