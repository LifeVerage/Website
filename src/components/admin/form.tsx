"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/client-api";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export function TextField({ label, hint, multiline, onValue, ...props }: { label: string; hint?: React.ReactNode; multiline?: number; onValue: (value: string) => void } & Omit<React.ComponentProps<"input">, "onChange">) {
  const id = useId();
  const shared = { id, "aria-describedby": hint ? `${id}-hint` : undefined, onChange: (e: { target: { value: string } }) => onValue(e.target.value) };
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? <Textarea {...shared} rows={multiline} value={props.value} maxLength={props.maxLength} placeholder={props.placeholder} /> : <Input {...shared} {...props} />}
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SelectField({ label, hint, value, onValue, options }: { label: string; hint?: React.ReactNode; value: string; onValue: (value: string) => void; options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onValue}>
        <SelectTrigger id={id} className="w-full"><SelectValue placeholder="Choose" /></SelectTrigger>
        <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
      </Select>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SwitchField({ label, hint, checked, onChecked }: { label: string; hint?: string; checked: boolean; onChecked: (value: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-6">
      <div><Label htmlFor={id}>{label}</Label>{hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}</div>
      <Switch id={id} checked={checked} onCheckedChange={onChecked} />
    </div>
  );
}

export function SaveBar({ busy, error, label = "Save" }: { busy: boolean; error: string | null; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-4 border-t pt-5">
      <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />} {label}</Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

/** Submits JSON, shows the server's message on failure and refreshes server data on success. */
export function useSave(onSaved?: () => void) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save(path: string, method: string, body: unknown, done = "Saved") {
    setBusy(true);
    setError(null);
    const result = await apiRequest(path, { method, body });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return false;
    }
    toast.success(done);
    onSaved?.();
    router.refresh();
    return true;
  }
  return { busy, setBusy, error, setError, save };
}

export function DeleteButton({ path, what, warning, onDeleted }: { path: string; what: string; warning: string; onDeleted?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    const result = await apiRequest(path, { method: "DELETE" });
    setBusy(false);
    if (!result.ok) return void toast.error(result.message);
    toast.success("Deleted");
    if (onDeleted) router.push(onDeleted);
    router.refresh();
  }
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild><Button variant="ghost" size="sm" disabled={busy} aria-label={`Delete ${what}`}><Trash2 /> Delete</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{what}”?</AlertDialogTitle>
          <AlertDialogDescription>{warning} This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={remove}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
