// The lesson map's logic (M-MAP, W5; plan C-practice/terms-and-nav.md §9.5 to §9.7, A-ladder/ladder.md §2.3 to
// §2.6): which row is finished, marked "Practice again", in progress, Up next or uses an earlier lesson; what the
// glow points at; what changed since the map was last seen; the gate's event and the H9 or H10 pick for its place;
// the done table and end line of H9; the H10 lineup and its layout. Pure: imports the ladder (flow.ts) and the
// engine only, and returns word ids with their slots, which the part turns into text through ctx.words (MO1).
import { boText, configHtml, fill, orderFor, parseMoKey, type MoSpecies } from '../../../chem/mo'
import type { Tier } from '../../../kit/motion'
import type { State } from '../actions'
import { LESSONS, phasesOf, type LessonId, type Phase, type ShotContext } from '../flow'
import type { WordId } from '../words'
import { entryEnded } from './probes'

/** The map's rows: the ready check and lessons 1 to 14. X1 and X2 wait on D4 (§9.1) and show nowhere yet. */
export const MAP_IDS: readonly LessonId[] = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13', 'L14']
const CORE: readonly LessonId[] = MAP_IDS.filter((id) => id !== 'L0')

// ---- M-EXTRAS: X1 and X2 on the map as "Extra 1" and "Extra 2", under their own heading after Lesson 14 (DECISIONS
// Q57: built after the core; terms-and-nav.md §9.1, §9.5, §9.13). They never take Up next, never count in the meter
// and never gate "finished" (§9.2: counted only if D4 makes them core).
export const EXTRA_IDS: readonly LessonId[] = ['X1', 'X2']
export const isExtra = (id: LessonId): boolean => id.startsWith('X')
/** Every row the map draws, in order. */
export const ROW_IDS: readonly LessonId[] = [...MAP_IDS, ...EXTRA_IDS]
/** A lesson's line as the map and the done screen name it: "Ready check", "Lesson 4 · Bond order", "Extra 1 · ...". */
export function lessonLine(id: LessonId): Words {
  if (id === 'L0') return { word: 'w.nav.lesson.line.ready', slots: {} }
  if (isExtra(id)) return { word: 'w.xm.line', slots: { k: lessonNumber(id), title: LESSONS[id].title } }
  return { word: 'w.nav.lesson.line', slots: { N: lessonNumber(id), title: LESSONS[id].title } }
}
// ---- end M-EXTRAS

/** The group headings and their rows (§9.5 "Rows", §9.13). */
export const GROUPS: readonly { word: WordId; ids: readonly LessonId[] }[] = [
  { word: 'w.map.group.ready', ids: ['L0'] },
  { word: 'w.map.group.waves', ids: ['L1', 'L2'] },
  { word: 'w.map.group.fill', ids: ['L3', 'L4', 'L5'] },
  { word: 'w.map.group.p2', ids: ['L6', 'L7', 'L8', 'L9'] },
  { word: 'w.map.group.o2', ids: ['L10', 'L11', 'L12', 'L13'] },
  { word: 'w.map.group.capstone', ids: ['L14'] },
  // M-EXTRAS
  { word: 'w.map.group.ext', ids: ['X1', 'X2'] },
]

/** The lesson number on screen ("Lesson 4"); the ready check has none. */
export const lessonNumber = (id: LessonId): number => Number(id.slice(1))

/** A saved id that belongs to a map lesson: the lesson known ("L4") or a species finished in it ("L4:he2-p1"). */
const isLessonId = (id: string) => MAP_IDS.some((l) => id === l || id.startsWith(`${l}:`))
const known = (ids: readonly string[], id: LessonId) => ids.includes(id)

/** Up next (§9.5): the ready check while no lesson id is saved (a first visit), then the lowest unfinished of
 *  lessons 1 to 14, as the home card's next line names it (registry moNext; the ready check never blocks, §9.7). */
export function upNext(ids: readonly string[]): LessonId | null {
  if (!ids.some(isLessonId)) return 'L0'
  return CORE.find((id) => !known(ids, id)) ?? null
}

/** The lesson each lesson starts from (ladder §2.6; the nudge rows w.l<N>.nudge of words-draft part A). L14 needs the
 *  first of lessons 1 to 13 not finished (w.l14.nudge). */
// M-EXTRAS: X1 starts from filled period 2 diagrams (L9 picks the diagram); X2 fills π levels from the bottom (L8)
const NEEDS: Readonly<Partial<Record<LessonId, LessonId>>> = { L1: 'L0', L2: 'L1', L3: 'L2', L4: 'L3', L5: 'L4', L6: 'L1', L7: 'L6', L8: 'L7', L9: 'L8', L10: 'L9', L11: 'L9', L12: 'L11', L13: 'L12', X1: 'L9', X2: 'L8' }
export function needsOf(id: LessonId, ids: readonly string[]): LessonId | null {
  if (id === 'L14') return CORE.find((l) => l !== 'L14' && !known(ids, l)) ?? null
  const need = NEEDS[id]
  return need && !known(ids, need) ? need : null
}

/** The open tabs' gates (§9.4): free build after L3, practice after L4; Waves after L1 (W6-C, lead 2026-12-09: no saved
 *  id marks F1-6, so the map's link opens with the finished lesson). */
export type Link = 'build' | 'practice' | 'waves'
export const LINK_OPENS: Readonly<Record<Link, LessonId>> = { build: 'L3', practice: 'L4', waves: 'L1' }
export const tabOpen = (link: Link, ids: readonly string[]): boolean => known(ids, LINK_OPENS[link])

/** The lesson a student is part way through, kept by the part in memory when the student leaves for the map. */
export type Progress = { lesson: LessonId; phase: Phase; species: string | null; streak: number; total: number }

export type RowStatus = 'finished' | 'again' | 'progress' | 'uses' | 'open'
export type Words = { word: WordId; slots: Readonly<Record<string, string | number>> }
export type MapRow = {
  id: LessonId
  status: RowStatus
  /** The one Up next row (§9.5: only one). */
  next: boolean
  pill: Words | null
  /** The earlier lesson a 'uses' row needs. */
  uses: LessonId | null
  /** What a press does: start or continue (the Up next row's button), practise again, or open. */
  action: 'start' | 'continue' | 'again' | 'open'
}

function progressPill(p: Progress): Words {
  if (p.phase === 'independent') return { word: 'w.map.pill.indep', slots: { k: p.streak, total: p.total } }
  if (!p.species) return { word: p.phase === 'worked' ? 'w.nav.phase.worked' : 'w.nav.phase.faded', slots: {} }
  return { word: p.phase === 'worked' ? 'w.map.pill.worked' : 'w.map.pill.faded', slots: { S: notation(p.species) } }
}

/** The rows of §9.5's status table. `again` is the visit's "Practice again" list (state.refresher.again, I-14). */
export function mapRows(ids: readonly string[], again: readonly LessonId[], progress: Progress | null): MapRow[] {
  const nextId = upNext(ids)
  return ROW_IDS.map((id): MapRow => {
    const done = known(ids, id)
    const next = id === nextId
    const going = !done && progress?.lesson === id
    // the ready check never blocks (§9.7), so a row never says it uses the ready check
    const need = done ? null : needsOf(id, ids)
    const uses = need && need !== 'L0' ? need : null
    const status: RowStatus = done ? (again.includes(id) ? 'again' : 'finished') : going ? 'progress' : uses && !next ? 'uses' : 'open'
    let pill: Words | null = null
    if (status === 'again') pill = { word: 'w.map.pill.again', slots: {} }
    else if (status === 'finished') pill = { word: 'w.map.pill.finished', slots: {} }
    else if (status === 'progress') pill = progressPill(progress!)
    else if (next) pill = { word: 'w.map.pill.next', slots: {} }
    else if (status === 'uses') pill = { word: 'w.map.pill.uses', slots: { N: lessonNumber(uses!) } }
    const action = next ? (going ? 'continue' : 'start') : status === 'again' ? 'again' : going ? 'continue' : 'open'
    return { id, status, next, pill, uses: status === 'uses' ? uses : null, action }
  })
}

/** The one glowing target (§9.5): a "Practice again" lesson comes first during the visit that marked it (§9.2), then
 *  the Up next row. */
export function glowTarget(rows: readonly MapRow[]): LessonId | null {
  return rows.find((r) => r.status === 'again')?.id ?? rows.find((r) => r.next)?.id ?? null
}

/** What changed since the map was last drawn: the lessons finished since, and the links they open (H9's map part). */
export function changedSince(seen: readonly string[], ids: readonly string[]): { finished: LessonId[]; unlocks: Link[] } {
  return {
    finished: ROW_IDS.filter((id) => known(ids, id) && !known(seen, id)),
    unlocks: (['build', 'practice'] as const).filter((l) => tabOpen(l, ids) && !tabOpen(l, seen)),
  }
}

// ---------------------------------------------------------------------------------------------
// formulas

const species = (key: string): MoSpecies => {
  const p = parseMoKey(key)
  if (!p.ok) throw new Error(`map: not a moKey ${key}`)
  return p.s
}

/** A moKey in the words' notation ('o2-p2' -> 'O2^2+'), which words.ts markup() turns into sub and sup. */
export function notation(key: string): string {
  const s = species(key)
  const q = s.charge
  const sign = q > 0 ? '+' : '-'
  return `${s.atoms[0]}2${q === 0 ? '' : `^${Math.abs(q) === 1 ? '' : Math.abs(q)}${sign}`}`
}

/** The molecules line of a row (§9.5): the lesson's pool species as formulas, in pool order, spiral left out; the sim
 *  lessons L1 and L6 say "two atoms' orbitals" ('sim'); the ready check has none. */
export function molsOf(id: LessonId): string[] | 'sim' {
  // ---- M-EXTRAS: CN^− is an item (two different atoms), and ozone is the only molecule of X2
  if (id === 'X2') return ['O3']
  // ---- end M-EXTRAS
  const p = LESSONS[id].pools
  const keys = [...p.worked, ...p.faded, ...p.independent].flatMap((e) => (e.startsWith('series:') ? e.slice(7).split(',') : e.includes(':') ? [] : [e]))
  const out = [...new Set(keys)].map(notation)
  if (id === 'X1') out.unshift('CN^−')
  if (out.length === 0 && (id === 'L1' || id === 'L6')) return 'sim'
  return out
}

// ---------------------------------------------------------------------------------------------
// the gate (ladder §2.3) and its shot (terms-and-nav.md §9.6, DS §5.2 H9, H10)

/** True when every set of the lesson that runs is known (L0 closes when all three of its sets do, ladder L0). */
function closed(s: State, lesson: LessonId): boolean {
  const sets = LESSONS[lesson].sets
  if (sets) return sets.every((x) => s.ladder[x.id]?.known === true)
  return s.ladder[s.set ?? 'main']?.known === true
}

/** What the part remembers about the lesson visit: the first phase it saw run, and whether a probe opened it. */
/** `leftIndependent`: a test-out that dropped to the worked phase on a miss (ladder §2.5 item 5, lead ruling 4). */
export type Visit = { firstPhase: Phase | null; probe?: boolean; leftIndependent?: boolean }

/** The gate closing on this change, with the place that picks H9's part, or null. */
export function gateEvent(before: State, now: State, visit: Visit): { lesson: LessonId; context: ShotContext } | null {
  const lesson = now.lesson
  if (!lesson || before.lesson !== lesson) return null
  if (closed(before, lesson) || !closed(now, lesson)) return null
  if (visit.probe) return { lesson, context: 'placement' }
  if (before.refresher.again.includes(lesson)) return { lesson, context: 'practice-again' }
  // a finished lesson done again closes on its end frame, with no paper (DS §4.10; code review H4)
  if (before.solved.includes(lesson)) return { lesson, context: 'reopened' }
  // "I've done this before" opens the independent phase first (ladder §2.5); L14 has no other phase; a miss there
  // drops into the worked phase, and that run ends as the whole lesson (lead ruling 4)
  if (visit.firstPhase === 'independent' && !visit.leftIndependent && phasesOf(lesson)[0] !== 'independent') return { lesson, context: 'done-before' }
  return { lesson, context: 'gate' }
}

/** A shot pick in ui/shots.ts's shape (map/ may not import ui/; tests/mo-flow holds it equal to shotVersion). */
export type MapPick = { play: 'H9' | 'H10'; part: string | null; version: 'full' | 'end'; cuts?: 'none' | 'lite'; then?: MapPick }

/** The pick for a gate's place (flow.ts GATE_H9, MODULE_SHOTS' H9 rows, L14's chain; every H9 part and H10 play
 *  full in Lite with Lite's cuts, DS §5.1 X-M2; Still gives the end frame with no cuts). */
export function gatePick(lesson: LessonId, context: ShotContext, tier: Tier): MapPick {
  const end = context === 'reopened'
  const tiered = (play: 'H9' | 'H10', part: string | null): MapPick => {
    if (tier === 'still') return { play, part, version: 'end' }
    return { play, part, version: end ? 'end' : 'full', cuts: tier === 'lite' ? 'lite' : 'none' }
  }
  if (context === 'placement' || context === 'done-before') return tiered('H9', 'chips')
  if (context === 'practice-again') return tiered('H9', 'again')
  if (lesson === 'L14') return { ...tiered('H9', 'lead'), then: tiered('H10', null) }
  return tiered('H9', 'main')
}

// ---------------------------------------------------------------------------------------------
// H9's done table and end line (§9.6)

/** A table value: plain text, a word row (a magnetism or diagram name) or markup (a configuration). */
export type Value = string | { word: WordId } | { html: string }
export type DoneTable = { cols: WordId[]; rows: { key: string; formula: string; values: Value[] }[] }

/** What each lesson's new step found, per species (the Lewis finished table, §9.6; labels from w.results.*). */
const COLUMNS: Readonly<Partial<Record<LessonId, WordId[]>>> = {
  L3: ['w.results.row.valence'],
  L4: ['w.results.tile.bond', 'w.results.tile.anti', 'w.results.row.bo'],
  L5: ['w.results.row.unpaired', 'w.results.row.mag'],
  L7: ['w.results.row.bo'],
  L8: ['w.results.row.unpaired', 'w.results.row.mag'],
  L9: ['w.results.row.diagram'],
  L10: ['w.results.row.unpaired', 'w.results.row.mag'],
  L11: ['w.results.row.config'],
  L12: ['w.results.row.bo'],
  L13: ['w.results.row.bo'],
}

function valueOf(col: WordId, s: MoSpecies): Value {
  const f = fill(s)
  switch (col) {
    case 'w.results.row.valence':
      return String(f.electrons)
    case 'w.results.tile.bond':
      return String(f.bonding)
    case 'w.results.tile.anti':
      return String(f.antibonding)
    case 'w.results.row.bo':
      return boText(f.bondOrder)
    case 'w.results.row.unpaired':
      return String(f.unpaired)
    case 'w.results.row.mag':
      return { word: f.unpaired > 0 ? 'w.g5-2.btn.para' : 'w.g5-2.btn.dia' }
    case 'w.results.row.diagram': {
      const o = orderFor(s)
      return { word: o === '1s' ? 'w.results.val.p1' : o === 'mixed' ? 'w.results.val.mixed' : 'w.results.val.unmixed' }
    }
    default:
      return { html: configHtml(f.config) }
  }
}

/** The done table for the species this run worked (each once, in the order worked). */
export function doneTable(lesson: LessonId, keys: readonly string[]): DoneTable {
  const cols = COLUMNS[lesson] ?? []
  if (cols.length === 0) return { cols, rows: [] }
  return { cols, rows: [...new Set(keys)].map((key) => ({ key, formula: notation(key), values: cols.map((c) => valueOf(c, species(key))) })) }
}

/** "A and B", "A, B and C": the list form of words.ts's w.list.pair and w.list.more rows. */
export const listOf = (xs: readonly string[]): string => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

/** Lessons whose end line names this run's species (learning review B4: one line per lesson). */
const END_LIST: readonly LessonId[] = ['L3', 'L4', 'L5', 'L7', 'L8', 'L9', 'L11', 'L12']
/** The lesson-end line (§9.6, §9.13): one per lesson, naming what the student found (learning B4, M1); L4's is the
 *  reviewed draft row. A run with no species recorded names the lesson's first pool species. */
export function endLine(lesson: LessonId, keys: readonly string[]): Words {
  if (lesson === 'L0') return { word: 'w.map.end.ready', slots: {} }
  if (lesson === 'X1' || lesson === 'X2') return { word: lesson === 'X1' ? 'w.x1.end' : 'w.x2.end', slots: {} }
  // W6-C (W6-L25): L7's line says the period 2 diagram, so a spiral's period 1 species (He2, H2-) stay out of it
  const period2 = (k: string) => lesson !== 'L7' || orderFor(species(k)) !== '1s'
  const ran = [...new Set(keys)].filter(period2).map(notation)
  const pool = molsOf(lesson)
  const list = listOf(ran.length ? ran : pool === 'sim' ? [] : pool.slice(0, 3))
  if (lesson === 'L4') return { word: 'w.nav.end.line', slots: { N: 4, 'S list': list } }
  const word = `w.l${lesson.slice(1)}.end` as WordId
  return { word, slots: END_LIST.includes(lesson) ? { 'S list': list } : {} }
}

/** A first visit: no lesson id saved (the home card's rule, registry moNext; code review L2). */
export const firstVisit = (ids: readonly string[]): boolean => !ids.some(isLessonId)
/** The quiet "Check what I know" link stays until one of lessons 1 to 14 is finished (§9.5; learning m3). */
export const placementLink = (ids: readonly string[]): boolean => !CORE.some((id) => known(ids, id))

/** The line a probe miss opens its lesson with (learning B3), by how many lessons the whole run marked. */
export function probeStop(knownNow: readonly LessonId[], step: string, to: LessonId): Words {
  const ns = knownNow.filter((id) => id !== 'L0').map(lessonNumber).sort((a, b) => a - b)
  const N3 = lessonNumber(to)
  const title = LESSONS[to].title
  if (ns.length === 0) return { word: 'w.map.probe.stop.none', slots: { step, N3, title } }
  if (ns.length === 1) return { word: 'w.map.probe.stop.one', slots: { step, N: ns[0]!, N3, title } }
  return { word: 'w.map.probe.stop', slots: { step, N: ns[0]!, N2: ns[ns.length - 1]!, N3, title } }
}

/** A row's accessible name: the lesson line, then its pill (design and learning M5: the status is the row's news). */
export function rowLabel(r: MapRow): Words[] {
  const line = lessonLine(r.id)
  return r.pill ? [line, r.pill] : [line]
}

/** A test-out's miss (ladder §2.5 item 5): an entry ended in the independent phase, with a try made, and the streak
 *  back at 0. The map drops the lesson into its worked phase (lead ruling 4). */
export function testOutMissed(before: State, s: State): boolean {
  if (!before.lesson || s.lesson !== before.lesson || !entryEnded(before, s)) return false
  const was = before.ladder[before.set ?? 'main']
  const now = s.ladder[s.set ?? 'main']
  // a miss resets the streak to { count 0, on [] }; a clean try adds its entry to `on` even where the gate counts rounds
  // (L2 keeps count 0 until a whole round is clean: round 3 B1)
  return was?.phase === 'independent' && Object.keys(before.answers).length > 0 && (now?.streak.count ?? 0) === 0 && (now?.streak.on.length ?? 0) === 0 && !now?.known
}

// ---------------------------------------------------------------------------------------------
// H10's lineup (§9.6 "End of the last lesson")

/** The ten pairs in periodic order, with the bond sticks the student worked (= bond order, HW Q41) and the unpaired
 *  rings (B2's π2p pair and O2's π*2p pair, G3-01), both from the engine. */
export const LINEUP: readonly { key: string; sticks: number; rings: number }[] = ['h2', 'he2', 'li2', 'be2', 'b2', 'c2', 'n2', 'o2', 'f2', 'ne2'].map((key) => {
  const f = fill(species(key))
  return { key, sticks: f.bondOrder, rings: f.unpaired }
})

/** §9.6's layout rule: two rows of five while d stays at 26 or more (at most 44 on desktop, 30 on a phone), else two
 *  columns with the labels beside the pairs, d at most 30 and the pair box inside the row pitch. */
export function lineupLayout(innerW: number, innerH: number, desktop: boolean): { layout: 'rows' | 'columns'; d: number } {
  const GAP = 16
  const rowsD = Math.min(desktop ? 44 : 30, Math.floor((innerW - 4 * GAP) / 18.4))
  if (rowsD >= 26) return { layout: 'rows', d: rowsD }
  const col = (innerW - 8) / 2
  const pitch = (innerH - 24) / 5
  let d = Math.min(30, Math.floor((col - 6 - 32) / 4.4))
  while (d > 8 && 8 + 1.425 * d > pitch) d--
  return { layout: 'columns', d }
}

/** The nudge's first button (round 3 debt 1): the ready check has no test-out, so its button opens it; any other earlier
 *  lesson's button runs that lesson's test-out. */
export const nudgeAct = (need: LessonId): 'open' | 'test' => (need === 'L0' ? 'open' : 'test')
