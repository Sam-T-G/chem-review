// The placement probes P1 to P4 (M-MAP, W5; plan A-ladder/ladder.md §2.5 and §5): each probe as data (the species,
// items and series it runs, the step each one tests, the lesson a miss sends the student to, and the lessons whose
// gate each test is evidence for), the draw of its "1 drawn from" places, and the verdict: a probe stops at its
// first fail, and a lesson is marked known only when every test of its gate came before the fail (§5 items 3, 4, 6).
// Pure: no state and no DOM.
import type { State } from '../actions'
import type { WordId } from '../words'
import { LESSONS, type LessonId, type SubStep } from '../flow'

/** One test: an entry (a moKey, `item:<id>` or `series:<keys>`) and the step or item it tests. `owner` is where a miss
 *  sends the student; `gates` the lessons this test counts toward; `place` the run it belongs to (one entry opened). */
export type ProbeTest = { entry: string; step: string; owner: LessonId; gates: readonly LessonId[]; place: number }

/** A place in a probe: one entry, or one drawn from `from`, with the steps it runs. */
type Place = { from: readonly string[]; steps: readonly { step: string; owner: LessonId; gates: readonly LessonId[] }[] }
export type Probe = { id: 'P1' | 'P2' | 'P3' | 'P4'; marks: readonly LessonId[]; places: readonly Place[] }

const one = (entry: string | readonly string[], steps: Place['steps']): Place => ({ from: typeof entry === 'string' ? [entry] : entry, steps })
const item = (entry: string, owner: LessonId, n = 1): Place[] => Array.from({ length: n }, () => one(entry, [{ step: 'item', owner, gates: [owner] }]))

/** P1's species run (ladder §5 table row P1): G1 misses go to the ready check, G3 to L3, G4 to L4, G5 to L5. */
const P1_STEPS: Place['steps'] = [
  { step: 'G1', owner: 'L0', gates: [] },
  { step: 'G3', owner: 'L3', gates: ['L3'] },
  { step: 'G4', owner: 'L4', gates: ['L4'] },
  { step: 'G5', owner: 'L5', gates: ['L5'] },
]
/** P2: valence-only G1 and the period 2 fill. A Li or Be species counts for L7 on G1 and G3; a B to N species for L8 on
 *  G3 (pairing early can be made there); G4 and G5 are review (their misses go to L4 and L5, the lessons that teach
 *  them, which P2's row leaves unnamed: M-MAP's reading, flagged for the lead). */
const P2_LIBE: Place['steps'] = [
  { step: 'G1', owner: 'L7', gates: ['L7'] },
  { step: 'G3', owner: 'L7', gates: ['L7'] },
  { step: 'G4', owner: 'L4', gates: [] },
  { step: 'G5', owner: 'L5', gates: [] },
]
const P2_BN: Place['steps'] = [
  { step: 'G1', owner: 'L7', gates: [] },
  { step: 'G3', owner: 'L8', gates: ['L8'] },
  { step: 'G4', owner: 'L4', gates: [] },
  { step: 'G5', owner: 'L5', gates: [] },
]
/** P3: G2 for L9 on every species; O2's G5 for L10; G6 for L11 on N2 and O2 (one on each period 2 order, σ2p
 *  filled). G3 misses go to the lesson that fills that diagram (L3 for period 1, L8 for period 2). */
const p3 = (fillOwner: LessonId, g5: LessonId | null, g6: boolean): Place['steps'] => [
  { step: 'G2', owner: 'L9', gates: ['L9'] },
  { step: 'G3', owner: fillOwner, gates: [] },
  { step: 'G4', owner: 'L4', gates: [] },
  { step: 'G5', owner: g5 ?? 'L5', gates: g5 ? [g5] : [] },
  { step: 'G6', owner: 'L11', gates: g6 ? ['L11'] : [] },
]
const G3C: Place['steps'] = [{ step: 'G3c', owner: 'L12', gates: ['L12'] }]
const G7: Place['steps'] = [{ step: 'G7', owner: 'L13', gates: ['L13'] }]

export const PROBES: readonly Probe[] = [
  {
    id: 'P1',
    marks: ['L1', 'L2', 'L3', 'L4', 'L5'],
    places: [
      // 4 phase pictures, 2 bonding and 2 antibonding (F1-I)
      ...item('item:F1-I', 'L1', 4),
      // 2 rounds of L2's three item kinds
      ...['item:label', 'item:tap-bonding', 'item:mo-count', 'item:label', 'item:tap-bonding', 'item:mo-count'].flatMap((e) => item(e, 'L2')),
      one('he2', P1_STEPS),
      one(['he2-p1', 'h2-m1', 'h2-p1'], P1_STEPS),
    ],
  },
  {
    id: 'P2',
    marks: ['L6', 'L7', 'L8'],
    places: [
      // S20's three p pairs (end to end, no MO, side by side) and the two count items
      ...item('item:p-pair', 'L6', 3),
      ...item('item:p-count-atom', 'L6'),
      ...item('item:mo-count-six', 'L6'),
      one(['li2', 'li2-p1'], P2_LIBE),
      one(['be2', 'be2-p1'], P2_LIBE),
      ...item('item:hold-be2', 'L7'),
      one(['b2', 'c2-p2'], P2_BN),
      one(['c2', 'n2', 'c2-m1'], P2_BN),
    ],
  },
  {
    id: 'P3',
    marks: ['L9', 'L10', 'L11'],
    places: [
      one(['h2-m1', 'he2-p1'], p3('L3', null, false)),
      one(['b2', 'c2'], p3('L8', null, false)),
      one('n2', p3('L8', null, true)),
      one('o2', p3('L8', 'L10', true)),
      ...['item:agree-N2', 'item:agree-F2', 'item:agree-O2'].flatMap((e) => item(e, 'L10')),
    ],
  },
  {
    id: 'P4',
    marks: ['L12', 'L13'],
    places: [one('o2-p1', G3C), one('n2-p1', G3C), one(['n2-m1', 'o2-m1', 'f2-m1', 'c2-m2'], G3C), one('series:li2,be2-p1,be2', G7), one(['series:h2,h2-p1,h2-m1', 'series:n2,n2-p1,n2-m1'], G7)],
  },
]

/** The probe's tests in run order, each drawn place resolved by `pick` (random in the app, fixed in tests). */
export function probeTests(p: Probe, pick: (from: readonly string[]) => string): ProbeTest[] {
  return p.places.flatMap((pl, place) => {
    const entry = pl.from.length === 1 ? pl.from[0]! : pick(pl.from)
    return pl.steps.map((st) => ({ entry, place, ...st }))
  })
}

/** The verdict on `results` (one per test, in order, ending at the first false when the probe stopped there). A lesson is
 *  known when every test of its gate ran clean; the student goes to the owner of the first missed test. */
export function verdict(p: Probe, tests: readonly ProbeTest[], results: readonly boolean[], solved: readonly string[] = []): { known: LessonId[]; sendTo: LessonId | null; passed: boolean } {
  const miss = results.indexOf(false)
  const known = p.marks.filter((l) => tests.every((t, i) => !t.gates.includes(l) || results[i] === true))
  // lead ruling 2026-11-28 (learning B1, code B3): a miss sends the student to the first lesson of the probe's block
  // that is neither known by this verdict nor finished before, never into a finished lesson
  const sendTo = miss < 0 ? null : (p.marks.find((l) => !known.includes(l) && !solved.includes(l)) ?? null)
  return { known, sendTo, passed: miss < 0 && results.length === tests.length }
}

/** The student left the probe mid-test (ladder §5 item 4): not a miss. The lessons whose whole gate ran stay known,
 *  and nothing opens (lead ruling 2026-11-28). */
export function abandon(p: Probe, tests: readonly ProbeTest[], results: readonly boolean[]): { known: LessonId[]; sendTo: null; passed: false } {
  const ran = results.slice(0, results.indexOf(false) < 0 ? results.length : results.indexOf(false))
  return { known: p.marks.filter((l) => tests.some((t) => t.gates.includes(l)) && tests.every((t, i) => !t.gates.includes(l) || ran[i] === true)), sendTo: null, passed: false }
}

/** The sub-steps that show a probe step on a lesson's rail. */
const SHOWS: Readonly<Record<string, readonly SubStep[]>> = { G1: ['G1a', 'G1b'], G2: ['G2'], G3: ['G3'], G3c: ['G3c.move', 'G3c.dir'], G4: ['G4.1', 'G4.2', 'G4.3'], G5: ['G5.1'], G6: ['G6'], G7: ['G7.1'] }
const shows = (l: LessonId, step: string) => (SHOWS[step] ?? []).some((st) => LESSONS[l].steps[st] !== 'H')

/** The lesson a test's entry opens in (code review B1): an item in the lesson that owns it; a species or series in the
 *  first lesson of the probe's block whose steps show every step its place tests (P4's G3c in L12, its series in L13). */
export function probeLesson(p: Probe, t: ProbeTest): LessonId {
  if (t.entry.startsWith('item:')) return t.owner
  const place = p.places[t.place]!
  return p.marks.find((l) => place.steps.every((st) => shows(l, st.step))) ?? p.marks.find((l) => shows(l, t.step)) ?? p.marks[p.marks.length - 1]!
}

/** An entry is over when the entry changes, or, on the same lesson, when the ladder moves on: both owners write a new
 *  ladder object at each entry's end and none inside one, so a repeated item (P1's four F1-I) still ends (review B2). */
export function entryEnded(before: State, s: State): boolean {
  if (!before.entry) return false
  if (s.entry !== before.entry) return true
  return s.lesson === before.lesson && s.ladder !== before.ladder
}


/** The name a probe miss gives its step in the stop line (MF5): the lesson rail's name for a guided step, a plain name
 *  for each item and for G3c and G7. */
const ITEM_NAME: Readonly<Record<string, WordId>> = {
  'item:F1-I': 'w.map.probe.step.picture',
  'item:label': 'w.map.probe.step.l2',
  'item:tap-bonding': 'w.map.probe.step.l2',
  'item:mo-count': 'w.map.probe.step.l2',
  'item:p-pair': 'w.map.probe.step.pair',
  'item:p-count-atom': 'w.map.probe.step.count',
  'item:mo-count-six': 'w.map.probe.step.count',
  'item:hold-be2': 'w.map.probe.step.hold',
  'item:agree-N2': 'w.map.probe.step.agree',
  'item:agree-F2': 'w.map.probe.step.agree',
  'item:agree-O2': 'w.map.probe.step.agree',
}
const STEP_NAME: Readonly<Record<string, WordId>> = { G1: 'w.g1.rail', G2: 'w.g2.rail', G3: 'w.g3.rail', G3c: 'w.map.probe.step.g3c', G4: 'w.g4.check.bo-phone', G5: 'w.g5.check.unpaired-phone', G6: 'w.results.row.config', G7: 'w.map.probe.step.g7' }
export function probeStepName(t: ProbeTest): WordId {
  return t.step === 'item' ? (ITEM_NAME[t.entry] ?? 'w.map.probe.step.picture') : (STEP_NAME[t.step] ?? 'w.g1.rail')
}

const CORE: readonly LessonId[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13', 'L14']
/** Where a run goes after a probe's verdict (lead ruling 2026-11-29, MF7): a miss with a lesson to send to opens it; a
 *  pass, or a review-step miss whose whole block is already finished, goes on to the next probe; after the last probe
 *  the student starts at the first lesson not finished, or the map when every lesson is. */
export function afterProbe(p: number, v: { known: readonly LessonId[]; sendTo: LessonId | null; passed: boolean }, solved: readonly string[]): { go: 'probe' | 'lesson' | 'map'; to: LessonId | null } {
  if (v.sendTo) return { go: 'lesson', to: v.sendTo }
  if (p < PROBES.length - 1) return { go: 'probe', to: null }
  if (v.passed) return { go: 'map', to: null }
  const to = CORE.find((l) => !solved.includes(l) && !v.known.includes(l)) ?? null
  return to ? { go: 'lesson', to } : { go: 'map', to: null }
}
