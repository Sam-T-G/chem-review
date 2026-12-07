// The skill ladder as data: plan A-ladder/ladder.md §1 to §3, each lesson's "flow.ts data" table. Lessons by
// their L id (never a K id: one K id spans several lessons, ladder §1 reverse map), the L-to-K table, each
// lesson's step states per sub-step (H, P, R, N; ladder §2.1), pools by phase, the streak length (§2.3), the
// coverage kinds as named predicates over engine facts (§3 predicate table, MO-PLAN I-26) and each lesson's
// Shots row as ShotRule data, plus the module-wide shot rules (plan platform.md §6.1 "The Shots data").
// Pure. Imports nothing of the module, only the engine (platform.md §6.1 dependency rule).
// W4a (2026-11-27): written from ladder.md's rows, PM-2026-11-27-shots S-1 to S-16 and platform.md §6.1's
// exceptions table. tests/mo-flow.test.ts compares shotVersion with the independently typed
// tests/mo-shot-places.json. The shapes below are frozen at the end of W4a (src/modules/mo/AGENTS.md).
import { atomUnpaired, bondOrder, electronChange, fill, fillCount, levelParts, moId, orderFor, otherOrder, parseMoKey, rank, unpairedCount, valenceElectrons, type LevelId, type MoAtom, type MoOrder, type MoPart, type MoSpecies } from '../../chem/mo'
import { firesOn, type MoIdea } from '../../chem/mo-assess'

// ---------------------------------------------------------------------------------------------
// ids

export type LessonId = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9' | 'L10' | 'L11' | 'L12' | 'L13' | 'L14' | 'X1' | 'X2'
export type KId = 'K0' | 'K1' | 'K2' | 'K3' | 'K4' | 'K5' | 'K6' | 'K7' | 'K8' | 'K9' | 'K10' | 'K11' | 'K12'
export type Phase = 'worked' | 'faded' | 'independent'
/** The sub-step ids of ladder §1 (I-17). G5a, G5b and G3b are retired. */
export type SubStep = 'G1a' | 'G1b' | 'G2' | 'G3c.move' | 'G3c.dir' | 'G3' | 'G4.1' | 'G4.2' | 'G4.3' | 'G4.4' | 'G5.1' | 'G5.2' | 'G6' | 'G7.1' | 'G7.2'
/** H hidden, P pre-filled with one line of why, N the lesson's new step, R review (ladder §2.1). */
export type StepState = 'H' | 'P' | 'N' | 'R'

/** Every sub-step in the order a species runs them (G3c before G3, ladder §1). */
export const SUB_STEPS: readonly SubStep[] = ['G1a', 'G1b', 'G2', 'G3c.move', 'G3c.dir', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G4.4', 'G5.1', 'G5.2', 'G6', 'G7.1', 'G7.2']

export const LESSON_IDS: readonly LessonId[] = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13', 'L14', 'X1', 'X2']

/** ladder §1: each lesson's brief K ids. */
export const LESSON_K: Readonly<Record<LessonId, readonly KId[]>> = {
  L0: ['K0'],
  L1: ['K1'],
  L2: ['K2'],
  L3: ['K3'],
  L4: ['K4'],
  L5: ['K7'],
  L6: ['K1', 'K5'],
  L7: ['K5'],
  L8: ['K3', 'K7'],
  L9: ['K6'],
  L10: ['K7'],
  L11: ['K9'],
  L12: ['K8'],
  L13: ['K10'],
  L14: ['K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8', 'K9', 'K10'],
  X1: ['K11'],
  X2: ['K12'],
}

/** ladder §1 reverse map: each K id's lessons. */
export function lessonsOfK(k: KId): LessonId[] {
  return LESSON_IDS.filter((l) => l !== 'L14' && LESSON_K[l].includes(k))
}

// ---------------------------------------------------------------------------------------------
// coverage (ladder §3 predicate table)

/** What one try was on: a species run, a non-species item, a series, or an L12 change from a parent. */
export type Subject =
  | { kind: 'species'; s: MoSpecies; spiral?: boolean }
  | { kind: 'item'; item: string; variant?: string }
  | { kind: 'series'; list: readonly MoSpecies[] }
  | { kind: 'change'; parent: MoSpecies; delta: 1 | -1 }

/** A coverage kind: a name for the screen and tests, and the predicate that says a try covered it. */
export type CoverKind = { readonly id: string; readonly test: (x: Subject) => boolean }

const sp = (f: (s: MoSpecies) => boolean) => (x: Subject) => x.kind === 'species' && f(x.s)
/** `hasIn(s, level)`: the right fill puts at least 1 electron in `level`. */
export const hasIn = (s: MoSpecies, level: LevelId): boolean => fill(s).tally.some((t) => t.level === level && t.n > 0)
export const boZero = (s: MoSpecies): boolean => fill(s).bondOrder === 0
export const boHalf = (s: MoSpecies): boolean => fill(s).bondOrder % 1 !== 0
export const para = (s: MoSpecies): boolean => fill(s).unpaired > 0
export const dia = (s: MoSpecies): boolean => fill(s).unpaired === 0
export const onOrder = (s: MoSpecies, o: MoOrder): boolean => orderFor(s) === o
export const element = (s: MoSpecies, el: MoAtom): boolean => s.atoms[0] === el && s.atoms[1] === el
/** G5.2's right line by the species (steps-g4-g7.md §5.2; M-SRC: SOURCES-2026-11-30 §Q36's lines from OS 8.4): para
 *  says a magnet pulls it in, dia that a magnet pushes it away too weakly to see; bond order 0 keeps the line with no
 *  magnet (OS 8.4: Be2 and Ne2 "do not exist" and helium "exists as discrete atoms"; every bond order 0 species of the pool has 0 unpaired). O2 in L10
 *  has its own line (ui/panel.ts). Word ids of words-steps.ts. */
export function g52RightId(s: MoSpecies): 'w.g5-2.right.para' | 'w.g5-2.right.para-one' | 'w.g5-2.right.dia' | 'w.g5-2.right.dia-nobond' {
  const f = fill(s)
  if (f.unpaired === 0) return f.bondOrder === 0 ? 'w.g5-2.right.dia-nobond' : 'w.g5-2.right.dia'
  return f.unpaired === 1 ? 'w.g5-2.right.para-one' : 'w.g5-2.right.para'
}
/** Filling the other period 2 order gives a different unpaired count. */
export function orderChangesMagnetism(s: MoSpecies): boolean {
  const other = otherOrder(orderFor(s))
  return other !== null && unpairedCount(fillCount(valenceElectrons(s), other)) !== fill(s).unpaired
}
/** `fires(idea, step)`: the idea gives a wrong answer on this species at this step. */
export const fires = (idea: MoIdea, step: MoPart) => (s: MoSpecies): boolean => firesOn(idea, [s], step).length > 0
/** `change(parent, δ, kind)`: the electron added or removed uses a bonding or an antibonding level. */
export function change(parent: MoSpecies, delta: 1 | -1, kind: 'bonding' | 'antibonding' | 'any'): boolean {
  const c = electronChange(parent, delta)
  if (!c) return false
  return kind === 'any' || (kind === 'bonding') === !levelParts(c.level).star
}

/** `item(id)` or `item(id, variant)`: a non-species item came up, with the answer kind it asked for where the ladder
 *  names one (L1's bonding or antibonding picture, L6's end-to-end, side-by-side or none picture). */
const item = (id: string, variant?: string): CoverKind => ({
  id: variant ? `item('${id}', '${variant}')` : `item('${id}')`,
  test: (x) => x.kind === 'item' && x.item === id && (variant === undefined || x.variant === variant),
})
/** Period 2 with 4 or fewer valence electrons: G2's short form (two pictures, ladder L9; steps-g1-g3.md §4.7). */
export const shortFormG2 = (s: MoSpecies): boolean => orderFor(s) !== '1s' && valenceElectrons(s) <= 4
/** A species run on G2's three-way pick, outside the spiral (ladder L9: short-form species are outside the streak). */
const threeWayKind = (id: string, f: (s: MoSpecies) => boolean): CoverKind => ({ id, test: (x) => x.kind === 'species' && !x.spiral && !shortFormG2(x.s) && f(x.s) })
const kind = (id: string, f: (s: MoSpecies) => boolean): CoverKind => ({ id, test: sp(f) })
const seriesKind = (id: 'zero' | 'tie'): CoverKind => ({
  id: `series(${id})`,
  test: (x) => {
    if (x.kind !== 'series') return false
    if (id === 'zero') return x.list.some((s) => bondOrder(fill(s).fill, orderFor(s)) === 0)
    return rank(x.list, 'bond-order').groups.some((g) => g.length > 1)
  },
})
const changeKind = (delta: 1 | -1, k: 'bonding' | 'antibonding' | 'any'): CoverKind => ({
  id: `change(parent, ${delta > 0 ? '+1' : '-1'}, ${k})`,
  test: (x) => x.kind === 'change' && x.delta === delta && change(x.parent, delta, k),
})

// ---------------------------------------------------------------------------------------------
// shots (platform.md §6.1 "The Shots data"; PM-2026-11-27-shots)

/** Every shot of DS §5.2. A part is the row's second name (`H5.pick`); `main` is the film of a shot that has one. */
export type ShotId = 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6' | 'H7' | 'H8' | 'H9' | 'H10' | 'H-BOND'
/** Where a shot is asked. `last-miss` is the wrong answer that ends an item's tries and hands the answer over
 *  (G5.2's first-pick-final wrong, G4.4's and G7.2's second try; PM-2026-11-27-shots S-5). */
export type ShotContext = 'step' | 'spiral' | 'free' | 'waves' | 'practice' | 'quiz' | 'reopened' | 'third-miss' | 'last-miss' | 'filled-in' | 'gate' | 'placement' | 'done-before' | 'practice-again' | 'play-again'
export const SHOT_CONTEXTS: readonly ShotContext[] = ['step', 'spiral', 'free', 'waves', 'practice', 'quiz', 'reopened', 'third-miss', 'last-miss', 'filled-in', 'gate', 'placement', 'done-before', 'practice-again', 'play-again']
export type ShotPlay = 'full' | 'short' | 'end'

/**
 * One rule, matched top down, first match wins. A field left out matches anything, `part` included; a rule for a
 * main film alone names `part: 'main'`. `species` holds `moId` text (`'O2'`, `'C2 4+'`). `play: 'none'` plays
 * nothing; `instead` plays another shot or part (`'H9.chips'`) at `play`; `then` follows on where the first one's
 * C ends. A rule that names a step carries `contexts: ['step']` (plus `'spiral'` where it covers spiral items),
 * so the miss contexts fall through to R5's end frame (PM-2026-11-27-shots S-5).
 */
export type ShotRule = {
  readonly shot: ShotId
  readonly part?: string
  readonly phases?: readonly Phase[]
  readonly contexts?: readonly ShotContext[]
  readonly species?: string | readonly string[]
  /** A sub-step id ('G5.2') or a screen id ('F2-4'), compared with the place's step as text. */
  readonly step?: string
  readonly play: ShotPlay | 'none'
  readonly instead?: string
  readonly then?: { readonly shot: ShotId; readonly part?: string; readonly play: ShotPlay }
}

/** A shot place's species (moId text, `'O2 2+'`) from the store's moKey (`'o2-m2'`); null for no species or an item. */
export function placeSpecies(key: string | null): string | null {
  if (!key) return null
  const p = parseMoKey(key)
  return p.ok ? moId(p.s) : null
}

const STEP: readonly ShotContext[] = ['step']
const STEP_SPIRAL: readonly ShotContext[] = ['step', 'spiral']
/** Every context but `reopened`: the play-once shots play nowhere else, and a reopened lesson shows the end frame. */
const NOT_REOPENED: readonly ShotContext[] = SHOT_CONTEXTS.filter((c) => c !== 'reopened')

/** S-8: short-form G2 (4 or fewer valence electrons, period 2) plays no H5, since both orders give the same fill
 *  (steps-g1-g3.md §4.7). Sits first in every lesson list that names `H5.pick`, and in the module-wide list. */
const SHORT_FORM_G2: ShotRule = { shot: 'H5', part: 'pick', contexts: STEP_SPIRAL, step: 'G2', species: ['Li2', 'Li2+', 'Be2', 'Be2+', 'C2 4+'], play: 'none' }
/** A 1s diagram pick has no order switch: no H5 (ladder L9 "H5 short on every right period 2 pick"). */
const PERIOD1_G2: ShotRule = { shot: 'H5', part: 'pick', contexts: STEP_SPIRAL, step: 'G2', species: ['H2', 'H2+', 'H2-', 'He2', 'He2+', 'He2 2+'], play: 'none' }
/** S-15: a filled-in G2 (L7, L8, and period 1 before L9) plays nothing; the draw-in (DS §4.8) is the film. In the
 *  lists of L2 to L8 (where G2 is P), so a filled-in G2 from L9 on falls to R5's end frame. */
const FILLED_IN_G2: ShotRule = { shot: 'H5', contexts: ['filled-in'], play: 'none' }
/** M-SRC (SOURCES-2026-11-30 §Q36, lead ruling 2026-11-30): no magnet beat on a bond order 0 species. OS 8.4 says Be2
 *  and Ne2 "do not exist" and helium "exists as discrete atoms", so the app never shows a magnet acting on one. Typed by hand: He2, Be2, Ne2 (OS 8.4), C2 4+
 *  (S29) and the pool's 4 and 16 electron ions (derived); every context, first in each list that names `H7.magnet`. */
export const BOND_ORDER_0_MAGNET: ShotRule = { shot: 'H7', part: 'magnet', species: ['He2', 'Be2', 'Ne2', 'C2 4+', 'H2 2-', 'Li2 2-', 'B2 2+', 'F2 2-'], play: 'none' }
/** Every lesson gate closes with H9 (ladder §2.3); L14 has its own gate rule. */
const GATE_H9: ShotRule = { shot: 'H9', part: 'main', contexts: ['gate'], play: 'full' }

/** The module-wide rules, read after the lesson's own list (platform.md §6.1 exceptions table). */
export const MODULE_SHOTS: readonly ShotRule[] = [
  BOND_ORDER_0_MAGNET,
  SHORT_FORM_G2,
  PERIOD1_G2,
  // H9's other places (ladder §2.3; DS §5.2 H9 "Other places"; RULINGS X-M2)
  { shot: 'H9', contexts: ['placement', 'done-before'], play: 'full', instead: 'H9.chips' },
  { shot: 'H9', contexts: ['practice-again'], play: 'full', instead: 'H9.again' },
  { shot: 'H9', contexts: ['reopened'], play: 'end' },
  // H2's 3D combine: short wherever the card opens, full from "Play again" (DS §5.2 H2; board-and-sim.md §8.5)
  { shot: 'H2', part: 'combine3d', contexts: ['play-again'], play: 'full' },
  { shot: 'H2', part: 'combine3d', contexts: ['step', 'spiral', 'free'], play: 'short' },
  // H4, H7's main film and H10 play once: none outside their lesson row's place (DS §5.2 H4, H7, H10)
  { shot: 'H4', contexts: NOT_REOPENED, play: 'none' },
  { shot: 'H7', part: 'main', contexts: NOT_REOPENED, play: 'none' },
  { shot: 'H10', contexts: NOT_REOPENED, play: 'none' },
]

/** R5's home of each shot part: the lesson that teaches the idea (full there in worked and faded). Null: the part
 *  has no full place by R5 (only a rule gives it one). */
export const SHOT_HOME: Readonly<Record<string, LessonId | null>> = {
  'H1.add': 'L1',
  'H1.cancel': 'L1',
  'H2.bloom': 'L1',
  'H2.node': 'L1',
  'H2.zero': null,
  'H2.combine3d': null,
  'H3.forms': 'L3',
  'H3.apart': 'L3',
  H4: 'L6',
  'H5.morph': 'L9',
  'H5.pick': 'L9',
  'H5.swap': null,
  'H6.leave': 'L12',
  'H6.order': 'L12',
  H7: 'L10',
  'H7.magnet': 'L5',
  'H8.rank': 'L13',
  'H8.length': 'L13',
  H9: null,
  'H9.chips': null,
  'H9.again': null,
  'H9.lead': null,
  H10: 'L14',
  'H-BOND': 'L4',
}

// ---------------------------------------------------------------------------------------------
// lessons

export type Pools = {
  /** Species as `moKey`, items as `item:<id>`, a series as `series:<moKey>,<moKey>,...`, in the ladder's order.
   *  An empty phase is skipped (`phasesOf`). */
  readonly worked: readonly string[]
  readonly faded: readonly string[]
  readonly independent: readonly string[]
  readonly spiral: readonly string[]
}

export type Lesson = {
  readonly id: LessonId
  /** The ladder's full title ("Ready check"); the screen's words come from words.ts. */
  readonly title: string
  readonly k: readonly KId[]
  /** Per sub-step; a lesson with no guided steps has every one H and runs `items`. */
  readonly steps: Readonly<Record<SubStep, StepState>>
  /** Non-species items that are the lesson's new step (L0, L1, L2, L6, L10, X1, X2), and their state. */
  readonly items?: readonly string[]
  readonly pools: Pools
  /** Clean tries in a row the gate needs (§2.3). L10: one pass (1). X2: one pass, twice (2). */
  readonly streak: number
  /** What a clean try covers (§2.3): these sub-steps right on the first try with no hint, and with `items` true,
   *  the lesson's items too. L10 names both: O2's G5.1 and G5.2 and the three compare items (ladder L10 gate). */
  readonly clean: Clean
  /** Every kind must come up before the gate closes (M-0011). */
  readonly coverage: readonly CoverKind[]
  /** L0 only: three item sets, each with its own pools, streak and coverage; H9 when all three close (ladder L0). */
  readonly sets?: readonly LessonSet[]
  /** Sub-steps asked on one member of a series only (ladder L13: G6 R on one member). */
  readonly once?: readonly SubStep[]
  /** Pool entries that wait on a check before they run (ladder X1: O2 and B2 wait on the chem check). */
  readonly held?: readonly string[]
  readonly shots: readonly ShotRule[]
  /** The ladder's notes that the data cannot hold, word for word where short. */
  readonly notes?: readonly string[]
}

export type Clean = { readonly steps: readonly SubStep[]; readonly items: boolean }
export type LessonSet = { readonly id: string; readonly pools: Pools; readonly streak: number; readonly coverage: readonly CoverKind[] }
const steps = (...ids: SubStep[]): Clean => ({ steps: ids, items: false })
const ITEMS: Clean = { steps: [], items: true }

function states(given: Partial<Record<SubStep, StepState>>): Readonly<Record<SubStep, StepState>> {
  const out = {} as Record<SubStep, StepState>
  for (const s of SUB_STEPS) out[s] = given[s] ?? 'H'
  return out
}
const R_G1 = { G1a: 'R', G1b: 'R' } as const
const R_G4 = { 'G4.1': 'R', 'G4.2': 'R', 'G4.3': 'R', 'G4.4': 'R' } as const
const R_G5 = { 'G5.1': 'R', 'G5.2': 'R' } as const
const pools = (worked: readonly string[], faded: readonly string[], independent: readonly string[], spiral: readonly string[] = []): Pools => ({ worked, faded, independent, spiral })

/** Every species in L3 to L13's pools and series, once each, in pool order (tests/mo-flow checks it against them). */
export const CORE_RUN_SPECIES: readonly string[] = ['h2',  'he2',  'h2-p1',  'h2-m1',  'he2-p1',  'li2',  'be2',  'be2-p1',  'li2-p1',  'b2',  'c2',  'c2-p2',  'b2-p1',  'n2',  'c2-m1',  'f2',  'ne2',  'o2',  'f2-p2',  'o2-p1',  'n2-p1',  'o2-p2',  'n2-m2',  'c2-m2',  'f2-m1',  'f2-p1',  'o2-m2',  'n2-m1',  'c2-p1',  'o2-m1',  'c2-p4']
/** L14's runs of 5, in order (ladder L14 Pool): 4 species and one series each. */
export const L14_RUNS: readonly (readonly string[])[] = [
  ['h2', 'n2', 'o2', 'c2-m1', 'series:c2,c2-p2,c2-p4'],
  ['he2', 'b2', 'f2', 'o2-p1', 'series:o2-p2,o2,o2-m2'],
  ['h2-p1', 'li2', 'ne2', 'f2-p2', 'series:h2,h2-p1,h2-m1'],
  ['h2-m1', 'c2-p2', 'be2', 'o2-m2', 'series:li2,be2-p1,be2'],
  ['he2-p1', 'n2-m2', 'f2-m1', 'be2-p1', 'series:f2,f2-p1,f2-m1'],
  ['h2', 'b2-p1', 'o2', 'n2-p1', 'series:n2,n2-p1,n2-m1'],
  ['he2', 'c2-m2', 'o2-m1', 'c2-p2', 'series:b2,b2-p1'],
  ['h2-p1', 'c2', 'o2-p2', 'b2', 'series:f2-p1,f2'],
  ['he2-p1', 'li2-p1', 'f2-p1', 'o2', 'series:o2-p2,o2'],
  ['h2', 'c2-p1', 'n2-m1', 'f2-p2', 'series:c2-m1,c2-p1'],
  ['he2', 'c2-p4', 'o2-m2', 'o2', 'series:o2-p2,o2-p1,o2,o2-m1,o2-m2'],
]
const VALENCE = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'] as const
/** L0's three sets (ladder L0): (a) valence, faded O (F0-2), independent H to Ne (F0-4); (b) shapes, faded F0-3,
 *  independent F0-3i; (c) boxes, worked C (F0-0), faded N (F0-1), independent O then B to Ne (F0-1i). */
export const L0_SETS: readonly LessonSet[] = [
  {
    id: 'valence',
    pools: pools([], ['item:valence-O'], VALENCE.map((el) => `item:valence-${el}`)),
    streak: 2,
    coverage: [{ id: "item('valence-He') or item('valence-Li')", test: (x) => x.kind === 'item' && (x.item === 'valence-He' || x.item === 'valence-Li') }],
  },
  { id: 'shapes', pools: pools([], ['item:shapes-F0-3'], ['item:shapes-F0-3i']), streak: 2, coverage: [] },
  {
    id: 'boxes',
    pools: pools(['item:boxes-C'], ['item:boxes-N'], ['item:boxes-O', 'item:boxes-B', 'item:boxes-C', 'item:boxes-N', 'item:boxes-F', 'item:boxes-Ne']),
    streak: 2,
    coverage: [{ id: 'atomUnpaired(el) >= 2', test: (x) => x.kind === 'item' && /^boxes-(B|C|N|O|F|Ne)$/.test(x.item) && atomUnpaired(x.item.slice(6) as MoAtom) >= 2 }],
  },
]

export const LESSONS: Readonly<Record<LessonId, Lesson>> = {
  L0: {
    id: 'L0',
    title: 'Ready check',
    k: LESSON_K.L0,
    steps: states({}),
    items: ['valence', 'shapes', 'boxes'],
    // (a) valence: faded O (F0-2), independent H to Ne (F0-4); (b) shapes: faded F0-3, independent F0-3i;
    // (c) boxes: worked C (F0-0), faded N (F0-1), independent O then B to Ne (F0-1i)
    // the lesson's pools are the three sets' pools in order; each set runs and closes on its own (ladder L0 flow.ts data)
    pools: pools(L0_SETS.flatMap((x) => x.pools.worked), L0_SETS.flatMap((x) => x.pools.faded), L0_SETS.flatMap((x) => x.pools.independent)),
    streak: 2,
    clean: ITEMS,
    coverage: L0_SETS.flatMap((x) => x.coverage),
    sets: L0_SETS,
    shots: [GATE_H9],
  },
  L1: {
    id: 'L1',
    title: 'In phase or out of phase',
    k: LESSON_K.L1,
    steps: states({}),
    items: ['bonding', 'antibonding'],
    pools: pools(['item:F1-1', 'item:F1-2', 'item:F1-3'], ['item:F1-4', 'item:F1-5', 'item:F1-6'], ['item:F1-I']),
    // F1-I's picture is bonding or antibonding: the try reports it as the item's variant
    streak: 4,
    clean: ITEMS,
    coverage: [item('F1-I', 'bonding'), item('F1-I', 'antibonding')],
    shots: [
      { shot: 'H1', phases: ['worked'], contexts: STEP, play: 'full' },
      // S-14: H1 has no short; the independent sum is H2 short's B beat
      { shot: 'H1', contexts: STEP, play: 'none' },
      { shot: 'H2', part: 'bloom', phases: ['worked', 'faded'], contexts: STEP, play: 'full' },
      { shot: 'H2', part: 'node', phases: ['worked', 'faded'], contexts: STEP, play: 'full' },
      { shot: 'H2', part: 'bloom', phases: ['independent'], contexts: STEP, play: 'short' },
      { shot: 'H2', part: 'node', phases: ['independent'], contexts: STEP, play: 'short' },
      GATE_H9,
    ],
    notes: ['The node tap on an antibonding picture must also be right for the try to be clean.'],
  },
  L2: {
    id: 'L2',
    title: 'The 1s diagram',
    k: LESSON_K.L2,
    steps: states({ ...R_G1, G2: 'P' }),
    items: ['label', 'tap-bonding', 'mo-count'],
    pools: pools(['h2'], ['he2'], ['item:label', 'item:tap-bonding', 'item:mo-count']),
    streak: 2,
    clean: ITEMS,
    coverage: [item('label'), item('tap-bonding'), item('mo-count')],
    shots: [FILLED_IN_G2, GATE_H9],
    notes: ['A clean round is all three item kinds right on the first try; 2 clean rounds in a row.', 'G2 P: the line "Hydrogen and helium use the 1s diagram.", rail dot done with a lock (I-10).'],
  },
  L3: {
    id: 'L3',
    title: 'Fill the levels',
    k: LESSON_K.L3,
    steps: states({ ...R_G1, G2: 'P', G3: 'N' }),
    pools: pools(['h2'], ['he2'], ['h2-p1', 'h2-m1', 'he2-p1'], ['he2', 'h2']),
    streak: 2,
    clean: steps('G3'),
    coverage: [kind("hasIn(s, 'sigma1s-star')", (s) => hasIn(s, 'sigma1s-star'))],
    shots: [FILLED_IN_G2, 
      { shot: 'H3', part: 'forms', phases: ['worked'], contexts: STEP, play: 'full' },
      { shot: 'H3', part: 'apart', phases: ['faded'], contexts: STEP, play: 'full' },
      // independent fills play only the G3 right cascade (ladder L3)
      { shot: 'H3', phases: ['independent'], contexts: STEP_SPIRAL, play: 'none' },
      GATE_H9,
    ],
  },
  L4: {
    id: 'L4',
    title: 'Bond order',
    k: LESSON_K.L4,
    steps: states({ ...R_G1, G2: 'P', G3: 'R', 'G4.1': 'N', 'G4.2': 'N', 'G4.3': 'N', 'G4.4': 'N' }),
    // spiral from L3 (ladder L4): L3's species outside L4's own pool, so no pool entry waits as a spiral (M-0038)
    pools: pools(['item:F2-6', 'h2'], ['h2-p1'], ['h2-m1', 'he2-p1', 'he2'], ['h2', 'h2-p1']),
    streak: 2,
    clean: steps('G4.1', 'G4.2', 'G4.3', 'G4.4'),
    coverage: [kind('boHalf(s)', boHalf), kind('boZero(s)', boZero)],
    shots: [FILLED_IN_G2, 
      { shot: 'H-BOND', phases: ['worked', 'faded'], contexts: STEP, play: 'full' },
      { shot: 'H-BOND', contexts: STEP_SPIRAL, play: 'short' },
      { shot: 'H3', part: 'apart', contexts: STEP_SPIRAL, species: 'He2', step: 'G4.4', play: 'short' },
      GATE_H9,
    ],
    notes: ['G4.4 is asked on bond order 0 species only.', 'He2+ starts with a prediction (I-13).'],
  },
  L5: {
    id: 'L5',
    title: 'Unpaired electrons',
    k: LESSON_K.L5,
    steps: states({ ...R_G1, G2: 'P', G3: 'R', ...R_G4, 'G5.1': 'N', 'G5.2': 'N' }),
    // spiral from L3 and L4 (ladder L5): their species outside L5's own pool (M-0038)
    pools: pools(['h2'], ['h2-p1'], ['he2-p1', 'h2-m1', 'he2'], ['h2', 'h2-p1']),
    streak: 2,
    // G5.2 is logged for spiral and does not count toward the streak (MO-PLAN §6.4)
    clean: steps('G5.1'),
    coverage: [kind('para(s)', para), kind('dia(s)', dia)],
    shots: [FILLED_IN_G2, 
      { shot: 'H-BOND', contexts: STEP_SPIRAL, step: 'G4.3', play: 'short' },
      { shot: 'H3', part: 'apart', contexts: STEP_SPIRAL, species: 'He2', step: 'G4.4', play: 'short' },
      BOND_ORDER_0_MAGNET,
      // S-3: the magnet, full where magnetism is taught (worked, faded), short in the independent phase
      { shot: 'H7', part: 'magnet', phases: ['worked', 'faded'], contexts: STEP, step: 'G5.2', play: 'full' },
      { shot: 'H7', part: 'magnet', contexts: STEP_SPIRAL, step: 'G5.2', play: 'short' },
      GATE_H9,
    ],
  },
  L6: {
    id: 'L6',
    title: 'Two ways p orbitals combine',
    k: LESSON_K.L6,
    steps: states({}),
    items: ['end-to-end', 'side-by-side', 'none', 'p-count-atom', 'mo-count-six'],
    // worked F1-P1 and F1-P2 (the six combinations on two nitrogen atoms), faded F1-P3 (S20's three pairs) (ladder L6)
    pools: pools(['item:F1-P1', 'item:F1-P2'], ['item:F1-P3'], ['item:p-pair', 'item:p-count-atom', 'item:mo-count-six']),
    streak: 2,
    clean: ITEMS,
    coverage: [item('p-pair', 'end-to-end'), item('p-pair', 'side-by-side'), item('p-pair', 'none'), item('p-count-atom'), item('mo-count-six')],
    shots: [
      // H2 short on the flat view for each F1-P reveal (F1-P3 (b) its own short, `H2.zero`); S-16 the p-pair pictures
      { shot: 'H2', part: 'bloom', contexts: STEP, play: 'short' },
      { shot: 'H2', part: 'node', contexts: STEP, play: 'short' },
      { shot: 'H2', part: 'zero', contexts: STEP, play: 'short' },
      { shot: 'H2', part: 'combine3d', contexts: STEP, play: 'short' },
      { shot: 'H2', part: 'combine3d', contexts: ['play-again'], play: 'full' },
      { shot: 'H4', phases: ['worked'], contexts: STEP, play: 'full' },
      GATE_H9,
    ],
    notes: ["p-count-atom comes before mo-count-six in a run and never on the same screen (M-0015)."],
  },
  L7: {
    id: 'L7',
    title: 'Li2 and Be2',
    k: LESSON_K.L7,
    steps: states({ ...R_G1, G2: 'P', G3: 'N', ...R_G4, ...R_G5 }),
    pools: pools(['li2'], ['be2'], ['be2-p1', 'li2-p1', 'item:hold-be2'], ['he2', 'h2-m1']),
    streak: 2,
    clean: steps('G1a', 'G1b', 'G3'),
    coverage: [kind("element(s, 'Li')", (s) => element(s, 'Li')), kind("element(s, 'Be')", (s) => element(s, 'Be')), item('hold-be2')],
    shots: [FILLED_IN_G2, 
      { shot: 'H3', part: 'apart', contexts: STEP_SPIRAL, species: ['Be2', 'He2'], step: 'G4.4', play: 'short' },
      { shot: 'H-BOND', contexts: STEP_SPIRAL, play: 'short' },
      GATE_H9,
    ],
    notes: ["G2 P: the π2p-below-σ2p picture with the order-only line (words.ts).", "G1's trap is reachable on every species here (fires('core-counted', 'G1'))."],
  },
  L8: {
    id: 'L8',
    title: 'Two orbitals at the same height',
    k: LESSON_K.L8,
    steps: states({ ...R_G1, G2: 'P', G3: 'N', ...R_G4, ...R_G5 }),
    pools: pools(['b2'], ['c2'], ['c2-p2', 'b2-p1', 'n2', 'c2-m1'], ['be2-p1', 'h2-m1']),
    streak: 2,
    clean: steps('G3'),
    coverage: [kind("fires('paired-early', 'G3')", fires('paired-early', 'G3'))],
    shots: [FILLED_IN_G2, { shot: 'H-BOND', contexts: STEP_SPIRAL, play: 'short' }, GATE_H9],
    notes: ['B2 starts with a prediction.'],
  },
  L9: {
    id: 'L9',
    title: 'Which diagram?',
    k: LESSON_K.L9,
    steps: states({ ...R_G1, G2: 'N', G3: 'R', ...R_G4, ...R_G5 }),
    pools: pools(['f2'], ['ne2'], ['n2', 'f2', 'b2', 'c2', 'h2', 'he2-p1'], ['c2-p2', 'b2-p1', 'li2', 'be2']),
    streak: 3,
    clean: steps('G2'),
    coverage: [
      threeWayKind("onOrder(s, '1s')", (s) => onOrder(s, '1s')),
      threeWayKind("onOrder(s, 'mixed')", (s) => onOrder(s, 'mixed')),
      threeWayKind("onOrder(s, 'unmixed')", (s) => onOrder(s, 'unmixed')),
      threeWayKind('orderChangesMagnetism(s)', orderChangesMagnetism),
    ],
    shots: [
      SHORT_FORM_G2,
      PERIOD1_G2,
      { shot: 'H5', part: 'morph', phases: ['worked'], contexts: STEP, species: 'F2', play: 'full' },
      { shot: 'H5', part: 'pick', contexts: STEP_SPIRAL, step: 'G2', play: 'short' },
      { shot: 'H-BOND', contexts: STEP_SPIRAL, play: 'short' },
      { shot: 'H3', part: 'apart', contexts: STEP_SPIRAL, species: 'Ne2', step: 'G4.4', play: 'short' },
      GATE_H9,
    ],
    notes: ['Li2 and Be2 only as spiral species with the short-form G2, outside the streak.', 'N2 then F2 side by side in the independent phase.'],
  },
  L10: {
    id: 'L10',
    title: 'Oxygen: Lewis structure and MO diagram',
    k: LESSON_K.L10,
    steps: states({ ...R_G1, G2: 'R', G3: 'R', ...R_G4, ...R_G5 }),
    items: ['agree-N2', 'agree-F2', 'agree-O2'],
    // S-6: O2 runs as the faded phase; F2 2+ is the independent spiral
    pools: pools([], ['item:PR-O2-LEWIS', 'o2'], ['item:agree-N2', 'item:agree-F2', 'item:agree-O2', 'f2-p2']),
    streak: 1,
    clean: { steps: ['G5.1', 'G5.2'], items: true },
    coverage: [item('agree-N2'), item('agree-F2'), item('agree-O2')],
    shots: [
      SHORT_FORM_G2,
      PERIOD1_G2,
      { shot: 'H5', part: 'pick', contexts: STEP_SPIRAL, step: 'G2', play: 'short' },
      { shot: 'H-BOND', contexts: STEP_SPIRAL, play: 'short' },
      { shot: 'H7', part: 'main', contexts: STEP, species: 'O2', step: 'G5.1', play: 'full' },
      BOND_ORDER_0_MAGNET,
      // S-4: the magnet on O2 is full here (steps-g4-g7.md §5.2)
      { shot: 'H7', part: 'magnet', contexts: STEP, species: 'O2', step: 'G5.2', play: 'full' },
      GATE_H9,
    ],
    notes: ['One pass: O2 G5.1 and G5.2 and the three compare items right on the first try (open question 3).'],
  },
  L11: {
    id: 'L11',
    title: 'Write the MO configuration',
    k: LESSON_K.L11,
    steps: states({ ...R_G1, G2: 'R', G3: 'R', ...R_G4, ...R_G5, G6: 'N' }),
    pools: pools(['h2-m1'], ['be2'], ['li2', 'n2', 'o2', 'c2', 'f2', 'b2', 'item:reverse-q38'], ['h2']),
    streak: 2,
    clean: steps('G6'),
    coverage: [
      kind("onOrder(s, 'mixed') && hasIn(s, 'sigma2p')", (s) => onOrder(s, 'mixed') && hasIn(s, 'sigma2p')),
      kind("onOrder(s, 'unmixed') && hasIn(s, 'sigma2p')", (s) => onOrder(s, 'unmixed') && hasIn(s, 'sigma2p')),
    ],
    shots: [
      SHORT_FORM_G2,
      PERIOD1_G2,
      { shot: 'H5', part: 'pick', contexts: STEP_SPIRAL, step: 'G2', play: 'short' },
      { shot: 'H-BOND', contexts: STEP_SPIRAL, play: 'short' },
      { shot: 'H3', part: 'apart', contexts: STEP_SPIRAL, species: 'Be2', step: 'G4.4', play: 'short' },
      GATE_H9,
    ],
    notes: ["item('reverse-q38') once per run; G2 short form on Li2 and Be2."],
  },
  L12: {
    id: 'L12',
    title: 'Add or take away an electron',
    k: LESSON_K.L12,
    steps: states({ ...R_G1, G2: 'R', 'G3c.move': 'N', 'G3c.dir': 'N', G3: 'R', ...R_G4, ...R_G5, G6: 'R' }),
    pools: pools(['o2-p1'], ['n2-p1'], ['o2-p2', 'n2-m2', 'c2-m2', 'f2-m1', 'f2-p1', 'o2-m2', 'n2-m1', 'c2-p1', 'o2-m1']),
    streak: 2,
    clean: steps('G3c.move', 'G3c.dir'),
    coverage: [changeKind(-1, 'bonding'), changeKind(-1, 'antibonding'), changeKind(1, 'any')],
    shots: [
      SHORT_FORM_G2,
      PERIOD1_G2,
      { shot: 'H5', part: 'pick', contexts: STEP_SPIRAL, step: 'G2', play: 'short' },
      // X-M9: part 1 only on the app's worked O2+ move; never on a student move
      { shot: 'H6', part: 'leave', phases: ['worked'], contexts: STEP, species: 'O2+', play: 'full' },
      { shot: 'H6', part: 'leave', contexts: STEP_SPIRAL, play: 'none' },
      { shot: 'H6', part: 'order', phases: ['worked', 'faded'], contexts: STEP, play: 'full' },
      { shot: 'H6', part: 'order', contexts: STEP_SPIRAL, play: 'short' },
      GATE_H9,
    ],
    notes: ['O2+ and N2+ start from their parents with a prediction (PR-O2-PLUS).', "The pool holds N2 2- and O2 2+, where fires('order-by-electron-count', 'G2') is true (not a gate condition)."],
  },
  L13: {
    id: 'L13',
    title: 'Compare a series',
    k: LESSON_K.L13,
    steps: states({ ...R_G1, G2: 'R', G3: 'R', ...R_G4, ...R_G5, G6: 'R', 'G7.1': 'N', 'G7.2': 'N' }),
    pools: pools(
      ['series:c2,c2-p2,c2-p4'],
      ['series:o2-p2,o2,o2-m2'],
      [
        'series:h2,h2-p1,h2-m1',
        'series:li2,be2-p1,be2',
        'series:f2,f2-p1,f2-m1',
        'series:n2,n2-p1,n2-m1',
        // the four HW Q50 pairs
        'series:b2,b2-p1',
        'series:f2-p1,f2',
        'series:o2-p2,o2',
        'series:c2-m1,c2-p1',
        // last
        'series:o2-p2,o2-p1,o2,o2-m1,o2-m2',
      ],
    ),
    once: ['G6'],
    streak: 2,
    clean: steps('G7.1', 'G7.2'),
    coverage: [seriesKind('zero'), seriesKind('tie')],
    shots: [
      { shot: 'H8', phases: ['worked', 'faded'], contexts: STEP, play: 'full' },
      { shot: 'H8', contexts: STEP_SPIRAL, play: 'short' },
      { shot: 'H3', part: 'apart', contexts: STEP_SPIRAL, play: 'short' },
      GATE_H9,
    ],
    notes: ['The length question only when every member is the same element (Li2, Be2+, Be2: no length question).'],
  },
  L14: {
    id: 'L14',
    title: 'Every step on your own',
    k: LESSON_K.L14,
    steps: states({ ...R_G1, G2: 'R', 'G3c.move': 'R', 'G3c.dir': 'R', G3: 'R', ...R_G4, ...R_G5, G6: 'R', 'G7.1': 'R', 'G7.2': 'R' }),
    // every core species of L3 to L13's pools and L13's series, in runs of 5 (ladder L14; lead ruling on review
    // w4b-mguided-code B5): each run holds a period 1 species, one on each period 2 order, an ion, an even count
    // with unpaired electrons and one series. Every species of CORE_RUN_SPECIES comes up at least once.
    pools: pools([], [], L14_RUNS.flat()),
    streak: 3,
    clean: steps(...SUB_STEPS),
    coverage: [
      kind("onOrder(s, '1s')", (s) => onOrder(s, '1s')),
      kind("onOrder(s, 'mixed')", (s) => onOrder(s, 'mixed')),
      kind("onOrder(s, 'unmixed')", (s) => onOrder(s, 'unmixed')),
      kind('an ion', (s) => s.charge !== 0),
      kind('even count with para(s)', (s) => valenceElectrons(s) % 2 === 0 && para(s)),
      { id: 'one series', test: (x) => x.kind === 'series' },
    ],
    // Listed by name with no catch-all (RULINGS X-M3, X2-M7; lead 2026-11-27): each step rule carries contexts
    shots: [
      SHORT_FORM_G2,
      PERIOD1_G2,
      { shot: 'H2', contexts: STEP, play: 'short' },
      { shot: 'H3', part: 'apart', contexts: STEP, play: 'short' },
      { shot: 'H5', part: 'pick', contexts: STEP, play: 'short' },
      { shot: 'H6', part: 'order', contexts: STEP, play: 'short' },
      BOND_ORDER_0_MAGNET,
      { shot: 'H7', part: 'magnet', contexts: STEP, play: 'short' },
      { shot: 'H8', contexts: STEP, play: 'short' },
      { shot: 'H-BOND', contexts: STEP, play: 'short' },
      { shot: 'H6', part: 'leave', play: 'none' },
      { shot: 'H4', play: 'none' },
      { shot: 'H7', part: 'main', play: 'none' },
      { shot: 'H9', part: 'lead', contexts: ['gate'], play: 'full', then: { shot: 'H10', play: 'full' } },
      // S-11: reopened L14 shows both end frames
      { shot: 'H9', part: 'lead', contexts: ['reopened'], play: 'end', then: { shot: 'H10', play: 'end' } },
    ],
    notes: ['Runs of 5; L1 to L13 known first; no worked or faded phase.'],
  },
  // ---- M-EXTRAS: the extras after the core (DECISIONS Q57), with the lead's rulings of 2026-11-30 (SOURCES §Q57): the
  // X1 pool is closed-shell, O2 and B2 out. CN- is an item (its two atoms are outside the core engine): its screen
  // shows S30's diagram filled, asks which atom sits higher, the count, the HOMO and the LUMO. N2, F2 and C2 run every
  // step they have (G2 filled in), then the HOMO and LUMO on their own diagram. X2 is one ozone entry whose parts are
  // the item kinds (nodes to levels, the π count and fill, the level type, the O–O bond order): one clean pass, twice.
  X1: {
    id: 'X1',
    title: 'Two different atoms, HOMO and LUMO',
    k: LESSON_K.X1,
    steps: states({ ...R_G1, G2: 'P', G3: 'R', ...R_G4, ...R_G5 }),
    items: ['homo', 'lumo'],
    pools: pools(['item:x1-cn'], ['n2'], ['item:x1-cn', 'f2', 'c2']),
    streak: 2,
    clean: ITEMS,
    coverage: [item('x1-cn'), { id: 'one homonuclear species', test: (x) => x.kind === 'species' }],
    shots: [FILLED_IN_G2, GATE_H9],
  },
  X2: {
    id: 'X2',
    title: "Ozone's pi electrons and resonance",
    k: LESSON_K.X2,
    steps: states({}),
    items: ['nodes-to-level', 'fill-pi', 'level-type', 'oo-bond-order'],
    pools: pools([], [], ['item:ozone']),
    streak: 2,
    clean: ITEMS,
    coverage: [item('ozone')],
    shots: [GATE_H9],
    notes: ['Streak: one pass, twice.'],
  },
  // ---- end M-EXTRAS
}

/** A lesson's phases in order; L14 runs only its independent runs (ladder L14). */
/** A lesson's (or an L0 set's) phases in order: the ones whose pool is not empty, so no student sees an empty phase
 *  or its phase-change film (ladder §2.2). L10 starts faded (S-6); L14 and X2 run only the independent phase. */
export function phasesOf(id: LessonId, set?: string): readonly Phase[] {
  const p = set ? LESSONS[id].sets?.find((x) => x.id === set)?.pools : LESSONS[id].pools
  if (!p) throw new Error(`no set ${set} in ${id}`)
  return (['worked', 'faded', 'independent'] as const).filter((ph) => p[ph].length > 0)
}

/** Missed species come back after this many others (ladder §2.3, A-25). */
/** When both apply, the 3-species rule wins (ladder §2.3, A-25). */
export const RETURN_AFTER = { firstTryMissOrHint: 1, thirdMiss: 3, both: 3 } as const
/** About 1 in 4 species in an independent phase comes from an earlier lesson's pool (§2.4). */
export const SPIRAL_SHARE = 0.25
/** A review step missed first try on 2 of the last 3 species inserts a refresher item (§2.4). */
/** A missed refresher marks the lesson "practice again" and its gate reopens at 2 clean tries (§2.4). */
export const REFRESHER = { misses: 2, of: 3, reopenStreak: 2 } as const
