import { NextResponse } from "next/server";
import { deleteItem, updateItem } from "@/lib/admin-data";
import { type IdContext, readId, readJson, requireAdminApi, route } from "@/lib/api";
import { removeStored } from "@/lib/storage";
import { toolkitSchema } from "@/lib/validation";

export const PATCH = route<IdContext>(async (request, context) => {
  const admin = await requireAdminApi(request);
  const { after } = await updateItem(admin.id, "toolkits", await readId(context), await readJson(request, toolkitSchema));
  return NextResponse.json({ toolkit: after });
});

export const DELETE = route<IdContext>(async (request, context) => {
  const admin = await requireAdminApi(request);
  await removeStored(await deleteItem(admin.id, "toolkits", await readId(context)));
  return NextResponse.json({ ok: true });
});
