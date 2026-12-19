# Menopause Momentum by Menowave

Mobile-first web app, Phase 1 beta. Product source of truth: the founders' build handoff (v1.0, Dec 19 2026).

## Phase 1 scope (founder-approved)
1. Onboarding quiz → ranked results (up to 3) → choose Take Back Focus
2. Expert Fix delivery + all 14 experts
3. My Momentum: editable Actions, check-in circles, weekly counters, streaks (+ freezes on Plus)
4. Private journal (Plus)
5. Accounts (email code sign-in), saved progress, Free/Plus with Stripe **test** checkout

Deferred: admin UI (Club/MEC grants are a script for now), affiliates, advanced gamification, GHL/ManyChat, native apps.

## Stack
Next.js 16 (App Router, TypeScript, Tailwind 4) · Supabase (Postgres + Auth + Row Level Security) · Stripe Checkout/Billing Portal · Vercel.

## Where things live
| What | Where |
|---|---|
| Quiz wording (v1 legacy, v2 draft) | `src/content/quiz.ts` |
| Focuses, Fixes, 18 expert Actions | `src/content/focuses.ts` |
| Expert roster and bios | `src/content/experts.ts` |
| Scoring, streaks, access rules (pure, tested) | `src/lib/domain/` |
| Database schema + privacy rules | `supabase/migrations/` |
| Stripe webhook / checkout | `src/server/stripe.ts`, `src/app/api/stripe/` |
| Manual Club/MEC/comp access | `scripts/grant-access.mjs` |

## Run locally
```bash
npm install
npx supabase start          # needs Docker; prints local keys
cp .env.example .env.local  # fill in the local keys
npx supabase db reset       # applies migrations
npm run dev
```
Sign-in codes are visible in the local mail viewer at http://127.0.0.1:54324.

## Tests
```bash
npm test                    # unit + database privacy + billing tests (needs local Supabase)
npm run test:e2e            # phone-sized browser journey (needs `npm run build && npm start`)
```

## Privacy rules that must not regress
- Every user table is owner-only via RLS. Users cannot write memberships, fix unlocks, billing or audit tables.
- Journal: create/edit requires Plus at the database level; read/delete/export always allowed (no data loss on downgrade).
- Quiz answers stay in the browser until she signs in. Ranking is recomputed on the server.
- No health data in emails, Stripe, analytics, logs or marketing tools. Stripe gets email + opaque user id only.
- `NEXT_PUBLIC_BETA_SYNTHETIC_ONLY=true` until the privacy/security review is complete.

## Manual access (beta)
```bash
node --env-file=.env.local scripts/grant-access.mjs list --pending
node --env-file=.env.local scripts/grant-access.mjs grant --email her@x.com --tier club --source club_verified --until 2027-03-31 --note "On Skool roster"
node --env-file=.env.local scripts/grant-access.mjs revoke --email her@x.com --tier club
```

## Known gaps before real users
See `docs/beta-status.md`.
