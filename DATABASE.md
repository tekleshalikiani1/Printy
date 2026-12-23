# Printy — Database Design

Status: **Design draft** · PostgreSQL on Supabase · Version 0.1

> The implemented schema is `supabase/migrations/` (source of truth). It follows this design with the user-requested table names (`printing_companies`, `product_categories`, `products`, `printing_offers`, `game_sessions`, `game_progress`) and simplifications: option pricing as factors in `products.options`, one owner per company, no chat/disputes/payouts tables yet. See SETUP.md.

Conventions:
- `snake_case`, plural table names, `id uuid primary key default gen_random_uuid()`.
- `created_at timestamptz not null default now()`, `updated_at` maintained by trigger where rows change.
- Money: `bigint` minor units (tetri) + `currency char(3) not null default 'GEL'`.
- Translatable admin content: `name_ka text not null`, `name_en text not null`.
- Every table: `alter table … enable row level security;`. No table is exposed without policies.
- Migrations are append-only SQL files in `supabase/migrations/`.

The game has **no tables** (see GAME_REQUIREMENTS.md).

---

## 1. Enums

```sql
create type user_role        as enum ('customer', 'company', 'admin');
create type company_status   as enum ('pending', 'approved', 'rejected', 'suspended');
create type member_role      as enum ('owner', 'staff');
create type order_status     as enum ('pending_payment','paid','in_production','ready','shipped',
                                      'delivered','completed','disputed','cancelled','refunded');
create type payment_status   as enum ('created','succeeded','failed','refunded','partially_refunded');
create type delivery_method  as enum ('pickup','company_delivery','courier');
create type dispute_status   as enum ('open','resolved');
create type payout_status    as enum ('pending','paid');
create type subscription_status as enum ('active','past_due','cancelled','expired');
```

---

## 2. Entity relationship diagram

```mermaid
erDiagram
  auth_users ||--|| profiles : "1:1"
  profiles ||--o{ addresses : has
  profiles ||--o{ company_members : "member of"
  companies ||--o{ company_members : has
  countries ||--o{ companies : in
  countries ||--o{ addresses : in
  categories ||--o{ product_types : contains
  product_types ||--o{ offerings : "offered as"
  companies ||--o{ offerings : publishes
  offerings ||--o{ offering_prices : "priced by"
  offerings ||--o{ offering_quantity_tiers : "discounted by"
  profiles ||--o{ designs : owns
  profiles ||--o{ cart_items : has
  offerings ||--o{ cart_items : in
  designs ||--o{ cart_items : uses
  profiles ||--o{ orders : places
  companies ||--o{ orders : fulfils
  payments ||--o{ orders : "pays for (1..n)"
  orders ||--o{ order_items : contains
  offerings ||--o{ order_items : "snapshot of"
  designs ||--o{ order_items : prints
  orders ||--o{ order_status_history : logs
  orders ||--o{ order_messages : chat
  orders ||--o| disputes : may_have
  orders ||--o{ refunds : may_have
  orders ||--o| reviews : may_have
  companies ||--o{ payouts : receives
  payouts ||--o{ orders : settles
  profiles ||--o{ subscriptions : has
  profiles ||--o{ ai_generations : makes
  profiles ||--o{ notifications : receives
  profiles ||--o{ audit_log : acts
```

---

## 3. Tables

### 3.1 Identity

**`profiles`**: one row per `auth.users`, created by trigger on sign-up.

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | = `auth.users.id`, FK on delete cascade |
| role | user_role | default `customer`; only admins can change (trigger) |
| display_name | text | |
| phone | text | nullable |
| locale | text | `'ka'` \| `'en'`, default `'ka'` |
| business_name, business_tax_id, business_legal_address | text | nullable, for invoices |
| is_blocked | boolean | default false, admin only |
| deleted_at | timestamptz | anonymisation marker |

**`addresses`**: `user_id → profiles`, `country_code → countries`, `city`, `line1`, `line2`, `postal_code`, `phone`, `is_default`.

**`countries`**: `code char(2) PK`, `name_ka`, `name_en`, `currency char(3)`, `default_locale`, `is_active`. Seed: `GE` active; `AZ`, `AM`, `PL` inactive.

### 3.2 Companies

**`companies`**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| slug | text unique | public URL |
| legal_name, display_name | text | |
| tax_id | text | private |
| country_code | char(2) FK countries | |
| city, address | text | |
| contact_email, contact_phone | text | |
| description_ka, description_en | text | |
| logo_path | text | `company-media` bucket |
| status | company_status | default `pending`; only admin changes |
| status_reason | text | rejection / suspension reason |
| commission_rate_override | numeric(5,4) | nullable, `check (between 0.15 and 0.18)`; admin only |
| iban | text | private, owner + admin only |
| iban_verified_at | timestamptz | reset when IBAN changes |
| application_details | jsonb | equipment, capabilities, categories applied for |
| approved_at, approved_by | timestamptz, uuid | |

**`company_members`**: PK `(company_id, user_id)`, `role member_role`. The applicant becomes `owner`. A user's `profiles.role` becomes `company` when their company is approved.

### 3.3 Catalog

**`categories`**: `slug unique`, `name_ka`, `name_en`, `sort_order`, `is_active`, `image_path`.
Seeded: posters, canvas-prints, mugs, stickers, notebooks, business-cards, branded-merchandise.

**`product_types`**

| Column | Type | Notes |
|---|---|---|
| category_id | FK categories | |
| slug | text unique | |
| name_ka, name_en, description_ka, description_en | text | |
| option_schema | jsonb | admin-defined options, e.g. `{"size":{"label_ka":"ზომა","values":[{"key":"A3","width_mm":297,"height_mm":420}, …]},"paper":{…}}` |
| print_spec | jsonb | `{bleed_mm, min_dpi, recommended_dpi, accepted_formats[], max_file_mb}` |
| is_active | boolean | |

**`offerings`**: a company's listing.

| Column | Type | Notes |
|---|---|---|
| company_id | FK companies | |
| product_type_id | FK product_types | unique `(company_id, product_type_id)` |
| base_production_days | int | `check > 0` |
| delivery_methods | delivery_method[] | |
| delivery_fee | bigint | flat fee in tetri, MVP |
| serves_cities | text[] | |
| min_quantity | int | default 1 |
| is_active | boolean | |

**`offering_prices`**: price per option combination.

| Column | Type | Notes |
|---|---|---|
| offering_id | FK offerings on delete cascade | |
| option_key | text | canonical sorted key, e.g. `paper=matte;size=A2` |
| unit_price | bigint | tetri, `check > 0` |
| | | unique `(offering_id, option_key)` |

**`offering_quantity_tiers`**: `offering_id`, `min_qty int`, `discount_bps int check (between 0 and 9000)`. Unique `(offering_id, min_qty)`.

Pricing function (in `shared/pricing.ts`, mirrored as SQL function `compute_unit_price` for checks): `unit = offering_prices[option_key].unit_price × (1 − best tier discount for qty)`, rounded half-up to tetri.

### 3.4 Designs

**`designs`**: `user_id FK profiles`, `storage_path`, `original_filename`, `mime_type`, `size_bytes`, `width_px`, `height_px`, `dpi`, `source` (`'upload'|'ai'`), `preflight jsonb` (per product type warnings), `deleted_at`.

### 3.5 Cart & orders

**`cart_items`**: `user_id`, `offering_id`, `option_key`, `quantity check > 0`, `design_id`, `created_at`. No price column: the price is always computed.

**`payments`**: one per checkout, can cover several orders.

| Column | Type | Notes |
|---|---|---|
| user_id | FK profiles | |
| provider | text | |
| provider_payment_id | text unique | |
| amount, currency | bigint, char(3) | must equal sum of its orders' totals |
| status | payment_status | |
| raw_last_event | jsonb | for debugging, no card data |

**`orders`**

| Column | Type | Notes |
|---|---|---|
| number | text unique | human-readable, e.g. `PR-2027-000123` (sequence) |
| customer_id | FK profiles | |
| company_id | FK companies | |
| payment_id | FK payments | |
| status | order_status | changed only via `transition_order()` |
| delivery_method | delivery_method | |
| delivery_address | jsonb | snapshot, not FK (address can change later) |
| item_subtotal | bigint | snapshot at checkout |
| delivery_fee | bigint | |
| total | bigint | generated: `item_subtotal + delivery_fee` |
| refunded_amount | bigint | default 0 |
| currency | char(3) | |
| commission_rate | numeric(5,4) | snapshot at checkout, `check between 0.15 and 0.18` |
| commission_amount | bigint | null until `completed`; 0 for cancelled/refunded |
| payout_id | FK payouts | null until settled |
| accept_deadline | timestamptz | set when `paid` |
| tracking_note | text | |
| customer_note | text | |
| paid_at, accepted_at, shipped_at, delivered_at, completed_at | timestamptz | |

**`order_items`**: `order_id`, `offering_id`, `product_type_id`, snapshots: `product_name_ka`, `product_name_en`, `option_key`, `options_display jsonb`, `quantity`, `unit_price`, `line_total`, plus `design_id` (FK, restrict delete while the order is not closed).

**`order_status_history`**: `order_id`, `from_status`, `to_status`, `actor_id` (null = system), `actor_role`, `note`, `created_at`. Insert-only.

**`order_transitions`** (config): `from_status`, `to_status`, `allowed_roles text[]`. Read by the transition function. Mirrors ARCHITECTURE.md §5.

**`order_messages`**: `order_id`, `sender_id`, `body text check (length ≤ 4000)`, `attachment_paths text[]`, `created_at`, `read_at`.

**`disputes`**: `order_id unique`, `opened_by`, `reason`, `status dispute_status`, `resolution` (`'complete'|'partial_refund'|'full_refund'`), `resolution_note`, `resolved_by`, `resolved_at`.

**`refunds`**: `order_id`, `payment_id`, `amount`, `reason`, `provider_refund_id`, `created_by`, `created_at`.

**`reviews`**: `order_id unique`, `company_id`, `customer_id`, `rating smallint check between 1 and 5`, `body`, `is_hidden`, `hidden_reason`, `created_at`. The insert policy requires the order to be `completed` and owned by the inserting user.

### 3.6 Payouts

**`payouts`**: `company_id`, `period_start`, `period_end`, `gross` (sum of item_subtotal + delivery − refunds), `commission`, `net`, `status payout_status`, `bank_reference`, `paid_at`, `created_by`.

### 3.7 AI Premium

**`subscriptions`**: `user_id`, `plan` (`'ai_premium'`), `price` (5000 tetri = 50 GEL, snapshotted), `status`, `current_period_start`, `current_period_end`, `provider_subscription_id unique`, `cancel_at_period_end bool`.

**`ai_generations`**: `user_id`, `product_type_id`, `prompt`, `provider`, `status`, `result_design_ids uuid[]`, `cost_units int`, `created_at`. Quota = count in the current period.

### 3.8 Platform

**`platform_settings`**: single-row table (`id boolean PK default true check (id)`): `default_commission_rate numeric(5,4) check between 0.15 and 0.18`, `accept_timeout_hours`, `auto_complete_days`, `ai_monthly_quota`, `updated_by`, `updated_at`.

**`notifications`**: `user_id`, `type`, `payload jsonb`, `read_at`, `created_at`.

**`notification_outbox`**: `id`, `user_id`, `channel` (`email`), `template`, `payload`, `status`, `attempts`, `sent_at`. Processed by the `notify` function.

**`webhook_events`**: `provider`, `event_id unique`, `type`, `received_at`, `processed_at`, `error`. Idempotency.

**`audit_log`**: `actor_id`, `action`, `entity_type`, `entity_id`, `before jsonb`, `after jsonb`, `reason`, `created_at`. Insert only via `SECURITY DEFINER` functions. No update / delete for anyone.

---

## 4. Helper functions (SQL)

All `stable security definer set search_path = public`.

```sql
is_admin() returns boolean                       -- profiles.role = 'admin' and not is_blocked
is_company_member(cid uuid) returns boolean      -- row in company_members, company approved
is_company_owner(cid uuid) returns boolean
owns_order(oid uuid) returns boolean             -- orders.customer_id = auth.uid()
can_access_order(oid uuid) returns boolean       -- owner or member of order's company or admin
```

Mutating functions (`security definer`, with explicit permission checks inside):

```sql
transition_order(order_id uuid, to_status order_status, note text) returns orders
approve_company(company_id uuid) / reject_company(company_id uuid, reason text) / suspend_company(...)
set_commission(rate numeric, company_id uuid default null)
complete_order(order_id uuid)                   -- computes commission, called by transition
open_dispute(order_id uuid, reason text)
```

Scheduled (`pg_cron`):
- every 15 min: refund paid orders past `accept_deadline` (via outbox → `refund` function).
- hourly: auto-complete orders `delivered`/`shipped` past `auto_complete_days` with no open dispute.
- daily: expire subscriptions past period end; cancel `pending_payment` orders older than **[TBD, e.g. 1 h]**.

---

## 5. Triggers

| Trigger | Table | Purpose |
|---|---|---|
| `on_auth_user_created` | auth.users | insert `profiles` row (role `customer`, locale `ka`) |
| `protect_profile_columns` | profiles | non-admins cannot change `role`, `is_blocked` |
| `protect_company_columns` | companies | non-admins cannot change `status`, `commission_rate_override`, `approved_*`; IBAN change resets `iban_verified_at` |
| `protect_order_columns` | orders | direct updates to `status`, money and commission columns are rejected unless inside `transition_order` / service role (session flag) |
| `enforce_order_transition` | orders | validates `(old.status, new.status)` against `order_transitions`; writes `order_status_history` |
| `order_status_notify` | order_status_history | insert into `notification_outbox` + `notifications` |
| `set_updated_at` | mutable tables | |
| `audit_admin_changes` | companies, platform_settings, profiles(role) | write `audit_log` |

---

## 6. Row Level Security policies

`anon` = signed out, `auth` = signed in. "member" = `is_company_member(company_id)`.

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| profiles | self, admin | trigger only | self (safe columns), admin | none (anonymise via function) |
| addresses | owner, admin | owner | owner | owner |
| countries | everyone | admin | admin | admin |
| companies | via `public_companies` view for everyone (approved, safe cols); full row: members, admin | auth (own application, status forced `pending`) | owner (safe cols), admin | none |
| company_members | members of same company, admin | owner (invite), admin | owner | owner, admin |
| categories, product_types | everyone (active); admin all | admin | admin | admin |
| offerings | everyone if active and company approved; members all of own | member | member | member (only if never ordered, else deactivate) |
| offering_prices, offering_quantity_tiers | same as parent offering | member | member | member |
| designs | owner; members of a company with an order using it; admin | owner | owner (metadata) | owner (soft delete) |
| cart_items | owner | owner | owner | owner |
| payments | owner, admin | service role | service role | none |
| orders | customer, company members, admin | service role (checkout) | via `transition_order` only; company may update `tracking_note` | none |
| order_items | via `can_access_order` | service role | none | none |
| order_status_history | via `can_access_order` | trigger | none | none |
| order_messages | via `can_access_order` | participant of order (sender = self) | sender sets `read_at` on others' msgs only | none |
| disputes | via `can_access_order` | via `open_dispute()` | admin | none |
| refunds | via `can_access_order` | service role | none | none |
| reviews | everyone if not hidden; author and admin all | customer of completed order (once) | author within **[TBD]** days; admin `is_hidden` | admin |
| payouts | company members (own), admin | admin | admin | none |
| subscriptions | owner, admin | service role | service role | none |
| ai_generations | owner, admin | service role | service role | none |
| platform_settings | everyone (non-sensitive cols via view), admin | none | admin (via `set_commission` etc.) | none |
| notifications | owner | trigger / service role | owner (`read_at`) | owner |
| notification_outbox, webhook_events | none (service role) | service role | service role | none |
| audit_log | admin | definer functions | none | none |

Storage policies mirror these (see ARCHITECTURE.md §3.3).

Public views (`security_invoker = false`, explicit column list): `public_companies`, `public_offerings` (joins approved companies + active offerings + price "from" + avg rating), `public_platform_settings`.

---

## 7. Indexes

- `offerings (product_type_id) where is_active`
- `offering_prices (offering_id, option_key)` unique
- `orders (customer_id, created_at desc)`, `orders (company_id, status, created_at desc)`, `orders (status, accept_deadline) where status = 'paid'`, `orders (status, delivered_at)`
- `order_messages (order_id, created_at)`
- `reviews (company_id) where not is_hidden`
- `designs (user_id, created_at desc)`
- `ai_generations (user_id, created_at)`
- `webhook_events (provider, event_id)` unique
- Text search: `product_types` `to_tsvector('simple', name_ka || ' ' || name_en)` GIN. (`simple` config, since Postgres has no Georgian stemmer.)

---

## 8. Testing the database

- **pgTAP** tests in `supabase/tests/` for every RLS policy: for each role (anon, customer A, customer B, company member, other company, admin), assert allowed and denied reads / writes. AC-1, AC-2, AC-7, AC-8 and AC-10 in the PRD map here.
- Test that `order_transitions` equals `shared/orderStatus.ts` (exported JSON compared in CI).
- CI query: `select relname from pg_class … where relrowsecurity = false and relnamespace = 'public'::regnamespace` must return zero rows.

## 9. Seed data (local / staging only)

Categories and product types (real catalog structure, our own definitions). Test users and **clearly fictional** test companies named "Test Print Co 1", "Test Print Co 2". No real company names, no reviews, no fake order history in production. Production seed contains categories, product types, countries and platform settings only.
