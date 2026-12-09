// M-RIGHT (Sam 2026-11-30): the moment every right answer gets, the same on the guided steps (ui/panel.ts) and the
// foundations screens (part.ts). It lives here because foundations/ may not import ui/ and ui/ may import anything.
//   - the answered control pops (`mo-yes`, the Lewis rail's mb-yes values) and flashes a mint ring;
//   - 6 butter sparks leave it (the kit's spark pool, `sparks-dom.ts`; Lite halves them, Still throws none);
//   - the success haptic (`done`: expo-haptics notificationAsync(Success), src/shell/feel.ts; iOS and Android only);
//   - the why-line (`[data-right]`, its words from words.ts) inflates and stays; the control that leads on waits for it
//     to finish inflating plus a read pause (timing.ts rightPause, scaled by its length, capped); Still waits for nothing.
// While a moment runs the root carries `data-mo-right`, so a part holds its Next and its glow and the checks wait.
// Motion is transform and opacity only, durations from the tokens and timing.ts (MO8).
import { ICON } from '../../../kit/html'
import { createSparks, sparkCount } from '../../../kit/sparks-dom'
import { motion } from '../../../theme/tokens'
import type { PartCtx } from '../plug'
import { ms } from '../timing'

/** The read pause for a why-line of `chars` characters: 600 ms, plus 8 ms a character past 60, at most 1400 ms. */
export function readPause(chars: number): number {
  return Math.min(ms('rightPauseMax'), ms('rightPause') + ms('rightPausePerChar') * Math.max(0, chars - 60))
}

/** A why-line, as the guided panel and the foundations screens draw one (the kit's mint feedback line with its check).
 *  `mo-freveal`: the line is the screen's reveal line too, where the checks and the stages look for it. */
export function whyHtml(inner: string, k: string, kv?: string): string {
  return `<p class="mo-piece mb-fb mo-why mo-fwhy mo-freveal" data-tone="good" data-right data-k="${escAttr(k)}"${kv ? ` data-kv="${escAttr(kv)}"` : ''}>${ICON.check}<span>${inner}</span></p>`
}
const escAttr = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

const pools = new WeakMap<HTMLElement, ReturnType<typeof createSparks>>()
const holds = new WeakMap<HTMLElement, number>()
const pauses = new WeakMap<HTMLElement, number>()
const pressed = new WeakMap<HTMLElement, { el: Element; at: number }>()

/** Remembers the control the student last pressed in the module (pointer or key), so a moment can find it after the
 *  panel's repaint. Installed once per root; both parts call it. */
export function trackPress(ctx: PartCtx): void {
  if (pressed.has(ctx.root)) return
  pressed.set(ctx.root, { el: ctx.root, at: 0 })
  const note = (t: EventTarget | null) => {
    const el = t instanceof Element ? t.closest('button, input, [data-act], [data-fact], [data-cue], [data-box], [data-zone], .mo-fpicture, .mo-ftile') : null
    if (el) pressed.set(ctx.root, { el, at: performance.now() })
  }
  ctx.root.addEventListener('pointerdown', (e) => note(e.target), { capture: true, signal: ctx.signal })
  ctx.root.addEventListener('keydown', (e) => note(e.target), { capture: true, signal: ctx.signal })
}

/** The element a moment pops: the first given that is drawn. */
export function firstShown(...els: (Element | null | undefined)[]): HTMLElement | null {
  for (const el of els) {
    if (!(el instanceof HTMLElement) || !el.isConnected) continue
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) return el
  }
  return null
}
/** The control the student pressed last, while it is still on screen (a repaint replaces most). */
export function lastPressed(ctx: PartCtx): HTMLElement | null {
  const p = pressed.get(ctx.root)
  return p && performance.now() - p.at < ms('rightPauseMax') * 3 ? firstShown(p.el) : null
}

const wait = (ctx: PartCtx, t: number) =>
  new Promise<void>((r) => {
    if (t <= 0 || ctx.signal.aborted) return r()
    const id = window.setTimeout(r, t)
    ctx.signal.addEventListener('abort', () => (window.clearTimeout(id), r()), { once: true })
  })

/** The pop, the flash and the sparks on one control (nothing in Still). */
export function popRight(ctx: PartCtx, anchor: HTMLElement | null, chips: readonly HTMLElement[] = []): void {
  const tier = ctx.motion.fx().tier
  if (tier === 'still') return
  const yes = [{ scale: '0.9 0.86' }, { scale: '1.07 1.1', offset: 0.55 }, { scale: '1 1' }]
  for (const c of chips) c.animate(yes, { duration: motion.t.pop, easing: motion.ease.spring })
  if (!anchor) return
  anchor.animate(yes, { duration: motion.t.pop, easing: motion.ease.spring })
  const fx = ctx.fx.getBoundingClientRect()
  const r = anchor.getBoundingClientRect()
  const ring = document.createElement('span')
  ring.className = 'mo-rightflash'
  ring.setAttribute('aria-hidden', 'true')
  Object.assign(ring.style, { left: `${r.left - fx.left}px`, top: `${r.top - fx.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: getComputedStyle(anchor).borderRadius })
  ctx.fx.append(ring)
  const a = ring.animate([{ opacity: 0, scale: '0.94' }, { opacity: 1, scale: '1.04', offset: 0.35 }, { opacity: 0, scale: '1.1' }], { duration: motion.t.celebrate, easing: motion.ease.ease })
  void a.finished.catch(() => undefined).then(() => ring.remove())
  // the moment's sparks have a layer of their own in the effects layer, so a film's sparks are told apart from them
  let pool = pools.get(ctx.fx)
  if (!pool) {
    const layer = document.createElement('div')
    layer.className = 'mo-rightfx'
    layer.setAttribute('aria-hidden', 'true')
    ctx.fx.append(layer)
    pools.set(ctx.fx, (pool = createSparks(layer)))
  }
  // the ring says how many sparks it threw (a browser check reads it: a film's own sparks are not the moment's)
  ring.dataset.sparks = String(pool.burst(r.left + r.width / 2 - fx.left, r.top - fx.top + Math.min(8, r.height / 2), sparkCount(6, tier)))
}

/** Resolves once `line` sits fully inside the viewport and its scrolling box, or after rightPauseMax. An
 *  IntersectionObserver watches it, so no frame loop runs and nothing reads layout while it waits. */
function untilInView(ctx: PartCtx, line: HTMLElement): Promise<void> {
  return new Promise<void>((done) => {
    let io: IntersectionObserver | null = null
    const end = () => {
      io?.disconnect()
      window.clearTimeout(timer)
      done()
    }
    const timer = window.setTimeout(end, ms('rightPauseMax'))
    ctx.signal.addEventListener('abort', end, { once: true })
    if (!line.isConnected || typeof IntersectionObserver === 'undefined') return end()
    io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting && e.intersectionRatio > 0.98) && end(), { root: scrollerOf(line), threshold: [0.99] })
    io.observe(line)
  })
}

const regions = new WeakMap<HTMLElement, HTMLElement>()
/** A screen reader hears the why-line once, from one polite live region that stays on the page (DS §4.13): a line
 *  painted into the panel arrives inside a new element, which many readers never announce (design gate r1). */
function announce(ctx: PartCtx, said: string) {
  if (!said) return
  let el = regions.get(ctx.root)
  if (!el || !el.isConnected) {
    el = document.createElement('p')
    el.className = 'mo-sr mo-rightsay'
    el.setAttribute('aria-live', 'polite')
    ctx.root.append(el)
    regions.set(ctx.root, el)
  }
  el.textContent = ''
  const region = el
  requestAnimationFrame(() => (region.textContent = said))
}
/** Ends the read pause on the student's press, Space or Enter. The press then acts as it would (a board tap with an
 *  empty bank still gets its line): nothing that leads on is on screen yet for it to reach. */
const enders = new WeakMap<HTMLElement, Set<() => void>>()
/** Ends every moment running on the module now (a new screen or entry: what it held belongs to the last one). */
export function releaseRight(ctx: PartCtx): void {
  for (const end of [...(enders.get(ctx.root) ?? [])]) end()
}
function skipped(ctx: PartCtx): { done: Promise<void>; stop: () => void } {
  const ac = new AbortController()
  let fire: () => void = () => undefined
  const done = new Promise<void>((r) => (fire = r))
  const set = enders.get(ctx.root) ?? new Set<() => void>()
  enders.set(ctx.root, set)
  set.add(fire)
  ac.signal.addEventListener('abort', () => set.delete(fire), { once: true })
  const on = (e: Event) => {
    if (e instanceof KeyboardEvent && e.key !== ' ' && e.key !== 'Enter') return
    fire()
  }
  const opts = { capture: true, signal: ac.signal }
  ctx.root.addEventListener('pointerdown', on, opts)
  ctx.root.addEventListener('keydown', on, opts)
  ctx.signal.addEventListener('abort', () => ac.abort(), { once: true })
  return { done, stop: () => ac.abort() }
}
/** After a moment: a keyboard user's focus, left on nothing when the answered control was repainted away, goes to what
 *  leads on (design gate r1). */
export function focusOn(target: HTMLElement | null): void {
  const a = document.activeElement
  if (!target || (a && a !== document.body && a.isConnected)) return
  const f = target.matches('button, input, [tabindex]') ? target : target.querySelector<HTMLElement>('button:not([disabled]), input, [tabindex]')
  f?.focus({ preventScroll: true })
}

/** One right answer's moment: the haptic, the pop on `anchor` and `chips`, then the wait for `line` (its inflate and the
 *  read pause). Resolves when the control that leads on may arrive; in Still at once. */
export function rightMoment(ctx: PartCtx, o: { anchor: HTMLElement | null; line: HTMLElement | null; chips?: readonly HTMLElement[]; feel?: boolean; text?: string; hold?: boolean; end?: () => void }): Promise<void> {
  if (o.feel !== false) ctx.feel('done')
  popRight(ctx, o.anchor, o.chips)
  announce(ctx, (o.text ?? o.line?.textContent ?? '').trim())
  if (ctx.motion.fx().tier === 'still') {
    o.end?.()
    return Promise.resolve()
  }
  const root = ctx.root
  // `hold: false`: a part judged while its step stays open (a label drop) holds nothing; the moment plays all the same
  const hold = o.hold !== false
  if (hold) {
    holds.set(root, (holds.get(root) ?? 0) + 1)
    root.dataset.moRight = '1'
    // the read pause itself (a film before it still takes the press that skips it): a screen takes no press
    pauses.set(root, (pauses.get(root) ?? 0) + 1)
    root.dataset.moPause = '1'
  }
  const said = (o.text ?? o.line?.textContent ?? '').trim()
  const chars = said.length
  const inflating = o.line ? o.line.getAnimations({ subtree: true }).filter((x) => Number.isFinite(x.effect?.getComputedTiming().endTime ?? Infinity)) : []
  // the read pause counts from when the line is up and in view (a phone's panel may still be scrolling to it); a press
  // or Space or Enter during it ends it at once (DS P1: a press finishes a sequence that holds input), and
  // a cap ends a moment whose pieces never settle, so a step is never stranded (design gate r1)
  // (a moment that holds nothing, a label drop or a G4.1 level, lets the student's next move through)
  const skip = hold ? skipped(ctx) : { done: new Promise<void>(() => undefined), stop: () => undefined }
  const cap = wait(ctx, motion.t.enter + 2 * ms('rightPauseMax'))
  return Promise.race([
    Promise.allSettled(inflating.map((x) => x.finished))
      .then(() => (o.line ? untilInView(ctx, o.line) : undefined))
      .then(() => wait(ctx, readPause(chars))),
    skip.done,
    cap,
  ])
    .finally(() => {
      skip.stop()
      // what leads on arrives (the caller's paint) before the hold lets go, so a reader of `data-mo-right` finds it
      try {
        o.end?.()
      } catch {
        // the hold still lets go
      }
      if (!hold) return
      const q = Math.max(0, (pauses.get(root) ?? 1) - 1)
      pauses.set(root, q)
      if (!q) delete root.dataset.moPause
      const n = Math.max(0, (holds.get(root) ?? 1) - 1)
      holds.set(root, n)
      if (!n) delete root.dataset.moRight
    })
}

/** Holds what leads on before a moment starts (a right answer whose verdict waits for its film): `data-mo-right` on the
 *  root from the answer's first frame. Each `holdOn` takes one `holdOff`. */
export function holdOn(ctx: PartCtx): void {
  if (ctx.motion.fx().tier === 'still') return
  holds.set(ctx.root, (holds.get(ctx.root) ?? 0) + 1)
  ctx.root.dataset.moRight = '1'
}
export function holdOff(ctx: PartCtx): void {
  if (!holds.get(ctx.root)) return
  const n = Math.max(0, (holds.get(ctx.root) ?? 1) - 1)
  holds.set(ctx.root, n)
  if (!n) delete ctx.root.dataset.moRight
}

/** A right answer `key` holds what leads on (`ui.held`, the root's hold) while `run` commits it. The moment lets go of
 *  `ui.held` itself; when `run` ends with the hold still on (a throw in a stage's `committed`, a film error), it lets go
 *  here and the panel paints again, so the step is never stranded (review code r2 C3). The throw goes on to the caller. */
export async function holdWhile(ui: { held?: string | null }, key: string, o: { on: () => void; off: () => void; settle: () => void }, run: () => Promise<void>): Promise<void> {
  ui.held = key
  o.on()
  try {
    await run()
  } finally {
    o.off()
    if (ui.held === key) {
      ui.held = null
      o.settle()
    }
  }
}

/** The nearest ancestor of `el` that scrolls (a phone's panel), or null. */
export function scrollerOf(el: HTMLElement): HTMLElement | null {
  for (let x = el.parentElement; x; x = x.parentElement) {
    const o = getComputedStyle(x).overflowY
    if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight + 1) return x
  }
  return null
}
/** Scrolls `sc` so the why-line `line` sits fully in view below `edge` (a pinned piece's bottom, viewport px) and
 *  `target` (what leads on: Next, the next control, a tray) comes in under it as far as it can without the line's top
 *  going past `edge`. By layout boxes (offsets), as pieces may still be inflating. */
export function fitIn(sc: HTMLElement, line: HTMLElement, target: HTMLElement | null, edge: number, room = 8): void {
  if (!line.isConnected) return
  const absTop = (e: HTMLElement) => {
    let y = 0
    for (let x: HTMLElement | null = e; x; x = x.offsetParent as HTMLElement | null) y += x.offsetTop
    return y
  }
  const at = (e: HTMLElement) => {
    const top = sc.getBoundingClientRect().top + absTop(e) - absTop(sc) - sc.scrollTop - sc.clientTop
    return { top, bottom: top + e.offsetHeight }
  }
  // a target pinned to the panel's bottom (D-0050: Next on a phone) is always in view; the line must clear it instead
  // (its box reads where it is pinned, not where it sits in the flow)
  const pinned = !!target && sc.contains(target) && getComputedStyle(target).position === 'sticky'
  // (a pinned row, the guided foot row or the band under a foundations Next, runs 12 px above its button and down to the
  // panel's bottom edge: R-R3 C3)
  // (`room`: what stays clear under the target; M-SRC's 11 px for the guided Next's glow ring)
  const view = Math.min(window.innerHeight, sc.getBoundingClientRect().bottom) - room - (pinned ? target.offsetHeight + 20 : 0)
  const l = at(line)
  const t0 = target && !pinned && sc.contains(target) ? at(target) : null
  // (the target's lowest painted edge: a button inside it may hang below its box)
  const t = t0 && target ? { ...t0, bottom: Math.max(t0.bottom, lowestOf(target, sc)) } : null
  const want = (t ? Math.max(t.bottom, l.bottom) : l.bottom) - view
  const d = want > 0 ? Math.min(want, l.top - edge) : l.top < edge ? l.top - edge : 0
  if (Math.abs(d) > 0.5) sc.scrollTop += d
}

/** D-0050 part 1: places the why-line `line` and the foot `foot` (Next) in a phone's panel `sc`. When both fit, as
 *  `fitIn` does; when they don't, Next sticks to the panel's bottom edge (`data-mo-pin` on `panel`, mo.css) and the line
 *  stays in view above it. The pin stays until `unpinFoot` (the next answer, screen, step or entry). */
export function pinFoot(panel: HTMLElement, sc: HTMLElement, line: HTMLElement, foot: HTMLElement, edge: number, room = 8): void {
  if (!line.isConnected || !foot.isConnected) return
  // (a desktop panel keeps the line and leads on as fitIn places them: mo.css pins only on a phone)
  if (!window.matchMedia('(max-width: 880px), (max-height: 499px)').matches) return fitIn(sc, line, foot, edge)
  if (panel.dataset.moPin === undefined) {
    fitIn(sc, line, foot, edge, room)
    // (fits when its lowest painted edge, the button inside the row included, leaves `room` under it: the guided Next's
    // glow ring needs M-SRC's 11 px)
    const bottom = Math.min(window.innerHeight, sc.getBoundingClientRect().bottom)
    if (lowestOf(foot, sc) + room <= bottom + 0.5) return
    panel.dataset.moPin = '1'
  }
  fitIn(sc, line, foot, edge, room)
}
/** The lowest edge of `el` in the panel `sc`, by layout boxes (a button still in its entrance animation reads higher on
 *  screen than where it settles): its box, or a button inside it that hangs lower (the guided Next sits a few px below
 *  its row's box). In viewport px at the panel's current scroll. */
function lowestOf(el: HTMLElement, sc: HTMLElement): number {
  const absTop = (e: HTMLElement) => {
    let y = 0
    for (let x: HTMLElement | null = e; x; x = x.offsetParent as HTMLElement | null) y += x.offsetTop
    return y
  }
  const base = sc.getBoundingClientRect().top - absTop(sc) - sc.scrollTop - sc.clientTop
  let b = absTop(el) + el.offsetHeight
  for (const x of el.querySelectorAll<HTMLElement>('button, [data-act]')) b = Math.max(b, absTop(x) + x.offsetHeight)
  return base + b
}
export function unpinFoot(panel: HTMLElement): void {
  delete panel.dataset.moPin
  delete panel.dataset.moRoom
  delete panel.dataset.moLead
  panel.style.removeProperty('--mo-cue-room')
}

/** The cue's words from a question's markup (R-R3 C2): `<sub>` digits as subscript digits and `<sup>` charges as
 *  superscript characters, as the panel draws them; any other tag dropped, entities read, spaces joined. Pure. */
export function cueText(html: string): string {
  const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' }
  const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '−': '⁻' }
  const map = (s: string, m: Record<string, string>) => [...s].map((c) => m[c] ?? c).join('')
  const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' }
  return html
    .replace(/<sub\b[^>]*>([\s\S]*?)<\/sub>/gi, (_, x: string) => map(x.replace(/<[^>]*>/g, ''), SUB))
    .replace(/<sup\b[^>]*>([\s\S]*?)<\/sup>/gi, (_, x: string) => map(x.replace(/<[^>]*>/g, ''), SUP))
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => ENT[e] ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** D-0050 part 2: after a right answer on a phone, when the control that leads on (`target`, the one the glow is on) has
 *  its middle under the panel's visible bottom, a cue sits over that edge: a down arrow and the first words of the open
 *  part's question (`.mo-fprompt` on the screens and the extras, the guided step's `-q` piece; never a why-line, a reveal
 *  line or a card), formulas drawn as on the panel; its whole question is the cue's name. R-R3 C1: it never covers the
 *  control the glow is on or a real input, nor the why-line `line` and the reveal lines right under it; with no room
 *  between those lines and the fold it is not drawn (Sam's E1/E2 open). A tap scrolls the control fully into view and
 *  puts the focus on it; a scroll that brings the control's middle into view, the student's wheel or finger, or the next
 *  paint takes the cue away; a turn of the phone draws it again through `again`. Returns the cue, or null. */
export function belowCue(panel: HTMLElement, sc: HTMLElement, line: HTMLElement | null, target: HTMLElement | null, again?: () => void): HTMLElement | null {
  panel.querySelector('.mo-belowcue')?.remove()
  if (!target || !target.isConnected || !sc.contains(target)) return null
  const bottom = Math.min(window.innerHeight, sc.getBoundingClientRect().bottom)
  const t = target.getBoundingClientRect()
  if (t.top + t.height / 2 <= bottom) return null
  // the floor: the why-line and the reveal lines drawn right under it stay clear (the moment reads them)
  let floor = sc.getBoundingClientRect().top + 8
  if (line?.isConnected) {
    floor = Math.max(floor, line.getBoundingClientRect().bottom)
    for (let e = line.nextElementSibling; e instanceof HTMLElement && e.matches('.mo-freveal:not([data-right])'); e = e.nextElementSibling) floor = Math.max(floor, e.getBoundingClientRect().bottom)
  }
  // the question and its words
  const before = (a: Node, b: Node) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
  const q = [...sc.querySelectorAll<HTMLElement>('.mo-fprompt, [data-k$="-q"]')].filter((e) => before(e, target) && !e.closest('.mo-freveal, [data-right], .mo-fcard, .mb-coach')).pop() ?? null
  const said = q ? cueText(q.innerHTML) : ''
  const words = said.split(' ').filter(Boolean)
  const first = words.length > 7 ? `${words.slice(0, 7).join(' ')}…` : said
  const cue = document.createElement('button')
  cue.type = 'button'
  cue.className = 'mo-belowcue'
  if (said) cue.setAttribute('aria-label', said)
  cue.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg><span></span>'
  cue.querySelector('span')!.textContent = first
  cue.style.visibility = 'hidden'
  // in the tab order right after the why-line (a keyboard user meets it before the control, whose focus would scroll
  // it away); it is placed against the panel, outside the scroll, so it does not move with the panel's scroll
  if (line?.isConnected && panel.contains(line)) line.after(cue)
  else panel.append(cue)
  const h = cue.offsetHeight
  // the cue's bottom edge: above the glowing control and any real input that shows in its band, until it stops moving
  const avoid = [target, ...sc.querySelectorAll<HTMLElement>('input, select, textarea, [contenteditable="true"]')]
  let edge = bottom
  for (let moved = true, n = 0; moved && n < 20; n++) {
    moved = false
    for (const b of avoid) {
      const r = b.getBoundingClientRect()
      if (r.height && r.bottom > edge - h - 10 && r.top < edge && r.top - 4 < edge) {
        edge = r.top - 4
        moved = true
      }
    }
  }
  if (edge - h - 10 < floor) {
    cue.remove()
    return null
  }
  const base = ((cue.offsetParent as HTMLElement | null) ?? panel).getBoundingClientRect().top
  cue.style.top = `${edge - base - h - 10}px`
  cue.style.visibility = ''
  // a keyboard user whose focus went to the control under the fold (or to nothing) starts on the cue: Enter brings the
  // control in and puts the focus on it (R-R3 C7)
  const a = document.activeElement
  if (!a || a === document.body || !a.isConnected || target.contains(a)) cue.focus({ preventScroll: true })
  const ac = new AbortController()
  const gone = () => {
    ac.abort()
    cue.remove()
  }
  cue.addEventListener(
    'click',
    () => {
      gone()
      // the student moved on to the control: a panel's snap after the next paint keeps it, not the line (R-R3 C5)
      if (target.dataset.cue) panel.dataset.moLead = target.dataset.cue
      const view = Math.min(window.innerHeight, sc.getBoundingClientRect().bottom) - 8
      let over = target.getBoundingClientRect().bottom - view
      if (over > 0) sc.scrollTop += over
      // a control at the very end of the panel: room under it for the rest, kept on the panel region (which the next
      // paint keeps) as a spacer at the scroll's end, so the control does not drop under the finger on the next press
      // (R-R3 C5); it goes with the pin (`unpinFoot`)
      over = target.getBoundingClientRect().bottom - view
      if (over > 0.5) {
        const room = parseFloat(panel.style.getPropertyValue('--mo-cue-room') || '0') + over
        panel.style.setProperty('--mo-cue-room', `${Math.ceil(room)}px`)
        panel.dataset.moRoom = '1'
        sc.scrollTop += over
      }
      // a keyboard user goes on from the control (R-R3 C7)
      const f = target.matches('button, input, select, textarea, [tabindex]') ? target : target.querySelector<HTMLElement>('button:not([disabled]), input, select, textarea, [tabindex]')
      f?.focus({ preventScroll: true })
    },
    { signal: ac.signal },
  )
  // a scroll that brings the control's middle into view takes it away (the student's, or a press aimed at the control);
  // the student's own wheel or finger on the panel too
  sc.addEventListener(
    'scroll',
    () => {
      const r = target.getBoundingClientRect()
      if (!target.isConnected || r.top + r.height / 2 <= Math.min(window.innerHeight, sc.getBoundingClientRect().bottom)) gone()
    },
    { signal: ac.signal },
  )
  sc.addEventListener('wheel', gone, { signal: ac.signal, passive: true })
  sc.addEventListener('touchmove', gone, { signal: ac.signal, passive: true })
  // a turn of the phone (R-R3 C6): the cue goes, and the panel places it again for the new size
  window.addEventListener(
    'resize',
    () => {
      gone()
      if (again) requestAnimationFrame(() => again())
    },
    { signal: ac.signal },
  )
  return cue
}

/** True while a moment holds the control that leads on. */
export const rightHeld = (ctx: PartCtx): boolean => (holds.get(ctx.root) ?? 0) > 0
