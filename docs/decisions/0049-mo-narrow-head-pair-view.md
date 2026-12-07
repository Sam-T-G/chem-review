# D-0049: In an MO phone head under 330 px wide, the pair view keeps the size set at the Next into G5

- Status: accepted
- Date: 2026-12-06
- Decided by: Lead (the MO build's coordinator), ruling on the conflict M-SRC's fix round 2 reported
- Teams: mo, design

## Context
The MO guided panel's phone head holds the formula, the pair view, the magnet's room (kept from the Next into G5 on a species that will show the magnet), the step rail and the streak marks in one row. The lead's ruling 3 for M-SRC fix round 2 (2026-12-06) required every streak mark to stay whole inside the head at 390 x 664, 375 x 548, 320 x 568 and 844 x 340. In a head under 330 px wide (320 x 568, 844 x 340: 288 and 268 px) those pieces do not fit beside a pair view at d = 30, so M-SRC let the pair view's slot give up width first, down to 64 px, which puts d at 21 to 28 there.

That broke land item 1 (`scripts/check-mo-guided.mjs`), which asserts d = 30 on a phone after the magnet. Item 1 comes from the plan's PM item 1 (the plan's final/PM-2026-11-28-mguided.md, on Sam's machine), whose purpose is that the magnet never remounts the head's pair view at a smaller size.

Options: keep d = 30 everywhere and let streak marks clip (against ruling 3); give up a rail dot (against land item 8); or keep the slot's size fixed from the Next into G5 so it never changes while the magnet arrives (PM item 1's intent) and let it be smaller in a narrow head.

## Decision
PM item 1's intent is that the phone head's pair view never shrinks while the magnet arrives.

- In a head under 330 px wide (its content box; 320 x 568 and 844 x 340), land item 1 accepts the slot size set at the Next into G5, with d of at least 21, and asserts that d does not change from the Next into G5 through the magnet's arrival and settle, sampled across that span.
- At 330 px and wider, item 1 keeps d = 30 unchanged.

## Consequences
- `scripts/check-mo-guided.mjs` land item 1 has the narrow-head row (`item1Narrow`), red on 5981b73's build (the head re-inflates mid-G5, so the sampled d changes) and green on M-SRC's.
- The head rule this rests on is written in the plan's B-guided/steps-g4-g7.md §2.2 rule 6 and design/DESIGN-SPEC.md §6.1 rule 6, and built in `src/modules/mo/mo.css` (the M-SRC fix round 2 block, a container query on the head).
- Open, for W6: at 844 x 340 the pair view sits partly under the panel's top edge after the right line scrolls in.
