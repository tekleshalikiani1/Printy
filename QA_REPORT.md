# Printy — QA report

Date: 2026-12-23 · Scope: whole codebase (marketplace, game, Supabase schema) · Author: automated QA + code review

Everything below was **actually executed** in this session. Nothing is marked passing that was not run. Automated tests are **not** a substitute for usability testing with real people (see §6).

## 1. How to rerun

| Suite | Command | Runs against |
|---|---|---|
| Unit + database (RLS) | `npm test` | Vitest; SQL migrations loaded into PGlite (Postgres 17, WASM) with a test-only Supabase shim |
| End-to-end | `npm run e2e` | Playwright (Chromium) on a **production build** in demo mode (Supabase env blanked), desktop 1280×720 + Pixel 7 mobile |
| Live RLS probes | `npm run test:live` | The real Supabase project `printy`, **anon key only** |
| Bundle secret scan | `npm run check:bundle` | Production build with the real `.env.local` |
| Type check + build | `npm run build` | `tsc -b` + Vite |

## 2. Results (final run)

| Suite | Result |
|---|---|
| `npm run build` (tsc + Vite) | ✅ passes |
| `npm test` | ✅ **46 passed**, 5 skipped (the live suite, opt-in) |
| `npm run e2e` | ✅ **20 passed** (19 desktop + 1 mobile), 0 failed |
| `npm run test:live` | ✅ **5 passed** (after pushing migrations `…0400` and `…0500`; before the push: 4 passed, 1 failed) |
| `npm run check:bundle` | ✅ 18 JS files, 1 embedded JWT (role `anon`), 0 problems |

### 2.1 Marketplace (Playwright, `e2e/marketplace.spec.ts`)

| Area | Test | Result |
|---|---|---|
| Registration | empty form → 4 field errors; short password rejected; valid → `/account` | ✅ |
| Printer registration | category required; application → `/company` "under review"; admin approves | ✅ |
| Login | invalid email error; each demo role lands in its area | ✅ |
| Role-based access | signed-out `/account` `/company` `/admin` → `/login?next=…` | ✅ |
| Unauthorized access | customer on `/admin`, `/company`; printer on `/admin` → role guard | ✅ |
| Open redirect | `/login?next=//example.com/phish` stays on the site | ✅ |
| Browsing | category filter (mugs → 1 product, all → 8), sort in URL | ✅ |
| Comparison | 4 approved printers listed; pending demo printer E hidden | ✅ |
| Customization | A2 × 10 from printer A shows ₾364.80 (3 840 × 0.95 × 10); 8×8 px upload → low-DPI warning | ✅ |
| Cart | two printers → split notice; subtotal = ₾364.80 + ₾22 | ✅ |
| Order creation | phone validation; 2 orders created as **awaiting payment**, never "paid"; no console errors | ✅ |
| Company order management | printer cannot accept unpaid order; admin records offline payment; accept → ready → ship; customer confirms; earnings show 15 % commission ₾54.72 and net ₾310.08 | ✅ |
| Input validation | offer production time 99 days → error "1-დან 60 დღემდე" | ✅ |

### 2.2 Game (Playwright, `e2e/game.spec.ts`, all input via real keyboard/mouse events, no test hooks)

| Test | Result |
|---|---|
| All 7 levels in one uninterrupted run → final screen, 700/700, no console errors | ✅ (55.9 s automated; see §6) |
| Previous / Next buttons and `N` key; Next disabled on level 7 until completed | ✅ |
| Duplicate points: replaying level 3 shows "points already counted", score stays 100 | ✅ |
| Loss + retry: wrong grant split → "not this time", retry → win, score 200 | ✅ |
| Guest mode from the landing page, progress persists after refresh (`{"completed":[3]}`) | ✅ |
| Restart (confirm dialog) → 0/700, still 0 after refresh | ✅ |

Unit tests (`src/game/game.test.ts`, 15 tests): scoring, transitions, duplicate prevention, guest persistence round-trip and invalid data, **authenticated persistence via an injected store** (writes only new levels, total = levels × 100, local fallback on failure, reset clears account), ≤ 12-word copy per level in both languages, grant budget never exceeded.

### 2.3 Additional checks (`e2e/quality.spec.ts`)

| Check | Result |
|---|---|
| Mobile (Pixel 7) and desktop: no horizontal scroll on 15 screens incl. 3 dashboards | ✅ |
| Console errors / uncaught exceptions on those screens | ✅ none |
| Broken links: crawled 16+ internal pages from `/` | ✅ none broken |
| Accessibility: axe-core WCAG 2 A/AA on 15 screens + a game level in play | ✅ 0 violations (after fix #4) |
| Unknown route → custom 404 | ✅ |

### 2.4 Supabase Row Level Security

PGlite (`supabase/tests/rls.test.ts`, 21 tests, real migration files): role escalation blocked (signup metadata, self-update, non-admin RPC, anon RPC); companies cannot approve themselves, cannot write other companies' offers, see only their assigned orders; customers see only their own data; clients cannot insert/update orders; server-side pricing; only system/admin can mark paid; illegal transitions refused; commission at completion; reviews only for own completed order, once; storage folder isolation; game progress owner-only and range-checked; totals up to 700; owner-only reset; pricing function not callable by clients; every public table has RLS.

Live project (`supabase/tests/live-rls.test.ts`, anon key):

| Probe | Result |
|---|---|
| anon reads profiles, orders, order_items, carts, cart_items, designs, subscriptions, game tables, audit log → 0 rows | ✅ |
| anon sees only approved companies; pending company's offers hidden | ✅ |
| anon cannot insert offers, place orders, call `register_company` / `admin_set_role` / `set_commission` | ✅ |
| anon cannot upload to the private `designs` bucket | ✅ |
| anon cannot call `compute_unit_price` | ✅ after migration `20261223000500_harden.sql` (was ❌ before the push) |

### 2.5 Environment variable handling

- `.env`, `.env.*` ignored except `.env.example` (no git repository exists yet, so this could not be verified with `git check-ignore`).
- `.env.local` holds only `VITE_SUPABASE_URL` and the anon key. The service-role key was never written anywhere.
- Bundle scan: the only JWT in the client bundle has role `anon`; no `service_role`, `AI_PROVIDER_API_KEY` or secret-shaped keys. (A first run flagged `sb_secret_`; it was supabase-js's own prefix check, not a key, and the scan was tightened.)
- Without Supabase env the app runs in clearly labelled demo mode (verified by the E2E build).

## 3. Code review summary

Checked: no `dangerouslySetInnerHTML`/`eval`; uploaded SVGs are never rendered inline; AI SVGs shown only through `<img>` (no script execution); all money/status writes go through `SECURITY DEFINER` functions with actor checks; role-changing RPCs revoked from `public`/`anon`; storage paths bound to the uploader's folder by policy and table check.

## 4. Issues found

| # | Severity | Issue | Status |
|---|---|---|---|
| 1 | High (UX bug) | Game: the key press that ended level 7 also pressed the newly focused "Next" button, skipping the win screen (affects keyboard users) | **Fixed** (overlay ignores input for 350 ms); retested ✅ |
| 2 | Medium (security) | `compute_unit_price` (SECURITY DEFINER) executable by anyone → prices of hidden/pending offers could be queried | **Fixed** in migration `20261223000500_harden.sql`, pushed to the live project; PGlite test ✅, live probe ✅ |
| 3 | Medium (security) | Open redirect hardening: `?next=` accepted any value starting with `/` (e.g. `//evil.com`); browser test showed React Router kept it on-site, but the guard relied on that | **Fixed** (`shared/safeNext.ts`, unit test ✅, E2E ✅) |
| 4 | Low (a11y) | Game helper hints (`Enter`, `P · N`, control hints) below 4.5:1 contrast | **Fixed**, axe ✅ |
| 5 | High (visual, reported by user) | Pip sprites had a black box: the source WebP's alpha was dropped by the ffmpeg WebP decoder | **Fixed** (converted with macOS `sips`, alpha verified = 0 at corners; cache-busted `?v=3`); screenshot verified |
| 6 | Medium (UX, reported by user) | Level 3 choices sometimes ignored clicks: buttons were re-created on every timer tick | **Fixed** (stable component, select on press); E2E ✅ |
| 7 | Low (UX, reported by user) | Level 1 obstacle labels hard to read; level 2 ideas static | **Fixed** (solid high-contrast obstacles, larger labels; ideas orbit, tap chases an idea) |
| 8 | Low (privacy) | Public `printing_companies` rows of approved companies include `owner_id` and `commission_rate_override` | **Open**: needs a public view with explicit columns (DATABASE.md §6) |
| 9 | Low (perf) | Main JS bundle ≈ 533 kB (161 kB gzip), mostly supabase-js + i18next | **Open** |

Test-only issues fixed along the way (not app bugs): ambiguous selector matching "…მიღებას" text; keys sent before a lazy-loaded level mounted.

## 5. Remaining limitations (not covered by automation)

- Migrations `20261223000400_game_v2.sql` and `20261223000500_harden.sql` were pushed to the live project on 2026-12-23 (`supabase db push --remote`); the project reports up to date.
- **Authenticated flows on the live project were not exercised end to end** (sign-up email confirmation, real sign-in, uploads to Storage, live orders, live game score persistence). They need a confirmed test account; the built-in Supabase mailer hit its rate limit during manual setup. They are covered at the logic level (unit tests with an injected store) and the database level (PGlite RLS tests), not as live E2E.
- E2E runs in **demo mode**, where role checks are client-side only; real authorization is enforced by RLS, which is tested separately (PGlite + live anon probes).
- Password recovery and Google sign-in were not tested (recovery needs email; Google is not implemented).
- Only Chromium was tested (no Safari/Firefox, no real devices).
- Payments and AI are demonstration features; no provider integration exists to test.

## 6. Human testing still required

Automated runs prove the flows work; they do not prove people understand or enjoy them. Before the presentation, observe at least a few real users (lecturer, students) and record:
- whether each level's goal is understood without help, and where they hesitate;
- real completion time (the bot finished all 7 levels in ≈ 56 s; the design target for a human demo is ≈ 125 s, **not measured**);
- whether mobile touch controls (swipe/tap) feel natural on a real phone;
- marketplace task success: find a product, compare printers, upload a design, place an order.
