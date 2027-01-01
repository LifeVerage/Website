import type { MetadataRoute } from "next";
import { CALCULATORS } from "@/lib/calculator-info";
import { db } from "@/lib/db";
import { publicEnv } from "@/lib/env";
import { isDatabaseConfigured } from "@/lib/env.server";

export const dynamic = "force-dynamic"; // the database is not available while the site is being built

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/usa", "/canada", "/toolkits", "/calculators", "/ask-marcus", "/about", "/contact", "/privacy", "/terms", "/cookies", "/disclaimer", ...CALCULATORS.map((c) => `/calculators/${c.slug}`)];
  const entries: MetadataRoute.Sitemap = pages.map((path) => ({ url: publicEnv.siteUrl + path }));
  if (isDatabaseConfigured) {
    for (const t of await db.rows<{ slug: string; updated_at: string }>("select slug, updated_at from toolkits where is_published")) entries.push({ url: `${publicEnv.siteUrl}/toolkit/${t.slug}`, lastModified: t.updated_at });
  }
  return entries;
}
