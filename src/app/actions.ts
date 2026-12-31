"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

const profileSchema = z.object({
  full_name: z.string().trim().min(1, "Enter your name.").max(120, "Use 120 characters or fewer."),
  email_updates: z.boolean(),
});

export type FormState = { ok: boolean; message: string } | null;

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const profile = await getProfile();
  if (!profile || profile.account_status !== "active") return { ok: false, message: "Please sign in again." };
  const parsed = profileSchema.safeParse({ full_name: form.get("full_name"), email_updates: form.get("email_updates") === "on" });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", profile.id);
  if (error) {
    console.error("[profile]", error);
    return { ok: false, message: "Your changes were not saved. Please try again." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}
