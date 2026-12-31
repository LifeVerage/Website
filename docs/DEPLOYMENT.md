# Deployment on Hostinger

Hostinger holds everything: the website, its MySQL database and the uploaded files. Keep [SETUP.md](SETUP.md) open next to this page.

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
   | `DATABASE_URL` | Filled in when you add the MySQL database to the app ([SETUP.md](SETUP.md), step 1) |
   | `APP_SECRET` | 32 or more random characters |
   | `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | From Google ([SETUP.md](SETUP.md), step 2) |

   Hostinger lists every key in `.env.example` and keeps **Deploy** disabled while one is empty. Remove the ones you do not use, including `STORAGE_DIR`; you can add them later.
5. Deploy, then open the site and check that the padlock (HTTPS) shows.
6. Import the tables in phpMyAdmin ([SETUP.md](SETUP.md), step 1) and make yourself admin (step 3).

Every push to `main` deploys again. Saving a changed variable also deploys again.

## Uploaded files

A deployment replaces everything in `hbuilds` and `public_html`. Files added in **Admin** are therefore saved next to them, in `/home/YOUR-USER/domains/YOUR-DOMAIN/lifeverage-files`, which no web address reaches. The site creates the folder at the first upload. To use another folder, set `STORAGE_DIR` to its full path; the site refuses a folder inside `hbuilds` or `public_html`.

After your **second** deployment, download a file that you uploaded before it, to confirm that it is still there.

**Backups:** a complete backup is the database *and* the `lifeverage-files` folder. Check in hPanel that both are included.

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
- [ ] Upload a file close to 25 MB in Admin, to check the server's own size limit
- [ ] Check that backups include the database and `lifeverage-files`

## Updating

`database/schema.sql` is for an empty database only. When a later version changes a table, make a backup, run the change in phpMyAdmin, then deploy the code that needs it. Keep `schema.sql` up to date for new installations.
