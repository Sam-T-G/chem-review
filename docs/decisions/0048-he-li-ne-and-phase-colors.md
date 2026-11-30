# D-0048: He, Li and Ne get their own ball colors, and the two signs of a wave or lobe are plum (+) and amber (−)

- Status: accepted
- Date: 2026-11-30
- Decided by: Lead, under Sam's delegation of 2026-11-30 (quoted below). Sam handed over the choice; the lead picked candidate 3.
- Teams: design, mo, lewis, shell
- Supersedes: the He, Li, Ne and phase hues of D-0039 (its move of `BALL` to `src/theme/balls.ts` stands), and the plan's DESIGN-SPEC §9 D11 item (Q39 in the plan's `final/DECISIONS.md`), whose blue `#4a6fd8` and peach `#ffb37a` signs and pale aqua, lilac and deeper aqua balls were never confirmed.

## Context
D-0039 left He, Li and Ne on one gray placeholder (`0xbdbdbd`) and the six `phase*` tokens provisional until Sam looked at them. The W3 director measured three problems with those values (plan `design/colors-for-sam.md`, "What the W3 director found"): He, Li and Ne were one gray (ΔE2000 0.0 between any two), so a He₂ or Li₂ board could not tell atoms apart by color; the + soft and + deep were exactly the key-term `blueSoft` and `blueDeep` (D-0028), and the + lobe was the N ball's hue; butter electrons on the − lobe read at 1.21:1.

The design pass measured four sets in that file: the current one (0) and three candidates (1 teal and rust, 2 azure and orange, 3 plum and amber), and recommended 3. Sam was asked to pick. On 2026-11-30, about the colors he owned (He, Li, Ne and the six phase colors), Sam wrote:

> choose the best colors to your judgement

The lead took candidate 3. The others, from the same file: set 1 keeps + furthest from the key-term colors under both simulations, but its teal + lobe turns plain gray under protanopia (`cand-1-protan.png`) and drops + against − to 22.1 there. Set 2 keeps today's blue and orange, but its + soft lands on `blueSoft` under both simulations (0.8 and 1.1). The DS §2.1 proposal puts Ne 0.8 from Kr in normal vision.

## Decision
D-0039's move stands as built and is carried here, since that record is now superseded: `BALL` lives in `src/theme/balls.ts`, keyed by `BallSym`, and the Lewis board, the Lewis panel and `src/shell/Atom.tsx` read it from there. The 18 Lewis colors and inks are unchanged.

`src/theme/balls.ts`: He `0x9bd6f3` ink `#224759`, Li `0xec6b55` ink `#341814`, Ne `0x23a6b2` ink `#0f2729`. `BALL_PLACEHOLDER` is empty.

`src/theme/tokens.ts`: `phasePlus #a8329a`, `phasePlusSoft #f6dcf2`, `phasePlusDeep #962c86`, `phaseMinus #a8661a`, `phaseMinusSoft #f8e8cc`, `phaseMinusDeep #6e420c`. `PHASE_PROVISIONAL` is gone.

Two drawing rules come with the set, from the file's "What no candidate fixes" list:
1. An electron (butter) sits only on a full lobe color (`phasePlus`, `phaseMinus`), never on a soft fill. Butter on either soft fill is 1.13:1 and 1.20:1.
2. A soft fill always carries its + or − glyph in its deep color. Under deuteranopia the + soft is 0.6 from the key-term highlight fill, so the glyph carries the sign there.

The numbers (ΔE2000 normal / protanopia / deuteranopia, Machado 2009 at full severity; contrast is WCAG 2), from `design/colors-for-sam.md`'s candidate 3 tables, rechecked by `tests/theme-colors.test.ts`:

| What | Value | Bar |
|---|---|---|
| He to Li | 50.3 / 40.0 / 41.8 | 14 normal |
| He to Ne | 18.6 / 14.7 / 16.1 | 14 normal |
| Li to Ne | 50.4 / 29.6 / 37.9 | 14 normal |
| Ink on ball: He, Li, Ne | 6.30, 5.29, 5.34 | 5:1 |
| Butter electron on + lobe, on − lobe | 4.05, 3.17 | 3:1 (WCAG 1.4.11) |
| Deep on soft: +, − | 5.48, 7.11 | 4.5:1 |
| Lobe on paper: +, − | 5.77, 4.52 | |
| + lobe vs N ball | 36.1 / 28.8 / 19.5 | |
| + soft vs key-term highlight fill | 11.8 / 3.1 / 0.6 | glyph carries the sign (rule 2) |
| − lobe vs butter | 31.8 / 31.3 / 28.2 | |
| + lobe vs − lobe | 48.2 / 50.8 / 44.9 | |

The test also holds the file's bars against every other ball: 14 normal and 5 under each simulation against the MO atoms H to F, 8 and 3 against the rest. He's nearest is Xe (8.1 / 4.8 / 3.6).

## Consequences
- Lewis does not change: its element type (`El`) has no He, Li or Ne, and no Lewis rule reads a `--phase-*` variable (`tests/kit-motion.test.ts`). The 18 Lewis balls are pinned by `tests/kit-balls.test.ts`.
- Known costs the lead accepted with set 3: plum is 2.5 from `grapeDeep` under protanopia; Li's flame red is a bold ball beside the pastel row.
- Not checked: tritanopia, a real phone screen. The live 3D card lights its lobes, so its colors run lighter and darker than the flat swatches; it is off for students (`SHOW_3D` in `src/modules/mo/orbital3d/card.ts`), and nobody has looked at it with these colors. The poster card that students see draws flat colors.
- Provisional because Sam has not seen the colors (README: built on an agent's reading). The lead may set it to `accepted` under the delegation, or Sam may on his look.
- Electrons on the poster card sit on lobes drawn at 0.85 opacity over paper (`src/modules/mo/mo.css`, M-3D section). There a dot's butter fill reads 3.10:1 on the + lobe and 2.44:1 on the − lobe, and its 1.5 px ink rim reads 3.32:1 on the − lobe, so each dot keeps one part at 3:1 or more (worked with the plan's `colors-for-sam/scripts/cv.py`).
- Two checks carry the rules: `tests/mo-color.test.ts` (COLORS section) for the glyph on every soft fill and no electron in a picture with a soft fill, and `tests/theme-colors.test.ts` for the values and bars.
- Sam can change any of these with a new record that supersedes this one.
