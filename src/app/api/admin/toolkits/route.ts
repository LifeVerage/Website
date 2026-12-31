import { NextResponse } from "next/server";
import { readJson, requireAdminApi, route, throwDbError } from "@/lib/api";
import { toolkitSchema } from "@/lib/validation";

export const POST = route(async (request) => {
  const { supabase } = await requireAdminApi(request);
  const input = await readJson(request, toolkitSchema);
  const { data, error } = await supabase.from("toolkits").insert(input).select().single();
  if (error) throwDbError(error);
  return NextResponse.json({ toolkit: data }, { status: 201 });
});
