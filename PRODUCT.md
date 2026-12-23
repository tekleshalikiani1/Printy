# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primary: individual customers in Georgia** ordering personal prints (posters, canvas prints, mugs, stickers, notebooks), often as gifts or for their home. The landing page speaks to them first (confirmed).
- **Business customers** ordering business cards and branded merchandise, second.
- **Printing companies** that fulfil orders and manage offerings in a company workspace.
- **Administrators** (Printy staff) who verify companies, set commission and resolve disputes.
- **Academic audience**: a university class and professors evaluating Printy as an academic startup project (confirmed).

## Product Purpose
Printy is a print-on-demand marketplace that connects customers directly with independent printing companies. Printy does not manufacture anything. Success: a customer finds a product, compares printers, customises, orders and tracks the order, and a printing company receives and fulfils it.

## Positioning
A marketplace, not a print shop: one place to compare several verified local printing companies on price, production time and delivery for the same product, with design upload and order tracking in one flow.

## Operating Context
- Launch market Georgia (GEL). Expansion to Azerbaijan, Armenia and Poland is planned for later.
- Georgian is the default language; English is supported.
- Academic mode (env `VITE_ACADEMIC_MODE`) shows a 25,000 GEL grant request, guest mode and a Start Game button for the presentation; these must be removable.
- Educational game at `/game`, isolated from the marketplace (see GAME_REQUIREMENTS.md).

## Capabilities and Constraints
- Roles: customer, printing company, administrator. See PRD.md.
- Revenue: 15–18% commission on completed orders; AI Premium 50 GEL/month.
- Categories: posters, canvas prints, mugs, stickers, notebooks, business cards, branded merchandise.
- Stack: React, TypeScript, Vite, Tailwind, Supabase, Vercel (see ARCHITECTURE.md). Backend is not connected yet, so the UI runs on demo data stored in the browser.

## Brand Commitments
- Name **Printy**. Slogan **"Your ideas. Printed."**
- Mascot Pip (purple vinyl-toy printer robot) exists for the game and academic context.
- User-pinned visual constraints (from the brief): off-white background, deep purple primary `#7047EB`, dark charcoal type, subtle lime accents, modern European e-commerce, clean and minimal, generous whitespace; no excessive gradients or generic dashboard look.

## Evidence on Hand
- No real product photography yet. Product imagery is a designed illustration set, replaceable per product later (confirmed).
- No market research, statistics, customer testimonials, reviews or real printing-company data. None may be fabricated. Demo companies are clearly labelled fictional; ratings show "no reviews yet".

## Product Principles
1. Honest marketplace: never fake proof, reviews or numbers.
2. Comparison is the core value: price, time and delivery side by side.
3. Every control works or says plainly why it is unavailable.
4. Georgian first, with English as a full equal.
5. Commercial and academic layers are separable by configuration.

## Accessibility & Inclusion
WCAG 2.1 AA: keyboard navigation, visible focus, contrast with the brand palette, labelled forms, reduced motion respected. The font must support the Georgian script.
