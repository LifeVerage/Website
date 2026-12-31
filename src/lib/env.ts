// Values safe to use anywhere. Server secrets live in env.server.ts.
const clean = (value: string | undefined) => value?.trim() || undefined;

export const publicEnv = {
  siteUrl: (clean(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: clean(process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseKey: clean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  channelUrl: clean(process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_URL),
  contactEmail: clean(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  instagramUrl: clean(process.env.NEXT_PUBLIC_INSTAGRAM_URL),
  facebookUrl: clean(process.env.NEXT_PUBLIC_FACEBOOK_URL),
  xUrl: clean(process.env.NEXT_PUBLIC_X_URL),
  gaId: clean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
};

export const isSupabaseConfigured = Boolean(publicEnv.supabaseUrl && publicEnv.supabaseKey);
