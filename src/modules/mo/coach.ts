// The MO coach cards (W4b, M-GUIDED): the reviewed card text of plan/words/coach-draft.md, one function per card
// face, and the pick rule of plan/A-ladder/wrong-ideas.md §1.3 (detection order) and §1.4 (the try on which the
// answer is given). The engine (src/chem/mo-assess.ts) names the idea; this file only maps ids to words and
// detects nothing itself (MO2). The panel runs the text through words.markup().
// Tables: coach-k0k3.ts (G1 and G3), coach-k4k7.ts (G4 and G5), coach-k6k10.ts (G2, G3c, G6, G7); shapes and
// slots in coach-slots.ts. tests/mo-words.test.ts sweeps every card against every part still open on its screen.
// One file, because the module's import rule lets coach.ts import only the engine, flow and plug (tests/mo-imports):
// the slots, then the three card tables (each in its own scope, as each was written), then the pick.
import { atomUnpaired, boText, electronChange, fill, rank, isoelectronicNeutral, levelOfOrbital, levelsOf, levelText, MO_ATOMS, moKey, orderFor, type Fill, type LevelId, type MoAtom, type MoOrder, type MoSpecies, type OrbitalKey, type UnpairedMark } from '../../chem/mo'
import type { FactValue, MoIdea } from '../../chem/mo-assess'

// =============================================================================================
// the shapes and slot values
// (coach-k0k3.ts, coach-k4k7.ts, coach-k6k10.ts). Pure; imports only the engine. Text keeps the draft's notation
// (a digit after an element symbol is a subscript, ^ before a charge or a configuration count).
/** The screen a card shows on (a sub-step, or a phase form of one). */
export type Face =
  | 'G1a'
  | 'G1b'
  | 'G2'
  /** G2's two-way form on a period 2 species with 4 or fewer valence electrons (first pick final). */
  | 'G2.two'
  | 'G3'
  | 'G3c.move'
  | 'G3c.dir'
  | 'G4.1'
  | 'G4.2'
  | 'G4.3'
  | 'G4.4'
  | 'G5.1'
  /** G5's faded form: the unpaired count as a number (the per-level steppers use the same face). */
  | 'G5.1.count'
  | 'G5.2'
  | 'G6'
  | 'G7.1'
  | 'G7.2'

/** One wrong answer on one screen, with what a card's slots need. */
export type CoachCase = {
  face: Face
  /** The species on screen. */
  s: MoSpecies
  /** The engine's ideas for this answer (Check.ideas), first the one the catalog predicts. */
  ideas: readonly MoIdea[]
  facts?: Readonly<Record<string, FactValue>>
  /** The student's own answer, as the slot {a}, {c}, {b}, {u}, {pick} shows it. */
  given?: number | string
  /** G1a: the atom asked about. */
  atom?: MoAtom
  /** G3, G5.1: the student's board. G3c: the board after the student's move. */
  board?: Fill
  /** G5.1: the student's marks. */
  marks?: readonly UnpairedMark[]
  /** G4.1: the level dropped; G5 faded: the level asked; G3c: the level the student moved. */
  level?: LevelId
  /** G4.2: the student's two counts. */
  nb?: number
  na?: number
  /** G3c: the parent and the change (+1 added, −1 taken away; 2 for the two-electron ions). */
  parent?: MoSpecies
  delta?: number
  /** G6: the student's terms in order. */
  terms?: readonly { level: string; count: number | null }[]
  /** G7: the series on screen (moKeys resolve to these), and G7.2's part ('a' shortest, 'b' strongest, 'c' most
   *  stable, 'd' longest, 'd0' longest of the ones that bond). */
  list?: readonly MoSpecies[]
  part?: 'a' | 'b' | 'c' | 'd' | 'd0'
  /** G7.1: the student's ranking, best first, ties grouped. */
  ranking?: readonly (readonly string[])[]
  /** MO-L10: the student predicted "every electron paired" before G5 (W-MO-37). */
  predictedPaired?: boolean
}

/** What it is / why it does not fit / the question handed back smaller (D-0017). */
export type Lines = { what: string; why: string; ask: string }

/** A picture the board draws behind the card (wrong-ideas.md §1.4a). `answerOnly` parts draw with the answer try. */
export type Picture = { kind: string; levels?: readonly LevelId[]; answerOnly?: readonly LevelId[] }

/** One card face. Text in the draft's notation. */
export type Card = {
  /** The catalog id: 'W-MO-34', or 'W-MO-91' for a fallback, or 'G6-collision'. */
  id: string
  try1: Lines
  /** Try 2: the rule, or what is on the board, and the smaller question. Ignored on a first-pick-final face. */
  try2: string
  /** The answer try: the reason, then the answer. */
  answer: string
  /** An extra line under the answer (G2's s-p mixing line). */
  answerExtra?: string
  picture?: Picture
}

export type CardFn = (c: CoachCase) => Card | null

/** The faces where the first wrong pick is final (wrong-ideas.md §1.4: a two-way pick). */
export const FIRST_PICK_FINAL: readonly Face[] = ['G2.two', 'G4.4', 'G5.2']
/** The try that gives the answer on each face (wrong-ideas.md §1.4): a three-way pick on try 2, a two-way pick on
 *  try 1, everything else on try 3. G7.2 is a pick from the series' cards: min(3, k − 1). */
export function answerTry(face: Face, choices = 3): 1 | 2 | 3 {
  if (FIRST_PICK_FINAL.includes(face)) return 1
  if (face === 'G2' || face === 'G3c.dir') return 2
  if (face === 'G7.2') return Math.max(1, Math.min(3, choices - 1)) as 1 | 2 | 3
  return 3
}

// ---------------------------------------------------------------------------------------------
// slot values (coach-draft.md "Slots", both parts)

export const ELEMENT: Readonly<Record<MoAtom, string>> = {
  H: 'hydrogen', He: 'helium', Li: 'lithium', Be: 'beryllium', B: 'boron', C: 'carbon', N: 'nitrogen', O: 'oxygen', F: 'fluorine', Ne: 'neon',
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const MINUS = '−'

/** A formula in the draft's notation: 'O2', 'O2^+', 'N2^2−'. */
export function formula(s: MoSpecies): string {
  const q = s.charge
  if (q === 0) return `${s.atoms[0]}2`
  const k = Math.abs(q)
  return `${s.atoms[0]}2^${k === 1 ? '' : k}${q > 0 ? '+' : MINUS}`
}
/** A charge as text: '2+', '1−'. */
export const chargeText = (q: number): string => `${Math.abs(q)}${q > 0 ? '+' : MINUS}`
/** A bond order as the cards write it: '½', '1½', '2'. */
export const bo = (x: number): string => boText(x)
/** A level's name: 'σ*2p'. */
export const orb = (l: LevelId): string => levelText(l)
/** A list in prose: 'a', 'a and b', 'a, b and c'. */
export function list(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export const count = plural

/** Every slot a card can need for one species, computed from the engine (never typed per species). */
export type Slots = {
  S: string
  /** The neutral species of the same element ('O2'), the {X2} and {P} of most cards. */
  X2: string
  X: string
  Xc: string
  element: string
  Element: string
  Z: number
  v: number
  n: number
  q: string
  k: number
  /** 'adds' or 'takes away' (the charge), '' on a neutral species. */
  addsTakes: string
  ion: boolean
  anion: boolean
  cation: boolean
  period: 1 | 2
  B: number
  A: number
  BO: string
  bondOrder: number
  U: number
  /** {order}: 'π2p below σ2p' or 'σ2p below π2p'; '1s diagram' on period 1. */
  order: string
  /** Filled levels bottom up, with their electrons. */
  tally: readonly { level: LevelId; n: number; bonding: boolean }[]
  /** {top}: the highest level holding electrons, and {t} its electrons. */
  top: LevelId | null
  t: number
  /** {pair}: the half-filled π level, or null. */
  pair: LevelId | null
  /** {s*}: electrons in σ*2s, or σ*1s on a 1s diagram. */
  sStar: number
  bondList: string
  antiList: string
}

export function slots(s: MoSpecies): Slots {
  const el = s.atoms[0]
  const f = fill(s)
  const info = MO_ATOMS[el]
  const q = s.charge
  const tally = f.tally.filter((t) => t.n > 0)
  const top = tally[tally.length - 1] ?? null
  const pi = (['pi2p', 'pi2p-star'] as const).find((l) => f.tally.some((t) => t.level === l && t.n > 0 && t.n < 4) && unpairedIn(f.fill, l) > 0) ?? null
  const at = (l: LevelId) => f.tally.find((t) => t.level === l)?.n ?? 0
  return {
    S: formula(s),
    X2: `${el}2`,
    X: ELEMENT[el],
    Xc: cap(ELEMENT[el]),
    element: ELEMENT[el],
    Element: cap(ELEMENT[el]),
    Z: info.z,
    v: info.valence,
    n: f.electrons,
    q: q === 0 ? '' : chargeText(q),
    k: Math.abs(q),
    addsTakes: q < 0 ? 'adds' : q > 0 ? 'takes away' : '',
    ion: q !== 0,
    anion: q < 0,
    cation: q > 0,
    period: info.period,
    B: f.bonding,
    A: f.antibonding,
    BO: bo(f.bondOrder),
    bondOrder: f.bondOrder,
    U: f.unpaired,
    order: f.order === 'mixed' ? 'π2p below σ2p' : f.order === 'unmixed' ? 'σ2p below π2p' : '1s diagram',
    tally,
    top: top?.level ?? null,
    t: top?.n ?? 0,
    pair: pi,
    sStar: f.order === '1s' ? at('sigma1s-star') : at('sigma2s-star'),
    bondList: list(tally.filter((t) => t.bonding).map((t) => orb(t.level))),
    antiList: list(tally.filter((t) => !t.bonding).map((t) => orb(t.level))),
  }
}
function unpairedIn(f: Fill, l: LevelId): number {
  return (Object.keys(f) as OrbitalKey[]).filter((k) => levelOfOrbital(k) === l && f[k]?.length === 1).length
}
/** The electrons on each filled level of a board, bottom up in the diagram's order: 'σ2s 2, σ*2s 2 and π2p 3'. */
export function boardList(board: Fill, order: MoOrder = 'unmixed'): string {
  const per = new Map<LevelId, number>()
  for (const [k, spins] of Object.entries(board)) {
    if (!spins || spins.length === 0) continue
    const level = levelOfOrbital(k as OrbitalKey)
    per.set(level, (per.get(level) ?? 0) + spins.length)
  }
  return list(levelsOf(order).map((l) => l.level).filter((l) => per.has(l)).map((l) => `${orb(l)} ${per.get(l)}`))
}
export { orderFor }

/** A card for an exact set of ideas on one face (wrong-ideas.md §1.6). */
export type Collision = { face: Face; ideas: readonly MoIdea[]; fn: CardFn }

// =============================================================================================
// Coach card table k0k3 (W4b, M-GUIDED): the G1 (per atom, total), G3, and the G4.2 and G6 faces of K0 to K3's
// cards, copied from plan/words/coach-draft.md part 1 (W-MO-01 to 04, 07 to 10, 18 to 26, 61, 65, 79, 80) and the
// fallbacks W-MO-91 (G1a, G1b, with its collision rows as branches) and W-MO-93 (G3). See coach.ts.
// Pictures: `answerOnly` lists the levels the third check draws as answer outlines (the right fill's levels) on G3.
const T_K0K3 = ((): { cards: Record<string, CardFn>; collisions: Collision[]; fallbacks: Partial<Record<Face, CardFn>> } => {
// ---------------------------------------------------------------------------------------------
// shared pieces

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const card = (id: string, what: string, why: string, ask: string, try2: string, answer: string, picture?: Picture): Card =>
  picture === undefined ? { id, try1: { what, why, ask }, try2, answer } : { id, try1: { what, why, ask }, try2, answer, picture }
const given = (c: CoachCase): number => Number(c.given)
const atomOf = (c: CoachCase): MoAtom => c.atom ?? c.s.atoms[0]
/** "electron" or "electrons" after a number already written. */
const noun = (n: number) => (n === 1 ? 'electron' : 'electrons')
/** {make/makes} {n} {electron/electrons} (W-MO-08 cation answer, r1 m1). */
const makes = (n: number) => `${n === 1 ? 'makes' : 'make'} ${count(n, 'electron')}`
/** "the 1− charge adds 1" / "the 2+ charge takes away 2". */
const charge = (S: Slots) => `the ${S.q} charge ${S.addsTakes} ${S.k}`
/** Ion clause inserted before "so": ", and the {q} charge {adds / takes away} {k}". */
const ionClause = (S: Slots) => (S.ion ? `, and ${charge(S)}` : '')

/** W-MO-91 per-atom {shell}: the outer shell's subshells. */
const shell = (a: MoAtom) => (MO_ATOMS[a].period === 1 ? '1s' : '2s and 2p')
/** W-MO-91 per-atom try 2 (empty subshells left out; hydrogen's form, and helium's per the W-MO-91 note = W-MO-02 try 2). */
function atomTry2(a: MoAtom): string {
  const { z, valence: v, period } = MO_ATOMS[a]
  const name = cap(ELEMENT[a])
  // lead ruling (fix round 1, learning M6): try 2 asks a smaller question; the number comes on try 3
  void z
  if (period === 1) return `${name} has no inner shell, so every electron in a ${ELEMENT[a]} atom is a valence electron, and the atomic number counts them. What is ${ELEMENT[a]}'s atomic number?`
  const parts = ['2 in 1s', `${Math.min(v, 2)} in 2s`]
  if (v > 2) parts.push(`${v - 2} in 2p`)
  return `${name}'s ${z} electrons sit ${list(parts)}. Which of those are in the outer shell?`
}
/** W-MO-91 per-atom answer (W-MO-01's Li and Be forms, W-MO-02's helium form). */
function atomAnswer(a: MoAtom): string {
  const v = MO_ATOMS[a].valence
  switch (a) {
    case 'H':
      return 'Hydrogen has 1 valence electron, in 1s.'
    case 'He':
      return 'Helium has 2 valence electrons, both in 1s.'
    case 'Li':
      return 'Lithium has 1 valence electron, in 2s.'
    case 'Be':
      return 'Beryllium has 2 valence electrons, both in 2s.'
    default:
      return `${cap(ELEMENT[a])} has ${v} valence electrons: 2 in 2s and ${v - 2} in 2p.`
  }
}
const SHELLS: Picture = { kind: 'shells' }

/** W-MO-08's answer (W-MO-03's total answer is the same pattern). */
function countAnswer(S: Slots): string {
  if (!S.ion) return `${S.v} from each ${S.X} atom ${makes(S.n)} to place.`
  if (S.anion) return `${S.v} from each ${S.X} atom and ${S.k} more for the ${S.q} charge make ${count(S.n, 'electron')} to place.`
  return `${S.v} from each ${S.X} atom, minus ${S.k} for the ${S.q} charge, ${makes(S.n)} to place.`
}
/** W-MO-08's try 2. */
const countTry2 = (S: Slots) => `Two ${S.X} atoms bring ${S.v} valence ${noun(S.v)} each, and ${charge(S)}.`
const LEWIS: Picture = { kind: 'lewis-count' }

// ---- the G3 board

type LevelRow = { level: LevelId; per: number[]; n: number; cap: number }
const orderOf = (s: MoSpecies): MoOrder => fill(s).order
function rows(board: Fill, order: MoOrder): LevelRow[] {
  return levelsOf(order).map((l) => {
    const per = l.orbitals.map((k) => board[k]?.length ?? 0)
    return { level: l.level, per, n: per.reduce((a, b) => a + b, 0), cap: 2 * l.orbitals.length }
  })
}
/** Each level bottom up to the highest one holding electrons, with its count, π levels as "k and k" (W-MO-20 try 2). */
function boardHas(board: Fill, order: MoOrder): string {
  const rs = rows(board, order)
  const top = rs.map((r) => r.n > 0).lastIndexOf(true)
  return rs.slice(0, top + 1).map((r) => `${orb(r.level)} has ${r.per.join(' and ')}`).join(', ')
}
/** {low}: the lowest level with room under a level holding electrons; {high}: the highest level holding electrons. */
function lowHigh(board: Fill, order: MoOrder): { low: LevelRow; high: LevelRow } | null {
  const rs = rows(board, order)
  const top = rs.map((r) => r.n > 0).lastIndexOf(true)
  if (top < 0) return null
  const low = rs.slice(0, top).find((r) => r.n < r.cap)
  return low ? { low, high: rs[top]! } : null
}
/** The right fill's levels: the third check's answer outlines. */
const outlines = (s: MoSpecies): LevelId[] => fill(s).tally.filter((t) => t.n > 0).map((t) => t.level)
const levelPicture = (kind: string, levels: readonly LevelId[], s: MoSpecies): Picture => ({ kind, levels, answerOnly: outlines(s) })
const isPi = (l: LevelId) => l === 'pi2p' || l === 'pi2p-star'

// ---- G4.2 and G6 lines borrowed from W-MO-94 and W-MO-96

/** W-MO-94 G4.2 try 2: each orbital with its electrons, bottom up (π levels "k and k"; the star is in the name). */
function tallyTry2(s: MoSpecies): string {
  const f = fill(s)
  return `${rows(f.fill, f.order).filter((r) => r.n > 0).map((r) => `${orb(r.level)} ${r.per.join(' and ')}`).join(', ')}.`
}
/** W-MO-94 G4.2 try 3. */
function tallyAnswer(S: Slots): string {
  const anti = S.A > 0 ? ` (${S.antiList})` : ''
  // learning review m5: the A = 0 form every other G4.2 answer uses
  if (S.A === 0) return `${S.S} has ${count(S.B, 'electron')} in bonding orbitals (${S.bondList}) and none in antibonding orbitals.`
  return `${S.S} has ${count(S.B, 'electron')} in bonding orbitals (${S.bondList}) and ${S.A} in antibonding orbitals${anti}.`
}
/** W-MO-96 try 2: the rule, then the board from the bottom up with its counts. */
function configTry2(S: Slots): string {
  return `Lowest level first, orbitals with electrons only, each with its electron count. ${list(S.tally.map((t) => `${orb(t.level)} has ${t.n}`))}.`
}
const CONFIG_BUILT: Picture = { kind: 'config-built' }

// ---------------------------------------------------------------------------------------------
// G1a: one atom's count

const atomicNumberG1a: CardFn = (c) => {
  const a = atomOf(c)
  const { z, period } = MO_ATOMS[a]
  if (period !== 2) return null
  const S = slots(c.s)
  const X = ELEMENT[a]
  return card(
    'W-MO-01',
    `${z} is ${X}'s atomic number.`,
    `The atomic number counts every electron, the inner shell 1s too, and the ${S.S} diagram has only the 2s and 2p levels.`,
    `Count only the electrons in ${X}'s outer shell, 2s and 2p.`,
    atomTry2(a),
    atomAnswer(a),
    SHELLS,
  )
}

const heliumAs8G1a: CardFn = (c) => {
  if (atomOf(c) !== 'He') return null
  return card(
    'W-MO-02',
    "8 is neon's number of valence electrons, and neon sits below helium in the same column.",
    'Helium is in period 1, so it has only one shell, 1s, and that shell is its outer shell.',
    'How many electrons does one helium atom have?',
    "Helium has no inner shell, so every electron in a helium atom is a valence electron, and the atomic number counts them. What is helium's atomic number?",
    'Helium has 2 valence electrons, both in 1s.',
    SHELLS,
  )
}

const fullShellsG1a: CardFn = (c) => {
  const a = atomOf(c)
  if (a === 'He' || a === 'Ne') return null
  const X = ELEMENT[a]
  const pic: Picture = { kind: 'shell-sockets' }
  if (a === 'H') {
    return card(
      'W-MO-03',
      "2 is a full 1s, the most hydrogen's one shell holds.",
      'One hydrogen atom on its own has fewer electrons than a full shell.',
      'How many electrons does one hydrogen atom have?',
      atomTry2(a),
      atomAnswer(a),
      pic,
    )
  }
  return card(
    'W-MO-03',
    '8 is a full outer shell.',
    `On its own, one ${X} atom has fewer than 8 electrons in its outer shell. The diagram starts from the electrons each atom has before any bond.`,
    `Count the electrons in ${X}'s 2s and 2p before any bond.`,
    atomTry2(a),
    atomAnswer(a),
    pic,
  )
}

const pOnlyG1a: CardFn = (c) => {
  const a = atomOf(c)
  if (MO_ATOMS[a].z < 5) return null
  const X = ELEMENT[a]
  return card(
    'W-MO-61',
    `${c.given} is the number of electrons in ${X}'s 2p orbitals.`,
    `${cap(X)}'s outer shell is the second shell, and 2s is part of it too.`,
    'Add the 2s electrons to the 2p ones.',
    atomTry2(a),
    atomAnswer(a),
    { kind: 'subshell-boxes' },
  )
}

/** W-MO-65, one card for `short-of-8` and `unpaired-atom`: the What names whichever branch {a} matches. */
const shortOrUnpairedG1a: CardFn = (c) => {
  const a = atomOf(c)
  const { valence: v, period } = MO_ATOMS[a]
  if (a === 'H' || a === 'He' || a === 'Ne') return null
  const x = given(c)
  const short = period === 2 && x === 8 - v
  const unpaired = x === atomUnpaired(a)
  if (!short && !unpaired) return null
  const X = ELEMENT[a]
  const what = short && unpaired
    ? `${x} is how many of ${X}'s electrons have no partner, and also how many ${X} is short of a full shell.`
    : unpaired
      ? `${x} is how many of ${X}'s electrons have no partner.`
      : `${x} is how many electrons ${X} is short of a full shell.`
  const why = unpaired
    ? 'Valence electrons are all the electrons in the outer shell, paired or not.'
    : "Valence electrons are the electrons in the outer shell. The empty places in it don't count."
  return card('W-MO-65', what, why, `Count every electron in ${X}'s 2s and 2p.`, atomTry2(a), atomAnswer(a), SHELLS)
}

const subscriptG1a: CardFn = (c) => {
  const a = atomOf(c)
  const S = slots(c.s)
  const X = ELEMENT[a]
  return card(
    'W-MO-79',
    `2 is the number of ${X} atoms in ${S.S}.`,
    `The question asks about one ${X} atom.`,
    `Count the electrons in one ${X} atom's 2s and 2p.`,
    atomTry2(a),
    atomAnswer(a),
    { kind: 'one-ball' },
  )
}

const fullShellZeroG1a: CardFn = (c) => {
  const a = atomOf(c)
  if (a !== 'He' && a !== 'Ne') return null
  const he = a === 'He'
  return card(
    'W-MO-80',
    `0 would mean ${he ? "helium's" : "neon's"} shell is empty.`,
    'A full shell still has its electrons, and every electron in the outer shell is a valence electron.',
    he ? "How many electrons are in helium's 1s?" : "How many electrons are in neon's 2s and 2p?",
    atomTry2(a),
    atomAnswer(a),
    SHELLS,
  )
}

/** W-MO-91 per atom, with the oxygen 2 and carbon 2 rows of G1a. */
const fallbackG1a: CardFn = (c) => {
  const a = atomOf(c)
  const x = given(c)
  const X = ELEMENT[a]
  let lines: [string, string, string]
  if (a === 'O' && x === 2) {
    lines = [
      '2 is the number of oxygen atoms in O2, and also how many electrons oxygen is short of a full shell.',
      'The question asks how many valence electrons one oxygen atom has.',
      "Count the electrons in one oxygen atom's 2s and 2p.",
    ]
  } else if (a === 'C' && x === 2) {
    lines = [
      '2 is the number of carbon atoms in C2, and also how many electrons carbon has in 2p.',
      "The question asks how many valence electrons one carbon atom has, and 2s is part of carbon's outer shell too.",
      "Count the electrons in one carbon atom's 2s and 2p.",
    ]
  } else {
    lines = [
      `${c.given} isn't the number of valence electrons in one ${X} atom.`,
      `Valence electrons are all the electrons in the outer shell. For ${X} that's ${shell(a)}.`,
      `How many electrons does one ${X} atom have in ${shell(a)}?`,
    ]
  }
  return card('W-MO-91', ...lines, atomTry2(a), atomAnswer(a), SHELLS)
}

// ---------------------------------------------------------------------------------------------
// G1b: the total

const heliumAs8G1b: CardFn = (c) => {
  const S = slots(c.s)
  if (c.s.atoms[0] !== 'He' || (c.s.charge !== 0 && c.s.charge !== 1)) return null
  const pic: Picture = { kind: 'shells' }
  if (c.s.charge === 0) {
    return card(
      'W-MO-02',
      "16 counts 8 for each helium atom, and 8 is neon's number of valence electrons.",
      "Helium has only one shell, 1s, so 8 can't be a helium atom's count.",
      'How many electrons do the 2 helium atoms bring together?',
      'Each helium atom brings 2.',
      'Each helium atom brings 2, so He2 has 4 electrons to place.',
      pic,
    )
  }
  return card(
    'W-MO-02',
    `${c.given} counts 8 for each helium atom, then takes 1 away for the 1+ charge.`,
    "Helium has only one shell, 1s, so 8 can't be a helium atom's count.",
    'How many electrons do the 2 helium atoms bring before the 1+ charge?',
    'Each helium atom brings 2. The 1+ charge takes 1 away.',
    `2 from each helium atom, minus 1 for the 1+ charge, make ${S.n} electrons to place.`,
    pic,
  )
}

const fullShellsG1b: CardFn = (c) => {
  const S = slots(c.s)
  if (S.period !== 2 || given(c) !== 16) return null
  return card(
    'W-MO-03',
    `16 is a full outer shell of 8 for each ${S.X} atom.`,
    `On their own, the ${S.X} atoms have fewer than 8 electrons each in the outer shell. The diagram starts from the electrons each atom brings before any bond.`,
    S.ion ? `Count what the 2 ${S.X} atoms bring, then the ${S.q} charge.` : `Count what the 2 ${S.X} atoms bring.`,
    `Each ${S.X} atom brings ${S.v}.${S.ion ? ` The ${S.q} charge ${S.addsTakes} ${S.k}.` : ''}`,
    countAnswer(S),
    { kind: 'shells' },
  )
}

const oneAtomG1b: CardFn = (c) => {
  const S = slots(c.s)
  return card(
    'W-MO-04',
    `${S.v} is what one ${S.X} atom brings.`,
    `${S.S} has 2 ${S.X} atoms, and the valence electrons of both go on the diagram.`,
    `How many valence electrons do the 2 ${S.X} atoms bring together?`,
    `The diagram has a column for each ${S.X} atom. Each column starts with that atom's ${S.v} valence ${noun(S.v)}.${S.ion ? ` The ${S.q} charge ${S.addsTakes} ${S.k}.` : ''}`,
    `Each ${S.X} atom brings ${S.v}${ionClause(S)}, so ${S.S} has ${count(S.n, 'electron')} to place.`,
    { kind: 'count-balls' },
  )
}

const pOnlyG1b: CardFn = (c) => {
  const S = slots(c.s)
  if (S.Z < 5) return null
  return card(
    'W-MO-61',
    S.ion ? `${c.given} is the 2p electrons of the two ${S.X} atoms, with the ${S.q} charge counted.` : `${c.given} is the 2p electrons of the two ${S.X} atoms.`,
    `Each ${S.X} atom's outer shell is 2s and 2p. The bottom of ${S.S}'s diagram, σ2s and σ*2s, is made from the 2s orbitals, so the 2s electrons go on it too.`,
    `How many electrons does one ${S.X} atom have in 2s and 2p together?`,
    `Each ${S.X} atom has 2 electrons in 2s and ${S.v - 2} in 2p.`,
    `Each ${S.X} atom brings ${S.v} valence electrons, 2 in 2s and ${S.v - 2} in 2p${ionClause(S)}, so ${S.S} has ${count(S.n, 'electron')} to place.`,
    { kind: 'subshell-boxes' },
  )
}

const coreCountedG1b: CardFn = (c) => {
  const S = slots(c.s)
  if (S.period !== 2) return null
  const x = given(c)
  const z2 = 2 * S.Z
  let what: string
  if (!S.ion && x === z2) what = `${x} is every electron in two ${S.X} atoms, the 1s electrons too.`
  else if (x === z2 - c.s.charge) what = `${x} is every electron in ${S.S}, the 1s electrons too.`
  else if (x === z2) what = `${x} is every electron in two neutral ${S.X} atoms, the 1s electrons too.`
  else return null
  const sits = S.v <= 2 ? `2 in 1s and ${S.v} in 2s` : `2 in 1s, 2 in 2s and ${S.v - 2} in 2p`
  return card(
    'W-MO-07',
    what,
    `The ${S.S} diagram has only the 2s and 2p levels, so only each atom's valence electrons go on it.`,
    `How many electrons does one ${S.X} atom have in 2s and 2p?`,
    `Each ${S.X} atom has ${sits.replace('2 in 1s', '2 electrons in 1s')}. The 2s and 2p electrons are the ones on the diagram.`,
    `Each ${S.X} atom brings ${S.v} valence ${noun(S.v)}${ionClause(S)}, so ${S.S} has ${count(S.n, 'electron')} to place.`,
    { kind: 'shells' },
  )
}

const chargeLeftOutG1b: CardFn = (c) => {
  const S = slots(c.s)
  if (!S.ion) return null
  return card(
    'W-MO-08',
    `${c.given} is the count for two neutral ${S.X} atoms.`,
    S.anion ? `The ${S.q} charge means ${S.S} has ${S.k} extra ${noun(S.k)}.` : `The ${S.q} charge means ${S.S} has ${count(S.k, 'electron')} fewer than its atoms bring.`,
    S.anion ? `Now count the extra ${noun(S.k)} too.` : `Now take away the ${count(S.k, 'electron')} the charge removes.`,
    countTry2(S),
    countAnswer(S),
    LEWIS,
  )
}

const chargeWrongWayG1b: CardFn = (c) => {
  const S = slots(c.s)
  if (!S.ion) return null
  return card(
    'W-MO-09',
    S.anion ? `${c.given} is ${S.k} fewer than the two ${S.X} atoms bring.` : `${c.given} is ${S.k} more than the two ${S.X} atoms bring.`,
    `Electrons are negative, so an ion with a ${S.q} charge has ${S.k} ${S.anion ? 'more' : 'fewer'} ${noun(S.k)} than its atoms bring.`,
    `Count again, starting from what the two ${S.X} atoms bring.`,
    countTry2(S),
    countAnswer(S),
    { kind: 'lewis-count-signed' },
  )
}

const chargePerAtomG1b: CardFn = (c) => {
  const S = slots(c.s)
  if (!S.ion) return null
  const adds = given(c) > 2 * S.v
  const inAll = S.anion ? (S.k === 1 ? '1 extra electron' : `${S.k} extra electrons`) : `${count(S.k, 'electron')} fewer`
  return card(
    'W-MO-10',
    `${c.given} ${adds ? 'adds' : 'takes away'} ${count(S.k, 'electron')} ${adds ? 'to' : 'from'} each ${S.X} atom.`,
    `The ${S.q} charge belongs to the whole ${S.S} ion, so the ion has ${inAll} in all.`,
    S.anion ? `Count what the two ${S.X} atoms bring, then add the charge once.` : `Count what the two ${S.X} atoms bring, then take away the charge once.`,
    `Two ${S.X} atoms bring ${S.v} each, and ${charge(S)} for the whole ion.`,
    countAnswer(S),
    { kind: 'charge-bracket' },
  )
}

/** W-MO-91 total, with its two collision rows (every 2+ ion of a period 2 element: 07 + 09; every 2− ion B to Ne:
 *  07's 2Z + 10). Try 2 is the Lewis count picture with each row's sum; the draft gives it no words. */
const fallbackG1b: CardFn = (c) => {
  const S = slots(c.s)
  const has = (i: string) => c.ideas.includes(i as never)
  const shellText = S.period === 2 ? ', 2s and 2p' : ''
  let what = `${S.S} doesn't have ${count(given(c), 'electron')} to place.`
  let why = `Each ${S.X} atom brings its valence electrons, the ones in its outer shell${shellText}.${S.ion ? ` The ${S.q} charge ${S.addsTakes} ${S.k}.` : ''}`
  let ask = `Count what one ${S.X} atom brings, then both.`
  if (S.period === 2 && c.s.charge === 2 && has('core-counted') && has('charge-wrong-way')) {
    why = 'The diagram has only 2s and 2p electrons, and a 2+ charge means 2 fewer electrons than the atoms bring.'
  } else if (S.period === 2 && c.s.charge === -2 && has('core-counted') && has('charge-per-atom') && given(c) === 2 * S.Z) {
    what = `${c.given} is each ${S.X} atom's ${S.v} plus 2, and also ${S.X}'s atomic number twice.`
    why = `Only the valence electrons of each ${S.X} atom count, and the 2− charge belongs to the whole ${S.S} ion, so it adds 2 electrons in total.`
    ask = `How many valence electrons do the 2 ${S.X} atoms bring before the charge?`
  }
  // learning review B1: the W-MO-03 try 2 form ({v} is G1a's answer, already on screen)
  const try2 = `Each ${S.X} atom brings ${S.v}.${S.ion ? ` The ${S.q} charge ${S.addsTakes} ${S.k}.` : ''}`
  return card('W-MO-91', what, why, ask, try2, `Each ${S.X} atom brings ${S.v}${ionClause(S)}, so ${S.S} has ${S.n} valence ${noun(S.n)}.`, LEWIS)
}

// ---------------------------------------------------------------------------------------------
// G4.2 and G6 faces of K0 to K3 cards

const coreCountedG42: CardFn = (c) => {
  const S = slots(c.s)
  if (S.period !== 2) return null
  return card(
    'W-MO-07',
    `${c.nb} and ${c.na} count the 1s electrons too.`,
    `${S.S}'s diagram shows valence electrons only, so σ1s and σ*1s aren't on it.`,
    `Count only the electrons drawn on ${S.S}'s diagram.`,
    'The 1s electrons would add 2 to each count, 2 in σ1s and 2 in σ*1s.',
    tallyAnswer(S),
  )
}

const coreListedG6: CardFn = (c) => {
  const S = slots(c.s)
  if (S.period !== 2) return null
  return card(
    'W-MO-07',
    '(σ1s)^2(σ*1s)^2 are the electrons from each atom\'s 1s.',
    `${S.S}'s configuration lists only the orbitals on its diagram, starting at σ2s.`,
    `Take out the pieces for orbitals that aren't on ${S.S}'s diagram.`,
    configTry2(S),
    '',
    CONFIG_BUILT,
  )
}

const piOneOrbitalG42: CardFn = (c) => {
  const S = slots(c.s)
  const at = (l: LevelId) => S.tally.find((t) => t.level === l)?.n ?? 0
  const tPi = at('pi2p')
  const tPiStar = at('pi2p-star')
  const shortB = tPi >= 3 && c.nb === S.B - (tPi - 2)
  const shortA = tPiStar >= 3 && c.na === S.A - (tPiStar - 2)
  const level: LevelId | null = shortB ? 'pi2p' : shortA ? 'pi2p-star' : null
  if (level === null) return null
  const name = orb(level)
  return card(
    'W-MO-23',
    level === 'pi2p' ? `${c.nb} counts π2p as 2 electrons.` : `${c.na} counts π*2p as 2 electrons.`,
    `${name} is two orbitals at the same height, so it holds up to 4.`,
    `How many electrons are in the two ${name} orbitals together?`,
    tallyTry2(c.s),
    tallyAnswer(S),
    { kind: 'ring-pair', levels: [level] },
  )
}

/** The draft gives this face try 1 only; try 2 and the answer try use W-MO-96's, as W-MO-07's G6 face does. */
const piOneOrbitalG6: CardFn = (c) => {
  const S = slots(c.s)
  if (!S.tally.some((t) => t.level === 'pi2p')) return null
  return card(
    'W-MO-23',
    '(π2p)^2 puts only 2 electrons in π2p.',
    'π2p is two orbitals at the same height, so it holds up to 4.',
    `How many electrons are in the two π2p orbitals on ${S.S}'s diagram?`,
    configTry2(S),
    '',
    CONFIG_BUILT,
  )
}

// ---------------------------------------------------------------------------------------------
// G3: the fill (third check: answer outlines, so `answer` is empty)

const antibondingBelowG3: CardFn = (c) => {
  if (!c.board) return null
  const b = c.board
  const n = (k: OrbitalKey) => b[k]?.length ?? 0
  const pair = ([['sigma2s-star', 'sigma2s'], ['sigma1s-star', 'sigma1s']] as const).find(([st, s]) => n(st) > 0 && n(s) < 2)
  if (!pair) return null
  const [st, s] = pair
  return card(
    'W-MO-18',
    `${orb(st)} has electrons while ${orb(s)} still has room.`,
    'The star marks an antibonding orbital, and electrons fill the lowest orbital with room first.',
    `On the diagram, which sits lower: ${orb(s)} or ${orb(st)}?`,
    `${boardHas(b, orderOf(c.s))}. ${orb(s)} can hold 2.`,
    '',
    levelPicture('ring-level', [s, st], c.s),
  )
}

/** Only H2 (the card names hydrogen and "both electrons"). The draft gives no try 2. */
const leftOnAtomsG3: CardFn = (c) => {
  if (c.s.atoms[0] !== 'H' || c.s.charge !== 0) return null
  return card(
    'W-MO-19',
    "The electrons are still on the hydrogen atoms' 1s lines.",
    "In H2 both electrons are in the molecule's orbitals, in the middle column. The side columns show the atoms before they bond.",
    'Which middle orbital is lowest?',
    'In H2 the electrons sit on the middle column\'s lines, lowest line first. The side lines show each hydrogen atom before the bond.',
    '',
    { kind: 'dim-atoms', levels: ['sigma1s'], answerOnly: ['sigma1s'] },
  )
}

/** W-MO-20, one card for `skipped-level` and `top-first`. */
const skippedG3: CardFn = (c) => {
  if (!c.board) return null
  const order = orderOf(c.s)
  const lh = lowHigh(c.board, order)
  if (!lh) return null
  const { low, high } = lh
  const k = low.cap - low.n
  return card(
    'W-MO-20',
    `${orb(low.level)} has room for ${k} more ${noun(k)}, and ${orb(high.level)} above it has ${high.n === 1 ? 'an electron' : 'electrons'}.`,
    'Electrons go into the lowest orbital with room first, so an orbital fills before any orbital above it gets an electron.',
    'Which is the lowest orbital on the diagram that still has room?',
    `${boardHas(c.board, order)}. ${orb(low.level)} can hold ${low.cap}.`,
    '',
    { kind: 'number-fill', levels: [low.level], answerOnly: outlines(c.s) },
  )
}

const bondingFirstG3: CardFn = (c) => {
  if (!c.board) return null
  const order = orderOf(c.s)
  const rs = rows(c.board, order)
  const at = (l: LevelId) => rs.find((r) => r.level === l)?.n ?? 0
  let what: string
  if (at('sigma2s-star') === 0 && at('pi2p') > 0) what = 'σ*2s is empty, and π2p has electrons.'
  else if (at('sigma2s-star') === 1 && at('pi2p') > 0 && at('sigma2p') > 0) what = 'σ*2s has only 1 electron, and π2p and σ2p have electrons.'
  else return null
  const lh = lowHigh(c.board, order)
  if (!lh) return null
  return card(
    'W-MO-21',
    what,
    'σ*2s is antibonding, and it still sits below π2p and σ2p on the diagram. Electrons fill by height, lowest first, whether the orbital is bonding or antibonding.',
    'Which orbital on the diagram is lowest and still has room?',
    `${boardHas(c.board, order)}. ${orb(lh.low.level)} can hold ${lh.low.cap}.`,
    '',
    levelPicture('ring-level', ['sigma2s-star'], c.s),
  )
}

const pairedEarlyG3: CardFn = (c) => {
  if (!c.board) return null
  const r = rows(c.board, orderOf(c.s)).find((x) => x.per.length === 2 && x.per.includes(2) && x.per.includes(0))
  if (!r) return null
  const L = orb(r.level)
  return card(
    'W-MO-22',
    `Both ${L} electrons are in one orbital, and the other ${L} orbital is empty.`,
    `The 2 ${L} orbitals have the same energy. Electrons go one per orbital, with the same spin, before any two pair up.`,
    `Where can the second ${L} electron go without pairing?`,
    'Equal-energy orbitals each take 1 electron first. Pairing starts only when each one has 1.',
    '',
    { kind: 'ring-pair', levels: [r.level], answerOnly: [r.level] },
  )
}

/** The draft gives this face no try 2. */
const piOneOrbitalG3: CardFn = (c) => {
  if (!c.board) return null
  const rs = rows(c.board, orderOf(c.s))
  const i = rs.findIndex((r) => r.level === 'pi2p')
  if (i < 0 || !rs[i]!.per.includes(0) || !rs.slice(i + 1).some((r) => r.n > 0)) return null
  return card(
    'W-MO-23',
    'One π2p orbital is still empty, and there are electrons above it.',
    'The π2p level is 2 orbitals at the same height, one from each side-by-side pair of 2p orbitals. Together they hold 4 electrons.',
    'Which π2p orbital is still empty?',
    `${boardHas(c.board, orderOf(c.s))}. The empty π2p orbital sits at the same height as the other π2p orbital, so it fills before any level above it.`,
    '',
    levelPicture('ring-pair', ['pi2p'], c.s),
  )
}

/** The draft gives this card no try 2. */
const spreadG3: CardFn = (c) => {
  if (!c.board) return null
  const order = orderOf(c.s)
  const lh = lowHigh(c.board, order)
  if (!lh) return null
  const { low } = lh
  const L = orb(low.level)
  const why = order === '1s'
    ? `One electron per orbital applies only to orbitals at the same height. ${L} sits below every level that has electrons on your board, so it fills first.`
    : `One electron per orbital applies only to orbitals at the same height, such as the 2 π2p orbitals. ${L} sits below every level that has electrons on your board, so it fills first.`
  return card(
    'W-MO-24',
    `${L} has only ${low.n} ${noun(low.n)}, and there are electrons above it.`,
    why,
    `Move electrons so ${L} is full before any level above it has electrons.`,
    `${boardHas(c.board, order)}. ${L} can hold ${low.cap}.`,
    '',
    levelPicture(isPi(low.level) ? 'ring-pair' : 'ring-level', [low.level], c.s),
  )
}

/** W-MO-25, same spin in one orbital. The draft gives no try 2. */
const sameSpinG3: CardFn = (c) => {
  if (!c.board) return null
  const key = (Object.keys(c.board) as OrbitalKey[]).find((k) => c.board![k]?.length === 2 && c.board![k]![0] === c.board![k]![1])
  if (!key) return null
  const level = levelOfOrbital(key)
  const O = orb(level)
  return card(
    'W-MO-25',
    `The two electrons in ${O} point the same way.`,
    'Two electrons can share an orbital only with opposite spins, one up and one down.',
    `Which way should the second ${O} electron point?`,
    'Two electrons in one orbital always point opposite ways, one up and one down.',
    '',
    { kind: 'ring-level', levels: [level], answerOnly: [level] },
  )
}

/** W-MO-25, opposite singles in a π pair. The draft gives no try 2. */
const singlesOppositeG3: CardFn = (c) => {
  if (!c.board) return null
  const b = c.board
  const level = levelsOf(orderOf(c.s)).find((l) => {
    const singles = l.orbitals.filter((k) => b[k]?.length === 1).map((k) => b[k]![0])
    return new Set(singles).size > 1
  })?.level
  if (!level) return null
  const L = orb(level)
  return card(
    'W-MO-25',
    `The two ${L} electrons point opposite ways.`,
    'Electrons alone in equal-energy orbitals point the same way.',
    `Flip one of the ${L} electrons so both point the same way.`,
    'Electrons alone in orbitals at the same height point the same way.',
    '',
    { kind: 'ring-pair', levels: [level], answerOnly: [level] },
  )
}

/** The draft gives this card no try 2. */
const wrongTotalG3: CardFn = (c) => {
  if (!c.board) return null
  const S = slots(c.s)
  const t = Object.values(c.board).reduce((a, sp) => a + (sp?.length ?? 0), 0)
  const pic: Picture = { kind: 'placed-chip', answerOnly: outlines(c.s) }
  if (t > S.n) {
    const d = t - S.n
    return card(
      'W-MO-26',
      `The diagram has ${count(t, 'electron')}, ${d} more than ${S.S} has.`,
      `${S.S} has the ${count(S.n, 'electron')} counted at the start and no others.`,
      `Take the ${d} extra ${noun(d)} off the top.`,
      `${S.S} has ${S.n} valence electrons, and your diagram has ${t}.`, // W6 w6-words minor 2: no chip narration
      '',
      pic,
    )
  }
  if (t < S.n) {
    const d = S.n - t
    return card(
      'W-MO-26',
      `The diagram has ${count(t, 'electron')}, ${d} fewer than ${S.S} has.`,
      `All ${count(S.n, 'electron')} counted at the start go on the diagram.`,
      `Put the ${d} missing ${noun(d)} on.`,
      `${S.S} has ${S.n} valence electrons, and your diagram has ${t}.`, // W6 w6-words minor 2: no chip narration
      '',
      pic,
    )
  }
  return null
}

/** W-MO-93: try 2 is the rule, then the student's own board bottom up (never the right fill). */
const fallbackG3: CardFn = (c) => {
  const S = slots(c.s)
  const rule = 'Electrons go into the lowest orbital with room, 2 per orbital, and one per orbital at the same height before any pair.'
  const board = c.board ? boardHas(c.board, orderOf(c.s)) : ''
  return card(
    'W-MO-93',
    `The diagram doesn't match ${S.S}'s ${S.n} electrons yet.`,
    rule,
    'Start at the bottom: is every level full before any level above it has electrons?',
    board ? `${rule} ${board}.` : rule,
    '',
    { kind: 'answer-outlines', answerOnly: outlines(c.s) },
  )
}

// ---------------------------------------------------------------------------------------------
// the tables

const CARDS_K0K3: Record<string, CardFn> = {
  // G1a
  'atomic-number@G1a': atomicNumberG1a,
  'helium-as-8@G1a': heliumAs8G1a,
  'full-shells@G1a': fullShellsG1a,
  'p-only@G1a': pOnlyG1a,
  'short-of-8@G1a': shortOrUnpairedG1a,
  'unpaired-atom@G1a': shortOrUnpairedG1a,
  'subscript-as-count@G1a': subscriptG1a,
  'full-shell-zero@G1a': fullShellZeroG1a,
  // G1b
  'helium-as-8@G1b': heliumAs8G1b,
  'full-shells@G1b': fullShellsG1b,
  'one-atom@G1b': oneAtomG1b,
  'p-only@G1b': pOnlyG1b,
  'core-counted@G1b': coreCountedG1b,
  'charge-left-out@G1b': chargeLeftOutG1b,
  'charge-wrong-way@G1b': chargeWrongWayG1b,
  'charge-per-atom@G1b': chargePerAtomG1b,
  // G4.2, G6
  'core-counted@G4.2': coreCountedG42,
  'core-listed@G6': coreListedG6,
  'pi-one-orbital@G4.2': piOneOrbitalG42,
  'pi-one-orbital@G6': piOneOrbitalG6,
  // G3
  'antibonding-below@G3': antibondingBelowG3,
  'left-on-atoms@G3': leftOnAtomsG3,
  'skipped-level@G3': skippedG3,
  'top-first@G3': skippedG3,
  'bonding-first@G3': bondingFirstG3,
  'paired-early@G3': pairedEarlyG3,
  'pi-one-orbital@G3': piOneOrbitalG3,
  'spread-across-levels@G3': spreadG3,
  'same-spin-pair@G3': sameSpinG3,
  'singles-opposite@G3': singlesOppositeG3,
  'wrong-total@G3': wrongTotalG3,
}
/** W-MO-91's collision rows are branches of its fallback (they change only some of its lines). */
const COLLISIONS_K0K3: Collision[] = []
const FALLBACKS_K0K3: Partial<Record<Face, CardFn>> = {
  G1a: fallbackG1a,
  G1b: fallbackG1b,
  G3: fallbackG3,
}
return { cards: CARDS_K0K3, collisions: COLLISIONS_K0K3, fallbacks: FALLBACKS_K0K3 }
})()

// =============================================================================================
// Coach card table k4k7 (W4b, M-GUIDED). See coach.ts.
// K4 bond order (W-MO-27 to 33, 71, 76 to 78; fallback W-MO-94) and K7 magnetism (W-MO-37 to 41, 73, 74; fallback
// W-MO-95), guided faces only. Text is plan/words/coach-draft.md's, with its Changes r1 and r2 applied; practice-only
// faces (QT rows) and foundations faces (F2-x) are left out.
const T_K4K7 = ((): { cards: Record<string, CardFn>; collisions: Collision[]; fallbacks: Partial<Record<Face, CardFn>> } => {
// ---------------------------------------------------------------------------------------------
// local helpers

/** {b}, {u}, {pick}: the student's own value as the cards write it (a bond order with ½). */
function given(c: CoachCase): string {
  const g = c.given
  if (typeof g === 'number') return Number.isInteger(g * 2) ? bo(g) : String(g)
  return g ?? ''
}
/** {ao}: the atomic orbitals a level is made from. */
const aoOf = (l: LevelId): string => (l.startsWith('sigma1s') ? '1s' : l.startsWith('sigma2s') ? '2s' : '2p')
/** σ*2s, or σ*1s on the 1s diagram ({low starred orbital}). */
const lowStar = (s: Slots): LevelId => (s.period === 1 ? 'sigma1s-star' : 'sigma2s-star')
const lowBonding = (s: Slots): LevelId => (s.period === 1 ? 'sigma1s' : 'sigma2s')
const board = (c: CoachCase): Fill => c.board ?? fill(c.s).fill
const factLevel = (c: CoachCase): LevelId | undefined => c.level ?? (typeof c.facts?.level === 'string' ? (c.facts.level as LevelId) : undefined)
/** The filled levels (bonding or antibonding) and their orbitals with electrons, from the reference fill. */
function filled(c: CoachCase, bonding: boolean): { levels: number; orbitals: number; ids: LevelId[] } {
  const f = fill(c.s)
  const ls = levelsOf(f.order).filter((l) => l.bonding === bonding && l.orbitals.some((k) => (f.fill[k]?.length ?? 0) > 0))
  return { levels: ls.length, orbitals: ls.flatMap((l) => l.orbitals.filter((k) => (f.fill[k]?.length ?? 0) > 0)).length, ids: ls.map((l) => l.level) }
}
/** The board bottom up, one count per orbital, π levels as "2 and 1": "σ2s 2, σ*2s 2, σ2p 2, π2p 2 and 2, π*2p 1 and 1"
 *  (W-MO-95 try 2's form). Read from the board on screen, never from the key. */
function orbitalList(c: CoachCase): string {
  const b = board(c)
  const n = (k: OrbitalKey) => b[k]?.length ?? 0
  return levelsOf(orderFor(c.s))
    .filter((l) => l.orbitals.some((k) => n(k) > 0))
    .map((l) => `${orb(l.level)} ${l.orbitals.map(n).join(' and ')}`)
    .join(', ')
}
/** "½ a pair", "1 pair", "1½ pairs", "3 pairs" (W-MO-27's answer). */
function pairs(x: number): string {
  if (x === 0.5) return '½ a pair'
  if (x === 1) return '1 pair'
  return `${bo(x)} pairs`
}

// ---------------------------------------------------------------------------------------------
// shared lines

/** W-MO-27's try 2 on {S} (A > 0 and A = 0 forms). */
function try2Pairs(s: Slots): string {
  if (s.A > 0) {
    return `${s.S} has ${s.B} electrons in bonding orbitals (${s.bondList}) and ${s.A} in antibonding orbitals (${s.antiList}). Each antibonding electron cancels a bonding one, and the bond order counts what is left in pairs. How many pairs do the electrons left make?`
  }
  return `${s.S} has ${count(s.B, 'electron')} in bonding orbitals and none in antibonding orbitals. The bond order counts the bonding electrons in pairs. ${s.B === 1 ? 'How many pairs does 1 electron make?' : `How many pairs do ${s.B} electrons make?`}`
}
/** W-MO-27's answer line on {S}. */
function answerPairs(s: Slots): string {
  if (s.A > 0 && s.A === s.B) return `${s.S}'s ${s.A} antibonding electrons cancel all ${s.B} of its bonding electrons, so no bonding electrons are left to pair and ${s.S}'s bond order is 0.`
  if (s.A > 0) {
    const left = s.B - s.A
    const cancel = s.A === 1 ? `${s.S}'s 1 antibonding electron cancels 1 of its ${s.B} bonding electrons.` : `${s.S}'s ${s.A} antibonding electrons cancel ${s.A} of its ${s.B} bonding electrons.`
    return `${cancel} The ${left} left ${left === 1 ? 'makes' : 'make'} ${pairs(s.bondOrder)}, so ${s.S}'s bond order is ${s.BO}.`
  }
  return `${s.S} has ${s.B} bonding ${s.B === 1 ? 'electron' : 'electrons'} and no antibonding electrons. ${count(s.B, 'electron')} ${s.B === 1 ? 'makes' : 'make'} ${pairs(s.bondOrder)}, so ${s.S}'s bond order is ${s.BO}.`
}
/** W-MO-94 G4.2 try 2: each orbital with its electrons, read from the board (W-MO-41 try 2's sentence). */
const try2Board = (c: CoachCase, s: Slots): string => `From the bottom, ${s.S}'s orbitals hold ${orbitalList(c)}.`
/** W-MO-94 G4.2 answer ({which} = the filled levels of each kind). */
function answerCounts(s: Slots): string {
  return s.A > 0
    ? `${s.S} has ${count(s.B, 'electron')} in bonding orbitals (${s.bondList}) and ${s.A} in antibonding orbitals (${s.antiList}).`
    : `${s.S} has ${count(s.B, 'electron')} in bonding orbitals (${s.bondList}) and none in antibonding orbitals.`
}
/** W-MO-94 G4.3 try 2 (the O2 = 4 row's template, true on every species; A = 0 takes W-MO-27's A = 0 try 2). */
function try2Levels(s: Slots): string {
  // learning review M8: W-MO-27's try 2 on every species
  return try2Pairs(s)
}
/** The G4.1 second and third misses (W-MO-29's pattern, with {level}). */
const starRule = (level: LevelId, star: boolean): string =>
  `A level with a star (*) is antibonding. A level without one is bonding. ${orb(level)} ${star ? 'has a star' : 'has no star'}.`
const sortAnswer = (level: LevelId, star: boolean): string =>
  star
    ? `${orb(level)} is antibonding: the star marks it. ${orb(level)}'s electrons go in Antibonding electrons.`
    : `${orb(level)} is bonding: it has no star. ${orb(level)}'s electrons go in Bonding electrons.`

// W-MO-95 lines (the G5.1 tries 2 and 3 of every K7 card)
const rule95 = 'An unpaired electron is the only electron in its orbital.'
/** W-MO-95 try 2: the rule, then the board from the bottom up (steps-g4-g7.md §5.1's second-miss line). */
const try2Unpaired = (c: CoachCase): string => `An unpaired electron is alone in its orbital. From the bottom up, this diagram has ${orbitalList(c)}.`
/** W-MO-95 try 3: "{S} has {U} unpaired {electron/electrons}: {where}." (O2: "O2 has 2 unpaired electrons, 1 in each π*2p orbital.") */
function answerUnpaired(c: CoachCase): string {
  const s = slots(c.s)
  if (s.U === 0) return `Every electron on ${s.S}'s diagram has a partner in its orbital, so ${s.S} has 0 unpaired electrons.`
  const f = fill(c.s)
  const l = levelsOf(f.order).find((x) => x.orbitals.some((k) => f.fill[k]?.length === 1))!
  const singles = l.orbitals.filter((k) => f.fill[k]?.length === 1).length
  const where = l.kind === 'pi' ? (singles === 2 ? `1 in each ${orb(l.level)} orbital` : `alone in one ${orb(l.level)} orbital`) : `alone in ${orb(l.level)}`
  return `${s.S} has ${count(s.U, 'unpaired electron')}, ${where}.`
}

// ---------------------------------------------------------------------------------------------
// K4 bond order

/** W-MO-27 `not-halved`, G4.3. */
const card27: CardFn = (c) => {
  if (c.face !== 'G4.3') return null
  const s = slots(c.s)
  const b = given(c)
  return {
    id: 'W-MO-27',
    try1: {
      what: `${b} is how many more bonding electrons than antibonding electrons ${s.S} has.`,
      why: `Bond order counts bonds, and ${b} is a number of electrons.`,
      ask: 'Is one bond 1 electron or a pair of electrons?',
    },
    try2: try2Pairs(s),
    answer: answerPairs(s),
    picture: { kind: 'cancel-pair' },
  }
}

/** W-MO-28 `antibonding-ignored`, G4.3 and G4.2. */
const card28: CardFn = (c) => {
  const s = slots(c.s)
  if (s.A === 0) return null
  if (c.face === 'G4.3') {
    return {
      id: 'W-MO-28',
      try1: {
        what: `${given(c)} counts only ${s.S}'s ${s.B} bonding electrons, in pairs.`,
        why: `${s.S} also has electrons in antibonding orbitals, and each one cancels a bonding electron.`,
        ask: `How many electrons are in the orbitals with a star on ${s.S}'s diagram?`,
      },
      try2: try2Pairs(s),
      answer: answerPairs(s),
      picture: { kind: 'ring-box' },
    }
  }
  if (c.face === 'G4.2') {
    return {
      id: 'W-MO-28',
      try1: {
        what: `0 says ${s.S} has no electrons in antibonding orbitals.`,
        why: `Orbitals with a star are antibonding, and ${s.S} has electrons in ${s.antiList}.`,
        ask: `How many electrons are in the orbitals with a star on ${s.S}'s diagram?`,
      },
      try2: try2Board(c, s),
      answer: answerCounts(s),
      picture: { kind: 'ring-box', levels: filled(c, false).ids },
    }
  }
  return null
}

/** W-MO-29 `low-star-bonding`, G4.1, G4.2 and G4.3 (period 2: the card's lines name σ*2s and its place low on the
 *  diagram; on the 1s diagram σ*1s is the top level, so W-MO-94 takes those). */
const card29: CardFn = (c) => {
  const s = slots(c.s)
  if (s.period !== 2) return null
  const starred = filled(c, false).ids
  if (c.face === 'G4.1') {
    if (factLevel(c) !== 'sigma2s-star') return null
    const above = typeof c.facts?.above === 'string' ? (c.facts.above as LevelId) : undefined
    return {
      id: 'W-MO-29',
      try1: {
        what: 'You put σ*2s with the bonding levels because it sits low on the diagram.',
        why: 'σ*2s sits below σ2p and π2p in both period 2 orders. A level\'s label says whether it is bonding or antibonding, wherever it sits.',
        ask: 'Look at σ*2s\'s label. What does a star on a label mean?',
      },
      try2: starRule('sigma2s-star', true),
      answer: sortAnswer('sigma2s-star', true),
      picture: { kind: 'ring-level', levels: above ? ['sigma2s-star', above] : ['sigma2s-star'] },
    }
  }
  const why = 'σ*2s sits low on the diagram, and it is still the antibonding partner of σ2s. Every orbital with a star is antibonding, wherever it sits.'
  if (c.face === 'G4.2') {
    if (s.sStar === 0) return null
    const box = (c.facts?.box as Readonly<Record<string, string>> | undefined)?.['low-star-bonding']
    const nbForm = box !== undefined ? box !== 'na' : c.nb === s.B + s.sStar
    return {
      id: 'W-MO-29',
      try1: {
        what: nbForm ? `${c.nb} counts σ*2s's electrons as bonding.` : `${c.na} leaves σ*2s's electrons out of Antibonding electrons.`,
        why,
        ask: `Which levels on ${s.S}'s diagram have a star?`,
      },
      try2: try2Board(c, s),
      answer: answerCounts(s),
      picture: { kind: 'ring-level', levels: starred },
    }
  }
  if (c.face === 'G4.3') {
    if (s.sStar !== 2) return null
    return {
      id: 'W-MO-29',
      try1: {
        what: `${given(c)} counts the 2 electrons in σ*2s as bonding.`,
        why,
        ask: `Which orbitals on ${s.S}'s diagram have a star?`,
      },
      try2: try2Pairs(s),
      answer: answerPairs(s),
      picture: { kind: 'ring-level', levels: starred },
    }
  }
  return null
}

/** W-MO-30 `antibonding-added`, G4.1 and G4.2 (its G4.3 face is practice QT5 only). */
const card30: CardFn = (c) => {
  const s = slots(c.s)
  if (c.face === 'G4.1') {
    const level = factLevel(c)
    if (!level || !level.endsWith('-star')) return null
    const why = level === 'pi2p-star'
      ? 'Each π*2p orbital is two 2p orbitals side by side and out of phase, with a node that cuts across the line between the nuclei.'
      : `${orb(level)} is two ${aoOf(level)} orbitals combined out of phase, with a node that cuts across the line between the nuclei.`
    return {
      id: 'W-MO-30',
      try1: {
        what: `You put ${orb(level)} with the bonding levels.`,
        why,
        ask: `Look at ${orb(level)}'s label. What does a star on a label mean?`,
      },
      try2: `${starRule(level, true)} ${orb(level)}'s electrons cancel bonding electrons.`,
      answer: sortAnswer(level, true),
      picture: { kind: 'ring-level', levels: [level] },
    }
  }
  if (c.face === 'G4.2') {
    if (s.A === 0) return null
    return {
      id: 'W-MO-30',
      try1: {
        what: `${s.n} is all of ${s.S}'s valence electrons.`, // W6 w6-words B3 (X-08)
        why: 'Only electrons in bonding orbitals hold the atoms together. Electrons in antibonding orbitals, the ones with a star, cancel bonding electrons one for one.',
        ask: `How many of ${s.S}'s electrons are in orbitals without a star?`,
      },
      try2: try2Board(c, s),
      answer: `${s.S} has ${s.B} electrons in bonding orbitals (${s.bondList}) and ${s.A} in antibonding orbitals (${s.antiList}).`,
      picture: { kind: 'boxes', levels: filled(c, false).ids },
    }
  }
  return null
}

/** W-MO-31 `rounded`, G4.3. */
const card31: CardFn = (c) => {
  const s = slots(c.s)
  if (c.face !== 'G4.3' || Number.isInteger(s.bondOrder)) return null
  return {
    id: 'W-MO-31',
    try1: {
      what: `${given(c)} is a whole number of bonds.`,
      why: `${s.S} has an odd number of electrons, so bonding minus antibonding comes out odd, and half of an odd number ends in ½. Bond orders that end in ½ are allowed.`,
      ask: 'Count bonding minus antibonding again, and keep the half.',
    },
    try2: `${s.S} has ${s.B} bonding and ${s.A} antibonding electrons. ${s.B} minus ${s.A} is ${s.B - s.A}, an odd number, so the bond order ends in ½.`,
    answer: answerPairs(s),
    picture: { kind: 'cancel-pair' },
  }
}

/** W-MO-76 `pi-node-antibonding`, G4.1 face (π2p sorted as antibonding). */
const card76: CardFn = (c) => {
  if (c.face !== 'G4.1' || factLevel(c) !== 'pi2p') return null
  return {
    id: 'W-MO-76',
    try1: {
      what: 'You put π2p with the antibonding levels.',
      why: 'Each π2p orbital is two 2p orbitals side by side and in phase, with electrons above and below the line between the nuclei.',
      ask: 'Look at π2p\'s label. Is there a star on it, and what does a star mean?',
    },
    try2: 'A level with a star (*) is antibonding. A level without one is bonding. π2p has no star. A π bond is weaker than a σ bond and still holds the atoms together.',
    answer: 'π2p is bonding: it has no star. π2p\'s electrons go in Bonding electrons.',
    picture: { kind: 'ring-pair', levels: ['pi2p'] },
  }
}

/** W-MO-77 `sort-swapped`, G4.1 (σ1s, σ2s or σ2p on Antibonding). */
const card77sort: CardFn = (c) => {
  const level = factLevel(c)
  if (c.face !== 'G4.1' || !level || level.endsWith('-star') || level === 'pi2p') return null
  return {
    id: 'W-MO-77',
    try1: {
      what: `You put ${orb(level)} with the antibonding levels.`,
      why: `${orb(level)} is two ${aoOf(level)} orbitals combined in phase, with electrons between the nuclei.`,
      ask: `Look at ${orb(level)}'s label. Is there a star on it, and what does a star mean?`,
    },
    try2: starRule(level, false),
    answer: sortAnswer(level, false),
    picture: { kind: 'ring-level', levels: [level] },
  }
}

/** W-MO-77 `tallies-swapped`, G4.2. */
const card77tallies: CardFn = (c) => {
  const s = slots(c.s)
  if (c.face !== 'G4.2' || s.A === s.B) return null
  return {
    id: 'W-MO-77',
    try1: {
      what: `Your Bonding electrons count, ${c.nb}, is the number of electrons in orbitals with a star.`,
      why: 'Orbitals with a star are antibonding. Bonding electrons are the ones in orbitals without a star.',
      ask: 'Which of your two counts belongs in Bonding electrons?',
    },
    try2: try2Board(c, s),
    answer: answerCounts(s),
    picture: { kind: 'boxes' },
  }
}

/** W-MO-78 `levels-not-electrons`, G4.2 and G4.3. */
const card78: CardFn = (c) => {
  const s = slots(c.s)
  const bond = filled(c, true)
  if (c.face === 'G4.2') {
    if (c.nb !== bond.levels && c.nb !== bond.orbitals) return null
    return {
      id: 'W-MO-78',
      try1: {
        what: `${c.nb} is the number of bonding ${c.nb === bond.levels ? 'levels' : 'orbitals'} with electrons in them.`,
        why: 'The count is electrons. Each orbital holds up to 2.',
        ask: 'Count the electrons in each bonding level and add them.',
      },
      try2: try2Board(c, s),
      answer: answerCounts(s),
      picture: { kind: 'count-electrons', levels: bond.ids },
    }
  }
  if (c.face === 'G4.3') {
    return {
      id: 'W-MO-78',
      try1: {
        what: `${given(c)} is the number of bonding levels with electrons minus antibonding levels with electrons.`,
        why: 'Bond order comes from electron counts, not level counts, and each orbital holds up to 2 electrons.',
        ask: `Use the two counts: ${s.B} bonding and ${s.A} antibonding electrons.`,
      },
      try2: try2Levels(s),
      answer: answerPairs(s),
      picture: { kind: 'count-electrons', levels: [...bond.ids, ...filled(c, false).ids] },
    }
  }
  return null
}

/** W-MO-32 "yes" (`antibonding-not-all-full`), G4.4: Be2's template (Be2, C2^4+: σ2s 2, σ*2s 2). */
const card32yes: CardFn = (c) => {
  const s = slots(c.s)
  if (c.face !== 'G4.4' || s.period !== 2 || s.n !== 4) return null
  return {
    id: 'W-MO-32',
    try1: {
      what: `${s.S}'s π*2p and σ*2p orbitals are empty.`,
      why: `Empty orbitals hold no electrons, so they don't change the bond. ${s.S} has 2 electrons in σ2s and 2 in σ*2s, and the 2 antibonding electrons cancel the 2 bonding ones.`,
      ask: '',
    },
    try2: '',
    answer: `${s.S}'s bond order is 0, so the two ${s.element} atoms don't hold together.`,
    picture: { kind: 'pair-view' },
  }
}

/** W-MO-32 "no" with full antibonding orbitals (F2's template: F2, O2^2−), and W-MO-71's half-full case (Be2^+'s
 *  hold item; He2^+'s reveal), both `any-antibonding-breaks` on G4.4. */
const card32no71: CardFn = (c) => {
  if (c.face !== 'G4.4') return null
  const s = slots(c.s)
  const f = fill(c.s)
  const halfFull = typeof c.facts?.halfFull === 'boolean' ? c.facts.halfFull : levelsOf(f.order).some((l) => !l.bonding && l.orbitals.some((k) => f.fill[k]?.length === 1))
  if (halfFull) {
    if (s.B !== 2 || s.A !== 1) return null
    const star = orb(lowStar(s))
    const bonding = orb(lowBonding(s))
    const he = s.S === 'He2^+'
    return {
      id: 'W-MO-71',
      try1: {
        what: `${s.S} has 1 electron in ${star}, an antibonding orbital.`,
        why: `That 1 antibonding electron cancels only 1 of the 2 bonding electrons in ${bonding}. 1 bonding electron is left.`,
        ask: '',
      },
      try2: '',
      answer: he ? 'So the two helium atoms hold together as He2^+.' : `${s.S}'s bond order is ½, so the two ${s.element} atoms hold together.`,
      picture: { kind: 'pair-view' },
    }
  }
  if (s.period !== 2 || f.tally.find((t) => t.level === 'pi2p-star')?.n !== 4 || s.bondOrder !== 1) return null
  return {
    id: 'W-MO-32',
    try1: {
      what: `${s.S}'s π*2p orbitals are full.`,
      why: `A full antibonding orbital cancels 2 bonding electrons, and ${s.S} has more bonding electrons than antibonding ones: ${s.B} and ${s.A}.`,
      ask: '',
    },
    try2: '',
    answer: `${s.S}'s bond order is 1, so the two ${s.element} atoms share a single bond.`,
    picture: { kind: 'pair-view' },
  }
}

/** W-MO-33 `bonding-is-enough`, G4.4 (He2, Ne2). */
const card33: CardFn = (c) => {
  const s = slots(c.s)
  if (c.face !== 'G4.4' || s.bondOrder !== 0 || s.A === 0) return null
  const cancel = s.B === 2 ? `${s.S}'s 2 antibonding electrons cancel both of its bonding electrons` : `${s.S}'s ${s.A} antibonding electrons cancel all ${s.B} of its bonding electrons`
  return {
    id: 'W-MO-33',
    try1: {
      what: 'A bond order of 0 means no bond at all.',
      why: `${cancel}, so nothing is left to hold the two atoms together.`,
      ask: '',
    },
    try2: '',
    answer: `${s.S} doesn't form. Two ${s.element} atoms stay apart.`,
    picture: { kind: 'pair-view' },
  }
}

/** W-MO-94, G4.3: the plain card and the 27 + 28, 27 + 30 and 29 + 30 rows. A row is used whenever its two ideas are
 *  among the engine's (H2^−'s 1 also matches `rounded`, O2's 4 also `low-star-bonding`: the draft lists both species
 *  under the 27 + 28 row). */
function fallback94g43(c: CoachCase): Card {
  const s = slots(c.s)
  const b = given(c)
  const has = (i: MoIdea) => c.ideas.includes(i)
  const why = 'Bond order counts the bonding electrons left after each antibonding electron cancels one, in pairs.'
  const askStar = `How many of ${s.S}'s electrons are in orbitals with a star?`
  // W6-L14: a reason and a smaller question that fit both of a two-mistake answer
  const twoSteps = (x: number | string) => `Bond order takes two steps: take away the antibonding electrons, then count what is left in pairs. Each way of getting ${x} skips one of them.`
  const askTwo = 'Did you take away the antibonding electrons, and did you count what was left in pairs?'
  let try1 = { what: `${s.S}'s bond order isn't ${b}.`, why, ask: askStar }
  if (has('not-halved') && has('antibonding-ignored')) {
    // W6-L14: the what names two mistakes, so the why and the ask fit both (half of the bonding electrons leaves out the
    // antibonding ones, and bonding minus antibonding skips the pairs), never the answer
    try1 = { what: `${b} is how many more bonding electrons than antibonding electrons ${s.S} has, and also half of its ${s.B} bonding electrons.`, why: twoSteps(b), ask: askTwo }
  } else if (has('not-halved') && has('antibonding-added')) {
    // (W6-L14: the same two mistakes' reason; half of all the electrons adds the antibonding ones instead of taking them away)
    try1 = { what: `${b} is how many more bonding electrons than antibonding electrons ${s.S} has, and also half of all ${s.n} electrons on the diagram.`, why: twoSteps(b), ask: askTwo }
  } else if (has('low-star-bonding') && has('antibonding-added') && s.sStar > 0) {
    try1 = { what: `${b} is half of all ${s.n} electrons on the diagram, so it counts the ${s.sStar === 1 ? 'electron' : 'electrons'} in ${orb(lowStar(s))} as bonding.`, why, ask: askStar }
  }
  return { id: 'W-MO-94', try1, try2: try2Levels(s), answer: answerPairs(s), picture: { kind: 'count-electrons' } }
}

/** W-MO-94, G4.2: the plain card (the wrong box named) and the "lost track" form (both boxes off and the sum off). */
function fallback94g42(c: CoachCase): Card {
  const s = slots(c.s)
  const nb = c.nb ?? 0
  const na = c.na ?? 0
  const nbWrong = nb !== s.B
  const naWrong = na !== s.A
  const sumOff = typeof c.facts?.sumOff === 'boolean' ? c.facts.sumOff : nb + na !== s.n
  const try1 = nbWrong && naWrong && sumOff
    ? {
        what: `Your two counts add to ${nb + na}, and ${s.S} has ${count(s.n, 'electron')} on its diagram.`,
        why: 'Every electron on the diagram is in exactly one of the two boxes, Bonding electrons or Antibonding electrons.',
        ask: 'Count the bonding orbitals\' electrons again, then the antibonding orbitals\'.',
      }
    : {
        what: nbWrong ? `${s.S} doesn't have ${count(nb, 'electron')} in bonding orbitals.` : `${s.S} doesn't have ${count(na, 'electron')} in antibonding orbitals.`,
        why: 'Bonding orbitals have no star. Antibonding orbitals have a star, wherever they sit on the diagram.',
        ask: `Count the electrons in the orbitals ${nbWrong ? 'without' : 'with'} a star.`,
      }
  const levels = nbWrong ? filled(c, true).ids : filled(c, false).ids
  return { id: 'W-MO-94', try1, try2: try2Board(c, s), answer: answerCounts(s), picture: { kind: 'count-electrons', levels } }
}

// ---------------------------------------------------------------------------------------------
// K7 magnetism

/** W-MO-37 (L10's O2 after the "every electron paired" prediction) and W-MO-38 `even-means-paired`, G5.1 marks. */
const card37or38: CardFn = (c) => {
  if (c.face !== 'G5.1') return null
  const s = slots(c.s)
  if (s.n % 2 !== 0 || s.U === 0) return null
  if (c.predictedPaired && s.S === 'O2') {
    return {
      id: 'W-MO-37',
      // W6 ARIA-1 (w6-words B1): try 1 comes while G5.1's marks are open, so it names the no-marks pick and its link to
      // the Lewis structure, and hands back a question; no count, no level ringed. The draft's why ("... So O2 has 2
      // unpaired electrons") is the reveal after G5.1 settles, which H7 shows.
      try1: {
        what: 'You left every electron unmarked, the same as O2\'s Lewis structure, where every electron is in a pair.',
        why: 'O2\'s MO diagram can leave electrons alone in an orbital even when its Lewis structure pairs every electron.',
        ask: 'Go up O2\'s diagram one orbital at a time. Which orbitals hold only 1 electron?',
      },
      try2: try2Unpaired(c),
      answer: answerUnpaired(c),
      picture: { kind: 'ring-diagram' },
    }
  }
  return {
    id: 'W-MO-38',
    try1: {
      what: `No marks means every electron on ${s.S}'s diagram has a partner.`,
      why: `${s.S} has ${s.n} valence electrons, an even number, and an even count can still leave electrons unpaired.`,
      ask: `Go up ${s.S}'s diagram one orbital at a time. Does every electron have a partner in its own orbital?`,
    },
    try2: try2Unpaired(c),
    answer: answerUnpaired(c),
    picture: { kind: 'ring-diagram' },
  }
}

/** W-MO-38 `even-means-paired`, G5.2 (two-way face, templated over the five U = 2 species). */
const card38two: CardFn = (c) => {
  const s = slots(c.s)
  if (c.face !== 'G5.2' || s.U !== 2 || s.pair === null || s.n % 2 !== 0) return null
  return {
    id: 'W-MO-38',
    try1: {
      what: `${s.S} has ${s.n} valence electrons, an even number, and 2 of them are still unpaired.`, // W6 w6-words B3
      why: `${s.S}'s last 2 electrons go into the 2 ${orb(s.pair)} orbitals, one in each, because those orbitals have the same energy. An even count can still leave electrons unpaired.`,
      ask: '',
    },
    try2: '',
    answer: `${s.S} is paramagnetic: it has 2 unpaired electrons.`,
    picture: { kind: 'ring-unpaired', levels: [s.pair] },
  }
}

/** W-MO-39 `odd-can-be-paired`: G5.1 marks, the faded stepper's 0 (G5.1.count), and G5.2's two-way face. */
const card39: CardFn = (c) => {
  const s = slots(c.s)
  if (s.n % 2 !== 1) return null
  if (c.face === 'G5.1' || (c.face === 'G5.1.count' && c.level === undefined)) {
    return {
      id: 'W-MO-39',
      try1: {
        what: c.face === 'G5.1' ? 'No marks can\'t be right for an odd number of electrons.' : '0 can\'t be right for an odd number of electrons.',
        why: `${s.S} has ${count(s.n, 'valence electron')}. An odd number can't all be in pairs, so at least 1 is alone.`,
        ask: 'Look at each orbital. Which ones hold only 1 electron?',
      },
      try2: try2Unpaired(c),
      answer: answerUnpaired(c),
      picture: { kind: 'ring-diagram' },
    }
  }
  if (c.face === 'G5.2') {
    return {
      id: 'W-MO-39',
      try1: {
        what: `${s.S} has ${count(s.n, 'valence electron')}, an odd number.`, // W6 w6-words B3
        why: 'Electrons pair two at a time, so an odd number always leaves at least 1 without a partner, and a molecule or ion with only 1 unpaired electron is still paramagnetic.',
        ask: '',
      },
      try2: '',
      answer: `${s.S} is paramagnetic.`,
      picture: { kind: 'pair-up' },
    }
  }
  return null
}

/** W-MO-40 `terms-swapped`, G5.2. Also G5.2's fallback: the step's two-way answer for a pick with no idea. */
const card40: CardFn = (c) => {
  if (c.face !== 'G5.2') return null
  const s = slots(c.s)
  return {
    id: 'W-MO-40',
    try1: {
      what: s.U === 0
        ? `${s.S} has 0 unpaired electrons, and paramagnetic means at least 1.`
        : `${s.S} has ${count(s.U, 'unpaired electron')}, and diamagnetic means every electron is paired.`,
      why: 'A paramagnetic molecule has at least 1 unpaired electron, and a diamagnetic one has every electron paired.',
      ask: '',
    },
    try2: '',
    answer: `${s.S} is ${s.U === 0 ? 'diamagnetic' : 'paramagnetic'}.`,
    // W6 W-MO-40: kind 'magnet' is no card renderer's: it names the board's H7 magnet, which ui/panel.ts plays when
    // G5.2 settles (a wrong pick is handed over, so it settles too). Bond order 0 plays no magnet (BOND_ORDER_0_MAGNET).
    ...(fill(c.s).bondOrder > 0 ? { picture: { kind: 'magnet' } } : {}),
  }
}

/** W-MO-41 `top-level-electrons`, the number face (G5.1.count; its other home is practice QT8). */
const card41: CardFn = (c) => {
  if (c.face !== 'G5.1.count' || c.level !== undefined) return null
  const s = slots(c.s)
  if (s.top === null || s.U > 1) return null
  return {
    id: 'W-MO-41',
    try1: {
      what: `${s.t} is every electron in ${s.S}'s ${orb(s.top)} level.`,
      why: 'An unpaired electron is one alone in its orbital. Two electrons in one orbital are a pair, one up and one down.',
      ask: `Does any orbital on ${s.S}'s diagram hold only 1 electron?`,
    },
    try2: `From the bottom, ${s.S}'s orbitals hold ${orbitalList(c)}.`,
    answer: s.U === 0
      ? `Every electron on ${s.S}'s diagram has a partner in its orbital, so ${s.S} has 0 unpaired electrons.`
      : `${s.S} has 1 unpaired electron, alone in one ${orb(s.top)} orbital.`,
    picture: { kind: 'ring-level', levels: [s.top] },
  }
}

/** W-MO-73 `half-pair-marked` (G5.1 marks). */
const card73marks: CardFn = (c) => {
  if (c.face !== 'G5.1') return null
  const s = slots(c.s)
  const pair = (typeof c.facts?.level === 'string' ? (c.facts.level as LevelId) : null) ?? s.pair
  if (!pair) return null
  const p = orb(pair)
  return {
    id: 'W-MO-73',
    try1: {
      what: `You marked 1 of the ${p} electrons.`,
      why: `${p} is two orbitals at the same height. You marked the electron in one of them.`,
      ask: `How many electrons does each ${p} orbital hold?`,
    },
    try2: try2Unpaired(c),
    answer: answerUnpaired(c),
    picture: { kind: 'ring-pair', levels: [pair] },
  }
}

/** W-MO-73 `counted-levels` (the number face). */
const card73count: CardFn = (c) => {
  if (c.face !== 'G5.1.count' || c.level !== undefined) return null
  const s = slots(c.s)
  if (!s.pair) return null
  return {
    id: 'W-MO-73',
    try1: {
      what: `${given(c)} counts the ${orb(s.pair)} level once.`,
      why: 'Unpaired electrons are counted one electron at a time.',
      ask: `Go up ${s.S}'s diagram one orbital at a time. Which orbitals hold only 1 electron?`,
    },
    try2: try2Unpaired(c),
    answer: answerUnpaired(c),
    picture: { kind: 'ring-pair', levels: [s.pair] },
  }
}

/** W-MO-74 `paired-marked` (G5.1 marks): the lowest marked full orbital is named. */
const card74: CardFn = (c) => {
  if (c.face !== 'G5.1') return null
  const fromFacts = Array.isArray(c.facts?.keys) ? (c.facts.keys as readonly string[]) : []
  const b = board(c)
  const key = (fromFacts[0] as OrbitalKey | undefined) ?? c.marks?.map((m) => m.key).find((k) => (b[k]?.length ?? 0) === 2)
  if (!key) return null
  const level = levelOfOrbital(key)
  const o = orb(level)
  return {
    id: 'W-MO-74',
    try1: {
      what: level.startsWith('pi') ? `The 2 electrons in the ${o} orbital you marked share that orbital.` : `${o}'s 2 electrons share an orbital.`,
      why: 'Two electrons in one orbital have opposite spins and count as a pair.',
      ask: `Unmark ${o}'s electrons. Does any orbital hold only 1?`,
    },
    try2: try2Unpaired(c),
    answer: answerUnpaired(c),
    picture: { kind: 'ring-level', levels: [level] },
  }
}

/** W-MO-95, G5.1 marks and the number face. The per-level steppers (c.level set, MO-L5's faded G5 on H2^+) have no
 *  line in coach-draft.md; their form below is NOT from the draft and waits on a words review. */
function fallback95(c: CoachCase): Card | null {
  const s = slots(c.s)
  const ask = 'Look at each orbital. Which ones, if any, hold only 1 electron?'
  if (c.face === 'G5.1') {
    return { id: 'W-MO-95', try1: { what: `Your marks don't match ${s.S}'s unpaired electrons.`, why: rule95, ask }, try2: try2Unpaired(c), answer: answerUnpaired(c) }
  }
  if (c.face !== 'G5.1.count') return null
  if (c.level !== undefined) {
    // [not in coach-draft.md] per-level stepper form
    const o = orb(c.level)
    const t = fill(c.s).tally.find((x) => x.level === c.level)?.n ?? 0
    const lines = c.level.startsWith('pi') ? '2 lines' : 'line'
    return {
      id: 'W-MO-95',
      // learning review r2 m3: an answer below the level's count missed arrows (one π line counted), so its why names every
      // arrow; an answer above it keeps the room why (the student assumed a full level)
      try1: { what: `${s.S}'s ${o} level doesn't hold ${count(Number(c.given ?? 0), 'electron')}.`, why: Number(c.given ?? 0) < t ? `Count every arrow on ${o}'s ${lines}.` : 'A level holds only the electrons drawn on it, which can be fewer than it has room for.', ask: `How many arrows sit on ${o}'s ${c.level.startsWith('pi') ? 'lines' : 'line'}?` },
      // learning review r2 m2: a π level has 2 lines
      try2: `Each arrow on ${o}'s ${lines} is 1 electron. A line with one arrow holds 1 electron, and a line with an up and a down arrow holds 2.`,
      answer: `${s.S}'s ${o} level holds ${count(t, 'electron')}.`,
    }
  }
  return {
    id: 'W-MO-95',
    try1: { what: `${s.S} doesn't have ${count(Number(c.given ?? 0), 'unpaired electron')}.`, why: rule95, ask },
    try2: try2Unpaired(c),
    answer: answerUnpaired(c),
  }
}

// ---------------------------------------------------------------------------------------------
// the tables

const CARDS_K4K7: Record<string, CardFn> = {
  // K4
  'not-halved@G4.3': card27,
  'antibonding-ignored@G4.3': card28,
  'antibonding-ignored@G4.2': card28,
  'low-star-bonding@G4.1': card29,
  'low-star-bonding@G4.2': card29,
  'low-star-bonding@G4.3': card29,
  'antibonding-added@G4.1': card30,
  'antibonding-added@G4.2': card30,
  'rounded@G4.3': card31,
  'pi-node-antibonding@G4.1': card76,
  'sort-swapped@G4.1': card77sort,
  'tallies-swapped@G4.2': card77tallies,
  'levels-not-electrons@G4.2': card78,
  'levels-not-electrons@G4.3': card78,
  'antibonding-not-all-full@G4.4': card32yes,
  'any-antibonding-breaks@G4.4': card32no71,
  'bonding-is-enough@G4.4': card33,
  // K7
  'even-means-paired@G5.1': card37or38,
  'even-means-paired@G5.2': card38two,
  'odd-can-be-paired@G5.1': card39,
  'odd-can-be-paired@G5.1.count': card39,
  'odd-can-be-paired@G5.2': card39,
  'terms-swapped@G5.2': card40,
  'top-level-electrons@G5.1.count': card41,
  'half-pair-marked@G5.1': card73marks,
  'counted-levels@G5.1.count': card73count,
  'paired-marked@G5.1': card74,
}

const g43: CardFn = (c) => (c.face === 'G4.3' ? fallback94g43(c) : null)
const COLLISIONS_K4K7: Collision[] = [
  { face: 'G4.3', ideas: ['not-halved', 'antibonding-ignored'], fn: g43 },
  { face: 'G4.3', ideas: ['not-halved', 'antibonding-added'], fn: g43 },
  { face: 'G4.3', ideas: ['low-star-bonding', 'antibonding-added'], fn: g43 },
  // O2, N2^2−, F2^2+ = 4 (27, 28, 29): the 27 + 28 row's try 1, the "= 4" row's try 2
  { face: 'G4.3', ideas: ['not-halved', 'antibonding-ignored', 'low-star-bonding'], fn: g43 },
]

const FALLBACKS_K4K7: Partial<Record<Face, CardFn>> = {
  'G4.2': (c) => fallback94g42(c),
  'G4.3': g43,
  'G5.1': fallback95,
  'G5.1.count': fallback95,
  // G5.2 with no idea (a para pick on a 0-unpaired species without the right count on screen): W-MO-40's two-way
  // answer, which steps-g4-g7.md §5.2 names for "Picked para with 0 unpaired"
  'G5.2': card40,
}
return { cards: CARDS_K4K7, collisions: COLLISIONS_K4K7, fallbacks: FALLBACKS_K4K7 }
})()

// =============================================================================================
// Coach card table k6k10 (W4b, M-GUIDED). See coach.ts.
// K6 which diagram (G2), K8 ions (G3c, the G3 faces of W-MO-44 and 72, the G7 faces of W-MO-42 and 43), K9 the
// configuration (G6), K10 comparing a series (G7), with the fallbacks W-MO-93 (G3c move form), 96 and 97 and the
// G6 and G7 collision cards. Text: plan/words/coach-draft.md part 2 with Changes r1 and r2 applied.
const T_K6K10 = ((): { cards: Record<string, CardFn>; collisions: Collision[]; fallbacks: Partial<Record<Face, CardFn>> } => {
// ---------------------------------------------------------------------------------------------
// shared pieces

const e = (k: number) => (k === 1 ? 'electron' : 'electrons')
const neutral = (s: MoSpecies): MoSpecies => ({ atoms: [s.atoms[0], s.atoms[1]], charge: 0 })
const boOf = (s: MoSpecies) => fill(s).bondOrder
const nOf = (s: MoSpecies) => fill(s).electrons
const isStar = (l: LevelId) => l.endsWith('-star')
const capacity = (l: LevelId) => (l.startsWith('pi') ? 4 : 2)
const ALL_LEVELS: readonly LevelId[] = ['sigma1s', 'sigma1s-star', 'sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p', 'pi2p-star', 'sigma2p-star']
const isLevel = (l: string): l is LevelId => (ALL_LEVELS as readonly string[]).includes(l)
/** A level's name, or the chip's own text for an atomic chip ('2p'). */
const nameOf = (l: string) => (isLevel(l) ? orb(l) : l)
const WORD: Record<number, string> = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six' }
function ordinal(n: number): string {
  const t = n % 100
  if (t >= 11 && t <= 13) return `${n}th`
  return `${n}${n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'}`
}
function card(id: string, try1: Lines, try2: string, answer: string, extra?: Partial<Pick<Card, 'answerExtra' | 'picture'>>): Card {
  return { id, try1, try2, answer, ...extra }
}

/** Electrons per level of a species' right fill. */
function tallyOf(s: MoSpecies): Map<LevelId, number> {
  return new Map(fill(s).tally.map((t) => [t.level, t.n] as const))
}
/** Electrons per level of a board. */
function boardCounts(b: Fill): Map<LevelId, number> {
  const m = new Map<LevelId, number>()
  for (const [k, spins] of Object.entries(b)) {
    if (!spins || spins.length === 0) continue
    const l = levelOfOrbital(k as OrbitalKey)
    m.set(l, (m.get(l) ?? 0) + spins.length)
  }
  return m
}
/** Each level of a board bottom up with its electrons per orbital (a π level as "2 and 1"). */
function rows(b: Fill, s: MoSpecies): { level: LevelId; per: number[]; n: number }[] {
  return levelsOf(orderFor(s)).map((l) => {
    const per = l.orbitals.map((k) => b[k]?.length ?? 0)
    return { level: l.level, per, n: per.reduce((x, y) => x + y, 0) }
  })
}
/** The student's board bottom up to its highest level with electrons: 'σ2s has 2, σ*2s has 2, π2p has 2 and 1'
 *  (W-MO-93 try 2's form, as coach-k0k3.ts writes it). */
function hasList(b: Fill, s: MoSpecies): string {
  const rs = rows(b, s)
  const top = rs.map((r) => r.n > 0).lastIndexOf(true)
  return rs.slice(0, top + 1).map((r) => `${orb(r.level)} has ${r.per.join(' and ')}`).join(', ')
}
/** {list} of "From the bottom, {P}'s orbitals hold {list}.": 'σ2s 2, σ*2s 2, π2p 2 and 2' (W-MO-41's form, as
 *  coach-k4k7.ts writes it). */
function holdList(b: Fill, s: MoSpecies): string {
  return rows(b, s).filter((r) => r.n > 0).map((r) => `${orb(r.level)} ${r.per.join(' and ')}`).join(', ')
}
/** A board line with its period, or nothing when the board is empty. */
const boardLine = (t: string) => (t ? ` ${t}.` : '')
/** The levels whose electrons differ between two species' right fills, bottom up on `to`'s diagram. */
function changed(from: MoSpecies, to: MoSpecies): LevelId[] {
  const a = tallyOf(from)
  const b = tallyOf(to)
  return levelsOf(orderFor(to)).map((l) => l.level).filter((l) => (a.get(l) ?? 0) !== (b.get(l) ?? 0))
}
/** Levels where `more` holds more electrons than `less`. */
function extraLevels(more: MoSpecies, less: MoSpecies): LevelId[] {
  const a = tallyOf(more)
  const b = tallyOf(less)
  return levelsOf(orderFor(more)).map((l) => l.level).filter((l) => (a.get(l) ?? 0) > (b.get(l) ?? 0))
}
/** A configuration in the draft's notation: '(σ2s)^2(σ*2s)^2(π2p)^4'. */
const confText = (terms: readonly { level: string; count: number | null }[]) => terms.map((t) => `(${nameOf(t.level)})^${t.count ?? 0}`).join('')
const rightConf = (s: MoSpecies) => confText(fill(s).config)

// ---------------------------------------------------------------------------------------------
// K6 which diagram (G2)

const G2_MIXED = (S: string) => `${S} uses the diagram with π2p below σ2p. From Li2 to N2, π2p sits below σ2p.`
const G2_MIXED_EXTRA = 'In Li2 through N2, the 2s and 2p orbitals mix, which pushes σ2p up above the two π2p orbitals. From O2 on they mix less, and σ2p sits below π2p.'
const G2_UNMIXED = (S: string) => `${S} uses the diagram with σ2p below π2p. From O2 to Ne2, σ2p sits below π2p.`
const G2_PICTURE = { kind: 'g2-mini-cross' }

/** W-MO-34 `sigma-below-pi`, G2 face: B2, C2, N2 picked σ2p below π2p. */
const w34g2: CardFn = (c) => {
  if (c.face !== 'G2' || c.s.charge !== 0 || orderFor(c.s) !== 'mixed' || c.given !== 'unmixed') return null
  const S = formula(c.s)
  return card(
    'W-MO-34',
    {
      what: "That's the diagram with σ2p below π2p.",
      why: 'Which of the two period 2 orders a molecule uses depends on its element.',
      ask: 'Which period 2 element is the first one to use σ2p below π2p?',
    },
    G2_MIXED(S),
    G2_MIXED(S),
    { answerExtra: G2_MIXED_EXTRA, picture: G2_PICTURE },
  )
}
/** W-MO-35 `mixed-everywhere`, G2 face: O2, F2, Ne2 picked π2p below σ2p. */
const w35g2: CardFn = (c) => {
  if (c.face !== 'G2' || c.s.charge !== 0 || orderFor(c.s) !== 'unmixed' || c.given !== 'mixed') return null
  const S = formula(c.s)
  return card(
    'W-MO-35',
    {
      what: "That's the diagram with π2p below σ2p.",
      why: 'Which of the two period 2 orders a molecule uses depends on its element.',
      ask: 'Which period 2 element is the last one to use π2p below σ2p?',
    },
    G2_UNMIXED(S),
    G2_UNMIXED(S),
    { picture: G2_PICTURE },
  )
}
/** W-MO-34 and 35, G3 face (local check): one 2p level holds electrons while the lower one has room. */
function orderG3(id: 'W-MO-34' | 'W-MO-35'): CardFn {
  return (c) => {
    if (c.face !== 'G3' || !c.board) return null
    const order = orderFor(c.s)
    const m = boardCounts(c.board)
    const sig = m.get('sigma2p') ?? 0
    const pi = m.get('pi2p') ?? 0
    const S = formula(c.s)
    if (id === 'W-MO-34') {
      if (order !== 'mixed' || sig === 0 || pi >= 4) return null
      return card(
        id,
        { what: 'σ2p has electrons while π2p still has room.', why: 'Electrons fill the lower of σ2p and π2p first.', ask: `Which of σ2p and π2p sits lower on ${S}'s diagram?` },
        `${hasList(c.board, c.s)}. Where should one of σ2p's electrons go?`,
        '',
        { picture: { kind: 'ring-level', levels: ['pi2p', 'sigma2p'] } },
      )
    }
    if (order !== 'unmixed' || pi === 0 || sig >= 2) return null
    return card(
      id,
      { what: 'π2p has electrons while σ2p still has room.', why: 'Electrons fill the lower of σ2p and π2p first.', ask: `Which of σ2p and π2p sits lower on ${S}'s diagram?` },
      `${hasList(c.board, c.s)}. Where should one of π2p's electrons go?`,
      '',
      { picture: { kind: 'ring-level', levels: ['sigma2p', 'pi2p'] } },
    )
  }
}
/** W-MO-36 (a) `order-by-electron-count` and (b) `charge-changes-order`, G2: an ion put on the other period 2 order. */
const w36: CardFn = (c) => {
  if (c.face !== 'G2' || c.s.charge === 0) return null
  const order = orderFor(c.s)
  if (order === '1s' || c.given === order || c.given === '1s' || c.given === undefined) return null
  const sl = slots(c.s)
  const S = sl.S
  const P = sl.X2
  const answer = `${S} is made of 2 ${sl.element} atoms, so it uses ${P}'s diagram: ${sl.order}.`
  const iso = isoelectronicNeutral(c.s)
  if (iso !== null && iso.atoms[0] !== 'H' && iso.atoms[0] !== 'He' && orderFor(iso) === c.given) {
    const N = formula(iso)
    return card(
      'W-MO-36',
      {
        what: `That's the diagram ${N} uses. ${S} has ${sl.n} electrons, the same as ${N}.`,
        why: "An ion keeps the diagram of the element it's made of. The charge only changes how many electrons go on it.",
        ask: `Which element is ${S} made of?`,
      },
      answer,
      answer,
      { picture: G2_PICTURE },
    )
  }
  if (sl.n <= 4) return null
  return card(
    'W-MO-36',
    {
      what: `${S} is still made of 2 ${sl.element} atoms.`,
      why: 'A charge adds or takes away electrons. The order depends on which element the atoms are.',
      ask: `Which diagram does ${P} use?`,
    },
    answer,
    answer,
    { picture: { kind: sl.anion ? 'g2-parent-extra-balls' : 'g2-parent-dim-top', levels: sl.top ? [sl.top] : [] } },
  )
}
/** W-MO-92 (a) `one-s-on-period-2` (three-way G2 and the two-way G2.two) and (b) `period-2-order-for-1s`. */
const w92: CardFn = (c) => {
  const sl = slots(c.s)
  const S = sl.S
  if (c.face === 'G2.two') {
    if (sl.period !== 2 || c.given !== '1s') return null
    const el = c.s.atoms[0]
    const why =
      el === 'Li'
        ? "Lithium's valence electron is in 2s, in the second shell. The 1s diagram has only σ1s and σ*1s."
        : el === 'Be'
          ? "Beryllium's 2 valence electrons are in 2s, in the second shell. The 1s diagram has only σ1s and σ*1s."
          : `${sl.Element}'s valence electrons are in 2s and 2p, so ${S}'s diagram is made from 2s and 2p orbitals. The 1s diagram has only σ1s and σ*1s.`
    const answer = `${S} uses the period 2 diagram, made from 2s and 2p orbitals.`
    return card('W-MO-92', { what: "That's the 1s diagram, the one for H2 and He2.", why, ask: '' }, answer, answer, { picture: G2_PICTURE })
  }
  if (c.face !== 'G2') return null
  if (sl.period === 2) {
    if (c.given !== '1s' || sl.n <= 4) return null
    const answer = orderFor(c.s) === 'mixed' ? G2_MIXED(S) : G2_UNMIXED(S)
    return card(
      'W-MO-92',
      {
        what: "That's the 1s diagram, the one for H2 and He2.",
        why: `${sl.Element}'s valence electrons are in 2s and 2p, so ${S}'s diagram is made from 2s and 2p orbitals. The 1s diagram has only σ1s and σ*1s.`,
        ask: `Of the two period 2 orders, which one does ${sl.element} use?`,
      },
      answer,
      answer,
      { picture: G2_PICTURE },
    )
  }
  if (c.given !== 'mixed' && c.given !== 'unmixed') return null
  const answer = `${S} uses the 1s diagram.`
  return card(
    'W-MO-92',
    {
      what: "That's a diagram made from 2s and 2p orbitals.",
      why: "A molecule's diagram is made from the orbitals that hold its atoms' valence electrons.",
      ask: `Which orbital holds a ${sl.element} atom's ${e(sl.v)}?`,
    },
    answer,
    answer,
    { picture: G2_PICTURE },
  )
}

// ---------------------------------------------------------------------------------------------
// K8 ions (G3c, and the G3 faces of W-MO-44 and 72)

const G3_RULE = 'Electrons go into the lowest orbital with room, 2 per orbital, and one per orbital at the same height before any pair.'
const G3C_RULE = 'A removed electron comes off the highest orbital that has electrons. An added electron goes into the lowest orbital with room.'

/** The parent ({P}), the change's size and the level(s) the right change uses. */
function change(c: CoachCase): { P: MoSpecies; k: number; levels: LevelId[]; cation: boolean } | null {
  const P = c.parent ?? neutral(c.s)
  const k = Math.abs(nOf(c.s) - nOf(P))
  if (k === 0) return null
  const levels = changed(P, c.s)
  if (levels.length === 0) return null
  return { P, k, levels, cation: nOf(c.s) < nOf(P) }
}
/** The board before the student's move: the board after it with the moved electron put back (or taken off). */
function boardBefore(c: CoachCase, P: MoSpecies, cation: boolean): Fill {
  if (!c.board || !c.level) return fill(P).fill
  const b: Partial<Record<OrbitalKey, readonly ('up' | 'down')[]>> = { ...c.board }
  const level = levelsOf(orderFor(P)).find((l) => l.level === c.level)
  if (!level) return fill(P).fill
  const n = (k: OrbitalKey) => b[k]?.length ?? 0
  if (cation) {
    const k = [...level.orbitals].sort((x, y) => n(x) - n(y))[0]!
    if (n(k) < 2) b[k] = [...(b[k] ?? []), n(k) === 0 ? 'up' : 'down']
  } else {
    const k = [...level.orbitals].sort((x, y) => n(y) - n(x))[0]!
    if (n(k) > 0) b[k] = b[k]!.slice(0, -1)
  }
  return b
}

/** W-MO-42 `more-electrons-stronger`, G3c `dir`: the electron left (or went into) an antibonding orbital. */
const DIR_42 = (S: string, P: string, k: number, o: string, cation: boolean) =>
  cation
    ? `${S}'s bond order goes up from ${P}'s: the ${e(k)} left ${o}, an antibonding orbital, so fewer electrons cancel the bonding ones.`
    : `${S}'s bond order goes down from ${P}'s: the new ${e(k)} went into ${o}, an antibonding orbital, so more electrons cancel the bonding ones.`
/** W-MO-43 `removing-strengthens`, G3c `dir` answer: the electron left (or went into) a bonding orbital. */
const DIR_43 = (S: string, P: string, k: number, o: string, cation: boolean) =>
  cation
    ? `${S}'s bond order goes down from ${P}'s: ${o} is a bonding orbital, so ${S} has ${k} fewer bonding ${e(k)}. Losing an electron raises the bond order only when that electron was antibonding, as in O2^+.`
    : `${S}'s bond order goes up from ${P}'s: ${o} is a bonding orbital, so the added ${k === 1 ? 'electron raises' : 'electrons raise'} the bond order. An added electron lowers the bond order only when it goes into an antibonding orbital, as in O2^−.`

const w42dir: CardFn = (c) => {
  if (c.face !== 'G3c.dir') return null
  const ch = change(c)
  if (!ch || !ch.levels.every(isStar)) return null
  const S = formula(c.s)
  const P = formula(ch.P)
  const o = list(ch.levels.map(orb))
  const { k, cation } = ch
  return card(
    'W-MO-42',
    cation
      ? {
          what: `${S} has ${k} fewer ${e(k)} than ${P}.`,
          why: `The bond order depends on bonding minus antibonding electrons, so what matters is which kind of orbital the ${e(k)} left.`,
          ask: `Is ${o}, where ${k === 1 ? 'that electron' : 'those electrons'} came from, a bonding or an antibonding orbital?`,
        }
      : {
          what: `${S} has ${k} more ${e(k)} than ${P}.`,
          why: `The bond order depends on bonding minus antibonding electrons, so what matters is which kind of orbital the new ${k === 1 ? 'electron goes' : 'electrons go'} into.`,
          ask: `Is ${o}, where ${k === 1 ? 'that electron' : 'those electrons'} went, a bonding or an antibonding orbital?`,
        },
    DIR_42(S, P, k, o, cation),
    DIR_42(S, P, k, o, cation),
  )
}
const w43dir: CardFn = (c) => {
  if (c.face !== 'G3c.dir') return null
  const ch = change(c)
  if (!ch || ch.levels.some(isStar)) return null
  const S = formula(c.s)
  const P = formula(ch.P)
  const o = list(ch.levels.map(orb))
  const { k, cation } = ch
  return card(
    'W-MO-43',
    {
      what: cation ? `${S}'s ${k === 1 ? 'electron came' : 'electrons came'} off ${o}.` : `${S}'s ${k} extra ${e(k)} went into ${o}.`,
      why: cation
        ? `The bond order depends on bonding minus antibonding electrons, so what matters is which kind of orbital the ${e(k)} left.`
        : `The bond order depends on bonding minus antibonding electrons, so what matters is which kind of orbital the new ${e(k)} went into.`,
      ask: `Is ${o} a bonding or an antibonding orbital?`,
    },
    DIR_43(S, P, k, o, cation),
    DIR_43(S, P, k, o, cation),
  )
}
/** W-MO-75 `one-changes-nothing`, G3c `dir`: "Stays the same". */
const w75: CardFn = (c) => {
  if (c.face !== 'G3c.dir') return null
  const ch = change(c)
  if (!ch) return null
  const S = formula(c.s)
  const P = formula(ch.P)
  const o = list(ch.levels.map(orb))
  const { k, cation } = ch
  const moved = `${k === 1 ? 'electron' : 'electrons'} ${cation ? 'came off' : 'went into'}`
  const ans = ch.levels.every(isStar) ? DIR_42(S, P, k, o, cation) : ch.levels.some(isStar) ? null : DIR_43(S, P, k, o, cation)
  if (ans === null) return null
  return card(
    'W-MO-75',
    {
      what: `'Stays the same' would mean ${S} and ${P} have the same bond order.`,
      why: 'Each electron added or taken away changes the bonding count or the antibonding count by 1, so the bond order changes.',
      ask: `${S}'s ${moved} ${o}. Is ${o} a bonding or an antibonding orbital?`,
    },
    ans,
    ans,
    { picture: { kind: 'none' } },
  )
}

/** W-MO-44 `gap-at-bottom`: G3c move face (the student's take-away level below the top) and G3 face (whole board). */
const w44: CardFn = (c) => {
  const S = formula(c.s)
  if (c.face === 'G3c.move') {
    const ch = change(c)
    if (!ch || !ch.cation || !c.level) return null
    const P = formula(ch.P)
    const nFamily = c.s.atoms[0] === 'N'
    return card(
      'W-MO-44',
      {
        what: `The electron you took is from ${orb(c.level)}.`,
        why: 'A removed electron comes off the highest orbital that has electrons.',
        ask: `Which orbital on ${P}'s diagram is the highest one with electrons in it?`,
      },
      nFamily
        ? "On N2's diagram σ2p sits above π2p, and the electron comes off the highest orbital that still has electrons."
        : `From the bottom, ${P}'s orbitals hold ${holdList(boardBefore(c, ch.P, true), ch.P)}.`,
      '',
      { picture: { kind: 'ring-emptied', levels: [c.level], answerOnly: ch.levels } },
    )
  }
  if (c.face !== 'G3' || !c.board || c.s.charge <= 0) return null
  const P = neutral(c.s)
  const order = orderFor(c.s)
  const parent = tallyOf(P)
  const board = boardCounts(c.board)
  const gaps = levelsOf(order).map((l) => l.level).filter((l) => (board.get(l) ?? 0) < (parent.get(l) ?? 0) && !changed(P, c.s).includes(l))
  if (gaps.length === 0) return null
  const k = c.s.charge
  const lowest = gaps.length === 1 && (gaps[0] === 'sigma2s' || gaps[0] === 'sigma1s')
  const n = nOf(c.s)
  return card(
    'W-MO-44',
    {
      what: `The missing ${k === 1 ? 'electron is' : 'electrons are'} from ${list(gaps.map(orb))}${lowest ? ', the lowest orbital' : ''}.`,
      why: `${S}'s ${n} electrons fill the diagram lowest orbital first, as in every molecule and ion, so the missing ${k === 1 ? 'electron is the one' : 'electrons are the ones'} that would go in last, at the top.`,
      ask: `Fill ${S}'s diagram from the bottom: which orbital gets the ${ordinal(n)} electron?`,
    },
    `${G3_RULE}${boardLine(hasList(c.board, c.s))}`,
    '',
    { picture: { kind: 'ring-level', levels: gaps } },
  )
}

/** W-MO-72 `added-too-high`: G3c move face and G3 face. */
const w72: CardFn = (c) => {
  let level: LevelId | undefined
  let P: MoSpecies
  if (c.face === 'G3c.move') {
    const ch = change(c)
    if (!ch || ch.cation || !c.level) return null
    level = c.level
    P = ch.P
  } else if (c.face === 'G3') {
    if (!c.board || c.s.charge >= 0) return null
    P = neutral(c.s)
    const right = tallyOf(c.s)
    const board = boardCounts(c.board)
    const order = orderFor(c.s)
    const ls = levelsOf(order).map((l) => l.level)
    const top = Math.max(...ls.map((l, i) => ((right.get(l) ?? 0) > 0 ? i : -1)))
    level = [...ls].reverse().find((l) => ls.indexOf(l) > top && (board.get(l) ?? 0) > 0)
  } else return null
  if (!level) return null
  const Pf = formula(P)
  const piStar = tallyOf(P).get('pi2p-star') ?? 0
  const variant = piStar > 0 && piStar < 4
  const try1: Lines = variant
    ? {
        what: `The extra electron is in ${orb(level)}.`,
        why: 'An added electron goes where any electron goes: into the lowest orbital that still has room.',
        ask: `Going up ${Pf}'s diagram from the bottom, which is the first orbital that isn't full?`,
      }
    : {
        what: `The extra electron is in ${orb(level)}${level === 'sigma2p-star' ? `, the top orbital on ${Pf}'s diagram` : ''}.`,
        why: 'An added electron goes where any electron goes: into the lowest orbital that still has room.',
        ask: `Going up from the bottom of ${Pf}'s diagram, which is the first orbital with room?`,
      }
  const board = hasList(c.board ?? fill(P).fill, c.s)
  const try2 = `${c.face === 'G3' ? G3_RULE : G3C_RULE}${boardLine(board)}`
  return card('W-MO-72', try1, try2, '', { picture: { kind: 'ring-climb', levels: [levelsOf(orderFor(c.s))[0]!.level, level] } })
}

/** G3c move fallback: W-MO-93 with its G3c why. */
const w93move: CardFn = (c) => {
  if (c.face !== 'G3c.move') return null
  const sl = slots(c.s)
  const board = hasList(c.board ?? fill(c.parent ?? neutral(c.s)).fill, c.s)
  return card(
    'W-MO-93',
    {
      what: `The diagram doesn't match ${sl.S}'s ${sl.n} ${e(sl.n)} yet.`,
      why: G3C_RULE,
      ask: 'Start at the bottom: is every level full before any level above it has electrons?',
    },
    `${G3C_RULE}${boardLine(board)}`,
    '',
  )
}
/** G3c `dir` with the move's idea in the list too: the direction's own card. */
const dirRoute: CardFn = (c) => {
  if (c.face !== 'G3c.dir') return null
  for (const [i, fn] of [['one-changes-nothing', w75], ['more-electrons-stronger', w42dir], ['removing-strengthens', w43dir]] as const) {
    if (c.ideas.includes(i)) {
      const got = fn(c)
      if (got) return got
    }
  }
  return null
}

// ---------------------------------------------------------------------------------------------
// K9 the configuration (G6)

type Term = { level: string; count: number | null }
const G6_TRY2_RULE = 'Lowest level first, orbitals with electrons only, each with its electron count.'
const g6Try2 = (s: MoSpecies) => `${G6_TRY2_RULE} ${list(fill(s).tally.filter((t) => t.n > 0).map((t) => `${orb(t.level)} has ${t.n}`))}.`
const g6Answer = (s: MoSpecies) => `${formula(s)} is ${rightConf(s)}.`
const termsOf = (c: CoachCase): readonly Term[] => c.terms ?? []
const sumOf = (t: readonly Term[]) => t.reduce((a, x) => a + (x.count ?? 0), 0)

/** W-MO-45 `other-order-config`. */
const w45: CardFn = (c) => {
  if (c.face !== 'G6') return null
  const order = orderFor(c.s)
  if (order === '1s') return null
  const t = termsOf(c)
  const has = (l: LevelId) => t.some((x) => x.level === l && (x.count ?? 0) > 0)
  const S = formula(c.s)
  let what: string
  if (order === 'mixed') what = has('pi2p') ? 'That lists σ2p before π2p, the order for O2 to Ne2.' : 'That puts electrons in σ2p and none in π2p, the way the order for O2 to Ne2 fills.'
  else what = 'That lists π2p before σ2p, the order for Li2 to N2.'
  return card(
    'W-MO-45',
    { what, why: `A configuration lists the orbitals from the bottom of ${S}'s diagram up.`, ask: `Reading ${S}'s diagram from the bottom, which comes first: π2p or σ2p?` },
    g6Try2(c.s),
    g6Answer(c.s),
    { picture: { kind: 'ring-level', levels: ['pi2p', 'sigma2p'] } },
  )
}
/** The π term the student wrote per orbital, with the student's count and the right total. */
function perOrbitalTerm(c: CoachCase): { level: LevelId; k: number; t: number } | null {
  const right = tallyOf(c.s)
  for (const x of termsOf(c)) {
    if (!isLevel(x.level) || !x.level.startsWith('pi') || x.count === null) continue
    const r = right.get(x.level) ?? 0
    if (r >= 2 && x.count !== r && (x.count === Math.ceil(r / 2) || x.count === Math.floor(r / 2))) return { level: x.level, k: x.count, t: r }
  }
  return null
}
/** W-MO-46 `per-orbital-count`. */
const w46: CardFn = (c) => {
  if (c.face !== 'G6') return null
  const p = perOrbitalTerm(c)
  if (!p) return null
  const L = orb(p.level)
  const S = formula(c.s)
  return card(
    'W-MO-46',
    {
      what: `(${L})^${p.k} gives ${p.k} ${e(p.k)} to the whole ${L} level.`,
      why: `The superscript is the total for the level, and ${L} is 2 orbitals at the same height.`,
      ask: `How many electrons are in the ${L} level in all?`,
    },
    g6Try2(c.s),
    `${S}'s ${L} level holds ${p.t}, so that piece is (${L})^${p.t}.`,
    { picture: { kind: 'ring-pair', levels: [p.level], answerOnly: [p.level] } },
  )
}
/** W-MO-47 `atom-config` (unreachable today; the draft gives O2's lines only). */
const w47: CardFn = (c) => {
  if (c.face !== 'G6' || c.s.atoms[0] !== 'O' || c.s.charge !== 0) return null
  return card(
    'W-MO-47',
    {
      what: '1s^2 2s^2 2p^4 is the configuration of one oxygen atom.',
      why: "O2's configuration lists the molecule's orbitals, from σ2s up, with how many electrons each holds.",
      ask: "How many electrons are in σ2s, the bottom of O2's diagram?",
    },
    g6Try2(c.s),
    'O2 is (σ2s)^2(σ*2s)^2(σ2p)^2(π2p)^4(π*2p)^2.',
  )
}
/** W-MO-81 `capacity-superscript`. */
const w81: CardFn = (c) => {
  if (c.face !== 'G6') return null
  const right = tallyOf(c.s)
  const hit = termsOf(c).find((x) => isLevel(x.level) && x.count === capacity(x.level) && (right.get(x.level) ?? 0) < x.count)
  if (!hit || !isLevel(hit.level)) return null
  const L = orb(hit.level)
  return card(
    'W-MO-81',
    {
      what: `(${L})^${hit.count} is how many electrons ${L} can hold.`,
      why: 'The superscript is how many electrons are there now.',
      ask: `How many electrons are in ${L} on this diagram?`,
    },
    g6Try2(c.s),
    g6Answer(c.s),
    { picture: { kind: hit.level.startsWith('pi') ? 'ring-pair' : 'ring-level', levels: [hit.level], answerOnly: [hit.level] } },
  )
}
/** W-MO-82 `star-before-partner`. */
const w82: CardFn = (c) => {
  if (c.face !== 'G6') return null
  const t = termsOf(c)
  for (let i = 0; i < t.length; i++) {
    const l = t[i]!.level
    if (!isLevel(l) || !isStar(l)) continue
    const partner = l.replace(/-star$/, '') as LevelId
    const j = t.findIndex((x) => x.level === partner)
    if (j > i) {
      return card(
        'W-MO-82',
        {
          what: `Your configuration puts ${orb(l)} before ${orb(partner)}.`,
          why: 'The configuration goes from the lowest level up.',
          ask: `On ${formula(c.s)}'s diagram, which sits lower: ${orb(partner)} or ${orb(l)}?`,
        },
        g6Try2(c.s),
        g6Answer(c.s),
        { picture: { kind: 'ring-level', levels: [partner, l] } },
      )
    }
  }
  return null
}
/** {S2}: the species whose count the student's configuration holds (the parent, or the ion of the other charge). */
function wrongTotalSpecies(c: CoachCase): MoSpecies | null {
  const sum = sumOf(termsOf(c))
  const sl = slots(c.s)
  if (sl.k === 0) return null
  if (sum === 2 * sl.v) return neutral(c.s)
  if (sum === 2 * sl.v + c.s.charge) return { atoms: [c.s.atoms[0], c.s.atoms[1]], charge: -c.s.charge }
  return null
}
/** New card: `config-of-wrong-total` alone. */
const wrongTotal: CardFn = (c) => {
  if (c.face !== 'G6') return null
  const S2 = wrongTotalSpecies(c)
  if (!S2) return null
  const sl = slots(c.s)
  return card(
    'config-of-wrong-total',
    {
      what: `That's the configuration for ${sumOf(termsOf(c))} ${e(sumOf(termsOf(c)))}, the count for ${formula(S2)}.`,
      why: `${sl.S} has ${sl.n} valence electrons, because the ${sl.q} charge ${sl.addsTakes} ${sl.k}.`,
      ask: `Which orbital on ${sl.S}'s diagram ${sl.anion ? 'gets the last electron' : 'is the highest with electrons'}?`,
    },
    g6Try2(c.s),
    g6Answer(c.s),
    { picture: { kind: 'ring-level', levels: sl.top ? [sl.top] : [] } },
  )
}
/** New collision: `config-of-wrong-total` + `per-orbital-count` (O2^2−, O2^−). */
const g6Collision: CardFn = (c) => {
  if (c.face !== 'G6') return null
  const S2 = wrongTotalSpecies(c)
  if (!S2 || !tallyOf(c.s).has('pi2p-star')) return null
  const sl = slots(c.s)
  return card(
    'G6-collision',
    {
      what: `That's ${formula(S2)}'s configuration, for ${sumOf(termsOf(c))} ${e(sumOf(termsOf(c)))}.`,
      why: `${sl.S} has ${sl.n} valence electrons, and the superscript on π*2p counts the electrons in both π*2p orbitals together.`,
      ask: `How many electrons are in ${sl.S}'s two π*2p orbitals together?`,
    },
    g6Try2(c.s),
    g6Answer(c.s),
    { picture: { kind: 'ring-pair', levels: ['pi2p-star'], answerOnly: ['pi2p-star'] } },
  )
}
/** W-MO-96, G6 fallback: empty listed, left out, wrong total, generic. */
const w96: CardFn = (c) => {
  if (c.face !== 'G6') return null
  const t = termsOf(c)
  const sl = slots(c.s)
  const R = fill(c.s).config
  const onDiagram = levelsOf(orderFor(c.s)).map((l) => l.level)
  const sum = sumOf(t)
  const empty = t.find((x) => isLevel(x.level) && onDiagram.includes(x.level) && (x.count === 0 || !R.some((r) => r.level === x.level)))
  let try1: Lines
  if (empty) {
    const L = nameOf(empty.level)
    try1 = { what: `(${L}) is empty on this diagram.`, why: 'The configuration lists only the orbitals with electrons in them.', ask: `Take (${L}) out of the configuration.` }
  } else {
    const left = R.find((r) => !t.some((x) => x.level === r.level))
    if (left) {
      const L = orb(left.level)
      try1 = { what: `Your configuration leaves out ${L}.`, why: 'Every orbital with electrons goes in the configuration, antibonding ones too.', ask: `Where does ${L} go in the configuration?` }
    } else if (sum !== sl.n && t.length === R.length && t.every((x, i) => x.level === R[i]!.level)) {
      try1 = {
        what: `Your superscripts add to ${sum}, and ${sl.S} has ${sl.n} valence ${e(sl.n)}.`,
        why: 'Every electron on the diagram appears in exactly one superscript.',
        ask: 'Check each superscript against the electrons in its orbital.',
      }
    } else {
      try1 = {
        what: `That configuration has ${sum} ${e(sum)}, and ${sl.S} has ${sl.n}.`,
        why: 'A configuration lists each orbital with electrons, from the bottom of the diagram up, with its total as the superscript.',
        ask: `Start at the bottom of ${sl.S}'s diagram: what is the first piece?`,
      }
    }
  }
  return card('W-MO-96', try1, g6Try2(c.s), g6Answer(c.s))
}

// ---------------------------------------------------------------------------------------------
// K10 comparing a series (G7.1, G7.2)

type Part = NonNullable<CoachCase['part']>
const RULE: Record<Part, string> = {
  a: 'A higher bond order means a shorter bond.',
  b: 'A higher bond order means a stronger bond.',
  c: 'A higher bond order means a more stable molecule.',
  d: 'A higher bond order means a shorter bond.',
  d0: 'A higher bond order means a shorter bond.',
}
const RULE_ASK: Record<Part, string> = {
  a: 'Does a higher bond order make a bond shorter or longer?',
  b: 'Does a higher bond order make a bond stronger or weaker?',
  c: 'Does a higher bond order make a molecule more stable or less stable?',
  d: 'Does a higher bond order make a bond shorter or longer?',
  d0: 'Does a higher bond order make a bond shorter or longer?',
}
/** W6 (w6-chem F1): a G7.2 list that mixes elements. Bond order gives only the MO prediction of strength and
 *  stability there (CRC: Be2+ 196 kJ/mol beats Li2 105), so every line stating a member's result says so. */
const mixedList = (c: CoachCase): boolean => !!c.list && new Set(c.list.map((x) => x.atoms[0])).size > 1
/** The step's right lines (words-steps.ts w.g7-2.right.*), the answer WI 1.4 gives on the answer try. */
function rightLine(c: CoachCase, Y: readonly MoSpecies[]): string {
  const part = c.part!
  const S = formula(Y[0]!)
  const b = bo(boOf(Y[0]!))
  // W6 F1: the .mix rows of words-steps.ts
  if (mixedList(c) && part === 'b') return `A higher bond order means a stronger bond, so bond order predicts ${S}, with ${b}, has the strongest bond.`
  if (mixedList(c) && part === 'c') return `With the highest bond order, ${b}, bond order predicts ${S} is the most stable.`
  if (part === 'a') return `${S} has the highest bond order, ${b}, so it has the shortest bond.`
  // (W6 RD2: b opens with the rule, so a, b and c never start with the same words)
  if (part === 'b') return `A higher bond order means a stronger bond, so ${S}, with ${b}, has the strongest bond.`
  if (part === 'c') return `With the highest bond order, ${b}, ${S} is the most stable.`
  if (part === 'd0') return `${S} has the lowest bond order of the ones that bond, so it has the longest bond.`
  if (Y.length > 1) return `${list(Y.map(formula))} both have the lowest bond order, ${b}, so they tie for the longest bond.`
  return `${S} has the lowest bond order, ${b}, so it has the longest bond.`
}
/** The right card(s) for a part: a, b, c the highest bond order; d the lowest; d0 the lowest of the ones that bond. */
function rightCards(lst: readonly MoSpecies[], part: Part): MoSpecies[] {
  const pool = part === 'd0' ? lst.filter((s) => boOf(s) > 0) : [...lst]
  const bos = pool.map(boOf)
  const want = part === 'd' || part === 'd0' ? Math.min(...bos) : Math.max(...bos)
  return pool.filter((s) => boOf(s) === want)
}
type G7Case = { lst: readonly MoSpecies[]; X: MoSpecies; Y: MoSpecies[]; part: Part; pair: boolean }
function g7(c: CoachCase): G7Case | null {
  if (c.face !== 'G7.2' || !c.list || !c.part || typeof c.given !== 'string') return null
  const X = c.list.find((s) => moKey(s) === c.given)
  if (!X) return null
  const Y = rightCards(c.list, c.part)
  if (Y.length === 0 || Y.some((y) => moKey(y) === moKey(X))) return null
  return { lst: c.list, X, Y, part: c.part, pair: c.list.length === 2 }
}
const most = (lst: readonly MoSpecies[], f: (s: MoSpecies) => number) => Math.max(...lst.map(f))
const least = (lst: readonly MoSpecies[], f: (s: MoSpecies) => number) => Math.min(...lst.map(f))
/** The card {X}'s extra electrons are measured from: its own neutral parent for an ion, else the highest bond order. */
function extraBase(X: MoSpecies, lst: readonly MoSpecies[]): MoSpecies {
  if (X.charge !== 0) return neutral(X)
  return rightCards(lst, 'a')[0]!
}
/** {X}'s extra electrons over the base, when all of them sit in antibonding levels. */
function antibondingExtra(X: MoSpecies, lst: readonly MoSpecies[]): { k: number; levels: LevelId[] } | null {
  const base = extraBase(X, lst)
  const k = nOf(X) - nOf(base)
  const levels = extraLevels(X, base)
  if (k <= 0 || levels.length === 0 || !levels.every(isStar)) return null
  return { k, levels }
}
const lastTry = (c: G7Case, line: string) => `${RULE[c.part]} ${line}`

/** W-MO-42 `more-electrons-stronger`: G7.2 pair (strongest), G7.2 c (most stable), G7.1. */
const w42g7: CardFn = (c) => {
  if (c.face === 'G7.1') return w42rank(c)
  const g = g7(c)
  if (!g) return null
  if (g.pair) {
    if (g.part !== 'b') return null
    const ion = g.lst.find((s) => s.charge !== 0)
    const P = g.lst.find((s) => s.charge === 0)
    if (!ion || !P || ion.atoms[0] !== P.atoms[0]) return null
    const Y = g.Y[0]!
    const X = g.X
    if (nOf(X) <= nOf(Y)) return null
    const levels = changed(P, ion)
    if (!levels.every(isStar)) return null
    const k = nOf(X) - nOf(Y)
    const o = list(levels.map(orb))
    const Xf = formula(X)
    const Yf = formula(Y)
    const Pf = formula(P)
    const what =
      boOf(X) === 0
        ? `${Yf} has ${k} fewer ${e(k)} than ${Xf}, and ${Yf} has a bond while ${Xf} has none.`
        : `${Yf} has ${k} fewer ${e(k)} than ${Xf}, and its bond is stronger.`
    const kk = Math.abs(ion.charge)
    const why =
      ion.charge > 0
        ? `The ${e(kk)} ${Pf} loses ${kk === 1 ? 'comes' : 'come'} from the top of its diagram, ${o}, an antibonding orbital, so fewer electrons cancel the bonding ones.`
        : `The ${e(kk)} ${Pf} gains ${kk === 1 ? 'goes' : 'go'} into ${o}, an antibonding orbital, so more electrons cancel the bonding ones.`
    const answer = `${Yf}'s bond order is ${bo(boOf(Y))} and ${Xf}'s is ${bo(boOf(X))}, so ${mixedList(c) ? 'bond order predicts ' : ''}${Yf} has the stronger bond.`
    return card('W-MO-42', { what, why, ask: '' }, answer, answer, { picture: { kind: ion.charge > 0 ? 'cancel-pair-leave' : 'cancel-pair-arrive', levels } })
  }
  return w42c(c)
}
/** W-MO-42's G7.2 c face, on a c miss on the card with the most electrons (whatever idea the pick carries). */
const w42c: CardFn = (c) => {
  const g = g7(c)
  if (!g || g.pair || g.part !== 'c') return null
  if (nOf(g.X) !== most(g.lst, nOf) || g.lst.filter((s) => nOf(s) === nOf(g.X)).length > 1) return null
  const x = antibondingExtra(g.X, g.lst)
  if (!x) return null
  const o = list(x.levels.map(orb))
  return card(
    'W-MO-42',
    {
      what: `${formula(g.X)} has the most electrons.`,
      why: `Its extra ${x.k === 1 ? 'electron sits' : 'electrons sit'} in ${o}, an antibonding orbital, so ${x.k === 1 ? 'it lowers' : 'they lower'} the bond order.`,
      ask: RULE_ASK.c,
    },
    RULE.c,
    lastTry(g, rightLine(c, g.Y)),
    { picture: { kind: 'ring-newest', levels: x.levels } },
  )
}
/** The cards' bond orders read out in the student's order: 'C2 2, C2^2+ 1, C2^4+ 0.' (W-MO-97 G7.1 try 2). */
function readOut(c: CoachCase): string {
  const byKey = new Map((c.list ?? []).map((s) => [moKey(s), s] as const))
  const keys = c.ranking && c.ranking.length > 0 ? c.ranking.flat() : (c.list ?? []).map(moKey)
  return `${keys.map((k) => byKey.get(k)).filter((s): s is MoSpecies => !!s).map((s) => `${formula(s)} ${bo(boOf(s))}`).join(', ')}.`
}
const rankFlat = (c: CoachCase): MoSpecies[] => {
  const byKey = new Map((c.list ?? []).map((s) => [moKey(s), s] as const))
  return (c.ranking ?? []).flat().map((k) => byKey.get(k)).filter((s): s is MoSpecies => !!s)
}
/** W-MO-42 G7.1: the list puts the card with the most electrons at the top. */
const w42rank: CardFn = (c) => {
  if (c.face !== 'G7.1' || !c.list) return null
  const seq = rankFlat(c)
  const X = seq[0]
  if (!X || nOf(X) !== most(c.list, nOf)) return null
  const x = antibondingExtra(X, c.list)
  if (!x) return null
  const o = list(x.levels.map(orb))
  const bos = seq.map(boOf)
  const upsideDown = bos.every((b, i) => i === 0 || bos[i - 1]! <= b) && bos[0]! < bos[bos.length - 1]!
  // learning review m12: name the card it is compared with
  const Y = extraBase(X, c.list)
  const why = `${formula(X)} has ${x.k} more ${x.k === 1 ? 'electron' : 'electrons'} than ${formula(Y)}, and ${x.k === 1 ? 'it went' : 'they went'} into ${o}, an antibonding orbital, so ${x.k === 1 ? 'it lowers' : 'they lower'} the bond order.`
  return card(
    'W-MO-42',
    {
      what: `Your list puts ${formula(X)} at the top: it has the most electrons.`,
      why: upsideDown ? `${why} Your list goes by number of electrons, and the list should go by bond order.` : why,
      ask: 'Which card has the highest bond order?',
    },
    readOut(c),
    '',
    { picture: { kind: 'ring-newest' } },
  )
}

/** W-MO-43 `removing-strengthens`: G7.2 pair (strongest) and G7.1. */
const w43g7: CardFn = (c) => {
  if (c.face === 'G7.1') {
    if (!c.list) return null
    const X = rankFlat(c)[0]
    if (!X || X.charge <= 0 || X.charge !== most(c.list, (s) => s.charge) || c.list.filter((s) => s.charge === X.charge).length > 1) return null
    const P = neutral(X)
    const levels = extraLevels(P, X)
    if (levels.length === 0 || levels.some(isStar)) return null
    const k = nOf(P) - nOf(X)
    return card(
      'W-MO-43',
      {
        what: `Your list puts ${formula(X)} at the top: it has the most positive charge.`,
        why: `${formula(P)}'s ${k === 1 ? 'electron came' : 'electrons came'} off ${list(levels.map(orb))}, a bonding orbital, so taking ${k === 1 ? 'it' : 'them'} away lowers the bond order.`,
        ask: 'Which card has the highest bond order?',
      },
      readOut(c),
      '',
    )
  }
  const g = g7(c)
  if (!g || !g.pair || g.part !== 'b') return null
  const X = g.X
  const Y = g.Y[0]!
  if (X.charge <= 0 || Y.charge !== 0 || Y.atoms[0] !== X.atoms[0]) return null
  const levels = extraLevels(Y, X)
  if (levels.length === 0 || levels.some(isStar)) return null
  const Yt = slots(Y).top
  if (!Yt || isStar(Yt)) return null
  const Xf = formula(X)
  const Yf = formula(Y)
  const answer = `${Xf}'s bond order is ${bo(boOf(X))} and ${Yf}'s is ${bo(boOf(Y))}, so ${mixedList(c) ? 'bond order predicts ' : ''}${Yf} has the stronger bond.`
  return card(
    'W-MO-43',
    {
      what: `${Xf}'s bond is weaker than ${Yf}'s.`,
      why: `${Yf}'s top electron is in ${orb(Yt)}, a bonding orbital. Taking it away leaves fewer bonding electrons. Losing an electron raises the bond order only when that electron was antibonding, as in O2^+.`,
      ask: '',
    },
    answer,
    answer,
    { picture: { kind: 'ring-top-vs-o2', levels: [Yt] } },
  )
}

/** W-MO-48 `length-backwards`: pair (longest), three or more (a, d), and the b face (lowest bonding card picked). */
const w48: CardFn = (c) => {
  const g = g7(c)
  if (!g) return null
  const Xf = formula(g.X)
  const xb = boOf(g.X)
  if (g.pair) {
    if (g.part !== 'd' || g.Y.length !== 1) return null
    const Y = g.Y[0]!
    if (xb <= boOf(Y)) return null
    const Yf = formula(Y)
    const answer = `${Yf} has the longer bond: bond order ${bo(boOf(Y))} against ${Xf}'s ${bo(xb)}.`
    return card(
      'W-MO-48',
      {
        what: `You picked ${Xf}, the one with the higher bond order, as the longer bond.`,
        why: `A higher bond order means a shorter bond. ${Xf}'s bond order is ${bo(xb)} and ${Yf}'s is ${bo(boOf(Y))}.`,
        ask: '',
      },
      answer,
      answer,
      { picture: { kind: 'pair-views' } },
    )
  }
  if (g.part === 'b') return w48b(c)
  if (g.part !== 'a' && g.part !== 'd') return null
  const high = g.part === 'd'
  if (xb !== (high ? most(g.lst, boOf) : least(g.lst, boOf))) return null
  const yb = boOf(g.Y[0]!)
  const answer =
    g.Y.length > 1
      ? rightLine(c, g.Y)
      : `${formula(g.Y[0]!)} has the ${high ? 'longest' : 'shortest'} bond: its bond order is ${bo(yb)}, the ${high ? 'lowest' : 'highest'} here.`
  return card(
    'W-MO-48',
    // W6 (w6-words M7; coach-draft r1 B8): try 1 names the student's pick and what they picked it as
    { what: `For the ${high ? 'longest' : 'shortest'} bond you picked ${Xf}, and ${Xf} has the ${high ? 'highest' : 'lowest'} bond order of the ${WORD[g.lst.length] ?? g.lst.length}.`, why: '', ask: RULE_ASK[g.part] },
    RULE[g.part],
    lastTry(g, answer),
    { picture: { kind: 'pair-views', answerOnly: [] } },
  )
}
/** W-MO-48's G7.2 b face, on a b miss on the lowest bonding card (whatever idea the pick carries). */
const w48b: CardFn = (c) => {
  const g = g7(c)
  if (!g || g.pair || g.part !== 'b') return null
  const bonding = g.lst.filter((s) => boOf(s) > 0)
  if (boOf(g.X) === 0 || boOf(g.X) !== least(bonding, boOf)) return null
  return card(
    'W-MO-48',
    // W6 (w6-words M7): try 1 names the student's pick and what they picked it as
    { what: `For the strongest bond you picked ${formula(g.X)}, and it has the lowest bond order of the ones that bond.`, why: '', ask: RULE_ASK.b },
    RULE.b,
    lastTry(g, rightLine(c, g.Y)),
  )
}
/** W-MO-49 `no-bond-ranked`: C2^4+ picked as the longest bond (C2 series only; DECISIONS Q29 default). */
const w49: CardFn = (c) => {
  const g = g7(c)
  if (!g || (g.part !== 'd' && g.part !== 'd0')) return null
  const keys = g.lst.map(moKey).sort().join(',')
  if (keys !== 'c2,c2-p2,c2-p4' || moKey(g.X) !== 'c2-p4') return null
  return card(
    'W-MO-49',
    {
      what: 'C2^4+ has a bond order of 0.',
      why: 'A bond order of 0 means no bond forms, so C2^4+ has no bond to measure.',
      ask: 'For the two that bond, does the lower bond order give the longer bond or the shorter one?',
    },
    'Of the two with a bond, C2^2+ has the lower bond order, 1, so its bond is longer.',
    'Of the two with a bond, C2^2+ has the lower bond order, 1, so its bond is longer.',
  )
}
/** New collision under W-MO-97: `length-backwards` + `more-electrons-stronger` (G7.2). */
const g7Collision: CardFn = (c) => {
  const g = g7(c)
  if (!g || g.part === 'd0') return null
  const high = g.part === 'd'
  const xb = boOf(g.X)
  const xn = nOf(g.X)
  if (xb !== (high ? most(g.lst, boOf) : least(g.lst, boOf))) return null
  if (xn !== (high ? least(g.lst, nOf) : most(g.lst, nOf))) return null
  const Xf = formula(g.X)
  const Y = g.Y[0]!
  const Yf = formula(Y)
  const try1: Lines = {
    what: `You picked ${Xf}. It has the ${high ? 'highest' : 'lowest'} bond order here, and also the ${high ? 'fewest' : 'most'} electrons.`,
    why: "The number of electrons in all doesn't decide it, because each antibonding electron cancels a bonding one.",
    ask: RULE_ASK[g.part],
  }
  if (g.pair) {
    const word = g.part === 'a' ? 'shorter' : g.part === 'd' ? 'longer' : g.part === 'b' ? 'stronger' : null
    if (!word) return null
    const answer = `${Yf}'s bond order is ${bo(boOf(Y))} and ${Xf}'s is ${bo(xb)}, so ${mixedList(c) ? 'bond order predicts ' : ''}${Yf} has the ${word} bond.`
    return card('G7-collision', try1, answer, answer, { picture: { kind: 'pair-views' } })
  }
  const what = { a: 'shortest bond', b: 'strongest bond', c: 'most stable molecule', d: 'longest bond' }[g.part]
  // W6 F1: on a mixed list (b, c only; no length part is asked there) the line is the bond order's prediction
  const line = g.Y.length > 1 || mixedList(c) ? rightLine(c, g.Y) : `${Yf} has the ${what}: its bond order is ${bo(boOf(Y))}, the ${high ? 'lowest' : 'highest'} here.`
  return card('G7-collision', try1, RULE[g.part], lastTry(g, line), { picture: { kind: 'pair-views', answerOnly: [] } })
}

const G7_ANY_TRY2 = "A higher bond order means a shorter, stronger bond and a more stable molecule. Read each card's bond order."
/** W-MO-97, G7.2 fallback: the b and c faces of W-MO-48 and 42 and the bond order 0 card first (PM OQ-C2-06), then any other. */
const w97pick: CardFn = (c) => {
  const g = g7(c)
  if (!g) return null
  const routed = w48b(c) ?? w42c(c) ?? w49(c)
  if (routed) return routed
  // learning review r2 m4: a bond order 0 pick on a length part, with one card that bonds, names that card
  const bonded = g.lst.filter((m) => boOf(m) > 0)
  const noBond = boOf(g.X) === 0 && (g.part === 'd' || g.part === 'd0') && bonded.length === 1
  return card(
    'W-MO-97',
    { what: `You picked ${formula(g.X)}, with bond order ${bo(boOf(g.X))}.`, why: '', ask: RULE_ASK[g.part] },
    G7_ANY_TRY2,
    noBond ? `${formula(g.X)} has bond order 0, so it has no bond to measure. ${formula(bonded[0]!)} is the only one with a bond.` : `${G7_ANY_TRY2} ${rightLine(c, g.Y)}`,
  )
}
/** W-MO-97, G7.1 fallback: upside down, two swapped, or the rank of three. */
const w97rank: CardFn = (c) => {
  if (c.face !== 'G7.1' || !c.list) return null
  const seq = rankFlat(c)
  const bos = seq.map(boOf)
  const n = c.list.length
  const desc = (b: readonly number[]) => b.every((x, i) => i === 0 || b[i - 1]! >= x)
  const upsideDown = bos.length > 1 && bos.every((x, i) => i === 0 || bos[i - 1]! <= x) && bos[0]! < bos[bos.length - 1]!
  let twoSwapped = false
  for (let i = 0; i < bos.length && !twoSwapped; i++)
    for (let j = i + 1; j < bos.length && !twoSwapped; j++) {
      const t = [...bos]
      ;[t[i], t[j]] = [t[j]!, t[i]!]
      twoSwapped = desc(t)
    }
  let try1: Lines
  if (upsideDown) {
    try1 = { what: 'Your list runs from the lowest bond order to the highest.', why: 'The top of the list is for the highest bond order.', ask: 'Which card has the highest bond order?' }
  } else if (twoSwapped) {
    try1 = {
      what: 'Two cards in your list are out of order.',
      why: 'Going down the list, each bond order should be the same as or lower than the one above it.',
      ask: 'Read the bond orders from the top down. Where does a lower one sit above a higher one?',
    }
  } else {
    const mixed = new Set(c.list.map((s) => s.atoms[0])).size > 1
    try1 = {
      what: "That isn't the order from highest to lowest bond order.",
      why: mixed ? 'Higher bond order means a more stable molecule.' : 'Higher bond order means a more stable molecule and a shorter bond.',
      ask: `Which of the ${WORD[n] ?? n} has the highest bond order?`,
    }
  }
  return card('W-MO-97', try1, readOut(c), '', upsideDown ? { picture: { kind: 'ring-ends' } } : undefined)
}

// ---------------------------------------------------------------------------------------------
// the tables

const reg = (ids: readonly MoIdea[], faces: readonly Face[], fn: CardFn): [string, CardFn][] => ids.flatMap((i) => faces.map((f) => [`${i}@${f}`, fn] as [string, CardFn]))

const CARDS_K6K10: Record<string, CardFn> = Object.fromEntries([
  // K6
  ...reg(['sigma-below-pi'], ['G2'], w34g2),
  ...reg(['sigma-below-pi'], ['G3'], orderG3('W-MO-34')),
  // lead ruling (code M7, learning M5): the engine names a wrong-order fill `other-order` on G3; the card follows the species' order
  ['other-order@G3', (c: CoachCase) => (orderFor(c.s) === 'mixed' ? orderG3('W-MO-34') : orderG3('W-MO-35'))(c)] as [string, CardFn],
  ...reg(['mixed-everywhere'], ['G2'], w35g2),
  ...reg(['mixed-everywhere'], ['G3'], orderG3('W-MO-35')),
  ...reg(['order-by-electron-count', 'charge-changes-order'], ['G2'], w36),
  ...reg(['one-s-on-period-2'], ['G2', 'G2.two'], w92),
  ...reg(['period-2-order-for-1s'], ['G2'], w92),
  // K8
  ...reg(['more-electrons-stronger'], ['G3c.dir'], w42dir),
  ...reg(['more-electrons-stronger'], ['G7.1', 'G7.2'], w42g7),
  ...reg(['removing-strengthens'], ['G3c.dir'], w43dir),
  ...reg(['removing-strengthens'], ['G7.1', 'G7.2'], w43g7),
  ...reg(['gap-at-bottom'], ['G3c.move', 'G3'], w44),
  ...reg(['added-too-high'], ['G3c.move', 'G3'], w72),
  ...reg(['one-changes-nothing'], ['G3c.dir'], w75),
  // K9
  ...reg(['other-order-config'], ['G6'], w45),
  ...reg(['per-orbital-count'], ['G6'], w46),
  ...reg(['atom-config'], ['G6'], w47),
  ...reg(['capacity-superscript'], ['G6'], w81),
  ...reg(['star-before-partner'], ['G6'], w82),
  ...reg(['config-of-wrong-total'], ['G6'], wrongTotal),
  // K10
  ...reg(['length-backwards'], ['G7.2'], w48),
  ...reg(['no-bond-ranked'], ['G7.2'], w49),
])

const COLLISIONS_K6K10: Collision[] = [
  { face: 'G6', ideas: ['config-of-wrong-total', 'per-orbital-count'], fn: g6Collision },
  { face: 'G7.2', ideas: ['length-backwards', 'more-electrons-stronger'], fn: g7Collision },
]

const FALLBACKS_K6K10: Partial<Record<Face, CardFn>> = {
  'G3c.move': w93move,
  'G3c.dir': dirRoute,
  G6: w96,
  'G7.1': w97rank,
  'G7.2': w97pick,
}
return { cards: CARDS_K6K10, collisions: COLLISIONS_K6K10, fallbacks: FALLBACKS_K6K10 }
})()

// =============================================================================================

// ---------------------------------------------------------------------------------------------
// the card tables, merged (the key is `${idea}@${face}`)


/** Single-idea cards by `${idea}@${face}`. */
export const CARDS: Readonly<Record<string, CardFn>> = { ...T_K0K3.cards, ...T_K4K7.cards, ...T_K6K10.cards }
/** Collision cards: a card for an exact set of ideas on one face (wrong-ideas.md §1.6), checked first. */
export const COLLISIONS: readonly Collision[] = [...T_K0K3.collisions, ...T_K4K7.collisions, ...T_K6K10.collisions]
/** The step's "how it is built" fallback (W-MO-91, 93 to 97), for no idea or several. */
export const FALLBACKS: Readonly<Partial<Record<Face, CardFn>>> = { ...T_K0K3.fallbacks, ...T_K4K7.fallbacks, ...T_K6K10.fallbacks }
/** G3 and G3c's fixed order (wrong-ideas.md §1.3, first exception): ideas earlier here win over the engine's order. */
export const G3_ORDER: readonly MoIdea[] = ['gap-at-bottom', 'added-too-high', 'bonding-first', 'spread-across-levels', 'pi-one-orbital', 'antibonding-below', 'other-order', 'sigma-below-pi', 'mixed-everywhere', 'skipped-level', 'top-first', 'paired-early', 'same-spin-pair', 'singles-opposite']

/** Ideas that count as one for the per-atom rule (wrong-ideas.md §1.3, fourth exception): W-MO-65's two branches. */
const ONE_IDEA: readonly (readonly MoIdea[])[] = [['short-of-8', 'unpaired-atom']]

function same(a: readonly MoIdea[], b: readonly MoIdea[]): boolean {
  return a.length === b.length && a.every((x) => b.includes(x))
}

/** The card for a case (wrong-ideas.md §1.3): a collision card, then the one idea's card, then the fallback. */
export function pickCard(c: CoachCase): Card {
  let ideas = [...new Set(c.ideas)]
  if (c.face === 'G3' || c.face === 'G3c.move') {
    const first = G3_ORDER.find((i) => ideas.includes(i))
    if (first) ideas = [first]
  }
  for (const col of COLLISIONS) if (col.face === c.face && same(col.ideas, ideas)) {
    const card = col.fn(c)
    if (card) return card
  }
  // the per-atom rule: W-MO-65's two branches are one idea; with atomic-number or p-only the first id wins
  if (c.face === 'G1a') {
    for (const one of ONE_IDEA) if (ideas.length > 1 && ideas.every((i) => one.includes(i))) ideas = [one[0]!]
    if (ideas.length > 1 && (ideas[0] === 'atomic-number' || ideas[0] === 'p-only') && ideas.slice(1).every((i) => ONE_IDEA[0]!.includes(i))) ideas = [ideas[0]]
  }
  if (ideas.length === 1) {
    const fn = CARDS[`${ideas[0]}@${c.face}`]
    const card = fn?.(c)
    if (card) return card
  }
  const fb = FALLBACKS[c.face]?.(c)
  if (fb) return fb
  // learning review m6: G7.2 never ends with no card (a bond order 0 pair asked about length)
  if (c.face === 'G7.2' && c.list && c.part) {
    const X = c.list.find((m) => moKey(m) === c.given)
    const rule = "A higher bond order means a shorter, stronger bond and a more stable molecule. Read each card's bond order."
    const ask = c.part === 'b' ? 'Does a higher bond order make a bond stronger or weaker?' : c.part === 'c' ? 'Does a higher bond order make a molecule more stable or less stable?' : 'Does a higher bond order make a bond shorter or longer?'
    // learning review r2 m4: a bond order 0 pick on a length part names the card that has a bond
    const bonded = c.list.filter((m) => fill(m).bondOrder > 0)
    const answer = X && fill(X).bondOrder === 0 && c.part.startsWith('d') && bonded.length === 1 ? `${formula(X)} has bond order 0, so it has no bond to measure. ${formula(bonded[0]!)} is the only one with a bond.` : rule
    if (X) return { id: 'W-MO-97', try1: { what: `You picked ${formula(X)}, with bond order ${bo(fill(X).bondOrder)}.`, why: '', ask }, try2: rule, answer }
  }
  throw new Error(`coach: no card for ${c.face} ${ideas.join('+') || '(none)'} on ${formula(c.s)}`)
}

/** What the panel shows on try `n` (1, 2 or 3): the card's lines in order, and whether this try gives the answer. */
export function coachShown(c: CoachCase, n: number, choices = 3): { id: string; lines: string[]; gives: boolean } {
  const picked = pickCard(c)
  const card = picked.answer ? picked : { ...picked, answer: answerLine(c) }
  const last = answerTry(c.face, choices)
  if (n >= last) {
    // a first-pick-final face names the pick and the reason, then the answer; a later try gives the answer alone
    const lead = last === 1 ? [card.try1.what, card.try1.why] : []
    return { id: card.id, lines: [...lead, card.answer, ...(card.answerExtra ? [card.answerExtra] : [])].filter(Boolean), gives: true }
  }
  if (n === 2) return { id: card.id, lines: [card.try2].filter(Boolean), gives: false }
  return { id: card.id, lines: [card.try1.what, card.try1.why, card.try1.ask].filter(Boolean), gives: false }
}

/** The answer try's line where the card's own answer is a picture (learning review M1): G3's fill, G3c's move,
 *  G7.1's order, and a G6 configuration. */
export function answerLine(c: CoachCase): string {
  const S = slots(c.s)
  const f = fill(c.s)
  if (c.face === 'G3') return `${S.S}'s ${S.n} ${Number(S.n) === 1 ? 'electron fills' : 'electrons fill'} from the bottom: ${boardList(f.fill, f.order)}.` // learning review r2 M1
  if (c.face === 'G3c.move' && c.parent) {
    const P = formula(c.parent)
    const ch = electronChange(c.parent, c.s.charge < 0 ? 1 : -1)
    if (!ch) return ''
    return c.s.charge > 0
      ? `${S.S}'s electron comes off ${orb(ch.level)}, the highest orbital with electrons on ${P}'s diagram.`
      : `${S.S}'s extra electron goes into ${orb(ch.level)}, the lowest orbital with room on ${P}'s diagram.`
  }
  if (c.face === 'G7.1' && c.list) {
    const lst = c.list
    const seq = rank(lst, 'bond-order').groups.flat().map((k) => lst.find((m) => moKey(m) === k)!)
    return `From highest bond order to lowest: ${seq.map((m) => `${formula(m)} ${bo(fill(m).bondOrder)}`).join(', ')}.`
  }
  if (c.face === 'G6') return `${S.S} is ${f.config.map((x) => `(${orb(x.level)})^${x.count}`).join('')}.`
  return ''
}
