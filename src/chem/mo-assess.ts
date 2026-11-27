// Per-step checks for the MO module and the wrong ideas they name: what is still wrong with a student's
// answer, in the order a student should fix it. Pure functions over the types in ./mo.
//
// W0 hooks (2026-11-26): the types and the function signatures are the contract. Every function throws
// "not built" until package E-ENG (W1, team chem) writes it test first. Learning design reviews this file:
// each MoIdea is a teaching guess, and its card text lives in the module, never here.
import type {
  AoPick,
  AtomFill,
  Combination,
  ConfigChipTerm,
  LevelId,
  Magnetism,
  MoAtom,
  MoAttempt,
  MoOrder,
  MoPart,
  MoSpecies,
  MoStep,
  Fill,
  OrbitalKey,
  RankKey,
  UnpairedMark,
} from './mo'

function notBuilt(): never {
  throw new Error('not built')
}

/** Every wrong idea the engine detects, by a descriptive id. The learning team's catalog numbers them; a renumbering there never touches this list. */
export type MoIdea =
  | 'atomic-number'
  | 'helium-as-8'
  | 'full-shells'
  | 'one-atom'
  | 'core-counted'
  | 'charge-left-out'
  | 'charge-wrong-way'
  | 'charge-per-atom'
  | 'short-of-8'
  | 'p-only'
  | 'unpaired-atom'
  | 'subscript-as-count'
  | 'full-shell-zero'
  | 'sigma-below-pi'
  | 'mixed-everywhere'
  | 'order-by-electron-count'
  | 'charge-changes-order'
  | 'one-s-on-period-2'
  | 'period-2-order-for-1s'
  | 'p-orbitals-miscounted'
  | 'in-phase-cancels'
  | 'node-at-nucleus'
  | 'out-of-phase-nothing'
  | 'fewer-mos'
  | 'node-is-bond'
  | 'phase-as-charge'
  | 'any-two-combine'
  | 'sigma-pi-swapped'
  | 'pi-node-antibonding'
  | 'sort-swapped'
  | 'antibonding-below'
  | 'sigma-above-atoms'
  | 'sigma-level-with-atoms'
  | 'left-on-atoms'
  | 'wrong-total'
  | 'spread-across-levels'
  | 'bonding-first'
  | 'top-first'
  | 'other-order'
  | 'pi-one-orbital'
  | 'gap-at-bottom'
  | 'skipped-level'
  | 'paired-early'
  | 'singles-opposite'
  | 'same-spin-pair'
  | 'over-full'
  | 'added-too-high'
  | 'antibonding-ignored'
  | 'antibonding-added'
  | 'not-halved'
  | 'low-star-bonding'
  | 'rounded'
  | 'backwards'
  | 'tallies-swapped'
  | 'levels-not-electrons'
  | 'antibonding-not-all-full'
  | 'bonding-is-enough'
  | 'any-antibonding-breaks'
  | 'even-means-paired'
  | 'paired-marked'
  | 'half-pair-marked'
  | 'terms-swapped'
  | 'counted-levels'
  | 'top-level-electrons'
  | 'odd-can-be-paired'
  | 'other-order-config'
  | 'per-orbital-count'
  | 'atom-config'
  | 'empty-listed'
  | 'core-listed'
  | 'config-of-wrong-total'
  | 'capacity-superscript'
  | 'star-before-partner'
  | 'term-count'
  | 'length-backwards'
  | 'more-electrons-stronger'
  | 'removing-strengthens'
  | 'one-changes-nothing'
  | 'more-pi-weaker'
  | 'no-bond-ranked'
  | 'p-before-s'
  | 'skipped-1s'

export type FactValue = number | string | boolean | readonly string[] | Readonly<Record<string, number | string>>
export type Check = { right: true } | { right: false; ideas: readonly MoIdea[]; ambiguous: boolean; facts?: Readonly<Record<string, FactValue>> }

export type FillIssue =
  | { kind: 'on-atoms'; count: number; idea: 'left-on-atoms' }
  | { kind: 'total'; have: number; need: number; ideas: readonly MoIdea[] }
  | { kind: 'over-full'; keys: readonly OrbitalKey[] }
  | { kind: 'same-spin'; keys: readonly OrbitalKey[] }
  | { kind: 'aufbau'; idea: MoIdea; room: readonly OrbitalKey[]; above: readonly OrbitalKey[] }
  | { kind: 'hund-pair'; level: LevelId; hidesUnpaired: number }
  | { kind: 'hund-spin'; level: LevelId }
export interface FillAssessment {
  issues: readonly FillIssue[]
  complete: boolean
}
export interface RankCheck {
  right: boolean
  tieMissed: boolean
  ideas: readonly MoIdea[]
}
/** [TBD: the engine plan names this type without a shape. E-ENG sets it, with the lead, before W4a.] */
export interface AtomAssessment {
  complete: boolean
  ideas: readonly MoIdea[]
}

// ---- G1 to G7 on one species

export function checkAtomCount(_el: MoAtom, _answer: number, _formulaShown?: boolean): Check {
  return notBuilt()
}
export function checkTotal(_s: MoSpecies, _answer: number): Check {
  return notBuilt()
}
export function checkOrder(_s: MoSpecies, _pick: MoOrder): Check {
  return notBuilt()
}
export function checkChange(_s: MoSpecies, _delta: 1 | -1, _level: LevelId, _direction: 'up' | 'down' | 'same'): Check {
  return notBuilt()
}
export function assessFill(_s: MoSpecies, _order: MoOrder, _f: Fill, _onAtoms?: number): FillAssessment {
  return notBuilt()
}
export function checkSort(_s: MoSpecies, _level: LevelId, _tally: 'bonding' | 'antibonding'): Check {
  return notBuilt()
}
export function checkTallies(_s: MoSpecies, _nb: number, _na: number): Check {
  return notBuilt()
}
export function checkBondOrder(_s: MoSpecies, _answer: number): Check {
  return notBuilt()
}
export function checkForms(_s: MoSpecies, _answer: boolean): Check {
  return notBuilt()
}
export function checkUnpairedMarks(_s: MoSpecies, _order: MoOrder, _board: Fill, _marks: readonly UnpairedMark[]): Check {
  return notBuilt()
}
export function checkLevelCount(_s: MoSpecies, _level: LevelId, _answer: number): Check {
  return notBuilt()
}
export function checkUnpaired(_s: MoSpecies, _answer: number): Check {
  return notBuilt()
}
export function checkMagnetism(_s: MoSpecies, _answer: Magnetism, _unpairedGiven?: number): Check {
  return notBuilt()
}
export function checkConfig(_s: MoSpecies, _answer: readonly ConfigChipTerm[]): Check {
  return notBuilt()
}
/** The answer holds moKeys, best first; a group holds a tie. */
export function checkRanking(_list: readonly MoSpecies[], _key: RankKey, _answer: readonly (readonly string[])[]): RankCheck {
  return notBuilt()
}
/** The pick is a moKey. */
export function checkStrongest(_list: readonly MoSpecies[], _key: RankKey, _pick: string): Check {
  return notBuilt()
}
export function assessAtomFill(_el: MoAtom, _f: AtomFill): AtomAssessment {
  return notBuilt()
}
export function assessAttempt(_s: MoSpecies, _a: MoAttempt): { parts: Partial<Record<MoPart, Check>>; next: MoPart | 'done' } {
  return notBuilt()
}

// ---- picks with no species

export type AxisSpot = 'left-nucleus' | 'halfway' | 'right-nucleus' | 'past-right'
export type NodeQuestion = { phase: 'same'; answer: 'bigger' | 'zero' | 'same' } | { phase: 'opposite'; answer: AxisSpot }
export function checkPCount(_ask: 'one-p' | 'per-atom', _answer: number): Check {
  return notBuilt()
}
export function checkCombine(_a: AoPick, _b: AoPick, _answer: Combination): Check {
  return notBuilt()
}
export function checkShapeLabel(_shape: Combination, _answer: 'bonding' | 'antibonding'): Check {
  return notBuilt()
}
export function checkMoCount(_aos: number, _answer: number): Check {
  return notBuilt()
}
export function checkNodeAt(_q: NodeQuestion): Check {
  return notBuilt()
}
export function checkSplit(_orbital: 'bonding' | 'antibonding', _height: 'below' | 'at' | 'above'): Check {
  return notBuilt()
}
export function checkStack(_order: MoOrder, _stack: readonly LevelId[]): Check {
  return notBuilt()
}

// ---- what each idea predicts

/** For one species and step or part, the wrong answer each idea gives, only where it differs from the right one. */
export function predicted(_s: MoSpecies, _step: MoStep | MoPart): Partial<Record<MoIdea, number | string>> {
  return notBuilt()
}
/** Members of the list on which the idea gives a wrong answer at all. */
export function firesOn(_idea: MoIdea, _list: readonly MoSpecies[], _step?: MoStep | MoPart): readonly MoSpecies[] {
  return notBuilt()
}
/** A fill written as one ASCII string, orbital keys bottom to top with counts. */
export function boardKey(_f: Fill, _order: MoOrder): string {
  return notBuilt()
}
