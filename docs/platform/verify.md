# Checks

What each check proves, when to run it, and what to do when it fails. Nothing is done until the checks for its kind of change pass and you have looked at the result yourself.

## The checks, in the order you run them

| Step | Command | What it proves | When |
|---|---|---|---|
| 1 | The fast check that `pnpm who <path>` prints | The unit tests for your area pass | While you work |
| 2 | `pnpm verify` | Typecheck, lint, every unit test, the repo's structure rules, and a production web build in `dist/` | Before you call anything done |
| 3 | The browser checks below | A student can do it with a real mouse and a real finger | Any change to what a student sees or touches |

## Four tiers of checks (CHECK-AUDIT-2026-11-30, accepted by the lead 2026-11-30)

Browser runs and the wait for a browser slot take the time; `pnpm verify` takes about a minute. So each tier runs only what can find something new at that point.

1. While you edit: `pnpm exec vitest related <changed files> --run`, `pnpm typecheck` when types change, and at most one browser mode at one size and tier for the screen you are changing (`check-mo.mjs extras 390x664`). No verify, no evidence, no matrix.
2. Round end (builder): `CI=true pnpm verify`, then the modes for the files you touched at 1360x840 and 390x664 in Full and Still. Your last round before you hand over also runs them at 844x340 and 320x568 in Full. Timing rows are not judged at shared load. `pnpm check:changed` prints these commands.
3. Landing (lead): verify on a detached snapshot of the tip; the affected modes at 1360x840, 390x664, 375x548, 320x568 and 844x340 in Full and Still, plus 390x844 Full for the tall-phone pitch row; every other MO mode once at 390x664 Full; `check-mo-demo.mjs` at 390x664 Full when lesson flow, judges, gates or the map changed; the Lewis suites and check-ghost only for kit, theme, Lewis or shell paths. After the squash, `node scripts/land.mjs <branch> --after` compares the trees: the same tree needs no second verify. `pnpm check:changed --landing` prints the browser set.
4. Release, once before the MO card opens: verify on the exact commit, every MO mode at all 8 sizes in Full, Lite and Still, the demo at its three settings, every Lewis suite, check-ghost, the snap-dom diff against `main`, check-orb, check-browser shell, and the timing rows solo three times each. `pnpm check:changed --release` prints it.

### Tiers in the MO checks

Every `check-mo.mjs` mode runs Full and Still when no tier is named (`tiersOf` in `scripts/lib/check-plan.mjs`). Name Lite to run it (`check-mo.mjs map 390x664 lite`); the `lite` mode is always Lite. Each mode also takes `[sizes] [tiers]`: `desktop` and `phone` keep their own sizes, `3d` takes `desktop|phone [tiers]`, and `terms` takes `desktop`, `phone` or a size list.

`land` runs each of its rows once per size: a layout row (items 3, 6 with M2 and B1, 8, 9: does a line or tray fit and stay in view) in Still, and a film row (items 1, 2, 4, 5, W5, H8: what a shot shows and when) or a flow row (item 7, M1, the hand-off rows) in Full. A run without a row's own tier runs it in the run's first tier, so `land 844x340 full` still runs the layout rows. The log prints `land rows <size> <tier>: ...` for each session and `land <size> <tier>: row <id>` as each row starts. `--every-tier` runs every row in every tier named, as the release matrix does. The row list and each row's class are `LAND_ROWS` in `scripts/lib/check-plan.mjs`, and a test fails when it and the `on('<id>')` calls in `scripts/check-mo-guided.mjs` differ.

A press on a control that is not in the page fails in about 3 s with `found nothing to press: the control is missing` (`Session.aim`, P-SHOTS): the aim looks for the element with one cheap read every 80 ms and reads its box only once it is there. Before, each of the 40 tries waited out two 3 s Playwright timeouts, so one missing control cost minutes and a path that pressed several looked hung. A control that is there but covered or still arriving still fails as `covered or still arriving`, naming what is on top.

`land`'s `handoff` row runs as named steps (W3 per lesson, W4's counters, W5, W6, B1), each with a time cap (60 s for a page open, 30 s for the rest). A step that throws or runs past its cap stops the row with `handoff stopped at <step>: <reason> (on screen: <path, the store's place, the panel's first words>)`, and the later steps, which need it, do not run. The stall that held the line on 2026-11-30 was a Chromium call that never returned, not a slow row. The cap fails the row when that happens, so the run goes on to report instead of sitting until the run time limit stops it.

`MB_DRY=1` before a check prints the sessions it would open (`dry: <size> <tier>`) with no browser and no server. `tests/check-plan.test.ts` reads the default tiers and sizes of each mode this way. `MB_TRACE=1` prints each press and page open of a real run, so a run that stops can be placed (M-0020).

### The shot guard: `check-mo.mjs shots` (P-SHOTS)

`scripts/lib/shot-guard.mjs` rides along with a browser session and follows every shot the director plays (`__mo.shot()`), with no code per shot. Two checks per shot:

- The end frame survives a redraw. Once the shot is over and the page is at rest, the guard reads every element in the module (drawn or not, by class and `data-*` names) and every text piece, forces the store's redraw (a new state with a new `view`, equal in value), waits for rest and reads again. Any difference in what is drawn fails the row and names the element or text: the film drew an end the state does not (M-0035, the head's "?" after G5.2, MF1's stale map rows). A shot that starts again on the redraw fails too, and so does a check that could not run: the page not at rest within 4 s, the path going on before the shot ended, or a shot the next one cut short before its C (a lead-in aside).
- No payoff before C. The answer pieces new in the end frame, against the page just before the press or store write that started the shot, are the payoff: feedback lines, foundations' reveals and verdict marks, the done screen's words, the board's spoken line and every check chip (`PAYOFF` in `shot-guard.mjs`; DESIGN-SPEC P2: chips change at the payoff, words come after it). Labels, questions and choices that arrive with the shot's action are not judged. After an S1 step (DS §4.10 S1: G1a, G1b, G2, G4.2, G4.3, G5.1, G5.2, G6 check, G7.1, each G7.2) the payoff is the S1 pop at the commit: a chip may change there and words wait until S1 + 120 ms, whatever the shot's C (`AFTER_S1`: H-BOND, H6.order, H5.pick, H8.length, H7.magnet; lead ruling 2026-12-05). G4.4 (m6) and worked moves (DS §4.8) are not S1 steps, so H3.apart after G4.4 and H5.morph are judged against their C. Any of them drawn in a frame before the shot's C beat fails the row, with how many ms early (H7's lines 1.1 s early, H10's words 1.7 s early). Not judged in Still, and not for a handed-over end frame. A lead-in shot (`LEADS`: `H9.lead`) passes what shows while it runs to the shot after it.

`check-mo-shots.mjs` plays every row of `ui/shots.ts` from its own setup by real input (blocks: `--only=found,bond,...`); `NOT_HERE` names the rows checked elsewhere (`H2.combine3d`, on the 3D card's own clock). `tests/shot-guard.test.ts` fails when a row has neither. It shares the browser: it reads the order of beats, never a duration. The guard waits for its own check before every input and store write of the path, so a path never presses during it.

### `pnpm check:changed`

```bash
pnpm check:changed                       # round end: the commands for what differs from lead/mo-hooks
pnpm check:changed <base>                # against another base
pnpm check:changed --landing             # the landing browser set (lead)
pnpm check:changed --release             # the final matrix
pnpm check:changed --files src/kit/painter.ts,src/modules/mo/words.ts   # for these paths instead of the diff
pnpm check:changed --write-docs          # writes the table below from scripts/lib/check-table.json
```

- It reads `git diff --name-only <base>...HEAD` and adds what is not committed yet, so it works before your round's commit. It lists every changed path with its rows, and names a path with no row.
- For `scripts/check-mo.mjs` it reads the changed lines and runs only the modes of the sections they fall in (a change above the first section runs every mode). A changed check also needs a red run on the old build: the output says how.
- It prints commands and runs none. Serve your build on your port, `export MB_URL=http://localhost:<port>`, then run them. Browser runs share up to 4 slots by default, so there is no `MB_LOCK_SLOTS` to set.
- The table lives in `scripts/lib/check-table.json`. A new part folder, file or mode without a row fails `tests/check-plan.test.ts`.

<!-- check-table:start (pnpm check:changed --write-docs writes this table from scripts/lib/check-table.json) -->
| Files touched | Round end: modes at 1360x840 and 390x664, Full and Still | Also |
|---|---|---|
| an `AGENTS.md`, `CLAUDE.md` or other `.md` file | none | no browser check: check:repo in verify reads the docs |
| the rendered pictures and their loaders: `src/modules/mo/art/` | map, guided, motion, found, practice, free, shots | nothing more |
| `src/modules/mo/diagram/` | guided, motion, found, free, shots | nothing more |
| the guided panel: `src/modules/mo/ui/panel.ts`, `src/modules/mo/cue.ts` | guided, extras, predict, still, land, motion, shots | lite in the release matrix; `pnpm exec vitest run mo-aria mo-shot-leak`; check-mo-demo at landing |
| `src/modules/mo/foundations/` | found, found-motion, found-items, shots | found-w6 in the release matrix; `pnpm exec vitest run mo-aria mo-shot-leak`; check-mo-demo at landing |
| `src/modules/mo/map/` | map, shots | guided at 390x664 Full (the seams between the map and the lessons); check-mo-demo at landing |
| `src/modules/mo/free/` | free | nothing more |
| words, coach, terms: `src/modules/mo/words.ts`, `src/modules/mo/words-found.ts`, `src/modules/mo/words-nav.ts`, `src/modules/mo/words-steps.ts`, `src/modules/mo/coach.ts`, `src/modules/mo/foundations/coach.ts`, `src/modules/mo/terms.ts` | terms (at 390x664 only) | `pnpm exec vitest run mo-words mo-termcards mo-aria` |
| `src/modules/mo/orbital3d/` | 3d | nothing more |
| practice/ (M-PRACTICE) | practice | check-mo-demo at landing |
| shared: `src/modules/mo/actions.ts`, `src/modules/mo/contract.ts`, `src/modules/mo/plug.ts`, `src/modules/mo/flow.ts`, `src/modules/mo/store.ts`, `src/modules/mo/mo.css`, `src/modules/mo/timing.ts`, `src/modules/mo/MoModule.tsx`, `src/modules/mo/ui/mount.ts`, `src/modules/mo/ui/parts.ts`, `src/modules/mo/ui/director.ts`, `src/modules/mo/ui/shots.ts` | desktop, phone | phone at every phone size; every MO mode at 390x664 Full; check-mo-demo at landing |
| the MO judges in the engine: `src/chem/mo.ts`, `src/chem/mo-assess.ts` | none | `pnpm exec vitest run mo-engine mo-assess mo-flow mo-play`; check-mo-demo at landing |
| the extra lessons X1 and X2 (M-EXTRAS): `src/modules/mo/foundations/extras.ts`, `extras-panel.ts`, `rich.ts`, `src/modules/mo/words-extras.ts`, `src/chem/mo-ext.ts` | extras-x | `pnpm exec vitest run mo-ext mo-extras mo-words mo-termcards mo-play` |
| `src/kit/`, `src/theme/` | every MO mode | the Lewis suites at both sizes; check-ghost; the snap-dom diff |
| `src/modules/lewis/` | none | the Lewis suites at both sizes; check-ghost |
| `src/shell/`, `src/app/`, `src/modules/registry.ts` | none | the Lewis suites at both sizes; check-browser shell; check-ghost |
| `scripts/check-mo.mjs`, `scripts/check-mo-guided.mjs`, `scripts/lib/mo-terms-path.mjs`, `scripts/check-mo-shots.mjs`, `scripts/lib/shot-guard.mjs`, `scripts/lib/mo-found-path.mjs`, `scripts/lib/mo-map-path.mjs` | for check-mo.mjs, the modes of the sections its changed lines fall in (every mode for a change above the first section); for the others, the modes they run | a red run on the old build |
| `scripts/check-mo-demo.mjs` | none | check-mo-demo at both sizes, Full; a red run on the old build |
| `scripts/check-browser.mjs`, `scripts/check-board.mjs`, `scripts/check-shapes.mjs`, `scripts/check-exercise.mjs` | none | the Lewis suites at both sizes; check-browser shell; a red run on the old build |
| `scripts/check-ghost.mjs`, `scripts/check-orb.mjs`, `scripts/snap-dom.mjs`, `scripts/lib/snap.mjs`, `scripts/lib/lewis-path.mjs` | none | check-ghost; check-orb; the snap-dom diff; a red run on the old build |
| the right answer's moment: `src/modules/mo/foundations/right.ts`, `scripts/lib/mo-right.mjs` | right | check-mo-demo at landing |
<!-- check-table:end -->

### Landing: `scripts/land.mjs`

```bash
node scripts/land.mjs <branch> [--into <ref>]   # before the squash, in the lead checkout
node scripts/land.mjs <branch> --after          # after the squash
```

- Before: `git merge-tree --write-tree --name-only <ref> <branch>` (`<ref>` is HEAD unless named). On a conflict it lists the files and stops with exit 1. Clean: it says whether the merged tree is the branch's own tree, lists the files that differ when it is not, and prints the commands for the lead (verify on a detached snapshot, check:changed --landing, the squash, the `--after` step).
- After: `HEAD^{tree}` against `<branch>^{tree}`. The same tree needs no post-land verify and no merged-tree rerun. Different trees: it lists the files and prints verify and the affected modes at 390x664 Full.
- It runs only `merge-tree`, `rev-parse`, `diff`, `merge-base` and `symbolic-ref`, and refuses any other git command. The lead runs every history command.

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
- A row that reads a moment after a Lewis press reads it in the board's time, not the wall clock (fix13, Sam's answer of 2026-12-16 "Rows use board time (Recommended)" in `docs/mo-rethink/DIRECTION.md`; M-0066). With no GPU the board is drawn in software at about 330 ms a frame, a click returns about 800 ms after the press, and the model's clock moves at most 0.1 s a frame. `recordPress` in `check-browser.mjs` puts a recorder in the page before the press (the leaving copies and bubbles added to `.mb-fx`, and each `.mb-step` piece's `pointer-events` as it is added and on every frame while its entrance runs), and the row reads the recording. `pressBoardWait` waits until `debugPoints().clock` has run the row's seconds from the press, and fails the row if the clock runs less than that in 30 s of wall time. `boardWait` (in `check-browser.mjs` and `check-board.mjs`) does the same from the moment it is called, for a wait that does not start with one press. fix14 (Sam's answer of 2026-12-17 "Board time too (Recommended)") put these rows on the board's clock too: step 5's "lift finished" (2.1 s, phone 2.4 s from the shape press) and "after a drag in 3D the angles settle back" (2.6 s after the drag), free build's net dipole on the 3D shape (2.2 s from See the 3D shape), and `check-board.mjs`'s "the lone pairs' lobes are gone" after Molecular geometry (0.7 s) and "left alone the model turns slowly" (4.2 s).
- Stop the server and close any browser you opened when you are done.

## The browser lock and the lock runner (M-0024)

Up to 4 browser runs at a time on Sam's machine, one per slot (below), and waiting runs stand in one line (the queue, below). Runs that time things still get the machine alone (M-0007). The lock is a folder, `~/Documents/Claude/chem-review-review-modes-2026-11-17/browser.lock`: `mkdir` takes it, and the run that took it writes an `owner` file inside with its own token. Only that run removes it, and a bare `rmdir` from anyone else fails on the file instead of removing it. `scripts/lib/lock.mjs` holds the code; `scripts/lib/browser.mjs` re-exports it (`takeLock`, `withLock`, `ownsLock`) and adds the runner.

```bash
node scripts/lib/browser.mjs --locked <command> [args ...]    # take the lock, run the command, give it back, wait 40 s, exit with the command's code
for i in 1 2 3 4; do node scripts/lib/browser.mjs --locked node scripts/check-browser.mjs phone; done
```

- Shell loops of browser runs use the runner. Never write your own `mkdir`/`rmdir` loop (M-0024).
- A waiting run takes a ticket in the queue and looks at the line every second (below). It gives the lock back on exit, Ctrl-C, SIGTERM, SIGHUP or a crash, and waits 40 s after giving it back before it exits, so a loop cannot take the lock straight back (older runners in other checkouts still retry every 30 s). A run stopped with Ctrl-C, SIGTERM or SIGHUP skips the wait; a second signal stops it at once.
- The 40 s after a command's summary is the gap, not a hang (M-0033). The runner gives the lock back on the command's `exit` event, before the gap, and prints `lock runner: gave the lock back; waiting 40 s ...` with the exit code. It never waits on the command's stdout, so a server or browser helper that the command left running and that still holds the pipe does not keep the runner alive (it does keep a `| tail` or a tool that reads the pipe waiting, so stop what the command started). Killing a runner during its gap only cuts the gap short; it no longer holds anything.
- Waiting runs print the holder's pid, how long it has held the lock and its command on the first wait line, then a short line when their place in line or the reason changes (at most every 30 s otherwise), and the holder again if they give up. A run gives up only when the line has not moved for 30 min: nobody ahead of it got a slot and no slot changed hands. A give-up with a holder that is still running means the same runs held every slot it could use for 30 min.
- The command sees `MB_LOCK_HELD`, so a script inside it that takes the lock itself (`snap-dom.mjs`, `evidence.mjs`, `check-ghost.mjs`) does not wait on its own parent. The four Lewis check scripts take no lock of their own, so run them through the runner.
- In a script: `await withLock(async () => { ... })` gives the lock back when the function throws, and a second `withLock` in the same process waits the 40 s first.
- A lock left by a run that was killed with `kill -9` keeps its `owner` file. When the 30 min run out, the message says whether the pid in it is still running; remove the folder (`rm -r`) by hand only when it is not. Nothing removes it on its own.
- The runner stops its own command after 45 min (`RUN_LIMIT_MS` in `scripts/lib/lock.mjs`; P-SHOTS). `check-mo-demo.mjs` gets 180 min (`LONG_RUNS`: three sizes and tiers of about 40 min each), and `MB_LOCK_RUN_MS=<ms>` sets another limit for one run. Past the limit it prints one `lock runner: ... ran past its time limit` line, sends SIGTERM to the command and every process under it (a check under `sh -c` and its Chromium), SIGKILL to what is left 10 s later, gives back every slot it holds and exits 124. Before this, a land run that stalled at 0.2% CPU held all four slots for 80+ min while every builder waited (BUILD-LOG 2026-11-30 16:00). A run you expect to take longer than 45 min needs `MB_LOCK_RUN_MS`, or a `LONG_RUNS` row in the same change.
- `tests/browser-lock.test.ts` runs all of it against a lock folder in a temp directory (`MB_LOCK_PATH`, and `MB_LOCK_GAP_MS`, `MB_LOCK_EVERY_MS` for how often a run looks, `MB_LOCK_MAX_MS` for how long the line may stand still, all for short waits).

### Up to 4 runs at once: the slots (P-SLOTS)

Each check launches its own headless Chromium with a fresh context, so runs in different slots share only the CPU. The runner takes the first free slot of four: slot 1 is `browser.lock` itself (same name, same `owner` file, so other sessions' older runners still wait on it), and slots 2 to 4 are `browser.lock-2` to `browser.lock-4` beside it. `MB_LOCK_SLOTS` lowers the number for one run: `MB_LOCK_SLOTS=1` takes only `browser.lock`, the way the old single lock did. Before P-QUEUE (2026-11-30) unset meant 1 and builders set 2; unset is 4 now (`MAX_SLOTS`).

```bash
MB_URL=http://localhost:<port> node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs extras
MB_URL=http://localhost:<port> node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs found 1360x840 full   # in another shell: both run at once
node scripts/lib/browser.mjs --locked --solo <command>      # any command, alone on the machine (MB_LOCK_SOLO=1 does the same)
```

- A run that measures time goes solo on its own, with no flag: it waits until no other run holds any slot, then holds all 4 until its command exits. The runner prints `lock runner: a solo run (<script> <mode>: why)`. The solo runs (`SOLO_RUNS` in `scripts/lib/lock.mjs`):

| Run | What it times |
|---|---|
| `check-mo.mjs motion` | H5's shot beats within 10% and the frame-loop census |
| `check-mo.mjs found-motion` | H1 to H4's shot beats |
| `check-mo.mjs map` | H9, H9.again, H9.chips and H10's beats, and the 450 ms after a skip |
| `check-mo.mjs 3d` | Play again's 1600 ms and the press that cuts it short |
| `check-mo.mjs land` | H7's chip and line before 1500 ms and from 1550 ms |
| `evidence.mjs` (every plan) | frame strips at the beat times, input timings, frames over 33 ms |
| `check-ghost.mjs take` | it reads each leaving copy while it moves, and records the load average |
| `snap-dom.mjs take` | it compares the 3D scene's boxes run against run, and records the load average |

- Every other run shares: `check-mo.mjs desktop`, `phone`, `guided`, `extras`, `predict`, `still`, `lite`, `found`, `found-items`, `terms`, `shots`; `check-mo-demo.mjs`; the four Lewis checks and `check-orb.mjs`. None of them checks a time against a number: they wait for a state on the page, or wait a fixed time well past a shot's end, then read it. A second Chromium slows them down. `check-mo-demo.mjs` calls a screen stuck after 20 s with no progress, so if it reports a stuck screen while other runs share the machine, run it again solo before you believe it.
- The runner finds a solo run by the script's file name and the word after it, also inside `sh -c "..."` and in the `pnpm check:mo`, `pnpm evidence`, `pnpm check:ghost` and `pnpm snap:dom` aliases. A wrapper it cannot see into needs `--solo`. `evidence.mjs`, `check-ghost.mjs` and `snap-dom.mjs` started without the runner take every slot themselves, and under a runner that holds one shared slot they print a line saying so.
- A solo run waits its turn in the line like any other run. Once it is first in line, it takes the slots from 4 down to 1 as they free and holds each while it waits for the next; while it holds slot 4, older runners with more than 1 slot take nothing either. Two solo runs take turns. A solo run takes all 4 whatever `MB_LOCK_SLOTS` says.
- A run takes slot 2 only while the run in slot 1 wrote `slots: shared` as the third line of its `owner` file. An older runner (no third line), a bare `mkdir` and a solo run might be timing something, so nothing starts beside them. The gaps: an older runner from another checkout only knows `browser.lock`, so it can take slot 1 while this checkout's run is in slot 2, since it does not know to wait. And an older checkout's script run inside this runner reads `MB_LOCK_HELD=...browser.lock-2` as not held and waits for `browser.lock`, so run another checkout's scripts with that checkout's runner.
- The command sees `MB_LOCK_HELD` set to the slot it holds (`browser.lock-2` in slot 2; slot 1 for a solo run), and `MB_LOCK_HELD_SOLO=1` in a solo run. A script inside it that calls `acquireLock` sees any of these slots and takes nothing.
- Everything above still holds per slot: the owner file and its token, giving back only its own slots on exit, Ctrl-C, SIGTERM, SIGHUP or a crash, the 40 s gap, and the kill -9 rule (a slot left behind keeps its `owner` file; remove it by hand only when its pid no longer runs). A solo run killed with kill -9 leaves all 4 folders, and until they are removed every solo run waits on `browser.lock-4` and runs with more than 1 slot take nothing. A slot 1 whose pid no longer runs does not stop others from using slot 2.
- Frame times and beats from a shared run are still compared run against run only. Any number you record beside a load average comes from a solo run.

### The line: first come, first served (P-QUEUE)

Before 2026-11-30 every waiting run retried every 30 s and whoever retried first after a slot freed got it, so some runs waited 30 min and gave up while later ones got in, and a waiting solo run sat on slots 2 to 4 for 50 min while older runners kept slot 1. Now:

- A waiting run takes a ticket: a file in `browser.queue`, the folder beside `browser.lock`, named by a number that only grows, holding its pid, its command, solo or shared, and how many slots it may use. It removes its ticket once it holds its slot, when it gives up, and on exit, Ctrl-C, SIGTERM or SIGHUP.
- A free slot goes to the oldest ticket that fits it. Every waiting run looks every second, works out which slots the tickets ahead of it will take, and takes one only if one is left for it, so runs start in the order they came, however often each one looks. A ticket ahead that cannot use the free slot (it wants slot 1 and slot 1 is held) does not hold back a run behind it that can.
- While the machine is in use, a run takes slots 2 to 4 before slot 1, so older runners, which only know slot 1, still find it free. On an idle machine slot 1 goes first, as before. Nothing starts beside a slot 1 run that does not say it shares, or beside a solo run.
- A ticket whose pid no longer runs (a run killed with kill -9) is skipped, and the next run that reads the line removes it. So is a ticket nobody touched for 2 min: a waiting run touches its own at every look, so an old one belongs to a stopped run or to a pid that a new process got. A run that has just woken from a long sleep (a closed lid) judges no ticket by age on that look. Tickets are not locks: removing one frees no slot, and no run ever removes another run's slot.
- A solo run keeps its place in line. While runs are ahead of it, it holds no slot and keeps none of them out. Once it is first, it takes slots from 4 down as they free, and every run behind it waits until it has had the machine. If a slot it needs is held by a run that was killed, it stops at once and names the folder to remove by hand.
- A run gives up only when the line has not moved for 30 min (`MB_LOCK_MAX_MS`): no ticket ahead of it left and no slot changed hands. A long line that keeps moving never times out.
- Older runners from checkouts made before P-QUEUE do not read the queue. They still take `browser.lock` by `mkdir` every 30 s, and nothing waits on them in a way that can lock up: a solo run still takes slots in the same 4-to-1 order as theirs. An older runner can get slot 1 ahead of the line, and a queued run in slot 2 can find an older runner start in slot 1 beside it (as with P-SLOTS), until that checkout merges P-QUEUE.
- To see the line: `ls ~/Documents/Claude/chem-review-review-modes-2026-11-17/browser.queue` (oldest first), and `cat` a ticket for its pid and command. Never remove a ticket whose pid still runs.

## The ghost check: what leaving text is drawn with (plan `platform.md` §2.4 step 5)

When text leaves a region of the Lewis module, the painter (`deflate` in `src/kit/painter.ts`, K2) moves it into a closed shadow root and plays `mb-deflate` on it there. Since K2, `ghostStyles` gives that root a copy of every style sheet the page can read (before K2, only the one with `.mb-step`, M-0023), and the copy keeps its place among hidden stand-ins for its siblings, the stage's container on the root's copy and the original's layout size. `scripts/check-ghost.mjs` reads every leaving copy and compares it with the text it copies.

```bash
pnpm web:build && pnpm exec serve dist -l <port> --no-clipboard           # in another terminal
MB_URL=http://localhost:<port> node scripts/lib/browser.mjs --locked node scripts/check-ghost.mjs take <dir>            # 1360x840, 390x664, 320x568
MB_URL=http://localhost:<port> node scripts/lib/browser.mjs --locked node scripts/check-ghost.mjs take <dir> --expect-fail <baseline dir>/failures.txt
node scripts/check-ghost.mjs diff <dir a> <dir b>                        # two runs of one build give 0; a branch against its baseline lists every change
MB_URL=... node scripts/check-ghost.mjs take <dir> --break font          # the break test: blanks --font on every copy, the run must fail
```

- Motion on, real input only, `Math.random` and `Date.now` seeded as in `snap-dom.mjs`. Four paths, each in a fresh browser: `board` (methane from the count step to the end of step 7 with a wrong count and the "outer atoms" card, `scripts/lib/lewis-path.mjs`), `free` (free build with three atoms, then Clear), `shapes` (the quiz: a wrong pick shows a coach card, the next pick replaces it), `exercise` (the first exercise: a wrong valence total, the right one, then Change molecule).
- The original: the page's `innerHTML` setter is wrapped in the check's browser, and before every press, tap, drag and key (before its hit test) the script waits for the regions' entrances to end, moves the mouse to the top left corner (desktop), waits until no transition or animation runs on any element of the regions or any ancestor of one (a `:hover` background fades back over 0.15 s, M-0028; capped at 1 s, and `settleCapped` in `index.json` and the last line count the waits that hit the cap), and reads every element of the five painter regions (top, ledger, checks, dock, panel). An element made by the input itself is read when the region is redrawn, just before its markup is replaced; if it was under the pointer then, the failure says so.
- The copy: a `debugger` statement in the check's own observer pauses the page the moment a copy's host is attached, the CDP Animation domain sets the playback rate to 0, and the copy is found in the closed shadow root with `DOM.getDocument` (`pierce: true`) and read with `getComputedStyle` over `PROPS` (`scripts/lib/snap.mjs`), the custom properties `--font`, `--display`, `--ease` and every `--r-*` the root resolves, and the layout size (`offsetWidth` and `offsetHeight`, before transforms). Then the page goes on.
- Pass rule: for each copied element, font, color, background, border, padding and layout size equal the original's; the piece's `animation-name` is `mb-deflate`; no custom property is empty; and each path makes copies from the regions it must (`board`: panel and dock, `free`: ledger, `shapes` and `exercise`: panel). A missing region is a failure with the id `<size>|<path>|coverage|<region>`.
- Output: `<dir>/<size>/<path>.json` (every copy, each element's copy and original), `index.json`, `failures.txt` (one id per line: `size|path|moment|copy|element|property`, a moment being the last screen and the input count since it; the ids keep the count so that earlier `--expect-fail` lists still match, so a retried input can still move an id) and `failures-said.txt` (each id with the values). It prints counts by size, path and property, problems and paths.
- `--expect-fail <file>`: the failures listed there do not fail the run, and listed ones that no longer fail are counted as "now passes". K2 passes the baseline's `failures.txt`.
- `diff` compares every copy and original, property by property, and where each original was read (at rest or at the redraw, under the pointer or not), each copy's region and each path's count of copy hosts. It leaves out the transform, translate, scale, rotate and opacity of an original that had an idle loop running when it was read in both runs, and the `top`, `right`, `bottom` and `left` of a copied piece, which the painter writes inline from where the piece was on screen (two runs differed by 1 px there when the panel's scroll settled).
- `diff` keys each copy by `stableKey`: the screen, the region, the piece and its text, and where its original sat in the region (child indexes and `data-key`), so a retried input (the board path drags again when a bond did not form) does not shift it. Each copy also keeps `inputKey`, the moment with its input count, as failure ids name it. A take made before `stableKey` existed is diffed by the old key on both sides. It compares every copy and original, property by property, and where each original was read (at rest or at the redraw, under the pointer or not), each copy's region and each path's count of copy hosts. It leaves out the transform, translate, scale, rotate and opacity of an original that had an idle loop running when it was read in both runs, and the `top`, `right`, `bottom` and `left` of a copied piece, which the painter writes inline from where the piece was on screen (two runs differed by 1 px there when the panel's scroll settled).
- An original fading back from `:hover` when it was read at rest used to fail against its resting copy (M-0028); `before()` now waits for transitions after the mouse moves, so it reads the resting value.
- What it does not cover: Safari's engine and a real phone; leaving text on screens the four paths do not reach; how the copy moves after its first frame.
- The top bar and the strip of checks have no pieces in the painter (`PIECES` in `ui.ts` lists panel, ledger and dock), so nothing leaves them with a copy. Inside an exercise each part keeps its box while it is worked (`data-kv=""`), so the sheet's text only leaves as a whole, when the picker opens.

## Snapshot, design evidence and the browser helper library (W-034)

New browser scripts build on `scripts/lib/browser.mjs`. It takes the shared browser lock (below), opens headless Chromium at a named size (`desktop` is 1360 x 840; the phone sizes are the DESIGN-SPEC §6.2 heights, any `WIDTHxHEIGHT`, all with touch), and sends every press, tap and drag through `Input.dispatchMouseEvent` or `Input.dispatchTouchEvent` after `document.elementFromPoint` at that point lands in the target. A press the hit test refuses stops the run with what was under the point. It calls `Page.bringToFront` and `Emulation.setFocusEmulationEnabled` first, or a headless page's animations stand still. The four Lewis check scripts do not use it yet (W-035).

```bash
pnpm web:build && pnpm exec serve dist -l <port> --no-clipboard     # in another terminal
MB_URL=http://localhost:<port> node scripts/snap-dom.mjs take <dir>  # desktop and 390x844; sizes can follow the dir
node scripts/snap-dom.mjs diff <dir a> <dir b>                       # exit 1 on any difference
node scripts/snap-dom.mjs diff <main dir> <branch dir> --allow kit-class   # the kit proof's one allowed difference
pnpm check:orb <out.png> [--before <ref>]                             # the orbital name on the sentence's baseline, in Chrome (K-MOTION); no server needed
MB_URL=http://localhost:<port> node scripts/evidence.mjs <package>   # evidence/<package>/<run>/ with index.json; --out <dir> writes there instead
```

- `snap-dom.mjs` emulates reduced motion, seeds `Math.random` and stops `Date.now` at a fixed time (the shapes quiz deals its deck from both), drives a fixed list of screens with real input in a fresh browser per path (methane at every step, a wrong count with its coach card, the "outer atoms" card whose picture is a flat Lewis drawing, water at step 6 with a key-term card open, free build with three atoms, the shapes quiz's first question, the first exercise) and writes, per screen, the HTML under `.mb` (a canvas kept as a bare `<canvas>`) and the computed style and box of every element over a fixed property list (`PROPS` in `scripts/lib/snap.mjs`). A screen is written once two captures 250 ms apart agree; one that never settles fails the run. `diff` names each element and property that changed. The two allowances are `kit-class` (the root's class gains `kit`, the kit proof of the plan's `platform.md` §2.4) and `root-vars` (the root's inline style gains custom properties, K-MOTION's proof).
- What a snapshot also records: the styles of every `::before` and `::after` whose `content` is not `none` (as `<path>::before`, with no box); for every element and pseudo-element, `animation-name (motion on)`, the keyframe names of the style rules that match it read from the stylesheets with the `prefers-reduced-motion: reduce` block left out (reduced motion makes the computed `animation-name` read `none` everywhere), so a renamed keyframe is a finding; and each keyframe named that way as a node `@keyframes <name>` holding its rule text. `animation-name (motion on)` lists the names a node's rules use, sorted; it does not say which one the cascade picks.
- The scene: two runs of the same build leave the 3D model turned a little differently, so for the children of `.mb-overlay` and `.mb-fx` (the labels, hit areas and glows the scene and the cue loop place on the board) a property the element's inline style sets (for a pseudo-element, its host's) reads `set by the scene`, and so do the insets that follow from a size it sets (`left` and `right` from `width`, `top` and `bottom` from `height`); every other property is kept, so a size or radius from the CSS is compared. Their boxes are compared within 0.5 px (`SCENE_NEAR`), and left out after the 3D lift and on the screens where the scene lays the atoms out itself (`SCENE_LAYOUT` in `snap-dom.mjs`: methane-check and methane-shape, where two runs of one build ended up to 3.5 px apart); `sceneBoxes` in `index.json` says which. They are compared by what they are instead of their order, and the `--now` clock in a region's inline style is dropped. What the snapshot does not cover: where the scene places those pieces on the screens where their boxes are left out, values the scene sets inline, and anything drawn in the canvas.
- The kit proof (plan `platform.md` §2.4): `pnpm verify` and every Lewis browser suite at both sizes on `main` first, twice, with the counts in `docs/verified.md`; `snap-dom.mjs take` on the `main` build and on the branch build, then `diff --allow kit-class`; `git diff main -- scripts/check-*.mjs` empty. Anything else in the diff is a finding.
- `press()`, `tapAt()`, `drag()` and `key()` end by waiting (at most 4 s) while an MO right answer's moment holds what leads on (`data-mo-right` on the module root, M-RIGHT: the why-line and its read pause), so a check's next step finds the control a student would. `check-mo.mjs right` reads the moment itself in the page, unaffected.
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
