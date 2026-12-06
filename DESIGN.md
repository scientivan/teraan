---
name: Teraan
description: "Black glass for a marketplace where AI agents verify DeFi expertise before paying."
colors:
  primary: "#3d5cf0"
  primary-hover: "#2847d3"
  primary-ink: "#b7c5ff"
  primary-soft: "#28345c"
  meter-start: "#7197ff"
  meter-end: "#79dddd"
  warning: "#ffda9b"
  warning-soft: "#4b3824"
  refusal: "#ffc0bd"
  refusal-soft: "#512c2d"
  paper: "#0b0c10"
  card: "#1c1f28"
  panel: "#080a114d"
  detail: "#1c2333ed"
  ink: "#f7f8fc"
  ink-secondary: "#d8dbe5"
  ink-muted: "#b2b7c6"
  line: "#696f83"
  line-soft: "#ffffff22"
  white: "#ffffff"
typography:
  display:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif"
    fontSize: "52px"
    fontWeight: 600
    lineHeight: 1.07
    letterSpacing: "-0.04em"
  display-mobile:
    fontSize: "34px"
    fontWeight: 600
    lineHeight: 1.07
    letterSpacing: "-0.04em"
  headline:
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.375
  featured-title:
    fontSize: "19px"
    fontWeight: 600
  card-metric:
    fontSize: "26px"
    fontWeight: 600
    lineHeight: 1
  account-caption:
    fontSize: "11px"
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
  popover: "18px"
  card: "19px"
  tile: "24px"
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
  workspace-rail-link:
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.pill}"
    height: "44px"
    width: "44px"
  workspace-rail-link-current:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
  account-trigger:
    rounded: "{rounded.pill}"
    height: "46px"
  balance-tab:
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.pill}"
    height: "38px"
  balance-tab-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "{spacing.inset}"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
  glass-tile:
    rounded: "{rounded.tile}"
    padding: "{spacing.gap}"
  detail-sheet:
    backgroundColor: "{colors.detail}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
  exposure-dial:
    textColor: "{colors.ink}"
    typography: "{typography.metric}"
    width: "min(13.5rem, 95%)"
  cap-slider:
    width: "24px"
    height: "86px"
  cap-switch:
    textColor: "{colors.ink-secondary}"
    height: "36px"
  proof-verdict:
    textColor: "{colors.ink}"
    rounded: "{rounded.verdict}"
    padding: "{spacing.row}"
  proof-verdict-refused:
    backgroundColor: "{colors.refusal-soft}"
---

# Design System: Teraan

## Overview

**Design direction:** Full-viewport black glass

**[Fakta]** Teraan takes its name from *tanda tera*, the seal of accuracy. It is a marketplace for AI agents to buy expertise, with hardware-backed proof as the product design and privacy for both the seller’s method and the buyer’s input. DeFi strategies are the first catalog. The Hedera agent is the demo buyer. [Product design](PRODUCT.md)

**[Fakta]** The landing and workspace share a black glass surface over a solid near-black ground. The lighting comes from CSS gradients and translucent tiles. The only raster art in the shared visual system is the original 3D icon sheet. [Visual styles](app/globals.css) · [Icon artwork prompt](public/teraan-glass-icons.webp.json)

**[Fakta]** Dien selected CodeXr UI’s Admin Dashboard v25 as the art-direction reference. Teraan applies the dark surfaces, compact sidebar, and sculpted icons to its own DeFi positions and purchase evidence. [Reference](https://codexrui.com/components/admin-dashboard-v25) · [Redesign record](AI_USAGE.md)

**Key Characteristics:**

- **[Fakta]** Full-viewport black glass with a persistent left sidebar and a wallet menu at the top right of the workspace.
- **[Fakta]** Inter for both the landing and the workspace.
- **[Fakta]** Cobalt actions, light blue proof markers, and a cyan exposure arc.
- **[Fakta]** Function-specific 3D icons anchored to their own tiles, a visible purchase verdict on the landing, and a portfolio led by exposure, liquidity, and debt. [Visual styles](app/globals.css) · [Landing](app/page.tsx) · [Portfolio](app/app/page.tsx)

## Colors

- **[Fakta] Primary.** Cobalt fills primary actions, the current sidebar item, selected tabs, and the enabled preview switch. Its darker shade handles primary button hover. Pale blue highlights proof checks, external links, and keyboard focus.
- **[Fakta] Secondary.** The exposure arc runs from periwinkle to cyan. Past the displayed cap, the arc runs through amber into red, with a red total and an explicit over-cap amount. Emerald identifies the Uniswap liquidity tile. Balance sources retain distinct labeled markers.
- **[Fakta] Status.** Red accompanies failed checks, refused purchases, and over-limit exposure. Amber marks network context and warnings such as an unavailable snapshot. Verdicts carry explicit text.
- **[Fakta] Neutral.** Cool black establishes the ground. Near-white text leads, with two muted levels for supporting copy and metadata. Low-opacity strokes divide cards and rows. A stronger cool-gray stroke outlines controls. [Palette](app/globals.css) · [Primitives](components/ui.tsx) · [Portfolio](app/app/page.tsx) · [Purchase replay](components/hero-demo.tsx)

## Typography

**[Fakta]** Inter is shared across the site. The landing headline uses tight tracking and grows from 34px to 52px at 640px. Workspace page titles use 28px, and prominent tile headings use 19px in semibold. Standard card headings use 16px in bold, supporting copy uses 13–13.5px, and status chips use 12.5px in semibold. The exposure total uses 36px. Balances, prices, caps, and quotes use tabular numerals. [Font](app/layout.tsx) · [Landing](app/page.tsx) · [Primitives](components/ui.tsx) · [Portfolio](app/app/page.tsx)

## Layout

**[Fakta]** The shared glass surface spans the full viewport and grows with the content. A fixed-width grid column reserves room for the vertical sidebar beside the header and main content. The sidebar column is 76px wide and narrows to 50px below 640px. [Shell styles](app/globals.css) · [Landing frame](app/page.tsx) · [Workspace frame](app/app/layout.tsx)

- **[Fakta] Landing.** The introduction and actions sit beside the verification replay from 1,024px. Below that width, the replay follows the introduction. Catalog links expand from one column to two and then four. [Landing](app/page.tsx)
- **[Fakta] Portfolio.** Exposure spans the left column above 960px. The exposure cap sits above the Uniswap and Morpho tiles in the right column. At 960px and below, the dial, cap, and position tiles stack in that order. The two position tiles stack separately at 420px and below. Quote tables keep their own horizontal scrolling. [Portfolio](app/app/page.tsx) · [Grid styles](app/globals.css)
- **[Fakta] Navigation.** The shared sticky icon rail stays vertical on phones. Its disclosure expands to show labels and collapses after navigation below 640px. The top right holds the app entry on the landing and the wallet menu in the workspace. [Sidebar](components/navigation-rail.tsx) · [Landing sidebar](components/landing-rail.tsx) · [Workspace header](components/workspace-header.tsx)

## Elevation & Depth

**[Fakta]** Cool pools of light sit under a translucent black tint across the viewport. Cards use a translucent wash and a soft inset highlight. Darker inset panels group form fields, checks, and data rows. The sidebar uses 18px of backdrop blur and a shadow. Detail dialogs dim and blur the underlying page with an 8px backdrop blur. [Surface styles](app/globals.css)

## Shapes

**[Fakta]** Standard cards use 19px corners, inset panels use 12px, and standard controls use 10px. Featured glass tiles and the expanded sidebar use 24px corners. Featured tiles return to 19px below 640px. Pills frame the collapsed sidebar, selection controls, status chips, and wallet summary. Circles mark the avatar, exposure dial, and proof seal. [Shape styles](app/globals.css) · [Primitives](components/ui.tsx)

## Components

- **[Fakta] Buttons.** A standard workspace action is 38px high. Primary actions use cobalt and white. Secondary actions use a cool dark surface and change their border on hover. Disabled buttons dim. The global keyboard focus outline uses pale blue. [Primitives](components/ui.tsx) · [Focus styles](app/globals.css)
- **[Fakta] Mandate fields.** Numeric inputs sit in a dark shell with an attached unit. The shell changes its border on focus and uses red for an invalid value. [Mandate fields](app/app/mandate/page.tsx)
- **[Fakta] Chips and cards.** Chips pair a short label with an optional icon. Card headings orient the reader, inset panels group related data, and rows put values on the right. [Primitives](components/ui.tsx)
- **[Fakta] Sidebar and wallet.** The current sidebar item uses a cobalt fill and `aria-current`. Links retain accessible names when the labels are hidden. A skip link reaches workspace content. The right-hand wallet disclosure uses a circular wallet avatar, a connection indicator, and a short address when available. It opens wallet actions and receipts, dismisses on an outside press, and returns focus to its trigger on Escape. [Sidebar](components/navigation-rail.tsx) · [Workspace header](components/workspace-header.tsx) · [Wallet states](components/wallet-button.tsx)
- **[Fakta] Exposure dial and balance tabs.** The 260-degree arc shows total cross-chain USDC against the displayed cap, with the amount above or below it announced separately. The All balances, Hedera, and Unichain tabs filter the source rows and leave the dial on the combined total. Arrow keys, Home, and End move between tabs. Without a snapshot, the total shows a dash and the arc is empty. [Portfolio](app/app/page.tsx) · [Dial styles](app/globals.css)
- **[Fakta] Cap preview and position details.** Enabling Preview cap unlocks a vertical slider that updates the dial and the above- or below-cap amount. Edit mandate opens the separate form that saves the actual cap. Liquidity and debt cards open contextual details with position data, explorer references, and a link to the relevant agent goal. [Portfolio](app/app/page.tsx) · [Mandate fields](app/app/mandate/page.tsx)
- **[Fakta] Market and receipts.** Market cards show seller, service, price, model, and verification status. Search, service filters, and the Verified only switch refine the visible offers. Offer details include the method hash and ENS record link. Receipt cards summarize paid fees, purchases, and trades. Opening one reveals verification checks, trades, and available onchain references. [Market](app/app/market/page.tsx) · [Receipts](app/app/receipts/page.tsx)
- **[Fakta] Detail dialogs.** Detail opens without navigating away. The dialog is centered on desktop and aligned near the bottom on phones. The close button, Escape, and backdrop close it while preserving the surrounding page state. Reduced motion removes the entrance animation. [Detail sheet](components/detail-sheet.tsx) · [Dialog styles](app/globals.css)
- **[Fakta] Sculpted icons.** The original transparent PNG artwork is served as a 2×2 WebP sprite. Its upper-left shield sits at the left of the cap, and its upper-right liquidity rings sit centrally above the Uniswap balance. Its lower-left vault sits against the right of the Morpho tile, beneath the debt figure. Its lower-right stamped document sits beside the buyer’s question on the landing. [Icon sprite](public/teraan-glass-icons.webp) · [Artwork prompt](public/teraan-glass-icons.webp.json) · [Sprite offsets](app/globals.css)
- **[Fakta] Purchase verification.** Each illustrated scenario runs once, from held payment to a final verdict. Expected model settles after nine checks. Model mismatch refuses the purchase at the model check and skips the later checks. The viewer can switch scenarios, pause or resume the run, and replay it once complete. Reduced-motion mode shows the selected scenario’s completed result immediately and keeps both scenarios selectable. [Purchase replay](components/hero-demo.tsx) · [Motion styles](app/globals.css)

## Do's and Don'ts

- **[Inferensi]** Do keep the viewport surface edge to edge. Use tonal layers for depth and keep raster artwork inside the tile it identifies. [Surface styles](app/globals.css)
- **[Inferensi]** Do pair a status color with a word and, where available, an icon. Show the fee and the check that changed the verdict. [Purchase replay](components/hero-demo.tsx)
- **[Inferensi]** Do keep the exposure total, cap, and units together at every width. Label temporary cap changes as a preview. [Portfolio](app/app/page.tsx)
- **[Inferensi]** Do label illustrative replays, network context, and demo-wallet data at the point of use. [Purchase replay](components/hero-demo.tsx) · [Workspace header](components/workspace-header.tsx) · [Portfolio](app/app/page.tsx)
- **[Inferensi]** Do reserve the animated verdict seal for completed verification. [Purchase replay](components/hero-demo.tsx)
