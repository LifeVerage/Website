import { NextResponse } from "next/server";
import { deleteItem, updateItem } from "@/lib/admin-data";
import { verifyUpload } from "@/lib/admin-files";
import { type IdContext, readId, readJson, requireAdminApi, route } from "@/lib/api";
import { removeStored } from "@/lib/storage";
import { resourceSchema, uploadPathSchema } from "@/lib/validation";

/** Edits the details; with upload_path it also replaces the file. */
export const PATCH = route<IdContext>(async (request, context) => {
  const admin = await requireAdminApi(request);
  const id = await readId(context);
  const { upload_path, preview_points, ...input } = await readJson(request, resourceSchema.extend({ upload_path: uploadPathSchema.optional() }));
  const file = upload_path ? await verifyUpload(upload_path) : null;
  try {
    const { before } = await updateItem(admin.id, "resources", id, { ...input, preview_points: JSON.stringify(preview_points), ...file });
    if (file) await removeStored([before.file_path as string]);
  } catch (error) {
    if (file) await removeStored([file.file_path]);
    throw error;
  }
  return NextResponse.json({ resource: { id } });
});

export const DELETE = route<IdContext>(async (request, context) => {
  const admin = await requireAdminApi(request);
  await removeStored(await deleteItem(admin.id, "resources", await readId(context)));
  return NextResponse.json({ ok: true });
});
