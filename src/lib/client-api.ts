export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; code: string; message: string };

/** fetch() that never throws, so callers only handle one shape of failure. */
export async function apiRequest<T = unknown>(path: string, options: { method?: string; body?: unknown; file?: File; keepalive?: boolean } = {}): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      method: options.method ?? "GET",
      headers: { accept: "application/json", ...(options.body !== undefined && { "content-type": "application/json" }), ...(options.file && { "content-type": "application/octet-stream" }) },
      body: options.file ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
      keepalive: options.keepalive,
      cache: "no-store",
    });
    const data = await response.json().catch(() => null);
    if (response.ok) return { ok: true, data: data as T };
    return { ok: false, status: response.status, code: data?.error ?? "error", message: data?.message ?? "Something went wrong. Please try again." };
  } catch {
    return { ok: false, status: 0, code: "network", message: "You appear to be offline. Check your connection and try again." };
  }
}
