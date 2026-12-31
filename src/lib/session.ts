import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db, transaction } from "./db";
import { publicEnv } from "./env";
import type { GoogleIdentity } from "./google";

export const isHttps = publicEnv.siteUrl.startsWith("https://");
// The __Host- prefix makes browsers refuse a cookie that another subdomain tries to plant.
const COOKIE = isHttps ? "__Host-lv_session" : "lv_session";
const DAYS = 30;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function readSessionUserId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.one<{ user_id: string }>("select user_id from sessions where token_hash = ? and expires_at > now(3)", [hash(token)]);
  return session?.user_id ?? null;
}

/** Finds the person by Google's permanent account number, or creates them. New accounts are always normal users. */
export async function saveGoogleUser(who: GoogleIdentity): Promise<string> {
  return transaction(async (tx) => {
    await tx.run(
      `insert into profiles (id, google_sub, email, full_name, avatar_url, last_sign_in_at) values (?, ?, ?, ?, ?, now(3))
       on duplicate key update email = ?, avatar_url = ?, last_sign_in_at = now(3)`,
      [crypto.randomUUID(), who.sub, who.email, who.name, who.picture, who.email, who.picture],
    );
    return (await tx.one<{ id: string }>("select id from profiles where google_sub = ?", [who.sub]))!.id;
  });
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.run("delete from sessions where expires_at < now(3)");
  await db.run("insert into sessions (token_hash, user_id, expires_at) values (?, ?, now(3) + interval ? day)", [hash(token), userId, DAYS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: isHttps, path: "/", maxAge: DAYS * 86400 });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await db.run("delete from sessions where token_hash = ?", [hash(token)]);
  store.set(COOKIE, "", { httpOnly: true, sameSite: "lax", secure: isHttps, path: "/", maxAge: 0 });
}
