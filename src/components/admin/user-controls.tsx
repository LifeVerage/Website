"use client";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useSave } from "./form";

function Confirm({ trigger, title, text, action, onConfirm, busy }: { trigger: string; title: string; text: string; action: string; onConfirm: () => void; busy: boolean }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild><Button variant="outline" disabled={busy}>{trigger}</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>{title}</AlertDialogTitle><AlertDialogDescription>{text}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={onConfirm}>{action}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function AccountControls({ id, role, status }: { id: string; role: string; status: string }) {
  const { busy, error, save } = useSave();
  const patch = (body: object) => void save(`/api/admin/users/${id}`, "PATCH", body);
  return (
    <div className="flex flex-wrap items-center gap-3">
      {status === "active"
        ? <Confirm busy={busy} trigger="Suspend account" title="Suspend this account?" text="They lose access to files and progress until you restore the account. Nothing is deleted." action="Suspend" onConfirm={() => patch({ account_status: "suspended" })} />
        : <Button variant="outline" disabled={busy} onClick={() => patch({ account_status: "active" })}>Restore account</Button>}
      {role === "admin"
        ? <Confirm busy={busy} trigger="Remove admin role" title="Remove the admin role?" text="They will no longer be able to open the admin area." action="Remove" onConfirm={() => patch({ role: "user" })} />
        : <Confirm busy={busy} trigger="Make admin" title="Make this person an admin?" text="Admins can see every user, change all content and delete files." action="Make admin" onConfirm={() => patch({ role: "admin" })} />}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function GrantButton({ userId, toolkitId, title, active }: { userId: string; toolkitId: string; title: string; active: boolean }) {
  const { busy, error, save } = useSave();
  return (
    <div className="flex items-center justify-end gap-3">
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      <Button variant="outline" size="sm" disabled={busy} aria-label={`${active ? "Revoke access to" : "Give access to"} ${title}`} onClick={() => void save(`/api/admin/users/${userId}`, "PATCH", active ? { revoke_toolkit_id: toolkitId } : { grant_toolkit_id: toolkitId }, active ? "Access revoked" : "Access given")}>
        {active ? "Revoke" : "Give access"}
      </Button>
    </div>
  );
}
