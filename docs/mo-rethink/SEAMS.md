# The seams between the MO redesign packages R2, R3 and R4

D-0052 records this as a provisional lead decision. Not on main yet as code: R2, R3 and R4 build it (`docs/mo-rethink/DIRECTION.md` §6).

The three packages run at the same time and cannot see each other's code until the lead merges them (R2, then R3, then R4). So each builds against this contract. If you find the contract cannot work, stop and report; do not invent another seam.

## Who owns which box
| Thing | Owner | Notes |
|---|---|---|
| Root markup in `ui/mount.ts`: the page sky (`skyHtml({ page: true })`), the floating top bar, the kit tray around the hosts | R2 | `mount.ts` is the lead's file; R2 edits it for this redesign with the lead's leave (this file) |
| Placement of every region box: `top` (floating back pill + tab switch), `ledger` and `checks` (centred over the board, above the rim), `dock` (one centred row under the tray; phone seam row under the rim), `panel` (the Lewis card: `margin: 14px 14px 14px 0`, `var(--r-l)`, the `paper-lip` shadow, width `clamp(370px, 32vw, 452px)`) | R2 | `mo.css` R2 section. R2 never paints inside a region |
| Tab switch content and its presses (Lessons, Waves, Free build, Practice; `w.nav.tab.*`; "Build" at 430 px or narrower; a press runs `actions.setMode`) | R2 | Words exist in `words-nav.ts`; no new words |
| Camera: the view (`atom` / `diagram`), the pivot (M1), the push-in (M5, generalized: scale, origin, tilt), the "identity while input is live" guard, M6 and M8 beat tables in `ui/shots.ts`, `timing.ts` entries, `src/kit/shot.ts`, `src/kit/motion.ts` (Lite sky pause via the wind-down) | R2 | |
| Everything inside the board host: diagram layout fit to the floor, centring, top band, electron size, app-placed electrons solid, faced atoms at the AO column tops, draw-in (M4), the board half of M6 (ride, sticks, hop, the molecule staying in the top band), M2 atom drop and M3 ride for a new molecule, the H7 magnet on the board's top band, `diagram/pairview.ts` | R3 | `diagram/*`; the existing `.mo-tray` / `.mo-stage` elements in `diagram/board.ts` stay (checks read them) but lose the flat tray look: the kit tray around them is the frame now |
| Dock content (bank tile, + electron, − electron, Undo, Clear; G4.1's two count tiles in the dock row) | R3 | `diagram/dock.ts`; R2 only places the dock region |
| Everything painted inside `panel`, `ledger` and `checks`: the Lewis head, rail, title, scroll, pinned foot (one main action), tiles and chips as `.mb-tile` / `.mb-chk` markup | R4 | `ui/panel.ts`, `foundations/*`, `map/*`, `practice/*`, `free/*` |
| Everything inside the screen host (map picture as faced atoms on the floor, ready check, Waves, foundations screens, practice home/picker/quiz board, locked free build, H9 board half: the lesson's molecules drop in a row and hop) | R4 | |

## The camera contract (R2 writes it, R3 and R4 read it; no `plug.ts` change)
- R2 wraps the board host and the screen host in the kit tray: `trayHtml()` from `src/kit/tray.ts`, the hosts inside its floor element, inside `<section class="mo-board" data-region="board">` (that section and its `data-region` stay).
- R2 writes on the root, from the store's state alone:
  - `data-mo-camera="atom"` or `"diagram"`. Atom view: lessons mode with no lesson open (the map), practice home and picker, free build while locked, H9 and H10, and the species-open film of a guided molecule before G1. Diagram view: every other screen, and always while any input is live.
  - `data-mo-pivot="on"` while the pivot plays (M1: `motion.t.pivot` 1250 ms on `ease.move`); removed at its end. In Lite the pivot still plays; in Still it does not play (the end pose is set at once and the attribute never appears).
  - The pivot plays once per molecule when a guided molecule opens (state `species` changes while a lesson is open), from the atom view to the diagram view, and back to the atom view at H9.
- R3 and R4 read `root.dataset.moCamera` and `root.dataset.moPivot` (a `MutationObserver` on the root, or on each store change). R3 starts M3 (atoms ride to the column tops, 80 ms apart, `st.fly`) when `data-mo-pivot` appears for a guided molecule, and M4 (draw-in) from 70% of `motion.t.pivot`. R4 draws atom-view content in the screen host while `data-mo-camera="atom"`.
- `data-mo-view` is not the camera's: the map and practice parts already write it (`map`, `done`, `lesson`, `other`, `practice`) and the map checks and two `mo.css` rules read those values. It keeps those owners and values (amended 2026-12-11 after R2 found the clash).
- Push-in (M5): R2 is its one writer, through the director, for every push-in row (H5.morph, H6.leave, H7, and the M6 beats), applied to `.mo .mo-stage` (the checks read that element's transform). R2 removes the push-in writes in `src/modules/mo/diagram/swap.ts` (only those lines; swap.ts keeps its spotlight); R3 leaves those lines alone. 1.1 on desktop Full, 1.05 on phones Full (Sam: "Turn + small zoom"), never in Lite, identity at rest.
- M6 bond payoff beats (R2 types them in `ui/shots.ts`, the H-BOND variants, from DIRECTION §4 M6): n = 2: A 0, B 400, C 1090, D 1450, end 1950; n = 1: end 1880; n = 3: end 2020 (shift C and D by the stick count: sticks 220 ms each, 70 ms apart, from 800). The camera half (tip 12° toward the atom view, push-in 1.1 on the atoms' box, the rest of the diagram dims to 0.45) is R2's; the board half (the atoms lean `px.leanBond`, ride from their columns to the top band's middle between B and B + 400, sticks grow, both hop at C, sparks, the Bond order chip pops) is R3's, read from the same row through the director as today. H3.forms uses the same staging.
- M8 (H9) beats: R2 types them (DIRECTION §4 M8: A 0 to 320, pivot 320 to 1570, drops from 900, 90 ms apart, C at 1820, D to 2400). R4 draws the drops and hops on the floor.

## The page title
The floating top bar has the back pill and the tab switch only. The `h1.mo-title` stays in the page, visually hidden, for screen readers. `check-mo.mjs` near line 914 pressed `.mo .mo-title` as a place outside the term card; R2 moves that press to an empty point of the top bar (a selector that moved; the old and new target go in the commit body).

## Phone geometry
DIRECTION §3.3: the phone pitch floors and the phone pitch table stay exactly as they are (target 48, floor 36; 44 at 763 px tall or more). R2's floating top bar and tray rim must not take height from the diagram on a phone below what those rows need; R3 must keep every phone pitch row passing. If they cannot both hold, stop and report.
