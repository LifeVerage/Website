"use client";

import { useEffect } from "react";
import { apiRequest } from "@/lib/client-api";

/** Counts one anonymous page view per toolkit per browser session. */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `lv-view-${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    void apiRequest(`/api/toolkits/${slug}`, { method: "POST" });
  }, [slug]);
  return null;
}
