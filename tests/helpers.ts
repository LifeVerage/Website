import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2];
}

export const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// These tests create and delete data, so they refuse to run against a hosted project.
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("Tests only run against a local backend (npm run db:local).");
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
export const anon = createClient(url, anonKey, options);

export async function makeUser(role: "user" | "admin" = "user") {
  const email = `test-${crypto.randomUUID()}@example.com`;
  const password = crypto.randomUUID();
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Test Person", role: "admin" }, // role here must be ignored
  });
  if (error) throw error;
  const id = data.user.id;
  if (role === "admin") {
    const { error: e } = await service.from("profiles").update({ role }).eq("id", id);
    if (e) throw e;
  }
  const client = createClient(url, anonKey, options);
  const { data: s, error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id, email, client, session: s.session! };
}
export type TestUser = Awaited<ReturnType<typeof makeUser>>;

export const removeUsers = (users: (TestUser | undefined)[]) =>
  Promise.all(users.map((u) => u && service.auth.admin.deleteUser(u.id)));

/** A published toolkit that unlocks at the 50% milestone (seeded toolkits unlock by sign-in). */
export async function makeMilestoneToolkit(duration: number, quiz?: { passing_score: number; questions: object[] }) {
  const tag = crypto.randomUUID().replaceAll("-", "");
  const must = async <T,>(q: PromiseLike<{ data: T; error: unknown }>) => {
    const { data, error } = await q;
    if (error) throw error;
    return data!;
  };
  const video = await must(service.from("youtube_videos").insert({ youtube_video_id: tag.slice(0, 11), title: "Milestone test video", duration_seconds: duration, is_published: true }).select("id").single());
  const toolkit = await must(service.from("toolkits").insert({ title: "Milestone test toolkit", slug: `test-${tag}`, video_id: video.id, unlock_rule: "milestone", is_published: true }).select("id").single());
  const path = `uploads/${crypto.randomUUID()}.csv`;
  await must(service.storage.from("toolkit-resources").upload(path, new Blob(["a,b\n1,2\n"])));
  const resource = await must(service.from("resources").insert({ toolkit_id: toolkit.id, title: "Test file", file_path: path, file_type: "csv", file_size: 8, category: "Tax Planning" }).select("id").single());
  if (quiz) await must(service.from("learning_quizzes").insert({ toolkit_id: toolkit.id, is_active: true, ...quiz }).select("id").single());
  const remove = async () => {
    await service.from("toolkits").delete().eq("id", toolkit.id);
    await service.from("youtube_videos").delete().eq("id", video.id);
    await service.storage.from("toolkit-resources").remove([path]);
  };
  return { toolkit: toolkit.id as string, video: video.id as string, resource: resource.id as string, path, remove };
}
export type MilestoneToolkit = Awaited<ReturnType<typeof makeMilestoneToolkit>>;
