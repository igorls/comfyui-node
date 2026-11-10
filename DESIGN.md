---
name: comfyui-node
description: Cyanotype Specimen Plates design system for comfyui-node — Prussian-blue contact prints, cool archival label paper, sensitizer yellow-green rubric, and one-device-pixel hairlines.
colors:
  prussian: "#14306b"
  prussian-hi: "#1d4189"
  deep: "#0b1d45"
  deepest: "#071433"
  ink: "#dfeaf3"
  ink-2: "#a9bcd6"
  ink-3: "#7f97bd"
  paper: "#f3f5f2"
  paper-2: "#e6ebe9"
  paper-3: "#dbe2df"
  paper-ink: "#0b1d45"
  paper-ink-2: "#3b4f78"
  paper-ink-3: "#5d6f92"
  rubric: "#c8d43c"
  rubric-deep: "#5c6410"
  syntax-string: "#46621a"
  syntax-number: "#8a3d0c"
  syntax-comment: "#4f6085"
typography:
  display:
    fontFamily: "\"Bodoni Moda\", \"Didot\", \"Bodoni 72\", serif"
    fontSize: "clamp(3rem, 7.2vw, 6rem)"
    fontWeight: 500
    lineHeight: 0.95
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "\"Bodoni Moda\", \"Didot\", \"Bodoni 72\", serif"
    fontSize: "clamp(2.5rem, 4.6vw, 4rem)"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "\"Bodoni Moda\", \"Didot\", \"Bodoni 72\", serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  body:
    fontFamily: "\"Hanken Grotesk\", system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "\"JetBrains Mono\", ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.02em"
rounded:
  none: "0px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "20px"
  lg: "36px"
  xl: "64px"
  section: "clamp(96px, 11vw, 168px)"
components:
  button-primary:
    backgroundColor: "{colors.rubric}"
    textColor: "{colors.deepest}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "11px 16px"
  button-primary-hover:
    backgroundColor: "#d9e45a"
    textColor: "{colors.deepest}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "8px 12px"
  button-ghost-hover:
    backgroundColor: "{colors.rubric}"
    textColor: "{colors.deepest}"
  chip-default:
    backgroundColor: "transparent"
    textColor: "{colors.paper-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "5px 10px"
  chip-selected:
    backgroundColor: "{colors.paper-ink}"
    textColor: "{colors.rubric}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "5px 10px"
  card-label:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.none}"
    padding: "16px 18px 14px"
---

# Design System: comfyui-node

## Overview

**Creative North Star: "Cyanotype Specimen Plates"**

`comfyui-node` is a typed TypeScript SDK and MCP server that grows real imagery on self-hosted ComfyUI hardware from deterministic code. Its visual system treats the website as an archival folio of 19th-century cyanotype specimen plates (after Anna Atkins's 1843 *Photographs of British Algae: Cyanotype Impressions*) paired with modern natural-history herbarium accession labels and Swiss tabular registers (after Josef Müller-Brockmann). Every specimen on the surface is a real image rendered by `comfyui-node` itself on a live ComfyUI server, mounted onto hand-brushed Prussian-blue rag paper with woven linen hinge tape and accompanied by a cool paper accession label that prints the exact code, seed, sampler, steps, structure hash, and GPU timing that produced it.

Persuasion surfaces (`site/index.html`) inhabit the dark Prussian-blue cyanotype plate ground (`#14306b` to `#0b1d45`), where specimens develop from monochrome Prussian-blue contact prints (`#cyanotype` SVG duotone filter) into full-colour renders as developer rises up the print. Long-form reading surfaces (`_site/docs/*.html`) invert onto cool archival label paper (`#f3f5f2`) with a Prussian-blue header band, a sticky accession-numbered register sidebar (`G-01`–`G-16`, `R-01`), and dark Prussian cyanotype code slips.

The system rejects generic AI-saas tropes: no purple/magenta/cyan neon gradients, no node-spaghetti canvas diagrams, no glassmorphic cards, no rounded pill badges, no stock or externally generated placeholder art, and no uppercase eyebrow kickers stacked above headings.

**Key Characteristics:**
- **Hand-Brushed Cyanotype Plate Ground:** Persuasion plates sit on a real ComfyUI-rendered Prussian-blue cyanotype rag paper texture (`site/specimens/cyanotype-plate-ground.webp`) with visible horizontal hake-brush strokes and feathered cobalt margins.
- **Archival Herbarium Labels (`Acc. 0001`–`Acc. 0006`):** Crisp, square-cornered cool-paper slips (`#f3f5f2`) rotated a fraction of a degree (`-0.6deg` to `0.6deg`) that overlap or anchor beside their mounted specimen and carry the accession stamp in their bottom ruled metadata footer.
- **Monochrome-to-Colour Chemical Development:** Uninspected secondary specimens rest in Prussian-blue cyanotype duotone (`filter: url(#cyanotype)`) and develop into full colour via a vertical `clip-path` wipe (`0.9s`–`1.1s cubic-bezier(0.16, 1, 0.3, 1)`) on hover, focus, tap, or step scrub.
- **Single-Pixel Hairline Discipline:** Every table rule, frame border, chip box, and section divider is drawn at one device pixel (`1px`, stepping down to `0.5px` on `@media (min-resolution: 2dppx)`).
- **Zero-Eyebrow Accession Stamp:** Accession numbers (`Acc. 0001`, `Acc. G-03`) live inside bottom metadata bars, table columns, or header bands — never as an uppercase mono kicker above a heading.

## Colors

The palette is strictly limited to three tonal values of Prussian blue and cyan-white on the plate ground, cool rag paper for labels and documentation, and a single ferric-oxalate sensitizer yellow-green rubric for active states and focus rings.

### Primary
- **Sensitizer Rubric** (`#c8d43c`): Ferric ammonium citrate yellow-green before UV exposure. Reserved exclusively for primary copy actions (`.nav__cta`), active sampling-step markers (`.is-now`), range scrubber thumbs, focus rings (`:focus-visible`), and link hover highlights on dark plates.
- **Exposed Prussian Blue** (`#14306b`): The core exposed ferric ferrocyanide field of every persuasion plate and the primary accent ink on light paper surfaces (links, display titles, active sidebar rows, and code keywords).
- **High Prussian Cobalt** (`#1d4189`): Mid-exposure radial highlight where sensitizer thins across the upper plate field.

### Neutral
- **Deep Prussian Shadow** (`#0b1d45`): Plate bottom falloff, body background on the landing page, and primary body/code ink on paper labels (`--paper-ink`) and documentation pages (`--text`).
- **Deepest Prussian Night** (`#071433`): Specimen mount well, colophon ground, and text color atop the `#c8d43c` rubric button.
- **Washed Cyan-White Ink** (`#dfeaf3`): Primary reading ink on Prussian-blue plates (`--ink`); never pure `#ffffff` except on display headlines and table host names.
- **Secondary Prussian Ink** (`#a9bcd6`): Lede paragraphs, table headers, and metadata captions on Prussian-blue plates (`--ink-2`), tinted along the Prussian hue axis rather than neutral gray.
- **Muted Prussian Ink** (`#7f97bd`): Scrollbar thumb and tertiary chrome on dark plates (`--ink-3`).
- **Archival Label Paper** (`#f3f5f2`): Cool, unbleached rag paper surface for specimen labels (`.label`), the Plate VI API/guides register sheet (`.register`), and the documentation body (`--paper`).
- **Recessed Paper Well** (`#e6ebe9` / `#dbe2df`): Subtle inset code-panel background inside tabbed paper labels (`--paper-2`) and inline code borders in documentation (`--paper-3`).
- **Secondary Paper Ink** (`#3b4f78` / `#5d6f92`): Metadata lines, accession codes, and table-of-contents links on paper surfaces (`--paper-ink-2`, `--text-2`, `--text-3`).
- **Paper Syntax Inks** (`#46621a`, `#8a3d0c`, `#4f6085`): Botanical olive for strings (`.t-s`), iron-oxide rust for numeric literals/seeds (`.t-n`), and slate-indigo italic for comments (`.t-c`) on paper code blocks.

### Named Rules
**The Three-Values-Plus-One-Rubric Rule.** Every dark plate uses only Prussian shadow (`#071433`–`#14306b`), mid-tone Prussian blue (`#a9bcd6`), and cyan-white (`#dfeaf3` / `#ffffff`), plus the `#c8d43c` sensitizer rubric. Never introduce secondary rainbow accents or neutral grays (`#888`, `#ccc`) on a plate.

**The Sensitizer Scarcity Rule.** `#c8d43c` (`--rubric`) marks only what is actionable right now or currently selected (`is-now`, `:focus-visible`, primary copy CTA, active step thumb). Never use it for decorative backgrounds or static badges.

## Typography

**Display Font:** `Bodoni Moda` (with `Didot`, `Bodoni 72`, `serif` fallback), self-hosted variable WOFF2 (`400`–`700`, normal and italic).
**Body Font:** `Hanken Grotesk` (with `system-ui`, `sans-serif` fallback), self-hosted variable WOFF2 (`300`–`700`).
**Label/Mono Font:** `JetBrains Mono` (with `ui-monospace`, `monospace` fallback), self-hosted variable WOFF2 (`400`–`600`), always with `font-variant-ligatures: none`.

**Character:** High-contrast 19th-century Didone engraving (`Bodoni Moda`) meets crisp neo-grotesque prose (`Hanken Grotesk`) and tabular laboratory notation (`JetBrains Mono`). Italic `Bodoni Moda` is used for Latin binomial species names (*Rhodophyta*, *Coleoptera · Buprestidae*, *Adiantum*), plate legends, and emphasized verbs (*typed*, *develop*, *kept*).

### Hierarchy
- **Display** (`500`, `clamp(3rem, 7.2vw, 6rem)` on plates / `clamp(3.1rem, 5.8vw, 5.4rem)` in hero, line-height `0.95`, letter-spacing `-0.025em` to `-0.03em`): Plate titles (`Two ways in.`, `Watch it develop.`, `Seeds, kept and revised.`, `One job, many GPUs.`, `The register.`) and the hero headline.
- **Headline** (`500`, `clamp(2.5rem, 4.6vw, 4rem)`, line-height `1.0`, letter-spacing `-0.025em`): Documentation guide titles (`.doc__title`) and subsection comparison titles (`clamp(2rem, 3.6vw, 3.1rem)`).
- **Title** (`500` in `Bodoni Moda` at `1.5rem`, line-height `1.15`, letter-spacing `-0.01em` on `.label__title`; `500` in `Bodoni Moda` at `2rem`, line-height `1.1` on `.doc__body h2`): Specimen card headings and major guide sections.
- **Body** (`400`, `1.0625rem` / `17px`, line-height `1.55` on plates and `1.65` in docs, max measure `33em`–`52ch` on plates and `72ch` in docs): Explanatory prose, tool descriptions, and documentation body copy.
- **Label** (`400`–`600` in `JetBrains Mono`, `0.6875rem`–`0.8125rem`, line-height `1.0`–`1.4`, `font-variant-numeric: tabular-nums`): Accession stamps (`Acc. 0001`, `G-01`, `E-01`), seed/step metadata, structure hashes, and code snippets.

### Named Rules
**The Binomial Italic Rule.** Scientific specimen names, plate legends (`Plate I`–`Plate V`), and single key verbs in display titles use true italic `Bodoni Moda` (`font-style: italic`), never obliqued sans-serif.

**The Tabular Seed Rule.** Every seed number, step counter (`8 / 8`), timing (`2.8 s`), structure hash (`0247…1aba`), and accession code (`Acc. 0001`, `G-01`) sets `font-variant-numeric: tabular-nums` so columns and live readouts never jitter when values change.

**The No-Kicker Rule.** Never stack an uppercase monospace eyebrow or accession label above an `h1`, `h2`, or `h3`. Accession codes belong in the bottom `.label__meta` bar of a specimen card, in a table column, or in the page colophon.

## Layout

The landing surface is a vertical sequence of six full-bleed plates (`<header class="plate hero">` followed by five `<section>` plates) and a dark colophon, separated by `1px` (`0.5px` at `2dppx`) horizontal hairlines (`rgba(223, 234, 243, 0.18)`).

- **Container & Grid:** Maximum content width is `1376px` on persuasion plates (`1240px` on the Plate VI paper register sheet; `1440px` 3-column shell on documentation pages), centered with fluid outer gutters `--gutter: clamp(20px, 4.4vw, 64px)` and vertical section rhythm `--section: clamp(96px, 11vw, 168px)`.
- **First Viewport Budget (`100svh`):** The hero plate (`min-height: min(100svh, 1000px)`) is a flex column containing the top navigation bar, a 2-column grid (`46fr 54fr`), and the bottom sampling-state bar (`.hero__foot`). At `1440×900`, the entire hero including `.hero__foot` fits inside the `900px` fold (`footBottom: 880px`).
- **Specimen-and-Label Overlap:** On desktop, paper accession labels overlap the lower-right corner of their specimen mount (`.label--hero` at `position: absolute; right: 0; bottom: 0; transform: rotate(-0.6deg);`; `.series__label` at `grid-column: 7 / -1; margin-top: -42px; transform: rotate(-0.5deg);`).
- **Documentation 3-Column Shell (`.shell`):** On desktop (`>1180px`), documentation pages use `grid-template-columns: 260px minmax(0, 1fr) 220px` with a sticky left accession register (`.reg`), a `72ch` main article (`.doc`), and a sticky right table of contents (`.doc__toc`).
- **Responsive Breakpoints:**
  - `<=1180px`: `.hosts` and `.mcp-compare__head` collapse to single-column grids; `.doc__toc` hides in documentation (`240px minmax(0, 1fr)`).
  - `<=960px`: Hero, Plate II doors, Plate III develop stage, and Plate VI register columns stack into single-column flows; `.series__drawer` becomes a `2×2` grid; `.series__label` un-overlaps (`margin-top: 0`).
  - `<=820px` (Docs): `.shell` collapses to a single column and moves the `.reg` sidebar below the article (`order: 2`).
  - `<=560px`: Install doors stack label above command; `.mcp-compare__table` transforms into stacked per-dimension cards with `comfyui-node ·` and `comfy-mcp ·` inline prefixes so `390px` viewports have zero horizontal overflow.

## Elevation & Depth

Depth is physical and material — paper mounted onto sensitized rag board — rather than glassmorphic or neon-lit.

### Shadow Vocabulary
- **Mounted Specimen Print** (`box-shadow: 0 30px 60px -20px rgba(2, 8, 24, 0.75), 0 2px 6px rgba(2, 8, 24, 0.4)`): Cast by `.plate-print` onto the Prussian-blue plate ground.
- **Pinned Paper Label** (`box-shadow: 0 18px 36px -12px rgba(2, 8, 24, 0.6), 0 1px 2px rgba(2, 8, 24, 0.3)`): Cast by `.label` and `.specimen` tiles onto the plate or specimen beneath them.
- **Register Folio Sheet** (`box-shadow: 0 40px 80px -30px rgba(0, 4, 16, 0.9), 0 1px 3px rgba(0, 4, 16, 0.4)`): Deep archival drop shadow lifting the Plate VI `.register` paper sheet off the darkest Prussian well.
- **Linen Hinge Tape Shadow** (`filter: drop-shadow(0 1px 2px rgba(2, 8, 24, 0.35))`): Follows the alpha-masked frayed contour of `site/specimens/linen-tape.webp`.

### Named Rules
**The Paper-on-Plate Depth Rule.** Only physical paper artifacts (`.plate-print`, `.specimen`, `.label`, `.register`, `.develop__readout`, `.tape`) cast shadows. Controls drawn directly on the plate or printed on paper (`.door`, `.chips span`, `.copy`, `.hosts__table`) are completely flat and defined by `1px`/`0.5px` hairlines.

## Shapes

Every component in the system uses **crisp `0px` square corners** — trimmed paper sheets, glass negatives, and ruled ledger cells have no border-radius.

- **Corner Radius:** `0px` everywhere (`button`, `.label`, `.door`, `.chips span`, `.code`, `.specimen`).
- **Micro-Rotations on Pinned Labels:** Paper labels pinned over or beside specimens carry a slight organic tilt (`rotate(-0.6deg)` on `.label--hero`, `rotate(-0.35deg)` / `rotate(0.35deg)` on `.label--sheet`, `rotate(0.4deg)` on `.develop .label--note`, `rotate(-0.5deg)` on `.series__label`), reset to `transform: none` on narrow mobile screens where full-width alignment takes priority.
- **Linen Hinge Tapes (`.tape`):** Rendered from the alpha-channel raster `site/specimens/linen-tape.webp` (`112px × 28px`, rotated `-5deg` to `4deg`) with visible woven cotton-linen threads and frayed vertical cut ends.
- **Device-Pixel Hairlines (`--hair`):** `1px` solid rules (`0.5px` on `min-resolution: 2dppx`), using `var(--paper-ink)` on paper and `rgba(223, 234, 243, 0.2)`–`0.5` on Prussian plates.

## Components

### Buttons
- **Shape:** Square corners (`0px` radius).
- **Primary (`.nav__cta`):** Sensitizer rubric background (`#c8d43c`), deepest Prussian text (`#071433`), `JetBrains Mono` `600` `0.9375rem`, padding `11px 16px`. Hover shifts background to `#d9e45a`.
- **Icon Copy Button (`.copy`):** `32px × 32px` square with `var(--hair) solid rgba(223, 234, 243, 0.42)` border, transparent background, `#dfeaf3` stroke icon. Hover and `.is-copied` fill with `#c8d43c` background and `#071433` icon, raising a paper `.copy-status` toast (`#f3f5f2` background, `#0b1d45` text) above the button.
- **Paper Text Copy Button (`.copy--text`):** Outlined in `var(--paper-ink)` (`#0b1d45`) on paper cards, `Hanken Grotesk` `600` `0.8125rem`, padding `8px 12px`. Hover and `.is-copied` invert to `#0b1d45` background with `#c8d43c` rubric text.

### Chips
- **Style (`.chips span`):** Radio-backed parameter selectors on `.label--hero` (`SEED: 1843 | 20251 | 77115`, `SAMPLER: euler | exp_heun_2_x0`). Square `0px` box, `var(--hair) solid #0b1d45`, `JetBrains Mono` `500` `0.75rem`, `tabular-nums`, padding `5px 10px`.
- **State:** Unselected chips sit on `#f3f5f2` paper (`#e6ebe9` on hover). Checked state (`input:checked + span`) fills with `#0b1d45` (`--paper-ink`) and sets text in `#c8d43c` (`--rubric`), immediately triggering the hero specimen's 5-stage chemical develop transition.

### Cards / Containers
- **Archival Specimen Label (`.label`, `.label--hero`, `.label--sheet`, `.label--note`):**
  - **Corner Style:** `0px` square trimmed paper.
  - **Background:** `#f3f5f2` (`--paper`) with `#0b1d45` (`--paper-ink`) typography.
  - **Shadow Strategy:** Pinned Paper Label shadow (`0 18px 36px -12px rgba(2, 8, 24, 0.6)`).
  - **Internal Structure:** Opens directly with `.label__title` (`Bodoni Moda` `1.5rem`) or `.label__code`, and closes with a top-ruled `.label__meta` bar (`border-top: var(--hair) solid #0b1d45`) carrying the bold accession number (`Acc. 0001`–`Acc. 0006`) and render provenance.

### Inputs / Fields
- **Install Doors (`.door`):** Two-column command bar (`grid-template-columns: 8.6em minmax(0, 1fr)`) with `var(--hair) solid rgba(223, 234, 243, 0.42)` border and `rgba(7, 20, 51, 0.34)` fill. Left column prints the uppercase rubric role (`FOR YOUR APP`, `FOR YOUR AGENT` in `#c8d43c`); right column holds the monospace command and `.copy` button. Hover shifts border to `#c8d43c`.
- **Step Scrubber (`.develop__scrub input[type="range"]`):** `1px` horizontal track (`rgba(223, 234, 243, 0.5)`) with a sharp rectangular `18px × 28px` `#c8d43c` rubric thumb (`border-radius: 0`).

### Navigation
- **Landing Plate Nav (`.nav`):** Single horizontal bar across the top of Plate I (`border-bottom: var(--hair) solid rgba(223, 234, 243, 0.32)`). Left: italic `Bodoni Moda` wordmark (`1.75rem`, `#fff`). Right: `Hanken Grotesk` `0.9375rem` links (`#dfeaf3`, `#c8d43c` on hover) and the `#c8d43c` copy CTA button.
- **Docs Header Band & Register Sidebar (`.band` + `.reg`):** Deep Prussian header band (`linear-gradient(180deg, #14306b, #0b1d45)`) displaying the wordmark, primary nav, and current guide accession code (`Acc. G-03 · v1.12.0`). Left `.reg` sidebar lists all 16 guides and the changelog with tabular accession numbers (`G-01`–`G-16`, `R-01`); the active row (`[aria-current="page"]`) inverts to `#0b1d45` fill with `#fff` title and `#c8d43c` accession code.

### Developing Specimen Plate (`.plate-print` & `.specimen`)
- **Character:** The signature interactive artifact of the system.
- **Behavior:** `.plate-print` layers a seeded latent-noise `<canvas>`, a cyanotype-filtered intermediate WebSocket preview frame (`filter: url(#cyanotype) blur(2px)`), and the final full-colour WebP render, revealing the final render via `clip-path: inset(100% 0 0 0)` → `inset(0 0 0 0)` (`1.1s cubic-bezier(0.16, 1, 0.3, 1)`). Secondary `.specimen` buttons layer a cyanotype-filtered clone (`.mono`) over the full-colour render and wipe `.mono` away (`clip-path: inset(0 0 100% 0)`) on `:hover`, `:focus-visible`, or `aria-pressed="true"`.

## Do's and Don'ts

### Do:
- **Do** render every specimen image and material texture through `comfyui-node` on a real ComfyUI instance, record its parameters in `site/specimens/specimens.json`, and embed provenance into every shipping `.webp` via `scripts/site/embed-provenance.ts`.
- **Do** place accession numbers (`Acc. 0001`, `Acc. G-03`) in the bottom `.label__meta` bar of specimen cards, in register table columns, or in the page colophon.
- **Do** keep all corners at `0px` radius and all borders/dividers at `var(--hair)` (`1px` standard, `0.5px` at `2dppx`).
- **Do** tint secondary text on Prussian plates along the Prussian blue axis (`#a9bcd6`, `#7f97bd`) and secondary text on paper along the indigo axis (`#3b4f78`, `#5d6f92`).
- **Do** respect `@media (prefers-reduced-motion: reduce)` by collapsing transitions and skipping automatic step-scrubbing playback.

### Don't:
- **Don't** place an uppercase monospace kicker, eyebrow, or accession line above an `h1`, `h2`, `h3`, or `.label__title`.
- **Don't** use infinite looping CSS animations (such as pulsing status dots or floating cards); motion must be tied to a finite sampling/development state change or direct user interaction.
- **Don't** substitute CSS gradients or procedural SVG noise for the real ComfyUI-rendered cyanotype plate ground (`cyanotype-plate-ground.webp`) or archival linen hinge tape (`linen-tape.webp`).
- **Don't** use rounded corners (`border-radius > 0`), glassmorphic `backdrop-filter: blur()`, or unstyled browser default disc bullets (`ul li::marker` must use `—  ` or rubric squares).
