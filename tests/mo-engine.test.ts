// The MO engine (src/chem/mo.ts): atoms, parsing, the diagrams, filling, bond order, magnetism, notation,
// moves on a fill, the next right move, ranking. Expected answers come from tests/mo-pool.ts (the hand key,
// each row sourced there) or are written here from the source named on the line above. None of them is
// copied from what the code returns (TS3). Sources: OS = OpenStax Chemistry 2e; HW = the homework answer
// page for OpenStax ch 8; S# = the chapter 8 slides; D = derived by hand from the rules in sources.md.
import { describe, expect, it } from 'vitest'
import { ELEMENTS } from '../src/chem/elements'
import {
  DEFAULT_MO_CONVENTION,
  MO_ATOMS,
  MO_MAX_CHARGE,
  addElectron,
  atomBoxes,
  atomConfigText,
  atomGroundFill,
  atomUnpaired,
  boText,
  bondOrder,
  chargesForBondOrder,
  checkSpecies,
  combine,
  configHtml,
  configText,
  diagram,
  electronChange,
  emptyFill,
  fill,
  fillCount,
  flipSpin,
  inCoreScope,
  isIon,
  isoelectronic,
  isoelectronicNeutral,
  levelOfOrbital,
  levelParts,
  levelText,
  levelsOf,
  magnetismOf,
  moFormulaHtml,
  moFormulaText,
  moId,
  moKey,
  neutralValence,
  nextMove,
  nodeBetweenNuclei,
  orderFor,
  otherOrder,
  parseHalf,
  parseMoKey,
  parseSpecies,
  rank,
  readFill,
  removeElectron,
  unpairedCount,
  valenceElectrons,
  valenceOf,
  type Fill,
  type FillOp,
  type LevelId,
  type MoAtom,
  type MoMove,
  type MoOrder,
  type MoSpecies,
  type OrbitalKey,
} from '../src/chem/mo'
import { CORE, MO_SERIES, MO_WORKED, S, series, sp, speciesOf } from './mo-pool'

// ---- helpers (test side, written from engine.md §5.4 and §5.9)

const must = (op: FillOp): Fill => {
  if (!op.ok) throw new Error(`refused: ${op.why}`)
  return op.fill
}
/** A board built with the moves the board offers (TS4): `counts` electrons added to each orbital. */
function board(order: MoOrder, counts: Partial<Record<OrbitalKey, number>>): Fill {
  let f = emptyFill(order)
  for (const [k, n] of Object.entries(counts) as [OrbitalKey, number][]) for (let i = 0; i < n; i++) f = must(addElectron(f, order, k))
  return f
}
const count = (f: Fill, k: OrbitalKey) => f[k]?.length ?? 0
/** Per level, the electrons in each orbital sorted high to low: which π orbital holds a single never matters. */
const occ = (f: Fill, order: MoOrder) => levelsOf(order).map((l) => `${l.level}:${l.orbitals.map((k) => count(f, k)).sort((a, b) => b - a).join('/')}`).join(' ')
const total = (f: Fill) => Object.values(f).reduce((s, v) => s + (v?.length ?? 0), 0)
function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object') {
    Object.freeze(o)
    for (const v of Object.values(o)) deepFreeze(v)
  }
  return o
}
const SUP: Record<string, string> = { '¹': '1', '²': '2', '³': '3', '⁴': '4' }
const LEVEL: Record<string, LevelId> = { σ1s: 'sigma1s', 'σ*1s': 'sigma1s-star', σ2s: 'sigma2s', 'σ*2s': 'sigma2s-star', σ2p: 'sigma2p', π2p: 'pi2p', 'π*2p': 'pi2p-star', 'σ*2p': 'sigma2p-star' }
/** The hand-written configuration string read back into terms: the key's tally. */
const terms = (config: string) => [...config.matchAll(/\(([^)]+)\)([¹²³⁴])/g)].map((m) => ({ level: LEVEL[m[1]!]!, count: Number(SUP[m[2]!]) }))
const isStar = (l: LevelId) => l.endsWith('-star')

function applyMove(f: Fill, order: MoOrder, m: MoMove): Fill {
  if ('add' in m) return must(addElectron(f, order, m.add))
  if ('remove' in m) return must(removeElectron(f, order, m.remove))
  return must(addElectron(must(removeElectron(f, order, m.move.from)), order, m.move.to))
}

// ---- atoms

describe('the atom table, H to Ne', () => {
  it('holds Z, period, group, valence and the outer shell from OS 6.4', () => {
    // OS 6.4: ground-state configurations; valence = electrons in the outer shell (sources.md)
    const want: [MoAtom, number, 1 | 2, number, number, Record<string, number>][] = [
      ['H', 1, 1, 1, 1, { '1s': 1 }],
      ['He', 2, 1, 18, 2, { '1s': 2 }],
      ['Li', 3, 2, 1, 1, { '2s': 1, '2p': 0 }],
      ['Be', 4, 2, 2, 2, { '2s': 2, '2p': 0 }],
      ['B', 5, 2, 13, 3, { '2s': 2, '2p': 1 }],
      ['C', 6, 2, 14, 4, { '2s': 2, '2p': 2 }],
      ['N', 7, 2, 15, 5, { '2s': 2, '2p': 3 }],
      ['O', 8, 2, 16, 6, { '2s': 2, '2p': 4 }],
      ['F', 9, 2, 17, 7, { '2s': 2, '2p': 5 }],
      ['Ne', 10, 2, 18, 8, { '2s': 2, '2p': 6 }],
    ]
    for (const [el, z, period, group, valence, outer] of want) {
      expect(MO_ATOMS[el], el).toMatchObject({ symbol: el, z, period, group, valence, outer })
      expect(valenceOf(el), el).toBe(valence)
    }
  })
  it('P10: agrees with the generated table on the seven atoms both hold', () => {
    // elements.data.json, generated from Valence's validated data (sources.md "Element data")
    for (const el of ['H', 'Be', 'B', 'C', 'N', 'O', 'F'] as const) {
      expect(MO_ATOMS[el].z, el).toBe(ELEMENTS[el].z)
      expect(MO_ATOMS[el].period, el).toBe(ELEMENTS[el].period)
      expect(MO_ATOMS[el].valence, el).toBe(ELEMENTS[el].valence)
    }
  })
  it('names the conventions: N is the last mixed element, ions use the parent diagram, charges up to 4', () => {
    // S24, S23, OS 8.4 "Li through N"; S26 to S28 and OS 8.4 for ions; S28's C2 4+ is the largest charge in any source
    expect(DEFAULT_MO_CONVENTION).toEqual({ lastMixed: 'N', ions: 'parent' })
    expect(MO_MAX_CHARGE).toBe(4)
  })
})

// ---- parse and format

describe('parse and format a species', () => {
  it('reads the forms engine.md §5.1 lists', () => {
    // engine.md §5.1: O2, O2+, O2 2+, O2^2+, O2(2+), O2²⁺, O₂²⁺, and -, −, ⁻ for minus
    const o22p = { ok: true, s: sp('O', 2) }
    for (const t of ['O2 2+', 'O2^2+', 'O2(2+)', 'O2²⁺', 'O₂²⁺', '  O2 2+ ']) expect(parseSpecies(t), t).toEqual(o22p)
    expect(parseSpecies('O2')).toEqual({ ok: true, s: sp('O') })
    expect(parseSpecies('O2+')).toEqual({ ok: true, s: sp('O', 1) })
    for (const t of ['O2-', 'O2−', 'O2⁻']) expect(parseSpecies(t), t).toEqual({ ok: true, s: sp('O', -1) })
    expect(parseSpecies('O2 2−')).toEqual({ ok: true, s: sp('O', -2) })
    expect(parseSpecies('C2 4+')).toEqual({ ok: true, s: sp('C', 4) })
  })
  it('refuses the 14 out-of-range inputs of engine.md §7.2 with the right reason', () => {
    // engine.md §7.2 table: H2 2+ and Li2 2+ have no valence electrons left; He2- is 5 on a 4-electron diagram;
    // Ne2- is 17 on 16; C2 5+ is above MO_MAX_CHARGE; S and Na are period 3; CN- and HeH+ are heteronuclear
    const want: [string, string][] = [
      ['H2 2+', 'no-electrons'], ['Li2 2+', 'no-electrons'], ['He2-', 'too-many-electrons'], ['Ne2-', 'too-many-electrons'],
      ['C2 5+', 'charge'], ['S2', 'element'], ['Na2', 'element'], ['CN-', 'heteronuclear'], ['HeH+', 'heteronuclear'],
      ['O3', 'not-diatomic'], ['O', 'not-diatomic'], ['', 'format'], ['O2+2', 'format'], ['2O', 'format'],
    ]
    for (const [t, why] of want) expect(parseSpecies(t), JSON.stringify(t)).toEqual({ ok: false, why })
  })
  it('writes each 7.1 row as its id and its key, and P9 reads both back', () => {
    // engine.md §5.1: moId 'O2', 'O2+', 'O2 2+'; moKey C practice §2.4 'o2', 'o2-p1', 'o2-m2'
    for (const r of MO_WORKED) {
      const s = speciesOf(r)
      expect(moId(s), r.id).toBe(r.id)
      expect(moKey(s), r.id).toBe(r.key)
      expect(parseSpecies(moId(s)), r.id).toEqual({ ok: true, s })
      expect(parseMoKey(moKey(s)), r.id).toEqual({ ok: true, s })
      // M-0018: no space, comma or + in a saved id
      expect(moKey(s)).toMatch(/^[a-z]{1,2}2(-[pm][1-4])?$/)
    }
  })
  it('P9: parseMoKey reads only the key form', () => {
    // engine.md §7.4 P9 and §5.1: anything else is a format refusal; keys out of range give parseSpecies' refusals
    for (const k of ['O2', 'o2+', 'o2-p', 'o2 p2', 'o2-p0']) expect(parseMoKey(k), k).toEqual({ ok: false, why: 'format' })
    expect(parseMoKey('h2-p2')).toEqual({ ok: false, why: 'no-electrons' })
    expect(parseMoKey('he2-m1')).toEqual({ ok: false, why: 'too-many-electrons' })
    expect(parseMoKey('c2-p5')).toEqual({ ok: false, why: 'charge' })
    expect(parseMoKey('s2')).toEqual({ ok: false, why: 'element' })
  })
  it('writes the formula for the screen and for screen readers', () => {
    // engine.md §5.1: 'O<sub>2</sub><sup>2+</sup>' with chargeLabel (U+2212 minus); 'O2 2−' with chargeWord
    expect(moFormulaHtml(sp('O', 2))).toBe('O<sub>2</sub><sup>2+</sup>')
    expect(moFormulaHtml(sp('O', -1))).toBe('O<sub>2</sub><sup>−</sup>')
    expect(moFormulaHtml(sp('N'))).toBe('N<sub>2</sub>')
    expect(moFormulaText(sp('O', -2))).toBe('O2 2−')
    expect(moFormulaText(sp('O', 1))).toBe('O2 1+')
    expect(moFormulaText(sp('He'))).toBe('He2')
    expect(isIon(sp('O', 2))).toBe(true)
    expect(isIon(sp('O'))).toBe(false)
  })
  it('throws a RangeError on a species that did not pass checkSpecies', () => {
    // engine.md §5.1: misuse is loud, like store.ts:429
    expect(checkSpecies(sp('H', 2))).toBe('no-electrons')
    expect(checkSpecies({ atoms: ['C', 'N'], charge: -1 })).toBe('heteronuclear')
    expect(checkSpecies(sp('O', 5))).toBe('charge')
    expect(checkSpecies(sp('O'))).toBeNull()
    expect(() => fill(sp('H', 2))).toThrow(RangeError)
    expect(() => fill(sp('Ne', -1))).toThrow(RangeError)
    expect(() => valenceElectrons({ atoms: ['C', 'N'], charge: -1 })).toThrow(RangeError)
    expect(() => orderFor(sp('O', 6))).toThrow(RangeError)
  })
})

// ---- counts and order

describe('electron counts and the diagram order', () => {
  it('counts valence electrons: add for anions, subtract for cations', () => {
    // OS 7.3 (sources.md); HW A works 10 − 2 = 8 for N2 2+, 8 + 2 = 10 for C2 2-, 14 + 1 = 15 for F2-
    expect(valenceElectrons(sp('N', 2))).toBe(8)
    expect(valenceElectrons(sp('C', -2))).toBe(10)
    expect(valenceElectrons(sp('F', -1))).toBe(15)
    expect(neutralValence(sp('F', -1))).toBe(14)
    for (const r of MO_WORKED) expect(valenceElectrons(speciesOf(r)), r.id).toBe(r.electrons)
  })
  it('finds the isoelectronic neutral on the same row, or null for an odd count', () => {
    // engine.md §5.2: N2 2- (12) gives O2; C2 2- (10) gives N2 (HW A "isoelectronic with N2")
    expect(isoelectronicNeutral(sp('N', -2))).toEqual(sp('O'))
    expect(isoelectronicNeutral(sp('C', -2))).toEqual(sp('N'))
    expect(isoelectronicNeutral(sp('O', 2))).toEqual(sp('N'))
    expect(isoelectronicNeutral(sp('O', 1))).toBeNull()
    // D: H2 2- holds 4 on the 1s diagram, like He2
    expect(isoelectronicNeutral(sp('H', -2))).toEqual(sp('He'))
    // HW A: C2 2- and N2 are isoelectronic; D: O2 2+ and N2 too
    expect(isoelectronic(sp('C', -2), sp('N'))).toBe(true)
    expect(isoelectronic(sp('O', 2), sp('N'))).toBe(true)
    expect(isoelectronic(sp('O'), sp('N'))).toBe(false)
  })
  it('picks the order of each 7.1 row: 1s for H and He, mixed to N, unmixed from O, ions on the parent', () => {
    // S24 "B2 through N2" / "O2 through Ne2"; S23 (Li2, Be2); OS 8.4 "Li through N"; S26 to S28 (ions); the key's order column
    for (const r of MO_WORKED) expect(orderFor(speciesOf(r)), r.id).toBe(r.order)
    expect(otherOrder('mixed')).toBe('unmixed')
    expect(otherOrder('unmixed')).toBe('mixed')
    expect(otherOrder('1s')).toBeNull()
  })
  it('moves the switch with lastMixed alone', () => {
    // engine.md §5.3: lastMixed is the one line to change if a course draws the switch elsewhere
    expect(orderFor(sp('N'), { lastMixed: 'C', ions: 'parent' })).toBe('unmixed')
    expect(orderFor(sp('O'), { lastMixed: 'O', ions: 'parent' })).toBe('mixed')
  })
})

// ---- diagrams

describe('the levels and the drawn diagram', () => {
  it('lists the levels bottom to top as engine.md §5.4 does', () => {
    // OS 8.4 Fig 8.35, 8.36 and S18 (1s); S24 left and S23 (mixed); S24 right and S23 (unmixed)
    expect(levelsOf('1s').map((l) => l.level)).toEqual(['sigma1s', 'sigma1s-star'])
    expect(levelsOf('mixed').map((l) => l.level)).toEqual(['sigma2s', 'sigma2s-star', 'pi2p', 'sigma2p', 'pi2p-star', 'sigma2p-star'])
    expect(levelsOf('unmixed').map((l) => l.level)).toEqual(['sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p', 'pi2p-star', 'sigma2p-star'])
  })
  it('marks bonding, kind and the atomic orbitals each level comes from', () => {
    // S18, S19, S21, OS 8.4 key terms: starred levels are antibonding; S24 dashed lines: σ2s, σ*2s from 2s, the rest from 2p
    for (const order of ['1s', 'mixed', 'unmixed'] as const) {
      for (const l of levelsOf(order)) {
        expect(l.bonding, l.level).toBe(!isStar(l.level))
        expect(l.kind, l.level).toBe(l.level.startsWith('pi') ? 'pi' : 'sigma')
        expect(l.orbitals.length, l.level).toBe(l.kind === 'pi' ? 2 : 1)
        expect(l.from, l.level).toBe(l.level.includes('1s') ? '1s' : l.level.includes('2s') ? '2s' : '2p')
        for (const k of l.orbitals) expect(levelOfOrbital(k)).toBe(l.level)
      }
    }
    expect(levelsOf('mixed').find((l) => l.level === 'pi2p')!.orbitals).toEqual(['pi2p-y', 'pi2p-z'])
  })
  it('P3: the period 2 diagram has 6 levels, 8 orbitals, capacity 16; the 1s diagram 2 orbitals, capacity 4', () => {
    // OS 8.4 "A total of six molecular orbitals results from the combination of the six atomic p orbitals in two atoms"
    for (const order of ['mixed', 'unmixed'] as const) {
      const d = diagram(order)
      expect(d.levels.length).toBe(6)
      expect(d.levels.flatMap((l) => l.orbitals).length).toBe(8)
      expect(d.capacity).toBe(16)
      expect(d.levels.filter((l) => l.from === '2s').flatMap((l) => l.orbitals).length).toBe(2)
      expect(d.levels.filter((l) => l.from === '2p').flatMap((l) => l.orbitals).length).toBe(6)
    }
    expect(diagram('1s').levels.flatMap((l) => l.orbitals).length).toBe(2)
    expect(diagram('1s').capacity).toBe(4)
  })
  it('P4: the two period 2 orders hold the same levels and differ only by σ2p and π2p', () => {
    // S24 (orange box)
    const m = levelsOf('mixed').map((l) => l.level)
    const u = levelsOf('unmixed').map((l) => l.level)
    expect([...m].sort()).toEqual([...u].sort())
    expect(m.filter((l, i) => l !== u[i])).toEqual(['pi2p', 'sigma2p'])
  })
  it('P5: every bonding level has an antibonding partner from the same atomic orbitals', () => {
    // OS 8.4 "one lower-energy (bonding) molecular orbital and one higher-energy (antibonding) orbital result"
    for (const order of ['1s', 'mixed', 'unmixed'] as const) {
      const ls = levelsOf(order)
      for (const l of ls.filter((x) => x.bonding)) {
        const star = ls.find((x) => x.level === `${l.level}-star`)
        expect(star, l.level).toBeDefined()
        expect(star!.from).toBe(l.from)
        expect(star!.orbitals.length).toBe(l.orbitals.length)
      }
    }
  })
  it('places the atoms\' lines between the levels S18 and S24 draw them between', () => {
    // engine.md §5.4: 1s between σ1s and σ*1s; 2s between σ2s and σ*2s; 2p between the higher bonding 2p level and π*2p
    expect(diagram('1s').atomic).toEqual([{ ao: '1s', orbitals: 1, between: ['sigma1s', 'sigma1s-star'] }])
    expect(diagram('mixed').atomic).toEqual([
      { ao: '2s', orbitals: 1, between: ['sigma2s', 'sigma2s-star'] },
      { ao: '2p', orbitals: 3, between: ['sigma2p', 'pi2p-star'] },
    ])
    expect(diagram('unmixed').atomic[1]).toEqual({ ao: '2p', orbitals: 3, between: ['pi2p', 'pi2p-star'] })
    expect(diagram('unmixed').order).toBe('unmixed')
  })
})

// ---- combine

describe('how two atomic orbitals combine', () => {
  const p = (ao: 's' | 'px' | 'py' | 'pz', phase: 1 | -1 = 1) => ({ ao, phase })
  it('follows engine.md §5.5 and is symmetric (P12)', () => {
    // S18, OS 8.4: s + s; S19, OS 8.4 Ex 8.5 (a): px + px end on; S19, Ex 8.5 (c): py + py side on;
    // Ex 8.5 (b): perpendicular orbitals cancel; S4 (b): s + px head on is σ
    const want: [ReturnType<typeof p>, ReturnType<typeof p>, string][] = [
      [p('s'), p('s'), 'sigma'], [p('s'), p('s', -1), 'sigma-star'],
      [p('px'), p('px'), 'sigma'], [p('px'), p('px', -1), 'sigma-star'],
      [p('py'), p('py'), 'pi'], [p('py'), p('py', -1), 'pi-star'], [p('pz'), p('pz'), 'pi'], [p('pz', -1), p('pz'), 'pi-star'],
      [p('px'), p('py'), 'none'], [p('px'), p('pz'), 'none'], [p('py'), p('pz'), 'none'], [p('s'), p('py'), 'none'], [p('s'), p('pz', -1), 'none'],
      [p('s'), p('px'), 'sigma'], [p('s'), p('px', -1), 'sigma-star'],
    ]
    for (const [a, b, c] of want) {
      expect(combine(a, b), `${a.ao}${a.phase} ${b.ao}${b.phase}`).toBe(c)
      expect(combine(b, a), `${b.ao}${b.phase} ${a.ao}${a.phase}`).toBe(c)
    }
  })
  it('gives S20\'s three items their derived answers', () => {
    // S20 (digest-ch8 derived answers): (a) px + px, facing lobes alike: σ; (b) px + py: none; (c) py + py, opposite colors facing: π*
    expect(combine(p('px'), p('px'))).toBe('sigma')
    expect(combine(p('px'), p('py'))).toBe('none')
    expect(combine(p('py'), p('py', -1))).toBe('pi-star')
  })
  it('puts a node between the nuclei for the two starred results only', () => {
    // OS 8.4 key terms: σ* and π* have a node between the nuclei
    expect(['sigma', 'sigma-star', 'pi', 'pi-star', 'none'].map((c) => nodeBetweenNuclei(c as 'sigma'))).toEqual([false, true, false, true, false])
  })
})

// ---- fill: the 46 rows

describe('fill: every row of the hand key', () => {
  for (const r of MO_WORKED) {
    it(r.id, () => {
      // the row's source is on the line above it in tests/mo-pool.ts
      const f = fill(speciesOf(r))
      expect(f.species).toEqual(speciesOf(r))
      expect(f.order).toBe(r.order)
      expect(f.electrons).toBe(r.electrons)
      expect(configText(f.config)).toBe(r.config)
      expect(f.config).toEqual(terms(r.config))
      expect(f.bonding).toBe(r.bonding)
      expect(f.antibonding).toBe(r.antibonding)
      expect(f.bondOrder).toBe(r.bondOrder)
      // OS 8.4: a bond order of zero means no stable bond forms
      expect(f.forms).toBe(r.bondOrder > 0)
      expect(f.unpaired).toBe(r.unpaired)
      expect(f.magnetism).toBe(r.magnetism)
      expect(f.tally).toEqual(terms(r.config).map((t) => ({ level: t.level, n: t.count, bonding: !isStar(t.level) })))
      expect(total(f.fill)).toBe(r.electrons)
      expect(bondOrder(f.fill, f.order)).toBe(r.bondOrder)
      expect(unpairedCount(f.fill)).toBe(r.unpaired)
      expect(magnetismOf(r.unpaired)).toBe(r.magnetism)
    })
  }
  it('pins O2\'s tally: σ2s 2 + σ2p 2 + π2p 4 = 8 bonding; σ*2s 2 + π*2p 2 = 4 antibonding', () => {
    // engine.md §7.1, from OS 8.4 Ex 8.6's diagram
    expect(fill(sp('O')).tally).toEqual([
      { level: 'sigma2s', n: 2, bonding: true }, { level: 'sigma2s-star', n: 2, bonding: false }, { level: 'sigma2p', n: 2, bonding: true },
      { level: 'pi2p', n: 4, bonding: true }, { level: 'pi2p-star', n: 2, bonding: false },
    ])
  })
  it('fills a π level one electron per orbital before pairing, -y first, with parallel singles', () => {
    // OS 8.4 "electrons spread out among degenerate orbitals before pairing"; OS ch6 KT Hund's rule (same spin)
    expect(fill(sp('O')).fill['pi2p-star-y']).toEqual(['up'])
    expect(fill(sp('O')).fill['pi2p-star-z']).toEqual(['up'])
    expect(fill(sp('O', -1)).fill['pi2p-star-y']).toEqual(['up', 'down'])
    expect(fill(sp('B', 1)).fill['pi2p-y']).toEqual(['up'])
    expect(fill(sp('B', 1)).fill['pi2p-z']).toEqual([])
    // keys not on the diagram are absent
    expect(fill(sp('O')).fill.sigma1s).toBeUndefined()
    expect(Object.keys(fill(sp('H')).fill).sort()).toEqual(['sigma1s', 'sigma1s-star'])
  })
  it('gives HOMO and LUMO per orbital (S33, read per orbital: D)', () => {
    // engine.md §5.14: in O2, π*2p is the HOMO and σ*2p the LUMO
    expect(fill(sp('O'))).toMatchObject({ homo: 'pi2p-star', lumo: 'sigma2p-star' })
    // B2+ holds one π2p electron: π2p is the HOMO, and the LUMO is the next level with no electrons, σ2p (SOURCES Q57,
    // lead W6 2026-12-09: a half-filled level is the HOMO, the LUMO is the next empty level up; replaces S33's per
    // orbital reading). Ne2 is full
    expect(fill(sp('B', 1))).toMatchObject({ homo: 'pi2p', lumo: 'sigma2p' })
    // O2+ and N2-: the half-filled π*2p is the HOMO, σ*2p the LUMO
    expect(fill(sp('O', 1))).toMatchObject({ homo: 'pi2p-star', lumo: 'sigma2p-star' })
    expect(fill(sp('N', -1))).toMatchObject({ homo: 'pi2p-star', lumo: 'sigma2p-star' })
    expect(fill(sp('Ne'))).toMatchObject({ homo: 'sigma2p-star', lumo: null })
  })
  it('fillCount fills any count on a diagram and refuses counts that do not fit', () => {
    // D: aufbau on the S24 orders
    expect(occ(fillCount(8, 'unmixed'), 'unmixed')).toBe('sigma2s:2 sigma2s-star:2 sigma2p:2 pi2p:1/1 pi2p-star:0/0 sigma2p-star:0')
    expect(occ(fillCount(0, 'mixed'), 'mixed')).toBe(occ(emptyFill('mixed'), 'mixed'))
    expect(() => fillCount(5, '1s')).toThrow(RangeError)
    expect(() => fillCount(-1, 'mixed')).toThrow(RangeError)
  })
})

// ---- edge cases (engine.md §7.2) and properties (§7.4)

describe('edge cases and properties', () => {
  it('P2: bond order 0 exactly when bonding = antibonding; Be2 and C2 4+ have empty π*2p and σ*2p', () => {
    // OS 8.4; digest trap 2 (S17's "all antibonding filled" is not the test)
    for (const r of MO_WORKED) expect(r.bondOrder === 0, r.id).toBe(r.bonding === r.antibonding)
    for (const s of [sp('Be'), sp('C', 4)]) {
      const f = fill(s)
      expect(f.bondOrder).toBe(0)
      expect(f.forms).toBe(false)
      for (const k of ['pi2p-star-y', 'pi2p-star-z', 'sigma2p-star'] as const) expect(count(f.fill, k)).toBe(0)
    }
    // He2 and Ne2: every antibonding level full, bond order 0 (OS 8.4, Table 8.3)
    expect(fill(sp('He')).forms).toBe(false)
    expect(fill(sp('Ne')).forms).toBe(false)
  })
  it('P1: every odd count has exactly 1 unpaired electron and is paramagnetic (18 rows)', () => {
    // HW Q35
    const odd = MO_WORKED.filter((r) => r.electrons % 2 === 1)
    expect(odd.map((r) => r.id)).toEqual(['H2+', 'H2-', 'He2+', 'Li2+', 'Li2-', 'Be2+', 'B2+', 'C2+', 'C2-', 'N2+', 'N2-', 'O2+', 'O2-', 'F2+', 'F2-', 'Ne2+', 'Be2-', 'B2-'])
    for (const r of odd) expect(fill(speciesOf(r)), r.id).toMatchObject({ unpaired: 1, magnetism: 'paramagnetic' })
  })
  it('even and paramagnetic: 2 unpaired in a half-filled π pair', () => {
    // HW Q36; engine.md §7.2
    for (const id of ['B2', 'Be2 2-', 'C2 2+', 'N2 2-', 'O2', 'F2 2+', 'O2 4+']) expect(fill(S(id)).unpaired, id).toBe(2)
  })
  it('isoelectronic pairs: C2 2- and N2 share a configuration; O2 2+ and N2 share BO and magnetism in a different order', () => {
    // HW A "isoelectronic with N2"; digest trap 3, D2
    expect(fill(sp('C', -2)).config).toEqual(fill(sp('N')).config)
    expect(fill(sp('O', 2)).bondOrder).toBe(fill(sp('N')).bondOrder)
    expect(fill(sp('O', 2)).magnetism).toBe(fill(sp('N')).magnetism)
    expect(fill(sp('O', 2)).config).not.toEqual(fill(sp('N')).config)
  })
  it('D1-sensitive rows change magnetism on the other order, never bond order', () => {
    // engine.md §7.2: B2, Be2 2-, C2 2+ (6 electrons) and C2, N2 2+, B2 2- (8) flip magnetism on the unmixed order;
    // §7.2's convention row: O2 4+ (8) on the mixed order would be (π2p)⁴, diamagnetic
    const flips = ['B2', 'Be2 2-', 'C2 2+', 'C2', 'N2 2+', 'B2 2-', 'O2 4+']
    for (const r of MO_WORKED.filter((x) => x.order !== '1s')) {
      const other = fillCount(r.electrons, otherOrder(r.order)!)
      expect(bondOrder(other, otherOrder(r.order)!), r.id).toBe(r.bondOrder)
      expect(magnetismOf(unpairedCount(other)) !== r.magnetism, r.id).toBe(flips.includes(r.id))
    }
  })
  it('P6: configuration counts add to the electron count and no term passes 2 per orbital', () => {
    // OS 8.4
    for (const r of MO_WORKED) {
      const f = fill(speciesOf(r))
      expect(f.config.reduce((s, t) => s + t.count, 0), r.id).toBe(r.electrons)
      for (const t of f.config) expect(t.count).toBeLessThanOrEqual(t.level.startsWith('pi') ? 4 : 2)
    }
  })
  it('P7: electrons taken from F2\'s π*2p raise the bond order by ½ each: F2 1, F2+ 1½, F2 2+ 2', () => {
    // HW Q47
    expect([sp('F'), sp('F', 1), sp('F', 2)].map((s) => fill(s).bondOrder)).toEqual([1, 1.5, 2])
  })
  it('P11: OpenStax Table 8.3: Li2 1, Be2 0, B2 1, C2 2, N2 3, O2 2, F2 1, Ne2 0', () => {
    // OS 8.4 Table 8.3
    expect((['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'] as const).map((el) => fill(sp(el)).bondOrder)).toEqual([1, 0, 1, 2, 3, 2, 1, 0])
  })
  it('P15: inCoreScope is true for exactly the 45 core species among all species the parser takes', () => {
    // C practice §2.1, §2.2: charges 2− to 2+, plus C2 4+ (S28)
    const want = new Set(CORE.map((r) => r.key))
    const got = new Set<string>()
    for (const el of Object.keys(MO_ATOMS) as MoAtom[]) {
      for (let q = -MO_MAX_CHARGE; q <= MO_MAX_CHARGE; q++) {
        const s = sp(el, q)
        if (checkSpecies(s) !== null) continue
        expect(parseSpecies(moId(s)).ok).toBe(true)
        if (inCoreScope(s)) got.add(moKey(s))
      }
    }
    expect(got).toEqual(want)
    // engine.md §7.1: these parse and are out of core scope
    for (const t of ['N2 4+', 'C2 4-', 'Ne2 4+', 'Li2 4-', 'O2 4+']) {
      const p = parseSpecies(t)
      expect(p.ok, t).toBe(true)
      if (p.ok) expect(inCoreScope(p.s), t).toBe(false)
    }
    expect(inCoreScope(sp('C', 4))).toBe(true)
    expect(inCoreScope(sp('H', 2))).toBe(false)
  })
  it('P8: every function leaves deep-frozen input unchanged and throws no TypeError', () => {
    // C4
    const s = deepFreeze(sp('O', -1))
    const f = deepFreeze(fill(sp('O')).fill)
    expect(() => {
      fill(s)
      valenceElectrons(s)
      moKey(s)
      orderFor(s, deepFreeze({ ...DEFAULT_MO_CONVENTION }))
      addElectron(f, 'unmixed', 'pi2p-star-y')
      removeElectron(f, 'unmixed', 'pi2p-star-y')
      flipSpin(f, 'unmixed', 'pi2p-star-y', 0)
      nextMove(s, 'unmixed', f)
      readFill(f, 'unmixed', 'O')
      configText(deepFreeze(fill(sp('O')).config))
      rank(deepFreeze([sp('O'), sp('O', 1)]), 'bond-strength')
      electronChange(s, 1)
    }).not.toThrow()
    expect(f).toEqual(fill(sp('O')).fill)
  })
})

// ---- notation

describe('notation', () => {
  it('writes levels in the slides\' form and in the xyz form', () => {
    // S24 to S28 label σ2s, σ*2s, σ2p, π2p, π*2p, σ*2p; S23 and HW A write σ2px and (π2py, π2pz); OS 8.4 Ex 8.6 (π2py, π2pz)
    expect(levelText('sigma2p-star')).toBe('σ*2p')
    expect(levelText('pi2p')).toBe('π2p')
    expect(levelText('sigma2p-star', 'xyz')).toBe('σ*2px')
    expect(levelText('pi2p-star', 'xyz')).toBe('π*2py, π*2pz')
    expect(levelText('sigma2s', 'xyz')).toBe('σ2s')
    expect(levelParts('sigma2p-star')).toEqual({ letter: 'σ', star: true, sub: '2p' })
    expect(levelParts('pi2p')).toEqual({ letter: 'π', star: false, sub: '2p' })
    expect(levelParts('sigma1s')).toEqual({ letter: 'σ', star: false, sub: '1s' })
  })
  it('writes the homework\'s configuration strings', () => {
    // HW A: C2 2-, N2 2+, F2- in xyz notation
    expect(configText(fill(sp('C', -2)).config, 'xyz')).toBe('(σ2s)²(σ*2s)²(π2py, π2pz)⁴(σ2px)²')
    expect(configText(fill(sp('N', 2)).config, 'xyz')).toBe('(σ2s)²(σ*2s)²(π2py, π2pz)⁴')
    expect(configText(fill(sp('F', -1)).config, 'xyz')).toBe('(σ2s)²(σ*2s)²(σ2px)²(π2py, π2pz)⁴(π*2py, π*2pz)⁴(σ*2px)¹')
    // HW Q47 (F2) and HW Q38 (O2-, F2+) in the slides' form
    expect(configText(fill(sp('F')).config)).toBe('(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)⁴')
    expect(configText(fill(sp('O', -1)).config)).toBe('(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)³')
    expect(configText(fill(sp('F', 1)).config)).toBe('(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)³')
    expect(configHtml(fill(sp('H')).config)).toBe('(σ1s)<sup>2</sup>')
  })
  it('writes bond orders as halves', () => {
    // engine.md §7.1 boText fixtures (HW writes both "1.5" and "1½")
    expect([boText(1.5), boText(1.5, 'decimal'), boText(0.5), boText(0.5, 'decimal'), boText(3), boText(0)]).toEqual(['1½', '1.5', '½', '0.5', '3', '0'])
  })
  it('reads a typed bond order (D-24 fixtures)', () => {
    // engine.md §7.1 parseHalf fixtures
    const ok = (t: string, value: number) => expect(parseHalf(t), JSON.stringify(t)).toEqual({ ok: true, value })
    ok('2', 2)
    for (const t of ['2.5', '2,5', '2 1/2', '5/2', '2½', ' 2.5 ']) ok(t, 2.5)
    for (const t of ['½', '1/2', '0.5']) ok(t, 0.5)
    ok('4/2', 2)
    ok('0', 0)
    for (const t of ['2.4', '1/3']) expect(parseHalf(t), t).toEqual({ ok: false, why: 'not-half' })
    for (const t of ['-1', '−1', '-½']) expect(parseHalf(t), t).toEqual({ ok: false, why: 'negative' })
    for (const t of ['two', '', '2..5', '1/0']) expect(parseHalf(t), t).toEqual({ ok: false, why: 'format' })
  })
  it('P16: boText and parseHalf round-trip every half from 0 to 4', () => {
    // D-24
    for (let x = 0; x <= 4; x += 0.5) for (const st of ['fraction', 'decimal'] as const) expect(parseHalf(boText(x, st)), `${x} ${st}`).toEqual({ ok: true, value: x })
  })
})

// ---- moves on a fill

describe('moves on a fill', () => {
  it('adds up into an empty orbital and down into a half one, and refuses a third', () => {
    // engine.md §5.9; I-09: an orbital holds at most 2
    let f = emptyFill('unmixed')
    f = must(addElectron(f, 'unmixed', 'sigma2s'))
    expect(f.sigma2s).toEqual(['up'])
    f = must(addElectron(f, 'unmixed', 'sigma2s'))
    expect(f.sigma2s).toEqual(['up', 'down'])
    expect(addElectron(f, 'unmixed', 'sigma2s')).toEqual({ ok: false, why: 'full' })
    expect(addElectron(f, 'unmixed', 'sigma1s')).toEqual({ ok: false, why: 'not-on-diagram' })
    expect(removeElectron(emptyFill('unmixed'), 'unmixed', 'sigma2p')).toEqual({ ok: false, why: 'empty' })
    expect(must(removeElectron(f, 'unmixed', 'sigma2s')).sigma2s).toEqual(['up'])
  })
  it('flips a single electron and refuses any flip on a full orbital (D-20)', () => {
    // engine.md §5.9: every flip on a full orbital would leave a same-spin pair
    const one = board('unmixed', { sigma2s: 1 })
    expect(must(flipSpin(one, 'unmixed', 'sigma2s', 0)).sigma2s).toEqual(['down'])
    const two = board('unmixed', { sigma2s: 2 })
    expect(flipSpin(two, 'unmixed', 'sigma2s', 0)).toEqual({ ok: false, why: 'same-spin' })
    expect(flipSpin(two, 'unmixed', 'sigma2s', 1)).toEqual({ ok: false, why: 'same-spin' })
    expect(flipSpin(one, 'unmixed', 'sigma2s', 1)).toEqual({ ok: false, why: 'empty' })
    // adding back next to a flipped single gives the opposite spin
    expect(must(addElectron(must(flipSpin(one, 'unmixed', 'sigma2s', 0)), 'unmixed', 'sigma2s')).sigma2s).toEqual(['down', 'up'])
  })
})

describe('free build readout', () => {
  it('reads what is on the board, names the charge and whether it is in range', () => {
    // engine.md §5.10: 12 electrons on oxygen's diagram is O2; 13 is O2- (7.1 rows)
    const o2 = readFill(fill(sp('O')).fill, 'unmixed', 'O')
    expect(o2).toMatchObject({ electrons: 12, bonding: 8, antibonding: 4, bondOrder: 2, unpaired: 2, magnetism: 'paramagnetic', charge: 0, inRange: true, issues: [] })
    expect(readFill(fill(sp('O', -1)).fill, 'unmixed', 'O')).toMatchObject({ charge: -1, inRange: true })
    // D: 6 electrons on nitrogen's diagram would be N2 4+, out of core scope (M-0012)
    expect(readFill(fillCount(6, 'mixed'), 'mixed', 'N')).toMatchObject({ charge: 4, inRange: false })
    expect(readFill(fillCount(6, 'mixed'), 'mixed')).toMatchObject({ charge: null, inRange: null })
    // engine.md §5.7: a student's board can hold more antibonding than bonding electrons
    expect(readFill(board('unmixed', { 'sigma2s-star': 2 }), 'unmixed').bondOrder).toBe(-1)
  })
  it('names the aufbau and Hund issues on the board\'s own count', () => {
    // engine.md §6.3 (skipped-level), §6.2 (paired-early is a hund-pair)
    const skipped = board('unmixed', { sigma2s: 2, 'sigma2p': 1 })
    expect(readFill(skipped, 'unmixed').issues.map((i) => i.kind)).toEqual(['aufbau'])
    const paired = board('unmixed', { sigma2s: 2, 'sigma2s-star': 2, sigma2p: 2, 'pi2p-y': 2 })
    expect(readFill(paired, 'unmixed').issues).toEqual([{ kind: 'hund-pair', level: 'pi2p', hidesUnpaired: 2 }])
  })
})

// ---- electron change and ranking

describe('adding or taking away one electron', () => {
  it('follows the table of engine.md §7.3', () => {
    // D, the PLAN.md predict hook (O2+ stronger than O2)
    expect(electronChange(sp('O'), -1)).toEqual({ result: sp('O', 1), level: 'pi2p-star', bonding: false, before: 2, after: 2.5 })
    // HW Q41e
    expect(electronChange(sp('N'), -1)).toEqual({ result: sp('N', 1), level: 'sigma2p', bonding: true, before: 3, after: 2.5 })
    // HW Q50d
    expect(electronChange(sp('C'), 1)).toEqual({ result: sp('C', -1), level: 'sigma2p', bonding: true, before: 2, after: 2.5 })
    // HW sample line ("F2- adds 1 e⁻ to σ*")
    expect(electronChange(sp('F'), 1)).toEqual({ result: sp('F', -1), level: 'sigma2p-star', bonding: false, before: 1, after: 0.5 })
    // HW Q47 ("comes out of the antibonding π*")
    expect(electronChange(sp('F'), -1)).toEqual({ result: sp('F', 1), level: 'pi2p-star', bonding: false, before: 1, after: 1.5 })
    // out of range: Ne2- does not fit the diagram
    expect(electronChange(sp('Ne'), 1)).toBeNull()
  })
  it('finds the charge with a given bond order', () => {
    // HW Q47: F2 2+ has bond order 2 (8 electrons, F2 6+, is past MO_MAX_CHARGE)
    expect(chargesForBondOrder('F', 2)).toEqual([2])
  })
})

describe('ranking a series', () => {
  for (const r of MO_SERIES) {
    it(r.id, () => {
      // the series' source is on the line above it in tests/mo-pool.ts
      expect(rank(r.members.map(S), r.key)).toEqual({ key: r.key, groups: r.groups, noBond: r.noBond, mixedElements: r.mixedElements })
    })
  }
  it('ranks bond order 0 last for stability and bond order, and refuses bond length across elements', () => {
    // S22, S28; I-03: no source ranks bond lengths across elements
    expect(rank(series('q41c').members.map(S), 'bond-order').groups).toEqual([['li2'], ['be2-p1'], ['be2']])
    expect(rank(series('q41c').members.map(S), 'stability').noBond).toEqual([])
    expect(() => rank(series('q41c').members.map(S), 'bond-length')).toThrow(RangeError)
    expect(() => rank(series('s29').members.map(S), 'bond-length')).not.toThrow()
    expect(() => rank(series('o2l').members.map(S), 'bond-length')).not.toThrow()
  })
})

// ---- K0: one atom's boxes

describe('one atom\'s boxes', () => {
  it('P13: fills 1s, 2s, then 2p with one electron per box first', () => {
    // OS 6.4 (carbon's 2p electrons unpaired in two boxes); S9 draws C 2s↑↓ 2p ↑ ↑ _
    expect(atomBoxes('H')).toEqual(['1s'])
    expect(atomBoxes('He')).toEqual(['1s'])
    expect(atomBoxes('O')).toEqual(['1s', '2s', '2p-x', '2p-y', '2p-z'])
    // OQ-A-06 (PM-2026-11-27-words): an empty subshell is not written, so Li is '1s² 2s¹' (OS 6.4 writes it that way)
    const want: Record<MoAtom, string> = { H: '1s¹', He: '1s²', Li: '1s² 2s¹', Be: '1s² 2s²', B: '1s² 2s² 2p¹', C: '1s² 2s² 2p²', N: '1s² 2s² 2p³', O: '1s² 2s² 2p⁴', F: '1s² 2s² 2p⁵', Ne: '1s² 2s² 2p⁶' }
    for (const el of Object.keys(want) as MoAtom[]) expect(atomConfigText(atomGroundFill(el)), el).toBe(want[el])
    expect(atomGroundFill('C')).toEqual({ '1s': ['up', 'down'], '2s': ['up', 'down'], '2p-x': ['up'], '2p-y': ['up'], '2p-z': [] })
    // A's live line leaves 2p out while its boxes are empty (OQ-A-06), and writes it once one electron is in
    expect(atomConfigText({ '1s': ['up', 'down'], '2s': ['up', 'down'], '2p-x': [], '2p-y': [], '2p-z': [] })).toBe('1s² 2s²')
    expect(atomConfigText({ '1s': ['up', 'down'], '2s': [], '2p-x': [], '2p-y': [], '2p-z': [] })).toBe('1s²')
    expect(atomConfigText({ '1s': ['up', 'down'], '2s': ['up'], '2p-x': [], '2p-y': ['up'], '2p-z': [] })).toBe('1s² 2s¹ 2p¹')
    expect(atomConfigText({ '1s': [], '2s': [], '2p-x': [], '2p-y': [], '2p-z': [] })).toBe('')
    for (const el of Object.keys(want) as MoAtom[]) expect(atomConfigText(atomGroundFill(el)), el).not.toMatch(/⁰/)
  })
  it('counts the unpaired electrons of each atom', () => {
    // OS 6.4 ground states: H 1, Li 1, Be 0, B 1, C 2, N 3, O 2, F 1, He 0, Ne 0 (engine.md §6.2 unpaired-atom)
    const want: Record<MoAtom, number> = { H: 1, He: 0, Li: 1, Be: 0, B: 1, C: 2, N: 3, O: 2, F: 1, Ne: 0 }
    for (const el of Object.keys(want) as MoAtom[]) expect(atomUnpaired(el), el).toBe(want[el])
  })
})

// ---- the next right move (hints)

describe('nextMove: one fixture per issue kind (engine.md §7.5 "G3 next move")', () => {
  const O = 'unmixed'
  const O2 = { sigma2s: 2, 'sigma2s-star': 2, sigma2p: 2, 'pi2p-y': 2, 'pi2p-z': 2 } as const
  it('total short: the missing π*2p orbital', () => {
    // engine.md §5.9: Hund, the orbital holding fewer
    expect(nextMove(sp('O'), O, board(O, { ...O2, 'pi2p-star-y': 1 }))).toEqual({ add: 'pi2p-star-z' })
  })
  it('total short, gate M1: the empty π2p orbital, never a second electron in π2p-y', () => {
    expect(nextMove(sp('O'), O, board(O, { sigma2s: 2, 'sigma2s-star': 2, sigma2p: 2, 'pi2p-y': 1 }))).toEqual({ add: 'pi2p-z' })
  })
  it('total short, gate M1: O2- holding O2\'s 12 pairs π*2p-y at a tie', () => {
    expect(nextMove(sp('O', -1), O, fill(sp('O')).fill)).toEqual({ add: 'pi2p-star-y' })
  })
  it('total over: O2 2+ on O2\'s 12 takes from π*2p-z', () => {
    expect(nextMove(sp('O', 2), O, fill(sp('O')).fill)).toEqual({ remove: 'pi2p-star-z' })
  })
  it('over-full (direct state): moves the third σ2s electron up to σ*2s', () => {
    const f: Fill = { ...fill(sp('O')).fill, sigma2s: ['up', 'down', 'up'], 'sigma2s-star': ['up'] }
    expect(nextMove(sp('O'), O, f)).toEqual({ move: { from: 'sigma2s', to: 'sigma2s-star' } })
  })
  it('same-spin pair (direct state): takes one off', () => {
    const f: Fill = { ...fill(sp('O')).fill, sigma2s: ['up', 'up'] }
    expect(nextMove(sp('O'), O, f)).toEqual({ remove: 'sigma2s' })
  })
  it('skipped level: N2 with σ*2s empty moves a π*2p electron down', () => {
    const f = board('mixed', { sigma2s: 2, 'pi2p-y': 2, 'pi2p-z': 2, sigma2p: 2, 'pi2p-star-y': 1, 'pi2p-star-z': 1 })
    expect(nextMove(sp('N'), 'mixed', f)).toEqual({ move: { from: 'pi2p-star-z', to: 'sigma2s-star' } })
  })
  it('hund pair: splits the π*2p pair', () => {
    expect(nextMove(sp('O'), O, board(O, { ...O2, 'pi2p-star-y': 2 }))).toEqual({ move: { from: 'pi2p-star-y', to: 'pi2p-star-z' } })
  })
  it('hund spin (flipSpin): takes off the single whose spin differs', () => {
    const f = must(flipSpin(board(O, { ...O2, 'pi2p-star-y': 1, 'pi2p-star-z': 1 }), O, 'pi2p-star-z', 0))
    expect(nextMove(sp('O'), O, f)).toEqual({ remove: 'pi2p-star-z' })
  })
  it('on-atoms: H2 with one electron still on an atom line adds to σ1s', () => {
    expect(nextMove(sp('H'), '1s', board('1s', { sigma1s: 1 }))).toEqual({ add: 'sigma1s' })
  })
  it('right fill: null', () => {
    expect(nextMove(sp('O'), O, fill(sp('O')).fill)).toBeNull()
  })
})

/** engine.md §5.9's matching of degenerate sets to the board, rewritten here to count the moves P14 allows. */
function matchedTarget(n: number, order: MoOrder, f: Fill): Map<OrbitalKey, number> {
  const t = new Map<OrbitalKey, number>()
  const ref = fillCount(n, order)
  for (const l of levelsOf(order)) {
    if (l.orbitals.length === 1) {
      t.set(l.orbitals[0]!, count(ref, l.orbitals[0]!))
      continue
    }
    const [y, z] = l.orbitals as [OrbitalKey, OrbitalKey]
    const T = count(ref, y) + count(ref, z)
    const by = count(f, y)
    const bz = count(f, z)
    let ty = Math.ceil(T / 2)
    let tz = Math.floor(T / 2)
    if (T === 1 && by === 0 && bz > 0) [ty, tz] = [0, 1]
    if (T === 3 && bz > by) [ty, tz] = [1, 2]
    t.set(y, ty)
    t.set(z, tz)
  }
  return t
}

describe('nextMove properties', () => {
  // distinct (order, count) of the core species: nextMove depends on the species through these two only
  const cases = [...new Map(CORE.map((r) => [`${r.order} ${r.electrons}`, r])).values()]
  it('P14: from every board of 0 to n electrons built with addElectron, the hints reach the right fill with no wasted move', () => {
    // A ladder §2.2, B steps-g1-g3 §5.3
    for (const r of cases) {
      const s = speciesOf(r)
      const keys = levelsOf(r.order).flatMap((l) => l.orbitals)
      const target = occ(fillCount(r.electrons, r.order), r.order)
      const vec = keys.map(() => 0)
      for (;;) {
        const sum = vec.reduce((a, b) => a + b, 0)
        if (sum <= r.electrons) {
          const start = board(r.order, Object.fromEntries(keys.map((k, i) => [k, vec[i]!])))
          const t = matchedTarget(r.electrons, r.order, start)
          let surplus = 0
          let deficit = 0
          for (const k of keys) {
            const d = count(start, k) - t.get(k)!
            if (d > 0) surplus += d
            else deficit -= d
          }
          let f = start
          let moves = 0
          for (let m = nextMove(s, r.order, f); m !== null; m = nextMove(s, r.order, f)) {
            f = applyMove(f, r.order, m)
            if (++moves > 40) throw new Error(`${r.id}: no end from ${occ(start, r.order)}`)
          }
          expect(occ(f, r.order), `${r.id} from ${occ(start, r.order)}`).toBe(target)
          if (moves !== Math.max(surplus, deficit)) expect(moves, `${r.id} from ${occ(start, r.order)}`).toBe(Math.max(surplus, deficit))
        }
        let i = 0
        while (i < vec.length && vec[i] === 2) vec[i++] = 0
        if (i === vec.length) break
        vec[i]!++
      }
    }
  })
  it('P14: the direct-state and flipped fixtures reach the right fill too', () => {
    // engine.md §7.4 P14 "and from each G3 fixture"
    const O = 'unmixed'
    const starts: Fill[] = [
      { ...fill(sp('O')).fill, sigma2s: ['up', 'down', 'up'], 'sigma2s-star': ['up'] },
      { ...fill(sp('O')).fill, sigma2s: ['up', 'up'] },
      { ...fill(sp('O')).fill, sigma2s: ['down', 'down'] },
      must(flipSpin(fill(sp('O')).fill, O, 'pi2p-star-z', 0)),
      must(flipSpin(fill(sp('O')).fill, O, 'pi2p-star-y', 0)),
    ]
    for (const start of starts) {
      let f = start
      let moves = 0
      for (let m = nextMove(sp('O'), O, f); m !== null; m = nextMove(sp('O'), O, f)) {
        f = applyMove(f, O, m)
        if (++moves > 10) throw new Error('no end')
      }
      expect(occ(f, O)).toBe(occ(fill(sp('O')).fill, O))
      expect(readFill(f, O).issues).toEqual([])
    }
  })
  it('P17: k hints from an empty board build fillCount(k) one add at a time, never pairing early', () => {
    // OS 8.4 "electrons spread out among degenerate orbitals before pairing"; A ladder §2.2 (gate M1)
    for (const r of CORE) {
      const s = speciesOf(r)
      let f = emptyFill(r.order)
      for (let k = 1; k <= r.electrons; k++) {
        const m = nextMove(s, r.order, f)
        expect(m && 'add' in m, `${r.id} move ${k}`).toBe(true)
        f = applyMove(f, r.order, m!)
        expect(occ(f, r.order), `${r.id} after ${k}`).toBe(occ(fillCount(k, r.order), r.order))
        expect(readFill(f, r.order).issues.filter((i) => i.kind === 'hund-pair'), `${r.id} after ${k}`).toEqual([])
      }
      expect(nextMove(s, r.order, f)).toBeNull()
    }
  })
})

describe('review fixes (second session, 2026-11-26)', () => {
  it('parseSpecies reads one written form: one element symbol with the count 2', () => {
    // engine.md §5.1: one way to write a species, as problems.ts ids
    for (const t of ['OO', 'O1O1', 'O2O0', 'O02', 'H1H1+']) expect(parseSpecies(t), t).toEqual({ ok: false, why: 'format' })
    expect(parseSpecies('O3')).toEqual({ ok: false, why: 'not-diatomic' })
    expect(parseSpecies('CN-')).toEqual({ ok: false, why: 'heteronuclear' })
  })
  it('parseHalf compares exact halves, digit by digit', () => {
    // engine.md §5.8: a number that is not a multiple of ½ gives not-half
    expect(parseHalf('2.5000000001')).toEqual({ ok: false, why: 'not-half' })
    expect(parseHalf('2.50')).toEqual({ ok: true, value: 2.5 })
    expect(parseHalf('10/4')).toEqual({ ok: true, value: 2.5 })
  })
  it('the shared tables are frozen (C4)', () => {
    expect(Object.isFrozen(MO_ATOMS)).toBe(true)
    expect(Object.isFrozen(MO_ATOMS.O.outer)).toBe(true)
    expect(Object.isFrozen(DEFAULT_MO_CONVENTION)).toBe(true)
  })
  it('electronChange stays inside core scope, so no G3c item names an unchecked species (M-0012)', () => {
    // C2 2+ −1 would be C2 3+, and O2 2+ −1 O2 3+: no hand table covers either
    expect(electronChange(sp('C', 2), -1)).toBeNull()
    expect(electronChange(sp('O', 2), -1)).toBeNull()
    expect(electronChange(sp('N', -2), 1)).toBeNull()
    expect(electronChange(sp('O', 1), -1)).not.toBeNull()
  })
  it('nextMove takes the down single off when the lower single points down, so the hint does not loop', () => {
    // engine.md §5.9 step 5 (the review found that removing the up single would be added back up)
    const O = 'unmixed'
    const f = must(flipSpin(board(O, { sigma2s: 2, 'sigma2s-star': 2, sigma2p: 2, 'pi2p-y': 2, 'pi2p-z': 2, 'pi2p-star-y': 1, 'pi2p-star-z': 1 }), O, 'pi2p-star-y', 0))
    expect(nextMove(sp('O'), O, f)).toEqual({ remove: 'pi2p-star-y' })
  })
  it('nextMove throws a RangeError when the board\'s diagram cannot hold the species', () => {
    // engine.md §5.1: misuse is loud
    expect(() => nextMove(sp('O'), '1s', emptyFill('1s'))).toThrow(RangeError)
  })
})
