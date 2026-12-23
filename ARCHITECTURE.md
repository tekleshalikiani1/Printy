# Printy — Architecture

Status: **Draft for review** · Version 0.1

Stack (fixed): React · TypeScript · Vite · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage, Edge Functions) · GitHub · Vercel.

---

## 1. System overview

```mermaid
flowchart LR
  subgraph Browser
    SPA[React SPA<br/>Vite build on Vercel]
    GAME[/game bundle<br/>lazy, isolated/]
  end
  subgraph Supabase
    AUTH[Auth]
    PG[(PostgreSQL<br/>RLS on every table)]
    ST[Storage<br/>private buckets]
    EF[Edge Functions]
  end
  PAY[Payment provider TBD]
  AI[AI image provider TBD]
  MAIL[Email provider TBD]

  SPA -- anon key + user JWT --> AUTH
  SPA -- PostgREST, RLS --> PG
  SPA -- signed URLs --> ST
  SPA -- invoke --> EF
  EF -- service role --> PG
  EF --> PAY
  PAY -- webhook --> EF
  EF --> AI
  EF --> MAIL
  GAME -. no network calls to Supabase .- SPA
```

Principles:

1. **The database is the security boundary.** The browser only holds the anon key + the user's JWT. Every table has Row Level Security. UI route guards are for UX only.
2. **Money and state changes happen server-side.** Pricing at checkout, payment creation, webhooks, refunds, commission and AI calls run in Edge Functions or `SECURITY DEFINER` SQL functions, never in client code.
3. **One SPA, three role areas, one isolated game.** No separate apps until there is a reason to split.
4. **Boring and minimal dependencies.** Every added library must replace meaningful code.

---

## 2. Frontend

### 2.1 Libraries

| Purpose | Choice | Why |
|---|---|---|
| Routing | `react-router` (data router) | Standard, lazy routes, loaders for guards. |
| Server state | `@tanstack/react-query` | Caching / invalidation for Supabase queries. No global store needed. |
| Supabase | `@supabase/supabase-js` | Official client. Generated DB types via `supabase gen types`. |
| Forms + validation | `react-hook-form` + `zod` | Zod schemas shared by forms and Edge Functions (`/shared`). |
| i18n | `i18next` + `react-i18next` | ka default, en. JSON namespaces. |
| UI primitives | Tailwind + headless components where accessibility is hard (`@radix-ui/*` for dialog, dropdown, tabs) | Accessible by default, unstyled. |
| Testing | Vitest + Testing Library, Playwright for E2E | Vite-native. |

Not used: Redux / Zustand (React Query + URL state is enough), CSS-in-JS, a component kit with its own look (brand is custom).

### 2.2 Folder structure

```
/
├─ src/
│  ├─ app/               # router, providers, layouts, route guards
│  ├─ features/          # vertical slices, each owns its components/hooks/api
│  │  ├─ auth/
│  │  ├─ catalog/
│  │  ├─ designs/        # upload, pre-flight, saved designs
│  │  ├─ cart/
│  │  ├─ checkout/
│  │  ├─ orders/         # customer order views, chat, disputes
│  │  ├─ company/        # company workspace
│  │  ├─ admin/
│  │  ├─ ai/             # AI Premium
│  │  └─ reviews/
│  ├─ components/ui/     # shared design-system components (Button, Card, Pip...)
│  ├─ lib/               # supabase client, money, formatting, query client
│  ├─ i18n/              # setup + locales/ka/*.json, locales/en/*.json
│  ├─ types/database.ts  # generated, never edited by hand
│  └─ game/              # ISOLATED educational game — see §7
├─ shared/               # zod schemas + pure functions used by src/ and supabase/functions/
│  ├─ pricing.ts         # price computation (single source of truth)
│  └─ orderStatus.ts     # allowed transitions (mirrors the DB trigger)
├─ supabase/
│  ├─ migrations/        # SQL, append-only
│  ├─ functions/         # Edge Functions (Deno)
│  ├─ seed.sql           # local dev only: categories, product types, fake test users clearly named "Test …"
│  └─ tests/             # pgTAP RLS tests
├─ e2e/                  # Playwright
└─ public/
```

Rule: `features/*` may import from `components`, `lib`, `shared`, `i18n`, `types`. A feature does not import another feature's internals (it uses its `index.ts` only).

### 2.3 Routes

| Path | Access | Notes |
|---|---|---|
| `/` | public | Home |
| `/c/:categorySlug` | public | Category |
| `/p/:productTypeSlug` | public | Offerings comparison |
| `/o/:offeringId` | public | Offering + configurator |
| `/companies/:slug` | public | Company profile |
| `/cart`, `/checkout` | customer | |
| `/account/*` | any signed-in | Profile, addresses, designs, orders, subscription |
| `/account/orders/:id` | owner | Timeline, chat, dispute |
| `/ai` | AI Premium | Create with AI |
| `/partner/apply` | signed-in | Company application |
| `/company/*` | company member (approved) | Dashboard, offerings, orders, earnings, team, settings |
| `/admin/*` | admin | Companies, catalog, orders, disputes, payouts, users, settings, audit log |
| `/game/*` | public | Lazy-loaded, isolated |
| `/auth/*` | public | Sign in / up / reset / callback |

Locale is **not** in the URL for MVP (stored in profile / localStorage). This keeps the game and marketplace routes simple. When public SEO pages matter, move to `/:lang/...`. *shortcut: no locale in URL; revisit before SEO work.*

### 2.4 Auth & role guards

- `AuthProvider` exposes `session`, `profile` (with `role`) and memberships.
- Route `loader`s check role and redirect. The **real** check is RLS + the role read from `profiles` in SQL (`auth.uid()`), never from client-sent claims.
- Admin status is not stored in user-editable JWT metadata. It is in `profiles.role`, which only admins can change (RLS + trigger).

---

## 3. Backend (Supabase)

### 3.1 Data access patterns

| Operation | Path |
|---|---|
| Read catalog, own orders, own designs | Direct PostgREST with RLS |
| Simple owned writes (profile, address, offering edits, chat messages) | Direct PostgREST with RLS + column checks |
| Order status transitions | RPC `transition_order(order_id, to_status, note)`, a `SECURITY DEFINER` function that checks actor rights + allowed transition |
| Checkout, payment, refunds, payouts | Edge Functions using the service role |
| AI generation | Edge Function |
| Scheduled jobs (accept timeout, auto-complete, subscription expiry) | `pg_cron` calling SQL functions |

### 3.2 Edge Functions

| Function | Trigger | Responsibility |
|---|---|---|
| `checkout` | client (JWT) | Validate cart, recompute prices with `shared/pricing.ts`, split by company, snapshot commission rate, create orders in `pending_payment` + one `payment` row, create provider payment session, return redirect URL. |
| `payment-webhook` | provider | Verify signature, idempotency by provider event id, verify amount, mark payment + orders `paid`, enqueue notifications. |
| `refund` | admin / system | Call provider refund, record `refunds`, transition order. |
| `ai-generate` | client (JWT, premium) | Check subscription + quota, call AI provider, store result in `designs` bucket, record usage. |
| `subscription-webhook` | provider | Activate / renew / cancel AI Premium. |
| `notify` | DB trigger via queue table | Send email in recipient's locale. Insert in-app notification. |
| `preflight` | client after upload | Read image metadata (dimensions, DPI, colour mode where possible), store result on `designs`. |

Shared code with the frontend (zod schemas, pricing) lives in `/shared` and is imported by both. It must stay pure TS (no Node / browser APIs).

### 3.3 Storage buckets

| Bucket | Visibility | Contents | Access |
|---|---|---|---|
| `designs` | private | Customer uploads and AI outputs, path `{user_id}/{design_id}.{ext}` | Owner; members of the company assigned to an order that uses the design; admin. Signed URLs, short TTL. |
| `order-attachments` | private | Chat and dispute files, path `{order_id}/...` | Order customer, company members, admin. |
| `company-media` | public | Logos, cover images | Public read, company members write their own folder. |
| `catalog-media` | public | Product type images / mockups | Public read, admin write. |

Uploads: MIME type and extension allow-list, size limit set per bucket, file name replaced by UUID.

---

## 4. Money

- All amounts are **integers in the minor unit** (tetri for GEL), column type `bigint`, with a `currency` column (`'GEL'`). Never floats.
- `shared/pricing.ts` is the single price function: `(offering, options, quantity) → unit price, subtotal`. It is used for display in the client and authoritatively in `checkout`.
- Commission: `commission_amount = round_half_up(item_subtotal × commission_rate)`, computed when an order completes, on the final (post-partial-refund) item subtotal. Delivery fees are excluded from commission **[confirm in Q3]**.
- Payment model (MVP assumption, pending Q1/Q2): Printy collects payment, holds it, pays out `item_subtotal + delivery − commission − refunds` to the company per payout cycle by manual bank transfer, which is recorded in `payouts`.

---

## 5. Order state machine

Allowed transitions live in **one** place in the database (`order_transitions` table + trigger) and are mirrored in `shared/orderStatus.ts` for UI button visibility. A test asserts both are equal.

| From → To | Actor |
|---|---|
| pending_payment → paid | system (webhook) |
| pending_payment → cancelled | customer, system (payment expiry) |
| paid → in_production | company (accept) |
| paid → refunded | company (reject), customer (cancel), system (accept timeout), admin |
| in_production → ready | company |
| ready → shipped | company |
| shipped → delivered | company, customer |
| shipped / delivered → completed | customer (confirm), system (auto-complete) |
| shipped / delivered → disputed | customer |
| disputed → completed / refunded | admin |
| any → any (allowed set) | admin with reason (audited) |

---

## 6. Security requirements

| # | Requirement |
|---|---|
| S-1 | RLS enabled on **every** table in `public`. A migration CI check fails if any table lacks RLS. |
| S-2 | Role checks in SQL use helper functions `is_admin()`, `is_company_member(company_id)`, `owns_order(order_id)`, all `STABLE SECURITY DEFINER` with fixed `search_path`. |
| S-3 | Users cannot change their own `role`, a company's `status`, an order's money fields or status by direct update. These columns are protected by triggers / column privileges. |
| S-4 | Service-role key exists only in Edge Function secrets. Never in Vercel frontend env, never in the repo. `VITE_*` variables are considered public. |
| S-5 | Webhooks: signature verification, idempotency key table, amount + currency match, replay-safe. |
| S-6 | Input validation with zod at every Edge Function boundary. SQL constraints (CHECK, FK, NOT NULL) as the last line. |
| S-7 | File uploads: allow-listed MIME and extension, size caps, UUID file names, private buckets, short-lived signed URLs, no SVG rendering inline without sanitising (serve SVG as download / rasterised preview). |
| S-8 | Auth: email verification required before checkout or company application. Supabase rate limits on auth. Leaked password protection enabled. |
| S-9 | Audit log rows for every admin action and every money event. Append-only (no update / delete policy). |
| S-10 | HTTP security headers via `vercel.json`: CSP (self + Supabase + provider domains), HSTS, X-Content-Type-Options, Referrer-Policy, frame-ancestors none. |
| S-11 | Dependency scanning (Dependabot) and secret scanning enabled on GitHub. |
| S-12 | PII minimisation. IBAN and tax IDs visible only to the owner company and admins. Not returned by public views. |
| S-13 | Public catalog data goes through views (`public_offerings`, `public_companies`) that expose only approved, active rows and safe columns. |
| S-14 | AI: prompt length limit, provider moderation, per-user quota enforced server-side. |

---

## 7. Educational game isolation

Goal: `/game` can be shown in an academic presentation and deleted later with **zero** marketplace impact.

| Rule | Enforcement |
|---|---|
| All game code, assets, styles and translations live in `src/game/` | Convention + code review |
| The game imports nothing from `src/features`, `src/lib/supabase*`, `shared/` or marketplace i18n namespaces | ESLint `no-restricted-imports` with an override for `src/game/**` |
| Nothing outside `src/game` imports from it, except one lazy route | ESLint `no-restricted-imports` for everything else, with one allowed file `src/app/routes/gameRoute.tsx` |
| No database tables, no Edge Functions, no Supabase calls | Unit test asserting the game module graph has no `@supabase/*` import. Progress stored in `localStorage` key `printy-game:*` |
| Own i18n instance / namespace `game` loaded from `src/game/locales` | Keeps marketplace locale files clean |
| Can be turned off without deleting | `VITE_ENABLE_GAME=false` skips registering the route |
| Removal procedure | Delete `src/game/`, delete `gameRoute.tsx` and its one line in the router, remove the ESLint override. Documented in GAME_REQUIREMENTS.md §8 and tested in CI (job builds with the folder removed). |

The game may reuse **Tailwind config tokens** (colours, fonts) only, because they are build-time config, not runtime coupling. It keeps its own copy of any component it needs.

---

## 8. Internationalization

- `i18next` with namespaces per feature (`common`, `catalog`, `checkout`, `company`, `admin`, …) under `src/i18n/locales/{ka,en}/`.
- Fallback language: `ka`. Detection order: profile setting → `localStorage` → default `ka` (not browser language, so Georgian stays the default).
- DB content that needs translation uses `name_ka` / `name_en` columns (only two languages in scope; JSONB per-locale maps are overkill until a third language). *shortcut: two columns per translatable field, migrate to a translations table when adding az/hy/pl.*
- Formatting through `Intl` with `ka-GE` / `en-US`. Dates in Asia/Tbilisi time zone for display, stored as `timestamptz`.
- Font must support the Georgian script (Mkhedruli). Candidates: **Noto Sans Georgian** / **FiraGO** (both open licence) **[design decision]**.
- CI script checks that `ka` and `en` have identical key sets.

---

## 9. Visual design system

Derived from the Pip Vinyl Toy references:

| Token | Use | Value (initial, tune in design phase) |
|---|---|---|
| `brand-purple` | primary, headers, buttons | `#5B3A9E` |
| `brand-purple-dark` | hover, text on cream | `#3F2775` |
| `cream` | page background, cards | `#F3EFE7` |
| `lime` | accents, success, highlights | `#9BD23C` |
| `screen` | dark panels (Pip's visor) | `#15151C` |
| `glow-cyan` | focus ring, AI / tech accents | `#5CE1E6` |
| `cmyk-*` | category colour chips (cyan, magenta, yellow) | standard print tints |

Style: soft rounded corners (`rounded-2xl`), soft shadows, isometric illustrations for empty states and onboarding, Pip as guide in empty states, onboarding and the game. Contrast of lime on cream fails WCAG, so lime is used only as a fill behind dark text, never as text colour.

---

## 10. Environments & deployment

| Env | Frontend | Supabase | Branch |
|---|---|---|---|
| Local | `vite dev` | `supabase start` (Docker) | any |
| Preview | Vercel preview per PR | Staging project | PR branches |
| Production | Vercel production | Production project | `main` |

- `vercel.json`: SPA rewrite `/(.*) → /index.html`, security headers.
- Migrations: applied by GitHub Action (`supabase db push`) to staging on merge to `main`, then to production on release tag.
- CI on every PR: typecheck, ESLint (including isolation rules), unit tests, i18n key parity, RLS pgTAP tests against local Supabase, build, "build without game" job, bundle secret grep.
- Edge Function secrets set with `supabase secrets set`, per environment.

---

## 11. Future expansion readiness (no MVP work beyond schema)

- `countries` table (code, currency, default locale, active). Companies and addresses reference a country.
- Commission and settings can be keyed by country later.
- Money always paired with `currency`.
- i18n: switch to translations table + locale-prefixed URLs when adding `az`, `hy`, `pl`.
