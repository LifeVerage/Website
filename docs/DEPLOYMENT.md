# Deployment on Vercel

Finish [SETUP.md](SETUP.md) steps 1 and 2 first.

1. Put this folder in its own private Git repository. `.env.local` is already ignored.
2. In Vercel, choose **Add New > Project** and import the repository. The defaults for Next.js are correct. If the repository also holds other folders, set **Root Directory** to `finance-toolkit-hub`.
3. Under **Environment Variables**, add everything you filled in from `.env.example`. Set `NEXT_PUBLIC_SITE_URL` to the final address, with `https://` and no slash at the end. Mark `SUPABASE_SECRET_KEY`, `GOOGLE_OAUTH_CLIENT_SECRET`, `TOKEN_ENCRYPTION_KEY` and `YOUTUBE_API_KEY` as sensitive.
4. Deploy. After changing a `NEXT_PUBLIC_` value, deploy again: these are fixed when the site is built.
5. Add your domain under **Settings > Domains**, then update `NEXT_PUBLIC_SITE_URL`, the Supabase URLs and the Google origins to match.

Choose a Vercel function region close to your Supabase region, because every page reads the database. Vercel's free Hobby plan is for non-commercial use only, so check its terms if the channel earns money.

## Launch checklist

- [ ] Sign in with Google, log out, sign in again
- [ ] Make yourself admin and open every admin page
- [ ] Replace the placeholder videos and check that each length matches YouTube
- [ ] Check how each toolkit's files unlock; the default is sign-in ([policy note](SETUP.md#youtube-policy))
- [ ] With a second, normal account: download a file, then play a video and check the progress
- [ ] Set the contact email and have the legal pages reviewed
- [ ] Submit `/sitemap.xml` in Google Search Console
- [ ] In Supabase, run **Advisors > Security** and check your backup plan

## Updating

Add database changes as a new file in `supabase/migrations`, never by editing an old one. Run `npm run db:types` and the tests, then `npx supabase db push` before you deploy the code that needs it.
