// The MO key terms (D-0027, D-0028; plan terms-and-nav.md §2 to §7, words/terms-draft.md): the term table, the hold
// table, the card for each term on the screen it opens on, and the card pictures, on the kit's term finder and card.
// M-TERMS (W4b) filled the W4a stub; the export names of the stub are kept (contract.ts, review w4a M2).
//
// How a card is built. Each card is a meaning, an example, a keep-in-mind line and a picture. The example (and any
// line that names a molecule, an ion, an atom or a value) is a list of options in the draft's order, each with what
// it names (`About`). The first option that passes every rule of terms-and-nav.md §2.3 (MT1 to MT12) on the screen
// is shown. With none, the card falls to its NONAME line when it has one, else the card is held there: the word stays
// plain and the card does not open (§2.3 "never shown with a weaker example"). A keep-in-mind line with no passing
// option is left out. The hold table (§3 with the drafts' additions and the lead's rulings B4 and B5) holds cards
// while a question they would answer is open. Every number in a card sentence is checked against the hand key
// tests/mo-pool.ts by tests/mo-termcards.test.ts, never typed from what the engine returns.
//
// Period 3 atom lines (sodium, magnesium, aluminum, phosphorus; silicon, chlorine and argon by OpenStax's "analogous
// in the electron configurations of their outer shells" to carbon, fluorine and neon): OpenStax Chemistry 2e 6.4,
// quoted by M-TERMS on 2026-11-27 ("[Ne]3s1", "[Ne]3s2", "[Ne]3s23p1", Example 6.10 "the 3p orbital, which will
// contain three electrons"). The Hund's-rule reason ("repel each other") is not in OS 6.4 and stays out [TBD].
import { fill, MO_ATOMS, orderFor, parseMoKey, valenceElectrons, diagram, type LevelId, type MoAtom, type MoOrder, type MoSpecies } from '../../chem/mo'
import { greekAdvance, greekPath, orbHtml, type GreekChar } from '../../kit/greek'
import { lewisFigure, type LewisDrawing } from '../../kit/lewis-figure'
import { termCardHtml } from '../../kit/termcard'
import { createRich, makeTermFinder, type Rich, type TermCard, type TermEntry, type TermFinder, type TermPiece, type TermSkip } from '../../kit/terms'
import type { State } from './actions'
import { LESSON_IDS, LESSONS, SUB_STEPS, type LessonId, type SubStep } from './flow'
import { probeStatus } from './map/status'
import { practiceStatusOf } from './practice/status'
import { definePart, type PartCtx } from './plug'

// ---------------------------------------------------------------------------------------------
// the term list (terms-and-nav.md §5; EXT rows 39 to 45 wait on D4)

export type MoTermId =
  | 'atomic-orbital' | 's-p' | 'orbital-diagram' | 'electron-config' | 'valence' | 'core' | 'ion' | 'phase'
  | 'in-phase' | 'overlap' | 'density' | 'molecular-orbital' | 'bonding' | 'antibonding' | 'node'
  | 'mo-diagram' | 'energy-level' | 'bonding-electrons' | 'spin' | 'aufbau' | 'pauli' | 'hund' | 'degenerate'
  | 'paired' | 'bond-order' | 'stability' | 'sigma' | 'pi' | 'label' | 'diatomic' | 'sp-mixing' | 'same-count'
  | 'paramagnetic' | 'diamagnetic' | 'lewis' | 'mo-config' | 'bond-length' | 'bond-energy'
  // M-EXTRAS: EXT rows 41 and 42 (terms-and-nav.md §5, §6.39 to §6.45); X1 is built (DECISIONS Q57)
  | 'homo' | 'lumo'

export type MoTermInfo = { name: string; also: string | null; from: LessonId; match: string; related: readonly MoTermId[] }

/** In matcher order: a longer name before a shorter one inside it (§4.3). The kit finder takes the earliest match. */
export const MO_TERMS: Readonly<Record<MoTermId, MoTermInfo>> = {
  'mo-config': { name: 'MO configuration', also: 'Also called the molecular orbital electron configuration', from: 'L11', match: 'MO configurations?|molecular orbital (?:electron )?configurations?', related: ['label', 'aufbau'] },
  'mo-diagram': { name: 'MO diagram', also: 'Also called an energy diagram', from: 'L2', match: 'MO diagrams?|molecular orbital diagrams?|energy diagrams?', related: ['energy-level', 'bonding'] },
  'electron-config': { name: 'Electron configuration', also: null, from: 'L0', match: 'electron configurations?', related: ['valence', 'orbital-diagram'] },
  'orbital-diagram': { name: 'Orbital diagram', also: 'Also called a box diagram', from: 'L0', match: 'orbital diagrams?|box diagrams?', related: ['atomic-orbital', 'electron-config', 'spin'] },
  'atomic-orbital': { name: 'Atomic orbital', also: 'Written AO', from: 'L0', match: 'atomic orbitals?', related: ['s-p', 'molecular-orbital', 'orbital-diagram'] },
  sigma: { name: 'Sigma orbital', also: 'Written σ, σ* is the antibonding one', from: 'L6', match: 'sigma (?:bonding |anti-?bonding )?(?:molecular )?orbitals?', related: ['pi', 'overlap'] },
  pi: { name: 'Pi orbital', also: 'Written π, π* is the antibonding one', from: 'L6', match: 'pi (?:bonding |anti-?bonding )?(?:molecular )?orbitals?', related: ['sigma', 'degenerate'] },
  'bonding-electrons': { name: 'Bonding and antibonding electrons', also: null, from: 'L2', match: 'anti-?bonding electrons?|bonding electrons?', related: ['bond-order'] },
  antibonding: { name: 'Antibonding orbital', also: 'Written with a star, σ* said "sigma star"', from: 'L1', match: 'anti-?bonding (?:molecular )?orbitals?', related: ['bonding', 'node'] },
  bonding: { name: 'Bonding orbital', also: null, from: 'L1', match: 'bonding (?:molecular )?orbitals?', related: ['antibonding', 'bonding-electrons'] },
  'molecular-orbital': { name: 'Molecular orbital', also: 'Written MO', from: 'L1', match: 'molecular orbitals?|MOs?', related: ['bonding', 'antibonding', 'mo-diagram'] },
  's-p': { name: 's and p orbitals', also: null, from: 'L0', match: 's orbitals?|p orbitals?', related: ['atomic-orbital', 'phase'] },
  valence: { name: 'Valence electrons', also: null, from: 'L0', match: 'valence electrons?', related: ['core', 'ion', 'electron-config'] },
  ion: { name: 'Ion', also: null, from: 'L0', match: 'ions?', related: ['valence'] },
  core: { name: 'Core electrons', also: 'Also called inner electrons', from: 'L0', match: 'core electrons?|inner electrons?', related: ['valence', 'bond-order'] },
  // the also line's source is slide S17 (no citation on screen, R5)
  'in-phase': { name: 'In phase and out of phase', also: 'The course calls these constructive and destructive', from: 'L1', match: 'in phase|out of phase|constructive|destructive', related: ['phase', 'bonding', 'antibonding'] },
  phase: { name: 'Phase', also: 'Drawn as two colors, with + and −', from: 'L0', match: 'phases?', related: ['in-phase', 'node'] },
  overlap: { name: 'Overlap', also: null, from: 'L1', match: 'overlap(?:s|ping)?', related: ['sigma', 'pi'] },
  density: { name: 'Electron density', also: null, from: 'L1', match: 'electron density', related: ['bonding', 'node'] },
  node: { name: 'Node', also: 'In 3D a node is a flat surface, called a nodal plane', from: 'L1', match: 'nodes?|nodal planes?', related: ['antibonding', 'phase'] },
  'energy-level': { name: 'Energy level', also: null, from: 'L2', match: 'energy levels?|lower in energy|higher in energy', related: ['mo-diagram'] },
  pauli: { name: 'Two per orbital', also: null, from: 'L3', match: 'opposite spins', related: ['spin', 'aufbau'] },
  spin: { name: 'Electron spin', also: 'Drawn as an up or down arrow', from: 'L2', match: 'spin up|spin down|spins?', related: ['pauli', 'paired'] },
  aufbau: { name: 'Lowest level first', also: null, from: 'L3', match: 'lowest levels? first|lowest energy first', related: ['pauli', 'hund'] },
  hund: { name: 'One each before pairing', also: null, from: 'L0', match: 'one in each', related: ['degenerate', 'paired'] },
  degenerate: { name: 'Equal-energy orbitals', also: 'Also called degenerate orbitals', from: 'L8', match: 'degenerate|equal-energy|same energy', related: ['hund'] },
  paired: { name: 'Paired and unpaired electrons', also: null, from: 'L5', match: 'paired electrons?|unpaired electrons?|unpaired', related: ['hund', 'paramagnetic'] },
  'bond-order': { name: 'Bond order', also: null, from: 'L4', match: 'bond orders?', related: ['bonding-electrons', 'stability'] },
  stability: { name: 'Stable and unstable', also: null, from: 'L4', match: 'stable|unstable|stability', related: ['bond-order'] },
  label: { name: 'Orbital names', also: 'How σ2p, π*2p and the rest are read', from: 'L6', match: 'σ\\*?2[sp]|π\\*?2p', related: ['sigma', 'pi', 'antibonding'] },
  diatomic: { name: 'Homonuclear diatomic', also: 'Diatomic means two atoms; homonuclear means one element', from: 'L6', match: 'homonuclear diatomics?|homonuclear|diatomics?', related: [] },
  'sp-mixing': { name: 's-p mixing', also: null, from: 'L9', match: 's-p mixing|sp mixing', related: ['mo-diagram', 'label'] },
  'same-count': { name: 'Same electron count', also: 'Also called isoelectronic', from: 'L12', match: 'isoelectronic|same number of electrons', related: ['sp-mixing'] },
  paramagnetic: { name: 'Paramagnetic', also: null, from: 'L5', match: 'paramagnetic|paramagnetism', related: ['diamagnetic', 'paired'] },
  diamagnetic: { name: 'Diamagnetic', also: null, from: 'L5', match: 'diamagnetic|diamagnetism', related: ['paramagnetic', 'paired'] },
  lewis: { name: 'Lewis structure', also: null, from: 'L6', match: 'Lewis structures?', related: [] },
  'bond-length': { name: 'Bond length', also: null, from: 'L13', match: 'bond lengths?|(?:longer|shorter|longest|shortest) bonds?', related: ['bond-order', 'bond-energy'] },
  'bond-energy': { name: 'Bond energy', also: 'How strong a bond is', from: 'L13', match: 'bond energ(?:y|ies)|bond strengths?|(?:stronger|weaker|strongest|weakest) bonds?', related: ['bond-order', 'bond-length'] },
  // ---- M-EXTRAS (terms-and-nav.md §5 rows 41, 42; §6.39 to §6.45)
  homo: { name: 'HOMO', also: 'Short for highest occupied molecular orbital', from: 'X1', match: 'HOMOs?', related: ['lumo'] },
  lumo: { name: 'LUMO', also: 'Short for lowest unoccupied molecular orbital', from: 'X1', match: 'LUMOs?', related: ['homo'] },
}
const TERM_IDS = Object.keys(MO_TERMS) as MoTermId[]

/** Each term and the pattern of the words that name it, longer names first (§4.3). */
export const MO_TERM_ENTRIES: readonly TermEntry<MoTermId>[] = TERM_IDS.map((id) => ({ id, match: MO_TERMS[id].match }))

/** Words a pattern finds that do not mean the term where they stand (D-0028): "stable" outside a sentence about bond
 *  order or a molecule (§4.3), "bonding orbital" right after "non-", and "MO" in capitals only. */
export const moSkip: TermSkip<MoTermId> = (id, words, text, at) => {
  if (id === 'stability') return !/bond order|molecule/i.test(text)
  // M-EXTRAS: HOMO and LUMO in capitals only ("homonuclear" is another word)
  if (id === 'homo' || id === 'lumo') return !/^(HOMO|LUMO)s?$/.test(words)
  if (id === 'bonding' || id === 'bonding-electrons') return /non-?$/i.test(text.slice(0, at))
  if (id === 'molecular-orbital' && /^mos?$/i.test(words)) return !/^MOs?$/.test(words)
  if (id === 'mo-diagram' || id === 'mo-config') return /^mo /i.test(words) && !/^MO /.test(words)
  return false
}

/** The finder. A digit right before a word keeps it plain (kit rule): "2p orbitals" never reads as "p orbitals". */
export const moFinder: TermFinder<MoTermId> = makeTermFinder(MO_TERM_ENTRIES, moSkip)

// ---------------------------------------------------------------------------------------------
// the screen a card opens on (read from the State)

type Pair = 's-s' | 'p-end' | 'p-side' | 'p-across'
const L = (id: LessonId) => LESSON_IDS.indexOf(id)
const STEP_AT = (id: SubStep) => SUB_STEPS.indexOf(id)

/** Valence electrons of each atom a card may name (period 2: the engine's table; period 3: OS 2e 6.4). */
const PERIOD3: Record<string, number> = { Na: 1, Mg: 2, Al: 3, Si: 4, P: 5, Cl: 7, Ar: 8 }
const atomValence = (el: string): number => (el in MO_ATOMS ? MO_ATOMS[el as MoAtom].valence : PERIOD3[el] ?? -1)

const SPECIES = new Map<string, MoSpecies>()
function sp(key: string): MoSpecies {
  let s = SPECIES.get(key)
  if (!s) {
    const p = parseMoKey(key)
    if (!p.ok) throw new Error(`terms: no species ${key}`)
    s = p.s
    SPECIES.set(key, s)
  }
  return s
}
const countOf = (key: string) => valenceElectrons(sp(key))
const orderOfKey = (key: string) => orderFor(sp(key))
const boOf = (key: string) => fill(sp(key)).bondOrder
const unpairedOf = (key: string) => fill(sp(key)).unpaired

/** Pool entries that name a molecule or ion: a species, a series, or one of these items. */
// M-EXTRAS: CN⁻ is outside the engine's species; it has N2's 10 valence electrons and N2's order, so its screen counts
// as N2's for MT1 and MT2 (terms-and-nav.md §3 X1 row: "N2 has CN⁻'s 10 electrons, so the HOMO card skips N2")
const ITEM_SPECIES: Record<string, string[]> = { 'x1-cn': ['n2'], 'hold-be2': ['be2'], 'PR-O2-LEWIS': ['o2'], 'agree-N2': ['n2'], 'agree-F2': ['f2'], 'agree-O2': ['o2'], 'F2-6': ['h2', 'he2'] }
/** What a foundations screen shows (foundations.md §4): its molecule or its atom. */
const SCREEN_SPECIES: Record<string, string[]> = { 'F2-1': ['h2'], 'F2-2': ['h2'], 'F2-3': ['h2'], 'F2-4': ['h2'], 'F2-L': ['he2'], 'F2-5': ['he2'], 'F2-6': ['h2', 'he2'], 'F2-I': ['h2'], label: ['h2'], 'tap-bonding': ['h2'], 'mo-count': ['h2'] }
const SCREEN_ATOMS: Record<string, string[]> = { 'F2-3': ['H'], 'F1-P1': ['N'], 'F1-P2': ['N'], 'F1-P3': ['N'] }
/** The pair a "what do these two orbitals make" question asks about (MT7). */
const SCREEN_PAIRS: Record<string, Pair[]> = { 'F1-4': ['s-s'], 'F1-5': ['s-s'], 'F1-6': ['s-s'], 'F1-I': ['s-s'], 'F1-P1': ['p-end'], 'F1-P2': ['p-side'], 'F1-P3': ['p-end', 'p-side', 'p-across'], 'p-pair': ['p-end', 'p-side', 'p-across'] }
/** The parts of a screen, in order (foundations.md §4). The first not answered is the one open. */
const PARTS: Record<string, string[]> = { QT8: ['1', '2'], QT15: ['1', '2'], 'F0-3': ['Q1', 'Q2'], 'F1-2': ['1', '2'], 'F1-5': ['1', '2'], 'F1-6': ['1', '2', '3'], 'F1-I': ['Q1', 'Q2'], 'F2-1': ['1', '2'], 'F2-2': ['Q1', 'Q2'], 'F2-5': ['1', '2'], 'F2-6': ['1', '2'] }
/** M-FOUND (lead 2026-11-28; code review of fix round 3, finding 1): the part ids foundations stores its answers under
 *  (actions.ts partsOf), each with the PARTS name the holds use. A part name is answered when any of its ids is, so the
 *  real store and a hand-written one both resolve. */
const FOUND_PART_IDS: Record<string, Record<string, string[]>> = {
  'F0-3': { Q1: ['q1'], Q2: ['q2'] },
  'F1-2': { '1': ['drag'], '2': ['pick'] },
  'F1-5': { '1': ['flip'], '2': ['tap'] },
  'F1-6': { '1': ['count'], '2': ['names'], '3': ['sort'] },
  'F1-I': { Q1: ['q1'], Q2: ['q2'] },
  'F2-1': { '1': ['s'], '2': ['ss'] },
  'F2-2': { Q1: ['q1'], Q2: ['q2'] },
  'F2-6': { '1': ['h2-b', 'h2-a', 'he2-b', 'he2-a'], '2': ['rule'] },
}

function entryList(entry: string | null): string[] {
  if (!entry) return []
  if (entry.startsWith('series:')) return entry.slice(7).split(',')
  if (entry.startsWith('item:')) return ITEM_SPECIES[entry.slice(5)] ?? []
  return [entry]
}
const elOf = (key: string) => sp(key).atoms[0]

type Pool = { species: Set<string>; atoms: Set<string>; pairs: Set<Pair> }
const POOLS = new Map<LessonId, Pool>()
/** A lesson's pool (MT12): every species, series member and item species in any phase and the spiral, the atoms of
 *  them and of L0's items, and L6's p pairs (terms-and-nav.md §2.3). */
function poolOf(l: LessonId): Pool {
  const hit = POOLS.get(l)
  if (hit) return hit
  const lesson = LESSONS[l]
  const entries = [...lesson.pools.worked, ...lesson.pools.faded, ...lesson.pools.independent, ...lesson.pools.spiral, ...(lesson.sets ?? []).flatMap((s) => [...s.pools.worked, ...s.pools.faded, ...s.pools.independent])]
  const pool: Pool = { species: new Set(), atoms: new Set(), pairs: new Set(l === 'L6' ? ['p-end', 'p-side', 'p-across'] : []) }
  for (const e of entries) {
    for (const k of entryList(e)) pool.species.add(k)
    const at = /^item:(?:valence|boxes)-([A-Z][a-z]?)$/.exec(e)
    if (at) pool.atoms.add(at[1]!)
  }
  for (const k of pool.species) pool.atoms.add(elOf(k))
  POOLS.set(l, pool)
  return pool
}

/** One screen as the card rules see it. */
export type TermPlace = {
  lesson: LessonId | null
  /** In a lesson (the lesson rules MT12, §4.2, §4.5 apply); free build, Waves and practice are not. */
  inLesson: boolean
  /** Lesson index, or 99 outside a lesson. */
  at: number
  /** Open questions: a sub-step ('G4.3'), a screen or item part ('screen:F1-5:2', 'item:p-pair'), a prediction ('pred:B2'). */
  open: Set<string>
  species: string[]
  atoms: string[]
  pairs: Pair[]
  pool: Pool | null
  solved: readonly string[]
  /** Bond order or an unpaired count is asked, or follows on the same molecule in this lesson (M-0010). */
  boAsked: boolean
  unpairedAsked: boolean
  /** The step on screen (open or answered). */
  step: SubStep | null
}

const resolved = (s: State, key: string) => {
  const r = s.answers[key]
  return !!r && (r.right || r.given)
}

/** The predictions of I-13 and the molecule each is asked on, and the sub-step it comes before. */
const PREDICTIONS: { id: string; lesson: LessonId; on: string; before: SubStep | null }[] = [
  { id: 'He2+-holds', lesson: 'L4', on: 'he2-p1', before: 'G3' },
  { id: 'Be2', lesson: 'L7', on: 'be2', before: 'G4.1' },
  { id: 'B2', lesson: 'L8', on: 'b2', before: 'G3' },
  { id: 'PR-O2-LEWIS', lesson: 'L10', on: 'o2', before: 'G1a' },
  { id: 'PR-O2-PLUS', lesson: 'L12', on: 'o2-p1', before: 'G3c.move' },
  { id: 'PR-N2-PLUS', lesson: 'L12', on: 'n2-p1', before: 'G3c.move' },
]

const PLACES = new WeakMap<State, TermPlace>()
export function placeOf(s: State): TermPlace {
  const hit = PLACES.get(s)
  if (hit) return hit
  const p = placeOfState(s)
  PLACES.set(s, p)
  return p
}
function placeOfState(s: State): TermPlace {
  const inLesson = s.mode === 'lessons' && s.lesson !== null
  const lesson = inLesson ? s.lesson : null
  const item = s.entry?.startsWith('item:') ? s.entry.slice(5) : null
  const screen = s.screen ?? screenOfItem(item)
  const open = new Set<string>()
  if (s.step && !resolved(s, s.step)) open.add(s.step)
  for (const [kind, id] of [['screen', screen], ['item', item]] as const) {
    if (!id) continue
    const base = item ? `item:${item}` : `screen:${screen}`
    const parts = PARTS[id] ?? PARTS[screen ?? ''] ?? null
    if (parts) {
      const ids = FOUND_PART_IDS[id] ?? FOUND_PART_IDS[screen ?? ''] ?? {}
      // a real part is stored under the item (F1-I, F0-3, F2-6) or under the screen (F1-5, F1-6, F2-1), as askKey writes it
      const real = (r: string) => resolved(s, `${base}:${r}`) || (!!screen && resolved(s, `screen:${screen}:${r}`))
      const done = (x: string) => resolved(s, `${base}:${x}`) || (!!ids[x]?.length && ids[x]!.every(real))
      const part = parts.find((x) => !done(x))
      if (part) open.add(`${kind}:${id}:${part}`)
    } else if (!resolved(s, base)) open.add(`${kind}:${id}`)
  }
  const species = [...new Set([...entryList(s.entry), ...(s.species && !s.entry?.startsWith('series:') ? [s.species] : []), ...(screen ? SCREEN_SPECIES[screen] ?? [] : []), ...(item ? SCREEN_SPECIES[item] ?? [] : [])])]
  // ---- M-PRACTICE (W5): a practice screen asks the union of its open parts (terms-and-nav §3 "Practice item"), and every
  // species it names is on screen (practice/status.ts, registered per state by the practice part)
  const ps = s.mode === 'practice' ? practiceStatusOf(s) : null
  if (ps) {
    for (const o of ps.open) open.add(o)
    for (const k of ps.species) if (!species.includes(k)) species.push(k)
  }
  // ---- end M-PRACTICE
  for (const p of PREDICTIONS) {
    if (lesson !== p.lesson || !species.includes(p.on)) continue
    const r = s.predictions[p.id]
    const before = !s.step || !p.before || STEP_AT(s.step) < STEP_AT(p.before)
    if (r ? !r.committed : before && !(p.id === 'PR-O2-LEWIS' && item !== 'PR-O2-LEWIS' && s.step !== null)) open.add(`pred:${p.id}`)
  }
  const atoms = new Set<string>(species.map(elOf))
  const at = /^(?:valence|boxes)-([A-Z][a-z]?)$/.exec(item ?? '')
  if (at) atoms.add(at[1]!)
  for (const el of SCREEN_ATOMS[screen ?? ''] ?? []) atoms.add(el)
  const pairs = [...new Set([...(SCREEN_PAIRS[screen ?? ''] ?? []), ...(SCREEN_PAIRS[item ?? ''] ?? [])])]
  const any = (...keys: string[]) => [...open].some((o) => keys.some((k) => o === k || o.startsWith(`${k}:`)))
  const later = (asked: SubStep, last: SubStep) => !!lesson && !!s.step && open.size > 0 && (LESSONS[lesson].steps[asked] === 'N' || LESSONS[lesson].steps[asked] === 'R') && STEP_AT(s.step) <= STEP_AT(last)
  const boAsked =
    any('G4.1', 'G4.2', 'G4.3', 'G4.4', 'G3c.dir', 'G7.1', 'G7.2', 'pred:He2+-holds', 'pred:Be2', 'pred:PR-O2-PLUS', 'pred:PR-N2-PLUS', 'screen:F2-6', 'item:F2-6', 'item:hold-be2', 'screen:F2-5') || later('G4.3', 'G4.4')
  // DEMO-ITEMS: L10's compare items ask whether the two pictures agree on the unpaired count
  const unpairedAsked = any('G5.1', 'G5.2', 'pred:B2', 'pred:PR-O2-LEWIS', 'item:PR-O2-LEWIS', 'item:agree-N2', 'item:agree-F2', 'item:agree-O2') || later('G5.1', 'G4.4')
  return { lesson, inLesson, at: lesson ? L(lesson) : 99, open, species, atoms: [...atoms], pairs, pool: lesson ? poolOf(lesson) : null, solved: s.solved, boAsked, unpairedAsked, step: s.step }
}
function screenOfItem(item: string | null): string | null {
  if (!item) return null
  if (item.startsWith('boxes-')) return item === 'boxes-C' ? 'F0-0' : item === 'boxes-N' ? 'F0-1' : 'F0-1i'
  if (item === 'valence-O') return 'F0-2'
  if (item.startsWith('valence-')) return 'F0-4'
  if (item.startsWith('shapes-')) return item.slice(7)
  return null
}

const isOpen = (p: TermPlace, ...keys: string[]) => [...p.open].some((o) => keys.some((k) => o === k || o.startsWith(`${k}:`)))
/** The student is in or past this lesson (MT8 "at or before the current one"). Outside a lesson: finished lessons. */
const upTo = (p: TermPlace, l: LessonId) => (p.lesson ? p.at >= L(l) : p.solved.includes(l) || p.solved.some((x) => /^L\d+$/.test(x) && L(x as LessonId) >= L(l)))
/** The lesson is finished ("once L8 is known"). */
const knows = (p: TermPlace, l: LessonId) => (p.lesson ? p.at > L(l) || p.solved.includes(l) : upTo(p, l))

// ---------------------------------------------------------------------------------------------
// the rules (§2.3)

/** What an option names or shows. */
type About = {
  /** Molecules and ions named or drawn, as moKeys. */
  sp?: string[]
  /** Atoms named (symbols, period 3 too); their valence counts are held to MT3. */
  at?: string[]
  /** Electron counts stated outright ("4 core electrons"). */
  n?: number[]
  bo?: number[]
  un?: number[]
  /** Diagrams drawn filled or written as a configuration (MT5). */
  fill?: MoOrder[]
  /** Says which elements use which order, or draws a period 2 order (MT6). */
  order?: boolean
  pair?: Pair[]
  /** At or past this lesson (MT8). */
  from?: LessonId
  /** This lesson finished (MT8 "once L8 is known"). */
  known?: LessonId
}
type Opt = { text: string; about?: About; when?: (p: TermPlace) => boolean; pic?: MoTermPicture; label?: string; noname?: boolean }

/** Reviewed card lines the wording scan refuses (voiceProblems() bans "like", copy.md, as words.ts HELD). Each is
 *  left off every card until learning rewords it; the card shows without that line. Empty since fix round 1 (the
 *  reviewer's replacement lines), and mo-termcards fails if a line is added. */
export const CARD_HELD: Readonly<Record<string, string>> = {}

function passes(o: Opt, p: TermPlace): boolean {
  if (o.text in CARD_HELD) return false
  if (o.when && !o.when(p)) return false
  const a = o.about ?? {}
  if (a.from && !upTo(p, a.from)) return false
  if (a.known && !knows(p, a.known)) return false
  const sps = a.sp ?? []
  // MT1, MT2
  if (sps.some((k) => p.species.includes(k))) return false
  const screenCounts = p.species.map(countOf)
  if ([...sps.map(countOf), ...(a.n ?? [])].some((n) => screenCounts.includes(n))) return false
  // MT3
  const screenVal = p.atoms.map(atomValence)
  if ((a.at ?? []).some((el) => screenVal.includes(atomValence(el)))) return false
  // MT4
  if (p.boAsked && (a.bo ?? []).some((v) => p.species.map(boOf).includes(v))) return false
  if (p.unpairedAsked && (a.un ?? []).some((v) => p.species.map(unpairedOf).includes(v))) return false
  // MT5
  if (isOpen(p, 'G3', 'G6') && p.at >= L('L7') && (a.fill ?? []).some((o) => p.species.map(orderOfKey).includes(o))) return false
  // MT6 (G2, and practice's G2 items QT6 and QT7)
  if (isOpen(p, 'G2', 'item:QT6', 'item:QT7') && (a.order || (a.fill ?? []).some((o) => o !== '1s'))) return false
  // MT7
  if ((a.pair ?? []).some((x) => p.pairs.includes(x)) && p.open.size > 0) return false
  // MT12
  if (p.inLesson && p.pool) {
    if (sps.some((k) => p.pool!.species.has(k))) return false
    if ((a.at ?? []).some((el) => p.pool!.atoms.has(el))) return false
    if ((a.pair ?? []).some((x) => p.pool!.pairs.has(x))) return false
  }
  return true
}
const first = (opts: readonly Opt[], p: TermPlace): Opt | null => opts.find((o) => passes(o, p)) ?? null

// ---------------------------------------------------------------------------------------------
// the hold table (§3; terms-draft.md "Hold-table additions"; BUILD-LOG lead rulings B4, B5)

function heldOn(p: TermPlace): Set<MoTermId> {
  const held = new Set<MoTermId>()
  const add = (...ids: MoTermId[]) => ids.forEach((x) => held.add(x))
  const o = (...k: string[]) => isOpen(p, ...k)
  if (o('screen:F0-0', 'screen:F0-1', 'screen:F0-1i')) add('electron-config', 'orbital-diagram')
  if (o('screen:F0-3', 'screen:F0-3i')) add('s-p')
  if (o('screen:F1-1', 'screen:F1-2:2')) add('in-phase')
  if (o('screen:F1-4')) add('density', 'bonding', 'in-phase')
  if (o('screen:F1-5')) add('antibonding')
  if (o('screen:F1-5:2')) add('node')
  if (o('screen:F1-6:1')) add('molecular-orbital')
  if (o('screen:F1-6:3')) add('bonding', 'antibonding')
  if (o('item:F1-I', 'screen:F1-I')) add('bonding', 'antibonding')
  if (o('item:F1-I:Q2', 'screen:F1-I:Q2')) add('node')
  if (o('screen:F1-P1', 'screen:F1-P2', 'screen:F1-P3')) add('sigma', 'pi', 'node', 'overlap', 'in-phase', 'bonding', 'antibonding')
  if (o('screen:F2-1')) add('mo-diagram', 'energy-level')
  if (o('screen:F2-1:1')) add('bonding')
  // M-FOUND (lead 2026-11-28; learning round 3, R3-M2): held from part 1 on, so no related chip opens it before part 2
  if (o('screen:F2-1:1', 'screen:F2-1:2')) add('antibonding')
  if (o('screen:F2-2:Q1')) add('node', 'antibonding')
  if (o('screen:F2-L', 'screen:F2-I', 'item:label', 'item:tap-bonding', 'item:mo-count')) add('bonding', 'antibonding', 'mo-diagram', 'energy-level')
  if (o('item:mo-count')) add('molecular-orbital')
  if (o('screen:F2-6', 'item:F2-6')) add('bond-order', 'stability')
  if (o('screen:F2-6:2', 'item:F2-6:2')) add('bonding-electrons')
  if (o('G2', 'item:QT6', 'item:QT7')) add('sp-mixing', 'mo-config', 'same-count')
  if (o('G3c.dir')) add('stability', 'bond-order', 'bond-length', 'bond-energy')
  if (o('G4.1')) add('bonding-electrons', 'label')
  if (o('G4.1', 'G4.2', 'G4.3', 'G4.4')) add('stability')
  if (o('pred:He2+-holds', 'pred:Be2')) add('stability', 'bond-order')
  if (o('pred:B2')) add('paired', 'degenerate', 'hund', 'paramagnetic', 'diamagnetic')
  if (o('pred:PR-O2-PLUS', 'pred:PR-N2-PLUS')) add('stability', 'bond-order', 'bond-length', 'bond-energy')
  if (o('pred:PR-O2-LEWIS', 'item:PR-O2-LEWIS')) add('paramagnetic', 'diamagnetic')
  if (o('G5.2')) add('paramagnetic', 'diamagnetic')
  if (o('G7.2')) add('bond-length', 'bond-energy', 'stability')
  if (o('item:p-count-atom')) add('s-p')
  if (o('item:mo-count-six')) add('molecular-orbital')
  if (o('item:p-pair', 'item:QT1')) add('sigma', 'pi', 'bonding', 'antibonding', 'in-phase')
  // practice (W5 wires the keys): QT2 is a sort with no G4.1 before it (review M3); QT8 part 2 is G5.2's pick (B5)
  if (o('item:QT2')) add('label', 'bonding-electrons')
  if (o('item:QT8:2')) add('paramagnetic', 'diamagnetic')
  return held
}

/** Highlighted up to L6, plain in the lessons from L7 on (§4.2). */
const PLAIN_FROM_L7: readonly MoTermId[] = ['atomic-orbital', 's-p', 'orbital-diagram', 'electron-config', 'phase', 'in-phase', 'overlap', 'density', 'spin', 'ion', 'valence', 'core']

// ---------------------------------------------------------------------------------------------
// the pictures' data (§7)

/** One atom's boxes in an atom pair: its name over its groups, rings on lone arrows, the magnet beside it. */
export type AtomBoxes = { el: string; name: string; groups: { label: string; e: number[] }[]; magnet: 'para' | 'dia' }
export type LevelsPic = { kind: 'levels'; diagram: MoOrder | '2s'; species: string | null; filled: boolean; bands?: boolean; rings?: boolean; core?: boolean; magnet?: 'para' | 'dia'; counts?: boolean; numbers?: boolean; mark?: { level: LevelId; text: string } }
export type MoTermPicture =
  | { kind: 'sphere'; label: string; dots: number }
  | { kind: 'sp' }
  | { kind: 'boxes'; el?: string; groups: { label: string; e: number[] }[]; numbers?: boolean; rings?: boolean; config?: string }
  | { kind: 'atoms'; a: AtomBoxes; b: AtomBoxes }
  | { kind: 'phase' }
  | { kind: 'waves' }
  | { kind: 'overlap' }
  | { kind: 'shade' }
  | { kind: 'combine'; pair: Pair; sign: 'same' | 'opposite' | 'both'; result: 'none' | 'mo' | 'two' }
  | { kind: 'node' }
  | LevelsPic
  | { kind: 'two'; a: LevelsPic; b: LevelsPic }
  | { kind: 'names' }
  | { kind: 'bars'; rows: { label: string; bo: string }[]; strength?: boolean }
  | { kind: 'counts'; pairs: [number, number][]; plain?: boolean }
  | { kind: 'table'; mark: string | null; split: boolean }
  | { kind: 'formulas'; items: { f: string; n: string }[] }
  | { kind: 'spin'; refused?: { from: string; to: string } }
  | { kind: 'lewis'; species: 'f2' | 'n2' }

// ---------------------------------------------------------------------------------------------
// the cards (terms-draft.md, text as reviewed)

type Built = { means: string; example: string; note: string | null; picture: MoTermPicture; pictureLabel: string; also?: string | null }
type Builder = (p: TermPlace) => Built | null

const lv = (diagram: LevelsPic['diagram'], species: string | null, more: Partial<LevelsPic> = {}): LevelsPic => ({ kind: 'levels', diagram, species, filled: species !== null, ...more })

/** A card from its parts: the meaning, the example options, the note options. Null when no example passes. */
function card(p: TermPlace, means: string, examples: readonly Opt[], notes: readonly Opt[], fallback: { pic: MoTermPicture; label: string }): Built | null {
  const ex = first(examples, p)
  if (!ex) return null
  // every molecule a picture draws is one its option names, so the rules read the picture too (review M1)
  for (const m of JSON.stringify(ex.pic ?? null).matchAll(/"species":"([a-z0-9-]+)"/g))
    if (!(ex.about?.sp ?? []).includes(m[1]!)) throw new Error(`terms: a picture draws ${m[1]} and its option does not name it: ${ex.text}`)
  const note = first(notes, p)
  return { means, example: ex.text, note: note?.text ?? null, picture: ex.pic ?? fallback.pic, pictureLabel: ex.label ?? fallback.label }
}
const fixed = (text: string, about: About = {}): Opt => ({ text, about })

/** G4.1's sort, or practice QT2 (two counts read with no sort before it): the star rule is what is asked (review B1, M3). */
const sortOpen = (p: TermPlace) => isOpen(p, 'G4.1', 'item:QT2')
/** The screen's molecule sits on the 1s diagram: σ1s and σ*1s are on the board. */
const on1s = (p: TermPlace) => p.species.some((k) => orderOfKey(k) === '1s')
const IN_PHASE_LINE = 'Two orbitals that combine in phase make a bonding orbital, with more electron density between the nuclei.'
const OUT_PHASE_LINE = 'Two orbitals that combine out of phase make an antibonding orbital, with a node between the nuclei.'

/** While G6 is open, a screen molecule or ion holds `n` electrons in π2p: a note writing (π2p)^n would be a term of
 *  the answer (terms-draft t.degenerate, t.mo-config). */
const g6Has = (p: TermPlace, n: number) => isOpen(p, 'G6') && p.species.some((k) => fill(sp(k)).tally.some((t) => t.level === 'pi2p' && t.n === n))

/** Per-atom count asked (G1a, F0-2, F0-4). */
const atomCountOpen = (p: TermPlace) => isOpen(p, 'G1a', 'screen:F0-2', 'screen:F0-4')
const sodiumBoxes: MoTermPicture = { kind: 'boxes', el: 'Na', groups: [{ label: '1s', e: [2] }, { label: '2s', e: [2] }, { label: '2p', e: [2, 2, 2] }, { label: '3s', e: [1] }] }
const mgBoxes: MoTermPicture = { kind: 'boxes', el: 'Mg', groups: [{ label: '1s', e: [2] }, { label: '2s', e: [2] }, { label: '2p', e: [2, 2, 2] }, { label: '3s', e: [2] }] }
const alBoxes: MoTermPicture = { kind: 'boxes', el: 'Al', groups: [{ label: '1s', e: [2] }, { label: '2s', e: [2] }, { label: '2p', e: [2, 2, 2] }, { label: '3s', e: [2] }, { label: '3p', e: [1, 0, 0] }] }

const BUILD: Record<MoTermId, Builder> = {
  'atomic-orbital': (p) =>
    card(
      p,
      'An atomic orbital is the region around one atom\'s nucleus where an electron is likely to be found. Each orbital holds at most 2 electrons.',
      [
        { text: 'Sodium\'s outermost electron is in its 3s orbital, a sphere around the nucleus. The 3s orbital can hold 2 electrons, and sodium\'s holds 1.', about: { at: ['Na'] }, pic: { kind: 'sphere', label: '3s', dots: 1 }, label: 'A 3s orbital drawn as one shaded sphere around a nucleus, with 1 electron in it.' },
        { text: 'Magnesium\'s 2 outermost electrons are both in its 3s orbital, a sphere around the nucleus.', about: { at: ['Mg'] }, pic: { kind: 'sphere', label: '3s', dots: 2 }, label: 'A 3s orbital drawn as one shaded sphere around a nucleus, with 2 electrons in it.' },
      ],
      [fixed('An orbital shows where an electron is likely to be. It does not trace a path the electron moves along.')],
      { pic: { kind: 'sphere', label: '3s', dots: 1 }, label: '' },
    ),
  's-p': (p) =>
    card(
      p,
      'An s orbital is a sphere around the nucleus. A p orbital has two lobes on opposite sides of the nucleus. From the second shell on, each shell has 3 p orbitals at right angles to each other: px, py and pz.',
      [{ text: 'The second shell has one 2s orbital and three 2p orbitals. Together they hold up to 8 electrons.', pic: { kind: 'sp' }, label: 'One s orbital as a sphere, and three p orbitals along x, y and z, each with its two lobes in two colors.' }],
      [fixed('The two lobes of a p orbital are one orbital. They hold at most 2 electrons between them.')],
      { pic: { kind: 'sp' }, label: '' },
    ),
  'orbital-diagram': (p) =>
    card(
      p,
      'An orbital diagram draws each orbital as a box and each electron as an arrow in it. Lower energy is lower on the page, or further left.',
      [
        { text: 'Sodium has 11 electrons: 2 arrows in the 1s box, 2 in the 2s box, 2 in each of the three 2p boxes, and 1 in the 3s box.', about: { at: ['Na'], n: [11] }, when: (x) => x.lesson === 'L0', pic: sodiumBoxes, label: 'Sodium\'s boxes: 2 arrows in 1s, 2 in 2s, 2 in each of the three 2p boxes, and 1 in 3s.' },
        { text: 'Boron has 5 electrons: 2 arrows in the 1s box, 2 in the 2s box, and 1 in one of the three 2p boxes.', about: { at: ['B'], n: [5] }, pic: { kind: 'boxes', groups: [{ label: '1s', e: [2] }, { label: '2s', e: [2] }, { label: '2p', e: [1, 0, 0] }] }, label: 'Boron\'s boxes: 2 arrows in 1s, 2 in 2s, and 1 in one of the three 2p boxes.' },
        { text: 'Sodium has 11 electrons: 2 arrows in the 1s box, 2 in the 2s box, 2 in each of the three 2p boxes, and 1 in the 3s box.', about: { at: ['Na'], n: [11] }, pic: sodiumBoxes, label: 'Sodium\'s boxes: 2 arrows in 1s, 2 in 2s, 2 in each of the three 2p boxes, and 1 in 3s.' },
      ],
      [fixed('An MO diagram uses the same arrows for the orbitals of a whole molecule.')],
      { pic: sodiumBoxes, label: '' },
    ),
  'electron-config': (p) =>
    card(
      p,
      'An electron configuration lists an atom\'s groups of orbitals that hold electrons (1s, 2s, 2p and up), lowest energy first, with the number of electrons in each group written up high. 2p is 3 orbitals, so it holds up to 6.',
      [
        { text: 'Sodium is 1s^2 2s^2 2p^6 3s^1: 2 electrons in 1s, 2 in 2s, 6 in the three 2p orbitals and 1 in 3s.', about: { at: ['Na'] }, pic: { ...sodiumBoxes, config: '1s^2 2s^2 2p^6 3s^1' } as MoTermPicture, label: 'Sodium\'s boxes with 1s^2 2s^2 2p^6 3s^1 written under them.' },
        { text: 'Magnesium is 1s^2 2s^2 2p^6 3s^2.', about: { at: ['Mg'] }, pic: { ...mgBoxes, config: '1s^2 2s^2 2p^6 3s^2' } as MoTermPicture, label: 'Magnesium\'s boxes with 1s^2 2s^2 2p^6 3s^2 written under them.' },
        { text: 'Aluminum is 1s^2 2s^2 2p^6 3s^2 3p^1.', about: { at: ['Al'] }, pic: { ...alBoxes, config: '1s^2 2s^2 2p^6 3s^2 3p^1' } as MoTermPicture, label: 'Aluminum\'s boxes with 1s^2 2s^2 2p^6 3s^2 3p^1 written under them.' },
      ],
      [
        { text: 'The raised numbers for the outer shell add up to the valence electrons. Sodium\'s outer shell is 3s^1, so it has 1.', about: { at: ['Na'] } },
        { text: 'The raised numbers for the outer shell add up to the valence electrons. Magnesium\'s outer shell is 3s^2, so it has 2.', about: { at: ['Mg'] } },
      ],
      { pic: sodiumBoxes, label: '' },
    ),
  valence: (p) =>
    card(
      p,
      'Valence electrons are the electrons in an atom\'s outer shell. A diagram for two period 2 atoms draws only these: the 2s and 2p electrons.',
      [
        { text: 'Each boron atom brings 3 valence electrons, so B2 has 3 + 3 = 6. B2^− has 1 more, 7, and B2^+ has 1 fewer, 5.', about: { at: ['B'], sp: ['b2', 'b2-m1', 'b2-p1'], from: 'L7' }, pic: { kind: 'table', mark: 'B', split: false }, label: 'The period 2 row with boron marked and its 3 valence electrons written under it.' },
        { text: 'Each fluorine atom brings 7 valence electrons, so F2 has 7 + 7 = 14. F2^− has 1 more, 15, and F2^+ has 1 fewer, 13.', about: { at: ['F'], sp: ['f2', 'f2-m1', 'f2-p1'], from: 'L7' }, pic: { kind: 'table', mark: 'F', split: false }, label: 'The period 2 row with fluorine marked and its 7 valence electrons written under it.' },
        { text: 'Each lithium atom brings 1 valence electron, so Li2 has 1 + 1 = 2. Li2^+ has 1 fewer, 1.', about: { at: ['Li'], sp: ['li2', 'li2-p1'], from: 'L7' }, pic: { kind: 'table', mark: 'Li', split: false }, label: 'The period 2 row with lithium marked and its 1 valence electron written under it.' },
        { text: 'A chlorine atom has 7 valence electrons: 2 in 3s and 5 in 3p.', about: { at: ['Cl'] }, pic: { kind: 'boxes', el: 'Cl', groups: [{ label: '3s', e: [2] }, { label: '3p', e: [2, 2, 1] }] }, label: 'Chlorine\'s outer shell: 2 arrows in 3s and 5 in the three 3p boxes.' },
        { text: 'An aluminum atom has 3 valence electrons: 2 in 3s and 1 in 3p.', about: { at: ['Al'] }, pic: { kind: 'boxes', el: 'Al', groups: [{ label: '3s', e: [2] }, { label: '3p', e: [1, 0, 0] }] }, label: 'Aluminum\'s outer shell: 2 arrows in 3s and 1 in one 3p box.' },
      ],
      [fixed('A minus charge means extra electrons, so add them. A plus charge means electrons were taken away, so subtract them.')],
      { pic: { kind: 'table', mark: null, split: false }, label: '' },
    ),
  core: (p) => {
    const short = 'Core electrons are the electrons in an atom\'s full inner shells.'
    // before L4 the card stops after its first sentence (MT8), and while an atom's count is open (risky case 3)
    const means = atomCountOpen(p) || !upTo(p, 'L4') ? short : `${short} A period 2 atom has 2 of them, both in 1s.`
    // in L7 it stops after its meaning on every screen (m8); before L4 only L0's sodium line can follow it
    const meaningOnly = p.lesson === 'L7' || (!upTo(p, 'L4') && p.lesson !== 'L0')
    const pic: MoTermPicture = lv('2s', null, { core: true })
    const label = 'A small 2s diagram with a greyed σ1s and σ*1s pair under a dashed line.'
    // period 3 lines (OS 2e 6.4) stand in wherever the carbon line is cut, so the card always has an example (lead ruling);
    // the magnesium and aluminum lines are written on the sodium line's pattern (wording for learning's review)
    const p3: Opt[] = [
      { text: 'A sodium atom has 10 core electrons, in 1s, 2s and 2p, and 1 valence electron, in 3s.', about: { at: ['Na'], n: [10] }, pic: sodiumBoxes, label: 'Sodium\'s boxes: 10 core electrons in 1s, 2s and 2p, and 1 in 3s.' },
      { text: 'A magnesium atom has 10 core electrons, in 1s, 2s and 2p, and 2 valence electrons, in 3s.', about: { at: ['Mg'], n: [10] }, pic: mgBoxes, label: 'Magnesium\'s boxes: 10 core electrons in 1s, 2s and 2p, and 2 in 3s.' },
      { text: 'An aluminum atom has 10 core electrons, in 1s, 2s and 2p, and 3 valence electrons, in 3s and 3p.', about: { at: ['Al'], n: [10] }, pic: alBoxes, label: 'Aluminum\'s boxes: 10 core electrons in 1s, 2s and 2p, and 3 in 3s and 3p.' },
    ]
    const examples: Opt[] = meaningOnly
      ? p3
      : [
          { text: 'Two carbon atoms have 4 core electrons between them. Their two 1s orbitals make σ1s and σ*1s, which hold 2 electrons each. 2 bonding and 2 antibonding electrons add nothing to the bond order, so the diagram leaves the 1s level out.', about: { at: ['C'], n: [4], from: 'L8' }, when: (x) => !sortOpen(x), pic, label },
          { text: 'Two fluorine atoms have 4 core electrons between them. Their two 1s orbitals make σ1s and σ*1s, which hold 2 electrons each. 2 bonding and 2 antibonding electrons add nothing to the bond order, so the diagram leaves the 1s level out.', about: { at: ['F'], n: [4], from: 'L8' }, when: (x) => !sortOpen(x), pic, label },
          { text: 'Two boron atoms have 4 core electrons between them. Their two 1s orbitals make σ1s and σ*1s, which hold 2 electrons each. 2 bonding and 2 antibonding electrons add nothing to the bond order, so the diagram leaves the 1s level out.', about: { at: ['B'], n: [4], from: 'L8' }, when: (x) => !sortOpen(x), pic, label },
          ...p3,
        ]
    return card(p, means, examples, meaningOnly && p.lesson === 'L7' ? [] : [fixed('Count only valence electrons for a period 2 diagram. The 1s electrons are not drawn on it.')], { pic, label })
  },
  ion: (p) => {
    const pic = (a: string, b: string, an: string, bn: string): MoTermPicture => ({ kind: 'formulas', items: [{ f: a, n: an }, { f: b, n: bn }] })
    return card(
      p,
      'An ion is an atom or molecule with a charge, because it has gained or lost electrons. A minus sign means extra electrons, and a plus sign means fewer.',
      [
        { text: 'F2^− has 1 more electron than F2. Li2^+ has 1 fewer than Li2.', about: { sp: ['f2-m1', 'f2', 'li2-p1', 'li2'], from: 'L7' }, pic: pic('F2^−', 'Li2^+', '1 more than F2', '1 fewer than Li2'), label: 'F2^− and Li2^+, each with its change in electrons under it.' },
        { text: 'C2^− has 1 more electron than C2. H2^+ has 1 fewer than H2.', about: { sp: ['c2-m1', 'c2', 'h2-p1', 'h2'], from: 'L7' }, pic: pic('C2^−', 'H2^+', '1 more than C2', '1 fewer than H2'), label: 'C2^− and H2^+, each with its change in electrons under it.' },
        { text: 'H2^− has 1 more electron than H2. H2^+ has 1 fewer.', about: { sp: ['h2-m1', 'h2', 'h2-p1'] }, pic: pic('H2^−', 'H2^+', '1 more than H2', '1 fewer than H2'), label: 'H2^− and H2^+, each with its change in electrons under it.' },
        { text: 'Al^3+ has 3 fewer electrons than an aluminum atom. Cl^− has 1 more electron than a chlorine atom.', about: { at: ['Al', 'Cl'] }, pic: pic('Al^3+', 'Cl^−', '3 fewer than Al', '1 more than Cl'), label: 'Al^3+ and Cl^−, each with its change in electrons under it.' },
      ],
      [
        { text: 'An ion uses the diagram of its element: N2^2− is drawn on N2\'s diagram.', about: { sp: ['n2-m2', 'n2'], from: 'L9', order: true } },
        { text: 'An ion uses the diagram of its element: O2^2+ is drawn on O2\'s diagram.', about: { sp: ['o2-p2', 'o2'], from: 'L9', known: 'L10', order: true } },
      ],
      { pic: pic('H2^−', 'H2^+', '', ''), label: '' },
    )
  },
  phase: (p) =>
    card(
      p,
      'An orbital is a wave, and each part of it has a sign, plus or minus. That sign is its phase.',
      [{ text: 'The two lobes of a 2p orbital have opposite signs, so they are two colors. A 1s orbital has one sign all over, so it is one color.', pic: { kind: 'phase' }, label: 'A 2p orbital with a plus lobe and a minus lobe in two colors, beside a 1s orbital in one color.' }],
      [fixed('The sign is not an electric charge. Electrons are found in both lobes.')],
      { pic: { kind: 'phase' }, label: '' },
    ),
  'in-phase': (p) =>
    card(
      p,
      'Two waves are in phase where they have the same sign. There they add up to a bigger wave. Two waves are out of phase where their signs are opposite, and there they cancel.',
      [
        { text: 'Two 2p orbitals end to end, with same-sign lobes facing, overlap in phase. Flip the sign of one of them and the facing lobes are out of phase.', about: { pair: ['p-end'] }, pic: { kind: 'waves' }, label: 'Two rows of waves with their sums: in phase they add to a bigger wave, out of phase they cancel to a flat line.' },
        { text: 'Two 1s orbitals with the same sign overlap in phase. Flip the sign of one and they overlap out of phase.', about: { pair: ['s-s'] }, pic: { kind: 'waves' }, label: 'Two rows of waves with their sums: in phase they add to a bigger wave, out of phase they cancel to a flat line.' },
      ],
      [fixed('Flipping the sign of one orbital puts opposite-sign lobes face to face, so in phase becomes out of phase.')],
      { pic: { kind: 'waves' }, label: '' },
    ),
  overlap: (p) =>
    card(
      p,
      'Two orbitals overlap when they take up some of the same space. That happens when their atoms come close together. A bond needs overlap.',
      [{ text: 'Two 2p orbitals that point at each other overlap end to end, along the line between the nuclei. Two 2p orbitals side by side overlap above and below that line.', about: { pair: ['p-end', 'p-side'] }, pic: { kind: 'overlap' }, label: 'Two p orbitals end to end and two side by side, with the space they share shaded.' }],
      [fixed('Side-by-side p orbitals overlap less than p orbitals that point at each other. That is why a pi bond is weaker than a sigma bond.')],
      { pic: { kind: 'overlap' }, label: '' },
    ),
  density: (p) =>
    card(
      p,
      'Electron density is how likely an electron is to be found at a place. Darker shading means more likely.',
      [{ text: 'A lone hydrogen atom\'s 1s shading is darkest at the nucleus and fades out in every direction.', about: { at: ['H'] }, pic: { kind: 'shade' }, label: 'One atom\'s 1s shading, darkest at the nucleus and fading outward.' }],
      isOpen(p, 'screen:F1-6', 'item:F1-I', 'screen:F1-I') ? [] : [fixed('In a bonding orbital the density between the nuclei goes up compared with the two separate atoms. The darkest spots are still at the nuclei.')],
      { pic: { kind: 'shade' }, label: '' },
    ),
  'molecular-orbital': (p) =>
    card(
      p,
      'A molecular orbital belongs to the whole molecule instead of one atom. It is made by combining atomic orbitals of the atoms, and it holds at most 2 electrons.',
      [
        { text: 'Two 2p orbitals side by side make one bonding and one antibonding pi orbital.', about: { pair: ['p-side'], from: 'L7' }, pic: { kind: 'combine', pair: 'p-side', sign: 'both', result: 'two' }, label: 'Two side-by-side 2p orbitals, an arrow, and the two molecular orbitals they make.' },
        { text: 'Two 1s orbitals make two molecular orbitals: σ1s and σ*1s.', about: { pair: ['s-s'] }, when: (x) => !isOpen(x, 'screen:F1-6') && !(x.lesson === 'L1' && !x.solved.includes('L1') && x.open.size > 0 && !isOpen(x, 'screen:F1-1', 'screen:F1-2', 'screen:F1-3')), pic: { kind: 'combine', pair: 's-s', sign: 'both', result: 'two' }, label: 'Two 1s orbitals, an arrow, and the two molecular orbitals they make.' },
      ],
      [fixed('Count orbitals in and out: the number of molecular orbitals always equals the number of atomic orbitals combined.')],
      { pic: { kind: 'combine', pair: 's-s', sign: 'both', result: 'two' }, label: '' },
    ),
  bonding: (p) => {
    const pic: MoTermPicture = { kind: 'combine', pair: 's-s', sign: 'same', result: 'mo' }
    const label = 'Two orbitals before they combine, and the bonding orbital after, with the region between the nuclei shaded.'
    // on G4.1, QT2, every 1s screen (σ1s is on the board) and F2-6, the line that names no level (learning B1, lead ruling)
    const plain = sortOpen(p) || on1s(p) || isOpen(p, 'screen:F2-6', 'item:F2-6')
    return card(
      p,
      'A bonding orbital is a molecular orbital made when atomic orbitals combine in phase. The electron density between the two nuclei goes up, and the orbital is lower in energy than the atomic orbitals that made it.',
      plain
        ? [{ text: IN_PHASE_LINE, pic, label }]
        : [
            { text: 'Two 2p orbitals end to end with same-sign lobes facing make σ2p, a bonding orbital with one big lobe between the nuclei.', about: { pair: ['p-end'], from: 'L6' }, pic: { kind: 'combine', pair: 'p-end', sign: 'same', result: 'mo' }, label },
            { text: 'Two 1s orbitals with the same sign make σ1s, a bonding orbital with more electron density between the nuclei.', about: { pair: ['s-s'] }, pic, label },
            { text: IN_PHASE_LINE, pic, label },
          ],
      sortOpen(p) ? [] : [fixed('Bonding orbitals have no star in their name: σ2s, π2p, σ2p.', { from: 'L6' })],
      { pic, label },
    )
  },
  antibonding: (p) => {
    const cut = !upTo(p, 'L4') || isOpen(p, 'screen:F2-6', 'item:F2-6', 'pred:He2+-holds', 'pred:Be2', 'pred:PR-O2-PLUS', 'pred:PR-N2-PLUS', 'G3c.dir') || (p.species.includes('h2') && p.species.includes('he2'))
    const g41 = sortOpen(p)
    const f26 = on1s(p) || isOpen(p, 'screen:F2-6', 'item:F2-6')
    const base = 'An antibonding orbital is a molecular orbital made when atomic orbitals combine out of phase. It has a node between the two nuclei, and it is higher in energy than the atomic orbitals that made it.'
    const pic: MoTermPicture = { kind: 'combine', pair: 's-s', sign: 'opposite', result: 'mo' }
    const label = 'The antibonding orbital with its node drawn dashed between the nuclei.'
    const plusPred = isOpen(p, 'pred:PR-O2-PLUS', 'pred:PR-N2-PLUS', 'G3c.dir')
    const examples: Opt[] = g41
      ? [{ text: OUT_PHASE_LINE, pic, label }]
      : f26
        ? [{ text: OUT_PHASE_LINE, pic, label }]
        : [
            { text: 'Two 2p orbitals side by side with opposite signs facing make π*2p, an antibonding orbital.', about: { pair: ['p-side'], from: 'L6' }, when: () => !plusPred, pic: { kind: 'combine', pair: 'p-side', sign: 'opposite', result: 'mo' }, label },
            { text: 'Two 1s orbitals with opposite signs make σ*1s, an antibonding orbital with a node halfway between the nuclei.', about: { pair: ['s-s'] }, when: (x) => !x.species.some((k) => orderOfKey(k) === '1s'), pic, label },
            { text: OUT_PHASE_LINE, pic, label },
          ]
    const b = card(p, cut ? base : `${base} Each electron in it cancels one bonding electron when you work out the bond order.`, examples, isOpen(p, 'pred:Be2') ? [] : [fixed('An antibonding orbital is on the diagram even when it is empty. Electrons go into it once every level below it is full.')], { pic, label })
    return b && g41 ? { ...b, also: null } : b
  },
  node: (p) =>
    card(
      p,
      'A node is a place where the wave is zero, so an electron is never found there. A node sits where the sign changes.',
      [{ text: 'A single 2p orbital has a node through its nucleus, between its two lobes.', pic: { kind: 'node' }, label: 'One 2p orbital with the flat node through its nucleus drawn dashed.' }],
      [fixed('Every pi orbital has a node along the line between the nuclei, bonding or not. An antibonding orbital has one more node, between the nuclei and across that line.', { from: 'L6' })],
      { pic: { kind: 'node' }, label: '' },
    ),
  'mo-diagram': (p) => {
    const g2 = isOpen(p, 'G2')
    const pic = g2 ? lv('1s', null) : lv('2s', null)
    return card(
      p,
      'An MO diagram shows the orbitals by energy, with energy going up the page. Each atom\'s orbitals sit in a column at the left and the right. The molecule\'s orbitals sit in the middle, and dashed lines show which atomic orbitals made each one.',
      [{ text: 'On a period 2 diagram, each atom\'s 2s line sits at a side, and two molecular orbitals sit between them.', pic, label: g2 ? 'An empty 1s diagram: each atom\'s 1s line at a side and two molecular orbitals in the middle.' : 'The 2s part of a period 2 diagram, empty: each atom\'s 2s line at a side and two molecular orbitals in the middle.' }],
      [fixed('Lines at the same height have the same energy.')],
      { pic, label: '' },
    )
  },
  'energy-level': (p) => {
    const atomLine = (el: MoAtom, name: string): Opt => ({ text: `In ${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name} atom, 1s is lowest, 2s is above it, and the three 2p orbitals sit above that at one height.`, about: { at: [el] }, pic: { kind: 'boxes', groups: [{ label: '1s', e: [0] }, { label: '2s', e: [0] }, { label: '2p', e: [0, 0, 0] }] }, label: `A ${name} atom's levels: 1s lowest, 2s above it, the three 2p orbitals above that at one height.` })
    return card(
      p,
      'Each short line on an MO diagram is one orbital, drawn at the height of its energy. Lower on the page means lower energy, and an electron there is more stable.',
      [atomLine('B', 'boron'), atomLine('C', 'carbon'), atomLine('F', 'fluorine')],
      [fixed('Up the page means higher energy.')],
      { pic: sodiumBoxes, label: '' },
    )
  },
  'bonding-electrons': (p) => {
    const pic: LevelsPic = lv('1s', 'he2-p1', { bands: true })
    return card(
      p,
      'Bonding electrons are the electrons in bonding orbitals. Antibonding electrons are the ones in antibonding orbitals, the orbitals with a star in their name.',
      [
        { text: 'He2^+ has 3 electrons: 2 bonding electrons in σ1s and 1 antibonding electron in σ*1s.', about: { sp: ['he2-p1'], fill: ['1s'] }, when: (x) => !sortOpen(x), pic, label: 'He2^+\'s filled 1s diagram: σ1s on the bonding band with 2 electrons, σ*1s on the antibonding band with 1.' },
        { text: '6 electrons sit in orbitals with no star in their name and 2 in orbitals with a star: 6 bonding electrons and 2 antibonding electrons.', about: { n: [8] }, noname: true, pic: { kind: 'counts', pairs: [[6, 2]] }, label: 'Two count boxes: Bonding electrons 6, Antibonding electrons 2.' },
      ],
      isOpen(p, 'item:QT2') ? [] : [fixed('Sort by the star in the name. σ*2s is an antibonding orbital even though it sits below π2p.', { from: 'L7' })],
      { pic, label: '' },
    )
  },
  spin: (p) =>
    card(
      p,
      'Each electron has a spin of one of two kinds, called up and down. Diagrams draw an electron as an arrow pointing up or down.',
      [{ text: 'A full orbital holds one up arrow and one down arrow.', pic: { kind: 'spin' }, label: 'One box with an up arrow and a down arrow.' }],
      [fixed('In one orbital the two spins are always opposite.')],
      { pic: { kind: 'spin' }, label: '' },
    ),
  aufbau: (p) => {
    const nums = (pic: LevelsPic): LevelsPic => ({ ...pic, numbers: true })
    const examples: Opt[] = [
      { text: 'Boron\'s 5 electrons fill 1s, then 2s, then 1 goes into 2p.', about: { at: ['B'], n: [5] }, when: (x) => !upTo(x, 'L7'), pic: { kind: 'boxes', groups: [{ label: '1s', e: [2] }, { label: '2s', e: [2] }, { label: '2p', e: [1, 0, 0] }], numbers: true }, label: 'Boron\'s boxes with the fill order numbered beside each arrow: 1s, then 2s, then one 2p box.' },
      { text: 'He2^+ has 3 electrons: 2 go into σ1s, the lowest level, and the third goes into σ*1s.', about: { sp: ['he2-p1'], fill: ['1s'], from: 'L7' }, when: (x) => !x.species.some((k) => orderOfKey(k) === '1s') && !isOpen(x, 'G2') || isOpen(x, 'G2'), pic: nums(lv('1s', 'he2-p1')), label: 'He2^+\'s 1s diagram with its 3 electrons numbered in fill order.' },
      { text: 'Li2 has 2 valence electrons, and both go into σ2s, the lowest level.', about: { sp: ['li2'], fill: ['mixed'], from: 'L7' }, when: (x) => !knows(x, 'L8'), pic: nums(lv('mixed', 'li2')), label: 'Li2\'s diagram with its 2 electrons numbered in σ2s.' },
      { text: 'B2\'s 6 valence electrons fill σ2s, then σ*2s, then the two π2p orbitals.', about: { sp: ['b2'], fill: ['mixed'], known: 'L8' }, pic: nums(lv('mixed', 'b2')), label: 'B2\'s diagram with its 6 electrons numbered in fill order.' },
      { text: 'F2\'s 14 valence electrons fill σ2s, σ*2s, σ2p, π2p and π*2p, in that order from the bottom.', about: { sp: ['f2'], fill: ['unmixed'], from: 'L9', order: true }, pic: nums(lv('unmixed', 'f2')), label: 'F2\'s diagram with its 14 electrons numbered in fill order.' },
    ]
    return card(
      p,
      'Electrons go into the lowest level that still has room, then the level above it.',
      examples,
      sortOpen(p) ? [] : [fixed('A level fills once every level below it is full, whether it is bonding or antibonding.', { from: 'L8' })],
      { pic: lv('1s', null), label: '' },
    )
  },
  pauli: (p) => {
    const refused = (from: string, to: string): MoTermPicture => ({ kind: 'spin', refused: { from, to } })
    const lab = (from: string, to: string) => `A full ${from} box with an up arrow and a down arrow, a third arrow turned away above it, and the empty ${to} beside it.`
    const pic = refused('1s', '2s')
    const label = lab('1s', '2s')
    return card(
      p,
      'One orbital holds at most 2 electrons, and the 2 must have opposite spins: one up, one down.',
      [
        { text: 'Lithium\'s third electron cannot join the 2 in its 1s orbital, so it goes into 2s.', about: { at: ['Li'] }, pic, label },
        { text: 'Boron\'s fifth electron cannot join the 2 in 2s, so it goes into 2p.', about: { at: ['B'] }, pic: refused('2s', '2p'), label: lab('2s', '2p') },
        { text: 'Aluminum\'s 3s orbital already holds 2 electrons, so its thirteenth electron goes into 3p.', about: { at: ['Al'] }, pic: refused('3s', '3p'), label: lab('3s', '3p') },
        { text: 'Sodium\'s 1s, 2s and three 2p orbitals already hold 2 electrons each, so its eleventh electron goes into 3s.', about: { at: ['Na'] }, pic: refused('2p', '3s'), label: lab('2p', '3s') },
      ],
      [fixed('Two electrons in one orbital always have opposite spins, so their arrows point opposite ways.')],
      { pic, label },
    )
  },
  hund: (p) => {
    const box = (label: string, e: number[], name: string, sentence: string, el: string): Opt => ({ text: sentence, about: { at: [el] }, pic: { kind: 'boxes', el, groups: [{ label, e }] }, label: `${name}'s three ${label} boxes: ${e.filter((x) => x > 0).length} arrows up, one per box.` })
    const atomsFirst = p.inLesson && (p.lesson === 'L8' || p.lesson === 'L11' || p.lesson === 'L0')
    const p3 = [box('3p', [1, 1, 0], 'Silicon', 'Silicon\'s two 3p electrons go into two different 3p orbitals, both arrows up.', 'Si'), box('3p', [1, 1, 1], 'Phosphorus', 'Phosphorus\'s three 3p electrons go one into each 3p orbital.', 'P')]
    const p2 = [box('2p', [1, 1, 0], 'Carbon', 'Carbon\'s two 2p electrons go into two different 2p orbitals, both arrows up.', 'C'), box('2p', [1, 1, 1], 'Nitrogen', 'Nitrogen\'s three 2p electrons go one into each 2p orbital.', 'N')]
    // the draft's reason ("repel each other") is not in OS 6.4 and stays out; the review's line states what OS 6.4 does
    // ("the lowest-energy configuration ... within a set of degenerate orbitals" has the most unpaired electrons)
    return card(p, 'When orbitals have the same energy, electrons go in one per orbital with the same spin, before any orbital gets a second electron.', atomsFirst ? [...p3, ...p2] : [...p2, ...p3], [fixed('Putting one electron in each orbital first leaves the most unpaired electrons, and that is the lowest-energy way to fill orbitals at the same energy.')], { pic: p3[0]!.pic!, label: '' })
  },
  degenerate: (p) => {
    return card(
      p,
      'Orbitals at the same energy are called degenerate. On a diagram they are short lines side by side at one height. Electrons fill them one at a time before pairing.',
      [{ text: 'An atom\'s three 2p orbitals are degenerate. On a period 2 diagram the two π2p orbitals are degenerate, and so are the two π*2p orbitals.', pic: { kind: 'boxes', groups: [{ label: '2p', e: [0, 0, 0] }] }, label: 'The three empty 2p boxes side by side at one height.' }],
      [
        { text: 'The two π2p orbitals are written together in a configuration: (π2p)^4 means 4 electrons across both.', about: { from: 'L11' }, when: (x) => !g6Has(x, 4) },
        { text: 'The two π2p orbitals are written together in a configuration: (π2p)^2 means 2 electrons across both.', about: { from: 'L11' }, when: (x) => !g6Has(x, 2) },
      ],
      { pic: { kind: 'boxes', groups: [{ label: '2p', e: [0, 0, 0] }] }, label: '' },
    )
  },
  paired: (p) => {
    const ring = (key: string, d: MoOrder) => lv(d, key, { rings: true })
    const atomBoxes = (el: string, e3p: number[]): MoTermPicture => ({ kind: 'boxes', el, rings: true, groups: [{ label: '3s', e: [2] }, { label: '3p', e: e3p }] })
    const noB2 = (x: TermPlace) => !(x.lesson === 'L10' && isOpen(x, 'pred:PR-O2-LEWIS', 'item:PR-O2-LEWIS', 'G5.1', 'G5.2')) && !isOpen(x, 'pred:PR-O2-LEWIS', 'item:PR-O2-LEWIS')
    const examples: Opt[] = [
      { text: 'H2^− has 3 electrons: 2 paired in σ1s and 1 unpaired in σ*1s.', about: { sp: ['h2-m1'], un: [1], fill: ['1s'] }, pic: ring('h2-m1', '1s'), label: 'H2^−\'s 1s diagram: 2 paired electrons in σ1s and 1 unpaired electron in σ*1s, ringed.' },
      { text: 'An aluminum atom\'s 2 electrons in 3s are paired, and its 1 electron in 3p is unpaired.', about: { at: ['Al'], un: [1] }, pic: atomBoxes('Al', [1, 0, 0]), label: 'Aluminum\'s 3s box with 2 paired arrows and one 3p box with 1 unpaired arrow, ringed.' },
      { text: 'A phosphorus atom\'s 2 electrons in 3s are paired, and its 3 electrons in 3p are unpaired, one in each 3p orbital.', about: { at: ['P'], un: [3] }, pic: atomBoxes('P', [1, 1, 1]), label: 'Phosphorus\'s 3s box with 2 paired arrows and three 3p boxes with 1 unpaired arrow each, ringed.' },
      { text: 'Be2^+ has 3 valence electrons: 2 paired in σ2s and 1 unpaired in σ*2s.', about: { sp: ['be2-p1'], un: [1], fill: ['mixed'], from: 'L7' }, pic: ring('be2-p1', 'mixed'), label: 'Be2^+\'s diagram: 2 paired electrons in σ2s and 1 unpaired electron in σ*2s, ringed.' },
      { text: 'B2\'s last 2 electrons go one each into the two π2p orbitals, so B2 has 2 unpaired electrons.', about: { sp: ['b2'], un: [2], fill: ['mixed'], from: 'L9' }, when: noB2, pic: ring('b2', 'mixed'), label: 'B2\'s diagram with 1 unpaired electron in each π2p orbital, ringed.' },
    ]
    const noteOut = !upTo(p, 'L9') || isOpen(p, 'pred:PR-O2-LEWIS', 'item:PR-O2-LEWIS') || (p.lesson === 'L10' && isOpen(p, 'G5.1'))
    return card(p, 'Two electrons in one orbital, one up and one down, are paired. An electron alone in its orbital is unpaired.', examples, noteOut ? [] : [fixed('Two single electrons in two different orbitals count as 2 unpaired electrons.', { un: [2] })], { pic: ring('h2-m1', '1s'), label: '' })
  },
  'bond-order': (p) => {
    const bands = (key: string, d: MoOrder): LevelsPic => lv(d, key, { bands: true, counts: true })
    const noname = (b: number, a: number, bo: number, boText: string): Opt => ({
      text: `A molecule with ${b} bonding electrons and ${a} antibonding electrons: the ${a} antibonding electrons cancel ${a} of the bonding ones, which leaves ${b - a}, and half of ${b - a} is ${boText}. Bond order = ½ × (${b} − ${a}) = ${boText}.`,
      about: { bo: [bo] },
      noname: true,
      pic: { kind: 'counts', pairs: [[b, a]] },
      label: `Two count boxes: Bonding electrons ${b}, Antibonding electrons ${a}.`,
    })
    const examples: Opt[] = [
      { text: 'He2^+ has 2 bonding electrons in σ1s and 1 antibonding electron in σ*1s. The 1 antibonding electron cancels 1 of the bonding ones, which leaves 1, and half of 1 is ½. Bond order = ½ × (2 − 1) = ½.', about: { sp: ['he2-p1'], bo: [0.5], fill: ['1s'] }, when: (x) => !sortOpen(x), pic: bands('he2-p1', '1s'), label: 'He2^+\'s filled 1s diagram with its bonding and antibonding bands and the counts 2 and 1.' },
      { text: 'H2 has 2 bonding electrons in σ1s and no antibonding electrons. Nothing cancels, and half of 2 is 1. Bond order = ½ × (2 − 0) = 1.', about: { sp: ['h2'], bo: [1], fill: ['1s'] }, when: (x) => !sortOpen(x), pic: bands('h2', '1s'), label: 'H2\'s filled 1s diagram with its bonding and antibonding bands and the counts 2 and 0.' },
      { text: 'N2\'s diagram has 8 bonding electrons and 2 antibonding electrons. The 2 antibonding electrons cancel 2 of the bonding ones, which leaves 6, and half of 6 is 3. Bond order = ½ × (8 − 2) = 3.', about: { sp: ['n2'], bo: [3], known: 'L8', fill: ['mixed'] }, pic: bands('n2', 'mixed'), label: 'N2\'s filled diagram with its bonding and antibonding bands and the counts 8 and 2.' },
      { text: 'C2\'s diagram has 6 bonding electrons and 2 antibonding electrons. The 2 antibonding electrons cancel 2 of the bonding ones, which leaves 4, and half of 4 is 2. Bond order = ½ × (6 − 2) = 2.', about: { sp: ['c2'], bo: [2], known: 'L8', fill: ['mixed'] }, pic: bands('c2', 'mixed'), label: 'C2\'s filled diagram with its bonding and antibonding bands and the counts 6 and 2.' },
      noname(6, 2, 2, '2'),
      noname(4, 2, 1, '1'),
      // M-GUIDED for M-TERMS (lead 2026-11-28): L14's runs now hold L13's series, whose screens ask bond orders 2, 1
      // and 0 (C2's) or 3, 2 and 1 (O2's) at once, and L14's pool names every core species; two more counts-only
      // examples in the same reviewed template keep the card open on every G4.3 (lead ruling M4). Learning review.
      noname(5, 2, 1.5, '1½'),
      noname(3, 2, 0.5, '½'),
    ]
        // review replacement lines (no "like"); the 0 line stays except where the screen's bond order is 0 (lead ruling), and
    // a fraction the screen asks never shows (MT4); one fraction when a series holds the other two
    const zero = p.species.some((k) => boOf(k) === 0)
    const zeroLine = ' A bond order of 0 means the 2 atoms do not bond.'
    const fractions: [string, number[]][] = [['for example ½ or 2½', [0.5, 2.5]], ['for example ½ or 1½', [0.5, 1.5]], ['for example 1½ or 2½', [1.5, 2.5]], ['for example ½', [0.5]], ['for example 1½', [1.5]], ['for example 2½', [2.5]]]
    const note: Opt[] = isOpen(p, 'G4.4') ? [] : fractions.map(([f, bo]) => ({ text: `Bond order can be a fraction, ${f}.${zero ? '' : zeroLine}`, about: { bo } }))
    return card(p, 'Bond order is the number of bonds between the two atoms, worked out from the MO diagram. Take the bonding electrons, subtract the antibonding electrons, and halve what is left: Bond order = ½ × (bonding electrons − antibonding electrons).', examples, note, { pic: { kind: 'counts', pairs: [[6, 2]] }, label: '' })
  },
  stability: (p) => {
    const fourMember = p.species.some((k) => countOf(k) === 4) && isOpen(p, 'G4.1', 'G4.2', 'G4.3', 'G4.4', 'G7.1', 'G7.2')
    const two = (a: string, b: string, d: MoOrder): MoTermPicture => ({ kind: 'two', a: lv(d, a), b: lv(d, b) })
    return card(
      p,
      'A more stable molecule has lower energy and is harder to break apart. A higher bond order means a more stable molecule. A bond order of 0 means the 2 atoms do not bond.',
      [
        { text: 'Li2 has bond order 1, so the 2 lithium atoms bond. Be2 has bond order 0, so the 2 beryllium atoms do not bond.', about: { sp: ['li2', 'be2'], at: ['Li', 'Be'], bo: [1, 0], from: 'L7', fill: ['mixed'] }, pic: two('li2', 'be2', 'mixed'), label: 'Li2\'s and Be2\'s small filled diagrams side by side.' },
        { text: 'H2 has bond order 1, so the 2 hydrogen atoms bond. He2 has bond order 0, so the 2 helium atoms do not bond.', about: { sp: ['h2', 'he2'], at: ['H', 'He'], bo: [1, 0], fill: ['1s'] }, pic: two('h2', 'he2', '1s'), label: 'H2\'s and He2\'s small filled 1s diagrams side by side.' },
        { text: 'A molecule with 4 bonding and 2 antibonding electrons has bond order 1, so its 2 atoms bond. One with 4 bonding and 4 antibonding electrons has bond order 0, so its 2 atoms do not bond.', about: { bo: [1, 0], n: [6, 8] }, noname: true, pic: { kind: 'counts', pairs: [[4, 2], [4, 4]] }, label: 'Two pairs of count boxes: 4 and 2, and 4 and 4.' },
      ],
      fourMember
        ? []
        : [
            { text: 'The bond order depends only on the two counts. When the bonding and antibonding electrons are equal, the bond order is 0, even with empty antibonding levels left over: Be2 has π*2p and σ*2p empty and still has bond order 0.', about: { sp: ['be2'], from: 'L7', bo: [0] }, when: (x) => !sortOpen(x) },
            { text: 'When the bonding and antibonding counts are equal, the bond order is 0, even with empty antibonding levels left above them.', about: { from: 'L7', bo: [0] } },
          ],
      { pic: { kind: 'counts', pairs: [[4, 2], [4, 4]] }, label: '' },
    )
  },
  sigma: (p) =>
    card(
      p,
      'A sigma orbital lies along the line between the two nuclei. Two s orbitals make sigma orbitals, and so do two p orbitals that point at each other.',
      [
        { text: 'Two 2s orbitals make σ2s and σ*2s.', about: { pair: ['s-s'] }, pic: { kind: 'combine', pair: 's-s', sign: 'both', result: 'two' }, label: 'σ2s and σ*2s drawn as lobes along the line between the nuclei, σ*2s with its node dashed.' },
        { text: 'Two 1s orbitals make σ1s and σ*1s.', about: { pair: ['s-s'] }, pic: { kind: 'combine', pair: 's-s', sign: 'both', result: 'two' }, label: 'σ1s and σ*1s drawn as lobes along the line between the nuclei, σ*1s with its node dashed.' },
      ],
      [fixed('Each pair of atomic orbitals that point at each other, end to end, makes one σ and one σ*.')],
      { pic: { kind: 'combine', pair: 's-s', sign: 'both', result: 'two' }, label: '' },
    ),
  pi: (p) =>
    card(
      p,
      'A pi orbital is made by two p orbitals side by side. Its electron density sits above and below the line between the nuclei, with a node along that line.',
      [{ text: 'Two side-by-side 2p orbitals with same-sign lobes on the same side make a pi bonding orbital. Flip the sign of one and they make a pi antibonding orbital.', about: { pair: ['p-side'] }, pic: { kind: 'combine', pair: 'p-side', sign: 'both', result: 'two' }, label: 'Two side-by-side 2p orbitals, an arrow, and the bonding and antibonding pi orbitals they make.' }],
      [fixed('Side-by-side overlap is smaller than end-to-end overlap, so a pi bond is weaker than a sigma bond.')],
      { pic: { kind: 'names' }, label: '' },
    ),
  label: (p) =>
    card(
      p,
      'An orbital\'s name has three parts. σ or π gives its shape. A star means antibonding, and no star means bonding. 1s, 2s or 2p says which atomic orbitals made it.',
      [
        { text: 'σ*2s is said "sigma star 2s". It is an antibonding sigma orbital made from two 2s orbitals.', pic: { kind: 'names' }, label: 'The six names σ2s, σ*2s, σ2p, π2p, π*2p and σ*2p in a row.' },
        { text: 'π*2p is said "pi star 2p". It is an antibonding pi orbital made from two 2p orbitals.', pic: { kind: 'names' }, label: 'The six names σ2s, σ*2s, σ2p, π2p, π*2p and σ*2p in a row.' },
      ],
      [fixed('The course writes σ2p and π2p. Some books and the homework write σ2px and π2py, π2pz for the same orbitals.')],
      { pic: { kind: 'names' }, label: '' },
    ),
  diatomic: (p) =>
    card(
      p,
      'A diatomic molecule has two atoms. It is homonuclear when both atoms are the same element, and its ions count too.',
      [
        { text: 'F2, N2^+ and Li2 are homonuclear diatomics. HCl has two atoms of different elements, so it is diatomic but not homonuclear.', about: { sp: ['f2', 'n2-p1', 'li2'] }, pic: { kind: 'formulas', items: [{ f: 'F2', n: 'homonuclear' }, { f: 'N2^+', n: 'homonuclear' }, { f: 'Li2', n: 'homonuclear' }, { f: 'HCl', n: 'not homonuclear' }] }, label: 'F2, N2^+ and Li2 marked homonuclear, and HCl marked not homonuclear.' },
        { text: 'F2, N2^+ and O2^− are homonuclear diatomics. HCl has two atoms of different elements, so it is diatomic but not homonuclear.', about: { sp: ['f2', 'n2-p1', 'o2-m1'] }, pic: { kind: 'formulas', items: [{ f: 'F2', n: 'homonuclear' }, { f: 'N2^+', n: 'homonuclear' }, { f: 'O2^−', n: 'homonuclear' }, { f: 'HCl', n: 'not homonuclear' }] }, label: 'F2, N2^+ and O2^− marked homonuclear, and HCl marked not homonuclear.' },
      ],
      [fixed('This module draws homonuclear diatomics from period 1 and period 2, and their ions.')],
      { pic: { kind: 'formulas', items: [] }, label: '' },
    ),
  'sp-mixing': (p) => {
    const cut = p.inLesson && (p.lesson === 'L9' || isOpen(p, 'G6', 'G3', 'G3c.move', 'G3c.dir'))
    return card(
      p,
      'In Li2 through N2, the 2s and 2p orbitals mix, which pushes σ2p up above the two π2p orbitals. From O2 on they mix less, and σ2p sits below π2p.',
      [
        { text: 'B2, C2 and N2 use the order with π2p below σ2p. O2, F2 and Ne2 use the order with σ2p below π2p. Ions use their element\'s order: N2^2− uses N2\'s and O2^2+ uses O2\'s.', about: { sp: ['b2', 'c2', 'n2', 'o2', 'f2', 'ne2', 'n2-m2', 'o2-p2'], order: true, known: 'L10' }, when: () => !cut, pic: { kind: 'table', mark: null, split: true }, label: 'The period 2 row split into two groups, and the two orders with the swapped pair boxed.' },
        // names no molecule and no element, so it holds on L9 and on G3, G3c and G6 (review R2-m1's wording)
        { text: 'The two orders differ only in σ2p and π2p, which swap. σ2s, σ*2s, π*2p and σ*2p come in the same order on both.', pic: { kind: 'table', mark: null, split: true }, label: 'The period 2 row split into two groups, and the two orders with the swapped pair boxed.' },
      ],
      // its second sentence calls σ2p and π2p bonding, and its first ties the order to magnetism: out while the sort or
      // the magnetism pick is open
      sortOpen(p) || isOpen(p, 'G5.2', 'item:QT8:2') ? [] : [fixed('The order changes the MO configuration, and for some molecules it changes the magnetism. It never changes the bond order, because σ2p and π2p are both bonding.')],
      { pic: { kind: 'table', mark: null, split: true }, label: '' },
    )
  },
  'same-count': (p) =>
    card(
      p,
      'Two molecules or ions are isoelectronic when they have the same number of electrons. Isoelectronic ones on the same diagram fill the same way and have the same bond order.',
      [
        { text: 'H2^− and He2^+ have 3 electrons each. Both are (σ1s)^2(σ*1s)^1 with bond order ½.', about: { sp: ['h2-m1', 'he2-p1'], bo: [0.5], fill: ['1s'] }, pic: { kind: 'two', a: lv('1s', 'h2-m1', { bands: true }), b: lv('1s', 'he2-p1', { bands: true }) }, label: 'H2^−\'s and He2^+\'s filled 1s diagrams side by side.' },
        { text: 'C2^− and N2^+ have 9 valence electrons each. Both are (σ2s)^2(σ*2s)^2(π2p)^4(σ2p)^1 with bond order 2½.', about: { sp: ['c2-m1', 'n2-p1'], bo: [2.5], fill: ['mixed'] }, pic: { kind: 'two', a: lv('mixed', 'c2-m1', { bands: true }), b: lv('mixed', 'n2-p1', { bands: true }) }, label: 'C2^−\'s and N2^+\'s filled diagrams side by side.' },
        { text: 'B2 and C2^2+ have 6 valence electrons each. Both are (σ2s)^2(σ*2s)^2(π2p)^2 with bond order 1.', about: { sp: ['b2', 'c2-p2'], bo: [1], fill: ['mixed'] }, pic: { kind: 'two', a: lv('mixed', 'b2', { bands: true }), b: lv('mixed', 'c2-p2', { bands: true }) }, label: 'B2\'s and C2^2+\'s filled diagrams side by side.' },
      ],
      isOpen(p, 'G2')
        ? []
        : [
            // M-PRACTICE (W5): the notes name a period 2 order, so MT5 holds them while a fill or a configuration is asked on
            // a period 2 diagram (a practice sheet's fill opens with this card reachable; mo-termcards MT5)
            { text: 'Even so, an ion goes on its own element\'s diagram: N2^2− has as many electrons as O2 but uses N2\'s order.', about: { sp: ['n2-m2', 'o2', 'n2'], order: true, fill: ['mixed', 'unmixed'] } },
            { text: 'Even so, an ion goes on its own element\'s diagram: O2^2+ has as many electrons as N2 but uses O2\'s order.', about: { sp: ['o2-p2', 'n2', 'o2'], order: true, fill: ['mixed', 'unmixed'] } },
          ],
      { pic: { kind: 'formulas', items: [] }, label: '' },
    ),
  paramagnetic: (p) => paraDia(p, 'para'),
  diamagnetic: (p) => paraDia(p, 'dia'),
  // ---- M-EXTRAS: the cards of rows 41 and 42 (terms-and-nav.md §6.39 to §6.45, as drafted there; S33). The example is
  // a 1s diagram (H2) or Li2's, closed-shell as the lead kept X1's pool, so it never works a molecule of X1's pool and never has its electron count (MT1, MT2)
  homo: (p) =>
    card(
      p,
      'The HOMO is the highest-energy molecular orbital that has electrons in it.',
      [
        { text: 'In H2 the HOMO is σ1s: its 2 electrons sit there, and σ*1s above it is empty.', about: { sp: ['h2'], fill: ['1s'] }, pic: lv('1s', 'h2', { mark: { level: 'sigma1s', text: 'HOMO' } }), label: "H2's 1s diagram with its 2 electrons in σ1s, and σ1s marked HOMO." },
        { text: 'In Li2 the HOMO is σ2s: its 2 electrons sit there, and every level above it is empty.', about: { sp: ['li2'], fill: ['mixed'] }, pic: lv('mixed', 'li2', { mark: { level: 'sigma2s', text: 'HOMO' } }), label: "Li2's diagram with its 2 electrons in σ2s, and σ2s marked HOMO." },
      ],
      [fixed('In a reaction, electrons move from the occupied orbitals of one molecule into the unoccupied orbitals of another.')],
      { pic: lv('1s', null), label: '' },
    ),
  lumo: (p) =>
    card(
      p,
      'The LUMO is the lowest-energy molecular orbital with no electrons in it.',
      [{ text: 'In H2 the LUMO is σ*1s: it is empty, and σ1s below it holds both electrons.', about: { sp: ['h2'], fill: ['1s'] }, pic: lv('1s', 'h2', { mark: { level: 'sigma1s-star', text: 'LUMO' } }), label: "H2's 1s diagram with its 2 electrons in σ1s, and the empty σ*1s marked LUMO." }],
      [fixed('In a reaction, electrons move from the occupied orbitals of one molecule into the unoccupied orbitals of another.')],
      { pic: lv('1s', null), label: '' },
    ),
  // ---- end M-EXTRAS
  lewis: (p) =>
    card(
      p,
      'A Lewis structure is a drawing of a molecule or an ion that shows its valence electrons. A line between two atoms is a bond, which is 2 shared electrons. Dots beside an atom are electrons that the atom does not share.',
      [
        { text: '1 line joins the 2 fluorine atoms, and each has 6 dots around it.', about: { sp: ['f2'], at: ['F'] }, pic: { kind: 'lewis', species: 'f2' }, label: 'A Lewis structure with 1 line between the two fluorine atoms and 6 dots around each.' },
        { text: '3 lines join the 2 nitrogen atoms, and each has 2 dots around it.', about: { sp: ['n2'], at: ['N'] }, pic: { kind: 'lewis', species: 'n2' }, label: 'A Lewis structure with 3 lines between the two nitrogen atoms and 2 dots around each.' },
      ],
      [],
      { pic: { kind: 'lewis', species: 'f2' }, label: '' },
    ),
  'mo-config': (p) => {
    const lineOf = (key: string, d: MoOrder, text: string): Opt => ({ text, about: { sp: [key], fill: [d], from: 'L11', ...(key === 'o2-m1' ? { known: 'L10' } : {}) }, pic: lv(d, key), label: `${text.split(' is ')[0]}'s configuration written over its small filled diagram.` })
    return card(
      p,
      'An MO configuration lists the molecular orbitals that hold electrons, lowest energy first, each in parentheses with its electron count written up high. For period 2, only the valence orbitals are listed.',
      [
        lineOf('f2', 'unmixed', 'F2 is (σ2s)^2(σ*2s)^2(σ2p)^2(π2p)^4(π*2p)^4.'),
        lineOf('o2-m1', 'unmixed', 'O2^− is (σ2s)^2(σ*2s)^2(σ2p)^2(π2p)^4(π*2p)^3.'),
        lineOf('c2', 'mixed', 'C2 is (σ2s)^2(σ*2s)^2(π2p)^4.'),
        lineOf('li2', 'mixed', 'Li2 is (σ2s)^2.'),
      ],
      [
        { text: 'Write the orbitals in the order they fill on that diagram. The two π2p orbitals go in one pair of parentheses: (π2p)^4.', when: (x) => !g6Has(x, 4) },
        { text: 'Write the orbitals in the order they fill on that diagram. The two π2p orbitals go in one pair of parentheses: (π2p)^2.', when: (x) => !g6Has(x, 2) },
      ],
      { pic: lv('mixed', 'c2'), label: '' },
    )
  },
  'bond-length': (p) => {
    const zero = p.species.some((k) => boOf(k) === 0)
    return card(
      p,
      'Bond length is the distance between the nuclei of two bonded atoms. For the same two elements, a higher bond order means a shorter bond.',
      [
        { text: 'H2 has bond order 1 and H2^+ has bond order ½, so the bond in H2 is shorter.', about: { sp: ['h2', 'h2-p1'], bo: [1, 0.5] }, pic: { kind: 'bars', rows: [{ label: 'H2', bo: '1' }, { label: 'H2^+', bo: '½' }] }, label: 'Bars for H2 (bond order 1) and H2^+ (bond order ½), ranked by bond length.' },
        { text: 'O2^2+ has bond order 3 and O2 has bond order 2, so the bond in O2^2+ is shorter.', about: { sp: ['o2-p2', 'o2'], bo: [3, 2], known: 'L10' }, pic: { kind: 'bars', rows: [{ label: 'O2^2+', bo: '3' }, { label: 'O2', bo: '2' }] }, label: 'Bars for O2^2+ (bond order 3) and O2 (bond order 2), ranked by bond length.' },
        { text: 'Between two atoms of the same element, a bond with bond order 2 is shorter than a bond with bond order 1.', about: { bo: [2, 1] }, noname: true, pic: { kind: 'bars', rows: [{ label: 'bond order 2', bo: '2' }, { label: 'bond order 1', bo: '1' }] }, label: 'Bars labeled bond order 2 and bond order 1, ranked by bond length.' },
      ],
      // out where a member has bond order 0 (it names the S29 trap) and while G4.4 asks whether the atoms hold together
      zero || isOpen(p, 'G4.4') ? [] : [fixed('A bond order of 0 means there is no bond, so there is no bond length to compare.')],
      { pic: { kind: 'bars', rows: [] }, label: '' },
    )
  },
  'bond-energy': (p) =>
    card(
      p,
      'Bond energy is the energy it takes to break a bond. For the same two elements, a higher bond order means a stronger bond, which takes more energy to break.',
      [
        { text: 'O2^2+ has bond order 3 and O2 has bond order 2, so the bond in O2^2+ is stronger.', about: { sp: ['o2-p2', 'o2'], bo: [3, 2], known: 'L10' }, pic: { kind: 'bars', rows: [{ label: 'O2^2+', bo: '3' }, { label: 'O2', bo: '2' }], strength: true }, label: 'Strength bars for O2^2+ (bond order 3) and O2 (bond order 2).' },
        { text: 'B2 has bond order 1 and B2^+ has bond order ½, so the bond in B2 is stronger.', about: { sp: ['b2', 'b2-p1'], bo: [1, 0.5], known: 'L8' }, pic: { kind: 'bars', rows: [{ label: 'B2', bo: '1' }, { label: 'B2^+', bo: '½' }], strength: true }, label: 'Strength bars for B2 (bond order 1) and B2^+ (bond order ½).' },
        { text: 'Between two atoms of the same element, a bond with bond order 3 takes more energy to break than a bond with bond order 2.', about: { bo: [3, 2] }, noname: true, pic: { kind: 'bars', rows: [{ label: 'bond order 3', bo: '3' }, { label: 'bond order 2', bo: '2' }], strength: true }, label: 'Strength bars labeled bond order 3 and bond order 2.' },
      ],
      [fixed('For the same two elements, bond energy goes up as bond order goes up, and bond length goes down.')],
      { pic: { kind: 'bars', rows: [], strength: true }, label: '' },
    ),
}

/** Paramagnetic and diamagnetic: one of each (MT9), the paramagnetic member first on its own card. */
function paraDia(p: TermPlace, side: 'para' | 'dia'): Built | null {
  const g5mixed68 = isOpen(p, 'G5.1', 'G5.2') && p.species.some((k) => orderOfKey(k) === 'mixed' && [6, 8].includes(countOf(k)))
  const l10early = p.lesson === 'L10' && isOpen(p, 'pred:PR-O2-LEWIS', 'item:PR-O2-LEWIS', 'G5.1', 'G5.2')
  type PD = { para: string; dia: string; about: About; pic: MoTermPicture; label: string; when?: (x: TermPlace) => boolean }
  // M-SRC (review w5-msrc-code M1): no magnet beside a bond order 0 species (He2 here), as on the head (flow.ts BOND_ORDER_0_MAGNET)
  const noBond = (k: string) => { const p = parseMoKey(k); return p.ok && fill(p.s).bondOrder === 0 }
  const mol = (a: string, b: string, d: MoOrder): MoTermPicture => ({ kind: 'two', a: lv(d, a, { rings: true, magnet: 'para' }), b: lv(d, b, noBond(b) ? {} : { magnet: 'dia' }) })
  const atoms = (a: AtomBoxes, b: AtomBoxes): MoTermPicture => ({ kind: 'atoms', a, b })
  const box3 = (el: string, name: string, e3p: number[], magnetSide: 'para' | 'dia'): AtomBoxes => ({ el, name, groups: [{ label: '3s', e: [2] }, { label: '3p', e: e3p }], magnet: magnetSide })
  const pairs: PD[] = [
    { para: 'H2^− has 1 unpaired electron, in σ*1s, so H2^− is paramagnetic.', dia: 'H2 has both of its electrons paired in σ1s, so H2 is diamagnetic.', about: { sp: ['h2-m1', 'h2'], un: [1, 0], fill: ['1s'] }, pic: mol('h2-m1', 'h2', '1s'), label: 'H2^−\'s and H2\'s small 1s diagrams, H2^−\'s unpaired electron ringed and a magnet beside it.' },
    { para: 'H2^+ has 1 electron, unpaired in σ1s, so H2^+ is paramagnetic.', dia: 'He2 has all 4 of its electrons paired, so He2 is diamagnetic.', about: { sp: ['h2-p1', 'he2'], un: [1, 0], fill: ['1s'] }, pic: mol('h2-p1', 'he2', '1s'), label: 'H2^+\'s and He2\'s small 1s diagrams, H2^+\'s unpaired electron ringed and a magnet beside it.' },
    { para: 'An aluminum atom has 1 unpaired electron, in 3p, so aluminum atoms are paramagnetic.', dia: 'An argon atom has all of its electrons paired, so argon atoms are diamagnetic.', about: { at: ['Al', 'Ar'], un: [1, 0] }, pic: atoms(box3('Al', 'Aluminum', [1, 0, 0], 'para'), box3('Ar', 'Argon', [2, 2, 2], 'dia')), label: 'Aluminum\'s 3s and 3p boxes with its 1 unpaired arrow ringed and a magnet beside it, and argon\'s full 3s and 3p boxes.' },
    { para: 'A phosphorus atom has 3 unpaired electrons, one in each 3p orbital, so phosphorus atoms are paramagnetic.', dia: 'An argon atom has all of its electrons paired, so argon atoms are diamagnetic.', about: { at: ['P', 'Ar'], un: [3, 0] }, pic: atoms(box3('P', 'Phosphorus', [1, 1, 1], 'para'), box3('Ar', 'Argon', [2, 2, 2], 'dia')), label: 'Phosphorus\'s 3s and 3p boxes with its 3 unpaired arrows ringed and a magnet beside it, and argon\'s full 3s and 3p boxes.' },
    { para: 'Be2^+ has 1 unpaired electron, in σ*2s, so Be2^+ is paramagnetic.', dia: 'Li2 has both of its valence electrons paired in σ2s, so Li2 is diamagnetic.', about: { sp: ['be2-p1', 'li2'], un: [1, 0], fill: ['mixed'], from: 'L7' }, pic: mol('be2-p1', 'li2', 'mixed'), label: 'Be2^+\'s and Li2\'s small diagrams, Be2^+\'s unpaired electron ringed and a magnet beside it.' },
    { para: 'N2^+ has 1 unpaired electron, in σ2p, so N2^+ is paramagnetic.', dia: 'N2 has all 10 of its valence electrons paired, so N2 is diamagnetic.', about: { sp: ['n2-p1', 'n2'], un: [1, 0], fill: ['mixed'], known: 'L8' }, pic: mol('n2-p1', 'n2', 'mixed'), label: 'N2^+\'s and N2\'s small diagrams, N2^+\'s unpaired electron ringed and a magnet beside it.' },
    { para: 'O2^− has 1 unpaired electron, in π*2p, so O2^− is paramagnetic.', dia: 'F2 has all 14 of its valence electrons paired, so F2 is diamagnetic.', about: { sp: ['o2-m1', 'f2'], un: [1, 0], fill: ['unmixed'], known: 'L10' }, pic: mol('o2-m1', 'f2', 'unmixed'), label: 'O2^−\'s and F2\'s small diagrams, O2^−\'s unpaired electron ringed and a magnet beside it.' },
    { para: 'B2 has 2 unpaired electrons, one in each π2p orbital, so B2 is paramagnetic.', dia: 'C2 has all 8 of its valence electrons paired, so C2 is diamagnetic.', about: { sp: ['b2', 'c2'], un: [2, 0], fill: ['mixed'], from: 'L9' }, when: () => !g5mixed68 && !l10early, pic: mol('b2', 'c2', 'mixed'), label: 'B2\'s and C2\'s small diagrams, B2\'s unpaired electrons ringed and a magnet beside it.' },
    { para: 'A carbon atom has 2 unpaired electrons in 2p, so carbon atoms are paramagnetic.', dia: 'A helium atom has both of its electrons paired in 1s, so helium atoms are diamagnetic.', about: { at: ['C', 'He'], un: [2, 0], from: 'L9' }, pic: atoms({ el: 'C', name: 'Carbon', groups: [{ label: '2p', e: [1, 1, 0] }], magnet: 'para' }, { el: 'He', name: 'Helium', groups: [{ label: '1s', e: [2] }], magnet: 'dia' }), label: 'Carbon\'s 2p boxes with 2 unpaired arrows ringed and a magnet beside it, and helium\'s full 1s box.' },
  ]
  // the atom pairs are L5's (MT12 drops both 1s pairs there); outside L5 they come after the molecules
  const order = p.lesson === 'L5' ? [2, 3, 0, 1, 4, 5, 6, 7, 8] : [0, 1, 4, 5, 6, 7, 8, 2, 3]
  // the phosphorus line stands in for aluminum where the screen has 1 unpaired electron (MT4)
  const opts: Opt[] = order.map((i) => pairs[i]!).map((x) => ({ text: side === 'para' ? `${x.para} ${x.dia}` : `${x.dia} ${x.para}`, about: { ...x.about, un: x.about.un?.slice(0, 1) }, when: x.when, pic: x.pic, label: x.label }))
  const qt15 = isOpen(p, 'item:QT15')
  return card(
    p,
    side === 'para' ? 'A paramagnetic substance has at least one unpaired electron.' : 'A diamagnetic substance has all its electrons paired.',
    opts,
    side === 'para' ? (qt15 ? [] : [fixed('An odd number of electrons always leaves at least one unpaired, so a molecule or ion with an odd count is always paramagnetic.')]) : [fixed('Check every orbital, from the bottom of the diagram up. One unpaired electron anywhere makes the molecule or ion paramagnetic.')],
    { pic: opts[0]!.pic!, label: '' },
  )
}

// ---------------------------------------------------------------------------------------------
// the card on a screen

/** A picture with no bonding or antibonding marks: no bands, no counts line, count boxes without titles (R3-B1). */
function unbanded(pic: MoTermPicture): MoTermPicture {
  if (pic.kind === 'levels') return { ...pic, bands: false, counts: false }
  if (pic.kind === 'two') return { ...pic, a: { ...pic.a, bands: false, counts: false }, b: { ...pic.b, bands: false, counts: false } }
  if (pic.kind === 'counts') return { ...pic, plain: true }
  return pic
}

/** The hold table alone (§3 with B4 and B5): the cards held while a question they would answer is open. */
export function holdTable(s: State): MoTermId[] {
  return [...heldOn(placeOf(s))]
}

/** The terms held on this screen: the hold table and every card whose example pool ran dry there. */
const HELD = new WeakMap<State, MoTermId[]>()
export function heldTerms(s: State): MoTermId[] {
  const hit = HELD.get(s)
  if (hit) return hit
  const out = heldOf(s)
  HELD.set(s, out)
  return out
}
function heldOf(s: State): MoTermId[] {
  const p = placeOf(s)
  const held = heldOn(p)
  for (const id of TERM_IDS) if (!held.has(id) && !cardFor(id, s)) held.add(id)
  return [...held]
}

/** The terms left plain on this screen: held ones, a term from a later lesson (§4.5), and the L0 to L2 words from L7
 *  on in the lessons (§4.2). */
const PLAIN = new WeakMap<State, MoTermId[]>()
export function plainTerms(s: State): MoTermId[] {
  // M-MAP (lead 2026-11-28): a running probe is read outside the state, so its screens are not cached
  if (probeStatus().lessons.length) return [...new Set([...plainOf(s), ...probePlain()])]
  const hit = PLAIN.get(s)
  if (hit) return hit
  const out = plainOf(s)
  PLAIN.set(s, out)
  return out
}

// ---- M-MAP (lead 2026-11-28): while a placement probe runs, the terms of its block's unfinished lessons stay plain
// and their cards stay shut, the way a later lesson's terms do (learning review B2; map/status.ts)
function probePlain(): MoTermId[] {
  const block = probeStatus().lessons
  return block.length ? TERM_IDS.filter((id) => block.includes(MO_TERMS[id].from)) : []
}
// ---- end M-MAP
function plainOf(s: State): MoTermId[] {
  const p = placeOf(s)
  const out = new Set<MoTermId>(heldTerms(s))
  if (p.inLesson) {
    for (const id of TERM_IDS) if (L(MO_TERMS[id].from) > p.at) out.add(id)
    if (p.at >= L('L7')) for (const id of PLAIN_FROM_L7) out.add(id)
  }
  return [...out]
}

/** The card of `id` on the screen `s` is, or null when it is held there. */
export function cardFor(id: MoTermId, s: State): TermCard<MoTermId, MoTermPicture> | null {
  const p = placeOf(s)
  const held = heldOn(p)
  if (held.has(id)) return null
  // M-MAP (lead 2026-11-28): a running probe's unfinished lessons keep their cards shut
  if (probePlain().includes(id)) return null
  // a term from a later lesson stays plain in a lesson (§4.5), and its card does not open there either
  if (p.inLesson && L(MO_TERMS[id].from) > p.at) return null
  const b = BUILD[id](p)
  if (!b) return null
  const t = MO_TERMS[id]
  const related = t.related.filter((r) => !held.has(r) && !(id === 'paired' && isOpen(p, 'item:QT15:1') && (r === 'paramagnetic' || r === 'diamagnetic')) && (p.lesson ? L(MO_TERMS[r].from) <= p.at : knows(p, MO_TERMS[r].from)) && BUILD[r](p) !== null)
  // the star rule's also lines are out while the sort is open (§3 G4.1 row; review R2-B2)
  const also = b.also !== undefined ? b.also : (id === 'antibonding' || id === 'sigma' || id === 'pi') && sortOpen(p) ? null : t.also
  // on the sort no diagram draws bands or the counts line, and count boxes carry no titles (DS §3; review R3-B1)
  const picture = sortOpen(p) ? unbanded(b.picture) : b.picture
  return { id, name: t.name, also, means: b.means, example: b.example, note: b.note, picture, pictureLabel: b.pictureLabel, related: related.map((r) => ({ id: r, name: MO_TERMS[r].name })) }
}

/** The screen with nothing on it or asked (free build, nothing finished): each card's first form. */
const NOTHING: State = {
  mode: 'build', lesson: null, set: null, entry: null, species: null, member: null, screen: null, step: null, move: 0, answers: {}, draft: {}, predictions: {},
  board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 }, atom: null, history: [], masked: [], view: { highlight: null, shape: null, term: null },
  solved: LESSON_IDS.filter((x) => x.startsWith('L')), ladder: {}, queue: [], lastWrong: {}, hints: {}, refresher: { misses: {}, pending: null, again: [] }, tier: 'full',
}

/** Each term's card on a screen with nothing asked (MO6: the example is never the molecule on screen). */
export const MO_TERM_CARDS: Readonly<Record<MoTermId, TermCard<MoTermId, MoTermPicture>>> = Object.fromEntries(TERM_IDS.map((id) => [id, cardFor(id, NOTHING)!])) as Record<MoTermId, TermCard<MoTermId, MoTermPicture>>

/** One rich() per mount: a sentence as HTML with each term's first use on the screen as its button. With `state`,
 *  the screen's plain terms (holds, later lessons, §4.2) are read at each sentence, so a held word turns into a
 *  button again once its question is answered and the panel redraws. */
export function makeRich(state?: () => State | null): Rich<MoTermId> {
  if (!state) return createRich(moFinder)
  const finder: TermFinder<MoTermId> = {
    pieces: (text, plain = []): TermPiece<MoTermId>[] => {
      const s = state()
      return moFinder.pieces(text, s ? [...plain, ...plainTerms(s)] : plain)
    },
  }
  return createRich(finder)
}

/** A term's card on the screen `s` (on a screen with nothing asked when `s` is left out), or null. */
export function termCard(id: string, s?: State): TermCard<MoTermId, MoTermPicture> | null {
  if (!(id in MO_TERMS)) return null
  return s ? cardFor(id as MoTermId, s) : MO_TERM_CARDS[id as MoTermId]
}

// ---------------------------------------------------------------------------------------------
// the pictures (§7): still SVG in the board's parts at mini size, colors from the tokens on the root. Every text
// element carries its anchor, face and weight inline, so a stylesheet rule on picture text never moves it.

const r1 = (n: number) => Math.round(n * 10) / 10
const INK = 'var(--ink)'
const INK2 = 'var(--ink-2)'
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
type TextOpts = { size?: number; anchor?: 'middle' | 'start' | 'end'; fill?: string; weight?: number; face?: 'display' | 'body'; attrs?: string }
/** Text in a picture: a formula's digits as subscripts and ^ marks raised (DS §2.2), as tspans. */
function txt(t: string, x: number, y: number, o: TextOpts = {}): string {
  const size = o.size ?? 12
  const anchor = o.anchor ?? 'middle'
  const face = o.face === 'body' ? 'var(--font, inherit)' : 'var(--display)'
  const weight = o.weight ?? 600
  const parts = t.replace(/(He|Li|Be|Ne|H|B|C|N|O|F|Na|Mg|Al|Cl|Ar)(\d)/g, '$1\u0001$2\u0002').replace(/\^(\d*[+−-]|\d+)/g, '\u0003$1\u0004')
  const body = esc(parts)
    .replace(/\u0001(\d)\u0002/g, `<tspan dy="${r1(size * 0.25)}" font-size="${r1(size * 0.72)}">$1</tspan><tspan dy="${r1(-size * 0.25)}">​</tspan>`)
    .replace(/\u0003([^\u0004]*)\u0004/g, `<tspan dy="${r1(-size * 0.38)}" font-size="${r1(size * 0.72)}">$1</tspan><tspan dy="${r1(size * 0.38)}">​</tspan>`)
  return `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" fill="${o.fill ?? INK2}" style="text-anchor:${anchor};font-family:${face};font-weight:${weight}"${o.attrs ? ` ${o.attrs}` : ''}>${body}</text>`
}
/** An orbital name with the drawn σ or π (greek.ts), the star stacked over the subscript, centered on x. */
function orbName(name: string, x: number, y: number, px = 12, color = INK): string {
  const m = /^([σπ])(\*?)(.*)$/.exec(name)
  if (!m) return txt(name, x, y, { size: px, fill: color })
  const ch = m[1] as GreekChar
  const adv = greekAdvance(ch, px)
  const sub = m[3]!
  const subW = sub.length * px * 0.5
  const x0 = x - (adv + 1 + subW) / 2
  const sx = x0 + adv + 1
  const star = m[2] ? `<text x="${r1(sx)}" y="${r1(y - px * 0.42)}" font-size="${r1(px * 0.8)}" fill="${color}" style="text-anchor:start;font-family:var(--display);font-weight:600">*</text>` : ''
  return `<g color="${color}">${greekPath(ch, x0, y, px)}</g>${star}<text x="${r1(sx)}" y="${r1(y + px * 0.22)}" font-size="${r1(px * 0.8)}" fill="${color}" style="text-anchor:start;font-family:var(--display);font-weight:600">${esc(sub)}</text>`
}
/** The mini card electron (V 4.6): 11 px tall, butter with an ink outline, up or down. */
function arrow(x: number, y: number, up: boolean, ghost = false): string {
  const h = 11
  const t = up ? y - h / 2 : y + h / 2
  const b = up ? y + h / 2 : y - h / 2
  const d = up ? 1 : -1
  const fillC = ghost ? 'none' : 'var(--butter)'
  const stroke = ghost ? `${INK2}" stroke-opacity="0.75` : INK
  return `<path d="M${r1(x - 3)} ${r1(t + d * 4.5)} L${r1(x)} ${r1(t)} L${r1(x + 3)} ${r1(t + d * 4.5)} Z" fill="${fillC}" stroke="${stroke}" stroke-width="1" stroke-linejoin="round"/><path d="M${r1(x)} ${r1(b)} L${r1(x)} ${r1(t + d * 4)}" stroke="${stroke}" stroke-width="${ghost ? 1 : 2}" stroke-linecap="round"/>`
}
const pair = (x: number, y: number, n: number, ghost = false) => (n === 0 ? '' : n === 1 ? arrow(x - 3.5, y, true, ghost) : arrow(x - 3.5, y, true, ghost) + arrow(x + 3.5, y, false, ghost))
/** The board's unpaired ring at mini size (R10): 1.5 px grape with a 1 px white gap inside. */
const ring = (x: number, y: number) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="8" fill="none" stroke="var(--grape-deep)" stroke-width="1.5"/><circle cx="${r1(x)}" cy="${r1(y)}" r="6.6" fill="none" stroke="var(--paper)" stroke-width="1"/>`
/** The picture well (V §8.3, the Lewis card's): the label on the well, the SVG hidden from screen readers. */
const well = (kind: string, w: number, h: number, label: string, body: string) =>
  `<div class="mb-term-pic" data-pic="${kind}" role="img" aria-label="${esc(label)}"><svg class="mb-pic-svg mo-term-pic" viewBox="0 0 ${r1(w)} ${r1(h)}" width="${r1(w)}" height="${r1(h)}" aria-hidden="true" focusable="false">${body}</svg></div>`

/** How a picture is drawn where it opens: the tier read when the card opens (Full plays the one-shot film, Lite and
 *  Still draw its end frame; with no options, the end frame), the card's side (the film waits for its entrance), and
 *  the well's width in px (two diagrams stack under 292, §7 G-m4). */
export type PictureOpts = { tier?: 'full' | 'lite' | 'still'; side?: 'beside' | 'sheet'; width?: number }

/** Boxes as V §11 at mini size: each group a row of 26 px boxes, groups rising left to right (energy). */
function boxesPic(groups: { label: string; e: number[] }[], opts: { numbers?: boolean; rings?: boolean; config?: string }): { w: number; h: number; body: string } {
  const S = 26
  const rise = 34
  let x = 8
  const h = 30 + (groups.length - 1) * rise + S + 22 + (opts.config ? 20 : 0)
  const base = h - 22 - (opts.config ? 20 : 0)
  let body = ''
  let k = 0
  groups.forEach((g, i) => {
    const y = base - S - i * rise
    g.e.forEach((n, j) => {
      const bx = x + j * S
      body += `<rect x="${bx}" y="${y}" width="${S}" height="${S}" fill="var(--paper)" stroke="${INK}" stroke-width="1.5"/>`
      body += pair(bx + S / 2, y + S / 2, n)
      if (opts.rings && n === 1) body += ring(bx + S / 2 - 3.5, y + S / 2)
      if (opts.numbers) for (let e = 0; e < n; e++) body += txt(String(++k), bx + S / 2 + (e === 0 ? -8 : 8), y - 4, { size: 11, weight: 800, face: 'body' })
    })
    body += txt(g.label, x + (g.e.length * S) / 2, y + S + 14, { size: 12, weight: 500 })
    x += g.e.length * S + 16
  })
  if (opts.config) body += txt(opts.config, x / 2, h - 6, { size: 14, fill: INK })
  return { w: Math.max(x, 140), h, body }
}

/** The magnet (DS §3 at 24 × 26): field arcs beside the paramagnetic one; the diamagnetic one at 0.45 with none. */
function magnet(x: number, y: number, pulls: boolean): string {
  const arcs = pulls ? [6, 11, 16].map((r) => `<path d="M${x + 12} ${y + 13 - r} a${r} ${r} 0 0 1 0 ${2 * r}" fill="none" stroke="${INK2}" stroke-opacity="0.6" stroke-width="1.5" stroke-dasharray="3 3"/>`).join('') : ''
  return `<g data-magnet="${pulls ? 'para' : 'dia'}" opacity="${pulls ? 1 : 0.45}">${arcs}<path d="M${x - 9} ${y} v14 a9 9 0 0 0 18 0 v-14 h-6 v14 a3 3 0 0 1 -6 0 v-14 Z" fill="var(--grape)" stroke="var(--grape-lip)" stroke-width="1.5"/><rect x="${x - 9}" y="${y}" width="6" height="5" fill="var(--paper)" stroke="${INK}" stroke-width="1"/><rect x="${x + 3}" y="${y}" width="6" height="5" fill="var(--paper)" stroke="${INK}" stroke-width="1"/></g>`
}

/** Two atoms side by side on one baseline (paramagnetic and diamagnetic atom pairs): each name over its boxes,
 *  lone arrows ringed, the magnet beside each. */
function atomsPic(a: AtomBoxes, b: AtomBoxes): { w: number; h: number; body: string } {
  const S = 20
  let body = ''
  let x = 8
  for (const at of [a, b]) {
    const x0 = x
    for (const g of at.groups) {
      g.e.forEach((n, j) => {
        const bx = x + j * S
        body += `<rect x="${bx}" y="40" width="${S}" height="${S}" fill="var(--paper)" stroke="${INK}" stroke-width="1.5"/>${pair(bx + S / 2, 50, n)}`
        if (n === 1) body += ring(bx + S / 2 - 3.5, 50)
      })
      body += txt(g.label, x + (g.e.length * S) / 2, 76, { size: 12, weight: 500 })
      x += g.e.length * S + 6
    }
    body += txt(at.name, (x0 + x - 6) / 2, 26, { size: 14, fill: INK, attrs: `data-atom="${at.el}"` })
    // the magnet 0.9 d right of the boxes, its field arcs on its far side (clear of the boxes)
    body += magnet(x + 12, 34, at.magnet === 'para')
    x += 12 + 28 + 14
  }
  return { w: Math.min(300, Math.max(x - 14, 200)), h: 88, body }
}

/** A lobe (V §9.2): S19's teardrop, length 1.7 × width, nucleus at the narrow end, the + or − glyph inside at 11 px
 *  or more, so phase never depends on color alone (§7 Colors). */
function lobe(cx: number, cy: number, len: number, angle: number, plus: boolean): string {
  const w = len / 1.7
  const fillC = plus ? 'var(--phase-plus)' : 'var(--phase-minus)'
  const edge = plus ? 'var(--phase-plus-deep)' : 'var(--phase-minus-deep)'
  const d = `M0 0 C ${r1(len * 0.2)} ${r1(-w * 0.55)} ${r1(len)} ${r1(-w * 0.6)} ${r1(len)} 0 C ${r1(len)} ${r1(w * 0.6)} ${r1(len * 0.2)} ${r1(w * 0.55)} 0 0 Z`
  const gx = len * 0.6
  const size = Math.max(11, r1(w * 0.48))
  const rad = (angle * Math.PI) / 180
  const tx = cx + gx * Math.cos(rad)
  const ty = cy + gx * Math.sin(rad)
  // the white highlight (§7 lobes): 0.45, 35% of the lobe, toward the top left of the wide end, turning with the lobe
  const hl = `<ellipse cx="${r1(len * 0.78)}" cy="${r1(-w * 0.22)}" rx="${r1(len * 0.175)}" ry="${r1(w * 0.16)}" fill="var(--paper)" fill-opacity="0.45" data-highlight="" transform="translate(${r1(cx)} ${r1(cy)}) rotate(${angle})"/>`
  return `<g class="mo-lobe"><path d="${d}" transform="translate(${r1(cx)} ${r1(cy)}) rotate(${angle})" fill="${fillC}" fill-opacity="0.85" stroke="${edge}" stroke-width="1.5"/>${hl}${signGlyph(tx, ty, plus, size)}</g>`
}
const signGlyph = (x: number, y: number, plus: boolean, size: number) =>
  `<text x="${r1(x)}" y="${r1(y + size * 0.36)}" font-size="${size}" fill="${plus ? 'var(--phase-plus-deep)' : 'var(--phase-minus-deep)'}" data-sign="${plus ? '+' : '−'}" style="text-anchor:middle;font-family:var(--display);font-weight:600;stroke:var(--paper);stroke-width:2.5px;paint-order:stroke">${plus ? '+' : '−'}</text>`
/** An s orbital, one sign all over, with its glyph. */
const sphere = (cx: number, cy: number, r: number, plus = true) =>
  `<g class="mo-lobe"><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${plus ? 'var(--phase-plus)' : 'var(--phase-minus)'}" fill-opacity="0.85" stroke="${plus ? 'var(--phase-plus-deep)' : 'var(--phase-minus-deep)'}" stroke-width="1.5"/><ellipse cx="${r1(cx - r * 0.4)}" cy="${r1(cy - r * 0.42)}" rx="${r1(r * 0.35)}" ry="${r1(r * 0.22)}" fill="var(--paper)" fill-opacity="0.45" data-highlight=""/>${signGlyph(cx + r * 0.3, cy - r * 0.35, plus, Math.max(12, r1(r * 0.55)))}</g>`
const nucleus = (x: number, y: number) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="2.2" fill="${INK}"/>`
const nodeLine = (x1: number, y1: number, x2: number, y2: number, label = true) => `<path d="M${r1(x1)} ${r1(y1)} L${r1(x2)} ${r1(y2)}" stroke="${INK2}" stroke-width="1.5" stroke-dasharray="4 3"/>${label ? txt('node', x2 + 4, y2 + 2, { size: 11, weight: 800, face: 'body', anchor: 'start' }) : ''}`
const arrowRight = (x1: number, x2: number, y: number) => `<path d="M${x1} ${y} L${x2} ${y} M${x2 - 5} ${y - 4} L${x2} ${y} L${x2 - 5} ${y + 4}" stroke="${INK2}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`
/** Electron density between the nuclei: butterSoft to transparent (DS §2.1, butter's job). */
const density = (id: string, cx: number, cy: number, rx: number, ry: number) =>
  `<defs><radialGradient id="${id}"><stop offset="0" stop-color="var(--butter)" stop-opacity="0.9"/><stop offset="0.6" stop-color="var(--butter-soft)" stop-opacity="0.7"/><stop offset="1" stop-color="var(--butter-soft)" stop-opacity="0"/></radialGradient></defs><ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="url(#${id})"/>`

/** Two atomic orbitals, the arrow, and what they make (§7 `lobes`, 300 × 150). */
function combinePic(pr: Pair, sign: 'same' | 'opposite' | 'both', result: 'none' | 'mo' | 'two'): { w: number; h: number; body: string } {
  const pairOf = (cx: number, cy: number, same: boolean, k = 1): string => {
    if (pr === 's-s') return `${sphere(cx - 20 * k, cy, 19 * k)}${sphere(cx + 20 * k, cy, 19 * k, same)}${nucleus(cx - 20 * k, cy)}${nucleus(cx + 20 * k, cy)}`
    if (pr === 'p-side') return `${lobe(cx - 17 * k, cy, 34 * k, -90, true)}${lobe(cx - 17 * k, cy, 34 * k, 90, false)}${lobe(cx + 17 * k, cy, 34 * k, -90, same)}${lobe(cx + 17 * k, cy, 34 * k, 90, !same)}${nucleus(cx - 17 * k, cy)}${nucleus(cx + 17 * k, cy)}`
    return `${lobe(cx - 34 * k, cy, 32 * k, 180, false)}${lobe(cx - 34 * k, cy, 32 * k, 0, true)}${lobe(cx + 34 * k, cy, 32 * k, 180, same)}${lobe(cx + 34 * k, cy, 32 * k, 0, !same)}${nucleus(cx - 34 * k, cy)}${nucleus(cx + 34 * k, cy)}`
  }
  const mo = (cx: number, cy: number, bonding: boolean, k = 1, id = 'mo-tp-d'): string => {
    if (pr === 'p-side')
      return bonding
        ? `${density(id, cx, cy - 20 * k, 26 * k, 12 * k)}${lobe(cx, cy - 2, 40 * k, -90, true)}${lobe(cx, cy + 2, 40 * k, 90, false)}${nucleus(cx - 12, cy)}${nucleus(cx + 12, cy)}`
        : `${lobe(cx - 15 * k, cy, 32 * k, -90, true)}${lobe(cx - 15 * k, cy, 32 * k, 90, false)}${lobe(cx + 15 * k, cy, 32 * k, -90, false)}${lobe(cx + 15 * k, cy, 32 * k, 90, true)}${nodeLine(cx, cy - 34 * k, cx, cy + 34 * k, false)}${nucleus(cx - 15 * k, cy)}${nucleus(cx + 15 * k, cy)}`
    if (pr === 'p-end' && bonding)
      return `<g class="mo-lobe"><ellipse cx="${cx}" cy="${cy}" rx="${r1(40 * k)}" ry="${r1(20 * k)}" fill="var(--phase-plus)" fill-opacity="0.85" stroke="var(--phase-plus-deep)" stroke-width="1.5"/></g>${density(id, cx, cy, 22 * k, 12 * k)}${signGlyph(cx - 26 * k, cy - 4, true, 12)}${nucleus(cx - 16 * k, cy)}${nucleus(cx + 16 * k, cy)}`
    return bonding
      ? `<g class="mo-lobe"><ellipse cx="${cx}" cy="${cy}" rx="${r1(42 * k)}" ry="${r1(21 * k)}" fill="var(--phase-plus)" fill-opacity="0.85" stroke="var(--phase-plus-deep)" stroke-width="1.5"/></g>${density(id, cx, cy, 20 * k, 13 * k)}${signGlyph(cx, cy - 11 * k, true, 12)}${nucleus(cx - 18 * k, cy)}${nucleus(cx + 18 * k, cy)}`
      : `${sphere(cx - 26 * k, cy, 18 * k)}${sphere(cx + 26 * k, cy, 18 * k, false)}${nodeLine(cx, cy - 24 * k, cx, cy + 24 * k)}${nucleus(cx - 26 * k, cy)}${nucleus(cx + 26 * k, cy)}`
  }
  if (result === 'two')
    return {
      w: 300,
      h: 186,
      body: `${pairOf(64, 92, true, 0.95)}${arrowRight(128, 156, 92)}${txt('in phase', 230, 12, { size: 11, weight: 700, face: 'body' })}${mo(230, 54, true, 0.8, 'mo-tp-d1')}${txt('out of phase', 230, 106, { size: 11, weight: 700, face: 'body' })}${mo(230, 148, false, 0.8, 'mo-tp-d2')}`,
    }
  const same = sign !== 'opposite'
  const pe = pr === 'p-end'
  return { w: 300, h: 140, body: `${pairOf(pe ? 82 : 74, 70, same, pe ? 1.2 : 1.15)}${arrowRight(pe ? 166 : 146, pe ? 190 : 172, 70)}${result === 'mo' ? mo(pe ? 245 : 238, 70, same, pe ? 1.1 : 1.15) : ''}` }
}

/** A mini MO diagram (V §8.3 `levels`) from the engine's levels and, when filled, its reference fill. */
function levelsPic(pic: LevelsPic, w = 260, h = 200): string {
  const order: MoOrder = pic.diagram === '2s' ? 'mixed' : pic.diagram
  const all = diagram(order).levels
  const levels = pic.diagram === '2s' ? all.filter((l) => l.from === '2s') : all
  const f = pic.species && pic.filled ? fill(sp(pic.species)) : null
  // the core picture's 2s block is filled: each atom's 2s holds 2, σ2s and σ*2s hold 2 each (B2, C2 and F2 alike)
  const full2s = !!pic.core && pic.diagram === '2s'
  // two side by side (128 wide each): no atom columns or dashed lines, so the 6 heights keep an 18 px pitch (§7)
  const compact = w < 200
  const top = 22
  const bottom = h - (pic.core ? 60 : pic.counts ? 30 : 18)
  const pitch = (bottom - top) / Math.max(levels.length - 1, 1)
  const yOf = (id: LevelId) => bottom - levels.findIndex((l) => l.level === id) * pitch
  const cx = compact ? w / 2 - 16 : w / 2
  const bar = compact ? 18 : 26
  let body = ''
  if (pic.diagram === 'mixed' || pic.diagram === 'unmixed') {
    const ys = [yOf('sigma2p'), yOf('pi2p')]
    body += `<rect x="${r1(cx - 2 * bar - 8)}" y="${r1(Math.min(...ys) - 12)}" width="${r1(4 * bar + 16)}" height="${r1(Math.abs(ys[0]! - ys[1]!) + 24)}" rx="8" fill="var(--butter-soft)" fill-opacity="0.7"/>`
  }
  const ao = compact ? [] : pic.diagram === '2s' ? [{ ao: '2s' as const, orbitals: 1, between: ['sigma2s', 'sigma2s-star'] as const }] : diagram(order).atomic
  for (const a of ao) {
    const y = (yOf(a.between[0] as LevelId) + yOf(a.between[1] as LevelId)) / 2
    const n = a.orbitals
    for (const side of [-1, 1]) {
      const x0 = cx + side * (w / 2 - (n === 3 ? 34 : 22))
      for (let i = 0; i < n; i++) body += `<path d="M${r1(x0 - 6 + (i - (n - 1) / 2) * 15)} ${r1(y)} h12" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>${full2s ? pair(x0 + (i - (n - 1) / 2) * 15, y - 7, 2) : ''}`
      body += txt(a.ao, x0, y + 17, { size: 12, weight: 500 })
      for (const l of levels.filter((x) => x.from === a.ao)) body += `<path d="M${r1(x0 - side * (n === 3 ? 26 : 9))} ${r1(y)} L${r1(cx + side * (l.kind === 'pi' ? 2 * bar : bar / 2 + 2))} ${r1(yOf(l.level))}" stroke="${INK2}" stroke-opacity="0.8" stroke-width="1" stroke-dasharray="4 4"/>`
    }
  }
  if (pic.bands) body += `<defs><pattern id="mo-tp-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 V4" stroke="${INK2}" stroke-opacity="0.35" stroke-width="1"/></pattern></defs>`
  for (const l of levels) {
    const y = yOf(l.level)
    const xs = l.orbitals.length === 2 ? [cx - bar, cx + bar] : [cx]
    if (pic.bands) {
      const bw = (l.orbitals.length === 2 ? 4 * bar : 2 * bar) + 8
      body += l.bonding
        ? `<rect x="${r1(cx - bw / 2)}" y="${r1(y - 5)}" width="${r1(bw)}" height="10" rx="4" fill="var(--tint-2)" stroke="var(--grape-deep)" stroke-width="1"/>`
        : `<rect x="${r1(cx - bw / 2)}" y="${r1(y - 5)}" width="${r1(bw)}" height="10" rx="4" fill="var(--paper)" stroke="var(--grape-deep)" stroke-width="1" stroke-dasharray="3 2"/><rect x="${r1(cx - bw / 2)}" y="${r1(y - 5)}" width="${r1(bw)}" height="10" rx="4" fill="url(#mo-tp-hatch)"/>`
    }
    for (const [i, x] of xs.entries()) {
      body += `<path d="M${r1(x - bar / 2 - 2)} ${r1(y + 2)} h${bar + 4}" stroke="var(--paper-lip)" stroke-width="2.5" stroke-linecap="round"/><path d="M${r1(x - bar / 2 - 2)} ${r1(y)} h${bar + 4}" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`
      const n = full2s ? 2 : (f?.fill[l.orbitals[i]!]?.length ?? 0)
      body += pair(x, y - 7, n)
      if (pic.rings && n === 1) body += ring(x - 3.5, y - 7)
    }
    const name = `${l.kind === 'pi' ? 'π' : 'σ'}${l.bonding ? '' : '*'}${l.from}`
    const ext = l.orbitals.length === 2 ? 1.5 * bar + 4 : bar / 2 + 4
    body += orbName(name, cx + ext + (pic.bands ? 30 : 20), y + 4, 12)
  }
  if (pic.core) {
    // the greyed core pair under a dashed line, 6 px below the lowest label (V §8.3)
    // σ1s below σ*1s at two heights, both full, greyed (lower energy lower on the page)
    const yLine = bottom + 16
    body += `<path d="M${r1(cx - 70)} ${r1(yLine)} h140" stroke="var(--ink-dim)" stroke-width="1" stroke-dasharray="4 3"/>`
    for (const [y, name] of [[h - 6, 'σ1s'], [h - 30, 'σ*1s']] as const) {
      body += `<path d="M${r1(cx - 13)} ${r1(y)} h26" data-core="${y}" stroke="${INK2}" stroke-opacity="0.75" stroke-width="2"/>${pair(cx, y - 6, 2, true)}`
      body += orbName(name, cx + 40, y + 4, 12, INK2)
    }
  }
  // M-EXTRAS: one level marked (terms-and-nav.md §7 `levels`: "a 1.5 px dotted ink2 box, EXT") with its name at its left
  if (pic.mark) {
    const l = levels.find((x) => x.level === pic.mark!.level)
    if (l) {
      const y = yOf(l.level)
      const half = (l.orbitals.length === 2 ? 2 * bar : bar / 2) + 8
      body += `<rect x="${r1(cx - half)}" y="${r1(y - 18)}" width="${r1(2 * half)}" height="24" rx="6" fill="none" stroke="${INK2}" stroke-width="1.5" stroke-dasharray="1.5 3" stroke-linecap="round"/>`
      body += txt(pic.mark.text, cx - half - 24, y + 4, { size: 12, weight: 700, face: 'body' })
    }
  }
  if (pic.counts && f) body += txt(`${f.bonding} bonding, ${f.antibonding} antibonding`, w / 2, h - 6, { size: 12, weight: 700, face: 'body' })
  if (pic.magnet) body += magnet(w - 14, h / 2 - 13, pic.magnet === 'para')
  return body
}

/** Two count boxes (V 4.7 at mini size, §7 `counts`): 96 × 56 each, 12 px apart. */
function countsPic(pairs: [number, number][], plain = false): { w: number; h: number; body: string } {
  let body = `<defs><pattern id="mo-tp-hatch2" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 V4" stroke="${INK2}" stroke-opacity="0.35" stroke-width="1"/></pattern></defs>`
  if (plain) body = ''
  pairs.forEach(([b, a], i) => {
    const y = 4 + i * 70
    const bx = 34
    const ax = bx + 96 + 12
    // on the sort (plain) the two boxes carry only their counts: no titles, star or hatch (R3-B1)
    body += `<rect x="${bx}" y="${y + 3}" width="96" height="56" rx="10" fill="var(--grape-lip)"/><rect x="${bx}" y="${y}" width="96" height="56" rx="10" fill="var(--tint-2)"/>`
    body += `<rect x="${ax}" y="${y + 3}" width="96" height="56" rx="10" fill="var(--paper-lip)"/><rect x="${ax}" y="${y}" width="96" height="56" rx="10" fill="var(--paper)" stroke="${plain ? INK2 : 'none'}" stroke-width="${plain ? 1 : 0}"/>`
    if (!plain) {
      body += `<rect x="${ax}" y="${y + 30}" width="96" height="26" rx="10" fill="url(#mo-tp-hatch2)"/>`
      body += txt('Bonding', bx + 48, y + 14, { size: 11, fill: 'var(--grape-deep)', weight: 800, face: 'body' }) + txt('electrons', bx + 48, y + 26, { size: 11, fill: 'var(--grape-deep)', weight: 800, face: 'body' })
      body += txt('Antibonding', ax + 46, y + 14, { size: 11, weight: 800, face: 'body' }) + txt('electrons', ax + 46, y + 26, { size: 11, weight: 800, face: 'body' })
      body += txt('*', ax + 88, y + 14, { size: 14, fill: INK })
    }
    const base = plain ? y + 37 : y + 49
    body += txt(String(b), bx + 48, base, { size: 24, fill: INK })
    body += txt(String(a), ax + 48, base, { size: 24, fill: INK })
  })
  return { w: 280, h: 8 + pairs.length * 70, body }
}

/** V §8.1's series card parts at card size (§7 `bars`): formula, the bond order in a round tint well, the bar. */
function barsPic(rows: { label: string; bo: string }[], strength: boolean): { w: number; h: number; body: string } {
  let body = ''
  const val = (s: string) => Number(s.replace('½', '.5').replace(/^\./, '0.')) || 0
  const max = Math.max(...rows.map((r) => val(r.bo)), 1)
  rows.forEach((r, i) => {
    const y = 14 + i * 36
    body += txt(r.label, 8, y + 11, { size: r.label.length > 6 ? 12 : 17, anchor: 'start', fill: INK })
    body += `<circle cx="122" cy="${y + 6}" r="15" fill="var(--tint)"/>${txt(r.bo, 122, y + 11, { size: 15, fill: INK })}`
    // the longest bar ends 8 px inside the picture (x 146 + 126)
    const len = strength ? 30 + (96 * val(r.bo)) / max : 126 - (90 * val(r.bo)) / max
    body += `<rect x="146" y="${y + 2}" width="${r1(len)}" height="8" rx="4" fill="var(--grape)"/>`
  })
  const h = 14 + rows.length * 36 + 8
  body += txt('Not to scale', 8, h - 2, { size: 11, weight: 700, face: 'body', anchor: 'start' })
  return { w: 280, h: h + 4, body }
}

/** A formula as the card writes it: 'o2-p2' is O2^2+. */
const formulaOf = (key: string) => {
  const m = /^([a-z]+)2(?:-([pm])(\d))?$/.exec(key)
  if (!m) return key
  const el = m[1]![0]!.toUpperCase() + m[1]!.slice(1)
  return `${el}2${m[2] ? `^${m[3] === '1' ? '' : m[3]}${m[2] === 'p' ? '+' : '−'}` : ''}`
}
const ROW = ['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne']
/** The period 2 row (§7 `table`). Only the marked atom shows its valence count (review B2); the split variant puts Li
 *  to N on tint2 and O to Ne on paper with a divider, and the two orders' empty minis under it with the order box. */
function tablePic(mark: string | null, split: boolean): { w: number; h: number; body: string } {
  let body = ''
  ROW.forEach((el, i) => {
    const x = 6 + i * 33
    const fillC = split ? (i <= 4 ? 'var(--tint-2)' : 'var(--paper)') : el === mark ? 'var(--blue-soft)' : 'var(--paper)'
    body += `<rect x="${x}" y="8" width="30" height="34" rx="6" fill="${fillC}" stroke="${el === mark ? 'var(--blue-deep)' : INK2}" stroke-width="${el === mark ? 2 : 1}"/>`
    body += txt(el, x + 15, el === mark ? 24 : 30, { size: 13, fill: INK })
    if (el === mark) body += txt(String(MO_ATOMS[el as MoAtom].valence), x + 15, 38, { size: 11, weight: 800, face: 'body', attrs: `data-count="${el}"` })
  })
  if (!split) return { w: 274, h: 50, body }
  body += `<path d="M${6 + 5 * 33 - 1.5} 4 v42" stroke="var(--grape-deep)" stroke-width="2.5"/>`
  body += `<g transform="translate(0 56)">${levelsPic(lv('mixed', null), 128, 150)}</g><g transform="translate(140 56)">${levelsPic(lv('unmixed', null), 128, 150)}</g>`
  return { w: 274, h: 210, body }
}

/** The Lewis card's picture from the kit's Lewis drawing (the Lewis module's own style, §6.34). */
function lewisPic(key: 'f2' | 'n2'): string {
  const el = key === 'f2' ? 'F' : 'N'
  const lone = key === 'f2' ? 6 : 2
  const order = key === 'f2' ? 1 : 3
  const d: LewisDrawing = { center: el, centerR: 16, lone, fc: 0, outer: [{ el, r: 16, order, lone, fc: 0 }], charge: '' }
  return lewisFigure({ drawings: [d], mark: 'none', resonance: false }).replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
}

/** Two Pauli boxes (§7 `boxes` with a refused third arrow): the full box, the third arrow turned away above it with
 *  its cross beside it (not over it), and the empty box or group it goes to. In Full the arrow drops in once the card
 *  has settled and shakes (mb-no); Lite and Still draw the end frame. */
function spinPic(refused: { from: string; to: string } | undefined, o: PictureOpts): { w: number; h: number; body: string } {
  if (!refused) return { w: 160, h: 70, body: `<rect x="60" y="14" width="40" height="40" fill="var(--paper)" stroke="${INK}" stroke-width="1.5"/>${pair(80, 34, 2)}` }
  const S = 30
  let body = `<rect x="30" y="56" width="${S}" height="${S}" fill="var(--paper)" stroke="${INK}" stroke-width="1.5"/>${pair(30 + S / 2, 56 + S / 2, 2)}${txt(refused.from, 30 + S / 2, 102, { size: 12, weight: 500 })}`
  const n = refused.to.endsWith('p') ? 3 : 1
  for (let i = 0; i < n; i++) body += `<rect x="${100 + i * S}" y="26" width="${S}" height="${S}" fill="var(--paper)" stroke="${INK}" stroke-width="1.5"/>`
  body += txt(refused.to, 100 + (n * S) / 2, 72, { size: 12, weight: 500 })
  const cross = `<path d="M${30 + S + 4} 34 l10 10 M${30 + S + 14} 34 l-10 10" stroke="var(--straw-deep)" stroke-width="1.5" stroke-linecap="round"/>`
  const third = arrow(30 + S / 2, 42, true)
  if (o.tier !== 'full') return { w: 220, h: 110, body: body + third + cross }
  // the drop on ease from px.hop above, then the kit's mb-no (px.shake on ease over t.enter), then the cross fades in;
  // the delays are the root's timing variables, the side's settle first (DS §4.4, §7 G-m7)
  const settle = `var(--mo-term-settle-${o.side === 'sheet' ? 'sheet' : 'beside'})`
  const lift = 'var(--mo-refuse-lift)'
  // the keyframes mo-term-drop and mo-term-show sit in mo.css (W6-L28), not in a <style> in every picture
  body += `<g style="animation: mo-term-drop ${lift} var(--ease) ${settle} both"><g style="animation: mb-no var(--t-enter) var(--ease) calc(${settle} + ${lift}) both">${third}</g></g>`
  body += `<g style="animation: mo-term-show var(--t-quick) var(--ease) calc(${settle} + ${lift} + var(--t-enter)) both">${cross}</g>`
  return { w: 220, h: 110, body }
}

/** A card's picture as HTML: the picture well with the label for a screen reader, the SVG inside it (§7). */
export function termPicture(picture: MoTermPicture | unknown, label: string, opts: PictureOpts = {}): string {
  const pic = picture as MoTermPicture
  switch (pic.kind) {
    case 'sphere':
      return well('sphere', 220, 120, label, `${density('mo-tp-s', 110, 60, 52, 52)}<circle cx="110" cy="60" r="48" fill="none" stroke="${INK2}" stroke-width="1.5"/>${nucleus(110, 60)}${Array.from({ length: pic.dots }, (_, i) => `<circle cx="${i === 0 ? 86 : 134}" cy="${i === 0 ? 42 : 76}" r="4.5" fill="var(--butter)" stroke="${INK}" stroke-width="1"/>`).join('')}${txt(pic.label, 176, 112, { size: 12, weight: 500, anchor: 'start' })}`)
    case 'sp':
      return well('sp', 300, 150, label, `${sphere(48, 70, 28)}${nucleus(48, 70)}${txt('s', 48, 140, { size: 12, weight: 500 })}${([['px', 0, 128], ['py', -90, 200], ['pz', -45, 262]] as const).map(([n, a, x]) => `${lobe(x, 70, 34, a, true)}${lobe(x, 70, 34, a + 180, false)}${nucleus(x, 70)}${txt(n, x, 140, { size: 12, weight: 500 })}`).join('')}`)
    case 'boxes': {
      const b = boxesPic(pic.groups, pic)
      return well('boxes', b.w, b.h, label, b.body)
    }
    case 'atoms': {
      const a = atomsPic(pic.a, pic.b)
      return well('atoms', a.w, a.h, label, a.body)
    }
    case 'phase':
      return well('phase', 280, 130, label, `${lobe(100, 60, 50, 180, true)}${lobe(100, 60, 50, 0, false)}${nucleus(100, 60)}${txt('2p', 100, 124, { size: 12, weight: 500 })}${sphere(222, 60, 30)}${nucleus(222, 60)}${txt('1s', 222, 124, { size: 12, weight: 500 })}`)
    case 'waves': {
      // §7 `waves`: each row on a 1 px ink2 center line at 0.5, above the line phasePlusSoft and below phaseMinusSoft,
      // the stroke phasePlusDeep above and phaseMinusDeep below; wave A + wave B = the sum
      const pts = (x0: number, wd: number, y: number, amp: number, flip: boolean) => Array.from({ length: 25 }, (_, i) => [x0 + (i * wd) / 24, y - (flip ? -1 : 1) * amp * Math.sin((i / 24) * Math.PI * 2)] as const)
      const wave = (x0: number, wd: number, y: number, amp: number, flip: boolean, id: string) => {
        const p = pts(x0, wd, y, amp, flip)
        const d = p.map(([x, yy], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(yy)}`).join(' ')
        const area = `${d} L${r1(x0 + wd)} ${y} L${x0} ${y} Z`
        const clip = (above: boolean) => `<clipPath id="${id}-${above ? 'a' : 'b'}"><rect x="${x0 - 2}" y="${above ? y - amp - 4 : y}" width="${wd + 4}" height="${amp + 4}"/></clipPath>`
        return `<defs>${clip(true)}${clip(false)}</defs><g class="mo-wave"><path d="M${x0 - 2} ${y} h${wd + 4}" stroke="${INK2}" stroke-opacity="0.5" stroke-width="1"/><path d="${area}" fill="var(--phase-plus-soft)" clip-path="url(#${id}-a)"/><path d="${area}" fill="var(--phase-minus-soft)" clip-path="url(#${id}-b)"/><path d="${d}" fill="none" stroke="var(--phase-plus-deep)" stroke-width="2" clip-path="url(#${id}-a)"/><path d="${d}" fill="none" stroke="var(--phase-minus-deep)" stroke-width="2" clip-path="url(#${id}-b)"/>${marks(x0, wd, y, amp, flip)}</g>`
      }
      // COLORS (D-0048 rule 2): a + on the crest and a − in the trough, in the deep colors, because the + soft fill
      // looks like the key-term highlight under deuteranopia; 11 px, half the wave's height from the line
      const marks = (x0: number, wd: number, y: number, amp: number, flip: boolean) =>
        signGlyph(x0 + wd * (flip ? 0.75 : 0.25), y - amp * 0.5, true, 11) + signGlyph(x0 + wd * (flip ? 0.25 : 0.75), y + amp * 0.5, false, 11)
      // the cancelled sum has no sign, so no phase color: the ink2 line alone (§7 Colors)
      const flat = (x0: number, wd: number, y: number) => `<g class="mo-wave"><path d="M${x0} ${y} h${wd}" data-sum="zero" stroke="${INK2}" stroke-width="2"/></g>`
      const row = (y: number, same: boolean, title: string, n: string) =>
        `${txt(title, 8, y - 20, { size: 11, weight: 700, face: 'body', anchor: 'start' })}${wave(8, 64, y, 10, false, `mo-tp-w${n}a`)}${txt('+', 86, y + 5, { size: 14, fill: INK })}${wave(98, 64, y, 10, !same, `mo-tp-w${n}b`)}${txt('=', 176, y + 5, { size: 14, fill: INK })}${same ? wave(190, 82, y, 19, false, `mo-tp-w${n}s`) : flat(190, 82, y)}`
      return well('waves', 280, 150, label, row(44, true, 'In phase', '1') + row(116, false, 'Out of phase', '2'))
    }
    case 'overlap':
      return well('overlap', 300, 140, label, `${lobe(36, 60, 34, 0, true)}${lobe(100, 60, 34, 180, true)}${density('mo-tp-o1', 68, 60, 12, 10)}${nucleus(36, 60)}${nucleus(100, 60)}${txt('end to end', 68, 128, { size: 11, weight: 700, face: 'body' })}${lobe(196, 60, 34, -90, true)}${lobe(196, 60, 34, 90, false)}${lobe(240, 60, 34, -90, true)}${lobe(240, 60, 34, 90, false)}${density('mo-tp-o2', 218, 36, 9, 12)}${density('mo-tp-o3', 218, 84, 9, 12)}${nucleus(196, 60)}${nucleus(240, 60)}${txt('side by side', 218, 128, { size: 11, weight: 700, face: 'body' })}`)
    case 'shade':
      return well('shade', 220, 130, label, `${density('mo-tp-sh', 110, 65, 60, 60)}${nucleus(110, 65)}`)
    case 'combine': {
      const c = combinePic(pic.pair, pic.sign, pic.result)
      return well('combine', c.w, c.h, label, c.body)
    }
    case 'node':
      return well('node', 240, 130, label, `${lobe(110, 65, 52, 180, true)}${lobe(110, 65, 52, 0, false)}${nucleus(110, 65)}${nodeLine(110, 14, 110, 116)}`)
    case 'levels':
      return well('levels', 260, 200, label, levelsPic(pic))
    case 'two': {
      // each molecule's name over its diagram, rings on, bands as the card sets them (none on the sort, R3-B1); a 1s
      // pair is shorter; stacked only when the well is narrower than the 268 px drawn side by side (§7 G-m4 as built),
      // with a gap and a rule between the two so they never read as one ladder
      const h = pic.a.diagram === '1s' ? 120 : 170
      const one = (d: LevelsPic) => `${d.species ? txt(formulaOf(d.species), 64, 14, { size: 15, fill: INK, attrs: `data-name="${d.species}"` }) : ''}<g transform="translate(0 16)">${levelsPic({ ...d, rings: true }, 128, h)}</g>`
      const stack = opts.width !== undefined && opts.width < 268
      return stack
        ? well('two', 150, 2 * (h + 16) + 25, label, `<g>${one(pic.a)}</g><path d="M8 ${h + 28} h134" data-rule="between" stroke="var(--tint-2)" stroke-width="1"/><g transform="translate(0 ${h + 41})">${one(pic.b)}</g>`)
        : well('two', 268, h + 16, label, `<g>${one(pic.a)}</g><g transform="translate(140 0)">${one(pic.b)}</g>`)
    }
    case 'names':
      return well('names', 290, 44, label, ['σ2s', 'σ*2s', 'σ2p', 'π2p', 'π*2p', 'σ*2p'].map((n, i) => orbName(n, 25 + i * 48, 28, 15)).join(''))
    case 'bars': {
      const b = barsPic(pic.rows, !!pic.strength)
      return well('bars', b.w, b.h, label, b.body)
    }
    case 'counts': {
      const c = countsPic(pic.pairs, pic.plain)
      return well('counts', c.w, c.h, label, c.body)
    }
    case 'table': {
      const t = tablePic(pic.mark, pic.split)
      return well('table', t.w, t.h, label, t.body)
    }
    case 'formulas': {
      // one caption under each run of items that share it ("homonuclear" once under F2, N2^+ and Li2)
      const step = 260 / Math.max(pic.items.length, 1)
      let body = pic.items.map((it, i) => txt(it.f, 20 + step * (i + 0.5), 26, { size: 17, fill: INK })).join('')
      for (let i = 0; i < pic.items.length; ) {
        let j = i
        while (j + 1 < pic.items.length && pic.items[j + 1]!.n === pic.items[i]!.n) j++
        const x0 = 20 + step * i + 6
        const x1 = 20 + step * (j + 1) - 6
        if (j > i) body += `<path d="M${r1(x0)} 34 h${r1(x1 - x0)}" stroke="${INK2}" stroke-opacity="0.5" stroke-width="1"/>`
        body += txt(pic.items[i]!.n, (x0 + x1) / 2, 50, { size: 11, weight: 700, face: 'body' })
        i = j + 1
      }
      return well('formulas', 300, 58, label, body)
    }
    case 'spin': {
      const b = spinPic(pic.refused, opts)
      return well('spin', b.w, b.h, label, b.body)
    }
    case 'lewis':
      return `<div class="mb-term-pic" data-pic="lewis" role="img" aria-label="${esc(label)}">${lewisPic(pic.species)}</div>`
  }
  return ''
}

// ---------------------------------------------------------------------------------------------
// the terms part

/** Card text as the panel writes it: indices and charges as sub and sup (DS §2.2), orbital names with the drawn σ
 *  and π (greek.ts `orbHtml`), applied to the card's HTML as a string before it reaches the page, so the card is
 *  written once (design r1: no second pass over the live card mid-entrance). `markup` is words.ts's, from the
 *  part's context. Text inside tags and inside the picture's SVG is left alone. */
export function decorateHtml(html: string, markup: (plain: string) => string): string {
  const unesc = (t: string) => t.replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&')
  let depth = 0
  return html
    .split(/(<[^>]*>)/)
    .map((part) => {
      if (part.startsWith('<')) {
        if (/^<svg\b/.test(part)) depth++
        else if (/^<\/svg>/.test(part)) depth--
        return part
      }
      if (depth > 0 || !/\^|[σπ]|(?:He|Li|Be|Ne|H|B|C|N|O|F)\d/.test(part)) return part
      const deco = (t: string) => markup(t).replace(/[σπ]\*?[12][sp](?:x|y|z)?/g, (name) => orbHtml(name))
      // a written configuration stays on one line, parens included (design r2)
      return unesc(part)
        .split(/((?:\([σπ]\*?[12][sp]\)\^\d+)+)/)
        .map((seg, i) => (i % 2 ? `<span style="white-space:nowrap">${deco(seg)}</span>` : deco(seg)))
        .join('')
    })
    .join('')
}

let ctx: PartCtx | null = null

/** Opens `id`'s card for the screen the store is on, from the word `from`. False when the card is held there. */
function open(c: PartCtx, id: string, from: HTMLElement | null): boolean {
  const s = c.store.getState()
  const card = termCard(id, s)
  if (!card) return false
  c.terms.show(id, card, from)
  const el = c.root.querySelector<HTMLElement>('.mb-termcard')
  if (el) {
    // the picture is drawn for where it opens: the tier now, the card's side, the example well's inner width
    // the well's inner width from the side, not from the card's layout: beside, the 356 px card's well is 278; on the
    // sheet, the root's width less the card, example and well paddings (78)
    const side = el.dataset.side === 'sheet' ? 'sheet' : 'beside'
    const width = side === 'beside' ? 278 : c.root.clientWidth - 78
    el.innerHTML = decorateHtml(termCardHtml(card, (pic, label) => termPicture(pic, label, { tier: c.motion.fx().tier, side, width })), c.words.markup)
    // what the picture was drawn for, so a resize can tell when it has to be drawn again (W6-L29)
    el.dataset.picFor = `${side} ${width}`
    el.setAttribute('aria-labelledby', 'mb-term-name')
    el.setAttribute('aria-modal', String(el.dataset.side === 'sheet'))
    c.terms.place()
  }
  // the store write waits a frame, so whatever redraws on it never lands in the card's first frame (design r1).
  // M-3D-R (PM-2026-12-07-m3dr C1): a timer of TERM_WRITE_FALLBACK ms backs the frame up; whichever fires first writes
  // and clears the other. A browser drawing frames gives one in 16 to 33 ms, so the timer wins only where none is drawn
  // (a page the browser does not draw); it is never the press's own task
  if (s.view.term !== id)
    afterFrame(c.signal, () => {
      if (c.terms.open()?.id === id && c.store.getState().view.term !== id) c.store.update((x) => c.actions.setView(x, { term: id }))
    })
  return true
}

/** Whether a store change closes the open card `id`: view.term cleared (M-0017), or the card held on the new screen.
 *  W6-L29: before open()'s deferred view.term write lands, view.term is null on both sides, so a change of mode, lesson,
 *  molecule, screen or step closes it too. */
export function termCloses(s: State, before: State, id: string): boolean {
  if (before.view.term !== null && s.view.term === null) return true
  if (!termCard(id, s)) return true
  const pending = before.view.term === null && s.view.term === null
  return pending && (s.mode !== before.mode || s.lesson !== before.lesson || s.entry !== before.entry || s.species !== before.species || s.screen !== before.screen || s.step !== before.step)
}

/** Runs `write` once, on the next frame or after `fallback` ms, whichever comes first. The part's unmount (`signal`)
 *  cancels both, so a write never lands on a dead store (W6 3R10). */
export function afterFrame(signal: AbortSignal, write: () => void, fallback = TERM_WRITE_FALLBACK): void {
  if (signal.aborted) return
  const cancel = () => {
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    signal.removeEventListener('abort', cancel)
  }
  const go = () => {
    cancel()
    write()
  }
  const frame = requestAnimationFrame(go)
  const timer = setTimeout(go, fallback)
  signal.addEventListener('abort', cancel)
}
/** M-3D-R: the most the view.term write waits for a frame before a timer does it (open's write, above). */
const TERM_WRITE_FALLBACK = 100

/** The terms part: a press on a highlighted word opens its card (the kit term card places it); a second press on the
 *  same word, the close button, Escape, the dimmed screen or a press anywhere outside the card closes it (Lewis's
 *  capture-phase rule, terms-and-nav.md §1); a related term opens its own card; a step, molecule or mode change
 *  (which clears `view.term`, M-0017) closes it. A held word never opens a card. */
export const termsPart = definePart({
  id: 'terms',
  host: null,
  mount(c) {
    ctx = c
    const close = (refocus: boolean) => {
      if (!c.terms.open()) return
      c.terms.hide(refocus)
      if (c.store.getState().view.term !== null) c.store.update((x) => c.actions.setView(x, { term: null }))
    }
    // a press anywhere outside the open card closes it, and the press still acts (Lewis ui.ts, capture phase)
    c.root.addEventListener(
      'pointerdown',
      (e) => {
        const o = c.terms.open()
        const t = e.target as HTMLElement | null
        if (!o || !t || t.closest('.mb-termcard, .mb-term, .mb-termscrim')) return
        const inside = !!document.activeElement?.closest('.mb-termcard')
        close(false)
        if (inside) (o.from && c.root.contains(o.from) ? o.from : null)?.focus({ preventScroll: true })
      },
      { capture: true, signal: c.signal },
    )
    c.root.addEventListener(
      'click',
      (e) => {
        const t = e.target as HTMLElement | null
        if (!t) return
        if (t.closest('[data-term-close]') || t.closest('.mb-termscrim')) return close(true)
        const go = t.closest<HTMLElement>('[data-term-go]')
        if (go?.dataset.termGo) {
          open(c, go.dataset.termGo, c.terms.open()?.from ?? null)
          return
        }
        const word = t.closest<HTMLElement>('[data-term]')
        const id = word?.dataset.term
        if (!word || !id || word.closest('.mb-termcard')) return
        if (c.terms.open()?.id === id && c.terms.anchor() === word) return close(true)
        open(c, id, word)
      },
      { signal: c.signal },
    )
    c.root.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && c.terms.open()) {
          e.preventDefault()
          close(true)
        }
      },
      { signal: c.signal },
    )
    window.addEventListener(
      'resize',
      () => {
        c.terms.place()
        const el = c.root.querySelector<HTMLElement>('.mb-termcard')
        const o = c.terms.open()
        if (!el || !o) return
        el.setAttribute('aria-modal', String(el.dataset.side === 'sheet'))
        // W6-L29: the picture is laid out for its side and its well's width (two diagrams stack under 292 px, G-m4); when
        // either changes, only the picture is drawn again, as its end frame, so no film replays and focus stays put
        const side = el.dataset.side === 'sheet' ? 'sheet' : 'beside'
        const width = side === 'beside' ? 278 : c.root.clientWidth - 78
        if (el.dataset.picFor === `${side} ${width}`) return
        const card = termCard(o.id, c.store.getState())
        const old = el.querySelector('.mb-term-ex .mb-term-pic')
        if (!card || !old) return
        const box = document.createElement('div')
        box.innerHTML = decorateHtml(termPicture(card.picture, card.pictureLabel, { tier: 'still', side, width }), c.words.markup)
        const pic = box.firstElementChild
        if (!pic) return
        old.replaceWith(pic)
        el.dataset.picFor = `${side} ${width}`
        c.terms.place()
      },
      { signal: c.signal },
    )
    // a step, molecule or mode change clears view.term (M-0017) and closes the card; only that change closes it, so a
    // store write before open()'s deferred view.term lands never takes the card away (design r2)
    const stop = c.store.subscribe((s, before) => {
      const o = c.terms.open()
      if (!o) return
      if (termCloses(s, before, o.id)) c.terms.hide(false)
    })
    return () => {
      stop()
      ctx = null
    }
  },
  showTerm(id) {
    return !!ctx && open(ctx, id, null)
  },
  termPicture: (pic, label) => termPicture(pic, label),
})
