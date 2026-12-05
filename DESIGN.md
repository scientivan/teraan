# Teraan Design System

Teraan's UI is a weights-and-measures office for agent expertise: every purchase is stamped only after it is checked. This file records the built system so other agents can extend it without extra context.

## Foundations

| Token | Value | Use |
|---|---|---|
| `--paper` | `#f3f4f6` | Page ground, with a 1px `--grid` (`#e4e7ec`) cell grid every 32px |
| `--card` | `#ffffff` | Cards (dashed `--line` border `#c3c9d4`, radius 18px, soft offset shadow) |
| `--ink` / `--ink-2` / `--ink-3` | `#0b0d12` / `#333a48` / `#4b5263` | Text. Secondary text stays dark enough for WCAG AA |
| `--blue` | `#1f4bff` | The one accent. Verified state, primary actions, the settled stamp |
| `--red` | `#b42318` | Failed checks and refused purchases only (not profit or loss) |
| `--amber` | `#8a5a00` | Honest-status notes (testnet, mock TEE) |

**Type.** Inter through `next/font`, weights 500 and up for visible text. Landing headings 40–68px at weight 800 with tight tracking. App pages use the small scale: page title 24px, card title 16px, body 13–14px, controls 38px high.

**Light only.** `color-scheme: light`; there is no dark theme.

## Components

- **Card** (`.card`): outer dashed white frame with 8px inset. Inside sits a **panel** (`.panel`, radius 12px, paper fill) holding a real UI fragment, then a bold title and one or two lines (`CardHead`).
- **Row**: icon, label, value right-aligned with tabular numerals.
- **Chip**: rounded pill for status. Blue for verified, red for refused, amber for honest notes.
- **Note**: disclaimers live inside a panel with an icon tile and a bold first line. No floating paragraphs.
- **Stamp**: the signature element. A blue round seal lands (`anim-stamp`) only when every proof check passes (nine with the Phala TDX quote); a dashed red ring marks a refused purchase.

## Motion

- Hero replays one purchase: checks tick in, then the stamp lands. Every second loop the seller swaps its model and the stamp never lands.
- The landing timeline reveals steps and grows its blue line with scroll-driven animation (`animation-timeline: view()`), falling back to static content.
- Agent timeline rows slide in as SSE events arrive.
- `prefers-reduced-motion` disables all animation.

## Copy Rules

No em dash, no bullets, no colon-explanations, no eyebrow labels above headings, and every text block sits inside a card, panel, row, or chip. Demo values are labeled testnet; the TEE is labeled mock wherever proofs appear.
