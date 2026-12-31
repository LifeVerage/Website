import "server-only";
import { db } from "@/lib/db";

// Tokens are encrypted before they get here and never leave the server.
export const saveToken = (userId: string, encrypted: string) =>
  db.run("insert into oauth_accounts (id, user_id, provider, encrypted_refresh_token) values (?, ?, 'youtube', ?) on duplicate key update encrypted_refresh_token = ?", [crypto.randomUUID(), userId, encrypted, encrypted]);

export const loadToken = async (userId: string) =>
  (await db.one<{ encrypted_refresh_token: string }>("select encrypted_refresh_token from oauth_accounts where user_id = ? and provider = 'youtube'", [userId]))?.encrypted_refresh_token ?? null;

export const deleteToken = (userId: string) => db.run("delete from oauth_accounts where user_id = ? and provider = 'youtube'", [userId]);
