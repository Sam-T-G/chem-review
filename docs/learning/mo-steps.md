# The MO module: lessons and steps

Not on main yet: the MO module is being built (W-030), and this doc fills in as each package lands. Until then the plan on Sam's machine is the source: `~/Documents/Claude/chem-review-mo-2026-11-25/plan/` (the ladder in `A-ladder/`, the guided screens in `B-guided/`, practice and the map in `C-practice/`).

## What this doc will hold

- The lessons in order, the one new step each lesson adds, and when a lesson counts as known (D-0045).
- The guided steps for one species (count, pick the diagram, fill, bond order, unpaired electrons and magnetism, write the configuration, compare a series), and what a student sees in each (D-0046).
- Practice, the key terms and the lesson map (D-0047).
- The wrong ideas each step answers go in `docs/learning/wrong-answers.md`, beside the Lewis ones.
- The course conventions the steps follow are D-0041. The chemistry sources are in `docs/chemistry/sources.md`.

## Foundations: L0 to L2, L6, and the screens around L3 and L4 (M-FOUND, W4b)

Built in `src/modules/mo/foundations/`; the rules are in `src/modules/mo/actions.ts`'s M-FOUND section. Plan source: `A-ladder/foundations.md` §4.

- L0 Ready check runs three item sets in this order: boxes (carbon worked, nitrogen faded, oxygen then B to Ne), valence (oxygen with its boxes, then H to Ne one atom at a time, helium or lithium first), shapes (pick the p orbital and how many orbitals one p is, then which p points along the line between two nuclei). Each set closes on 2 clean in a row; L0 is known when all three close.
- L1 In phase or out of phase: two wave predictions (F1-1, F1-2) and bringing two hydrogen atoms together (F1-3) as the worked part; same sign, flipped sign and "two in, two out" with a label sort (F1-4 to F1-6) as the faded part; bonding or antibonding pictures, with the node tap on antibonding ones (F1-I), 4 clean in a row with both kinds.
- L2 The 1s diagram: place σ1s and σ*1s, read the diagram, count H2 (worked on H2); count He2 and label its orbitals (faded); rounds of three item kinds, 2 clean rounds (independent).
- L3's faded He2 opens with the prediction "do two helium atoms make He2?" (F2-5); the fill then starts with the app's two σ1s electrons. L4 opens with H2 beside He2 (F2-6).
- L6 Two ways p orbitals combine: end to end and side by side, each predicted, flipped and predicted again (F1-P1, F1-P2), then the six combinations fill the energy column (H4); the S20 three (F1-P3); pictures and counts (independent). The six-orbital count comes only after the per-atom count is answered clean (ladder A-18, M-0015).
- A miss brings an item back after one other item when it was a first try or a first-pick-final pick, and after three when the answer was handed over on a third try (ladder §2.3, lead ruling Q9). A returning item opens fresh, with nothing from the last try on screen.
- Card pictures: the count picture ("each brings ...") shows from try 2 on, on F2-3's and F2-L's count cards only; the fill-order picture names its boxes 1s, 2s and 2p. A student number of 1 reads "1 electron" (learning review round 2).
- While F2-L's or F2-I's label question is open the diagram's own σ1s and σ*1s names are off the board. F1-6's count is asked over one mask that covers both pictures.
- Every first-pick-final choice is committed as a pill and judged once. A label with two places is placed on its first wrong drop (wrong-ideas.md §1.4); this replaces foundations.md F2-L's "third miss places both".

## L7's hold item and L10's compare items (DEMO-ITEMS)

Built in `src/modules/mo/foundations/items.ts` as two foundations screens inside the guided ladder; the rules are in `actions.ts` (`screensOf`, `partsOf`, `FOUND_JUDGES`). Plan source: `A-ladder/ladder.md` L7 "Hold item" and L10 step 5.

- L7, independent phase: "Does Be2+ hold together? Does Be2?" shows both filled diagrams side by side, with "Holds together" and "Doesn't hold together" under each. Be2+ is asked first, then Be2. Each first pick is final and becomes a pill under its diagram. A right pick gets its line ("... bond order is ½ and it holds together"); a wrong one gets the whole card at once: W-MO-71 for Be2+ "Doesn't hold together", W-MO-32 for Be2 "Holds together". The item covers its coverage kind and leaves the G1 and G3 streak alone.
- L10, independent phase: for N2, F2 and O2, "Do the Lewis structure and the MO diagram agree about unpaired electrons?" shows the Lewis structure (from the Lewis engine) beside the filled MO diagram. "They agree" or "They don't agree", first pick final, as the pick pill. N2 and F2 agree; O2 does not. A miss resets L10's one-pass streak.
- Neither screen labels a bond order or an unpaired count; the student reads them off the drawn electrons and dots.


## Test-outs and the independent round (M-PLAYFIX)

- L10's "I've done this before" and its Practice again open O2 first in the independent phase, with no Lewis warm-up prediction, then the three compare items. That is L10's one-pass gate, and the same evidence placement probe P3 gives L10 (ladder §5). A miss in "I've done this before" drops to the lesson from its start, as every test-out does; Practice again keeps going in the independent phase (M-0037).
- A spiral entry is a species from an earlier lesson's pool that is not in the lesson's own independent pool (ladder §2.4 layer 2): L4's are H2 and H2⁺, L5's the same. When every other pool entry is waiting to come back, Next opens the one with the shortest wait, so Next never shows the finished entry again (M-0038).
## Practice (M-PRACTICE, W5)

Built in `src/modules/mo/practice/` (`practice/AGENTS.md`). Plan source: `C-practice/practice.md`; the tab's rows and holds `C-practice/terms-and-nav.md` §3 and §9.4.

- The Practice tab opens after L4 and lists Exercise sheets, Compare a series (after L13) and Quiz, each with its count. Everything asked comes from finished lessons; a "Practice everything" switch lifts the holds for this visit.
- Exercise sheets: six sets, each opening with its lesson (L5, L7, L8, L10, L12, L12). One species per sheet, up to seven parts: valence electrons, the diagram (filled in before L9; two choices on Li2, Be2, Be2+ and C2 4+), the fill on the guided board, bond order, the unpaired count then paramagnetic or diamagnetic (first pick final), the MO configuration (from L11), adding or taking an electron (from L12, ion sheets and O2, N2, C2). Part 2 waits for part 1; the fill for part 2 (part 1 when part 2 is filled in); parts 5 and 6 for the fill; part 7 for the fill and the bond order; part 4 never waits.
- Tries: a number 3, a three-way pick 2, a two-way pick 1; the answer comes only on the last try, with its reason. Every wrong answer shows the catalog's card for the idea the engine names (practice's own card where the catalog has no face), with a count picture on part 1 and an order-free two-box picture on part 4. Every right answer shows its why-line. After two missed parts on one lesson's skill in a visit, the card offers that lesson.
- A sheet finished clean is saved as `x:<moKey>`, one with a missed part as `xm:<moKey>`; a missed sheet comes back after 3 others, and on a later visit first, one every 3. After a missed part the next sheet is the closest contrast (the other diagram, the other of B2 and C2, a half bond order, the other kind of orbital).
- The quiz: cards for each open row first, then questions of 14 kinds until each row is known: 2 first-try questions in a row of two different kinds (DECISIONS Q49's default). Rows come back on D-0034's schedule; a new kind's first 2 questions come back to back; the other diagram order is preferred after one; contrast pairs follow each other; on a return visit the first 2 and then 1 in 5 questions come from known rows (Q50's default). A known row is saved as `q:<row>`.
- Series sheets: each card's bond order, then the rank (ties in either order), then the most stable and, where one member has the lowest bond order above 0, the longest bond ("Of the ones that form a bond, ..." on C2, C2 2+, C2 4+, Q29's default). Saved as `xs:<id>`.
## Every right answer says why (M-RIGHT)

Sam, 2026-11-30: a right answer showed only Next. Now every judged answer, and every part judged on its own, shows one line that says how the answer is built, never praise. Most lines are the reviewed draft's rows. The asks that had none take a reviewed "answer" row where that row already says how the answer is built (G1a: the F0-4 row of its element; F0-1 and F0-1i: `w.f0-1.answer.<atom>`; F0-3: `w.f0-3.q1.answer`; F2-2 q2, F2-3, F2-L's count, F2-I's tap and count; L6's p pair: the F1-P reveal for that pair), and the rest take new rows in `words.ts` (`w.right.*`, M-RIGHT section: G4.1 per level, G4.2, G5's level counts, G3c per electron, F0-3i along and across, F1-6's four labels, F1-I's antibonding pick, F2-2 q1, F2-L's labels, F2-6's four counts, L6's two counts). The new rows wait on learning's review (`NEEDS_REVIEW`). `rightWhy` (`ui/panel.ts`) and `whyOf` (`foundations/panel.ts`) pick the line; `tests/mo-words.test.ts` (M-RIGHT) runs both over every lesson, phase, pool entry, sub-step, screen, part and setup, and fails on a missing line, an unfilled slot or praise.
## Free build (M-FREE, W5)

Built in `src/modules/mo/free/` (the part and its pure half `model.ts`); the store moves are `pickFree` and `freeFillSteps` in `actions.ts`'s M-FREE section. Plan source: `B-guided/board-and-sim.md` §10, §9.1, §9.2, §5.1; `C-practice/terms-and-nav.md` §9.4; the lead's fix round 1 rulings (2026-11-30).

- The tab opens after L3. Every species the engine's `inCoreScope` accepts can be built: H to Ne, charges 2− to 2+, and C2 4+ (45 species). H2 2+ and Li2 2+ (no electrons to place) and He2 1−, Ne2 1− (more electrons than the diagram holds) are refused at the charge stepper with their lines.
- Free build never shows an answer that a lesson the student hasn't finished asks (`READS` in `free/model.ts`, read from each lesson's questions): bond order, its tally, bond sticks and the bond order 0 line after L4; the unpaired count, magnetism and the magnet after L5; which order a period 2 species uses, and the what-if switch, after L9; the MO configuration after L11.
- What opens when: H and He after L3, Li and Be after L7, B, C and N after L8, F and Ne after L9, O2 after L10 with F2 2+ (its 12 electrons on oxygen's order show O2's result), and the ions L12 compares (its pool: O2's four ions, N2+, N2−, N2 2−, C2+, C2 2−, F2+, F2−) after L12. A locked element or charge shakes and says which lesson opens it, with a Go to Lesson button; the stepper passes over a locked charge to the next open one and says why.
- The student fills by hand (the board's taps, drags and keys) or with Fill for me: the electrons go on one at a time in filling order, each level's order number pops on its first electron, and the levels hop once at the end; the electrons stay movable. A charge change keeps the electrons that still fit and takes the extra ones off from the top: each leaves for the charge with a ghost outline where it sat; an added one drops from the charge into the bank.
- Nothing is judged right or wrong. A board that is not the species' ground state shows its placed count and what breaks a filling rule, and no bond order, magnetism or configuration. Bond order 0 gets no magnetism chip, line or magnet (Q36). Within one element the pair view's distance follows bond order, under "Not to scale" (Q37). The what-if order (after L9) reads what the species would be on that diagram.
- The only refused moves are the board's: a third electron in one orbital and an electron past the species' count, each with its line, which goes when the species changes or Fill for me starts.

## The extra lessons X1 and X2 (M-EXTRAS)

Built after the core (DECISIONS Q57) as foundations screens inside the guided ladder: `src/modules/mo/foundations/extras.ts` and `extras-panel.ts`, the rules in `actions.ts` (M-EXTRAS section), the chemistry in `src/chem/mo-ext.ts`. Plan source: `A-ladder/ladder.md` MO-X1 and MO-X2, `wrong-ideas.md` W-MO-51 to W-MO-60, `final/SOURCES-2026-11-30.md` §Q57 with the lead's rulings of 2026-11-30. On the map they are "Extra 1" and "Extra 2" under "Extra topics, if your class covers them", after Lesson 14; they never take Up next and never gate the module.

- X1, CN⁻ worked: four moves by Next (carbon's 2s and 2p move up and nitrogen's down, with the electronegativities 2.5 and 3.0; the count 4 + 5 + 1 = 10; the fill in N2's order; 3σ marked HOMO), then the LUMO by a tap on a level. CN⁻'s levels carry the slide's labels 2σ, 2σ*, 1π, 3σ, 1π*, 3σ*.
- X1, CN⁻ on its own: which atom's orbitals sit higher (two choices, first pick final; the sides stay level until it is answered), the count, the app's fill (CN⁻'s order can't be predicted, S30), the HOMO, the LUMO.
- X1, N2 (faded), F2 and C2: every guided step they have (G2 filled in), then the HOMO and the LUMO on their own filled diagram. N2's prompt hands back the smaller question ("Start at the top ... and go down"). The pool is closed-shell (O2 and B2 out). The gate: 2 clean HOMO-and-LUMO entries in a row, CN⁻ and a molecule of one element among them.
- X2, ozone, one entry per pass: the two Lewis structures, the three π pictures onto the three levels by their nodes (drag, or tap then tap; Check), the π count (4), the fill (tap a level to add; 2, 2, 0), which level is nonbonding (the level names show once it is answered), where its pair sits (split between the end oxygens), and each O–O bond order (1½, the stepper moves by ½). The gate: one pass with every part right on the first try, twice.
- Every wrong answer gets a three-part card (what the answer is, why it doesn't fit, the question handed back smaller) and the answer on the answer try; a right answer gets its why-line, and the next question waits for the line plus a read pause. The HOMO and LUMO key-term cards use H2 and Li2 as examples (closed-shell).
