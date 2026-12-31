import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { publicEnv } from "@/lib/env";
import { isGoogleConfigured } from "@/lib/env.server";
import { finishGoogleSignIn } from "@/lib/google";
import { safePath } from "@/lib/safe-path";
import { saveGoogleUser, startSession } from "@/lib/session";

const savedSchema = z.object({ state: z.string().min(1), nonce: z.string().min(1), verifier: z.string().min(1), next: z.string() });

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const store = await cookies();
  let saved: z.infer<typeof savedSchema> | null = null;
  try {
    saved = savedSchema.parse(JSON.parse(store.get("lv_signin")?.value ?? "null"));
  } catch {}
  store.delete({ name: "lv_signin", path: "/auth" });
  const next = safePath(saved?.next);
  const fail = (reason: string) => NextResponse.redirect(`${publicEnv.siteUrl}/sign-in?error=${reason}&next=${encodeURIComponent(next)}`);

  // The state ties this answer to the browser that asked for it.
  if (!isGoogleConfigured || !saved || saved.state !== params.get("state")) return fail("exchange");
  const code = params.get("code");
  if (!code) return fail("cancelled");
  try {
    const who = await finishGoogleSignIn(code, saved.verifier, saved.nonce);
    if (!who) return fail("exchange");
    await startSession(await saveGoogleUser(who));
  } catch (error) {
    console.error("[sign-in]", error);
    return fail("start");
  }
  return NextResponse.redirect(publicEnv.siteUrl + next);
}
