# African Mafia — Membership & Settings Architecture (Phase 1)

**Inspected:** 2026-12-31 · Repo: `Desktop/Mafia/platform`

## Stack (reuse)

| Layer | Existing |
|-------|----------|
| Framework | Next.js 15 App Router (`src/app`) |
| Auth | Supabase email/password, `middleware.ts` guards `/app` |
| DB | Supabase Postgres — `001_foundation.sql`, `002_bagman_ledger.sql` |
| Profiles | `profiles` — `role` (member/admin), `standing` (pending/cleared/suspended) |
| Landing | Static `index.html` — ₦10,000 init / ₦5,000 monthly copy, clearance form → `POST /api/clearance` |
| Theme | `desk-theme.ts` + CSS vars (`mafia-gold`, `desk-emerald`, `midnight-cobalt`, `stealth-monochrome`), localStorage |
| Settings UI | **Modal only** (`desk-settings-modal.tsx`) — themes, not full Settings |
| Billing | **None** — no plans, invoices, or payment tables |

## Gaps (directive)

- Full **Settings** (Profile, Wallet, Theme, Security, Preference, Founder-only Admin)
- **Manual** NGN OPay + configurable USD crypto (no auto card/subscription APIs)
- Application → invoice → receipt → **Founder verify** → invitation → activation
- **Subscription / grace** enforcement server-side
- Founder **Admin** (members, payments, revenue) with audit log
- No Supabase auth user until invitation activation

## Reuse plan

- Extend `profiles` + RLS; add `founder` role (Admin area server-gated)
- Keep desk sections unchanged; add `/app/settings/*`, `/app/membership/*`, `/app/admin/*`
- Replace clearance-only flow with membership application (landing link can point to platform `/apply`)
- `bagman_user_prefs` extended via `member_settings`
- Theme tokens remain CSS variables; persist to `member_settings`

## Founder configuration required

- Run migration `003_membership_billing.sql`
- Set one user `role = founder` (`ensure-member.mjs … founder` or SQL)
- Supabase Storage buckets: `payment-receipts`, `avatars` (private receipts)
- Optional: `FOUNDER_EMAIL` in `.env.local`
- **USD crypto:** enable in Admin → Settings when wallet/network/asset configured (no invented addresses)

## Implementation phases (this repo)

| Phase | Status |
|-------|--------|
| 1 Inspect | This document |
| 2 DB + RLS | `003_membership_billing.sql` |
| 3 Applications + invoices | API + `/apply` |
| 4 NGN OPay + receipts | Payment submission + storage |
| 5 Crypto UI (disabled) | Config table + UI state |
| 6 Founder review | `/app/admin` APIs |
| 7 Invitations + activation | `/activate` |
| 8 Renewals | `/app/membership` |
| 9 Revenue dashboards | Admin views |
| 10 E2E tests | Manual checklist in directive |