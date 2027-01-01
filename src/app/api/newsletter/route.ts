import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, rateLimit, readJson, route, visitorKey } from "@/lib/api";
import { db } from "@/lib/db";

const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(320),
  country: z.enum(["US", "CA"]).default("US"),
  consent: z.literal(true, { message: "Please confirm you want to receive LifeVerage updates." }),
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  await rateLimit(`newsletter:${visitorKey(request)}`, 10, 600);
  const { email, country } = await readJson(request, newsletterSchema);
  await db.run(
    `insert into newsletter_subscribers (id, email, country, consent, status) values (?, ?, ?, true, 'active')
     on duplicate key update country = values(country), consent = true, status = 'active'`,
    [randomUUID(), email, country],
  );
  return NextResponse.json({ subscribed: true });
});
