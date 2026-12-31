import "server-only";
import { requireAdmin } from "./auth";
import { createClient } from "./supabase/server";

type Ranked = { label: string; value: number; completed?: number };
export type Metrics = {
  users: number; active_users: number; toolkits: number; videos: number; resources: number; downloads: number; milestones: number;
  daily: { day: string; downloads: number; views: number; milestones: number }[];
  top_toolkits: Ranked[]; top_resources: Ranked[]; top_videos: Ranked[];
};

/** Every admin page checks the role itself: a layout alone does not protect nested pages. */
export async function adminClient(path: string) {
  const profile = await requireAdmin(path);
  return { profile, supabase: await createClient() };
}

export async function getMetrics(path: string): Promise<Metrics> {
  const { supabase } = await adminClient(path);
  const { data, error } = await supabase.rpc("admin_metrics");
  if (error) throw new Error(error.message);
  return data as unknown as Metrics;
}
