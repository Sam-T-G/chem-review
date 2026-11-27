// Per-step checks for the MO module and the wrong ideas they name: what is still wrong with a student's
// answer, in the order a student should fix it. Pure functions over the types in ./mo.
//
// Learning design reviews this file: each MoIdea is a teaching guess about what a student believed, and its
// card text lives in the module, never here. The detection is exact arithmetic or an exact board match, never
// "close enough" (M-0008). A wrong idea is named only where its answer differs from the right one; when two
// ideas give the same wrong answer both are named, in a fixed priority order, and `ambiguous` is true.
// The rules are the plan's engine.md §6 (plan folder on Sam's machine), with the learning team's catalog
// numbers (W-MO-NN) beside each id there; the fixtures are tests/mo-assess.test.ts.
import {
  atomBoxes,
  atomConfigText,
  atomGroundFill,
  atomUnpaired,
  candidateFills,
  combine,
  configText,
  electronChange,
  fill,
  fillCount,
  levelsOf,
  MO_ATOMS,
  moKey,
  orderFor,
  otherOrder,
  isoelectronicNeutral,
  rank,
  readFill,
  valenceElectrons,
  type AoPick,
  type AtomBox,
  type AtomFill,
  type Combination,
  type ConfigChipTerm,
  type ConfigTerm,
  type FilledDiagram,
  type LevelId,
  type Magnetism,
  type MoAtom,
  type MoAttempt,
  type MoOrder,
  type MoPart,
  type MoSpecies,
  type MoStep,
  type Fill,
  type OrbitalKey,
  type RankKey,
  type UnpairedMark,
} from './mo'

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
/** K0 F0-1, one atom's boxes. Settled by E-ENG (W1) from engine.md §6 and §7.5 K0: the ideas, and beside them the
 *  count the module's live strip shows and the boxes each idea names, so the board can glow them (D-0026). */
export interface AtomAssessment {
  /** The atom's ground state: every electron placed, aufbau order, one per 2p box before pairs. */
  complete: boolean
  /** In fix order: skipped-1s, p-before-s, paired-early. Empty when only the count is off (A's strip shows it). */
  ideas: readonly MoIdea[]
  /** Electrons in the boxes, and the atom's own count (its atomic number). */
  have: number
  need: number
  /** For each idea, the boxes it names: the box with room and the boxes holding electrons above it, or the paired and empty 2p boxes. */
  boxes: Readonly<Partial<Record<MoIdea, readonly AtomBox[]>>>
}

// ---- shared pieces

const RIGHT: Check = Object.freeze({ right: true as const })
function wrong(ideas: readonly MoIdea[], facts?: Record<string, FactValue>): Check {
  const u = [...new Set(ideas)]
  return facts === undefined ? { right: false, ideas: u, ambiguous: u.length > 1 } : { right: false, ideas: u, ambiguous: u.length > 1, facts }
}
const cnt = (f: Fill, k: OrbitalKey) => f[k]?.length ?? 0
const isStar = (l: LevelId) => l.endsWith('-star')
const partnerOf = (l: LevelId) => l.replace(/-star$/, '') as LevelId
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)

/** What every species check reads: the counts named in engine.md §6.2 (n, v, Z, q, B, A, BO, U, s*). */
interface Facts {
  el: MoAtom
  v: number
  z: number
  q: number
  n: number
  period: 1 | 2
  order: MoOrder
  ref: FilledDiagram
  /** Electrons in σ*2s, or σ*1s on the 1s diagram. */
  sStar: number
  /** Electrons per level of the reference fill. */
  at: (l: LevelId) => number
}
function factsOf(s: MoSpecies): Facts {
  const ref = fill(s)
  const el = s.atoms[0]
  const at = (l: LevelId) => ref.tally.find((t) => t.level === l)?.n ?? 0
  return {
    el, v: MO_ATOMS[el].valence, z: MO_ATOMS[el].z, q: s.charge, n: ref.electrons, period: MO_ATOMS[el].period, order: ref.order, ref, at,
    sStar: ref.order === '1s' ? at('sigma1s-star') : at('sigma2s-star'),
  }
}
const levelIndex = (order: MoOrder, l: LevelId) => levelsOf(order).findIndex((x) => x.level === l)
const termsOf = (f: Fill, order: MoOrder): ConfigTerm[] =>
  levelsOf(order).map((l) => ({ level: l.level, count: sum(l.orbitals.map((k) => cnt(f, k))) })).filter((t) => t.count > 0)
const sameTerms = (a: readonly { level: string; count: number }[], b: readonly { level: string; count: number }[]) =>
  a.length === b.length && a.every((t, i) => t.level === b[i]!.level && t.count === b[i]!.count)

// ---- G1: counting electrons

/** Each G1 total idea and the totals it gives, first the one the catalog predicts (engine.md §6.2). */
function totalForms(f: Facts): [MoIdea, number[]][] {
  const { v, z, q, el, period } = f
  const ion = q !== 0
  const out: [MoIdea, number[]][] = []
  if (ion) out.push(['charge-left-out', [2 * v]], ['charge-wrong-way', [2 * v + q]], ['charge-per-atom', [2 * v - 2 * q, 2 * v + 2 * q]])
  out.push(['one-atom', [v]])
  if (z >= 5) out.push(['p-only', [2 * (v - 2) - q]])
  if (period === 2) out.push(['core-counted', [2 * z - q, 2 * z]])
  if (el === 'He') out.push(['helium-as-8', [16 - q]])
  out.push(['full-shells', [period === 1 ? 4 : 16]])
  return out.map(([i, ns]) => [i, ns.filter((x) => x !== f.n)] as [MoIdea, number[]]).filter(([, ns]) => ns.length > 0)
}
/** Each per-atom idea and the count it gives (engine.md §6.2; A 65 leaves He and Ne out of both its branches). */
function atomForms(el: MoAtom, formulaShown: boolean): [MoIdea, number][] {
  const { z, valence: v, period } = MO_ATOMS[el]
  const out: [MoIdea, number][] = []
  if (period === 2) out.push(['atomic-number', z])
  if (z >= 5) out.push(['p-only', v - 2])
  if (period === 2 && el !== 'Ne') out.push(['short-of-8', 8 - v])
  if (el !== 'He' && el !== 'Ne') out.push(['unpaired-atom', atomUnpaired(el)])
  if (el === 'He') out.push(['helium-as-8', 8])
  if (el === 'H') out.push(['full-shells', 2])
  if (period === 2 && el !== 'Ne') out.push(['full-shells', 8])
  if (formulaShown) out.push(['subscript-as-count', 2])
  if (el === 'He' || el === 'Ne') out.push(['full-shell-zero', 0])
  return out.filter(([, x]) => x !== v)
}

/** G1 per atom, and K0 F0-2 and F0-4 (formulaShown false: no formula, so no subscript idea). */
export function checkAtomCount(el: MoAtom, answer: number, formulaShown = false): Check {
  const v = MO_ATOMS[el].valence
  if (answer === v) return RIGHT
  return wrong(atomForms(el, formulaShown).filter(([, x]) => x === answer).map(([i]) => i), { need: v })
}
/** G1: valence electrons of the species (OS 7.3: add for anions, subtract for cations; period 2 counts valence only). */
export function checkTotal(s: MoSpecies, answer: number): Check {
  const f = factsOf(s)
  if (answer === f.n) return RIGHT
  return wrong(totalForms(f).filter(([, ns]) => ns.includes(answer)).map(([i]) => i), { have: answer, need: f.n, neutral: 2 * f.v, charge: f.q })
}

// ---- G2: which diagram

/** G2, the three-way pick (A's MO-L9). `facts.nextToSwitch` is set when the parent is N or O (S23, S24). */
export function checkOrder(s: MoSpecies, pick: MoOrder): Check {
  const f = factsOf(s)
  if (pick === f.order) return RIGHT
  if (f.period === 1) return wrong(['period-2-order-for-1s'])
  if (pick === '1s') return wrong(['one-s-on-period-2'])
  let idea: MoIdea | null = null
  if (f.q === 0) idea = f.order === 'mixed' ? 'sigma-below-pi' : 'mixed-everywhere'
  else {
    const iso = isoelectronicNeutral(s)
    if (iso !== null && MO_ATOMS[iso.atoms[0]].period === 2 && orderFor(iso) === pick) idea = 'order-by-electron-count'
    else if (f.n > 4) idea = 'charge-changes-order'
  }
  if (idea === null) return wrong([])
  return wrong([idea], f.el === 'N' || f.el === 'O' ? { nextToSwitch: true } : undefined)
}

// ---- G3c: one electron added or taken away

interface ChangeHalves {
  levelRight: boolean
  directionRight: boolean
  rightLevel: LevelId
  levelIdeas: MoIdea[]
  dirIdeas: MoIdea[]
}
function changeHalves(s: MoSpecies, delta: 1 | -1, level: LevelId, direction: 'up' | 'down' | 'same'): ChangeHalves {
  const ch = electronChange(s, delta)
  if (ch === null) throw new RangeError('no electron change in range for this species')
  const order = orderFor(s)
  const rightDir = ch.after > ch.before ? 'up' : ch.after < ch.before ? 'down' : 'same'
  const levelRight = level === ch.level
  const directionRight = direction === rightDir
  const levelIdeas: MoIdea[] = []
  const at = levelIndex(order, level)
  const want = levelIndex(order, ch.level)
  if (!levelRight && at >= 0) {
    if (delta === -1 && at < want) levelIdeas.push('gap-at-bottom')
    if (delta === 1 && at > want) levelIdeas.push('added-too-high')
  }
  const dirIdeas: MoIdea[] = []
  if (!directionRight) {
    if (direction === 'same') dirIdeas.push('one-changes-nothing')
    else if ((delta === 1 && direction === 'up') || (delta === -1 && direction === 'down')) dirIdeas.push('more-electrons-stronger')
    else dirIdeas.push('removing-strengthens')
  }
  return { levelRight, directionRight, rightLevel: ch.level, levelIdeas, dirIdeas }
}
/** G3c: which level the electron uses (move half) and whether the bond order goes up, down or stays (direction half). */
export function checkChange(s: MoSpecies, delta: 1 | -1, level: LevelId, direction: 'up' | 'down' | 'same'): Check {
  const h = changeHalves(s, delta, level, direction)
  if (h.levelRight && h.directionRight) return RIGHT
  const facts: Record<string, FactValue> = { levelRight: h.levelRight, directionRight: h.directionRight }
  if (h.dirIdeas.includes('one-changes-nothing')) facts.level = h.rightLevel
  return wrong([...h.levelIdeas, ...h.dirIdeas], facts)
}

// ---- G3: the fill

/** The ion rules of engine.md §6.3, tried where the board matches no candidate. */
function ionRule(f: Facts, order: MoOrder, board: Fill, b: number): MoIdea | null {
  if (f.q === 0 || b !== f.n) return null
  const parentN = 2 * f.v
  const cap = order === '1s' ? 4 : 16
  if (parentN > cap || f.n > cap) return null
  const parent = fillCount(parentN, order)
  const ls = levelsOf(order)
  const keys = ls.flatMap((l) => [...l.orbitals])
  const lvl = (k: OrbitalKey) => ls.findIndex((l) => l.orbitals.includes(k))
  const topOf = (x: Fill) => Math.max(-1, ...keys.filter((k) => cnt(x, k) > 0).map(lvl))
  if (f.q > 0) {
    const top = topOf(parent)
    const fits = keys.every((k) => cnt(board, k) <= cnt(parent, k)) && keys.every((k) => cnt(board, k) === cnt(parent, k) || lvl(k) < top)
    return fits ? 'gap-at-bottom' : null
  }
  const top = topOf(fillCount(f.n, order))
  const fits = keys.every((k) => cnt(board, k) >= cnt(parent, k)) && keys.some((k) => lvl(k) > top && cnt(board, k) > 0)
  return fits ? 'added-too-high' : null
}
/** G3: the board against the species, issues in fix order (engine.md §6.1): electrons left on the atom lines, the
 *  total, Pauli, aufbau, Hund. Aufbau and Hund are judged on the board's own count. */
export function assessFill(s: MoSpecies, order: MoOrder, f: Fill, onAtoms = 0): FillAssessment {
  const facts = factsOf(s)
  const issues: FillIssue[] = []
  if (onAtoms > 0) issues.push({ kind: 'on-atoms', count: onAtoms, idea: 'left-on-atoms' })
  const b = sum(levelsOf(order).flatMap((l) => l.orbitals.map((k) => cnt(f, k))))
  if (b + onAtoms !== facts.n) {
    const c = checkTotal(s, b + onAtoms)
    issues.push({ kind: 'total', have: b + onAtoms, need: facts.n, ideas: c.right ? [] : c.ideas })
  }
  for (const i of readFill(f, order).issues) {
    if (i.kind === 'aufbau' && i.idea === 'skipped-level') {
      const r = ionRule(facts, order, f, b)
      issues.push(r === null ? i : { ...i, idea: r })
    } else issues.push(i)
  }
  return { issues, complete: issues.length === 0 }
}

// ---- G4: bonding and antibonding, bond order, does it hold

function filledLevels(ref: FilledDiagram, bonding: boolean): { levels: number; orbitals: number } {
  const ls = levelsOf(ref.order).filter((l) => l.bonding === bonding)
  return {
    levels: ls.filter((l) => l.orbitals.some((k) => cnt(ref.fill, k) > 0)).length,
    orbitals: ls.flatMap((l) => [...l.orbitals]).filter((k) => cnt(ref.fill, k) > 0).length,
  }
}

/** G4.1, one drop: starred levels are antibonding, the rest bonding (S18, S21). */
export function checkSort(s: MoSpecies, level: LevelId, tally: 'bonding' | 'antibonding'): Check {
  const f = factsOf(s)
  if (levelIndex(f.order, level) < 0 || f.at(level) === 0) throw new RangeError(`${level} holds no electrons on this species' diagram`)
  const bonding = !isStar(level)
  if ((tally === 'bonding') === bonding) return RIGHT
  if (tally === 'bonding') {
    if (level === 'sigma2s-star') {
      const ls = levelsOf(f.order)
      const above = ls.slice(levelIndex(f.order, level) + 1).find((l) => l.bonding && f.at(l.level) > 0)
      if (above) return wrong(['low-star-bonding'], { level, above: above.level })
    }
    return wrong(['antibonding-added'], { level })
  }
  return wrong([level === 'pi2p' ? 'pi-node-antibonding' : 'sort-swapped'], { level })
}

/** G4.2, the two counts together, each idea on the box it names (engine.md §6.1). */
export function checkTallies(s: MoSpecies, nb: number, na: number): Check {
  const f = factsOf(s)
  const { bonding: B, antibonding: A } = f.ref
  if (nb === B && na === A) return RIGHT
  const ideas: MoIdea[] = []
  const box: Record<string, string> = {}
  const add = (i: MoIdea, b: string) => (ideas.push(i), (box[i] = b))
  if (na === 0 && A > 0 && nb === B) add('antibonding-ignored', 'na')
  if (nb === f.n && A > 0) add('antibonding-added', 'nb')
  if (f.sStar > 0) {
    const x = nb === B + f.sStar
    const y = na === A - f.sStar
    if (x || y) add('low-star-bonding', x && y ? 'both' : x ? 'nb' : 'na')
  }
  const tPi = f.at('pi2p')
  const tPiStar = f.at('pi2p-star')
  const shortB = tPi >= 3 && nb === B - (tPi - 2)
  const shortA = tPiStar >= 3 && na === A - (tPiStar - 2)
  if (shortB || shortA) add('pi-one-orbital', shortB && shortA ? 'both' : shortB ? 'nb' : 'na')
  if (f.period === 2 && nb === B + 2 && na === A + 2) add('core-counted', 'both')
  if (A !== B && nb === A && na === B) add('tallies-swapped', 'both')
  const lb = filledLevels(f.ref, true)
  const la = filledLevels(f.ref, false)
  if ((nb === lb.levels || nb === lb.orbitals) && (na === la.levels || na === la.orbitals)) add('levels-not-electrons', 'both')
  return wrong(ideas, { B, A, n: f.n, box, sumOff: nb + na !== f.n })
}

/** Each G4.3 idea and the bond order it gives (engine.md §6.2), absent where it equals the right one. */
function bondOrderForms(f: Facts): [MoIdea, number[]][] {
  const { bonding: B, antibonding: A, bondOrder: bo } = f.ref
  const lb = filledLevels(f.ref, true).levels
  const la = filledLevels(f.ref, false).levels
  const out: [MoIdea, number[]][] = []
  if (A > 0) out.push(['antibonding-ignored', [B / 2]], ['antibonding-added', [f.n / 2]])
  if (bo !== 0) out.push(['not-halved', [B - A]])
  if (f.sStar > 0) out.push(['low-star-bonding', [bo + f.sStar]])
  if (!Number.isInteger(bo)) out.push(['rounded', [Math.ceil(bo), Math.floor(bo)]])
  out.push(['backwards', [(A - B) / 2]])
  out.push(['levels-not-electrons', [lb - la]])
  return out.map(([i, ns]) => [i, ns.filter((x) => x !== bo)] as [MoIdea, number[]]).filter(([, ns]) => ns.length > 0)
}
/** G4.3: ½(bonding − antibonding) (the homework page; OS 8.4). Typed text goes through parseHalf first. */
export function checkBondOrder(s: MoSpecies, answer: number): Check {
  const f = factsOf(s)
  if (answer === f.ref.bondOrder) return RIGHT
  return wrong(bondOrderForms(f).filter(([, ns]) => ns.includes(answer)).map(([i]) => i), { B: f.ref.bonding, A: f.ref.antibonding })
}

const antibondingOrbitals = (ref: FilledDiagram) => levelsOf(ref.order).filter((l) => !l.bonding).flatMap((l) => [...l.orbitals])
/** G4.4 and the MO-L7 hold item: true is "they hold together". A bond order of 0 means no stable bond (OS 8.4). */
export function checkForms(s: MoSpecies, answer: boolean): Check {
  const { ref } = factsOf(s)
  if (answer === ref.forms) return RIGHT
  const anti = antibondingOrbitals(ref)
  if (answer) return wrong([anti.some((k) => cnt(ref.fill, k) === 0) ? 'antibonding-not-all-full' : 'bonding-is-enough'])
  if (ref.antibonding > 0) return wrong(['any-antibonding-breaks'], { halfFull: anti.some((k) => cnt(ref.fill, k) === 1) })
  return wrong([])
}

// ---- G5: unpaired electrons and magnetism

const topLevelElectrons = (ref: FilledDiagram) => ref.tally[ref.tally.length - 1]?.n ?? 0
const levelsWithSingles = (ref: FilledDiagram) => levelsOf(ref.order).filter((l) => l.orbitals.some((k) => cnt(ref.fill, k) === 1)).length

/** G5.1 marks on the board's own locked fill. Right when the marked spots are exactly the electrons alone in their
 *  orbital. The number of marks is never put in facts (M-0010). */
export function checkUnpairedMarks(s: MoSpecies, order: MoOrder, board: Fill, marks: readonly UnpairedMark[]): Check {
  if (!assessFill(s, order, board).complete) throw new RangeError('G5 opens only on a checked fill')
  for (const m of marks) if (cnt(board, m.key) <= (m.spot === 'left' ? 0 : 1)) throw new RangeError(`no electron at ${m.key} ${m.spot}`)
  const f = factsOf(s)
  const marked = new Set(marks.map((m) => `${m.key}:${m.spot}`))
  const ls = levelsOf(order)
  const keys = ls.flatMap((l) => [...l.orbitals])
  const singles = new Set(keys.filter((k) => cnt(board, k) === 1).map((k) => `${k}:left`))
  if (marked.size === singles.size && [...marked].every((m) => singles.has(m))) return RIGHT
  const ideas: MoIdea[] = []
  const facts: Record<string, FactValue> = {}
  const paired = keys.filter((k) => cnt(board, k) === 2 && (marked.has(`${k}:left`) || marked.has(`${k}:right`)))
  if (paired.length > 0) {
    ideas.push('paired-marked')
    facts.keys = paired
  }
  const half = ls.find((l) => l.orbitals.length === 2 && l.orbitals.every((k) => cnt(board, k) === 1) && l.orbitals.filter((k) => marked.has(`${k}:left`)).length === 1)
  if (half) {
    ideas.push('half-pair-marked')
    facts.level = half.level
  }
  if (marked.size === 0) {
    if (f.n % 2 === 0 && singles.size > 0) ideas.push('even-means-paired')
    if (f.n % 2 === 1) ideas.push('odd-can-be-paired')
  }
  const top = [...ls].reverse().find((l) => l.orbitals.some((k) => cnt(board, k) > 0))
  if (top) {
    const spots = top.orbitals.flatMap((k) => (['left', 'right'] as const).slice(0, cnt(board, k)).map((sp) => `${k}:${sp}`))
    if (spots.length === marked.size && spots.every((x) => marked.has(x))) ideas.push('top-level-electrons')
  }
  return wrong(ideas, Object.keys(facts).length > 0 ? facts : undefined)
}
/** G5.1 faded: the electrons in one level (A's MO-L5). A π level's total never depends on -y or -z. */
export function checkLevelCount(s: MoSpecies, level: LevelId, answer: number): Check {
  const f = factsOf(s)
  const l = levelsOf(f.order).find((x) => x.level === level)
  if (!l) throw new RangeError(`${level} is not on this species' diagram`)
  const t = f.at(level)
  if (answer === t) return RIGHT
  const perOrbital = l.orbitals.map((k) => cnt(f.ref.fill, k))
  // the per-orbital reading needs 2 or more on the level: with 1, reading the level as one orbital gives the right answer
  return wrong(l.kind === 'pi' && t >= 2 && perOrbital.includes(answer) ? ['pi-one-orbital'] : [])
}
/** G5.1 faded: the unpaired stepper. */
export function checkUnpaired(s: MoSpecies, answer: number): Check {
  const f = factsOf(s)
  const U = f.ref.unpaired
  if (answer === U) return RIGHT
  const ideas: MoIdea[] = []
  if (answer === 0 && f.n % 2 === 0 && U > 0) ideas.push('even-means-paired')
  if (answer === 0 && f.n % 2 === 1) ideas.push('odd-can-be-paired')
  if (answer === levelsWithSingles(f.ref)) ideas.push('counted-levels')
  if (answer === topLevelElectrons(f.ref)) ideas.push('top-level-electrons')
  return wrong(ideas)
}
/** G5.2: paramagnetic with any unpaired electron (OS 8.4 key terms). `unpairedGiven` is the student's G5.1 count. */
export function checkMagnetism(s: MoSpecies, answer: Magnetism, unpairedGiven?: number): Check {
  const f = factsOf(s)
  if (answer === f.ref.magnetism) return RIGHT
  if (unpairedGiven !== undefined && unpairedGiven === f.ref.unpaired) return wrong(['terms-swapped'])
  if (answer === 'diamagnetic') return wrong([f.n % 2 === 1 ? 'odd-can-be-paired' : 'even-means-paired'])
  return wrong([])
}

// ---- G6: the configuration

const capacityOfLevel = (l: LevelId) => (l.startsWith('pi') ? 4 : 2)
function moveStarsAfterPartners(terms: readonly ConfigTerm[]): ConfigTerm[] | null {
  const seq = [...terms]
  let moved = false
  for (const t of terms) {
    if (!isStar(t.level)) continue
    const i = seq.findIndex((x) => x.level === t.level)
    const j = seq.findIndex((x) => x.level === partnerOf(t.level))
    if (j > i) {
      const [x] = seq.splice(i, 1)
      seq.splice(seq.findIndex((y) => y.level === partnerOf(t.level)) + 1, 0, x!)
      moved = true
    }
  }
  return moved ? seq : null
}
function atomTerms(el: MoAtom): ConfigChipTerm[] {
  const g = atomGroundFill(el)
  const n = (b: AtomBox) => g[b]?.length ?? 0
  return [
    { level: '1s' as const, count: n('1s') },
    { level: '2s' as const, count: n('2s') },
    { level: '2p' as const, count: n('2p-x') + n('2p-y') + n('2p-z') },
  ].filter((t) => t.count > 0)
}
/** The configurations of engine.md §6.1's G6 rules for one species, in priority order (whole answers only). */
function configForms(f: Facts): [MoIdea, ConfigTerm[]][] {
  const R = f.ref.config
  const out: [MoIdea, ConfigTerm[]][] = []
  const other = otherOrder(f.order)
  if (other !== null) {
    out.push(['other-order-config', [...R].sort((a, b) => levelIndex(other, a.level) - levelIndex(other, b.level))])
    out.push(['other-order-config', termsOf(fillCount(f.n, other), other)])
  }
  if (R.some((t) => t.level.startsWith('pi') && t.count >= 2)) out.push(['per-orbital-count', R.map((t) => (t.level.startsWith('pi') && t.count >= 2 ? { level: t.level, count: Math.ceil(t.count / 2) } : t))])
  const cut = candidateFills(f.n, f.order)['pi-one-orbital']
  if (cut) out.push(['pi-one-orbital', termsOf(cut, f.order)])
  if (f.period === 2) out.push(['core-listed', [{ level: 'sigma1s', count: 2 }, { level: 'sigma1s-star', count: 2 }, ...R]])
  const empty = levelsOf(f.order).find((l) => f.at(l.level) === 0)
  if (empty) out.push(['empty-listed', [...R, { level: empty.level, count: 0 }].sort((a, b) => levelIndex(f.order, a.level) - levelIndex(f.order, b.level))])
  if (R.some((t) => t.count < capacityOfLevel(t.level))) out.push(['capacity-superscript', R.map((t) => ({ level: t.level, count: capacityOfLevel(t.level) }))])
  for (const k of wrongTotals(f)) out.push(['config-of-wrong-total', termsOf(fillCount(k[1], f.order), f.order)])
  const star = R.findIndex((t) => isStar(t.level))
  if (star > 0) {
    const p = R.findIndex((t) => t.level === partnerOf(R[star]!.level))
    const seq = [...R]
    const [x] = seq.splice(star, 1)
    seq.splice(p, 0, x!)
    out.push(['star-before-partner', seq])
  }
  return out.filter(([, t]) => !sameTerms(t, R))
}
/** The counts charge-left-out (2v) and charge-wrong-way (2v + q) give, where they fit the diagram. */
function wrongTotals(f: Facts): [MoIdea, number][] {
  if (f.q === 0) return []
  const cap = f.order === '1s' ? 4 : 16
  return ([['charge-left-out', 2 * f.v], ['charge-wrong-way', 2 * f.v + f.q]] as [MoIdea, number][]).filter(([, k]) => k !== f.n && k > 0 && k <= cap)
}
/** G6: matched as whole answers (each rule in engine.md §6.2 is a full-configuration match, M-0008). */
export function checkConfig(s: MoSpecies, answer: readonly ConfigChipTerm[]): Check {
  const f = factsOf(s)
  const R = f.ref.config
  if (sameTerms(answer, R)) return RIGHT
  const atomic = (t: ConfigChipTerm) => t.level === '1s' || t.level === '2s' || t.level === '2p'
  // an atomic term written with a 0 ('2p⁰') adds nothing, so it is dropped before comparing with the atom (OQ-A-06)
  if (answer.some(atomic)) return wrong(['atom-config'], { matchesAtom: sameTerms(answer.filter((t) => !atomic(t) || t.count > 0), atomTerms(f.el)) })
  const a = answer as readonly ConfigTerm[]
  const ideas: MoIdea[] = []
  const facts: Record<string, FactValue> = {}
  const sameLevels = a.length === R.length && a.every((t, i) => t.level === R[i]!.level)
  const other = otherOrder(f.order)
  if (other !== null) {
    const resorted = [...R].sort((x, y) => levelIndex(other, x.level) - levelIndex(other, y.level))
    if (sameTerms(a, resorted) || sameTerms(a, termsOf(fillCount(f.n, other), other))) ideas.push('other-order-config')
  }
  if (sameLevels) {
    const perOrbital = a.every((t, i) => {
      const r = R[i]!.count
      if (!t.level.startsWith('pi')) return t.count === r
      return t.count === r || (r >= 2 && (t.count === Math.ceil(r / 2) || t.count === Math.floor(r / 2)))
    })
    if (perOrbital && a.some((t, i) => t.level.startsWith('pi') && t.count !== R[i]!.count)) ideas.push('per-orbital-count')
  }
  const cut = candidateFills(f.n, f.order)['pi-one-orbital']
  if (cut && sameTerms(a, termsOf(cut, f.order))) ideas.push('pi-one-orbital')
  if (f.period === 2 && sameTerms(a, [{ level: 'sigma1s', count: 2 }, { level: 'sigma1s-star', count: 2 }, ...R])) ideas.push('core-listed')
  if (a.some((t) => t.count === 0) && sameTerms(a.filter((t) => t.count > 0), R)) ideas.push('empty-listed')
  if (sameLevels) {
    const cap = a.every((t, i) => t.count === R[i]!.count || t.count === capacityOfLevel(t.level))
    if (cap && a.some((t, i) => t.count === capacityOfLevel(t.level) && R[i]!.count < t.count)) ideas.push('capacity-superscript')
  }
  for (const [via, k] of wrongTotals(f)) {
    if (sameTerms(a, termsOf(fillCount(k, f.order), f.order))) {
      ideas.push('config-of-wrong-total')
      facts.via = via
      break
    }
  }
  const sameMultiset = a.length === R.length && R.every((t) => a.some((x) => x.level === t.level && x.count === t.count))
  if (sameMultiset) {
    const moved = moveStarsAfterPartners(a)
    if (moved !== null && sameTerms(moved, R)) ideas.push('star-before-partner')
  }
  if (ideas.length === 0) {
    const levels = new Set([...a, ...R].map((t) => t.level))
    facts.differ = [...levels].filter((l) => a.find((t) => t.level === l)?.count !== R.find((t) => t.level === l)?.count)
    return wrong(['term-count'], facts)
  }
  return wrong(ideas, Object.keys(facts).length > 0 ? facts : undefined)
}

// ---- G7: comparing a series

const strengthLike = (key: RankKey) => key !== 'bond-length'
/** Each answer group sits inside one of `groups`, and the groups come in their order (a tie may be split). */
function follows(answer: readonly (readonly string[])[], groups: readonly (readonly string[])[]): boolean {
  const flat = answer.flat()
  const all = groups.flat()
  if (flat.length !== all.length || new Set(flat).size !== flat.length || !all.every((k) => flat.includes(k))) return false
  let last = -1
  for (const g of answer) {
    const idx = new Set(g.map((k) => groups.findIndex((x) => x.includes(k))))
    if (idx.size !== 1) return false
    const i = [...idx][0]!
    if (i < last) return false
    last = i
  }
  return true
}
/** Groups by electron count, read as "more electrons, stronger (and shorter)". */
function byElectrons(list: readonly MoSpecies[], keys: readonly string[], key: RankKey): string[][] {
  const items = list.map((s) => ({ k: moKey(s), n: valenceElectrons(s) })).filter((i) => keys.includes(i.k))
  const uniq = [...new Map(items.map((i) => [i.k, i])).values()].sort((a, b) => (strengthLike(key) ? b.n - a.n : a.n - b.n))
  const out: string[][] = []
  uniq.forEach((i, x) => (x > 0 && uniq[x - 1]!.n === i.n ? out[out.length - 1]!.push(i.k) : out.push([i.k])))
  return out
}
/** Ion and parent pairs in the list where the belief "removing strengthens, adding weakens" gives a wrong claim. */
function removingPairs(list: readonly MoSpecies[]): { ion: string; parent: string; ionStronger: boolean }[] {
  const out: { ion: string; parent: string; ionStronger: boolean }[] = []
  for (const s of list) {
    if (s.charge === 0) continue
    const p = list.find((x) => x.atoms[0] === s.atoms[0] && x.charge === 0)
    if (!p) continue
    const a = fill(s).bondOrder
    const b = fill(p).bondOrder
    // the belief: a cation is stronger than its parent, an anion weaker; it is wrong where the bond order says otherwise
    if (s.charge > 0 && a < b) out.push({ ion: moKey(s), parent: moKey(p), ionStronger: true })
    if (s.charge < 0 && a > b) out.push({ ion: moKey(s), parent: moKey(p), ionStronger: false })
  }
  return out
}
/** G7 ranking; the answer holds moKeys, best first (most stable, strongest, or longest). */
export function checkRanking(list: readonly MoSpecies[], key: RankKey, answer: readonly (readonly string[])[]): RankCheck {
  const r = rank(list, key)
  const noBondHit = answer.flat().some((k) => r.noBond.includes(k))
  const bonded = answer.map((g) => g.filter((k) => !r.noBond.includes(k))).filter((g) => g.length > 0)
  const bondedRight = follows(bonded, r.groups)
  if (bondedRight && !noBondHit) return { right: true, tieMissed: bonded.length > r.groups.length, ideas: [] }
  const ideas: MoIdea[] = noBondHit ? ['no-bond-ranked'] : []
  if (!bondedRight) {
    if (key === 'bond-length' && follows(bonded, [...r.groups].reverse())) ideas.push('length-backwards')
    if (follows(bonded, byElectrons(list, r.groups.flat(), key))) ideas.push('more-electrons-stronger')
    const pos = (k: string) => bonded.findIndex((g) => g.includes(k))
    // earlier is stronger, except for bond length, where earlier is longer, so weaker
    const stronger = (x: string, y: string) => (strengthLike(key) ? pos(x) < pos(y) : pos(x) > pos(y))
    if (removingPairs(list).some((p) => pos(p.ion) >= 0 && pos(p.parent) >= 0 && (p.ionStronger ? stronger(p.ion, p.parent) : stronger(p.parent, p.ion)))) ideas.push('removing-strengthens')
  }
  return { right: false, tieMissed: false, ideas }
}
/** G7 single pick (HW Q41, Q50): the strongest, most stable, or longest bond. The pick is a moKey. */
export function checkStrongest(list: readonly MoSpecies[], key: RankKey, pick: string): Check {
  const r = rank(list, key)
  if (r.groups[0]?.includes(pick)) return RIGHT
  const ideas: MoIdea[] = []
  if (r.noBond.includes(pick)) ideas.push('no-bond-ranked')
  if (key === 'bond-length' && r.groups[r.groups.length - 1]?.includes(pick)) ideas.push('length-backwards')
  const byN = byElectrons(list, r.groups.flat(), key)
  if (byN[0]?.includes(pick)) ideas.push('more-electrons-stronger')
  // the pick claims to beat every other member: stronger, or for bond length weaker
  const beats = (x: string, y: string) => (strengthLike(key) ? x === pick && y !== pick : y === pick && x !== pick)
  if (removingPairs(list).some((p) => (p.ionStronger ? beats(p.ion, p.parent) : beats(p.parent, p.ion)))) ideas.push('removing-strengthens')
  return wrong(ideas)
}

// ---- K0: one atom's boxes

/** K0 F0-1: 1s, then 2s, then one electron per 2p box before pairs (OS 6.4). */
export function assessAtomFill(el: MoAtom, f: AtomFill): AtomAssessment {
  const n = (b: AtomBox) => f[b]?.length ?? 0
  const p = ['2p-x', '2p-y', '2p-z'] as const
  const pCount = sum(p.map(n))
  const have = n('1s') + n('2s') + pCount
  const ideas: MoIdea[] = []
  const boxes: Partial<Record<MoIdea, readonly AtomBox[]>> = {}
  const held = (bs: readonly AtomBox[]) => bs.filter((b) => n(b) > 0)
  if (n('1s') < 2 && n('2s') + pCount > 0) {
    ideas.push('skipped-1s')
    boxes['skipped-1s'] = ['1s', ...held(['2s', ...p])]
  }
  if (atomBoxes(el).includes('2s') && n('2s') < 2 && pCount > 0) {
    ideas.push('p-before-s')
    boxes['p-before-s'] = ['2s', ...held(p)]
  }
  if (p.some((b) => n(b) >= 2) && p.some((b) => n(b) === 0)) {
    ideas.push('paired-early')
    boxes['paired-early'] = p.filter((b) => n(b) !== 1)
  }
  const need = MO_ATOMS[el].z
  return { complete: have === need && ideas.length === 0, ideas, have, need, boxes }
}

// ---- every part of one species

const PART_ORDER: readonly MoPart[] = ['G1', 'G2', 'G3', 'G3c.move', 'G3c.dir', 'G4.1', 'G4.2', 'G4.3', 'G4.4', 'G5.1', 'G5.2', 'G6']
/** Judges each part the attempt holds; `next` is the first part that is wrong, else the first core part not yet
 *  answered (G1, G2, G3, G4.1, G4.3, G4.4 at bond order 0, G5.1, G5.2, G6), else 'done'. G3c and G4.2 are asked on
 *  some screens only, so they are never pending. Which parts count toward a clean try is the ladder's rule (I-05). */
export function assessAttempt(s: MoSpecies, a: MoAttempt): { parts: Partial<Record<MoPart, Check>>; next: MoPart | 'done' } {
  const f = factsOf(s)
  const parts: Partial<Record<MoPart, Check>> = {}
  const firstWrong = (cs: Check[]) => cs.find((c) => !c.right) ?? RIGHT
  const g1: Check[] = []
  if (a.atomCounts) for (const el of [...new Set(s.atoms)]) if (a.atomCounts[el] !== undefined) g1.push(checkAtomCount(el, a.atomCounts[el]!, true))
  if (a.total !== undefined) g1.push(checkTotal(s, a.total))
  if (g1.length > 0) parts.G1 = firstWrong(g1)
  if (a.order !== undefined) parts.G2 = checkOrder(s, a.order)
  if (a.fill !== undefined) {
    const fa = assessFill(s, f.order, a.fill, a.onAtoms)
    const first = fa.issues[0]
    const ideaOf = (i: FillIssue): MoIdea[] =>
      i.kind === 'on-atoms' ? ['left-on-atoms'] : i.kind === 'total' ? ['wrong-total'] : i.kind === 'over-full' ? ['over-full'] : i.kind === 'same-spin' ? ['same-spin-pair']
        : i.kind === 'aufbau' ? [i.idea] : i.kind === 'hund-pair' ? ['paired-early'] : ['singles-opposite']
    parts.G3 = first === undefined ? RIGHT : wrong(fa.issues.filter((i) => i.kind === first.kind).flatMap(ideaOf))
  }
  if (a.change !== undefined) {
    const h = changeHalves(s, a.change.delta, a.change.level, a.change.direction)
    parts['G3c.move'] = h.levelRight ? RIGHT : wrong(h.levelIdeas, { levelRight: false })
    parts['G3c.dir'] = h.directionRight ? RIGHT : wrong(h.dirIdeas, h.dirIdeas.includes('one-changes-nothing') ? { directionRight: false, level: h.rightLevel } : { directionRight: false })
  }
  if (a.sort !== undefined) parts['G4.1'] = firstWrong((Object.entries(a.sort) as [LevelId, 'bonding' | 'antibonding'][]).map(([l, t]) => checkSort(s, l, t)))
  if (a.nb !== undefined && a.na !== undefined) parts['G4.2'] = checkTallies(s, a.nb, a.na)
  if (a.bondOrder !== undefined) parts['G4.3'] = checkBondOrder(s, a.bondOrder)
  if (a.hold !== undefined) parts['G4.4'] = checkForms(s, a.hold)
  // marks are judged on the student's own board, and only once it passed G3 (engine.md §6.1)
  if (a.marks !== undefined) {
    if (a.fill !== undefined && parts.G3?.right) parts['G5.1'] = checkUnpairedMarks(s, f.order, a.fill, a.marks)
  } else {
    const g5: Check[] = []
    if (a.levelCounts) for (const [l, x] of Object.entries(a.levelCounts) as [LevelId, number][]) g5.push(checkLevelCount(s, l, x))
    if (a.unpaired !== undefined) g5.push(checkUnpaired(s, a.unpaired))
    if (g5.length > 0) parts['G5.1'] = firstWrong(g5)
  }
  // right marks count as the unpaired number "given right in G5.1" (engine.md §6.2 terms-swapped)
  const given = a.marks !== undefined && parts['G5.1']?.right ? f.ref.unpaired : a.unpaired
  if (a.magnetism !== undefined) parts['G5.2'] = checkMagnetism(s, a.magnetism, given)
  if (a.config !== undefined) parts.G6 = checkConfig(s, a.config)
  const wrongPart = PART_ORDER.find((p) => parts[p] !== undefined && !parts[p]!.right)
  if (wrongPart) return { parts, next: wrongPart }
  const core: MoPart[] = ['G1', 'G2', 'G3', 'G4.1', 'G4.3', ...(f.ref.bondOrder === 0 ? (['G4.4'] as MoPart[]) : []), 'G5.1', 'G5.2', 'G6']
  return { parts, next: core.find((p) => parts[p] === undefined) ?? 'done' }
}

// ---- picks with no species

export type AxisSpot = 'left-nucleus' | 'halfway' | 'right-nucleus' | 'past-right'
export type NodeQuestion = { phase: 'same'; answer: 'bigger' | 'zero' | 'same' } | { phase: 'opposite'; answer: AxisSpot }
/** K0 F0-3 Q2 (one p orbital is 1) and MO-L6 (3 per atom): S23 labels 2px, 2py, 2pz; S24 draws 3 lines per atom. */
export function checkPCount(ask: 'one-p' | 'per-atom', answer: number): Check {
  const right = ask === 'one-p' ? 1 : 3
  if (answer === right) return RIGHT
  if ((ask === 'one-p' && answer === 2) || (ask === 'per-atom' && answer === 6)) return wrong(['p-orbitals-miscounted'], { branch: 'lobes' })
  if (ask === 'per-atom' && answer === 1) return wrong(['p-orbitals-miscounted'], { branch: 'label' })
  return wrong([])
}
const letter = (c: Combination) => (c.startsWith('pi') ? 'pi' : 'sigma')
/** K1: what two atomic orbitals make (combine, 5.5). */
export function checkCombine(a: AoPick, b: AoPick, answer: Combination): Check {
  const right = combine(a, b)
  if (answer === right) return RIGHT
  if (right === 'none') return wrong(['any-two-combine'])
  if (answer === 'none') return wrong(right.endsWith('-star') ? ['out-of-phase-nothing'] : [])
  if (letter(answer) !== letter(right)) return wrong(['sigma-pi-swapped'])
  return wrong(['phase-as-charge'])
}
/** K1: a drawn shape is bonding unless starred (OS 8.4 key terms). */
export function checkShapeLabel(shape: Combination, answer: 'bonding' | 'antibonding'): Check {
  if (shape === 'none') throw new RangeError('no shape to label')
  const right = shape.endsWith('-star') ? 'antibonding' : 'bonding'
  if (answer === right) return RIGHT
  if (answer === 'bonding') return wrong(['node-is-bond'])
  return wrong(shape === 'pi' ? ['pi-node-antibonding'] : [])
}
/** K1, K5, K12: n atomic orbitals make n molecular orbitals (OS 8.4 "six ... from the six atomic p orbitals"). */
export function checkMoCount(aos: number, answer: number): Check {
  if (answer === aos) return RIGHT
  const ideas: MoIdea[] = []
  if (answer < aos) ideas.push('fewer-mos')
  if (aos === 6 && answer === 4) ideas.push('pi-one-orbital')
  return wrong(ideas)
}
/** K1 F1-4, F1-5, F1-I: in-phase waves add between the nuclei; out of phase, the node is halfway (S18; OS 8.4 key terms). */
export function checkNodeAt(q: NodeQuestion): Check {
  if (q.phase === 'same') return q.answer === 'bigger' ? RIGHT : wrong(['in-phase-cancels'])
  return q.answer === 'halfway' ? RIGHT : wrong(['node-at-nucleus'])
}
/** K2 F2-1: σ1s below the atoms' 1s lines, σ*1s above them (S18, S21). */
export function checkSplit(orbital: 'bonding' | 'antibonding', height: 'below' | 'at' | 'above'): Check {
  if (orbital === 'bonding') return height === 'below' ? RIGHT : wrong([height === 'above' ? 'sigma-above-atoms' : 'sigma-level-with-atoms'])
  return height === 'above' ? RIGHT : wrong(['antibonding-below'])
}
/** K5: the levels stacked bottom to top (S24). */
export function checkStack(order: MoOrder, stack: readonly LevelId[]): Check {
  const ref = levelsOf(order).map((l) => l.level)
  if (sameTerms(stack.map((l) => ({ level: l, count: 0 })), ref.map((l) => ({ level: l, count: 0 })))) return RIGHT
  if (stack.length !== ref.length || !ref.every((l) => stack.includes(l))) return wrong([])
  const at = (l: LevelId) => stack.indexOf(l)
  const ideas: MoIdea[] = []
  if (ref.some((l) => isStar(l) && at(l) < at(partnerOf(l)))) ideas.push('antibonding-below')
  if (order !== '1s' && (at('sigma2s-star') > at('sigma2p') || at('sigma2s-star') > at('pi2p'))) ideas.push('bonding-first')
  return wrong(ideas)
}

// ---- what each idea predicts

/** A whole step's parts, for firesOn. */
function partsOf(step: MoStep | MoPart): MoPart[] {
  if (step === 'G3c') return ['G3c.move', 'G3c.dir']
  if (step === 'G4') return ['G4.1', 'G4.2', 'G4.3', 'G4.4']
  if (step === 'G5') return ['G5.1', 'G5.2']
  return [step]
}
/** For predicted, which gives one value per idea: a whole G4 is its bond order (G4.3), a whole G5 its count (G5.1). */
function normalStep(step: MoStep | MoPart): MoPart | 'G3c' {
  if (step === 'G4') return 'G4.3'
  if (step === 'G5') return 'G5.1'
  return step
}
/** For one species and step or part, the wrong answer each idea gives, only where it differs from the right one
 *  (engine.md §6.1). G4.2 is 'nb:na'; G3 a boardKey; G6 a configText; G7 the moKey each idea picks as the stronger
 *  bond in "this ion vs its neutral parent". G3c and G4.1 are judged per move or per drop and give nothing here. */
export function predicted(s: MoSpecies, step: MoStep | MoPart): Partial<Record<MoIdea, number | string>> {
  const f = factsOf(s)
  const out: Partial<Record<MoIdea, number | string>> = {}
  const put = (i: MoIdea, x: number | string) => {
    if (out[i] === undefined) out[i] = x
  }
  const { bonding: B, antibonding: A, bondOrder: bo, unpaired: U } = f.ref
  switch (normalStep(step)) {
    case 'G1':
      for (const [i, ns] of totalForms(f)) if (ns[0] !== undefined && i !== 'charge-per-atom' && i !== 'core-counted') put(i, ns[0])
      for (const [i, ns] of totalForms(f)) {
        // the catalog's numbers: 10 is 2v − 2q, 07 is 2Z − q
        if (i === 'charge-per-atom' && 2 * f.v - 2 * f.q !== f.n) put(i, 2 * f.v - 2 * f.q)
        if (i === 'core-counted' && ns.includes(2 * f.z - f.q)) put(i, 2 * f.z - f.q)
      }
      break
    case 'G2':
      for (const pick of ['mixed', 'unmixed', '1s'] as const) {
        const c = checkOrder(s, pick)
        if (!c.right) for (const i of c.ideas) put(i, pick)
      }
      break
    case 'G3':
      for (const [i, b] of Object.entries(candidateFills(f.n, f.order)) as [MoIdea, Fill][]) put(i, boardKey(b, f.order))
      break
    case 'G4.2': {
      const pair = (nb: number, na: number) => `${nb}:${na}`
      const rightPair = pair(B, A)
      const lb = filledLevels(f.ref, true).levels
      const la = filledLevels(f.ref, false).levels
      const tPi = f.at('pi2p')
      const tPiStar = f.at('pi2p-star')
      const forms: [MoIdea, string, boolean][] = [
        ['antibonding-ignored', pair(B, 0), A > 0],
        ['antibonding-added', pair(f.n, 0), A > 0],
        ['low-star-bonding', pair(B + f.sStar, A - f.sStar), f.sStar > 0],
        ['pi-one-orbital', pair(B - (tPi >= 3 ? tPi - 2 : 0), A - (tPiStar >= 3 ? tPiStar - 2 : 0)), tPi >= 3 || tPiStar >= 3],
        ['core-counted', pair(B + 2, A + 2), f.period === 2],
        ['tallies-swapped', pair(A, B), A !== B],
        ['levels-not-electrons', pair(lb, la), true],
      ]
      for (const [i, x, on] of forms) if (on && x !== rightPair) put(i, x)
      break
    }
    case 'G4.3':
      for (const [i, ns] of bondOrderForms(f)) put(i, ns[0]!)
      break
    case 'G4.4':
      if (bo === 0) put(antibondingOrbitals(f.ref).some((k) => cnt(f.ref.fill, k) === 0) ? 'antibonding-not-all-full' : 'bonding-is-enough', 'forms')
      else if (A > 0) put('any-antibonding-breaks', 'no-bond')
      break
    case 'G5.1':
      if (f.n % 2 === 0 && U > 0) put('even-means-paired', 0)
      if (f.n % 2 === 1) put('odd-can-be-paired', 0)
      if (levelsWithSingles(f.ref) !== U) put('counted-levels', levelsWithSingles(f.ref))
      if (topLevelElectrons(f.ref) !== U) put('top-level-electrons', topLevelElectrons(f.ref))
      break
    case 'G5.2':
      if (f.n % 2 === 0 && U > 0) put('even-means-paired', 'diamagnetic')
      if (f.n % 2 === 1) put('odd-can-be-paired', 'diamagnetic')
      put('terms-swapped', f.ref.magnetism === 'paramagnetic' ? 'diamagnetic' : 'paramagnetic')
      break
    case 'G6':
      put('atom-config', atomConfigText(atomGroundFill(f.el)))
      for (const [i, t] of configForms(f)) put(i, configText(t))
      break
    case 'G7': {
      if (f.q === 0) break
      const parent: MoSpecies = { atoms: [f.el, f.el], charge: 0 }
      const pb = fill(parent).bondOrder
      if (pb === bo) break
      const rightKey = bo > pb ? moKey(s) : moKey(parent)
      const more = f.q < 0 ? moKey(s) : moKey(parent)
      if (more !== rightKey) put('more-electrons-stronger', more)
      if (f.q > 0 && bo < pb) put('removing-strengthens', moKey(s))
      if (f.q < 0 && bo > pb) put('removing-strengthens', moKey(parent))
      break
    }
    default:
      break
  }
  return out
}

/** The steps each idea belongs to (engine.md §6.2's step column). K-only picks and more-pi-weaker have none. */
const FACES: Partial<Record<MoIdea, readonly (MoPart | 'G3c')[]>> = {
  'atomic-number': ['G1'], 'helium-as-8': ['G1'], 'full-shells': ['G1'], 'one-atom': ['G1'], 'core-counted': ['G1', 'G4.2'],
  'charge-left-out': ['G1'], 'charge-wrong-way': ['G1'], 'charge-per-atom': ['G1'], 'short-of-8': ['G1'], 'p-only': ['G1'],
  'unpaired-atom': ['G1'], 'subscript-as-count': ['G1'], 'full-shell-zero': ['G1'],
  'sigma-below-pi': ['G2'], 'mixed-everywhere': ['G2'], 'order-by-electron-count': ['G2'], 'charge-changes-order': ['G2'],
  'one-s-on-period-2': ['G2'], 'period-2-order-for-1s': ['G2'],
  'left-on-atoms': ['G3'], 'wrong-total': ['G3'], 'spread-across-levels': ['G3'], 'bonding-first': ['G3'], 'top-first': ['G3'],
  'other-order': ['G3'], 'pi-one-orbital': ['G3', 'G4.2', 'G5.1', 'G6'], 'gap-at-bottom': ['G3', 'G3c.move'], 'skipped-level': ['G3'],
  'paired-early': ['G3'], 'singles-opposite': ['G3'], 'same-spin-pair': ['G3'], 'over-full': ['G3'], 'added-too-high': ['G3', 'G3c.move'],
  'pi-node-antibonding': ['G4.1'], 'sort-swapped': ['G4.1'], 'low-star-bonding': ['G4.1', 'G4.2', 'G4.3'], 'antibonding-added': ['G4.1', 'G4.2', 'G4.3'],
  'antibonding-ignored': ['G4.2', 'G4.3'], 'not-halved': ['G4.3'], rounded: ['G4.3'], backwards: ['G4.3'], 'tallies-swapped': ['G4.2'],
  'levels-not-electrons': ['G4.2', 'G4.3'], 'antibonding-not-all-full': ['G4.4'], 'bonding-is-enough': ['G4.4'], 'any-antibonding-breaks': ['G4.4'],
  'even-means-paired': ['G5.1', 'G5.2'], 'odd-can-be-paired': ['G5.1', 'G5.2'], 'paired-marked': ['G5.1'], 'half-pair-marked': ['G5.1'],
  'counted-levels': ['G5.1'], 'top-level-electrons': ['G5.1'], 'terms-swapped': ['G5.2'],
  'other-order-config': ['G6'], 'per-orbital-count': ['G6'], 'atom-config': ['G6'], 'empty-listed': ['G6'], 'core-listed': ['G6'],
  'config-of-wrong-total': ['G6'], 'capacity-superscript': ['G6'], 'star-before-partner': ['G6'], 'term-count': ['G6'],
  'length-backwards': ['G7'], 'more-electrons-stronger': ['G7', 'G3c.dir'], 'removing-strengthens': ['G7', 'G3c.dir'], 'no-bond-ranked': ['G7'],
  'one-changes-nothing': ['G3c.dir'],
}

/** Whether the idea gives a wrong answer on this species at this step. */
function firesAt(idea: MoIdea, s: MoSpecies, step: MoPart | 'G3c'): boolean {
  const f = factsOf(s)
  const has = (st: MoStep | MoPart) => predicted(s, st)[idea] !== undefined
  const ref = f.ref
  const lvl = (l: LevelId) => levelIndex(f.order, l)
  switch (step) {
    case 'G1':
      return has('G1') || totalForms(f).some(([i]) => i === idea) || atomForms(f.el, true).some(([i]) => i === idea)
    case 'G2':
    case 'G4.3':
    case 'G4.4':
    case 'G5.2':
      return has(step)
    case 'G4.2':
      if (idea === 'levels-not-electrons') {
        const lb = filledLevels(ref, true)
        const la = filledLevels(ref, false)
        return [lb.levels, lb.orbitals].some((x) => [la.levels, la.orbitals].some((y) => x !== ref.bonding || y !== ref.antibonding))
      }
      return has('G4.2')
    case 'G3': {
      if (has('G3')) return true
      if (idea === 'left-on-atoms' || idea === 'wrong-total') return true
      if (idea === 'same-spin-pair') return f.n >= 2
      if (idea === 'over-full') return f.n >= 3
      if (idea === 'skipped-level') return f.n < (f.order === '1s' ? 4 : 16)
      if (idea === 'paired-early' || idea === 'singles-opposite') return levelsOf(f.order).some((l) => l.kind === 'pi' && f.at(l.level) === 2)
      if (idea === 'gap-at-bottom' && f.q > 0) {
        // the parent's fill with the missing electrons taken from the lowest occupied orbitals instead of the top
        const parent = fillCount(2 * f.v, f.order)
        const ls = levelsOf(f.order)
        const top = Math.max(...ls.map((l, i) => (l.orbitals.some((k) => cnt(parent, k) > 0) ? i : -1)))
        const lowKeys = ls.slice(0, top).flatMap((l) => [...l.orbitals])
        return sum(lowKeys.map((k) => cnt(parent, k))) >= f.q && f.q > 0 && top > 0
      }
      if (idea === 'added-too-high' && f.q < 0) {
        const top = Math.max(...levelsOf(f.order).map((l, i) => (f.at(l.level) > 0 ? i : -1)))
        return top < levelsOf(f.order).length - 1
      }
      return false
    }
    case 'G3c.move': {
      if (idea === 'gap-at-bottom') {
        const ch = electronChange(s, -1)
        return ch !== null && lvl(ch.level) > 0
      }
      if (idea === 'added-too-high') {
        const ch = electronChange(s, 1)
        return ch !== null && lvl(ch.level) < levelsOf(f.order).length - 1
      }
      return false
    }
    case 'G3c':
    case 'G3c.dir': {
      const changes = ([1, -1] as const).map((d) => ({ d, ch: electronChange(s, d) })).filter((x) => x.ch !== null)
      if (idea === 'one-changes-nothing') return changes.length > 0
      // more-electrons: the bond order falls on an add or rises on a take-away; removing: the reverse
      const weakensOnAdd = (d: 1 | -1, before: number, after: number) => (d === 1 ? after < before : after > before)
      if (idea === 'more-electrons-stronger') return changes.some(({ d, ch }) => weakensOnAdd(d, ch!.before, ch!.after))
      if (idea === 'removing-strengthens') return changes.some(({ d, ch }) => !weakensOnAdd(d, ch!.before, ch!.after))
      return false
    }
    case 'G4.1': {
      const tally = ref.tally
      if (idea === 'pi-node-antibonding') return f.at('pi2p') > 0
      if (idea === 'sort-swapped') return tally.some((t) => t.bonding && t.level !== 'pi2p')
      if (idea === 'low-star-bonding' || idea === 'antibonding-added') {
        return tally.some((t) => !t.bonding && (() => {
          const c = checkSort(s, t.level, 'bonding')
          return !c.right && c.ideas.includes(idea)
        })())
      }
      return false
    }
    case 'G5.1':
      if (has('G5.1')) return true
      if (idea === 'paired-marked') return levelsOf(f.order).some((l) => l.orbitals.some((k) => cnt(ref.fill, k) === 2))
      if (idea === 'half-pair-marked') return levelsOf(f.order).some((l) => l.kind === 'pi' && l.orbitals.every((k) => cnt(ref.fill, k) === 1))
      if (idea === 'pi-one-orbital') return levelsOf(f.order).some((l) => l.kind === 'pi' && f.at(l.level) >= 2)
      return false
    case 'G6':
      return has('G6') || idea === 'term-count'
    case 'G7': {
      if (has('G7')) return true
      if (f.q === 0) return false
      const pb = fill({ atoms: [f.el, f.el], charge: 0 }).bondOrder
      if (idea === 'length-backwards') return pb !== ref.bondOrder && pb > 0 && ref.bondOrder > 0
      if (idea === 'no-bond-ranked') return (pb === 0) !== (ref.bondOrder === 0)
      return false
    }
    default:
      return false
  }
}
/** Members of the list on which the idea gives a wrong answer at all (A's "Fires on"). Without a step, any step the
 *  idea belongs to. For G4.1 a species counts when it has a filled level the idea fires on. */
export function firesOn(idea: MoIdea, list: readonly MoSpecies[], step?: MoStep | MoPart): readonly MoSpecies[] {
  const steps = step === undefined ? (FACES[idea] ?? []) : partsOf(step)
  return list.filter((s) => steps.some((st) => firesAt(idea, s, st)))
}
/** A fill as one ASCII string: occupied orbitals bottom to top with counts, a degenerate set sorted high to low
 *  onto -y then -z, so which π orbital holds a single never changes it. */
export function boardKey(f: Fill, order: MoOrder): string {
  const parts: string[] = []
  for (const l of levelsOf(order)) {
    const cs = l.orbitals.map((k) => cnt(f, k)).sort((a, b) => b - a)
    l.orbitals.forEach((k, i) => {
      if (cs[i]! > 0) parts.push(`${k}:${cs[i]}`)
    })
  }
  return parts.join(',')
}
