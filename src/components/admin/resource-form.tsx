"use client";

import { useId, useState } from "react";
import type { Resource } from "@/lib/queries";
import { apiRequest } from "@/lib/client-api";
import { CATEGORIES, FILE_TYPES, MAX_FILE_BYTES } from "@/lib/constants";
import { formatBytes } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SaveBar, SelectField, TextField, useSave } from "./form";

type Props = { resource?: Resource; toolkits: { id: string; title: string }[]; toolkitId?: string };

export function ResourceDialog({ children, ...props }: Props & { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">{props.resource ? "Edit file" : "Add a file"}</DialogTitle>
          <DialogDescription>Files are stored privately. Only learners who unlocked the toolkit can download them.</DialogDescription>
        </DialogHeader>
        {open && <ResourceForm {...props} onSaved={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function ResourceForm({ resource, toolkits, toolkitId, onSaved }: Props & { onSaved: () => void }) {
  const fileId = useId();
  const { busy, setBusy, error, setError, save } = useSave(onSaved);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    title: resource?.title ?? "",
    description: resource?.description ?? "",
    preview: resource?.preview_points.join("\n") ?? "",
    category: resource?.category ?? "",
    toolkit_id: resource?.toolkit_id ?? toolkitId ?? "",
    thumbnail_url: resource?.thumbnail_url ?? "",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function upload(chosen: File): Promise<string | null> {
    const ticket = await apiRequest<{ path: string; token: string }>("/api/admin/resources/upload-url", { method: "POST", body: { file_name: chosen.name, file_size: chosen.size } });
    if (!ticket.ok) {
      setError(ticket.message);
      return null;
    }
    const { error } = await createClient().storage.from("toolkit-resources").uploadToSignedUrl(ticket.data.path, ticket.data.token, chosen);
    if (error) {
      setError(`The upload failed: ${error.message}`);
      return null;
    }
    return ticket.data.path;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!resource && !file) return setError("Choose a file.");
    if (!form.toolkit_id) return setError("Choose a toolkit.");
    if (!form.category) return setError("Choose a category.");
    if (file && file.size > MAX_FILE_BYTES) return setError("The file is larger than 25 MB.");
    setError(null);
    setBusy(true);
    const upload_path = file ? await upload(file) : undefined;
    setBusy(false);
    if (upload_path === null) return;
    const { preview, ...rest } = form;
    await save(resource ? `/api/admin/resources/${resource.id}` : "/api/admin/resources", resource ? "PATCH" : "POST", {
      ...rest,
      preview_points: preview.split("\n").map((l) => l.trim()).filter(Boolean),
      ...(upload_path && { upload_path }),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor={fileId}>{resource ? "Replace the file (optional)" : "File"}</Label>
        <Input id={fileId} type="file" accept={FILE_TYPES.map((t) => `.${t}`).join(",")} onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-describedby={`${fileId}-hint`} />
        <p id={`${fileId}-hint`} className="text-xs text-muted-foreground">
          {resource && `Now: ${resource.file_type.toUpperCase()}, ${formatBytes(resource.file_size)}. `}Excel, PDF, CSV, Word or ZIP, up to 25 MB.
        </p>
      </div>
      <TextField label="Title" hint="Also used as the download file name." value={form.title} onValue={(title) => set({ title })} maxLength={160} required />
      <TextField label="Description" multiline={3} value={form.description} onValue={(description) => set({ description })} maxLength={2000} />
      <TextField label="What is inside" hint="One point per line. Visitors see this in the preview before unlocking." multiline={4} value={form.preview} onValue={(preview) => set({ preview })} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Category" value={form.category} onValue={(category) => set({ category })} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
        <SelectField label="Toolkit" value={form.toolkit_id} onValue={(toolkit_id) => set({ toolkit_id })} options={toolkits.map((t) => ({ value: t.id, label: t.title }))} />
      </div>
      <TextField label="Thumbnail link (optional)" value={form.thumbnail_url} onValue={(thumbnail_url) => set({ thumbnail_url })} placeholder="https://" />
      <SaveBar busy={busy} error={error} label={resource ? "Save file" : "Upload file"} />
    </form>
  );
}
