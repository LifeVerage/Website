import "server-only";
import { ApiError } from "./api";
import { MAX_FILE_BYTES } from "./constants";
import { matchesFileType } from "./file-signature";
import { createAdminClient, RESOURCE_BUCKET } from "./supabase/admin";
import { uploadPathSchema } from "./validation";

/** Confirms that a direct upload really arrived and is what its extension says. Removes it otherwise. */
export async function verifyUpload(rawPath: string) {
  const path = uploadPathSchema.parse(rawPath);
  const type = path.split(".").pop()!;
  const admin = createAdminClient();
  const used = await admin.from("resources").select("id").eq("file_path", path).maybeSingle();
  if (used.data) throw new ApiError(409, "duplicate", "This upload is already in use.");
  const { data, error } = await admin.storage.from(RESOURCE_BUCKET).download(path);
  if (error || !data) throw new ApiError(400, "missing_upload", "The file did not finish uploading. Please try again.");
  const bytes = new Uint8Array(await data.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_FILE_BYTES || !matchesFileType(bytes, type)) {
    await removeFiles([path]);
    throw new ApiError(400, "bad_file", bytes.length > MAX_FILE_BYTES ? "The file is larger than 25 MB." : `This file is not a valid .${type} file.`);
  }
  return { file_path: path, file_type: type, file_size: bytes.length };
}

export async function filePaths(filter: { resource: string } | { toolkit: string }) {
  const query = createAdminClient().from("resources").select("file_path");
  const { data, error } = await ("resource" in filter ? query.eq("id", filter.resource) : query.eq("toolkit_id", filter.toolkit));
  if (error) throw error;
  return data.map((row) => row.file_path);
}

/** Best effort: a leftover private file is harmless, so it must not fail the request. */
export async function removeFiles(paths: string[]) {
  if (!paths.length) return;
  const { error } = await createAdminClient().storage.from(RESOURCE_BUCKET).remove(paths);
  if (error) console.error("[storage] could not remove", paths, error.message);
}
