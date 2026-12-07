# Forbetra: critical fixes shipped + user simulation findings, 2026-12-07

## Note to Kieran

Hey Kieran - the five Criticals from the October 26 report are fixed and live. PR #33 merged today (30f2674), and the reviewer migration was applied to prod before the merge.

I didn't want to take the fixes on faith, so I ran two rounds of persona simulations in a real browser against a local throwaway database (Clerk dev instance, mocked email and SMS, nothing touched prod). The first round caught three bugs in the fix itself before it merged. One of them would have taken down every cron job: the job loader's `import.meta.glob('/src/jobs/*.ts')` picked up the new unit test file, and `vi.mock` throws outside Vitest. All three are fixed in #33 and now have browser tests.

The second round walked the October personas and re-checked the open Majors. Most of the Majors are still there and they're all small. The five I'd do next are at the end: raw markdown in the weekly insight, alerts on finished journeys, reminder links to the old check-in page, the "request a new link" dead end, and coach notes that vanish for "Setting up" clients.

A few things need your eyes rather than mine: Twilio STOP for reviewer phones (couldn't sign a real webhook locally), whether removed reviewers' old scores should stay in the charts, and the October env checks (Clerk live keys, Sentry, Upstash, PUBLIC_APP_URL), which I didn't recheck.

Details, file:line and screenshots below. - Marc

## 1. What shipped (PR #33)

| Item                            | What changed                                                                                                                                                                                                                                                                                                                                                         | Verified by                                                                             |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| C1 coach notes leak             | Removed the Today coach nudge and the week-6 check-in quote. Coach notes are out of the individual-facing AI prompts (weekly synthesis, cycle report). Coach prep still uses them.                                                                                                                                                                                   | Browser walk: no note on Today or check-in                                              |
| C2 invite accept page           | Accept page moved to `/invite/[token]`, outside the coach layout. Old `/coach/invite/<token>` links redirect in `hooks.server.ts`. Signed-out visitors get Sign in / Create account with a return redirect. Signed-in visitors see the coach and an Accept button, which works even if their account email differs from the invite.                                  | e2e: different-email accept; old link redirect when signed out                          |
| M2 role chooser                 | A user with a live coach invite for their email skips the Individual/Coach chooser and goes to onboarding.                                                                                                                                                                                                                                                           | e2e: invited client lands on /onboarding                                                |
| C3 individual nav               | Desktop: Home / Progress / Scorecard / History / Insights / Feedback. Mobile: Home / Progress / Insights / Feedback, with Progress / Scorecard / History sub-tabs.                                                                                                                                                                                                   | Browser walk, desktop and 390px                                                         |
| C4 reminder loop                | Reminds only on open, unexpired tokens at least 48h old, on ACTIVE journeys, once per request. The replacement link keeps the original expiry and retires the original. Reminder tokens never trigger another reminder.                                                                                                                                              | 9 unit tests; e2e runs the job twice and checks one reminder and the original link dead |
| C5 reviewer opt-out and removal | `Reviewer.optedOutAt`, `Reviewer.removedAt`, TokenType `REVIEWER_OPT_OUT`. Every reviewer email ends with "Stop receiving feedback requests". The page asks first and opts out on POST. Twilio STOP/START now also update Reviewer rows. "Remove reviewer" is a soft remove; re-adding the email restores them. All send paths skip opted-out and removed reviewers. | e2e: opening the link changes nothing, the button opts out, the Feedback tab shows it   |

Totals after #33: unit 145/145, e2e 14/14 locally and in CI, lint and type check clean. Prod deploy succeeded; live smoke checks on `/`, `/invite/...`, `/coach/invite/...` (302 to `/invite/...`), `/stakeholder/opt-out/...` and an unauthenticated job route (401) all behave.

![Invite page, signed out](../screenshots/sim6_01_invite_signed_out.png)

![Invite accept, signed in under a different email](../screenshots/sim6_02_invite_accept.png)

![Invited client goes straight to onboarding (phone)](../screenshots/sim6_03_invited_client_onboarding_m.png)

![Individual nav, desktop](../screenshots/sim6_04_individual_nav_desktop.png)

![Progress / Scorecard / History sub-tabs (phone)](../screenshots/sim6_05_progress_subtabs_m.png)

![Reviewer who opted out, as the individual sees it](../screenshots/sim6_06_reviewer_opted_out.png)

## 2. Things you should know about the change

- **Migration** `20261206120000_reviewer_opt_out` is applied to prod. It's additive (two nullable columns and one enum value).
- **Job loader.** `src/routes/api/jobs/resolveJob.ts` now globs `['/src/jobs/*.ts', '!/src/jobs/*.test.ts']`. Any test file in `src/jobs/` used to break every cron route, so keep the exclusion if you touch it.
- **Old invite links** are redirected by `legacyInviteRedirect` in `src/hooks.server.ts`, first in the `sequence`. The redirect in `coach/invite/[token]/+page.server.ts` never ran, because the coach layout guard fires first.
- **Opt-out tokens.** One `REVIEWER_OPT_OUT` token (365 days) is minted per reviewer email. That's fine at tester scale. Later we may want to reuse a live one per reviewer instead of minting each time.
- **Reminder copy** no longer says "any earlier link still works", because the reminder now retires it.
- **e2e** sets a throwaway `CRON_SECRET` for the test server (`e2e/support/cron.ts`) so tests can call job routes.
- **Judgment calls to confirm:**
  - Remove reviewer uses `window.confirm`, the same as Archive client.
  - A COACH opening a client invite gets a "this link is for your client" message; ADMIN isn't special-cased.
  - Removed reviewers' past scores still count in Progress and Scorecard (`src/lib/server/individualContext.ts` doesn't filter `removedAt`). Keep that, or drop them from the charts?

## 3. Bugs the simulation caught in the fix (all fixed before merge)

| Bug                                                                                    | Cause                                                                                                                            | Fix                               |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Every cron route returned 500                                                          | The new `remind-stakeholder-feedback.test.ts` was matched by the job glob; `vi.mock` throws outside Vitest                       | Exclude `*.test.ts` from the glob |
| Old `/coach/invite/<token>` links still dropped signed-out invitees at a bare /sign-in | The coach layout's `requireRole` runs before the page's redirect                                                                 | Redirect in hooks                 |
| Opt-out link opted people out on GET                                                   | Corporate mail scanners (Outlook Safe Links etc.) open every link in an email, so a reviewer could be opted out without clicking | Confirm screen, opt out on POST   |

![Old invite link before the fix: bare sign-in, no way back](../screenshots/sim6_07_old_invite_link_before_fix.png)

## 4. Persona results

Scored the same way as October (section 8 of `docs/qa-full-reassessment-2026-10-26.md`). Only personas walked end to end are scored.

| Persona                                         | Oct |    Now     | What they hit                                                                                                                                                                                                                                                    |
| ----------------------------------------------- | :-: | :--------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| James Okafor (reluctant leader, invited, phone) | 6.2 |    7.0     | Goes straight from the invite to onboarding, no role chooser. Onboarding never says which coach invited him. His reminder emails would still open the old 11-button check-in page (M5).                                                                          |
| Maya Chen (driven director, desktop)            | 7.6 |    7.1     | Finds Insights, Ask, Scorecard and History from the nav now. Raw `**bold**` and `- bullets` in the weekly insight on Today (M7) undercut the AI right where she looks first. `/individual/new-cycle` offers "Start New Journey" at week 1 with no warning (M10). |
| Priya Mehta (eager early-career, phone)         | 7.5 |    7.3     | Smooth onboarding and check-in. Streak copy is in the wrong unit and two stats are invented (M14, M15); she's the one who'd notice.                                                                                                                              |
| Dr. Robert Kim (traditional coach)              | 6.4 |    6.5     | A completed client shows "Journey complete - well coached" next to "Missing: this week and last week check-ins", "Check-in completion: 0%" and "Week 14" of a 12-week journey (M4).                                                                              |
| Linda Park (skeptical reviewer)                 | 6.6 | not scored | Opt-out and reminder behavior verified by e2e. The full persona walk of the form didn't complete in the sim; the form itself is covered by the e2e reviewer test.                                                                                                |
| Marcus Taylor (willing colleague)               | 8.1 | not scored | Same as Linda.                                                                                                                                                                                                                                                   |

![M7: raw markdown in the weekly insight](../screenshots/sim6_08_m7_raw_markdown.png)

![M4: completed journey with live alerts](../screenshots/sim6_09_m4_completed_with_alerts.png)

![M10: new journey offered at week 1](../screenshots/sim6_10_m10_new_cycle_week1.png)

## 5. Open Majors, re-checked on main (30f2674)

| ID                                         | Status        | Evidence                                                                                             | Where                                                                                                                                                                                                      |
| ------------------------------------------ | ------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M2 role chooser for invitees               | Fixed         | e2e + phone screenshot                                                                               | `src/routes/+page.server.ts`                                                                                                                                                                               |
| M3 note for a "Setting up" client vanishes | Still open    | Code: notes are listed with `journeyId: journey.id`, saved with `journeyId: null`                    | `coach/session/[clientId]/+page.server.ts:86-90, 206-210`                                                                                                                                                  |
| M4 alerts on completed journeys            | Still open    | Browser, screenshot above                                                                            | `src/lib/server/buildClientSummary.ts:327, 341, 387`                                                                                                                                                       |
| M5 reminders link to the legacy check-in   | Still open    | Code                                                                                                 | `emailTemplates.ts:249, 306, 314`; `smsTemplates.ts:13, 18`; Today "Add another check-in" `today/+page.svelte:336`; hub `individual/+page.svelte:215`                                                      |
| M6 two reviewer add forms                  | Still open    | Browser: Feedback tab form has no relationship or cadence                                            | `individual/feedback/+page.server.ts` addReviewer                                                                                                                                                          |
| M7 raw markdown in the weekly insight      | Still open    | Browser, screenshot above                                                                            | `today/+page.svelte:351` (`whitespace-pre-wrap` on raw text)                                                                                                                                               |
| M10 new journey at week 1                  | Still open    | Browser, screenshot above                                                                            | `individual/new-cycle/+page.server.ts`                                                                                                                                                                     |
| M11 "overdue" on journey days 0-2          | Still open    | Code read, not run                                                                                   | `src/jobs/remind-overdue-prompts.ts:39` (`daysIn % 7 === 3` is the only skip)                                                                                                                              |
| M14 streak copy in days                    | Still open    | Code read, not run                                                                                   | `checkin/+page.svelte:26, 29`; `emailTemplates.ts:619, 634`                                                                                                                                                |
| M15 invented stats                         | Still open    | Code                                                                                                 | "98% open rate vs 20%" `reviewers/+page.svelte:179`; "top 20% of committed leaders" `checkin/+page.server.ts:212`; "Research shows... 6 weeks" `:219`; "update within 24 hours" `checkin/+page.svelte:207` |
| M22 "request a new link" dead end          | Partly better | Browser: recovery button exists, but the individual's only action refuses while a newer link is live | `src/lib/server/feedbackToken.ts:62-96`                                                                                                                                                                    |

## 6. New minor findings

- **Opted-out reviewer still shows "Generate Feedback Link"** on `/individual/reviewers`. Clicking it returns "has opted out" (nothing is sent), but the button shouldn't be offered. See the opt-out screenshot above.
- **Invited client's onboarding doesn't name the coach.** The chooser is gone, but nothing says "Sarah invited you". The October plan suggested naming the coach.
- **Footer claims "Enterprise-grade security"** on every page. Worth checking it's a claim we want to make before testers.

## 7. Recommended next five

| #   | Fix                                                                                                                          | Effort |
| --- | ---------------------------------------------------------------------------------------------------------------------------- | :----: |
| 1   | M7: render the weekly insight as markdown on Today (and Insights)                                                            |   S    |
| 2   | M4: skip alerts unless `journey.status === 'ACTIVE'`, and cap the displayed week at the journey length                       |   S    |
| 3   | M5: point reminder emails, SMS, Today's "Add another check-in" and the hub link at `/individual/today`                       |   S    |
| 4   | M22: let the individual reissue when a newer link is live (expire it and send a fresh one) from the page the email points to |   M    |
| 5   | M3: list notes with `journeyId: null` for the client too, or attach them to the journey when it starts                       |   S    |

Then M15 (delete the four stats; a few lines), M11 and M14, and the two minor items above.

## 8. Not verified

- Twilio STOP/START for reviewer phones: the webhook checks Twilio's signature, so it can't be faked locally. Please text STOP from a test reviewer phone once.
- M11 and M14 were confirmed by reading the code, not by running them.
- October section 7 env items were not rechecked: Clerk live keys, Sentry DSN, Upstash, `PUBLIC_APP_URL` scheme, SendGrid domain auth, Vercel plan for hourly crons, Twilio inbound URL.

## Method

Two persona passes with a QA agent driving headless Chromium at 1280px and 390px, against `npm run dev` on the fix branch with a local Postgres 16, Clerk dev instance, `EMAIL_MODE=mock` and `SMS_MODE=mock`. Links were read from the mock email log. Where time mattered, rows were backdated in the local database and the job routes were called directly. Personas and scoring are the same as the October report.
