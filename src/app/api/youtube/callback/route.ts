import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, route } from "@/lib/api";
import { encryptToken } from "@/lib/crypto";
import { publicEnv } from "@/lib/env";
import { isSubscriptionCheckConfigured, serverEnv } from "@/lib/env.server";
import { safePath } from "@/lib/safe-path";
import { createAdminClient } from "@/lib/supabase/admin";
import { exchangeCode, OAUTH_COOKIE } from "@/lib/youtube/oauth";

const cookieSchema = z.object({ state: z.string(), verifier: z.string(), returnTo: z.string(), user: z.uuid() });

export const GET = route(async (request) => {
  const params = new URL(request.url).searchParams;
  const store = await cookies();
  let saved: z.infer<typeof cookieSchema> | null = null;
  try {
    saved = cookieSchema.parse(JSON.parse(store.get(OAUTH_COOKIE)?.value ?? "null"));
  } catch {}
  store.delete({ name: OAUTH_COOKIE, path: "/api/youtube" });

  const finish = (result: "connected" | "cancelled" | "failed") => {
    const target = new URL(safePath(saved?.returnTo, "/dashboard/settings"), publicEnv.siteUrl);
    target.searchParams.set("youtube", result);
    return NextResponse.redirect(target);
  };
  const profile = await requireUser();
  if (!isSubscriptionCheckConfigured || !saved || saved.state !== params.get("state") || saved.user !== profile.id) return finish("failed");
  const code = params.get("code");
  if (!code) return finish("cancelled");
  const refreshToken = await exchangeCode(code, saved.verifier).catch(() => null);
  if (!refreshToken) return finish("failed");
  const { error } = await createAdminClient().rpc("oauth_token_save", {
    p_user: profile.id,
    p_provider: "youtube",
    p_token: encryptToken(refreshToken, profile.id, serverEnv.tokenEncryptionKey!),
  });
  if (error) throw error;
  return finish("connected");
});
