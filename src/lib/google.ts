// Google sign-in: OAuth 2.0 authorization code flow with PKCE, state and nonce.
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { publicEnv } from "./env";
import { serverEnv } from "./env.server";

export type GoogleIdentity = { sub: string; email: string; name: string | null; picture: string | null };

const redirectUri = () => `${publicEnv.siteUrl}/auth/callback`;

export function startGoogleSignIn() {
  const state = randomBytes(24).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: serverEnv.googleClientId!,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
    state,
    nonce,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  return { url: url.toString(), state, nonce, verifier };
}

const claimsSchema = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]),
  aud: z.string(),
  exp: z.number(),
  nonce: z.string(),
  sub: z.string().min(1).max(255).regex(/^[\x21-\x7e]+$/),
  email: z.email().max(320),
  email_verified: z.literal(true),
  name: z.string().optional(),
  picture: z.string().optional(),
});

/** The identity in an ID token, or null when any check fails. */
export function readIdToken(idToken: string, expected: { clientId: string; nonce: string; now?: number }): GoogleIdentity | null {
  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8"));
  } catch {
    return null;
  }
  const claims = claimsSchema.safeParse(payload);
  if (!claims.success) return null;
  const c = claims.data;
  if (c.aud !== expected.clientId || c.nonce !== expected.nonce || c.exp * 1000 < (expected.now ?? Date.now())) return null;
  return {
    sub: c.sub,
    email: c.email,
    name: c.name?.trim().slice(0, 120) || null,
    picture: c.picture?.startsWith("https://") && c.picture.length <= 1000 ? c.picture : null,
  };
}

/**
 * Swaps the one-time code for the person's identity. The ID token comes straight from Google over HTTPS,
 * which is why OpenID Connect allows trusting it without checking its signature separately.
 */
export async function finishGoogleSignIn(code: string, verifier: string, nonce: string): Promise<GoogleIdentity | null> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: serverEnv.googleClientId!,
      client_secret: serverEnv.googleClientSecret!,
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      redirect_uri: redirectUri(),
    }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!response.ok) {
    console.error("[sign-in] Google refused the code:", response.status, (await response.json().catch(() => null))?.error);
    return null;
  }
  const idToken = (await response.json()).id_token;
  return typeof idToken === "string" ? readIdToken(idToken, { clientId: serverEnv.googleClientId!, nonce }) : null;
}
