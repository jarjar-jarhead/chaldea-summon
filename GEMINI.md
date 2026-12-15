# Chaldea Summon Simulator — Project Operating Guide

## Product & Stack Overview
- **Goal:** Interactive Fate/Grand Order (FGO) 11-pull summon simulator with authentic visual tells (blue/gold/rainbow rings, double-sided card spins, silver-to-gold fake-outs) and a 10-card Spirit Origin summary grid.
- **Framework:** React + Vite using **plain JavaScript** (`.js` / `.jsx` only — NO TypeScript).
- **Styling:** Tailwind CSS v4 (`@import "tailwindcss";` in `src/index.css`) paired with CSS 3D keyframes and HTML5 Canvas for particle bursts.
- **Linter:** Oxlint (`npm run lint`).
- **Hosting Target:** Static client-side build (`npm run build` -> `dist/`) for Render Static Sites.

## Directory & Architecture Boundaries
- `src/utils/gachaRng.js`: Pure JavaScript gacha probability and pity math. Keep 100% decoupled from React state, DOM, or animation code.
- `src/services/atlasApi.js`: Fetches and caches NA Servant and Craft Essence data from the Atlas Academy API (`https://api.atlasacademy.io/export/NA/basic_servant.json` and `basic_equip.json`) inside `localStorage`.
- `src/components/`: UI and animation state machine components (`SummonStage`, `CardReveal`, `SummaryGrid`, `BannerSelector`).
- Never introduce new npm dependencies without explaining why they are needed first.

## FGO Gacha Domain Rules
- **Single Roll Odds:** 1% 5★ Servant (0.8% rate-up / 0.2% spook), 3% 4★ Servant, 40% 3★ Servant, 4% 5★ Craft Essence, 12% 4★ Craft Essence, 40% 3★ Craft Essence.
- **11-Pull Multi-Summon Guarantees:** Every 10+1 roll guarantees at least one 4★+ card (Servant or CE) and at least one 3★+ Servant.
- **Pity Counter:** Track pulls per banner in `localStorage`; guarantee the featured 5★ rate-up Servant on pull #330 if not yet summoned, then reset the counter.

## Workflow & Verification Rules
- Always run `npm run lint` after modifying code to verify zero Oxlint warnings or errors.
- Always run `npm run build` before finishing a milestone to confirm the static production bundle compiles cleanly.
- Preserve loading, empty, and error states for Atlas Academy API fetches.
- Never read, print, or commit `.env` files or secret keys.