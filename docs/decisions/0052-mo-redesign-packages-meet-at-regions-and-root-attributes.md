# D-0052: The MO redesign's packages R2, R3 and R4 meet at the region boxes and at two root attributes

- Status: provisional
- Date: 2026-12-10
- Decided by: Lead (cloud session), reading `docs/mo-rethink/DIRECTION.md` §6. Sam has not confirmed it; it is an agent's reading of how to split his approved direction.
- Teams: mo, design

## Context
Sam approved the MO redesign on 2026-12-09 (`docs/mo-rethink/DIRECTION.md`, "Sam's answers") and asked on 2026-12-10 for its three remaining packages to be built at the same time:

> Build R2 (stage and camera), R3 (board) and R4 (panel and screens) in parallel per DIRECTION.md §6. Each runs in its own worktree and branch, edits only its own files and marked sections

DIRECTION §6 names each package's files but not how they meet. Three things cross the files: the panel (R2 builds the card, but `ui/panel.ts` paints the whole `panel` region through the painter, so slots that R2 puts inside it would be painted over), the camera (R2 owns the pivot and push-in, but R3's board and R4's screens draw what the atom view shows), and the bond payoff (R2 owns the beat table, R3 draws the board half). `plug.ts` is frozen at W4a, so a new camera call on `PartCtx` would need the lead and would leave R3 and R4 building against code they cannot see.

## Decision
- R2 owns the root markup in `src/modules/mo/ui/mount.ts` (the page sky, the floating top bar with the tab switch, the kit tray around the `board` and `screen` hosts) and the placement of every region box in its `mo.css` section. It paints nothing inside `panel`, `ledger`, `checks` or `dock`.
- R3 owns everything inside the `board` host and the dock's content. R4 owns everything inside `panel`, `ledger`, `checks` and the `screen` host.
- The camera talks through the root: R2 writes `data-mo-camera` (`atom` or `diagram`) and `data-mo-pivot="on"` from the store's state; R3 and R4 read them. R2 is the one writer of the push-in on `.mo .mo-stage`, through the director, for every push-in row. The H-BOND, H3.forms and H9 beat numbers are typed by R2 in `src/modules/mo/ui/shots.ts` from DIRECTION §4 M6 and M8.
- `plug.ts` does not change.

## Consequences
- Each package can be built and checked alone; the lead's merge (R2, R3, R4 in that order) is where the three meet, and the full matrix runs there.
- The full contract, with the beat numbers and the phone geometry rule, is in `docs/mo-rethink/SEAMS.md`.
- Amended 2026-12-11, before any code was built on it: the camera attribute was first named `data-mo-view`, which the map and practice parts already write with other values that the map checks read (found by R2). It is `data-mo-camera`; `data-mo-view` keeps its owners. The push-in writer and the hidden page title were settled at the same time (`docs/mo-rethink/SEAMS.md`).
- A package that finds the contract cannot work stops and reports to the lead.
