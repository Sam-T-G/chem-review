// Every student action as state -> state (plan platform.md §6.3): pure, tested in Node with the moves a student
// makes (TS4's idea). The engine decides chemistry (MD4); this file decides when a move is allowed in the current
// step and what the store holds. W4a (2026-11-27), widened in fix round 1 (review w4a B2): the State shape and the
// action names and signatures are frozen; W4b's packages fill the bodies marked "W4b" without changing them.
// Each field names the spec section it serves.
import {
  addElectron as engineAdd,
  atomBoxes,
  atomGroundFill,
  combine as foundCombine,
  fill as engineFill,
  fill as foundFill,
  MO_ATOMS,
  orderFor,
  parseMoKey,
  type AoPick,
  type AtomBox,
  type AtomFill,
  type ConfigChip,
  type Fill,
  type LevelId,
  type MoAtom,
  type MoAtom as FoundAtom,
  type MoOrder,
  type MoSpecies as FoundSpecies,
  type OrbitalKey,
  type Spin,
  type UnpairedMark,
} from '../../chem/mo'
// M-FOUND's engine checks (its section below)
import { assessAtomFill, checkAtomCount as foundAtomCount, checkCombine, checkForms as foundForms, checkMoCount, checkNodeAt, checkPCount, checkShapeLabel, checkSplit, checkTotal as foundTotal, type Check as FoundCheck, type MoIdea as FoundIdea } from '../../chem/mo-assess'
import type { Tier } from '../../kit/motion'
import type { Mode } from './contract'
import { LESSONS, phasesOf, RETURN_AFTER as FOUND_RETURN, SUB_STEPS, type LessonId, type Phase, type SubStep, type Subject as FoundSubject } from './flow'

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
// W4b: the step rules. The signatures are frozen; the bodies throw until their package builds them
// (M-GUIDED: answer, useHint, next, nextSpecies, testOut, sortLevel, toggleMark; M-DIAG: the board moves, undo,
// clear, fillForMe; M-FOUND: openScreen and the atom boxes).

const notBuilt = (name: ActionName): never => {
  throw new Error(`actions.${name}: not built (W4b)`)
}

/** Commit an answer to an ask (a count, a pick, a typed bond order, a built configuration, a screen's part). */
export function answer(_s: State, _ask: Ask, _value: Answer): State {
  return notBuilt('answer')
}
// M-FOUND builds openScreen, placeAtomElectron and removeAtomElectron in its section below.
/** G4.1: drop a level on the Bonding or Antibonding count. */
export function sortLevel(_s: State, _level: LevelId, _tally: 'bonding' | 'antibonding'): State {
  return notBuilt('sortLevel')
}
/** G5.1: mark or unmark one electron. */
export function toggleMark(_s: State, _mark: UnpairedMark): State {
  return notBuilt('toggleMark')
}
/** A hint: always a move the board accepts (engine nextMove); the try is no longer clean (ladder §2.2). */
export function useHint(_s: State, _ask: Ask): State {
  return notBuilt('useHint')
}
/** Next: the next worked move, sub-step, member or entry. */
export function next(_s: State): State {
  return notBuilt('next')
}
/** The next entry from the queue (ladder §2.3, §2.4). */
export function nextSpecies(_s: State): State {
  return notBuilt('nextSpecies')
}
/** "I've done this before": straight to the independent phase (ladder §2.5). */
export function testOut(_s: State, _lesson: LessonId): State {
  return notBuilt('testOut')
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
const boardOpen = (s: State) => s.mode === 'build' || s.step === 'G3' || s.step === 'G3c.move'
/** The board before a student move, for Undo. */
const remember = (s: State) => [...s.history, { board: s.board, atom: s.atom }]
/** One orbital's spins written again after an electron leaves: one left points up at the left spot (§3.3). */
const respin = (n: number): readonly Spin[] => (n === 0 ? [] : n === 1 ? ['up'] : ['up', 'down'])

/** Place one electron in an orbital (tap, drop or Enter; DS §4.2). A third electron is refused (I-09); a student
 *  electron needs a ball in the bank; an app-given one (`who` 'app') takes none and leaves no undo step. */
export function addElectron(s: State, key: OrbitalKey, who: Who = 'student'): State {
  const order = orderOn(s)
  if (!order) return s
  if (who === 'student' && (!boardOpen(s) || s.board.bank <= 0)) return s
  const op = engineAdd(s.board.placed, order, key)
  if (!op.ok) return s
  const owner = { ...s.board.owner, [key]: [...(s.board.owner[key] ?? []), who] }
  if (who === 'app') return { ...s, board: { ...s.board, placed: op.fill, owner } }
  return { ...s, history: remember(s), board: { ...s.board, placed: op.fill, owner, selected: key, bank: s.board.bank - 1 } }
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
  if (!boardOpen(s)) return s
  const b = takeStudent(s.board, key)
  if (!b) return s
  return { ...s, history: remember(s), board: { ...b, selected: key, bank: b.bank + 1 } }
}

/** Carry a student electron from one orbital to another (G3, G3c.move and free build): one move, one undo step. */
export function moveElectron(s: State, from: OrbitalKey, to: OrbitalKey): State {
  const order = orderOn(s)
  if (!order || from === to || !boardOpen(s)) return s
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
  if (!last) return s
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
