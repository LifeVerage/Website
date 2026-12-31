import { NextResponse } from "next/server";
import { assertSameOrigin, rateLimit, requireUser, route } from "@/lib/api";
import { decryptToken } from "@/lib/crypto";
import { isSubscriptionCheckConfigured, serverEnv } from "@/lib/env.server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAccessToken, revokeToken } from "@/lib/youtube/oauth";
import { checkSubscription } from "@/lib/youtube/subscriptions";

async function storedToken(userId: string) {
  const { data, error } = await createAdminClient().rpc("oauth_token_get", { p_user: userId, p_provider: "youtube" });
  if (error) throw error;
  if (!data) return null;
  try {
    return decryptToken(data, userId, serverEnv.tokenEncryptionKey!);
  } catch {
    return null; // encryption key was rotated: the person can simply connect again
  }
}
const forget = async (userId: string) => {
  const { error } = await createAdminClient().rpc("oauth_token_delete", { p_user: userId, p_provider: "youtube" });
  if (error) throw error;
};

/** Informational only: the result is never stored and never affects access to a toolkit. */
export const GET = route(async () => {
  const profile = await requireUser();
  if (!isSubscriptionCheckConfigured) return NextResponse.json({ status: "not_configured" });
  await rateLimit(`yt-check:${profile.id}`, 20, 600);
  const refreshToken = await storedToken(profile.id);
  if (!refreshToken) return NextResponse.json({ status: "not_connected" });
  const accessToken = await getAccessToken(refreshToken).catch(() => null);
  if (accessToken === "revoked") {
    await forget(profile.id);
    return NextResponse.json({ status: "reconnect" });
  }
  if (!accessToken) return NextResponse.json({ status: "unavailable" });
  return NextResponse.json({ status: await checkSubscription(accessToken, serverEnv.youtubeChannelId!) });
});

export const DELETE = route(async (request) => {
  assertSameOrigin(request);
  const profile = await requireUser();
  if (isSubscriptionCheckConfigured) {
    const refreshToken = await storedToken(profile.id);
    if (refreshToken) await revokeToken(refreshToken);
  }
  await forget(profile.id);
  return NextResponse.json({ status: "not_connected" });
});
