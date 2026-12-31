import { ApiError, type IdContext, readId, requireUser, route } from "@/lib/api";
import { serverEnv } from "@/lib/env.server";
import { authorizeDownload } from "@/lib/learning";
import { isDownloadLinkValid, storedSize, streamStored } from "@/lib/storage";

/** Sends the file. Needs a fresh signed link, and the same signed-in person that it was made for. */
export const GET = route<IdContext>(async (request, context) => {
  const profile = await requireUser();
  const id = await readId(context);
  const params = new URL(request.url).searchParams;
  if (!isDownloadLinkValid({ resourceId: id, userId: profile.id, expires: params.get("expires"), token: params.get("token") }, serverEnv.appSecret!)) {
    throw new ApiError(403, "link_expired", "This download link has expired. Go back to the toolkit and download the file again.");
  }
  const file = await authorizeDownload(profile.id, id); // access may have been revoked a moment ago
  const size = file.allowed ? await storedSize(file.file_path) : null;
  if (!file.allowed || size === null) throw new ApiError(404, "not_found", "This file does not exist.");

  const name = `${file.title.replace(/[^\p{L}\p{M}\p{N} ._-]/gu, "").trim() || "download"}.${file.file_type}`;
  return new Response(streamStored(file.file_path), {
    headers: {
      "content-type": "application/octet-stream", // always saved, never opened as a page of this site
      "content-length": String(size),
      "content-disposition": `attachment; filename="${name.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "cache-control": "private, no-store",
    },
  });
});
