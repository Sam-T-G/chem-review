// The foundations panel (M-FOUND, W4b): for the screen on display, the prompt, the how-to lines, the control (choices,
// a counter and Check, or "Check my boxes"), the pick pill of a committed first-pick-final choice, the reveal lines
// once their shot reaches C + 120 ms, the coach card once it arrives, and Next when the screen leads on
// (foundations.md §4; D-0019 one text transition, through the painter's `.mo-piece`). Every word comes from words.ts
// (MO1) through ctx.words. While a prediction is open no reveal text is in the DOM (MO7).
import { MO_ATOMS, type MoAtom } from '../../../chem/mo'
import type { Answer, Ask, FoundPart, State, StepRecord } from '../actions'
import type { Slots, WordId } from '../words'
import { cardText, foundCoach, splitCombined, type FoundCase } from './coach'
import { pictureHtml } from './picture'
// M-EXTRAS: the extra lessons' screens have their own panel
import { isExtrasScreen } from './extras'
import { extrasPanelHtml, revealOf as extrasRevealOf } from './extras-panel'
import { whyHtml } from './right'
import type { Env } from './env'

type A = Env['ctx']['actions']

/** The choices of a pick, by value and word id (foundations.md §4). */
export function choicesOf(s: State, p: FoundPart, a: A): { value: string; label: WordId | string }[] {
  const sc = s.screen
  if (sc === 'F1-1' || sc === 'F1-2') return [['taller', 'w.f1.choice.taller'], ['flat', 'w.f1.choice.flat'], ['same', 'w.f1.choice.same']].map(([value, label]) => ({ value: value!, label: label! }))
  if (sc === 'F1-4') return [['bigger', 'w.f1-4.choice.bigger'], ['zero', 'w.f1-4.choice.zero'], ['same', 'w.f1-4.choice.same']].map(([value, label]) => ({ value: value!, label: label! }))
  if ((sc === 'F1-6' && p.id === 'count') || (sc === 'F2-I' && s.entry === 'item:mo-count')) return [{ value: '1', label: 'w.f1-6.choice.1' }, { value: '2', label: 'w.f1-6.choice.2' }]
  if (sc === 'F0-3' && p.id === 'q2') return [{ value: '1', label: 'w.f0-3.q2.choice.1' }, { value: '2', label: 'w.f0-3.q2.choice.2' }]
  if (sc === 'F1-I' && p.id === 'q1') return [{ value: 'bonding', label: 'w.f1-i.choice.b' }, { value: 'antibonding', label: 'w.f1-i.choice.a' }]
  if (sc === 'F2-5') return [{ value: 'yes', label: 'w.f2-5.choice.yes' }, { value: 'no', label: 'w.f2-5.choice.no' }]
  if (sc === 'F2-6' && p.id === 'rule') return [{ value: 'more', label: 'w.f2-6.choice.more' }, { value: 'any', label: 'w.f2-6.choice.any' }, { value: 'none', label: 'w.f2-6.choice.none' }]
  if (sc?.startsWith('F1-P') && !p.id.includes('next')) return [{ value: 'bonding', label: 'w.f1-p.choice.b' }, { value: 'antibonding', label: 'w.f1-p.choice.a' }, { value: 'none', label: 'w.f1-p.choice.none' }]
  if (sc === 'L6-pair') return ['sigma', 'sigma-star', 'pi', 'pi-star', 'none'].map((value, i) => ({ value, label: `#${i}` }))
  // DEMO-ITEMS: a compare item's two choices (the hold item's sit under its diagrams, foundations/items.ts)
  if (sc === 'L10-agree') return [{ value: 'agree', label: 'w.l10.compare.yes' }, { value: 'disagree', label: 'w.l10.compare.no' }]
  void a
  return []
}

/** Asks answered with the counter and Check. */
export const isCount = (s: State, p: FoundPart): boolean =>
  ['F0-2', 'F0-4', 'F2-3', 'L6-count-atom', 'L6-count-six'].includes(s.screen ?? '') || (s.screen === 'F2-L' && p.id === 'count') || (s.screen === 'F2-6' && p.id !== 'rule')
/** First-pick-final picks: committed as the pick pill (foundations.md §4 conventions). */
export const isPill = (s: State, p: FoundPart): boolean => ['F0-3:q2', 'F1-1:pick', 'F1-2:pick', 'F1-4:pick', 'F1-6:count', 'F1-I:q1', 'F2-5:1', 'F2-I:mo-count'].includes(`${s.screen}:${p.id}`) || !!s.screen?.startsWith('F1-P') || s.screen === 'L10-agree'

const itemOf = (s: State) => (s.entry?.startsWith('item:') ? s.entry.slice(5) : '')
const atomOf = (s: State): MoAtom | null => (/^(?:valence|boxes)-(\w+)$/.exec(itemOf(s))?.[1] as MoAtom | undefined) ?? s.atom?.el ?? null

/** The prompt of a part. */
function promptOf(s: State, p: FoundPart | null, a: A): { id: WordId; slots?: Slots } | null {
  const sc = s.screen
  const el = atomOf(s)
  const name = el ? MO_ATOMS[el].name : ''
  switch (sc) {
    case 'F0-0':
      return p?.kind === 'move' ? null : { id: 'w.f0-0.prompt' }
    case 'F0-1':
      return { id: 'w.f0-1.prompt.faded' }
    case 'F0-1i':
      return { id: 'w.f0-1i.prompt', slots: { x: name, N: el ? MO_ATOMS[el].z : 0 } }
    case 'F0-2':
      return { id: 'w.f0-2.prompt' }
    case 'F0-4':
      return { id: 'w.f0-4.prompt', slots: { x: name } }
    case 'F0-3':
      return { id: p?.id === 'q2' ? 'w.f0-3.q2.prompt' : 'w.f0-3.q1.prompt' }
    case 'F0-3i': {
      const k = a.setupOf(s).split(':')[0]
      return { id: k === 'along' ? 'w.f0-3i.prompt.along' : k === 'across' ? 'w.f0-3i.prompt.across' : 'w.f0-3.q1.prompt' }
    }
    case 'F1-1':
      return { id: 'w.f1-1.prompt' }
    case 'F1-2':
      return { id: p?.id === 'drag' ? 'w.f1-2.prompt1' : 'w.f1-2.prompt2' }
    case 'F1-3':
      return { id: 'w.f1-3.prompt' }
    case 'F1-4':
      return { id: 'w.f1-4.prompt' }
    case 'F1-5':
      return { id: p?.id === 'flip' ? 'w.f1-5.prompt1' : 'w.f1-5.prompt2' }
    case 'F1-6':
      return p?.id === 'sort' ? { id: 'w.f1-6.prompt3' } : p?.id === 'count' ? { id: 'w.f1-6.prompt1' } : null
    case 'F1-I':
      return { id: p?.id === 'q2' ? 'w.f1-i.q2' : 'w.f1-i.q1' }
    case 'F2-1':
      return { id: p?.id === 'ss' ? 'w.f2-1.prompt2' : 'w.f2-1.prompt1' }
    case 'F2-2':
      return { id: p?.id === 'q2' ? 'w.f2-2.q2' : 'w.f2-2.q1' }
    case 'F2-3':
      return { id: 'w.f2-3.prompt' }
    case 'F2-L':
      return { id: p?.id === 'labels' ? 'w.f2-l.prompt' : 'w.f2-l.count.prompt' }
    case 'F2-I': {
      const it = itemOf(s)
      if (it === 'label') return { id: 'w.f2-i.label.prompt', slots: { S: a.setupOf(s) === 'he2' ? 'He2' : 'H2' } }
      return { id: it === 'tap-bonding' ? 'w.f2-i.tap.prompt' : 'w.f2-i.count.prompt' }
    }
    case 'F2-5':
      return { id: 'w.f2-5.prompt1' }
    case 'F2-6':
      return p?.id === 'rule' ? { id: 'w.f2-6.prompt2' } : { id: p?.id.startsWith('he2') ? 'w.f2-6.prompt1.he2' : 'w.f2-6.prompt1.h2' }
    case 'F1-P1':
      return p?.id === 'flip' ? { id: 'w.f1-p.flip.prompt' } : p?.id === 'p2' ? { id: 'w.f1-p1.prompt2' } : p?.id === 'p1' ? { id: 'w.f1-p1.prompt' } : null
    case 'F1-P2':
      return p?.id === 'flip' ? { id: 'w.f1-p.flip.prompt' } : p?.id === 'p2' ? { id: 'w.f1-p2.prompt2' } : p?.id === 'p1' ? { id: 'w.f1-p2.prompt' } : null
    case 'F1-P3':
      return p && !p.id.includes('next') ? { id: 'w.f1-p3.prompt' } : null
    case 'L6-pair':
      return { id: 'w.l6.pic.prompt' }
    case 'L6-count-atom':
      return { id: 'w.l6.count.atom' }
    case 'L6-count-six':
      return { id: 'w.l6.count.six' }
    // DEMO-ITEMS
    case 'L7-hold':
      return { id: 'w.l7.hold.prompt' }
    case 'L10-agree':
      return { id: 'w.l10.compare.prompt' }
    default:
      return null
  }
}

/** The how-to lines of a part (one per gesture, learning-apps). */
/** The how-to lines: on a phone under 600 px tall only the first, with "More" for the rest until it is pressed (DS §6.1
 *  rule 5; W6 FD13). */
function howtoHtml(env: Env, ids: readonly WordId[]): string[] {
  const w = env.ctx.words
  const row = (h: WordId) => `<p class="mo-piece mb-how mo-fhow"><span class="mb-how-mark" aria-hidden="true"></span>${w.html(h)}</p>`
  const short = env.phone() && typeof window !== 'undefined' && window.innerHeight < 600 && ids.length > 1 && !env.ui.howMore
  if (!short) return ids.map(row)
  return [row(ids[0]!), `<button type="button" class="mo-piece mb-btn mb-btn-quiet mo-fhowmore" data-fact="howmore" aria-expanded="false">${w.html('w.g4-1.btn.more')}</button>`]
}
function howtoOf(s: State, p: FoundPart | null): WordId[] {
  const sc = s.screen
  if (!p || p.kind === 'next' || p.kind === 'move') return []
  if (sc === 'F0-0') return ['w.f0-0.howto']
  if (sc === 'F0-1' || sc === 'F0-1i') return ['w.f0-1.howto.drag', 'w.f0-1.howto.tap', 'w.f0-1.howto.keys']
  if (sc === 'F0-3' && p.id === 'q1') return ['w.f0-3.q1.howto']
  // H1 is the module's first full shot: one how-to says a tap skips it (DS §5.1 Skip; design r2)
  if (sc === 'F1-1') return ['w.l1.howto.skip']
  if (sc === 'F1-2' && p.id === 'drag') return ['w.f1-2.howto.drag', 'w.f1-2.howto.keys']
  if (sc === 'F1-3') return ['w.f1-3.howto.drag', 'w.f1-3.howto.keys']
  if ((sc === 'F1-5' || sc?.startsWith('F1-P')) && p.id === 'flip') return ['w.f1-5.howto']
  if ((sc === 'F1-6' && p.id === 'sort') || (sc === 'F2-L' && p.id === 'labels') || (sc === 'F2-I' && s.entry === 'item:label')) return ['w.f1-6.howto.drag', 'w.f1-6.howto.tap']
  if (sc === 'F2-1') return ['w.f2-1.howto.drag', 'w.f2-1.howto.keys']
  // DEMO-ITEMS: a two-way pick, by tap or by the keys 1 and 2 (the reviewed G4.4 line)
  if (sc === 'L7-hold' || sc === 'L10-agree') return ['w.g4-4.howto']
  return []
}

/** The reveal line(s) of a settled part, shown from its C + 120 ms. */
function revealOf(s: State, p: FoundPart, rec: StepRecord, a: A): { id: WordId; slots?: Slots }[] {
  const sc = s.screen
  const el = atomOf(s)
  switch (sc) {
    case 'F0-0':
      return [{ id: 'w.f0-0.right' }]
    case 'F0-1':
    case 'F0-1i':
      return rec.given && el ? [{ id: `w.f0-1.answer.${el}` as WordId }] : []
    case 'F0-2':
      return [{ id: 'w.f0-2.right' }]
    case 'F0-4':
      return el ? [{ id: `w.f0-4.right.${el}` as WordId }] : []
    case 'F0-3':
      return p.id === 'q2' ? [{ id: 'w.f0-3.q2.reveal' }, { id: 'w.f0-3.q2.phase' }] : rec.given ? [{ id: 'w.f0-3.q1.answer' }] : []
    case 'F0-3i': {
      const k = a.setupOf(s).split(':')[0]
      return rec.given ? [{ id: k === 'along' ? 'w.fo.f0-3i.answer.along' : k === 'across' ? 'w.fo.f0-3i.answer.across' : 'w.f0-3.q1.answer' }] : []
    }
    case 'F1-1':
      return [{ id: 'w.f1-1.reveal' }]
    case 'F1-2':
      return p.id === 'pick' ? [{ id: 'w.f1-2.reveal' }, { id: 'w.f1-2.free' }] : []
    case 'F1-4':
      return [{ id: 'w.f1-4.reveal' }]
    case 'F1-5':
      return p.id === 'tap' ? [{ id: 'w.f1-5.reveal' }, { id: 'w.f1-5.reveal2' }] : []
    case 'F1-6':
      return p.id === 'count' ? [{ id: 'w.f1-6.reveal1' }] : p.id === 'names' ? [{ id: 'w.f1-6.reveal2' }] : []
    case 'F1-I':
      if (p.id === 'q2') return [{ id: 'w.f1-i.right.a' }]
      return a.setupOf(s).startsWith('anti') ? [] : [{ id: 'w.f1-i.right.b' }]
    case 'F2-1':
      return [{ id: p.id === 's' ? 'w.f2-1.right1' : 'w.f2-1.right2' }]
    case 'F2-2':
      return rec.given ? [{ id: p.id === 'q1' ? 'w.f2-2.q1.answer' : 'w.f2-2.q2.answer' }] : []
    case 'F2-3':
      return rec.given ? [{ id: 'w.f2-3.answer' }] : []
    case 'F2-L':
      return rec.given ? [{ id: p.id === 'count' ? 'w.f2-l.answer' : 'w.f2-l.answer.labels' }] : []
    case 'F2-I':
      return rec.given ? [{ id: itemOf(s) === 'tap-bonding' ? 'w.fo.f2-i.tap.answer' : itemOf(s) === 'label' ? 'w.f2-l.answer.labels' : 'w.fo.f2-i.count.answer' }] : []
    case 'F2-5':
      return [{ id: 'w.f2-5.reveal' }]
    case 'F2-6':
      return p.id === 'rule' ? [{ id: rec.right ? 'w.f2-6.right' : 'w.f2-6.answer' }] : []
    case 'F1-P1':
      return p.id === 'p1' ? [{ id: 'w.f1-p1.reveal1' }] : p.id === 'p2' ? [{ id: 'w.f1-p1.reveal2' }] : []
    case 'F1-P2':
      return p.id === 'p1' ? [{ id: 'w.f1-p2.reveal1' }] : p.id === 'p2' ? [{ id: 'w.f1-p2.reveal2' }] : p.id === 'z' ? [{ id: 'w.f1-p2.z' }] : p.id === 'h4' ? [{ id: 'w.h4.line' }] : []
    case 'F1-P3':
      return p.id.includes('next') ? [] : [{ id: `w.f1-p3.reveal.${p.id}` as WordId }]
    // DEMO-ITEMS: a right pick's line; a wrong pick's card carries the answer (first pick final)
    case 'L7-hold':
      return rec.right ? [{ id: p.id === 'be2p' ? 'w.l7.hold.right.be2p' : 'w.l7.hold.right.be2' }] : []
    case 'L10-agree':
      return rec.right ? [{ id: `w.l10.compare.right.${p.id.replace(/^agree-/, '')}` as WordId }] : []
    default:
      return []
  }
}

// ---- M-RIGHT (Sam 2026-11-30): every right answer gets a line saying why it is right. `whyOf` is the line a right
// answer shows: for an ask whose reveal already says how the answer is built (F0-2, F1-1, the F1-P picks...), that
// reveal; for one that had no line, its reviewed "answer" row when that row says how the answer is built, else an
// M-RIGHT row of words.ts. `label` names one label of a label sort (each drop is judged on its own); with none, the last
// label placed. tests/mo-words.test.ts runs it over every screen, part and setup.
const P_WHY: Record<string, WordId> = { 'end-same': 'w.f1-p1.reveal1', 'end-flip': 'w.f1-p1.reveal2', 'side-same': 'w.f1-p2.reveal1', 'side-flip': 'w.f1-p2.reveal2', none: 'w.f1-p3.reveal.b' }
export function whyOf(s: State, p: FoundPart, rec: StepRecord, a: A, label?: string): { id: WordId; slots?: Slots }[] {
  const sc = s.screen
  const el = atomOf(s)
  const placed = rec.answer?.kind === 'labels' ? Object.keys(rec.answer.map) : []
  const lb = label ?? placed[placed.length - 1]
  const one = (id: string): { id: WordId }[] => [{ id: id as WordId }]
  switch (sc) {
    case 'F0-1':
    case 'F0-1i':
      return el ? one(`w.f0-1.answer.${el}`) : []
    case 'F0-3':
      if (p.id === 'q1') return one('w.f0-3.q1.answer')
      break
    case 'F0-3i': {
      const k = a.setupOf(s).split(':')[0]
      return one(k === 'along' ? 'w.right.f0-3i.along' : k === 'across' ? 'w.right.f0-3i.across' : 'w.f0-3.q1.answer')
    }
    case 'F1-6':
      if (p.id === 'sort' && lb) return one(`w.right.f1-6.${lb}`)
      break
    case 'F1-I':
      if (p.id === 'q1' && a.setupOf(s).startsWith('anti')) return one('w.right.f1-i.anti-q1')
      break
    case 'F2-2':
      return one(p.id === 'q1' ? 'w.right.f2-2.q1' : 'w.f2-2.q2.answer')
    case 'F2-3':
      return one('w.f2-3.answer')
    case 'F2-L':
      return p.id === 'count' ? one('w.f2-l.answer') : lb ? one(`w.right.f2-l.${lb}`) : []
    case 'F2-I': {
      const it = itemOf(s)
      if (it === 'label') return lb ? one(`w.right.f2-l.${lb}`) : []
      return one(it === 'tap-bonding' ? 'w.fo.f2-i.tap.answer' : 'w.fo.f2-i.count.answer')
    }
    case 'F2-6':
      if (p.id !== 'rule') return one(`w.right.f2-6.${p.id}`)
      break
    case 'L6-pair': {
      // a pair with no line throws, so the table test fails on a new pair (review M-RIGHT r1 minor 10)
      const id = P_WHY[a.pairOf('p-pair', '', a.setupOf(s))]
      if (!id) throw new Error(`whyOf: no line for the p pair ${a.setupOf(s)}`)
      return one(id)
    }
    case 'L6-count-atom':
      return one('w.right.l6.count-atom')
    case 'L6-count-six':
      return one('w.right.l6.count-six')
  }
  // the extras' screens (M-EXTRAS) say why through their own reveal lines (extras-panel.ts revealOf)
  if (isExtrasScreen(sc)) return extrasRevealOf(s, p, { ...rec, right: true }, a)
  return revealOf(s, p, { ...rec, right: true }, a)
}
// ---- end M-RIGHT

/** The wrong answer a part's card is about, as the coach case takes it. */
export function caseOf(s: State, p: FoundPart, a: A): FoundCase | null {
  const key = a.askKey(p.ask)
  const rec = s.answers[key]
  const value: Answer | null | undefined = s.lastWrong[key] ?? rec?.answer
  if (!rec || !value || rec.right) return null
  if (value.kind === 'labels' && !s.lastWrong[key]) return null
  const v = a.judgeFound(s, p.ask, value)
  const given = value.kind === 'number' ? value.value : value.kind === 'choice' ? value.value : value.kind === 'taps' ? value.targets : value.kind === 'labels' ? Object.values(value.map)[0] ?? '' : 'board'
  const sp = s.screen === 'F2-6' ? p.id.split('-')[0] : s.screen === 'F2-3' ? 'h2' : s.screen === 'F2-L' ? 'he2' : (s.species ?? undefined)
  const label = value.kind === 'labels' ? Object.keys(value.map)[0] : undefined
  const part = s.screen === 'F2-I' ? itemOf(s) : p.id
  return { screen: s.screen!, part: s.screen === 'F2-L' && p.id === 'labels' ? 'labels' : part, ideas: v?.ideas ?? [], given, atom: atomOf(s) ?? undefined, fill: value.kind === 'atomFill' ? value.fill : undefined, species: sp, setup: a.setupOf(s), label }
}

/** The card lines a part shows now, as markup, or null. */
export function cardLines(env: Env, s: State, p: FoundPart): string[] | null {
  const a = env.ctx.actions
  const key = a.askKey(p.ask)
  const rec = s.answers[key]
  if (!rec || rec.right || !env.ui.cards.has(`${key}#${rec.tries}`)) return null
  const c = caseOf(s, p, a)
  if (!c) return null
  const v = a.judgeFound(s, p.ask, (s.lastWrong[key] ?? rec.answer)!)
  const last = v ? a.answerTryOf(v) : 3
  const shown = foundCoach(c, rec.given ? Math.max(rec.tries, last) : rec.tries, last)
  if (!shown) return null
  const w = env.ctx.words
  // on the answer try the screen's own reveal line says the answer: the card leaves its answer row out (review M1)
  const skip = rec.given && revealOf(s, p, rec, a).length > 0
  const lines = cardText(shown, (id, sl) => w.text(id, sl), skip).map((x) => w.markup(x))
  const pic = pictureHtml(shown.key, c, rec.tries, (id, sl) => w.text(id, sl), w.markup)
  return pic ? [...lines, `\u0000${pic}`] : lines
}

const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

/** The panel's HTML for the screen on display. */
export function panelHtml(env: Env, s: State): string {
  // ---- M-EXTRAS
  if (isExtrasScreen(s.screen)) return extrasPanelHtml(env, s)
  // ---- end M-EXTRAS
  const a = env.ctx.actions
  const w = env.ctx.words
  const parts = a.partsOf(s)
  const open = a.openPart(s)
  const out: string[] = []
  const line = (id: WordId, slots?: Slots, cls = 'mo-fline') => `<p class="mo-piece ${cls}">${w.html(id, slots)}</p>`
  // the Waves tab: free play, nothing asked (foundations.md §3); W6-C (W6-L21): its back link to the map, which the map
  // part answers (data-act="map")
  if (s.screen === 'waves') return `<div class="mo-scroll mo-fpanel" data-screen="waves">${line('w.f1-2.free', undefined, 'mo-fprompt')}${line('w.f1-3.howto.drag', undefined, 'mo-fhow')}${line('w.f1-5.howto', undefined, 'mo-fhow')}<p class="mo-piece mo-footrow"><button type="button" class="mb-btn mb-btn-soft" data-act="map" data-key="waves-map">${w.html('w.nav.end.map')}</button></p></div>`
  // DEMO-ITEMS: the hold item's and a compare item's question stays on top, over the pills and lines it gathers
  const topAsk = s.screen === 'L7-hold' || s.screen === 'L10-agree'
  if (topAsk) {
    const pr = promptOf(s, open ?? parts[0] ?? null, a)
    if (pr) out.push(`<p class="mo-piece mo-fprompt">${w.html(pr.id, pr.slots)}</p>`)
    if (open && !env.ui.busy) out.push(...howtoHtml(env, howtoOf(s, open)))
  }
  if (s.screen === 'F0-0' || (s.lesson === 'L0' && s.screen === a.screensOf(s)[0] && s.set === 'boxes' && s.screen === 'F0-0')) out.push(line('w.l0.header', undefined, 'mo-flede'))
  // the worked moves of F0-0: each press's own line (electron 4 keeps electron 3's line)
  if (s.screen === 'F0-0' && open?.kind === 'move' && s.move > 0) {
    const ids: WordId[] = ['w.f0-0.move1', 'w.f0-0.move2', 'w.f0-0.move3', 'w.f0-0.move3', 'w.f0-0.move5']
    out.push(line(ids[s.move - 1]!))
  }
  // the settled parts before the open one: their pills and reveal lines stay (learning-apps: checks stay on screen)
  for (const p of parts) {
    if (p.id === open?.id) break
    const key = a.askKey(p.ask)
    const rec = s.answers[key]
    if (!rec) continue
    if (isPill(s, p) && rec.answer?.kind === 'choice') {
      const ch = choicesOf(s, p, a).find((c) => c.value === (rec.answer as { value: string }).value)
      const shown = env.ui.shown.has(key)
      const verdict = shown ? (rec.right ? ' is-right' : ' is-wrong') : ''
      if (ch) out.push(`<div class="mo-piece mo-fpill${verdict}" data-pill="${p.id}">${shown && rec.right ? '<i class="mo-fcheck" aria-hidden="true"></i>' : ''}<span>${labelHtml(env, ch.label)}</span></div>`)
    }
    // a reveal's second line has its own time (F1-5: from 1700 ms, once the first has settled; design r2)
    // M-RIGHT: a right answer's first line is its why-line (whyOf), a mint line marked data-right
    // (a Next part's line, F1-6's names, F1-P2's z, is a reveal, not an answer's why-line)
    const why = rec.right && p.kind === 'ask'
    if (env.ui.shown.has(key)) for (const [i, r] of (why ? whyOf(s, p, rec, a) : revealOf(s, p, rec, a)).entries()) if (i === 0 || env.ui.shown.has(`${key}#2`) || s.screen !== 'F1-5') out.push(why && i === 0 ? whyHtml(w.html(r.id, r.slots), `why-${key}`) : line(r.id, r.slots, 'mo-fline mo-freveal'))
    const card = cardLines(env, s, p)
    if (card) out.push(cardHtml(card))
  }
  // M-RIGHT: the newest right drop of a label sort still open: its why-line, until the next drop (above a phone's tray,
  // so the line and the labels left both sit in the panel's view)
  const lr = env.ui.lastLabel
  if (open && lr && a.askKey(open.ask) === lr.key && s.answers[lr.key]?.parts?.[lr.label]?.right) out.push(whyHtml(whyOf(s, open, s.answers[lr.key]!, a, lr.label).map((r) => w.html(r.id, r.slots)).join(' '), `why-${lr.key}-${lr.label}`))
  // F1-6 part 3 on a phone: the label tray at the top of the panel, so a label is carried up to the pictures
  if (env.phone() && s.screen === 'F1-6' && open?.id === 'sort') {
    const rec = s.answers[a.askKey(open.ask)]
    const placed = rec?.answer?.kind === 'labels' ? rec.answer.map : {}
    const left = ['bonding', 'anti', 'node', 'density'].filter((l) => !placed[l])
    out.push(`<div class="mo-piece mo-ftray mo-flabels mo-fpaneltray" data-zone="tray">${left.map((l, i) => `<button type="button" class="mo-fchip mo-fsortchip${env.ui.picked === l ? ' is-picked' : ''}" data-label="${l}" ${i === 0 ? 'data-cue="tray"' : ''}>${w.html(`w.f1-6.sort.${l}` as WordId)}</button>`).join('')}</div>`)
  }
  // the next part's prompt and controls wait until the reveal's film is over (foundations.md §4.7 F1-P step 3; DS §5.1:
  // the next control enters after the shot; design r1)
  // M-RIGHT: while a right answer's moment runs (ui.held), the next part waits
  // M-RIGHT: while a right answer's moment holds, a next part asked with the same prompt (F2-6's four counts) keeps that
  // prompt on screen, so it does not leave and come back (design gate r1); its controls arrive after the moment
  const heldPart = env.ui.held ? parts.find((x) => a.askKey(x.ask) === env.ui.held) : null
  const samePrompt = !!open && !!heldPart && !topAsk && JSON.stringify(promptOf(s, open, a)) === JSON.stringify(promptOf(s, heldPart, a))
  if (open && !env.ui.busy && env.ui.held && samePrompt) {
    const pr = promptOf(s, open, a)
    if (pr) out.push(`<p class="mo-piece mo-fprompt">${w.html(pr.id, pr.slots)}</p>`)
  }
  if (open && !env.ui.busy && !env.ui.held) {
    const pr = topAsk ? null : promptOf(s, open, a)
    if (pr) out.push(`<p class="mo-piece mo-fprompt">${w.html(pr.id, pr.slots)}</p>`)
    if (s.screen === 'F2-3' && !s.solved.includes('L0')) out.push(line('w.f2-3.reminder', undefined, 'mo-fnote'))
    out.push(...howtoHtml(env, topAsk ? [] : howtoOf(s, open)))
    const key = a.askKey(open.ask)
    const rec = s.answers[key]
    if (open.kind === 'ask') {
      const choices = choicesOf(s, open, a)
      if (choices.length) {
        const pool = s.screen === 'L6-pair' ? splitCombined(w.text('w.l6.pic.choices')) : null
        out.push(
          `<div class="mo-piece mo-fchoices" role="group">` +
            choices
              .map((c, i) => `<button type="button" class="mb-btn mb-btn-soft mo-fchoice" data-fact="choice" data-value="${c.value}" data-cue="choice:${c.value}" data-key="${i + 1}"><span>${pool ? w.markup(pool[i]!) : labelHtml(env, c.label)}</span></button>`)
              .join('') +
            `</div>`,
        )
      }
      if (isCount(s, open) && s.screen === 'F2-6' && open.id !== 'rule') {
        // F2-6: two named counters for the species, bonding then antibonding; the open one takes the stepper and the
        // other shows its count or waits (foundations.md F2-6 part 1 control; design r2)
        const sp = open.id.split('-')[0]!
        const d = s.draft[key]
        const n = d?.kind === 'number' ? d.value : 0
        const row = (k: 'b' | 'a') => {
          const id = `${sp}-${k}`
          const name = w.html(k === 'b' ? 'w.f2-6.chip.b' : 'w.f2-6.chip.a')
          if (id === open.id)
            return `<div class="mo-fcountrow is-active"><span class="mo-fcountname">${name}</span><div class="mo-fcount" data-cue="stepper:count"><button type="button" class="mb-btn mb-btn-soft mo-fstep" data-fact="minus" aria-label="${esc(w.text('w.f0-2.aria.minus'))}">−</button><output class="mo-fnum" aria-live="polite">${n}</output><button type="button" class="mb-btn mb-btn-soft mo-fstep" data-fact="plus" aria-label="${esc(w.text('w.f0-2.aria.plus'))}">+</button></div></div>`
          const r = s.answers[a.askKey({ item: 'F2-6', part: id })]
          // a right count shows its number; a handed-over one its check mark (the board's chip has the number); else '?'
          const v = r?.right && r.answer?.kind === 'number' ? String(r.answer.value) : r?.given ? '✓' : '?'
          return `<div class="mo-fcountrow"><span class="mo-fcountname">${name}</span><output class="mo-fnum is-quiet">${v}</output></div>`
        }
        out.push(`<div class="mo-piece mo-fcounts">${row('b')}${row('a')}</div><button type="button" class="mo-piece mb-btn mb-btn-main mo-fcheckbtn" data-fact="check" data-cue="check">${w.html('w.f0-2.btn.check')}</button>`)
      } else if (isCount(s, open)) {
        const d = s.draft[key]
        const n = d?.kind === 'number' ? d.value : 0
        out.push(
          `<div class="mo-piece mo-fcount" data-cue="stepper:count"><button type="button" class="mb-btn mb-btn-soft mo-fstep" data-fact="minus" aria-label="${esc(w.text('w.f0-2.aria.minus'))}">−</button><output class="mo-fnum" aria-live="polite">${n}</output><button type="button" class="mb-btn mb-btn-soft mo-fstep" data-fact="plus" aria-label="${esc(w.text('w.f0-2.aria.plus'))}">+</button></div>` +
            `<button type="button" class="mo-piece mb-btn mb-btn-main mo-fcheckbtn" data-fact="check" data-cue="check">${w.html('w.f0-2.btn.check')}</button>`,
        )
      }
      if (s.screen === 'F0-1' || s.screen === 'F0-1i') {
        const full = !!s.atom && s.atom.tray === 0
        out.push(`<button type="button" class="mo-piece mb-btn mb-btn-main mo-fcheckbtn" data-fact="check" ${full ? 'data-cue="check"' : 'disabled'}>${w.html('w.f0-1.btn.check')}</button>`)
      }
      // a wrong try's card stays with the open part until the next answer
      const card = cardLines(env, s, open)
      if (card) out.push(cardHtml(card))
      void rec
    }
  }
  // the screen leads on: Next (the worked moves, a Next part, or the screen done and its last reveal landed)
  const lastKey = parts.length ? a.askKey(parts[parts.length - 1]!.ask) : ''
  // F2-5's reveal waits for the fill (H3.apart), so its Next leads on to the fill once the pick is in
  const landed = !open ? env.ui.shown.has(lastKey) || !revealsAny(s, parts, a) || s.screen === 'F2-5' : open.kind === 'move' || open.kind === 'next'
  if (a.foundCanNext(s) && landed && !env.ui.busy && !env.ui.held) out.push(`<button type="button" class="mo-piece mb-btn mb-btn-main mo-fnext" data-fact="next" data-cue="next">${w.html('w.l0.btn.next')}</button>`)
  return `<div class="mo-scroll mo-fpanel" data-screen="${s.screen ?? ''}">${out.join('')}</div>`
}

/** L3's faded He2 fill after F2-5 (foundations.md F2-5 part 2): the pick's pill, unjudged until H3.apart's C + 120,
 *  then its verdict, the reveal line and a wrong pick's card; while electrons are left in the bank, part 2's prompt and
 *  the placed count. */
export function f25FillHtml(env: Env, s: State): string {
  const w = env.ctx.words
  const html = panelHtml(env, { ...s, screen: 'F2-5' }).replace(/<button type="button" class="mo-piece mb-btn mb-btn-main mo-fnext"[^>]*>[\s\S]*?<\/button>/, '')
  if (s.board.bank <= 0) return html
  const placed = Object.values(s.board.placed).reduce((n, v) => n + (v?.length ?? 0), 0)
  const extra = `<p class="mo-piece mo-fprompt">${w.html('w.f2-5.prompt2')}</p><p class="mo-piece mo-fstrip" data-chip="placed">${w.html('w.f2-5.check', { k: placed })}</p>`
  return html.replace(/<\/div>$/, `${extra}</div>`)
}

/** L3's worked H2 fill (F2-4): the prompt and the placed count while electrons are left in the bank, then H3.forms'
 *  line from its C + 120 (`shown` holds 'screen:F2-4'). Nothing of F2-5 shows here (PM-2026-11-28 C3). */
export function f24FillHtml(env: Env, s: State): string {
  const w = env.ctx.words
  const placed = Object.values(s.board.placed).reduce((n, v) => n + (v?.length ?? 0), 0)
  const out: string[] = []
  if (s.board.bank > 0) out.push(`<p class="mo-piece mo-fprompt">${w.html('w.f2-4.prompt')}</p><p class="mo-piece mo-fstrip" data-chip="placed">${w.html('w.f2-4.check', { k: placed, N: 2 })}</p>`)
  // M-RIGHT: H3.forms' line is the right fill's why-line
  // (the same piece the guided panel draws once H3.forms is over, so the painter keeps it in place: ui/panel.ts f24Html)
  // (`data-kv`: the painter keeps the piece in place when the guided panel draws its own copy with σ as a glyph)
  if (env.ui.shown.has('screen:F2-4')) out.push(whyHtml(w.html('w.f2-4.reveal'), 'f24-reveal', 'w.f2-4.reveal'))
  return `<div class="mo-scroll mo-fpanel" data-screen="F2-4">${out.join('')}</div>`
}

/** Whether any settled part of the screen has a reveal line (Next waits for it to land). */
function revealsAny(s: State, parts: readonly FoundPart[], a: A): boolean {
  const last = parts[parts.length - 1]
  if (!last) return false
  const rec = s.answers[a.askKey(last.ask)]
  return !!rec && revealOf(s, last, rec, a).length > 0
}

function labelHtml(env: Env, id: WordId | string): string {
  return env.ctx.words.html(id as WordId)
}
/** M-RIGHT: a why-line (foundations/right.ts, where the extras' panel draws it too). */
export { whyHtml }
function cardHtml(lines: string[]): string {
  const [lead, ...rest] = lines
  // a line that starts with \u0000 is the card's picture (picture.ts)
  return `<div class="mo-piece mb-coach mo-fcard" role="status"><p class="mb-coach-lead"><span>${lead ?? ''}</span></p>${rest.map((x) => (x.startsWith('\u0000') ? x.slice(1) : `<p class="mb-coach-why">${x}</p>`)).join('')}</div>`
}

export type { Ask }

// ---- R4 (MO rethink, DIRECTION §3.1 Head and Pinned foot, §3.4): a desktop's foundations panel in the Lewis frame: a
// grape head with the lesson's line, the scroll, and a pinned foot that holds the screen's Next (one main action)
const FNEXT = /<button type="button" class="mo-piece mb-btn mb-btn-main mo-fnext"[^>]*>[\s\S]*?<\/button>/
const BUBBLES = '<span class="mb-bubbles mo-hbub" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
/** The lesson's line for the head: "Ready check", "Lesson 1 · In phase or out of phase", "Extra 1 · ..." or the tab. */
function headLine(env: Env, s: State): string {
  const w = env.ctx.words
  const id = s.lesson
  if (!id) return w.html('w.nav.tab.waves')
  if (id === 'L0') return w.html('w.nav.lesson.line.ready')
  const n = Number(id.slice(1))
  return id.startsWith('X') ? w.html('w.xm.line', { k: n, title: w.lessonTitle(id) }) : w.html('w.nav.lesson.line', { N: n, title: w.lessonTitle(id) })
}
export function frameFound(env: Env, s: State, html: string, desk: boolean): string {
  // a phone (lead ruling 2026-12-12, DIRECTION §3.1 Head): the head is one grape row at the scroll's top, Next stays
  // where the phone pins it
  if (!desk) return html.replace(/^(<div class="mo-scroll[^>]*>)/, `$1<header class="mb-head mo-fhead mo-fhead-row">${BUBBLES}<div><p class="mo-fhline">${headLine(env, s)}</p></div></header>`)
  let next = ''
  const body = html.replace(FNEXT, (m) => ((next = m), ''))
  return `<header class="mb-head mo-fhead">${BUBBLES}<div><p class="mo-fhline">${headLine(env, s)}</p></div></header>${body}<div class="mo-pinfoot mb-foot mo-ffoot">${next}</div>`
}
// ---- end R4
