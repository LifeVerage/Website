import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";

export const RESOURCE_BUCKET = "toolkit-resources";

/**
 * Bypasses Row Level Security. Used only for signed file URLs, rate limits, view counts and
 * encrypted OAuth tokens, always after the caller has been authorised.
 */
export function createAdminClient() {
  if (!publicEnv.supabaseUrl || !serverEnv.supabaseSecretKey) {
    throw new Error("SUPABASE_SECRET_KEY is not set. See docs/SETUP.md.");
  }
  return createClient<Database>(publicEnv.supabaseUrl, serverEnv.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
