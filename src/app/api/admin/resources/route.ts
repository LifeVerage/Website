import { NextResponse } from "next/server";
import { createItem } from "@/lib/admin-data";
import { verifyUpload } from "@/lib/admin-files";
import { readJson, requireAdminApi, route } from "@/lib/api";
import { removeStored } from "@/lib/storage";
import { resourceSchema, uploadPathSchema } from "@/lib/validation";

export const POST = route(async (request) => {
  const admin = await requireAdminApi(request);
  const { upload_path, preview_points, ...input } = await readJson(request, resourceSchema.extend({ upload_path: uploadPathSchema }));
  const file = await verifyUpload(upload_path);
  try {
    const row = await createItem(admin.id, "resources", { ...input, preview_points: JSON.stringify(preview_points), ...file });
    return NextResponse.json({ resource: { id: row.id } }, { status: 201 });
  } catch (error) {
    await removeStored([file.file_path]);
    throw error;
  }
});
