"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Download, Eye, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import type { Resource } from "@/lib/queries";
import { apiRequest } from "@/lib/client-api";
import { FILE_LABEL } from "@/lib/constants";
import { formatBytes, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const TINT: Record<string, string> = {
  xlsx: "bg-[#1d6f42]", xls: "bg-[#1d6f42]", csv: "bg-[#3d6b55]", pdf: "bg-[#a63a32]", docx: "bg-[#2b579a]", zip: "bg-[#6b5a2e]",
};

export const FileBadge = ({ type }: { type: string }) => (
  <span aria-hidden className={cn("flex h-12 w-10 shrink-0 items-end justify-center rounded-[3px] rounded-tr-[12px] pb-1.5 text-[10px] font-bold text-white uppercase", TINT[type] ?? "bg-[#465364]")}>
    {type}
  </span>
);

export function DownloadButton({ id, title, size = "default", variant = "default" }: { id: string; title: string; size?: "default" | "sm"; variant?: "default" | "outline" }) {
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    const result = await apiRequest<{ url: string }>(`/api/resources/${id}/download`);
    setBusy(false);
    if (!result.ok) return void toast.error(result.message);
    window.location.assign(result.data.url);
  }
  return (
    <Button size={size} variant={variant} onClick={download} disabled={busy} aria-label={`Download ${title}`}>
      {busy ? <Loader2 className="animate-spin" /> : <Download />} Download
    </Button>
  );
}

export function ResourceRow({ resource: r, unlocked, limitReached = false, toolkit }: { resource: Resource; unlocked: boolean; limitReached?: boolean; toolkit?: { title: string; slug: string } }) {
  const facts = `${FILE_LABEL[r.file_type]}, ${formatBytes(r.file_size)}`;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-4 border-b py-5 sm:flex-nowrap">
      {r.thumbnail_url ? (
        <Image src={r.thumbnail_url} alt="" width={64} height={48} unoptimized className="h-12 w-16 shrink-0 rounded-md object-cover" />
      ) : <FileBadge type={r.file_type} />}
      <div className="min-w-0 flex-1 basis-56">
        <h3 className="text-base">{r.title}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">{r.description}</p>
        <p className="nums mt-1.5 text-xs text-muted-foreground">
          {facts} · {r.category} · Updated {formatDate(r.updated_at)}
          {toolkit && <> · <Link href={`/toolkit/${toolkit.slug}`} className="link">{toolkit.title}</Link></>}
        </p>
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" aria-label={`Preview ${r.title}`}><Eye /> Preview</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="pr-6 text-xl">{r.title}</DialogTitle>
              <DialogDescription>{r.description}</DialogDescription>
            </DialogHeader>
            {r.preview_points.length > 0 && (
              <div>
                <h4 className="font-display text-sm font-semibold">What is inside</h4>
                <ul className="mt-2 space-y-2 text-sm">
                  {r.preview_points.map((point) => (
                    <li key={point} className="flex gap-2.5"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-sage" />{point}</li>
                  ))}
                </ul>
              </div>
            )}
            <dl className="nums grid grid-cols-2 gap-x-6 gap-y-2 border-t pt-4 text-sm">
              {[["File type", FILE_LABEL[r.file_type]], ["File size", formatBytes(r.file_size)], ["Category", r.category], ["Added", formatDate(r.created_at)], ["Last updated", formatDate(r.updated_at)]].map(([k, v]) => (
                <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
            <div className="flex justify-end">
              {limitReached ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Lock aria-hidden className="size-4" /> One free toolkit per member
                </p>
              ) : unlocked ? (
                <DownloadButton id={r.id} title={r.title} />
              ) : (
                <LockedNote slug={toolkit?.slug} />
              )}
            </div>
          </DialogContent>
        </Dialog>
        {limitReached ? null : unlocked ? <DownloadButton id={r.id} title={r.title} /> : (
          <Button asChild={Boolean(toolkit)} variant="ghost" disabled={!toolkit} className="text-muted-foreground">
            {toolkit ? <Link href={`/toolkit/${toolkit.slug}`} aria-label={`Unlock ${r.title}`}><Lock /> Unlock</Link> : <span><Lock className="inline" /> Locked</span>}
          </Button>
        )}
      </div>
    </li>
  );
}

const LockedNote = ({ slug }: { slug?: string }) => (
  <p className="flex items-center gap-2 text-sm text-muted-foreground">
    <Lock aria-hidden className="size-4" />
    {slug ? <Link href={`/toolkit/${slug}`} className="link">Open the toolkit to unlock this file</Link> : "Unlocks with this toolkit"}
  </p>
);
