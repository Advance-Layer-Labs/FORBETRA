# Forbetra

Real-time 360 coaching platform. Combines structured weekly self-reflection with continuous stakeholder feedback, AI-synthesized insights, and coach-facing intelligence.

**Live:** https://app.forbetra.com
**Repo:** https://github.com/k1bu/FORBETRA (Kieran's GitHub)

## Quick Start

```bash
npm install
# Copy .env.example to .env and fill in values
npx prisma migrate dev     # Apply migrations
npm run seed:comprehensive  # Seed test data
npm run dev                 # http://localhost:5173
```

## Stack

- **Frontend:** SvelteKit 2.47, Svelte 5.41, Tailwind CSS 4.1
- **Backend:** Node.js 22, TypeScript (strict mode)
- **ORM:** Prisma 6.19 → PostgreSQL (Neon)
- **Auth:** Clerk (email/SSO) via svelte-clerk
- **Email:** SendGrid (primary), Postmark (fallback)
- **SMS:** Twilio (A2P 10DLC) — campaign verified 2026-05-28 (TCR ID C9AJ2WU), end-to-end delivery confirmed 2026-05-29
- **AI:** Anthropic Claude API
- **Charts:** Chart.js
- **Webhooks:** Svix (Clerk webhook verification)
- **Deploy:** Vercel (adapter-vercel, Node 22.x runtime)

## Project Structure

```
src/
├── lib/
│   ├── components/     # Svelte components
│   ├── notifications/  # Email + SMS (providers/, templates)
│   ├── prompts/        # AI prompt templates
│   ├── server/         # Server-only utilities (auth, db)
│   ├── stores/         # Svelte stores
│   ├── utils/          # Shared utilities
│   └── validation/     # Zod schemas
├── jobs/               # Cron job logic (remind, insights, etc.)
├── routes/
│   ├── admin/          # Admin dashboard + settings
│   ├── api/            # API endpoints (jobs, debug, webhooks)
│   ├── coach/          # Coach dashboard, invitations, session view
│   ├── individual/     # Individual hub, dashboard, insights, stakeholders
│   ├── onboarding/     # 5-step onboarding wizard
│   ├── stakeholder/    # Stakeholder feedback submission
│   ├── settings/       # Legacy settings (being replaced by role-specific)
│   └── ...             # sign-in, sign-up, privacy, terms, prompts
prisma/
├── schema.prisma       # Data model
├── prisma.config.ts    # Prisma config
└── migrations/         # Migration history
docs/
├── roadmap.md          # Tier 1-4 feature roadmap
├── expert-panel-review.md  # 5-person UX/product audit
├── expert-panel-ux-redesign.md
├── expert-panel-growth-strategy.md
├── ux-evaluation-framework.md  # Systematic UX scoring (10 dims, 8 personas, 16 scenarios)
├── ux-baseline-assessment.md   # Baseline scores (Platform: 6.87) + 34 issues + prioritized fix list
└── session-prep-feb27.md   # Collaboration prep with Kieran
```

## User Roles

- **Individual** — Client receiving coaching. Reflects weekly, views insights, manages stakeholders.
- **Coach** — Facilitates cycles, reviews AI insights, prepares for sessions.
- **Stakeholder** — Provides 360 feedback on an individual (via tokenized link).
- **Admin** — Platform operations, user management, preview/impersonation.

## Key Commands

```bash
npm run dev              # Dev server
npm run build            # Production build (runs prisma generate + vite build)
npm run lint             # Prettier check + ESLint
npm run format           # Prettier write
npm run check            # Svelte type checking
npx prisma migrate dev   # Create/apply migrations
npx prisma studio        # Visual DB browser
npm run seed:comprehensive   # Full seed data
npm run seed:test-data       # Minimal test data
npm run seed:clean           # Remove seed data
npm test                     # Vitest unit tests
npm run test:e2e             # Playwright browser tests (see e2e/README.md)
npm run qa:signin / qa:walk  # Ad-hoc signed-in browser walk with screenshots
```

**QA rule:** any user-facing change gets a real browser check (`npm run test:e2e` plus a `qa:walk` of the changed screens), not just a code read.

## Cron Jobs (Vercel)

Defined in `vercel.json`, authenticated via `CRON_SECRET` = `JOB_SECRET_TOKEN`:

| Job                          | Schedule (UTC)        | Route                                |
| ---------------------------- | --------------------- | ------------------------------------ |
| Base reminders               | Every hour            | /api/jobs/remind-base                |
| Overdue reminders            | Every hour            | /api/jobs/remind-prompts             |
| Reviewer feedback reminders  | Weekdays 15:00        | /api/jobs/remind-feedback            |
| AI insight generation        | Sundays 20:00, in-app | /api/jobs/generate-insights          |
| Coach prep                   | Mondays 07:00, in-app | /api/jobs/coach-prep                 |
| Cycle completion             | Daily 01:00           | /api/jobs/complete-cycles            |
| Reviewer impact summaries    | 1st of month 10:00    | /api/jobs/stakeholder-impact         |
| Individual monthly summaries | 1st of month 10:00    | /api/jobs/individual-monthly-summary |
| Scorecard shift alerts       | Sundays 21:00         | /api/jobs/notify-scorecard-shifts    |

Base and overdue reminders send only when the current hour in the person's timezone matches `notificationTime` (default 09:00 UTC). The overdue job skips journey day 3. Insight generation and coach prep write records for the app. They do not send email or SMS. Hourly crons need a Vercel plan that allows them.

## Deployment

- Vercel project: `winning-mind-ai/forbetra`
- Auto-deploys from `main` branch pushes
- Env vars: Set via `vercel env add` — **always use `printf '%s' 'value' | vercel env add NAME env`** (never `echo`, it adds trailing newlines)
- Redeploy manually: `npx vercel deploy --prod`

## Current Status (May 30, 2026)

- **Tier 1 (Ship-Blocking):** Complete
- **Tier 2 (Competitive Differentiation):** Complete (shipped March 2026)
- **Tier 3 (Best-in-Class):** Complete — all 8 items shipped
- **Tier 4 (Market Expansion):** Not started — deferred until post-scale real-world testing
- **Email:** Working via SendGrid
- **SMS:** Live. A2P 10DLC verified 2026-05-28 (TCR ID C9AJ2WU); end-to-end delivery confirmed 2026-05-29. `/sms-consent` + `/sms-terms` pages live. Single number `+16196482741` on messaging service `MG3e4cfc...`
- **AI:** Anthropic key configured, insights/coach-prep/chat functional
- **Vercel auto-deploy:** Reconnected 2026-05-28 (Advance-Layer-Labs org → Vercel GitHub App). Merges to `main` auto-deploy
- **Next focus:** Real-world testing at scale before any new feature work
