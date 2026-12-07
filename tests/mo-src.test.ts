// M-SRC (2026-12-05): the changes that come from the sourced research in plan/final/SOURCES-2026-11-30.md and the lead's
// rulings on it (BUILD-LOG 2026-11-30, Q36, Q37, Q41). Every expected answer below is typed from the quoted source or
// from SOURCES' recommended line, never from what the code returns (root AGENTS.md R5, src/chem C2). The panel-level
// G5.2 tests sit in tests/mo-flow.test.ts's M-SRC section.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { againstMeasured, fill, parseMoKey, type MoSpecies } from '../src/chem/mo'
import { g72Parts } from '../src/modules/mo/actions'
import { BOND_ORDER_0_MAGNET, g52RightId, LESSONS, MODULE_SHOTS, placeSpecies } from '../src/modules/mo/flow'
import { compareItems } from '../src/modules/mo/practice/deck'
import { longestAsk, stableAsk, strongerAsk } from '../src/modules/mo/practice/items'
import { CROSS_SERIES, knownOf, openRows, POOL, SERIES_SHEETS } from '../src/modules/mo/practice/pool'
import { FOUND_CARDS } from '../src/modules/mo/foundations/cards'
import { text, WORDS, type WordId } from '../src/modules/mo/words'

const sp = (key: string): MoSpecies => {
  const p = parseMoKey(key)
  if (!p.ok) throw new Error(key)
  return p.s
}

// ---------------------------------------------------------------------------------------------
// Q36: the G5.2 right lines (OS 8.4) and the bond order 0 skip

describe('Q36: G5.2 right lines from OS 8.4 (SOURCES §Q36 Recommendation, words rows)', () => {
  // the para line is SOURCES §Q36's line with "molecule or ion" for "molecule" (words-draft review m18); the others as SOURCES words them
  it('para (u = 2), para (u = 1) and dia read as SOURCES §Q36 words them (para with review m18\'s "or ion"), the species swapped in', () => {
    expect(text('w.g5-2.right.para', { S: 'O2', u: 2 })).toBe('O2 is paramagnetic because it has 2 unpaired electrons, so a magnet pulls it in. Even 1 unpaired electron makes a molecule or ion paramagnetic.')
    expect(text('w.g5-2.right.para-one', { S: 'O2+' })).toBe('O2+ is paramagnetic because it has 1 unpaired electron, so a magnet pulls it in.')
    expect(text('w.g5-2.right.dia', { S: 'N2' })).toBe('N2 is diamagnetic: every electron is paired. A magnet pushes it away, but too weakly to see.')
  })
  it('bond order 0 keeps the line with no magnet: OS 8.4: Be2 and Ne2 "do not exist", helium "exists as discrete atoms"', () => {
    expect(text('w.g5-2.right.dia-nobond', { S: 'He2' })).toBe('He2 is diamagnetic: every electron is paired.')
  })
  it('g52RightId picks the row by unpaired count and bond order (He2, Be2, Ne2, C2 4+ bond order 0; HW Q41, OS 8.4, S29)', () => {
    const want: Record<string, WordId> = {
      h2: 'w.g5-2.right.dia', // tests/mo-pool.ts H2 row (HW Q41a): (σ1s)², bond order 1, diamagnetic
      'h2-p1': 'w.g5-2.right.para-one', // HW Q41a: 1 electron
      he2: 'w.g5-2.right.dia-nobond', // OS 8.4: "The bond order in a hypothetical dihelium molecule would be zero"
      be2: 'w.g5-2.right.dia-nobond', // OS 8.4: "Be2 and Ne2 molecules would have a bond order of 0"
      ne2: 'w.g5-2.right.dia-nobond',
      'c2-p4': 'w.g5-2.right.dia-nobond', // S29: C2 4+ has no bond
      b2: 'w.g5-2.right.para', // tests/mo-pool.ts B2 row (D from S24's "B2 through N2" diagram): 2 unpaired electrons
      n2: 'w.g5-2.right.dia', // SOURCES §Q36, OS 8.4 Check Your Learning: "N2 has a bond order of 3 and is diamagnetic"
      o2: 'w.g5-2.right.para', // SOURCES §Q36, OS 8.4 Example 8.6: "two unpaired electrons"
      'o2-p1': 'w.g5-2.right.para-one', // derived: O2+ loses one π*2p electron
    }
    for (const [k, id] of Object.entries(want)) expect(g52RightId(sp(k)), k).toBe(id)
  })
  it('every bond order 0 species in the pool is diamagnetic, so no bond order 0 line needs a paramagnetic form', () => {
    for (const k of POOL) {
      const f = fill(sp(k))
      if (f.bondOrder === 0) expect(f.unpaired, k).toBe(0)
    }
  })
  it('the bond order 0 magnet rule names every bond order 0 species of the pool (typed: OS 8.4 He2, Be2, Ne2; S29 C2 4+; derived 4 and 16 electron ions)', () => {
    const typed = ['He2', 'Be2', 'Ne2', 'C2 4+', 'H2 2-', 'Li2 2-', 'B2 2+', 'F2 2-']
    expect([...(BOND_ORDER_0_MAGNET.species as readonly string[])].sort()).toEqual([...typed].sort())
    expect(BOND_ORDER_0_MAGNET).toMatchObject({ shot: 'H7', part: 'magnet', play: 'none' })
    // by name (review w5-msrc-code m3): a misspelt name would leave its species' magnet playing
    const fromEngine = POOL.filter((k) => fill(sp(k)).bondOrder === 0).map((k) => placeSpecies(k))
    expect([...fromEngine].sort()).toEqual([...typed].sort())
  })
  it('the rule sits first in every lesson list that names the magnet, and in the module list', () => {
    for (const l of Object.values(LESSONS)) {
      const i = l.shots.findIndex((r) => r.shot === 'H7' && r.part === 'magnet' && r.play !== 'none')
      if (i >= 0) expect(l.shots.indexOf(BOND_ORDER_0_MAGNET), l.id).toBeGreaterThanOrEqual(0)
      if (i >= 0) expect(l.shots.indexOf(BOND_ORDER_0_MAGNET), l.id).toBeLessThan(i)
    }
    expect(MODULE_SHOTS).toContain(BOND_ORDER_0_MAGNET)
  })
  it('the magnet look: a diamagnetic head never moves the pair view (no push; OS 8 intro "no visible interactions")', () => {
    const css = readFileSync(join(__dirname, '../src/modules/mo/mo.css'), 'utf8')
    const dia = css.split('\n').filter((l) => l.includes("[data-mag='diamagnetic']"))
    expect(dia.length).toBeGreaterThan(0)
    for (const l of dia) expect(l).not.toMatch(/translate|transform/)
    expect(css).toMatch(/\[data-mag='paramagnetic'\] \.mo-pv \{ translate: 6px 0; \}/)
  })
})

// ---------------------------------------------------------------------------------------------
// Q37: the two pool guards (measured data runs against the rule)

describe('Q37: againstMeasured, from the measured values in SOURCES §Q37', () => {
  it('Li2 and Li2+ never share a strength item: CRC D°298 Li2 105.0, Li2+ 137.3 kJ/mol', () => {
    expect(againstMeasured([sp('li2'), sp('li2-p1')], 'bond-strength')).toBe(true)
    expect(againstMeasured([sp('li2-p1'), sp('be2'), sp('li2')], 'stability')).toBe(true)
    expect(againstMeasured([sp('li2'), sp('li2-p1')], 'bond-length')).toBe(false)
    expect(againstMeasured([sp('li2'), sp('li2-p1')], 'bond-order')).toBe(false)
  })
  it('C2 and C2- never share a length item: NIST re C2 1.24253, C2- 1.26821 Å', () => {
    expect(againstMeasured([sp('c2'), sp('c2-m1')], 'bond-length')).toBe(true)
    expect(againstMeasured([sp('c2'), sp('c2-m1')], 'bond-strength')).toBe(false)
  })
  it('the course pairs the sources agree with are not guarded (HW Q41c, Q50; S28)', () => {
    expect(againstMeasured([sp('li2'), sp('be2-p1'), sp('be2')], 'bond-strength')).toBe(false)
    expect(againstMeasured([sp('c2-m1'), sp('c2-p1')], 'bond-length')).toBe(false)
    expect(againstMeasured([sp('c2'), sp('c2-p2'), sp('c2-p4')], 'bond-length')).toBe(false)
  })
})

/** Each strength or length question a pool can draw, as [where, ranking key, members]. */
type Item = [string, 'bond-strength' | 'stability' | 'bond-length', string[]]
const guarded = (items: readonly Item[]): Item[] => items.filter(([, key, keys]) => againstMeasured(keys.map(sp), key))

function guidedItems(): Item[] {
  const out: Item[] = []
  for (const l of Object.values(LESSONS)) {
    for (const entry of Object.values(l.pools).flat()) {
      if (!entry.startsWith('series:')) continue
      const keys = entry.slice(7).split(',')
      // part a asks the shortest bond (words-steps w.g7-2.q.a), so it is a length question (review w5-msrc-code m1)
      for (const part of g72Parts(keys.map(sp))) out.push([`${l.id} ${entry} G7.2 ${part}`, part === 'c' ? 'stability' : part === 'b' ? 'bond-strength' : 'bond-length', keys])
    }
  }
  return out
}
function practiceItems(): Item[] {
  const out: Item[] = []
  for (const s of SERIES_SHEETS) {
    out.push([`sheet ${s.id} stable`, 'stability', [...s.keys]])
    if (s.length) out.push([`sheet ${s.id} longest`, 'bond-length', [...s.keys]])
  }
  for (const c of CROSS_SERIES) out.push([`cross ${c.join(',')}`, 'bond-strength', [...c]])
  // the generated quiz: every same-element "stronger bond" pair of every row, for each set of known lessons
  for (const k of [knownOf([], true), knownOf(['L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13'])]) for (const row of openRows(k).filter((r) => !r.startsWith("pair:"))) for (const keys of compareItems(row, k)) out.push([`quiz ${row} ${keys.join(',')}`, 'bond-strength', keys])
  return out
}

describe('Q37: no item puts a guarded pair in that kind of question (lead ruling: never Li2/Li2+ in a strength item, never C2/C2- in a length item)', () => {
  it('the sweep finds a planted guarded item (so a green sweep means something)', () => {
    expect(guarded([['planted', 'bond-strength', ['li2', 'li2-p1']], ['planted', 'bond-length', ['c2-m1', 'c2']], ['fine', 'bond-length', ['li2', 'li2-p1']]]).map((x) => x[2].join())).toEqual(['li2,li2-p1', 'c2-m1,c2'])
  })
  it('guided: every G7.2 part of every series in every lesson pool (L13, L14)', () => {
    const items = guidedItems()
    expect(items.length).toBeGreaterThan(20)
    expect(guarded(items)).toEqual([])
  })
  it('practice: series sheets, cross-element items and the generated quiz items', () => {
    const items = practiceItems()
    expect(items.some(([w]) => w.startsWith('quiz '))).toBe(true)
    expect(guarded(items)).toEqual([])
  })
  it('the practice asks refuse a guarded pair outright', () => {
    expect(() => strongerAsk(['li2', 'li2-p1'])).toThrow(/measured/)
    expect(() => stableAsk(['li2-p1', 'li2'])).toThrow(/measured/)
    expect(() => longestAsk(['c2', 'c2-m1'])).toThrow(/measured/)
    expect(() => strongerAsk(['c2', 'c2-m1'])).not.toThrow()
  })
})

// ---------------------------------------------------------------------------------------------
// Q41: the L2 and L3 lines (OS 8.4) and C20 (OS 7.5)

describe('Q41: the 1s lessons say what OS 8.4 says (SOURCES §Q41)', () => {
  it('L2, F2-1 (σ1s placed): the in-phase reason and "attracted by both nuclei at once"', () => {
    expect(text('w.f2-1.right1')).toBe('In phase, the two waves add and put more electron density between the nuclei. Electrons there are attracted by both nuclei at once, so σ1s is lower in energy than either 1s orbital.')
  })
  it('the W-MO-69 card (σ1s placed level) gives the same reason, in the book\'s word "attracted"', () => {
    const c = FOUND_CARDS['f2-1:sigma-level-with-atoms']!
    expect(c.why).toBe('w.fc.f2-1.sigma-level-with-atoms.why')
    expect(text(c.why as WordId)).toBe('In σ1s, more electron density sits between the nuclei, and electrons there are attracted by both nuclei at once.')
  })
  it('L3, F2-5 (He2): the 2 in σ*1s cancel the 2 in σ1s (OS 8.4: "offset", "net energy change would be zero")', () => {
    expect(text('w.f2-5.reveal')).toBe('He2 would have 2 electrons in σ1s and 2 in σ*1s. The 2 in σ*1s cancel the 2 in σ1s, so two helium atoms don\'t form a bond.')
  })
  it('no row says antibonding electrons raise the energy more than bonding ones lower it (dropped: not in OS 8.4)', () => {
    for (const [id, w] of Object.entries(WORDS)) expect(w, id).not.toMatch(/raise[sd]?\b.*\bmore than\b.*\blower|more than .* lower(s|ed)? (it|the energy)/i)
  })
  it('C20 (OS 7.5: bond energy is "the energy required to break it"): the W-MO-68 answer keeps "takes energy to break"', () => {
    expect(text('w.fc.f2-1.sigma-above-atoms.answer')).toMatch(/A bond takes energy to break/)
  })
})
