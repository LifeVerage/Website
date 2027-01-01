import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { isDatabaseConfigured } from "./env.server";
import type { DownloadDecision } from "./learning";
import { isHttps } from "./session";

const LEAD_COOKIE = isHttps ? "__Host-lv_lead" : "lv_lead";
const DAYS = 30;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export type LeadProfile = {
  id: string;
  toolkit_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  youtube_subscribed: boolean;
  youtube_verified_at: string | null;
  has_youtube_token: boolean;
};

type LeadRow = Omit<LeadProfile, "youtube_subscribed" | "has_youtube_token"> & {
  youtube_subscribed: number | boolean;
  encrypted_refresh_token: string | null;
};

export async function readLead(): Promise<LeadProfile | null> {
  if (!isDatabaseConfigured) return null;
  const token = (await cookies()).get(LEAD_COOKIE)?.value;
  if (!token) return null;
  const row = await db.one<LeadRow>(
    "select id, toolkit_id, full_name, email, phone, youtube_subscribed, youtube_verified_at, encrypted_refresh_token from toolkit_leads where session_token_hash = ?",
    [hash(token)],
  );
  if (!row) return null;
  return {
    id: row.id,
    toolkit_id: row.toolkit_id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    youtube_subscribed: Boolean(row.youtube_subscribed),
    youtube_verified_at: row.youtube_verified_at,
    has_youtube_token: Boolean(row.encrypted_refresh_token),
  };
}

export async function saveLead(input: { full_name: string; email: string; phone: string; toolkit_id?: string }): Promise<LeadProfile> {
  const existing = await readLead();
  if (existing) {
    await db.run(
      "update toolkit_leads set full_name = ?, email = ?, phone = ?, toolkit_id = coalesce(?, toolkit_id) where id = ?",
      [input.full_name, input.email, input.phone, input.toolkit_id ?? null, existing.id],
    );
    return {
      ...existing,
      full_name: input.full_name,
      email: input.email,
      phone: input.phone,
      toolkit_id: input.toolkit_id ?? existing.toolkit_id,
    };
  }

  const id = randomUUID();
  const token = randomBytes(32).toString("base64url");
  await db.run(
    "insert into toolkit_leads (id, session_token_hash, toolkit_id, full_name, email, phone) values (?, ?, ?, ?, ?, ?)",
    [id, hash(token), input.toolkit_id ?? null, input.full_name, input.email, input.phone],
  );
  (await cookies()).set(LEAD_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: DAYS * 86400,
  });
  return {
    id,
    toolkit_id: input.toolkit_id ?? null,
    full_name: input.full_name,
    email: input.email,
    phone: input.phone,
    youtube_subscribed: false,
    youtube_verified_at: null,
    has_youtube_token: false,
  };
}

export async function updateLeadSubscription(leadId: string, subscribed: boolean, encryptedRefreshToken?: string | null) {
  if (encryptedRefreshToken !== undefined) {
    await db.run(
      "update toolkit_leads set youtube_subscribed = ?, youtube_verified_at = ?, encrypted_refresh_token = ? where id = ?",
      [subscribed, subscribed ? new Date() : null, encryptedRefreshToken, leadId],
    );
  } else {
    await db.run(
      "update toolkit_leads set youtube_subscribed = ?, youtube_verified_at = ? where id = ?",
      [subscribed, subscribed ? new Date() : null, leadId],
    );
  }
}

export async function loadLeadEncryptedToken(leadId: string): Promise<string | null> {
  const row = await db.one<{ encrypted_refresh_token: string | null }>("select encrypted_refresh_token from toolkit_leads where id = ?", [leadId]);
  return row?.encrypted_refresh_token ?? null;
}

export async function authorizeLeadDownload(leadId: string, resourceId: string): Promise<DownloadDecision> {
  const lead = await db.one<{ youtube_subscribed: number | boolean }>("select youtube_subscribed from toolkit_leads where id = ?", [leadId]);
  if (!lead) return { allowed: false, reason: "locked" };
  const file = await db.one<{ toolkit_id: string; file_path: string; title: string; file_type: string; unlock_rule: string }>(
    "select r.toolkit_id, r.file_path, r.title, r.file_type, t.unlock_rule from resources r join toolkits t on t.id = r.toolkit_id where r.id = ? and t.is_published",
    [resourceId],
  );
  if (!file) return { allowed: false, reason: "not_found" };
  if (file.unlock_rule !== "lead_youtube" || !lead.youtube_subscribed) return { allowed: false, reason: "locked" };
  return { allowed: true, file_path: file.file_path, title: file.title, file_type: file.file_type };
}

export const logLeadDownload = (leadId: string) => db.run("update toolkit_leads set last_download_at = now(3) where id = ?", [leadId]);
