"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiRequest } from "@/lib/client-api";
import { SaveBar, SelectField, SwitchField, TextField, useSave } from "./form";

export type AdminToolkit = { id: string; title: string; slug: string; description: string; video_id: string | null; unlock_rule: string; is_published: boolean };

const slugify = (text: string) => text.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-$/, "");

export function ToolkitForm({ toolkit, videos }: { toolkit?: AdminToolkit; videos: { id: string; title: string }[] }) {
  const router = useRouter();
  const { busy, setBusy, error, setError, save } = useSave();
  const [slugEdited, setSlugEdited] = useState(Boolean(toolkit));
  const [form, setForm] = useState({
    title: toolkit?.title ?? "",
    slug: toolkit?.slug ?? "",
    description: toolkit?.description ?? "",
    video_id: toolkit?.video_id ?? "none",
    unlock_rule: toolkit?.unlock_rule ?? "signed_in",
    is_published: toolkit?.is_published ?? false,
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = { ...form, video_id: form.video_id === "none" ? null : form.video_id };
    if (toolkit) return void (await save(`/api/admin/toolkits/${toolkit.id}`, "PATCH", body));
    setBusy(true);
    const result = await apiRequest<{ toolkit: { id: string } }>("/api/admin/toolkits", { method: "POST", body });
    setBusy(false);
    if (!result.ok) return setError(result.message);
    toast.success("Toolkit created. Now add its files.");
    router.push(`/admin/toolkits/${result.data.toolkit.id}`);
  }

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-5">
      <TextField label="Title" value={form.title} onValue={(title) => set({ title, ...(!slugEdited && { slug: slugify(title) }) })} maxLength={160} required />
      <TextField label="URL slug" hint={toolkit ? `Page address: /toolkit/${form.slug}. Links in your video descriptions stop working if you change it.` : `Page address: /toolkit/${form.slug || "your-slug"}`} value={form.slug} onValue={(slug) => { setSlugEdited(true); set({ slug }); }} maxLength={80} required />
      <TextField label="Description" multiline={4} value={form.description} onValue={(description) => set({ description })} maxLength={5000} />
      <SelectField label="Video" hint="Each video belongs to one toolkit. Videos already in use are not listed." value={form.video_id} onValue={(video_id) => set({ video_id })} options={[{ value: "none", label: "No video" }, ...videos.map((v) => ({ value: v.id, label: v.title }))]} />
      <SelectField
        label="How the files unlock"
        value={form.unlock_rule}
        onValue={(unlock_rule) => set({ unlock_rule })}
        options={[
          { value: "signed_in", label: "As soon as the visitor signs in" },
          { value: "lead_youtube", label: "After submitting Name, Email, Phone + verified YouTube subscription" },
          { value: "milestone", label: "After watching 50% of the video (and passing the quiz, if on)" },
        ]}
        hint={form.unlock_rule === "milestone" ? <>YouTube&apos;s rules forbid rewarding people for watching a video, and this option may count as that. Please read the <a className="link" href="https://developers.google.com/youtube/terms/developer-policies-guide" target="_blank" rel="noopener noreferrer">developer policy guide</a> before publishing. Unlocking by sign-in avoids the question.</> : "Progress is still tracked and shown, but it is not needed for the files."}
      />
      <SwitchField label="Published" hint="Drafts can only be opened by admins." checked={form.is_published} onChecked={(is_published) => set({ is_published })} />
      <SaveBar busy={busy} error={error} label={toolkit ? "Save toolkit" : "Create toolkit"} />
    </form>
  );
}
