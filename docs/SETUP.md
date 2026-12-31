# Setup

Replace `YOUR-SITE` with your address, for example `https://example.com`. Keep every secret in `.env.local` on your computer and in Hostinger's environment variables. Never put one in the code or in a chat.

## 1. Database (required)

The site needs one empty MySQL 8 or MariaDB (10.6 or newer) database.

**On Hostinger**

1. In hPanel, open your website, then **Databases > Add database > Hostinger MySQL**, and add it to the app. Hostinger then fills in `DATABASE_URL` for you. If you write it yourself, the form is `mysql://USER:PASSWORD@127.0.0.1:3306/DATABASE`: use `127.0.0.1`, not `localhost`, and [encode](https://developer.mozilla.org/en-US/docs/Glossary/Percent-encoding) special characters in the password (`@` becomes `%40`).
2. Open the database in **phpMyAdmin**, choose **Import** and import [`database/schema.sql`](../database/schema.sql). This creates the tables.
3. Import [`database/seed.sql`](../database/seed.sql) the same way if you want the three sample toolkits. Their files are part of the website.

**From a terminal** that can reach the database: `npm run db:setup -- --sample` does steps 2 and 3. It stops if the database already has tables.

Also set `APP_SECRET` to a random text of at least 32 characters. It signs the download links. Create one with:

```bash
openssl rand -hex 32
```

## 2. Google sign-in (required)

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project.
2. Open **Google Auth Platform** and fill in the app name, support email, `YOUR-SITE/privacy` and `YOUR-SITE/terms`.
3. Create an **OAuth client** of type *Web application* with these authorised redirect URIs:
   - `YOUR-SITE/auth/callback`
   - `http://localhost:3000/auth/callback`
4. Set `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET`.
5. Publish the app under **Audience**. Until then only listed test users can sign in.

The sign-in button appears once both values are set. If Google shows `redirect_uri_mismatch`, the address in step 3 differs from `NEXT_PUBLIC_SITE_URL`.

## 3. First admin

There is no default admin and no password in the code.

1. Sign in on the website once with your Google account.
2. In phpMyAdmin, open the **SQL** tab, put in your own address and run:

   ```sql
   update profiles set role = 'admin' where email = 'you@example.com';
   ```

   From a terminal that can reach the database, `npm run admin:promote -- you@example.com` does the same.
3. Reload the site and open **Admin** in the account menu. More admins can be added under **Admin > Users**.

## 4. YouTube video details (optional)

With `YOUTUBE_API_KEY`, "Fetch details" in **Admin > Videos** fills in the title, description and length. Without it you get the title, and the length is read from the player where possible.

1. In Google Cloud, enable **YouTube Data API v3**.
2. Create an **API key** and restrict it to that API.

## 5. Subscription check (optional)

This shows a visitor whether their own YouTube account follows LifeVerage. It never affects access and the result is not stored.

1. In the same Google Cloud project, add the scope `https://www.googleapis.com/auth/youtube.readonly` under **Data Access**.
2. Add the redirect URIs `YOUR-SITE/api/youtube/callback` and `http://localhost:3000/api/youtube/callback` to the OAuth client from step 2.
3. Set `YOUTUBE_CHANNEL_ID` (starts with `UC`, found in YouTube Studio's advanced settings) and `TOKEN_ENCRYPTION_KEY` (`openssl rand -base64 32`).

The panel stays hidden until both are set. This is a *sensitive* scope: Google must verify the app before the public can use it without a warning screen. If you change `TOKEN_ENCRYPTION_KEY`, people simply connect again.

## 6. Contact, social links and analytics (optional)

`NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_YOUTUBE_CHANNEL_URL` and the social links appear in the footer and on the contact page when set. `NEXT_PUBLIC_GA_MEASUREMENT_ID` (`G-…`) loads Google Analytics 4 only after a visitor accepts it.

Set a contact email before launch: the privacy page tells people to use it.

## YouTube policy

YouTube's [developer policy guide](https://developers.google.com/youtube/terms/developer-policies-guide) lists rewarding people for watching a video as something API clients must not do. YouTube also explains [fake engagement](https://support.google.com/youtube/answer/3399767). Giving files only to people who watched 50% may be judged to be such a reward. We cannot tell you how YouTube would decide.

So every toolkit unlocks **as soon as the visitor signs in**. Progress and the 50% milestone are still tracked and shown, but files do not depend on them, and a toolkit's quiz is not shown.

To require the milestone (and the quiz, if on) for one toolkit, change "How the files unlock" in **Admin > Toolkits**. Read the policy first.
