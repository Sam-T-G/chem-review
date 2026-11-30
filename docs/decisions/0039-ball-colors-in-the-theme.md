# D-0039: The atoms' ball colors move to src/theme/balls.ts, with colors for He, Li and Ne and six phase colors

- Status: superseded
- Superseded by: D-0048
- Date: 2026-11-26
- Decided by: Lead for the move; Sam for the new hues (rule T3, the design spec's D11)
- The move: lead, taking the default under Sam's 2026-11-26 delegation. The He, Li, Ne and phase hues wait on Sam.
- Teams: design, lewis, shell, mo

## Context
The ball colors live in the Lewis module, and the shell's `src/shell/Atom.tsx` imports them through the one import exception on file (W-011). The MO module draws helium, lithium and neon, which have no ball color, and it needs colors for the sign of a wave. New hues are Sam's call (`src/theme/AGENTS.md`, T3).

## Decision
The move (K1, W2, 2026-11-26): `src/modules/lewis/palette.ts` became `src/theme/balls.ts` (a git rename). `BALL` is keyed by `BallSym`, a list of symbols written in that file, because `src/theme/` imports nothing (T1): the 18 elements of `src/chem/elements.ts` plus He, Li and Ne. The 18 colors and inks are unchanged. `src/shell/Atom.tsx`, the Lewis board and the Lewis panel read it from there, and the import exception for `Atom.tsx` is gone (W-011).

He, Li and Ne have one gray placeholder (`0xbdbdbd`, ink `#3a3358`), listed in `BALL_PLACEHOLDER`, until Sam picks their colors. Design's candidates (DESIGN-SPEC §2.1, on Sam's machine) are He `0xd6f1f4` with ink `#1d4047`, Li `0xe3c9f6` with ink `#3a2a4a`, Ne `0xa9e2ea` with ink `#143f47`; they are not in the code. [TBD: K-MOTION adds the phase colors.] Stays `proposed` until Sam has seen the new colors.

## Consequences
Until Sam picks, MO draws He, Li and Ne with the placeholder, and the last case of `tests/kit-balls.test.ts` holds `BALL_PLACEHOLDER` at exactly He, Li and Ne, so picking the colors means changing that case on purpose. The same test replaces the compile-time check `Record<El, ...>` gave: a ball for every element and every atom in `MO_ATOMS`, and the 18 old colors, inks and face patches as they were at ef0a971. [TBD: K-MOTION adds its consequences.]
