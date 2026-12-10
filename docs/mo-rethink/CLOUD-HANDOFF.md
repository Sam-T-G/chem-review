# MO rethink: lead handoff for a cloud session (2026-12-10)

Written by the local lead session when Sam moved the work to the cloud. It carries what the local agents knew and the cloud does not: Sam's rulings, his voice and app-design rules (kept on his machine in `~/.claude`), the state of every agent and branch, and the traps in the check tooling. Read this, then [DIRECTION.md](DIRECTION.md), then the top entries of `HANDOFF.md`.

## 1. Where things stand

| What | State |
|---|---|
| Live site | https://sam-t-g.github.io/chem-review, built from `main` at 88f8b74 (`pnpm pages:deploy`, gh-pages branch). The MO card is open on the home screen |
| `main` | 88f8b74. W6 landed (8b73d89), the shell check fix (7f575e8), F2-6 short-phone fix (c4b0727), H3.forms spoken-line fix (88f8b74). `pnpm verify` 3530/0 there |
| Tags (rollback points) | `night-1209-38-w6-pre/post`, `night-1209-39-f26-pre/post`, `night-1209-40-h3-pre/post`, all pushed |
| Release matrix on the live code (ae48bde + two fixes) | Every `check-mo` mode green or failing only the rows the pre-W6 base (e26f731) also fails: desktop 33/0, phone 124/0, guided 748/0, right 1005/0, predict 73/0, still 230/0, lite 30/0, terms 226/0, map 741/0, 3d desktop 439/0, 3d phone 427/0, practice 755/0, free 665/0, extras-x 669/0, found-w6 584/0, check-mo-demo 390x664 and 1360x840 Full 60/0 each. Shell `check-browser` phone 176/0, desktop 178/0 on the live site |
| Redesign direction | Approved by Sam 2026-12-09: [DIRECTION.md](DIRECTION.md) (his answers are in its last section). Mockup: [mock/index.html](mock/index.html) (open it in a browser; Full / Lite / Still buttons), stills `mock/shot*-still.png` |
| R1 (kit stage) | Code done, committed as work in progress on branch `rethink/r1` (this branch). Not merged. See §3 |
| R2, R3, R4 | Not started. They branch from R1 once it lands |

Sam's standing instruction (2026-12-10): "keep going, deploy the redesign when it's all green". So once R1 to R4 are merged and the full matrix and `pnpm verify` are green, push to `main` and run `pnpm pages:deploy`, then check the live site. That go-ahead covers this redesign only (R9 still holds for anything else).

## 2. Every agent, and where it stopped

All local agents and runs were stopped on 2026-12-10 at Sam's request. None is running.

| Agent | Branch / worktree (local only) | Where it stopped |
|---|---|---|
| R1 kit stage | `rethink/r1` (pushed) | Finished the work; stopped while re-running 2 desktop Lewis checks that had been starved by machine load (§3) |
| Design direction | `rethink/direction` (local, no code) | Done. DIRECTION.md, the mock and 338 screenshots (screenshots stay local; `capture.mjs` in the local plan folder retakes them, and DIRECTION.md names each shot it cites) |
| F2-6 fixer | `fix/f2-6` | Done and merged (c4b0727) |
| H3.forms fixer | `fix/h3-forms` | Done and merged (88f8b74) |
| W6 builders and fixers | `w6/*` | Done and merged (8b73d89) |

The local worktrees (`chem-review-mo-hooks`, `chem-review-r1`, `chem-review-fix-f26`, `chem-review-mo-design`, `chem-review-w6-*`) are not reachable from the cloud. Everything needed is on GitHub: `main`, `rethink/r1` and the tags.

## 3. R1: what is done and what is left

Done (details in the 2026-12-10 design entry of `HANDOFF.md` and in `docs/verified.md`):
- The Lewis panel, head, rail, title, scroll, foot, ledger, tiles and check bar rules and their keyframes moved from `src/modules/lewis/styles.css` to `src/kit/kit.css` as `.kit` rules with the same names.
- `src/kit/tray.ts` plus `.mb-tray3d` rules: the Lewis 3D tray in CSS, an atom view (tilt 0.34 rad, scale 0.9) and a diagram view (transform `none`).
- `src/kit/sky.ts`: `skyHtml({ page: true })` paints the page gradient; `.kit.fx-still` stops the clouds and hides the bubbles.
- Tokens `skyDeep`, `traySlab`, `trayRim`, `trayFloor`, `trayDot`, `trayShade`, and `motion.t.pivot` 1250.
- Proof Lewis is unchanged: `check-ghost` before 197/0 and after 197/0 with `diff` 0 differences; snap-dom before and after match except the pointing hand's on/off at one desktop screen (a timing difference, every box and computed style equal); screenshots of `/lewis`, `/shapes`, `/exercises` byte-identical at desktop and 390x844. `check-board` 165/0 and 162/0, `check-exercise` 99/0 twice, `check-shapes` phone 163/0, `check-browser` phone 1530/0, `check-mo` desktop 33/0 and phone 217/0. `pnpm verify` on this branch: 3552 tests pass.

Left before R1 lands:
1. Re-run `check-shapes desktop` and `check-browser.mjs desktop` on R1 once each, alone on the machine. Under load they failed 2 rows (shapes q13 scrollIntoView timeout; XeF4 δ+ tag 6 px over an atom on the turning model). The same checks on c4b0727 passed 195/0 and 1568/0. If they fail again only on load, compare against a base run at the same moment.
2. Land R1 on `main` with tags (`land.mjs`, §6), then branch R2, R3, R4 from it.

R1's asks for the next packages: R2 mounts the tray and sky, adds Lite's sky pause through `motion.ts`'s wind-down, and measures the mounted tray's taper against a Lewis screenshot (`farNearRatio` computes 0.880; DIRECTION says 0.875 was measured).

## 4. Next: R2, R3, R4 and the release

Follow DIRECTION.md §6. In short:
- R2 Stage and camera (`ui/mount.ts`, `ui/director.ts`, `ui/shots.ts`, `timing.ts`, `src/kit/shot.ts`, `src/kit/motion.ts`): sky, floating top bar with tabs, the tray frame, the panel card; the pivot between atom view and diagram view; the push-in (1.1 with tilt on desktop, 1.05 on phones per Sam); identity transform whenever a cue target is live.
- R3 Board (`diagram/*`): diagram centered and scaled to the tray, electrons 28 to 30 px and solid for app-placed ones too, atoms at the top of their AO columns, the bond payoff and magnet on the board.
- R4 Panel and screens (`ui/panel.ts`, `map/*`, `foundations/*`, `practice/*`, `free/*`): the Lewis head, rail, title and pinned foot on every MO screen; the map on the tray; the tab bar (Lessons, Waves, Free build, Practice).
- Run R2, R3 and R4 in parallel (at most 4 builders at once), each in its own worktree and branch, each editing only its own files and its own marked section of shared files (`mo.css`, `scripts/check-mo.mjs`, `HANDOFF.md`).
- The lead merges R2, R3, R4 in that order, runs the full matrix (`pnpm check:changed --release` prints it) and `check-mo-demo` desktop and phone in Full and Still, looks at screenshots, then deploys.

Changed check expectations this direction needs (Sam approved them through his answers; each changed row gets a comment citing "Sam's answers" in DIRECTION.md): the desktop pitch table (`tests/mo-diagram.test.ts`, `docs/design/look-and-motion.md`), the push-in rows (`check-mo.mjs` near lines 751, 776, 780), and the 63 px top bar the 3D sheet rows use (re-measure, cite the measurement). Nothing else may be loosened.

## 5. Sam's rulings and standing rules

From Sam, word for word, with dates:
- 2026-12-09: "work overnight to finalize everything ... until final product is pushed and working and live" (done: W6 is live).
- 2026-12-09: "Deploy now, redesign after" and design scope "Full rethink".
- 2026-12-09 direction answers: board "Tilt + turn (Recommended)"; payoffs "On the board (Recommended)"; app-placed electrons "Solid like the student's (Recommended)"; phone camera "Turn + small zoom".
- 2026-12-10: "keep going, deploy the redesign when it's all green".
- Lead calls Sam was not asked (change them if he objects): step titles G4 to G7 reuse the rail names; the map-to-lesson camera dive (~1 s); the tab bar; palette stays on today's tokens.

Standing rules (from `AGENTS.md` and Sam's earlier instructions):
- `SHOW_3D` stays `false` until Sam looks at it on his phone.
- R12: never delete, skip or loosen a test or a check. A changed expectation needs Sam's approval and a comment citing it.
- R14: no commit trailers or PR lines that name an AI.
- Agents never write in another session's checkout; each builder works in its own worktree. Never a bare `git stash`.
- Never scope or defer work by effort or time. Scope by risk, verification burden, and what needs Sam's judgment or a real phone.
- Done means `pnpm verify` exits 0, the browser checks at both sizes, and you looked at the screens yourself.

## 6. Landing and checking (how the local lead did it)

- Land a branch: tag `night-<date>-<n>-<name>-pre`, `node scripts/land.mjs <branch>` (merge-tree check), `git merge --squash <branch>` and commit, tag `-post`, `node scripts/land.mjs <branch> --after` (same-tree check). Push the tags with the commit.
- Deploy: from a clean checkout of the commit, `pnpm pages:deploy`. Then wait until the live `index.html` names the same `_expo/static/js/web/entry-*.js` as `dist-pages/index.html`, and run `MB_URL=https://sam-t-g.github.io/chem-review node scripts/lib/browser.mjs --locked node scripts/check-browser.mjs phone shell` (and desktop).
- A failing row counts as new only if the base build passes it. Run the same mode on the previous build and diff the FAIL lines with the numbers in brackets stripped.
- Rows that also fail on the base (known, not caused by W6 or R1): extras m6 head-slot rows at G4.1 and G5.2 (320x568, 844x340 Full); found and found-items L7-hold at 844x340; land item 9 at 375x548 Still; motion idle and the H-BOND flake; shots H6.leave in Still and H5.swap at 1360x840; Lewis phone W-029 δ tags; ghost's 390x664 free-build path ("2 atoms after three drags").

## 7. Traps in the check tooling (learned the hard way)

- The browser lock defaults to `~/Documents/Claude/chem-review-review-modes-2026-11-17/browser.lock`. On another machine set `MB_LOCK_PATH`. Run every browser check through `node scripts/lib/browser.mjs --locked <command>`.
- The lock's default run limit is 45 min (`MB_LOCK_RUN_MS` raises it). Long modes (`right` at all sizes, `found`, full `check-browser desktop`) need a higher limit or a run per size.
- Solo runs (motion, map, 3d, land, ghost and snapshot takes, evidence) wait for every slot. A long non-solo run starves them.
- To stop a batch of checks, stop its whole process group. Killing only the driver script left a `check-mo motion` child holding all 4 slots for nearly two hours. After a hard kill the dead owner's slot folders stayed, and the waiting runs did not clear them; they had to be removed by hand once the owner's pid was confirmed dead.
- At a load average far above the core count, timing rows (shapes scroll, 3D tags, shot beats) fail. Re-run them alone before calling them real.
- `check-mo shots` compares a shot's first frame with frames inside it. A change that writes text one frame later (as W6-C's spoken line did) shows up as an early payoff on phones only, because touch presses release within one frame.

## 8. Open debt after the release (not part of the rethink unless it touches the same code)

- Kit skip-tap (W6 code review 3): the fix that ate the click of a control that moves on was reverted (ae48bde) because it ate G5.1's second quick mark tap. Needs a narrower fix: eat the click only on controls that move on.
- Kit burst bubbles (W6 major 14): the painter's leave bursts draw over the whole page.
- W6-L11, RW1/RW3 (the S2 fallback; phones' guided steps use the old panel for some right-answer moments).
- GD11 item 9, WF chip cases; the tab bar item W6-L21 (the rethink's tab bar covers it).
- FD7, FD4, FD12b, FD16b, FD6, FD15, L09 (foundations details).
- Check tooling: MF1, FD17, GD10, 3R7/3R11, 3R8/D9, W6-L36, D16, 3R9.
- A shorter home card summary for MO (Sam to pick).
- Learning team to confirm D15 and FD4's turned-copy signs.
- The design agent flagged three defects to recheck in a clean run: a blank phone panel on the ready check's first screen, a shrunken copy of the wave rows stuck in a corner on F1-4, and a stray "π2p" label during the bond-order film.
- Sam's own asks: the `SHOW_3D` phone look, the real-device items, and the D-0037 branch.

## 9. Sam's voice and app-design rules (from his machine)

These live in Sam's `~/.claude` folder, which the cloud does not have. Apply them to every word a student or Sam reads (on-screen copy, docs, commit messages) and to every screen.

Voice:
- No em dashes inside sentences. Use periods, colons, semicolons, parens, or "and".
- Plain, direct, casual words, the way Sam would say it to a classmate. No jargon a first-semester student wouldn't say; define a needed term once in plain words.
- Never: clever definitions ("the X that does Y"), slogans or fragment chants, personification, idioms, teasers, standalone transition sentences, "not only X but Y", "X, not Y" pivots, analogies, trailing "X is what I want to..." clauses, or an object or idea doing something profound. Make the person or the literal action the subject.
- None of the AI-tell words that DOC7 in `docs/AGENTS.md` lists (`pnpm check:repo` fails on them).
- UI copy says what happens. Never narrate the interface ("the panel shows...", "each button builds..."); cut such lines.
- Every detail says what was done, how, and why it matters, for a reader who has never seen the work. Never invent a specific; use a real one or `[TBD]`.
- Quotes stay word for word. The repo's own copy rules are DOC7 in `docs/AGENTS.md`.

Learning-app design (Sam's corrections on Chem Review and his other apps):
- Wrong answers teach: name what the student's answer actually is, say why it doesn't answer the question, then hand the question back in a smaller form. Explain in words how a number is built, show it, then the arithmetic. Hold the answer back until a later try.
- Predict before reveal: while a prediction is open, freeze anything that moves on its own and mask every readout that carries the answer; lift the masks at the reveal.
- Key terms open a card (meaning, example, picture, one clarification) on every screen they appear on, and a card never gives away what the screen asks.
- Every prompt has one visible target (a glow plus a pointing hand acting out the gesture), one short how-to line per gesture, and the counts stay on screen in every step. On a phone, measure what each persistent element costs the board.
- Lively by default: idle motion (bob, blink, glow, drift; all off under reduced motion and in Still), elements that react to touch, strong feedback at key moments, chunky controls. Characters have simple solid tall eyes. Text changes animate only on the part that changed. The words stay plain.
- Labels name the thing ("σ2p", "Bonding electrons"), never "it".
- Verify with real input only: find the control's center, check `document.elementFromPoint` lands in it, press through the DevTools protocol, and check the state changed. Never `.click()` or `.focus()` from script.

## 10. What stays on Sam's machine

The full MO plan folder (`~/Documents/Claude/chem-review-mo-2026-11-25/plan/`: ladders, reviews, W6 lists, the overnight build log) and the 338 design screenshots stayed local because this repo is public. This handoff summarizes what the next steps need from them. If a cloud agent needs a specific plan file, ask Sam to add it.
