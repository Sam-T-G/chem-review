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
[TBD: filled by E-ENG (W1) with the sources for each line, `docs/chemistry/sources.md`.] Stays `proposed` until Sam confirms the conventions.

## Consequences
[TBD: filled by E-ENG.] The engine's tests are written from this record. A different answer to Q3 changes the order switch in one place (`lastMixed` in the engine's convention) and several lessons.
