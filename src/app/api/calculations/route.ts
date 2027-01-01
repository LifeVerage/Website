import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, assertSameOrigin, rateLimit, readJson, requireUser, route } from "@/lib/api";
import { db } from "@/lib/db";

const createSchema = z.object({
  calculator_slug: z.string().trim().min(1).max(60),
  country: z.enum(["US", "CA"]).default("US"),
  label: z.string().trim().min(1).max(140),
  inputs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
  outputs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
});

export const GET = route(async () => {
  const user = await requireUser();
  const rows = await db.rows<{
    id: string;
    calculator_slug: string;
    country: string;
    label: string;
    inputs_json: string;
    outputs_json: string;
    created_at: string;
  }>("select id, calculator_slug, country, label, inputs_json, outputs_json, created_at from saved_calculations where user_id = ? order by created_at desc limit 50", [user.id]);
  return NextResponse.json({
    calculations: rows.map((r) => ({
      id: r.id,
      calculator_slug: r.calculator_slug,
      country: r.country,
      label: r.label,
      inputs: JSON.parse(r.inputs_json),
      outputs: JSON.parse(r.outputs_json),
      created_at: r.created_at,
    })),
  });
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  await rateLimit(`save-calc:${user.id}`, 30, 600);
  const body = await readJson(request, createSchema);
  const id = randomUUID();
  await db.run(
    "insert into saved_calculations (id, user_id, calculator_slug, country, label, inputs_json, outputs_json) values (?, ?, ?, ?, ?, ?, ?)",
    [id, user.id, body.calculator_slug, body.country, body.label, JSON.stringify(body.inputs), JSON.stringify(body.outputs)],
  );
  return NextResponse.json({ id }, { status: 201 });
});

export const DELETE = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !z.uuid().safeParse(id).success) throw new ApiError(400, "invalid_id", "Invalid calculation ID.");
  await db.run("delete from saved_calculations where id = ? and user_id = ?", [id, user.id]);
  return NextResponse.json({ deleted: true });
});
