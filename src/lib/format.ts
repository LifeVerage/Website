const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("en-US");

export const formatINR = (value: number) => inr.format(Object.is(Math.round(value), -0) ? 0 : Math.round(value));
export const formatCurrency = (value: number) => usd.format(Object.is(Math.round(value), -0) ? 0 : Math.round(value));
export const formatNumber = (value: number) => number.format(value);

/** ₹12.5 L, ₹3.2 Cr: kept for backwards compatibility and unit tests. */
export function formatINRShort(value: number) {
  const abs = Math.abs(value);
  const short = (n: number, unit: string) => `₹${n.toFixed(Math.abs(n) >= 100 ? 0 : 1).replace(/\.0$/, "")} ${unit}`;
  if (abs >= 1e7) return short(value / 1e7, "Cr");
  if (abs >= 1e5) return short(value / 1e5, "L");
  if (abs >= 1e3) return short(value / 1e3, "K");
  return `₹${Math.round(value)}`;
}

/** $12.5K, $3.2M: compact USD/CAD formatting for chart axes. */
export function formatCurrencyShort(value: number) {
  const abs = Math.abs(value);
  const short = (n: number, unit: string) => `$${n.toFixed(Math.abs(n) >= 100 ? 0 : 1).replace(/\.0$/, "")}${unit}`;
  if (abs >= 1e9) return short(value / 1e9, "B");
  if (abs >= 1e6) return short(value / 1e6, "M");
  if (abs >= 1e3) return short(value / 1e3, "K");
  return `$${Math.round(value)}`;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${rest}` : `${m}:${rest}`;
}

export function formatMonths(months: number) {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [];
  if (years) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (rest || !years) parts.push(`${rest} ${rest === 1 ? "month" : "months"}`);
  return parts.join(" ");
}
