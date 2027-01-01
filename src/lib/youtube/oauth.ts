import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";

export const OAUTH_COOKIE = "lv_yt_oauth";
export const redirectUri = () => `${publicEnv.siteUrl}/api/youtube/callback`;

export function startAuthorization() {
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: serverEnv.googleClientId!,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "https://www.googleapis.com/auth/youtube.readonly",
    access_type: "offline",
    prompt: "consent",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  return { url: url.toString(), state, verifier };
}

async function tokenRequest(body: Record<string, string>) {
  return fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: serverEnv.googleClientId!, client_secret: serverEnv.googleClientSecret!, ...body }),
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
}

export async function exchangeCodeTokens(code: string, verifier: string): Promise<{ accessToken: string | null; refreshToken: string | null } | null> {
  const response = await tokenRequest({ grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirectUri() });
  if (!response.ok) return null;
  const data = (await response.json()) as { access_token?: string; refresh_token?: string };
  return { accessToken: data.access_token ?? null, refreshToken: data.refresh_token ?? null };
}

export async function exchangeCode(code: string, verifier: string): Promise<string | null> {
  const tokens = await exchangeCodeTokens(code, verifier);
  return tokens?.refreshToken ?? null;
}

/** "revoked" means the person removed access at Google, or the token expired. */
export async function getAccessToken(refreshToken: string): Promise<string | "revoked" | null> {
  const response = await tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
  const data = await response.json().catch(() => null);
  if (response.ok) return data?.access_token ?? null;
  return data?.error === "invalid_grant" ? "revoked" : null;
}

export async function revokeToken(refreshToken: string) {
  await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", body: new URLSearchParams({ token: refreshToken }), signal: AbortSignal.timeout(10000) }).catch(() => null);
}
