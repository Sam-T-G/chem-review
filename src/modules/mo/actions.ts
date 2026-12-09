// Every student action as state -> state (plan platform.md §6.3): pure, tested in Node with the moves a student
// makes (TS4's idea). The engine decides chemistry (MD4); this file decides when a move is allowed in the current
// step and what the store holds. W4a (2026-11-27), widened in fix round 1 (review w4a B2): the State shape and the
// action names and signatures are frozen; W4b's packages fill the bodies marked "W4b" without changing them.
// Each field names the spec section it serves.
import { electronChange, fill, fillCount, levelOfOrbital, levelParts, moKey, nextMove, orderFor, parseMoKey, valenceElectrons, type AtomBox, type AtomFill, type ConfigChip, type Fill, type LevelId, type MoAtom, type MoOrder, type MoSpecies, type OrbitalKey, type RankKey, type UnpairedMark, addElectron as engineAdd, fill as engineFill, type Spin, atomBoxes, atomGroundFill, combine as foundCombine, fill as foundFill, MO_ATOMS, type AoPick, type MoAtom as FoundAtom, type MoSpecies as FoundSpecies } from '../../chem/mo'
import { assessFill, checkAtomCount, checkBondOrder, checkChange, checkConfig, checkForms, checkLevelCount, checkMagnetism, checkOrder, checkRanking, checkSort, checkStrongest, checkTallies, checkTotal, checkUnpaired, checkUnpairedMarks, type Check, type FactValue, type MoIdea, assessAtomFill, checkAtomCount as foundAtomCount, checkCombine, checkForms as foundForms, checkMoCount, checkNodeAt, checkPCount, checkShapeLabel, checkSplit, checkTotal as foundTotal, type Check as FoundCheck, type MoIdea as FoundIdea } from '../../chem/mo-assess'
import { cnCountIdeas, frontierCase, nbLevelIdeas, nbWhereIdeas, nodeIdeas, ooIdeas, piCountIdeas, piFillIdeas, sideIdeas, SLOTS, X1_POOL, OZONE_LEVELS, type FrontierCase, type OzoneLevel, type Slot } from '../../chem/mo-ext'
import type { Tier } from '../../kit/motion'
import type { Mode } from './contract'
import { LESSON_IDS, LESSONS, phasesOf, REFRESHER, RETURN_AFTER, SUB_STEPS, type LessonId, type Phase, type Subject, type SubStep, RETURN_AFTER as FOUND_RETURN, type Subject as FoundSubject } from './flow'
// M-FREE (W5): free build's species picker and its Fill for me (section M-FREE at the end of this file)
import { inCoreScope as freeScope, levelsOf as freeLevels } from '../../chem/mo'

// ---------------------------------------------------------------------------------------------
// what is asked, and what the student answers

/**
 * The place an answer belongs to: a guided sub-step (ladder §1), a non-species item and its part (L0, L1, L2, L6,
 * L10 compare items, X1, X2; ladder §3 "item(kind)"), or a foundations screen and its part (foundations.md §4: F0-0
 * to F2-I, F1-P1 to F1-P3, "part 1", "Q2").
 */
export type Ask = { step: SubStep } | { item: string; part?: string } | { screen: string; part?: string }

/** The key an answer is stored under: 'G4.2', 'item:valence-He', 'item:F1-I:Q2', 'screen:F2-5:1'. */
export function askKey(a: Ask): string {
  if ('step' in a) return a.step
  if ('item' in a) return a.part ? `item:${a.item}:${a.part}` : `item:${a.item}`
  return a.part ? `screen:${a.screen}:${a.part}` : `screen:${a.screen}`
}

/**
 * One answer, by its kind. Each kind is the shape the engine check for it takes (src/chem/mo-assess.ts, MoAttempt):
 * - number: G1b total, G4.3 bond order (halves allowed), G5 faded unpaired count, a count item (F0-2, F0-4, F2-3,
 *   F1-6, `p-count-atom`, `mo-count-six`), O2's Lewis warm-up count (steps-g4-g7.md §8.1);
 * - atoms: G1a, one count per atom (steps-g1-g3.md §2);
 * - choice: one pick by its value: G2's order, G3c's direction, G4.4, G5.2, G7.2 picks, every first-pick-final
 *   choice on a foundations screen (foundations.md §4 "Committed pick"), a compare item's agree or disagree;
 * - change: G3c's move, the level and the delta (steps-g1-g3.md §5.10);
 * - fill: G3's board as judged (steps-g1-g3.md §5);
 * - sort: G4.1's level-to-box map (steps-g4-g7.md §4.1);
 * - tallies: G4.2's two boxes, each judged on its own; null is a box still masked "?" (steps-g4-g7.md §4.2);
 * - marks: G5.1's marks (steps-g4-g7.md §5.1); levels: the faded G5 steppers per level (ladder §2.2);
 * - config: G6's terms in order with their superscripts, null for one not set yet (steps-g4-g7.md §6);
 * - ranking: G7.1's rail, ties as one group (steps-g4-g7.md §7.1);
 * - atomFill: L0's boxes (foundations.md F0-0, F0-1, F0-1i);
 * - taps: targets tapped in order (F0-3i's two-tap item, F1-5 and F1-I's axis targets, F2-2's orbitals);
 * - labels: a label-to-place map (F2-1, F2-L, F1-6 part 3).
 */
export type Answer =
  | { kind: 'number'; value: number }
  | { kind: 'atoms'; counts: Readonly<Partial<Record<MoAtom, number>>> }
  | { kind: 'choice'; value: string }
  | { kind: 'change'; delta: 1 | -1; level: LevelId }
  | { kind: 'fill'; fill: Fill }
  | { kind: 'sort'; sort: Readonly<Partial<Record<LevelId, 'bonding' | 'antibonding'>>> }
  | { kind: 'tallies'; bonding: number | null; antibonding: number | null }
  | { kind: 'marks'; marks: readonly UnpairedMark[] }
  | { kind: 'levels'; counts: Readonly<Partial<Record<LevelId, number>>> }
  | { kind: 'config'; terms: readonly { level: ConfigChip; count: number | null }[] }
  | { kind: 'ranking'; groups: readonly (readonly string[])[] }
  | { kind: 'atomFill'; fill: AtomFill }
  | { kind: 'taps'; targets: readonly string[] }
  | { kind: 'labels'; map: Readonly<Record<string, string>> }

/** One try record. `parts` judges pieces of one answer on their own (G4.2's boxes: 'bonding', 'antibonding'). */
export type TryRecord = { tries: number; right: boolean }

/** What one ask holds on the current species or item. */
export type StepRecord = TryRecord & {
  answer: Answer | null
  /** The answer was handed over (third miss, D-0017; or the last try of a first-pick-final question: `last-miss`). */
  given: boolean
  parts?: Readonly<Record<string, TryRecord>>
}

/** A prediction (I-13; ladder §2.2 worked-example picks; steps-g4-g7.md §8): asked before the reveal, never a miss.
 *  Ids: 'PR-O2-LEWIS', 'PR-O2-PLUS', 'PR-N2-PLUS', 'He2-forms' (F2-5), 'He2+-holds' (L4), 'B2' (L8), 'Be2' (L7),
 *  'worked' (the pick before a worked example's last move). */
export type Prediction = { pick: string | null; committed: boolean }

// ---------------------------------------------------------------------------------------------
// the boards

/** Who put an electron there: the app (DS §3 app-given look) or the student (RULINGS X-M11). */
export type Who = 'app' | 'student'

/** The MO board. `owner` runs index for index with `placed`, so one orbital can hold an app-given electron and the
 *  student's (faded C2; board-and-sim.md §3.8). */
export type Board = {
  placed: Fill
  owner: Readonly<Partial<Record<OrbitalKey, readonly Who[]>>>
  /** The G5.1 marks (steps-g4-g7.md §5.1). */
  marks: readonly UnpairedMark[]
  /** The orbital the dock's "+ electron" and "− electron" act on (board-and-sim.md §3.8 tap-then-button). */
  selected: OrbitalKey | null
  /** Electrons left in the bank (DS §4.7; free build). */
  bank: number
}

/** L0's atom boxes (foundations.md F0-0, F0-1, F0-1i). */
export type AtomBoard = { el: MoAtom; fill: AtomFill; owner: Readonly<Partial<Record<AtomBox, readonly Who[]>>>; tray: number }

/** View settings: they end on a step, species, lesson or mode change (M-0017). */
export type View = {
  /** The level a hover or tap lit. */
  highlight: LevelId | null
  /** The level whose 3D card is open. */
  shape: LevelId | null
  /** The key term card that is open (a term id of terms.ts). */
  term: string | null
}

/** One item set's ladder state (ladder §2.2, §2.3). Lessons with one set use the id 'main'; L0 has three. */
export type SetLadder = {
  phase: Phase | null
  /** Clean tries in a row on the new step, and the species or items they were on. */
  streak: { count: number; on: readonly string[] }
  /** Coverage kind ids that have come up. */
  coverage: readonly string[]
  known: boolean
  /** The independent round's last pool entry, so a spiral or a returning entry in between does not restart the round
   *  (DEMO-FIX 2: L9 looped n2, f2, b2 and never reached h2). */
  poolAt?: string
}

export type State = {
  mode: Mode
  /** A's L id (never a K id), or null on the lesson map. */
  lesson: LessonId | null
  /** The item set running ('main', or L0's 'valence', 'shapes', 'boxes'). */
  set: string | null
  /** The pool entry on screen: a moKey ('o2-p1'), an item ('item:F1-I') or a series ('series:c2,c2-p2,c2-p4'). */
  entry: string | null
  /** The species on screen as a moKey: the entry itself, or the series member being run; null for an item. */
  species: string | null
  /** The series member being run, by index in the entry (ladder L13: G1 to G5 per member). */
  member: number | null
  /** The foundations screen on screen ('F2-4'), or null (foundations.md §4). */
  screen: string | null
  /** The current sub-step id (ladder §1), or null on a screen with no G steps. */
  step: SubStep | null
  /** Worked moves made so far in the current worked example (ladder §2.2 "How a worked move plays"). */
  move: number
  /** Committed answers per ask key (askKey). */
  answers: Readonly<Record<string, StepRecord>>
  /** Input not committed yet, per ask key: G1 and G4.2 steppers, the G6 chip row, the G7 rail, a typed bond order.
   *  It survives a redraw and ends on a step, species or mode change. */
  draft: Readonly<Record<string, Answer>>
  predictions: Readonly<Record<string, Prediction>>
  board: Board
  /** L0's boxes, or null. */
  atom: AtomBoard | null
  /** Undo: the boards before each student move on this step, newest last (board-and-sim.md §3.8 Undo, §4 "Undo").
   *  Cleared on a step, species or mode change. */
  history: readonly { board: Board; atom: AtomBoard | null }[]
  /** The readouts left out of the DOM while a prediction is open (MO7). */
  masked: readonly ('bond-order' | 'unpaired' | 'magnetism' | 'config' | 'bonding' | 'antibonding' | 'sum' | 'density' | 'labels')[]
  view: View
  /** Saved ids, by the grammar in saved.ts. */
  solved: readonly string[]
  // ---- the ladder's own state (ladder §2.2 to §2.5; wrong-ideas.md §1.3); memory only
  ladder: Readonly<Record<string, SetLadder>>
  /** Pool entries still to come; an entry waits `after` more entries before it returns (§2.3, §2.4). */
  queue: readonly { entry: string; after: number }[]
  /** The last wrong answer per ask key on the current entry (the same one again is not a new try). */
  lastWrong: Readonly<Record<string, Answer>>
  /** Hints used per ask key on the current entry. */
  hints: Readonly<Record<string, number>>
  refresher: {
    /** Per known lesson, review misses on its last 3 species (true = missed first try). */
    misses: Readonly<Partial<Record<LessonId, readonly boolean[]>>>
    /** A refresher item waiting before the next species. */
    pending: LessonId | null
    /** Lessons marked "practice again". */
    again: readonly LessonId[]
  }
  /** The tier, mirrored from the kit for the panels that read it. */
  tier: Tier
}

export const EMPTY_BOARD: Board = { placed: {}, owner: {}, marks: [], selected: null, bank: 0 }
const NO_VIEW: View = { highlight: null, shape: null, term: null }
const FRESH_SET: SetLadder = { phase: null, streak: { count: 0, on: [] }, coverage: [], known: false }

/** The ladder state of the set running now. */
export function here(s: State): SetLadder {
  return (s.set && s.ladder[s.set]) || FRESH_SET
}

export function initialState(mode: Mode, solved: readonly string[] = [], tier: Tier = 'full'): State {
  return {
    mode,
    lesson: null,
    set: null,
    entry: null,
    species: null,
    member: null,
    screen: null,
    step: null,
    move: 0,
    answers: {},
    draft: {},
    predictions: {},
    board: EMPTY_BOARD,
    atom: null,
    history: [],
    masked: [],
    view: NO_VIEW,
    solved,
    ladder: {},
    queue: [],
    lastWrong: {},
    hints: {},
    refresher: { misses: {}, pending: null, again: [] },
    tier,
  }
}

/** What ends on any step, entry or mode change (M-0017). */
const STEP_FRESH = { answers: {}, draft: {}, history: [], masked: [], view: NO_VIEW, move: 0 } as const

/** Switch tab. View settings and uncommitted input end (M-0017). */
export function setMode(s: State, mode: Mode): State {
  if (s.mode === mode) return s
  return { ...s, mode, view: NO_VIEW, draft: {} }
}

/** Open a lesson (and an L0 set) on a pool entry: its first non-empty phase, the ladder state fresh, the first
 *  shown sub-step. */
export function goTo(s: State, lesson: LessonId, entry: string | null, set = 'main'): State {
  const l = LESSONS[lesson]
  const first = SUB_STEPS.find((id) => l.steps[id] !== 'H') ?? null
  const isSpecies = entry !== null && !entry.includes(':')
  return {
    ...s,
    ...STEP_FRESH,
    mode: 'lessons',
    lesson,
    set,
    entry,
    species: isSpecies ? entry : entry?.startsWith('series:') ? (entry.slice(7).split(',')[0] ?? null) : null,
    member: entry?.startsWith('series:') ? 0 : null,
    screen: null,
    step: first,
    predictions: {},
    board: EMPTY_BOARD,
    atom: null,
    ladder: { [set]: { ...FRESH_SET, phase: phasesOf(lesson, set === 'main' ? undefined : set)[0] ?? null } },
    queue: [],
    lastWrong: {},
    hints: {},
  }
}

/** Back to the lesson map. */
export function toMap(s: State): State {
  return { ...s, ...STEP_FRESH, mode: 'lessons', lesson: null, set: null, entry: null, species: null, member: null, screen: null, step: null, predictions: {}, board: EMPTY_BOARD, atom: null }
}

export function setTier(s: State, tier: Tier): State {
  return s.tier === tier ? s : { ...s, tier }
}

/** A view setting, cleared by any step, species or mode change. */
export function setView(s: State, view: Partial<View>): State {
  return { ...s, view: { ...s.view, ...view } }
}

/** Input not committed yet (a stepper value, the chip row, the rail order). */
export function setDraft(s: State, ask: Ask, value: Answer): State {
  return { ...s, draft: { ...s.draft, [askKey(ask)]: value } }
}

/** Ids finished (saved through onSolved by the mount). Order kept, no repeats. */
export function markSolved(s: State, ids: readonly string[]): State {
  const add = ids.filter((id) => !s.solved.includes(id))
  return add.length ? { ...s, solved: [...s.solved, ...add] } : s
}

/** Pick a prediction's answer (not committed: the pick can change until `commitPrediction`). */
export function predict(s: State, id: string, pick: string): State {
  const was = s.predictions[id]
  if (was?.committed) return s
  return { ...s, predictions: { ...s.predictions, [id]: { pick, committed: false } } }
}

/** Commit a prediction (first pick final where the spec says so); the masks lift at the reveal, not here. */
export function commitPrediction(s: State, id: string): State {
  const was = s.predictions[id]
  if (!was || was.committed || was.pick === null) return s
  return { ...s, predictions: { ...s.predictions, [id]: { ...was, committed: true } } }
}

/** The names frozen at W4a: each is state -> state. */
export type ActionName =
  | 'setMode'
  | 'goTo'
  | 'toMap'
  | 'setTier'
  | 'setView'
  | 'setDraft'
  | 'markSolved'
  | 'predict'
  | 'commitPrediction'
  | 'openScreen'
  | 'answer'
  | 'addElectron'
  | 'removeElectron'
  | 'moveElectron'
  | 'selectOrbital'
  | 'placeAtomElectron'
  | 'removeAtomElectron'
  | 'clearBoard'
  | 'undo'
  | 'fillForMe'
  | 'sortLevel'
  | 'toggleMark'
  | 'useHint'
  | 'next'
  | 'nextSpecies'
  | 'testOut'

// ---------------------------------------------------------------------------------------------
// W4b: the step rules. The signatures are frozen; every body is built (M-GUIDED: answer, useHint, next, nextSpecies,
// testOut, sortLevel, toggleMark; M-DIAG: the board moves, undo, clear, fillForMe; M-FOUND: openScreen and the atom
// boxes), so the W4a not-built stub is gone.

/** Commit an answer to an ask (a count, a pick, a typed bond order, a built configuration, a screen's part). */
export function answer(s: State, ask: Ask, value: Answer): State {
  return guidedAnswer(s, ask, value)
}
// M-FOUND builds openScreen, placeAtomElectron and removeAtomElectron in its section below.
/** G4.1: drop a level on the Bonding or Antibonding count. */
export function sortLevel(s: State, level: LevelId, tally: 'bonding' | 'antibonding'): State {
  return guidedSort(s, level, tally)
}
/** G5.1: mark or unmark one electron. */
export function toggleMark(s: State, mark: UnpairedMark): State {
  return guidedMark(s, mark)
}
/** A hint: always a move the board accepts (engine nextMove); the try is no longer clean (ladder §2.2). */
export function useHint(s: State, ask: Ask): State {
  return guidedHint(s, ask)
}
/** Next: the next worked move, sub-step, member or entry. */
export function next(s: State): State {
  // M-GUIDED hand-off W3: the foundation lessons run on M-FOUND's ladder and screens
  if (s.lesson && FOUND_LESSONS.includes(s.lesson)) return foundNext(s)
  return guidedNext(s)
}
/** The next entry from the queue (ladder §2.3, §2.4). */
export function nextSpecies(s: State): State {
  return guidedNextEntry(s)
}
/** "I've done this before": straight to the independent phase (ladder §2.5). */
export function testOut(s: State, lesson: LessonId): State {
  // ---- M-MAP (lead 2026-11-29), seam 6: a foundations lesson's test-out opens its independent part through M-FOUND's
  // screens (L1, L2, L6; L0's ready check has no test-out). A miss there drops to the worked phase: map/part.ts
  // watches the visit and reopens the lesson from its start (ladder §2.5 item 5, lead ruling 4).
  if (FOUND_LESSONS.includes(lesson) && lesson !== 'L0') {
    const at = openFound(s, lesson)
    const first = LESSONS[lesson].pools.independent[0]
    return first ? openFoundEntry({ ...at, ladder: { ...at.ladder, main: { ...at.ladder.main!, phase: 'independent' } } }, first) : at
  }
  // ---- end M-MAP
  return guidedTestOut(s, lesson)
}

// =============================================================================================
// M-GUIDED (W4b): the step rules. When a move is allowed in the current step, how a try is counted and when the
// answer is handed over (wrong-ideas.md §1.3, §1.4), the order of a species' sub-steps (ladder §2.1, steps-g1-g3.md
// §3.6, §4.7, steps-g4-g7.md §2.6), worked moves and predictions (ladder §2.2, steps-g4-g7.md §2.7, §8), and the
// gate, the queue and the spiral (ladder §2.3, §2.4). The engine judges every answer (MD4); the coach words are
// coach.ts's.

/** A step's group: the sub-steps that share one screen and one foot button ('G4' for G4.1 to G4.4). */
export const groupOf = (step: SubStep): string => step.replace(/[a-z]$|\.(\d|move|dir)$/, '')

/** The species on screen, or null. */
export function speciesOf(s: State): MoSpecies | null {
  if (!s.species) return null
  const p = parseMoKey(s.species)
  return p.ok ? p.s : null
}
/** The members of a series entry, or null. */
export function seriesOf(s: State): MoSpecies[] | null {
  if (!s.entry?.startsWith('series:')) return null
  return s.entry
    .slice(7)
    .split(',')
    .map((k) => parseMoKey(k))
    .flatMap((p) => (p.ok ? [p.s] : []))
}
/** The neutral parent of an ion run with G3c (ladder L12), or null. */
export function parentOf(s: State): MoSpecies | null {
  const sp = speciesOf(s)
  if (!sp || sp.charge === 0) return null
  return { atoms: [sp.atoms[0], sp.atoms[1]], charge: 0 }
}

/** The electrons G3c moves, one change at a time from the parent (−1 a removal, +1 an addition). Null when a step of
 *  the chain leaves the engine's range. */
export function changesOf(s: State): { from: MoSpecies; delta: 1 | -1; level: LevelId; before: number; after: number }[] | null {
  const sp = speciesOf(s)
  const parent = parentOf(s)
  if (!sp || !parent) return null
  const delta: 1 | -1 = sp.charge < 0 ? 1 : -1
  const out: { from: MoSpecies; delta: 1 | -1; level: LevelId; before: number; after: number }[] = []
  let at: MoSpecies = parent
  for (let i = 0; i < Math.abs(sp.charge); i++) {
    const c = electronChange(at, delta)
    if (!c) return null
    out.push({ from: at, delta, level: c.level, before: c.before, after: c.after })
    at = c.result
  }
  return out
}

/** The phase the set runs. */
const phaseOf = (s: State): Phase | null => here(s).phase

/** How a sub-step shows on this species: asked, filled in by the app (P, or a faded hand-back), the worked walk
 *  through (the lesson's N steps in the worked phase), or the faded form of the N step. */
export type StepMode = 'asked' | 'filled' | 'worked' | 'faded'

export function stepMode(s: State, step: SubStep): StepMode {
  if (!s.lesson) return 'asked'
  const st = LESSONS[s.lesson].steps[step]
  if (st === 'P') return 'filled'
  // a series member after the first: G1a given (steps-g1-g3.md §3.6), G2 filled with its line (§4.7)
  if ((step === 'G1a' || step === 'G2') && (s.member ?? 0) > 0) return 'filled'
  if (st !== 'N') return 'asked'
  const ph = phaseOf(s)
  if (ph === 'worked') return WORKED[s.lesson] ? 'worked' : 'asked'
  if (ph === 'faded') {
    // G4 faded: G4.1 and G4.2 filled in, the student gives G4.3 (and G4.4); G3c faded is the student's own move
    if (step === 'G4.1' || step === 'G4.2') return 'filled'
    return step === 'G5.1' || step === 'G6' || step === 'G7.1' || step === 'G2' || step === 'G3' ? 'faded' : 'asked'
  }
  return 'asked'
}

/** The sub-steps this species (or series member) runs, in order (ladder §1; H steps left out). */
export function stepsFor(s: State): SubStep[] {
  if (!s.lesson) return []
  const l = LESSONS[s.lesson]
  const sp = speciesOf(s)
  const series = seriesOf(s)
  const last = series ? (s.member ?? 0) === series.length - 1 : true
  return SUB_STEPS.filter((id) => {
    if (l.steps[id] === 'H') return false
    if (id === 'G7.1' || id === 'G7.2') return !!series && last
    if (!sp) return false
    if (id === 'G4.4') return fill(sp).bondOrder === 0
    if (id === 'G3c.move' || id === 'G3c.dir') return changesOf(s) !== null
    if (l.once?.includes(id) && series) return (s.member ?? 0) === 0
    return true
  })
}

/** One worked example (ladder §2.2; steps-g4-g7.md §2.7): the lines the app shows move by move (words.ts ids), then
 *  the student's one-tap prediction of the last move and the line after it. The board and the panel play each move;
 *  this table holds what the store counts. */
export type Worked = {
  /** The sub-step whose screen holds the walk-through. */
  at: SubStep
  lines: readonly string[]
  /** The prediction before the last move: its question, the choices (value, word id or plain text), the right one. */
  predict: { q: string; choices: readonly string[]; right: string } | null
  after: string
}
export const WORKED: Partial<Record<LessonId, Worked>> = {
  L4: { at: 'G4.1', lines: ['w.worked.g4.1', 'w.worked.g4.2', 'w.worked.g4.3'], predict: { q: 'w.worked.g4.4', choices: ['½', '1', '2'], right: '1' }, after: 'w.worked.g4.5' },
  L5: { at: 'G5.1', lines: ['w.worked.g5.1', 'w.worked.g5.2', 'w.worked.g5.3'], predict: { q: 'w.worked.g5.4', choices: ['paramagnetic', 'diamagnetic'], right: 'diamagnetic' }, after: 'w.worked.g5.5' },
  L7: { at: 'G3', lines: ['w.l7.worked.m1'], predict: null, after: 'w.l7.worked.right' },
  L8: { at: 'G3', lines: ['w.l8.worked.m1', 'w.l8.worked.m2'], predict: null, after: 'w.l8.worked.right' },
  L9: { at: 'G2', lines: [], predict: null, after: 'w.l9.worked.line' },
  L11: { at: 'G6', lines: ['w.worked.g6.1'], predict: { q: 'w.worked.g6.2', choices: ['sigma1s', 'sigma1s-star'], right: 'sigma1s-star' }, after: 'w.worked.g6.3' },
  L12: { at: 'G3c.move', lines: ['w.l12.worked.line'], predict: { q: 'w.g3c.dir.q', choices: ['up', 'down', 'same'], right: 'up' }, after: 'w.l12.worked.right' },
  L13: { at: 'G7.1', lines: ['w.worked.g7.1', 'w.worked.g7.2', 'w.worked.g7.3', 'w.worked.g7.4'], predict: { q: 'w.worked.g7.5', choices: ['c2', 'c2-p2', 'c2-p4'], right: 'c2-p2' }, after: 'w.worked.g7.6' },
}

/** The predictions asked before a reveal (I-13; steps-g4-g7.md §8; ladder L4, L7, L8, L10, L12), by where they open,
 *  with the readouts they mask (MO7) until the reveal step. Not graded: the reveal settles them. */
export type PredictHook = { id: string; lesson: LessonId; entry: string; /** The entry whose step reveals it. */ on: string; q: string; choices: readonly { value: string; word: string }[]; masks: State['masked']; revealAt: SubStep }
export const PREDICTS: readonly PredictHook[] = [
  { id: 'PR-O2-PLUS', lesson: 'L12', entry: 'o2-p1', on: 'o2-p1', q: 'w.pr-plus.q.o2', choices: [{ value: 'stronger', word: 'w.pr-plus.btn.stronger' }, { value: 'weaker', word: 'w.pr-plus.btn.weaker' }, { value: 'same', word: 'w.pr-plus.btn.same' }], masks: ['bond-order', 'bonding', 'antibonding'], revealAt: 'G3c.dir' },
  { id: 'PR-N2-PLUS', lesson: 'L12', entry: 'n2-p1', on: 'n2-p1', q: 'w.pr-plus.q.n2', choices: [{ value: 'stronger', word: 'w.pr-plus.btn.stronger' }, { value: 'weaker', word: 'w.pr-plus.btn.weaker' }, { value: 'same', word: 'w.pr-plus.btn.same' }], masks: ['bond-order', 'bonding', 'antibonding'], revealAt: 'G3c.dir' },
  { id: 'PR-O2-LEWIS', lesson: 'L10', entry: 'item:PR-O2-LEWIS', on: 'o2', q: 'w.pr-lewis.q', choices: [{ value: 'paired', word: 'w.pr-lewis.btn.yes' }, { value: 'unpaired', word: 'w.pr-lewis.btn.no' }], masks: ['unpaired', 'magnetism'], revealAt: 'G5.1' },
]
/** The prediction open on this entry, or null. */
export function openPrediction(s: State): PredictHook | null {
  const h = PREDICTS.find((p) => p.lesson === s.lesson && p.entry === s.entry)
  return h && !s.predictions[h.id]?.committed ? h : null
}

// ---- judging

/** What a judge returns: the engine's verdict and, for a picks question, how many choices it had. */
export type Verdict = { right: boolean; ideas: readonly MoIdea[]; facts?: Readonly<Record<string, FactValue>>; choices?: number; parts?: Readonly<Record<string, boolean>> }
export type Judge = (s: State, ask: Ask, value: Answer) => Verdict | null
/** Judges for item and screen asks, by item or screen id. M-FOUND adds its own in its section below. */
export const ITEM_JUDGES: Record<string, Judge> = {
  // PR-O2-LEWIS's warm-up count (steps-g4-g7.md §8.1): the Lewis structure of O2 pairs every electron
  'PR-O2-LEWIS': (_s, _a, v) => (v.kind === 'number' ? { right: v.value === 0, ideas: [] } : null),
}
const fromCheck = (c: Check, extra: Partial<Verdict> = {}): Verdict => (c.right ? { right: true, ideas: [], ...extra } : { right: false, ideas: c.ideas, facts: c.facts, ...extra })

/** W6 (w6-chem F1, F2): a series that mixes elements, where bond order gives only the MO prediction of strength and
 *  stability and no length is ranked (mo.ts I-03). */
export const g72Mixed = (list: readonly MoSpecies[]): boolean => new Set(list.map((x) => x.atoms[0])).size > 1
/** G7.2's parts for a series (steps-g4-g7.md §7.2): the length questions only when every member is one element;
 *  'd0' when a member has bond order 0. */
export function g72Parts(list: readonly MoSpecies[]): ('a' | 'b' | 'c' | 'd' | 'd0')[] {
  const one = !g72Mixed(list)
  const zero = list.some((x) => fill(x).bondOrder === 0)
  return one ? ['a', 'b', 'c', zero ? 'd0' : 'd'] : ['b', 'c']
}
const RANK_KEY: Record<'a' | 'b' | 'c' | 'd' | 'd0', RankKey> = { a: 'bond-strength', b: 'bond-strength', c: 'stability', d: 'bond-length', d0: 'bond-length' }
/** The cards a G7.2 part offers: a bond question leaves no card out (a bond order 0 card is a wrong pick). */
export const g72Choices = (list: readonly MoSpecies[]): number => list.length

/** The current G7.2 part: the first one not right or given. */
export function g72Part(s: State): 'a' | 'b' | 'c' | 'd' | 'd0' | null {
  const list = seriesOf(s)
  if (!list) return null
  const rec = s.answers['G7.2']
  return g72Parts(list).find((p) => !rec?.parts?.[p] || !(rec.parts[p]!.right || (rec.parts[p]!.tries >= answerTryFor('G7.2', list.length)))) ?? null
}

/** The try that hands the answer over (wrong-ideas.md §1.4), by sub-step and number of choices. */
export function answerTryFor(step: SubStep, choices = 3, s?: State): number {
  if (step === 'G2' && s && shortForm(s)) return 1
  if (step === 'G4.4' || step === 'G5.2') return 1
  if (step === 'G2' || step === 'G3c.dir') return 2
  if (step === 'G7.2' || step === 'G7.1') return Math.max(1, Math.min(3, choices - 1))
  return 3
}
/** G2's two-way form: a period 2 species with 4 or fewer valence electrons (MO-PLAN I-12; steps-g1-g3.md §4.7). */
export function shortForm(s: State): boolean {
  const sp = speciesOf(s)
  return !!sp && orderFor(sp) !== '1s' && valenceElectrons(sp) <= 4
}

const fillIdeas = (sp: MoSpecies, f: Fill): Verdict => {
  const a = assessFill(sp, orderFor(sp), f)
  if (a.complete) return { right: true, ideas: [] }
  const ideas: MoIdea[] = []
  for (const i of a.issues) {
    if (i.kind === 'on-atoms') ideas.push(i.idea)
    else if (i.kind === 'total') ideas.push(...(i.ideas.length ? i.ideas : (['wrong-total'] as MoIdea[])))
    else if (i.kind === 'over-full') ideas.push('over-full')
    else if (i.kind === 'same-spin') ideas.push('same-spin-pair')
    else if (i.kind === 'aufbau') ideas.push(i.idea)
    else if (i.kind === 'hund-pair') ideas.push('paired-early')
    else ideas.push('singles-opposite')
  }
  return { right: false, ideas }
}

/** Each sub-step's judge, from the engine. Null: the answer is not one this step takes (refused, not a try). */
const STEP_JUDGES: Readonly<Record<SubStep, Judge>> = {
  G1a: (s, _a, v) => {
    const sp = speciesOf(s)
    if (!sp || v.kind !== 'atoms') return null
    const el = sp.atoms[0]
    const n = v.counts[el]
    return n === undefined ? null : fromCheck(checkAtomCount(el, n, true))
  },
  G1b: (s, _a, v) => (v.kind === 'number' && speciesOf(s) ? fromCheck(checkTotal(speciesOf(s)!, v.value)) : null),
  G2: (s, _a, v) => {
    const sp = speciesOf(s)
    if (!sp || v.kind !== 'choice' || !['1s', 'mixed', 'unmixed'].includes(v.value)) return null
    return fromCheck(checkOrder(sp, v.value as MoOrder), { choices: shortForm(s) ? 2 : 3 })
  },
  'G3c.move': (s, _a, v) => {
    const ch = changesOf(s)
    if (!ch || v.kind !== 'change') return null
    const k = g3cIndex(s)
    const c = ch[k]
    if (!c || v.delta !== c.delta) return null
    const dir = c.after > c.before ? 'up' : c.after < c.before ? 'down' : 'same'
    const verdict = fromCheck(checkChange(c.from, c.delta, v.level, dir))
    // the board decides too (review B2): a right change counts only when the board is the chain's next fill. A board
    // still at the try's start means the change came with no board move (a script or a test), and the change decides.
    const board = countsOf(s.board.placed)
    const next = countsOf(fill(ch[k + 1]?.from ?? speciesOf(s)!).fill)
    const untouched = ch.slice(0, k + 1).some((x) => sameCounts(board, countsOf(fill(x.from).fill)))
    if (verdict.right && !untouched && !sameCounts(board, next)) return { right: false, ideas: [] }
    return verdict
  },
  'G3c.dir': (s, _a, v) => {
    const ch = changesOf(s)
    if (!ch || v.kind !== 'choice' || !['up', 'down', 'same'].includes(v.value)) return null
    const first = ch[0]!
    const before = first.before
    const after = ch[ch.length - 1]!.after
    const right = after > before ? 'up' : after < before ? 'down' : 'same'
    if (v.value === right) return { right: true, ideas: [], choices: 3 }
    // the engine judges one electron; on a two-electron ion each change goes the same way, so the first one names the idea
    return fromCheck(checkChange(first.from, first.delta, first.level, v.value as 'up' | 'down' | 'same'), { choices: 3 })
  },
  G3: (s, _a, v) => (v.kind === 'fill' && speciesOf(s) ? fillIdeas(speciesOf(s)!, v.fill) : null),
  'G4.1': () => null, // judged per drop by sortLevel
  'G4.2': (s, _a, v) => {
    const sp = speciesOf(s)
    if (!sp || v.kind !== 'tallies' || v.bonding === null || v.antibonding === null) return null
    const f = fill(sp)
    const c = checkTallies(sp, v.bonding, v.antibonding)
    return fromCheck(c, { parts: { bonding: v.bonding === f.bonding, antibonding: v.antibonding === f.antibonding } })
  },
  'G4.3': (s, _a, v) => (v.kind === 'number' && speciesOf(s) ? fromCheck(checkBondOrder(speciesOf(s)!, v.value)) : null),
  'G4.4': (s, _a, v) => (v.kind === 'choice' && speciesOf(s) && (v.value === 'yes' || v.value === 'no') ? fromCheck(checkForms(speciesOf(s)!, v.value === 'yes'), { choices: 2 }) : null),
  'G5.1': (s, _a, v) => {
    const sp = speciesOf(s)
    if (!sp) return null
    if (v.kind === 'marks') {
      if (!assessFill(sp, orderFor(sp), s.board.placed).complete) return null
      return fromCheck(checkUnpairedMarks(sp, orderFor(sp), s.board.placed, v.marks))
    }
    if (v.kind === 'number') return fromCheck(checkUnpaired(sp, v.value))
    if (v.kind === 'levels') {
      const parts: Record<string, boolean> = {}
      const ideas: MoIdea[] = []
      for (const [level, n] of Object.entries(v.counts)) {
        const c = checkLevelCount(sp, level as LevelId, n!)
        parts[level] = c.right
        if (!c.right) ideas.push(...c.ideas)
      }
      return { right: Object.values(parts).every(Boolean), ideas, parts }
    }
    return null
  },
  'G5.2': (s, _a, v) => {
    const sp = speciesOf(s)
    if (!sp || v.kind !== 'choice' || (v.value !== 'paramagnetic' && v.value !== 'diamagnetic')) return null
    const g51 = s.answers['G5.1']
    const given = g51?.right && !g51.given ? fill(sp).unpaired : undefined
    return fromCheck(checkMagnetism(sp, v.value, given), { choices: 2 })
  },
  G6: (s, _a, v) => {
    const sp = speciesOf(s)
    if (!sp || v.kind !== 'config' || v.terms.some((t) => t.count === null) || v.terms.length === 0) return null
    return fromCheck(checkConfig(sp, v.terms.map((t) => ({ level: t.level, count: t.count! }))))
  },
  'G7.1': (s, _a, v) => {
    const list = seriesOf(s)
    if (!list || v.kind !== 'ranking') return null
    const r = checkRanking(list, 'bond-order', v.groups)
    return { right: r.right, ideas: r.ideas, choices: list.length }
  },
  'G7.2': (s, _a, v) => {
    const list = seriesOf(s)
    const part = g72Part(s)
    if (!list || !part || v.kind !== 'choice') return null
    if (!list.some((x) => moKey(x) === v.value)) return null
    return fromCheck(checkStrongest(list, RANK_KEY[part], v.value), { choices: g72Choices(list) })
  },
}

/** The verdict on an answer, or null when the step takes no such answer (a refused move: no try, no card). */
export function judge(s: State, ask: Ask, value: Answer): Verdict | null {
  if ('step' in ask) return STEP_JUDGES[ask.step](s, ask, value)
  const id = 'item' in ask ? ask.item : ask.screen
  return ITEM_JUDGES[id]?.(s, ask, value) ?? null
}

/** Marks compare as a set, whatever order they were tapped in. */
const canon = (a: Answer): string => JSON.stringify(a.kind === 'marks' ? { ...a, marks: [...a.marks].map((m) => `${m.key}:${m.spot}`).sort() } : a)
const sameAnswer = (a: Answer | undefined, b: Answer): boolean => !!a && canon(a) === canon(b)

/** Where a sub-step's record says it stands: right, handed over, or open. */
export const settled = (r: StepRecord | undefined): boolean => !!r && (r.right || r.given)

function record(s: State, key: string, rec: StepRecord): State {
  return { ...s, answers: { ...s.answers, [key]: rec } }
}

function guidedAnswer(s: State, ask: Ask, value: Answer): State {
  const key = askKey(ask)
  const was = s.answers[key]
  if ('step' in ask && (ask.step !== s.step || openPrediction(s))) return s
  // a part already settled takes no more answers (G7.2 asks part by part, so its record stays open until the last)
  if (settled(was) && !(('step' in ask) && ask.step === 'G7.2')) return s
  if (value.kind === 'number' && !Number.isFinite(value.value)) return s
  const v = judge(s, ask, value)
  if (!v) return s
  // the same wrong answer as the last try is not a new try (wrong-ideas.md §1.3 rule 2)
  const step = 'step' in ask ? ask.step : null
  const wrongKey = step === 'G7.2' ? `G7.2:${g72Part(s)}` : step === 'G3c.move' ? `G3c.move:e${g3cIndex(s) + 1}` : key
  if (!v.right && sameAnswer(s.lastWrong[wrongKey], value)) return s
  if (step === 'G7.2') return answerG72(s, value, v)
  if (step === 'G3c.move') return answerG3c(s, value, v)
  // G5 faded: the per-level steppers come first and settle nothing; the unpaired count settles G5.1 (ladder §2.2)
  if (step === 'G5.1' && value.kind === 'levels') {
    const parts = { ...(was?.parts ?? {}) }
    for (const [lv, ok] of Object.entries(v.parts ?? {})) parts[lv] = parts[lv]?.right ? parts[lv]! : { tries: (parts[lv]?.tries ?? 0) + 1, right: ok }
    const out = record(s, key, { tries: was?.tries ?? 0, right: false, answer: was?.answer ?? null, given: false, parts })
    return { ...out, lastWrong: v.right ? omit(out.lastWrong, key) : { ...out.lastWrong, [key]: value } }
  }
  const tries = (was?.tries ?? 0) + 1
  const last = step ? answerTryFor(step, v.choices, s) : v.choices === 2 ? 1 : 3
  // G4.2's boxes and G5's per-level steppers are judged each on their own (steps-g4-g7.md §4.2)
  const parts = v.parts ? Object.fromEntries(Object.entries(v.parts).map(([p, ok]) => [p, { tries: (was?.parts?.[p]?.right ? was.parts[p]!.tries : (was?.parts?.[p]?.tries ?? 0) + 1), right: ok || !!was?.parts?.[p]?.right }])) : was?.parts
  const right = v.right
  const given = !right && tries >= last
  let out = record(s, key, { tries, right, answer: value, given, ...(parts ? { parts } : {}) })
  out = { ...out, lastWrong: right ? omit(out.lastWrong, key) : { ...out.lastWrong, [key]: value } }
  if (right || given) {
    // W6-L06: the board's undo steps end with its judgement, so the dock's Undo goes off
    out = { ...out, history: [] }
    if (step === 'G3' && given) out = withFill(out)
    if (step === 'G5.1' && given) out = { ...out, board: { ...out.board, marks: rightMarks(out) } }
    out = settlePredictions(out, step)
    if (settled(out.answers[key])) out = advanceInGroup(out)
  }
  return out
}

/** G3c's move part by part: each electron of a two-electron ion is judged on its own, its third miss hands that
 *  electron over (the board takes the change as the app's), and the record keeps the worst part's tries and any
 *  hand-over, so a miss on either electron is not a clean move (ladder §2.3). */
export function g3cIndex(s: State): number {
  return Object.values(s.answers['G3c.move']?.parts ?? {}).filter((p) => p.right || p.tries >= 3).length
}
function answerG3c(s: State, value: Answer, v: Verdict): State {
  const ch = changesOf(s)!
  const i = g3cIndex(s)
  const rec = s.answers['G3c.move'] ?? { tries: 0, right: false, answer: null, given: false, parts: {} }
  const name = `e${i + 1}`
  const p = rec.parts?.[name] ?? { tries: 0, right: false }
  const part = { tries: p.tries + 1, right: v.right }
  const parts = { ...(rec.parts ?? {}), [name]: part }
  const list = ch.map((_, k) => parts[`e${k + 1}`])
  const all = list.every((x) => x && (x.right || x.tries >= 3))
  const given = list.some((x) => x && !x.right && x.tries >= 3)
  const tries = Math.max(...list.map((x) => x?.tries ?? 0))
  const key = `G3c.move:${name}`
  let out = record(s, 'G3c.move', { tries, right: all && !given, answer: value, given: all && given, parts })
  out = { ...out, lastWrong: v.right ? omit(out.lastWrong, key) : { ...out.lastWrong, [key]: value } }
  // a handed-over electron: the board shows the change made, every electron the app's
  if (!part.right && part.tries >= 3) out = { ...out, board: g3cBoard(out, i + 1) }
  // W6-L06: an electron judged (right or handed over) is off the undo list: Undo goes back no further than this move
  if (part.right || part.tries >= 3) out = { ...out, history: [] }
  if (all) out = advanceInGroup(settlePredictions(out, 'G3c.move'))
  return out
}

function answerG72(s: State, value: Answer, v: Verdict): State {
  const list = seriesOf(s)!
  const part = g72Part(s)!
  const rec = s.answers['G7.2'] ?? { tries: 0, right: false, answer: null, given: false, parts: {} }
  const p = rec.parts?.[part] ?? { tries: 0, right: false }
  const tries = p.tries + 1
  const parts = { ...(rec.parts ?? {}), [part]: { tries, right: v.right } }
  const all = g72Parts(list).every((x) => parts[x]?.right || (parts[x]?.tries ?? 0) >= answerTryFor('G7.2', list.length))
  const firstTry = g72Parts(list).every((x) => parts[x]?.right && parts[x]!.tries === 1)
  const given = all && g72Parts(list).some((x) => !parts[x]!.right)
  const key = `G7.2:${part}`
  const handed = !v.right && tries >= answerTryFor('G7.2', list.length)
  let out = record(s, 'G7.2', { tries: firstTry ? 1 : Math.max(rec.tries, tries), right: all && !given, answer: value, given, parts })
  out = { ...out, lastWrong: v.right || handed ? omit(out.lastWrong, key) : { ...out.lastWrong, [key]: value } }
  return out
}

const omit = <T>(r: Readonly<Record<string, T>>, key: string): Record<string, T> => {
  const o = { ...r }
  delete o[key]
  return o
}

/** The species' right fill on the board, every electron app-given (a filled-in or handed-over G3; DS §4.8). */
function withFill(s: State): State {
  const sp = speciesOf(s)
  if (!sp) return s
  const f = fill(sp).fill
  const owner = Object.fromEntries(Object.entries(f).map(([k, spins]) => [k, spins!.map(() => 'app' as Who)]))
  return { ...s, board: { ...s.board, placed: f, owner, bank: 0, selected: null } }
}
/** The right G5.1 marks: the electrons alone in their orbital. */
function rightMarks(s: State): UnpairedMark[] {
  return (Object.entries(s.board.placed) as [OrbitalKey, readonly ('up' | 'down')[]][]).filter(([, e]) => e.length === 1).map(([key]) => ({ key, spot: 'left' as const }))
}

/** A reveal settles its prediction and lifts its masks (MO7). */
function settlePredictions(s: State, step: SubStep | null): State {
  const h = PREDICTS.find((p) => p.lesson === s.lesson && p.on === s.entry && p.revealAt === step && s.predictions[p.id]?.committed)
  return h && s.masked.length ? { ...s, masked: [] } : s
}

/** A right or handed-over sub-step opens the next one in the same group (G1a to G1b, G4.1 to G4.4, ...); the foot
 *  button leads on between groups (steps-g1-g3.md §1.3). */
function advanceInGroup(s: State): State {
  if (!s.step) return s
  const list = stepsFor(s)
  const i = list.indexOf(s.step)
  const n = list[i + 1]
  if (!n || groupOf(n) !== groupOf(s.step)) return s
  return enterStep({ ...s, step: n })
}

/** Open a sub-step: a filled-in step is recorded as the app's, with its board. */
function enterStep(s: State): State {
  const step = s.step
  if (!step) return s
  const mode = stepMode(s, step)
  let out: State = { ...s, draft: {}, history: [], view: { ...s.view, highlight: null } }
  if (mode === 'filled' && !settled(out.answers[step])) {
    out = record(out, step, { tries: 0, right: true, answer: null, given: false })
    if (step === 'G3') out = withFill(out)
    return advanceInGroup(out)
  }
  // G3 after G3c: the student's moves already made the ion's diagram (ladder L12: G3 runs on the ion as usual)
  if (step === 'G3' && settled(out.answers['G3c.move'])) return withFill(record(out, 'G3', { tries: 0, right: true, answer: null, given: false }))
  // G3 opens with the bank full; the faded form puts all but the last 2 electrons on as the app's (ladder §2.2;
  // M-DIAG's note: set the bank, then the board's addElectron with 'app')
  if (step === 'G3' && (mode === 'asked' || mode === 'faded') && Object.keys(out.board.placed).length === 0 && !settled(out.answers.G3)) {
    const sp = speciesOf(out)
    if (sp) {
      const n = fill(sp).electrons
      const given = mode === 'faded' ? Math.max(0, n - 2) : 0
      // the bank holds what the student places; app electrons go on through the board's addElectron (M-DIAG)
      let b: State = { ...out, board: { ...out.board, bank: n - given } }
      const app = fillCount(given, orderFor(sp))
      for (const [k, spins] of Object.entries(app) as [OrbitalKey, readonly Spin[]][]) for (let i = 0; i < spins.length; i++) b = addElectron(b, k, 'app')
      out = b
    }
  }
  // G3c starts from the parent's filled diagram (ladder L12; steps-g1-g3.md §5.10, DEMO-FIX 1): for a cation the
  // parent's electrons are the student's own, so they can come off; for an anion the bank holds the electrons to add
  if (step === 'G3c.move' && Object.keys(out.board.placed).length === 0) {
    if (parentOf(out) && speciesOf(out)) out = { ...out, board: g3cBoard(out, 0) }
  }
  // G7.1 opens on a start order that is neither right nor reversed (review w4b-mguided-code B2)
  if (step === 'G7.1' && !out.draft['G7.1'] && !settled(out.answers['G7.1'])) {
    const list = seriesOf(out)
    if (list) {
      const start = g71Start(list)
      // the board opens on the top card's species with its finished fill (the G4-onward rule below fills it), so the
      // head, the dock and the strip name the same molecule as the rail's first card (steps-g4-g7.md §7.0; PM item 7)
      out = { ...out, species: start[0] ?? out.species, board: start[0] && start[0] !== out.species ? { ...out.board, placed: {}, owner: {}, marks: [], selected: null } : out.board, draft: { ...out.draft, 'G7.1': { kind: 'ranking', groups: start.map((k) => [k]) } } }
    }
  }
  // G4 onward reads the checked fill
  if (groupOf(step) !== 'G1' && step !== 'G2' && step !== 'G3' && !step.startsWith('G3c')) {
    const sp = speciesOf(out)
    if (sp && !assessFill(sp, orderFor(sp), out.board.placed).complete) out = withFill(out)
  }
  return out
}

/** Whether the current group is done: every sub-step of it settled (G4.1: every filled level sorted). */
export function groupDone(s: State): boolean {
  if (!s.step) return false
  if (s.move > 0 || worked(s)) return workedDone(s)
  const g = groupOf(s.step)
  return stepsFor(s).filter((x) => groupOf(x) === g).every((x) => settled(s.answers[x]))
}
/** The worked walk-through on screen, or null. */
export function worked(s: State): Worked | null {
  if (!s.lesson || !s.step) return null
  const w = WORKED[s.lesson]
  return w && stepMode(s, w.at) === 'worked' && groupOf(s.step) === groupOf(w.at) && !settled(s.answers[w.at]) ? w : null
}
/** Every move shown and the prediction committed. */
function workedDone(s: State): boolean {
  const w = s.lesson ? WORKED[s.lesson] : undefined
  if (!w) return true
  return s.move >= w.lines.length && (!w.predict || !!s.predictions.worked?.committed)
}

/** Every sub-step of a worked group taken as the app's (the student saw each move). */
function finishWorked(s: State): State {
  const w = WORKED[s.lesson!]!
  let out = s
  for (const x of stepsFor(s).filter((x) => groupOf(x) === groupOf(w.at))) if (!settled(out.answers[x])) out = record(out, x, { tries: 0, right: true, answer: null, given: false })
  if (groupOf(w.at) === 'G3' || w.at.startsWith('G3c')) out = withFill(out)
  for (const x of stepsFor(s).filter((x) => groupOf(x) === groupOf(w.at))) out = settlePredictions(out, x)
  return { ...out, move: 0 }
}

function guidedNext(s: State): State {
  if (!s.lesson) return s
  // F2-4's worked move 1 (W4): the app's electron, then its line's Next opens the student's move
  const f24 = f24Part(s)
  if (f24 === 'move1') {
    const out = addElectron(s, 'sigma1s', 'app')
    return { ...out, move: 1, board: { ...out.board, bank: Math.max(0, out.board.bank - 1) } }
  }
  // move counts only the line (groupDone reads any move above 0 as a worked walk-through's)
  if (f24 === 'line') return { ...s, move: 0 }
  if (openPrediction(s)) return s
  // a prediction entry (PR-O2-LEWIS) with nothing else to run
  if (s.entry?.startsWith('item:') && !speciesOf(s)) return guidedNextEntry(endEntry(s))
  // ---- M-EXTRAS: an X1 molecule whose HOMO and LUMO screen has closed ends its entry
  if (s.lesson === 'X1' && frontierOf(s) && !s.step && !s.screen && pickDone(s)) return guidedNextEntry(endEntry(s))
  // ---- end M-EXTRAS
  const w = worked(s)
  if (w) {
    if (s.move < w.lines.length) return { ...s, move: s.move + 1 }
    if (w.predict && !s.predictions.worked?.committed) return s
    return advanceGroup(finishWorked(s))
  }
  if (!groupDone(s)) return s
  return advanceGroup(s)
}

function advanceGroup(s: State): State {
  const list = stepsFor(s)
  const g = s.step ? groupOf(s.step) : null
  const nextStep = list.find((x, i) => i > list.indexOf(s.step!) && groupOf(x) !== g && !settled(s.answers[x]))
  if (nextStep) return enterStep({ ...s, step: nextStep, move: 0, predictions: omit(s.predictions, 'worked') })
  // ---- M-EXTRAS: an X1 molecule's steps are done: its HOMO and LUMO are asked on its own diagram (ladder X1)
  // (a refresher from another lesson, which X1's pool does not hold, ends as usual: no HOMO or LUMO of its own here)
  if (s.lesson === 'X1' && frontierOf(s) && !pickDone(s)) return openScreen(s, 'X1-pick')
  // ---- end M-EXTRAS
  // a series: the next member runs G1 to G6 on its own species (ladder L13)
  const series = seriesOf(s)
  if (series && (s.member ?? 0) < series.length - 1) {
    const member = (s.member ?? 0) + 1
    const memberSolved = { ...s.answers }
    return firstStep({ ...s, member, species: moKey(series[member]!), answers: keepSeries(memberSolved), board: EMPTY_BOARD, step: null, lastWrong: {}, hints: {} })
  }
  return guidedNextEntry(endEntry(s))
}
/** A series keeps its members' bond orders for the G7 cards; each member's own answers start fresh. */
const keepSeries = (_a: State['answers']): State['answers'] => ({})

/** The first step a fresh species or member opens on. */
function firstStep(s: State): State {
  const list = stepsFor(s)
  return enterStep({ ...s, step: list[0] ?? null, move: 0 })
}

// ---- the ladder (ladder §2.3, §2.4)

/** The subject a finished entry reports to the coverage predicates (flow.ts `Subject`). */
function subjectOf(s: State): Subject | null {
  const series = seriesOf(s)
  if (series) return { kind: 'series', list: series }
  const sp = speciesOf(s)
  if (sp) {
    if (s.lesson === 'L12' && sp.charge !== 0) return { kind: 'change', parent: parentOf(s)!, delta: sp.charge < 0 ? 1 : -1 }
    return { kind: 'species', s: sp, spiral: s.queue.some((q) => q.entry === s.entry) || LESSONS[s.lesson!].pools.spiral.includes(s.entry ?? '') }
  }
  if (s.entry?.startsWith('item:')) return { kind: 'item', item: s.entry.slice(5) }
  return null
}

/** A clean try (ladder §2.3): the lesson's clean steps that ran on this entry, right on the first try, no hint. */
export function cleanTry(s: State): boolean {
  if (!s.lesson) return false
  const l = LESSONS[s.lesson]
  // ---- M-EXTRAS: an extra's clean try is its asks (ladder X1: the HOMO and LUMO picks; X2: every part of the pass),
  // right on the first try; a Next part (a worked move, the fill the app makes) holds no try
  if (s.lesson === 'X1' || s.lesson === 'X2') {
    const recs = Object.entries(s.answers).filter(([k, r]) => k.startsWith('item:') && !(r.tries === 0 && r.right && !r.given)).map(([, r]) => r)
    return recs.length > 0 && recs.every((r) => r.right && !r.given && r.tries === 1)
  }
  // ---- end M-EXTRAS
  // an item entry: every item record right on the first try (review w4b-mguided-code B1)
  if (!speciesOf(s) && !seriesOf(s)) {
    const recs = Object.entries(s.answers).filter(([k]) => k.startsWith('item:')).map(([, r]) => r)
    return l.clean.items && recs.length > 0 && recs.every((r) => r.right && !r.given && r.tries === 1)
  }
  const asked = l.clean.steps.filter((x) => s.answers[x] && s.answers[x]!.tries > 0)
  if (asked.length === 0) return false
  return asked.every((x) => s.answers[x]!.right && !s.answers[x]!.given && s.answers[x]!.tries === 1 && !(s.hints[x] ?? 0))
}
/** A handed-over answer on a clean step: the entry comes back after 3 others (A-25). */
function gaveNew(s: State): boolean {
  const l = LESSONS[s.lesson!]
  return l.clean.steps.some((x) => s.answers[x]?.given)
}

function endEntry(s: State): State {
  const lesson = s.lesson!
  const l = LESSONS[lesson]
  const set = s.set ?? 'main'
  const lad = here(s)
  let out = s
  const subject = subjectOf(s)
  // an item no judge took (a foundations screen not built here) neither adds to the streak nor resets it, and
  // covers nothing (review w4b-mguided-code B1); PR-O2-LEWIS's warm-up is a prediction's lead-in, never gated
  const untouched = (!speciesOf(s) && !seriesOf(s) && Object.keys(s.answers).length === 0) || s.entry === 'item:PR-O2-LEWIS'
  const coverage = subject && !untouched && !refresherRunning(s) ? [...new Set([...lad.coverage, ...l.coverage.filter((k) => k.test(subject)).map((k) => k.id)])] : lad.coverage
  let streak = lad.streak
  let queue = s.queue.map((q) => ({ ...q, after: q.after - 1 }))
  // L10's gate is one pass, faded O2 included (ladder L10 gate): its streak runs in both phases
  const counted = lad.phase === 'independent' || (lesson === 'L10' && lad.phase === 'faded')
  // an item in a lesson whose clean try is its steps (L7's hold item) covers its kind and leaves the streak alone
  const neutralItem = !speciesOf(s) && !seriesOf(s) && !l.clean.items
  // a refresher from another lesson neither adds to this lesson's streak nor resets it
  if (counted && s.entry && !untouched && !neutralItem && !refresherRunning(s)) {
    const clean = cleanTry(s)
    const isSpiral = subject?.kind === 'species' && subject.spiral && !l.pools.independent.includes(s.entry)
    if (!isSpiral) {
      if (clean) streak = { count: streak.count + 1, on: [...streak.on, s.entry] }
      else {
        streak = { count: 0, on: [] }
        queue = [...queue, { entry: s.entry, after: gaveNew(s) ? RETURN_AFTER.thirdMiss : RETURN_AFTER.firstTryMissOrHint }]
        // L10's gate is one pass that starts at O2 (faded): after a reset O2 comes back first (review r2 N1)
        if (lesson === 'L10' && s.entry !== 'o2' && !queue.some((q) => q.entry === 'o2')) queue = [{ entry: 'o2', after: 0 }, ...queue]
      }
    }
  }
  const known = lad.known || gateClosed(s, lesson, streak, coverage)
  out = { ...out, ladder: { ...out.ladder, [set]: { ...lad, streak, coverage, known } }, queue }
  if (known && !lad.known) out = markSolved(out, [lesson])
  // a "practice again" lesson leaves the list once its gate closes again (ladder §2.4)
  if (known && !lad.known && out.refresher.again.includes(lesson)) out = { ...out, refresher: { ...out.refresher, again: out.refresher.again.filter((x) => x !== lesson) } }
  return refresherAfter(out, s)
}

/** The pool entries of a phase. */
const poolOf = (s: State, ph: Phase): readonly string[] => {
  const l = LESSONS[s.lesson!]
  const set = l.sets?.find((x) => x.id === s.set)
  return (set ? set.pools : l.pools)[ph]
}

/** Open an entry: fresh answers and board; a species opens its first step, a prediction entry waits for its pick. */
function openEntry(s: State, entry: string): State {
  const series = entry.startsWith('series:') ? entry.slice(7).split(',') : null
  const species = series ? series[0]! : entry.includes(':') ? null : entry
  // a prediction asked on an earlier entry carries to the entry that reveals it (PR-O2-LEWIS: asked, then O2)
  const carried = PREDICTS.filter((p) => p.lesson === s.lesson && p.on === entry && p.entry !== entry && s.predictions[p.id]?.committed)
  const predictions = Object.fromEntries(carried.map((p) => [p.id, s.predictions[p.id]!]))
  const h = PREDICTS.find((p) => p.lesson === s.lesson && p.entry === entry)
  const masked = [...new Set([...(h?.masks ?? []), ...carried.flatMap((p) => p.masks)])]
  const out: State = { ...s, ...STEP_FRESH, entry, species, member: series ? 0 : null, step: null, board: EMPTY_BOARD, lastWrong: {}, hints: {}, predictions, masked }
  return firstStep(out)
}

function guidedNextEntry(s: State): State {
  if (!s.lesson) return s
  const lad = here(s)
  // the gate closed: the lesson stays on screen for H9 and its done table, with no entry running
  if (lad.known) return { ...s, ...STEP_FRESH, entry: null, species: null, member: null, step: null, board: EMPTY_BOARD, lastWrong: {}, hints: {} }
  // a refresher waits in front of the next species (ladder §2.4); it runs inside this lesson with every step it has
  if (s.refresher.pending && !refresherRunning(s) && lad.phase === 'independent') {
    // a species from the lesson's independent pool, or a series where the pool is all series (L13; review r2)
    const pool = LESSONS[s.refresher.pending].pools.independent.filter((e) => !e.startsWith('item:'))
    const e = pool.find((x) => x !== s.entry) ?? pool[0]
    if (!e) return guidedNextEntry({ ...s, refresher: { ...s.refresher, pending: null } })
    if (e) return openEntry({ ...s, queue: [...s.queue, { entry: `${REFRESHER_MARK}${e}`, after: Infinity }] }, e)
  }
  // a returning entry whose wait is over comes first, never the one just run (D-0034)
  const due = s.queue.find((q) => q.after <= 0 && q.entry !== s.entry && !q.entry.startsWith(REFRESHER_MARK))
  if (due && lad.phase === 'independent') return openEntry({ ...s, queue: s.queue.filter((q) => q !== due) }, due.entry)
  const ph = lad.phase
  if (!ph) return s
  const pool = poolOf(s, ph)
  const i = s.entry ? pool.indexOf(s.entry) : -1
  if (ph !== 'independent') {
    if (i + 1 < pool.length) return openEntry(s, pool[i + 1]!)
    const phases = phasesOf(s.lesson, s.set === 'main' ? undefined : (s.set ?? undefined))
    const nextPh = phases[phases.indexOf(ph) + 1]
    if (!nextPh) return toMap(s)
    return startPhase(s, nextPh)
  }
  // independent: round the pool from its last round entry (not from a spiral or a returning entry run since), skipping
  // the entry just run
  const at = lad.poolAt !== undefined && pool.includes(lad.poolAt) ? pool.indexOf(lad.poolAt) : i
  for (let k = 1; k <= pool.length; k++) {
    const e = pool[(at + k + pool.length) % pool.length]!
    const waiting = s.queue.some((q) => q.entry === e && q.after > 0)
    if ((e !== s.entry && !waiting) || pool.length === 1) return openEntry(roundAt(s, e), e)
  }
  // ---- M-PLAYFIX (M-0038): every other pool entry waits, so the queued entry with the shortest wait comes now; Next
  // never hands back the finished entry, whose end would count again on every press
  const soonest = s.queue.filter((q) => q.entry !== s.entry && !q.entry.startsWith(REFRESHER_MARK)).sort((a, b) => a.after - b.after)[0]
  if (soonest) return openEntry({ ...s, queue: s.queue.filter((q) => q !== soonest) }, soonest.entry)
  const e = pool[(at + 1 + pool.length) % pool.length]
  return e ? openEntry(roundAt(s, e), e) : s
  // ---- end M-PLAYFIX
}

/** Start a phase: its first entry; the independent phase queues the spiral entries, about 1 in 4 (ladder §2.4). */
function startPhase(s: State, ph: Phase): State {
  const set = s.set ?? 'main'
  const lad = here(s)
  const l = LESSONS[s.lesson!]
  const spiral = ph === 'independent' ? l.pools.spiral.map((entry, k) => ({ entry, after: 4 * (k + 1) - 1 })) : []
  const out: State = { ...s, ladder: { ...s.ladder, [set]: { ...lad, phase: ph } }, queue: [...s.queue, ...spiral] }
  const first = poolOf(out, ph)[0]
  return first ? openEntry(ph === 'independent' ? roundAt(out, first) : out, first) : out
}
/** The independent round's place: the pool entry it opens now. */
function roundAt(s: State, entry: string): State {
  const set = s.set ?? 'main'
  return { ...s, ladder: { ...s.ladder, [set]: { ...here(s), poolAt: entry } } }
}

function guidedTestOut(s: State, lesson: LessonId): State {
  const at = goTo(s, lesson, null)
  // ---- M-PLAYFIX (M-0037): L10's gate is one pass of O2 and the three compare items (ladder L10 gate), and O2 runs as
  // its faded phase (PM S-6), so its test-out (and Practice again) opens O2 first in the independent phase, as P3 gives
  // L10 "O2 and the compare items" (ladder §5). No warm-up prediction: that is the lesson's teaching lead-in. The round
  // then starts at the pool's first entry.
  if (lesson === 'L10') return openEntry({ ...at, ladder: { main: { ...here(at), phase: 'independent' } } }, 'o2')
  // ---- end M-PLAYFIX
  return startPhase({ ...at, ladder: { main: { ...here(at), phase: null } } }, 'independent')
}

// ---- G4.1, G5.1 and hints

/** G4.1: a drop is judged on its own; the third miss on one level moves it into its box (steps-g4-g7.md §4.1). */
function guidedSort(s: State, level: LevelId, tally: 'bonding' | 'antibonding'): State {
  const sp = speciesOf(s)
  if (!sp || s.step !== 'G4.1' || stepMode(s, 'G4.1') !== 'asked') return s
  if (!fill(sp).tally.some((t) => t.level === level && t.n > 0)) return s
  const rec = s.answers['G4.1'] ?? { tries: 0, right: false, answer: { kind: 'sort', sort: {} }, given: false, parts: {} }
  const p = rec.parts?.[level]
  if (p && (p.right || p.tries >= 3)) return s
  const c = checkSort(sp, level, tally)
  // a level has two boxes, so every miss on it is the same drop: each counts (wrong-ideas.md §1.4, three misses per level)
  const tries = (p?.tries ?? 0) + 1
  const placed = c.right || tries >= 3
  const sort = rec.answer?.kind === 'sort' ? rec.answer.sort : {}
  const right = !!levelParts(level).star ? 'antibonding' : 'bonding'
  const newSort = placed ? { ...sort, [level]: right } : sort
  const parts = { ...(rec.parts ?? {}), [level]: { tries, right: c.right } }
  const filled = fill(sp).tally.filter((t) => t.n > 0).map((t) => t.level)
  const all = filled.every((x) => newSort[x])
  const allClean = filled.every((x) => parts[x]?.right && parts[x]!.tries === 1)
  const anyGiven = filled.some((x) => parts[x] && !parts[x]!.right && parts[x]!.tries >= 3)
  let out = record(s, 'G4.1', { tries: allClean ? 1 : Math.max(2, rec.tries), right: all && !anyGiven, answer: { kind: 'sort', sort: newSort }, given: all && anyGiven, parts })
  const key = `G4.1:${level}`
  out = { ...out, lastWrong: c.right ? omit(out.lastWrong, key) : { ...out.lastWrong, [key]: { kind: 'choice', value: tally } } }
  return all ? advanceInGroup(out) : out
}

/** G5.1: mark or unmark one electron (a tap on an empty spot or a paired-up spot is the board's nudge). */
function guidedMark(s: State, mark: UnpairedMark): State {
  if (s.step !== 'G5.1' || settled(s.answers['G5.1'])) return s
  const n = s.board.placed[mark.key]?.length ?? 0
  if (n <= (mark.spot === 'left' ? 0 : 1)) return s
  const has = s.board.marks.some((m) => m.key === mark.key && m.spot === mark.spot)
  const marks = has ? s.board.marks.filter((m) => !(m.key === mark.key && m.spot === mark.spot)) : [...s.board.marks, mark]
  return { ...s, board: { ...s.board, marks } }
}

/** A hint (ladder §2.2): it costs the clean try. On G3 it lights the orbital the engine's next move uses, which is
 *  always a move the board accepts (`nextMove`); the panel words it (w.g3.hint1, then w.g3.hint2). */
function guidedHint(s: State, ask: Ask): State {
  const key = askKey(ask)
  if (!('step' in ask) || ask.step !== s.step || settled(s.answers[key])) return s
  const used = (s.hints[key] ?? 0) + 1
  let out: State = { ...s, hints: { ...s.hints, [key]: used } }
  const sp = speciesOf(s)
  if (sp && (ask.step === 'G3' || ask.step === 'G3c.move')) {
    const m = nextMove(sp, orderFor(sp), s.board.placed)
    const k = m ? ('add' in m ? m.add : 'remove' in m ? m.remove : m.move.to) : null
    if (k && used >= 2) out = setView(out, { highlight: levelOfOrbital(k) })
  }
  return out
}

/** The hint's orbital on G3 (for the panel's second hint line), or null. */
export function hintOrbital(s: State): OrbitalKey | null {
  const sp = speciesOf(s)
  if (!sp) return null
  const m = nextMove(sp, orderFor(sp), s.board.placed)
  return m ? ('add' in m ? m.add : 'remove' in m ? m.remove : m.move.to) : null
}

/** Pick and commit the worked example's prediction in one tap (ladder §2.2: "the pick commits on one tap"). */
export function predictWorked(s: State, pick: string): State {
  return commitPrediction(predict(s, 'worked', pick), 'worked')
}
/** Commit the open prediction hook's pick; its masks stay until the reveal. */
export function commitHook(s: State, pick: string): State {
  const h = openPrediction(s)
  if (!h) return s
  return commitPrediction(predict(s, h.id, pick), h.id)
}

/** Open a lesson on its first phase's first entry (the lesson map's Start; W5's map calls the same). */
export function openLesson(s: State, lesson: LessonId, set = 'main'): State {
  // M-GUIDED hand-off W3: a foundation lesson opens on its first screen (L0 on its first set still to learn)
  if (FOUND_LESSONS.includes(lesson)) return openFound(s, lesson, set === 'main' && lesson === 'L0' ? undefined : set)
  const at = goTo(s, lesson, null, set)
  const ph = here(at).phase
  return ph ? startPhase({ ...at, ladder: { [set]: { ...here(at), phase: null } } }, ph) : at
}

/** Open one entry in one phase of the lesson on screen (the map's "Practice again", the checks' setup). */
export function openEntryAt(s: State, entry: string, phase: Phase): State {
  const set = s.set ?? 'main'
  return openEntry({ ...s, ladder: { ...s.ladder, [set]: { ...here(s), phase } } }, entry)
}

/** The phase the set on screen runs (the shot place's phase). */
export const phaseOfState = (s: State): Phase | null => here(s).phase
/** A moKey as an engine species, or null. */
export function speciesOfKey(key: string): MoSpecies | null {
  const p = parseMoKey(key)
  return p.ok ? p.s : null
}

/** Electrons on a board. */
export const placedCount = (f: Fill): number => Object.values(f).reduce((n, e) => n + (e?.length ?? 0), 0)
/** The level whose count differs between two boards that differ by one electron, or null. */
export function changedLevel(a: Fill, b: Fill): LevelId | null {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<OrbitalKey>
  for (const k of keys) if ((a[k]?.length ?? 0) !== (b[k]?.length ?? 0)) return levelOfOrbital(k)
  return null
}

/** Each lesson's gate (ladder §2.3): the streak and every coverage kind in the independent phase; L10 one pass of O2
 *  and the three compare items with no miss between (ladder L10); L14 3 clean runs of 5 with L1 to L13 known first. */
function gateClosed(s: State, lesson: LessonId, streak: SetLadder['streak'], coverage: readonly string[]): boolean {
  const l = LESSONS[lesson]
  const covered = l.coverage.every((k) => coverage.includes(k.id))
  if (lesson === 'L10') return ['o2', 'item:agree-N2', 'item:agree-F2', 'item:agree-O2'].every((e) => streak.on.includes(e))
  if (here(s).phase !== 'independent') return false
  // a "practice again" lesson reopens at 2 clean tries (ladder §2.4)
  if (s.refresher.again.includes(lesson)) return streak.count >= REFRESHER.reopenStreak
  if (lesson === 'L14') {
    const before = LESSON_IDS.filter((x) => x !== 'L0' && x !== 'L14' && x !== 'X1' && x !== 'X2')
    return before.every((x) => s.solved.includes(x)) && streak.count >= l.streak * L14_RUN && covered
  }
  return streak.count >= l.streak && covered
}
/** L14 runs in runs of 5 (ladder L14); 3 clean runs in a row are 15 clean entries in a row. */
export const L14_RUN = 5

/** G6's tray, one fixed order for every species (steps-g4-g7.md §6.2): each starred chip before its partner, so
 *  read left to right it is never a right configuration of 2 or more terms. */
export const G6_TRAY: readonly LevelId[] = ['sigma1s-star', 'sigma1s', 'sigma2s-star', 'sigma2s', 'pi2p-star', 'pi2p', 'sigma2p-star', 'sigma2p']

/** G7.1's start order (steps-g4-g7.md §7.1): never the right order and never its reverse; a pair starts reversed. */
export function g71Start(list: readonly MoSpecies[]): string[] {
  const keys = list.map(moKey)
  const right = (o: string[]) => checkRanking(list, 'bond-order', o.map((k) => [k])).right
  if (keys.length === 2) return right(keys) ? [...keys].reverse() : keys
  const perms = (a: string[]): string[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])))
  return perms(keys).find((o) => !right(o) && !right([...o].reverse())) ?? keys
}

/** G5 faded: every filled level right or handed over on its third miss (review w4b-mguided-code M5). */
export function levelsDone(s: State): boolean {
  const sp = speciesOf(s)
  if (!sp) return false
  const rec = s.answers['G5.1']
  return fill(sp).tally.filter((x) => x.n > 0).every((x) => rec?.parts?.[x.level]?.right || (rec?.parts?.[x.level]?.tries ?? 0) >= 3)
}

// ---------------------------------------------------------------------------------------------
// M-DIAG (W4b): the board moves, undo, clear and fill for me (board-and-sim.md §3.2 to §3.5, §3.8; steps-g1-g3.md §5.4;
// RULINGS X-M11). The engine sets spin (src/chem/mo.ts addElectron); these rules decide when a move is allowed and
// what the store holds. A refused move returns the same state object, so the board can tell a refusal by identity.
// Who opens G3 (M-GUIDED's `next`) sets `board.bank` to the electrons the student places and puts app-given electrons
// on with `addElectron(s, key, 'app')`, which takes no ball and leaves no undo step.

/** The species' diagram order, or null with no species on screen. */
function orderOn(s: State): MoOrder | null {
  if (!s.species) return null
  const p = parseMoKey(s.species)
  return p.ok ? orderFor(p.s) : null
}
/** Student moves are allowed in the fill steps and in free build (board-and-sim.md §3.8's input map). */
// F2-4's app move and its line hold the board until the student's move opens (W4)
// W6-L06: a guided board judged right is done; Clear and a removal leave it as it is (free build is never judged)
const boardOpen = (s: State) => s.mode === 'build' || (s.step === 'G3' && f24Part(s) !== 'move1' && f24Part(s) !== 'line' && !settled(s.answers.G3)) || (s.step === 'G3c.move' && !settled(s.answers['G3c.move']))
/** The board before a student move, for Undo. */
const remember = (s: State) => [...s.history, { board: s.board, atom: s.atom }]
/** One orbital's spins written again after an electron leaves: one left points up at the left spot (§3.3). */
const respin = (n: number): readonly Spin[] => (n === 0 ? [] : n === 1 ? ['up'] : ['up', 'down'])

/** Place one electron in an orbital (tap, drop or Enter; DS §4.2). A third electron is refused (I-09); a student
 *  electron needs a ball in the bank; an app-given one (`who` 'app') takes none and leaves no undo step. */
export function addElectron(s: State, key: OrbitalKey, who: Who = 'student'): State {
  const order = orderOn(s)
  if (!order) return s
  if (who === 'student' && (!boardOpen(s) || s.board.bank <= 0 || !g3cTakes(s, +1, key))) return s
  const op = engineAdd(s.board.placed, order, key)
  if (!op.ok) return s
  const owner = { ...s.board.owner, [key]: [...(s.board.owner[key] ?? []), who] }
  if (who === 'app') return { ...s, board: { ...s.board, placed: op.fill, owner } }
  return { ...s, history: remember(s), board: { ...s.board, placed: op.fill, owner, selected: key, bank: s.board.bank - 1 } }
}

/** G3c's one move (steps-g1-g3.md §5.10, DEMO-FIX 1): a cation's electrons come off until the count matches the ion,
 *  an anion's go on until it matches; a move the other way is refused (Undo puts a removal back), and so is a removal
 *  once the count already matches. An anion's added electron can come back off. Every other step takes any move. */
function g3cTakes(s: State, d: 1 | -1, key: OrbitalKey): boolean {
  if (s.step !== 'G3c.move') return true
  const base = g3cBase(s)
  const ch = changesOf(s)
  if (!base || !ch) return true
  // the worked walk-through is the app's to show (DEMO-FIX review should-fix 1)
  if (stepMode(s, 'G3c.move') === 'worked') return false
  const now = countsOf(s.board.placed)
  const lv = levelOfOrbital(key)
  const after = { ...now, [lv]: (now[lv] ?? 0) + d }
  // off the chain (a wrong move): only the move that puts the board back where the try started (review B1)
  if (!sameCounts(countsOf(s.board.placed), base)) return sameCounts(after, base)
  // on the chain: one move the ion's way, from where the try starts (review B2: every judged move starts there)
  return d === ch[0]!.delta
}
/** G3c's try starts here: the parent's fill after the electrons already settled (right or handed over). */
export function g3cBase(s: State): Record<string, number> | null {
  const ch = changesOf(s)
  if (s.step !== 'G3c.move' || !ch) return null
  const k = g3cIndex(s)
  return countsOf(fill(ch[k]?.from ?? speciesOf(s)!).fill)
}
/** The board is off G3c's chain: a wrong move waits to be put back or undone (the cue goes to Undo). */
export function g3cOff(s: State): boolean {
  const base = g3cBase(s)
  return !!base && !settled(s.answers['G3c.move']) && !sameCounts(countsOf(s.board.placed), base)
}
/** Electrons per level (a π pair's two orbitals are one level: which of the pair holds the electron is not the
 *  question), from a fill or a board. */
const countsOf = (f: Partial<Record<string, readonly unknown[]>>): Record<string, number> => {
  const out: Record<string, number> = {}
  for (const [k, e] of Object.entries(f)) if ((e?.length ?? 0) > 0) out[levelOfOrbital(k as OrbitalKey)] = (out[levelOfOrbital(k as OrbitalKey)] ?? 0) + e!.length
  return out
}
const sameCounts = (a: Record<string, number>, b: Record<string, number>): boolean => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...keys].every((k) => (a[k] ?? 0) === (b[k] ?? 0))
}

/** G3c's board with `k` electrons settled: the chain's fill there; a cation's electrons the student's (they come off),
 *  an anion's the app's with the rest to add in the bank; the worked walk-through's all the app's. */
function g3cBoard(s: State, k: number): Board {
  const ch = changesOf(s)!
  const f = fill(ch[k]?.from ?? speciesOf(s)!).fill
  const removal = ch[0]!.delta < 0
  const who: Who = removal && stepMode(s, 'G3c.move') !== 'worked' ? 'student' : 'app'
  return { ...s.board, placed: f, owner: Object.fromEntries(Object.entries(f).map(([key, e]) => [key, e!.map(() => who)])), marks: [], selected: null, bank: removal ? k : ch.length - k }
}

/** The board with the most recent student electron of `key` taken off, or null when it holds none. */
function takeStudent(b: Board, key: OrbitalKey): Board | null {
  const who = b.owner[key] ?? []
  const i = who.lastIndexOf('student')
  if (i < 0) return null
  const left = who.filter((_, j) => j !== i)
  return { ...b, placed: { ...b.placed, [key]: respin(left.length) }, owner: { ...b.owner, [key]: left } }
}

/** Take one student electron off an orbital back to the bank (the most recent one). An orbital with no student
 *  electron changes nothing: the board plays the nudge, and the app-given toast where app electrons sit (§3.8). */
export function removeElectron(s: State, key: OrbitalKey): State {
  if (!boardOpen(s) || !g3cTakes(s, -1, key)) return s
  const b = takeStudent(s.board, key)
  if (!b) return s
  return { ...s, history: remember(s), board: { ...b, selected: key, bank: b.bank + 1 } }
}

/** Carry a student electron from one orbital to another (G3, G3c.move and free build): one move, one undo step. */
export function moveElectron(s: State, from: OrbitalKey, to: OrbitalKey): State {
  const order = orderOn(s)
  // G3c takes one electron off or on, never a carry between orbitals (review B1: a drag sidestepped the judged move)
  if (!order || from === to || !boardOpen(s) || s.step === 'G3c.move') return s
  const b = takeStudent(s.board, from)
  if (!b) return s
  const op = engineAdd(b.placed, order, to)
  if (!op.ok) return s
  return { ...s, history: remember(s), board: { ...b, placed: op.fill, owner: { ...b.owner, [to]: [...(b.owner[to] ?? []), 'student'] }, selected: to } }
}

/** The orbital the dock's buttons act on (board-and-sim.md §3.8). No undo step. */
export function selectOrbital(s: State, key: OrbitalKey | null): State {
  return s.board.selected === key ? s : { ...s, board: { ...s.board, selected: key } }
}

/** Every student electron back to the bank; app-given ones stay (board-and-sim.md §3.4). One undo step. */
export function clearBoard(s: State): State {
  if (!boardOpen(s)) return s
  // G3c: Clear goes back to where the try starts, the parent's diagram less the moves already settled (review B1)
  if (s.step === 'G3c.move') {
    const base = g3cBase(s)
    if (!base || sameCounts(countsOf(s.board.placed), base) || stepMode(s, 'G3c.move') === 'worked') return s
    return { ...s, history: remember(s), board: g3cBoard(s, g3cIndex(s)) }
  }
  let back = 0
  const placed: Partial<Record<OrbitalKey, readonly Spin[]>> = {}
  const owner: Partial<Record<OrbitalKey, readonly Who[]>> = {}
  for (const [k, spins] of Object.entries(s.board.placed) as [OrbitalKey, readonly Spin[]][]) {
    const app = (s.board.owner[k] ?? []).filter((w) => w === 'app')
    back += spins.length - app.length
    placed[k] = respin(app.length)
    owner[k] = app
  }
  if (back === 0) return s
  return { ...s, history: remember(s), board: { ...s.board, placed, owner, marks: [], bank: s.board.bank + back } }
}

/** The board before the last student move on this step (board-and-sim.md §3.4 Undo). */
export function undo(s: State): State {
  const last = s.history[s.history.length - 1]
  // W6-L06: never past a judged board (a settled step, or a G3c electron already judged; `judged` clears history)
  if (!last || (s.mode !== 'build' && s.step !== null && settled(s.answers[s.step]))) return s
  return { ...s, board: last.board, atom: last.atom, history: s.history.slice(0, -1) }
}

/** The app fills the board with the species' ground state (a filled-in G3, or "Fill for me"; DS §4.8). Every
 *  electron is app-given and the bank is empty. One undo step. */
export function fillForMe(s: State): State {
  if (!s.species) return s
  const p = parseMoKey(s.species)
  if (!p.ok) return s
  const f = engineFill(p.s).fill
  const owner = Object.fromEntries((Object.entries(f) as [OrbitalKey, readonly Spin[]][]).map(([k, v]) => [k, v.map((): Who => 'app')]))
  return { ...s, history: remember(s), board: { ...s.board, placed: f, owner, selected: null, bank: 0, marks: [] } }
}

/** The lesson where a sub-step is the new step (its state N), the one a refresher comes from, or null. */
export function ownerOf(step: SubStep): LessonId | null {
  return LESSON_IDS.find((l) => l !== 'L14' && LESSONS[l].steps[step] === 'N') ?? null
}
/** The refresher (ladder §2.4): a review step of a known lesson missed first try (or with a hint) on 2 of the last 3
 *  species puts one item from that lesson's independent pool in front of the next species; a missed refresher marks
 *  the lesson "practice again", and its gate reopens at 2 clean tries. `after` is the state after endEntry, `s` the
 *  entry as run. */
function refresherAfter(after: State, s: State): State {
  if (!s.lesson || !speciesOf(s)) return after
  const r = after.refresher
  // the refresher entry itself: its lesson's new steps first try, or the lesson goes on the "practice again" list
  if (r.pending && refresherRunning(s)) {
    const owner = r.pending
    const asked = LESSONS[owner].clean.steps.filter((x) => s.answers[x] && s.answers[x]!.tries > 0)
    const clean = asked.every((x) => s.answers[x]!.right && !s.answers[x]!.given && s.answers[x]!.tries === 1 && !(s.hints[x] ?? 0))
    return { ...after, queue: after.queue.filter((q) => !q.entry.startsWith(REFRESHER_MARK)), refresher: { ...r, pending: null, again: clean || r.again.includes(owner) ? r.again : [...r.again, owner] } }
  }
  const l = LESSONS[s.lesson]
  const misses: Partial<Record<LessonId, readonly boolean[]>> = { ...r.misses }
  let pending = r.pending
  for (const step of SUB_STEPS) {
    if (l.steps[step] !== 'R') continue
    const rec = s.answers[step]
    const owner = ownerOf(step)
    if (!rec || rec.tries === 0 || !owner || owner === s.lesson || !s.solved.includes(owner)) continue
    const missed = !rec.right || rec.given || rec.tries > 1 || (s.hints[step] ?? 0) > 0
    // one mark per species and lesson: a miss on any of the lesson's steps counts
    const seen = misses[owner] ?? []
    const last = (misses as Record<string, boolean[] | undefined>)[`${owner}@${s.entry}`]
    if (last) continue
    ;(misses as Record<string, boolean[]>)[`${owner}@${s.entry}`] = [missed]
    misses[owner] = [...seen, missed].slice(-REFRESHER.of)
  }
  for (const k of Object.keys(misses)) if (k.includes('@')) delete (misses as Record<string, unknown>)[k]
  if (!pending) for (const [owner, m] of Object.entries(misses) as [LessonId, readonly boolean[]][]) if (m.filter(Boolean).length >= REFRESHER.misses) {
    pending = owner
    misses[owner] = []
    break
  }
  return { ...after, refresher: { ...r, misses, pending } }
}

/** The queue holds this marker while a refresher entry runs (State has no field of its own for it). */
const REFRESHER_MARK = 'refresher:'
const refresherRunning = (s: State): boolean => s.queue.some((q) => q.entry === `${REFRESHER_MARK}${s.entry}`)
/** L3's worked H2 fill (foundations.md F2-4; M-GUIDED hand-off W4): 'move1' before the app's move (Next puts H2's
 *  first electron in σ1s, pointing up), 'line' while that move's line shows with Next, then 'fill' (the student's
 *  second electron, which M-FOUND's panel asks), or null away from F2-4. */
export function f24Part(s: State): 'move1' | 'line' | 'fill' | null {
  if (!f24Fill(s)) return null
  const app = (s.board.owner.sigma1s ?? []).includes('app')
  if (!app) return placedCount(s.board.placed) === 0 ? 'move1' : 'fill'
  return s.move === 1 ? 'line' : 'fill'
}

/** The lesson the entry on screen is a refresher from, or null (the panel's why line, learning review r2 m1). */
export const refresherOf = (s: State): LessonId | null => (refresherRunning(s) ? s.refresher.pending : null)

// =============================================================================================
// M-FOUND (W4b): the foundations screens (plan A-ladder/foundations.md §4; ladder.md L0 to L3, L6): which screens an
// entry runs, each screen's parts (a worked move, an ask, an act such as "Flip the sign", or a Next), the item and
// screen judges (the engine judges, MD4), L0's atom boxes, and the item ladder of L0, L1, L2 and L6 (ladder §2.3: the
// streak, coverage with each item's variant, L0's three sets, L2's rounds). M-GUIDED's `judge` reads `ITEM_JUDGES`;
// FOUND_JUDGES holds the same shape for every foundations item and for L4's F2-6, L7's hold item and L10's compare
// items, so the merge adds them to it (`Object.assign(ITEM_JUDGES, FOUND_JUDGES)`).
// (M-FOUND's imports sit with the others at the top of the file)

/** A judge's verdict: the engine's ideas, the number of choices (the answer comes on try min(3, k − 1)), `last` for a
 *  first-pick-final ask (1), and `parts` for an answer judged piece by piece (a label drop). */
export type FoundVerdict = { right: boolean; ideas: readonly FoundIdea[]; choices?: number; last?: number; parts?: Readonly<Record<string, boolean>> }
export type FoundJudge = (s: State, ask: Ask, value: Answer) => FoundVerdict | null

/** The lessons whose ladder runs here (their entries are items and screens, ladder L0, L1, L2, L6). */
export const FOUND_LESSONS: readonly LessonId[] = ['L0', 'L1', 'L2', 'L6']
/** L0's sets in the order they run (foundations.md §0.1: (c), (a), (b)). */
export const L0_ORDER = ['boxes', 'valence', 'shapes'] as const

const sp1 = (key: string): FoundSpecies => {
  const p = parseMoKey(key)
  if (!p.ok) throw new Error(`no species ${key}`)
  return p.s
}
const itemOf = (entry: string | null): string => (entry?.startsWith('item:') ? entry.slice(5) : (entry ?? ''))
const atomOfItem = (item: string): FoundAtom | null => {
  const m = /^(?:boxes|valence)-(H|He|Li|Be|B|C|N|O|F|Ne)$/.exec(item)
  return m ? (m[1] as FoundAtom) : null
}
const phaseHere = (s: State): Phase | null => here(s).phase

/** The setup an entry drew (F1-I's signs, F0-3's order, F0-3i's kind, the p-pair picture, F2-I's molecule), kept
 *  in the entry's draft so it lasts the entry and ends with it. */
export function setupOf(s: State): string {
  const d = s.draft.setup
  return d?.kind === 'choice' ? d.value : ''
}

/** The screens an entry runs, in order (foundations.md §0.1). */
export function screensOf(s: State): string[] {
  if (s.mode === 'waves') return ['waves']
  const e = s.entry
  if (!e || !s.lesson) return []
  const item = itemOf(e)
  const ph = phaseHere(s)
  switch (s.lesson) {
    case 'L0':
      if (item.startsWith('boxes-')) return [ph === 'worked' ? 'F0-0' : ph === 'faded' ? 'F0-1' : 'F0-1i']
      if (item.startsWith('valence-')) return [ph === 'faded' ? 'F0-2' : 'F0-4']
      return [item === 'shapes-F0-3' ? 'F0-3' : 'F0-3i']
    case 'L1':
      return [item]
    case 'L2':
      if (e === 'h2') return ['F2-1', 'F2-2', 'F2-3']
      if (e === 'he2') return ['F2-L']
      return ['F2-I']
    case 'L3':
      return e === 'he2' && ph === 'faded' ? ['F2-5'] : []
    case 'L4':
      return e === 'item:F2-6' ? ['F2-6'] : []
    case 'L6':
      return [{ 'p-pair': 'L6-pair', 'p-count-atom': 'L6-count-atom', 'mo-count-six': 'L6-count-six' }[item] ?? item]
    // DEMO-ITEMS: L7's hold item and L10's compare items run as foundations screens inside M-GUIDED's ladder (ladder L7,
    // L10); every other entry of those lessons is a species or PR-O2-LEWIS, which the guided panel runs
    case 'L7':
      return item === 'hold-be2' ? ['L7-hold'] : []
    case 'L10':
      return /^agree-(N2|F2|O2)$/.test(item) ? ['L10-agree'] : []
    // ---- M-EXTRAS
    case 'X1':
    case 'X2':
      return extrasScreens(s)
    // ---- end M-EXTRAS
    default:
      return []
  }
}

/** One part of a screen: a worked move, an ask, an act (a drag that reaches its place, "Flip the sign") or a Next. */
export type FoundPart = { id: string; kind: 'move' | 'ask' | 'act' | 'next'; ask: Ask }

/** A screen's parts in order (foundations.md §4). Item asks carry the entry's item id, so a clean try reads them. */
export function partsOf(s: State, screen: string | null = s.screen): FoundPart[] {
  if (!screen) return []
  const item = itemOf(s.entry)
  const sc = (part: string, kind: FoundPart['kind'] = 'ask'): FoundPart => ({ id: part, kind, ask: { screen, part } })
  const it = (id: string, part?: string): FoundPart => ({ id: part ?? id, kind: 'ask', ask: part ? { item: id, part } : { item: id } })
  switch (screen) {
    case 'F0-0':
      return [sc('moves', 'move'), sc('pick')]
    case 'F0-1':
    case 'F0-1i':
    case 'F0-2':
    case 'F0-4':
      return [it(item)]
    case 'F0-3':
      return [it(item, 'q1'), it(item, 'q2')]
    case 'F0-3i':
      return [it(item)]
    case 'F1-1':
    case 'F1-4':
      return [sc('pick')]
    case 'F1-2':
      return [sc('drag', 'act'), sc('pick')]
    case 'F1-3':
      return [sc('drag', 'act')]
    case 'F1-5':
      return [sc('flip', 'act'), sc('tap')]
    case 'F1-6':
      return [sc('count'), sc('names', 'next'), sc('sort')]
    case 'F1-I':
      return setupOf(s).startsWith('anti') ? [it('F1-I', 'q1'), it('F1-I', 'q2')] : [it('F1-I', 'q1')]
    case 'F2-1':
      return [sc('s'), sc('ss')]
    case 'F2-2':
      return [sc('q1'), sc('q2')]
    case 'F2-3':
      return [sc('count')]
    case 'F2-L':
      return [sc('count'), sc('labels')]
    case 'F2-I':
      return [it(item)]
    case 'F2-5':
      return [sc('1')]
    case 'F2-6':
      return [it('F2-6', 'h2-b'), it('F2-6', 'h2-a'), it('F2-6', 'he2-b'), it('F2-6', 'he2-a'), it('F2-6', 'rule')]
    case 'F1-P1':
      return [sc('p1'), sc('flip', 'act'), sc('p2')]
    case 'F1-P2':
      return [sc('p1'), sc('flip', 'act'), sc('p2'), sc('z', 'next'), sc('h4', 'next')]
    case 'F1-P3':
      return [sc('a'), sc('a.next', 'next'), sc('b'), sc('b.next', 'next'), sc('c')]
    case 'L6-pair':
      return [it('p-pair')]
    case 'L6-count-atom':
      return [it('p-count-atom')]
    case 'L6-count-six':
      return [it('mo-count-six')]
    // DEMO-ITEMS: the hold item asks Be2^+ first, then Be2 (coach-draft W-MO-71: the Be2^+ card can't help with Be2); a
    // compare item is one pick
    case 'L7-hold':
      return [it('hold-be2', 'be2p'), it('hold-be2', 'be2')]
    case 'L10-agree':
      return [it(item)]
    // ---- M-EXTRAS
    case 'X1-cn':
    case 'X1-pick':
    case 'X2-ozone':
      return extrasParts(s, screen)
    // ---- end M-EXTRAS
    default:
      return []
  }
}

const isSettled = (r: StepRecord | undefined): boolean => !!r && (r.right || r.given)
/** Whether a part is done: a worked move when every move is made, anything else when its record is right or given. */
export function partDone(s: State, p: FoundPart): boolean {
  if (p.kind === 'move') return s.move >= (s.screen === 'F0-0' ? F00_MOVES.length : 0)
  return isSettled(s.answers[askKey(p.ask)])
}
/** The first part not done on the screen, or null when the screen is done. */
export function openPart(s: State): FoundPart | null {
  return partsOf(s).find((p) => !partDone(s, p)) ?? null
}

// ---- L0's boxes (foundations.md F0-0, F0-1, F0-1i)

/** F0-0: the five worked moves on carbon (electron 6 is the student's prediction). */
export const F00_MOVES: readonly AtomBox[] = ['1s', '1s', '2s', '2s', '2p-x']
const spinsOf = (n: number): readonly ('up' | 'down')[] => (n === 0 ? [] : n === 1 ? ['up'] : ['up', 'down'])
/** The boxes an L0 screen opens with: carbon empty (F0-0), nitrogen with 1s and 2s given (F0-1), the atom empty (F0-1i),
 *  oxygen's finished boxes (F0-2). */
export function atomFor(screen: string, el: FoundAtom | null): AtomBoard | null {
  const empty = (a: FoundAtom): AtomBoard => ({ el: a, fill: Object.fromEntries(atomBoxes(a).map((b) => [b, []])), owner: {}, tray: MO_ATOMS[a].z })
  if (screen === 'F0-0') return empty('C')
  if (screen === 'F0-1') {
    const b = empty('N')
    return { ...b, fill: { ...b.fill, '1s': spinsOf(2), '2s': spinsOf(2) }, owner: { '1s': ['app', 'app'], '2s': ['app', 'app'] }, tray: 3 }
  }
  if (screen === 'F0-1i' && el) return empty(el)
  if (screen === 'F0-2') {
    const f = atomGroundFill('O')
    return { el: 'O', fill: f, owner: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, (v ?? []).map((): Who => 'app')])), tray: 0 }
  }
  return null
}
/** The configuration line in the draft's notation (`1s^2 2s^2 2p^4`); a subshell with nothing in it is left out. */
export function atomLine(f: AtomFill): string {
  const n = (b: AtomBox) => f[b]?.length ?? 0
  const terms: [string, number][] = [['1s', n('1s')], ['2s', n('2s')], ['2p', n('2p-x') + n('2p-y') + n('2p-z')]]
  return terms.filter(([, k]) => k > 0).map(([l, k]) => `${l}^${k}`).join(' ')
}
const atomOpen = (s: State) => !!s.atom && (s.screen === 'F0-1' || s.screen === 'F0-1i') && !isSettled(s.answers[askKey({ item: itemOf(s.entry) })])

function putAtom(a: AtomBoard, box: AtomBox, who: Who): AtomBoard | null {
  const n = a.fill[box]?.length ?? 0
  if (!atomBoxes(a.el).includes(box) || n >= 2 || a.tray <= 0) return null
  return { ...a, fill: { ...a.fill, [box]: spinsOf(n + 1) }, owner: { ...a.owner, [box]: [...(a.owner[box] ?? []), who] }, tray: a.tray - 1 }
}

/** L0: put a tray electron in an atom box (foundations.md F0-1). The first in a box points up, the second down; a
 *  third is refused. The app's electrons (`who` 'app', F0-0's moves) take a tray electron too and leave no undo step. */
export function placeAtomElectron(s: State, box: AtomBox, who: Who = 'student'): State {
  if (!s.atom) return s
  if (who === 'student' && !atomOpen(s)) return s
  const a = putAtom(s.atom, box, who)
  if (!a) return s
  return who === 'app' ? { ...s, atom: a } : { ...s, history: remember(s), atom: a }
}
/** L0: take a student electron out of an atom box back to the tray. An app-given one stays (the box nudges). */
export function removeAtomElectron(s: State, box: AtomBox): State {
  if (!s.atom || !atomOpen(s)) return s
  const who = s.atom.owner[box] ?? []
  const i = who.lastIndexOf('student')
  if (i < 0) return s
  const left = who.filter((_, j) => j !== i)
  return { ...s, history: remember(s), atom: { ...s.atom, fill: { ...s.atom.fill, [box]: spinsOf(left.length) }, owner: { ...s.atom.owner, [box]: left }, tray: s.atom.tray + 1 } }
}

// ---- the judges

const pickOf = (v: Answer): string | null => (v.kind === 'choice' ? v.value : null)
const numOf = (v: Answer): number | null => (v.kind === 'number' && Number.isFinite(v.value) ? v.value : null)
const RIGHT_V: FoundVerdict = { right: true, ideas: [] }
const picked = (right: boolean, ideas: readonly FoundIdea[] = [], extra: Partial<FoundVerdict> = {}): FoundVerdict => ({ right, ideas: right ? [] : ideas, ...extra })
const ideasOf = (c: FoundCheck): readonly FoundIdea[] => (c.right ? [] : c.ideas)
const ofCheck = (c: FoundCheck | { right: boolean; ideas: readonly FoundIdea[] }, extra: Partial<FoundVerdict> = {}): FoundVerdict => ({ right: c.right, ideas: c.right ? [] : 'ideas' in c ? c.ideas : [], ...extra })
const partOf = (a: Ask): string => ('part' in a && a.part) || ''

/** F1-P1, F1-P2, F1-P3 and the p-pair picture as engine orbital pairs (S19, S20; the bond runs along x). */
export type PPair = 'end-same' | 'end-flip' | 'side-same' | 'side-flip' | 'none'
export const P_PAIRS: Readonly<Record<PPair, readonly [AoPick, AoPick]>> = {
  'end-same': [{ ao: 'px', phase: 1 }, { ao: 'px', phase: 1 }],
  'end-flip': [{ ao: 'px', phase: 1 }, { ao: 'px', phase: -1 }],
  'side-same': [{ ao: 'py', phase: 1 }, { ao: 'py', phase: 1 }],
  'side-flip': [{ ao: 'py', phase: 1 }, { ao: 'py', phase: -1 }],
  none: [{ ao: 'px', phase: 1 }, { ao: 'py', phase: 1 }],
}
/** Which pair each F1-P prediction shows. */
export function pairOf(screen: string, part: string, setup = ''): PPair {
  if (screen === 'F1-P1') return part === 'p1' ? 'end-same' : 'end-flip'
  if (screen === 'F1-P2') return part === 'p1' ? 'side-same' : 'side-flip'
  if (screen === 'F1-P3') return part === 'a' ? 'end-same' : part === 'b' ? 'none' : 'side-flip'
  return (setup in P_PAIRS ? setup : 'end-same') as PPair
}
/** The three-way F1-P answer (bonding, antibonding, none) for a pair. */
export function pAnswer(pair: PPair): 'bonding' | 'antibonding' | 'none' {
  const c = foundCombine(...P_PAIRS[pair])
  return c === 'none' ? 'none' : c.endsWith('-star') ? 'antibonding' : 'bonding'
}
/** The five-way p-pair answer (ladder L6 independent: σ2p, σ*2p, π2p, π*2p, they don't combine). */
export const pFive = (pair: PPair): string => foundCombine(...P_PAIRS[pair])

const threeWay = (screen: string, part: string) => (_s: State, _a: Ask, v: Answer): FoundVerdict | null => {
  const p = pickOf(v)
  if (p !== 'bonding' && p !== 'antibonding' && p !== 'none') return null
  const pair = pairOf(screen, part)
  const right = pAnswer(pair)
  // the engine's five-way check names the idea; the three-way pick maps onto it
  const as = p === 'none' ? 'none' : pFive(pair) === 'none' ? (p === 'bonding' ? 'sigma' : 'sigma-star') : p === 'bonding' ? pFive(pair).replace('-star', '') : `${pFive(pair).replace('-star', '')}-star`
  const c = checkCombine(...P_PAIRS[pair], as as never)
  return picked(p === right, ideasOf(c), { choices: 3, last: 1 })
}

/** The heights of F2-1 and the targets of the 1s diagram's taps. */
export type Height = 'below' | 'at' | 'above'
const ORBS_1S = ['1s-left', '1s-right', 'sigma1s', 'sigma1s-star'] as const
/** The label-drop judge (F1-6 part 3, F2-L, F2-I label): each label has one right place. */
function labelJudge(right: Readonly<Record<string, string>>): FoundJudge {
  return (_s, _a, v) => {
    if (v.kind !== 'labels') return null
    const entries = Object.entries(v.map)
    if (entries.length !== 1 || !(entries[0]![0] in right)) return null
    const [label, to] = entries[0]!
    // two places per label: its first wrong drop is final (wrong-ideas.md §1.4, recordLabels), so the answer try is 1
    return { right: right[label] === to, ideas: [], last: 1, parts: { [label]: right[label] === to } }
  }
}
/** F1-6 part 3's four labels on the added (bonding) and the flipped (antibonding) picture. */
export const F16_LABELS: Readonly<Record<string, 'added' | 'flipped'>> = { bonding: 'added', anti: 'flipped', node: 'flipped', density: 'added' }
/** F2-L's and F2-I's two labels on the lower and the upper molecular orbital. */
export const F2_LABELS: Readonly<Record<string, 'low' | 'high'>> = { s: 'low', ss: 'high' }

const numberJudge = (f: (n: number) => FoundCheck): FoundJudge => (_s, _a, v) => {
  const n = numOf(v)
  return n === null ? null : ofCheck(f(n))
}

/** The judges, by item or screen id. Each returns null for an answer the ask does not take (a refused move). */
export const FOUND_JUDGES: Record<string, FoundJudge> = {
  'F0-0': (s, _a, v) => {
    const box = pickOf(v) as AtomBox | null
    if (!s.atom || !box || !atomBoxes(s.atom.el).includes(box)) return null
    // the full 1s and 2s boxes nudge and count nothing (foundations.md F0-0)
    if (!box.startsWith('2p')) return null
    return picked((s.atom.fill[box]?.length ?? 0) === 0, ['paired-early'], { last: 1 })
  },
  ...Object.fromEntries(
    (Object.keys(MO_ATOMS) as FoundAtom[]).flatMap((el) => [
      [
        `boxes-${el}`,
        ((s: State, _a: Ask, v: Answer) => {
          if (v.kind !== 'atomFill') return null
          const a = assessAtomFill(el, v.fill)
          if (a.have !== a.need) return null
          return ofCheck({ right: a.complete, ideas: a.ideas })
        }) as FoundJudge,
      ],
      [`valence-${el}`, numberJudge((n) => foundAtomCount(el, n))],
    ]),
  ),
  'shapes-F0-3': (_s, a, v) => {
    const part = partOf(a)
    if (part === 'q1') {
      const p = pickOf(v)
      return p === 'p' || p === 's' || p === 'two-s' ? picked(p === 'p', [], { choices: 3 }) : null
    }
    const n = numOf(v) ?? (pickOf(v) ? Number(pickOf(v)) : null)
    return n === 1 || n === 2 ? ofCheck(checkPCount('one-p', n), { last: 1 }) : null
  },
  'shapes-F0-3i': (s, _a, v) => {
    const kind = setupOf(s).split(':')[0]
    if (kind === 'picture') {
      const p = pickOf(v)
      return p === 'p' || p === 's' || p === 'two-s' ? picked(p === 'p', [], { choices: 3 }) : null
    }
    if (v.kind !== 'taps') return null
    if (kind === 'across') {
      if (v.targets.length !== 2 || new Set(v.targets).size !== 2) return null
      return picked(v.targets.includes('y') && v.targets.includes('z'), [], { choices: 3 })
    }
    if (v.targets.length !== 1) return null
    return picked(v.targets[0] === 'x', [], { choices: 3 })
  },
  'F1-1': (_s, _a, v) => (['taller', 'flat', 'same'].includes(pickOf(v) ?? '') ? picked(pickOf(v) === 'taller', [], { choices: 3, last: 1 }) : null),
  'F1-2': (_s, _a, v) => (['taller', 'flat', 'same'].includes(pickOf(v) ?? '') ? picked(pickOf(v) === 'flat', [], { choices: 3, last: 1 }) : null),
  'F1-4': (_s, _a, v) => {
    const p = pickOf(v)
    return p === 'bigger' || p === 'zero' || p === 'same' ? ofCheck(checkNodeAt({ phase: 'same', answer: p }), { choices: 3, last: 1 }) : null
  },
  'F1-5': (_s, _a, v) => {
    if (v.kind !== 'taps' || v.targets.length !== 1) return null
    const t = v.targets[0] as 'left-nucleus' | 'halfway' | 'right-nucleus' | 'past-right'
    return ['left-nucleus', 'halfway', 'right-nucleus', 'past-right'].includes(t) ? ofCheck(checkNodeAt({ phase: 'opposite', answer: t }), { last: 1 }) : null
  },
  'F1-6': (s, a, v) => {
    const part = partOf(a)
    if (part === 'count') {
      const n = Number(pickOf(v))
      return n === 1 || n === 2 ? ofCheck(checkMoCount(2, n), { last: 1 }) : null
    }
    if (part === 'sort') {
      const out = labelJudge(F16_LABELS)(s, a, v)
      if (!out || out.right) return out
      // "bonding" on the flipped orbital is the node-is-bond idea (W-MO-13)
      const label = Object.keys((v as { map: Record<string, string> }).map)[0]
      return { ...out, ideas: label === 'bonding' ? ideasOf(checkShapeLabel('sigma-star', 'bonding')) : [] }
    }
    return null
  },
  'F1-I': (s, a, v) => {
    const anti = setupOf(s).startsWith('anti')
    if (partOf(a) === 'q2') {
      if (!anti || v.kind !== 'taps' || v.targets.length !== 1) return null
      const t = v.targets[0] as 'left-nucleus' | 'halfway' | 'right-nucleus' | 'past-right'
      return ['left-nucleus', 'halfway', 'right-nucleus', 'past-right'].includes(t) ? ofCheck(checkNodeAt({ phase: 'opposite', answer: t }), { last: 1 }) : null
    }
    const p = pickOf(v)
    if (p !== 'bonding' && p !== 'antibonding') return null
    return ofCheck(checkShapeLabel(anti ? 'sigma-star' : 'sigma', p), { choices: 2, last: 1 })
  },
  'F2-1': (_s, a, v) => {
    const h = pickOf(v) as Height | null
    if (h !== 'below' && h !== 'at' && h !== 'above') return null
    const s1 = partOf(a) === 's'
    // part 1 has three heights (answer on try 2); part 2 has the two σ1s left free (first miss final)
    return ofCheck(checkSplit(s1 ? 'bonding' : 'antibonding', h), { choices: s1 ? 3 : 2 })
  },
  'F2-2': (_s, a, v) => {
    const t = pickOf(v)
    if (!t || !(ORBS_1S as readonly string[]).includes(t)) return null
    const right = partOf(a) === 'q1' ? t === 'sigma1s-star' : t === '1s-left' || t === '1s-right'
    return picked(right, [], { last: 2 })
  },
  'F2-3': numberJudge((n) => foundTotal(sp1('h2'), n)),
  'F2-L': (s, a, v) => (partOf(a) === 'count' ? numberJudge((n) => foundTotal(sp1('he2'), n))(s, a, v) : labelJudge(F2_LABELS)(s, a, v)),
  label: labelJudge(F2_LABELS),
  // first pick final, as coach-draft W-MO-13's F2-I face (review M7)
  'tap-bonding': (_s, _a, v) => {
    const t = pickOf(v)
    return t && (ORBS_1S as readonly string[]).includes(t) ? picked(t === 'sigma1s', [], { last: 1 }) : null
  },
  // F1-6's two-way pick, "1" or "2", first pick final (foundations.md F2-I; review B5)
  'mo-count': (_s, _a, v) => {
    const n = Number(pickOf(v))
    return n === 1 || n === 2 ? ofCheck(checkMoCount(2, n), { choices: 2, last: 1 }) : null
  },
  'F2-5': (_s, _a, v) => {
    const p = pickOf(v)
    return p === 'yes' || p === 'no' ? ofCheck(foundForms(sp1('he2'), p === 'yes'), { choices: 2, last: 1 }) : null
  },
  'F2-6': (_s, a, v) => {
    const part = partOf(a)
    if (part === 'rule') {
      const p = pickOf(v)
      if (p !== 'more' && p !== 'any' && p !== 'none') return null
      return picked(p === 'more', [p === 'any' ? 'bonding-is-enough' : 'any-antibonding-breaks'], { last: 2 })
    }
    const n = numOf(v)
    const m = /^(h2|he2)-(b|a)$/.exec(part)
    if (n === null || !m) return null
    const f = foundFill(sp1(m[1]!))
    const want = m[2] === 'b' ? f.bonding : f.antibonding
    if (n === want) return RIGHT_V
    // the period 1 forms of W-MO-28 (antibonding left out) and W-MO-29 (σ*1s counted as bonding)
    const ideas: FoundIdea[] = m[2] === 'a' && n === 0 && f.antibonding > 0 ? ['antibonding-ignored'] : m[2] === 'b' && n === f.electrons && f.antibonding > 0 ? ['antibonding-added'] : []
    return { right: false, ideas }
  },
  'F1-P1': (s, a, v) => threeWay('F1-P1', partOf(a))(s, a, v),
  'F1-P2': (s, a, v) => threeWay('F1-P2', partOf(a))(s, a, v),
  'F1-P3': (s, a, v) => threeWay('F1-P3', partOf(a))(s, a, v),
  'p-pair': (s, _a, v) => {
    const p = pickOf(v)
    if (!p || !['sigma', 'sigma-star', 'pi', 'pi-star', 'none'].includes(p)) return null
    const pair = pairOf('p-pair', '', setupOf(s))
    return ofCheck(checkCombine(...P_PAIRS[pair], p as never), { choices: 5 })
  },
  'p-count-atom': numberJudge((n) => checkPCount('per-atom', n)),
  'mo-count-six': numberJudge((n) => checkMoCount(6, n)),
  // L7's hold item (ladder L7): "Does Be2^+ hold together? Does Be2?", each its own two-way pick
  'hold-be2': (_s, a, v) => {
    const p = pickOf(v)
    if (p !== 'yes' && p !== 'no') return null
    return ofCheck(foundForms(sp1(partOf(a) === 'be2p' ? 'be2-p1' : 'be2'), p === 'yes'), { choices: 2 })
  },
  // L10's compare items (ladder L10): the Lewis structure pairs every electron; the MO diagram's unpaired count decides
  ...Object.fromEntries(
    (['N2', 'F2', 'O2'] as const).map((x) => [
      `agree-${x}`,
      ((_s: State, _a: Ask, v: Answer) => {
        const p = pickOf(v)
        if (p !== 'agree' && p !== 'disagree') return null
        const agree = foundFill(sp1(x.toLowerCase())).unpaired === 0
        return picked((p === 'agree') === agree, [], { choices: 2 })
      }) as FoundJudge,
    ]),
  ),
}

// M-GUIDED hand-off W1 (PM-2026-11-28-mguided §D): the guided `judge` reads ITEM_JUDGES, so L7's hold item and L10's
// compare items are judged by M-FOUND's judges (FoundVerdict is a Verdict: FoundIdea is the engine's MoIdea).
Object.assign(ITEM_JUDGES, FOUND_JUDGES)

/** The verdict on a foundations answer, or null when the ask takes no such answer. */
export function judgeFound(s: State, ask: Ask, value: Answer): FoundVerdict | null {
  if ('step' in ask) return null
  const id = 'item' in ask ? ask.item : ask.screen
  return FOUND_JUDGES[id]?.(s, ask, value) ?? null
}
/** The try that hands an answer over: `last` where the judge gives it, else min(3, k − 1) for k choices, else 3. */
export const answerTryOf = (v: FoundVerdict): number => v.last ?? (v.choices ? Math.max(1, Math.min(3, v.choices - 1)) : 3)

const sameFound = (a: Answer | undefined, b: Answer): boolean => !!a && JSON.stringify(a) === JSON.stringify(b)
const dropKey = <T,>(r: Readonly<Record<string, T>>, key: string): Record<string, T> => Object.fromEntries(Object.entries(r).filter(([k]) => k !== key))

/** The masks a screen opens with while its first prediction is open (MO7). */
export function masksFor(screen: string): State['masked'] {
  if (screen === 'F0-0') return ['config']
  if (screen === 'F1-1' || screen === 'F1-2') return ['sum']
  if (screen === 'F1-4' || screen === 'F1-I' || screen.startsWith('F1-P')) return ['sum', 'density', 'labels']
  if (screen === 'F1-6' || screen === 'L6-pair') return ['labels']
  return []
}

/** Open a foundations screen (foundations.md §4): its boxes, its masks, and no G step (the board stays empty under it). */
export function openScreen(s: State, screen: string): State {
  const el = atomOfItem(itemOf(s.entry))
  return { ...s, screen, step: null, move: 0, history: [], view: NO_VIEW, atom: atomFor(screen, el), masked: masksFor(screen) }
}

/** Commit an answer on a foundations screen: judged by FOUND_JUDGES, tries counted as wrong-ideas.md §1.3 and §1.4 (the
 *  same wrong answer twice is not a new try; the answer is handed over on the answer try). Only the open part takes
 *  answers. A label drop is judged on its own and the part settles when every label sits right. */
export function foundAnswer(s: State, ask: Ask, value: Answer): State {
  const open = openPart(s)
  const key = askKey(ask)
  if (!open || askKey(open.ask) !== key || open.kind !== 'ask') return s
  const was = s.answers[key]
  if (isSettled(was)) return s
  const v = judgeFound(s, ask, value)
  if (!v) return s
  if (!v.right && sameFound(s.lastWrong[key], value)) return s
  let out: State
  if (v.parts && value.kind === 'labels') out = recordLabels(s, ask, value, v)
  else {
    const tries = (was?.tries ?? 0) + 1
    const given = !v.right && tries >= answerTryOf(v)
    out = { ...s, answers: { ...s.answers, [key]: { tries, right: v.right, answer: value, given } } }
  }
  out = { ...out, lastWrong: v.right ? dropKey(out.lastWrong, key) : { ...out.lastWrong, [key]: value } }
  return afterAnswer(out, ask, value)
}

/** A label drop: the label's own tries, the part's map of placed labels (foundations.md F1-6 part 3, F2-L). */
function recordLabels(s: State, ask: Ask, value: Extract<Answer, { kind: 'labels' }>, v: FoundVerdict): State {
  const key = askKey(ask)
  const was = s.answers[key]
  const id = 'item' in ask ? ask.item : 'screen' in ask ? ask.screen : ''
  const right: Readonly<Record<string, string>> = id === 'F1-6' ? F16_LABELS : F2_LABELS
  const [label] = Object.keys(value.map) as [string]
  const map: Record<string, string> = { ...(was?.answer?.kind === 'labels' ? was.answer.map : {}) }
  if (map[label]) return s
  const parts = { ...(was?.parts ?? {}) }
  const p = parts[label] ?? { tries: 0, right: false }
  parts[label] = { tries: p.tries + 1, right: v.right }
  if (v.right) map[label] = value.map[label]!
  // two places for each label: its first wrong drop is final, and the label goes to its place with the card
  // (wrong-ideas.md §1.4, min(3, k − 1) with k = 2; foundations.md F2-L's "third miss places both" gives way to it)
  if (!v.right) map[label] = right[label]!
  const all = Object.keys(right).every((l) => map[l])
  const anyGiven = Object.keys(right).some((l) => !parts[l]?.right)
  const tries = Math.max(1, ...Object.values(parts).map((x) => x.tries))
  return { ...s, answers: { ...s.answers, [key]: { tries, right: all && !anyGiven, given: all && anyGiven, answer: { kind: 'labels', map }, parts } } }
}

/** What an answer changes on the screen: F0-0's sixth electron, a handed-over box fill, the masks a reveal lifts. */
function afterAnswer(s: State, ask: Ask, value: Answer): State {
  const rec = s.answers[askKey(ask)]
  if (!rec || !isSettled(rec)) return s
  let out = s
  if (s.screen === 'F0-0' && s.atom && value.kind === 'choice') {
    // electron 6 goes in the tapped box, or on a wrong tap in the nearer empty 2p box (foundations.md F0-0)
    const box = rec.right ? (value.value as AtomBox) : (['2p-y', '2p-z'] as const).find((b) => (s.atom!.fill[b]?.length ?? 0) === 0)!
    out = placeAtomElectron(out, box, 'app')
  }
  if ((s.screen === 'F0-1' || s.screen === 'F0-1i') && rec.given && s.atom) {
    const f = atomGroundFill(s.atom.el)
    out = { ...out, atom: { ...s.atom, fill: f, owner: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, (v ?? []).map((): Who => 'app')])), tray: 0 } }
  }
  if (s.screen === 'F2-5') out = { ...out, predictions: { ...out.predictions, 'He2-forms': { pick: value.kind === 'choice' ? value.value : null, committed: true } } }
  // a reveal lifts the masks (MO7); F1-I's node question keeps the sum and the density masked until its tap, and
  // F1-5's and F1-P's second questions mask again at the flip (foundAct), F1-P3's next pair at its Next (foundNext)
  const part = partOf(ask)
  const screen = s.screen ?? ''
  if (screen === 'F1-I') out = { ...out, masked: setupOf(s).startsWith('anti') && part === 'q1' ? ['sum', 'density'] : [] }
  else if (['F0-0', 'F1-1', 'F1-2', 'F1-4', 'F1-6', 'F1-P1', 'F1-P2', 'F1-P3', 'L6-pair'].includes(screen)) out = { ...out, masked: [] }
  else if (screen === 'F1-5' && part === 'tap') out = { ...out, masked: [] }
  return out
}

/** An act part done: wave B reached peak to trough (F1-2), the atoms reached bond distance (F1-3), "Flip the sign"
 *  pressed (F1-5, F1-P1, F1-P2). A flip masks the sum and the density again for the question it opens. */
export function foundAct(s: State, part: string): State {
  const open = openPart(s)
  if (!open || open.kind !== 'act' || open.id !== part) return s
  const out: State = { ...s, answers: { ...s.answers, [askKey(open.ask)]: { tries: 0, right: true, answer: null, given: false } } }
  return part === 'flip' ? { ...out, masked: ['sum', 'density', 'labels'] } : out
}

// ---- moving on, and the item ladder of L0, L1, L2 and L6 (ladder §2.2 to §2.3)

/** Whether Next leads on: the screen's parts are done (a worked move or a Next part waits on the press itself). */
export function foundCanNext(s: State): boolean {
  const open = openPart(s)
  return !open || open.kind === 'move' || open.kind === 'next'
}

/** Next on a foundations screen: the next worked move (F0-0), a Next part (F1-6's names, F1-P2's z beat and H4), the
 *  entry's next screen, or the entry's end and the ladder's next entry. `rand` draws the next item's setup. */
export function foundNext(s: State, rand: () => number = seeded(s)): State {
  const open = openPart(s)
  if (open?.kind === 'move') {
    if (s.screen === 'F0-0') return { ...placeAtomElectron(s, F00_MOVES[s.move]!, 'app'), move: s.move + 1 }
    return s
  }
  if (open?.kind === 'next') {
    const out: State = { ...s, answers: { ...s.answers, [askKey(open.ask)]: { tries: 0, right: true, answer: null, given: false } } }
    // F1-P3's next pair opens masked (foundations.md §4.7)
    return s.screen === 'F1-P3' ? { ...out, masked: masksFor('F1-P3') } : out
  }
  if (open) return s
  const list = screensOf(s)
  const i = s.screen ? list.indexOf(s.screen) : -1
  if (i >= 0 && i + 1 < list.length) return openScreen(s, list[i + 1]!)
  // L3's F2-5: the fill opens on the board with the app's two σ1s electrons (foundations.md F2-5 part 2)
  if (s.screen === 'F2-5') {
    const app: Board = { placed: { sigma1s: ['up', 'down'] }, owner: { sigma1s: ['app', 'app'] }, marks: [], selected: null, bank: 2 }
    return { ...s, screen: null, step: 'G3', masked: [], board: placedCountF(s.board) === 0 ? app : s.board }
  }
  if (!s.lesson || !FOUND_LESSONS.includes(s.lesson)) return { ...s, screen: null }
  return foundNextEntry(foundEndEntry(s), rand)
}
/** L3's faded He2 fill after F2-5's prediction (foundations.md F2-5 part 2): the board's G3 with the pick committed. */
export function f25Fill(s: State): boolean {
  return s.lesson === 'L3' && !s.screen && s.step === 'G3' && !!s.predictions['He2-forms']?.committed && !!s.answers[askKey({ screen: 'F2-5', part: '1' })]
}
/** L3's worked H2 fill (foundations.md F2-4): the board's G3 on H2 in the worked phase. Until M-GUIDED's panel takes
 *  G3 over, the foundations panel paints its prompt, count and H3.forms line (PM-2026-11-28 C3). */
export function f24Fill(s: State): boolean {
  return s.lesson === 'L3' && !s.screen && s.step === 'G3' && s.entry === 'h2' && here(s).phase === 'worked'
}
const placedCountF = (b: Board) => Object.values(b.placed).reduce((n, e) => n + (e?.length ?? 0), 0)

/** A pseudo-random draw from the state's counters, so a test run repeats (the part passes Math.random). */
export function seeded(s: State): () => number {
  let x = (here(s).streak.count * 7919 + s.queue.length * 104729 + here(s).coverage.length * 31 + Object.keys(s.answers).length * 131 + (s.entry?.length ?? 0) * 17 + s.solved.length * 7) >>> 0 || 1
  return () => {
    x ^= x << 13
    x >>>= 0
    x ^= x >>> 17
    x ^= x << 5
    x >>>= 0
    return x / 4294967296
  }
}

/** The subject a finished item reports to coverage, with the variant its picture showed (ladder §3 `item(id, v)`). */
export function foundSubject(s: State): FoundSubject | null {
  const item = itemOf(s.entry)
  if (!s.entry) return null
  if (s.lesson === 'L1' && item === 'F1-I') return { kind: 'item', item, variant: setupOf(s).startsWith('anti') ? 'antibonding' : 'bonding' }
  if (s.lesson === 'L6' && item === 'p-pair') {
    const pair = pairOf('p-pair', '', setupOf(s))
    return { kind: 'item', item, variant: pair.startsWith('end') ? 'end-to-end' : pair.startsWith('side') ? 'side-by-side' : 'none' }
  }
  return s.entry.startsWith('item:') ? { kind: 'item', item } : null
}

/** A clean try (ladder §2.3): every item record of the entry right on the first try, nothing handed over. */
export function foundClean(s: State): boolean {
  const recs = Object.entries(s.answers).filter(([k]) => k.startsWith('item:')).map(([, r]) => r)
  return recs.length > 0 && recs.every((r) => r.right && !r.given && r.tries === 1)
}

const setLadder = (s: State) => {
  const set = s.set ?? 'main'
  const l = LESSONS[s.lesson!]
  const x = l.sets?.find((y) => y.id === set)
  return { set, streak: x ? x.streak : l.streak, coverage: x ? x.coverage : l.coverage, pools: x ? x.pools : l.pools }
}

/** The entry's end: in the independent phase a clean try adds to the streak, a miss empties it and brings the item back
 *  after one other (three after a handed-over answer); L2 counts rounds of its three item kinds. The gate closes on the
 *  streak with every coverage kind; L0 is known when its three sets are. */
export function foundEndEntry(s: State): State {
  if (!s.lesson || !s.entry) return s
  const { set, streak: need, coverage: kinds } = setLadder(s)
  const lad = here(s)
  const subject = foundSubject(s)
  const coverage = subject ? [...new Set([...lad.coverage, ...kinds.filter((k) => k.test(subject)).map((k) => k.id)])] : lad.coverage
  let streak = lad.streak
  let queue = s.queue.map((q) => ({ ...q, after: q.after - 1 }))
  if (lad.phase === 'independent') {
    const clean = foundClean(s)
    if (!clean) {
      streak = { count: 0, on: [] }
      // a first-pick-final miss (handed over on try 1) waits one item like any first-try miss; an answer handed over on
      // a third try waits three (ladder §2.3; lead ruling on code review Q9)
      const given = Object.values(s.answers).some((r) => r.given && r.tries > 1)
      queue = [...queue.filter((q) => q.entry !== s.entry), { entry: s.entry, after: given ? FOUND_RETURN.thirdMiss : FOUND_RETURN.firstTryMissOrHint }]
    } else if (s.lesson === 'L2') {
      // a round is all three kinds right on the first try (ladder L2)
      const on = [...streak.on, s.entry]
      const kindsL2 = LESSONS.L2.pools.independent
      streak = kindsL2.every((k) => on.includes(k)) ? { count: streak.count + 1, on: [] } : { count: streak.count, on }
    } else streak = { count: streak.count + 1, on: [...streak.on, s.entry] }
  }
  const covered = kinds.every((k) => coverage.includes(k.id))
  const known = lad.known || (lad.phase === 'independent' && streak.count >= need && covered)
  let out: State = { ...s, ladder: { ...s.ladder, [set]: { ...lad, streak, coverage, known } }, queue }
  if (known && !lad.known) {
    if (s.lesson === 'L0') {
      const all = L0_ORDER.every((x) => out.ladder[x]?.known)
      if (all) out = markSolved(out, ['L0'])
    } else out = markSolved(out, [s.lesson])
  }
  return out
}

/** A fresh entry: its screens, its setup drawn, and the first screen opened. */
export function openFoundEntry(s: State, entry: string, rand: () => number = seeded(s)): State {
  const species = entry.includes(':') ? null : entry
  let out: State = { ...s, ...STEP_FRESH, entry, species, member: null, step: null, screen: null, board: EMPTY_BOARD, atom: null, lastWrong: {}, hints: {}, predictions: {} }
  const setup = drawSetup(out, rand)
  if (setup) out = { ...out, draft: { setup: { kind: 'choice', value: setup } } }
  const first = screensOf(out)[0]
  return first ? openScreen(out, first) : out
}

/** The setup an item draws (foundations.md F1-I, F0-3, F0-3i; ladder L6 p-pair; F2-I on H2 or He2). */
function drawSetup(s: State, rand: () => number): string | null {
  const item = itemOf(s.entry)
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length) % xs.length]!
  const lad = here(s)
  if (item === 'F1-I') {
    // both answers come up before the gate: once a run of three clean items holds only one kind, the other comes next
    const seen = lad.coverage.join(' ')
    const want = lad.streak.count >= 2 && !seen.includes("'antibonding'") ? 'anti' : lad.streak.count >= 2 && !seen.includes("'bonding'") ? 'same' : pick(['same', 'anti'])
    return want === 'same' ? pick(['same+', 'same-']) : pick(['anti-l', 'anti-r'])
  }
  if (item === 'shapes-F0-3') return pick(['p,s,two-s', 's,p,two-s', 's,two-s,p', 'two-s,s,p', 'p,two-s,s', 'two-s,p,s'])
  if (item === 'shapes-F0-3i') {
    const kinds = ['along', 'across', 'picture'] as const
    const kind = kinds[(lad.streak.count + s.queue.length + lad.coverage.length + Math.floor(rand() * 3)) % 3]!
    return `${kind}:${pick(['p,s,two-s', 's,p,two-s', 's,two-s,p', 'two-s,s,p', 'p,two-s,s', 'two-s,p,s'])}:${pick(['+', '-'])}`
  }
  if (item === 'p-pair') {
    const seen = lad.coverage.join(' ')
    const missing = (['end-to-end', 'side-by-side', 'none'] as const).filter((v) => !seen.includes(`'${v}'`))
    const pairs = { 'end-to-end': ['end-same', 'end-flip'], 'side-by-side': ['side-same', 'side-flip'], none: ['none'] } as const
    const v = missing.length && lad.streak.count >= 1 ? missing[0]! : pick(['end-to-end', 'side-by-side', 'none'] as const)
    return pick(pairs[v])
  }
  if (item === 'label' || item === 'tap-bonding') return pick(['h2', 'he2'])
  return null
}

/** Whether `s` opened an entry afresh after `before`: another entry, or the same entry opened again (a returning item
 *  in a one-item pool, L0's F0-3i or L1's F1-I), which clears the entry's answers. The screen part rebuilds on it, so
 *  nothing the last item showed carries over (code review 2). */
export function foundOpened(before: State, s: State): boolean {
  if (!s.entry) return false
  if (s.entry !== before.entry) return true
  return Object.keys(before.answers).length > 0 && Object.keys(s.answers).length === 0
}

/** The ladder's next entry: a returning item whose wait is over, the phase's next entry, the next phase, or, in the
 *  independent phase, the pool round with the item just run and waiting ones skipped. A closed gate leaves the lesson
 *  on screen with no entry (H9); on L0 the next set opens. */
export function foundNextEntry(s: State, rand: () => number = seeded(s)): State {
  if (!s.lesson) return s
  const lad = here(s)
  const done: State = { ...s, ...STEP_FRESH, entry: null, species: null, member: null, step: null, screen: null, atom: null, board: EMPTY_BOARD, lastWrong: {}, hints: {} }
  if (lad.known) {
    if (s.lesson === 'L0') {
      const nextSet = L0_ORDER.find((x) => !s.ladder[x]?.known)
      if (nextSet) return openFound(s, 'L0', nextSet, rand)
    }
    return done
  }
  const { pools } = setLadder(s)
  const ph = lad.phase
  if (!ph) return s
  const due = s.queue.find((q) => q.after <= 0 && q.entry !== s.entry)
  if (due && ph === 'independent') return openFoundEntry({ ...s, queue: s.queue.filter((q) => q !== due) }, due.entry, rand)
  const pool = pools[ph]
  const i = s.entry ? pool.indexOf(s.entry) : -1
  if (ph !== 'independent') {
    if (i + 1 < pool.length) return openFoundEntry(s, pool[i + 1]!, rand)
    const phases = phasesOf(s.lesson, s.set === 'main' ? undefined : (s.set ?? undefined))
    const nextPh = phases[phases.indexOf(ph) + 1]
    if (!nextPh) return done
    const set = s.set ?? 'main'
    const out: State = { ...s, ladder: { ...s.ladder, [set]: { ...lad, phase: nextPh } } }
    return openFoundEntry(out, firstOf(out, setLadder(out).pools[nextPh], null), rand)
  }
  return openFoundEntry(s, firstOf(s, pool, s.entry, rand), rand)
}

/** The independent pool's next item: never the one just run or one still waiting; L0's first valence item after F0-2
 *  is helium or lithium (foundations.md F0-4), and L0's boxes start on oxygen (F0-1i). */
function firstOf(s: State, pool: readonly string[], last: string | null, rand?: () => number): string {
  const waiting = (e: string) => s.queue.some((q) => q.entry === e && q.after > 0)
  if (last === null) {
    if (s.lesson === 'L0' && s.set === 'valence' && pool.includes('item:valence-He')) return (rand ?? seeded(s))() < 0.5 ? 'item:valence-He' : 'item:valence-Li'
    return pool[0]!
  }
  // L6: the six-orbital count waits until the per-atom count is answered clean, so "six 2p orbitals" never gives the
  // per-atom 3 away (ladder A-18, M-0015; code review 4)
  const atomOpen = s.lesson === 'L6' && (s.queue.some((q) => q.entry === 'item:p-count-atom') || !here(s).coverage.some((c) => c.includes('p-count-atom')))
  if (atomOpen) pool = pool.filter((e) => e !== 'item:mo-count-six')
  if (s.lesson === 'L0' || s.lesson === 'L2' || s.lesson === 'L6') {
    // L0's atoms come at random (never twice in a row); L2 and L6 go round their kinds in order
    if (s.lesson === 'L0' && rand) {
      const free = pool.filter((e) => e !== last && !waiting(e))
      if (free.length) return free[Math.floor(rand() * free.length) % free.length]!
    }
    const i = pool.indexOf(last)
    for (let k = 1; k <= pool.length; k++) {
      const e = pool[(i + k + pool.length) % pool.length]!
      if ((e !== last && !waiting(e)) || pool.length === 1) return e
    }
  }
  return pool[0]!
}

/** Open a foundations lesson (or one of L0's sets) on its first phase's first entry, keeping L0's other sets. */
export function openFound(s: State, lesson: LessonId, set?: string, rand: () => number = seeded(s)): State {
  const id = set ?? (lesson === 'L0' ? (L0_ORDER.find((x) => !s.ladder[x]?.known) ?? 'boxes') : 'main')
  const keep = s.lesson === lesson ? s.ladder : {}
  const ph = phasesOf(lesson, id === 'main' ? undefined : id)[0] ?? null
  const base: State = { ...s, ...STEP_FRESH, mode: 'lessons', lesson, set: id, entry: null, species: null, member: null, screen: null, step: null, predictions: {}, board: EMPTY_BOARD, atom: null, queue: [], lastWrong: {}, hints: {}, ladder: { ...keep, [id]: { ...FRESH_SET, phase: ph } } }
  const pools = setLadder(base).pools
  return ph ? openFoundEntry(base, firstOf(base, pools[ph], null, rand), rand) : base
}

// ---------------------------------------------------------------------------------------------
// M-FREE (W5): free build's species and its Fill for me (board-and-sim.md §10.1 to §10.3). Which species are open
// and what the panel says are free/model.ts's; these write the store. Each returns the same state object when it
// changes nothing.

/** The order electrons go on a diagram, one per place: a σ orbital twice, a π level's two orbitals one each before
 *  pairing (the engine's fill: up y, up z, down y, down z). */
function freeSequence(order: MoOrder): OrbitalKey[] {
  return freeLevels(order).flatMap((l) => (l.orbitals.length === 1 ? [l.orbitals[0]!, l.orbitals[0]!] : [...l.orbitals, ...l.orbitals]))
}

/** Take `n` electrons off a board from the top, the reverse of filling (§10.2: "removing electrons takes them from
 *  the highest occupied levels first"): the highest level holding any, in it the orbital holding more (the later one
 *  on a tie). */
function freeTakeTop(b: Board, order: MoOrder, n: number): Board {
  let placed: Partial<Record<OrbitalKey, readonly Spin[]>> = { ...b.placed }
  let owner: Partial<Record<OrbitalKey, readonly Who[]>> = { ...b.owner }
  for (let i = 0; i < n; i++) {
    const level = [...freeLevels(order)].reverse().find((l) => l.orbitals.some((k) => (placed[k]?.length ?? 0) > 0))
    if (!level) break
    const k = [...level.orbitals].reverse().reduce((best, x) => ((placed[x]?.length ?? 0) > (placed[best]?.length ?? 0) ? x : best))
    const left = (placed[k]?.length ?? 0) - 1
    placed = { ...placed, [k]: respin(left) }
    owner = { ...owner, [k]: (owner[k] ?? []).slice(0, left) }
  }
  return { ...b, placed, owner, marks: [], selected: null }
}

/** Pick a species in free build (its moKey), or null for the picker with no species. A charge change within one
 *  element keeps the electrons where they still fit and takes the extra ones off from the top; an added electron
 *  goes to the bank (§10.2). Another element starts an empty diagram with every electron in the bank. A species
 *  outside the engine's core scope changes nothing (M-0012). Undo starts again, as on any species change. */
export function pickFree(s: State, key: string | null, shown?: MoOrder): State {
  if (s.mode !== 'build') return s
  if (key === null) return s.species === null ? s : { ...s, ...STEP_FRESH, species: null, entry: null, board: EMPTY_BOARD }
  const p = parseMoKey(key)
  if (!p.ok || !freeScope(p.s) || key === s.species) return s
  const total = engineFill(p.s).electrons
  const was = s.species ? parseMoKey(s.species) : null
  let board: Board = { ...EMPTY_BOARD, bank: total }
  if (was?.ok && was.s.atoms[0] === p.s.atoms[0]) {
    const on = placedCount(s.board.placed)
    // W6 (w6-code #17): off the top of the order the board shows (`shown`, the what-if order), as freeFillSteps fills;
    // the species' own when left out. (diagram/board.ts keeps the switch and passes its order: package C.)
    const own = orderFor(p.s)
    const order = shown && shown !== '1s' && own !== '1s' ? shown : own
    const kept = on > total ? freeTakeTop(s.board, order, on - total) : { ...s.board, marks: [] }
    board = { ...kept, bank: total - Math.min(on, total) }
  }
  return { ...s, ...STEP_FRESH, species: key, entry: key, board }
}

/** Fill for me (§10.3, DS §4.8), in the order the board shows (`shown`, the what-if order; the species' own when left
 *  out): the boards the film shows, first the diagram emptied, then one electron more each
 *  frame in filling order (lowest first, one per π orbital before pairing), the last the ground state with the bank
 *  empty. Every frame keeps one undo step, back to the board before the press. The electrons are the student's, so
 *  the board stays theirs to change after it. Empty outside free build or with no species. */
export function freeFillSteps(s: State, shown?: MoOrder): State[] {
  if (s.mode !== 'build' || !s.species) return []
  const p = parseMoKey(s.species)
  if (!p.ok) return []
  // the order the board shows: the species' own, or the other period 2 order while the what-if switch is on (lead
  // fix round ruling 2: Fill for me follows the swapped order)
  const own = orderFor(p.s)
  const order = shown && shown !== '1s' && own !== '1s' ? shown : own
  const total = engineFill(p.s).electrons
  const history = remember(s)
  let b: Board = { placed: {}, owner: {}, marks: [], selected: null, bank: total }
  const out: State[] = [{ ...s, history, board: b }]
  for (const k of freeSequence(order).slice(0, total)) {
    const op = engineAdd(b.placed, order, k)
    if (!op.ok) break
    b = { ...b, placed: op.fill, owner: { ...b.owner, [k]: [...(b.owner[k] ?? []), 'student'] }, bank: b.bank - 1 }
    out.push({ ...s, history, board: b })
  }
  return out
}
// ---- end M-FREE

// =============================================================================================
// M-EXTRAS: the two extra lessons after the core (ladder MO-X1, MO-X2; plan final/SOURCES-2026-11-30.md §Q57 and the
// lead's rulings, BUILD-LOG 2026-11-30). Three screens run as foundations screens inside M-GUIDED's ladder:
// - X1-cn (item:x1-cn): CN⁻'s diagram, two different atoms. Worked: four moves (the atoms' heights, the count, the
//   fill, the HOMO) and the LUMO asked. Independent: which atom's orbitals sit higher, the count, the app's fill (a
//   Next), the HOMO, the LUMO.
// - X1-pick: after N2, F2 or C2 has run its steps, the HOMO and the LUMO on its own filled diagram.
// - X2-ozone (item:ozone): a lead-in with the two Lewis structures (a Next), the three π pictures to their levels by
//   nodes, the π electron count, the fill, which level is nonbonding, where its pair sits, the O–O bond order.
// The engine judges (src/chem/mo-ext.ts); a verdict carries no idea id (the extras' ideas are mo-ext's, read again by
// the coach in foundations/extras-panel.ts from the answer itself).

/** The screens of an X1 or X2 entry. An X1 molecule's pick screen opens only once its steps are done (advanceGroup). */
function extrasScreens(s: State): string[] {
  const item = itemOf(s.entry)
  if (s.lesson === 'X2') return item === 'ozone' ? ['X2-ozone'] : []
  if (item === 'x1-cn') return ['X1-cn']
  return frontierOf(s) && (s.screen === 'X1-pick' || (!s.step && pickDone(s))) ? ['X1-pick'] : []
}

/** Each screen's parts in order (ladder X1 "Guided steps", X2 "Guided steps"). */
function extrasParts(s: State, screen: string): FoundPart[] {
  const at = (id: string, part: string, kind: FoundPart['kind'] = 'ask'): FoundPart => ({ id: part, kind, ask: { item: id, part } })
  if (screen === 'X1-cn') {
    if (here(s).phase === 'worked') return [at('x1-cn', 'm1', 'next'), at('x1-cn', 'm2', 'next'), at('x1-cn', 'm3', 'next'), at('x1-cn', 'm4', 'next'), at('x1-cn', 'lumo')]
    return [at('x1-cn', 'side'), at('x1-cn', 'count'), at('x1-cn', 'fill', 'next'), at('x1-cn', 'homo'), at('x1-cn', 'lumo')]
  }
  if (screen === 'X1-pick') return [at('x1-pick', 'homo'), at('x1-pick', 'lumo')]
  if (screen === 'X2-ozone') return [at('ozone', 'intro', 'next'), at('ozone', 'nodes'), at('ozone', 'count'), at('ozone', 'fill'), at('ozone', 'type'), at('ozone', 'where'), at('ozone', 'bo')]
  return []
}

/** An X1 molecule's HOMO and LUMO are both settled. */
function pickDone(s: State): boolean {
  return ['homo', 'lumo'].every((p) => isSettled(s.answers[askKey({ item: 'x1-pick', part: p })]))
}

/** The answers a HOMO or LUMO tap is read against on the screen: CN⁻ or the molecule on screen. */
export function frontierOf(s: State): FrontierCase | null {
  if (s.entry === 'item:x1-cn') return frontierCase('cn')
  const k = s.species as (typeof X1_POOL)[number] | null
  return k && (X1_POOL as readonly string[]).includes(k) ? frontierCase(k) : null
}

/** The O–O bond order stepper's values: halves from 0 to 3. */
export const OO_VALUES: readonly number[] = [0, 0.5, 1, 1.5, 2, 2.5, 3]
/** The π pictures in the tray, by their node count, in an order that is never bottom to top or top to bottom. */
export const NODE_TRAY: readonly number[] = [2, 0, 1]
/** A fill as taps (each tap one electron on a level) counted per level. */
export function piFillOf(targets: readonly string[]): Record<OzoneLevel, number> {
  const f = { pi: 0, nb: 0, 'pi-star': 0 } as Record<OzoneLevel, number>
  for (const t of targets) if ((OZONE_LEVELS as readonly string[]).includes(t)) f[t as OzoneLevel]++
  return f
}

const frontierJudge = (s: State, a: Ask, v: Answer): FoundVerdict | null => {
  const c = frontierOf(s)
  const p = pickOf(v)
  const part = partOf(a)
  if (!c || !p || (part !== 'homo' && part !== 'lumo') || !c.levels.some((x) => x.level === p)) return null
  return picked(p === (part === 'homo' ? c.homo : c.lumo), [], { choices: c.levels.length })
}

/** The extras' judges, by item. */
export const EXTRAS_JUDGES: Record<string, FoundJudge> = {
  'x1-cn': (s, a, v) => {
    const part = partOf(a)
    if (part === 'side') {
      const p = pickOf(v)
      return p === 'C' || p === 'N' ? picked(sideIdeas(p).length === 0, [], { choices: 2 }) : null
    }
    if (part === 'count') return v.kind === 'number' && Number.isInteger(v.value) && v.value >= 0 ? picked(cnCountIdeas(v.value).length === 0) : null
    return frontierJudge(s, a, v)
  },
  'x1-pick': frontierJudge,
  ozone: (_s, a, v) => {
    const part = partOf(a)
    if (part === 'nodes') {
      if (v.kind !== 'labels') return null
      const map: Record<number, Slot> = {}
      for (const [k, slot] of Object.entries(v.map)) if ((SLOTS as readonly string[]).includes(slot)) map[Number(k)] = slot as Slot
      if ([0, 1, 2].some((n) => !map[n]) || new Set(Object.values(map)).size !== 3) return null
      return picked(nodeIdeas(map).length === 0)
    }
    if (part === 'count') return v.kind === 'number' && Number.isInteger(v.value) && v.value >= 0 ? picked(piCountIdeas(v.value).length === 0) : null
    if (part === 'fill') {
      if (v.kind !== 'taps' || v.targets.length !== 4) return null
      const f = piFillOf(v.targets)
      if (OZONE_LEVELS.some((l) => f[l] > 2) || f.pi + f.nb + f['pi-star'] !== 4) return null
      return picked(piFillIdeas(f).length === 0)
    }
    if (part === 'type') {
      const p = pickOf(v)
      return p && (OZONE_LEVELS as readonly string[]).includes(p) ? picked(nbLevelIdeas(p as OzoneLevel).length === 0, [], { choices: 3 }) : null
    }
    if (part === 'where') {
      const p = pickOf(v)
      return p === 'middle' || p === 'one-end' || p === 'both-ends' ? picked(nbWhereIdeas(p).length === 0, [], { choices: 3 }) : null
    }
    if (part === 'bo') return v.kind === 'number' && OO_VALUES.includes(v.value) ? picked(ooIdeas(v.value).length === 0) : null
    return null
  },
}
Object.assign(FOUND_JUDGES, EXTRAS_JUDGES)
Object.assign(ITEM_JUDGES, EXTRAS_JUDGES)
// ---- end M-EXTRAS
