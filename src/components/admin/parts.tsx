import { cn } from "@/lib/utils";

export function AdminHeader({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl">{title}</h1>
        {children && <p className="mt-1.5 text-sm text-muted-foreground">{children}</p>}
      </div>
      {action}
    </header>
  );
}

export function Status({ on, yes = "Published", no = "Draft" }: { on: boolean; yes?: string; no?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
      <span aria-hidden className={cn("size-2 rounded-full", on ? "bg-success" : "border border-muted-foreground")} />
      {on ? yes : no}
    </span>
  );
}
