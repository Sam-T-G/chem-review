// Practice's pool and items (M-PRACTICE, W5; plan C-practice/practice.md §2, §3, §4, §9, §12 `mo-items`). Every expected
// answer comes from the hand key in tests/mo-pool.ts (the §2.3 rows and its M-PRACTICE section) or from a table of
// the spec copied here, never from what practice/ returns.
import { describe, expect, it } from 'vitest'

import { electronChange, fill, levelText, moKey, parseMoKey, valenceElectrons, type MoSpecies } from '../src/chem/mo'
import {
  CONTRAST_PAIRS, CROSS_SERIES, EXERCISE_SETS, knownOf, magnetismOpen, nextSet, openRows, openSets, partModes, POOL, rowSpecies,
  savedPractice, SERIES_SHEETS, sheetChange, SHEET_KEYS, smallSheet, TIERS, UNREACHABLE, type Known,
} from '../src/modules/mo/practice/pool'
import { CORE, MO_WORKED, PRACTICE_CHANGE_KEY, PRACTICE_SERIES_KEY, PRACTICE_SET_KEY, PRACTICE_TIER_KEY } from './mo-pool'

const key = (k: string) => MO_WORKED.find((r) => r.key === k)!
const sp = (k: string): MoSpecies => {
  const p = parseMoKey(k)
  if (!p.ok) throw new Error(k)
  return p.s
}
/** The lessons L0 to Ln known. */
const upTo = (n: number): Known => knownOf(Array.from({ length: n + 1 }, (_, i) => `L${i}`))

describe('the species pool (§2.3 to §2.5)', () => {
  it('holds the 45 species of the hand key, each in its §2.5 tier', () => {
    expect(new Set(POOL)).toEqual(new Set(CORE.map((r) => r.key)))
    for (const [tier, keys] of Object.entries(PRACTICE_TIER_KEY)) for (const k of keys) expect(TIERS[k], k).toBe(tier)
    expect(Object.values(PRACTICE_TIER_KEY).flat().length).toBe(45)
  })
  it('lists the six exercise sets of §2.5 with the lesson that opens each, 31 sheets of tier S, H and D', () => {
    expect(EXERCISE_SETS.map((x) => ({ keys: x.keys, opens: x.opens }))).toEqual(PRACTICE_SET_KEY)
    expect(SHEET_KEYS.length).toBe(31)
    expect(new Set(SHEET_KEYS).size).toBe(31)
    for (const k of SHEET_KEYS) expect(['S', 'H', 'D']).toContain(TIERS[k])
  })
  it('asks the two-way diagram pick on exactly the period 2 sheets with 4 or fewer valence electrons (§6.1)', () => {
    const small = SHEET_KEYS.filter((k) => smallSheet(sp(k)))
    expect(small.sort()).toEqual(['be2', 'be2-p1', 'c2-p4', 'li2'])
    for (const k of small) expect(key(k).electrons).toBeLessThanOrEqual(4)
  })
})

describe('what practice holds before the ladder is done (§2.6)', () => {
  it('opens each set with its lesson, and names the next set and its lesson', () => {
    expect(openSets(upTo(4))).toEqual([])
    expect(nextSet(upTo(4))?.opens).toBe(5)
    expect(openSets(upTo(5)).map((x) => x.id)).toEqual([1])
    expect(openSets(upTo(9)).map((x) => x.id)).toEqual([1, 2, 3])
    expect(openSets(upTo(10)).map((x) => x.id)).toEqual([1, 2, 3, 4])
    expect(openSets(upTo(12)).map((x) => x.id)).toEqual([1, 2, 3, 4, 5, 6])
    expect(nextSet(upTo(12))).toBeNull()
  })
  it('fills part 2 in before L9, hides part 6 before L11 and part 7 before L12, and never shows part 7 on sets 1 and 2', () => {
    expect(partModes('b2', upTo(8))).toMatchObject({ 1: 'asked', 2: 'filled', 3: 'asked', 4: 'asked', 5: 'asked', 6: 'hidden', 7: 'hidden' })
    expect(partModes('b2', upTo(9))[2]).toBe('asked')
    expect(partModes('o2', upTo(11))[6]).toBe('asked')
    expect(partModes('o2', upTo(11))[7]).toBe('hidden')
    expect(partModes('o2', upTo(12))[7]).toBe('asked')
    for (const k of [...PRACTICE_SET_KEY[0]!.keys, ...PRACTICE_SET_KEY[1]!.keys, 'b2', 'f2', 'ne2', 'c2-p4']) expect(partModes(k, upTo(14))[7], k).toBe('hidden')
  })
  it('gives part 7 the move of the hand key on every sheet that asks it, never leaving the pool (§3.3 rules 5, 6)', () => {
    const asked = SHEET_KEYS.filter((k) => partModes(k, upTo(14))[7] === 'asked')
    expect(asked.sort()).toEqual(Object.keys(PRACTICE_CHANGE_KEY).sort())
    for (const k of asked) {
      const want = PRACTICE_CHANGE_KEY[k]!
      const ch = sheetChange(k)!
      expect(ch, k).toEqual({ to: want.to, delta: want.delta })
      expect(POOL).toContain(ch.to)
      // the engine's move agrees with the hand-worked level and direction
      const e = electronChange(sp(k), ch.delta)!
      expect(e.level, k).toBe(want.level)
      expect(e.after > e.before ? 'up' : 'down', k).toBe(want.dir)
      expect(moKey(e.result)).toBe(want.to)
    }
    // both directions and both kinds of orbital (§3.3 rule 5)
    const moves = Object.values(PRACTICE_CHANGE_KEY)
    expect(new Set(moves.map((m) => m.delta))).toEqual(new Set([1, -1]))
    expect(moves.some((m) => m.level.endsWith('-star'))).toBe(true)
    expect(moves.some((m) => !m.level.endsWith('-star'))).toBe(true)
  })
  it('opens the quiz rows by lesson, with O2 only after L10 (§2.6, §7.1)', () => {
    expect(openRows(upTo(4))).toEqual(['pair:ss-in', 'pair:ss-out', 'h2', 'he2'])
    expect(openRows(upTo(9))).not.toContain('o2')
    expect(openRows(upTo(9))).toContain('f2')
    expect(openRows(upTo(10))).toContain('o2')
    expect(openRows(upTo(14)).length).toBe(17)
    for (let n = 4; n <= 14; n++) {
      if (n < 10) expect(openRows(upTo(n)), `L${n}`).not.toContain('o2')
    }
  })
  it("draws an ion under its row only once a lesson has run it, and every pool ion of the row from L12", () => {
    expect(rowSpecies('h2', upTo(4)).sort()).toEqual(['h2', 'h2-m1', 'h2-p1'])
    expect(rowSpecies('he2', upTo(4)).sort()).toEqual(['he2', 'he2-p1'])
    expect(rowSpecies('c2', upTo(8)).sort()).toEqual(['c2', 'c2-m1', 'c2-p2'])
    expect(rowSpecies('f2', upTo(9))).toEqual(['f2'])
    expect(rowSpecies('f2', upTo(10)).sort()).toEqual(['f2', 'f2-p2'])
    expect(rowSpecies('o2', upTo(12)).sort()).toEqual(['o2', 'o2-m1', 'o2-m2', 'o2-p1', 'o2-p2'])
    expect(rowSpecies('be2', upTo(12)).sort()).toEqual(['be2', 'be2-m1', 'be2-m2', 'be2-p1', 'be2-p2'])
  })
  it("never asks O2's magnetism before L10, nor an even-count paramagnetic species before L8", () => {
    for (let n = 4; n <= 14; n++) {
      const k = upTo(n)
      expect(magnetismOpen('o2', k)).toBe(n >= 10)
      for (const r of CORE) {
        if (r.key === 'o2') continue
        const evenPara = r.electrons % 2 === 0 && r.unpaired > 0
        expect(magnetismOpen(r.key, k), `${r.key} L${n}`).toBe(n >= 5 && (!evenPara || n >= 8))
      }
    }
  })
})

describe('series sheets and cross-element items (§3.4, §6.6)', () => {
  it('holds the nine series of the hand key, each within one element', () => {
    expect(SERIES_SHEETS.map((x) => x.id).sort()).toEqual(Object.keys(PRACTICE_SERIES_KEY).sort())
    for (const sh of SERIES_SHEETS) {
      const want = PRACTICE_SERIES_KEY[sh.id]!
      expect(sh.keys).toEqual(want.keys)
      expect(sh.keys.map((k) => key(k).bondOrder)).toEqual(want.bo)
      expect(new Set(sh.keys.map((k) => sp(k).atoms[0])).size).toBe(1)
      expect(sh.length === null).toBe(want.longest === null)
      expect(sh.length === 'bo0').toBe(want.bo0)
    }
  })
  it('asks a single-pick extreme only where one member holds it (§3.4)', () => {
    for (const [id, want] of Object.entries(PRACTICE_SERIES_KEY)) {
      const bos = want.bo
      expect(bos.filter((b) => b === Math.max(...bos)).length, id).toBe(1)
      if (want.longest) {
        const bonded = bos.filter((b) => b > 0)
        expect(bonded.filter((b) => b === Math.min(...bonded)).length, id).toBe(1)
        expect(key(want.longest).bondOrder).toBe(Math.min(...bonded))
      }
    }
  })
  it('keeps the cross-element series to the two §3.4 rows, with one highest bond order each', () => {
    for (const list of CROSS_SERIES) {
      const bos = list.map((k) => key(k).bondOrder)
      expect(bos.filter((b) => b === Math.max(...bos)).length).toBe(1)
    }
  })
})

describe('contrast pairs and unreachable ideas (§8.2, §2.6)', () => {
  it('pairs differ in the one thing §8.2 names', () => {
    const differs = (a: string, b: string) => ({ n: key(a).electrons === key(b).electrons, order: key(a).order === key(b).order, el: sp(a).atoms[0] === sp(b).atoms[0] })
    expect(differs('n2-m2', 'o2')).toEqual({ n: true, order: false, el: false })
    expect(differs('o2-p2', 'n2')).toEqual({ n: true, order: false, el: false })
    expect(differs('c2', 'n2-p2')).toEqual({ n: true, order: true, el: false })
    expect(key('b2').unpaired).toBe(2)
    expect(key('c2').unpaired).toBe(0)
    expect(key('he2').bondOrder).toBe(0)
    expect(key('he2-p1').bondOrder).toBe(0.5)
    expect(CONTRAST_PAIRS.length).toBe(9)
    // no pair asks N2 against O2 on bond strength (W-MO-50 stays unreachable)
    expect(CONTRAST_PAIRS.some(([a, b]) => [a, b].sort().join() === 'n2,o2')).toBe(false)
  })
  it('lists W-MO-19, 25, 47 and 50 as unreachable', () => {
    expect([...UNREACHABLE].sort()).toEqual(['W-MO-19', 'W-MO-25', 'W-MO-47', 'W-MO-50'])
  })
})

describe('saved ids (§11.1, §11.2)', () => {
  it('reads x:, xm:, xs: and q: ids; a sheet with xm: and no x: is due to come back', () => {
    const r = savedPractice(['L4', 'x:o2', 'xm:o2', 'xm:n2-p1', 'xs:s28', 'q:o2', 'q:pair:pp-side-out'])
    expect([...r.clean]).toEqual(['o2'])
    expect([...r.due]).toEqual(['n2-p1'])
    expect([...r.done].sort()).toEqual(['n2-p1', 'o2'])
    expect([...r.series]).toEqual(['s28'])
    expect([...r.known].sort()).toEqual(['o2', 'pair:pp-side-out'])
  })
  it('keeps every id free of a space, comma or +', () => {
    for (const k of POOL) expect(k).toMatch(/^[a-z0-9-]+$/)
  })
  it('names valence counts and orbitals as the engine does (sanity for the tables above)', () => {
    expect(valenceElectrons(sp('c2-p4'))).toBe(4)
    expect(fill(sp('o2')).bondOrder).toBe(2)
    expect(levelText('pi2p-star')).toBe('π*2p')
  })
})

// ---- stage 2: the question parts and the wrong idea each wrong answer names (§3, §4, §9)
import { cardFor } from '../src/modules/mo/practice/cards'
import * as I from '../src/modules/mo/practice/items'
import { CROSS_SERIES as CROSS, MOLECULE_ROWS, PAIR_ROWS, SERIES_SHEETS as SERIES } from '../src/modules/mo/practice/pool'
import { PRACTICE_CHARGE_KEY } from './mo-pool'

/** Z and valence electrons by element (OS 2e Table 2.? periodic table; the D3 convention: H and He count all). */
const ATOM: Readonly<Record<string, { z: number; v: number }>> = {
  H: { z: 1, v: 1 }, He: { z: 2, v: 2 }, Li: { z: 3, v: 1 }, Be: { z: 4, v: 2 }, B: { z: 5, v: 3 }, C: { z: 6, v: 4 }, N: { z: 7, v: 5 }, O: { z: 8, v: 6 }, F: { z: 9, v: 7 }, Ne: { z: 10, v: 8 },
}
const ALL = upTo(14)
/** The id of the card a wrong answer gets on the first try. */
const idOf = (a: I.Ask, v: string) => cardFor(a, v, I.judge(a, v), 1).id
/** Every value a part can take: its choices, or numbers 0 to 20 for a typed part. */
const valuesOf = (a: I.Ask): string[] => a.choices ? a.choices.map((c) => c.value) : Array.from({ length: 21 }, (_, i) => String(i))
/** The key's configuration in the draft's form. */
const cfgKey = (k: string) => key(k).config.replace(/[¹²³⁴]/g, (m) => `^${'¹²³⁴'.indexOf(m) + 1}`)

function asksOf(k: string): I.Ask[] {
  const out: I.Ask[] = [I.valenceAsk(k), I.orderAsk(k), I.orderAsk(k, true), I.boAsk(k), I.boAsk(k, true), I.unpairedAsk(k), I.unpairedAsk(k, true), I.magnetismAsk(k), I.pairedAsk(k), I.configChoiceAsk(k, 3)[0]]
  for (const d of [1, -1] as const) if (electronChange(sp(k), d)) out.push(I.moveAsk(k, d), I.moveAsk(k, d, true), I.dirAsk(k, d))
  for (const p of I.plantsFor(k, ALL)) out.push(I.mistakeAsk(k, p), I.ruleAsk(k, p))
  return out
}

describe('each part asks what the hand key answers (§3.1, §2.3)', () => {
  it('valence, bond order, unpaired count, magnetism and configuration equal the key for all 45 species', () => {
    for (const r of CORE) {
      expect(I.valenceAsk(r.key).right, r.key).toBe(String(r.electrons))
      expect(Number(I.boAsk(r.key).right), r.key).toBe(r.bondOrder)
      expect(Number(I.unpairedAsk(r.key).right), r.key).toBe(r.unpaired)
      expect(I.magnetismAsk(r.key).right, r.key).toBe(r.magnetism)
      expect(I.pairedAsk(r.key).right, r.key).toBe(r.unpaired === 0 ? 'yes' : 'no')
      expect(I.configAsk(r.key).right, r.key).toBe(cfgKey(r.key))
      expect(I.talliesAsk(r.key).right, r.key).toBe(`${r.bonding}:${r.antibonding}`)
      const small = r.order !== '1s' && r.electrons <= 4
      expect(I.orderAsk(r.key).right, r.key).toBe(small ? 'p2' : r.order)
    }
  })
  it("part 7's two halves follow the hand key on every sheet that asks them", () => {
    for (const [k, want] of Object.entries(PRACTICE_CHANGE_KEY)) {
      expect(I.moveAsk(k, want.delta).right, k).toBe(want.level)
      expect(I.dirAsk(k, want.delta).right, k).toBe(want.dir)
      // the orbital chips are the species' own levels in its diagram order (§7.7)
      expect(I.moveAsk(k, want.delta).choices!.map((c) => c.value), k).toEqual(levelsOfKey(k))
    }
  })
  it('QT14 asks only a bond order one charge gives, and the hand key items are among them (§3.3 rule 7, §5.1)', () => {
    for (const it of PRACTICE_CHARGE_KEY) {
      expect(I.chargeItems(it.el), it.el).toContain(it.bo)
      expect(I.chargeAsk(it.el, it.bo).right).toBe(String(it.charge))
    }
    expect(I.chargeItems('N')).not.toContain(2)
    for (const el of MOLECULE_ROWS) for (const b of I.chargeItems(el)) {
      const a = I.chargeAsk(el, b)
      const rights = a.choices!.filter((c) => CORE.some((r) => sp(r.key).atoms[0] === el && r.key === poolKey(el, Number(c.value)) && r.bondOrder === b))
      expect(rights.length, `${el} ${b}`).toBe(1)
    }
  })
  it('QT1 asks the result the slides draw for each of the 7 pairs (S18 to S20)', () => {
    const want: Record<string, string> = { 'ss-in': 'sigma', 'ss-out': 'sigma-star', 'pp-end-in': 'sigma', 'pp-end-out': 'sigma-star', 'pp-side-in': 'pi', 'pp-side-out': 'pi-star', 'pp-cross': 'none' }
    for (const p of PAIR_ROWS) expect(I.pairAsk(p).right, p).toBe(want[p])
  })
  it('QT6 asks the S24 order for each period 2 element', () => {
    const mixed = 'sigma2s,sigma2s-star,pi2p,sigma2p,pi2p-star,sigma2p-star'
    const unmixed = 'sigma2s,sigma2s-star,sigma2p,pi2p,pi2p-star,sigma2p-star'
    for (const el of ['Li', 'Be', 'B', 'C', 'N'] as const) expect(I.stackAsk(el).right).toBe(mixed)
    for (const el of ['O', 'F', 'Ne'] as const) expect(I.stackAsk(el).right).toBe(unmixed)
    // the tray's chip order is neither answer
    for (const el of ['B', 'O'] as const) expect(I.stackAsk(el).choices!.map((c) => c.value).join(',')).not.toMatch(new RegExp(`^(${mixed}|${unmixed})$`))
  })
})

describe('every choice set holds exactly one right answer (M-0014)', () => {
  it('for every species and every part with choices', () => {
    for (const r of CORE) for (const a of asksOf(r.key)) {
      if (!a.choices) continue
      const right = a.choices.filter((c) => I.judge(a, c.value).right)
      expect(right.map((c) => c.value), `${a.kind} ${r.key}`).toEqual([a.right])
      expect(new Set(a.choices.map((c) => c.value)).size, `${a.kind} ${r.key}`).toBe(a.choices.length)
    }
  })
  it('the configuration pick offers 4 different strings with the right one among them, on every seed', () => {
    for (const r of CORE) for (let seed = 0; seed < 12; seed++) {
      const [a] = I.configChoiceAsk(r.key, seed)
      expect(a.choices!.length, r.key).toBe(4)
      expect(a.choices!.filter((c) => c.value === cfgKey(r.key)).length, r.key).toBe(1)
    }
  })
  it('the series picks never ask an extreme two members share, and no bond order 0 species is the longest bond (§3.4)', () => {
    for (const s of SERIES) {
      expect(() => I.stableAsk(s.keys)).not.toThrow()
      if (s.length) {
        const a = I.longestAsk(s.keys)
        expect(key(a.right).bondOrder).toBeGreaterThan(0)
        expect(a.part).toBe(s.length === 'bo0' ? 'd0' : 'd')
      } else expect(() => I.longestAsk(s.keys)).toThrow()
    }
    for (const c of CROSS) expect(() => I.strongerAsk(c)).not.toThrow()
  })
  it('a rank accepts tied members in either order (C-m14)', () => {
    const a = I.rankAsk(['n2', 'n2-p1', 'n2-m1'])
    expect(I.judge(a, 'n2>n2-p1=n2-m1').right).toBe(true)
    expect(I.judge(a, 'n2>n2-m1=n2-p1').right).toBe(true)
    expect(I.judge(a, 'n2-p1>n2>n2-m1').right).toBe(false)
  })
  it('gives a two-way pick one try and a three-way pick two (§3.3 rule 2, §6.1)', () => {
    expect(I.magnetismAsk('o2').last).toBe(1)
    expect(I.pairedAsk('o2').last).toBe(1)
    expect(I.orderAsk('be2').last).toBe(1)
    expect(I.orderAsk('o2').last).toBe(2)
    expect(I.boAsk('o2').last).toBe(3)
    expect(I.boAsk('o2', true).last).toBe(2)
    expect(I.strongerAsk(['b2', 'b2-p1']).last).toBe(1)
  })
})

describe('the wrong idea each wrong answer names (§4, worked from the key, not the engine)', () => {
  it('QT0: core counted, one atom, charge left out, the wrong way and on each atom', () => {
    for (const r of CORE) {
      const el = sp(r.key).atoms[0]
      const { z, v } = ATOM[el]!
      const q = sp(r.key).charge
      const a = I.valenceAsk(r.key)
      const forms: [string, number][] = []
      if (z >= 3) forms.push(['W-MO-07', 2 * z - q])
      if (q !== 0) forms.push(['W-MO-08', 2 * v], ['W-MO-09', 2 * v + q], ['W-MO-10', 2 * v - 2 * q], ['W-MO-10', 2 * v + 2 * q])
      forms.push(['W-MO-04', v])
      // the other count ideas, which only collide here: a full shell, helium counted from its column, the 2p electrons only
      const others = [z <= 2 ? 4 : 16, ...(el === 'He' ? [16 - q] : []), ...(z >= 5 ? [2 * (v - 2) - q] : []), ...(z >= 3 ? [2 * z] : [])]
      for (const [id, x] of forms) {
        if (x === r.electrons || x < 0 || new Set(forms.filter(([, y]) => y === x).map(([i]) => i)).size > 1 || others.includes(x)) continue
        expect(idOf(a, String(x)), `${r.key} ${x}`).toBe(id)
      }
    }
  })
  it('QT5: b ÷ 2, b − a and n ÷ 2 where each gives its own number; a rounded half', () => {
    for (const r of CORE) {
      const a = I.boAsk(r.key)
      const forms: [string, number][] = []
      if (r.antibonding > 0) forms.push(['W-MO-28', r.bonding / 2], ['W-MO-30', r.electrons / 2])
      if (r.bondOrder !== 0) forms.push(['W-MO-27', r.bonding - r.antibonding])
      // the ideas that only collide here: a rounded half, antibonding minus bonding, levels counted for electrons
      const others = Number.isInteger(r.bondOrder) ? [] : [Math.ceil(r.bondOrder), Math.floor(r.bondOrder)]
      for (const [id, x] of forms) {
        if (x === r.bondOrder || forms.filter(([, y]) => y === x).length > 1 || !Number.isInteger(x * 2) || others.includes(x)) continue
        const sStar = r.config.includes('σ*2s') || r.config.includes('σ*1s') ? 2 : 0
        if (sStar && x === r.bondOrder + (r.config.includes('(σ*2s)¹') || r.config.includes('(σ*1s)¹') ? 1 : 2)) continue // W-MO-29 gives it too
        expect(idOf(a, String(x)), `${r.key} ${x}`).toBe(id)
      }
    }
    expect(idOf(I.boAsk('b2-m1'), '2')).toBe('W-MO-31')
    expect(idOf(I.boAsk('o2-p1'), '2')).toBe('W-MO-31')
  })
  it('QT8: 0 with a π level half full (W-MO-22), 0 on the 6-electron π2p-below species (both ideas), the other order (W-MO-34, 35), an odd count with 0 (W-MO-39)', () => {
    for (const k of ['o2', 'f2-p2', 'n2-m2']) expect(idOf(I.unpairedAsk(k), '0'), k).toBe('W-MO-22')
    for (const k of ['b2', 'c2-p2', 'be2-m2']) expect(idOf(I.unpairedAsk(k), '0'), k).toBe('W-MO-22+34')
    for (const k of ['c2', 'n2-p2', 'b2-m2']) expect(idOf(I.unpairedAsk(k), '2'), k).toBe('W-MO-34')
    for (const r of CORE.filter((x) => x.electrons % 2 === 1)) expect(idOf(I.unpairedAsk(r.key), '0'), r.key).toBe('W-MO-39')
    // the order changes the count only at 6 and 8 electrons (§2.3's table), and the card names the order there
    for (const r of CORE.filter((x) => x.order === 'mixed' && x.electrons === 8)) expect(idOf(I.unpairedAsk(r.key), '2'), r.key).toBe('W-MO-34')
  })
  it('QT8 para or dia: diamagnetic on a paramagnetic species names the count idea, and the right count with the other word W-MO-40', () => {
    for (const r of CORE.filter((x) => x.unpaired > 0)) {
      expect(idOf(I.magnetismAsk(r.key), 'diamagnetic'), r.key).toBe(r.electrons % 2 === 1 ? 'W-MO-39' : 'W-MO-38')
      const a = I.magnetismAsk(r.key)
      expect(cardFor(a, 'diamagnetic', I.judge(a, 'diamagnetic', { unpairedGiven: r.unpaired }), 1).id, r.key).toBe('W-MO-40')
    }
  })
  it('QT7: the ion on its electron count (W-MO-36), the other order on a neutral (W-MO-34, 35), the wrong period (W-MO-92)', () => {
    expect(idOf(I.orderAsk('n2-m2'), 'unmixed')).toBe('W-MO-36')
    expect(idOf(I.orderAsk('o2-p2'), 'mixed')).toBe('W-MO-36')
    for (const k of ['b2', 'c2', 'n2']) expect(idOf(I.orderAsk(k), 'unmixed'), k).toBe('W-MO-34')
    for (const k of ['o2', 'f2', 'ne2']) expect(idOf(I.orderAsk(k), 'mixed'), k).toBe('W-MO-35')
    for (const k of ['h2', 'he2', 'h2-p1']) expect(idOf(I.orderAsk(k), 'mixed'), k).toBe('W-MO-92')
    for (const k of ['b2', 'o2', 'li2']) expect(idOf(I.orderAsk(k), '1s'), k).toBe('W-MO-92')
  })
  it('QT9: from the bottom (W-MO-44), too high (W-MO-72), the count sets the strength (W-MO-42) or removing always strengthens (W-MO-43)', () => {
    for (const [k, m] of Object.entries(PRACTICE_CHANGE_KEY)) {
      const wrongDir = m.dir === 'up' ? 'down' : 'up'
      const anti = m.level.endsWith('-star')
      // "goes down" after removing from an antibonding orbital, or "goes up" after adding to one: W-MO-42
      const want42 = (m.delta === -1 && anti) || (m.delta === 1 && anti)
      expect(idOf(I.dirAsk(k, m.delta), wrongDir), k).toBe(want42 ? 'W-MO-42' : 'W-MO-43')
      const levels = levelsOfKey(k)
      const at = levels.indexOf(m.level)
      if (m.delta === -1 && at > 0) expect(idOf(I.moveAsk(k, -1), levels[0]!), k).toBe('W-MO-44')
      if (m.delta === 1 && at < levels.length - 1) expect(idOf(I.moveAsk(k, 1), levels[levels.length - 1]!), k).toBe('W-MO-72')
    }
  })
  it('QT10: the other order (W-MO-45) and core 1s written (W-MO-07)', () => {
    expect(idOf(I.configAsk('o2'), '(σ2s)^2(σ*2s)^2(π2p)^4(σ2p)^2(π*2p)^2')).toBe('W-MO-45')
    expect(idOf(I.configAsk('n2'), '(σ1s)^2(σ*1s)^2(σ2s)^2(σ*2s)^2(π2p)^4(σ2p)^2')).toBe('W-MO-07')
  })
  it('QT12: bond order 0 as the longest bond (W-MO-49) on the S28 set', () => {
    expect(idOf(I.longestAsk(['c2', 'c2-p2', 'c2-p4']), 'c2-p4')).toBe('W-MO-49')
  })
  it('QT6: σ*2s put above a 2p level (W-MO-21), a star below its partner (W-MO-20) and the other order (W-MO-34, 35)', () => {
    const b = I.stackAsk('B')
    expect(idOf(b, 'sigma2s,pi2p,sigma2s-star,sigma2p,pi2p-star,sigma2p-star')).toBe('W-MO-21')
    expect(idOf(b, 'sigma2s-star,sigma2s,pi2p,sigma2p,pi2p-star,sigma2p-star')).toBe('W-MO-20')
    expect(idOf(b, 'sigma2s,sigma2s-star,sigma2p,pi2p,pi2p-star,sigma2p-star')).toBe('W-MO-34')
    expect(idOf(I.stackAsk('F'), 'sigma2s,sigma2s-star,pi2p,sigma2p,pi2p-star,sigma2p-star')).toBe('W-MO-35')
  })
  it('QT1: side-on read as end-on (W-MO-16), the star wrong (W-MO-14), nothing out of phase (W-MO-11), perpendicular combined (W-MO-15)', () => {
    expect(idOf(I.pairAsk('pp-side-in'), 'sigma')).toBe('W-MO-16')
    expect(idOf(I.pairAsk('ss-out'), 'sigma')).toBe('W-MO-14')
    expect(idOf(I.pairAsk('pp-side-out'), 'none')).toBe('W-MO-11')
    expect(idOf(I.pairAsk('pp-cross'), 'pi')).toBe('W-MO-15')
  })
})

describe('every wrong answer gets a card, true for its species (§9.3; wrong-answers.md)', () => {
  it('no part throws, no card holds an empty slot, and the answer comes only on the last try', () => {
    for (const r of CORE) for (const a of asksOf(r.key)) for (const v of valuesOf(a)) {
      const vd = I.judge(a, v)
      if (vd.right) continue
      for (let n = 1; n <= a.last; n++) {
        const c = cardFor(a, v, vd, n)
        expect(c.lines.length, `${a.kind} ${r.key} ${v} t${n}`).toBeGreaterThan(0)
        for (const l of c.lines) expect(l, `${a.kind} ${r.key} ${v}`).not.toMatch(/undefined|NaN|\{|\[w\./)
        expect(c.gives, `${a.kind} ${r.key} ${v} t${n}`).toBe(n >= a.last)
      }
    }
  })
  it('a count card on a π level names the level that holds that species\' 2 half-filled electrons', () => {
    for (const k of ['o2', 'f2-p2', 'n2-m2']) {
      const lines = cardFor(I.unpairedAsk(k), '0', I.judge(I.unpairedAsk(k), '0'), 1).lines.join(' ')
      expect(key(k).config).toContain('(π*2p)²')
      expect(lines, k).toContain('π*2p')
    }
  })
})

function levelsOfKey(k: string): string[] {
  const o = key(k).order
  return o === 'mixed' ? ['sigma2s', 'sigma2s-star', 'pi2p', 'sigma2p', 'pi2p-star', 'sigma2p-star'] : o === 'unmixed' ? ['sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p', 'pi2p-star', 'sigma2p-star'] : ['sigma1s', 'sigma1s-star']
}
function poolKey(el: string, q: number): string {
  return `${el.toLowerCase()}2${q > 0 ? `-p${q}` : q < 0 ? `-m${-q}` : ''}`
}

describe("the bond order box's format lines never show the item's own bond order (§6.2, P-01)", () => {
  it('for every species and seed, no example reads as the bond order in any accepted form', () => {
    for (const r of CORE) for (let seed = 0; seed < 60; seed++) {
      const ex = I.formatExamples(r.bondOrder, seed)
      for (const t of [ex.w, ex.h, ex.hf]) {
        const p = parseHalfForTest(t)
        expect(p, `${r.key} ${t}`).not.toBe(r.bondOrder)
      }
      expect(Number(ex.h) % 1, r.key).toBe(0.5)
      expect(Number(ex.w) % 1, r.key).toBe(0)
    }
  })
})
/** A typed half as the student could type it: '2.5', '2 1/2', '1/2', '3' (written here from §6.2, not the engine). */
function parseHalfForTest(t: string): number {
  const m = /^(\d+) 1\/2$/.exec(t)
  if (m) return Number(m[1]) + 0.5
  if (t === '1/2') return 0.5
  return Number(t)
}

describe("practice misses feed A's practice again rule by the lesson that teaches each part (§11.3, §3.2)", () => {
  it('names the lesson of §3.2 for each part, and none for a two-way pick', () => {
    expect(I.lessonOfAsk(I.valenceAsk('o2'))).toBe(3)
    expect(I.lessonOfAsk(I.boAsk('o2'))).toBe(4)
    expect(I.lessonOfAsk(I.unpairedAsk('h2-p1'))).toBe(5)
    expect(I.lessonOfAsk(I.unpairedAsk('b2'))).toBe(8)
    expect(I.lessonOfAsk(I.unpairedAsk('o2'))).toBe(10)
    expect(I.lessonOfAsk(I.orderAsk('o2'))).toBe(9)
    expect(I.lessonOfAsk(I.configAsk('o2'))).toBe(11)
    expect(I.lessonOfAsk(I.moveAsk('o2', -1))).toBe(12)
    expect(I.lessonOfAsk(I.pairAsk('ss-in'))).toBe(1)
    expect(I.lessonOfAsk(I.pairAsk('pp-side-in'))).toBe(6)
    expect(I.lessonOfAsk(I.rankAsk(['c2', 'c2-p2', 'c2-p4']))).toBe(13)
    for (const two of [I.magnetismAsk('o2'), I.pairedAsk('o2'), I.orderAsk('be2'), I.strongerAsk(['b2', 'b2-p1'])]) expect(I.lessonOfAsk(two), two.kind).toBeNull()
  })
})

describe('fix round 1 (code review r1: M5, minors)', () => {
  it('M5: QT14 asks exactly the §5.1 items', () => {
    const all = (['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'] as const).flatMap((el) => I.chargeItems(el).map((bo) => `${el}:${bo}`))
    expect(all.sort()).toEqual(PRACTICE_CHARGE_KEY.map((x) => `${x.el}:${x.bo}`).sort())
  })
  it('the rule pick offers "One each before pairing" only once L8 is known', () => {
    const lowest = I.plantsFor('b2', upTo(7))[0]!
    expect(I.ruleAsk('b2', lowest, upTo(7)).choices!.map((c) => c.value)).toEqual(['lowest', 'two'])
    expect(I.ruleAsk('b2', lowest, upTo(8)).choices!.map((c) => c.value)).toEqual(['lowest', 'two', 'one'])
  })
})
