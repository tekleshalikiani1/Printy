# Printy — Setup, migrations and tests

## Status (read first)

| Part | State |
|---|---|
| Frontend (React + Vite) | Builds and runs locally. |
| Demo mode (no env vars) | Works end to end in the browser; data in `localStorage`. |
| SQL migrations + RLS | Run and tested in **PGlite** (Postgres 17 in WASM) with a test-only Supabase shim: 19 authorization tests pass. |
| Live Supabase project | **Connected 2026-12-23** (project `printy`, ref `bjrowsetrllbobaqbifh`). Migrations (incl. `…0400_game_v2`, `…0500_harden`) + demo seed applied with `supabase db push --remote=<ref> [--include-seed]`. Verified: the app reads catalog data with the anon key; RLS hides the pending demo company and its offer; the demo-account panel is gone. **Not yet verified:** sign-up, persistent session, upload, order, admin actions, game progress (needs a real account, §6). |
| Payments | **No provider connected.** Orders are created as `pending_payment`; nothing is ever marked paid automatically. An admin can record an offline payment (audited). |
| AI generation | **Demonstration mode.** `shared/ai.ts` demo provider draws geometric SVGs; it is not an AI model and the UI says so. `supabase/functions/ai-generate` holds the server-side provider abstraction (not deployed). |

## 1. Run locally (demo mode)

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Open http://localhost:5173. With `VITE_SUPABASE_URL` empty the app uses demo mode. Demo accounts (customer, printer, admin) are on the sign-in page.

## 2. Tests

```bash
npm test
```

Runs:
- `shared/*.test.ts`: pricing, order state machine, game isolation.
- `supabase/tests/rls.test.ts`: loads every file in `supabase/migrations/` plus `supabase/seed.sql` into PGlite and checks the critical authorization rules:
  - signup metadata cannot grant admin; users cannot change their own role; non-admins cannot call `admin_set_role`; anon cannot call role RPCs;
  - a company cannot approve itself, cannot create or edit another company's offers, sees only orders assigned to it;
  - customers see only their own orders and profile; pending companies' offers are hidden;
  - clients cannot insert/update orders; prices are computed server-side; orders start unpaid; only system/admin can mark paid; illegal status jumps are refused; commission is computed at completion;
  - only the customer of a completed order can review it, once;
  - storage uploads only into the user's own folder; game progress is owner-only and range-checked;
  - every `public` table has RLS enabled; the DB transition table equals `shared/orderStatus.ts`.

`supabase/tests/supabase-shim.sql` and `grants.sql` exist **only for these tests**. They stand in for Supabase's `auth`/`storage` schemas and default grants. Never apply them to a real project.

Run the same suite with pgTAP on real Supabase later (`supabase test db`) once a project and the Supabase CLI with Docker are available.

## 3. Create the Supabase project

1. Create a project at supabase.com (region near Georgia, e.g. Frankfurt).
2. Settings → API: copy **Project URL** and **anon public** key into `.env.local`:

   ```
   VITE_SUPABASE_URL=https://<ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key>
   ```

   The **service_role** key never goes into `.env.local`, Vercel frontend env, or the repo.
3. Authentication → URL configuration: add `http://localhost:5173` and your Vercel domain to redirect URLs (needed for email confirmation and `/reset-password`).
4. Authentication → enable email confirmations and leaked-password protection.
5. Authentication → Emails → SMTP Settings: configure a custom SMTP provider before real users sign up. Supabase's built-in mailer is for testing only and allows just a few emails per hour; past that, sign-up, confirmation and password reset fail with "email rate limit exceeded".
   For a test account during development you can confirm it manually in the SQL editor:
   ```sql
   update auth.users set email_confirmed_at = now() where email = 'you@example.com' and email_confirmed_at is null;
   ```

## 4. Apply migrations

With the Supabase CLI (recommended):

```bash
npx supabase login
```

```bash
npx supabase link --project-ref <ref>
```

```bash
npx supabase db push --remote=<ref>
```

(Supabase CLI v3 targets the local stack by default; `--remote=<ref>` targets the hosted project.) This applies `supabase/migrations/*.sql` in filename order:

| File | Contents |
|---|---|
| `20261223000100_core.sql` | enums, `profiles`, `platform_settings`, `audit_log`, `printing_companies`, `product_categories`, `products`, `printing_offers`, `designs`, `carts`, `cart_items`, protection triggers, RLS, role RPCs |
| `20261223000200_orders.sql` | `orders`, `order_items`, `order_status_history`, `order_transitions`, `reviews`, `subscriptions`, pricing, `place_order`, `transition_order`, `reorder` |
| `20261223000300_storage_game.sql` | Storage buckets `designs` (private) and `company-media`, storage policies, `game_sessions`, `game_progress`, `save_game_level` |

Without the CLI: paste each file, in order, into the SQL editor.

Demo data (clearly labelled, `is_demo = true` companies):

```bash
node scripts/gen-seed.ts
```

then run `supabase/seed.sql` in the SQL editor (or `npx supabase db reset` locally). In production load only the categories/products part.

Migrations are append-only: never edit an applied file; add a new one.

## 5. First administrator

Admin cannot be granted from the app. After the person has signed up, run once in the SQL editor (it runs as the database owner, which the protection trigger allows):

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'admin@your-domain.ge');
```

Further admins are granted by an existing admin through `admin_set_role`.

## 6. Verify connectivity (do this before claiming it works)

1. `npm run dev` with the env vars set. The demo-account panel on `/login` must be **gone** (it only shows in demo mode).
2. Register a customer, confirm the email, sign in, reload the page: you stay signed in (persistent session).
3. `/catalog` shows the seeded demo printers.
4. Customise a poster, upload a PNG, add to cart: a row appears in `cart_items` and a file under `designs/<user id>/` in Storage.
5. Check out: an order with status `pending_payment` appears in `orders`.
6. Sign in as the admin, record the offline payment, approve flows, and check `audit_log`.
7. Play a game level while signed in: a row appears in `game_progress`.

Record the result in this file when done.

## 7. Edge Function (AI, optional)

```bash
npx supabase functions deploy ai-generate
```

It imports `shared/ai.ts`; if your CLI version does not bundle files outside `supabase/functions`, copy `shared/ai.ts` to `supabase/functions/_shared/ai.ts` and update the import. Without `AI_PROVIDER`/`AI_PROVIDER_API_KEY` secrets it answers with the demo provider and `demo: true`.

## 8. Deploy the frontend (Vercel)

Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ACADEMIC_MODE`, `VITE_ENABLE_GAME` in Vercel project env. `vercel.json` already rewrites all routes to `index.html`. For the commercial build set `VITE_ACADEMIC_MODE=false`.

## Not implemented yet

- Payment provider integration and webhooks (PRD Q1/Q2); scheduled jobs (accept timeout, auto-complete) via `pg_cron`.
- Real AI provider (PRD Q5), subscriptions billing.
- Order chat, disputes UI beyond status, invoices, email notifications.
