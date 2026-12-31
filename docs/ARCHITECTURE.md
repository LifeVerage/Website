# Architecture

```
Browser ── pages, forms, files ──> Next.js on Hostinger ──> MySQL (127.0.0.1)
   │                                     └── private folder with the uploaded files
   └── YouTube player (youtube-nocookie.com)
```

| Folder | Contents |
|---|---|
| `src/app` | Pages, and API routes under `api/` |
| `src/components` | `ui` (shadcn), `site`, `toolkit`, `calculators`, `charts`, `dashboard`, `admin` |
| `src/lib` | Data access, validation, calculators, encryption, YouTube clients |
| `src/proxy.ts` | Content Security Policy |
| `database` | Tables and sample data |
| `seed-files` | The nine sample files |
| `scripts` | Local database, table setup, sample files, admin promotion |
| `tests` | Unit, database, API and browser tests |

## Main decisions

**All rules live in a few server files**, not in pages. MySQL has no row level security, so nothing but this code stands between a visitor and the data:

| File | Responsible for |
|---|---|
| `src/lib/db.ts` | The only connection to MySQL. Values always go through placeholders |
| `src/lib/learning.ts` | Progress, quizzes, access, rate limits |
| `src/lib/admin-data.ts` | Every admin write. Checks the role again and writes the audit log in the same transaction |
| `src/lib/session.ts`, `google.ts` | Sign-in and sessions |
| `src/lib/storage.ts` | Uploaded files and signed download links |

A new page or endpoint must get the person from `requireUser()`, `requireProfile()` or `requireAdmin()`, and must filter by that person's id. Never take a user id from the request.

**Sign-in** uses Google's authorization code flow with PKCE, state and nonce. The browser gets a random token in an HttpOnly cookie; the database keeps only its hash. Suspending someone deletes their sessions.

## Watch tracking

The browser sends its position every 10 seconds and on play, pause, seek and exit. `recordHeartbeat()`:

- takes the user from the session, never from the request
- compares the progress claimed with the time that passed on the **server's** clock, allowing for playback speed
- rejects jumps and impossible speeds
- stores watched parts as merged ranges, so a repeated part counts once
- allows one active session per person, so two tabs do not add up

At 50% the milestone is set. By default it does not affect the files, which unlock on sign-in (`unlock_rule = 'signed_in'`). For toolkits switched to `'milestone'`, it grants access unless an active quiz still has to be passed. This shows that a player was running for that long. It does not prove that someone was paying attention, and a determined person could imitate it.

## Database

`profiles`, `youtube_videos`, `toolkits`, `resources`, `watch_sessions`, `watch_progress`, `learning_quizzes`, `quiz_attempts`, `access_grants`, `download_logs`, as specified, plus:

- `toolkit_view_counts`: daily page views without personal data
- `sessions`: hashed session tokens
- `audit_logs`: admin changes
- `oauth_accounts`, `rate_limits`: used only by the server

An access grant with an `expires_at` in the past is revoked, and is not granted again automatically.

## Security

| Risk | Protection |
|---|---|
| Reading other people's data | The user id comes from the session, and each query filters by it |
| Becoming an admin | Role changes exist only in an admin function that checks the caller in the database |
| Getting locked files | Folder without a web address, server check, links that last 60 seconds and work for one person, hidden file paths |
| Seeing quiz answers | Questions reach learners only through a function that leaves answers out |
| Stolen database copy | Session tokens are hashed and YouTube tokens encrypted |
| Cross-site requests | Origin check on every write, SameSite cookies |
| Script injection | React escaping and a nonce-based Content Security Policy |
| SQL injection | Parameterised queries, Zod validation |
| Dangerous uploads | Type list, 25 MB limit, content must match the extension |
| Abuse | Rate limits stored in MySQL, so they survive restarts |
| Stolen OAuth tokens | AES-256-GCM, bound to the user, never sent to the browser |

File checks confirm the format. They are not a virus scan.

## Calculators

Pure functions in `src/lib/calculators.ts`, with formulas and assumptions shown on each page. They run in the browser and send nothing.
