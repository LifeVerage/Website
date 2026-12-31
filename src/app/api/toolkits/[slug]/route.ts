import { NextResponse } from "next/server";
import { ApiError, assertSameOrigin, rateLimit, route, visitorKey } from "@/lib/api";
import { getToolkit } from "@/lib/queries";
import { createAdminClient } from "@/lib/supabase/admin";

type Context = { params: Promise<{ slug: string }> };

export const GET = route<Context>(async (request, { params }) => {
  await rateLimit(`toolkit:${visitorKey(request)}`, 120, 60);
  const toolkit = await getToolkit((await params).slug);
  if (!toolkit) throw new ApiError(404, "not_found", "Toolkit not found.");
  return NextResponse.json({ toolkit });
});

/** Counts an anonymous page view. */
export const POST = route<Context>(async (request, { params }) => {
  assertSameOrigin(request);
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) throw new ApiError(404, "not_found", "Toolkit not found.");
  await rateLimit(`view:${visitorKey(request)}`, 30, 60);
  const { error } = await createAdminClient().rpc("count_toolkit_view", { p_slug: slug });
  if (error) throw error;
  return NextResponse.json({ ok: true });
});
