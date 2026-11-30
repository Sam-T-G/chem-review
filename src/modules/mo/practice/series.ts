// A series sheet's rules (M-PRACTICE, W5; plan C-practice/practice.md §6.6, §3.4): each card's bond order in the focused
// card's box, then the rank on the rail (ties in either order), then "Which one is most stable?" and, where one member
// holds the lowest bond order above 0, the longest bond ("Of the ones that form a bond, ..." on a set with a bond order 0
// member). The rail starts in a shuffled order that is never the rank and never its exact reverse. Saved as xs:<id>.
// Pure, so the store-level playthrough can drive it.
import { fill } from '../../../chem/mo'
import { cardFor, type Shown } from './cards'
import { boAsk, judge, longestAsk, rankAsk, readBondOrder, stableAsk, type Ask } from './items'
import { seriesId, SERIES_SHEETS, shuffle, sp } from './pool'
import type { AskRec } from './sheet'

export type Stage = 'bo' | 'rank' | 'stable' | 'longest' | 'done'
export type Series = {
  id: string
  /** The rail, top to bottom, as the student has it. */
  order: readonly string[]
  /** Each card's bond order part. */
  bo: Readonly<Record<string, AskRec>>
  rank: AskRec
  stable: AskRec
  longest: AskRec | null
  /** The card whose bond order the box asks. */
  focus: string | null
  missed: boolean
  done: boolean
  saved: string | null
}
export type SeriesEvent = 'right' | 'wrong' | 'given' | 'none' | 'format' | 'not-half'
export type SeriesOutcome = { series: Series; event: SeriesEvent; card?: Shown }

const rec = (ask: Ask): AskRec => ({ ask, tries: 0, state: 'open', last: null, value: null })
const boOf = (k: string) => fill(sp(k)).bondOrder

export function openSeries(id: string, seed: number): Series {
  const sh = SERIES_SHEETS.find((x) => x.id === id)
  if (!sh) throw new Error(`practice: no series ${id}`)
  const rank = [...sh.keys]
  let order = rank
  let s = seed
  for (let i = 0; i < 40; i++) {
    ;[order, s] = shuffle(rank, s)
    const same = order.join() === rank.join()
    // the exact reverse read by bond order, so tied members swapped still count as the reverse (code review r1)
    const back = rank.length > 2 && order.every((k, j) => boOf(k) === boOf([...rank].reverse()[j]!))
    // tied members swapped still read as the rank
    const asRank = order.every((k, j) => boOf(k) === boOf(rank[j]!))
    if (!same && !back && !asRank) break
  }
  const bo = Object.fromEntries(rank.map((k) => [k, rec(boAsk(k))]))
  return { id, order, bo, rank: rec(rankAsk(rank)), stable: rec(stableAsk(rank)), longest: sh.length ? rec(longestAsk(rank)) : null, focus: order[0] ?? null, missed: false, done: false, saved: null }
}

const settled = (r: AskRec | null) => !r || r.state !== 'open'
export function stage(s: Series): Stage {
  if (Object.values(s.bo).some((r) => !settled(r))) return 'bo'
  if (!settled(s.rank)) return 'rank'
  if (!settled(s.stable)) return 'stable'
  if (s.longest && !settled(s.longest)) return 'longest'
  return 'done'
}
export function askOfStage(s: Series): Ask | null {
  const st = stage(s)
  if (st === 'bo') return s.focus ? s.bo[s.focus]!.ask : null
  if (st === 'rank') return s.rank.ask
  if (st === 'stable') return s.stable.ask
  if (st === 'longest') return s.longest!.ask
  return null
}

/** A tap on a card during the bond order part focuses it (a card already answered keeps its value). */
export function focus(s: Series, key: string): Series {
  if (stage(s) !== 'bo' || !(key in s.bo) || settled(s.bo[key]!)) return s
  return { ...s, focus: key }
}

function finish(s: Series): Series {
  if (stage(s) !== 'done') return s
  return { ...s, done: true, saved: seriesId(s.id) }
}
function tryRec(r: AskRec, value: string, right: boolean): AskRec {
  if (right) return { ...r, state: 'right', value }
  const tries = r.tries + 1
  const given = tries >= r.ask.last
  return { ...r, tries, last: value, state: given ? 'given' : 'open', value: given ? r.ask.right : null }
}

/** The focused card's bond order (typed). */
export function answerBo(s: Series, raw: string): SeriesOutcome {
  if (stage(s) !== 'bo' || !s.focus) return { series: s, event: 'none' }
  const key = s.focus
  const r = s.bo[key]!
  const b = readBondOrder(raw)
  if (!b.ok) return { series: s, event: b.why === 'empty' ? 'none' : b.why }
  const value = String(b.value)
  const v = judge(r.ask, value)
  if (!v.right && r.last === value) return { series: s, event: 'none' }
  const next = tryRec(r, value, v.right)
  const bo = { ...s.bo, [key]: next }
  const card = v.right ? undefined : cardFor(r.ask, value, v, next.tries)
  const nextFocus = settled(next) ? (s.order.find((k) => k !== key && !settled(bo[k]!)) ?? null) : key
  const series = finish({ ...s, bo, focus: nextFocus, missed: s.missed || !v.right })
  return { series, event: v.right ? 'right' : next.state === 'given' ? 'given' : 'wrong', card }
}

/** Move a card one place up (−1) or down (+1) on the rail. */
export function move(s: Series, key: string, d: 1 | -1): Series {
  // the rail takes moves until the rank is checked (a student may sort while working the bond orders)
  if (stage(s) !== 'rank' && stage(s) !== 'bo') return s
  const i = s.order.indexOf(key)
  const j = i + d
  if (i < 0 || j < 0 || j >= s.order.length) return s
  const order = [...s.order]
  ;[order[i], order[j]] = [order[j]!, order[i]!]
  return { ...s, order }
}
/** Put the card at a place on the rail (a tap on a card, then on its place; a drag's drop). */
export function place(s: Series, key: string, at: number): Series {
  if (stage(s) !== 'rank' && stage(s) !== 'bo') return s
  const order = s.order.filter((k) => k !== key)
  order.splice(Math.max(0, Math.min(order.length, at)), 0, key)
  return { ...s, order }
}
/** The rail sorted right (a test's shortcut and the handed-over rank). */
export function sortRight(s: Series): Series {
  return { ...s, order: [...s.order].sort((a, b) => boOf(b) - boOf(a)) }
}
/** The rail as the judge reads it: highest first, members with one bond order as one group. */
function groupsOf(order: readonly string[]): string {
  const groups: string[][] = []
  for (const k of order) {
    const last = groups[groups.length - 1]
    if (last && boOf(last[0]!) === boOf(k)) last.push(k)
    else groups.push([k])
  }
  return groups.map((g) => [...g].sort().join('=')).join('>')
}
/** "Check the order". */
export function checkRank(s: Series): SeriesOutcome {
  if (stage(s) !== 'rank') return { series: s, event: 'none' }
  const value = groupsOf(s.order)
  const v = judge(s.rank.ask, value)
  if (!v.right && s.rank.last === value) return { series: s, event: 'none' }
  const next = tryRec(s.rank, value, v.right)
  const card = v.right ? undefined : cardFor(s.rank.ask, value, v, next.tries)
  let series: Series = { ...s, rank: next, missed: s.missed || !v.right }
  if (next.state === 'given') series = sortRight(series)
  return { series: finish(series), event: v.right ? 'right' : next.state === 'given' ? 'given' : 'wrong', card }
}
/** The most stable or the longest bond pick: a tap on a card. */
export function pick(s: Series, key: string): SeriesOutcome {
  const st = stage(s)
  if (st !== 'stable' && st !== 'longest') return { series: s, event: 'none' }
  const r = st === 'stable' ? s.stable : s.longest!
  if (!r.ask.choices!.some((c) => c.value === key)) return { series: s, event: 'none' }
  const v = judge(r.ask, key)
  if (!v.right && r.last === key) return { series: s, event: 'none' }
  const next = tryRec(r, key, v.right)
  const card = v.right ? undefined : cardFor(r.ask, key, v, next.tries)
  const series = finish(st === 'stable' ? { ...s, stable: next, missed: s.missed || !v.right } : { ...s, longest: next, missed: s.missed || !v.right })
  return { series, event: v.right ? 'right' : next.state === 'given' ? 'given' : 'wrong', card }
}
