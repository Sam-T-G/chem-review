// The MO build's dead ends, each as the playthrough that finds it (P-PLAY; CHECK-AUDIT-2026-11-30 §3.4, §5 item 1).
// Reviews and a 39-minute browser demo found these; each case here fails on the commit before its fix (the red runs are
// logged in P-PLAY's scratch folder) and passes from the fix on. BL is final/BUILD-LOG.md's line.
import { describe, expect, it } from 'vitest'

import type { LessonId } from '../src/modules/mo/flow'
import { PROBES } from '../src/modules/mo/map/probes'
import { countIndependent, fresh, MAP_IDS, offered, play, RECOVERY, roundBound, viewOf, type World } from './mo-play'

const LESSON_MAP = MAP_IDS as readonly LessonId[]
/** The map with every lesson before `lesson` finished, and `lesson` opened from its Up next row. */
function opened(lesson: LessonId): World {
  const w = fresh(LESSON_MAP.slice(0, LESSON_MAP.indexOf(lesson)))
  return offered(w).find((m) => m.id === `start:${lesson}`)!.press(w)
}
/** Play to the lesson's gate and back to the done screen or the map. */
const toGate = (w: World, lesson: LessonId, o: Partial<Parameters<typeof play>[1]> = {}) =>
  play(w, { until: (x) => x.gates.some((g) => g.lesson === lesson) && viewOf(x) !== 'lesson', ...o })
const recovery = (kind: string) => RECOVERY[kind] as (w: World) => readonly string[] | null

describe('the dead ends of the MO build, as playthroughs', () => {
  it('L10 closes after one miss in its independent phase (BL L144: unclosable; fixed in 7660a0c)', () => {
    let missed = false
    const w = toGate(opened('L10'), 'L10', {
      wrong: (x, kind) => {
        if (missed || kind !== 'screen:L10-agree' || x.s.ladder.main?.phase !== 'independent') return null
        missed = true
        return recovery(kind)(x)
      },
    })
    expect(missed).toBe(true)
    expect(w.gates).toEqual([{ lesson: 'L10', context: 'gate' }])
  })

  it('L14 closes with every answer right (BL L108: never closed, its pool had no series; fixed in 87ec6d8)', () => {
    const w = toGate(opened('L14'), 'L14')
    expect(w.gates).toEqual([{ lesson: 'L14', context: 'gate' }])
  })

  it("L2's test-out with every answer right closes in its independent phase (BL L220: a clean item read as a miss; fixed in 9ada3ae)", () => {
    let w = fresh(['L0', 'L1'])
    w = offered(w).find((m) => m.id === 'start:L2')!.press(w)
    w = offered(w).find((m) => m.id === 'note:test:L2')!.press(w)
    w = play(w, { until: (x) => x.gates.length > 0 && viewOf(x) !== 'lesson', maxEntries: 20 })
    expect(w.gates).toEqual([{ lesson: 'L2', context: 'done-before' }])
  })

  it('P4 passes with every answer right and marks L12 and L13 (BL L191: its G3c test opened in L13, which hides G3c; fixed in af915c1)', () => {
    let w = fresh()
    w = offered(w).find((m) => m.id === 'place-check')!.press(w)
    w = play(w, { until: (x) => x.probes.length > 0 && !x.probe })
    const p4 = w.probes.find((p) => p.id === 'P4')
    expect(p4, JSON.stringify(w.probes.map((p) => [p.id, p.results]))).toBeDefined()
    expect(p4!.results).toEqual(PROBES[3]!.places.flatMap((pl) => pl.steps.map(() => true)))
    expect(w.s.solved).toEqual(expect.arrayContaining(['L12', 'L13']))
  })

  it("L9's gate closes within one round of its pool and spirals (BL L224: each spiral restarted the round at n2, so h2 waited for the spirals to run out; fixed in 6845d04)", () => {
    const n = new Map<string, number>()
    const w = toGate(opened('L9'), 'L9', { pressed: countIndependent(n) })
    expect(w.gates).toEqual([{ lesson: 'L9', context: 'gate' }])
    expect(n.get('L9/main')).toBeLessThanOrEqual(roundBound('L9', 'main'))
  })

  it('L12 and L14 at G3c: the move the ion needs can be made on the board (BL L224: the electrons were the app\'s and the bank empty; fixed in 6845d04)', () => {
    for (const lesson of ['L12', 'L14'] as const) {
      const w = toGate(opened(lesson), lesson)
      expect(w.gates, lesson).toEqual([{ lesson, context: 'gate' }])
    }
  })

  it('G3c after a wrong move: the cue goes to the way back and the lesson finishes (BL L227: refused moves with no message; fixed in 00cf0c5)', () => {
    const wrongIn = new Set<string>()
    const w = toGate(opened('L12'), 'L12', {
      wrong: (x, kind) => {
        if (kind !== 'step:G3c.move' || wrongIn.has(x.s.entry!)) return null
        const seq = recovery(kind)(x)
        if (seq) wrongIn.add(x.s.entry!)
        return seq
      },
    })
    // a cation one electron away (N2+), a cation two away (O2 2+) and an anion two away (N2 2-)
    expect([...wrongIn]).toEqual(expect.arrayContaining(['n2-p1', 'o2-p2', 'n2-m2']))
    expect(w.gates).toEqual([{ lesson: 'L12', context: 'gate' }])
  })

  it("L3 goes on after F2-5's He2 fill (BL L202: the guided panel stood down for good and M-FOUND dropped its Next; fixed in 6fae946)", () => {
    const w = toGate(opened('L3'), 'L3')
    expect(w.gates).toEqual([{ lesson: 'L3', context: 'gate' }])
  })
})
