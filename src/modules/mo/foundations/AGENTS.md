# src/modules/mo/foundations/: the foundations screens (M-FOUND, team mo)

L0 to L2 and L6 as screens in the `screen` host, the Waves tab, F2-5's prediction before L3's faded fill, F2-6 before
L4's worked H2, and the H1 to H4 shots (plan A-ladder/foundations.md §4, ladder.md L0 to L3, L6; MO-PLAN I-19).

## Files
- `AGENTS.md`, `CLAUDE.md`: this file, and the pointer to it.
- `part.ts`: `foundPart`: opens the entry's screen, commits answers (`actions.foundAnswer`), times reveal lines and
  cards, Next (`actions.foundNext`), the cue and the hand, L3's pair view and H3.
- `env.ts`: what the stages share (`Env`, `Ui`, `Stage`, `CueSpec`).
- `l0.ts`: atom boxes and tray (F0-0, F0-1, F0-1i, F0-2), one atom (F0-4), the pictures (F0-3) and the p orbitals (F0-3i).
- `waves.ts`: wave rows, orbital view, flip, node targets, F1-6's sort, F1-I, the Waves tab, the p pairs, H4's screen.
- `items.ts`: DEMO-ITEMS: L7's hold item (Be2+ beside Be2, a pick under each) and L10's compare items (Lewis structure
  beside the MO diagram), screens inside M-GUIDED's ladder; its Next ends the entry through the guided `next`.
- `extras.ts`, `extras-panel.ts`, `rich.ts`: M-EXTRAS: the extra lessons' screens (X1-cn, X1-pick, X2-ozone) inside
  M-GUIDED's ladder, their own panel and coach cards, and the key-term finder ui/panel.ts hands over at mount.
- `dia.ts`: the 1s diagram screens (F2-1, F2-2, F2-3, F2-L, F2-I, F2-5, F2-6) over M-DIAG's `layout()` and `diagramSvg()`.
- `h4.ts`: H4's timetable as a frame function.
- `shot.ts`: `foundPick` (shotVersion for these places) and `runFilm` (a film on the director's clock).
- `panel.ts`: the panel HTML per screen and part.
- `coach.ts`: which card a wrong answer shows, by try.
- `cards.ts`: the cards as word ids (coach-draft Part 1 and the words-draft card rows).
- `look.ts`: still SVG pictures (spheres, lobes, discs, waves, profiles).
- `picture.ts`: the coach card pictures (fill order, count picture, shells).
- `right.ts`: M-RIGHT: a right answer's moment (pop, mint flash, sparks, success haptic, the why-line's read pause) for
  these screens and the guided panel (ui/ may import foundations/, not the other way).

## Read first
- `../AGENTS.md` (the module), `../diagram/part.ts` (what the board offers), `../../../kit/AGENTS.md`.

## Rules
- FD1 The step rules live in actions.ts's M-FOUND section (`screensOf`, `partsOf`, `FOUND_JUDGES`, `foundAnswer`,
  `foundNext`, the item ladder); this folder draws and times them. Words only through `ctx.words` (MO1).
- FD2 While a prediction is open (`state.masked`), the sum, the density, labels and reveal lines are not in the DOM, and
  `.is-frozen` stops the idle bob (MO7). Every film moves transform or opacity only, on the director's clock.
- FD3 foundations/ may not import ui/: `foundPick` copies shotVersion for these places, and `tests/mo-flow.test.ts` holds the two
  equal. A new place needs a row there.
- FD4 Every card a screen can show is swept against its open answer (`tests/mo-words.test.ts`, M-FOUND section).
- FD5 Hand demos never end on a right target; the order comes from each stage's `cue()` (DS §4.12).
- FD6 A desktop's stage is drawn `--mo-fk` times larger (`part.ts` `DESK`), so a pointer's distance or a measured box divides by
  `env.scale()` before it goes into the stage's own px. A phone opens a screen with its question whole and its title whole or out of view (`openAt`).

## Check your work
- `pnpm exec vitest run mo-flow mo-words mo-imports mo-motion mo-color`; browser:
  `node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs found|found-motion [sizes] [tiers]`.

## Update when you change this
- A screen or a part: actions.ts `partsOf`, `panel.ts`, the sweep cases, `docs/learning/mo-steps.md`.
