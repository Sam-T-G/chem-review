// The hand-worked MO key: one table that tests/mo-engine.test.ts and tests/mo-assess.test.ts read, and that
// the MO module's tables point at. No `.test.` in the name, so Vitest never runs it alone.
//
// Every row was worked by hand from the rules in docs/chemistry/sources.md (molecular orbital theory):
// valence electrons only on the period 2 diagrams, the 1s diagram for H and He, π2p below σ2p for Li2 to N2
// and σ2p below π2p for O2 to Ne2 (slide S24, OpenStax Chemistry 2e 8.4), an ion on its own element's
// diagram (S26 to S28, 8.4), aufbau with one electron in each π orbital before pairing (8.4),
// bond order = ½(bonding − antibonding) (the homework page, 8.4), paramagnetic with any unpaired electron
// (8.4 key terms). The planner's table is engine.md §7.1 (plan folder on Sam's machine), and a second
// session worked all 46 rows again by hand on 2026-11-26 (`key-check-2026-11-26.md`: 46 of 46 match).
// None of it is copied from what the code returns.
//
// Tags: OS = OpenStax Chemistry 2e; HW = Sam's homework answer page for OpenStax ch 8 (its Q numbers);
// S# = the course's chapter 8 slide; D = derived from the rules above, not printed in any source.
import type { MoAtom, MoOrder, MoSpecies } from '../src/chem/mo'

export interface MoWorked {
  /** Display name, as `moId` writes it. */
  id: string
  /** The saved form, as `moKey` writes it. */
  key: string
  atom: MoAtom
  charge: number
  electrons: number
  order: MoOrder
  /** Slides notation, bottom to top, occupied levels only. */
  config: string
  bonding: number
  antibonding: number
  bondOrder: number
  unpaired: number
  magnetism: 'paramagnetic' | 'diamagnetic'
}

const PARA = 'paramagnetic' as const
const DIA = 'diamagnetic' as const
const w = (id: string, key: string, atom: MoAtom, charge: number, electrons: number, order: MoOrder, config: string, bonding: number, antibonding: number, bondOrder: number, unpaired: number, magnetism: 'paramagnetic' | 'diamagnetic'): MoWorked => ({
  id, key, atom, charge, electrons, order, config, bonding, antibonding, bondOrder, unpaired, magnetism,
})

// "…" in the source table stands for (σ2s)²(σ*2s)²; it is written out here.
const S2 = '(σ2s)²(σ*2s)²'

export const MO_WORKED: readonly MoWorked[] = [
  // OS 8.4 Fig 8.35 (H2 bond order 1); HW Q41a
  w('H2', 'h2', 'H', 0, 2, '1s', '(σ1s)²', 2, 0, 1, 0, DIA),
  // HW Q41a (½); paramagnetic: HW Q35 (an odd count is paramagnetic)
  w('H2+', 'h2-p1', 'H', 1, 1, '1s', '(σ1s)¹', 1, 0, 0.5, 1, PARA),
  // HW Q41a (½)
  w('H2-', 'h2-m1', 'H', -1, 3, '1s', '(σ1s)²(σ*1s)¹', 2, 1, 0.5, 1, PARA),
  // D (the same count as He2)
  w('H2 2-', 'h2-m2', 'H', -2, 4, '1s', '(σ1s)²(σ*1s)²', 2, 2, 0, 0, DIA),
  // OS 8.4 Fig 8.36 ("the bond order ... would be zero"); S21 names He2
  w('He2', 'he2', 'He', 0, 4, '1s', '(σ1s)²(σ*1s)²', 2, 2, 0, 0, DIA),
  // D; BRIEF K4 "H2+ and He2+ are ½" (I-01)
  w('He2+', 'he2-p1', 'He', 1, 3, '1s', '(σ1s)²(σ*1s)¹', 2, 1, 0.5, 1, PARA),
  // D (the same count as H2)
  w('He2 2+', 'he2-p2', 'He', 2, 2, '1s', '(σ1s)²', 2, 0, 1, 0, DIA),
  // OS Table 8.3 (Li2 1); OS 8.4 Li2 paragraph; HW Q41c
  w('Li2', 'li2', 'Li', 0, 2, 'mixed', '(σ2s)²', 2, 0, 1, 0, DIA),
  // D
  w('Li2+', 'li2-p1', 'Li', 1, 1, 'mixed', '(σ2s)¹', 1, 0, 0.5, 1, PARA),
  // D
  w('Li2-', 'li2-m1', 'Li', -1, 3, 'mixed', '(σ2s)²(σ*2s)¹', 2, 1, 0.5, 1, PARA),
  // OS Table 8.3 ("Be2 (unstable) 0"); HW Q41c
  w('Be2', 'be2', 'Be', 0, 4, 'mixed', S2, 2, 2, 0, 0, DIA),
  // HW Q41c (½)
  w('Be2+', 'be2-p1', 'Be', 1, 3, 'mixed', '(σ2s)²(σ*2s)¹', 2, 1, 0.5, 1, PARA),
  // D; rests on Be on the mixed order (S23, OS 8.4 "Li through N")
  w('Be2 2-', 'be2-m2', 'Be', -2, 6, 'mixed', `${S2}(π2p)²`, 4, 2, 1, 2, PARA),
  // OS Table 8.3 (B2 1); HW Q50a (1); paramagnetic: D from S24's "B2 through N2" diagram
  w('B2', 'b2', 'B', 0, 6, 'mixed', `${S2}(π2p)²`, 4, 2, 1, 2, PARA),
  // HW Q50a (½)
  w('B2+', 'b2-p1', 'B', 1, 5, 'mixed', `${S2}(π2p)¹`, 3, 2, 0.5, 1, PARA),
  // OS Table 8.3 (C2 2); S28 (D)
  w('C2', 'c2', 'C', 0, 8, 'mixed', `${S2}(π2p)⁴`, 6, 2, 2, 0, DIA),
  // HW Q50d (1½)
  w('C2+', 'c2-p1', 'C', 1, 7, 'mixed', `${S2}(π2p)³`, 5, 2, 1.5, 1, PARA),
  // HW Q50d (2½, "extra e⁻ goes into bonding σ2p")
  w('C2-', 'c2-m1', 'C', -1, 9, 'mixed', `${S2}(π2p)⁴(σ2p)¹`, 7, 2, 2.5, 1, PARA),
  // S28 (D)
  w('C2 2+', 'c2-p2', 'C', 2, 6, 'mixed', `${S2}(π2p)²`, 4, 2, 1, 2, PARA),
  // HW A (this configuration in xyz notation, BO 3, diamagnetic); OS 8.4 Ex 8.7 (BO 3)
  w('C2 2-', 'c2-m2', 'C', -2, 10, 'mixed', `${S2}(π2p)⁴(σ2p)²`, 8, 2, 3, 0, DIA),
  // S28 (D): a positive ion with bond order 0
  w('C2 4+', 'c2-p4', 'C', 4, 4, 'mixed', S2, 2, 2, 0, 0, DIA),
  // OS Table 8.3 (N2 3); OS 8.4 Ex 8.6 check ("a bond order of 3 and is diamagnetic")
  w('N2', 'n2', 'N', 0, 10, 'mixed', `${S2}(π2p)⁴(σ2p)²`, 8, 2, 3, 0, DIA),
  // HW Q41e (2½)
  w('N2+', 'n2-p1', 'N', 1, 9, 'mixed', `${S2}(π2p)⁴(σ2p)¹`, 7, 2, 2.5, 1, PARA),
  // HW Q41e (2½)
  w('N2-', 'n2-m1', 'N', -1, 11, 'mixed', `${S2}(π2p)⁴(σ2p)²(π*2p)¹`, 8, 3, 2.5, 1, PARA),
  // HW A (N2 2+: BO 2, diamagnetic)
  w('N2 2+', 'n2-p2', 'N', 2, 8, 'mixed', `${S2}(π2p)⁴`, 6, 2, 2, 0, DIA),
  // S27 (D)
  w('N2 2-', 'n2-m2', 'N', -2, 12, 'mixed', `${S2}(π2p)⁴(σ2p)²(π*2p)²`, 8, 4, 2, 2, PARA),
  // OS 8.4 Ex 8.6 (two unpaired electrons); OS Table 8.3 (O2 2); S25 (D)
  w('O2', 'o2', 'O', 0, 12, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)²`, 8, 4, 2, 2, PARA),
  // D
  w('O2+', 'o2-p1', 'O', 1, 11, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)¹`, 8, 3, 2.5, 1, PARA),
  // HW Q38 (this configuration, BO 1.5); the species name is D
  w('O2-', 'o2-m1', 'O', -1, 13, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)³`, 8, 5, 1.5, 1, PARA),
  // HW Q41b (3), Q50c; S26 (D)
  w('O2 2+', 'o2-p2', 'O', 2, 10, 'unmixed', `${S2}(σ2p)²(π2p)⁴`, 8, 2, 3, 0, DIA),
  // HW Q41b (1)
  w('O2 2-', 'o2-m2', 'O', -2, 14, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)⁴`, 8, 6, 1, 0, DIA),
  // OS Table 8.3 (F2 1); HW Q47 (this configuration, BO 1)
  w('F2', 'f2', 'F', 0, 14, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)⁴`, 8, 6, 1, 0, DIA),
  // HW Q41d (1½), Q50b
  w('F2+', 'f2-p1', 'F', 1, 13, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)³`, 8, 5, 1.5, 1, PARA),
  // HW A (this configuration in xyz notation, BO ½, paramagnetic), Q41d
  w('F2-', 'f2-m1', 'F', -1, 15, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)⁴(σ*2p)¹`, 8, 7, 0.5, 1, PARA),
  // HW Q47 (F2 2+ BO 2); paramagnetic D
  w('F2 2+', 'f2-p2', 'F', 2, 12, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)²`, 8, 4, 2, 2, PARA),
  // D: fills σ*2p, bond order 0
  w('F2 2-', 'f2-m2', 'F', -2, 16, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)⁴(σ*2p)²`, 8, 8, 0, 0, DIA),
  // OS Table 8.3 ("Ne2 (unstable) 0")
  w('Ne2', 'ne2', 'Ne', 0, 16, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)⁴(σ*2p)²`, 8, 8, 0, 0, DIA),
  // D
  w('Ne2+', 'ne2-p1', 'Ne', 1, 15, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)⁴(σ*2p)¹`, 8, 7, 0.5, 1, PARA),
  // D
  w('Ne2 2+', 'ne2-p2', 'Ne', 2, 14, 'unmixed', `${S2}(σ2p)²(π2p)⁴(π*2p)⁴`, 8, 6, 1, 0, DIA),
  // D. Convention-sensitive (ions on the parent's diagram) and outside core scope: a test row only
  w('O2 4+', 'o2-p4', 'O', 4, 8, 'unmixed', `${S2}(σ2p)²(π2p)²`, 6, 2, 2, 2, PARA),
  // D; C practice §2.3 row 11; re-worked by the D aligner
  w('Li2 2-', 'li2-m2', 'Li', -2, 4, 'mixed', S2, 2, 2, 0, 0, DIA),
  // D; C practice §2.3 row 12
  w('Be2 2+', 'be2-p2', 'Be', 2, 2, 'mixed', '(σ2s)²', 2, 0, 1, 0, DIA),
  // D; C practice §2.3 row 15 (rests on Be on the mixed order for its configuration only)
  w('Be2-', 'be2-m1', 'Be', -1, 5, 'mixed', `${S2}(π2p)¹`, 3, 2, 0.5, 1, PARA),
  // D; C practice §2.3 row 17
  w('B2 2+', 'b2-p2', 'B', 2, 4, 'mixed', S2, 2, 2, 0, 0, DIA),
  // D; C practice §2.3 row 20
  w('B2-', 'b2-m1', 'B', -1, 7, 'mixed', `${S2}(π2p)³`, 5, 2, 1.5, 1, PARA),
  // D; C practice §2.3 row 21 (on the unmixed order it would be (σ2p)²(π2p)², 2 unpaired)
  w('B2 2-', 'b2-m2', 'B', -2, 8, 'mixed', `${S2}(π2p)⁴`, 6, 2, 2, 0, DIA),
]

export const sp = (atom: MoAtom, charge = 0): MoSpecies => ({ atoms: [atom, atom], charge })
export const speciesOf = (r: MoWorked): MoSpecies => sp(r.atom, r.charge)
export const row = (id: string): MoWorked => {
  const r = MO_WORKED.find((x) => x.id === id)
  if (!r) throw new Error(`no row ${id}`)
  return r
}
/** A species by its display name ('O2 2+'), from the table. */
export const S = (id: string): MoSpecies => speciesOf(row(id))
/** The 45 species of C's practice key (every row but O2 4+), which `inCoreScope` must take exactly. */
export const CORE = MO_WORKED.filter((r) => r.id !== 'O2 4+')

// ---- series (engine.md §7.3): best first, a tie as one group, by moKey

export interface MoSeries {
  id: string
  members: readonly string[]
  key: 'bond-order' | 'stability' | 'bond-strength' | 'bond-length'
  groups: readonly (readonly string[])[]
  noBond: readonly string[]
  mixedElements: boolean
}
export const MO_SERIES: readonly MoSeries[] = [
  // S22 "Higher bond orders are more stable"; S28 asks to rank C2, C2 2+, C2 4+ (D: 2, 1, 0)
  { id: 's28', members: ['C2', 'C2 2+', 'C2 4+'], key: 'stability', groups: [['c2'], ['c2-p2'], ['c2-p4']], noBond: [], mixedElements: false },
  // S22 "Larger bond order = shorter bond"; S29 (D). Where a bond order 0 member goes is [TBD]: the slide holds no answer
  { id: 's29', members: ['C2', 'C2 2+', 'C2 4+'], key: 'bond-length', groups: [['c2-p2'], ['c2']], noBond: ['c2-p4'], mixedElements: false },
  // HW Q41a: H2 1, H2+ ½, H2- ½
  { id: 'q41a', members: ['H2', 'H2+', 'H2-'], key: 'bond-strength', groups: [['h2'], ['h2-p1', 'h2-m1']], noBond: [], mixedElements: false },
  // HW Q41b: O2 2+ 3, O2 2, O2 2- 1
  { id: 'q41b', members: ['O2', 'O2 2+', 'O2 2-'], key: 'bond-strength', groups: [['o2-p2'], ['o2'], ['o2-m2']], noBond: [], mixedElements: false },
  // HW Q41c: Li2 1, Be2+ ½, Be2 0 (no bond)
  { id: 'q41c', members: ['Li2', 'Be2+', 'Be2'], key: 'bond-strength', groups: [['li2'], ['be2-p1']], noBond: ['be2'], mixedElements: true },
  // HW Q41d: F2+ 1½, F2 1, F2- ½
  { id: 'q41d', members: ['F2', 'F2+', 'F2-'], key: 'bond-strength', groups: [['f2-p1'], ['f2'], ['f2-m1']], noBond: [], mixedElements: false },
  // HW Q41e: N2 3, N2+ 2½, N2- 2½
  { id: 'q41e', members: ['N2', 'N2+', 'N2-'], key: 'bond-strength', groups: [['n2'], ['n2-p1', 'n2-m1']], noBond: [], mixedElements: false },
  // HW Q50a: B2 1, B2+ ½
  { id: 'q50a', members: ['B2', 'B2+'], key: 'bond-strength', groups: [['b2'], ['b2-p1']], noBond: [], mixedElements: false },
  // HW Q50b: F2+ 1½, F2 1
  { id: 'q50b', members: ['F2', 'F2+'], key: 'bond-strength', groups: [['f2-p1'], ['f2']], noBond: [], mixedElements: false },
  // HW Q50c: O2 2+ 3, O2 2
  { id: 'q50c', members: ['O2', 'O2 2+'], key: 'bond-strength', groups: [['o2-p2'], ['o2']], noBond: [], mixedElements: false },
  // HW Q50d: C2- 2½, C2+ 1½
  { id: 'q50d', members: ['C2+', 'C2-'], key: 'bond-strength', groups: [['c2-m1'], ['c2-p1']], noBond: [], mixedElements: false },
  // D from the rows above (HW Q41b gives three of the five): 3, 2½, 2, 1½, 1
  { id: 'o2s', members: ['O2 2+', 'O2+', 'O2', 'O2-', 'O2 2-'], key: 'bond-strength', groups: [['o2-p2'], ['o2-p1'], ['o2'], ['o2-m1'], ['o2-m2']], noBond: [], mixedElements: false },
  // S22 "Larger bond order = shorter bond" (D): longest first is the lowest bond order first
  { id: 'o2l', members: ['O2 2+', 'O2+', 'O2', 'O2-', 'O2 2-'], key: 'bond-length', groups: [['o2-m2'], ['o2-m1'], ['o2'], ['o2-p1'], ['o2-p2']], noBond: [], mixedElements: false },
]
export const series = (id: string): MoSeries => {
  const r = MO_SERIES.find((x) => x.id === id)
  if (!r) throw new Error(`no series ${id}`)
  return r
}

// ---- M-PRACTICE (W5): practice's hand keys (plan C-practice/practice.md §2.3 to §3.4, §5.1), worked by hand from the
// rows above and the slides, never from what src/modules/mo/practice returns. tests/mo-items.test.ts and
// tests/mo-exercise.test.ts read them.

/** §2.5's tiers: S slides, H homework, D derived teaching species, G generated (quiz questions only). */
export const PRACTICE_TIER_KEY: Readonly<Record<'S' | 'H' | 'D' | 'G', readonly string[]>> = {
  S: ['he2', 'li2', 'o2', 'o2-p2', 'n2-m2', 'c2', 'c2-p2', 'c2-p4', 'ne2'],
  H: ['h2', 'h2-p1', 'h2-m1', 'be2', 'be2-p1', 'b2', 'b2-p1', 'c2-p1', 'c2-m1', 'c2-m2', 'n2', 'n2-p1', 'n2-m1', 'n2-p2', 'o2-m1', 'o2-m2', 'f2', 'f2-p1', 'f2-m1', 'f2-p2'],
  D: ['o2-p1', 'he2-p1'],
  G: ['h2-m2', 'he2-p2', 'li2-p1', 'li2-m1', 'li2-m2', 'be2-p2', 'be2-m1', 'be2-m2', 'b2-p2', 'b2-m1', 'b2-m2', 'f2-m2', 'ne2-p2', 'ne2-p1'],
}

/** §2.5's exercise sets and the lesson that opens each (§2.6). */
export const PRACTICE_SET_KEY: readonly { keys: readonly string[]; opens: number }[] = [
  { keys: ['h2', 'h2-p1', 'h2-m1', 'he2', 'he2-p1'], opens: 5 },
  { keys: ['li2', 'be2', 'be2-p1'], opens: 7 },
  { keys: ['b2', 'c2', 'n2'], opens: 8 },
  { keys: ['o2', 'f2', 'ne2'], opens: 10 },
  { keys: ['o2-p2', 'n2-m2', 'c2-p2', 'c2-p4'], opens: 12 },
  { keys: ['b2-p1', 'c2-p1', 'c2-m1', 'c2-m2', 'n2-p1', 'n2-m1', 'n2-p2', 'o2-p1', 'o2-m1', 'o2-m2', 'f2-p1', 'f2-m1', 'f2-p2'], opens: 12 },
]

/** §2.3 "Where the order changes an answer": the unpaired count on each order, for the electron counts where it
 *  differs (6 and 8); every other count gives the same unpaired count on both orders. */
export const ORDER_CHANGES_KEY: Readonly<Record<number, { mixed: number; unmixed: number }>> = {
  6: { mixed: 2, unmixed: 0 },
  8: { mixed: 0, unmixed: 2 },
}

/** Part 7 on each sheet that asks it (§6.1): the species the move makes, the electron added (+1) or taken (−1), the
 *  level it goes into or leaves and the bond order's direction. Worked from the configurations above: an added
 *  electron goes to the lowest level with room, a taken one leaves the highest filled level. */
export const PRACTICE_CHANGE_KEY: Readonly<Record<string, { to: string; delta: 1 | -1; level: string; dir: 'up' | 'down' }>> = {
  o2: { to: 'o2-p1', delta: -1, level: 'pi2p-star', dir: 'up' },
  n2: { to: 'n2-p1', delta: -1, level: 'sigma2p', dir: 'down' },
  c2: { to: 'c2-m1', delta: 1, level: 'sigma2p', dir: 'up' },
  'o2-p2': { to: 'o2-p1', delta: 1, level: 'pi2p-star', dir: 'down' },
  'n2-m2': { to: 'n2-m1', delta: -1, level: 'pi2p-star', dir: 'up' },
  'c2-p2': { to: 'c2-p1', delta: 1, level: 'pi2p', dir: 'up' },
  'b2-p1': { to: 'b2', delta: 1, level: 'pi2p', dir: 'up' },
  'c2-p1': { to: 'c2', delta: 1, level: 'pi2p', dir: 'up' },
  'c2-m1': { to: 'c2', delta: -1, level: 'sigma2p', dir: 'down' },
  'c2-m2': { to: 'c2-m1', delta: -1, level: 'sigma2p', dir: 'down' },
  'n2-p1': { to: 'n2', delta: 1, level: 'sigma2p', dir: 'up' },
  'n2-m1': { to: 'n2', delta: -1, level: 'pi2p-star', dir: 'up' },
  'n2-p2': { to: 'n2-p1', delta: 1, level: 'sigma2p', dir: 'up' },
  'o2-p1': { to: 'o2', delta: 1, level: 'pi2p-star', dir: 'down' },
  'o2-m1': { to: 'o2', delta: -1, level: 'pi2p-star', dir: 'up' },
  'o2-m2': { to: 'o2-m1', delta: -1, level: 'pi2p-star', dir: 'up' },
  'f2-p1': { to: 'f2', delta: 1, level: 'pi2p-star', dir: 'down' },
  'f2-m1': { to: 'f2', delta: -1, level: 'sigma2p-star', dir: 'up' },
  'f2-p2': { to: 'f2-p1', delta: 1, level: 'pi2p-star', dir: 'down' },
}

/** §3.4's series table: bond orders in rail order (highest first), the most stable member, the longest bond (null: not
 *  asked, the lowest bond order is a tie), and whether the length pick is the "Of the ones that form a bond" form. */
export const PRACTICE_SERIES_KEY: Readonly<Record<string, { keys: readonly string[]; bo: readonly number[]; stable: string; longest: string | null; bo0: boolean }>> = {
  s28: { keys: ['c2', 'c2-p2', 'c2-p4'], bo: [2, 1, 0], stable: 'c2', longest: 'c2-p2', bo0: true },
  o2s: { keys: ['o2-p2', 'o2-p1', 'o2', 'o2-m1', 'o2-m2'], bo: [3, 2.5, 2, 1.5, 1], stable: 'o2-p2', longest: 'o2-m2', bo0: false },
  f2s: { keys: ['f2-p2', 'f2-p1', 'f2', 'f2-m1'], bo: [2, 1.5, 1, 0.5], stable: 'f2-p2', longest: 'f2-m1', bo0: false },
  q41e: { keys: ['n2', 'n2-p1', 'n2-m1'], bo: [3, 2.5, 2.5], stable: 'n2', longest: null, bo0: false },
  q41a: { keys: ['h2', 'h2-p1', 'h2-m1'], bo: [1, 0.5, 0.5], stable: 'h2', longest: null, bo0: false },
  q50a: { keys: ['b2', 'b2-p1'], bo: [1, 0.5], stable: 'b2', longest: 'b2-p1', bo0: false },
  q50d: { keys: ['c2-m1', 'c2-p1'], bo: [2.5, 1.5], stable: 'c2-m1', longest: 'c2-p1', bo0: false },
  q50c: { keys: ['o2-p2', 'o2'], bo: [3, 2], stable: 'o2-p2', longest: 'o2', bo0: false },
  q50b: { keys: ['f2-p1', 'f2'], bo: [1.5, 1], stable: 'f2-p1', longest: 'f2', bo0: false },
}

/** §5.1's charge items (HW Q47 and the rotation): the element, the bond order asked and the one charge from 2− to 2+
 *  that gives it. N2 → 2 has two (N2²⁺ and N2²⁻) and is never asked (§3.3 rule 7). */
export const PRACTICE_CHARGE_KEY: readonly { el: MoAtom; bo: number; charge: number }[] = [
  { el: 'F', bo: 2, charge: 2 },
  { el: 'O', bo: 3, charge: 2 },
  { el: 'O', bo: 1, charge: -2 },
  { el: 'C', bo: 3, charge: -2 },
  { el: 'B', bo: 2, charge: -2 },
]
// ---- end M-PRACTICE
