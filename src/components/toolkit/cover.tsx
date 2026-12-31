import Image from "next/image";
import { cn } from "@/lib/utils";

/** Drawn cover used until an admin sets a thumbnail. The drawing follows the subject in the slug. */
export function ToolkitCover({ seed, thumbnail, className, priority }: { seed: string; thumbnail?: string | null; className?: string; priority?: boolean }) {
  if (thumbnail) {
    const optimisable = /^https:\/\/(i\.ytimg\.com|lh3\.googleusercontent\.com)\//.test(thumbnail);
    return (
      <div className={cn("relative aspect-video overflow-hidden bg-surface", className)}>
        <Image src={thumbnail} alt="" fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-cover" unoptimized={!optimisable} priority={priority} />
      </div>
    );
  }
  const Drawing = /invest|sip|retire|compound|stock|fund/.test(seed) ? Curve : /budget|basic|saving|expense|tax/.test(seed) ? Bars : Strata;
  return (
    <div className={cn("aspect-video overflow-hidden bg-[#141a22] text-[#c9a65b]", className)} aria-hidden>
      <svg viewBox="0 0 320 180" className="size-full" preserveAspectRatio="xMidYMid slice">
        <g stroke="#2b3542">{[36, 72, 108, 144].map((y) => <line key={y} x1="0" x2="320" y1={y} y2={y} />)}</g>
        <Drawing />
      </svg>
    </div>
  );
}

function Bars() {
  const parts = [[92, 40, 22], [80, 44, 30], [86, 30, 38], [70, 38, 46], [66, 32, 56], [60, 30, 64]];
  return parts.map(([a, b, c], i) => {
    const x = 34 + i * 44;
    return (
      <g key={i}>
        <rect x={x} y={166 - a} width="26" height={a} fill="#3a4757" />
        <rect x={x} y={164 - a - b} width="26" height={b} fill="#8faf9b" />
        <rect x={x} y={162 - a - b - c} width="26" height={c} rx="3" fill="currentColor" />
      </g>
    );
  });
}

function Curve() {
  const point = (i: number, growth: number) => `${i * 10},${(160 - 6 * (Math.pow(growth, i) - 1) - i * 0.9).toFixed(1)}`;
  const line = (g: number) => Array.from({ length: 33 }, (_, i) => point(i, g)).join(" ");
  return (
    <>
      <polygon points={`${line(1.095)} 320,180 0,180`} fill="currentColor" opacity="0.14" />
      <polyline points={line(1.05)} fill="none" stroke="#3a4757" strokeWidth="2.5" />
      <polyline points={line(1.075)} fill="none" stroke="#8faf9b" strokeWidth="2.5" />
      <polyline points={line(1.095)} fill="none" stroke="currentColor" strokeWidth="3.5" />
    </>
  );
}

function Strata() {
  const layers = ["#3a4757", "#52637a", "#8faf9b", "#b08f49", "#c9a65b"];
  return layers.map((fill, i) => {
    const y = 150 - i * 26;
    return <path key={fill} d={`M0 ${y} C 70 ${y - 26}, 120 ${y + 18}, 190 ${y - 8} S 290 ${y - 40}, 320 ${y - 30 - i * 5} V ${y + 40} C 290 ${y - 4}, 250 ${y + 26}, 190 ${y + 18} S 70 ${y + 4}, 0 ${y + 26} Z`} fill={fill} opacity={0.92} />;
  });
}
