# D-0039: The atoms' ball colors move to src/theme/balls.ts, with colors for He, Li and Ne and six phase colors

- Status: proposed
- Date: 2026-11-26
- Decided by: Lead for the move; Sam for the new hues (rule T3, the design spec's D11)
- Teams: design, lewis, shell, mo

## Context
The ball colors live in the Lewis module, and the shell's `src/shell/Atom.tsx` imports them through the one import exception on file (W-011). The MO module draws helium, lithium and neon, which have no ball color, and it needs colors for the sign of a wave. New hues are Sam's call (`src/theme/AGENTS.md`, T3).

## Decision
[TBD: filled by K1 (W2) for the move and K-MOTION (W3) for the phase colors.] Stays `proposed` until Sam has seen the new colors.

## Consequences
[TBD: filled by K1 and K-MOTION.] Until Sam picks, MO draws He, Li and Ne with a placeholder that a test flags.
