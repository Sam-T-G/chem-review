# D-0041: MO conventions: where the diagram switches, which diagram ions use, valence only, the bond order formula, and how configurations and bond orders are written

- Status: proposed
- Date: 2026-11-26
- Decided by: Sam (a chemistry convention where courses differ, `docs/org.md`)
- Teams: chem, learning, mo

## Context
Courses differ on these points, and the engine's tests are written from whichever is chosen. The plan's defaults, from `final/DECISIONS.md` on Sam's machine:
- Q3: Li2 to N2 use the order with π2p below σ2p; O2 to Ne2 use σ2p below π2p. An ion uses its own element's diagram (N2²⁻ on N2's, O2²⁺ on O2's).
- Q4: period 2 diagrams show the valence 2s and 2p levels only; period 1 species use the 1s diagram.
- Q8: the screen writes the slides' labels, (π2p)⁴ and σ2p, and the builder also accepts the homework's form, (π2py, π2pz)⁴ and σ2px, graded the same.
- Q9: a configuration is judged in energy order, so σ2p written before π2p is wrong for N2.
- Q10: the screen shows a bond order as "1½", and a typed 1.5, 1 1/2, 3/2 or 1½ is accepted.

Sam wrote on 2026-11-26: "make your best judgement on the open questions and begin" (D-0037).

Lead took the default 2026-11-26 under Sam's delegation; Sam may still change it.

## Decision
Stays `proposed` until Sam confirms the conventions. The engine (`src/chem/mo.ts`) is built on the defaults below, each with its source in `docs/chemistry/sources.md` ("Molecular orbital diagrams").
- Q3, the order: Li2 to N2 use σ2s, σ*2s, π2p, σ2p, π*2p, σ*2p; O2 to Ne2 use σ2s, σ*2s, σ2p, π2p, π*2p, σ*2p (slides S23, S24; OpenStax Chemistry 2e 8.4, "Li through N"). The switch is `DEFAULT_MO_CONVENTION.lastMixed = 'N'`.
- Q3, ions: an ion uses its own element's diagram (`ions: 'parent'`; slides S26 to S28; 8.4 "adding or subtracting electrons from the diagram for the neutral molecule"). The other reading, the diagram of the neutral molecule with the same count, is not built: no neutral diatomic has 11 electrons, so it has no answer for N2⁻ or O2⁺.
- Q4: period 2 diagrams hold the valence 2s and 2p electrons only; H2, He2 and their ions use the 1s diagram (8.4, Figures 8.35 and 8.36).
- Bond order is ½(bonding − antibonding), and bond order 0 means no stable bond (8.4; the homework page). The engine never uses the slide S17 wording "if all antibonding orbitals are filled".
- Q8: configurations and labels print in the slides' form, (π2p)⁴ and σ2p, by default; `levelText` and `configText` also print the homework's σ2px and (π2py, π2pz). Q9: a configuration lists occupied levels bottom to top, so the order is part of the answer.
- Q10: `boText` prints "1½" by default and "1.5" on request; `parseHalf` reads 2, 2.5, 2,5, 2 1/2, 5/2, 2½ and ½.
- The parser takes charges up to 4+ and 4− (`MO_MAX_CHARGE = 4`, for S28's C2⁴⁺). The species a screen may show are `inCoreScope`: charges 2− to 2+ plus C2⁴⁺, 45 species, each worked by hand in `tests/mo-pool.ts`.

## Consequences
- The 46 rows of `tests/mo-pool.ts` and every fixture in `tests/mo-engine.test.ts` and `tests/mo-assess.test.ts` are written from these defaults.
- A different answer to Q3's order changes `lastMixed` only in the engine. The magnetism of B2, Be2²⁻, C2²⁺, C2, N2²⁺ and B2²⁻ changes with it, every mixed configuration string changes, and no bond order changes (`tests/mo-engine.test.ts`, "D1-sensitive rows"). Those key rows, the G2 fixtures and the lessons that name the switch would be redone.
- A different answer to Q3's ion rule needs a rule for odd counts first. It would change O2⁴⁺'s magnetism (a test row outside core scope) and the configuration order of N2²⁻ and O2²⁺, and it would turn `order-by-electron-count` around.
- Showing core electrons (Q4) would add σ1s and σ*1s under every period 2 diagram and change what `core-counted` and `core-listed` mean; no bond order changes.
- Open and waiting on Sam: S29's longest bond when a member has bond order 0; whether a configuration with the 1s core is right, right with a note, or wrong (the engine names it `core-listed`); ties in a ranking question.
