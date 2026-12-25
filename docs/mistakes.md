# Mistakes

What went wrong, what it cost, and the rule or check that catches it next time. Add the entry before the fix. The best prevention is a check in `scripts/`. Newest last.

## M-0001 The first look was quiet, and Sam asked for a redesign

- Date: 2026-11-12. Team: design.
- What happened: the first build was a clean, quiet panel beside a 3D board. It passed every check. Sam called it "uninspired" and asked for idle animations, interactive elements and visual appeal.
- Cost: the module's look and the home screen were redesigned the same day.
- Prevention: D-0010, and the list "A first version has these in it" in `docs/design/look-and-motion.md`. Design reviews anything a student sees before it is called done.

## M-0002 Eyes with whites and pupils that followed the pointer read as creepy

- Date: 2026-11-13. Team: design.
- What happened: the redesign gave each atom white eyes with dark pupils that tracked the pointer. Sam: "i think the googly eyes are a little creepy, can we go for like a fall guys aesthetic".
- Cost: the faces were redrawn in the three places that draw them.
- Prevention: D-0011. A character in this app starts from solid eyes.

## M-0003 A linked node_modules let one worktree reinstall another checkout's packages

- Date: 2026-11-13. Team: lead.
- What happened: the session building the team structure made a worktree and linked its `node_modules` to the main checkout's to save an install. `pnpm exec vitest` in the worktree found that the installed packages did not match the worktree's older lockfile and reinstalled them, through the link, into the main checkout. Three packages another session had added there (expo-haptics, @expo-google-fonts/fredoka, @fontsource-variable/fredoka) were missing for about 45 seconds.
- Cost: no source file changed. A build or check in the main checkout could have failed in that window. The main checkout was reinstalled from its own lockfile, the three packages were confirmed to resolve again, and the other session was told.
- Prevention: every checkout and worktree gets its own install (`CONTRIBUTING.md`, step 2). `pnpm check:repo` fails with `DEPS-LINK` when `node_modules` is a link.

## M-0004 Changing one atom's count also animated the count beside it

- Date: 2026-11-13. Team: lewis. Logged by the lead session from Sam's message and the build session's README.
- What happened: Sam: "when i click up to increment the amount of carbons, the number assigned to hydrogen also has the incrementing animation". The panel and the counter were redrawn as a whole, so every number replayed its animation.
- Cost: a fix the same day.
- Prevention: the rule "Only what changed moves" in `docs/design/look-and-motion.md`. `scripts/check-browser.mjs` checks that an explanation already on screen does not move again. `scripts/check-browser.mjs` also checks the counter's own numbers: after + on carbon, carbon's number animates and hydrogen's does not, and after a new bond the two counter tiles that changed animate and the total does not.

## M-0005 Some text blinked in and out when the page changed

- Date: 2026-11-13. Team: lewis. Logged by the lead session from Sam's message and the build session's README.
- What happened: Sam: "some text pops in and out very briefly, well they kind of "blink" in and out very briefly, can we make it consistent". Before the fix, text had more than one entrance animation.
- Cost: every text change in the module was moved to one transition the same day.
- Prevention: D-0019. `scripts/check-browser.mjs` checks that one arrival animation is in use, with no leftover slide or blink.

## M-0006 A tap on text that was still arriving could land on the wrong control

- Date: 2026-11-13. Team: lewis. Found by the build session's phone run of `scripts/check-browser.mjs`, on the build with steps 6 and 7.
- What happened: D-0019 made every piece of text inflate into place, starting at 0.4 of its size. The molecule picker got the same entrance. While a piece is growing, its buttons are moving, so a tap aimed at one row of the picker can land on the row beside it. In the phone run of all 20 molecules, 3 taps on the picker opened the wrong molecule (NO2−, ClF3 and SO2 were asked for). The same entrance was already on the live site at commit a8f4cd9, where the phone run happened to pass.
- Cost: no report from a student. A fast tap in the first half second after a step opens could have picked the wrong answer.
- Prevention: a piece that is arriving takes no taps until it has stopped moving (`settle` in `src/modules/lewis/ui.ts`, and the rule in `docs/design/look-and-motion.md`). `scripts/check-browser.mjs` checks that a piece takes no taps while it arrives and takes them once it has, and every one of its picker taps checks that the molecule asked for is the one that opened.

## M-0007 One session killed every headless browser on the machine, including another session's check run

- Date: 2026-11-17. Team: platform.
- What happened: two full desktop runs in the main checkout each failed one "lift finished" check (XeF4 at 0.96, then CH4 at 0.97): the 3D model had not finished rising after the fixed wait. The load average was about 30 on 14 cores, and `ps -Ao pcpu,comm -r` showed a headless Chromium at about 660% CPU. The session took it for a browser left behind by its own stopped runs and ran `pkill -f chrome-headless-shell`. Later it found that other sessions were running browser checks from their own worktrees at the same time (`node scripts/check-shapes.mjs phone`, from `chem-review-quiz`), so the browser it killed was most likely theirs.
- Cost: another session's check run was probably cut off without warning. The two timing failures in the main checkout came from sharing the machine, not from the change under test. The run after that passed (1250 checks).
- Prevention: before killing a browser, find its parent with `ps -o ppid= -p <pid>` and `lsof -a -p <ppid> -d cwd`, and kill only the processes of your own run. Before reading a timing failure in these checks, look at the load average and at `pgrep -fl check-`, and say in the handoff when another session's checks were running.

## M-0008 A rule the slides give for ozone was coded as a check on a number, so it fired for other molecules

- Date: 2026-11-17. Team: chem.
- What happened: `src/chem/polarity.ts` made a bond with ΔEN 0 polar when its two atoms carry unlike formal charges. The slides give that rule for ozone, where the atoms are the same element. The code tested `ΔEN === 0`, which is also true of P–H, C–S, C–I and N–Cl on the course's rounded table, so PH2− came out polar. The builder's own tests passed, because they expected what the engine returned.
- Cost: none reached a student. A reviewer who worked all 43 pool molecules by hand found it before the pool was used.
- Prevention: the rule now needs the two atoms to be the same element, with a test for a middle atom whose unlike neighbours have equal table values (`tests/polarity.test.ts`). A new pool or rule gets a row-by-row review by someone who did not write it, working each answer by hand from `docs/chemistry/sources.md`.

## M-0009 A rule added for one worksheet molecule (CH3+) let stripped atoms pass in free build

- Date: 2026-11-17. Team: chem.
- What happened: `src/chem/assess.ts` learned to accept a middle atom that is short of a full shell when its best drawing is short (CH3+ holds 6). With no target molecule the charge is read off the board, so an oxygen with its lone pairs removed, CH2 2+ and BH2+ each matched their own best drawing and were called complete.
- Cost: none reached a student. The same review found it.
- Prevention: with no target, the rule needs the middle atom at exactly 6 electrons and a formal charge of at most +1. `tests/assess.test.ts` holds six stripped boards that must stay incomplete. A rule that loosens a check gets tests for what must still fail.

## M-0010 A wrong-answer card named the answer to the next question

- Date: 2026-11-17. Team: lewis, learning.
- What happened: step 5 asks for the electron geometry, then the molecular geometry, whose first pick is final. For xenon difluoride, picking linear for the electron geometry got "Linear is where the 2 atoms bonded to xenon sit: the molecular geometry." The package's test checked that no early card names the electron geometry, the open question. Nothing checked the question after it.
- Cost: none reached a student. The wording review caught it before the push.
- Prevention: `tests/guide.test.ts` holds every electron geometry card, for every problem and pick, to never say "the molecular geometry". `scripts/check-browser.mjs` checks the same on water. When two questions follow each other, a card for the first is tested against the answer of the second.

## M-0011 The question built to tell the two geometries apart could not be answered with the wrong kind of name

- Date: 2026-11-17. Team: lewis, learning.
- What happened: Sam asked for the app to tell electron geometry and molecular geometry apart. The electron geometry question offered the five electron geometries only, so a student could not answer "bent" for water. Of 80 possible wrong picks over the 20 molecules, 1 was a molecular geometry.
- Cost: caught in review before the push. The first build would have shipped a question that tests the count of groups and little else.
- Prevention: the picks now hold the molecular geometries that the same number of groups can make (`geometryPicks`, D-0033), with a card for that mistake. For a feature that exists to separate two ideas, list the mistake it must catch and test that a student can make it.

## M-0012 Free build threw on a finished triiodide ion

- Date: 2026-11-17. Team: lewis.
- What happened: `netReason` in `guide.ts` read the first polar bond to say why the dipoles cancel. In I3− no bond is polar by ΔEN, and the dipoles that cancel come from formal charges, so the list was empty and the panel threw. The code had been live since steps 6 and 7 landed. A reviewer printing free build lines for 27 boards found it.
- Cost: a student who built I3− in free build got a panel that stopped updating. No report.
- Prevention: the sentence now covers that case, with a test (`tests/guide.test.ts`, the triiodide ion). The free build tests need boards beyond the guided molecules: ions, molecules with no polar bond, and atoms of one element with unlike formal charges.

## M-0013 A fix made from a reviewer's reasoning, with no run behind it, broke taps on a phone

- Date: 2026-11-17. Team: lead, lewis.
- What happened: a code reviewer traced a path in which the panel's one-time scroll to a question undoes the panel's scroll to a new explanation. The reviewer had no browser and said so. The lead changed the scroll to be decided once, on the first frame after the question arrives. On a phone the answer buttons of step 6 arrive in view and are then pushed down by text that is still growing above them, and the old code scrolled them back. With the change they stayed half hidden, and the phone run timed out on a tap for PCl5 and SF6.
- Cost: two rounds of browser checks, about 90 minutes, on the day Sam asked for the release as soon as possible. Nothing reached a student.
- Prevention: a finding that was traced and never run gets a browser check that shows the fault before any code changes. If the check cannot show it, the finding goes to `HANDOFF.md` as open and the code stays. The change was taken out, and CODE2-1 is listed as open.
- Correction, later the same day: the cause named above was not proven, and the evidence now points elsewhere. The same failure came back after the change had been taken out (SF6, phone, 2 runs of 4), and M-0020 has what the lead then found: the check itself pressed the wrong atom. One passing run after the change was removed was read as proof. The rule above still stands. The claim that this change broke the taps does not.

## M-0014 True bond angles were offered as wrong answers

- Date: 2026-11-17. Team: lewis, chem.
- What happened: the shape table gives one label per row ("90° and 120°", "90°"). The quiz and the exercises filled their wrong picks from the other rows' labels, so PCl5 offered 180° and 120° as wrong, and SF6 and XeF4 offered 180°. Each is a real angle between two bonds of that molecule, and the card said it did not belong to it.
- Cost: none reached a student. A reviewer who read every printed card found it while both parts were still closed.
- Prevention: `alsoAngles` in `src/chem/vsepr.ts` lists the angles a row holds besides its label, with a hand-written table and a check against the ideal positions (`tests/vsepr.test.ts`). Both parts' tests hold every wrong angle pick against it. A wrong pick is drawn from answers that are false for the item, never from "the other rows".

## M-0015 A card or a reveal gave away an answer that was still open, six times, each through a path the tests did not look at

- Date: 2026-11-17. Team: lewis, learning.
- What happened: in the quiz and the exercises, an answer still open on screen was stated by something else:
  - a key-term card whose example had the same counts as the row asked (the electron group card on a row of 3 bonded atoms and 1 lone pair);
  - a reveal for one part that named the next part's answer (the quiz's counts question, and M-0010 in step 5);
  - a card that gave another row's angle for the same molecular geometry;
  - the bond dipole card on HCl, which states the direction asked;
  - the polar bond card ("ΔEN is 0"), on molecules of one element;
  - a hint for ozone's direction that stated its formal charges while resonance was open.
  Three more came from fixes: the bond angle card's corrected note named square planar and linear, which answered step 5 for XeF4 and XeF2.
- Cost: none reached a student, because both parts stayed closed until the checks passed. It took three review rounds on the exercises and two on the quiz.
- Prevention: each part's test now states every open part's answer by hand, in the words a card could use, and holds every card that can open against it (`tests/exercise-terms.test.ts`, "holds every hand fact"; `tests/shapes-words.test.ts`). A test that copies the rule it checks cannot catch a wrong rule: two of these got past such a test. When a sentence changes on a card, read it against every screen the card can open on, not only the screen that prompted the change.

## M-0016 A second Enter skipped a molecule and wiped its answers

- Date: 2026-11-17. Team: lewis.
- What happened: when the control that had the focus leaves the panel, the module moves the focus to the panel's main button. In the guided steps that button is off until the step is done. In the exercises it was "Next molecule", always on, so Enter after any answer went on to the next molecule and emptied the sheet. Pressing the molecule already on screen in the picker did the same.
- Cost: none reached a student. A code reviewer traced it, and the fix has a browser check that presses Enter twice.
- Prevention: a part's main button is the panel's main button only when the screen is finished. `scripts/check-exercise.mjs` types an answer, presses Enter twice and checks the molecule and its answer are still there.

## M-0017 The switch between the two geometries carried into steps that talk about lone pairs

- Date: 2026-11-17. Team: lewis.
- What happened: a pick of "Molecular geometry" on step 5's model stayed set for step 6, step 7 and the next molecule. Step 6 then asked a student to aim the net dipole at a lone pair the model did not draw. The builder's own test asserted that the pick is kept across modes and molecules. In the exercises the switch showed and did nothing.
- Cost: none reached a student. A review of the package found both before the push.
- Prevention: the store ends the pick when the mode, the molecule, the step or the board changes, or the model comes down, and offers the switch only where `canSwitchGroups` says (`tests/board.test.ts`). `scripts/check-browser.mjs` presses the switch in step 5 of every molecule with a lone pair and checks step 6 draws every group. A view setting gets a test for every screen it must not leak into.

## M-0018 A list of ids in an attribute was split on spaces, and one id holds a space

- Date: 2026-11-17. Team: lewis.
- What happened: the exercises wrote the key terms they keep shut into one attribute, separated by spaces. The id `shape:trigonal planar` has a space in it, so the browser check read the list wrong.
- Cost: a check that looked at the wrong terms. A test written to fail when the hook returns fewer terms than the panel found it.
- Prevention: the list is split on a character no id holds, and a unit test parses it back. A list of ids in an attribute needs a separator that cannot appear in an id.

## M-0019 A browser step pressed a control the board refuses, so the step never ran

- Date: 2026-11-17. Team: lewis, platform.
- What happened: the exercises' browser check tested the card for a wrong structure by pressing "+ electron" on water's hydrogen. The board refuses that, because the shell is full, so nothing changed and the check judged a card that was never shown.
- Cost: a failing check that pointed at the wrong fault.
- Prevention: the step now takes an electron off and puts it back. A browser step that changes the board asserts that the board changed before it judges what the panel says.

## M-0020 A browser check failed now and then for weeks of runs, and each time the failure was pinned on whatever had just changed

- Date: 2026-11-17. Team: platform, lead.
- What happened: on the phone size, step 6 of SF6 (and once PCl5) sometimes ended with the bond never answered and a tap that timed out. The check draws the bond's arrow by pressing a point on the middle atom that is clear of every other atom by 9 px. On a touch screen the board gives each atom 10 to 12 px of slack and takes the atom nearer the viewer, so when the slowly turning model had a fluorine just in front of sulfur, the press landed on that fluorine. The arrow ran from fluorine to fluorine, the board ignored it, and the check tried the same thing four times. Whether it failed depended on where the model's slow turn was when the step opened.
- Cost: the lead blamed it on his own scroll change (M-0013) and took that out, then blamed machine load, then the 3D board package after a build before it passed once and a build after it failed once. About two hours of the release went to this. The app was never at fault.
- How it was found: the check was run with a line printed at each drag and no extra waiting, until a run failed. The failing run showed four drags from near sulfur's edge, each reported as pointing at fluorine and none accepted.
- Prevention: the check's clear margin is 14 px on the phone size, more than the board's largest touch slack (`clearPoint` in `scripts/check-browser.mjs`). After the change SF6 passed 6 runs of 6 under a load average of 30 to 60. A check that fails some of the time is run again with its own steps printed until a failing run is caught, before anything is blamed. One passing run after a change is not evidence that the change fixed it: say how many runs failed before, and run at least that many after.

## M-0021 The net dipole label fix checked the label against the panels only

- Date: 2026-11-17. Team: lewis.
- What happened: af57d17 moved the net dipole label beside the arrowhead when it would sit under the strip of checks on a phone, and its browser check tested the label against `.mb-top`, `.mb-ledger` and `.mb-checkbar` only. The phone screenshot of ClF3 in step 6 then showed the moved label under an F atom and its δ− tag. The same session had also left open, from the entry before, that δ tags sit on the electron counts on the flat drawing, which has the same cause: each tag went to one fixed place with no look at what was already there. The fix was deployed with both.
- Cost: one deploy with a label that could still be covered.
- Prevention: the scene places the δ tags and the net dipole label with `placeTag()`, which tries places in order and takes the first that covers no atom, count, tag or panel. `scripts/check-browser.mjs` (`tagClashes()`) checks every shown δ tag and net dipole label against the atoms, the counts and each other for every polar molecule in step 6 and for free build water on the flat drawing and the 3D shape.


## M-0026 Wrong-answer cards named the answer of another part that was still open

- Date: 2026-11-27. Team: lewis. (Numbers 22 to 25 are taken on the MO build's branch and reach main when it merges.)
- What happened: in the shapes quiz, a counts question for 2 bonded atoms and 3 lone pairs (XeF2) asks for the electron geometry and then the molecular geometry. A first pick of "linear" for the electron geometry got the card "Linear is the electron geometry for 2 electron groups." while the molecular part, whose answer is linear, was still open, and the card stayed on screen above it after the second miss. The exercises had the same card for ICl2- ("Linear is the electron geometry for 2 electron groups, the number of atoms bonded to iodine."), with the molecular part open beside it. The exercises also had the reverse case: a molecular geometry pick that is the molecule's electron geometry got a card naming it while the electron geometry part, whose answer it is, was open beside it. For water: "Tetrahedral is the molecular geometry for 4 bonded atoms and no lone pairs around the middle atom." A sweep found 68 such cards on 17 molecules. The live site showed all of them to students. The tests that scan cards against open parts skipped any answer that was also the student's own pick (`tests/shapes-words.test.ts` COPY-3 even pinned the first leaking lead), so a pick that is wrong for one part and right for another passed. A random-deal browser check found the first case once in about 13 desktop runs (PM-2026-11-27-k1 C).
- Cost: cards that hand a student the answer of the next part, live until the fix deploys.
- Prevention: `tests/shapes-leak.test.ts` runs every wrong-answer card of the shapes quiz (every row, question kind, wrong pick and try) against the answer of every part still open on that screen, with the answer patterns of `scripts/check-shapes.mjs`, and `tests/exercise-words.test.ts` does the same for every card of the exercises. The student's own pick is let through only for the part it was picked for; another part's answer is let through only once that part is answered. A card for a pick that is another open part's answer says what the pick is, without its name, and every count in its lead is the pick's own. The first reverse fix ("Your pick has an atom in every place around oxygen and no lone pairs.") named no shape but told the student the pick had oxygen's places, which confirmed the open electron geometry; the learning review caught it, and no name-matching sweep could. `tests/exercise-words.test.ts` now also checks that no card states the molecule's electron group count or matches the pick to the molecule's places while the electron geometry part is open. A card that confirms an answer without naming it needs a reviewer who reads the rendered card, as well as the sweep.
## M-0022 A failed read of the saved list let the next finished problem wipe everything saved before

- Date: 2026-11-26. Team: shell. Found by the MO plan's audit (`platform.md` §3.1 on Sam's machine), not by a student.
- What happened: `load()` in `src/shell/progress.ts` caught a failed `getItem` and published the list it had in memory, which was empty. `useProgress` then reported the list as ready, the Lewis board opened with nothing finished, and the first finished problem was written as the whole list over the stored one. A stored text that was not valid JSON took the same path. A `record` made before the first read landed also wrote only its own ids, and two quick writes had no order between them.
- Cost: none measured; no student report. A phone that failed one storage read would have lost every finished molecule.
- Prevention: D-0040. `src/shell/progressStore.ts` writes a list only after a successful read and merges memory into it, retries a failed read before each write, and runs the writes for each list one after another. `tests/progress.test.ts` holds the cases: a read that fails once or twice, a write before the read, two writes back to back, bad JSON, and two lists that never touch each other.

## M-0023 The kit plan moved CSS out of the one stylesheet that leaving text is drawn with, and the kit proof could not see it

- Date: 2026-11-26. Team: design, lead. Found by the K1 build session while reading `src/modules/lewis/ui.ts` before the CSS move, not by a check or a student.
- What happened: the plan (`platform.md` §2.2 and §2.3, on Sam's machine) moves the Lewis module's base CSS, the ball, the text transitions, the buttons, the coach card, the glow and the term card to `src/kit/kit.css` in K1, as rules that only move. When text leaves a region, `deflate` in `ui.ts` draws a copy of it in a closed shadow root, and `ghostStyles` copies into that root the one document stylesheet whose rules include `.mb-step`. The web build writes each imported CSS file as its own stylesheet (`dist/_expo/static/css/` holds `styles-*.css`, `shapes-*.css` and `exercise-*.css`, built at ef0a971), so after the move the leaving copies would lose every kit rule, the `mb-deflate` keyframes and the custom properties the Lewis rules read. The kit proof would not have caught it: `snap-dom.mjs` emulates reduced motion, and under reduced motion no text leaves with a copy.
- Cost: none. The CSS move was held in K1 and nothing shipped.
- Prevention, proposed for the lead to decide: the CSS moves in K2 together with `ghostStyles` (its transition engine row), and the copy then reads every sheet the module uses. Before that move lands, a check with motion on has to look at a leaving copy's computed styles against the text it copies. [TBD: which script holds that check; the lead decides with platform.]

## M-0024 A run of back-to-back browser suites took the lock again the moment it gave it back, so no other run could get in

- Date: 2026-11-26. Team: design. Found by the K1 build session when its own `snap-dom.mjs take` waited 20 minutes for `browser.lock` and stopped.
- What happened: the K1 session's script ran the 14 Lewis suites in a loop and took the lock before each run with `mkdir`, gave it back with `rmdir` after it, and went straight to the next `mkdir`. `scripts/lib/browser.mjs` tries again every 30 s, so a run waiting on the lock almost never found it free. The snapshot that waited was the session's own; another session's checks would have met the same wall.
- Cost: one branch snapshot lost and rerun later; any other session that wanted a browser in that hour would have timed out.
- Prevention: a script that runs browser suites back to back waits at least 40 s after each `rmdir`, longer than the library's 30 s retry, before it takes the lock again. [TBD: a line in `docs/platform/verify.md`, platform's call.]
- Done 2026-11-27 (platform, P-GHOST): the lock runner, `node scripts/lib/browser.mjs --locked <command>`, waits 40 s after it gives the lock back, and `docs/platform/verify.md` says shell loops use it. `tests/browser-lock.test.ts` checks the gap.

## M-0027 The free-build path of the browser helper library dropped no atom at 390 x 664 and 320 x 568, and it was only ever run at desktop and 390 x 844

- Date: 2026-11-27. Team: platform. Found by the K1 reviewer, whose screenshots of free build failed at 390 x 664 on both builds ("Cannot read properties of undefined (reading 'id')"); the P-GHOST session found the cause.
- What happened: `freeThree` in `scripts/lib/lewis-path.mjs` (P-LIB) dragged each atom in a straight line from the tray to points taken from the canvas's box. At 390 x 664 the free-build tray is wider than the screen and scrolls sideways (`.mb-tray` scrolled 119 px; the chips are `touch-action: pan-x`), and the drag from the oxygen chip to the middle went more sideways than up, so the browser scrolled the tray and sent `pointercancel` instead of a drop. At 390 x 664 and 320 x 568 the points from the canvas's box also fall outside the part of the board that takes atoms (`board.px` in `window.__mb.scene.debugPoints()`, 160 x 103 px at 320 x 568), where the app refuses a drop. `snap-dom.mjs` takes desktop and 390 x 844 by default, so no run had used the path at a shorter phone size.
- Cost: the K1 reviewer's free-build screenshots at the phone primary size were missing on both builds. Nothing a student sees: the app behaves as designed, and a finger that starts upward places the atom.
- Prevention: `fromTray` in `lewis-path.mjs` waits until a press on the chip would land in it (`aim`; a chip still growing in takes no taps, and one P-GHOST run at 1360 x 840 started its drag on `div.mb-dock-mid` for that reason), starts a touch drag with 24 px straight up where the tray scrolls sideways (only there: the extra leg moved the dropped atoms by 0.4 to 0.7 px at 1360 x 840 and 390 x 844, which `snap-dom.mjs` would see), `freeThree` keeps its old points where they are on the board and uses points inside `board.px` where they are not (so snapshots at desktop and 390 x 844 do not change), and it stops with a message when the first atom does not land. `check-ghost.mjs` runs the path at 1360 x 840, 390 x 664 and 320 x 568 every time.

## M-0028 The ghost check read two originals while their hover color was still fading, and the copies were blamed for it

- Date: 2026-11-27. Team: platform (the check), design (found it). Found by the K2 build session while tracing the two board copies the P-GHOST baseline listed as losing a background.
- What happened: before each input, `check-ghost.mjs` waits for the regions' animations to end, then moves the mouse to the corner, waits 60 ms and reads every element "at rest". The mouse had just pressed the sigma + button (and, on the shape step, hovered a key-term word), and both have a 0.15 s `background` transition. A scratch copy of the check that also read each element at its redraw (`k2c/exp/ghost-both.mjs`, run on the branch build at 1360 x 840) showed the rest read catching each transition at its first frame: the + button read `rgb(230, 225, 250)` (its `:hover` color) with a `background-color` transition running at 0 ms, and the key-term word read alpha 0.26 the same way. About 300 ms later, at the redraw that removed them, both read their resting color (`rgb(244, 241, 255)`, alpha 0.13), and their copies show that. The copies were right; the check compared them with a read from before the fade.
- Cost: two of the 666 baseline failures, and the K2 lead's ruling asked the painter to fix a loss that does not happen. K2 added no workaround for it in the check (`git diff lead/mo-hooks -- scripts/check-*.mjs` stays empty).
- Prevention, for platform: `before()` in `check-ghost.mjs` moves the mouse first and then waits for `atRest()` (which already waits for any running transition in a region), or reads an element at its redraw when the rest read had a transition running. [TBD: platform's change; until then the two ids stay on the expected-failure list, with this entry as the reason.]
- Fixed (platform/ghost-timing): `before()` now waits, after the mouse moves, until no transition or animation runs on a region's element or any ancestor of one (capped at 1 s; `settleCapped` in `index.json` counts the waits that hit the cap). `diff` keys each copy by `stableKey` (screen, region, piece, text and where its original sat in the region), with the old key kept as `inputKey`.
## M-0025 A one-off screenshot script would have removed another session's browser lock

- Date: 2026-11-27. Team: design. Found by the K-MOTION session while its own script was still waiting, before it ran anything.
- What happened: to screenshot the σ and π glyphs, the session wrote a shell loop that tried `mkdir browser.lock` for up to 30 minutes and then tested `[ -d browser.lock ]` to decide whether it held the lock. That test is true when anyone holds it, so after 30 minutes of failing it would have run its browser and then `rmdir`ed the other session's lock while that session's phone suite was still running.
- Cost: none. The script was stopped while it was still waiting (no screenshot, no `rmdir`) and rerun with a flag set only by its own successful `mkdir`.
- Prevention: a script that takes `browser.lock` by hand records that its own `mkdir` succeeded and removes the lock only on that record. Scripts that can use `scripts/lib/browser.mjs` take the lock through it instead of by hand.

## M-0029 The kit cue kept a frame loop running in Still while anything glowed

- Date: 2026-11-27. Team: design. Found by M-GUIDED's `still` check (loop census, both sizes).
- What happened: `createCue` in `src/kit/cue.ts` asked for a frame every frame while a glow or the hand was on (`sleep: true`, MO) or always (`sleep: false`, Lewis), with no case for Still. DESIGN-SPEC §6.4 and §7.3 want 0 loops in Still. The W4a check-mo `still` census passed only because no part had a cue yet, so nothing glowed. Lewis under reduced motion ran the cue loop the whole time too.
- Cost: M-GUIDED's `still` check failed at both sizes; a kit fix before W4b goes on.
- Prevention: `tests/kit-cue.test.ts` fails when the cue asks for a frame in Still while a target glows. `check-mo.mjs` turns a glow on in Still (`?cue=probe`, woken through `__mo.store`) and runs the loop census with it on.

## M-0030 Two kit rules leaned on the Lewis root: icons drew nothing in MO, and picture labels lost their anchors

- Date: 2026-11-27. Team: design. Found by the M-TERMS design gate (`plan/reviews/w4b-mterms-design-r1.md` on Sam's machine).
- What happened: the kit's ICON paths have no stroke of their own. The only rule that gave them a stroke and a size was `.mb svg` in `src/modules/lewis/styles.css`, which never matches under `.mo kit`, so the term card's close button, the feedback line and the coach card's lead showed no icon in MO. And `.kit .mb-pic-svg text { text-anchor: middle }` in `kit.css` beat the `text-anchor` attribute MO's card pictures set on each label, so orbital names and left-aligned labels were drawn centered on the wrong point.
- Cost: a blocking and a major finding at the M-TERMS gate.
- Prevention: K2 moved rules into `kit.css` but left the ones a kit piece needs from a module's own sheet; a kit piece is now checked under `.mo kit` as well as `.mb kit` (the M-TERMS screenshots before and after this fix, `docs/verified.md`). A kit CSS rule on an SVG text never sets a property that a module's markup sets as an attribute.

## M-0031 A close played the entrance's keyframes in reverse, and seeking paused frames hid that it would jump

- Date: 2026-11-27. Team: design. Found by the termcard-polish session itself, before commit.
- What happened: the first build of the term card's phone close played `mb-sheet` and the scrim's `mb-dim` again with `reverse`. A CSS animation whose name stays the same is updated in place, not started again, so the close kept the entrance's clock, which had ended long before: at the press the scrim's animation already stood past its end (the probe read 200 ms of 180) and would have dropped to its last frame at once. The frame screenshots did not show it, because they paused every animation and set its `currentTime` by hand.
- Cost: one rebuild and one more locked run.
- Prevention: each close has keyframes of its own (`mb-sheet-out`, `mb-dim-out`), and `tests/kit-termcard.test.ts` fails if a close rule reuses an entrance's keyframes. A motion check that seeks paused animations also samples the same motion at full speed, frame by frame from the press (`liveClose` in the session's frames script, `docs/verified.md`).

## M-0032 The kit cue kept a frame loop running in Full and Lite while anything glowed

- Date: 2026-11-28. Team: design. Found against MO's board checks: DESIGN-SPEC §6.3 frame budget and check-mo `motion` "no rAF loop at idle" in G4.2 with the panel's stepper glowing.
- What happened: M-0029 took the loop out of Still only. With motion on, `createCue` still asked for a frame every frame while a glow or the hand was on (`sleep: true`, MO) or always (`sleep: false`, Lewis), though a resting glow is drawn once and its pulse and the hand's poke are CSS animations. The `motion` idle census passed only because no part's cue glowed in G4.2 yet.
- Cost: a kit fix before the panel's stepper cue lands.
- Prevention: the cue draws on events in every tier (the M-0029 list, plus transitions and animations that start) and follows per frame only while `busy()`, a finite transition or animation, a carry or an acted-out drag runs, stopping on the first frame where nothing moved; `sleep` is gone. `tests/kit-cue.test.ts` fails when a static glow asks for a frame after the first draw with motion on, or when a moving target is not followed per frame. The diagram board's hand wait names its end with `again`. Proof runs in `docs/verified.md`.
## M-0033 Lock runners looked hung after their command finished, and runs gave up after 30 min waiting for the lock

- Date: 2026-11-28. Team: platform. Reported by the M-FOUND build session (three runners it killed by hand); the 30 min give-ups came from several W4b sessions the same night.
- What happened: the M-FOUND session's transcript shows each "hung" runner was in its 40 s gap. It killed them 3 s, about 20 s and 23 s after the command printed its summary, and each time the lock was already back: once the owner file was gone, once another session's runner (pid 68124) already held it. The runner printed nothing during the gap, and the session filtered the wait lines out of its logs (`grep -v "held by"`), so a runner still waiting for the lock also looked hung. A command that leaves a grandchild holding stdout does not keep the runner alive: it gives the lock back on the command's `exit` and never waits on the pipes (new test). The 30 min give-ups named ten different holder pids, each still running, so the lock was busy, not stuck. There is no queue: a run that starts while the lock is free takes it ahead of runs that wait 30 s between tries, and with several sessions each running suites of several minutes, a waiter can miss every free moment for 30 min. One real leak turned up: SIGHUP (a closed terminal or a stopped agent shell) killed the runner without its exit handler and left the lock behind with a dead pid, which every other run then waited 30 min on.
- Cost: chained runs cut short by hand and rerun; several sessions lost 30 min each to lock waits.
- Prevention: the runner prints `gave the lock back; waiting 40 s` with the exit code after it gives the lock back. The first wait line and the 30 min message name the holder's pid, how long it has held the lock and its command. SIGHUP gives the lock back like SIGINT and SIGTERM, in the runner, `withLock` and `acquireLock`. `tests/browser-lock.test.ts` checks the grandchild case, that the lock is free within 1 s of the command's exit and stays free through the gap, SIGHUP, and the holder lines. [TBD: a queue so waiters take the lock in order; the lead decides with platform.]

## M-0034 The guided panel's paint dropped the board's dock when the phone was held sideways

- Date: 2026-11-28. Team: mo (M-GUIDED). Found by M-DIAG's board check at 844 x 340 ("the bank is on screen": no `.mo-bank` in the page) in the M-GUIDED fix round 3 run.
- What happened: held sideways under 500 px tall, the board moves its dock to the top of the panel (`panel.prepend(dock)` in `diagram/board.ts` `size()`). The panel's paint writes the whole panel region's HTML (the painter sets the aside's `innerHTML`), so every paint after that took the dock out of the page, with the bank in it. M-GUIDED's own runs passed sizes `1360x840,390x664` by hand, so no run of the panel's checks ever reached 844 x 340.
- Cost: two failing board rows in one run and a design blocker (design gate r1).
- Prevention: the panel's paint notes whether the dock sits in the panel and puts it back after painting (`ui/panel.ts` paint). The panel's subcommands now run at the default sizes, which include M-DIAG's 844 x 340, and `check-mo guided` passes there (604 of 604).

## M-0035 H2's end frames vanished on the first redraw after the film

- Date: 2026-11-28. Team: mo (M-FOUND). Found by the design gate, round 1 (`plan/reviews/w4b-mfound-design-r1.md`, blocking in all three critics).
- What happened: `waves.ts bloomFrame` wrote the end state (covers at scaleX 0, density at 0.85, node at full height) only as inline styles, while the CSS rest state was the start of the film. Any store change after the film ran `draw()`, which rebuilt the stage with innerHTML, so F1-4's sum and density, F1-5's node and the F1-P density went back under their covers in every tier, Still included. The panel's line then described a picture that was no longer on screen. `check-mo found-motion` checked the end frame right after the shot and never after a redraw.
- Cost: every H2 reveal failed the gate; fix round 2.
- Prevention: the end frame is the CSS rest state and each film sets only its start state inline, with the inline values cleared at the end; the board does not rebuild while a film runs. `check-mo found-motion` forces a redraw after H2.bloom and H2.node and checks the density, covers, node and sum in all three tiers.

## M-0036 Two items in a row with the same entry kept the first item's screen state

- Date: 2026-11-28. Team: mo (M-FOUND). Found by the code review (`plan/reviews/w4b-mfound-code.md`, finding 2).
- What happened: `part.ts` rebuilt a screen only when the screen or the entry changed. L0's shapes set and L1's independent phase each have a one-item pool, so a returning F0-3i or F1-I opened with the same entry: F0-3i kept its rings (the answer on an "across" item), and F1-I kept its reveal lines, cards and tried set, so the verdict landed before C + 120, Q1's card skipped its hold, and the hand never came back. Every mo-flow test was pure and only ever answered right, so no test saw a returning item.
- Cost: a give-away on F0-3i and wrong timing on F1-I; fix round 2.
- Prevention: `actions.foundOpened(before, s)` names a fresh opening (a new entry, or the same entry with its answers cleared) and the part rebuilds on it. `tests/mo-flow.test.ts` runs L0's shapes set and L1 to their gates with misses on F0-3i and F1-I and checks that each reopened item starts with no answers, wrong tries, hints or drafts; `check-mo found` reopens both in the browser and checks for no ring, pill, card or reveal line.

## M-0037 L10's test-out and Practice again could never finish: the gate needs O2, the independent pool has none

- Date: 2026-11-30. Team: mo (M-PLAYFIX). Found by the model-level playthrough (`tests/mo-play.test.ts`, P-PLAY, PLAY-2), not by any review or browser check.
- What happened: L10's gate is one pass of O2's G5.1 and G5.2 plus the three compare items (ladder MO-L10 gate). O2 runs as L10's faded phase (PM S-6), and the independent pool is the three compare items and F2²⁺. "I've done this before" and "Practice again" both call `testOut`, which opens the independent phase (ladder §5 item 5), so O2 never ran and `gateClosed` waited for it forever while the streak climbed. Every check of L10 started from Start, where faded O2 runs first.
- Cost: a student who tested out of L10, or was sent to Practice again on it, could never finish the lesson.
- Prevention: L10's test-out opens O2 first in the independent phase, then the compare items, which is P3's evidence for L10 (ladder §5: "O2 and the compare items"). H7, the reveal of PR-O2-LEWIS, plays only when that prediction was made, so the test-out's O2 (and O2 back after a reset, which had the same gap) gets G5.1's own right line in place of an empty film. The playthrough's test-out row for L10 now requires the gate to close as `done-before`, and `tests/mo-flow.test.ts` (M-PLAYFIX) checks the opener.

## M-0038 L4 and L5's independent Next brought back the finished entry and counted it again

- Date: 2026-11-30. Team: mo (M-PLAYFIX). Found by the model-level playthrough (PLAY-3).
- What happened: L4 and L5's spiral lists held their own independent pool's species (He2, H2⁻, He2⁺), so starting the independent phase queued every pool entry with a wait. The round skips waiting entries, found none, and `guidedNextEntry` returned the state unchanged: the finished entry stayed on screen, and every press of Next ran `endEntry` on it again. H2⁻'s streak went 0/2, 1/2, 2/2 with no new answer, so pressing Next could close the gate. After a spiral entry nothing on screen changed.
- Cost: a gate that pressing Next alone could close, and a Next that looked dead.
- Prevention: L4's spiral is L3's species outside L4's own pool, and L5's is L3 and L4's outside L5's (ladder §2.4 layer 2: a spiral entry comes from an earlier lesson's pool). When every pool entry waits, `guidedNextEntry` opens the queued entry with the shortest wait, so it never hands back the finished entry. That can bring a missed entry back before its 1 or 3 others have run (A-25), which only happens when no other entry is free. `tests/mo-flow.test.ts` (M-PLAYFIX) checks that no lesson's spiral list holds its own independent entries and that Next always opens a fresh entry; the playthrough fails on a Next that changes nothing.

## M-0039 G5.1 kept the glow on Check after a wrong Check, where Check takes nothing

- Date: 2026-11-30. Team: mo (M-PLAYFIX). Found by the model-level playthrough (PLAY-1).
- What happened: after a wrong Check that marked a paired electron, `cueViewOf` called the marks changed whenever any mark was on the board, so the glow stayed on Check. The same marks again are not a new try, so Check did nothing. The steppers move the glow back to the input after a wrong Check because their draft equals the last wrong answer; the marks live on the board, outside the draft, and had no such test. The how-to line still read as if nothing had been checked.
- Cost: a student told to press a button that does nothing, with no line saying what to change.
- Prevention: G5.1's cue counts the marks as changed only when they differ from the last wrong Check's marks, so the glow moves to the electrons; the how-to line after a wrong Check says to change the marks. The playthrough fails when the cue names a place where no move changes anything, and `tests/mo-flow.test.ts` (M-PLAYFIX) checks the cue and the line.
## M-0040 A practice part row's key value held the value's markup unescaped, so its text spilled onto the page

- Date: 2026-11-30. Team: mo (M-PRACTICE). Found in the design gate's evidence (`evidence/m-practice/r1`, sheet-p7-dir and sheet-finished).
- What happened: each part row's `data-kv` was `state|value|open`, and an answered row's value is markup (an orbital name in a span with a class). Its first quote ended the attribute, so `σ2p below π2p|false">` and the configuration's tail showed as text in the panel, and the configuration also ran 50 px past the panel's edge. `check-mo practice` looked for sideways scroll on the page only, not inside the panel, and never read the panel's text for markup.
- Cost: a broken finished sheet on every size; one fix commit and a recheck.
- Prevention: `piece()` escapes the key value (and the rows now change in place with an empty key), and the row wraps its value. `check-mo practice` reads the finished sheet's panel for its own overflow and for markup shown as text; both rows went red on the old build (50 px, `|false`).

## M-0041 The board's fill demo stayed on the board after the first electron in practice

- Date: 2026-11-30. Team: mo (M-PRACTICE). Found by both design gate critics (blocker), in every desktop Full screen after part 2.
- What happened: the board clears its fill demo (the see-through ball and its orbital tag) only from its own cue frame, when the bank's glow ends. Practice called that frame only while the bank glowed, so a first electron placed while the demo was carrying left the ball and the "σ*2p" tag in the fx layer for the rest of the session, quiz included, where it read as a 13th electron in O2.
- Cost: a design blocker; fix round 2.
- Prevention: practice calls the board's cue frame once more when the bank's glow ends, from its cue frame and from its paint. `check-mo practice` waits for the demo to carry, fills over it and checks no `.mo-ghost.is-demo` or lit snap tag is left; that row did not go red on the old build (the check's path never left the ball behind), so evidence r2 is the proof the demo is gone [TBD: a path that reproduces it].

## M-0042 Practice's panel paint dropped the board's dock when the phone was held sideways

- Date: 2026-11-30. Team: mo (M-PRACTICE). Found by `check-mo practice` at 844 x 340 (no undo to press in part 3).
- What happened: the same mistake as M-0034 in a new part. Held sideways the board moves its dock into the panel, and practice's paint rewrote the panel region's HTML, so the bank, undo and clear left the page for the whole fill. M-0034's fix lived in `ui/panel.ts` only, and practice's own runs had used 1360 x 840 and 390 x 664 until its last round.
- Cost: the fill could not be undone held sideways; two reruns.
- Prevention: practice's paint notes whether the dock sits in the panel and puts it back after painting (`practice/part.ts` paint, as `ui/panel.ts` does). `check-mo practice` at 844 x 340 presses the dock's undo in part 3. [TBD: the panel region could keep the dock outside the painted node so no part can drop it; the lead decides with M-DIAG.]
## M-0043 Free build's CSS reused foundations' class names

- Date: 2026-11-30. Team: mo (M-FREE). Found by the builder while reading check-mo's 3D and foundations failures, then confirmed by the M-FREE code review (`plan/reviews/w5-mfree-code.md`, "Proposed test for the CSS class clash").
- What happened: free build's first commit (e068439) wrote `mo-fline`, `mo-fnote` and `mo-fconfig` in its markup and styled them in its own `mo.css` section. Foundations already used all three (`foundations/panel.ts`, `foundations/l0.ts`; `mo-fnote` passed as a function argument), so free build's rules restyled foundations' lines. Nothing checked that a class mo.css styles belongs to one package.
- Cost: one rename commit (82bfbab) and a rerun of every MO browser mode the batch had already run.
- Prevention: `tests/mo-css-owners.test.ts` reads every `mo-…` token in each file (not only `class="…"`) and fails when two package folders (`free/`, `foundations/`, `map/`, `practice/`, `orbital3d/`) use one styled class with no shared folder using it and no `SHARED` row giving the reason. It is red on e068439 with the three classes named, and its planted fixture keeps a regex change from passing silently. Free build's classes now take the `mo-free-` prefix.

## M-0044 Free build's pinned head covered the charge stepper after a fill on a small phone

- Date: 2026-11-30. Team: mo (M-FREE). Found by `check-mo free` at 320x568 (full and still) on 28b8d13: after N2 is filled with Fill for me, the press on + "would land on span.mo-pv-sticks".
- What happened: on a phone the free head (formula plus pair view) is sticky. The panel's `scroll-padding-top` reads `--mo-sticky-h`, which the guided panel and practice's sheet set for their own heads, but free build never set it. A scroll that brought the charge row into view (a press, focus) left it under the head.
- Cost: two browser runs of the free mode and one wrong first fix (6b507a1 resets the scroll on a species change; it holds, but it did not cover a scroll after a fill).
- Prevention: free build's paint sets `--mo-sticky-h` from its own head, as practice does. `check-mo free` at 320x568 presses + after a fill through real input, so the press fails when the head covers it again.

## M-0045 Free build's leak test read the pair view with no memory, so the distance answer to L13 got through

- Date: 2026-11-30 (found), 2026-12-05 (fixed). Team: mo (M-FREE). Found by the M-FREE code review round 2 (`plan/reviews/w5-mfree-code-r2.md`, R2-M1). The lead asks for a number.
- What happened: `READS` had no row for L13, and its comment said free build "ranks nothing". The pair view still moved the atoms 0.2 d per unit of bond order on each charge step and showed "Not to scale", which answers L13's "which has the shortest bond" from L4 on. `tests/mo-free-leak.test.ts` called `freePair(r, null, solved)` with no memo, so every pair it read sat at the middle distance and the test could not see the distance at all.
- Cost: one fix round item; the gate and code reviews of round 1 passed it.
- Prevention: `READS.length` is L13 and `freePair` holds the middle distance before it. The leak test walks the charge stepper over every open element with the memo carried as `free/part.ts` carries it (`chargeWalk`), red on 1fd7694 with 50 off-middle states. A leak row reads each answer the way the part builds it, state carried across steps included.

## M-0047 The shot check's map path opened the next page before H9.again and H9.chips played

- Date: 2026-12-05. Team: platform (P-SHOTS). Found by `check-mo shots`' own played-rows check (missing: H9.again H9.chips) at 1360x840 Full.
- What happened: the map block reused M-MAP's evidence path, whose film step waits for the beat times. The shot check passed a film step that only ran the store write, so the path's next page open came before the gate's shot started, and those two shots never played or got judged.
- Cost: two rows unguarded on the first runs; one debug run.
- Prevention: the map block's film step waits for a new shot to start and end (`shotAfter` in `scripts/check-mo-shots.mjs`); each block fails any row it names and did not play, and a chain still playing when the path moves on is a failing record.

## M-0048 The shot guard judged lineup names, questions and choices as early answers

- Date: 2026-12-05. Team: platform (P-SHOTS). Found by the first `check-mo shots` run on the current build: 18 failures, most of them labels that arrive with a shot's action (H10's lineup names in its B, the next question after a worked move).
- What happened: the guard treated every new text piece in the end frame as the shot's payoff, while DESIGN-SPEC P2 only times chips and words of the answer.
- Cost: a full round of false failures to sort by hand.
- Prevention: only answer pieces count (`PAYOFF` in `scripts/lib/shot-guard.mjs`: feedback lines, reveals, verdict marks, the done line and buttons, chips); after an S1 step words are judged against S1 + 120 ms (lead ruling 2026-12-05, `AFTER_S1`, `earlyOf`, tested in `tests/shot-guard.test.ts`).

## M-0049 A foundations screen took presses on its next targets before the right answer's moment started

- Date: 2026-12-05. Team: mo (M-RIGHT). Found by `check-mo right 1360x840,390x664 full,still` on the paused builder's work: 12 rows failed, "took presses at 0 ms" (F1-6 count, F1-I q1, F2-1 s, F2-L count, F1-P1, F1-P2, at both sizes in Full).
- What happened: to let a press on the screen skip a film, mo.css's no-press rule was moved from the moment's hold (`data-mo-right`) to its read pause only (`data-mo-pause`). The pause starts when the why-line shows, so from the answer until then the next part's targets on the screen took presses.
- Cost: one browser round, and a change that would have let a student answer the next part during the moment.
- Prevention: the screen takes no press while a moment holds and no film runs, or during the pause (`data-mo-film` from foundations/shot.ts `runFilm`); `tests/mo-words.test.ts` (M-RIGHT) checks the rule and the film mark, and `check-mo right` rows catch the early press.

## M-0050 A chip added to F2-6's strip pushed σ1s under the panel on short phones

- Date: 2026-12-09. Team: mo (W6 FD16). Found by the lead's post-landing `check-mo found` at 375x548 and 320x568, Full and Still (4 rows each), live on the deployed site.
- What happened: FD16 added "Electrons placed" to F2-6's strip and let the strip wrap. On a phone each chip took its own row, the head grew by 48 px, and the diagram's size, set from a fixed head height, stayed the same, so σ1s, its label and its arrows went under the panel. FD16's own rows ran in `found-w6`, which does not measure the diagram; `found` at the short phones was not run before the landing.
- Cost: a regression on the live site and one fix round.
- Prevention: the strip's chips pair up on two rows on an upright phone (`mo.css`, after the FD16 rules). A change to anything above F2-6's diagram runs `check-mo found` at 375x548 and 320x568, where the F2-6 rows measure σ1s against the panel's top edge.

## M-0051 The board's spoken line moved a frame late and landed inside H3.forms, before its C

- Date: 2026-12-09. Team: mo (W6-C). Found by the lead's release matrix on ae48bde: `check-mo shots` found block, "H3.forms at L3/h2 G3: no payoff piece before C ("sigma 1s, 2 electrons. 2 of 2 placed." 1134 ms early)" at 390x664, 375x548, 320x568 and 844x340 Full; e26f731 passed.
- What happened: W6-C (w6-code.md item 20) made the board's live line (`.mo-say`, a payoff piece for the shot guard) empty itself and fill on the next frame every time, so a repeated refusal is heard twice. F2-4's second electron writes "2 of 2 placed" there and starts H3.forms; written a frame later, the line was no longer in the page at the release of the tap that started the shot, so it showed inside the shot, a second before C. On e26f731 it was written with the move and already there at the release.
- Cost: four failing release rows and one fix round.
- Prevention: `speakLine` (`diagram/model.ts`) writes a new line at once and keeps the empty-then-fill only for the same line said again; `tests/mo-diagram.test.ts` (fix/h3-forms) holds both. A change to when a live line is written runs `check-mo shots` at a phone size: the found block's H3.forms row catches a line that lands inside the shot.

## M-0052 R2's turned tray and R4's landscape band each broke a phone row that R1 passed

- Date: 2026-12-12. Team: mo (fix1). Found by the lead's matrix on main 04cc72a against R1 (5210).
- What happened: (1) `check-mo 3d phone` at 375x548 and 320x568, and `3d desktop` at 1360x840: the 3D card opens in free build with no lesson solved, which R2's camera (`ui/director.ts cameraOf`) stands in the atom view, so the tray is turned (`matrix3d(0.9, …)`). The sheet moves the board host up by the px it measured (`orbital3d/part.ts placePhone`); on the turned tray a 126 px move lifted σ2s's row 116 px and the sheet's top sat 11 px over the row ("2 of 5 points covered"); on a desktop the turned tray also put the poster card above the board host and kept the dim layer through a reduced-motion close. With the tray flat, the desktop card still covered the MO column: `placeDesktop` placed it beside a 220 px column about the board's middle, and R3's fitted layout draws that column 312 px wide (320.5 to 632.5). (2) `land` item 1 at 844x340: R4's grape band kept its 8 px sides inside the scroll's 16 px padding, so the head's row lost 16 px (268 to 252) and the pair view's slot gave them up: d 17 against at least 21. (3, round 2) `land 375x548 still` item 6: at G6 a short phone's head scrolls with the content (`data-mo-headfree`), but the scroll padding still counted it (`--mo-sticky-h` + 12). R4's 52 px head took that from 40 to 48 px, so G6's first well row (361 to 387 in a scroll from 339) lay wholly inside the padded strip; a scroll into view (Playwright's, before each press; a browser's own on focus) then centred it, 94 px down, under the dock. (4, round 3) `extras-x` X1 N2 on every phone in Full and Lite: foundations' `fitPhone` sizes the board row from the screen's drawn boxes, and a molecule's opening poses R2's tray in the atom view (0.9 and a tilt) before it goes flat; measured in that pose the stage read about 35 px short (board row 233 px, 268 in Still), so the lowest level sat under the panel. (5, round 4) `shots --only=map` H10 at 1360x840: the map path opens /mo unpinned, the tier drops to Lite partway, and R2 had put the page sky's bubbles in the wind-down, which lets each mid-rise bubble finish a 17 to 26 s rise; the rest rule counted that as motion, so the redraw check never ran. (6, fix2) `land 1360x840 full` hand-off W4 (1 run in 3 on main, 0 in 3 on R1): F2-6's panel does not draw the map's lesson note, so map/part.ts put it back after every repaint, after the painter had measured where its pieces slide; each + slid the pieces by the note's 145 px, and a press aimed at Check landed on the panel 50 ms later. R1 slid the same way and its timing missed the window. (7, fix3, lead) `map 1360x840` H10's B beat 41 to 58 ms late, 3 times on main cbea3f8 and 0 times on d05de04: fix2's `keepNote` put the note back on any repaint of the lesson it names, without the map's own rule that drops it once the lesson has an answer, so a repaint that ran before the map dropped it showed the note for a frame.
- Cost: one fix round after the merge of R2, R3 and R4.
- Prevention: `cameraOf` gives the diagram view while a level's card is open (`tests/mo-motion.test.ts`, fix1 row); `placeDesktop` measures the MO column from its drawn level rows; the landscape band runs over the scroll's padding as the phone's does (`mo.css` R4); a head that scrolls with the content takes its share out of the scroll padding (`mo.css`, PM item 9 block); `fitPhone` takes the tray's turn off for its box reads and puts it back in the same frame (`foundations/part.ts`; a first try that waited for the flat pose refit the board 1.3 s late, and `found-w6` F2-L's Tab walk failed 2 of 3 at 375x548). A box read of anything in the camera's hosts is a read of the screen as drawn: on a turned tray it is not the layout. The sky's bubbles fade out over t.fade when a page drops to Lite (Sam's answers 2026-12-13, "Lite bubbles"; `ui/mount.ts fadeSky`); a change to what a tier change starts runs `shots --only=map` at 1360x840 in every tier. The note goes back in the painter's `marked` hook (`ui/mount.ts keepNote`), before that measure; anything a part adds to a painted region outside the painter goes back there too, or it moves the pieces on every repaint. A change to the camera's poses or to the panel head's box runs `check-mo 3d desktop`, `3d phone`, `land 844x340` and `land 375x548 still`, the rows that measure the board's rows against the sheet and the head's slot. `keepNote` follows `map/part.ts showNote`'s rule (no note once the lesson has an answer); a change to the note runs `map 1360x840 full,lite` solo three times against the build before it.

## M-0053 The fade under a phone's pinned head stayed on after a repaint, and a shot's late scroll gave up on a cut line

- Date: 2026-12-15. Team: mo (fix4). Found by `land` item 9 at every phone size (26 rows on main cbea3f8, `rel/g1-1.log`; the same on R1).
- What happened: (1) The panel marks `data-mo-scrolled` only from a scroll event, and mo.css draws the 12 px fade under the pinned head while the mark is on. A turn paints a new scroll element at 0 with no scroll event, so the old element's mark stayed and the fade lay over the first line at scroll 0: at 390x844 G5.2's question at 463 under the head's bottom at 463, G4.1's "Which filled levels" at 537 under the count boxes' bottom at 535; a probe read the mark on and the head's `::after` opacity 1 at scroll 0. (2) At 390x664 and 375x667 in Full and Lite, the payoff shot's end calls `revealFoot`, which scrolls 12.9 px to bring Next and its ring into view (Next 597 to 653 in a 664 px view), then snaps with the new right line kept. The snap wants the right line's whole box (110.7 px) below the head and fade with Next in view, and no position has that, so it gave up and left G5.2's question at 441 to 465 across the head's bottom at 454. Still came out right only because the paint's own snap ran after it.
- Cost: a row that failed at every phone size on main and on R1, carried as the GD11 debt (`docs/verified.md`).
- Prevention: the paint sets the mark from the scroll it leaves (`ui/panel.ts markScrolled`), and when no position has the kept pieces' boxes below the fade, the snap takes one with their text lines below it (`snapScroll`). `land` item 9 at every phone size in Full and Still catches both. Not settled: at 375x548 and 320x568 the right line and Next do not both fit under the head (see HANDOFF 2026-12-15).

## M-0054 On the two shortest phones the payoff's scroll gave up, or ran before the why-line had grown

- Date: 2026-12-15. Team: mo (fix5). Found by `land` item 9, "G5.2 after the payoff", at 375x548 and 320x568 in Full and Lite (4 rows, failing on main fd42866 and on R1).
- What happened: the why-line (110.7 px at 375x548, 133.9 px at 320x568) and Next do not both fit under the 52 px pinned head. (1) At 375x548 the shot's end called `revealFoot`, which scrolled 46 to 66 to bring Next in, then `snapScroll` found no position with the why-line's lines below the fade and Next in view, so it left the scroll at 66 with "unpaired electrons" at 387 across the head's bottom at 391. (2) At 320x568 the paint's snap ran while the why-line was still growing in (33 px tall at first, 110.7 to 133.9 px when done) and chose 112, which had no cut line then. Next was already in view at the shot's end, so `revealFoot` did not scroll or snap, and the grown line sat at 400 across the head's bottom at 402. Still, with no shot, ends at 138 and 161 on main, with the whole why-line under the head and no line cut. Probe: scratch `fix5/probe.mjs`.
- Also: the first probe of the change ran against main, because the old `npx serve` on 5270 kept running after its `npx` parent was stopped, and the new one took another port. A probe now counts only after the served `__common-*.js` name matches the build's (the `entry-*.js` name did not change with this edit).
- Also: the first version let the foot win for any kept piece. `land` item 3 then failed at 390x664, 375x667, 375x548 and 320x568 in Still (new; main passes): at H7's end `revealFoot` snaps while the 5.0 box is still pinned under the head (edge 502 instead of 454 at 390x664, a logged snap), no position keeps H7's lines, and the foot-wins step moved them under the head (scroll 123; main stays at 34). The step now runs only when a kept piece is a step's why card (`data-k` starting `right-`).
- Prevention: `snapScroll` keeps the foot when no position keeps the why card's lines too: the foot in view and no line cut, the kept pieces under the head (Sam, 2026-12-15, "Next wins (Recommended)"). `revealFoot` with the foot already in view snaps again when a line sits cut where the scroll is. `land` item 9 at 375x548 and 320x568 in every tier catches both.

## M-0055 The phone panel's snap counted Next as in view while it sat under the pinned rail

- Date: 2026-12-15. Team: mo (fix6). Found by `check-mo-demo 390x664 still`: "the cue has no hit-testable target" at G3 (46 places, L7 to L14) and at G3c.move (L12), a press on Next landing on the rail. Failing on main 98e79cd (60/2) and on R1.
- What happened: at 390x664 a G3 panel is 193 px tall, and the pinned head (52 px) and two-row rail (77.6 px) end 129.6 px down, which leaves 63.4 px under them. When the student's last electron lands, `revealFoot` scrolls 0 to 181.7 to bring Next and its ring in, and its snap stops at 181.45 with Next whole (597 to 649). A frame later the paint's own snap ran: it prefers a position further down while a foot is on screen, and `snapScroll`'s test for "the foot is in view" read only the foot's bottom edge. A foot scrolled up under the rail passes that test, so the snap moved to 240 and then 256, and Next sat at 523 to 575 under the rail (rail 491 to 569). Probe: scratch `fix6/probe/g3.mjs` (the scroll's writes with their callers, each piece's box), main build on 5281.
- And at G3c.move after L12's worked move (the app takes the electron off): no `revealFoot` runs, the painter keeps the scroll at 161, and Next is below the fold there, so the snap does not keep the foot at all. It preferred a position further down and went to 298, past Next, which left Next at 506 to 558 under the rail (474 to 552) and nothing else of the step in view.
- Also: with the top edge counted, no position kept Next whole, because the snap reserves the ring's 11 px under the foot's row (56 px), 67 px in all. The ring is drawn 10.5 px past the button (52 px, at the row's top, M-SRC), which needs 63 px and fits.
- Also: the first run of the check on main wrote its screenshots to the check's default folder outside the scratch (`MO_DEMO_OUT` not set); copied to scratch `fix6/demo-main-still/`. Each later run set `MO_DEMO_OUT`.
- Prevention: the app's own snaps (`revealFoot`, the paint's snap) count the foot as shown only with its top below the pinned pieces; when no position has that with the row's ring room, they read the ring from the button; and they take no position with the foot's top under the pinned pieces while another exists, with main's choice as the last resort (`ui/panel.ts snapScroll`, fix6). At G3c.move the scroll now stays at 0: the step's title and first worked line show, and Next is one scroll down, as at li2's worked G3 on main. `check-mo-demo 390x664 still` catches both: the cue's target must take a press at its middle.

## M-0056 A finger's drag of F1-6's label chip made the browser drop the next tap

- Date: 2026-12-15. Team: mo (fix7). Found by `found` F1-I in Still: "F1-I T-LEAK: Q2 open with no lobe, oval or node line", then "a press on .mo [data-axis="halfway"] found nothing to press". Failing on main 1f5ddb7 at 390x844 and 844x340 Still, and some runs at 390x664 Still (fix5 and fix6 entries in `docs/verified.md`), and on R1.
- What happened: the cause lies before F1-I. The check sorts F1-6's four labels by touch drags, then opens F1-I and presses "Antibonding" about 1.1 s after the last drop. That tap reached the page as pointerdown, touchstart, pointerup and touchend, and the browser sent no click, so Q1 was never answered and Q2's spots never came. The same tap 1 s later, or a second tap, clicked. A student meets it too: F1-6's own Next, pressed 0.5 s after the last drop, sent no click and the screen stayed on F1-6. The chips have `touch-action: none`, but nothing cancelled the drag's touch moves; with them cancelled (a probe's `touchmove` listener calling `preventDefault`) or with the finger held 400 ms before it lifts, the next tap clicks. Full and Lite wait long enough between the drop and the next press that the check did not see it. Probe: scratch `fix7/probe/f1i2.mjs` (the check's F1-6 and F1-I steps, every input event logged), main on 5301.
- Cost: a row that failed in Still on main and on R1, carried in every round's "known" list since W6.
- Prevention: a chip's touch drag cancels its own touch moves (`foundations/waves.ts`, `holdTouch` on the chip from pointerdown). `found` at 390x664, 390x844 and 844x340 in Still catches it. Other drags in foundations (`dia.ts`, `l0.ts`, `extras.ts`) were not probed for the same thing [TBD: a probe that taps 0.5 s after each drag would settle it].

## M-0057 Held sideways, a foundations card was taller than the panel beside the screen

- Date: 2026-12-15. Team: mo (fix7). Found by `found` and `found-items` at 844x340, "L7-hold: the card and Next are in view" (`mo-fcard -60-276`), in every tier. Failing on main 1f5ddb7 and on R1.
- What happened: at 844x340 the panel sits beside the screen and is 277 px tall (63 to 340). The W-MO-32 card after Be2's wrong pick is 336 px tall, so with Next in view the card's first 123 px, the line that names what went wrong, sat above the panel. The guided panel's coach card already has a height limit held sideways (`mo.css`, "the coach card sits in the panel"); the foundations card had none.
- Also: the first version of the limit let the card shrink to 25 px, since the panel is a flex column and a card that scrolls inside may shrink there. A probe of the box caught it before any check ran; the card now has `flex: none`.
- Cost: a row that failed at 844x340 on main and on R1 in every tier.
- Prevention: held sideways a foundations card is at most 100vh less 160 px tall and scrolls inside (`mo.css`, fix7 block at the end of DEMO-ITEMS). `found-items 844x340` in every tier catches it.

## M-0058 Held sideways, a check row that no layout could pass hid a real overflow on L7-hold and L10

- Date: 2026-12-15. Team: mo and platform (fix8). Found by `found` and `found-items` at 844x340 in every tier: "L7-hold: both diagrams and the choices fit in view" and "L10 N2, F2, O2: both pictures in view", failing on main 1f169b6 and on R1 (fix7 entry in `docs/verified.md`).
- What happened: `allInView` in `scripts/check-mo.mjs` counted any width up to 880 px as a phone and wanted each screen box to end above the panel's top. Held sideways the panel sits beside the screen and starts at 63 px, under the bar, so no box on the screen could pass, and L10 N2, whose boxes were all inside the window, failed the same way as the rest. The rows were carried as known, and under them the app had a real overflow in a 340 px window: L7-hold's second choice ended at 350, F2's MO diagram at 343 and O2's at 349 (fix7 probe `opts.mjs`, run again in fix8 on main).
- Cost: 12 rows in `found` and 12 in `found-items` failing on main through fix7, and a student held sideways who could not see O2's lowest level or reach L7's second choice without a scroll.
- Prevention: Sam's answers of 2026-12-15 (`docs/mo-rethink/DIRECTION.md`). Held sideways the two rows check that each box is inside the window and clear of the panel beside it, and fail on main 1f169b6 for L7-hold and L10 F2 and O2 (the real overflow); the app now fits (`mo.css`, fix8 block at the end of DEMO-ITEMS). A row that fails at one size on every build is read for whether any layout could pass it before it is carried as known.

## M-0059 FD4's end frame was read in Lite before Lite's film had ended

- Date: 2026-12-15. Team: platform (fix8). Found by `found-w6` FD4 in Lite at every size: the end-frame rows ("no π*2p node, density, label", "two turned copies at full ink, the upright pair at 0.35", "the z line is in the panel at the end").
- What happened: the row read the end frame 400 ms after Next in Lite and Still. Lite plays F1-P2's z beat film as Full does (200 ms fade, 400 ms turn, the line 120 ms after: 720 ms; `foundations/waves.ts playTurn`), as DIRECTION §4 says. The row was written for Still's timing, which draws the end frame at once.
- Cost: 12 rows failing on main through fix7 in every `found-w6` run, carried as known.
- Prevention: Sam's answer "Keep film, fix check (Recommended)" (2026-12-15). The row reads the end frame 1300 ms after Next in Lite, as in Full; a probe (`fix8/probe/fd4.mjs`) read the whole end frame at 748 to 770 ms after the press in Lite at four sizes. A row that reads an end frame waits for the longest film the tier plays.

## M-0060 Held sideways, L10's second choice ran past the panel's row and its glow ring past the window

- Date: 2026-12-16. Team: mo (fix9). Found by eye in the lead's look at fix8 (`fix8/probe/c-full-asbuilt-O2.png`, 844x340 L10 O2). No check row reads the ring. Also on main 9f965d5 and on R1 fa00a6c (probe `fix9/probe/l10.mjs`: the same boxes on both).
- What happened: held sideways the panel is 300 px wide and its row 268 px (16 px sides). L10's two choices sit side by side, each `flex: 1 1 0`, but a flex item does not shrink under its text, and with the kit button's 18 px sides "They don't agree" is 157 px. It ran 14 px past the row: the button ended at 842.4 and the glow's box (5 px outside the button) at 847.4, so its 5.5 px ring reached 853 in an 844 px window. The "in view" rows read the button's box only, which ended inside the window.
- Prevention: held sideways the two L10 choices have 12 px sides (`mo.css`, fix9 block at the end of DEMO-ITEMS): "They don't agree" is 145 px and ends at 828, the ring at 839. [TBD: a `found-items` row that reads the glow's ring inside the window held sideways would catch it; asked of platform in HANDOFF.]

## M-0061 A new foundations screen on a phone opened at the scroll the screen before had left

- Date: 2026-12-16. Team: mo (fix9). Found by eye in fix8 (844x340 L10, the lesson title's first line cut at the panel's top), on main 9f965d5 as well. Not on R1 fa00a6c, whose panel had no head row and fit (no scroll).
- What happened: the painter keeps a region's scroll across a redraw (`src/kit/painter.ts`), also when a new screen replaces the panel. At 844x340 L10's compare panel is 282 px of content in a 277 px panel, so the scroll before was kept as the most the panel could scroll, 5 px, and the head row's first line sat cut at the panel's top: the map's 145 when an item opens from the map (probe `fix9/probe/l10trace.mjs`, one write from the painter's `paint`), and N2's 74 after its pill when Next opens F2 (`fix9/probe/l10flow.mjs`). Next opens the next item on the same screen, so the part paints it as a redraw, not a new screen. A guided sub-step on a phone already starts at the top (`ui/panel.ts`); the foundations part had no such reset.
- Also: the first version reset the scroll only for a new screen. A probe of the check's own flow (N2's pick, Next) still read 5, so it now also resets for a new entry on the same screen.
- Also: a reset to the top alone failed 6 `found` and 6 `found-items` rows at 390x664 (L10 F2 and O2, "the question and both choices are in view without a scroll", the choices at 625 to 675 in a 664 px window). Main passed them only because the scroll carried from N2 happened to bring the choices in, with the title's first line hidden under the panel's top. The first measure also read the choices' drawn box while they were still inflating in (a scale) and the group's 3 px lip instead of the button, and left 844x340 at 4.
- Prevention: on a phone a new foundations screen or entry starts at the panel's top, after the phone screen's height is set and before the part's own scrolls to a card, Next or a control; where the screen's first control and its 10.5 px glow ring would sit under the fold, it scrolls only as far as brings them in, read from layout boxes (`foundations/part.ts paint`). `found-items` at 390x664 catches a reset that leaves the choices under the fold. [TBD: a row in `found-items` 844x340 that opens L10 after a scrolled panel and reads the title's top inside the panel.]

## M-0062 The 7-stop step rail cut its last label at a phone's right edge

- Date: 2026-12-16. Team: mo (fix9; built in R4). Found by eye in fix6 (`fix6/shots/L12/g3c-o2-p1-1.png`, 390x664 L12 G3c). Not on R1 fa00a6c, whose rail was pills that wrap (probe `fix9/probe/rail.mjs` on R1: every label whole).
- What happened: R4's rail gives each stop an equal column. With 7 stops at 390 wide a column is 53.4 px, and "configuration" at 12 px is 72.3 px: a word can't wrap, so it ran from 330.6 to 402.9 and the window ends at 390 ("MO configurati"). The same at 375x667 (317.7 to 390 in a 375 px window) and 390x844. DIRECTION §3.1 says the labels wrap to two lines under a stop; a word wider than its column can't.
- Prevention: not fixed. Each way out is a visual choice or a wording change (options in HANDOFF, fix9 entry). [TBD: a phone row that reads each rail label's text box inside the rail would catch it once the choice is made.]
- Fixed in fix10 (2026-12-16) with Sam's answer "Columns fit words (Recommended)": see M-0064. G7's 7 and 8 stop rails at 320x568 still don't fit (left for Sam, fix10 HANDOFF).

## M-0063 The `extras` m6 head-slot rows were carried as known while no layout could pass them

- Date: 2026-12-16. Team: mo (fix9). Found by `extras` on main 9f965d5 (default sizes): 90/5, the 5 m6 rows; R1 fa00a6c fails the same rows (and 844x340 G4.1).
- What happened: the row (written in W4b, 42a6d70) wants the head's pair-view slot at 132 px in every touch session and 194 px otherwise, with the pair view inside the slot. (1) At 320x568 and 844x340 the head's row is under 330 px, where M-SRC's ruling 3 and D-0049 (accepted 2026-12-06) let the slot give up width first so every streak mark and rail dot stays whole: main's slot is 120 px at 320x568 G4.1, 93 px at 320x568 G5.2 and 110 px at 844x340 G5.2. At 320x568 the head's pieces need 299.6 px at G4.1 and 326.6 px at G5.2 with a 132 px slot, in a 288 px row. (2) At G5.2 the paramagnetic pair view is nudged 6 px right (`mo.css`, M-GUIDED fix round 1), so a view that fills a narrow slot ends 2 to 5 px past it. (3) At 900x700 the session takes touch input but the window is wider than 880 px, so the app lays out the desktop head (slot 194, view inside) and the row wants 132. Every piece in the head is whole in all of them (`out: []`).
- Prevention: as M-0058 says, read a row that fails on every build for whether any layout could pass it. These need the lead: the row against D-0049 and the window-width rule (HANDOFF, fix9 entry). Not changed here.
- Fixed in fix10 (2026-12-16) with Sam's answer "Retarget the row (Recommended)": the row takes D-0049's narrow slot and the nudge in a head under 330 px, read from the app's own rules, and tells a phone by a window 880 px wide or less (`docs/verified.md`, fix10 entry).

## M-0064 The rail's first word-fit read whole-pixel widths and missed rails that fit

- Date: 2026-12-16. Team: mo (fix10). Found by the fix10 rail probe (`fix10/probe/rail.mjs`, scratch) on the change's first build, before any check ran.
- What happened: `fitRails` (`ui/panel.ts`) summed the stops' `offsetWidth`, which rounds to whole px. Five 59.5 px columns read as 60, so L11's 6 stops at 390x664 (373.8 px of words, 374 px of room) and L12's 7 stops at 375x667 (359 in 359) read as too wide and kept the even columns, with "MO configuration" still cut at 394 and 390. The same first build compared a label with its whole column, so on L13's G7 rail at 320x568 "Unpaired" (51 px in a 50.7 px column with 2 px sides) ran into "Compare" with no gap ("UnpairedCompare" in the screenshot `fix10/probe/shots/fin-320x568-still-n6g7.png`) and was not counted as wide.
- Also: the check queue was started on that build and stopped once the fix was made; its two runs were set aside (`logs/*.old1`) and every run in the fix10 entry is on the last build.
- Prevention: the columns are read from the grid's used track sizes (`getComputedStyle(rail).gridTemplateColumns`, fractional, unscaled by the inflate film), and a label counts as wide when it is wider than its column less the stop's side padding. The probe prints each rail's columns, stop middles, track and fill at every rail length and size. [TBD: a phone row in `check-mo.mjs guided` that reads each rail label's ink inside the window and clear of its neighbours, and the track's ends at the first and last stop's middle; asked of platform in HANDOFF.]

## M-0065 The m6 row's first stylesheet walk found no rule, since every style rule has a rule list

- Date: 2026-12-16. Team: platform (fix10). Found by running the retargeted row on the change: `extras 320x568,844x340,900x700 full` failed the four m6 rows with `rule: null` (`fix10/logs/c-extras-named-1.log`).
- What happened: the row walks the served stylesheets for the narrow head's slot rule (`@container mohead (width <= 330px)`). It went into any rule with `cssRules`, and with CSS nesting Chrome gives every `CSSStyleRule` one (empty), so every style rule was walked as a group and none was returned. The row failed closed (no rule, no narrow slot accepted), so nothing passed that should not.
- Prevention: the walk goes into grouping rules only (`x instanceof CSSStyleRule` is a leaf). The row's message names the rule's widths it read (`64 to 132 px`), so a row that reads no rule says so. Two builds with injected CSS (a 40 px slot; a 14 px nudge) fail the rows (`docs/verified.md`, fix10 entry).

## M-0066 Six Lewis desktop extras rows were carried as failures of the MO rethink, but they fail on this machine at every build back to K1

- Date: 2026-12-16. Team: lewis (fix11). Found by running `check-browser.mjs desktop extras` on older builds here: the pre-redesign tag `night-1211-41-r1-pre` (88f8b74) and K1's baseline ef0a971 (2026-11-26), each with its own scripts, fail the same rows as main a33e2c9 (`docs/verified.md`, fix11 entry).
- What happened: the six rows (the leaving copy and its bubbles at a step change, the new step taking no taps, the deflating progress line, Flat drawing and Clear bringing the model back, the arrow on H2O's flat drawing) failed on every run on the R1 build and on main in this cloud container, and were listed with the MO rethink's open rows. They read a moment with a fixed wait. Here the 3D board is drawn by software WebGL at about 330 ms a frame (1360x840, device scale 2, nothing else running; 17 ms with the canvas hidden). Playwright's click returns about 800 ms after the press reaches the page, so the leaving copy (removed about 280 ms after it is drawn) is gone before the row reads it, and the model's clock, which runs at most 0.1 s per frame, needs about 4 s of wall time for the 1.25 s lift the rows give 1.6 s and 2.1 s. K1's baseline passed 419/0 on the machine of 2026-11-27 (`docs/verified.md`, K1 table).
- Prevention: before calling a Lewis timing row new, run the same mode on an older build on the same machine, and measure the board's frame time (`requestAnimationFrame` intervals on `/lewis`, with the canvas drawn and hidden). How these rows should read on a machine without a GPU is a question for Sam (`HANDOFF.md`, fix11 entry); no row or limit was changed.
- Fixed in fix13 (2026-12-17) with Sam's answer "Rows use board time (Recommended)" (2026-12-16): the three step-change rows read a recording made in the page from the press, and the three lift rows wait on `debugPoints().clock`, the board's own clock. The six rows pass here on every run, solo and shared (`docs/verified.md`, fix13 entry). Other rows that read after a fixed wall-clock wait still fail here some runs, on main too (fix13 HANDOFF entry).

## M-0067 fix10 wrote Sam's two answers of 2026-12-16 into DIRECTION a second time

- Date: 2026-12-16. Team: lead. Found by the lead reading `docs/mo-rethink/DIRECTION.md` after the fix10 squash: "Sam's answers" held the rail and m6 answers twice, word for word.
- What happened: the lead recorded both answers in c50f936 before the builder started, and the brief still asked the builder to record them. The builder appended them again at the end of the section.
- Prevention: a brief says which of Sam's answers the lead has already recorded, by line, and asks the builder to record only new ones. The lead removed the copy in the fix10 docs commit.

## M-0068 The current-label rail's first build pushed the current stop off its column's middle

- Date: 2026-12-16. Team: mo (fix12). Found by the fix12 rail probe (`fix12/probe/rail.mjs`, scratch) on the change's first build, before any check ran.
- What happened: on a rail that shows only the current stop's label, the stop's own grid (one auto column) grew to the label's longest word, wider than the rail column, so the stop's number moved right of its column's middle while the track and fill were read from the columns. At 900x700 on 7 stops with the last current, "MO configuration" moved the stop to 868.3 with the track ending at 848.6 (19.6 px short); at 320x568 on 8 stops "Compare" ran to 324.6 in a 320 px window. Main's even rails with a wide label do the same (fix10 entry: "main's stops sit off their columns' middles").
- Also: this entry was written after the fix, not before it as R11 asks.
- Prevention: on these rails the stop's column is the rail column (`minmax(0, 1fr)`, mo.css fix12), the label overflows it, and `fitRails` aligns it to the rail's end where centered it would run past. The new `guided` row (fix12 section in `scripts/check-mo-guided.mjs`) reads each shown label inside the window and clear of its neighbours, and the track's and fill's ends under their stops.

## M-0069 The fix12 rail row's first version asked for a shown label on the sideways rail

- Date: 2026-12-16. Team: platform (fix12). Found by the row's first `still` run on the change.
- What happened: the row passed only when at least one rail label showed. Held sideways (844x340) the rail shows its numbers only (DESIGN-SPEC §6.1 rule 8), as on main, so its three G7 rails failed on both builds with nothing wrong on screen.
- Prevention: the row now asks for the current stop's label, which is what Sam's answer names, except under 500 px tall, where it asks for none; every label shown is still read. `still` and `lite` were run again on both builds with the fixed row (fix12 entry in `docs/verified.md`).

## M-0070 fix13's first recorded taps row read every frame of the entrance, which asks more than the row did

- Date: 2026-12-17. Team: platform (fix13). Found by the fault run "Clear keeps the 3D shape" (scratch `fix13/dx-fault-noflat.log`), whose fault has nothing to do with taps: under four browsers at once the taps row failed with "none none none; later while arriving: auto auto auto".
- What happened: the first version of "step change: the new text takes no taps while it is arriving" read the pieces as Next drew them and on every frame after while a piece's entrance ran, and failed if any read found taps. The row before fix13 read one moment, early in the entrance. With frames far apart, `settle()` in `src/kit/painter.ts` most likely gave the pieces their taps back at its 1200 ms wall-clock fallback while their entrance, which starts at a frame, was still running: the reads found the entrance running, so its `animationend` had not come, and the fallback is the only other place that gives taps back. [TBD: a probe that logs the fallback firing under load would settle it.] So the version read something the row never asked, and failed on the app's timing under load.
- Prevention: a row whose read moves from a fixed wait to a recording reads the same moment as before (here: the first read in which every new piece is still arriving), and a fault build that breaks something else is run with it, so a row that fails on an unrelated fault shows it asks more than it did. The fallback's wall clock is a question for Sam (fix13 HANDOFF entry); no app code changed.

## M-0071 The lead checked a deploy by the entry file's name, which a change to a module does not alter

- Date: 2026-12-17. Team: lead. Found at the deploy of 3c216b1: the live index named the same `entry-530cda23….js` as the new build at once, but still linked the old MO stylesheet (`mo-cc03cb62….css`, where the build has `mo-a5f7435f….css`) for about a minute.
- What happened: on 2026-12-16 the lead called c3bb15a live because the entry file names matched. MO code and CSS are in their own files, so the entry name can match while the host still serves the old pages. Today's live site was checked again and serves 3c216b1's MO stylesheet, so c3bb15a's deploy is past either way.
- Prevention: a deploy check compares every `_expo/static` file name the built `dist-pages/index.html` links with the live index, and fetches one file that holds the change (here `data-fit` in the MO stylesheet).

## M-0072 An arriving piece took taps while its entrance still ran, on a slow device

- Date: 2026-12-17. Team: design (fix15). Found by fix13's taps row under load (M-0070) and shown by fix15's probe (scratch `fix15/probe/taps-probe.mjs`: methane's Next on `/lewis` at 1360x840 with the CPU slowed 4 times through CDP `Emulation.setCPUThrottlingRate`): on main e862200 a new piece of the step read `pointer-events: auto` while its `mb-inflate` entrance was still waiting to start (`docs/verified.md`, fix15 entry).
- What happened: `settle()` in `src/kit/painter.ts` gave a piece its taps back at its `animationend` or after 1200 ms of wall time from the redraw, whichever came first. A CSS entrance starts at the first frame after the redraw, so when frames come far apart the 1200 ms ran out before the entrance had started or ended, and a student could tap a button that was still growing (M-0006).
- Prevention: `holdTaps` counts the limit from the redraw and again from the entrance's `animationstart`, and at the limit a piece whose entrance still runs looks again later; a piece with no entrance running, or in a hidden tab, takes taps at the limit (Sam's answers in `docs/mo-rethink/DIRECTION.md`, 2026-12-17, "Count from motion"). `tests/kit-painter.test.ts` checks it on a fake clock, the late-start case first. A wall-clock fallback for something that runs on frames counts from the first frame it runs, not from when it was asked for.

## M-0073 fix14's first two "angles do not settle" fault builds did not break what the row reads

- Date: 2026-12-17. Team: platform (fix14). Found by the fault runs themselves (scratch `fix14/runs/f-nosettle.log`, `f-nosettle2.log`): with each fault in, CH4's and NH3's "after a drag in 3D the angles settle back" passed (164/0 on the second).
- What happened: the first fault stopped the model's groups from moving once a flag was set, and set the flag in `stepShape`, which runs once a frame, when it saw a group held. Under the load of the runs the board drew about one frame a second (main's scripts with a clock log: 0.2 s of the board's clock in 2.1 s of wall time, scratch `fix14/runs/dg-desk.log`), so no frame might come while the group was held. The second set the flag where the drag moves a group, but still let the groups move while one was held. A probe (scratch `fix14/probe-settle.mjs`, a copy of the change's `check-browser.mjs` with three log lines, `runs/p-settle-good2.log`) showed why that cannot fail the row here: the row's drag takes about 21 s of wall time and 4.3 s of the board's clock, the other groups follow the held one the whole time, and the angles read 109 during the drag and after it, while the dragged H moved from (-0.33, 0.84, -1.21) to (0.50, 1.28, -0.59). A fault that does not take reads like a row that does not catch it.
- Prevention: a fault build is first seen to break its target before the row's result counts, and the fault is read against what the row reads (here the angles, which the other groups keep ideal while they can move). The third build (`nosettle3`, scratch `fix14/faults.sh`) stops every group once a drag has moved one. Also: this entry was written after the second and third builds, not before them as R11 asks.

## M-0074 fix14's full `check-browser desktop` runs ran past the lock runner's 3 h limit and were stopped

- Date: 2026-12-17. Team: platform (fix14). Found in the first run of the change's scripts (scratch `fix14/runs/new-desk-1.log`): "exit 124" after 16 of the 20 molecules, the last four failed as "Target page, context or browser has been closed".
- What happened: the runs were started with `MB_LOCK_RUN_MS=10800000` (3 h) from the shared `env.sh`. With four browsers at once (load 9 to 10 by `uptime`) a desktop guided run took about 10 min a molecule, and the rows that now wait on the board's clock wait longer in wall time when the board draws about one frame a second. Main's runs of the same mode took as long. Three hours of a slot went to runs that could not finish.
- Prevention: before starting a long Lewis mode on a loaded machine, time one molecule (`check-browser.mjs desktop 0 1`) and set `MB_LOCK_RUN_MS` past 20 times that, or split the run by its first index and count (`desktop 0 10`, `desktop 10 10`), which covers the same molecules in runs that fit. The rest of fix14's desktop runs were split that way.

## M-0078 The new board frame ran over pieces on the foundations screens

- Date: 2026-12-24. Team: mo.
- What happened: fix21 gave each foundations screen a 10 px frame inside its own box, where main had free edge. On a phone the ready check's 2p boxes ran 4 px into it, and on the other foundations screens pieces stood 0 to 3 px from it. The lead saw it on the first screen; the builder's contact sheets showed it and the builder did not name it.
- Cost: a second round on fix21.
- Prevention: `check-mo.mjs found` reads the ready check's boxes, atom and tray against the frame's inner edge (4 px or more). The padding that keeps the other screens clear is one rule in `mo.css` (`--mo-frame-in`).

## M-0079 A phone's panel opened scrolled past its own question

- Date: 2026-12-25. Team: mo (fix24). Seen on phones at 390x664 in L0, L1 and L4.
- What happened: on opening, `part.ts` scrolled the panel just far enough for the last button to fit. Nothing asked what that scroll hid, so it cut the lesson title in half and on L0's boxes the question's first line. The checks read the button only. The panel's place was also read before the module's other parts had taken theirs, so F2-6 after a guided step kept a board 85 px too tall.
- Cost: the fault was on the live screens until Sam's "fix problems". This entry was written after the fix, not before it as R11 asks.
- Prevention: `check-mo.mjs found` reads the question, the title and the last button on five openings and one rest. A scroll that brings one thing into view is checked for what it pushes out, and a layout is read again in the next frame.

## M-0080 A failed verify left the old build in dist, and the lead ran the browser checks on it

- Date: 2026-12-25. Team: mo (lead). Found by the first `found` rows of that run: the numbers were main's, not fix24's.
- What happened: after merging fix24 into fix23, one command ran `pnpm verify`, copied `dist/` and started every browser check. Verify stopped at the unit tests' time limits, before its export, so `dist/` was still fix23's build from before the merge. The server also stopped partway, so ten modes read nothing.
- Cost: about an hour of runs that say nothing about the merged build.
- Prevention: a run that serves `dist/` empties it first and stops when the build is not there, and the served files are searched for something only the new change holds before any check starts.
