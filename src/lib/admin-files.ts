import "server-only";
import { ApiError } from "./api";
import { MAX_FILE_BYTES } from "./constants";
import { db } from "./db";
import { matchesFileType } from "./file-signature";
import { readStored, removeStored, storedSize } from "./storage";
import { uploadPathSchema } from "./validation";

/** Confirms that an upload really arrived and is what its extension says. Removes it otherwise. */
export async function verifyUpload(rawPath: string) {
  const path = uploadPathSchema.parse(rawPath);
  const type = path.split(".").pop()!;
  if (await db.one("select id from resources where file_path = ?", [path])) throw new ApiError(409, "duplicate", "This upload is already in use.");
  const size = await storedSize(path);
  const bytes = size !== null && size <= MAX_FILE_BYTES ? await readStored(path) : null;
  if (!bytes) throw new ApiError(400, "missing_upload", "The file did not finish uploading. Please try again.");
  if (bytes.length === 0 || !matchesFileType(bytes, type)) {
    await removeStored([path]);
    throw new ApiError(400, "bad_file", `This file is not a valid .${type} file.`);
  }
  return { file_path: path, file_type: type, file_size: bytes.length };
}
