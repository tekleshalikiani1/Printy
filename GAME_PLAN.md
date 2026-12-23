# Printy — Build Your Printing Empire: implementation plan

Supersedes the quiz levels from GAME_REQUIREMENTS.md §4. Isolation rules (§2, §8) still apply.

## Architecture

```
src/game/
  engine.ts        pure state machine + scoring (unit-tested)
  storage.ts       guest localStorage + RemoteProgress adapter contract (unit-tested)
  content.ts       per-level copy: thesis + goal (≤12 words, tested), ka/en
  GameRoot.tsx     shell: HUD (score, progress), prev/next/restart, transitions, persistence
  ui.tsx           shared pieces: Pip sprite, Timer bar, ResultCard, TouchPad, useLoop, useKeys
  levels/L1..L7    one component per level; each reports onWin / onLose
public/assets/game/  Pip sprites (cut from the owner's character sheet) + 4 backgrounds
```

No Phaser: every level is a small DOM/SVG scene driven by one `requestAnimationFrame` hook. Phaser would add about 1 MB for two arcade levels.

## Level state machine

```
           start                 win                next
 intro ─────────▶ playing ──────────────▶ won ───────────▶ intro(level+1) … level 7 won ▶ finished
   ▲                 │ lose / timeout
   │                 ▼
   └──── retry ──── lost
 any state: prev/next (jump to neighbour intro), restart (reset all progress → level 1 intro)
```

- `completed: Set<1..7>`; **score = |completed| × 100** (max 700). Replaying a completed level never adds points.
- `next` is allowed when the current level is completed or in presentation flow (no gating beyond that; prev/next buttons always work so a lecturer can skip).
- Persistence: guests → `localStorage['printy-game:v2']`; signed-in users → `game_progress` (one row per completed level, `best_score = 100`) + `game_sessions.total_score` (0–700, new migration).

## Levels (target ≈ 125 s total)

| # | Thesis | Mechanic | Win | Loss | Controls |
|---|---|---|---|---|---|
| 1 Problem (20 s) | ბეჭდვის მომსახურების მოძიება რთული და ფრაგმენტულია. | 3-lane runner; obstacles labelled unclear price / slow reply / few options | reach the mug at the finish | 3 hits | ←/→, A/D, swipe, on-screen buttons |
| 2 Idea (15 s) | Printy აერთიანებს სტამბებს ერთ ციფრულ სივრცეში. | move Pip in an arena, collect 3 tokens | 3 tokens → marketplace unlocks | timer 20 s | arrows/WASD, tap-to-move |
| 3 Product (25 s) | აირჩიე პროდუქტი, დიზაინი, სტამბა და შეუკვეთე. | 4-step configurator, live preview | demo order placed | timer 40 s | click/tap/keyboard |
| 4 Market (15 s) | მეტი არჩევანი, გამჭვირვალე ფასები და მარტივი შეკვეთა. | 2-lane race vs. "traditional ordering" pacer; tokens boost | finish first with 3 tokens | pacer finishes first | ↑/↓, W/S, tap lanes |
| 5 Go-to-market (15 s) | პირველ მომხმარებლებს ციფრული მარკეტინგითა და პარტნიორობით მოვიზიდავთ. | activate 3 channels, tap customer tokens (simulation) | 100 customers | timer 20 s | 1/2/3 + Space, tap |
| 6 Business model (15 s) | Printy იღებს საკომისიოს და AI გამოწერის შემოსავალს. | process demo orders at 15–18 %, optional AI Premium 50 ₾ | revenue > costs | timer 20 s | click/tap, Enter |
| 7 Grant (20 s) | 25 000 ლარი Printy-ს ზრდისა და ტექნოლოგიური განვითარებისთვის. | allocate 25 000 ₾ in 1 000 ₾ steps over 3 categories | exact plan 10/12/3, never over budget | wrong allocation submitted | +/− buttons, keyboard |

All numbers in levels 4–6 are labelled **სიმულაცია**; level 7 targets are labelled **ბიზნეს-მიზნები (6 თვე)**. No competitor names, rankings or research claims.

## Tests

`src/game/*.test.ts`: scoring, no duplicate points, transitions (win/lose/retry/prev/next/finish), guest persistence round-trip, authenticated persistence via a mock RemoteProgress, reset, ≤12-word narrative per level. Isolation test unchanged.

## Completion report (2026-12-23)

Done:
- Seven interactive levels in `src/game/levels/`, shell in `src/game/GameRoot.tsx`, pure state machine in `src/game/engine.ts`.
- Score 100/level (max 700), duplicate-proof; retry after loss; restart (confirmation) clears local and account progress.
- Guest progress: `localStorage['printy-game:v2']`. Signed-in progress: `game_progress` + `game_sessions` via the store injected by `gameRoute.tsx`; migration `20261223000400_game_v2.sql` (total 0–700, owner delete policy).
- Georgian default, English toggle; keyboard, mouse and touch (tap / swipe) controls; per-level win/loss; no mandatory waits (only ≤ 0.9 s celebration before a win registers).
- Assets: Pip poses cut from the supplied character sheet, four supplied scenes (`public/assets/game`, provenance file there).
- Tests: `src/game/game.test.ts` (scoring, transitions, guest and authenticated persistence with an injected store, reset, ≤ 12-word copy, grant budget) and a DB test for the migration. 44 tests pass.
- Real play in the browser: levels 1–3 completed by a person, progress persisted as `[1,2,3]`.

Limitations / not verified:
- Migration `20261223000400_game_v2.sql` pushed to the live project on 2026-12-23.
- Signed-in (Supabase) game persistence is not verified live yet (no signed-in session in the test browser).
- A single uninterrupted 7-level automated run has not been completed in the browser (the tester was playing in the same tab); level timings are designed for ≈ 125 s but not measured end to end.
- No Phaser: DOM/SVG scenes keep the bundle small (game chunks ≈ 55 kB total).
- Level 5 token positions use `Math.random`; everything else is deterministic.
