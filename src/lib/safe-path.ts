/** Accepts only same-site relative paths, so ?next= cannot redirect to another website. */
export function safePath(value: string | null | undefined, fallback = "/dashboard") {
  if (!value || !value.startsWith("/") || /[\\\u0000-\u001f]/.test(value)) return fallback;
  try {
    const url = new URL(value, "http://site.invalid");
    if (url.origin !== "http://site.invalid") return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
