// M-EXTRAS: the chemistry of the two extra lessons (src/chem/mo-ext.ts), held against answers worked by hand from the
// sources (C2: never from what the code returns). Sources, as plan/final/SOURCES-2026-11-30.md §Q57 quotes them:
//   S30  course slide: CN⁻'s diagram, "The less electronegative atom is higher in energy", levels 2σ, 2σ*, 1π, 3σ, 1π*,
//        3σ*, 3σ labeled HOMO.
//   S33  course slide: HOMO and LUMO defined (highest occupied, lowest unoccupied molecular orbital).
//   LT   LibreTexts CH 215 §3.4.8 (CO): serial labels by type; "the HOMO is the 3σ orbital" for CO (10 valence
//        electrons, the same set of labels as S30).
//   Rz   Rzepa, the MOs of CN⁻: the highest filled level is a σ level above the filled π pair; the lowest empty level
//        is the π* pair.
//   CP   ChemPRIME §21.08: ozone's σ bonds and lone pairs use 14 of the 18 valence electrons; 4 are π electrons; the
//        bonding and nonbonding π levels are filled; each O–O bond order is 1½; the nonbonding pair is "half on the
//        left oxygen and half on the right".
//   S31  course slide: three O 2p orbitals make π (no node), nb (one node, through the middle O), π* (two nodes).
//   EN   the course electronegativity table (src/chem/polarity.ts COURSE_EN, Lewis step 6): C 2.5, N 3.0.
import { describe, expect, it } from 'vitest'

import { fill, parseMoKey } from '../src/chem/mo'
import * as X from '../src/chem/mo-ext'

const sp = (k: string) => {
  const p = parseMoKey(k)
  if (!p.ok) throw new Error(k)
  return p.s
}

describe('X1: CN⁻ worked by hand (S30, LT, Rz)', () => {
  it('10 valence electrons: 4 from carbon, 5 from nitrogen and 1 from the charge', () => {
    expect(X.CN_COUNT).toEqual({ C: 4, N: 5, charge: 1, total: 10 })
  })
  it("the slide's labels, bottom to top: 2σ, 2σ*, 1π, 3σ, 1π*, 3σ*", () => {
    expect(X.CN_LEVELS.map(X.heteroText)).toEqual(['2σ', '2σ*', '1π', '3σ', '1π*', '3σ*'])
  })
  it('CO takes the same label set: a 10-electron two-element diagram on the N2 order (LT)', () => {
    expect(X.heteroLabels('mixed').map((l) => l.text)).toEqual(['2σ', '2σ*', '1π', '3σ', '1π*', '3σ*'])
    // every σ level's number runs up from 2 and the π levels from 1, a star kept with its partner's number (LT)
    expect(X.heteroLabels('mixed').map((l) => `${l.n}${l.letter}${l.star ? '*' : ''}`)).toEqual(['2σ', '2σ*', '1π', '3σ', '1π*', '3σ*'])
  })
  it('per level: 2σ 2, 2σ* 2, 1π 4, 3σ 2, 1π* 0, 3σ* 0', () => {
    expect(X.levelCounts(X.cnFill(), 'mixed').map((t) => t.n)).toEqual([2, 2, 4, 2, 0, 0])
  })
  it('bond order 3, no unpaired electron (ladder X1, derived from S30)', () => {
    expect(X.cnFacts()).toMatchObject({ bonding: 8, antibonding: 2, bondOrder: 3, unpaired: 0 })
  })
  it('HOMO 3σ (S30 labels it), LUMO 1π* (Rz: the π* pair is the lowest empty level)', () => {
    const f = X.frontier(X.cnFill(), 'mixed')
    expect(X.heteroText(f.homo!)).toBe('3σ')
    expect(X.heteroText(f.lumo!)).toBe('1π*')
  })
  it("carbon's orbitals sit higher: carbon is the less electronegative of the two (S30, EN)", () => {
    expect(X.CN_EN).toEqual({ C: 2.5, N: 3.0 })
    expect(X.higherAtom('C', 'N')).toBe('C')
    expect(X.higherAtom('N', 'C')).toBe('C')
  })
})

describe('X1: HOMO and LUMO on the pool (S33 definitions; ladder X1 table)', () => {
  const HAND: Record<string, [string, string]> = { n2: ['sigma2p', 'pi2p-star'], f2: ['pi2p-star', 'sigma2p-star'], c2: ['pi2p', 'sigma2p'] }
  for (const [k, [homo, lumo]] of Object.entries(HAND))
    it(`${k}: HOMO ${homo}, LUMO ${lumo}`, () => {
      const f = fill(sp(k))
      expect(X.frontier(f.fill, f.order)).toEqual({ homo, lumo })
      // the engine's own reading agrees on these closed-shell molecules
      expect([f.homo, f.lumo]).toEqual([homo, lumo])
    })
  it('the pool is closed-shell: no unpaired electron, so the LUMO is the level right over the HOMO (lead ruling Q57)', () => {
    for (const k of X.X1_POOL) expect(fill(sp(k)).unpaired).toBe(0)
    expect(X.X1_POOL).toEqual(['n2', 'f2', 'c2'])
  })
})

describe('X1: what a wrong pick shows (W-MO-51 to W-MO-54)', () => {
  const cn = X.frontierCase('cn')
  it('W-MO-52: the top level, empty, as the HOMO; the bottom level, full, as the LUMO', () => {
    expect(X.frontierIdeas(cn, 'homo', 'sigma2p-star')).toEqual(['homo-top'])
    expect(X.frontierIdeas(cn, 'lumo', 'sigma2s')).toEqual(['lumo-bottom'])
  })
  it('W-MO-53: HOMO and LUMO swapped', () => {
    expect(X.frontierIdeas(cn, 'homo', 'pi2p-star')).toEqual(['homo-is-lumo'])
    expect(X.frontierIdeas(cn, 'lumo', 'sigma2p')).toEqual(['lumo-is-homo'])
  })
  it("W-MO-54: CN⁻'s 1π taken as the HOMO (the O2 order read on CN⁻)", () => {
    expect(X.frontierIdeas(cn, 'homo', 'pi2p')).toEqual(['cn-homo-pi'])
  })
  it('the rest: an empty level or a lower filled level as the HOMO; a filled or a higher empty level as the LUMO', () => {
    const f2 = X.frontierCase('f2')
    // F2: σ2s, σ*2s, σ2p, π2p, π*2p filled; σ*2p empty and on top
    expect(X.frontierIdeas(f2, 'homo', 'sigma2p-star')).toEqual(['homo-is-lumo'])
    expect(X.frontierIdeas(f2, 'homo', 'pi2p')).toEqual(['homo-low'])
    expect(X.frontierIdeas(f2, 'lumo', 'pi2p')).toEqual(['lumo-filled'])
    const c2 = X.frontierCase('c2')
    // C2: σ2p, π*2p and σ*2p empty; σ2p is the LUMO
    expect(X.frontierIdeas(c2, 'homo', 'pi2p-star')).toEqual(['homo-empty'])
    expect(X.frontierIdeas(c2, 'lumo', 'pi2p-star')).toEqual(['lumo-high'])
    expect(X.frontierIdeas(c2, 'homo', 'pi2p')).toEqual([])
    expect(X.frontierIdeas(c2, 'lumo', 'sigma2p')).toEqual([])
  })
  it('W-MO-51: the more electronegative atom put higher', () => {
    expect(X.sideIdeas('N')).toEqual(['en-reversed'])
    expect(X.sideIdeas('C')).toEqual([])
  })
  it("CN⁻'s count: the charge left out (9), taken away (8), the atomic numbers (13 and 14)", () => {
    expect(X.cnCountIdeas(10)).toEqual([])
    expect(X.cnCountIdeas(9)).toEqual(['charge-left-out'])
    expect(X.cnCountIdeas(8)).toEqual(['charge-wrong-way'])
    expect(X.cnCountIdeas(13)).toEqual(['atomic-numbers'])
    expect(X.cnCountIdeas(14)).toEqual(['atomic-numbers'])
    expect(X.cnCountIdeas(11)).toEqual(['count-other'])
  })
})

describe('X2: ozone worked by hand (CP, S31)', () => {
  it('18 valence electrons; σ bonds and lone pairs use 14; 4 are π electrons', () => {
    expect(X.OZONE.valence).toBe(18)
    expect(X.OZONE.sigmaAndLone).toBe(14)
    expect(X.OZONE.pi).toBe(4)
  })
  it('three π levels: bonding with no node, nonbonding with 1 node (through the middle oxygen), antibonding with 2', () => {
    expect(X.OZONE_LEVELS.map((l) => [l, X.OZONE.nodes[l]])).toEqual([
      ['pi', 0],
      ['nb', 1],
      ['pi-star', 2],
    ])
  })
  it('the 4 π electrons fill bonding then nonbonding: 2, 2, 0', () => {
    expect(X.OZONE.fill).toEqual({ pi: 2, nb: 2, 'pi-star': 0 })
  })
  it('each O–O bond: 1 σ bond plus half of the one π bond, bond order 1½ (CP; CMU 1 + 0.5)', () => {
    expect(X.ozoneBondOrder(X.OZONE.fill)).toBe(1.5)
    // the π bond order of 1 from 2 bonding electrons, shared by the 2 O–O bonds
    expect(X.ozoneBondOrder({ pi: 2, nb: 0, 'pi-star': 0 })).toBe(1.5)
    expect(X.ozoneBondOrder({ pi: 2, nb: 2, 'pi-star': 2 })).toBe(1)
  })
  it("each nonbonding lobe sits on an end oxygen, none on the middle one (S31's node, CP's split pair)", () => {
    expect(X.OZONE_COEF.nb[1]).toBe(0)
    expect(Math.sign(X.OZONE_COEF.nb[0]) * Math.sign(X.OZONE_COEF.nb[2])).toBe(-1)
    // the sign changes along the chain match the node counts
    for (const l of X.OZONE_LEVELS) expect(X.signChanges(X.OZONE_COEF[l])).toBe(X.OZONE.nodes[l])
  })
})

describe('X2: what a wrong answer shows (W-MO-55, 56, 57, 60, and the item checks)', () => {
  it('π count: 2 (one double bond, W-MO-55), 18 (every valence electron, W-MO-56), 12 (every lone pair), 6, other', () => {
    expect(X.piCountIdeas(4)).toEqual([])
    expect(X.piCountIdeas(2)).toEqual(['pi-double-bond'])
    expect(X.piCountIdeas(18)).toEqual(['pi-all-valence'])
    expect(X.piCountIdeas(12)).toEqual(['pi-lone-pairs'])
    expect(X.piCountIdeas(6)).toEqual(['pi-full-p'])
    expect(X.piCountIdeas(3)).toEqual(['pi-other'])
  })
  it('pictures to levels by nodes: right, reversed, or some swapped', () => {
    expect(X.nodeIdeas({ 0: 'low', 1: 'mid', 2: 'high' })).toEqual([])
    expect(X.nodeIdeas({ 0: 'high', 1: 'mid', 2: 'low' })).toEqual(['nodes-reversed'])
    expect(X.nodeIdeas({ 0: 'low', 1: 'high', 2: 'mid' })).toEqual(['nodes-mixed'])
    expect(X.nodeIdeas({ 0: 'mid', 1: 'low', 2: 'high' })).toEqual(['nodes-mixed'])
  })
  it('the fill: nonbonding skipped for π*, one electron spread to each higher level, other', () => {
    expect(X.piFillIdeas({ pi: 2, nb: 2, 'pi-star': 0 })).toEqual([])
    expect(X.piFillIdeas({ pi: 2, nb: 0, 'pi-star': 2 })).toEqual(['fill-nb-skipped'])
    expect(X.piFillIdeas({ pi: 2, nb: 1, 'pi-star': 1 })).toEqual(['fill-spread'])
    expect(X.piFillIdeas({ pi: 1, nb: 1, 'pi-star': 2 })).toEqual(['fill-other'])
    expect(X.piFillIdeas({ pi: 0, nb: 2, 'pi-star': 2 })).toEqual(['fill-other'])
  })
  it('which level is nonbonding: the bottom or the top picked', () => {
    expect(X.nbLevelIdeas('nb')).toEqual([])
    expect(X.nbLevelIdeas('pi')).toEqual(['nb-picked-bonding'])
    expect(X.nbLevelIdeas('pi-star')).toEqual(['nb-picked-antibonding'])
  })
  it('W-MO-57: the nonbonding pair put on the middle oxygen or on one end oxygen', () => {
    expect(X.nbWhereIdeas('both-ends')).toEqual([])
    expect(X.nbWhereIdeas('middle')).toEqual(['nb-on-middle'])
    expect(X.nbWhereIdeas('one-end')).toEqual(['nb-on-one-end'])
  })
  it('W-MO-60: an O–O bond order read off one Lewis drawing (1 or 2); the π part alone (½); both bonds added (3)', () => {
    expect(X.ooIdeas(1.5)).toEqual([])
    expect(X.ooIdeas(2)).toEqual(['oo-one-drawing'])
    expect(X.ooIdeas(1)).toEqual(['oo-one-drawing'])
    expect(X.ooIdeas(0.5)).toEqual(['oo-pi-only'])
    expect(X.ooIdeas(3)).toEqual(['oo-both-bonds'])
    expect(X.ooIdeas(2.5)).toEqual(['oo-other'])
  })
})
