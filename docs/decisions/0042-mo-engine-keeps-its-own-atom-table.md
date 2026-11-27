# D-0042: The MO engine keeps its own table of atoms H to Ne, and the app's element list stays closed

- Status: accepted
- Date: 2026-11-26
- Decided by: Lead with chem
- Teams: chem, mo

## Context
The app's element type has no He, Li or Ne. Adding them breaks the element generator, the Lewis free build order and the polarity table (the plan's `D-platform/platform.md` §0 lists the three places). The MO engine needs H to Ne.

## Decision
Accepted by the lead on 2026-11-26. `src/chem/mo.ts` holds `MO_ATOMS`, its own table of the ten atoms H to Ne (symbol, name, atomic number, period, group, valence, outer-shell configuration), typed by hand from OpenStax Chemistry 2e section 6.4. `El` in `src/chem/elements.ts` and `scripts/gen-elements.mjs` stay as they are. The other option, a second generated file for atoms 1 to 10, was not taken: it touches the generator, whose shell rule throws for helium.

## Consequences
- `tests/mo-engine.test.ts` (P10) checks the atomic number, period and valence of H, Be, B, C, N, O and F against `elements.data.json`, so only the helium, lithium and neon rows rest on the hand typing. `docs/chemistry/sources.md` says so.
- The MO module draws atom balls for He, Li and Ne without `El`; their colors are the design team's (the plan's K1 theme balls).
- If the generator later covers H to Ne, `MO_ATOMS` can read from it and the P10 test stays as the check.
