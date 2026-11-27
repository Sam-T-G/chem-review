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
