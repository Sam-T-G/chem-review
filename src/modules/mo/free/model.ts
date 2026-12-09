// Free build's pure half (M-FREE, W5; plan B-guided/board-and-sim.md §10, §9.1, §9.2, §5.1; C-practice/terms-and-nav.md
// §9.4; lead fix round 1 rulings 1 to 4): which species open after which lesson, which readings a lesson must have
// been finished to see, the charge stepper's stops and refusals, the board's reading, the panel's lines, the chips,
// the tiles and the pair view's resting state. Pure: tests/mo-free.test.ts and tests/mo-free-leak.test.ts run it in
// Node, and free/part.ts draws from it. The chemistry is the engine's (MO2): readFill reads the board, fill gives the
// ground state, checkSpecies and inCoreScope decide the range (M-0012).
import { boText, checkSpecies, fill, fillCount, inCoreScope, levelOfOrbital, levelsOf, levelText, MO_ATOMS, orderFor, readFill, type ConfigTerm, type LevelId, type MoAtom, type MoOrder, type MoSpecies, type OrbitalKey } from '../../../chem/mo'
import type { FillIssue } from '../../../chem/mo-assess'
import type { Board } from '../actions'
import { ELEMENT, formula } from '../coach'
import { LESSONS, type LessonId } from '../flow'
import type { Slots, WordId } from '../words'

/** The picker's ten elements in periodic table order (board-and-sim.md §10.1). */
export const FREE_ELEMENTS: readonly MoAtom[] = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne']
const LESSON_ORDER: readonly LessonId[] = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13', 'L14']
const later = (a: LessonId, b: LessonId): LessonId => (LESSON_ORDER.indexOf(a) >= LESSON_ORDER.indexOf(b) ? a : b)

// ---------------------------------------------------------------------------------------------
// what a lesson must be finished for (lead ruling 1: free build never shows an answer that a lesson the student has
// not finished asks). Read from the ladder (A-ladder/ladder.md; flow.ts steps and pools), lesson by lesson:

/** The reading each lesson asks for, and so the lesson after which free build may show it:
 *  - bondOrder L4 (G4.1 to G4.4 on H2, H2+, H2-, He2+ and He2, after the He2+ prediction): the bonding and
 *    antibonding tally with the bond order, the Bond order chip, bond sticks, the atoms parting and the bond order 0 line;
 *  - magnetism L5 (G5.1, G5.2): the unpaired count, para- or diamagnetic, the magnet;
 *  - order L9 (G2, "Which diagram?"): which order a period 2 species uses, as a line or a tile, and the what-if switch
 *    (DECISIONS Q52: "opened after L9");
 *  - config L11 (G6): the MO configuration;
 *  - length L13 (G7.2 a and d: "which has the shortest/longest bond" on one-element series; ladder.md "The pair views
 *    move to their bond-length distances only after the length question is answered"): the pair view's distance off
 *    the middle and "Not to scale" (code r2 R2-M1).
 *  O2's unpaired electrons (L10) and the ions L12 compares are held back by what opens when (opensAfter), not by a
 *  reading. L6 (σ and π from p orbitals) is drawn by the board for every period 2 species, as L7 and L8 already do. */
export const READS = { bondOrder: 'L4', magnetism: 'L5', order: 'L9', config: 'L11', length: 'L13' } as const satisfies Record<string, LessonId>
export type Gates = Record<keyof typeof READS, boolean>
export const gatesOf = (solved: readonly string[]): Gates => ({
  bondOrder: solved.includes(READS.bondOrder),
  magnetism: solved.includes(READS.magnetism),
  order: solved.includes(READS.order),
  config: solved.includes(READS.config),
  length: solved.includes(READS.length),
})

/** The ions L12 compares with their parents (PR-O2-PLUS, PR-N2-PLUS, G3c; flow.ts L12 pools): they open after L12. */
export const L12_IONS: readonly string[] = [...new Set(Object.values(LESSONS.L12.pools).flat().filter((e) => /^[a-z]{1,2}2-[pm]\d$/.test(e)))]

/** Every species a pool of L0 to L11 uses (flow.ts pools): the ions free build may open before L12. */
const EARLY_POOLS: ReadonlySet<string> = new Set(LESSON_ORDER.slice(0, LESSON_ORDER.indexOf('L12')).flatMap((l) => Object.values(LESSONS[l].pools).flat()))

/** The lesson after which a species opens (terms-and-nav.md §9.4, board-and-sim.md §10.1, lead ruling 1): H and He
 *  after L3; Li and Be after L7; B, C and N after L8; F and Ne after L9; O2 after L10, and with it F2 2+, whose 12
 *  electrons on oxygen's count show O2's two unpaired electrons (C-M5); the ions L12 compares after L12. Fix round 2
 *  (plan gap, lead ruling): any other ion compares with its parent the way L12 does (N2 2+ against N2: the bond order
 *  and the orbital the electrons left), so it opens after L12 too, unless a pool before L12 uses it (L4's H2+, H2−
 *  and He2+; L7's Li2+ and Be2+; L8's B2+, C2 2+ and C2−; L10's F2 2+). */
export function opensAfter(sp: MoSpecies): LessonId {
  const el = sp.atoms[0]
  let l: LessonId = el === 'H' || el === 'He' ? 'L3' : el === 'Li' || el === 'Be' ? 'L7' : el === 'B' || el === 'C' || el === 'N' ? 'L8' : el === 'O' ? 'L10' : 'L9'
  if (checkSpecies(sp) === null && fill(sp).electrons === 12 && sp.charge !== 0) l = later(l, 'L10')
  if (checkSpecies(sp) === null && L12_IONS.includes(speciesKey(sp))) l = later(l, 'L12')
  if (sp.charge !== 0 && !EARLY_POOLS.has(speciesKey(sp))) l = later(l, 'L12')
  return l
}
const speciesKey = (sp: MoSpecies) => `${sp.atoms[0].toLowerCase()}2${sp.charge > 0 ? `-p${sp.charge}` : sp.charge < 0 ? `-m${-sp.charge}` : ''}`
export const isOpen = (sp: MoSpecies, solved: readonly string[]): boolean => solved.includes(opensAfter(sp))
/** The first lesson that opens any species of the element. */
export function elementOpensAfter(el: MoAtom): LessonId {
  const ls = freeScope().filter((s) => s.atoms[0] === el).map(opensAfter)
  return ls.reduce((a, b) => (LESSON_ORDER.indexOf(b) < LESSON_ORDER.indexOf(a) ? b : a))
}
export const elementOpen = (el: MoAtom, solved: readonly string[]): boolean => solved.includes(elementOpensAfter(el))
/** The tab opens after L3, the first lesson that fills a diagram (§9.4). */
export const FREE_OPENS: LessonId = 'L3'
export const freeOpen = (solved: readonly string[]): boolean => solved.includes(FREE_OPENS)
/** The charge an element opens on: neutral when it is open, else the open charge nearest 0. */
export function firstCharge(el: MoAtom, solved: readonly string[]): number {
  const open = freeScope().filter((s) => s.atoms[0] === el && isOpen(s, solved)).map((s) => s.charge)
  return open.sort((a, b) => Math.abs(a) - Math.abs(b) || b - a)[0] ?? 0
}

/** Every species free build can show: the engine's core scope (charges 2− to 2+, plus C2⁴⁺; H2²⁺, Li2²⁺, He2⁻,
 *  He2²⁻, Ne2⁻ and Ne2²⁻ refused). */
export function freeScope(): MoSpecies[] {
  const out: MoSpecies[] = []
  for (const el of FREE_ELEMENTS)
    for (let q = -4; q <= 4; q++) {
      const s: MoSpecies = { atoms: [el, el], charge: q }
      if (inCoreScope(s)) out.push(s)
    }
  return out
}

/** The next lesson that adds species to the list (the line under the picker, terms-and-nav.md §9.9), or null. */
export function nextOpening(solved: readonly string[]): LessonId | null {
  const ls = [...new Set(freeScope().map(opensAfter))].sort((a, b) => LESSON_ORDER.indexOf(a) - LESSON_ORDER.indexOf(b))
  return ls.find((l) => !solved.includes(l)) ?? null
}
/** That line, in the lock lines' comma form, so a title with its own colon reads once (gate r2 m1). */
export function moreLine(w: Words, solved: readonly string[]): string | null {
  const l = nextOpening(solved)
  return l ? tidy(w.text('w.free.more', { N: Number(l.slice(1)), title: LESSONS[l].title })) : null
}

// ---------------------------------------------------------------------------------------------
// the charge stepper (board-and-sim.md §10.2)

export type ChargeStep =
  /** `skipped`: a charge not open yet that the step passed over (C2+ between C2 and C2 2+ before L12), with the lesson
   *  that opens it, so the panel says why the stepper jumped. `film`: whether the charge film plays (§10.2). A step past
   *  an L12 ion before L12 plays none (no ghost, no electron leaving), since watching C2 lose its π2p electrons on the way
   *  to C2 2+ answers L12's questions on C2+ (lead ruling M3, code r3). */
  | { ok: true; charge: number; skipped?: { charge: number; lesson: LessonId }; film: boolean }
  /** The stepper's end: the button is off (2− and 2+; 4+ for carbon). */
  | { ok: false; why: 'end' }
  /** A species the engine refuses: the stepper stops before it with one line. */
  | { ok: false; why: 'refused'; line: WordId }
  /** A species not open yet, with none open past it: the locked-press rule with its lesson. */
  | { ok: false; why: 'locked'; charge: number; lesson: LessonId }

/** One press of "−" (dir −1) or "+" (dir +1) on the charge. Carbon steps 2+ → 4+ (C2⁴⁺, S28). */
export function stepCharge(el: MoAtom, q: number, dir: 1 | -1, solved: readonly string[]): ChargeStep {
  let next = q + dir
  if (el === 'C' && q === 2 && dir === 1) next = 4
  if (el === 'C' && q === 4 && dir === -1) next = 2
  if (Math.abs(next) > 2 && !(el === 'C' && next === 4)) return { ok: false, why: 'end' }
  const sp: MoSpecies = { atoms: [el, el], charge: next }
  const why = checkSpecies(sp)
  if (why === 'too-many-electrons') return { ok: false, why: 'refused', line: el === 'He' ? 'w.free.he2-limit' : 'w.free.ne2-limit' }
  if (why === 'no-electrons') return { ok: false, why: 'refused', line: el === 'H' ? 'w.free.no-e.h' : 'w.free.no-e.li' }
  if (why !== null) return { ok: false, why: 'end' }
  if (!isOpen(sp, solved)) {
    // an open charge on the far side stays reachable, and the line names the one passed over
    const past = stepCharge(el, next, dir, solved)
    return past.ok ? { ok: true, charge: past.charge, skipped: past.skipped ?? { charge: next, lesson: opensAfter(sp) }, film: false } : { ok: false, why: 'locked', charge: next, lesson: opensAfter(sp) }
  }
  return { ok: true, charge: next, film: true }
}

// ---------------------------------------------------------------------------------------------
// the reading (board-and-sim.md §10.4; lead rulings 3 and 4)

export type FreeRead = {
  species: MoSpecies
  /** The order the board shows: the species' own, or the other one while the what-if switch is on (ruling 2). */
  order: MoOrder
  whatIf: boolean
  /** The species' valence electrons: the bank plus the electrons on the board. */
  total: number
  placed: number
  bank: number
  bonding: number
  antibonding: number
  bondOrder: number
  unpaired: number
  magnetism: 'paramagnetic' | 'diamagnetic'
  config: readonly ConfigTerm[]
  /** The engine's aufbau and Hund issues on the board's own count, in the order shown. */
  issues: readonly FillIssue[]
  /** Every electron is on the diagram. */
  complete: boolean
  /** The board is the ground state in the order shown: complete and no issue. Only this board gets a bond order,
   *  magnetism, the configuration, sticks or a magnet (ruling 3: "a partial board shows its placed count and the rule
   *  lines only"; §10.4: "no bond order is given for a board that breaks a rule"). */
  ground: boolean
}

export function freeRead(sp: MoSpecies, board: Board, shown?: MoOrder): FreeRead {
  const own = orderFor(sp)
  const order = shown ?? own
  const r = readFill(board.placed, order)
  const total = fill(sp).electrons
  const complete = board.bank === 0 && r.electrons === total
  return {
    species: sp,
    order,
    whatIf: order !== own,
    total,
    placed: r.electrons,
    bank: board.bank,
    bonding: r.bonding,
    antibonding: r.antibonding,
    bondOrder: r.bondOrder,
    unpaired: r.unpaired,
    magnetism: r.magnetism,
    config: r.config,
    issues: r.issues,
    complete,
    ground: complete && r.issues.length === 0,
  }
}
/** The ground state in an order: the board Fill for me makes (the engine's fill for the shown order). */
export const groundFill = (sp: MoSpecies, order: MoOrder) => fillCount(fill(sp).electrons, order)

// ---------------------------------------------------------------------------------------------
// the panel's lines (board-and-sim.md §10.4, words-draft part B1 §7)

export type Words = { text: (id: WordId, slots?: Slots) => string }
export type Line = { k: string; text: string }

const MINUS = '−'
/** A charge as the panel writes it: '2+', '1−'; '0' for neutral. */
export const chargeText = (q: number): string => (q === 0 ? '0' : `${Math.abs(q)}${q > 0 ? '+' : MINUS}`)
/** A line that ends in a title with its own mark ("Which diagram?") keeps one mark (code review minor 1). */
export const tidy = (t: string): string => t.replace(/([?!.])\.$/, '$1')
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
/** A level list in prose: 'σ2s', 'σ2s and π2p', 'σ2s, σ2p and π2p'. */
function listOf(items: readonly string[], w: Words): string {
  if (items.length <= 1) return items[0] ?? ''
  const head = items.slice(0, -1).reduce((a, b) => w.text('w.list.more', { a, b }))
  return w.text('w.list.pair', { a: head, b: items[items.length - 1]! })
}
/** The configuration in the draft's notation: '(σ2s)^2(σ*2s)^1'. */
export const configPlain = (c: readonly ConfigTerm[]): string => c.map((t) => `(${levelText(t.level)})^${t.count}`).join('')
const e = (n: number) => (n === 1 ? '1 electron' : `${n} electrons`)

/** The line a press on a locked element or charge shows (the comma form, board-and-sim.md §10.1 R3X-11). */
export function lockLine(w: Words, what: { el: MoAtom } | { sp: MoSpecies }, lesson: LessonId): string {
  const slots = { L: Number(lesson.slice(1)), title: LESSONS[lesson].title }
  return tidy('el' in what ? w.text('w.free.locked.el', { ...slots, Xc: cap(ELEMENT[what.el]) }) : w.text('w.free.locked.sp', { ...slots, S: formula(what.sp) }))
}

/** What the student reads under the controls, in order: which diagram (after L9), the count, an ion's diagram, what
 *  on the board breaks a filling rule, and on the ground state only: the bond order worked in words (after L4), bond
 *  order 0 (after L4), the magnetism (after L5, never at bond order 0) and the configuration (after L11). */
export function freeLines(r: FreeRead, w: Words, solved: readonly string[]): Line[] {
  const g = gatesOf(solved)
  const sp = r.species
  const el = sp.atoms[0]
  const S = formula(sp)
  const X2 = `${el}2`
  const v = MO_ATOMS[el].valence
  const out: Line[] = []
  const own = orderFor(sp)
  if (r.order === '1s') out.push({ k: 'order', text: w.text('w.free.order.p1', { S }) })
  else if (g.order) {
    const word = (o: MoOrder) => (o === 'unmixed' ? 'σ2p below π2p' : 'π2p below σ2p')
    out.push({ k: 'order', text: r.whatIf ? w.text('w.free.order.whatif', { shown: word(r.order), S, real: word(own) }) : w.text(own === 'unmixed' ? 'w.free.order.o' : 'w.free.order.mixed', { S }) })
  }
  const q = sp.charge
  const total = `${r.total} valence ${r.total === 1 ? 'electron' : 'electrons'}`
  if (q === 0) out.push({ k: 'count', text: w.text(v === 1 ? 'w.free.count.v1' : 'w.free.total', { X: ELEMENT[el], v, S, total }) })
  else out.push({ k: 'count', text: w.text(v === 1 ? 'w.free.count.ion.v1' : 'w.free.total.ion', { X: ELEMENT[el], v, q: chargeText(q), 'adds / takes away': q < 0 ? 'adds' : 'takes away', k: Math.abs(q), S, total }) })
  // an order line already says which diagram the ion uses (code r2 n10)
  if (q !== 0 && !out.some((l) => l.k === 'order')) out.push({ k: 'ion', text: w.text('w.free.ion', { S, X: ELEMENT[el], X2 }) })
  for (const issue of r.issues) {
    const l = brokenLine(issue, r, w)
    if (l) out.push(l)
  }
  if (!r.ground) return out
  // a swapped board's readings are what the species would have on that diagram, each line marked so (gate r2 NM1)
  const swapped = (sentence: string) => (r.whatIf ? w.text('w.free.swapped', { sentence: sentence.charAt(0).toLowerCase() + sentence.slice(1) }) : sentence)
  if (g.bondOrder) {
    out.push({ k: 'bo', text: swapped(boLine(r, w)) })
    if (r.bondOrder === 0) out.push({ k: 'bo0', text: w.text('w.free.bo0') })
  }
  // bond order 0: the atoms don't stay together, so no line calls the molecule para- or diamagnetic (Q36, ruling 4)
  if (g.magnetism && r.bondOrder > 0) out.push({ k: 'mag', text: magLine(r, w) })
  if (g.config) out.push({ k: 'config', text: w.text(r.whatIf ? 'w.free.config.swapped' : 'w.free.config', { config: configPlain(r.config) }) })
  return out
}

/** The ground state's tally worked in words before the arithmetic (D-0018): one σ level reads in the singular. */
function boLine(r: FreeRead, w: Words): string {
  const part = (bonding: boolean, n: number) => {
    const ls = r.config.filter((t) => (levelText(t.level).includes('*') ? !bonding : bonding)).map((t) => t.level)
    const kind = bonding ? 'bonding' : 'antibonding'
    if (ls.length === 1 && !ls[0]!.startsWith('pi')) return w.text('w.free.bo.part.one', { kind, orb: levelText(ls[0]!), electrons: e(n) })
    return w.text('w.free.bo.part', { kind, list: listOf(ls.map((l) => levelText(l)), w), electrons: e(n) })
  }
  const BO = boText(r.bondOrder)
  if (r.antibonding === 0) return w.text('w.free.bo.sum.none-anti', { 'bonding part': cap(part(true, r.bonding)), B: r.bonding, BO })
  return w.text('w.free.bo.sum', { 'bonding part': cap(part(true, r.bonding)), 'antibonding part': part(false, r.antibonding), B: r.bonding, A: r.antibonding, BO })
}

/** A line that says what on the board breaks the filling rules, naming the levels (§10.4). Never "wrong": free build
 *  judges nothing (lead brief 2026-11-30). */
function brokenLine(issue: FillIssue, r: FreeRead, w: Words): Line | null {
  if (issue.kind === 'aufbau') {
    const top = issue.above[issue.above.length - 1]
    const low = issue.room[0]
    if (!top || !low) return null
    const lv = levelOfOrbital(top)
    const k = r.config.find((t) => t.level === lv)?.count ?? 0
    const orb = levelText(lv)
    const orb2 = levelText(levelOfOrbital(low))
    return { k: 'broken', text: k === 1 ? w.text('w.free.broken.one', { orb, orb2 }) : w.text('w.free.broken', { k, orb, orb2 }) }
  }
  if (issue.kind === 'hund-pair') return { k: `broken-${issue.level}`, text: w.text('w.free.broken.pair', { lvl: levelText(issue.level) }) }
  return null
}

/** The ground state's magnetism, with the orbitals that hold the unpaired electrons named (§10.4); on the what-if
 *  order, what the species would be on that diagram. */
function magLine(r: FreeRead, w: Words): string {
  const S = formula(r.species)
  if (r.whatIf) return w.text('w.free.mag.swapped', { S, 'unpaired electrons': r.unpaired === 1 ? '1 unpaired electron' : `${r.unpaired} unpaired electrons`, 'paramagnetic / diamagnetic': r.magnetism })
  if (r.unpaired === 0) return w.text('w.free.mag.dia', { S })
  const f = groundFill(r.species, r.order)
  const parts: string[] = []
  const levels = [...new Set((Object.keys(f) as OrbitalKey[]).filter((k) => f[k]?.length === 1).map(levelOfOrbital))]
  for (const lv of levels) {
    const singles = (Object.keys(f) as OrbitalKey[]).filter((k) => levelOfOrbital(k) === lv && f[k]?.length === 1).length
    const name = levelText(lv)
    if (!lv.startsWith('pi')) parts.push(w.text('w.free.mag.sigma', { orb: name }))
    else parts.push(w.text(singles === 2 ? 'w.free.mag.pi2' : 'w.free.mag.pi1', { lvl: name }))
  }
  const sentence = listOf(parts, w)
  return r.unpaired === 1 ? w.text('w.free.mag.one', { sentence, S }) : w.text('w.free.mag', { 'sentence on the unpaired electrons': sentence, S, U: r.unpaired })
}

// ---------------------------------------------------------------------------------------------
// the chips (board-and-sim.md §5.1 "Free build"; rulings 1, 3, 4): Placed always, green once every electron is on the
// diagram; on the ground state only, Bond order (after L4), Unpaired electrons on desktop and Magnetism (after L5,
// never at bond order 0). No right-or-wrong marks. A swapped board shows Placed and the swapped label only: its readings
// are what the species would have on that diagram, and the lines say so (gate r2 NM1).

export type FreeChip = { key: 'placed' | 'swap' | 'bo' | 'unpaired' | 'mag'; state: 'wait' | 'right' | 'live'; name: string; value: string; text: string }

export function freeChips(r: FreeRead, w: Words, phone: boolean, solved: readonly string[]): FreeChip[] {
  const g = gatesOf(solved)
  const kn = { k: r.placed, n: r.total }
  const [pn, pv] = w.text('w.check.placed-phone', kn).split(' / ')
  const out: FreeChip[] = [{ key: 'placed', state: r.complete ? 'right' : 'wait', name: phone ? pn! : w.text('w.check.placed', kn).replace(/ \d+ of \d+$/, ''), value: phone ? pv! : `${r.placed} of ${r.total}`, text: w.text('w.check.placed', kn) }]
  // the chip beside Placed says the board is swapped while the switch is on, on every size (gate r3 NM-new-1,
  // PM-2026-12-05-mfree item 6 on phones; Sam 2026-12-07: on desktop too, and the desktop tile went, so the chip says it once)
  if (r.whatIf && r.order !== '1s') {
    const text = w.text('w.free.tile.swapped', { order: w.text(r.order === 'mixed' ? 'w.g2.tile.mixed' : 'w.g2.tile.o') })
    const [name, value] = text.split(': ')
    out.push({ key: 'swap', state: 'live', name: name!, value: value ?? '', text })
  }
  if (!r.ground || r.whatIf) return out
  if (g.bondOrder) {
    const BO = boText(r.bondOrder)
    out.push({ key: 'bo', state: 'live', name: w.text('w.g4.check.bo-phone'), value: BO, text: w.text('w.free.bo.sr', { BO, 'bonding electrons': e(r.bonding), 'antibonding electrons': e(r.antibonding) }) })
  }
  if (!g.magnetism || r.bondOrder <= 0) return out
  // a phone holds three chips (§5.1 width table): the unpaired count goes into the Magnetism chip's spoken text
  if (!phone) out.push({ key: 'unpaired', state: 'live', name: w.text('w.g5.check.unpaired-phone'), value: String(r.unpaired), text: w.text('w.g5.check.unpaired', { u: r.unpaired }) })
  const mag = r.magnetism === 'paramagnetic' ? 'Paramagnetic' : 'Diamagnetic'
  // desktop as the guided chip writes it: "Magnetism:" and the word in lower case (code review minor 17)
  out.push({ key: 'mag', state: 'live', name: phone ? w.text('w.g5.check.mag-phone') : `${w.text('w.g5.check.mag-phone')}:`, value: phone ? mag : r.magnetism, text: w.text('w.free.mag.sr', { 'unpaired electrons': r.unpaired === 1 ? '1 unpaired electron' : `${r.unpaired} unpaired electrons`, 'paramagnetic / diamagnetic': r.magnetism }) })
  return out
}

/** The desktop ledger's tiles: the count, and the order once L9 is finished (a period 1 board says 1s at once). A
 *  swapped board draws no order tile: the swap chip beside Placed says it, once (Sam 2026-12-07; was gate r2 NM1's
 *  marked tile). */
export function freeTiles(r: FreeRead, w: Words, solved: readonly string[]): string[] {
  const out = [r.total === 1 ? w.text('w.free.tile.count.one') : w.text('w.g1b.ledger', { n: r.total })]
  if (r.order === '1s') out.push(w.text('w.g2.tile.p1'))
  else if (gatesOf(solved).order && !r.whatIf) out.push(w.text(r.order === 'mixed' ? 'w.g2.tile.mixed' : 'w.g2.tile.o'))
  return out
}

// ---------------------------------------------------------------------------------------------
// the pair view (board-and-sim.md §9.1 "Free build", §9.2; lead rulings 2026-11-30 on Q36 and Q37, fix round ruling 1)

export type FreePair = {
  /** 'question': a board that is not the ground state, a what-if board or a lesson not finished shows "?" at the middle
   *  distance. */
  look: 'question' | 'bonded' | 'apart'
  /** In units of the ball size: 2.2 the middle, 3.4 far. */
  distance: number
  bondOrder: number | null
  /** The magnet beside the pair: only on a bonded ground state once L5 is finished (Q36: none at bond order 0). */
  magnet: 'paramagnetic' | 'diamagnetic' | null
  /** "Not to scale" shows while a bonded pair sits off the middle distance (after L13 only). */
  scale: boolean
}
export const MIDDLE = 2.2
export const FAR = 3.4
/** The last bonded ground state the pair view drew, so a charge change within one element moves the distance by
 *  0.2 d per unit of bond order (S22 "Larger bond order = shorter bond", within one element), except carbon, whose
 *  distance holds (W6 chemistry minor 4: measured C2⁻ is longer than C2). */
export type PairMemo = { el: MoAtom; bondOrder: number; distance: number } | null

export function freePair(r: FreeRead, memo: PairMemo, solved: readonly string[]): { pair: FreePair; memo: PairMemo } {
  const g = gatesOf(solved)
  if (!r.ground || r.whatIf || !g.bondOrder) return { pair: { look: 'question', distance: MIDDLE, bondOrder: null, magnet: null, scale: false }, memo }
  const el = r.species.atoms[0]
  if (r.bondOrder <= 0) return { pair: { look: 'apart', distance: FAR, bondOrder: null, magnet: null, scale: false }, memo: { el, bondOrder: 0, distance: FAR } }
  // an element change, or any change up from bond order 0, starts at the middle distance (§9.1, gate R3-M4)
  const from = memo && memo.el === el && memo.bondOrder > 0 ? memo : null
  // W6-C (chemistry review minor 4, lead 2026-12-09): carbon keeps its distance, since NIST measures C2- (bond order
  // 2½) longer than C2 (1.26821 vs 1.24253 Å; SOURCES-2026-11-30 Q37) and the course rule would draw it shorter
  const raw = from ? (el === 'C' ? from.distance : from.distance - 0.2 * (r.bondOrder - from.bondOrder)) : MIDDLE
  const distance = Math.round(raw * 100) / 100
  // before L13 the pair stays at the middle distance, so it never answers L13's shortest or longest bond; the memo still
  // moves, so the distances are right once L13 is finished (code r2 R2-M1)
  const shown = g.length ? distance : MIDDLE
  return {
    pair: { look: 'bonded', distance: shown, bondOrder: r.bondOrder, magnet: g.magnetism ? r.magnetism : null, scale: Math.abs(shown - MIDDLE) > 0.001 },
    memo: { el, bondOrder: r.bondOrder, distance },
  }
}

// ---------------------------------------------------------------------------------------------
// the order numbers Fill for me pops (board-and-sim.md §10.3, §7 `number-fill`: one number per level in filling order,
// 1 to 6 on period 2 and 1 to 2 on period 1, the first time its level gets an electron)

export function fillNumbers(order: MoOrder, placed: Board['placed']): { level: LevelId; n: number }[] {
  return levelsOf(order)
    .map((l, i) => ({ level: l.level, n: i + 1, on: l.orbitals.some((k) => (placed[k]?.length ?? 0) > 0) }))
    .filter((x) => x.on)
    .map(({ level, n }) => ({ level, n }))
}

// ---------------------------------------------------------------------------------------------
// where free build reads a species (code review minor 11): only on the tab, and never a lesson's species

export function freeSpecies(s: { mode: string; lesson: string | null; species: string | null }): string | null {
  return s.mode === 'build' && s.lesson === null ? s.species : null
}

// ---------------------------------------------------------------------------------------------
// the cue (board-and-sim.md §6 "Free build": the element picker until a species is chosen, then the bank)

export function freeCue(s: { mode: string; lesson?: string | null; species: string | null; board: Board; solved: readonly string[] }): 'picker' | 'bank' | null {
  if (s.mode !== 'build' || !freeOpen(s.solved) || (s.lesson ?? null) !== null) return null
  if (!s.species) return 'picker'
  return s.board.bank > 0 ? 'bank' : null
}
