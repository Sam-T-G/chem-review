// M-FREE (W5): free build at the model level (plan platform.md §13 W5 "M-FREE", board-and-sim.md §10, §9.1, §9.2).
// M-0012 was free build throwing on a case outside the guided list, so these tests run every species the engine's
// inCoreScope accepts (every ion, the bond order 0 species, the odd counts), compare the live readings with values
// worked by hand (each row names its source), and walk random boards on every species. The store moves are the
// actions the part calls (actions.ts section M-FREE, and the board's own moves).
import { describe, expect, it } from 'vitest'

import { configText, fill, inCoreScope, levelsOf, moKey, orderFor, parseMoKey, type MoAtom, type MoSpecies, type OrbitalKey } from '../src/chem/mo'
import * as A from '../src/modules/mo/actions'
import type { State } from '../src/modules/mo/actions'
import { elementOpensAfter, FAR, freeTiles, moreLine, fillNumbers, firstCharge, FREE_ELEMENTS, freeChips, freeCue, freeLines, freeOpen, freePair, freeRead, freeScope, freeSpecies, isOpen, L12_IONS, lockLine, MIDDLE, nextOpening, opensAfter, stepCharge, type PairMemo } from '../src/modules/mo/free/model'
import { tabOpen } from '../src/modules/mo/map/model'
import { OWN_WORDS, WORDS, text } from '../src/modules/mo/words'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { voiceProblems } from './helpers'

const ALL = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13', 'L14']
const W = { text }
const sp = (el: MoAtom, charge = 0): MoSpecies => ({ atoms: [el, el], charge })
const build = (solved: readonly string[] = ALL): State => A.initialState('build', solved)
const last = <T>(xs: readonly T[]): T => xs[xs.length - 1]!
/** Free build on a species, filled by Fill for me (the film's last frame). */
const filled = (key: string, s: State = build()): State => last(A.freeFillSteps(A.pickFree(s, key)))
const readOf = (s: State) => freeRead(A.speciesOfKey(s.species!)!, s.board)

describe('the range (board-and-sim.md §10.2, DECISIONS Q7)', () => {
  it('is the engine\'s core scope: 45 species, every charge from 2− to 2+ that fits, and C2 4+', () => {
    const keys = freeScope().map(moKey)
    expect(keys).toHaveLength(45)
    // refused: no valence electrons (H2 2+, Li2 2+), more than the diagram holds (He2 1− and 2−, Ne2 1− and 2−)
    for (const k of ['h2-p2', 'li2-p2', 'he2-m1', 'he2-m2', 'ne2-m1', 'ne2-m2', 'c2-p3', 'n2-p4', 'o2-m4']) expect(keys).not.toContain(k)
    expect(keys).toContain('c2-p4')
    const reads = freeScope().map((s) => fill(s))
    // every ion, the bond order 0 species and the odd counts are in it (M-0012)
    expect(freeScope().filter((s) => s.charge !== 0)).toHaveLength(35)
    // bond order 0 by hand: 4 electrons on a 1s or 2s pair of levels (H2 2−, He2, Li2 2−, Be2, B2 2+, C2 4+) and 16 (F2 2−, Ne2)
    expect(reads.filter((f) => f.bondOrder === 0).map((f) => moKey(f.species)).sort()).toEqual(['b2-p2', 'be2', 'c2-p4', 'f2-m2', 'h2-m2', 'he2', 'li2-m2', 'ne2'].sort())
    expect(reads.filter((f) => f.electrons % 2 === 1).length).toBe(18)
  })
})

/** Hand-worked: count the valence electrons, fill lowest first and one per π orbital before pairing on the element's
 *  diagram (1s for H and He; π2p below σ2p for Li to N, σ2p below π2p for O to Ne: S24, D-0041), then bond order =
 *  ½ × (bonding − antibonding) (HW formula, OS 8.4) and the unpaired count. */
const HAND: readonly { key: string; config: string; bo: number; unpaired: number; src: string }[] = [
  { key: 'h2', config: '(σ1s)²', bo: 1, unpaired: 0, src: 'HW Q41: H2 bond order 1' },
  { key: 'h2-p1', config: '(σ1s)¹', bo: 0.5, unpaired: 1, src: 'HW Q41: H2+ bond order ½' },
  { key: 'h2-m1', config: '(σ1s)²(σ*1s)¹', bo: 0.5, unpaired: 1, src: 'by hand: 3 electrons, the third in σ*1s' },
  { key: 'h2-m2', config: '(σ1s)²(σ*1s)²', bo: 0, unpaired: 0, src: 'by hand: 4 electrons, as He2' },
  { key: 'he2', config: '(σ1s)²(σ*1s)²', bo: 0, unpaired: 0, src: 'HW Q41: He2 bond order 0' },
  { key: 'he2-p1', config: '(σ1s)²(σ*1s)¹', bo: 0.5, unpaired: 1, src: 'HW Q41: He2+ bond order ½' },
  { key: 'he2-p2', config: '(σ1s)²', bo: 1, unpaired: 0, src: 'by hand: 4 − 2 = 2 electrons' },
  { key: 'li2', config: '(σ2s)²', bo: 1, unpaired: 0, src: 'by hand: 1 + 1 valence electrons in σ2s' },
  { key: 'li2-p1', config: '(σ2s)¹', bo: 0.5, unpaired: 1, src: 'by hand: 1 electron' },
  { key: 'li2-m1', config: '(σ2s)²(σ*2s)¹', bo: 0.5, unpaired: 1, src: 'by hand: 3 electrons' },
  { key: 'li2-m2', config: '(σ2s)²(σ*2s)²', bo: 0, unpaired: 0, src: 'by hand: 4 electrons, as Be2' },
  { key: 'be2', config: '(σ2s)²(σ*2s)²', bo: 0, unpaired: 0, src: 'HW Q41: Be2 bond order 0' },
  { key: 'be2-p1', config: '(σ2s)²(σ*2s)¹', bo: 0.5, unpaired: 1, src: 'by hand: 3 electrons' },
  { key: 'be2-p2', config: '(σ2s)²', bo: 1, unpaired: 0, src: 'by hand: 2 electrons' },
  { key: 'b2', config: '(σ2s)²(σ*2s)²(π2p)²', bo: 1, unpaired: 2, src: 'board-and-sim.md §10.4: B2 1, paramagnetic (S24)' },
  { key: 'b2-m2', config: '(σ2s)²(σ*2s)²(π2p)⁴', bo: 2, unpaired: 0, src: 'by hand: 8 electrons, as C2' },
  { key: 'c2', config: '(σ2s)²(σ*2s)²(π2p)⁴', bo: 2, unpaired: 0, src: 'board-and-sim.md §10.4: C2 2, diamagnetic (S24)' },
  { key: 'c2-m1', config: '(σ2s)²(σ*2s)²(π2p)⁴(σ2p)¹', bo: 2.5, unpaired: 1, src: 'HW Q50d: C2- 2½' },
  { key: 'c2-m2', config: '(σ2s)²(σ*2s)²(π2p)⁴(σ2p)²', bo: 3, unpaired: 0, src: 'by hand: 10 electrons, as N2' },
  { key: 'c2-p2', config: '(σ2s)²(σ*2s)²(π2p)²', bo: 1, unpaired: 2, src: 'by hand: 6 electrons, as B2' },
  { key: 'c2-p4', config: '(σ2s)²(σ*2s)²', bo: 0, unpaired: 0, src: 'S28 (board-and-sim.md §10.2): C2 4+ bond order 0' },
  { key: 'n2', config: '(σ2s)²(σ*2s)²(π2p)⁴(σ2p)²', bo: 3, unpaired: 0, src: 'board-and-sim.md §10.4: N2 3 (S24)' },
  { key: 'n2-p1', config: '(σ2s)²(σ*2s)²(π2p)⁴(σ2p)¹', bo: 2.5, unpaired: 1, src: 'HW Q41e: N2+ 2½, the electron leaves σ2p' },
  { key: 'n2-p2', config: '(σ2s)²(σ*2s)²(π2p)⁴', bo: 2, unpaired: 0, src: 'HW A: N2 2+ has 10 − 2 = 8' },
  { key: 'n2-m2', config: '(σ2s)²(σ*2s)²(π2p)⁴(σ2p)²(π*2p)²', bo: 2, unpaired: 2, src: 'S27 (board-and-sim.md §10.2): N2 2−' },
  { key: 'o2', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)²', bo: 2, unpaired: 2, src: 'board-and-sim.md §10.4: O2 2, paramagnetic (S25)' },
  { key: 'o2-p1', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)¹', bo: 2.5, unpaired: 1, src: 'PLAN.md predict hook: O2+ 2½ (engine.md §7.3)' },
  { key: 'o2-m1', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)³', bo: 1.5, unpaired: 1, src: 'by hand: 13 electrons' },
  { key: 'o2-p2', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴', bo: 3, unpaired: 0, src: 'S26 (board-and-sim.md §10.2): O2 2+' },
  { key: 'o2-m2', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)⁴', bo: 1, unpaired: 0, src: 'by hand: 14 electrons, as F2' },
  { key: 'f2', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)⁴', bo: 1, unpaired: 0, src: 'board-and-sim.md §10.4: F2 1' },
  { key: 'f2-m1', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)⁴(σ*2p)¹', bo: 0.5, unpaired: 1, src: 'HW sample line: F2- adds 1 e⁻ to σ*' },
  { key: 'f2-p1', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)³', bo: 1.5, unpaired: 1, src: 'HW Q47: F2+ loses a π* electron, 1½' },
  { key: 'f2-p2', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)²', bo: 2, unpaired: 2, src: 'HW Q47: F2 2+ bond order 2' },
  { key: 'ne2', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)⁴(σ*2p)²', bo: 0, unpaired: 0, src: 'board-and-sim.md §10.4: Ne2 0' },
  { key: 'ne2-p1', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)⁴(σ*2p)¹', bo: 0.5, unpaired: 1, src: 'by hand: 15 electrons' },
  { key: 'ne2-p2', config: '(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)⁴', bo: 1, unpaired: 0, src: 'by hand: 14 electrons' },
]

describe('live readings against hand-worked values', () => {
  for (const r of HAND) {
    it(`${r.key}: ${r.src}`, () => {
      const s = filled(r.key)
      const read = readOf(s)
      expect(read.ground).toBe(true)
      expect(configText(read.config)).toBe(r.config)
      expect(read.bondOrder).toBe(r.bo)
      expect(read.unpaired).toBe(r.unpaired)
      expect(read.magnetism).toBe(r.unpaired > 0 ? 'paramagnetic' : 'diamagnetic')
    })
  }
  it('the hand table covers every element, the bond order 0 species and both kinds of ion', () => {
    const species = HAND.map((r) => A.speciesOfKey(r.key)!)
    expect(new Set(species.map((x) => x.atoms[0])).size).toBe(10)
    expect(HAND.filter((r) => r.bo === 0)).toHaveLength(6)
    expect(species.some((x) => x.charge < 0) && species.some((x) => x.charge > 0)).toBe(true)
  })
  it('the readings update with each electron: O2 one electron at a time', () => {
    let s = A.pickFree(build(), 'o2')
    const seen: string[] = []
    for (const k of ['sigma2s', 'sigma2s', 'sigma2s-star', 'sigma2s-star', 'sigma2p', 'sigma2p'] as OrbitalKey[]) {
      s = A.addElectron(s, k)
      const r = readOf(s)
      seen.push(`${r.placed}:${r.bondOrder}:${r.unpaired}`)
    }
    // σ2s up (½, 1 unpaired), paired (1, 0), σ*2s cancels them, σ2p adds back (by hand, HW formula)
    expect(seen).toEqual(['1:0.5:1', '2:1:0', '3:0.5:1', '4:0:0', '5:0.5:1', '6:1:0'])
    expect(configText(readOf(s).config)).toBe('(σ2s)²(σ*2s)²(σ2p)²')
  })
})

describe('every species in scope, filled and walked at random (M-0012)', () => {
  const rand = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
  for (const species of freeScope()) {
    const key = moKey(species)
    it(`${key}: Fill for me reads the engine's ground state, and 200 random moves never throw`, () => {
      const steps = A.freeFillSteps(A.pickFree(build(), key))
      const f = fill(species)
      // the film: an empty diagram, then one electron more each frame, one undo step back to before the press
      expect(steps).toHaveLength(f.electrons + 1)
      expect(steps[0]!.board.bank).toBe(f.electrons)
      expect(steps.every((x) => x.history.length === 1)).toBe(true)
      const end = last(steps)
      const r = readOf(end)
      expect({ bo: r.bondOrder, u: r.unpaired, config: configText(r.config), ground: r.ground }).toEqual({ bo: f.bondOrder, u: f.unpaired, config: configText(f.config), ground: true })
      expect(A.undo(end).board).toEqual(A.pickFree(build(), key).board)
      // the pair view: bond order 0 parts the atoms and shows no magnet (Q36), any other ground state is bonded
      const p = freePair(r, null, ALL).pair
      expect(p.look).toBe(f.bondOrder === 0 ? 'apart' : 'bonded')
      expect(p.magnet).toBe(f.bondOrder === 0 ? null : f.magnetism)
      // random hand moves: add, take off, carry, clear, undo, on whatever the board holds
      const next = rand(key.length * 7919 + f.electrons)
      const keys = levelsOf(orderFor(species)).flatMap((l) => [...l.orbitals])
      let s = A.pickFree(build(), key)
      for (let i = 0; i < 200; i++) {
        const k = keys[Math.floor(next() * keys.length)]!
        const m = Math.floor(next() * 10)
        s = m < 5 ? A.addElectron(s, k) : m < 8 ? A.removeElectron(s, k) : m < 9 ? A.moveElectron(s, k, keys[Math.floor(next() * keys.length)]!) : next() < 0.5 ? A.undo(s) : A.clearBoard(s)
        const rr = readOf(s)
        expect(rr.placed + rr.bank).toBe(f.electrons)
        expect(Object.values(s.board.placed).every((e) => (e?.length ?? 0) <= 2)).toBe(true)
        const lines = freeLines(rr, W, ALL)
        for (const l of lines) {
          expect(l.text).not.toMatch(/[{}]|undefined|NaN|\?\.$/)
          expect(voiceProblems(l.text)).toEqual([])
        }
        // ruling 3: a board that is not the ground state shows Placed and the rule lines only, never a bond order or
        // a negative one (code review M4)
        if (!rr.ground) {
          expect(freeChips(rr, W, true, ALL).map((c) => c.key)).toEqual(['placed'])
          expect(lines.some((l) => /Bond order|magnetic|configuration/.test(l.text))).toBe(false)
        }
        // ruling 4: bond order 0 gets no magnetism chip
        const want = !rr.ground ? 1 : rr.bondOrder === 0 ? 2 : 3
        expect(freeChips(rr, W, true, ALL)).toHaveLength(want)
        expect(freeChips(rr, W, false, ALL)).toHaveLength(want === 3 ? 4 : want)
        expect(freePair(rr, null, ALL).pair.look === 'question').toBe(!rr.ground)
      }
    })
  }
})

describe('impossible states are refused (board-and-sim.md §3.5, §10.2)', () => {
  it('a third electron in one orbital, and an electron past the species\' count, change nothing', () => {
    const s = filled('h2-p1')
    // σ1s holds 1; the bank is empty: no second electron can come from anywhere
    expect(A.addElectron(s, 'sigma1s')).toBe(s)
    const two = A.addElectron(A.addElectron(A.pickFree(build(), 'he2'), 'sigma1s'), 'sigma1s')
    expect(two.board.placed.sigma1s).toHaveLength(2)
    expect(A.addElectron(two, 'sigma1s')).toBe(two)
    expect(A.moveElectron(A.addElectron(two, 'sigma1s-star'), 'sigma1s-star', 'sigma1s').board.placed.sigma1s).toHaveLength(2)
  })
  it('species outside the core scope change nothing (H2 2+, Li2 2+, He2 1−, Ne2 1−, N2 4+, O2 4+, C2 4−)', () => {
    const s = A.pickFree(build(), 'o2')
    for (const k of ['h2-p2', 'li2-p2', 'he2-m1', 'ne2-m1', 'n2-p4', 'o2-p4', 'c2-m4', 'xx2', 'o3']) expect(A.pickFree(s, k)).toBe(s)
    // and outside free build
    expect(A.pickFree(A.initialState('lessons', ALL), 'o2').species).toBeNull()
  })
  it('the charge stepper stops at its ends and refuses the engine\'s species with their lines', () => {
    expect(stepCharge('He', 0, -1, ALL)).toEqual({ ok: false, why: 'refused', line: 'w.free.he2-limit' })
    expect(stepCharge('Ne', 0, -1, ALL)).toEqual({ ok: false, why: 'refused', line: 'w.free.ne2-limit' })
    expect(stepCharge('H', 1, 1, ALL)).toEqual({ ok: false, why: 'refused', line: 'w.free.no-e.h' })
    expect(stepCharge('Li', 1, 1, ALL)).toEqual({ ok: false, why: 'refused', line: 'w.free.no-e.li' })
    expect(stepCharge('N', 2, 1, ALL)).toEqual({ ok: false, why: 'end' })
    expect(stepCharge('N', -2, -1, ALL)).toEqual({ ok: false, why: 'end' })
    // carbon steps 2+ to 4+ and back (S28)
    expect(stepCharge('C', 2, 1, ALL)).toEqual({ ok: true, charge: 4, film: true })
    expect(stepCharge('C', 4, 1, ALL)).toEqual({ ok: false, why: 'end' })
    expect(stepCharge('C', 4, -1, ALL)).toEqual({ ok: true, charge: 2, film: true })
    // He2 2+ and Be2 2+ keep 2 electrons each, so they are in range
    expect(stepCharge('He', 1, 1, ALL)).toEqual({ ok: true, charge: 2, film: true })
    expect(stepCharge('Be', 1, 1, ALL)).toEqual({ ok: true, charge: 2, film: true })
    // every refusal line is a word row
    for (const id of ['w.free.he2-limit', 'w.free.ne2-limit', 'w.free.no-e.h', 'w.free.no-e.li']) expect(WORDS[id]).toBeTruthy()
  })
  it('every charge the stepper reaches from neutral is in scope, and every in-scope charge is reachable', () => {
    for (const el of FREE_ELEMENTS) {
      const seen = new Set([0])
      for (const dir of [1, -1] as const) {
        let q = 0
        for (;;) {
          const r = stepCharge(el, q, dir, ALL)
          if (!r.ok) break
          q = r.charge
          seen.add(q)
        }
      }
      const want = freeScope().filter((x) => x.atoms[0] === el).map((x) => x.charge)
      expect([...seen].sort((a, b) => a - b), el).toEqual(want.sort((a, b) => a - b))
    }
  })
})

describe('a charge change keeps the electrons where they still fit (board-and-sim.md §10.2)', () => {
  it('O2 to O2+ takes the electron off π*2p; back to O2 puts one in the bank', () => {
    const o2 = filled('o2')
    const plus = A.pickFree(o2, 'o2-p1')
    expect(plus.board.bank).toBe(0)
    expect(readOf(plus).ground).toBe(true)
    expect(configText(readOf(plus).config)).toBe('(σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)¹')
    const back = A.pickFree(plus, 'o2')
    expect(back.board.bank).toBe(1)
    expect(back.board.placed).toEqual(plus.board.placed)
  })
  it('O2 straight to O2 2+ empties π*2p; C2 2+ to C2 4+ empties π2p; N2 to N2+ takes σ2p\'s electron', () => {
    expect(readOf(A.pickFree(filled('o2'), 'o2-p2')).ground).toBe(true)
    expect(readOf(A.pickFree(filled('c2-p2'), 'c2-p4')).ground).toBe(true)
    expect(configText(readOf(A.pickFree(filled('n2'), 'n2-p1')).config)).toBe('(σ2s)²(σ*2s)²(π2p)⁴(σ2p)¹')
  })
  it('another element starts an empty diagram with every electron in the bank; Undo starts over', () => {
    const s = A.pickFree(filled('o2'), 'n2')
    expect(s.board.placed).toEqual({})
    expect(s.board.bank).toBe(10)
    expect(s.history).toEqual([])
    expect(A.pickFree(s, null).species).toBeNull()
  })
})

describe('the lines and chips read the board (board-and-sim.md §10.4, §5.1; fix round rulings 3 and 4)', () => {
  it('O2 filled: the order, the count with its noun, the bond order worked in words, the magnetism and the configuration', () => {
    const lines = freeLines(readOf(filled('o2')), W, ALL).map((l) => l.text)
    expect(lines).toEqual([
      'O2 uses the diagram with σ2p below π2p, the one for O2 through Ne2 and their ions.',
      'Each oxygen atom brings 6 valence electrons, so O2 has 6 + 6 = 12 valence electrons.',
      'The bonding orbitals σ2s, σ2p and π2p hold 8 electrons and the antibonding orbitals σ*2s and π*2p hold 4 electrons. Bond order = ½ × (8 − 4) = 2.',
      'The two π*2p orbitals hold 1 electron each, so O2 has 2 unpaired electrons and is paramagnetic.',
      'MO configuration: (σ2s)^2(σ*2s)^2(σ2p)^2(π2p)^4(π*2p)^2',
    ])
  })
  it('an ion names its charge and its element\'s diagram; one σ orbital and one unpaired electron read in the singular', () => {
    const lines = freeLines(readOf(filled('h2-p1')), W, ALL).map((l) => l.text)
    expect(lines).toContain('Each hydrogen atom brings 1 valence electron, and the 1+ charge takes away 1, so H2^+ has 1 valence electron.')
    // the 1s order line says which diagram, so the ion line doesn't say it again (code r2 n10)
    expect(lines).toContain('H2^+ uses the 1s diagram.')
    expect(lines.filter((l) => /uses/.test(l))).toHaveLength(1)
    expect(freeLines(readOf(filled('c2-p2', build(ALL.slice(0, 9)))), W, ALL.slice(0, 9)).map((l) => l.text)).toContain('C2^2+ uses carbon\'s diagram, the same as C2.')
    expect(lines).toContain('The bonding orbital σ1s holds 1 electron, and no electrons are in antibonding orbitals. Bond order = ½ × (1 − 0) = ½.')
    expect(lines).toContain('σ1s holds 1 electron, so H2^+ has 1 unpaired electron and is paramagnetic.')
    const he = freeLines(readOf(filled('he2-p1')), W, ALL).map((l) => l.text)
    expect(he).toContain('The bonding orbital σ1s holds 2 electrons and the antibonding orbital σ*1s holds 1 electron. Bond order = ½ × (2 − 1) = ½.')
  })
  it('bond order 0: the B-bo0 line, no magnetism line or chip, the atoms apart and no magnet (Q36, ruling 4)', () => {
    const r = readOf(filled('be2'))
    const lines = freeLines(r, W, ALL).map((l) => l.text)
    expect(lines).toContain("Bond order 0: the two atoms don't stay together as a molecule.")
    expect(lines.some((l) => /magnetic|unpaired/.test(l))).toBe(false)
    expect(freeChips(r, W, false, ALL).map((c) => c.key)).toEqual(['placed', 'bo'])
    expect(freePair(r, null, ALL).pair).toMatchObject({ look: 'apart', distance: FAR, magnet: null, scale: false })
  })
  it('a board that breaks a rule says what it holds and gives no bond order, magnetism or configuration (ruling 3)', () => {
    let s = A.pickFree(build(), 'o2')
    for (const k of ['sigma2s', 'sigma2s', 'sigma2s-star', 'sigma2s-star', 'sigma2p', 'sigma2p', 'pi2p-y', 'pi2p-y', 'pi2p-z', 'pi2p-z', 'sigma2p-star', 'sigma2p-star'] as OrbitalKey[]) s = A.addElectron(s, k)
    const r = readOf(s)
    expect(r.complete && !r.ground).toBe(true)
    const lines = freeLines(r, W, ALL).map((l) => l.text)
    expect(lines).toContain('This diagram has 2 electrons in σ*2p while π*2p has room.')
    expect(lines.some((l) => /Bond order|paramagnetic|diamagnetic|configuration/.test(l))).toBe(false)
    expect(freeChips(r, W, false, ALL).map((c) => c.key)).toEqual(['placed'])
    expect(freePair(r, null, ALL).pair.look).toBe('question')
    // pairing in π before both π orbitals hold one
    let p = A.pickFree(build(), 'b2')
    for (const k of ['sigma2s', 'sigma2s', 'sigma2s-star', 'sigma2s-star', 'pi2p-y', 'pi2p-y'] as OrbitalKey[]) p = A.addElectron(p, k)
    expect(freeLines(readOf(p), W, ALL).map((l) => l.text)).toContain('This diagram has 2 electrons in one π2p orbital while the other π2p orbital is empty.')
  })
  it('a board part filled shows its placed count only, with the rule lines if any (ruling 3, design M1)', () => {
    let half = A.pickFree(build(), 'n2')
    for (const k of ['sigma2s', 'sigma2s', 'sigma2s-star', 'sigma2s-star', 'pi2p-y'] as OrbitalKey[]) half = A.addElectron(half, k)
    const r = readOf(half)
    expect(freeChips(r, W, false, ALL).map((x) => [x.key, x.state, x.value])).toEqual([['placed', 'wait', '5 of 10']])
    expect(freeLines(r, W, ALL).map((l) => l.k)).toEqual(['order', 'count'])
  })
  it('the chips on a ground state: Placed green, then Bond order and Magnetism with no right-or-wrong mark', () => {
    const phone = freeChips(readOf(filled('o2')), W, true, ALL)
    expect(phone.map((x) => [x.key, x.state, x.name, x.value])).toEqual([['placed', 'right', 'Placed', '12 of 12'], ['bo', 'live', 'Bond order', '2'], ['mag', 'live', 'Magnetism', 'Paramagnetic']])
    expect(phone[1]!.text).toBe('Bond order 2: 8 electrons in bonding orbitals, 4 electrons in antibonding orbitals')
    expect(phone[2]!.text).toBe('Magnetism: paramagnetic, with 2 unpaired electrons on the diagram')
    // desktop as the guided chip writes it (code review m17); the spoken bond order in the singular where it is 1
    const desk = freeChips(readOf(filled('h2-p1')), W, false, ALL)
    expect(desk.map((x) => [x.key, x.name, x.value])).toEqual([['placed', 'Electrons placed', '1 of 1'], ['bo', 'Bond order', '½'], ['unpaired', 'Unpaired electrons', '1'], ['mag', 'Magnetism:', 'paramagnetic']])
    expect(desk[1]!.text).toBe('Bond order ½: 1 electron in bonding orbitals, 0 electrons in antibonding orbitals')
  })
  it('the what-if order (ruling 2): B2 swapped and filled reads bond order 1, 0 unpaired, diamagnetic, as what it would be', () => {
    const b2 = A.pickFree(build(), 'b2')
    const end = last(A.freeFillSteps(b2, 'unmixed'))
    const r = freeRead(A.speciesOfKey('b2')!, end.board, 'unmixed')
    expect({ ground: r.ground, bo: r.bondOrder, u: r.unpaired, m: r.magnetism, whatIf: r.whatIf }).toEqual({ ground: true, bo: 1, u: 0, m: 'diamagnetic', whatIf: true })
    const lines = freeLines(r, W, ALL).map((l) => l.text)
    expect(lines[0]).toBe('With σ2p and π2p swapped, this diagram puts σ2p below π2p. B2 really uses the one with π2p below σ2p.')
    expect(lines).toContain('On the swapped diagram, B2 would have 0 unpaired electrons and would be diamagnetic.')
    // the picture is a what-if: the pair view keeps its "?" and no magnet says what B2 is
    expect(freePair(r, null, ALL).pair).toMatchObject({ look: 'question', magnet: null })
    // B2's own order still fills π2p first
    expect(readOf(last(A.freeFillSteps(b2))).unpaired).toBe(2)
  })
  it('a swapped board states nothing as fact about the species (gate r2 NM1, lead ruling: labelled, never stated as fact)', () => {
    const b2 = A.pickFree(build(), 'b2')
    const r = freeRead(A.speciesOfKey('b2')!, last(A.freeFillSteps(b2, 'unmixed')).board, 'unmixed')
    // the chips: Placed only; the swapped reading is in the lines, each one marked
    // every size adds the swapped label beside Placed (PM item 6 on phones; Sam 2026-12-07: on desktop too, beside the tile)
    expect(freeChips(r, W, false, ALL).map((c) => [c.key, c.text])).toEqual([['placed', 'Electrons placed 6 of 6'], ['swap', 'Swapped: σ2p below π2p']])
    expect(freeChips(r, W, true, ALL).map((c) => [c.key, c.text])).toEqual([['placed', 'Electrons placed 6 of 6'], ['swap', 'Swapped: σ2p below π2p']])
    // the ledger draws no order tile while swapped: the chip says it once (Sam 2026-12-07)
    expect(freeTiles(r, W, ALL)).toEqual(['6 valence electrons'])
    const lines = freeLines(r, W, ALL)
    for (const l of lines.filter((x) => ['bo', 'mag', 'config'].includes(x.k))) expect(l.text, l.k).toMatch(/^On the swapped diagram, /)
    expect(lines.map((l) => l.k)).toEqual(['order', 'count', 'bo', 'mag', 'config'])
    expect(lines.find((l) => l.k === 'config')!.text).toBe('On the swapped diagram, the MO configuration would be (σ2s)^2(σ*2s)^2(σ2p)^2.')
    expect(lines.find((l) => l.k === 'bo')!.text).toBe('On the swapped diagram, the bonding orbitals σ2s and σ2p hold 4 electrons and the antibonding orbital σ*2s holds 2 electrons. Bond order = ½ × (4 − 2) = 1.')
    // every period 2 species on the swapped order, after every lesson: Placed and the swapped label only, no order tile
    for (const x of freeScope().filter((y) => orderFor(y) !== '1s')) {
      const other = orderFor(x) === 'mixed' ? 'unmixed' : 'mixed'
      const s = last(A.freeFillSteps(A.pickFree(build(), moKey(x)), other))
      const rr = freeRead(x, s.board, other)
      expect(freeChips(rr, W, false, ALL).map((c) => c.key), moKey(x)).toEqual(['placed', 'swap'])
      expect(freeChips(rr, W, true, ALL).map((c) => c.key), moKey(x)).toEqual(['placed', 'swap'])
      expect(freeTiles(rr, W, ALL), moKey(x)).toHaveLength(1)
    }
  })
  it('one name for the switch: "swapped" in every line, never "what-if" (code r2 n7)', () => {
    for (const x of freeScope().filter((y) => orderFor(y) !== '1s')) {
      const other = orderFor(x) === 'mixed' ? 'unmixed' : 'mixed'
      const s = last(A.freeFillSteps(A.pickFree(build(), moKey(x)), other))
      const rr = freeRead(x, s.board, other)
      const texts = [...freeLines(rr, W, ALL).map((l) => l.text), ...freeChips(rr, W, false, ALL).flatMap((c) => [c.name, c.value, c.text]), ...freeTiles(rr, W, ALL)]
      expect(texts.filter((t) => /what-if/i.test(t)), moKey(x)).toEqual([])
    }
  })
  it('the desktop count tile reads in the singular on 1 electron (code r2 n5)', () => {
    expect(freeTiles(readOf(filled('h2-p1')), W, ALL)[0]).toBe('1 valence electron')
    expect(freeTiles(readOf(filled('li2-p1')), W, ALL)[0]).toBe('1 valence electron')
    expect(freeTiles(readOf(filled('h2')), W, ALL)[0]).toBe('2 valence electrons')
  })
  it('an ion says which diagram it uses once (code r2 n10)', () => {
    for (const x of freeScope().filter((y) => y.charge !== 0)) {
      for (const solved of [ALL, ALL.slice(0, 9)]) {
        if (!isOpen(x, solved)) continue
        const lines = freeLines(readOf(filled(moKey(x), build(solved))), W, solved).map((l) => l.text)
        expect(lines.filter((l) => /\buses\b/.test(l)), `${moKey(x)} ${solved.length}`).toHaveLength(1)
      }
    }
  })
  it('the order numbers Fill for me pops: one per level that holds an electron, in filling order', () => {
    expect(fillNumbers('unmixed', fill(sp('O')).fill)).toEqual([{ level: 'sigma2s', n: 1 }, { level: 'sigma2s-star', n: 2 }, { level: 'sigma2p', n: 3 }, { level: 'pi2p', n: 4 }, { level: 'pi2p-star', n: 5 }])
    expect(fillNumbers('mixed', fill(sp('N')).fill).map((x) => x.n)).toEqual([1, 2, 3, 4])
    expect(fillNumbers('1s', fill(sp('He')).fill)).toEqual([{ level: 'sigma1s', n: 1 }, { level: 'sigma1s-star', n: 2 }])
  })
  it('free build reads a species only on its tab and outside a lesson (code review m11)', () => {
    expect(freeSpecies({ mode: 'build', lesson: null, species: 'o2' })).toBe('o2')
    expect(freeSpecies({ mode: 'build', lesson: 'L10', species: 'o2' })).toBeNull()
    expect(freeSpecies({ mode: 'lessons', lesson: null, species: 'o2' })).toBeNull()
    expect(freeCue({ ...A.pickFree(build(), 'h2'), lesson: 'L4' })).toBeNull()
  })
})

describe('the pair view\'s distance (board-and-sim.md §9.1 "Free build"; Q37 ruling 2026-11-30)', () => {
  const step = (memo: PairMemo, key: string) => freePair(readOf(filled(key)), memo, ALL)
  it('within one element each charge change moves 0.2 d per unit of bond order, with "Not to scale" off the middle', () => {
    let a = step(null, 'o2')
    expect(a.pair).toMatchObject({ distance: MIDDLE, scale: false, magnet: 'paramagnetic' })
    a = step(a.memo, 'o2-p1')
    expect(a.pair).toMatchObject({ distance: 2.1, scale: true })
    a = step(a.memo, 'o2-p2')
    expect(a.pair).toMatchObject({ distance: 2, scale: true, magnet: 'diamagnetic' })
  })
  // W6-C (chemistry review minor 4, lead ruling 2026-12-09, superseding the Q37 note that kept C2- closer): NIST
  // (SOURCES-2026-11-30 Q37 table) gives C2 1.24253 Å and C2- 1.26821 Å, so bond order 2 to 2½ would draw C2- shorter
  // than its measured length; a carbon charge change keeps the distance it had
  it('a carbon charge change keeps the pair\'s distance, so C2- never draws shorter than C2', () => {
    const c2 = step(null, 'c2')
    const c = step(c2.memo, 'c2-m1')
    expect(c.pair.distance).toBe(c2.pair.distance)
    expect(c.pair).toMatchObject({ look: 'bonded', scale: false })
    expect(step(c.memo, 'c2').pair.distance).toBe(c2.pair.distance)
  })
  it('an element change, or a change up from bond order 0, starts at the middle distance', () => {
    expect(step(step(null, 'o2-p2').memo, 'n2').pair.distance).toBe(MIDDLE)
    expect(step(step(null, 'be2').memo, 'be2-p1').pair.distance).toBe(MIDDLE)
  })
})

describe('what opens when (terms-and-nav.md §9.4)', () => {
  it('H and He after L3, Li and Be after L7, B to N after L8, F and Ne after L9, O2 and its 12-electron twins after L10, L12\'s ions after L12', () => {
    expect(['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'F', 'Ne'].map((el) => opensAfter(sp(el as MoAtom)))).toEqual(['L3', 'L3', 'L7', 'L7', 'L8', 'L8', 'L8', 'L9', 'L9'])
    expect(opensAfter(sp('O'))).toBe('L10')
    // F2 2+ (L10's spiral species) holds O2's 12 electrons on oxygen's order (C-M5, code review M3)
    expect(opensAfter(sp('F', 2))).toBe('L10')
    // flow.ts L12 pools: o2-p1, n2-p1, o2-p2, n2-m2, c2-m2, f2-m1, f2-p1, o2-m2, n2-m1, c2-p1, o2-m1
    expect([...L12_IONS].sort()).toEqual(['c2-m2', 'c2-p1', 'f2-m1', 'f2-p1', 'n2-m1', 'n2-m2', 'n2-p1', 'o2-m1', 'o2-m2', 'o2-p1', 'o2-p2'])
    for (const k of L12_IONS) expect(opensAfter(A.speciesOfKey(k)!), k).toBe('L12')
    // fix round 2 (plan gap, lead ruling): an ion opens after L12 unless a pool before L12 uses it; N2 2+ (no pool
    // before L12) compares with N2 the way L12's PR-N2-PLUS does, C2 2+ is L8's
    expect(opensAfter(sp('N', 2))).toBe('L12')
    expect(opensAfter(sp('C', 2))).toBe('L8')
    expect(opensAfter(sp('F', -2))).toBe('L12')
    expect(opensAfter(sp('N', -2))).toBe('L12')
    expect(opensAfter(sp('H', -2))).toBe('L12')
    expect(elementOpensAfter('O')).toBe('L10')
    expect(isOpen(sp('O'), ALL.slice(0, 10))).toBe(false)
    expect(nextOpening(['L3'])).toBe('L7')
    expect(nextOpening(ALL.slice(0, 11))).toBe('L12')
    expect(nextOpening(ALL)).toBeNull()
    // before L12 the stepper passes over C2+ to C2 2+, naming the one it passed; N2 and O2 have no open ion before L12
    const to11 = ALL.slice(0, 12)
    expect(stepCharge('C', 0, 1, to11)).toEqual({ ok: true, charge: 2, skipped: { charge: 1, lesson: 'L12' }, film: false })
    expect(stepCharge('N', 0, 1, to11)).toEqual({ ok: false, why: 'locked', charge: 1, lesson: 'L12' })
    expect(stepCharge('O', 0, 1, to11)).toEqual({ ok: false, why: 'locked', charge: 1, lesson: 'L12' })
    expect(firstCharge('O', to11)).toBe(0)
  })
  it('the lock lines take the comma form and end with one mark (code review m1, m2)', () => {
    expect(lockLine(W, { el: 'Li' }, 'L7')).toBe('Lithium opens in free build after Lesson 7, Li2 and Be2.')
    expect(lockLine(W, { el: 'F' }, 'L9')).toBe('Fluorine opens in free build after Lesson 9, Which diagram?')
    expect(lockLine(W, { sp: sp('N', 1) }, 'L12')).toBe('N2^+ opens in free build after Lesson 12, Add or take away an electron.')
    // the line under the list takes the comma form too, so a title with its own colon reads once (gate r2 m1)
    expect(moreLine(W, ALL.slice(0, 9))).toBe('More molecules and ions open after Lesson 9, Which diagram?')
    expect(moreLine(W, ALL.slice(0, 10))).toBe('More molecules and ions open after Lesson 10, Oxygen: Lewis structure and MO diagram.')
    expect(moreLine(W, ALL)).toBeNull()
  })
  it('free build opens when the map\'s link does (map/model.ts tabOpen, code review m14)', () => {
    for (let n = 0; n <= ALL.length; n++) expect(freeOpen(ALL.slice(0, n))).toBe(tabOpen('build', ALL.slice(0, n)))
  })
  it('the cue: the picker until a species is chosen, then the bank while it holds electrons, then nothing', () => {
    expect(freeCue(build(['L3']))).toBe('picker')
    expect(freeCue(build([]))).toBeNull()
    const s = A.pickFree(build(), 'h2')
    expect(freeCue(s)).toBe('bank')
    expect(freeCue(filled('h2'))).toBeNull()
  })
  it('every parsed key round-trips (the picker writes moKey)', () => {
    for (const x of freeScope()) expect(parseMoKey(moKey(x))).toEqual({ ok: true, s: x })
    expect(freeScope().every(inCoreScope)).toBe(true)
  })
})

describe('words (code r2 n6)', () => {
  it('every free build row in OWN_WORDS is read by the code (a dead row would go to learning for review)', () => {
    const dir = join(__dirname, '../src/modules/mo')
    const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(d, f.name)) : /\.ts$/.test(f.name) && !/^words/.test(f.name) ? [join(d, f.name)] : []))
    const src = files(dir).map((f) => readFileSync(f, 'utf8')).join('\n')
    const dead = Object.keys(OWN_WORDS).filter((k) => k.startsWith('w.free.') && !src.includes(`'${k}'`))
    expect(dead).toEqual([])
  })
})

describe('CSS (code r2 n8)', () => {
  it("free build's pair-view symbol sizes reach a head's pair view only, never G7's cards or the foundations pictures", () => {
    const css = readFileSync(join(__dirname, '../src/modules/mo/mo.css'), 'utf8')
    const free = css.slice(css.indexOf('/* ===== M-FREE (W5)'), css.indexOf('/* ---- end M-FREE ---- */'))
    const sels = [...free.matchAll(/^([^{}\n]*\.mo-pv-atom[^{}\n]*)\{/gm)].map((m) => m[1]!.trim())
    expect(sels.length).toBeGreaterThan(0)
    expect(sels.filter((x) => !x.split(',').every((p) => /\.mo-head\b/.test(p)))).toEqual([])
  })
})

describe('timing (PM-2026-12-05-mfree item 4)', () => {
  it("the late settle after a fill runs after the student's scroll window, so a key press still gets its settle", async () => {
    const { TIMING } = await import('../src/modules/mo/timing')
    const t = TIMING as Record<string, { ms: number; ds: string }>
    expect(t.freeUserScroll?.ms).toBeGreaterThan(0)
    expect(t.freeSettleLate!.ms).toBeGreaterThan(t.freeUserScroll!.ms)
    expect(t.freeSettleLate!.ds).not.toMatch(/TBD/)
  })
})
