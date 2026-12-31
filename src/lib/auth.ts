import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "./env";
import { createClient } from "./supabase/server";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
  account_status: string;
  email_updates: boolean;
  created_at: string;
};

/** The signed-in visitor, verified with Supabase Auth (not just decoded from the cookie). */
export const getProfile = cache(async (): Promise<Profile | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, role, account_status, email_updates, created_at")
    .eq("id", data.user.id)
    .maybeSingle();
  return profile;
});

export async function requireProfile(returnTo: string) {
  const profile = await getProfile();
  if (!profile) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  if (profile.account_status !== "active") redirect("/suspended");
  return profile;
}

export async function requireAdmin(returnTo = "/admin") {
  const profile = await requireProfile(returnTo);
  if (profile.role !== "admin") redirect("/dashboard");
  return profile;
}
