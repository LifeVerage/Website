import { NextResponse } from "next/server";
import { ApiError, type IdContext, rateLimit, readId, route } from "@/lib/api";
import { getProfile } from "@/lib/auth";
import { serverEnv } from "@/lib/env.server";
import { authorizeLeadDownload, logLeadDownload, readLead } from "@/lib/leads";
import { authorizeDownload, logDownload } from "@/lib/learning";
import { createDownloadLink, storedSize } from "@/lib/storage";

export const GET = route<IdContext>(async (request, context) => {
  const id = await readId(context);
  const profile = await getProfile();
  const lead = await readLead();

  if (!profile && !lead) throw new ApiError(401, "unauthenticated", "Please enter your details or sign in first.");
  if (profile && profile.account_status !== "active") throw new ApiError(403, "suspended", "This account is suspended.");

  let subjectId: string | null = null;
  let filePath: string | null = null;
  let downloadedToolkitId: string | undefined;
  let isLeadDownload = false;

  if (profile) {
    await rateLimit(`download:${profile.id}`, 30, 60);
    const decision = await authorizeDownload(profile.id, id);
    if (decision.allowed) {
      subjectId = profile.id;
      filePath = decision.file_path;
      downloadedToolkitId = decision.toolkit_id;
    } else if (!lead) {
      if (decision.reason === "limit_reached") {
        throw new ApiError(403, "limit_reached", "You have already downloaded your one free toolkit. Each member can download one free toolkit.");
      }
      if (decision.reason === "locked") throw new ApiError(403, "locked", "Unlock this toolkit before downloading its files.");
      throw new ApiError(404, "not_found", "This file does not exist.");
    }
  }

  if (!subjectId && lead) {
    await rateLimit(`download:lead:${lead.id}`, 30, 60);
    const decision = await authorizeLeadDownload(lead.id, id);
    if (!decision.allowed) {
      if (decision.reason === "limit_reached") {
        throw new ApiError(403, "limit_reached", "You have already downloaded your one free toolkit. Each member can download one free toolkit.");
      }
      if (decision.reason === "locked") {
        throw new ApiError(403, "locked", "Subscribe to the LifeVerage YouTube channel and verify your subscription to unlock this download.");
      }
      throw new ApiError(404, "not_found", "This file does not exist.");
    }
    subjectId = `lead:${lead.id}`;
    filePath = decision.file_path;
    downloadedToolkitId = decision.toolkit_id;
    isLeadDownload = true;
  }

  if (!subjectId || !filePath) throw new ApiError(403, "locked", "Unlock this toolkit before downloading its files.");
  if ((await storedSize(filePath)) === null) {
    console.error("[download] missing file", id);
    throw new ApiError(404, "file_missing", "This file is not available right now. Please try again later.");
  }

  if (isLeadDownload && lead) {
    await logLeadDownload(lead.id, downloadedToolkitId).catch((error) => console.error("[download] lead log failed", error));
  } else if (profile) {
    await logDownload(profile.id, id).catch((error) => console.error("[download] log failed", error));
  }

  const url = createDownloadLink(id, subjectId, serverEnv.appSecret!);
  const headers = { "cache-control": "no-store" };
  return request.headers.get("accept")?.includes("application/json")
    ? NextResponse.json({ url }, { headers })
    : new Response(null, { status: 307, headers: { ...headers, location: url } });
});
