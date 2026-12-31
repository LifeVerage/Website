"use client";

import { useActionState } from "react";
import { updateProfile } from "@/app/actions";
import { SubmitButton } from "@/components/site/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function ProfileForm({ name, email, emailUpdates }: { name: string; email: string; emailUpdates: boolean }) {
  const [state, action] = useActionState(updateProfile, null);
  return (
    <form action={action} className="max-w-md space-y-6">
      <div className="space-y-2">
        <Label htmlFor="full_name">Name</Label>
        <Input id="full_name" name="full_name" defaultValue={name} maxLength={120} autoComplete="name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={email} readOnly aria-describedby="email-note" className="text-muted-foreground" />
        <p id="email-note" className="text-xs text-muted-foreground">This comes from your Google account.</p>
      </div>
      <div className="flex items-start justify-between gap-6">
        <div>
          <Label htmlFor="email_updates">Email me about new toolkits</Label>
          <p className="mt-1 text-xs text-muted-foreground">Off unless you turn it on.</p>
        </div>
        <Switch id="email_updates" name="email_updates" defaultChecked={emailUpdates} />
      </div>
      <div className="flex items-center gap-4">
        <SubmitButton>Save</SubmitButton>
        {state && <p role="status" className={state.ok ? "text-sm text-success" : "text-sm text-destructive"}>{state.message}</p>}
      </div>
    </form>
  );
}
