# D-0053: The MO board's atoms, orbital boxes and electron arrows get depth that matches the Lewis board

- Status: superseded
- Date: 2026-12-19
- Decided by: Sam. The split into kit, map and lesson packages and the contract between them are the lead's (cloud session).
- Teams: design, mo, lewis
- Superseded by: D-0054

## Context
Sam, 2026-12-19, about the lesson map at https://sam-t-g.github.io/chem-review/mo/:

> On the page listed above, the 2D laid out image of the carbon and the charges look really cheap, can we add dimensionality?

Three mockups were made on the live site (scratch `depth/a`, `depth/b`, `depth/c`, sheet `depth/depth-options.png`): (1) match the Lewis board: the ball lit like the Lewis WebGL atoms, boxes as raised tiles on a thin lip, arrow heads with a butter lip; (2) chunky toy pieces: thick blocks and arrows as all-butter extruded pieces; (3) carved into the tray: boxes as slots sunk into the floor. Sam's answers, in the question picker:

> 1. Match Lewis (Recommended)

> Map and lesson screens (Recommended)

> Yes, fix the overlap (Recommended)

(2) was turned down with it: it changes the arrow glyph (a butter shaft) and on a phone its lip reads as a doubled outline. (3) was turned down with it: on a phone the empty box is fainter than today, so boxes are harder to count.

## Decision
- Every CSS atom ball (`.kit .mb-ball`, in MO and in Lewis's panel) is drawn as a lit sphere like the Lewis WebGL atoms: a soft highlight to the upper left, a shade toward the lower right, a pale rim light on the lower edge, the 2 px ink outline kept. A ball that stands on a board floor has a soft contact shadow under it.
- Orbital boxes, cards and chips on the MO lesson map and in MO lessons are raised tiles: a face that is lighter at the top, a thin `--paper-lip` lip under it with the ink outline, and a soft floor shadow. Electron arrows keep their shape and ink shaft; their heads get a butter gradient and a `--butter-lip` lip.
- Light comes from the upper left everywhere. No new hex colors: shades are `color-mix()` of existing tokens.
- On a phone, the map's atom ball sits beside the orbital boxes, not over them.

## Consequences
- Lead's contract for the three packages, decided by the lead:
  - kit (design): the ball rule in `src/kit/kit.css`, two derived tokens on `.kit` (`--depth-shade`: `--tray-shade` mixed 45% with `--ink`; `--depth-face-lo`: `--paper` mixed 62% with `--paper-lip`), a `.kit .mb-floor-shadow` class, and `depthDefs(prefix)` in a new `src/kit/depth.ts` that returns SVG `<defs>` with `${prefix}-face` (tile face gradient) and `${prefix}-butter` (arrow head gradient), colors as `var()` so they resolve under the module root.
  - map (mo): `src/modules/mo/map/picture.ts` and the M-MAP block of `mo.css`, using the kit pieces, plus the phone ball placement.
  - lessons (mo): the diagram glyphs (`src/modules/mo/diagram/`) and the foundations screens' boxes, arrows and atoms, using the kit pieces, in their own marked section of `mo.css`.
- Geometry does not move: hit boxes, `__mo.diagram()` boxes and every check that reads a piece's position read the same numbers. Lips and shadows are drawn outside the pieces' boxes or as non-interactive layers.
- Still and Lite: nothing new animates. Filters are kept off layers that animate where a static shadow layer can carry them.
- Mockup reference for the values: scratch `depth/a/style.css` and `depth/a/defs.svg`.
