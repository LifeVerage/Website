"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";
import { safePath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";

export async function signInWithGoogle(form: FormData) {
  if (!isSupabaseConfigured) redirect("/sign-in?error=setup");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${publicEnv.siteUrl}/auth/callback`, skipBrowserRedirect: true },
  });
  if (error || !data.url) redirect("/sign-in?error=start");
  (await cookies()).set("lv_next", safePath(String(form.get("next") ?? "")), {
    httpOnly: true,
    sameSite: "lax",
    secure: publicEnv.siteUrl.startsWith("https"),
    maxAge: 600,
    path: "/",
  });
  redirect(data.url);
}
