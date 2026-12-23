# Printy Startup Journey — Educational Game Requirements

Status: **Draft for review** · Route: `/game` · Version 0.1

## 1. Purpose

A short, seven-level browser game that walks an audience through how Printy goes from idea to launch. It is built for an **academic presentation**: the presenter plays it live on a projector, or the audience plays it on their phones. It teaches startup concepts (problem discovery, customer segments, business model, unit economics, MVP, two-sided marketplaces, launch and expansion) using Printy as the case.

It is **not** part of the commercial product. It must be removable without affecting the marketplace.

## 2. Hard constraints

| # | Constraint |
|---|---|
| G-1 | All code, assets, styles and translations live in `src/game/`. |
| G-2 | No imports from `src/features`, `src/lib` (Supabase client), `shared/` or marketplace locale files. Enforced by ESLint. |
| G-3 | The game itself makes no Supabase calls. Guest progress lives in `localStorage` (`printy-game:*`). For signed-in players, `gameRoute.tsx` injects a `RemoteProgress` store backed by the `game_progress` / `game_sessions` tables (changed on request, 2026-12-23). Removing the game leaves those two tables unused; drop them with a new migration if wanted. |
| G-4 | Mounted through exactly one lazy route file `src/app/routes/gameRoute.tsx`, registered only when `VITE_ENABLE_GAME !== 'false'`. |
| G-5 | **No real data.** All numbers in the game are either set by the player or are clearly labelled simulation values ("სიმულაცია / Simulation"). No market research, statistics, testimonials or real company names. Printing companies in the game are fictional ("ბეჭდვის სახლი A", "Print House B"). |
| G-6 | Printy's real business rules appear as stated facts only where they come from the PRD: commission 15–18%, AI Premium 50 GEL/month, categories, launch market Georgia, future markets Azerbaijan, Armenia, Poland. |
| G-7 | Georgian by default, English toggle inside the game (own `game` i18n namespace). |
| G-8 | Works offline after first load. No sign-in. |

## 3. Shared systems

| System | Requirement |
|---|---|
| **Level map** | Isometric map of seven stations (style of the Pip floating-islands reference). Completed levels show a lime flag. The next level is unlocked by completing the previous one. Presentation mode unlocks all. |
| **Pip guide** | Pip (vinyl-toy robot) introduces each level in a speech bubble, gives hints and reacts (pose set: wave, walk, celebrate, hold print, coffee, cheer, thinking, coin; from the provided character sheet). |
| **Scoring** | Each level awards 0–3 stars based on accuracy / goals. Total shown at the end. Pure functions in `src/game/logic/` with unit tests. |
| **Concept card** | After each level, one card summarises the concept learned (title, 2–3 sentences, how Printy applies it). This is the presenter's talking point. |
| **Presentation mode** | Toggle with `P`: large text, all levels unlocked, `→` / `←` to move between intro / play / concept card, `R` resets the current level, `F` full screen, `N` shows presenter notes overlay. |
| **Progress** | Saved to localStorage after each level. "Restart journey" button clears it. |
| **Accessibility** | All interactions work with keyboard. Drag-and-drop has a click-to-select alternative. Respects `prefers-reduced-motion`. Text contrast meets AA. |
| **Responsiveness** | Playable on a 1920×1080 projector and on a 375 px phone. |

## 4. Levels

Each level should take about **2–4 minutes**, so the whole game fits a 20–30 minute talk.

### Level 1: Idea Lab (problem discovery)
- **Scene**: Pip's laboratory (lab reference image).
- **Concept**: Start from a problem, not a solution. Separate facts from assumptions.
- **Mechanic**: About 10 statement cards fall onto the lab table, e.g. "A café wants 200 branded mugs", "Printing companies have idle machine time" (marked *assumption*), "Customers don't know which printer to choose" (*assumption to validate*). The player sorts them into **Problem / Solution idea / Assumption to test**.
- **Win**: ≥ 70% correct = 1 star, ≥ 85% = 2, 100% = 3.
- **Concept card**: Problem–solution fit, and why assumptions need validation.

### Level 2: Who Is It For? (customer segments)
- **Scene**: Print hall with three doors.
- **Concept**: A marketplace has more than one customer. Each side needs its own value proposition.
- **Mechanic**: Three segments: **Individual customer**, **Business customer**, **Printing company**. Need and benefit cards ("fast quotes from several printers", "new orders without own marketing", "invoice for accounting", "upload a photo and get a canvas") must be matched to the right segment. Some fit two.
- **Win**: stars by correct matches.
- **Concept card**: Two-sided marketplace, value proposition per side.

### Level 3: Business Model Canvas
- **Scene**: Lab blackboard becomes a 9-block canvas.
- **Concept**: How Printy creates, delivers and captures value.
- **Mechanic**: Drag blocks into the canvas cells: *Key partners* (printing companies, payment provider), *Revenue streams* (commission 15–18% on completed orders, AI Premium 50 GEL/month), *Channels*, *Customer segments*, *Key activities* (matching, quality control, payments), *Cost structure* (hosting, AI usage, support), etc. One wrong card per cell is a distractor ("Printy buys printers").
- **Win**: stars by correct placements. The distractor teaches "Printy does not manufacture".
- **Concept card**: Asset-light marketplace model.

### Level 4: Unit Economics Simulator
- **Scene**: Pip holding a coin, in front of a dashboard.
- **Concept**: Revenue = orders × average order value × take rate + subscriptions. Costs matter.
- **Mechanic**: Sliders the **player** sets: commission rate (15–18%), average order value (GEL), completed orders per month, AI Premium subscribers, monthly fixed costs. A live chart shows monthly revenue vs. costs and the break-even point. All inputs are labelled "Simulation: your assumptions". There are no default "real" numbers; the starting values are round, clearly arbitrary placeholders.
- **Goal**: Three in-game challenges with fixed simulated targets, e.g. "Reach break-even with commission no higher than 16%".
- **Win**: one star per challenge solved.
- **Concept card**: Take rate, contribution, break-even. Why commission is charged only on completed orders (trust).

### Level 5: Build the MVP
- **Scene**: Printing hall with conveyor belts (print hall reference).
- **Concept**: Minimum viable product and prioritisation.
- **Mechanic, part A**: A budget of 10 build points. Feature cards with costs: catalog, file upload, payment, order tracking, AI design, mobile app, loyalty points, multi-country, chat, reviews. The player picks a set that lets one order go end to end (must-haves) within budget.
- **Mechanic, part B**: An order box rides the conveyor. The player clicks the correct next status at each station: *paid → in production → ready → shipped → delivered → completed*. This mirrors the real order lifecycle.
- **Win**: stars for a valid MVP set, a set within budget, and a flawless conveyor run.
- **Concept card**: MVP = smallest product that delivers the core value. MoSCoW.

### Level 6: Build the Network (marketplace liquidity)
- **Scene**: Floating islands connected by bridges (islands reference).
- **Concept**: The chicken-and-egg problem. Supply and demand must grow together and match.
- **Mechanic**: Customer orders (islands with a product icon + city) appear over time. The player builds bridges to fictional printing companies whose island shows matching capabilities (category + city). Unmatched orders time out. The player chooses between "onboard a new printer" and "attract customers" tokens to keep the network balanced.
- **Win**: stars by % of orders matched before timeout.
- **Concept card**: Liquidity, onboarding supply first in a niche, quality verification of partners.

### Level 7: Launch Race and Expansion
- **Scene**: Race track with pit stops that are printers (race track reference).
- **Concept**: Launch, iterate, then expand deliberately.
- **Mechanic, part A (race)**: Pip's kart laps the track. At each of four pit stops a decision question appears (e.g. "Payments fail for some users. Fix first or launch a new feature?"). Good decisions speed the kart up, bad ones slow it down. This is a race against the clock, not against fake competitors.
- **Mechanic, part B (expansion)**: Map with Georgia, Azerbaijan, Armenia, Poland. The player orders the expansion and, for each market, ticks what must be prepared (language, currency, payment provider, local printing partners, legal review). Feedback explains the trade-offs qualitatively. There is no "right" country order, only complete vs. incomplete readiness checklists.
- **Win**: stars for race time thresholds and complete checklists.
- **Final screen**: Journey summary with stars per level, all seven concept cards as a recap, Pip celebration, "Play again" and (optional) a QR code to `/game` for the audience.

## 5. Content rules

- All copy is written in Georgian first, then English. Reviewed by a native speaker.
- Every number shown is either from the PRD business rules (§2 G-6), set by the player, or labelled simulation.
- No real company, person or brand names other than Printy and its own mascot Pip.
- Presenter notes (one short paragraph per level) live in `src/game/content/notes.{ka,en}.json`.

## 6. Technical design

```
src/game/
├─ GameRoot.tsx            # router subtree, i18n provider, progress provider
├─ routes.tsx              # /game, /game/level/:n, /game/finish
├─ levels/
│  ├─ level1-idea-lab/
│  ├─ … level7-launch/
│  └─ index.ts             # level registry (id, title keys, component, scorer)
├─ logic/                  # pure scoring + simulation functions (unit-tested)
├─ components/             # Pip, SpeechBubble, Card, DropZone, StarRating, ConceptCard
├─ hooks/                  # useProgress (localStorage), usePresentationMode, useKeyboard
├─ content/                # level data JSON (cards, questions) per locale
├─ locales/{ka,en}/game.json
└─ assets/                 # WebP illustrations, Pip poses (optimised, ≤ 300 KB each)
```

- Plain React + Tailwind + CSS transforms for isometric feel. No game engine. Drag-and-drop with pointer events (no library unless accessibility requires one).
- Level 4 chart is a small inline SVG (no chart library).
- Level content in JSON so a non-developer can edit texts and cards.
- Total game bundle target: ≤ 2 MB including images, lazy-loaded per level.

## 7. Assets

Illustrations in the Pip Vinyl Toy style already exist (character sheet with 8 poses; race track; print hall; lab; floating islands). Before public use, confirm the licence / ownership terms for these AI-generated images (PRD Q8). Pip poses need transparent backgrounds. Scenes need cropping or splitting into layers if elements must be interactive. Otherwise interactive elements are drawn as HTML on top of a static background.

## 8. Removal procedure

1. Delete `src/game/`.
2. Delete `src/app/routes/gameRoute.tsx` and its single import line in the router.
3. Remove the `src/game/**` ESLint override.
4. Run `npm run build && npm test`. Everything must pass with no other change.

Alternative without deleting: set `VITE_ENABLE_GAME=false` in Vercel and redeploy.

CI runs a job that performs steps 1–4 on a temporary copy on every PR, so the procedure is guaranteed to work.

## 9. Acceptance criteria

| # | Criterion |
|---|---|
| GA-1 | `/game` loads in Georgian by default, the English toggle works, and the choice persists in localStorage. |
| GA-2 | All seven levels are playable start to finish with mouse, touch and keyboard. |
| GA-3 | Each level awards 0–3 stars by the rules in §4. Scoring functions have unit tests. |
| GA-4 | Progress survives reload. "Restart journey" clears it. |
| GA-5 | Presentation mode: `P`, arrows, `R`, `F`, `N` behave as in §3. All levels unlocked. |
| GA-6 | The network tab shows no requests to Supabase or any API while playing. An automated test asserts no `@supabase/*` import in the game module graph. |
| GA-7 | The "build without game" CI job passes. With `VITE_ENABLE_GAME=false`, `/game` returns the 404 page. |
| GA-8 | No real statistics, research, testimonials or company names appear (content review checklist). |
| GA-9 | Lighthouse accessibility ≥ 90 on `/game` and the level pages. Reduced motion is respected. |
| GA-10 | Playable at 375 px width and at 1920×1080. |
