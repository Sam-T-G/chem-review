// What the shell may import from the MO module besides its top component: the names of its tabs, the
// lessons and their titles, the saved list and the prefixes of its saved ids, and the kinds of haptic it
// asks for. Plain values and types with no imports, so a route that reads them does not pull the module
// into the native bundle.
// W0 hooks (2026-11-26): frozen. A change goes through the lead.

/** The tab the module opens in. Each has a route in src/app/mo/. */
export type Mode = 'lessons' | 'waves' | 'build' | 'practice'

/** The lessons in teaching order, with the titles from the plan's MO-PLAN.md §3 headings (L14 from
 *  A-ladder/ladder.md MO-L14). A lesson known is saved as its id. */
export const MO_LESSONS: readonly { readonly id: `L${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14}`; readonly title: string }[] = [
  { id: 'L0', title: 'Ready check' },
  { id: 'L1', title: 'In phase or out of phase' },
  { id: 'L2', title: 'The 1s diagram' },
  { id: 'L3', title: 'Fill the levels' },
  { id: 'L4', title: 'Bond order' },
  { id: 'L5', title: 'Unpaired electrons' },
  { id: 'L6', title: 'Two ways p orbitals combine' },
  { id: 'L7', title: 'Li2 and Be2' },
  { id: 'L8', title: 'Two orbitals at the same height' },
  { id: 'L9', title: 'Which diagram?' },
  { id: 'L10', title: 'Oxygen: Lewis structure and MO diagram' },
  { id: 'L11', title: 'Write the MO configuration' },
  { id: 'L12', title: 'Add or take away an electron' },
  { id: 'L13', title: 'Compare a series' },
  { id: 'L14', title: 'Every step on your own' },
]

/** The one saved list, stored by the shell at chem-review:progress:mo. Ids inside it carry no "mo:" prefix. */
export const SAVED_LIST = 'mo'
/** The one saved place, stored by the shell at chem-review:place:mo. */
export const PLACE_ID = 'mo'

/** The prefixes of saved ids, up to and including the one ":" that ends them. A lesson known is "L<n>" or
 *  "X<n>", and a species finished inside a lesson is "L<n>:<moKey>". */
export const SAVED_PREFIX = {
  /** An exercise sheet finished with every asked part right on the first try. */
  exercise: 'x:',
  /** An exercise sheet finished with a missed part. */
  exerciseMissed: 'xm:',
  /** A series sheet finished. */
  series: 'xs:',
  /** A quiz row known. */
  quiz: 'q:',
} as const

/** The haptics the module asks for. Every kind is one the shell plays (src/shell/feel.ts). */
export type Feel = 'land' | 'bond' | 'refuse' | 'done' | 'tick'

// ---------------------------------------------------------------------------------------------
// The data-cue names (frozen at W4a, fix round 1, review w4a B6). One place is the next action at any moment
// (D-0026); the element that is that place carries `data-cue="<name>"`, and `__mo.cue()` returns the name. A name
// is a word, or a prefix and an id. The ids are the engine's (src/chem/mo.ts) where one exists. Sources: the cue
// tables of foundations.md §6, board-and-sim.md §6, steps-g1-g3.md §1.4, §4.3, §5.3 and steps-g4-g7.md (each step's
// "Glow" line).

/** Single places. `next`: the foot button that leads on (a worked move's Next, "Next: bond order"). `check`: the
 *  panel's Check button ("Check my counts", "Check my boxes"). `bank`: the G3 electron bank (its first ball).
 *  `tray`: a foundations tray (L0 electrons, F1-6 and F2-L labels; its first piece). `flip`: "Flip the sign"
 *  (F1-5, F1-P1, F1-P2). `picker`: free build's element picker. `well`: G6's configuration well. `backspace`: G6's
 *  backspace key. `see-3d`: "See it in 3D" after an F1-P reveal (glow only, never the main target). `ask`: the
 *  panel's open question (G4.3, G4.4, G5.2 point at it from the panel's left edge). */
// 'undo': the dock's Undo after a wrong G3c move (DEMO-FIX review B1, lead 2026-11-29)
export const CUE_WORDS = ['next', 'check', 'bank', 'tray', 'flip', 'picker', 'well', 'backspace', 'see-3d', 'ask', 'undo'] as const

/** Prefixes, each with the id it takes:
 *  - `slot:<OrbitalKey>` an orbital line and its hit box (G3, G5.1, G3c; a hint's named orbital);
 *  - `level:<LevelId>` a level (G4.1's unsorted levels, G6's level taps, F2-1's placed lines);
 *  - `name:<LevelId>` a level's name button that opens its 3D card (board-and-sim.md §8.1);
 *  - `box:bonding` | `box:antibonding` G4.1's and G4.2's count boxes;
 *  - `stepper:<id>` a counter: an atom symbol for G1a ('O'), 'total' (G1b), 'bonding' and 'antibonding' (G4.2),
 *    'bond-order' (G4.3), 'unpaired' (G5 faded), a LevelId (G5 faded per level), 'lewis' (PR-O2-LEWIS), 'count'
 *    (F0-2, F0-4, F2-3, F2-L, the count items);
 *  - `choice:<value>` one choice: G2's MoOrder ('1s', 'mixed', 'unmixed'), 'yes' and 'no' (G4.4, predictions),
 *    'paramagnetic' and 'diamagnetic', 'up', 'down', 'same' (G3c), 'agree' and 'disagree', a foundations screen's
 *    choice by its value, a G7.2 pick by its moKey;
 *  - `chip:<n>` G6's nth term chip (0 first) and `sup:<n>` its superscript button;
 *  - `card:<moKey>` a G7 rail card;
 *  - `label:<id>` one label in a tray (a LevelId for F2-1, F2-L, F1-6 part 3);
 *  - `axis:<AxisSpot>` an F1-5 or F1-I axis target ('left-nucleus', 'halfway', 'right-nucleus', 'past-right');
 *  - `p:x` | `p:y` | `p:z` an F0-3 picture or an F0-3i p orbital;
 *  - `atombox:<AtomBox>` an L0 box ('1s', '2s', '2p-x', '2p-y', '2p-z');
 *  - `wave:b` F1-2's wave B; `atom:right` F1-3's right hydrogen atom;
 *  - `strip:<key>` a check strip chip (the failing chip after a wrong G3 fill). */
export const CUE_PREFIXES = ['slot', 'level', 'name', 'box', 'stepper', 'choice', 'chip', 'sup', 'card', 'label', 'axis', 'p', 'atombox', 'wave', 'atom', 'strip'] as const

/** A group: every element whose name starts with the prefix glows as one (G2's three pictures, G4.1's unsorted
 *  levels, G5.1's filled orbitals, F2-2's four orbitals, F0-3i's three p orbitals, F1-5's four axis targets).
 *  `__mo.cue()` returns the group's word when the cue is a group. */
export const CUE_GROUPS = { choices: 'choice', levels: 'level', slots: 'slot', axes: 'axis', ps: 'p', atomboxes: 'atombox', labels: 'label', cards: 'card', boxes: 'box' } as const

export type CueName =
  | (typeof CUE_WORDS)[number]
  | keyof typeof CUE_GROUPS
  | `${(typeof CUE_PREFIXES)[number]}:${string}`

// ---------------------------------------------------------------------------------------------
// Contracts frozen at the end of W4a (2026-11-27; plan platform.md §13 W4a). A change to any of them goes
// through the lead, like this file. Each lives in its own file; this list names the file and the export.
//  - The State shape, with the ladder fields of platform.md §6.3: `State` in actions.ts.
//  - The action names and signatures: `ActionName` and the exported functions in actions.ts.
//  - The regions: `Region` in plug.ts ('top' | 'ledger' | 'checks' | 'dock' | 'panel'), each element carrying
//    the same `data-region` name; the board section is `data-region="board"`. The dock moves to the panel's seam
//    row on a phone from G3 on (DS §6.1 rule 1) with its name kept.
//  - The handle: `MoHandle` in ui/mount.ts; its readers ask the parts. `shot()` returns the kit's `ShotStamp` (name, version, cuts, beat,
//    startedAt, beats, done, skipped, endedAt); `motion.busy` is a boolean property; `fx()` returns
//    { tier, provisional, hud }; `diagram()` returns `DiagramReport`; `safeArea()` the probe's four insets; `parts()` the part ids.
//  - The shot names and the row shape: `SHOT_ROWS` and `ShotRow` in ui/shots.ts; `shotVersion(ask, place, tier)`
//    with `ShotAsk`, `ShotPlace` and `ShotResult` (Still has no cuts field).
//  - The ShotRule shape and its context names: `ShotRule` and `ShotContext` in flow.ts, `last-miss` included
//    (PM-2026-11-27-shots S-5); a rule that names a step carries contexts.
//  - The word function signatures: `text`, `html`, `markup`, `plural`, `slotsOf`, `lessonTitle`, `stub` in words.ts.
//  - The data-cue names: `CUE_WORDS`, `CUE_PREFIXES`, `CUE_GROUPS` and `CueName` above (fix round 1, review w4a B6).
//  - The plug-in API: plug.ts (`definePart`, `Part`, `PartCtx`, `HostName` 'board' | 'screen' | 'sheet', `PartId`,
//    `DiagramReport` with label boxes and overlay copies, `ShapeReport`, `CheckReport`, `PartCtx.announce`, the one
//    polite live region, added by M-3D-R for D13 with the lead's leave), the five part files and
//    their export names (diagram/part.ts `diagramPart`, foundations/part.ts `foundPart`, orbital3d/part.ts
//    `shape3dPart`, ui/panel.ts `guidedPart`, terms.ts `termsPart`) and ui/parts.ts's order (fix round 1, B1).
//  - `ShotRow.feel` and `ShotFeel` (ui/shots.ts; fix round 1, M1); the terms.ts export names (M2).
