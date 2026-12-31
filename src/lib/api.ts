import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProfile, type Profile } from "./auth";
import { isSupabaseConfigured, publicEnv } from "./env";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Turns thrown errors into JSON without leaking internals. */
export function route<C>(handler: (request: Request, context: C) => Promise<Response>) {
  return async (request: Request, context: C) => {
    try {
      if (!isSupabaseConfigured) {
        throw new ApiError(503, "not_configured", "The database is not connected yet.");
      }
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });
      }
      if (error instanceof z.ZodError) {
        const issue = error.issues[0];
        const field = issue?.path.join(".");
        return NextResponse.json(
          { error: "invalid_input", message: field ? `${field}: ${issue.message}` : (issue?.message ?? "Invalid input.") },
          { status: 400 },
        );
      }
      console.error(`[api] ${request.method} ${new URL(request.url).pathname}`, error);
      return NextResponse.json({ error: "server_error", message: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

/** CSRF defence for cookie-authenticated writes, on top of SameSite=Lax cookies. */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const allowed = new Set([new URL(publicEnv.siteUrl).origin]);
  const host = request.headers.get("host");
  if (host) allowed.add(`${new URL(request.url).protocol}//${host}`);
  if (request.headers.get("x-forwarded-proto") === "https" && host) allowed.add(`https://${host}`);
  if (!origin || !allowed.has(origin)) {
    throw new ApiError(403, "bad_origin", "This request did not come from this site.");
  }
}

export async function readJson<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    throw new ApiError(415, "unsupported_type", "Send JSON.");
  }
  const text = await request.text();
  if (text.length > 200_000) throw new ApiError(413, "too_large", "The request is too large.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(400, "invalid_json", "The request is not valid JSON.");
  }
  return schema.parse(body);
}

export async function requireUser(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) throw new ApiError(401, "unauthenticated", "Please sign in first.");
  if (profile.account_status !== "active") throw new ApiError(403, "suspended", "This account is suspended.");
  return profile;
}

/** Checks the role in the database, then hands back a client that is still bound by RLS. */
export async function requireAdminApi(request: Request) {
  if (request.method !== "GET") assertSameOrigin(request);
  const profile = await requireUser();
  if (profile.role !== "admin") throw new ApiError(403, "forbidden", "Only admins can do this.");
  await rateLimit(`admin:${profile.id}`, 120, 60);
  return { profile, supabase: await createClient() };
}

export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const { data, error } = await createAdminClient().rpc("consume_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw error;
  if (!data) throw new ApiError(429, "rate_limited", "Too many requests. Please wait a moment.");
}

/** Hashed so that raw IP addresses are never stored. */
export function visitorKey(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return createHash("sha256").update(`${process.env.SUPABASE_SECRET_KEY}:${ip}`).digest("hex").slice(0, 24);
}

/** Maps constraint violations to messages an admin can act on. */
export function throwDbError(error: { code?: string; message: string }): never {
  if (error.code === "23505") {
    if (error.message.includes("slug")) throw new ApiError(409, "duplicate", "Another toolkit already uses this URL slug.");
    if (error.message.includes("youtube_video_id")) throw new ApiError(409, "duplicate", "This YouTube video has already been added.");
    if (error.message.includes("video_id")) throw new ApiError(409, "duplicate", "Another toolkit is already linked to this video.");
    throw new ApiError(409, "duplicate", "This already exists.");
  }
  if (error.code === "23503") throw new ApiError(400, "missing_reference", "The linked item no longer exists.");
  if (error.code === "42501") throw new ApiError(403, "forbidden", "You are not allowed to do this.");
  if (error.code === "PGRST116") throw new ApiError(404, "not_found", "Not found.");
  throw error;
}

export type IdContext = { params: Promise<{ id: string }> };
export async function readId(context: IdContext) {
  const id = z.uuid().safeParse((await context.params).id);
  if (!id.success) throw new ApiError(404, "not_found", "Not found.");
  return id.data;
}
