// M-FREE fix round 1 (lead ruling 1): free build never shows an answer that a lesson the student has not finished
// asks. For each lesson Lx with every earlier lesson finished, every state free build can reach (each species the
// picker and the charge stepper open, its empty board, every frame of Fill for me, a board filled from the top, and the
// what-if order where it is open) is read the way the part draws it: the lines, the chips with their spoken text, the
// desktop tiles and the pair view. None may carry Lx's answer. The answers per lesson come from the ladder
// (A-ladder/ladder.md, each lesson's questions; flow.ts steps and pools):
//  - L4 Bond order (G4.1 to G4.4 on H2, H2+, H2-, He2+, He2; the He2+ prediction): bond order in any form, whether
//    the atoms stay together, bond sticks or the atoms parted;
//  - L5 Unpaired electrons (G5.1, G5.2): the unpaired count, para- or diamagnetic, the magnet;
//  - L9 Which diagram? (G2): which order a period 2 species uses, as a sentence or a tile;
//  - L10 Oxygen (O2's unpaired electrons, PR-O2-LEWIS): O2 itself, and any 12-electron board on oxygen's order
//    (N2 2-, F2 2+, an O2 ion) that states its 2 unpaired electrons;
//  - L11 Write the MO configuration (G6): the configuration;
//  - L12 Add or take away an electron (G3c, PR-O2-PLUS, PR-N2-PLUS): the ions its pool compares, and (fix round 2, plan
//    gap) every ion that compares with its parent the way L12 does, unless a pool before L12 already uses it;
//  - L13 Bond length (G7.2 a and d, "which has the shortest/longest bond" on one-element series; ladder.md: "The pair
//    views move to their bond-length distances only after the length question is answered"): the pair view off the
//    middle distance, and "Not to scale" (code r2 R2-M1).
import { describe, expect, it } from 'vitest'

import { levelsOf, moKey, orderFor, otherOrder, type OrbitalKey } from '../src/chem/mo'
import * as A from '../src/modules/mo/actions'
import type { State } from '../src/modules/mo/actions'
import { LESSONS, type LessonId } from '../src/modules/mo/flow'
import * as M from '../src/modules/mo/free/model'
import { text } from '../src/modules/mo/words'

const W = { text }
const ORDER: readonly LessonId[] = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13', 'L14']
const before = (l: LessonId) => ORDER.slice(0, ORDER.indexOf(l))

/** What the part shows for one state, as text (lines, chips' name, value and spoken text, tiles) plus the pair view. */
type Shown = { key: string; order: string; texts: string[]; chips: string[]; pair: { look: string; magnet: unknown }; ground: boolean; unpairedOnPiStar: number }
// the fix round's API takes the solved list and the shown order; the code before it took neither (the red run)
const call = <T>(f: (...a: never[]) => T, ...a: unknown[]): T => (f as unknown as (...x: unknown[]) => T)(...a)

function shown(s: State, solved: readonly string[], order?: 'mixed' | 'unmixed' | '1s'): Shown {
  const sp = A.speciesOfKey(s.species!)!
  const r = call(M.freeRead, sp, s.board, order)
  const lines = call(M.freeLines, r, W, solved) as { text: string }[]
  const chipsD = call(M.freeChips, r, W, false, solved) as { key: string; name: string; value: string; text: string }[]
  const chipsP = call(M.freeChips, r, W, true, solved) as { key: string; name: string; value: string; text: string }[]
  const tiles = typeof (M as Record<string, unknown>).freeTiles === 'function' ? (call((M as unknown as { freeTiles: (...a: never[]) => string[] }).freeTiles, r, W, solved) as string[]) : []
  const pair = call(M.freePair, r, null, solved) as { pair: { look: string; magnet: unknown } }
  const chips = [...chipsD, ...chipsP]
  return {
    key: moKey(sp),
    order: r.order,
    texts: [...lines.map((l) => l.text), ...chips.flatMap((c) => [c.name, c.value, c.text]), ...tiles],
    chips: chips.map((c) => c.key),
    pair: { look: pair.pair.look, magnet: pair.pair.magnet },
    ground: r.ground,
    unpairedOnPiStar: (['pi2p-star-y', 'pi2p-star-z'] as OrbitalKey[]).filter((k) => s.board.placed[k]?.length === 1).length,
  }
}

/** Every state free build can reach with `solved` finished. */
function reachable(solved: readonly string[]): Shown[] {
  const out: Shown[] = []
  const base = A.initialState('build', solved)
  for (const sp of M.freeScope()) {
    if (!M.isOpen(sp, solved)) continue
    const s0 = A.pickFree(base, moKey(sp))
    const orders: ('mixed' | 'unmixed' | '1s' | undefined)[] = [undefined]
    // the what-if order, where the switch is open (lead ruling 2: after L9)
    const other = otherOrder(orderFor(sp))
    if (other && solved.includes('L9')) orders.push(other)
    for (const order of orders) {
      const steps = call(A.freeFillSteps, s0, order) as State[]
      for (const s of [s0, ...steps]) out.push(shown(s, solved, order))
      // a board filled from the top down: every electron placed, the filling rules broken
      let top = s0
      const keys = levelsOf(order ?? orderFor(sp)).flatMap((l) => [...l.orbitals]).reverse()
      for (const k of keys) for (let i = 0; i < 2; i++) top = A.addElectron(top, k)
      out.push(shown(top, solved, order))
    }
  }
  return out
}

const L12_IONS = Object.values(LESSONS.L12.pools).flat().filter((e) => !e.includes(':') && /-[pm]\d$/.test(e))

/** Every species in a pool of a lesson before `l` (flow.ts pools; L0's sets are in its pools). */
const poolsBefore = (l: LessonId) => new Set(before(l).flatMap((id) => Object.values(LESSONS[id].pools).flat()))

/** The pair view as the part draws it over a walk of the charge stepper: each element's open charges from its first
 *  one up to the stepper's end and back down to the other end, each filled to the ground state, the memo carried from
 *  step to step as free/part.ts carries it (code r2 R2-M1: the leak test passed no memo, so it never saw a distance). */
function chargeWalk(solved: readonly string[]): { key: string; distance: number; scale: boolean }[] {
  const out: { key: string; distance: number; scale: boolean }[] = []
  for (const el of M.FREE_ELEMENTS) {
    if (!M.elementOpen(el, solved)) continue
    let memo: M.PairMemo = null
    let q = M.firstCharge(el, solved)
    const visit = (charge: number) => {
      const key = moKey({ atoms: [el, el], charge })
      const s = A.pickFree(A.initialState('build', solved), key)
      const end = (A.freeFillSteps(s) as State[]).at(-1) ?? s
      const r = M.freeRead(A.speciesOfKey(key)!, end.board)
      const next = M.freePair(r, memo, solved)
      memo = next.memo
      if (next.pair.look === 'bonded') out.push({ key, distance: next.pair.distance, scale: next.pair.scale })
    }
    visit(q)
    for (const dir of [1, -1, -1, 1] as const) {
      // up to the end, down to the other end, and up again, so a memo carried across 0 is read too
      for (let i = 0; i < 8; i++) {
        const st = M.stepCharge(el, q, dir, solved)
        if (!st.ok) break
        q = st.charge
        visit(q)
      }
    }
  }
  return out
}

describe('free build gives away no answer of a lesson not finished yet (lead ruling 1)', () => {
  it('L4: with L0 to L3 finished, no bond order, no "stay together", no sticks or parted atoms', () => {
    const bad = reachable(before('L4')).filter((x) => x.texts.some((t) => /bond order|stay together/i.test(t)) || x.chips.includes('bo') || x.pair.look !== 'question')
    expect(bad.map((x) => x.key)).toEqual([])
  })
  it('L5: with L0 to L4 finished, no unpaired count, no para- or diamagnetic, no magnet', () => {
    const bad = reachable(before('L5')).filter((x) => x.texts.some((t) => /unpaired|paramagnetic|diamagnetic/i.test(t)) || x.chips.includes('mag') || x.chips.includes('unpaired') || x.pair.magnet !== null)
    expect(bad.map((x) => x.key)).toEqual([])
  })
  it('L9: with L0 to L8 finished, no line or tile says which order a period 2 species uses', () => {
    const bad = reachable(before('L9')).filter((x) => x.order !== '1s' && x.texts.some((t) => /below/.test(t)))
    expect(bad.map((x) => x.key)).toEqual([])
  })
  it('L10: with L0 to L9 finished, O2 is not reachable and no board states 2 unpaired electrons in π*2p', () => {
    const all = reachable(before('L10'))
    expect(all.filter((x) => x.key === 'o2')).toEqual([])
    const bad = all.filter((x) => x.unpairedOnPiStar === 2 && x.texts.some((t) => /π\*2p orbitals hold 1 electron each|2 unpaired|paramagnetic/i.test(t)))
    expect(bad.map((x) => x.key)).toEqual([])
  })
  it('L11: with L0 to L10 finished, no MO configuration', () => {
    const bad = reachable(before('L11')).filter((x) => x.texts.some((t) => /configuration|\(σ|\(π/.test(t)))
    expect(bad.map((x) => x.key)).toEqual([])
  })
  it('L12: with L0 to L11 finished, none of the ions L12 compares is reachable', () => {
    expect(L12_IONS.length).toBeGreaterThan(5)
    const keys = new Set(reachable(before('L12')).map((x) => x.key))
    expect(L12_IONS.filter((k) => keys.has(k))).toEqual([])
  })
  it('L12 (fix round 2, plan gap): with L0 to L11 finished, every ion free build opens is one a pool before L12 uses', () => {
    const pooled = poolsBefore('L12')
    const ions = [...new Set(reachable(before('L12')).map((x) => x.key))].filter((k) => /-[pm]\d$/.test(k))
    expect(ions.filter((k) => !pooled.has(k))).toEqual([])
    // the ions those pools use stay open: L4's, L7's, L8's and L10's
    expect(ions.sort()).toEqual(['b2-p1', 'be2-p1', 'c2-m1', 'c2-p2', 'f2-p2', 'h2-m1', 'h2-p1', 'he2-p1', 'li2-p1'])
  })
  it('M3 (lead ruling): before L12, a charge step that skips an L12 ion plays no ghost and no leave film', () => {
    for (const l of ['L9', 'L10', 'L11', 'L12'] as LessonId[]) {
      // L8, L9, L10 and L11 finished: C2's + skips C2+ (L12's pool) to C2 2+ (L8's pool)
      const step = M.stepCharge('C', 0, 1, before(l)) as { ok: boolean; charge?: number; skipped?: unknown; film?: boolean }
      expect(step, l).toMatchObject({ ok: true, charge: 2, skipped: { charge: 1, lesson: 'L12' }, film: false })
    }
    // after L12 every step is open and plays its film (§10.2)
    expect(M.stepCharge('C', 0, 1, before('L13'))).toMatchObject({ ok: true, charge: 1, film: true })
    expect(M.stepCharge('C', 2, 1, before('L13'))).toMatchObject({ ok: true, charge: 4, film: true })
  })
  it('L13 (code r2 R2-M1): with L0 to L12 finished, the pair view stays at the middle distance across every charge step, with no "Not to scale"', () => {
    const walk = chargeWalk(before('L13'))
    expect(walk.length).toBeGreaterThan(20)
    expect(walk.filter((x) => x.distance !== M.MIDDLE || x.scale)).toEqual([])
  })
  it('after L13 the same walk moves the pair by bond order, with "Not to scale" off the middle', () => {
    const walk = chargeWalk(before('L14'))
    expect(walk.some((x) => x.scale && x.distance !== M.MIDDLE)).toBe(true)
  })
  it('with every lesson finished, the readings are all there on a ground state', () => {
    const all = reachable(ORDER)
    const o2 = all.find((x) => x.key === 'o2' && x.ground && x.order === 'unmixed')!
    expect(o2.chips).toEqual(expect.arrayContaining(['placed', 'bo', 'mag']))
    expect(o2.texts.some((t) => /MO configuration/.test(t))).toBe(true)
    expect(o2.pair.magnet).toBe('paramagnetic')
  })
})

