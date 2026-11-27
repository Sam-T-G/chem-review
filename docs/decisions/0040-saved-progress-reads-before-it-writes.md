# D-0040: Saved progress reads before it writes, lists are split by prefix, and a module may save one place

- Status: proposed
- Date: 2026-11-26
- Decided by: Lead (team shell)
- Teams: shell, lewis, mo

## Context
`src/shell/progress.ts` publishes an empty list after a failed read, and the next record then writes over everything saved before. A write made before the first read lands can also cut the stored list short. The MO module needs one list (`mo`) and a saved place (where the student was, per tab). The plan's `D-platform/platform.md` §3 has the cases and their tests.

## Decision
[TBD: filled by P-PROG (W1).] The plan's draft: a list is never written until it has been merged with a successful read; writes per list land in order; `useProgressLists` loads several lists and files each id by its prefix; a new saved key `chem-review:place:<id>` holds one JSON value per module; a module keeps no storage of its own. The key and the saved shape of every existing list stay as they are (S4).

## Consequences
[TBD: filled by P-PROG.] The W0 hooks hold the frame's props (`src/shell/ModuleFrame.tsx`) as a stub that reads and saves nothing.
