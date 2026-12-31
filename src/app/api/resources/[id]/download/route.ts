import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, rateLimit, requireUser, route } from "@/lib/api";
import { createAdminClient, RESOURCE_BUCKET } from "@/lib/supabase/admin";

const SIGNED_URL_SECONDS = 60;

export const GET = route<{ params: Promise<{ id: string }> }>(async (request, { params }) => {
  const profile = await requireUser();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) throw new ApiError(404, "not_found", "This file does not exist.");
  await rateLimit(`download:${profile.id}`, 30, 60);

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("authorize_download", { p_user: profile.id, p_resource: id.data });
  if (error) throw error;
  const decision = (data as unknown as { allowed: boolean; reason: string; file_path: string; title: string; file_type: string }[])[0];
  if (!decision?.allowed) {
    if (decision?.reason === "locked") throw new ApiError(403, "locked", "Unlock this toolkit before downloading its files.");
    throw new ApiError(404, "not_found", "This file does not exist.");
  }

  const fileName = `${decision.title.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "download"}.${decision.file_type}`;
  const signed = await admin.storage.from(RESOURCE_BUCKET).createSignedUrl(decision.file_path, SIGNED_URL_SECONDS, { download: fileName });
  if (signed.error) {
    console.error("[download] missing file", id.data, signed.error);
    throw new ApiError(404, "file_missing", "This file is not available right now. Please try again later.");
  }
  const log = await admin.from("download_logs").insert({ user_id: profile.id, resource_id: id.data });
  if (log.error) console.error("[download] log failed", log.error);

  const headers = { "cache-control": "no-store" };
  return request.headers.get("accept")?.includes("application/json")
    ? NextResponse.json({ url: signed.data.signedUrl }, { headers })
    : NextResponse.redirect(signed.data.signedUrl, { headers });
});
