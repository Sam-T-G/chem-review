// The MO quiz's rules (M-PRACTICE, W5; plan C-practice/practice.md §7.3 to §7.5, §8.1 to §8.5): the kinds each row asks
// for the lessons known, the question each kind builds (its parts and the part that counts toward known), the deck of
// D-0034 (KNOWN_AT, MISS_COMES_BACK, GAP_RIGHT, GAP_ONCE_MISSED, TRIES) with practice's change (the 2 in a row must be of
// two kinds), order alternation, the new kind's short block, the contrast pairs and the review of known rows on a
// return visit. Pure: every function returns a new deck, the only randomness the seeded source, so a test (and the
// store-level playthrough, P-PLAY) can drive a whole quiz.
import { electronChange, fill, MEASURED_AGAINST_RULE, orderFor, type MoAtom } from '../../../chem/mo'
import {
  boAsk, chargeAsk, chargeItems, configChoiceAsk, dirAsk, judge, magnetismAsk, mistakeAsk, moveAsk, orderAsk, orderUseful, pairAsk, pairedAsk, pairPicAsk, plantsFor,
  ruleAsk, stackAsk, strongerAsk, talliesAsk, unpairedAsk, type Ask,
} from './items'
import {
  contrastOf, CROSS_SERIES, elementOfRow, has, isPairRow, magnetismOpen, openRows, pickOne, quizId, rowSpecies, savedPractice, shuffle, sp, TIERS, type Known, type PairRow, type RowId,
} from './pool'

export type Kind = 'read' | 'bo' | 'mag' | 'paired' | 'mistake' | 'order' | 'levels' | 'config' | 'c2bo' | 'change' | 'charge' | 'compare' | 'pair' | 'pair2'
export const KINDS: readonly Kind[] = ['read', 'bo', 'mag', 'paired', 'mistake', 'order', 'levels', 'config', 'c2bo', 'change', 'charge', 'compare', 'pair', 'pair2']
/** The lesson each kind opens with (§2.6). */
export const KIND_OPENS: Readonly<Record<Kind, number>> = { read: 4, bo: 4, mag: 5, paired: 5, mistake: 3, order: 9, levels: 9, config: 11, c2bo: 11, change: 12, charge: 12, compare: 13, pair: 1, pair2: 1 }

/** D-0034's constants (shapes deck.ts), so the two quizzes feel the same. */
export const KNOWN_AT = 2
/** D-0034's BACK_AFTER_MISS and GAP_AFTER_MISS, renamed for the mo-motion scan (they count questions, not ms). */
export const MISS_COMES_BACK = 2
export const GAP_RIGHT = 5
export const GAP_ONCE_MISSED = 3
/** On a return visit, the first questions from known rows, then one in this many (§8.5). */
export const REVIEW_FIRST = 2
export const REVIEW_EVERY = 5
/** A new kind's first questions come back to back (§8.1). */
export const BLOCK = 2

export type QRec = { ask: Ask; tries: number; state: 'open' | 'right' | 'given'; last: string | null; value: string | null }
export type Question = {
  n: number
  row: RowId
  kind: Kind
  /** The species asked about (null on an orbital pair, a charge item or a compare item). */
  key: string | null
  /** A compare item's species. */
  keys?: readonly string[]
  /** The charge item's element. */
  el?: MoAtom
  asks: QRec[]
  /** The parts whose first try counts toward known (§7.3 "Counts toward known"). */
  counts: readonly number[]
  done: boolean
  firstTry: boolean
  madeKnown: boolean
}
export type RowState = { streak: number; kinds: readonly Kind[]; due: number; asked: number; misses: number; lastKind: Kind | null }
export type Deck = {
  known: Known
  seed: number
  turn: number
  rows: Readonly<Record<RowId, RowState>>
  /** Rows known this visit (saved as q:). */
  knownNow: readonly RowId[]
  /** Saved known rows a miss put back in the open set for this visit (§8.5). */
  reopened: readonly RowId[]
  q: Question | null
  /** The kinds asked this visit, the new kind's block in progress, the question just drawn as a contrast pair. */
  seen: readonly Kind[]
  block: { kind: Kind; left: number } | null
  contrast: boolean
  /** QT8's counter (§3.3 rule 4): magnetism questions since the last on a π2p-below species with 6 or 8 electrons. */
  qt8: number
  /** Review draws done this visit, and questions since the last one (§8.5). */
  reviews: number
  sinceReview: number
}
/** Rows known: this visit's and, saved, the ones not reopened. */
export const known = (d: Deck): RowId[] => d.knownNow as RowId[]

const fresh0 = (): RowState => ({ streak: 0, kinds: [], due: 0, asked: 0, misses: 0, lastKind: null })

export function fresh(k: Known, solved: readonly string[], seed: number): Deck {
  const rows: Record<RowId, RowState> = {}
  for (const r of openRows(k)) rows[r] = fresh0()
  void solved
  return { known: k, seed: seed >>> 0, turn: 0, rows, knownNow: [], reopened: [], q: null, seen: [], block: null, contrast: false, qt8: 0, reviews: 0, sinceReview: 0 }
}

// ---------------------------------------------------------------------------------------------
// what each row asks

const isM68 = (key: string) => {
  const f = fill(sp(key))
  return f.order === 'mixed' && (f.electrons === 6 || f.electrons === 8)
}
/** The species a kind may ask on a row (§2.6, §3.3, §7.3). */
export function speciesFor(row: RowId, kind: Kind, k: Known): string[] {
  if (isPairRow(row)) return []
  const all = rowSpecies(row, k)
  switch (kind) {
    case 'mag':
    case 'paired':
      return all.filter((x) => magnetismOpen(x, k))
    case 'mistake':
      return all.filter((x) => plantsFor(x, k).length > 0)
    case 'order':
      return all.filter((x) => {
        const u = orderUseful(x, k)
        if (u === null) return false
        // Li2 and Be2 rows ask the order only with 5 or more electrons (§7.3)
        const el = sp(x).atoms[0]
        if ((el === 'Li' || el === 'Be') && fill(sp(x)).electrons < 5) return false
        // before L11 the order is asked only where the count follows, and on H and He (§7.3)
        return u === 'alone' || u === 'count' || has(k, 11)
      })
    case 'change':
      return all.filter((x) => ([1, -1] as const).some((d) => { const e = electronChange(sp(x), d); return !!e && !!TIERS[keyOf(e.result)] }))
    case 'compare':
      return all
    default:
      return all
  }
}
const keyOf = (s: { atoms: readonly [MoAtom, MoAtom] | MoAtom[]; charge: number }) => `${s.atoms[0]!.toLowerCase()}2${s.charge > 0 ? `-p${s.charge}` : s.charge < 0 ? `-m${-s.charge}` : ''}`

/** M-SRC: a pair whose measured bond energies run against the rule (MEASURED_AGAINST_RULE.strength), by moKey. */
const strengthGuarded = (x: string, y: string): boolean => MEASURED_AGAINST_RULE.strength.some(([a, b]) => (x === a && y === b) || (x === b && y === a))
/** The same-element compare pairs a row can ask (two species, one stronger bond), and the cross-element items.
 *  Exported for M-SRC's sweep (tests/mo-src.test.ts); a pair measured against the rule is left out (SOURCES §Q37). */
export function compareItems(row: RowId, k: Known): string[][] {
  const out: string[][] = []
  const list = speciesFor(row, 'compare', k).filter((x) => TIERS[x] !== 'G')
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = fill(sp(list[i]!)).bondOrder
    const b = fill(sp(list[j]!)).bondOrder
    if (a !== b && !strengthGuarded(list[i]!, list[j]!)) out.push([list[i]!, list[j]!])
  }
  const el = elementOfRow(row)
  for (const c of CROSS_SERIES) if (c.some((x) => sp(x).atoms[0] === el) && c.every((x) => openRows(k).includes(`${sp(x).atoms[0].toLowerCase()}2`))) out.push([...c])
  return out
}

/** The kinds a row asks for the lessons known (§2.6, §7.3), each only where it has a valid item (§3.3). */
export function kindsFor(row: RowId, k: Known): Kind[] {
  if (isPairRow(row)) return has(k, row.startsWith('pair:ss') ? 1 : 6) ? ['pair', 'pair2'] : []
  const el = elementOfRow(row)
  const out: Kind[] = []
  for (const kind of KINDS) {
    if (kind === 'pair' || kind === 'pair2' || !has(k, KIND_OPENS[kind])) continue
    if (kind === 'levels' && (el === 'H' || el === 'He')) continue
    if (kind === 'charge' && chargeItems(el).length === 0) continue
    if (kind === 'compare' && compareItems(row, k).length === 0) continue
    if (kind === 'mistake' && !has(k, 3)) continue
    if (['mag', 'paired', 'mistake', 'order', 'change'].includes(kind) && speciesFor(row, kind, k).length === 0) continue
    out.push(kind)
  }
  return out
}

/** Build a question of a kind on a row (seeded). */
export function build(row: RowId, kind: Kind, k: Known, seed: number, n: number, force: { m68?: boolean } = {}): [Question, number] {
  const rec = (ask: Ask): QRec => ({ ask, tries: 0, state: 'open', last: null, value: null })
  const q = (key: string | null, asks: Ask[], counts: number[], extra: Partial<Question> = {}): Question => ({ n, row, kind, key, asks: asks.map(rec), counts, done: false, firstTry: false, madeKnown: false, ...extra })
  let s = seed
  if (isPairRow(row)) {
    const p = row.slice(5) as PairRow
    if (kind === 'pair') return [q(null, [pairAsk(p)], [0]), s]
    const [a, s2] = pairPicAsk(p, s)
    return [q(null, [a], [0]), s2]
  }
  const el = elementOfRow(row)
  if (kind === 'compare') {
    let items: string[][]
    ;[items, s] = shuffle(compareItems(row, k), s)
    const keys = items[0]!
    const pick = strongerAsk(keys)
    const counts = keys.length === 2 ? [0, 1] : [0]
    return [q(null, [pick, boAsk(pick.right, true)], counts, { keys }), s]
  }
  if (kind === 'charge') {
    let bo: number
    ;[bo, s] = pickOne(chargeItems(el), s)
    return [q(null, [chargeAsk(el, bo)], [0], { el }), s]
  }
  if (kind === 'levels') return [q(`${el.toLowerCase()}2`, [stackAsk(el)], [0]), s]
  let pool = speciesFor(row, kind, k)
  if (kind === 'mag' && force.m68) pool = pool.filter(isM68).length ? pool.filter(isM68) : pool
  let key: string
  ;[key, s] = pickOne(pool, s)
  switch (kind) {
    case 'read':
      return [q(key, [talliesAsk(key), boAsk(key, true)], [1]), s]
    case 'bo':
    case 'c2bo':
      return [q(key, [boAsk(key, true)], [0]), s]
    case 'mag':
      return [q(key, [unpairedAsk(key, true), magnetismAsk(key)], [0]), s]
    case 'paired':
      // a species with every electron paired asks the pick alone: after "yes" the count is free, so the question never
      // counts toward known (§3.3 rule 2: a two-way pick never counts alone)
      if (fill(sp(key)).unpaired === 0) return [q(key, [pairedAsk(key)], []), s]
      return [q(key, [pairedAsk(key), unpairedAsk(key, true)], [1]), s]
    case 'mistake': {
      let plant
      ;[plant, s] = pickOne(plantsFor(key, k), s)
      return [q(key, [mistakeAsk(key, plant), ruleAsk(key, plant, k)], [0, 1]), s]
    }
    case 'order': {
      const u = orderUseful(key, k)
      const pick = orderAsk(key, true)
      if (u === 'alone') return [q(key, [pick], [0]), s]
      if (u === 'count') return [q(key, [pick, unpairedAsk(key, true)], [0, 1]), s]
      let c: Ask
      ;[c, s] = configChoiceAsk(key, s)
      return [q(key, [pick, c], [0, 1]), s]
    }
    case 'config': {
      let c: Ask
      ;[c, s] = configChoiceAsk(key, s)
      return [q(key, [c], [0]), s]
    }
    case 'change': {
      const ds = ([1, -1] as const).filter((d) => { const e = electronChange(sp(key), d); return !!e && !!TIERS[keyOf(e.result)] })
      let d: 1 | -1
      ;[d, s] = pickOne(ds, s)
      return [q(key, [moveAsk(key, d, true), dirAsk(key, d)], [0]), s]
    }
  }
  throw new Error(`practice: no question ${kind} on ${row}`)
}

// ---------------------------------------------------------------------------------------------
// the deck

/** The rows still open this visit: open rows not known (saved known rows count until a miss reopens them). */
function openNow(d: Deck, saved: ReadonlySet<string>): RowId[] {
  return Object.keys(d.rows).filter((r) => !d.knownNow.includes(r) && (!saved.has(r) || d.reopened.includes(r)) && kindsFor(r, d.known).length > 0)
}
const orderOfRow = (r: RowId): string | null => (isPairRow(r) ? null : orderFor(sp(r)))

/** The next question (§7.4, §8.1, §8.2, §8.5). Null when every open row is known. */
export function next(d0: Deck, solved: readonly string[]): Deck {
  const saved = savedPractice(solved).known
  const last = d0.q
  let d: Deck = { ...d0, contrast: false }
  const turn = d.turn + 1
  let seed = d.seed
  const lastKind = last?.kind ?? null
  const counted = (x: Deck, review: boolean): Deck => (review ? { ...x, reviews: x.reviews + 1, sinceReview: 0 } : { ...x, sinceReview: x.sinceReview + 1 })
  const best = (rows: RowId[]) => [...rows].sort((a, b) => (d.rows[b]!.streak - d.rows[a]!.streak) || a.localeCompare(b))
  // 1. the new kind's block (§8.1): its first BLOCK questions back to back, on rows the student knows best
  if (d.block && d.block.left > 0) {
    const kind = d.block.kind
    const rows = Object.keys(d.rows).filter((r) => kindsFor(r, d.known).includes(kind) && r !== last?.row)
    if (rows.length) return counted(draw({ ...d, block: { kind, left: d.block.left - 1 } }, best(rows)[0]!, kind, turn, seed), false)
  }
  d = { ...d, block: null }
  const open = openNow(d, saved)
  // 2. review on a return visit (§8.5): the first REVIEW_FIRST questions, then 1 in REVIEW_EVERY, from saved known rows
  const savedOpen = Object.keys(d.rows).filter((r) => saved.has(r) && !d.reopened.includes(r) && kindsFor(r, d.known).length > 0)
  const wantReview = savedOpen.length > 0 && (d.reviews < REVIEW_FIRST || d.sinceReview >= REVIEW_EVERY - 1 || !open.length)
  if (!wantReview) {
    // 3. a new kind: one the newest finished lesson opened and not asked this visit starts its block
    const newest = Math.max(...[...Array(15).keys()].filter((n) => has(d.known, n)))
    const freshKind = KINDS.find((x) => KIND_OPENS[x] === newest && KIND_OPENS[x] >= 4 && !d.seen.includes(x) && open.some((r) => kindsFor(r, d.known).includes(x)))
    if (freshKind) {
      const rows = open.filter((r) => kindsFor(r, d.known).includes(freshKind))
      const pick = best(rows.filter((r) => r !== last?.row).length ? rows.filter((r) => r !== last?.row) : rows)[0]!
      return counted(draw({ ...d, block: { kind: freshKind, left: BLOCK - 1 } }, pick, freshKind, turn, seed), false)
    }
    // 4. a contrast pair (§8.2): the other member right after, when both are open
    if (last?.done && last.key && !d0.contrast) {
      const species = Object.keys(d.rows).flatMap((r) => rowSpecies(r, d.known))
      const other = contrastOf(last.key, species)
      if (other) {
        const row = `${sp(other).atoms[0].toLowerCase()}2`
        const kinds = kindsFor(row, d.known).filter((x) => speciesFor(row, x, d.known).includes(other) && !['compare', 'charge', 'levels'].includes(x))
        const kind = kinds.includes(last.kind) ? last.kind : kinds.find((x) => x !== lastKind)
        // QT8's rule wins over a contrast pick on a species it cannot use (§3.3 rule 4)
        const qt8Due = kind === 'mag' && has(d.known, 8) && d.qt8 >= 5 && !isM68(other)
        if (kind && d.rows[row] && !qt8Due) {
          const [q, s2] = build(row, kind, d.known, seed, turn)
          const asks = rebuildFor(q, other, d.known)
          const qt8 = kind === 'mag' ? (isM68(other) ? 0 : d.qt8 + 1) : d.qt8
          if (asks) return counted({ ...stamp(d, row, kind, turn, s2), q: { ...q, key: other, asks }, contrast: true, qt8 }, false)
        }
      }
    }
  }
  // 5. the deck (D-0034): a missed row that is due first, then the one due longest
  const pool = wantReview ? savedOpen : open
  if (!pool.length) return { ...d, q: null, turn }
  const choices = pool.length > 1 ? pool.filter((r) => r !== last?.row) : pool
  const rows = d.rows
  const due = (r: RowId) => rows[r]!.due
  const ready = choices.filter((r) => due(r) <= turn)
  const soonest = Math.min(...choices.map(due))
  let from = ready.length ? ready : choices.filter((r) => due(r) === soonest)
  const missed = from.filter((r) => rows[r]!.streak === 0 && rows[r]!.misses > 0)
  if (missed.length) from = missed
  // order alternation among molecule rows (§8.1)
  const lastOrder = last ? (last.key ? fill(sp(last.key)).order : orderOfRow(last.row)) : null
  if (lastOrder && lastOrder !== '1s') {
    const other = from.filter((r) => { const o = orderOfRow(r); return o !== null && o !== '1s' && o !== lastOrder })
    if (other.length) from = other
  }
  // a row with a kind that is neither the question just asked nor the row's own last kind, where one has it
  const freshFor = (r: RowId) => kindsFor(r, d.known).filter((x) => x !== lastKind && x !== rows[r]!.lastKind)
  const roomy = from.filter((r) => freshFor(r).length > 0)
  if (roomy.length) from = roomy
  let row: RowId
  ;[row, seed] = pickOne([...from].sort(), seed)
  // the kind: never the row's own last kind while the row has another (a row is known only on two kinds, so this need
  // wins, B1), then not the question just asked (no two in a row of one kind while another is open)
  let kinds = kindsFor(row, d.known)
  const fresher = kinds.filter((x) => x !== rows[row]!.lastKind)
  if (fresher.length) kinds = fresher
  const notSame = kinds.filter((x) => x !== lastKind)
  if (notSame.length) kinds = notSame
  let kind: Kind
  ;[kind, seed] = pickOne(kinds, seed)
  // QT8 (§3.3 rule 4): after 5 magnetism questions with no π2p-below species of 6 or 8 electrons, the next one is asked
  // on a row that has one
  if (kind === 'mag' && has(d.known, 8) && d.qt8 >= 5 && !speciesFor(row, 'mag', d.known).some(isM68)) {
    const rowsM = (wantReview ? savedOpen : open).filter((r) => speciesFor(r, 'mag', d.known).some(isM68) && kindsFor(r, d.known).includes('mag'))
    const allM = Object.keys(d.rows).filter((r) => speciesFor(r, 'mag', d.known).some(isM68) && kindsFor(r, d.known).includes('mag'))
    const pickFrom = rowsM.length ? rowsM : allM
    if (pickFrom.length) [row, seed] = pickOne([...pickFrom].sort(), seed)
  }
  return counted(draw(d, row, kind, turn, seed), wantReview)
}


/** The parts of a question rebuilt for another species of the same row (a contrast pair), or null when the kind has
 *  no item for it. */
function rebuildFor(q: Question, key: string, k: Known): QRec[] | null {
  const [x] = build(q.row, q.kind, knownWith(k), 0, q.n)
  void x
  const rec = (ask: Ask): QRec => ({ ask, tries: 0, state: 'open', last: null, value: null })
  switch (q.kind) {
    case 'read':
      return [rec(talliesAsk(key)), rec(boAsk(key, true))]
    case 'bo':
    case 'c2bo':
      return [rec(boAsk(key, true))]
    case 'mag':
      return magnetismOpen(key, k) ? [rec(unpairedAsk(key, true)), rec(magnetismAsk(key))] : null
    case 'paired':
      return null
    case 'order': {
      const u = orderUseful(key, k)
      if (u === null || u === 'config' && !has(k, 11)) return null
      if (u === 'alone') return [rec(orderAsk(key, true))]
      if (u === 'count') return [rec(orderAsk(key, true)), rec(unpairedAsk(key, true))]
      return [rec(orderAsk(key, true)), rec(configChoiceAsk(key, q.n)[0])]
    }
    case 'config':
      return [rec(configChoiceAsk(key, q.n)[0])]
    case 'change': {
      const ds = ([1, -1] as const).filter((d) => { const e = electronChange(sp(key), d); return !!e && !!TIERS[keyOf(e.result)] })
      return ds.length ? [rec(moveAsk(key, ds[0]!, true)), rec(dirAsk(key, ds[0]!))] : null
    }
    case 'mistake': {
      const ps = plantsFor(key, k)
      return ps.length ? [rec(mistakeAsk(key, ps[0]!)), rec(ruleAsk(key, ps[0]!, k))] : null
    }
    default:
      return null
  }
}
const knownWith = (k: Known) => k

function stamp(d: Deck, row: RowId, kind: Kind, turn: number, seed: number): Deck {
  const r = d.rows[row] ?? fresh0()
  return { ...d, turn, seed, seen: d.seen.includes(kind) ? d.seen : [...d.seen, kind], rows: { ...d.rows, [row]: { ...r, asked: r.asked + 1, lastKind: kind } } }
}
function draw(d: Deck, row: RowId, kind: Kind, turn: number, seed: number): Deck {
  const m68 = kind === 'mag' && has(d.known, 8) && d.qt8 >= 5
  const [q, s2] = build(row, kind, d.known, seed, turn, { m68 })
  let qt8 = d.qt8
  if (kind === 'mag' && q.key) qt8 = isM68(q.key) ? 0 : qt8 + 1
  return { ...stamp(d, row, kind, turn, s2), q, qt8 }
}

/** Ask a given row and kind next (a test's setup, and the placement of a contrast pick). */
export function ask(d: Deck, row: RowId, kind: Kind): Deck {
  return draw({ ...d, block: null, contrast: false }, row, kind, d.turn + 1, d.seed)
}

/** Into the quiz: the first question. */
export function start(d: Deck, solved: readonly string[]): Deck {
  return d.q ? d : next(d, solved)
}

export const openAsk = (d: Deck): Ask | null => d.q?.asks.find((a) => a.state === 'open')?.ask ?? null
export const openRec = (d: Deck): QRec | null => d.q?.asks.find((a) => a.state === 'open') ?? null
export const rightOf = (d: Deck): string | null => openAsk(d)?.right ?? null

export type QuizEvent = 'right' | 'wrong' | 'given' | 'none'
/** An answer to the open part (a choice value, 'b:a' for the two counts, the chips joined by ','). */
export function answer(d: Deck, value: string): { deck: Deck; event: QuizEvent; tries: number } {
  const q = d.q
  if (!q || q.done) return { deck: d, event: 'none', tries: 0 }
  const i = q.asks.findIndex((a) => a.state === 'open')
  const r = q.asks[i]!
  if (r.ask.choices && r.ask.kind !== 'stack' && !r.ask.choices.some((c) => c.value === value)) return { deck: d, event: 'none', tries: r.tries }
  // the student's own count, right on its own, for "the right count, the other word" (W-MO-40)
  const prev = q.asks[i - 1]
  const given = prev && prev.ask.kind === 'unpaired' && prev.state === 'right' ? Number(prev.value) : undefined
  const v = judge(r.ask, value, { unpairedGiven: given })
  let next: QRec
  let event: QuizEvent
  if (v.right) {
    next = { ...r, state: 'right', value }
    event = 'right'
  } else {
    if (r.last === value) return { deck: d, event: 'none', tries: r.tries }
    const tries = r.tries + 1
    const gave = tries >= r.ask.last
    next = { ...r, tries, last: value, state: gave ? 'given' : 'open', value: gave ? r.ask.right : null }
    event = gave ? 'given' : 'wrong'
  }
  let asks = q.asks.map((x, j) => (j === i ? next : x))
  // a compare pick settled after a miss: its card named the bond orders, so the bond order part is handed over (M-0010)
  if (q.kind === 'compare' && i === 0 && next.state !== 'open' && next.tries > 0) asks = asks.map((x, j) => (j === 1 ? { ...x, state: 'given', value: x.ask.right } : x))
  const done = asks.every((x) => x.state !== 'open')
  if (!done) return { deck: { ...d, q: { ...q, asks } }, event, tries: next.tries }
  // the question is finished (§7.4): first try on every counting part, and the row's streak of two kinds
  const firstTry = q.counts.every((j) => asks[j]!.state === 'right' && asks[j]!.tries === 0)
  const row = d.rows[q.row] ?? fresh0()
  const kinds = firstTry ? [...row.kinds, q.kind] : []
  const streak = firstTry ? row.streak + 1 : 0
  const misses = firstTry ? row.misses : row.misses + 1
  const due = q.n + (firstTry ? (misses ? GAP_ONCE_MISSED : GAP_RIGHT) : MISS_COMES_BACK)
  const madeKnown = firstTry && streak >= KNOWN_AT && new Set(kinds.slice(-KNOWN_AT)).size >= KNOWN_AT && !d.knownNow.includes(q.row)
  // a miss on a saved known row puts it back in the open set for this visit (§8.5)
  const reopened = !firstTry && !d.reopened.includes(q.row) ? [...d.reopened, q.row] : d.reopened
  return {
    deck: {
      ...d,
      q: { ...q, asks, done: true, firstTry, madeKnown },
      rows: { ...d.rows, [q.row]: { ...row, streak, kinds, misses, due } },
      knownNow: madeKnown ? [...d.knownNow, q.row] : d.knownNow,
      reopened,
    },
    event,
    tries: next.tries,
  }
}

/** The ids the deck has saved: q:<row> for each row known this visit (§11.1). */
export const savedIds = (d: Deck): string[] => d.knownNow.map(quizId)

/** Every open row known (saved or this visit), so the quiz ends. */
export function allKnown(d: Deck, solved: readonly string[]): boolean {
  const saved = savedPractice(solved).known
  return Object.keys(d.rows).every((r) => d.knownNow.includes(r) || (saved.has(r) && !d.reopened.includes(r)))
}
