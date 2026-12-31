import { NextResponse } from "next/server";
import { createItem } from "@/lib/admin-data";
import { readJson, requireAdminApi, route } from "@/lib/api";
import { toolkitSchema } from "@/lib/validation";

export const POST = route(async (request) => {
  const admin = await requireAdminApi(request);
  const toolkit = await createItem(admin.id, "toolkits", await readJson(request, toolkitSchema));
  return NextResponse.json({ toolkit }, { status: 201 });
});
