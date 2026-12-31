// Toolkit files live on the server's disk, in a private folder that no web address points to.
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, open, readFile, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { ApiError } from "./api-error";
import { FILE_TYPES, type FileType, MAX_FILE_BYTES } from "./constants";

/**
 * Hostinger replaces `hbuilds` and `public_html` on every deployment, so uploads go next to them.
 * STORAGE_DIR overrides the choice.
 */
export function storageRoot(env: { STORAGE_DIR?: string; NODE_ENV?: string } = process.env, cwd = process.cwd()) {
  const chosen = env.STORAGE_DIR?.trim();
  const hostinger = cwd.match(/^(\/home\/[^/]+\/domains\/[^/]+)\//)?.[1];
  const root = chosen || (hostinger ? `${hostinger}/lifeverage-files` : env.NODE_ENV === "production" ? "" : path.join(cwd, ".storage"));
  if (!root) throw new Error("STORAGE_DIR is not set. See docs/DEPLOYMENT.md.");
  if (!path.isAbsolute(root)) throw new Error("STORAGE_DIR must be a full path that starts with /.");
  if (/(^|\/)(public_html|hbuilds)(\/|$)/.test(path.normalize(root))) throw new Error("STORAGE_DIR must be outside public_html and hbuilds: those are public or erased on every deployment.");
  return path.normalize(root);
}

/** Only two shapes of path exist, so a stored value can never point anywhere else on the disk. */
function locate(filePath: string) {
  const upload = filePath.match(/^uploads\/([0-9a-f-]{36}\.[a-z]{3,4})$/);
  if (upload) return path.join(storageRoot(), "uploads", upload[1]);
  const sample = filePath.match(/^seed\/([a-z0-9-]+\.[a-z]{3,4})$/); // sample files travel with the code
  if (sample) return path.join(process.cwd(), "seed-files", sample[1]);
  throw new Error("Unknown file path.");
}

export async function saveUpload(body: ReadableStream<Uint8Array> | null, type: FileType) {
  if (!body || !FILE_TYPES.includes(type)) throw new ApiError(400, "bad_file", "Choose a file.");
  const filePath = `uploads/${randomUUID()}.${type}`;
  const target = locate(filePath);
  const partial = `${target}.part`;
  await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  const handle = await open(partial, "wx", 0o600);
  try {
    let size = 0;
    for await (const chunk of Readable.fromWeb(body as Parameters<typeof Readable.fromWeb>[0])) {
      size += chunk.length;
      if (size > MAX_FILE_BYTES) throw new ApiError(413, "too_large", "The file is larger than 25 MB.");
      await handle.write(chunk);
    }
    if (!size) throw new ApiError(400, "bad_file", "The file is empty.");
    await handle.close();
    await rename(partial, target);
    return filePath;
  } catch (error) {
    await handle.close().catch(() => {});
    await rm(partial, { force: true });
    throw error;
  }
}

/** Null when the file does not exist. */
export const readStored = (filePath: string): Promise<Uint8Array | null> =>
  readFile(locate(filePath)).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });

export const storedSize = (filePath: string) => stat(locate(filePath)).then((s) => (s.isFile() ? s.size : null), () => null);

export const streamStored = (filePath: string) => Readable.toWeb(createReadStream(locate(filePath))) as ReadableStream<Uint8Array>;

/** Best effort: a leftover private file is harmless, so it must not fail the request. Sample files are never removed. */
export async function removeStored(paths: string[]) {
  for (const filePath of paths) {
    if (!filePath.startsWith("uploads/")) continue;
    await rm(locate(filePath), { force: true }).catch((error) => console.error("[storage] could not remove", filePath, error));
  }
}

// ---------------------------------------------------------------- signed links

const LINK_SECONDS = 60;

function sign(resourceId: string, userId: string, expires: number, secret: string) {
  return createHmac("sha256", secret).update(`download:${resourceId}:${userId}:${expires}`).digest("base64url");
}

/** A link that works for one minute, for one file and for one signed-in person. */
export function createDownloadLink(resourceId: string, userId: string, secret: string, now = Date.now()) {
  const expires = Math.floor(now / 1000) + LINK_SECONDS;
  return `/api/files/${resourceId}?${new URLSearchParams({ expires: String(expires), token: sign(resourceId, userId, expires, secret) })}`;
}

export function isDownloadLinkValid(link: { resourceId: string; userId: string; expires: string | null; token: string | null }, secret: string, now = Date.now()) {
  if (!link.token || !/^\d{1,12}$/.test(link.expires ?? "")) return false;
  const given = Buffer.from(link.token);
  const expected = Buffer.from(sign(link.resourceId, link.userId, Number(link.expires), secret));
  return given.length === expected.length && timingSafeEqual(given, expected) && Number(link.expires) * 1000 >= now;
}
