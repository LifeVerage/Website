# Architecture

```
Browser ── pages, forms ──> Next.js on Hostinger ── as the visitor (RLS) ──> Supabase Postgres
   │                             └── secret key: signed URLs, rate limits, view counts, tokens
   ├── YouTube player (youtube-nocookie.com)
   └── uploads and downloads with short-lived signed links ──> private Storage bucket
```

| Folder | Contents |
|---|---|
| `src/app` | Pages, and API routes under `api/` |
| `src/components` | `ui` (shadcn), `site`, `toolkit`, `calculators`, `charts`, `dashboard`, `admin` |
| `src/lib` | Data access, validation, calculators, encryption, YouTube clients |
| `src/proxy.ts` | Session refresh and Content Security Policy |
| `supabase` | Migrations (tables, functions, security) and seed data |
| `scripts` | Sample files, admin promotion |
| `tests` | Unit, database, API and browser tests |

## Main decisions

**Rules live in the database.** Progress, quiz marking, access and audit logging are SQL functions and triggers. A bug in a page cannot skip them. Admin actions also run under the admin's own session, so Row Level Security is a second check behind the API's.

**The secret key is used sparingly**: signed file links, rate limits, view counts, encrypted OAuth tokens, and checking whether a quiz exists. The caller is authorised first wherever private data is involved.

## Watch tracking

The browser sends its position every 10 seconds and on play, pause, seek and exit. `record_watch_heartbeat()`:

- takes the user from the session, never from the request
- compares the progress claimed with the time that passed on the **server's** clock, allowing for playback speed
- rejects jumps and impossible speeds
- stores watched parts as merged ranges, so a repeated part counts once
- allows one active session per person, so two tabs do not add up

At 50% the milestone is set. By default it does not affect the files, which unlock on sign-in (`unlock_rule = 'signed_in'`). For toolkits switched to `'milestone'`, it grants access unless an active quiz still has to be passed. This shows that a player was running for that long. It does not prove that someone was paying attention, and a determined person could imitate it.

## Database

`profiles`, `youtube_videos`, `toolkits`, `resources`, `watch_sessions`, `watch_progress`, `learning_quizzes`, `quiz_attempts`, `access_grants`, `download_logs`, as specified, plus:

- `toolkit_view_counts`: daily page views without personal data
- `audit_logs`: admin changes, written by triggers
- `private.oauth_accounts`, `private.rate_limits`: in a schema the public API cannot reach

An access grant with an `expires_at` in the past is revoked, and is not granted again automatically.

## Security

| Risk | Protection |
|---|---|
| Reading other people's data | RLS on every table, read-own policies |
| Becoming an admin | Role changes are blocked by a trigger unless an admin makes them |
| Getting locked files | Private bucket, server check, links valid for 60 seconds, hidden file paths |
| Seeing quiz answers | Questions reach learners only through a function that leaves answers out |
| Cross-site requests | Origin check on every write, SameSite cookies |
| Script injection | React escaping and a nonce-based Content Security Policy |
| SQL injection | Parameterised queries, Zod validation |
| Dangerous uploads | Type list, 25 MB limit, content must match the extension |
| Abuse | Rate limits stored in Postgres, so they hold across servers |
| Stolen OAuth tokens | AES-256-GCM, bound to the user, never sent to the browser |

File checks confirm the format. They are not a virus scan.

## Calculators

Pure functions in `src/lib/calculators.ts`, with formulas and assumptions shown on each page. They run in the browser and send nothing.
