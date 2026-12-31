# Testing

```bash
npm run lint && npm run typecheck && npm test   # needs nothing else
npm run db:local                                # terminal 1
npm run test:db                                 # terminal 2
npm run build && npm run start:test             # terminal 3
npm run test:e2e                                # terminal 2, needs Google Chrome and internet access
```

Run `test:db` and `test:e2e` one after the other. `start:test` is the normal site plus [a stand-in for Google's token service](../tests/fake-google.mjs), so that the whole sign-in can be tested without a real account. If the site runs on another port, set `NEXT_PUBLIC_SITE_URL` before the build and `TEST_SITE_URL` for the tests.

The database and end-to-end tests create and delete data, so they refuse to run against anything but this computer.

| Suite | Covers |
|---|---|
| Unit | Calculators against simulations and published figures, token encryption, download links, the storage folder, safe redirects, input rules, file checks, subscription pages and failures |
| Database | Admin functions refused to everyone else, two admins demoting each other, audit log, hidden answers, drafts, SQL in text, skips, replays, pauses, fast playback, simultaneous requests, unlock by sign-in and at 50%, revoking, quizzes, suspension, rate limits |
| API | Sign-in answers from Google that are wrong, expired or forged, signed-out and non-admin access to each endpoint, cross-site writes, bad input, locked and unlocked downloads, upload up to and over the limit, replace and delete, public pages, headers |
| Browser | Sign-in through to a saved file, unlock by sign-in, real YouTube playback to the milestone, quiz, unlock, dashboard, settings, logout, admin upload form, every admin page, layouts at 320, 390, 768 and 1024 px |

The database and API tests also pass on MariaDB 11.4: set `DATABASE_URL` to another empty local database whose user is `root`.

## Test by hand after connecting real accounts

These need your own Google account and server, so they are **not** covered by the automated tests:

1. Google sign-in with a real account, including cancelling on Google's page
2. The optional subscription check: connect, subscribed and not subscribed, disconnect
3. "Fetch details" with a YouTube API key
4. Google Analytics after accepting cookies, and none after declining
5. Uploading a large file on Hostinger, and finding it again after the next deployment
6. An iPhone and an Android phone, not only resized windows
