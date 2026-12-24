# scripts/: checks and tools (team platform)

Node scripts, run by hand or from `package.json`. They import nothing from `src/`.

## Files
- `check-browser.mjs`: the real-input browser checks. Every action is a real pointer or key event.
- `check-exercise.mjs`: the real-input browser check of the exercises: one molecule worked from start to finish, a wrong answer per part, the locks, the next molecule, a reload and the keyboard. Team lewis.
- `check-shapes.mjs`: the real-input browser checks of the shapes quiz (`/shapes`): the series, the switch, right and wrong answers, a missed row coming back, a row becoming known and staying known after a reload, the keyboard, and nothing on screen giving the answer.
- `check-board.mjs`: the real-input browser checks of the 3D board's own controls: the four tabs and the back button, the switch between the electron geometry and the molecular geometry, and the 3D model of a molecule of two atoms (D-0036).
- `check-repo.mjs`: `pnpm check:repo`, the repo's structure rules.
- `who.mjs`: `pnpm who <path>`, the team, reviewers, rule files, docs and fast check for a path.
- `lib/cards.mjs`: the home screen's cards as the shell check reads them: `CARDS` (open) and `WAITING` (built, not open). `tests/shell-cards.test.ts` fails when it and the registry differ.
- `lib/repo.mjs`: the functions behind the two scripts above. `tests/repo.test.ts` tests it.
- `snap-dom.mjs`: the DOM and computed-style snapshot of the Lewis module's screens (`take`), and the diff of two snapshots (`diff`), for proving a refactor changed nothing a student sees.
- `evidence.mjs`: the design evidence capture: screenshots, frame strips, real-input timings and the census of a plan of screens, into `evidence/<package>/<run>/` with `index.json` (git ignores `evidence/`).
- `check-ghost.mjs`: the ghost check: every leaving copy of Lewis text, read through CDP with motion on, against the text it copies, at 1360 x 840, 390 x 664 and 320 x 568 (`take`, `diff`, `--expect-fail`, `--break font`). Review by design.
- `lib/lock.mjs`: the browser lock: take it with an owner file, give back only our own, wait 40 s before taking it again, `withLock`; up to 4 slots (`browser.lock`, `browser.lock-2`, ...; `MB_LOCK_SLOTS` lowers it), the solo runs that take them all (`SOLO_RUNS`), and the first-come line of tickets in `browser.queue` (`readLine`, docs/platform/verify.md). `tests/browser-lock.test.ts` tests it.
- `lib/browser.mjs`: the browser helper library: the browser lock and the lock runner (`--locked [--solo] <command>`), launch at a named size, real mouse and touch input with a hit test before every press, the census and trace readers, the timing probes; `MB_DRY=1` gives a dry session that prints where it would open a page and stops; `MB_TRACE=1` prints each press and page open.
- `lib/census.mjs`: the rAF and WebGL census wrappers that run in the page, and the summaries and trace counter that read them. `tests/browser-lib.test.ts` tests it.
- `lib/snap.mjs`: the snapshot capture and its diff. `tests/browser-lib.test.ts` tests the diff.
- `lib/lewis-path.mjs`: real-input paths through the Lewis module's screens, shared by `snap-dom.mjs`, `evidence.mjs` and `check-ghost.mjs`.
- `lib/mo-map-path.mjs`: the MO lesson map's evidence path (the `mo-map` plan): the map, the lock line, H9, H9.again, H9.chips and L14's H10, with each shot filmed at its beats. Team mo.
- `lib/mo-found-path.mjs`: the MO foundations screens and their H1, H2 and H4 moments for `evidence.mjs` (plans `mo-found`, `mo-found-lite`).
- `lib/mo-practice-path.mjs`, `lib/mo-right.mjs`, `lib/mo-src-path.mjs`: the Practice tab's evidence path (the `mo-practice` plan: the tab, an O2 sheet part by part, the quiz and a series sheet); M-RIGHT's reader of every right answer's moment in the page and `judgeMoment`, the rule it is held to (`check-mo.mjs right`, `check-mo-demo.mjs --audit`, the `mo-right` evidence plan); the `mo-src` plan (M-SRC): F2-1's and F2-5's lines, G5.2's magnet lines on B2 and N2, He2's G5.2 with no magnet. Team mo.
- `lib/mo-terms-path.mjs`: the MO key-term cases (set-up screens, real sentences of `words.ts` in the panel), shared by `check-mo.mjs terms` and the `mo-terms` evidence plan.
- `shot.mjs`: a helper that opens the app in headless Chromium and saves screenshots.
- `deploy-pages.mjs`: builds the web app for GitHub Pages and replaces the `gh-pages` branch with it. A deploy needs Sam's go-ahead.
- `gen-elements.mjs`: writes `src/chem/elements.data.json` from Valence's data. Team chem.
- `make-icons.mjs`, `art/mo/README.md`, `art/mo/kit.py`, `art/mo/scenes.py`, `art/mo/pieces.py`: draws the app icons into `assets/images/`. `art/mo/` holds the Blender scripts (Python) that render the MO map pictures and the lesson board pieces, and write the list of what each picture shows. The README says how to run them. Team design.
- `check-changed.mjs`: `pnpm check:changed [base] [--landing | --release | --files a,b] [--write-docs]`, the check commands for what the branch changed, from the path table; it runs none of them (docs/platform/verify.md).
- `land.mjs`: the lead's landing helper: `git merge-tree` before the squash (stops on a conflict, listing the files), the tree comparison after it, and the commands to run; it only reads git.
- `lib/check-plan.mjs`, `lib/check-table.json`: the MO checks' tiers (`tiersOf`: full,still unless named), `land`'s row classes (`LAND_ROWS`), and the path-to-check table with the plans `check-changed.mjs` prints. `tests/check-plan.test.ts` tests them.
- `check-mo-demo.mjs`: the MO demo pass: every lesson, L0 to L14, played from the lesson map by real presses, drags and keys, with the module's own judges (loaded at run time through Vite) as the answer key; dead ends (20 s with no progress), cue targets that are not hit-testable, MF1 after each H9, the saved progress, H10 and one wrong first answer in L0, L3, L7 and L10. Team mo.
- `check-mo-guided.mjs`: the guided panel's sessions for `check-mo.mjs` guided, motion, extras, predict, still, lite and land (M-GUIDED, W4b), at 1360 x 840 and 390 x 664; `land` runs each row once per size, layout rows in Still and film rows in Full (`LAND_ROWS`). Team mo.
- `check-mo.mjs`, `check-mo-shots.mjs`, `lib/shot-guard.mjs`: the MO module's real-input browser check: `desktop` and `phone` open `/mo` at every DESIGN-SPEC §6.2 size (pinned with `?fx=`): the root and its tier class, the token and timing variables, no sideways scroll, the safe-area probe at 0, Still's empty `getAnimations()` and zero loops, also with a glow on and when its target moves, the back button, and a refused saved read. W4b adds the lesson paths; `terms` (M-TERMS) opens, places and closes key-term cards and presses held words. Every mode takes `[sizes] [tiers]` and runs Full and Still unless Lite is named (P-CHECKS). `shots` (`check-mo-shots.mjs`, P-SHOTS) plays every shot row with `lib/shot-guard.mjs` riding along: each end frame against a forced redraw, and no payoff before C. Team mo.
- `check-mo-practice.mjs`, `check-mo-extras.mjs`, `check-mo-found-w6.mjs`: `check-mo.mjs practice` (M-PRACTICE): an O2 sheet with one wrong answer per part, a reload, the quiz to a known row, the keyboard path and the give-away scan; `check-mo.mjs extras-x` (M-EXTRAS): X1 and X2 with real input, one wrong answer per step, the keyboard and the masks; `found-w6` (W6 package B): the foundations and extras fixes of W6, each block named by its W6-LIST id. Team mo.
- `check-orb.mjs`: the orbital name (`orbHtml` and `.kit .mo-orb`) inside a sentence in Chrome: the letter drawn as an svg (no system font), on the sentence's baseline, the line no taller, the star over the subscript, at 12, 14, 17 and 28 px in Nunito 600 and 700. It reads `src/kit/greek.ts` and `kit.css` as text, so it imports nothing from `src/`. Team design.

## Read first
- `docs/platform/verify.md`: every check and every failure code.
- The usage comment at the top of the script.

## Rules
- SC1 A rule that must hold every time goes in a check here, with a failing and a passing test. A rule that is only written in an `AGENTS.md` can be skipped without anything failing.
- SC2 A failure message says what is wrong and what fixes it, in one line, so the person who hits it needs no other doc.
- SC3 Never loosen a check so that it passes. Fix what it found, or take the rule to the lead.
- SC4 The browser checks use real pointer, touch and key events. Never `.click()` or `.focus()` from script. [D-0013]
- SC5 A script that opens a browser or a server closes it before it exits.
- SC6 A new package goes through the platform team and `pnpm exec expo install` (`docs/platform/expo.md`).
- SC7 Scripts are plain `.mjs` files that Node runs as they are. There is no build step.

## Check your work
- `pnpm exec vitest run repo && pnpm check:repo` for the repo checks.
- `pnpm verify`.
- For `check-browser.mjs`: run it at both sizes against the served build.

## Update when you change this
- A new check or failure code: the table in `docs/platform/verify.md`, and a test in `tests/repo.test.ts`.
- A new script: the list above, and a line in `package.json` if people will run it.
- What a browser check covers: an entry in `docs/verified.md`.
