import { NextResponse } from "next/server";
import { ApiError, type IdContext, readId, readJson, requireAdminApi, route, throwDbError } from "@/lib/api";
import { userUpdateSchema } from "@/lib/validation";

export const PATCH = route<IdContext>(async (request, context) => {
  const { profile, supabase } = await requireAdminApi(request);
  const id = await readId(context);
  const input = await readJson(request, userUpdateSchema);

  if (input.role || input.account_status) {
    if (id === profile.id) throw new ApiError(400, "own_account", "You cannot change your own role or status. Ask another admin.");
    const change = input.role ? { role: input.role } : { account_status: input.account_status };
    const { error } = await supabase.from("profiles").update(change).eq("id", id).select("id").single();
    if (error) throwDbError(error);
  } else if (input.grant_toolkit_id) {
    const { error } = await supabase
      .from("access_grants")
      .upsert({ user_id: id, toolkit_id: input.grant_toolkit_id, grant_reason: "admin", expires_at: null }, { onConflict: "user_id,toolkit_id" })
      .select("id")
      .single();
    if (error) throwDbError(error);
  } else {
    const { error } = await supabase
      .from("access_grants")
      .update({ expires_at: new Date(Date.now() - 1000).toISOString() })
      .eq("user_id", id)
      .eq("toolkit_id", input.revoke_toolkit_id!)
      .select("id")
      .single();
    if (error) throwDbError(error);
  }
  return NextResponse.json({ ok: true });
});
