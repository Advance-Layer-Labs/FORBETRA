# Browser tests

Playwright drives a real Chromium against the dev server.

```bash
npx playwright install chromium   # once
npm run test:e2e                  # starts its own dev server on :5174
```

| Spec                         | What it covers                                                                                                                                         | Needs                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| `public.spec.ts`             | Signed-out redirect, privacy/terms, bad reviewer link, reviewer form preview (desktop and phone)                                                       | Clerk publishable key      |
| `individual-journey.spec.ts` | New user signs in, picks Individual, names a goal, saves a baseline check-in, adds a reviewer; the reviewer submits signed out                         | Clerk test keys + database |
| `coach-journey.spec.ts`      | New user picks Coach, names the practice, invites a client; the client signs up with that email and shows as an active client. Fails on any page error | Clerk test keys + database |

## Safety

- Email and SMS are forced to `mock` for the test server.
- Signed-in tests refuse to run unless `CLERK_SECRET_KEY` starts with `sk_test_`. Production Clerk is `sk_live_`.
- Each run creates its own `e2e-…@example.com` user and deletes it, with all its data, from Clerk and the database afterwards.

## CI

The `Browser tests (Playwright)` job in `.github/workflows/ci.yml` runs on every PR. Each run starts its own empty Postgres, applies the migrations (`prisma migrate deploy`), runs the suite, and throws the database away. No shared or real data is involved.

It needs two repo secrets, the Clerk **development-instance** keys: `E2E_CLERK_SECRET_KEY` (`sk_test_…`) and `E2E_CLERK_PUBLISHABLE_KEY` (`pk_test_…`). Without them it passes with a "skipped" warning. On failure it uploads screenshots, video and a trace as the `playwright-report` artifact.

## Ad-hoc walks

For exploring a page rather than asserting on it:

```bash
QA_BASE_URL=http://localhost:5173 npm run qa:signin -- someone@example.com INDIVIDUAL   # prints a sign-in URL
npm run qa:walk -- <profile> "<that URL>"                                             # signs in, saves the session
npm run qa:walk -- <profile> http://localhost:5173/individual/today '[["click","text=Save"]]' --mobile
```

The walk prints the page text, clickable elements and console errors, and saves a screenshot to `screenshots/_live/shots/`. `qa:signin` writes a real user to whatever `DATABASE_URL` points at. Use an `@example.com` address.
