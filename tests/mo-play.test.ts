// The MO playthrough at the model level (P-PLAY; CHECK-AUDIT-2026-11-30 §5 items 1, 4 and 5): the store driven from the
// lesson map through L0 to L14 with the engine as the answer key, every test-out and the placement probes, one
// wrong-then-recover per step kind in every lesson, and a second press of each advance. The student and the glue are
// tests/mo-play.ts. The named dead ends of the build are tests/mo-play-dead-ends.test.ts.
//
// Every list here comes from the module's own tables (MAP_IDS, LESSONS, SUB_STEPS, PROBES), so a new lesson, step or
// probe joins on its own; a new step kind with no row in mo-play.ts RECOVERY fails 'every step kind has a recovery case'.
import { describe, expect, it } from 'vitest'

import * as A from '../src/modules/mo/actions'
import { LESSONS, SUB_STEPS, type LessonId } from '../src/modules/mo/flow'
import { needsOf } from '../src/modules/mo/map/model'
import { PROBES } from '../src/modules/mo/map/probes'
import { countIndependent, cueAt, fresh, kindAt, MAP_IDS, offered, play, RECOVERY, roundBound, sightOf, viewOf, wrongOnce, type Move, type World } from './mo-play'

/** Open findings: a dead end this playthrough finds at HEAD that is not this package's to fix (src is out of P-PLAY's
 *  scope). Each is matched exactly, and 'each open finding still happens' fails once it is fixed, so the row goes then.
 *  Never add a row to make a new dead end pass: route it to its owner first (the lead's call). */
const OPEN: readonly { id: string; owner: string; what: string; match: (dead: string, w: World) => boolean }[] = [
  // PLAY-1 (M-0039) and PLAY-3 (M-0038) fixed by M-PLAYFIX: the playthrough now requires the fixed behavior
]
/** Open findings where a gate never closes (the run cannot finish): the lesson and how it was opened. */
const OPEN_GATES: readonly { id: string; owner: string; what: string; lesson: LessonId; how: 'test-out' }[] = [
  // PLAY-2 (M-0037) fixed by M-PLAYFIX: L10's test-out closes in its independent phase like every other lesson
]
const seenOpen = new Set<string>()
const known = (dead: string, w: World) => {
  const f = OPEN.find((x) => x.match(dead, w))
  if (f) seenOpen.add(f.id)
  return !!f
}

const end = (w: World) => w.s.mode === 'practice'
const LESSON_MAP = MAP_IDS as readonly LessonId[]

/** The control a press lands on: the move's id with the screen it sits on. A second press finds the same control only
 *  when the screen kept it (no arrival); a new screen's control arrives and takes no press until it has (M-0006). */
const controlOf = (w: World, m: Move) => `${m.id}@${viewOf(w)}|${w.s.lesson}|${w.s.entry}|${w.s.member}|${w.s.screen}|${w.s.step}|${w.s.move}|${JSON.stringify(Object.keys(w.s.answers))}`
const doubles: string[] = []
let advances = 0
function doublePress(before: World, id: string, after: World) {
  const m = offered(before).find((x) => x.id === id)
  if (!m || (m.kind !== 'advance' && m.kind !== 'nav' && m.kind !== 'local')) return
  advances++
  if (sightOf(after) === sightOf(before)) return
  const again = offered(after).find((x) => controlOf(after, x) === controlOf(before, m))
  if (!again) return
  const twice = again.press(after)
  const what = `a second press of "${id}" does more at ${controlOf(before, m)}`
  if ((JSON.stringify(twice.s) !== JSON.stringify(after.s) || twice.done !== after.done || twice.h7.length !== after.h7.length) && !known(what, after)) doubles.push(what)
}

const mains: string[] = []
let mainSeen = 0
const independent = new Map<string, number>()
const count = countIndependent(independent)

// The two whole runs, shared by the checks below (each takes about a second).
let clean: { w: World; kinds: Map<string, Set<string>> } | null = null
const cleanRun = () =>
  (clean ??= (() => {
    const kinds = new Map<string, Set<string>>()
    const w = play(fresh(), {
      until: end,
      known,
      pressed: (b, id, a) => {
        doublePress(b, id, a)
        count(b, id, a)
      },
      seen: (x) => {
        const v = viewOf(x)
        if (v === 'map' || v === 'done') {
          mainSeen++
          const n = offered(x).filter((m) => m.places.includes('next')).map((m) => m.id)
          if (n.length !== 1) mains.push(`${v} ${x.s.lesson}: ${n.join(' ') || 'none'}`)
        }
        const k = kindAt(x)
        if (k) (kinds.get(k) ?? kinds.set(k, new Set()).get(k)!).add(x.s.lesson!)
      },
    })
    return { w, kinds }
  })())
let wrong: { w: World; fired: Map<string, Set<string>> } | null = null
const wrongRun = () =>
  (wrong ??= (() => {
    const fired = new Map<string, Set<string>>()
    return { w: play(fresh(), { until: end, known, wrong: wrongOnce(fired) }), fired }
  })())

describe('the playthrough from the lesson map (§5 item 1)', () => {
  it('L0 to L14 with every answer right: no dead end, each gate closes once, in map order, and the module ends', () => {
    const { w } = cleanRun()
    expect(w.gates).toEqual(LESSON_MAP.map((lesson) => ({ lesson, context: 'gate' })))
    expect(w.s.solved).toEqual(expect.arrayContaining([...LESSON_MAP]))
    expect(w.s.mode).toBe('practice')
  })

  it('every independent phase closes within one round of its pool and its spiral entries (ladder §2.3, §2.4)', () => {
    cleanRun()
    const over = [...independent].filter(([k, n]) => n > roundBound(k.split('/')[0] as LessonId, k.split('/')[1]!)).map(([k, n]) => `${k}: ${n} entries, bound ${roundBound(k.split('/')[0] as LessonId, k.split('/')[1]!)}`)
    expect(independent.size).toBeGreaterThan(14)
    expect(over).toEqual([])
  })

  // every lesson the map offers "I've done this before" on (map/part.ts nudgeHtml: not L0, not L14)
  for (const lesson of LESSON_MAP.filter((l) => l !== 'L0' && l !== 'L14')) {
    const open = OPEN_GATES.find((f) => f.lesson === lesson && f.how === 'test-out')
    it(`${lesson}: the test-out from its first screen, every answer right, closes in its independent phase${open ? ` (open: ${open.id})` : ''}`, () => {
      const before = LESSON_MAP.slice(0, LESSON_MAP.indexOf(lesson))
      let w = fresh(before)
      w = play(w, { until: (x) => viewOf(x) === 'lesson', known })
      expect(needsOf(lesson, w.s.solved)).toBe(null)
      expect(offered(w).map((m) => m.id)).toContain(`note:test:${lesson}`)
      w = offered(w).find((m) => m.id === `note:test:${lesson}`)!.press(w)
      const run = () => play(w, { until: (x) => x.gates.some((g) => g.lesson === lesson) && viewOf(x) === 'map', known, maxEntries: 40 })
      // an open finding must still happen; once fixed, its row leaves OPEN_GATES and this runs as every other lesson
      if (open) return void expect(run).toThrow(new RegExp(`gate of ${lesson}/main never closes`))
      w = run()
      expect(w.gates).toEqual([{ lesson, context: 'done-before' }])
      expect(w.s.solved).toContain(lesson)
    })
  }

  // the placement run, once per position in each "1 drawn from" list (the longest list has 4)
  const draws = Math.max(...PROBES.flatMap((p) => p.places.map((pl) => pl.from.length)))
  for (let draw = 0; draw < draws; draw++) {
    it(`the placement check, draw ${draw}: the ready check and P1 to P4 with every answer right pass and mark lessons 1 to 13`, () => {
      let w = fresh([], draw)
      w = offered(w).find((m) => m.id === 'place-check')!.press(w)
      w = play(w, { until: (x) => x.probes.length > 0 && !x.probe, known })
      expect(w.probes.map((p) => p.id)).toEqual(PROBES.map((p) => p.id))
      for (const p of w.probes) expect(p.results.every(Boolean), `${p.id} ${JSON.stringify(p.results)}`).toBe(true)
      expect(w.s.solved).toEqual(expect.arrayContaining(PROBES.flatMap((p) => [...p.marks])))
      expect(w.gates[0]).toEqual({ lesson: 'L0', context: 'placement' })
    })
  }
  it('the placement check with a miss in P1 sends the student to a lesson of its block, which can finish', () => {
    let w = fresh()
    w = offered(w).find((m) => m.id === 'place-check')!.press(w)
    let missed = false
    w = play(w, {
      until: (x) => !x.probe && x.probes.length > 0 && viewOf(x) === 'lesson',
      known,
      wrong: (x, kind) => {
        if (missed || !x.probe || x.probe.p !== 0 || kind !== 'step:G4.3') return null
        missed = true
        return RECOVERY[kind] && !('none' in RECOVERY[kind]!) ? (RECOVERY[kind] as (w: World) => readonly string[] | null)(x) : null
      },
    })
    expect(missed).toBe(true)
    expect(w.probes[0]!.results).toContain(false)
    const lesson = w.s.lesson!
    expect(PROBES[0]!.marks).toContain(lesson)
    w = play(w, { until: (x) => x.s.solved.includes(lesson) && viewOf(x) !== 'lesson', known })
    expect(w.gates.at(-1)!.lesson).toBe(lesson)
  })
})

describe('wrong, then recover (§5 item 4)', () => {
  it('L0 to L14 with one wrong or refused move the first time each step kind opens in each lesson: every state after it is live, and every gate closes', () => {
    const { w } = wrongRun()
    expect(w.gates).toEqual(LESSON_MAP.map((lesson) => ({ lesson, context: 'gate' })))
    expect(w.s.mode).toBe('practice')
  })
  it('every step kind has a recovery case: each sub-step, and each screen and item the playthrough opens', () => {
    const { kinds } = cleanRun()
    const missing = [...new Set([...SUB_STEPS.map((x) => `step:${x}`), ...kinds.keys()])].filter((k) => !RECOVERY[k])
    expect(missing, 'add a row to RECOVERY in tests/mo-play.ts for each').toEqual([])
  })
  it('every recovery case ran, in every lesson where its kind is asked (or names why it has none)', () => {
    const { kinds } = cleanRun()
    const { fired } = wrongRun()
    for (const [k, lessons] of kinds) {
      const r = RECOVERY[k]!
      if ('none' in r) {
        expect(r.none.length, k).toBeGreaterThan(10)
        continue
      }
      expect([...(fired.get(k) ?? [])].sort(), k).toEqual([...lessons].sort())
    }
  })
  it('each open finding still happens (fixed ones leave OPEN)', () => {
    cleanRun()
    wrongRun()
    expect([...seenOpen].sort()).toEqual(OPEN.map((f) => f.id).sort())
  })
})

describe('a second press during an arrival (§5 item 5, M-0006)', () => {
  it('no advance leaves the control it was pressed on live with something more to do: a second press of it changes nothing', () => {
    cleanRun()
    expect(advances).toBeGreaterThan(400)
    expect(doubles).toEqual([])
  })
  it('the map and every done screen offer one main advance, so a press there has one target', () => {
    cleanRun()
    // the map once at the start, then each lesson's done screen leads straight on to the next lesson
    expect(mainSeen).toBe(LESSON_MAP.length + 1)
    expect(mains).toEqual([])
  })
})

describe('the tables the playthrough reads', () => {
  it('every map lesson has a ladder and a gate the playthrough reached', () => {
    const { w } = cleanRun()
    for (const l of LESSON_MAP) expect(LESSONS[l], l).toBeDefined()
    expect(new Set(w.gates.map((g) => g.lesson))).toEqual(new Set(LESSON_MAP))
  })
})

// =============================================================================================
// M-EXTRAS: the two extra lessons after the core (ladder MO-X1, MO-X2), played from the map with every lesson before
// them finished: every answer right, then one wrong answer the first time each kind opens, then each test-out. Each
// must reach its gate with no dead end and leave the module's "finished" alone.
describe('M-EXTRAS: X1 and X2 from the lesson map', () => {
  const core = [...LESSON_MAP]
  // the run ends on the done screen: with every lesson finished the map's one target is the Practice link, which this
  // student does not press (mo-play.ts offers the map's rows only)
  const toGate = (lesson: LessonId) => (x: World) => x.gates.some((g) => g.lesson === lesson) && viewOf(x) === 'done'
  for (const lesson of ['X1', 'X2'] as const) {
    it(`${lesson}: every answer right, from its map row, closes its gate`, () => {
      let w = fresh(core)
      expect(offered(w).map((m) => m.id)).toContain(`row:${lesson}`)
      w = offered(w).find((m) => m.id === `row:${lesson}`)!.press(w)
      const kinds = new Set<string>()
      w = play(w, { until: toGate(lesson), known, maxEntries: 12, seen: (x) => void (kindAt(x) && kinds.add(kindAt(x)!)) })
      expect(w.gates).toEqual([{ lesson, context: 'gate' }])
      expect(w.s.solved).toContain(lesson)
      expect(kinds).toContain(lesson === 'X1' ? 'screen:X1-cn' : 'screen:X2-ozone')
      if (lesson === 'X1') expect(kinds).toContain('screen:X1-pick')
    })
    it(`${lesson}: one wrong answer the first time each kind opens; every state after it is live and the gate closes`, () => {
      let w = fresh(core)
      w = offered(w).find((m) => m.id === `row:${lesson}`)!.press(w)
      const fired = new Map<string, Set<string>>()
      w = play(w, { until: toGate(lesson), known, wrong: wrongOnce(fired), maxEntries: 20 })
      expect(w.gates).toEqual([{ lesson, context: 'gate' }])
      const want = lesson === 'X1' ? ['screen:X1-cn', 'screen:X1-pick'] : ['screen:X2-ozone']
      for (const k of want) expect([...(fired.get(k) ?? [])], k).toEqual([lesson])
    })
    it(`${lesson}: the test-out ("I've done this before") closes in its independent phase`, () => {
      let w = fresh(core)
      w = offered(w).find((m) => m.id === `row:${lesson}`)!.press(w)
      expect(offered(w).map((m) => m.id)).toContain(`note:test:${lesson}`)
      w = offered(w).find((m) => m.id === `note:test:${lesson}`)!.press(w)
      // a test-out's gate goes straight back to the map (H9's chips), where the one target is the Practice link
      const atMap = (d: string, x: World) => known(d, x) || (x.gates.some((g) => g.lesson === lesson) && viewOf(x) === 'map')
      w = play(w, { until: (x) => x.gates.some((g) => g.lesson === lesson) && viewOf(x) !== 'lesson', known: atMap, maxEntries: 12 })
      // X2 has only its independent phase, so its test-out is the lesson itself (map/model.ts gateEvent, as L14)
      expect(w.gates).toEqual([{ lesson, context: lesson === 'X2' ? 'gate' : 'done-before' }])
    })
  }
  it('with the extras done and the core not, Up next is still the core (the extras never gate the module)', () => {
    const w = fresh(['L0', 'X1', 'X2'])
    expect(offered(w).find((m) => m.places.includes('next'))!.id).toBe('start:L1')
  })
})
