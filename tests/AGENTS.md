# tests/: unit tests (team platform, with each test file owned by the team it tests)

Vitest, in plain Node. The suite covers the engine, the Lewis module's guide and store, and the repo's own structure
checks. None of it touches React, React Native or Three.js.

## Files
- `assess.test.ts`, `layout.test.ts`, `problems.test.ts`, `solve.test.ts`, `structure.test.ts`, `vsepr.test.ts`: the engine. Team chem.
- `exercises.test.ts`: the exercise pool and its sets, every exercise's answers worked by hand, the electron geometry on every problem, molecules of two atoms, and a middle atom the electron count leaves short. Team chem.
- `polarity.test.ts`: bond and molecular polarity, sigma and pi bonds, hybridization, with the course slides' worked examples as the expected answers. Team chem.
- `mo-engine.test.ts`: the MO engine: atoms, parsing, the diagrams, every row of the hand key, notation, moves, the hint properties, ranking. Team chem.
- `mo-assess.test.ts`: the MO checks: every wrong-idea fixture, what each idea predicts against the learning team's tables, and where each fires. Team chem, reviewed by learning.
- `mo-pool.ts`: shared by the MO test files: the 46 species worked by hand, each with its source, and the ranking series; its M-PRACTICE section holds practice's hand keys (tiers, sets, part 7 moves, series answers, charge items). The one key the MO module's tables point at.
- `mo-diagram.test.ts`: the MO diagram's layout and still SVG: the phone pitch rule at every checked screen size, columns, rows in the engine's order, the π pair, labels that never overlap, zones, the order box, the G2 pictures, and what the SVG may hold. Team mo, reviewed by design.
- `mo-flow.test.ts`, `mo-play.ts`, `mo-play.test.ts`, `mo-play-dead-ends.test.ts`: the MO flow: `shotVersion` against every place in `mo-shot-places.json` in all three tiers, a beat table for every version it can return, the ladder tables in `flow.ts`, the store and the first actions, no storage in the module, and M-MAP's map logic (rows, gate picks against `shotVersion`, done table, lineup, probes, pictures against their lesson's first answer). Team mo. The last three are the MO playthrough at the model level (P-PLAY). `mo-play.ts` is the student: the store, the panels as drawn at rest, the board's moves and the parts' glue (screenDue, judgeBoard, the map's visit, gate, test-out and probe run), with the engine and the module's judges as the answer key. `mo-play.test.ts` plays L0 to L14 from the map, every test-out, the placement probes, one wrong-then-recover per step kind in every lesson and a second press of each advance, and fails on a dead end (no move changes anything and no message; or the cue names a place no move works at), a gate that never closes or takes longer than a round, and a Next that changes nothing on screen. `RECOVERY` has a row per step kind; its `OPEN` lists findings routed to their owners. `mo-play-dead-ends.test.ts`: the build's eight dead ends by name, each red on the code before its fix. Team mo.
- `mo-shot-places.json`, `mo-shot-places-notes.md`: the expected shot per place (128 entries) and the source of each, typed by hand from the ladder's Shots rows and DESIGN-SPEC §5 by another author than `flow.ts` (PM-2026-11-27-shots). Copied unchanged from the plan; never regenerate them from code. `check-mo.mjs` reads the JSON too.
- `mo-motion.test.ts`, `mo-color.test.ts`: the `mo-motion` and `mo-color` scans over `src/modules/mo/`: curves from the tokens, no raw duration outside `timing.ts` and `ui/shots.ts`, no keyframe on a never-animated property, the shot rows' beats and caps; no hex color, and butter, mint and phase tokens only where DESIGN-SPEC §2.1 allows. Each scanner is tested on planted strings. Team mo, reviewed by design.
- `mo-words.test.ts`, `mo-plug.test.ts`, `mo-imports.test.ts`, `mo-termcards.test.ts`, `mo-shape3d.test.ts`, `mo-items.test.ts`, `mo-exercise.test.ts`, `mo-deck.test.ts`: `mo-items` is practice's pool, holds by known lesson, items and the wrong idea each wrong answer names (reviewed by learning and chem); `mo-exercise` the sheet's and series sheet's parts, waits, tries, saved ids, queue and give-away sweep; `mo-deck` the quiz's kinds, schedule and spaced return (M-PRACTICE). the MO words (signatures, every row through `voiceProblems()` and the copy review's list, the sub and sup notation; reviewed by learning), the plug-in API (the five parts, the data-cue grammar, the terms.ts names, shot haptics and leaving mid-shot on a fake clock) and the module's import direction. Team mo. `mo-termcards`: the key-term cards: the matcher's rules, every body sentence of `words.ts` on every screen it stands on, the hold table (B4, B5), and every card on every screen read against what it asks, values from `mo-pool.ts` (reviewed by learning and chem). `mo-shape3d`: the 3D shape card's pure half (lobes, poster, words under the masks, the combine beats equal to the `H2.combine3d` row; reviewed by design).
- `guide.test.ts`: the guide's step rules and wording, including the scan of every sentence. Team lewis, reviewed by learning.
- `store.test.ts`: the step flow in the Lewis module's store. Team lewis.
- `parts-store.test.ts`: where the store meets the shapes quiz and the exercises: which saved ids are kept, which exercise opens first, and Undo after Clear on a finished exercise. Team lewis.
- `board.test.ts`: the words and the state behind the switch between the two geometries on the lifted model. Team lewis. What the switch draws is checked by `scripts/check-board.mjs`.
- `terms.test.ts`: the key terms: which words are highlighted, what each card says, and that a card's example is never the molecule on screen. Team lewis, reviewed by learning and chem.
- `exercise.test.ts`: the exercises: each part's answer worked by hand, the checks, the locks, the reset on a board change, the next-molecule rule and what is saved. Team lewis.
- `exercise-words.test.ts`: every sentence the exercises can show, scanned, and that no card gives an answer away early. Team lewis, reviewed by learning.
- `exercise-terms.test.ts`: which key terms open a card on an exercise. Team lewis, reviewed by learning.
- `exercise-pool.ts`: shared by the exercise tests: the 20 worksheet molecules and 8 of two atoms, with their answers worked by hand.
- `shapes.test.ts`: the shapes quiz's 13 rows, example molecules, choices and deck, with the shape table written by hand from OpenStax 2e, 7.6. Team lewis, reviewed by chem.
- `shapes-words.test.ts`: the shapes quiz's wording scan, every wrong-answer card against the table, and the key-term cards that can open during a question. Team lewis, reviewed by learning.
- `shapes-leak.test.ts`: no wrong-answer card of the shapes quiz, and no electron geometry card of the exercises, names the answer of a part still open on its screen (M-0026). Team lewis, reviewed by learning.
- `progress.test.ts`: saved progress over a fake storage: a read that fails once or twice, a write before the read, writes in order, bad JSON, lists split by prefix, and the saved place (D-0040). Team shell.
- `shell-cards.test.ts`: the shell check's card list against the registry's open cards, and the MO card's picture, count, next line and button word. Team shell.
- `repo.test.ts`, `check-plan.test.ts`: the repo checks, against made-up repos in a temp folder. The second: the MO checks' default tiers and sizes in their dry run (`MB_DRY=1`), `land`'s row split, `pnpm check:changed` against the path table (every part, file and mode has a row) and `scripts/land.mjs` on made-up git repos. Team platform.
- `browser-lib.test.ts`: the parts of the browser helper library that need no browser: the rAF and WebGL census on a made-up window, the trace counter, the snapshot capture rules (scene exclusions, pseudo-elements, keyframe names) on a fake page, and the snapshot diff. Team platform.
- `browser-lock.test.ts`: the browser lock and the lock runner against a lock folder in a temp directory: taking, waiting, giving up, never removing another run's lock, the 40 s gap, an exception, SIGTERM; the slots: two runs at once with `MB_LOCK_SLOTS=2` and a third waiting, a solo run waiting for both and holding back the rest, slots unset as before, a signal freeing the right slot. Team platform.
- `kit-balls.test.ts`: the ball colors in `src/theme/balls.ts`: a ball for every element and every MO atom, the 18 colors the Lewis module had before the move, and the He, Li and Ne placeholder. Team design.
- `kit-finder.test.ts`: the kit's term finder and rich() (`src/kit/terms.ts`) against the Lewis finder before K2 moved it: every Lewis sentence cut into the same pieces. Team design, reviewed by learning and lewis.
- `kit-finder.fixture.json.gz`: the pieces that test compares with, recorded on lead/mo-hooks 2081867 from the 8501 sentences the three wording scans collect, with each plain list the panel passes. Never regenerate it from code after 2081867.
- `kit-painter.test.ts`, `kit-cue.test.ts`, `kit-termcard.test.ts`: the pure parts of the kit painter's leaving copy (`src/kit/painter.ts`): the box a copy is drawn at, from the original's layout size, and the hidden stand-ins that keep its place among its siblings. The second: the kit cue in Still on a fake clock and a small fake DOM: no frame asked for while a target glows, the static glow and hand drawn, a redraw on each kind of change and at a frame's `again`, none on its own; with motion on the loop still runs. The third: the term card on a fake DOM: a playing close sets `hidden` and `inert` at once and keeps the card drawn until its own animationend or animationcancel, Still ends it at once, a card opened during a close replaces it, a card with no word has no tip; and kit.css's close values against `motion`, the Still rule and the 44 px phone buttons, read as text. Team design (kit-cue and kit-termcard reviewed by mo and lewis).
- `kit-motion.test.ts`: the motion kit on a fake clock: each motion token against its Lewis source, `cssVars()`, the springs, the shared ticker, the tier at mount, the frame-sample decision and the wind-down, `throttleFeel`, shot beats, skip and cut sets, the spark pool, the Greek glyphs. Team design, reviewed by mo.
- `css-scope.test.ts`: every CSS file under `src/` keeps its selectors inside its module's root class (`.mb`, `.kit`, `.mo`) and its keyframe names inside its prefix, and no keyframe name is defined twice. Team platform.
- `helpers.ts`: shared by the test files. It builds structures with the same moves the app offers, and `voiceProblems()` holds the one pattern of banned words the wording scans use.

## Read first
- `docs/platform/verify.md`: the checks, in the order you run them, and what each proves.

## Rules
- TS1 Write the failing test before the fix.
- TS2 Never delete, skip or loosen a test so that the suite passes. If a test is wrong, say why in your handoff entry and name the owning team as reviewer.
- TS3 An expected answer in an engine test is written from the textbook, never copied from what the code returns. [D-0004]
- TS4 Build structures through `helpers.ts`, with the moves the app offers, so a test cannot reach a state a student cannot.
- TS5 Teams run their own tests by file name (`pnpm exec vitest run guide store`). Keep one subject per file.
- TS6 Tests run in plain Node. Anything that needs a browser is checked by `scripts/check-browser.mjs`.
- TS7 A test file also follows the rules of the team that owns it. `pnpm who <path>` prints them.

## Check your work
- `pnpm exec vitest run <name>` for one file, `pnpm test` for all of them, `pnpm verify` before you call it done.

## Update when you change this
- A new test file: the list above, its owner in `docs/ownership.json`, and that team's "check" command there if the name is new.
- A change in what the suite covers: an entry in `docs/verified.md`.
