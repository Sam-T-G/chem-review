# D-0038: A shared web kit in src/kit/, owned by design, with the motion kit, the motion tokens and three motion tiers

- Status: proposed
- Date: 2026-11-26
- Decided by: Lead, taking the Q1 default under Sam's 2026-11-26 delegation ("make your best judgement on the open questions and begin"); Sam may still change it.
- Teams: lead, design, lewis, mo

## Context
The MO module needs pieces the Lewis module already has: faces, the coach card, term cards, the glow and hand, how-to lines, text transitions, confetti and base styles. The plan (`D-platform/platform.md` §2, on Sam's machine) weighs moving them to a shared folder against copying them into the MO module. A copy would drift, and every later fix to the coach card or the term cards would be made twice.

Two of the plan's open questions bear on this record. Their defaults:
- Q1: move the shared pieces out of the Lewis module before any MO screen is built, with Lewis frozen during the move and proved unchanged by its browser checks and a DOM snapshot.
- Q2: MO builds on three provisional records as they stand: D-0017 (the three-part card), D-0026 (glow, hand, check strip) and D-0028 (term cards with an example on another molecule).

Sam wrote on 2026-11-26: "make your best judgement on the open questions and begin" (D-0037).

Lead took the default 2026-11-26 under Sam's delegation; Sam may still change it.

## Decision
The shared pieces move to `src/kit/`; every class, keyframe, `data-*` and export name is kept; the kit's CSS sits under a `.kit` root class; design owns the folder, with lewis and mo as reviewers; the motion kit (`src/kit/motion.ts`, `src/kit/shot.ts`, `src/kit/sparks-dom.ts`, `src/kit/greek.ts`), the `motion` tokens, the three tiers (full, lite, still) and the `?fx=` flag follow the design spec's §2.4, §5.1 and §6.4. [TBD: K-MOTION fills the motion kit's part.]

What K1 (W2, branch `design/kit-lift`, 2026-11-26) moved, with no change to what the code does:
- `src/modules/lewis/font.ts`, `face.ts` and `fx.ts` to `src/kit/` as git renames; `face.ts` now imports `faceColor` from `src/theme/balls.ts` (D-0039).
- From `ui.ts` to `src/kit/html.ts`: `esc`, `ICON`, `BUBBLES`, `ball`. From `ui.ts` and `guide.ts` to `src/kit/howto.ts`: `HowTo`, `HAND`, `GESTURE`, `howBox`.
- From `guide.ts`: `Coach` and `coachText` to `src/kit/coach.ts`, with the picture type as a parameter (`Coach<S>`; Lewis's `Coach` is `Coach<CoachShow>`); `TermCard` and `TERM_WORDS` to `src/kit/terms.ts`, generic over the id and picture types (Lewis's `TermCard` adds `about`).
- `ui.ts` and `guide.ts` still export every name they exported before, as re-exports from the kit, so no test changed its imports. The Lewis files that imported the four moved files directly (`LewisModule.tsx`, `scene.ts`) now import them from the kit and the theme.
- The kit may import the two font packages `font.ts` loads (`@fontsource-variable/nunito`, `@fontsource-variable/fredoka`) beside `three` and `expo-asset` (`docs/ownership.json`, `docs/architecture.md`). The plan's import row named only the last two.

What K1 held back:
- `fb()` stays in `ui.ts`: it marks key terms through Lewis's `rich()`, which K2 turns into `createRich`. `src/kit/html.ts` keeps its `fb` stub.
- The base CSS rows (box-sizing, buttons, the ball, the text transitions, the lip, the coach card, the glow and hand, the term card) stay in `styles.css`, `kit.css` stays a stub, and the root has no `kit` class yet. When text leaves a region, `deflate` in `ui.ts` copies it into a shadow root that reads one stylesheet only, the one holding `.mb-step` (`ghostStyles`). Metro writes each imported CSS file as its own stylesheet, so rules moved to `kit.css` would no longer reach the leaving copies (M-0023). Moving them needs `ghostStyles` changed, which is K2's transition engine.

## Consequences
The W0 hooks hold the folder, its rules file and every planned file and export name; what K1 did not move still throws "not built". The MO module can use `registerFonts`, `Face`, `Sparks`, `Ripples`, `glowTexture`, `esc`, `ICON`, `BUBBLES`, `ball`, `howBox`, `HAND`, `GESTURE`, `Coach`, `coachText`, `TermCard` and `TERM_WORDS` from the kit now. It cannot use `fb` or any kit CSS until the CSS move is settled (HANDOFF, 2026-11-26 design entry). The K1 proofs are in `docs/verified.md`. [TBD: K-MOTION adds its consequences.]
