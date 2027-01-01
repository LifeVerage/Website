import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { route } from "@/lib/api";
import { getProfile } from "@/lib/auth";
import { encryptToken } from "@/lib/crypto";
import { publicEnv } from "@/lib/env";
import { isSubscriptionCheckConfigured, serverEnv } from "@/lib/env.server";
import { readLead, updateLeadSubscription } from "@/lib/leads";
import { safePath } from "@/lib/safe-path";
import { exchangeCodeTokens, OAUTH_COOKIE } from "@/lib/youtube/oauth";
import { checkSubscription } from "@/lib/youtube/subscriptions";
import { saveToken } from "@/lib/youtube/token-store";

const cookieSchema = z.object({
  state: z.string(),
  verifier: z.string(),
  returnTo: z.string(),
  kind: z.enum(["user", "lead"]).default("user"),
  id: z.uuid(),
});

export const GET = route(async (request) => {
  const params = new URL(request.url).searchParams;
  const store = await cookies();
  let saved: z.infer<typeof cookieSchema> | null = null;
  try {
    saved = cookieSchema.parse(JSON.parse(store.get(OAUTH_COOKIE)?.value ?? "null"));
  } catch {}
  store.delete({ name: OAUTH_COOKIE, path: "/api/youtube" });

  const finish = (result: "connected" | "subscribed" | "not_subscribed" | "unavailable" | "cancelled" | "failed") => {
    const target = new URL(safePath(saved?.returnTo, "/dashboard/settings"), publicEnv.siteUrl);
    target.searchParams.set("youtube", result);
    return NextResponse.redirect(target);
  };

  if (!isSubscriptionCheckConfigured || !saved || saved.state !== params.get("state")) return finish("failed");
  const code = params.get("code");
  if (!code) return finish("cancelled");

  if (saved.kind === "lead") {
    const lead = await readLead();
    if (!lead || lead.id !== saved.id) return finish("failed");
    const tokens = await exchangeCodeTokens(code, saved.verifier).catch(() => null);
    if (!tokens?.accessToken) return finish("failed");
    const encrypted = tokens.refreshToken ? encryptToken(tokens.refreshToken, lead.id, serverEnv.tokenEncryptionKey!) : undefined;
    const status = await checkSubscription(tokens.accessToken, serverEnv.youtubeChannelId!);
    if (status === "subscribed") {
      await updateLeadSubscription(lead.id, true, encrypted);
      return finish("subscribed");
    }
    await updateLeadSubscription(lead.id, false, encrypted);
    return finish(status === "not_found" ? "not_subscribed" : "unavailable");
  }

  const profile = await getProfile();
  if (!profile || profile.account_status !== "active" || saved.id !== profile.id) return finish("failed");
  const tokens = await exchangeCodeTokens(code, saved.verifier).catch(() => null);
  if (!tokens?.refreshToken) return finish("failed");
  await saveToken(profile.id, encryptToken(tokens.refreshToken, profile.id, serverEnv.tokenEncryptionKey!));
  return finish("connected");
});
