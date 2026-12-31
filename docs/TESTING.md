# Testing

```bash
npm run lint && npm run typecheck && npm test   # needs nothing else
npm run db:local        # terminal 1
npm run seed:files      # once after a database reset
npm run test:db         # terminal 2
npm run dev             # terminal 3 (or: npm run build && npm run start)
npm run test:e2e        # terminal 2, needs Google Chrome and internet access
```

The database and end-to-end tests create and delete data, so they refuse to run against anything but this computer.

| Suite | Covers |
|---|---|
| Unit | Calculators against simulations and published figures, token encryption, safe redirects, input rules, file checks, subscription pages and failures |
| Database | RLS between users, self-promotion, forged progress, hidden paths and answers, skips, replays, pauses, fast playback, two sessions, unlock by sign-in and at 50%, revoking, quizzes, suspension, audit log, rate limits |
| API | Signed-out and non-admin access to each endpoint, cross-site writes, bad input, locked and unlocked downloads, upload, replace and delete, public pages, headers |
| Browser | Unlock by sign-in, real YouTube playback to the milestone, quiz, unlock, dashboard, settings, logout, admin upload form, every admin page, layouts at 320, 390, 768 and 1024 px |

## Test by hand after connecting real accounts

These need your own Google and Supabase accounts, so they are **not** covered by the automated tests:

1. Google sign-in, including cancelling on Google's page
2. The optional subscription check: connect, subscribed and not subscribed, disconnect
3. "Fetch details" with a YouTube API key
4. Google Analytics after accepting cookies, and none after declining
5. An iPhone and an Android phone, not only resized windows
