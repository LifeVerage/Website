import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";
import { safePath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const store = await cookies();
  const next = safePath(store.get("lv_next")?.value);
  store.delete("lv_next");
  const code = params.get("code");
  const fail = (reason: string) => NextResponse.redirect(`${publicEnv.siteUrl}/sign-in?error=${reason}&next=${encodeURIComponent(next)}`);

  if (!isSupabaseConfigured || !code) return fail("cancelled");
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail("exchange");
  return NextResponse.redirect(publicEnv.siteUrl + next);
}
