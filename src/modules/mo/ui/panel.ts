// The guided part (W4b, M-GUIDED): the panel for steps G1 to G7 (steps-g1-g3.md, steps-g4-g7.md), its words from
// words.ts, the coach card from coach.ts, the check strip and the ledger (D-0024: checks and counts stay on
// screen), the cue (cue.ts) with the kit's glow and hand, predictions with their masks (MO7), worked moves, and the
// step shots H-BOND, H6, H7 and H8 on the director. The board (M-DIAG) draws the diagram, the electrons, the G4.1
// levels and the G5.1 marks and reports presses through actions.ts; this part reads the same store.
import { pose, type CueFrame } from '../../../kit/cue'
import { motion } from '../../../theme/tokens'
import { confetti } from '../../../kit/celebrate'
import { orbHtml } from '../../../kit/greek'
import { lewisFigure } from '../../../kit/lewis-figure'
import { coachHtml } from '../../../kit/coach'
import { esc, ICON } from '../../../kit/html'
import { GESTURE, type HowTo } from '../../../kit/howto'
import { boText, fill, levelsOf, levelText, moKey, parseMoKey, rank, valenceElectrons, type LevelId, type MoOrder, type MoSpecies } from '../../../chem/mo'
import { checkChange, checkLevelCount, checkSort } from '../../../chem/mo-assess'
import * as A from '../actions'
import type { Answer, State } from '../actions'
import { coachShown, formula, slots as slotsOf, type CoachCase, type Face } from '../coach'
import { cueName, cueSelector, type CueView } from '../cue'
import { g52RightId, LESSON_IDS, LESSONS, placeSpecies, SUB_STEPS, type ShotContext, type SubStep } from '../flow'
import type { CheckReport, PartCtx } from '../plug'
import { decorateHtml, makeRich } from '../terms'
// M-EXTRAS
import { setFoundRich } from '../foundations/rich'
import { html, lessonTitle, markup, text, type WordId } from '../words'
import { definePart } from '../plug'
import * as Diagram from '../diagram/part'
import { miniPicks, type PickState } from '../diagram/mini'
import { guidedSlot } from '../diagram/dock'
import { createPairView, PAIR, PAIR_LOOK, type PairLook, type PairState, type PairView } from '../diagram/pairview'
import * as words from '../words'
import { shotRow, shotVersion, type ShotAsk } from './shots'
import { SHOT } from '../../../kit/shot'
import { settleTime, springStep } from '../../../kit/motion'
import { lessonNote, probeStatus } from '../map/status'
import { lessonLine } from '../map/model'
import { ms } from '../timing'
import { belowCue, firstShown, fitIn, focusOn, lastPressed, pinFoot, readPause, releaseRight, rightMoment, trackPress, unpinFoot } from '../foundations/right'

// ---------------------------------------------------------------------------------------------
// words with the species' slots

type Sl = Record<string, string | number>
/** The slots most step rows take, for one species. */
function wordSlots(sp: MoSpecies): Sl {
  const z = slotsOf(sp)
  return { S: z.S, X: z.X, Xc: z.Xc, E: sp.atoms[0], v: z.v, n: z.n, q: z.q, k: z.k, X2: z.X2, P: z.X2, B: z.B, A: z.A, BO: z.BO, U: z.U, u: z.U, b: z.B, a: z.A, bo: z.BO }
}
const t = (id: string, s: Sl = {}) => text(id as WordId, s)
const h = (id: string, s: Sl = {}) => html(id as WordId, s)
/** The state the term finder reads its holds from (terms.ts plainTerms): the one panelHtml is drawing. */
let richNow: State | null = null
/** The term finder for the panel (learning review r2 B1). mount() builds it on the store, as M-TERMS asks. */
let rich = makeRich(() => richNow)
/** A body sentence (prompt, how-to, coach line, right line, note): its terms as buttons that open their cards, then
 *  sub, sup and the drawn σ and π (terms.ts decorateHtml, the term cards' own path). */
const say = (plain: string) => decorateHtml(rich(plain), markup)
/** `say` with a set of terms of its own (a coach card's). */
const sayIn = (plain: string, seen: Set<string>) => decorateHtml(rich(plain, seen), markup)
/** A label (step rail, check chip, button, stepper, tray, list row): markup with the orbital names drawn (kit orbHtml,
 *  star over subscript, as on the board; design r1), never a term button. `data-orb` keeps the name for the checks. */
const ORB_NAME = /[σπ]\*?[12][sp](?:x|y|z)?/g
const lbl = (plain: string) => markup(plain).replace(ORB_NAME, (n) => `<span class="mo-lorb" data-orb="${n}">${orbHtml(n)}</span>`)
/** How-to lines with their terms linked (kit howBox's markup, with the text through `say`). */
const howRich = (lines: HowTo[]): string => {
  if (!lines.length) return ''
  // a phone from G4 to G7: a "With a keyboard" sentence always goes behind More (steps-g4-g7.md §2.9 call 1)
  if (howCollapse) lines = lines.flatMap((x) => {
    const k = x.text.indexOf(' With a keyboard')
    return k > 0 ? [{ ...x, text: x.text.slice(0, k) }, { ...x, text: x.text.slice(k + 1) }] : [x]
  })
  const li = (x: HowTo) => `<li>${GESTURE[x.gesture]}<span>${say(x.text)}</span></li>`
  // a phone from G4 to G7: the first line, and the rest behind "More" (steps-g4-g7.md §2.2 rule 7)
  if (howCollapse && lines.length > 1) return `<ul class="mb-how" data-k="how" data-kv="">${li(lines[0]!)}</ul><details class="mo-how-more mo-piece" data-k="how-more"><summary>${h('w.sheet.more')}</summary><ul class="mb-how">${lines.slice(1).map(li).join('')}</ul></details>`
  return `<ul class="mb-how" data-k="how" data-kv="">${lines.map(li).join('')}</ul>`
}
/** Set per panel draw: a phone in G4 to G7. */
let howCollapse = false

const ORDER_WORD: Record<string, string> = { '1s': 'w.g2.tile.p1', mixed: 'w.g2.tile.mixed', unmixed: 'w.g2.tile.o' }
const GROUPS = ['G1', 'G2', 'G3c', 'G3', 'G4', 'G5', 'G6', 'G7'] as const
const RAIL: Record<string, string> = { G1: 'w.g1.rail', G2: 'w.g2.rail', G3: 'w.g3.rail', G3c: 'w.g3.rail', G4: 'w.g4.check.bo-phone', G5: 'w.g5.check.unpaired-phone', G6: 'w.results.row.config', G7: 'w.g7.rail' }
const FOOT: Record<string, string> = { G1: 'w.g1.foot', G2: 'w.g2.foot', G3: 'w.g3.foot' }

// ---------------------------------------------------------------------------------------------
// what the student has typed or set, not checked yet (State.draft)

const draftOf = (s: State, step: string): Answer | undefined => s.draft[step]
/** The draft differs from what was last checked on this step. */
function changed(s: State, step: string): boolean {
  const d = draftOf(s, step)
  if (!d) return false
  const last = s.lastWrong[step] ?? s.answers[step]?.answer ?? null
  return JSON.stringify(d) !== JSON.stringify(last)
}

/** The face a coach card shows on for the current step. */
function faceOf(s: State, step: SubStep): Face {
  if (step === 'G2' && A.shortForm(s)) return 'G2.two'
  if (step === 'G5.1' && A.stepMode(s, 'G5.1') === 'faded') return 'G5.1.count'
  return step as Face
}

/** The coach card for the current step's last wrong answer, or ''. G4.1 cards by level, G3c by electron, G7.2 by
 *  part and G5's faded steppers by level, each on its own try count (review w4b-mguided-code B6). */
function coachFor(s: State, step: SubStep): string {
  const rec = s.answers[step]
  const sp = A.speciesOf(s)
  if (!rec || !sp) return ''
  const part = partOf(s, step)
  const wrong = part ? s.lastWrong[part.key] : s.lastWrong[step]
  if (!wrong || (part ? part.right : rec.right)) return ''
  const tries = part ? part.tries : rec.tries
  const c: CoachCase = { face: faceOf(s, step), s: sp, ideas: [], given: givenOf(wrong), atom: sp.atoms[0], board: s.board.placed, marks: s.board.marks, parent: A.parentOf(s) ?? undefined, list: A.seriesOf(s) ?? undefined, part: A.g72Part(s) ?? undefined }
  if (step === 'G4.1' && part?.level && wrong.kind === 'choice') {
    const ck = checkSort(sp, part.level as LevelId, wrong.value as 'bonding' | 'antibonding')
    if (ck.right) return ''
    Object.assign(c, { ideas: ck.ideas, facts: ck.facts, level: part.level })
  } else if (step === 'G3c.move' && part && wrong.kind === 'change') {
    const ch = A.changesOf(s)![part.index]!
    const dir = ch.after > ch.before ? 'up' : ch.after < ch.before ? 'down' : 'same'
    const ck = checkChange(ch.from, ch.delta, wrong.level, dir)
    if (ck.right) return ''
    Object.assign(c, { ideas: ck.ideas, facts: ck.facts, level: wrong.level, delta: wrong.delta })
  } else if (step === 'G5.1' && part?.level && wrong.kind === 'levels') {
    const ck = checkLevelCount(sp, part.level as LevelId, wrong.counts[part.level as LevelId] ?? 0)
    if (ck.right) return ''
    Object.assign(c, { ideas: ck.ideas, level: part.level, given: wrong.counts[part.level as LevelId] })
  } else {
    const v = A.judge({ ...s, answers: { ...s.answers, [step]: { ...rec, right: false } } }, { step }, wrong)
    if (!v) return ''
    Object.assign(c, { ideas: v.ideas, facts: v.facts })
    if (step === 'G7.2' && part) c.part = part.name as CoachCase['part']
  }
  if (wrong.kind === 'tallies') Object.assign(c, { nb: wrong.bonding ?? undefined, na: wrong.antibonding ?? undefined })
  if (wrong.kind === 'config') c.terms = wrong.terms
  if (wrong.kind === 'ranking') c.ranking = wrong.groups
  if (s.predictions['PR-O2-LEWIS']?.pick === 'paired') c.predictedPaired = true
  let shown: { id: string; lines: string[]; gives: boolean }
  try {
    const n = A.seriesOf(s)?.length ?? 3
    shown = coachShown(c, tries, step === 'G7.2' || step === 'G7.1' ? n : 3)
  } catch {
    return ''
  }
  // a card with no words is never shown (learning review M1)
  const lines = shown.lines.filter((x) => x.trim())
  if (!lines.length) return ''
  const [lead = '', why = ''] = lines
  // the card keeps its own set of terms (kit Rich `seen`), so a word the prompt already links still links in the card
  const seen = new Set<string>()
  // phone: the card is the top sheet under the top bar in G1, G2 and G4 to G7 at every height (steps-g4-g7.md §2.2
  // rule 7; design r1), with a 44 px handle that hides it and a tab that shows it again (steps-g1-g3.md §1.2 rule 6)
  const k = `coach-${step}-${part?.key ?? ''}-${tries}`
  const sheet = A.groupOf(step) === 'G3' || A.groupOf(step) === 'G3c' ? 'short' : 'always'
  if (sheet === 'always' && sheetHidden === k) return `<button type="button" class="mo-piece mo-sheet-tab" data-k="${k}-tab" data-act="sheet" data-v="show">${h('w.sheet.show')}</button>`
  // where the board takes the answer (G4.1 drops, G5.1 marks) the sheet opens folded to its lead line, so the levels
  // stay in reach; its handle opens the rest (steps-g4-g7.md §7.0's folded sheet; design r1)
  const fold = sheet === 'always' && (step === 'G4.1' || step === 'G5.1') && sheetOpen !== k
  const handle = sheet !== 'always' ? '' : fold ? `<button type="button" class="mo-sheet-h" data-act="sheet" data-v="open" aria-label="${t('w.sheet.more')}" aria-expanded="false"><svg viewBox="0 0 20 12" aria-hidden="true"><path d="M3 3l7 6 7-6"/></svg></button>` : `<button type="button" class="mo-sheet-h" data-act="sheet" data-v="hide" aria-label="${t('w.sheet.hide')}"><svg viewBox="0 0 20 12" aria-hidden="true"><path d="M3 9l7-6 7 6"/></svg></button>`
  return `<div class="mo-piece mo-coach" data-k="${k}" data-card="${shown.id}" data-sheet="${sheet}"${fold ? ' data-fold="1"' : ''}>${coachHtml({ lead: sayIn(lead, seen), why: sayIn(why, seen), ask: sayIn(lines.slice(2).join(' '), seen) }, (x) => x, () => '')}${handle}</div>`
}
/** How long the new pieces of a step-group change wait (the painter's deflate: 200 ms + 80 ms), and how long a new
 *  control's entrance takes before its glow (the kit's inflate, 420 ms, after that wait). */
const TURN_MS = ms('guidedTurn')
const ENTER_MS = ms('guidedEnter')
/** The phone sheet the student hid (its data-k), or null (steps-g1-g3.md §1.2 rule 6's handle). */
let sheetHidden: string | null = null
/** The folded sheet the student opened (its data-k), or null. */
let sheetOpen: string | null = null
/** The board equals the last wrong fill judged (G3 re-checks any other full board; review w4b-mguided-code M6). */
function sameFill(f: State['board']['placed'], last: Answer | undefined): boolean {
  if (last?.kind !== 'fill') return false
  const keys = new Set([...Object.keys(f), ...Object.keys(last.fill)]) as Set<keyof typeof f>
  return [...keys].every((k) => (f[k]?.length ?? 0) === (last.fill[k]?.length ?? 0) && (f[k] ?? []).every((e, i) => last.fill[k]?.[i] === e))
}
/** The part of a step a card speaks to: G4.1's level, G3c's electron, G7.2's question, G5's faded level. */
function partOf(s: State, step: SubStep): { key: string; name: string; level?: string; index: number; tries: number; right: boolean } | null {
  const parts = s.answers[step]?.parts ?? {}
  const pick = (prefix: string) => Object.keys(s.lastWrong).filter((k) => k.startsWith(prefix)).pop()
  if (step === 'G4.1' || step === 'G3c.move' || step === 'G7.2') {
    const key = pick(`${step}:`)
    if (!key) return null
    const name = key.slice(step.length + 1)
    const p = parts[name] ?? { tries: 0, right: false }
    return { key, name, level: step === 'G4.1' ? name : undefined, index: Math.max(0, Number(name.slice(1)) - 1), tries: p.tries, right: p.right }
  }
  if (step === 'G5.1' && s.lastWrong['G5.1']?.kind === 'levels') {
    const w = s.lastWrong['G5.1']
    const level = Object.keys(w.counts).find((l) => !parts[l]?.right)
    if (!level) return null
    const p = parts[level] ?? { tries: 0, right: false }
    return { key: 'G5.1', name: level, level, index: 0, tries: p.tries, right: p.right }
  }
  return null
}
function givenOf(a: Answer): number | string | undefined {
  if (a.kind === 'number') return a.value
  if (a.kind === 'choice') return a.value
  if (a.kind === 'atoms') return Object.values(a.counts)[0]
  return undefined
}

// ---------------------------------------------------------------------------------------------
// the panel's pieces

const btn = (act: string, label: string, cue: string | null, extra = '', cls = 'mb-btn mb-btn-soft') => `<button type="button" class="${cls}" data-act="${act}"${cue ? ` data-cue="${cue}"` : ''} ${extra}>${label}</button>`
const piece = (k: string, inner: string, cls = '') => `<div class="mo-piece ${cls}" data-k="${k}">${inner}</div>`
const p = (k: string, inner: string, cls = '') => `<p class="mo-piece ${cls}" data-k="${k}">${inner}</p>`
const good = (k: string, plain: string) => `<p class="mo-piece mb-fb" role="status" data-tone="good" data-k="${k}">${ICON.check}<span>${say(plain)}</span></p>`
// M-RIGHT: a right answer's why-line, marked for the moment (foundations/right.ts) and the checks
const why = (k: string, plain: string) => good(k, plain).replace('<p class="mo-piece mb-fb" role="status"', '<p class="mo-piece mb-fb mo-why" data-right')

/** W6 (w6-code #6): the painter gives focus back after a redraw only to a control with the same `data-key`, so every
 *  button and input of the painted panel gets one from what it does (`data-act` and its `data-id`, `data-v`, `data-i`).
 *  Without it a keyboard student's focus fell to the page after almost every press. */
export function withKeys(html: string): string {
  return html.replace(/<(button|input)\b([^>]*)>/g, (tag, el: string, attrs: string) => {
    if (/\sdata-key=/.test(attrs)) return tag
    const act = /\sdata-act="([^"]*)"/.exec(attrs)?.[1]
    if (!act) return tag
    const more = ['id', 'v', 'i'].map((n) => new RegExp(`\\sdata-${n}="([^"]*)"`).exec(attrs)?.[1] ?? '').join(':')
    return `<${el} data-key="${act}:${more}"${attrs}>`
  })
}

/** A − value + counter (the Lewis counter model, board-and-sim.md §5.1). */
function stepper(id: string, value: string, label: string, minus: string, plus: string, step = 1): string {
  return `<div class="mo-stepper mo-piece" data-k="st-${id}" data-cue="stepper:${id}">
    <span class="mo-stepper-l">${label}</span>
    <button type="button" class="mo-pm" data-act="dec" data-id="${id}" data-step="${step}" aria-label="${minus}">−</button>
    <output class="mo-stepper-v" aria-live="polite">${value}</output>
    <button type="button" class="mo-pm" data-act="inc" data-id="${id}" data-step="${step}" aria-label="${plus}">+</button>
  </div>`
}

/** The head: formula and name line (steps-g1-g3.md §3.1). */
function head(s: State, sp: MoSpecies, inner = ''): string {
  const z = slotsOf(sp)
  const name = sp.charge === 0 ? h('w.head.name', { X: z.X }) : h('w.head.name.ion', { X: z.X, q: z.q })
  // the streak: one mark per clean try the gate needs, in the independent phase (ladder §2.3 "What the student sees")
  const lad = A.here(s)
  const need = s.lesson && lad.phase === 'independent' ? LESSONS[s.lesson].streak * (s.lesson === 'L14' ? A.L14_RUN : 1) : 0
  const marks = need && need <= 15 ? `<span class="mo-streak" data-k="streak" data-n="${need}" aria-label="${lad.streak.count} / ${need}">${Array.from({ length: need }, (_, i) => `<i data-on="${i < lad.streak.count ? 1 : 0}"></i>`).join('')}</span>` : ''
  // the pair view (diagram/pairview.ts) is mounted into its slot after each paint. The magnet (headMag) is drawn in the
  // same slot, but left out of the head's stamp (kv), so its arrival never makes the painter redraw the head (a redrawn
  // head inflates and carries the pair view with it: design w5-msrc MS-2); syncStage sets it on the kept head instead
  // Sam's answers (2026-12-11, DIRECTION.md): a desktop plays the magnet on the board (R3), so its head shows none; a
  // phone keeps it in the head
  const mag = deskMode ? '' : headMag(s, sp)
  // M-SRC fix rounds 1 and 2 (design MS-1, MS-2; code R2-M1, lead ruling): the magnet's room is kept from the Next
  // into G5 on, on a species that will show one (it runs G5.2 and has a bond), so the head is laid out once at that step
  // change and nothing in it moves when G5.1 turns right, G5.2 opens or the magnet arrives (the room is in the head's
  // stamp, which stays the same through G5). 'streak' lets the name give way on a desktop when the streak marks share
  // the row (steps-g4-g7.md §2.2 rule 6); a phone drops the step pill's name instead (mo.css)
  const room = !deskMode && s.step && MAG_STEPS.includes(s.step) && A.stepsFor(s).includes('G5.2') && fill(sp).bondOrder > 0 ? (marks ? 'streak' : '1') : ''
  // data-kv: the painter keys a piece by its text unless told; the pair view mounted in the slot adds text of its own,
  // so the head is keyed by what this function writes (a head redrawn every paint loses its pair view's film)
  const kv = `${moKey(sp)}|${room}|${lad.streak.count}/${need}|${inner.replace(/<[^>]+>/g, '').length}|${(inner.match(/data-state="\w+"/g) ?? []).join()}`
  // ---- R4 (MO rethink, DIRECTION §3.1 Head): the Lewis head band (kit .mb-head): the lesson line over the formula, the
  // name, the pair view as the crew at the right and the streak marks under it; slow bubbles behind (M10)
  const line = s.lesson ? lessonLine(s.lesson) : null
  const hline = line ? `<span class="mo-hline">${h(line.word, line.slots as Sl)}</span>` : ''
  return `<header class="mo-head mb-head mo-piece" data-k="head-${moKey(sp)}" data-kv="${kv}"${mag ? ` data-mag="${mag}"` : ''}${room ? ` data-magroom="${room}"` : ''}${inner ? ' data-rail="1"' : ''}>${HEAD_BUBBLES}${hline}<span class="mo-formula mb-formula">${markup(z.S)}</span><span class="mo-hname mb-name">${name}</span><span class="mo-pv-slot" data-pv="head" aria-hidden="true">${mag ? MAGNET : ''}</span>${inner}${marks}</header>`
}
/** The head band's bubbles (kit .mb-bubbles, Lewis's four). */
const HEAD_BUBBLES = '<span class="mb-bubbles mo-hbub" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
// ---- end R4
/** The head's magnet: once G5.2 is settled (H7's second payoff, DS §3 Magnet), never on a bond order 0 species (M-SRC,
 *  SOURCES-2026-11-30 §Q36, lead ruling; OS 8.4: Be2 and Ne2 "do not exist", helium "exists as discrete atoms"). */
/** G5 and the steps after it, where the head keeps the magnet's room (M-SRC fix round 2: from the Next into G5). */
const MAG_STEPS: readonly string[] = ['G5.1', 'G5.2', 'G6', 'G7.1', 'G7.2']
export function headMag(s: State, sp: MoSpecies): '' | 'paramagnetic' | 'diamagnetic' {
  return s.step && A.settled(s.answers['G5.2']) && fill(sp).bondOrder > 0 ? fill(sp).magnetism : ''
}
/** The magnet beside the pair view (DS §3 Magnet): a grape horseshoe with a grapeLip edge and paper tips outlined in ink,
 *  its open side toward the atoms, 30 × 32 desktop and 24 × 26 phone (mo.css), and three dashed ink2 field arcs at 0.6
 *  that show only on a paramagnetic species (the lasting mark; a diamagnetic species gets the magnet at 0.45). */
const MAGNET = `<span class="mo-magnet" aria-hidden="true"><svg class="mo-mag-arcs" viewBox="0 0 16 32"><path d="M14 9q-6 7 0 14M10 6q-8 10 0 20M6 3q-10 13 0 26"/></svg><svg class="mo-mag-body" viewBox="0 0 30 32"><path class="mo-mag-lip" d="M28 4H16a12 12 0 0 0 0 24h12" transform="translate(0 2)"/><path class="mo-mag-u" d="M28 4H16a12 12 0 0 0 0 24h12"/><rect class="mo-mag-tip" x="23" y="1" width="6.5" height="6" rx="1.5"/><rect class="mo-mag-tip" x="23" y="25" width="6.5" height="6" rx="1.5"/></svg></span>`

/** The step rail: the groups this species runs; a filled-in group is done in the app's look (§1.3). */
function rail(s: State): string {
  const steps = A.stepsFor(s)
  const groups = GROUPS.filter((g) => steps.some((x) => A.groupOf(x) === g))
  const cur = s.step ? A.groupOf(s.step) : null
  const ci = cur ? groups.indexOf(cur as (typeof GROUPS)[number]) : -1
  // phone, G4 to G6: the rail sits in the head as the current step's name with the other steps as dots (steps-g4-g7.md
  // §2.2 rule 8)
  const compact = !deskMode && !!cur && (['G4', 'G5', 'G6'].includes(cur) || railInHead(s))
  const dots = groups.map((g, i) => {
    const filled = steps.filter((x) => A.groupOf(x) === g).every((x) => A.stepMode(s, x) === 'filled')
    const st = i < ci ? (filled ? 'filled' : 'done') : i === ci ? 'now' : 'todo'
    // a step the app filled in shows a check in inkDim, so it reads as done, not to do (PM item 8)
    const lw = compact ? ['', '', ''] : [' data-lw=""', ' class="mb-rail-dot"', ' class="mb-rail-label"']
    return `<li class="mo-rail-dot"${lw[0]} data-state="${st}"${compact ? '' : ` data-done="${i < ci}"`} ${i === ci ? 'aria-current="step"' : ''}><span${lw[1]}>${st === 'filled' ? ICON.check : i + 1}</span><em${lw[2]}>${h(RAIL[g] ?? 'w.g1.rail')}</em></li>`
  })
  if (compact) return `<ol class="mo-rail mo-piece is-compact" data-k="rail">${dots.join('')}</ol>`
  return lewisRail(dots, ci)
}
/** R4 (DIRECTION §3.1 Step rail): the Lewis rail (kit .mb-rail): numbered stops on a track; the kit's own fill stays at 0
 *  (`--p`, it moves by width) and `.mo-railfill` fills the track by scaleX from the stop before (M7, DS §6.3). */
function lewisRail(dots: readonly string[], ci: number, k = 'rail'): string {
  const n = dots.length
  const p = n > 1 && ci > 0 ? Math.min(1, ci / (n - 1)) : 0
  const p0 = n > 1 && ci > 1 ? (ci - 1) / (n - 1) : 0
  return `<ol class="mo-rail mb-rail mo-piece" data-k="${k}" style="--n:${n};--p:0"><i class="mo-railfill" aria-hidden="true" style="--mo-p:${p.toFixed(3)};--mo-p0:${p0.toFixed(3)}"></i>${dots.join('')}</ol>`
}
/** Sam's answer "Columns fit words (Recommended)" (DIRECTION.md, "Sam's answers", 2026-12-16): where a rail's word is
 *  wider than its even column less the stop's 2 px sides ("configuration", 72 px in a 53 px column on L12's 7-stop
 *  rail at 390 wide), each column is as wide as its longest word (`data-fit`, mo.css: every label whole on two lines at
 *  most), and the track and its fill run from the first stop's middle to the last stop's middle through every stop,
 *  read from the laid-out columns. Where the words need more than the room inside the rail's side padding, the padding
 *  gives way evenly, so no label runs past the screen's edge. A rail whose words fit its even columns keeps them (it
 *  looks as before). A rail whose longest words don't fit side by side even then (G7's 7 and 8 stops at 320 wide, 7 and
 *  8 stops in the 900 x 700 panel, 8 stops at 1360 x 840) keeps its even columns and shows only the current stop's
 *  label, the others their numbers (fix12, Sam's answer "Current label only (Recommended)", 2026-12-16: `data-fit` starts
 *  with "current"); that label sits under its stop, or at the rail's end when centered it would run past it
 *  (`data-end`). Run after every paint of the panel, on its resize and once the display font has loaded. */
function fitRails(root: HTMLElement) {
  for (const rail of root.querySelectorAll<HTMLElement>('.mo-rail.mb-rail')) {
    const stops = [...rail.querySelectorAll<HTMLElement>(':scope > .mo-rail-dot')]
    const fill = rail.querySelector<HTMLElement>(':scope > .mo-railfill')
    // the even rail's fill, as the markup wrote it, kept so a resize that brings the even columns back restores it
    if (fill && fill.dataset.p === undefined) {
      fill.dataset.p = fill.style.getPropertyValue('--mo-p')
      fill.dataset.p0 = fill.style.getPropertyValue('--mo-p0')
    }
    const before = rail.dataset.fit
    delete rail.dataset.fit
    for (const li of stops) delete li.dataset.end
    rail.style.removeProperty('padding-left')
    rail.style.removeProperty('padding-right')
    // the columns as laid out (the grid's used track sizes, which no transform scales: the rail inflates in as a piece)
    const cols = () => getComputedStyle(rail).gridTemplateColumns.split(' ').map(parseFloat)
    // a word wider than its column: the label is laid out at its longest word (whole px), wider than the stop's column
    // less the stop's side padding, so it runs into the gap to its neighbour ("UnpairedCompare" on G7's 6 stops at 320
    // wide) or past it
    const wide = (w: readonly number[]) =>
      stops.some((li, i) => {
        const em = li.querySelector<HTMLElement>('.mb-rail-label')
        if (!em || getComputedStyle(em).position === 'absolute') return false
        const ls = getComputedStyle(li)
        return em.offsetWidth > (w[i] ?? 0) - parseFloat(ls.paddingLeft) - parseFloat(ls.paddingRight) + 0.5
      })
    let fit: { l: string; r: string; p: string; p0: string; pad: string } | null = null
    let current = false
    // the track from the first stop's middle to the last's through the columns w, and where the current stop and the
    // one before it sit along it
    const ci = stops.findIndex((li) => li.getAttribute('aria-current') === 'step')
    const along = (w: readonly number[], left: number, pad: string) => {
      const mid = w.map((x, i) => left + w.slice(0, i).reduce((m, n) => m + n, 0) + x / 2)
      const a = mid[0]!
      const span = mid[mid.length - 1]! - a
      const at = (i: number) => (span > 0 ? (mid[i]! - a) / span : 0)
      return { l: `${a.toFixed(1)}px`, r: `${(rail.clientWidth - a - span).toFixed(1)}px`, p: (ci > 0 ? at(ci) : 0).toFixed(3), p0: (ci > 1 ? at(ci - 1) : 0).toFixed(3), pad }
    }
    if (stops.length > 1 && wide(cols())) {
      rail.dataset.fit = ''
      const cs = getComputedStyle(rail)
      const pl = parseFloat(cs.paddingLeft)
      const room = rail.clientWidth - pl - parseFloat(cs.paddingRight)
      let w = cols()
      const sum = w.reduce((x, y) => x + y, 0)
      // the words need more than the room inside the rail's side padding but no more than the rail: the padding gives
      // way evenly, so no label runs past the screen's edge (8 stops at 375 wide: 368 px of words, 359 px of room)
      let pad = ''
      if (sum > room + 0.5 && sum <= rail.clientWidth) {
        pad = `${((rail.clientWidth - sum) / 2).toFixed(1)}px`
        rail.style.paddingLeft = pad
        rail.style.paddingRight = pad
        w = cols()
      }
      if (sum <= rail.clientWidth + 0.5 && !wide(w)) fit = along(w, pad ? parseFloat(pad) : pl, pad)
      else {
        // fix12: the words don't fit side by side even in word columns. The rail keeps its even columns and its side
        // padding, and only the current stop's label shows (mo.css, fix12); the track still runs from the first stop's
        // middle to the last's, read from those columns
        rail.style.removeProperty('padding-left')
        rail.style.removeProperty('padding-right')
        rail.dataset.fit = 'current'
        current = true
        fit = along(cols(), pl, '')
        // the current label sits under its stop, or at the rail's end where centered it would run past the rail's
        // padding (offsets, which the rail's inflate film does not scale)
        const li = stops[ci]
        const em = li?.querySelector<HTMLElement>('.mb-rail-label')
        if (li && em) {
          const x = li.offsetLeft + em.offsetLeft
          if (x < pl - 0.5) li.dataset.end = 'start'
          else if (x + em.offsetWidth > rail.clientWidth - parseFloat(cs.paddingRight) + 0.5) li.dataset.end = 'end'
        }
      }
    }
    const key = fit ? `${current ? 'current ' : ''}${fit.l} ${fit.r} ${fit.p} ${fit.p0} ${fit.pad}` : undefined
    if (key === undefined) {
      delete rail.dataset.fit
      rail.style.removeProperty('padding-left')
      rail.style.removeProperty('padding-right')
    } else rail.dataset.fit = key
    if (key === before) continue
    if (fit) {
      rail.style.setProperty('--mo-rail-l', fit.l)
      rail.style.setProperty('--mo-rail-r', fit.r)
    } else {
      rail.style.removeProperty('--mo-rail-l')
      rail.style.removeProperty('--mo-rail-r')
    }
    if (fill) {
      fill.style.setProperty('--mo-p', fit ? fit.p : fill.dataset.p || '0')
      fill.style.setProperty('--mo-p0', fit ? fit.p0 : fill.dataset.p0 || '0')
      restart(fill)
    }
  }
}
/** The fill's one film (M7) starts again from its new first frame, read from the values just written. */
function restart(el: HTMLElement) {
  el.style.animation = 'none'
  void el.offsetWidth
  el.style.removeProperty('animation')
}
/** A phone whose rail sits inside the head as the current step's name with the other steps as dots: from G4 to G6 at
 *  every phone height (steps-g4-g7.md §2.2 rule 8), and under 600 px tall from G1 to G3 too (DESIGN-SPEC §6.1 rule 5;
 *  W6-L05 and design blocker 2: at 320x568 a six or seven step rail wrapped to three rows under the head and filled the
 *  panel, so G3's Next and G1a's count stepper sat under it). G7 keeps its own rail row. */
function railInHead(s: State): boolean {
  if (deskMode || !s.step) return false
  const g = A.groupOf(s.step)
  return ['G4', 'G5', 'G6'].includes(g) || (shortPhone && ['G1', 'G2', 'G3c', 'G3'].includes(g))
}
const O2 = (() => {
  const p = parseMoKey('o2')
  if (!p.ok) throw new Error('o2')
  return p.s
})()
/** The flat Lewis drawing of O2 (kit lewisFigure, the Lewis module's own style): O=O with 2 lone pairs on each oxygen
 *  (steps-g4-g7.md §8.1; the §5.0 box in G5 on O2 after the prediction). */
function lewisBox(where: 'pr' | 'g5', said = ''): string {
  return `<div class="mo-lewis mo-piece" data-k="lewis-${where}" data-where="${where}" data-kv="${where}|${said}"><span class="mo-lewis-pic" role="img" aria-label="${t('w.pr-lewis.aria')}">${LEWIS_O2}</span>${said ? `<span class="mo-lewis-said">${say(said)}</span>` : ''}</div>`
}
/** O2's Lewis drawing, with H7's six pair marks (5.0: an ink2 bracket per electron pair; shown only once H7 has played,
 *  by data-h7 on the box): one on the outer side of each lone pair, one above the top bond line and one below the bottom. */
const LEWIS_O2 = (() => {
  const d = { center: 'O' as const, centerR: 16, lone: 4, fc: 0, outer: [{ el: 'O' as const, r: 16, order: 2, lone: 4, fc: 0 }], charge: '' }
  const svg = lewisFigure({ drawings: [d], mark: 'none', resonance: false }).replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
  const dots = [...svg.matchAll(/<circle class="mb-pic-dot" cx="([-\d.]+)" cy="([-\d.]+)"/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) }))
  const lines = [...svg.matchAll(/<line class="mb-pic-bond" x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)].map((m) => ({ x1: Number(m[1]), y: Number(m[2]), x2: Number(m[3]) }))
  const marks: string[] = []
  // a lone pair: a bracket 4 px out from the pair, away from its atom (atoms at x 0 and 58 in the drawing's group)
  for (let i = 0; i + 1 < dots.length; i += 2) {
    const a = dots[i]!
    const b = dots[i + 1]!
    const mx = (a.x + b.x) / 2
    const my = (a.y + b.y) / 2
    const atom = mx > 29 ? 58 : 0
    const len = Math.hypot(mx - atom, my) || 1
    const ux = (mx - atom) / len
    const uy = my / len
    const off = 5
    const half = Math.hypot(b.x - a.x, b.y - a.y) / 2 + 4.5
    const tx = -uy
    const ty = ux
    const cx = mx + ux * off
    const cy = my + uy * off
    const p = (k: number, o: number) => `${(cx + tx * k - ux * o).toFixed(1)} ${(cy + ty * k - uy * o).toFixed(1)}`
    marks.push(`<path class="mo-h7-br" style="--i:${marks.length}" d="M${p(-half, 3)}L${p(-half, 0)}L${p(half, 0)}L${p(half, 3)}"/>`)
  }
  // the two bond pairs: a bracket above the top line and one below the bottom line, set 17 units out (10 px or more at
  // the phone's 40 px drawing) with their ticks pointing away, so a mark never reads as a third bond line (PM item 5)
  const sorted = [...lines].sort((a, b) => a.y - b.y)
  sorted.forEach((l, i) => {
    const y = i === 0 ? l.y - 17 : l.y + 17
    const tick = i === 0 ? -3 : 3
    marks.push(`<path class="mo-h7-br" style="--i:${marks.length}" d="M${l.x1 + 2} ${y + tick}L${l.x1 + 2} ${y}L${l.x2 - 2} ${y}L${l.x2 - 2} ${y + tick}"/>`)
  })
  return svg.replace(/<\/g><\/svg>$/, `<g class="mo-h7-brs">${marks.join('')}</g></g></svg>`)
})()
/** PR-O2-LEWIS's rail: O2's step groups still to come, G1 first (steps-g4-g7.md §8.1). */
function railAhead(): string {
  const groups: (keyof typeof RAIL)[] = ['G1', 'G2', 'G3', 'G4', 'G5']
  return lewisRail(groups.map((g, i) => `<li class="mo-rail-dot" data-lw="" data-state="${i === 0 ? 'next' : 'todo'}" data-done="false"><span class="mb-rail-dot">${i + 1}</span><em class="mb-rail-label">${h(RAIL[g]!)}</em></li>`), 0)
}

/** The right line of a settled sub-step (steps-g1-g3.md §3.4, §4.5, §5.9; steps-g4-g7.md). */
function rightLine(s: State, step: SubStep, sp: MoSpecies): string {
  const z = slotsOf(sp)
  const sl = wordSlots(sp)
  const f = fill(sp)
  switch (step) {
    case 'G1a':
      return t('w.g1a.given', sl)
    case 'G1b':
      if (z.period === 1 && sp.atoms[0] === 'He' && sp.charge === 0) return t('w.g1b.right.p1')
      // any other period 1 molecule: the 1s diagram's line, never the 2s and 2p one (design r1; AGENTS R5)
      if (z.period === 1 && sp.charge === 0) return t('w.g1b.right.p1-neutral', sl)
      if (z.period === 1) {
        const k = Math.abs(sp.charge)
        const line = t('w.g1b.right.p1-ion', { ...sl, 'adds k more / takes k away': sp.charge < 0 ? `adds ${k} more` : `takes ${k} away` }).replace(/ \(n = 1:.*$/, '')
        return Number(z.n) === 1 ? line.replace(/\b1 electrons\b/, '1 electron') : line
      }
      if (sp.charge < 0) return t('w.g1b.right.anion', sl)
      if (sp.charge > 0) return t('w.g1b.right.cation', sl)
      return (s.member ?? 0) === 0 && !s.queue.length ? t('w.g1b.right', sl) : t('w.g1b.right.short', sl)
    case 'G2': {
      if (A.stepMode(s, 'G2') === 'filled') {
        if (z.period === 1) return t('w.g2.filled.p1')
        if (s.lesson === 'L7') return t('w.l7.g2.filled')
        if (s.lesson === 'L8') return t('w.l8.g2.filled', sl)
      }
      // W6-E (code review 7): a hydrogen atom has one electron, so H2 and its ions take the draft's H line
      if (z.period === 1) return sp.atoms[0] === 'H' ? t('w.g2.right.p1.h', sl) : t('w.g2.right.p1', sl).replace(/ \(H: ".*$/, '')
      if (valenceElectrons(sp) <= 4) return t('w.g2.right.small', sl)
      if (sp.atoms[0] === 'C' && sp.charge !== 0) return t('w.g2.right.c-ion', sl)
      if (sp.charge !== 0) return t(f.order === 'mixed' ? 'w.g2.right.ion-mixed' : 'w.g2.right.ion-o', sl)
      return t(f.order === 'mixed' ? 'w.g2.right.mixed' : 'w.g2.right.o', sl)
    }
    case 'G3':
      if (A.stepMode(s, 'G3') === 'filled') return t('w.g3.filled', sl)
      // M-RIGHT: one electron (H2^+) has its own line ("All 1 of ..." read wrong; design gate r1)
      if (z.period === 1 && f.electrons === 1) return t('w.right.g3.p1-one', sl)
      if (z.period === 1) return f.tally.length === 1 ? t('w.g3.right.p1-one', sl).replace(/ \(n = 1:.*$/, '') : t('w.g3.right.p1', { ...sl, a: f.tally[0]!.n, b: f.tally[1]?.n ?? 0 })
      return t('w.g3.right', sl)
    case 'G3c.dir': {
      const ch = A.changesOf(s)!
      const c = ch[0]!
      const orb = levelText(c.level)
      if (ch.length === 2 && c.delta === 1 && c.level === 'pi2p-star') return t('w.g3c.right.add-anti.two')
      const key = c.delta < 0 ? (c.level.endsWith('-star') ? 'w.g3c.right.rm-anti' : 'w.g3c.right.rm-bond') : c.level.endsWith('-star') ? 'w.g3c.right.add-anti' : 'w.g3c.right.add-bond'
      return t(key, { orb })
    }
    case 'G4.2':
      return t('w.check.counts', { B: f.bonding, A: f.antibonding })
    case 'G4.3': {
      const calc = t('w.g4-3.right.calc', { b: f.bonding, a: f.antibonding, bo: boText(f.bondOrder) })
      if (f.bondOrder === 0) return calc
      if (f.bondOrder === 0.5) return `${calc} ${t('w.g4-3.right.half')}`
      if (Number.isInteger(f.bondOrder)) return `${calc} ${t('w.g4-3.right.whole', { kind: ['single', 'double', 'triple'][f.bondOrder - 1] ?? 'single', X: z.X })}`
      return `${calc} ${t('w.g4-3.right.frac', { bo: boText(f.bondOrder), lo: ['single', 'double', 'triple'][Math.floor(f.bondOrder) - 1] ?? 'single', hi: ['single', 'double', 'triple'][Math.floor(f.bondOrder)] ?? 'triple' })}`
    }
    case 'G4.4':
      return `${t('w.g4-4.right', { S: z.S, a: f.antibonding, b: f.bonding })}`
    case 'G5.1': {
      const single = f.tally.filter((x) => x.n > 0)
      if (f.unpaired === 0) return t('w.g5-1.right.zero', sl)
      const lv = levelsOf(f.order).find((l) => l.orbitals.some((k) => (f.fill[k]?.length ?? 0) === 1))!
      void single
      return f.unpaired === 1 ? t('w.g5-1.right.one', { S: z.S, orb: levelText(lv.level) }) : t('w.g5-1.right.pair', { S: z.S, orb: levelText(lv.level) })
    }
    case 'G5.2':
      if (s.lesson === 'L10' && sp.atoms[0] === 'O' && sp.charge === 0) return t('w.g5-2.right.o2-l10')
      // M-SRC: the row by unpaired count and bond order (flow.ts g52RightId; SOURCES-2026-11-30 §Q36)
      return t(g52RightId(sp), { ...sl, u: f.unpaired })
    case 'G6':
      return t(z.period === 1 ? 'w.g6.right.p1' : 'w.g6.right', { config: f.config.map((x) => `(${levelText(x.level)})^${x.count}`).join(''), S: z.S, n: z.n })
    case 'G7.1': {
      const list = A.seriesOf(s)!
      const g = rank(list, 'bond-order').groups
      const name = (k: string) => formula(list.find((x) => moKey(x) === k)!)
      const boOf = (k: string) => boText(fill(list.find((x) => moKey(x) === k)!).bondOrder)
      if (g.length === 2 && g[1]!.length === 2) return t('w.g7-1.right.tie', { S1: name(g[0]![0]!), bo1: boOf(g[0]![0]!), S2: name(g[1]![0]!), S3: name(g[1]![1]!), bo2: boOf(g[1]![0]!) })
      const flat = g.flat()
      if (flat.length === 3) return t('w.g7-1.right', { S1: name(flat[0]!), bo1: boOf(flat[0]!), S2: name(flat[1]!), bo2: boOf(flat[1]!), S3: name(flat[2]!), bo3: boOf(flat[2]!) })
      return flat.map((k) => `${name(k)} ${boOf(k)}`).join(', ')
    }
    default:
      return ''
  }
}

// ---- M-RIGHT (Sam 2026-11-30): every right answer gets a line saying why it is right, built from what the answer is
// made of, never praise. `rightWhy` is the line a right answer shows: the step's (`rightLine`, the reviewed rows), or
// for an ask that had none, the M-RIGHT rows of words.ts; `part` names one part of a step judged part by part (a G4.1
// level, 'levels' for G5's level counts, 'e1'/'e2' for a G3c electron, a G7.2 question). tests/mo-words.test.ts runs it
// over every lesson, phase, species and sub-step.
const listOf = (xs: string[]): string => (xs.length <= 1 ? (xs[0] ?? '') : xs.length === 2 ? t('w.list.pair', { a: xs[0]!, b: xs[1]! }) : t('w.list.pair', { a: xs.slice(0, -1).join(', '), b: xs[xs.length - 1]! }))
export function rightWhy(s: State, step: SubStep, part?: string): string {
  const sp = A.speciesOf(s)
  if (step === 'G7.2') {
    const list = A.seriesOf(s)
    const p = (part ?? Object.keys(s.answers['G7.2']?.parts ?? {}).pop() ?? A.g72Parts(list ?? [])[0]) as string
    return list ? g72Right(list, p) : ''
  }
  if (step === 'G7.1') return sp || A.seriesOf(s) ? rightLine(s, step, sp ?? A.seriesOf(s)![0]!) : ''
  if (!sp) return ''
  const f = fill(sp)
  const z = slotsOf(sp)
  switch (step) {
    case 'G1a':
      // how many valence electrons one atom brings: the atom's own count, by subshell (the reviewed F0-4 rows)
      return t(`w.f0-4.right.${sp.atoms[0]}`)
    case 'G4.1': {
      const rec = s.answers['G4.1']
      // W6-L41: the step's own line, once the sort is done, is the rule; a level's line (asked with its part) is kept
      // for the answer try's reason and the word sweeps, never shown while other levels are still to sort
      if (part === undefined && A.settled(rec)) return t('w.right.g4-1.done')
      const level = (part ?? Object.keys(rec?.parts ?? {}).filter((k) => rec?.parts?.[k]?.right).pop() ?? f.tally.find((x) => x.n > 0)?.level) as LevelId | undefined
      if (!level) return ''
      return t(level.endsWith('-star') ? 'w.right.g4-1.anti' : 'w.right.g4-1.bond', { orb: levelText(level) })
    }
    case 'G4.2': {
      const names = (anti: boolean) => f.tally.filter((x) => x.n > 0 && x.level.endsWith('-star') === anti).map((x) => levelText(x.level))
      const sl = { S: z.S, bonding: words.plural(f.bonding, 'bonding electron'), antibonding: words.plural(f.antibonding, 'antibonding electron'), bond: listOf(names(false)), anti: listOf(names(true)) }
      return t(f.antibonding ? 'w.right.g4-2' : 'w.right.g4-2.none', sl)
    }
    case 'G5.1':
      if (part === 'levels') {
        const list = f.config.map((x) => `${x.count} in ${levelText(x.level)}`)
        return t('w.right.g5-1.levels', { S: z.S, electrons: words.plural(f.electrons, z.period === 1 ? 'electron' : 'valence electron'), list: listOf(list) })
      }
      return rightLine(s, step, sp)
    case 'G3c.move': {
      const ch = A.changesOf(s) ?? []
      const done = Object.keys(s.answers['G3c.move']?.parts ?? {}).filter((k) => s.answers['G3c.move']?.parts?.[k]?.right)
      const i = part ? Number(part.slice(1)) - 1 : done.length ? Number(done[done.length - 1]!.slice(1)) - 1 : ch.length - 1
      const c = ch[Math.max(0, Math.min(ch.length - 1, i))]
      if (!c) return ''
      return t(c.delta < 0 ? 'w.right.g3c.rm' : 'w.right.g3c.add', { orb: levelText(c.level), P: formula(c.from) })
    }
    default:
      return rightLine(s, step, sp)
  }
}
/** The newest right answer on the guided panel (its step, and the part a step judged part by part), so its why-line
 *  stays on screen until the student moves on, and `held`: the step whose moment is running. While it runs the panel
 *  leaves out what leads on (the foot's Next, the sub-steps after it) and the cue glows nothing (foundations/right.ts). */
/** PM-2026-12-08-mright-scope (Sam 2026-12-08 S1, "Yes, land it"), W6 RW1. Off: the guided panel on a phone runs as
 *  38e6daa (the PM file's fallback after B left rows red): no right-answer moment, the reviewed right line in place of
 *  the why-line, no pinned Next, no cue below, 38e6daa's scroll code. Desktop, the foundations screens, extras and
 *  practice keep M-RIGHT and D-0050. W6 turns it on or deletes the gated code (this file, ui/panel.ts). */
const GUIDED_PHONE_KEEP = false
let lastRight: { entry: string | null; step: string; part?: string } | null = null
/** G5.1's right answer, kept while G5.2 is on screen (its why-line stays until Next; see the phone rule in the steps). */
let g51Kept: { entry: string | null; step: string; part?: string } | null = null
let held: string | null = null
/** Resolves when the newest moment is over (S2's confetti and the foot wait for it). */
let momentDone: Promise<void> | null = null
/** The right answer `s` has that `before` had not: a sub-step settled right, or a part judged on its own (a G4.1 level,
 *  G5's level counts as 'levels', a G3c electron, a G7.2 question), or PR-O2-LEWIS's warm-up count. G4.2's two counts are
 *  one answer: a part of it right while the other is wrong is not a right answer. */
export function freshRight(s: State, before: State): { step: string; part?: string } | null {
  if (!s.lesson || s.entry !== before.entry || s.member !== before.member) return null
  // a student's answer changes one record: a change to several at once is a setup (a check's, a reopened entry)
  const changed = Object.keys({ ...s.answers, ...before.answers }).filter((k) => s.answers[k] !== before.answers[k])
  if (changed.length !== 1) return null
  let out: { step: string; part?: string } | null = null
  for (const step of [...SUB_STEPS, 'item:PR-O2-LEWIS']) {
    // a student answers the step on screen: answers written any other way (a check's setup, a reopened entry) are no
    // right answer of theirs
    if (step !== before.step && !(step === 'item:PR-O2-LEWIS' && s.entry === step)) continue
    const a = s.answers[step]
    const b = before.answers[step]
    if (!a || a === b) continue
    const parts = Object.entries(a.parts ?? {}).filter(([k, p]) => p.right && !b?.parts?.[k]?.right).map(([k]) => k)
    if (a.right && !b?.right) out = { step, part: step === 'G5.1' ? undefined : parts.pop() }
    // G5's level counts: one moment once every level is settled, so the line never lists a count still open
    else if (step === 'G5.1' && parts.length && A.levelsDone(s) && !A.levelsDone(before)) out = { step, part: 'levels' }
    // a part that turned right, even beside a part handed over before it (review M-RIGHT r1 minor 7)
    else if (parts.length && ['G4.1', 'G3c.move', 'G7.2'].includes(step)) out = { step, part: parts.pop() }
  }
  return out
}
/** The step whose phone panel unpins its head and rail for a why-line (fitRight), as `${entry}|${step}`. */
let roomy: string | null = null
const roomKey = (s: State) => `${s.entry}|${s.step}`
/** After a right answer's moment: the why-line `line` stays fully in view and `target` (the foot's Next, or the next
 *  control) comes in under it. When the two don't fit under a phone's pinned head and rail, those unpin for the step
 *  (`data-mo-roomy`, mo.css M-RIGHT). By layout boxes, as pieces may still be inflating. */
function fitRight(panel: HTMLElement, line: HTMLElement, target: HTMLElement | null, key: string) {
  const sc = panel.querySelector<HTMLElement>('.mo-scroll')
  if (!sc || !line.isConnected) return
  const edge = () => stickyEdge(sc) + (deskMode ? 0 : PIN_EDGE_PX)
  const view = Math.min(window.innerHeight, sc.getBoundingClientRect().bottom) - 8
  const tgt = target && sc.contains(target) ? target : null
  const span = (tgt ? Math.max(tgt.getBoundingClientRect().bottom, line.getBoundingClientRect().bottom) : line.getBoundingClientRect().bottom) - line.getBoundingClientRect().top
  if (!deskMode && span > view - edge() && roomy !== key) {
    roomy = key
    panel.dataset.moRoomy = '1'
  }
  fitIn(sc, line, tgt, edge())
  // the paint's snap to a piece boundary keeps it in view too (snapScroll's `keep`), or it would scroll it back out
  fitLead = tgt ? { key, el: tgt } : null
}
/** M-RIGHT: what leads on after the last why-line fitRight placed, for that step (`roomKey`). */
let fitLead: { key: string; el: HTMLElement } | null = null
// ---- end M-RIGHT

// ---------------------------------------------------------------------------------------------
// each sub-step's body

function bodyOf(s: State, step: SubStep, sp: MoSpecies, open: boolean): string {
  const sl = wordSlots(sp)
  const z = slotsOf(sp)
  const rec = s.answers[step]
  const settled = A.settled(rec)
  const mode = A.stepMode(s, step)
  const out: string[] = []
  // M-RIGHT: a right answer shows its why-line (rightWhy); a handed-over one keeps the step's line beside its card
  // (a step handed over whose newest part was right, a last G4.1 level or G3c electron, shows that part's why-line)
  const partRight = !!lastRight && lastRight.step === step && lastRight.entry === s.entry && !!lastRight.part && !!rec?.parts?.[lastRight.part]?.right
  // (GUIDED_PHONE_KEEP off: a phone's guided panel draws 38e6daa's reviewed right line, not the why-line)
  const whyNow = settled && (rec!.right || partRight) && (deskMode || GUIDED_PHONE_KEEP)
  // (W6-L41: G4.1's settled line is its rule line, never the last level's)
  const line = settled ? (whyNow ? rightWhy(s, step, lastRight?.step === step && step !== 'G4.1' ? lastRight.part : undefined) : rightLine(s, step, sp)) : ''
  const done = line ? (whyNow ? why(`right-${step}`, line) : good(`right-${step}`, line)) : ''
  switch (step) {
    case 'G1a': {
      if (mode === 'filled') return p('g1a-given', say(t('w.g1a.given', sl)), 'mo-given')
      out.push(p('g1a-q', say(t(sp.atoms[0] === 'He' ? 'w.g1a.prompt.p1' : 'w.g1a.prompt', sl))))
      const d = draftOf(s, 'G1a')
      const n = d?.kind === 'atoms' ? (d.counts[sp.atoms[0]] ?? 0) : 0
      if (settled) out.push(p('g1a-row', `<span class="mo-stepper-l">${lbl(t('w.g1a.row', sl))}</span> <b>${rec!.right || rec!.given ? z.v : ''}</b> ${ICON.check}`, 'mo-row-done'))
      else out.push(stepper(sp.atoms[0], String(n), lbl(t('w.g1a.row', sl)), t('w.g1a.aria-minus', sl), t('w.g1a.aria-plus', sl)), piece('g1a-btn', btn('check', h('w.g1a.btn'), 'check')))
      break
    }
    case 'G1b': {
      out.push(p('g1b-q', say(t(sp.charge === 0 ? 'w.g1b.prompt' : 'w.g1b.prompt.ion', sl))))
      if (!settled) {
        const d = draftOf(s, 'G1b')
        const v = d?.kind === 'number' && Number.isFinite(d.value) ? String(d.value) : ''
        out.push(piece('g1b-in', `<input class="mo-num" type="text" inputmode="numeric" maxlength="2" data-act="type" data-id="total" data-cue="stepper:total" value="${v}" aria-label="${t(sp.charge === 0 ? 'w.g1b.prompt' : 'w.g1b.prompt.ion', sl)}">`), piece('g1b-btn', btn('check', h('w.g1b.btn'), 'check')))
      } else out.push(p('g1b-pop', say(t('w.g1b.pop', sl)), 'mo-pop'))
      break
    }
    case 'G2': {
      if (mode === 'filled') return good('g2-filled', rightLine(s, 'G2', sp))
      out.push(p('g2-q', say(t('w.g2.prompt', sl))))
      if (!settled) out.push(howRich([{ gesture: 'tap', text: t('w.g2.howto', sl) }]))
      const two = A.shortForm(s)
      const orders = two ? ['1s', 'mixed'] : ['1s', 'mixed', 'unmixed']
      const faded = mode === 'faded'
      const wrong = s.lastWrong.G2?.kind === 'choice' ? s.lastWrong.G2.value : null
      if (!two) {
        // the three pictures are M-DIAG's mini boards (diagram/mini.ts), sized to the panel row's width
        const state: Partial<Record<MoOrder, PickState>> = {}
        for (const o of orders as MoOrder[]) state[o] = settled ? (o === fill(sp).order ? 'right' : 'dim') : wrong === o ? 'wrong' : 'idle'
        out.push(`<div class="mo-piece" data-k="g2-picks">${miniPicks(words, { phone: rowWidth < 600, faded, state, row: rowWidth })}</div>`)
        if (settled && s.lesson === 'L9' && z.period === 2) out.push(p('g2-spmix', say(t('w.g2.spmix')), 'mo-note'))
        break
      }
      // the two-way form on 4 or fewer valence electrons (MO-PLAN I-12): the 1s picture and a period 2 picture
      const picks = orders.map((o) => {
        const state = settled && o === z.order.replace(/.*/, fill(sp).order) ? 'right' : wrong === o && !settled ? 'wrong' : ''
        const aria = two && o !== '1s' ? t('w.g2.aria.p2') : t(o === '1s' ? 'w.g2.aria.p1' : o === 'mixed' ? 'w.g2.aria.mixed' : 'w.g2.aria.o')
        const range = faded ? `<em>${h(o === '1s' ? 'w.g2.range.p1' : o === 'mixed' ? 'w.g2.range.mixed' : 'w.g2.range.o')}</em>` : ''
        return `<button type="button" class="mo-pick" role="radio" aria-checked="${state === 'right'}" data-act="pick" data-v="${o}" data-cue="choice:${o}" data-state="${state}" aria-label="${aria}" ${settled ? 'disabled' : ''}>${mini(o as 'mixed')}${range}</button>`
      })
      out.push(`<div class="mo-picks mo-piece" role="radiogroup" data-k="g2-picks" aria-label="${t('w.g2.prompt', sl)}">${picks.join('')}</div>`)
      if (settled && s.lesson === 'L9' && !A.shortForm(s) && z.period === 2) out.push(p('g2-spmix', say(t('w.g2.spmix')), 'mo-note'))
      break
    }
    case 'G3c.move': {
      const ch = A.changesOf(s)!
      const P = formula(A.parentOf(s)!)
      if (A.worked(s)) break
      out.push(p('g3c-q', say(t(ch[0]!.delta < 0 ? (ch.length > 1 ? 'w.g3c.prompt.remove2' : s.lesson === 'L12' && mode === 'faded' ? 'w.g3c.prompt.faded' : 'w.g3c.prompt.remove') : ch.length > 1 ? 'w.g3c.prompt.add2' : 'w.g3c.prompt.add', { S: z.S, P }))))
      // M-MAP (lead 2026-11-29), seam 8: a probe shows no Hint (ladder §5 item 3)
      if (!settled && probeStatus().hints) out.push(piece('g3c-hint', btn('hint', h('w.g47.btn.hint'), null, '', 'mb-btn mb-btn-quiet')))
      break
    }
    case 'G3c.dir': {
      out.push(p('g3c-dir-q', say(t('w.g3c.dir.q'))))
      out.push(choices(s, 'G3c.dir', [['up', 'w.g3c.dir.up'], ['down', 'w.g3c.dir.down'], ['same', 'w.g3c.dir.same']], settled))
      break
    }
    case 'G3': {
      if (mode === 'filled') return good('g3-filled', rightLine(s, 'G3', sp))
      if (A.worked(s)) break
      out.push(p('g3-q', say(t('w.g3.prompt', sl))))
      const how: HowTo[] = [{ gesture: 'drag', text: t('w.g3.howto.drag') }, { gesture: 'drag', text: t('w.g3.howto.off') }]
      if (!settled) out.push(howRich(how))
      if (!settled) {
        // M-MAP (lead 2026-11-29), seam 8: a probe shows no Hint (ladder §5 item 3)
        if (probeStatus().hints) out.push(piece('g3-hint', btn('hint', h('w.g47.btn.hint'), null, '', 'mb-btn mb-btn-quiet')))
        const used = s.hints.G3 ?? 0
        const k = A.hintOrbital(s)
        if (used === 1) out.push(p('g3-h1', say(t('w.g3.hint1')), 'mo-hint'))
        if (used >= 2 && k) out.push(p('g3-h2', say(t('w.g3.hint2.one', { orb: levelText(k.replace(/-[yz]$/, '') as LevelId) })), 'mo-hint'))
      }
      break
    }
    case 'G4.1': {
      if (mode === 'filled') return ''
      out.push(p('g41-q', say(t('w.g4-1.prompt'))))
      // the count boxes sit in the dock on desktop and in the seam row at the top of the panel on a phone (§4.1); a
      // phone's boxes show title and total only, so the levels sorted so far are a list row in the panel (§2.9 call 7).
      // W6 GD6: the row comes right under the question, above the how-to lines, so it is not below the fold
      if (!deskMode) out.push(g41List(s, sp))
      if (!settled) out.push(howRich(deskMode ? [{ gesture: 'drag', text: t('w.g4-1.howto') }] : [{ gesture: 'drag', text: t('w.g4-1.howto-phone') }, { gesture: 'tap', text: t('w.g4-1.howto-phone.more') }]))
      break
    }
    case 'G4.2': {
      if (mode === 'filled') return ''
      out.push(p('g42-q', say(t('w.g4-2.prompt'))))
      if (!settled) out.push(howRich([{ gesture: 'tap', text: t('w.g4-2.howto') }]))
      const d = draftOf(s, 'G4.2')
      // a stepper not set yet reads "?" (review w4b-mguided-code M3): 0 is an answer on some species
      const nb = d?.kind === 'tallies' && d.bonding !== null ? String(d.bonding) : t('w.check.masked')
      const na = d?.kind === 'tallies' && d.antibonding !== null ? String(d.antibonding) : t('w.check.masked')
      if (!settled) {
        out.push(stepper('bonding', nb, h('w.g4-1.box.bond'), t('w.g4-2.aria.minus.bond'), t('w.g4-2.aria.plus.bond')))
        out.push(stepper('antibonding', na, h('w.g4-1.box.anti'), t('w.g4-2.aria.minus.anti'), t('w.g4-2.aria.plus.anti')))
        out.push(piece('g42-btn', btn('check', h('w.g4-2.btn.check'), 'check')))
      }
      break
    }
    case 'G4.3': {
      out.push(p('g43-q', say(t('w.g4-3.prompt', sl))))
      if (A.phaseOfState(s) === 'faded' || mode === 'faded') out.push(p('g43-f', say(t('w.g4-3.formula')), 'mo-note'))
      if (!settled) {
        const d = draftOf(s, 'G4.3')
        const v = d?.kind === 'number' && Number.isFinite(d.value) ? boText(d.value) : t('w.check.masked')
        out.push(stepper('bond-order', v, h('w.g4.check.bo-phone'), t('w.g4-3.aria.minus'), t('w.g4-3.aria.plus'), 0.5))
        out.push(piece('g43-btn', btn('check', h('w.g4-3.btn.check'), 'check')))
      }
      break
    }
    case 'G4.4': {
      out.push(p('g44-lead', say(t('w.g4-4.lead-in', { b: fill(sp).bonding, a: fill(sp).antibonding }))))
      out.push(p('g44-q', say(t(sp.charge === 0 ? 'w.g4-4.prompt' : 'w.g4-4.prompt.ion', sl))))
      out.push(choices(s, 'G4.4', [['yes', 'w.g4-4.btn.yes'], ['no', 'w.g4-4.btn.no']], settled))
      if (rec?.given) out.push(p('g44-ans', say(t('w.g4-4.answer', sl))))
      break
    }
    case 'G5.1': {
      if (A.worked(s)) break
      if (mode === 'faded') {
        const f = fill(sp)
        const levels = f.tally.filter((x) => x.n > 0).map((x) => x.level)
        const d = draftOf(s, 'G5.1')
        out.push(p('g51f-q', say(t('w.g5-1.faded.count', sl))))
        const levelsDone = A.levelsDone(s)
        if (!settled) {
          for (const l of levels) {
            // right, or handed over on its third miss (review w4b-mguided-code M5)
            const right = rec?.parts?.[l]?.right || (rec?.parts?.[l]?.tries ?? 0) >= 3
            const v = right ? fill(sp).tally.find((x) => x.level === l)!.n : d?.kind === 'levels' && d.counts[l] !== undefined ? d.counts[l] : t('w.check.masked')
            out.push(p(`g51f-${l}`, lbl(t('w.g5-1.faded.level', { orb: levelText(l) })), 'mo-small'))
            out.push(right ? p(`g51f-v-${l}`, `<b>${v}</b> ${ICON.check}`, 'mo-row-done') : stepper(l, String(v), lbl(levelText(l)), t('w.g4-3.aria.minus'), t('w.g4-3.aria.plus')))
          }
          // M-RIGHT: the level counts' why-line sits under the level rows it answers, and the unpaired count arrives
          // under it once the moment is over (design gate r1)
          if (levelsDone && lastRight?.step === 'G5.1' && lastRight.part === 'levels' && lastRight.entry === s.entry) out.push(why('right-G5.1-levels', rightWhy(s, 'G5.1', 'levels')))
          if (levelsDone && held !== 'G5.1') {
            const u = d?.kind === 'number' && Number.isFinite(d.value) ? d.value : t('w.check.masked')
            out.push(stepper('unpaired', String(u), h('w.g5.check.unpaired-phone'), t('w.g4-3.aria.minus'), t('w.g4-3.aria.plus')))
          }
          if (held !== 'G5.1') out.push(piece('g51f-btn', btn('check', h('w.g5-1.faded.btn'), 'check')))
        }
        break
      }
      out.push(p('g51-q', say(t('w.g5-1.prompt'))))
      // after a wrong Check the line says what to change (M-PLAYFIX, M-0039)
      if (!settled) out.push(howRich([{ gesture: 'tap', text: s.lastWrong['G5.1']?.kind === 'marks' ? t('w.g5-1.howto.fix', { btn: t('w.g5-1.btn.check') }) : t('w.g5-1.howto') }]))
      if (!settled) out.push(piece('g51-btn', btn('check', h('w.g5-1.btn.check'), 'check')))
      break
    }
    case 'G5.2': {
      if (A.worked(s)) break
      out.push(p('g52-q', say(t('w.g5-2.prompt', sl))))
      // a phone: once answered, the two choices leave and the right line takes their place (design r2; PM item 9)
      if (!settled || deskMode) out.push(choices(s, 'G5.2', [['paramagnetic', 'w.g5-2.btn.para'], ['diamagnetic', 'w.g5-2.btn.dia']], settled))
      if (rec?.given) out.push(p('g52-ans', say(t(fill(sp).unpaired ? 'w.g5-2.answer.para' : 'w.g5-2.answer.dia', sl))))
      break
    }
    case 'G6': {
      if (A.worked(s)) break
      out.push(p('g6-q', say(t('w.g6.prompt', sl))))
      if (!settled) out.push(howRich([{ gesture: 'tap', text: t('w.g6.howto.add') }, { gesture: 'tap', text: t('w.g6.howto.number') }]))
      if (!settled) out.push(configWell(s, sp, mode))
      break
    }
    case 'G7.1': {
      if (A.worked(s)) break
      const list = A.seriesOf(s)!
      out.push(p('g71-q', say(t('w.g7-1.prompt', { list: list.map(formula).join(', ') }))))
      if (!settled) out.push(howRich([{ gesture: 'drag', text: t('w.g7-1.howto.drag') }, { gesture: 'tap', text: t('w.g7-1.howto.tap') }]))
      out.push(railCards(s, list, settled), `<p class="mo-sr mo-piece" data-k="g71-live" aria-live="polite">${esc(g71Said)}</p>`)
      if (!settled) out.push(piece('g71-btn', btn('check', h('w.g7-1.btn.check'), 'check')))
      break
    }
    case 'G7.2': {
      const list = A.seriesOf(s)!
      const part = A.g72Part(s)
      const asked = A.g72Parts(list)
      for (const x of asked) {
        const pr = rec?.parts?.[x]
        // W6 F1: on a mixed-element series the question asks for the bond order's prediction
        const qid = A.g72Mixed(list) && (x === 'b' || x === 'c') ? (`w.g7-2.q.${x}.mix` as const) : `w.g7-2.q.${x}`
        if (x === part) {
          // M-RIGHT: the question after a right pick arrives once its moment is over
          if (held === 'G7.2') break
          out.push(p(`g72-q-${x}`, say(t(qid))))
          out.push(`<div class="mo-cards mo-piece" data-k="g72-${x}" data-kv="${list.map(moKey).join(',')}">${list.map((m) => `<button type="button" class="mo-card" data-act="pick" data-v="${moKey(m)}" data-cue="card:${moKey(m)}" aria-label="${t('w.g7-1.aria.card', { S: formula(m), bo: boText(fill(m).bondOrder) })}">${cardInner(m, true)}</button>`).join('')}</div>`)
          break
        }
        if (pr) out.push(pr.right ? why(`g72-r-${x}`, g72Right(list, x)) : good(`g72-r-${x}`, g72Right(list, x)))
      }
      // W6 F2: a mixed-element series' summary claims no length, and its strength is the bond order's prediction
      if (!part && rec) out.push(p('g72-sum', say(t(A.g72Mixed(list) ? 'w.g7-2.summary.mix' : 'w.g7-2.summary', { top: formula(list.find((m) => moKey(m) === rank(list, 'bond-order').groups[0]![0])!) }))))
      break
    }
  }
  // on O2 after PR-O2-LEWIS, H7 runs in place of G5.1's S1: its right line never shows (§5.1; PM item 2)
  // M-RIGHT: G1a's right answer gets its line too (its handed-over form keeps the row alone)
  if (open && settled && !['G1a', 'G2', 'G4.4', 'G5.2', 'G7.2'].includes(step) && !(step === 'G5.1' && h7Done(s))) out.push(done)
  else if (open && settled && (step === 'G2' || step === 'G4.4' || step === 'G5.2' || (step === 'G1a' && rec!.right))) out.push(done)
  // M-RIGHT: a part judged on its own while the step is still open (a G4.1 level, G5's level counts, a G3c electron)
  // (W6-L41: not G4.1, whose level line would hand over the rest of the sort)
  else if (open && !settled && step !== 'G7.2' && step !== 'G4.1' && !(step === 'G5.1' && lastRight?.part === 'levels') && lastRight?.step === step && lastRight.part && lastRight.entry === s.entry) out.push(why(`right-${step}-${lastRight.part}`, rightWhy(s, step, lastRight.part)))
  if (open && !settled) out.push(coachFor(s, step))
  else if (open && settled && rec && !rec.right) out.push(coachFor({ ...s, answers: { ...s.answers, [step]: { ...rec, right: false } } }, step))
  return out.join('')
}

function g72Right(list: readonly MoSpecies[], part: string): string {
  const best = rank(list, part === 'c' ? 'stability' : part === 'd' || part === 'd0' ? 'bond-length' : 'bond-strength').groups[0]!
  const S = formula(list.find((m) => moKey(m) === best[0])!)
  const bo = boText(fill(list.find((m) => moKey(m) === best[0])!).bondOrder)
  // a tie for the longest bond names both (w.g7-2.right.d.tie)
  if ((part === 'd' || part === 'd0') && best.length === 2) return t('w.g7-2.right.d.tie', { S2: S, S3: formula(list.find((m) => moKey(m) === best[1])!), bo })
  // W6 F1: a mixed-element series states the bond order's prediction
  if (A.g72Mixed(list) && (part === 'b' || part === 'c')) return t(`w.g7-2.right.${part}.mix`, { S, bo })
  return t(`w.g7-2.right.${part}`, { S, bo })
}

/** A choice row (two or three answers), first-pick-final where the step says so. */
function choices(s: State, step: SubStep, opts: [string, string][], settled: boolean): string {
  const wrong = s.lastWrong[step]?.kind === 'choice' ? (s.lastWrong[step] as { value: string }).value : null
  const rec = s.answers[step]
  const picked = rec?.answer?.kind === 'choice' ? rec.answer.value : null
  return `<div class="mo-choices mo-piece" data-k="ch-${step}">${opts
    .map(([v, w], i) => `<button type="button" class="mb-btn mb-btn-soft mo-choice" data-act="pick" data-v="${v}" data-cue="choice:${v}" data-state="${settled && picked === v ? (rec!.right ? 'right' : 'wrong') : wrong === v ? 'wrong' : ''}" aria-keyshortcuts="${i + 1}" ${settled ? 'disabled' : ''}>${h(w)}</button>`)
    .join('')}</div>`
}

/** G4.1's two count boxes (steps-g4-g7.md §4.1): the drop targets, each listing how its count is built from the
 *  levels sorted into it. The totals stay "?" in the independent and review screens (G4.2 asks them). */
function countBoxes(s: State, sp: MoSpecies): string {
  const f = fill(sp)
  const sort = s.answers['G4.1']?.answer?.kind === 'sort' ? s.answers['G4.1'].answer.sort : {}
  const box = (kind: 'bonding' | 'antibonding') => {
    const levels = f.tally.filter((x) => x.n > 0 && sort[x.level] === kind)
    const rows = levels.map((x) => `<li>${lbl(t('w.g4-1.list', { orb: levelText(x.level), k: x.n }))}</li>`).join('')
    const total = A.stepMode(s, 'G4.1') === 'asked' ? t('w.check.masked') : String(levels.reduce((n, x) => n + x.n, 0))
    return `<button type="button" class="mo-countbox" data-box="${kind}" data-cue="box:${kind}" data-act="box" data-v="${kind}"><b>${h(kind === 'bonding' ? 'w.g4-1.box.bond' : 'w.g4-1.box.anti')}</b><span class="mo-countbox-n">${total}</span><ul>${rows}</ul></button>`
  }
  return `<div class="mo-countboxes mo-piece" data-k="g41-boxes">${box('bonding')}${box('antibonding')}</div>`
}

/** G4.1's list row on a phone: each box with the levels sorted into it so far. */
function g41List(s: State, sp: MoSpecies): string {
  const f = fill(sp)
  const sort = s.answers['G4.1']?.answer?.kind === 'sort' ? s.answers['G4.1'].answer.sort : {}
  const side = (kind: 'bonding' | 'antibonding') => {
    const rows = f.tally.filter((x) => x.n > 0 && sort[x.level] === kind).map((x) => lbl(t('w.g4-1.list', { orb: levelText(x.level), k: x.n })))
    return `<span><b>${h(kind === 'bonding' ? 'w.g4-1.box.bond' : 'w.g4-1.box.anti')}</b> ${rows.join(', ')}</span>`
  }
  return `<p class="mo-piece mo-g41-list" data-k="g41-list">${side('bonding')}${side('antibonding')}</p>`
}

// ---------------------------------------------------------------------------------------------
// M-GUIDED (lead 2026-11-28): the board input of G4.1 and G5.1, on M-DIAG's board through its report (no diagram/ change)

/** G5.1's target in an orbital (steps-g4-g7.md §5.1): with one electron the whole orbital; with two its left or right
 *  half by where the tap falls (`x` 0 to 1 across the orbital); none with no electron. */
export function spotAt(x: number, electrons: number): 'left' | 'right' | null {
  if (electrons <= 0) return null
  if (electrons === 1) return 'left'
  return x < 0.5 ? 'left' : 'right'
}
type Rect = { left: number; top: number; right: number; bottom: number }
/** G4.1's drop zone under a point (§4.1 Zones): each box plus 16 px on its outer sides, on a phone outward and down
 *  only (never up, so no zone reaches the board's bottom row); the two split at the middle of the gap; a copy already
 *  in a zone keeps it until it is 6 px past any of its edges (hysteresis at every edge). */
export function boxAt(p: { x: number; y: number }, bond: Rect, anti: Rect, current: 'bonding' | 'antibonding' | null, phone = false): 'bonding' | 'antibonding' | null {
  const PAD = 16
  const HYST = 6
  const split = (bond.right + anti.left) / 2
  const zone = (kind: 'bonding' | 'antibonding', extra: number): Rect => {
    const b = kind === 'bonding' ? bond : anti
    return {
      left: kind === 'bonding' ? b.left - PAD - extra : split - extra,
      right: kind === 'bonding' ? split + extra : b.right + PAD + extra,
      top: b.top - (phone ? 0 : PAD) - extra,
      bottom: b.bottom + PAD + extra,
    }
  }
  const inside = (r: Rect) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom
  if (current && inside(zone(current, HYST))) return current
  if (inside(zone('bonding', 0))) return 'bonding'
  if (inside(zone('antibonding', 0))) return 'antibonding'
  return null
}

/** H6 part 2's version (review r1 M1): 'O2+' is the film of a bond order that rises, 'N2+' of one that falls. */
export function h6Variant(s: State): 'O2+' | 'N2+' | null {
  const ch = A.changesOf(s)
  if (!ch) return null
  return ch[ch.length - 1]!.after > ch[0]!.before ? 'O2+' : 'N2+'
}
/** S1's bond haptic for a right answer, unless the shot it starts fires its own (review r1 M2; DS §4.10). M-RIGHT: no
 *  longer called (a right answer's haptic is its moment's success); kept for the rule's test until the lead retires it. */
export const s1Bond = (right: boolean, shotFeels: boolean): boolean => right && !shotFeels
/** Which of `count` choices the hand pokes, `ms` after it is free: each in turn with the same hold, from a start that
 *  changes by problem; one still place in Still (review r1 B4). */
/** The ms until the cue frame changes on its own, or undefined when nothing waits. The kit cue draws only on events
 *  in every tier (M-0032), so each timed change is named here: the glow's wait for its control's entrance, the
 *  hand's free time, the next poke of a group of choices (not in Still, where the hand holds still), and G5.1's move
 *  to Check 4000 ms after the glow began (steps-g4-g7.md §5.1). */
export function cueWait(o: { now: number; cueAt: number; enter: number; handFree: boolean; choices: number; g51Since: number | null; still: boolean }): number | undefined {
  const waits: number[] = []
  const since = o.now - o.cueAt
  if (since < o.enter) waits.push(o.enter - since + 1)
  if (o.handFree && since <= HAND_FREE_MS) waits.push(HAND_FREE_MS - since + 1)
  else if (o.handFree && o.choices > 1 && !o.still) waits.push(POKE_MS - ((since - HAND_FREE_MS) % POKE_MS) + 1)
  if (o.g51Since !== null && o.now - o.g51Since < G51_MOVE_MS) waits.push(G51_MOVE_MS - (o.now - o.g51Since) + 1)
  return waits.length ? Math.min(...waits) : undefined
}
/** G5.1's glow moves to Check this long after it began (§5.1). */
const G51_MOVE_MS = ms('g51ToCheck')
export function handIndex(count: number, entry: string, ms: number, still: boolean): number {
  const offset = hashOf(entry) % count
  return still ? offset : (offset + Math.floor(Math.max(0, ms) / POKE_MS)) % count
}
/** No hand in G7.2 (§7.2), during a prediction, or on a worked pick (MO7). */
export function handQuiet(s: State): boolean {
  return s.step === 'G7.2' || !!A.openPrediction(s) || (s.entry === 'item:PR-O2-LEWIS' && A.settled(s.answers['item:PR-O2-LEWIS'])) || (!!A.worked(s) && s.move >= (A.worked(s)?.lines.length ?? 0))
}
type Term = { level: string; count: number | null }
/** G6's tap on a tray chip (review r1 B3): any chip goes to the end of the configuration; a chip already there goes back. */
export function g6Edit(terms: readonly Term[], act: 'term', level: string): Term[] {
  void act
  const at = terms.findIndex((x) => x.level === level)
  return at >= 0 ? terms.filter((_, i) => i !== at) : [...terms, { level, count: null }]
}
/** The numbers a term's superscript row offers (§6.2): a σ level holds 1 or 2, a π level 1 to 4. */
export const supRange = (level: string): number[] => (level.startsWith('pi') ? [1, 2, 3, 4] : [1, 2])

/** G6's configuration well and tray (steps-g4-g7.md §6). Faded: the terms in order, the numbers open. */
/** The term whose superscript the number row sets (the panel's local choice; -1: the first one not set). */
let supAt = -1
function configWell(s: State, sp: MoSpecies, mode: A.StepMode): string {
  const f = fill(sp)
  const d = draftOf(s, 'G6')
  const terms = d?.kind === 'config' ? d.terms : mode === 'faded' ? f.config.map((x) => ({ level: x.level, count: null })) : []
  const chips = terms
    .map((x, i) => `<span class="mo-term" data-cue="chip:${i}">(${lbl(levelText(x.level as LevelId))})<button type="button" class="mo-sup" data-act="sup" data-i="${i}" data-cue="sup:${i}" aria-label="${x.count === null ? t('w.g6.aria.sup.masked', { orb: levelText(x.level as LevelId) }) : t('w.g6.aria.sup.set', { orb: levelText(x.level as LevelId), n: x.count })}">${x.count ?? '?'}</button></span>`)
    .join('')
  const written = terms.reduce((a, x) => a + (x.count ?? 0), 0)
  // the fixed tray of every label, 1s included (steps-g4-g7.md §6.2; review w4b-mguided-code B3); a chip in the configuration dims
  const used = new Set(terms.map((x) => x.level))
  const tray = mode === 'faded' ? '' : `<div class="mo-g6tray" data-k="g6-tray">${A.G6_TRAY.map((l) => `<button type="button" class="mo-g6trayl" data-act="term" data-v="${l}" aria-pressed="${used.has(l)}"${used.has(l) ? ' data-used="1"' : ''}>${used.has(l) && deskMode ? ICON.check : ''}${lbl(levelText(l))}</button>`).join('')}</div>`
  // the number row is open only for a term that is there (review pm-code B1: a stale index left the phone with no tray);
  // a set number opens it again, so it can change (land check M2)
  const supOpen = supAt >= 0 && !!terms[supAt]
  const supFor = (supOpen ? terms[supAt] : undefined) ?? terms.find((x) => x.count === null)
  const nums = `<div class="mo-nums" data-k="g6-nums">${(supFor ? supRange(supFor.level) : [1, 2, 3, 4]).map((n) => `<button type="button" class="mo-num-b" data-act="supn" data-v="${n}">${n}</button>`).join('')}</div>`
  const well = `<div class="mo-well" data-cue="well">${chips || '&nbsp;'}<button type="button" class="mo-back-key" data-act="backspace" data-cue="backspace" aria-label="${t('w.g6.aria.backspace')}">⌫</button></div>`
  const live = `<p class="mo-small" data-k="g6-live">${lbl(t('w.g6.live', { w: written, n: f.electrons }))}</p>`
  // a phone: the tray (or, while a superscript is open, the number row) and the count beside Check sit in a dock pinned
  // at the panel's foot, one 40 px tray row, so the well, the tray, the count and Check are all in view (§2.9 G6; PM item 6)
  // the well and the dock are boxes that stay the same box (an empty data-kv): a tap redraws what is inside them with no
  // entrance, so no tap lands in a piece that is still arriving (review pm-code M2: about 520 ms of dead taps)
  const box = (k: string, inner: string, cls = '') => `<div class="mo-piece ${cls}" data-k="${k}" data-kv="">${inner}</div>`
  if (!deskMode) return `${box('g6-well', well)}${box('g6-dock', `${supOpen || !tray ? nums : tray}<div class="mo-g6row">${live}${btn('check', h('w.g6.btn.check'), 'check')}</div>`, 'mo-g6dock')}`
  return box('g6-well', `${well}${nums}${tray}${live}${btn('check', h('w.g6.btn.check'), 'check')}`)
}

/** What G7.2's last move said, for the polite live line under the rail (design r1 minor). */
let g71Said = ''
/** A G7 card's inside (steps-g4-g7.md §7.0): the pair view's slot, the formula, the "No bond" pill on a bond order 0
 *  card, and the bond order in its round well (or "?" where the card does not show it yet). */
function cardInner(m: MoSpecies, showBo: boolean, ranked = true): string {
  const bo = fill(m).bondOrder
  const pill = showBo && ranked && bo === 0 ? `<span class="mo-nobond">${h('w.g7.label.nobond')}</span>` : ''
  return `<span class="mo-pv-slot" data-pv="${moKey(m)}" aria-hidden="true"></span><span class="mo-card-name"><b>${markup(formula(m))}</b>${pill}</span><span class="mo-wellbo" data-shown="${showBo ? 1 : 0}">${showBo ? boText(bo) : t('w.check.masked')}</span>`
}
/** G7.1's rail: one card per member, top to bottom, with move buttons (the drag is the board's rail physics). */
function railCards(s: State, list: readonly MoSpecies[], settled: boolean): string {
  const d = draftOf(s, 'G7.1')
  // once settled (right or handed over) the rail shows the right order
  const order = settled ? rank(list, 'bond-order').groups.flat() : d?.kind === 'ranking' ? d.groups.flat() : list.map(moKey)
  const faded = A.stepMode(s, 'G7.1') === 'faded' || A.phaseOfState(s) !== 'worked'
  return `<ol class="mo-railcards mo-piece" data-k="g71-rail" data-kv="${order.join(',')}|${settled ? 1 : 0}|${faded ? 1 : 0}">${order
    .map((k, i) => {
      const m = list.find((x) => moKey(x) === k)!
      const S = formula(m)
      const aria = faded ? t('w.g7-1.aria.card', { S, bo: boText(fill(m).bondOrder) }) : t('w.g7-1.aria.card.masked', { S })
      // M-RIGHT (design gate r1): a settled rail card is no target, so G7.2's glow covers only its open question's cards
      return `<li class="mo-card"${settled ? '' : ` data-cue="card:${k}"`} data-v="${k}" aria-label="${aria}">${cardInner(m, faded, settled)}${settled ? '' : `<span class="mo-card-mv"><button type="button" class="mo-pm" data-act="up" data-v="${k}" aria-label="${t('w.g7-1.aria.up', { S })}" ${i === 0 ? 'disabled' : ''}>↑</button><button type="button" class="mo-pm" data-act="down" data-v="${k}" aria-label="${t('w.g7-1.aria.down', { S })}" ${i === order.length - 1 ? 'disabled' : ''}>↓</button></span>`}</li>`
    })
    .join('')}</ol>`
}

/** A small picture of one diagram's MO column (DS §3 Mini boards): σ one line, π a pair; no labels, no arrows. */
function mini(order: '1s' | 'mixed' | 'unmixed'): string {
  const rows: ('s' | 'p')[] = order === '1s' ? ['s', 's'] : order === 'mixed' ? ['s', 's', 'p', 's', 'p', 's'] : ['s', 's', 's', 'p', 'p', 's']
  const H = 18
  const top = order === '1s' ? 50 : 8
  const lines = rows
    .map((k, i) => {
      const y = top + (rows.length - 1 - i) * H
      return k === 's' ? `<line x1="34" y1="${y}" x2="66" y2="${y}"/>` : `<line x1="22" y1="${y}" x2="46" y2="${y}"/><line x1="54" y1="${y}" x2="78" y2="${y}"/>`
    })
    .join('')
  const box = order === '1s' ? '' : `<rect class="mo-mini-box" x="14" y="${order === 'mixed' ? top + H * 1 - 9 : top + H * 1 - 9}" width="72" height="${H * 2 + 2}" rx="8"/>`
  return `<svg class="mo-mini" viewBox="0 0 100 ${order === '1s' ? 116 : 116}" aria-hidden="true">${box}${lines}</svg>`
}

// ---------------------------------------------------------------------------------------------
// the whole panel

/** Desktop layout (the count boxes go in the dock); set at each paint, false in the browser-free tests. */
let deskMode = false
/** A phone under 600 px tall; set at each paint. */
let shortPhone = false
/** M-GUIDED hand-off W2 and W6 (PM-2026-11-28-mguided §D): the guided panel stands down while a foundations screen is
 *  open, on F2-5's fill, and on F2-4's fill while M-FOUND's panel asks for the second electron and plays H3.forms
 *  (foundations/panel.ts f24FillHtml, f25FillHtml). Two F2-4 states are the guided G3's: a wrong or handed-over fill
 *  (M-FOUND's FD18: its panel has nothing to say there), and the right fill once H3.forms is over (`handBack`), whose
 *  Next leads on to F2-5. */
export function standsDown(s: State, handBack = false): boolean {
  if (s.screen) return true
  if (A.f25Fill(s)) return true
  if (A.f24Part(s) !== 'fill') return false
  const g3 = s.answers.G3
  if (g3 && !g3.right) return false
  return !(g3?.right && handBack)
}
/** F2-4's app move before the student's (foundations.md F2-4 "Move 1"): Next, then the move's line and Next; and the
 *  right fill after H3.forms: its line (the words M-FOUND's panel showed) and the foot's Next. */
/** F2-5's fill once H3.apart is over (land check B1, lead ruling (a)): M-FOUND's panel keeps the pick, the verdict,
 *  the line and the card, and the guided foot's Next is added under them (the same hand-back as F2-4). */
export function f25FootHtml(s: State): string {
  return A.f25Fill(s) && A.settled(s.answers.G3) ? footHtml(s) : ''
}
function f24Html(s: State): string {
  const part = A.f24Part(s)
  const next = (k: string, label: string) => piece(k, btn('next', label, 'next', '', 'mb-btn mb-btn-main mo-foot'), 'mo-footrow')
  if (part === 'move1') return `<div class="mo-scroll">${rail(s)}${next('foot-f24-0', h('w.g5-1.h7.next-phone'))}</div>`
  if (part === 'line') return `<div class="mo-scroll">${rail(s)}<ol class="mo-worked" data-k="worked"><li class="mo-piece" data-k="wk-0">${say(t('w.f2-4.move1'))}</li></ol>${next('foot-f24-1', h('w.g5-1.h7.next-phone'))}</div>`
  // M-RIGHT: the why-line M-FOUND's panel drew at H3.forms' C, the same piece, so it stays in place under the new Next
  return `<div class="mo-scroll">${rail(s)}${why('f24-reveal', t('w.f2-4.reveal')).replace('data-k="f24-reveal"', 'data-k="f24-reveal" data-kv="w.f2-4.reveal"')}${footHtml(s)}</div>`
}

/** The panel row's width the G2 pictures share (measured at each paint; 358 is the phone's, DS §6.1). */
let rowWidth = 358
/** The panel's HTML for the state. Exported for the browser-free tests. */
export function panelHtml(s: State, row = rowWidth): string {
  rowWidth = row
  // the panel is drawn whole, so each draw is a new screen for the term finder: the first use of a term is its button
  richNow = s
  rich.screen([])
  howCollapse = !deskMode && !!s.step && ['G4', 'G5', 'G6', 'G7'].includes(A.groupOf(s.step))
  // ---- M-MAP (lead 2026-11-29), seam 1: no map list here (the map part draws the map)
  if (!s.lesson || mapOwns(s)) return '<div class="mo-scroll"></div>'
  // ---- end M-MAP
  const sp = A.speciesOf(s)
  const out: string[] = []
  // ---- M-MAP (lead 2026-11-29), seam 12: the map's note opens the lesson's first screen
  const mapNote = noteHtml(s)
  if (mapNote) out.push(mapNote)
  // ---- end M-MAP
  const hook = A.openPrediction(s)
  if (!s.entry) {
    // the gate closed (H9): the lesson stays on screen with its line
    const n = LESSON_IDS.indexOf(s.lesson)
    return `<div class="mo-scroll">${p('done', say(t('w.lesson.done', { N: n, title: lessonTitle(s.lesson) })), 'mo-lead')}${piece('done-btn', btn('map', h('w.lesson.done.btn'), 'next', '', 'mb-btn mb-btn-main'))}</div>`
  }
  // F2-4's app move and its line, and its right fill after H3.forms (W4)
  const f24 = A.f24Part(s)
  if (f24 === 'move1' || f24 === 'line' || (f24 === 'fill' && A.settled(s.answers.G3) && s.answers.G3!.right)) return f24Html(s)
  // a phone from G4 to G6, and under 600 px tall from G1 on: the rail sits inside the 44 px head (railInHead)
  const inHead = railInHead(s)
  // L3's worked and faded fills: M-FOUND's pair view sits on the board (foundations/part.ts l3), so no head here
  const l3Pair = s.lesson === 'L3' && s.step === 'G3' && (A.f24Fill(s) || A.f25Fill(s))
  // R4: on a desktop the head and the rail sit above the scroll, pinned like Lewis's (frame); a phone keeps them in it
  const top: string[] = []
  if (sp) (deskMode ? top : out).push(...(inHead ? [head(s, sp, rail(s).replace(' mo-piece', '').replace(' data-k="rail"', ''))] : l3Pair ? [rail(s)] : [head(s, sp), rail(s)]))
  if (sp && s.step && !inHead) out.push(stepTitle(s, sp))
  // a phone's G4.1 count boxes stick under the pinned head and rail (steps-g4-g7.md §2.2 rule 1; design r1)
  if (sp && s.step === 'G4.1' && !deskMode && A.stepMode(s, 'G4.1') === 'asked') out.push(countBoxes(s, sp))
  // §5.0: on O2 after PR-O2-LEWIS the Lewis drawing stays at the top of the panel through G5 (pinned on a phone)
  if (sp && s.entry === 'o2' && s.predictions['PR-O2-LEWIS']?.committed && s.step && A.groupOf(s.step) === 'G5') {
    const pick = s.predictions['PR-O2-LEWIS']!.pick === 'paired' ? 'paired' : 'unpaired'
    out.push(lewisBox('g5', t(deskMode ? `w.g5.pred.${pick}` : `w.g5.pred.${pick}-phone`)))
    // W6-L07 (pm-code m5): a phone keeps G5.1's prompt under the box until H7's C, then it leaves (atC repaints)
    if (!deskMode && h7ChipHold && h7Done(s)) out.push(p('g51-q', say(t('w.g5-1.prompt'))))
    // H7's two lines sit right under the 5.0 box, before G5.2 (§8.1; PM item 3)
    if (h7Done(s)) out.push(h7Lines(s))
  }
  // a phone after H7: the lines and the foot's Next; G5.2 opens on its press (§8.1 D; PM item 3)
  if (sp && h7Wait(s)) {
    out.push(piece('h7-next', btn('h7next', h('w.g5-1.h7.next-phone'), 'next', '', 'mb-btn mb-btn-main mo-foot'), 'mo-footrow mo-h7next'))
    return `<div class="mo-scroll">${out.join('')}</div>`
  }
  // the refresher's why, above its first group's prompt (learning review r2 m1, ladder §2.4)
  const from = A.refresherOf(s)
  if (from && sp && s.step && A.groupOf(s.step) === A.groupOf(A.stepsFor(s)[0] ?? s.step)) {
    const first = LESSONS[from].clean.steps[0]
    out.push(p('refresher', say(t('w.refresher.why', { N: LESSON_IDS.indexOf(from), step: t(RAIL[first ? A.groupOf(first) : 'G1'] ?? 'w.g1.rail') })), 'mo-note'))
  }
  // PR-O2-LEWIS's warm-up count and its prediction (steps-g4-g7.md §8.1), on its own entry: O2's head and rail (G1
  // next), the flat Lewis drawing of O2 at the top, then the count
  if (s.entry === 'item:PR-O2-LEWIS') {
    ;(deskMode ? top : out).push(head(s, O2), railAhead())
    out.push(lewisBox('pr'), ...lewisWarmUp(s))
  }
  if (hook && sp) out.push(predictionHtml(s, hook))
  else if (sp && s.step) {
    const steps = A.stepsFor(s)
    const g = A.groupOf(s.step)
    const w = A.worked(s)
    for (const x of steps.filter((y) => A.groupOf(y) === g)) {
      const i = steps.indexOf(x)
      if (i > steps.indexOf(s.step)) break
      // M-RIGHT: while a right answer's moment runs, nothing after its step arrives yet
      if (held && steps.includes(held as SubStep) && i > steps.indexOf(held as SubStep)) break
      // a phone from G4 to G6: an answered sub-step's pieces leave with it (steps-g4-g7.md §2.9 call 3); M-RIGHT: its
      // why-line stays, alone, until the student answers the sub-step after it
      if (inHead && x !== s.step) {
        const rx = s.answers[x]
        // (G5.1's line stays through G5.2 until Next: dropping it at G5.2's pick shrank the panel, the painter's restored
        // scroll clamped, and the head that holds the magnet slid 32 to 40 px; M-SRC R2-M1 at 320x568 and 844x340)
        const kept = lastRight?.step === x && lastRight.entry === s.entry ? lastRight : x === 'G5.1' && s.step === 'G5.2' && g51Kept?.entry === s.entry ? g51Kept : null
        if (kept && rx?.right) out.push(`<section class="mo-step" data-step="${x}">${why(`right-${x}`, rightWhy(s, x, kept.part))}</section>`)
        continue
      }
      // G5.2's question arrives when H7 is over (§8.1 D: 2400 ms)
      if (x === 'G5.2' && h7Playing) continue
      out.push(`<section class="mo-step" data-step="${x}">${bodyOf(s, x, sp, true)}</section>`)
    }
    if (w) out.push(workedHtml(s, w, sp))
    const pr = PRED_SETTLE(s, sp)
    if (pr) out.push(pr)
  }
  return frame(top.join(''), out.join(''), footHtml(s))
}
// ---- R4 (MO rethink, DIRECTION §3.1 Step title, Pinned foot)
/** The step title (kit .mb-title): G1 to G3c have their own; G4 to G7 use the rail's names (Sam's answers, lead call). */
function stepTitle(s: State, sp: MoSpecies): string {
  const g = A.groupOf(s.step!)
  const own: Record<string, string> = { G1: 'w.g1.title', G2: 'w.g2.title', G3: 'w.g3.title', G3c: 'w.g3c.title' }
  const id = own[g] ?? RAIL[g] ?? 'w.g1.title'
  return `<h2 class="mo-piece mb-title mo-steptitle" data-k="title-${g}">${h(id, wordSlots(sp))}</h2>`
}
/** The step's own buttons that go to the pinned foot on a desktop: Hint and each Check (one main action). */
const FOOT_KEYS = ['g1a-btn', 'g42-btn', 'g43-btn', 'g51f-btn', 'g51-btn', 'g71-btn', 'lw-btn', 'g3-hint', 'g3c-hint']
const FOOT_PIECE = new RegExp(`<div class="mo-piece [^"]*" data-k="(${FOOT_KEYS.join('|')})">(?:(?!</div>)[\\s\\S])*</div>`, 'g')
/** The panel's frame. A desktop: the head and rail above the scroll and a pinned foot under it (kit .mb-foot) with Hint
 *  and the step's one main action (its Check, then Next). A phone: one scroll, as before (its foot pins itself). */
function frame(top: string, body: string, foot: string): string {
  if (!deskMode) return `<div class="mo-scroll">${top}${body}${foot}</div>`
  const moved: string[] = []
  const rest = !FOOT_KEYS.some((k) => body.includes(`data-k="${k}"`)) ? body : body.replace(FOOT_PIECE, (m) => (moved.push(m.replace('mb-btn mb-btn-soft', 'mb-btn mb-btn-main')), ''))
  const hint = moved.filter((m) => /data-act="hint"/.test(m)).map((m) => m.replace(/(<button [^>]*>)/, `$1${ICON.hint}`))
  const main = moved.filter((m) => !/data-act="hint"/.test(m))
  return `${top}<div class="mo-scroll">${rest}</div><div class="mo-pinfoot mb-foot">${[...hint, ...main, foot].join('')}</div>`
}
// ---- end R4

function lewisWarmUp(s: State): string[] {
  const rec = s.answers['item:PR-O2-LEWIS']
  const out = [p('lw-q', say(t('w.pr-lewis.warm.prompt')))]
  if (A.settled(rec)) out.push(rec!.right ? why('lw-r', t('w.pr-lewis.warm.right')) : good('lw-r', t('w.pr-lewis.warm.answer')))
  else {
    const d = draftOf(s, 'item:PR-O2-LEWIS')
    out.push(stepper('lewis', String(d?.kind === 'number' ? d.value : 0), lbl('O2'), t('w.g4-3.aria.minus'), t('w.g4-3.aria.plus')), piece('lw-btn', btn('check', h('w.pr-lewis.warm.btn'), 'check')))
    const wrong = s.lastWrong['item:PR-O2-LEWIS']
    if (wrong?.kind === 'number') {
      const n = wrong.value
      out.push(`<div class="mo-piece mo-coach" data-k="lw-card">${coachHtml({ lead: say(n === 1 ? t('w.pr-lewis.warm.lead.one') : t('w.pr-lewis.warm.lead', { n })), why: say(t('w.pr-lewis.warm.why')), ask: say(t('w.pr-lewis.warm.ask')) }, (x) => x, () => '')}</div>`)
    }
  }
  // M-RIGHT: the prediction arrives once the right count's moment is over
  if (A.settled(rec) && !s.predictions['PR-O2-LEWIS']?.committed && held !== 'item:PR-O2-LEWIS') {
    const hk = A.PREDICTS.find((x) => x.id === 'PR-O2-LEWIS')!
    out.push(predictionHtml(s, hk))
  }
  return out
}

function predictionHtml(s: State, hk: A.PredictHook): string {
  const pr = s.predictions[hk.id]
  const opts = hk.choices.map((c, i) => `<button type="button" class="mb-btn mb-btn-soft mo-choice" data-act="predict" data-v="${c.value}" data-cue="choice:${c.value}" aria-keyshortcuts="${i + 1}" data-state="${pr?.pick === c.value ? 'picked' : ''}" aria-pressed="${pr?.pick === c.value}">${pr?.pick === c.value ? ICON.check : ''}${h(c.word)}</button>`)
  const how = hk.id === 'PR-O2-LEWIS' ? 'w.pr-lewis.howto' : 'w.pr-plus.howto'
  const P = A.parentOf(s)
  return `${p(`pr-q-${hk.id}`, say(t(hk.q)))}${p(`pr-how-${hk.id}`, say(t(how, P ? { P: formula(P) } : {})), 'mo-small')}<div class="mo-choices mo-piece" data-k="pr-${hk.id}">${opts.join('')}</div>`
}

/** H7's two lines (§8.1): the reveal (its first sentence dropped under 600 px tall) and the settle line. */
function h7Lines(s: State): string {
  const pick = s.predictions['PR-O2-LEWIS']?.pick
  // M-RIGHT: H7's reveal is the why-line of O2's G5.1 here (H7 runs in place of its S1)
  const lines = `${p('pr-lewis-reveal', say(t(shortPhone ? 'w.g5-1.h7.reveal-short' : 'w.g5-1.h7.reveal')), 'mo-h7l').replace('<p class="mo-piece', '<p data-right class="mo-piece')}${good('pr-lewis-settle', t(pick === 'paired' ? 'w.g5-1.h7.settle.paired' : 'w.g5-1.h7.settle.unpaired'))}`
  // the lines name the unpaired count, so a screen reader hears them from C, with the chip (review pm-code m4)
  return h7ChipHold ? lines.replace(/ data-k="(pr-lewis-(?:reveal|settle))"/g, ' aria-hidden="true" data-k="$1"') : lines
}
/** H7 is playing (G5.2 waits; the Unpaired chip holds its '?' until C): set by play(), cleared at the shot's end. */
let h7Playing = false
let h7ChipHold = false
/** H7's run: a newer H7, a teardown or a mount bumps it, so an older run's timers and end change nothing (review
 *  pm-code M1: leaving mid-H7 left G5.2 hidden for good). */
let h7Run = 0
/** H7's flags back to rest (teardown and mount). */
function h7Reset() {
  h7Run++
  h7Playing = false
  h7ChipHold = false
  h7Hold = false
  for (const a of h7Runs) a.cancel()
  h7Runs = []
}
/** Entries whose phone "Next" after H7 has been pressed. */
const h7NextDone = new Set<string>()
const h7Key = (s: State) => `${s.lesson}|${s.entry}`
/** A phone after H7, before its Next is pressed: G5.2 waits (§8.1 D). */
function h7Wait(s: State): boolean {
  return !deskMode && h7Done(s) && s.step === 'G5.2' && !A.settled(s.answers['G5.2']) && !h7NextDone.has(h7Key(s))
}
/** Redraw hooks the shots use (set by mount). */
let repaint: { panel: () => void; checks: () => void } | null = null
/** The line that settles a prediction at its reveal (steps-g4-g7.md §8.1, §8.2). */
function PRED_SETTLE(s: State, sp: MoSpecies): string {
  if (s.predictions['PR-O2-LEWIS']?.committed && s.entry === 'o2') {
    const pick = s.predictions['PR-O2-LEWIS']!.pick
    // H7's two lines at C: the reveal (its first sentence dropped under 600 px tall) and the settle line (8.1); the
    // prediction itself is restated in the 5.0 box with the Lewis drawing
    void pick
    return ''
  }
  for (const id of ['PR-O2-PLUS', 'PR-N2-PLUS']) {
    const pr = s.predictions[id]
    // M-MAP (lead 2026-11-29, round 3 debt 2): a prediction committed with no pick is one a probe skipped: no line
    if (!pr?.committed || pr.pick === null || !A.settled(s.answers['G3c.dir'])) continue
    const o2 = sp.atoms[0] === 'O'
    const right = o2 ? 'stronger' : 'weaker'
    return good(`pr-plus-${id}`, pr.pick === right ? `${t('w.pr-plus.match')} ${t(o2 ? 'w.pr-plus.settle.o2' : 'w.pr-plus.settle.n2')}` : t(o2 ? 'w.pr-plus.settle.o2' : 'w.pr-plus.settle.n2'))
  }
  return ''
}

/** The worked walk-through: each move's line stays as a list (D-0024), then the one-tap prediction, then the line after. */
function workedHtml(s: State, w: A.Worked, sp: MoSpecies): string {
  void sp
  const lines = w.lines.slice(0, s.move).map((id, i) => `<li class="mo-piece" data-k="wk-${i}">${say(t(id))}</li>`)
  const out = [`<ol class="mo-worked" data-k="worked">${lines.join('')}</ol>`]
  if (s.move >= w.lines.length && w.predict) {
    const pr = s.predictions.worked
    if (!pr?.committed) {
      out.push(p('wk-q', say(t(w.predict.q))))
      const chips = w.predict.choices.map((c) => {
        const label = /^[a-z0-9-]+$/.test(c) && !['paramagnetic', 'diamagnetic', 'up', 'down', 'same'].includes(c) ? (c.includes('sigma') || c.includes('pi') ? lbl(levelText(c as LevelId)) : A.speciesOfKey(c) ? markup(formula(A.speciesOfKey(c)!)) : lbl(c)) : c === 'paramagnetic' ? h('w.g5-2.btn.para') : c === 'diamagnetic' ? h('w.g5-2.btn.dia') : c === 'up' ? h('w.g3c.dir.up') : c === 'down' ? h('w.g3c.dir.down') : c === 'same' ? h('w.g3c.dir.same') : lbl(c)
        return `<button type="button" class="mb-btn mb-btn-soft mo-choice" data-act="worked" data-v="${c}" data-cue="choice:${c}">${label}</button>`
      })
      out.push(`<div class="mo-choices mo-piece" data-k="wk-picks">${chips.join('')}</div>`)
    } else out.push(good('wk-after', t(w.after)))
  // (W6-L03: L9's worked line is H5.morph's payoff; data-shotline lets mo.css time it from the shot)
  } else if (s.move >= w.lines.length && !w.predict) out.push(good('wk-after', t(w.after)).replace('data-k="wk-after"', `data-k="wk-after"${s.lesson === 'L9' && w.at === 'G2' ? ' data-shotline="h5"' : ''}`))
  return out.join('')
}

function footHtml(s: State): string {
  // M-RIGHT: the foot arrives once the right answer's moment is over
  if (held) return ''
  const w = A.worked(s)
  const hook = A.openPrediction(s)
  if (hook && !s.predictions[hook.id]?.pick) return ''
  let show = false
  let label = h('w.g5-1.h7.next-phone')
  if (hook) show = false
  else if (w) show = s.move < w.lines.length || !w.predict || !!s.predictions.worked?.committed
  // an item entry: PR-O2-LEWIS leads on once its prediction is in; an item no screen here asks (M-FOUND's) leads on at once
  else if (s.entry?.startsWith('item:') && !A.speciesOf(s)) show = s.entry === 'item:PR-O2-LEWIS' ? !!s.predictions['PR-O2-LEWIS']?.committed : true
  else if (s.step && A.groupDone(s)) {
    show = true
    const steps = A.stepsFor(s)
    const g = A.groupOf(s.step)
    const rest = steps.filter((x) => steps.indexOf(x) > steps.indexOf(s.step!) && A.groupOf(x) !== g)
    label = rest.length ? h(FOOT[g] ?? 'w.g47.btn.next-step') : h('w.results.btn.next')
  }
  if (hook && s.predictions[hook.id]?.pick && !s.predictions[hook.id]?.committed) return ''
  return show ? piece(`foot-${s.step}-${s.move}`, btn('next', label, 'next', '', 'mb-btn mb-btn-main mo-foot'), 'mo-footrow') : ''
}

// ---- M-MAP (lead 2026-11-29), seams 1, 2 and 12: what the map part owns, and the map's lesson note
/** The map (no lesson) and a lesson whose gate has closed (no entry, every set known): the map part paints both. */
export function mapOwns(s: State): boolean {
  if (!s.lesson) return true
  if (s.entry) return false
  const sets = LESSONS[s.lesson].sets
  return sets ? sets.every((x) => s.ladder[x.id]?.known === true) : s.ladder[s.set ?? 'main']?.known === true
}
/** The map's note on the lesson's first screen (the probe's lines, the nudge, "I've done this before"; seam 12). */
function noteHtml(s: State): string {
  const n = lessonNote()
  return n && n.lesson === s.lesson && n.html ? `<div class="mo-mapnote mo-piece" data-k="mapnote">${n.html}</div>` : ''
}
// ---- end M-MAP

// ---------------------------------------------------------------------------------------------
// the check strip and the ledger (D-0024; steps-g1-g3.md §5.6, steps-g4-g7.md §2.3)

/** The check strip's chips for the state, masked until their own question is answered. */
/** One chip of the check strip: its name and value (both sizes keep the name; a masked chip hides only its value). */
type Chip = { key: string; state: CheckReport[number]['state']; name: string; value: string; text: string }
/** The check strip's chips (board-and-sim.md §5.1). Desktop: Lewis chips in one row, the counts as one chip. Phone:
 *  stacked name over value, at most four, the per-step lists with fold 1 (Bonding and Antibonding into Bond order once
 *  G4.3 is right) and fold 2 (Unpaired electrons into Magnetism once G5.2 is answered). */
export function chipsOf(s: State, phone = !deskMode): Chip[] {
  const sp = A.speciesOf(s)
  if (!sp || !s.step) return []
  const f = fill(sp)
  const g = A.groupOf(s.step)
  const done = (x: string) => A.settled(s.answers[x])
  const masked = (m: State['masked'][number]) => s.masked.includes(m)
  const Q = t('w.check.masked')
  const chip = (key: string, open: boolean, name: string, value: string, text: string): Chip => ({ key, state: open ? 'masked' : 'right', name, value: open ? Q : value, text: open ? Q : text })
  // G3's placed chip stays after the fill is right, until G4 folds it into "Fill checked" (review minor)
  if (g === 'G3') {
    const placed = Object.values(s.board.placed).reduce((a, e) => a + (e?.length ?? 0), 0)
    const kn = { k: placed, n: f.electrons }
    const state = done('G3') || placed === f.electrons ? 'right' : 'wait'
    const [pn, pv] = t('w.check.placed-phone', kn).split(' / ')
    return [{ key: 'placed', state, name: phone ? pn! : t('w.check.placed', kn).replace(/ \d+ of \d+$/, ''), value: phone ? pv! : `${placed} of ${f.electrons}`, text: t('w.check.placed', kn) }]
  }
  const order = ['G1', 'G2', 'G3c', 'G3', 'G4', 'G5', 'G6', 'G7']
  if (order.indexOf(g) < order.indexOf('G4')) return []
  const out: Chip[] = [{ key: 'fill', state: 'right', name: t('w.check.filled'), value: '', text: t('w.check.filled') }]
  const g42 = done('G4.2')
  const countsOpen = masked('bonding') || !g42
  const bo = done('G4.3')
  const boOpen = masked('bond-order') || !bo
  const boValue = f.bondOrder === 0 && !phone && done('G4.4') ? t('w.check.bo0').replace(/^.*? 0/, '0') : boText(f.bondOrder)
  const boText_ = f.bondOrder === 0 && done('G4.4') ? t('w.check.bo0') : t('w.check.bo', { BO: boText(f.bondOrder) })
  if (phone) {
    // fold 1: the two counts ride in Bond order once G4.3 is right
    if (g === 'G4' && !bo) {
      out.push(chip('bonding', countsOpen, t('w.g4.check.bond'), String(f.bonding), t('w.check.counts', { B: f.bonding, A: f.antibonding })))
      out.push(chip('antibonding', countsOpen, t('w.g4.check.anti'), String(f.antibonding), t('w.check.counts', { B: f.bonding, A: f.antibonding })))
    }
  } else out.push(chip('counts', countsOpen, '', t('w.check.counts', { B: f.bonding, A: f.antibonding }), t('w.check.counts', { B: f.bonding, A: f.antibonding })))
  out.push(chip('bond-order', boOpen, t('w.g4.check.bo-phone'), boValue, boText_))
  if (order.indexOf(g) >= order.indexOf('G5')) {
    const uOpen = masked('unpaired') || !done('G5.1') || h7ChipHold
    const mOpen = masked('magnetism') || !done('G5.2')
    const magWord = f.magnetism === 'paramagnetic' ? 'Paramagnetic' : 'Diamagnetic'
    // fold 2 on a phone: Unpaired electrons rides in Magnetism once G5.2 is answered
    if (!phone || mOpen) out.push(chip('unpaired', uOpen, t('w.g5.check.unpaired-phone'), String(f.unpaired), t('w.check.unpaired', { U: f.unpaired })))
    out.push(chip('magnetism', mOpen, phone ? t('w.g5.check.mag-phone') : `${t('w.g5.check.mag-phone')}:`, phone ? magWord : f.magnetism, t('w.check.mag', { 'paramagnetic / diamagnetic': f.magnetism })))
  }
  return out
}
export function checksOf(s: State): CheckReport {
  return chipsOf(s).map((c) => ({ key: c.key, state: c.state, text: c.text }))
}
const RING = '<svg class="mo-chip-ring" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/></svg>'
function checksHtml(s: State): string {
  return chipsOf(s)
    .map((c) => {
      const aria = c.state === 'masked' ? ` aria-label="${t('w.check.masked-aria', { 'chip name': c.name.replace(/:$/, '') || t(c.key === 'counts' ? 'w.g4.check.counts-aria' : 'w.g4.check.bond') })}"` : ''
      const mark = c.state === 'right' ? ICON.check : RING
      // desktop counts chip: one line of words with the two numbers in it ("? bonding · ? antibonding" while masked)
      const body = c.key === 'counts' ? `<span class="mo-chip-v">${lbl(c.state === 'masked' ? t('w.check.counts', { B: '?', A: '?' }) : c.value)}</span>` : `<span class="mo-chip-n">${lbl(c.name)}</span>${c.value ? `<span class="mo-chip-v">${lbl(c.value)}</span>` : ''}`
      // R4 (DIRECTION §3.1 Readouts): a desktop's chips are the kit's check chips (.mb-chk), one row
      return `<li class="mo-chip${deskMode ? ' mb-chk' : ''} mo-piece" data-k="chip-${c.key}" data-chip="${c.key}" data-state="${c.state}"${aria}>${mark}<span class="mo-chip-t">${body}</span></li>`
    })
    .join('')
}
/** The ledger tiles of G1 and G2 (board-and-sim.md §5.1): the atom's count, the total, the diagram. */
function ledgerHtml(s: State): string {
  const sp = A.speciesOf(s)
  // desktop keeps the tiles for the whole problem; a phone shows them in G1 and G2 only (board-and-sim.md §5.1)
  if (!sp || !s.step || (!deskMode && !['G1', 'G2'].includes(A.groupOf(s.step)))) return ''
  const z = slotsOf(sp)
  const tiles: string[] = []
  if (A.settled(s.answers.G1a)) tiles.push(`<span class="mo-tile mo-piece" data-k="tile-atom">${h('w.g1a.ledger', { Xc: z.Xc, v: z.v })}</span>`)
  if (A.settled(s.answers.G1b)) tiles.push(`<span class="mo-tile mo-piece" data-k="tile-total">${h('w.g1b.ledger', { n: z.n })}</span>`)
  if (A.settled(s.answers.G2)) tiles.push(`<span class="mo-tile mo-piece" data-k="tile-order">${lbl(t(ORDER_WORD[fill(sp).order]!))}</span>`)
  return tiles.join('')
}

// ---------------------------------------------------------------------------------------------
// the cue view

export function cueViewOf(s: State, local: { boxes: Set<string>; g51Moved?: boolean } = { boxes: new Set() }): CueView {
  const w = A.worked(s)
  const hook = A.openPrediction(s)
  const step = s.step
  const sp = A.speciesOf(s)
  const lewis = s.entry === 'item:PR-O2-LEWIS'
  if (lewis && !A.settled(s.answers['item:PR-O2-LEWIS'])) return { step: null, groupDone: false, predicting: false, worked: null, changed: changed(s, 'item:PR-O2-LEWIS'), atom: 'lewis' }
  return {
    step,
    groupDone: !hook && !w && (!!step && A.groupDone(s) || (lewis && !!s.predictions['PR-O2-LEWIS']?.committed)),
    predicting: !!hook,
    worked: w ? (s.move < w.lines.length || !w.predict || s.predictions.worked?.committed ? 'line' : 'pick') : null,
    // G5.1 marks: the glow moves to Check at the first mark or 4000 ms after the diagram's glow began, and stays there
    // (§5.1: the timer depends only on time and the student's own taps, so it never hints at the count)
    changed: step ? (step === 'G5.1' && A.stepMode(s, 'G5.1') !== 'faded' ? g51Changed(s, local) : changed(s, step) && !(step === 'G5.1' && A.stepMode(s, 'G5.1') === 'faded' && s.draft['G5.1']?.kind === 'levels' && fadedCue(s, local) === 'unpaired')) : false,
    atom: sp?.atoms[0],
    box: step === 'G4.2' ? (!local.boxes.has('bonding') ? 'bonding' : !local.boxes.has('antibonding') ? 'antibonding' : null) : null,
    faded: step === 'G5.1' && A.stepMode(s, 'G5.1') === 'faded' ? fadedCue(s, local) : null,
    terms: s.draft.G6?.kind === 'config' ? s.draft.G6.terms.length : 0,
    bank: s.board.bank,
    hinted: step === 'G4.1' ? g41Named(s) : s.step && (s.hints[s.step] ?? 0) >= 2 ? A.hintOrbital(s) : null,
    g3cOff: step === 'G3c.move' && A.g3cOff(s),
  }
}
/** G5.1 marks (M-PLAYFIX, M-0039): before a Check, changed at the first mark or once the glow has moved; after a wrong
 *  Check, only once the marks differ from the ones it judged, so the glow goes back to the electrons as a stepper's
 *  does (the same marks again are not a new try). */
function g51Changed(s: State, local: { g51Moved?: boolean }): boolean {
  const w = s.lastWrong['G5.1']
  const key = (m: readonly { key: string; spot: string }[]) => m.map((x) => `${x.key}:${x.spot}`).sort().join()
  if (w?.kind === 'marks') return key(w.marks) !== key(s.board.marks)
  return !!local.g51Moved || s.board.marks.length > 0
}
/** G4.1: the level a wrong drop's card names while it is still open (not right, not handed over), or null. */
function g41Named(s: State): string | null {
  const parts = s.answers['G4.1']?.parts ?? {}
  const open = Object.entries(parts).filter(([, p]) => p && p.tries > 0 && !p.right && p.tries < 3)
  return open.length ? open[open.length - 1]![0] : null
}
/** G5 faded: the next level stepper not touched, then the unpaired count once every level is right. */
function fadedCue(s: State, local: { boxes: Set<string> }): string | null {
  const sp = A.speciesOf(s)!
  const rec = s.answers['G5.1']
  const levels = fill(sp).tally.filter((x) => x.n > 0).map((x) => x.level)
  if (A.levelsDone(s)) return local.boxes.has('unpaired') ? null : 'unpaired'
  return levels.find((l) => !rec?.parts?.[l]?.right && (rec?.parts?.[l]?.tries ?? 0) < 3 && !local.boxes.has(l)) ?? null
}
/** The cue name, with PR-O2-LEWIS's warm-up stepper. */
export function cueOf(s: State, local?: { boxes: Set<string>; g51Moved?: boolean }): string | null {
  const v = cueViewOf(s, local)
  if (s.lesson === null) return null
  if (s.entry === 'item:PR-O2-LEWIS' && !A.settled(s.answers['item:PR-O2-LEWIS'])) return v.changed ? 'check' : 'stepper:lewis'
  if (s.entry === 'item:PR-O2-LEWIS' && !s.predictions['PR-O2-LEWIS']?.committed) return 'choices'
  if (h7Wait(s)) return 'next'
  if (A.f24Part(s) === 'move1' || A.f24Part(s) === 'line') return 'next'
  // G4.1: the lowest filled level not sorted yet (steps-g4-g7.md §4.1 Glow); the boxes glow with it (cueFrame)
  if (s.step === 'G4.1' && A.stepMode(s, 'G4.1') === 'asked' && !A.groupDone(s) && A.speciesOf(s)) {
    const sort = s.answers['G4.1']?.answer?.kind === 'sort' ? s.answers['G4.1'].answer.sort : {}
    // while a wrong drop's card is open, the level it names is the place to act (design r1)
    if (v.hinted) return `level:${v.hinted}`
    const next = fill(A.speciesOf(s)!).tally.find((x) => x.n > 0 && !sort[x.level])
    if (next) return `level:${next.level}`
  }
  return cueName(v)
}

// ---------------------------------------------------------------------------------------------
// the part

export const HAND_FREE_MS = ms('handFree')
/** One poke on each choice: travel, press and hold (steps-g1-g3.md §4.3: 450 + 150 + 450). */
export const POKE_MS = motion.t.move + motion.t.press * 2 + motion.t.slide + motion.t.quick
const hashOf = (x: string) => [...x].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7)
let live: { cue: () => string | null; frame: (now: number, box: DOMRect, free: boolean) => CueFrame | null; checks: () => CheckReport | null } | null = null

export const guidedPart = definePart({
  id: 'guided',
  host: null,
  mount(ctx) {
    const { store, regions, root } = ctx
    const panel = regions.panel
    const local = { boxes: new Set<string>(), sup: -1, g41: null as string | null, g51Moved: false, g51Since: 0, spot: 'left' as 'left' | 'right' }
    let cueAt = performance.now()
    let lastCue: string | null = null
    let tried = false
    let lastCard = ''
    // a mount starts with H7 at rest, whatever an earlier mount left (review pm-code M1)
    h7Reset()
    // W6 (w6-code #11, #25): and with no card-move sentence, superscript or shot of an earlier mount
    g71Said = ''
    supAt = -1
    shotNow = null
    rich = makeRich(() => store.getState())
    // ---- M-EXTRAS: a foundations screen's sentences link their key terms through a finder of their own (the extras'
    // screens read it; foundations/ may not import terms.ts)
    const foundTerms = makeRich(() => store.getState())
    setFoundRich({ screen: () => foundTerms.screen([]), html: (plain) => decorateHtml(foundTerms(plain), markup) })
    ctx.signal.addEventListener('abort', () => setFoundRich(null), { once: true })
    // ---- end M-EXTRAS
    stage = { ctx, head: null, cards: new Map(), film: 0, hold: 0 }
    // M-RIGHT: a mount starts with no moment running
    trackPress(ctx)
    lastRight = null
    g51Kept = null
    held = null
    momentDone = null
    roomy = null

    // a typed box keeps its own text and caret: a keystroke changes only the draft, so the panel is not redrawn
    let typing = false
    // F2-4's right fill: the entry whose H3.forms is over, so the guided Next takes the panel (W4)
    let handBack: string | null = null
    // a finger on the panel, and the snap's own scroll (item 9, below)
    let touching = false
    let snapOwn = false
    const paint = (s: State, before: State | null) => {
      // ---- M-PRACTICE (W5): the practice part paints the panel, the check strip and the ledger on the Practice tab
      if (s.mode === 'practice') {
        lastCue = null
        return
      }
      // ---- end M-PRACTICE
      // ---- M-FREE (W5): the free part paints the panel, the check strip and the ledger on the Free build tab
      if (s.mode === 'build') {
        lastCue = null
        return
      }
      // ---- end M-FREE
      // ---- M-MAP (lead 2026-11-29), seams 1 and 2: the map part paints the lesson map and the gate-closed (done)
      // screen; the guided panel paints neither, so it never covers or deflates them
      if (mapOwns(s)) {
        ctx.painter.paint('checks', '')
        lastCue = null
        ctx.cue.wake()
        return
      }
      // ---- end M-MAP
      // W2 and W6: a foundations screen or an L3 fill M-FOUND's panel paints. No guided piece, glow or film stays.
      if (standsDown(s, handBack === s.entry)) {
        // F2-5 handed back: the foot's Next goes under M-FOUND's panel, which keeps the screen (B1)
        const foot = handBack === s.entry ? f25FootHtml(s) : ''
        const sc = panel.querySelector<HTMLElement>('.mo-scroll')
        if (foot && sc && !sc.querySelector(':scope > .mo-footrow')) sc.insertAdjacentHTML('beforeend', foot)
        ctx.painter.paint('checks', '')
        ctx.painter.paint('ledger', ledgerHtml(s))
        stage?.head?.pv.stop()
        if (stage) stage.head = null
        delete root.dataset.moFold
        delete root.dataset.moItem
        delete panel.dataset.moTurn
        lastCue = null
        ctx.cue.wake()
        return
      }
      if (typing) {
        typing = false
        const c = cueOf(s, local)
        if (c !== lastCue) {
          lastCue = c
          cueAt = performance.now()
        }
        ctx.cue.wake()
        return
      }
      const swap = !before || before.step !== s.step || before.entry !== s.entry || before.lesson !== s.lesson || before.member !== s.member
 const scroll = panel.querySelector<HTMLElement>('.mo-scroll')
      const cs = scroll ? getComputedStyle(scroll) : null
      const row = scroll ? scroll.clientWidth - parseFloat(cs!.paddingLeft) - parseFloat(cs!.paddingRight) : 358
      deskMode = window.matchMedia('(min-width: 881px)').matches
      shortPhone = !deskMode && window.innerHeight < 600
      // desktop: G4.1's count boxes in the dock's guided slot (dock.ts guidedSlot, M-GUIDED lead 2026-11-28)
      const slot = guidedSlot(ctx.regions.dock)
      const sp41 = A.speciesOf(s)
      const boxesHtml = deskMode && sp41 && s.step === 'G4.1' && A.stepMode(s, 'G4.1') === 'asked' ? countBoxes(s, sp41) : ''
      if (slot.innerHTML !== boxesHtml) slot.innerHTML = boxesHtml
      // held sideways, the board puts its dock at the top of the panel (board.ts size()); the panel's paint writes the
      // panel's whole HTML, so the dock is put back after it (the 844x340 "bank on screen" failure)
      const dock = ctx.regions.dock
      const docked = dock.parentElement === panel
      const turn = swap && before?.step !== s.step && A.groupOf(before?.step ?? 'G1a') !== A.groupOf(s.step ?? 'G1a')
      ctx.painter.paint('panel', withKeys(panelHtml(s, row > 0 ? row : 358)), turn)
      if (docked && dock.parentElement !== panel) panel.prepend(dock)
      // fix10: a rail whose words don't fit its even columns sizes them to its words (Sam's answers, 2026-12-16)
      fitRails(panel)
      // a phone: a new sub-step starts at the panel's top, so no line of it sits cut under the pinned head (§2.9 call 9)
      if (!deskMode && before && s.step !== before.step) panel.querySelector('.mo-scroll')?.scrollTo({ top: 0 })
      // a step-group change: the new pieces wait until the old ones have deflated, so no text prints over another
      // (DS §4.8; design r1). The painter writes --wait inline; mo.css overrides it while this flag is up.
      // a new coach card or a step-group change: the glow waits for what arrives (DS P2: the card before the glow)
      const card = panel.querySelector<HTMLElement>('.mo-coach')?.dataset.k ?? ''
      if (turn || (card && card !== lastCard)) cueAt = performance.now()
      // a phone held sideways (under 500 px tall) has no top sheet: a new card sits in the panel's scroll, so it scrolls
      // into view, its top under the pinned pieces (land check: G4.1's card sat below the 340 px viewport)
      if (!deskMode && card && card !== lastCard) {
        // a frame after the paint's own snap (item 9), so the snap does not take the scroll back off the card
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const c = panel.querySelector<HTMLElement>('.mo-coach')
          const sc = panel.querySelector<HTMLElement>('.mo-scroll')
          if (!c || !sc || getComputedStyle(c).position === 'fixed') return
          const edge = stickyEdge(sc) + PIN_EDGE_PX
          const view = Math.min(window.innerHeight, sc.getBoundingClientRect().bottom)
          // at most the room under the pinned pieces tall; the card scrolls inside past that (mo.css sideways rule)
          const room = Math.floor(view - edge - 8)
          // on the panel, which the painter keeps (it redraws the card's node)
          if (room > 80) panel.style.setProperty('--mo-coach-room', `${room}px`)
          // layout offsets, not the seen box: the card is mid-entrance (scaled) here
          const absTop = (e: HTMLElement) => {
            let y = 0
            for (let x: HTMLElement | null = e; x; x = x.offsetParent as HTMLElement | null) y += x.offsetTop
            return y
          }
          const top = sc.getBoundingClientRect().top + absTop(c) - absTop(sc) - sc.scrollTop
          const r = { top, bottom: top + c.offsetHeight }
          // the whole card when it fits, else its top under the pinned pieces
          const d = r.bottom > view ? Math.min(r.bottom - view + 8, r.top - edge) : r.top < edge ? r.top - edge : 0
          if (Math.abs(d) > 0.5) {
            snapOwn = true
            sc.scrollTop += d
            requestAnimationFrame(() => requestAnimationFrame(() => (snapOwn = false)))
          }
        }))
      }
      lastCard = card
      if (turn) {
        panel.dataset.moTurn = '1'
        window.setTimeout(() => delete panel.dataset.moTurn, TURN_MS)
      }
      ctx.painter.paint('checks', checksHtml(s))
      ctx.painter.paint('ledger', ledgerHtml(s))
      syncStage(s)
      // a phone folds the board away for all of G7 (steps-g4-g7.md §7.0); PR-O2-LEWIS keeps an empty tray (§8.1)
      if (!deskMode && ((s.step && A.groupOf(s.step) === 'G7') || s.entry === 'item:PR-O2-LEWIS')) root.dataset.moFold = '1'
      else delete root.dataset.moFold
      if (s.entry === 'item:PR-O2-LEWIS') root.dataset.moItem = '1'
      else delete root.dataset.moItem
      // a phone after H7 (also in Still, where no shot's end does it): the foot's Next comes into view (PM item 3)
      // a short phone after H7 and in G6: the head stops pinning, so its height goes to what must be in view (land
      // check at 375x548 and 320x568: H7's two lines above Next, PM item 3; G6's two-row well above the dock, item 6)
      if (shortPhone && (h7Wait(s) || s.step === 'G6')) panel.dataset.moHeadfree = '1'
      else delete panel.dataset.moHeadfree
      // M-RIGHT: a phone whose why-line and the control after it don't both fit under the pinned head and rail: they
      // scroll with the content until the step moves on (fitRight)
      if (roomy && roomy === roomKey(s)) panel.dataset.moRoomy = '1'
      else delete panel.dataset.moRoomy
      if (!deskMode && h7Wait(s) && !root.dataset.moH7) revealFoot(panel)
      // a phone in G6: the well sits in view just under the pinned pieces, the dock below it (PM item 6)
      if (!deskMode && s.step === 'G6') {
        const sc = panel.querySelector<HTMLElement>('.mo-scroll')
        const well = panel.querySelector<HTMLElement>('.mo-well')
        if (sc && well) {
          const edge = stickyEdge(sc) + PIN_EDGE_PX
          const dock = panel.querySelector<HTMLElement>('.mo-g6dock')?.getBoundingClientRect().top ?? window.innerHeight
          // the well's layout box (offsets ignore a piece's entrance scale; review pm-code m3), in viewport px
          const absTop = (e: HTMLElement) => {
            let y = 0
            for (let x: HTMLElement | null = e; x; x = x.offsetParent as HTMLElement | null) y += x.offsetTop
            return y
          }
          const top = sc.getBoundingClientRect().top + absTop(well) - absTop(sc) - sc.scrollTop
          const r = { top, bottom: top + well.offsetHeight }
          if (r.bottom > dock - 4 || r.top < edge) sc.scrollTop += r.top - edge
        }
      }
      // a phone: when a step's answer lands, its right line and the foot button come into view (DS P2; design r2)
      if (!deskMode && before && s.step && s.step === before.step && A.settled(s.answers[s.step]) && !A.settled(before.answers[s.step])) {
        revealFoot(panel)
      }
      // a phone, scrolled: a paint that changed the pieces can leave a line under the pinned pieces' fade with no scroll
      // to snap from, so the snap runs once the paint has laid out (PM item 9), never under a finger
      if (!deskMode && s.step && s.step !== 'G6' && !touching)
        requestAnimationFrame(() => {
          const sc = panel.querySelector<HTMLElement>('.mo-scroll')
          if (!sc || sc.scrollTop <= 0 || touching) return
          snapOwn = true
          // a foot (Next) stays in view, with room for its glow ring (M-SRC landing run: this snap, a frame after
          // revealFoot, took N2's Next at 375 x 548 back to 8 px from the bottom); then the cut piece goes under the
          // pinned pieces instead (M-RIGHT: with what leads on after the why-line, as fitRight placed it: G1a's total
          // stepper at 320x568)
          const lead = fitLead && fitLead.key === roomKey(s) && fitLead.el.isConnected ? [fitLead.el] : []
          // (R-R3 C5: after a tap on the cue below, the control it pointed to is what the snap keeps, not the line)
          const tapped = panel.dataset.moLead ? [...sc.querySelectorAll<HTMLElement>(`[data-cue="${CSS.escape(panel.dataset.moLead)}"]`)] : []
          snapScroll(sc, !!sc.querySelector('.mo-footrow'), !GUIDED_PHONE_KEEP ? [...sc.querySelectorAll<HTMLElement>('[data-k="pr-lewis-reveal"], [data-k="pr-lewis-settle"]')] : tapped.length ? tapped : [...sc.querySelectorAll<HTMLElement>('[data-k="pr-lewis-reveal"], [data-k="pr-lewis-settle"], [data-right]'), ...lead], FOOT_ROOM_PX)
          requestAnimationFrame(() => requestAnimationFrame(() => (snapOwn = false)))
        })
      // the head and rail stay pinned at the panel's top on a phone; what sticks under them starts below them (pinRoom)
      pinRoom(panel)
      // the fade under the pinned pieces follows the scroll the paint left (fix4, land item 9): a turn writes a new scroll
      // element at 0 with no scroll event, and the old element's flag drew the 12 px fade over the first line
      markScrolled(panel)
      const c = cueOf(s, local)
      if (c !== lastCue) {
        lastCue = c
        cueAt = performance.now()
      }
      ctx.cue.wake()
    }

    const update = (f: (s: State) => State) => store.update(f)
    const step = () => store.getState().step

    const onChange = (s: State, before: State) => {
      if (s.step !== before.step || s.entry !== before.entry) {
        // W6 (w6-code #11): the last card move's sentence belongs to its own G7.1; a new step or entry starts without it
        g71Said = ''
        local.boxes.clear()
        local.g51Moved = false
        local.g51Since = performance.now() + HAND_FREE_MS
        local.sup = supAt = -1
        tried = false
        // a new step or entry starts with its panel's own hand-back unset (land check M1: a second visit to F2-4 showed
        // its line and Next before H3.forms)
        handBack = null
        // D-0050: and with its foot back in the flow
        unpinFoot(panel)
      }
      // M-RIGHT: a right answer (or a right part of one) on the guided panel: its moment holds what leads on
      // (PM-2026-12-08-mright-scope's fallback, GUIDED_PHONE_KEEP off: a phone's guided panel runs as 38e6daa, no moment)
      const fresh = (!deskMode && !GUIDED_PHONE_KEEP) || standsDown(s, handBack === s.entry) ? null : freshRight(s, before)
      let release: (() => void) | null = null
      if (fresh) {
        lastRight = { entry: s.entry, ...fresh }
        if (fresh.step === 'G5.1') g51Kept = lastRight
        // a G4.1 level or a G3c electron while the step stays open: the board keeps taking the student's moves
        if (A.settled(s.answers[fresh.step]) || !['G4.1', 'G3c.move'].includes(fresh.step)) held = fresh.step
        momentDone = new Promise<void>((r) => (release = r))
      } else if (s.entry !== before.entry) {
        // a new entry: a moment of the last one ends with it, and its finish (the repaint, the scroll to the foot, the
        // focus) does not run on the new entry (review code r2, low)
        lastRight = null
        momentRun++
        held = null
        releaseRight(ctx)
      }
      // the shot starts before the panel's paint, so its first beat is not held back by the repaint (H5's B at 100 ms)
      if (!standsDown(s, handBack === s.entry)) shotsFor(ctx, s, before)
      paint(s, before)
      if (fresh && release) moment(s, before, release)
      judgeBoard(s, before)
      // F2-4's right fill: M-FOUND plays H3.forms and writes its line; once the shot is over the guided Next arrives
      if (A.f24Part(s) === 'fill' && s.answers.G3?.right && !before.answers.G3?.right) watchHandBack(s.entry, (g) => A.f24Part(g) === 'fill')
      // F2-5's fill: M-FOUND plays H3.apart and its verdict, line and card; once it is over the guided Next arrives (B1)
      if (A.f25Fill(s) && A.settled(s.answers.G3) && !A.settled(before.answers.G3)) watchHandBack(s.entry, (g) => A.f25Fill(g))
    }
    // ---- M-RIGHT: the right answer's moment (foundations/right.ts): the success haptic, the answered control's pop, mint
    // flash and sparks, the chips that turned right pop, the why-line in view; what leads on arrives when it is over
    let momentRun = 0
    const moment = (s: State, before: State, release: () => void) => {
      const token = ++momentRun
      const line = [...panel.querySelectorAll<HTMLElement>('[data-right]')].pop() ?? null
      const pressedEl = lastPressed(ctx)
      // (a done row is the panel's width: its value and check, not the row, are the answer; design gate r1)
      const doneRow = [...panel.querySelectorAll<HTMLElement>('.mo-row-done')].pop()
      const anchor = firstShown(pressedEl && (panel.contains(pressedEl) || regions.dock.contains(pressedEl) || pressedEl.closest('[data-region="board"]')) ? pressedEl : null, panel.querySelector('[data-state="right"]'), doneRow?.querySelector('b'), panel.querySelector('.mo-pop'), line?.querySelector('svg'), line)
      const was = new Map(chipsOf(before).map((c) => [c.key, c.state]))
      const chips = chipsOf(s).filter((c) => c.state === 'right' && was.get(c.key) !== 'right').map((c) => regions.checks.querySelector<HTMLElement>(`[data-chip="${c.key}"]`)).filter((x): x is HTMLElement => !!x)
      // the line in view on every size (a desktop panel scrolls too: G4's four sub-steps with their lines outgrow it)
      if (line && !h7Done(s)) {
        // (a phone with GUIDED_PHONE_KEEP off: M-SRC's snap with the new line as its kept piece, no roomy mode)
        if (deskMode || GUIDED_PHONE_KEEP) requestAnimationFrame(() => fitRight(panel, line, null, roomKey(s)))
        else
          requestAnimationFrame(() => {
            const sc = panel.querySelector<HTMLElement>('.mo-scroll')
            if (sc && line.isConnected) snapScroll(sc, true, [line], FOOT_ROOM_PX)
          })
      }
      const after = () => {
        if (token !== momentRun || ctx.signal.aborted) return
        // (a part judged while its step stays open, a G4.1 level or a G3c electron, held nothing: no cue below for it)
        const leadsOn = held !== null
        held = null
        const g = store.getState()
        paint(g, g)
        // the line stays in view and what leads on comes in under it (the foot, or the cue's target in the panel)
        const c = cueOf(g, local)
        const kept = [...panel.querySelectorAll<HTMLElement>('[data-right]')].pop() ?? null
        // with no cue yet (it is worked out on the next wake), the last control drawn under the line (a phone at 320x568:
        // G1a's total stepper stayed under the fold)
        const below = kept ? [...panel.querySelectorAll<HTMLElement>('[data-cue]')].filter((e) => kept.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING).pop() : undefined
        const target = panel.querySelector<HTMLElement>('.mo-footrow') ?? (c ? panel.querySelector<HTMLElement>(cueSelector(c)) : null) ?? below ?? null
        // (after H7 on O2 the panel keeps its own placing of H7's lines and Next: PM item 3)
        // (a phone with GUIDED_PHONE_KEEP off: the foot comes in as 38e6daa brings it when a step's answer lands, its paint
        // path `revealFoot(panel)` under "a phone: when a step's answer lands"; no fitRight, pin or cue)
        if (!deskMode && !GUIDED_PHONE_KEEP) revealFoot(panel)
        else if (kept && !h7Done(g)) {
          // (a line the panel has to scroll into view only now has not been read yet: the cue below waits a read pause)
          const kb = kept.getBoundingClientRect()
          const keptIn = kb.top >= 0 && kb.bottom <= window.innerHeight
          fitRight(panel, kept, target, roomKey(g))
          // D-0050: Next sticks to the panel's bottom on a phone when it and the line don't fit; a control under the
          // fold gets the cue below
          const sc = panel.querySelector<HTMLElement>('.mo-scroll')
          const foot = target?.closest<HTMLElement>('.mo-footrow')
          if (!deskMode && sc && foot) pinFoot(panel, sc, kept, foot, stickyEdge(sc) + PIN_EDGE_PX, FOOT_ROOM_PX)
          else if (!deskMode && sc && target && leadsOn) {
            // (a turn of the phone places it again at the new size: R-R3 C6)
            const at = momentRun
            const cueAgain = (): void => {
              const sc2 = panel.querySelector<HTMLElement>('.mo-scroll')
              if (at === momentRun && sc2 && kept.isConnected && target.isConnected) belowCue(panel, sc2, kept, target, cueAgain)
            }
            if (keptIn) belowCue(panel, sc, kept, target, cueAgain)
            else window.setTimeout(() => at === momentRun && kept.isConnected && belowCue(panel, sc, kept, target, cueAgain), readPause((kept.textContent ?? '').trim().length))
          }
        } else revealFoot(panel)
        // a keyboard user's focus left with the answered control: it goes to what leads on (design gate r1)
        focusOn(target)
        ctx.cue.wake()
      }
      // `end` runs before the hold lets go, so what leads on is drawn when `data-mo-right` leaves the root
      void rightMoment(ctx, { anchor, line, chips, end: after }).finally(() => {
        // whatever happened, nothing stays held (design gate r1: a throw must not strand the step)
        // (W6, w6-code #14: no paint after the module left)
        if (token === momentRun && held) {
          held = null
          if (!ctx.signal.aborted) paint(store.getState(), store.getState())
        }
        release()
      })
    }
    const watchHandBack = (entry: string | null, holds: (g: State) => boolean) => {
      const from = performance.now()
      let seen = false
      const tick = () => {
        // W6 (w6-code #14): the poll stops when the module leaves
        if (ctx.signal.aborted) return
        const g = store.getState()
        if (g.entry !== entry || !holds(g)) return
        const running = ctx.shots.running()
        if (running) seen = true
        // Still and the end-frame version play no shot: the line is down by the verdict's delay
        // M-RIGHT: and M-FOUND's right answer moment (its line and read pause) is over
        // (M-RIGHT: in Still the line is down at once, so the Next arrives at once too: "line and Next at once")
        const still = ctx.motion.fx().tier === 'still'
        const over = (seen ? !running : still || performance.now() - from > ms('verdictDelay') + ms('handoffQuiet')) && root.dataset.moRight === undefined
        if (!over) return void window.setTimeout(tick, ms('handoffPoll'))
        // one more poll, so M-FOUND's own paint at the film's end comes first
        window.setTimeout(() => {
          if (store.getState().entry !== entry) return
          handBack = entry
          paint(store.getState(), store.getState())
          // D-0050: on a phone the hand-back's Next sticks to the panel's bottom; the line above it and Next both fit
          // in view (G3 after F2-5 at 320x568: the pinned Next sat over the why-line)
          if (!deskMode && GUIDED_PHONE_KEEP)
            requestAnimationFrame(() => {
              const sc = panel.querySelector<HTMLElement>('.mo-scroll')
              const line = [...panel.querySelectorAll<HTMLElement>('[data-right]')].pop()
              const foot = panel.querySelector<HTMLElement>('.mo-footrow')
              if (sc && line && foot) pinFoot(panel, sc, line, foot, stickyEdge(sc) + PIN_EDGE_PX, FOOT_ROOM_PX)
              else revealFoot(panel)
            })
        }, ms('handoffPoll'))
      }
      window.setTimeout(tick, ms('handoffPoll'))
    }
    /** G3 is judged when the bank is empty and every electron is on the diagram (DS §4.7); G3c on each electron the
     *  student moves (steps-g1-g3.md §5.10). The board (M-DIAG) moves the electrons; the step rules judge them. */
    const judgeBoard = (s: State, before: State) => {
      if (s.entry !== before.entry || s.board.placed === before.board.placed) return
      const sp = A.speciesOf(s)
      if (!sp || !s.step) return
      if (s.step === 'G3' && A.stepMode(s, 'G3') !== 'filled' && !A.settled(s.answers.G3) && A.placedCount(s.board.placed) === fill(sp).electrons && s.board.bank === 0 && !sameFill(s.board.placed, s.lastWrong.G3)) {
        queueMicrotask(() => {
          tried = true
          update((x) => A.answer(x, { step: 'G3' }, { kind: 'fill', fill: x.board.placed }))
        })
      }
      if (s.step === 'G3c.move' && !A.settled(s.answers['G3c.move'])) {
        const d = A.placedCount(s.board.placed) - A.placedCount(before.board.placed)
        const level = A.changedLevel(before.board.placed, s.board.placed)
        if ((d === 1 || d === -1) && level) queueMicrotask(() => update((x) => A.answer(x, { step: 'G3c.move' }, { kind: 'change', delta: d as 1 | -1, level })))
      }
    }
    const unsub = store.subscribe(onChange)
    repaint = { panel: () => paint(store.getState(), store.getState()), checks: () => ctx.painter.paint('checks', checksHtml(store.getState())) }
    // a phone: every scroll ends on a piece boundary (PM item 9); the painter writes a new scroll element on a turn, so the
    // listener sits on the panel and catches scrolls from below (scroll does not bubble; capture does)
    // a phone: a scroll ends on a piece boundary (PM item 9), and only once the finger is off the glass, in the direction
    // of the last scroll (review pm-code M4: no jump under a held finger, no cut momentum). The painter writes a new
    // scroll element on a turn, so the listeners sit on the panel and catch scrolls from below (capture).
    let snapping = 0
    // a finger scroll: a scroll seen while a finger is down, with its momentum after the lift. Only that snaps; a scroll
    // the app or a script makes does not (review pm-code M4; a snap after a scripted scroll moved a control under a tap)
    let moved = false
    let lastTop = 0
    let dir = 0
    let scroller: HTMLElement | null = null
    const snapNow = () => {
      window.clearTimeout(snapping)
      const sc = scroller
      const g = store.getState()
      if (!sc || !moved || touching || !sc.isConnected || !g.step || g.step === 'G6' || g.screen) return
      moved = false
      snapOwn = true
      snapScroll(sc, dir > 0)
      requestAnimationFrame(() => requestAnimationFrame(() => (snapOwn = false)))
    }
    const hasScrollEnd = 'onscrollend' in window
    panel.addEventListener(
      'scroll',
      (e) => {
        const sc = e.target as HTMLElement
        if (!sc.classList?.contains('mo-scroll')) return
        // the fade under the pinned pieces shows once something has scrolled under them
        markScrolled(panel)
        // the snap's own scroll is not snapped again (no chain), G6 places its well itself (below), and only a guided
        // step snaps: never the lesson list (a snap there moved the list under a tap) or a foundations screen
        const g = store.getState()
        if (deskMode || snapOwn || g.step === 'G6' || !g.step || g.screen || standsDown(g, true)) return
        if (sc !== scroller) lastTop = 0
        dir = sc.scrollTop > lastTop ? 1 : sc.scrollTop < lastTop ? -1 : dir
        lastTop = sc.scrollTop
        scroller = sc
        if (touching) moved = true
        if (!moved) return
        window.clearTimeout(snapping)
        if (!touching && !hasScrollEnd) snapping = window.setTimeout(snapNow, motion.t.press)
      },
      { capture: true, signal: ctx.signal },
    )
    panel.addEventListener('scrollend', () => snapNow(), { capture: true, signal: ctx.signal })
    // W6-L05: the board sizes itself after the paint, which changes the panel's height (and the rail's rows with its
    // width), so the pinned pieces are measured again on every resize of a guided step's panel
    const pinWatch = new ResizeObserver(() => {
      fitRails(panel)
      const g = store.getState()
      if (g.mode === 'lessons' && g.step && !g.screen) pinRoom(panel)
    })
    pinWatch.observe(panel)
    // fix10: the rail's words are measured again once the display font has loaded (a fallback font's widths differ)
    void document.fonts?.ready.then(() => {
      if (!ctx.signal.aborted) fitRails(panel)
    })
    ctx.signal.addEventListener('abort', () => pinWatch.disconnect(), { once: true })
    for (const type of ['touchstart', 'pointerdown'] as const) panel.addEventListener(type, () => (touching = true), { capture: true, passive: true, signal: ctx.signal })
    for (const type of ['touchend', 'touchcancel', 'pointerup', 'pointercancel'] as const)
      window.addEventListener(
        type,
        (e) => {
          // a finger's touch ends at touchend or touchcancel: the browser fires pointercancel on a touch pointer as soon
          // as it takes the touch over for scrolling, which ended "touching" before the scroll, so no finger scroll
          // counted as moved and none was snapped after the lift (M-SRC landing, land item 9; probe in the M-SRC scratch)
          if (e instanceof PointerEvent && e.pointerType === 'touch') return
          if (!touching) return
          touching = false
          if (!moved) return
          // momentum may still run; scrollend (or the timer where it is missing) snaps once it stops
          window.clearTimeout(snapping)
          snapping = window.setTimeout(snapNow, motion.t.press)
        },
        { capture: true, passive: true, signal: ctx.signal },
      )
    paint(store.getState(), null)

    /** A stepper's value in the draft. */
    const bump = (id: string, d: number) => {
      const s = store.getState()
      const st = s.step
      if (s.entry === 'item:PR-O2-LEWIS' && id === 'lewis') {
        const cur = s.draft['item:PR-O2-LEWIS']
        const v = Math.max(0, Math.min(10, (cur?.kind === 'number' ? cur.value : 0) + d))
        return update((x) => A.setDraft(x, { item: 'PR-O2-LEWIS' }, { kind: 'number', value: v }))
      }
      if (!st) return
      const sp = A.speciesOf(s)!
      const cur = s.draft[st]
      if (st === 'G1a') {
        const n = cur?.kind === 'atoms' ? (cur.counts[sp.atoms[0]] ?? 0) : 0
        const v = n + d
        if (v < 0 || v > 10) return nudge(id)
        return update((x) => A.setDraft(x, { step: st }, { kind: 'atoms', counts: { [sp.atoms[0]]: v } }))
      }
      // from "?", + sets the first step and − sets 0
      const from = (v: number | null | undefined) => (v === null || v === undefined ? (d > 0 ? 0 : -d) : v)
      if (st === 'G4.2') {
        const nb = cur?.kind === 'tallies' ? cur.bonding : null
        const na = cur?.kind === 'tallies' ? cur.antibonding : null
        const next = id === 'bonding' ? { bonding: Math.max(0, Math.min(16, from(nb) + d)), antibonding: na } : { bonding: nb, antibonding: Math.max(0, Math.min(16, from(na) + d)) }
        local.boxes.add(id)
        return update((x) => A.setDraft(x, { step: st }, { kind: 'tallies', ...next }))
      }
      if (st === 'G4.3') {
        const v = from(cur?.kind === 'number' ? cur.value : null) + d
        if (v < 0 || v > 4) return nudge(id)
        return update((x) => A.setDraft(x, { step: st }, { kind: 'number', value: v }))
      }
      if (st === 'G5.1' && id === 'unpaired') {
        const v = Math.max(0, Math.min(8, from(cur?.kind === 'number' ? cur.value : null) + d))
        local.boxes.add(id)
        return update((x) => A.setDraft(x, { step: st }, { kind: 'number', value: v }))
      }
      if (st === 'G5.1') {
        const counts = cur?.kind === 'levels' ? { ...cur.counts } : {}
        const v = Math.max(0, Math.min(4, from((counts as Record<string, number>)[id]) + d))
        local.boxes.add(id)
        return update((x) => A.setDraft(x, { step: st }, { kind: 'levels', counts: { ...counts, [id]: v } }))
      }
    }
    const nudge = (id: string) => {
      const el = panel.querySelector<HTMLElement>(`[data-cue="stepper:${id}"]`)
      el?.animate([{ translate: '0 0' }, ...motion.px.nudge.map((x) => ({ translate: `${x}px 0` }))], { duration: motion.t.nudge })
    }

    const check = () => {
      const s = store.getState()
      tried = true
      if (s.entry === 'item:PR-O2-LEWIS' && !A.settled(s.answers['item:PR-O2-LEWIS'])) {
        const d = s.draft['item:PR-O2-LEWIS'] ?? { kind: 'number', value: 0 }
        return update((x) => A.answer(x, { item: 'PR-O2-LEWIS' }, d))
      }
      const st = s.step
      if (!st) return
      const sp = A.speciesOf(s)!
      let d = s.draft[st]
      if (st === 'G1a' && !d) d = { kind: 'atoms', counts: { [sp.atoms[0]]: 0 } }
      // a stepper still on "?" is not an answer: Check nudges and costs nothing (review w4b-mguided-code M3)
      if (st === 'G4.2' && (d?.kind !== 'tallies' || d.bonding === null || d.antibonding === null)) return nudge(d?.kind === 'tallies' && d.bonding !== null ? 'antibonding' : 'bonding')
      if (st === 'G4.3' && d?.kind !== 'number') return nudge('bond-order')
      // G7.1's start order is never an answer until a card has moved (review w4b-mguided-code B2)
      if (st === 'G7.1' && d?.kind === 'ranking' && JSON.stringify(d.groups.flat()) === JSON.stringify(A.g71Start(A.seriesOf(s)!))) return nudge('cards')
      if (st === 'G5.1' && A.stepMode(s, 'G5.1') !== 'faded') d = { kind: 'marks', marks: s.board.marks }
      if (st === 'G5.1' && A.stepMode(s, 'G5.1') === 'faded') {
        const rec = s.answers['G5.1']
        if (!A.levelsDone(s)) {
          const open = fill(sp).tally.filter((y) => y.n > 0 && !rec?.parts?.[y.level]?.right && (rec?.parts?.[y.level]?.tries ?? 0) < 3)
          if (d?.kind !== 'levels' || open.some((x) => d!.kind === 'levels' && d!.counts[x.level] === undefined)) return nudge(open[0]?.level ?? 'unpaired')
          const counts: Record<string, number> = {}
          for (const x of open) counts[x.level] = d.counts[x.level]!
          d = { kind: 'levels', counts }
        } else if (d?.kind !== 'number') return nudge('unpaired')
      }
      if (st === 'G7.1' && !d) d = { kind: 'ranking', groups: A.seriesOf(s)!.map((m) => [moKey(m)]) }
      if (st === 'G7.1' && d?.kind === 'ranking') d = { kind: 'ranking', groups: d.groups.flat().map((k) => [k]) }
      if (!d) return
      const ans = d
      local.boxes.clear()
      const was = store.getState()
      update((x) => A.answer(x, { step: st }, ans))
      const now = store.getState()
      const rec = now.answers[st]
      if (now === was) return
      // S1 on a right answer, unless its shot fires its own; a wrong answer has no haptic (DS §9 D7)
      // M-RIGHT: a right answer's haptic is its moment's (onChange, foundations/right.ts); a wrong one has none (DS §9 D7)
      void rec
    }

    const pick = (v: string) => {
      const s = store.getState()
      const st = s.step
      if (!st) return
      tried = true
      // M-RIGHT: the haptic of a right pick is its moment's (onChange)
      update((x) => A.answer(x, { step: st }, { kind: 'choice', value: v }))
    }

    panel.addEventListener(
      'click',
      (e) => {
        const mini = (e.target as HTMLElement).closest<HTMLElement>('.mo-mini-pick[data-order]')
        if (mini && panel.contains(mini) && !A.settled(store.getState().answers.G2)) return pick(mini.dataset.order!)
        const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')
        if (!el || !panel.contains(el) || (el as HTMLButtonElement).disabled) return
        const act = el.dataset.act!
        const v = el.dataset.v ?? ''
        const s = store.getState()
        switch (act) {
          // ---- M-MAP (lead 2026-11-29), seams 1 and 3: the map's rows and its done buttons are the map part's
          case 'map':
            if (el.closest('.mo-done, .mo-map, .mo-mapnote')) return
            return update((x) => A.toMap(x))
          // ---- end M-MAP
          case 'inc':
          case 'dec':
            return bump(el.dataset.id!, (act === 'inc' ? 1 : -1) * Number(el.dataset.step ?? 1))
          case 'check':
            return check()
          case 'pick':
            return pick(v)
          case 'predict':
            return update((x) => A.commitHook(x, v))
          case 'worked':
            return update((x) => A.predictWorked(x, v))
          case 'hint':
            return s.step ? update((x) => A.useHint(x, { step: s.step! })) : undefined
          case 'next': {
            const btnEl = el
            const was = store.getState()
            update((x) => A.next(x))
            // ---- M-MAP (lead 2026-11-29), seam 4: the map part plays every gate's shot (H9, its parts, H10)
            void was
            // ---- end M-MAP
            void btnEl
            return
          }
          case 'term':
          case 'backspace':
          case 'sup':
          case 'supn':
            return g6(act, el)
          case 'up':
          case 'down':
            return moveCard(v, act === 'up' ? -1 : 1)
          case 'h7next': {
            // the phone's Next after H7 opens G5.2; this press is G5.2's t = 0 (§8.1 D)
            h7NextDone.add(h7Key(s))
            tried = false
            return paint(store.getState(), { ...store.getState(), step: 'G5.1' })
          }
          case 'sheet': {
            // the phone sheet's handle hides the card; its tab shows it again (steps-g1-g3.md §1.2 rule 6)
            const card = panel.querySelector<HTMLElement>('.mo-coach[data-sheet="always"]')
            if (v === 'open') sheetOpen = card?.dataset.k ?? null
            else sheetHidden = v === 'hide' ? (card?.dataset.k ?? null) : null
            return paint(store.getState(), store.getState())
          }
        }
      },
      { signal: ctx.signal },
    )
    panel.addEventListener(
      'input',
      (e) => {
        const el = e.target as HTMLInputElement
        if (el.dataset.act !== 'type') return
        const st = step()
        if (st !== 'G1b') return
        const n = el.value.trim() === '' ? NaN : Number(el.value)
        typing = true
        update((x) => A.setDraft(x, { step: 'G1b' }, { kind: 'number', value: Number.isFinite(n) ? n : NaN }))
        // the input keeps its focus and caret across the redraw (the painter keeps a control with the same data-key: withKeys)
      },
      { signal: ctx.signal },
    )
    panel.addEventListener(
      'keydown',
      (e) => {
        const el = e.target as HTMLElement
        if (e.key === 'Enter' && el.matches('input[data-act="type"]')) {
          e.preventDefault()
          check()
        }
        if (/^[1-3]$/.test(e.key) && !el.matches('input')) {
          const s = store.getState()
          const btns = [...panel.querySelectorAll<HTMLButtonElement>('.mo-choices button:not(:disabled)')]
          const b = btns[Number(e.key) - 1]
          if (b && (s.step === 'G4.4' || s.step === 'G5.2' || s.step === 'G3c.dir')) b.click()
        }
      },
      { signal: ctx.signal },
    )

    const g6 = (act: string, el: HTMLElement) => {
      const s = store.getState()
      if (s.step !== 'G6') return
      // the student's first move stops the hand (DS §4.12; design r1 minor)
      tried = true
      const sp = A.speciesOf(s)!
      const cur = s.draft.G6
      const terms = cur?.kind === 'config' ? [...cur.terms] : A.stepMode(s, 'G6') === 'faded' ? fill(sp).config.map((x) => ({ level: x.level as string, count: null as number | null })) : []
      if (act === 'term') {
        // any chip: the engine judges an empty level or a 1s term (W-MO-96, W-MO-07); a chip already written goes back
        const next = g6Edit(terms, 'term', el.dataset.v!)
        terms.splice(0, terms.length, ...next)
      }
      // a removed term closes its number row (review pm-code B1)
      if (act === 'backspace' || act === 'unterm' || act === 'term') local.sup = supAt = -1
      if (act === 'backspace') terms.pop()
      if (act === 'unterm') terms.splice(Number(el.dataset.i), 1)
      if (act === 'sup') local.sup = supAt = Number(el.dataset.i)
      if (act === 'supn') {
        const i = local.sup >= 0 ? local.sup : terms.findIndex((x) => x.count === null)
        if (i < 0 || !terms[i]) return
        terms[i] = { ...terms[i]!, count: Number(el.dataset.v) }
        local.sup = supAt = -1
      }
      update((x) => A.setDraft(x, { step: 'G6' }, { kind: 'config', terms: terms as never }))
    }
    const moveCard = (k: string, d: number) => {
      const s = store.getState()
      const cur = s.draft['G7.1']
      const order = cur?.kind === 'ranking' ? cur.groups.flat() : A.seriesOf(s)!.map(moKey)
      const i = order.indexOf(k)
      const j = i + d
      if (i < 0 || j < 0 || j >= order.length) return
      ;[order[i], order[j]] = [order[j]!, order[i]!]
      tried = true
      const m = A.seriesOf(s)!.find((x) => moKey(x) === k)
      g71Said = m ? t('w.g7-1.aria.moved', { S: formula(m), i: j + 1, n: order.length }) : ''
      update((x) => A.setDraft(x, { step: 'G7.1' }, { kind: 'ranking', groups: order.map((y) => [y]) }))
    }

    /** In G3 the board names its own place to act and draws its glow (M-DIAG's boardCue and boardCueFrame). */
    const board = Diagram as unknown as { boardCue?: () => string | null; boardCueFrame?: (now: number, box: DOMRect, free: boolean) => CueFrame | null }
    const boardStep = () => {
      const s = store.getState()
      // a second hint names its orbital, and that orbital is the place to act (steps-g1-g3.md §5.9)
      // F2-4's app move and its line hold the board, so Next is the place to act there (land check M3)
      return s.step === 'G3' && !A.groupDone(s) && A.f24Part(s) !== 'move1' && A.f24Part(s) !== 'line' && (s.hints.G3 ?? 0) < 2 && typeof board.boardCue === 'function'
    }
    // ---- M-GUIDED (lead 2026-11-28): G4.1 drops and G5.1 marks on the board (steps-g4-g7.md §4.1, §5.1)
    // the whole board region listens (the collapsed dock sits over the lowest row on a phone from G4 on); targets come
    // from the board's report by position, so whatever element is on top, the level or orbital under the point answers
    const boardHost = ctx.hosts.board
    const boardRegion = root.querySelector<HTMLElement>('[data-region="board"]') ?? boardHost
    const report = () => Diagram.diagramPart.diagram?.() ?? null
    const inBox = (p: { x: number; y: number }, b: { x: number; y: number; w: number; h: number }, padY = 0) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y - padY && p.y <= b.y + b.h + padY
    const still = () => ctx.motion.fx().tier === 'still'
    /** The filled level under a point (its bar and the row around it). */
    const levelAt = (p: { x: number; y: number }) => {
      const r = report()
      return r?.levels.find((v) => v.orbitals.some((o) => inBox(p, o.hit)) || inBox(p, v.box, 14)) ?? null
    }
    const rectOf = (el: Element | null): Rect | null => {
      const b = el?.getBoundingClientRect()
      return b ? { left: b.left, top: b.top, right: b.right, bottom: b.bottom } : null
    }
    const boxEl = (kind: string) => root.querySelector<HTMLElement>(`.mo-countbox[data-box="${kind}"]`)
    const g41Open = () => {
      const s = store.getState()
      return s.step === 'G4.1' && A.stepMode(s, 'G4.1') === 'asked' && !A.settled(s.answers['G4.1'])
    }
    const g51Open = () => {
      const s = store.getState()
      return s.step === 'G5.1' && A.stepMode(s, 'G5.1') !== 'faded' && !A.worked(s) && !A.settled(s.answers['G5.1'])
    }
    const filled = (id: string) => (A.speciesOf(store.getState()) ? fill(A.speciesOf(store.getState())!).tally.some((x) => x.level === id && x.n > 0) : false)
    const sorted = (id: string) => {
      const a = store.getState().answers['G4.1']?.answer
      return a?.kind === 'sort' && !!a.sort[id as LevelId]
    }
    const shake = (el: Element | null, px: readonly number[] = motion.px.shake) => {
      if (!el || still()) return
      ;(el as HTMLElement).animate([{ translate: '0 0' }, ...px.map((x) => ({ translate: `${x}px 0` }))], { duration: px === motion.px.shake ? motion.t.enter : motion.t.nudge })
    }
    /** A drop on a box: judged on the spot (checkSort); a right drop flies the copy into the box, a wrong one returns it. */
    const drop = (level: string, kind: 'bonding' | 'antibonding', ghost: HTMLElement | null) => {
      tried = true
      local.g41 = null
      const before = store.getState().answers['G4.1']?.parts?.[level]
      update((x) => A.sortLevel(x, level as LevelId, kind))
      const p = store.getState().answers['G4.1']?.parts?.[level]
      // a right drop flies into its box; a level handed over on its third miss is moved as an end frame, with no
      // flight, no shake and no haptic (§4.1 row 6; wrong-ideas.md §1.4a; review r2 N5)
      const right = !!p?.right
      const handed = !right && (p?.tries ?? 0) >= 3
      const box = boxEl(kind)
      if (ghost) {
        if (right && box && !still()) {
          const b = box.getBoundingClientRect()
          const g = ghost.getBoundingClientRect()
          ghost.animate([{ transform: 'translate(0,0) scale(1)', opacity: 0.78 }, { transform: `translate(${b.left + b.width / 2 - g.left - g.width / 2}px, ${b.top + b.height / 2 - g.top - g.height / 2}px) scale(0.3)`, opacity: 0 }], { duration: motion.t.slide, easing: 'ease' }).onfinish = () => ghost.remove()
        } else ghost.remove()
      }
      if (p && !p.right && !handed && p !== before) shake(levelEl(level))
      if (right) ctx.feel('land')
      drawMarks()
    }
    const levelEl = (level: string) => boardHost.querySelector(`.mo-levelbox[data-cue="level:${level}"]`)
    let drag: { level: string; start: { x: number; y: number }; id: number; touch: boolean; ghost: HTMLElement | null; zone: 'bonding' | 'antibonding' | null } | null = null
    boardRegion.addEventListener(
      'pointerdown',
      (e) => {
        if (!g41Open() || e.button > 0) return
        // a second finger sends the copy back (§4.1)
        if (drag) {
          drag.ghost?.remove()
          drag = null
          for (const k of ['bonding', 'antibonding']) boxEl(k)?.removeAttribute('data-over')
          return
        }
        const p = { x: e.clientX, y: e.clientY }
        const lv = levelAt(p)
        if (!lv) return
        if (!filled(lv.id)) return shake(levelEl(lv.id), motion.px.nudge)
        if (sorted(lv.id)) return
        e.preventDefault()
        drag = { level: lv.id, start: p, id: e.pointerId, touch: e.pointerType === 'touch', ghost: null, zone: null }
      },
      { signal: ctx.signal, capture: true },
    )
    window.addEventListener(
      'pointermove',
      (e) => {
        if (!drag || e.pointerId !== drag.id) return
        const p = { x: e.clientX, y: e.clientY }
        const far = Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > (drag.touch ? 8 : 6)
        if (!drag.ghost && !far) return
        const lv = report()?.levels.find((v) => v.id === drag!.level)
        if (!drag.ghost && lv) {
          const g = document.createElement('div')
          g.className = 'mo-g41-ghost'
          g.style.width = `${lv.box.w}px`
          g.innerHTML = lbl(levelText(drag.level as LevelId))
          ctx.fx.append(g)
          drag.ghost = g
          ctx.feel('tick')
        }
        if (!drag.ghost) return
        const fx = ctx.fx.getBoundingClientRect()
        const y = p.y - (drag.touch ? 40 : 0)
        drag.ghost.style.transform = `translate(${p.x - fx.left - drag.ghost.offsetWidth / 2}px, ${y - fx.top - 14}px)`
        const bond = rectOf(boxEl('bonding'))
        const anti = rectOf(boxEl('antibonding'))
        const zone = bond && anti ? boxAt({ x: p.x, y }, bond, anti, drag.zone, window.matchMedia('(max-width: 880px)').matches) : null
        if (zone !== drag.zone) {
          drag.zone = zone
          for (const k of ['bonding', 'antibonding']) boxEl(k)?.toggleAttribute('data-over', zone === k)
          if (zone) ctx.feel('tick')
        }
      },
      { signal: ctx.signal },
    )
    const endDrag = (e: PointerEvent, cancel = false) => {
      if (!drag || e.pointerId !== drag.id) return
      const d = drag
      drag = null
      for (const k of ['bonding', 'antibonding']) boxEl(k)?.removeAttribute('data-over')
      if (!d.ghost) {
        // a tap: the level is chosen, and both boxes pulse once (the tap path)
        if (cancel) return
        local.g41 = d.level
        drawMarks()
        for (const k of ['bonding', 'antibonding']) if (!still()) boxEl(k)?.animate([{ scale: '1' }, { scale: '1.04' }, { scale: '1' }], { duration: motion.t.pop })
        return
      }
      if (d.zone && !cancel) return drop(d.level, d.zone, d.ghost)
      // released away from both boxes: the copy goes back, no try used
      d.ghost.remove()
    }
    window.addEventListener('pointerup', (e) => endDrag(e), { signal: ctx.signal })
    window.addEventListener('pointercancel', (e) => endDrag(e, true), { signal: ctx.signal })
    // G5.1: a tap on an orbital marks or unmarks its electron (the half under the tap when it holds two)
    boardRegion.addEventListener(
      'click',
      (e) => {
        if (!g51Open()) return
        const p = { x: e.clientX, y: e.clientY }
        const o = report()?.levels.flatMap((v) => v.orbitals).find((x) => inBox(p, x.hit))
        if (!o) return
        const spot = spotAt((p.x - o.box.x) / Math.max(1, o.box.w), o.electrons.length)
        if (!spot) return shake(boardHost.querySelector(`.mo-hit[data-slot="${o.key}"]`), motion.px.nudge)
        tried = true
        update((x) => A.toggleMark(x, { key: o.key as never, spot }))
        ctx.feel('tick')
      },
      { signal: ctx.signal },
    )
    // keys: B or A sends the focused level (G4.1); Space marks the focused orbital's electron (G5.1)
    boardHost.addEventListener(
      'keydown',
      (e) => {
        const hit = (e.target as HTMLElement).closest<HTMLElement>('.mo-hit')
        if (!hit) return
        const key = hit.dataset.slot!
        const level = key.replace(/-[yz]$/, '')
        if (g41Open() && (e.key === 'b' || e.key === 'B' || e.key === 'a' || e.key === 'A')) {
          e.preventDefault()
          if (filled(level) && !sorted(level)) drop(level, e.key.toLowerCase() === 'b' ? 'bonding' : 'antibonding', null)
          return
        }
        const n = (store.getState().board.placed as Record<string, readonly string[] | undefined>)[key]?.length ?? 0
        // ← and → step between the two spots of a full orbital first, then on to the next orbital (the board's keys)
        if (g51Open() && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && n === 2) {
          const want = e.key === 'ArrowRight' ? 'right' : 'left'
          if (local.spot !== want) {
            e.preventDefault()
            e.stopPropagation()
            local.spot = want
            return
          }
        }
        if (g51Open() && (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown')) local.spot = e.key === 'ArrowLeft' ? 'right' : 'left'
        if (g51Open() && e.key === ' ') {
          e.preventDefault()
          const spot = spotAt(local.spot === 'right' ? 1 : 0, n)
          if (spot) update((x) => A.toggleMark(x, { key: key as never, spot }))
        }
      },
      { signal: ctx.signal, capture: true },
    )
    // the bands behind sorted levels, the chosen level's ring and the unpaired rings (HTML over the still SVG)
    const overlay = document.createElement('div')
    overlay.className = 'mo-g-overlay'
    ctx.fx.prepend(overlay)
    // G4.1's bands sit under the level and its electrons, inside the tray below the board's stage (DS §3 Bands: "behind
    // each level only"; design r1), at full opacity
    const bandLayer = document.createElement('div')
    bandLayer.className = 'mo-g-bands'
    bandLayer.setAttribute('aria-hidden', 'true')
    function drawMarks() {
      const s = store.getState()
      const r = report()
      const fx = ctx.fx.getBoundingClientRect()
      const parts: string[] = []
      const bands: string[] = []
      const tray = boardHost.querySelector<HTMLElement>('.mo-tray')
      if (tray && bandLayer.parentElement !== tray) tray.insertBefore(bandLayer, tray.querySelector('.mo-stage'))
      const tr = tray?.getBoundingClientRect() ?? fx
      const sort = s.answers['G4.1']?.answer?.kind === 'sort' ? s.answers['G4.1'].answer.sort : {}
      const g = A.groupOf(s.step ?? 'G1a')
      if (r && ['G4', 'G5'].includes(g)) {
        for (const v of r.levels) {
          const kind = sort[v.id as LevelId] ?? (g !== 'G4' || A.settled(s.answers['G4.1']) ? (fill(A.speciesOf(s)!).tally.some((x) => x.level === v.id && x.n > 0) ? (v.id.endsWith('-star') ? 'antibonding' : 'bonding') : null) : null)
          if (kind && s.step === 'G4.1') bands.push(`<span class="mo-band" data-kind="${kind}" style="left:${v.box.x - tr.left - 8}px;top:${v.box.y - tr.top - 6}px;width:${v.box.w + 16}px;height:${v.box.h + 12}px"></span>`)
          if (local.g41 === v.id && s.step === 'G4.1') parts.push(`<span class="mo-chosen" style="left:${v.box.x - fx.left - 10}px;top:${v.box.y - fx.top - 10}px;width:${v.box.w + 20}px;height:${v.box.h + 20}px"></span>`)
        }
        const wrong = s.lastWrong['G5.1']
        // after H7 the rings stay on the lone π*2p electrons, the student's marks or (handed over, faded) the answer's
        const h7 = h7Done(s)
        const lone = fill(A.speciesOf(s)!).tally.length ? r.levels.flatMap((v) => v.orbitals).filter((o) => o.electrons.length === 1).map((o) => ({ key: o.key, spot: 'left' as const })) : []
        const marks = h7 && !s.board.marks.length ? lone : s.board.marks
        for (const m of s.step === 'G5.1' || g === 'G5' ? marks : []) {
          const o = r.levels.flatMap((v) => v.orbitals).find((x) => x.key === m.key)
          if (!o) continue
          const pair = o.electrons.length === 2
          const phone = window.matchMedia('(max-width: 880px)').matches
          // two arrows sit at center ± 7 (± 5.5 phone); a ring on one of a pair sits 4 (3) px outward of its arrow (§5.1 m4)
          const dx = pair ? (m.spot === 'left' ? -1 : 1) * (phone ? 8.5 : 11) : 0
          const size = pair ? (phone ? 18 : 22) : phone ? 23 : 30
          // a marked paired electron turns strawDeep with a cross after Check, until the student's next tap
          const bad = pair && wrong?.kind === 'marks' && !A.settled(s.answers['G5.1']) && JSON.stringify([...wrong.marks].map((x) => `${x.key}:${x.spot}`).sort()) === JSON.stringify([...s.board.marks].map((x) => `${x.key}:${x.spot}`).sort())
          parts.push(`<span class="mo-uring" data-bad="${bad ? 1 : 0}" style="left:${o.box.x + o.box.w / 2 + dx - size / 2 - fx.left}px;top:${o.box.y + o.box.h / 2 - 8 - size / 2 - fx.top}px;width:${size}px;height:${size}px">${bad ? ICON.cross : ''}</span>`)
        }
      }
      // H7's still pieces (steps-g4-g7.md §8.1): the connector from the rings and the "2 unpaired" label, held unseen
      // until H7's film puts their entrances on (h7Hold)
      if (r && h7Done(s)) {
        const os = r.levels.flatMap((v) => v.orbitals).filter((o) => o.electrons.length === 1).sort((a, b) => a.box.x - b.box.x)
        if (os.length === 2) {
          const phone = window.matchMedia('(max-width: 880px)').matches
          const size = phone ? 23 : 30
          const c = os.map((o) => ({ x: o.box.x + o.box.w / 2 - fx.left, top: o.box.y + o.box.h / 2 - 8 - size / 2 - fx.top, bar: o.box.y + o.box.h / 2 - fx.top, right: o.box.x + o.box.w - fx.left }))
          const hideStyle = h7Hold ? 'opacity:0;' : ''
          if (phone) {
            const left = c[1]!.right + 6
            const mid = c[1]!.bar - 22
            parts.push(`<span class="mo-h7-label is-phone" style="${hideStyle}left:${left}px;top:${mid - 17}px"><b>2</b><em>${esc(t('w.g5-1.h7.label-phone').split(' / ')[1] ?? '')}</em></span>`)
            const d = c.map((p) => `M${p.x} ${p.top}V${mid}`).join('') + `M${c[0]!.x} ${mid}H${left}`
            parts.push(`<svg class="mo-h7-conn" width="${fx.width}" height="${fx.height}" style="${hideStyle}transform-origin:${c[0]!.x}px 0"><path d="${d}"/></svg>`)
          } else {
            const left = c[1]!.x
            const bottom = Math.min(c[0]!.top, c[1]!.top) - 6
            // the pill's bottom edge sits 6 px above the right ring's top (§8.1; PM item 4), whatever its height
            parts.push(`<span class="mo-h7-label" style="${hideStyle}left:${left}px;top:${bottom}px;translate:0 -100%">${esc(t('w.g5-1.h7.label'))}</span>`)
            const d = `M${c[0]!.x} ${c[0]!.top}L${left + 12} ${bottom}M${c[1]!.x} ${c[1]!.top}L${left + 28} ${bottom}`
            parts.push(`<svg class="mo-h7-conn" width="${fx.width}" height="${fx.height}" style="${hideStyle}transform-origin:${c[0]!.x}px 0"><path d="${d}"/></svg>`)
          }
        }
      }
      overlay.innerHTML = parts.join('')
      const bandHtml = bands.join('')
      if (bandLayer.innerHTML !== bandHtml) bandLayer.innerHTML = bandHtml
      // desktop G4.1: the count boxes sit in the board's dock row, centered under the tray and clear of its lip (design
      // r1: never over the lip or the window's edge)
      const slot = ctx.regions.dock.querySelector<HTMLElement>(':scope > .mo-guided-slot')
      if (slot && slot.childElementCount && tray && deskMode) {
        const host = slot.offsetParent?.getBoundingClientRect()
        if (host) {
          const w = Math.min(420, tr.width - 48)
          slot.style.cssText = `position:absolute;z-index:4;width:${w}px;left:${tr.left + tr.width / 2 - w / 2 - host.left}px;top:${tr.bottom + 14 - host.top}px`
        }
      } else if (slot) slot.style.cssText = ''
    }
    // W6 (w6-code #14): both subscriptions end with the mount
    const unsubMarks = store.subscribe(() => requestAnimationFrame(() => !ctx.signal.aborted && drawMarks()))
    ctx.signal.addEventListener('abort', unsubMarks, { once: true })
    // while G4.1 or G5.1 takes board input, the root says so: the board region takes no browser pan, and the dock
    // (collapsed over a phone's lowest row from G4 on) lets presses through to the level under it (mo.css)
    const markInput = () => {
      if (g41Open() || g51Open()) root.dataset.moBoardInput = g41Open() ? 'g41' : 'g51'
      else delete root.dataset.moBoardInput
    }
    const unsubInput = store.subscribe(markInput)
    ctx.signal.addEventListener('abort', unsubInput, { once: true })
    markInput()
    // after a resize the board redraws on its next frame; the overlay follows one frame later (review r2 N3)
    window.addEventListener('resize', () => requestAnimationFrame(() => requestAnimationFrame(drawMarks)), { signal: ctx.signal })
    // a tap on a box after a level is chosen sends it there (the tap path)
    root.addEventListener(
      'click',
      (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>('.mo-countbox[data-box]')
        if (!b || !g41Open()) return
        e.stopPropagation()
        if (local.g41) drop(local.g41, b.dataset.box as 'bonding' | 'antibonding', null)
        else if (!still()) b.animate([{ scale: '1' }, { scale: '1.04' }, { scale: '1' }], { duration: motion.t.pop })
      },
      { signal: ctx.signal },
    )

    live = {
      // while a step shot runs the next control waits, and so does its glow (design r1)
      // W2: a foundations screen's cue is its own, even while that part has nothing to point at
      cue: () => (store.getState().screen || stage?.hold || held || root.dataset.moH7 ? null : boardStep() ? (board.boardCue!() ?? cueOf(store.getState(), local)) : cueOf(store.getState(), local)),
      checks: () => checksOf(store.getState()),
      frame: (now, box, free) => {
        if (store.getState().screen) return null
        if (boardStep() && typeof board.boardCueFrame === 'function') {
          const f = board.boardCueFrame(now, box, free)
          if (f) return f
        }
        const g = store.getState()
        if (g.step === 'G5.1' && A.stepMode(g, 'G5.1') !== 'faded' && !local.g51Moved && (g.board.marks.length > 0 || (local.g51Since && now - local.g51Since > G51_MOVE_MS))) local.g51Moved = true
        // nothing glows while H7 plays or the foot waits for a shot (the next control arrives with the shot's end)
        if (root.dataset.moH7 || stage?.hold) return null
        const name = cueOf(g, local)
        if (!name) return null
        // the glow waits for its control's entrance to end (DS §4.12: on a control that can be pressed; design r1)
        const enter = panel.dataset.moTurn ? TURN_MS + 50 : ENTER_MS
        if (now - cueAt < enter) return { halos: [], hand: null, carry: null, line: null, again: cueWait({ now, cueAt, enter, handFree: false, choices: 0, g51Since: null, still: false }) }
        const els = [...root.querySelectorAll<HTMLElement>(cueSelector(name))].filter((x) => x.getBoundingClientRect().width > 0)
        if (!els.length) return null
        const frame: CueFrame = { halos: [], hand: null, carry: null, line: null }
        // G5.1: one rounded halo around the MO column, never one per orbital (§5.1); in Still the move to Check is a wait
        if (name === 'slots' && g.step === 'G5.1') {
          const rs = els.map((el) => el.getBoundingClientRect())
          const l = Math.min(...rs.map((r) => r.left))
          const tp = Math.min(...rs.map((r) => r.top))
          frame.halos.push({ left: l - box.left - 6, top: tp - box.top - 6, width: Math.max(...rs.map((r) => r.right)) - l + 12, height: Math.max(...rs.map((r) => r.bottom)) - tp + 12, radius: 18 })
          frame.again = cueWait({ now, cueAt, enter, handFree: false, choices: 0, g51Since: local.g51Since || null, still: false })
          return frame
        }
        // G7: one halo around the rail, never one per card (design r1); W6 GD5: a group of choices in the panel gets one
        // halo around the group too (one per choice overlapped where the choices meet, drawn twice there)
        if ((name === 'cards' && (g.step === 'G7.1' || g.step === 'G7.2')) || (name === 'choices' && els.length > 1 && els.every((x) => panel.contains(x)))) {
          const rs = els.map((el) => el.getBoundingClientRect())
          const l = Math.min(...rs.map((r) => r.left))
          const tp = Math.min(...rs.map((r) => r.top))
          frame.halos.push({ left: l - box.left - 5, top: tp - box.top - 5, width: Math.max(...rs.map((r) => r.right)) - l + 10, height: Math.max(...rs.map((r) => r.bottom)) - tp + 10, radius: 20 })
        } else
          for (const el of els) {
            const b = el.getBoundingClientRect()
            frame.halos.push({ left: b.left - box.left - 5, top: b.top - box.top - 5, width: b.width + 10, height: b.height + 10, radius: 14 })
          }
        // the hand points at a panel question from the panel's left edge on desktop, until the first try (§1.4)
        const desktop = window.matchMedia('(min-width: 881px)').matches
        const still = ctx.motion.fx().tier === 'still'
        // A group of choices: the hand pokes each one in turn with the same hold, starting at a place that changes from
        // problem to problem, so the demo never singles out an answer (review w4b-mguided-code B4; steps-g1-g3.md §4.3,
        // DS §4.12). No hand in G7.2 (§7.2), during a prediction or a worked pick (MO7), and none in Still past one frame.
        const st = store.getState()
        const quiet = handQuiet(st)
        const inPanel = els.filter((x) => panel.contains(x))
        // Still: the hand's wait after a step opens is the one change the frame makes on its own (kit cue `again`)
        // G4.1: the lowest unsorted level glows with both boxes (one halo around the pair)
        if (st.step === 'G4.1') {
          const a = boxEl('bonding')?.getBoundingClientRect()
          const b = boxEl('antibonding')?.getBoundingClientRect()
          if (a && b && a.width) frame.halos.push({ left: Math.min(a.left, b.left) - box.left - 5, top: Math.min(a.top, b.top) - box.top - 5, width: Math.max(a.right, b.right) - Math.min(a.left, b.left) + 10, height: Math.max(a.bottom, b.bottom) - Math.min(a.top, b.top) + 10, radius: 16 })
        }
        // every timed change of this frame (the hand's free time, its next poke) is named in `again` (M-0032)
        frame.again = cueWait({ now, cueAt, enter, handFree: desktop && !tried && !quiet && inPanel.length > 0, choices: inPanel.length, g51Since: null, still })
        if (desktop && free && !tried && !quiet && now - cueAt > HAND_FREE_MS && inPanel.length) {
          const k = handIndex(inPanel.length, st.entry ?? '', now - cueAt - HAND_FREE_MS, still)
          const b = inPanel[k]!.getBoundingClientRect()
          frame.hand = pose(b.left - box.left - 8, b.top - box.top + b.height / 2, 0, 'point', 1, still ? 1 : 0.95)
        }
        return frame
      },
    }
    // a step's cue name changes the moment its last check lands; the glow follows on the next frame
    void step

    return () => {
      unsub()
      h7Reset()
      delete root.dataset.moH7
      live = null
      repaint = null
      stage?.head?.pv.stop()
      for (const c of stage?.cards.values() ?? []) c.pv.stop()
      stage = null
    }
  },
  cue: () => live?.cue() ?? null,
  cueFrame: (now, box, free) => live?.frame(now, box, free) ?? null,
  checks: () => {
    const c = live?.checks()
    return c && c.length ? c : null
  },
})

// ---------------------------------------------------------------------------------------------
// the step shots (DS §5.2: H-BOND, H6, H7, H8) and the gate (H9's place is the map's in W5)

function contextOf(s: State, step: SubStep): ShotContext {
  const rec = s.answers[step]
  if (rec?.given) return rec.tries >= 3 ? 'third-miss' : 'last-miss'
  if (A.stepMode(s, step) === 'filled') return 'filled-in'
  // M-MAP (lead 2026-11-29), seam 8: a probe plays shorts only (ladder §5 item 7); R5's 'spiral' gives the short, and
  // nothing for a shot that has none (H4, H7's main film)
  if (probeStatus().shorts) return 'spiral'
  const l = s.lesson ? LESSONS[s.lesson] : null
  if (l && s.entry && A.phaseOfState(s) === 'independent' && l.pools.spiral.includes(s.entry) && !l.pools.independent.includes(s.entry)) return 'spiral'
  return 'step'
}
// M-RIGHT: `shotFeels` (whether the shot fires its own haptic, so S1's `bond` was dropped) went with S1's `bond`: every
// right answer now gives the success haptic at the commit (foundations/right.ts), and a shot keeps its own
/** The shot started by the change being handled, so S2 waits for its end (design r1: S2 follows the shot). */
let shotNow: Promise<void> | null = null
function play(ctx: PartCtx, s: State, ask: ShotAsk, step: SubStep, variant?: string, quiet = false) {
  const place = { lesson: s.lesson, phase: A.phaseOfState(s), context: contextOf(s, step), species: placeSpecies(s.species), step }
  const res = shotVersion(ask, place, s.tier)
  // W6-L02, W6-L03 (shots must-fix; DS §4.8: a worked or non-S1 line inflates 120 ms after the impact): the panel line
  // this shot pays off waits for the shot's C + rightLineAfter (mo.css W6-A reads --mo-line-h3 and --mo-line-h5, one per
  // shot, so one shot's wait never reaches the other's line); no shot, no wait
  if ((ask.shot === 'H3' && ask.part === 'apart') || (ask.shot === 'H5' && ask.part === 'morph')) {
    const bt = res.play === null ? null : ctx.shots.beats(res, variant)
    const at = `${bt && ctx.motion.fx().tier !== 'still' ? bt.C + ms('rightLineAfter') : 0}ms`
    if (ask.shot === 'H3') ctx.root.style.setProperty('--mo-line-h3', at)
    else ctx.root.style.setProperty('--mo-line-h5', at)
  }
  if (res.play === null) return
  const run = ctx.shots.play(res, { variant, context: place.context, quiet })
  if (ask.shot === 'H7' && ask.part === 'main' && res.version !== 'end' && ctx.motion.fx().tier !== 'still') {
    // the Unpaired chip pops with the label at C; G5.2 arrives at the shot's end (PM items 2, 3)
    const token = ++h7Run
    h7Playing = true
    h7ChipHold = true
    // the chip's value comes at C on the film's own clock (h7Film releases it with the label; review pm-code m4)
    void run.finally(() => {
      if (token !== h7Run) return
      h7Playing = false
      h7ChipHold = false
      repaint?.panel()
      repaint?.checks()
      if (!deskMode) revealFoot(ctx.regions.panel)
    })
  }
  if (ask.shot === 'H7' && ask.part === 'main') {
    const token = h7Run
    h7Hold = true
    // G5.2's question arrives when H7 is over (steps-g4-g7.md §8.1 D: at 2400 ms), and its glow with it
    ctx.root.dataset.moH7 = '1'
    void run.finally(() => {
      if (token !== h7Run) return
      delete ctx.root.dataset.moH7
      // a phone: the foot's Next comes into view once H7 is over (Still too, where the shot ends at once)
      if (!deskMode) revealFoot(ctx.regions.panel)
      ctx.cue.wake()
    })
  }
  void run.then(() => {
    for (const a of h7Runs) a.finish()
    h7Runs = []
  })
  shotNow = run
  // W6 GD4 (PM-2026-11-28-mguided §F; w6-code #5): a skip ends the shot early; the spotlight this shot started and the
  // film's own animations (the magnet runs past the shot's clock) end with it, on their end frame
  const spotAt = spotRun
  const anims: Animation[] = []
  void run.then(() => {
    if (!ctx.shots.stamp()?.skipped) return
    if (spotRun === spotAt + 1) spotOff(ctx.root)
    for (const a of anims) a.finish()
  })
  // the film's subject (the pair view in the head or on the G7 cards) moves on the director's beats; it starts after
  // the paint that follows this change, so its elements are on the page, and the sync leaves them alone meanwhile
  const beats = ctx.shots.beats(res, variant)
  if (stage) {
    stage.film++
    // the checks read the film count from the panel (data-mo-film) to measure 100 ms after a film ends (review pm-code m1)
    ctx.regions.panel.dataset.moFilm = String(stage.film)
    let done: () => void = () => undefined
    const filmed = new Promise<void>((r) => (done = r))
    queueMicrotask(() => void film(ctx, s, ask, res.version, beats, anims).finally(() => {
      if (stage) {
        stage.film--
        if (stage.film > 0) ctx.regions.panel.dataset.moFilm = String(stage.film)
        else delete ctx.regions.panel.dataset.moFilm
      }
      done()
    }))
    // S2 and the foot wait for the film too (the magnet's film runs past its shot's clock: payoff + 440)
    shotNow = Promise.all([run, filmed]).then(() => undefined)
  }
}

// ---------------------------------------------------------------------------------------------
// the stage: the pair views the step shots play on (DS §3 Pair view, §5.2; design r1 blockers)

type Beats = { A: number; B: number; C: number; D: number; end: number } | null
type PvEntry = { pv: PairView; key: string; state: string }
/** The pair views on screen: the head's and one per G7 card slot; `film` counts the films running. */
let stage: { ctx: PartCtx; head: PvEntry | null; cards: Map<string, PvEntry>; film: number; hold: number } | null = null
/** The G7 card's pair view (steps-g4-g7.md §7.0): d 28 on desktop, d 24 on a phone. */
const CARD_LOOK: Record<'desktop' | 'phone', PairLook> = {
  desktop: { d: 28, stick: 3.5, stickGap: 3, dash: [5, 3], q: 18 },
  phone: { d: 24, stick: 3, stickGap: 2.5, dash: [4, 2.5], q: 16 },
}
/** A pair view's look sized to its slot: the slot shrinks with the head or the card (steps-g4-g7.md §7.0; design r2),
 *  and the view is drawn at the ball size that fits (never at a fractional scale, which the renderer draws again on
 *  every frame of the head's entrance), so its far atoms never cross the slot's edge. */
function fitLook(base: PairLook, width: number): PairLook {
  const d = Math.max(16, Math.min(base.d, Math.floor(width / (PAIR.far + 1))))
  if (d === base.d || !width) return base
  const k = d / base.d
  const half = (x: number) => Math.max(1, Math.round(x * k * 2) / 2)
  return { d, stick: half(base.stick), stickGap: half(base.stickGap), dash: [half(base.dash[0]), half(base.dash[1])], q: Math.round(base.q * k) }
}
function headState(s: State, sp: MoSpecies): PairState {
  const bo = fill(sp).bondOrder
  // the same "bond order known" as the strip's Bond order chip (chipsOf): masked or G4.3 open means unknown
  if (s.masked.includes('bond-order') || !A.settled(s.answers['G4.3'])) return { distance: 'middle', bondOrder: null, question: true }
  if (bo === 0) return { distance: A.settled(s.answers['G4.4']) ? 'far' : 'middle', bondOrder: null, question: false }
  return { distance: 'middle', bondOrder: bo, question: false }
}
/** G7.2's length part is done (right or handed over): the cards then sit at distances by bond order (H8's end frame). */
function lengthDone(s: State): boolean {
  const x = s.answers['G7.2']?.parts
  return !!x && [x.d, x.d0].some((y) => y && (y.right || y.tries >= A.answerTryFor('G7.2', A.seriesOf(s)?.length ?? 3)))
}
function cardState(m: MoSpecies, list: readonly MoSpecies[], apart: boolean, ranked: boolean): PairState {
  const bo = fill(m).bondOrder
  // until G7.1 is answered the cards hold no sticks: H8's C scales them in (steps-g4-g7.md §7.1)
  if (!ranked) return { distance: 'middle', bondOrder: null, question: false }
  if (bo === 0) return { distance: 'far', bondOrder: null, question: false }
  const top = Math.max(...list.map((x) => fill(x).bondOrder))
  return { distance: apart ? PAIR.middle + (top - bo) * 0.35 : 'middle', bondOrder: bo, question: false }
}
/** Mounts or moves each pair view into its slot after a paint, and sets its resting state unless a film runs. */
function syncStage(s: State) {
  const st = stage
  if (!st) return
  const { ctx } = st
  const panel = ctx.regions.panel
  const tier = () => ctx.motion.fx().tier
  const sp = A.speciesOf(s) ?? (s.entry === 'item:PR-O2-LEWIS' ? O2 : null)
  const slot = panel.querySelector<HTMLElement>('.mo-pv-slot[data-pv="head"]')
  if (!slot || !sp) {
    st.head?.pv.stop()
    st.head = null
  } else {
    const look = fitLook(deskMode ? PAIR_LOOK.desktop : PAIR_LOOK.phone, slot.clientWidth)
    const key = `${moKey(sp)}|${look.d}`
    let made = false
    if (!st.head || st.head.key !== key) {
      st.head?.pv.stop()
      st.head = { pv: createPairView(slot, { atoms: [sp.atoms[0], sp.atoms[0]], look, tier, fx: ctx.fx }), key, state: '' }
      made = true
    } else if (st.head.pv.el.parentElement !== slot) slot.append(st.head.pv.el)
    const want = s.entry === 'item:PR-O2-LEWIS' ? { distance: 'middle' as const, bondOrder: null, question: true } : headState(s, sp)
    const wk = JSON.stringify(want)
    // a view just made gets its state even while a film runs (PM item 1: a view made mid-film kept its '?')
    if (st.head.state !== wk && (made || !st.film)) {
      st.head.pv.set(want)
      st.head.state = wk
    }
  }
  // M-SRC fix round 1 (MS-2): the magnet and the head's data-mag set in place after the paint (headMag), so its arrival
  // never changes the head's stamp; the magnet sits in the pair view's slot (mo.css data-magroom keeps its room)
  const headEl = panel.querySelector<HTMLElement>('.mo-head')
  if (headEl && slot) {
    const mag = sp && !deskMode ? headMag(s, sp) : ''
    if (mag) headEl.dataset.mag = mag
    else delete headEl.dataset.mag
    const m = slot.querySelector('.mo-magnet')
    if (mag && !m) slot.insertAdjacentHTML('afterbegin', MAGNET)
    if (!mag && m) m.remove()
  }
  // H7's pair marks stay on the Lewis drawing once its film has shown them (the painter may redraw the box)
  const lbox = panel.querySelector<HTMLElement>('.mo-lewis[data-where="g5"]')
  if (lbox && h7Done(s) && !h7Hold) lbox.dataset.h7 = '1'
  const list = A.seriesOf(s)
  const seen = new Set<string>()
  for (const el of panel.querySelectorAll<HTMLElement>('.mo-pv-slot[data-pv]:not([data-pv="head"])')) {
    const id = `${el.closest('[data-k]')?.getAttribute('data-k') ?? ''}:${el.dataset.pv}`
    const m = list?.find((x) => moKey(x) === el.dataset.pv)
    if (!m || !list) continue
    seen.add(id)
    const look = fitLook(deskMode ? CARD_LOOK.desktop : CARD_LOOK.phone, el.clientWidth)
    let c = st.cards.get(id)
    if (!c || c.key !== String(look.d)) {
      c?.pv.stop()
      c = { pv: createPairView(el, { atoms: [m.atoms[0], m.atoms[0]], look, tier, fx: ctx.fx }), key: String(look.d), state: '' }
      st.cards.set(id, c)
    } else if (c.pv.el.parentElement !== el) el.append(c.pv.el)
    const want = cardState(m, list, lengthDone(s), A.settled(s.answers['G7.1']))
    const wk = JSON.stringify(want)
    if (c.state !== wk && !st.film) {
      c.pv.set(want)
      c.state = wk
    }
  }
  for (const [id, c] of st.cards)
    if (!seen.has(id)) {
      c.pv.stop()
      st.cards.delete(id)
    }
  // the pair views' blinks run out of step: each ball gets its own offset (DS §4.11 idle)
  for (const [i, el] of [...panel.querySelectorAll<HTMLElement>('.mo-pv .mb-ball')].entries()) if (!el.dataset.blinkSet) {
    el.dataset.blinkSet = '1'
    el.style.setProperty('--blink', `${((i % 7) * 0.9 + (i % 2) * 1.7).toFixed(1)}s`)
  }
}
/** The spotlight (DS §5.1 Framing, the kit's spotlightAt): the board's non-subject groups dim to SHOT.dim over t.fade
 *  from A, hold to D, and come back over 300 ms (SHOT.restore). In Full and Lite (Lite keeps the spotlight); none where
 *  the row says so (H-BOND). `keep` names board pieces that are the subject and stay lit (H7's π*2p pair). */
function spotlight(ctx: PartCtx, ask: ShotAsk, b: Beats, keepPi = false) {
  if (!b || !b.end || ctx.motion.fx().tier === 'still' || shotRow(ask.shot, ask.part)?.spotlight === false) return
  // W6 GD4: a shot skipped before its film got here dims nothing
  if (ctx.shots.stamp()?.done) return
  // a state on the root, eased by CSS (mo.css [data-mo-spot]): down over t.fade at A, back over SHOT.restore at D
  const root = ctx.root
  root.style.setProperty('--mo-spot-back', `${SHOT.restore}ms`)
  const on = ++spotRun
  // W6 GD4 (w6-code #5): the timers write nothing after the module leaves
  if (!spotAbort.has(ctx.signal)) {
    spotAbort.add(ctx.signal)
    ctx.signal.addEventListener('abort', () => spotOff(root), { once: true })
  }
  window.setTimeout(() => on === spotRun && !ctx.signal.aborted && (root.dataset.moSpot = keepPi ? 'pi' : 'all'), b.A)
  window.setTimeout(() => on === spotRun && delete root.dataset.moSpot, b.D)
}
let spotRun = 0
const spotAbort = new WeakSet<AbortSignal>()
/** W6 GD4: the spotlight off now, and its pending timers with it (a skip, or the module leaving). A skip has already
 *  run D's 200 ms, so the board comes back at once (data-mo-spot-cut drops the restore fade for two frames). */
function spotOff(root: HTMLElement) {
  spotRun++
  if (root.dataset.moSpot === undefined) return
  root.dataset.moSpotCut = '1'
  delete root.dataset.moSpot
  requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.moSpotCut))
}
/** Keyframes of a translate on a spring (theme tokens motion.spring), sampled, and the spring's settle time in ms. */
function springFrames(params: { k: number; c: number }, from: string, to: (x: number) => string): { frames: Keyframe[]; ms: number } {
  const dur = settleTime(params)
  const n = 24
  const frames: Keyframe[] = [{ translate: from }]
  for (let i = 1; i <= n; i++) frames.push({ translate: to(1 - springStep(params, 1, 0, (dur * i) / n).x) })
  return { frames, ms: Math.round(dur * 1000) }
}
const nextFrames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
/** One step shot's film on its subject. The end state is the sync's resting state, so a skip or Still lands there. */
async function film(ctx: PartCtx, s: State, ask: ShotAsk, version: string, b: Beats, anims: Animation[] = []): Promise<void> {
  const st = stage
  if (!st) return
  const sp = A.speciesOf(s)
  const head = st.head?.pv
  const still = version === 'end' || !b || ctx.motion.fx().tier === 'still'
  const shot = `${ask.shot}${ask.part ? `.${ask.part}` : ''}`
  if (!still && shot !== 'H7.main') spotlight(ctx, ask, b)
  // Sam's answers (2026-12-11, DIRECTION.md): a desktop plays the bond payoff on the board (R3, M6); the head's pair
  // view only takes its end state there. A phone plays it in the head as before.
  if (shot === 'H-BOND' && head && sp) {
    if (!still && !deskMode) await head.play(version === 'full' ? 'bond' : 'bond-short', b!, { bondOrder: fill(sp).bondOrder })
    headEnd(ctx, sp)
  } else if (shot === 'H6.order' && head && sp) {
    const parent = A.parentOf(s)
    // lead ruling 2026-12-12: a desktop plays H6.order on the board (R3's molecule film); the head takes the end state
    if (!still && !deskMode && parent && fill(sp).bondOrder > 0) {
      head.set({ distance: 'middle', bondOrder: fill(parent).bondOrder || null, question: false })
      await head.play('bond-short', b!, { bondOrder: fill(sp).bondOrder })
    }
    headEnd(ctx, sp)
  } else if (shot === 'H3.apart' && head && sp) {
    if (!still) await head.play(version === 'full' ? 'apart' : 'apart-short', b!)
    headEnd(ctx, sp)
  } else if (shot === 'H7.magnet' && head) {
    // board-and-sim.md §9.2 (DS §5.2): from G5.2's payoff + 440 ms, B the magnet slides in 24 px with its opacity on
    // `ease`; C paramagnetic: the pair view leans 6 px toward it on the `soft` spring and the field arcs come in over
    // t.fade; diamagnetic: the magnet settles to 0.45. The end state is the head's resting look (mo.css [data-mag]).
    const mag = ctx.regions.panel.querySelector<HTMLElement>('.mo-head .mo-magnet')
    if (!still && mag) {
      const para = !!sp && fill(sp).magnetism === 'paramagnetic'
      const wait = ms('magnetAfter')
      const B = wait + b!.B
      const C = wait + b!.C
      const runs: Animation[] = [mag.animate([{ translate: '24px 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: Math.max(1, b!.C - b!.B), delay: B, easing: motion.ease.ease, fill: 'backwards' })]
      if (para) {
        const lean = springFrames(motion.spring.soft, '0 0', (x) => `${(motion.px.leanMagnet * x).toFixed(2)}px 0`)
        runs.push(head.el.animate(lean.frames, { duration: lean.ms, delay: C, fill: 'backwards' }))
        const arcs = mag.querySelector('.mo-mag-arcs')
        if (arcs) runs.push(arcs.animate([{ opacity: 0 }, { opacity: 0.6 }], { duration: motion.t.fade, delay: C, easing: motion.ease.ease, fill: 'backwards' }))
      } else runs.push(mag.animate([{ opacity: 1 }, { opacity: 0.45 }], { duration: motion.t.fade, delay: C, easing: motion.ease.ease, fill: 'backwards' }))
      // W6 GD4: a skip finishes them (play() holds the list); a skip already over finishes them now
      anims.push(...runs)
      if (ctx.shots.stamp()?.skipped) for (const a of runs) a.finish()
      await Promise.all(runs.map((a) => a.finished.catch(() => undefined)))
    }
    // the head's resting state, on whatever view the head holds now (PM item 1)
    if (sp) headEnd(ctx, sp)
  } else if (shot === 'H7.main') {
    await h7Film(ctx, s, b, still)
  } else if ((shot === 'H8.rank' || shot === 'H8.length') && A.seriesOf(s)) {
    const list = A.seriesOf(s)!
    const apart = shot === 'H8.length'
    const order = rank(list, 'bond-order').groups.flat()
    await Promise.all(
      [...st.cards.entries()].map(async ([id, c]) => {
        const m = list.find((x) => id.endsWith(`:${moKey(x)}`))
        if (!m) return
        const want = cardState(m, list, apart || lengthDone(s), true)
        if (!still && b) {
          const i = Math.max(0, order.indexOf(moKey(m)))
          if (want.bondOrder) {
            c.pv.set({ ...want, bondOrder: apart ? want.bondOrder : null })
            await new Promise((r) => window.setTimeout(r, i * motion.st.fly))
            await c.pv.play('bond-short', b, { bondOrder: want.bondOrder })
          } else if (!apart) {
            // the bond order 0 card: H3 short's parting from 1050 ms
            c.pv.set({ distance: 'middle', bondOrder: null, question: false })
            await new Promise((r) => window.setTimeout(r, Math.max(0, 1050 - b.C)))
            await c.pv.play('apart-short', b)
          }
        }
        // the card's view now (a repaint mid-film can make a new one; PM W5)
        const live = stage?.cards.get(id) ?? c
        live.pv.set(want)
        live.state = JSON.stringify(want)
      }),
    )
  }
}
/** A film's end (PM W5, review pm-code m1): pairview.ts has no end(), so the following set() is that write, on the view
 *  the head holds now (a repaint mid-film can make a new one) and from the state now, for the species it shows. */
function headEnd(ctx: PartCtx, sp: MoSpecies) {
  const now = stage?.head
  if (!now || !now.key.startsWith(`${moKey(sp)}|`)) return
  const want = headState(ctx.store.getState(), sp)
  now.pv.set(want)
  now.state = JSON.stringify(want)
}
/** H7 has played on this screen: O2 after PR-O2-LEWIS, G5.1 settled, still in G5 (steps-g4-g7.md §8.1). */
export function h7Done(s: State): boolean {
  return s.entry === 'o2' && !!s.predictions['PR-O2-LEWIS']?.committed && A.settled(s.answers['G5.1']) && !!s.step && A.groupOf(s.step) === 'G5'
}
/** True from H7's commit until its film has put its pieces' entrances on (so no piece shows before its beat). */
let h7Hold = false
/** H7.main (steps-g4-g7.md §8.1): A the two rings pop 120 ms apart (the spotlight keeps the π*2p pair lit); B2 the two
 *  π*2p electrons hop 120 ms apart and the connector draws in from 520 to 820 ms; B1 the six pair marks pop on the
 *  Lewis drawing 60 ms apart from 900 ms; C the "2 unpaired" label inflates and the two lines follow at +120 and +150.
 *  Every piece is still HTML drawn by the board overlay and the panel, so Still and a skip land the end frame. */
async function h7Film(ctx: PartCtx, s: State, b: Beats, still: boolean): Promise<void> {
  await nextFrames()
  const panel = ctx.regions.panel
  const box = panel.querySelector<HTMLElement>('.mo-lewis[data-where="g5"]')
  const label = ctx.fx.querySelector<HTMLElement>('.mo-h7-label')
  const conn = ctx.fx.querySelector<SVGElement>('.mo-h7-conn')
  const show = () => {
    h7Hold = false
    if (box) box.dataset.h7 = '1'
    if (label) label.style.opacity = ''
    if (conn) conn.style.opacity = ''
  }
  if (still || !b) return show()
  const pi = (el: Element) => el.matches('.mo-e') && /^pi2p-star-[yz]/.test((el as HTMLElement).dataset.k ?? '')
  spotlight(ctx, { shot: 'H7', part: 'main' }, b, true)
  const runs: Animation[] = []
  const back = { fill: 'backwards' as const }
  ;[...ctx.fx.querySelectorAll('.mo-g-overlay .mo-uring')].forEach((r, i) => runs.push(r.animate([{ scale: '1' }, { scale: '1.18', offset: 0.5 }, { scale: '1' }], { duration: motion.t.nudge, delay: b.A + i * ms('h7Step'), easing: motion.ease.spring })))
  const es = [...ctx.root.querySelectorAll<HTMLElement>('.mo-e')].filter(pi)
  es.forEach((e, i) => runs.push(e.animate([{ translate: '0 0' }, { translate: `0 ${-motion.px.hop}px`, offset: 0.4 }, { translate: '0 0' }], { duration: motion.t.pop, delay: b.B + i * ms('h7Step'), easing: motion.ease.ease })))
  // the connector draws in from the rings by a transform (520 to 820 ms: SHOT.restore's 300 ms)
  if (conn) runs.push(conn.animate([{ scale: '0 1' }, { scale: '1 1' }], { duration: SHOT.restore, delay: b.B + ms('h7Connector'), easing: motion.ease.ease, ...back }))
  const b1 = Math.min(b.C - 360, b.B + 500)
  box?.querySelectorAll('.mo-h7-br').forEach((m, i) => runs.push(m.animate([{ opacity: 0, scale: '0.4' }, { opacity: 1, scale: '1.15', offset: 0.6 }, { opacity: 1, scale: '1' }], { duration: motion.t.quick, delay: b1 + i * motion.st.item, easing: motion.ease.spring, ...back })))
  if (label) runs.push(label.animate([{ opacity: 0, scale: '0.6' }, { opacity: 1, scale: '1' }], { duration: motion.t.pop, delay: b.C, easing: motion.ease.spring, ...back }))
  // C on the film's clock: the Unpaired chip takes its value and the two lines reach screen readers with the label
  const token = h7Run
  const atC = () => {
    if (token !== h7Run || !h7ChipHold) return
    h7ChipHold = false
    repaint?.checks()
    // W6-L07: a phone's G5.1 prompt leaves now
    if (!deskMode) repaint?.panel()
    for (const k of ['pr-lewis-reveal', 'pr-lewis-settle']) panel.querySelector(`[data-k="${k}"]`)?.removeAttribute('aria-hidden')
  }
  const clock = runs[runs.length - 1]
  if (label && clock) void clock.ready.then(() => window.setTimeout(atC, b.C)).catch(atC)
  else atC()
  ;(['pr-lewis-reveal', 'pr-lewis-settle'] as const).forEach((k, i) => {
    const el = panel.querySelector<HTMLElement>(`[data-k="${k}"]`)
    if (el) runs.push(el.animate([{ opacity: 0, scale: '0.9' }, { opacity: 1, scale: '1' }], { duration: motion.t.pop, delay: b.C + ms(i ? 'h7Settle' : 'h7Reveal'), easing: motion.ease.spring, ...back }))
  })
  show()
  h7Runs = runs
  await Promise.all(runs.map((a) => a.finished.catch(() => undefined)))
}
/** H7's running entrances, finished at once by a skip (the shot's promise resolving early). */
let h7Runs: Animation[] = []
/** The paper of the last step done, still in the air while it flies (stepDone). */
let stepPaper: HTMLElement[] = []
/** Lead, R4 merge (2026-12-12): the paper now flies over the board, so a step that changes before it lands takes it
 *  away: each piece fades out in `t.quick` and is removed, and the next step's board (the G4 fold) starts clear. */
function clearStepPaper() {
  const left = stepPaper.filter((e) => e.isConnected)
  stepPaper = []
  for (const e of left) e.animate([{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { duration: motion.t.quick, easing: motion.ease.ease, fill: 'forwards' }).finished.then(() => e.remove(), () => e.remove())
}
/** S2 (DS §4.10): a step is done; paper flies from the button that leads on and it bounces. Lite throws half (7). */
function stepDone(ctx: PartCtx, feel = true) {
  if (feel) ctx.feel('done')
  requestAnimationFrame(() => {
    const button = ctx.regions.panel.querySelector<HTMLElement>('.mo-foot')
    const tier = ctx.motion.fx().tier
    if (!button || tier === 'still') return
    // R4 (DIRECTION §5 `check-mo right`): the paper flies from the board's top third, not from the button under the
    // why-line, so no piece crosses the line the student reads (it covered G4.3's why-lines, d-guided-g4-3-right); the
    // button still bounces (the kit celebrate's bounce, on the tokens)
    const board = ctx.root.querySelector<HTMLElement>('[data-region="board"]')?.getBoundingClientRect()
    const had = new Set(ctx.fx.children)
    if (board && board.width > 0) confetti(ctx.fx, ctx.root, board.left + board.width / 2, board.top + board.height * 0.3, tier === 'lite' ? 7 : 14, Math.min(130, board.width * 0.3))
    stepPaper = [...ctx.fx.children].filter((e): e is HTMLElement => !had.has(e) && e instanceof HTMLElement)
    button.animate([{ scale: '1 1' }, { scale: '1.06 0.9', offset: 0.3 }, { scale: '0.97 1.08', offset: 0.6 }, { scale: '1 1' }], { duration: motion.t.celebrate, easing: motion.ease.ease })
  })
}
/** A phone: the head and rail pinned at the panel's top, and what sticks under them starts below them
 *  (`--mo-rail-top`, `--mo-sticky-h`; the head sticks 16 px up over the scroll's top padding, the rail under it). From
 *  G4 to G6 the rail sits inside the head and adds nothing. W6-L05: when the pinned pieces leave no room for the foot's
 *  Next under them (L12's worked step at 320x568: a 28 px head and a three-row 130 px rail in a 155 px panel), both
 *  scroll with the content (`data-mo-pinfree`, mo.css) and nothing counts as pinned, since `--mo-sticky-h` is the
 *  scroll's top padding: at 303 px it sent the browser's scroll-into-view for Next back to scroll 0. */
function pinRoom(panel: HTMLElement) {
  const sc = panel.querySelector<HTMLElement>('.mo-scroll')
  const hd = panel.querySelector<HTMLElement>('.mo-head')
  const rl = panel.querySelector<HTMLElement>('.mo-scroll > .mo-rail')
  const railTop = (hd?.offsetHeight ?? 16) - 16
  const pinned = railTop + (rl?.offsetHeight ?? 0)
  const btn = sc?.querySelector<HTMLElement>('.mo-footrow [data-act]')
  const free = !deskMode && !!sc && sc.clientHeight > 0 && sc.clientHeight - pinned - PIN_EDGE_PX < (btn?.offsetHeight || 44) + FOOT_ROOM_PX
  if (free) panel.dataset.moPinfree = '1'
  else delete panel.dataset.moPinfree
  panel.style.setProperty('--mo-rail-top', `${railTop}px`)
  panel.style.setProperty('--mo-sticky-h', `${free ? 0 : pinned}px`)
}
/** The fade under the pinned pieces (mo.css, PM item 9) is drawn only while the panel's scroll is past its top. */
function markScrolled(panel: HTMLElement) {
  const sc = panel.querySelector<HTMLElement>('.mo-scroll')
  if (sc && sc.scrollTop > 0) panel.dataset.moScrolled = '1'
  else delete panel.dataset.moScrolled
}
/** The bottom of the panel's pinned pieces stuck at its top (the head, the rail, the count boxes, the 5.0 box). */
function stickyEdge(sc: HTMLElement): number {
  const top = sc.getBoundingClientRect().top
  let edge = top
  for (const el of sc.querySelectorAll<HTMLElement>('.mo-head, .mo-scroll > .mo-rail, .mo-countboxes, .mo-lewis')) {
    if (getComputedStyle(el).position !== 'sticky') continue
    const r = el.getBoundingClientRect()
    if (r.height && r.top <= top + 80) edge = Math.max(edge, r.bottom)
  }
  return edge
}
/** A phone: the panel's scroll lands on a piece boundary, so no line sits cut under the pinned pieces or their 12 px
 *  fade (steps-g4-g7.md §2.9 call 9; PM item 9). The scroll goes to the nearest position where every piece is fully
 *  below the pinned pieces plus the fade or fully under them, trying each piece's top just under the fade and each
 *  piece's bottom just under the pinned pieces; a foot in view stays in view. `down` prefers a position further down
 *  (the way the student was scrolling). At the top (scroll 0) no fade is drawn, so nothing there is cut. */
function snapScroll(sc: HTMLElement, down: boolean, keep: readonly HTMLElement[] = [], footRoom = 0, cutOnly = false) {
  const edge = stickyEdge(sc)
  const t0 = sc.scrollTop
  const max = Math.max(0, sc.scrollHeight - sc.clientHeight)
  const blocks = [...sc.querySelectorAll<HTMLElement>(':scope > *, :scope > .mo-step > *')]
    .filter((el) => getComputedStyle(el).position !== 'sticky' && !el.classList.contains('mo-step') && !el.classList.contains('mo-lewis') && !el.classList.contains('mo-g6dock') && !el.querySelector('.mo-g6dock'))
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.height > 0)
    .map((r) => ({ top: r.top + t0, bottom: r.bottom + t0 }))
  // every text line outside the pinned pieces, however deep its piece sits: what must never sit cut
  const lines: { top: number; bottom: number }[] = []
  const walker = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const host = n.parentElement
    if (!n.textContent?.trim() || !host || host.closest('.mo-head, .mo-countboxes, .mo-lewis, .mo-sr, .mo-chip, .mo-g6dock') || getComputedStyle(host).position === 'sticky') continue
    const range = document.createRange()
    range.selectNodeContents(n)
    for (const r of range.getClientRects()) if (r.height > 4) lines.push({ top: r.top + t0, bottom: r.bottom + t0 })
  }
  const footEl = sc.querySelector<HTMLElement>('.mo-footrow')
  const view = Math.min(window.innerHeight, sc.getBoundingClientRect().bottom)
  // the app's own reveals (footRoom > 0) measure the foot's lowest edge, its button included, for the ring; every other
  // snap (a finger's lift) reads the row's box, as it did before the ring room was added
  const foot = footEl ? (footRoom > 0 ? footBottom(footEl) : footEl.getBoundingClientRect().bottom) + t0 : null
  // footRoom: room kept under the foot when the app brings it into view (revealFoot: Next's glow ring, M-SRC)
  const footIn = (t: number) => foot === null || foot - t <= view - footRoom + 0.5
  // fix6 (check-mo-demo 390x664 Still, G3 and G3c.move): reading the foot's bottom alone counted a foot scrolled up
  // under the pinned head and rail as in view, so the paint's snap, which prefers a position further down, took G3's
  // Next from 181 to 256 and left it under the rail. The app's own snaps (footRoom > 0) keep the foot's top below the
  // pinned pieces too; a finger's lift reads the bottom only, as before
  const footTop = footEl && footRoom > 0 ? footEl.getBoundingClientRect().top + t0 : null
  const footShown = (t: number) => footIn(t) && (footTop === null || footTop - t >= edge - 0.5)
  // a subscript can hang up to 6 px below its piece's box, so a piece ending just above the edge counts as cut
  const lineCut = (t: number) => t > 0.5 && lines.some((l) => l.bottom - t > edge + 0.5 && l.top - t < edge + PIN_EDGE_PX - 0.5)
  const cut = (t: number) => lineCut(t) || (t > 0.5 && blocks.some((b) => b.bottom - t + 6 > edge + 0.5 && b.top - t < edge + PIN_EDGE_PX - 0.5))
  // cutOnly (revealFoot with the foot already in view): move only when a line sits cut where the scroll is now
  if (cutOnly && !lineCut(t0)) return
  // fix6: the ring is drawn past the button (52 px, at the row's top), not past the row: the app's own snaps also take
  // the button's top at the pinned pieces' edge, its ring and the row's box in view as the foot shown (`ring`)
  const btn = footTop !== null ? footEl!.querySelector<HTMLElement>('[data-act]')?.getBoundingClientRect() : null
  const ring = btn && footEl && footTop !== null
    ? (() => {
        const bTop = btn.top + t0
        const bBottom = btn.bottom + t0
        const rowBottom = footEl.getBoundingClientRect().bottom + t0
        const bottomIn = (t: number) => bBottom - t <= view - footRoom + 0.5 && rowBottom - t <= view + 0.5
        return { bottomIn, shown: (t: number) => bTop - t >= edge - 0.5 && bottomIn(t), at: Math.min(max, Math.max(0, bTop - edge)) }
      })()
    : null
  const keepFoot = foot !== null && (footIn(t0) || !!ring?.bottomIn(t0))
  // pieces the app just brought into view (the newest lines) stay fully in view, below the fade
  const kept = keep.map((e) => e.getBoundingClientRect()).map((r) => ({ top: r.top + t0, bottom: r.bottom + t0 }))
  const keptIn = (t: number) => kept.every((k) => k.top - t >= edge + PIN_EDGE_PX - 0.5 && k.bottom - t <= view + 0.5)
  // the kept pieces' text lines, for when no position has their whole boxes below the fade with the foot in view
  const keptLines = lines.filter((l) => kept.some((k) => l.top >= k.top - 0.5 && l.bottom <= k.bottom + 0.5))
  const keptLinesIn = (t: number) => keptLines.every((l) => l.top - t >= edge + PIN_EDGE_PX - 0.5 && l.bottom - t <= view + 0.5)
  const tries = [t0, 0, ...[...blocks, ...lines].flatMap((b) => [b.top - edge - PIN_EDGE_PX, b.bottom - edge + 6])].map((t) => Math.min(max, Math.max(0, t)))
  // fix6 (G3c.move after L12's worked move): with the foot below the fold the paint's snap went down past it and left
  // Next under the rail (161 to 298). The app's own snaps take no position with the foot's top under the pinned pieces
  // while another position exists; main's choice is the last resort
  const clear = (t: number) => footTop === null || footTop - t >= edge - 0.5
  // the order below, for one reading of "the foot is shown"
  const pick = (shown: (t: number) => boolean, at: readonly number[], away = clear) => {
    const footOk = (t: number) => (!keepFoot || shown(t)) && away(t)
    // a piece boundary where one exists; else a line boundary (no line cut), which a long piece can need
    let ok = at.filter((t) => !cut(t) && footOk(t) && keptIn(t))
    if (!ok.length) ok = at.filter((t) => !lineCut(t) && footOk(t) && keptIn(t))
    // fix4 (land item 9 at 390x664 and 375x667 in Full): the foot and a new right line leave no room for the right line's
    // box below the fade, so the snap gave up and the question above it stayed cut under the head. Every text line of the
    // kept pieces below the fade is enough then (the box's top padding may sit in the fade): where Still's paint snap lands
    if (!ok.length && kept.length) ok = at.filter((t) => !lineCut(t) && footOk(t) && keptLinesIn(t))
    // fix5 (land item 9 at 375x548 and 320x568 in Full and Lite; Sam 2026-12-15, "Next wins (Recommended)"): a why-line
    // and the foot do not both fit under the pinned pieces, so the foot wins: the position keeps the foot in view with
    // no line cut, and the why-line may go under the pinned pieces. Still's paint snap lands there too. Only for a kept
    // why-line: at H7's end the 5.0 box is still pinned for a moment, and H7's own lines must stay in view (item 3)
    if (!ok.length && keep.some((e) => e.matches('[data-k^="right-"]'))) ok = at.filter((t) => !lineCut(t) && footOk(t))
    return ok
  }
  let ok = pick(footShown, tries)
  // fix6: at 390x664 the room under G3's pinned head and two-row rail is 63.4 px; the foot's row (56 px) and 11 px of
  // ring room under the row need 67, the button (52 px) and its ring 63, so only the `ring` reading keeps Next whole
  if (!ok.length && ring) ok = pick(ring.shown, [...tries, ring.at])
  if (!ok.length) ok = pick(footIn, tries, () => true)
  if (!ok.length || ok.includes(t0)) return
  const best = ok.sort((x, y) => Math.abs(x - t0) + (down === x < t0 ? 0.25 : 0) - (Math.abs(y - t0) + (down === y < t0 ? 0.25 : 0)))[0]!
  if (Math.abs(best - t0) > 0.5) sc.scrollTop = best
}
const PIN_EDGE_PX = 12
/** The foot's lowest painted edge: the row or the button in it, whichever ends lower (the button sits a few px below
 *  its row's box, so measuring the row alone left Next's ring past the bottom on a phone; M-SRC landing run). */
function footBottom(foot: HTMLElement): number {
  const b = foot.querySelector<HTMLElement>('[data-act]')
  return Math.max(foot.getBoundingClientRect().bottom, b ? b.getBoundingClientRect().bottom : -Infinity)
}
/** Room kept under the foot when the app brings it into view: Next's glow ring, 10.5 px past the button (M-SRC). */
const FOOT_ROOM_PX = 11
/** A phone: scrolls the panel so its foot (or the newest right line) sits fully in the viewport (design r2). */
function revealFoot(panel: HTMLElement) {
  const sc = panel.querySelector<HTMLElement>('.mo-scroll')
  const foot = panel.querySelector<HTMLElement>('.mo-footrow') ?? [...panel.querySelectorAll<HTMLElement>('[data-k^="right-"]')].pop()
  if (!sc || !foot) return
  // D-0050: a foot that sticks to the panel's bottom (a phone with a why-line, mo.css) is in view already; the why-line
  // is what the scroll keeps in view then (G3 after F2-5: the hand-back's scroll to the foot took the line away)
  if (foot.classList.contains('mo-footrow') && getComputedStyle(foot).position === 'sticky') {
    const line = [...panel.querySelectorAll<HTMLElement>('[data-right]')].pop()
    if (line) fitIn(sc, line, foot, stickyEdge(sc) + PIN_EDGE_PX)
    return
  }
  // M-SRC (ruling 6, landing run): room for Next's whole glow ring under it (the kit halo's 5.5 px shadow around a box
  // 5 px outside the button: 10.5 px); 8 px left the ring 2.5 px past the bottom on N2 at 375 x 548 in Still
  const bottom = Math.min(window.innerHeight, sc.getBoundingClientRect().bottom) - FOOT_ROOM_PX
  const over = footBottom(foot) - bottom
  const keep = () => [...panel.querySelectorAll<HTMLElement>(GUIDED_PHONE_KEEP ? '[data-k="pr-lewis-reveal"], [data-k="pr-lewis-settle"], [data-k^="right-"], [data-right]' : '[data-k="pr-lewis-reveal"], [data-k="pr-lewis-settle"], [data-k^="right-"]')]
  if (over > 0) {
    sc.scrollTop += over
    // the app's own scroll ends on a piece boundary too, the foot kept in view (PM item 9); it prefers the nearest
    // position above, so what the student just read stays in view (PM item 3)
    snapScroll(sc, false, keep(), FOOT_ROOM_PX)
  } else if (sc.scrollTop > 0) {
    // fix5 (land item 9 at 320x568 in Full and Lite): the foot is in view, but the paint's snap ran while the why-line
    // was still growing in, and the grown line now sits cut under the pinned pieces; the snap runs again, foot kept,
    // once the frame has laid out (a shot's end can call this before the repaint that settles the pieces)
    requestAnimationFrame(() => {
      if (sc.isConnected && sc.scrollTop > 0) snapScroll(sc, false, keep(), FOOT_ROOM_PX, true)
    })
  }
}
/** The foot button waits for the shot's end, so the next control arrives when the shot is over (DS §5.1). */
function holdFoot(ctx: PartCtx, p: Promise<void>) {
  if (!stage) return
  stage.hold++
  ctx.root.dataset.moHold = '1'
  void p.finally(() => {
    if (!stage) return
    stage.hold = Math.max(0, stage.hold - 1)
    if (!stage.hold) delete ctx.root.dataset.moHold
    if (!deskMode) revealFoot(ctx.regions.panel)
    ctx.cue.wake()
  })
}
const justSettled = (s: State, before: State, step: string) => A.settled(s.answers[step]) && !A.settled(before.answers[step]) && s.entry === before.entry
function shotsFor(ctx: PartCtx, s: State, before: State) {
  shotNow = null
  const sp = A.speciesOf(s)
  if (!sp) return
  const f = fill(sp)
  // M-RIGHT: a shot a right answer starts plays without its haptic: the answer's moment gave the success haptic, one
  // per answer (foundations/right.ts; review M-RIGHT r1 major 3)
  // (a shot a right answer starts plays quiet, its haptic the moment's; GUIDED_PHONE_KEEP off, a phone has no moment)
  const rq = (st: string) => (deskMode || GUIDED_PHONE_KEEP) && !!s.answers[st]?.right
  if (justSettled(s, before, 'G4.3')) {
    // an ion from G3c, in any lesson: H6 part 2 replaces H-BOND (ladder L12; steps-g4-g7.md §4.3). Its version follows
    // the bond order's direction: 'O2+' is the film of a stronger bond, 'N2+' of a weaker one (review w4b-mguided-code M1)
    const v6 = h6Variant(s)
    if (A.settled(s.answers['G3c.move']) && v6) play(ctx, s, { shot: 'H6', part: 'order' }, 'G4.3', v6, rq('G4.3'))
    else if (f.bondOrder > 0) play(ctx, s, { shot: 'H-BOND', part: null }, 'G4.3', String(Math.min(3, Math.ceil(f.bondOrder))), rq('G4.3'))
  }
  // H5 on the frame G2 turns right; the board follows the director's stamp (M-DIAG's note); a handed-over pick shows its end frame
  if (justSettled(s, before, 'G2') && A.stepMode(s, 'G2') === 'asked') play(ctx, s, { shot: 'H5', part: 'pick' }, 'G2', undefined, rq('G2'))
  if (s.step === 'G2' && before.step !== 'G2' && A.worked(s) && s.lesson === 'L9') play(ctx, s, { shot: 'H5', part: 'morph' }, 'G2')
  if (justSettled(s, before, 'G4.4')) play(ctx, s, { shot: 'H3', part: 'apart' }, 'G4.4', undefined, rq('G4.4'))
  // H7 is PR-O2-LEWIS's reveal, so it plays only on O2 with the prediction made (h7Done); a test-out's O2 and O2 back
  // after a reset have no prediction and get G5.1's own right line (M-PLAYFIX review M1)
  if (justSettled(s, before, 'G5.1') && s.lesson === 'L10' && h7Done(s)) play(ctx, s, { shot: 'H7', part: 'main' }, 'G5.1', undefined, rq('G5.1'))
  if (justSettled(s, before, 'G5.2')) play(ctx, s, { shot: 'H7', part: 'magnet' }, 'G5.2', undefined, rq('G5.2'))
  if (justSettled(s, before, 'G7.1')) play(ctx, s, { shot: 'H8', part: 'rank' }, 'G7.1', undefined, rq('G7.1'))
  const part = s.answers['G7.2']?.parts
  const was = before.answers['G7.2']?.parts
  const dDone = (x: typeof part) => !!x && [x.d, x.d0].some((y) => y && (y.right || y.tries >= A.answerTryFor('G7.2', A.seriesOf(s)?.length ?? 3)))
  if (dDone(part) && !dDone(was)) play(ctx, s, { shot: 'H8', part: 'length' }, 'G7.2', undefined, [part?.d, part?.d0].some((y) => y?.right))
  // the worked O2+ move: H6 part 1, the app's electron leaving (RULINGS X-M9)
  if (s.lesson === 'L12' && s.move === 1 && before.move === 0 && A.worked(s)) play(ctx, s, { shot: 'H6', part: 'leave' }, 'G3c.move')
  if (s.step !== before.step || s.entry !== before.entry) clearStepPaper()
  // S2: the step is done and the foot button arrives (DS §4.10): confetti and one `done`, never on a handed-over answer
  if (s.step && A.groupDone(s) && !(before.step === s.step && A.groupDone(before)) && s.entry === before.entry) {
    // the student's own right answer in the group, and nothing handed over (a filled-in sub-step beside it is fine)
    const group = A.stepsFor(s).filter((x) => A.groupOf(x) === A.groupOf(s.step!))
    const gotIt = group.some((x) => s.answers[x]?.right && s.answers[x]!.tries > 0) && group.every((x) => s.answers[x]?.right)
    const shot = shotNow as Promise<void> | null
    if (shot) holdFoot(ctx, shot)
    // M-RIGHT: the foot arrives after the right answer's moment (and the shot); its haptic was the moment's success
    const after = Promise.all([shot ?? Promise.resolve(), momentDone ?? Promise.resolve()])
    if (gotIt) void after.then(() => stepDone(ctx, false))
  }
}
// ---- M-MAP (lead 2026-11-29), seam 4: playGate removed; map/part.ts plays the gate's shot
