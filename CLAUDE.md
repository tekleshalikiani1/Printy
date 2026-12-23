# CLAUDE.md — Printy

Instructions for Claude (and any AI coding agent) working in this repository.

## Project

Printy is a Georgian print-on-demand **marketplace** that connects customers with independent printing companies. Printy does not print anything itself. Read these before changing code:

- `PRD.md`: requirements (IDs like `ORD-05`, acceptance criteria `AC-n`)
- `ARCHITECTURE.md`: structure, security rules, game isolation
- `DATABASE.md`: schema, RLS, triggers
- `IMPLEMENTATION_PLAN.md`: phases and the current phase's scope
- `GAME_REQUIREMENTS.md`: the isolated `/game`

## Working rules

1. **Plan first.** Do not implement work outside the current approved phase. When a change touches the schema, money, auth or RLS, state the plan and wait for review.
2. **Never invent data.** No market research, statistics, testimonials, reviews, or real printing-company names or details, in code, seeds, copy or the game. Test fixtures use obviously fictional names ("Test Print Co 1").
3. Reference requirement IDs in commit messages and PR descriptions.
4. Keep diffs small and inside the feature you are working on.

## Stack and commands

React + TypeScript (strict) + Vite + Tailwind · Supabase (Postgres, Auth, Storage, Edge Functions) · Vercel · GitHub Actions.

```bash
npm run dev            # Vite dev server
npm run build          # typecheck + production build
npm run lint           # ESLint incl. boundary and game-isolation rules
npm test               # Vitest: pricing, state machine, game isolation, RLS tests (PGlite)
node scripts/gen-seed.ts  # regenerate supabase/seed.sql from src/data/catalog.ts
npx supabase db push   # apply migrations to the linked project (see SETUP.md)
```

ka/en key parity is enforced by the type of `src/i18n/en.ts`. Setup and verification: SETUP.md.

## Code conventions

- Vertical slices in `src/features/<name>/`. Import other features only through their `index.ts`.
- Server state with TanStack Query. No global state library.
- Forms: react-hook-form + zod. Shared zod schemas and pure logic live in `/shared` (used by frontend and Edge Functions; no Node / browser APIs there).
- `src/types/database.ts` is generated. Never edit it by hand.
- Components: Tailwind classes, design tokens from `tailwind.config` (purple / cream / lime / screen / glow-cyan). Do not hard-code hex values in components. Lime is never used as text colour (contrast).

## Security, non-negotiable

- Every new table: `enable row level security` + policies + pgTAP tests for allowed **and** denied access by each role.
- Never trust the client for prices, roles, order status or money. Prices are recomputed in the `checkout` Edge Function with `shared/pricing.ts`. Status changes go through `transition_order()`.
- Service-role key and provider secrets live only in Edge Function secrets. Anything prefixed `VITE_` is public. Never put secrets there.
- Admin role is set only by admins / migrations, never from user metadata.
- Webhooks: verify the signature, ensure idempotency (`webhook_events`) and check that the amount matches.
- Uploads: allow-listed types, size limits, UUID names, private buckets, short-lived signed URLs.

## Money

- Integers in tetri (`bigint`), always paired with `currency`. No floats.
- Commission 15–18%: snapshotted on the order at checkout, computed only at `completed`, rounded half-up.
- AI Premium price comes from config (5000 tetri = 50 GEL), not a literal in components.

## Internationalization

- Georgian (`ka`) is the default. English (`en`) is supported. Add every UI string to **both** `src/i18n/locales/ka/*.json` and `en/*.json`. No hard-coded strings in JSX.
- Translatable DB fields use `name_ka` / `name_en`.
- Format numbers, money and dates with `Intl` (`ka-GE`, display time zone Asia/Tbilisi).

## Database migrations

- Append-only SQL in `supabase/migrations/`. Never edit an applied migration.
- Each migration must run on a fresh database (`supabase db reset`).
- Keep `order_transitions` and `shared/orderStatus.ts` in sync (a test checks it).

## The game (`src/game/`), isolation rules

- Nothing in `src/game/` imports from `src/features`, `src/lib`, `shared/` or marketplace locales.
- Nothing outside `src/game/` imports from it except `src/app/routes/gameRoute.tsx`.
- The game makes no Supabase calls. Guest progress: `localStorage` (`printy-game:*`); signed-in progress goes through the `RemoteProgress` store injected by `gameRoute.tsx`.
- All in-game numbers are PRD business rules, player inputs, or labelled simulation.
- The marketplace must build and pass tests with `src/game/` deleted (CI checks this).

## Definition of done

Typecheck, lint, unit tests, i18n parity and pgTAP pass. New text in ka + en. RLS covered. No secrets in client code. Requirement IDs referenced.
