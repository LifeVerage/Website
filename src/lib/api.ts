import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError } from "./api-error";
import { getProfile, type Profile } from "./auth";
import { publicEnv } from "./env";
import { isDatabaseConfigured, serverEnv } from "./env.server";
import { consumeRateLimit } from "./learning";

export { ApiError };

/** Turns thrown errors into JSON without leaking internals. */
export function route<C>(handler: (request: Request, context: C) => Promise<Response>) {
  return async (request: Request, context: C) => {
    try {
      if (!isDatabaseConfigured) {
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

/** Checks the role in the database. The admin functions check it once more inside their own transaction. */
export async function requireAdminApi(request: Request) {
  if (request.method !== "GET") assertSameOrigin(request);
  const profile = await requireUser();
  if (profile.role !== "admin") throw new ApiError(403, "forbidden", "Only admins can do this.");
  await rateLimit(`admin:${profile.id}`, 120, 60);
  return profile;
}

export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  if (!(await consumeRateLimit(key, limit, windowSeconds))) throw new ApiError(429, "rate_limited", "Too many requests. Please wait a moment.");
}

/** Hashed so that raw IP addresses are never stored. */
export function visitorKey(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return createHash("sha256").update(`${serverEnv.appSecret}:${ip}`).digest("hex").slice(0, 24);
}

export type IdContext = { params: Promise<{ id: string }> };
export async function readId(context: IdContext) {
  const id = z.uuid().safeParse((await context.params).id);
  if (!id.success) throw new ApiError(404, "not_found", "Not found.");
  return id.data;
}
