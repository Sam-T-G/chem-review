// The MO checks and the wrong ideas they name (src/chem/mo-assess.ts). Every fixture is engine.md §7.5
// (plan folder on Sam's machine), worked by hand from the detection rules in engine.md §6.2 and §6.3, with the
// right answers from tests/mo-pool.ts. The predicted numbers are pinned against the learning team's
// wrong-ideas.md §1.5 and §1.6 tables (A's tables). None of it is copied from what the code returns (TS3).
// Fills are built with the board's own moves (addElectron, flipSpin) except where a line says "direct state".
import { describe, expect, it } from 'vitest'
import {
  addElectron,
  emptyFill,
  fill,
  flipSpin,
  levelsOf,
  type AtomFill,
  type ConfigChipTerm,
  type Fill,
  type FillOp,
  type LevelId,
  type MoOrder,
  type MoSpecies,
  type OrbitalKey,
} from '../src/chem/mo'
import {
  assessAtomFill,
  assessAttempt,
  assessFill,
  boardKey,
  checkAtomCount,
  checkBondOrder,
  checkChange,
  checkCombine,
  checkConfig,
  checkForms,
  checkLevelCount,
  checkMagnetism,
  checkMoCount,
  checkNodeAt,
  checkOrder,
  checkPCount,
  checkRanking,
  checkShapeLabel,
  checkSort,
  checkSplit,
  checkStack,
  checkStrongest,
  checkTallies,
  checkTotal,
  checkUnpaired,
  checkUnpairedMarks,
  firesOn,
  predicted,
  type Check,
  type FillIssue,
  type MoIdea,
} from '../src/chem/mo-assess'
import { MO_WORKED, S, series, sp, speciesOf } from './mo-pool'

// ---- helpers

const must = (op: FillOp): Fill => {
  if (!op.ok) throw new Error(`refused: ${op.why}`)
  return op.fill
}
function board(order: MoOrder, counts: Partial<Record<OrbitalKey, number>>): Fill {
  let f = emptyFill(order)
  for (const [k, n] of Object.entries(counts) as [OrbitalKey, number][]) for (let i = 0; i < n; i++) f = must(addElectron(f, order, k))
  return f
}
/** What a check says, short: 'right', or the ideas and whether they are ambiguous. */
const said = (c: Check) => (c.right ? 'right' : { ideas: c.ideas, ambiguous: c.ambiguous })
const is = (...ideas: MoIdea[]) => ({ ideas, ambiguous: ideas.length > 1 })
const issue = (i: FillIssue): string => {
  switch (i.kind) {
    case 'on-atoms': return `on-atoms ${i.count}`
    case 'total': return `total ${i.have}/${i.need} [${i.ideas.join(' ')}]`
    case 'over-full': return `over-full [${i.keys.join(' ')}]`
    case 'same-spin': return `same-spin [${i.keys.join(' ')}]`
    case 'aufbau': return `aufbau ${i.idea}`
    case 'hund-pair': return `hund-pair ${i.level} ${i.hidesUnpaired}`
    case 'hund-spin': return `hund-spin ${i.level}`
  }
}
const issues = (s: MoSpecies, order: MoOrder, f: Fill, onAtoms?: number) => assessFill(s, order, f, onAtoms).issues.map(issue)
const SUP: Record<string, number> = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6 }
const LEVEL: Record<string, LevelId> = { σ1s: 'sigma1s', 'σ*1s': 'sigma1s-star', σ2s: 'sigma2s', 'σ*2s': 'sigma2s-star', σ2p: 'sigma2p', π2p: 'pi2p', 'π*2p': 'pi2p-star', 'σ*2p': 'sigma2p-star' }
/** A configuration typed the way the chips spell it: '(σ2s)²(σ*2s)²' and atomic terms '2p⁴'. */
const chips = (text: string): ConfigChipTerm[] =>
  [...text.matchAll(/\(([^)]+)\)([⁰¹²³⁴⁵⁶])|(1s|2s|2p)([⁰¹²³⁴⁵⁶])/g)].map((m) => (m[1] ? { level: LEVEL[m[1]]!, count: SUP[m[2]!]! } : { level: m[3] as '2p', count: SUP[m[4]!]! }))
const keys = (list: readonly MoSpecies[]) => list.map((s) => `${s.atoms[0]}${s.charge}`).sort()
const ALL = MO_WORKED.map(speciesOf)
/** A's §1.5 core pool (32 species). */
const A_POOL = ['H2', 'H2+', 'H2-', 'He2', 'He2+', 'Li2', 'Li2+', 'Be2', 'Be2+', 'B2', 'B2+', 'C2', 'C2+', 'C2-', 'C2 2+', 'C2 2-', 'C2 4+', 'N2', 'N2+', 'N2-', 'N2 2+', 'N2 2-', 'O2', 'O2+', 'O2-', 'O2 2+', 'O2 2-', 'F2', 'F2+', 'F2-', 'F2 2+', 'Ne2'].map(S)
const ids = (...names: string[]) => keys(names.map(S))
const O2 = { sigma2s: 2, 'sigma2s-star': 2, sigma2p: 2, 'pi2p-y': 2, 'pi2p-z': 2 } as const
const N2 = { sigma2s: 2, 'sigma2s-star': 2, 'pi2p-y': 2, 'pi2p-z': 2, sigma2p: 2 } as const

// ---- G1

describe('G1 totals (checkTotal)', () => {
  // engine.md §7.5 G1 totals; right counts from tests/mo-pool.ts; each row worked from §6.2's G1 rules
  const rows: [string, number, MoIdea[]][] = [
    ['O2', 6, ['one-atom']], ['O2', 16, ['core-counted', 'full-shells']], ['N2', 14, ['core-counted']],
    ['O2 2-', 12, ['charge-left-out']], ['O2 2-', 10, ['charge-wrong-way', 'p-only']], ['N2 2-', 16, ['core-counted', 'full-shells']],
    ['C2 4+', 12, ['charge-wrong-way', 'core-counted']], ['C2 4+', 8, ['charge-left-out', 'core-counted']], ['C2 2+', 10, ['charge-wrong-way', 'core-counted']],
    ['N2 2+', 12, ['charge-wrong-way', 'core-counted']], ['O2 2+', 14, ['charge-wrong-way', 'core-counted']], ['F2 2+', 16, ['charge-wrong-way', 'core-counted', 'full-shells']],
    ['C2 2-', 6, ['charge-wrong-way', 'p-only']], ['Be2 2-', 2, ['charge-wrong-way', 'one-atom']], ['Li2-', 1, ['charge-wrong-way', 'one-atom']],
    ['Li2-', 2, ['charge-left-out']], ['H2-', 1, ['charge-wrong-way', 'one-atom']], ['H2-', 2, ['charge-left-out']],
    ['He2+', 4, ['charge-left-out', 'full-shells']], ['H2', 4, ['full-shells']], ['H2', 1, ['one-atom']],
    ['O2 2+', 8, ['charge-per-atom']], ['C2 2+', 4, ['charge-per-atom', 'one-atom']], ['He2+', 2, ['charge-per-atom', 'one-atom']],
    ['C2 2-', 12, ['charge-per-atom', 'core-counted']], ['O2 2-', 16, ['charge-per-atom', 'core-counted', 'full-shells']], ['He2', 16, ['helium-as-8']],
    ['N2', 6, ['p-only']], ['O2', 8, ['p-only']], ['C2', 4, ['one-atom', 'p-only']], ['O2 2+', 6, ['one-atom', 'p-only']], ['N2+', 5, ['one-atom', 'p-only']],
    ['C2 4+', 0, ['charge-per-atom', 'p-only']], ['O2-', 7, []], ['O2+', 16, ['core-counted', 'full-shells']], ['O2-', 16, ['core-counted', 'full-shells']],
    ['O2 2+', 16, ['charge-per-atom', 'core-counted', 'full-shells']], ['C2 2+', 12, ['charge-per-atom', 'core-counted']], ['N2 2+', 14, ['charge-per-atom', 'core-counted']],
    ['F2 2+', 18, ['charge-per-atom', 'core-counted']], ['F2+', 16, ['charge-per-atom', 'full-shells']], ['C2 4+', 16, ['charge-per-atom', 'full-shells']],
    ['C2 2-', 4, ['charge-per-atom', 'one-atom']],
  ]
  for (const [id, answer, ideas] of rows) it(`${id}: ${answer}`, () => expect(said(checkTotal(S(id), answer))).toEqual(is(...ideas)))
  it('takes the right counts: He2 4, Li2+ 1', () => {
    // tests/mo-pool.ts rows He2 (4) and Li2+ (1)
    expect(checkTotal(S('He2'), 4)).toEqual({ right: true })
    expect(checkTotal(S('Li2+'), 1)).toEqual({ right: true })
  })
})

describe('G1 per atom (checkAtomCount)', () => {
  // engine.md §7.5 G1 per atom; valence from OS 6.4 (the atom table)
  const rows: [Parameters<typeof checkAtomCount>[0], number, boolean, MoIdea[]][] = [
    ['O', 8, false, ['atomic-number', 'full-shells']], ['O', 4, false, ['p-only']], ['O', 2, false, ['short-of-8', 'unpaired-atom']],
    ['O', 2, true, ['short-of-8', 'unpaired-atom', 'subscript-as-count']], ['C', 2, true, ['p-only', 'unpaired-atom', 'subscript-as-count']],
    ['H', 2, true, ['full-shells', 'subscript-as-count']], ['B', 2, true, ['subscript-as-count']], ['B', 2, false, []],
    ['He', 0, false, ['full-shell-zero']], ['Ne', 0, false, ['full-shell-zero']], ['N', 7, false, ['atomic-number']],
    ['N', 3, false, ['p-only', 'short-of-8', 'unpaired-atom']], ['B', 1, false, ['p-only', 'unpaired-atom']], ['B', 5, false, ['atomic-number', 'short-of-8']],
    ['C', 2, false, ['p-only', 'unpaired-atom']], ['F', 1, false, ['short-of-8', 'unpaired-atom']], ['Li', 7, false, ['short-of-8']],
    ['Be', 0, false, ['unpaired-atom']], ['Be', 6, false, ['short-of-8']], ['H', 2, false, ['full-shells']],
    ['He', 8, false, ['helium-as-8']], ['Ne', 10, false, ['atomic-number']], ['Li', 3, false, ['atomic-number']],
  ]
  for (const [el, answer, shown, ideas] of rows) it(`${el}: ${answer}${shown ? ', formula shown' : ''}`, () => expect(said(checkAtomCount(el, answer, shown))).toEqual(is(...ideas)))
  it('takes the right counts: Be 2 with the formula shown, Li 1, He 2', () => {
    // OS 6.4: Be 2, Li 1, He 2 valence electrons
    expect(checkAtomCount('Be', 2, true)).toEqual({ right: true })
    expect(checkAtomCount('Li', 1)).toEqual({ right: true })
    expect(checkAtomCount('He', 2)).toEqual({ right: true })
  })
})

// ---- G2

describe('G2 order (checkOrder)', () => {
  // engine.md §7.5 G2; right orders from S24, S23, OS 8.4 (mo-pool's order column)
  const rows: [string, MoOrder, MoIdea[], boolean][] = [
    ['B2', 'unmixed', ['sigma-below-pi'], false], ['N2', 'unmixed', ['sigma-below-pi'], true], ['O2', 'mixed', ['mixed-everywhere'], true],
    ['F2', 'mixed', ['mixed-everywhere'], false], ['N2 2-', 'unmixed', ['order-by-electron-count'], true], ['O2 2+', 'mixed', ['order-by-electron-count'], true],
    ['C2 2-', 'unmixed', ['charge-changes-order'], false], ['N2+', 'unmixed', ['charge-changes-order'], true], ['O2+', 'mixed', ['charge-changes-order'], true],
    ['H2', 'mixed', ['period-2-order-for-1s'], false], ['He2', 'unmixed', ['period-2-order-for-1s'], false], ['Li2', '1s', ['one-s-on-period-2'], false],
    ['O2', '1s', ['one-s-on-period-2'], false], ['Li2', 'unmixed', ['sigma-below-pi'], false],
  ]
  for (const [id, pick, ideas, flag] of rows) {
    it(`${id}: ${pick}`, () => {
      const c = checkOrder(S(id), pick)
      expect(said(c)).toEqual(is(...ideas))
      expect(!c.right && c.facts?.nextToSwitch === true).toBe(flag)
    })
  }
  it('takes 1s for H2 and He2+', () => {
    // OS 8.4 Fig 8.35, 8.36
    expect(checkOrder(S('H2'), '1s')).toEqual({ right: true })
    expect(checkOrder(S('He2+'), '1s')).toEqual({ right: true })
  })
})

// ---- G3c

describe('G3c change (checkChange)', () => {
  // engine.md §7.5 G3c; right levels and directions from the §7.3 electron-change table (HW Q41e, Q47, Q50d)
  const rows: [string, 1 | -1, LevelId, 'up' | 'down' | 'same', MoIdea[], Record<string, unknown> | null][] = [
    ['O2', -1, 'pi2p-star', 'up', [], null],
    ['O2', -1, 'sigma2s', 'up', ['gap-at-bottom'], { levelRight: false, directionRight: true }],
    ['O2', -1, 'pi2p-star', 'down', ['more-electrons-stronger'], { levelRight: true, directionRight: false }],
    ['N2', -1, 'sigma2p', 'down', [], null],
    ['N2', -1, 'sigma2p', 'up', ['removing-strengthens'], { levelRight: true, directionRight: false }],
    ['N2', -1, 'sigma2s', 'down', ['gap-at-bottom'], { levelRight: false, directionRight: true }],
    ['C2', 1, 'sigma2p', 'up', [], null],
    ['C2', 1, 'sigma2p-star', 'up', ['added-too-high'], { levelRight: false, directionRight: true }],
    ['C2', 1, 'pi2p-star', 'up', ['added-too-high'], { levelRight: false, directionRight: true }],
    ['C2', 1, 'sigma2p', 'down', ['removing-strengthens'], { levelRight: true, directionRight: false }],
    ['N2', 1, 'pi2p-star', 'up', ['more-electrons-stronger'], { levelRight: true, directionRight: false }],
    ['N2', 1, 'sigma2p-star', 'down', ['added-too-high'], { levelRight: false, directionRight: true }],
    ['F2', 1, 'sigma2p-star', 'down', [], null],
    ['F2', 1, 'sigma2p-star', 'up', ['more-electrons-stronger'], { levelRight: true, directionRight: false }],
    ['F2', -1, 'pi2p-star', 'up', [], null],
    ['F2', -1, 'sigma2s', 'down', ['gap-at-bottom', 'more-electrons-stronger'], { levelRight: false, directionRight: false }],
    ['O2', -1, 'pi2p-star', 'same', ['one-changes-nothing'], { levelRight: true, directionRight: false, level: 'pi2p-star' }],
    ['N2', -1, 'sigma2s', 'same', ['gap-at-bottom', 'one-changes-nothing'], { levelRight: false, directionRight: false, level: 'sigma2p' }],
    ['Be2', 1, 'pi2p', 'same', ['one-changes-nothing'], { levelRight: true, directionRight: false, level: 'pi2p' }],
  ]
  for (const [id, d, level, dir, ideas, facts] of rows) {
    it(`${id} ${d > 0 ? '+1' : '−1'}: ${level}, ${dir}`, () => {
      const c = checkChange(S(id), d, level, dir)
      if (!facts) return expect(c).toEqual({ right: true })
      expect(said(c)).toEqual(is(...ideas))
      expect(!c.right && c.facts).toMatchObject(facts)
    })
  }
  it('throws for Ne2 +1 (out of range)', () => {
    // §7.3: Ne2- does not fit the 16-electron diagram
    expect(() => checkChange(S('Ne2'), 1, 'sigma2p-star', 'down')).toThrow(RangeError)
  })
})

// ---- G3

describe('G3 fill (assessFill)', () => {
  const H = '1s'
  const M = 'mixed'
  const U = 'unmixed'
  // engine.md §7.5 G3 fill and §6.3; right fills from mo-pool.ts
  it('H2 spread and top-first; He2 in any placing order', () => {
    expect(issues(S('H2'), H, board(H, { sigma1s: 1, 'sigma1s-star': 1 }))).toEqual(['aufbau spread-across-levels'])
    expect(issues(S('H2'), H, board(H, { 'sigma1s-star': 2 }))).toEqual(['aufbau top-first'])
    // A's F2-5: no wrong fill of He2 can be checked
    const he2 = board(H, { 'sigma1s-star': 2, sigma1s: 2 })
    expect(assessFill(S('He2'), H, he2)).toEqual({ issues: [], complete: true })
  })
  it('bonding first: C2 and B2 with σ*2s empty', () => {
    expect(issues(S('C2'), M, board(M, { sigma2s: 2, 'pi2p-y': 2, 'pi2p-z': 2, sigma2p: 2 }))).toEqual(['aufbau bonding-first'])
    expect(issues(S('B2'), M, board(M, { sigma2s: 2, 'pi2p-y': 2, 'pi2p-z': 2 }))).toEqual(['aufbau bonding-first'])
  })
  it('C2 on the mixed board: the unmixed fill is other-order; one π orbital paired under σ2p is pi-one-orbital', () => {
    expect(issues(S('C2'), M, board(M, { sigma2s: 2, 'sigma2s-star': 2, sigma2p: 2, 'pi2p-y': 1, 'pi2p-z': 1 }))).toEqual(['aufbau other-order'])
    expect(issues(S('C2'), M, board(M, { sigma2s: 2, 'sigma2s-star': 2, sigma2p: 2, 'pi2p-y': 2 }))).toEqual(['aufbau pi-one-orbital'])
  })
  it('skipped levels name the room', () => {
    const o2 = assessFill(S('O2'), U, board(U, { sigma2s: 2, 'sigma2s-star': 2, 'pi2p-y': 2, 'pi2p-z': 2, 'pi2p-star-y': 2, 'pi2p-star-z': 2 }))
    expect(o2.issues).toMatchObject([{ kind: 'aufbau', idea: 'skipped-level', room: ['sigma2p'] }])
    const n2 = assessFill(S('N2'), M, board(M, { sigma2s: 2, 'pi2p-y': 2, 'pi2p-z': 2, sigma2p: 2, 'pi2p-star-y': 1, 'pi2p-star-z': 1 }))
    expect(n2.issues).toMatchObject([{ kind: 'aufbau', idea: 'skipped-level', room: ['sigma2s-star'] }])
    expect(n2.complete).toBe(false)
  })
  it('Hund: a pair beside an empty π orbital, and singles with opposite spins', () => {
    expect(issues(S('O2'), U, board(U, { ...O2, 'pi2p-star-y': 2 }))).toEqual(['hund-pair pi2p-star 2'])
    const flipped = must(flipSpin(board(U, { ...O2, 'pi2p-star-y': 1, 'pi2p-star-z': 1 }), U, 'pi2p-star-z', 0))
    expect(issues(S('O2'), U, flipped)).toEqual(['hund-spin pi2p-star'])
  })
  it('Pauli (direct state): a same-spin pair', () => {
    const f: Fill = { ...fill(S('O2')).fill, sigma2s: ['up', 'up'] }
    expect(issues(S('O2'), U, f)).toEqual(['same-spin [sigma2s]'])
    const g: Fill = { ...fill(S('O2')).fill, sigma2s: ['up', 'down', 'up'], 'sigma2s-star': ['up'] }
    expect(issues(S('O2'), U, g)[0]).toBe('over-full [sigma2s]')
  })
  it('a wrong total carries the G1 ideas whose number it is; aufbau is judged on the board\'s own count', () => {
    expect(issues(S('O2 2-'), U, fill(S('O2')).fill)).toEqual(['total 12/14 [charge-left-out]'])
    expect(issues(S('O2'), U, board(U, { ...O2, 'pi2p-star-y': 1 }))).toEqual(['total 11/12 []'])
  })
  it('complete boards: F2- with σ*2p¹, H2+ with σ1s¹', () => {
    expect(assessFill(S('F2-'), U, fill(S('F2-')).fill).complete).toBe(true)
    expect(assessFill(S('H2+'), H, board(H, { sigma1s: 1 })).complete).toBe(true)
  })
  it('N2 with one π orbital per level is pi-one-orbital alone; B2\'s paired π2p is a Hund issue', () => {
    expect(issues(S('N2'), M, board(M, { sigma2s: 2, 'sigma2s-star': 2, 'pi2p-y': 2, sigma2p: 2, 'pi2p-star-y': 2 }))).toEqual(['aufbau pi-one-orbital'])
    expect(issues(S('B2'), M, board(M, { sigma2s: 2, 'sigma2s-star': 2, 'pi2p-y': 2 }))).toEqual(['hund-pair pi2p 2'])
  })
  it('ions: a gap at the bottom of a cation, an electron too high on an anion', () => {
    // O2+: O2's fill with one σ2s electron gone
    expect(issues(S('O2+'), U, board(U, { ...O2, sigma2s: 1, 'pi2p-star-y': 1, 'pi2p-star-z': 1 }))).toEqual(['aufbau gap-at-bottom'])
    // N2-: N2's fill plus σ*2p¹ with π*2p empty
    expect(issues(S('N2-'), M, board(M, { ...N2, 'sigma2p-star': 1 }))).toEqual(['aufbau added-too-high'])
    // N2 2-: the two added electrons paired in one π* orbital stay paired-early
    expect(issues(S('N2 2-'), M, board(M, { ...N2, 'pi2p-star-y': 2 }))).toEqual(['hund-pair pi2p-star 2'])
    // F2-: σ*2p is the top level and the right one
    expect(assessFill(S('F2-'), U, board(U, { ...O2, 'pi2p-star-y': 2, 'pi2p-star-z': 2, 'sigma2p-star': 1 })).complete).toBe(true)
  })
  it('electrons left on the atom lines count toward the total', () => {
    expect(issues(S('H2'), H, board(H, { sigma1s: 1 }), 1)).toEqual(['on-atoms 1'])
  })
})

// ---- G4

describe('G4.1 sort (checkSort)', () => {
  // engine.md §7.5 G4.1; S18, S21: starred levels are antibonding
  it('judges each drop', () => {
    expect(checkSort(S('O2'), 'sigma2s', 'bonding')).toEqual({ right: true })
    const lsb = checkSort(S('O2'), 'sigma2s-star', 'bonding')
    expect(said(lsb)).toEqual(is('low-star-bonding'))
    expect(!lsb.right && lsb.facts).toMatchObject({ above: 'sigma2p', level: 'sigma2s-star' })
    const n2 = checkSort(S('N2'), 'sigma2s-star', 'bonding')
    expect(said(n2)).toEqual(is('low-star-bonding'))
    expect(!n2.right && n2.facts).toMatchObject({ above: 'pi2p' })
    for (const [id, level] of [['Be2', 'sigma2s-star'], ['C2 4+', 'sigma2s-star'], ['He2', 'sigma1s-star'], ['H2-', 'sigma1s-star']] as const) {
      const c = checkSort(S(id), level, 'bonding')
      expect(said(c), id).toEqual(is('antibonding-added'))
      expect(!c.right && c.facts, id).toMatchObject({ level })
    }
    expect(said(checkSort(S('O2'), 'pi2p-star', 'bonding'))).toEqual(is('antibonding-added'))
    expect(said(checkSort(S('F2-'), 'sigma2p-star', 'bonding'))).toEqual(is('antibonding-added'))
    expect(said(checkSort(S('O2'), 'pi2p', 'antibonding'))).toEqual(is('pi-node-antibonding'))
    expect(said(checkSort(S('N2'), 'sigma2p', 'antibonding'))).toEqual(is('sort-swapped'))
  })
  it('throws on a level the species does not fill', () => {
    expect(() => checkSort(S('O2'), 'sigma2p-star', 'bonding')).toThrow(RangeError)
    expect(() => checkSort(S('O2'), 'sigma2p-star', 'antibonding')).toThrow(RangeError)
  })
})

describe('G4.2 counts (checkTallies)', () => {
  // engine.md §7.5 G4.2; O2 B 8 A 4 s* 2 n 12; F2 B 8 A 6; He2 B 2 A 2 (mo-pool.ts)
  const rows: [string, number, number, MoIdea[], Record<string, string> | null, boolean][] = [
    ['O2', 8, 0, ['antibonding-ignored'], null, true], ['O2', 12, 0, ['antibonding-added'], null, false],
    ['O2', 10, 2, ['low-star-bonding'], { 'low-star-bonding': 'both' }, false], ['O2', 6, 4, ['pi-one-orbital'], { 'pi-one-orbital': 'nb' }, true],
    ['O2', 10, 6, ['low-star-bonding', 'core-counted'], { 'low-star-bonding': 'nb', 'core-counted': 'both' }, true], ['O2', 4, 8, ['tallies-swapped'], null, false],
    ['O2', 8, 3, [], null, true], ['O2', 4, 3, ['levels-not-electrons'], null, true],
    ['O2', 3, 2, ['low-star-bonding', 'levels-not-electrons'], { 'low-star-bonding': 'na' }, true],
    ['F2', 8, 4, ['low-star-bonding', 'pi-one-orbital'], { 'low-star-bonding': 'na', 'pi-one-orbital': 'na' }, true],
    ['He2', 2, 0, ['antibonding-ignored', 'low-star-bonding'], { 'low-star-bonding': 'na' }, true], ['He2', 4, 0, ['antibonding-added', 'low-star-bonding'], null, false],
    ['O2', 9, 4, [], null, true],
  ]
  for (const [id, nb, na, ideas, box, sumOff] of rows) {
    it(`${id}: ${nb}, ${na}`, () => {
      const c = checkTallies(S(id), nb, na)
      expect(said(c)).toEqual(is(...ideas))
      if (!c.right) {
        expect(c.facts?.sumOff).toBe(sumOff)
        if (box) expect(c.facts?.box).toMatchObject(box)
      }
    })
  }
  it('takes O2 8, 4', () => {
    expect(checkTallies(S('O2'), 8, 4)).toEqual({ right: true })
  })
})

describe('G4.3 bond order (checkBondOrder)', () => {
  // engine.md §7.5 G4.3; bond orders from mo-pool.ts
  const rows: [string, number, MoIdea[]][] = [
    ['He2', 1, ['antibonding-ignored']], ['Be2', 1, ['antibonding-ignored']], ['Be2', 2, ['antibonding-added', 'low-star-bonding']],
    ['N2', 4, ['antibonding-ignored']], ['N2', 5, ['antibonding-added', 'low-star-bonding']], ['N2', 6, ['not-halved']],
    ['O2', 4, ['antibonding-ignored', 'not-halved', 'low-star-bonding']], ['O2', 6, ['antibonding-added']], ['O2', -2, ['backwards']],
    ['C2', 4, ['antibonding-added', 'not-halved', 'low-star-bonding']], ['N2 2+', 4, ['antibonding-added', 'not-halved', 'low-star-bonding']],
    ['N2 2-', 4, ['antibonding-ignored', 'not-halved', 'low-star-bonding']], ['F2 2+', 4, ['antibonding-ignored', 'not-halved', 'low-star-bonding']],
    ['B2', 2, ['antibonding-ignored', 'not-halved']], ['C2 2+', 2, ['antibonding-ignored', 'not-halved']],
    ['H2-', 1, ['antibonding-ignored', 'not-halved', 'rounded']], ['He2+', 1, ['antibonding-ignored', 'not-halved', 'rounded']],
    ['Be2+', 1, ['antibonding-ignored', 'not-halved', 'rounded']], ['B2+', 1, ['not-halved', 'rounded', 'levels-not-electrons']],
    ['O2-', 2, ['rounded']], ['H2+', 1, ['not-halved', 'rounded', 'levels-not-electrons']], ['F2', 3, ['low-star-bonding']],
    ['H2-', 1.5, ['antibonding-added', 'low-star-bonding']], ['O2', 1, ['levels-not-electrons']], ['N2', 2, ['levels-not-electrons']],
    ['C2', 1, ['levels-not-electrons']], ['H2-', 0, ['rounded', 'levels-not-electrons']],
  ]
  for (const [id, answer, ideas] of rows) it(`${id}: ${answer}`, () => expect(said(checkBondOrder(S(id), answer))).toEqual(is(...ideas)))
  it('takes H2 1, F2 1 and O2 2- 1', () => {
    expect(checkBondOrder(S('H2'), 1)).toEqual({ right: true })
    expect(checkBondOrder(S('F2'), 1)).toEqual({ right: true })
    expect(checkBondOrder(S('O2 2-'), 1)).toEqual({ right: true })
  })
})

describe('G4.4 hold (checkForms)', () => {
  // engine.md §7.5 G4.4; OS 8.4: bond order 0 means no stable bond
  it('names the idea behind each wrong answer', () => {
    expect(said(checkForms(S('Be2'), true))).toEqual(is('antibonding-not-all-full'))
    expect(said(checkForms(S('C2 4+'), true))).toEqual(is('antibonding-not-all-full'))
    expect(said(checkForms(S('He2'), true))).toEqual(is('bonding-is-enough'))
    expect(said(checkForms(S('Ne2'), true))).toEqual(is('bonding-is-enough'))
    for (const id of ['H2-', 'He2+', 'Be2+', 'F2']) expect(said(checkForms(S(id), false)), id).toEqual(is('any-antibonding-breaks'))
    expect(checkForms(S('Be2'), false)).toEqual({ right: true })
    expect(checkForms(S('O2'), true)).toEqual({ right: true })
  })
})

// ---- G5

describe('G5.1 and G5.2 (checkUnpaired, checkMagnetism, checkLevelCount)', () => {
  // engine.md §7.5; unpaired counts and magnetism from mo-pool.ts
  it('the unpaired stepper and the magnetism pick', () => {
    expect(said(checkUnpaired(S('O2'), 0))).toEqual(is('even-means-paired'))
    expect(said(checkUnpaired(S('O2'), 1))).toEqual(is('counted-levels'))
    expect(said(checkUnpaired(S('F2+'), 3))).toEqual(is('top-level-electrons'))
    expect(said(checkUnpaired(S('N2'), 2))).toEqual(is('top-level-electrons'))
    expect(said(checkUnpaired(S('N2 2-'), 1))).toEqual(is('counted-levels'))
    expect(checkUnpaired(S('O2'), 2)).toEqual({ right: true })
    expect(said(checkMagnetism(S('B2'), 'diamagnetic'))).toEqual(is('even-means-paired'))
    expect(said(checkMagnetism(S('N2'), 'paramagnetic', 0))).toEqual(is('terms-swapped'))
    expect(said(checkMagnetism(S('F2-'), 'diamagnetic'))).toEqual(is('odd-can-be-paired'))
    expect(checkMagnetism(S('O2'), 'paramagnetic')).toEqual({ right: true })
  })
  it('the level steppers', () => {
    expect(checkLevelCount(S('H2+'), 'sigma1s', 1)).toEqual({ right: true })
    expect(said(checkLevelCount(S('H2+'), 'sigma1s', 2))).toEqual(is())
    expect(checkLevelCount(S('O2'), 'pi2p-star', 2)).toEqual({ right: true })
    expect(said(checkLevelCount(S('O2'), 'pi2p-star', 1))).toEqual(is('pi-one-orbital'))
    expect(said(checkLevelCount(S('O2'), 'pi2p', 2))).toEqual(is('pi-one-orbital'))
    expect(said(checkLevelCount(S('B2'), 'pi2p', 1))).toEqual(is('pi-one-orbital'))
    expect(checkLevelCount(S('O2'), 'sigma2p-star', 0)).toEqual({ right: true })
    expect(() => checkLevelCount(S('N2'), 'sigma1s', 0)).toThrow(RangeError)
  })
})

describe('G5.1 marks (checkUnpairedMarks)', () => {
  // engine.md §7.5 G5.1 marks; boards are the right fill as the board draws it
  const L = 'left' as const
  const R = 'right' as const
  const U = 'unmixed'
  const o2 = () => fill(S('O2')).fill
  it('right, missed, half and paired marks', () => {
    expect(checkUnpairedMarks(S('O2'), U, o2(), [{ key: 'pi2p-star-y', spot: L }, { key: 'pi2p-star-z', spot: L }])).toEqual({ right: true })
    expect(said(checkUnpairedMarks(S('O2'), U, o2(), []))).toEqual(is('even-means-paired'))
    const half = checkUnpairedMarks(S('O2'), U, o2(), [{ key: 'pi2p-star-y', spot: L }])
    expect(said(half)).toEqual(is('half-pair-marked'))
    expect(!half.right && half.facts).toMatchObject({ level: 'pi2p-star' })
    const paired = checkUnpairedMarks(S('O2'), U, o2(), [{ key: 'sigma2p', spot: L }, { key: 'sigma2p', spot: R }])
    expect(said(paired)).toEqual(is('paired-marked'))
    expect(!paired.right && paired.facts).toMatchObject({ keys: ['sigma2p'] })
    expect(said(checkUnpairedMarks(S('O2'), U, o2(), [{ key: 'pi2p-star-y', spot: L }, { key: 'pi2p-star-z', spot: L }, { key: 'sigma2p', spot: L }]))).toEqual(is('paired-marked'))
    expect(checkUnpairedMarks(S('N2'), 'mixed', fill(S('N2')).fill, [])).toEqual({ right: true })
    expect(said(checkUnpairedMarks(S('O2+'), U, fill(S('O2+')).fill, []))).toEqual(is('odd-can-be-paired'))
    expect(said(checkUnpairedMarks(S('B2'), 'mixed', fill(S('B2')).fill, [{ key: 'pi2p-y', spot: L }]))).toEqual(is('half-pair-marked'))
  })
  it('reads the board, not the reference', () => {
    const f2p = board(U, { ...O2, 'pi2p-star-y': 2, 'pi2p-star-z': 1 })
    expect(said(checkUnpairedMarks(S('F2+'), U, f2p, [{ key: 'pi2p-star-y', spot: L }, { key: 'pi2p-star-y', spot: R }, { key: 'pi2p-star-z', spot: L }]))).toEqual(is('paired-marked', 'top-level-electrons'))
    // O2- with the single on -y while the reference fill puts it on -z
    const o2m = board(U, { ...O2, 'pi2p-star-y': 1, 'pi2p-star-z': 2 })
    expect(checkUnpairedMarks(S('O2-'), U, o2m, [{ key: 'pi2p-star-y', spot: L }])).toEqual({ right: true })
    // the number of marks is never in the facts before the answer is right (M-0010)
    const c = checkUnpairedMarks(S('O2'), U, o2(), [])
    expect(!c.right && Object.values(c.facts ?? {}).includes(0)).toBe(false)
  })
  it('throws on a mark with no electron or on a board that is not complete', () => {
    expect(() => checkUnpairedMarks(S('O2'), U, o2(), [{ key: 'sigma2p-star', spot: L }])).toThrow(RangeError)
    expect(() => checkUnpairedMarks(S('O2'), U, board(U, { ...O2, 'pi2p-star-y': 2 }), [])).toThrow(RangeError)
  })
})

// ---- G6

describe('G6 configuration (checkConfig)', () => {
  // engine.md §7.5 G6; right configurations from mo-pool.ts
  const rows: [string, string, MoIdea[]][] = [
    ['N2', '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴', ['other-order-config']],
    ['O2', '(σ2s)²(σ*2s)²(σ2p)²(π2p)²(π*2p)¹', ['per-orbital-count']],
    ['O2', '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)²(σ*2p)⁰', ['empty-listed']],
    ['O2', '(σ1s)²(σ*1s)²(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)²', ['core-listed']],
    ['N2', '(σ2s)²(σ*2s)²(π2p)⁴(σ2p)¹', ['term-count']],
    ['N2 2-', '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)²', ['other-order-config']],
    ['N2', '(σ2s)²(σ*2s)²(π2p)²(σ2p)²(π*2p)²', ['pi-one-orbital']],
    ['N2', '(σ2s)²(σ*2s)²(π2p)²(σ2p)²', ['per-orbital-count']],
    ['O2', '1s² 2s² 2p⁴', ['atom-config']],
    ['O2', '(σ2s)² 2p⁴', ['atom-config']],
    ['O2', '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)⁴', ['capacity-superscript']],
    ['B2', '(σ2s)²(σ*2s)²(π2p)⁴', ['capacity-superscript']],
    ['N2+', '(σ2s)²(σ*2s)²(π2p)⁴(σ2p)²', ['capacity-superscript', 'config-of-wrong-total']],
    ['O2', '(σ*2s)²(σ2s)²(σ2p)²(π2p)⁴(π*2p)²', ['star-before-partner']],
    ['O2', '(σ*2s)²(σ2s)²(π*2p)²(π2p)⁴(σ2p)²', ['term-count']],
    ['B2', '(σ2s)²(σ*2s)²(σ2p)²', ['other-order-config']],
    ['C2 2+', '(σ2s)²(σ*2s)²(σ2p)²', ['other-order-config']],
    ['C2', '(σ2s)²(σ*2s)²(σ2p)²(π2p)²', ['other-order-config']],
    // engine.md §7.5 lists config-of-wrong-total alone here, but §6.2's per-orbital-count rule also matches this
    // answer (O2 2-'s π*2p holds 4, and 2 is its per-orbital number), and §6.1 says two matching rules both go in ideas
    ['O2 2-', '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)²', ['per-orbital-count', 'config-of-wrong-total']],
  ]
  for (const [id, text, ideas] of rows) it(`${id}: ${text}`, () => expect(said(checkConfig(S(id), chips(text)))).toEqual(is(...ideas)))
  it('facts name the charge idea and whether atomic terms are the atom\'s own', () => {
    const w = checkConfig(S('O2 2-'), chips('(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)²'))
    expect(!w.right && w.facts?.via).toBe('charge-left-out')
    const a = checkConfig(S('O2'), chips('1s² 2s² 2p⁴'))
    expect(!a.right && a.facts?.matchesAtom).toBe(true)
    const b = checkConfig(S('O2'), chips('(σ2s)² 2p⁴'))
    expect(!b.right && b.facts?.matchesAtom).toBe(false)
  })
  it('an atom\'s empty subshell written with a 0 still counts as the atom\'s own (OQ-A-06)', () => {
    // '1s² 2s¹ 2p⁰' says the same thing as Li's '1s² 2s¹': 2p⁰ adds no electron, so it is not a second wrong idea
    for (const [id, text] of [['Li2', '1s² 2s¹ 2p⁰'], ['Be2', '1s² 2s² 2p⁰'], ['Li2', '1s² 2s¹']] as const) {
      const w = checkConfig(S(id), chips(text))
      expect(said(w), `${id} ${text}`).toEqual(is('atom-config'))
      expect(!w.right && w.facts?.matchesAtom, `${id} ${text}`).toBe(true)
    }
    // a 0 on a subshell that holds electrons in the atom is still not the atom's own
    const c = checkConfig(S('Be2'), chips('1s² 2s⁰ 2p²'))
    expect(!c.right && c.facts?.matchesAtom).toBe(false)
    // a 0 on a molecular term next to atomic terms is not the atom's configuration
    const d = checkConfig(S('Li2'), chips('(σ2s)⁰ 1s² 2s¹'))
    expect(!d.right && d.facts?.matchesAtom).toBe(false)
  })
  it('takes O2 written right', () => {
    expect(checkConfig(S('O2'), chips('(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)²'))).toEqual({ right: true })
  })
})

// ---- G7

describe('G7 (checkRanking, checkStrongest)', () => {
  // engine.md §7.5 G7; series from mo-pool.ts (HW Q41, Q50; S22, S28, S29)
  const list = (id: string) => series(id).members.map(S)
  it('rankings', () => {
    // o2l answered as o2s's order. engine.md §7.5 names length-backwards; §6.2's more-electrons-stronger (fewer
    // electrons read as weaker, so longer) gives the same order on this series, so both are named
    expect(checkRanking(list('o2l'), 'bond-length', series('o2s').groups)).toEqual({ right: false, tieMissed: false, ideas: ['length-backwards', 'more-electrons-stronger'] })
    expect(checkRanking(list('s29'), 'bond-length', [['c2-p4'], ['c2-p2'], ['c2']])).toEqual({ right: false, tieMissed: false, ideas: ['no-bond-ranked'] })
    expect(checkRanking(list('q41e'), 'bond-strength', [['n2'], ['n2-p1'], ['n2-m1']])).toEqual({ right: true, tieMissed: true, ideas: [] })
    expect(checkRanking(list('q41e'), 'bond-strength', [['n2'], ['n2-p1', 'n2-m1']])).toEqual({ right: true, tieMissed: false, ideas: [] })
    expect(checkRanking(list('o2s'), 'bond-strength', series('o2s').groups)).toEqual({ right: true, tieMissed: false, ideas: [] })
    expect(() => checkRanking(list('q41c'), 'bond-length', [['li2'], ['be2-p1']])).toThrow(RangeError)
  })
  it('single picks', () => {
    expect(said(checkStrongest(list('q50b'), 'bond-strength', 'f2'))).toEqual(is('more-electrons-stronger'))
    expect(said(checkStrongest(list('q50c'), 'bond-strength', 'o2'))).toEqual(is('more-electrons-stronger'))
    expect(said(checkStrongest([S('N2'), S('N2+')], 'bond-strength', 'n2-p1'))).toEqual(is('removing-strengthens'))
    expect(said(checkStrongest(list('q50a'), 'bond-strength', 'b2-p1'))).toEqual(is('removing-strengthens'))
    expect(said(checkStrongest([S('C2'), S('C2-')], 'bond-strength', 'c2'))).toEqual(is('removing-strengthens'))
    expect(said(checkStrongest([S('C2'), S('C2 2-')], 'bond-strength', 'c2'))).toEqual(is('removing-strengthens'))
    expect(checkStrongest(list('q50b'), 'bond-strength', 'f2-p1')).toEqual({ right: true })
    expect(said(checkStrongest(list('s29'), 'bond-length', 'c2-p4'))).toMatchObject({ ideas: expect.arrayContaining(['no-bond-ranked']) })
    expect(() => checkStrongest(list('q41c'), 'bond-length', 'li2')).toThrow(RangeError)
  })
})

// ---- K0 to K2

describe('K0 atom boxes (assessAtomFill)', () => {
  // engine.md §7.5 K0; OS 6.4 fill order and Hund's rule
  const P = (n: number) => (['up', 'down'] as const).slice(0, n)
  const o = (b1: number, b2: number, x: number, y: number, z: number): AtomFill => ({ '1s': P(b1), '2s': P(b2), '2p-x': P(x), '2p-y': P(y), '2p-z': P(z) })
  it('names p-before-s, skipped-1s and paired-early, and leaves a short count to the strip', () => {
    expect(assessAtomFill('O', o(2, 1, 2, 2, 1))).toMatchObject({ complete: false, ideas: ['p-before-s'] })
    expect(assessAtomFill('O', o(0, 2, 2, 2, 2))).toMatchObject({ complete: false, ideas: ['skipped-1s'] })
    expect(assessAtomFill('O', o(2, 2, 2, 2, 0))).toMatchObject({ complete: false, ideas: ['paired-early'] })
    expect(assessAtomFill('O', o(2, 2, 1, 1, 1))).toMatchObject({ complete: false, ideas: [], have: 7, need: 8 })
    expect(assessAtomFill('O', o(2, 2, 2, 1, 1))).toMatchObject({ complete: true, ideas: [], have: 8, need: 8 })
  })
})

describe('K1 and K2 picks', () => {
  const p = (ao: 's' | 'px' | 'py' | 'pz', phase: 1 | -1 = 1) => ({ ao, phase })
  it('checkCombine (S18, S19, S20; OS 8.4 Ex 8.5)', () => {
    expect(said(checkCombine(p('s'), p('s', -1), 'none'))).toEqual(is('out-of-phase-nothing'))
    expect(said(checkCombine(p('px'), p('px'), 'pi'))).toEqual(is('sigma-pi-swapped'))
    expect(said(checkCombine(p('px'), p('px'), 'sigma-star'))).toEqual(is('phase-as-charge'))
    expect(said(checkCombine(p('px'), p('py'), 'sigma'))).toEqual(is('any-two-combine'))
    expect(said(checkCombine(p('py'), p('py', -1), 'pi'))).toEqual(is('phase-as-charge'))
    expect(said(checkCombine(p('py'), p('py', -1), 'sigma-star'))).toEqual(is('sigma-pi-swapped'))
    expect(checkCombine(p('py'), p('py', -1), 'pi-star')).toEqual({ right: true })
  })
  it('checkShapeLabel and checkMoCount (OS 8.4 key terms; OS 8.4 six from six)', () => {
    expect(said(checkShapeLabel('sigma-star', 'bonding'))).toEqual(is('node-is-bond'))
    expect(said(checkShapeLabel('pi', 'antibonding'))).toEqual(is('pi-node-antibonding'))
    expect(said(checkShapeLabel('pi-star', 'bonding'))).toEqual(is('node-is-bond'))
    expect(said(checkMoCount(2, 1))).toEqual(is('fewer-mos'))
    expect(said(checkMoCount(6, 4))).toEqual(is('fewer-mos', 'pi-one-orbital'))
    expect(checkMoCount(6, 6)).toEqual({ right: true })
  })
  it('checkSplit (S18, S21: bonding below the 1s lines, antibonding above)', () => {
    expect(checkSplit('bonding', 'below')).toEqual({ right: true })
    expect(said(checkSplit('bonding', 'above'))).toEqual(is('sigma-above-atoms'))
    expect(said(checkSplit('bonding', 'at'))).toEqual(is('sigma-level-with-atoms'))
    expect(checkSplit('antibonding', 'above')).toEqual({ right: true })
    expect(said(checkSplit('antibonding', 'at'))).toEqual(is('antibonding-below'))
    expect(said(checkSplit('antibonding', 'below'))).toEqual(is('antibonding-below'))
  })
  it('checkNodeAt (S18; OS 8.4 key terms, a node between the nuclei)', () => {
    expect(checkNodeAt({ phase: 'same', answer: 'bigger' })).toEqual({ right: true })
    expect(said(checkNodeAt({ phase: 'same', answer: 'zero' }))).toEqual(is('in-phase-cancels'))
    expect(said(checkNodeAt({ phase: 'same', answer: 'same' }))).toEqual(is('in-phase-cancels'))
    expect(checkNodeAt({ phase: 'opposite', answer: 'halfway' })).toEqual({ right: true })
    for (const a of ['left-nucleus', 'right-nucleus', 'past-right'] as const) expect(said(checkNodeAt({ phase: 'opposite', answer: a }))).toEqual(is('node-at-nucleus'))
  })
  it('checkPCount (S23 labels 2px, 2py, 2pz; S24 draws 3 lines per atom)', () => {
    expect(checkPCount('one-p', 1)).toEqual({ right: true })
    const lobes = checkPCount('one-p', 2)
    expect(said(lobes)).toEqual(is('p-orbitals-miscounted'))
    expect(!lobes.right && lobes.facts?.branch).toBe('lobes')
    expect(checkPCount('per-atom', 3)).toEqual({ right: true })
    const six = checkPCount('per-atom', 6)
    expect(!six.right && six.facts?.branch).toBe('lobes')
    const one = checkPCount('per-atom', 1)
    expect(said(one)).toEqual(is('p-orbitals-miscounted'))
    expect(!one.right && one.facts?.branch).toBe('label')
    expect(said(checkPCount('per-atom', 2))).toEqual(is())
  })
  it('checkStack (S24, S21)', () => {
    expect(said(checkStack('mixed', ['sigma2s', 'pi2p', 'sigma2p', 'sigma2s-star', 'pi2p-star', 'sigma2p-star']))).toEqual(is('bonding-first'))
    expect(said(checkStack('mixed', ['sigma2s-star', 'sigma2s', 'pi2p', 'sigma2p', 'pi2p-star', 'sigma2p-star']))).toEqual(is('antibonding-below'))
    expect(said(checkStack('mixed', ['sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p', 'pi2p-star', 'sigma2p-star']))).toEqual(is())
    expect(checkStack('mixed', levelsOf('mixed').map((l) => l.level))).toEqual({ right: true })
  })
})

// ---- assessAttempt

describe('assessAttempt', () => {
  it('judges each part given and names the next part to fix', () => {
    // O2's right answers from mo-pool.ts
    const right = {
      atomCounts: { O: 6 }, total: 12, order: 'unmixed' as const, fill: fill(S('O2')).fill,
      sort: { sigma2s: 'bonding', 'sigma2s-star': 'antibonding', sigma2p: 'bonding', pi2p: 'bonding', 'pi2p-star': 'antibonding' } as const,
      nb: 8, na: 4, bondOrder: 2, unpaired: 2, magnetism: 'paramagnetic' as const, config: chips('(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)²'),
    }
    const all = assessAttempt(S('O2'), right)
    expect(all.next).toBe('done')
    for (const c of Object.values(all.parts)) expect(c).toEqual({ right: true })
    const wrongTotal = assessAttempt(S('O2'), { ...right, total: 16 })
    expect(wrongTotal.next).toBe('G1')
    expect(said(wrongTotal.parts.G1!)).toEqual(is('core-counted', 'full-shells'))
    // the per-atom count is asked with the formula on screen
    expect(said(assessAttempt(S('O2'), { atomCounts: { O: 2 } }).parts.G1!)).toEqual(is('short-of-8', 'unpaired-atom', 'subscript-as-count'))
    const { config: _c, ...noConfig } = right
    expect(assessAttempt(S('O2'), noConfig).next).toBe('G6')
    const change = assessAttempt(S('O2'), { change: { delta: -1, level: 'sigma2s', direction: 'up' } })
    expect(said(change.parts['G3c.move']!)).toEqual(is('gap-at-bottom'))
    expect(change.parts['G3c.dir']).toEqual({ right: true })
  })
})

// ---- predicted and firesOn

describe('what each idea predicts (predicted), pinned against A\'s §1.6 tables', () => {
  it('G1: A\'s collision table, column by column', () => {
    // wrong-ideas.md §1.6 G1 table: 07 core, 03 octets, 08 no charge, 09 flipped, 10 per atom, 04 one atom, 61 2p only
    // ('-' and '(x=n)' cells are null). Known difference, pinned: full-shells predicts the 1s diagram's 4 on H2, H2+,
    // H2-, He2+ (A keeps that under F2-3's own detection and shows '-').
    const _ = null
    const table: [string, ...(number | null)[]][] = [
      ['H2', _, 4, _, _, _, 1, _], ['H2+', _, 4, 2, 3, 0, _, _], ['H2-', _, 4, 2, 1, 4, 1, _], ['He2', _, _, _, _, _, 2, _],
      ['He2+', _, 4, 4, 5, 2, 2, _], ['Li2', 6, 16, _, _, _, 1, _], ['Be2', 8, 16, _, _, _, 2, _], ['B2', 10, 16, _, _, _, 3, 2],
      ['C2', 12, 16, _, _, _, 4, 4], ['C2 2+', 10, 16, 8, 10, 4, 4, 2], ['C2 2-', 14, 16, 8, 6, 12, 4, 6], ['C2 4+', 8, 16, 8, 12, 0, _, 0],
      ['N2', 14, 16, _, _, _, 5, 6], ['N2 2+', 12, 16, 10, 12, 6, 5, 4], ['N2 2-', 16, 16, 10, 8, 14, 5, 8], ['O2', 16, 16, _, _, _, 6, 8],
      ['O2+', 15, 16, 12, 13, 10, 6, 7], ['O2-', 17, 16, 12, 11, 14, 6, 9], ['O2 2+', 14, 16, 12, 14, 8, 6, 6], ['O2 2-', 18, 16, 12, 10, 16, 6, 10],
      ['F2', 18, 16, _, _, _, 7, 10], ['F2-', 19, 16, 14, 13, 16, 7, 11], ['F2 2+', 16, 16, 14, 16, 10, 7, 8], ['Ne2', 20, _, _, _, _, 8, 12],
    ]
    const cols: MoIdea[] = ['core-counted', 'full-shells', 'charge-left-out', 'charge-wrong-way', 'charge-per-atom', 'one-atom', 'p-only']
    for (const [id, ...cells] of table) {
      const got = predicted(S(id), 'G1')
      const want: Partial<Record<MoIdea, number>> = {}
      cols.forEach((c, i) => {
        if (cells[i] !== null) want[c] = cells[i]!
      })
      const picked = Object.fromEntries(Object.entries(got).filter(([k]) => cols.includes(k as MoIdea)))
      expect(picked, id).toEqual(want)
    }
    // He species also carry helium-as-8 (A 02): 16 − q
    expect(predicted(S('He2'), 'G1')['helium-as-8']).toBe(16)
    expect(predicted(S('He2+'), 'G1')['helium-as-8']).toBe(15)
  })
  it('G4.3: A\'s bond order table (27, 28, 29, 30)', () => {
    // wrong-ideas.md §1.6 G4 table; '(=BO)' cells are null
    const _ = null
    const table: [string[], ...(number | null)[]][] = [
      [['H2'], 2, _, _, _], [['H2-', 'He2+', 'Be2+'], 1, 1, 1.5, 1.5], [['He2', 'Be2', 'C2 4+'], _, 1, 2, 2], [['Li2'], 2, _, _, _],
      [['B2', 'C2 2+'], 2, 2, 3, 3], [['B2+'], 1, 1.5, 2.5, 2.5], [['C2', 'N2 2+'], 4, 3, 4, 4], [['C2+'], 3, 2.5, 3.5, 3.5],
      [['C2-', 'N2+'], 5, 3.5, 4.5, 4.5], [['C2 2-', 'N2', 'O2 2+'], 6, 4, 5, 5], [['N2-'], 5, 4, 4.5, 5.5], [['N2 2-', 'O2', 'F2 2+'], 4, 4, 4, 6],
      [['O2+'], 5, 4, 4.5, 5.5], [['O2-', 'F2+'], 3, 4, 3.5, 6.5], [['O2 2-', 'F2'], 2, 4, 3, 7], [['F2-'], 1, 4, 2.5, 7.5], [['Ne2'], _, 4, 2, 8],
    ]
    const cols: MoIdea[] = ['not-halved', 'antibonding-ignored', 'low-star-bonding', 'antibonding-added']
    for (const [names, ...cells] of table) {
      for (const id of names) {
        const got = predicted(S(id), 'G4.3')
        cols.forEach((c, i) => expect(got[c], `${id} ${c}`).toBe(cells[i] ?? undefined))
      }
    }
    // engine.md §7.5 gate M2: levels-not-electrons on O2 1, N2 2, C2 1
    expect(predicted(S('O2'), 'G4.3')['levels-not-electrons']).toBe(1)
    expect(predicted(S('N2'), 'G4.3')['levels-not-electrons']).toBe(2)
    expect(predicted(S('C2'), 'G4.3')['levels-not-electrons']).toBe(1)
  })
  it('G4.2: A\'s count-box table for 28, 29, 30', () => {
    // wrong-ideas.md §1.6: 28 gives B and 0; 29 gives B + s* and A − s*; 30 gives n and 0 (B, A, n from mo-pool.ts;
    // s* is the σ*2s or σ*1s count in the key's configuration)
    for (const r of MO_WORKED) {
      const sStar = Number((r.config.match(/\(σ\*[12]s\)([¹²])/)?.[1] ?? '').replace('¹', '1').replace('²', '2') || 0)
      const got = predicted(speciesOf(r), 'G4.2')
      expect(got['antibonding-ignored'], r.id).toBe(r.antibonding > 0 ? `${r.bonding}:0` : undefined)
      expect(got['antibonding-added'], r.id).toBe(r.antibonding > 0 ? `${r.electrons}:0` : undefined)
      expect(got['low-star-bonding'], r.id).toBe(sStar > 0 ? `${r.bonding + sStar}:${r.antibonding - sStar}` : undefined)
    }
  })
  it('G6: capacity-superscript and config-of-wrong-total share a string on exactly the ten cations', () => {
    // engine.md §7.5 G6 gate r2: H2+, He2+, Li2+, Be2+, C2+, C2 2+, N2+, F2+, F2 2+, Ne2+
    const same = MO_WORKED.filter((r) => {
      const p = predicted(speciesOf(r), 'G6')
      return p['capacity-superscript'] !== undefined && p['capacity-superscript'] === p['config-of-wrong-total']
    })
    expect(keys(same.map(speciesOf))).toEqual(ids('H2+', 'He2+', 'Li2+', 'Be2+', 'C2+', 'C2 2+', 'N2+', 'F2+', 'F2 2+', 'Ne2+'))
    // engine.md §6.1: star-before-partner moves the lowest starred term in front of its partner
    expect(predicted(S('O2'), 'G6')['star-before-partner']).toBe('(σ*2s)²(σ2s)²(σ2p)²(π2p)⁴(π*2p)²')
    expect(predicted(S('O2'), 'G6')['capacity-superscript']).toBe('(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)⁴')
    // atom-config predicts the atom's own string, with no empty subshell (OQ-A-06)
    const atom: Record<string, string> = { H2: '1s¹', He2: '1s²', Li2: '1s² 2s¹', Be2: '1s² 2s²', B2: '1s² 2s² 2p¹', N2: '1s² 2s² 2p³', O2: '1s² 2s² 2p⁴', Ne2: '1s² 2s² 2p⁶' }
    for (const [id, text] of Object.entries(atom)) expect(predicted(S(id), 'G6')['atom-config'], id).toBe(text)
  })
  it('G3: candidate boards by boardKey', () => {
    // engine.md §7.5: O2 has no bonding-first entry (its candidate is the right fill); N2 holds pi-one-orbital
    expect(predicted(S('O2'), 'G3')['bonding-first']).toBeUndefined()
    expect(predicted(S('N2'), 'G3')['pi-one-orbital']).toBe('sigma2s:2,sigma2s-star:2,pi2p-y:2,sigma2p:2,pi2p-star-y:2')
    // boardKey sorts a degenerate set, so -y/-z placing does not change it
    expect(boardKey(board('unmixed', { sigma2s: 1, 'pi2p-z': 1 }), 'unmixed')).toBe('sigma2s:1,pi2p-y:1')
  })
  it('G2, G4.4, G5, G7', () => {
    // §6.2 rows: the other order for a period 2 pick; "forms" for BO 0; 0 or diamagnetic for even-means-paired
    expect(predicted(S('N2'), 'G2')).toEqual({ 'sigma-below-pi': 'unmixed', 'one-s-on-period-2': '1s' })
    expect(predicted(S('Be2'), 'G4.4')).toEqual({ 'antibonding-not-all-full': 'forms' })
    expect(predicted(S('F2'), 'G4.4')).toEqual({ 'any-antibonding-breaks': 'no-bond' })
    expect(predicted(S('O2'), 'G5.2')).toMatchObject({ 'even-means-paired': 'diamagnetic', 'terms-swapped': 'diamagnetic' })
    expect(predicted(S('O2'), 'G5.1')).toMatchObject({ 'even-means-paired': 0, 'counted-levels': 1 })
    // HW Q50b: F2+ is stronger than F2; more electrons picks F2. HW Q41e: N2 is stronger than N2+
    expect(predicted(S('F2+'), 'G7')).toEqual({ 'more-electrons-stronger': 'f2' })
    expect(predicted(S('N2+'), 'G7')).toEqual({ 'removing-strengthens': 'n2-p1' })
    expect(predicted(S('O2'), 'G7')).toEqual({})
  })
})

describe('where each idea fires (firesOn)', () => {
  it('matches A\'s Fires-on lists on A\'s pool', () => {
    // wrong-ideas.md W-MO-29: every species with s* > 0
    expect(keys(firesOn('low-star-bonding', A_POOL))).toEqual(keys(A_POOL).filter((k) => !ids('H2', 'H2+', 'Li2', 'Li2+').includes(k)))
    // W-MO-21: period 2 species with 3 to 9 electrons
    expect(keys(firesOn('bonding-first', A_POOL))).toEqual(ids('Be2+', 'Be2', 'B2', 'B2+', 'C2', 'C2+', 'C2-', 'C2 2+', 'C2 4+', 'N2+', 'N2 2+'))
    // W-MO-42, each ion against its neutral parent
    expect(keys(firesOn('more-electrons-stronger', A_POOL, 'G7'))).toEqual(ids('He2+', 'Be2+', 'O2+', 'O2 2+', 'F2+', 'F2 2+', 'H2-', 'N2-', 'N2 2-', 'O2-', 'O2 2-', 'F2-'))
    // W-MO-43
    expect(keys(firesOn('removing-strengthens', A_POOL, 'G7'))).toEqual(ids('H2+', 'Li2+', 'B2+', 'C2+', 'C2 2+', 'C2 4+', 'N2+', 'N2 2+', 'C2-', 'C2 2-'))
    // W-MO-72: every anion but H2- and F2-
    const anions = A_POOL.filter((s) => s.charge < 0)
    expect(keys(firesOn('added-too-high', anions))).toEqual(ids('C2-', 'C2 2-', 'N2-', 'N2 2-', 'O2-', 'O2 2-'))
  })
  it('over the full key (engine.md §7.5)', () => {
    expect(keys(firesOn('removing-strengthens', ALL, 'G7'))).toEqual(ids('H2+', 'Li2+', 'B2+', 'C2+', 'C2 2+', 'C2 4+', 'N2+', 'N2 2+', 'C2-', 'C2 2-', 'B2 2+', 'Be2-', 'Be2 2-', 'B2-', 'B2 2-'))
    expect(keys(firesOn('added-too-high', ALL.filter((s) => s.charge < 0)))).toEqual(keys(ALL.filter((s) => s.charge < 0 && !['H2-', 'F2-', 'H2 2-', 'F2 2-'].map(S).some((x) => x.atoms[0] === s.atoms[0] && x.charge === s.charge))))
    expect(keys(firesOn('gap-at-bottom', ALL.filter((s) => s.charge > 0)))).toEqual(keys(ALL.filter((s) => s.charge > 0 && !(s.charge === 1 && ['H', 'Li'].includes(s.atoms[0])))))
    expect(keys(firesOn('full-shell-zero', ALL))).toEqual(ids('He2', 'He2+', 'He2 2+', 'Ne2', 'Ne2+', 'Ne2 2+'))
    expect(keys(firesOn('subscript-as-count', ALL))).toEqual(keys(ALL.filter((s) => s.atoms[0] !== 'He' && s.atoms[0] !== 'Be')))
    const notLevels = ids('H2', 'H2 2-', 'He2', 'He2 2+', 'Li2', 'Li2 2-', 'Be2', 'Be2 2+', 'Be2 2-', 'B2', 'B2 2+', 'C2 2+', 'C2 4+', 'O2 2-', 'F2', 'F2 2-', 'Ne2', 'Ne2 2+', 'O2 4+')
    expect(keys(firesOn('levels-not-electrons', ALL, 'G4.3'))).toEqual(keys(ALL).filter((k) => !notLevels.includes(k)))
    // gate r2: G4.1 faces (from the key's electron counts: 2p electrons on period 2 means more than 4)
    expect(keys(firesOn('low-star-bonding', ALL, 'G4.1'))).toEqual(keys(MO_WORKED.filter((r) => r.order !== '1s' && r.electrons > 4).map(speciesOf)))
    expect(keys(firesOn('antibonding-added', ALL, 'G4.1'))).toEqual(keys(MO_WORKED.filter((r) => (r.order === '1s' ? r.electrons >= 3 : r.electrons >= 11 || r.electrons === 3 || r.electrons === 4)).map(speciesOf)))
    // every row whose electronChange is not null for +1 or −1; C2 4+ and O2 4+ have none inside core scope
    expect(keys(firesOn('one-changes-nothing', ALL, 'G3c.dir'))).toEqual(keys(ALL).filter((k) => !ids('C2 4+', 'O2 4+').includes(k)))
    expect(keys(firesOn('capacity-superscript', ALL, 'G6'))).toEqual(keys(MO_WORKED.filter((r) => /\(σ[^)]*\)¹|\(π[^)]*\)[¹²³]/.test(r.config)).map(speciesOf)))
    expect(keys(firesOn('star-before-partner', ALL, 'G6'))).toEqual(keys(MO_WORKED.filter((r) => r.config.includes('*')).map(speciesOf)))
  })
  it('every idea with a species step fires somewhere in the key; the picks with no species fire in their fixtures above', () => {
    const kOnly: MoIdea[] = ['p-orbitals-miscounted', 'in-phase-cancels', 'node-at-nucleus', 'out-of-phase-nothing', 'fewer-mos', 'node-is-bond', 'phase-as-charge', 'any-two-combine', 'sigma-pi-swapped', 'antibonding-below', 'sigma-above-atoms', 'sigma-level-with-atoms', 'p-before-s', 'skipped-1s']
    // engine.md §6.2: more-pi-weaker waits on a source (I-03) and is not built in the core
    const waiting: MoIdea[] = ['more-pi-weaker']
    const every: MoIdea[] = ['atomic-number', 'helium-as-8', 'full-shells', 'one-atom', 'core-counted', 'charge-left-out', 'charge-wrong-way', 'charge-per-atom', 'short-of-8', 'p-only', 'unpaired-atom', 'subscript-as-count', 'full-shell-zero', 'sigma-below-pi', 'mixed-everywhere', 'order-by-electron-count', 'charge-changes-order', 'one-s-on-period-2', 'period-2-order-for-1s', 'pi-node-antibonding', 'sort-swapped', 'left-on-atoms', 'wrong-total', 'spread-across-levels', 'bonding-first', 'top-first', 'other-order', 'pi-one-orbital', 'gap-at-bottom', 'skipped-level', 'paired-early', 'singles-opposite', 'same-spin-pair', 'over-full', 'added-too-high', 'antibonding-ignored', 'antibonding-added', 'not-halved', 'low-star-bonding', 'rounded', 'backwards', 'tallies-swapped', 'levels-not-electrons', 'antibonding-not-all-full', 'bonding-is-enough', 'any-antibonding-breaks', 'even-means-paired', 'paired-marked', 'half-pair-marked', 'terms-swapped', 'counted-levels', 'top-level-electrons', 'odd-can-be-paired', 'other-order-config', 'per-orbital-count', 'atom-config', 'empty-listed', 'core-listed', 'config-of-wrong-total', 'capacity-superscript', 'star-before-partner', 'term-count', 'length-backwards', 'more-electrons-stronger', 'removing-strengthens', 'one-changes-nothing', 'no-bond-ranked']
    expect(every.length + kOnly.length + waiting.length).toBe(82)
    for (const idea of every) expect(firesOn(idea, ALL).length, idea).toBeGreaterThan(0)
    for (const idea of [...kOnly, ...waiting]) expect(firesOn(idea, ALL), idea).toEqual([])
  })
})

describe('review fixes (second session, 2026-11-26)', () => {
  const U = 'unmixed'
  it('assessAttempt judges G5.1 marks only on the student\'s own checked board', () => {
    const marks = [{ key: 'pi2p-star-y' as const, spot: 'left' as const }]
    const bad = assessAttempt(S('O2'), { fill: board(U, { ...O2, 'pi2p-star-y': 2 }), marks })
    expect(bad.next).toBe('G3')
    expect(bad.parts['G5.1']).toBeUndefined()
    expect(assessAttempt(S('O2'), { marks }).parts['G5.1']).toBeUndefined()
    // O2-: the student's single on -y while the reference puts it on -z
    const o2m = board(U, { ...O2, 'pi2p-star-y': 1, 'pi2p-star-z': 2 })
    expect(assessAttempt(S('O2-'), { fill: o2m, marks }).parts['G5.1']).toEqual({ right: true })
  })
  it('after right marks, the other magnetism word is terms-swapped', () => {
    // engine.md §6.2 terms-swapped: "unpaired right (or given right in G5.1)"
    const a = assessAttempt(S('O2'), { fill: fill(S('O2')).fill, marks: [{ key: 'pi2p-star-y', spot: 'left' }, { key: 'pi2p-star-z', spot: 'left' }], magnetism: 'diamagnetic' })
    expect(said(a.parts['G5.2']!)).toEqual(is('terms-swapped'))
  })
  it('a whole step covers all of its parts in firesOn', () => {
    expect(keys(firesOn('terms-swapped', [S('O2')], 'G5'))).toEqual(ids('O2'))
    expect(keys(firesOn('sort-swapped', [S('N2')], 'G4'))).toEqual(ids('N2'))
    expect(keys(firesOn('antibonding-not-all-full', [S('Be2')], 'G4'))).toEqual(ids('Be2'))
    expect(keys(firesOn('gap-at-bottom', [S('O2')], 'G3c'))).toEqual(ids('O2'))
  })
  it('checkLevelCount names pi-one-orbital only where a π level holds 2 or more', () => {
    // engine.md §6.2: the per-orbital reading needs t ≥ 2; on a level holding 1, "one orbital" gives the right answer
    expect(said(checkLevelCount(S('B2+'), 'pi2p', 0))).toEqual(is())
    expect(said(checkLevelCount(S('O2+'), 'pi2p-star', 0))).toEqual(is())
  })
  it('checkStrongest reads the electron order over bonded members only, as checkRanking does', () => {
    expect(said(checkStrongest(series('q41c').members.map(S), 'bond-strength', 'be2'))).toEqual(is('no-bond-ranked'))
  })
  it('a right check is a fresh or frozen object', () => {
    const c = checkTotal(S('O2'), 12)
    expect(Object.isFrozen(c) || c !== checkTotal(S('O2'), 12)).toBe(true)
  })
})
