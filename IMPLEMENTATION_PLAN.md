# Printy — Implementation Plan

Status: **Draft for review.** Nothing is implemented until this plan, PRD.md, ARCHITECTURE.md and DATABASE.md are approved.

Each phase ends in a **review gate**: a working, deployed preview plus passing CI. Requirement IDs refer to PRD.md. Phase durations are left to the team; no estimates are invented here.

```mermaid
flowchart LR
  P0[0 Foundation] --> P1[1 Auth & roles] --> P2[2 Catalog & companies] --> P3[3 Designs & cart]
  P3 --> P4[4 Checkout & payments] --> P5[5 Fulfilment] --> P6[6 Admin & payouts] --> P9[9 Hardening & launch]
  P5 --> P7[7 AI Premium]
  P0 --> P8[8 Game - parallel track]
  P7 --> P9
  P8 --> P9
```

Phase 8 (game) depends only on Phase 0, so it can run in parallel and be ready early for the academic presentation.

---

## Phase 0: Foundation

**Tasks**
1. GitHub repo, branch protection on `main` (PR + green CI required), Dependabot, secret scanning.
2. Vite + React + TS (strict) + Tailwind. Path aliases. ESLint + Prettier.
3. ESLint `no-restricted-imports` rules for feature boundaries and game isolation (ARCHITECTURE.md §7).
4. i18n setup: `ka` default, `en`; `common` namespace; language switcher; key-parity script.
5. Design tokens in `tailwind.config` (ARCHITECTURE.md §9), Georgian-capable font, base UI components (Button, Input, Card, Dialog, Toast, EmptyState with Pip).
6. Supabase: local (`supabase init`), staging and production projects. Generated types script.
7. Vercel project: preview per PR, production on `main`. `vercel.json` with SPA rewrite + security headers.
8. CI: typecheck, lint, unit tests, i18n parity, build, "build without `src/game`" job, bundle secret grep.
9. App shell: header, footer, layouts per area, 404, error boundary.

**Exit criteria**: preview URL renders the shell in Georgian, switches to English, and CI is green, including the empty game-removal job.

---

## Phase 1: Auth, profiles, roles

**Scope**: AUTH-01, 03, 04, 06; AUTH-02 (S).

**Tasks**
1. Migration: enums, `profiles`, `addresses`, `countries`, `platform_settings`, helper functions, `on_auth_user_created`, `protect_profile_columns`, `audit_log`.
2. RLS + pgTAP tests for these tables. CI job runs pgTAP against local Supabase.
3. Auth pages (sign up, sign in, verify email, reset, callback), AuthProvider, route guards.
4. Account pages: profile, locale (persisted to profile), addresses.
5. Admin bootstrap: seed migration / CLI script to promote the first admin by email (no UI path).

**Acceptance**: AC-1 (for profiles), AC-11. A customer cannot set their own `role` via the API (pgTAP).

---

## Phase 2: Catalog and company onboarding

**Scope**: CAT-01..04, 06; COMP-01..03; ADM-01, 02; AC-2.

**Tasks**
1. Migration: `categories`, `product_types`, `companies`, `company_members`, `offerings`, `offering_prices`, `offering_quantity_tiers`, public views, protect triggers, RLS + pgTAP.
2. Seed the 7 categories and initial product types with option schemas + print specs **(needs product input: sizes, paper types per category)**.
3. `shared/pricing.ts` + unit tests (tiers, rounding, missing option combination).
4. Public catalog: home, category, product type comparison with filters/sort, offering page with configurator and live price, company profile.
5. Partner application form → `pending` company.
6. Admin: company applications list, approve / reject / suspend with reason (audited). Category / product type editor (JSON option schema with form UI).
7. Company workspace: dashboard skeleton, offerings CRUD with price grid per option combination, tiers, activate/pause.

**Acceptance**: AC-2. A company only sees and edits its own offerings (pgTAP). Price shown equals `pricing.ts` output for all test fixtures.

---

## Phase 3: Designs and cart

**Scope**: DES-01, 02, 05; DES-03, 04 (S); ORD-01, 02 (cart part).

**Tasks**
1. Migration: `designs`, `cart_items`, storage buckets + storage policies.
2. Upload component: type / size validation, progress, UUID path.
3. `preflight` Edge Function: dimensions / DPI vs product type spec. Warnings shown in the configurator.
4. Simple flat mockup preview (CSS overlay on the product type image).
5. Saved designs library.
6. Cart: add / update / remove, grouped by company, prices computed live.

**Acceptance**: AC-8. A design uploaded by customer A is not readable by customer B or by an unrelated company (storage tests).

---

## Phase 4: Checkout and payments

**Blocked by**: Q1 (provider), Q2 (funds holding), Q3 (commission default, fees). Payment work cannot start without these decisions. A provider-agnostic interface + mock provider can be built first.

**Scope**: ORD-03..07; AC-3, 4, 5, 9.

**Tasks**
1. Migration: `payments`, `orders`, `order_items`, `order_status_history`, `order_transitions`, `webhook_events`, `refunds`, `transition_order()`, protect + transition triggers, RLS + pgTAP.
2. `PaymentProvider` interface in Edge Functions (`createPayment`, `verifyWebhook`, `refund`) with a **mock provider** for local / preview, then the real provider adapter.
3. `checkout` function: validate, recompute prices, split per company, snapshot commission rate, create rows in one transaction, create payment session.
4. `payment-webhook` function: signature, idempotency, amount check, transition to `paid`, set `accept_deadline`.
5. Checkout UI: address / delivery per company group, summary, redirect, return page with polling for status.
6. Confirmation email (via outbox + `notify`; email provider **[TBD]**).
7. `shared/orderStatus.ts` + equality test with the `order_transitions` table.

**Acceptance**: AC-3, AC-4, AC-5 (snapshot part), AC-7, AC-9. E2E: full purchase with mock provider.

---

## Phase 5: Fulfilment, chat, disputes, reviews

**Scope**: LIFE-01..08; COMP-04, 06 (earnings view part); REV-01, 02; AC-6, AC-10.

**Tasks**
1. Company order inbox, order detail, accept / reject, status buttons driven by `orderStatus.ts`, tracking note, file download via signed URLs.
2. Customer order list + detail timeline, cancel (allowed states), confirm delivery.
3. `order_messages` chat with attachments (`order-attachments` bucket), Supabase Realtime subscription.
4. Notifications: in-app bell + email on every status change, in recipient's locale.
5. `pg_cron` jobs: accept timeout → refund; auto-complete; stale `pending_payment` cancel.
6. `complete_order()`: commission calculation.
7. Disputes: open (customer), view (company), resolution UI comes in Phase 6.
8. Reviews: form after completion, display on company and offering pages with an empty state.
9. Company earnings view (read-only).

**Acceptance**: AC-5 (completion part), AC-6, AC-7, AC-10. E2E: order from paid to completed with both roles. Timeout job refunds an unaccepted order (test with shortened setting).

**Blocked by**: Q4 (timeouts, windows); defaults can be configured and changed later.

---

## Phase 6: Administration and payouts

**Scope**: ADM-03..10; COMP-05, 07; ORD-08 (S).

**Tasks**
1. Admin orders: search / filter, detail incl. chat, forced transitions with mandatory reason.
2. Dispute resolution: complete / partial refund / full refund, calling the `refund` function.
3. Commission settings: global + per company, range-checked, audited. Shows "applies to new orders only".
4. Payouts: compute owed amounts per company for a period, create payout, mark paid with bank reference. Company sees payout status.
5. IBAN management (owner only) with admin verification flag.
6. Staff invites for companies.
7. Users: list, block, change role (audited).
8. Review moderation (hide with reason).
9. Audit log viewer.
10. Operational dashboard from real data (orders by status, GMV, commission per period). Empty states before data exists.
11. Invoice PDF for business customers **(blocked by Q6)**.

**Acceptance**: every admin mutation produces an `audit_log` row (pgTAP). Payout totals equal the sum of the completed orders' net amounts in fixtures.

---

## Phase 7: AI Premium

**Blocked by**: Q1 (recurring billing support), Q5 (AI provider, quota, policy).

**Scope**: AI-01..06; AC-12.

**Tasks**
1. Migration: `subscriptions`, `ai_generations`, quota in `platform_settings`.
2. `subscription-webhook` + subscribe / cancel UI (50 GEL / month, price from config).
3. `ai-generate` function: subscription + quota check, prompt validation + moderation, aspect ratio / resolution from product type spec, store outputs as `designs` (source `ai`).
4. "Create with AI" UI: prompt (ka / en), variants, pick → saved design → configurator.
5. Usage display (remaining quota this period).

**Acceptance**: non-subscribers and over-quota users are refused server-side (test calls the function directly). AC-12 grep passes.

---

## Phase 8: Educational game (parallel track)

**Depends on**: Phase 0 only. Full spec: GAME_REQUIREMENTS.md.

**Tasks**
1. `src/game/` scaffold: own router subtree, own i18n namespace, own components, localStorage progress.
2. Lazy route registration behind `VITE_ENABLE_GAME`.
3. Shared game systems: level map, Pip guide dialog, scoring, presentation mode (keyboard, full screen, reset).
4. Levels 1–7 (one PR per level).
5. Assets: optimised WebP from the provided Pip-style illustrations **(blocked by Q8 for licence confirmation)**.
6. Tests: isolation test (no Supabase / marketplace imports), "build without game" CI job, unit tests for each level's scoring logic.

**Acceptance**: GAME_REQUIREMENTS.md §9.

---

## Phase 9: Hardening and launch

**Tasks**
1. Security review against ARCHITECTURE.md §6 (S-1..S-14). Supabase security advisor clean. CSP verified.
2. Accessibility audit (axe + manual keyboard / screen-reader pass) in both languages.
3. Performance: Lighthouse on catalog pages, image optimisation, code splitting check.
4. Legal pages (terms, privacy, cookies, partner agreement) **[from legal counsel, not written by engineering]**.
5. Error tracking + alerting on webhook failures.
6. Backups and restore drill on staging.
7. Production data: categories, product types, countries, settings. First admin. Real partner companies onboarded through the normal application flow.
8. Launch checklist sign-off.

---

## Cross-cutting definition of done (every PR)

- Typecheck, lint (including isolation rules), unit tests and i18n parity pass.
- New tables have RLS + pgTAP tests for allowed **and** denied cases.
- New UI text exists in `ka` and `en`. Georgian reviewed by a native speaker.
- No secrets in client code. Money as integer tetri.
- Migration is forward-only and runs on a fresh database.
- Requirement IDs referenced in the PR description.

## Risks

| Risk | Mitigation |
|---|---|
| Payment provider lacks marketplace or recurring features | Provider-agnostic interface. Manual payouts in MVP. Decide Q1 before Phase 4. |
| Legal constraints on holding funds | Legal review before Phase 4 (Q2). Fallback: split payments at provider. |
| RLS mistakes leak data | pgTAP for every policy, public views with explicit columns, security advisor in CI. |
| Price drift between client and server | Single `shared/pricing.ts` used by both. Server is authoritative. |
| Georgian typography / translation quality | Native-speaker review in DoD, Georgian-capable font chosen in Phase 0. |
| Game coupling creeps in | ESLint rules + CI build without the game folder. |
| Asset licensing of AI-generated mascot | Confirm terms (Q8) before public launch. |

## Review checklist for this plan

Before Phase 0 starts, please confirm or answer:
1. Roles, scope and non-goals in PRD.md §1–2.
2. Order state machine (ARCHITECTURE.md §5) and assumption that Printy collects and pays out.
3. Library choices in ARCHITECTURE.md §2.1.
4. Open questions Q1–Q8 in PRD.md §9, or which defaults to use until answered.
5. Game level design in GAME_REQUIREMENTS.md §4.
