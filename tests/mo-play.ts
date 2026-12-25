// The MO playthrough's student (P-PLAY, CHECK-AUDIT-2026-11-30 §5 items 1, 4 and 5): the store and the engine with the
// parts' glue at rest, and no browser. No `.test.` in the name, so Vitest never runs it alone; tests/mo-play.test.ts
// and tests/mo-play-dead-ends.test.ts read it.
//
// A World is the store's state plus what the parts keep in memory between presses: the map part's visit, probe run,
// done screen and lesson note (map/part.ts), and the phone's H7 Next (ui/panel.ts). What the student can press is read
// from the panels as they are drawn at rest (ui/panel.ts `panelHtml`, foundations/panel.ts `panelHtml` with every reveal
// landed), plus the board's moves (actions.ts) and the map's buttons. Each press goes through the same actions the parts
// call, then the glue the parts run on a store change, mirrored here at rest:
//  - foundations/part.ts: an entry's due screen opens (`screenDue`);
//  - ui/panel.ts `judgeBoard`: a full G3 board is checked, each G3c move is judged;
//  - map/part.ts `onState`: the visit, the gate (done screen or back to the map), a test-out miss back to the worked
//    phase, and the placement run (`probeStep`, `openTest`, `moveTo`).
// A glue change in those parts needs the same change here; the named dead ends in mo-play-dead-ends.test.ts show where.
//
// The answer key is the engine (src/chem/mo.ts) and the module's own judges (actions.ts `judge`, `judgeFound`), as the
// browser demo pass uses them (scripts/check-mo-demo.mjs).
//
// Practice (M-PRACTICE) joins later as another `View`: give it its moves in `offered`, its cue in `cueAt` and its
// intended move in `intent`; `play` and the checks take it from there.
import { fill, levelsOf, moKey, nextMove, orderFor, rank, atomGroundFill, levelOfOrbital, type AtomBox, type AtomFill, type LevelId, type MoSpecies, type OrbitalKey } from '../src/chem/mo'
import * as A from '../src/modules/mo/actions'
import type { Answer, Ask, State } from '../src/modules/mo/actions'
import { cueName } from '../src/modules/mo/cue'
import { LESSONS, type LessonId, type Phase, type SubStep } from '../src/modules/mo/flow'
import * as FP from '../src/modules/mo/foundations/panel'
import type { Env } from '../src/modules/mo/foundations/env'
import { gateEvent, glowTarget, mapRows, MAP_IDS, needsOf, nudgeAct, placementLink, tabOpen, testOutMissed, upNext } from '../src/modules/mo/map/model'
import { abandon, afterProbe, entryEnded, probeLesson, PROBES, probeTests, verdict, type ProbeTest } from '../src/modules/mo/map/probes'
import * as G from '../src/modules/mo/ui/panel'
import * as Words from '../src/modules/mo/words'
// M-FREE (W5): free build's pure half (the picker, the charge stepper, the cue)
import { elementOpen, elementOpensAfter, firstCharge, FREE_ELEMENTS, freeCue, freeOpen, FREE_OPENS, stepCharge } from '../src/modules/mo/free/model'

// ---------------------------------------------------------------------------------------------
// the world

export type Visit = { lesson: LessonId; firstPhase: Phase | null; probe?: boolean; leftIndependent?: boolean; testOut?: boolean }
export type ProbeRun = { p: number; tests: ProbeTest[]; i: number; results: boolean[]; known: LessonId[]; pins: Record<number, string>; moving: boolean }
export type Gate = { lesson: LessonId; context: string }
export type World = {
  s: State
  visit: Visit | null
  probe: ProbeRun | null
  /** The lesson whose gate closed and left its done screen (map/part.ts `done`). */
  done: LessonId | null
  /** The map's note on a lesson's first screen: "I've done this before" or the nudge (map/part.ts `note`). */
  note: { lesson: LessonId; entry: string | null } | null
  /** Entries whose phone Next after H7 was pressed (ui/panel.ts `h7NextDone`). */
  h7: readonly string[]
  /** The placement draw: each "1 drawn from" place takes its list's item at this index (the app draws at random). */
  draw: number
  /** Every gate event, in order. */
  gates: readonly Gate[]
  /** Every placement verdict, in order. */
  probes: readonly { id: string; results: boolean[]; known: LessonId[] }[]
  /** The last moves, for a failure's message. */
  trail: readonly string[]
  /** M-FREE (W5): the lesson free build's line under the picker names after a locked press (free/part.ts `note`). */
  freeNote?: LessonId | null
}

export function fresh(solved: readonly string[] = [], draw = 0): World {
  return { s: A.initialState('lessons', solved), visit: null, probe: null, done: null, note: null, h7: [], draw, gates: [], probes: [], trail: [] }
}

export type View = 'map' | 'done' | 'lesson' | 'build' | 'other'
export function viewOf(w: World): View {
  const s = w.s
  // M-FREE (W5): the Free build tab
  if (s.mode === 'build') return 'build'
  if (s.mode !== 'lessons') return 'other'
  if (!s.lesson) return 'map'
  if (G.mapOwns(s)) return 'done'
  return 'lesson'
}

/** Where the student is, for messages. */
export function where(w: World): string {
  const s = w.s
  const ph = s.lesson ? (s.ladder[s.set ?? 'main']?.phase ?? '-') : '-'
  return `${viewOf(w)} ${s.lesson ?? '-'}/${s.set ?? '-'} ${ph} entry=${s.entry} member=${s.member} screen=${s.screen} step=${s.step} move=${s.move} bank=${s.board.bank}`
}

// ---------------------------------------------------------------------------------------------
// the store and the glue

type Later = (w: World) => World
const setS = (w: World, s: State): World => (s === w.s ? w : { ...w, s })

/** One store update and everything the parts do after it, to rest. */
export function update(w0: World, f: (s: State) => State): World {
  let w = w0
  const q: Later[] = [(x) => setS(x, f(x.s))]
  for (let n = 0; q.length; n++) {
    if (n > 400) throw new Error(`the glue does not come to rest at ${where(w)}`)
    const before = w.s
    w = q.shift()!(w)
    if (w.s === before) continue
    const { w: w2, now, later } = notify(before, w)
    w = w2
    q.unshift(...now)
    q.push(...later)
  }
  return w
}

/** The parts' store listeners, in ui/parts.ts order (found, diagram, guided, map). `now` runs before anything else
 *  queued (a part's synchronous set inside its listener); `later` after (a microtask or the map's `later`). */
function notify(before: State, w0: World): { w: World; now: Later[]; later: Later[] } {
  let w = w0
  const s = w.s
  const now: Later[] = []
  const later: Later[] = []
  // ---- foundations/part.ts: the entry's due screen opens
  if (s.mode !== 'waves' && s.screen === 'waves') now.push((x) => setS(x, { ...x.s, screen: null }))
  else {
    const due = screenDue(s)
    if (due && !s.screen) now.push((x) => setS(x, A.openScreen(x.s, due)))
  }
  // ---- ui/panel.ts judgeBoard: a full G3 board is checked; each G3c move is judged
  if (s.entry === before.entry && s.board.placed !== before.board.placed && A.speciesOf(s) && s.step) {
    const sp = A.speciesOf(s)!
    if (s.step === 'G3' && A.stepMode(s, 'G3') !== 'filled' && !A.settled(s.answers.G3) && A.placedCount(s.board.placed) === fill(sp).electrons && s.board.bank === 0 && !sameFill(s.board.placed, s.lastWrong.G3)) {
      later.push((x) => setS(x, A.answer(x.s, { step: 'G3' }, { kind: 'fill', fill: x.s.board.placed })))
    }
    if (s.step === 'G3c.move' && !A.settled(s.answers['G3c.move'])) {
      const d = A.placedCount(s.board.placed) - A.placedCount(before.board.placed)
      const level = A.changedLevel(before.board.placed, s.board.placed)
      if ((d === 1 || d === -1) && level) later.push((x) => setS(x, A.answer(x.s, { step: 'G3c.move' }, { kind: 'change', delta: d as 1 | -1, level })))
    }
  }
  // ---- map/part.ts onState
  const m = mapGlue(before, w)
  w = m.w
  later.push(...m.later)
  if (w.probe?.moving) w = { ...w, probe: { ...w.probe, moving: false } }
  return { w, now, later }
}

const sameFill = (f: State['board']['placed'], a: Answer | undefined) => a?.kind === 'fill' && JSON.stringify(f) === JSON.stringify(a.fill)

/** foundations/part.ts `screenDue`. */
function screenDue(s: State): string | null {
  if (s.mode === 'waves') return 'waves'
  if (!s.lesson || !s.entry) return null
  return A.screensOf(s).find((sc) => A.partsOf(s, sc).some((p) => !A.partDone(s, p))) ?? null
}

const phaseOf = (s: State): Phase | null => (s.lesson ? (s.ladder[s.set ?? 'main']?.phase ?? null) : null)

/** map/part.ts onState, probeStep and showNote, at rest. */
function mapGlue(before: State, w0: World): { w: World; later: Later[] } {
  let w = w0
  const s = w.s
  const later: Later[] = []
  let visit = w.visit
  if (visit && s.lesson === visit.lesson && !visit.firstPhase && phaseOf(s)) visit = { ...visit, firstPhase: phaseOf(s) }
  if (s.lesson && s.lesson !== visit?.lesson) visit = { lesson: s.lesson, firstPhase: phaseOf(s), probe: !!w.probe }
  w = { ...w, visit }
  // the placement run
  if (w.probe && !w.probe.moving) {
    const r = probeStep(before, w)
    w = r.w
    later.push(...r.later)
  }
  visit = w.visit
  // a test-out miss drops the lesson into its worked phase, from its first screen
  if (visit?.testOut && !visit.leftIndependent && s.lesson === visit.lesson && testOutMissed(before, s)) {
    visit = { ...visit, leftIndependent: true }
    const id = visit.lesson
    later.push((x) => setS(x, A.openLesson(x.s, id)))
  }
  if (visit && s.lesson === visit.lesson && visit.firstPhase === 'independent') {
    const ph = phaseOf(s)
    if (ph && ph !== 'independent') visit = { ...visit, leftIndependent: true }
  }
  w = { ...w, visit }
  const ev = visit ? gateEvent(before, s, visit) : null
  if (ev) {
    w = { ...w, gates: [...w.gates, { lesson: ev.lesson, context: ev.context }] }
    if (ev.context === 'done-before' || ev.context === 'placement') {
      const pr = w.probe
      if (pr && ev.lesson === 'L0' && pr.p === 0 && pr.i === 0) later.push((x) => moveTo(x, pr.tests[0]!))
      else if (!pr) later.push((x) => setS(x, A.toMap(x.s)))
    } else w = { ...w, done: ev.lesson }
  }
  // showNote: the note goes once its entry changes or an answer is in
  const n = w.note
  if (n && s.lesson === n.lesson) {
    if (n.entry === null) w = { ...w, note: { ...n, entry: s.entry } }
    else if (s.entry !== n.entry || Object.keys(s.answers).length > 0) w = { ...w, note: null }
  }
  return { w, later }
}

/** map/part.ts probeStep. */
function probeStep(before: State, w0: World): { w: World; later: Later[] } {
  let w = w0
  const s = w.s
  const pr = { ...w.probe!, results: [...w.probe!.results], known: [...w.probe!.known] }
  const t = pr.tests[pr.i]
  const left = before.lesson && (!s.lesson || s.mode !== 'lessons' || s.lesson !== before.lesson)
  if (left) {
    const v = abandon(PROBES[pr.p]!, pr.tests, pr.results)
    return { w: { ...w, probe: null, probes: [...w.probes, { id: PROBES[pr.p]!.id, results: pr.results, known: v.known }] }, later: [(x) => setS(x, A.markSolved(x.s, v.known))] }
  }
  if (!t || before.entry !== t.entry || !entryEnded(before, s)) return { w, later: [] }
  const own = pr.tests.filter((x, k) => k >= pr.i && x.place === t.place)
  for (const x of own) {
    const recs = Object.entries(before.answers).filter(([k]) => (x.step === 'item' ? k.startsWith('item:') || k.startsWith('screen:') : k.startsWith(x.step)))
    const clean = recs.length > 0 && recs.every(([k, r]) => r.right && r.tries <= 1 && !r.given && !before.hints[k])
    pr.results.push(clean)
    pr.i++
    if (!clean) break
  }
  const probe = PROBES[pr.p]!
  if (!pr.results.includes(false) && pr.i < pr.tests.length) {
    const nt = pr.tests[pr.i]!
    return { w: { ...w, probe: pr }, later: [(x) => moveTo(x, nt)] }
  }
  const v = verdict(probe, pr.tests, pr.results, s.solved)
  pr.known.push(...v.known)
  w = { ...w, probes: [...w.probes, { id: probe.id, results: pr.results, known: v.known }] }
  const later: Later[] = v.known.length ? [(x) => setS(x, A.markSolved(x.s, v.known))] : []
  const next = afterProbe(pr.p, v, [...s.solved, ...v.known])
  if (next.go !== 'probe') {
    const to = next.to
    later.push((x) => (to ? { ...setS(x, A.openLesson(x.s, to)), visit: { lesson: to, firstPhase: null } } : setS(x, A.toMap(x.s))))
    return { w: { ...w, probe: null, visit: null }, later }
  }
  const tn = probeTests(PROBES[pr.p + 1]!, drawOf(w))
  const np: ProbeRun = { p: pr.p + 1, tests: tn, i: 0, results: [], known: pr.known, moving: false, pins: pinsOf(tn) }
  later.push((x) => moveTo(x, tn[0]!))
  return { w: { ...w, probe: np }, later }
}

const drawOf = (w: World) => (from: readonly string[]) => from[w.draw % from.length]!
/** map/part.ts pinsOf, in a fixed order (the app shuffles F1-I's four). */
function pinsOf(tests: readonly ProbeTest[]): Record<number, string> {
  const out: Record<number, string> = {}
  const f1 = ['same+', 'anti-l', 'same-', 'anti-r']
  const pair = ['end-same', 'none', 'side-flip']
  for (const t of tests) {
    if (t.entry === 'item:F1-I' && !(t.place in out)) out[t.place] = f1.shift()!
    if (t.entry === 'item:p-pair' && !(t.place in out)) out[t.place] = pair.shift()!
  }
  return out
}
/** map/part.ts moveTo and openTest: the next test's entry, opened in its independent phase in its lesson. */
function moveTo(w: World, t: ProbeTest): World {
  if (!w.probe) return w
  // the map's own move is not the student leaving the test (map/part.ts probe.moving); notify clears the flag
  return { ...setS(w, openTest(w, w.s, t)), probe: { ...w.probe, moving: true } }
}
function openTest(w: World, s: State, t: ProbeTest): State {
  const pr = PROBES[w.probe!.p]!
  const lesson = probeLesson(pr, t)
  const at = A.goTo(s, lesson, null)
  const set = at.set ?? 'main'
  const ind: State = { ...at, ladder: { ...at.ladder, [set]: { ...at.ladder[set]!, phase: 'independent' } } }
  if (t.entry.startsWith('item:') && A.FOUND_LESSONS.includes(lesson)) {
    let out = A.openFoundEntry(ind, t.entry)
    const pin = w.probe!.pins[t.place]
    if (pin) out = { ...out, draft: { ...out.draft, setup: { kind: 'choice', value: pin } } }
    return out.screen ? A.openScreen(out, out.screen) : out
  }
  let out = A.openEntryAt(ind, t.entry, 'independent')
  const hooks = A.PREDICTS.filter((h) => h.lesson === lesson && h.entry === t.entry)
  if (hooks.length) out = { ...out, masked: [], predictions: { ...out.predictions, ...Object.fromEntries(hooks.map((h) => [h.id, { pick: null, committed: true }])) } }
  return out
}

// ---------------------------------------------------------------------------------------------
// the map's presses (map/part.ts begin, startPlacement)

export function begin(w0: World, id: LessonId, how: 'start' | 'again' | 'test' | 'probe'): World {
  let w: World = how === 'probe' ? w0 : { ...w0, probe: null }
  w = { ...w, note: null, done: null, visit: { lesson: id, firstPhase: null, probe: how === 'probe', testOut: how === 'test' } }
  if (how === 'start' && !w.s.solved.includes(id)) w = { ...w, note: { lesson: id, entry: null } }
  return update(w, (s) => (how === 'again' || how === 'test' ? A.testOut(s, id) : A.openLesson(s, id)))
}
export function startPlacement(w0: World): World {
  let w = begin(w0, 'L0', 'probe')
  const t0 = probeTests(PROBES[0]!, drawOf(w))
  w = { ...w, probe: { p: 0, tests: t0, i: 0, results: [], known: [], moving: false, pins: pinsOf(t0) } }
  return w
}

// ---------------------------------------------------------------------------------------------
// what is drawn at rest

/** The foundations panel's reveal state once every film and timer is over (foundations/part.ts `ui`). */
export function envOf(w: World, phone = true): Env {
  const s = w.s
  const shown = new Set<string>()
  const cards = new Set<string>()
  for (const [k, r] of Object.entries(s.answers)) {
    // M-EXTRAS: the extras' read pause after a settled answer (foundations/extras.ts) has run at rest
    if (A.settled(r)) shown.add(k).add(`${k}#2`).add(`${k}#read`)
    if (!r.right && r.tries > 0) cards.add(`${k}#${r.tries}`)
  }
  if (s.answers.G3?.right) shown.add('screen:F2-4')
  return {
    ctx: { actions: A, words: Words } as unknown as Env['ctx'],
    get: () => s,
    set: () => {},
    answer: () => {},
    tier: () => 'still',
    phone: () => phone,
    scale: () => 1,
    ui: { shown, cards, busy: false, tried: new Set(), openedAt: 0, picked: null },
    repaint: () => {},
    wait: () => Promise.resolve(),
  }
}

/** F2-4's right fill after H3.forms, or F2-5's settled fill after H3.apart: the guided Next is handed back. */
const handBack = (s: State) => (A.f24Part(s) === 'fill' && !!s.answers.G3?.right) || (A.f25Fill(s) && A.settled(s.answers.G3))
const h7Key = (s: State) => `${s.lesson}|${s.entry}`

/** The lesson panel as drawn at rest, and who drew it. */
export function panelAt(w: World): { by: 'found' | 'guided' | 'none'; html: string } {
  const s = w.s
  if (!s.lesson || G.mapOwns(s)) return { by: 'none', html: '' }
  if (s.screen) return { by: 'found', html: FP.panelHtml(envOf(w), s) }
  if (G.standsDown(s, handBack(s))) {
    const env = envOf(w)
    const own = A.f24Fill(s) ? FP.f24FillHtml(env, s) : A.f25Fill(s) ? FP.f25FillHtml(env, s) : ''
    // F2-5 handed back: the guided foot goes under M-FOUND's panel (ui/panel.ts paint)
    const foot = handBack(s) && typeof G.f25FootHtml === 'function' ? G.f25FootHtml(s) : ''
    return { by: 'found', html: own + foot }
  }
  // the phone's Next after H7 is the panel's own memory: once pressed, G5.2 shows (drawn here without the H7 wait)
  if (w.h7.includes(h7Key(s)) && G.h7Done(s)) return { by: 'guided', html: G.panelHtml({ ...s, predictions: { ...s.predictions, 'PR-O2-LEWIS': { pick: null, committed: false } } }) }
  return { by: 'guided', html: G.panelHtml(s) }
}

/** A line that tells the student what happened: a coach card on either panel. */
export function messageAt(w: World): string | null {
  const { html } = panelAt(w)
  const m = /class="[^"]*\b(mo-coach|mo-fcard)\b/.exec(html)
  return m ? m[1]! : null
}

/** The one place to act (D-0026), as the parts name it: the guided cue (ui/panel.ts `cueOf`) off a foundations screen,
 *  the foundations cue on one (foundations/part.ts `spec`, without its stages' DOM: 'stage' for a stage's own gesture),
 *  the Up next row on the map and the main button on the done screen. */
export function cueAt(w: World): string | null {
  const v = viewOf(w)
  if (v === 'build') return freeCue(w.s)
  if (v === 'map' || v === 'done') return 'next'
  if (v !== 'lesson') return null
  const s = w.s
  if (s.screen) {
    const { html } = panelAt(w)
    if (/data-cue="next"/.test(html)) return 'next'
    const open = A.openPart(s)
    if (!open || open.kind !== 'ask') return open ? 'stage' : null
    if (/class="[^"]*mo-fchoice/.test(html)) return 'choices'
    if (FP.isCount(s, open)) return 'check'
    if (/data-cue="check"/.test(html)) return 'check'
    return 'stage'
  }
  if (w.h7.includes(h7Key(s)) && G.h7Done(s)) return cueName(G.cueViewOf(s))
  return G.cueOf(s)
}

// ---------------------------------------------------------------------------------------------
// the moves

export type MoveKind = 'advance' | 'answer' | 'input' | 'board' | 'hint' | 'nav' | 'local'
/** One press the screen offers: its id (what it is and its value), the places a cue can name for it, and the press. */
export type Move = {
  id: string
  kind: MoveKind
  places: readonly string[]
  press: (w: World) => World
  /** A refused press that nudges another control points the student there (ui/panel.ts check's `nudge`): the place. */
  nudges?: (s: State) => string | null
}

const mv = (id: string, kind: MoveKind, places: readonly string[], f: (s: State) => State): Move => ({ id, kind, places, press: (w) => update(w, f) })

/** Every press the screen offers now. Leaving for the map is left out: a dead end is a dead end even with a way out. */
export function offered(w: World): Move[] {
  const v = viewOf(w)
  const s = w.s
  if (v === 'map') {
    const rows = mapRows(s.solved, s.refresher.again, null)
    const target = glowTarget(rows)
    const out: Move[] = rows.map((r) => ({ id: `${r.id === target ? 'start' : 'row'}:${r.id}`, kind: 'nav', places: r.id === target ? ['next'] : [], press: (x) => begin(x, r.id, r.status === 'again' ? 'again' : 'start') }))
    if (placementLink(s.solved)) out.push({ id: 'place-check', kind: 'nav', places: [], press: (x) => startPlacement(x) })
    // M-FREE (W5): the map's quiet link to free build, once L3 is finished: the map's own gate (map/model.ts tabOpen, the
    // one map/part.ts linkHtml reads; code review m14), not free build's copy of it
    if (tabOpen('build', s.solved)) out.push({ id: 'link:build', kind: 'nav', places: [], press: (x) => update(x, (y) => A.setMode(A.toMap(y), 'build')) })
    return out
  }
  if (v === 'done') {
    const l = s.lesson!
    const nid = upNext(s.solved)
    if (l === 'L14') return [{ id: 'practice', kind: 'nav', places: ['next'], press: (x) => update(x, (y) => A.setMode(A.toMap(y), 'practice')) }]
    if (nid && nid !== l) return [{ id: `start:${nid}`, kind: 'nav', places: ['next'], press: (x) => begin(x, nid, 'start') }]
    return [{ id: 'map', kind: 'nav', places: ['next'], press: (x) => update(x, A.toMap) }]
  }
  if (v === 'build') return freeMoves(w)
  if (v !== 'lesson') return []
  const out: Move[] = [...noteMoves(w)]
  const { by, html } = panelAt(w)
  if (s.screen) out.push(...foundMoves(w, html))
  else {
    if (by === 'guided') out.push(...guidedMoves(w, html))
    else if (/data-act="next"/.test(html)) out.push(mv('next', 'advance', ['next'], A.next))
    out.push(...boardMoves(s))
  }
  return out
}

/** The map note's buttons on a lesson's first screen (map/part.ts nudgeHtml). */
function noteMoves(w: World): Move[] {
  const n = w.note
  const s = w.s
  if (!n || n.lesson !== s.lesson || (n.entry !== null && n.entry !== s.entry) || Object.keys(s.answers).length) return []
  const need = needsOf(n.lesson, s.solved)
  if (need) return [{ id: `note:${nudgeAct(need)}:${need}`, kind: 'nav', places: [], press: (x) => begin(x, need, nudgeAct(need) === 'test' ? 'test' : 'start') }]
  if (n.lesson === 'L0' || n.lesson === 'L14') return []
  return [{ id: `note:test:${n.lesson}`, kind: 'nav', places: [], press: (x) => begin(x, n.lesson, 'test') }]
}

// ---- the board (actions.ts M-DIAG section): a tap adds from the bank or takes a student electron off; Undo; Clear

function orbitalsOf(s: State): OrbitalKey[] {
  const sp = A.speciesOf(s)
  return sp ? levelsOf(orderFor(sp)).flatMap((l) => [...l.orbitals]) : []
}
function boardMoves(s: State): Move[] {
  if (s.step !== 'G3' && s.step !== 'G3c.move' && s.step !== 'G4.1' && s.step !== 'G5.1') return []
  const out: Move[] = []
  if (s.step === 'G3' || s.step === 'G3c.move') {
    for (const k of orbitalsOf(s)) {
      out.push(mv(`add:${k}`, 'board', ['bank', `slot:${k}`, 'slots'], (x) => A.addElectron(x, k)))
      out.push(mv(`remove:${k}`, 'board', [`slot:${k}`, 'slots'], (x) => A.removeElectron(x, k)))
    }
    out.push(mv('undo', 'board', ['undo'], A.undo), mv('clear', 'board', ['clear'], A.clearBoard))
  }
  const sp = A.speciesOf(s)
  if (s.step === 'G4.1' && sp) {
    for (const t of fill(sp).tally) for (const box of ['bonding', 'antibonding'] as const) out.push(mv(`sort:${t.level}:${box}`, 'board', [`level:${t.level}`, 'levels', `box:${box}`, 'boxes'], (x) => A.sortLevel(x, t.level, box)))
  }
  if (s.step === 'G5.1' && A.stepMode(s, 'G5.1') !== 'faded') {
    for (const k of orbitalsOf(s)) for (const spot of ['left', 'right'] as const) out.push(mv(`mark:${k}:${spot}`, 'board', [`slot:${k}`, 'slots'], (x) => A.toggleMark(x, { key: k, spot })))
  }
  return out
}

// ---- the guided panel (ui/panel.ts: the presses of its click handler, `bump`, `check` and `pick`)

const picksIn = (html: string, act: string): string[] => [...html.matchAll(new RegExp(`data-act="${act}" data-v="([^"]*)"`, 'g'))].map((m) => m[1]!)
/** G2's three pictures are M-DIAG's mini boards (diagram/mini.ts): a press on one picks its order. */
const miniPicks = (html: string): string[] => [...html.matchAll(/class="mo-mini-pick"[^>]*data-order="([^"]*)"/g)].map((m) => m[1]!)

function guidedMoves(w: World, html: string): Move[] {
  const s = w.s
  const out: Move[] = []
  if (/data-act="next"/.test(html)) out.push(mv('next', 'advance', ['next'], A.next))
  if (/data-act="h7next"/.test(html)) out.push({ id: 'h7next', kind: 'local', places: ['next'], press: (x) => ({ ...x, h7: [...x.h7, h7Key(x.s)] }) })
  for (const v of picksIn(html, 'predict')) out.push(mv(`predict:${v}`, 'answer', [`choice:${v}`, 'choices'], (x) => A.commitHook(x, v)))
  for (const v of picksIn(html, 'worked')) out.push(mv(`worked:${v}`, 'answer', [`choice:${v}`, 'choices'], (x) => A.predictWorked(x, v)))
  if (s.step && /data-act="hint"/.test(html)) out.push(mv('hint', 'hint', ['hint'], (x) => (x.step ? A.useHint(x, { step: x.step }) : x)))
  // PR-O2-LEWIS's warm-up count (its stepper and Check)
  if (s.entry === 'item:PR-O2-LEWIS' && /data-cue="stepper:lewis"/.test(html)) {
    for (const n of [0, 1, 2]) out.push(mv(`draft:lewis=${n}`, 'input', ['stepper:lewis'], (x) => A.setDraft(x, { item: 'PR-O2-LEWIS' }, { kind: 'number', value: n })))
    out.push(mv('check:lewis', 'answer', ['check'], (x) => A.answer(x, { item: 'PR-O2-LEWIS' }, x.draft['item:PR-O2-LEWIS'] ?? { kind: 'number', value: 0 })))
  }
  const step = s.step
  if (!step || !html.includes(`data-step="${step}"`)) return out
  // the step's picks (G2, G3c.dir, G4.4, G5.2, G7.2): one move per drawn choice
  for (const v of [...picksIn(html, 'pick'), ...(step === 'G2' ? miniPicks(html) : [])]) out.push(mv(`pick:${step}=${v}`, 'answer', [`choice:${v}`, 'choices', `card:${v}`, 'cards', 'ask'], (x) => A.answer(x, { step }, { kind: 'choice', value: v })))
  // a step with a draft: the student's input (each candidate value), then Check
  const drafts = draftsFor(s, step)
  if (drafts) {
    for (const d of drafts.values) out.push(mv(`draft:${step}=${JSON.stringify(d)}`, 'input', drafts.places, (x) => A.setDraft(x, { step }, d)))
    out.push({ ...mv(`check:${step}`, 'answer', ['check'], (x) => check(x)), nudges: checkNudge })
  }
  if (step === 'G5.1' && A.stepMode(s, 'G5.1') !== 'faded') out.push(mv('check:G5.1', 'answer', ['check'], (x) => check(x)))
  return out
}

/** The control a refused Check nudges (ui/panel.ts check: a stepper on "?", G7.1's start order), or null. */
function checkNudge(s: State): string | null {
  const st = s.step
  const d = st ? s.draft[st] : undefined
  if (st === 'G4.2' && (d?.kind !== 'tallies' || d.bonding === null || d.antibonding === null)) return d?.kind === 'tallies' && d.bonding !== null ? 'stepper:antibonding' : 'stepper:bonding'
  if (st === 'G4.3' && d?.kind !== 'number') return 'stepper:bond-order'
  if (st === 'G7.1' && d?.kind === 'ranking' && JSON.stringify(d.groups.flat()) === JSON.stringify(A.g71Start(A.seriesOf(s)!))) return 'cards'
  if (st === 'G5.1' && A.stepMode(s, 'G5.1') === 'faded') {
    const sp = A.speciesOf(s)!
    const rec = s.answers['G5.1']
    if (!A.levelsDone(s)) {
      const open = fill(sp).tally.filter((y) => y.n > 0 && !rec?.parts?.[y.level]?.right && (rec?.parts?.[y.level]?.tries ?? 0) < 3)
      if (d?.kind !== 'levels' || open.some((x) => d.kind === 'levels' && d.counts[x.level] === undefined)) return `stepper:${open[0]?.level ?? 'unpaired'}`
    } else if (d?.kind !== 'number') return 'stepper:unpaired'
  }
  return null
}
/** ui/panel.ts `check`: what Check commits for the step (a stepper on "?" only nudges). */
function check(s: State): State {
  const st = s.step
  if (!st) return s
  const sp = A.speciesOf(s)!
  let d = s.draft[st]
  if (st === 'G1a' && !d) d = { kind: 'atoms', counts: { [sp.atoms[0]]: 0 } }
  if (st === 'G4.2' && (d?.kind !== 'tallies' || d.bonding === null || d.antibonding === null)) return s
  if (st === 'G4.3' && d?.kind !== 'number') return s
  if (st === 'G7.1' && d?.kind === 'ranking' && JSON.stringify(d.groups.flat()) === JSON.stringify(A.g71Start(A.seriesOf(s)!))) return s
  if (st === 'G5.1' && A.stepMode(s, 'G5.1') !== 'faded') d = { kind: 'marks', marks: s.board.marks }
  if (st === 'G5.1' && A.stepMode(s, 'G5.1') === 'faded') {
    const rec = s.answers['G5.1']
    if (!A.levelsDone(s)) {
      const open = fill(sp).tally.filter((y) => y.n > 0 && !rec?.parts?.[y.level]?.right && (rec?.parts?.[y.level]?.tries ?? 0) < 3)
      if (d?.kind !== 'levels' || open.some((x) => d!.kind === 'levels' && d!.counts[x.level] === undefined)) return s
      const counts: Record<string, number> = {}
      for (const x of open) counts[x.level] = d.counts[x.level]!
      d = { kind: 'levels', counts }
    } else if (d?.kind !== 'number') return s
  }
  if (st === 'G7.1' && !d) d = { kind: 'ranking', groups: A.seriesOf(s)!.map((m) => [moKey(m)]) }
  if (st === 'G7.1' && d?.kind === 'ranking') d = { kind: 'ranking', groups: d.groups.flat().map((k) => [k]) }
  if (!d) return s
  return A.answer(s, { step: st }, d)
}

/** The input a draft step takes: the right value and wrong ones, and the places its cue names. */
function draftsFor(s: State, step: SubStep): { values: Answer[]; places: string[] } | null {
  const sp = A.speciesOf(s)
  if (!sp) return null
  const f = fill(sp)
  const num = (n: number): Answer => ({ kind: 'number', value: n })
  switch (step) {
    case 'G1a': {
      const r = rightGuided(s, step)
      const n = r?.kind === 'atoms' ? (r.counts[sp.atoms[0]] ?? 0) : 0
      return { values: [n, n + 1, Math.max(0, n - 1)].map((k) => ({ kind: 'atoms', counts: { [sp.atoms[0]]: k } })), places: [`stepper:${sp.atoms[0]}`] }
    }
    case 'G1b':
      return { values: [num(f.electrons), num(f.electrons + 2), num(Math.max(0, f.electrons - 1))], places: ['stepper:total'] }
    case 'G4.2':
      return { values: [{ kind: 'tallies', bonding: f.bonding, antibonding: f.antibonding }, { kind: 'tallies', bonding: f.bonding + f.antibonding, antibonding: 0 }], places: ['stepper:bonding', 'stepper:antibonding'] }
    case 'G4.3':
      return { values: [num(f.bondOrder), num(f.bondOrder + 1), num(f.bondOrder + 0.5)], places: ['stepper:bond-order', 'ask'] }
    case 'G5.1': {
      if (A.stepMode(s, 'G5.1') !== 'faded') return null
      const levels = f.tally.filter((x) => x.n > 0).map((x) => x.level)
      const right = Object.fromEntries(levels.map((l) => [l, unpairedOn(sp, l)]))
      const wrong = Object.fromEntries(levels.map((l) => [l, (unpairedOn(sp, l) + 1) % 3]))
      const vals: Answer[] = A.levelsDone(s) ? [num(f.unpaired), num(f.unpaired + 1)] : [{ kind: 'levels', counts: right }, { kind: 'levels', counts: wrong }]
      return { values: vals, places: [...levels.map((l) => `stepper:${l}`), 'stepper:unpaired'] }
    }
    case 'G6': {
      const right: Answer = { kind: 'config', terms: f.config.map((t) => ({ level: t.level, count: t.count })) }
      const wrong: Answer = { kind: 'config', terms: f.config.map((t, i) => ({ level: t.level, count: i === f.config.length - 1 ? t.count + 1 : t.count })) }
      return { values: [right, wrong], places: ['well', 'backspace'] }
    }
    case 'G7.1': {
      const list = A.seriesOf(s)!
      const right = rank(list, 'bond-order').groups.flat()
      return { values: [{ kind: 'ranking', groups: right.map((k) => [k]) }, { kind: 'ranking', groups: [...right].reverse().map((k) => [k]) }], places: ['cards'] }
    }
    default:
      return null
  }
}
const unpairedOn = (sp: MoSpecies, level: LevelId): number => (Object.entries(fill(sp).fill) as [OrbitalKey, readonly unknown[]][]).filter(([k, e]) => levelOfOrbital(k) === level && e.length === 1).length

// ---- a foundations screen (foundations/part.ts: next, commit, onPanelClick; the stages' gestures as answers)

/** Every answer a foundations ask could take; the judge says which ones it takes (null: not this ask's kind). */
function foundCandidates(s: State, ask: Ask): Answer[] {
  const choices = ['taller', 'flat', 'same', 'bigger', 'zero', '1', '2', 'p', 's', 'two-s', 'bonding', 'antibonding', 'none', 'below', 'at', 'above', '1s-left', '1s-right', 'sigma1s', 'sigma1s-star', 'yes', 'no', 'more', 'any', 'sigma', 'sigma-star', 'pi', 'pi-star', 'agree', 'disagree', '2p-x', '2p-y', '2p-z', '1s', '2s']
  const out: Answer[] = choices.map((value) => ({ kind: 'choice', value }))
  for (let n = 0; n <= 16; n++) out.push({ kind: 'number', value: n })
  for (const t of [['x'], ['y'], ['z'], ['y', 'z'], ['x', 'y'], ['left-nucleus'], ['halfway'], ['right-nucleus'], ['past-right']]) out.push({ kind: 'taps', targets: t })
  for (const [label, places] of [['bonding', ['added', 'flipped']], ['anti', ['added', 'flipped']], ['node', ['added', 'flipped']], ['density', ['added', 'flipped']], ['s', ['low', 'high']], ['ss', ['low', 'high']]] as const) for (const p of places) out.push({ kind: 'labels', map: { [label]: p } })
  if (s.atom) out.push(...atomFills(s.atom.el))
  // ---- M-EXTRAS: a level tapped (X1's HOMO and LUMO, ozone's nonbonding level), CN⁻'s side, where the nonbonding pair
  // sits, counts up to 20, the O–O bond order in halves, every way to put the 3 pictures on the 3 levels, and fills of 4
  for (const v of ['sigma2s', 'sigma2s-star', 'pi2p', 'sigma2p', 'pi2p-star', 'sigma2p-star', 'C', 'N', 'pi', 'nb', 'pi-star', 'middle', 'one-end', 'both-ends']) out.push({ kind: 'choice', value: v })
  for (let n = 17; n <= 20; n++) out.push({ kind: 'number', value: n })
  for (const n of [0.5, 1.5, 2.5]) out.push({ kind: 'number', value: n })
  for (const p of [['low', 'mid', 'high'], ['high', 'mid', 'low'], ['low', 'high', 'mid'], ['mid', 'low', 'high'], ['mid', 'high', 'low'], ['high', 'low', 'mid']]) out.push({ kind: 'labels', map: { 0: p[0]!, 1: p[1]!, 2: p[2]! } })
  for (const t of [['pi', 'pi', 'nb', 'nb'], ['pi', 'pi', 'pi-star', 'pi-star'], ['pi', 'pi', 'nb', 'pi-star'], ['pi', 'nb', 'pi-star', 'pi-star']]) out.push({ kind: 'taps', targets: t })
  // ---- end M-EXTRAS
  void ask
  return out
}
/** The ground fill of an atom's boxes, and the same electrons with one pair made early (a wrong fill to check). */
function atomFills(el: State['atom'] extends infer B ? (B extends { el: infer E } ? E : never) : never): Answer[] {
  const g = atomGroundFill(el)
  const out: Answer[] = [{ kind: 'atomFill', fill: g }]
  const singles = (Object.entries(g) as [AtomBox, readonly ('up' | 'down')[]][]).filter(([, e]) => e.length === 1).map(([b]) => b)
  if (singles.length >= 2) {
    const [a, b] = singles as [AtomBox, AtomBox]
    out.push({ kind: 'atomFill', fill: { ...g, [a]: ['up', 'down'], [b]: [] } as AtomFill })
  }
  const empties = (Object.entries(g) as [AtomBox, readonly unknown[]][]).filter(([, e]) => e.length === 0).map(([b]) => b)
  const pair = (Object.entries(g) as [AtomBox, readonly unknown[]][]).find(([b, e]) => e.length === 2 && b.startsWith('2p'))
  if (pair && empties.length) out.push({ kind: 'atomFill', fill: { ...g, [pair[0]]: ['up'], [empties[0]!]: ['up'] } as AtomFill })
  return out
}

function foundMoves(w: World, html: string): Move[] {
  const s = w.s
  const out: Move[] = []
  if (/data-fact="next"/.test(html)) out.push(mv('next', 'advance', ['next'], foundNextPress))
  const open = A.openPart(s)
  if (!open) return out
  if (open.kind === 'act') out.push(mv(`act:${open.id}`, 'answer', ['stage', 'flip', 'tray'], (x) => A.foundAct(x, open.id)))
  if (open.kind !== 'ask') return out
  const shown = /class="[^"]*mo-fchoice/.test(html)
  for (const v of foundCandidates(s, open.ask)) {
    if (!A.judgeFound(s, open.ask, v)) continue
    const places = v.kind === 'choice' && shown ? [`choice:${v.value}`, 'choices'] : FP.isCount(s, open) ? ['check', 'stepper:count'] : ['stage', 'check']
    out.push(mv(`found:${A.askKey(open.ask)}=${JSON.stringify(v)}`, 'answer', places, (x) => A.foundAnswer(x, open.ask, v)))
  }
  return out
}
/** foundations/part.ts next(): foundNext, and a guided lesson's screen ends through the guided next. */
function foundNextPress(s: State): State {
  let out = A.foundNext(s)
  if (out === s) return s
  if (!out.screen && s.screen !== 'F2-5' && s.lesson && !A.FOUND_LESSONS.includes(s.lesson)) out = A.next(out)
  return out
}

// ---------------------------------------------------------------------------------------------
// the answer key

/** The right answer for a guided step (the engine's), in the shape the panel commits. */
export function rightGuided(s: State, step: SubStep): Answer | null {
  const x = A.speciesOf(s)
  if (!x) return null
  const f = fill(x)
  switch (step) {
    case 'G1a':
      return { kind: 'atoms', counts: { [x.atoms[0]]: f.electrons / 2 + x.charge / 2 } }
    case 'G1b':
      return { kind: 'number', value: f.electrons }
    case 'G2':
      return { kind: 'choice', value: f.order }
    case 'G3c.dir': {
      const ch = A.changesOf(s)!
      const d = ch[ch.length - 1]!.after - ch[0]!.before
      return { kind: 'choice', value: d > 0 ? 'up' : d < 0 ? 'down' : 'same' }
    }
    case 'G4.2':
      return { kind: 'tallies', bonding: f.bonding, antibonding: f.antibonding }
    case 'G4.3':
      return { kind: 'number', value: f.bondOrder }
    case 'G4.4':
      return { kind: 'choice', value: f.forms ? 'yes' : 'no' }
    case 'G5.2':
      return { kind: 'choice', value: f.magnetism }
    case 'G6':
      return { kind: 'config', terms: f.config.map((t) => ({ level: t.level, count: t.count })) }
    case 'G7.1':
      return { kind: 'ranking', groups: rank(A.seriesOf(s)!, 'bond-order').groups.flat().map((k) => [k]) }
    case 'G7.2': {
      const part = A.g72Part(s)
      if (!part) return null
      const key = part === 'c' ? 'stability' : part === 'a' || part === 'b' ? 'bond-strength' : 'bond-length'
      return { kind: 'choice', value: rank(A.seriesOf(s)!, key).groups[0]![0]! }
    }
    default:
      return null
  }
}

const isRight = (s: State, ask: Ask, v: Answer) => !!A.judge(s, ask, v)?.right
const isRightFound = (s: State, ask: Ask, v: Answer) => !!A.judgeFound(s, ask, v)?.right

/** The id of the move a student who knows the answers makes next (following the cue). Null: nothing they want is
 *  offered (a dead end for the playthrough). */
export function intent(w: World): string | null {
  const v = viewOf(w)
  if (v === 'map' || v === 'done') return offered(w).find((m) => m.places.includes('next'))?.id ?? null
  if (v === 'build') return freeIntent(w)
  if (v !== 'lesson') return null
  const s = w.s
  if (s.screen) {
    const open = A.openPart(s)
    if (!open || open.kind === 'move' || open.kind === 'next') return 'next'
    if (open.kind === 'act') return `act:${open.id}`
    const cands = foundCandidates(s, open.ask).filter((x) => isRightFound(s, open.ask, x))
    // a label part takes one label at a time: the first one not placed yet
    const placed = s.answers[A.askKey(open.ask)]?.answer
    // M-EXTRAS: ozone's pictures-to-levels part takes the whole map at once, so a wrong map is not labels placed
    const done = placed?.kind === 'labels' && s.screen !== 'X2-ozone' ? placed.map : {}
    const pick = cands.find((x) => x.kind !== 'labels' || !done[Object.keys(x.map)[0]!])
    return pick ? `found:${A.askKey(open.ask)}=${JSON.stringify(pick)}` : null
  }
  const ids = offered(w).map((m) => m.id)
  const has = (id: string) => (ids.includes(id) ? id : null)
  if (ids.includes('h7next')) return 'h7next'
  if (s.entry === 'item:PR-O2-LEWIS') {
    if (!A.settled(s.answers['item:PR-O2-LEWIS'])) {
      const d = s.draft['item:PR-O2-LEWIS']
      return d && !(d.kind === 'number' && d.value === 0) ? 'draft:lewis=0' : 'check:lewis'
    }
    if (A.openPrediction(s)) return `predict:${A.openPrediction(s)!.choices[0]!.value}`
    return has('next')
  }
  const hook = A.openPrediction(s)
  if (hook) return `predict:${hook.choices[0]!.value}`
  const wk = A.worked(s)
  if (wk) {
    if (s.move < wk.lines.length || !wk.predict || s.predictions.worked?.committed) return has('next')
    return `worked:${wk.predict.right}`
  }
  // F2-4's app move and its line; a group done; F2-5 handed back
  if (A.f24Part(s) === 'move1' || A.f24Part(s) === 'line') return has('next')
  if (!s.step || A.groupDone(s)) return has('next')
  const step = s.step
  const sp = A.speciesOf(s)!
  switch (step) {
    case 'G3': {
      const m = nextMove(sp, orderFor(sp), s.board.placed)
      if (!m) return null
      // a carry is a take-off and a drop: the take-off first
      return 'add' in m ? `add:${m.add}` : 'remove' in m ? `remove:${m.remove}` : `remove:${m.move.from}`
    }
    case 'G3c.move': {
      const ch = A.changesOf(s)!
      // off the chain after a wrong move: the way back, at the place the cue names (Undo, or the electron put back)
      const back = g3cBack(s)
      if (back) return cueAt(w) === 'undo' ? 'undo' : back
      const c = ch[A.g3cIndex(s)]!
      const keys = orbitalsOf(s).filter((k) => levelOfOrbital(k) === c.level)
      if (c.delta > 0) return keys.map((k) => `add:${k}`).find((id) => ids.includes(id) && moveOf(w, id)!.press(w).s !== s) ?? `add:${keys[0]}`
      return keys.map((k) => `remove:${k}`).find((id) => ids.includes(id) && moveOf(w, id)!.press(w).s !== s) ?? `remove:${keys[0]}`
    }
    case 'G4.1': {
      const sort = s.answers['G4.1']?.answer?.kind === 'sort' ? s.answers['G4.1'].answer.sort : {}
      const t = fill(sp).tally.find((x) => x.n > 0 && !sort[x.level])
      return t ? `sort:${t.level}:${t.bonding ? 'bonding' : 'antibonding'}` : null
    }
    case 'G5.1': {
      if (A.stepMode(s, 'G5.1') === 'faded') return draftThenCheck(s, step)
      const want = (Object.entries(s.board.placed) as [OrbitalKey, readonly unknown[]][]).filter(([, e]) => e.length === 1).map(([k]) => `${k}:left`)
      const have = s.board.marks.map((m) => `${m.key}:${m.spot}`)
      const add = want.find((x) => !have.includes(x))
      const drop = have.find((x) => !want.includes(x))
      if (add) return `mark:${add}`
      if (drop) return `mark:${drop}`
      return 'check:G5.1'
    }
    case 'G1a':
    case 'G1b':
    case 'G4.2':
    case 'G4.3':
    case 'G6':
    case 'G7.1':
      return draftThenCheck(s, step)
    default: {
      const r = rightGuided(s, step)
      return r?.kind === 'choice' ? `pick:${step}=${r.value}` : null
    }
  }
}
function draftThenCheck(s: State, step: SubStep): string {
  const d = draftsFor(s, step)!
  const right = d.values.find((v) => (step === 'G5.1' ? judgeG51(s, v) : isRight(s, { step }, v)))!
  return JSON.stringify(s.draft[step]) === JSON.stringify(right) ? `check:${step}` : `draft:${step}=${JSON.stringify(right)}`
}
const judgeG51 = (s: State, v: Answer) => {
  const r = A.judge(s, { step: 'G5.1' }, v)
  return !!r && (r.right || (!!r.parts && Object.values(r.parts).every(Boolean)))
}

/** Electrons per level on a board (a π pair's two orbitals are one level). */
const countsOf = (f: State['board']['placed']): Record<string, number> => {
  const out: Record<string, number> = {}
  for (const [k, e] of Object.entries(f)) if (e?.length) out[levelOfOrbital(k as OrbitalKey)] = (out[levelOfOrbital(k as OrbitalKey)] ?? 0) + e.length
  return out
}
/** G3c off its chain (a wrong move made): the move that puts the board back where the try started, or null. Worked
 *  out here from the engine's chain (actions.ts changesOf, g3cIndex), not from the module's own g3cOff, so the check
 *  reads the same on code from before that helper. */
function g3cBack(s: State): string | null {
  const ch = A.changesOf(s)
  if (s.step !== 'G3c.move' || !ch || A.settled(s.answers['G3c.move'])) return null
  const base = countsOf(fill(ch[A.g3cIndex(s)]?.from ?? A.speciesOf(s)!).fill)
  const now = countsOf(s.board.placed)
  const lv = [...new Set([...Object.keys(base), ...Object.keys(now)])].find((l) => (base[l] ?? 0) !== (now[l] ?? 0))
  if (!lv) return null
  const k = orbitalsOf(s).find((o) => levelOfOrbital(o) === lv && ((now[lv] ?? 0) > (base[lv] ?? 0) ? (s.board.placed[o]?.length ?? 0) > 0 : (s.board.placed[o]?.length ?? 0) < 2))!
  return (now[lv] ?? 0) > (base[lv] ?? 0) ? `remove:${k}` : `add:${k}`
}

export const moveOf = (w: World, id: string): Move | null => offered(w).find((m) => m.id === id) ?? null

// ---------------------------------------------------------------------------------------------
// the checks

/** A dead end (§5 item 1): no move the screen offers changes anything, and no message says why; or the cue names a
 *  place where no move does (D-0026: the one place to act must take a move). Null when the state is live. */
export function deadEnd(w: World): string | null {
  const v = viewOf(w)
  if (v === 'other') return null
  const moves = offered(w)
  const live = moves.filter((m) => m.kind !== 'nav' || v !== 'lesson')
  const changes = (m: Move) => {
    const x = m.press(w)
    return x.s !== w.s || x.h7 !== w.h7 || x.probe !== w.probe || x.visit !== w.visit
  }
  if (!live.some(changes) && !messageAt(w)) return `no move changes anything and no message says why (offered: ${moves.map((m) => m.id).join(' ') || 'nothing'})`
  const cue = cueAt(w)
  // M-FREE (W5): free build asks nothing; once every electron is placed no place is the next one (board-and-sim.md §6)
  if (!cue && v === 'build') return null
  if (!cue) return messageAt(w) ? null : 'no cue: nothing names the place to act'
  const at = moves.filter((m) => m.places.includes(cue) || (cue === 'stage' && m.places.includes('stage')))
  // a refused press that nudges a control is a pointer: that control's place must take a move
  const pointed = (m: Move) => {
    const to = m.nudges?.(w.s)
    return !!to && to !== cue && moves.some((x) => x.places.includes(to) && changes(x))
  }
  if (!at.some((m) => changes(m) || pointed(m))) return `the cue names "${cue}", where no move changes anything (moves there: ${at.map((m) => m.id).join(' ') || 'none'})`
  return null
}

export class DeadEnd extends Error {}

/** What the student can see: the view, the panel as drawn, the board, L0's boxes and the done screen. */
export function sightOf(w: World): string {
  const s = w.s
  return JSON.stringify([viewOf(w), s.lesson, s.entry, s.member, s.screen, panelAt(w).html, s.board, s.atom, w.done, s.solved])
}

/** Press a move by id; a move the screen does not offer is a dead end for the playthrough. */
export function press(w: World, id: string): World {
  const m = moveOf(w, id)
  if (!m) throw new DeadEnd(`"${id}" is not offered at ${where(w)} (offered: ${offered(w).map((x) => x.id).join(' ')})`)
  const out = m.press(w)
  return { ...out, trail: [...w.trail.slice(-11), `${id} @ ${where(w)}`] }
}

/** The step kind open now, for the recovery table: a sub-step, a foundations screen, or an item entry's id. */
export function kindAt(w: World): string | null {
  const s = w.s
  if (viewOf(w) !== 'lesson') return null
  if (s.screen) return `screen:${s.screen}`
  if (s.entry === 'item:PR-O2-LEWIS' && !A.settled(s.answers['item:PR-O2-LEWIS'])) return 'item:PR-O2-LEWIS'
  if (A.openPrediction(s) || A.worked(s) || !s.step || A.groupDone(s) || A.f24Part(s) === 'move1' || A.f24Part(s) === 'line') return null
  return `step:${s.step}`
}

// ---------------------------------------------------------------------------------------------
// the playthrough

export type PlayOptions = {
  /** Stop when this holds (checked at rest, before each move). */
  until: (w: World) => boolean
  /** Wrong or refused moves to make before the right one, by the step kind open now; null makes the right move. The
   *  state after them is checked like every other (the recovery check, §5 item 4). */
  wrong?: (w: World, kind: string) => readonly string[] | null
  /** Each lesson may open this many entries before its gate counts as never closing. */
  maxEntries?: number
  /** Called at every state at rest, after the dead-end check. */
  seen?: (w: World) => void
  /** Called after every press with the state before and after (the double-press check). */
  pressed?: (before: World, id: string, after: World) => void
  maxMoves?: number
  /** A dead end listed as an open finding (tests/mo-play.test.ts OPEN): true lets the run go on past it. */
  known?: (dead: string, w: World) => boolean
}

/** Play until `until` holds, failing at the first dead end, at a gate that never closes (too many entries in one
 *  lesson) and at a lesson that cannot finish (the student's move is not offered or changes nothing). */
export function play(w0: World, o: PlayOptions): World {
  let w = w0
  const entries = new Map<string, number>()
  const max = o.maxEntries ?? 60
  for (let n = 0; n < (o.maxMoves ?? 60000); n++) {
    const d = deadEnd(w)
    if (d && !o.known?.(d, w)) throw new DeadEnd(`dead end: ${d}\n  at ${where(w)}\n  after:\n    ${w.trail.join('\n    ')}`)
    o.seen?.(w)
    if (o.until(w)) return w
    const kind = kindAt(w)
    const seq = kind && o.wrong ? o.wrong(w, kind) : null
    if (seq?.length) {
      for (const x of seq) w = press(w, x)
      continue
    }
    const id = intent(w)
    if (!id) throw new DeadEnd(`the student has no move to make at ${where(w)} (offered: ${offered(w).map((m) => m.id).join(' ')})\n  after:\n    ${w.trail.join('\n    ')}`)
    const before = w
    w = press(w, id)
    o.pressed?.(before, id, w)
    if (w.s === before.s && w.h7 === before.h7 && w.probe === before.probe) throw new DeadEnd(`"${id}" changes nothing at ${where(before)}\n  after:\n    ${before.trail.join('\n    ')}`)
    // a Next that changes only what the student cannot see (the queue) looks dead: they press it again and again
    const silent = `"${id}" changes nothing the student can see`
    if (moveOf(before, id)?.kind === 'advance' && sightOf(w) === sightOf(before) && !o.known?.(silent, before)) throw new DeadEnd(`${silent} at ${where(before)}\n  after:\n    ${before.trail.join('\n    ')}`)
    const s = w.s
    if (s.lesson && s.entry && s.entry !== before.s.entry) {
      const k = `${s.lesson}/${s.set}`
      const c = (entries.get(k) ?? 0) + 1
      entries.set(k, c)
      if (c > max) throw new DeadEnd(`the gate of ${k} never closes: ${c} entries opened (streak ${JSON.stringify(s.ladder[s.set ?? 'main']?.streak)}, coverage ${JSON.stringify(s.ladder[s.set ?? 'main']?.coverage)})\n  at ${where(w)}`)
    }
    if (before.s.lesson !== s.lesson) entries.clear()
  }
  throw new DeadEnd(`no end after ${o.maxMoves ?? 60000} moves at ${where(w)}`)
}

// ---------------------------------------------------------------------------------------------
// the recovery table (§5 item 4): for every step kind, the wrong or refused moves a student can make there. A kind
// with no row fails tests/mo-play.test.ts, so a new step, screen or item joins with its own case.

export type Recovery = ((w: World) => readonly string[] | null) | { none: string }

const ids = (w: World) => offered(w).map((m) => m.id)
/** A draft step: a wrong value, then Check. */
function wrongDraft(w: World): readonly string[] | null {
  const s = w.s
  const step = s.step!
  const d = draftsFor(s, step)
  if (!d) return null
  const bad = d.values.find((v) => (step === 'G5.1' ? !judgeG51(s, v) : A.judge(s, { step }, v)?.right === false))
  if (!bad) return null
  const id = `draft:${step}=${JSON.stringify(bad)}`
  return ids(w).includes(id) ? [id, `check:${step}`] : null
}
/** A pick: a choice the step's judge calls wrong. */
function wrongPick(w: World): readonly string[] | null {
  const s = w.s
  const step = s.step!
  const id = ids(w).find((x) => x.startsWith(`pick:${step}=`) && A.judge(s, { step }, { kind: 'choice', value: x.slice(`pick:${step}=`.length) })?.right === false)
  return id ? [id] : null
}
/** G3: a third electron on a full orbital (refused), then the bank emptied from the top down (an aufbau miss). */
function wrongFill(w: World): readonly string[] | null {
  const s = w.s
  const sp = A.speciesOf(s)
  if (!sp || s.board.bank <= 0) return null
  const out: string[] = []
  const full = orbitalsOf(s).find((k) => (s.board.placed[k]?.length ?? 0) === 2)
  if (full) out.push(`add:${full}`)
  let x = s
  const top = [...orbitalsOf(s)].reverse()
  while (x.board.bank > 0) {
    const k = top.find((o) => A.addElectron(x, o) !== x)
    if (!k) return null
    x = A.addElectron(x, k)
    out.push(`add:${k}`)
  }
  return A.judge(x, { step: 'G3' }, { kind: 'fill', fill: x.board.placed })?.right === false ? out : null
}
/** G3c: a move the other way (refused), then one electron off or on at the wrong level. */
function wrongChange(w: World): readonly string[] | null {
  const s = w.s
  const ch = A.changesOf(s)
  if (!ch || g3cBack(s)) return null
  const c = ch[A.g3cIndex(s)]
  if (!c) return null
  const keys = orbitalsOf(s).filter((k) => levelOfOrbital(k) !== c.level)
  const other = c.delta < 0 ? 'add' : 'remove'
  const same = c.delta < 0 ? 'remove' : 'add'
  const wrong = keys.map((k) => `${same}:${k}`).find((id) => moveOf(w, id)!.press(w).s !== s)
  return wrong ? [`${other}:${keys[0]}`, wrong] : null
}
/** G4.1: the next level dropped on the wrong count. */
function wrongSort(w: World): readonly string[] | null {
  const id = intent(w)
  if (!id?.startsWith('sort:')) return null
  return [id.endsWith(':bonding') ? id.replace(/:bonding$/, ':antibonding') : id.replace(/:antibonding$/, ':bonding')]
}
/** G5.1: the marks left off a single electron, or one put on a paired orbital, then Check; the faded steppers wrong. */
function wrongMarks(w: World): readonly string[] | null {
  const s = w.s
  if (A.stepMode(s, 'G5.1') === 'faded') return wrongDraft(w)
  if (s.board.marks.length) return null
  if (fill(A.speciesOf(s)!).unpaired > 0) return ['check:G5.1']
  const paired = (Object.entries(s.board.placed) as [OrbitalKey, readonly unknown[]][]).find(([, e]) => e.length === 2)
  return paired ? [`mark:${paired[0]}:left`, 'check:G5.1'] : null
}
/** A foundations ask: an answer its judge calls wrong (a label on the wrong picture). */
function wrongFound(w: World): readonly string[] | null {
  const s = w.s
  const open = A.openPart(s)
  if (!open || open.kind !== 'ask') return null
  const id = ids(w).find((x) => {
    if (!x.startsWith(`found:${A.askKey(open.ask)}=`)) return false
    const v = JSON.parse(x.slice(`found:${A.askKey(open.ask)}=`.length)) as Answer
    return A.judgeFound(s, open.ask, v)?.right === false
  })
  return id ? [id] : null
}

export const RECOVERY: Readonly<Record<string, Recovery>> = {
  'step:G1a': wrongDraft,
  'step:G1b': wrongDraft,
  'step:G2': wrongPick,
  'step:G3c.move': wrongChange,
  'step:G3c.dir': wrongPick,
  'step:G3': wrongFill,
  'step:G4.1': wrongSort,
  'step:G4.2': wrongDraft,
  'step:G4.3': wrongDraft,
  'step:G4.4': wrongPick,
  'step:G5.1': wrongMarks,
  'step:G5.2': wrongPick,
  'step:G6': wrongDraft,
  'step:G7.1': wrongDraft,
  'step:G7.2': wrongPick,
  'item:PR-O2-LEWIS': () => ['draft:lewis=2', 'check:lewis'],
  'screen:F0-0': wrongFound,
  'screen:F0-1': wrongFound,
  'screen:F0-1i': wrongFound,
  'screen:F0-2': wrongFound,
  'screen:F0-3': wrongFound,
  'screen:F0-3i': wrongFound,
  'screen:F0-4': wrongFound,
  'screen:F1-1': wrongFound,
  'screen:F1-2': wrongFound,
  'screen:F1-3': { none: 'one drag that brings the atoms to bond distance: nothing to answer wrong' },
  'screen:F1-4': wrongFound,
  'screen:F1-5': wrongFound,
  'screen:F1-6': wrongFound,
  'screen:F1-I': wrongFound,
  'screen:F1-P1': wrongFound,
  'screen:F1-P2': wrongFound,
  'screen:F1-P3': wrongFound,
  'screen:F2-1': wrongFound,
  'screen:F2-2': wrongFound,
  'screen:F2-3': wrongFound,
  'screen:F2-5': wrongFound,
  'screen:F2-6': wrongFound,
  'screen:F2-I': wrongFound,
  'screen:F2-L': wrongFound,
  'screen:L6-count-atom': wrongFound,
  'screen:L6-count-six': wrongFound,
  'screen:L6-pair': wrongFound,
  'screen:L7-hold': wrongFound,
  'screen:L10-agree': wrongFound,
  // ---- M-EXTRAS
  'screen:X1-cn': wrongFound,
  'screen:X1-pick': wrongFound,
  'screen:X2-ozone': wrongFound,
  // ---- end M-EXTRAS
}

/** The wrong-then-recover policy: the first time each step kind opens in each lesson, its recovery case runs once. The
 *  kinds it ran are recorded in `fired`. */
export function wrongOnce(fired: Map<string, Set<string>>): (w: World, kind: string) => readonly string[] | null {
  const done = new Set<string>()
  return (w, kind) => {
    const key = `${w.s.lesson}|${kind}`
    if (done.has(key)) return null
    const r = RECOVERY[kind]
    if (!r || 'none' in r) return null
    const seq = r(w)
    if (!seq) return null
    done.add(key)
    if (!fired.has(kind)) fired.set(kind, new Set())
    fired.get(kind)!.add(w.s.lesson!)
    return seq
  }
}

// ---------------------------------------------------------------------------------------------
// how long a gate may take

/** The most entries an independent phase opens before its gate closes when every answer is right (ladder §2.3, §2.4):
 *  the clean tries the gate needs, or one round of the pool per variant an item must show (L6's p-pair has three, L1's
 *  F1-I two), whichever is more, plus each spiral entry once. L2 counts rounds of its three kinds and L14 runs of 5
 *  (flow.ts; actions.ts L14_RUN). */
export function roundBound(lesson: LessonId, set: string): number {
  const l = LESSONS[lesson]
  const x = l.sets?.find((y) => y.id === set)
  const pools = x ? x.pools : l.pools
  const streak = x ? x.streak : l.streak
  const coverage = x ? x.coverage : l.coverage
  const per = lesson === 'L2' ? pools.independent.length : lesson === 'L14' ? A.L14_RUN : 1
  const variants = new Map<string, number>()
  for (const k of coverage) {
    const m = /^item\('([^']+)', /.exec(k.id)
    if (m) variants.set(m[1]!, (variants.get(m[1]!) ?? 0) + 1)
  }
  const rounds = Math.max(1, ...variants.values())
  return Math.max(streak * per, pools.independent.length * rounds) + pools.spiral.length
}
/** Count the entries each lesson's independent phase opens, from a `pressed` hook. */
export function countIndependent(into: Map<string, number>): (before: World, id: string, after: World) => void {
  return (before, _id, after) => {
    const s = after.s
    if (!s.lesson || !s.entry || s.ladder[s.set ?? 'main']?.phase !== 'independent') return
    if (s.entry === before.s.entry && s.lesson === before.s.lesson && Object.keys(before.s.answers).length <= Object.keys(s.answers).length) return
    const k = `${s.lesson}/${s.set}`
    into.set(k, (into.get(k) ?? 0) + 1)
  }
}

export { MAP_IDS, LESSONS }

// ---------------------------------------------------------------------------------------------
// M-FREE (W5): the Free build tab (free/part.ts onPress, actions.ts section M-FREE, the board's moves)

const freeKey = (el: string, q: number) => moKey({ atoms: [el as MoSpecies['atoms'][0], el as MoSpecies['atoms'][0]], charge: q })
/** Every press the Free build tab offers: the elements (a locked one changes nothing and shows its line), the charge
 *  stepper, Fill for me (its film's last frame), the board, and the Lesson map. Before L3 only the lock's two buttons. */
export function freeMoves(w: World): Move[] {
  const s = w.s
  const out: Move[] = []
  const toMap = mv('free-map', 'nav', [], A.toMap)
  if (!freeOpen(s.solved)) return [mv(`free-goto:${FREE_OPENS}`, 'nav', [], (x) => A.openLesson(A.toMap(x), FREE_OPENS)), toMap]
  const sp = A.speciesOf(s)
  const noted = (x: World, lesson: LessonId | null): World => (x.freeNote === lesson ? x : { ...x, freeNote: lesson })
  for (const el of FREE_ELEMENTS) {
    const open = elementOpen(el, s.solved)
    // a locked ball changes nothing on the store and puts its line, with its Go to Lesson button, under the picker
    out.push({ id: `free-el:${el}`, kind: open ? 'input' : 'local', places: ['picker'], press: (x) => (!open ? noted(x, elementOpensAfter(el)) : A.speciesOf(x.s)?.atoms[0] === el ? x : noted(update(x, (y) => A.pickFree(y, freeKey(el, firstCharge(el, y.solved)))), null)) })
  }
  if (w.freeNote) {
    const l = w.freeNote
    out.push({ id: `free-goto:${l}`, kind: 'nav', places: [], press: (x) => noted(update(x, (y) => A.openLesson(A.toMap(y), l)), null) })
  }
  if (sp) {
    for (const d of [1, -1] as const) {
      const r = stepCharge(sp.atoms[0], sp.charge, d, s.solved)
      out.push({ id: `free-q:${d}`, kind: 'input', places: [], press: (x) => (r.ok ? noted(update(x, (y) => A.pickFree(y, freeKey(sp.atoms[0], r.charge))), r.skipped?.lesson ?? null) : r.why === 'locked' ? noted(x, r.lesson) : x) })
    }
    out.push(mv('free-fill', 'input', [], (x) => A.freeFillSteps(x).at(-1) ?? x))
    for (const k of orbitalsOf(s)) {
      out.push(mv(`add:${k}`, 'board', ['bank', `slot:${k}`, 'slots'], (x) => A.addElectron(x, k)))
      out.push(mv(`remove:${k}`, 'board', [`slot:${k}`, 'slots'], (x) => A.removeElectron(x, k)))
    }
    out.push(mv('undo', 'board', ['undo'], A.undo), mv('clear', 'board', ['clear'], A.clearBoard))
  }
  out.push(toMap)
  return out
}
/** The free build student follows the cue: the first open element on the picker, then the board's next right move. */
function freeIntent(w: World): string | null {
  const s = w.s
  const cue = freeCue(s)
  if (cue === 'picker') return `free-el:${FREE_ELEMENTS.find((el) => elementOpen(el, s.solved))}`
  const sp = A.speciesOf(s)
  if (cue !== 'bank' || !sp) return null
  const m = nextMove(sp, orderFor(sp), s.board.placed)
  if (!m) return null
  return 'add' in m ? `add:${m.add}` : 'remove' in m ? `remove:${m.remove}` : `remove:${m.move.from}`
}
// ---- end M-FREE
