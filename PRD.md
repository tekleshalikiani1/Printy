# Printy — Product Requirements Document

Status: **Draft for review** · Version 0.1 · Owner: Product

> This document contains no market research, statistics, testimonials or real printing-company data. Anything that needs real data is marked **[TBD]** or listed under Open Questions.

---

## 1. Overview

Printy is a Georgian print-on-demand **marketplace**. It connects customers (individuals and businesses) directly with independent printing companies. Printy does not print or manufacture anything. It provides discovery, ordering, file handling, payment, order tracking and dispute handling, and earns a commission on completed orders.

Mascot and visual identity: **Pip**, a vinyl-toy printer robot (purple / cream / lime palette, isometric 3D scenes). See ARCHITECTURE.md §9 for design tokens.

### 1.1 Business model

| Revenue stream | Rule |
|---|---|
| Commission | 15–18% of the order's item subtotal, charged only on orders that reach `completed`. The rate is set by admin, globally and optionally per company, and is snapshotted on each order at checkout. |
| AI Premium | Optional customer subscription, **50 GEL / month**, which unlocks AI design tools (§4.8). |

### 1.2 Markets

- Launch: **Georgia** (GEL, Georgian language by default, English supported).
- Later: Azerbaijan, Armenia, Poland. MVP builds nothing country-specific beyond keeping the data model ready for it (country, currency and locale are columns, not constants).

### 1.3 Goals (MVP)

1. A customer can find a product, upload or create a design, order from a verified printing company, pay and track the order to delivery.
2. A printing company can apply, get verified, publish offerings with prices, and fulfil orders.
3. An administrator can verify companies, manage categories and commission, oversee orders and resolve disputes.
4. A standalone educational game at `/game` for an academic presentation, removable without side effects.

### 1.4 Non-goals (MVP)

- Printy-owned production, warehousing or logistics.
- Native mobile apps (the web app is responsive).
- Multi-company carts merged into one shipment.
- Languages other than Georgian and English. Currencies other than GEL.
- Public API for third parties.
- Expansion-market launch (data model only).

---

## 2. Roles

| Role | Description | How assigned |
|---|---|---|
| **Customer** | Individual or business buyer. Business customers can add company name and tax ID for invoices. | Default on sign-up. |
| **Printing company** | A business that fulfils orders. One company can have several member users (owner, staff). | User applies; admin approves. |
| **Administrator** | Printy staff. | Assigned only by another admin (or a seed migration). Never self-service. |

A user has exactly one platform role (`customer`, `company`, `admin`). Company staff permissions inside a company are a separate `company_members.role` (`owner`, `staff`).

---

## 3. Product catalog model

- **Category** (admin-managed): Posters, Canvas prints, Mugs, Stickers, Notebooks, Business cards, Branded merchandise.
- **Product type** (admin-managed): a printable item inside a category with a standard option schema, e.g. "Poster" with sizes A3/A2/A1, paper type and finish. Admin defines the allowed options and print specs (dimensions, bleed, minimum DPI).
- **Offering** (company-managed): a company's listing for a product type: price per option combination, quantity price tiers, production time, regions served and delivery options.

Customers browse by product type and compare offerings from several companies.

---

## 4. Functional requirements

IDs are referenced by the implementation plan and tests. Priority: **M** = must (MVP), **S** = should, **C** = could (post-MVP).

### 4.1 Authentication & accounts (AUTH)

| ID | Requirement | P |
|---|---|---|
| AUTH-01 | Sign up and sign in with email + password via Supabase Auth, with email verification. | M |
| AUTH-02 | Sign in with Google OAuth. | S |
| AUTH-03 | Password reset by email. | M |
| AUTH-04 | Profile: display name, phone, preferred language (ka/en), default delivery address. | M |
| AUTH-05 | Business customer details: company name, tax ID, legal address (used on invoices). | S |
| AUTH-06 | Account deletion request (personal data anonymised; order records kept as legally required **[TBD: retention rules]**). | M |

### 4.2 Catalog & discovery (CAT)

| ID | Requirement | P |
|---|---|---|
| CAT-01 | Browse categories and product types. | M |
| CAT-02 | Product type page lists active offerings from verified companies with price "from", production time and rating. | M |
| CAT-03 | Filter offerings by price, production time, city / delivery region and rating. Sort by price, speed, rating. | M |
| CAT-04 | Offering page: options, live price calculation, quantity tiers, company profile, reviews. | M |
| CAT-05 | Text search across product types and companies. | S |
| CAT-06 | Company public profile: description, location (city), offerings, reviews. | M |

### 4.3 Design files (DES)

| ID | Requirement | P |
|---|---|---|
| DES-01 | Upload print file (PDF, PNG, JPG, SVG; max size **[TBD, e.g. 50 MB]**) to private storage. | M |
| DES-02 | Automatic pre-flight check against the product type spec: format, pixel dimensions, effective DPI at the chosen size, aspect ratio. Warnings are shown before checkout; they do not block it. | M |
| DES-03 | Simple placement preview (image on a flat mockup of the product). | S |
| DES-04 | Saved designs library per customer, reusable across orders. | S |
| DES-05 | Only the customer, the fulfilling company for that order, and admins can access a file. | M |

### 4.4 Cart & checkout (ORD)

| ID | Requirement | P |
|---|---|---|
| ORD-01 | Add a configured offering + design + quantity to cart. | M |
| ORD-02 | A cart may hold items from several companies. At checkout it splits into **one order per company**. | M |
| ORD-03 | Choose delivery method offered by the company (pickup / company delivery / courier **[TBD]**) and address. | M |
| ORD-04 | Price breakdown: items, delivery, total. Commission is not shown to customers. | M |
| ORD-05 | Prices are recalculated server-side at checkout. The client price is never trusted. | M |
| ORD-06 | Online payment through a Georgian payment provider **[TBD: provider]**. | M |
| ORD-07 | Order confirmation page and email. | M |
| ORD-08 | Business customers can get an invoice PDF. | S |

### 4.5 Order lifecycle (LIFE)

State machine (the database enforces the transitions, see DATABASE.md §5):

```
pending_payment ──pay──▶ paid ──accept──▶ in_production ──▶ ready ──▶ shipped ──▶ delivered ──▶ completed
      │                   │ reject/timeout                                   │            │
      ▼                   ▼                                                  └──dispute───┴──▶ disputed ──▶ completed | refunded
  cancelled            refunded
```

| ID | Requirement | P |
|---|---|---|
| LIFE-01 | Company must accept or reject a paid order within **[TBD, e.g. 24 h]**. On reject or timeout, the customer is refunded in full. | M |
| LIFE-02 | Company moves the order through `in_production → ready → shipped`, with an optional tracking note. | M |
| LIFE-03 | Customer confirms delivery. Otherwise the order auto-completes **[TBD, e.g. 7 days]** after `delivered`/`shipped` if no dispute is open. | M |
| LIFE-04 | Every status change is recorded with actor and timestamp and shown on the order timeline. | M |
| LIFE-05 | Customer can cancel only while `pending_payment` or `paid` (before acceptance). | M |
| LIFE-06 | Order chat between customer and company, with attachments. Admin can read it in a dispute. | M |
| LIFE-07 | Email + in-app notifications on each status change. | M |
| LIFE-08 | Customer can open a dispute from `shipped`/`delivered` until completion. Admin resolves: complete, partial refund, full refund. | M |

### 4.6 Printing company workspace (COMP)

| ID | Requirement | P |
|---|---|---|
| COMP-01 | Application form: legal name, tax ID, address, contact, equipment / capabilities, categories served. | M |
| COMP-02 | Status: `pending → approved / rejected / suspended`. Only approved companies are publicly visible. | M |
| COMP-03 | Manage offerings: pick a product type, set option prices and quantity tiers, production days, active/paused. | M |
| COMP-04 | Order inbox with filters by status. Accept / reject, status updates, download print files. | M |
| COMP-05 | Invite staff members by email (owner only). | S |
| COMP-06 | Earnings view: completed orders, gross, commission, net, payout status. | M |
| COMP-07 | Payout bank details (IBAN), editable by owner only, change requires re-verification **[TBD]**. | M |
| COMP-08 | Reply publicly to reviews. | C |

### 4.7 Administration (ADM)

| ID | Requirement | P |
|---|---|---|
| ADM-01 | Review company applications: approve / reject with reason. Suspend / reinstate. | M |
| ADM-02 | Manage categories, product types and their option schemas / print specs. | M |
| ADM-03 | Set the global commission rate (allowed range 15–18%) and per-company overrides. | M |
| ADM-04 | View and search all orders. Force status changes with mandatory reason (audited). | M |
| ADM-05 | Resolve disputes and trigger refunds. | M |
| ADM-06 | Payout management: list amounts owed per company, mark as paid (manual bank transfer in MVP). | M |
| ADM-07 | User management: view, block, change role. | M |
| ADM-08 | Moderate reviews (hide with reason). | S |
| ADM-09 | Dashboard of the platform's own operational figures (orders by status, GMV, commission). Real data only. | S |
| ADM-10 | Audit log of all admin actions. | M |

### 4.8 AI Premium (AI)

| ID | Requirement | P |
|---|---|---|
| AI-01 | Subscribe / cancel AI Premium (50 GEL / month) through the payment provider's recurring billing **[TBD: provider support]**. | S |
| AI-02 | Text-to-design: generate print-ready artwork from a prompt for a chosen product type (correct aspect ratio and resolution). | S |
| AI-03 | Design helpers: background removal, upscaling for print, text/slogan suggestions in ka/en. | C |
| AI-04 | Monthly usage quota per subscriber **[TBD]**. Over-quota requests are refused with a clear message. | S |
| AI-05 | All AI calls go through a server-side function. API keys never reach the browser. | M (when AI ships) |
| AI-06 | Generated images are stored as normal designs owned by the user. Content policy filter on prompts **[TBD: provider moderation]**. | S |

### 4.9 Reviews (REV)

| ID | Requirement | P |
|---|---|---|
| REV-01 | Only a customer with a `completed` order can review that order's company, once per order. Rating 1–5 + text. | M |
| REV-02 | No seeded, imported or fake reviews, ever. Empty state copy when there are none. | M |

### 4.10 Localization (I18N)

| ID | Requirement | P |
|---|---|---|
| I18N-01 | Georgian (`ka`) is the default UI language. English (`en`) is selectable and persisted per user / browser. | M |
| I18N-02 | No hard-coded UI strings. All text lives in translation files. | M |
| I18N-03 | Admin-managed content (category and product type names) has ka + en fields. | M |
| I18N-04 | Prices in GEL with Georgian number formatting (`Intl.NumberFormat('ka-GE')`). | M |
| I18N-05 | Emails are sent in the recipient's preferred language. | M |

### 4.11 Educational game (GAME)

See GAME_REQUIREMENTS.md. Summary: seven levels at `/game`, no reads or writes to marketplace data, removable by deleting one folder and one route line.

---

## 5. Key user flows

### 5.1 Customer orders a poster
1. Lands on home (ka) → Posters → "Poster" product type.
2. Compares offerings and opens one. Picks A2, matte, quantity 10. Sees live price.
3. Uploads artwork. Pre-flight warns "effective 140 DPI at A2, recommended 150+". Customer proceeds anyway.
4. Adds to cart → checkout → chooses delivery and address → pays.
5. Order shows `paid`. The company accepts and the order becomes `in_production`. Customer gets notifications.
6. Order goes to `shipped`, then the customer confirms delivery, then `completed`. Customer is invited to review.

### 5.2 Printing company onboarding
1. Signs up → "Become a printing partner" → submits application.
2. Admin reviews and approves. Company gets an email.
3. Company adds IBAN, creates offerings (Poster: prices per size/paper, tiers, 3 production days), sets them active.
4. Offerings appear in the catalog.

### 5.3 Company fulfils an order
Inbox → new paid order → reviews files and specs → Accept → downloads files → `in_production` → `ready` → `shipped` (with note) → sees it in Earnings after completion.

### 5.4 Dispute
Customer opens a dispute on a `delivered` order with photos → company is notified and replies in chat → admin reviews chat and files → decides partial refund → refund is processed, order closes as `completed` with an adjusted amount (or `refunded`). Commission is computed on the final amount.

### 5.5 AI Premium design
Subscriber opens "Create with AI" from a product type → enters prompt (ka or en) → gets 4 variants at the correct aspect ratio → picks one → it is saved to their designs → continues to order as in 5.1.

### 5.6 Admin commission change
Admin sets global rate from 15% to 16%. New checkouts snapshot 16%. Existing orders keep their snapshotted rate. The change is audited.

---

## 6. Acceptance criteria (key)

Written as Given / When / Then. Each becomes at least one automated test.

**AC-1 Role isolation.** Given a signed-in customer, when they request `/company/*` or `/admin/*` or query another user's orders through the API, then the UI redirects and the database returns no rows (RLS). This is verified by API tests, not only UI.

**AC-2 Unverified companies hidden.** Given a company with status `pending`, `rejected` or `suspended`, when any visitor browses the catalog, then none of its offerings appear and its offerings cannot be added to a cart.

**AC-3 Server-side pricing.** Given a cart item whose client price was tampered with, when checkout runs, then the order total equals the server-computed price from the offering's current price table.

**AC-4 Order split.** Given a cart with items from companies A and B, when checkout completes, then exactly two orders exist, each with its own payment allocation, status and timeline.

**AC-5 Commission snapshot.** Given global rate 15% and company override 17%, when an order with that company is placed, then `orders.commission_rate = 0.17`. When it completes, then `commission_amount = round(item_subtotal × 0.17)` in tetri, and later changes to the rate do not alter it.

**AC-6 No commission without completion.** Orders that end `cancelled` or `refunded` have `commission_amount = 0` and create no payout line.

**AC-7 Illegal transitions rejected.** Given an order in `paid`, when anyone (including a company) tries to set `shipped` directly, then the database raises an error and nothing changes.

**AC-8 File privacy.** Given an uploaded design, when a user who is not the owner, the assigned company's member or an admin requests it, then storage denies access. Signed URLs expire within **[TBD, e.g. 10 min]**.

**AC-9 Payment webhook.** Given a payment-provider callback, when its signature is invalid or the amount differs from the order total, then the order does not change state and the event is logged. Replaying a valid callback is idempotent.

**AC-10 Reviews are genuine.** A review can only be created by the customer of a `completed` order, once. Admins cannot create reviews.

**AC-11 Localization.** Given a new visitor with no preference, the UI renders in Georgian. Switching to English persists across reloads and sessions for signed-in users. A CI check fails if a translation key exists in one locale only.

**AC-12 AI keys server-side.** The production JS bundle contains no AI provider or payment secret keys (CI grep check).

**AC-13 Game isolation.** With the `src/game` folder deleted and its route line removed, `npm run build`, lint and all marketplace tests pass. The game makes no Supabase requests (verified in a test that the game bundle does not import the Supabase client).

---

## 7. Non-functional requirements

| Area | Requirement |
|---|---|
| Security | See ARCHITECTURE.md §6. RLS on every table, least privilege, secrets only in Edge Functions / Vercel env. |
| Privacy | Personal data minimised. Compliance with Georgian personal data protection law **[TBD: legal review]**. Cookie notice. |
| Performance | Catalog pages: LCP < 2.5 s on mid-range mobile over 4G (Lighthouse target). Route-level code splitting. Game loaded lazily. |
| Accessibility | WCAG 2.1 AA: keyboard navigation, focus states, contrast with the brand palette verified, alt text, form labels. |
| Reliability | Payment and status changes are idempotent and transactional. Daily database backups (Supabase plan **[TBD]**). |
| Browser support | Last 2 versions of Chrome, Safari, Firefox, Edge. iOS Safari 16+. |
| Observability | Error tracking in the frontend and in Edge Functions **[TBD: tool]**. Structured logs for webhooks. |

---

## 8. Assumptions

1. Printy collects payment and pays companies out manually (bank transfer) in MVP, after commission. **Legal / licensing review required** (§9).
2. Delivery is handled by the printing company (own delivery, courier of its choice or pickup). Printy shows the method and tracking note only.
3. Prices include VAT where applicable **[TBD: tax advice]**.
4. One currency (GEL) at launch.

## 9. Open questions (need decisions before the phase that depends on them)

| # | Question | Blocks |
|---|---|---|
| Q1 | Which payment provider (for example Bank of Georgia / TBC Pay / Flitt or another)? Does it support marketplace split payouts and recurring billing? | Phase 4, AI-01 |
| Q2 | Is holding customer funds until completion allowed for Printy's legal entity, or is split payment required? | Phase 4 |
| Q3 | Exact commission default (15, 16, 17 or 18%) and who pays payment-processing fees. | Phase 4 |
| Q4 | Accept timeout, auto-complete period, dispute window. | Phase 5 |
| Q5 | AI provider, per-user monthly quota, content policy. | Phase 7 |
| Q6 | Data retention period for orders and invoices, VAT handling, invoice format. | Phases 4, 6 |
| Q7 | Max upload size and accepted formats per product type. | Phase 3 |
| Q8 | Ownership and licence of the Pip mascot / style assets generated with Gemini for commercial use. | Branding, Game |
