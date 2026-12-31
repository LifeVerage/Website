import "server-only";

const clean = (value: string | undefined) => value?.trim() || undefined;

export const serverEnv = {
  databaseUrl: clean(process.env.DATABASE_URL),
  appSecret: clean(process.env.APP_SECRET),
  googleClientId: clean(process.env.GOOGLE_OAUTH_CLIENT_ID),
  googleClientSecret: clean(process.env.GOOGLE_OAUTH_CLIENT_SECRET),
  youtubeApiKey: clean(process.env.YOUTUBE_API_KEY),
  youtubeChannelId: clean(process.env.YOUTUBE_CHANNEL_ID),
  tokenEncryptionKey: clean(process.env.TOKEN_ENCRYPTION_KEY),
};

/** A short or missing APP_SECRET would make download links guessable, so the site stays closed without a proper one. */
export const isDatabaseConfigured = Boolean(serverEnv.databaseUrl && (serverEnv.appSecret?.length ?? 0) >= 32);
if (serverEnv.databaseUrl && !isDatabaseConfigured) console.error("[setup] APP_SECRET is missing or shorter than 32 characters. See docs/SETUP.md.");

export const isGoogleConfigured = Boolean(isDatabaseConfigured && serverEnv.googleClientId && serverEnv.googleClientSecret);

export const isSubscriptionCheckConfigured = Boolean(isGoogleConfigured && serverEnv.youtubeChannelId && serverEnv.tokenEncryptionKey);
