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
