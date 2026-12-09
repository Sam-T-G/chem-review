// The molecular orbital (MO) engine: species, the two period 2 orders and the 1s diagram, filling,
// bond order, magnetism, configuration strings, moves on a fill and ranking a series. Pure functions
// over plain data, like the rest of src/chem/. No sentence comes out of it: it returns ids, numbers,
// level ids and notation strings, and every word a student reads lives in the module.
//
// The rules and where they come from (docs/chemistry/sources.md, "Molecular orbital theory", D-0041):
// - OpenStax Chemistry 2e, 8.4: lower orbitals fill first, one electron in each of a set of equal-energy
//   orbitals before any pairs, at most 2 electrons with opposite spins in one orbital; bond order is
//   ½(bonding − antibonding), and 0 means no stable bond; paramagnetic means at least one unpaired electron.
// - The course's chapter 8 slides: S24 draws π2p below σ2p for B2 to N2 and σ2p below π2p for O2 to Ne2
//   (S23 draws Li2 and Be2 with the first); S26 to S28 put each ion on its own element's diagram.
// - Period 2 diagrams hold the valence 2s and 2p only (8.4 "common to omit the core electrons"); period 1
//   species use the 1s diagram (8.4 Figures 8.35, 8.36).
// The expected answers live in tests/mo-pool.ts, worked by hand and checked by a second session.
import { chargeLabel, chargeWord } from './problems'
import type { FillIssue, MoIdea } from './mo-assess'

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
  /** Highest level with an electron; lowest level with no electrons in it (SOURCES Q57, lead W6 2026-12-09: a
   *  half-filled level is the HOMO, never the LUMO), as mo-ext.ts frontier() reads it. */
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

// ---- the atom table and the conventions (D-0041, D-0042)

function deepFreeze<T extends object>(o: T): T {
  for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v)
  return Object.freeze(o)
}

/** H to Ne, typed by hand because the app's `El` has no He, Li or Ne and stays closed (D-0042). Ground states
 *  and valence (the electrons in the outer shell) from OpenStax 2e 6.4; tests/mo-engine.test.ts checks H, Be, B,
 *  C, N, O and F against elements.data.json. */
export const MO_ATOMS: Record<MoAtom, MoAtomInfo> = deepFreeze({
  H: { symbol: 'H', name: 'hydrogen', z: 1, period: 1, group: 1, valence: 1, outer: { '1s': 1 } },
  He: { symbol: 'He', name: 'helium', z: 2, period: 1, group: 18, valence: 2, outer: { '1s': 2 } },
  Li: { symbol: 'Li', name: 'lithium', z: 3, period: 2, group: 1, valence: 1, outer: { '2s': 1, '2p': 0 } },
  Be: { symbol: 'Be', name: 'beryllium', z: 4, period: 2, group: 2, valence: 2, outer: { '2s': 2, '2p': 0 } },
  B: { symbol: 'B', name: 'boron', z: 5, period: 2, group: 13, valence: 3, outer: { '2s': 2, '2p': 1 } },
  C: { symbol: 'C', name: 'carbon', z: 6, period: 2, group: 14, valence: 4, outer: { '2s': 2, '2p': 2 } },
  N: { symbol: 'N', name: 'nitrogen', z: 7, period: 2, group: 15, valence: 5, outer: { '2s': 2, '2p': 3 } },
  O: { symbol: 'O', name: 'oxygen', z: 8, period: 2, group: 16, valence: 6, outer: { '2s': 2, '2p': 4 } },
  F: { symbol: 'F', name: 'fluorine', z: 9, period: 2, group: 17, valence: 7, outer: { '2s': 2, '2p': 5 } },
  Ne: { symbol: 'Ne', name: 'neon', z: 10, period: 2, group: 18, valence: 8, outer: { '2s': 2, '2p': 6 } },
})

/** The highest charge the parser takes, either sign: S28's C2 4+ is the largest charge in any source. This bounds
 *  the parser only; which species a screen may show is `inCoreScope`. */
export const MO_MAX_CHARGE = 4

/** D-0041: Li2 to N2 use the mixed order (S24 "B2 through N2", S23, OS 8.4 "Li through N"); an ion uses its own
 *  element's diagram (S26 to S28; OS 8.4 "adding or subtracting electrons from the diagram for the neutral molecule"). */
export const DEFAULT_MO_CONVENTION: MoConvention = Object.freeze({ lastMixed: 'N', ions: 'parent' })

const isAtom = (x: string): x is MoAtom => Object.prototype.hasOwnProperty.call(MO_ATOMS, x)
const capacityOf = (order: MoOrder) => (order === '1s' ? 4 : 16)
/** Valence electrons of a species, unchecked. */
const nOf = (s: MoSpecies) => MO_ATOMS[s.atoms[0]].valence + MO_ATOMS[s.atoms[1]].valence - s.charge

export function checkSpecies(s: MoSpecies): MoRefusal | null {
  const [a, b] = s.atoms
  if (!isAtom(a) || !isAtom(b)) return 'element'
  if (a !== b) return 'heteronuclear'
  if (!Number.isInteger(s.charge) || Math.abs(s.charge) > MO_MAX_CHARGE) return 'charge'
  const n = nOf(s)
  if (n <= 0) return 'no-electrons'
  if (n > capacityOf(MO_ATOMS[a].period === 1 ? '1s' : 'mixed')) return 'too-many-electrons'
  return null
}
/** Every function below takes a species that passed checkSpecies, and throws on one that did not (engine.md §5.1). */
function guard(s: MoSpecies): void {
  const why = checkSpecies(s)
  if (why !== null) throw new RangeError(`MO species out of range: ${why}`)
}

/** The species every hand table covers: charges 2− to 2+, plus C2 4+ (S28), and in range (C practice §2.1, §2.2).
 *  N2 4+, C2 4−, Ne2 4+, Li2 4− and O2 4+ parse and are outside it (M-0012). */
export function inCoreScope(s: MoSpecies): boolean {
  if (checkSpecies(s) !== null) return false
  return Math.abs(s.charge) <= 2 || (s.atoms[0] === 'C' && s.charge === 4)
}

// ---- parse and format

const SUBSCRIPT: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' }
const SUPERSCRIPT: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-', '−': '-' }
const SUP_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const sup = (n: number) => [...String(n)].map((d) => SUP_DIGITS[Number(d)]).join('')

/** One element symbol and its count: 'O2'. Two symbols are a heteronuclear species, or a second way to write one ('OO'). */
function checkParsed(atoms: string[], counts: (number | null)[], charge: number): MoParse {
  if (atoms.some((a) => !isAtom(a))) return { ok: false, why: 'element' }
  if (atoms.length > 1) return { ok: false, why: new Set(atoms).size > 1 ? 'heteronuclear' : 'format' }
  if (counts[0] === null) return { ok: false, why: 'format' }
  if (counts[0] !== 2) return { ok: false, why: 'not-diatomic' }
  if (Math.abs(charge) > MO_MAX_CHARGE) return { ok: false, why: 'charge' }
  const el = atoms[0] as MoAtom
  const s: MoSpecies = { atoms: [el, el], charge }
  const why = checkSpecies(s)
  return why === null ? { ok: true, s } : { ok: false, why }
}

/** Reads 'O2', 'O2+', 'O2 2+', 'O2^2+', 'O2(2+)', 'O2²⁺', 'O₂²⁺', with -, − or ⁻ for minus. A sign before the digit
 *  ('O2+2') is a format refusal, so a charge is written one way, as in problems.ts ids. */
export function parseSpecies(text: string): MoParse {
  const m = /^((?:[A-Z][a-z]?[0-9₀-₉]*)+)(.*)$/u.exec(text.trim())
  if (!m) return { ok: false, why: 'format' }
  const rest = [...m[2]!].map((c) => SUPERSCRIPT[c] ?? c).join('')
  const c = /^(?:|\s*([+-])|\s+(\d+)([+-])|\^(\d+)?([+-])|\((\d+)?([+-])\)|(\d+)([+-]))$/.exec(rest)
  if (!c) return { ok: false, why: 'format' }
  const size = c[2] ?? c[4] ?? c[6] ?? c[8]
  const sign = c[1] ?? c[3] ?? c[5] ?? c[7] ?? c[9]
  if (size !== undefined && Number(size) === 0) return { ok: false, why: 'format' }
  const charge = sign === undefined ? 0 : (sign === '+' ? 1 : -1) * Number(size ?? 1)
  const atoms: string[] = []
  const counts: (number | null)[] = []
  for (const t of m[1]!.matchAll(/([A-Z][a-z]?)([0-9₀-₉]*)/gu)) {
    atoms.push(t[1]!)
    const digits = [...t[2]!].map((d) => SUBSCRIPT[d] ?? d).join('')
    // a count with a leading zero ('O02', 'O0') is not a way to write a formula
    counts.push(digits === '' ? 1 : digits.startsWith('0') ? null : Number(digits))
  }
  return checkParsed(atoms, counts, charge)
}
/** 'O2', 'O2+', 'O2 2+', 'O2-': display and test names only (it can hold a space, M-0018). */
export function moId(s: MoSpecies): string {
  guard(s)
  const q = s.charge
  const sign = q > 0 ? '+' : '-'
  return `${s.atoms[0]}2${q === 0 ? '' : Math.abs(q) === 1 ? sign : ` ${Math.abs(q)}${sign}`}`
}
/** 'o2', 'o2-p1', 'o2-m1', 'he2-p1': every saved id and data-* value (C practice §2.4). */
export function moKey(s: MoSpecies): string {
  guard(s)
  const q = s.charge
  return `${s.atoms[0].toLowerCase()}2${q > 0 ? `-p${q}` : q < 0 ? `-m${-q}` : ''}`
}
export function parseMoKey(key: string): MoParse {
  const m = /^([a-z]{1,2})2(?:-([pm])([1-9][0-9]*))?$/.exec(key)
  if (!m) return { ok: false, why: 'format' }
  const el = m[1]!.charAt(0).toUpperCase() + m[1]!.slice(1)
  const charge = m[2] === undefined ? 0 : (m[2] === 'p' ? 1 : -1) * Number(m[3])
  return checkParsed([el], [2], charge)
}
export function moFormulaHtml(s: MoSpecies): string {
  guard(s)
  return `${s.atoms[0]}<sub>2</sub>${s.charge === 0 ? '' : `<sup>${chargeLabel(s.charge)}</sup>`}`
}
export function moFormulaText(s: MoSpecies): string {
  guard(s)
  return `${s.atoms[0]}2${s.charge === 0 ? '' : ` ${chargeWord(s.charge)}`}`
}
export function isIon(s: MoSpecies): boolean {
  guard(s)
  return s.charge !== 0
}

// ---- counts

export function valenceOf(el: MoAtom): number {
  return MO_ATOMS[el].valence
}
export function neutralValence(s: MoSpecies): number {
  guard(s)
  return valenceOf(s.atoms[0]) + valenceOf(s.atoms[1])
}
/** Neutral count minus the charge: add for anions, subtract for cations (OS 7.3; HW A "10 − 2 = 8" for N2 2+). */
export function valenceElectrons(s: MoSpecies): number {
  guard(s)
  return nOf(s)
}
/** The neutral homonuclear diatomic on the same row with the same count, or null (odd counts have none). */
export function isoelectronicNeutral(s: MoSpecies): MoSpecies | null {
  guard(s)
  const n = nOf(s)
  if (n % 2 !== 0) return null
  const period = MO_ATOMS[s.atoms[0]].period
  const el = (Object.keys(MO_ATOMS) as MoAtom[]).find((a) => MO_ATOMS[a].period === period && MO_ATOMS[a].valence === n / 2)
  return el === undefined ? null : { atoms: [el, el], charge: 0 }
}

// ---- which diagram

/** Period 1: the 1s diagram. Period 2: mixed up to `lastMixed` (N), unmixed after it. An ion uses its element's order (D2). */
export function orderFor(s: MoSpecies, conv: MoConvention = DEFAULT_MO_CONVENTION): MoOrder {
  guard(s)
  const a = MO_ATOMS[s.atoms[0]]
  if (a.period === 1) return '1s'
  return a.z <= MO_ATOMS[conv.lastMixed].z ? 'mixed' : 'unmixed'
}
/** mixed <-> unmixed; null for '1s'. */
export function otherOrder(order: MoOrder): MoOrder | null {
  return order === 'mixed' ? 'unmixed' : order === 'unmixed' ? 'mixed' : null
}

// ---- levels and the drawn diagram

const lv = (level: LevelId, from: '1s' | '2s' | '2p', orbitals: readonly OrbitalKey[]): DiagramLevel =>
  Object.freeze({ level, orbitals: Object.freeze([...orbitals]), kind: orbitals.length === 2 ? 'pi' : 'sigma', bonding: !level.endsWith('-star'), from })
const SIGMA1S = lv('sigma1s', '1s', ['sigma1s'])
const SIGMA1S_STAR = lv('sigma1s-star', '1s', ['sigma1s-star'])
const SIGMA2S = lv('sigma2s', '2s', ['sigma2s'])
const SIGMA2S_STAR = lv('sigma2s-star', '2s', ['sigma2s-star'])
const SIGMA2P = lv('sigma2p', '2p', ['sigma2p'])
const PI2P = lv('pi2p', '2p', ['pi2p-y', 'pi2p-z'])
const PI2P_STAR = lv('pi2p-star', '2p', ['pi2p-star-y', 'pi2p-star-z'])
const SIGMA2P_STAR = lv('sigma2p-star', '2p', ['sigma2p-star'])
/** Bottom to top. 1s: OS 8.4 Fig 8.35, 8.36, S18. Mixed: S24 left, S23 Li2 to N2. Unmixed: S24 right, S23 O2 to Ne2. */
const LEVELS: Readonly<Record<MoOrder, readonly DiagramLevel[]>> = {
  '1s': Object.freeze([SIGMA1S, SIGMA1S_STAR]),
  mixed: Object.freeze([SIGMA2S, SIGMA2S_STAR, PI2P, SIGMA2P, PI2P_STAR, SIGMA2P_STAR]),
  unmixed: Object.freeze([SIGMA2S, SIGMA2S_STAR, SIGMA2P, PI2P, PI2P_STAR, SIGMA2P_STAR]),
}
const keysOf = (order: MoOrder): OrbitalKey[] => LEVELS[order].flatMap((l) => [...l.orbitals])
const cnt = (f: Fill, k: OrbitalKey) => f[k]?.length ?? 0

export function levelsOf(order: MoOrder): readonly DiagramLevel[] {
  return LEVELS[order]
}
/** The atoms' lines: 1s between σ1s and σ*1s; 2s between σ2s and σ*2s; 2p between the higher of the two bonding
 *  2p levels and π*2p (S18, S24). No energy numbers anywhere: S23's shifts are qualitative. */
export function diagram(order: MoOrder): Diagram {
  if (order === '1s') return { order, levels: LEVELS[order], atomic: [{ ao: '1s', orbitals: 1, between: ['sigma1s', 'sigma1s-star'] }], capacity: 4 }
  return {
    order,
    levels: LEVELS[order],
    atomic: [
      { ao: '2s', orbitals: 1, between: ['sigma2s', 'sigma2s-star'] },
      { ao: '2p', orbitals: 3, between: [order === 'mixed' ? 'sigma2p' : 'pi2p', 'pi2p-star'] },
    ],
    capacity: 16,
  }
}
export function levelOfOrbital(key: OrbitalKey): LevelId {
  return key.replace(/-[yz]$/, '') as LevelId
}

// ---- how two atomic orbitals combine

/** The bond runs along x. */
export type AoKind = 's' | 'px' | 'py' | 'pz'
export interface AoPick {
  ao: AoKind
  phase: 1 | -1
}
export type Combination = 'sigma' | 'sigma-star' | 'pi' | 'pi-star' | 'none'
/** s + s, px + px and s + px end on make σ (in phase) or σ* (out of phase) (S18, S19, S4 b; OS 8.4 Ex 8.5 a);
 *  py + py and pz + pz side on make π or π* (S19; Ex 8.5 c); perpendicular orbitals make nothing (Ex 8.5 b). */
export function combine(a: AoPick, b: AoPick): Combination {
  const same = a.phase === b.phase
  const pair = [a.ao, b.ao].sort().join('+')
  if (pair === 's+s' || pair === 'px+px' || pair === 'px+s') return same ? 'sigma' : 'sigma-star'
  if (pair === 'py+py' || pair === 'pz+pz') return same ? 'pi' : 'pi-star'
  return 'none'
}
/** OS 8.4 key terms: σ* and π* have a node between the nuclei. */
export function nodeBetweenNuclei(c: Combination): boolean {
  return c === 'sigma-star' || c === 'pi-star'
}

// ---- fill

/** Electrons into groups of orbitals in the order given: within a group one up in each orbital before any
 *  second (down) electron (OS 8.4; Hund's rule, OS ch6 KT). Null when the groups cannot hold n. */
function fillGroups(order: MoOrder, groups: readonly (readonly OrbitalKey[])[], n: number): Fill | null {
  const out: Partial<Record<OrbitalKey, Spin[]>> = {}
  for (const k of keysOf(order)) out[k] = []
  let left = n
  for (const g of groups) {
    for (const k of g) {
      if (left > 0) {
        out[k]!.push('up')
        left--
      }
    }
    for (const k of g) {
      if (left > 0) {
        out[k]!.push('down')
        left--
      }
    }
  }
  return left > 0 ? null : out
}
/** Aufbau and Hund for any electron count on a diagram, -y before -z in a π level. */
export function fillCount(n: number, order: MoOrder): Fill {
  if (!Number.isInteger(n) || n < 0 || n > capacityOf(order)) throw new RangeError(`${n} electrons do not fit the ${order} diagram`)
  return fillGroups(order, LEVELS[order].map((l) => l.orbitals), n)!
}
/** Per level, the electrons in each orbital, sorted: which π orbital holds a single never matters (engine.md §6.3). */
function sameOccupancy(a: Fill, b: Fill, order: MoOrder): boolean {
  return LEVELS[order].every((l) => {
    const x = l.orbitals.map((k) => cnt(a, k)).sort()
    const y = l.orbitals.map((k) => cnt(b, k)).sort()
    return x.every((v, i) => v === y[i])
  })
}
/** The candidate boards of engine.md §6.3 for n electrons on a diagram: the board each aufbau idea predicts.
 *  A candidate equal to the right fill, or one that cannot hold n, is left out, and so is the one-orbital-π board
 *  while no level above the first π level holds an electron in it (there it is only a paired π orbital). */
export function candidateFills(n: number, order: MoOrder): Readonly<Partial<Record<MoIdea, Fill>>> {
  const right = fillCount(n, order)
  const ls = LEVELS[order]
  const out: Partial<Record<MoIdea, Fill>> = {}
  const keep = (idea: MoIdea, f: Fill | null) => {
    if (f !== null && !sameOccupancy(f, right, order)) out[idea] = f
  }
  keep('spread-across-levels', fillGroups(order, [keysOf(order)], n))
  keep('bonding-first', fillGroups(order, [...ls.filter((l) => l.bonding), ...ls.filter((l) => !l.bonding)].map((l) => l.orbitals), n))
  keep('top-first', fillGroups(order, [...ls].reverse().map((l) => l.orbitals), n))
  const other = otherOrder(order)
  if (other !== null) keep('other-order', fillCount(n, other))
  const firstPi = ls.findIndex((l) => l.kind === 'pi')
  if (firstPi >= 0) {
    const cut = fillGroups(order, ls.map((l) => (l.kind === 'pi' ? [l.orbitals[0]!] : l.orbitals)), n)
    if (cut !== null && ls.slice(firstPi + 1).some((l) => l.orbitals.some((k) => cnt(cut, k) > 0))) keep('pi-one-orbital', cut)
  }
  return out
}

function tallyOf(f: Fill, order: MoOrder): { level: LevelId; n: number; bonding: boolean }[] {
  return LEVELS[order].map((l) => ({ level: l.level, n: l.orbitals.reduce((s, k) => s + cnt(f, k), 0), bonding: l.bonding })).filter((t) => t.n > 0)
}

/** The reference answer for one species, on the order `conv` gives it. */
export function fill(s: MoSpecies, conv?: MoConvention): FilledDiagram {
  guard(s)
  const order = orderFor(s, conv)
  const f = fillCount(nOf(s), order)
  const tally = tallyOf(f, order)
  const bonding = tally.filter((t) => t.bonding).reduce((a, t) => a + t.n, 0)
  const antibonding = tally.filter((t) => !t.bonding).reduce((a, t) => a + t.n, 0)
  const bo = (bonding - antibonding) / 2
  const unpaired = unpairedCount(f)
  const ls = LEVELS[order]
  const homo = [...ls].reverse().find((l) => l.orbitals.some((k) => cnt(f, k) > 0))
  const lumo = ls.find((l) => l.orbitals.every((k) => cnt(f, k) === 0))
  return {
    species: { atoms: [s.atoms[0], s.atoms[1]], charge: s.charge },
    order,
    fill: f,
    electrons: bonding + antibonding,
    bonding,
    antibonding,
    bondOrder: bo,
    forms: bo > 0,
    unpaired,
    magnetism: magnetismOf(unpaired),
    config: tally.map((t) => ({ level: t.level, count: t.n })),
    tally,
    homo: homo?.level ?? null,
    lumo: lumo?.level ?? null,
  }
}

// ---- bond order, unpaired, magnetism

/** (bonding − antibonding) / 2 (the homework page; OS 8.4). Negative only on a student's board. */
export function bondOrder(f: Fill, order: MoOrder): number {
  let b = 0
  for (const l of LEVELS[order]) for (const k of l.orbitals) b += (l.bonding ? 1 : -1) * cnt(f, k)
  return b / 2
}
/** Orbitals holding exactly 1 electron. */
export function unpairedCount(f: Fill): number {
  return Object.values(f).filter((v) => v?.length === 1).length
}
/** Paramagnetic with any unpaired electron, diamagnetic with all paired (OS 8.4 key terms). */
export function magnetismOf(unpaired: number): Magnetism {
  return unpaired > 0 ? 'paramagnetic' : 'diamagnetic'
}

// ---- notation

export type Notation = 'slides' | 'xyz'
export function levelParts(id: LevelId): { letter: 'σ' | 'π'; star: boolean; sub: '1s' | '2s' | '2p' } {
  return { letter: id.startsWith('pi') ? 'π' : 'σ', star: id.endsWith('-star'), sub: id.includes('1s') ? '1s' : id.includes('2s') ? '2s' : '2p' }
}
/** Slides (S24 to S28): 'σ*2p', 'π2p'. xyz (S23, HW A, OS 8.4 Ex 8.6): 'σ*2px', 'π*2py, π*2pz'. */
export function levelText(id: LevelId, n: Notation = 'slides'): string {
  const p = levelParts(id)
  const base = `${p.letter}${p.star ? '*' : ''}${p.sub}`
  if (n === 'slides' || p.sub !== '2p') return base
  return p.letter === 'σ' ? `${base}x` : `${base}y, ${base}z`
}
/** Occupied levels bottom to top, each with its electrons as a superscript (OS 8.4). */
export function configText(c: readonly ConfigTerm[], n?: Notation): string {
  return c.map((t) => `(${levelText(t.level, n)})${sup(t.count)}`).join('')
}
export function configHtml(c: readonly ConfigTerm[], n?: Notation): string {
  return c.map((t) => `(${levelText(t.level, n)})<sup>${t.count}</sup>`).join('')
}
/** '1½' / '1.5'; '½' / '0.5'; '3'. A negative board value gets U+2212. */
export function boText(bo: number, style: 'fraction' | 'decimal' = 'fraction'): string {
  if (!Number.isInteger(bo * 2)) throw new RangeError(`${bo} is not a multiple of ½`)
  const sign = bo < 0 ? '−' : ''
  const a = Math.abs(bo)
  if (style === 'decimal') return `${sign}${a}`
  const whole = Math.floor(a)
  if (a === whole) return `${sign}${whole}`
  return `${sign}${whole === 0 ? '' : whole}½`
}
export type HalfParse = { ok: true; value: number } | { ok: false; why: 'format' | 'not-half' | 'negative' }
/** A typed number as an exact fraction p/q, so a half is judged by its digits, not by a rounding tolerance. */
function readNumber(t: string): [number, number] | null {
  let m: RegExpExecArray | null
  if (/^\d+$/.test(t)) return [Number(t), 1]
  if ((m = /^(\d*)[.,](\d+)$/.exec(t))) return [Number(`${m[1] || '0'}${m[2]}`), 10 ** m[2]!.length]
  if ((m = /^(\d+)\s*\/\s*(\d+)$/.exec(t))) return Number(m[2]) === 0 ? null : [Number(m[1]), Number(m[2])]
  if ((m = /^(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(t))) return Number(m[3]) === 0 ? null : [Number(m[1]) * Number(m[3]) + Number(m[2]), Number(m[3])]
  if ((m = /^(\d+)?\s*½$/.exec(t))) return [Number(m[1] ?? 0) * 2 + 1, 2]
  return null
}
/** A typed bond order: '2', '2.5', '2,5', '2 1/2', '5/2', '2½', '½' (D-24). No words, no upper bound. */
export function parseHalf(text: string): HalfParse {
  const t = text.trim()
  const negative = /^[-−]/.test(t)
  const v = readNumber(negative ? t.slice(1).trim() : t)
  if (v === null) return { ok: false, why: 'format' }
  if (negative) return { ok: false, why: 'negative' }
  const [p, q] = v
  if ((2 * p) % q !== 0) return { ok: false, why: 'not-half' }
  return { ok: true, value: (2 * p) / q / 2 }
}

// ---- moves on a fill

const onDiagram = (order: MoOrder, key: OrbitalKey) => keysOf(order).includes(key)
export function emptyFill(order: MoOrder): Fill {
  return Object.fromEntries(keysOf(order).map((k) => [k, []]))
}
/** Up into an empty orbital, the opposite spin into a half one; a third electron is refused (I-09). */
export function addElectron(f: Fill, order: MoOrder, key: OrbitalKey): FillOp {
  if (!onDiagram(order, key)) return { ok: false, why: 'not-on-diagram' }
  const cur = f[key] ?? []
  if (cur.length >= 2) return { ok: false, why: 'full' }
  const spin: Spin = cur.length === 0 || cur[0] === 'down' ? 'up' : 'down'
  return { ok: true, fill: { ...f, [key]: [...cur, spin] } }
}
/** Takes the last electron placed. */
export function removeElectron(f: Fill, order: MoOrder, key: OrbitalKey): FillOp {
  if (!onDiagram(order, key)) return { ok: false, why: 'not-on-diagram' }
  const cur = f[key] ?? []
  if (cur.length === 0) return { ok: false, why: 'empty' }
  return { ok: true, fill: { ...f, [key]: cur.slice(0, -1) } }
}
/** Only a single electron can flip: a flip on a full orbital would leave two with the same spin (D-20). */
export function flipSpin(f: Fill, order: MoOrder, key: OrbitalKey, index: 0 | 1): FillOp {
  if (!onDiagram(order, key)) return { ok: false, why: 'not-on-diagram' }
  const cur = f[key] ?? []
  if (index >= cur.length) return { ok: false, why: 'empty' }
  if (cur.length >= 2) return { ok: false, why: 'same-spin' }
  return { ok: true, fill: { ...f, [key]: [cur[0] === 'up' ? 'down' : 'up'] } }
}

export type MoMove = { add: OrbitalKey } | { remove: OrbitalKey } | { move: { from: OrbitalKey; to: OrbitalKey } }
/** The next move the board accepts toward the right fill: what a hint names (engine.md §5.9; A ladder §2.2).
 *  Degenerate sets are matched to the board first, then Pauli, then a move from the highest surplus orbital to the
 *  lowest deficit one (an add or a remove when only one side exists), then a spin fix. */
export function nextMove(s: MoSpecies, order: MoOrder, f: Fill): MoMove | null {
  guard(s)
  const ref = fillCount(nOf(s), order)
  const ls = LEVELS[order]
  const keys = keysOf(order)
  const target = new Map<OrbitalKey, number>()
  for (const l of ls) {
    if (l.orbitals.length === 1) {
      target.set(l.orbitals[0]!, cnt(ref, l.orbitals[0]!))
      continue
    }
    const [y, z] = l.orbitals as [OrbitalKey, OrbitalKey]
    const T = cnt(ref, y) + cnt(ref, z)
    let ty = Math.ceil(T / 2)
    let tz = Math.floor(T / 2)
    // a single goes where the board already has one; a pair goes on the orbital holding more (tie -y)
    if (T === 1 && cnt(f, y) === 0 && cnt(f, z) > 0) [ty, tz] = [0, 1]
    if (T === 3 && cnt(f, z) > cnt(f, y)) [ty, tz] = [1, 2]
    target.set(y, ty)
    target.set(z, tz)
  }
  const levelAt = (k: OrbitalKey) => ls.findIndex((l) => l.orbitals.includes(k))
  const slot = (k: OrbitalKey) => ls[levelAt(k)]!.orbitals.indexOf(k)
  // source: highest level, then the orbital holding more, tie -z; destination: lowest level, then fewer, tie -y
  const source = (c: OrbitalKey[]) => [...c].sort((a, b) => levelAt(b) - levelAt(a) || cnt(f, b) - cnt(f, a) || slot(b) - slot(a))[0]!
  const dest = (c: OrbitalKey[]) => [...c].sort((a, b) => levelAt(a) - levelAt(b) || cnt(f, a) - cnt(f, b) || slot(a) - slot(b))[0]!
  const deficits = keys.filter((k) => cnt(f, k) < target.get(k)!)
  const pauli = keys.filter((k) => cnt(f, k) > 2 || (cnt(f, k) === 2 && f[k]![0] === f[k]![1]))
  if (pauli.length > 0) {
    const k = source(pauli)
    if (cnt(f, k) > target.get(k)! && deficits.length > 0) return { move: { from: k, to: dest(deficits) } }
    return { remove: k }
  }
  const surpluses = keys.filter((k) => cnt(f, k) > target.get(k)!)
  if (surpluses.length > 0 && deficits.length > 0) return { move: { from: source(surpluses), to: dest(deficits) } }
  if (surpluses.length > 0) return { remove: source(surpluses) }
  if (deficits.length > 0) return { add: dest(deficits) }
  for (const l of ls) {
    const singles = l.orbitals.filter((k) => cnt(f, k) === 1)
    const downs = singles.filter((k) => f[k]![0] === 'down')
    // a down single is taken off, since adding back into an empty orbital always places up
    if (downs.length > 0 && downs.length < singles.length) return { remove: downs[downs.length - 1]! }
  }
  return null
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

/** Orbitals with room below the highest occupied level, and orbitals holding electrons above the lowest level with room. */
function roomAndAbove(f: Fill, order: MoOrder): { room: OrbitalKey[]; above: OrbitalKey[] } {
  const ls = LEVELS[order]
  const held = ls.map((l) => l.orbitals.reduce((s, k) => s + cnt(f, k), 0))
  let top = -1
  held.forEach((n, i) => {
    if (n > 0) top = i
  })
  const below = ls.slice(0, Math.max(top, 0))
  const room = below.flatMap((l) => l.orbitals.filter((k) => cnt(f, k) < 2))
  const low = below.findIndex((l) => l.orbitals.some((k) => cnt(f, k) < 2))
  const above = low < 0 ? [] : ls.slice(low + 1).flatMap((l) => l.orbitals.filter((k) => cnt(f, k) > 0))
  return { room, above }
}

/** Pauli, aufbau and Hund issues of a board, judged on the board's own count (engine.md §6.3). */
function boardIssues(f: Fill, order: MoOrder): FillIssue[] {
  const keys = keysOf(order)
  const out: FillIssue[] = []
  const over = keys.filter((k) => cnt(f, k) > 2)
  if (over.length > 0) out.push({ kind: 'over-full', keys: over })
  const same = keys.filter((k) => cnt(f, k) === 2 && f[k]![0] === f[k]![1])
  if (same.length > 0) out.push({ kind: 'same-spin', keys: same })
  const b = keys.reduce((s, k) => s + cnt(f, k), 0)
  let piOne = false
  if (b <= capacityOf(order) && !sameOccupancy(f, fillCount(b, order), order)) {
    const cands = candidateFills(b, order)
    const hits = (Object.keys(cands) as MoIdea[]).filter((idea) => sameOccupancy(f, cands[idea]!, order))
    const { room, above } = roomAndAbove(f, order)
    for (const idea of hits) out.push({ kind: 'aufbau', idea, room, above })
    piOne = hits.includes('pi-one-orbital')
    if (hits.length === 0 && room.length > 0) out.push({ kind: 'aufbau', idea: 'skipped-level', room, above })
  }
  for (const l of LEVELS[order]) {
    if (l.orbitals.length < 2) continue
    const cs = l.orbitals.map((k) => cnt(f, k))
    const t = cs.reduce((a, c) => a + c, 0)
    const m = l.orbitals.length
    const hides = (t <= m ? t : 2 * m - t) - cs.filter((c) => c === 1).length
    if (!piOne && cs.some((c) => c >= 2) && cs.some((c) => c === 0) && hides > 0) out.push({ kind: 'hund-pair', level: l.level, hidesUnpaired: hides })
    const spins = new Set(l.orbitals.filter((k) => cnt(f, k) === 1).map((k) => f[k]![0]))
    if (spins.size > 1) out.push({ kind: 'hund-spin', level: l.level })
  }
  return out
}

/** What the board holds, whatever it is. With an element, the species its count names (12 on oxygen's diagram is
 *  O2, 13 is O2−) and whether that species is in core scope (M-0012). */
export function readFill(f: Fill, order: MoOrder, el?: MoAtom): FillReadout {
  const tally = tallyOf(f, order)
  const bonding = tally.filter((t) => t.bonding).reduce((a, t) => a + t.n, 0)
  const antibonding = tally.filter((t) => !t.bonding).reduce((a, t) => a + t.n, 0)
  const unpaired = keysOf(order).filter((k) => cnt(f, k) === 1).length
  const charge = el === undefined ? null : 2 * MO_ATOMS[el].valence - (bonding + antibonding)
  return {
    electrons: bonding + antibonding,
    bonding,
    antibonding,
    bondOrder: (bonding - antibonding) / 2,
    unpaired,
    magnetism: magnetismOf(unpaired),
    config: tally.map((t) => ({ level: t.level, count: t.n })),
    charge,
    inRange: el === undefined || charge === null ? null : inCoreScope({ atoms: [el, el], charge }),
    issues: boardIssues(f, order),
  }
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
/** One electron added to the lowest level with room, or taken from the highest occupied level, on the parent's
 *  diagram (D2; HW Q47, Q50d). Null when the result is outside `inCoreScope`, so a G3c item never names a
 *  species no hand table covers (M-0012). */
export function electronChange(s: MoSpecies, delta: 1 | -1): ElectronChange | null {
  guard(s)
  const result: MoSpecies = { atoms: [s.atoms[0], s.atoms[1]], charge: s.charge - delta }
  if (!inCoreScope(result)) return null
  const order = orderFor(s)
  const a = fillCount(nOf(s), order)
  const b = fillCount(nOf(s) + delta, order)
  const key = keysOf(order).find((k) => cnt(a, k) !== cnt(b, k))!
  const level = levelOfOrbital(key)
  return { result, level, bonding: !level.endsWith('-star'), before: bondOrder(a, order), after: bondOrder(b, order) }
}
/** The charges, −4 to +4, that give this bond order on the element's diagram, smallest |charge| first (plus first on a tie). */
export function chargesForBondOrder(el: MoAtom, bo: number): readonly number[] {
  const out: number[] = []
  for (let q = -MO_MAX_CHARGE; q <= MO_MAX_CHARGE; q++) {
    const s: MoSpecies = { atoms: [el, el], charge: q }
    if (checkSpecies(s) === null && fill(s).bondOrder === bo) out.push(q)
  }
  return out.sort((a, b) => Math.abs(a) - Math.abs(b) || b - a)
}
export function isoelectronic(a: MoSpecies, b: MoSpecies): boolean {
  guard(a)
  guard(b)
  return nOf(a) === nOf(b)
}

// ---- ranking a series

/** Best first, ties as one group, by bond order (HW Q41, Q50; S22; OS 8.4 "a bond ... becomes stronger as the bond
 *  order increases"). Bond strength and length leave bond order 0 out (`noBond`). Bond length is ranked within one
 *  element only: no source ranks lengths across elements (I-03), so a mixed list throws. */
export function rank(list: readonly MoSpecies[], key: RankKey): Ranking {
  list.forEach(guard)
  const mixedElements = new Set(list.map((s) => s.atoms[0])).size > 1
  if (key === 'bond-length' && mixedElements) throw new RangeError('bond length is ranked within one element only')
  const seen = new Set<string>()
  const items: { key: string; bo: number }[] = []
  for (const s of list) {
    const k = moKey(s)
    if (seen.has(k)) continue
    seen.add(k)
    items.push({ key: k, bo: fill(s).bondOrder })
  }
  const dropZero = key === 'bond-strength' || key === 'bond-length'
  const noBond = dropZero ? items.filter((i) => i.bo === 0).map((i) => i.key) : []
  const ranked = items.filter((i) => !noBond.includes(i.key)).sort((a, b) => (key === 'bond-length' ? a.bo - b.bo : b.bo - a.bo))
  const groups: string[][] = []
  ranked.forEach((i, n) => {
    if (n > 0 && ranked[n - 1]!.bo === i.bo) groups[groups.length - 1]!.push(i.key)
    else groups.push([i.key])
  })
  return { key, groups, noBond, mixedElements }
}

/** Pairs whose measured values run against the bond order rule (plan SOURCES-2026-11-30 §Q37; docs/chemistry/sources.md;
 *  lead ruling 2026-11-30): Li2⁺'s bond is stronger than Li2's (CRC, Luo, D°298 137.3 vs 105.0 kJ/mol) and C2⁻'s bond
 *  is longer than C2's (NIST WebBook re 1.26821 vs 1.24253 Å). No item asks the rule on such a pair. moKey text. */
export const MEASURED_AGAINST_RULE: Readonly<Record<'strength' | 'length', readonly (readonly [string, string])[]>> = {
  strength: [['li2', 'li2-p1']],
  length: [['c2', 'c2-m1']],
}
/** Whether ranking `list` by `key` would put a pair of MEASURED_AGAINST_RULE in a question of its kind. Stability is
 *  read with strength (both follow the bond energy); a bond order ranking is the course model and never guarded. */
export function againstMeasured(list: readonly MoSpecies[], key: RankKey): boolean {
  if (key === 'bond-order') return false
  const keys = new Set(list.map(moKey))
  return MEASURED_AGAINST_RULE[key === 'bond-length' ? 'length' : 'strength'].some(([a, b]) => keys.has(a) && keys.has(b))
}

// ---- one atom's boxes

const ATOM_GROUPS: readonly (readonly AtomBox[])[] = [['1s'], ['2s'], ['2p-x', '2p-y', '2p-z']]
export function atomBoxes(el: MoAtom): readonly AtomBox[] {
  return MO_ATOMS[el].period === 1 ? ['1s'] : ['1s', '2s', '2p-x', '2p-y', '2p-z']
}
/** 1s, then 2s, then one electron in each 2p box before any pairs (OS 6.4; S9 draws carbon 2p ↑ ↑ _). */
export function atomGroundFill(el: MoAtom): AtomFill {
  const boxes = atomBoxes(el)
  const out: Partial<Record<AtomBox, Spin[]>> = {}
  for (const b of boxes) out[b] = []
  let left = MO_ATOMS[el].z
  for (const g of ATOM_GROUPS.map((g) => g.filter((b) => boxes.includes(b)))) {
    for (const b of g) {
      if (left > 0) {
        out[b]!.push('up')
        left--
      }
    }
    for (const b of g) {
      if (left > 0) {
        out[b]!.push('down')
        left--
      }
    }
  }
  return out
}
/** '1s² 2s² 2p⁴', Li '1s² 2s¹'. A subshell holding no electrons is left out, never written '2p⁰' (OQ-A-06);
 *  boxes with nothing in them give ''. */
export function atomConfigText(f: AtomFill): string {
  const n = (b: AtomBox) => f[b]?.length ?? 0
  const terms: [string, number][] = [['1s', n('1s')], ['2s', n('2s')], ['2p', n('2p-x') + n('2p-y') + n('2p-z')]]
  return terms.filter(([, k]) => k > 0).map(([l, k]) => `${l}${sup(k)}`).join(' ')
}
export function atomUnpaired(el: MoAtom): number {
  return Object.values(atomGroundFill(el)).filter((v) => v?.length === 1).length
}
