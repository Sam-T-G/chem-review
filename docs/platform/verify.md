# Checks

What each check proves, when to run it, and what to do when it fails. Nothing is done until the checks for its kind of change pass and you have looked at the result yourself.

## The checks, in the order you run them

| Step | Command | What it proves | When |
|---|---|---|---|
| 1 | The fast check that `pnpm who <path>` prints | The unit tests for your area pass | While you work |
| 2 | `pnpm verify` | Typecheck, lint, every unit test, the repo's structure rules, and a production web build in `dist/` | Before you call anything done |
| 3 | The browser checks below | A student can do it with a real mouse and a real finger | Any change to what a student sees or touches |

## Browser checks (D-0013)

They run against the production build, so build and serve it first.

```bash
pnpm web:build && pnpm web:serve              # serves dist/ on http://localhost:5210, in another terminal
node scripts/check-browser.mjs desktop        # every guided problem, start to finish, real mouse input
node scripts/check-browser.mjs phone          # the same at 390 x 844, real touch input
node scripts/check-browser.mjs desktop extras # wrong answers and wrong arrows, hints, refused moves, undo, the bin, cutting a bond, keyboard, free build, Clear in 3D
node scripts/check-browser.mjs phone extras
node scripts/check-browser.mjs desktop terms  # the highlighted key terms: every card, how one opens and closes, the keyboard, what each step highlights
node scripts/check-browser.mjs phone terms
node scripts/check-browser.mjs desktop shell  # home screen, each card in scripts/lib/cards.mjs, the way back, saved progress, a failed read
node scripts/check-browser.mjs phone shell
node scripts/check-board.mjs desktop           # the 3D board's own controls: the switch between the two geometries, a two-atom model, turning the model
node scripts/check-board.mjs phone
node scripts/check-shapes.mjs desktop          # the shapes quiz at /shapes: the series, right and wrong answers, a missed row coming back, a known row after a reload
node scripts/check-shapes.mjs phone
node scripts/check-exercise.mjs desktop        # the exercises at /exercises: one molecule worked from start to finish, a wrong answer per part, the next molecule, a reload
node scripts/check-exercise.mjs phone
MB_SHOTS=1 node scripts/check-browser.mjs ... # also saves screenshots to shots/
```

- A UI change is not verified until these pass at both sizes.
- Never check a control with `.click()` or `.focus()` from script. Every action in these checks is a real pointer or key event.
- The checks find things by `data-key`, `data-act`, `data-tray`, `data-term` and the `.mb-*` class names. Restyle freely and keep those names.
- Stop the server and close any browser you opened when you are done.

## Snapshot, design evidence and the browser helper library (W-034)

New browser scripts build on `scripts/lib/browser.mjs`. It takes the shared browser lock (a folder on Sam's machine, `~/Documents/Claude/chem-review-review-modes-2026-11-17/browser.lock`: mkdir to take it, rmdir to give it back, a wait of 30 s between tries for up to 20 min), opens headless Chromium at a named size (`desktop` is 1360 x 840; the phone sizes are the DESIGN-SPEC §6.2 heights, any `WIDTHxHEIGHT`, all with touch), and sends every press, tap and drag through `Input.dispatchMouseEvent` or `Input.dispatchTouchEvent` after `document.elementFromPoint` at that point lands in the target. A press the hit test refuses stops the run with what was under the point. It calls `Page.bringToFront` and `Emulation.setFocusEmulationEnabled` first, or a headless page's animations stand still. The four Lewis check scripts do not use it yet (W-035).

```bash
pnpm web:build && pnpm exec serve dist -l <port> --no-clipboard     # in another terminal
MB_URL=http://localhost:<port> node scripts/snap-dom.mjs take <dir>  # desktop and 390x844; sizes can follow the dir
node scripts/snap-dom.mjs diff <dir a> <dir b>                       # exit 1 on any difference
node scripts/snap-dom.mjs diff <main dir> <branch dir> --allow kit-class   # the kit proof's one allowed difference
MB_URL=http://localhost:<port> node scripts/evidence.mjs <package>   # evidence/<package>/<run>/ with index.json; --out <dir> writes there instead
```

- `snap-dom.mjs` emulates reduced motion, seeds `Math.random` and stops `Date.now` at a fixed time (the shapes quiz deals its deck from both), drives a fixed list of screens with real input in a fresh browser per path (methane at every step, a wrong count with its coach card, the "outer atoms" card whose picture is a flat Lewis drawing, water at step 6 with a key-term card open, free build with three atoms, the shapes quiz's first question, the first exercise) and writes, per screen, the HTML under `.mb` (a canvas kept as a bare `<canvas>`) and the computed style and box of every element over a fixed property list (`PROPS` in `scripts/lib/snap.mjs`). A screen is written once two captures 250 ms apart agree; one that never settles fails the run. `diff` names each element and property that changed. The two allowances are `kit-class` (the root's class gains `kit`, the kit proof of the plan's `platform.md` §2.4) and `root-vars` (the root's inline style gains custom properties, K-MOTION's proof).
- What a snapshot also records: the styles of every `::before` and `::after` whose `content` is not `none` (as `<path>::before`, with no box); for every element and pseudo-element, `animation-name (motion on)`, the keyframe names of the style rules that match it read from the stylesheets with the `prefers-reduced-motion: reduce` block left out (reduced motion makes the computed `animation-name` read `none` everywhere), so a renamed keyframe is a finding; and each keyframe named that way as a node `@keyframes <name>` holding its rule text. `animation-name (motion on)` lists the names a node's rules use, sorted; it does not say which one the cascade picks.
- The scene: two runs of the same build leave the 3D model turned a little differently, so for the children of `.mb-overlay` and `.mb-fx` (the labels, hit areas and glows the scene and the cue loop place on the board) a property the element's inline style sets (for a pseudo-element, its host's) reads `set by the scene`, and so do the insets that follow from a size it sets (`left` and `right` from `width`, `top` and `bottom` from `height`); every other property is kept, so a size or radius from the CSS is compared. Their boxes are compared within 0.5 px (`SCENE_NEAR`), and left out after the 3D lift and on the screens where the scene lays the atoms out itself (`SCENE_LAYOUT` in `snap-dom.mjs`: methane-check and methane-shape, where two runs of one build ended up to 3.5 px apart); `sceneBoxes` in `index.json` says which. They are compared by what they are instead of their order, and the `--now` clock in a region's inline style is dropped. What the snapshot does not cover: where the scene places those pieces on the screens where their boxes are left out, values the scene sets inline, and anything drawn in the canvas.
- The kit proof (plan `platform.md` §2.4): `pnpm verify` and every Lewis browser suite at both sizes on `main` first, twice, with the counts in `docs/verified.md`; `snap-dom.mjs take` on the `main` build and on the branch build, then `diff --allow kit-class`; `git diff main -- scripts/check-*.mjs` empty. Anything else in the diff is a finding.
- `press()` scrolls the target into view before it presses (`centerOf` calls `scrollIntoViewIfNeeded`), so a layout check that a control fits with no scrolling must measure the page before any press, never judge it through `press()`.
- `evidence.mjs` is the design evidence capture of the MO plan's production loop: screenshots of every screen of a plan at each size with motion on and with reduced motion; frame strips at each moment's beat times, from the DevTools screencast; real-input timings (release of the press to the first frame after the page changed, and how long until the next control takes a press again, M-0006) with the frame count and the frames over 33 ms; the census and a 2 s idle trace on the plan's census screens after 5 s with no input. The plans are in `PLANS` at the top of the script; `lewis-methane` is the only one so far. Frame times come from the software renderer and are compared run against run only, never read as phone speed; `index.json` records the load average beside them.
- The census wrappers (`scripts/lib/census.mjs`, installed with `launch({ census: true })` before the app's scripts run): a `requestAnimationFrame` wrapper that counts callbacks per second by the tag a caller sets as a `censusTag` property on its callback (`motion`, `cue`, `three`; untagged loops read `untagged`, and `probe` marks the checks' own frames, which are left out), and a `getContext` wrapper that counts WebGL contexts made, live and lost. A loop is one callback that asks for the next frame from inside itself, so a loop counts once however many frames it runs, and two copies of one loop count twice.
- The trace reader: `session.trace(fn)` records `devtools.timeline` events while `fn` runs, and `countTrace` counts `Layout` events, `Paint` events, and the Paint events of one part of the page, named by its backend node ids (`session.nodeIds(sel)`, for a part that is its own layer) or by its box.
- The MO checks will pin the motion tier with `?fx=full|lite|still` (`?fx=auto` for the one unpinned run) and print it, once the motion kit that reads the flag lands (K-MOTION, plan `platform.md` §2.2).

## Repo checks: `pnpm check:repo`

Part of `pnpm verify`. It reads `docs/ownership.json` and prints one line per problem. `tests/repo.test.ts` has a failing and a passing case for every code. A scope is a folder that has its own `AGENTS.md`.

| Code | It means | Fix |
|---|---|---|
| `CONFIG` | `docs/ownership.json` is missing, broken, lacks a field, or names a team, doc, path or decision record (`moduleDecisions`) that does not exist. It is reported alone, because every other check reads that file | Fix the entry |
| `DEPS-LINK` | `node_modules` is a link to another folder (M-0003) | Delete the link and run `CI=true pnpm install --frozen-lockfile < /dev/null` |
| `OWNER` | A file has no owning team | Add its path to "owners" |
| `SCOPE` | A scope has no `AGENTS.md`, one lacks a required section, or an `AGENTS.md` sits in a folder that is not listed under "scopes" | Write the file from the template in `docs/AGENTS.md`, or list the folder |
| `AGENTS-PAIR` | The `CLAUDE.md` beside an `AGENTS.md` is missing or holds more than `@AGENTS.md` | Make it that one line. The rules go in `AGENTS.md` |
| `AGENTS-SIZE` | The root `AGENTS.md` is over 80 lines, or a folder's is over 60 | Move detail into the area's doc and link it |
| `FILES` | A file under a scope folder has no bullet under "## Files" that starts with its name, or a listed name is gone. A file in a subfolder is listed by its path from the scope folder | Add or remove the bullet |
| `IMPORT` | A file imports from a folder or package its folder may not use, or a file under `src/` has no import rule | Follow `docs/architecture.md`. To change a rule, ask the lead |
| `LINK` | A doc links to, or names in backticks, a path that does not exist (exact upper and lower case). Decision records, `HANDOFF.md` and the mistakes log are history and are not checked | Fix the path |
| `DOCMAP` | A doc under `docs/` is not linked from `docs/README.md` | Add it to the map |
| `DECISION` | A decision record lacks a field or a section, two records share a number, or the index is out of date | Fill the field, renumber, or run `pnpm docs:index` |
| `DECISION-FROZEN` | An accepted decision record was rewritten, renamed or deleted | Restore it and write a new record that supersedes it |
| `REF` | A `D-`, `M-` or `W-` id points at nothing, has the wrong number of digits, or is defined twice | Fix the id, or add the record, the mistake or the roadmap row |
| `HANDOFF` | `HANDOFF.md` is missing or empty, or an entry heading is not `## YYYY-MM-DD (team) Title` with a real team | Fix the heading |
| `CHANGE-HANDOFF` | Files differ from the base branch and `HANDOFF.md` has no new entry | Add your entry at the top |
| `CHANGE-BASE` | The check cannot find the branch to compare with, or where this branch left it | Fix the name, fetch the full history, or pass `--no-change` |
| `VOICE-DASH`, `VOICE-WORD` | A doc has an em dash inside a sentence, or a word Sam's voice rules rule out | Reword it |

The two `CHANGE` checks and `DECISION-FROZEN` compare the working tree with `origin/main`, or with `main` when there is no remote. `--base <ref>` picks another base, and `--no-change` skips them. On `main` itself with no remote there is nothing to compare with, so they only see work that is not committed yet. Do the work on a branch.

Entries in `HANDOFF.md` are not checked for order. When two branches each add an entry, git keeps both (`.gitattributes`), in whatever order the merge gives.

## CI

`.github/workflows/verify.yml` runs `pnpm verify` on every pull request and on every push to main. It has passed on the pushes to main of 2026-11-18 (`gh run list`, read 2026-11-26). The browser checks are not in CI yet (W-012).

## What no check covers

- A real phone or tablet. Touch on iOS has never been exercised and Android has never been run (W-003).
- The real-input run in Safari's engine. The module loads and draws in Playwright's WebKit, and that is all that was tried (W-012).
- Speed. No frame rate has been measured, and the browser checks run on a software renderer.
- Whether the phone vibrates when it should (W-005).
- An import that comes after a template string nested inside another template string. The import check reads the top of each file correctly and can lose its place after such a string.
- An import exception in `docs/ownership.json` for a file that is not in the repo. Nothing flags it.
- Committed work on `main` when there is no remote. There is nothing to compare it with.
