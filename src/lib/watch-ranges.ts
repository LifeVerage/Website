/** Watched parts of a video in seconds, sorted and never overlapping. */
export type Ranges = [number, number][];

export function addRange(ranges: Ranges, from: number, to: number): Ranges {
  const merged: Ranges = [];
  for (const [a, b] of [...ranges, [from, to] as [number, number]].sort((x, y) => x[0] - y[0])) {
    const last = merged.at(-1);
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else merged.push([a, b]);
  }
  return merged;
}

export const totalSeconds = (ranges: Ranges) => Math.round(ranges.reduce((sum, [a, b]) => sum + (b - a), 0) * 100) / 100;
