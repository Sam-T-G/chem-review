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
[TBD: filled by K1 (W2) and K-MOTION (W3).] The plan's draft: the shared pieces move to `src/kit/`; every class, keyframe, `data-*` and export name is kept; the kit's CSS sits under a `.kit` root class; design owns the folder, with lewis and mo as reviewers; the motion kit (`src/kit/motion.ts`, `src/kit/shot.ts`, `src/kit/sparks-dom.ts`, `src/kit/greek.ts`), the `motion` tokens, the three tiers (full, lite, still) and the `?fx=` flag follow the design spec's §2.4, §5.1 and §6.4.

## Consequences
[TBD: filled by K1 and K-MOTION.] The W0 hooks already hold the folder, its rules file and every planned file and export name as stubs that throw "not built".
