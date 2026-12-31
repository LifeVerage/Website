# Deployment on Hostinger

Finish [SETUP.md](SETUP.md) steps 1 and 2 first. Supabase is still needed: Hostinger runs the website, Supabase holds the accounts, database and files.

You need a Hostinger **web or cloud hosting** plan. According to [Hostinger](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/), all of them can run Node.js apps. Do not upload the files to `public_html`: this is a Node.js app, not a set of HTML pages.

1. In hPanel, open **Websites > Add website > I need a new site > Web app** and choose your domain.
2. Choose **Import your Git repository > Connect with GitHub**, signed in to GitHub as the account that owns the repository, and pick it.
3. Check the build settings:

   | Setting | Value |
   |---|---|
   | Framework | Next.js |
   | Branch | `main` |
   | Node version | 24 |
   | Root directory | `/` |
   | Build script | `build` |
   | Package manager | npm |
   | Output directory | `.next` |

4. Fill in **Environment Variables** before the first build:

   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_SITE_URL` | Your address, with `https://` and no slash at the end |
   | `NEXT_PUBLIC_SUPABASE_URL` | From Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | From Supabase |
   | `SUPABASE_SECRET_KEY` | From Supabase. Keep it private |

   Hostinger lists every key in `.env.example` and keeps **Deploy** disabled while one is empty. Remove the optional ones you do not use; you can add them later.
5. Deploy, then open the site and check that the padlock (HTTPS) shows.
6. Use the same address in Supabase (**Authentication > URL Configuration**) and in the Google OAuth client.

Every push to `main` deploys again. Saving a changed variable also deploys again.

Choose a server location close to your Supabase region, because every page reads the database.

## If the build fails

Open the build log in hPanel. `npm run build` uses webpack on purpose: Hostinger's servers [cannot build Next.js 16.3.3 and newer with Turbopack](https://www.hostinger.com/support/how-to-fix-next-js-16-turbopack-build-errors-on-hostinger/), so do not remove `--webpack`.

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
