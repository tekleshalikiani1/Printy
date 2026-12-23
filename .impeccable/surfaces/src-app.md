---
version: 1
slug: "src-app"
primary_target: "src/app"
related_targets: []
---

# Surface brief: Printy marketplace (landing + app screens)

Scope: landing (Persuade); catalog, product, compare, customize, cart, checkout, auth, three dashboards (Operate); /game entry (Persuade, isolated).
Audience: individuals in Georgia first, businesses second, printing companies; academic audience (university class) in academic mode.
Action: start an order (Browse catalog / Compare printers); printers: become a partner; academic: Start Game, guest mode.
Proof on hand: none. No reviews, stats or real companies. Demo companies and prices are labelled demo.
Constraints: Georgian default + English; every control works or states why it is unavailable; academic layer behind VITE_ACADEMIC_MODE.

## Direction contract

THESIS: Comparison is the product. The landing refuses the stock hero-with-mockup; its first viewport is a working comparison of one product across several printers.

OWN-WORLD: Off-white paper ground (#FAF8F5), charcoal ink, deep purple #7047EB for actions and one full-bleed purple band, lime only as highlighter marks, status dots and selection. Print-production vocabulary as ornament: crop marks on image tiles, registration-mark bullet, paper-stock sand tiles behind drawn product illustrations. Hairline borders, soft offset shadows, 14–20px radii. Inter + Noto Sans Georgian.

STORY: Visitor sees the slogan, understands Printy compares local printers, picks a product, compares, customises, checks out. Printers see what they gain and apply.

FIRST VIEWPORT: Left: wordmark slogan "Your ideas. Printed." at display scale, one-line problem/solution, primary CTA "Browse products", secondary "Compare printers". Right: live comparison card (product tabs, 3 demo printer rows with price/days, labelled demo). Academic strip above the header when enabled.

FORM: seed: none (pinned) — "Modern European e-commerce aesthetic. Clean, minimal and creative. Off-white background. Deep purple primary color (#7047EB). Dark charcoal typography. Subtle lime accents." The quote pins the world only; the first-surface concept (comparison-card hero) was the builder's, the concept roll was skipped, and the user is told so.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Signature interaction: hero comparison tabs re-sort rows with a short layout transition; same comparison component powers the compare screen.
