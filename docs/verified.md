# What has been checked

Dated entries, newest first. Each says what was run, on which build, by whom, and what it did not cover. Add an entry when you verify something a reader would otherwise have to take on trust. A claim with no entry here has not been checked.

## 2026-12-15: MO fix5, land item 9 on the two shortest phones (builder session, team mo)

On `rethink/fix5` from main fd42866, for Sam's "Next wins (Recommended)" (2026-12-15, DIRECTION.md). Built with `CI=true npx expo export -p web`; the change served on 5270 and main fd42866 on 5271, the same commands run on both through the shared lock. Logs and probes in the scratch `fix5/` (`fix-*.log`, `main-*.log`).
- Cause: M-0054. Probe (`fix5/probe.mjs`, the check's own `linesUnderSticky`): after the G5.2 payoff main ends at scroll 66 (375x548) and 112 (320x568) in Full and Lite, with a why-line text line across the head's bottom; Still ends at 138 and 161. The change ends at 138 and 161 in Full, Lite and Still, no line cut.
- `land 1360x840,390x664,390x763,390x844,375x667,375x548,320x568,844x340 full,lite,still --every-tier`: 1321 passed, 0 failed (main 1317/4, the four item 9 rows "G5.2 after the payoff" at 375x548 and 320x568, Full and Lite).
- `guided 375x548,320x568,390x664 full,lite,still`: 612/0 (main 612/0). `found` the same: 1173/0 (main 1090/2: F1-I T-LEAK at 390x664 Still, known, and the rows after it did not run). `map` the same: 695/1 (main 696/0); the one row is W6-L24 at 390x664 Lite, known intermittent: re-run there 2 times on the change (1 failed) and 3 times on main (1 failed). `phone` (default sizes and tiers): 371/0 (main 371/0). `check-mo-demo 390x664 still`: 60/2 (main 60/2, the same two rows: Next under the pinned rail at G3 and G3c.move).
- A first version failed `land` item 3 in Still at 4 phone sizes (main passes); see M-0054. Probe `fix5/probe3.mjs` on the final build: H7's end at 390x664 Still rests at scroll 34, as main.
- The last change, a code comment in `revealFoot`, came after the build that the checks ran on; the built files have no comments, so they are the same.
- `pnpm exec tsc --noEmit` clean. `pnpm exec vitest run tests/mo-`: 2185 passed, 1 failed on the 5 s limit (mo-play "L0 to L14 with every answer right", 5454 ms); `vitest run tests/mo-play.test.ts` alone after that: 40/40 twice. `node scripts/check-repo.mjs` ok.
- Looked at by eye: 375x548 and 320x568 Full after the G5.2 payoff (`fix5/fix4b-375x548-full.png`, `fix5/fix4b-320x568-full.png`): the head, then Next with its whole ring; the why-line and the question under the head; no line cut; empty panel below Next.
- The lead's `CI=true pnpm verify` on fix4's tip e31337f exited 0 on 2026-12-15: 60 test files, 3584 tests passed (lead's scratch `fix4/verify.log`).
- Not covered: `pnpm verify` on this branch; `land` item 9 when the page runs `?fx=still` without reduced motion (a probe at 375x548 on main rests at 98 with a line cut; not a check row, not probed on this change).

## 2026-12-15: MO fix4, land item 9 on phones (builder session, team mo)

On `rethink/fix4` from main 3e20b5d, built with `CI=true pnpm exec expo export -p web` and served on 5260. Through the shared lock. Compared with the lead's run on main, `rel/g1-1.log` (land 1295/26). Logs and probes in the scratch `fix4/`.
- Cause, measured with a probe (`fix4/probe2.mjs`: the scroll's writes with their callers, the panel's marks, the head's fade, each piece's box): see M-0053. At 390x664 Full the payoff's late `revealFoot` left the scroll at 13 (question 441 to 465, head's bottom 454); Still and now Full end at 26 (question under the head, the why-line's first text line at 466, Next's ring at 653 of 664). G5.2 opened at scroll 0 with `data-mo-scrolled` on before the change and off after it.
- `land 1360x840,390x664,390x763,390x844,375x667,375x548,320x568,844x340 full,lite,still --every-tier`: 1317 passed, 4 failed. All four are item 9 at G5.2 after the payoff, 375x548 and 320x568 in Full and Lite, the same rows and numbers as `g1-1.log`; the other 22 item 9 rows of `g1-1.log` pass. No other row failed.
- `guided 390x664,390x844,375x548 full,still` 461/0; `map` the same sizes 447/0; `phone` (all seven phone sizes, Full and Still) 371/0; `found` the same sizes 620/4, the four the same as `g1-2.log` (F1-I T-LEAK and the `halfway` press after it, 390x664 and 390x844 Still); `check-mo-demo 390x664 still` 60/2, the same two rows as `g2-10.log` (Next under the pinned rail at G3, 46 places, and G3c.move).
- `pnpm exec tsc --noEmit` clean. `pnpm exec vitest run tests/mo-`: 2182 passed, 4 failed, all four on the 5 s limit while a browser run shared the machine (mo-play twice, mo-shot-leak, mo-deck M4), as on main. `node scripts/check-repo.mjs` ok.
- Looked at by eye: 390x664 Full after the G5.2 payoff (`fix4/opt-390x664-landed.png`): the why-line whole under the head, Next and its ring whole, the question under the head.
- Not covered: item 9 at 375x548 and 320x568 in Full and Lite (a choice for Sam, HANDOFF 2026-12-15); `pnpm verify` as a whole; Lite in guided, found and map.

## 2026-12-14: MO rethink release, R1 to fix3 (lead)

Main after R1 (fa00a6c), R2 (8736b64), R3 (1676f61, 7680567), R4 (04cc72a), fix1 (d05de04), fix2 (cbea3f8) and fix3. Each build served from `expo export -p web` with `npx serve`; R1 on 5210 is the build a failing row is held against. Logs in the lead's scratch `rel/`.
- `CI=true pnpm verify` on each branch tip before its squash: exit 0 (fix1 and fix2: 60 files, 3584 tests). `land.mjs --after`: same tree for each.
- Release matrix on d05de04 (`rel/f*.log`): desktop 81/0, phone 532/0, guided 1647/0, predict 118/0, still 443/0, lite 120/0, 3d desktop 562/0, 3d phone 548/0, found-motion 440/0, terms 591/0, free 1590/0, right 1899/0, extras-x 1634/0; demo 1360x840 full, 390x664 full and 1360x840 still 60/0 each.
- Failing on R1 the same (not new): extras m6 head-slot rows; land item 9 (every phone size); found 844x340 L7-hold and L10 and F1-I T-LEAK in Still; found-items 844x340; map W6-L24 (intermittent); shots H5.swap early; found-w6 FD4 in Lite; demo 390x664 still, Next under the pinned rail at G3 and G3c.move; Lewis `check-browser desktop extras` 413/6 (R1 414/5 and 413/6).
- New after R1, fixed: the land hand-off at W4 (fix2). New after fix2, fixed: H10's B beat late at 1360x840 (fix3).
- Re-run on cbea3f8 (`rel/g*.log`): land every tier 1295/26 (all item 9, as before); found 18, found-items 15, found-w6 24 (the same rows); desktop, phone, guided, motion 1279/0, free, right, terms 0 failed; demo as above; shots: the 5250 server stopped mid-run (ERR_CONNECTION_REFUSED), re-run at 320x568 and 844x340 solo 388/0.
- `map 1360x840 full,lite` solo, alternating d05de04 and cbea3f8 three times each: H9.chips end late on both (416 ms on d05de04), H9's end line on both, W6-L24 on both; H10 B late on cbea3f8 only (and 445 ms in the full run).
- fix3 on 5252: `map 1360x840 full,lite` solo 164/0, 163/1 (H9 B at 361 ms, once), 164/0, then 164/0 three more times; `land 1360x840 full` solo 37/0 three times; `found 1360x840,390x664` every tier 764/0; `guided 1360x840,390x664 full` 203/0.
- `CI=true pnpm verify` on fix3 2b8a043: exit 1 in 8 tries over 2 h (3 to 5 failed of 3584, every one a 5 s or 10 s time limit: mo-play's two playthroughs, mo-shot-leak, mo-deck M4, mo-engine P14, mo-aria's hook). d05de04, which passed verify on this machine that morning, failed the same 4 tests the same way the same afternoon (`rel/prev-verify.log`); the mo-play and mo-shot-leak playthroughs took 5.5 to 6.2 s on d05de04 and 5.0 to 6.5 s on main. The machine slowed; no limit was raised. Landed on Sam's word (2026-12-14, "Land and deploy (Recommended)").
- Live, after `pnpm pages:deploy` of c530ada: the live index names the same entry bundle as `dist-pages/index.html`; `MB_URL=https://sam-t-g.github.io/chem-review` `check-browser phone shell` 176/0, `desktop shell` 178/0; /mo opened at 1360x840 and 390x664 with no page errors, looked at by the lead.
- Not covered: `pnpm verify` green on fix3 (re-run on a fresh machine); fix3 at phone sizes in `map`; H9's timing family (late by a few ms on both builds) is left open.

## 2026-12-14: MO fix2, the hand-off at W4 and the map's lesson note (builder session, team mo)

On `rethink/fix2` 9d0fcb1 from main d05de04, built and served on 5260. Through the shared lock while the lead's queue ran.
- Cause, measured with a probe (8 W4 runs in one page, each press's target, the draft and answer after it, the camera, and Check's box each frame; scratch `fix2/probe-w4*.mjs`): on d05de04 3 of 6 runs left `item:F2-6:h2-b` unjudged; the Check press, aimed at y 604, landed on `div.mo-scroll.mo-fpanel`. Every + slid Check from y 582 back to 439 over 300 ms (the lesson note's 145 px). The camera was flat (`data-mo-camera` diagram, no pivot, no dive) at every press. R1 (5210) slid the same way (618 back to 451).
- After: the probe 8 of 8 judged right, Check still at 439 to 483 on every frame. `land 1360x840 full` solo 5 times: 37/0 four times, 36/1 once (item 2, the Unpaired chip at '?' at 1557 ms against 1550); the hand-off passed in all 5.
- `land --every-tier`: 1360x840 and 844x340 282/1 (item 2 at 1360x840 Full, 1553 ms); 390x664 and 390x763 338/8; 390x844 and 375x667 332/14; 375x548 and 320x568 342/4. Every phone failure is item 9, 24 rows; the lead's earlier every-tier log `rel/f9.log` has the same rows plus 375x667's two. Item 6 passes at every size and tier. Item 2 also failed in the lead's `rel/p9.log` (1360x840 Full and Lite).
- `found 1360x840 full,lite,still` 373/0; `guided 1360x840 full` 101/0. Unit: `npx vitest run tests/mo-*.test.ts` 2183 passed, 3 failed on the 5 s limit under load (mo-play twice, mo-shot-leak once), each file alone passes (40, 5); `tsc` clean.
- Not covered: the note's look after a repaint by eye; phone sizes of the W4 probe.

## 2026-12-13: MO fix1 round 4, the sky's bubbles fade out when a page drops to Lite (builder session, team mo)

On `rethink/fix1` 80eec43 (main 375ba48 merged as 15e9f84), served on 5260. Through the shared lock.
- `shots 1360x840 full,lite,still --only=map`: 39/0 in each of 3 runs, H10's redraw check included (main 04cc72a on 5250: 3 of 4 tier runs failed it in round 3; R1 on 5210: 0 of 4).
- `motion 1360x840 full` 60/0, idle 40 animations (the row's limit is 40). `lite` 30/0.
- Unit: `npx vitest run tests/mo-*.test.ts` 2183 passed, 3 failed on the 5 s limit while the browser runs loaded the machine (mo-play twice, mo-shot-leak once); each file alone passes (40, 5). `pnpm -s exec tsc --noEmit -p .` clean.
- Not covered: the fade watched by eye on a page that drops to Lite; phone sizes for `shots --only=map`.

## 2026-12-13: MO fix1 round 3, X1 N2 on phones and the lead's other rows (builder session, team mo)

On `rethink/fix1` (989b2c0 and the commit after it), served on 5260; main 04cc72a on 5250 and R1 on 5210 (the lead's). Through the shared lock, each call under 2 h.
- `extras-x 390x664 full,lite`: 5250 140/2 (X1 N2 "every level target is in view mo-xlevel 267-311"), 5210 142/0. After: phones `extras-x 390x664,390x763,390x844 full,lite` 422/0 and `375x667,375x548,320x568 full,lite` 434/0; `1360x840,844x340 full,still` 263/0 (on the build before the last change, which touches phones only).
- Cause measured with a probe at 390x664: main's Still gave the board row 268 px, Full 233 px; foundations' `fitPhone` read the stage while R2's tray stood in the atom pose.
- Around the change: `found 390x664,375x548 full,lite` 524/0; `found-items 390x664 full,lite` 100/0; `found-w6 375x548 full` 62/0 three times (a first version that waited for the flat pose failed F2-L's Tab walk 2 of 3; main 3 of 3 pass).
- Dropped, failing on R1 the same: `found-w6 1360x840 lite` FD4 (52/3 on both 5250 and 5210; the z beat's film takes 720 ms and the row reads 400 ms after Next). Not steady: `map 1360x840 lite` H9's end line passed 3 of 3 on 5250 (82/0). Open: `shots 1360x840 full,lite --only=map` H10's redraw check fails 3 of 4 on 5250 and 0 of 4 on 5210 (cause in HANDOFF, a design question).
- Not covered: the other `found` and `found-w6` sizes and Still; Lite for `found-w6`.

## 2026-12-13: MO fix1 round 2, land item 6 at 375x548 Still (builder session, team mo)

On `rethink/fix1` 759d5ec, served on 5260; main 04cc72a on 5250 and R1 on 5210 (the lead's). Through the shared lock.
- Before: `land 1360x840,375x548 full,still` 5250 89/1 (item 6: "a press on .mo-well [data-act=sup] would land on button.mo-g6trayl"), 5210 97/0. A scratch copy of `check-mo-guided.mjs` that only logs the page before that press (the check itself unchanged) showed the same layout on both builds and the row hit-testable; Playwright's scroll into view in `centerOf` then scrolled 94 px on 5250 (scroll padding 48 px) and 18 px on 5210 (40 px).
- After: `land 375x548,320x568 full,still` 118/0; `guided 375x548,320x568 full,still` 314/0; `extras 375x548,320x568 full` 85/2, the two m6 head-slot rows at 320x568, which this file's R4 entry records failing the same way on R1.
- Not covered: Lite; the other phone sizes for `land` and `guided` (the rule applies only where `data-mo-headfree` is set, a phone under 600 px tall).

## 2026-12-12: MO fix1, the 3D card rows and the landscape head on main 04cc72a (builder session, team mo)

On `rethink/fix1` (f142f3e, 62e5794) from main 04cc72a, built with `npx expo export -p web` and served on 5260; main on 5250 and R1 on 5210 (the lead's). Every browser run through `scripts/lib/browser.mjs --locked` while the lead's release matrix shared the lock. Logs in the scratch folder `fix1/`.
- Before, on 5250 against 5210: `3d phone full` 301/5 against 306/0 (the lit row at 375x548 and 320x568, poster-card σ2s's line at 320x568); `land 390x844,844x340 full,still` 117/1 against 118/0 (item 1 at 844x340: d 17); `3d desktop full,lite,still` on 5210 562/0 (the lead's 5250 run: 536/26).
- After, on 5260: `3d phone full,lite,still` 548/0 (run twice, the second on the final build); `3d desktop full,lite,still` 562/0; `guided 1360x840,390x664,375x548,320x568,844x340 full,still` 784/0; `motion 1360x840,390x664 full` 125/0; `right 1360x840,390x664 full` 147/0; `land 390x664,390x844,375x548,320x568,844x340,1360x840 full,still` 324/2 (before the desktop card change, which land does not open).
- The two land rows: 375x548 Still item 6 ("a press on .mo .mo-well [data-act=sup] would land on button.mo-g6trayl") fails the same on 5250 and passes on 5210 (`land 1360x840,375x548 full,still`: 5260 84/2, 5250 89/1, 5210 97/0): a regression on main from R2 to R4, not from fix1 [TBD: cause]. 1360x840 Full item 2 (the Unpaired chip '?' one frame past 1550 ms) failed once; `land 1360x840 full` then passed 37/0 twice on 5260, and 5250 stopped once in the hand-off at F2-6 (32/1), as 5260 did once: both intermittent under the shared load.
- Unit: `npx vitest run tests/mo-*.test.ts` 2182 passed, 4 failed and 1 file's hook timed out while the browser matrix ran (mo-aria, mo-deck, mo-play, mo-shot-leak, all time limits); each file alone passes (23, 18, 40, 5). `pnpm -s exec tsc --noEmit -p .` clean.
- Not covered: `land` Lite and the 390x763 and 375x667 sizes; `3d` landscape; a real phone; screenshots of the landscape head were not taken.

## 2026-12-12: MO rethink R3 fix, the molecule's handover (builder session, team mo)

On `rethink/r3fix` from main 1676f61 (`diagram/molecule.ts` only), tested merged into rethink/r4 9da81a0 in a scratch worktree, built and served on 5230. `check-mo guided 1360x840 full` five times: the R3 rows (the redraw row and "no bond film runs at rest" included) pass 5 of 5; each run 99/2, the 2 being R2-M1's magnet-room rows on b2 and n2, which plain rethink/r4 (built and served on 5231) fails the same way (99/2). `guided 1360x840,390x664 full,still` 311/2 (the same two); `shots 1360x840,390x664 full,still --only=bond,found,magnet` 130/0; `motion` 200/1 (idle 40 at 1360 x 840 Full; the fold row "no bank socket or leftover copy" at 390 x 664 Full, the step-done confetti race this file records at 844 x 340 on both builds; not re-run on plain rethink/r4 at 390 x 664 [TBD]). Unit: the MO suites pass.

## 2026-12-12: MO rethink R4 round 2 on R2 and R3 (builder session, team mo)

On `rethink/r4` at 5a72483 and its docs commit (merged main 8736b64 and 1676f61). R4 served on 5240, main 1676f61 on 5211 (each built into the R4 scratch folder). Browser runs through the shared lock while R2 and R3's lead runs shared the machine.
- Unit: css-scope, mo-motion, mo-color, mo-css-owners, mo-imports, mo-flow, mo-words, mo-aria, mo-practice-dom, mo-termcards pass. `CI=true pnpm verify`: 3 time-limit failures (`mo-play` L0 to L14 twice, `mo-shot-leak` L0 to L14), 3580 passed; the same files on main's `src/modules/mo` (checked out into this worktree and put back) fail the same tests (15.2 s against R4's 14.8 s). The lead's verify on a quiet machine settles it [TBD].
- 1360x840 and 390x664, Full and Still: `extras` 78/0, `predict` 28/0, `practice` 302/0, `found-items` 200/0, `terms` 114/0, `found-w6` 230/0, `right` 294/0 (with R4's confetti rows), `found-motion` 76/0, `found` 429/2 (F1-I T-LEAK at 390x664 Still; main 429/2 with the same row in a four-session run), `map` 295/1 (W6-L24 nudge at 390x664; main 164/1 with the same row), `guided` 310/3 (R2-M1 room on b2 and n2, R3's M-0035 redraw row: see HANDOFF). `motion` 1360x840 Full 60/0, idle 40 animations.
- 844x340 and 320x568, Full: `extras` 83/4 (m6 head-slot rows, as on the base), `predict` 30/0, `practice` 152/0, `found` 261/5 and `found-items` 99/5 (L7-hold and L10 at 844x340, as on the base), `terms` 56/0, `found-w6` 124/0, `right` 364/0, `map` 164/3 then 82/0 at 844x340 on a rerun, `found-motion` 42/0.
- `check-mo-demo.mjs 1360x840,390x664 full`: 60/0 and 60/0.
- Looked at: the map, G3, G4.1, practice, free build, the ready check and H9 at 1200, 2000 and 3200 ms, at 1360x840 and 390x664, on R2's tray.
- Not covered: 844x340 and 320x568 for `guided` and the demo; Lite; a real phone.

## 2026-12-11: MO rethink R4, the Lewis panel in MO and the screens (builder session, team mo)

On `rethink/r4` (from f84024b, with ca8e664 and 672eb33 merged). Built with `pnpm web:build`, copied to a scratch folder and served on 5240; the base (landed R1, f84024b) served by the lead on 5210. Every browser run through `scripts/lib/browser.mjs --locked` with the shared lock, while R2 and R3 ran theirs (load average 0.3 to 4). Logs in the R4 scratch folder (`r4/mine*`, `r4/base*`).
- Unit: `pnpm exec vitest run mo-words mo-flow mo-aria mo-practice-dom mo-termcards mo-css-owners` 1150+ passed (mo-aria, mo-practice-dom and mo-termcards each once timed out in a 6-file run and passed alone); `css-scope`, `mo-motion`, `mo-color`, `mo-imports`, `mo-free` pass; `pnpm typecheck`, eslint on the touched files and `node scripts/check-repo.mjs` clean.
- `CI=true pnpm verify`: not green on this machine. The full run fails 3 to 9 tests on time limits (`mo-play` L0 to L14, `mo-shot-leak`, practice pool M4, OpenStax period 3, P14), at 5.6 to 8.3 s against the 5 s limit. `vitest run mo-play mo-shot-leak` fails the same 3 tests on the base's `src/modules/mo` (checked out into this worktree and put back) at the same load: 21.1 s and 21.2 s on the base, 18.9 s and 19.5 s on R4. So they are this machine's load, not R4's; the lead's verify on a quiet machine settles it [TBD].
- 1360x840 and 390x664, Full and Still, on R4: `check-mo map` 296/0, `extras` 78/0, `predict` 28/0, `practice` 302/0, `found` 512/0, `found-items` 200/0, `terms` 114/0, `found-w6` 230/0, `right` 294/0 (85 rows, plus the new R4 confetti rows), `found-motion` 76/0 (solo). Base on the same sizes: `right` 286/0, `found` 512/0, `found-items` 200/0, `practice` 302/0, `extras` 78/0.
- 844x340 and 320x568, Full, on R4: `extras` 83/4, `predict` 30/0, `practice` 152/0, `found` 261/5, `found-items` 99/5, `terms` 56/0, `found-w6` 124/0, `right` 364/0, `map` 165/0, `found-motion` 42/0 (solo). Every failing row also fails on the base with the same text: extras m6 head slot at G4.1 and G5.2 (320x568 and 844x340; base 83/4), found and found-items L7-hold and L10 N2, F2, O2 "both pictures in view" at 844x340 (base found-items 47/5, found 128/5).
- `check-mo-demo.mjs 1360x840,390x664 full`: 60/0 and 60/0 (L0 to L14 from the map's Start, by real input).
- New row, red on the base first: `check-mo.mjs right`'s R4 rows (G4.3 right on H2−, every frame from the right line's arrival until the last paper piece is gone). Base: 1360x840 Full 14 pieces over the line, Lite 7; 390x664 Full 14, Lite 7; Still none thrown. R4: passes in all six.
- The design agent's defects, on the base in a clean run: the ready check's first phone screen showed its line and Next at 600, 1300 and 3500 ms (390x664); F1-4's corner picture is `.mo-fthumb.is-ref` (W6 FD5, on purpose); no "π2p" on the board at 250, 600, 1000 and 1600 ms of H-BOND after an O2 board.
- Looked at: screenshots of G1a, G3, G4.1, G6, the map, the ready check, Waves, Practice and free build at 1360x840, 390x664, 844x340 and 320x568, beside `docs/mo-rethink/mock/shot1-still.png` and `shot2-still.png`.
- After Sam's 2026-12-11 answer (the desktop head no longer plays H-BOND or shows the magnet): desktop `right` 174/0, `extras` 36/0 and `predict` 13/0 at 1360x840 Full and Still, rerun on that build. Not covered: Lite (only in the confetti row), the tilted tray (R2 is not in this branch), `check-mo guided`, `land`, `shots`, `motion` (other packages' modes; the desktop head rows of `check-mo-guided.mjs` that read the magnet, near lines 245 and 516, and `scripts/lib/mo-src-path.mjs:62`, now see no magnet on a desktop by Sam's answer), a real phone.
## 2026-12-12: MO rethink R3 after the R2 merge (builder session, team mo)

On `rethink/r3` 7245538 (the lead's merge of main 8736b64 as da816bd, plus R3's three fixes), built and served on 5230. All runs `1360x840,390x664 full,still` through the lock.
- Unit: the eight MO suites 921 passed.
- `check-mo desktop` 57/0; `guided` 313/0 (the R3 redraw row passes); `free` 267/0; `right` 286/0; `motion` 201/0 (idle 39 animations at 1360 x 840 Full, at most 40); `shots` 242/1, the one the H5.swap "chip:swap=live" row the lead lists as a base failure (the map block's H10 rest row passes; `shots 1360x840 full --only=map` alone 16/0 too).
- `land` 92 passed, 1 failed: the handoff row at 1360 x 840 Full stopped at W4 (F2-6's h2-b counter, 2 plus then Check, not judged right). Re-run alone at 1360 x 840 Full: R3 37/0 (the handoff row passes) and the base, main 8736b64 built into scratch and served on 5210, 37/0. One failure in two R3 runs, on a foundations screen R3 does not draw; [TBD] whether it is a timing flake, a third run would tell.

## 2026-12-11: MO rethink R3, round 2: phone electrons 22 px, and the 844 x 340 fold row (builder session, team mo)

On `rethink/r3` d26c8ed (Sam's answers of 2026-12-11 merged from 672eb33), built and served on 5230; base 5210. Same machine and lock as the entry below.
- Unit: the eight MO suites 908 passed. `tests/mo-diagram.test.ts:596` changed with Sam's approval (phone rest spots 6.5 at 390 x 664; 375 x 548 keeps 5.5). Row 462 did not change: the atoms' own AO arrows keep the 18 px look, so their spacing holds.
- `check-mo guided 1360x840,390x664 full,still` 313/0; `844x340,320x568 full` 216/0. `free` 267/0 and 134/0. `right` 286/0 and 360/0. `shots 1360x840,390x664 full,still --only=bond,found,magnet` 130/0. `motion 1360x840,390x664 full,still` 162/0; `motion 320x568 full` 50/0.
- `motion 844x340 full`, alone, three times on each build: R3 49/1, 49/1, 49/1; base 5210 49/1, 49/1, 49/1. The one row is "the fold's end frame has no bank socket or leftover copy on the board" on both builds. A script that repeats the row's steps (G4.2, the G3 carry, the filled G3, then G4.1) found on both builds the 14 confetti pieces of the panel's step-done moment (`stepDone`, `ui/panel.ts`) thrown from x 613 about 510 ms before G4.1, with 0 to 6 of them over the tray (16 to 528) at the row's read (4 runs each: R3 0, 3, 6, 1; base 0, 1, 4, 2). Confetti origin, birth time, tray box and read time match within 15 ms. The row's earlier single base pass was a draw with no piece over the tray.
- `CI=true pnpm verify` exits 1 again: 7 tests time out at vitest's 5000 ms (mo-play, mo-shot-leak, mo-deck M4, mo-engine P14, mo-practice-dom) and the mo-aria hook at 10000 ms, with the load rising from 0.8 to 5.2 during the run; every non-timeout part passes. [TBD]: verify on a quiet machine.
- Looked at: 390 x 664 G3 on O2 and C2 with the 22 px arrows.

## 2026-12-11: MO rethink R3, the board (builder session, team mo)

On `rethink/r3` from ca8e664 (main with R1 and the amended SEAMS), built with `pnpm web:build`, copied to scratch and served on 5230; the base is the lead's build of main on 5210. Cloud container, 4 cores, shared with the R2 and R4 builders; every browser run through `scripts/lib/browser.mjs --locked`. Logs in the R3 scratch folder.
- Unit: `pnpm exec vitest run mo-diagram mo-color mo-motion css-scope mo-css-owners mo-flow mo-plug mo-imports` 906 passed (R3 rows included). `CI=true pnpm verify`: see the last line of this entry.
- New rows red first: `check-mo guided 1360x840,390x664 full` on 5210 fails the 9 R3 rows (old 26 px and 22 px letter tags, the dashed app electron, 22 px arrows, 36 px over the top level, no tile, no molecule after H-BOND); on 5230 all pass.
- `check-mo guided 1360x840,390x664 full,still` 313 passed, 0 failed (pitch 73.5 at 1360 x 840, 44.9 at 390 x 664); `844x340,320x568 full` 216 passed, 0 failed (43.1 and 36.0, as before).
- `check-mo motion 1360x840,390x664 full,still` 162 passed, 0 failed (idle 33 animations on desktop Full, 0 in Still, 0 layouts, 0 SVG paints, no loop; G4 pitch 46.5 at 390 x 664). `844x340,320x568 full` 99 passed, 1 failed: "the fold's end frame has no bank socket or leftover copy" at 844 x 340, with two unnamed copies; the base passed it alone (50/0). A third solo run on R3 failed it again (4 copies). A script that repeats the row's setup (G3 then G4.1 on O2 at 844 x 340 Full) and lists what the row counts found, on both builds, class-less `<i>` confetti pieces of the panel's right-answer moment (`--dx`, `--up`, `--down`, `--rot`) launched from the panel at x 613 and flying left over the tray at 100 and 420 ms: two on R3, one on 5210. So the base meets the same race; the row counts confetti whose random path crosses the tray. Not an R3 change; [TBD] for the lead: the row could skip the confetti pieces the way it skips sparks, which needs a check change only the lead can rule on.
- `check-mo free 1360x840,390x664 full,still` 267/0; `844x340,320x568 full` 134/0.
- `check-mo 3d desktop full,still` 443/0; `3d phone full,still` 427/0.
- `check-mo right 1360x840,390x664 full,still` 286/0; `844x340,320x568 full` 360/0.
- `check-mo shots 1360x840,390x664 full,still --only=bond,found,magnet` 130 passed, 0 failed (the base 129/1: H3.forms at 390 x 664 Full, a payoff 1133 ms early, a row the lead's notes list as flaky).
- Films sampled by script on 5230 at 1360 x 840 Full: H-BOND moves both atoms from their columns to the top band and grows two sticks by C; H7.magnet slides the magnet in at B and leans the molecule 6 px after C; with `data-mo-camera="atom"` set by hand the atoms stand on the floor, and with `data-mo-pivot` they ride to the columns, ending with no transform.
- Looked at: G3 on O2 at 1360 x 840, 390 x 664 and 844 x 340, C2 with app electrons, H2's 1s diagram, O2 bonded and with its magnet, against `docs/mo-rethink/mock/shot2-still.png` and `shot3-still.png`.
- Not covered: the board inside R2's kit tray (R2 not merged), a real phone, Lite, 375 x 548 and the other DS §6.2 phone sizes, `check-mo-demo`.
- `CI=true pnpm verify` exits 1, three runs: every failure is vitest's 5000 ms limit on the long playthrough tests (`mo-play` L0 to L14, `mo-shot-leak` L0 to L14, `mo-deck` M4, once `mo-engine` P14) at a load of about 5 on 4 cores. With the src folder of ca8e664 checked out in this worktree the same three tests time out the same way (5.3 to 5.9 s), and `mo-engine` imports nothing R3 changed. typecheck, lint, check-repo and the web build pass. [TBD]: verify on a quiet machine.
## 2026-12-11: MO rethink R2, the stage and camera (builder session, team mo)

On `rethink/r2` (eb1424e, 56cb806) from ca8e664 and 672eb33. Built with `pnpm web:build`, copied to scratch and served on 5220; the base (landed R1) served by the lead on 5210. Every browser run through `scripts/lib/browser.mjs --locked` on the shared 4-core container (three builders; load 0.8 to 4.9). Sizes 1360x840, 390x664 and 844x340 unless named.
- New rows red on the base first (`MB_R2_ONLY=1`, R2 rows only, on 5210): `desktop 1360x840 full` 2 passed, 8 failed (sky, tray, tabs, title, panel card, taper); `motion 1360x840` 2 passed, 8 failed; `still 390x664` 4 passed, 5 failed; `lite 390x664` 1 passed, 8 failed (camera, pivot, guard, H9, dive, Lite sky). The base passes the 63 px bar and back pill rows (unchanged).
- Final round on 56cb806: `check-mo still` 163/0 (run first); `desktop` 57/0; `phone` (its 7 sizes) 371/0; `lite` 45/0; `guided 390x664,375x548,320x568 still` 312/0 (the phone pitch rows hold with the top bar and tray); `shots` 361/1; `land` 156/0; `motion` 272/1.
- The two failing rows fail on the base too: shots 1360x840 Full H5.swap "chip:swap=live" early (base 450 ms early, R2 445); motion 844x340 Full "the fold's end frame has no bank socket or leftover copy" (base `motion 844x340 full`: the same row fails).
- Rows seen failing on R2 and fixed before the final round: guided W6-fix L11 Be2 G3 Next at 375x548 and 320x568 (the pivot turned a board that took input), shots map H9 and H10 (the gate closing mid-pivot left the camera in the diagram view), motion "no rAF loop at idle" (the opening film), land 1360x840 item 2 (H7's push-in in a 3D context: 65 frames in 2.5 s against the base's 152; flat diagram view: 118 to 134). Land item 2 stays near its edge: alone, R2 failed 1 of 2 runs at t 1550 and the base passed 2 of 2; the chip flips at 1569 to 1589 ms on R2 and 1563 to 1567 on the base (probe). Land's W4 hand-off row failed once on R2 and once on the base.
- Lewis kit proof (R2 changes `src/kit/shot.ts` only; Lewis does not import it): check-board desktop 160/5 (base 160/5, the same "left alone the model turns slowly" rows), phone 157/5 (base 158/4, "a drag across the board turns the model" on the same molecules); check-shapes desktop 190/0, phone 158/0; check-exercise desktop 99/0, phone 99/0. check-ghost: see below.
- Tray taper on the map (atom view), far edge over near edge as drawn: 0.874 at 1360x840, 0.864 on phones, 0.858 at 844x340 (`farNearRatio` gives 0.880 for the Lewis framing; DIRECTION's measured Lewis 0.875).
- Unit: `pnpm exec vitest run mo-motion mo-flow mo-plug kit-motion check-plan mo-color css-scope mo-css-owners mo-imports mo-aria` pass (31 in mo-motion, 8 of them R2's).
- `CI=true pnpm verify` on 56cb806 exits 1 on this machine: typecheck and lint clean, 3563 passed, 5 failed, every one a 5000 ms timeout (mo-deck M4, mo-engine P14, mo-play's two runs from the map, mo-shot-leak's run), at load 0.5 to 3. The same files on ca8e664's src and tests, run in this worktree a minute later: mo-deck M4, both mo-play runs and mo-shot-leak time out the same way (mo-engine P14 passed that time); mo-engine and mo-deck import no file R2 changed. [TBD] a verify on a quiet machine settles it.
- Ghost: `check-ghost take` on the base (5210) and on R2 (5220), each 0 failures (R2 208 copies, 6 settle waits capped); `check-ghost diff` 12 files, 23 differences, all in Lewis board copies, read mid-entrance in one take and at rest in the other, both ways round (original scale 0.4 0.3 against 1, opacity 0 against 1, copy heights within 0.25 px). R2 changes no Lewis file and no kit file Lewis imports. [TBD] a pair of takes back to back on a quiet machine, as R1's had 0.
- Round 2 on 4beef5e (the push-in writes only changes and starts 120 ms after A): land 1360x840 Full alone 5/5 (37/0 each; on 26edc0c, before the delay, 4/5 with item 2 at t 1555). check-board phone 3 runs each: R2 162/0, 162/0, 162/0; base 162/0, 161/1 (HCl "a drag across the board turns the model"), 162/0; the first round's extra R2 row (N2, the same drag row) did not come back. At 1360x840, 390x664, 844x340: still 163/0, desktop 163/0, land 156/0, motion 272/1 (844x340 "the fold's end frame has no bank socket", which the base fails too). H7 probe on a quiet machine (3 runs each): the chip turns at 1567 to 1572 ms on R2 and 1575 to 1577 on the base, 144 to 151 frames in 2.5 s against 152.
- Looked at: screenshots at 1360x840, 390x664, 320x568 and 844x340 of the map, G3, the pivot and H-BOND at its top (tip 12°, 1.1, the rest dimmed), against `docs/mo-rethink/mock/shot2-still.png`.
- Not covered: a real phone; the board fitted to the floor (R3) and the map drawn on the tray (R4).

## 2026-12-10: MO rethink R1, the Lewis stage in the kit (builder session, team design)

On `rethink/r1` from c4b0727. Baseline: c4b0727 built into scratch (`dist-before`), served on 5293 (5292 for the baseline takes); R1 built and served on 5292. Every browser run through `scripts/lib/browser.mjs --locked`, at shared load (load average 54 to 193 over the runs; other sessions' W6 and f2-6 runs at the same time). Logs in the R1 scratch folder.
- Unit: `pnpm exec vitest run kit-tray kit-motion css-scope theme-colors kit-termcard mo-color` 151 passed; `pnpm typecheck`, `pnpm lint` clean; full `vitest run` 3552 passed (inside verify).
- Ghost: `check-ghost.mjs take` on c4b0727 and on R1, each 197 copies, 0 failures, 1 path problem (390x664 free: 2 atoms after three drags, on both builds); `check-ghost.mjs diff` 11 files, 0 differences.
- snap-dom: desktop pair taken back to back with nothing else running, `diff --allow root-vars` 0 differences over 14 screens (without the allowance 14, one per screen: the new token variables on the root's inline style). First pair (desktop and 390x844): the same, plus the pointing hand's `is-on` on 1360x840 methane-orbitals (ui.ts holds the hand back while the board moves; gone in the quiet pair) and 390x844 water-polar-term missing from the c4b0727 take (a path failure there).
- Byte check: screenshots of `/lewis`, `/shapes`, `/exercises` at 1360x840 and 390x844, reduced motion, and a hash of every `.mb` element's class, box, background, font size and shadow: the same hash on c4b0727 and R1 for all six.
- Lewis suites on R1: check-board desktop 165/0, phone 162/0; check-exercise desktop 99/0, phone 99/0; check-shapes phone 163/0, desktop 179/0 on the quiet rerun (the first, at load about 190, stopped at question 13 on a 30 s scrollIntoView timeout; c4b0727 195/0 on its rerun; the count depends on the dealt deck); check-browser phone 1530/0. Desktop: see the lead's re-run below.
- Lead re-run, 2026-12-11 (cloud container, 4 cores, load about 1.9, nothing else running; R1 merged with main 88f8b74 at 9b1539b, served on 5210; base c4b0727 served on 5211; Chromium 158 through a `PLAYWRIGHT_BROWSERS_PATH` folder that names the installed build 1243 as 1248, since the repo pins Playwright 1.64.1 and its browser download host is blocked here):
  - `check-shapes.mjs desktop` 148 passed, 0 failed (question 13 passed).
  - `check-browser.mjs desktop` 1565 passed, 5 failed. XeF4's δ+ tag row passed. The 5 failures are one row, "lift finished" (`scripts/check-browser.mjs:501`, the 3D lift above 0.99 when read), on SF4 0.96, XeF2 0.88, SF6 0.88, XeF4 0.96 and SO4 2- 0.96.
  - Each of those five alone (`check-browser.mjs desktop <index> 1`), R1 then base: SF4 R1 pass, base fail (0.96); XeF2 both pass; SF6 both fail (0.96); XeF4 both pass; SO4 2- R1 fail (0.72), base pass. The base fails the row as often as R1, and R1 changes no Lewis script or 3D code (`git diff --name-only c4b0727 479ffe0 -- src`: kit.css, sky.ts, tray.ts, tokens.ts, lewis/styles.css and two AGENTS.md files), so the row is a timing failure of this machine's software WebGL, not R1's.
- MO still loads: `check-mo.mjs desktop` 33/0, `phone` 217/0 (default sizes and tiers).
- Looked at: the R1 Lewis screens above beside c4b0727's; the CSS tray in a harness page (real kit.css, cssVars(), trayHtml(), skyHtml({ page: true })) at 1360x840 in the atom view, the diagram view and Still, beside `d-extras-lewis-g1`. The atom view's far edge drew at about 0.89 of the near edge; the Lewis shot reads about 0.90.
- Not covered: the tray mounted in MO (R2), Lite, a real phone, 844x340 and 320x568 for the Lewis suites.

## 2026-12-09: H3.forms on phones, fix/h3-forms (fixer session, team mo)

On `fix/h3-forms` from c4b0727, served on 5290 through `scripts/lib/browser.mjs --locked`, shared load. Red first: the lead's release log on ae48bde (H3.forms at 390x664, 375x548, 320x568, 844x340 Full) and `check-mo shots 390x664 full --only=found` on c4b0727 (the same row, 1134 ms early); e26f731's build passed that run. The cause was read from a temporary dump of the guard's trigger frame on both builds, reverted before the commit.
- `CI=true pnpm verify` exit 0.
- `check-mo shots 1360x840,390x664,320x568,844x340 full,still --only=found`: 196 passed, 0 failed.
- `check-mo shots 390x664 full` (every block): 77 passed, 0 failed.
- `check-mo found 320x568,390x664 full,still`: 524 passed, 0 failed.
- `check-mo found-w6` (its default sizes): 230 passed, 0 failed.
- `check-mo guided 1360x840,390x664 full,still`: 289 passed, 0 failed; `check-mo free 1360x840,390x664 full,still`: 267 passed, 0 failed (both use the board's live line).
- Not covered: shots at 375x548 (the found block passes at the three other phone sizes), motion (solo), the screen reader itself.

## 2026-12-09: F2-6 on a short phone, fix/f2-6 (fixer session, team mo)

On `fix/f2-6` from 7f575e8, served on 5290 through `scripts/lib/browser.mjs --locked`, shared load. Red on 7f575e8 first: the lead's `check-mo found` log (F2-6 H2 and He2 tabs at 375x548 and 320x568, Full and Still, 8 failures), and a probe of the same build at 320x568 Still (σ1s bar at y 400, panel top at 377).
- `CI=true pnpm verify` exit 0.
- `check-mo found 375x548,320x568,390x664 full,still`: 786 passed, 0 failed.
- `check-mo found-w6` (its default sizes): 230 passed, 0 failed.
- `check-mo guided 375x548,320x568`: 212 passed, 0 failed.
- `check-mo extras 320x568`: 43 passed, 2 failed, both m6 head-slot rows at G4.1 and G5.2 in Full, which fail on e26f731 and 7f575e8 too (the lead's logs); the changed rule only matches F2-6's tabs.
- Looked at: a screenshot of F2-6 at 320x568 Still, σ1s and its two arrows whole above the panel, the tag beside "Electrons placed", the two counters side by side.
- Not covered: 844x340 and desktop (the rule does not apply there), Lite, the shots mode.

## 2026-12-09: W6 fix-found (L10 Lewis Next held sideways, demo F0-3i, Waves on a phone) (builder session, team mo)

On `w6/fix-found` from 285add3, served on 5248 through `scripts/lib/browser.mjs --locked`; base 285add3 built into scratch and served on the same port for the comparison runs (logs in the w6/ff scratch folder).
- `CI=true pnpm verify` exit 0 (3454 tests).
- Red on 285add3 first: found-w6 B3 at 844x340 Full and Still (Next under `div.mo-lewis`); found-w6 M8 at 390x664, 375x548 and 320x568 Full and Still (left atom below the board); check-mo-demo 390x664 Full L0 to L0 with the old script (dead end on F0-3i). M8 at 844x340 Full and Still red on 7b2df45, before the sideways layout.
- Green: found-w6 352/0 at 390x664, 375x548, 320x568 Full and Still; 118/0 at 844x340 Full and Still; found-items 200/0 at 1360x840 and 390x664 Full and Still; check-mo-demo 60/0 at 390x664 Full and 1360x840 Full (15 of 15 lessons), 60/3 at 390x664 Still (15 of 15 lessons); found-w6 114/0 at 1360x840 Full and Still on the final build (FD5, a frame-timing row, missed once at load about 10 and passed on the rerun at load 2.6; 285add3 60/0 at 1360x840 Full).
- Same failures on 285add3: found's F1-P1 row (H3.apart read instead of H2.bloom, then no Flip) at every size in Full; predict's six G5.1 and H7 rows at 390x664 Full (at 844x340 285add3 stops earlier, on Next under the Lewis drawing); found-items' L7-hold and L10 compare rows at 844x340 Full (5); the Still demo's three cue rows at 390x664 (G3, G3c.move and G3c.dir: Next under the step rail, run on 285add3 for L7 and L12).
- Demo at 844x340 Full: 53/3, L10 passes; L12 and L14 stop at G3c.move with the coach card over Undo (design blocker 4, the same L12 dead end on 285add3 in the design review's run).
- Not covered: found-motion and the shots mode; the guided, still and land modes for the one mo.css rule (it applies only to PR-O2-LEWIS under 500 px tall).

## 2026-12-09: W6-C (free build, practice, map, shared board) round-end (builder session, team mo)

On `w6/c-board` from e26f731, served on 5242 through `scripts/lib/browser.mjs --locked`, base e26f731 built into scratch and run with this branch's scripts (logs in the W6-C scratch folder). Shared load (other W6 builders' runs at the same time), so timing rows are not judged here.
- `CI=true pnpm verify` exit 0 (3255 tests).
- New rows, each red on e26f731 first: free FD1 (chips over σ*2p at 390x664, 320x568, 844x340 Full and 390x664 Still), w6-code 9 (390x664 Still), FD2 (a row cut after Tab at 320x568, 844x340, 375x548 Full, on the build before the FD2 fix); practice W6-L16, L19 (1360x840 and 390x664 Full), L18 (1360x840 Full); map W6-L22, L24 (1360x840, 390x664 Full), L23 (390x664 Full).
- Green on the fixed build: free 263/0 at 1360x840 and 390x664 Full and Still, 204/0 at 844x340, 320x568 and 375x548 Full; practice 258/0 at 1360x840 and 390x664 Full and Still; guided 280/0 and still 47/0; desktop 33/0; phone 217/0; found 130/0 and terms 28/0 at 390x664 Full; map 224/6 at 1360x840, 390x664 and 320x568 Full, the 6 the base's own (15 rows expected, 17 drawn: W6-L33, package E).
- Final build (the W6-L21 Waves link, after the lead's rulings): the Waves rows red on e26f731 (no link); map 280/8 at 1360x840 and 390x664 Full and Still, the 8 the base's own W6-L33 rows; found 257/0 at 1360x840 and 390x664 Full; practice 254/1, the one a press on a quiz choice still arriving at 1360x840 Full under shared load (the same rows passed on the earlier build, 258/0; the rerun at 1360x840 Full on the final build, 66/0).
- Not covered: motion, land and the shots mode (solo timing modes, the lead's landing run); RD6's land W4 row was probed four times at 1360x840 Full and did not show the offer over the counters.

## 2026-12-09: M-RIGHT round-end against 077a495 (builder session, team mo)

On `mo/right-feedback` at e8efe69 (code d161ee5), served on 5235 through `scripts/lib/browser.mjs --locked`; base 077a495 built in a scratch worktree and run with its own scripts. Load average about 6.
- `CI=true pnpm verify` exit 0 (3232 tests).
- right: 85/0 at 1360x840 and 390x664 in Full and Still (desktop rows); on the phones (guided rows in W6) 126/0 and 60/0 at 320x568, 120/0 and 61/0 at 375x548, 58/0 and 58/0 at 390x664, 118/0 and 59/0 at 844x340 (Full, Still).
- guided: 0 failed at all five sizes, Full and Still (base 0). still: 229/0 (base 221/0). land: W4's "Try 2 fills first?" offer at 1360x840 Full and item 9's finger scroll at 375x548 Still, both on the base too.
- New against 077a495: none.

## 2026-12-08: M-RIGHT landing rows (builder session, team mo)

On `mo/right-feedback` at d47aef2, served on 5235 through `scripts/lib/browser.mjs --locked`; base 38e6daa in a scratch worktree with its own scripts. Load averages 16 to 20 (Spotlight) on the first runs, about 5 on the reruns quoted here.
- Unit tests 3231 passed (`--maxWorkers=3`); `CI=true pnpm verify` timed out tests at load 16 to 20.
- right (reruns): 85/0 at 1360x840 and 390x664 in Full and Still; 184/3 and 87/1 at 320x568, 176/2 and 86/2 at 375x548, 176/0 and 87/0 at 844x340 (Full, Still).
- guided: 0 failed at 1360x840, 375x548, 844x340; 1 at 320x568 and 390x664 (n-1). Base 38e6daa: 0 failed at all five.
- land: item 9 rows at 320x568, 375x548, 390x664 and 844x340 Still, and W4's offer; base: W4's offer at 1360x840 and a finger-scroll item 9 at 375x548 Still.
- still: 228/2 (b2 at 320x568 Still); base 221/0.

## 2026-12-07: M-RIGHT R-R3 (builder session, team mo)

On `mo/right-feedback` at 1b5ad37 (the merge 39aa2b3 of lead/mo-hooks 38e6daa under it), served on 5235 through `scripts/lib/browser.mjs --locked`. Base for failures: 38e6daa, built in a scratch worktree and run with its own scripts.
- Red first: on ace1949, extras-x at 320x568, 375x548 and 844x340 Full, 7 failed (X2 where and count: the cue over the why-line or the reveal line, and the cue's words a reveal line's); right, the words ("H2's") and the keys (Tab never on the cue); cueText's vitest. Planted faults in a scratch build: the cue forced over the line, and the tap's scroll removed, each turned its coverage row red. On 39aa2b3: the pinned row probe (F1-5, G3c.dir) and the + presses after a tap (F2-6 he2-b: 61 px drop).
- Green on 1b5ad37: right 85/0 at 1360x840 and 390x664 in Full and Still, 187/0 at 320x568, 178/0 at 375x548, 177/0 at 844x340; extras-x 262/0 (1360x840, 390x664 Full and Still), 145/0 (320x568, 844x340 Full), 73/0 (375x548 Full); still 86/0 and 90/0 at 375x548 and 320x568 (M-SRC's ring row with the pinned Next); free 253/0 and 126/0; phone, desktop, found, found-items, found-motion, guided at 1360x840 and 390x664, extras, predict, lite and terms as on 38e6daa.
- The same as 38e6daa: 3d desktop and phone; extras, found, found-items, predict at the small sizes; map; motion; shots; land 1360x840 W4's offer.
- Not on 38e6daa: guided 320x568 n-1 x2 and R2-M1 at 320x568 and 844x340 (the same on the merge 39aa2b3, run there); land item 9 at 320x568 and 844x340 (G4.1 after a drop, G5.2 after the payoff) and 390x664 Still (not run on 39aa2b3).
- `CI=true pnpm verify` exit 0 at 1b5ad37 (3231 tests).

## 2026-12-07: M-RIGHT fix round 2, D-0050 on the phones (builder session, team mo)

On `mo/right-feedback` at d6b0f7b, served on 5235, every run through `scripts/lib/browser.mjs --locked` on the shared queue.
- Red first, on a4544db (built in a scratch worktree): `check-mo right 320x568,375x548,844x340 full` on the six rows of the design call, 4 passed and 14 failed (the line left the view, or nothing that leads on took a press). C3's test failed with no `holdWhile`. C1 and C2 tighten two checks; a4544db has no bug for them to catch, so they have no red run.
- `right`: 85 of 85 at 1360x840 and 390x664 in Full and Still; at 320x568, 375x548 and 844x340 Full every row passes, with the cue taps (92, 90 and 90 asserts, 0 failed).
- Passed: desktop, phone (7 sizes), guided, found, found-items, found-motion, extras-x, extras, predict, still at their sizes and tiers; terms 390x664.
- The same as 012984b (not M-RIGHT): extras, found, found-items and predict at the small sizes; 3d phone; lite and motion (H-BOND stamp, idle rAF loop); map; shots (G4.4, H5 words, leave block, H3 redraws at 844x340); land item 9 (GD11). land 1360x840 Full W4 with the "Try 2 fills first?" offer: 1 of 4 runs on 012984b, 2 of 4 here.
- `CI=true pnpm verify` exit 0 at d6b0f7b plus these docs (3057 tests).

## 2026-12-07: M-3D-R fix round 2 (builder session, team mo)

On `mo/orbital-3d-r` after 86abc27, commits 3bdbf35 to 167089f. Builds from detached scratch worktrees: 1776928 on 5291, 86abc27 (the worktree's dist) on 5231, each later commit on its own port; every browser run through `scripts/lib/browser.mjs --locked`, runs that gave up on a still line run again. Logs and evidence: the M-3D-R scratch folder (`r2/`, `headed/`, `evidence-r4/`).
- Red on 86abc27 with the new rows: `3d desktop full` 307 passed, 8 failed; `3d phone full` 297 passed, 2 failed. The rows: the desktop card over the dock at 1360x840 (σ2s's card to y 821, the dock from 770; 3D and poster); with OS reduced motion turned on mid-session a closed card stays (sheet not hidden at 1360x840; at 390x664 the dim layer stays and a press on the board lands on it); a store change during a cold load leaves the card on its start poster (combine never done). The planted leak (a scratch build keeping the canvas on `window`) turns the detached-canvas row red: 2 detached canvases.
- Green on 167089f: `3d desktop full,still` 436 passed, 0 failed (1360x840, 844x340, the poster at both); `3d phone full,still` 420 passed, 0 failed (390x664, 375x548, 320x568). 390x664: the first render owns each level's long frame (22 to 349 ms, the model build 1 to 4 ms); JS heap 6.8 MB at mount, 11.9 MB after five levels; one WebGL context, no detached canvas after leaving. `CI=true pnpm verify` exit 0 (2815 tests).
- Kit (cue.ts again), on 3bdbf35: check-browser desktop 1568/0, phone 1529/1 then 1528/2 (δ-tag overlap rows on CO3, then BF3 and PCl5; 1776928 fails SF6's the same way, and a tap timeout), desktop and phone extras 419/0 and 319/0, check-board 165/0 and 162/0, check-shapes 151/0 and 181/0, check-exercise 99/0 and 99/0, check-ghost 209 copies 0 failures, snap-dom 45 differences against 1776928, the same cue-hand capture timing as round 1.
- Terms in Still, traced (the coordinator's ask): with a timeline on the real press, on both builds the card is shown and focused 3 ms after the click and `terms.ts` asks for one animation frame to write `view.term`; nothing waits on a transition or animation event. On 86abc27 that frame ran 2 s later with an idle main thread (the longest lag 68 ms); on 1776928 1 to 14 ms later, because its 0.01 ms transition made the runner draw a frame. Headed (a visible Chrome window, solo): the same, 1.1 to 1.8 s on 3bdbf35 and 1 ms on 1776928. In this runner an idle page's frame comes about once a second on either build (1776928's own idle frame request took 997 ms). The card paints on the next frame a browser draws, which a page in front draws at display rate, so nothing shows late to a student. `check-mo terms` still fails its view.term row in this runner (Full and Still at 1360x840 on 3bdbf35); the row and terms.ts are unchanged.
- Evidence (`evidence-r4/`, 227 shots on a1ee039): the cards at every size and tier as round 1; the canvas's first frames paused at 0.93 and 1.0 opacity of its fade-in, with the poster (frame a also has the poster mid-fade-out). Corrected 2026-12-07 (re-check r3): only frame b is on the start pose; frame c is past it (the spheres at about x 213 and 447 against 180 and 473), since the canvas reached full opacity and A then started before the shot. D1 still holds: the canvas was at full opacity before anything moved; the 844x340 inflate paused at 0, 48, 112, 192 and 320 ms of its 320 ms; Space skip done 70 ms after the key; π*2p's drifting dot at 1600 to 4000 ms; σ2s's merge at 700 to 1000 ms (m5, not fixed).
- Not covered: a real phone; terms in Full and Still at 390x664 on the final commit; the shared MO matrix after round 1 (round 2 changed only `orbital3d/`, `diagram/board.ts`'s aria-expanded and `kit/cue.ts`).

## 2026-12-07: the desktop swapped tile removed (lead, team mo; Sam's ask)

On `mo/swap-tile` off lead/mo-hooks 329b012. `freeTiles` draws no order tile while the swap switch is on, so the swap chip beside Placed says it once on every size.
- Red on 329b012: `vitest tests/mo-free.test.ts` 1 failed (the swapped board's tiles); `check-mo free 1360x840 full` 61 passed, 1 failed (the ledger still drew "Swapped: σ2p below π2p").
- Green: `vitest` mo-free and mo-free-leak 126 passed; `check-mo free` at 1360x840, 390x664, 375x548, 320x568 and 844x340 in Full and Still 637 passed, 0 failed; `CI=true pnpm verify` 3217 passed. The 1360x840 Full whatif frame shows the ledger with the count tile only and the chip beside Placed.
- Not covered: Lite, a real phone (phones never drew the tile).

## 2026-12-07: the swapped chip on desktop too (lead, team mo; Sam's ask)

On `mo/swap-desktop` off lead/mo-hooks 38e6daa. `freeChips` adds the "Swapped: σ2p below π2p" chip beside Placed on every size while the swap switch is on (it was phones only, PM-2026-12-05-mfree item 6); the desktop tile stays.
- Red first: `tests/mo-free.test.ts` "a swapped board states nothing as fact" failed on the old model.ts; `check-mo free 1360x840 full` on a build of the old model.ts: 58 passed, 3 failed (no chip at 1360).
- Green: vitest mo-free 115/115; `check-mo free` at 1360x840, 390x664, 375x548, 320x568, 844x340 in Full and Still: 627 passed, 0 failed. Desktop end frame checked by eye: the chip sits beside Placed, clear of the board.

## 2026-12-07: M-SRC landing fix, the finger snap after a lift (builder session, team mo)

On `mo/sources` at a9531d8; `CI=true pnpm verify` exit 0 (3217 tests). Red first on ff5474d's build: `check-mo land 390x664 still` 55 passed, 2 failed (the +45 px finger-scroll row, O2's line at 433 under a 446 edge, and the -70 px row, GD11). Cause, found with a probe in the M-SRC scratch (`probe/`): the browser fires pointercancel on a touch pointer when it takes the touch over for scrolling, and the panel's end-of-touch listener took that as the lift, so a finger scroll never counted as moved and no snap ran after it (on e86e337 the +45 row passed only because the panel started at 0). Fixed in `src/modules/mo/ui/panel.ts`: a touch ends at touchend or touchcancel.
- Browser on a9531d8 (build served on 5264): land 390x664 Still 57/0; land at 1360x840, 390x664, 375x548, 320x568, 844x340 Full and Still 268 passed, 2 failed (the -70 px row at 375x548 Still, GD11, and the hand-off row at 1360x840 Full, which passed on a rerun: land 1360x840 Full 37/0); still at the five sizes 221/0; guided 278/0 at 1360x840 and 390x664 Full and Still, 270/0 at 375x548, 320x568, 844x340 Full.

## 2026-12-06: M-RIGHT round-end runs after the tip merge (builder session, team mo)

On `mo/right-feedback` at cee6e45 (lead/mo-hooks 012984b merged in), served on 5235, every run through `scripts/lib/browser.mjs --locked` on the first-come queue. Baseline for failures: 012984b, built in a scratch worktree and served on 5235.
- Tests: `CI=true pnpm verify` exit 0 at cee6e45 plus these docs (3055 tests). Earlier, at machine load 14, it timed out 2 to 3 heavy tests (mo-deck M4, mo-engine P14, mo-play), each passing alone.
- Passed: desktop 1360x840 full,still; phone (7 sizes) full,still; guided, found, found-items, found-motion, extras-x at 1360x840,390x664 full,still and 320x568,844x340 full (found and found-items at the small sizes aside, below); extras, predict, still at 1360x840,390x664; terms 390x664 full; right at 1360x840 and 390x664 in Full and Still (85 of 85 each).
- Fail the same way on 012984b (not M-RIGHT): extras 320x568/844x340 (m6 head slot, g3-q's term); 3d phone (σ2s and σ*2s lines); found and found-items 320x568/844x340 (L7-hold and L10 fit, the hand's taps); predict 844x340; lite and motion (G4.3's H-BOND stamp, the idle rAF loop `q` and 1 layout); map 390x664 (15 rows vs 17); shots (G4.4's line and H5.pick/H5.morph words before C, block leave at 320x568, H3 redraws at 844x340); land item 9 (GD11).
- Fail on this build only: right 320x568 Full 6 rows, 844x340 Full 4 rows (HANDOFF 2026-12-06, open). land 1360x840 Full W4 failed 2 of 4 runs with the "Try 2 fills first?" offer on screen in place of F2-6's counters.
- Red runs: right 1360x840,390x664 Full with the screen held only in the pause (12 failed, M-0049); shots with the guard not waiting for the moment (9 more failures than 012984b at 1360x840,390x664 and 9 at 320x568,844x340); extras-x X1 count with Session.press (4 sizes); found 320x568/844x340 F1-6 with the scroll after every Next.

## 2026-12-06: M-SRC landing fix, G5.2's right line at S1 + 120 ms (builder session, team mo)

On `mo/sources` at 18a5f35; `CI=true pnpm verify` exit 0 (3217 tests). Red first on c107678's build: `check-mo shots 1360x840 full --only=magnet` 5 passed, 1 failed (N2's right line 76 ms before S1 + 120; the lead's landing run had O2's too, 90 ms). Cause: the line inflated after the painter's `--wait`, which is 0.14 s only while a piece leaves; once the head was kept on the answer, nothing left on a desktop. Fixed in `src/modules/mo/mo.css` with `rightLineAfter` in `src/modules/mo/timing.ts`: the G5.2 right line waits at least 120 ms (`steps-g4-g7.md` §5.2).
- Browser on 18a5f35 (build served on 5264): `check-mo shots` at 1360x840, 390x664, 375x548, 320x568, 844x340 Full and Still 569 passed, 29 failed, the same 29 rows as the lead's landing run on c107678 (567/31), whose other two were the magnet rows; guided 1360x840 Full and Still 141/0.

## 2026-12-06: M-SRC landing fix, Next's ring in Still at 375x548 (builder session, team mo)

On `mo/sources` at 46c0250 (on the merged tip e86e337); `CI=true pnpm verify` exit 0 (3217 tests). Red first on e86e337's build: `check-mo still 375x548` 44 passed, 1 failed (N2's Next at 488 to 540 of 548, ring to 550.5). Cause: the snap that runs a frame after a paint on a scrolled phone panel counted the foot in view with no room for its ring and took Next back to 8 px from the bottom. Fixed in `src/modules/mo/ui/panel.ts`: `revealFoot` and that snap keep 11 px under the foot's lowest edge (`FOOT_ROOM_PX`, `footBottom`).
- Browser on 46c0250 (build served on 5264): still 45/0 at 375x548 and 176/0 at 1360x840, 390x664, 320x568, 844x340; guided 278/0 at 1360x840 and 390x664 Full and Still, 270/0 at 375x548, 320x568, 844x340 Full.

## 2026-12-06: M-SRC, D-0049's item 1 row and ruling 6's ring (builder session, team mo)

On `mo/sources` at b8e424c; `CI=true pnpm verify` exit 0 (2911 tests). Red first: land item 1's narrow-head row (D-0049) on 5981b73's build at 844x340 and 320x568 (4 rows: the sampled d ran 12 to 31 as the head re-inflated mid-G5); the n-1 ring rows (Next's ring read at the halo's painted edge, at least 2 px clear of the right line's border and inside the view) on 23e1d2b's build at 390x664, 375x548, 320x568, 844x340 (9 failed: the ring 2 to 3.5 px over the border, and past the bottom at 390x664).
- Browser on b8e424c (build served on 5264): guided 360/0 at 390x664, 375x548, 320x568, 844x340 Full; guided 278/0 at 1360x840 and 390x664 Full and Still; land 112/4 at 844x340 and 320x568 Full (the four are item 9 GD11 cuts; item 1 passes); land 96/1 at 1360x840 and 390x664 (item 9 at 390x664 Still, GD11).

## 2026-12-06: M-SRC fix round 2 (builder session, team mo)

On `mo/sources` at 8dbe5a6; `CI=true pnpm verify` exit 0 (2911 tests). New asserts red first on 5981b73's build (`check-mo guided` at 1360x840, 390x664, 375x548, 320x568, 844x340: 57 failed): the room at G5.1's opening, the head never redrawn from G5.1's answer through the magnet, the head's pieces and the pair view held still over that span, data-mag on the kept head, every streak mark whole in the head's content box, He2 with no room and its name, Next's ring clear above (4 px on 5981b73). `tests/mo-flow.test.ts`: the head's stamp the same from G5.1 to G5.2's answer, red with the room only from G5.2.
- Browser on 1f4af38/8dbe5a6 (build served on 5264): guided 264/0 at 375x548, 844x340, 320x568; still 84/0; extras 78/0; predict 27/0; terms 390x664 56/0; phone 217/0; desktop 33/0; land 96/1 at 1360x840 and 390x664 (item 9 at 390x664 Still, the GD11 debt); land 108/8 at 844x340 and 320x568 (five item 9 cuts as on 15696f8, and three item 1 rows: the pair view at d 21 to 28, not 30, where the head is under 330 px; see the M-SRC return); extras 69/5 at the small sizes (the base's five; the m6 head rows now fail only on the slot's 132 px, every piece whole); predict 844x340 1 failed (PR-O2-LEWIS, as on 15696f8). On 8dbe5a6: guided 276/0 at 1360x840 and 390x664 (the corrected R2-M1 assert red on 5981b73: 14 of 38 samples on a re-inflating head). Evidence `scripts/evidence.mjs M-SRC --plan mo-src` at 1360x840, 390x664, 375x548, 320x568 and 844x340 (M-SRC scratch `evidence-r3/`).
- Not run: motion, found-motion, lite, 3d.

## 2026-12-06: M-SRC fix round 1 (builder session, team mo)

On `mo/sources` at 5993622; `CI=true pnpm verify` exit 0 (2911 tests). New asserts seen red first: `check-mo guided` MS-1 and MS-2 (the head's name, slot, rail and streak marks keep their place and size when the magnet arrives; the pair view's atoms move only by the 6 px lean on B2 and not at all on N2) red on the 15696f8 build, 8 failed at 1360x840 and 390x664 (name cut to 18 px, marks squashed to 4.5 px, atoms moved 20 to 80 px); n-1 (Next whole with its glow ring at 390x664) red on 741c9ff, bottom 658 of 664; `tests/mo-termcards.test.ts` M-SRC (no magnet beside a bond order 0 species on a card) red before `terms.ts`'s change.
- Browser on 5993622 (build served on 5264): guided 255/0 (1360x840 and 390x664) and 154/0 (844x340, 320x568); still 63/0; predict 27/0; extras 78/0; terms 390x664 56/0; phone 217/0; land 91/2 at 1360x840 and 390x664 (item 9 at 390x664 Still, the GD11 debt; the hand-off row at 1360x840 Full missed once and passed on a rerun, land 1360x840 Full 37/0); land 111/5 at 844x340 and 320x568, the same five item 9 cuts as the 15696f8 build; extras 69/5 at the small sizes (the WF1 head-fit rows and WF2's G3 term button, the base's five); predict at 844x340 1 failed (Next under the pinned Lewis drawing on PR-O2-LEWIS; the 15696f8 build fails the same). On 890a73f: found 130/0, found-items 49/0, practice 62/0, extras-x 65/0, desktop 33/0, terms 320x568 28/0; map 72/2 (the 17-row base debt).
- Evidence: `scripts/evidence.mjs M-SRC --plan mo-src` at 1360x840 and 390x664, in the M-SRC scratch folder `evidence-r2/`.
- Not run: motion, found-motion, lite, 3d.

## 2026-12-05: M-RIGHT, the last fix round (builder session, team mo)

On `mo/right-feedback` at 56bf956, the build from `expo export -p web` served on 5235, browser runs through `scripts/lib/browser.mjs --locked` (this branch's lock code predates 2c82a2f).
- `CI=true pnpm verify` exit 0 at the start of the round (2783 tests); after the fixes, tsc, lint, `vitest run` (2785 passed) and check-repo pass; the export was the served build.
- `check-mo right 1360x840,390x664 full,still`: 328 passed, 12 failed before the screen-hold fix (the red run), 340 passed, 0 failed after it.
- Passed: desktop 1360x840 full,still; phone (seven sizes) full,still; guided 1360x840,390x664 full,still and 320x568,844x340 full; found 1360x840,390x664 full,still; found-items 1360x840,390x664 full,still; extras 1360x840,390x664; predict 1360x840,390x664; still 1360x840,390x664.
- Failed, not yet compared with the pre-M-RIGHT build: see HANDOFF 2026-12-05 (M-RIGHT). land 390x664 Still item 9 is GD11's known debt.
- Not run (lock wait over 30 min): motion, found-motion, map, terms, land at 320x568 and 844x340, right at 320x568 and 844x340, a second lite; evidence for gate r2.

## 2026-12-05: M-3D-R fix round 1 (resumed builder session, team mo)

On `mo/orbital-3d-r` after 1776928 (the lead's merge of 2c82a2f), commits b92079d to 7d6b379. Builds served from detached scratch worktrees (old 1776928 on 5291, each fix commit on 5292 to 5295) and the branch's own dist on 5231 (7170e8a) for the shared matrix. Every browser run through `scripts/lib/browser.mjs --locked` with the default 4 shared slots; runs that gave up on a still line were run again. Logs and evidence: the M-3D-R scratch folder (`red-*`, `g6-*`, `mx/`, `base/`, `evidence-r2/`).
- Unit: `tests/mo-shape3d.test.ts` 49 tests, 7 new. All 7 failed on 1776928's source for the intended reason: halo 35.8 px for 20.1 (m4), σ2p marks overlapping on the 130 px canvas and a σ*2p mark on the node (B2), an AO lobe 3.2 px across at 110 px (B1), the poster's nuclei over its lobes with no lit fill (m3), a drifting dot 0.6 to 2.4 px into a mark's halo on σ2p and σ*2p (m6). `CI=true pnpm verify` exit 0 (2815 tests) on 0a74bde; tsc, lint, vitest and check-repo on 03c870b and after.
- Red on 1776928 with the new rows: `3d desktop full` 262 passed, 35 failed; `3d phone full` 244 passed, 37 failed. They are D13 (no aria-expanded, no lit row, nothing said), the lit row covered at 390x664, 375x548 and 320x568 (5 of 5 points), the line not whole at 390x664, AO lobes under 6 px on every poster and at 844x340, σ*2p's canvas marks 1.9 px apart at 844x340, tags not moving after a tilt, a skip leaving the canvas at opacity 0, focus lost on close.
- Red on this round's own builds, then green: no readable row above More at 320x568 (0a74bde, 294/1); one or two mixed frames on a cold open (b92079d to 675526a; green from 7d6b379); check-mo desktop's stepper-glow row in Still (green on 1776928 at 20/0, red with ruling 5's kit rule, green with the cue's head watch in 7170e8a, 33/0).
- Green on 7d6b379: `3d desktop full,still` 412 passed, 0 failed (1360x840, 844x340, the poster at both); `3d phone full,still` 416 passed, 0 failed (390x664, 375x548 and 320x568 shifts, the poster at 390x664 and 320x568). Diagram shift: 375x548 σ2s 129, π2p 63, σ*2p 0 px; 320x568 σ2s 105, π2p 52, σ*2p 0 px, sheet 330 to 403 px. 390x664: frame gaps median 16.7 ms, p95 18.1 to 18.7 ms; the first render owns each level's long frame (20 to 380 ms; building the model 1 to 4 ms); JS heap 6.8 MB at mount, 11.9 MB after five levels; one WebGL context, no detached canvas after leaving.
- Shared matrix on 7170e8a (kit, contract, plug, mount, mo.css): every MO mode at 1360x840 and 390x664 in Full and Still, and at 320x568 and 844x340 in Full. Green: desktop 33/0, phone (7 sizes) 217/0, guided, found, found-motion, found-items, map, still, extras, predict at both sizes, guided, map and found-motion at the small sizes, terms at 320x568. Failures equal to the same runs on 1776928: motion (idle layout and loop rows, H-BOND short), lite (H-BOND short), land (item 9, GD11), and at 320x568 and 844x340 extras (m6 head slot), predict (Next covered), found and found-items (L7-hold, L10), land (item 9). Different from 1776928: `terms` Still at 1360x840 and 390x664, "__mo.term() and view.term name the open card" (bond-order, null), twice. Traced: the terms part writes view.term one frame after the press, and in this page under Still the runner's next frame came 1.0 to 1.3 s later on both builds; the old build's write landed at 1.08 s, inside the row's 450 ms wait after the press, the new one at 2.8 s. The old 0.01 ms transitions gave the compositor frames to draw. Not seen in a real browser; open for the lead and M-TERMS.
- Lewis (kit rule): check-browser desktop 1568/0 (a first run had 4 lift-timing rows red; 1568/0 again and on 1776928), phone 1530/0, desktop and phone extras 419/0 and 319/0, check-board 165/0 and 162/0 (a first phone run had the CN- slow-turn row red), check-shapes 145/0 and 170/0, check-exercise 99/0 and 99/0. check-ghost: 209 copies, 0 failures on both builds. snap-dom diff 1776928 against 7170e8a: 45 differences, all the Lewis cue's hand present on three methane screens at 1360x840 in the old capture only; the hand comes on both builds within 400 ms of the screen (traced), so the new capture settled before the 0.7 s hand.
- Evidence for the gate (675526a; 7d6b379 moves only when A starts): `evidence-r2/` with index.json, 199 shots: every level in 3D and the poster at 844x340, 390x664, 320x568 and 1360x840 in Full and Still and at 375x548 in Full, each with the sheet, shift, lit row, line and AO lobe sizes measured; the predict answer at 1200, 1320 and 1600 ms; poster and canvas pairs; the Space skip; the tags after a tilt; the 844x340 inflate slowed 10 times.
- Not covered: a real phone, Lite in the 3d mode, the timing rows solo.

## 2026-12-05: M-SRC, the sourced research's changes (builder session, team mo)

On `mo/sources` from lead/mo-hooks d1d75ba; `CI=true pnpm verify` exit 0 (2908 tests). New tests seen red first (scratch `red-run.log`: 20 failed): `tests/mo-src.test.ts` (G5.2 lines and the bond order 0 rule, `againstMeasured` from the measured values, the guard sweep over every guided and practice strength and length item with a planted case, the L2 and L3 lines) and the M-SRC section of `tests/mo-flow.test.ts` (the G5.2 line and the magnet on the panel head, `shotVersion` on bond order 0).
- Browser (build of 3f530ea served on 5264, shared line, 4 slots): guided 246/0, found 509/0, found-items 197/0, still 54/0, practice 248/0 (1360x840 and 390x664, Full and Still); extras 78/0, predict 27/0 (both sizes); terms 390x664 56/0; desktop 33/0; phone 217/0; extras-x 390x664 Full 65/0; land 96/1 (item 9 at 390x664 Still, the GD11 debt P-CHECKS recorded, on O2's unchanged L10 line); map 390x664 Full 72/2 (the map now has 17 rows with X1 and X2 from M-EXTRAS at the base d1d75ba; the check still expects 15; untouched here). Not run: motion and found-motion (timing rows, the lead's solo runs), lite, 3d, and the 844x340 and 320x568 round (the line took about an hour per run).
- No new browser assert; the `mo-src` evidence plan throws if He2's head shows a magnet.

## 2026-12-05: M-FREE give-away rows for L12's ions and L13's distance (builder session, team mo)

On `mo/free` (round 2, ae1e499, and the final round F-R3 on top of a1926b0); `CI=true pnpm verify` exit 0 each time.
- `tests/mo-free-leak.test.ts` L12 row: with L0 to L11 finished, every ion free build opens is one a pool before L12 uses (the 9 of L4, L7, L8 and L10). Red on 1fd7694 (15 ions open, N2 2+ among them).
- L13 row: with L0 to L12 finished, a walk of the charge stepper over every open element, the pair memo carried as `free/part.ts` carries it, stays at the middle distance with no "Not to scale". Red on 1fd7694 (50 off-middle states).
- M3 row (F-R3): before L12, C2's + that passes over C2+ carries `film: false`; after L12 the steps carry `film: true`. Red on a1926b0. `check-mo free` checks the same on screen: no ghost, flight or electron animation for 600 ms.
- Not covered: the readings a student could infer from the board picture itself (the board draws every species' orbitals from L3 on by design).

## 2026-12-05: P-SHOTS, the shot guard, the aria sweep, planted faults and the runner's time limit (builder session, team platform)

On `platform/shot-guards` from 2c82a2f; the build served on 5247, old builds in scratch worktrees served on 5248, every browser run through `scripts/lib/browser.mjs --locked` with other sessions' runs sharing the machine. Logs in the P-SHOTS scratch folder.
- `check-mo.mjs shots 1360x840,390x664 full,still` on this build: 187 passed, 14 failed. Every redraw row passes. 12 failures are "no payoff piece before C" on six rows at both sizes in Full: H-BOND (the bond-order chip 230 ms early), H6.order (its right line 100 ms and chip 264 ms early), H5.pick (G2's right line 535 ms early), H8.length (G7.2's right line 250 ms early), H3.apart after G4.4 (G4.4's line 570 to 583 ms early) and H5.morph (L9's worked line 834 to 849 ms early). They go to the lead (see HANDOFF). The other 2 were H9.lead not played in Still, which Still never stamps (`NOT_IN_STILL`, fixed after this run).
- Red on the old build: `shots 1360x840,390x664 full --only=magnet,h7` against M-GUIDED's 417155c (before the land round 209e077 fixed both) failed 6 of 14: H7.magnet's end frame does not survive a redraw at both sizes for O2 and N2 (`span.mo-pv-q` drawn 1->0, the head's "?" the film left), and H7's unpaired line and chip show 1351 to 1516 ms before C (the "1.1 s early" of the M-GUIDED gate r3).
- Red on the old build: the map block against M-MAP's 5a123ac (before fix round 1 af915c1; this checkout's scripts with the map path's first-visit press and lock-line press made optional, since that build had neither control) failed 4 of 30: H10's "You finished all 14 lessons." and "Open practice" show 1404 to 1534 ms before C, in Full and Lite at both sizes (the "1.7 s early" of the M-MAP gate r1). MF1 (the map rows after H9's map part) was not reproduced: the map part's repaint is not a director shot, so the guard does not follow it.
- After the lead's S1 ruling (8d011e8), one solo batch on this build: `land 1360x840,390x664` 96 passed, 1 failed (item 9 in Still at 390x664, the GD11 debt), the hand-off row passing at both sizes with the W4 wait; `land 844x340,320x568 full` 111 passed, 5 failed, all item 9 (GD11); `shots 1360x840,390x664 full` 151 passed, 6 failed: H3.apart after G4.4 and H5.morph (known, below) and H5.pick, whose G2 right line shows about 30 ms after the commit, 88 to 90 ms before S1 + 120 ms. H-BOND, H6.order and H8.length pass against S1 + 120 ms. The S1 rule's red test is a planted line at S1 + 50 ms in `tests/shot-guard.test.ts` (5 tests red before `earlyOf` existed).
- Known failures of `check-mo.mjs shots` (W6 must-fix, team mo; lead ruling 2026-12-05), at every size in Full: H3.apart after G4.4 (G4.4's line about 570 to 584 ms before H3's C; G4.4 is not an S1 step, DS §4.10 m6) and H5.morph (L9's worked line 834 to 849 ms before C; DS §4.8, the line inflates 120 ms after the impact). A builder's `shots` run that fails only these rows has not broken anything.
- `shots 844x340,320x568 full`: 136 passed, 17 failed: the same six early rows at both sizes (12), plus at 844x340 L3's H3.apart and H3.forms end frames without the board dock that the redraw draws back (2), and at 320x568 L12's worked Next before H6.leave not pressable (3 rows: the block, its row, the session's list). See HANDOFF.
- `shots 1360x840,390x664 still --only=map` after the `NOT_IN_STILL` fix: 14 passed, 0 failed.
- `land`'s hand-off row alone at 390x664 Full (scratch driver calling `handoff()`): 18 passed, 0 failed in 34 s.
- `land 1360x840,390x664` (full,still by row): 91 passed, 2 failed: item 9 in Still at 390x664 (the GD11 debt), and at 1360x840 Full the hand-off stopped at W4 in under 4 s with the screen named ("F2-6's rule and Next: ... the control is missing"; H2's antibonding count was judged with 2 and then 4). Two more hand-off runs at 1360x840 Full: one the same, one 18 passed. The W4 steps now wait for each count to be judged before the next counter's presses; that change has no browser run yet: the rerun of `land` and of the hand-off row waited behind a `check-mo.mjs right` run from another checkout that sat at 0.1% CPU holding slot 1 for 50+ min, and was stopped. `land` at 844x340 and 320x568 was not run for the same reason.
- `tests/browser-lib.test.ts` and `tests/browser-lock.test.ts` copied onto 2c82a2f failed 8 tests (3 on Session.aim, 5 on the run time limit), then passed here.
- The vitest sweeps: every planted fault in `tests/fixtures/planted-*.ts` must turn its sweep red, and the aria fixtures count only findings the plant adds over the same screens drawn without it. Known misses are pinned with `missed` (2 in mo-exercise, 1 in shapes-leak), and ARIA-1 is a real leak the aria sweep finds on the current code.
- Not covered: Lite (only the map block's Lite H9 and H10 ran), MF1.

## 2026-11-30: W5 M-3D-R, the 3D card's framing, marks and motion (builder session, team mo)

On `mo/orbital-3d-r` from lead/mo-hooks b0c5bb6, before the COLORS merge (phase colors still the old blue and orange). Builds served on 5231, every browser run through `scripts/lib/browser.mjs --locked` with `MB_LOCK_SLOTS=2`, the 3d runs solo.
- Unit: `tests/mo-shape3d.test.ts` (43 tests) holds `projectPx` equal to three.js through `aimCamera` within 0.01 px, the poster's nuclei on the camera's, every glyph 10 px or more with a 2 px halo at both poses and five stage sizes, the poster's glyph widths, `combineAt` (still by 1200 ms in the full version, one glyph per lobe in every frame), the dots off the marks' halos, the AO row's sum sign 8 px clear. `CI=true pnpm verify` exit 0.
- Red on the old build (b0c5bb6's export) with the new rows: `3d desktop full` 185 passed, 23 failed; `3d phone full` 192 passed, 27 failed: the tag line drifting 5 to 40 px through a combine, no first-frame or mark report, Space on the name skipping in 1220 ms, words 884 ms after a skip, the 844x340 card over the MO column and opening from its center, rows pushed under the top bar at 375x548 and 320x568. The D2 tap-frame row passed on the old build too: through the store the canvas is re-inserted hidden; r3's stale frame came from an unclocked capture.
- Green on an earlier export of this branch: `3d desktop full,still` 270 passed, 7 failed; `3d phone full,still` 269 passed, 24 failed. Every new row passed; the failures were the poster card's dots against a mark's halo in Still and lines not whole on the short phones and at 844x340, which the commit fixes (dots moved, the sheet grows while the diagram moves 63 px or less, the landscape card widens over the right AO column). Those fixes have unit tests but no browser run yet: the lead merges COLORS first, then the 3d modes run again on the merged tree.
- Measured at 390x664 Full (software renderer, run against run only): three.js frame gaps median 16.6 ms, p95 18.1 to 18.7 ms, a 230 to 370 ms first frame per level; JS heap 9.6 MB at mount, 17.1 MB after five levels; one WebGL context.
- Set 3 on the lit 3D card (a scratch export with the set 3 tokens, end frames at 1360x840 and 390x664 in Full and Still, 68 marks and 24 electrons sampled from the pixels): glyph on its halo 6.90:1; halo on the lit lobe median 2.21:1 (the old colors 1.18:1); the deep glyph on the lit lobe median 1.83:1, so the halo carries it; the butter electron on the lit lobe min 2.06:1, median 2.67:1 (old colors min 1.08:1), under 3:1, so the ink rim carries it. The lit plum runs near `#c25ab8` and the amber near `#c68a4f`, lighter than the swatches.
- On the merged tree (95b5504, set 3 colors) plus the post-merge fixes: `3d phone full,still` 293 passed, 0 failed (390x664, the D12 rows at 375x548 and 320x568, the poster card at 390x664 and 320x568). Diagram shift: 375x548 σ2s 42, π2p 42, σ*2p 0 px; 320x568 σ2s 38, π2p 38, σ*2p 0 px. Frame gaps at 390x664 median 16.5 to 16.9 ms, p95 18.4 to 18.7 ms; JS heap 9.5 MB at mount, 21.2 MB after five levels. `3d desktop full,still` 276 passed, 0 failed (1360x840, the 844x340 landscape rows and the poster card at 1360x840 and 844x340).
- Set 3 measured again on the merged build (68 marks, 24 electrons): glyph on halo 6.90 (+) and 8.46 (−); halo on the lit lobe min 1.86, median 2.28; electron fill on the lit lobe min 1.40, median 2.63, so the ink rim carries the dot on the lit amber (σ*2p).
- Not covered: Lite, a real phone.

## 2026-11-30: M-EXTRAS, the extra lessons X1 and X2 (builder session, team mo)

On `mo/extras` from lead/mo-hooks 581b1ef; `CI=true pnpm verify` exit 0 (2850 tests); the build served on 5244, every browser run through `scripts/lib/browser.mjs --locked` with `MB_LOCK_SLOTS=2`.
- `check-mo.mjs extras-x` (new, `scripts/check-mo-extras.mjs`): red on the base build 581b1ef (1360x840 Full: 1 passed, 5 failed, no X1 screen). On b96f8fd: 256 passed, 0 failed at 1360x840 and 390x664 in Full and Still; 129 passed, 1 failed at 844x340 and 320x568 in Full (the CN⁻ side choices under the fold at 320x568, fixed in 4cab5fa).
- `tests/mo-play.test.ts` M-EXTRAS: X1 and X2 from their map rows, with one wrong answer per kind, and each test-out, reach their gates with no dead end.
- Not covered: the shared modes for `actions.ts`, `flow.ts` and `mo.css` beyond the runs named in the M-EXTRAS return; Lite.

## 2026-11-30: P-CHECKS, the check plan in the scripts (builder session, team platform)

On `platform/check-tiers` from lead/mo-hooks d61919c; the build from `CI=true pnpm verify` served on 5240, every browser run through `scripts/lib/browser.mjs --locked` with `MB_LOCK_SLOTS=2`.
- `tests/check-plan.test.ts` failed first on the old scripts (22 of 49 red: three tiers by default, no row split, no table in this doc), then passed. Each mode's default sessions are read from its dry run (`MB_DRY=1`).
- `check-mo.mjs land 390x664` (full,still by default): `land rows 390x664 full: item2 item4 item5 item1 W5 H8 item7 M1 handoff`, `land rows 390x664 still: item3 item8 item9 item6`; 58 passed, 1 failed, the failure item 9 (a line cut under the sticky pieces after a -70 px finger scroll), the GD11 debt that fails in every run (CHECK-AUDIT-2026-11-30 §4.5). The Full session took about 10 min, about 7 of them in two presses on `.mo-footrow [data-act]` (item 1's L10 case and M1) that find no Next and give up only after `aim()`'s 40 tries; both presses were there before this change, with the same `.catch`.
- `check-mo.mjs desktop` with no arguments: 1360x840 in Full and Still only, 33 passed, 0 failed. `terms 390x664` (its phone rows now follow the size) and `extras 844x340` (the head-fit rows at a named size) did not get a browser slot in 30 min while other sessions' runners held slot 1, so they are not run; `land 1360x840` was stopped in its lock wait for the same reason.
- Not covered: Lite at any size (it runs only by name now), the release matrix, and a `land.mjs --after` on a squash with a moved tip outside the made-up repos of the test.

## 2026-11-30: the MO playthrough at the model level (P-PLAY builder session, team mo)

On `mo/playthrough` from lead/mo-hooks 4aacd9c. Tests only, in plain Node: `tests/mo-play.ts`, `mo-play.test.ts`, `mo-play-dead-ends.test.ts` (CHECK-AUDIT-2026-11-30 §5 items 1, 4 and 5).
- `pnpm exec vitest run mo-play --maxWorkers=1`: 35 passed in 7.5 s on one worker at load 5. The runs: L0 to L14 from the map with every answer right; the same with one wrong or refused move the first time each step kind opens in each lesson (every row of `RECOVERY` ran in every lesson its kind opens in); the test-out of L1 to L13; the placement check at each of the 4 draw positions, and with a miss in P1.
- Each of the eight named dead ends in `mo-play-dead-ends` failed on 4aacd9c with its fix taken back out (L10 unclosable 7660a0c, L14 never closing 87ec6d8, L2's test-out 9ada3ae, P4 af915c1, L9's round 6845d04, G3c with no allowed move 6845d04, G3c after a wrong move 00cf0c5, L3 after F2-5 6fae946) and passes on the branch. Commands, the reverts and each output are in P-PLAY's scratch folder (`red-summary.log`, `red-<case>.log`, `revert.py`, `red.sh`).
- Found at 4aacd9c and listed as open in `mo-play.test.ts`, each asserted to still happen: PLAY-1 (G5.1's glow stays on Check after a wrong Check with a mark on a paired electron), PLAY-2 (L10's test-out never closes: its independent pool has no O2), PLAY-3 (L4 and L5: Next at an entry's end returns the same finished entry while every pool entry waits in the spiral queue, and a pool entry counts toward the streak again on each press).
- Not covered: anything only the DOM shows (timing, arrival guards, the done screen's disabled buttons during H9, stage gestures on the foundations screens, scroll and fit). The glue of foundations/part.ts, ui/panel.ts and map/part.ts is mirrored in `mo-play.ts`, so a glue change there needs the same change there.

## 2026-11-30: P-SLOTS, two browser runs at once (builder session, team platform)

On `platform/lock-slots` at 737e0eb (from `lead/mo-hooks` 4aacd9c), the build from `CI=true pnpm verify` served twice, on 5237 and 5238.
- `CI=true pnpm verify`: exit 0, 2568 tests. `tests/browser-lock.test.ts` has 41 tests and passed twice, alone and inside verify. The 38 tests from before the review fixes passed 4 runs in a row. The new ones failed first for the right reasons: missing exports, then a solo wait stopped by SIGTERM that left `browser.lock-2` to `-4` behind, `soloReason` reading `map;` as a mode, and the top slot read as free between its mkdir and its owner file.
- Real run with `MB_LOCK_SLOTS=2`, through `scripts/lib/browser.mjs --locked`: `check-mo.mjs desktop` against 5237 held `browser.lock` from 11:06:22.5 to 11:06:34.6Z (45 passed, 0 failed). `check-mo.mjs terms desktop` against 5238 held `browser.lock-2` from 11:06:25.4 to 11:06:54.7Z (58 passed, 0 failed). The two overlapped for 9.2 s, and both runners gave their slot back and waited the 40 s gap.
- Before that run, another session's older runner held `browser.lock` for a demo pass. Both 2-slot runners printed that slot 1's holder does not say it shares, and neither took slot 2 beside it.
- Not covered: a solo check-mo mode run for real beside a shared one (the runner tests cover solo with stand-in commands), and how much two Chromiums slow each other on this machine.

## 2026-11-30: M-PRACTICE, the Practice tab (builder session, team mo)

On `mo/practice` from lead/mo-hooks 4aacd9c. Browser runs through `--locked` (lock slot `browser.lock-2` by `MB_LOCK_PATH`, this checkout's `browser.mjs` predates P-SLOTS), build served on 5230, other sessions' runs sharing the machine.
- `CI=true pnpm verify`: exit 0 (see the return for the last run's test count). Unit sweeps: `mo-items`, `mo-exercise` (the give-away sweep over every sheet and part, cards and why-lines, every lesson state), `mo-deck` (the quiz ends from every lesson state; QT8's 1 in 6), `mo-words`, `mo-termcards` with the practice screens.
- `check-mo.mjs practice` at 1360 x 840 and 390 x 664 in Full and Still, and at 844 x 340 and 320 x 568 in Full: an O2 sheet with a wrong answer per part, a reload, the quiz to a known row, the keyboard path, the give-away scan, the panel's overflow, cards, why-lines and part 6's Check in view, the series glow. New rows each ran red on the build before their fix (logged in the return), except "no fill demo left on the board", which this path does not reproduce; evidence r2 shows the demo gone.
- `desktop` 45/0 and `phone` 301/0 with practice in the parts row. `guided`, `extras`, `predict`, `still`, `found`, `found-motion`, `found-items`, `map` at 390 x 664 Full passed; `motion` (idle loop and H-BOND rows), `land` (item 9) and `3d phone` (poster-card line rows) fail the same rows on the base build 4aacd9c, so they are not this package's.
- Evidence: `evidence/m-practice/r1` (the design gate) and `r2` (after the fixes), 1360 x 840 and 390 x 664.
- Not covered: Lite, the other phone heights, timing rows (shared load), a real phone.

## 2026-11-30: COLORS, the He, Li and Ne balls and the plum and amber phase colors (builder session, team design)

On `design/colors-set3` from lead/mo-hooks 4aacd9c (D-0048). Build served on 5236; every browser run through `scripts/lib/browser.mjs --locked`.
- `CI=true pnpm verify`: exit 0, 2565 tests. `tests/theme-colors.test.ts` failed on the old values first (6 of 12 cases: the values, the ball gaps, butter on the old − lobe at 1.21:1, + soft equal to `blueSoft`); the COLORS section of `tests/mo-color.test.ts` failed first on the missing marks (wave shading, the `in-phase` picture, L6's map picture) and, later, on F1-3's thumbnail before it lost its shading.
- `check-mo.mjs` at 1360 x 840 and 390 x 664, Full and Still: `found` 509/0 (on the last build, ac3efcb, and on the first, 619371b), `found-items` 197/0 (37fbace), `map` 262/0, `terms desktop` 58/0, `terms phone` (390 x 844, 375 x 548, 390 x 664) 168/0, `guided` 390 x 664 Full 72/0.
- `check-mo.mjs 3d`: desktop 301 passed, 3 failed; phone 216 passed, 14 failed. The same build of lead/mo-hooks 4aacd9c, run the same way, fails the same 3 desktop rows (the poster card's tags against a mark in Still) and 13 of the 14 phone rows (the card's line not whole on a 390 x 664 phone). The 14th is the same row on another level, sigma2s-star in Full, which 4aacd9c fails in Still. None of these rows reads a color.
- Lewis suites and check-ghost not run: Lewis draws no He, Li or Ne ball and reads no phase color (D-0048, Consequences), per the lead's ruling of 2026-11-30.
- Evidence: `evidence/colors/` (gitignored): `shots/` (He2, Li2 and Ne2 boards, poster cards, the live 3D card, map tray pictures, protanopia and deuteranopia on the He2 board and the O2 π*2p poster) and `round2/` (every foundations screen, the Waves tab dragged a sixth and two fifths of a wavelength, every key-term card of the mo-terms plan; simulations on F1-1, F1-2 and the Waves tab) and `round3/` (the same wave screens on ac3efcb, and the key-term pictures and L6's map picture drawn from the code with both simulations, since the F1 stage covers the key-term card on F1 screens).
- Not covered: tritanopia, a real phone, the Lite tier, the other phone heights, timing rows (the lead runs them at landing).

## 2026-11-29: M-MAP must-fix round MF1 to MF7 (builder session, team mo)

On `mo/map`, the lead's must-fix list from design r2 and code review r2. Browser runs through `--locked`, build in the session scratch folder on 5234.
- `CI=true pnpm verify`: exit 0, 2334 tests. MF5, MF6 and MF7 tests in `mo-flow` failed before their fixes (stop line wording and step names, the held aria stubs, the run going on after a finished block).
- `check-mo.mjs map` at 1360 x 840, 390 x 664 and 375 x 548 in Full and Still: 388 passed, 0 failed; `desktop` 45/0. On the build before these fixes, the MF2 (pills past the card), MF3 (no tray floor at H10's end) and MF4 (375 x 548 end frame without the check and bar) rows failed. The MF1 rows (no Start on a Finished row, the lifted row's pill reads Up next, sampled every ~40 ms with the effects layer's leaving copies) passed on the old build too: the review's 620 ms frame did not reproduce in this sampling, so MF1's fix (rows swapped in place at C, no painter pass) rests on the code reading.
- Not covered: Lite and the other phone heights (the lead runs the full matrix at landing).

## 2026-11-29: M-MAP fix round 1 (builder session, team mo)

On `mo/map`, fixes for the code, design r1 and learning reviews of 2026-11-28 under the lead's rulings. Build in the session's scratch folder, served on 5234; every browser run through `scripts/lib/browser.mjs --locked`.
- `CI=true pnpm verify`: exit 0, 2332 tests. New `mo-flow` and `mo-termcards` tests failed before their fixes (probe lessons, block routing, repeated entries, abandon, chips to 14, test-out drop, reopened, first visit, end lines, L10 title, row names, probe lines, the running probe's term cards). The picture leak tests catch all 11 of the code review's planted leaks, each planted and reverted one at a time.
- `check-mo.mjs map` at all 8 sizes in Full, Lite and Still: 1506 passed, 0 failed (before the last CSS change, which only touched the done screen's phone table; that change was rechecked with `map` at 1360 x 840 and 390 x 664 in Full and Still: 238/0). New rows: the main button shut until skip + 450 ms, the save through onSolved, H10's line and button waiting for their beats, the practice link's glow on a finished module, no paper on a reopened lesson, Tab and Enter on the done button, the nudge and its test-out, the Practice again reason and row name, leaving the check, and a second mount inside the app.
- `check-mo.mjs desktop` 45/0, `phone` 301/0.
- Evidence (`evidence.mjs m-map --plan mo-map`): 1360 x 840, and 390 x 664, 375 x 548 and 320 x 568, motion on and reduced; 100 screens, 48 strips, 0 failures; 0 loops, layouts and paints at rest on the map, the done screen and the lineup.
- Not covered: everything that needs M-GUIDED merged (the seam list in HANDOFF), the board-swap FLIP, and a real device.

## 2026-11-28: M-MAP, the lesson map, H9 and H10 (builder session, team mo)

On `mo/map` from fefc7be (no M-GUIDED or M-FOUND yet: gates are closed through `__mo.store`, setup only; presses are real). Build exported to the session's scratch folder and served on port 5234; every browser run through `scripts/lib/browser.mjs --locked`.
- `CI=true pnpm verify`: exit 0, 2314 tests. New tests in `mo-flow` (map rows and statuses, Up next, needs, gate events, gate picks equal to `shotVersion` for every lesson, place and tier, H9.chips beats, done table, end line, lineup and layout, probes P1 to P4 and their verdict, each map picture against its lesson's first answer) and `shell-cards` (moNext reads MO_LESSONS; the button matches the line); each failed before its code.
- `check-mo.mjs map` at 1360 x 840 and all seven phone sizes in Full, Lite and Still: 1210 passed, 0 failed. It covers the first visit (one target, glow, desktop hand, 150 px strip, target on screen), statuses and links, the lock line (moves nothing; its button opens the lesson), H9 (version and cuts, T-SHOT beats within 10%, 74 / 37 / 0 paper, done table, end line, end frame, main button on screen and live), the map after H9 (Lesson 5's Start on screen with the glow, practice open), a skip, Practice again and H9.again (14 / 7 / 0), a test-out and H9.chips, the placement run's first P1 tests, and L14's H9.lead then H10 (320 ms apart, T-SHOT, 40 / 20 / 0 paper, ten pairs inside the floor with rings only on B2 and O2, labels fit, Open practice live).
- `check-mo.mjs desktop` 45/0 and `phone` 301/0 (six parts mounted; the map's glow stands down for the `?cue=probe` target).
- Evidence (`evidence.mjs m-map --plan mo-map`, 1360 x 840 and 390 x 664, motion on and reduced, Lite screens in the motion-on pass): 46 screens, 24 strips, 0 failures; at idle on the map: 0 loops, 0 layouts, 0 paints in every tier.
- Lineup d measured: 44 at 1360 (rows), 30 at 390, 28 at 375 x 667, 17 at 320 x 568, 15 at 375 x 548, 13 at 844 x 340 (columns). On this branch the lesson board has no species, so the floor is not the G4 to G7 board of `board-and-sim.md` §13.1; re-measure after M-GUIDED merges.
- Not covered: a whole lesson run by M-GUIDED ending in its gate (it is not merged), the probe runner past P1's second test, the phase dots and streak marks inside a running lesson (M-GUIDED's head), frame timing on a real phone.

## 2026-11-28: the kit cue runs no frame loop at rest with motion on (design session, cue-idle, M-0032)

On `design/cue-idle` from 8047b91. Builds exported to the session's scratch folder and served on ports 5340 (8047b91) and 5341 (branch); every browser run through `scripts/lib/browser.mjs --locked`.
- `tests/kit-cue.test.ts` (fake clock): 12 tests pass. Five new motion-on tests fail on 8047b91's `cue.ts`: a static glow asks for no frame after the first draw; a moving target is followed per frame and the loop stops on the first frame with no move; `busy()`, a finite animation and a carry keep it going; an acted-out drag keeps it going; an `again` wait draws with no loop.
- `check-mo.mjs motion` on the branch (1360 x 840 and 390 x 664, Full, Lite, Still): 203 passed, 0 failed; "no rAF loop at idle" passes in every tier.
- The same G4.2 idle with a glow on (scratch probe: `?cue=probe`, the back button marked, the cue woken through `__mo.store`), 2 s census: 8047b91 runs the cue's loop at about 60 frames/s in Full and Lite at both sizes (8 failures); the branch runs 0 loops in every tier and size. When the marked button slides 120 px by a CSS transition, the glow stays on it (0 px off in every sample in Full and Lite), and no loop runs after the slide ends.
- `snap-dom.mjs` take on 8047b91 and on the branch, diff with no allowances: 28 screens each, 0 differences.
- `check-ghost.mjs take` on the branch: 209 copies, 0 failures, 0 problems.
- `check-browser.mjs` on the branch: desktop 1568/0, extras 419/0, terms 89/0, shell 162/0; phone 1529/1 (SF6: W-029, the known phone baseline), extras 319/0, terms 81/0, shell 160/0.
- Lewis census (scratch script, /lewis 3 s after load, glow on): under reduced motion only the scene's `frame` loop runs, on both builds. With motion on, 8047b91 runs the cue's loop beside it (6 frames/s at 1360 x 840 and 15 at 390 x 844 on the software renderer); the branch runs 1 cue frame in 6 s (a frame that followed a draw), with no finite animation running.
- Not covered: frame rate on a real device, and the Lewis glow beside a turning 3D model at full speed. The Lewis suites check the glow's position at each step, not frame by frame.

## 2026-11-28: M-TERMS polish after design r3 and learning R3-B1 (builder session, team mo)

On `mo/terms` at 8ee8e14, under `browser.lock`, port 5228: `CI=true pnpm verify` exits 0 (2202 tests); `check-mo.mjs terms desktop` and `terms phone` both pass (counts in the HANDOFF reply); evidence 345 screens at five sizes in Full, Lite and Still, 0 failures. The R3-B1 test failed on the code before the fix for the bond order N2/C2, paramagnetic, diamagnetic, same-count and stability pictures on the sort.

## 2026-11-28: M-TERMS fix round 2 (builder session, team mo)

On `mo/terms` at 7b8db51 (after the lead's merge 8391822), under `browser.lock`, against `expo export` on port 5228: `CI=true pnpm verify` exits 0 (2195 tests); `check-mo.mjs terms desktop` 58 passed, 0 failed (adds a store write in the press's task); `terms phone` 168 passed, 0 failed. Evidence: 345 screens at 1360 x 840, 390 x 664, 390 x 844, 375 x 548 and 320 x 568, Full, Lite and Still, 0 failures. Not checked: the refused-arrow film's beats (the evidence strip clock is still off, platform), the real panel (M-GUIDED).

## 2026-11-28: W4b M-3D land review fix (builder session, team mo)

On `mo/orbital-3d` after e1cbf40. A new phone row (a tap on the title row adds no spring-back; the next open slides 320 ms on ease) failed 3 times on e1cbf40's build (`is-settling` left on the sheet) and passes after the fix; the answer's line is now also checked whole in Still and Lite, and in Still the sheet's top returns to where it started. `CI=true pnpm verify` exits 0 (2158 tests); `check-mo.mjs 3d phone` 230 passed, 0 failed; `3d desktop` 304 passed, 0 failed.

## 2026-11-28: W4b M-3D land patch (builder session, team mo)

On `mo/orbital-3d` after 5a017d7, a fresh `expo export` on port 5231, under `browser.lock`.
- `CI=true pnpm verify` exits 0: 2158 tests, check-repo ok. New in `tests/mo-shape3d.test.ts`: `SHOW_3D` is false; the AO row within 44 px and min(45% of the stage, 150 px); every AO mark with its halo inside its lobe and off the nucleus, or just outside a lobe too small for 10 px. All three failed first (no export, no cap, an s mark over its nucleus).
- The new `check-mo.mjs 3d` rows run first against the round-2 build on the phone: 30 failures for the right reasons (the canvas, a context and Play again with the switch off, the answer's line clipped after a prediction, the sheet's 320 ms ease spring-back, AO rows over the cap).
- After the fix: `3d desktop` 297 passed, 0 failed (the 3D rows with `?mo3d=on`, then the poster card with the switch off at 1360 x 840 and 844 x 340 in Full, Lite and Still); `3d phone` 216 passed, 0 failed, twice in a row (3D rows, then the poster card at 390 x 664 in all three tiers). New rows: the answer's line whole after a prediction (3D Full, and the poster card in every tier); the More cue only over an overflowing line, on every card; the AO row's caps on every card; a 40 px drag and release on the sheet's grab bar runs 260 ms on spring (Still: back in one frame); with the switch off no WebGL context, no 3D loop and no Play again.
- One row changed its clock: Play again's "A at the press" now times from the page's own click event; on the phone the touch reached the page 161 ms after the check sent it, once.
- Not checked: the real board (M-DIAG not merged), a real phone, Safari.

## 2026-11-28: W4b M-3D fix round 2 (builder session, team mo)

On `mo/orbital-3d` after 3f159b1, a fresh `expo export` on port 5231, under `browser.lock`.
- `CI=true pnpm verify` exits 0: 2155 tests, check-repo ok. `tests/mo-shape3d.test.ts` (30): lobe counts per level beside the hand-typed signs; no dot loop over a nucleus (failed on σ1s and σ*2s before the fix); every mark at least the 10 px floor, outside the tip when the lobe is too small; node planes sized from the MO; every lobe inside the projected poster with the 26 px tag band free under it, at 300 x 200, 390 x 180 and 220 x 160; the AO row 44 px with its ink +.
- `check-mo.mjs 3d desktop` 129 passed, 0 failed; `3d phone` 121 passed, 0 failed. New rows: Play again starts A within 120 ms of the press and runs 1550 to 1800 ms; a press on the canvas finishes a running combine; after a prediction's answer the title still reads "2s + 2s" at 500 ms and the kind arrives 1300 ms or more after A; Lite's Play again plays 1200 to 1450 ms; tags whole inside the stage in Full, Lite, Still and with no WebGL; the top bar stays pressable under the phone dim layer; a drag held through Escape, its release and a wheel on the closing card draw nothing; WebGL asked for exactly once with no WebGL (it was 2: three.js asks again to word its error); a press on a previewed name pins it with its combine not replayed; at 844 x 340 the card lies on its side 12 px inside the window with its line whole or under a More cue.
- The phone sheet's "whole line" row failed twice on the way (27 and 8 px hidden: the More cue inside the scrolling line, then a title row that settles taller after the first measure); both fixed in part.ts, the row unchanged.
- Not checked: the real board (M-DIAG not merged), a real phone, Safari.

## 2026-11-27: the term card's close, Still, no-word placement and 44 px phone buttons (design session, termcard-polish)

On `design/termcard-polish` from 863032e. Builds exported to the session's scratch folder and served on ports 5330 (863032e) and 5331 (branch); every browser run through `scripts/lib/browser.mjs --locked`.
- `tests/kit-termcard.test.ts`: 13 tests pass. On 863032e's `termcard.ts` and `kit.css` 9 of the 13 fail (the 4 that pass on both: Still closes at once, a reopen during a close, a word on the page gets the tip, and the tip mark clears).
- `snap-dom.mjs take` on 863032e and on the branch, `diff` with no allowances: 28 screens each, 124 differences, all intended. 56 are the dimmed layer's new fade-in (`animation-name (motion on)` none to `mb-dim` on `.mb-termscrim`, and `@keyframes mb-dim added`, on every screen at both sizes). 68 are the 44 px phone buttons on the two 390 x 844 screens with a card open (methane-bond-term-middle, water-polar-term): the close button 36 to 44 px with -4 px margins and 4 px padding, its disc at the same place; the related-term buttons 36 to 44 px; the sheet 8 px taller, so everything in it sits 8 px higher. 0 differences at 1360 x 840 outside the dimmed layer. The close, Still and no-word changes give 0 differences under reduced motion.
- `check-ghost.mjs take` on the branch: 209 copies, 0 failures, 0 problems.
- `check-browser.mjs` on the branch: desktop 1568/0, extras 419/0, terms 89/0, shell 162/0; phone 1528/2 (PCl5, SF6: W-029, the known phone baseline), extras 319/0, terms 81/0, shell 160/0. An earlier run of the same suites, on a build that set `hidden` only after the close, failed desktop terms "card: Escape closes it" (the check reads `hidden` 150 ms after Escape), which is why `hidden` is now set at once; that run's desktop guided also failed once on BF3 (W-029 kind) and passed 1568/0 in the final run.
- Close frames (scratch script, real presses, Lewis water at step 6 and a minimal `.mo kit` page built from `src/kit/termcard.ts` and `kit.css`): at full speed, frame by frame from the press, beside the panel the card's scale runs 1 to 1.04 x 0.80 to 0.73 x 0.46 and it stops being drawn about 200 ms in; on a phone the sheet's translate runs 0 to 75 % and the dimmed layer's opacity 1 to 0.25 in 180 ms, then neither is drawn. During the close the card is `hidden`, `inert` and takes no pointer. Paused screenshots at 0, 40, 80, 120, 160, 200 ms (desktop) and 0, 45, 90, 135, 180 ms (phone) for Lewis and MO. With `?fx=still` the card and the dimmed layer run 0 animations opening or closing. With no word on the page the MO card has `data-tip="none"`, no `::after`, transform-origin at its center and sits centered (top 184 for a 473 px card in 840). On a phone every card button is 44 px tall at both pages; on desktop they stay 36.
- Not covered: MO's own term cards (none on 863032e, M-TERMS) and a real device.

## 2026-11-27: the kit cue in Still, the kit icons under .mo kit, MO picture anchors (design session, cue-still)

On `design/cue-still` from 9f42a27, the browser runs through `scripts/lib/browser.mjs --locked`, each build served from the session's scratch folder. Load average 13 to 14 (printed by `check-mo.mjs`).
- `tests/kit-cue.test.ts`: 8 tests pass. On 9f42a27's `cue.ts` 7 of the 8 fail (the motion-on loop test passes on both).
- `check-mo.mjs` with the new glowing Still pass: on a build with 9f42a27's `cue.ts`, desktop 44 passed, 1 failed (`loop census 0 with the glow on (untagged:F)`). On the branch build: desktop 45 passed, 0 failed; phone 301 passed, 0 failed; every size reports "glow on, 0 loops, 0 one-off frames".
- Lewis under reduced motion, methane from the count step to the end at 1360 x 840, rAF census over 1 s at each of 8 screens (scratch script): on 9f42a27 two loops run at every screen, the scene's `frame` and the cue's; on the branch only `frame`. The number of glows on is the same at every screen.
- `snap-dom.mjs take` on 9f42a27 and on the branch (with all three fixes), `diff` with no allowances: 28 screens each, 0 differences.
- `check-ghost.mjs take` on the branch: 209 copies, 0 failures, 0 problems.
- `check-browser.mjs desktop` on the branch: 1568 passed, 0 failed.
- M-TERMS screenshots: the M-TERMS worktree's own build of 8113ac3, copied twice to scratch, one copy with this branch's two `kit.css` rules patched into its kit CSS; `scripts/evidence.mjs mo-terms` from that worktree at 1360 x 840 and 390 x 664. Before: the term card's close button is an empty circle and the orbital names picture draws σ over its subscript. After: the cross shows, the six names read σ2s, σ*2s, σ2p, π2p, π*2p, σ*2p, and the bond energy bars' labels start at their left edge.
- `CI=true pnpm verify` exits 0 (see the commit).
- Not checked: Lewis phone suite, real phones, Safari; the feedback line and coach card icons in MO (no MO screen shows them yet).

## 2026-11-27: M-TERMS fix round 1, and the period 3 atom lines against OpenStax 2e 6.4 (builder session, team mo)

Period 3 source, read by the M-TERMS builder on 2026-11-27 and again by the W4b reviewer the same day, at
https://openstax.org/books/chemistry-2e/pages/6-4-electronic-structure-of-atoms-electron-configurations (OpenStax
Chemistry 2e, section 6.4), quoted:
- Na: "our abbreviated or condensed configuration is [Ne]3s1"; "giving a 1s22s22p63s1 configuration" (the 3s orbital).
- Mg: "with its 12 electrons in a [Ne]3s2 configuration".
- Al: "with 13 electrons and the electron configuration [Ne]3s23p1".
- P: Example 6.10, "The 15 electrons of the phosphorus atom will fill up to the 3p orbital, which will contain three electrons".
- Si, Cl, Ar: derived, not printed in the text: the section says the period 3 elements "are analogous in the electron
  configurations of their outer shells" to carbon, nitrogen, oxygen, fluorine and neon (Si 3s2 3p2, Cl 3s2 3p5, Ar 3s2
  3p6). Figure 6.29 lists them; nobody has checked the figure [TBD: chem team reads Figure 6.29].
- Hund's rule: the section states "the lowest-energy configuration for an atom with electrons within a set of
  degenerate orbitals" is the one with the most unpaired electrons; it does not give electron repulsion as the reason,
  so the card's draft reason stays out and the review's line ships.
- `mo-termcards` holds the seven outer shells as a hand key typed from these lines and checks every period 3 picture
  and configuration sentence against it.
- Fix round 1 on 86e106b: `CI=true pnpm verify` exits 0 (2180 tests). `check-mo.mjs terms desktop` 56 passed, 0 failed (adds a press outside the card and the dialog's name); `terms phone` 162 passed, 0 failed (390 x 844, 375 x 548, 390 x 664). Evidence: 345 screens at 1360 x 840, 390 x 664, 390 x 844, 375 x 548 and 320 x 568 in Full, Lite and Still, with held-word frames on L8's B2 prediction, PR-O2-PLUS and G5.2, 0 failures.

## 2026-11-27: M-TERMS, the MO key-term cards (builder session, team mo, W4b)

On `mo/terms` from `lead/mo-hooks` 9f42a27, under `browser.lock`, against `expo export` served on port 5228.
- `pnpm exec vitest run mo-termcards`: 41 tests. The sweep puts every body row of `words.ts` on every screen it stands on (each lesson x pool entry x shown sub-step, open and answered; the foundations screens and items; the six predictions; free build on every core molecule and ion), fills its slots from the screen's molecule, and runs it through `moFinder` with the screen's `plainTerms`. Every card that can open on every screen is read against what the screen asks, by parsing the card's own words (molecules, atoms, bond orders, unpaired counts, configurations), with the values from `tests/mo-pool.ts`. Planted faults: dropping MT4, the G5.2 hold or MT12 each fails the file; dropping MT1 alone does not (MT2 catches the same species, which always has the screen's count).
- `CI=true pnpm verify` exits 0: 2166 tests in 39 files, check-repo ok, web export done.
- `check-mo.mjs terms desktop` 52 passed, 0 failed (1360 x 840, Full and Still); `terms phone` 156 passed, 0 failed (390 x 844, 375 x 548, 390 x 664, Full and Still): open by a press on the word, placement beside the panel or as a bottom sheet over a dimmed layer with no backdrop-filter, a related term, Escape (focus back on the word), the close button, a second press (desktop) or the dimmed screen (phone), four held words (G5.2, G7.2, L8's B2 prediction, PR-O2-PLUS) opening nothing until answered, the tallest card's close button reachable, σ and π drawn with `.mo-orb`.
- Not checked: the cards on real panel sentences (the panel is M-GUIDED's; the check writes a real words.ts sentence into the stub panel), a real phone, Safari, Lite in `check-mo terms` (evidence covers Lite screenshots).

## 2026-11-27: W4b M-3D fix round 1 (builder session, team mo)

On `mo/orbital-3d` after 61169d0, a fresh `expo export` on port 5231, under `browser.lock`.
- `CI=true pnpm verify` exits 0: 2152 tests, check-repo ok, web export done. `tests/mo-shape3d.test.ts` grew to 27: per-level signs typed by hand from S18 and S19 (a planted flip of one π*2p lobe fails it), dot loops and nuclei never on a mark, the start poster with no MO lobe and no node, view boxes that hold every lobe, the AO row, masks as the contract says. The new tests failed before the fix (missing exports, the 0.168 nucleus gap, the kind word hidden by a count mask).
- The new `check-mo.mjs 3d` rows run first against the round-0 build: desktop 79 passed, 25 failed (start poster, AO row, predict leaks of `data-level` and `shape().open`, the finished poster under predict, Play again without WebGL, WebGL asked 4 times, the masked kind word, the lost-context poster, the hover preview while an electron is picked).
- After the fix: `3d desktop` 104 passed, 0 failed; `3d phone` 105 passed, 0 failed. Added rows: the frame after the tap shows the start poster (sampled by rAF, not in the same task); the AO row and two tags at every level; the whole line shown, the safe-area padding and the dim layer on the phone sheet; a tap on the dim layer closes; no frame after a drag on a closing card; predict in Full, Still and with no WebGL; `loseContext()` shows the finished poster and drops Play again, and the next open builds a second context; on Playwright's clock the context goes 61 s after closing (not at 59 s) and after 31 s hidden, and comes back when shown; the hover preview (on a stand-in name label) never opens while an electron is picked.
- The census window for "the loop stops on close" now starts at the store's close, not at the press: on the phone a touch reached the page more than 120 ms after the press was sent.
- Not checked: the real board (M-DIAG not merged), a real phone, Safari.

## 2026-11-27: W4b M-3D, the 3D orbital-shape card (builder session, team mo)

On `mo/orbital-3d` from `lead/mo-hooks` 9f42a27, a fresh `expo export` served on port 5231, under `browser.lock`.
- `CI=true pnpm verify` exits 0: 2139 tests in 39 files, check-repo ok, web export done. `tests/mo-shape3d.test.ts` (14) failed on a missing module before `orbital3d/card.ts` and `shapes.ts` existed. The export has `orbital3d/scene.ts` as its own 8.5 KB chunk; `three` stays in the common chunk because the Lewis module imports it statically.
- `check-mo.mjs 3d desktop` (1360 x 840) and `3d phone` (390 x 664): 69 passed, 0 failed each. Full: no context at mount; five levels opened in a row, each on its poster before its first WebGL frame, each combine finished, each closed by a real press (close button, Escape on desktop, a tap on the board above the phone sheet); frames stop and no `three` rAF loop runs after each close; one context after five levels (`shape()` and the getContext census both 1); a real drag on the canvas draws frames; masked kind and count words absent; predict mode shows "2s + 2s", Play off, no frames while held, then plays the full version and the kind label arrives; the context is lost or disposed after leaving the route. Still (reduced motion): end frame at once, `getAnimations()` empty and no loop with the card open, "2p + 2p" above the model, closes in one frame. Lite: the loop stops after the short combine. getContext stubbed to null: the poster stays, `combineDone` true, 0 contexts.
- Looked at: screenshots and frame strips in Full, Lite and Still at both sizes (scratch evidence folder named in the M-3D return).
- Not checked: opening from M-DIAG's name label (not merged; the card opens through the `setView` effect on `__mo.store`), the desktop hover preview, the phone diagram shift and the 8 px rule on a real board, a real phone, Safari, context loss on a backgrounded iOS tab.

## 2026-11-27: W4a fix round 1 (builder session, team mo)

On `mo/hooks` at a1144bd, under `browser.lock`, load average 4.8 to 8 (printed by `check-mo.mjs`).
- `CI=true pnpm verify` exits 0: 2119 tests in 38 files, check-repo ok, web export done. mo-flow matches all 128 fixture places in three tiers. Ten new flow tests failed on the pre-fix flow.ts and pass after. In mo-plug, a planted director without its job stop fails the leave test.
- Haptics on a fake clock: H4 and H7.magnet fire none, H9 fires one `done` at C, L14's chain fires exactly one `done` at 1860 ms (H10's C), H-BOND fires one `bond` at C0, and H6.order fires `bond` on O2+ and nothing on N2+.
- Browser against a fresh export on port 5225: `check-mo.mjs desktop` 41 passed, 0 failed; `phone` 273 passed, 0 failed (every DS §6.2 size, Full, Lite and Still, now also the three hosts, the five parts in order and the report shapes); `check-ghost.mjs take` 209 copies, 0 failures.
- Not checked: any part's real content (stubs until W4b), a real phone, Safari.

## 2026-11-27: W4a MO hooks, the shot places, the scans and /mo at every size and tier (builder session, team mo)

Run in the worktree `chem-review-mo-w4a` on `mo/hooks` (from `lead/mo-hooks` 134a7d6) at b65d480 plus the docs commit, under `browser.lock`. Load average 7.6 to 21 during the browser runs (printed by `check-mo.mjs`).

- `CI=true pnpm verify` exits 0: 2084 tests in 36 files, check-repo ok, web export done. MO files: `mo-flow` 399, `mo-motion` 15, `mo-color` 5, `mo-words` 16, `mo-diagram` 142.
- `mo-flow`: `shotVersion` equals all 128 entries of `tests/mo-shot-places.json` in Full, Lite and Still (384 cases), with `flow.ts` written from ladder.md's rows before the fixture was read. A planted change (L12's student H6.leave from none to short) failed 9 cases. Every version `shotVersion` returns over every lesson, phase, context, shot part and tier has a beat table.
- `mo-motion` and `mo-color`: each scanner is tested on planted strings (a raw `duration: 300`, an `'opacity 300ms'` template, `setTimeout(go, 250)`, a `height` keyframe, a hex color, butter on an unpaired selector) and finds nothing in `src/modules/mo/`.
- Browser, real input, against `expo export` served on port 5225: `check-mo.mjs desktop` 32 passed, 0 failed (1360 x 840 in Full, Lite, Still, and /mo with its saved reads refused); `check-mo.mjs phone` 210 passed, 0 failed (390 x 664, 390 x 763, 390 x 844, 375 x 667, 375 x 548, 320 x 568, 844 x 340, each in Full, Lite and Still). At every size: the root is `mo kit fx-<tier>`, `__mo.fx()` is the pinned tier and not provisional, `--paper`, `--butter`, `--t-fade` and `--mo-feel-gap` are on the root, no sideways scroll, no console error, the safe-area probe reads 0 on all four sides. Still: `getAnimations()` empty and the rAF loop census 0, 1 s after load. Full: a real press or tap on the back button goes home and removes `__mo`.
- `check-ghost.mjs take` on the same build (Lewis untouched): 209 copies at 1360 x 840, 390 x 664 and 320 x 568, 0 failures, 0 problems.
- Looked at: screenshots of /mo at 1360 x 840 and 390 x 664 (the top bar, the empty board and the lesson list).
- Not checked: any lesson screen (none exists until W4b), a real phone (W-003), Safari's engine (W-012), the provisional tier decision (every run pinned its tier).

## 2026-11-27: W3 kit polish, σ and π drawn in sentences (design session, W3 director D1, m1, m2)

Run in the worktree `chem-review-kit-polish` on `design/kit-polish`, from `lead/mo-hooks` 134a7d6.

- Nunito's measures for `NUNITO` in `src/kit/greek.ts`: fontTools over `node_modules/@expo-google-fonts/nunito/{600SemiBold,700Bold,800ExtraBold}/*.ttf`, the same way `greek.ts` measured Fredoka. 'n' cut at y 250: stems 101, 125 and 151 units; 'n' bounds y −6 to 497, −8 to 499 and −9 to 501; 'o' −9 to 497, −10 to 499 and −11 to 501. `greekGlyph` at Fredoka's measures gives `GREEK` within one unit (test).
- `pnpm check:orb` (headless Chromium under `browser.lock`): 32 names, ok, at 12, 14, 17 and 28 px in Nunito 600 and 700. Every letter is the drawn svg with no text. The letter's baseline is −0.01 to 0 px from the sentence's, and each line is as tall as without the name (17.39, 20.3, 24.64 and 40.59 px). The subscript sits 2.61, 3.03, 3.69 and 6.08 px below the baseline, and the star 7.66, 8.92, 10.84 and 17.88 px above the subscript.
- The look: a page of `orbHtml` sentences beside `greekSvg` board labels in Fredoka 600, at 12, 14, 17 and 28 px, pixel ratio 1 and 2, in the session scratchpad (`kit-polish/look-dpr1.png`, `look-dpr2.png`, `look-17px.png`, `look-dpr1-zoom.png`). Looked at: at 17 px the sentence π and σ have the same shape as the board's, thinner to match the text. At 12 px and ratio 1 the sentence π keeps its counter open; the Fredoka π on the board label is the one that starts to fill in, so board and chip labels stay at 14 px or more.
- Lewis unchanged: `expo export -p web` of 134a7d6 (from `git archive`, own install) and of this branch, served on 5320 and 5321; `snap-dom.mjs take` 28 screens each, 0 failures; `diff` with no allowance: 0 differences.
- `check-ghost.mjs take` on the branch build at 1360x840, 390x664 and 320x568: 209 copies, 0 failures, 0 problems.
- `CI=true pnpm verify` exits 0: typecheck, lint, 1651 tests in 32 files, `check-repo: ok`, the web build.
- Not checked: Safari's engine, a real phone, Windows and Android. The svg letter needs no font, so it should look the same there [TBD: a look on one Android phone at the W4b look].

## 2026-11-27: no wrong-answer card names an open answer in the shapes quiz or the exercises (builder session, team lewis)

Run in the worktree `chem-review-shapes-leak` on the branch `lewis/shapes-open-leak` from main b4160fc, with the change uncommitted, under `browser.lock` (one run at a time on the machine). Load average 11 to 20 at the end (`uptime`).

- `tests/shapes-leak.test.ts` (new) on b4160fc's words, before the fix: 2 of 4 tests failed. The shapes quiz's sweep found row 2,3's counts card for "linear" on try 1 and try 2 (held back) naming the open molecular geometry. The exercises' sweep found ICl2-'s electron geometry card for "linear" on try 1 and try 2, with no parts answered and with the structure answered (6 cards). Nothing else failed in either sweep.
- After the fix: `pnpm exec vitest run` 991 tests in 20 files pass, `shapes-leak` included. `CI=true pnpm verify` exits 0.
- Browser, real input, against a fresh `expo export` of the fixed tree served on port 5250: `check-shapes.mjs` desktop 167 and 142 passed, phone 163 and 163 passed; `check-exercise.mjs` desktop 99 and 99, phone 99 and 99; 0 failed in each of the 8 runs.
- Second round, the reverse case in the exercises (a molecular geometry pick that is the electron geometry, with the electron geometry part open). `tests/exercise-words.test.ts` "never states the answer of another part that is still open" with the skip for the student's own pick taken out and the cards also built with the structure answered: before the fix it listed 68 cards on 17 molecules, all molecular geometry cards showing the electron geometry (tries 1 and 2, 17 each with nothing answered and with the structure answered), and no others. The electron geometry direction had 0 left after the first fix. The shapes quiz's reverse direction (a molecular card naming the held-back electron geometry) had 0 before and after (`tests/shapes-leak.test.ts`). After the fix: 991 tests pass, `CI=true pnpm verify` exits 0. Against a fresh export on port 5250: `check-exercise.mjs` desktop 99 and 99, phone 99 and 99; `check-shapes.mjs` desktop 168 and 166, phone 182 and 160; 0 failed in each of the 8 runs. Load average 11 to 12 (`uptime`).
- Third round, from the learning review (`plan/reviews/shapes-leak-learning.md` in the MO plan folder): the reverse-case lead now gives the pick's own counts ("Your pick is the molecular geometry for 4 bonded atoms and no lone pairs around the middle atom."), and the first two leads say "Your pick is the electron geometry for 2 electron groups: ...". New tests in `tests/exercise-words.test.ts`: the exact lead on all 17 molecules (nothing answered and the structure answered, tries 1 and 2), and no card states the molecule's electron group count or "every place" while the electron geometry part is open. That check also found the square planar card ("In 3D, 4 electron groups around 1 atom spread further apart than 90°.") on CH2Cl2, SiCl4, CCl4 and CHCl3, 16 cards; it now says "In 3D, the 4 bonds on carbon spread as far apart as they can, which is further than 90°." (round 2 of the review), with an exact-string test on all 4 molecules. 995 tests pass after it, `CI=true pnpm verify` exits 0. 994 tests pass, `CI=true pnpm verify` exits 0. Browser, once each against a fresh export on port 5250: `check-exercise.mjs` desktop 99 and phone 99, `check-shapes.mjs` desktop 161 and phone 168, 0 failed in each.
- Not checked: the browser checks deal questions at random, so they did not necessarily show row 2,3's counts question or a reverse-case card; the unit sweep covers every row, kind, pick and try. A real phone (W-003), Safari's engine (W-012).

## 2026-11-27: moNext, the MO card's next line (shell session, P-PROG fix)

Run in the worktree `chem-review-moNext` on the branch `shell/monext-fix` (from `2081867`).

- Test first: `tests/shell-cards.test.ts` with the three new tests and the changed `next(EVERY)` assertion, run on the old `moNext`: 3 failed, 10 passed (the changed assertion's test and the some-saved and all-saved tests). Failures: `next(EVERY)` gave `null` (now expects the all-finished line), `next(['L3'])` and `next(L1 to L14)` gave the ready check line. The nothing-saved test passed on the old code, which already handled that case.
- After the fix: `CI=true pnpm verify` exits 0: 1546 tests in 27 files (1543 plus 3), lint clean, `check-repo: ok`, web export built.
- Lines per case: `[]` and `['x:o2-p2', 'q:o2']` give "Start with the ready check: valence electrons and orbital boxes for H to Ne."; `['L3']` and `['L3:h2']` give "Next: Lesson 1, In phase or out of phase"; `['L0', 'L1']` gives "Next: Lesson 2, The 1s diagram"; L1 to L14 with or without L0 give "All 14 lessons finished. Practice has every molecule and ion now." Every line goes through the card test's wording scan.
- Home: `src/app/index.tsx` renders only `MODULES`, and `mo` is not in `OPEN` (the test "is built and stays closed" passes), so no home screen shows these lines. No browser check was run, since nothing on home changes.
- Not checked: the lines on a rendered card (the card is closed until W6, D8).

## 2026-11-27: atom ground-state strings leave out empty subshells (chem session, OQ-A-06)

Run in the worktree `chem-review-eng-fix` on the branch `chem/atom-strings` from `lead/mo-hooks` 2081867.

- Tests first. The changed and added assertions in `tests/mo-engine.test.ts` (P13) and `tests/mo-assess.test.ts` (G6 `checkConfig` and G6 `predicted`) were run before the fix: 3 failed for the intended reason (Li gave `1s² 2s¹ 2p⁰`, `predicted(Li2, 'G6')['atom-config']` gave `1s² 2s¹ 2p⁰`, and Li2's `1s² 2s¹ 2p⁰` gave `matchesAtom: false`), 337 passed. After the fix all 340 in those two files pass.
- `CI=true pnpm verify` exits 0: 1544 tests in 27 files (1543 before, plus one new test), lint clean, `check-repo: ok`, web build written.
- Strings after the fix: H `1s¹`, He `1s²`, Li `1s² 2s¹`, Be `1s² 2s²`, B `1s² 2s² 2p¹`, C `1s² 2s² 2p²`, N `1s² 2s² 2p³`, O `1s² 2s² 2p⁴`, F `1s² 2s² 2p⁵`, Ne `1s² 2s² 2p⁶`. Only Li and Be changed.
- Readers of the string, found with `rg atomConfigText`: only `mo-assess.ts` G6 `predicted` (`atom-config`). `checkConfig` never reads it; it compares chips with `atomTerms`, which already dropped zero terms. That comparison now also drops atomic terms written with a 0, so `1s² 2s¹ 2p⁰` for Li2 is the atom's own (`matchesAtom: true`). `core-listed` and `empty-listed` work on molecular terms only and are unchanged (the O2 `(σ*2p)⁰` row still gives `empty-listed`).
- Not checked: any screen. No UI reads `atomConfigText` yet; M-FOUND's L0 boxes (W4b) will be the first.

## 2026-11-27: the ghost check waits out the hover fade and keys copies without the input count (platform session, M-0028)

Run in the worktree `chem-review-ghost-timing` on `platform/ghost-timing` from `lead/mo-hooks` 2ad3b87. The build under test is K2's tip, `design/kit-factor` fd8bb61, from a detached scratch worktree with its own frozen install and `expo export -p web` (worktree removed after). Served on port 5377; every browser run through `node scripts/lib/browser.mjs --locked`, one at a time. Logs and takes are in the session scratchpad (`ghost-timing/`), not in the repo.

- Before: K2's own `check-ghost.mjs` (unchanged from 2ad3b87) on that build, all three sizes: 209 copies, 2 failures, both M-0028 (`methane-shape #4` key-term word and `methane-orbitals #5` sigma + button, `background-color`, 1360 x 840).
- After: the fixed script, twice at 1360 x 840, 390 x 664 and 320 x 568: 209 copies, 0 failures, 0 problems, 0 settle waits that hit the 1 s cap, each run.
- `diff` of the two fixed takes: 0 differences over 12 files. Neither take retried an input (every board copy's `inputKey` matched).
- `diff` of the old take and a fixed take: 2 differences, both originals' `background-color` (now the resting color the copies show). Nothing else moved.
- Retry: a copy of the second take with the input count raised by one on 4 board copies (the shape a retried drag leaves): the fixed `diff` gives 0; K2's `diff` gives 8 ("copy missing" from each side), the same pattern as K2's 7 copies and 14 differences.
- Break test: `take --break font` gives 1218 failures, every one an empty `--font`, exit 1.
- An earlier fixed take ran by mistake against another session's server on port 5291 (the K2 base build): 664 failures, the baseline's 666 less the two M-0028 ids.
- `CI=true pnpm verify`: exit 0.
- Not checked: a live take in which the board path actually retried an input (none happened in these runs); failure ids still carry the input count.

## 2026-11-27: K2 kit factoring, the five proofs that Lewis did not change, and the leaving-copy fixes (design session, W3)

Run in the worktree `chem-review-kit-factor` on `design/kit-factor`. Baseline: `lead/mo-hooks` 2ad3b87 (P-GHOST landed), built from a detached scratch worktree. Branch: ed50734 (the last code commit; the commit after it changes docs only). Both builds served from scratch copies, every browser run through `node scripts/lib/browser.mjs --locked`, one at a time, load average 5 to 15 (`sysctl vm.loadavg` before each). Logs, takes and screenshots are in the session scratchpad (`k2c/`), not in the repo.

- Proof 5, the ghost check (`check-ghost.mjs take` at 1360 x 840, 390 x 664 and 320 x 568). Baseline: 3 takes, 209 copies and 666 failures each, the same 666 ids as P-GHOST's run D; takes 1 and 2 diff to 0 (take 3 differs from take 1 in 14 places, all 7 board copies whose moment carried another input count, see below). Branch: 3 takes, 209 copies and 2 failures each; takes 2 and 3 diff to 0. Moments are the P-GHOST entry's: board (panel, dock), free (panel, ledger), shapes (panel, dock), exercise (panel); top bar and strip of checks make no copy (lead ruling: off the moment list).
- The two branch failures, at 1360 x 840 only, are the board copies P-GHOST could not trace: the sigma + button (`methane-orbitals #5`) and a key-term word in the readout (`methane-shape #4`). The copies are right. A scratch copy of the check that also reads each element at its redraw showed both originals read "at rest" at the first frame of a running 0.15 s `background-color` transition (fading back from `:hover` after the mouse left), and both reading their resting color at the redraw about 300 ms later, the color their copies show. M-0028, platform's to fix in the check.
- Branch against baseline (`check-ghost.mjs diff`): 1094 differences, every one on the copy side (no original differs) and every one in these intended groups:
  - Shapes quiz, every size: the series screen leaving (`shapes-open #1`, panel and dock) and the coach card and choices replaced (`shapes-quiz #2`): the copies now get `shapes.css` (font, color, padding, radius, box). Shots `gb3/<size>/shapes-0{1,2}-copy.png` against `gh2a/<size>/shapes-0{1,2}-copy.png`.
  - Exercise, every size: the sheet's two parts leaving (`exercise-first #9`) now get `exercise.css`. `gb3/<size>/exercise-01-copy.png` against `gh2a/<size>/exercise-01-copy.png`.
  - Free build, every size: the Charge tile (`free-three #1`, ledger) no longer matches `.mb-tile:first-child` (white, not butter) and at the phone sizes takes the narrow tile's type and padding (55 x 50, not 84 x 50); the two checklist rows caught growing in (`free-open #3`) leave at their layout size (350 x 40 at 390 x 664, not 140 x 18). 1360 x 840: `free-05` (Charge) and `free-03` (rows); phone sizes: `free-03` (Charge) and `free-02` (rows), in `gb3/` against `gh2a/`.
  - Board, 390 x 664 and 320 x 568: 9 copies of a button tapped just before it left read `translate: 0px` where the baseline read `none` (the painter wrote the value of its running `translate` transition on it; same drawing). Board, 1360 x 840: the H chip dragged from the tray when the tray leaves (`methane-place #6`) keeps the `:active` look it had at that frame (`scale: 0.92`, `rotate: 0deg`).
- Proof 3, `snap-dom.mjs take` on each build (28 screens, 0 failures each), `diff --allow kit-class`: 0 differences. Without the allowance the only change is the root's class (`mb` to `mb kit`), which renames every element path.
- Proof 2, `CI=true pnpm verify` on the final commit exits 0: 1566 tests in 30 files (2ad3b87: 1554 in 28; plus `kit-finder.test.ts` 7 and `kit-painter.test.ts` 5), lint clean, `check-repo: ok`. `git diff 2ad3b87 -- tests/` adds `kit-finder.test.ts`, its fixture, `kit-painter.test.ts` and their `tests/AGENTS.md` lines, and changes no existing test. Declarations (`tsc --declaration --emitDeclarationOnly`, `diff -r` of `src/modules/lewis/`): `LewisModule.d.ts` gains `import '../../kit/kit.css'` and `ui.d.ts` gains one doc comment above `fb`; no type changed.
- Proof 4, `git diff 2ad3b87 -- scripts/` is empty. Every Lewis suite on ed50734, twice, with no failure: `check-browser.mjs desktop` 1568 / 0 both runs; `desktop extras` 419, `phone extras` 319, `desktop terms` 89, `phone terms` 81, `desktop shell` 162, `phone shell` 160; `check-board.mjs` 165 and 162; `check-exercise.mjs` 99 and 99; `check-shapes.mjs` desktop 159 and 142, phone 175 and 163 (the quiz deals at random). The same counts as K1's baseline table above, except shapes, which varies by deal.
- Proof 1, `check-browser.mjs phone`, 4 runs per build, alternating base and branch. Base 2ad3b87: 1528 / 2 (CO3 2-, PCl5), 1530 / 0, 1528 / 2 (HCN, SF6), 1529 / 1 (NH4+): 3 of 4 runs failed, 5 failures. Branch: 1529 / 1 (PCl5), 1530 / 0, 1529 / 1 (SF6), 1528 / 2 (CO3 2-, PCl5): 3 of 4 runs failed, 4 failures. Every failure is the W-029 kind (a δ tag covers an atom on the 3D model).
- Equal-specificity pairs (plan §2.3): a script over 2ad3b87's `styles.css` found 75 pairs where a moved rule used to win a tie against an earlier Lewis rule on a property of the same kind; none of them pairs classes that the class lists read from the snapshot screens show on one element. The one that could reach a real element, `.mb .is-new` against `.mb .mb-sel` (`transform-origin`), does not change it: `.mb .mb-dock .is-new` (higher) sets the origin of every dock piece, and an element with `mb-sel is-new` added to the dock reads the same `transform-origin` (212.703px 15.4px) on the base, on the branch and on a build with the old origin written into `.mb .mb-sel.is-new` (that edit was dropped). Step 2 did add `.mb .mb-sel.is-new` to `styles.css` (line 323), which keeps the selection card's entrance animation now that `.is-new` lives in `kit.css`; the snapshot runs with reduced motion, so the K2 review's mid-transition screenshots are its only proof. The list is in K2's HANDOFF entry.
- Not checked: Safari's engine and a real phone (Sam's W3 phone look); leaving text on screens the four ghost paths do not reach; the motion of a copy after its first frame; entrances and other motion outside leaving copies, beyond the suites above (the snapshot runs with reduced motion).

## 2026-11-27: the ghost check and the lock runner, and the K2 baseline of leaving copies (platform session, P-GHOST, W3)

Run in the worktree `chem-review-ghost` on `platform/ghost-check` from `lead/mo-hooks` 2081867 (K1 landed). The Lewis code is 2081867's: this branch changes only `scripts/`, `tests/` and docs. One build (`pnpm web:build`), served on port 5260; every browser run through `node scripts/lib/browser.mjs --locked`, one at a time. Logs are in the session scratchpad (`ghost/`), not in the repo.

- Lock runner: `pnpm exec vitest run browser-lock`, 11 tests pass (take and give back, wait for another run, give up after the limit and leave its lock, the message naming whether the holder's pid still runs, never remove a lock this run did not make, give back on an exception, the gap before taking it again, and the `--locked` runner: lock held and `MB_LOCK_HELD` set while the command runs, the exit code passed on, the gap, a lock held by another run, SIGTERM). Every browser run below waited for other sessions' locks through it.
- `scripts/check-ghost.mjs take` at 1360 x 840, 390 x 664 and 320 x 568, twice on this build with the final script (runs D and E: 209 copies and 666 failures each, 0 problems). Earlier runs on this build: B and C, with the script before the review fixes. Moments, each a screen and the count of inputs since it, from `index.json`:
  - `board`: methane with a wrong count (panel: the count step's coach card and total, every step change, the "outer atoms" card, the readout, the orbitals rows; dock: the atom tray when the last atom is placed, `methane-place #6`). 64, 42 and 33 copies at the three sizes.
  - `free`: Free build (panel: the guided step leaving), three atoms (the checklist rows), then Clear (ledger: the Charge tile, `free-three #1`). 21, 12 and 11 copies.
  - `shapes`: the quiz tab (panel and dock: the series screen leaving, `shapes-open #1`), then a wrong pick and the next pick (panel: the coach card and choices replaced, `shapes-quiz #2`). 10, 6 and 4 copies.
  - `exercise`: a wrong valence total and the right one make no copy (each part keeps its box); Change molecule (panel: the sheet's two visible parts leave, `exercise-first #9`). 2 copies at each size.
  - Top bar and strip of checks: no copy at any size. The painter gives them no pieces (`PIECES` in `src/modules/lewis/ui.ts`).
- Absolute rule on the baseline: 666 failures in run D (run D's `failures.txt` is the list K2 passes as `--expect-fail`):
  - Shapes quiz, every size: the kicker ("1 of 13"), the row name, the readout, the progress bar, the choices and the dock's switch lose their `shapes.css` rules (font family, size and weight, color, padding, radius, box). This is the PM's [TBD], now confirmed.
  - Exercise, every size: both `.ex-part` sections lose their `exercise.css` rules (background, border, radius, font, color, box).
  - Board, 1360 x 840 only: 2 copies lose a background: a highlighted word in the shape readout (`methane-shape #4`) and the sigma stepper's + button (`methane-orbitals #5`). Both originals were read at rest with the mouse in the corner; the rule they lose is not traced [TBD: compare the matched rules of original and copy in DevTools]. Runs B and C also had a geometry choice read under the pointer; reading every original before the press's hit test (the review fix) removed it.
  - Free build, every size: the Charge tile's copy is the only child of its copied ledger, so `.mb .mb-tile:first-child` gives it the first tile's butter background, and at the phone sizes its type and padding are the wide tile's. Two checklist rows that left while still growing in (their copy's box is about 0.4 of the original's, the start of `mb-inflate`) get a copy box at their scaled size (373 x 40 drawn as 149 x 18 at 1360 x 840), and their text wraps in it.
  - Every copy's `animation-name` is `mb-deflate`, and no copy has an empty `--font`, `--display`, `--ease` or `--r-*`.
  - Every other board copy (panel and dock) matches its original on every compared property.
- Diff: `check-ghost.mjs diff` of runs D and E: 0 differences over the 12 files (4 paths at 3 sizes). Runs B and C (the script before the review fixes) also diffed to 0. Earlier pairs on this build found the noise that the diff now leaves out (an idle loop's translate on an original, 1 px of a copied piece's inline top when the panel's scroll settled) and a race in the free-build path at 1360 x 840 (M-0027).
- Break test: `take --break font --expect-fail <run C>/failures.txt` blanks `--font` on every copy through CDP, with run C's list as `--expect-fail`: 1884 failures, 1218 not on the list (an empty `--font` on every copied element), at every size and on every path; exit 1. The one id it printed as "now passes" is the geometry choice run C read under the pointer, which the fixed script reads at rest.
- `scripts/lib/lewis-path.mjs` `freeThree` (M-0027): before the fix it dropped no atom at 390 x 664 (`pointercancel`: the tray scrolled) and 320 x 568 (the drop point was outside the board's area); after it, all four sizes place three atoms. `snap-dom.mjs take` at 1360 x 840 and 390 x 844 on this build against the K1 reviewer's branch snapshot (same Lewis code): 28 screens each, 0 differences. A version that started every tray drag upward, also with a mouse, moved the dropped atoms by 0.7 px at 1360 x 840 (9 differences on `free-three`), so the upward start is used only where the tray scrolls.
- Not checked: Safari's engine and a real phone; leaving text on screens the four paths do not reach; how a copy moves after its first frame; a K2 build (none exists yet).

## 2026-11-27: K1 kit lift, the Lewis baseline and the four proofs that Lewis did not change (design session, W2)

Run in the worktree `chem-review-kit-lift` on the branch `design/kit-lift`. Baseline: ef0a971 (`lead/mo-hooks`, the branch's start), built and copied aside before any edit. Branch: ecd6d03 (the K1 code). Both builds served from copies of `dist/`, every browser run under `browser.lock`, one at a time. Logs and snapshots are in the session scratchpad (`k1/`), not in the repo.

- Proof 1, the baseline. `CI=true pnpm verify` on ef0a971 exits 0: 1536 unit tests in 26 files, `check-repo: ok`. Every Lewis suite at both sizes, twice; load average 12 to 93 during these runs (`sysctl vm.loadavg` before each):

| Suite | Baseline run 1 | Baseline run 2 | Branch run 1 | Branch run 2 |
|---|---|---|---|---|
| `check-browser.mjs desktop` | 1568 / 0 | 1568 / 0 | 1568 / 0 | 1570 / 0 |
| `check-browser.mjs phone` | 1527 / 3 (PCl5, SF6, SO4 2-) | 1529 / 1 (SF6) | 1527 / 3 (CO3 2-, SF6, PO4 3-) | 1528 / 2 (PCl5, SF6) |
| `check-browser.mjs desktop extras` / `phone extras` | 419 / 0, 319 / 0 | 419 / 0, 319 / 0 | 419 / 0, 319 / 0 | 419 / 0, 319 / 0 |
| `check-browser.mjs desktop terms` / `phone terms` | 89 / 0, 81 / 0 | 89 / 0, 81 / 0 | 89 / 0, 81 / 0 | 89 / 0, 81 / 0 |
| `check-browser.mjs desktop shell` / `phone shell` | 162 / 0, 160 / 0 | 162 / 0, 160 / 0 | 162 / 0, 160 / 0 | 162 / 0, 160 / 0 |
| `check-board.mjs desktop` / `phone` | 165 / 0, 162 / 0 | 165 / 0, 162 / 0 | 165 / 0, 162 / 0 | 165 / 0, 162 / 0 |
| `check-shapes.mjs desktop` / `phone` | 151 / 0, 170 / 0 | 180 / 0, 143 / 0 | 157 / 1, 150 / 0 | 148 / 0, 175 / 0 |
| `check-exercise.mjs desktop` / `phone` | 99 / 0, 99 / 0 | 99 / 0, 99 / 0 | 99 / 0, 99 / 0 | 99 / 0, 99 / 0 |

  Passed / failed. The shapes quiz deals its questions at random, so its counts differ run to run on one build. Every phone failure is the W-029 kind: "on the 3D model the δ tags and the net dipole label cover no atom, count or other tag". Two more `check-browser.mjs phone` runs on each build, alternately (load 5 to 20), each ended 1528 / 2 (PCl5, SF6). Over 4 phone runs per build every run failed on W-029: baseline 8 failures (SF6 4, PCl5 3, SO4 2- 1), branch 9 (SF6 4, PCl5 3, CO3 2- 1, PO4 3- 1). The same failure on the same molecules, at about the same rate; CO3 2- and PO4 3- have polar bonds, so their δ tags go through the same placement on the 3D model (W-029).
- The one failure the baseline did not show: branch run 1 of `check-shapes.mjs desktop`, "after a first wrong pick: the panel's text outside the choices does not give the answer (linear)". The check scans the card of a first wrong pick against every part still open. A throwaway Vitest file (deleted, not committed) ran `feedbackFor` over every row of the shape table for the electron part of a counts question: one case names an open answer, row 2 bonded atoms and 3 lone pairs with the first wrong choice `linear` ("Linear is the electron geometry for 2 electron groups.", while the molecular part, linear, is still open). The check hits it only when the random deck deals that row as a counts question at that point. `src/modules/lewis/shapes/` and `src/modules/lewis/guide.ts`'s text are unchanged by K1 (`git diff lead/mo-hooks -- src/modules/lewis/shapes` is empty), so it is in the baseline too; 6 more desktop runs on each build alternately passed 6 of 6 each (load 5 to 9). It is a Lewis finding, in HANDOFF for the lewis team.
- Proof 2, unit tests and the export surface. `CI=true pnpm verify` on the branch exits 0: 1543 tests in 27 files (the 1536 plus the 7 of the new `tests/kit-balls.test.ts`), lint with no warning, `check-repo: ok`. `git diff lead/mo-hooks -- tests/` shows `helpers.ts`, the three voice-scan call sites, the new `kit-balls.test.ts`, and one line in `repo.test.ts` that read the removed import exception (it now expects the shell to be refused `@/modules/lewis/palette` and allowed `@/theme/balls`). The `voiceProblems()` pattern is the old one character for character (`BANNED.source` equals it, checked in node); on eight sample lines it flags exactly what the old `.not.toMatch` flagged. Declarations: `tsc --declaration --emitDeclarationOnly` on both commits, `diff -r` of `src/modules/lewis/`: `face.d.ts`, `font.d.ts` and `fx.d.ts` are byte for byte the same under `src/kit/`; `palette.d.ts` became `balls.d.ts` under `theme/` with `El` widened to `BallSym` and `BALL_PLACEHOLDER` added; `ui.d.ts` and `guide.d.ts` re-export the moved names from the kit, `Coach` is `Coach<CoachShow>`, `TermCard` extends the kit's with `about`, and `coachText` is generic. Nothing else differs.
- Proof 3, DOM and computed-style snapshot. `scripts/snap-dom.mjs take` on each build (28 screens, 0 failures each), then `snap-dom.mjs diff`, with no allowance: 0 differences. The root has no `kit` class yet, because no CSS moved.
- Proof 4, the browser suites unchanged. `git diff lead/mo-hooks -- scripts/` is empty; the same suites ran the same number of times (table above). Branch runs at load 5 to 15.
- `git diff -B -M lead/mo-hooks --stat` shows `src/{modules/lewis => kit}/face.ts`, `font.ts`, `fx.ts` and `src/{modules/lewis/palette.ts => theme/balls.ts}` as renames.
- Not checked: leaving text with motion on (the snapshot runs with reduced motion, M-0023); anything in Safari's engine or on a real phone (W-003, W-012); the CSS move, which was not made.

## 2026-11-27: K-MOTION on top of K2 (lead integration, W3)

Run in the worktree `chem-review-kit-motion-2` on the branch `design/kit-motion-2`, K-MOTION's diff (ecd6d03..53546ba) applied on e063ef2 (K2 and three fixes).

- The merge of `kit.css` had dropped the `}` that closes K2's `@media (prefers-reduced-motion: reduce)` block and kept the W0 stub comment, so `.mo-orb` and `.mo-spark` sat inside the media query and applied only under reduced motion. `tests/css-scope.test.ts` caught it ("a { has no matching }"). The `}` is back and the stale comment is gone.
- `tests/kit-motion.test.ts` read every Lewis value from `styles.css` and `ui.ts`. K2 moved some of them, so each check now reads the file that holds the value, with the same pattern: `--ease`, `--spring`, `mb-confetti` (its 42% curve and 1.3s), the `--i * 30ms` text stagger and the `mb-no` keyframe from `src/kit/kit.css`; `mb-deflate 0.2s` and the 260 ms slide from `src/kit/painter.ts`; the 520 ms squash from `src/kit/celebrate.ts`. The no-new-variable check also reads `kit.css` and `painter.ts`.
- Lewis proof: `expo export -p web` of e063ef2 (a detached scratch worktree) and of this branch, served on ports 5341 and 5342, `snap-dom.mjs take` 28 screens each with 0 failures. `diff`: 28 differences, all the root's inline `style` gaining `--phase-*`, `--t-*`, `--ease-*` and `--st-*`; 0 with `--allow root-vars`. `grep -rnE "var\(--(t|st|ease|phase)-" src/modules/lewis/` finds nothing.
- `check-ghost.mjs take` on the branch build at 1360x840, 390x664 and 320x568: 209 copies, 0 failures, 0 problems.
- PM E3 as corrected by the K2 review m2, in headless Chromium under `browser.lock` on the branch build at `/lewis`: a `.mo-spark` in the Lewis root's `.mb-fx` (root class `mb kit`, `cssVars()` inline) reads `--paper` #fffdfb and `--butter` #ffd15c, and its background is `radial-gradient(circle closest-side, rgb(255, 253, 251), rgb(255, 209, 92) 35%, rgba(0, 0, 0, 0))`. A fresh `div.kit` with the same `cssVars()` properties gives the same. A `div.kit` with no `cssVars()` resolves neither and its background is `none`, so the MO mount must write `cssVars()`.
- `pnpm check:orb <png>` (new script): 12 names measured, ok; the letter's baseline 0 px from the sentence's and the line box unchanged at 14, 17 and 28 px.
- `CI=true pnpm verify` exits 0: typecheck, lint, 1640 unit tests in 31 files, `check-repo: ok`, the production web build.
- Not checked: the MO module itself (W4a); Safari's engine and a real phone.

## 2026-11-27: K-MOTION fix round 2, the orbital name on the line and the shot grammar's numbers (design session, W3)

Run in the worktree `chem-review-kit-motion` on the branch `design/kit-motion`, on top of 4a958d1, against round 2 of `plan/reviews/w3-k-motion.md` (plan folder on Sam's machine).

- `node scripts/check-orb.mjs <png> --before HEAD` (new, headless Chromium under `browser.lock`, Nunito loaded from `node_modules`): σ2p, σ*2p, π2p and π*2p inside a sentence at 14, 17 and 28 px, each beside the same sentence without the name. Before (4a958d1's `kit.css`): the letter's baseline sat 6.31 px (with a star) and 12 px (without) below the sentence's at 14 px, 7.61 and 14 px at 17 px, and 12.64 and 24 px at 28 px; the line grew from 19 to 23.64 or 28 px at 14 px, from 23 to 29.22 or 34 px at 17 px, and from 38 to 47.3 or 56 px at 28 px. After: the letter's baseline is 0 px from the sentence's and the line box is the same height in all 12; the subscript's baseline sits 3.03, 3.69 and 6.08 px below the sentence's, and the star's 8.92, 10.84 and 17.88 px above the subscript's. Screenshots in the session scratchpad: `kmotion/orb/orb-r2.png` (after) and `orb-r2-before.png`. Looked at: the letters sit on the line, "2p" reads as a subscript with or without a star.
- `pnpm exec vitest run kit-motion`: 70 tests pass. The new case pins `SHOT` to DS §5.1; planted `skipD` 300, `ignoreAfter` 300, `dim` 0.5 and `restore` 400 each fail it (1 test each), and were reverted.
- Lewis proof rerun, because `kit.css` changed: `expo export -p web`, `snap-dom.mjs take` (28 screens, 0 failures), `diff` against the ecd6d03 snapshots: 28 differences, all the root's inline `style` (`html at 640`), and 0 with `--allow root-vars`; `grep` finds no Lewis rule reading the new properties.
- `CI=true pnpm verify` exits 0: typecheck, lint, 1613 unit tests in 28 files, `check-repo: ok`, the production web build.
- Not checked: the orbital name in the system rounded face on Android and Windows, where `ui-rounded` is missing; inside the MO module (W4a).

## 2026-11-27: K-MOTION fix round 1, the W3 review's findings (design session, W3)

Run in the worktree `chem-review-kit-motion` on the branch `design/kit-motion`, on top of 2c33b30, against `plan/reviews/w3-k-motion.md` (plan folder on Sam's machine).

- `pnpm exec vitest run kit-motion`: 69 tests pass (60 before). Faults planted on the fixed code, each reverted: tweens timed by frame count (2 failed; the review's F2 passed all 60 before), the class flip moved before the reads (1; F3 passed before), a press during D not used up (2; F9 passed before), sparks halved twice (2).
- Real Chrome, the bubble wind-down (MA1): `motion.ts` and `tokens.ts` transpiled into one probe page, three bubbles on an infinite 1 s rise, the `fx-lite` rule skipping `[data-finishing]`, real 30 ms frames so the sample decides lite; headless Chromium under `browser.lock` (`kmotion/probe/` in the session scratchpad, `result.txt`). On the decision frame (3051 ms) all three bubbles are marked and still running, each at iteration 3 with its loop set to 4. 50 ms later the same. They finish at +400 ms and by +1100 ms, the marks come off, and none runs again at +2000 ms. The review's run of the old order had the second and third bubble cancelled and restarted with an infinite loop.
- π redrawn (MA2). Two drafts beside Fredoka 'n', 'o', the drawn σ, a п drawn with the same strokes and the system rounded п, at 12, 14, 17 and 28 px, pixel ratio 1 and 2: `kmotion/greek/variants-dpr1.png` and `variants-dpr2.png`. The wider draft (bar one stem past each leg, foot turned out) was kept: the narrower one was closer to п at 12 px. The kept glyph from `greekSvg`, same company and sizes: `kmotion/greek/pi-r1-dpr1.png`, `pi-r1-dpr2.png` and a 3× crop `pi-r1-dpr1-zoom.png`. Looked at by this session: π reads as neither 'n' nor 'п' at any of the four sizes. Design has not reviewed it.
- Lewis proof rerun, because `kit.css` changed: `expo export -p web` of this change, `snap-dom.mjs take` (28 screens, 0 failures), then `diff` against the ecd6d03 snapshots of the first entry: 28 differences, all the root's inline `style` (`html at 640`), and 0 with `--allow root-vars`. `grep -rnE "var\(--(t|st|ease|phase)-" src/modules/lewis/` finds nothing.
- `CI=true pnpm verify` exits 0: typecheck, lint, 1612 unit tests in 28 files, `check-repo: ok`, the production web build.
- Not checked: the spoken orbital name in a real screen reader (the markup now puts it in the text, the review's aria snapshot method was not rerun); the push-in and press-during-D timing in a browser (fake clock only).

## 2026-11-27: K-MOTION, the motion kit (design session, W3)

Run in the worktree `chem-review-kit-motion` on the branch `design/kit-motion`, on top of ecd6d03 (K1), code at e3964d5.

- `pnpm exec vitest run kit-motion`: 60 tests pass. Four planted errors each failed tests and were reverted: `bouncy` c 15 (4 failed), the tier decision allowed 1 s before a shot's end (2), the skip restore over 400 ms (1), the frame after a sleep sampled (1).
- Each motion token against its Lewis source is a test case that reads the Lewis file (`styles.css`, `ui.ts`, `scene.ts`, `src/kit/fx.ts`); the list of keys with no Lewis value (`t.quick`, `t.nudge`, `t.move`, `st.item`, `st.fly`, `st.count`) is pinned by name. `ripple` against `1 - (1 - k) ** 3`: largest gap 0.0028 over 201 points (the test bound is 0.005).
- Spring figures are computed from k and c in the test: damping ratio (carry 1.00, snap 0.59, bouncy 0.51, soft 0.79), overshoot (0, 10%, 16%, 2%) and settle time to 2% (0.24, 0.33, 0.56, 0.52 s; DESIGN-SPEC says "about" 0.24, 0.33, 0.57, 0.53).
- Fredoka 600 metrics for `greek.ts`, read with fontTools from `node_modules/@expo-google-fonts/fredoka/600SemiBold/Fredoka_600SemiBold.ttf` (script in the session scratchpad, `kmotion/py/measure.py`): units per em 1000, x-height 500, no U+03C3 or U+03C0 in the cmap, stems of 'n' 150 and 152 units, 'l' 150, 'o' 151 at each side and at top and bottom, 'o' advance 559 with ink 21 to 538 and −17 to 501, 'n' advance 563.
- σ and π beside Fredoka 600 'o' and 'n' at 17, 28, 64 and 160 px, and as SVG paths beside SVG text at 17 px: one throwaway page built from `greekSvg` and `greekPath`, with the TTF above loaded as a web font (`document.fonts.check` true), shot in headless Chromium at pixel ratio 2 under `browser.lock`: `kmotion/greek/greek.png` in the session scratchpad. Looked at by the session that drew them: same stroke weight, x-height and baseline as 'o' and 'n' at every size. Its judgment that both read as σ and π is superseded by the W3 review (`plan/reviews/w3-k-motion.md` MA2: this π reads as 'n' at label sizes) and by the redraw in the fix round 1 entry above; each row ends with the browser's fallback Greek for contrast, which is a thin serif. One visible difference at 160 px: Fredoka's stems end in rounded-square corners, and the π legs end in full round caps. Design has not reviewed them.
- `CI=true pnpm verify` exits 0: typecheck, lint, 1603 unit tests in 28 files, `check-repo: ok`, the production web build.
- Lewis proof (plan `platform.md` §2.2): `expo export -p web` of ecd6d03 (checked out detached in this worktree, then back) and of e3964d5, each served with `serve` on port 5232, then `MB_URL=http://localhost:5232 node scripts/snap-dom.mjs take` (28 screens each, 0 failures; the lock was held by another session's phone suite first, so the runs waited). `snap-dom.mjs diff <base> <branch>` finds 28 differences, one per screen, all `html at 640`: the root's inline `style` gaining the `--phase-*`, `--t-*`, `--ease-*` and `--st-*` properties; no computed style or box changed. With `--allow root-vars`: 0 differences. `grep -rnE "var\(--(t|st|ease|phase)-" src/modules/lewis/` finds nothing (also a test case). The snapshots are in the session scratchpad, `kmotion/snap-base/` and `kmotion/snap-branch/`.
- Not checked: any of the kit in the app (the MO module that mounts it is W4a); the HUD, the sparks and `.mo-orb` in a browser; the wind-down against real WAAPI (the tests use fake elements that record what the kit asked for); the `.mo-orb` fallback on Android and Windows.

## 2026-11-26: M-LAYOUT design round 3, the lead's rulings on R2-1 to R2-18 (mo session, W2)

Run in the worktree `chem-review-layout` on the branch `mo/diagram-layout`, on top of 1ad332c, with the change uncommitted.

- `pnpm exec vitest run mo-diagram` with the new and changed tests and the old code: 31 of 142 failed. After: 142 pass.
- Contrast, the WCAG formula on `src/theme/tokens.ts` hex values with the stroke blended over the floor in sRGB (inside the test): the order box's dots, `ink2` at 0.75, are 3.21:1 on `mint`, 3.46:1 on `mintSoft`, 3.37:1 on the box's fill and 3.67:1 on `paper`. The formula has no width term, so the dots stay 1.75 px. Rails stay `ink2` 0.75, 3.21:1 on `mint`.
- `CI=true pnpm verify` exits 0: typecheck, lint, 1507 unit tests in 24 files, `check-repo: ok`, the production web build.
- Nine PNGs, by the same method as the entries below (throwaway pages from `diagramSvg`, the order box drawn from `layout.orderBox` with `ORDER_BOX_EDGE` and `ORDER_BOX_RADIUS`, shot in headless Chromium under `browser.lock`; the phone view now placed at `layout.viewX`): the eight of round 2 plus N2 at 375 × 548 G2 with the box on, in `/private/tmp/claude-501/-Users-sam/b23287b9-d7c8-473a-bc37-6baa6d5cb3b7/scratchpad/m-layout/r3/`. Looked at: in the folded shots (390 G4, 320 G4) the σ line sits on the board's center, each side shows one dashed rail and, 8 px inside it, the box's dotted edge, and the labels sit 6 px inside the box; in every shot the box edge reads as dots, apart from the dashed slants that cross it; the desktop box's top sits under the 2p AO row and σ2p's and π2p's labels sit inside; at 375 × 548 G2 σ2p's label clears the box's top edge. The rails in these shots are at 0.75.
- Not checked: any of it inside the app (`layer.ts` does not exist yet); the fold crossfade as motion (only the geometry of the bars, labels and dots is tested); the real Greek glyphs; AO arrows (none are drawn here, only their rest spots are tested).

## 2026-11-26: M-LAYOUT design round 1, the lead's rulings on F1 to F20 (mo session, W2)

Run in the worktree `chem-review-layout` on the branch `mo/diagram-layout`, on top of c0f56d7, with the change uncommitted.

- `pnpm exec vitest run mo-diagram` with the new tests and the old code: 39 failed (every new or changed test). After: 118 pass.
- The contrast figures in `ORDER_BOX_EDGE` and in DESIGN-SPEC v1.2 come from the WCAG formula on `src/theme/tokens.ts` hex values, the stroke blended over the floor in sRGB (a script in the session scratchpad, and the same formula inside the test): `ink2` at 0.75 is 3.21:1 on `mint`, 3.46:1 on `mintSoft`, 3.37:1 on the box's fill, 3.67:1 on `paper`; at 0.7 (the rails) 2.92:1 on `mint` and 3.13:1 on `mintSoft`; `inkDim` at 1.0 is 2.29:1 on `mint`.
- `CI=true pnpm verify` exits 0: typecheck, lint, 1483 unit tests in 24 files, `check-repo: ok`, the production web build.
- PNGs, by the same method as the first entry (throwaway pages from `diagramSvg`, the order box drawn from `layout.orderBox` with `ORDER_BOX_EDGE` and `ORDER_BOX_RADIUS`, shot in headless Chromium under `browser.lock`): the six from before plus O2 at 375 × 548 G3 and 320 × 568 G4, in `/private/tmp/claude-501/-Users-sam/b23287b9-d7c8-473a-bc37-6baa6d5cb3b7/scratchpad/m-layout/r2/`. Looked at: on every phone shot σ2p's and π2p's labels sit inside the box, the box's right edge stops in the right link column (G3) or inside the right rail (G4), its top sits under the 2p AO bars and their fan points, the dashed edge reads on the mint floor, the two rails sit the same distance from the lines, and the tags sit higher above the 2p bars. The desktop box (unchanged by the ruling) still has its top edge at the 2p AO row's height, between the link columns.
- Not checked: any of it inside the app (`layer.ts` does not exist yet, so the order box, its edge and the tags are drawn by hand in the preview page from the layout's numbers); the fold crossfade as motion (only its geometry is tested); the real Greek glyphs.

## 2026-11-26: M-LAYOUT, the MO diagram's layout and still SVG (mo session, W2)

Run in the worktree `chem-review-layout` on the branch `mo/diagram-layout`, on top of b69a8ee, with the change uncommitted.

- `pnpm exec vitest run mo-diagram` before `layout.ts` and `svg.ts` existed: the file failed to load. After: 83 tests pass.
- Six planted errors (order box pad 17, no 1.5-slot gap, a 60% cap, labels 2 px from the lines, a 200 px G4 panel minimum under 600 px tall, desktop labels on the line) each failed between 1 and 5 tests; each was reverted.
- `CI=true pnpm verify` exits 0: typecheck, lint, 1448 unit tests in 24 files, `check-repo: ok`, the production web build.
- PNGs of N2 and O2 at G3 at 390 × 664 and 1360 × 840, and at G4 at 390 × 664, from throwaway pages outside the repo (the SVG from `diagramSvg`, with a plain CSS tray, the order box and the tags drawn by hand in the page, since `layer.ts` does not exist yet), shot in headless Chromium under `browser.lock`: `/private/tmp/claude-501/-Users-sam/b23287b9-d7c8-473a-bc37-6baa6d5cb3b7/scratchpad/m-layout/`. Looked at: rows, the π pairs, the labels, the star, the slants, the stations and the axis read as S24 draws them; no label touches another or a bar.
- Not checked: any of it inside the app (nothing mounts it); the real Greek glyphs (`greek.ts` is a stub); the label widths are estimates.

## 2026-11-26: the MO engine (chem session, package E-ENG)

Run in the worktree `chem-review-engine` on the branch `chem/mo-engine`, on top of 21731a8, with the change uncommitted.

- `pnpm exec vitest run mo-engine mo-assess` before the engine bodies: 327 tests, 327 failed (TS1). After: 327 passed, about 2.3 s.
- The P14 property in `tests/mo-engine.test.ts` runs `nextMove` to the end from every board of 0 to n electrons that `addElectron` can build, for each distinct order and electron count of the 45 core species.
- A one-off sweep (not kept) called `predicted` and `firesOn` for all 82 ideas, 16 steps and parts, and all 46 key species: no throw.
- A review by a second session (read-only) found 11 problems and no crash on the key. 12 tests were added for them; 10 failed before the fixes and 339 of 339 pass after (129 in `tests/mo-engine.test.ts`, 210 in `tests/mo-assess.test.ts`).
- `CI=true pnpm verify` exits 0 after the fixes: typecheck, lint with no warnings, 1327 unit tests in 21 files, `check-repo: ok`, the production web build.
- Not checked: any browser run (nothing a student can reach changed); the key against the slides by a third session.

## 2026-11-26: P-PROG, saved progress and the home cards (shell session, W1)

Run in the worktree `chem-review-progress` on the branch `shell/progress-and-home`, on top of 21731a8, with the change uncommitted, under `browser.lock`. The built site was served on port 5222 and the checks run with `MB_URL=http://localhost:5222`.

- Before any change, on the base build: `node scripts/check-browser.mjs desktop shell` 155 passed, 0 failed; `phone shell` 153 passed, 0 failed. Load average 30.8 (`uptime`).
- `pnpm exec vitest run progress shell-cards` failed before the code existed (the store and `scripts/lib/cards.mjs` missing), then passed. After the review fixes below: 38 tests in 2 files pass; the three tests added for the review's findings failed first.
- `pnpm verify` exits 0: typecheck, lint, 1026 unit tests in 21 files, `check-repo: ok`, the production web build.
- After the change, same commands: desktop shell 162 passed, 0 failed; phone shell 160 passed, 0 failed. Load average 41.0 at the start, 15.4 at the end. The new checks: no MO card on home while it is closed; `/mo` by address shows its title and the module's root once the saved list and place are read; and with every read of a saved list refused, the Lewis board still opens, a finished problem writes nothing over the saved list, and once reads work the list holds the two old ids and both new ones. The first run of the new failed-read check failed on the check's own read of the stored list, which went through the refusing getter; the check now reads through the real one.
- MO card screenshots at both sizes in its three mark states and on a first visit, from a throwaway build with `mo` in `OPEN` (reverted before the commit, never served elsewhere): the marks match the plan's `terms-and-nav.md` §9.2, the two arrows show a gap at 76 px, the next line and button words are as `tests/shell-cards.test.ts` expects, no console errors.
- A reviewer subagent read `src/shell/progressStore.ts`, `src/shell/progress.ts`, `src/shell/ModuleFrame.tsx` and `src/app/lewis.tsx`. Fixed with a failing test first: a listener's load after a failed read reused the failed read; a write that waited on a read that then failed did not read again (lists and places). Fixed without a unit test (no React in the suite): the frame's one retry now waits until no read is still running; the home and list hooks ignore an empty list of ids. Left as it is: a write that fails is tried again only on the next write.
- Not checked: the meter's motion on the MO card (no MO lesson can be finished yet); haptics on a phone (W-005); the app on iOS or Android.

## 2026-11-26: P-LIB review fixes (platform session)

Run in the worktree `chem-review-browser-lib` on `platform/browser-lib`, on top of c957115, with the change uncommitted. The build served was the reviewer's fresh export of c957115 (no file under `src/` changed since), copied into this session's scratch folder and served on port 5223. Every browser run took `browser.lock` through `acquireLock`; the lock was absent after each. Load average 21 to 25 (`uptime`).

- `pnpm exec vitest run browser-lib`: the six new `snapshot capture` cases failed on the rules before the change (four failing: the inline-only scene rule, the 0.5 px box rule, pseudo-elements, animation names; the inset rule was checked red on its own by blanking it), then 21 cases pass.
- The first pair of `snap-dom.mjs take` runs with boxes compared before the lift gave 86 differences: the computed `right` and `bottom` of scene pieces whose width the scene sets (up to 0.11 px apart), and, at 1360 x 840 only, the hit areas on methane-check and methane-shape up to 3.5 px apart. A probe on methane-check (two fresh browsers, atom radius every 500 ms for 8 s) found both runs settling to the same pose within 0.15 px and the radii constant from the first read, so in the 3.5 px run the scene's own layout had ended in a different pose. Hence the inset rule and `SCENE_LAYOUT`.
- Stability, after those two rules: two `take` runs on the same build (28 screens each, 0 failures), then `diff`: 0 differences, exit 0.
- The reviewer's break test (d) on a scratch copy of that build (`.mb-hit-bond` 28 to 40 px, `.mb-halo::after` glow 22/11 to 40/30 px, `.mb-eyes::before/::after` pupils `var(--ink)` to `#e00`), diffed against the clean snapshot: 523 differences, exit 1, all three changes and nothing else. Bond hit areas: 52 each of `width` and `height` `28px -> 40px` plus the `right` and `bottom` that follow, and 2 boxes (free-three). Halo `::after`: 73 `box-shadow ... 22px 11px -> ... 40px 30px`. Eye pupils: 240 `background-color rgb(58, 51, 88) -> rgb(238, 0, 0)` on `::before` and `::after`.
- Not run: `evidence.mjs --out` in a browser (the flag only changes the output folder).
- `CI=true pnpm verify` exits 0: typecheck, lint, 1017 unit tests in 21 files, `check-repo: ok`, the production web build.

## 2026-11-26: browser helper library, snapshot tool, evidence script, CSS scope test (platform session, P-LIB)

Run in the worktree `chem-review-browser-lib` on the branch `platform/browser-lib`, on top of 21731a8, with the change uncommitted. Every browser run was under `browser.lock`, one at a time on the machine, against the production build of that tree served on port 5223. Load average 13 to 25 during the runs (`uptime`); other sessions held the lock between some of them.

- `pnpm exec vitest run browser-lib` failed before `scripts/lib/census.mjs` and `scripts/lib/snap.mjs` existed (the module was missing), then passed 15 cases. `pnpm exec vitest run css-scope` passes 8 cases on today's CSS (`src/modules/lewis/styles.css`, `shapes/shapes.css`, `exercise/exercise.css`, `src/kit/kit.css`).
- `node scripts/snap-dom.mjs take <dir>` twice on the same build, at 1360 x 840 and 390 x 844, 14 screens each (28 in all, every one settled), then `node scripts/snap-dom.mjs diff <first> <second>`: 0 differences, exit 0. Earlier pairs of runs found what had to be left out first: the labels and glows the 3D scene places (0.1 px apart before the lift, up to 200 px after it), the `--now` redraw clock, and the shapes quiz's deck, which a seed sent on a separate CDP session never reached.
- The reviewer's test, done once: a copy of `dist/` in a scratch folder (nothing committed) with one rule changed, `.mb .mb-q` `font-weight` 500 to 600, served on its own port. `snap-dom.mjs diff` of the clean snapshot against the broken one: 64 differences, exit 1, every one on a `.mb-q` element or inside one: 36 `font-weight: 500 -> 600`, the rest the boxes and widths that the heavier text changed.
- `node scripts/evidence.mjs p-lib --run check-1`, then `--run check-2`, on Lewis's methane steps at 1360 x 840, 390 x 664, 390 x 844 and 375 x 667, motion on and reduced: both exit 0 with 0 failures; each wrote 64 screenshots, 28 frame strips (116 frames), 28 timings and 16 census reads. The two `index.json` files have the same top-level keys (`census`, `createdAt`, `failures`, `load`, `motions`, `package`, `plan`, `relativeOnly`, `run`, `screens`, `sizes`, `strips`, `timings`, `url`) and the same list of image files (compared with a script in the session's scratch folder). One frame read by eye (`1360x840/full/strip-lift-1200ms.jpg`) shows methane mid-lift with the confetti of the right answer.
- The rAF census on methane's count and finished screens, after 5 s with no input: two loops on every read (16 reads per run), one of them the cue loop (`tickCue` in `src/modules/lewis/ui.ts`, its source in the bundle starting `z=requestAnimationFrame(se),G={halos:[],hand:'off'}`) counted once at 15 to 60 callbacks per second, the other the 3D scene's frame loop (`frame` in `scene.ts`); one WebGL context made and live.
- `pnpm verify` exits 0: typecheck, lint (one warning, the unused `VALENCE` in `scripts/check-exercise.mjs`, which was there before), 1011 unit tests in 21 files, `check-repo: ok`, the production web build.
- Not checked: `?fx=` pinning (the motion kit that reads it is K-MOTION's, not built yet); the trace reader's node-id filter against a real layer (no part of Lewis is the MO diagram's own layer; the box filter was used, and the panel's box overlaps every full-page Paint, so `paintOn` equals `paint` there); a real phone.

## 2026-11-26: W0 review fixes (lead session)

Run in the worktree `chem-review-mo-hooks` on the branch `lead/mo-hooks`, on top of bd54302, with the change uncommitted.

- `pnpm exec vitest run repo` failed on the two new `moduleDecisions` cases before the fix in `scripts/lib/repo.mjs` and passed after it.
- `pnpm verify` exits 0: typecheck, lint, 988 unit tests in 19 files, `check-repo: ok`, the production web build.
- `pnpm who src/modules/mo/ui/mount.ts` exits 0 and prints the mo check `pnpm typecheck && pnpm lint`, which exits 0.
- Not checked: any browser run. Nothing a student can reach changed.

## 2026-11-26: the MO hooks (lead session, W0)

Run in the worktree `chem-review-mo-hooks` on the branch `lead/mo-hooks`, on top of b4160fc, with the change uncommitted.

- `pnpm verify` exits 0: typecheck, lint, 988 unit tests in 19 files (one new, in `tests/repo.test.ts`: a module team gets the `moduleDecisions` records and no other team does), `check-repo: ok`, and the production web build, which renders `/mo`, `/mo/waves`, `/mo/build` and `/mo/practice` as static pages.
- `pnpm who src/modules/mo/ui/mount.ts` prints team mo, its rules and docs, the 14 `moduleDecisions` records and D-0037 to D-0047.
- Not checked: any browser run. The MO card is closed and its routes render an empty root, so nothing a student can reach changed.

## 2026-11-18: δ tags and the net dipole label stay off the atoms, the electron counts, the dock and each other (build session, team lewis)

Run in the main checkout on `main` at 2628bd1 with the change uncommitted, under `browser.lock` (one run at a time on the machine). Load average 2 to 13 (`uptime`).

- `pnpm verify` exits 0: 987 unit tests, `check-repo: ok`, the production web build.
- Browser, real input, against that build on port 5210, on the build before the last two fixes (the dock read again after its buttons arrive, and the placement rings):
  - Free build: phone 318 passed, 1 failed (water's δ+ on the 3D shape under the "Electron geometry" button, which the dock had measured at 0.4 of its size). Desktop 419 passed, 0 failed.
  - `check-board.mjs`: phone 162, desktop 165, 0 failed.
  - All 20 molecules: desktop 1568 passed, 0 failed; phone 1529 passed, 1 failed (SF6's δ+ over two atoms).
- On the build with both fixes: free build phone 319 and desktop 419, 0 failed; `check-board.mjs` phone 162 and desktop 165, 0 failed; all 20 molecules desktop 1568, 0 failed; phone 1527 passed, 3 failed (PCl5's and SF6's δ+ over an outer atom, ClF3's net label on a δ− tag).
- Alone, on the phone, after the last ring change: SF6 2 of 3 runs passed (the failing run's δ+ lay fully over a fluorine), PCl5 0 of 1 (2 px into a chlorine), ClF3 1 of 1. This is W-029, shipped open.
- Looked at by the session: `shots/phone-SF6-polar.png`, `shots/phone-ClF3-polar.png`, `shots/desktop-free-water.png` before the change.
- Not checked: a real phone (W-003), Safari's engine (W-012).

## 2026-11-18: the shapes quiz, the exercises and the board, all open (lead session)

Run in the worktree `chem-review-review` on the branch `lewis/review-modes`, on the tree that was pushed to main. The web build under test was made at e4c9516; the commits after it change check scripts and docs only. It was served on port 5220. The runs started late on 2026-11-17 and ended after midnight.

- `pnpm verify` exits 0: typecheck, lint, 987 unit tests in 19 files, `check-repo: ok`, and the production web build.
- Browser, real input (headless Chromium with a software renderer), one run at a time under the run's browser lock, 0 failed in each run counted here:
  - `check-browser.mjs`, all 20 guided molecules start to finish: 764 and 747 checks with touch at 390 x 844 (molecules 1 to 10, 11 to 20), 782 and 767 with a mouse at 1360 x 840. New in each run: a pick of "Molecular geometry" on step 5's model ends with that step, and step 6 draws every electron group and has no switch.
  - The extras: 315 with touch, 414 with a mouse. The key terms: 81 and 89. Home screen with three cards, opening each, the way back and saved progress: 152 and 154.
  - `check-board.mjs` (the switch between the two geometries, the two-atom models, turning the model): 162 with touch, 165 with a mouse.
  - `check-shapes.mjs` (the shapes quiz): 163 with touch, 180 with a mouse.
  - `check-exercise.mjs` (the exercises): 99 with touch, 99 with a mouse.
- Runs that failed on the way, and why:
  - Step 6 of SF6 with touch: the bond never answered and a tap timed out, in 2 runs of 4 on this build, and a few times in earlier builds. The check pressed a point 9 px clear of other atoms, inside the board's 10 to 12 px touch slack, so the press sometimes landed on a fluorine in front of sulfur (M-0020). With a 14 px margin SF6 passed 6 runs of 6 under a load average of 30 to 60, and then passed in both full runs above. The entry below this one blames an earlier failure of the same kind on the lead's scroll change: that was not proven (M-0013, corrected).
  - `check-board.mjs` with touch, inside the full batch: 71 passed and 67 failed. One failure was the check still expecting the switch's pick to outlast the model, which the lead changed on purpose (M-0017). The other 66 followed a tap that opened a key-term card, which then covered the controls. Load average 31. Run alone on the same build: 161 passed and that 1 failed, with no page error. After the expectation was corrected: 162 passed, 0 failed.
- Looked at by the lead, in screenshots: step 5 on a phone with four tabs, the back button and the name over the picks; the board builder's screenshots of the switch at both sizes and of HCl, N2, O2, IF and CN− lifted.
- Eleven independent review reports stand behind this tree. `HANDOFF.md` lists what they found and what is still open.
- The live site after the first push (8732a4d), checked against https://sam-t-g.github.io/chem-review: home screen and saved progress, 92 with a mouse and 90 with touch, 0 failed; one molecule start to finish with touch, 80, 0 failed; the extras with a mouse, 400 passed and 12 failed at a load average of 40 to 49, then 408 passed and 1 failed at 25. Every failure was a timing check of the 3D lift ("lift finished", "Flat drawing puts the model back on the board").
- Not checked: a real phone or tablet (W-003), Safari's engine (W-012). Where the switch stands on a phone was looked at for water only. The exercises' third fix round and the lead's last changes have had no second read.
- The machine was shared the whole time with other sessions' compiles and browser runs (load average 10 to 60 on 14 cores).

## 2026-11-17: the two geometry names, with the shapes quiz and the exercises closed (lead session)

Run in the worktree `chem-review-review` on the branch `lewis/review-modes`, on the tree that was pushed to main: the source at 8da9270, which holds main's af57d17 (the net dipole label). The web build under test was made from that source and served on port 5220.

- `pnpm verify` exits 0: typecheck, lint, 882 unit tests in 17 files, `check-repo: ok`, and the production web build.
- Browser, real input (headless Chromium with a software renderer), each run under the run's browser lock:
  - All 20 molecules start to finish. With touch at 390 x 844: 751 checks for molecules 1 to 10 and 731 for 11 to 20, 0 failed. With a mouse at 1360 x 840: 769 checks for molecules 1 to 10 and 751 for 11 to 20, 0 failed.
  - New in each run: the picks for the electron geometry hold the five electron geometries and the molecular geometries of that many groups (6 or 7 picks), the right pick is confirmed as "The electron geometry is ...", and every polar molecule's net dipole label is clear of the panels over the board (main's check).
  - The extras: 409 checks with a mouse and 311 with touch, 0 failed. New in them: water's electron geometry answered "bent" gets the card that says bent is a molecular geometry, lists all five electron geometries and never says "the molecular geometry"; the board rings oxygen's 4 groups; the second miss gives the rule; a two-atom molecule in free build reads "the molecular geometry is linear ... The electron geometry is given as linear too."
  - The key terms: 89 checks with a mouse and 81 with touch, 0 failed.
  - Home screen, opening the module, the way back and saved progress: 92 checks with a mouse and 90 with touch, 0 failed. The home screen shows one card and the module two tabs, because both parts are closed.
- Runs that failed on the way, and why:
  - Phone, molecules 11 to 20, on an earlier build: SF6, BrF5 and XeF4 failed "the electron geometry choices come fully into view". Seven picks took four rows, 220 px in a 221 px panel (measured in the page). With 6 groups the picks now add square planar alone.
  - Phone, molecules 11 to 20, on the next build: PCl5 and SF6 timed out on a tap in step 6. The lead's change to the panel's one-time scroll caused it (M-0013). The change was taken out and the run passed.
  - Both extras runs once failed 2 checks that still expected the old sentences. The check script was corrected.
  - "PCl5: lift finished" failed twice with a mouse (0.96 and 0.99) while two of the lead's own batches ran side by side by mistake: an earlier batch was not stopped, because an unquoted list of process ids is one word in zsh and `kill` refused it without a message. Run alone, the same run passed all 751.
- Looked at by the lead, in screenshots: water at step 5 on desktop with "Bent" marked wrong and its card; xenon difluoride at step 5 on a phone with its 7 picks in 3 rows inside the glow; hydrogen chloride in free build on the 3D model with both geometries "Linear" and "Bond angle: none (2 atoms)".
- Six independent reviews ran before this (chemistry, wording and code, for the quiz and exercises and then for the geometry names). `HANDOFF.md` lists what they found and what is not fixed.
- Not checked: a real phone or tablet (W-003), Safari's engine (W-012). `scripts/check-shapes.mjs` and `scripts/check-exercise.mjs` were not run on this tree, because both parts are closed; their unit tests are in the 882. On a phone the question line of step 5 scrolls out of the panel when the picks take three rows: seen in the screenshot, not fixed.
- The machine was shared the whole time: two fixers, one builder and another session of Sam's ran browser checks too (load average 13 to 25 on 14 cores).

## 2026-11-17: the net dipole label stays clear of the strip of checks on a phone (build session, team lewis)

Run in the main checkout on `main` at c8f14ad with the change uncommitted. Load average 23 to 29 on 14 cores the whole time (`uptime`), from other sessions' browser checks.

- `pnpm verify` exits 0: 455 unit tests, `check-repo: ok`, the production web build.
- Browser, real input, against that build on port 5210. The new check (`netTagClear`) passed everywhere it ran: each polar molecule in step 6 and free build water, at both sizes. It reads the label's box against `.mb-top`, `.mb-ledger` and `.mb-checkbar`.
  - All 20 molecules with touch at 390 x 844: 1197 passed, 8 failed, all of them drawing the bond arrows on PCl5 and XeF4. Those two alone: 58 and 66 checks, 0 failed.
  - All 20 with a mouse: 1257 passed, 2 failed ("lift finished" at 0.97 and 0.96). Alone, CH4 still failed at 0.99 once more. `setInsets` then stopped re-fitting the camera when only `clear` changes, and CH4 alone passed 62 checks.
  - The extras with touch: 267 passed, 0 failed. With a mouse: 351 passed, 1 failed ("Flat drawing puts the model back on the board", read 1.6 s after the press). The same run on the code before this change failed that check and one more (347 passed, 2 failed), so the miss is the load, not this change.
- Looked at by the session: `shots/phone-H2O-polar.png`, the label sits beside the arrowhead below the strip.
- Not checked: a real phone (W-003), Safari's engine (W-012), a full desktop run at normal load.

## 2026-11-17: free build shows electronegativity, each bond's ΔEN and the dipoles, with the key terms (build session, team lewis)

Run in the main checkout on the branch `lewis/key-terms`, on the working tree that holds both the key terms (D-0028) and the free build dipoles (D-0029), before the commit.

- `pnpm verify` exits 0: typecheck, lint, 455 unit tests in 11 files, `check-repo: ok`, and the production web build.
- Browser, real input (headless Chromium with a software renderer), against that build served on port 5210:
  - All 20 molecules start to finish with touch at 390 x 844: 1213 checks, 0 failed. With a mouse at 1360 x 840, run beside the phone run: 1249 passed and 1 failed (XeF4: the model was 0.96 of the way up where the check wants above 0.99). Run alone twice more: CH4 failed the same check at 0.97 while another session's browser checks were running on the machine (M-0007), then 1250 checks, 0 failed.
  - The extras: 349 checks with a mouse and 265 with touch, 0 failed, each run alone. Run side by side once, the desktop run failed "Flat drawing puts the model back on the board" one time and passed alone. Both misses are the 3D model's lift read before it finished, under the load of two runs.
  - The key terms: 79 checks with a mouse and 71 with touch, 0 failed.
  - Home screen, opening the module, the way back and saved progress: 79 checks with a mouse and 77 with touch, 0 failed.
- Looked at by the session that built it, in screenshots: free build water on the flat drawing (desktop) and on the 3D shape (desktop and phone). The arrows point at oxygen, δ+ and δ− sit on the right atoms, and the net dipole points out of oxygen away from the hydrogens.
- Other sessions ran browser checks from their own worktrees during these runs, so the machine was loaded (load average 20 to 34 on 14 cores).
- Not checked: a real phone or tablet (W-003), Safari's engine (W-012), and free build boards other than water in the browser (aluminum fluoride, ozone and ethane are covered by unit tests only).

## 2026-11-16: the glow and the hand, the strip of checks, one-move controls, aim points (build session, team lewis)

Run in the main checkout on the branch `lewis/prompts-and-checks`, on the working tree on top of 292b38b before it was committed. `pnpm verify` was run once more on that tree just before the commit and passed with the same numbers. The browser checks were not rerun after that.

- `pnpm verify` exits 0: typecheck, lint, 418 unit tests in 10 files, `check-repo: ok`, and the production web build.
- Browser, real input (headless Chromium with a software renderer), against that build served on port 5210:
  - All 20 molecules solved start to finish at 1360 x 840 with a mouse (1192 checks) and at 390 x 844 with touch (1152 checks), 0 failed. New in each run: the glow is on the control or the atoms the next action needs at every step, read from the page itself; the three checks are over the board from the place step on and end at "pass pass pass"; each atom shows its electron count in the place step; the label beside a bond's arrow names the atom it points at; the net dipole has its aim points, and every second polar molecule sets its net dipole with a tap on one.
  - The extras pass at both sizes (333 checks with a mouse, 252 with touch). New in them: a swipe across a bond cuts it and a swipe across bare board changes nothing; an atom carried to the Clear button comes off the board, and the button says so while the atom is carried; in free build an atom dropped on another is bonded to it; Clear from the 3D view and from step 7, and Undo after it putting the step, the view and the answers back; the hand acting out the first drag, and the atom it carries keeping its face.
  - Home screen, opening the module, the way back and saved progress pass at both sizes (76 checks with a mouse, 74 with touch).
- A second session read the new code and reported eight findings. `HANDOFF.md` lists them. All eight were acted on before these runs. The fixes have had no second read.
- Looked at by the session that built it, in screenshots at both sizes: the glow and the hand on a question, the hand acting out a bond, the strip in each state, the bin, the swipe's line, the aim points with their labels.
- Not checked: a real phone or tablet (W-003), Safari's engine (W-012), frame rate on a real device, and whether a student finds the hand's demonstration and the aim points clear. The hand's demonstration and the glow were seen as still frames, never at full speed.
- Reduced motion, one look on the development server with the browser's setting on, at the bond step of carbon dioxide: both atoms are ringed, the hand points at the outer atom and stays where it is, neither the hand's poke nor the glow's pulse runs, and the page reports no error. The full runs did not have that setting on.

## 2026-11-16: steps 6 and 7 with the dipoles drawn (build session, team lewis)

Run in the main checkout, on the working tree that was committed on top of 49d0d69 the same day.

- `pnpm verify` exits 0: typecheck, lint, 397 unit tests in 10 files, `check-repo: ok`, and the production web build.
- Browser, real input (headless Chromium with a software renderer), against that build served on port 5210. Every dipole arrow in these runs is drawn with real mouse or touch events, and the script works out where each arrow should point from the atoms' places on screen and the slides' electronegativities, never from the app:
  - All 20 molecules solved start to finish through step 7 at 1360 x 840 with a mouse (670 checks) and at 390 x 844 with touch (670 checks), 0 failed. Each polar bond's arrow and each of the 9 net dipoles is drawn.
  - The extras pass at both sizes (233 checks with a mouse, 184 with touch). New in them: an arrow drawn the wrong way round on C–O, an arrow drawn on the nonpolar C–H bond, a bond's arrow drawn on the flat drawing, a net dipole drawn the opposite way (the board redraws it within 12° of where it was drawn), a net dipole drawn while it points at the viewer (no try counted, a message, and the model turns back), and at desktop size the bond arrow and the net dipole from the keyboard on formaldehyde.
  - Home screen, opening the module, the way back and saved progress pass at both sizes (50 checks each).
- A second session read the new code and reported ten findings. `HANDOFF.md` lists them. All ten were acted on before these runs. The fixes themselves have had no second read.
- Not checked: a real phone or tablet (W-003), Safari's engine (W-012), frame rate, and whether 35° is the right tolerance for a student's hand. The check for turning the model drags on the empty corner of the board, which worked with a mouse and with touch in Chromium. It was not tried in another browser.
- Not checked here: the live site. The deploy came after this entry was written.

## 2026-11-13: the team structure (lead session)

Run before landing, on the branch `lead/team-structure` on top of commit a8f4cd9, in its own worktree with its own install. The landed commit holds the same files.

- `pnpm verify` exits 0: typecheck, lint, 341 unit tests in 9 files (the 284 on main, plus 57 for the repo checks), `check-repo: ok`, and the production web build. The build lists four static routes (index, lewis, the sitemap and not-found), so the rule files in `src/app/` are not picked up as screens.
- Browser, real input (Chromium), against this branch's build served on port 5211: home screen, opening the module, methane solved start to finish, the back button and saved progress pass at desktop size with a mouse and at phone size with touch (32 checks each). The rest of the browser checks were not run: this branch changes no file that goes into the app, and the build session is running them on the same commit (W-019).
- A fresh agent session was given one file to read, `src/chem/vsepr.ts`, and nothing else. The root `AGENTS.md` and `src/chem/AGENTS.md` arrived in its context without being opened, through the `CLAUDE.md` beside each, and it quoted rule C6 word for word. So in Claude Code a folder's rules load when a file in that folder is read. No other agent tool was tried.
- The same session then prepared for a task as team lewis using only the repo's own files: 15 files, 607 lines, and it answered seven questions about owners, reviewers, docs, checks, imports, a provisional decision and the handoff heading, each with a file and line. The ten points where it was slowed down are fixed.
- Two more review sessions read the first draft. One read the checker's code: 14 findings. Most are fixed with a new test. Two are fixed without one (git variables set by a hook, and tables in the docs that disagreed with `docs/ownership.json`). Three limits are written down in `docs/platform/verify.md` instead of fixed. The other read the wording and the facts in the docs: 30 findings, all acted on, among them eight decision records that credited Sam with details the build session chose.
- Not run in the main checkout: another session had uncommitted work there when this landed, so `pnpm verify` was not run in that folder.
- Those three reviews ran before the branch was moved onto a8f4cd9. Nothing written after them has had a second independent read: the fixes, three decision records (D-0018 to D-0020), two mistake entries, and the updates to the look, wrong-answer, hosting and roadmap docs.
- Not run: the CI workflow. It runs for the first time on the first push that includes it (W-012).

## 2026-11-13: the redesign, commit a8f4cd9 (build session)

Moved here from the README as the build session wrote it for commit a8f4cd9. A line dated 2026-11-12 was checked on the build before the redesign. The lead session did not rerun any of this except where its own entry above says so.

- `pnpm verify`: typecheck, 284 unit tests, production web build. `pnpm lint` is clean, and `expo-doctor` passes 20 of 20 checks.
- **Unit tests** cover the bonding rules, the reference structure for 31 species, the checker, the shape table, the repulsion model (every shape settles into the textbook arrangement), the flat layout, the step flow in the store, and the guide's wording (including a scan of every sentence for banned phrasing). One test solves all 20 problems using only the hints the app gives, and another checks that every hinted move is one the board accepts. Every claim a wrong-answer card makes is checked against every problem it can appear in.
- **Browser, real input (Chromium), against the GitHub Pages build served from `/chem-review`:** home screen, opening the module, methane solved start to finish, the back button and saved progress pass at 1360 x 840 with a mouse and at 390 x 844 with touch (32 checks each).
- **Browser, the rest, run against the live site on 2026-11-13** (https://sam-t-g.github.io/chem-review/, which serves this commit; `MB_URL` set to that address for `scripts/check-browser.mjs`): all 20 molecules solved start to finish at 1360 x 840 with a mouse and at 390 x 844 with touch (274 checks each); the wrong-answer, hint, refused-move, undo, keyboard and free-build checks (134 on desktop, 128 on phone); and the home-screen checks again at both sizes (32 each). Every check passed. This closes W-019.
- **Safari's engine (2026-11-12, before the changes listed under iOS below):** the module loads and draws correctly in Playwright's WebKit. The real-input checks have not been run there.
- **iOS (2026-11-12, before the new faces, the wrong-answer cards and the text transitions):** the app runs in the iPhone 17 Pro simulator (iOS 27) through Expo Go. The home screen is native UI (the four atoms, the fonts and the card all draw), and the Lewis module loads inside it with the 3D board drawing. Nothing was tapped or dragged in the simulator, so touch on iOS is not checked.
- **Looked at, not measured:** the motion. Screenshots at both sizes were reviewed for every guided molecule's flat and 3D view, the count step, a wrong answer with a hint, the picker and free build. The text transitions and the rings on the board were reviewed as frames frozen at set moments, never at full speed. No frame rate was measured, and the browser checks run on a software renderer, so they say nothing about speed on a real phone.
- A read-only code review reported 15 defects in the first version; all 15 are fixed. Twelve have an automated test. Three do not: a mouse release that never reaches the page, freeing GPU objects when the board is rebuilt, and one sentence in free build that printed the wrong electron count.
