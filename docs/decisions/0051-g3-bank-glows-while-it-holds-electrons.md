# D-0051: During G3 the bank glows as the step's cue while it still holds electrons

- Status: provisional
- Date: 2026-11-29
- Decided by: Lead, at DEMO-FIX 3 (BUILD-LOG 2026-11-29 "DEMO-FIX (6845d04)"), reading the learning-apps rule that every prompt has a glow. Sam has not confirmed it. Written down on 2026-12-09 (W6-L42).
- Teams: mo

## Context
Before DEMO-FIX the G3 fill had no glow after the hand's first demo, so a student who stopped halfway had nothing on screen saying where to act next. The learning-apps rule asks for a glow on every prompt. The other places for the glow were the next empty orbital (that answers the fill for the student) or Check (it points away from the work still to do). Neither fits a step whose answer is the order the electrons go in.

## Decision
In G3, outside free build, the dock marks the bank as the step's cue (`data-cue="bank"`) while the bank holds at least one electron, the same rule as the guided cue (`cue.ts`, G3: `bank` while the bank is not empty). Two cases have no bank glow: F2-4's app move and its line (the cue points at Next there), and a second hint that names its orbital (that orbital is the one place to act). The hand's demo is the board's own and still stops at the first try.

## Consequences
- `src/modules/mo/diagram/model.ts` `bankCue` holds the rule; `diagram/board.ts` puts it on the dock.
- `check-mo` M-DIAG's cue row was retargeted to this rule at DEMO-FIX. `board-and-sim.md` §6 still describes the older cue and needs its text updated (W6-L42, design).
