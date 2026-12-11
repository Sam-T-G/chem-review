// The MO plug-in API and the shot director (W4a fix round 1, review w4a B1, M1, minor 1): the five parts and their
// hosts, the cue grammar, the shot haptics on a fake clock (T-HAPTIC's unit half, platform.md §9.2), and leaving in
// the middle of a shot (no ticker job, no hold and no haptic after the module leaves).
import { describe, expect, it } from 'vitest'

import { createMotion, type MotionEnv } from '../src/kit/motion'
import { CUE_GROUPS, CUE_PREFIXES, CUE_WORDS, type CueName, type Feel } from '../src/modules/mo/contract'
import { definePart, type Part } from '../src/modules/mo/plug'
import { makeRich, moFinder, MO_TERM_CARDS, MO_TERM_ENTRIES, termCard } from '../src/modules/mo/terms'
import { createDirector } from '../src/modules/mo/ui/director'
import { PARTS } from '../src/modules/mo/ui/parts'
import type { ShotContext } from '../src/modules/mo/flow'
import { SHOT_ROWS, shotVersion, type ShotPick } from '../src/modules/mo/ui/shots'

function fakeClock() {
  let time = 1000
  let queue: ((t: number) => void)[] = []
  const env: MotionEnv = { now: () => time, raf: (cb) => queue.push(cb) }
  return {
    env,
    now: () => time,
    pending: () => queue.length,
    frame(ms: number) {
      time += ms
      const q = queue
      queue = []
      for (const cb of q) cb(time)
    },
  }
}

/** Plays a pick to its end on 16 ms frames and returns the haptics with their times from the start. */
async function feelsOf(pick: ShotPick, variant?: string, context?: ShotContext) {
  const c = fakeClock()
  const m = createMotion(c.env, { search: '?fx=full' })
  const log: { kind: Feel; at: number }[] = []
  const t0 = c.now()
  const d = createDirector({ motion: m, now: c.now, feel: (kind) => log.push({ kind, at: c.now() - t0 }) })
  let finished = false
  void d.play(pick, { variant, context }).then(() => (finished = true))
  for (let i = 0; i < 400 && !finished; i++) {
    c.frame(16)
    await Promise.resolve()
    await Promise.resolve()
  }
  return { log, finished }
}

const pickOf = (r: ReturnType<typeof shotVersion>): ShotPick => {
  if (r.play === null) throw new Error('nothing plays')
  return r as ShotPick
}

describe('the five parts (plug.ts, ui/parts.ts)', () => {
  it('lists every W4b part once, each with its host', () => {
    expect(PARTS.map((p) => [p.id, p.host])).toEqual([
      ['found', 'screen'],
      ['diagram', 'board'],
      ['guided', null],
      ['shape3d', 'sheet'],
      ['terms', null],
      // M-MAP (W5): the lesson map, H9 and H10, last so its paint of the map and the done screen lands last
      ['map', null],
      // M-PRACTICE (W5): the Practice tab, last, so on the tab its paint lands after the others stand down
      ['practice', null],
      // M-FREE (W5): the Free build tab, last, so on the tab its paint lands after the others stand down
      ['free', null],
    ])
  })
  it('each reader has one owner package', () => {
    const owners: Record<string, string[]> = {}
    for (const p of PARTS) for (const k of ['diagram', 'shape', 'checks', 'showTerm', 'termPicture'] as const) if (p[k]) (owners[k] ??= []).push(p.id)
    expect(owners).toEqual({ diagram: ['diagram'], shape: ['shape3d'], checks: ['guided'], showTerm: ['terms'], termPicture: ['terms'] })
    // cue and cueFrame: the foundations screen first, then the guided panel (foundations.md §6, board-and-sim.md §6)
    // M-MAP (W5): then the map, which answers only on the map and the done screen
    // M-PRACTICE then M-FREE (W5): the tab parts, each answering only on its own tab
    expect(PARTS.filter((p) => p.cue).map((p) => p.id)).toEqual(['found', 'guided', 'map', 'practice', 'free'])
  })
  it('definePart keeps the object', () => {
    const p: Part = { id: 'diagram', host: 'board', mount: () => undefined }
    expect(definePart(p)).toBe(p)
  })
})

describe('the terms.ts names (review w4a M2; the stub filled by M-TERMS, W4b)', () => {
  it('keeps the stub\'s names, and the finder, rich() and termCard answer from the filled table', () => {
    // M-EXTRAS: the 38 core terms and EXT rows 41, 42 (HOMO, LUMO)
    expect(MO_TERM_ENTRIES.length).toBe(40)
    expect(Object.keys(MO_TERM_CARDS).length).toBe(40)
    expect(termCard('bond-order')?.name).toBe('Bond order')
    expect(termCard('no-such-term')).toBeNull()
    expect(moFinder.pieces('Bond order is 2.')).toEqual([{ text: 'Bond order', term: 'bond-order' }, { text: ' is 2.', term: null }])
    expect(makeRich()('Bond order is 2.')).toMatch(/^<button type="button" class="mb-term" data-term="bond-order" data-key="term-0"[^>]*>Bond order<\/button> is 2\.$/)
    expect(moFinder.pieces('No term here.')).toEqual([{ text: 'No term here.', term: null }])
  })
})

describe('the data-cue grammar (contract.ts, review w4a B6)', () => {
  it('words, groups and prefixes do not collide, and each group names a prefix', () => {
    const groups = Object.keys(CUE_GROUPS)
    expect(new Set([...CUE_WORDS, ...groups, ...CUE_PREFIXES]).size).toBe(CUE_WORDS.length + groups.length + CUE_PREFIXES.length)
    for (const prefix of Object.values(CUE_GROUPS)) expect(CUE_PREFIXES).toContain(prefix)
  })
  it('the names the specs use type-check', () => {
    const names: CueName[] = ['next', 'bank', 'slot:pi2p-star-y', 'level:sigma2s', 'name:pi2p', 'box:bonding', 'stepper:O', 'stepper:total', 'choice:mixed', 'chip:0', 'sup:2', 'card:o2-p1', 'label:sigma1s', 'axis:halfway', 'p:x', 'atombox:2p-x', 'wave:b', 'atom:right', 'strip:lowest', 'choices', 'levels']
    expect(names.length).toBe(21)
  })
})

describe('shot haptics (ShotRow.feel; T-HAPTIC unit half, review w4a M1)', () => {
  const at = (lesson: 'L6' | 'L5' | 'L4' | 'L14', phase: 'worked' | 'independent' | null, context: 'step' | 'gate', step: string | null = null) => ({ lesson, phase, context, step })
  it('H4 plays with no haptic', async () => {
    const { log, finished } = await feelsOf(pickOf(shotVersion({ shot: 'H4', part: null }, at('L6', 'worked', 'step'), 'full')))
    expect(finished).toBe(true)
    expect(log).toEqual([])
  })
  it('H7.magnet plays with no haptic', async () => {
    const { log } = await feelsOf(pickOf(shotVersion({ shot: 'H7', part: 'magnet' }, at('L5', 'worked', 'step', 'G5.2'), 'full')))
    expect(log).toEqual([])
  })
  // MO rethink R2: H9's done moved from 1000 to 1820 ms with DIRECTION.md §4 M8's beat table (ui/shots.ts H9 row);
  // approved in "Sam's answers" (2026-12-11) in plan/rethink/DIRECTION.md, "R2's beat rows" (1)
  it('H9 fires one done, at C', async () => {
    const { log } = await feelsOf(pickOf(shotVersion({ shot: 'H9', part: 'main' }, at('L4', null, 'gate'), 'full')))
    expect(log.map((l) => l.kind)).toEqual(['done'])
    expect(log[0]!.at).toBeGreaterThanOrEqual(1820)
    expect(log[0]!.at).toBeLessThan(1820 + 32)
  })
  it("L14's gate chain (H9.lead then H10) fires exactly one done, at H10's C (320 + 1540)", async () => {
    const pick = pickOf(shotVersion({ shot: 'H9', part: 'lead' }, at('L14', null, 'gate'), 'full'))
    expect(pick.then?.play).toBe('H10')
    const { log } = await feelsOf(pick)
    expect(log.map((l) => l.kind)).toEqual(['done'])
    expect(log[0]!.at).toBeGreaterThanOrEqual(1860)
    expect(log[0]!.at).toBeLessThan(1860 + 48)
  })
  it('H-BOND fires one bond at C0; H6.order fires bond on O2+ and nothing on N2+', async () => {
    const hb = await feelsOf(pickOf(shotVersion({ shot: 'H-BOND', part: null }, at('L4', 'worked', 'step', 'G4.3'), 'full')), '2')
    expect(hb.log.map((l) => l.kind)).toEqual(['bond'])
    // MO rethink R2: H-BOND n = 2's bond moved from at least 430 to 1090 ms (32 ms upper bound) with DIRECTION.md §4 M6's
    // beat table; approved in "Sam's answers" (2026-12-11) in plan/rethink/DIRECTION.md, "R2's beat rows" (2)
    expect(hb.log[0]!.at).toBeGreaterThanOrEqual(1090)
    expect(hb.log[0]!.at).toBeLessThan(1090 + 32)
    const order = pickOf(shotVersion({ shot: 'H6', part: 'order' }, { lesson: 'L12', phase: 'worked', context: 'step', step: 'G4.3' }, 'full'))
    expect((await feelsOf(order, 'O2+')).log.map((l) => l.kind)).toEqual(['bond'])
    expect((await feelsOf(order, 'N2+')).log).toEqual([])
  })
  // lead ruling on review w4a R2-M2 (DS §4.10): haptics follow the event, not the tier; this replaces the round 1
  // test that asserted Still fired nothing
  it('in Still, H9 fires one done and H-BOND one bond, at once on the end frame', async () => {
    const h9 = pickOf(shotVersion({ shot: 'H9', part: 'main' }, at('L4', null, 'gate'), 'still'))
    expect(h9.version).toBe('end')
    expect((await feelsOf(h9, undefined, 'gate')).log.map((l) => l.kind)).toEqual(['done'])
    expect((await feelsOf(h9)).log.map((l) => l.kind)).toEqual(['done'])
    const hb = pickOf(shotVersion({ shot: 'H-BOND', part: null }, at('L4', 'worked', 'step', 'G4.3'), 'still'))
    expect((await feelsOf(hb, '1', 'step')).log.map((l) => l.kind)).toEqual(['bond'])
    const chain = pickOf(shotVersion({ shot: 'H9', part: 'lead' }, at('L14', null, 'gate'), 'still'))
    expect((await feelsOf(chain, undefined, 'gate')).log.map((l) => l.kind)).toEqual(['done'])
  })
  it('a handed-over answer fires nothing in any tier (last-miss, third-miss)', async () => {
    for (const tier of ['full', 'lite', 'still'] as const) {
      const last = pickOf(shotVersion({ shot: 'H-BOND', part: null }, { lesson: 'L4', phase: 'independent', context: 'last-miss', step: 'G4.3' }, tier))
      expect((await feelsOf(last, '1', 'last-miss')).log, tier).toEqual([])
      const third = pickOf(shotVersion({ shot: 'H-BOND', part: null }, { lesson: 'L4', phase: 'independent', context: 'third-miss', step: 'G4.3' }, tier))
      expect((await feelsOf(third, '1', 'third-miss')).log, tier).toEqual([])
      // with no context given, a handed-over end frame in Full or Lite is still silent
      if (tier !== 'still') expect((await feelsOf(third, '1')).log, tier).toEqual([])
    }
    for (const r of SHOT_ROWS) expect(Array.isArray(r.feel), r.id).toBe(true)
  })
})

describe('leaving in the middle of a shot (review w4a minor 1)', () => {
  it('stop() ends the ticker job and the hold, and no haptic fires after it', async () => {
    const c = fakeClock()
    const m = createMotion(c.env, { search: '?fx=full' })
    const log: Feel[] = []
    const d = createDirector({ motion: m, now: c.now, feel: (k) => log.push(k) })
    void d.play(pickOf(shotVersion({ shot: 'H9', part: 'main' }, { lesson: 'L4', phase: null, context: 'gate' }, 'full')))
    for (let i = 0; i < 19; i++) c.frame(16)
    expect(m.busy()).toBe(true)
    d.stop()
    expect(m.busy()).toBe(false)
    c.frame(16)
    expect(c.pending()).toBe(0)
    for (let i = 0; i < 200; i++) c.frame(16)
    expect(log).toEqual([])
    await d.play(pickOf(shotVersion({ shot: 'H9', part: 'main' }, { lesson: 'L4', phase: null, context: 'gate' }, 'full')))
    expect(c.pending()).toBe(0)
  })
})
