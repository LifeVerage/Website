import { NextResponse } from "next/server";
import { ApiError, requireAdminApi, route } from "@/lib/api";
import { FILE_TYPES, type FileType } from "@/lib/constants";
import { saveUpload } from "@/lib/storage";
import { uploadRequestSchema } from "@/lib/validation";

/** Receives the raw file. It becomes a resource only after the details are saved and its content is checked. */
export const POST = route(async (request) => {
  await requireAdminApi(request);
  const { file_name } = uploadRequestSchema.parse({
    file_name: new URL(request.url).searchParams.get("file_name") ?? "",
    file_size: Number(request.headers.get("content-length")),
  });
  const type = file_name.split(".").pop()?.toLowerCase() as FileType;
  if (!file_name.includes(".") || !FILE_TYPES.includes(type)) throw new ApiError(400, "bad_type", `Choose one of these file types: ${FILE_TYPES.join(", ")}.`);
  return NextResponse.json({ path: await saveUpload(request.body, type) });
});
