import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ApiError, assertSameOrigin, rateLimit, requireUser, route } from "@/lib/api";
import { publicEnv } from "@/lib/env";
import { isSubscriptionCheckConfigured } from "@/lib/env.server";
import { safePath } from "@/lib/safe-path";
import { OAUTH_COOKIE, startAuthorization } from "@/lib/youtube/oauth";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const profile = await requireUser();
  if (!isSubscriptionCheckConfigured) throw new ApiError(503, "not_configured", "The subscription check is not switched on.");
  await rateLimit(`yt-connect:${profile.id}`, 10, 600);
  const returnTo = safePath(String((await request.formData()).get("return_to") ?? ""), "/dashboard/settings");
  const { url, state, verifier } = startAuthorization();
  (await cookies()).set(OAUTH_COOKIE, JSON.stringify({ state, verifier, returnTo, user: profile.id }), {
    httpOnly: true,
    sameSite: "lax",
    secure: publicEnv.siteUrl.startsWith("https"),
    maxAge: 600,
    path: "/api/youtube",
  });
  return NextResponse.redirect(url, 303);
});
