---
name: Teraan
description: "Warm smoked glass for a marketplace where AI agents verify DeFi expertise before paying."
colors:
  primary: "#3558ea"
  primary-hover: "#2847d3"
  primary-ink: "#b7c5ff"
  primary-soft: "#28345c"
  meter-start: "#7197ff"
  meter-end: "#79dddd"
  warning: "#ffda9b"
  warning-soft: "#4b3824"
  refusal: "#ffc0bd"
  refusal-soft: "#512c2d"
  paper: "#292421"
  card: "#39332f"
  panel: "#1b181744"
  ink: "#fcf8f4"
  ink-secondary: "#e1d9d3"
  ink-muted: "#c7bcb3"
  line: "#766b63"
  line-soft: "#ffffff22"
  white: "#ffffff"
typography:
  display:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif"
    fontSize: "54px"
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.05em"
  display-mobile:
    fontSize: "36px"
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.05em"
  headline:
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.375
  body:
    fontSize: "13.5px"
    lineHeight: 1.625
    fontFeature: '"cv11", "ss01"'
  label:
    fontSize: "12.5px"
    fontWeight: 600
  action:
    fontSize: "14px"
    fontWeight: 600
  metric:
    fontSize: "36px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.025em"
rounded:
  icon: "8px"
  control: "10px"
  panel: "12px"
  verdict: "14px"
  card: "19px"
  window: "30px"
  pill: "9999px"
spacing:
  tight: "4px"
  inset: "8px"
  row: "12px"
  gap: "16px"
  workspace: "20px"
  desktop: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "38px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-ghost:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "38px"
  mandate-input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "38px"
  chip-status:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
  workspace-tab:
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.panel}"
    height: "44px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "{spacing.inset}"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
  exposure-dial:
    textColor: "{colors.ink}"
    typography: "{typography.metric}"
    width: "11rem"
    height: "9.25rem"
  proof-verdict:
    textColor: "{colors.ink}"
    rounded: "{rounded.verdict}"
    padding: "{spacing.row}"
  proof-verdict-refused:
    backgroundColor: "{colors.refusal-soft}"
---

# Design System: Teraan

## Overview

**Creative North Star: "Studio at Dusk"**

**[Fakta]** Teraan takes its name from *tanda tera*, the seal of accuracy. It is a marketplace for AI agents to buy expertise, with hardware-backed proof as the product design and privacy for both the seller’s method and the buyer’s input. DeFi strategies are the first catalog. The Hedera agent is the demo buyer. [Product design](PRODUCT.md)

**[Inferensi]** Studio at Dusk describes the interface’s warm studio image and charcoal glass. The material frames compact, legible work surfaces. The experience leads from browsing expertise to seeing payment depend on verification, then brings the same clarity to portfolio risk and actions within a mandate.

**[Fakta]** Dien selected CodeXr UI’s Admin Dashboard v25 as a visual reference. Teraan adapts its hierarchy and density through an original studio image, a header-led workspace, and views built around DeFi positions and purchase evidence. [Reference](https://codexrui.com/components/admin-dashboard-v25) · [Redesign record](AI_USAGE.md) · [Studio image](public/studio-at-dusk.webp)

**Key Characteristics:**

- **[Fakta]** Warm photographic backdrop under charcoal glass.
- **[Fakta]** Inter for both the landing and the workspace.
- **[Fakta]** Cobalt actions, light blue proof markers, and a cyan exposure arc.
- **[Fakta]** A visible purchase verdict on the landing and a portfolio led by exposure, liquidity, and debt. [Visual styles](app/globals.css) · [Landing](app/page.tsx) · [Portfolio](app/app/page.tsx)

## Colors

- **[Fakta] Primary.** Cobalt fills primary actions and the highest-priority goal. Its darker shade handles hover. Pale blue highlights proof checks and external links. A muted blue backs proof chips and icon tiles.
- **[Fakta] Secondary.** The exposure arc runs from periwinkle to cyan. Past the mandate limit, the arc runs through amber into red, with a red total and limit chip. The balance sources retain distinct labeled markers.
- **[Fakta] Status.** Red accompanies failed checks, refused purchases, and over-limit exposure. Amber marks network context and warnings such as an unavailable snapshot. Verdicts carry explicit text.
- **[Fakta] Neutral.** Warm charcoal establishes the ground. Near-white text leads, with two muted levels for supporting copy and metadata. Low-opacity strokes divide cards and rows. A stronger stroke outlines controls. [Palette](app/globals.css) · [Primitives](components/ui.tsx) · [Portfolio](app/app/page.tsx) · [Purchase replay](components/hero-demo.tsx)

## Typography

**[Fakta]** Inter is shared across the site. The landing headline uses tight tracking and grows from 36px to 54px at 640px. Workspace page titles use 28px. Card headings use 16px in bold, supporting copy uses 13.5px, and status chips use 12.5px in semibold. The exposure total uses 36px. Balances, prices, limits, and quotes use tabular numerals. [Font](app/layout.tsx) · [Global styles](app/globals.css) · [Landing](app/page.tsx) · [Primitives](components/ui.tsx) · [Portfolio](app/app/page.tsx)

## Layout

**[Fakta]** A shared frame is centered within a maximum width of 1,320px. The main layouts use 16px between cards. Outer gutters grow from 12px to 24px at 640px. [Landing frame](app/page.tsx) · [Workspace frame](app/app/layout.tsx)

- **[Fakta] Landing.** The introduction and actions sit beside the verification replay on desktop. Below 1,024px, the replay follows the introduction. Below 640px, the visual verdict sits above the replay’s question and checklist. Catalog links expand from one column to two and then four. [Landing](app/page.tsx) · [Purchase replay](components/hero-demo.tsx)
- **[Fakta] Workspace.** Exposure anchors the portfolio, with the Uniswap range and Morpho loan alongside at 1,280px and up. The two-column layout begins at 768px. On narrow screens, exposure, liquidity, loan, and goal choices follow one another. Quote tables stay in their own horizontally scrollable panels. [Portfolio](app/app/page.tsx)
- **[Fakta] Navigation.** Workspace tabs wrap across the header and form a three-column grid below 640px. Wallet access and testnet context stay in the header. Landing section shortcuts appear at 768px, and the app entry remains visible at small widths. [Workspace header](components/workspace-header.tsx) · [Landing header](app/page.tsx)

## Elevation & Depth

**[Fakta]** The studio image sits under a dark gradient and a translucent charcoal frame. The frame uses a fine inset highlight, a diffuse shadow, and 22px of backdrop blur. The landing header uses 16px of backdrop blur. Cards inside the frame use a translucent wash, while darker inset panels group form fields, checks, and data rows. The wallet popover uses an opaque charcoal surface and a deeper shadow. [Surface styles](app/globals.css)

## Shapes

**[Fakta]** The frame has 30px corners, cards use 19px, panels use 12px, and standard controls use 10px. Pills mark status or enclose the wallet summary. The blue stamp icon sits in a compact rounded square. Circles mark the exposure dial and proof seal. [Shape styles](app/globals.css) · [Primitives](components/ui.tsx) · [Workspace header](components/workspace-header.tsx)

## Components

- **[Fakta] Buttons.** A standard workspace action is 38px high. Primary actions use cobalt and white. Secondary actions use charcoal and change their border on hover. Disabled buttons dim. The global keyboard focus outline uses pale blue. [Primitives](components/ui.tsx) · [Focus styles](app/globals.css)
- **[Fakta] Mandate fields.** Numeric inputs sit in a charcoal shell with an attached unit. The shell changes its border on focus and uses red for an invalid value. [Mandate fields](app/app/mandate/page.tsx)
- **[Fakta] Chips and cards.** Chips pair a short label with an optional icon. Card headings orient the reader, inset panels group related data, and rows put values on the right. [Primitives](components/ui.tsx)
- **[Fakta] Navigation.** Workspace tabs pair icons with labels. The active route uses an inset border, a tinted fill, and an accessible current-page state. A skip link targets workspace content. The wallet control is a disclosure. [Workspace header](components/workspace-header.tsx) · [Active tab styles](app/globals.css)
- **[Fakta] Exposure dial.** The arc shows current USDC exposure relative to the cap and fills up to 260 degrees. The total, unit, mandate limit, and source breakdown sit together. With no available snapshot, the total shows a dash and the arc is empty. [Portfolio](app/app/page.tsx) · [Dial styles](app/globals.css)
- **[Fakta] Purchase verdict.** The illustrated testnet replay pairs the buyer’s question, seller, fee, and checks with a held, settled, or refused verdict. The seal animates after successful checks. A model mismatch produces a refused verdict. The pause control stops the loop. Reduced-motion settings show the completed successful state and disable UI animations. [Purchase replay](components/hero-demo.tsx) · [Motion styles](app/globals.css)

## Do's and Don'ts

- **[Inferensi]** Do keep imagery behind the glass and give data a legible surface. [Surface styles](app/globals.css)
- **[Inferensi]** Do pair a status color with a word and, where available, an icon. Show the fee and the check that changed the verdict. [Purchase replay](components/hero-demo.tsx)
- **[Inferensi]** Do keep the exposure total, cap, and units together at every width. [Portfolio](app/app/page.tsx)
- **[Inferensi]** Do label illustrative replays, network context, and demo-wallet data at the point of use. [Purchase replay](components/hero-demo.tsx) · [Workspace header](components/workspace-header.tsx) · [Portfolio](app/app/page.tsx)
- **[Inferensi]** Do reserve the animated verdict seal for completed verification. [Purchase replay](components/hero-demo.tsx)
