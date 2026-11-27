# src/kit/: the shared web kit for modules (team design)

Web-only pieces that more than one module uses: DOM, CSS and Three.js helpers. The native shell never imports
this folder. Every file here is a stub from the MO hooks of 2026-11-26 (W-031): the names are fixed, and each
function throws "not built" until K1, K2 or K-MOTION moves or writes it. D-0038 is the record.

## Files
- `font.ts`: `registerFonts`, the two font families. K1.
- `face.ts`: `Face`, the faces on 3D atoms. K1.
- `fx.ts`: `Sparks`, `Ripples`, `glowTexture` for a Three.js scene. K1.
- `html.ts`: `esc`, `ICON`, `BUBBLES`, `fb`, `ball`. K1.
- `howto.ts`: `HowTo`, `HAND`, `GESTURE`, `howBox`: the how-to lines and the pointing hand. K1.
- `coach.ts`: `Coach`, `coachText` (K1) and `coachHtml` (K2): the wrong-answer card. Learning reviews it.
- `terms.ts`: `TermCard`, `TERM_WORDS` (K1), `makeTermFinder`, `createRich` (K2). Learning reviews it.
- `painter.ts`: `createPainter`, the text transitions (D-0019). K2.
- `cue.ts`: `createCue`, the glow and the hand on the next action. K2.
- `termcard.ts`: `createTermCard`, where a term card opens. K2.
- `celebrate.ts`: `confetti`, `celebrate`. K2.
- `sky.ts`: the sky blobs and rising bubbles. K2 names its function.
- `lewis-figure.ts`: `lewisFigure`, `lewisGroup`, the flat Lewis drawing from plain data. K2.
- `motion.ts`: springs, the shared ticker, the motion tiers, `throttleFeel`. K-MOTION.
- `shot.ts`: one staged moment in four beats. K-MOTION names its exports.
- `sparks-dom.ts`: a pool of spark elements for bond payoffs. K-MOTION names its exports.
- `greek.ts`: σ and π as glyph paths. K-MOTION names its exports.
- `kit.css`: the kit's CSS, every rule under `.kit`. K1.

## Read first
- `docs/architecture.md`, "What may import what".
- `docs/design/look-and-motion.md`: the look and the motion rules these pieces carry.

## Rules
- KIT1 A kit change lands in every module that uses it, so it runs the browser checks of each of those modules at
  both sizes (`docs/platform/verify.md`).
- KIT2 The kit imports nothing from `src/modules/`, `src/chem/` or `src/shell/`. It takes data and callbacks.
  `pnpm check:repo` enforces it.
- KIT3 A piece that moves from a module keeps every class name, `data-*` name, keyframe name, font family name
  and exported name, so the module's checks still find them.
- KIT4 A name listed above is a contract the MO module builds against. Renaming or removing one goes through
  the lead.

## Check your work
- `pnpm typecheck && pnpm lint`, then `pnpm verify`.
- K1's move check is `git diff -B -M main --stat`: `font.ts`, `face.ts` and `fx.ts` are W0 stubs, so plain `-M` shows a modify and a delete.

## Update when you change this
- A new file here: the list above, and an owners row in `docs/ownership.json` if its reviewers differ.
- A new import rule: `docs/ownership.json` and `docs/architecture.md`.
