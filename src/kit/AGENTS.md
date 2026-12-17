# src/kit/: the shared web kit for modules (team design)

Web-only pieces that more than one module uses: DOM, CSS and Three.js helpers. The native shell never imports
this folder. The names were fixed by the MO hooks of 2026-11-26 (W-031). K1 (2026-11-26) and K2 (2026-11-27)
moved the pieces marked below from the Lewis module, K2 turning the mount's closures into factories that take
the module's elements and callbacks. K-MOTION (2026-11-27) built the exports marked K-MOTION. D-0038 is the record.

## Files
- `font.ts`: `registerFonts`, the two font families. Moved in K1.
- `face.ts`: `Face`, the faces on 3D atoms. Moved in K1.
- `fx.ts`: `Sparks`, `Ripples`, `glowTexture` for a Three.js scene. Moved in K1.
- `html.ts`: `esc`, `ICON`, `BUBBLES`, `ball` (K1) and `fb`, a feedback line with the module's `rich()` passed in (K2).
- `howto.ts`: `HowTo`, `HAND`, `GESTURE`, `howBox`: the how-to lines and the pointing hand. Moved in K1.
- `coach.ts`: `Coach`, `coachText` (K1) and `coachHtml` (K2, rich() and the picture passed in): the wrong-answer card. Learning reviews it.
- `terms.ts`: `TermCard`, `TERM_WORDS` (K1), `makeTermFinder` and `createRich` (K2): one finder and one rich() per module. Learning reviews it.
- `painter.ts`: `createPainter`, the text transitions (D-0019); a leaving copy gets every readable style sheet. K2. fix15: `holdTaps`, `arriving`, `SETTLE_LIMIT_MS`: an arriving piece takes no taps until its entrance ends; the limit counts from the entrance's start (M-0072).
- `cue.ts`: `createCue`, the glow and the hand on the next action; the module's `target` says what to show each frame. K2. No tier runs a rAF loop at rest: it draws on changes only, and with motion on follows per frame only while something moves (`busy()`, a finite transition or animation, a carry, an acted-out drag), stopping on the first frame where nothing moved (M-0032); in Still it never follows (M-0029). `CueFrame.again` names a wait that ends on its own. Reduced motion has no transitions (kit.css), so no transition event wakes the cue there: it watches the root's boxes, the head's style sheets and html/body class and style; a `:hover` or `:focus-visible` rule that moves a box shows at the next wake. Never wait on a transition or animation event without checking `getAnimations()` first.
- `termcard.ts`: `termCardHtml`, `createTermCard`: a term card's markup, where it opens, opening and closing. K2. A close sets `hidden` at once and plays (`is-out` keeps it drawn: deflate beside, the sheet and scrim back down) until the card's animationend; in Still it goes at once. A card with no word has no tip (`data-tip="none"`).
- `celebrate.ts`: `confetti`, `celebrate`, from the effects layer and a point. K2.
- `sky.ts`, `tray.ts`: `skyHtml`, the sky blobs and rising bubbles (K2); `skyHtml({ page: true })` paints the page background too, for a module whose root has none, and `SKY_BUBBLES` (MO rethink R1). `tray.ts` (R1): the board's tray in CSS, a copy of the Lewis 3D tray: `trayHtml`, `setTrayPose`, `trayPose`, `trayTransform`, `viewPose`, `trayPerspective`, `farNearRatio`, `pivotPose`, `TRAY`. Pose 0 is the diagram view (transform `none`), 1 the atom view (scene.ts's tilt, scale 0.9); the module tweens the pose over `motion.t.pivot`.
- `lewis-figure.ts`: `lewisFigure`, `lewisGroup` and the picture helpers: the flat Lewis drawing from plain data. K2.
- `motion.ts`: `createMotion` (the shared ticker tagged `motion`, `tween`, `spring`, `busy`, `fx()`, the frame
  sample and the one switch to lite with its wind-down), `tierAtMount`, `readFx`, `browserEnv`, `throttleFeel`,
  `showHud`, and the spring math (`springStep`, `dampingRatio`, `settleTime`). Built in K-MOTION.
- `shot.ts`: `createShots` (`play`, `press`, `listen`, `stamp`), `SHOT` (the shot grammar's numbers), `shotCap`,
  `beatProblems`, `applyCuts`, `spotlightAt`, `pushInAt`. K-MOTION. MO rethink R2: `pushInPose`, `PushTo`, stage `pushTo` and `tip`.
- `sparks-dom.ts`: `createSparks` (24-element pool), `planSparks`, `sparkCount`, `SPARK`. K-MOTION. `burst` throws
  the count it is given: a shot's `onPayoff` count is already cut, and other callers cut with `sparkCount`.
- `greek.ts`: `GREEK` (σ and π drawn to Fredoka 600), `greekPath`, `greekSvg`, `greekAdvance`, `orbHtml`,
  `orbSpoken`, `FREDOKA_600` (the measured metrics), and `greekGlyph`, `GreekFace`, `FREDOKA_FACE`, `NUNITO`
  (the letter drawn to Nunito's weight for `orbHtml`). K-MOTION, D1 fix. Fredoka-drawn labels stay at 14 px or more.
- `kit.css`: the kit's CSS, every rule under `.kit`: the base CSS moved in K2, then K-MOTION's `.mo-orb` and `.mo-spark`, then R1's Lewis stage (the panel card, head, rail, scroll, title, body, foot, back button, tab and view switches, counter tiles and check chips, with their keyframes), the tray (`.mb-tray3d`) and the sky's page and Still rules. The icons' stroke and size rule is here too, so an ICON draws under `.mo kit` (M-0030). A module loads it before its own sheet and puts
  `kit` on its root beside its own class (`mb kit`). The R1 stage rules sit after every other kit rule, so they keep the order they had in Lewis's sheet.

## Read first
- `docs/architecture.md`, "What may import what".
- `docs/design/look-and-motion.md`: the look and the motion rules these pieces carry.

## Rules
- KIT1 A kit change lands in every module that uses it, so it runs the browser checks of each of those modules at
  both sizes (`docs/platform/verify.md`).
- KIT2 The kit imports nothing from `src/modules/`, `src/chem/` or `src/shell/`. It takes data and callbacks.
  `pnpm check:repo` enforces it. Ball colors come from `src/theme/balls.ts`.
- KIT3 A piece that moves from a module keeps every class name, `data-*` name, keyframe name, font family name
  and exported name, so the module's checks still find them.
- KIT4 A name listed above is a contract the MO module builds against. Renaming or removing one goes through
  the lead.
- KIT5 MO code takes every duration, curve, stagger and distance from `motion` in `src/theme/tokens.ts` (or
  `--t-*`, `--ease-*`, `--st-*`), except its beat table and timing file (mo/ui/shots.ts and mo/timing.ts, W4a).
  Lewis keeps its own numbers until it adopts the tokens. The shot grammar's numbers are `SHOT` in `shot.ts`.
  Text arrival is the painter's (`createPainter`, `mb-inflate` in kit.css at 0.38, 0.42 and 0.32 s): MO code
  hands new text to the painter and never times or animates text arrival itself (lead ruling, W3 director m1).

## Check your work
- `pnpm typecheck && pnpm lint`, then `pnpm verify`.
- A change here runs the Lewis kit proof (`docs/platform/verify.md`, plan `platform.md` §2.4), with the ghost check.

## Update when you change this
- A new file here: the list above, and an owners row in `docs/ownership.json` if its reviewers differ.
- A new import rule: `docs/ownership.json` and `docs/architecture.md`.
