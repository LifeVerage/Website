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

const normalizePhoneDigits = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
};

export type LeadProfile = {
  id: string;
  toolkit_id: string | null;
  downloaded_toolkit_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  youtube_subscribed: boolean;
  youtube_verified_at: string | null;
  has_youtube_token: boolean;
};

export type ClaimedToolkitSummary = {
  id: string;
  title: string;
  slug: string;
};

type LeadRow = Omit<LeadProfile, "youtube_subscribed" | "has_youtube_token"> & {
  youtube_subscribed: number | boolean;
  encrypted_refresh_token: string | null;
  last_download_at?: string | null;
};

export async function readLead(): Promise<LeadProfile | null> {
  if (!isDatabaseConfigured) return null;
  const token = (await cookies()).get(LEAD_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = hash(token);

  let row: LeadRow | null = null;
  try {
    row = await db.one<LeadRow>(
      "select id, toolkit_id, downloaded_toolkit_id, full_name, email, phone, youtube_subscribed, youtube_verified_at, encrypted_refresh_token, last_download_at from toolkit_leads where session_token_hash = ?",
      [tokenHash],
    );
  } catch {
    // Graceful fallback before migration 003 adds downloaded_toolkit_id.
    const fallback = await db.one<Omit<LeadRow, "downloaded_toolkit_id">>(
      "select id, toolkit_id, full_name, email, phone, youtube_subscribed, youtube_verified_at, encrypted_refresh_token, last_download_at from toolkit_leads where session_token_hash = ?",
      [tokenHash],
    );
    if (fallback) {
      row = { ...fallback, downloaded_toolkit_id: fallback.last_download_at ? fallback.toolkit_id : null };
    }
  }
  if (!row) return null;
  return {
    id: row.id,
    toolkit_id: row.toolkit_id,
    downloaded_toolkit_id: row.downloaded_toolkit_id ?? (row.last_download_at ? row.toolkit_id : null),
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
    downloaded_toolkit_id: null,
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

/**
 * Checks if this person (by session lead, email, phone, or signed-in user) has ALREADY downloaded a
 * DIFFERENT toolkit. Enforces the "1 person = 1 free toolkit" rule while allowing re-downloads of
 * the same toolkit they originally claimed.
 */
export async function findClaimedOtherToolkit(opts: {
  currentToolkitId: string;
  lead?: LeadProfile | null;
  userId?: string | null;
  email?: string | null;
}): Promise<ClaimedToolkitSummary | null> {
  if (!isDatabaseConfigured) return null;

  const lookupToolkit = async (toolkitId: string | null | undefined): Promise<ClaimedToolkitSummary | null> => {
    if (!toolkitId || toolkitId === opts.currentToolkitId) return null;
    return (await db.one<ClaimedToolkitSummary>("select id, title, slug from toolkits where id = ?", [toolkitId])) ?? null;
  };

  // 1) Direct session lead check
  if (opts.lead?.downloaded_toolkit_id && opts.lead.downloaded_toolkit_id !== opts.currentToolkitId) {
    const t = await lookupToolkit(opts.lead.downloaded_toolkit_id);
    if (t) return t;
  }

  // 2) Signed-in user's download_logs check
  if (opts.userId) {
    const row = await db.one<{ toolkit_id: string }>(
      "select r.toolkit_id from download_logs d join resources r on r.id = d.resource_id where d.user_id = ? and r.toolkit_id <> ? order by d.downloaded_at asc limit 1",
      [opts.userId, opts.currentToolkitId],
    );
    if (row) {
      const t = await lookupToolkit(row.toolkit_id);
      if (t) return t;
    }
  }

  // 3) Cross-session check by email or phone across toolkit_leads
  const emailToCheck = (opts.lead?.email ?? opts.email ?? "").trim().toLowerCase();
  const phoneDigits = opts.lead?.phone ? normalizePhoneDigits(opts.lead.phone) : "";

  if (emailToCheck || phoneDigits.length >= 7) {
    type ClaimRow = { claimed_id: string | null; phone: string; email: string };
    let candidates: ClaimRow[] = [];
    try {
      candidates = await db.rows<ClaimRow>(
        "select coalesce(downloaded_toolkit_id, toolkit_id) as claimed_id, email, phone from toolkit_leads where (downloaded_toolkit_id is not null or last_download_at is not null) and (lower(trim(email)) = ? or phone like ?)",
        [emailToCheck || "__none__", phoneDigits.length >= 7 ? `%${phoneDigits.slice(-7)}%` : "__none__"],
      );
    } catch {
      candidates = await db.rows<ClaimRow>(
        "select toolkit_id as claimed_id, email, phone from toolkit_leads where last_download_at is not null and (lower(trim(email)) = ? or phone like ?)",
        [emailToCheck || "__none__", phoneDigits.length >= 7 ? `%${phoneDigits.slice(-7)}%` : "__none__"],
      );
    }

    for (const c of candidates) {
      if (!c.claimed_id || c.claimed_id === opts.currentToolkitId) continue;
      const emailMatch = Boolean(emailToCheck && c.email.trim().toLowerCase() === emailToCheck);
      const phoneMatch = Boolean(phoneDigits.length >= 7 && normalizePhoneDigits(c.phone) === phoneDigits);
      if (emailMatch || phoneMatch) {
        const t = await lookupToolkit(c.claimed_id);
        if (t) return t;
      }
    }
  }

  return null;
}

export async function authorizeLeadDownload(leadId: string, resourceId: string): Promise<DownloadDecision> {
  const lead = await readLead();
  const row =
    lead && lead.id === leadId
      ? lead
      : await (async () => {
          const r = await db.one<{ id: string; toolkit_id: string | null; email: string; phone: string; youtube_subscribed: number | boolean; last_download_at: string | null }>(
            "select id, toolkit_id, email, phone, youtube_subscribed, last_download_at from toolkit_leads where id = ?",
            [leadId],
          );
          if (!r) return null;
          return {
            id: r.id,
            toolkit_id: r.toolkit_id,
            downloaded_toolkit_id: r.last_download_at ? r.toolkit_id : null,
            full_name: "",
            email: r.email,
            phone: r.phone,
            youtube_subscribed: Boolean(r.youtube_subscribed),
            youtube_verified_at: null,
            has_youtube_token: false,
          } satisfies LeadProfile;
        })();

  if (!row) return { allowed: false, reason: "locked" };
  const file = await db.one<{ toolkit_id: string; file_path: string; title: string; file_type: string; unlock_rule: string }>(
    "select r.toolkit_id, r.file_path, r.title, r.file_type, t.unlock_rule from resources r join toolkits t on t.id = r.toolkit_id where r.id = ? and t.is_published",
    [resourceId],
  );
  if (!file) return { allowed: false, reason: "not_found" };

  // Enforce 1 person = 1 free toolkit
  const claimedOther = await findClaimedOtherToolkit({ currentToolkitId: file.toolkit_id, lead: row });
  if (claimedOther) return { allowed: false, reason: "limit_reached" };

  if (!row.youtube_subscribed) return { allowed: false, reason: "locked" };
  return { allowed: true, toolkit_id: file.toolkit_id, file_path: file.file_path, title: file.title, file_type: file.file_type };
}

export async function logLeadDownload(leadId: string, toolkitId?: string) {
  try {
    await db.run(
      "update toolkit_leads set last_download_at = now(3), downloaded_toolkit_id = coalesce(downloaded_toolkit_id, ?) where id = ?",
      [toolkitId ?? null, leadId],
    );
  } catch {
    await db.run("update toolkit_leads set last_download_at = now(3) where id = ?", [leadId]);
  }
}
