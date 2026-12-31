import { NextResponse } from "next/server";
import { ApiError, type IdContext, rateLimit, readId, requireUser, route } from "@/lib/api";
import { serverEnv } from "@/lib/env.server";
import { authorizeDownload, logDownload } from "@/lib/learning";
import { createDownloadLink, storedSize } from "@/lib/storage";

export const GET = route<IdContext>(async (request, context) => {
  const profile = await requireUser();
  const id = await readId(context);
  await rateLimit(`download:${profile.id}`, 30, 60);

  const decision = await authorizeDownload(profile.id, id);
  if (!decision.allowed) {
    if (decision.reason === "locked") throw new ApiError(403, "locked", "Unlock this toolkit before downloading its files.");
    throw new ApiError(404, "not_found", "This file does not exist.");
  }
  if ((await storedSize(decision.file_path)) === null) {
    console.error("[download] missing file", id);
    throw new ApiError(404, "file_missing", "This file is not available right now. Please try again later.");
  }
  await logDownload(profile.id, id).catch((error) => console.error("[download] log failed", error));

  const url = createDownloadLink(id, profile.id, serverEnv.appSecret!);
  const headers = { "cache-control": "no-store" };
  return request.headers.get("accept")?.includes("application/json")
    ? NextResponse.json({ url }, { headers })
    : new Response(null, { status: 307, headers: { ...headers, location: url } });
});
