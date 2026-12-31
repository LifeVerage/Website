# LifeVerage Finance Toolkit Hub

A finance education site for the LifeVerage YouTube channel. Each video has its own page with the video, tracked learning progress and private Excel, PDF and CSV files. Six calculators are free without an account. Admins manage everything in the browser.

Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Supabase (Postgres, Auth, Storage), YouTube IFrame Player API.

## Run it on this computer

Needs Node.js 22 or newer. No accounts, no Docker.

```bash
npm install
cp .env.example .env.local     # then fill in the local values below
npm run db:local               # terminal 1: local Supabase-compatible backend with sample data
npm run seed:files             # terminal 2: creates and uploads the sample files (once)
npm run dev                    # terminal 2: http://localhost:3000
```

For the local backend, set `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` and use Supabase's public local demo keys for `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`. They work only on your own machine.

Google sign-in does not exist on the local backend, and the sign-in page says so. Signed-in features are covered by the automated tests until you connect a hosted project.

## Documents

| Document | Contents |
|---|---|
| [docs/SETUP.md](docs/SETUP.md) | Supabase, Google sign-in, YouTube keys, first admin |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Putting it live on Hostinger, launch checklist |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How it is built, database, security, watch tracking |
| [docs/TESTING.md](docs/TESTING.md) | Automated tests and what they cover |

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Development server / production build / run the build |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm test` | Unit tests |
| `npm run test:db` | Database security tests (needs `db:local`) |
| `npm run test:e2e` | API and browser tests (needs `db:local`, the site running, Chrome) |
| `npm run db:local:reset` | Recreate the local database |
| `npm run db:types` | Regenerate TypeScript types after changing a migration |
| `npm run seed:files` | Create and upload the sample files |
| `npm run admin:promote -- email` | Make an existing user an admin |

## Before you publish

1. **Read the YouTube policy note** in [docs/SETUP.md](docs/SETUP.md#youtube-policy). Files unlock by sign-in by default. Each toolkit can be switched to "after watching 50%", but that may break YouTube's rules.
2. Replace the three placeholder videos with your own.
3. Have the legal pages reviewed. They describe what the software does, but they are not legal advice.
