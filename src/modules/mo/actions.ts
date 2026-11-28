// Every student action as state -> state (plan platform.md §6.3): pure, tested in Node with the moves a student
// makes (TS4's idea). The engine decides chemistry (MD4); this file decides when a move is allowed in the current
// step and what the store holds. W4a (2026-11-27), widened in fix round 1 (review w4a B2): the State shape and the
// action names and signatures are frozen; W4b's packages fill the bodies marked "W4b" without changing them.
// Each field names the spec section it serves.
import type { AtomBox, AtomFill, ConfigChip, Fill, LevelId, MoAtom, MoOrder, OrbitalKey, Spin, UnpairedMark } from '../../chem/mo'
import { addElectron as engineAdd, fill as engineFill, orderFor, parseMoKey } from '../../chem/mo'
import type { Tier } from '../../kit/motion'
import type { Mode } from './contract'
import { LESSONS, phasesOf, SUB_STEPS, type LessonId, type Phase, type SubStep } from './flow'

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

/** Open a foundations screen (foundations.md §4). */
export function openScreen(_s: State, _screen: string): State {
  return notBuilt('openScreen')
}
/** Commit an answer to an ask (a count, a pick, a typed bond order, a built configuration, a screen's part). */
export function answer(_s: State, _ask: Ask, _value: Answer): State {
  return notBuilt('answer')
}
/** L0: put a tray electron in an atom box (foundations.md F0-1). */
export function placeAtomElectron(_s: State, _box: AtomBox, _who: Who = 'student'): State {
  return notBuilt('placeAtomElectron')
}
/** L0: take an electron out of an atom box back to the tray. */
export function removeAtomElectron(_s: State, _box: AtomBox): State {
  return notBuilt('removeAtomElectron')
}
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
