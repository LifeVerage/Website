import { NextResponse } from "next/server";
import { assertSameOrigin, rateLimit, readJson, requireUser, route } from "@/lib/api";
import { recordHeartbeat } from "@/lib/learning";
import { heartbeatSchema } from "@/lib/validation";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const profile = await requireUser();
  const input = await readJson(request, heartbeatSchema);
  await rateLimit(`heartbeat:${profile.id}`, 60, 60);
  return NextResponse.json(await recordHeartbeat(profile.id, input));
});
