import { NextResponse } from "next/server";
import { ApiError, assertSameOrigin, rateLimit, route } from "@/lib/api";
import { readLead, updateLeadSubscription } from "@/lib/leads";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const lead = await readLead();
  if (!lead) throw new ApiError(401, "lead_required", "Please enter your name, email and phone number first.");
  await rateLimit(`lead-sub:${lead.id}`, 20, 600);
  await updateLeadSubscription(lead.id, true);
  return NextResponse.json({ unlocked: true });
});
