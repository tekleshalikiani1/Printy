# Printy — Your ideas. Printed.

Printy is a Georgian print-on-demand **marketplace**: customers compare independent printing companies on price, production time and delivery, upload a design, and order. Printy does not print anything itself.

This repository is the **academic demonstration build**: the marketplace, a Supabase backend, and a seven-level educational game at `/game` ("Printy — Build Your Printing Empire") that explains the startup for a university presentation.

> Status: demonstration. Printing companies and prices in the seed data are **fictional and labelled demo**. No payment provider or AI provider is connected (see [Known limitations](#known-limitations)).

---

## Business concept

| | |
|---|---|
| Problem | Ordering a print means contacting several print shops one by one, with unclear prices and slow replies. |
| Solution | One marketplace that lists verified printers side by side, with file upload, quality pre-check and order tracking. |
| Customers | Individuals first (gifts, posters, mugs), businesses second (business cards, branded merchandise). |
| Revenue | 15–18 % commission on **completed** orders; optional AI Premium design subscription, 50 GEL/month. |
| Market | Georgia first; Azerbaijan, Armenia and Poland later. |
| Grant request (academic version) | 25,000 GEL: AI tools and technology 10,000 · marketing 12,000 · infrastructure and operations 3,000. |

Planning documents: [PRD.md](PRD.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [DATABASE.md](DATABASE.md) · [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) · [GAME_PLAN.md](GAME_PLAN.md) · [DESIGN.md](DESIGN.md) · [QA_REPORT.md](QA_REPORT.md).

## Technology stack

- **Frontend:** React 19, TypeScript (strict), Vite, Tailwind CSS 4, React Router, react-i18next (Georgian default, English), lucide icons
- **Backend:** Supabase: PostgreSQL with Row Level Security, Auth, Storage, Edge Functions (Deno)
- **Testing:** Vitest, PGlite (Postgres in WASM) for RLS tests, Playwright, axe-core
- **Hosting:** Vercel (static SPA) + Supabase (hosted)

## Architecture

```
Browser (React SPA on Vercel)
 ├─ marketplace screens ── src/lib/store.tsx ──┬─ demo mode: localStorage (no env vars)
 │                                             └─ src/lib/remote.ts ─► Supabase (anon key + user JWT)
 ├─ academic layer  src/academic/   (VITE_ACADEMIC_MODE)
 └─ /game  src/game/   isolated; gets an injected progress store from src/app/routes/gameRoute.tsx

Supabase
 ├─ PostgreSQL: RLS on every table; prices, order status, roles changed only by SECURITY DEFINER functions
 ├─ Storage: private "designs" bucket (per-user folders), public "company-media"
 └─ Edge Function ai-generate: provider abstraction (demo provider until a real one is configured)
```

Key rules: the browser never holds a secret key; prices are recomputed in the database (`place_order`); order status moves only through `transition_order` and the table `order_transitions` (mirrors `shared/orderStatus.ts`); admin role cannot be self-assigned. Details: [ARCHITECTURE.md](ARCHITECTURE.md).

```
src/
  app/          router, layout, role guard, game bridge route
  pages/        marketplace screens and dashboards
  components/   UI kit, drawn product illustrations
  lib/          data store (demo + Supabase), Supabase client
  academic/     grant banner, guest mode, Start Game
  game/         engine, persistence, 7 levels (isolated)
  i18n/         ka (default) and en strings
shared/         pricing, order state machine, AI provider interface (used by app + Edge Function)
supabase/       migrations, seed, Edge Function, tests
e2e/            Playwright specs
public/assets/game/  Pip sprites and scene backgrounds (provenance file inside)
```

## Local installation

Requirements: Node.js 20+ (tested with 24), npm.

```bash
git clone https://github.com/tekleshalikiani1/Printy.git
```

```bash
cd Printy && npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Open http://localhost:5173. With the Supabase variables empty, the app runs in **demo mode**: data stays in your browser, and the sign-in page offers labelled demo accounts (customer, printer, admin).

## Environment variables

Copy `.env.example` to `.env.local`. Never commit `.env*` files; `.gitignore` excludes everything except `.env.example`.

| Variable | Where | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | browser (public) | Supabase project URL. Empty = demo mode. |
| `VITE_SUPABASE_ANON_KEY` | browser (public) | Supabase **anon** key. Protected by RLS. |
| `VITE_ACADEMIC_MODE` | browser | `true` shows the 25,000 GEL grant request, guest mode and Start Game. Set `false` for a commercial build. |
| `VITE_ENABLE_GAME` | browser | `false` hides `/game` without deleting it. |
| `AI_PROVIDER`, `AI_PROVIDER_API_KEY` | Supabase secrets only | Real AI generation in the Edge Function. Unset = demo provider. |

Everything prefixed `VITE_` ends up in the browser bundle. **Never** put the Supabase `service_role` key there. `npm run check:bundle` fails the build check if a non-anon key appears.

## Database setup

1. Create a Supabase project (region: Central EU / Frankfurt).
2. Link and push the migrations (Supabase CLI v3 needs `--remote` for hosted projects):

   ```bash
   npx supabase login
   ```

   ```bash
   npx supabase link --project-ref <project-ref>
   ```

   ```bash
   npx supabase db push --remote=<project-ref> --include-seed
   ```

   | Migration | Contents |
   |---|---|
   | `…0100_core` | profiles, printing_companies, product_categories, products, printing_offers, designs, carts, cart_items, RLS, role RPCs |
   | `…0200_orders` | orders, order_items, order_status_history, order_transitions, reviews, subscriptions, pricing, `place_order`, `transition_order`, `reorder` |
   | `…0300_storage_game` | Storage buckets + policies, game_sessions, game_progress |
   | `…0400_game_v2` | game total 0–700, players can reset their own progress |
   | `…0500_harden` | internal pricing function not callable by clients |

   `supabase/seed.sql` is **demonstration data** (generated from `src/data/catalog.ts` by `node scripts/gen-seed.ts`).
3. **Authentication → URL Configuration:** Site URL = your production URL; Redirect URLs = `http://localhost:5173/**` and `https://<your-vercel-domain>/**`.
4. **First admin.** Sign up in the app, then run this once in the SQL editor:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```

5. Before real users: configure **custom SMTP** (Authentication → Emails). The built-in mailer allows only a few emails per hour.

More detail and a connectivity checklist: [SETUP.md](SETUP.md).

## Game: Printy — Build Your Printing Empire

Open `/game` (or **Start Game** in the academic banner). No account needed: guests' progress is saved in the browser, and signed-in players' progress is saved to Supabase.

- Each completed level gives **100 points** (max **700**). Replaying a completed level never adds points.
- **Enter** starts / continues / retries; **P / N** previous / next level; **Restart** clears progress (with confirmation).
- Controls: keyboard, mouse and touch (tap and swipe). Every level can be won and lost; failed levels can be retried at once.
- Numbers in levels 4–6 are labelled **simulation**; level 7 targets are labelled **business targets**.

| # | Level | Thesis | How to play | Win / lose |
|---|---|---|---|---|
| 1 | The problem (≈ 20 s) | ბეჭდვის მომსახურების მოძიება რთული და ფრაგმენტულია. | Three-lane run; dodge "unclear price", "reply in 3 days", "one option". ← → / A D / tap / swipe | Reach the mug / 3 hits |
| 2 | The idea (≈ 15 s) | Printy აერთიანებს სტამბებს ერთ ციფრულ სივრცეში. | Collect the moving Speed, Simplicity and Choice ideas. Arrows / WASD / tap an idea to chase it | All three → marketplace unlocks / 20 s timer |
| 3 | The product (≈ 25 s) | აირჩიე პროდუქტი, დიზაინი, სტამბა და შეუკვეთე. | Pick product, design, demo printer; live preview; order. Click / tap / keys 1–3, Enter | Demo order placed / 40 s |
| 4 | The market (≈ 15 s) | მეტი არჩევანი, გამჭვირვალე ფასები და მარტივი შეკვეთა. | Race a generic "traditional ordering" pacer; collect three advantage tokens. ↑ ↓ / W S / tap a lane | Finish first / pacer finishes first |
| 5 | Go-to-market (≈ 15 s) | პირველ მომხმარებლებს ციფრული მარკეტინგითა და პარტნიორობით მოვიზიდავთ. | Activate Meta Ads, content marketing and printer partnerships; collect customer tokens. 1 2 3 / Space / tap | 100 customers / 20 s |
| 6 | Business model (≈ 15 s) | Printy იღებს საკომისიოს და AI გამოწერის შემოსავალს. | Process demo orders at 15–18 % commission; optional AI Premium 50 GEL. Enter / A / click | Revenue > operating costs / 20 s |
| 7 | The grant (≈ 20 s) | 25 000 ლარი Printy-ს ზრდისა და ტექნოლოგიური განვითარებისთვის. | Allocate 25,000 GEL in 1,000 steps to plan (10k / 12k / 3k); reveals 6-month targets: 20 partners, 1,000 users, 500 orders. ↑ ↓ ← → / + − buttons | Exact plan / wrong split submitted |

The game is isolated in `src/game/`: remove it by deleting that folder and `src/app/routes/gameRoute.tsx` (see [GAME_REQUIREMENTS.md](GAME_REQUIREMENTS.md) §8).

## Testing

```bash
npm test
```

Unit and database tests: pricing, order state machine, game engine and persistence, game isolation, and 21 RLS tests that load the real migrations into PGlite.

```bash
npm run e2e
```

Playwright (installs once with `npx playwright install chromium`): builds a demo-mode production bundle and runs marketplace, game (all 7 levels played with real input) and quality checks (mobile layout, broken links, console errors, axe accessibility).

```bash
npm run test:live
```

Probes RLS on your Supabase project using only the anon key from `.env.local`.

```bash
npm run check:bundle
```

Builds and scans the client bundle for secret keys.

Latest results and found issues: [QA_REPORT.md](QA_REPORT.md). Automated tests do not replace usability testing with real people.

## Deployment (Vercel)

1. Push this repository to GitHub.
2. In Vercel: **Add New → Project → Import** the GitHub repository. Framework preset **Vite** is detected; `vercel.json` sets build `npm run build`, output `dist`, SPA rewrites (direct links such as `/game` work) and security headers.
3. **Settings → Environment Variables** (Production and Preview): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ACADEMIC_MODE=true`, `VITE_ENABLE_GAME=true`. Redeploy after changing them (they are baked in at build time).
4. In Supabase, add `https://<your-project>.vercel.app/**` to **Redirect URLs** and set it as the **Site URL**.
5. Check the live URL: `/`, `/catalog`, `/game` and `/game/level/7` load directly; sign-up email links return to the site.

## AI tools used

- **Claude Code (Anthropic, Claude Opus model):** planning documents, application code, SQL migrations, tests, QA review and this README, written in sessions with the project owner, who reviewed and steered each step.
- **Google Gemini (image generation):** the Pip mascot character sheet and the four isometric scene backgrounds, created by the project owner and supplied for the game ([public/assets/game/PROVENANCE.md](public/assets/game/PROVENANCE.md)). Commercial-use licensing of these images has not been confirmed; they are used for the academic demonstration.
- The in-app "Create with AI" feature is a **demonstration**: designs are generated locally from geometric templates, not by an AI model.

## Known limitations

- **Payments are not connected.** Orders stay "awaiting payment" until an admin records a real offline payment; nothing is ever marked paid automatically.
- **AI generation is a demo provider**; the Edge Function `ai-generate` is written but not deployed.
- Supabase's built-in email sender is rate-limited (a few emails/hour): configure custom SMTP before inviting users.
- Live signed-in flows (upload, order, game score saving to the database) are covered by unit/RLS tests but not yet by an end-to-end run against the live project.
- Not implemented: order chat, disputes UI, invoices, email notifications, automatic timeouts (`pg_cron`), Google sign-in, creating new categories/product types from the admin UI.
- Public company rows expose `owner_id` and `commission_rate_override` (low risk; a public view is planned).
- Tested in Chromium only; main JS bundle ≈ 533 kB (161 kB gzipped).
- Seed printers, prices and the game's numbers are demonstration data, not market research.
