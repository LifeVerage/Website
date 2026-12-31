import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import type { Toolkit } from "@/lib/queries";
import { formatClock } from "@/lib/format";
import { ToolkitCover } from "./cover";

export function ToolkitCard({ toolkit, footer }: { toolkit: Toolkit; footer?: React.ReactNode }) {
  const count = toolkit.resources.length;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border bg-card shadow-card transition-colors focus-within:border-ring hover:border-input">
      <ToolkitCover seed={toolkit.slug} thumbnail={toolkit.video?.thumbnail_url} />
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl">
          <Link href={`/toolkit/${toolkit.slug}`} className="outline-none after:absolute after:inset-0">{toolkit.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{toolkit.description}</p>
        {toolkit.video && (
          <p className="mt-4 flex items-center gap-2 text-sm">
            <Play aria-hidden className="size-3.5 shrink-0 text-brass" />
            <span className="truncate">{toolkit.video.title}</span>
            <span className="nums ml-auto shrink-0 text-muted-foreground">{formatClock(toolkit.video.duration_seconds)}</span>
          </p>
        )}
        <div className="mt-auto flex items-center justify-between pt-5 text-sm">
          {footer ?? <span className="text-muted-foreground">{count} {count === 1 ? "resource" : "resources"}</span>}
          <span aria-hidden className="flex items-center gap-1.5 font-medium text-brass">
            View Toolkit <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </article>
  );
}
