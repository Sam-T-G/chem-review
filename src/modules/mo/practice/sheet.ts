// The MO exercise sheet's rules (M-PRACTICE, W5; plan C-practice/practice.md §6.1 to §6.5, §9.1, §11.2): one species,
// up to seven parts, what each part waits for, the tries on each kind of part and when the answer is handed over, the
// missed parts and the id saved at the finish, the card a wrong answer gets with the parts still open taken into
// account, and the queue "Next molecule or ion" follows. Pure: every function returns a new value, so a store-level
// test can drive a whole sheet (P-PLAY). The board itself is the module store's (M-DIAG); the fill comes in as a Fill.
import { electronChange, fill, levelText, type Fill, type LevelId } from '../../../chem/mo'
import { formula } from '../coach'
import { g52RightId } from '../flow'
import { text, type WordId } from '../words'
import { cardFor, fillCard, type Shown } from './cards'
import {
  boAsk, configAsk, dirAsk, fillAsk, formatExamples, judge, judgeFill, magnetismAsk, moveAsk, orderAsk, readBondOrder, readWhole, unpairedAsk, valenceAsk, type Ask,
} from './items'
import { EXERCISE_SETS, openSheets, partModes, savedPractice, seedOf, sheetChange, sheetId, smallSheet, sp, type Known, type PartMode, type PartNo } from './pool'
import { OPEN_KIND } from './status'
import { pt } from './words'

export const PART_ORDER: readonly PartNo[] = [1, 2, 3, 4, 5, 6, 7]

/** One question of a part, as the student has worked it. */
export type AskRec = {
  ask: Ask
  tries: number
  state: 'open' | 'right' | 'given'
  /** The last wrong answer (the same one again is not a new try, wrong-ideas.md §1.3 rule 2). */
  last: string | null
  /** The answer that settled it. */
  value: string | null
}

export type Sheet = {
  key: string
  modes: Readonly<Record<PartNo, PartMode>>
  parts: Readonly<Partial<Record<PartNo, readonly AskRec[]>>>
  /** Parts with a miss: a wrong try, a handed-over answer, or a wrong two-way pick. */
  missed: readonly PartNo[]
  /** Every asked part is settled. */
  done: boolean
  /** The id saved at the finish (`x:` clean, `xm:` with a missed part), or null. */
  saved: string | null
}

export type Event = 'right' | 'wrong' | 'given' | 'none' | 'format' | 'not-half'
export type Outcome = { sheet: Sheet; event: Event; card?: Shown; value?: string }

const rec = (ask: Ask): AskRec => ({ ask, tries: 0, state: 'open', last: null, value: null })

/** A fresh sheet for a species and the lessons known. */
export function openSheet(key: string, k: Known): Sheet {
  const modes = partModes(key, k)
  const parts: Partial<Record<PartNo, AskRec[]>> = {}
  if (modes[1] === 'asked') parts[1] = [rec(valenceAsk(key))]
  if (modes[2] === 'asked') parts[2] = [rec(orderAsk(key))]
  parts[3] = [rec(fillAsk(key))]
  parts[4] = [rec(boAsk(key))]
  parts[5] = [rec(unpairedAsk(key)), rec(magnetismAsk(key))]
  if (modes[6] === 'asked') parts[6] = [rec(configAsk(key))]
  const ch = sheetChange(key)
  if (modes[7] === 'asked' && ch) parts[7] = [rec(moveAsk(key, ch.delta)), rec(dirAsk(key, ch.delta))]
  return { key, modes, parts, missed: [], done: false, saved: null }
}

export const modeOf = (sh: Sheet, p: PartNo): PartMode => sh.modes[p]
export const asked = (sh: Sheet, p: PartNo): boolean => sh.modes[p] === 'asked'
export const recordsOf = (sh: Sheet, p: PartNo): readonly AskRec[] => sh.parts[p] ?? []
export const allAsksOf = (sh: Sheet, p: PartNo): Ask[] => recordsOf(sh, p).map((r) => r.ask)
export const settled = (sh: Sheet, p: PartNo): boolean => !asked(sh, p) || recordsOf(sh, p).every((r) => r.state !== 'open')
/** The part's question still to answer, or null when it is settled. */
export const askAt = (sh: Sheet, p: PartNo): AskRec | null => recordsOf(sh, p).find((r) => r.state === 'open') ?? null
/** The part's first question (its choices, its answer). */
export const askOf = (sh: Sheet, p: PartNo): Ask | null => recordsOf(sh, p)[0]?.ask ?? null
/** The open question's right answer (a test's and the store-level playthrough's shortcut). */
export const rightOf = (sh: Sheet, p: PartNo): string | null => askAt(sh, p)?.ask.right ?? null

/** What a part waits for (§6.1, G2-02, G3-01): part 2 needs part 1; part 3 needs part 2 (part 1 when part 2 is filled
 *  in, before L9); part 4 needs part 1; parts 5 and 6 need parts 2 and 3; part 7 needs parts 2, 3 and 4. */
export function waitsFor(sh: Sheet, p: PartNo): PartNo[] {
  const two = asked(sh, 2) ? [2 as PartNo] : []
  // a filled-in part 2 leaves the fill waiting for part 1, so the bank always shows its count (plan conflict: §6.4's
  // pile of three uncounted balls is a board the dock does not draw; the guided G1 then G3 order instead)
  // the bond order waits for the count (plan conflict, code review r1 M1): its right line and its cards name the bonding and
  // antibonding counts, which add up to the count part 1 asks
  const needs: Record<PartNo, PartNo[]> = { 1: [], 2: [1], 3: two.length ? two : [1], 4: [1], 5: [...two, 3], 6: [...two, 3], 7: [...two, 3, 4] }
  return needs[p]
}
/** Whether a part takes an answer now: asked, not settled, and every part it waits for settled. */
export const partOpen = (sh: Sheet, p: PartNo): boolean => asked(sh, p) && !settled(sh, p) && waitsFor(sh, p).every((q) => settled(sh, q))
/** The first unanswered part in order that is open (the part the phone opens, §6.7). */
export const firstOpen = (sh: Sheet): PartNo | null => PART_ORDER.find((p) => partOpen(sh, p)) ?? null
/** The parts still unanswered while `p` is open: every asked part but `p` and what it waits for, directly or not. */
export function couldBeOpen(sh: Sheet, p: PartNo): PartNo[] {
  const closure = new Set<PartNo>()
  const walk = (q: PartNo) => {
    for (const w of waitsFor(sh, q)) if (!closure.has(w)) {
      closure.add(w)
      walk(w)
    }
  }
  walk(p)
  return PART_ORDER.filter((q) => q !== p && asked(sh, q) && !closure.has(q))
}
/** The parts unanswered now, but `p`. */
export const openNow = (sh: Sheet, p: PartNo): PartNo[] => PART_ORDER.filter((q) => q !== p && asked(sh, q) && !settled(sh, q))

/** The order names a card would put in diagram order, written in one fixed order while part 2 is open, so a list of
 *  orbitals ("σ2s, π2p and σ2p") never shows which of σ2p and π2p sits lower (M-0010, §9.1). */
export function orderFree(line: string): string {
  return line.replace(/π2p(\)?)(, | and |,? and )σ2p/g, 'σ2p$1$2π2p').replace(/π2p (\d+)(, | and )σ2p (\d+)/g, 'σ2p $3$2π2p $1')
}

/** While the fill is open a card for another part names no orbital that holds electrons: a list of them in brackets
 *  ("8 in bonding orbitals (σ2s, σ2p and π2p)") is the fill written out on a small species (code review r1 M1). */
export function fillFree(line: string): string {
  return line.replace(/\s*\([^()]*[σπ][^()]*\)/g, '')
}

/** The card for a wrong answer to part `p` on try `n`, with the parts in `open` still unanswered. */
export function cardOn(sh: Sheet, p: PartNo, ask: Ask, value: string, n: number, open: readonly PartNo[]): Shown | null {
  const v = judge(ask, value, { unpairedGiven: unpairedGiven(sh) })
  if (v.right) return null
  const card = cardFor(ask, value, v, n)
  let lines = card.lines
  if (open.includes(2) && asked(sh, 2)) lines = lines.map(orderFree)
  if (open.includes(3) && p !== 3) lines = lines.map(fillFree)
  return { ...card, lines }
}
/** The student's own count on part 5, when it was right on its own (W-MO-40 "the right count, the other word"). */
function unpairedGiven(sh: Sheet): number | undefined {
  const r = recordsOf(sh, 5)[0]
  return r && r.state === 'right' ? Number(r.value) : undefined
}

function settle(sh: Sheet, p: PartNo, i: number, next: AskRec): Sheet {
  const list = [...recordsOf(sh, p)]
  list[i] = next
  const parts = { ...sh.parts, [p]: list }
  const missed = next.tries > 0 && !sh.missed.includes(p) ? [...sh.missed, p] : sh.missed
  const out = { ...sh, parts, missed }
  const done = PART_ORDER.every((q) => settled(out, q))
  return { ...out, done, saved: done ? sheetId(sh.key, missed.length === 0) : null }
}

/** An answer to the open question of part `p` (typed text or a choice value). A part that waits, an empty box, text
 *  that is not a number, and the same wrong answer again are not tries. */
export function answer(sh: Sheet, p: PartNo, raw: string): Outcome {
  if (!partOpen(sh, p) || p === 3) return { sheet: sh, event: 'none' }
  const r = askAt(sh, p)!
  const i = recordsOf(sh, p).indexOf(r)
  let value = raw.trim()
  if (r.ask.kind === 'bo') {
    const b = readBondOrder(raw)
    if (!b.ok) return { sheet: sh, event: b.why === 'empty' ? 'none' : b.why }
    value = String(b.value)
  } else if (r.ask.kind === 'valence' || r.ask.kind === 'unpaired') {
    const n = readWhole(raw)
    if (n === null) return { sheet: sh, event: 'none' }
    value = String(n)
  } else if (r.ask.kind === 'config') {
    if (!value) return { sheet: sh, event: 'none' }
  } else if (!r.ask.choices?.some((c) => c.value === value)) return { sheet: sh, event: 'none' }
  const v = judge(r.ask, value, { unpairedGiven: unpairedGiven(sh) })
  if (v.right) return { sheet: settle(sh, p, i, { ...r, state: 'right', value }), event: 'right', value }
  if (r.last === value) return { sheet: sh, event: 'none' }
  const tries = r.tries + 1
  const given = tries >= r.ask.last
  const card = cardOn(sh, p, r.ask, value, tries, openNow(sh, p))!
  const next: AskRec = { ...r, tries, last: value, state: given ? 'given' : 'open', value: given ? r.ask.right : null }
  const sheet = given ? settle(sh, p, i, next) : { ...sh, parts: { ...sh.parts, [p]: recordsOf(sh, p).map((x, j) => (j === i ? next : x)) }, missed: sh.missed.includes(p) ? sh.missed : [...sh.missed, p] }
  return { sheet, event: given ? 'given' : 'wrong', card, value }
}

/** "Check the diagram" on part 3 (§6.3): the board judged by the engine. The same wrong board again is not a try; the
 *  third wrong check hands the fill over (the board then takes the right fill as the app's). */
export function checkFill(sh: Sheet, board: Fill): Outcome {
  if (!partOpen(sh, 3)) return { sheet: sh, event: 'none' }
  const r = askAt(sh, 3)!
  const v = judgeFill(sh.key, board)
  const text = JSON.stringify(normal(board))
  if (v.right) return { sheet: settle(sh, 3, 0, { ...r, state: 'right', value: text }), event: 'right' }
  if (r.last === text) return { sheet: sh, event: 'none' }
  const tries = r.tries + 1
  const given = tries >= r.ask.last
  const part1Open = asked(sh, 1) && !settled(sh, 1)
  const card = fillCard(sh.key, board, v.ideas, tries, part1Open)
  const lines = openNow(sh, 3).includes(2) ? card.lines.map(orderFree) : card.lines
  const next: AskRec = { ...r, tries, last: text, state: given && !part1Open ? 'given' : 'open', value: null }
  const sheet = next.state === 'given' ? settle(sh, 3, 0, next) : { ...sh, parts: { ...sh.parts, 3: [next] }, missed: sh.missed.includes(3) ? sh.missed : [...sh.missed, 3 as PartNo] }
  return { sheet, event: next.state === 'given' ? 'given' : 'wrong', card: { ...card, lines, gives: next.state === 'given' } }
}
/** A board with empty orbitals left out, so two boards with the same electrons compare equal. */
function normal(f: Fill): Record<string, readonly string[]> {
  return Object.fromEntries(Object.entries(f).filter(([, e]) => (e?.length ?? 0) > 0).sort(([a], [b]) => a.localeCompare(b))) as Record<string, readonly string[]>
}

/** The line under the bond order box after an entry that is not a try (§6.2), its examples seeded per sheet (P-01). */
export function formatLine(sh: Sheet, why: 'format' | 'not-half'): string {
  const ex = formatExamples(fill(sp(sh.key)).bondOrder, seedOf(sh.key))
  return why === 'format' ? pt('w.sheet.4.fmt.text', ex) : pt('w.sheet.4.fmt.half', ex)
}

/** The species' name line (§2.4): "O2^2+: 2 oxygen atoms, 2+ charge", or "O2: 2 oxygen atoms". */
export function nameLine(key: string): string {
  const s = sp(key)
  const X = ELEMENT[s.atoms[0]]!
  const q = s.charge
  return q === 0 ? pt('w.sheet.title.neutral', { S: formula(s), X }) : pt('w.sheet.title.ion', { S: formula(s), X, q: `${Math.abs(q)}${q > 0 ? '+' : '−'}` })
}
const ELEMENT: Readonly<Record<string, string>> = { H: 'hydrogen', He: 'helium', Li: 'lithium', Be: 'beryllium', B: 'boron', C: 'carbon', N: 'nitrogen', O: 'oxygen', F: 'fluorine', Ne: 'neon' }

const boText = (x: number) => (Number.isInteger(x) ? String(x) : x < 1 ? '½' : `${Math.floor(x)}½`)
/** A settled answer as the row and the finished card show it (draft notation). */
export function valueText(sh: Sheet, p: PartNo, r: AskRec): string {
  const s = sp(sh.key)
  const f = fill(s)
  const v = r.value ?? r.ask.right
  switch (r.ask.kind) {
    case 'valence':
    case 'unpaired':
      return v
    case 'order':
      return orderLabel(sh.key, v)
    case 'bo':
      return boText(Number(v))
    case 'magnetism':
      return pt(v === 'paramagnetic' ? 'w.sheet.5.choice.para' : 'w.sheet.5.choice.dia')
    case 'config':
      return r.ask.right
    case 'move':
      return levelText(v as LevelId)
    case 'dir':
      return pt(v === 'up' ? 'w.sheet.7.choice.up' : v === 'down' ? 'w.sheet.7.choice.down' : 'w.sheet.7.choice.same')
    default:
      void p
      void f
      return v
  }
}
/** A diagram pick's label by content (copy X-04). */
export function orderLabel(key: string, v: string): string {
  if (v === '1s') return pt('w.sheet.2.choice.1s')
  if (v === 'p2') return pt('w.sheet.2.choice.p2')
  void key
  return pt(v === 'mixed' ? 'w.sheet.2.choice.pi' : 'w.sheet.2.choice.sigma')
}

/** The finished card's lines (§6.5): one per asked part, part 5 as its count and its word, part 7 as one line. A
 *  filled-in part 2 shows its diagram too; hidden parts are left out. */
export function summary(sh: Sheet): { part: PartNo; label: string; value: string }[] {
  const s = sp(sh.key)
  const out: { part: PartNo; label: string; value: string }[] = []
  const period1 = fill(s).order === '1s'
  if (asked(sh, 1)) out.push({ part: 1, label: pt(period1 ? 'w.sheet.part.1.p1' : 'w.sheet.part.1'), value: valueText(sh, 1, recordsOf(sh, 1)[0]!) })
  if (sh.modes[2] !== 'hidden') out.push({ part: 2, label: pt('w.sheet.part.2'), value: orderLabel(sh.key, asked(sh, 2) ? (recordsOf(sh, 2)[0]!.value ?? recordsOf(sh, 2)[0]!.ask.right) : smallSheet(s) ? 'p2' : fill(s).order) })
  out.push({ part: 4, label: pt('w.sheet.part.4'), value: valueText(sh, 4, recordsOf(sh, 4)[0]!) })
  const [count, mag] = recordsOf(sh, 5)
  out.push({ part: 5, label: pt('w.sheet.part.5'), value: valueText(sh, 5, count!) })
  out.push({ part: 5, label: pt('w.sheet.part.5b'), value: valueText(sh, 5, mag!) })
  if (asked(sh, 6)) out.push({ part: 6, label: pt('w.sheet.part.6'), value: recordsOf(sh, 6)[0]!.ask.right })
  if (asked(sh, 7)) {
    const ch = sheetChange(sh.key)!
    const e = electronChange(s, ch.delta)!
    out.push({
      part: 7,
      label: pt('w.sheet.part.7'),
      value: pt('w.sheet.done.p7', {
        S: formula(s),
        S2: formula(e.result),
        verb: pt(ch.delta === 1 ? 'w.sheet.done.verb.add' : 'w.sheet.done.verb.take'),
        orb: levelText(e.level),
        dir: pt(e.after > e.before ? 'w.sheet.done.dir.up' : 'w.sheet.done.dir.down'),
      }),
    })
  }
  return out
}

// ---------------------------------------------------------------------------------------------
// the queue "Next molecule or ion" follows (§6.5, §11.2; D-0035's nextAt)

/** A sheet finished with a missed part comes back after this many others are finished (D-0035). */
export const COME_BACK = 3
export type Queue = { finished: number; back: readonly { key: string; due: number }[] }
export const freshQueue = (): Queue => ({ finished: 0, back: [] })

/** Count a finished sheet; one with a missed part comes back COME_BACK sheets later. */
export function finished(q: Queue, key: string, missed: boolean): Queue {
  const n = q.finished + 1
  const back = q.back.filter((x) => x.key !== key)
  return { finished: n, back: missed ? [...back, { key, due: n + COME_BACK }] : back }
}

/** The sheet the picker opens on: a sheet due from an earlier visit (xm: and no x:), else the first unfinished, else
 *  the first open. */
export function firstSheet(q: Queue, solved: readonly string[], k: Known): string {
  const open = openSheets(k)
  const saved = savedPractice(solved)
  void q
  return open.find((x) => saved.due.has(x)) ?? open.find((x) => !saved.done.has(x)) ?? open[0] ?? 'h2'
}

/** The contrast pick after a missed part (§6.5, §8.2): the species closest to the missed idea, among unfinished sheets. */
function contrastFor(cur: string, hint: string | null, unfinished: readonly string[]): string | null {
  if (!hint) return null
  const part = Number(hint.replace('part:', ''))
  const c = fill(sp(cur))
  const f = (k: string) => fill(sp(k))
  const pick = (ok: (k: string) => boolean) => unfinished.find((k) => k !== cur && ok(k)) ?? null
  if (part === 2) return c.order === '1s' ? null : pick((k) => f(k).order !== '1s' && f(k).order !== c.order && !smallSheet(sp(k)))
  if (part === 5 && c.order === 'mixed' && (c.electrons === 6 || c.electrons === 8)) return pick((k) => f(k).order === 'mixed' && f(k).electrons === (c.electrons === 6 ? 8 : 6))
  if (part === 4) return pick((k) => !Number.isInteger(f(k).bondOrder))
  if (part === 7) {
    const ch = sheetChange(cur)
    const e = ch ? electronChange(sp(cur), ch.delta) : null
    if (!e) return null
    return pick((k) => {
      const ck = sheetChange(k)
      const ek = ck ? electronChange(sp(k), ck.delta) : null
      return !!ek && ek.bonding !== e.bonding
    })
  }
  return null
}

/** "Next molecule or ion": a missed sheet whose turn has come; one due from an earlier visit every COME_BACK sheets;
 *  the contrast pick after a missed part; the next unfinished sheet in set order; a missed sheet early; the next in
 *  order (D-0035, §6.5, §11.2). `hint` names the missed part of the sheet just finished ('part:5'). */
export function nextSheet(q: Queue, cur: string, solved: readonly string[], k: Known, hint: string | null): string {
  const open = openSheets(k)
  const saved = savedPractice(solved)
  const due = q.back.find((x) => x.key !== cur && x.due <= q.finished && open.includes(x.key))
  if (due) return due.key
  const old = open.find((x) => x !== cur && saved.due.has(x) && !q.back.some((b) => b.key === x))
  if (old && q.finished % COME_BACK === 0) return old
  const unfinished = open.filter((x) => !saved.done.has(x))
  const contrast = contrastFor(cur, hint, unfinished)
  if (contrast) return contrast
  const from = Math.max(0, open.indexOf(cur))
  const after = [...open.slice(from + 1), ...open.slice(0, from)]
  const next = after.find((x) => !saved.done.has(x))
  if (next) return next
  const early = q.back.find((x) => x.key !== cur && open.includes(x.key))
  if (early) return early.key
  return after[0] ?? cur
}

/** The set a sheet belongs to. */
export const setOf = (key: string) => EXERCISE_SETS.find((x) => x.keys.includes(key)) ?? null

/** The open-question kinds of every part still unanswered (terms-and-nav §3 "Practice item": the union of their rows). */
export function openKinds(sh: Sheet): string[] {
  const out = new Set<string>()
  for (const p of PART_ORDER) if (asked(sh, p) && !settled(sh, p)) for (const r of recordsOf(sh, p)) if (r.state === 'open') for (const k of OPEN_KIND[r.ask.kind]) out.add(k)
  return [...out]
}

// ---------------------------------------------------------------------------------------------
// the why-line each part shows when it settles right (the right-answer moment; §7.6)

/** The right line a part shows when it settles (the why-line of the right-answer moment; §7.6). */
export function rightLine(sh: Sheet, p: PartNo, kind: string): string {
  const s = sp(sh.key)
  const f = fill(s)
  const S = formula(s)
  const X2 = `${s.atoms[0]}2`
  const Xname = ELEMENT[s.atoms[0]]!
  const v = (f.electrons + s.charge) / 2
  const q = s.charge
  const w = { text: (id: string, slots: Record<string, string | number>) => text(id as WordId, slots) }
  switch (kind) {
    case 'valence':
      if (f.order === '1s') return q === 0 ? w.text('w.g1b.right.p1-neutral', { X: Xname, v, S, n: f.electrons }) : pt('w.sheet.1.right.p1-ion', { X: Xname, v, q: `${Math.abs(q)}${q > 0 ? '+' : '−'}`, change: pt(q > 0 ? 'w.sheet.1.right.take' : 'w.sheet.1.right.add', { k: Math.abs(q) }), S, n: f.electrons, electrons: f.electrons === 1 ? 'electron' : 'electrons' })
      if (q === 0) return w.text('w.g1b.right.short', { X: Xname, v, S, n: f.electrons })
      return w.text(q > 0 ? 'w.g1b.right.cation' : 'w.g1b.right.anion', { X: Xname, v, q: `${Math.abs(q)}${q > 0 ? '+' : '−'}`, k: Math.abs(q), S, n: f.electrons })
    case 'order':
      if (f.order === '1s') return pt('w.sheet.2.right.p1', { S })
      if (f.electrons <= 4) return f.electrons === 1 ? pt('w.sheet.2.pre.set2.one', { S }) : pt('w.sheet.2.pre.set2', { S, n: f.electrons })
      if (q !== 0) return w.text(f.order === 'mixed' ? 'w.g2.right.ion-mixed' : 'w.g2.right.ion-o', { S, X: Xname, X2 })
      return pt('w.sheet.2.right', { S, order: f.order === 'mixed' ? 'π2p below σ2p' : 'σ2p below π2p', range: f.order === 'mixed' ? 'Li2 to N2' : 'O2 to Ne2', sits: f.order === 'mixed' ? 'the two π2p orbitals sit below σ2p' : 'σ2p sits below the two π2p orbitals' })
    case 'fill':
      // a π orbital holding one electron: the one-each rule shaped this fill, so the line names it (design gate r1)
      if (Object.entries(f.fill).some(([k, e]) => k.startsWith('pi') && (e?.length ?? 0) === 1)) return pt('w.sheet.3.right.pairs', { n: f.electrons, S })
      return pt(f.order === 'mixed' && f.electrons > 6 ? 'w.sheet.3.right.mixed' : 'w.sheet.3.right', { n: f.electrons, S })
    case 'bo':
      return pt('w.quiz.right.bo', { S, b: f.bonding, a: f.antibonding, BO: boText(f.bondOrder) })
    case 'unpaired': {
      if (f.unpaired === 0) return w.text('w.g5-1.right.zero', { S })
      const single = f.tally.find((t) => t.n % 2 === 1 || (t.level.startsWith('pi') && t.n === 2))
      if (f.unpaired === 1) return w.text('w.g5-1.right.one', { S, orb: single ? levelText(single.level) : '' })
      return w.text('w.g5-1.right.pair', { S, orb: single ? levelText(single.level) : '' })
    }
    case 'magnetism':
      // M-SRC: the guided G5.2 row by unpaired count and bond order (flow.ts g52RightId; SOURCES-2026-11-30 §Q36)
      return w.text(g52RightId(s), { S, u: f.unpaired })
    case 'config':
      return w.text(f.order === '1s' ? 'w.g6.right.p1' : 'w.g6.right', { config: recordsOf(sh, 6)[0]!.ask.right, S, n: f.electrons })
    case 'move': {
      const a = recordsOf(sh, 7)[0]!.ask
      return pt(a.delta === 1 ? 'w.pc.move.answer.add' : 'w.pc.move.answer.take', { S: formula({ atoms: s.atoms, charge: s.charge - a.delta! }), orb: levelText(a.right as LevelId), P: S })
    }
    case 'dir': {
      const a = recordsOf(sh, 7)[1]!.ask
      const lvl = recordsOf(sh, 7)[0]!.ask.right as LevelId
      const anti = lvl.endsWith('-star')
      return pt('w.quiz.right.change', { verb: a.delta === 1 ? 'goes into' : 'leaves', orb: levelText(lvl), kind: anti ? 'an antibonding' : 'a bonding', dir: a.right === 'up' ? 'goes up' : 'goes down' })
    }
  }
  void X2
  return ''
}

