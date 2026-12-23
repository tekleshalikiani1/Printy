---
name: Printy
description: Your ideas. Printed. A Georgian print-on-demand marketplace that compares local printers.
colors:
  primary: "#7047eb"
  primary-hover: "#5c34d8"
  primary-soft: "#efe9fd"
  lime: "#c8f169"
  lime-soft: "#f2fbdc"
  paper: "#faf8f5"
  surface: "#ffffff"
  sand: "#f2eee7"
  sand-2: "#e9e3d9"
  line: "#e6e1d9"
  ink: "#1e1e23"
  ink-2: "#53535c"
  ink-3: "#8b8b94"
  success: "#2b7a4b"
  success-soft: "#e6f4ec"
  warning: "#9a5b07"
  warning-soft: "#fdf1dc"
  danger: "#b93b28"
  danger-soft: "#fbe9e5"
typography:
  display:
    fontFamily: "Inter Variable, Noto Sans Georgian Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "84px"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  display-ka:
    fontFamily: "Inter Variable, Noto Sans Georgian Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Inter Variable, Noto Sans Georgian Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Inter Variable, Noto Sans Georgian Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Inter Variable, Noto Sans Georgian Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
  lead:
    fontFamily: "Inter Variable, Noto Sans Georgian Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "Inter Variable, Noto Sans Georgian Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: "Inter Variable, Noto Sans Georgian Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  lg: "8px"
  xl: "14px"
  2xl: "20px"
  panel: "24px"
  feature: "28px"
  full: "9999px"
spacing:
  gutter: "20px"
  gutter-sm: "32px"
  container: "1240px"
  section: "80px"
  section-lg: "112px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-ghost:
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.sand}"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "44px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "0 14px"
    height: "44px"
  choice-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "40px"
  choice-pill-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
  badge-neutral:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  badge-lime:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.2xl}"
    padding: "24px"
  crop-tile:
    backgroundColor: "{colors.sand}"
    rounded: "{rounded.2xl}"
---

# Design System: Printy

## Overview

**Creative North Star: "The Proof Sheet"**

Printy reads like a printer's proof laid on a clean desk: warm off-white paper, charcoal ink, one decisive purple for every action, and a lime highlighter used the way an editor marks the word that matters. The interface is a calm European storefront whose real subject is comparison: prices, production days and printers lined up so a customer can choose. Ornament comes from print production itself (crop marks at tile corners, sand paper-stock tiles behind drawn product art), never from gradients or decorative blobs.

Density is generous on persuasive surfaces (80 to 112px section rhythm, display type up to 84px) and tighter on operating surfaces (dashboards, cart, checkout), where hairline-bordered white cards and divided lists carry the information. Every control either works or shows, in plain text beside it, why it is not available yet.

**Key Characteristics:**
- Paper ground (#faf8f5) with white cards defined by hairline rings, not shadows.
- One purple voice for actions and the single full-bleed purple band; lime only as highlighter, status marker or selection.
- Pill-shaped controls everywhere; 14 to 28px radii on containers.
- One sans family (Inter, with Noto Sans Georgian for Mkhedruli), weight 600 for headings, tight negative tracking at display size.
- Drawn product illustrations on sand tiles with crop marks stand in for photography.

## Colors

A warm neutral paper palette with one saturated purple and a sparing lime highlighter.

### Primary
- **Printy Violet** (primary): every primary action, the cart count, the active timeline node, the brand mark, and the one full-bleed "How it works" band. Hover deepens to **Pressed Violet** (primary-hover), which also serves as text on violet-tinted fills. **Violet Wash** (primary-soft) fills avatar initials, the "fastest" badge and the primary notice.

### Secondary
- **Highlighter Lime** (lime): the marker stroke under the last word of the hero headline, text selection, the "cheapest" badge, numbered step discs on the purple band, check icons on ink panels, the printer-partner CTA on the ink panel, and status dots. **Lime Wash** (lime-soft) is only the halo ring around lime dots.

### Neutral
- **Proof Paper** (paper): page background, header, mobile nav.
- **Sheet White** (surface): cards, inputs, secondary buttons, the hero comparison panel.
- **Paper Stock** (sand): image tiles behind product art, ghost-button hover, neutral badges, the customer-benefit panel, tab counts. **Heavy Stock** (sand-2) is its deeper step.
- **Hairline** (line): every border, ring and divider.
- **Charcoal Ink** (ink): headings, body text, selected pills and tabs, the dark button, the printer-benefit panel and the academic strip.
- **Graphite** (ink-2): secondary text, leads, hints, captions. **Pencil** (ink-3): placeholders, inactive timeline nodes, the dashed outline of unavailable controls.

### Status
- **Success / Warning / Danger** each pair a dark text tone with its soft fill (success + success-soft, and so on); used only in badges, notices and field errors.

### Named Rules
**The Highlighter Rule.** Lime is never a text color on light grounds and never a surface larger than a badge, disc or sticky-note card. It marks; it does not paint. (Lime text appears only on charcoal.)

**The One Band Rule.** A page gets at most one full-bleed purple section. Everything else sits on paper, white or a contained sand/ink panel.

## Typography

**Display Font:** Inter Variable (with Noto Sans Georgian Variable, ui-sans-serif, system-ui)
**Body Font:** the same stack
**Label/Mono Font:** none; numbers use tabular figures within the same family

**Character:** A single neutral grotesque, set semibold and tightly tracked at large sizes so the slogan feels confident without a second display face. Georgian falls through to Noto Sans Georgian, which shares Inter's proportions.

### Hierarchy
- **Display** (600, 52px mobile to 84px desktop, 1.02, -0.035em): the hero slogan only. Georgian uses **display-ka** (44px to 64px, 1.12) because Mkhedruli runs wider and taller.
- **Headline** (600, 30px mobile to 44px desktop, 1.1): landing section titles, grant figure context.
- **Title** (600, 24 to 36px): page headers (40px on PageHeader, 36px on dashboards), benefit panels.
- **Body** (400, 15px, 1.625): default text; leads step up to 17 to 18px in ink-2, capped near 34rem / 60ch.
- **Label** (500, 14px): field labels, nav (14.5px), tabs, badges (12.5px).
- **Caption** (400, 13px): hints, metadata rows, unavailable reasons.

### Named Rules
**The Mkhedruli Rule.** Any display or headline size is set per language: Georgian gets a smaller size and looser leading than English. Never ship a single size tuned only for Latin.

**The Tabular Rule.** Prices, quantities, counts and the grant figure always use tabular numerals.

## Layout

A centered container (max 1240px, 20px gutters on mobile, 32px from sm up) holds every surface. Landing sections stack at 80px vertical rhythm, 112px from sm up, separated by hairline top borders or by the purple band. The hero is a two-column grid (1.15fr / 1fr, 80px gap) at lg that stacks below it; the catalog is a 220px filter rail plus grid at lg, with the rail becoming a horizontally scrolling pill row on mobile. Dashboards open with a title row ruled off by a bottom hairline, then cards in a grid. Breakpoints are Tailwind defaults (sm 640, md 768, lg 1024); the main nav collapses to a full-width sheet below md.

## Elevation & Depth

Flat by default. Depth comes from tonal layering (paper, white, sand) and 1px hairline rings. Shadows are reserved for objects that literally float above the page.

### Shadow Vocabulary
- **Card** (`0 1px 2px rgb(30 30 35 / 0.04), 0 4px 16px rgb(30 30 35 / 0.04)`): the paper preview sheet in the customizer.
- **Pop** (`0 12px 40px rgb(30 30 35 / 0.12)`): the hero comparison panel and the scattered sample cards in the auth shell.
- **Button lift** (`0 1px 2px rgb(112 71 235 / 0.3)`): a violet contact shadow under primary buttons.

### Named Rules
**The Hairline Rule.** Containers are separated by a 1px line-colored ring, not a shadow. Reach for Pop only when the object is a sheet lifted off the desk.

## Shapes

Soft, generous corners throughout. Every button, pill, badge, tab-count and avatar is fully rounded. Inputs and notices use 14px; cards and image tiles 20px; the hero comparison panel 24px (with 18px inner pieces); large landing panels 28px. Image tiles carry printer's crop marks: four 12px L-shaped strokes in ink at 30% opacity, inset 12px from each corner. Unavailable controls use a dashed outline, the only dashed stroke in the system besides empty states.

## Components

### Buttons
Rounded, quiet, decisive.
- **Shape:** full pill; sizes sm 36px, md 44px, lg 52px tall.
- **Primary:** violet fill, white text, violet contact shadow; hover deepens to pressed violet.
- **Secondary:** white fill with an inset hairline ring that darkens to ink at 30% on hover.
- **Ghost:** text only, sand fill on hover. **Dark:** ink fill, white text, 85% ink on hover.
- **States:** all variants nudge down 1px on press; disabled drops to 45% opacity.
- **Unavailable:** a transparent pill with a dashed pencil outline, lock icon and graphite label, with its reason always printed beneath in caption size. This is how every not-yet-live feature is shown.

### Chips (Choice pills)
- **Style:** native radio inside a 40px white pill with hairline ring.
- **State:** selected turns solid ink with white text; focus shows the violet outline on the pill.

### Cards / Containers
- **Corner Style:** 20px.
- **Background:** white on paper.
- **Shadow Strategy:** none; see the Hairline Rule.
- **Border:** 1px inset line ring.
- **Internal Padding:** 20 to 24px; landing panels 32 to 48px on sand or ink.

### Inputs / Fields
- **Style:** 44px tall, white, 14px radius, inset hairline ring, pencil placeholder.
- **Focus:** ring thickens to 2px violet.
- **Error:** ring turns danger, message in danger caption below; hints sit in graphite caption.

### Navigation
- **Style:** sticky 64px paper header ruled off by a hairline. Links are 14.5px graphite pills, active page in ink medium. Icon buttons are 40px circles with sand hover. A sand segmented switch toggles ქარ / EN. Below md the links move into a full-width sheet of 17px rows.

### Tabs
- Underline tabs on a hairline baseline: active tab gets a 2px ink underline, inactive is graphite; counts sit in sand pills.

### Badges
- 12.5px medium text in a full pill; tones neutral (sand), primary (violet wash), lime, success, warning, danger. Status badges lead with a 6px current-color dot.

### Crop Tile (signature)
- A sand (or white, or violet-wash) 20px tile with four crop marks at the corners, holding a drawn product illustration. This is the product image slot across catalog, product and cart.

### Comparison Panel (signature)
- A 24px white sheet with Pop shadow: sand header with product art, ink/paper pill tabs, divided printer rows (violet-wash initial disc, name, city and days, tabular price, lime "cheapest" or violet "fastest" badge), and a violet text link footer. Rows rise in with a 420ms ease-out stagger of 55ms.

## Do's and Don'ts

### Do:
- **Do** keep primary actions violet (#7047eb) and only violet.
- **Do** separate containers with a 1px line ring on white over paper.
- **Do** set prices, counts and quantities in tabular numerals.
- **Do** size display and headline type per language (Georgian smaller, looser).
- **Do** show any not-yet-live control with the Unavailable pattern: dashed outline, lock, reason in text beside it.
- **Do** place product imagery in crop-marked sand tiles.
- **Do** honour reduced motion; the only entrance motion is the 420ms rise.

### Don't:
- **Don't** use lime as text on paper or white, or as a large fill.
- **Don't** add a second full-bleed purple band to a page.
- **Don't** use gradients as decoration; the only gradient is the hard-stop lime marker stroke.
- **Don't** introduce a second typeface for display.
- **Don't** put shadows on ordinary cards.
