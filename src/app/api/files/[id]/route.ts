import { ApiError, type IdContext, readId, route } from "@/lib/api";
import { getProfile } from "@/lib/auth";
import { serverEnv } from "@/lib/env.server";
import { authorizeLeadDownload, readLead } from "@/lib/leads";
import { authorizeDownload, type DownloadDecision } from "@/lib/learning";
import { isDownloadLinkValid, storedSize, streamStored } from "@/lib/storage";

/** Sends the file. Needs a fresh signed link, and the same signed-in person or verified lead that it was made for. */
export const GET = route<IdContext>(async (request, context) => {
  const id = await readId(context);
  const params = new URL(request.url).searchParams;
  const expires = params.get("expires");
  const token = params.get("token");

  const profile = await getProfile();
  const lead = await readLead();
  if (!profile && !lead) throw new ApiError(401, "unauthenticated", "Please sign in first.");
  if (profile && profile.account_status !== "active") throw new ApiError(403, "suspended", "This account is suspended.");

  let file: DownloadDecision | null = null;
  if (profile && isDownloadLinkValid({ resourceId: id, userId: profile.id, expires, token }, serverEnv.appSecret!)) {
    file = await authorizeDownload(profile.id, id);
  } else if (lead && isDownloadLinkValid({ resourceId: id, userId: `lead:${lead.id}`, expires, token }, serverEnv.appSecret!)) {
    file = await authorizeLeadDownload(lead.id, id);
  } else {
    throw new ApiError(403, "link_expired", "This download link has expired. Go back to the toolkit and download the file again.");
  }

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
