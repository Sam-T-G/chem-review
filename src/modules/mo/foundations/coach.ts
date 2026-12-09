// The foundations coach (M-FOUND, W4b): which card a wrong answer on a foundations screen shows, and which of its
// rows each try shows (wrong-ideas.md §1.3, §1.4; learning-apps "Wrong answers teach": what the answer is, why it
// does not fit, the question handed back smaller; the answer only on the answer try). The engine names the idea
// (actions.ts FOUND_JUDGES, MO2); this file maps the idea, or the pick where a card belongs to a pick, to the rows of
// foundations/cards.ts and fills their slots. Pure: imports the engine and the card table only, so tests run it in
// Node and sweep every card against every answer still open on its screen (tests/mo-words).
import { fill, levelText, MO_ATOMS, parseMoKey, type AtomFill, type MoAtom } from '../../../chem/mo'
import type { MoIdea } from '../../../chem/mo-assess'
import type { Slots, WordId } from '../words'
import { FOUND_CARDS, type Card } from './cards'

/** One wrong answer on one screen. `given` is the student's answer as the screen took it. */
export type FoundCase = {
  screen: string
  part: string
  ideas: readonly MoIdea[]
  given: number | string | readonly string[]
  /** L0: the atom asked about, and the student's boxes (F0-1). */
  atom?: MoAtom
  fill?: AtomFill
  /** The molecule on the board (F2 screens), a moKey. */
  species?: string
  /** The entry's setup (F0-3i's kind, the p-pair picture). */
  setup?: string
  /** A label drop: the label and where it went. */
  label?: string
}
/** `lead`: of a combined row, only its first part shows (try 2 and the answer try ask nothing more, review M2); `two`:
 *  its first two parts (a final card's lead and why). */
export type CardLine = { id: WordId; slots: Slots; part: 'what' | 'why' | 'ask' | 'try2' | 'answer'; combined: boolean; lead?: boolean; two?: boolean }
/** The rows a try shows; `gives` when the try hands the answer over (the answer try, or a first-pick-final card). */
export type CardShown = { key: string; lines: CardLine[]; gives: boolean; final: boolean }

/** Rows written as "lead / why / ask" in one cell (the words-draft cards): split when shown. */
export const isCombined = (id: string): boolean => /\.card\./.test(id) && !id.startsWith('w.fc.') && !id.startsWith('w.fo.')
/** A combined row's parts: " / " splits them; "(final)" and a "(try 2 ask: ...)" note are not student text. */
export function splitCombined(text: string): string[] {
  return text
    .replace(/\s*\(final\)\s*$/, '')
    .replace(/\s*\(try 2 ask: [^)]*\)\s*$/, '')
    .split(' / ')
    .map((x) => x.trim())
    .filter(Boolean)
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
const ORDERED: readonly MoIdea[] = ['skipped-1s', 'p-before-s', 'paired-early']

/** The card key for a wrong answer, or null when the answer has none. */
export function cardKey(c: FoundCase): string | null {
  const g = c.given
  const has = (i: MoIdea) => c.ideas.includes(i)
  switch (c.screen) {
    case 'F0-0':
      return 'f0-0:paired-early'
    case 'F0-1':
    case 'F0-1i': {
      const i = ORDERED.find(has)
      return i ? `f0-1:${i}` : null
    }
    case 'F0-2': {
      const i = (['atomic-number', 'p-only', 'short-of-8', 'unpaired-atom'] as const).find(has)
      return `f0-2:${i ?? 'other'}`
    }
    case 'F0-4': {
      if (has('helium-as-8')) return 'f0-4:helium-as-8'
      if (has('atomic-number') && has('full-shells')) return 'f0-4:collision'
      const i = (['atomic-number', 'p-only', 'full-shells', 'full-shell-zero', 'short-of-8', 'unpaired-atom'] as const).find(has)
      return i ? `f0-4:${i}` : 'f0-4:other'
    }
    case 'F0-3':
      if (c.part === 'q2') return 'f0-3:p-orbitals-miscounted'
      return g === 's' ? 'f0-3:q1-sphere' : 'f0-3:q1-two-s'
    case 'F0-3i': {
      const kind = (c.setup ?? '').split(':')[0]
      if (kind === 'picture') return g === 's' ? 'f0-3:q1-sphere' : 'f0-3:q1-two-s'
      return kind === 'along' ? 'f0-3i:across-picked' : 'f0-3i:along-picked'
    }
    case 'F1-1':
      return g === 'flat' ? 'f1-1:flat' : 'f1-1:same'
    case 'F1-2':
      return g === 'taller' ? 'f1-2:taller' : 'f1-2:same'
    case 'F1-4':
      return g === 'zero' ? 'f1-4:drops-to-zero' : 'f1-4:stays'
    case 'F1-5':
      return (Array.isArray(g) ? g[0] : g) === 'past-right' ? 'f1-5:past-right' : 'f1-5:at-nucleus'
    case 'F1-6':
      if (c.part === 'count') return 'f1-6:fewer-mos'
      return { bonding: 'f1-6:bonding-on-flipped', node: 'f1-6:node-on-added', density: 'f1-6:density-on-flipped', anti: 'f1-6:anti-on-added' }[c.label ?? ''] ?? null
    case 'F1-I':
      if (c.part === 'q2') return (Array.isArray(g) ? g[0] : g) === 'past-right' ? 'f1-i:past-right' : 'f1-i:at-nucleus'
      return g === 'antibonding' ? 'fo:f1-i:same-as-a' : 'fo:f1-i:anti-as-b'
    case 'F2-1':
      return c.part === 's' ? (g === 'above' ? 'f2-1:sigma-above-atoms' : 'f2-1:sigma-level-with-atoms') : 'f2-1:antibonding-below'
    case 'F2-2':
      if (c.part === 'q1') return g === 'sigma1s' ? 'f2-2:q1-sigma' : 'f2-2:q1-1s'
      return g === 'sigma1s' ? 'f2-2:q2-sigma' : 'f2-2:q2-sigmastar'
    case 'F2-3':
      return g === 1 ? 'f2-3:one' : g === 4 ? 'f2-3:full-shells' : 'f2-3:other'
    case 'F2-L':
    case 'F2-I':
      if (c.part === 'count' && c.screen === 'F2-L') return g === 2 ? 'f2-l:2' : 'f2-l:other'
      if (c.part === 'labels' || c.part === 'label') return c.label === 'ss' ? 'f2-l:ss-low' : 'f2-l:s-high'
      // σ*1s tapped: coach-draft W-MO-13's F2-I face (first pick final)
      if (c.part === 'tap-bonding') return g === 'sigma1s-star' ? 'fo:f2-i:w13' : 'fo:f2-i:tap-1s'
      // the count is F1-6's two-way pick (first pick final): "1" is W-MO-12
      return 'f1-6:fewer-mos'
    case 'F2-5':
      return g === 'yes' ? 'f2-5:yes' : null
    case 'F2-6':
      if (c.part === 'rule') return g === 'any' ? 'f2-6:bonding-is-enough' : 'f2-6:any-antibonding-breaks'
      if (has('antibonding-ignored')) return 'f2-6:antibonding-ignored'
      if (c.part === 'he2-b' && g === 4) return 'fo:f2-6:he2-b'
      return c.part.endsWith('-b') ? 'fo:f2-6:other-b' : 'fo:f2-6:other-a'
    case 'F1-P1':
    case 'F1-P2':
    case 'F1-P3': {
      const flip = c.part === 'p2' || c.part === 'c'
      const face = c.screen === 'F1-P3' ? (c.part === 'a' ? 'f1-p1' : c.part === 'c' ? 'f1-p2' : 'f1-p3') : c.screen.toLowerCase()
      if (c.screen === 'F1-P3' && c.part === 'b') return 'f1-p3:b'
      return flip ? `${face}:flip-${g === 'none' ? 'none' : 'b'}` : `${face}:same-${g === 'none' ? 'none' : 'anti'}`
    }
    case 'L6-pair': {
      // a five-way pick with three tries: never a first-pick-final card (review B2); the What follows the pick and the
      // answer the setup on screen (review B1)
      if (g === 'none') return 'fo:l6-pair:none'
      const i = (['phase-as-charge', 'any-two-combine', 'sigma-pi-swapped'] as const).find(has)
      return `l6-pair:${i ?? 'phase-as-charge'}`
    }
    case 'L6-count-atom':
      return g === 6 ? 'l6-count:atom-6' : g === 1 ? 'l6-count:atom-1' : g === 0 ? 'fo:l6:atom0' : 'fo:l6:atom'
    case 'L6-count-six':
      // "3 is one orbital for each pair" fits 3 only (review B3)
      return has('pi-one-orbital') ? 'l6-count:pi-one-orbital' : g === 3 ? 'l6-count:fewer-mos' : typeof g === 'number' && g < 6 ? 'fo:l6:fewer' : 'fo:l6:six'
    // DEMO-ITEMS: the hold item's card follows the part and the engine's idea; a compare item's card its molecule
    case 'L7-hold':
      return c.ideas[0] ? `l7-hold:${c.part}:${c.ideas[0]}` : null
    case 'L10-agree':
      return `l10:${c.part.replace(/^agree-/, '')}`
    default:
      return null
  }
}

/** The cards written in words-found.ts FOUNDATION_OWN for the answers no draft has a card for. */
const OWN: Readonly<Record<string, Card>> = {
  'fo:f1-i:anti-as-b': { what: 'w.fo.f1-i.anti-as-b.what', why: 'w.fo.f1-i.anti-as-b.why', final: true },
  'fo:f1-i:same-as-a': { what: 'w.fo.f1-i.same-as-a.what', why: 'w.fo.f1-i.same-as-a.why', final: true },
  'fo:f2-i:w13': { what: 'w.fo.f2-i.w13.what', why: 'w.fo.f2-i.w13.why', final: true },
  'fo:f2-i:tap-1s': { what: 'w.fo.f2-i.tap.1s.what', why: 'w.fo.f2-i.tap.1s.why', final: true },
  'fo:f2-6:he2-b': { what: 'w.fo.f2-6.he2-b.what', why: 'w.fo.f2-6.he2-b.why', ask: 'w.fo.f2-6.he2-b.ask', try2: 'w.fo.f2-6.try2' },
  'fo:f2-6:other-b': { what: 'w.fo.f2-6.other.what.b', why: 'w.fo.f2-6.other.why', ask: 'w.fo.f2-6.other.ask', try2: 'w.fo.f2-6.try2' },
  'fo:f2-6:other-a': { what: 'w.fo.f2-6.other.what.a', why: 'w.fo.f2-6.other.why', ask: 'w.fo.f2-6.other.ask', try2: 'w.fo.f2-6.try2' },
  'fo:l6:atom': { what: 'w.fo.l6.atom.other.what', why: 'w.fo.l6.atom.other.why', ask: 'w.fo.l6.atom.other.ask', try2: 'w.fc.l6-count.p-orbitals-miscounted.try2', answer: 'w.fc.l6-count.p-orbitals-miscounted.answer' },
  'fo:l6:atom0': { what: 'w.fo.l6.atom.zero.what', why: 'w.fo.l6.atom.other.why', ask: 'w.fo.l6.atom.other.ask', try2: 'w.fc.l6-count.p-orbitals-miscounted.try2', answer: 'w.fc.l6-count.p-orbitals-miscounted.answer' },
  'fo:l6:six': { what: 'w.fo.l6.six.other.what', why: 'w.fo.l6.six.other.why', ask: 'w.fo.l6.six.other.ask', try2: 'w.fc.l6-count.fewer-mos.try2', answer: 'w.fc.l6-count.fewer-mos.answer' },
  'fo:l6:fewer': { what: 'w.fo.l6.fewer.what', why: 'w.fo.l6.fewer.why', ask: 'w.fo.l6.fewer.ask', try2: 'w.fc.l6-count.fewer-mos.try2', answer: 'w.fc.l6-count.fewer-mos.answer' },
  'fo:l6-pair:none': { what: 'w.fo.l6-pair.none.what', why: 'w.fo.l6-pair.none.why', ask: 'w.fo.l6-pair.none.ask', try2: 'w.fc.l6-pair.sigma-pi-swapped.try2' },
}
/** Try 2 lines where the draft's try 2 is a picture only (review M4); the picture draws beside them (foundations/picture.ts). */
const TRY2: Readonly<Record<string, WordId>> = { 'f0-1': 'w.fo.f0-1.try2', 'f2-3': 'w.fo.f2-3.try2', 'f2-l': 'w.fo.f2-l.try2' }
/** The answer row naming what each p pair makes (review B1): it follows the setup on screen. */
const PAIR_ANSWER: Readonly<Record<string, WordId>> = {
  'end-same': 'w.fc.l6-pair.sigma-pi-swapped.answer.end-on',
  'end-flip': 'w.fc.l6-pair.sigma-pi-swapped.answer.end-flip',
  'side-same': 'w.fc.l6-pair.sigma-pi-swapped.answer.side-on',
  'side-flip': 'w.fc.l6-pair.phase-as-charge.answer',
  none: 'w.fc.l6-pair.any-two-combine.answer',
}
/** Cards that are final wherever they show: a label has two places, so its first wrong drop is final (review M3). */
const FINAL_LABELS = ['f1-6:bonding-on-flipped', 'f1-6:node-on-added', 'f1-6:density-on-flipped', 'f1-6:anti-on-added', 'f2-l:ss-low', 'f2-l:s-high']

/** A card with any per-atom override laid over it; F0-0's card is F0-1's rule alone (the tapped box holds no pair). */
export function cardOf(key: string, atom?: MoAtom): Card | null {
  if (key === 'f0-0:paired-early') return { what: 'w.fo.f0-0.what', why: 'w.fc.f0-1.paired-early.why', final: true }
  const base0 = OWN[key] ?? FOUND_CARDS[key]
  if (!base0) return null
  let base: Card = base0
  const face = key.split(':')[0]!
  if (!base.try2 && TRY2[face]) base = { ...base, try2: TRY2[face] }
  if (FINAL_LABELS.includes(key)) base = { ...base, final: true, ...(key === 'f1-6:density-on-flipped' ? { why: 'w.fo.f1-6.density-on-flipped.why' as WordId } : {}) }
  // F0-4 answers with no named idea take W-MO-91's per-atom try 2 and answer (review M5)
  const own = atom ? FOUND_CARDS[`${key}:${atom}`] : undefined
  const fallback = !own && atom && key === 'f0-4:other' ? FOUND_CARDS[`f0-4:collision:${atom}`] : undefined
  const over = own ?? fallback
  return over ? { ...base, ...Object.fromEntries(Object.entries(over).filter(([k, v]) => v !== undefined && !(fallback && k === 'what'))) } : base
}

/** W-MO-63's lead picked from the board (wrong-ideas.md W-MO-63: two pairs and one empty, a pair and one empty, a pair
 *  and two empty). */
function pairedLead(f: AtomFill | undefined): WordId {
  const p = (['2p-x', '2p-y', '2p-z'] as const).map((b) => f?.[b]?.length ?? 0)
  const pairs = p.filter((n) => n === 2).length
  const empty = p.filter((n) => n === 0).length
  return pairs >= 2 ? 'w.fc.f0-1.paired-early.what.lead-two-pairs' : empty >= 2 ? 'w.fc.f0-1.paired-early.what.lead-one-pair-two-empty' : 'w.fc.f0-1.paired-early.what.lead-one-pair-one-empty'
}

/** Every slot a foundations card can ask for, from the case. */
export function slotsFor(c: FoundCase): Slots {
  const out: Record<string, string | number> = {}
  if (c.atom) {
    const a = MO_ATOMS[c.atom]
    out.x = a.name
    out.X = cap(a.name)
    out.Z = a.z
    out.v = a.valence
    out.shell = a.period === 1 ? '1s' : a.valence <= 2 ? '2s' : '2s and 2p'
  }
  if (typeof c.given === 'number') {
    out.a = c.given
    out.n = c.given
    // one slot for the number and its noun, so 1 reads "1 electron" (review round 2, m1; words.ts plural's rule)
    const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`
    out.nVal = plural(c.given, 'valence electron')
    out.nE = plural(c.given, 'electron')
    out.nB = plural(c.given, 'bonding electron')
    out.nA = plural(c.given, 'antibonding electron')
  }
  if (typeof c.given === 'string') out.pick = c.given in PICK_NAMES ? PICK_NAMES[c.given]! : c.given
  if (c.species) {
    const p = parseMoKey(c.species)
    if (p.ok) {
      const f = fill(p.s)
      out.S = c.species === 'h2' ? 'H2' : c.species === 'he2' ? 'He2' : c.species
      out.B = f.bonding
      out.A = f.antibonding
      const lv = f.tally.filter((t) => t.n > 0)
      out.bondList = lv.filter((t) => t.bonding).map((t) => levelText(t.level)).join(' and ') || 'none'
      out.antiList = lv.filter((t) => !t.bonding).map((t) => levelText(t.level)).join(' and ') || 'none'
      out.orb = c.part.endsWith('-a') ? 'σ*1s' : 'σ1s'
    }
  }
  return out
}
/** The five-way p-pair picks as the board names them. */
const PICK_NAMES: Readonly<Record<string, string>> = { sigma: 'σ2p', 'sigma-star': 'σ*2p', pi: 'π2p', 'pi-star': 'π*2p', none: "They don't combine" }

/** The card a try shows: try 1 the what, why and ask; try 2 the what and the try 2 line (or the try 1 rows again);
 *  the answer try the what and the answer. A final card (first pick final) shows its what and why once. */
export function foundCoach(c: FoundCase, tryN: number, answerTry: number): CardShown | null {
  const key = cardKey(c)
  if (!key) return null
  const card = cardOf(key, c.atom)
  if (!card) return null
  const slots = slotsFor(c)
  let what: WordId = key.startsWith('f0-1:paired-early') ? pairedLead(c.fill) : card.what
  let answer = card.answer
  if (c.screen === 'L6-pair' && key !== 'fo:l6-pair:none') {
    // the What names the student's pick, the answer the pair on screen (review B1)
    const sigma = typeof c.given === 'string' && c.given.startsWith('sigma')
    if (key === 'l6-pair:sigma-pi-swapped') what = sigma ? 'w.fc.l6-pair.sigma-pi-swapped.what.side-on-called-sigma' : 'w.fc.l6-pair.sigma-pi-swapped.what.end-on-called-pi'
    if (key === 'l6-pair:any-two-combine') what = sigma ? 'w.fc.l6-pair.any-two-combine.what.end-to-end' : 'w.fc.l6-pair.any-two-combine.what.side-by-side'
  }
  if (c.screen === 'L6-pair') answer = PAIR_ANSWER[c.setup ?? ''] ?? answer
  if (c.screen === 'F2-6' && c.part !== 'rule' && c.species) {
    // one answer per part: the bonding count, or the antibonding count, never the other part's (review B8)
    const sp = parseMoKey(c.species)
    const anti = sp.ok ? fill(sp.s).antibonding : 0
    answer = c.part.endsWith('-b') ? 'w.fo.f2-6.answer.b' : anti > 0 ? 'w.fo.f2-6.answer.a' : 'w.fo.f2-6.answer.a0'
  }
  const line = (id: WordId | undefined, part: CardLine['part'], o: { lead?: boolean; two?: boolean } = {}): CardLine[] => (id ? [{ id, slots, part, combined: isCombined(id), ...o }] : [])
  const final = !!card.final
  const gives = final || tryN >= answerTry
  // lithium and beryllium: their try 2 lines end with no question; the question other atoms get follows (review m9)
  const liBe = c.screen === 'F0-4' && (c.atom === 'Li' || c.atom === 'Be')
  let lines: CardLine[]
  if (final) lines = card.why ? [...line(what, 'what', { lead: true }), ...line(card.why, 'why'), ...(card.finalAnswer ? line(answer, 'answer') : [])] : line(what, 'what', { two: true })
  else if (tryN >= answerTry) lines = [...line(what, 'what', { lead: true }), ...line(answer, 'answer')]
  else if (tryN >= 2 && card.try2 && !(c.atom && MO_ATOMS[c.atom].z === MO_ATOMS[c.atom].valence)) lines = [...line(what, 'what', { lead: true }), ...line(card.try2, 'try2'), ...(liBe ? line('w.fo.f0-4.outer-ask', 'ask') : [])]
  else lines = [...line(what, 'what'), ...line(card.why, 'why'), ...line(card.ask, 'ask')]
  return { key, lines, gives, final }
}

/** A card's lines as plain text in the draft's notation, as the panel shows them: a combined row splits on " / ", and
 *  only its lead shows on try 2 and the answer try (review M2), its lead and why on a final card. `skipAnswer` leaves
 *  the answer row out where the screen's own reveal line says it (review M1). */
export function cardText(shown: CardShown, text: (id: WordId, slots: Slots) => string, skipAnswer = false): string[] {
  return shown.lines
    .filter((l) => !(skipAnswer && l.part === 'answer'))
    .flatMap((l) => {
      const s = text(l.id, l.slots)
      if (!l.combined) return [s]
      const parts = splitCombined(s)
      return l.lead ? parts.slice(0, 1) : l.two || shown.final ? parts.slice(0, 2) : parts
    })
}
