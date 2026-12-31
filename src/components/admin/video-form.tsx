"use client";

import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { formatClock } from "@/lib/format";
import { loadYouTubeApi } from "@/lib/youtube/player-api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SaveBar, SwitchField, TextField, useSave } from "./form";

export type AdminVideo = { id: string; youtube_video_id: string; title: string; description: string; thumbnail_url: string | null; duration_seconds: number; is_published: boolean };
type Details = { youtube_video_id: string; title: string; description: string | null; duration_seconds: number | null; thumbnail_url: string; embeddable: boolean };

/** "22:24", "1:02:10" or plain seconds. */
function parseDuration(text: string): number | null {
  if (!/^\d+(:\d{1,2}){0,2}$/.test(text.trim())) return null;
  return text.trim().split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

export function VideoDialog({ video, children }: { video?: AdminVideo; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">{video ? "Edit video" : "Add a YouTube video"}</DialogTitle>
          <DialogDescription>{video ? "Changing the video ID keeps existing learner progress, so add a new video if the content is different." : "Paste the link and fetch the details, then check them."}</DialogDescription>
        </DialogHeader>
        {open && <VideoForm video={video} onSaved={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function VideoForm({ video, onSaved }: { video?: AdminVideo; onSaved: () => void }) {
  const { busy, error, setError, save } = useSave(onSaved);
  const probe = useRef<HTMLDivElement>(null);
  const [fetching, setFetching] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [form, setForm] = useState({
    link: video?.youtube_video_id ?? "",
    title: video?.title ?? "",
    description: video?.description ?? "",
    thumbnail_url: video?.thumbnail_url ?? "",
    duration: video ? formatClock(video.duration_seconds) : "",
    is_published: video?.is_published ?? false,
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function readDuration(id: string): Promise<number | null> {
    try {
      const YT = await loadYouTubeApi();
      const target = document.createElement("div");
      probe.current?.replaceChildren(target);
      return await new Promise((resolve) => {
        const timer = setTimeout(() => resolve(null), 8000);
        const player = new YT.Player(target, {
          videoId: id,
          host: "https://www.youtube-nocookie.com",
          playerVars: { origin: window.location.origin },
          events: {
            onReady: () => { clearTimeout(timer); const d = Math.round(player.getDuration()); player.destroy(); resolve(d || null); },
            onError: () => { clearTimeout(timer); resolve(null); },
          },
        });
      });
    } catch {
      return null;
    }
  }

  async function fetchDetails() {
    setFetching(true);
    setNote(null);
    setError(null);
    const result = await apiRequest<Details>(`/api/admin/videos/lookup?video=${encodeURIComponent(form.link)}`);
    if (!result.ok) {
      setFetching(false);
      return setError(result.message);
    }
    const d = result.data;
    const duration = d.duration_seconds ?? (await readDuration(d.youtube_video_id));
    set({ link: d.youtube_video_id, title: d.title, thumbnail_url: d.thumbnail_url, ...(d.description !== null && { description: d.description }), ...(duration && { duration: formatClock(duration) }) });
    setNote(!d.embeddable ? "YouTube does not allow this video to be embedded. Turn on embedding in YouTube Studio first." : duration ? "Details fetched from YouTube. Please check them." : "Title fetched. Please enter the duration as shown on YouTube.");
    setFetching(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const duration_seconds = parseDuration(form.duration);
    if (!duration_seconds) return setError("Enter the duration as minutes:seconds, for example 22:24.");
    await save(video ? `/api/admin/videos/${video.id}` : "/api/admin/videos", video ? "PATCH" : "POST", {
      youtube_video_id: form.link, title: form.title, description: form.description, thumbnail_url: form.thumbnail_url, duration_seconds, is_published: form.is_published,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <TextField label="YouTube link or video ID" value={form.link} onValue={(link) => set({ link })} required />
      <Button type="button" variant="outline" onClick={fetchDetails} disabled={fetching || !form.link}>{fetching && <Loader2 className="animate-spin" />} Fetch details</Button>
      {note && <p role="status" className="text-sm text-muted-foreground">{note}</p>}
      <TextField label="Title" value={form.title} onValue={(title) => set({ title })} maxLength={200} required />
      <TextField label="Description" multiline={4} value={form.description} onValue={(description) => set({ description })} maxLength={5000} />
      <TextField label="Duration" hint="Minutes:seconds. The 50% milestone is calculated from this, so it must match YouTube." value={form.duration} onValue={(duration) => set({ duration })} placeholder="22:24" required />
      <TextField label="Thumbnail link" hint="Leave empty to use the picture from YouTube." value={form.thumbnail_url} onValue={(thumbnail_url) => set({ thumbnail_url })} placeholder="https://" />
      <SwitchField label="Published" hint="Visitors can only play published videos." checked={form.is_published} onChecked={(is_published) => set({ is_published })} />
      <div ref={probe} aria-hidden className="pointer-events-none absolute size-px overflow-hidden opacity-0" />
      <SaveBar busy={busy} error={error} />
    </form>
  );
}
