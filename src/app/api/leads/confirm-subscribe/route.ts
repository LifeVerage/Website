import { NextResponse } from "next/server";
import { ApiError, assertSameOrigin, rateLimit, route } from "@/lib/api";
import { isSubscriptionCheckConfigured } from "@/lib/env.server";
import { readLead, updateLeadSubscription } from "@/lib/leads";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  if (isSubscriptionCheckConfigured) {
    throw new ApiError(403, "verification_required", "Please verify your YouTube subscription with Google.");
  }
  const lead = await readLead();
  if (!lead) throw new ApiError(401, "lead_required", "Please enter your name, email and phone number first.");
  await rateLimit(`lead-sub:${lead.id}`, 20, 600);
  await updateLeadSubscription(lead.id, true);
  return NextResponse.json({ unlocked: true });
});
