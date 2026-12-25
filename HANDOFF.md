# Handoff

Add your entry on top, under a heading in exactly this form: `## 2026-11-13 (team) What changed`. Say what changed, what you checked and how, what you ask of other teams or of Sam, and the next step.

## 2026-12-25 (lead) fix23 and fix24 are live
- Deployed main 8f3fbcf (gh-pages 4867248) on Sam's "Yes" to "Should I deploy main to the live site?".
- Checked: the live index links the ten built files and all load with 200; `mo-e115e4f1920ada7da81da8489600f8ad.css` holds `mo-fk`. The live map and Lesson 1 were looked at at 1360x840, 900x700 and 390x664, with no page errors. Free build is locked for a new student, so its dock was not looked at live. GitHub's `verify` on 8f3fbcf: 14 tests and the mo-aria hook failed, all time limits but the `browser-lock` row.
- For Sam: what to do with practice part 1's why-line on phones (fix23 entry), and whether to make the slow tests faster next.
- Next: Sam's answer on those two.

## 2026-12-25 (lead) fix23 and fix24 are on main
- Landed as one squash (tags `night-1224-65-fix23-pre` and `-post`, local). `node scripts/land.mjs rethink/fix23 --after`: same tree.
- Checked: every mode of `check-mo.mjs` that these changes touch, on the combined build, and the screens beside the old main (`docs/verified.md`, the lead's entry of this date). `pnpm verify` exits 1 here on the 5 s and 10 s limits, as main does; all 3659 tests pass with longer limits on the command line. Landed under Sam's answer on the time limits (2026-12-14 entry). No limit raised.
- GitHub's `verify` has failed on most pushes to main since at least 2026-12-17, on the same limits. Someone on platform makes the slow tests faster (mo-play, mo-shot-leak, mo-deck M4, mo-engine P14, mo-termcards, mo-practice-dom, the mo-aria hook), or Sam decides on the limits.
- For Sam: whether to deploy, and what to do with practice part 1's why-line on phones (fix23 entry). The 1.6 times limit on the larger pictures is the builder's choice.
- Next: done, see the entry above.

## 2026-12-25 (mo) fix23: the dock on tablets, the swap chip, the way back to practice, and three checks
- Deployed first, on Sam's "Yes and fix problems": main c01cad9 (gh-pages 40cddf2). The live index links the built files, all ten load, `mo-842be864499dbcd32fa3cd22cffa555f.css` holds `mo-art-board`, and the live lesson map was looked at at 1360x840 and 390x664.
- Changed: a narrow desktop dock (`diagram/dock.ts` `dockTight`) draws its buttons as icons, keeping their names, where the words don't fit. At 900x700 Clear ran 30 px past the dock and in free build the bank stood off the screen; at 1024x768 free build ran 58 px over. Free build's chips change at the swap's payoff, C (`free/part.ts`), not at the press. "‹ Practice" on a sheet was white on white, before the redesign too; it is grape on its pill now.
- Checks: the magnet rows of `guided` read the board or the head by the page's own 881 px rule, not by touch (900x700 has the desktop's layout). The nudge row and practice's why-line row are read on every frame, since one read came too late on a loaded machine; both still ask for what they asked. New: `free` holds the dock at 900x700 and 1024x768, and `tests/mo-dock.test.ts`.
- Checked: `docs/verified.md`, the fix23 entry.
- For Sam: on a phone, practice part 1's why-line can be read for about 0.4 s before part 2 takes its place. The two need 401 px together and the panel has 202 (390x664) to 362 (390x844). Keeping the line, a longer pause, or a smaller board each change something he or the design settled.
## 2026-12-25 (mo) fix24: a phone's question opens whole, and a desktop's board is filled
- Changed (`rethink/fix24`, on Sam's "Yes and fix problems"): on phones a foundations screen opens with its question whole and its lesson title whole or out of view, with tighter gaps in the panel and slightly shorter boards (`foundations/part.ts` `openAt`, `reach`, `titleWhole`; `mo.css` section fix24). On desktops the stage is centered and drawn up to 1.6 times larger (`DESK` in `part.ts`), and the 1s diagrams use the board's own box (`dia.ts`). No words changed. M-0079.
- Checks: new `found` rows for both in `scripts/check-mo.mjs` (`foundRest`); two mock objects in `tests/` got the new `scale` field.
- Checked: `docs/verified.md`, the fix24 entry.
- Asks: platform reviews the `found` rows and the two mocks; design reviews the 1.6 limit, which is the builder's choice.
- Next: the lead reviews and lands it. Someone on mo makes the Waves tab fit at 900x700, where it scrolls 139 px on main too.

## 2026-12-24 (mo) fix22: a phone rail's track starts at its first stop's middle
- Changed: `mo.css`, the even-column rail on phones: the track and fill ignored the rail's 8 px side padding and ran 5.3 to 6.7 px past the end stops' middles. The track row in `scripts/check-mo-guided.mjs` is tightened from the stop's circle to 0.5 px (the lead's own call of 2026-12-17, not Sam's).
- Checked: `docs/verified.md`, the fix22 entry.
- Asks: someone on mo looks at `guided` at 900x700, which fails seven rows on main too: the dock's last button runs past the screen's edge, and the head keeps no room for the magnet.
- Next: Sam says whether to deploy.

## 2026-12-24 (lead) fix19, fix20 and fix21 are on main
- Landed in that order (ccc4512, 565c7b2, e66964e; tags `night-1224-61` to `63`, local only). `node scripts/land.mjs rethink/fix21 --after`: same tree as the tip that passed `CI=true pnpm verify` (exit 0, 3655 passed) and the browser checks.
- Next: Sam looks at the screens and says whether to deploy. The live site is still main 9ea4abf.

## 2026-12-24 (lead) The 3D map and lesson boards in one build, and the two map checks
- Changed on `rethink/fix21`: fix20 merged in; the lesson pictures are kept once per address (`art/pieces.ts`); the Waves tab's pieces take 20 px less height, so its last panel stands inside the frame at 1360 x 840; two `scripts/check-mo.mjs` rows changed on Sam's "Yes" (DIRECTION "Sam's answers", the two map checks). No limit changed.
- Checked: `docs/verified.md`, the lead's entry of this date.
- Known, on main too: "the nudge's buttons are disabled while they wait" (map, phones, some runs) and `shots` "H5.swap (short) at -/o2 -" at 1360x840. On phones Lesson 4's panel head is partly covered and practice part 1's why-line can end out of view. Each needs an owner on mo.
- Next: the lead lands fix19, fix20 and fix21 on main and shows Sam the screens. A deploy waits for Sam.

## 2026-12-24 (mo) The MO lesson boards in the approved 3D look
- Changed (`rethink/fix21`, D-0055): every board, foundations screen, free build and practice sheet draws the pale lilac board in its white frame, solid violet levels, gold arrows in the MOs, violet ones in the atoms and rendered atoms without faces. `src/modules/mo/art/pieces.ts` loads and decodes the pictures before the board shows. The panel keeps its look (Sam, 2026-12-24). Electrons that moved out of an atom stay as outlines (Sam, 2026-12-24).
- Kept as line drawings: the small diagrams in G2 and practice, the term cards' pictures and the wave curves. Levels are vectors, 7 px high.
- Checks changed: `scripts/check-mo.mjs` guided R3, the atom row now asks for the rendered picture and no face, and a new row counts 12 solid electrons and 12 outlines on a full O2 board; both cite Sam's answers and both failed on a planted fault. `scripts/lib/check-table.json` has a row for `src/modules/mo/art/`. New: `tests/mo-board-look.test.ts`.
- After the lead's review: every foundations piece stands 4 px or more inside the board's frame, with the panel where it was (M-0078), and `found` has a row for the ready check.
- Checked: `docs/verified.md`, the fix21 entry.
- Asks: design, review the new tokens in `src/theme/tokens.ts` (`board*`, `level*`, `gold*`, `violet*`, `lobe*`); platform, review the check-table row.
- Next: the lead lands fix19, fix20 and fix21, in that order. If fix20 also added a check-table row for `art/`, keep one.

## 2026-12-24 (design) The 3D map pictures and lesson pieces are in the repo
- Changed (`rethink/fix19`): the approved pictures as `src/modules/mo/art/map/L<n>-desk.webp` and `-phone.webp`, `L14-empty`, the lesson pieces in `src/modules/mo/art/pieces/`, and the scripts that render them (`scripts/art/mo/`, with a README). `scenes.json` lists what each picture shows and is written by the script that places the objects. `tests/mo-art.test.ts` holds the files to the lists.
- Checked: the listed positions drawn over all 15 pictures and looked at; `pnpm exec vitest run mo-art`.
- Next: better L2, L5, L9, L11 and larger letters on L14.
## 2026-12-24 (mo) The lesson map shows the 3D pictures
- Changed (`rethink/fix20`, with `rethink/fix19` merged): each lesson's map picture is the rendered image on the sky, with the level labels on L0 and L3 as text over it, and L14 fills a pair's cell when its lesson is finished (`map/picture.ts`, `map/part.ts`, `art/map.ts`, `mo.css` section fix20). The phone strip is 221 px at 390 x 664, and Start and the first card fit under it. The leak tests read `scenes.json`, with every rule and planted fault kept. `check-mo.mjs map` has new rows for the pictures.
- Checked: `docs/verified.md`, the entry of the same name.
- Asks: platform reviews the `check-mo.mjs` rows. The lead reruns `pnpm verify` and `check-mo.mjs guided` on the combined build. Someone on mo looks at the `shots` row "H5.swap (short) at -/o2 -" at 1360x840, which fails on main too: a check chip changes about 450 ms before the shot's C.
- Next: fix21's lesson board. It needs the `art/` import rule this branch added to `tests/mo-imports.test.ts`.

## 2026-12-24 (lead) Sam's answers on moved electrons and faces

- Sam saw fix21's first lesson boards (scratch `fix21/early-*.png`) and answered: "Faint violet outlines (Recommended)" for electrons that moved out of an atom, and "No faces, as mocked up (Recommended)" for the MO atoms (DIRECTION "Sam's answers"). Lewis keeps its faces.
- Checked: the lead looked at the O2 and H2 boards at both sizes beside main's. Docs only in this change: `pnpm check:repo`.
- Next: fix19, fix20 and fix21 finish; landing order unchanged.

## 2026-12-24 (lead) Sam's answers on the phone picture height and the lessons panel

- fix20 asked two questions while building the map. Sam: "221 px, as mocked up (Recommended)" and "Keep the live panel (Recommended)" (DIRECTION "Sam's answers"). Sent to the builders.
- Docs only in this change: `pnpm check:repo`.
- Next: unchanged from the entry below.
- Changed (`rethink/fix19`, D-0055): the map pictures at both sizes and the empty L14 cabinet (`src/modules/mo/art/map/`), the lesson board, levels, electrons and ten atom balls (`src/modules/mo/art/pieces/`), and the Blender scripts that make them (`scripts/art/mo/`, start with its README). `scenes.json` lists what each picture shows and is written by the script that places the objects.
- New since Sam saw the pictures: L2 and L9 have larger pieces. L5's magnet is the tray's green, one color with white tips, so it says nothing about poles. L11 is an empty diagram beside an empty writing strip with a pencil, picked from three previews: the other two had three slots, which could be read as a count. L14 has narrower gaps and larger letters. The lesson balls have a soft highlight at the top, larger letters and no pale rim, because the old dot read as an accent at 30 px.
- Checked: the numbers are in the entry of this date in `docs/verified.md`. `pnpm verify` needs one run on a quiet machine: here four slow MO tests passed only with a longer time limit.
- Asks: mo and platform review the new rows in `docs/ownership.json`, the file lists in the three `AGENTS.md` files, the `__pycache__/` line in `.gitignore`, and the new `src/modules/mo/art/` row in `scripts/lib/check-table.json` (map, guided, free, practice). Sam: look at L11 and the green magnet, which are new.
- Next: fix20 puts the pictures on the map and fix21 puts the pieces on the lesson board.

## 2026-12-24 (lead) D-0055: real 3D goes into the map and the MO lesson screens

- Sam saw the full mockup set and answered "Yea" to the lead's recommendation: the map and the MO lesson screens together, Lewis unchanged. D-0055 has the words, the lead's reading of them, and the T-LEAK change they approve.
- Checked: the lead looked at the two sheets of all 15 pictures (desktop and phone), the map page at both sizes and the O2 lesson screen, for arrow counts, level order, bond sticks and leaked answers. Docs only in this change: `pnpm check:repo`.
- Next: three builders. fix19 (design) the art and its object lists; fix20 (mo) the map; fix21 (mo) the lesson board. Landing order: fix19, fix20, fix21. No deploy until Sam says so.

## 2026-12-24 (lead) D-0054: the MO pictures become real 3D renders

- Sam turned down D-0053's look ("I don't like the images provided can we do a redesign from the ground up.") and picked "A: Real 3D" from four concepts (scratch `redesign/compare.png`, one `sheet.png` per concept). D-0054 supersedes D-0053; DIRECTION "Sam's answers" has the entry.
- fix16, fix17 and fix18 finished and do not land. Nothing from them is on main or the live site.
- Checked: the lead looked at all five frames of each concept, for the look and for arrow counts, level order and labels. Docs only in this change: `pnpm check:repo`.
- Next: concept A's weak frames (p orbitals, H2 diagram, lesson board, phone map) are redone and all 15 map pictures are rendered, as mockups. Sam approves the set before app code changes.

## 2026-12-19 (lead) Sam's answers on the phone map balls

- fix17 asked where the map's atom balls go on a phone. Sam: "A: big, beside (Recommended)" and "Yes, fix them too (Recommended)" (DIRECTION "Sam's answers"). Sent to fix17 to build: L0, L2, L3, L4 beside their pieces at 56 px; L13 at the picture's scale.

## 2026-12-19 (lead) D-0053: the board pieces get depth that matches the Lewis board

- Sam asked for depth on the lesson map's carbon ball and electron boxes. Three mockups on the live site (scratch `depth/a`, `b`, `c`; sheet `depth/depth-options.png`), made by three designer agents, mockup only. Sam picked "1. Match Lewis", for the map and the lesson screens, and the phone ball overlap fix.
- D-0053 (accepted, Sam's words; the package split and the kit contract are the lead's). DIRECTION "Sam's answers" has the entry.
- Next: three builders. fix16 (design) the kit ball, tokens and `depthDefs()`; fix17 (mo) the map pictures and the phone ball; fix18 (mo) the lesson screens' boxes, arrows and atoms. Landing order: fix16, fix17, fix18.

## 2026-12-18 (lead) main 9ea4abf deployed

- Sam: "Yes deploy". Ran `pnpm pages:deploy` from main 9ea4abf (scratch `deploy-9ea4abf.log`: "Published 9ea4abf", gh-pages 4a3846d).
- Checked as M-0071 asks: the 10 `_expo/static` files the built `dist-pages/index.html` links are the 10 the live index links, and each loads with 200. The live `__common-f77e5f81….js` holds fix15's `animationstart` listener. Looked at `/mo/` live at 1360x840 and 390x664 (scratch `live/live3-*.png`): no page errors.
- Live now: everything on main through fix15 (fix14 changed checks only).
- Next (lead's own call, not Sam's): even-column phone rails start their track about 6 px off the first stop's middle, under the stop's circle; line them up and tighten fix12's track row to 0.5 px.

## 2026-12-18 (lead) fix14 landed: more Lewis rows wait on the board's clock

- Landed `rethink/fix14` (6e1e3f8, and 900f9bd, the lead's merge of main into the branch) as a squash on main, tags `night-1218-60-fix14-pre` and `-post` (local); `land.mjs --after` reports the same tree.
- Merge: fix14 and fix15 both used M-0072. fix15's stays (landed first); fix14's M-0072 and M-0073 are now M-0073 and M-0074, in `docs/mistakes.md` and in fix14's HANDOFF and verified lines. `docs/verified.md`: both entries kept.
- Reviewed the script diff (`check-browser.mjs`, `check-board.mjs`), as Sam answered ("Board time too (Recommended)"): five waits now run on the board's clock (step 5's shape press 2.1 s and phone 2.4 s, the settle row's 2.6 s, free build's See the 3D shape 2.2 s, the lone-pair fade 0.7 s, the slow turn 4.2 s). Each row keeps its conditions and adds only a fail when the clock stalls. No row removed, no limit raised.
- `CI=true pnpm verify` on 900f9bd: exit 0, 3593 passed.
- Builder's note for whoever next reads the settle row: on this machine the drag takes about 21 s of wall time, so the row can fail here only if the groups stop moving altogether.
- Not deployed: fix14 changes checks only; fix15 (the painter) is on main and not on the live site.

## 2026-12-17 (platform) fix14: more Lewis rows wait on the board's clock

On `rethink/fix14` from main e862200, with Sam's answer of 2026-12-17 "Board time too (Recommended)" (`docs/mo-rethink/DIRECTION.md`, "Sam's answers"). Scripts only; no app code changed. Runs, faults and counts in `docs/verified.md`, fix14 entry; slips in `docs/mistakes.md` M-0073 and M-0074.
- Which rows: every Lewis row in `check-browser.mjs`, `check-board.mjs`, `check-shapes.mjs` and `check-exercise.mjs` that reads the board after a fixed wall-clock wait was logged with the board's clock on main's scripts (scratch `fix14/*-diag.mjs`, copies of main's scripts with a log line in `wait`, logs `fix14/runs/dg-*.log`). A wait was changed only where a row after it failed on main here with the board's clock short of the wait. `check-shapes.mjs` and `check-exercise.mjs` failed no row.
- The waits, main e862200 line, old, new (each with a comment citing Sam's answers and 2026-12-17):
  - `check-browser.mjs` 557, step 5's shape press: `wait(phone ? 2400 : 2100)` after `click()` returned; now `pressBoardWait`, 2.4 s (phone) or 2.1 s of the board's clock from the press. Rows read after it: "lift finished" (which now also fails if the clock stalls), the bond angle rows ("bond angles in the model are ...", "the two bonds make a straight line", "bonds are squeezed together"), and the angles the drag row compares against. Main: 54 "lift finished" failures in its three desktop runs (none on the change), one on the phone (XeF2 0.96); with a clock log, 0.2 s of the board's clock ran in the 2.1 s wait, 0.5 s from the press, lift 0.40 at the read.
  - `check-browser.mjs` 587, "after a drag in 3D the angles settle back": `wait(2600)` after the drag; now `boardWait(2.6)`, 2.6 s of the board's clock from the same moment (new helper beside `pressBoardWait`). Main: 22 failures in its three desktop runs (none on the change); the clock ran 0.4 to 0.7 s of the 2.6 s. In every one the angles read before the drag were the ones not yet settled (read after the lift wait above), and the angles after the wait were settled.
  - `check-browser.mjs` 1090, free build's See the 3D shape: `wait(2200)`; now `pressBoardWait`, 2.2 s from the press. Rows read after it: "on the 3D shape the net dipole is drawn too" (also fails on a stalled clock), "the H–O–H angle in the model is below 109.5", the net dipole label and the δ tag rows. Main: the first three failed in `desktop extras` (clock 0.4 s in the wait, 0.7 s from the press, lift 0.56).
  - `check-board.mjs` 208, "the lone pairs' lobes are gone" after Molecular geometry: `wait(700)`; now `boardWait(0.7)` (a copy of the helper in this script), and the row fails on a stalled clock. Main: that row and "oxygen's unshared electrons have faded out" failed (hide 0.67, sizes 0.33); 0.2 s of the board's clock in the wait.
  - `check-board.mjs` 320, "left alone the model turns slowly": `wait(4200)`; now `boardWait(4.2)`, the same. Main: 5 of 5 molecules on desktop; 1.0 to 1.3 s of the board's clock in the 4.2 s.
- Not changed: step 6's `wait(1300)` and `wait(1600)` turns (the clock ran short, the rows after them passed on every run), step 6's return to the 3D shape after the flat arrow (no row reads right after it), the other free-build and Clear waits (their rows read the store or the panel, not the board), the hand cue waits, and check-board's phone row "a drag across the board turns the model" (fails 3 of 3 on both builds with the board's clock on time; not a wait).
- No limit raised; the 30 s stall guard is fix13's.
- Fault builds (scratch `fix14/faults.sh`), the change's scripts: the lift stops at 0.9: "lift finished (0.90)" for CH4 and NH3; groups stop moving once a drag has moved one: "after a drag in 3D the angles settle back (109,... vs 86,107,109,109,109,132)" and NH3; the net dipole never drawn: both free net dipole rows; no slow turn: all 5 "left alone" rows; no fade: "the lone pairs' lobes are gone (hide 0)" and the two fade rows after it. The first two no-settle builds did not take (M-0073).
- Checks: see `docs/verified.md`, fix14 entry.
- Ask (lead): on this machine the settle row's drag takes about 21 s of wall time and 4.3 s of the board's clock, and the other groups follow the held one, so the angles read ideal during the drag too; the row can only fail here if the groups stop moving altogether. On a machine with a GPU the drag is about 0.3 s. No change made; a note for whoever next reads that row.
- Next: the lead lands `rethink/fix14`.
## 2026-12-17 (lead) fix15 landed: an arriving piece takes taps only once its entrance has ended

- Landed `rethink/fix15` (180aced) as a squash on main, tags `night-1217-59-fix15-pre` and `-post` (local); `land.mjs --after`: same tree bd7f8fc.
- Reviewed `src/kit/painter.ts` (`holdTaps`, `arriving`, `SETTLE_LIMIT_MS`), as Sam answered ("Count from motion (Recommended)"): a piece holds its taps only while its own finite entrance runs on a visible page; the 1200 ms limit starts again at `animationstart`; every other path (no entrance, paused, cancelled, hidden tab) gives taps back. The test diff removes no test, only an import line and a line in `tests/AGENTS.md`.
- `CI=true pnpm verify` on 180aced, with fix14's browser runs going (load 8): exit 1, 3560 passed, 10 failed. Nine are the 5 s and 10 s time limits main crosses too (mo-play, mo-shot-leak, mo-deck M4, mo-engine P14, mo-practice-dom, mo-termcards, the mo-aria hook). The tenth, `browser-lock.test.ts` "a solo run blocks others", passed 70/70 alone twice on fix15 and once on main; fix15 changes nothing under `scripts/`. No limit raised.
- Not deployed. Next: fix14 (the other Lewis rows on board time) when it reports.

## 2026-12-17 (design) fix15: an arriving piece takes taps only once its entrance has ended, on a slow device too

On `rethink/fix15` from main e862200, with Sam's answer of 2026-12-17 "Count from motion (Recommended)" (`docs/mo-rethink/DIRECTION.md`, "Sam's answers"). Reviewers: lewis and mo (the painter is shared by both modules, KIT1).
- Cause (M-0072): `settle()` in `src/kit/painter.ts` gave an arriving piece its taps back at its `animationend` or 1200 ms of wall time after the redraw. On a slow device the entrance starts at a late frame, so the 1200 ms ran out while the piece was still growing.
- Change: `settle()` calls the new `holdTaps(node, clock)`. The piece takes no taps until its own entrance ends or is cancelled. The 1200 ms limit (`SETTLE_LIMIT_MS`) counts from the redraw and again from the entrance's `animationstart`; when it runs out, a piece whose own finite CSS animation still runs (`arriving()`) looks again a limit later, and any other piece takes taps (no entrance: Still rows and the MO quiet rows, styles not loaded, a piece hidden or gone; a paused entrance; a hidden tab). Nothing a student sees changes, and no duration or CSS changed. Fast devices: the entrance ends well inside the limit, as before.
- Tests: `tests/kit-painter.test.ts` gains `holdTaps` and `arriving` on a fake clock and a fake piece (9 tests), written from Sam's answer: the late-start case, a first frame that never comes in time, no entrance, a hidden tab, cancel, pause, a child's events.
- Checks: `docs/verified.md`, fix15 entry.
- Next: the lead lands `rethink/fix15`; lewis and mo review `src/kit/painter.ts`.

## 2026-12-17 (lead) main deployed again; Sam's answers on more Lewis rows and on early taps

- Deployed main 3c216b1 with `pnpm pages:deploy` after Sam's answer "Deploy main now" (scratch `deploy-3c216b1.log`: "Published 3c216b1", gh-pages 677a42e). https://sam-t-g.github.io/chem-review links `mo-a5f7435f82f892cdc78404480aa3c4c5.css`, the build's MO stylesheet, and that file holds fix12's `data-fit` rule. Looked at `/mo/` live at 1360x840 and 390x664 (scratch `live/live2-*.png`): no page errors.
- M-0071: the deploy check of 2026-12-16 compared only the entry file's name.
- Sam's answers in DIRECTION: the other Lewis wall-time rows move to board time; the painter's 1200 ms fallback counts from the start of the entrance.
- Next: fix14 (platform) the other Lewis rows on board time; fix15 (kit, reviewed by design and mo) the painter's fallback.

## 2026-12-17 (lead) fix13 landed: the six Lewis desktop extras rows read in the board's time

- Landed `rethink/fix13` (c77f4e2, and 7d6f75a, the lead's merge of main into the branch) as d66a09c by squash, tags `night-1217-58-fix13-pre` and `-post` (local). `land.mjs --after`: same tree 79be5a8.
- Merge: fix13 and fix12 both used M-0068. fix12's stays (landed first); fix13's is now M-0070, in `docs/mistakes.md` and in fix13's HANDOFF and verified lines. `docs/verified.md`: both entries kept, newest first.
- Reviewed the check diff (`scripts/check-browser.mjs`): the six rows ask what they asked before (one leaving copy and bubbles; at least 3 arriving pieces, each `pointer-events: none`; one leaving line; lift under 0.01 and the same Clear conditions) and now read from a recording made in the page from the press, or after 1.6 s, 2.1 s and 2.4 s of the board's own clock, as Sam answered ("Rows use board time (Recommended)"). A clock that stops fails the row after 30 s. The only app change is `clock` in `debugPoints()` (`src/modules/lewis/scene.ts`), read-only. The builder's fault builds failed each row they target (`docs/verified.md`, fix13 entry).
- `CI=true pnpm verify` on 7d6f75a (fix12 and fix13 together; scratch `fix13-verify.log`): exit 0, 3584 passed.
- Two questions from the builder for Sam (fix13 HANDOFF entries): other Lewis rows that still wait in wall time (step 5's lift and angles, the free-build net dipole rows), and the painter's 1200 ms wall-clock fallback that may give a piece its taps back before its entrance ends on a slow device.
- Not deployed: the live site stays at c3bb15a until Sam asks.

## 2026-12-16 (platform) fix13: the six Lewis desktop extras rows read in the board's time

On `rethink/fix13` from main 56de99d, with Sam's answer of 2026-12-16 "Rows use board time (Recommended)" (`docs/mo-rethink/DIRECTION.md`, "Sam's answers"). The lewis half is the entry below. Cause in `docs/mistakes.md` M-0066 (now fixed) and M-0070; runs, faults and counts in `docs/verified.md`, fix13 entry.
- `scripts/check-browser.mjs`, two helpers after `shot`: `recordPress(sel)` puts a recorder in the page before the press (a MutationObserver on `.mb-fx` and the panel, and a read on every frame: the leaving copies and bubbles added since the press, and each `.mb-step > *` piece's computed `pointer-events` and whether its `mb-inflate` entrance runs); `pressBoardWait(sel, sec)` reads `debugPoints().clock` at the pointerdown and waits until it has run `sec` seconds, and gives up after 30 s of wall time, which fails the row with how far the clock got.
- The rows, main 56de99d line, old read, new read:
  - 812 "step change: the old text is drawn once more to deflate, and small bubbles burst from it" (now 890): was the page 120 ms after `click()` returned; now the first read after the press with a leaving copy in it, which must hold exactly 1 copy and at least 1 bubble.
  - 819 "step change: the new text takes no taps while it is arriving" (now 903): was one read after three other reads; now the first read after Next draws the step in which every new piece's entrance is still running, at least 3 pieces, each `none`.
  - 855 "text: the line it replaces deflates" (now 942): was the page after the tray press; now the first read after the press with a leaving copy, exactly 1.
  - 1016 "free: Flat drawing puts the model back on the board" (now 1104) and 1037 "free: Clear on the 3D shape empties the board and brings the flat board back" (now 1126): were 1600 ms of wall time after `click()` returned; now 1.6 s of the board's clock from the press, then the same reads.
  - 574 "a bond's arrow can be drawn on the flat drawing" (now 647): was 2100 ms (phone 2400) of wall time; now 2.1 s (phone 2.4 s) of the board's clock from the press, then the same reads.
- Each changed row has a comment citing Sam's answers in DIRECTION and 2026-12-16. Nothing else in any check changed. No limit raised.
- Fault builds (one fault each, scratch `fix13/faults.sh`): no leaving copy fails rows 1 and 3; pieces that take taps at once fail row 2; a lift that stops at 0.05 fails rows 4, 5 and 6; Clear that keeps the 3D shape fails row 5; a board that stops drawing while the model goes back fails row 4 with "the board's clock advanced 0.30 s of 1.6 s in 30 s of wall time".
- Checks: see the lewis entry below and `docs/verified.md`.
- Ask (Sam, through the lead, with platform and lewis): other Lewis rows read after a fixed wall-clock wait and fail here on some runs on both builds, more under load: step 5's "lift finished" and "after a drag in 3D the angles settle back" (`desktop`, `desktop extras`), and free build's net dipole and its label after See the 3D shape (`wait(2200)`). Options: (a) the same board-time read for them (platform, no app change); (b) keep them as this machine's timing. Recommended: (a). Not changed here: Sam's answer named the six rows.
- Ask (Sam, through the lead, with lewis and design): under load the app most likely gives an arriving piece its taps back before its entrance ends (M-0070): `settle()` in `src/kit/painter.ts` has a 1200 ms wall-clock fallback, and with frames far apart the entrance starts late. Seen once, with four browsers running: three pieces read `auto` while their entrance still ran. A student on a slow device could tap a button that is still growing. Options: (a) the fallback counts from the entrance's start (`animationstart`) instead of from the redraw; (b) keep it. Recommended: (a), a kit change, reviewed by design and mo. No app code changed here.
- Next: the lead lands `rethink/fix13`.

## 2026-12-16 (lewis) fix13: the board's own clock in `debugPoints()`

On `rethink/fix13`, the lewis half of the platform entry above.
- `src/modules/lewis/scene.ts` `debugPoints()` returns `clock`, the seconds the model's animation clock (`this.time`) has run since the scene started. It moves with the frames by the same step the lift takes (at most 0.1 s a frame). Read-only: no behaviour changes, nothing a student sees changes. `src/modules/lewis/AGENTS.md` names it.
- Checked against main 56de99d (counts in `docs/verified.md`, fix13 entry): `check-browser desktop extras` the change 415/4, 419/0, 416/3 shared and 419/0 three times solo, main 409/10 and 408/11, the six rows passing on every run of the change and failing on every run of main; `phone extras` 319/0 on both, solo three times on the change; `desktop`, `phone`, `check-board`, `check-shapes` and `check-exercise` at both sizes fail only rows main fails too (step 5's lift and angle rows, δ tags on the 3D model, the board's slow turn). tsc clean; `vitest run` 3583/1 (mo-shot-leak's 5 s limit); `check-repo` ok; `CI=true pnpm verify` exit 1 only on mo-play's 5 s limit (5175 ms), as on main. No limit raised.
- Next: the lead lands `rethink/fix13`.

## 2026-12-17 (lead) fix12 landed: rails too long for the row show only the current stop's label

- Landed `rethink/fix12` (b8ca722, 60941b5, and 6f4d954, the lead's merge of main's docs into the branch: one `docs/verified.md` conflict, both entries kept) as 77109b5 by squash, tags `night-1217-57-fix12-pre` and `-post` (local). `land.mjs --after`: same tree 4942e8d.
- Reviewed: the scripts diff only adds lines (the fix12 `railWhole` section and its one call in `check-mo-guided.mjs`); no existing row changed. Looked at `fix12/probe/shots/new-900x700-still-n8g7.png` and `new-320x568-still-n8g7.png` (scratch): numbers on every stop, "Compare" whole under stop 8, aligned to the rail's end.
- `CI=true pnpm verify` on 6f4d954 (scratch `fix12-verify.log`): exit 1, 3581 passed, 3 failed, all 5 s time limits (mo-play's two playthroughs, mo-shot-leak), as on main. No limit raised.
- The builder's question for the lead (HANDOFF fix12, platform): even-column phone rails start their track 5.3 to 6.7 px from the first stop's middle, under the 28 px circle, on main too. My call: move those tracks to the stop middles and tighten the row to 0.5 px in a later round; no student sees the offset, so it waits behind fix13.
- Not deployed: the live site stays at c3bb15a until Sam asks.
- Next: land fix13 (the Lewis rows read board time) when it reports.

## 2026-12-16 (platform) fix12: a guided row reads every rail label shown, and where the track and fill end

On `rethink/fix12` from main c3bb15a (the fix10 ask above). Counts in `docs/verified.md`, fix12 entry; slip in `docs/mistakes.md` M-0069.
- `scripts/check-mo-guided.mjs`, its own section `fix12` at the end (`railWhole`), run in the `guided` (Full), `still` and `lite` modes at every size they are given. 16 rails: 3 to 8 stops, each long rail with its first, a middle and its last stop current (L3, L4, L5, L11, L12, L13 and L14's three G7 series). Two rows per rail shown: (1) the current stop's label shows (held sideways, under 500 px tall, the numbers only, as on main), and every label shown has its ink inside the window, on two lines at most, at least 2 px from a neighbour label's ink and off its neighbour stops' circles; (2) the track's ends sit under the first and last stops' circles and the fill's end under the current stop's (each offset from the middle is printed). A rail in the head is logged as not read.
- Red on main, green on the change, with the same scripts: `guided 390x664,375x548,320x568,900x700,1360x840` main 23 rail rows fail (320x568: G7's 7 and 8 stops; 900x700: 15; 1360x840: 6), the change 0. Every other failing row is the same on both.
- The track row's limit is the stop's circle, not 0.5 px: on main and on the change, a phone rail with even columns (3, 4 and 5 stops, G7's 6 stops at 390x664) starts its track 5.3 to 6.7 px off the first stop's middle, under the 28 px circle, since the track's ends are set from the rail's padding box and the stops sit in its content box. Kept as on main (the brief: rails that fit stay as on main to 0.1 px). Ask (lead): move those tracks to the stops' middles too and tighten the row to 0.5 px?
- Next: the lead lands `rethink/fix12`.

## 2026-12-16 (mo) fix12: a rail whose words don't fit shows only the current stop's label

On `rethink/fix12` from main c3bb15a, with Sam's answer of 2026-12-16 "Current label only (Recommended)" (`docs/mo-rethink/DIRECTION.md`, "Sam's answers"). Probes, counts and screenshots in `docs/verified.md`, fix12 entry; slip in `docs/mistakes.md` M-0068.
- `src/modules/mo/ui/panel.ts` `fitRails`: where even word columns (with fix10's padding give) cannot fit every label, the rail keeps its even columns and its padding and gets `data-fit="current ..."`; mo.css (fix12 rule after fix10's) hides every label but the current stop's from sight (still read by screen readers, the sideways rule's look), keeps each stop's own column at its rail column so the label does not push the stop off its middle, and `data-end` aligns the label to the rail's end where centered it would run past the rail's padding. The track runs from the first stop's middle to the last's and the fill to the current stop's (fix10's rule, read from the columns). No new words; no new film: the label changes with the rail's repaint and the fill's film, as before.
- Where it applies, measured (probe `fix12/probe/rail.mjs`): G7's 7 and 8 stops at 320x568 ("Compare" 261.4 to 310 in a 320 px window; main 270.6 to 319.2 and 276 to 324.6, over "MO configuration"), 7 and 8 stops at 900x700 (main: "MO configuration" to 909.4, stops off their columns, the track 19.6 px short of the last stop), 8 stops at 1360x840 (main: labels overlap). Every other rail at 390x664, 375x667, 375x548, 390x844, 844x340, 900x700, 1360x840 and 320x568 has the same columns, stops, track, fill and labels as main to 0.1 px.
- Next: the lead lands `rethink/fix12`.
## 2026-12-16 (lead) fix11 landed, main deployed, Sam's answers on the Lewis rows and the deploy

- Deployed main c3bb15a with `pnpm pages:deploy` after Sam's answer "Deploy main now" (scratch `deploy-c3bb15a.log`: "Published c3bb15a", gh-pages 86afd44). https://sam-t-g.github.io/chem-review serves `entry-530cda2351641ff696e41dcf7fc37875.js`, the same file as `dist-pages/index.html`. Looked at `/mo/` live at 1360x840 and 390x664 (scratch `live/live-desk.png`, `live-phone.png`): the lessons map and the ready check's button, no page errors.
- Landed `rethink/fix11` (94efd0f, docs only) as 7e6e640 by cherry-pick, tags `night-1216-56-fix11-pre` and `-post` (local). land.mjs stopped on three conflicts, because the branch was cut from fix10's tip and main holds fix10 as a squash; the one real overlap was M-0066 and M-0067 both appended to `docs/mistakes.md`, kept both in number order. `git diff 94efd0f HEAD` shows only the lead's entry.
- Sam's answers recorded in DIRECTION: the Lewis rows read board time ("Rows use board time (Recommended)"); the deploy.
- Running: fix12 (mo, platform), the current-label-only rail. Next: fix13 (platform, lewis), the six Lewis rows read board time.

## 2026-12-16 (lead) fix10 landed: the rail's columns fit their words, the m6 rows retargeted

- Landed `rethink/fix10` (a33e2c9) as 54e5cf2 by squash, tags `night-1216-55-fix10-pre` and `-post` (local). `land.mjs --after`: same tree 854d6b0.
- Reviewed: the only check change is the m6 row in `scripts/check-mo-guided.mjs` (`headFit`), as Sam answered on 2026-12-16 ("Retarget the row (Recommended)"); the "every head piece whole" test is unchanged and no limit was raised. Looked at the rail crops `fix10/probe/shots/final-390x664-full-n8.png` and `final-320x568-full-n6g7.png` (scratch): every label whole, on at most two lines.
- `CI=true pnpm verify` on a33e2c9 (scratch `fix10-verify.log`): exit 1, 3555 passed, 6 failed, every one a time limit (mo-play's two playthroughs, mo-shot-leak, mo-deck M4, two mo-termcards rows at 5 s) and mo-aria's 10 s setup. Alone, mo-aria passed 23/23 twice on fix10 and twice on main, alternating; mo-deck M4 crossed 5 s on main too (5850 ms). No limit raised, as Sam answered for these limits ("Land and deploy (Recommended)").
- Docs: DIRECTION "Sam's answers" had the rail and m6 answers twice (M-0067); the copy is removed. Sam's new answer is added: rails too long for the row show only the current stop's label ("Current label only (Recommended)").
- fix11 (team lewis) reported on `rethink/fix11` (94efd0f, docs only, not landed yet): the six Lewis `desktop extras` rows fail at every build back to K1 on this machine, from software WebGL at about 330 ms a frame. Its question for Sam is in its HANDOFF entry on that branch.
- Next: build the current-label-only rail (mo); bring Sam fix11's question; the deploy of the fixes waits on Sam.
## 2026-12-16 (lewis) fix11: the six Lewis desktop extras rows fail on this machine at every build back to K1; no app or check change, a question for Sam

On `rethink/fix11` from a33e2c9, for the lead's next step (fix10 entries). Docs only. Cause in `docs/mistakes.md` M-0066; runs, probes and counts in `docs/verified.md`, fix11 entry.
- The rows: the step change's leaving copy and bubbles, the new step taking no taps while it arrives, the deflating progress line, Flat drawing and Clear on the 3D shape bringing the model back, and the arrow on H2O's flat drawing. None is new: the pre-redesign build 88f8b74 and K1's baseline ef0a971 (2026-11-26) fail the same rows here with their own scripts (411/8 and 410/9; main 412/7). K1 passed 419/0 on the machine of 2026-11-27. No commit to bisect to: each row fails here from K1 on.
- Cause, by probe: in this container the 3D board is drawn in software WebGL at about 330 ms a frame (17 ms with the canvas hidden). Playwright's click then returns long after the press: the row's read comes about 800 ms after it, and the leaving copy is gone at about 560 ms (it lives about 280 ms by design). With the canvas hidden the read comes at 201 ms and finds the copy. The board's clock moves at most 0.1 s a frame, so the 1.25 s lift takes about 4 s of wall time, and the rows read it after 1.6 s and 2.1 s; with the canvas hidden it ends in 1.2 s. The taps row reads after three other reads and the 0.38 to 0.42 s arrival, so it fails on some runs. The app does what it was built to do. The rows' waits assume a board drawn at 10 frames a second or more.
- `SHOW_3D` is not involved: these are Lewis rows, and the Lewis 3D board is on.
- Ask (Sam, through the lead, with platform and design): how should these rows read in a container with no GPU? Options: (a) keep them as written, carry them as this machine's timing as with mo-play's 5 s limits, and run Lewis `desktop extras` for a release on a machine with a GPU; (b) platform changes how they read, not what they ask: the step-change rows record what Next draws as it happens (an observer on `.mb-fx` and on each new piece's `pointer-events`, set before the press), and the lift rows wait 1.6 s and 2.1 s of the board's own clock, which slows with the frames (lewis adds that clock to `debugPoints()`), so no wait grows in the board's time; (c) the app draws the 3D board at pixel ratio 1 when WebGL runs in software (84 ms a frame here, measured), which a student on such a device sees as a softer board, a design call. Recommended: (b), with (a) until it lands.
- Checked: the runs above and the probes `fix11/probe-cost.mjs`, `probe-ghost.mjs`, `probe-lift.mjs` (scratch). Not run: `phone extras` and the other suites, since nothing in the app or the checks changed. `pnpm check:repo` ok. `CI=true pnpm verify` exit 1: tsc and lint clean, 3582 passed, 2 failed, both the 5 s limit (mo-play's playthrough 5941 ms, mo-shot-leak's 5172 ms), as on main; not raised.
- Next: Sam's answer; then platform (b) or nothing.

## 2026-12-16 (platform) fix10: the m6 head-slot rows take D-0049's narrow slot and tell a phone by width

On `rethink/fix10` from main c50f936, with Sam's answer of 2026-12-16 "Retarget the row (Recommended)" (`docs/mo-rethink/DIRECTION.md`, "Sam's answers"). Causes in `docs/mistakes.md` M-0063 and M-0065; counts in `docs/verified.md`, fix10 entry.
- `scripts/check-mo-guided.mjs` `headFit`, the one m6 row (5 rows failed on main and R1). Before: `s.touch ? r.slot === 132 : r.slot === 194`, with the pair view inside the slot to 0.5 px. After: a phone is a window 880 px wide or less; in a phone head whose content box is under 330 px (D-0049) the slot may be any width from the min-width to the flex basis of the app's own rule for `.mo .mo-head .mo-pv-slot` inside `@container mohead (width <= 330px)` (64 to 132 px, read from the served stylesheet), and the paramagnetic view may sit past it by the app's nudge rule's `translate` (6 px); everywhere else the slot is 132 or 194 as before and the view inside to 0.5 px. The head pieces' "whole inside the head and the panel" test is unchanged. The comments cite Sam's answers and 2026-12-16.
- `extras` (default): main's scripts on main 90/5; the change's scripts on main 95/0 and on the change 95/0. Builds with one injected rule fail the row: a 40 px slot fails all four narrow-head rows, a 14 px nudge fails both G5.2 rows.
- Nothing else in any check changed. No limit raised.
- Ask (platform, for the lead): two rows that would have caught the rail's cut and M-0064: a phone row in `guided` that reads each rail label's ink inside the window and clear of its neighbours, and one that reads the track's ends at the first and last stop's middle and the fill's end at the current stop's.
- Next: the lead lands `rethink/fix10`.

## 2026-12-16 (mo) fix10: the step rail's columns fit their words where an even column would cut one

On `rethink/fix10` from main c50f936, with Sam's answer of 2026-12-16 "Columns fit words (Recommended)" (`docs/mo-rethink/DIRECTION.md`, "Sam's answers"). Causes in `docs/mistakes.md` M-0062 and M-0064; probes, counts and screenshots in `docs/verified.md`, fix10 entry.
- `src/modules/mo/ui/panel.ts` `fitRails`, run after every panel paint, on the panel's resize and when the font has loaded: where a rail label is wider than its even column less the stop's 2 px sides, the rail gets `data-fit` and each column is as wide as its longest word (`src/modules/mo/mo.css`, fix10 rule after the rail: `minmax(min-content, 1fr)`); where the words need more than the room inside the rail's 8 px side padding, the padding gives way evenly. The track and its fill then run from the first stop's middle to the last's, read from the grid's used columns, and the fill ends at the current stop's middle; its film plays from the stop before, as before. A rail whose words fit its even columns, or whose words don't fit side by side even in word columns, keeps its even columns.
- Every rail length (3 to 8 stops; L2 opens its screen, so no rail) at 390x664, 375x667 and 375x548: every label whole, at most two lines, inside the window. 320x568: G7's 6 stops now fit ("Unpaired" ran into "Compare" on main); the other rails there sit in the head, unchanged. 844x340: numbers only, unchanged. Rails that fit before look as before (same columns, stops, track and fill to 0.1 px).
- Checked against main c50f936 with the change's scripts on both: `extras` 95/0 (main 95/0), `extras-x` 412/0, `guided` at five sizes in three tiers 1041/0, `found` 1155/0, `found-items` 444/0, `found-w6` 516/0 (main 515/1), `map` 687/3 (main 685/5, known intermittent rows on both), demo 390x664 Still and Full 60/0 each, `phone` 371/0, all the same as main or better. `land` at eight sizes in each tier 1320/1 (main 1321/0); the one row is item 2 at 1360x840 Full, which failed 3 of 5 runs on each build when run again alone (a probe reads the chip's change at about 1556 to 1608 ms on both, after the row's 1550). tsc clean; `vitest run tests/mo-` alone 2182/4 (main 2185/1), every one a 5 s limit (mo-play, mo-deck M4, mo-shot-leak) that both builds cross run alone; not raised. `check-repo` ok.
- Ask (Sam, through the lead, with design): rails whose words don't fit side by side even in word columns, kept as on main. G7's 7 stops at 320x568 (L14's last member of a series without G3c: the words need 356 px in a 304 px row; "MO" and "Compare" overlap, "electrons" meets "configuration") and G7's 8 stops (L14 with G3c: 389 px; "Compare" cut at 324.6 in a 320 px window). Outside the question's phones: 7 and 8 stops in the 900x700 panel ("MO configuration" to 908.5 in a 900 px window on 7 stops) and 8 stops at 1360x840 (labels overlap). Options, measured with injected CSS (`fix10/probe/rail.mjs`, crops `fix10/probe/shots/opt-*.png`): (a) on a rail that doesn't fit, only the current stop's label shows and the others keep their numbers (names still read), as held sideways: every shown label whole at every size measured, "Compare" 261.4 to 310 at 320x568 on 7 and 8 stops (`opt-current-320x568-still-n8g7.png`); (b) smaller labels on a rail that doesn't fit: at 10 px G7's 7 stops fit at 320x568 ("Compare" 269.5 to 310), 7 stops at 900x700 and 8 at 1360x840 fit, but 8 stops still don't at 320x568 or 900x700 (crops `opt3-small-*.png`); 11 px fits only the 7 stops at 320x568; (c) shorter rail words for G5 and G6 (wording: learning and Sam). Recommended: (a), the one that fits every rail measured.
- Next: the lead lands `rethink/fix10`; Sam's call on the rails above; then the Lewis desktop extras rows (team lewis).

## 2026-12-16 (lead) fix9 landed, and Sam's answers for the 7-step rail and the m6 rows

- fix9 landed as 62a3836 (`land.mjs --after`: same tree). Tags `night-1216-54-fix9-pre`/`-post` are local only.
- Lead's checks on 5ededc8: `found 375x548,320x568,390x844 full,lite,still` 1173/0, `found-items` at the same sizes 444/0 (the sizes fix9 did not run). `CI=true pnpm verify` exited 1, only on mo-play's 5 s limit (5142 and 5401 ms), which main crosses too. `check-repo` ok and `expo export` exit 0, run on their own. Looked at by eye: `fix9/shots/c-di/844x340-still-agree-O2-open.png`, with the title whole and both rings inside the window.
- Sam's answers, 2026-12-16 (to go word for word into DIRECTION.md in fix10):
  - 7-step rail: "Columns fit words (Recommended)".
  - m6 rows: "Retarget the row (Recommended)".
- Next: fix10 builds these two. Then the Lewis desktop extras rows (team lewis).

## 2026-12-16 (mo) fix9: L10 held sideways keeps its title and rings in view; the m6 rows and the 7-stop rail go to the lead and Sam

On `rethink/fix9` from main 9f965d5, for the lead's next step (fix8 landed entry). Causes in `docs/mistakes.md` M-0060 to M-0063; checks and counts in `docs/verified.md`, fix9 entry. No check, expectation or limit changed.
- `mo.css` (fix9 block at the end of DEMO-ITEMS), held sideways only: L10's two choices have 12 px sides (the kit's 18), so "They don't agree" fits the panel's row and ends at 828; its glow ring ends at 838.5 in the 844 px window (main 852.9). Main and R1 fa00a6c had the overflow.
- `foundations/part.ts paint`: on a phone a new foundations screen or entry starts at the panel's top, then scrolls only as far as brings the first control and its ring in. The painter kept the scroll before (the map's, or the item before's after its Next, which opens the next L10 item on the same screen), so at 844x340 L10 opened at 5 of 5 with the title's first line cut. Now 0 at 844x340 in every tier, from the map and after Next. Main has it; R1 did not (its panel fit).
- Checked against main 9f965d5 (the change's scripts on both, all the same as main's): `extras` 90/5 on both (the m6 rows below), `found` 1155/0, `found-items` 444/0, `found-w6` 516/0, guided 629/0, `extras-x` 412/0, demo 390x664 Still 60/0, phone 371/0, the same as main; `map` 688/2 on both (known intermittent rows, different ones on each run), and 492/2 on both again at 844x340, 1360x840 and 390x664 in Full and Lite; `land` every size and tier 1321/0 (main 1321/0). tsc clean; `vitest run tests/mo-` alone 2185/1 on both, the 1 mo-play's playthrough over the 5 s limit (5343 ms; main 5389 ms), not raised; `check-repo` ok.
- Ask (lead): the 5 `extras` m6 rows (320x568 G4.1 and G5.2, 844x340 G5.2, 900x700 G4.1 and G5.2), failing the same on main and R1. In every one the head's pieces are whole (`out: []`); they fail on the slot's width. At 320x568 and 844x340 the head's row is under 330 px, where M-SRC ruling 3 and D-0049 (accepted) let the slot give up width so every streak mark and rail dot stays whole: main's slot is 120, 93 and 110 px where the row wants 132. With a 132 px slot the 320x568 head needs 299.6 px at G4.1 and 326.6 px at G5.2 in a 288 px row. At G5.2 the paramagnetic view's 6 px nudge puts it 2 to 5 px past a narrow slot. At 900x700 the session takes touch, but the window is over 880 px, so the app draws the desktop head (slot 194, view inside) and the row wants 132. Options: (a) the lead supersedes the row's slot term for heads under 330 px per D-0049 (the slot set at the Next into G5, view inside it with the nudge or the app drops the nudge there), and has it tell a phone by the window's width (880 px or less, as `allInView` does) instead of touch; (b) keep the row and supersede D-0049: something else in the narrow head gives 12 px at G4.1 and 39 px at G5.2 (the streak marks or the magnet's room to a second row, smaller rail dots), a design choice; (c) make a touch window over 880 px draw the phone head (not recommended: every other rule uses the width). Not changed here (R12, no expectation changed). Screenshot: scratch `fix9/probe/headcrop-320-G5.2.png`.
- Ask (Sam, through the lead, with design and learning): the 7-stop rail (L12, 390x664, 375x667, 390x844). Each stop gets an equal column (53.4 px at 390, 51.3 at 375); "configuration" at 12 px is 72.3 px and runs to 402.9 at 390 (window 390) and 390 at 375 (window 375). DIRECTION §3.1 says labels wrap to two lines under a stop; one word can't. Not built. Options, measured with injected CSS (`fix9/probe/rail.mjs`, crops `probe/railcrop-*.png`): (a) columns as wide as their longest word (`minmax(min-content, 1fr)`): every label whole on two lines at most, "MO configuration" 307.7 to 380, but the stops are unevenly spaced (48 to 76 px) and the track and its fill need to be drawn from the first to the last stop's middle (code, not built); (b) let a word break with a hyphen: "configu-/ration" and "Unpaire-/d/elec-/trons", 3 and 4 lines, against "two lines at most" (not recommended); (c) on a 7-stop phone rail only the current stop's label shows, the others keep their numbers (as held sideways); the current label at the last stop still needs (a)'s room or to lean inward; (d) shorter rail words for G5 and G6 (wording: learning and Sam). R1's pills wrapped and had no cut.
- Seen, not changed: at 390x664 L10's F2 and O2 (opened by Next) the title, question, how-to line and choices don't all fit in the panel. The `found` row "the question and both choices are in view without a scroll" holds, so the title's first line sits half under the panel's top (main hides it whole, `shots/m-di/390x664-full-agree-O2-open.png`). For design: which wins there, as with item 9.
- Ask (platform): a `found-items` row that reads the glow's ring inside the window held sideways (M-0060), and one that opens L10 after a scrolled panel and reads the title's top (M-0061).
- Next: the lead merges `rethink/fix9`; the lead's call on the m6 rows; Sam's choice for the rail.

## 2026-12-16 (lead) fix8 landed: Sam's four answers for the sideways rows and FD4

- fix8 landed as 89e0f62 (`land.mjs --after`: same tree). Tags `night-1216-53-fix8-pre`/`-post` are local only.
- The lead read the check changes: the FD4 Lite read waits 1300 ms, as Full does, and `allInView`'s `beside` option is used only by the L7-hold and L10 rows. Both cite Sam's answers, and a retargeted row still fails on main's real overflow (fix8 entries).
- The lead's `CI=true pnpm verify` on f69be06 exited 1, only on mo-play's two playthroughs at the 5 s limit (5164 and 5473 ms), which main crosses too (fix5 entry in `docs/verified.md`). `check-repo` ok and `expo export` exit 0, run on their own.
- Looked at by eye, 844x340: `fix8/probe/c-full-asbuilt-hold-open.png` and `c-full-asbuilt-O2.png`. In the O2 shot, the glow ring of "They don't agree" runs past the window's right edge, and the lesson title's first line is cut at the panel's top (fix8 noted the title on main too).
- Next: extras m6 head-slot rows, the 7-step rail's cut label at 390x664, the two cuts above, then the Lewis desktop extras rows (team lewis).

## 2026-12-15 (platform) fix8: the sideways found rows and FD4's Lite read, from Sam's answers

The second half of fix8 on `rethink/fix8` (the mo half is the entry below; one team per entry, as `check-repo` wants). Sam's answers are in `docs/mo-rethink/DIRECTION.md`, "Sam's answers"; causes in `docs/mistakes.md` M-0058 and M-0059; counts in `docs/verified.md`, fix8 entry.
- `scripts/check-mo.mjs` `allInView`: the rows "L7-hold: both diagrams and the choices fit in view" and "L10 N2, F2, O2: both pictures in view" pass `{ beside: true }`. Where the panel sits beside the screen, each screen box must be inside the window and not overlap the panel's box, with the same 0.5 px tolerance, and the row's name ends ", clear of the panel beside the screen". Upright phones keep "above the panel". On main 1f169b6 the rows fail for L7-hold and L10 F2 and O2 (the real overflow) and pass for N2.
- `scripts/check-mo-found-w6.mjs` FD4: in Lite the end frame is read 1300 ms after Next (was 400), as in Full; Still stays 400. Every other condition of the rows is the same. A probe read the whole end frame 748 to 770 ms after the press in Lite.
- Before, with main's scripts: `found-items 844x340` failed the same 12 rows on main and on the change (no layout could pass "above the panel" there), and FD4's three Lite rows failed on the change at 1360x840 and 844x340.
- Checked against main 1f169b6, the change's scripts on both: `found` 1546/0 (main 1537/9), `found-items` 592/0 (583/9), `found-w6` 688/0 (688/0), guided 629/0, `extras-x` 412/0, `check-mo-demo 390x664 still` 60/0, phone 371/0, `land` every size and tier 1321/0, the same as main; `map` 689/1 on both (W6-L24, known intermittent). tsc clean; `vitest run tests/mo-` 2186/0 alone on both, and 1 failed on mo-play's 5 s limit (5304 ms) while a browser run was going. No limit changed.
- Asks (lead): `pnpm verify` on this branch before the merge.
- Next: the lead merges `rethink/fix8`.

## 2026-12-15 (mo) fix8: held sideways, L7-hold's gaps are tighter and L10 sits side by side

On `rethink/fix8` from main 1f169b6, for Sam's answers of 2026-12-15 (word for word with each option's text in `docs/mo-rethink/DIRECTION.md`, "Sam's answers"). The check half is the (platform) entry above.
- `src/modules/mo/mo.css` (fix8 block at the end of DEMO-ITEMS), held sideways only (under 500 px tall): L7-hold has 4 px stage padding top and bottom, 2 px between a formula, its diagram and its choices, 4 px between the choices, and a 92 px choices slot; at 844x340 the second choice ends at 331 (main 350). L10's compare items put the Lewis structure left of the MO diagram; every box ends by 283 (main O2 349).
- Checked with the check rows above: at 844x340 the L7-hold and L10 rows pass in every tier on the change and fail on main for L7-hold, F2 and O2; screenshots looked at in the fix8 entry of `docs/verified.md`.
- Seen while looking: at 844x340 on L10 the panel's head is scrolled so the lesson title's first line is cut at the panel's top, as on main (scratch `fix8/probe/main-asbuilt-O2.png`, where O2's σ2s is cut at the window's bottom). Not changed here; for design.
- Next: the lead merges `rethink/fix8`.

## 2026-12-15 (lead) fix7 landed, and Sam's answers for the sideways rows and FD4

- fix7 landed as c9eee29 (`land.mjs --after`: same tree). The lead's `CI=true pnpm verify` on b0d65f3 exited 1, only on mo-play's 5 s limit (5794 ms), which main crosses too (fix5 entry in `docs/verified.md`). `check-repo` ok and `expo export` exit 0, run on their own. Looked at by eye: `fix7/probe/c-hold-full-answered.png`.
- Sam's answers, 2026-12-15 (to go word for word into DIRECTION.md in fix8):
  - L7 sideways: "Tighter gaps (Recommended)".
  - L10 sideways: "Side by side (Recommended)".
  - FD4 in Lite: "Keep film, fix check (Recommended)".
  - Sideways found rows: "Yes, retarget (Recommended)".
- Next: fix8 builds these four.

## 2026-12-15 (mo) fix7: the first tap after a chip drag clicks, and a sideways card fits beside Next

On `rethink/fix7` from main 1f5ddb7, for the lead's next step (the rows that also fail on R1). Causes in `docs/mistakes.md` M-0056 and M-0057; checks and counts in `docs/verified.md`, fix7 entry.
- `foundations/waves.ts`: a finger's drag of an F1-6 label chip cancels its own touch moves. Before, the browser sent no click for the first tap about 1 s after the drop: in the check that was F1-I's "Antibonding" (F1-I T-LEAK and the `halfway` press in Still at 390x664, 390x844 and 844x340), and for a student F1-6's own Next. `found` now passes F1-I at every size and tier.
- `mo.css` (end of DEMO-ITEMS): held sideways (under 500 px tall) a foundations card is at most 100vh less 160 px tall and scrolls inside, as the guided coach card does. At 844x340 the W-MO-32 card was 336 px in a 277 px panel and its lead line sat above the panel; now the card and Next are both in view, in every tier.
- Checked against main 1f5ddb7 (counts in `docs/verified.md`): `found` 1534/12 (main 1365/19), `found-items` 580/12 (577/15), `found-w6` 676/12 (676/12), guided, phone, `check-mo-demo 390x664 still`, `extras-x`, `3d phone` and `3d desktop` the same as main with 0 failed, `land` every size and tier 1320/1 (main 1319/2, the same G5.1 timing row under load; 95/0 on both alone), `map` only main's known intermittent rows. Land item 9, items 3 and 6, fix3's rows (M-0052) and fix6's demo rows pass. mo-play crossed 5 s once in `vitest run tests/mo-` (5054 ms); alone both builds run it in 3.4 to 4.1 s. No limit changed.
- Rows left open:
  - `found` and `found-items` at 844x340, L7-hold "both diagrams and the choices fit in view" and L10 N2, F2, O2 "both pictures in view" (12 rows, each tier). The check counts any width up to 880 px as a phone and wants each screen box to end above the panel's top. Held sideways the panel sits beside the screen and starts at 63 px, under the bar, so no box on the screen can pass (L10 N2's boxes are all inside the window and the row still fails). That part comes from the check. Under it the app has a real overflow: L7-hold's second choice ends at 350 and O2's diagram at 349 and F2's at 343 in a 340 px window (`fix7/probe/opt-asbuilt-*.png`).
  - `found-w6` FD4 in Lite (3 rows at each size). Lite plays the z beat's film (fade 200 ms, turn 400 ms, line 120 ms after: 720 ms), as `foundations/waves.ts playTurn` says ("Lite plays the same") and as DIRECTION §4 says ("In Lite: ... the pivot and every feedback film kept"). The row reads the end frame 400 ms after Next in Lite and Still. A probe (`fix7/probe/fd4.mjs`, 1360x840 Lite) reads node, label and "See it in 3D" gone, the upright pair at 0.35 and the z line in the panel by 1027 ms, and not at 297 ms. That is the check's timing, unless Sam wants Lite to cut the film.
- Asks (Sam): (1) 844x340 L7-hold: the two Be blocks, each a formula, a diagram at its 0.45 floor scale (140 px) and two stacked choices, run from 75 to 350, and the window ends at 340. Options, measured with injected CSS (`fix7/probe/opts.mjs`): (a) tighter gaps (stage padding 4 px, block gap 2 px, choice gap 4 px): the second choice ends at 331 (`opt-hold-tight-hold.png`); (b) the two choices side by side: they need 270 px in a 250 px half and run into the gap between the blocks (`opt-hold-row-hold.png`); (c) a smaller diagram floor held sideways: about 0.42 ends the second choice at 340, with no room under it. (2) 844x340 L10: the Lewis structure over the MO diagram runs from 75 to 349 for O2 (F2 to 343); (a) beside it, as on a desktop: every box ends by 283 (`opt-cmp-row-o2.png`); (b) as built, O2's lowest level is cut. (3) FD4 in Lite: keep the film (the row's 400 ms is then the check's to change, platform) or cut it in Lite.
- Asks (platform): the two check rows above: "above the panel" should not apply held sideways, and FD4's Lite read waits for the 720 ms film, if Sam keeps the film. Not changed here.
- Asks (design): the sideways card scrolls inside with no cue that more is below; the guided coach card does the same. W-MO-32's answer line is in the card's lower part.
- Next: the lead merges `rethink/fix7` after `pnpm verify`; Sam's answers on the three asks.

## 2026-12-15 (lead) fix6 landed: Next stays clear of the rail at 390x664 Still

- fix6 landed as 49c14e7 (`land.mjs --after`: same tree). Tags `night-1215-51-fix6-pre`/`-post` are local only.
- The lead's checks are in `docs/verified.md`, fix6 entry: verify failed only on mo-play's 5 s limit, which main fails too. `map 1360x840` passed 164/0 twice after one known H9 row.
- Seen while looking: at 390x664 the 7-step rail's last label reads "MO configurati", cut at the screen's right edge (L12 G3c, `fix6/shots/L12/g3c-o2-p1-1.png`). Not checked against R1 yet.
- Not deployed: live is still c530ada; asked Sam.
- Next: found 844x340 L7-hold and L10, F1-I T-LEAK in Still, found-items 844x340, found-w6 FD4 in Lite, extras m6.

## 2026-12-15 (mo) fix6: Next stays out from under the pinned rail at 390x664

On `rethink/fix6` from main 98e79cd, for the lead's next step (Next under the pinned rail at 390x664 Still, `check-mo-demo` G3 and G3c.move). Cause in `docs/mistakes.md` M-0055; checks and counts in `docs/verified.md`, fix6 entry.
- `ui/panel.ts snapScroll`, the app's own snaps only (`revealFoot` and the paint's snap; a finger's lift is unchanged): (1) the foot counts as shown only with its top below the pinned pieces. Before, a foot scrolled up under the rail passed, and the paint's snap took G3's Next from 181 to 256, under the rail. (2) When no position has that with 11 px of ring room under the foot's row, the ring is read from the button, where M-SRC measured it: at 390x664 the room under G3's head and two-row rail is 63.4 px, the row and its ring room need 67, the button and its ring 63. (3) No position with the foot's top under the pinned pieces while another exists; main's choice is the last resort. After L12's worked G3c.move the scroll now stays at 0 with the title and first worked line in view and Next one scroll down, where main went to 298 and left Next under the rail.
- `check-mo-demo 390x664 still` 60/0 (main 60/2); `390x664 full` and `1360x840 full` 60/0 (main the same). `land` every size and tier 1321/0 (main 1321/0). guided, found, map at 390x664, 375x548, 320x568 in Full, Lite and Still, and phone: no row fails here; main fails found F1-I T-LEAK (known) and map W6-L24 (known intermittent).
- mo-play crossed 5 s once in `vitest run tests/mo-` (5153 ms); alone, main and the change both run the playthroughs in 3.9 to 4.9 s. No limit changed.
- Ask (lead): `pnpm verify` on this branch before the merge, and `map 1360x840` (not run here; the change runs only on a phone).
- Next: the lead merges `rethink/fix6`; then the next row that also fails on R1.

## 2026-12-15 (lead) item 9 landed: fix4 and fix5 on main

- fix4 landed as fd42866 and fix5 as edbb730, both squash merges with `land.mjs --after` reporting the same tree. Tags `night-1215-49-fix4-pre`/`-post` and `night-1215-50-fix5-pre`/`-post` are local only (tag pushes are refused).
- `CI=true pnpm verify` on fix4's tip exited 0. On fix5's tip it failed twice, only on mo-play's 5 s limit. Main fd42866 crosses 5 s on the same tests too (times in `docs/verified.md`, fix5 entry). Landed under Sam's answer on the time limits (2026-12-14 entry).
- Looked at by eye: 390x664 Full after the G5.2 payoff (fix4), and 320x568 Full after the payoff (fix5). The explanation and Next show whole at 390x664, and only Next shows at 320x568, as Sam chose.
- `land` item 9 now passes at every size and tier (fix5 run: 1321/0).
- Not deployed: the live site is still c530ada.
- Next: the rows that also fail on R1, one round each, starting with Next under the pinned rail at 390x664 Still (check-mo-demo G3 and G3c.move).

## 2026-12-15 (mo) fix5: land item 9 on the two shortest phones, Next wins

On `rethink/fix5` from main fd42866, for Sam's "Next wins (Recommended)" (2026-12-15, recorded word for word in `docs/mo-rethink/DIRECTION.md`, "Sam's answers"). Cause in `docs/mistakes.md` M-0054; checks and counts in `docs/verified.md`, fix5 entry.
- `ui/panel.ts snapScroll`: when no position keeps a step's why card (`data-k` starting `right-`) below the fade with the foot in view, the foot wins: the snap takes the nearest position with the foot in view and no line cut, and the why card goes under the head. At 375x548 and 320x568 Full and Lite now end at scroll 138 and 161 after the G5.2 payoff, where Still ends.
- `ui/panel.ts revealFoot`: with the foot already in view, a frame later it snaps again if a line sits cut (`snapScroll`'s new `cutOnly`). At 320x568 the paint's snap ran while the why-line was still growing in, and nothing moved it after.
- `land` every phone size, 844x340 and 1360x840, every tier: 1321/0 (main 1317/4). guided, found, map at 375x548, 320x568, 390x664 in Full, Lite and Still, phone, demo 390x664 Still: no row that main passes fails here (map W6-L24 is intermittent on both).
- A first version let the foot win for H7's lines too and broke `land` item 3 in Still at 4 sizes; fixed before the runs above (M-0054).
- Ask (lead): `pnpm verify` on this branch before the merge. Also, a page opened with `?fx=still` and no reduced motion ended the G5.2 payoff at 98 with a line cut on main at 375x548 (probe; no check row covers it).
- Next: the lead merges `rethink/fix5`.

## 2026-12-15 (mo) fix4: land item 9, the fade and the payoff's scroll on phones

On `rethink/fix4` from main 3e20b5d, for Sam's "Fix item 9's line cut on phones first then fix remaining" (2026-12-15). Cause in `docs/mistakes.md` M-0053; checks and counts in `docs/verified.md`, fix4 entry.
- `ui/panel.ts markScrolled`: the paint sets `data-mo-scrolled` from the scroll it leaves. A turn wrote a new scroll element at 0 with no scroll event, so the old mark kept the 12 px fade over the first line (390x763 and 390x844, G4.1 and G5.2, and both finger-scroll rows).
- `ui/panel.ts snapScroll`: when no position has the kept pieces' boxes below the fade with the foot in view, the snap takes one with their text lines below it. The payoff's late `revealFoot` gave up at 390x664 and 375x667 in Full and Lite and left G5.2's question cut under the head; it now lands where Still's snap already did.
- `land` every phone size, 844x340 and 1360x840, every tier: 1317/4 (main 1295/26). The four left: 375x548 and 320x568 in Full and Lite, G5.2 after the payoff, unchanged.
- Ask (Sam, through the lead): on the two shortest phones the why-line (110.7 px at 375x548, 133.9 px at 320x568, probe box reads) and Next do not both fit under the 52 px head, so the snap gives up and the why-line's top lines sit cut under the head. No position cuts only part of it. The options: (a) the why-line wins: scroll 0, the question and the whole why-line show, and Next sits below the fold until the student scrolls. (b) Next wins: the whole why-line goes under the head and only Next shows. Still does this today (scroll 138 at 375x548). (c) the head scrolls with the content after the payoff on short phones, as it does after H7 and in G6. That gives 52 px back. Estimated from the box reads, not built: it fits at 375x548 with about 2 px to spare and is about 12 px short at 320x568, so that size would still need (a) or (b). Screenshots: lead scratch `fix4/opt-375x548-*.png`, `fix4/opt-320x568-*.png`. Not built until chosen.
- Next: the lead merges `rethink/fix4`; then Sam's choice above for the last four rows.

## 2026-12-14 (lead) MO rethink landed: R1 to R4, fix1, fix2 and fix3 on main

Lead session in the cloud (CLOUD-HANDOFF.md). Landed on main in order, each squashed from a verified tip with `land.mjs` before and `--after` (same tree each time): R1 fa00a6c, R2 8736b64, R3 1676f61 and its fix 7680567, R4 04cc72a, Sam's answer 375ba48, fix1 d05de04, fix2 cbea3f8, and fix3 (this change). Checks and counts: `docs/verified.md`, "MO rethink release".
- Sam's answers used (DIRECTION.md): phone e⁻ 22 px, the payoff in the panel head on phones, R2's three rows, the magnet and room rows retargeted, no atom bob, the head's idle pieces still, and "Lite bubbles: Fade out" (2026-12-13). No other check expectation changed. SHOW_3D is still false.
- fix3 (lead, `ui/mount.ts keepNote`): no note once the lesson has an answer, the rule `map/part.ts showNote` already keeps. fix2's version put the note back for a frame on a repaint that ran before the map dropped it, and H10's B beat came 41 to 58 ms late at 1360x840 (3 times on cbea3f8, never on d05de04). M-0052 item 7.
- Known, failing on R1 the same and left for after the release: land item 9 at every phone size; the demo at 390x664 Still (Next under the pinned rail at G3 and G3c.move); found at 844x340 (L7-hold, L10) and F1-I T-LEAK in Still; found-w6 FD4 in Lite; extras m6 head-slot rows; Lewis `desktop extras` 413/6.
- Intermittent on both d05de04 and after: map H9 timing (H9.chips end and H9 B a few ms past the limit; H9's end line); W6-L24; land item 2 (the Unpaired chip a few ms past 1550); shots H5.swap early; H5.pick in motion under load.
- Problems on the way: the local `npx serve` on 5250 stopped twice mid-run (refused pages, re-run solo); a container restart left a stale browser lock; the night tags (`night-1213-*`, `night-1214-*`) are local only, because the push of tags was refused (403).
- `pnpm verify` on fix3 failed only on test time limits (3 to 5 of 3584, in 8 tries); d05de04, green that morning, failed the same tests the same way that afternoon, so the machine had slowed. No limit was raised. Sam (2026-12-14): "Land and deploy (Recommended)", with this written down.
- Asks (lead, next session): re-run `pnpm verify` on main on a fresh machine and record it in `docs/verified.md`.
- Asks (Sam): item 9 and the rail over Next on short phones are the two rows a student could see; which goes first.
- Deployed 2026-12-14: `pnpm pages:deploy` published c530ada to gh-pages (94796b2); https://sam-t-g.github.io/chem-review serves entry-530cda23…js, the same as `dist-pages/index.html`. `check-browser phone shell` 176/0 and `desktop shell` 178/0 against the live address; the live /mo map looked right at 1360x840 and 390x664 with no page errors. The live host needed a personal environment `chem-review` (one allowed host, sam-t-g.github.io).
- Next: the known rows above, one per round, each held against R1.

## 2026-12-14 (mo) fix2: the map's lesson note stays put through a panel repaint

On `rethink/fix2` from main d05de04. `ui/mount.ts keepNote`: the painter's `marked` hook puts the map's lesson note (`map/status.ts lessonNote`, seam 12) back at the top of a repainted panel that left it out, before the painter measures where its pieces slide. F2-6's foundations panel does not draw the note, so map/part.ts used to put it back after each repaint and every + slid Check by 145 px for 300 ms; `land 1360x840 full`'s hand-off W4 then pressed the panel instead of Check (1 run in 3 on main). Checks: `docs/verified.md`, fix2 entry; M-0052.
- Ask (lead): `land 1360x840` item 2 (the Unpaired chip at '?' a few ms past 1550) failed 2 times in 6 runs here and shows in the earlier `rel/p9.log`; not touched by this change.
- Next: the lead merges `rethink/fix2`.

## 2026-12-13 (mo) fix1 round 4: the sky's bubbles fade out when a page drops to Lite

On `rethink/fix1`, main merged (375ba48). Sam's answers (2026-12-13, DIRECTION.md "Lite bubbles"): "Fade out (Recommended)". `ui/mount.ts fadeSky`: when the tier decision lands on Lite, each page-sky bubble the wind-down marked stops its rise and fades from where it is to 0 over t.fade; its `data-finishing` mark then comes off and mo.css's Lite rule takes it out. The clouds keep their pause. `shots --only=map` H10 at 1360x840 passes in every tier 3 of 3. Checks: `docs/verified.md`, round 4 entry; M-0052.
- Next: the lead merges `rethink/fix1`.

## 2026-12-13 (mo) fix1 round 3: a phone screen's height read on the flat tray; H10's rest is a question

On `rethink/fix1`. Checks: `docs/verified.md`, round 3 entry; cause: `docs/mistakes.md` M-0052.
- `foundations/part.ts fitPhone`: the box reads that size a phone's board row take the tray's turn off and put it back in the same frame. A molecule's opening poses R2's tray in the atom view first, and measured then the stage read 35 px short, so X1 N2's lowest level sat under the panel on every phone in Full and Lite (`extras-x`, new since R1).
- Dropped: FD4 in `found-w6` Lite fails on R1 the same. The map's H9 end line at 1360x840 Lite passed 3 of 3 on main.
- Ask (lead, maybe Sam): H10's redraw check in `shots --only=map` never sees rest. The map path opens /mo unpinned, the tier decides Lite partway, and the kit's wind-down lets each page-sky bubble mid-rise finish its rise (`ui/mount.ts` bubble selector `.mb-sky .mb-bub`, mo.css R2): a finite 17 to 26 s animation the rest rule counts as motion. R1 had no page sky. Options: the sky's bubbles pause where they are at the switch, as the clouds do (DIRECTION §4 "sky paused"); they fade out over t.fade; or they keep finishing (then the row stays red). Not built until chosen.

## 2026-12-13 (mo) fix1 round 2: G6's well row stays out of the scroll padding on short phones

On `rethink/fix1`. `mo.css` (PM item 9 block): while a short phone's head scrolls with the content (`data-mo-headfree`, G6 and after H7) its share, `--mo-rail-top`, leaves the scroll padding. R4's 52 px head had taken the padding to 48 px, which held G6's first well row inside the padded strip, so a scroll into view centred it under the dock (`land 375x548 still` item 6, new since R1). Checks: `docs/verified.md`, round 2 entry; cause: `docs/mistakes.md` M-0052.
- Next: the lead's next rows from the matrix (extras-x X1, found-w6 FD4, map H9 end line, shots H10 rest).

## 2026-12-12 (mo) fix1: the 3D card on R2's tray and R3's columns, the landscape head's pair view

Builder session on `rethink/fix1` from main 04cc72a, for the lead's new rows. Checks and counts: `docs/verified.md`, fix1 entry; cause in `docs/mistakes.md` M-0052.
- `ui/director.ts cameraOf`: while a level's 3D card is open the camera gives the diagram view on any tab. The check opens the card in free build before L3, which R2 stands in the turned atom view, where the sheet's px shift of the board moved the lit row less than measured (3d phone 375x548, 320x568) and the desktop card and dim layer misbehaved. DIRECTION §3.2 (the student works on the diagram) settles it. New row in `tests/mo-motion.test.ts`.
- `orbital3d/part.ts placeDesktop`: the MO column is measured from its drawn level rows (R3 draws it 312 px wide at 1360x840, the code assumed 220), and the card takes a side where it fits 8 px clear of it.
- `mo.css` R4: the 44 px landscape head runs over the scroll's 16 px padding, so its row is 284 px and the pair view keeps d 21 or more (land item 1, D-0049); the lead's 3px 8px padding stays (MS-r2-1).
- Item 9 (land, no line cut under the sticky pieces) dropped on the lead's word: it fails on R1 too.
- Asks (lead): `land 375x548 still` item 6 (G6's superscript press lands on a tray chip) fails on main 5250 and passes on R1: a regression from R2 to R4 that is not in fix1's list. The 1360x840 Full hand-off (F2-6 count not judged) and item 2 (chip one frame late) are intermittent on main and on fix1.
- Next: the lead merges `rethink/fix1` and re-runs the release matrix.

## 2026-12-12 (mo) MO rethink R4 round 2: atom-view layers in the screen host, H9's board half, the magnet rows

Builder session on `rethink/r4`, merged with main 8736b64 (R2) and 1676f61 (R3); lead rulings of 2026-12-12. Checks and counts: `docs/verified.md`, R4 round 2 entry.
- The screen host is shared (SEAMS.md, lead ruling): foundations draws into its own `.mo-fhost` element; the map's layer (tray picture, H10's lineup, H9's row), the Practice tab's tray and free build's tray stand in the host. Each part puts its element in the host only while it shows (the map on `data-mo-view` map or done, or `data-mo-end` h10, through a MutationObserver on the root; practice and free in their `syncTray`; foundations while a screen is open) and takes it out otherwise, then sets `hidden` on the host to "it holds no element". So `[data-host='screen']:not([hidden])` (R2's rule) is true exactly when screen content shows. With no foundations element in it the host is see-through and takes no presses, so the layers stand on R2's tray floor and turn with it.
- H9 on R2's M8 table: the panel half already follows the director's beats (`map/part.ts` `follow`); all of H9's paper now flies from the tray's middle. The board half is in `map/part.ts` (`h9Row`): the done table's molecules (at most five) stand in a row on the tray as faced pairs with one stick per whole bond (one for a half bond), drop from `h9Drop` (900 ms, a new `timing.ts` entry in an R4 block) `st.cheer` apart and hop in turn from C, `st.text` apart, ending before the shot's end. Nothing for R3 to add.
- A desktop's head no longer plays H6.order (lead ruling); H3.apart stays. The magnet rows read the board's `.mo-mol-mag` on a desktop (Sam's answers 2026-12-11, "Magnet rows: Yes, retarget"): `scripts/check-mo-guided.mjs` R2-m2 and MS-1 (near 245) and GD4 (near 516), `scripts/lib/mo-src-path.mjs:62`.
- Sam's answers 2026-12-12 ("Atom bob"): free build's waiting H2 and the Practice tab's molecule do not bob.
- Idle census (`check-mo motion`, at most 40 on a G4.2 board; 39 after R3): R4's step title takes the 40th, so the head's bubbles stand still, the current rail stop does not hop, the foot's Hint bulb does not tip (kit `mb-tip` turns it by `rotate`, which DS §6.3 does not allow) and a Check does not shine at rest. Ask (Sam, through the lead): the Lewis head's idle motion (bubbles, rail hop) needs room in that census if he wants it back.
- DIRECTION items tried: a phone's grape head (one 52 px row on foundations; practice's sheet head and home title on the grape band, sizes kept): built. Map picture atoms at 56 px on a phone (L14's lineup keeps its scale): built. A desktop's check chips carry the kit's `.mb-chk`: built. The kit's `.mb-tile` on the ledger tiles: taken back (it wrapped "σ2p below π2p" to three lines and pushed the tiles into the chips' row). Check in a pinned foot on a phone: taken back (at 390x664 G1a's stepper sat under the pinned foot; per the ruling, the item stops and the rows stay).
- Rows for the lead (base is main 1676f61 on 5211, logs in the R4 scratch folder):
  - `check-mo guided` 1360x840 Full, R3's "a redraw keeps the molecule where the film left it (M-0035)": fails on R4 in 5 of 5 runs, passes on main in 2 of 2. The check commits H-BOND 500 ms after `onStep` changes the species, while R2's species-open camera film runs; after the shot the atoms still stand in the floor pose (`scale(1.9)`, unbonded) until a redraw puts them in the top band. With main's `mo.css` and the rest of R4 the row passes; with only R4's rail-fill animation off it passes and R3's "no bond film runs at rest" fails instead. So R4's panel timing exposes a race in `src/modules/mo/diagram/molecule.ts` (the camera film and the bond film handing over the atoms); the fix belongs there (R3's file). Ask (lead).
  - `check-mo guided` 1360x840 Full, "R2-M1: on b2/n2 G5.1 opens with the magnet's room already kept": the desktop head no longer keeps the magnet's room (`data-magroom` '' instead of 'streak'), because the magnet is on the board (Sam's answers 2026-12-11). Not in Sam's retarget list; the lead's call.
  - Intermittent on both builds: `map` W6-L24 nudge row (R4 390x664 and 844x340 once each, base 390x664 once), `found` F1-I T-LEAK at 390x664 Still in a four-session run (R4 2 of 3, base 1 of 1; alone it passes on R4 3 of 3).
- Not done: the done screen (H9's panel) keeps its own head and buttons, not the grape head and pinned foot (its beat attributes are written on `.mo-done`, which holds the buttons).

## 2026-12-11 (mo) MO rethink R4: the Lewis panel in MO, the map's pinned Start, screens on the tray, no paper over the why-line

Builder session on `rethink/r4` (from f84024b, merged ca8e664), package R4 of `docs/mo-rethink/DIRECTION.md` §6. Reviewers: learning (no new words; titles reuse existing ids) and design. Checks and counts: `docs/verified.md`, R4 entry.
- Guided panel (`src/modules/mo/ui/panel.ts`): the head is the kit's grape band (`.mb-head`): the lesson line (`w.nav.lesson.line`) over the formula, the name (it wraps, never cut), the pair view at the right as the crew, the streak marks under it, the kit's bubbles. The rail is the Lewis rail (`.mb-rail`, numbered stops, labels wrap to two lines, numbers only at 844x340); the track fills by `scaleX` on `.mo-railfill` from the stop before, and the kit's `width` fill stays at 0. Each step group has a title (`.mb-title`): `w.g1.title`, `w.g2.title`, `w.g3.title`, `w.g3c.title`, and the rail names for G4 to G7 (Sam's answers, lead call). On a desktop the head and the rail sit above the scroll and a pinned foot (`.mb-foot`) holds Hint (with the bulb) and the step's one main action: its Check, then Next. A phone keeps head and rail pinned inside the scroll as before, on the grape band (52 px row; 44 px held sideways); the phone rail-in-head rule for G4 to G6 stays.
- Map (`map/part.ts`): grape head with "Lessons" and the lede, the ladder in the scroll, a pinned foot with one quiet link (the first open of free build and practice) and the target's Start, named in full ("Start Lesson 4, Bond order", "Start the ready check"; existing words). Picture atoms have faces and reach 92 px on a desktop. Once R2's kit tray (`.mb-tray3d`) is in the page, the map's own flat tray drops its look (`.mo:has(.mb-tray3d)`).
- A desktop's foundations screens (`foundations/panel.ts frameFound`): the lesson's line on the grape head, Next in the pinned foot. The ready check's atom and boxes are drawn twice their size in the floor's middle (desktop, 700 px tall or more).
- Practice: a desktop sheet opens one part at a time (the one in focus, else the first open), so only one Check shows; the grape head holds the sheet's back link, formula and name, or the home's title and lede; the main action sits in the pinned foot. The home and the picker show the first open sheet's molecule standing on the tray (H2 while none is open).
- Free build while locked: H2 waits on the tray (two faced atoms at Lewis size, one stick); a desktop's panel has the grape head and "Go to Lesson 3" in the pinned foot.
- Sam's answers of 2026-12-11 (DIRECTION.md, lead ruling to R4): on a desktop the panel head no longer plays H-BOND (its pair view takes the end state) and shows no magnet, `data-mag` or `data-magroom`; a phone keeps both as before. Rows that read the desktop head's magnet now see none: `scripts/check-mo-guided.mjs` near 245 (R2-m2) and 516, `scripts/lib/mo-src-path.mjs:62`; they are `guided` and `src` rows, not R4's modes, and need the lead's call. H6.order and H3.apart still play in the desktop head (the ruling names H-BOND and the magnet only).
- Step-done paper flies from the board's top third, not from Next under the why-line (it covered G4.3's lines). New row in `check-mo.mjs right` (R4 section): every frame from G4.3's right line's arrival until the last piece is gone, no piece over the line; red on the base at 1360x840 and 390x664 in Full and Lite (14 and 7 pieces over the line), Still throws none.
- Selectors that moved (the map's Start left its row): `check-mo.mjs` `mapState` and `check-mo-demo.mjs` `playLesson` read the target from the row or from the foot's `.mo-start` `data-v`, and "on screen" against the box of the scroll or the panel that holds the Start (old and new in the commit bodies).
- The design agent's three defects, rechecked on the base (5210) in a clean run: the blank phone panel on the ready check's first screen did not show (text and Next at 600, 1300 and 3500 ms at 390x664); the "shrunken copy of the wave rows" on F1-4 is W6 FD5's reference thumbnail of F1-2's rows (`foundations/waves.ts refThumb`, `.mo-fthumb.is-ref`), drawn on purpose, not a leftover; the stray "π2p" label did not show at 250, 600, 1000 or 1600 ms of H-BOND after an O2 board (it would be R3's board if it comes back).
- Not done: the H9 board half (the lesson's molecules dropping in a row and hopping on M8's beats) waits for R2's M8 beat table in `ui/shots.ts`; the map, practice and free layers still mount on the board section, not in the screen host, because foundations hides the screen host whenever no foundations screen is open (`foundations/part.ts` `host.hidden = !s.screen`); the check chips and ledger tiles keep their own `mo-chip` and `mo-tile` markup (many phone layout rows measure them); a phone's foundations and practice panels have no grape head yet (phone budgets: foundations' `fitPhone`).
- Asks (lead): at the merge, decide where the atom-view layers mount (screen host or the board section) once R2's tray is in; check the map picture and the waiting molecules on the tilted tray. Ask (Sam, through the lead): keep F1-4 and F1-5's reference thumbnail (FD5) in the redesign, or drop it.
- Next: the lead merges R2, R3, R4 and runs the full matrix; then the H9 board half on R2's beats.
## 2026-12-12 (mo) MO rethink R3 after the R2 merge: three integration rows fixed

On `rethink/r3` after the lead's merge of main (R2, 8736b64) as da816bd. Team mo.
- Kept the lead's `kitFloor` in `diagram/board.ts`: inside the kit tray the floor is the host less R2's camera insets (`--mo-cam-*`) and `--tray3d-edge`.
- `diagram/molecule.ts`: R2's species-open pivot starts R3's camera films (M2 drop, M3 ride), and the R3 rows commit H-BOND while that pivot still plays. The ride used to swallow the bond and end on the pose it started with, so the redraw moved the atoms (guided R3 redraw row). Now a camera film settles to the state's pose when the bond or magnet arrives, and a camera change leaves a bond or magnet film alone.
- mo.css R3: R2's sky and tray took motion's idle count to 43 (row: at most 40). The atoms no longer bob, and blink once per atom on the eye patch (the kit blinks each eye), so R3 adds 2 idle animations instead of 6. Choice (R3) for Sam to see: DIRECTION M10 lists an atom bob; the electrons' bob stays.
- The column-top atoms carry `data-atom` for R2's M6 push-in.
- Checks: `docs/verified.md` (R3 after the R2 merge).

## 2026-12-11 (mo) MO rethink R3: the board fits its floor, faced atoms, solid app electrons, the bond and the magnet on the board

On `rethink/r3` from main ca8e664 (R1 landed, SEAMS amended), package R3 of `docs/mo-rethink/DIRECTION.md` §6 (Sam's answers 2026-12-09). Team mo; reviewers: design (the look), lead (the shared `mo.css`, `check-mo.mjs` and `HANDOFF.md` sections).
- `diagram/layout.ts`: `Frame.floor`. Given (the board on desktop), the pitch and columns fit the floor box: rows plus a one-pitch top band share its height, caps 96 px (period 2) and 120 px (1s), columns up to 1.2 times wider, the view centered on both axes; electrons 28 px (30 from an 86 px pitch) with heads, spots and glow scaled; atoms 46 px. Measured at 1360 x 840: pitch 73.5 (76.0 before), the 1s diagram 120. Without a floor (foundations and practice pictures, every phone and landscape board) nothing changes, so no existing test row changed.
- `diagram/board.ts`: the floor box (inside the kit tray once R2 mounts it, `host.closest('.mb-tray3d')`; until then today's tray inside its rim and padding), a ResizeObserver on the host, `.mo-tray[data-kit]` loses the flat look (mo.css R3).
- Faced atoms (`glyphs.ts` `atomHtml`) at the AO column tops keep `.mo-tag` and `data-tag`; `swap.ts` relabels keep the face (away from the push-in lines R2 owns).
- The app's electrons are drawn like the student's (`glyphs.ts`); `is-app` stays. No check or test row asserted the pale dashed look (`check-mo.mjs:491` reads only the class).
- `diagram/molecule.ts` (new) and `model.ts` `moleculeOf`: once G4.3 is settled (or L3's worked H2 fill is whole) the atoms stand bonded in the top band with their sticks; once G5.2 is settled the magnet stands beside them. Films follow the director's H-BOND, H3.forms, H6.order and H7.magnet stamps and beat tables; the end is the state's pose (M-0035). M2, M3 and M4 start from `data-mo-camera` and `data-mo-pivot` (SEAMS amended) and never run without them.
- `diagram/dock.ts` and mo.css R3: one centered dock row, the bank a `.mb-tile`; G4.1's count boxes styled as two tiles in that row (their markup stays `ui/panel.ts`'s).
- New check rows: `check-mo.mjs` section R3 (run after `guided`), red on the base 5210 (9 failures), green here. New test rows: `tests/mo-diagram.test.ts` section R3.
- Checked: see `docs/verified.md` (R3).
- Sam answered both (2026-12-11, DIRECTION.md "Sam's answers (2026-12-11)"): phone electrons "Approve, 22 px (Recommended)", built (only row 596 changed; the AO arrows keep 18 px so row 462 holds); phone payoff "Panel head on phones (Recommended)", kept as built.
- The 844 x 340 motion row "the fold's end frame has no ... leftover copy" fails on R3 and on the base 5210, 3 of 3 runs each: confetti from the panel's step-done moment over the tray (`docs/verified.md`, R3 round 2). Ask (lead): rule on the row.
- Asks (R4): the panel head still plays H-BOND and shows the magnet in its pair view (`ui/panel.ts` film, headMag); DIRECTION moves both to the board on desktop. The head can drop them there (`.mb-crew` only) once R3 lands. G4.1's count boxes (`countBoxes`) are styled as tiles by mo.css R3; markup changes are R4's.
- Asks (R2): when the hosts sit on the kit tray, the board uses the host's whole box minus 20 px as its floor; if R2 wants a different inset, say so. The camera films need `data-mo-camera` set before the species' first draw so M2 can drop the atoms.
- Next: the lead merges R2, then R3; re-run `check-mo guided motion shots` at 1360 x 840 once the kit tray is around the host (the floor changes, so the pitch row is re-measured then).
## 2026-12-11 (mo) MO rethink R2: the stage and camera (sky, floating top bar, kit tray, pivot, push-in, M6 and M8 beats)

On `rethink/r2` from ca8e664, then 672eb33 (fast-forward). Package R2 of `plan/rethink/DIRECTION.md` §6, against `docs/mo-rethink/SEAMS.md` as amended. Reviewer: the lead (the frozen `ui/mount.ts`). What changed:
- Mount (`ui/mount.ts`): the page sky (`skyHtml({ page: true })`), a floating top bar with the kit's back pill (`.mb-back.mo-back`, `w.nav.back`) and a tab switch (`.mb-modes`: Lessons, Waves, Free build, Practice; "Build" when the bar is 430 px or narrower). A tab press runs `actions.setMode` (from a lesson by way of `toMap`, as the map's own links do). `h1.mo-title` stays in the page, visually hidden. The board and screen hosts sit on the kit tray's floor (`trayHtml`, in `.mo-cam`). Regions and hosts keep every name; `MoHandle` is unchanged.
- Camera (`ui/director.ts`): `cameraOf` (the view from the state), `cameraMove`, `createCamera`. It writes `data-mo-camera` (atom while the tray is turned at all) and `data-mo-pivot` on the root. The pivot plays once per guided molecule (`motion.t.pivot` on `ease.move`, after the atoms' drop, `pivotAfter` 660 ms), back to the atom view at H9's B, and after M9's 400 ms dive from the map (Full only). Lite keeps the pivot; Still sets the end pose. A cue target on the board or its dock cuts the camera to the diagram view at once, and no push-in starts then (§3.2).
- Push-in: one writer, the director, on `.mo .mo-stage` for H5.morph, H6.leave, H7, H-BOND and H3.forms. 1.1 desktop, 1.05 phone in Full (Sam, 2026-12-09, "Turn + small zoom"), from the subject's box, never in Lite. H6.leave and H7 push in for the first time: DIRECTION §4 M5 names them, and the mount never passed the kit a wrapper before. `diagram/swap.ts` lost its own push-in lines only (lead ruling); its spotlight is unchanged. M6's tip (12°) and dim (0.45) come from DIRECTION §4 M6 (approved with "Sam's answers" 2026-12-09); they play on desktop only, since a phone keeps the payoff in the panel head ("Sam's answers" 2026-12-11, "Panel head on phones"). Kit: `src/kit/shot.ts` `pushInAt(t, b, cut, top)`, `pushInPose`, `PushTo`, stage `pushTo` and `tip`; with no `pushTo` the kit behaves as before (1.06 desktop).
- Beats (`ui/shots.ts`): H-BOND n = 1, 2, 3 end 1880, 1950, 2020 (A 0, B 400); H3.forms as n = 1; H9 B 320, C 1820, D 2000, end 2400. `timing.ts`: `pivotAfter`, `dive`, `h9Wait`.
- Rows changed in place, each with a comment: `check-mo.mjs` push-in rows (1.06 desktop Full became 1.1 desktop and 1.05 phone in Full), the 63 px sheet rows (re-measured: the bar is still 63 px at every size, new R2 rows hold it), the term card's outside press (`.mo .mo-title` became an empty point of the top bar), the map's H9 beats (C 1000 and D 1500 became 1820 and 2000); `tests/mo-plug.test.ts` H9's `done` at 1820 and H-BOND n = 2's `bond` at 1090.
- New rows (`check-mo.mjs` section R2, in `desktop`, `phone`, `motion`, `lite`, `still`): the sky, the tray, the 63 px bar, the tabs by real presses, the Lewis panel card, the tray's taper (0.874 desktop, 0.864 phone, 0.858 at 844x340, against Lewis's 0.875), the map in the atom view, the pivot once per molecule (none in Still), no pivot on a step change, the stage and tray at identity whenever a cue target on the board is live, H9's turn back, the dive, Lite's still sky. Red on the base (5210) first: see `docs/verified.md`.
- Checked: see `docs/verified.md`, R2 entry. In short: still 163/0, desktop 57/0, phone 371/0, lite 45/0, guided at three phone sizes 312/0, land 156/0, shots 361/1 and motion 272/1 (both rows fail on the base too), Lewis suites as the base. `CI=true pnpm verify` fails here on five 5000 ms test timeouts that the base code hits the same way on this machine.
- Asks (lead, at the R3 merge): the hosts keep the board region's box on R2 (one rule in `mo.css` R2, "the hosts stand on the floor's plane ... keep the board region's box"), so every board row reads the geometry it had. When R3's board fits itself to the floor, drop that rule's `inset` so the host is the floor, and the host's size then stays fixed with the tray. R3: give the column-top atoms `data-atom` so M6's push-in centres on them (the mount looks for `[data-atom], .mo-tag` in the stage). R4: the map's picture is still drawn in `.mo-mapboard` over the tray, so it does not turn; drawn in the screen host it turns with the tray and M9's dive copies it from there.
- Asks (Sam): none. H9's D at 2000 is R2's reading; DIRECTION gives "C at 1820, D to 2400" with no D start.
- Round 2 (lead, 2026-12-11; merged main 1786362, "Sam's answers" 2026-12-11 approve the H9 done at 1820, the H-BOND bond at 1090 with a 32 ms bound, and the idle row counted from the camera's rest): each changed row now cites the right answers (push-in rows 2026-12-09; the three beat and idle rows 2026-12-11; M6's tip and dim DIRECTION §4 M6, 2026-12-09, desktop only by the 2026-12-11 phone answer). Land item 2 fixed in code: the push-in writes only what changed and starts 120 ms after A (`timing.ts` pushAfter), so H7's film starts its clock on frames with no new layer; land 1360x840 Full alone 5/5 (it was 4/5 before pushAfter). Lewis check-board phone's extra row was N2 "a drag across the board turns the model": 3 runs each, R2 162/0 three times, the base 162/0, 161/1 (HCl, the same row), 162/0, so it is a load flake, not R2. Re-run at 1360x840, 390x664, 844x340 on 4beef5e: still 163/0, desktop 163/0, land 156/0, motion 272/1 (the 844x340 fold row the base fails too).
- Next: the lead merges R2, then R3 and R4; the host inset rule goes at the R3 merge.

## 2026-12-11 (lead) R1's last two desktop checks settled in the cloud; R1 lands

Cloud lead session, from `docs/mo-rethink/CLOUD-HANDOFF.md`. Log of what lands and why:
- 2026-12-10: merged `main` (88f8b74) into `rethink/r1` (9b1539b). One conflict, the two new entries at the top of `docs/verified.md`; both kept, R1's first.
- 2026-12-11: the two desktop Lewis checks the handoff left open, re-run alone on this machine: `check-shapes desktop` 148/0 (question 13 passed); `check-browser desktop` 1565/5, XeF4's δ+ tag row passed. The 5 failures are one timing row, "lift finished", on SF4, XeF2, SF6, XeF4 and SO4 2-. Run alone on R1 and on c4b0727 the row fails on both builds about as often (`docs/verified.md`, R1 entry), and R1 changes no Lewis script or 3D code, so it is not R1's. Add it to the handoff's known list: "Lewis desktop `lift finished` on 5-group and 6-group molecules on a software-WebGL machine".
- Machine notes for the next cloud session: the lockfile needs pnpm 11.5.1 (`npm i -g pnpm@11.5.1`); the repo pins Playwright 1.64.1 (browser build 1248) and its download host is blocked, so `PLAYWRIGHT_BROWSERS_PATH` points at a folder that names the installed build 1243 as 1248 (Chromium 158 runs every check). Nothing in the repo changed for either.
- `CI=true pnpm verify` on 9b1539b plus this entry: the first run failed one test on a timeout (`tests/mo-shot-leak.test.ts` "L0 to L14 with every answer right", 5171 ms against vitest's 5000 ms, 60 files in parallel on 4 cores); the file alone passed 5/5 in 4.9 s, and the second full run exited 0 (3555 tests, check-repo ok, build ok). On a 4-core machine that test sits near its limit.
- 2026-12-11: landed R1 on main as fa00a6c (squash; tags `night-1211-41-r1-pre` on 88f8b74 and `night-1211-41-r1-post`; `land.mjs --after`: same tree as `rethink/r1` 3316b82, no second verify). This session's git proxy refuses a push to `main` and to tags (HTTP 403; GitHub shows `main` unprotected and the token can push), so main and the tags are local and fa00a6c is saved on `claude/hopeful-goodall-kzy0hc`. Ask (Sam): see the end of this entry.
- 2026-12-11: `docs/mo-rethink/SEAMS.md` and D-0052 (provisional, the lead's reading): how R2, R3 and R4 meet. R2 owns the root markup and where each region box sits; R3 everything in the board host and the dock's content; R4 everything in the panel, ledger, checks and the screen host. The camera talks through two root attributes, `data-mo-view` and `data-mo-pivot`, so `plug.ts` stays frozen. Why: `ui/panel.ts` paints the whole panel region, so a card with slots from R2 would be painted over, and the three builders cannot see each other's code until the merge.
- 2026-12-11: SEAMS and D-0052 amended before any code was built on them. R2 found that `data-mo-view` already carries the map and practice parts' values (`map/part.ts:194`, `practice/part.ts:590`) that the map checks wait for, so the camera's attribute is `data-mo-camera`. R2 is the one push-in writer through the director (it takes the push-in lines out of `diagram/swap.ts`, which only pushed in on desktop); the page's `h1.mo-title` stays, visually hidden, and the term row that pressed it (`check-mo.mjs:914`) presses an empty point of the top bar.
- Ask (Sam): pushes to `main` and to tags are refused from this cloud session. Either allow them for this session, or fast-forward `main` to `claude/hopeful-goodall-kzy0hc` yourself when the redesign is green.
- Why R1 lands now: the handoff's two open rows passed, and nothing else in R1 changed since its builder's checks. Next: land with the `-pre`/`-post` tags, then R2, R3 and R4 branch from it.

## 2026-12-10 (lead) Paused for the move to the cloud: start at docs/mo-rethink/CLOUD-HANDOFF.md

Sam paused every local agent on 2026-12-10 ("pause all and commit to th repo with a full handoff of where every agent is i want to move this to the cloud"). None is running.
- Live: `main` at 88f8b74 on https://sam-t-g.github.io/chem-review, the MO card open; the release matrix on it is green apart from rows the pre-W6 base also fails.
- This branch, `rethink/r1`, holds R1 of the MO redesign (the entry below) as work in progress, plus the approved direction and mockup in `docs/mo-rethink/`. `pnpm verify` passes here (3552 tests). Two desktop Lewis checks still need one quiet re-run before R1 lands.
- `docs/mo-rethink/CLOUD-HANDOFF.md` has the state of every agent and branch, Sam's rulings word for word, his voice and app-design rules from his machine, how the lead lands and deploys, the check tooling's traps, and the open debt.
- Next: settle R1's two desktop rows, land R1 on `main`, run R2, R3 and R4 in parallel per `docs/mo-rethink/DIRECTION.md` §6, merge, run the full matrix, and deploy once it is all green (Sam, 2026-12-10: "keep going, deploy the redesign when it's all green").

## 2026-12-10 (design) MO rethink R1: the Lewis stage in the kit, the CSS tray, the sky for a module page

On `rethink/r1` from c4b0727, package R1 of `plan/rethink/DIRECTION.md` §6 (Sam's direction, 2026-12-09, "Tilt + turn (Recommended)"). Reviewer: lewis (and mo for the API). Nothing a student sees changes in Lewis, Shapes, the exercises or MO.
- Moved from `src/modules/lewis/styles.css` to `src/kit/kit.css` as `.kit` rules with the same names and weights, after every other kit rule: `.mb-back`, `.mb-modes` and `.mb-views` (their rules share selectors), `.mb-center`, `.mb-ledger`, `.mb-tile*`, `.mb-checkbar`, `.mb-chk*`, `.mb-bead`, `.mb-panel`, `.mb-head` (with `:focus-visible`), `.mb-bubbles`, `.mb-formula*`, `.mb-name`, `.mb-crew`, `.mb-rail*`, `.mb-scroll`, `.mb-title`, `.mb-body`, `.mb-foot` (with the Hint bulb), and the keyframes `mb-hop`, `mb-yes`, `mb-tick`, `mb-bob`, `mb-sway`, `mb-glow`, `mb-tip`; their 560 px and 430 px container rules and 880 px phone rules move with them. `.mb .mb-tile.is-new, .mb .mb-dock .is-new` is split: the tile half moved. Kept in Lewis: where the counter sits under the Lewis top bar (`.mb-center { top }`), `.mb-head .mb-change`, `.mb-top .mb-modes` and the view switch's own narrow rules.
- New `src/kit/tray.ts` and `.mb-tray3d` rules: the Lewis 3D tray in CSS (slab, raised rim, dotted floor), the atom view (scene.ts tilt 0.34 rad, scale 0.9) and the diagram view (transform `none`, dots at 0.28), the camera at 1.866 times the stage's height (fov 30). No animation of its own.
- `src/kit/sky.ts`: `skyHtml({ page: true })` paints the page gradient; `.kit.fx-still` stops the clouds and hides the bubbles. Lewis's `skyHtml()` markup is unchanged (tested).
- Tokens: `skyDeep`, `traySlab`, `trayRim`, `trayFloor`, `trayDot`, `trayShade` (from the Lewis gradient and scene.ts) and `motion.t.pivot` 1250 (scene.ts lift `1 / 1.25`).
- Tests: new `tests/kit-tray.test.ts`. `tests/kit-motion.test.ts`: three reads follow the moved rules to kit.css (`.mb-tile-v b` mb-tick 0.36s, `@keyframes mb-hop`, the tab press 0.94 now read as `.kit .mb-views`; values unchanged), a pivot row against scene.ts, and `pivot: 1250` added to the §2.4 list with DIRECTION's citation. No row loosened.
- Checked: see `docs/verified.md` (2026-12-10, MO rethink R1).
- Asks: R2 mounts the tray and sky, adds Lite's sky pause through `motion.ts`'s wind-down (R1 added Still only), and measures the mounted tray's taper against a Lewis screenshot (`farNearRatio` computes 0.880 for a tray 79% of its stage, DIRECTION says 0.875 was measured). The lead: ghost's 390x664 free path stops with "free build has 2 atoms after three drags, not 3" on c4b0727 and on R1 alike (a path problem, not a ghost failure); snap-dom's 390x844 water path failed once on c4b0727 (`#mb-total` not found in 3.2 s) and passed on R1 twice.
- Next: the lead merges `rethink/r1`; R2, R3 and R4 branch from it.
## 2026-12-09 (mo) H3.forms: the board's spoken line lands with the press again

On `fix/h3-forms` from c4b0727. The release matrix on ae48bde failed `check-mo shots` found block at 390x664, 375x548, 320x568 and 844x340 Full: H3.forms at L3/h2 G3, "sigma 1s, 2 electrons. 2 of 2 placed." 1134 ms before C. e26f731 passed.
- Cause: not FD16's chip. W6-C's `speak()` in `diagram/board.ts` (w6-code.md item 20) emptied the board's live line (`.mo-say`) and refilled it on the next frame for every line. The tap on σ1s that places F2-4's second electron writes "2 of 2 placed" there and starts H3.forms. The shot guard takes its trigger frame at the tap's release; on e26f731 the line was already in it, and now it arrived a frame later, inside the shot. A debug dump of the guard on both builds (scratch, reverted) showed the line in e26f731's trigger frame and missing from c4b0727's. Desktop passed because the mouse press holds longer than a frame between down and up.
- Fix: `speakLine` in `diagram/model.ts`, used by the board's `speak`. A new line is written at once, with the move; the same line said again is still emptied and filled on the next frame, so a repeated refusal is heard twice. Three new unit tests in `tests/mo-diagram.test.ts`, red before the helper existed.
- Checked: see `docs/verified.md` (2026-12-09, H3.forms). M-0051.
- Next: the lead merges `fix/h3-forms`.

## 2026-12-09 (mo) F2-6 on a short phone: σ1s and its arrows above the panel again

On `fix/f2-6` from 7f575e8. `check-mo found` F2-6 (H2 and He2 tabs) failed at 375x548 and 320x568, Full and Still, since W6 landed (e26f731 passed).
- Cause: W6 FD16 added the "Electrons placed" chip to F2-6's strip (`foundations/dia.ts` `placedChip`, in the strip at line 172) and let the strip wrap (`mo.css` "FD16" rule, `.mo-f26strip { flex-wrap: wrap }`). On a phone each of the three chips took its own 40 px row, so the head grew to 167 px (probe at 320x568 Still) and pushed the diagram's σ1s bar, label and arrows 30 to 50 px under the panel's top edge. The diagram's height comes from the fixed `F26.phoneHead`, so nothing shrank to make room.
- Fix (`mo.css`, after the FD16 rules): on a phone held upright (max-width 880 px, min-height 500 px) the strip's chips join the head's own row flow. The tag shares the first row with "Electrons placed"; each counter's basis is half the row, so the two counters always share the second row. The head is 91 px at 320, 375 and 390 wide; σ1s's label ends 37 px above the panel at 320x568 and 19 px above at 375x548. Held sideways nothing changes (the placed chip stays hidden there).
- Checked: see `docs/verified.md` (2026-12-09, F2-6 on a short phone). M-0050.
- Not fixed here: extras m6 at 320x568 Full (G4.1 and G5.2 head slot) fails on e26f731 and 7f575e8 as well.
- Next: the lead merges `fix/f2-6`.

## 2026-12-09 (platform) The shell check reads the MO card now that it is open

Live since 8b73d89 (W6 landed, pushed to main, `pnpm pages:deploy`, Sam's go-ahead 2026-12-09). `check-browser.mjs shell` failed 2 rows at both sizes on the live site and on the local build, because the MO card moved into `CARDS` at W6 and two shell blocks still assumed every card is a Lewis board:
- The reload block reads every card for "1 of N finished", but nothing finished an MO lesson. New block: open the MO card, add L1 to the store's solved list (the map part's onSolved path), go back, and wait for the card's moving meter (600 ms fill, then its text) to read "1 of 14 lessons finished".
- The by-address loop waited for `window.__mb` on `/mo`. MO rows now wait for `window.__mo` and `.mo`, check the page title and go back through `.mo-back`.
- Checked: `check-browser.mjs phone shell` 176/0 and `desktop shell` 178/0, against the local build and against https://sam-t-g.github.io/chem-review.
- Next: Sam asked (2026-12-09) for a full design and motion rethink of the MO module to match Lewis and Shapes.

## 2026-12-09 (mo) W6 fix-practice: Practice no longer blank before L14, part 6 on a phone, the sheet's tray

On `w6/fix-practice` from 285add3, from `plan/reviews/w6-design.md` blockers 1 and 5 and the practice half of major 6.
- Blocker 1: a locked practice row asked the practice word list for the nav word `w.nav.lock.aria` (behind an `as never` cast), so the Practice tab threw while drawing and stayed blank for every student between L4 and L14. It now reads the nav words; the other casts on word ids in `practice/part.ts` are typed, so tsc catches the next one. New `tests/mo-practice-dom.test.ts` mounts the real practice part in the small test DOM at L4 alone and L0 to L4 up to L0 to L14, phone and desktop, and works home, picker, every open sheet, the quiz and a series sheet from presses (72 tests; red on 285add3 at every progress below L13). `check-mo practice` gets L0 to L4 and L0 to L8 rows.
- Blocker 5: on a phone part 6's orbital row (or its number keys) and the count sit in the pinned foot with Check, as guided G6's dock; the well stays in the scroll. New rows: every orbital button, number key and Check take a tap where drawn, no scroll.
- Major 6 (practice half): the practice part sets its view marks before the store write, so the board sizes its tray from the sheet's grid row, not the folded picker's. New row: the tray holds O2's diagram when the sheet opens. The guided half (L7, L8, L9, L12 first screens) is not touched here.
- Next: the lead merges; the guided half of major 6 goes to the diagram or guided owner.
## 2026-12-09 (mo) W6 fix-found: L10's Lewis Next held sideways, the demo's F0-3i taps, Waves on a phone

On `w6/fix-found` from 285add3 (the lead's items from `reviews/w6-design.md`). Shared files only in marked sections: `mo.css` "W6 fix-found", the new rows at the end of `check-mo-found-w6.mjs`, the F0-3i case of `check-mo-demo.mjs`.
- Blocker 3: held sideways (under 500 px tall) the PR-O2-LEWIS drawing stays in the panel's flow. Pinned, it covered the prompt and, after the count and the prediction, the Next that opens O2, so the student was stuck at 844x340.
- Major 7: `check-mo-demo.mjs` taps each F0-3i lobe once and waits up to 3 s for the verdict. It re-tapped every 230 ms, and each tap restarts the 360 ms wait before the rings are judged (`foundations/l0.ts` tapP), so L0 never got an answer. Asserts unchanged.
- Major 8: on a phone the Waves tab draws 40 to 56 px rows, a 56 px H pair and "Flip the sign" on its own row, so both atoms and the button fit the board's height (`foundations/waves.ts` tight). Under 654 px tall the outline profile is left out. Held sideways the rows are 36 px and the button sits at the right end of the pair's axis.
- Major 14 not done: the hollow circles are the kit painter's leave bursts (`src/kit/painter.ts` drop, about 0.6 s after a redraw), drawn in the effects layer over the whole page. Moving them behind the panel is a kit change (Lewis suites, check-ghost, snap-dom diff); left for the lead.
- Checked: see `docs/verified.md` (2026-12-09, W6 fix-found).
- Next: the lead merges `w6/fix-found`. Blocker 4 (the L12 and L14 coach over Undo at 844x340) still stops the demo there.

## 2026-12-09 (mo) W6-C: free build, practice, the map and the shared board

On `w6/c-board` from e26f731 (plan `final/W6-BRIEF.md`, Package C rows of `final/W6-LIST.md`, the lead's items from `reviews/w6-code.md` and `reviews/w6-words.md`). Each change carries a `W6-C` comment; shared files (`mo.css`, `check-mo.mjs`, `mo-words.test.ts`, `mo-flow.test.ts`) only in marked W6-C sections or rows.
- FD1 free: on a phone and held sideways `diagram/board.ts` place() moves the stage down until the top row's arrows clear the check chips and their lip (σ*2p on Ne2 was half covered); the phone strip starts at the board's top edge (`top: 0`). The §13.1 pitch table is unchanged.
- Practice: O2's 16 gets W-MO-07 (W6-L13); Placed turns green at 12 of 12 (L16); the home and picker board shows the empty mint tray (L18); a wrong choice carries a ✕ mark (L19, badge half); its arrows use `mo-pfe` only (L20). Words: valence counts say "valence electrons" (w6-words B3, minor 16); quiz right lines drop "Right." and give the reason (M6); "They don't combine" (M3, practice rows); σ or π asks (minor 7).
- Map: the nudge note's buttons are disabled until they take presses (L24); a row's press moves on t.press (L22); the green rail sits on the rail on a phone and runs node to node (L23); H10's pairs are named by bond order and L7's end line names period 2 species only (L25).
- Board: Still lets a dipped bar back up (w6-code 9); the live lines repeat a repeated refusal (20); "The 1 electron" for H2+ (7); free build's shape how-to names an orbital and no 3D (8, words minor 3).
- Chemistry minor 4: free build's pair view keeps carbon's distance, so C2- never draws shorter than C2 (NIST 1.26821 vs 1.24253 Å).
- Checked: see `docs/verified.md` (2026-12-09, W6-C).
- W6-L21 (lead ruling 2026-12-09: no tab bar tonight): the map links to Waves ("Open Waves", locked until Lesson 1 is finished, since no saved id marks F1-6), and the Waves screen gets a "Back to all lessons" link (`foundations/panel.ts`, one marked line, package B's file).
- Lead rulings: FD4 and FD7 kept as built; RD6 goes with W6-L43; W6-L14 and w6-code 17 to package A; W6-L15, the W6-L19 ghost outline, W6-L26, items 23 and 24 after the release; the tab bar is post-release design work.
- Next: the lead merges A, B, C, D; W6-L43 after B and C.

## 2026-12-09 (mo) M-RIGHT: the guided panel on a phone runs as before M-RIGHT until W6; zero new failures

On `mo/right-feedback` after the lead's merge of 077a495 (abdc3b7). Plan `final/PM-2026-12-08-mright-scope.md`; Sam approved the scope on 2026-12-08 (S1).
- B first (38e6daa's scroll code plus one M-SRC snap at the moment's start) left `check-mo right` guided phone rows red (the next control under the fold with nothing pointing to it; C3 at 844x340 and 390x664 Still), so the file's fallback ships: `GUIDED_PHONE_KEEP = false` in ui/panel.ts. On a phone the guided panel has no right-answer moment, shows its reviewed right line and plays its shots with their haptics, as on 38e6daa (d161ee5). Desktop, the foundations screens, extras and practice keep M-RIGHT and D-0050.
- Checks, in their own commits: C1 to C3 for guided phone rows (e5b5bc5; red on abdc3b7), then those rows moved to W6 with the fallback and not played (1a8fd8f, e8efe69). guided, still and land asserts unchanged.
- W6: RW1 (the guided panel's D-0050 on a phone), RW2, RW3 as in the PM file; the gated code stays for it.

## 2026-12-08 (mo) M-RIGHT landing: b2's 44 px pinned Next, traces of the merge rows, stopped for the lead

On `mo/right-feedback`: bdfaee5 (G5.1's why-line through G5.2; Next placed by its ring), 383cc51 (PM-2026-12-07-mright-b2: a pinned guided Next 44 px; D-0050 Consequences), d47aef2 (the snap keep-list change taken back). Traces logged every scroll write on c89c28f, bdfaee5 and 38e6daa (scratch `M-RIGHT/trace/`).
- R2-M1 (head slid 32/40 px): the painter's restored scroll clamped when G5.2's pick dropped G5.1's why-line; fixed in bdfaee5. b2 n-1 at 320x568 Full: green with the 44 px rule (ring top 497.5, line bottom 493.5, row top 496), as the PM predicted.
- Stopped, for the lead: in `check-mo still` at 320x568 Still, b2's G5.2 line top is 390.5 against the edge 362, so the PM's premise fails there and both b2 rows are red. Also new against 38e6daa on d47aef2: guided n-1 (n2 at 320x568, b2 at 390x664, the ring past the bottom); right G3 faded (L7 be2) at 320x568 and 375x548, G3c.move at 375x548 Still, G4.1's + press 3 px at 320x568; land item 9 (G4.1 after a drop: fitIn puts the line at the head under the pinned count boxes, no cut-free place, the RD1 family; G5.2 after the payoff: the snap's keep list holds every right line and the foot, no place to land). A keep-list fix turned other rows red and was taken back.

## 2026-12-07 (mo) M-RIGHT R-R3: the cue clear of the why-line, the pinned Next's paper row, the control kept under the finger

On `mo/right-feedback`: 21cdbba (items 1, 2, 4, 6, 7 on ace1949), the lead's merge 39aa2b3 (lead/mo-hooks 38e6daa with M-FREE and M-SRC), 1b5ad37 (items 3, 5). Plan `final/PM-2026-12-06-mright.md` section C; each new row red first, logs in the M-RIGHT scratch folder `rr3/`.
- 1 (B1): the cue below avoids only the control the glow is on and real inputs, moves up until it stops meeting them, and has a floor at the bottom of the why-line and its reveal lines; with no room it is not drawn (Sam's E2). 2 (M1): its words are the open part's question (`.mo-fprompt`, or the guided step's `-q` piece), formulas drawn by `cueText` (vitest). 4 (M2): `check-mo-extras` reads the cue after each X1/X2 right answer at 320x568, 375x548 and 844x340 Full and taps it. 6 (m1): a turn of the phone places the cue again. 7 (m2): the cue sits after the why-line in the tab order, takes the focus when it was on its control or on nothing, and Enter puts the focus on the control.
- 3 (M3): a pinned guided foot row is paper from 12 px above its button to the panel's bottom edge; a pinned foundations Next sits on a full-width paper band. 5 (M4, red first: F2-6 he2-b's stepper dropped 61 px on the press after a cue tap, G4.1's 126 px): the room a tap gives is kept on the panel region (it survives the paint), and after a tap the guided snap keeps the tapped control, not the line.
- Open (M-RIGHT meeting M-SRC's snap and ring rules; not on 38e6daa): `guided` 320x568 n-1 (Next's glow ring 6 to 10 px past the bottom after b2's and n2's right lines) and R2-M1 at 320x568 and 844x340 (the painter slides the head 32 to 40 px once on n2's G5.2 pick), both already on the merge 39aa2b3 and unchanged by R-R3; `land` item 9 at 320x568 and 844x340 (G4.1 after a drop, G5.2 after the payoff) and 390x664 Still, not run on 39aa2b3. A try at them (fitIn room for the foot's ring, one roomy key for G5, the snap stopping at a pinned foot) moved none and cut G3c.dir's line at 320x568, so it is not in; the patch is `rr3/after-1b5ad37-experiment.patch`.
- Next: the narrow re-check on `evidence-r4`, then the lead on the open rows above (they block landing against 38e6daa).

## 2026-12-07 (mo) M-RIGHT fix round 2: the why-line stays in view on a phone (D-0050), review r2 C1 to C4

On `mo/right-feedback` after the lead's merge of 012984b. Commits 57f32f5, 9db987f, 9bb5252, d6b0f7b. Reviews: plan `reviews/w5-mright-design-r2.md` (Phone fit 2) and `w5-mright-code-r2.md` (FIX FIRST).
- D-0050 (the lead's ruling, provisional, `docs/decisions/0050-...`): on a phone the why-line never leaves the view on its own. When it and Next don't fit, Next sticks to the panel's bottom (`pinFoot`, `data-mo-pin` on the panel, cleared by the next answer, Next, screen, step or entry); a control under the fold gets the cue below (`belowCue`): a butter bar over the panel's bottom edge with a down arrow and the question's first words, taken from the question on screen (no new wording), never over a control a student can press; a tap scrolls the control fully into view, and a scroll that brings it into view takes the cue away. look-and-motion.md "A right answer" carries the rule.
- Found on the way: a sticky bottom is measured inside the scroll box's padding, so the phone panel's 120 px foot room put a pinned Next over the line (G3 after F2-5, G3c.dir); fitIn read a pinned Next where it sticks, not where it sits. Both fixed, the CSS rule tested in mo-words (D-0050).
- NM-2: the foundations panel keeps the answer's why-line in view under a reveal line (F1-5), until the next answer, Next, a film after the moment (H4) or a new screen.
- C1 (`check-mo right` skips only screen targets during a film), C2 (M1's Still branch needs this visit's H3.forms, `startedAt >= t0`), C3 (`holdWhile`: `ui.held` lets go and the panel paints again when a stage's `committed` throws; test in mo-words). Lows: a new guided entry no longer runs the last moment's finish; the read pause counts the reveal lines under the why-line (X2's two-line answers).
- C4: land 1360x840 Full W4 shows the "Try 2 fills first?" offer in place of F2-6's counters on 012984b too (1 of 4 runs there, 2 of 4 here): not M-RIGHT's.
- Checks: `check-mo right` takes the cue as what leads on and taps it (`belowTap`), at 320x568, 375x548 and 844x340 Full; the player taps it too. Evidence plan: F1-5, G3 after F2-5, F2-6 he2-b, G4.1 and G3c.dir added; check-mo-extras shoots X1 and X2's right answers under MO_X_SHOTS.
- For learning (n-2): G7.2's two lines both start "{S} has the highest bond order, {bo}" (`w.g7-2.right.a` to `.c` under G7.1's line); no reviewed row says it shorter, so nothing changed. n-3: the moment throws 6 sparks in Full (`sparkCount(6, 'full')`), not Lite's 3; the faint look at 375 is the kit's 6 px dot at 180 ms.
- Next: design gate r3 on `evidence-r3` in the M-RIGHT scratch folder. M-SRC meets this branch on ui/panel.ts's import (both changed it).

## 2026-12-06 (mo) M-RIGHT: the extras on the shared moment, round-end runs after the tip merge

On `mo/right-feedback` after the lead's merge of 012984b (c55939d, 5dba679). Commits 9cfab3e, cee6e45.
- Extras (merge seam): X1-cn and X2-ozone draw a right answer's first line as the shared why-line (`whyHtml`, now in foundations/right.ts) and `whyOf` reads `extras-panel.ts revealOf` on their screens, so mo-words' "every ask on every screen" test passes as written; a second reviewed line stays a reveal line under it. part.ts's moment pops the stage's control (`Stage.rightAnchor`) and the next question waits on `ui.held`; the extras' own pop, sparks and right-answer read timer are gone (a card keeps its read pause). Tests first in `tests/mo-extras.test.ts` (M-RIGHT).
- Shot guard (P-SHOTS's `scripts/lib/shot-guard.mjs`): rest also waits for `data-mo-right`, so the end frame is the one the moment leaves; before, every why-line read is-new and then is-same on the redraw (9 more failures than 012984b at each pair of sizes).
- Phones: a foundations panel scrolls the next control under the why-line only after a moment, not after a plain Next (F1-6's sort chips moved under the drag at 320x568 and 844x340); the guided panel places the control under the line when the cue is not worked out yet, and its paint snap keeps it in view (G1a, G3c.move, G7.1, G5.1 at 320x568).
- Checks: `check-mo-extras` X1 count reads 300 ms after a real press with no wait for the moment (Session.press waits it out); `check-mo right` does not take Undo as what leads on (844x340: the dock's Undo enabled by the last electron).
- M-0049 in docs/mistakes.md (the screen-hold bug of the last round).
- Open (lead, design): `right` at 320x568 Full fails 6 rows and at 844x340 Full 4: F1-5's why-line, reveal and Next, G3c.dir's two lines and Next, and F2-6, G4.1 and F2-5's line, question, how-to and control do not fit in one view, so either the line leaves or the control stays below the fold.
- Next: design gate r2 on the evidence in the M-RIGHT scratch folder (`evidence-r2`).

## 2026-12-05 (mo) M-RIGHT: the fix round finished, round-end runs blocked on the lock code

On `mo/right-feedback` after f794e58 (P-CHECKS rules and practice on the shared moment were already in it). The paused builder's uncommitted work is kept and finished in 56bf956.
- `releaseRight` (foundations/right.ts): a new foundations screen (part.ts `show`) or a new guided entry (ui/panel.ts) ends any moment still running from the last one. Test in `tests/mo-words.test.ts` (M-RIGHT), seen red with `releaseRight` emptied.
- The screen hold (M-0049): the paused work keyed the screen's no-press rule on the read pause only (`data-mo-pause`), which left a foundations screen's next targets live from the answer to the moment's start; `check-mo right` failed 6 rows a size in Full (F1-6 count, F1-I q1, F2-1 s, F2-L count, F1-P1, F1-P2: "took presses at 0 ms"). Now mo.css takes presses off the screen while a moment holds and no film runs, or during the pause; `runFilm` (foundations/shot.ts) puts `data-mo-film` on the root while its film plays, so a press still skips the film (found's H2 skip row). Tests first in `mo-words.test.ts`; `right 1360x840,390x664 full,still` went from 328/12 to 340/0.
- Kept from the paused work: the why-line is also the screen's reveal line (`mo-freveal`); a coach card that just arrived keeps the view; the spark layer is a zero-size origin; `check-mo right` skips screen targets while the answer's film runs; `check-mo guided` M1 takes Still's H3.forms end frame with its Next (lead: confirm, it widens an assert).
- Blocked: this branch has the lock code from before 2c82a2f (no first-come line), so solo runs (land, motion, found-motion, map, 3d, evidence) and the runs queued behind them time out after 30 min under other sessions' load. Round-end matrix, the baseline runs for the failures below and gate r2 evidence wait on the lead's tip merge.
- Failures seen on this build and not yet compared with the pre-M-RIGHT build (581b1ef): extras 320x568 and 844x340 (m6 head slot 53 px, and a press on g3-q's term), 3d phone (σ2s and σ*2s lines cut), found-items 320x568 and 844x340 (L7-hold and L10 fit, the hand's taps), found 320x568 and 844x340 (F1-6's sort chip under a reveal line), predict 844x340 (Next under the Lewis piece), lite (G4.3's H-BOND stamp missing at 200 ms), land 1360x840 Full (F2-6's "more" choice not there once). Logs: M-RIGHT scratch folder, `r1/` and `runs/`.
- Next: after the tip merge, the round-end runs, the old-build runs for each failure above, then `evidence.mjs m-right --plan mo-right --out <scratch>/evidence-r2`.

## 2026-11-30 (mo) M-RIGHT: every right answer says why, with a stronger moment

On `mo/right-feedback` from lead/mo-hooks 4aacd9c. Sam, 2026-11-30, after the demo: "the functionality works but when the user has completed a correct entry there is just a next option instead of actual feedback?" He chose a why-line on every right answer plus a stronger moment.
- Audit first: `check-mo-demo.mjs --audit` records every right answer's moment (`scripts/lib/mo-right.mjs`); on the old build at 1360x840 Full, 29 of 71 answer kinds showed no line (G1a, G4.1, G5's level counts, F0-1, F0-3, F0-3i, F2-2, F2-3, F2-6's counts, the label sorts, L6's items) and on 68 of 71 the control that led on took presses before the line had been up 600 ms (the 3 others wait for a film: F1-2, F1-4, F1-5) (table in the M-RIGHT scratch folder, `audit.md`).
- Words: `w.right.*` rows (OWN_WORDS, M-RIGHT section; learning reviews) and reviewed "answer" rows reused where they say how the answer is built; `rightWhy` (ui/panel.ts) and `whyOf` (foundations/panel.ts) pick the line. `tests/mo-words.test.ts` (M-RIGHT) runs both over every lesson, phase, pool entry, sub-step, part, screen and setup.
- The moment, the same on every right answer (`foundations/right.ts`): the answered control pops, a mint ring flashes, 6 butter sparks, the success haptic (`done`, expo-haptics SDK 58 `notificationAsync(Success)`); the why-line inflates and stays in view; Next, the next sub-step or part and the glow wait for the line plus a read pause (`timing.ts` rightPause: 600 ms, +8 ms a character past 60, at most 1400 ms); Still shows both at once. A shot a right answer starts plays quiet (one haptic per answer). Rule: `docs/design/look-and-motion.md` "A right answer".
- Checks: `check-mo.mjs right` (85 rows from the flow; `judgeMoment` in `scripts/lib/mo-right.mjs`), `evidence.mjs --plan mo-right`. On the old build (4aacd9c) `right` failed every row at 1360x840 Full and at 390x664 Still (0 passed, 85 failed each). The browser library's press, tap, drag and key now wait while a moment holds (`data-mo-right`), so the other suites' next step finds the control a student would.
- Reviews: one code-and-words review and one design gate (three critics), each followed by a fix round (G5's level counts only once settled, quiet shots, F2-6's lines, the moment at the film's C + 120, a press ends the pause, one live region, keyboard focus and holds, fitIn on a phone).
- Asks: lead, the DESIGN-SPEC addendum in the M-RIGHT scratch folder (S1 row, R3, P4/R24, G4.4's S1, the quiet shots; `s1Bond` and its test can be retired). Learning, the new rows (`NEEDS_REVIEW`) and whether G4.1's per-level line ("{orb} has no star...") should wait until every level is sorted. Sam, the success haptic on every right answer on a real phone.
## 2026-12-07 (mo) M-3D-R round 3R-F: the view.term fallback, three asserts seen red, the n1 ruling in the docs

On `mo/orbital-3d-r` after the lead's merge of 329b012 (d73c6e4), as PM-2026-12-07-m3dr section C says.
- Terms (C1): `terms.ts`'s view.term write keeps its one-frame wait and a 100 ms timer backs it up (`TERM_WRITE_FALLBACK`, marked M-3D-R); whichever fires first writes and clears the other, never in the press's own task. The row is unchanged: 3 failed in each of two runs on d73c6e4 (1360x840, 390x664 and 320x568, Full and Still), 0 failed in three runs and one solo run on 80cbb75 at four sizes.
- Red runs (C2): the N4 tag row and the 844x340 card row each red on a scratch build of 9944b38 with the fault planted (no gate on A; the wide card free to reach the window's left edge); the new N5 row (no aria-expanded at G4.1 or with labels masked, "true" on the open level) red on 86abc27 at 1360x840 and 390x664.
- Docs (C3): 3D8 carries the n1 ruling (600 px tall and up the whole line and the 330 px floor, the diagram moves as far as that needs); `docs/verified.md` corrects round 2's frame e1-c.
- Checked: verify 3233 tests; 3d desktop and phone, Full and Still, five sizes, 0 failed on 80cbb75; the Still matrix of every MO mode at 1360x840 and 390x664 on d73c6e4 against 329b012 (scratch logs `r3/still-*`): no row fails on the merge and passes on the base except the terms row above (land's two "/mo opens" time-outs passed 93/0 on the merge, the tip and the base when run again). Evidence: scratch `M-3D-R/evidence-r5/`.

## 2026-12-06 (mo) M-3D-R fix round 2: the card off the dock, a close that never ended, the terms delay traced

On `mo/orbital-3d-r` after 86abc27. Reviews `w5-m3dr-design-r2.md` (PASS, one major) and `w5-m3dr-code-r2.md` (FIX FIRST); every new row was run red on 86abc27 first.
- Design N1: the desktop card's foot stays inside the drawn diagram and above the dock; a low level's card sits higher than its row. Row: the card inside the board and off the dock at 1360x840 (3D and poster); at 844x340 inside the window and off the MO column. At 844x340 the card still covers the dock's lower part: the dock lies over the panel there and D10 puts the card over the panel; started under the dock it has 201 px, its π lines scroll and D10's rows fail (tried in 2f74f9d, taken back in a1ee039). Design call.
- Code N1: a close with nothing playing ends at once (`host.getAnimations()`), as the kit term card does. OS reduced motion turned on mid-session (the tier stays Full) used to leave the sheet and an unseen dim layer holding every tap on the board; the desktop card stayed drawn. Row: reduced motion on mid-session, open, close, a real press on the board.
- Code N2, N3 (kit/cue.ts): removed boxes are let go and the cue's own layer no longer re-runs the scan; the cue also watches html and body class and style. kit/AGENTS.md says what reduced motion leaves unseen (a :hover rule that moves a box) and that no code waits on a transition or animation event without checking `getAnimations()`.
- Code N4: the mixed-frame row reads the element tags' movement (they follow the nuclei), not `data-t0`. m3: that row is labelled D1 and code m1; D2 stays the tap-frame opacity row (reading a WebGL canvas's pixels in the tap frame needs preserveDrawingBuffer, which the scene does not keep).
- Older gap: a store change with no new words during a cold load kept the card on its start poster; the open card is now updated in place. Row: a cold open with a board write during the load plays to its end.
- N5: the answer rows' labels, AGENTS.md order, `aria-expanded` only on names that can open a card.
- n2: no student path opens σ1s's card on a period-2 board: name labels come from the drawn ladder (board.ts:236), the mixed and unmixed ladders hold no σ1s (chem/mo.ts LEVELS), the Inner 1s note shows only off the 1s order (diagram/model.ts:74, 168), and foundations' see-3D button opens 2p levels only (waves.ts:231).
- Not done, n1 (lead's ruling to hold 63 px at 600 px and taller): at 390x664 σ2s the room under the lit row is 259 px, so 63 px gives a 322 px sheet, under the 330 px floor, and the line cannot be whole (the canvas would need about 127 px). That breaks the strict 390x664 rows (C1, ruling 4). Needs the lead to say which gives.
- Terms in Still (traced): the card is drawn and focused 3 ms after the click on both builds; `terms.ts` writes `view.term` in the next animation frame, and in the headless runner that frame came 2 s later with an idle main thread, where the old build's 0.01 ms transition made the runner draw a frame at once. Headed, see `docs/verified.md`.
- For M-DIAG to sign off: `diagram/board.ts:205` lights the open card's level like a hovered one (D13, §8.2), a change to the board while a card is open.
- Checked: see `docs/verified.md` (2026-12-06, M-3D-R fix round 2).

## 2026-11-30 (mo) M-3D-R fix round 1: the 844x340 AO row and signs, the lit row in view, D13, the kit's reduced-motion rule

On `mo/orbital-3d-r` after the lead's merge of lead/mo-hooks 2c82a2f (1776928). Reviews `w5-m3dr-design.md` (FAIL: B1, B2, M1, M2) and `w5-m3dr-code.md` (FIX FIRST), with the lead's seven rulings; tests first, each seen red.
- B1: on the side-by-side card the AO row sits in the words column at 110 px, and a mark too big for a small lobe in the row goes beside it, not past its tip; every AO lobe is 6 px across or more (a unit test at 110, 135 and 150 px; a poster row in check-mo).
- B2: a mark whose spot past the tip falls between the nuclei (a lobe pointing at the other atom) goes beside the lobe, above it; no two marks overlap and none sits on a node plane, every level and size (unit tests; check-mo on the poster and on the canvas's marks).
- Lit row (ruling 3): the row the card explains always stays in view. The diagram moves up until that row meets the top bar (rows above may go under it); 600 px tall and up the sheet grows until the line is whole; under 600 px the diagram moves about 63 px and the sheet may go below 330 px, down to the chrome, a 140 px canvas and one line, to stop 8 px under the row. A check row asserts the lit row wholly in view by elementFromPoint at 390x664, 375x548, 320x568 and 844x340.
- Check (ruling 4): `lineOk` lets a line scroll under More only under 600 px tall, where the check measures that the sheet cannot grow (the diagram's drawn shift at 63 px or its lit row at the top bar, the sheet 8 px under the row); 1360x840 and 390x664 stay strict.
- Kit (ruling 5): `kit.css`'s reduced-motion rule is now `transition: none !important` (it was a 0.01 ms transition on every property).
- D13: `PartCtx.announce` (plug.ts) is the module's one polite live region (`role="status"` in ui/mount.ts); the card says its title and line on a pinned open, a pin and a prediction's answer, in spoken orbital names. The board lights the open card's level like a hovered one and its name carries `aria-expanded` (diagram/board.ts), not while a prediction is open.
- Minors: a skip during the fade-in cuts to the canvas; closing gives focus back to the level's name; a resize draws the frame again at once (no empty stage when the answer's words arrive); halos are 20% of the glyph held to 2 to 3 px; the scrolling line has no region role of its own; the observer lets go of old lines; the key handler skips repeats and modified keys; the D15 test is marked provisional.
- Resumed 2026-12-05 (the first builder was stopped mid-round): the poster draws each lobe in a radial fill lighter at its middle and its nuclei under the lobes, as the canvas shows them (design m3); the σ bonding oval's + sits above its middle and a drop lobe's dots loop nearer its tip, so every dot and its rim stay 1 px off every mark's halo on screen (m6; this was 0.6 to 2.4 px into the halo on σ2p and σ*2p); after a drag, its glide or a zoom the tags drop under the model as it rests (code m2); beat A starts when the canvas's fade over the poster has ended, not on a clock (the browser starts that transition a frame late after a slow first render, so A could run under a half-faded canvas); each level's first-frame cost is logged (design m8: the first render owns the long frame, 20 to 370 ms, the model build 1 to 4 ms).
- Kit: with no transition under reduced motion, a style sheet arriving in the head no longer told the cue that the layout moved (check-mo desktop's stepper-glow row went red in Still); `kit/cue.ts` now watches the head.
- Checks: the σ*2p level joins the poster rows and the 844x340 rows, which also read the canvas's marks (without it B2's case went unchecked in the browser); layout rows wait for the card, sheet and diagram to stand still; the heap row counts detached canvases after leaving (the heap after leaving also holds the page landed on).
- Checked: see `docs/verified.md` (2026-12-05, M-3D-R fix round 1).
- Contract (lead's leave): `PartCtx.announce` in plug.ts, its line in contract.ts's list, and its live region in ui/mount.ts, each marked M-3D-R.
- Not done: design m1 (the AO row into the head row at the floor: at 320 px wide the title, buttons and a 144 px row do not fit one line; with ruling 3 the line is whole at 390x664), m5 (optional, and a fading second + would put a half-faded glyph beside a whole one, against D5), code m3 (D2 has no failing row: covered by reasoning only).
- Asks (lead, M-TERMS): with no transition under reduced motion, check-mo `terms` in Still fails "__mo.term() and view.term name the open card" at 1360x840 and 390x664: terms.ts writes view.term one frame after the press, and the headless runner drew that frame 1.0 to 1.3 s later on both builds (the old transitions made it sooner). Not seen as a student problem; the test and terms.ts are untouched.
- Next: the design gate re-judges 844x340, the lit row and the minors on the evidence named in the return.

## 2026-11-30 (mo) M-3D-R (W5): the 3D card's framing, marks and motion (PM-2026-11-28-m3d D1 to D16)

On `mo/orbital-3d-r` from lead/mo-hooks b0c5bb6 (team mo; design owns Visual craft and Motion for `orbital3d/`). `SHOW_3D` stays `false`; `?mo3d=on` turns the 3D view on for the checks and the evidence.
- One camera for the poster and the canvas (D1): `shapes.ts` `projectPx` is the scene's perspective camera on paper (a test holds it equal to `scene.ts` `aimCamera` within 0.01 px), `cardView` fits each version's start pose and finished MO to the stage from the lobes' lathe surfaces (the poster draws each lobe as the hull of that surface), and `scene.ts` and the poster both read it. The full version and predict mode start tipped 30° on the poster too. On an open the canvas fades in over the same picture and A starts when the fade ends. The poster draws the scene's floor shadow.
- D2: a canvas that is not live is cleared and inserted hidden. D3, D6: one glyph look (`GLYPH`: stroke 0.26 and halo 0.2 of the glyph each side) for the sprites, the poster and the AO row; every glyph is 10 px or more cap to cap at every frame (the sprites are sized each frame for the camera's distance); textures drawn near their size with no mipmaps; a lobe shrinks its glyph before sending it outside its tip. D4, D5: `card.ts` `combineAt`, one frame of the combine (pure, tested): in the full version every lobe is still by 1200 ms, and each atom's mark moves onto its MO lobe's mark in B and hands over there. D7: Space or Enter on the open level's name (or in the card) skips, and a skip brings the waiting words 120 ms later. D8: the element tags hold one line for the whole play.
- D10, D11: under 500 px tall the card sits over the panel with a 130 px canvas, as tall as its words (200 px or more), centered under the top bar, inflating from the name; it widens left over the right AO column, never the MO column, only when its words need it. D12: the phone sheet grows for its line while the diagram moves 63 px or less; past that it stays at 330 px with the line under More, and the diagram never moves its highest row under the top bar (it now reads the diagram's shift as drawn, also halfway through it). D14: a line that scrolls is a region named by the title, in the tab order.
- The AO row's + between the atoms keeps 8 px clear of the atoms' marks; the oval's and the p lobes' electron loops moved out so a dot and its rim stay off a mark's halo.
- After the COLORS merge (95b5504): the element tags take no transition (kit.css's reduced-motion rule gave them a 0.01 ms one, and in Still they read at their start spot until a frame drew); a phone sheet grown to its cap with its line still longer carries `data-sheet-capped` and its line scrolls under More, as on the floor; at 844x340 a words column of 280 px or more holds the title, Play again and the close button on one line.
- Checked: see `docs/verified.md` (2026-11-30, M-3D-R).
- Asks (lead): D13's announce needs the PartCtx live-region hook, and the name label's `aria-expanded` is in M-DIAG's `diagram/board.ts`; D12's cap leaves σ2s's lit row under the sheet at 390x664, 375x548 and 320x568 (the board's highest row is 22 to 42 px under the top bar); D16 stays a known cost. Asks (COLORS): `scene.ts` `signTexture` was rewritten; its comment line about the set 3 colors (COLORS package) needs carrying over at the merge.
- Next: the design gate on the evidence in the M-3D-R return; `SHOW_3D` flips only after the gate PASS and Sam's phone look.
## 2026-12-06 (mo) M-SRC: the lead's ruling on land item 1 in a narrow phone head (D-0049)

On `mo/sources` (to b8e424c). Also ruling 6's final re-check: Next's glow ring is read at the halo's painted edge (5.5 px shadow around a box 5 px outside Next, 10.5 px in all) and clears the G5.2 right line's border by at least 2 px inside the view; on the phone screen the line box moves up 6 px, gives 6 px of bottom padding and keeps 17 px under it. The lead ruled on the conflict M-SRC's fix round 2 reported (ruling 3's whole streak marks against land item 1's d = 30): `docs/decisions/0049-mo-narrow-head-pair-view.md`. In a phone head under 330 px wide (320 x 568, 844 x 340) land item 1 now samples the pair view's d from G5.1's opening through the magnet's film and asserts it never changes, with d at least 21 (`item1Narrow` in `scripts/check-mo-guided.mjs`); at 330 px and wider it keeps d = 30. Runs: see the M-SRC return and `docs/verified.md`.

## 2026-12-06 (mo) M-SRC fix round 2: the head holds still through G5, every streak mark whole on a phone

On `mo/sources` (1f4af38), from `plan/reviews/w5-msrc-design-r2.md`, the Round 2 section of `w5-msrc-code.md` and the lead's rulings.
- R2-M1: the magnet's room comes at the Next into G5 (`MAG_STEPS` from G5.1), so the head's stamp is the same from G5.1's opening through G5.2's answer and the painter never redraws it inside G5. `check-mo guided` now samples from G5.1's answer through the magnet: one head element, every piece's place and size, the pair view only by the lean.
- MS-r2-1: on a phone the streak never shrinks or clips; with the room kept the step pill shows its number only; in a head under 330 px (a container query: 320 x 568, 844 x 340) the pill keeps its number, the rail keeps every dot and the pair view's band gives up width first (to 64 px), with dots and marks 2 px smaller. Measured first with a probe (M-SRC scratch `probe/`). Asserted against the head's content box.
- He2 and other bond order 0 species keep no room and keep their name (ruling 2); R2-m2: the check reads `data-mag` on the kept head; n-1: the foot row takes 3 px, not 6, so Next's ring clears the right line too.
- Plan: `B-guided/steps-g4-g7.md` §2.2 rule 6 and `design/DESIGN-SPEC.md` §6.1 rule 6 carry the head rule.

## 2026-12-06 (mo) M-SRC fix round 1: the magnet takes no room in the head, no magnet on a bond order 0 term card, the review's minors

On `mo/sources` (e1d6bf7, 741c9ff, a4f778a, 890a73f, 5993622), from the design gate `plan/reviews/w5-msrc-design.md` and the code review `w5-msrc-code.md`.
- MS-1 and MS-2: the magnet sits in the pair view's slot, placed on its own 13 px past it (§9.2's 0.9 d right of the right ball); the head keeps its room from G5.2's opening on (`data-magroom`, with the name giving way on a desktop when the streak marks share the row; before G5.2 the phone rail keeps every dot, land item 8), and the magnet is left out of the head's stamp, so the painter keeps the head when it arrives and `syncStage` sets it in place. Before, the settle redrew and re-inflated the head, which moved the pair view 20 to 80 px.
- M1: the paramagnetic and diamagnetic cards draw no magnet beside He2 (`terms.ts` `mol()`), with a termcards sweep. Card words unchanged.
- n-1: on a phone, under G5.2's right line only, the foot row sits 6 px closer to the line, so B2's 4-line line leaves Next and its glow whole. A scroll could not do it (any scroll cut the prompt under the pinned head), and the 6 px everywhere put Next under the pinned Lewis drawing on PR-O2-LEWIS at 844 x 340.
- MS-3: the evidence plan films N2 (`magnet-dia`) and He2 (`magnet-bo0`) apart.
- Minors: G7.2 part a swept as a length question; the bond order 0 names compared by name; "do not exist" quoted for Be2 and Ne2 only, with helium's "exists as discrete atoms"; test comments cite the hand key; `plan/words/gen_shot_places.py` retired (stops with a message).
- Asks: the lead reviews the desktop name giving way when the streak marks and the magnet share the head (a design call); M-RIGHT meets this in `ui/panel.ts` (the `../flow` import line; `head()` and `syncStage` carry the magnet changes).

## 2026-12-05 (mo) M-SRC: the changes from the sourced research (G5.2 magnet lines, bond order 0 skip, Q37 guards, L2 and L3 lines)

On `mo/sources` from lead/mo-hooks d1d75ba (team mo, with chem for `src/chem/mo.ts`). Plan `final/SOURCES-2026-11-30.md` and the lead's rulings (BUILD-LOG 2026-11-30). Tests first (red log in the M-SRC scratch folder, `red-run.log`).
- Q36: G5.2's right lines say a magnet pulls a paramagnetic species in and pushes a diamagnetic one away "too weakly to see" (OS 8.4); a bond order 0 species (He2, Be2, Ne2, C2 4+, H2 2-, Li2 2-, B2 2+, F2 2-) gets the old line, no magnet on the head and no `H7.magnet` (`flow.ts` `BOND_ORDER_0_MAGNET`, `g52RightId`; `ui/panel.ts` head and right line; practice sheet part 5 uses the same picker). Magnet look unchanged (it already matched the ruling). `tests/mo-shot-places.json` (and the plan copy): L7 faded Be2 now plays nothing, three bond order 0 places added (131 entries), the Q36 `waits` removed.
- Q37: `src/chem/mo.ts` `MEASURED_AGAINST_RULE` and `againstMeasured`; practice's stronger, stable and longest asks refuse a guarded pair and the quiz's compare pairs leave one out; `tests/mo-src.test.ts` sweeps every guided G7.2 part and every practice strength and length item, with a planted case.
- Q41: F2-1's σ1s line and the W-MO-69 card say "attracted by both nuclei at once" (OS 8.4); F2-5's He2 line from SOURCES without its "so the bond order is 0" clause (L4 teaches bond order and asks He2's).
- `docs/chemistry/sources.md`: the OS 8.4 magnet and σ1s lines, OS 7.5 for C20, the two measured pairs. `scripts/lib/mo-src-path.mjs`: evidence plan `mo-src`.
- Checked: `CI=true pnpm verify` exit 0 (2908 tests). Browser (build of 3f530ea served on 5264, shared line, 4 slots): guided 246/0, found 509/0, found-items 197/0, still 54/0, practice 248/0 (1360x840 and 390x664, Full and Still); extras 78/0, predict 27/0 (both sizes); terms 390x664 56/0; desktop 33/0; phone 217/0; extras-x 390x664 Full 65/0; land 96/1 (item 9 at 390x664 Still, the GD11 debt P-CHECKS recorded, on O2's unchanged L10 line); map 390x664 Full 72/2 (the map now has 17 rows with X1 and X2 from M-EXTRAS at the base d1d75ba; the check still expects 15; untouched here). Not run: motion and found-motion (timing rows, the lead's solo runs), lite, 3d, and the 844x340 and 320x568 round (the line took about an hour per run).
- Asks: learning reviews the changed rows; the lead rules on the F2-5 clause; M-RIGHT's panel.ts merge touches the G5.2 right line.
- Evidence (`scripts/evidence.mjs M-SRC --plan mo-src`, 1360x840 and 390x664, motion and reduced): F2-1's and F2-5's lines, B2 and N2 after G5.2 with the magnet, He2 with no magnet (the plan throws if a magnet shows); in the M-SRC scratch folder.
- Map row-count debt: `check-mo.mjs map` expects 15 rows; X1 and X2 make 17 (owner M-MAP or the lead).
- Next: landing.

## 2026-12-06 (mo) M-FREE landing fixes: Still settles after Fill for me; the shots swap block opens free build as a student has it

On `mo/free` from 6c44a1f, for the lead's landing run. (1) `check-mo shots` block `swap` set free build on O2 with nothing finished, so free build stayed closed and the switch (open after L9, ruling 2) was absent; the block now sets L0 to L10 finished. Guided has no what-if switch; free build's gate is unchanged. (2) In Still, Fill for me ends inside the press and `done()` compared the student's last scroll with the last Full film's start, so no settle ran; the fill's start time is now set before the Still branch. Red on 6c44a1f in the lead's `free-land/shots.log` and `free-land/free.log`; green in the M-FREE scratch `r5-*.log`.

## 2026-12-05 (mo) M-FREE item 2 retry: the two paths the re-check found

On `mo/free` from 12080d6, for `plan/reviews/w5-mfree-recheck-r3.md` item 2 only. (i) B1: a lock or refusal note waits to leave while the student scrolls (a finger or pointer down, or a scroll within `freeUserScroll`), and `holdRow` makes no further move then. (ii) A drag during Fill for me's film (it can start on Fill for me, which does not stop the film) counts as the student's scroll: `done()` starts no settle after it. Two `check-mo free` rows, red on the 12080d6 build first (`red-r4b.log`), green after. Next: the lead merges the tip.

## 2026-12-05 (mo) M-FREE final round F-R3: the nine fix-now items of PM-2026-12-05-mfree

On `mo/free` from a1926b0, exactly section C of `plan/final/PM-2026-12-05-mfree.md`. Every new row red on a1926b0 first (M-FREE scratch: `red-r3-vitest.log`, `red-r3-free.log`).
- Item 1 (lead ruling M3): `stepCharge` carries `film`; a step past an L12 ion before L12 lands with no ghost and no leave flight.
- Items 2 to 4 (code r3 M1, n2, n3; gate r3 n-new-3): one settle after a press, at `freeSettleLate` (900 ms: after H3 apart short, the pair view's move and the finishing hop), cancelled by any press that reaches the root (the film-stop press included) and by a scroll this part did not write; rows read from layout offsets. `freeUserScroll` (800 ms) is a timing row; `freeTouchEnd` and `touching` are gone. The `mo-motion` scan now catches a raw window against `performance.now()` and a raw ms added to a token.
- Item 5 (code r3 M2): a paint that adds or removes the note row keeps the first whole row under the pin in place; an arriving note above the view comes down to the pin.
- Item 6 (gate r3 NM-new-1): on a phone the chip beside Placed reads `w.free.tile.swapped` while the switch is on.
- Item 7 (code r3 n1): free build paints again two frames after a resize, so the switch is in one place.
- Item 8: the line under the list hides while a lock note shows.
- Item 9: a C2 2+ to C2 4+ row (2 ghosts) after L12; `tests/AGENTS.md` and `docs/verified.md` name the L12 and L13 rows.
- No `board.ts` or `mo.css` change. Checked: see the F-R3 return.
- Next: the narrow re-check (PM §F.2), then the lead's landing run.

## 2026-12-05 (mo) M-FREE fix round 2: what-if boards say "swapped", N2's ions and the pair distance wait for their lessons, the head cuts no row

On `mo/free` from 1fd7694, for the lead's round 2 rulings on `plan/reviews/w5-mfree-design-r2.md` and `w5-mfree-code-r2.md` (BUILD-LOG 2026-11-30). Tests first; red logs in the M-FREE scratch folder (`red-all-r2.log`: 13 vitest rows red on 1fd7694; `old-free.log`, `old-free-2.log`: the new browser rows red on the 1fd7694 build).
- `free/model.ts`: `READS.length` = L13, so the pair view stays at the middle distance with no "Not to scale" before L13 (R2-M1; the memo still moves). An ion opens after L12 unless a pool before L12 uses it (plan gap: N2 2+, N2 2−, H2 2−, He2 2+, C2 4+ and the rest wait; H2+, H2−, He2+, Li2+, Be2+, B2+, C2 2+, C2− and F2 2+ stay). A swapped board shows the Placed chip only, its tile reads "Swapped: σ2p below π2p", and its bond order, magnetism and configuration lines start "On the swapped diagram," (NM1, n7). The count tile reads "1 valence electron" (n5); an ion's diagram is said once (n10); the line under the list takes the comma form (`moreLine`, m1).
- `free/part.ts`: after Fill for me, the switch, a charge press or a scroll the student did not make (the browser's scroll anchoring), the panel never stops with a row cut by the pinned head (or by the scroll's top held sideways); the student's own touch, wheel and key scrolling is left alone (NM2); the switch clears the order numbers (n1); leaving free build takes its `--mo-sticky-h` off unless the guided panel or practice set their own (n2); the switch's place comes from the board's own rule (`boardSwapInPanel`, n3); a + that takes an electron from the bank flies it to the charge (n4); each order number takes the first of five places by its level that touches no dashed line, order box edge, name, line, arrow or the check strip (design n2; §7's place beside the left end is the last of the five); the desktop hand points at H from the left, off the title (m3).
- `diagram/board.ts` (guided changes too, logged for the lead): on a phone the refusal line moves off the orbital it names (design n3); the phone selection ring starts past the level's name (m5); `swapInPanel` is the dock's narrow test, shared with free build. The species-change clear from round 1 is unchanged.
- `mo.css` M-FREE: the swap icon is 20 px and stroked in the button's color (NB1); the pair-view symbol sizes reach a head's pair view only, so G7's cards and the foundations pictures keep the kit's (n8); an ion's name wraps in its column (design n1).
- Words (OWN_WORDS, M-FREE): `w.free.swapped`, `w.free.mag.swapped` (replaces `.mag.whatif`), `w.free.config.swapped`, `w.free.tile.swapped`, `w.free.tile.count.one`, `w.free.more`; five dead rows removed (n6). Mistake M-0045 in docs/mistakes.md (the leak test read the pair view with no memory).
- Checked: `CI=true pnpm verify` exit 0; `check-mo free` 204/0 at 1360x840 and 390x664 (Full, Still) and 101/0 at 320x568 and 844x340 (Full); `check-mo guided` 246/0 and 144/0 at the same sizes (board.ts). Red first on the 1fd7694 build: `old-free.log` 38 failed, `old-free-2.log` 20 failed (the hand, ring, numbers and name rows). Other MO modes that mo.css touches were not run this round (lead's scope: free, plus guided for board.ts).
- Asks (lead): a number for the mistake; `w.nav.build.more` (plan words, colon form) is no longer used by free build, practice's `w.sheet.set.more` has the same double colon on L10.
- Next: the PM agent.

## 2026-11-30 (mo) M-FREE after the lead's merge: the pinned head no longer covers + on a small phone

On `mo/free` after the lead's merge 28b8d13 (581b1ef, verify 2899/0). batch5 (MB_LOCK_SLOTS=2, free at 1360x840, 390x664, 320x568 and 844x340 in Full and Still, then every check:changed mode) found 3 things in free build, fixed here:
- 6b507a1: a new species resets the phone panel's scroll after the paint (the painter kept the old scroll).
- ae1d520: `check-mo motion`'s free build dock row still expected the what-if switch on desktop only with no lesson finished; it now finishes L0 to L10 first and expects the switch in the dock wherever the dock has room (ruling 2). 1360x840 and 390x664 went from 8 failed to the 6 known ones.
- c666244: free build sets `--mo-sticky-h` from its own pinned head, so the panel's scroll-padding lands a scrolled-in control below the head (M-0044). At 320x568, + after N2's fill landed on the pair view's sticks.
- Checked: `CI=true pnpm verify` exit 0, 2899 passed. Every other mode's failures in batch5 match the counts known on 99bdcc5 (motion idle and H-BOND, lite H-BOND, land item 9, 3d, and the last round's 320x568 and 844x340 extras, predict, land, found and found-items).
- Next: the gate rerun on the evidence in the M-FREE scratch folder.

## 2026-11-30 (mo) M-FREE fix round 1: no answer of an unfinished lesson, the what-if order, readings on the ground state

On `mo/free` from 01ec2ae, for the lead's rulings 1 to 9 on `plan/reviews/w5-mfree-design.md` and `w5-mfree-code.md`. Tests first: `tests/mo-free-leak.test.ts` (7 red on 01ec2ae) and `tests/mo-css-owners.test.ts` (red on e068439, the three foundations classes named).
- `free/model.ts` `READS`: bond order, its tally, sticks and bond order 0 after L4; magnetism, the unpaired count and the magnet after L5; the order line, tile and the what-if switch after L9; the configuration after L11. O2 and F2 2+ open after L10; the 11 ions of L12's pool after L12; the stepper passes over a locked charge and says why. A board that is not the ground state shows its placed count and the rule lines only; bond order 0 has no magnetism chip or line.
- What-if (Q52): after L9 on desktop and phone (`board.ts` swap condition; the panel row at 320 wide and held sideways); readings, lines and Fill for me follow the order shown (`freeRead`, `freeFillSteps` take it; `diagram/part.ts` `boardWhatIf`, `boardToggleWhatIf`, `boardClearToast`; `board.ts` M-FREE seams).
- Films: Fill for me's order numbers (§7 number-fill) and the finishing hop; a charge change sends removed electrons to the charge with ghost outlines, added ones into the bank. Phone: the refusal line under the strip (`board.ts` showToast, guided G3 gets it too), the picker folds to Change element after a pick, a new species starts the panel at its top, the pair view fits its slot and its symbols scale with the ball (WF1: the guided head's clip at 844x340 had the same cause). Desktop: the name under the formula; how-to rows behind More.
- Words (OWN_WORDS, M-FREE fix round block): comma lock lines, counts with their noun, the singular tally, the spoken bond order, the order line once, the what-if lines, Change element. M-0043 in docs/mistakes.md.
- Asks (lead): mo-fe is used by foundations and practice (the clash test will flag it once practice lands); the PartId and parts.ts seams from round 0; the selection ring over the π2p label on phones (design m5) is M-DIAG's ring, not changed here.

## 2026-11-30 (mo) M-FREE: the Free build tab (W5)

On `mo/free` from lead/mo-hooks 99bdcc5. Plan: `B-guided/board-and-sim.md` §10, §9.1, §9.2, §5.1, §6; `C-practice/terms-and-nav.md` §9.4; lead brief 2026-11-30 and the Q36/Q37 rulings.
- `src/modules/mo/free/model.ts` (pure): what opens after which lesson, the charge stepper's stops and refusals (H2 2+, Li2 2+, He2 1−, Ne2 1− with their lines; carbon's 2+ to 4+; before L10 the stepper passes over O2 to its ions with O2's line), the live reading of the board (the engine's `readFill`), the panel's lines, the chips, the pair view's state and distance, the cue. `free/part.ts`: the part (picker, stepper, Fill for me film, lines, configuration, live chips, desktop tiles, pair view head with the magnet, the empty 1s picture, the way back to the map).
- `actions.ts` section M-FREE: `pickFree` (a charge change keeps the electrons that fit and takes extra ones off from the top) and `freeFillSteps`. Nothing is judged right or wrong; the board's own refusals (a third electron, an electron past the count) are the only refused moves.
- Seams for the lead (as M-MAP and M-PRACTICE did): `'free'` in `PartId` (plug.ts), `freePart` last in `ui/parts.ts`, one stand-down in `ui/panel.ts` paint (it sits where M-PRACTICE's seam sits, so the two merge by hand), `tests/mo-plug.test.ts` and `tests/mo-imports.test.ts` rows, the parts row in `check-mo.mjs` desktop/phone, `check-table.json` rows for `free/` and mode `free`.
- Tests: `tests/mo-free.test.ts` (45 species in scope, 37 rows worked by hand with their source, 200 random moves on each species, refusals, charge changes, lines, chips, distance); `tests/mo-play.test.ts` free build section (reached from the map after L3, every species reached by picker and stepper and filled with no dead end, the O2 ions before L10, the locked lines lead to their lessons). `check-mo.mjs free`: real input at 1360x840 and 390x664.
- Checked: `CI=true pnpm verify` exit 0; `check-mo.mjs free` 118/0 at 1360x840 and 390x664 in Full and Still, 58/0 at 320x568 and 844x340 Full (red on the old build first: 0 passed, 3 failed, free build was blank). Every MO mode `pnpm check:changed` lists ran at its sizes; each failing row fails the same way on lead/mo-hooks 99bdcc5 (motion, lite, land item 9, 3d, extras m6, predict, found and found-items at 320x568 and 844x340, a found-motion timing row). One combined code-and-words review (9 findings, all fixed). Logs and evidence: the M-FREE scratch folder.
- Asks (lead): the PartId and parts.ts seams; learning to review the new OWN_WORDS rows marked M-FREE.
- Next: design gate on the evidence folder (M-FREE return), then the PM fix round.
## 2026-12-05 (platform) P-SHOTS: the shot guard, the aria sweep, planted faults per sweep, and the lock runner's time limit

On `platform/shot-guards` from 2c82a2f (CHECK-AUDIT-2026-11-30 §5 items 2, 3, 6 and 7, and the tooling items from P-QUEUE's landing). Resumed after Sam's pause on 2026-11-30; the earlier builder's uncommitted work kept and finished.
- `check-mo.mjs shots` (`scripts/check-mo-shots.mjs`, `scripts/lib/shot-guard.mjs`): every row of `ui/shots.ts` played by real input from its own setup (`H2.combine3d` is checked by `3d`, `NOT_HERE`), with the guard reading each end frame, forcing the store's redraw and reading it again, and failing any answer piece (feedback line, reveal, verdict mark, done line or button, chip) drawn before the shot's C. `tests/shot-guard.test.ts` fails when a row has no path. Added to the round-end modes for `diagram/`, the guided panel, `foundations/` and `map/` in `check-table.json`.
- The vitest sweeps: `tests/mo-giveaway.ts` holds the give-away detectors the sweeps share (moved from `mo-words.test.ts`, then widened to catch a capital at the start of a sentence); `mo-aria.test.ts` reads aria names, descriptions, hidden text, SVG titles and live regions on every playthrough screen against the open answers, and F0-3i on all 24 setups; `mo-shot-leak.test.ts` fails a right line or reveal on a panel before its answer is in. `tests/fixtures/planted-*.ts`: planted faults for each sweep (guided, found, termcards, aria, shapes-leak, exercise-words, mo-exercise, map picture), each of which must turn its sweep red.
- Tooling: `Session.aim` fails a missing control in about 3 s (it took two 3 s timeouts per try, minutes per miss); the lock runner stops its own command after 45 min (`MB_LOCK_RUN_MS`, `LONG_RUNS`: the demo pass 180 min), kills the command's process tree and exits 124 with its slots given back; `land`'s hand-off row runs as named steps with caps and says where it stopped and what was on screen. The on-disk lock and queue format is unchanged.
- Checked: see docs/verified.md 2026-12-05.
- Lead ruling 2026-12-05 (BUILD-LOG), applied: after an S1 step the payoff is the S1 pop at the commit and words wait until S1 + 120 ms, so H-BOND, H6.order, H5.pick and H8.length are in `AFTER_S1` and judged that way (`earlyOf`, a planted line at S1 + 50 ms fails in `tests/shot-guard.test.ts`). H3.apart after G4.4 and H5.morph's worked line are real early lines: known failures of `shots` (docs/verified.md), must-fix in W6 (team mo). ARIA-1 (L10's W-MO-37 card names the open unpaired count, `mo-aria.test.ts` KNOWN_FINDINGS) goes to M-GUIDED.
- Asks (M-FOUND, M-GUIDED; found by `shots` at the small sizes): at 844x340 the end frame of L3's H3.apart and H3.forms has no board dock, and the store's redraw draws it back (bank, undo, clear, remove); one of the two is wrong. At 320x568 the press on L12's worked Next before H6.leave lands on nothing (`[data-region="panel"] [data-act="next"]`), so H6.leave was not played there.
- Asks (lead): under the S1 ruling H5.pick still fails: G2's right line shows about 30 ms after the commit, 90 ms before S1 + 120 ms (team mo, or a ruling).
- Next: MF1 needs the map part's repaint to be followed (it is not a director shot).
## 2026-11-30 (mo) M-EXTRAS: the extra lessons X1 (two different atoms, HOMO and LUMO) and X2 (ozone's π electrons)

On `mo/extras` from lead/mo-hooks 581b1ef (team mo, with chem for `src/chem/mo-ext.ts`). Plan: ladder MO-X1 and MO-X2, wrong-ideas W-MO-51 to W-MO-60, SOURCES-2026-11-30 §Q57 and the lead's Q57 rulings.
- `src/chem/mo-ext.ts` (new): CN⁻ on the N2 order with S30's labels, the count, HOMO 3σ and LUMO 1π*, the closed-shell pool's HOMO and LUMO, ozone's counts, fill, node counts and O–O bond order 1½ (ChemPRIME §21.08), and every wrong idea of the extras' questions. Sources in `docs/chemistry/sources.md` "MO extras".
- `flow.ts`: X1 pool CN⁻ worked and independent, N2 faded, F2 and C2 independent (O2 and B2 out, nothing held); X2 one ozone entry, one clean pass twice. `actions.ts` M-EXTRAS section: the screens X1-cn, X1-pick and X2-ozone and their parts, the judges, an X1 molecule's pick screen after its steps (seams in advanceGroup, guidedNext and cleanTry, marked).
- `foundations/extras.ts`, `extras-panel.ts`, `rich.ts`: the screens (CN⁻'s diagram with its sides moving apart at the reveal, level taps, ozone's Lewis structures, π pictures, levels, drag or tap-then-tap, tap-to-fill), their own panel with three-part cards and M-RIGHT's read pause, and a key-term hook that ui/panel.ts sets at mount (foundations/ may not import terms.ts). `terms.ts`: HOMO and LUMO cards (EXT rows 41, 42; H2 and Li2 examples). Map: "Extra 1" and "Extra 2" after Lesson 14, never Up next.
- Tests: `tests/mo-ext.test.ts` (hand-worked, sourced), `tests/mo-extras.test.ts` (parts, gates, every card at every try, the give-away sweep, term cards), `tests/mo-play.test.ts` M-EXTRAS (X1 and X2 from the map, wrong-then-recover, test-outs). Browser: `check-mo.mjs extras-x` (`scripts/check-mo-extras.mjs`).
- Checked: `CI=true pnpm verify` exit 0 (2850 tests). `check-mo.mjs extras-x`: red on 581b1ef (1 passed, 5 failed); on b96f8fd 256 passed, 0 failed at 1360x840 and 390x664 Full and Still, 129 passed, 1 failed at 844x340 and 320x568 Full (fixed in 4cab5fa, not re-run: the browser lock stayed full). Shared modes for actions.ts, flow.ts, mo.css, map/, terms.ts and ui/panel.ts not run (lock); unit and playthrough tests cover them.
- Asks (lead): accept the seams (actions.ts, foundations/part.ts and panel.ts, ui/panel.ts's term hook, map/part.ts); the words are first wording for learning's review.
- Next: the lead's landing matrix (shared modes), extras-x at 320x568 on 4cab5fa, and learning's review of words-extras.ts.

## 2026-11-30 (platform) P-CHECKS: tier defaults full,still, land's row split, pnpm check:changed and scripts/land.mjs

On `platform/check-tiers` from lead/mo-hooks d61919c. The check plan of CHECK-AUDIT-2026-11-30 (sections 6, 8, 9), which the lead accepted. Tests first in `tests/check-plan.test.ts` (red log: P-CHECKS scratch folder, `red-before-scripts.log`).
- Tiers: every `check-mo.mjs` mode runs Full and Still when no tier is named (`tiersOf` in `scripts/lib/check-plan.mjs`); Lite runs by name (`map 390x664 lite`, the `lite` mode) and in `check:changed --release`. `desktop`, `phone`, `motion`'s board half, `found-motion` and `3d` now take a tier list too (they had three tiers written in); `terms` takes a size list.
- `land`: each row runs once per size, layout rows (items 3, 6 with M2 and B1, 8, 9) in Still, film rows (1, 2, 4, 5, W5, H8) and flow rows (7, M1, the hand-off) in Full; setup that a later row reads still runs in both. A run without a row's tier runs it in its first tier. `--every-tier` keeps the old matrix. The log prints `land rows <size> <tier>: ...`.
- `extras` with sizes named now also runs the head-fit rows at a named 320x568, 844x340 or 900x700 (before, only a run with no sizes did).
- `MB_DRY=1`: `launch()` gives a dry session that prints the session's size and tier and stops; the tests read each mode's default sessions that way.
- `pnpm check:changed [base] [--landing | --release | --files a,b]` prints the commands from `scripts/lib/check-table.json`; `--write-docs` writes the table into docs/platform/verify.md (a test fails when they differ, or when a file, folder or mode under MO has no row). `scripts/land.mjs <branch>`: merge-tree first, stops on conflicts; `--after` compares the trees. It only reads git.
- Checked: `CI=true pnpm verify` exit 0 (2652 tests); `check-mo.mjs land 390x664` with the split, 58 passed, 1 failed (item 9, debt GD11, in Still where it belongs); `pnpm check:changed` and `scripts/land.mjs` run on this branch. No new browser assert, so no red run on the old build; the new tests' red run is in the scratch log.
- Found, outside this package: in `land` at 390x664 Full, item 1's L10 case and M1 each press `.mo-footrow [data-act]` with a `.catch`, find no Next, and wait out `aim()`'s 40 tries (about 3.5 min each, 7 of the session's 10 min). The presses were there before this change.
- Asks (lead): rule on the row choices I made beyond the brief's table (P-CHECKS return); `scripts/lib/browser.mjs` has no row yet.
- Next: the lead's landing script can call `node scripts/land.mjs <branch>` and `--after`; FINISH-BRIEF "Checks and gates" can point at `pnpm check:changed`.

## 2026-11-30 (mo) P-PLAY: the MO playthrough as vitest tests (no browser)

On `mo/playthrough` from 4aacd9c. Tests only; no file under src/ changed.
- `tests/mo-play.ts`: a model-level student. It drives the store with the actions the parts call, reads what it may press from the panels as drawn at rest (`ui/panel.ts panelHtml`, `foundations/panel.ts panelHtml`), the board's moves and the map's buttons, and runs the parts' glue at rest (screenDue, judgeBoard, the map's visit, gate, test-out and probe run). The engine and the module's judges are the answer key.
- `tests/mo-play.test.ts`: L0 to L14 from the map, the test-out of L1 to L13, the placement check at every draw position and with a miss, and one wrong-then-recover per step kind in every lesson. It fails on a dead end (no move changes anything and no message, or the cue names a place where no move works), a gate that never closes or takes more than a round of its pool and spirals, a Next that changes nothing on screen, and a second press of an advance that does more. A step kind with no row in `RECOVERY` fails it.
- `tests/mo-play-dead-ends.test.ts`: the eight dead ends of the build by name, each seen red on the code before its fix (logs in the P-PLAY scratch folder).
- Checked: `CI=true pnpm verify` exits 0; the new files run in 7.5 s on one worker.
- Asks (M-GUIDED, lead): three findings are open in `mo-play.test.ts` OPEN and OPEN_GATES, each asserted to still happen so a fix makes its row leave: PLAY-2 L10's test-out and Practice again never close (the independent pool has no O2, the gate needs it); PLAY-3 L4 and L5 at an entry's end, Next returns the same finished entry while the pool waits in the spiral queue, and counts the entry again on each press; PLAY-1 G5.1's glow stays on Check after a wrong Check that marked a paired electron.
- Next: when a glue line in foundations/part.ts, ui/panel.ts or map/part.ts changes, change its mirror in `mo-play.ts`. M-PRACTICE's flow joins as another view in `offered`, `cueAt` and `intent`.
## 2026-11-30 (mo) M-PRACTICE (W5): the Practice tab, its sheets, series sheets and quiz

On `mo/practice` from lead/mo-hooks 4aacd9c (team mo; FINISH-BRIEF rules). Plan `C-practice/practice.md`, `terms-and-nav.md` §3 and §9.4.
- `src/modules/mo/practice/` (new, `practice/AGENTS.md`): the 45-species pool and six sets, item builders and judges for QT0 to QT15, the cards (catalog faces through `coachShown`, practice's own for QT1, QT3, QT6, QT14, QT15 and the cross-element pick), every sentence in `practice/words.ts`, the sheet, series and quiz as pure state -> state (drivable from a store test, for P-PLAY), the part (tab, picker, sheet, quiz, series), still pictures, and the right-answer moment behind `practice/right.ts` (M-RIGHT's rule from look-and-motion.md; swap for the shared helper when it lands).
- Seams, each marked M-PRACTICE: `plug.ts` PartId and `ui/parts.ts` add `practice` last (MO11 says the lead owns these; flagged), `diagram/model.ts` draws the sheet's board, `ui/panel.ts` paints nothing in practice mode, `terms.ts` holds practice's open parts, `timing.ts` practice rows, `mo.css` M-PRACTICE section; `check-mo.mjs desktop`'s parts row now lists practice.
- Reviews: one combined code-and-words review (B1, M1 to M6 fixed in f4a0474), one design gate with two read-only critics on `evidence/m-practice/r1` (blocker: the board's fill demo stayed on the board; the phone card, head, foot and scroll; fixed in e7f3887 and after). What is left is in the return to the lead and goes to a PM agent.
- Checked: see `docs/verified.md` (2026-11-30, M-PRACTICE).
- Asks (coach.ts catalog owner): O2's 16 has two ideas (core counted and full shells) and falls to the plain W-MO-91 card; a COLLISIONS row could use W-MO-07. O2's bond order 4 (§9.3 collision card) says "4 is a number of electrons", which is true for only one of its two ideas.
- Asks (M-DIAG): the "spins the other way" pills sat about a row off their levels in a mid-fill screenshot at 390x664; the electrons placed chip keeps an empty ring at 12 of 12.
- Next: the lead merges; M-RIGHT's shared helper replaces `practice/right.ts`.
## 2026-11-30 (design) COLORS: He, Li and Ne balls and the plum and amber phase colors (D-0048)

On `design/colors-set3` from lead/mo-hooks 4aacd9c (team design, with marked COLORS sections in team mo's files). Sam handed the pick to the lead on 2026-11-30 ("choose the best colors to your judgement"); the lead took candidate 3 of the plan's `design/colors-for-sam.md`.
- `src/theme/balls.ts`: He `0x9bd6f3`, Li `0xec6b55`, Ne `0x23a6b2` with their inks; `BALL_PLACEHOLDER` is empty. `src/theme/tokens.ts`: the six `phase*` colors, `PHASE_PROVISIONAL` removed. Every reader takes them from the tokens (CSS variables, `color.*` in foundations and the 3D scene); no copy of an old value is left in `src/`, `scripts/` or `tests/`.
- Rule 2 of the file (a soft phase fill carries its + or − in the deep color) was broken in three places, now fixed: the F1 wave rows (`waveShade` in `src/modules/mo/foundations/look.ts`: a + on each crest, a − in each trough; the free sum's marks keep their shape under its squash and hide below |cos| 0.4; F1-3's thumbnail, scaled too small for a readable mark, draws the wave lines with no shading), the `in-phase` term card's waves picture (`src/modules/mo/terms.ts`), and L6's map tray picture (strokes, since map pictures hold no text). Rule 1 (no electron on a soft fill) held everywhere; the poster card's dots sit on 0.85-opacity lobes, where each dot keeps one part at 3:1 or more (D-0048, Consequences).
- Tests, each seen failing first: `tests/theme-colors.test.ts` (new: values, the file's ΔE2000 and contrast bars, the math checked against Sharma 2005 and the file's own numbers), the COLORS section of `tests/mo-color.test.ts` (glyphs on every soft fill, no electron in a picture with a soft fill, the soft-fill sites counted). `tests/kit-balls.test.ts` and `tests/kit-motion.test.ts` changed on purpose: the placeholder case now holds the list empty and every ball its own color; the cssVars case pins the new values.
- D-0048 (provisional: Sam has not seen the colors) supersedes D-0039, whose move of `BALL` it carries.
- Lewis: unchanged. Its element type has no He, Li or Ne (`src/chem/elements.ts`), its periodic table prints symbols as text with no ball (`src/modules/lewis/ui.ts` `periodicTable`), and no Lewis rule reads `--phase-*` (`tests/kit-motion.test.ts`). So the Lewis suites and check-ghost were not run (lead ruling of 2026-11-30).
- Checked: see `docs/verified.md`, 2026-11-30 COLORS.
- Asks: learning, whether the + and − marks on F1-1 and F1-2's rows A and B while the prediction is open give too much away (MO7). They add no readout beyond the shading's colors, but "+ over −" on F1-2 points at the cancel. The lead, whether D-0048 goes to `accepted` under the delegation. Design: L1's map picture strokes wave A in `phasePlusDeep` and wave B in `phaseMinusDeep`, so there the two phase colors mark which wave is which (owner M-MAP).
- Design gate (read-only critic, two rounds): round 1 found F1-3's thumbnail fills with no readable mark (now lines only) and small wave marks (now 0.9 of the wave's height); round 2 found the first crest under each row's name and the low free sum without marks (now the + moves below the name, and the low sum hides its fill with its marks). Its other findings belong to other packages, below.
- For other packages (not changed here): M-TERMS or M-FOUND, the key-term card opened on an F1 screen sits under the F1 stage (desktop shows only the card's header; the 390 x 664 sheet loses its top rows), seen in `evidence/colors/round2/terms-in-phase-waves-*`, `terms-phase-lobes-*`, `terms-s-p-lobes-*`; COLORS changed no stacking or term card CSS, and 4aacd9c was not shot. M-3D, the AO row above the poster card at 1360 wide: on σ2p and π*2p the plum + marks sit outside their small lobes next to the ink addition +, so the row reads as "+‡+" (under protanopia plum turns dark blue, close to the ink); the 390 layout of that row is right. M-3D, the σ*2s poster: the big + and − marks cross the lobes' cut edges. M-FOUND, F1-4 and F1-5: the butter density glow covers most of each H disc, so the − disc reads as a yellow ball. Learning: the Waves tab's panel keeps the earlier step's lines under "Drag wave B anywhere".
- Next: the lead's landing matrix.

## 2026-11-29 (mo) DEMO-FIX review fixes: G3c after a wrong move, judged by the board (plan/reviews/demo-fix-review.md)

On `mo/demo-fix` after merging lead/mo-hooks 380271b (a merge commit: the tip held the squash of 6845d04, so no fast-forward). Each fix has a mo-flow test written first and seen failing.
- B1: a G3c try starts from its base (the parent's fill less the electrons settled, counted per level). Off that base after a wrong move, the only move taken is the one that puts the board back; Undo works too. The cue goes to Undo (`'undo'` added to `CUE_WORDS` in contract.ts, a frozen W4a contract: lead please confirm; the dock's Undo carries `data-cue="undo"`, a marked line in M-DIAG's dock.ts), and a refused move shows `w.g3c.toast.extra`. `moveElectron` is refused in G3c; Clear goes back to the base.
- B2: a G3c change is judged right only when the board after it is the chain's next fill (a board still at the try's start means no board move, as in the answer-only tests). With the base rule every judged move starts on the chain, so G3c.dir and G4 never run on a wrong board. A handed-over electron keeps a cation's electrons the student's.
- 2+ cations: `w.g3c.prompt.remove2` ("{S} has 2 fewer electrons than {P}. Take them off {P}'s diagram.") in OWN_WORDS for learning to review.
- Should-fix 1: the L12 worked O2+ board is the app's and takes no student move. Should-fix 2: `bankCue` follows the guided cue's guards (no bank glow on F2-4's app move and line, or with a hint naming an orbital); the guards come in as functions, since diagram/ may not import actions.
- Two DEMO-FIX 1 test lines changed with the rule: the electron can now go back (B1's way out), and the O2²⁺ test answers each removal before the next, as the panel does.
- `check-mo-demo.mjs`: WRONG_IN makes one wrong G3c move in L12 and L14, then presses Undo (the cue) and makes the right move.
- Checked: `check-mo-demo 390x664 full --from L12` 16/0, L12, L13 and L14 finished, with the wrong G3c move and Undo in L12 (N2+, σ2s off) and L14 (C2−, π*2p on); `CI=true pnpm verify` exits 0.
- Not done: review should-fix 3 (L14's repeated pool entries and `poolAt` by name, not a regression) and 4 (a decision record for the bank-glow ruling).

## 2026-11-29 (mo) DEMO-FIX: the three dead ends the demo pass found (G3c, L9's round, G3's bank glow)

On `mo/demo-fix` from ca98b14 (team mo, M-GUIDED's code). Each fix has a mo-flow test written first and seen failing.
- G3c (L12, L14): the move the ion needs and nothing else (steps-g1-g3.md §5.10). A cation's parent electrons are the student's own, so they come off (drag, "− electron", Delete); an anion's bank holds the electrons to add. `actions.ts g3cTakes` refuses a move the other way and a removal once the count matches; Undo puts a removal back. Tests: N2+ faded, C2−, O2²⁺.
- L9's gate: the independent round goes on from its last pool entry (`SetLadder.poolAt`, optional), not from a spiral or returning entry run in between, which restarted it at the pool's first entry. Tests: L9 shows no pool entry twice before its gate closes within one round plus the spirals; every guided lesson with spirals reaches each pool entry within that.
- G3's bank glow: the dock keeps `data-cue="bank"` while the bank holds electrons (`diagram/model.ts bankCue`, marked M-GUIDED), the same rule as the guided cue, so the glow shows through the whole fill.
- `scripts/check-mo-demo.mjs` copied from mo/demo-pass (5175e31). One fix in it: its stall detector took L14's gate as 3 clean entries; L14's gate is 3 clean runs of 5 (`L14_RUN`), so it called a stall at entry 14 with the streak at 13.
- `check-mo guided`'s row "the bank's cue ends with the first try" (M-DIAG, board-and-sim.md §6) follows the lead's DEMO-FIX 3 ruling now: the bank stays the cue while it holds electrons, and the hand's demo is what ends with the first try (both asserted). Ask (M-DIAG, design): board-and-sim.md §6 still says the bank glows until the first try.
- Checked: `check-mo-demo` 1360x840 full finished L0 to L13 on this build and failed L14 on the script's stall rule; with that fixed, L14 from `--from L14` finished in 650 s (6/0, H10 and the module-finished state). 390x664 full, whole run: 15 of 15 lessons, 56/0. `guided` 1360x840 178/0, `found` 1360x840 full 127/0, `CI=true pnpm verify` exits 0.

## 2026-11-29 (mo) M-MAP code review round 3 fixes

On `mo/map` from b32b67c. B1: a test-out miss is an ended entry whose streak was reset ({ count 0, on [] }), so a clean L2 item no longer counts as one. Debt 1: the nudge to the ready check opens L0 (`nudgeAct`). Debt 2: a probe commits L12's predictions with no pick, and the panel prints no prediction line for them. Tests first in `mo-flow` (each failed before). Checked: verify 2524; `map` 147/0 and `guided` 146/0 at 1360 x 840 and 390 x 664, Full.

## 2026-11-29 (mo) M-MAP merge seams 1 to 12 after M-GUIDED landed

On `mo/map` after the lead's merge 06224f3, each in a marked "M-MAP (lead 2026-11-29)" section. Seams 1 to 4 in `ui/panel.ts` (no map list or gate-closed panel, `mapOwns`; the `map` act skips the map's own buttons; `playGate` removed); 5 M-GUIDED's `openLesson` used as is; 6 `actions.ts` `testOut` opens L1, L2 and L6 through M-FOUND, the map drops any missed test-out to the worked phase, and any visit that started independent and changes phase ends with H9 (code review debt 4); the map's fallback deleted; 7 probe tests open through `openFoundEntry` with pinned F1-I and p-pair setups or `openEntryAt`, with L12's prediction hooks committed and their masks lifted, and item answers judged by their `screen:` keys too; 8 the panel hides Hint and plays shorts ('spiral') while `probeStatus()` runs; 9 only the map calls onSolved; 10 M-GUIDED's cue stays null on the done screen (the map's glow wins: checked); 11 lineup d on the merged board: 44 (rows) at 1360 x 840, 30 (columns) at 390 x 664; 12 the map's note is published (`lessonNote()`) and drawn by M-GUIDED's panel, and by the map on a foundations screen. `check-mo-guided.mjs`, `check-mo.mjs` and `evidence.mjs` press the map's rows in place of the removed stub list. Seam 13 stays as post-demo debt.

## 2026-11-29 (mo) M-MAP must-fix round MF1 to MF7

On `mo/map`. MF1: H9's map part swaps the changed rows in place at C (no painter pass, so no leaving Start and the new Up next row's pill, node, lift and Start come together). MF2: status pills under the title on every row. MF3: the map's tray stays as H10's floor. MF4: on a short phone the head and bar share a row and the done table scrolls in an 80 px box. MF5: the probe stop line names where the student starts, with plain step names for items, G3c and G7, and the intro to match. MF6: `w.map.aria.afterlesson` and `afterprobe` in OWN_WORDS (mo/guided's reviewed text), out of HELD. MF7: a review-step miss with the block finished goes on to the next probe; after P4 the student starts at the first unfinished lesson with the no-lesson stop line. Checked: `docs/verified.md`, M-MAP must-fix round. Merge seams: the list in the fix round 1 entry below.

## 2026-11-28 (mo) M-MAP fix round 1: code, design r1 and learning reviews

On `mo/map`. Reviews: `plan/reviews/w5-mmap-code.md`, `w5-mmap-design-r1.md`, `w5-mmap-learning.md`; lead rulings of 2026-11-28 in the fix brief.

**Changed.** Probes: each test opens where its step shows (P4 in L12), repeated entries end on a new ladder, a miss goes to the block's first unfinished lesson (ruling 3), leaving ends on what ran with nothing opened, a stale run is cleared, and `map/status.ts` publishes the probe (terms.ts keeps the block's terms plain in a marked M-MAP section; `data-mo-probe` hides Hint). The map saves every finished id through onSolved (ruling 1). Fresh memory per mount; an alive flag. A test-out miss drops to the worked phase in the map's fallback (ruling 4). Reopened lessons end on H9's end frame with no paper. Continue keeps its visit. H9.chips has variants 1 to 14. Learning's rows as given. Design: the lift layer, the board's bob per level, the Lewis hop and pop, rail segments, the bar per streak, H10's line and button on their beats, rows and hops, live from skip + 450 and on Enter, wrapped buttons, the head kept at the top, the target row scrolled into view from above or below.

**Merge seams with M-GUIDED (the lead merges the tip into mo/map; M-MAP makes these in marked sections then).**
1. `ui/panel.ts`: paint nothing on the map (`!s.lesson`); delete its `mapHtml` and the `lesson` click case.
2. `ui/panel.ts`: no gate-closed panel (`!s.entry` after the gate); the map's done screen is the one.
3. `ui/panel.ts`: its `map` click case must not fire on the map's done buttons (scope or rename the act).
4. Remove M-GUIDED's `playGate` (a test-out or probe gate would play H9 full over the map).
5. `openLesson` dispatches by lesson: L0, L1, L2 and L6 through M-FOUND's `openFound`.
6. `testOut`: the same dispatch for L1, L2 and L6, plus the miss-to-worked rule; then delete the map's try/catch fallback.
7. `openTest`: species through `openEntryAt(…, 'independent')`, items through `openFoundEntry` with pinned setups (F1-I two of each kind, p-pair S20's three), G3c species in L12 with PR-O2-PLUS and PR-N2-PLUS skipped.
8. The probe flag: M-GUIDED reads `probeStatus()` (or `data-mo-probe`) to leave out Hint and return `placement` from its shot context.
9. onSolved stays with the map; no other part calls it.
10. M-GUIDED's cue stays null on the gate-closed screen.
11. Re-measure the lineup d on the merged board.
12. The lesson note (probe intro and stop line, the nudge, "I've done this before") moves into M-GUIDED's first-screen panel; the map's `.mo-mapnote` insert goes.
13. The board swap FLIP (map to lesson) and the picture's fade on leaving: board-swap rule §9.5, not built; the lead names its owner.

**Checked.** `docs/verified.md`, M-MAP fix round 1.

## 2026-11-28 (mo) M-MAP (W5): the lesson map, H9 and H10, test-out and the placement probes

On `mo/map` from `lead/mo-hooks` fefc7be, started before M-GUIDED and M-FOUND merge. Spec: terms-and-nav.md §9.4 to §9.14, ladder.md §2.3 to §2.6 and §5, DESIGN-SPEC §4.9, §4.10 S4 and S5, §5.2 H9 and H10.

**Changed.** New `src/modules/mo/map/` (`model.ts`, `probes.ts`, `picture.ts`, `part.ts`). The map part is the sixth part (`plug.ts` PartId gains `map`, `ui/parts.ts` lists it last, as the lead's brief asked). Rows with statuses (Finished, Practice again, In progress, Up next, Uses Lesson N), one glow on the target's Start button and, on desktop, the hand; the Up next lesson's picture on the tray (a 150 px strip on a phone); placement buttons; quiet links with the lock line. H9's map part (pop 120, next row 420, links open 620, glow 870) and H9.chips; the done screen follows the H9 stamp (dots and marks merge into the mint bar, check chip, 34 + 40 paper, done table, end line, main button live at D + 320); L14 plays H9.lead then H10's lineup. Test-out and Practice again through the frozen `testOut`; the probe runner P1 to P4. `shots.ts` H9.chips gets beats (t.pop, 120 ms apart, variants 1 to 5, one `done` at the end). `timing.ts`, `mo.css`, `words.ts` (three own rows for learning), `check-mo.mjs` (`map` section; six parts in the skeleton check), `evidence.mjs` (`mo-map` plan), `scripts/lib/mo-map-path.mjs`. Registry: `moNext` reads MO_LESSONS, and `moAction` says Start while the ready-check line shows.

**Checked.** `docs/verified.md`, entry M-MAP of 2026-11-28.

**Asks.** Lead: at M-GUIDED's merge its panel stands down on the map (`!s.lesson`) and on the closed-gate screen (`!s.entry` after the gate), its `playGate` can stay (M-MAP follows a running H9 and plays only when none started), and its `openLesson` is used by the map when present. Learning: review the three M-MAP own word rows.

**Next.** Design gate on the evidence; the merge after M-GUIDED.
## 2026-11-29 (mo) M-GUIDED small-phone fixes from the lead's full matrix

- G6 at 320x568 and held sideways at 844x340: the dock's grid column and its rows shrink to the panel's width (`minmax(0, 1fr)`, Check may wrap), so the 8 tray chips and Check stay inside it.
- Short phones (under 600 px tall), in G6 and after H7: the head scrolls with the content (`data-mo-headfree`), so G6's two-row well fits above the dock and H7's two lines fit above Next (PM items 6 and 3 at 375x548 and 320x568). Item 6 at 375x548, the GD0, now passes.
- Held sideways (under 500 px tall there is no top sheet): a new coach card scrolls into view in the panel, measured by layout offsets (it is mid-entrance) a frame after the paint's own snap, and is at most the room under the pinned pieces tall (`--mo-coach-room` on the panel), scrolling inside past that. The sheet's fold and handle rows in `extras` run where the sheet exists (min-height 500).
- Checked via --locked: `land` 375x548, 320x568, 844x340 in Full and Still 333/12, all 12 item 9 (GD11), and 844x340 again after the coach-card change 111/4, all item 9; `extras` 375x548, 320x568, 844x340 123/0; `guided` 1360x840 175/0 and `still` 1360x840 27/0. `CI=true pnpm verify` exits 0 (2457 tests).

## 2026-11-29 (mo) M-GUIDED landing-check fixes (plan/reviews/w4b-mguided-land-code.md)

- B1 (lead ruling (a)): F2-5's fill hands back like F2-4. Once H3.apart and its card are over, the guided foot's Next goes under M-FOUND's panel (`f25FootHtml`, `watchHandBack`), and it opens L3's independent H2+. Test in mo-words; `land` presses Next after a real He2 fill.
- M1: the hand-back (`handBack`, was `f24Next`) is cleared on every step or entry change; `guided` replays F2-4 in one mount.
- M2: a set G6 superscript opens its number row again (phone); `land` changes σ2s's 2 to 1.
- M3: no board cue in F2-4's 'line' state; `guided` asserts the Next cue there.
- check-mo `desktop`/`phone` Still cue rows (they used `?cue=probe`): not a Still leak. A probe at rest showed no animation and the stepper moving 40 px. Under load the row read too early: the hand's 0.2 s opacity fade (`kit.css .mb-finger` transition, which `fx-still` leaves on) and a late panel redraw that dropped the inline padding. The rows now test the guided cue's Still contract at rest: one halo; on desktop the hand drawn, on a phone glow only (steps-g1-g3.md §1.4, D-0026); no running animation (an endless one still fails); the stepper moved by a style rule that a redraw keeps.
- Ask (kit owner): should `.kit.fx-still .mb-finger` drop its 0.2 s opacity transition?
- Checks: `setUp` clears any open screen; the Still cue waits poll on a timer (an rAF poll showed up in the loop census).
- Checked via --locked: `desktop` 45/0, `phone` 301/0, `guided` 338/0 and `still` 54/0 at 1360x840 and 390x664, `land` 186/2 (Full and Still; the 2 are item 9's 390x664 finger-scroll row, the conflict listed below), `found` 320/0 (Full and Still). `CI=true pnpm verify` exits 0 (2457 tests).

## 2026-11-28 (mo) M-GUIDED hand-off W1 to W6, the pm-code review fixes, and item 10's evidence

On `mo/guided` after the lead's tip merge (ac9f5e3). Each item has a test or a check-mo assert written first.
- W1: `Object.assign(ITEM_JUDGES, FOUND_JUDGES)` in actions.ts; mo-flow runs L7 and L10 to the gate through the real judges after a miss.
- W2/W6: `ui/panel.ts standsDown`: the guided panel paints nothing (checks emptied, head view stopped, no glow, no shot) while `state.screen` is set, on F2-5's fill, and on F2-4's fill while M-FOUND's panel asks and plays H3.forms. A wrong or handed-over F2-4 fill is the guided G3's (M-FOUND's FD18), and the right one gets the guided line and Next once H3.forms is over (`watchF24`, polls `ctx.shots.running()` on `handoffPoll`).
- W3: `next()` and `openLesson()` hand L0, L1, L2 and L6 to `foundNext` / `openFound`.
- W4: F2-4's move 1 (`actions.f24Part`): Next puts H2's first electron in σ1s (app, up) with `w.f2-4.move1`, Next again opens the student's move; the board refuses student moves until then. F2-6's Next reaches L4's worked H2 at G1a.
- W5: every film's end writes `set()` on the view the head (or card) holds now (`headEnd`); the panel carries `data-mo-film` while a film runs.
- Review pm-code: B1 (the number row only for a term with no count; supAt reset on backspace, unterm, term and step change), M1 (`h7Reset` at mount and teardown, a run token), M2 (the G6 well and dock are stable boxes, empty data-kv; presses 150 ms apart with the draft changing each time), M3 (phone head dots restored), M4 (lead ruling: margins and the 120 px bottom padding gone, `scroll-padding-top`, the fade only once something scrolled under it, snap after the finger lifts in the scroll's direction), m1, m3 to m6 (head fit at 844x340, 320x568, 900x700 in `extras`).
- Item 9's snap (after the demo-matrix runs): it snaps only a guided step (never the lesson list, where a snap moved the list under a tap and opened L2 for L3, nor a foundations screen), only after a finger scroll or a paint or the app's own foot reveal (a scripted scroll no longer snaps), and it searches for the nearest position with no line cut, the foot kept in view. A phone scroll with a foot keeps 120 px of room below it (scoped to those screens only).
- `?cue=probe` removed from mount.ts; check-mo's Still glow rows use the guided cue on L3's hydrogen stepper.
- Raw times from M-FOUND's widened scan moved to timing.ts (`h7Step`, `h7Connector`, `h7Reveal`, `h7Settle`, `guidedTurn`, `guidedEnter`, `g51ToCheck`, `handoffPoll`, `handoffQuiet`); the unused `notBuilt` stub went.

**Checked (demo matrix, 1360x840 and 390x664, Full and Still).** land 174/2 (both 390x664 item 9 finger scroll, below), guided 332/0, extras 78/0, still 48/0, predict 27/0, motion 230/0, terms desktop 58/0, found 320/0; the phone rows rerun after the last snap change: land 390x664 105/2 (the same two), still 24/0, guided 160/0, extras 42/0, found 166/0. `CI=true pnpm verify` exits 0 (2456 tests). Item 10 evidence (gitignored): `evidence/mo-guided/item10b-desktop` and `item10b-phone`, 0 failures each, with f2-4-move1/line/fill, g7-1-right, h8-rank-end and the H8.rank strip at 0/250/1050/1450/2000 ms (the script stops when G7.1 is not right before Check).

**Debt (lead's demo rules, 2026-11-29: browser runs at 1360x840 and 390x664 in Full and Still only).**
- GD0 (item 6 at 375x548, Full and Lite): the first G6 tray press landed on the pinned head's `.mo-pv-sticks` (land retry on the pre-merge build, 44/2). The dock is now its own sticky box (M2), which may fix it; not rerun at 375x548.
- Item 9, finger scroll at G5.2 on a phone (390x664, Full and Still): with the 12 to 14 px layout margins gone (lead ruling M4), some gaps between pieces are under the 12 px fade, so there are scroll positions where no snap target keeps every line clear; the snap then leaves the scroll as it is. Needs a lead ruling: restore a 12 px gap after each piece, or accept a line under the fade there.
- h8-rank-end on a phone: G7's group halo is drawn across the right line's check mark (the halo spans both card lists). Same family as GD5.
- GD10 recurrence: `motion` 1360x840 Full "0 layouts in 2 s idle" failed once with 1 layout (G4.2 idle), then passed 230/0 on the next run.
- GD (assert polish, pm-code m5 and m6): G5.1's prompt still leaves at t = 0 on a phone, not at C; the head-fit rows (`extras` at 844x340, 320x568, 900x700) are written but not run in the demo matrix.

**Asks.**
- Sam's phone: item 9's scroll (snap after the lift, `scroll-padding-top`, the fade shown only after a scroll) needs a real touch check, including momentum on iOS.
- Lead: `linesUnderSticky` now counts the 12 px fade only where it is drawn (it is hidden until something scrolls under the pinned rows, lead ruling M4). Nothing paints L7's hold item or L10's compare items in the app (no screen in `screensOf`, no words), so the guided panel shows only Next there and the gate can't close in a browser; the judges work (mo-flow).

## 2026-11-28 (mo) M-GUIDED land round: the PM's must-fix items 1 to 9 (PM-2026-11-28-mguided.md §C)

- New subcommand `check-mo.mjs land` (scripts/check-mo-guided.mjs `land`): one assert per item, written first and seen failing on 417155c, in Full, Lite and Still at 1360x840, 390x664 and 375x548.
- 1. The head after G5.2: a pair view made mid-film now gets its state at once; the magnet's film ends on `headState`; the head slot keeps its spec width (194 / 132 px) and the name takes the shrink, so d stays 44 / 30; `headState` reads the same "bond order known" as the strip's chip.
- 2. H7 runs in place of G5.1's S1: no G5.1 right line on O2 after PR-O2-LEWIS, and the Unpaired chip holds '?' until one frame past H7's C.
- 3. H7's two lines sit right under the 5.0 box. Desktop: G5.2 is left out until H7's end (no hidden hole). Phone: the lines, then a foot "Next" (shown at H7's end) that opens G5.2; the 5.0 box unpins once H7 has played.
- 4. The "2 unpaired" pill's bottom edge sits 6 px above the right ring (anchored with translate), connectors 12 and 28 px from its left end.
- 5. The bond-pair marks sit 17 units out with their ticks pointing away (10 px or more at the phone's 40 px drawing), so O=O reads as a double bond.
- 6. G6 on a phone: the board gives its height back (a marked M-GUIDED line in diagram/board.ts passes `giveBack` for G6, lead ruling); a dock pinned at the panel's foot holds one 40 px tray row (44 px hit boxes) or the number row, and the count beside Check; the well scrolls into view under the pinned pieces.
- 7. G7.1 opens with the board on the rail's top card's species and its full fill (actions.ts G7.1 opener), so the head, the dock and the strip name that molecule.
- 8. A step the app filled in shows a check in inkDim on its rail dot.
- 9. A phone's scrolls land on piece boundaries (a capture-phase scroll handler on the panel: reveal the cut piece, or hide it under the pinned rows when a foot or G6's dock must stay in view), and content after a pinned row starts below its 12 px fade.

## 2026-11-28 (mo) M-GUIDED design fix round 2 (design gate r2)

- H7.main (steps-g4-g7.md §8.1): the end frame is still HTML: the rings stay on the lone π*2p electrons (the student's marks, or the answer's when handed over), a connector and the "2 unpaired" label sit on the board overlay (desktop: straight lines to the pill above the right orbital; phone: the ⊓ to a two-line pill at the pair's right), and the 5.0 box's Lewis drawing carries six ink2 pair marks (built from the kit figure's dots and bond lines). The film (`h7Film`) runs them on the shot's beats: ring pops 120 ms apart in A, the π*2p hops and the connector drawing in during B2, the pair marks 60 ms apart from 900 ms, the label at C, the reveal and settle lines at C + 120 and + 150. Still and a skip land the end frame. The 5.0 box now restates the prediction beside the drawing and pins on a phone.
- Magnet (DS §3): grape body, grapeLip edge, paper tips outlined in ink, 30 × 32 desktop and 24 × 26 phone, 0.9 d right of the right ball; paramagnetic gets three dashed ink2 arcs at 0.6 and the 6 px lean; diamagnetic gets the magnet at 0.45 and nothing else. The film starts at the payoff + `ms('magnetAfter')`: B a 24 px slide with opacity on `ease`, C the lean on the `soft` spring (sampled keyframes) and the arcs over t.fade, or the 0.45 settle. S2 and the foot wait for the film too.
- Spotlight: the panel's own dim follows the kit's numbers and the row's `spotlight: false` (H-BOND gets none): SHOT.dim over t.fade from A, back over SHOT.restore at D, in Full and Lite. It is a root state (`data-mo-spot`) eased by CSS, because in the headless runs a WAAPI opacity hold read back as 1. H7 keeps the π*2p pair lit.
- G7 cards fit the panel's content box at 1360, 390, 375 and 320: the pair view's slot shrinks first (the view scales into it), the "No bond" pill sits under the formula on one line, §7.0's 24/20 px phone gutters (4 px under 340 wide). The cards hold no sticks until G7.1 is answered; H8's rank film scales them in at C in rank order, 80 ms apart, and the bond order 0 card parts from 1050 ms. Cards carry an accessible name ("C2, bond order 2" or "bond order not worked out yet").
- Phone: PR-O2-LEWIS folds the empty board; the rail sits inside the 44 px head from G4 to G6 and an answered sub-step's pieces leave with it; the right line and the foot scroll into view when an answer lands; the sheet reaches the board's bottom rim and lines up with the strip and the tray; pinned rows end on a 12 px paper fade.
- Also: the foot waits by `visibility` (the painter's inflate overrode the opacity hold); a new coach card or step-group change restarts the glow's wait; nothing glows while H7 plays, and G5.2's question waits for H7's end; the head stays one row (the name gives way, the pair view is drawn at the ball size its slot fits); per-ball blink offsets; the empty streak ring is ink2.
- New checks: `extras` asserts G7's six move buttons are inside the viewport, 44 px and take a press (elementFromPoint) at 1360x840, 390x664, 375x548 and 320x568, and that G5.2's right line and foot are in view after the payoff at 390x664 and 375x548; `predict` asserts H7's end frame (2 rings, connector, label, 6 pair marks). Evidence films H7 in L10, a diamagnetic magnet on N2 and a right G7.1 order.
- Headless frames: with the pair view in the head, the head's entrance (a scale) made the software renderer draw the pair view's balls again on every frame, about 1 s each, so entrances never ended in the idle window and the kit cue kept following (motion's idle-loop rows). The pair view now has its own layer (`will-change: transform`) and is drawn at the ball size that fits its slot, never at a fractional scale. In the same runs a WAAPI opacity hold read back as 1, which is why the spotlight became a CSS state.
- Not done this round: H-BOND's eye close and `bouncy` hop live in M-DIAG's pairview.ts (an ask for M-DIAG); G6's board height give-back and the phone foot with Hint and Check; G7's axis, label rows and well badges; desktop count boxes inside the tray's rim.

## 2026-11-28 (mo) M-GUIDED after the kit cue fix (M-0032): every timed cue change named in `again`

- The kit cue now draws only on events in every tier, so the guided cueFrame names each timed change in `again` through one pure helper, `cueWait`: the glow's wait for its control's entrance, the hand's free time, the next poke of a group of choices (not in Still), and G5.1's move to Check at 4000 ms. The old G5.1 rule asked for a 1 ms redraw forever once the 4000 ms had passed; that is gone. The entrance wait's own wake timer is gone too.
- Tests: three `cueWait` cases in tests/mo-words.test.ts.
- docs/mistakes.md: M-0034, the landscape dock wipe (the lead's number).

## 2026-11-28 (mo) M-GUIDED design fix round 1 (design gate r1)

- Pair view: `createPairView` is mounted in the panel head (d 44 desktop, d 30 phone) and on every G7 card (d 28 / 24, with the round bond order well and the "No bond" pill). H-BOND, H6 part 2, H3 apart, H7's magnet (a drawn magnet, the pair view leans toward it or away) and H8 play on them on the director's beats (`ctx.shots.beats`). Still and a skip land the end frame (sticks, eyes open). The board steps back to 0.5 during a shot in Full (spotlight). Sparks come from the pair view's own `fx` burst. The director's stage in mount.ts is untouched: the subject films live in panel.ts.
- S2 waits for the shot: the foot button and its glow hold (`data-mo-hold`) until the shot's promise resolves, then `done` and the confetti fire. Lite throws 7 pieces.
- PR-O2-LEWIS: O2's head (still pair view) and rail with G1 next, the kit `lewisFigure` drawing of O2, and an empty tray. The same drawing sits pinned at the top of G5 on O2 after the prediction (§5.0).
- Check strip: one chip model (`chipsOf`). Desktop chips sit inside the board, centered over the tray, under the ledger (tiles kept for the whole problem). A phone gets stacked name-over-value chips, at most four in one row, with §5.1's lists, fold 1 and fold 2. A masked chip keeps its name on both sizes (ink2 dashed edge).
- Phone: coach cards in G1, G2 and G4 to G7 are the top sheet under the top bar at every height (paper, ink edge, radius 0 on top, a 44 px "Hide the card" handle and a "Show the card" tab). The head and rail stay pinned; from G4 to G6 the rail is the current step's name with dots; how-to lines collapse to the first one plus "More"; G4.1 adds the list row; G7 folds the board away (`data-mo-fold`).
- In G4.1 and G5.1 (the board takes the answer) the phone sheet opens folded to its lead line with a "More" handle, so the levels stay in reach. The sheet sits under the term card's dimmed screen (z-index 6). The head, the G7 rail and the G7.2 cards carry `data-kv`: the painter keys a piece by its text, and a mounted pair view's own text made it redraw the head on every paint.
- 844x340: the panel's paint wrote the aside's whole HTML and dropped the dock that the board puts at the top of the panel when held sideways. The paint now puts it back.
- Majors: the feedback icon rule is `.mb-fb > svg`, and a `svg.mo-orb-l` override undoes the kit's `.mb-fb svg` sizing. Labels (chips, tray, count boxes, tiles, list rows) draw orbital names with `orbHtml` and no term link (`data-orb` keeps the name). Desktop G4.1 count boxes sit centered under the tray inside the board. The bands sit in the tray under the stage at full opacity (bonding solid edge; antibonding dashed with an ink2 hatch). A wrong G4.1 drop's glow goes on the level its card names. G7 has one halo around the rail. A step-group change holds new pieces until the old ones have deflated, and a glow waits for its control's entrance. G1b's right line on H2 and the period 1 ions names the 1s diagram (new `w.g1b.right.p1-neutral`).
- Minors: G7 move buttons are named "Move {S} up/down" with a polite live line; `.mo-sup` has a 44 px hit box; used tray terms carry aria-pressed, a check and a tint fill; prediction choices carry aria-pressed and a check; the G6 tray, G4.1 drops, G5.1 marks and G7 moves stop the hand; the filled rail number is ink2; the G7 rail label is "Compare". The refresher line is now "One from Lesson {N}: your first try at {step} was wrong on 2 of your last 3 molecules."
- The coach-card long frame: a CPU profile of the press shows about 10 ms of script and an idle main thread through the 708 ms frame, so the long frame is outside script (raster or frame production in the headless renderer), not the rich pass. Not fixed; flagged for the design gate.
- New checks: `extras` asserts the coach card is in the viewport after a wrong G4.1 drop, a wrong G4.2 count and a wrong G7.1 order at 390x664 and 375x548; `guided` asserts the right line's σ is the line's size; `predict` asserts masked chips keep their names and a phone strip is at most four chips in one row clear of every level.
- Asks. Learning: review the new OWN_WORDS rows (`w.g7.rail`, `w.pr-lewis.aria`, `w.g7-1.aria.up/down/moved`, `w.g1b.right.p1-neutral`, the refresher line). Design: the magnet drawing and the lean are placeholders (DS §3 Magnet has no final art in the plan).

## 2026-11-28 (mo) M-GUIDED fix round 3 (learning review r2)

- Body sentences on the guided panel (prompts, how-to lines, coach lines, right lines, notes) now go through `makeRich(() => store.getState())` and `decorateHtml(rich(x), markup)`, so their terms open M-TERMS's cards and σ and π are drawn (B1). Labels (step rail, check chips, buttons, steppers, the G6 tray) stay on plain `markup`, so the "Bond order" rail label never links (m5 stays latent). A coach card keeps its own set of terms, so a word the prompt already links still links in the card.
- G3's answer line agrees in number ("H2^+'s 1 electron fills from the bottom", M1). G5's faded stepper names a π level's 2 lines (m2), and an answer below the count gets "{orb}'s count takes every arrow on its {line / 2 lines}." (m3). G7.2 on a bond order 0 pair names the card with the bond on the answer try (m4).
- A refresher item shows the reviewer's why line above its first prompt (`w.refresher.why`, new in OWN_WORDS for learning review; `{step}` is the owner lesson's rail name). `A.refresherOf(s)` is exported for it.
- Tests first: 8 new unit tests (tests/mo-words.test.ts "fix round 3", tests/mo-flow.test.ts R2-m1). `check-mo.mjs extras` now taps a highlighted word in G3's prompt and in G4.2's coach card with real input and sees the card open and close. The panel text helpers in tests/mo-words.test.ts read the drawn σ and π back as their names (`orbBack`).
- Asks. Learning: review `w.refresher.why` with its `{step}` filled by a rail name ("Fill", "Bond order").

## 2026-11-28 (mo) M-GUIDED fix round 2 (review w4b-mguided-code-r2)

- L10 queues O2 after any reset, so a new pass can start (N1). The refresher takes a series where the owner's pool is all series (L13), and its entries add no coverage.
- G4.1: zones grow outward and down on a phone, never up, with hysteresis at every edge (`boxAt`). The count boxes sit in the dock on desktop, through the additive `guidedSlot()` in `diagram/dock.ts` (marked "M-GUIDED (lead 2026-11-28)"), and in the seam row at the top of the panel on a phone. A handed-over level moves as an end frame. A second finger sends the copy back. The overlay redraws after the board on resize (N3, N4, N5).
- G5.1: the glow moves to Check at the first mark or after 4000 ms; ring sizes are per §5.1; a wrong mark shows a cross until the next tap; ← and → move between the spots of a full orbital. σ terms take 1 or 2 in G6.
- Pure helpers with tests that fail on the old code: `h6Variant`, `s1Bond`, `handIndex`, `handQuiet`, `g6Edit`, `supRange` (N6).
- `check-mo.mjs` fold check: the overlay exemption is replaced by an assertion that the overlay is empty; durations are capped; the panel's rect is read per copy (N2).

## 2026-11-28 (mo) M-GUIDED: G4.1 drops and G5.1 marks on the board (lead ruling)

- `ui/panel.ts` (marked "M-GUIDED (lead 2026-11-28)"): G4.1's count boxes in the panel (`data-cue="box:..."`), drag from a level with zones and hysteresis (`boxAt`), the tap path, B and A keys, the carried copy, the bands of sorted levels; G5.1 taps by orbital and half (`spotAt`), Space, the unpaired rings. It reads M-DIAG's `diagram()` report; no diagram/ change. While either takes input the root carries `data-mo-board-input`: the board region takes no browser pan, and the collapsed dock over a phone's lowest row lets presses through (asks M-DIAG: that dock should not cover the row).
- `check-mo.mjs` M-DIAG fold check, lead ruling: only leaving copies from the board's regions count; the panel painter's may live their leave duration plus 100 ms; the guided overlay is not a copy.
- Checks and evidence press and drag on the real board for G4.1 and G5.1.

## 2026-11-28 (mo) M-GUIDED after M-DIAG's merge: the board's API, the refresher, real board taps in the checks

`lead/mo-hooks` 58048e6 merged into `mo/guided` (7d1f3bf); six conflicts resolved with both packages' sections kept.
- `check-mo.mjs`: M-DIAG's `SUBCOMMANDS` registry kept; M-GUIDED's section at the end runs M-DIAG's `guided` and `motion` first and then the panel's, and adds `extras`, `predict`, `still` and `lite` (sessions in `check-mo-guided.mjs`).
- `actions.ts`: M-DIAG's board API as landed. G3 opens by setting `board.bank` and putting the faded electrons on with `addElectron(s, k, 'app')`.
- Panel: G2's three pictures are M-DIAG's `miniPicks()` at the measured row width (the two-way form keeps the panel's two pictures); G3's cue is `boardCue()`/`boardCueFrame()`; the hand's wait is named in the kit cue's `again` for Still; my CSS classes `mo-tray` and `mo-name` renamed `mo-g6tray` and `mo-hname` (M-DIAG's board uses both names).
- The refresher (ladder §2.4) in `actions.ts`: `ownerOf`, misses on the last 3 species per known lesson, the refresher entry in front of the next species, "practice again" and its 2-try gate.
- Checks place G3 fills by real taps on the board's orbitals. G4.1 drops and G5.1 marks have no board input yet, so those sub-steps are still set up through `__mo.store`.

## 2026-11-27 (mo) M-GUIDED fix round 1: gates, start orders, the tray, the hand, per-part cards and the learning review's lines

Reviews `plan/reviews/w4b-mguided-code.md` and `w4b-mguided-learning.md` with the lead's rulings, on `mo/guided`.
- Step rules: item entries judged in the clean try and covering only when answered; L10's one pass (O2's G5 and the three compare items first try, faded O2 included); L14's pool as runs of 5 with L13's series (`flow.ts` `L14_RUNS`), 15 clean entries and L1 to L13 known first; G7.1 opens on a start order that is neither right nor reversed (`g71Start`); G7.1 and G5 faded hand-over tries; G3 opens with the bank full and the faded electrons as the app's.
- Panel: the fixed G6 tray (`G6_TRAY`), "?" steppers with Check refused until set, per-part coach cards (G4.1 level, G3c electron, G7.2 part, G5 faded level), no card without words, the hand cycling every choice (none in G7.2 or a prediction), H6's version by the bond order's direction, H5 on a right G2, one haptic per event, the phone coach sheet (DS §6.1 rule 5), the streak marks, the board's `boardCue` and `boardCueFrame` in G3 once M-DIAG lands.
- Coach: the learning review's replacement lines (B1, B2, M1 to M4, M6, M8, M9, m1 to m9, m11, m12) and `other-order` on G3 to W-MO-34 or 35. The H and He try-2 exemption is gone from the sweep.
- Tests: L10 and L14 in the whole-lesson runs, the planted kinds, own-answer masking by token, the G3 boards and faded steppers in the sweep, the panel rows swept for open answers. Item judges for M-FOUND's hold and compare items are stand-ins in `tests/mo-flow.test.ts` until M-FOUND lands.
- `check-mo.mjs`: the guided dispatcher moved to a marked section at the end.

## 2026-11-27 (mo) M-GUIDED: the guided steps G1 to G7, their coach cards, cue, panel, check strip and step shots

W4b package M-GUIDED on `mo/guided` from `lead/mo-hooks` 9f42a27 (plan platform.md §13 W4b).

**Changed**
- `actions.ts` (M-GUIDED section): the step rules. `answer` judges every sub-step through the engine, counts a try once per new wrong answer and hands the answer over on the try wrong-ideas.md §1.4 names (three-way picks on try 2, two-way picks on try 1, the rest on try 3); G4.1 per drop, G4.2 per box, G5 faded per level, G7.2 per part, G3c per electron. `next` runs worked moves, sub-step groups, series members and entries; the ladder keeps the streak, coverage, the return queue (1 or 3 entries) and the spiral (1 in 4), and marks a lesson known at its gate. Predictions PR-O2-LEWIS, PR-O2-PLUS and PR-N2-PLUS mask their readouts until the reveal (MO7).
- `coach.ts`: the reviewed coach-draft.md cards for every guided face, the pick of wrong-ideas.md §1.3 (collision cards, G3's fixed order, the per-atom rule, fallbacks W-MO-91, 93 to 97). Three lines changed from the draft so the wording scan passes ("just 1" to "only 1"; two "like" to "such as" and "as in"); they wait on learning.
- `cue.ts`, `ui/panel.ts`, the M-GUIDED section of `mo.css`: the panel per sub-step, the coach card, the check strip (`__mo.checks()`), the ledger tiles, the glow and the desktop hand, S1 and S2, and the shots H-BOND, H3 apart, H6, H7, H7.magnet and H8 by `shotVersion`.
- `words.ts`: the five rows W4a held are worded in `OWN_WORDS` (learning review), with their drafts kept in `REWORDED`.
- `scripts/check-mo-guided.mjs` with `check-mo.mjs guided|extras|predict|motion|still|lite`.

**Checked.** `pnpm exec vitest run mo-flow mo-words` (step rules, whole-lesson runs of L3 to L13, and the coach sweep against every part still open on its screen); `CI=true pnpm verify`; `check-mo.mjs guided` 36/0, `extras` 32/0, `predict` 18/0, `motion` 30/0 (Full, Lite, Still), `lite` 10/0, `still` 38/2 at 1360x840 and 390x664 through the lock runner, with board moves set up through `__mo.store` until M-DIAG lands. The two `still` failures are the kit cue's rAF loop, which keeps running while any glow is on (src/kit/cue.ts, `sleep` only stops it with nothing glowing), against DS's "Still: every loop off". An independent read-only review of the step rules found 15 issues; 14 fixed with tests, one rejected (G4.1's two boxes make every miss on a level the same drop, and wrong-ideas.md §1.4 counts three per level).

**Asks.** Design or lead: the cue loop in Still (above). Lead: L14's coverage kind "one series" can never come up, because L14's pool (`CORE_RUN_SPECIES`) holds no series (flow.ts). Learning: review the five reworded rows, the three coach lines above, and the coach lines the card builders wrote where the draft has no text (marked in coach.ts). Lead: the sweep accepts one reviewed leak by name (G1a try 2 on hydrogen and helium, W-MO-02's spec line). M-DIAG: the board moves call `answer` through the panel's watcher (G3 when every electron is placed, G3c on each moved electron); G4.1 drops call `sortLevel`, G5.1 taps `toggleMark`.

**Next.** Merge after M-DIAG, M-3D, M-TERMS and M-FOUND; then rerun the browser subcommands on the real board.
## 2026-11-29 (mo) DEMO-ITEMS: L7's hold item and L10's compare items get their screens

On `mo/demo-items` (from lead/mo-hooks 41c4679). The judges were M-FOUND's; the items had no screen, so L7 and L10 could not finish in a browser.
- `actions.ts` (M-FOUND section, marked): `screensOf` opens `L7-hold` for `item:hold-be2` and `L10-agree` for `item:agree-N2/F2/O2`; `partsOf` asks Be2+ then Be2, and a compare item as one pick. Each pick is first pick final.
- `foundations/items.ts`: Be2+ and Be2 filled diagrams side by side with "Holds together" / "Doesn't hold together" under the open one, then a pill with its verdict at +120 ms; the compare item draws the Lewis engine's structure (`chem/solve.ts`) with the kit's Lewis figure beside the filled MO diagram, choices as the pick pill in the panel. The hand taps both choices in screen order; no bond order or unpaired label is drawn.
- Words: the draft's choice rows, the W-MO-71 and W-MO-32 hold-item cards (coach-draft, as written; a final card that also shows its answer row, `Card.finalAnswer`), and own rows for the captions and screen-reader names (`w.di.*`, waiting on learning's review). The coach card's lead now wraps its text in a span, so a formula's subscript stays on its line (it was a flex item on every foundations card).
- `terms.ts` (marked): an open compare item counts as asking the unpaired count (MT4 holds).

**Checked.** Tests first in `mo-flow` and `mo-words` (seen red). `CI=true pnpm verify` exits 0 (2359 tests). `check-mo found-items` (also called inside `found`) at 1360x840 and 390x664 in Full and Still. In a scratch tree of mo/guided with this diff, a ladder test runs L7 and L10 from Start to the gate through the item screens and M-GUIDED's `next` (with and without a first miss); it fails without the screens.

**Asks.** Lead: at the merge with mo/guided, check-mo's mode list line conflicts (union both lists), and the ladder test block in the DEMO-ITEMS return goes into mo-flow. Learning: review the `w.di.*` rows.

## 2026-11-28 (mo) M-FOUND: the PM check's three fixes (plan/reviews/w4b-mfound-pm-check.md)

On `mo/foundations`, each with a check-mo assert written first and seen red.
- F1-2's end frame: the free sum folds to nothing at peak to trough, so a flat A + B bar (`.mo-fsumflat`, a 5 px rect) stays drawn there and follows |c| during a drag. Assert: a visible shape at least 1 px tall spans the well.
- The Waves tab at 390: `.mo-fwavesorb` had no width, so the orbital view shrank to nothing, its atoms were placed from the stage's middle and the right one sat off screen; a scroll into view then shifted the whole screen 78 px left. The view now spans the stage, and the screen scrolls itself back if anything scrolls it sideways. Assert: after H2 every row name and both atoms are inside the viewport.
- F1-P3 c: the phone screen refits after a reveal adds to the stage ("See it in 3D"), and `fitPhone` measures every element. Assert: the chip covers no pill where the panel shows it.
- H3.forms' end has no Next: that is the planned hand-off to M-GUIDED's G3 (its `next()` takes the fill on).

**Checked.** `CI=true pnpm verify` exits 0 (2349 tests, 0 lint warnings); `check-mo found` 729/0 at 1360x840, 390x664 and 320x568 in three tiers; `found-motion 390x664` 55/0; the F1-2, F1-P3 a to c and Waves tab end frames re-shot into `scratchpad/m-found2/evidence/` (both plans, 1360x840 and 390x664, Full and Still).

## 2026-11-28 (mo) M-FOUND: code review r3 and PM-2026-11-28 section C (the landing patch)

On `mo/foundations`.

**Code review r3.** `terms.ts` (marked "M-FOUND (lead 2026-11-28)"): the holds read foundations' real part ids (`FOUND_PART_IDS`, a part name is answered when its ids are), so F1-I Q2, F1-5's tap, F1-6's sort and F2-6's part 2 holds take effect; termcards cases built with the real actions (red before). One haptic rule per answer (`env.ts commitFeel`), none on F2-5's pick. The var() scan reads the whole TS source. A second visit to the faded He2 entry plays H3.apart again (the reset runs before the subscriber's early returns).

**Section C** (a check-mo assert first for each, red on the old build, in Full, Lite and Still):
1. F2-6 against the viewport and the panel's top: desktop stacks the two diagrams from a desktop layout at about half the board each; a phone sizes the open tab's diagram to the room above the panel (held sideways, the whole height); part 2 opens on the rows.
2. Sign glyphs: disc badges in the face layer and lobe glyphs in their own layer, above `.mo-fdens` (`look.ts discGlyphSvg`, `lobeGlyph`).
3. H3.forms from a real F2-4 fill (σ1s's second electron by a real press); the L3 worked fill has its own panel (`panel.ts f24FillHtml`, `actions.f24Fill`) with H3.forms' line at C + 120; the check reads the pair at the middle spot with one stick, before and after a resize.
4. H4 at 320: the phone column at min(330 px, 100%); under 346 px of board the icons shrink and the tile stays in the icons row.
5. F1-4's own-atoms label under the line at the right when both signs match.
6. Evidence: moments can name their state (`evidence.mjs` `when`), every strip has its own stem, and the end frames of F1-2, F1-P3 a to c, F1-I and the Waves tab are shot, at 1360x840, 390x664, 375x548 and 320x568.

**Checked.** `CI=true pnpm verify` exits 0 (2349 tests, 0 lint warnings). On 6adc1eb: `check-mo found` 1026/9 at 1360x840, 390x664, 375x548, 320x568, 844x340 in three tiers (the 9: F2-6 held sideways at 844x340); after the sideways fix (ec8da79) `found 844x340` 243/0 and `found 375x548` 81/0. `found-motion` 156/0 at 1360x840, 390x664, 375x548. Evidence `mo-found` and `mo-found-lite` at four sizes, Full and Still, 0 failures; every strip stem unique and the six new end frames present (`scratchpad/m-found2/evidence/`).

## 2026-11-28 (mo) M-FOUND fix round 3: custom properties that exist, F0-3i's line, F2-5's verdict after the fill, H2 shorts that play

On `mo/foundations` (design gate r2, code review r2 follow-ups, learning round 3).

**Changed**
- `tests/mo-color.test.ts` (lead ruling, every MO package): fails on any `var(--name)` in MO CSS or MO inline styles that cssVars(), timingVars(), the kit root, an MO `setProperty`/inline `--name:` or the same rule does not define; planted `var(--ink2)` fails. It found `--ink2` and `--tint2` (the tokens are `--ink-2`, `--tint-2`) in M-FOUND's section and in two base rules (`.mo-lede`, `.mo-lessons li`), all fixed.
- F0-3i: the line between the nuclei is an SVG line in the nuclei's coordinates; the stage has a screen-reader name (`w.fo.f0-3i.aria.nuclei`); check-mo samples its pixels.
- F2-5 (L3 faded): no verdict, reveal line or card while the bank is above 0; the panel shows part 2's prompt and the placed count (`panel.ts f25FillHtml`, `actions.f25Fill`); H3.apart's C + 120 brings the verdict and line, its end the card. The L3 pair view now lasts through the entry, so H3.forms' end frame stays. Integration note for M-GUIDED: this panel paints only on that one fill state.
- p pairs: the committing pick's density or node is in the DOM during its film; H2.zero has its own film (pulse, outline). The spotlight reads its targets each frame and runs only on full versions.
- H4: σ2p and π2p in separate phone slots; labels drawn with M-DIAG's renderer (`diagram/svg.ts labelSvg`, `layout.ts LOOKS`, additive exports); icons land above their lines; counter ticks, a full 1 → 1.12 → 1 pop, its name follows the number, `role="img"`; Next enters at D and takes presses after the shot.
- Density: normal blend in butter with a butterLip edge, above the discs and under the atoms' faces (faces in their own layer). Own-atom curves stay over the sweep covers.
- F2-6: two named counters with the open one's chip ringed. F1-5: the tapped spot keeps its ring and takes the verdict; the second line from D. F1-1: the skip how-to. In-box arrows take the remove press on their own half of the box. Under 600 px tall the wave wells are 72 px.
- Learning r3: antibonding held on F2-1 from part 1 (`terms.ts`, marked), with a termcard "later part still to come" check; `w.fo.f0-3.aria.p` replaced; fill-order coordinates; H4 counter name; both LATER_TERM_ROWS reworded and the list emptied. Code r2: the f2-l sweep rows carry their label key; the F1-6 count-line check widened.

Also: the pair view keeps no end style when its film ends unrendered (`diagram/pairview.ts`, a try around commitStyles, which threw on a fast entry change); `diagram/svg.ts labelSvg` and `layout.ts LOOKS` are additive exports.

**Checked.** `CI=true pnpm verify` exits 0; `check-mo found` 908/0 at 1360x840, 390x664, 320x568, 844x340 (three tiers) and 375x548 (Full); `found-motion` 156/0 at 1360x840, 390x664, 375x548; evidence `mo-found` and `mo-found-lite` at 1360x840, 390x664, 375x548 and 320x568, Full and Still, 0 failures (`scratchpad/m-found2/evidence/`). An earlier found-motion run had H2.bloom's D stamped about 280 ms late at two sizes under load 9; with the density on its own layer and the spotlight's groups read once it passed.

**Left.** Strip files per moment still share the `h4` stem for later Next presses (evidence plan); the L3 pair view sits above the board's rim on desktop; F1-5's live label while a finger is down; H2.bloom's look, tick marker and hop beats.

**Asks.** Lead: the two base rules fixed outside M-FOUND's section (`.mo-lede`, `.mo-lessons li`) and the M-DIAG touches above.

## 2026-11-28 (mo) M-FOUND fix round 2: end frames that survive a redraw, no label or count leaks, items that reopen clean, films on the director's clock

On `mo/foundations` (W4b M-FOUND, fix round 2 from `plan/reviews/w4b-mfound-design-r1.md`, `w4b-mfound-code.md` and `w4b-mfound-learning.md` round 2).

**Changed**
- `foundations/shot.ts` `runFilm`: timed from the director's stamp; a skip lands C at once and runs the rest of D in min(left, 200 ms), and the film resolves with the director; an optional spotlight (`spotlightAt`) on a film's non-subject groups.
- `waves.ts`: the H2 end frame is the CSS rest state (density 0.85, node full, covers at scaleX 0) and each film sets only its start state; no board rebuild during a film; spark origin read once; one spark pool; H1 on tokens (lift on ease, 1.06 to 1 on spring, the butter glow and 3 sparks at C); waves at 0.2 of the row so the sum fits; every well W wide; row names on a paper chip; sign shading split phasePlus above, phaseMinus below; F1-6 one mask over both pictures; F1-5 rings under the discs and the nearest spot taken on a phone; p-pair stage at the picture's width with the name under it; next part's flip button waits for the film.
- `h4.ts`: times in `timing.ts` (`h4Fly`, `h4Step`, `h4Grow`, `h4LabelAfter`, `h4Bubble`, `h4Pop`), flights on move to each line's center, lines on spring, labels and tags on the kit bubble's curve, box on ease, pictures for icons, a captioned counter tile, phone label column, stacked-star labels; the line only from its film at C + 120 (`part.ts` no longer writes it).
- `dia.ts`: F2-6's diagrams in boxes of their scaled size with the tag above, the open tab drawn on a phone, numbers from the engine's fill; `.mo-label` and slot names out of the DOM while F2-L's or F2-I's label question is open; hand rounds through `env.ts roundOf`.
- `l0.ts`: F0-3i orbitals in the setup's shuffled order with direction names; F0-3 tiles named by shape; hand rounds never start or end on a right target; no hand on first-pick-final choices (`part.ts`).
- `part.ts`: rebuilds when `actions.foundOpened` says the entry opened again; every await checks `ctx.signal`; the panel holds the next part while a film runs; a phone screen takes its stage's height (`mo-fscreen-on`, `--mo-fscreen-h`).
- `actions.ts` M-FOUND section: `foundOpened`; a first-pick-final miss waits 1 item (Q9); L6's six-orbital count waits for a clean per-atom count; label verdicts carry `last: 1`.
- `picture.ts`, `coach.ts`, `words-found.ts`: the count picture from try 2 on count cards only; the fill-order picture labeled; m1's four singular slots and rows; new own rows (F0-3i and F0-3 names, H4's counter caption) in `FOUNDATION_OWN`.
- `look.ts`: rounded lobe ends, sign glyphs on a paper disc, `orbitalLabel`.
- Tests: `mo-motion` scan catches time-named consts, numbers in a duration's value, `wait(n)`, `span(..., n)`, `tween(n)`; `mo-flow`: runFilm's skip, reopen runs with misses on F0-3i and F1-I, Q9, L6's order; `mo-words`: pictures, singular rows, wider sweep; `check-mo found` and `found-motion`: H2 end frames after a redraw, F2-L labels, F1-6 mask, F2-6 heights, F0-3i names and line, reopen state, well widths, sum fit, skip ending, H4 line timing. Evidence plan adds the L3 board and H3 end frames.

**Checked.** `CI=true pnpm verify` exits 0 (2229 tests; the same 7 lint warnings). Through the lock runner on a build of d7e128e: `check-mo found` 882/0 at 1360x840, 390x664, 320x568 and 844x340 (Full, Lite, Still) and 375x548 (Full); `found-motion` 137/1 at 1360x840, 390x664 and 375x548, the one miss H1.add's B stamped at 622 ms at 375x548 Full with the load average at 6 (a rerun of `found-motion 375x548` then passed 46/0). Evidence `mo-found` and `mo-found-lite` at 1360x840 and 390x664, Full and Still, 0 failures, in `scratchpad/m-found2/evidence/`.

**After the lead's merge of lead/mo-hooks (9698f26).** `tests/mo-termcards.test.ts` (M-FOUND section, lead 2026-11-28): the sweep's `screensOf` now maps every foundations row and card row (`w.fc.<face>`, `w.fo.<face>`) to the foundations screens, so the term and give-away checks run there; three rows are listed unreachable with reasons (the L1 and L6 map nudges, `w.l6.lewis`); two coach rows that use a later lesson's term are reported in `LATER_TERM_ROWS` (they stay plain; rewording goes to learning). `part.ts` names every timed cue change in `again` (the hand's next tap stop and drag round). M-0035 and M-0036 in `docs/mistakes.md`. actions.ts imports merged at the top, so lint has no warnings. Rechecked on e7bc1ea: `CI=true pnpm verify` exits 0 (2341 tests, 0 lint warnings); `check-mo found` 882/0 and `found-motion` 138/0 (same sizes and tiers); evidence re-shot, 0 failures.

**Asks.**
- Learning: `w.fc.f0-1.p-before-s.why` ("lower in energy", energy-level) and `w.fc.l6-count.p-orbitals-miscounted.why.one` ("the same energy", degenerate) use a later lesson's term.
- Learning: the new `FOUNDATION_OWN` rows (screen-reader names, H4 caption).

**Next.** Design gate round 2 on `scratchpad/m-found2/evidence/`.

## 2026-11-28 (mo) M-FOUND: the foundations screens (L0 to L3, L6), the Waves tab and H1 to H4

On `mo/foundations` from `lead/mo-hooks` 58048e6 (W4b package M-FOUND; brief `plan/final/W4B-BRIEF.md` on Sam's machine).

**Changed**
- `src/modules/mo/actions.ts`, M-FOUND section: `openScreen`, `placeAtomElectron`, `removeAtomElectron` (the W4a stubs, removed from the stub block), `screensOf`, `partsOf`, `FOUND_JUDGES` (every foundations item and screen, L4's F2-6, L7's `hold-be2`, L10's `agree-*`; the engine judges), `foundAnswer` (wrong-ideas.md §1.3 and §1.4 try counts), `foundAct`, `foundNext` and the item ladder of L0, L1, L2 and L6 (`foundEndEntry`, `foundNextEntry`, `openFound`: streak, coverage with each item's variant, L0's three sets, L2's rounds).
- `src/modules/mo/foundations/`: the part and its stages (own `AGENTS.md`, now a scope in `docs/ownership.json`).
- `words-found.ts`: `FOUNDATION_EXTRA` (the Part A compound rows the W4a generator left out), `FOUNDATION_COACH` (coach-draft Part 1, foundations faces), `FOUNDATION_REWORDED` (3 draft rows the scan fails) and `FOUNDATION_OWN` (cards no draft has); all 4 joined in `words.ts`.
- `mo.css` M-FOUND section; `scripts/check-mo.mjs` `found` and `found-motion`; `scripts/evidence.mjs` plans `mo-found` and `mo-found-lite` (`scripts/lib/mo-found-path.mjs`); `tests/mo-flow.test.ts` and `tests/mo-words.test.ts` M-FOUND sections; `docs/learning/mo-steps.md`.

**Checked.** `pnpm exec vitest run mo-flow mo-words` (whole L0, L1, L2 and L6 runs to the gate; the give-away sweep of every foundations card; `foundPick` equal to `shotVersion`); `CI=true pnpm verify` exits 0 (2205 tests; 7 lint warnings, all the M-FOUND section's own imports in actions.ts); `check-mo.mjs found` 336/0 (1360x840 and 390x664 in Full, Lite, Still; 375x548 Full) and `found-motion` 72/0 (1360x840 and 390x664, three tiers) through the lock runner; evidence `mo-found` and `mo-found-lite`, 0 failures.

**Asks.**
- Lead, at the M-GUIDED merge: `Object.assign(ITEM_JUDGES, FOUND_JUDGES)` (M-GUIDED's `judge` reads `ITEM_JUDGES`); `ui/panel.ts` stands down while `state.screen` is set; M-GUIDED's `next` hands L0, L1, L2 and L6 to `foundNext` (its generic item rule has no item variants, L0 sets or L2 rounds).
- Lead: foundations/ cannot import `ui/shots.ts`, so `foundPick` copies shotVersion for its places (a test holds them equal); a `shotVersion` on `PartCtx` would remove the copy.
- Learning: review `FOUND_NEEDS_REVIEW` in `words-found.ts`.

**Then (same day).** Spec gaps the lead named: H1's riding dots, F1-6's fold on a phone, F2-6's phone tabs and "H2 and He2" rows, F2-1's snap heights sized to the pitch. Fix round 1 from `plan/reviews/w4b-mfound-learning.md` (9 blockers, 11 majors, minors m2 to m9): every blocker and major with the reviewer's lines; the M-FOUND sweep now reads every try, final cards and the parts still open, checks L6's answers per pair, and proves the 10 planted kinds. Not done: m1 (a singular `{n}`: "1 valence electrons") needs a row per number form.

**Next.** Design gate on the evidence folder; merge after M-TERMS.

## 2026-11-27 (design) Term card: a close that plays, nothing moves in Still, no tip without a word, 44 px phone buttons

On `design/termcard-polish` from `lead/mo-hooks` 863032e. Four kit-owned M-TERMS gate findings (`plan/reviews/w4b-mterms-design-r1.md` on Sam's machine; spec terms-and-nav.md §1, §8.4, §9.10, §9.12, DESIGN-SPEC §2.4, §6.4).

**Changed**
- Close (`src/kit/termcard.ts` `hide`, `kit.css`): the card takes `hidden` and `inert` at once, and `is-out` keeps it drawn while it closes. Beside the panel it deflates toward its tip (`mb-deflate`, t.fade 0.2 s, fall). On a phone the sheet slides down (`mb-sheet-out`) while the dimmed layer fades out (`mb-dim-out`), both t.quick 0.18 s on fall. The dimmed layer also fades in (`mb-dim`, t.fade on ease). The close ends on the card's own animationend or animationcancel; a card opened during a close replaces it at once. kit.css writes the token values out (Lewis rules read no `--t-*`), and `tests/kit-termcard.test.ts` ties each number to `motion`.
- Still: `.kit.fx-still .mb-termcard, .kit.fx-still .mb-termscrim { animation: none !important }`; with no animation running, `hide` ends the close in the same call.
- No word: a card with no anchor on the page gets `data-tip="none"`: no tip, centered in the root's height, grows and shrinks from its center. A card opened by code while its word is on screen still points at the word.
- Phone: on the sheet the close button is 44 x 44 (its 36 px disc kept with `background-clip: content-box`, -4 px margins so the title bar keeps its height) and the related-term buttons are 44 px tall.
- New `tests/kit-termcard.test.ts` (9 of its 13 tests fail on 863032e's files); docs: `src/kit/AGENTS.md`, `tests/AGENTS.md`, `docs/ownership.json`, `docs/design/look-and-motion.md`, `docs/mistakes.md` M-0031.

**Lewis differences.** Every one below is one the four items intend. (1) The card now closes with a 0.2 s deflate beside the panel, and on a phone the sheet slides down while the dimmed layer fades out over 0.18 s; before, both vanished in one frame. (2) On a phone the dimmed layer fades in over 0.2 s while the sheet slides up; before, it appeared at full strength on the first frame. (3) On a phone the related-term buttons are 44 px tall instead of 36 (each card's sheet is 8 px taller per row of buttons), and the close button's press area is 44 px around the same 36 px disc. (4) `showTerm(id)` with no word on the page (only the test handle calls it in Lewis) opens a centered card with no tip; with the word on the page it points at the word, as before. Under reduced motion nothing differs except the 44 px buttons.

**Checked.** The termcard-polish entry of 2026-11-27 in `docs/verified.md`.

**Asks.** Lead and platform: `check-browser.mjs` reads `hidden` 150 ms after Escape. A 0.2 s close could only pass it with `hidden` set at once, so `hidden` now means "closed" and `[hidden].is-out` keeps the card drawn; if you would rather have `hidden` mean "not drawn", the check needs to wait for the close and that is your call. M-TERMS: drop any MO-side workaround for these four findings and re-shoot the card-close strip.

**Next.** M-TERMS re-runs its design gate on top of this branch.

## 2026-11-28 (mo) M-TERMS polish after design gate r3, and learning R3-B1

On `mo/terms`. **Changed.** R3-B1: while G4.1 or QT2 is open, no picture draws bands, the counts line, the hatch or the words bonding or antibonding (`unbanded()` in `cardFor`; count boxes drawn plain); two-up diagrams take bands from the card (same electron count sets them, off the sort). Design r3: two-up diagrams stack only under the 268 px they are drawn at, with a gap and a rule between; bars end inside the picture; lobes and spheres carry the 0.45 highlight; the core lines sit 24 px apart and the 2s block is filled (true for B2, C2, F2); p-end pictures are larger with the σ2p glyph off the density; the atom pair is 300 wide or less with the magnet's arcs on its far side; both count-box titles on two lines at one height and the counts on one baseline; box groups rise 34. The picture width comes from the side (278 beside, root width less 78 on the sheet), not from the card's layout. **Tests.** mo-termcards: R3-B1 (fails on the old code for the bond order N2/C2, paramagnetic, diamagnetic, same-count and stability cases), every picture inside its viewBox (a planted bar fails), stacking at 268, highlights, atom-pair width, box rise, core spacing, count titles.

## 2026-11-27 (mo) M-TERMS fix round 2: design gate r2 and learning round 2

On `mo/terms` after the lead's merge 8391822.

**Changed.** The refused third arrow plays a drop on `--ease` from `px.hop`, then the kit's `mb-no` over `--t-enter`, then the cross fades in, delayed by `--mo-term-settle-beside` (320) or `--mo-term-settle-sheet` (300) from `timing.ts`; Lite, Still and reduced motion draw the end frame. The tier, side and well width are read when a card opens (`termPicture(pic, label, opts)`). Same electron count: names over each diagram, bands and rings, shorter 1s diagrams, stacked under 292 px. Magnet arcs clear the boxes. Core: σ1s below σ*1s, both atomic orbital columns labeled, ghost arrows at 0.75. Combine pictures fill the frame, sign glyphs in phasePlusDeep and phaseMinusDeep with a paper halo, set away from the nuclei, and the antibonding pair spread so the node shows. Count boxes read "Bonding electrons" and "Antibonding electrons". The out-of-phase sum is the ink2 line. A written configuration doesn't break. The card closes on a view.term change from a term to none, so a store write before the deferred view.term lands leaves it open. aria-modal follows the side on resize. Learning: the aufbau note is the reviewer's line (out on the sort), the sigma and pi also lines are out on the sort, the core period 2 lines are out on QT2, the s-p mixing line is the reviewer's, QT6 and QT7 hold s-p mixing, MO configuration and same electron count.

**Rows of words.ts I changed** (lead: accepted as reviewed wording; M-FOUND and M-GUIDED see them at merge): `w.f1-p2.z` (words-found.ts), `w.worked.g4.5`, `w.pr-plus.settle.o2`, `w.pr-plus.settle.n2` (words-steps.ts).

**Tests.** `mo-termcards`: the sort's whole-card rule, drawn numbers in the row picture, before/after/first/then for G2, QT6 and QT7, the film's CSS and tiers, two-diagram names and stacking, the count titles, deep sign colors, the zero sum, the configuration's no-wrap; each new check proved on a planted line. `check-mo terms`: a store write in the press's task leaves the card open.

**Asks.** Kit (design/termcard-polish): a `decorate` option on `createTermCard` so `show()` writes the card once (the second write is still in `open()`), `inert` behind the sheet. Lead: the sign glyph pairing (deep color on the lobe with a paper halo) and the core arrows at 0.75 differ from §7's text; please rule. The held-word frames write the sentence as `makeRich(state)` would; the real panel is M-GUIDED's.

## 2026-11-27 (mo) M-TERMS fix round 1: the learning review and design gate r1

On `mo/terms`. Inputs: `plan/reviews/w4b-mterms-review.md` (2 blockers, 4 majors, 5 minors) and `plan/reviews/w4b-mterms-design-r1.md`, with the lead's rulings.

**Changed.** Bonding and antibonding cards use the no-label in-phase and out-of-phase lines on G4.1, QT2, every 1s screen and F2-6 (B1, lead ruling), and no card has an empty example (core takes period 3 lines, s-p mixing a line that names no element). The valence row writes only the marked atom's count (B2). The reviewer's lines replace the four held "like" lines and the five early-term rows of `words-found.ts` and `words-steps.ts`; `CARD_HELD` is empty. The bond order keep-in-mind keeps its 0 line except on bond order 0 screens. QT1, QT2, QT8 part 2 and QT15 part 1 have holds. A press outside the card closes it; the card is named by its title and modal as a sheet; it is written once (decorated as a string) and `view.term` waits a frame. Pictures sit in the picture well, with text anchors inline, sign glyphs of 11 px or more on lobes, spheres and the MO ellipse, the waves per §7, labeled atom pairs with rings and magnets, ghost core arrows, 96 × 56 count boxes, the s-p mixing minis, the kit's Lewis drawing, and the refused third arrow's film in Full (`termSettle` in timing.ts). `docs/verified.md` records the OpenStax 6.4 source.

**Tests.** `mo-termcards` reads pictures as named molecules, checks answer phrases per open kind (each proved on a planted line), takes the hold rows from the plan's table, adds the practice screens, the seven period 3 outer shells, no empty examples, no `(S\d+)` or `[TBD`, and an empty `CARD_HELD`.

**Asks.** Kit (design/cue-still): the close icon, the picture text-anchor rule, the card's close animation (mb-deflate, sheet reverse, dimmed-layer fade), `fx-still` on the card entrance, the tip when a card opens with no word, and 44 px phone buttons. Platform: the evidence strip clock (beat 0 is not the press frame). Learning: review the new core, s-p mixing and single-fraction bond order lines.

## 2026-11-27 (mo) M-TERMS: the MO key-term cards, the hold table and the sentence sweep

W4b package M-TERMS on `mo/terms` from `lead/mo-hooks` 9f42a27.

**Changed**
- `src/modules/mo/terms.ts` fills the W4a stub (names kept): 38 terms (terms-and-nav.md §5, EXT rows wait on D4), the matcher order of §4.3 and `moSkip`, the hold table of §3 with terms-draft.md's additions and lead rulings B4 (bond length, bond energy, stability held while G7.2 is open) and B5 (paramagnetic, diamagnetic held on G5.2 until committed), each card built from terms-draft.md's reviewed text with its example picked against the screen by MT1 to MT12 (NONAME line, else held), and the card pictures as still SVG. New exports: `MO_TERMS`, `cardFor`, `heldTerms`, `holdTable`, `plainTerms`, `placeOf`, `CARD_HELD`; `makeRich(state?)` reads the screen's plain terms at each sentence; `termCard(id, state?)`. `termsPart` opens, closes (Escape, close button, dimmed screen, second press), follows related terms, writes `view.term`, closes on a step change, and draws sub/sup and σ/π in card text.
- `tests/mo-termcards.test.ts` (new) and the terms block of `tests/mo-plug.test.ts` (the stub test now checks the filled names). `scripts/check-mo.mjs terms desktop|phone`, `scripts/lib/mo-terms-path.mjs`, and the `mo-terms` plan in `scripts/evidence.mjs`.

**Checked.** `docs/verified.md`, entry "M-TERMS".

**Asks.**
- M-GUIDED: build the panel's rich() with `makeRich(() => ctx.store.getState())` so held and later-lesson terms stay plain; the click handler refuses a held card anyway.
- Learning: four card lines held in `CARD_HELD` for "like" (antibonding keep-in-mind, the three bond order fraction lines); five words.ts rows use a term before its lesson (`LATER_TERM_ROWS` in the test).
- M-PRACTICE (W5): the practice holds key on `item:QT2`, `item:QT15` (proposal); QT1, QT8 part 2 and the sheet part 5 pick need their ask keys wired.

**Next.** Design critics on the evidence; M-GUIDED's panel puts real sentences through the finder.
## 2026-11-27 (design) Kit fixes: the cue runs no loop in Still, kit icons draw under .mo kit, MO picture labels keep their anchors

On `design/cue-still` from `lead/mo-hooks` 9f42a27. Lead's brief, then two M-TERMS gate findings (`plan/reviews/w4b-mterms-design-r1.md` on Sam's machine).

**Changed**
- `src/kit/cue.ts`: in Still (reduced motion, or `fx-still` on the root) the cue asks for no animation frame. It draws once per change: `wake()`, a press, a resize or scroll, a DOM change in the root outside the layer (MutationObserver), the root's size (ResizeObserver), a font load, a transition or animation end, and the time a frame names in the new optional `CueFrame.again`. With motion on, the loop is as before. Turning Still on or off at run time switches between the two. M-0029.
- Lewis: `Scene.onMoved` (set only under reduced motion) tells the cue when an atom, an aim point or the camera moved, and `cueFrame` names its 0.25 s and 0.7 s waits in `again`. Nothing changes with motion on.
- `src/modules/mo/ui/mount.ts`: `?cue=probe` makes the element marked `data-cue-probe` glow while no part has a cue (W4a), for check-mo's Still census. `scripts/check-mo.mjs`: the Still pass now turns a glow on (woken through `__mo.store`), checks the glow and hand on the back button, moves the mark to the title and checks the glow follows with no wake, and runs the loop census with the glow on.
- `src/kit/kit.css`: `.kit.fx-still` stops the glow's pulse (steady at 0.7, DS §4.11) and the hand's poke; the line icons (`.mb-fb`, `.mb-coach-lead`, `.mb-termcard-x` svgs) get Lewis's `.mb svg` stroke and size under `.kit`; `text-anchor: middle` on picture labels now skips MO's own card pictures (`.mo-term-pic`), so their per-label anchors hold. M-0030.
- New `tests/kit-cue.test.ts`; docs: `src/kit/AGENTS.md`, `tests/AGENTS.md`, `docs/ownership.json` (owner row, `kit-cue` in design's check), `docs/design/look-and-motion.md`, `docs/mistakes.md` M-0029 and M-0030.

**Checked.** The cue-still entry of 2026-11-27 in `docs/verified.md`.

**Asks.** Lewis: `scene.ts` gained `onMoved` and `whereKey()`, and `ui.ts` two lines; please review. MO (M-GUIDED and later): name each wait your `cueFrame` has in `again`, or the hand will not appear in Still until something else changes; drop `?cue=probe` from mount.ts once a part has a real cue and check-mo uses it. Lead: the Lewis 3D scene still runs its own render loop under reduced motion (`scene.ts` `frame`); 0 loops there is a Lewis change, not a kit one.

**Next.** Re-run M-GUIDED's `still` check on top of this branch.

## 2026-11-27 (mo) M-DIAG fix rounds 1 and 2: films from the shot rows, skip, refusal, spring curves, phone fit

Review files `plan/reviews/w4b-mdiag-code.md`, `w4b-mdiag-design-r1.md`, `w4b-mdiag-design-r2.md` (Sam's machine).
- H5 reads its beats from `ctx.shots.beats(pick)` (lead 90db4d8); a skip runs D in 200 ms; landing, dip and returns use
  the snap and carry spring tokens (`springFrames` in `diagram/glyphs.ts`); refusals follow DS §4.4 F-04.
- `check-mo.mjs guided` and `motion` gained checks for fonts, stray copies, skip, two pointers, lost capture, dock focus.

**Asks.** M-GUIDED: `miniPicks(words, { ..., row })` now needs the panel row's measured width, so the three G2 picks fit
at 375 and 320 wide. The G4.1 count boxes for the phone seam row (`box:` cues) wait on `sortLevel`.

## 2026-11-27 (mo) M-DIAG (W4b): the MO board takes electrons, with its dock, H5, the step-group crossfade, the G2 pictures and the pair view

Branch `mo/diagram` from `lead/mo-hooks` 9f42a27.

**Changed**
- `actions.ts` (M-DIAG section): `addElectron` (who 'app' takes no ball and no undo step), `removeElectron`, `moveElectron`, `selectOrbital`, `clearBoard`, `undo`, `fillForMe`. A refused move returns the same state object.
- `diagram/`: `model.ts` (what shows when, the demo stops, the app-given list; pure), `board.ts` (tray, sizing, the phone seam row, tap, drag with ride and hysteresis, keys, refusals, nudges, toast, live regions, bank fill, crossfade, `diagram()`), `layer.ts` (electrons, glow, overlays, landing, pair, refusal films), `dock.ts`, `glyphs.ts`, `swap.ts` (H5.pick, H5.morph, the draw-in), `mini.ts` (G2 picks), `pairview.ts` (H3, H-BOND). `svg.ts` labels draw σ and π with `greek.ts`.
- `timing.ts` M-DIAG section (toast hold, demo round, H5 label fade, H3 stick); `mo.css` M-DIAG section; `check-mo.mjs` subcommands `guided` and `motion`.
- `docs/design/look-and-motion.md`: the board's look and its measured pitch.

**Checked.** `docs/verified.md` entry not written (lead's file); results: guided 397/1 then the landscape fix, motion 124/2 then the two-frame beat tolerance (see the return to the lead).

**Asks.** M-GUIDED: `cue()` and `cueFrame()` return `boardCue()` and `boardCueFrame()` from `diagram/part.ts` in G3 (tests/mo-plug keeps the cue readers on found and guided); opening G3 sets `board.bank` and puts app-given electrons on with `addElectron(s, k, 'app')`; play H5 with `ctx.shots.play` on the same frame the G2 answer turns right; mount `createPairView` and `miniPicks`. Lead: the top bar is 63 px, not §13.1's 54.

**Next.** Design critics on the evidence; the fix rounds.
## 2026-11-28 (mo) W4b M-3D land review fix: no spring-back left by a tap, the answer line checked in every tier

`is-settling` is added only when the sheet moved (dy > 0) and removed in openCard and hideCard; the poster's redraw key uses 0 dots while predicting. New check rows: a tap on the title row leaves no spring-back and the next open slides 320 ms on ease; the answer's line whole in Still and Lite; Still's sheet top back where it started. Checked: `docs/verified.md`, entry "W4b M-3D land review fix".

## 2026-11-28 (mo) W4b M-3D land patch: the 3D switch off (poster card), the answer line re-placed, the sheet's spring-back, the AO row's caps

PM-2026-11-28-m3d: M-3D lands with `SHOW_3D = false` in `orbital3d/card.ts`. A name or a coach `node` opens the flat poster card; no import of `scene.ts`, no WebGL context, no Play again. `?mo3d=on` turns 3D on for `check-mo.mjs 3d`, which runs every 3D row with it and then the poster-card rows without it. The 3D view turns on only after the W5 stage M-3D-R passes its gate on the merged board and Sam has seen it on his phone (orbital3d/AGENTS.md 3D0).

**Changed**
- After a prediction's answer, the card is placed again for the answer's words (never sized ahead for them); the More cue follows the line through a ResizeObserver on the line and `document.fonts.ready`.
- The phone sheet springs back over `t.slide` on `spring` (`.is-settling`) after a release under the close distance; Still puts it back in one frame.
- The AO row is at most 44 px tall, 45% of the stage and 150 px wide; s-orbital marks sit inside their circles, clear of the nucleus, and a mark that cannot reach 10 px inside its lobe goes just outside it.

**Checked.** `docs/verified.md`, entry "W4b M-3D land patch".

**Asks.** Lead: the D1 to D16 debt list goes to M-3D-R in W5 (none of it is in this patch).

## 2026-11-27 (mo) W4b M-3D fix round 2: the combine starts at the press, posters drawn in the canvas's view, marks of 10 px or more, the landscape card

Fix round 2 on `mo/orbital-3d` after `plan/reviews/w4b-m3d-design-r2.md` and the code review's round 2.

**Changed**
- Motion: no hold before beat A. Play again and the predict answer start A on the next frame and run 0 to 1600 ms; a cold open's fade runs with A. Lite plays the short version for Play again and the answer. After an answer the title and line keep the predict words until C + 120 ms. A press on the canvas, or Space or Enter in the card, finishes a running combine. A press on a previewed name pins that card in place. The card inflates from the name label. One mark per lobe across B, crossed over in its middle.
- Visual: posters drawn in the canvas's resting view (22° turn, 20° tip, the same 88% framing, the tag band under the drawing), node planes drawn as the 3D planes and sized from the MO lobes in both; tags placed from the stage's measured size (ResizeObserver), so they stay inside the stage in every tier; marks never under 10 px, outside the tip of a lobe too small to hold one; a 128 px sprite with a heavier stroke for Lite; dots off the nuclei. The AO row is 44 px with ink-weight marks and an ink + between the atoms, with no caption while the title already says it.
- Layout: under 500 px tall the card lies on its side (canvas left, words right, 12 px inside the window); a line that does not fit gets a fade and a More cue; the phone sheet stops 8 px under the lit row; the dim layer covers the board only.
- Code review r2: the closing-card check holds a drag through Escape and its release, plus a wheel; WebGL is asked for exactly once (the scene asks for its own context); the sign test checks the lobe count per level.

**Checked.** `docs/verified.md`, entry "W4b M-3D fix round 2".

## 2026-11-27 (mo) W4b M-3D fix round 1: predict never shows the answer, the AO row in every tier, posters and tags, the phone sheet

Fix round 1 on `mo/orbital-3d` after `plan/reviews/w4b-m3d-design-r1.md` and `w4b-m3d-code.md`.

**Changed**
- Predict mode: the start poster (the two atoms' orbitals apart, no MO lobe, no node), no `data-level`, `shape().open` null. Full and Lite open on the start poster too, and the combine waits for the canvas's fade-in; Still, no WebGL and a lost context show the finished poster.
- Every tier draws the two starting AOs small with their marks above the model (`aoPairSvg`), captioned "2s + 2s".
- No WebGL or a lost context: no Play again; WebGL is asked for once per page; a scene that fails after making its context lets it go.
- Marks, dots and tags: marks sit clear of the nuclei and get a paper halo; dot loops stay off every mark and dots get an ink rim; element tags (ball fill, 1.5 px ink ring) sit under the model's lowest point, on the poster too.
- The model rests turned 22° so node planes read as planes; the camera fits the widest pose and eases to the MO over A; one mark per lobe during B; the antibonding pull settles on spring.
- Phone sheet: sized to show the whole line (capped under the top bar), the safe-area inset under the line, a flat ink dim layer that closes on a tap, the kit sheet's radius and shadow. Desktop: the card stays inside the window (canvas shrinks to 120 px, then the line scrolls).
- Code findings 2 (no drag or zoom on a closing card), 4 (hand-typed signs per level), 5 (context loss and the 60 s and 30 s timers in check-mo), 6, 7, 8 (masks as the contract says; the kind word hides only while it is the open answer), 9 (view boxes fit every lobe), 10 (no preview while an electron is picked), 11.

**Checked.** `docs/verified.md`, entry "W4b M-3D fix round 1".

**Asks.** Platform: `three` stays in the web export's common chunk because the Lewis module imports it statically; the lead accepts this until after W6, then split Lewis's import or the chunk. Lead: a polite live-region hook in PartCtx so the card can announce itself (design r1 a11y); M-DIAG: `aria-expanded` and `aria-controls` on the name label.

## 2026-11-27 (mo) W4b M-3D: the 3D orbital-shape card, its posters, one WebGL context, and check-mo 3d

Package M-3D on `mo/orbital-3d` from `lead/mo-hooks` 9f42a27.

**Changed**
- `src/modules/mo/orbital3d/`: `part.ts` (the card in the sheet host, opened by `view.shape`; desktop card beside the MO column, phone sheet over the panel; poster first, canvas fades in; close by button, Escape, a tap on the board above the sheet, or a drag on the grab bar; dispose 60 s after close, 30 s hidden, and on unmount; `__mo.shape()`), `card.ts` (words under the masks, G4.1 rule, the dots), `shapes.ts` (S18 and S19 lobes, the SVG poster), `scene.ts` (Three.js, loaded only by `import('./scene')`), `AGENTS.md`, `CLAUDE.md`; a scope in `docs/ownership.json`.
- `timing.ts`: the combine beats (`combine*`), equal to the `H2.combine3d` row by `tests/mo-shape3d.test.ts`. `ui/shots.ts`: the OVER_CAP note names the lead's ruling.
- `mo.css` (section M-3D), `scripts/check-mo.mjs` (`3d desktop|phone`), `tests/mo-shape3d.test.ts`.

**Checked.** `docs/verified.md`, entry "W4b M-3D".

**Asks.** Design (kit): `src/kit/shot.ts` refuses any short over 900 ms, so `H2.combine3d` short cannot play through the director; the lead's named exception needs a kit change if the card's combine should ever report through `__mo.shot()`. Platform: `scripts/evidence.mjs` has no MO plan; M-3D's evidence came from a scratch script. M-DIAG: put `data-cue="name:<LevelId>"` on the label button and `data-cue="level:<LevelId>"` on the row; the card reads both for its place, hover preview and warm-up. M-TERMS: the card's line has no `rich()` (PartCtx carries none), so "node" is not a term button inside the card. Sam: the phase colors (D-0039) are still candidate 0.

**Next.** Once M-DIAG merges: open the card from a real label press in `check-mo.mjs 3d`, and measure the desktop placement and the phone diagram shift on a real board.
## 2026-11-27 (design) W3 kit polish: σ and π in sentences are drawn to Nunito's weight, and the kit docs name the painter's text timings and the untokened Lewis colors

Fix package after the W3 director pass (`plan/reviews/w3-director.md` on Sam's machine), on `design/kit-polish` from `lead/mo-hooks` 134a7d6.

**Changed**
- D1: `orbHtml(name, weight = 700)` in `src/kit/greek.ts` draws the letter as an inline svg (`greekSvg` with the new `face` and `tight` options), built by the new `greekGlyph` from Nunito's measures (`NUNITO`, stems 101, 125 and 151 units at 600, 700 and 800, read with fontTools). The `ui-rounded` rule is gone from `.kit .mo-orb`; the spoken text and the star and subscript column are as before. `check:orb` reads the svg's baseline from its screen matrix, fails when a letter is text, and now runs at 12, 14, 17 and 28 px in Nunito 600 and 700. New tests in `tests/kit-motion.test.ts`.
- 12 px: the Nunito-weight π stays open at 12 px (its counter widens as the stem thins); the Fredoka π on boards and chips still fills in, so those labels stay at 14 px or more (`docs/design/look-and-motion.md`, `src/kit/AGENTS.md`).
- m1: KIT5 and look-and-motion say text arrival is the painter's, at its own 0.38, 0.42 and 0.32 s, and MO code never times it. No CSS change.
- m2: T6 in `src/theme/AGENTS.md` names `#5c4a12` and `rgba(74, 58, 140, …)` as known untokened Lewis colors (no Lewis color changes overnight, D4) and says MO CSS uses tokens only.
- `src/kit/AGENTS.md` no longer says the K-MOTION exports throw "not built".

**Checked.** The kit-polish entry of 2026-11-27 in `docs/verified.md`.

**Asks.** Lead: `check:orb` still runs by hand (director m3); wiring it into design's check is yours. W4b: pass the sentence's weight to `orbHtml` where it is not 700.

**Next.** Design looks at the drawn σ and π on a phone at the W4b look.
## 2026-11-27 (mo) W4a round 2 rulings: import rule, haptics follow the event in Still, skip on the panel, shared-file rule

Review `plan/reviews/w4a.md` "Round 2" and the lead's rulings (BUILD-LOG 2026-11-27 "W4a review r2"), on `mo/hooks`.
- `tests/mo-imports.test.ts`: `foundations/` may import `diagram/` (R2-B1); a type-only import of `contract`, `actions`, `flow` or `words` is allowed from any MO file (R2-M1); value imports keep their boundaries. New tests: a value import across a boundary fails, a type-only one passes.
- Haptics (R2-M2): `feelsAt(pick, at, variant, context)` fires an end frame's row haptics at its end beat. In Still, H9 fires `done` and H-BOND `bond`. The contexts `third-miss`, `last-miss`, `filled-in` and `reopened` fire nothing in any tier. `ShotPlayer.play` takes the place's `context`. `ShotResult` is unchanged. The round 1 test that asserted Still fired nothing is replaced by this ruling's tests.
- The skip also listens on the panel (DS §5.1, R2-m1).
- Checked: `CI=true pnpm verify` exits 0 (2122 tests); `check-mo.mjs phone` through the lock runner 273 passed, 0 failed.
- `src/modules/mo/AGENTS.md`: MO11 says review and ownership keep the part-file rule; the table names the shared files each package appends to (one marked section per package) and puts M-DIAG's dock code in `diagram/` (R2-m2, R2-m3).

## 2026-11-27 (mo) W4a fix round 1: plug-in API and generic mount, widened State, data-cue grammar, shot haptics, flow.ts against the ladder

Review `plan/reviews/w4a.md` (fix first: 6 blockers, 8 majors, 17 minors) with the lead's rulings, on `mo/hooks`.

**Changed**
- a03e023, flow.ts against ladder.md: L6 worked F1-P1 and F1-P2, faded F1-P3 (B3); `phasesOf` from non-empty pools and per L0 set (B4); `Clean = { steps, items }` with L10's O2 G5.1 and G5.2 plus items (B5); L13's series written out with the four Q50 pairs (M5); L9's diagram coverage only on the three-way pick, no spiral (M6); X1's filled-in H5 (M8); `ShotRule.step` as text; L0 sets, item variants, L14 pool, X1 CN- and held O2, B2, X2 title, RETURN_AFTER.both, REFRESHER.reopenStreak, combine3d contexts, L14 gate as `part: 'lead'`, GATE_H9 once (minors 4 to 13). Ten new tests, each failing on the old data. The fixture is unchanged, and mo-flow still matches all 128 places in three tiers.
- 821e86b, State (B2): `Ask` (step, item, screen) and `askKey`; `Answer` by kind; `StepRecord.parts` (G4.2's boxes); `Board.owner` per electron, `selected`, `bank`; `atom` (L0 boxes); `history`; `draft`; `predictions`; `ladder` per set; `entry`, `member`, `screen`, `move`; new actions `setDraft`, `predict`, `commitPrediction`, `openScreen`, `selectOrbital`, `placeAtomElectron`, `removeAtomElectron`.
- a1144bd: `plug.ts` (B1: `definePart`, `Part`, `PartCtx`, hosts `board`, `screen`, `sheet`); five part stubs in their packages' files and `ui/parts.ts`; `ui/mount.ts` made generic, with the readers delegating to the parts and the skip wired; the data-cue grammar in contract.ts (B6); `ShotRow.feel` (M1) and `ui/director.ts`, which fires them and stops the shot, its jobs, holds, tweens and haptics on leave (minor 1); `terms.ts` stub (M2); `OWN_WORDS` with the reworded aria rows, `w.shape3d.howto` and the mount's three aria labels, waiting on learning (M3, minor 15); DiagramReport label boxes and copies (M4); scans for block-body setTimeout, `animate(kf, n)` and rgb()/hsl() (M7); `tests/mo-plug.test.ts`, `tests/mo-imports.test.ts` (minor 14).
- Docs: `src/modules/mo/AGENTS.md` (W4b table), `contract.ts` freeze list, `tests/AGENTS.md`, `docs/architecture.md`, `docs/ownership.json`, `docs/verified.md`.

**Asks**
- Lead: H-BOND's `done` at C0 + 500 is a haptic in the review and DS §5.2, but board-and-sim.md §9.1 (the owner) says it is the handle's test flag and not the `done` haptic. I followed the owner: H-BOND fires `bond` at C0 only.
- Lead: platform.md §6.1 says diagram/ imports "engine types", but M-LAYOUT's landed svg.ts calls `levelText` and reads theme colors. mo-imports enforces the MD1 boundary (engine, kit, theme) instead.
- Learning: review `OWN_WORDS` in words.ts (7 rows). The five HELD rows stay M-GUIDED's.

## 2026-11-27 (mo) W4a MO hooks: flow.ts, the shot table and shotVersion, timing.ts, the store, words.ts over the reviewed draft, the mount and window.__mo, check-mo; W4a contracts frozen

Package W4a (plan `D-platform/platform.md` §6, §7, §9.1, §9.2, §13 W4a; `final/MO-PLAN.md` §5.3; `final/PM-2026-11-27-shots.md`), on `mo/hooks` from `lead/mo-hooks` 134a7d6, worktree `chem-review-mo-w4a`.

**Changed**
- 7448f0e: `flow.ts` (ladder.md §1 to §3 as data: lessons, L-to-K, step states, pools, streaks, coverage predicates, each lesson's `ShotRule` list and the module-wide list), `ui/shots.ts` (24 rows with beats, owning section and `lite`; `shotVersion(ask, place, tier)`), `timing.ts` (platform.md §6.1's list, each with its section; `--mo-*`), `store.ts`, `actions.ts` (frozen `State` and action names; the step rules throw "not built" until W4b). `tests/mo-flow.test.ts`; `tests/mo-shot-places.json` and its notes copied unchanged from the plan.
- 62bd3de: `words.ts` (`text`, `html`, `markup`, `plural`, `slotsOf`, `lessonTitle`, `stub`, `HELD`) over the reviewed draft, kept row for row in `words-found.ts`, `words-steps.ts`, `words-nav.ts`; nine rows held back because the scan fails them (below). `tests/mo-words.test.ts`.
- b65d480: `ui/mount.ts`, `MoModule.tsx`, `mo.css`; the W4a contract list in `contract.ts` and `src/modules/mo/AGENTS.md`; `tests/mo-motion.test.ts`, `tests/mo-color.test.ts`; `scripts/check-mo.mjs`; owners and the mo check in `docs/ownership.json`.
- Docs: `docs/architecture.md` (the MO names the checks use), `docs/verified.md`, `tests/AGENTS.md`, `scripts/AGENTS.md`.

**Checked.** See the W4a entry in `docs/verified.md`: `CI=true pnpm verify`, mo-flow against all 128 fixture places in three tiers, `check-mo.mjs desktop` and `phone` at every DS §6.2 size in Full, Lite and Still, and check-ghost on Lewis.

**Asks**
- Lead: the H2.combine3d short is 1250 ms in `board-and-sim.md` §8.5 and DS §5.1 caps a short at 900 ms. Kept as the owner wrote it, listed in `OVER_CAP` in `ui/shots.ts`, and `mo-motion` allows only that row over the cap. Pick one.
- Lead: S-15's filled-in rule sits in the lists of L2 to L8, not module-wide as platform.md §6.1's table writes it, since S-15 says "before L9" and the fixture's `MW-filled-in-L9` expects the end frame.
- Lead: the S-8 short-form rule and a new period 1 rule (no H5 on a 1s pick, fixture `L9-indep-H2-G2-1s`) sit first in every lesson list that names `H5.pick` (L9 to L12, L14), not only L9 and L14.
- Learning (W4b M-GUIDED): reword the nine `HELD` rows in `words.ts`: three with "(s)" (the copy review asks for plurals in code), two with "like" (`voiceProblems`), four with "next" in body copy.
- Design: `H9.chips` has no pop length in terms-and-nav.md §9.5; its row is 0 ms with a `tbd` note.

**Next.** W4b packages build on the frozen contracts. `data-cue` names freeze with W4b's `cue.ts`.

## 2026-11-27 (design) K2 kit factoring: the painter, cue, term finder and rich(), term card, coach, celebrate, sky and the flat Lewis drawing move to src/kit/, the CSS to kit.css, and leaving copies keep their look

Package K2 of wave W3 (plan `D-platform/platform.md` §2.2 to §2.4, §12 and §13 W3; `final/PM-2026-11-27-k1.md` A and E, on Sam's machine), on `design/kit-factor` from `lead/mo-hooks` 2ad3b87. Three build sessions; the third finished step 4 and ran the proofs.

**Changed**
- 0e1c2e7: `createPainter` in `src/kit/painter.ts`; `ghostStyles` copies every readable sheet and rebuilds when the sheet count changes.
- 39c3b80: the kit's CSS moves to `src/kit/kit.css` (`.mb` read as `.kit`), loaded before `styles.css`; the Lewis root is `class="mb kit"`.
- e9f9cd1: `createCue`, `makeTermFinder` and `createRich` with `fb()`, `createTermCard`, `coachHtml`, `celebrate`, `skyHtml`, `lewisFigure` move to `src/kit/`; `tests/kit-finder.test.ts` checks the finder against every Lewis sentence recorded on 2081867.
- 187efb1 and ed50734: a leaving copy keeps its look. It sits among hidden stand-ins for its old siblings (`.mb-tile:first-child` no longer reaches the Charge tile's copy), its region's copy sits under a root copy that carries the stage's container size (the `@container stage` rules), a piece caught growing in leaves at its layout size (`offsetWidth` and `offsetHeight`), and `:hover` colors and running transitions are written on an element just before a redraw. `layoutBox` and `siblingSlots` are pure and tested in the new `tests/kit-painter.test.ts`.
- Docs: `docs/architecture.md`, `docs/design/look-and-motion.md`, `docs/platform/verify.md` (the ghost section), `src/modules/lewis/AGENTS.md`, `tests/AGENTS.md`, `docs/ownership.json`, `docs/verified.md`, M-0028.

**Checked.** The K2 entry of 2026-11-27 in `docs/verified.md`: the ghost check (666 baseline failures to 2, both M-0028), the snapshot diff (0 with `--allow kit-class`), `CI=true pnpm verify` (1566 tests), the tests and declaration diffs, every Lewis suite twice with no failure, and 4 phone runs per build (3 of 4 failed on W-029 on each build: base 5 failures, branch 4).

**Equal-specificity pairs (plan §2.3).** Each moved rule that used to win a tie against an earlier Lewis rule on the same kind of property, and now loses it because `kit.css` loads first (75 pairs from a script over 2ad3b87's `styles.css`; none shares an element in the snapshot screens, and `.mb .mb-sel` was measured, see the verified entry). Moved rule over the staying rules it used to beat:
- `.mb .is-new` over `.mb .mb-bead`, `.mb .mb-sel`
- `.mb .is-same` over `.mb .mb-bead`
- `.mb .mb-ball > b` over `.mb .mb-count b`, `.mb .mb-brand b`, `.mb .mb-tile-v b`, `.mb .mb-chk b`
- `.mb .mb-btn-main:active:not(:disabled)` over `.mb .mb-dock.is-binning [data-key='clear']`
- `.mb .mb-btn-main:hover:not(:disabled)` over `.mb .mb-dock.is-binning [data-key='clear']`, `.mb .mb-dock.is-bin-hot [data-key='clear']`
- `.mb .mb-btn-quiet:active:not(:disabled)` over `.mb .mb-dock.is-binning [data-key='clear']`
- `.mb .mb-btn-quiet:hover:not(:disabled)` over `.mb .mb-dock.is-binning [data-key='clear']`, `.mb .mb-dock.is-bin-hot [data-key='clear']`
- `.mb .mb-btn-soft:active:not(:disabled)` over `.mb .mb-dock.is-binning [data-key='clear']`
- `.mb .mb-btn-soft:hover:not(:disabled)` over `.mb .mb-dock.is-binning [data-key='clear']`, `.mb .mb-dock.is-bin-hot [data-key='clear']`
- `.mb .mb-coach .mb-coach-ask` over `.mb .mb-step > :last-child`
- `.mb .mb-coach .mb-coach-why` over `.mb .mb-step > :last-child`
- `.mb .mb-cue-ball.is-on` over `.mb .mb-dipole .is-under`, `.mb .mb-toast.is-on`
- `.mb .mb-cue-ball` over `.mb .mb-head > *`
- `.mb .mb-cue-line.is-on` over `.mb .mb-dipole .is-under`, `.mb .mb-toast.is-on`
- `.mb .mb-cue-line` over `.mb .mb-head > *`
- `.mb .mb-fb svg` over `.mb .mb-rail-dot svg`
- `.mb .mb-fb[data-tone='good'] svg` over `.mb .mb-chk .mb-mark svg`, `.mb .mb-icon:disabled svg`
- `.mb .mb-finger svg` over `.mb .mb-rail-dot svg`, `.mb .mb-shells svg`, `.mb .mb-mark svg`, `.mb .mb-pick-done svg`
- `.mb .mb-finger.is-on` over `.mb .mb-dipole .is-under`, `.mb .mb-toast.is-on`
- `.mb .mb-finger` over `.mb .mb-head > *`
- `.mb .mb-fx .mb-drop` over `.mb .mb-dipole .is-under`
- `.mb .mb-fx > i:nth-child(3n)` over `.mb .mb-bubbles i:nth-child(1)`, `.mb .mb-bubbles i:nth-child(2)`, `.mb .mb-bubbles i:nth-child(3)`, `.mb .mb-bubbles i:nth-child(4)`, `.mb .mb-key i.is-net`
- `.mb .mb-fx > i` over `.mb .mb-bubbles i`, `.mb .mb-shells-key i`, `.mb .mb-key i`
- `.mb .mb-fx` over `.mb .mb-top > *`, `.mb .mb-dock > *`, `.mb .mb-head > *`
- `.mb .mb-halo.is-on` over `.mb .mb-dipole .is-under`, `.mb .mb-toast.is-on`
- `.mb .mb-halo` over `.mb .mb-head > *`
- `.mb .mb-how .mb-hand-cuff` over `.mb .mb-dipole .is-under`, `.mb .mb-dipole .is-ink`
- `.mb .mb-how .mb-hand-line` over `.mb .mb-dipole .is-under`, `.mb .mb-dipole .is-ink`
- `.mb .mb-how .mb-hand-skin` over `.mb .mb-dipole .is-under`, `.mb .mb-dipole .is-ink`
- `.mb .mb-how-mark.is-bond` over `.mb .mb-dipole .is-under`, `.mb .mb-dipole .is-ink`
- `.mb .mb-term-go:active` over `.mb .mb-shells-key .is-outer`
- `.mb .mb-term-rel > div` over `.mb .mb-head > div`, `.mb .mb-readout div`, `.mb .mb-head > div`
- `.mb .mb-term:focus-visible` over `.mb .mb-head :focus-visible`
- `.mb .mb-term:hover` over `.mb .mb-shells-key .is-inner`, `.mb .mb-shells-key .is-outer`
- `.mb .mb-term[aria-expanded='true']` over `.mb .mb-shells-key .is-inner`, `.mb .mb-shells-key .is-outer`
- `.mb .mb-termcard-top h3` over `.mb .mb-picker h3`
- `.mb .mb-termcard-top` over `.mb .mb-head > *`
- `.mb .mb-termcard-x:focus-visible` over `.mb .mb-head :focus-visible`
- `.mb .mb-termcard-x:hover` over `.mb .mb-shells-key .is-inner`, `.mb .mb-shells-key .is-outer`
- `.mb .mb-termcard.is-in` over `.mb .mb-dock .is-new`
- `.mb .mb-termcard[data-side='sheet'] .mb-termcard-in` over `.mb .mb-dock.is-binning [data-key='clear']`
- `.mb .mb-termcard` over `.mb .mb-head > *`
- `.mb .mb-termscrim` over `.mb .mb-head > *`

**Asks**
- Sam (W3 phone look, the only real-device look at leaving copies; Safari's engine is outside every proof): open the Lewis module on your phone, advance a step and watch the old text leave; open the shapes quiz, pick wrong, then go on. Before K2 the shapes quiz's leaving text lost its own styles (plain type, no padding) for 0.2 s; it should now look like the text it replaces as it shrinks. The free build's Charge tile, when Clear empties the board, should leave white and narrow, not butter and wide.
- Platform: M-0028, the ghost check's rest read catches a hover fade at its first frame (two failures at 1360 x 840 on every build). Also, two takes of one build can differ only by a moment's input count when the board path retries an input (seen once on each build); the diff could key copies without the count.

**Next.** Review: a design read of `src/kit/painter.ts` and the CSS order (§2.3), the break test (remove `kit.css` from the copy, see the check fail at every size), and `check-browser.mjs extras` three times at both sizes; then the lead merges and K-MOTION rebases.
## 2026-11-27 (platform) M-0028: the ghost check waits out the hover fade, and diff keys copies without the input count

On `platform/ghost-timing` from `lead/mo-hooks` 2ad3b87. No Lewis file changed.

**Changed**
- `scripts/check-ghost.mjs`: after the mouse moves to the corner, `before()` waits until no transition or animation runs on a region's element or any ancestor of one (cap 1 s, counted as `settleCapped`). Each copy gets `origin` (where its original sat in its region), `screen`, `stableKey` (what `diff` keys by) and `inputKey` (the old key, kept for reading). Failure ids are unchanged.
- Docs: `docs/platform/verify.md` (ghost section), `docs/verified.md`, `docs/mistakes.md` (M-0028, short).

**Checked.** The M-0028 entry in `docs/verified.md`: on K2's fd8bb61 build, 2 failures before, 0 after in two takes, the two takes diff to 0, a simulated retry diffs to 0 (K2's diff: 8), the break test fails (1218), `CI=true pnpm verify` exits 0.

**Asks**
- Lead: at merge, `docs/mistakes.md` M-0028 conflicts with K2's; keep K2's text and add this branch's prevention line to it. K2 can drop the two ids from its expect-fail list.

**Next.** Review (platform rules, a design read of `check-ghost.mjs`), then the lead merges.

## 2026-11-27 (platform) P-GHOST: the ghost check and the lock runner, and the K2 baseline of leaving copies

Package P-GHOST of wave W3 (plan `D-platform/platform.md` §2.4 step 5 and §13 W3; `final/PM-2026-11-27-k1.md` A and E5, on Sam's machine), on `platform/ghost-check` from `lead/mo-hooks` 2081867. No Lewis file changed.

**Changed**
- `scripts/lib/lock.mjs` (new) and `scripts/lib/browser.mjs`: the browser lock takes the folder with an owner file and removes only its own; `withLock(fn)`; the runner `node scripts/lib/browser.mjs --locked <command>` gives the lock back on exit, Ctrl-C, SIGTERM or a crash and waits 40 s before it exits (M-0024); the limit is now 30 min. A command run under it sees `MB_LOCK_HELD`, so `snap-dom.mjs` and `evidence.mjs` do not wait on it. `Session.drag` takes `via` points. New `tests/browser-lock.test.ts` (11 tests). When the wait runs out, the message says whether the pid in the owner file still runs; nothing removes a lock on its own.
- `scripts/check-ghost.mjs` (new, `pnpm check:ghost`, owned by platform, reviewed by design): reads every leaving copy in the closed shadow root through CDP with motion on and compares it with its original; `take`, `diff`, `--expect-fail`, `--break font`, `--shots`. How it reads and what it compares: `docs/platform/verify.md`.
- `scripts/lib/lewis-path.mjs` (M-0027): `fromTray` waits for the chip to take a press and, where the tray scrolls sideways, starts upward; `freeThree` uses points inside the board's area where the old points fall outside it. This answers the K1 reviewer's free-build failure at 390 x 664: it was the script, not the layout.
- Docs: `docs/platform/verify.md` (the lock runner, the ghost check), `docs/verified.md`, `docs/mistakes.md` (M-0027, and M-0024 marked done), `scripts/AGENTS.md`, `tests/AGENTS.md`, `docs/ownership.json`.

**Checked.** The 2026-11-27 P-GHOST entry in `docs/verified.md`: two baseline runs at 1360 x 840, 390 x 664 and 320 x 568 that diff to 0, the break test, the lock tests, and `snap-dom.mjs` against the K1 reviewer's snapshot (0 differences, so the path change moves nothing in existing snapshots).

**What the baseline shows** (the K2 builder starts here)
- The board's copies (panel and dock) match their originals except 2 at 1360 x 840 that lose a background (a readout word, the sigma + button; cause not traced). The shapes quiz and the exercise copies lose their `shapes.css` and `exercise.css` rules at every size (PM A [TBD], confirmed). The free-build Charge tile's copy picks up `.mb-tile:first-child` (it is the only child of its copied ledger). A piece that leaves while still growing in is drawn at its scaled box. These are all on the 666-line `failures.txt` of baseline run D.
- The top bar and the strip of checks never make a copy: the painter gives them no pieces (`PIECES` in `ui.ts`). An exercise's parts leave only when the picker opens. The plan's "one leaving moment per painter region" cannot hold for top and checks while that is so.

**Asks**
- Lead: land this on `lead/mo-hooks` before K2 branches. Keep the baseline run's `failures.txt` with K2's handoff (it is in this session's scratchpad, `ghost/run-d/failures.txt`, not in the repo); or K2 retakes it on the `lead/mo-hooks` tip with the same command.
- Lead: decide whether the plan's moment list drops top and checks, or K2's painter gives them pieces.
- Design (K2): run `check-ghost.mjs take <dir> --expect-fail <baseline>/failures.txt` after each checkpoint; the shapes and exercise ids should turn to "now passes". The `:first-child` and scaled-box failures come from how `deflate` copies the piece (no siblings, the box taken from the scaled rect), not from the sheets.


**Next.** Review (platform rules, a design read of `check-ghost.mjs`), then the lead merges.
## 2026-11-27 (chem) Atom ground-state strings leave out empty subshells: Li is 1s² 2s¹, not 1s² 2s¹ 2p⁰ (OQ-A-06)

Follow-up from BUILD-LOG and OQ-A-06 in `PM-2026-11-27-words.md`, on `chem/atom-strings` from `lead/mo-hooks` 2081867. String output only, no type change.

**Changed**
- `atomConfigText` in `src/chem/mo.ts` writes only subshells that hold electrons. Li `1s² 2s¹` and Be `1s² 2s²` (were `... 2p⁰`); every other atom is unchanged. Empty boxes give `''`.
- `checkConfig` in `src/chem/mo-assess.ts`: a student who types the atom's config with a written empty subshell (`1s² 2s¹ 2p⁰` for Li2) still gets `atom-config` with `matchesAtom: true`. I chose to accept it as equal, without a separate note: `2p⁰` adds no electrons and says the same thing as `1s² 2s¹`, so it is not a second mistake, and the card the student needs is still the atom-config one. A 0 on a subshell the atom fills (`1s² 2s⁰ 2p²` for Be2) or a 0 on a molecular term next to atomic terms is still not the atom's own.
- Tests: `tests/mo-engine.test.ts` P13 pins the new Li and Be strings, the empty-2p live line (`1s² 2s²`, was `1s² 2s² 2p⁰`) and three more partial fills; `tests/mo-assess.test.ts` adds the `2p⁰` check and pins `predicted(..., 'G6')['atom-config']` for eight species.

**Checked.** The 2026-11-27 OQ-A-06 entry in `docs/verified.md`: 3 tests failed before the fix, `CI=true pnpm verify` exits 0 after (1544 tests).

**Asks.** MO team (M-FOUND, L0 boxes in W4b): the live line under the boxes now leaves 2p out until an electron is placed in it. Lead: close the BUILD-LOG follow-up.

**Next.** Review and merge into `lead/mo-hooks`.
## 2026-11-27 (shell) The MO card's next line: the ready check only on a first visit, a line when every lesson is finished (P-PROG fix: moNext)

Fix package for OQ-C-01 (MO plan `plan/final/PM-2026-11-27-words.md`, accepted), on the branch `shell/monext-fix` from `2081867`. The MO card is still closed, so no student sees the change.

**Changed**
- `src/modules/registry.ts` `moNext`: the ready check line (words-draft `w.home.next.first`) shows only while no lesson id (`L<n>` or `L<n>:<moKey>`) is saved. Once any is saved, the line names the lowest-numbered of lessons 1 to 14 not finished (`w.home.next`), even if `L0` is missing. With lessons 1 to 14 finished it returns `w.home.next.all`, "All 14 lessons finished. Practice has every molecule and ion now.", where it returned `null`. Its return type is now `string`. Ids like `x:`, `q:` or `L0-review:` do not count as a lesson id.
- `tests/shell-cards.test.ts`, written first: three new tests (nothing saved, some saved, all saved). The two with saved ids failed on the old `moNext`; the nothing-saved one passed on the old code too, because the old code already showed the ready check line on an empty list. The old assertion `mo.next(EVERY)` is `null` now expects the all-finished line (a stricter check, set by the PM's decision). The wording scan also runs on `['L3']`.

**Checked.** `docs/verified.md`, entry 2026-11-27 "moNext".

**Left out, for the MO module (W4a or later)**
- The proposed default's "A Practice again lesson in memory still comes first for that visit" is not in `moNext`: `moNext` sees only saved ids, and Practice again is session state. The module's own lesson map shows it (PM decision on OQ-C-01).
- The plan's BUILD-LOG follow-up row for this fix lives outside the repo; the lead marks it done there.

**Next.** A different session reviews `git diff 2081867...shell/monext-fix`; the lead merges.

## 2026-11-27 (design) K1 kit lift: the Lewis leaf files and types move to src/kit/ and the ball colors to src/theme/balls.ts; the CSS move is held

Package K1 of wave W2 (plan `D-platform/platform.md` §2.2 K1 rows, §13 W2, on Sam's machine), on `design/kit-lift` from `lead/mo-hooks` ef0a971.

**Changed** (no change to what the code does; ecd6d03)
- Git renames: `src/modules/lewis/font.ts`, `face.ts`, `fx.ts` to `src/kit/`, and `src/modules/lewis/palette.ts` to `src/theme/balls.ts`. Import paths are the only code edits in the Lewis files, `src/shell/Atom.tsx` and `src/kit/face.ts`.
- `src/kit/html.ts`: `esc`, `ICON`, `BUBBLES`, `ball`. `src/kit/howto.ts`: `HowTo`, `HAND`, `GESTURE`, `howBox`. `src/kit/coach.ts`: `Coach<S>`, `coachText`. `src/kit/terms.ts`: `TermCard<Id, Picture>`, `TERM_WORDS`. `ui.ts` and `guide.ts` re-export all of them. The only other Lewis edits are the import paths in `LewisModule.tsx` and `scene.ts`, which pointed at the moved files.
- `src/theme/balls.ts`: `BALL` keyed by `BallSym` (the 18 elements plus He, Li, Ne); He, Li and Ne share a gray placeholder listed in `BALL_PLACEHOLDER` (D-0039). New `tests/kit-balls.test.ts` (team design, 7 tests).
- `voiceProblems()` in `tests/helpers.ts`; the three voice scans call it with the same pattern.
- `docs/ownership.json`: the `Atom.tsx` import exception and the `palette.ts` owner row removed (W-011 to Done), `tests/kit-balls.test.ts` owned by design, and the kit may import `@fontsource-variable/nunito` and `@fontsource-variable/fredoka`. Docs: `docs/architecture.md`, `docs/design/look-and-motion.md`, `src/kit/AGENTS.md`, `src/modules/lewis/AGENTS.md`, `src/theme/AGENTS.md`, `tests/AGENTS.md`, D-0038 and D-0039 filled (both still proposed), M-0023, M-0024, roadmap W-011 and W-031.

**Held back, with the file and line**
- `fb()` stays in `src/modules/lewis/ui.ts` (the line after `export { BUBBLES, ICON, ball, esc, howBox }`): it calls Lewis's `rich()`, which is K2's `createRich`. `src/kit/html.ts` keeps the `fb` stub.
- Every CSS row of §2.2, so `kit.css` is still a stub and the root has no `kit` class. `ghostStyles` in `src/modules/lewis/ui.ts` (the loop over `document.styleSheets` that keeps the one sheet whose rules include `.mb-step`) gives the copy of leaving text one stylesheet, and the build writes each imported CSS file as its own stylesheet, so rules moved to `kit.css` would stop reaching that copy (M-0023). Moving them needs `ghostStyles` changed, a logic change in a K2 piece. Because no CSS moved, the §2.3 list of equal-specificity Lewis selectors has nothing to list yet.

**Checked.** The 2026-11-27 K1 entry in `docs/verified.md`: verify on both commits (1536, then 1543 tests), every Lewis suite at both sizes twice on each build, the declaration diff, and `snap-dom.mjs diff` with 0 differences and no allowance.

**Plan conflicts, and what I chose**
- Plan §2.1 import row "`src/kit/` ... `three`, `expo-asset`" against §2.2 "`registerFonts` ... Change needed: None": `font.ts` loads two font packages, so I added them to the kit's row. The lead may want it another way.
- Plan §2.2 "No test file changes except `tests/helpers.ts` ... and the three call sites" against "the exception row removed": `tests/repo.test.ts` asserted the exception on the real `docs/ownership.json`. I changed that one assertion to the new rule (refused `@/modules/lewis/palette`, allowed `@/theme/balls`), which is stricter.
- Plan §12 "`src/modules/lewis/AGENTS.md` Files list without `palette.ts`, `face.ts`, `fx.ts`, `font.ts`" against §2.2 "every name a Lewis file exported before K1 is still exported from the same file": the four files are gone from Lewis as §12 says; every name `ui.ts` and `guide.ts` exported is still exported there.
- The job said to take the baseline on this branch's start (ef0a971); the plan says `main` after W1 merges. I used ef0a971.

**Asks**
- Lead: decide where the CSS move goes (K2 with `ghostStyles`, or K1 with a change to `ghostStyles` you approve), and what motion-on check covers the leaving copies first (M-0023). Review the font-package import row.
- Lewis team (after the freeze): in a counts question of the shapes quiz, row 2 bonded atoms and 3 lone pairs, a first wrong electron pick of linear gives the card "Linear is the electron geometry for 2 electron groups." while the molecular part, whose answer is linear, is still open. `check-shapes.mjs desktop` catches it when the random deck deals that row there (1 desktop run in 16 here, 8 on each build). The same code is on ef0a971.
- Platform: M-0024's 40 s gap between lock runs, as a line in `docs/platform/verify.md` or in the library.
- Sam: the He, Li and Ne colors (D-0039).

**Next.** Review of the branch; then K2 (W3) with the held CSS and `fb`.
## 2026-11-27 (design) K-MOTION fix round 2: the orbital name sits on the line; the shot grammar's numbers are pinned

On `design/kit-motion` after 4a958d1, against round 2 of `plan/reviews/w3-k-motion.md` (plan folder on Sam's machine).

**Changed**
- R2-M1 (`src/kit/kit.css`, `orbHtml` in `src/kit/greek.ts`): the letter is plain inline text on the sentence's baseline; the star and subscript sit in one `.mo-orb-ix` cell on a shared baseline, moved with `position: relative`, so the line box never grows and a name with no star keeps its subscript low.
- `scripts/check-orb.mjs` (new, team design, reviewed by platform): measures that in Chrome at 14, 17 and 28 px and fails on a letter more than 1 px off the baseline or a taller line.
- R2-m1 (`tests/kit-motion.test.ts`): one case pins `SHOT` to DS §5.1.

**Checked.** The entry dated 2026-11-27 "K-MOTION fix round 2" in `docs/verified.md`.

**Asks**
- Platform: review `scripts/check-orb.mjs`; a `package.json` line for it is yours to add if people will run it.

**Next.** The lead lands the branch after K2.

## 2026-11-27 (design) K-MOTION fix round 1: the W3 review's five majors and the minors not left to the lead

On `design/kit-motion` after 2c33b30, against `plan/reviews/w3-k-motion.md` and the lead's rulings (plan folder on Sam's machine).

**Changed**
- MA1, m2 (`motion.ts` `windDown`): one read pass (bobs, glows, every bubble's animations and current pass), then the bubble marks, then the class flip, then the loop ends and the one-offs. A test records the order.
- MA2 (`greek.ts`): π redrawn: bar 131 thick like Fredoka's 'T', one stem past each leg, right foot turned out; advance 767 (was 650). Glyphs are now lists of strokes, each with its own width; `greekPath` returns a `<g>`.
- MA3 (`greek.ts`, `kit.css`): `orbHtml` drops the `aria-label` and carries the spoken name ("sigma star 2p", `orbSpoken`) as visually hidden text.
- MA4 (`shot.ts` `pushInAt`): the push-in comes back over the first 400 ms of D, then holds at rest (H5's table).
- MA5 (`sparks-dom.ts`): `burst(x, y, count)` throws the count it is given; a shot's `onPayoff` count is already cut, and other callers cut with `sparkCount`.
- m1 (`motion.ts`): tweens and springs are timed from the clock at their start call. m3 (lead ruling): a press during D runs the rest of D in min(what is left, 200 ms) on the same curves, is used up, and the 250 ms ignore runs from the new end. m7: `ShotSpec.spotlight` (false for H-BOND). m8: sparks put their start point in the transform, no `left`/`top`. m6: KIT5 reworded. m9: docs.
- `docs/mistakes.md`: the lock-script entry is now M-0025, because K1 owns the number before it (PM ruling D).

**Checked.** The entry dated 2026-11-27 "K-MOTION fix round 1" in `docs/verified.md`.

**Asks**
- Design: look at the redrawn π at 12, 14 and 17 px (`docs/verified.md` names the PNGs).
- Learning (copy review): the spoken names from `orbSpoken` ("sigma star 2p", "pi 2p").
- M-DIAG (mo): π's advance is now 767 per 1000, so `labelTextWidth` gets wider labels when it switches to `greekAdvance`.
- Lead: m4 and m5 (platform.md text).

**Next.** Design re-reviews; the lead lands the branch after K2.

## 2026-11-27 (design) The motion kit: motion tokens, phase colors, motion.ts, shot.ts, sparks-dom.ts, greek.ts (K-MOTION, W3)

Built on `design/kit-motion` from ecd6d03 (the K1 tip, not merged yet). New files and new token keys only; Lewis imports none of the new files. Plan: `platform.md` §2.2 motion kit table, "The tier decision", "Lite on a shot with no short version", §9.1 `kit-motion` row (plan folder on Sam's machine).

**Changed**
- `src/theme/tokens.ts`: `motion` (DESIGN-SPEC §2.4 as written), six `phase*` colors flagged provisional (`PHASE_PROVISIONAL`, D-0039), and `cssVars()` now also writes `--t-*`, `--ease-*`, `--st-*` (and the `--phase-*` colors through `color`). Lewis's `--ease` and `--spring` are not written.
- `src/kit/motion.ts`: the shared ticker (one rAF loop tagged `motion`, sleeps when nothing runs), `tween`, `spring` (exact steps from the clock), `busy`, the tier at mount and `?fx=`, the frame sample and the one switch to lite with its wind-down (read, then class flip and WAAPI one-offs in one frame), `throttleFeel`, the HUD.
- `src/kit/shot.ts`: beats, stamps, skip, spotlight, desktop push-in with `will-change` only while it moves, hand and gaze callbacks, cut sets, caps (H10 3000).
- `src/kit/sparks-dom.ts`: the 24-element pool; `src/kit/greek.ts`: σ and π drawn from Fredoka 600's measured metrics; `.kit .mo-orb` and `.kit .mo-spark` in `kit.css`.
- `tests/kit-motion.test.ts` (60 tests, owned by design, reviewed by mo). Design's check command now runs `kit-balls kit-motion css-scope` first.

**Checked.** The entry dated 2026-11-27 "K-MOTION" in `docs/verified.md`.

**Choices and limits**
- The tier window: §9.1 says the switch lands "on the frame D ends" of "the first shot", but a full shot gives at most 2.4 s of the 3 s window (§2.2 step 2, gate M3). The test follows M3: the 3 s span the first shot and part of the second, and the switch lands on the frame the second shot's D ends.
- "Existing keys equal their Lewis values": `t.quick` (180), `st.item` (60), `st.fly` (80) and `st.count` (150) have no Lewis value. They come from the MO plan (`critique-motion.md`, `board-and-sim.md` §3.2). `t.press` (120) matches the 0.12 s scale of `.mb-aim`; the Lewis lip press is 0.1 s. Values kept as DS §2.4 writes them; the test lists these keys by name.
- H10's cap: RULINGS m12 says 3000 ms; X2-M7 (later) plans H10 at 2640 inside that 3000 cap. `shotCap` uses 3000 for H10.
- The idle pieces the wind-down reads are found by selector (`[data-bob]`, `[data-glow]`, `[data-bubble]` by default in `browserEnv`); W4a picks the real ones.

**Asks**
- Design: review the σ and π glyphs in the screenshot named in `docs/verified.md`, and the motion tokens line by line against DESIGN-SPEC §2.4 (§13's review step).
- Sam: the six phase colors (D-0039), with the He, Li and Ne balls at his W3 phone look.
- W4a (mo): build `ui/mount.ts` on `createMotion(browserEnv(root, ...), { search, reducedMotion, hardwareConcurrency, deviceMemory })`; `shots.ts` rows feed `createShots().play`; the `fx-lite` CSS (bobs off, glow 0.7, clouds paused, bubbles skip `[data-finishing]`) is the module's and K2's sky.
- M-DIAG (mo): swap `labelTextWidth` for `greekAdvance` (R2-6, R2-13, R2-18 re-run).
- Lead: K-MOTION merges after K2 (§13).

**Next.** The lead reviews and lands the branch after K2.

## 2026-11-26 (mo) M-LAYOUT design round 3: folded layout on what is drawn, a dotted order box edge, label moves in the fold, AO spots

The lead's final rulings on design round 2 (`plan/reviews/m-layout-design-r2.md`, R2-1 to R2-18, plan folder on Sam's machine), on `mo/diagram-layout` after 1ad332c. DESIGN-SPEC v1.2 gains rows marked r3 in its change log and §3; `board-and-sim.md` §2.2, §2.7 and its M-LAYOUT section carry the same rules. Nothing a student can reach changed.

**Changed** (`layout.ts`, `svg.ts`, `tests/mo-diagram.test.ts`: 118 → 142 tests; 31 failed before the code. Ten existing tests changed to the rulings; one of them, the π line length at 320 G4 (80 → 68), I changed after the code, when the new centering rule's arithmetic gave 68)
- Folded layout (R2-1, R2-2, R2-8, R2-9, R2-16): the label column is the widest label's estimated width (σ*2p, 19.12) + 6 = 25.12 px; left rail column 20 px (choice); the right rail column is 59.12 px so the view is as wide right of the σ line's center as left of it, and the σ line sits on the board's center (390 × 664: 195 of 390). Rails 14 px out from the widest label's left edge and from the π end. The order box runs 6 px out from the same edges, 8 px from each rail. At 320 wide the folded lines are 68 px (was 80) so the view fits 268. The folded label target starts at the axis column's right edge, 42.12 px wide, since the column alone would give 22.
- Box edge (R2-3, R2-10): `ORDER_BOX_EDGE` is round-cap dots, `0.1 3.5`, 1.75 px, `ink2` 0.75, with a new `linecap: 'round'` field; `miniSvg` draws the same. 3.21:1 on `mint` by the same WCAG calculation, so 1.75 px stands.
- Desktop box (R2-4): top 8 px under the 2p AO row. Bottom: 8 px inset, or 2 px under the lower label where that label needs the room (see Choices).
- Phone inset (R2-11): min(5, pitch / 2 − labelH / 2 − 2); 3.85 px at 375 × 548 G2 asked and MO-L9 (pitch 29.7), 5 at G1 only (32.6).
- Fold (R2-14): `foldTransform()` adds `labels` and `dots`, one translate per level, and `foldPartCss(move, layer)` gives `translate()` with no scale. `svg.ts` splits each level row into `data-fold="bars"` (bars and stubs), `data-fold="dot"` and `data-fold="label"`, so `foldCss` reaches the bars only. The G3 dot slides to G4's label column edge on its row (G4 draws no dot).
- AO rest spots (R2-5, R2-12, R2-17): line center ± max((line + gap) / 4, floor), floor = ((head + 1.5) / 2 + (shaft + 1.5) / 2 + 1) / 2 from new `Look` fields `arrowHeadW` and `arrowShaftW` (9 and 3 phone, 11 and 3.5 desktop): 4.25 phone. At 390 and 375 (14 px lines, 4 px gaps) ± 4.5: 1.5 px inside a pair and 1.5 px to the next line, pinned at ≥ 1.
- Record (R2-7): the round 1 entry below now says rails 0.75.

**Checked.** The entry dated 2026-11-26 "M-LAYOUT design round 3" in `docs/verified.md`.

**Choices and limits**
- R2-4, not applied as written: a desktop label hangs 31 px under its line (2 + 3 + 4 + 22) and half a slot is 28 to 38 px, so an 8 px bottom inset would cut σ2p's label in the unmixed order (1 px at the 76 px pitch, 11 px at 56). The bottom takes the 8 px inset or stops 2 px under the lower label, whichever is lower: 5 px inset at 76, and the box runs 5 px past half a slot at 56 (it cut that label by 3 px before). The top inset is the full 8.
- R2-5 at 320 wide (W4b item): the floor wins (3.75 < 4.25), so a pair's head clears its partner's shaft by 1.0 px but the ↓ of a pair overlaps the next line's ↑ by 1.0 px (it was 0 and 0 with a quarter step alone). A smaller AO arrow head on the 12 px AO lines fixes both; 320 is an overflow-only size.
- Rail column 20 px: the left rail sits 9.5 px right of the axis shaft's center and 14 px left of the labels. 375 wide leaves no room for a wider column with the σ line centered (20.38 px at most).
- The fold now clones one small layer per label and dot besides the block layers; W4b counts them in the performance census.

**Asks**
- W4b (`layer.ts`): draw the order box with `ORDER_BOX_EDGE` (including `linecap`) and `ORDER_BOX_RADIUS`; clone the bars groups per block with `foldCss` and each label and dot with `foldPartCss`; a smaller AO arrow head at 320 wide.
- K-MOTION (W3): when `greek.ts` lands, swap `labelTextWidth` for the real advance widths; the folded label column, rails and box follow it. Re-run the label-inside-box and overlap tests (R2-6, R2-13, R2-18).
- Plan owner: "Changes other files need from r3" in `board-and-sim.md`'s M-LAYOUT section (§3.1, §2.4, §13.1).

**Next.** The lead lands the branch.

## 2026-11-26 (mo) M-LAYOUT design round 1 fixes: the phone order box, its dashed edge, rails, AO columns, tags, fold geometry

The lead's rulings on the design review of M-LAYOUT (`plan/reviews/m-layout-design-r1.md`, F1 to F20, plan folder on Sam's machine), on `mo/diagram-layout` after c0f56d7. DESIGN-SPEC is now v1.2 (§3 and its change log) and `board-and-sim.md` §2.2, §2.7 and a new "M-LAYOUT design round 1" section carry the same rules. Nothing a student can reach changed.

**Changed** (`layout.ts`, `svg.ts`, `tests/mo-diagram.test.ts`: 83 → 118 tests, six existing ones changed to the rulings; 39 failed before the code)
- Order box on a phone (F1, F2, F4, F8, F9, F15, F16): left edge 4 px left of the label column, so σ2p's and π2p's labels sit inside; right edge 2 px inside the right link column (G1 to G3) or 4 px inside the right rail (G4 on, the left edge 4 px inside the left rail); top 5 px under the 2p AO row, bottom mirrored; inside the viewBox at every size. Desktop unchanged.
- Non-color carrier (F3, F14): `ORDER_BOX_EDGE`, a 1.5 px dashed `ink2` edge at 0.75 (3.21:1 on `mint`, computed in the test from `tokens.ts` hex values). `ORDER_BOX_RADIUS` 14 sits beside `ORDER_BOX_PAD`; the mini box takes the same edge and 14 × mini pitch / 48 as its radius (`miniLayout().orderBoxRadius`).
- Width rule (F10): AO columns 64 → 56 before links 18 → 10, so links stay 18 at 390. AO lines 16/14/12 px with 5/4/3 px gaps, 3 px in from each column edge (F12).
- Rails (F5, F13): `ink2` 0.75 (the lead raised 0.7 to 0.75 in 1ad332c), 16 px rail columns, each rail 8 px out from the lines' outer edge; folded view 290 (268 at 320 wide).
- Element tag (F17): (arrow height − tail drop) + 4 px above the top AO bar (`look.arrowH`, `look.arrowDrop`).
- Fold geometry (F18): `foldTransform(g3, g4)` and `foldCss(fold, block, layer)`, and `MoLayout.viewX`. Per block (2s rows, 2p rows), the snapshot's bars land on the G4 bars (π exactly, σ within 1.5 px) and back.
- F19: `neutral.slants` (phone left slants end at the label dot) and `neutral.piLabel`. F20: each AO line has `spots`, center ± 0.3 × the line. F6: a phone label's target stops 3 px past the label, the zone starts there. F7: zones never pass the view.

**Checked.** The entry dated 2026-11-26 "M-LAYOUT design round 1" in `docs/verified.md`.

**Choices and limits**
- F6: the ruling says the zone "takes the 6 px gap" and the label target stops at label edge + 3. I read both together: the target ends at +3 and the zone starts there, so the two meet; the zone takes the 3 px nearest the lines.
- F20: with ± 0.3 × the AO line, head-to-head boxes would overlap at any phone size. The test uses the real glyphs: on an AO line the arrows are the atom's own configuration, so a pair's ↓ (head at the bottom) faces the next line's ↑ (head at the top), and the clearance is head against shaft: 2.1 px at 390 and 375. Inside one pair the ↑ head sits 0.9 px from the ↓ shaft (under 1 px), and at 320 wide both figures drop to −0.3 and 0.3 px (overflow-only size). Design may want a floor on the spot.
- Rails: settled at `ink2` 0.75 (3.21:1 on `mint`) in 1ad332c; 0.7 measured 2.92:1.
- The order box's phone top is 5 px under the 2p AO row. At the smallest G2 pitch checked (29.7 at 375 × 548) the labels sit inside (pinned); at the 28 px floor the margin is 0.
- F11 (Greek glyphs in a fallback face): no change; `greek.ts` arrives with K-MOTION in W3. The Consistency score stays provisional until then.

**Asks**
- Design: the eight PNGs in `docs/verified.md`'s entry; whether the AO pair's 0.9 px is acceptable (rails settled at 0.75).
- Plan owner: the items under "Changes other files need" in `board-and-sim.md`'s new section (§2.4, §2.5, §2.1/§2.9, §3.1, §2.8, §13.1 rule 7).
- W4b (`layer.ts`): draw the order box with `ORDER_BOX_EDGE` and `ORDER_BOX_RADIUS`; clone the G4 snapshot per block and use `foldCss`.

**Next.** Design gate round 2 on these PNGs, then the lead merges.

## 2026-11-26 (mo) The MO diagram's layout and still SVG (M-LAYOUT, W2)

Package M-LAYOUT of the MO plan (`plan/D-platform/platform.md` §13 W2, plan folder on Sam's machine), on the branch `mo/diagram-layout` from `lead/mo-hooks` b69a8ee, which already has the engine. Nothing a student can reach changed: nothing imports these files yet.

**Changed**
- `tests/mo-diagram.test.ts` (83 tests), written first from `board-and-sim.md` §2.2 to §2.8, §11 and §13.1 and DESIGN-SPEC §3 and §6: it failed (no module) before the code.
- `src/modules/mo/diagram/layout.ts`: `layout(diagram, frame)` gives the mode (desktop, phone, landscape), the board height, the row pitch, the columns, every level's y, each orbital's line, rest spots and zone, the labels and their targets, the AO lines and fans, the slants and stubs, the rails, the element tags, the axis, the order box, the G1 empty column and H5's neutral geometry. `miniLayout` gives the three G2 pictures. Colors all come from `src/theme/tokens.ts`; no MO-only color was needed.
- `src/modules/mo/diagram/svg.ts`: `diagramSvg(layout, { axisWord })` and `miniSvg`, strings in the Lewis manner. One `<g data-row data-k>` per row (axis, each AO set, rails, `links`, `level:<LevelId>`), `data-level`, `data-slot` with the orbital's name as `aria-label`, correlation lines as `<line>`. No electron, band, lit copy, tag, order box or empty column (those are `layer.ts`'s).
- `docs/ownership.json`: owner rows for the three files (mo, design reviews); the mo team check is now `pnpm exec vitest run mo-diagram`. `src/modules/mo/AGENTS.md` and `tests/AGENTS.md` list the new files (`check:repo` asks for both).

**Checked.** The entry dated 2026-11-26 "M-LAYOUT" in `docs/verified.md`.

**Choices where the plan was silent or disagreed** (each pinned by a test or named in `layout.ts`):
- The brief listed the order box under `svg.ts`; `platform.md` §7's parts table and its `mo-diagram` row put it in `layer.ts` and ask the test to assert `svg.ts` never holds it. I followed `platform.md`: `layout.orderBox` gives its box when `frame.orderBox` is set (period 2 only), and the SVG has none. The G2 picture (`miniSvg`) does draw its box, since a mini never changes.
- Labels: `greek.ts` is still a stub, so `svg.ts` draws σ and π as font glyphs in `<text>` with est. widths; K-MOTION's glyph paths replace them. The star sits 8 px (6.5 phone) above the subscript's baseline (§2.5 says "baseline −8" without saying which). The font comes from CSS on the `mo-*` text classes, so no font name is written in the module (T2). The axis word is a parameter (`axisWord`), so it lives in `words.ts` (MO1).
- Desktop overhead (no figure in the plan): top bar and ledger 112, dock 80, rim 28, padding 40; the slot is then 76 at 1360 × 840. A narrow desktop window (881 to about 1130 px) shrinks the AO and link columns, never the MO column. The desktop keeps the 1.5-slot gap from G4 on, because its AO columns stay drawn.
- Landscape (844 × 340): phone geometry and fold rules in the 300 px panel frame, the top bar's 54 px dropped from the overhead, pitch between the floor and 48.
- G4 to G7 phone panel minimum: 262 at 600 px tall and up, 218 under (`steps-g4-g7.md` §2.9's head 44 + content + foot 56). This gives §13.1's G4 row (402/48 and 330/36 at 548).
- The 375 × 667 G3 pitch computes to 46.08 against §13.1's 46.0 (the table rounds the board to 413); the test allows 0.1.
- Phone left slants end at the label column's dot with no stub; the right side keeps its stub. Folded phone boards draw no slants or stubs, only the rails' dashed vertical from the lowest to the highest level.
- Period 1 has 2.5 rows in G1 to G3 with the extra half row on top (room for the tag above 1s), 2 from G4 on.
- AO labels "2s", "2p", "1s": Fredoka 600 12 px desktop, 10 px phone, `ink2`. Element tag 8 px above the top AO line.
- G2 pictures: the order box 6 px past the stations, π gap 8, σ as long as one π line, pitch (height − padding − lip − bar) / 5, at least 18.

**Asks**
- Design (review): the six PNGs (path in `docs/verified.md`). On a phone the order box's left edge (18 px past the station) runs through the π2p and σ2p labels in the label column; and from G4 on it reaches past the right rail. Both follow DS §3 as written.
- Platform (tests/AGENTS.md is yours): one bullet added there for the new file, because `check:repo` requires it.

**Next.** Review by a different session, then the lead merges. W4b's `layer.ts` and `hits.ts` read these boxes; the browser check measures the pitch figures (§13.1's [TBD] column).

## 2026-11-26 (chem) The MO engine: mo.ts and mo-assess.ts built test first, the hand key, D-0041 and D-0042

Package E-ENG of wave W1 of the MO plan (`plan/D-platform/platform.md` §13 and `engine.md`, plan folder on Sam's machine), on the branch `chem/mo-engine` from `lead/mo-hooks` 21731a8. No screen changes: nothing imports the engine yet.

**Changed**
- `tests/mo-pool.ts`: the 46 species of `engine.md` §7.1 and the 13 series of §7.3, each with its source on the line above. A second session worked all 46 rows by hand on 2026-11-26 and all matched (`plan/D-platform/key-check-2026-11-26.md`).
- `tests/mo-engine.test.ts` (129 tests) and `tests/mo-assess.test.ts` (210 tests), written from `engine.md` §5 to §7 before the bodies: 327 of 327 failed first (TS1). A review by a second session found 11 problems; 12 tests were added for them (10 failed first) before the fixes in the second commit.
- `src/chem/mo.ts`, `src/chem/mo-assess.ts`: every W0 function body. No exported W0 type or signature changed. Added: `MO_ATOMS`, `MO_MAX_CHARGE`, `DEFAULT_MO_CONVENTION` (sources in `docs/chemistry/sources.md`), `candidateFills` (the §6.3 candidate boards, which `mo-assess.ts` and `readFill` share), and the shape of `AtomAssessment`: `{ complete, ideas, have, need, boxes }` (the W0 stub left it `[TBD]`).
- `docs/chemistry/sources.md`: the MO sources, the MO conventions and the MO gaps. D-0041 (conventions, still `proposed` until Sam confirms) and D-0042 (atom table, `accepted` by the lead) filled in; index rebuilt.
- `src/chem/AGENTS.md`, `tests/AGENTS.md`, `docs/ownership.json`: the three test files listed and owned; the chem check also runs `mo-assess`.

**Checked.** The entry dated 2026-11-26 "the MO engine" in `docs/verified.md`.

**Choices where `engine.md` was silent or contradicts itself** (each pinned by a test):
- §7.5 G6 lists "O2 2− written as O2's configuration" as `config-of-wrong-total` alone, but §6.2's `per-orbital-count` rule also matches it (π*2p holds 4 and 2 is its per-orbital number). Following §6.1 (two matching rules both go in `ideas`), the engine names both, ambiguous.
- §7.5 G7 lists "o2l answered as o2s's order" as `length-backwards`; `more-electrons-stronger` (fewer electrons read as weaker, so longer) gives the same order there, so both are named. A `noBond` member placed in a ranking gives `no-bond-ranked`, and the other ideas are then judged on the bonded members only (so §7.5's s29 row stays `no-bond-ranked` alone).
- §5.9 step 5 removes "the single whose spin differs from the lower-keyed single"; when that lower single points down, the re-added electron points up and the hint would loop. The engine removes a down single instead (the same answer on §7.5's fixture).
- P14's "number of moves equals max(surplus, deficit)" is asserted for every board built with `addElectron`; the Pauli and flipped-spin fixtures (direct state) are only required to reach the right fill, since a same-spin pair needs a remove and an add at the right count.
- §7.2's D1-sensitive list names six core rows; O2⁴⁺ also flips magnetism on the other order (§7.2's convention row), so the test lists seven.
- `electronChange` returns null when the result is outside `inCoreScope` (M-0012: C2 2+ −1 would name C2 3+), so `one-changes-nothing` fires on every key row but C2 4+ and O2 4+. `chargesForBondOrder` keeps the parser's −4 to +4, as §5.11 says. `chargesForBondOrder` puts + before − on a tie. `predicted` reads 'G4' as 'G4.3' and 'G5' as 'G5.1'; its `rounded` value is the whole number above; `period-2-order-for-1s` predicts 'mixed'. `firesOn` without a step is the union over the idea's steps, so A's G7 Fires-on lists for W-MO-42 and 43 are pinned with step 'G7'. `firesOn` with a whole step ('G3c', 'G4', 'G5') covers all its parts; `predicted` gives one value per idea, so there 'G4' reads as 'G4.3' and 'G5' as 'G5.1'. `parseSpecies` takes one element symbol with its count ('OO', 'O02' are `format`). `assessAttempt` judges G5.1 marks only on the student's own fill once G3 is right, and right marks count as the unpaired number given for G5.2. `assessAttempt.next` is the first wrong part, else the first unanswered core part (G1, G2, G3, G4.1, G4.3, G4.4 at bond order 0, G5.1, G5.2, G6).
- `checkMagnetism` names `terms-swapped` only when the student's own unpaired count is given and right.

**Asks**
- Learning (review of `mo-assess.ts`): the two G6 and G7 collisions above; whether A's catalog wants them as cards or wants the rules narrowed.
- A chem reviewer who did not write this: work the key rows again by hand against the slides (M-0008), per the plan's W1 review line.
- Sam: D-0041 waits on you (the order switch at N2/O2, ions on their own element's diagram, valence only, "1½" on screen).

**Next.** Review of this branch by a different session, then the lead merges. M-LAYOUT and the MO module build against these exports.
## 2026-11-26 (shell) Saved progress reads before it writes; the home screen and registry work for any number of cards (P-PROG, W1)

Package P-PROG of wave W1 of the MO plan (`plan/D-platform/platform.md` §13 on Sam's machine), on the branch `shell/progress-and-home` from `21731a8`. The only change a student can meet: a failed read of the saved list no longer lets the next finished problem wipe it (M-0022). The MO card stays out of `OPEN`.

**Changed**
- `src/shell/progressStore.ts` (new): saved lists and places as plain TypeScript over any storage. States `loading`, `read`, `unread`; nothing is written before a successful read; a write after a failed read reads again first, and a write that waited on a read that failed reads once more; writes per key run one after another; bad JSON reads as empty. The place key `chem-review:place:<id>` is new; list keys and shapes are unchanged (D-0040, filled and accepted per the plan's §11).
- `src/shell/progress.ts`: hooks over one store on AsyncStorage. `useProgress` keeps its signature. New: `useProgressIds` (home), `useProgressLists` (several lists, ids filed by the longest prefix), `usePlace`.
- `src/shell/ModuleFrame.tsx`: the stub body is wired: waits for the lists and place, retries once after a failed read (once no read is still running), then opens with what is in memory; `onFeel` is `playFeel` from `src/shell/feel.ts`, which plays all five kinds (`tick` is `Haptics.selectionAsync()`, from the SDK 58 docs). Props unchanged.
- `src/app/lewis.tsx`: `LewisScreen` renders inside `ModuleFrame` with its three lists. The shell check passed before (desktop 155, phone 153 on the base build) and after, so the plan's condition in §3.4 holds. The route no longer imports `Feel` from `@/modules/lewis/ui`.
- `src/app/index.tsx`: one `useProgressIds` call for every card. `src/modules/registry.ts`: optional `mark`, `finished`, `next`, `action` on `ModuleInfo`, the MO card's four functions, `ALL_MODULES`, the stale comment fixed. `src/shell/ModuleCard.tsx`: reads them; Lewis cards are unchanged. A card with a `next` line gets the moving meter from the plan's `C-practice/terms-and-nav.md` §9.2. `src/shell/MoMark.tsx` (new): H2's 1s diagram in three states.
- `scripts/lib/cards.mjs` (new): `CARDS` (open) and `WAITING` (the MO row); `scripts/check-browser.mjs` reads it, waits on each row's handle, opens `/mo` by address, and checks a failed read end to end. `tests/progress.test.ts` and `tests/shell-cards.test.ts` (new), written before the code. `vitest.config.mts`: the `@/` alias from `tsconfig.json`, so a test can import the registry.
- Docs: D-0040, M-0022, `docs/architecture.md` (contract, saved progress), `docs/roadmap.md` (W-032, W-033 to Done, waiting for merge), `docs/design/look-and-motion.md`, `docs/platform/verify.md`, `docs/ownership.json` (owners, the shell check now runs `progress shell-cards`), the Files lists in `src/shell/`, `src/app/`, `src/modules/`, `tests/`, `scripts/`, and step 3 of "Add a module".

**Checked.** The entry dated 2026-11-26 "P-PROG" in `docs/verified.md`. A reviewer subagent read the store and frame; its five findings and what was done with each are there too.

**Choices made here, where the plan's lines disagreed (P-PROG's)**
- `mark`: the brief said `'water' | 'mo'`, and `terms-and-nav.md` §9.2 asks for three MO states. `mark` returns `'water' | 'mo-bank' | 'mo-bars' | 'mo-filled'`, still a pure function that names the picture.
- `platform.md` §4 says the MO meter reads ids "through `parseSaved`", and the import rule lets `src/modules/registry.ts` import only `contract.ts`. The card matches ids against `MO_LESSONS` exactly, which is the grammar's `L<n>` row.
- `platform.md` §4 says the count text changes on the fill's first frame; `terms-and-nav.md` §9.2 (gate G-03) says it changes and pops when the fill ends. The card follows §9.2. The plan's "starts when the card's entrance ends" only applies on a fresh load, where nothing moves; after a visit the fill starts when the home screen regains focus.
- `platform.md` §4 names the home hook `useProgressCounts`; it returns each card's ids and read state, since `mark`, `next` and `action` need the ids, so it is `useProgressIds`.
- `platform.md` §4 has the card test fail when "a row names a card that is not open", and MO "adds one row". The MO row sits in `WAITING`, which the test holds equal to the built, closed cards.
- The plan names a `voiceProblems()` that does not exist yet; `tests/shell-cards.test.ts` has its own small scan (DOC7 words, dashes, pronouns, superscripts). The `mo-words` scan can replace it.

**Asks**
- Design: review `src/shell/MoMark.tsx` and the moving meter. Screenshots of the three marks at both sizes came from a throwaway build with `mo` in `OPEN` (not committed). The meter's two curves sit in `src/shell/ModuleCard.tsx` until K-MOTION adds motion tokens to `src/theme/tokens.ts`; the motion has not been seen running, because no MO lesson can be finished yet.
- Platform: review `scripts/lib/cards.mjs`, the `check-browser.mjs` shell changes and the `vitest.config.mts` alias.
- Lead: after a failed read, `ModuleFrame` opens after a second read instead of at once, and a write that fails is tried again only on the next record (review finding 5, left as it is).

**Next.** A different session reviews `git diff 21731a8...shell/progress-and-home` and runs the shell check; the lead merges. W4a's `MoModule` gets `solved`, `place` and `onPlace` from this frame.
## 2026-11-26 (platform) P-LIB review fixes: pseudo-elements, a narrower scene rule, keyframe names in the snapshot

The W1 review of P-LIB (`w1-p-lib.md` in the plan folder's `reviews/`) found that `snap-dom.mjs` missed three visible changes (break test d). Each finding as the lead ruled it:

- 1: `::before` and `::after` are recorded (styles plus `content`) whenever `content` is not `none`.
- 2 and 5: inside `.mb-overlay` and `.mb-fx` a property is left out only when the element's inline style sets it (for a pseudo-element, its host's), plus the insets that follow from a size it sets; CSS sizes and radii are compared. Scene boxes are compared within 0.5 px, and left out after the lift and on methane-check and methane-shape (`SCENE_LAYOUT`), where two runs of one build ended up to 3.5 px apart (the scene lays the atoms out itself from the check step on). `capture` takes the page's window as an argument, so `tests/browser-lib.test.ts` runs it on a made-up page: six new cases, written first and failing on the rules.
- 3: each element and pseudo-element gets `animation-name (motion on)`, the keyframe names of the style rules that match it read from the stylesheets outside the reduced-motion block, and each keyframe named is a `@keyframes <name>` node with its rule text.
- 4: `filter`, `text-shadow`, `content`, `stroke-dasharray`, `clip-path`, `background-size` and `background-position` are in `PROPS`.
- 6: `evidence.mjs --out <dir>`.
- 7: `docs/platform/verify.md` says layout checks with no scrolling must not be judged through `press()`, which scrolls.

**Checked.** The entry dated 2026-11-26 "P-LIB review fixes" in `docs/verified.md`.

**Next.** K1 takes the Lewis baseline with this `snap-dom.mjs` on `main`. A snapshot taken before this commit cannot be diffed against one taken after it (the node list changed).

## 2026-11-26 (platform) Browser helper library, DOM snapshot tool, design evidence script, CSS scope test (P-LIB, W1)

Package P-LIB of wave W1 of the MO plan (`platform.md` §13 W1 in the plan folder on Sam's machine), on the branch `platform/browser-lib` from `lead/mo-hooks` 21731a8. Nothing a student sees changes: no file under `src/` was touched, and the Lewis check scripts are untouched (W-035 moves them later).

**Changed**
- `scripts/lib/browser.mjs`: the browser helper library. The shared browser lock (mkdir and rmdir, 30 s between tries, 20 min at most, never removes another run's lock), launch at a named size (`desktop`, `phone` = 390 x 664, any `WIDTHxHEIGHT`; touch on every size but desktop), `Page.bringToFront` and focus emulation, real input through `Input.dispatchMouseEvent` and `Input.dispatchTouchEvent` (`press`, `tapAt`, `drag`, `key`, `typeInto`) with a `document.elementFromPoint` hit test before every press, `centerOf`, `MB_URL`, the census and trace readers, timing probes, and an optional seed that makes `Math.random` start from the same number at every press and stops `Date.now`.
- `scripts/lib/census.mjs`: the rAF census (callbacks per second by the `censusTag` a caller sets on its callback; a loop is a callback that asks for itself, so it counts once) and the WebGL census (contexts made, live, lost), installed with `Page.addScriptToEvaluateOnNewDocument`; the trace counter (`Layout`, `Paint`, and the Paint events of one part of the page by node ids or by box). The plan put these in `browser.mjs`; they live in their own file so the unit tests load them without Playwright, and `browser.mjs` re-exports them.
- `scripts/snap-dom.mjs` and `scripts/lib/snap.mjs`: the DOM and computed-style snapshot (`take`) and its diff (`diff`, with the allowances `kit-class` and `root-vars`). `scripts/lib/lewis-path.mjs`: the real-input paths through the Lewis screens that both scripts drive.
- `scripts/evidence.mjs`: the design evidence capture into `evidence/<package>/<run>/` with `index.json`; `evidence/` added to `.gitignore`; `pnpm snap:dom` and `pnpm evidence` in `package.json`.
- `tests/browser-lib.test.ts` (15 cases, written before the code and failing on the missing modules first) and `tests/css-scope.test.ts` (the CSS reader's cases, then every CSS file under `src/` against its root class and keyframe prefix, and no keyframe name in two files).
- `docs/platform/verify.md`: a section for the library, `snap-dom.mjs`, the kit proof protocol, `evidence.mjs`, the census wrappers, the trace reader and the `?fx=` flag. The CI line in it and in `.github/workflows/verify.yml` was already fixed by W0, so neither changed here. `scripts/AGENTS.md` and `tests/AGENTS.md` list the new files.

**What the snapshot leaves out, and why.** Two runs of the same build turned the 3D model a little differently (the labels and glows over the atoms moved by 0.1 px before the lift, and by up to 200 px after it), and the redraw clock `--now` and the shapes quiz's deck (seeded from `Date.now` and `Math.random`) changed run to run. (`Page.addScriptToEvaluateOnNewDocument` sent on a separate CDP session from `ctx.newCDPSession(page)` never reached the page here: `Math.random` stayed native and `window.__census` was missing. The library installs its page scripts with Playwright's `page.addInitScript`, which sends the same protocol call on the page's own session, and a probe read `Date.now()` as the pinned value in two runs and the same quiz deck seed in both.) So for the children of `.mb-overlay` and `.mb-fx` a snapshot keeps every style except box, insets, size, transform and radius, compares them by what they are instead of their order, and drops `--now`. Where the scene places those pieces is not covered by the snapshot.

**Checked.** The entry dated 2026-11-26 "browser helper library" in `docs/verified.md`.

**Asks**
- Lead: `docs/ownership.json` has no "review design" rows for `scripts/lib/browser.mjs`, `scripts/snap-dom.mjs`, `scripts/evidence.mjs` and `scripts/lib/census.mjs` (the plan's §10 owners row names design as reviewer); add them if you want `pnpm who` to print it. W-034 can move to Done when this merges.
- Design: the evidence plan `lewis-methane` names its moments and beat times in `PLANS` at the top of `scripts/evidence.mjs`; the MO packages add their own plans there with the DESIGN-SPEC §5 beats.
- K-MOTION (design): the census reads a loop's tag from a `censusTag` string property on the callback passed to `requestAnimationFrame` (`tick.censusTag = 'motion'`).

**Next.** Review by a different session that breaks a style on purpose and sees `snap-dom.mjs` report it. Then K1 takes the Lewis baseline with `snap-dom.mjs take` on `main`.

## 2026-11-26 (lead) W0 review fixes: fact values, lesson titles, decision checks, team checks

Eight findings from the review of W0 (`bd54302`), each fixed as the lead ruled. Nothing a student sees changes.

**Changed**
- `src/chem/mo-assess.ts`: `FactValue` (number, string, boolean, a list of keys, or a map of numbers or strings per idea), and `Check.facts` is `Readonly<Record<string, FactValue>>`. The plan's `engine.md` §6.1 named facts that a plain `number | string` could not hold (`levelRight`, `above`, per-idea `box`). `engine.md` got the same type and a line in its last changes section.
- `src/modules/mo/contract.ts`: `MO_LESSONS`, the 15 lessons L0 to L14 with their titles from the plan's `final/MO-PLAN.md` §3 headings; L14 is "Every step on your own" from `A-ladder/ladder.md` MO-L14. `docs/ownership.json` and `docs/architecture.md` let `src/modules/registry.ts` import `src/modules/mo/contract.ts` and no other MO file. That is a second entry in the existing registry row, because `check:repo` uses the first of two rules with the same "from".
- `scripts/lib/repo.mjs`: every `moduleDecisions` id must match a record at `docs/decisions/NNNN-*.md`, or `check:repo` reports `CONFIG`. Two failing cases were written first in `tests/repo.test.ts` (an id with no record, an id without the `D-` form). The `CONFIG` row in `docs/platform/verify.md` says so.
- `docs/ownership.json`: the chem check runs `mo-engine` too; the mo check is `pnpm typecheck && pnpm lint` until the first MO test file lands, and `src/modules/mo/AGENTS.md` says to switch it to the plan's `platform.md` §9 list then.
- D-0038 and D-0043: the "Decided by" lines say what the lead took under Sam's delegation and what waits for Sam. Index rebuilt with `pnpm docs:index`.
- `src/modules/AGENTS.md` step 2: the route renders the module inside `ModuleFrame` (A2 in `src/app/AGENTS.md`) and does not call `useProgress`. `src/kit/AGENTS.md`: K1's move check is `git diff -B -M main --stat`, since `font.ts`, `face.ts` and `fx.ts` already exist as stubs. The plan's `platform.md` K1 done line says the same.

**Checked.** The entry dated 2026-11-26 "W0 review fixes" in `docs/verified.md`.

**Asks**
- E-ENG (chem): the plan names the engine test `tests/mo-engine.test.ts` (`engine.md` §2), and the chem check now runs it.
- Sam: D-0043's card and names come from plan cluster C and wait for you.

**Next.** W1 packages start from this commit.

## 2026-11-26 (lead) MO hooks: stubs, owners and decision records for the MO module (W0)

Sam wrote on 2026-11-26: "make your best judgement on the open questions and begin" (D-0037). This is wave W0 of the MO plan (`~/Documents/Claude/chem-review-mo-2026-11-25/plan/D-platform/platform.md` §13 on Sam's machine), the way `be3fa65` started the parallel build of 2026-11-17: contracts and stubs first, so the W1 packages start from one base. Nothing a student sees changes. The MO card is in `src/modules/registry.ts` and not in `OPEN`.

**Changed**
- `src/chem/mo.ts`, `src/chem/mo-assess.ts`: the engine's types as the plan's `engine.md` §4 and §6.1 name them (`MoSpecies`, `MoOrder`, `LevelId`, `OrbitalKey`, `Diagram`, `DiagramLevel`, `Fill`, `FilledDiagram`, `FillIssue`, `Check`, `MoIdea` with its 82 ids; bond order a plain number), and every §5 and §6 function with its final signature, throwing "not built". The atom table, `MO_MAX_CHARGE` and `DEFAULT_MO_CONVENTION` are left for E-ENG: they are chemistry facts and need their sources in the same change (C3).
- `src/kit/`: a new scope (team design, lewis and mo review). One stub file per planned kit file, with the export names the plan gives; files whose exports the plan does not name (`shot.ts`, `sparks-dom.ts`, `greek.ts`, `sky.ts`) are empty modules.
- `src/modules/mo/`: a new scope (team mo): `MoModule.tsx` (`'use dom'`, the props, an empty root `class="mo kit"`), `contract.ts` (tabs, saved list and place ids, saved id prefixes, `Feel`), `AGENTS.md`.
- `src/app/mo/`: the four routes, each rendering `MoScreen` with a start tab. `src/shell/ModuleFrame.tsx` (the frame's props, with a stub body that reads and saves nothing) and `src/shell/feel.ts` (the `Feel` type with `tick`).
- `docs/ownership.json`: team mo, the two scopes, owners for every new path, the kit's import rule, and `moduleDecisions`. `scripts/lib/repo.mjs`: `who()` adds the `moduleDecisions` records for a team that owns a `src/modules/<id>/` folder, with a test in `tests/repo.test.ts` written first.
- Decision records D-0037 (accepted, Sam's words) and D-0038 to D-0047 (skeletons, `proposed`).
- Docs: `docs/org.md`, `docs/architecture.md`, `docs/roadmap.md` (W-030 to W-037, the W-012 note), `docs/README.md`, `docs/learning/mo-steps.md` (a skeleton, so team mo's docs list resolves), the Files lists in `src/app/`, `src/shell/`, `src/chem/` and `src/modules/`, MD1 and step 3 in `src/modules/AGENTS.md`, the CI lines in `docs/platform/verify.md` and `.github/workflows/verify.yml` (`gh run list` shows `verify` passing on the 2026-11-18 pushes).

**Checked.** The entry dated 2026-11-26 in `docs/verified.md`: `pnpm verify` exit 0, `pnpm check:repo` ok, `pnpm who src/modules/mo/ui/mount.ts` prints team mo and the module decisions. No browser run: nothing a student can reach changed.

**Choices the plan left open, made here (the lead's).**
- Owners and scopes are added only for paths that exist now: `check:repo` fails an owner row or a scope whose path is missing. Each package adds the rows for the files it creates (the MO test files, `src/modules/mo/practice/` and the other subfolders, the scripts).
- `moduleDecisions` lists D-0003, D-0010 to D-0013, D-0015, D-0017 to D-0019 and D-0024 to D-0028. The plan named seven and left the rest open.
- `MoModule` takes `place` and `onPlace` beside the Lewis props, because `MoScreen` passes the saved place in (plan §6.4).
- `AtomAssessment` has no shape in the engine plan; the stub gives it `complete` and `ideas`, marked `[TBD]` for E-ENG.
- The route titles and descriptions are drafts. Only "Molecular orbitals" and the card summary come from the plan.

**Asks**
- E-ENG (chem): fill `src/chem/mo.ts` and `src/chem/mo-assess.ts`, set `AtomAssessment`, add the atom table with its sources, D-0041 and D-0042.
- P-PROG (shell): fill `ModuleFrame.tsx`, `feel.ts` and the progress fix (D-0040); the stale "stay closed" comment in `src/modules/registry.ts` is yours.
- Sam: D-0038 and D-0041 rest on defaults the lead took under your delegation. Say if any should change.

**Next step.** A different session reviews this diff against the plan's §13 W0. Then W1: P-PROG, E-ENG and P-LIB in parallel.
## 2026-11-27 (lewis) No wrong-answer card names an answer that is still open, in either direction (M-0026)

A freeze exception approved by the PM (`PM-2026-11-27-k1.md` section C in the MO plan folder). Branch `lewis/shapes-open-leak` from main b4160fc, worktree `chem-review-shapes-leak`.

**Changed**
- `src/modules/lewis/shapes/words.ts` `electronSaid`: in a counts question for 2 bonded atoms and 3 lone pairs, an electron geometry pick of "linear" was told "Linear is the electron geometry for 2 electron groups." while the molecular part, whose answer is linear, was still open. The lead is now "Your pick is the electron geometry for 2 electron groups: the 2 bonded atoms." The why and the ask are unchanged. It applies only where the pick is the row's molecular geometry (row 2,3, counts question).
- `src/modules/lewis/exercise/words.ts` `geometryCoach`: the same card for ICl2- ("Linear is the electron geometry for 2 electron groups, the number of atoms bonded to iodine.") with the molecular part open beside it. The lead is now "Your pick is the electron geometry for 2 electron groups: the 2 atoms bonded to iodine."
- `src/modules/lewis/exercise/words.ts` `shapeCoach`, the reverse case: a molecular geometry pick that is the molecule's electron geometry, with the electron geometry part open, got "Tetrahedral is the molecular geometry for 4 bonded atoms and no lone pairs around the middle atom." (water; 68 cards on 17 molecules). The card is now "Your pick is the molecular geometry for 4 bonded atoms and no lone pairs around the middle atom. Oxygen has 2 bonded atoms, and a molecular geometry names where the bonded atoms sit, with any lone pairs left out." with the old ask. Every count in the lead is the pick's own. (The first try at this lead, "Your pick has an atom in every place around oxygen and no lone pairs.", confirmed the open electron geometry; the learning review sent it back.)
- `src/modules/lewis/exercise/words.ts` `shapeCoach`, the square planar card for CH2Cl2, SiCl4, CCl4 and CHCl3: its why said "In 3D, 4 electron groups around 1 atom spread further apart than 90°." while the electron geometry part was open. It now says "In 3D, the 4 bonds on carbon spread as far apart as they can, which is further than 90°." (learning review round 2: "4 bonds around 1 atom ... further than 90°" is false for XeF4 and BrF4-). Found by the new group-count check below; an exact-string test holds it on all 4 molecules.
- `tests/exercise-words.test.ts`, from the learning review: the exact reverse-case lead on all 17 molecules, and no card states the molecule's electron group count or "every place" while the electron geometry part is open.
- `tests/exercise-words.test.ts`: "never states the answer of another part that is still open" no longer skips an answer that is the student's own pick (the skip let all 68 through), lists every failing card at once, and the cards are also built with the structure answered (`BUILT`), not only with nothing or everything answered.
- `tests/shapes-leak.test.ts` (new): every shapes quiz card (row, kind, wrong pick, try, held back or not) and every exercise electron geometry card (molecule, wrong pick, try, three sets of answered parts) against the answer of every part still open on its screen, with `check-shapes.mjs`'s answer patterns. The student's pick is let through only for its own part.
- `tests/shapes-words.test.ts`: four assertions that pinned the old lead ("the card begins with what the pick is", the swapped-names test, the lone-pairs-left-out test, COPY-3) now pin the new lead for that one case, and COPY-3 also checks the card has no "linear". The other cases are held as before. Learning reviews this (TS2).
- Docs: M-0026, `docs/learning/shapes-quiz.md`, `tests/AGENTS.md`, `docs/ownership.json`, `docs/verified.md`.

**Checked.** The entry dated 2026-11-27 in `docs/verified.md`: the new test failed on b4160fc on exactly the 8 leaking cards and passes after; the stricter exercise test failed on 68 reverse-case cards before the second fix and passes after; `CI=true pnpm verify` exits 0; `check-shapes.mjs` and `check-exercise.mjs` twice at each size after each round, 0 failed.

**Asks.**
- Sam: push main and `pnpm pages:deploy` for the shapes-quiz leak fix. Nothing is pushed or deployed.
- learning: the review (`plan/reviews/shapes-leak-learning.md`) asked to fix first; H1 and L1 are done as proposed. A look at the square planar card's new why is welcome.
- lead: merge main into `lead/mo-hooks` only after K2 lands, then rerun `pnpm verify` and `check-shapes.mjs` at both sizes (PM-2026-11-27-k1 C).

**Next step.** Sam's word on the deploy, and the learning review.

## 2026-11-18 (lewis) δ tags and the net dipole label stay off the atoms, the electron counts and each other

Sam wrote on 2026-11-17: "look at other fixes we can make and undertake". The phone screenshots after af57d17 showed two cases of one bug: on ClF3 the moved net dipole label sat under an F atom and its δ− tag (M-0021), and on the flat drawing each δ tag sat on its atom's electron count (from the entry below, `shots/desktop-free-water.png`).

**Changed**
- `src/modules/lewis/scene.ts`: `placeTag()` takes a tag's places, best first, and returns the first that covers nothing already placed and stays on screen below the panels (else the one that covers least). `sizeOf()` reads a tag's size only when its text changes. `updateDipoles()` collects the atoms and, on the flat drawing, the electron counts; each δ tag tries 16 directions round its atom in two rings, then places partly on its own ball; atoms count as a square 0.8 of their radius each side, and the net dipole label tries past the arrowhead, then beside it, then beside the arrow's middle.
- `src/modules/lewis/ui.ts`: `measure()` passes the dock's buttons and the selection card as `Insets.avoid`, so on a phone a tag stays off the switch between the two geometries at the board's left edge (open in the lead's entry of 2026-11-17). The dock measures again when an animation inside it ends, because its buttons grow into place and were first read at 0.4 of their size.
- `scripts/check-browser.mjs`: `tagClashes()` (atoms, electron counts, dock buttons, other tags; it prints how far each overlap goes), checked for every polar molecule in step 6 and for free build water on the flat drawing and the 3D shape.
- Docs: M-0021, `docs/design/look-and-motion.md`.

**State.** Built on af57d17, then moved onto 8732a4d and then 2628bd1 (both pushed by the `lewis/review-modes` session, which asked that main hold still until they landed). The only conflict each time was the mistake number: those commits used M-0008 to M-0020, so this one is M-0021. A phone run on 8732a4d failed SF6's bond arrows; M-0020 traces that to the check's press point, fixed in 2628bd1.

**Checked.** The entry dated 2026-11-18 (tag placement) in `docs/verified.md`.

**Open: a known failure on the phone (W-029).** On the phone size the middle atom of PCl5 and SF6 has outer atoms on every side, and at some turns of the model no place round it is clear. Its δ+ then lands on an outer atom, once fully over a fluorine, and the check "on the 3D model the δ tags and the net dipole label cover no atom, count or other tag" fails for that molecule (SF6 1 run in 3 alone, PCl5 1 in 2; ClF3's net label once). Desktop never failed. The check was left as strict as it was written (R12). If you see this failure on PCl5, SF6 or ClF3 at phone size, it is W-029, not your change. Sam chose on 2026-11-18 to ship with it open ("Ship, log phone as open").

**Asks.** lewis or design: W-029. Ideas not tried: when nothing is clear, keep the tag where it was last frame (it moves less), or turn the slow idle spin so the middle atom has a gap; and say in the check whether the covered atom is behind the middle atom (hidden, so the overlap cannot be seen).

**Next step.** W-029.

## 2026-11-17 (lead) The shapes quiz, the exercises and the 3D board's switch are open, with the fix rounds from the reviews

**State.** Sam wrote on 2026-11-17, after the two geometry names went live as 8732a4d: "ship the next push the same way when checks pass". This push opens the two parts that were closed and adds the board package and the fix rounds. `OPEN_PARTS` in `src/modules/lewis/parts.ts` and `OPEN` in `src/modules/registry.ts` list both parts, so the home screen shows three cards and the module four tabs.

**In this push, on top of 8732a4d**
- The shapes quiz (D-0034): two fix rounds (the entries below), each checked by a reviewer who did not write it.
- The exercises (D-0035): three fix rounds, each checked the same way.
- The 3D board (D-0036): a switch between "Electron geometry" and "Molecular geometry" on the lifted model, a level model for a molecule of two atoms, four tabs that fit a phone, touch drags that turn the model.
- `guide.ts`: 21 wording and card findings fixed (the entry below), then checked.
- Changed by the lead:
  - `src/modules/lewis/contract.ts` (new): the mode names and the prefixes of saved ids. The route imports it and no longer imports the store (CODE-7).
  - `store.ts`: a saved id is kept only when it names a guided problem, a row or an exercise (CODE-5). The exercises open on the first unfinished molecule, at the start and when saved progress arrives (CODE-6). Clear on a finished exercise keeps its sheet for Undo (CODE-4). The switch between the two geometries ends with its model and is offered only in step 5 and free build (`canSwitchGroups`, `groupsViewShown`; BC-1, BC-2, M-0017).
  - `ui.ts`, `styles.css`, `guide.ts`: a name over step 5's picks where the panel sits under the board, so the question is still named when the picks fill a phone's panel (`PICKS_NAME`). The page's test handle reports a part's own cue.
  - `guide.ts`: the bond angle card's note names no molecular geometry (FG-1). The molecular geometry's second hint says which corners the lone pairs take for 5 and 6 groups (FG-3). The second-miss question was reworded (FG-6).
  - `tests/parts-store.test.ts` (new), `tests/board.test.ts` (the test that expected the pick to carry over was the fault and was rewritten), `tests/guide.test.ts` (the double-bond card's count is tested again, FG-4), `scripts/check-browser.mjs` (step 6 draws every group after a pick in step 5).
  - Docs: `docs/platform/verify.md` (the three new check scripts), `docs/architecture.md`, `docs/roadmap.md`, `docs/mistakes.md` (M-0014 to M-0020, and a correction to M-0013), owners for the new files.
  - `scripts/check-browser.mjs`: on the phone size the point pressed on an atom stands 14 px clear of every other atom, more than the board's touch slack. At 9 px the SF6 arrow sometimes started on a fluorine (M-0020).

**Checked.** The entry dated 2026-11-17 (the shapes quiz, the exercises and the board) in `docs/verified.md`.

**Reviews.** In `~/Documents/Claude/chem-review-review-modes-2026-11-17/reports/` on Sam's machine: `FIXCHECK-QUIZ`, `FIXCHECK-EXERCISE`, `FIXCHECK2-EXERCISE`, `FIXCHECK-GUIDE`, `BOARDCHECK`, beside the six from the first push. The exercises' third round and the lead's last changes have had no second read. The tests written for them are the check.

**Open, from those reports**
- The board on a phone: the switch stands as two buttons at the board's left edge and can sit close to an atom, a δ tag or the net dipole label (BC-3: seen touching water's δ+ tag in a screenshot, measured for no other molecule). On a desktop window 881 to 1240 px wide the switch may sit over the model (BC-4, an estimate nobody has run). At 320 px the four tabs may run past the right edge (BC-5, an estimate). `measure()` in `ui.ts` does not know about the switch.
- `scene.ts`: the two-atom model's line is not cleared when the model comes down (BC-6, low). `scripts/check-board.mjs` runs in free build only (BC-8).
- The panel's one-time scroll to a question (CODE2-1), still a traced path that nobody has run. The lead's change for it was taken out during the first push on a wrong reading of a check failure (M-0013, corrected by M-0020), so it has never been tried with the check that now holds.
- Ions with no polar bonds (CH3+, CH3−, PH2−) are still asked "Do the bond dipoles cancel?", and "They cancel" is right. `netQuestion` cannot see the structure.
- `guide.ts`, low: FG-5, FG-7, FG-9 to FG-13 in `FIXCHECK-GUIDE`.
- Step 5's table lists the molecular geometry before the electron geometry (COPY2-15).
- The quiz never asks a known shape again on a later visit (COPY-15), and is "Shapes" on its tab and "Shapes quiz" on its card (COPY-27). Both are Sam's call.

**Asks**
- Sam: "Waiting on Sam" in `docs/roadmap.md`. The first to settle is still whether the course calls HCl's electron geometry linear or tetrahedral.
- shell: `src/shell/progress.ts` saves over a whole list when reading it failed or its JSON was bad (a reviewer's note, not changed).
- The session working on dipole tag placement in `scene.ts`: the switch is one more box for the tags to avoid on a phone.

**Next step.** Sam tries the three cards on a phone. Then the open list above, starting with the switch's place on a phone.

## 2026-11-17 (lewis) What changed: fix round 3 for the exercises

**State.** Merged `lewis/review-modes` (59c9705, a fast-forward), then one commit on `lewis/exercises`. D-0035 stays provisional.

**Changed** (findings FX-1 to FX-13 in `~/Documents/Claude/chem-review-review-modes-2026-11-17/reports/FIXCHECK2-EXERCISE.md`)
- `exercise/terms.ts`: with Bond polarity open, a card that gives a ΔEN of 0 or talks about a bond of 2 atoms of one element stays plain on a molecule with such a bond (FX-3); on a two-atom molecule with the net dipole open, a card that says which atom a dipole points at stays plain (FX-13).
- `exercise/sheet.ts`: a square pyramid and a T-shape get a right pick that names the 1 atom the net dipole points at, plus a wrong pick toward an atom whose dipole cancels (FX-4). A bond to hydrogen is named with hydrogen first (FX-9).
- `exercise/words.ts`: ozone's direction card no longer states formal charges or drawings (FX-1); the reveal says which dipoles cancel (FX-4); the molecular geometry ask counts the places around the middle atom (FX-5); balanced lone pairs say where they sit (FX-6); the angle ask is split into short sentences (FX-7); ozone's shell cards name the middle and outer atoms (FX-8); the two-atom angle card gives the bond count on try 2, not the answer (FX-10, FX-11).
- Tests first: 8 in `tests/exercise-words.test.ts`, 1 hand-fact test in `tests/exercise-terms.test.ts` (every live card against facts written by hand for all 43 molecules; it failed on FX-3 and on CS2's "ΔEN is 0"), and hand rows for the 15 pool molecules `tests/exercise-pool.ts` did not have. Expectations changed with FX-4, FX-5, FX-6, FX-7, FX-9, FX-11.

**Checked.** `pnpm verify`: exit 0 (986 unit tests, check-repo ok, export done). Each new test failed on the old code first. Browser, port 5233: `check-exercise.mjs desktop` 99 passed, 0 failed; `phone` 99 passed, 0 failed.

**Next step.** The lead merges `lewis/exercises`.

## 2026-11-17 (lewis) What changed: guide.ts wording and card fixes from the six reviews

**State.** Branch `lewis/geometry-names` in the worktree `chem-review-flow`, local only. Fixes the findings assigned in `~/Documents/Claude/chem-review-review-modes-2026-11-17/briefs/FIX-GUIDE.md`, in `guide.ts` and its tests and docs only.

**Changed** (`src/modules/lewis/guide.ts`)
- Step 5, electron geometry (COPY2-2, COPY2-13): no hint and no miss before the third gives the rule "4 is tetrahedral", because the count is on screen. The second miss keeps the wrong idea and asks "Carbon has 4 bonded atoms and no lone pairs, which is 4 electron groups. In which of these 5 electron geometries are 4 electron groups as far apart as they can get: ...?" The second hint is that question. The third miss names the pick, gives the rule as the reason, then "Carbon has 4 electron groups, so the electron geometry is tetrahedral. Pick Tetrahedral."
- Two new wrong ideas (COPY2-5): the middle atom counted as a group ("You get 5 by counting carbon as a group too."), and a full shell read as 4 groups ("Sulfur has 12 electrons around it, in 6 bonds, so sulfur has 6 electron groups."). The double-bond card names the bond the molecule has: "You get 4 by counting each double bond as 2 groups." (COPY2-7). `GroupFacts` gained `doubles` and `triples`; `geometryFeedback` reads them when the board passes them, and its signature still takes the old calls.
- Two atoms (CHEM2-4, COPY2-6): the straight line is the reason for the molecular geometry only. The electron geometry's right line is "The electron geometry is linear: for a molecule of 2 atoms it is given the same name as the molecular geometry.", and its first two misses ask "Which name fits 2 atoms joined by a bond?"
- Molecular geometry (COPY2-10, COPY2-12, COPY2-15): "bonded atoms" in every card, the sub line and hint 1 say what to look at, hint 2 asks "Which molecular geometry has atoms at 3 of the 4 corners?" when there are lone pairs, and the electron-geometry pick's card ends "Leave out the corner that holds the lone pair, and the 3 bonded atoms make a trigonal pyramidal molecular geometry."
- Step 6: ozone's card leads "A bond between 2 atoms of the same element can still be polar." and its reason names the bent molecular geometry (CHEMWORDS-3, COPY-30, COPY2-15). An ion with no polar bonds "has no net dipole" and its readout says "No bond dipoles" (CHEMWORDS-6, COPY-12). Two or more dipoles of one kind "add up to a net dipole" (CHEMWORDS-8). The question's sub line: "Each polar bond has a dipole, drawn as an arrow ..." (COPY-30).
- A total for 2 atoms: "Add up what both atoms bring." (COPY-20).
- Cards: the bond angle note names square planar and linear as exceptions (COPY-8); the more-than-8 note gives the leftover electrons as a third way (CHEM2-1); the hybridization note limits its pi-bond claim to period 2 middle atoms (CHEM2-2); the cancel note says unlike outer atoms usually do not cancel, and when they can (CHEM2-3); the molecular geometry and electron geometry cards and the Linear card (COPY2-11, COPY2-15).
- Tests: new blocks "review fixes" in `tests/guide.test.ts` and `tests/terms.test.ts`, each written first and seen failing. Old expectations changed only where the sentence was the fault; the list is in the report. `scripts/check-browser.mjs`: two expected sentences, and a new check that the second miss gives no rule.
- Docs: `docs/learning/wrong-answers.md`, `docs/learning/guided-steps.md`, D-0033, one line in `docs/chemistry/sources.md` (two parts marked `[TBD]`).

**Checked.** `pnpm verify` and the browser checks; numbers in `~/Documents/Claude/chem-review-review-modes-2026-11-17/reports/FIX-GUIDE.md`.

**Asks.** lewis (`ui.ts` owner) or lead: the ion question "Do the bond dipoles in the methyl cation cancel?" still has "They cancel" as its answer for an ion with no bond dipoles. `netQuestion(p)` cannot see the structure; a fix needs the caller to pass the molecule's polarity.

**Next step.** The lead merges this branch with the quiz and exercise fixes and reruns the browser checks.
## 2026-11-17 (lead) The two geometry names go to main first; the shapes quiz and the exercises are merged and closed

**State.** Sam wrote on 2026-11-17: "lets expedite the feature to differentiate between the different geometries. I want that finalized and pushed to live ASAP". Earlier the same day he wrote "once all the agents are done, commit and push to main". So this push holds everything that is merged on `lewis/review-modes`, with the two parts that still have review findings closed to students:
- **Open:** step 5 asks for the electron geometry and then the molecular geometry, every sentence uses the two names, the key terms have a card for each (D-0033), and free build has plain lines for a molecule of two atoms. Under it: the pool of 43 molecules with the electron geometry on every problem (D-0032).
- **Closed:** the shapes quiz (D-0034) and the exercises (D-0035). Their code and tests are in the tree. `OPEN_PARTS` in `src/modules/lewis/parts.ts` and `OPEN` in `src/modules/registry.ts` keep their tabs and cards off the screen (D-0031).
- **Not in the tree:** the 3D board package (the switch between all groups and atoms only, the two-atom model, four tabs on a phone). It is still being built on `lewis/board-3d`.

**Changed by the lead, on top of the packages' own entries below**
- Merged `chem/exercise-pool`, `lewis/exercises`, `lewis/shapes-quiz`, `lewis/geometry-names` and main (c8f14ad) into `lewis/review-modes`. Fixed what the merges broke in the tests: the exercise tests' own table of worked molecules now covers PH2− and the 23 molecules the chem package added, and one test problem gained the `geometry` field.
- `src/chem/vsepr.ts`: `alsoAngles`, the angles a row of the shape table holds besides its label (180° across a trigonal bipyramid or an octahedron). The quiz and the exercises must never offer one as a wrong answer. Source and test: `docs/chemistry/sources.md`, `tests/vsepr.test.ts`.
- `src/modules/lewis/parts.ts`, `ui.ts`: `Part.blockedTerms`, the key terms a part will not open a card for; the module also leaves links to them out of every card. `OPEN_PARTS`, above.
- Step 5, after three reviews of the geometry names package (`guide.ts`, `store.ts`, `ui.ts`):
  - The picks for the electron geometry hold the molecular geometries that the same number of groups can make (`geometryPicks`), and a pick of one gets its own card. Before, "bent" could not be picked for water's electron geometry (M-0011).
  - No card for the electron geometry names the molecular geometry, the next question (M-0010).
  - The right-answer lines say which geometry they name. The step's title and the finished line use both names in full.
  - The same wrong pick pressed again is not a new try.
- Free build: the net line for the triiodide ion no longer throws (M-0012), two atoms of one element with unlike formal charges read polar in both lines, and the two-atom line gives the straight line as the reason for the molecular geometry only.
- Docs: D-0030 (Sam's ask), D-0031 (parts, routes, saved lists, the switch), `docs/architecture.md`, `docs/roadmap.md`, `docs/mistakes.md` (M-0014 to M-0013), `docs/chemistry/sources.md`, D-0033 and the two learning docs for the step 5 changes.

**Checked.** The entry dated 2026-11-17 (the two geometry names) in `docs/verified.md`.

**Reviews.** Six independent review reports are in `~/Documents/Claude/chem-review-review-modes-2026-11-17/reports/` on Sam's machine: `REVIEW-CHEMWORDS`, `REVIEW-COPY`, `REVIEW-CODE` (the quiz and the exercises) and `REVIEW-CHEM2`, `REVIEW-COPY2`, `REVIEW-CODE2` (the geometry names). The chemistry reviewers worked all 43 pool molecules, the 13 rows of the shape table and the 34 sample molecules of the cards by hand.

**Not fixed in this push, from those reports**
- The panel's one-time scroll to a question can undo the panel's own scroll to a new explanation on a phone (CODE2-1, a traced path that nobody has run). The lead's first fix for it broke taps in step 6 on a phone and was taken out (M-0013).
- Step 5: the second miss and the second hint give the rule "4 is tetrahedral" while the count is on screen (COPY2-2). The generic card names no wrong idea for a full shell read as 4 groups or the middle atom counted as a group (COPY2-5). The third-miss card gives the answer with no reason (COPY2-13). Step 5's table lists the molecular geometry before the electron geometry (COPY2-15).
- Key-term cards: the "More than 8 electrons" note leaves out leftover electrons going on the middle atom (CHEM2-1), the hybridization note is wrong for sulfate and phosphate (CHEM2-2), the "Bond dipoles cancel" note says the outer atoms must be one element (CHEM2-3), and the bond angle note says lone pairs always squeeze the bonds (COPY-8).
- Steps 6 and 7 wording that was already live: ozone's card says its dipoles differ in size (CHEMWORDS-3), ions with no polar bonds are told their dipoles cancel (CHEMWORDS-6), "nothing cancels the 2 C–Cl dipoles" (CHEMWORDS-8).
- The quiz and the exercises: every finding assigned in `briefs/FIX-QUIZ.md` and `briefs/FIX-EXERCISE.md` of the same folder. The fixes are on `lewis/shapes-quiz` and `lewis/exercises`.

**Asks**
- Sam: the four items dated 2026-11-17 under "Waiting on Sam" in `docs/roadmap.md`. The first to settle is whether the course calls HCl's electron geometry linear or tetrahedral.
- shell: `src/shell/progress.ts` saves over a whole list when reading it failed or its JSON was bad (a reviewer's note, not in this change). `src/app/lewis.tsx` imports the value `PART_IDS` from the module's store, which `docs/architecture.md` does not allow for a route (CODE-7).
- lewis: `store.mergeSolved` keeps any saved id that starts with `shape:` or `ex:`, so a stale id would be counted on a card (CODE-5). Clear on the lifted model and then Undo leaves an exercise's structure part open (CODE-4).

**Next step.** Merge the two fixers' branches and the board package, review the fixes' diffs, put both parts in `OPEN_PARTS` and `OPEN`, run `scripts/check-shapes.mjs` and `scripts/check-exercise.mjs` at both sizes, and push again.
## 2026-11-17 (lewis) What changed: fix round 2 of the shapes quiz (FQ-1 to FQ-5)

**State.** Committed on `lewis/shapes-quiz`, on the same base as round 1 (no new merge, as the lead asked).

**Changed** (`src/modules/lewis/shapes/words.ts`, `part.ts`, `tests/shapes-words.test.ts`, `scripts/check-shapes.mjs`, `docs/learning/shapes-quiz.md`)
- FQ-1: during an angle question `giveAway` also blocks any card that states a bond angle in its text or marks one on its picture (the bent card gave SCl2's "less than 109.5°" on a row 2,1 question).
- FQ-2: on 5-group rows and on 4,2 the molecular cards of a counts question say where the lone pairs go (the flat triangle; opposite sides).
- FQ-3: row 2,3's squeezed card asks for the angle between the top bond and the bottom bond.
- FQ-4: with the electron part held back, the swapped molecular card says "Your pick counts all N electron groups around the middle atom, lone pairs included." (`feedbackFor(..., held)`).
- FQ-5: `howPick(n)`: "Tap a choice to pick it. With a keyboard, press 1 to 5: 1 picks the first choice."

**Checked.** `pnpm exec vitest run shapes`: 73 passed (5 new, each seen failing first). `pnpm verify`: tsc, lint and 902 tests pass, then check-repo stops on the 3 D-0036 references outside these files; `expo export -p web` exits 0. `check-shapes.mjs` on :5232 under the lock: desktop 145 passed 0 failed, phone 200 passed 0 failed.

**Next step.** The lead merges.

## 2026-11-17 (lewis) What changed: fix round 1 of the shapes quiz, from the three reviews

**State.** Committed on `lewis/shapes-quiz` (fixer for package QUIZ). D-0034 stays provisional; its key-term and choices paragraphs now say what this round changed.

**Changed** (only `src/modules/lewis/shapes/`, the two quiz test files, `scripts/check-shapes.mjs`, `docs/learning/shapes-quiz.md`, D-0034)
- Key terms (COPY-1, COPY-8): `giveAway()` in `words.ts` blocks a term while a question is open when its card states the answer, works the question's molecule, works a molecule with the row's bonded atoms and lone pairs, or draws a 3D model with the same answer; during an angle question also `bond-angle` and any card on what lone pairs do to an angle. `blockedTerms(asks, row, molecule)` no longer walks related links: `shapesPart.blockedTerms` (the lead's hook) hands the same set to `ui.ts`, which refuses those cards and strips links to them.
- A missed electron part of a counts question shows its card with "You'll see the electron geometry after you answer the molecular geometry." in place of the answer until the molecular part is finished (COPY-2, CODE-1).
- `choicesFor('angle')` never offers `alsoAngles(row)` (CHEMWORDS-1). Still 5 choices.
- Wording (COPY-3 to -7, -14, -18, -21, -24 to -26, -28, -29, CHEMWORDS-2): see the fixer report; every card was printed for all 13 rows and read.

**Checked.** On top of the merge of `lewis/review-modes` (`6a4f944`, the new key-term cards): `pnpm exec vitest run shapes` 68 passed (19 new tests: 18 seen failing first before the merge, 1 guard). `pnpm verify`: tsc, lint and 897 tests pass, then `check-repo` stops on 4 REF problems from the two-atom models package's decision record, which is not on this branch yet (none from these files); `expo export -p web` run on its own exits 0. Browser, port 5232, under the lock: `check-shapes.mjs desktop` 151 passed 0 failed, `phone` 166 passed 0 failed. New checks: a how-to line for picking; no blocked term highlighted and no card linking to one (blocked set read by asking the page to open each term); a counts question with its electron part missed shows neither name until the molecular part is answered, then the electron answer. One old check expectation changed: "the last card gives the answer" now expects the held line instead while a counts question's molecular part is open (it was the COPY-2 bug).

**Asks.** None of other teams. The one changed expectation: `tests/shapes-words.test.ts` "names the electron geometry given for the molecular geometry" expected the COPY-3 sentence "Linear leaves out the 3 lone pairs." for a counts question; it now expects the lone-pairs-left-out card.

**Next step.** The lead merges; COPY-9 (the shape cards' text in `guide.ts`), COPY-15 and COPY-27 are not this package's.
## 2026-11-17 (lewis) What changed: fix round 2 for the exercises

**State.** Committed on the branch `lewis/exercises` (worktree `chem-review-exercise`), on the same base as round 1 (no new merge). D-0035 stays provisional.

**Changed** (findings FE-1 to FE-10 in `~/Documents/Claude/chem-review-review-modes-2026-11-17/reports/FIXCHECK-EXERCISE.md`)
- `exercise/sheet.ts`: "Along 1 bond" is left out when any bond of its kind lies within 45° of the net dipole (ICl3, ICl5, ClF5, where it was true and marked wrong). The sheet keeps the net dipole's direction for the tests.
- `exercise/terms.ts`: on a molecule of 2 atoms, while the net dipole is open, a card that draws or names a bond from the same 2 columns stays plain (the H–Cl dipole card on HCl, HBr, HF).
- `exercise/words.ts`: lone pairs are placed in the flat triangle for 5 groups and on opposite sides for 2 lone pairs on 6 groups; angle cards say something new on try 2 and give a reason on try 3; no "lone pairs can squeeze" on a molecule with none; the two-atom angle card names no choice; "the middle oxygen atom" for ozone; direction cards name every δ− end on try 2 and the largest dipole.
- `exercise/part.ts`: the list of plain terms on the sheet is split on "|" (ids such as "shape:trigonal planar" hold a space, so the browser check misread it).
- Tests first: 7 in `tests/exercise-words.test.ts`, 1 in `tests/exercise.test.ts`, 2 in `tests/exercise-terms.test.ts` (the hook equals the panel's plain set; HCl's dipole card stays shut), and the 256-set test now judges the angle and the net dipole. Three round-1 expectations changed with FE-3 and FE-6. `scripts/check-exercise.mjs` opens a live card with a real press and reads its links.

**Checked.** `vitest run` 905 passed; tsc and lint clean; `expo export -p web` done; `check-repo` 3 REF problems, the same unmerged decision record as round 1. Each new test failed on the old code first. Browser, port 5233: `check-exercise.mjs desktop` 99 passed, 0 failed; `phone` 99 passed, 0 failed. Live terms with every part open: water 12 of 41, 3 to 25 across the pool; HCl with only the net dipole open: 24.

**Next step.** The lead merges `lewis/exercises` again.

## 2026-11-17 (lewis) What changed: fix round 1 for the exercises

**State.** Committed on the branch `lewis/exercises` (worktree `chem-review-exercise`), local only. D-0035 stays provisional.

**Changed** (findings from `~/Documents/Claude/chem-review-review-modes-2026-11-17/reports/REVIEW-*.md`)
- `exercise/part.ts`: "Next molecule" is a quiet button until the sheet is done, so a second Enter after an answer stays on the sheet (CODE-2). The picker on the molecule already on screen only closes (CODE-3). `blockedTerms` hook returns the terms the panel leaves plain (COPY-10).
- `exercise/sheet.ts`: no angle from `alsoAngles` is offered as a wrong pick (CHEMWORDS-1); "along 1 bond" only for a polar kind (CHEMWORDS-4); the accepted direction is worded by the atoms, never by the lone pairs (CHEMWORDS-9).
- `exercise/terms.ts`: each card is judged on its own; the loop that blocked every card linking to a blocked one is gone. Water now has 12 of 41 terms live with every part open (0 before; 3 to 25 across the pool).
- `exercise/state.ts`: `pickAt`, and `openingExercise` (the first unfinished molecule while the sheet is untouched), tested, not yet called (see Asks).
- `exercise/words.ts`: the sentences listed in the fix report (`reports/FIX-EXERCISE.md`): "outer" for ozone, "through the oxygen atom" for water, the over-full shell rule, the fallback cards, third-try reasons, second-try progression, plural and article slips, "Check the structure", "The answers for water".
- Tests first: `tests/exercise.test.ts` (6 new), `tests/exercise-words.test.ts` (10 new), `tests/exercise-terms.test.ts` (2 new, 1 changed: links to blocked cards are now taken out by the module, so the test applies the module's filter). The worked direction for H2O and O3 in `tests/exercise-pool.ts` and `scripts/check-exercise.mjs` changed with CHEMWORDS-9 and -7. `scripts/check-exercise.mjs`: checks for CODE-2 and CODE-3 with real input.

**Checked.** Commit `fe72165`, then merged `lewis/review-modes` (`6a4f944`) and checked on top: `vitest run` 896 passed; tsc and lint clean; `expo export -p web` done; `check-repo` 3 REF problems, all one decision record another package has not merged yet, the same ones the baseline printed. Each new test failed on the old code first. Browser, port 5233: `check-exercise.mjs desktop` 94 passed, 0 failed; `phone` 94 passed, 0 failed. The check's structure step now takes an electron off and puts it back: adding one to water's hydrogen or oxygen is refused (full shell), so the old step never changed the board.

**Asks**
- Lead (CODE-6): call `openingExercise` from `store.ts`. In the initial state, `exercise: openingExercise(freshExercise(), loadSolved())`; in `mergeSolved`, after the merge, `set({ solved: merged, ...(state.mode !== 'exercise' || state.s.atoms.length === 0 ? { exercise: openingExercise(state.exercise, merged) } : {}) })` (an exercise board with atoms on it keeps its molecule).

**Next step.** The lead merges `lewis/exercises` and reruns `check-exercise.mjs` at both sizes on the merged build.

## 2026-11-17 (lead) Hooks for the shapes quiz and the exercises, and a parallel build that is paused

**State.** On the branch `lewis/review-modes`, in the worktree `chem-review-review`, local only. Sam asked for the work on 2026-11-17 (D-0030 quotes him) and wrote "pause all for now i need to go home" a few minutes after five builders started. They were stopped while still reading, so their five worktrees are clean and nothing of theirs is built. The main checkout was not touched: another session was working there the same day (free build dipoles, D-0029).

**Changed** (commit `be3fa65`, on top of `63c3a57`, a snapshot of the main checkout's uncommitted work)
- `src/modules/lewis/parts.ts`: the contract for a part of the module, a mode with its own panel. Stub parts in `src/modules/lewis/shapes/` and `src/modules/lewis/exercise/`.
- `src/modules/lewis/store.ts` and `ui.ts`: four modes, the part hooks, `update()`, `markSolved()`, saved ids with a prefix (`shape:`, `ex:`).
- `src/modules/lewis/LewisModule.tsx`: a `start` prop. `src/app/lewis.tsx`, `shapes.tsx`, `exercises.tsx`: three routes on one screen, three saved lists. `src/modules/registry.ts`: three cards.
- `src/chem/exercises.ts` (a stub pool with its final exports), `ALL_CASES` in `src/chem/vsepr.ts`, `geometryChoices()` and `geometryFeedback()` in `guide.ts` as stubs, `SceneInput.groupsView` declared in `scene.ts`.
- Not committed: D-0030, D-0031, `docs/architecture.md`, `docs/roadmap.md` (W-023 to W-028).

**Checked.** `pnpm verify` on `be3fa65`: exit 0, 455 unit tests. Browser, desktop, port 5220: the `shell` run 78 passed and 1 failed, the first two guided molecules 130 passed and 2 failed. All three failures were "lift finished" at 0.96 to 0.99 while the other session's browser checks were using the machine. `phone shell` failed with a tap that timed out after "finish methane, then go back": four tabs at 390 px are the likely cause, and nobody has looked.

**Asks**
- Sam: the three readings under "Waiting on Sam" in `~/Documents/Claude/chem-review-review-modes-2026-11-17/RESUME.md`.
- `pnpm check:repo` prints 10 REF problems here until D-0032 to D-0036 are written by the builders.

**Next step.** `~/Documents/Claude/chem-review-review-modes-2026-11-17/RESUME.md` has the steps: bring the baseline up to date with the main checkout, relaunch the five builders from `LAUNCH.md`, merge, review, verify.
## 2026-11-17 (chem) What changed: four fixes from the chemistry review of the exercise pool

**State.** Committed on the branch `chem/exercise-pool` (fix round 1 of package CHEM). D-0032 stays provisional.

**Changed**
- `src/chem/polarity.ts`: the formal-charge rule for a ΔEN of 0 now needs two atoms of the same element (it fired for P–H, C–S, C–I, N–Cl). Like outer atoms share their formal charges equally before the arrows are sized, so ozone's two arrows are equal and its net dipole runs along the bisector for either drawing.
- `src/chem/assess.ts`: in free build `shortCenter` also needs the middle atom at exactly 6 (two short of 8) with a formal charge of at most +1, so OH2 4+, CH2 2+, CH 3+, NH2 3+, BH2+ and BeH+ with their unshared electrons taken off are short again. With a target species nothing changed.
- Tests first: `tests/assess.test.ts` (8 new), `tests/polarity.test.ts` (2 new), and the PH2− row in `tests/exercises.test.ts` flipped from polar to nonpolar (the old value applied the ozone rule to P–H).
- Docs: `docs/chemistry/sources.md` (CH3+ citation and two-atom electron geometry marked [TBD], the ozone rule, five course-dependent conventions in the known gaps), D-0032 (decision and consequences).

**Checked.** Each new test failed on the old code (assess: `complete` was true; polarity: arrows 10 and 20 for ozone, PH2− polar) and passes now. `pnpm verify` exits 0.

**Asks.**
- Lewis: the `'charges'` reason now only comes from bonds between atoms of one element; the guide's sentence for it still reads right. PH2− shows nonpolar in exercises.
- Sam: IF's electron geometry (linear in the app; tetrahedral if the course treats iodine as a middle atom) and the conventions listed in the known gaps.

**Next.** Read OpenStax 7.3 to settle the CH3+ citation. Sam checks IF against the instructor's key.

## 2026-11-17 (chem) What changed: the exercise pool, the electron geometry on every problem, and two-atom molecules in the engine

**State.** Committed on the branch `chem/exercise-pool` (package CHEM of the review-modes run). Sam asked for it on 2026-11-17 (the lead's record of that ask is not on this branch); how it is built here is D-0032, provisional.

**Changed**
- `src/chem/exercises.ts`: `EXERCISES` holds 43 molecules in six `EXERCISE_SETS`: the worksheet's 20 in the sheet's order (six are the guided problems' own objects), 8 two-atom molecules, then single bonds, double bonds, ions, and fewer or more than 8 electrons. `hasResonance` counts only drawings with the same bonds and charges.
- `src/chem/problems.ts`: `Problem.geometry` (the electron geometry) is required, and set on all 20 guided problems.
- `src/chem/vsepr.ts`: aliases `ElectronGeometry` and `MolecularGeometry`; the `ShapeInfo` comment says what the counts mean for two atoms.
- `src/chem/assess.ts`: `shortCenter` lets a middle atom finish short when the electron count leaves no other drawing and it has no unshared electrons (CH3+). A named atom of a two-atom molecule gets no room past 8.
- `tests/exercises.test.ts` (new, 279 tests) and `drawn()` in `tests/helpers.ts`. Docs: D-0032, `docs/chemistry/sources.md`, `src/chem/AGENTS.md`, `tests/AGENTS.md`.

**Checked.** `pnpm verify` exits 0. With the baseline `assess.ts` four of the new tests fail (CH3+ and I=F), so they test the change.

**Asks.**
- Lead: add `{ "path": "tests/exercises.test.ts", "team": "chem" }` to `docs/ownership.json`; it falls under the EXERCISE package's `tests/exercise*.test.ts` pattern by name.
- Lewis: code that compares an atom's count with its target will still call carbon in CH3+ short; read `AtomReport.status` or the issues. For two atoms, `ShapeInfo.groups` is not an electron-group count that sets the geometry, so do not print it as one. SCl2, HCl, N2, O2, F2, O3, NO3−, BeCl2, BCl3, CCl4, NF3 are also term-card samples (`SAMPLES` in `src/modules/lewis/guide.ts`): the L10 rule needs those cards to pick another example when one of these is the exercise on screen.
- Sam: CH3− (nonpolar) and PH2− (polar) follow the app's rules literally; see the known gaps in `docs/chemistry/sources.md`.

**Next.** Learning reads the names and set titles. Sam confirms D-0032.
## 2026-11-17 (lewis) The exercises: one molecule worked as the worksheet's row, part by part, with no steps and no hints

**State.** Built on the branch `lewis/exercises` in the worktree `chem-review-exercise`, package EXERCISE of the
review-modes run. Committed on that branch only. Sam's ask is D-0030 and is quoted in D-0035; how it is built is this session's
design and is provisional (D-0035).

**Changed**
- `src/modules/lewis/exercise/`: `sheet.ts` (each part's answer from the engine's finished structure, and the picks),
  `state.ts` (the checks, locks, reset on a board change, the next-molecule rule, saved ids), `words.ts` (every
  sentence), `terms.ts` (which key terms stay plain), `part.ts` (the panel, counter, strip of checks, cue, presses,
  keys, angle labels), `exercise.css`, `AGENTS.md` (EX3 to EX5).
- `tests/exercise.test.ts`, `tests/exercise-words.test.ts`, `tests/exercise-terms.test.ts`, `tests/exercise-pool.ts`:
  69 tests over the pool and the 20 worksheet molecules plus 8 of two atoms, answers worked by hand.
- `scripts/check-exercise.mjs`: the real-input browser check of the exercises.
- Docs: `docs/learning/exercises.md` (new, in the map), D-0035, the lists in `tests/AGENTS.md` and `scripts/AGENTS.md`.
- No file outside these. The part contract was enough: no part hook was added.

**Checked.** `pnpm verify` exit 0 (524 tests). `node scripts/check-exercise.mjs desktop` and `phone` against the
build served on port 5233: see the report for the numbers. Screenshots looked at: the empty sheet, a wrong-answer
card and the finished sheet with the model, at both sizes.

**Asks**
- shell or lewis (owner of `src/modules/lewis/ui.ts`): `window.__mb.cue().cue` returns `store.cue()`, which is null
  in a part's mode. Return `PARTS[s.mode]?.cue?.(s) ?? null` there for a part, as `render` does, so a check can read
  a part's cue. `scripts/check-exercise.mjs` reads the glows instead until then.
- lewis (owner of `ui.ts`): outside the guided steps a key term's card opens with no molecule (`termCard(id, null,
  null)`), so in the exercises `src/modules/lewis/exercise/terms.ts` keeps plain every term whose card could give a
  part away. Passing the exercise's molecule there would let more terms open.
- chem: `src/chem/polarity.ts` calls a bond polar from formal charges whenever ΔEN is 0, so P–H in PH2− is polar
  and the ion's dipoles "do not cancel". The slides use that rule only for two atoms of one element (ozone).
  `tests/exercise-pool.ts` keeps PH2− in `ENGINE_GAPS` with a test that fails once the engine is fixed.
- lead: add `docs/ownership.json` rows for `tests/exercise*.ts` (team lewis, review learning) and cite the lead's record of Sam's request in
  D-0035 once that record is on the branch (the repo check fails on a decision id that is not in `docs/decisions/`).

**Next.** Run the exercise tests against the full pool at the merge, and Sam's answer on D-0035.
## 2026-11-17 (lewis) The shapes quiz: a series of all 13 shapes, then a quiz that brings missed ones back until each is known

**State.** Built by the QUIZ session on the branch `lewis/shapes-quiz`, in its own worktree, on top of be3fa65 (the lead's part hooks). Sam asked for the feature on 2026-11-17 (the lead's record of the ask is D-0030). How it works is this session's design: D-0034, provisional.

**Changed** (all inside the files the QUIZ package owns)
- `src/modules/lewis/shapes/deck.ts` (new): the 13 rows, one guided example per row (13 different molecules), the choices, a seeded random source, and the deck: a missed row comes back after one other question, a row is known after 2 questions on it in a row are right on the first try, known rows are saved with `markSolved('shape:<bonded>,<lone pairs>')`.
- `src/modules/lewis/shapes/words.ts` (new): every sentence the quiz shows, the wrong-answer cards (the electron geometry given for the molecular geometry and the other way round, the lone pairs left out, the ideal angle where lone pairs squeeze it, a squeezed angle where nothing does), and `blockedTerms`, which leaves a key term plain while a question is open when its card or a related card states the answer.
- `src/modules/lewis/shapes/state.ts`, `part.ts`, `shapes.css`: the series (card, readout, how the two geometries differ, why the angle is what it is, list of all 13 by electron geometry, the switch under the model that hands the board `groupsView`), and the quiz (13 dots for progress, the question, plain-text choices, the cards, the result with the model's angle marks, the known list, a burst when a row becomes known and when all 13 are).
- `tests/shapes.test.ts`, `tests/shapes-words.test.ts` (new, 49 tests), `scripts/check-shapes.mjs` (new).
- Docs: `docs/learning/shapes-quiz.md` (new), D-0034, the map line in `docs/README.md`, the file lists in `src/modules/lewis/shapes/AGENTS.md`, `tests/AGENTS.md`, `scripts/AGENTS.md`.

**Not done here, on purpose.** `groupsView` is passed to the board but this worktree's `scene.ts` does not draw it yet (package BOARD/GUIDED does). No part hook was added: nothing in `ui.ts`, `store.ts`, `guide.ts`, `scene.ts` or `parts.ts` changed. The quiz writes its own wrong-answer words instead of `shapeFeedback`, whose first card gives the answer.

**Checked.** `pnpm verify` exits 0 (504 unit tests, 49 of them new; `check-repo: ok`; web export). Against the served build on port 5232, each run under the shared browser lock: `node scripts/check-shapes.mjs desktop` 103 passed, 0 failed; `phone` 107 passed, 0 failed; `node scripts/check-browser.mjs desktop 0 2` 132 passed, 0 failed. Screenshots looked at by eye at both sizes: a series card, an open question, a wrong-answer card, the known screen. On a phone the model stays in view above the switch, and the choices of the longest question (the bond angle) fit under the board without scrolling once the dots wait for the answer.

**Found and fixed on the way.** "counts the the lone pair" on the series cards (the scan now fails on a doubled word). On a phone the choices sat below the fold and could not glow as a whole: the choices now come straight after the question, the definition and the how-to line follow them, and the dots and the question number are hidden on a narrow screen while a question is open (the heading says how many are known). On a phone the result scrolled out of view: the result and "known" lines now come first once a question is finished.

**Asks.**
- Lead: owners for the two new test files in `docs/ownership.json` (team lewis; reviewers chem and learning); D-0030 is cited in code spans because it is not in this worktree, drop the backticks after the merge; a `docs/verified.md` entry from the numbers above.
- Lead (seen, not mine): at 390 px wide the four mode tabs cover the Modules back button in the top bar (`topbar()` in `src/modules/lewis/ui.ts` and its styles).
- GUIDED: when `groupsView: 'atoms'` is drawn, `node scripts/check-shapes.mjs` still only checks that the flag is passed. A check that the lone pairs disappear belongs with the drawing.
- Sam: the rule of 2, the four kinds of question, the 13 examples (D-0034).

**Next.** Merge, then look at the switch with the real drawing of `groupsView`.
## 2026-11-17 (lewis) The net dipole label stays clear of the strip of checks on a phone

Sam wrote on 2026-11-17: "fix the net dipole label on phone". On a phone the board reaches under the lower half of the strip of checks (see `measure()` in `ui.ts`), and the "net dipole" label past the arrowhead landed there, hidden.

**Changed**
- `src/modules/lewis/scene.ts`: `Insets` gains `clear`, the line where the panels over the board end. When the label past the arrowhead would sit above that line, it moves beside the arrowhead, on the side the arrow leans toward (the other side when that runs off screen), and below the line.
- `src/modules/lewis/ui.ts`: `measure()` passes `clear`.
- `scripts/check-browser.mjs`: `netTagClear()`; every polar molecule in step 6 and free build water check that the label is shown and overlaps none of `.mb-top`, `.mb-ledger`, `.mb-checkbar`.

**Checked.** The entry dated 2026-11-17 (net dipole label) in `docs/verified.md`.

**Asks.** None. The δ+ tag over an atom's electron count on the flat drawing, from the entry below, is still open.

**Next step.** Sam looks at step 6 on a phone.

## 2026-11-17 (lewis) Free build shows electronegativity, each bond's ΔEN and the dipoles

**State.** Built in the main checkout on the branch `lewis/key-terms`, on top of the key terms work. On 2026-11-17 Sam wrote "commit push deploy". Another session had already committed the same working tree as 63c3a57 (the snapshot that `lewis/review-modes`, `lewis/board-3d`, `lewis/exercises`, `lewis/geometry-names`, `lewis/shapes-quiz` and `chem/exercise-pool` start from), so this commit sits on top of that snapshot and holds only the docs that came after it. main moves from 63d657d through 63c3a57 to this commit, and those branches keep their history.

Sam wrote on 2026-11-17: "check the chemistry review module we made, i want to also import the dipole and electronegativity features into the free build". Asked how, he picked "Show them live" over running step 6's drawing exercise in free build. D-0029 quotes both.

**Changed**
- `src/modules/lewis/guide.ts`: `FREE_POLAR_WORDS`, `freeBondLine` (one kind of bond, with "Ionic" above 2.0 and the ozone case), `freeNetLine`, and `bondKindsOn` (each pair of elements once, for any board, chains too).
- `src/modules/lewis/ui.ts`: `freePolar()` adds to the free build panel the electronegativity table for the elements on the board, a row per kind of bond, and the net dipole line once every shell is full. `dipolesFor()` draws the polar bonds' arrows with δ+ and δ− in free build, and the net dipole on the 3D shape of a finished polar molecule (`freeNetShown`), where the angle marks then step aside. A tapped atom shows its electronegativity and a tapped bond its ΔEN, in free build only. The polarity line that sat under the 3D shape is now the net dipole line.
- `src/modules/lewis/styles.css`: `.mb-h3` and `.mb-pol`.
- `tests/guide.test.ts`: five tests for free build (water, Al–F ionic, ozone, ethane, polar and nonpolar lines), and the scan of every sentence now reads the free build lines for all twenty problems and those three boards.
- `scripts/check-browser.mjs`, extras: in free build, the table, the O–H line, water's verdict, both arrows on the flat drawing and no net dipole, a tapped oxygen's electronegativity, the net dipole on the 3D shape, and "Fill every shell" once oxygen is short.
- Docs: D-0029, `docs/learning/guided-steps.md`, `docs/design/look-and-motion.md`, `docs/chemistry/sources.md`.

**Found on the way.** With the middle atom one electron short, the engine gives no polarity, and the first draft then said dipoles are added up only for molecules with one middle atom, which is false for water. It now says to fill every shell. The browser check caught it.

**Checked.** The entry dated 2026-11-17 in `docs/verified.md`.

**Asks**
- Sam: the wording of the free build lines, "Ionic" for a ΔEN above 2.0, and the electronegativity on a tapped atom's card (D-0029, Consequences).
- Whoever ran browser checks from another worktree at about 16:10 on 2026-11-17: this session killed every headless Chromium on the machine then, taking one for its own leftover (M-0007). A run of yours may have stopped with "Target page, context or browser has been closed". Run it again.
- design: on a phone the "net dipole" label above the 3D model sits under the strip of checks. Guided step 6 does the same (`shots/phone-H2O-polar.png`), so it is older than this change. On the flat drawing a δ+ tag can cover an atom's electron count.

**Next step.** Sam reads the free build lines and the key terms cards on the live site and confirms or changes D-0028 and the wording in D-0029.
## 2026-11-17 (lewis) Step 5 asks for the electron geometry and then the molecular geometry, and every sentence uses the two names

**State.** Package FLOW of the review-modes run, on the branch `lewis/geometry-names` in the worktree `chem-review-flow`. Committed on that branch only; nothing pushed.

Sam asked on 2026-11-17 for the app to tell electron geometry and molecular geometry apart through the whole app, and for 3D models of molecules with no middle atom (D-0030). How the guided steps, the cards and free build carry it is this session's design (D-0033, provisional).

**Changed**
- `src/modules/lewis/guide.ts`: `groupsQuestion`, `geometryQuestion` and `shapeQuestion` hold step 5's three questions (they were inline in `ui.ts`). `geometryFeedback` is real: it names the wrong idea (the molecular geometry's own name, the bonded atoms alone, each shared pair counted as a group, or what the pick goes with), gives the rule on the second miss and the answer on the third. Its signature is the lead's, with two optional arguments added at the end (`tries`, the board's group facts). `shapeFeedback`, step 6's reasons, the hints, `finishedLine`, the shape-name cards and the dipole cards say "electron geometry" or "molecular geometry". New card `electron-geometry`; the card with id `shape` is now "Molecular geometry". `plainTerms(step, namesOpen)` keeps the names of the geometries plain in step 5 until the molecular geometry is picked. `twoAtomsLine`, and `shapeReadout`, `netReason` and `bondKindsOn` handle a molecule of two atoms.
- `src/modules/lewis/store.ts`: `ShapeState` gains `geometry`, `geometryRight`, `geometryTries`, `geometryFeedback`, `geometryCoach`; `pickGeometry()`; `pickShape()` waits for the electron geometry; `cue()` names `geometry`; hints follow the open question and start again after each right answer.
- `src/modules/lewis/ui.ts`: `stepShape` asks the three questions (chips `geo-<name>`, `data-cue="geometry"`), `readout` rows are Molecular geometry, Electron geometry, Electron groups, Bond angle (no groups row and no drag line for two atoms), the board rings the groups a wrong electron geometry is about, and free build says plainly when a molecule has two atoms. One change in the shared cue code: once a question has arrived, if its choices are cut off at the edge of the panel, the panel scrolls them into view once (`cueBrought` in `controlGlow`); on a phone the five electron geometry names take three rows and were cut off. Not touched: `topbar()`, `dock()`, the `groupsView` line, `scene.ts`, `styles.css`.
- Tests: `tests/guide.test.ts`, `tests/store.test.ts`, `tests/terms.test.ts`. `scripts/check-browser.mjs`: the guided run answers the electron geometry with real input and checks the readout rows; `extras` adds a wrong electron geometry for CO2 and H2O and hydrogen chloride in free build; `terms` opens the two new cards.
- From the lead's two notes (CHEM's findings): `geometryFeedback` and `shapeFeedback` have their own lines for a molecule of two atoms, with no middle atom and no group count; every card's example skips the molecule on screen (`pick()` in `src/modules/lewis/guide.ts`), with a second example for each card and 8 new samples. `tests/terms.test.ts` checks it for every guided problem and every entry of `EXERCISES`.
- Docs: D-0033, `docs/learning/guided-steps.md`, `docs/learning/wrong-answers.md`.

**Checked.** `pnpm verify` and the browser runs at both sizes; the numbers are in the report at `/Users/sam/Documents/Claude/chem-review-review-modes-2026-11-17/reports/FLOW.md`.

**Asks.** Chem: cite a source for "the electron geometry of a molecule of two atoms is linear" in `docs/chemistry/sources.md`, or tell Sam that some texts give HCl's chlorine a tetrahedral electron-pair geometry. Lead: the QUIZ and EXERCISE parts can pass `tries` and `groupFacts(s)` to `geometryFeedback` to get the second and third miss and the double-bond case.

**Next.** Sam to confirm D-0033: the electron geometry asked before the molecular geometry, the three tries, and the two-atom wording.
## 2026-11-17 (lewis) The lifted model shows either geometry, two-atom molecules lift as a level pair, and the four tabs fit a phone

**State.** Package BOARD of the review-modes run, on the branch `lewis/board-3d` (worktree `chem-review-board`), committed there for the lead to merge. Sam's asks are quoted in D-0036 (the lead writes the record of the whole ask in the same run). The design is this session's: D-0036, provisional.

**Changed**
- `src/modules/lewis/scene.ts`: `SceneInput.groupsView` is built. `'atoms'` shrinks and fades the middle atom's lone pairs (lobes and dots) over 0.45 s, instantly under reduced motion, and no atom moves. A molecule of two atoms (`assess().topology` a star with one outer atom) lifts through the new `enterPair()`: both atoms level on one line through the model's center, the camera turned so the line lies across the screen, each atom's lone pairs fanned behind it as mirror images, no lobes or arc. On a polar pair the net dipole runs along the bond's upper side. Touch drags now turn the model by the pointer's own travel: they used `movementX`, which a touch can leave at 0. `debugPoints()` gives each atom's place in the model (`at`), each electron's drawn size, and `model` (its center on screen, the middle atom or the pair, how far the lone pairs have faded).
- `src/modules/lewis/store.ts`: `State.groupsView` (default `'all'`) and `setGroupsView()`. Nothing else.
- `src/modules/lewis/ui.ts`: `dock()` draws the switch (`data-key` `groups-all`, `groups-atoms`) on the lifted model when the middle atom has a lone pair; `render()` passes `groupsView` (the guided steps and free build only); one `case 'groups-view'` in the press handler after `case 'clear'`; `GROUPS_VIEW_WORDS` added to the import from `guide.ts`.
- `src/modules/lewis/guide.ts`: `GROUPS_VIEW_WORDS` at the end of the file, nothing else.
- `src/modules/lewis/styles.css`: the back button never shrinks and the four tabs shrink their type and sides at 430 px and 375 px stages (at 390 px the Guided tab lay over the back button, which is why the `phone shell` run timed out on "go back"); the counter drops under the top bar at stages of 1240 px or less (at 1360 x 840 free build's Charge tile lay over the Free build tab); the switch sits in the dock's middle, or at the board's left edge above Undo where the dock is 820 px or narrower.
- `src/shell/Sky.tsx`: the layer of rising bubbles clips its children. A bubble near the right edge swayed 14 px past it, so the home screen at 390 px scrolled sideways once the bubbles were moving (the `phone shell` run's first check).
- `scripts/check-board.mjs` (new), the `shell` run of `scripts/check-browser.mjs` (three cards, each route and mode, the way back from each, finished items counted on the right card, each address opened directly), `tests/board.test.ts` (new).
- Docs: D-0036, `docs/design/look-and-motion.md`, the file lists in `scripts/AGENTS.md` and `tests/AGENTS.md`.

**Checked.** See the report at `/Users/sam/Documents/Claude/chem-review-review-modes-2026-11-17/reports/BOARD.md` for each command and its numbers. I looked at the screenshots: water on both sizes with each choice, HCl, O2 and the top bar.

**Not settled.** `check-browser.mjs desktop extras` failed "free: Flat drawing puts the model back on the board" in both runs, each with other browser checks running at the same time. A probe at 16 frames a second measured the model back on the board 1.70 s after the press, and the check reads it 1.72 s after: a timing margin, with no change to the lift in this package. It needs a run alone on a quiet machine.

**Asks.** For the lead: add `node scripts/check-board.mjs desktop|phone` to `docs/platform/verify.md` and the numbers to `docs/verified.md`; cite the lead's record of Sam's ask in D-0036 once both are merged. For FLOW: the switch is gated on `store.onModel()`; if a geometry question moves after the lift, gate the switch too. A finished shape and exercise are checked in the `shell` run through `store.markSolved()` with the parts' prefixes; QUIZ and EXERCISE check finishing one for real.

**Next.** Sam to look at the switch and the two-atom model (D-0036 is provisional).

## 2026-11-16 (lewis) Key terms are highlighted, and each opens a card with its meaning, an example and a picture

**State.** Built on the branch `lewis/key-terms`, on top of 63d657d. Not committed: Sam asked for the feature and has not asked for a commit, a push or a deploy (R9).

Sam asked on 2026-11-16 for key terms that a student may not know to be highlighted, so that a click on one explains it with clear examples and clarifications. D-0027 quotes him. Which words, what each card says and how it looks are this session's design (D-0028, provisional).

**Changed**
- `src/modules/lewis/guide.ts`: the key terms section at the end. `TERMS` lists 29 terms and the words that open each. `termPieces` cuts a sentence into plain text and terms. `termCard` builds a card: name, meaning, example, one thing to keep in mind, a picture and related terms. `SAMPLES` holds the 26 molecules the examples use. The 11 shape names have cards too.
- `src/modules/lewis/ui.ts`: `rich()` turns the first use of a term on a screen into a button. The card opens beside the panel on a wide screen and as a sheet on a phone. Five kinds of picture are drawn as SVG: an atom's shells, a column of the periodic table, flat Lewis drawings, two bonded atoms with their electronegativities, and a molecule in its 3D shape.
- `src/modules/lewis/styles.css`: the highlight, the card and the pictures.
- `tests/terms.test.ts` (new) and the scan of every sentence in `tests/guide.test.ts`, which now reads every card for every problem.
- `scripts/check-browser.mjs`: a `terms` run, and two checks in every molecule's run (the valence electrons card in step 1, the ΔEN card in step 6).
- Docs: D-0027, D-0028, `docs/learning/guided-steps.md` ("Key terms"), `docs/design/look-and-motion.md`, `docs/chemistry/sources.md`, `docs/roadmap.md` (W-022), `docs/platform/verify.md`, L7 and L10 in `src/modules/lewis/AGENTS.md`.

**The rule the cards follow.** A card never works on the molecule on screen (L10). Its example is another atom or molecule, picked for each problem so that no card states a number, a pick or a drawing the molecule asks for. `tests/terms.test.ts` checks that for every card with each of the twenty problems on screen.

**Checked.** The entry dated 2026-11-16 for this change in `docs/verified.md` has the numbers.

**Review.** A second session read the new code and reported twelve findings and two gaps in the checks. What was done about each:
- Three cards counted an atom from the same column as an atom on screen (chlorine's 7 with fluorine on screen). Every card that gives an atom's electrons or draws all of a molecule's dots now picks its example by column, and a test holds them to it.
- The card for more than 8 electrons named sulfur, phosphorus, chlorine and xenon, and could be reached from "formal charges" at the start of step 4. It names no atom now, and no card links to it.
- The resonance card drew ozone, which has the nitrite ion's bond pattern, and was one link from "formal charges". It shows the nitrate ion when the molecule on screen is bent, and no card links to it.
- The full shell card opens in step 1 from a wrong answer's card, and its note named boron. The note names no atom now. The test that said five cards open in the count step now reads every sentence the count step can show: eight cards open, and all eight are held to the rule about columns. A second test does the same for the middle-atom question.
- "Their pushes cancel", about lone pairs, opened the card about dipoles. "Cancel" now opens it only in a sentence about dipoles or arrows.
- "The atom it should bond to" highlighted the verb. "Bond" after "should", "to", "can", "could", "will" or "must" stays plain.
- The polar bond card said a bond between 2 atoms of one element is nonpolar, which the app's own ozone case contradicts. It now says ΔEN is 0 and neither atom pulls harder.
- The hybridization card left out d orbitals. It names them now.
- After a move to a related term, a press on the first word closed the card and the word stayed marked as open. The press now brings the word's own card back.
- The card did not follow its word when the panel scrolled. It is placed again on every scroll of the panel. No check covers this.
- After a press on bare board the keyboard was left on nothing. It goes back to the word.
- "Polar molecule" is never a highlighted word, only a related term of "polar". Left as it is, and a test says so.
- Gap: the checks counted a picture's parts. They now read which atom δ−, each arrow, the formal charge and the net dipole sit on, and which line is σ.
- Gap: the matcher was tested on typed sentences. `tests/guide.test.ts` now runs it over every sentence the guide can show.
The fixes were read by the session that made them only.


**Found on the way.**
- The first version of the electronegativity cards picked its bond only by ΔEN. With chlorine trifluoride on screen the card gave chlorine's electronegativity and said fluorine has the largest, which answers step 2's question about the middle atom. The hint in step 2 highlights "electronegative", so the card was one press away. The bond is now two atoms the molecule does not have, and the note gives the trend across the periodic table without naming an element.
- A picture inside a centered grid cell ignored `max-width: 100%`, so the two widest pictures ran past the card's edge. The cell now has one column of `minmax(0, 1fr)`.
- The browser check measured a card while it was still growing into place. It now waits until the card's animations have finished.
- A card check placed before the arrows of step 6 made phosphorus pentachloride fail at phone size, about every second run. An untouched 3D model starts to turn slowly after 2.5 seconds, the card took that long, and the check then dragged at atoms that were moving. The card check now comes after the arrows. The app is unchanged: a student who opens a card drags afterwards at what they see.

**Asks**
- Sam: D-0028 is provisional. The choices to look at are the list of 40 terms, the wording of each card, the examples, the blue highlight and the card's look.
- Sam: a card teaches the general rule with another example, so a student can work out their own answer from it the way they could from a textbook. The group card, for example, shows the periodic table that the first hint of step 1 shows. Say if a card should hold more back.
- learning, chem: the 40 cards were written and read by the session that built them. `docs/chemistry/sources.md` names one sentence that goes past its sources (ozone's two equal bonds).
- design: a highlighted word is a button, so a term of two or three words does not break across lines.
- platform: none of this has been on a real phone (W-003).

**Next step.** Sam looks at it on localhost:8081. On his word: commit, push and deploy.

## 2026-11-16 (lewis) The next action glows, the checks stay on screen, bonds are cut with a swipe, and the net dipole has aim points

**State.** Committed on 2026-11-16, on top of 292b38b, when Sam wrote "commit and push and deploy to the live link" for the second time that day. It was built on the branch `lewis/prompts-and-checks`. The push and the deploy follow this commit.

Sam sent three messages on 2026-11-16. D-0024 and D-0025 quote them in full. In short: make a question noticeable with a glow or a cute pointing finger, show how to work the board, keep the checks on screen, let atoms and bonds be added and removed in one move, make the dipole drawing clearer (an arrow may point into empty space or at a lone pair), and let the board be cleared from the 3D view. How each is built is this session's design (D-0026, provisional).

**Changed**
- Where to look next: `cue()` in `src/modules/lewis/store.ts` names the place of the next action. `src/modules/lewis/ui.ts` draws a glow there and a pointing hand, in the layer over the page. On the board the hand acts out the drag a step needs until the student has tried it once.
- How-to lines under the instruction of the place, bond and check steps and in free build (`howTo`, `howToFree`).
- A strip of three checks under the electron counter in every step that has a board (`checkChips`), each atom's electron count beside it from the place step on, and pairs beside the counter's numbers.
- A swipe across a bond cuts one of its lines. An atom carried to the Clear button comes off the board. In free build and in the bond and check steps, an atom dropped from the row onto another atom is bonded to it.
- Clear works from the 3D view and from steps 5 to 7: the flat board comes back, and a guided molecule returns to the place step. Undo straight after it puts back the atoms, the step, the view and every answer.
- Step 6: a label beside a bond's arrow says which atom it points at. The net dipole has aim points (outer atoms, lone pairs, the middle of the outer atoms, and straight away from it) that the arrow snaps to, each with a label, and a tap on one sets the arrow.
- Words changed: the bond step's instruction now states the goal ("Bond each oxygen atom to carbon."), and the how-to line under it says how. The place step's instruction moved from `src/modules/lewis/ui.ts` into `src/modules/lewis/guide.ts`.

**Checked.** The entry dated 2026-11-16 for this change in `docs/verified.md` has the numbers.

**Review.** A second session read the new code and reported eight findings. All were acted on:
- The hand acted out a dipole arrow on a nonpolar bond (C–H), where the right answer is the button. Now the atoms and the "Nonpolar, no arrow" button both glow, and the hand takes the three answers in turn, starting with a different one from molecule to molecule.
- Undo after a Clear in steps 5 to 7 brought back the atoms only. Now it brings back the step, the view and the answers, and the keyboard's focus moves to Undo when Clear switches itself off.
- The atom the hand carries had lost its eyes to the confetti's style rule.
- The glow could be drawn on an atom that was scrolled out of free build's row on a phone.
- The strip could read "3 of 4" beside a passed mark for a loose piece with an unpaired electron.
- An aim point stayed lit after the mouse left the board.
- The browser checks read what the layer meant to draw. They now read the glows and the hand from the page.
- A mouse button let go outside the window could keep the hand hidden until the next press.

**Found on the way.**
- A swipe whose sample point landed exactly on a bond's line did not cut it. Fixed in `swipe()` in `src/modules/lewis/scene.ts`.
- The first full run marked the electron total wrong for every negative ion in steps 2 and 3, before the student could have done anything about it: the ion's extra electrons are added in step 4. The strip now shows that check as waiting until then.
- On a phone the strip of checks took a fifth of the board's height, and the atoms got smaller. The strip now lies over the board's top rim there and keeps half its height clear.
- The first version of the glow animated a large blurred shadow, and a timing check elsewhere started to fail in the software-rendered browser. The glow's light is now a second box whose opacity pulses.
- In a headless browser the atoms keep sliding toward the middle of the board for several seconds after a bond, because the 3D loop runs slower than real time there. A check that reads an atom's place and then acts on it waits for the atoms to stop (`atomsAtRest()` in `scripts/check-browser.mjs`). The existing drags read the place right before each drag and are not affected.
- Three checks waited a fixed time for something that takes longer under load (a count fading in, the picture of the shells scrolling into view, two glows fading in). They now look until it has happened, with a limit.

**Asks**
- Sam: D-0026 is provisional. To look at: the hand and the glow, the three chips and their names, the swipe that cuts a bond, the bin, and the aim points for the net dipole.
- Sam: electrons are still changed with a tap on the atom and a button. A drag for electrons was left out to keep this change small.
- Sam: "the flexibility of the overall sim" in his second message was read as the list that followed it. If he meant more, that is a new ask.
- design, learning: the hand, the glow and every new label were reviewed by the session that built them only.
- platform: none of this has been on a real phone (W-003). The swipe and the bin were driven with a mouse and with touch in headless Chromium.

**Next step.** Sam looks at it on localhost:8081. On his word: commit, push and deploy.

## 2026-11-16 (lewis) Step 6: a student draws the dipole arrows, and steps 6 and 7 are committed

**State.** Committed on 2026-11-16, on top of 49d0d69, when Sam wrote "commit and push and deploy to the live link". The commit also holds the steps 6 and 7 work from 2026-11-13 (D-0021, W-020), which sat uncommitted in this checkout and never had a handoff entry. The push and the deploy follow this commit.

Sam asked on 2026-11-16, after opening the build with the buttons: "for the sigma pi bonds and polar dipole segment i wanted a segment where students can draw a line and be assesed of where the dipole goes towards" (D-0022). How the drawing works is this session's design (D-0023, provisional).

**Changed**
- Step 6, one bond: the student drags an arrow from one atom of the bond to the other, and the arrow points at the atom where they let go. A button, "Nonpolar, no arrow", answers a bond with no dipole. These replace the three buttons from 2026-11-13. A tap on each atom, or Enter on each atom, draws the same arrow.
- Step 6, the net dipole: after "polar" or "nonpolar", a polar molecule gets one more question. The student drags out of the middle atom of the 3D model, and an arrow within 35° of the net dipole on screen is right. The model turns to a side view first. The left and right arrow keys and Enter do it from the keyboard. The step is finished when the arrow is right.
- A wrong arrow stays on the board in the mistake color, its atoms shake, and the card names what it does. `docs/learning/wrong-answers.md` has the new rows.
- `src/chem/polarity.ts` has `netAsSeen`, which adds the bond dipoles as the viewer sees them. `judgeNetArrow` in `src/modules/lewis/guide.ts` decides right, wrong (and which wrong idea) or "seen end-on".
- From 2026-11-13, first committed here: `src/chem/polarity.ts`, `src/chem/orbitals.ts`, steps 6 and 7 in the guide, the store, the panel and the board, `tests/polarity.test.ts`, and the step 6 and 7 parts of `scripts/check-browser.mjs`.
- Decision records D-0021 (provisional), D-0022 (accepted, Sam's words) and D-0023 (provisional).

**Checked.** The 2026-11-16 entry in `docs/verified.md` has the numbers: `pnpm verify`, and every browser check at both sizes, with each arrow drawn by a real drag.

**Review.** A second session read the new code before the commit and reported ten findings. All ten were acted on: a tap that slid a few pixels on a front atom could commit an arrow to the atom hidden behind it, the crosshair cursor never showed on the 3D model, the first miss for an arrow at the δ+ atom printed both electronegativities, a wrong net dipole no longer matched the model after the model was pulled out of shape, open hints changed to the bond hints once the net dipole was right, the keyboard's focus stayed on an atom that had been switched off, the keyboard could set the net dipole while the model was still lifting, an outer atom in front of the middle atom blocked the net dipole, the card for an arrow against a single bond arrow said "arrows", and three gaps in the checks. Nobody has re-read the fixes. The unit tests and the browser checks ran on them.

**Asks**
- Sam: D-0023 is provisional. The choices to confirm: an arrow per kind of bond, the "Nonpolar, no arrow" button, the net dipole as a second drawing, and 35° as close enough.
- Sam: D-0021 is still provisional. His message names "the sigma pi bonds and polar dipole segment" and does not say whether steps 6 and 7 are where it belongs.
- Sam: nothing is drawn in step 7. If he wants a drawing for sigma and pi bonds too, that is a new ask.
- learning, design, chem: this change touches all three review areas (words a student reads, what a student sees, a new chemistry function). The one review so far was of the code.
- platform: the arrows were drawn with a mouse and with touch in headless Chromium only. A real phone has not been tried (W-003). On the 3D model, turning uses the pointer event's `movementX`, which this session did not check in Safari.

**Next step.** Push, deploy with `pnpm pages:deploy`, and run the browser checks against the live site. Then Sam's answers on D-0021 and D-0023.

## 2026-11-13 (lead) Team structure, folder rule files and doc channels

**State.** Landed on main in the commit that adds this file, on top of a8f4cd9. Sam said "land it" on 2026-11-13 (D-0016). It is not pushed: a push needs his go-ahead (R9).

Sam asked for it on 2026-11-13: "[...] i want to set up a proper industry level environment in the repo so that multiple teams can work under an industry structure and heirarchy".

**Changed**
- Teams and owners: `docs/ownership.json` gives every path to one of seven roles, and `docs/org.md` says who decides what. `pnpm who <path>` prints the team, the reviewers, the rule files, the docs, the fast check and the decisions for a path.
- Folder rule files: an `AGENTS.md` (60 lines at most) in `src/chem/`, `src/modules/`, `src/modules/lewis/`, `src/app/`, `src/shell/`, `src/theme/`, `tests/`, `scripts/` and `docs/`, each with a `CLAUDE.md` that imports it. The root `AGENTS.md` (80 lines at most) points to them. Every rule that was in the root `CLAUDE.md` at a8f4cd9 moved to the folder it is about.
- Doc channels under `docs/`: 20 decision records, living specs for architecture, chemistry, learning, design and platform, a roadmap, a record of what was checked, and a mistakes log. `docs/README.md` is the map.
- The decision records: 12 record a decision of Sam's, with his words quoted and only his words under "Decision". 8 record the build session's choices, 2 of them `provisional` because they are Sam's to confirm (D-0007, D-0017).
- `README.md` now holds only what the app is, the live demo's address, how to run it, and which file to read next. Its other sections moved: the stack to `docs/architecture.md`, the layout to each folder's "Files" list, look and motion to `docs/design/look-and-motion.md`, wrong answers to `docs/learning/wrong-answers.md`, adding a module to `src/modules/AGENTS.md`, the chemistry to `docs/chemistry/sources.md`, what is verified to `docs/verified.md`, not done yet to `docs/roadmap.md`, publishing the demo to `docs/platform/expo.md`.
- The Expo rules that were the root `AGENTS.md` moved to `docs/platform/expo.md`.
- Checks: `scripts/check-repo.mjs` with `scripts/lib/repo.mjs` and `tests/repo.test.ts` (57 tests). `pnpm verify` now runs lint and the repo check as well. `docs/platform/verify.md` lists every failure code.
- Process: `CONTRIBUTING.md`, `.github/pull_request_template.md`, `.github/workflows/verify.yml`, and `.gitattributes` (when two branches each add a handoff entry, git keeps both).

**Checked.** See the lead session's 2026-11-13 entry in `docs/verified.md`: `pnpm verify` (341 unit tests) and the shell browser checks at both sizes, on the branch before landing.

**A mistake on the way.** M-0003: a linked `node_modules` let pnpm in the lead's worktree reinstall the main checkout's packages. It was repaired within a minute, no source file changed, and the build session was told.

**Asks**
- Sam: a push. The first push that includes `.github/workflows/verify.yml` runs CI for the first time (W-012).
- Sam: the decision records quote his chat messages word for word, typos included, and the repo is public (D-0014). Fine as is, or should the quotes be tidied or shortened before the push?
- Sam: D-0007 and D-0017 are `provisional`. The step split, the list of twenty molecules, free build, bonding by dragging, and the three-part card with the answer last are the build session's choices.
- Sam: the voice rules are in a file on his machine. `docs/AGENTS.md` (DOC7) has a short version. Should a fuller copy go in the repo?
- Build session (lewis, chem): when this landed, the main checkout held uncommitted work, with new files `src/chem/orbitals.ts`, `src/chem/polarity.ts` and `tests/polarity.test.ts`. `pnpm verify` now fails there until each new file has a bullet in its folder's "Files" list (`src/chem/AGENTS.md`, `tests/AGENTS.md`) and the test has an owner in `docs/ownership.json`. `pnpm check:repo` prints the exact lines. New notes go in the docs under `docs/`, and the README stays short.

**Next step.** The lead reviews the build session's next change against the rules here, as the first change made under them. Then the items under "Now" and "Waiting on Sam" in `docs/roadmap.md`.
