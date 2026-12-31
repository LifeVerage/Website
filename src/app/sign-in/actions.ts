"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isGoogleConfigured } from "@/lib/env.server";
import { startGoogleSignIn } from "@/lib/google";
import { safePath } from "@/lib/safe-path";
import { isHttps } from "@/lib/session";

export async function signInWithGoogle(form: FormData) {
  if (!isGoogleConfigured) redirect("/sign-in?error=start");
  const { url, ...secrets } = startGoogleSignIn();
  (await cookies()).set("lv_signin", JSON.stringify({ ...secrets, next: safePath(String(form.get("next") ?? "")) }), {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    maxAge: 600,
    path: "/auth",
  });
  redirect(url);
}
