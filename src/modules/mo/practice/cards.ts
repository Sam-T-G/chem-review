// What a wrong answer in practice shows (M-PRACTICE, W5; plan C-practice/practice.md §4, §9; learning-apps "Wrong answers
// teach"): the catalog's card for the idea the engine names (coach.ts, wrong-ideas.md §1.3 and §1.4) on the guided face
// the part matches, or, for the question types the catalog has no face for (QT1, QT3, QT6, QT14, QT15 and the
// cross-element pick), practice's own card in words.ts. Three parts on the first miss (what the answer is, why it does
// not fit, the question handed back smaller), the rule on the second, the answer with its reason on the answer try; a
// two-way pick is final on the first pick and names the answer and the reason. Pure.
import { addElectron, electronChange, fill, fillCount, unpairedCount, levelsOf, levelText, MO_ATOMS, moKey, orderFor, otherOrder, removeElectron, type Fill, type LevelId, type MoSpecies } from '../../../chem/mo'
import { answerTry, coachShown, formula, type CoachCase, type Face } from '../coach'
import { configTerms, PAIR_PICKS, pairResult, RULES, type Ask, type Verdict } from './items'
import { sp, type PairRow } from './pool'
import { pt, type PracticeWordId, type PSlots } from './words'

/** What a try shows: the catalog id (or practice's own, `P-…`), the lines in order, and whether it gives the answer. */
export type Shown = { id: string; lines: string[]; gives: boolean }

/** The extra a part needs to build its case: the student's own count on a sheet's part 5 (for "terms swapped"), and
 *  whether part 1 is still open (a fill card then says only "more" or "fewer", §6.3). */
export type CardContext = { unpairedGiven?: number; part1Open?: boolean }

const S = (key: string) => formula(sp(key))
const orb = (l: string) => levelText(l as LevelId)
const bo = (x: number) => (x === Math.floor(x) ? String(x) : x < 1 ? '½' : `${Math.floor(x)}½`)
const list = (xs: readonly string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

/** The lines of a try from a card's parts, by the shared rule (coach.ts `coachShown`). */
function shownOf(id: string, card: { what: string; why: string; ask: string; try2: string; answer: string }, n: number, last: number): Shown {
  if (n >= last) {
    const lead = last === 1 ? [card.what, card.why] : []
    return { id, lines: [...lead, card.answer].filter(Boolean), gives: true }
  }
  if (n === 2) return { id, lines: [card.try2].filter(Boolean), gives: false }
  return { id, lines: [card.what, card.why, card.ask].filter(Boolean), gives: false }
}
const w = (id: PracticeWordId, s: PSlots = {}) => pt(id, s)

/** The board after the student's pick on a part 7 move: the parent's fill with an electron put in, or taken from, the
 *  level picked (its first orbital with room, or its last orbital holding one). */
function movedBoard(parent: MoSpecies, delta: 1 | -1, level: LevelId): Fill {
  const f = fill(parent)
  const l = levelsOf(f.order).find((x) => x.level === level)
  if (!l) return f.fill
  if (delta === 1) {
    const k = l.orbitals.find((o) => (f.fill[o]?.length ?? 0) < 2)
    const op = k ? addElectron(f.fill, f.order, k) : null
    return op?.ok ? op.fill : f.fill
  }
  const k = [...l.orbitals].reverse().find((o) => (f.fill[o]?.length ?? 0) > 0)
  const op = k ? removeElectron(f.fill, f.order, k) : null
  return op?.ok ? op.fill : f.fill
}

/** The catalog's card for a part, or null when the part has no catalog face. `face` is the guided step it matches. */
function catalogCase(a: Ask, value: string, v: Verdict, cx: CardContext): CoachCase | null {
  const s = a.key ? sp(a.key) : null
  const base = (face: Face, extra: Partial<CoachCase> = {}): CoachCase => ({ face, s: s!, ideas: v.ideas, facts: v.facts, ...extra })
  switch (a.kind) {
    case 'valence': {
      // W6-C (W6-L13): a count that is both every electron (1s too) and two full shells (O2's 16) gets W-MO-07, since
      // the catalog has no collision row for the pair and its plain W-MO-91 card names neither idea
      const both = v.ideas.length === 2 && v.ideas.includes('core-counted') && v.ideas.includes('full-shells')
      return base('G1b', { given: Number(value), ...(both ? { ideas: ['core-counted'] } : {}) })
    }
    case 'order':
      return base(a.choices?.length === 2 ? 'G2.two' : 'G2', { given: value })
    case 'bo':
      return base('G4.3', { given: Number(value) })
    case 'tallies': {
      const [nb, na] = value.split(':').map(Number)
      return base('G4.2', { nb, na })
    }
    case 'unpaired':
      return base('G5.1.count', { given: Number(value) })
    case 'magnetism':
      return base('G5.2', { given: value })
    case 'config': {
      const terms = configTerms(value)
      return base('G6', { terms })
    }
    case 'move': {
      const ch = electronChange(s!, a.delta!)!
      return { face: 'G3c.move', s: ch.result, parent: s!, delta: a.delta!, ideas: v.ideas, facts: v.facts, level: value as LevelId, board: movedBoard(s!, a.delta!, value as LevelId) }
    }
    case 'dir': {
      const ch = electronChange(s!, a.delta!)!
      return { face: 'G3c.dir', s: ch.result, parent: s!, delta: a.delta!, ideas: v.ideas, facts: v.facts, given: value }
    }
    case 'stronger':
    case 'stable':
    case 'longest': {
      const lst = a.keys!.map(sp)
      if (new Set(lst.map((x) => x.atoms[0])).size > 1) return null
      const part = a.kind === 'stronger' ? 'b' : a.kind === 'stable' ? 'c' : (a.part ?? 'd')
      return { face: 'G7.2', s: lst[0]!, ideas: v.ideas, facts: v.facts, list: lst, part, given: value }
    }
    case 'rank': {
      const lst = a.keys!.map(sp)
      return { face: 'G7.1', s: lst[0]!, ideas: v.ideas, facts: v.facts, list: lst, ranking: value.split('>').map((g) => g.split('=')) }
    }
    default:
      return null
  }
}

/** The card a wrong answer gets on try `n` (1 first). Throws when no card fits, so the sweep test finds it. */
export function cardFor(a: Ask, value: string, v: Verdict, n: number, cx: CardContext = {}): Shown {
  const last = a.last
  // the unpaired count on the other diagram's order (§9.2 drafts "QT8, the U order on C2"): practice's card, since the
  // catalog's count face has none for it
  if (a.kind === 'unpaired') {
    const own = countCard(a, value, n, last)
    if (own) return own
  }
  const own = ownCard(a, value, v, cx)
  if (own) return shownOf(own.id, own, n, last)
  const c = catalogCase(a, value, v, cx)
  if (!c) throw new Error(`practice: no card for ${a.kind}`)
  const choices = a.choices?.length ?? 3
  if (n < last) {
    const shown = coachShown(c, n, choices)
    return { id: shown.id, lines: shown.lines, gives: false }
  }
  // the try that hands the answer over is the part's own (the quiz's 2 where the catalog's face says 3, a period 1
  // move's two chips): a two-way pick names the pick and the reason before the answer, as the catalog's own final faces do
  const ans = coachShown(c, 99, choices)
  const lead = last === 1 && answerTry(c.face, choices) !== 1 ? coachShown(c, 1, choices).lines.slice(0, 2) : []
  // a move's answer is said from the student's own species, which may be the ion or the neutral one (catalog lines
  // assume the parent is neutral)
  const answer = a.kind === 'move' ? [moveAnswer(a)] : ans.lines
  return { id: ans.id, lines: [...lead, ...answer].filter(Boolean), gives: true }
}

/** The count cards the catalog's count face has no row for: 0 where a π level's 2 electrons sit one in each orbital
 *  (W-MO-22), 0 on B2, C2^2+ and Be2^2− where both ideas give it (§9.3), and the other diagram's count (W-MO-34, 35). */
function countCard(a: Ask, value: string, n: number, last: number): Shown | null {
  const s = sp(a.key!)
  const f = fill(s)
  const given = Number(value)
  const other = otherOrder(f.order)
  const onOther = other ? unpairedCount(fillCount(f.electrons, other)) : null
  const half = levelsOf(f.order).find((l) => l.kind === 'pi' && l.orbitals.every((o) => (f.fill[o]?.length ?? 0) === 1))
  if (given === 0 && half && !(f.order === 'mixed' && f.electrons === 6)) {
    const slots = { S: formula(s), lvl: orb(half.level) }
    const card = { what: w('w.pc.count.hund.what', slots), why: w('w.pc.count.hund.why', slots), ask: w('w.pc.count.hund.ask', slots), try2: w('w.pc.count.hund.why', slots), answer: w('w.pc.count.hund.answer', slots) }
    return shownOf('W-MO-22', card, n, last)
  }
  if (onOther !== null && onOther === given && given !== f.unpaired) return countOrderCard(a, value, n, last)
  return null
}
function countOrderCard(a: Ask, value: string, n: number, last: number): Shown {
  const s = sp(a.key!)
  const f = fill(s)
    const other = otherOrder(f.order)!
  const slots = { u: Number(value), electrons: Number(value) === 1 ? 'electron' : 'electrons', S: S(a.key!), wrongOrder: w(other === 'unmixed' ? 'w.pc.order.sat.sigma' : 'w.pc.order.sat.pi'), X: ELEMENT[s.atoms[0]]!, X2: `${s.atoms[0]}2`, rightOrder: w(f.order === 'mixed' ? 'w.pc.order.sits.pi' : 'w.pc.order.sits.sigma'), n: f.electrons, U: f.unpaired, unpaired: f.unpaired === 1 ? 'unpaired electron' : 'unpaired electrons' }
  const both = f.order === 'mixed' && f.electrons === 6 && Number(value) === 0
  const card = both ? {
    what: w('w.pc.count.both.what', slots),
    why: w('w.pc.count.both.why', slots),
    ask: w('w.pc.count.both.ask', slots),
    try2: `${w('w.pc.count.both.why', slots)} ${w('w.pc.count.alone')}`,
    answer: w('w.pc.count.both.answer', slots),
  } : {
    what: w('w.pc.count.order.what', slots),
    why: w('w.pc.count.order.why', slots),
    ask: w('w.pc.count.order.ask', slots),
    try2: `${w('w.pc.count.order.why', slots)} ${w('w.pc.count.order.try2', slots)}`,
    answer: w('w.pc.count.order.answer', slots),
  }
  return shownOf(both ? 'W-MO-22+34' : f.order === 'mixed' ? 'W-MO-34' : 'W-MO-35', card, n, last)
}

const ELEMENT: Readonly<Record<string, string>> = { H: 'hydrogen', He: 'helium', Li: 'lithium', Be: 'beryllium', B: 'boron', C: 'carbon', N: 'nitrogen', O: 'oxygen', F: 'fluorine', Ne: 'neon' }

type Own = { id: string; what: string; why: string; ask: string; try2: string; answer: string }

/** Practice's own cards for the types the catalog has no face for (§4: the [for A] rows and the fallbacks). */
function ownCard(a: Ask, value: string, v: Verdict, cx: CardContext): Own | null {
  switch (a.kind) {
    case 'move':
      return v.ideas.length ? null : moveCard(a, value)
    case 'bo':
      return v.ideas.length === 1 && v.ideas[0] === 'antibonding-added' ? boAllCard(a, value) : null
    case 'pair':
      return pairCard(a.pair!, value, v)
    case 'pairPic':
      return picCard(a.pair!, value as PairRow)
    case 'mistake':
      return mistakeCard(a, value)
    case 'rule':
      return ruleCard(a, value)
    case 'stack':
      return stackCard(a, value, v)
    case 'charge':
      return chargeCard(a, Number(value))
    case 'paired':
      return pairedCard(a)
    case 'stronger': {
      const lst = a.keys!.map(sp)
      if (new Set(lst.map((x) => x.atoms[0])).size > 1) return highCard(a, value)
      return null
    }
    default:
      return null
  }
}

// ---- QT9's orbital half when the engine names no idea
function moveCard(a: Ask, value: string): Own {
  const p = sp(a.key!)
  const f = fill(p)
  const P = formula(p)
  const tally = list(f.tally.filter((t) => t.n > 0).map((t) => w('w.pc.tally.one', { orb: orb(t.level), k: t.n })))
  const add = a.delta === 1
  const slots = { orb: orb(value), P }
  return {
    id: 'W-MO-93',
    what: w(add ? 'w.pc.move.full.what' : 'w.pc.move.empty.what', slots),
    why: w(add ? 'w.pc.move.full.why' : 'w.pc.move.empty.why'),
    ask: w(add ? 'w.pc.move.full.ask' : 'w.pc.move.empty.ask', { P }),
    try2: w('w.pc.move.try2', { P, tally }),
    answer: moveAnswer(a),
  }
}
function moveAnswer(a: Ask): string {
  const p = sp(a.key!)
  const ch = electronChange(p, a.delta!)!
  return w(a.delta === 1 ? 'w.pc.move.answer.add' : 'w.pc.move.answer.take', { S: formula(ch.result), orb: orb(ch.level), P: formula(p) })
}

// ---- QT5, n ÷ 2
function boAllCard(a: Ask, value: string): Own {
  const f = fill(sp(a.key!))
  const slots = { x: value === String(Number(value)) ? bo(Number(value)) : value, n: f.electrons, S: S(a.key!), a: f.antibonding, b: f.bonding, d: f.bonding - f.antibonding, BO: bo(f.bondOrder) }
  return { id: 'W-MO-30', what: w('w.pc.bo.all.what', slots), why: w('w.pc.bo.all.why', slots), ask: w('w.pc.bo.all.ask', slots), try2: w('w.pc.bo.all.try2', slots), answer: w('w.pc.bo.all.answer', slots) }
}

// ---- QT1
const COMB_TEXT: Readonly<Record<string, string>> = { sigma: 'σ', 'sigma-star': 'σ*', pi: 'π', 'pi-star': 'π*', none: 'no orbital' }
export const combText = (c: string): string => COMB_TEXT[c] ?? c
function wayOf(p: PairRow): 'end' | 'side' | 'cross' {
  const [x, y] = PAIR_PICKS[p]
  if (x.ao !== y.ao) return 'cross'
  return x.ao === 'py' || x.ao === 'pz' ? 'side' : 'end'
}
const sameSigns = (p: PairRow): boolean => PAIR_PICKS[p][0].phase === PAIR_PICKS[p][1].phase
export const pairDesc = (p: PairRow): string => pt(`w.pair.${p}` as PracticeWordId)
/** How a pair meets and its facing lobes' signs, for a right line's reason (design gate r1). */
export const pairWhy = (p: PairRow): { way: string; signs: string } => ({ way: w(`w.pc.pair.way.${wayOf(p)}` as PracticeWordId), signs: w(sameSigns(p) ? 'w.pc.pair.signs.same' : 'w.pc.pair.signs.opp') })
function pairCard(p: PairRow, value: string, v: Verdict): Own {
  const way = w(`w.pc.pair.way.${wayOf(p)}` as PracticeWordId)
  const signs = w(sameSigns(p) ? 'w.pc.pair.signs.same' : 'w.pc.pair.signs.opp')
  const right = pairResult(p)
  const pick = combText(value)
  const answer = right === 'none' ? w('w.pc.pair.answer.none') : w('w.pc.pair.answer', { pairdesc: pairDesc(p), orb: combText(right), way, signs })
  const try2 = w('w.pc.pair.try2')
  const idea = v.ideas[0]
  if (idea === 'any-two-combine') return { id: 'W-MO-15', what: w('w.pc.pair.cross.what', { pick }), why: w('w.pc.pair.cross.why'), ask: w('w.pc.pair.cross.ask'), try2, answer }
  if (idea === 'sigma-pi-swapped') {
    const pickWay = w(value.startsWith('pi') ? 'w.pc.pair.way.side' : 'w.pc.pair.way.end')
    return { id: 'W-MO-16', what: w('w.pc.pair.swap.what', { pick, pickWay }), why: w('w.pc.pair.swap.why', { way }), ask: w('w.pc.pair.swap.ask', { way }), try2, answer }
  }
  if (idea === 'phase-as-charge') return { id: 'W-MO-14', what: w('w.pc.pair.star.what', { pick, pickKind: value.endsWith('star') ? 'antibonding' : 'bonding' }), why: w('w.pc.pair.star.why'), ask: w('w.pc.pair.star.ask'), try2, answer }
  if (idea === 'out-of-phase-nothing') return { id: 'W-MO-11', what: w('w.pc.pair.nothing.what'), why: w('w.pc.pair.nothing.why'), ask: w('w.pc.pair.nothing.ask', { way }), try2, answer }
  // "no orbital" on a pair whose facing lobes add
  return { id: 'P-QT1', what: w('w.pc.pair.adds.what'), why: w('w.pc.pair.adds.why', { way }), ask: w('w.pc.pair.adds.ask', { way }), try2, answer }
}
function picCard(want: PairRow, pick: PairRow): Own {
  const r = pairResult(want)
  const orbName = combText(r)
  const diffWay = wayOf(pick) !== wayOf(want)
  const why = diffWay ? w('w.pc.pic.why.way', { orb: orbName, way: w(`w.pc.pair.way.${wayOf(want)}` as PracticeWordId) }) : w('w.pc.pic.why.signs', { orb: orbName, signs: w(sameSigns(want) ? 'w.pc.pair.signs.same' : 'w.pc.pair.signs.opp') })
  return {
    id: 'P-QT1b',
    what: w('w.pc.pic.what', { pickdesc: pairDesc(pick), pickMakes: combText(pairResult(pick)) }),
    why,
    ask: w('w.pc.pic.ask'),
    try2: w('w.pc.pair.try2'),
    answer: w('w.pc.pic.answer', { pairdesc: pairDesc(want), orb: orbName }),
  }
}

// ---- QT3
const RULE_NAME: Readonly<Record<string, PracticeWordId>> = { lowest: 'w.quiz.mistake.choice.lowest', two: 'w.quiz.mistake.choice.two', one: 'w.quiz.mistake.choice.one' }
export const ruleName = (r: string): string => pt(RULE_NAME[r]!)
/** The level just below the planted electron that still has room (the "lowest" plant). */
function lowWithRoom(a: Ask): string {
  const p = a.plant!
  const ls = levelsOf(orderFor(sp(a.key!)))
  const at = ls.findIndex((l) => l.level === p.level)
  const room = ls.slice(0, at).filter((l) => l.orbitals.some((o) => (p.fill[o]?.length ?? 0) < 2))
  return room.length ? orb(room[room.length - 1]!.level) : ''
}
export function ruleFact(a: Ask): string {
  const p = a.plant!
  return w(`w.pc.rule.fact.${p.rule}` as PracticeWordId, p.rule === 'lowest' ? { orb: orb(p.level), low: lowWithRoom(a) } : { orb: orb(p.level) })
}
/** The species' levels, bottom up. */
const ls = (a: Ask) => levelsOf(orderFor(sp(a.key!)))
/** The rule pick offers "One each before pairing" (from L8): the card may name that rule only then. */
const hasOne = (a: Ask) => a.plant?.rule === 'one'
function mistakeCard(a: Ask, value: string): Own {
  const p = a.plant!
  const answer = p.rule === 'lowest' ? w('w.pc.mistake.answer.lowest', { orb: orb(p.level), low: lowWithRoom(a) }) : w(`w.pc.mistake.answer.${p.rule}` as PracticeWordId, { orb: orb(p.level) })
  const empty = ls(a).find((l) => l.level === value)?.orbitals.every((o) => (p.fill[o]?.length ?? 0) === 0) ?? false
  const why = w(a.plant!.rule === 'one' || hasOne(a) ? 'w.pc.mistake.why' : 'w.pc.mistake.why.pre8')
  return { id: 'P-QT3', what: w(empty ? 'w.pc.mistake.what.empty' : 'w.pc.mistake.what', { picked: orb(value) }), why, ask: w('w.pc.mistake.ask'), try2: why, answer }
}
function ruleCard(a: Ask, value: string): Own {
  const p = a.plant!
  const pi = p.level.startsWith('pi')
  return {
    id: 'P-QT3b',
    what: w('w.pc.rule.what', { rule: ruleName(value), meaning: w(`w.pc.rule.mean.${value}` as PracticeWordId) }),
    why: w('w.pc.rule.why', { orb: orb(p.level) }),
    ask: w(pi ? 'w.pc.rule.ask' : 'w.pc.rule.ask.sigma', { orb: orb(p.level) }),
    try2: RULES.map((r) => `${ruleName(r)}: ${w(`w.pc.rule.mean.${r}` as PracticeWordId)}.`).join(' '),
    answer: w('w.pc.rule.answer', { orb: orb(p.level), rule: ruleName(p.rule), fact: ruleFact(a) }),
  }
}

// ---- QT6
function stackCard(a: Ask, value: string, v: Verdict): Own {
  const s = sp(a.key!)
  const order = orderFor(s)
  const X2 = `${s.atoms[0]}2`
  const right = levelsOf(order).map((l) => orb(l.level))
  const answer = w('w.pc.stack.answer', { X2, list: list(right) })
  const try2 = w('w.pc.stack.try2', { X2, mid: w(order === 'mixed' ? 'w.pc.stack.mid.mixed' : 'w.pc.stack.mid.unmixed') })
  const row = value.split(',') as LevelId[]
  const at = (l: LevelId) => row.indexOf(l)
  if (v.ideas.includes('sigma-below-pi')) return { id: 'W-MO-34', what: w('w.pc.stack.mixed.what'), why: w('w.pc.stack.mixed.why', { X2 }), ask: w('w.pc.stack.mixed.ask', { X2 }), try2, answer }
  if (v.ideas.includes('mixed-everywhere')) return { id: 'W-MO-35', what: w('w.pc.stack.unmixed.what'), why: w('w.pc.stack.unmixed.why', { X2 }), ask: w('w.pc.stack.unmixed.ask', { X2 }), try2, answer }
  if (v.ideas.includes('bonding-first')) {
    const above = (['sigma2p', 'pi2p'] as LevelId[]).filter((l) => at('sigma2s-star') > at(l)).map(orb)
    return { id: 'W-MO-21', what: w('w.pc.stack.bonding-first.what', { above: list(above) }), why: w('w.pc.stack.bonding-first.why'), ask: w('w.pc.stack.bonding-first.ask'), try2, answer }
  }
  if (v.ideas.includes('antibonding-below')) {
    const pairs: [LevelId, LevelId][] = [['sigma2s-star', 'sigma2s'], ['pi2p-star', 'pi2p'], ['sigma2p-star', 'sigma2p']]
    const bad = pairs.find(([st, b]) => at(st) < at(b))!
    return { id: 'W-MO-20', what: w('w.pc.stack.below.what', { star: orb(bad[0]), partner: orb(bad[1]) }), why: w('w.pc.stack.below.why'), ask: w('w.pc.stack.below.ask', { star: orb(bad[0]), partner: orb(bad[1]) }), try2, answer }
  }
  return { id: 'W-MO-93', what: w('w.pc.stack.other.what', { X2 }), why: w('w.pc.stack.other.why'), ask: w('w.pc.stack.other.ask'), try2, answer }
}

// ---- QT14
function chargeCard(a: Ask, q: number): Own {
  const el = a.el!
  const X2 = `${el}2`
  const picked: MoSpecies = { atoms: [el, el], charge: q }
  const right: MoSpecies = { atoms: [el, el], charge: Number(a.right) }
  const fr = fill(right)
  const fp = fill(picked)
  const up = a.bo! > fill({ atoms: [el, el], charge: 0 }).bondOrder
  return {
    id: 'W-MO-94',
    what: q === 0 ? w('w.pc.charge.what.0', { X2, boS: bo(fp.bondOrder) }) : w('w.pc.charge.what', { S: formula(picked), boS: bo(fp.bondOrder) }),
    why: w('w.pc.charge.why', { bo: bo(a.bo!) }),
    ask: w(up ? 'w.pc.charge.ask.up' : 'w.pc.charge.ask.down', { X2 }),
    try2: w('w.pc.charge.why', { bo: bo(a.bo!) }),
    answer: w('w.pc.charge.answer', { S: formula(right), bo: bo(a.bo!), b: fr.bonding, a: fr.antibonding }),
  }
}

// ---- QT15 (first pick final)
function pairedCard(a: Ask): Own {
  const s = sp(a.key!)
  const f = fill(s)
  const slots = { S: formula(s), n: f.electrons, electrons: f.electrons === 1 ? 'electron' : 'electrons' }
  const answer = w(f.unpaired === 0 ? 'w.pc.paired.answer.yes' : 'w.pc.paired.answer.no', slots)
  if (f.unpaired === 0) return { id: 'P-QT15', what: w('w.pc.paired.all.what', slots), why: w('w.pc.paired.all.why', slots), ask: '', try2: '', answer: '' }
  if (f.electrons % 2 === 1) return { id: 'W-MO-39', what: w('w.pc.paired.odd.what', slots), why: w('w.pc.paired.odd.why'), ask: '', try2: '', answer }
  return { id: 'W-MO-38', what: w('w.pc.paired.even.what', slots), why: w('w.pc.paired.even.why'), ask: '', try2: '', answer }
}

// ---- the cross-element highest bond order
function highCard(a: Ask, value: string): Own {
  const keys = a.keys!
  const all = list(keys.map((k) => `${S(k)} ${bo(fill(sp(k)).bondOrder)}`))
  return {
    id: 'W-MO-97',
    what: w('w.pc.high.what', { S: S(value), BO: bo(fill(sp(value)).bondOrder) }),
    why: w('w.pc.high.why'),
    ask: w('w.pc.high.ask'),
    try2: w('w.pc.high.why'),
    answer: w('w.pc.high.answer', { S: S(a.right), BO: bo(fill(sp(a.right)).bondOrder), list: all }),
  }
}

// ---- the fill part (§6.3): the board judged by the engine (assessFill), the catalog's G3 face
/** The fill card. While part 1 is open a wrong total says only "more" or "fewer" and how the count is built (§6.3). */
export function fillCard(key: string, board: Fill, ideas: readonly string[], n: number, part1Open: boolean): Shown {
  const s = sp(key)
  const placed = Object.values(board).reduce((x, e) => x + (e?.length ?? 0), 0)
  const want = fill(s).electrons
  if (part1Open && placed !== want) {
    const slots = { S: formula(s), X: ELEMENT[s.atoms[0]]! }
    const card: Own = {
      id: 'W-MO-26',
      what: w(placed > want ? 'w.pc.fill.more.what' : 'w.pc.fill.fewer.what', slots),
      why: w(s.charge === 0 ? 'w.pc.fill.count.why.neutral' : 'w.pc.fill.count.why', slots),
      ask: w('w.pc.fill.count.ask', slots),
      try2: w(s.charge === 0 ? 'w.pc.fill.count.why.neutral' : 'w.pc.fill.count.why', slots),
      answer: '',
    }
    // the answer try never comes while part 1 is open: the count is part 1's answer
    return shownOf(card.id, card, Math.min(n, 2), 3)
  }
  const c: CoachCase = { face: 'G3', s, ideas: ideas as CoachCase['ideas'], board }
  const shown = coachShown(c, n)
  return { id: shown.id, lines: shown.lines, gives: shown.gives }
}

export { moKey, MO_ATOMS }
