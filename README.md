# LifeVerage Finance Toolkit Hub

A finance education site for the LifeVerage YouTube channel. Each video has its own page with the video, tracked learning progress and private Excel, PDF and CSV files. Six calculators are free without an account. Admins manage everything in the browser.

Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, MySQL / MariaDB, Google sign-in, YouTube IFrame Player API.

## Run it on this computer

Needs Node.js 22 or newer. No accounts, no Docker.

```bash
npm install
cp .env.example .env.local     # then set the two values below
npm run db:local               # terminal 1: a local MySQL with sample data
npm run dev                    # terminal 2: http://localhost:3000
```

In `.env.local`, set `DATABASE_URL=mysql://root@127.0.0.1:3307/lifeverage` and give `APP_SECRET` any 32 or more characters. The first `db:local` downloads MySQL. The local database starts fresh each time.

Sign-in needs a Google client ([docs/SETUP.md](docs/SETUP.md), step 2). Until it is set, the sign-in page says that sign-in is not available.

## Documents

| Document | Contents |
|---|---|
| [docs/SETUP.md](docs/SETUP.md) | Database, Google sign-in, YouTube keys, first admin |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Putting it live on Hostinger, launch checklist |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How it is built, database, security, watch tracking |
| [docs/TESTING.md](docs/TESTING.md) | Automated tests and what they cover |

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Development server / production build / run the build |
| `npm run lint` / `npm run typecheck` | Static checks |
| `npm test` | Unit tests |
| `npm run test:db` | Rules and permissions tests (needs `db:local`) |
| `npm run test:e2e` | API and browser tests (needs `db:local`, `start:test`, Chrome) |
| `npm run db:local` | Local MySQL with sample data |
| `npm run db:setup` | Create the tables in an empty database (`-- --sample` adds the sample toolkits) |
| `npm run seed:files` | Create the sample files again after changing them |
| `npm run admin:promote -- email` | Make an existing user an admin |

## Before you publish

1. **Read the YouTube policy note** in [docs/SETUP.md](docs/SETUP.md#youtube-policy). Files unlock by sign-in by default. Each toolkit can be switched to "after watching 50%", but that may break YouTube's rules.
2. Replace the three placeholder videos with your own.
3. Have the legal pages reviewed. They describe what the software does, but they are not legal advice.
