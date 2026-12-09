// M-EXTRAS: the panel of the extra lessons' screens (X1-cn, X1-pick, X2-ozone) and their coach cards. The panel
// follows foundations/panel.ts's conventions (D-0019 pieces, the pick pill, a reveal line once its film reaches
// C + 120 ms, the card at +160 ms, Next when the screen leads on), with M-RIGHT's rule for a right answer: its why-line
// (foundations/right.ts whyHtml) stays in view and the next question waits for the shared moment (`ui.held`, part.ts);
// after a card, for the card to inflate plus a read pause (`#read` in `ui.shown`, set by extras.ts). Every wrong answer gets a three-part card (wrong-ideas.md §1.3): what the answer is, why it doesn't fit,
// and the question handed back smaller; on the answer try the card says the answer (§1.4). The wrong idea is read
// again from the answer by the engine (src/chem/mo-ext.ts); every word is a words.ts row (MO1).
import { levelText, type LevelId } from '../../../chem/mo'
import { cnCountIdeas, frontierIdeas, heteroText, nbLevelIdeas, nbWhereIdeas, nodeIdeas, ooIdeas, piCountIdeas, piFillIdeas, sideIdeas, type FrontierCase, type Slot } from '../../../chem/mo-ext'
import { boText } from '../../../chem/mo'
import type { Answer, FoundPart, State, StepRecord } from '../actions'
import { orbMarkup } from '../diagram/glyphs'
import type { Slots, WordId } from '../words'
import type { Env } from './env'
import { foundRich } from './rich'
import { whyHtml } from './right'

type A = Env['ctx']['actions']
type Line = { id: WordId; slots?: Slots }

/** The molecule an X1 screen names, in the words' notation. */
export const speciesOf = (s: State): string => (s.screen === 'X1-cn' || s.entry === 'item:x1-cn' ? 'CN^−' : s.species ? `${s.species.charAt(0).toUpperCase()}${s.species.slice(1)}` : '')
const worked = (s: State) => (s.set ? s.ladder[s.set]?.phase : null) === 'worked'
const faded = (s: State) => (s.set ? s.ladder[s.set]?.phase : null) === 'faded'

/** A level's name on the screen: the slide's 3σ on CN⁻, σ2p on a molecule of one element. */
export const levelNameOf = (s: State, lv: LevelId): string => (s.screen === 'X1-cn' ? heteroText(lv) : levelText(lv))

// ---------------------------------------------------------------------------------------------
// what each part says (pure: the tests sweep these)

/** The prompt of an open part. */
export function promptOf(s: State, p: FoundPart): Line | null {
  const S = speciesOf(s)
  switch (`${s.screen}:${p.id}`) {
    case 'X1-cn:lumo':
      return worked(s) ? { id: 'w.x1.cn.lumo.worked' } : { id: 'w.x1.lumo.prompt', slots: { S } }
    case 'X1-cn:side':
      return { id: 'w.x1.side.prompt' }
    case 'X1-cn:count':
      return { id: 'w.x1.count.prompt' }
    case 'X1-cn:fill':
      return { id: 'w.x1.fill.prompt' }
    case 'X1-cn:homo':
      return { id: 'w.x1.homo.prompt', slots: { S } }
    case 'X1-pick:homo':
      return faded(s) ? { id: 'w.x1.homo.faded', slots: { S } } : { id: 'w.x1.homo.prompt', slots: { S } }
    case 'X1-pick:lumo':
      return faded(s) ? { id: 'w.x1.lumo.faded', slots: { S } } : { id: 'w.x1.lumo.prompt', slots: { S } }
    case 'X2-ozone:nodes':
      return { id: 'w.x2.nodes.prompt' }
    case 'X2-ozone:count':
      return { id: 'w.x2.count.prompt' }
    case 'X2-ozone:fill':
      return { id: 'w.x2.fill.prompt' }
    case 'X2-ozone:type':
      return { id: 'w.x2.type.prompt' }
    case 'X2-ozone:where':
      return { id: 'w.x2.where.prompt' }
    case 'X2-ozone:bo':
      return { id: 'w.x2.bo.prompt' }
    default:
      return null
  }
}

/** The how-to line of a part (one per gesture). */
export function howtoOf(s: State, p: FoundPart): WordId[] {
  if (p.kind !== 'ask') return []
  if (p.id === 'homo' || p.id === 'lumo' || p.id === 'type') return ['w.x1.howto.tap']
  if (p.id === 'side') return ['w.g4-4.howto']
  if (p.id === 'where') return ['w.x2.where.howto']
  if (p.id === 'count') return ['w.x2.count.howto']
  if (p.id === 'bo') return ['w.x2.bo.howto']
  if (p.id === 'nodes') return ['w.x2.nodes.howto']
  if (p.id === 'fill') return ['w.x2.fill.howto']
  return []
}

/** The choices of a pick in the panel (the level picks sit on the board). */
export function choicesOf(s: State, p: FoundPart): { value: string; label: WordId }[] {
  if (s.screen === 'X1-cn' && p.id === 'side')
    return [
      { value: 'C', label: 'w.x1.side.C' },
      { value: 'N', label: 'w.x1.side.N' },
    ]
  if (s.screen === 'X2-ozone' && p.id === 'where')
    return [
      { value: 'middle', label: 'w.x2.where.middle' },
      { value: 'one-end', label: 'w.x2.where.one-end' },
      { value: 'both-ends', label: 'w.x2.where.both-ends' },
    ]
  return []
}

/** The lines a settled part leaves: a worked move's line, a right answer's why-line (a handed-over answer's line is
 *  its card's answer row). */
export function revealOf(s: State, p: FoundPart, rec: StepRecord, a: A): Line[] {
  const S = speciesOf(s)
  if (p.kind === 'next') {
    const id = ({ m1: 'w.x1.cn.m1', m2: 'w.x1.cn.m2', m3: 'w.x1.cn.m3', m4: 'w.x1.cn.m4', fill: 'w.x1.fill.done' } as Record<string, WordId>)[p.id]
    return id ? [{ id }] : []
  }
  if (!rec.right) return []
  const c = a.frontierOf(s)
  switch (p.id) {
    case 'homo':
      return c ? [{ id: 'w.x1.homo.right', slots: { L: levelNameOf(s, c.homo), S } }] : []
    case 'lumo':
      return c ? [{ id: 'w.x1.lumo.right', slots: { L: levelNameOf(s, c.lumo), S } }] : []
    case 'side':
      return [{ id: 'w.x1.side.right' }]
    case 'count':
      return s.screen === 'X1-cn' ? [{ id: 'w.x1.count.right' }] : [{ id: 'w.x2.count.right' }, { id: 'w.x2.count.right2' }]
    case 'nodes':
      return [{ id: 'w.x2.nodes.right' }]
    case 'fill':
      return [{ id: 'w.x2.fill.right' }]
    case 'type':
      return [{ id: 'w.x2.type.right' }]
    case 'where':
      return [{ id: 'w.x2.where.right' }, { id: 'w.x2.where.right2' }]
    case 'bo':
      return [{ id: 'w.x2.bo.right' }, { id: 'w.x2.bo.right2' }]
    default:
      return []
  }
}

/** A wrong answer's card at try `tries` of `last` (wrong-ideas.md §1.3, §1.4): what it is, why it doesn't fit, and the
 *  smaller question, or on the answer try the answer in place of the question. Null when the engine names no idea. */
export function cardOf(s: State, p: FoundPart, v: Answer, tries: number, last: number, c: FrontierCase | null): Line[] | null {
  const S = speciesOf(s)
  const answerTry = tries >= last
  const three = (base: string, slots: Slots = {}, ask: Line | null, answer: Line): Line[] => [{ id: `${base}.what` as WordId, slots }, { id: `${base}.why` as WordId, slots }, ...(answerTry ? [answer] : ask ? [ask] : [])]
  const id = p.id
  if (id === 'homo' || id === 'lumo') {
    if (!c || v.kind !== 'choice') return null
    const idea = frontierIdeas(c, id, v.value as LevelId)[0]
    if (!idea) return null
    const L = levelNameOf(s, v.value as LevelId)
    const answer: Line = id === 'homo' ? { id: 'w.xc.fr.homo.answer', slots: { S, H: levelNameOf(s, c.homo) } } : { id: 'w.xc.fr.lumo.answer', slots: { S, U: levelNameOf(s, c.lumo) } }
    return three(`w.xc.fr.${idea}`, { L, S }, { id: `w.xc.fr.${idea}.ask` as WordId, slots: { L, S } }, answer)
  }
  if (id === 'side') {
    if (v.kind !== 'choice' || sideIdeas(v.value as 'C' | 'N').length === 0) return null
    return [{ id: 'w.xc.side.what' }, { id: 'w.xc.side.why' }, { id: 'w.xc.side.answer' }]
  }
  if (id === 'count' && s.screen === 'X1-cn') {
    if (v.kind !== 'number') return null
    const idea = cnCountIdeas(v.value)[0]
    if (!idea) return null
    return three(`w.xc.count.${idea}`, { n: v.value }, { id: `w.xc.count.${idea}.ask` as WordId }, { id: 'w.x1.cn.m2' })
  }
  if (id === 'count') {
    if (v.kind !== 'number') return null
    const idea = piCountIdeas(v.value)[0]
    if (!idea) return null
    return three(`w.xc.pi.${idea}`, { n: v.value }, { id: `w.xc.pi.${idea}.ask` as WordId }, { id: 'w.xc.pi.answer' })
  }
  if (id === 'nodes') {
    if (v.kind !== 'labels') return null
    const map = Object.fromEntries(Object.entries(v.map).map(([k, x]) => [Number(k), x as Slot])) as Record<number, Slot>
    const idea = nodeIdeas(map)[0]
    if (!idea) return null
    // the first picture on a wrong level, from the lowest node count up
    const RIGHT: Slot[] = ['low', 'mid', 'high']
    const k = [0, 1, 2].find((x) => map[x] !== RIGHT[x]) ?? 0
    const slots = { nodes: `__nodes.n${k}`, slot: `__slot.${map[k]}` }
    return three(`w.xc.nodes.${idea}`, slots, { id: `w.xc.nodes.${idea}.ask` as WordId, slots }, { id: 'w.xc.nodes.answer' })
  }
  if (id === 'fill') {
    if (v.kind !== 'taps') return null
    const f = { pi: 0, nb: 0, 'pi-star': 0 }
    for (const t of v.targets) f[t as keyof typeof f]++
    const idea = piFillIdeas(f)[0]
    if (!idea) return null
    return three(`w.xc.fill.${idea}`, {}, { id: `w.xc.fill.${idea}.ask` as WordId }, { id: 'w.xc.fill.answer' })
  }
  if (id === 'type') {
    if (v.kind !== 'choice') return null
    const idea = nbLevelIdeas(v.value as 'pi' | 'nb' | 'pi-star')[0]
    if (!idea) return null
    return three(`w.xc.type.${idea}`, {}, { id: 'w.xc.type.ask' }, { id: 'w.xc.type.answer' })
  }
  if (id === 'where') {
    if (v.kind !== 'choice') return null
    const idea = nbWhereIdeas(v.value as 'middle' | 'one-end' | 'both-ends')[0]
    if (!idea) return null
    return three(`w.xc.where.${idea}`, {}, { id: 'w.xc.where.ask' }, { id: 'w.xc.where.answer' })
  }
  if (id === 'bo') {
    if (v.kind !== 'number') return null
    const idea = ooIdeas(v.value)[0]
    if (!idea) return null
    const what: Line = idea === 'oo-one-drawing' ? { id: v.value === 2 ? 'w.xc.oo.oo-one-drawing.what.2' : 'w.xc.oo.oo-one-drawing.what.1' } : { id: `w.xc.oo.${idea}.what` as WordId, slots: { n: boText(v.value) } }
    return [what, { id: `w.xc.oo.${idea}.why` as WordId }, answerTry ? { id: 'w.xc.oo.answer' } : { id: `w.xc.oo.${idea}.ask` as WordId }]
  }
  return null
}

/** A card's lines as text (the {slot} word rows filled in). */
export function cardText(lines: readonly Line[], text: (id: WordId, slots?: Slots) => string): string[] {
  return lines.map((l) => {
    const slots = { ...(l.slots ?? {}) }
    for (const [k, v] of Object.entries(slots)) {
      if (typeof v === 'string' && v.startsWith('__slot.')) slots[k] = text(`w.xc.slot.${v.slice(7)}` as WordId)
      if (typeof v === 'string' && v.startsWith('__nodes.')) slots[k] = text(`w.xc.nodes.${v.slice(8)}` as WordId)
    }
    return text(l.id, slots)
  })
}

// ---------------------------------------------------------------------------------------------
// the panel

const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

/** Whether a settled part's line has landed and been given its read pause (the next question waits for it). */
export function readDone(env: Env, s: State, p: FoundPart): boolean {
  const key = env.ctx.actions.askKey(p.ask)
  const r = s.answers[key]
  if (!r) return true
  if (p.kind === 'next') return env.ui.shown.has(key)
  // M-RIGHT: a right answer leads on when its shared moment lets go (part.ts holds `ui.held` while it runs)
  if (r.right) return env.ui.shown.has(key) && env.ui.held !== key
  return env.ui.shown.has(`${key}#read`)
}

/** The last try's card on a part, as text lines, or null (it arrives at +160 ms: `ui.cards`). */
export function cardLinesOf(env: Env, s: State, p: FoundPart): string[] | null {
  const a = env.ctx.actions
  const key = a.askKey(p.ask)
  const r = s.answers[key]
  if (!r || r.right || !env.ui.cards.has(`${key}#${r.tries}`)) return null
  const v = s.lastWrong[key] ?? r.answer
  if (!v) return null
  const verdict = a.judgeFound(s, p.ask, v)
  const last = verdict ? a.answerTryOf(verdict) : 3
  const lines = cardOf(s, p, v, r.given ? Math.max(r.tries, last) : r.tries, last, a.frontierOf(s))
  return lines ? cardText(lines, (id, sl) => env.ctx.words.text(id, sl)) : null
}

export function extrasPanelHtml(env: Env, s: State): string {
  const a = env.ctx.actions
  const w = env.ctx.words
  const rich = foundRich((plain) => orbMarkup(w.markup, plain))
  rich.screen(s)
  const say = (plain: string) => rich.html(plain)
  const line = (l: Line, cls = 'mo-fline') => `<p class="mo-piece ${cls}">${say(w.text(l.id, l.slots))}</p>`
  const parts = a.partsOf(s)
  const open = a.openPart(s)
  const out: string[] = []
  const S = speciesOf(s)
  // the screen's lead lines, while its first part is open
  const first = parts[0]
  if (first && open?.id === first.id) {
    // CN⁻'s lead lines open its worked example; its later runs go straight to the question (a phone's panel fits it)
    if (s.screen === 'X1-cn' && worked(s)) out.push(line({ id: 'w.x1.cn.lede' }, 'mo-fprompt'), line({ id: 'w.x1.cn.labels' }, 'mo-fnote'))
    if (s.screen === 'X1-pick') out.push(line({ id: 'w.x1.pick.lede', slots: { S } }, 'mo-flede'))
    if (s.screen === 'X2-ozone') out.push(line({ id: 'w.x2.lede' }, 'mo-fprompt'), line({ id: 'w.x2.lede2' }, 'mo-fline'))
  }
  // the settled parts: their pills and lines stay (learning-apps: checks stay on screen). Only the last settled part keeps
  // its whole why-line and card; earlier parts fold to their first line on desktop and to their pill on a phone, so
  // the open question stays in view (design gate r1: a 13-line done panel, a stale card heading CN⁻'s panel)
  let ready = true
  const settledParts = parts.slice(0, open ? parts.findIndex((p) => p.id === open.id) : parts.length).filter((p) => s.answers[a.askKey(p.ask)])
  const lastSettled = settledParts[settledParts.length - 1]?.id
  for (const p of parts) {
    if (p.id === open?.id) break
    const brief = env.phone() && p.id !== lastSettled
    const key = a.askKey(p.ask)
    const r = s.answers[key]
    if (!r) continue
    const ch = choicesOf(s, p).find((c) => r.answer?.kind === 'choice' && c.value === r.answer.value)
    const shown = env.ui.shown.has(key)
    if (ch) out.push(`<div class="mo-piece mo-fpill${shown ? (r.right ? ' is-right' : ' is-wrong') : ''}" data-pill="${p.id}">${shown && r.right ? '<i class="mo-fcheck" aria-hidden="true"></i>' : ''}<span>${w.html(ch.label)}</span></div>`)
    const folded = p.id !== lastSettled
    const lines = shown && !brief ? revealOf(s, p, r, a).slice(0, folded ? 1 : undefined) : []
    // M-RIGHT: a right answer's first line is its why-line (foundations/right.ts whyHtml), where part.ts's moment finds
    // it; a second line stays a reveal line under it, so on a short phone Next still scrolls in under the last line
    // (X2's bond order at 320x568: the two lines as one why-line outgrew the panel and kept Next below it)
    const [first, ...rest] = lines
    if (r.right && p.kind === 'ask' && first) out.push(whyHtml(say(w.text(first.id, first.slots)), `why-${key}`), ...rest.map((l) => line(l, 'mo-fline mo-freveal')))
    else for (const l of lines) out.push(line(l, 'mo-fline mo-freveal'))
    const card = folded ? null : cardLinesOf(env, s, p)
    if (card) out.push(cardHtml(card.map(say)))
    ready = readDone(env, s, p)
  }
  // the open part's question and controls wait for the last line's read pause (M-RIGHT) and for any film
  if (open && ready && !env.ui.busy) {
    const key = a.askKey(open.ask)
    if (open.kind === 'ask') {
      const pr = promptOf(s, open)
      if (pr) out.push(line(pr, 'mo-fprompt'))
      for (const h of howtoOf(s, open)) out.push(`<p class="mo-piece mb-how mo-fhow"><span class="mb-how-mark" aria-hidden="true"></span>${w.html(h)}</p>`)
      const choices = choicesOf(s, open)
      if (choices.length)
        out.push(`<div class="mo-piece mo-fchoices" role="group">${choices.map((c, i) => `<button type="button" class="mb-btn mb-btn-soft mo-fchoice" data-fact="choice" data-value="${c.value}" data-cue="choice:${c.value}" data-key="${i + 1}"><span>${w.html(c.label)}</span></button>`).join('')}</div>`)
      if (open.id === 'count' || open.id === 'bo') {
        const d = s.draft[key]
        const v = d?.kind === 'number' ? d.value : open.id === 'bo' ? 1 : 0
        out.push(
          `<div class="mo-piece mo-fcount" data-cue="stepper:count"><button type="button" class="mb-btn mb-btn-soft mo-fstep" data-xact="minus" aria-label="${esc(w.text('w.f0-2.aria.minus'))}">−</button><output class="mo-fnum" aria-live="polite">${open.id === 'bo' ? esc(boText(v)) : v}</output><button type="button" class="mb-btn mb-btn-soft mo-fstep" data-xact="plus" aria-label="${esc(w.text('w.f0-2.aria.plus'))}">+</button></div>` +
            `<button type="button" class="mo-piece mb-btn mb-btn-main mo-fcheckbtn" data-xact="check" data-cue="check">${w.html('w.f0-2.btn.check')}</button>`,
        )
      }
      if (open.id === 'fill' && s.screen === 'X2-ozone') {
        const d = s.draft[key]
        const k = d?.kind === 'taps' ? d.targets.length : 0
        out.push(`<p class="mo-piece mo-fstrip" data-chip="placed">${w.html('w.x2.fill.placed', { k })}</p>`)
        out.push(`<div class="mo-piece mo-xbtns"><button type="button" class="mb-btn mb-btn-soft" data-xact="clear"${k ? '' : ' disabled'}>${w.html('w.x2.fill.btn.clear')}</button><button type="button" class="mb-btn mb-btn-main mo-fcheckbtn" data-xact="check"${k === 4 ? ' data-cue="check"' : ' disabled'}>${w.html('w.x2.fill.btn.check')}</button></div>`)
      }
      if (open.id === 'nodes') {
        const d = s.draft[key]
        const k = d?.kind === 'labels' ? Object.keys(d.map).length : 0
        out.push(`<button type="button" class="mo-piece mb-btn mb-btn-main mo-fcheckbtn" data-xact="check"${k === 3 ? ' data-cue="check"' : ' disabled'}>${w.html('w.x2.nodes.btn.check')}</button>`)
      }
      const card = cardLinesOf(env, s, open)
      if (card) out.push(cardHtml(card.map(say)))
    } else if (open.kind === 'next') {
      if (open.id === 'fill') out.push(line({ id: 'w.x1.fill.prompt' }, 'mo-fprompt'))
      out.push(nextBtn(w))
    }
  }
  // the screen is done: Next once the last line has landed and been read
  if (!open && ready && !env.ui.busy) out.push(nextBtn(w))
  return `<div class="mo-scroll mo-fpanel mo-xpanel" data-screen="${s.screen ?? ''}">${out.join('')}</div>`
}

const nextBtn = (w: Env['ctx']['words']) => `<button type="button" class="mo-piece mb-btn mb-btn-main mo-fnext" data-fact="next" data-cue="next">${w.html('w.l0.btn.next')}</button>`
function cardHtml(lines: string[]): string {
  const [lead, ...rest] = lines
  return `<div class="mo-piece mb-coach mo-fcard" role="status"><p class="mb-coach-lead"><span>${lead ?? ''}</span></p>${rest.map((x) => `<p class="mb-coach-why">${x}</p>`).join('')}</div>`
}
