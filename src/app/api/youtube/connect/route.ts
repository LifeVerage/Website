import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ApiError, assertSameOrigin, rateLimit, route } from "@/lib/api";
import { getProfile } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { isSubscriptionCheckConfigured } from "@/lib/env.server";
import { readLead } from "@/lib/leads";
import { safePath } from "@/lib/safe-path";
import { OAUTH_COOKIE, startAuthorization } from "@/lib/youtube/oauth";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  if (!isSubscriptionCheckConfigured) throw new ApiError(503, "not_configured", "The subscription check is not switched on.");
  const form = await request.formData();
  const returnTo = safePath(String(form.get("return_to") ?? ""), "/dashboard/settings");
  const mode = String(form.get("mode") ?? "");

  let kind: "user" | "lead";
  let subjectId: string;
  if (mode === "lead") {
    const lead = await readLead();
    if (!lead) throw new ApiError(401, "lead_required", "Please enter your name, email and phone number first.");
    kind = "lead";
    subjectId = lead.id;
  } else {
    const profile = await getProfile();
    if (profile && profile.account_status === "active") {
      kind = "user";
      subjectId = profile.id;
    } else {
      const lead = await readLead();
      if (!lead) throw new ApiError(401, "unauthenticated", "Please sign in or enter your details first.");
      kind = "lead";
      subjectId = lead.id;
    }
  }

  await rateLimit(`yt-connect:${kind}:${subjectId}`, 10, 600);
  const { url, state, verifier } = startAuthorization();
  (await cookies()).set(OAUTH_COOKIE, JSON.stringify({ state, verifier, returnTo, kind, id: subjectId }), {
    httpOnly: true,
    sameSite: "lax",
    secure: publicEnv.siteUrl.startsWith("https"),
    maxAge: 600,
    path: "/api/youtube",
  });
  return NextResponse.redirect(url, 303);
});
