import { NextResponse } from "next/server";
import { filePaths, removeFiles, verifyUpload } from "@/lib/admin-files";
import { type IdContext, readId, readJson, requireAdminApi, route, throwDbError } from "@/lib/api";
import { resourceSchema, uploadPathSchema } from "@/lib/validation";

/** Edits the details; with upload_path it also replaces the file. */
export const PATCH = route<IdContext>(async (request, context) => {
  const { supabase } = await requireAdminApi(request);
  const id = await readId(context);
  const { upload_path, ...input } = await readJson(request, resourceSchema.extend({ upload_path: uploadPathSchema.optional() }));
  const file = upload_path ? await verifyUpload(upload_path) : null;
  const old = file ? await filePaths({ resource: id }) : [];
  const { data, error } = await supabase.from("resources").update({ ...input, ...file }).eq("id", id).select("id").single();
  if (error) {
    if (file) await removeFiles([file.file_path]);
    throwDbError(error);
  }
  await removeFiles(old);
  return NextResponse.json({ resource: data });
});

export const DELETE = route<IdContext>(async (request, context) => {
  const { supabase } = await requireAdminApi(request);
  const id = await readId(context);
  const paths = await filePaths({ resource: id });
  const { error } = await supabase.from("resources").delete().eq("id", id).select("id").single();
  if (error) throwDbError(error);
  await removeFiles(paths);
  return NextResponse.json({ ok: true });
});
