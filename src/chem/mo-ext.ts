// The chemistry of the MO module's two extra lessons (M-EXTRAS): X1, a diagram of two different atoms with its HOMO
// and LUMO (course slides S30 and S33), and X2, ozone's π electrons (S31). Pure functions over plain data, like the
// rest of src/chem/. No sentence comes out of it: it returns ids and numbers, and the words live in the module.
//
// Sources (docs/chemistry/sources.md, "MO extras"; plan final/SOURCES-2026-11-30.md §Q57 and the lead's rulings in
// final/BUILD-LOG.md 2026-11-30):
// - S30: CN⁻'s diagram with carbon's orbitals higher ("The less electronegative atom is higher in energy") and the
//   levels 2σ, 2σ*, 1π, 3σ, 1π*, 3σ*, 3σ labeled HOMO. LibreTexts CH 215 §3.4.8 numbers CO's levels the same way and
//   gives 3σ as CO's HOMO. Rzepa's CN⁻ calculation puts the π* pair as the lowest empty level.
// - S33: HOMO is the highest occupied molecular orbital, LUMO the lowest unoccupied one. The lead kept the pool
//   closed-shell (CN⁻, N2, F2, C2), so a half-filled level never comes up.
// - ChemPRIME §21.08: ozone's σ bonds and lone pairs use 14 of its 18 valence electrons, so 4 are π electrons; they
//   fill the bonding and nonbonding π levels; each O–O bond order is 1½; the nonbonding pair is split between the
//   two end oxygens. S31 gives the node counts 0, 1 and 2.
// CN⁻ runs on the engine's mixed (N2) order with its own level ids: S30 draws 1π below 3σ, as on N2's diagram.
import { fillCount, levelsOf, MO_ATOMS, type Fill, type LevelId, type MoAtom, type MoOrder } from './mo'
import { COURSE_EN } from './polarity'

// ---- X1: two different atoms

/** CN⁻'s valence electrons: each atom's outer shell (OS 6.4) and 1 for the 1− charge. */
export const CN_COUNT = { C: MO_ATOMS.C.valence, N: MO_ATOMS.N.valence, charge: 1, total: MO_ATOMS.C.valence + MO_ATOMS.N.valence + 1 } as const
/** The course electronegativity table (src/chem/polarity.ts, tenths). */
export const CN_EN = { C: COURSE_EN.C / 10, N: COURSE_EN.N / 10 } as const
/** CN⁻'s levels, bottom to top, as the engine's mixed-order ids. */
export const CN_LEVELS: readonly LevelId[] = levelsOf('mixed').map((l) => l.level)

/** The atom whose orbitals sit higher on a two-atom diagram: the less electronegative one (S30). */
export function higherAtom(a: 'C' | 'N', b: 'C' | 'N'): 'C' | 'N' {
  return CN_EN[a] <= CN_EN[b] ? a : b
}

export type HeteroLabel = { level: LevelId; n: number; letter: 'σ' | 'π'; star: boolean; text: string }
/** Serial labels for a two-atom diagram (LT: each kind numbered up from the bottom; S30's set). The 1s core takes 1σ
 *  and 1σ*, so the valence σ levels start at 2; the π levels start at 1; a star keeps its partner's number. */
export function heteroLabels(order: Exclude<MoOrder, '1s'>): HeteroLabel[] {
  const seen = { σ: 1, π: 0 }
  return levelsOf(order).map((l) => {
    const letter = l.kind === 'pi' ? 'π' : 'σ'
    const star = !l.bonding
    if (!star) seen[letter]++
    const n = seen[letter]
    return { level: l.level, n, letter, star, text: `${n}${letter}${star ? '*' : ''}` }
  })
}
const HETERO = new Map(heteroLabels('mixed').map((l) => [l.level, l]))
/** A level of CN⁻'s diagram by S30's label: '3σ' for the engine's sigma2p. */
export function heteroText(level: LevelId): string {
  const l = HETERO.get(level)
  if (!l) throw new RangeError(`${level} is not on CN⁻'s diagram`)
  return l.text
}
export function heteroLabel(level: LevelId): HeteroLabel {
  const l = HETERO.get(level)
  if (!l) throw new RangeError(`${level} is not on CN⁻'s diagram`)
  return l
}

/** CN⁻'s electrons: lowest level first, 2 per orbital, one in each π orbital before pairing (the N2 order, S30). */
export function cnFill(): Fill {
  return fillCount(CN_COUNT.total, 'mixed')
}

/** Electrons per level, bottom to top, every level of the order (empty ones too). */
export function levelCounts(f: Fill, order: MoOrder): { level: LevelId; n: number; bonding: boolean }[] {
  return levelsOf(order).map((l) => ({ level: l.level, n: l.orbitals.reduce((s, k) => s + (f[k]?.length ?? 0), 0), bonding: l.bonding }))
}

export function cnFacts(): { bonding: number; antibonding: number; bondOrder: number; unpaired: number } {
  const f = cnFill()
  const t = levelCounts(f, 'mixed')
  const bonding = t.filter((x) => x.bonding).reduce((a, x) => a + x.n, 0)
  const antibonding = t.filter((x) => !x.bonding).reduce((a, x) => a + x.n, 0)
  return { bonding, antibonding, bondOrder: (bonding - antibonding) / 2, unpaired: Object.values(f).filter((v) => v?.length === 1).length }
}

/** HOMO: the highest level with an electron. LUMO: the lowest level with none (S33; closed-shell fills only). */
export function frontier(f: Fill, order: MoOrder): { homo: LevelId | null; lumo: LevelId | null } {
  const t = levelCounts(f, order)
  return { homo: [...t].reverse().find((x) => x.n > 0)?.level ?? null, lumo: t.find((x) => x.n === 0)?.level ?? null }
}

/** X1's homonuclear species (the lead's closed-shell pool, Q57: O2 and B2 out). */
export const X1_POOL = ['n2', 'f2', 'c2'] as const
/** The answers a HOMO or LUMO pick is read against: the levels bottom to top with their electrons, and the two picks. */
export type FrontierCase = { key: 'cn' | (typeof X1_POOL)[number]; order: MoOrder; levels: { level: LevelId; n: number }[]; homo: LevelId; lumo: LevelId }
const POOL_ORDER: Record<(typeof X1_POOL)[number], { atom: MoAtom; order: MoOrder }> = { n2: { atom: 'N', order: 'mixed' }, f2: { atom: 'F', order: 'unmixed' }, c2: { atom: 'C', order: 'mixed' } }
export function frontierCase(key: FrontierCase['key']): FrontierCase {
  const order = key === 'cn' ? 'mixed' : POOL_ORDER[key].order
  const f = key === 'cn' ? cnFill() : fillCount(MO_ATOMS[POOL_ORDER[key].atom].valence * 2, order)
  const fr = frontier(f, order)
  return { key, order, levels: levelCounts(f, order).map(({ level, n }) => ({ level, n })), homo: fr.homo!, lumo: fr.lumo! }
}

export type FrontierIdea = 'homo-top' | 'homo-is-lumo' | 'cn-homo-pi' | 'homo-empty' | 'homo-low' | 'lumo-bottom' | 'lumo-is-homo' | 'lumo-filled' | 'lumo-high'
/** The wrong idea behind a HOMO or LUMO pick, or nothing when it is right (wrong-ideas.md W-MO-52 to W-MO-54). */
export function frontierIdeas(c: FrontierCase, ask: 'homo' | 'lumo', pick: LevelId): FrontierIdea[] {
  const at = c.levels.find((x) => x.level === pick)
  if (!at) return []
  const top = c.levels[c.levels.length - 1]!.level
  const bottom = c.levels[0]!.level
  if (ask === 'homo') {
    if (pick === c.homo) return []
    if (pick === c.lumo) return ['homo-is-lumo']
    if (pick === top && at.n === 0) return ['homo-top']
    if (c.key === 'cn' && pick === 'pi2p') return ['cn-homo-pi']
    return [at.n === 0 ? 'homo-empty' : 'homo-low']
  }
  if (pick === c.lumo) return []
  if (pick === c.homo) return ['lumo-is-homo']
  if (pick === bottom && at.n > 0) return ['lumo-bottom']
  return [at.n > 0 ? 'lumo-filled' : 'lumo-high']
}

/** W-MO-51: the atom picked as the one whose orbitals sit higher. */
export function sideIdeas(pick: 'C' | 'N'): 'en-reversed'[] {
  return pick === higherAtom('C', 'N') ? [] : ['en-reversed']
}

export type CnCountIdea = 'charge-left-out' | 'charge-wrong-way' | 'atomic-numbers' | 'count-other'
/** CN⁻'s valence count: the charge left out (9) or taken away (8), the atomic numbers 6 + 7 with or without the charge. */
export function cnCountIdeas(n: number): CnCountIdea[] {
  if (n === CN_COUNT.total) return []
  const neutral = CN_COUNT.C + CN_COUNT.N
  if (n === neutral) return ['charge-left-out']
  if (n === neutral - 1) return ['charge-wrong-way']
  const z = MO_ATOMS.C.z + MO_ATOMS.N.z
  if (n === z || n === z + 1) return ['atomic-numbers']
  return ['count-other']
}

// ---- X2: ozone's π system

export type OzoneLevel = 'pi' | 'nb' | 'pi-star'
/** Bottom to top. */
export const OZONE_LEVELS: readonly OzoneLevel[] = ['pi', 'nb', 'pi-star']
export const OZONE = {
  valence: 3 * MO_ATOMS.O.valence,
  /** ChemPRIME: the σ bonds and the lone pairs in the plane. */
  sigmaAndLone: 14,
  pi: 4,
  nodes: { pi: 0, nb: 1, 'pi-star': 2 } as Readonly<Record<OzoneLevel, number>>,
  fill: { pi: 2, nb: 2, 'pi-star': 0 } as Readonly<Record<OzoneLevel, number>>,
  bondOrder: 1.5,
} as const
/** The three π orbitals' size and sign on the left, middle and right oxygen (the drawn lobes; signs from S31's
 *  pictures, sizes the usual three-center values 1/2, 1/√2, 1/2 and 1/√2, 0, −1/√2). */
export const OZONE_COEF: Readonly<Record<OzoneLevel, readonly [number, number, number]>> = {
  pi: [0.5, Math.SQRT1_2, 0.5],
  nb: [Math.SQRT1_2, 0, -Math.SQRT1_2],
  'pi-star': [0.5, -Math.SQRT1_2, 0.5],
}
/** Nodes across the chain: a sign change between neighbors, and an atom with no lobe between two signs counts once. */
export function signChanges(c: readonly number[]): number {
  const signs = c.filter((x) => x !== 0).map(Math.sign)
  let n = 0
  for (let i = 1; i < signs.length; i++) if (signs[i] !== signs[i - 1]) n++
  return n
}
/** Each O–O bond: its σ bond plus half the π bond order, which the 2 O–O bonds share (ChemPRIME, CMU). */
export function ozoneBondOrder(f: Readonly<Record<OzoneLevel, number>>): number {
  return 1 + (f.pi - f['pi-star']) / 2 / 2
}

export type PiCountIdea = 'pi-double-bond' | 'pi-all-valence' | 'pi-lone-pairs' | 'pi-full-p' | 'pi-other'
/** W-MO-55 (2: one double bond's π pair), W-MO-56 (18: every valence electron; 12: every lone pair), 6 (each upright
 *  2p orbital taken as full). */
export function piCountIdeas(n: number): PiCountIdea[] {
  if (n === OZONE.pi) return []
  if (n === 2) return ['pi-double-bond']
  if (n === OZONE.valence) return ['pi-all-valence']
  if (n === 12) return ['pi-lone-pairs']
  if (n === 6) return ['pi-full-p']
  return ['pi-other']
}

export type Slot = 'low' | 'mid' | 'high'
export const SLOTS: readonly Slot[] = ['low', 'mid', 'high']
/** The pictures (by their node count) placed on the three levels. Right: 0 nodes low, 1 mid, 2 high. */
export function nodeIdeas(map: Readonly<Record<number, Slot>>): ('nodes-reversed' | 'nodes-mixed')[] {
  if (map[0] === 'low' && map[1] === 'mid' && map[2] === 'high') return []
  if (map[0] === 'high' && map[1] === 'mid' && map[2] === 'low') return ['nodes-reversed']
  return ['nodes-mixed']
}

/** The 4 π electrons as placed, per level. */
export function piFillIdeas(f: Readonly<Record<OzoneLevel, number>>): ('fill-nb-skipped' | 'fill-spread' | 'fill-other')[] {
  if (f.pi === 2 && f.nb === 2 && f['pi-star'] === 0) return []
  if (f.pi === 2 && f.nb === 0 && f['pi-star'] === 2) return ['fill-nb-skipped']
  if (f.pi === 2 && f.nb === 1 && f['pi-star'] === 1) return ['fill-spread']
  return ['fill-other']
}

export function nbLevelIdeas(pick: OzoneLevel): ('nb-picked-bonding' | 'nb-picked-antibonding')[] {
  return pick === 'nb' ? [] : pick === 'pi' ? ['nb-picked-bonding'] : ['nb-picked-antibonding']
}

export type NbWhere = 'middle' | 'one-end' | 'both-ends'
/** W-MO-57: where the 2 nonbonding electrons sit. */
export function nbWhereIdeas(pick: NbWhere): ('nb-on-middle' | 'nb-on-one-end')[] {
  return pick === 'both-ends' ? [] : pick === 'middle' ? ['nb-on-middle'] : ['nb-on-one-end']
}

/** W-MO-60: 1 or 2 read off one Lewis drawing; ½ the π part alone; 3 both bonds added. */
export function ooIdeas(n: number): ('oo-one-drawing' | 'oo-pi-only' | 'oo-both-bonds' | 'oo-other')[] {
  if (n === OZONE.bondOrder) return []
  if (n === 1 || n === 2) return ['oo-one-drawing']
  if (n === 0.5) return ['oo-pi-only']
  if (n === 3) return ['oo-both-bonds']
  return ['oo-other']
}
