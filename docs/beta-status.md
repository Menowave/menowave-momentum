# Beta status (Dec 19, 2026)

## Working and tested (local, synthetic data)
- Quiz v2 draft (9 categories, stable ids, none/N/A/prefer-not exclusive, save-as-you-go on device) → ranked results (legacy scoring, ties by legacy order, max 3, nothing invented) → choose focus.
- Email code sign-in (6-digit code + link fallback). Quiz answers move into the account only after sign-in; server re-scores.
- Free: one Expert Fix (locked in once opened; can change focus until then), one personal Action, check-ins, streak, expert directory, locked previews.
- Plus: all matched Fixes, 2 editable expert Actions + same personal Action, journal, streak freezes, change focus any time (old expert Actions archived, never deleted).
- Stripe: test-mode checkout, billing portal, signed webhook with replay protection, return-page reconciliation, duplicate-subscription guard, live keys blocked.
- Account: export all data (JSON), delete account (cascades + cancels subscription), Club/MEC access request queue, marketing consent separate.
- Safety: 988/911 help card on results when low/hopeless mood is selected; /help page always free.
- Tests: 51 unit/database/billing + 2 end-to-end (phone-size browser) passing.

## Needs founders before real women use it
| Item | Owner |
|---|---|
| Approve quiz v2 wording + ranking comparison vs legacy | Jen + Suzi |
| Approve 18 Actions and 9 Fix summaries (all DRAFT) | Experts |
| Verify each Fix asset (type, length, captions, rights) and send files/links | Suzi |
| Approved photos: Jen + Suzi, 14 headshots; real favicon + wordmark (current mark is a placeholder) | Suzi |
| Clinician review of safety copy (/help, results help card) | Clinician on team |
| Privacy policy, terms, support email; privacy/health-data review (FTC Health Breach Notification Rule, state laws like WA My Health My Data) | Founders + privacy advisor |
| Approved Skool Club checkout link + MEC page link | Suzi |
| Freeze rule (1 per 7-day streak) and Free Fix rule sign-off | Suzi |
| Custom email sender (Supabase's built-in email only reaches team members) | Setup step |

## Known limitations
- No admin screen yet: Club/MEC/comp access via `scripts/grant-access.mjs`.
- No reminders/notifications; no 60-day/14-day emails (in-app prompts only).
- Results email beyond the sign-in email is not built.
- Analytics not added (deliberately: none until consent and a health-safe tool are chosen).
