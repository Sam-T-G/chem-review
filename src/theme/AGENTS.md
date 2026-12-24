# src/theme/: design tokens (team design)

The one place where colors, radii, spacing and font names are defined, for the native shell and the web modules.

## Files
- `tokens.ts`: `color` (with the six `phase*` colors, plum for + and amber for −, D-0048; `skyDeep` and the five `tray*` colors, copied from the Lewis page gradient and 3D tray in the MO rethink R1; the MO lesson board's `board*`, `level*`, `gold*`, `violet*` and `lobe*` colors, D-0055, contrast in `tests/mo-board-look.test.ts`), `radius`, `space`, `font`, `motion` (DESIGN-SPEC §2.4, and `t.pivot`, Lewis's 1.25 s lift, from R1), and `cssVars()`, which hands the colors and the `--t-*`, `--ease-*`, `--st-*` motion keys to web modules as CSS variables. `tests/kit-motion.test.ts` checks each motion key against its Lewis source.
- `balls.ts`: the element ball colors and their label ink (`BALL`, keyed by `BallSym`), the faces' patch color (`faceColor`) and `ballStyle`, for the 3D board, the panels and the shell's atoms. He, Li and Ne have their own colors (D-0048) and `BALL_PLACEHOLDER` is empty; `tests/kit-balls.test.ts` checks the table and `tests/theme-colors.test.ts` the D-0048 colors and their contrast and color-difference bars.

## Read first
- `docs/design/look-and-motion.md`: the palette, the type, and what Sam has said about the look.

## Rules
- T1 Plain TypeScript only: no packages, and no imports from outside this folder. `pnpm check:repo` enforces it.
- T2 No color, radius or font name is written anywhere else in `src/`. Add a token here and use it. [D-0015]
- T3 The palette carries over from Sam's physics sims. A new hue, or a change of direction, is his decision. [D-0009]
- T4 Keep a note of the contrast beside a text color, as `ink2` has, so the next person can see it was checked.
- T5 A token's name becomes a CSS variable (`grapeDeep` becomes `--grape-deep`). Renaming one means changing every use in `src/modules/` in the same change.
- T6 Known untokened Lewis colors in `src/kit/kit.css`, kept as they are (lead ruling, 2026-11-27: no Lewis color changes
  overnight, D4; W3 director m2): `#5c4a12` (`.mb-term-note h4`) and `rgba(74, 58, 140, …)` (the `--shadow`, `--shadow-lift` and
  `--drop` shadows, the main button's shadows, the term card's shadows). Do not copy them. MO CSS uses tokens only, through
  `cssVars()`; the `mo-color` scan in `check:repo` (DESIGN-SPEC §7.5, planned, not built yet) will enforce it.

## Check your work
- `pnpm typecheck && pnpm lint`, then `pnpm verify`.
- Look at it. The browser checks save screenshots at both sizes when run with `MB_SHOTS=1` (`docs/platform/verify.md`).

## Update when you change this
- A color, the type, or a rule of the look: `docs/design/look-and-motion.md`.
- A change Sam asked for or reacted to: a decision record with his words.
- A new file here: the list above.
