# src/modules/mo/orbital3d/: the 3D orbital-shape card (team mo, package M-3D)

A level's name opens a card that shows the two atoms' orbitals combining into that level's MO, in 3D the student can
turn (plan `B-guided/board-and-sim.md` §8, `D-platform/platform.md` §7, DS §6.1 rule 10, §6.3 WebGL row).

## Files
- `part.ts`: `shape3dPart` in the `sheet` host. Opens on `view.shape` (M-DIAG's name label calls `setView`), places the
  desktop card or the phone sheet, the poster, warm-up, close (button, Escape, a tap on the dim layer over the board, a
  drag on the grab bar), the dispose timers, and `__mo.shape()`.
- `card.ts`: what the card says under the masks (MO7), when it may not open (G4.1 open), the electrons it shows, and
  the combine's beat tables. Pure.
- `shapes.ts`: each level's lobes as the slides draw them (S18, S19), the marks and dot spots (never on a mark), the
  flat SVG posters (finished MO, or the start pose for predict mode) and the small AO row. Pure.
- `scene.ts`: Three.js. Loaded only by `import('./scene')` in `part.ts`. One renderer, the combine, drift, slow
  turn, drag and zoom, dispose.

## Read first
- `../AGENTS.md` (the module's rules and the W4b table), `src/modules/lewis/scene.ts` (renderer setup and dispose).

## Rules
- 3D0 The 3D switch: `SHOW_3D` in `card.ts` is `false` (PM-2026-11-28-m3d). A name or a coach `node` opens the flat
  poster card; no import of `scene.ts`, no WebGL context, no Play again. `?mo3d=on` turns 3D on for the checks only.
  Flip it only after the W5 stage M-3D-R logs its gate PASS in BUILD-LOG and Sam has seen the card on his phone;
  `tests/mo-shape3d.test.ts` asserts it is off.
- 3D1 One WebGL context for the module: `createOrbitalScene` runs once at warm-up and every level reuses it. The
  census row in `check-mo.mjs 3d` fails on a second context.
- 3D2 The render loop runs only while something moves and stops on the first frame of a close and while the page
  is hidden. Its rAF callback carries `censusTag = 'three'`.
- 3D3 `scene.ts` loads through the dynamic import only and is its own chunk; nothing else here imports `three`.
  `three` itself stays in the web export's common chunk while the Lewis module imports it statically (accepted by
  the lead until after W6; platform ask in HANDOFF).
- 3D4 The card opens on the poster in the tap's frame: the start pose where a combine plays, the finished MO where
  none does. The combine waits for the canvas's fade-in. No WebGL or a lost context: the finished poster, no Play
  again, `combineDone` true. Predict mode: the start pose only, and no `data-level` or `shape().open` (MO7).
- 3D5 Colors from `src/theme/tokens.ts` only (phase colors are provisional, D-0039); the poster's colors are the
  `.mo-lobe-*` classes in `mo.css`. Durations from `timing.ts` (`combine*`, `sheetSlide`, ...) and the tokens.
- 3D6 The combine beats live in `timing.ts`, kept equal to the `H2.combine3d` row of `ui/shots.ts` by
  `tests/mo-shape3d.test.ts`. The card never plays them through the director (the kit refuses a short over 900 ms).

## Check your work
- `pnpm exec vitest run mo-shape3d mo-motion mo-color mo-imports`, then `pnpm verify`.
- Browser: `node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs 3d desktop` and `3d phone` (the 3D rows
  with `?mo3d=on`, then the poster-card rows with the switch off).

## Update when you change this
- A new file: the list above. A new timing: `timing.ts` with its section.
