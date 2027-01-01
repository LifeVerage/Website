import { NextResponse } from "next/server";
import { ApiError, assertSameOrigin, rateLimit, requireUser, route } from "@/lib/api";
import { decryptToken } from "@/lib/crypto";
import { isSubscriptionCheckConfigured, serverEnv } from "@/lib/env.server";
import { loadLeadEncryptedToken, readLead, updateLeadSubscription } from "@/lib/leads";
import { getAccessToken, revokeToken } from "@/lib/youtube/oauth";
import { checkSubscription } from "@/lib/youtube/subscriptions";
import { deleteToken, loadToken } from "@/lib/youtube/token-store";

async function storedToken(userId: string) {
  const data = await loadToken(userId);
  if (!data) return null;
  try {
    return decryptToken(data, userId, serverEnv.tokenEncryptionKey!);
  } catch {
    return null;
  }
}

async function storedLeadToken(leadId: string) {
  const data = await loadLeadEncryptedToken(leadId);
  if (!data) return null;
  try {
    return decryptToken(data, leadId, serverEnv.tokenEncryptionKey!);
  } catch {
    return null;
  }
}

export const GET = route(async (request) => {
  const mode = new URL(request.url).searchParams.get("mode");
  if (mode === "lead") {
    const lead = await readLead();
    if (!lead) throw new ApiError(401, "lead_required", "Please enter your details first.");
    if (!isSubscriptionCheckConfigured) return NextResponse.json({ status: "not_configured" });
    await rateLimit(`yt-check:lead:${lead.id}`, 20, 600);
    const refreshToken = await storedLeadToken(lead.id);
    if (!refreshToken) return NextResponse.json({ status: lead.youtube_subscribed ? "subscribed" : "not_connected" });
    const accessToken = await getAccessToken(refreshToken).catch(() => null);
    if (accessToken === "revoked") {
      await updateLeadSubscription(lead.id, false, null);
      return NextResponse.json({ status: "reconnect" });
    }
    if (!accessToken) return NextResponse.json({ status: "unavailable" });
    const status = await checkSubscription(accessToken, serverEnv.youtubeChannelId!);
    await updateLeadSubscription(lead.id, status === "subscribed");
    return NextResponse.json({ status });
  }

  const profile = await requireUser();
  if (!isSubscriptionCheckConfigured) return NextResponse.json({ status: "not_configured" });
  await rateLimit(`yt-check:${profile.id}`, 20, 600);
  const refreshToken = await storedToken(profile.id);
  if (!refreshToken) return NextResponse.json({ status: "not_connected" });
  const accessToken = await getAccessToken(refreshToken).catch(() => null);
  if (accessToken === "revoked") {
    await deleteToken(profile.id);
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
  await deleteToken(profile.id);
  return NextResponse.json({ status: "not_connected" });
});
