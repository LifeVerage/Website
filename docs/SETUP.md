# Setup

Replace `YOUR-SITE` with your address, for example `https://example.com`. Keep every secret in `.env.local` on your computer and in Hostinger's environment variables. Never put one in the code or in a chat.

## 1. Supabase (required)

1. Create a **new** project at [supabase.com](https://supabase.com/dashboard). Do not reuse a project that belongs to another app.
2. Under **Project Settings > API Keys**, copy into `.env.local`:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Publishable key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - Secret key → `SUPABASE_SECRET_KEY` (server only)
3. Create the tables, security rules and private storage bucket:

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR-PROJECT-REF
   npx supabase db push --include-seed
   ```

   Leave out `--include-seed` to start without the sample toolkits.
4. If you kept the samples, upload their files: `npm run seed:files`
5. Under **Authentication > URL Configuration**, set the Site URL to `YOUR-SITE` and add these redirect URLs:
   - `YOUR-SITE/auth/callback`
   - `http://localhost:3000/auth/callback`

## 2. Google sign-in (required)

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project.
2. Open **Google Auth Platform** and fill in the app name, support email, `YOUR-SITE/privacy` and `YOUR-SITE/terms`.
3. Create an **OAuth client** of type *Web application*:
   - Authorised JavaScript origin: `YOUR-SITE`
   - Authorised redirect URI: `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
4. In Supabase, open **Authentication > Sign In / Providers > Google**, turn it on and paste the client ID and secret there. They do not go in `.env.local`.
5. Publish the app under **Audience**. Until then only listed test users can sign in.

The sign-in button appears by itself once Supabase reports that Google is on.

## 3. First admin

There is no default admin and no password in the code.

1. Sign in on the website once with your Google account.
2. Run this, with `.env.local` pointing at the same project:

   ```bash
   npm run admin:promote -- you@example.com
   ```

3. Reload the site and open **Admin** in the account menu. More admins can be added under **Admin > Users**.

Add `--remove` to take the role away.

## 4. YouTube video details (optional)

With `YOUTUBE_API_KEY`, "Fetch details" in **Admin > Videos** fills in the title, description and length. Without it you get the title, and the length is read from the player where possible.

1. In Google Cloud, enable **YouTube Data API v3**.
2. Create an **API key** and restrict it to that API.

## 5. Subscription check (optional)

This shows a visitor whether their own YouTube account follows LifeVerage. It never affects access and the result is not stored.

1. In the same Google Cloud project, add the scope `https://www.googleapis.com/auth/youtube.readonly` under **Data Access**.
2. Create a **second** OAuth client (*Web application*) with the redirect URIs `YOUR-SITE/api/youtube/callback` and `http://localhost:3000/api/youtube/callback`.
3. Set `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `YOUTUBE_CHANNEL_ID` (starts with `UC`, found in YouTube Studio's advanced settings) and `TOKEN_ENCRYPTION_KEY` (`openssl rand -base64 32`).

The panel stays hidden until all four are set. This is a *sensitive* scope: Google must verify the app before the public can use it without a warning screen. If you change `TOKEN_ENCRYPTION_KEY`, people simply connect again.

## 6. Contact, social links and analytics (optional)

`NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_YOUTUBE_CHANNEL_URL` and the social links appear in the footer and on the contact page when set. `NEXT_PUBLIC_GA_MEASUREMENT_ID` (`G-…`) loads Google Analytics 4 only after a visitor accepts it.

Set a contact email before launch: the privacy page tells people to use it.

## YouTube policy

YouTube's [developer policy guide](https://developers.google.com/youtube/terms/developer-policies-guide) lists rewarding people for watching a video as something API clients must not do. YouTube also explains [fake engagement](https://support.google.com/youtube/answer/3399767). Giving files only to people who watched 50% may be judged to be such a reward. We cannot tell you how YouTube would decide.

So every toolkit unlocks **as soon as the visitor signs in**. Progress and the 50% milestone are still tracked and shown, but files do not depend on them, and a toolkit's quiz is not shown.

To require the milestone (and the quiz, if on) for one toolkit, change "How the files unlock" in **Admin > Toolkits**. Read the policy first.
