import Link from "next/link";
import { Check } from "lucide-react";
import type { DownloadLog, Progress } from "@/lib/dashboard";
import type { Toolkit } from "@/lib/queries";
import { formatClock, formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DownloadButton, FileBadge } from "@/components/toolkit/resource-row";

export function Stats({ items }: { items: { label: string; value: number }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col-reverse justify-end bg-card p-5">
          <dt className="mt-1 text-sm text-muted-foreground">{item.label}</dt>
          <dd className="nums font-display text-3xl font-bold tracking-tight">{formatNumber(item.value)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function LearningRow({ toolkit, progress, quizStatus }: { toolkit: Toolkit; progress: Progress; quizStatus?: string }) {
  const percent = Number(progress.progress_percentage);
  return (
    <li className="border-b py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-base"><Link href={`/toolkit/${toolkit.slug}`} className="hover:text-brass">{toolkit.video!.title}</Link></h3>
        <p className="nums text-sm text-muted-foreground">{formatClock(Number(progress.valid_watched_seconds))} of {formatClock(toolkit.video!.duration_seconds)}</p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface ring-1 ring-border" role="progressbar" aria-label={`Progress in ${toolkit.video!.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}>
        <div className={cn("h-full rounded-full", progress.milestone_completed ? "bg-success" : "bg-primary")} style={{ width: `${percent}%` }} />
      </div>
      <p className="nums mt-2 flex flex-wrap gap-x-5 text-sm text-muted-foreground">
        <span>{Math.round(percent)}% watched</span>
        {progress.milestone_completed ? <span className="flex items-center gap-1 text-success"><Check aria-hidden className="size-4" /> Milestone complete</span> : <span>Milestone at 50%</span>}
        {quizStatus && <span>{quizStatus}</span>}
      </p>
    </li>
  );
}

export function DownloadList({ downloads, unlockedIds }: { downloads: DownloadLog[]; unlockedIds: string[] }) {
  return (
    <ul className="border-t">
      {downloads.map((d) => d.resource && (
        <li key={d.id} className="flex items-center gap-4 border-b py-4">
          <FileBadge type={d.resource.file_type} />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{d.resource.title}</p>
            <p className="nums text-sm text-muted-foreground">{formatDate(d.downloaded_at)}</p>
          </div>
          {unlockedIds.includes(d.resource.toolkit_id) && <DownloadButton id={d.resource.id} title={d.resource.title} size="sm" />}
        </li>
      ))}
    </ul>
  );
}
