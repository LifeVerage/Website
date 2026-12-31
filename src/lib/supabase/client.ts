import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { publicEnv } from "@/lib/env";

export const createClient = () =>
  createBrowserClient<Database>(publicEnv.supabaseUrl!, publicEnv.supabaseKey!);
