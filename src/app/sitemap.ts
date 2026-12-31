import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { CALCULATORS } from "@/lib/calculator-info";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/toolkits", "/calculators", "/about", "/contact", "/privacy", "/terms", "/cookies", "/disclaimer", ...CALCULATORS.map((c) => `/calculators/${c.slug}`)];
  const entries: MetadataRoute.Sitemap = pages.map((path) => ({ url: publicEnv.siteUrl + path }));
  if (isSupabaseConfigured) {
    const supabase = createClient(publicEnv.supabaseUrl!, publicEnv.supabaseKey!, { auth: { persistSession: false } });
    const { data } = await supabase.from("toolkits").select("slug, updated_at").eq("is_published", true);
    for (const t of data ?? []) entries.push({ url: `${publicEnv.siteUrl}/toolkit/${t.slug}`, lastModified: t.updated_at });
  }
  return entries;
}
