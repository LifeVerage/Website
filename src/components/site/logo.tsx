import { cn } from "@/lib/utils";

/** The channel's LV monogram: the V rises into an arrow. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="172 62 538 613" fill="currentColor" aria-hidden className={cn("h-6 w-auto", className)}>
      <path d="M172 325l73 112v165h113l44 73H172z" />
      <path d="M172 262h88l187 278 128-203h-78l43-75h170L447 675z" />
      <path className="text-brass" d="M400 62l105 170h-68v231l-75-105V232h-67z" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight">
      <LogoMark />
      LifeVerage
    </span>
  );
}
