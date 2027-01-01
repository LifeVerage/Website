import Image from "next/image";
import { cn } from "@/lib/utils";

/** The LifeVerage shield emblem PNG. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <Image
      src="/images/logo.png"
      alt="LifeVerage"
      width={477}
      height={512}
      className={cn("h-9 w-auto shrink-0 object-contain", className)}
      priority
    />
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight">
      <LogoMark className="h-10" />
      LifeVerage
    </span>
  );
}
