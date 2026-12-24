# src/modules/mo/: the molecular orbital module (team mo)

A student builds the MO diagram of a two-atom molecule or ion one skill at a time (D-0037). Being built (W-030); its
card is not in `OPEN` in `src/modules/registry.ts`, so students cannot reach it from home.

## Files
- `MoModule.tsx`: the top component (`'use dom'`): kit.css, then mo.css, then `ui/mount.ts`.
- `contract.ts`: tabs, lessons, saved ids, haptic kinds, the data-cue names and the list of frozen contracts. No imports.
- `flow.ts`, `timing.ts`: the ladder as data (ladder.md §1 to §3) and each lesson's `ShotRule` list. Pure; imports only the engine. `timing.ts`: every one-off duration with its DESIGN-SPEC section, written on the root as `--mo-*`. Imports nothing.
- `store.ts`, `actions.ts`: `createStore()`, one per mount; `State`, `Answer`, `Ask` and each action, state -> state.
- `words.ts`, `words-found.ts`, `words-steps.ts`, `words-nav.ts`, `words-extras.ts` (M-EXTRAS): `text()`, `html()`, `markup()`, `plural()`, `OWN_WORDS`, `HELD`; the reviewed draft row for row.
- `coach.ts`, `cue.ts`, `terms.ts`: coach cards (wrong-ideas.md §1.3, §1.4); the next action's cue (M-GUIDED); the 38 terms, the finder, the hold table, each card picked against the screen (`cardFor`, `plainTerms`, `makeRich(state)`), the card pictures and `termsPart` (M-TERMS).
- `plug.ts`: the plug-in API: `definePart`, `Part`, `PartCtx`, hosts, regions and the handle's report shapes.
- `ui/parts.ts`, `ui/mount.ts`, `ui/director.ts`, `ui/shots.ts`: the parts in order; the mount (sky, top bar, tray) and `window.__mo`; the shot player and the camera (`data-mo-camera`, `data-mo-pivot`, SEAMS.md); the shot rows (beats, section, `lite`, `feel`) and `shotVersion()`, the one place for beat times.
- `ui/panel.ts`, `diagram/part.ts`, `foundations/part.ts`, `orbital3d/part.ts`, `map/part.ts`, `free/part.ts`, `free/model.ts`: the parts of M-GUIDED, M-DIAG, M-FOUND, M-3D (`orbital3d/AGENTS.md`), M-MAP (W5: the map, H9, H10), M-FREE (W5: the Free build tab; `free/model.ts` its pure half: what opens when, the charge stepper, the live reading, lines, chips, pair view).
- `map/model.ts`, `map/probes.ts`, `map/picture.ts`, `map/status.ts`: M-MAP's pure half: map rows, gate events and picks, done table, lineup; probes P1 to P4; each lesson's picture as HTML and the objects a student sees in it (`mapScene`); the read-only probe status (terms.ts reads it).
- `practice/pool.ts`, `practice/items.ts`, `practice/cards.ts`, `practice/words.ts`, `practice/sheet.ts`, `practice/series.ts`, `practice/deck.ts`, `practice/status.ts`, `practice/part.ts`, `practice/quiz.ts`, `practice/right.ts`, `practice/picture.ts`: practice (M-PRACTICE, W5; `practice/AGENTS.md`): the rules (pure) and the part.
- `art/map.ts`, `art/map/L0-desk.webp`, `art/map/L0-phone.webp`, `art/map/L1-desk.webp`, `art/map/L1-phone.webp`, `art/map/L2-desk.webp`, `art/map/L2-phone.webp`, `art/map/L3-desk.webp`, `art/map/L3-phone.webp`, `art/map/L4-desk.webp`, `art/map/L4-phone.webp`, `art/map/L5-desk.webp`, `art/map/L5-phone.webp`, `art/map/L6-desk.webp`, `art/map/L6-phone.webp`, `art/map/L7-desk.webp`, `art/map/L7-phone.webp`, `art/map/L8-desk.webp`, `art/map/L8-phone.webp`, `art/map/L9-desk.webp`, `art/map/L9-phone.webp`, `art/map/L10-desk.webp`, `art/map/L10-phone.webp`, `art/map/L11-desk.webp`, `art/map/L11-phone.webp`, `art/map/L12-desk.webp`, `art/map/L12-phone.webp`, `art/map/L13-desk.webp`, `art/map/L13-phone.webp`, `art/map/L14-desk.webp`, `art/map/L14-phone.webp`, `art/map/L14-empty-desk.webp`, `art/map/L14-empty-phone.webp`, `art/map/scenes.json`, `art/pieces/board.webp`, `art/pieces/level-mo.webp`, `art/pieces/level-ao.webp`, `art/pieces/up.webp`, `art/pieces/down.webp`, `art/pieces/up-ao.webp`, `art/pieces/down-ao.webp`, `art/pieces/atom-H.webp`, `art/pieces/atom-He.webp`, `art/pieces/atom-Li.webp`, `art/pieces/atom-Be.webp`, `art/pieces/atom-B.webp`, `art/pieces/atom-C.webp`, `art/pieces/atom-N.webp`, `art/pieces/atom-O.webp`, `art/pieces/atom-F.webp`, `art/pieces/atom-Ne.webp`, `art/pieces/pieces.json`: the rendered art (D-0055): the map pictures at both sizes and the list of what each shows, the lesson board pieces and their anchors. Written by `scripts/art/mo/`, never by hand. Team design. `art/map.ts` (mo) loads the map pictures (`mapArt`) and their lists (`SCENES`); any part may import from `art/`, which imports nothing from the module.
- `mo.css`, `art/pieces.ts`: the root grid, the regions and the hosts, every rule under `.mo`; `art/pieces.ts` loads the lesson board's rendered pieces (board frame, atoms, arrows) and sets `mo-art` on the root once they are decoded, or `mo-artless` after `artCap` (D-0055). Only `ui/mount.ts` imports it.
- `diagram/layout.ts`, `diagram/svg.ts`, `diagram/model.ts`, `diagram/board.ts`, `diagram/layer.ts`, `diagram/dock.ts`, `diagram/glyphs.ts`, `diagram/swap.ts`, `diagram/mini.ts`, `diagram/pairview.ts`, `diagram/molecule.ts`: M-DIAG's board: layout and still SVG (pure), what shows when (model), input and films, dock, H5, G2 picks, pair view, the molecule on the top band and the camera films (R3).

## Frozen at W4a (a change goes through the lead; contract.ts lists each with its file)
`State`, `Answer`, `Ask` and the action names; `plug.ts` whole; regions `top ledger checks dock panel` (the dock
moves to the panel seam on a phone, name kept) and hosts `board screen sheet` (`data-region`, `data-host`);
`MoHandle`; `ShotRow` with `feel`; `ShotRule` and `ShotContext`; the data-cue grammar; words.ts and terms.ts names.

| W4b package | Part file and host | Readers it answers | State fields it writes | data-cue names it puts on elements | Shared files it appends to |
|---|---|---|---|---|---|
| M-DIAG | `diagram/part.ts`, `board`; the dock code lives in `diagram/` (not `ui/dock.ts`) and paints `ctx.regions.dock` | `diagram()` (levels, label boxes, copies) | `board` (placed, owner, selected, bank, marks), `history`, `view.highlight` | `slot:`, `level:`, `bank`, `box:`, `strip:`, groups `slots`, `levels`, `boxes` | `actions.ts` bodies (board moves, undo, clear, fillForMe), `mo.css`, `check-mo.mjs`, `mo-flow.test.ts` |
| M-GUIDED | `ui/panel.ts`, none (paints `panel`, `checks`, `ledger`) | `cue()`, `cueFrame()`, `checks()` | `step`, `move`, `answers`, `draft`, `predictions`, `masked`, `ladder`, `queue`, `lastWrong`, `hints`, `refresher`, `entry`, `species`, `member` | `next`, `check`, `ask`, `stepper:`, `choice:`, `chip:`, `sup:`, `well`, `backspace`, `card:`, groups `choices`, `cards` | `actions.ts` bodies (answer, hints, next, queue, sort, marks), `check-mo.mjs`, `mo-flow.test.ts` |
| M-FOUND | `foundations/part.ts`, `screen` | `cue()`, `cueFrame()` on its screens | `screen`, `atom`, `answers` (item and screen asks), `predictions` | `tray`, `flip`, `label:`, `axis:`, `p:`, `atombox:`, `wave:b`, `atom:right`, `see-3d`, groups `labels`, `axes`, `ps`, `atomboxes` | `actions.ts` bodies (openScreen, atom boxes), `check-mo.mjs`, `mo-flow.test.ts` |
| M-3D | `orbital3d/part.ts`, `sheet` | `shape()` | `view.shape` | `name:` | `mo.css`, `check-mo.mjs` |
| M-TERMS | `terms.ts`, none | `showTerm()`, `termPicture()` | `view.term` | none (words carry `data-term`) | `check-mo.mjs` |

## Rules
- MO1 Every sentence a student reads sits in `words.ts` (and `practice/words.ts`), scanned by `tests/mo-words.test.ts`.
- MO2 Chemistry is decided in `src/chem/mo.ts` and `mo-assess.ts`; the module decides when a move is allowed and what
  to say, and names the idea the engine returns. (MD4)
- MO3 No storage of its own (`mo-flow`): saved ids and the place come in props. MO4 CSS under `.mo`, names `mo-*`, never `mb`.
- MO5 The `data-*` names and `window.__mo` are a contract with the browser checks. Keep them. [D-0013]
- MO6 A key-term card never works the species on screen. Its example is another molecule. [D-0028]
- MO7 While a prediction is open, answer readouts are left out of the DOM, and no idle motion gives the answer away.
- MO8 Durations, curves and colors come from the tokens, `timing.ts` or `ui/shots.ts` (`mo-motion`, `mo-color`). [D-0038]
- MO9 D-0017, D-0026 and D-0028 are provisional (D-0038). A change to any goes to Sam first (R8).
- MO10 A shot place's expected version is typed by hand in `tests/mo-shot-places.json`, never computed from code.
- MO11 A W4b package fills its own part file and never edits `ui/mount.ts`, `ui/parts.ts` or `plug.ts`; review and the
  owners in `docs/ownership.json` keep this (`mo-imports` checks imports, not edits). In the shared files of the table
  each package appends its own section, marked with its name, and leaves the others' sections as they are.

## Read first
- `docs/learning/mo-steps.md`, `docs/learning/wrong-answers.md`, `docs/design/look-and-motion.md`, `src/kit/AGENTS.md`.

## Check your work
- `pnpm exec vitest run mo-diagram mo-flow mo-motion mo-color mo-words mo-plug mo-imports`, `pnpm verify`; browser:
  `node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs desktop|phone|guided|motion`.

## Update when you change this
- A new file: the list above, and an owners row in `docs/ownership.json` when its reviewers differ.
- A frozen contract or what a route passes: `contract.ts` and `docs/architecture.md`, with the lead.
- The steps or the words: `docs/learning/mo-steps.md`, with learning as reviewer.
