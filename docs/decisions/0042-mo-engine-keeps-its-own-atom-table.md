# D-0042: The MO engine keeps its own table of atoms H to Ne, and the app's element list stays closed

- Status: proposed
- Date: 2026-11-26
- Decided by: Lead with chem
- Teams: chem, mo

## Context
The app's element type has no He, Li or Ne. Adding them breaks the element generator, the Lewis free build order and the polarity table (the plan's `D-platform/platform.md` §0 lists the three places). The MO engine needs H to Ne.

## Decision
[TBD: filled by E-ENG (W1).] The plan's draft: `src/chem/mo.ts` holds its own table of the ten atoms, typed by hand and checked against the generated table for the seven atoms both have.

## Consequences
[TBD: filled by E-ENG.]
