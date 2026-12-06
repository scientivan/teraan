---
name: Teraan
description: "Neutral glass over a dimmed room photo, after the CodeXr admin dashboard v25."
reference: "https://codexrui.com/components/admin-dashboard-v25 (captures in screenshots/codexr-playwright/)"
---

# Teraan Design System

This file is the only design authority for Teraan's web app and landing page. It overrides any
general design preference an agent may carry from elsewhere: no light or white theme, no solid
flat backgrounds, no replacement of the glass. The tokens live in `app/globals.css`.

## The world

One full-screen sheet of neutral glass sits over a photo of a room at dusk. The photo is blurred
(12px) and dimmed (brightness 48%, saturation 85%) so the text on the glass stays easy to read.
The glass is a translucent neutral grey, never brown or warm: `--glass: #1d1d2147` with
`backdrop-filter: blur(34px) saturate(1.4)`.

Content sits on translucent white tiles. Colour comes from a few solid tiles and brand logos,
not from tints spread across the page.

## Layout

- `.glass-window`: full viewport (`100dvh`), a navbar on top and a scrolling content area below.
- `.workspace-header`: brand mark, a pill navbar (`.top-nav`, the current item is a white pill
  with dark text), the mandate shortcut, and the wallet menu. There is no sidebar.
- `.workspace-content`: 20px 24px padding, content capped at 1440px.
- The Portfolio page fits one desktop viewport (1470×752) without scrolling: exposure on the
  left, the Uniswap and Morpho tiles and the goal links on the right, two quote strips below
  (`.pf-grid` areas).

## Colour tokens

| Token | Value | Use |
|---|---|---|
| `--ink` / `--ink-2` / `--ink-3` | `#fff` / `#e4ded8` / `#bdb5ad` | Text, from primary to quiet |
| `--tile` / `--tile-hover` | `#ffffff10` / `#ffffff1a` | Tiles on the glass |
| `--line` / `--line-soft` | `#ffffff2e` / `#ffffff17` | Borders |
| `--blue` | `#3e6bf7` | Primary actions, the first goal link |
| `--green` | `#36b964` | The solid Uniswap liquidity tile, success |
| `--amber` / `--red` | `#ffd590` / `#ffb3ad` | Warnings and refusals |
| `--sheet-bg` | `#1c1c20b8` | Every on-demand surface (see below) |

## On-demand surfaces

Everything that appears after a click or on a condition uses the same glass: detail dialogs
(`.detail-sheet`), the wallet popover, `Explain` tooltips (`.glass-pop`), and the bottom-right
data-source toast. Recipe: `--sheet-bg`, `backdrop-filter: blur(36px) saturate(1.5)`, a 1px
`#ffffff2b` border and a light inset top edge. Dialogs also blur the page behind them.

Write `backdrop-filter` only, never `-webkit-backdrop-filter` beside it. The CSS compiler adds the
prefix itself; writing both made it keep only the prefixed form, and Chrome then drew no blur.

## Type

Inter via `next/font`. Page titles 26px semibold, tile titles 15–18px semibold, body 13–14px,
smallest text 12px. Large numbers 24–30px semibold with tabular figures (`.tnum`).

## Components

- Pills everywhere: buttons (`h-10`), chips, the segmented control (`.segmented`, dark track with
  a white active pill), balance tabs.
- `.data-table`: uppercase small headers, rows separated by faint lines. Quotes on Portfolio use
  `.quote-strip`, a horizontal three-row table.
- Brand marks: `BrandMark` and `brandIcon()` in `components/brand.tsx`. Real logos live in
  `public/logos/` (Hedera, ENS, Ethereum and Gemini from simple-icons via
  `scripts/ui/logos.mjs`; Uniswap, Unichain, SaucerSwap, Morpho and Phala from the brands' own
  sites). Every mention of a partner shows its logo.
- Lucide icons for everything else, one per nav item, row and card head.

## Data honesty

The app shows only data read from chain. When the connected wallet lacks the positions the
services work on (or no wallet is connected), the app reads Teraan's own testnet accounts and
the closable toast says so. No mock or demo labels in the app UI.

## Motion

Short entrances (`content-arrive`, `panel-arrive`, `detail-arrive`, `toast-in`) with an
ease-out curve, tiles lift 2px on hover. `prefers-reduced-motion` turns animation off.
