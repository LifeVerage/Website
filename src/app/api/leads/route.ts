import { NextResponse } from "next/server";
import { assertSameOrigin, rateLimit, readJson, route, visitorKey } from "@/lib/api";
import { findClaimedOtherToolkit, saveLead } from "@/lib/leads";
import { leadSchema } from "@/lib/validation";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  await rateLimit(`lead:${visitorKey(request)}`, 20, 600);
  const input = await readJson(request, leadSchema);
  const lead = await saveLead(input);
  const claimedOtherToolkit = input.toolkit_id
    ? await findClaimedOtherToolkit({ currentToolkitId: input.toolkit_id, lead })
    : null;
  return NextResponse.json({ lead, claimedOtherToolkit });
});
