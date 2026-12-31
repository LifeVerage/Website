import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { isDatabaseConfigured } from "./env.server";
import { readSessionUserId } from "./session";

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

/** The signed-in visitor. Role and status are read from the database on every request, so changes apply at once. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  await cookies(); // keeps pages dynamic even when the site is built without a database
  if (!isDatabaseConfigured) return null;
  const userId = await readSessionUserId();
  if (!userId) return null;
  return db.one<Profile>("select id, email, full_name, avatar_url, role, account_status, email_updates, created_at from profiles where id = ?", [userId]);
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
