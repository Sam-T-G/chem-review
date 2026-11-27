// The molecular orbital (MO) engine: species, the two period 2 orders and the 1s diagram, filling,
// bond order, magnetism, configuration strings, moves on a fill and ranking a series. Pure functions
// over plain data, like the rest of src/chem/.
//
// W0 hooks (2026-11-26): the types and the function signatures are the contract the MO module and the
// tests build against. Every function throws "not built" until package E-ENG (W1, team chem) writes it
// test first, with each expected answer taken from a source (C2, `docs/chemistry/sources.md`).
// The atom table `MO_ATOMS`, `MO_MAX_CHARGE` and `DEFAULT_MO_CONVENTION` hold chemistry facts, so E-ENG
// adds them with their sources (C3). A change to a type or a signature here goes through the lead.
import type { FillIssue } from './mo-assess'

function notBuilt(): never {
  throw new Error('not built')
}

// ---- atoms and species

export type MoAtom = 'H' | 'He' | 'Li' | 'Be' | 'B' | 'C' | 'N' | 'O' | 'F' | 'Ne'
export interface MoAtomInfo {
  symbol: MoAtom
  name: string
  z: number
  period: 1 | 2
  group: number
  /** Electrons in the outer shell of the neutral atom. */
  valence: number
  /** Ground state, outer shell only: { '1s': 2 } for He, { '2s': 2, '2p': 4 } for O. */
  outer: Partial<Record<'1s' | '2s' | '2p', number>>
}

/** Two atoms and a charge. Core scope: atoms[0] === atoms[1]. The tuple shape leaves room for a two-element ion later. */
export interface MoSpecies {
  atoms: readonly [MoAtom, MoAtom]
  charge: number
}

export type MoRefusal = 'format' | 'element' | 'not-diatomic' | 'heteronuclear' | 'charge' | 'no-electrons' | 'too-many-electrons'
export type MoParse = { ok: true; s: MoSpecies } | { ok: false; why: MoRefusal }

/** True for the species every hand-worked table covers. */
export function inCoreScope(_s: MoSpecies): boolean {
  return notBuilt()
}

// ---- diagrams

/** '1s' is the period 1 diagram; 'mixed' has π2p below σ2p, 'unmixed' has σ2p below π2p. */
export type MoOrder = '1s' | 'mixed' | 'unmixed'
/** One height on the diagram. A π level is one height holding two orbitals. ASCII with no spaces, so an id list never splits one. */
export type LevelId = 'sigma1s' | 'sigma1s-star' | 'sigma2s' | 'sigma2s-star' | 'sigma2p' | 'pi2p' | 'pi2p-star' | 'sigma2p-star'
/** One orbital, one line on the diagram. */
export type OrbitalKey =
  | 'sigma1s'
  | 'sigma1s-star'
  | 'sigma2s'
  | 'sigma2s-star'
  | 'sigma2p'
  | 'pi2p-y'
  | 'pi2p-z'
  | 'pi2p-star-y'
  | 'pi2p-star-z'
  | 'sigma2p-star'

export interface DiagramLevel {
  level: LevelId
  /** 1 orbital for a σ level, 2 for a π level. */
  orbitals: readonly OrbitalKey[]
  kind: 'sigma' | 'pi'
  bonding: boolean
  /** The atomic orbitals it is made from. */
  from: '1s' | '2s' | '2p'
}
export interface Diagram {
  order: MoOrder
  /** Bottom to top. */
  levels: readonly DiagramLevel[]
  /** Each atom's atomic orbital set on the side columns, and the two MO levels its line sits between. */
  atomic: readonly { ao: '1s' | '2s' | '2p'; orbitals: 1 | 3; between: readonly [LevelId, LevelId] }[]
  /** Electrons the diagram holds: 4 for '1s', 16 for period 2. */
  capacity: number
}

export interface MoConvention {
  /** The last element whose diatomic uses the mixed order. */
  lastMixed: MoAtom
  /** An ion uses its element's diagram. The only value built. */
  ions: 'parent'
}

// ---- electrons on a diagram

export type Spin = 'up' | 'down'
/** Every orbital of the diagram in play, each with 0 to 2 spins. Keys not on the diagram are absent. */
export type Fill = Readonly<Partial<Record<OrbitalKey, readonly Spin[]>>>
export type FillOp = { ok: true; fill: Fill } | { ok: false; why: 'full' | 'empty' | 'not-on-diagram' | 'same-spin' }

export interface ConfigTerm {
  level: LevelId
  count: number
}
export type Magnetism = 'paramagnetic' | 'diamagnetic'

/** The reference answer for one species. */
export interface FilledDiagram {
  species: MoSpecies
  order: MoOrder
  fill: Fill
  electrons: number
  bonding: number
  antibonding: number
  /** Always a multiple of 0.5, exact in floating point. A plain number. */
  bondOrder: number
  /** Bond order above 0. */
  forms: boolean
  unpaired: number
  magnetism: Magnetism
  /** Occupied levels, bottom to top. */
  config: readonly ConfigTerm[]
  /** Electrons per level, for "how it is built" (D-0018). */
  tally: readonly { level: LevelId; n: number; bonding: boolean }[]
  /** Highest level with an electron; lowest level with an empty orbital. */
  homo: LevelId | null
  lumo: LevelId | null
}

// ---- a student's work on one species (G1 to G7)

export interface MoAttempt {
  atomCounts?: Partial<Record<MoAtom, number>>
  total?: number
  order?: MoOrder
  change?: { delta: 1 | -1; level: LevelId; direction: 'up' | 'down' | 'same' }
  fill?: Fill
  onAtoms?: number
  sort?: Partial<Record<LevelId, 'bonding' | 'antibonding'>>
  nb?: number
  na?: number
  bondOrder?: number
  hold?: boolean
  marks?: readonly UnpairedMark[]
  levelCounts?: Partial<Record<LevelId, number>>
  unpaired?: number
  magnetism?: Magnetism
  config?: readonly ConfigChipTerm[]
}
/** One G5.1 mark: an orbital line and which half of it ('left' is index 0 of that orbital's spins). */
export interface UnpairedMark {
  key: OrbitalKey
  spot: 'left' | 'right'
}
export type MoStep = 'G1' | 'G2' | 'G3c' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7'
/** The screens inside a step. ASCII with no spaces, so a part can sit in an id list. */
export type MoPart = 'G1' | 'G2' | 'G3' | 'G3c.move' | 'G3c.dir' | 'G4.1' | 'G4.2' | 'G4.3' | 'G4.4' | 'G5.1' | 'G5.2' | 'G6' | 'G7'
export type ConfigChip = LevelId | '1s' | '2s' | '2p'
export interface ConfigChipTerm {
  level: ConfigChip
  count: number
}

// ---- one atom's boxes

export type AtomBox = '1s' | '2s' | '2p-x' | '2p-y' | '2p-z'
export type AtomFill = Readonly<Partial<Record<AtomBox, readonly Spin[]>>>

// ---- comparing a series

export type RankKey = 'bond-order' | 'stability' | 'bond-strength' | 'bond-length'
export interface Ranking {
  key: RankKey
  /** Species keys (`moKey`), best first. A group holds a tie. */
  groups: readonly (readonly string[])[]
  /** bond-strength and bond-length only: species with bond order 0. */
  noBond: readonly string[]
  /** True when the series mixes elements. */
  mixedElements: boolean
}

// ---- parse and format

export function parseSpecies(_text: string): MoParse {
  return notBuilt()
}
/** 'O2', 'O2+', 'O2 2+': display and test names only (it can hold a space). */
export function moId(_s: MoSpecies): string {
  return notBuilt()
}
/** 'o2', 'o2-p1', 'o2-m1', 'he2-p1': every saved id and data-* value. */
export function moKey(_s: MoSpecies): string {
  return notBuilt()
}
export function parseMoKey(_key: string): MoParse {
  return notBuilt()
}
export function moFormulaHtml(_s: MoSpecies): string {
  return notBuilt()
}
export function moFormulaText(_s: MoSpecies): string {
  return notBuilt()
}
export function isIon(_s: MoSpecies): boolean {
  return notBuilt()
}
export function checkSpecies(_s: MoSpecies): MoRefusal | null {
  return notBuilt()
}

// ---- counts

export function valenceOf(_el: MoAtom): number {
  return notBuilt()
}
export function neutralValence(_s: MoSpecies): number {
  return notBuilt()
}
export function valenceElectrons(_s: MoSpecies): number {
  return notBuilt()
}
export function isoelectronicNeutral(_s: MoSpecies): MoSpecies | null {
  return notBuilt()
}

// ---- which diagram

export function orderFor(_s: MoSpecies, _conv?: MoConvention): MoOrder {
  return notBuilt()
}
/** mixed <-> unmixed; null for '1s'. */
export function otherOrder(_order: MoOrder): MoOrder | null {
  return notBuilt()
}

// ---- levels and the drawn diagram

export function levelsOf(_order: MoOrder): readonly DiagramLevel[] {
  return notBuilt()
}
export function diagram(_order: MoOrder): Diagram {
  return notBuilt()
}
export function levelOfOrbital(_key: OrbitalKey): LevelId {
  return notBuilt()
}

// ---- how two atomic orbitals combine

/** The bond runs along x. */
export type AoKind = 's' | 'px' | 'py' | 'pz'
export interface AoPick {
  ao: AoKind
  phase: 1 | -1
}
export type Combination = 'sigma' | 'sigma-star' | 'pi' | 'pi-star' | 'none'
export function combine(_a: AoPick, _b: AoPick): Combination {
  return notBuilt()
}
export function nodeBetweenNuclei(_c: Combination): boolean {
  return notBuilt()
}

// ---- fill

export function fill(_s: MoSpecies, _conv?: MoConvention): FilledDiagram {
  return notBuilt()
}
/** Aufbau and Hund for any electron count on a diagram. */
export function fillCount(_n: number, _order: MoOrder): Fill {
  return notBuilt()
}

// ---- bond order, unpaired, magnetism

/** (bonding − antibonding) / 2 */
export function bondOrder(_f: Fill, _order: MoOrder): number {
  return notBuilt()
}
export function unpairedCount(_f: Fill): number {
  return notBuilt()
}
export function magnetismOf(_unpaired: number): Magnetism {
  return notBuilt()
}

// ---- notation

export type Notation = 'slides' | 'xyz'
export function levelParts(_id: LevelId): { letter: 'σ' | 'π'; star: boolean; sub: '1s' | '2s' | '2p' } {
  return notBuilt()
}
export function levelText(_id: LevelId, _n?: Notation): string {
  return notBuilt()
}
export function configText(_c: readonly ConfigTerm[], _n?: Notation): string {
  return notBuilt()
}
export function configHtml(_c: readonly ConfigTerm[], _n?: Notation): string {
  return notBuilt()
}
export function boText(_bo: number, _style?: 'fraction' | 'decimal'): string {
  return notBuilt()
}
export type HalfParse = { ok: true; value: number } | { ok: false; why: 'format' | 'not-half' | 'negative' }
/** A typed bond order: '2', '2.5', '2,5', '2 1/2', '5/2', '2½', '½'. */
export function parseHalf(_text: string): HalfParse {
  return notBuilt()
}

// ---- moves on a fill

export function emptyFill(_order: MoOrder): Fill {
  return notBuilt()
}
export function addElectron(_f: Fill, _order: MoOrder, _key: OrbitalKey): FillOp {
  return notBuilt()
}
export function removeElectron(_f: Fill, _order: MoOrder, _key: OrbitalKey): FillOp {
  return notBuilt()
}
export function flipSpin(_f: Fill, _order: MoOrder, _key: OrbitalKey, _index: 0 | 1): FillOp {
  return notBuilt()
}

export type MoMove = { add: OrbitalKey } | { remove: OrbitalKey } | { move: { from: OrbitalKey; to: OrbitalKey } }
/** The next move the board accepts toward the right fill: what a hint names. */
export function nextMove(_s: MoSpecies, _order: MoOrder, _f: Fill): MoMove | null {
  return notBuilt()
}

// ---- free build readout

export interface FillReadout {
  electrons: number
  bonding: number
  antibonding: number
  bondOrder: number
  unpaired: number
  magnetism: Magnetism
  config: readonly ConfigTerm[]
  /** With an element: the charge this many electrons means, and whether it is in range. */
  charge: number | null
  inRange: boolean | null
  /** Aufbau and Hund issues on the board's own count. */
  issues: readonly FillIssue[]
}
export function readFill(_f: Fill, _order: MoOrder, _el?: MoAtom): FillReadout {
  return notBuilt()
}

// ---- adding or taking away one electron

export interface ElectronChange {
  result: MoSpecies
  level: LevelId
  bonding: boolean
  /** Bond orders. */
  before: number
  after: number
}
export function electronChange(_s: MoSpecies, _delta: 1 | -1): ElectronChange | null {
  return notBuilt()
}
export function chargesForBondOrder(_el: MoAtom, _bo: number): readonly number[] {
  return notBuilt()
}
export function isoelectronic(_a: MoSpecies, _b: MoSpecies): boolean {
  return notBuilt()
}

// ---- ranking a series

export function rank(_list: readonly MoSpecies[], _key: RankKey): Ranking {
  return notBuilt()
}

// ---- one atom's boxes

export function atomBoxes(_el: MoAtom): readonly AtomBox[] {
  return notBuilt()
}
export function atomGroundFill(_el: MoAtom): AtomFill {
  return notBuilt()
}
export function atomConfigText(_f: AtomFill): string {
  return notBuilt()
}
export function atomUnpaired(_el: MoAtom): number {
  return notBuilt()
}
