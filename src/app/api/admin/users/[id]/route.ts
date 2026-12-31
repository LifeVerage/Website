import { NextResponse } from "next/server";
import { setAccess, setAccount } from "@/lib/admin-data";
import { type IdContext, readId, readJson, requireAdminApi, route } from "@/lib/api";
import { userUpdateSchema } from "@/lib/validation";

export const PATCH = route<IdContext>(async (request, context) => {
  const admin = await requireAdminApi(request);
  const id = await readId(context);
  const input = await readJson(request, userUpdateSchema);
  if (input.role) await setAccount(admin.id, id, { role: input.role });
  else if (input.account_status) await setAccount(admin.id, id, { account_status: input.account_status });
  else if (input.grant_toolkit_id) await setAccess(admin.id, id, input.grant_toolkit_id, true);
  else await setAccess(admin.id, id, input.revoke_toolkit_id!, false);
  return NextResponse.json({ ok: true });
});
