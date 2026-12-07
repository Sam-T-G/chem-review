// Practice's question parts (M-PRACTICE, W5; plan C-practice/practice.md §3, §4, §6.1, §7.3, §7.7): one `Ask` per part a
// student answers, built for a species (or an orbital pair, an element, a series), with its choices, its right answer,
// the try that hands the answer over, and the coach face whose card a wrong answer gets. `judge` asks the engine
// (src/chem/mo-assess.ts) and returns the ideas it names; this file decides only what is asked and how the answer is
// read (MO2). Pure; imports the engine and the pool. The words for each ask are in words.ts and cards.ts.
import {
  againstMeasured, boText, chargesForBondOrder, combine, electronChange, fill, fillCount, levelsOf, moKey, orderFor, otherOrder, parseHalf, unpairedCount,
  valenceElectrons, type AoPick, type Combination, type ConfigChipTerm, type ConfigTerm, type Fill, type LevelId, type MoAtom, type MoOrder, type MoSpecies,
} from '../../../chem/mo'
import {
  assessFill, checkBondOrder, checkChange, checkCombine, checkConfig, checkMagnetism, checkOrder, checkRanking, checkStack, checkStrongest, checkTallies, checkTotal,
  checkUnpaired, type Check, type FactValue, type MoIdea,
} from '../../../chem/mo-assess'
import { has, magnetismOpen, pickOne, rowSpecies, shuffle, smallSheet, sp, TIERS, type Known, type PairRow } from './pool'

// ---------------------------------------------------------------------------------------------
// the shape of a part

/** What a part asks (one per QT and half of a QT, §3.1). */
export type AskKind =
  | 'valence' // QT0
  | 'order' // QT7, three-way or the two-way small-sheet pick
  | 'bo' // QT5 (typed on a sheet, 7 choices in the quiz), QT11, QT13's second part
  | 'tallies' // QT2
  | 'unpaired' // QT8 count (typed on a sheet, 0 to 3 in the quiz)
  | 'magnetism' // QT8 para or dia
  | 'paired' // QT15 yes or no
  | 'config' // QT10 (built on a sheet, 4 strings in the quiz)
  | 'move' // QT9 orbital
  | 'dir' // QT9 up, down or same
  | 'pair' // QT1: the picture, 5 choices
  | 'pairPic' // QT1's second kind: the result named, 3 pictures
  | 'mistake' // QT3 the level
  | 'rule' // QT3 the rule
  | 'stack' // QT6 the 6 chips in order
  | 'charge' // QT14
  | 'stronger' // QT13 the species pick (same element), or the cross-element highest bond order
  | 'rank' // QT12 the rail
  | 'stable' // QT12's most stable pick
  | 'longest' // QT12's longest bond pick
  | 'fill' // QT4 the board

export type Choice = { value: string; label: string }

/** One part. `right` is the answer in the form `judge` reads (a number as text, a choice value, 'b:a' for tallies,
 *  a configuration's text, level ids joined by ','). `last` is the try that hands the answer over (wrong-ideas.md §1.4):
 *  1 on a two-way pick, then the quiz's TRIES = 2 or the sheet's 3 on a number and 2 on a three-way pick. */
export type Ask = {
  kind: AskKind
  /** The species asked about (moKey), or null (an orbital pair; a charge item names its element in `el`). */
  key: string | null
  el?: MoAtom
  choices: readonly Choice[] | null
  right: string
  last: number
  /** The planted mistake (QT3), the move (QT9), the series (QT12, QT13), the bond order asked (QT14), the pair (QT1). */
  plant?: Plant
  delta?: 1 | -1
  keys?: readonly string[]
  bo?: number
  pair?: PairRow
  /** The length pick's form: 'd0' on a series with a bond order 0 member (§3.4). */
  part?: 'd' | 'd0'
}

export type Verdict = { right: boolean; ideas: readonly MoIdea[]; facts?: Readonly<Record<string, FactValue>> }
const RIGHT: Verdict = { right: true, ideas: [] }
const fromCheck = (c: Check): Verdict => (c.right ? RIGHT : { right: false, ideas: c.ideas, facts: c.facts })

/** Tries before the answer is handed over (§7.4, §6.1): the quiz gives every part 2 (a two-way part 1); the sheet gives a
 *  number 3, a three-way pick 2 and a two-way pick 1 (D-0035, L3). */
export const QUIZ_TRIES = 2
export function lastTry(choices: number | null, quiz: boolean): number {
  if (choices === 2) return 1
  if (quiz) return QUIZ_TRIES
  if (choices === null) return 3
  return Math.max(1, Math.min(3, choices - 1))
}

// ---------------------------------------------------------------------------------------------
// values shown as choices

/** The bond orders the quiz offers (§7.3): 0, ½, 1, 1½, 2, 2½, 3. */
export const BOND_ORDERS: readonly number[] = [0, 0.5, 1, 1.5, 2, 2.5, 3]
export const boChoices = (): Choice[] => BOND_ORDERS.map((b) => ({ value: String(b), label: boText(b) }))
/** The diagram picks (§6.1) by value; labels come from words.ts. */
export const ORDER_VALUES: readonly MoOrder[] = ['1s', 'mixed', 'unmixed']

/** A configuration as the chip builder and the choice rows hold it. */
export const termsText = (t: readonly { level: string; count: number }[]): string => t.map((x) => `(${LEVEL_TEXT[x.level] ?? x.level})^${x.count}`).join('')

// ---------------------------------------------------------------------------------------------
// builders

export function valenceAsk(key: string, quiz = false): Ask {
  return { kind: 'valence', key, choices: null, right: String(valenceElectrons(sp(key))), last: lastTry(null, quiz) }
}

/** QT7. A small sheet (4 or fewer period 2 valence electrons) asks "1s diagram or period 2 diagram" (§6.1, §3.3 rule 3). */
export function orderAsk(key: string, quiz = false): Ask {
  const s = sp(key)
  const two = smallSheet(s)
  const choices: Choice[] = two ? [{ value: '1s', label: '1s' }, { value: 'p2', label: 'p2' }] : ORDER_VALUES.map((o) => ({ value: o, label: o }))
  return { kind: 'order', key, choices, right: two ? 'p2' : orderFor(s), last: lastTry(choices.length, quiz) }
}

/** QT5: typed on a sheet (`choices` null), or one of the 7 bond orders in the quiz. */
export function boAsk(key: string, quiz = false): Ask {
  const choices = quiz ? boChoices() : null
  return { kind: 'bo', key, choices, right: String(fill(sp(key)).bondOrder), last: lastTry(choices?.length ?? null, quiz) }
}

export function talliesAsk(key: string): Ask {
  const f = fill(sp(key))
  return { kind: 'tallies', key, choices: null, right: `${f.bonding}:${f.antibonding}`, last: QUIZ_TRIES }
}

/** QT8's count: typed on a sheet, 0 to 3 in the quiz. */
export function unpairedAsk(key: string, quiz = false): Ask {
  const choices = quiz ? [0, 1, 2, 3].map((n) => ({ value: String(n), label: String(n) })) : null
  return { kind: 'unpaired', key, choices, right: String(fill(sp(key)).unpaired), last: lastTry(choices?.length ?? null, quiz) }
}

/** QT8's two-way pick: first pick final (§3.3 rule 2). */
export function magnetismAsk(key: string): Ask {
  const choices = [{ value: 'paramagnetic', label: 'paramagnetic' }, { value: 'diamagnetic', label: 'diamagnetic' }]
  return { kind: 'magnetism', key, choices, right: fill(sp(key)).magnetism, last: 1 }
}

/** QT15's first part, one stem for every species (PM change 5): "Is every electron in {S} paired?" */
export function pairedAsk(key: string): Ask {
  const choices = [{ value: 'yes', label: 'yes' }, { value: 'no', label: 'no' }]
  return { kind: 'paired', key, choices, right: fill(sp(key)).unpaired === 0 ? 'yes' : 'no', last: 1 }
}

/** QT10 built with the chips on a sheet. */
export function configAsk(key: string): Ask {
  return { kind: 'config', key, choices: null, right: termsText(fill(sp(key)).config), last: 3 }
}

/** QT10 in the quiz: 4 strings, the right one, the other order's, core 1s added, and the charge the wrong way (or one
 *  electron off on a neutral molecule); a string that equals another, or the right one, is replaced by the next
 *  candidate, so the set always holds exactly one right string (M-0014). Seeded order. */
export function configChoiceAsk(key: string, seed: number): [Ask, number] {
  const s = sp(key)
  const f = fill(s)
  const right = termsText(f.config)
  const order = f.order
  const other = otherOrder(order)
  const termsOfFill = (n: number, o: MoOrder): ConfigTerm[] => {
    const x = fillCount(n, o)
    const out: ConfigTerm[] = []
    for (const l of levelsOf(o)) {
      const c = l.orbitals.reduce((a, k) => a + (x[k]?.length ?? 0), 0)
      if (c > 0) out.push({ level: l.level, count: c })
    }
    return out
  }
  const cap = order === '1s' ? 4 : 16
  const cands: string[] = []
  if (other) cands.push(termsText(termsOfFill(f.electrons, other)))
  if (order !== '1s') cands.push(termsText([{ level: 'sigma1s', count: 2 }, { level: 'sigma1s-star', count: 2 }, ...f.config]))
  const flipped = f.electrons + 2 * s.charge
  if (s.charge !== 0 && flipped >= 1 && flipped <= cap) cands.push(termsText(termsOfFill(flipped, order)))
  for (const d of [1, -1, 2, -2, 3, -3]) if (f.electrons + d >= 1 && f.electrons + d <= cap) cands.push(termsText(termsOfFill(f.electrons + d, order)))
  // a π level written per orbital, the last resort for a short list (W-MO-46's form)
  cands.push(termsText(f.config.map((t) => (t.level.startsWith('pi') && t.count >= 2 ? { level: t.level, count: Math.ceil(t.count / 2) } : t))))
  cands.push(termsText([...f.config].reverse()))
  const wrongs: string[] = []
  for (const c of cands) if (c !== right && !wrongs.includes(c) && wrongs.length < 3) wrongs.push(c)
  const [list, next] = shuffle([right, ...wrongs], seed)
  return [{ kind: 'config', key, choices: list.map((v) => ({ value: v, label: v })), right, last: QUIZ_TRIES }, next]
}

/** QT9's two halves: the orbital (the species' levels in its diagram order, π pairs one chip) and the direction. */
export function moveAsk(key: string, delta: 1 | -1, quiz = false): Ask {
  const s = sp(key)
  const ch = electronChange(s, delta)
  if (!ch) throw new Error(`practice: no move ${delta} on ${key}`)
  const choices = levelsOf(orderFor(s)).map((l) => ({ value: l.level, label: l.level }))
  return { kind: 'move', key, delta, choices, right: ch.level, last: lastTry(choices.length, quiz) }
}
export function dirAsk(key: string, delta: 1 | -1): Ask {
  const ch = electronChange(sp(key), delta)!
  const right = ch.after > ch.before ? 'up' : ch.after < ch.before ? 'down' : 'same'
  const choices = ['up', 'down', 'same'].map((v) => ({ value: v, label: v }))
  return { kind: 'dir', key, delta, choices, right, last: 2 }
}

// ---- QT1, the orbital pairs (§7.1): each row's two atomic orbitals as drawn. A phase is the sign of the lobe that faces
// the other atom (S19), so 1 and 1 overlap in phase
export const PAIR_PICKS: Readonly<Record<PairRow, readonly [AoPick, AoPick]>> = {
  'ss-in': [{ ao: 's', phase: 1 }, { ao: 's', phase: 1 }],
  'ss-out': [{ ao: 's', phase: 1 }, { ao: 's', phase: -1 }],
  'pp-end-in': [{ ao: 'px', phase: 1 }, { ao: 'px', phase: 1 }],
  'pp-end-out': [{ ao: 'px', phase: 1 }, { ao: 'px', phase: -1 }],
  'pp-side-in': [{ ao: 'py', phase: 1 }, { ao: 'py', phase: 1 }],
  'pp-side-out': [{ ao: 'py', phase: 1 }, { ao: 'py', phase: -1 }],
  'pp-cross': [{ ao: 'px', phase: 1 }, { ao: 'py', phase: 1 }],
}
export const COMBINATIONS: readonly Combination[] = ['sigma', 'sigma-star', 'pi', 'pi-star', 'none']
export const pairResult = (p: PairRow): Combination => combine(...PAIR_PICKS[p])
export function pairAsk(p: PairRow): Ask {
  return { kind: 'pair', key: null, pair: p, choices: COMBINATIONS.map((c) => ({ value: c, label: c })), right: pairResult(p), last: QUIZ_TRIES }
}
/** QT1's second kind: the result named, 3 pictures (the row's own pair and two others that make something else). */
export function pairPicAsk(p: PairRow, seed: number): [Ask, number] {
  const want = pairResult(p)
  const others = (Object.keys(PAIR_PICKS) as PairRow[]).filter((x) => pairResult(x) !== want)
  let s = seed
  let a: PairRow
  ;[a, s] = pickOne(others, s)
  let b: PairRow
  ;[b, s] = pickOne(others.filter((x) => x !== a), s)
  const [list, next] = shuffle([p, a, b], s)
  return [{ kind: 'pairPic', key: null, pair: p, choices: list.map((x) => ({ value: x, label: x })), right: p, last: QUIZ_TRIES }, next]
}

// ---- QT3, find the mistake (§3.1): a filled diagram with one planted mistake
export type Plant =
  /** One electron moved from the top level up to a higher empty level: the level holding it breaks "Lowest level first". */
  | { rule: 'lowest'; level: LevelId; fill: Readonly<Record<string, readonly ('up' | 'down')[]>> }
  /** Two electrons with the same spin in one orbital: "Two per orbital". */
  | { rule: 'two'; level: LevelId; fill: Readonly<Record<string, readonly ('up' | 'down')[]>> }
  /** A π level's two electrons in one of its orbitals while the other is empty: "One each before pairing". */
  | { rule: 'one'; level: LevelId; fill: Readonly<Record<string, readonly ('up' | 'down')[]>> }

/** The mistakes a species can carry, for the lessons known: lowest-first and two-per-orbital from L3, one-each from L8. */
export function plantsFor(key: string, k: Known): Plant[] {
  const s = sp(key)
  const f = fill(s)
  const order = f.order
  const levels = levelsOf(order)
  const out: Plant[] = []
  const base = (): Record<string, ('up' | 'down')[]> => Object.fromEntries(Object.entries(f.fill).map(([o, e]) => [o, [...(e ?? [])]]))
  // lowest first: the top electron moves to the first level above the top that is empty
  const filled = levels.filter((l) => l.orbitals.some((o) => (f.fill[o]?.length ?? 0) > 0))
  const top = filled[filled.length - 1]
  const topAt = top ? levels.indexOf(top) : -1
  const above = levels.slice(topAt + 1).find((l) => l.orbitals.every((o) => (f.fill[o]?.length ?? 0) === 0))
  if (top && above) {
    const x = base()
    const from = [...top.orbitals].reverse().find((o) => (x[o]?.length ?? 0) > 0)!
    x[from] = x[from]!.slice(0, -1)
    x[above.orbitals[0]!] = ['up']
    out.push({ rule: 'lowest', level: above.level, fill: x })
  }
  // two per orbital: a full σ orbital drawn with both arrows up
  const full = levels.find((l) => l.kind === 'sigma' && (f.fill[l.orbitals[0]!]?.length ?? 0) === 2)
  if (full) {
    const x = base()
    x[full.orbitals[0]!] = ['up', 'up']
    out.push({ rule: 'two', level: full.level, fill: x })
  }
  // one each before pairing: a π level holding exactly 2 drawn as (2, 0), only after L8 (§2.6)
  if (has(k, 8)) {
    const pi = levels.find((l) => l.kind === 'pi' && l.orbitals.reduce((a, o) => a + (f.fill[o]?.length ?? 0), 0) === 2)
    if (pi) {
      const x = base()
      x[pi.orbitals[0]!] = ['up', 'down']
      x[pi.orbitals[1]!] = []
      out.push({ rule: 'one', level: pi.level, fill: x })
    }
  }
  return out
}
export function mistakeAsk(key: string, plant: Plant): Ask {
  const choices = levelsOf(orderFor(sp(key))).map((l) => ({ value: l.level, label: l.level }))
  return { kind: 'mistake', key, plant, choices, right: plant.level, last: QUIZ_TRIES }
}
export const RULES = ['lowest', 'two', 'one'] as const
/** The rule pick: "One each before pairing" only once L8 has taught it for molecules (§2.6). */
export function ruleAsk(key: string, plant: Plant, k?: Known): Ask {
  const rules = RULES.filter((r) => r !== 'one' || !k || has(k, 8))
  return { kind: 'rule', key, plant, choices: rules.map((r) => ({ value: r, label: r })), right: plant.rule, last: QUIZ_TRIES }
}

/** QT6: the six period 2 levels as chips (π2p and π*2p one chip each, C-m5), in the element's order. */
export function stackAsk(el: MoAtom): Ask {
  const s: MoSpecies = { atoms: [el, el], charge: 0 }
  const levels = levelsOf(orderFor(s)).map((l) => l.level)
  return { kind: 'stack', key: moKey(s), el, choices: [...levels].sort().map((l) => ({ value: l, label: l })), right: levels.join(','), last: QUIZ_TRIES }
}

/** QT14: "What charge on X2 gives bond order y?", only where one charge from 2− to 2+ gives it (§3.3 rule 7). */
export const CHARGES: readonly number[] = [-2, -1, 0, 1, 2]
/** §5.1's items: HW Q47's own (F2 → 2) and the rotation it names. Every one has one charge from 2− to 2+ (checked by
 *  chargeAsk); N2 → 2 has two and is never asked (§3.3 rule 7). */
const CHARGE_ITEMS: Readonly<Partial<Record<MoAtom, readonly number[]>>> = { F: [2], O: [3, 1], C: [3], B: [2] }
export function chargeItems(el: MoAtom): number[] {
  return [...(CHARGE_ITEMS[el] ?? [])]
}
/** A pool key without the engine's range check (H2 2+ has no electrons and no key). */
const keyFor = (el: MoAtom, q: number): string => `${el.toLowerCase()}2${q > 0 ? `-p${q}` : q < 0 ? `-m${-q}` : ''}`
export function chargeAsk(el: MoAtom, bo: number): Ask {
  const qs = chargesForBondOrder(el, bo).filter((q) => CHARGES.includes(q) && !!TIERS[keyFor(el, q)])
  if (qs.length !== 1) throw new Error(`practice: ${el}2 bond order ${bo} has ${qs.length} charges`)
  return { kind: 'charge', key: null, el, bo, choices: CHARGES.filter((q) => !!TIERS[keyFor(el, q)]).map((q) => ({ value: String(q), label: String(q) })), right: String(qs[0]), last: QUIZ_TRIES }
}

/** M-SRC (SOURCES-2026-11-30 §Q37, lead ruling): a strength or length pick never holds a pair whose measured values
 *  run against the rule (Li2 and Li2+ for strength, C2 and C2- for length; MEASURED_AGAINST_RULE). */
function measuredGuard(keys: readonly string[], key: 'bond-strength' | 'bond-length'): void {
  if (againstMeasured(keys.map(sp), key)) throw new Error(`practice: ${keys.join(',')} runs against measured data for ${key}`)
}

/** QT13's species pick: two of one element ("Which has the stronger bond?"), or a cross-element series ("Which has the
 *  highest bond order?", §3.4). One species holds the highest bond order. */
export function strongerAsk(keys: readonly string[]): Ask {
  measuredGuard(keys, 'bond-strength')
  const bos = keys.map((k) => fill(sp(k)).bondOrder)
  const top = Math.max(...bos)
  if (bos.filter((b) => b === top).length !== 1) throw new Error(`practice: a tie at the top of ${keys.join(',')}`)
  return { kind: 'stronger', key: null, keys, choices: keys.map((k) => ({ value: k, label: k })), right: keys[bos.indexOf(top)]!, last: lastTry(keys.length, true) }
}

/** QT12 on a series sheet: the rank (ties as one group, highest first), the most stable pick and the length pick. */
export function rankAsk(keys: readonly string[]): Ask {
  const by = [...new Set(keys.map((k) => fill(sp(k)).bondOrder))].sort((a, b) => b - a)
  const groups = by.map((b) => keys.filter((k) => fill(sp(k)).bondOrder === b).sort())
  return { kind: 'rank', key: null, keys, choices: null, right: groups.map((g) => g.join('=')).join('>'), last: Math.max(1, Math.min(3, keys.length - 1)) }
}
export function stableAsk(keys: readonly string[]): Ask {
  const a = strongerAsk(keys)
  return { ...a, kind: 'stable', last: lastTry(keys.length, false) }
}
/** The longest bond: the lowest bond order above 0, unique (§3.4). On a set with a bond order 0 member the prompt is the
 *  "Of the ones that form a bond" form and the bond order 0 card stays a choice. */
export function longestAsk(keys: readonly string[]): Ask {
  measuredGuard(keys, 'bond-length')
  const bos = keys.map((k) => fill(sp(k)).bondOrder)
  const bonded = bos.filter((b) => b > 0)
  const low = Math.min(...bonded)
  if (bonded.filter((b) => b === low).length !== 1) throw new Error(`practice: a tie at the bottom of ${keys.join(',')}`)
  return { kind: 'longest', key: null, keys, part: bos.includes(0) ? 'd0' : 'd', choices: keys.map((k) => ({ value: k, label: k })), right: keys[bos.indexOf(low)]!, last: lastTry(keys.length, false) }
}

export function fillAsk(key: string): Ask {
  return { kind: 'fill', key, choices: null, right: '', last: 3 }
}

// ---------------------------------------------------------------------------------------------
// reading an answer

/** A typed bond order: the number, or why the entry is not a try (§6.2: text that is not a number, or not a half). */
export function readBondOrder(text: string): { ok: true; value: number } | { ok: false; why: 'format' | 'not-half' | 'empty' } {
  if (!text.trim()) return { ok: false, why: 'empty' }
  const p = parseHalf(text)
  if (p.ok) return p
  return { ok: false, why: p.why === 'not-half' ? 'not-half' : 'format' }
}
/** A typed whole number, or null when the box holds no number (an empty box or text is not a try). */
export function readWhole(text: string): number | null {
  const t = text.trim()
  return /^\d{1,2}$/.test(t) ? Number(t) : null
}

/** The configuration typed with the chips as terms. */
export function configTerms(text: string): ConfigChipTerm[] {
  const out: ConfigChipTerm[] = []
  for (const m of text.matchAll(/\(([^)]+)\)\^(\d+)/g)) {
    const level = LEVEL_BY_TEXT[m[1]!]
    if (level) out.push({ level, count: Number(m[2]) })
  }
  return out
}
const LEVEL_BY_TEXT: Readonly<Record<string, LevelId | '1s' | '2s' | '2p'>> = {
  'σ1s': 'sigma1s', 'σ*1s': 'sigma1s-star', 'σ2s': 'sigma2s', 'σ*2s': 'sigma2s-star', 'σ2p': 'sigma2p', 'π2p': 'pi2p', 'π*2p': 'pi2p-star', 'σ*2p': 'sigma2p-star',
  '1s': '1s', '2s': '2s', '2p': '2p',
}
/** A level's name as the draft writes it ('σ*2p'), by level id. */
const LEVEL_TEXT: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(LEVEL_BY_TEXT).map(([t, l]) => [l, t]))

/** Judge an answer (in the form `Ask.right` uses). The engine names the idea; on a pick that two ideas share the
 *  catalog's collision cards decide (cards.ts). */
export function judge(a: Ask, value: string, cx: { unpairedGiven?: number } = {}): Verdict {
  const s = a.key ? sp(a.key) : null
  switch (a.kind) {
    case 'valence': {
      const n = Number(value)
      return fromCheck(checkTotal(s!, n))
    }
    case 'order': {
      if (value === a.right) return RIGHT
      if (value === 'p2') return fromCheck(checkOrder(s!, 'mixed'))
      return fromCheck(checkOrder(s!, value as MoOrder))
    }
    case 'bo':
      return fromCheck(checkBondOrder(s!, Number(value)))
    case 'tallies': {
      const [b, x] = value.split(':').map(Number)
      return fromCheck(checkTallies(s!, b!, x!))
    }
    case 'unpaired': {
      const n = Number(value)
      const v = fromCheck(checkUnpaired(s!, n))
      if (v.right) return v
      // the other diagram's count (§4 QT8 rows: W-MO-34 on C2, N2²⁺, B2²⁻; W-MO-35 on O2 to Ne2): the order the engine
      // would call wrong for this species, named by checkOrder
      const f = fill(s!)
      const other = otherOrder(f.order)
      if (other && f.electrons <= 16 && unpairedCount(fillCount(f.electrons, other)) === n && n !== f.unpaired) {
        const o = checkOrder(s!, other)
        if (!o.right) return { right: false, ideas: [...new Set([...v.ideas, ...o.ideas])], facts: v.facts }
      }
      return v
    }
    case 'magnetism':
      return fromCheck(checkMagnetism(s!, value as 'paramagnetic' | 'diamagnetic', cx.unpairedGiven))
    case 'paired': {
      if (value === a.right) return RIGHT
      // "yes, every electron is paired" read the way checkMagnetism reads "diamagnetic"; "no" on an all-paired species
      // names no idea
      return value === 'yes' ? fromCheck(checkMagnetism(s!, 'diamagnetic')) : { right: false, ideas: [] }
    }
    case 'config':
      return fromCheck(checkConfig(s!, configTerms(value)))
    case 'move': {
      const ch = electronChange(s!, a.delta!)!
      const dir = ch.after > ch.before ? 'up' : ch.after < ch.before ? 'down' : 'same'
      return fromCheck(checkChange(s!, a.delta!, value as LevelId, dir))
    }
    case 'dir': {
      const ch = electronChange(s!, a.delta!)!
      return fromCheck(checkChange(s!, a.delta!, ch.level, value as 'up' | 'down' | 'same'))
    }
    case 'pair':
      return fromCheck(checkCombine(...PAIR_PICKS[a.pair!], value as Combination))
    case 'pairPic':
      return value === a.right ? RIGHT : { right: false, ideas: [], facts: { picked: value, makes: pairResult(value as PairRow) } }
    case 'mistake':
      return value === a.right ? RIGHT : { right: false, ideas: [], facts: { picked: value } }
    case 'rule':
      return value === a.right ? RIGHT : { right: false, ideas: [], facts: { picked: value } }
    case 'stack': {
      const stack = value.split(',') as LevelId[]
      const v = fromCheck(checkStack(orderFor(s!), stack))
      if (v.right) return v
      const other = otherOrder(orderFor(s!))
      if (other && levelsOf(other).map((l) => l.level).join(',') === value) return fromCheck(checkOrder(s!, other))
      return v
    }
    case 'charge':
      return value === a.right ? RIGHT : { right: false, ideas: [], facts: { picked: value } }
    case 'stronger':
    case 'stable': {
      const list = a.keys!.map(sp)
      if (new Set(list.map((x) => x.atoms[0])).size > 1) return value === a.right ? RIGHT : { right: false, ideas: [] }
      return fromCheck(checkStrongest(list, a.kind === 'stable' ? 'stability' : 'bond-strength', value))
    }
    case 'longest': {
      const list = a.keys!.map(sp)
      if (value === a.right) return RIGHT
      if (fill(sp(value)).bondOrder === 0) return { right: false, ideas: ['no-bond-ranked'] }
      return fromCheck(checkStrongest(list, 'bond-length', value))
    }
    case 'rank': {
      const groups = value.split('>').map((g) => g.split('='))
      const r = checkRanking(a.keys!.map(sp), 'bond-order', groups)
      return r.right ? RIGHT : { right: false, ideas: r.ideas }
    }
    case 'fill':
      return { right: false, ideas: [] }
  }
}

/** Whether an answer equals the right one (a rank accepts tied members in either order, C-m14). */
export function isRight(a: Ask, value: string): boolean {
  return judge(a, value).right
}

// ---------------------------------------------------------------------------------------------
// what may be asked of a species for the lessons known (§2.6, §3.2)

/** Whether a species' Order pick may offer both period 2 orders (§3.3 rule 3): an M species with 6 or 8 electrons
 *  (the count follows), or 5 or more period 2 electrons with the configuration following (L11). H and He: the three-way
 *  pick with the 1s diagram right. */
export function orderUseful(key: string, k: Known): 'count' | 'config' | 'alone' | null {
  const s = sp(key)
  const f = fill(s)
  if (f.order === '1s') return 'alone'
  if (f.order === 'mixed' && (f.electrons === 6 || f.electrons === 8) && magnetismOpen(key, k)) return 'count'
  if (f.electrons >= 5 && has(k, 11)) return 'config'
  return null
}

export { rowSpecies }

// ---------------------------------------------------------------------------------------------
// the bond order box's format lines (§6.2, P-01): the examples never equal the item's own bond order

/** A whole example and a half example drawn from 0, ½, 1, 1½, 2, 2½, 3 with the item's bond order taken out,
 *  seeded per item; the half in both typed forms ("2.5", "2 1/2"). */
export function formatExamples(bondOrder: number, seed: number): { w: string; h: string; hf: string } {
  const wholes = [3, 2, 1, 0].filter((x) => x !== bondOrder)
  const halves = [2.5, 1.5, 0.5].filter((x) => x !== bondOrder)
  const [wv, s2] = pickOne(wholes, seed)
  const [hv] = pickOne(halves, s2)
  const whole = Math.floor(hv)
  return { w: String(wv), h: String(hv), hf: whole === 0 ? '1/2' : `${whole} 1/2` }
}

/** QT4: the board judged by the engine (assessFill), its issues in fix order (§6.3): the count, Pauli, lowest first,
 *  one each before pairing; the ideas named as the guided G3 names them. */
export function judgeFill(key: string, board: Fill): Verdict {
  const s = sp(key)
  const a = assessFill(s, orderFor(s), board)
  if (a.complete) return RIGHT
  const ideas: MoIdea[] = []
  for (const i of a.issues) {
    if (i.kind === 'on-atoms') ideas.push(i.idea)
    else if (i.kind === 'total') ideas.push(...(i.ideas.length ? i.ideas : (['wrong-total'] as MoIdea[])))
    else if (i.kind === 'over-full') ideas.push('over-full')
    else if (i.kind === 'same-spin') ideas.push('same-spin-pair')
    else if (i.kind === 'aufbau') ideas.push(i.idea)
    else if (i.kind === 'hund-pair') ideas.push('paired-early')
    else ideas.push('singles-opposite')
  }
  return { right: false, ideas }
}

/** The lesson that teaches a part (practice.md §3.2's last column, §2.6), for A's "practice again" rule (§11.3): a
 *  first-try miss in practice counts as a review miss for it. Null for a two-way pick (a 1 in 2 guess never counts). */
export function lessonOfAsk(a: Ask): number | null {
  if (a.last === 1 && a.choices?.length === 2) return null
  const s = a.key ? sp(a.key) : null
  const f = s ? fill(s) : null
  switch (a.kind) {
    case 'valence':
    case 'mistake':
    case 'rule':
      return a.plant?.rule === 'one' ? 8 : 3
    case 'order':
    case 'stack':
      return 9
    case 'fill':
      return f!.order === '1s' ? 3 : f!.electrons <= 4 ? 7 : 8
    case 'bo':
    case 'tallies':
      return 4
    case 'unpaired':
    case 'magnetism':
    case 'paired':
      return a.key === 'o2' ? 10 : f!.electrons % 2 === 0 && f!.unpaired > 0 ? 8 : 5
    case 'config':
      return 11
    case 'move':
    case 'dir':
    case 'charge':
      return 12
    case 'pair':
    case 'pairPic':
      return a.pair!.startsWith('ss') ? 1 : 6
    default:
      return 13
  }
}
