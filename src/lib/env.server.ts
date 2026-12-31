import "server-only";

const clean = (value: string | undefined) => value?.trim() || undefined;

export const serverEnv = {
  supabaseSecretKey: clean(process.env.SUPABASE_SECRET_KEY),
  youtubeApiKey: clean(process.env.YOUTUBE_API_KEY),
  youtubeChannelId: clean(process.env.YOUTUBE_CHANNEL_ID),
  googleClientId: clean(process.env.GOOGLE_OAUTH_CLIENT_ID),
  googleClientSecret: clean(process.env.GOOGLE_OAUTH_CLIENT_SECRET),
  tokenEncryptionKey: clean(process.env.TOKEN_ENCRYPTION_KEY),
};

export const isSubscriptionCheckConfigured = Boolean(
  serverEnv.youtubeChannelId &&
    serverEnv.googleClientId &&
    serverEnv.googleClientSecret &&
    serverEnv.tokenEncryptionKey,
);
