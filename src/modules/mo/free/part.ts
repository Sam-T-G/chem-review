// The free build part (M-FREE, W5; plan B-guided/board-and-sim.md §10, §9.1, §9.2, §5.1, §6; C-practice/terms-and-nav.md
// §9.4; lead fix round 1 rulings 1 to 7). On the Free build tab it paints the panel (the pair view head with its magnet,
// the element picker, folded to the chosen element on a phone after a pick, the charge stepper, Fill for me, the
// what-if switch where the dock has no room for it, the lines that read the board, the how-to rows and the way back to
// the lesson map), the check strip, the desktop ledger, the empty 1s picture on the board before a pick, Fill for me's
// order numbers and finishing hop, and the charge films (an electron leaving for the charge or arriving in the bank).
// The board itself is M-DIAG's (diagram/board.ts takes free build's taps, drags and keys, refuses a third electron and
// an electron past the species' count, each with its line); this part changes the store only through ctx.actions.
// Nothing here is judged right or wrong; what a lesson not yet finished asks is never shown (free/model.ts READS).
import { pose, type CueFrame } from '../../../kit/cue'
import { orbHtml } from '../../../kit/greek'
import { ICON } from '../../../kit/html'
import { atomBall as ball } from '../diagram/glyphs'
import { GESTURE, type HowTo } from '../../../kit/howto'
import { diagram, levelsOf, levelText, moKey, orderFor, otherOrder, parseMoKey, type MoAtom, type MoOrder, type MoSpecies, type OrbitalKey } from '../../../chem/mo'
import { motion } from '../../../theme/tokens'
import type { State } from '../actions'
import { ELEMENT, formula } from '../coach'
import { boardClearToast, boardSwapInPanel, boardToggleWhatIf, boardWhatIf } from '../diagram/part'
import { createPairView, PAIR, PAIR_LOOK, type PairLook, type PairState, type PairView } from '../diagram/pairview'
import { miniLayout } from '../diagram/layout'
import { miniSvg } from '../diagram/svg'
import type { LessonId } from '../flow'
import { definePart, type PartCtx } from '../plug'
import { decorateHtml, makeRich } from '../terms'
import { ms } from '../timing'
import type { WordId } from '../words'
import { chargeText, elementOpen, elementOpensAfter, fillNumbers, firstCharge, FREE_ELEMENTS, freeChips, freeCue, freeLines, freeOpen, FREE_OPENS, freePair, freeRead, freeSpecies, freeTiles, gatesOf, lockLine, moreLine, stepCharge, type FreePair, type FreeRead, type PairMemo } from './model'

const NOTHING: CueFrame = { halos: [], hand: null, carry: null, line: null }
const RING = '<svg class="mo-chip-ring" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/></svg>'
/** The magnet beside the pair view (DS §3 Magnet; the same drawing as the guided head's, ui/panel.ts MAGNET). */
const MAGNET = `<span class="mo-magnet" aria-hidden="true"><svg class="mo-mag-arcs" viewBox="0 0 16 32"><path d="M14 9q-6 7 0 14M10 6q-8 10 0 20M6 3q-10 13 0 26"/></svg><svg class="mo-mag-body" viewBox="0 0 30 32"><path class="mo-mag-lip" d="M28 4H16a12 12 0 0 0 0 24h12" transform="translate(0 2)"/><path class="mo-mag-u" d="M28 4H16a12 12 0 0 0 0 24h12"/><rect class="mo-mag-tip" x="23" y="1" width="6.5" height="6" rx="1.5"/><rect class="mo-mag-tip" x="23" y="25" width="6.5" height="6" rx="1.5"/></svg></span>`
/** A key drawn for the keyboard how-to row (design m4), in the how-to icons' box and stroke. */
const KEY_ICON = '<svg class="mb-how-icon mo-free-key" viewBox="0 0 72 60" aria-hidden="true"><rect x="12" y="12" width="48" height="36" rx="8"/><path d="M24 30h24M40 22l8 8-8 8"/></svg>'
const ORB_NAME = /[σπ]\*?[12][sp]/g
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const lessonNo = (l: LessonId) => Number(l.slice(1))

/** A line under the controls after a refused press: what happened, and for a locked one the lesson that opens it. */
type Note = { k: string; text: string; lesson: LessonId | null; until: number }

/** The pair view's ball size, shrunk to the slot it sits in (as the guided head does, ui/panel.ts fitLook). */
function fitLook(base: PairLook, width: number): PairLook {
  const d = Math.max(16, Math.min(base.d, Math.floor(width / (PAIR.far + 1))))
  if (d === base.d || !width) return base
  const k = d / base.d
  const half = (x: number) => Math.max(1, Math.round(x * k * 2) / 2)
  return { d, stick: half(base.stick), stickGap: half(base.stickGap), dash: [half(base.dash[0]), half(base.dash[1])], q: Math.round(base.q * k) }
}

export function createFreePart() {
  let ctx: PartCtx
  let alive = false
  let on = false
  let memo: PairMemo = null
  let pv: { view: PairView; key: string; state: string } | null = null
  let note: Note | null = null
  let noteTimer = 0
  /** Fill for me's film: the boards to show, the next one's index, and the board it last put on the store. */
  let film: { timer: number; steps: State[]; i: number; shown: State['board']; order: MoOrder } | null = null
  /** Fill for me's order numbers (§10.3): shown from the film's first electron until the board or species changes. */
  let nums: { species: string; order: MoOrder; board: State['board']; seen: Set<string> } | null = null
  /** A charge change's ghost outlines (§10.2), up until the next change. */
  let ghosts: { board: State['board']; els: HTMLElement[] } | null = null
  let shownAt = 0
  let pressed = false
  let lastPair: FreePair | null = null
  let tray: HTMLElement | null = null
  /** Phone: the picker folds to the chosen element after a pick, and opens again with Change element (design M4). */
  let pickerOpen = true
  /** The how-to rows behind More stay open across repaints once the student opens them. */
  let howOpen = false
  let swallowClick = false
  /** When the student last scrolled the panel themselves: a wheel turn, a key, a drag (code r3 M1). */
  let userScrollAt = -Infinity
  /** A finger or pointer is down anywhere in the module (re-check r3 B1 and (ii)). */
  let pointerDown = false
  /** When the last Fill for me film started: a scroll of the student's during it keeps done()'s settle off. */
  let filmAt = -Infinity
  /** The student is scrolling: a pointer is down, or they scrolled within freeUserScroll. */
  /** A finger is on the screen: a touch pan sends pointercancel at its start, so the touch events say when it lifts. */
  let touchDown = false
  const scrolling = () => pointerDown || touchDown || performance.now() - userScrollAt < ms('freeUserScroll')
  /** The one pending settle after a press (PM item 3), cancelled by the student's own scroll or press (item 2). */
  let settleTimer = 0
  /** The scrollTop this part last wrote (a settle, a held line, the painter's restore): a scroll event that lands on
   *  any other value is not this part's. */
  let ownTop = -1
  /** The note row's key at the last paint, so a paint that adds or removes it holds the rows still (code r3 M2). */
  let lastNoteK: string | null = null
  /** The --mo-sticky-h this part last wrote on the panel. */
  let stickyH = ''
  /** The part's two live regions (DS §4.13), made once per mount, so a repaint never repeats an announcement. */
  let polite: HTMLElement | null = null
  let loud: HTMLElement | null = null
  const announce = (el: HTMLElement | null, text: string) => {
    if (!el) return
    el.textContent = ''
    el.textContent = text
  }
  const rich = makeRich(() => ctx?.store.getState() ?? null)

  const st = () => ctx.store.getState()
  const w = () => ctx.words
  const h = (id: WordId, slots: Record<string, string | number> = {}) => ctx.words.html(id, slots)
  const t = (id: WordId, slots: Record<string, string | number> = {}) => ctx.words.text(id, slots)
  const say = (plain: string) => decorateHtml(rich(plain), ctx.words.markup)
  const lbl = (plain: string) => ctx.words.markup(plain).replace(ORB_NAME, (n) => `<span class="mo-lorb" data-orb="${n}">${orbHtml(n)}</span>`)
  const desktop = () => window.matchMedia('(min-width: 881px)').matches
  /** Where the dock has no room for the what-if switch: the board's own test, so the switch is always in one of the two
   *  places (code r2 n3: a copy of the rule on the raw window height left a band of window sizes with neither). */
  const narrow = () => boardSwapInPanel()
  const tier = () => ctx.motion.fx().tier
  const still = () => tier() === 'still'
  const speciesOf = (s: State): MoSpecies | null => {
    const key = freeSpecies(s)
    if (!key) return null
    const p = parseMoKey(key)
    return p.ok ? p.s : null
  }
  /** The order the board shows: the species' own, or the other one while the what-if switch is on (ruling 2). */
  /** The what-if switch holds the chips until its shot's payoff; the species they were last drawn for. */
  let chipsAt = 0
  let chipsTimer = 0
  let chipsOf: string | null = null
  const shownOrder = (sp: MoSpecies): MoOrder => {
    const own = orderFor(sp)
    return boardWhatIf() ? (otherOrder(own) ?? own) : own
  }
  const stage = () => ctx.hosts.board.querySelector<HTMLElement>('.mo-stage')

  // ---------------------------------------------------------------------------------------------
  // the panel's HTML

  const piece = (k: string, inner: string, cls = '', extra = '') => `<div class="mo-piece ${cls}" data-k="${k}"${extra}>${inner}</div>`
  const line = (k: string, plain: string, cls = '') => `<p class="mo-piece mo-free-line ${cls}" data-k="${k}">${say(plain)}</p>`
  const btn = (act: string, label: string, key: string, cls = 'mb-btn mb-btn-soft', extra = '') => `<button type="button" class="${cls}" data-act="${act}" data-key="${key}"${extra}>${label}</button>`

  function headHtml(sp: MoSpecies, pair: FreePair): string {
    const el = sp.atoms[0]
    const name = sp.charge === 0 ? h('w.head.name', { X: ELEMENT[el] }) : h('w.head.name.ion', { X: ELEMENT[el], q: chargeText(sp.charge) })
    const mag = pair.magnet ?? ''
    // one box per element (data-kv ""): a charge change or the magnet arriving redraws its inside in place, so the head
    // never deflates and inflates on a stepper press and the pair view mounted in its slot keeps its move (review m4).
    // The name sits under the formula, so it never gives way to the pair view (design M6)
    return `<header class="mo-head mo-piece mo-free-head" data-k="fhead-${el}" data-kv=""${mag ? ` data-mag="${mag}"` : ''}><span class="mo-free-id"><span class="mo-formula">${ctx.words.markup(formula(sp))}</span><span class="mo-hname">${name}</span></span><span class="mo-pv-slot" data-pv="free" aria-hidden="true"></span>${mag ? MAGNET : ''}</header>`
  }

  function pickerHtml(s: State, sp: MoSpecies | null): string {
    // a phone after a pick: the chosen element and Change element, so the controls and the readings stay in view
    if (sp && !desktop() && !pickerOpen) {
      const el = sp.atoms[0]
      return `<div class="mo-piece mo-free-picked" data-k="fpicked" data-kv="${el}"><span class="mo-free-el is-chosen" aria-hidden="true">${ball(el)}</span>${btn('free-change', h('w.free.change'), 'free-change', 'mb-btn mb-btn-soft mo-free-change', ' aria-expanded="false"')}</div>`
    }
    const balls = FREE_ELEMENTS.map((el) => {
      const open = elementOpen(el, s.solved)
      const now = sp?.atoms[0] === el
      const label = open ? cap(ELEMENT[el]) : t('w.free.aria.locked', { Xc: cap(ELEMENT[el]), L: lessonNo(elementOpensAfter(el)) })
      return `<button type="button" class="mo-free-el" data-act="free-el" data-v="${el}" data-key="free-el-${el}" data-locked="${open ? 0 : 1}" aria-pressed="${now}" aria-label="${label}">${ball(el)}</button>`
    }).join('')
    const cue = freeCue(s) === 'picker' ? ' data-cue="picker"' : ''
    return `<div class="mo-piece mo-free-pick" data-k="fpick" data-kv="${sp?.atoms[0] ?? ''}|${s.solved.length}" role="group" aria-label="${h('w.free.aria.picker')}"${cue}>${balls}</div>`
  }

  function noteHtml(): string {
    if (!note) return ''
    const go = note.lesson ? btn('free-goto', h('w.free.goto', { L: lessonNo(note.lesson) }), 'free-goto', 'mb-btn mb-btn-soft mo-free-goto', ` data-v="${note.lesson}"`) : ''
    // announced once through the part's own live region (setNote), not on every repaint (review m5)
    return `<div class="mo-piece mo-free-note" data-k="fnote-${note.k}"><p>${ctx.words.markup(note.text)}</p>${go}</div>`
  }

  function chargeHtml(s: State, sp: MoSpecies): string {
    const el = sp.atoms[0]
    const q = sp.charge
    const end = (dir: 1 | -1) => {
      const r = stepCharge(el, q, dir, s.solved)
      return !r.ok && r.why === 'end'
    }
    const pm = (dir: 1 | -1) => `<button type="button" class="mo-pm" data-act="free-q" data-v="${dir}" data-key="free-q-${dir > 0 ? 'plus' : 'minus'}" aria-label="${h(dir > 0 ? 'w.free.aria.plus' : 'w.free.aria.minus')}"${end(dir) ? ' disabled' : ''}>${dir > 0 ? '+' : '−'}</button>`
    const fillBtn = btn('free-fill', h('w.free.fill-auto'), 'free-fill', 'mb-btn mb-btn-soft mo-free-fill')
    // the what-if switch where the dock has no room for it (320 wide, held sideways), after L9 only (ruling 2, Q52)
    const swap = gatesOf(s.solved).order && orderFor(sp) !== '1s' && narrow() ? btn('free-swap', ICON.swap, 'free-swap', 'mb-btn mb-btn-soft mo-free-swap is-icon', ` aria-pressed="${boardWhatIf()}" aria-label="${h('w.free.swap')}"`) : ''
    // the same box across presses (data-kv ""), so it never waits out an entrance and a quick second press lands (review m4)
    return `<div class="mo-piece mo-stepper mo-free-charge" data-k="fcharge" data-kv=""><span class="mo-stepper-l">${h('w.free.charge')}</span>${pm(-1)}<output class="mo-stepper-v">${ctx.words.markup(chargeText(q))}</output>${pm(1)}${swap}${fillBtn}</div>`
  }

  function howHtml(sp: MoSpecies | null): string {
    const li = (x: HowTo | { icon: string; text: string }) => `<li>${'icon' in x ? x.icon : GESTURE[x.gesture]}<span>${say(x.text)}</span></li>`
    if (!sp) return `<ul class="mb-how mo-piece" data-k="fhow-pick" data-kv="">${li({ gesture: 'tap', text: t('w.free.howto.pick') })}</ul>`
    // after a pick: one row on show and the rest behind More, so the head and the controls stay in view (design M8)
    const top = diagram(orderFor(sp)).levels.at(-1)!.level
    const rest = [li({ gesture: 'tap', text: t('w.free.howto.charge') }), li({ icon: KEY_ICON, text: t('w.g3.howto.keys') }), li({ gesture: 'tap', text: t('w.free.howto-auto') }), li({ gesture: 'tap', text: t('w.shape3d.howto', { lvl: levelText(top) }) })]
    return `<ul class="mb-how mo-piece" data-k="fhow-board" data-kv="">${li({ gesture: 'drag', text: t('w.g3.howto.drag') })}</ul><details class="mo-how-more mo-piece mo-free-more" data-k="fhow-more" data-kv=""${howOpen ? ' open' : ''}><summary>${h('w.sheet.more')}</summary><ul class="mb-how">${rest.join('')}</ul></details>`
  }

  function panelHtml(s: State): string {
    // a new screen for the term finder on every paint: the first use of a term is its button (design m2)
    rich.screen([])
    const out: string[] = []
    if (!freeOpen(s.solved)) {
      out.push(line('flock', t('w.nav.lock.build'), 'mo-lead'))
      const go = piece('flock-go', btn('free-goto', h('w.nav.lock.build.btn'), 'free-goto-l3', 'mb-btn mb-btn-main', ` data-v="${FREE_OPENS}"`))
      const back = piece('ffoot', btn('free-map', h('w.free.back'), 'free-map'), 'mo-footrow')
      // R4 (DIRECTION §3.4 Free build): a desktop's locked tab has the grape head and "Go to Lesson 3" in the pinned foot
      if (desktop()) return `<header class="mb-head mo-flockhead"><span class="mb-bubbles mo-hbub" aria-hidden="true"><i></i><i></i><i></i><i></i></span><div><h2 class="mo-piece" data-k="ftitle">${h('w.nav.tab.build')}</h2></div></header><div class="mo-scroll mo-free">${out.join('')}${back}</div><div class="mo-pinfoot mb-foot mo-flockfoot">${go}</div>`
      out.push(go, back)
      return `<div class="mo-scroll mo-free">${out.join('')}</div>`
    }
    const sp = speciesOf(s)
    const r = sp ? freeRead(sp, s.board, shownOrder(sp)) : null
    if (sp && lastPair) out.push(headHtml(sp, lastPair))
    if (sp && lastPair?.scale) out.push(`<p class="mo-piece mo-free-scale" data-k="fscale">${h('w.pair.scale')}</p>`)
    if (!sp) out.push(`<h2 class="mo-piece mo-free-title" data-k="ftitle">${h('w.nav.tab.build')}</h2>`)
    out.push(pickerHtml(s, sp))
    out.push(noteHtml())
    if (sp) out.push(chargeHtml(s, sp))
    // the lines next, so the reading of the board sits right under its controls; the how-to rows after them
    if (r) for (const l of freeLines(r, w(), s.solved)) out.push(line(`fl-${l.k}`, l.text, l.k === 'bo0' || l.k.startsWith('broken') ? 'mo-free-warn' : l.k === 'config' ? 'mo-free-config' : ''))
    out.push(howHtml(sp))
    const more = moreLine(w(), s.solved)
    // while a lock note says when more opens, the line under the list does not say it again (PM item 8)
    if (more && !note) out.push(line('fmore', more, 'mo-note'))
    out.push(piece('ffoot', btn('free-map', h('w.free.back'), 'free-map'), 'mo-footrow'))
    return `<div class="mo-scroll mo-free">${out.join('')}</div>`
  }

  function chipsHtml(r: FreeRead | null, solved: readonly string[]): string {
    if (!r) return ''
    return freeChips(r, w(), !desktop(), solved)
      .map((c) => {
        const mark = c.state === 'right' ? ICON.check : c.state === 'wait' ? RING : ''
        return `<li class="mo-chip mo-piece" data-k="fchip-${c.key}" data-chip="${c.key}" data-state="${c.state}" aria-label="${ctx.words.markup(c.text)}">${mark}<span class="mo-chip-t"><span class="mo-chip-n">${lbl(c.name)}</span><span class="mo-chip-v">${lbl(c.value)}</span></span></li>`
      })
      .join('')
  }

  function ledgerHtml(r: FreeRead | null, solved: readonly string[]): string {
    if (!r || !desktop()) return ''
    return freeTiles(r, w(), solved).map((x, i) => `<span class="mo-tile mo-piece" data-k="ftile-${i}">${lbl(x)}</span>`).join('')
  }

  // ---------------------------------------------------------------------------------------------
  // painting

  function paint(s: State, before: State | null) {
    if (s.mode !== 'build') {
      if (on) leave()
      return
    }
    // the tab entered from inside a lesson (a tab bar, later): the lesson's species never shows here (code review m11)
    if (s.lesson !== null) {
      queueMicrotask(() => {
        if (alive && st().mode === 'build' && st().lesson !== null) ctx.store.set(ctx.actions.setMode(ctx.actions.toMap(st()), 'build'))
      })
      return
    }
    if (!on) {
      on = true
      shownAt = performance.now()
      pressed = false
      pickerOpen = true
      ctx.root.dataset.moFree = '1'
    }
    if (before && before.species !== s.species && film) stopFilm(false)
    // a move made during the film (a key on an orbital, Undo) ends it where it is: the film never writes over it
    else if (film && s.board !== film.shown) stopFilm(false)
    // the order numbers and the charge ghosts stay until the board or the species changes
    if (nums && (s.species !== nums.species || (s.board !== nums.board && !film))) clearNums()
    if (ghosts && s.board !== ghosts.board) clearGhosts()
    const sp = speciesOf(s)
    if (before && sp && before.species !== s.species) {
      const el = sp.atoms[0]
      announce(polite, sp.charge === 0 ? t('w.head.name', { X: ELEMENT[el] }) : t('w.head.name.ion', { X: ELEMENT[el], q: chargeText(sp.charge) }))
    }
    const r = sp ? freeRead(sp, s.board, shownOrder(sp)) : null
    if (r) {
      const next = freePair(r, memo, s.solved)
      // the memo moves only on a bonded or apart ground state, so a board half filled between O2 and O2+ keeps the step
      memo = next.memo
      lastPair = next.pair
    } else lastPair = null
    const panel = ctx.regions.panel
    const dock = ctx.regions.dock
    const docked = dock.parentElement === panel
    // the note row appearing or leaving above the rows would move them by its height under the head, so the first whole
    // row under the pin keeps its place (code r3 M2, PM item 5)
    const noteK = note?.k ?? null
    const hold = noteK !== lastNoteK ? anchorRow() : null
    lastNoteK = noteK
    ctx.painter.paint('panel', panelHtml(s))
    if (hold) holdRow(hold)
    // held sideways the board puts its dock at the top of the panel (board.ts size()); a panel paint writes the whole
    // panel, so the dock goes back after it (the guided panel does the same)
    if (docked && dock.parentElement !== panel) panel.prepend(dock)
    // a phone: a new species starts at the panel's top, so Charge and Fill for me sit under the head (design M4). After
    // the paint: the painter keeps the old scroll across its redraw
    if (before && before.species !== s.species && !desktop()) {
      const sc = panel.querySelector<HTMLElement>('.mo-scroll')
      if (sc) sc.scrollTop = 0
    }
    ownTop = panel.querySelector<HTMLElement>('.mo-scroll.mo-free')?.scrollTop ?? -1
    // a phone pins the head: a scroll that brings a control into view (a press, focus, Fill for me) lands it below the
    // head, never under it (the panel's scroll-padding reads --mo-sticky-h, as practice's sheet head does; 320x568
    // after a fill: + sat under the pair view)
    const stick = panel.querySelector<HTMLElement>('.mo-free-head')
    stickyH = stick && getComputedStyle(stick).position === 'sticky' ? `${Math.max(0, stick.offsetHeight - 16)}px` : '0px'
    panel.style.setProperty('--mo-sticky-h', stickyH)
    if (performance.now() >= chipsAt || s.species !== chipsOf) ctx.painter.paint('checks', chipsHtml(r, s.solved))
    chipsOf = s.species
    ctx.painter.paint('ledger', ledgerHtml(r, s.solved))
    syncPair(sp)
    syncTray(s, sp)
    if (nums) drawNums(s)
    markBank()
    ctx.cue.wake()
  }

  /** The panel never stops with a row cut by its top edge: the pinned head's bottom on a phone, the scroll's own top
   *  held sideways (under the dock) and on desktop (gate r2 NM2, lead ruling: the head never cuts controls). After Fill
   *  for me, the switch or a charge press, one settle runs once the films that change the layout have ended
   *  (freeSettleLate; PM item 3: the panel moved four times when it ran at every step). It is cancelled by the
   *  student's own scroll or by any press that reaches the root, and it waits while they scrolled within
   *  freeUserScroll (code r3 M1, PM item 2). Rows are read from their layout offsets, never their drawn boxes, which a
   *  piece's arrival film moves. */
  function settleScroll() {
    cancelSettle()
    settleTimer = window.setTimeout(() => {
      settleTimer = 0
      if (alive && on && performance.now() - userScrollAt >= ms('freeUserScroll')) unclip()
    }, ms('freeSettleLate'))
  }
  function cancelSettle() {
    window.clearTimeout(settleTimer)
    settleTimer = 0
  }
  /** The scroll box, its pin (the top edge rows must not cross, from the box's top) and each row's top in its content. */
  function rows() {
    const sc = ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll.mo-free')
    if (!sc) return null
    const head = sc.querySelector<HTMLElement>(':scope > .mo-free-head')
    const pin = head && getComputedStyle(head).position === 'sticky' ? Math.max(0, head.getBoundingClientRect().bottom - sc.getBoundingClientRect().top) : 0
    const base = (el: HTMLElement) => (el.offsetParent === sc ? el.offsetTop : el.offsetTop - sc.offsetTop - sc.clientTop)
    const list = [...sc.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c !== head && c.offsetHeight > 0).map((el) => ({ el, top: base(el), h: el.offsetHeight }))
    return { sc, pin, list }
  }
  function setTop(sc: HTMLElement, v: number) {
    sc.scrollTop = Math.max(0, v)
    ownTop = sc.scrollTop
  }
  /** A row cut at the pin comes down whole, its top at the pin. */
  function unclip() {
    const g = rows()
    if (!g || g.sc.scrollTop <= 0) return
    for (const r of g.list) {
      const y = r.top - g.sc.scrollTop
      if (y < g.pin - 1 && y + r.h > g.pin + 1) return setTop(g.sc, r.top - g.pin)
    }
  }
  /** The first whole row at or under the pin (not the note), with its place on screen. */
  function anchorRow(): { k: string; y: number } | null {
    const g = rows()
    if (!g || g.sc.scrollTop <= 0) return null
    const r = g.list.find((x) => !x.el.classList.contains('mo-free-note') && x.el.dataset.k && x.top - g.sc.scrollTop >= g.pin - 0.5)
    return r ? { k: r.el.dataset.k!, y: r.top - g.sc.scrollTop } : null
  }
  function holdRow(a: { k: string; y: number }) {
    const g = rows()
    const r = g?.list.find((x) => x.el.dataset.k === a.k)
    if (!g || !r) return
    setTop(g.sc, r.top - a.y)
    // a note that arrives above the view comes down to the pin, so the line the press made is read
    const n = g.list.find((x) => x.el.classList.contains('mo-free-note'))
    if (n && n.top < g.sc.scrollTop + g.pin) setTop(g.sc, n.top - g.pin)
    // never a further move while the student scrolls (re-check r3 B1)
    if (!scrolling()) unclip()
  }

  function leave() {
    on = false
    cancelSettle()
    lastNoteK = null
    stopFilm(false)
    clearNums()
    clearGhosts()
    pv?.view.stop()
    pv = null
    memo = null
    lastPair = null
    note = null
    window.clearTimeout(noteTimer)
    delete ctx.root.dataset.moFree
    // the scroll padding under the pinned head is free build's (code r2 n2: the map and foundations set none, so they
    // kept it). The guided panel (its head) and practice paint before this part and set their own: theirs stays
    const panel = ctx.regions.panel
    if (st().mode !== 'practice' && panel.style.getPropertyValue('--mo-sticky-h') === stickyH && !panel.querySelector('.mo-head:not(.mo-free-head)')) panel.style.removeProperty('--mo-sticky-h')
    stickyH = ''
    if (tray) {
      tray.hidden = true
      // R4: out of the screen host, which is hidden again when it holds no layer
      tray.remove()
      ctx.hosts.screen.hidden = ctx.hosts.screen.childElementCount === 0
    }
    // the strip and the desktop tiles are this part's on the tab; the map and the lessons paint their own after it
    if (ctx.painter.last('checks')?.includes('fchip-')) ctx.painter.paint('checks', '')
    if (ctx.painter.last('ledger')?.includes('ftile-')) ctx.painter.paint('ledger', '')
  }

  /** The bank is the cue once a species is on the board (§6): the dock's bank carries data-cue="bank". */
  function markBank() {
    const bank = ctx.regions.dock.querySelector<HTMLElement>('.mo-bank')
    if (!bank) return
    if (freeCue(st()) === 'bank') bank.dataset.cue = 'bank'
    else if (st().mode === 'build') delete bank.dataset.cue
  }

  /** The pair view in the head (board-and-sim.md §9.1 "Free build"): "?" at the middle distance unless the board is the
   *  ground state and L4 is finished; bonded sticks at the distance free/model.ts gives; apart at far for bond order 0.
   *  A change moves the atoms on `ease` and scales a new stick in (H-BOND's short B, no hop, no sparks, no haptic: a
   *  stepper press is not an answer); bond order 0 plays H3-apart short. Still: the end state at once. The ball size
   *  fits the slot (design M5). */
  function syncPair(sp: MoSpecies | null) {
    const slot = ctx.regions.panel.querySelector<HTMLElement>('.mo-pv-slot[data-pv="free"]')
    if (!slot || !sp || !lastPair) {
      pv?.view.stop()
      pv = null
      return
    }
    const look = fitLook(desktop() ? PAIR_LOOK.desktop : PAIR_LOOK.phone, slot.clientWidth)
    const key = `${sp.atoms[0]}|${look.d}`
    let made = false
    if (!pv || pv.key !== key) {
      pv?.view.stop()
      pv = { view: createPairView(slot, { atoms: [sp.atoms[0], sp.atoms[0]], look, tier, fx: ctx.fx }), key, state: '' }
      made = true
    } else if (pv.view.el.parentElement !== slot) slot.append(pv.view.el)
    const p = lastPair
    const want: PairState = p.look === 'question' ? { distance: 'middle', bondOrder: null, question: true } : p.look === 'apart' ? { distance: 'far', bondOrder: null, question: false } : { distance: p.distance, bondOrder: p.bondOrder, question: false }
    const wk = JSON.stringify(want)
    if (pv.state === wk) return
    const was = pv.state ? (JSON.parse(pv.state) as PairState) : null
    pv.state = wk
    if (made || !was || still()) return pv.view.set(want)
    if (want.distance === 'far' && was.distance !== 'far') {
      const beats = ctx.shots.beats({ play: 'H3', part: 'apart', version: 'short' })
      if (beats) return void pv.view.play('apart-short', beats)
    }
    const atoms = [...pv.view.el.querySelectorAll<HTMLElement>('.mo-pv-atom')]
    const from = atoms.map((a) => a.style.transform)
    const oldSticks = pv.view.el.querySelectorAll('.mo-pv-stick').length
    pv.view.set(want)
    atoms.forEach((a, i) => {
      if (from[i] && from[i] !== a.style.transform) a.animate([{ transform: from[i]! }, { transform: a.style.transform }], { duration: motion.t.move, easing: motion.ease.ease })
    })
    const sticks = [...pv.view.el.querySelectorAll<HTMLElement>('.mo-pv-stick')]
    if (sticks.length !== oldSticks) for (const k of sticks) k.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms('grow'), easing: motion.ease.ease })
  }

  /** Before an element is picked the tray shows the 1s diagram's two empty levels at 0.35 behind the picker's glow (V 14). */
  function syncTray(s: State, sp: MoSpecies | null) {
    if (!tray) {
      tray = document.createElement('div')
      tray.className = 'mo-freetray'
      tray.setAttribute('aria-hidden', 'true')
    }
    // R4 (MO rethink, DIRECTION §3.4 Free build): while the tab is locked, H2 waits on the tray as two faced atoms at
    // Lewis size (the atom view); open with nothing picked, the 1s diagram's empty levels as before
    const locked = s.mode === 'build' && !freeOpen(s.solved)
    const show = locked || (s.mode === 'build' && !sp)
    tray.hidden = !show
    // R4 (SEAMS.md, lead ruling 2026-12-12): the tray layer stands in the screen host only while it shows, so it turns
    // with R2's tray; the host is hidden exactly when it holds no layer
    const screenHost = ctx.hosts.screen
    if (show && tray.parentElement !== screenHost) screenHost.append(tray)
    if (!show && tray.parentElement) tray.remove()
    screenHost.hidden = screenHost.childElementCount === 0
    const kind = locked ? 'locked' : 'open'
    if (show && tray.dataset.kind !== kind) {
      tray.dataset.kind = kind
      // the map's mint tray (mo.css .mo-maptray), with the picture faded on its floor
      tray.innerHTML = locked
        ? `<div class="mo-maptray"><div class="mo-maptray-floor"><span class="mo-freewait">${ball('H')}<i class="mo-freewait-stick"></i>${ball('H')}<i class="mo-freewait-shadow"></i></span></div></div>`
        : `<div class="mo-maptray"><div class="mo-maptray-floor"><span class="mo-freetray-pic">${miniSvg(miniLayout(diagram('1s'), { width: 220, height: 250, padding: 16 }))}</span></div></div>`
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Fill for me's order numbers and the finishing hop (board-and-sim.md §10.3, §7 `number-fill`, §4 "Diagram finished")

  /** One number per level that holds an electron, in filling order, beside the level's lines: desktop a 16 px circle,
   *  a phone a 12 px one. §7 number-fill puts it 6 px left of the level's left end (a phone at the label column), where
   *  the circles sat on the dashed correlation lines and the order box's edge (gate r2 n2), and over a short phone line
   *  there is no room left of the arrows. So each number takes the first of five places that touches nothing drawn:
   *  over the first line's left end, under it, over the last line's right end, under it, then §7's place; with none
   *  free, the place that touches least. A number pops the first time it shows (scale 0.6 → 1 over t.pop on spring),
   *  never in Still. */
  function drawNums(s: State) {
    const stg = stage()
    if (!nums || !stg) return
    let box = stg.querySelector<HTMLElement>(':scope > .mo-free-nums')
    if (!box) {
      box = document.createElement('div')
      box.className = 'mo-free-nums'
      box.setAttribute('aria-hidden', 'true')
      stg.append(box)
    }
    const phone = !desktop()
    const size = phone ? 12 : 16
    const gap = phone ? 3 : 5
    const sr = stg.getBoundingClientRect()
    const k = stg.offsetWidth > 0 ? sr.width / stg.offsetWidth : 1
    type R = { l: number; t: number; r: number; b: number }
    const local = (c: DOMRect): R => ({ l: (c.left - sr.left) / k, t: (c.top - sr.top) / k, r: (c.right - sr.left) / k, b: (c.bottom - sr.top) / k })
    const bars = [...stg.querySelectorAll<SVGLineElement>('line.mo-bar')].map((b) => local(b.getBoundingClientRect())).map((r) => ({ ...r, y: (r.t + r.b) / 2 }))
    // what a number must not touch: the dashed lines and the order box's edge (as segments), the names and tags, the lines, the
    // check strip over the board, the other numbers, and each level's arrows
    const segs: [number, number, number, number][] = []
    for (const ln of stg.querySelectorAll<SVGLineElement>('line.mo-dash')) {
      const m = ln.getScreenCTM()
      if (!m) continue
      const a = new DOMPoint(ln.x1.baseVal.value, ln.y1.baseVal.value).matrixTransform(m)
      const b = new DOMPoint(ln.x2.baseVal.value, ln.y2.baseVal.value).matrixTransform(m)
      segs.push([(a.x - sr.left) / k, (a.y - sr.top) / k, (b.x - sr.left) / k, (b.y - sr.top) / k])
    }
    const ob = stg.querySelector('.mo-order-box')
    if (ob) {
      const o = local(ob.getBoundingClientRect())
      segs.push([o.l, o.t, o.r, o.t], [o.l, o.b, o.r, o.b], [o.l, o.t, o.l, o.b], [o.r, o.t, o.r, o.b])
    }
    const rects: R[] = [...ctx.hosts.board.querySelectorAll('.mo-stage g.mo-label, .mo-stage .mo-ao-label, .mo-inner1s, .mo-tag')].map((g) => local(g.getBoundingClientRect())).filter((r) => r.r > r.l)
    rects.push(...bars)
    const strip = ctx.regions.checks.getBoundingClientRect()
    if (strip.height > 0 && ctx.regions.checks.childElementCount > 0) rects.push(local(strip))
    const levels = levelsOf(nums.order)
    for (const lvl of levels) {
      const es = lvl.orbitals.flatMap((o) => [...stg.querySelectorAll<HTMLElement>(`.mo-e[data-k^="${o}:"]`)])
      const lb = levelBars(lvl.level)
      if (!es.length || !lb.length) continue
      // every spot of the level, filled or still to come: the arrows sit symmetric about each line's middle
      const e = es[0]!
      const ec = local(e.getBoundingClientRect())
      const near = lb.reduce((a, b) => (Math.abs((b.l + b.r) / 2 - (ec.l + ec.r) / 2) < Math.abs((a.l + a.r) / 2 - (ec.l + ec.r) / 2) ? b : a))
      const d = Math.abs((ec.l + ec.r) / 2 - (near.l + near.r) / 2)
      const w = e.offsetWidth || ec.r - ec.l
      const h = e.offsetHeight || ec.b - ec.t
      for (const b of lb) {
        const mid = (b.l + b.r) / 2
        rects.push({ l: mid - d - w / 2, r: mid + d + w / 2, t: b.y - h - 2, b: b.y })
      }
    }
    function levelBars(level: string) {
      const lv = stg!.querySelector<HTMLElement>(`.mo-levelbox[data-cue="level:${level}"]`)
      if (!lv) return []
      const zl = parseFloat(lv.style.left)
      const zt = parseFloat(lv.style.top)
      const zr = zl + parseFloat(lv.style.width)
      const zb = zt + parseFloat(lv.style.height)
      return bars.filter((b) => b.y >= zt && b.y <= zb && (b.l + b.r) / 2 >= zl && (b.l + b.r) / 2 <= zr)
    }
    const W = stg.offsetWidth
    const H = stg.offsetHeight
    const hits = (x: number, y: number) => {
      const cx = x + size / 2
      const cy = y + size / 2
      const rr = size / 2 + 1
      let n = x < 0 || y < 0 || x + size > W || y + size > H ? 1 : 0
      for (const [ax, ay, bx, by] of segs) {
        const dx = bx - ax
        const dy = by - ay
        const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy || 1)))
        if (Math.hypot(ax + t * dx - cx, ay + t * dy - cy) < rr) n++
      }
      for (const r of rects) if (x - 1 < r.r && x + size + 1 > r.l && y - 1 < r.b && y + size + 1 > r.t) n++
      for (const o of box!.querySelectorAll<HTMLElement>('.mo-free-num')) {
        const ox = parseFloat(o.style.left)
        const oy = parseFloat(o.style.top)
        if (Math.abs(ox - x) < size + 2 && Math.abs(oy - y) < size + 2) n++
      }
      return n
    }
    for (const { level, n } of fillNumbers(nums.order, s.board.placed)) {
      if (box.querySelector(`[data-level="${level}"]`)) continue
      const mine = levelBars(level)
      if (!mine.length) continue
      const left = Math.min(...mine.map((b) => b.l))
      const right = Math.max(...mine.map((b) => b.r))
      const y0 = mine[0]!.y
      const places: [number, number][] = [
        [left, y0 - size - gap],
        [left, y0 + gap + 2],
        [right - size, y0 - size - gap],
        [right - size, y0 + gap + 2],
        [left - 6 - size, y0 - size / 2],
      ]
      let best = places[0]!
      let least = Infinity
      for (const p of places) {
        const c = hits(p[0], p[1])
        if (c < least) {
          least = c
          best = p
        }
        if (c === 0) break
      }
      const el = document.createElement('span')
      el.className = 'mo-free-num'
      el.dataset.level = level
      el.textContent = String(n)
      el.style.cssText = `left:${best[0]}px;top:${best[1]}px;width:${size}px;height:${size}px`
      box.append(el)
      if (!nums.seen.has(level) && !still()) el.animate([{ scale: '0.6' }, { scale: '1' }], { duration: motion.t.pop, easing: motion.ease.spring })
      nums.seen.add(level)
    }
  }
  function clearNums() {
    nums = null
    stage()?.querySelector(':scope > .mo-free-nums')?.remove()
  }
  /** The electrons hop in energy order, bottom to top, both of a level together, levels freeHopGap apart; the pair view
   *  hops once when the top level's hop starts. No haptic of its own; a press skips it (cosmetic). */
  function finishHop(order: MoOrder) {
    const stg = stage()
    if (!stg || still()) return
    const levels = levelsOf(order).filter((l) => l.orbitals.some((k) => stg.querySelector(`.mo-e[data-k^="${k}:"]`)))
    levels.forEach((l, i) => {
      for (const k of l.orbitals as readonly OrbitalKey[])
        for (const e of stg.querySelectorAll<HTMLElement>(`.mo-e[data-k^="${k}:"] .mo-e-in`))
          e.animate([{ translate: '0 0' }, { translate: `0 ${-motion.px.hop}px`, offset: 0.4 }, { translate: '0 0' }], { duration: motion.t.pop, delay: i * ms('freeHopGap'), easing: motion.ease.spring })
    })
    const top = Math.max(0, levels.length - 1) * ms('freeHopGap')
    for (const b of pv?.view.el.querySelectorAll<HTMLElement>('.mo-pv-atom .mb-ball') ?? [])
      b.animate([{ translate: '0 0' }, { translate: `0 ${-motion.px.hop}px`, offset: 0.4 }, { translate: '0 0' }], { duration: motion.t.pop, delay: top, easing: motion.ease.spring })
  }

  // ---------------------------------------------------------------------------------------------
  // the charge films (board-and-sim.md §10.2): a removed electron lifts off and arcs to the charge, leaving a ghost
  // outline where it sat until the next change; an added one drops from the charge into the bank. Still: the new state
  // at once, with the ghosts.

  const center = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
  function fly(from: { x: number; y: number }, to: { x: number; y: number }, ms0: number, delay: number, easing: string) {
    const fxBox = ctx.fx.getBoundingClientRect()
    const el = document.createElement('span')
    el.className = 'mo-free-fly'
    el.innerHTML = '<b class="mo-ball"></b>'
    el.style.left = `${from.x - fxBox.left}px`
    el.style.top = `${from.y - fxBox.top}px`
    ctx.fx.append(el)
    const dx = to.x - from.x
    const dy = to.y - from.y
    const a = el.animate(
      [
        { transform: 'translate(-50%, -50%)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 24}px))`, opacity: 1, offset: 0.5 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`, opacity: 0 },
      ],
      { duration: ms0, delay, easing, fill: 'both' },
    )
    void a.finished.then(() => el.remove(), () => el.remove())
  }
  function chargeFilm(before: State, after: State) {
    const stg = stage()
    const badge = ctx.regions.panel.querySelector<HTMLElement>('.mo-free-charge output')
    if (!stg || !badge) return
    const b0 = before.board.placed
    const b1 = after.board.placed
    const leaving: DOMRect[] = []
    for (const k of Object.keys(b0) as OrbitalKey[]) {
      const n0 = b0[k]?.length ?? 0
      const n1 = b1[k]?.length ?? 0
      for (let i = n1; i < n0; i++) {
        const e = stg.querySelector<HTMLElement>(`.mo-e[data-k="${k}:${i}"]`)
        if (e) leaving.push(e.getBoundingClientRect())
      }
    }
    const added = after.board.bank - before.board.bank
    // a + on a board with electrons still in the bank takes them from the bank (actions.ts pickFree): they fly from the
    // bank to the charge (code r2 n4)
    const bankBox = ctx.regions.dock.querySelector<HTMLElement>('.mo-bank')?.getBoundingClientRect() ?? null
    return () => {
      // after the store change: the ghosts where the electrons sat, then the films
      const fxBox = ctx.fx.getBoundingClientRect()
      const els = leaving.map((r) => {
        const g = document.createElement('span')
        g.className = 'mo-free-ghost'
        g.style.cssText = `left:${r.left - fxBox.left}px;top:${r.top - fxBox.top}px;width:${r.width}px;height:${r.height}px`
        ctx.fx.append(g)
        return g
      })
      if (els.length) ghosts = { board: after.board, els }
      if (still()) return
      const to = center(ctx.regions.panel.querySelector<HTMLElement>('.mo-free-charge output')?.getBoundingClientRect() ?? badge.getBoundingClientRect())
      const beats = ctx.shots.beats({ play: 'H6', part: 'leave', version: 'short' })
      leaving.forEach((r, i) => fly(center(r), to, beats?.end ?? motion.t.move, i * motion.st.item, motion.ease.move))
      const bank = ctx.regions.dock.querySelector<HTMLElement>('.mo-bank')
      if (added > 0 && bank) for (let i = 0; i < added; i++) fly(to, center(bank.getBoundingClientRect()), ms('freeAddArc'), i * motion.st.item, motion.ease.move)
      if (added < 0 && bankBox && bankBox.width > 0) for (let i = 0; i < -added; i++) fly(center(bankBox), to, beats?.end ?? motion.t.move, (leaving.length + i) * motion.st.item, motion.ease.move)
    }
  }
  function clearGhosts() {
    for (const g of ghosts?.els ?? []) g.remove()
    ghosts = null
  }

  // ---------------------------------------------------------------------------------------------
  // presses

  function setNote(n: Omit<Note, 'until'> | null) {
    window.clearTimeout(noteTimer)
    note = n ? { ...n, until: performance.now() + ms('lockLine') } : null
    if (note) announce(loud, note.text)
    if (note)
      noteTimer = window.setTimeout(function expire() {
        // the note's row leaving moves the rows under it: while the student scrolls, it waits (re-check r3 B1)
        if (alive && on && scrolling()) return void (noteTimer = window.setTimeout(expire, ms('freeUserScroll')))
        note = null
        if (alive && on) paint(st(), null)
      }, ms('lockLine'))
  }
  function shake(el: HTMLElement | null, kind: 'mo-shake' | 'mo-nudge') {
    if (!el || still()) return
    el.classList.remove('mo-shake', 'mo-nudge')
    void el.offsetWidth
    el.classList.add(kind)
  }
  const keyOf = (el: MoAtom, q: number) => moKey({ atoms: [el, el], charge: q })

  function onPress(e: Event) {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act^="free-"]')
    if (!el || !ctx.regions.panel.contains(el) || (el as HTMLButtonElement).disabled || st().mode !== 'build') return
    pressed = true
    const s = st()
    const act = el.dataset.act!
    const v = el.dataset.v ?? ''
    if (act === 'free-map') return ctx.store.set(ctx.actions.toMap(s))
    if (act === 'free-goto') return ctx.store.set(ctx.actions.openLesson(ctx.actions.toMap(s), v as LessonId))
    if (act === 'free-fill') return fillForMe()
    if (act === 'free-swap') return boardToggleWhatIf()
    if (act === 'free-change') {
      pickerOpen = true
      paint(st(), null)
      return void ctx.regions.panel.querySelector<HTMLElement>(`[data-key="free-el-${speciesOf(s)?.atoms[0] ?? 'H'}"]`)?.focus({ preventScroll: false })
    }
    if (film) stopFilm(true)
    if (act === 'free-el') {
      const atom = v as MoAtom
      if (!elementOpen(atom, s.solved)) {
        // the locked-tab rule (DS §4.9): mb-no and refuse on the ball, one line under the picker for 6 s
        const lesson = elementOpensAfter(atom)
        setNote({ k: `el-${atom}`, text: lockLine(w(), { el: atom }, lesson), lesson })
        ctx.feel('refuse')
        paint(st(), null)
        return shake(ctx.regions.panel.querySelector(`[data-key="free-el-${atom}"]`), 'mo-shake')
      }
      const cur = speciesOf(s)
      if (cur?.atoms[0] === atom) {
        pickerOpen = false
        return paint(st(), null)
      }
      setNote(null)
      pickerOpen = false
      return ctx.store.set(ctx.actions.pickFree(s, keyOf(atom, firstCharge(atom, s.solved))))
    }
    if (act === 'free-q') {
      const sp = speciesOf(s)
      if (!sp) return
      const r = stepCharge(sp.atoms[0], sp.charge, Number(v) as 1 | -1, s.solved)
      if (r.ok) {
        // a step past a charge not open yet says why it jumped, with its Go to Lesson button
        setNote(r.skipped ? { k: `q-skip-${r.skipped.charge}`, text: lockLine(w(), { sp: { atoms: sp.atoms, charge: r.skipped.charge } }, r.skipped.lesson), lesson: r.skipped.lesson } : null)
        // W6-fix: electrons come off the top of the order the board shows (the what-if order while the switch is on)
        const next = ctx.actions.pickFree(s, keyOf(sp.atoms[0], r.charge), shownOrder(sp))
        // a step past an L12 ion before L12 lands at once: no ghost, no electron leaving (lead ruling M3)
        const after = r.film ? chargeFilm(s, next) : undefined
        ctx.store.set(next)
        settleScroll()
        return after?.()
      }
      if (r.why === 'refused') {
        // the engine's species: the stepper stops before it with mo-nudge and its line (§10.2), no haptic
        setNote({ k: `q-${r.line}`, text: t(r.line), lesson: null })
        paint(st(), null)
        return shake(ctx.regions.panel.querySelector(`[data-key="${el.dataset.key}"]`), 'mo-nudge')
      }
      if (r.why === 'locked') {
        setNote({ k: `q-lock-${r.charge}`, text: lockLine(w(), { sp: { atoms: sp.atoms, charge: r.charge } }, r.lesson), lesson: r.lesson })
        ctx.feel('refuse')
        paint(st(), null)
        return shake(ctx.regions.panel.querySelector(`[data-key="${el.dataset.key}"]`), 'mo-shake')
      }
    }
  }

  /** Fill for me (§10.3), in the order the board shows: the diagram empties, then the electrons go on one at a time in
   *  filling order, fillForMe ms apart (half that in Lite, at once in Still), each level's order number popping on its
   *  first electron; the finishing hop after the last. A press lands the rest at once. One `land` at the end. */
  function fillForMe() {
    // a second press during the film lands the rest at once (DS §4.8)
    if (film) return stopFilm(true)
    const s0 = st()
    const sp = speciesOf(s0)
    if (!sp) return
    const order = shownOrder(sp)
    const steps = ctx.actions.freeFillSteps(s0, order)
    if (!steps.length) return
    // from here a scroll is the student's own during the fill; set before Still's branch too, which ends the fill at once
    // and whose done() otherwise compared against the last Full film's start and never settled (landing run, Still at
    // 375x548 and 320x568)
    filmAt = performance.now()
    setNote(null)
    boardClearToast()
    clearNums()
    nums = { species: s0.species!, order, board: s0.board, seen: new Set() }
    // each frame takes its board (and its one undo step) onto the store as it is then, so nothing else the store holds
    // is written back from the press (the tier, an open term card; review M-FREE major 1)
    const show = (f: State) => {
      const next = { ...st(), board: f.board, history: f.history }
      if (film) film.shown = next.board
      if (nums) nums.board = next.board
      ctx.store.set(next)
    }
    if (still()) {
      show(steps[steps.length - 1]!)
      return done(order)
    }
    const gap = tier() === 'lite' ? ms('fillForMe') / 2 : ms('fillForMe')
    film = { timer: 0, steps, i: 0, shown: st().board, order }
    show(steps[0]!)
    // the row with Fill for me in it stays whole through the film, not only at its end (NM2)
    settleScroll()
    const tick = () => {
      if (!film || !alive) return
      film.i++
      const next = film.steps[film.i]
      if (!next) return void stopFilm(false)
      show(next)
      if (!film) return
      if (film.i === film.steps.length - 1) {
        film = null
        return done(order)
      }
      film.timer = window.setTimeout(tick, gap)
    }
    film.timer = window.setTimeout(tick, gap)
  }
  /** One `land` at the end, not one per electron (§10.3), and the finishing hop. */
  function done(order: MoOrder) {
    ctx.feel('land')
    finishHop(order)
    // a drag during the film (it can start on Fill for me, which does not stop the film) is the student's own
    // scroll: no settle after it (re-check r3 (ii))
    if (!pointerDown && !touchDown && userScrollAt < filmAt) settleScroll()
  }
  /** Ends the film; `land` jumps to its last frame (a press skips, DS §4.8). */
  function stopFilm(land: boolean) {
    if (!film) return
    const f = film
    window.clearTimeout(f.timer)
    film = null
    if (land) {
      const end = f.steps[f.steps.length - 1]!
      const next = { ...st(), board: end.board, history: end.history }
      if (nums) nums.board = next.board
      ctx.store.set(next)
      done(f.order)
    }
  }

  // ---------------------------------------------------------------------------------------------
  // the cue (§6: the picker until a species is chosen, then the bank)

  function cueEl(): HTMLElement | null {
    const name = freeCue(st())
    if (!name || film) return null
    const el = name === 'picker' ? ctx.regions.panel.querySelector<HTMLElement>('[data-cue="picker"]') : ctx.regions.dock.querySelector<HTMLElement>('.mo-bank')
    return el && el.getBoundingClientRect().width > 0 ? el : null
  }

  return definePart({
    id: 'free',
    host: null,
    mount(c) {
      ctx = c
      alive = true
      on = false
      memo = null
      pv = null
      note = null
      film = null
      nums = null
      ghosts = null
      lastPair = null
      tray = null
      pickerOpen = true
      howOpen = false
      c.regions.panel.addEventListener('click', onPress, { signal: c.signal })
      c.regions.panel.addEventListener(
        'toggle',
        (e) => {
          const d = e.target as HTMLDetailsElement
          if (d.classList?.contains('mo-free-more')) howOpen = d.open
        },
        { capture: true, signal: c.signal },
      )
      // a press anywhere during Fill for me lands every electron at once and is used up (DS §4.8, §5.1; code review m15)
      c.root.addEventListener(
        'pointerdown',
        (e) => {
          if (!film) return
          if ((e.target as HTMLElement).closest('[data-act="free-fill"]')) return
          stopFilm(true)
          e.preventDefault()
          e.stopPropagation()
          swallowClick = true
        },
        { capture: true, signal: c.signal },
      )
      // any press that reaches the root cancels a pending settle, also one that the film-stop press above just started
      // (it lands the film, and done() asks for a settle): the student's finger is on the screen (code r3 M1, PM item 2)
      c.root.addEventListener(
        'pointerdown',
        () => {
          pointerDown = true
          cancelSettle()
        },
        { capture: true, signal: c.signal },
      )
      for (const ev of ['pointerup', 'pointercancel'] as const) window.addEventListener(ev, () => (pointerDown = false), { capture: true, signal: c.signal })
      window.addEventListener('touchstart', () => (touchDown = true), { capture: true, passive: true, signal: c.signal })
      for (const ev of ['touchend', 'touchcancel'] as const) window.addEventListener(ev, (e) => (touchDown = (e as TouchEvent).touches.length > 0), { capture: true, passive: true, signal: c.signal })
      c.root.addEventListener(
        'click',
        (e) => {
          if (!swallowClick) return
          swallowClick = false
          e.preventDefault()
          e.stopPropagation()
        },
        { capture: true, signal: c.signal },
      )
      window.addEventListener('pointerup', () => queueMicrotask(() => (swallowClick = false)), { signal: c.signal })
      // a key skips the film too (DS §5.1: any press) and is used up, before the board or a button reads it
      window.addEventListener(
        'keydown',
        (e) => {
          // Enter or Space on Fill for me is its own click, which lands the rest (fillForMe)
          if ((e.target as HTMLElement | null)?.closest?.('[data-act="free-fill"]')) return
          if (!film || e.repeat || ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return
          stopFilm(true)
          e.preventDefault()
          e.stopPropagation()
        },
        { capture: true, signal: c.signal },
      )
      // the board's what-if switch: the readings, the lines and Fill for me follow the order shown (ruling 2)
      // the order numbers belong to the order Fill for me filled, so the switch takes them off (code r2 n1)
      c.root.addEventListener(
        'mo-whatif',
        () => {
          if (!on) return
          clearNums()
          // the chips change at the shot's payoff (DESIGN-SPEC P2), when the levels have crossed; Still at once
          const at = still() ? 0 : (ctx.shots.beats({ play: 'H5', part: 'swap', version: 'short' })?.C ?? 0)
          chipsAt = performance.now() + at
          window.clearTimeout(chipsTimer)
          if (at > 0) chipsTimer = window.setTimeout(() => requestAnimationFrame(() => {
            chipsAt = 0
            if (alive && on) paint(st(), null)
          }), at)
          paint(st(), null)
          settleScroll()
        },
        { signal: c.signal },
      )
      const live = document.createElement('div')
      live.className = 'mo-sr'
      live.innerHTML = '<p role="status" aria-live="polite"></p><p role="alert" aria-live="assertive"></p>'
      c.root.appendChild(live)
      polite = live.children[0] as HTMLElement
      loud = live.children[1] as HTMLElement
      window.addEventListener(
        'resize',
        () => {
          if (!on) return
          paint(st(), null)
          // the board lays out for the new size a frame later, and the switch's place (dock or this panel's row) follows
          // its layout: paint again once it has, so the switch is in one place (code r3 n1, PM item 7)
          requestAnimationFrame(() => requestAnimationFrame(() => alive && on && paint(st(), null)))
          // the board redraws its stage on a size change: the order numbers go back over the new lines (code review r2)
          if (nums) {
            stage()?.querySelector(':scope > .mo-free-nums')?.remove()
            requestAnimationFrame(() => alive && on && nums && drawNums(st()))
          }
        },
        { signal: c.signal },
      )
      // the student's own scroll (code r3 M1, PM item 2): a wheel turn or a key marks it; a scroll event on the panel
      // that lands anywhere but where this part put it (a drag, a glide, a key) marks it and cancels the pending settle
      c.regions.panel.addEventListener(
        'wheel',
        () => {
          userScrollAt = performance.now()
          cancelSettle()
        },
        { passive: true, signal: c.signal },
      )
      window.addEventListener('keydown', () => (userScrollAt = performance.now()), { capture: true, signal: c.signal })
      // ---- W6-C (FD2 free): a keyboard focus move scrolls the panel by the browser's own rule, which can stop with a row
      // cut at the scroll's top (844x340: the how-to box under the dock). On the next frame after a Tab the cut row comes
      // down whole, unless that would push the focused control out of view
      let tabbed = false
      window.addEventListener('keydown', (e) => (tabbed = e.key === 'Tab'), { capture: true, signal: c.signal })
      window.addEventListener('pointerdown', () => (tabbed = false), { capture: true, signal: c.signal })
      c.root.addEventListener(
        'focusin',
        () => {
          // only the focus move of a Tab press: a redraw puts focus back too, and that never scrolls
          if (!on || !tabbed) return
          tabbed = false
          requestAnimationFrame(() => {
            const sc = c.regions.panel.querySelector<HTMLElement>('.mo-scroll.mo-free')
            if (!alive || !on || !sc || pointerDown || touchDown) return
            const was = sc.scrollTop
            unclip()
            const a = document.activeElement
            if (a instanceof HTMLElement && sc.contains(a)) {
              const r = a.getBoundingClientRect()
              const box = sc.getBoundingClientRect()
              if (r.bottom > box.bottom + 1 || r.top < box.top - 1) setTop(sc, was)
            }
          })
        },
        { signal: c.signal },
      )
      // ---- end W6-C
      c.regions.panel.addEventListener(
        'scroll',
        (e) => {
          const sc = e.target as HTMLElement
          if (!on || !sc.classList?.contains('mo-free') || Math.abs(sc.scrollTop - ownTop) < 1) return
          userScrollAt = performance.now()
          cancelSettle()
        },
        { capture: true, passive: true, signal: c.signal },
      )
      const off = c.store.subscribe((s, before) => paint(s, before))
      paint(c.store.getState(), null)
      return () => {
        alive = false
        off()
        if (on) leave()
        tray?.remove()
        tray = null
        window.clearTimeout(chipsTimer)
        polite?.parentElement?.remove()
        polite = loud = null
      }
    },
    cue: () => (alive && on && !film ? freeCue(st()) : null),
    cueFrame: (now, box) => {
      if (!alive || !on) return null
      const el = cueEl()
      if (!el) return null
      // the glow waits for the panel's entrance; Still has none (DS §6.4)
      const wait = still() ? 0 : shownAt + motion.t.enter - now
      if (wait > 0) return { ...NOTHING, again: wait }
      const r = el.getBoundingClientRect()
      const halo = { left: r.left - box.left - 5, top: r.top - box.top - 5, width: r.width + 10, height: r.height + 10, radius: freeCue(st()) === 'picker' ? 26 : 18 }
      // desktop: the hand points at the first open element until the first press (DS §4.12; the picker has no answer)
      if (freeCue(st()) !== 'picker' || !desktop() || pressed) return { halos: [halo], hand: null, carry: null, line: null }
      const free = shownAt + ms('handFree') - now
      if (free > 0) return { halos: [halo], hand: null, carry: null, line: null, again: free }
      const first = el.querySelector<HTMLElement>('[data-locked="0"]')?.getBoundingClientRect() ?? r
      // from the left, pointing at the ball's left side, so neither the row under it (design m3) nor the title above it
      // (gate r2 m3: the hand from above covered "ree" of "Free build") is covered
      return { halos: [halo], hand: pose(first.left - box.left + 4, first.top - box.top + first.height / 2, 0, 'point'), carry: null, line: null }
    },
    // no checks() reader: checks() has one owner, the guided part (tests/mo-plug.test.ts); the free chips are read from
    // the DOM ([data-chip])
    busy: () => !!film,
  })
}

export const freePart = createFreePart()
