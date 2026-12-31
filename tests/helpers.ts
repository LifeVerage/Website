import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { db } from "@/lib/db";
import { createItem, saveQuiz } from "@/lib/admin-data";
import { removeStored, saveUpload } from "@/lib/storage";
import type { FileType } from "@/lib/constants";

for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2];
}
// These tests create and delete data, so they refuse to run against a real database.
if (!["127.0.0.1", "localhost"].includes(new URL(process.env.DATABASE_URL!).hostname) || new URL(process.env.DATABASE_URL!).username !== "root") {
  throw new Error("Tests only run against the local database (npm run db:local).");
}
export { db };

export async function makeUser(role: "user" | "admin" = "user") {
  const id = crypto.randomUUID();
  const email = `test-${id}@example.com`;
  const token = randomBytes(32).toString("base64url");
  await db.run("insert into profiles (id, google_sub, email, full_name, role) values (?, ?, ?, 'Test Person', ?)", [id, `test-${id}`, email, role]);
  await db.run("insert into sessions (token_hash, user_id, expires_at) values (?, ?, now(3) + interval 1 hour)", [createHash("sha256").update(token).digest("hex"), id]);
  return { id, email, token };
}
export type TestUser = Awaited<ReturnType<typeof makeUser>>;

export const removeUsers = (users: (TestUser | undefined)[]) => Promise.all(users.map((u) => u && db.run("delete from profiles where id = ?", [u.id])));

export const store = (content: string, type: FileType = "csv") => saveUpload(new Blob([content]).stream(), type);

/** A published toolkit that unlocks at the 50% milestone (sample toolkits unlock by sign-in). */
export async function makeMilestoneToolkit(duration: number, quiz?: { passing_score: number; questions: object[] }) {
  const tag = crypto.randomUUID().replaceAll("-", "");
  const maker = await makeUser("admin");
  const video = (await createItem(maker.id, "youtube_videos", { youtube_video_id: tag.slice(0, 11), title: "Milestone test video", description: "", duration_seconds: duration, is_published: true })).id as string;
  const toolkit = (await createItem(maker.id, "toolkits", { title: "Milestone test toolkit", slug: `test-${tag}`, description: "", video_id: video, unlock_rule: "milestone", is_published: true })).id as string;
  const path = await store("a,b\n1,2\n");
  const resource = (await createItem(maker.id, "resources", { toolkit_id: toolkit, title: "Test file", description: "", preview_points: "[]", file_path: path, file_type: "csv", file_size: 8, category: "Tax Planning" })).id as string;
  const quizId = quiz && (await saveQuiz(maker.id, toolkit, { is_active: true, ...quiz }));
  const remove = async () => {
    await db.run("delete from toolkits where id = ?", [toolkit]);
    await db.run("delete from youtube_videos where id = ?", [video]);
    await db.run("delete from audit_logs where actor_id = ?", [maker.id]);
    await removeUsers([maker]);
    await removeStored([path]);
  };
  return { toolkit, video, resource, path, quizId, remove };
}
export type MilestoneToolkit = Awaited<ReturnType<typeof makeMilestoneToolkit>>;
