// The text transition engine (D-0019): what arrives, leaves and slides when a region is redrawn.
// Moved from the Lewis module's ui.ts in K2 (W3). The closure the Lewis mount kept became this factory:
// the module passes its regions, the selectors of each region's pieces, and three hooks for what only
// it knows (which list inflates as a whole, where the focus goes when its control is gone, and what
// runs once a region is painted). The rules that motion follows are in docs/design/look-and-motion.md.

/** The classes a redraw puts on a piece, left out when a piece's kind is read. */
const MARKS = new Set(['is-same', 'is-new'])
/** What kind of thing an element is. `data-k` names an element that has twins (the count for
 *  carbon, the count for hydrogen) or whose text changes in place (the list of checks). */
const kindOf = (node: HTMLElement) => node.dataset.k ?? [...node.classList].filter((c) => !MARKS.has(c)).join(' ')
/** What an element is and what it shows: its kind, its state and its text. `data-kv` stands in
 *  for the text when the value is something else, and an empty `data-kv` marks a box that stays
 *  the same box whatever is inside it (the row of counters, the checklist, a tile). */
const stamp = (node: HTMLElement) => (node.dataset.kv === '' ? kindOf(node) : `${kindOf(node)}|${node.dataset.state ?? ''}|${node.dataset.kv ?? node.textContent ?? ''}`)
/** Of the listed elements, the ones that are not inside another one in the list. */
const outermost = <T extends { node: HTMLElement }>(list: T[]) => list.filter((x) => !list.some((y) => y !== x && y.node.contains(x.node)))

export interface Box {
  left: number
  top: number
  width: number
  height: number
}
interface Old {
  node: HTMLElement
  key: string
  rect: DOMRect
  box: Box
}

/** The box an element takes before any transform, from where it is seen (`rect`, after transforms)
 *  and its layout size (`offsetWidth`, `offsetHeight`). When the two sizes agree (within the 1 px that
 *  rounding the layout size can make) the seen box is the box. Otherwise the element is taken as
 *  scaled about its transform origin (`origin` gives it, px from its own top left, read only then), as
 *  a piece growing into place is: the layout size is kept and the corner moved back to where it sits
 *  unscaled. */
export function layoutBox(rect: Box, width: number, height: number, origin: () => readonly [number, number]): Box {
  const seen = { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
  if (width <= 0 || height <= 0) return seen
  if (Math.abs(rect.width - width) <= 1 && Math.abs(rect.height - height) <= 1) return seen
  const sx = rect.width / width
  const sy = rect.height / height
  const [ox, oy] = origin()
  return { left: rect.left - ox * (1 - sx), top: rect.top - oy * (1 - sy), width, height }
}

/** The children a copy's parent gets, in order: each sibling the original had (to be drawn as a hidden
 *  stand-in) and `null` where the copy goes, so a rule about its place (:first-child, :nth-child, a +
 *  or ~ next to a sibling) reaches the copy as it reached the original. An original not found among
 *  `siblings` gets the copy alone. */
export function siblingSlots<T>(siblings: readonly T[], orig: T): (T | null)[] {
  const at = siblings.indexOf(orig)
  return at < 0 ? [null] : siblings.map((sib, k) => (k === at ? null : sib))
}

/** How long an arriving piece waits before it looks again at its entrance, in ms: from the redraw, and again from
 *  the moment its entrance starts (Sam's answers in docs/mo-rethink/DIRECTION.md, 2026-12-17, "Count from motion"). */
export const SETTLE_LIMIT_MS = 1200

/** The clock `holdTaps` runs on: the page's timers and whether the tab is hidden. A test passes a fake one. */
export interface TapClock {
  set: (fn: () => void, ms: number) => number
  clear: (id: number) => void
  hidden: () => boolean
}
const PAGE_CLOCK: TapClock = {
  set: (fn, ms) => window.setTimeout(fn, ms),
  clear: (id) => window.clearTimeout(id),
  hidden: () => document.hidden,
}

/** Whether the piece's own entrance is still running: a CSS animation on the piece itself (not on something inside
 *  it) that has a finite end and has not reached it. An animation waiting for its first frame or its delay counts. */
export function arriving(node: Pick<HTMLElement, 'getAnimations'>): boolean {
  return node.getAnimations().some((a) => 'animationName' in a && a.playState === 'running' && Number.isFinite(Number(a.effect?.getComputedTiming().endTime)))
}

/** The piece takes no taps until its entrance has ended (`animationend`) or was cancelled (`animationcancel`).
 *  On a slow device an entrance can start well after the redraw, so the limit counts from the moment the entrance
 *  starts (`animationstart`), not from the redraw (M-0072). When the limit runs out, a piece whose entrance is
 *  still running looks again a limit later; any other piece takes taps at once: its entrance never ran (Still rows, the
 *  styles not loaded, a piece hidden or gone), was stopped without an event, or the tab is hidden. So every piece
 *  takes taps in the end, and none while its entrance runs on a visible page. */
export function holdTaps(node: HTMLElement, clock: TapClock): void {
  node.style.pointerEvents = 'none'
  let timer = 0
  const arm = () => {
    clock.clear(timer)
    timer = clock.set(check, SETTLE_LIMIT_MS)
  }
  const done = () => {
    node.style.pointerEvents = ''
    node.removeEventListener('animationstart', start)
    node.removeEventListener('animationend', end)
    node.removeEventListener('animationcancel', end)
    clock.clear(timer)
  }
  const check = () => (clock.hidden() || !arriving(node) ? done() : arm())
  // an animation of something inside the piece is not its entrance
  const start = (e: Event) => e.target === node && arm()
  const end = (e: Event) => e.target === node && done()
  node.addEventListener('animationstart', start)
  node.addEventListener('animationend', end)
  node.addEventListener('animationcancel', end)
  arm()
}

export interface PainterOptions<R extends string> {
  /** The module's root. Leaving copies are placed relative to it, and their outermost copy takes its classes. */
  root: HTMLElement
  /** The layer over the page that the leaving copies and their small bubbles are drawn in. */
  fx: HTMLElement
  /** The regions that are redrawn, by name. */
  regions: Record<R, HTMLElement>
  /** For each region whose pieces leave and arrive like bubbles, the selector of those pieces. */
  pieces: Partial<Record<R, string>>
  /** Everything in a redrawn region that moves once when it appears. */
  oneShot: string
  /** More things that slide with the pieces, as a selector list that starts with a comma. */
  slidesToo: string
  /** The things among `slidesToo` that are found again by their `data-k` alone. */
  rows: string
  /** The box a region's text scrolls in, if it has one; its scroll is kept across a redraw. */
  scroller: string
  /** The part of a region its pieces show in, when that is smaller than the region. */
  view: (name: R, el: HTMLElement) => Element | null
  /** Reduced motion: nothing leaves or arrives, and nothing waits for an entrance. */
  calm: boolean
  /** When the module opened, for `--now` (looping motion picks up where it left off). */
  opened: number
  /** After the pieces of a region are marked, before what stayed slides. */
  marked?: (name: R, el: HTMLElement) => void
  /** The control that had the focus is gone or switched off. */
  focusLost?: (name: R, el: HTMLElement) => void
  /** At the end of every redraw that changed the region. */
  painted?: (name: R, el: HTMLElement) => void
}

export interface Painter<R extends string> {
  /** Redraw a region with new HTML. `swap` is a move to another step: every piece leaves and every new one arrives. */
  paint: (name: R, html: string, swap?: boolean) => void
  /** A piece that is still growing into place takes no taps until its entrance has ended. */
  settle: (node: HTMLElement) => void
  /** The HTML a region was last painted with. */
  last: (name: R) => string | undefined
}

export function createPainter<R extends string>(o: PainterOptions<R>): Painter<R> {
  const { root, fx, regions, calm } = o
  const lastHtml: Partial<Record<R, string>> = {}

  /** A piece as it was before a redraw: what it is, where it was seen (`rect`), and its own box
   *  before any transform (`box`, from its layout size). A piece still growing into place is seen
   *  smaller than its box. */
  const old = (node: HTMLElement): Old => {
    const rect = node.getBoundingClientRect()
    const origin = () => {
      const [ox = 0, oy = 0] = getComputedStyle(node).transformOrigin.split(' ').map(parseFloat)
      return [ox, oy] as const
    }
    return { node, key: stamp(node), rect, box: layoutBox(rect, node.offsetWidth, node.offsetHeight, origin) }
  }
  /** What an element shows on hover comes from :hover, which no copy matches, and what it shows while
   *  a transition runs (a button the pointer just left fades back over 0.15 s) is lost when the element
   *  is moved, since moving an element out of the page cancels its transitions. Just before a redraw
   *  those values are written on the element itself, so a copy of it keeps them. The element is
   *  replaced by the redraw, or moved into a copy, in the same task, so nothing on the page shows it. */
  const HOVER = ['color', 'background-color', 'background-image', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'box-shadow', 'text-decoration-color']
  const freezeState = (el: HTMLElement) => {
    const held = new Map<HTMLElement, Set<string>>()
    const hold = (h: HTMLElement, props: string[]) => {
      const set = held.get(h) ?? new Set<string>()
      for (const p of props) set.add(p)
      held.set(h, set)
    }
    for (const h of el.querySelectorAll<HTMLElement>(':hover')) hold(h, HOVER)
    if (typeof CSSTransition !== 'undefined') {
      for (const a of el.getAnimations({ subtree: true })) {
        if (!(a instanceof CSSTransition) || a.playState !== 'running') continue
        const effect = a.effect instanceof KeyframeEffect ? a.effect : null
        // the region element itself survives the redraw, so a value written on it would stay stuck there
        if (!effect || effect.pseudoElement || !(effect.target instanceof HTMLElement) || effect.target === el) continue
        hold(effect.target, [a.transitionProperty])
      }
    }
    // every value is read before any is written, so one write cannot change another's reading
    const values = [...held].map(([h, props]) => {
      const cs = getComputedStyle(h)
      return [h, [...props].map((p) => [p, cs.getPropertyValue(p)] as const)] as const
    })
    for (const [h, list] of values) for (const [p, v] of list) h.style.setProperty(p, v)
  }

  /** Copies of every style sheet the page has that can be read, made once for the shadow roots the
   *  leaving copies are drawn in, and made again when the page gains or loses a sheet (a route that
   *  loads later adds its own). Every sheet goes in, so a copy keeps the rules of the kit's sheet,
   *  the module's, and a part's own (the shapes quiz and the exercises each have one). Null where the
   *  browser can't do that, or no sheet can be read. */
  let ghost: { count: number; sheets: CSSStyleSheet[] | null } | undefined
  const ghostStyles = (): CSSStyleSheet[] | null => {
    const count = document.styleSheets.length
    if (ghost && ghost.count === count) return ghost.sheets
    let sheets: CSSStyleSheet[] | null = []
    try {
      for (const sheet of Array.from(document.styleSheets)) {
        let rules = ''
        try {
          rules = Array.from(sheet.cssRules, (r) => r.cssText).join('\n')
        } catch {
          continue // a sheet from another site can't be read
        }
        const copy = new CSSStyleSheet()
        copy.replaceSync(rules)
        sheets.push(copy)
      }
    } catch {
      sheets = null
    }
    if (sheets && !sheets.length) sheets = null
    ghost = { count, sheets }
    return sheets
  }
  /** Pieces that just left a region. Each one is drawn once more where it was, sags and shrinks
   *  to nothing, and a few small bubbles burst out of it. The old pieces are moved into a closed
   *  shadow root for this, so nothing that looks for the page's text (a test, a screen reader,
   *  the module) can find them. `view` is the part of the region that was on screen, and `was` the
   *  region's children before the redraw. */
  const deflate = (el: HTMLElement, gone: Old[], view: DOMRect, was: Element[]) => {
    const box = root.getBoundingClientRect()
    const sheets = ghostStyles()
    if (sheets) {
      const host = document.createElement('span')
      host.className = 'mb-ghost'
      // a picture of text that is already gone: nothing for a screen reader or the keyboard
      host.setAttribute('aria-hidden', 'true')
      host.inert = true
      host.style.cssText = `left:${view.left - box.left}px;top:${view.top - box.top}px;width:${view.width}px;height:${view.height}px`
      const shadow = host.attachShadow({ mode: 'closed' })
      shadow.adoptedStyleSheets = sheets
      // An empty copy of each ancestor the piece had, so the same style rules still reach it. The
      // copies take up the whole picture and draw nothing themselves.
      const bare = 'position:absolute;left:0;top:0;width:100%;height:100%;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;display:block;overflow:visible;min-width:0;min-height:0;max-width:none;max-height:none;animation:none;transform:none;translate:none;scale:none;opacity:1;list-style:none'
      // Each copy keeps its original's tag and attributes (a rule can read data-state or aria-current
      // on an ancestor), and so does the outermost copy, of the module's root.
      const shell = (from: Element) => {
        const node = document.createElement(from.tagName)
        for (const a of Array.from(from.attributes)) if (a.name !== 'style') node.setAttribute(a.name, a.value)
        node.style.cssText = bare
        return node
      }
      // A hidden stand-in for each sibling an element had, so a rule about its place (:first-child,
      // :nth-child, a + or ~ next to a sibling) reaches the copy as it reached the original.
      const stand = (from: Element) => {
        const node = shell(from)
        node.style.setProperty('display', 'none', 'important')
        return node
      }
      /** Puts `copy` into `into` with stand-ins for the siblings `orig` had in `siblings`. */
      const place = (into: HTMLElement, copy: HTMLElement, orig: Element, siblings: Element[]) => {
        for (const sib of siblingSlots(siblings, orig)) into.appendChild(sib === null ? copy : stand(sib))
      }
      // The region's ancestors between it and the root stay on the page and get no copy, so the region's
      // copy sits right under the root's (the ghost check reads the region there). What a rule needs
      // from them is a container: the nearest one (the stage, for its @container rules) lends its
      // name, type and size to the root's copy, so the copy answers the same @container queries. No
      // rule today reads those ancestors in a selector (grep `.mb-stage` in the module's sheets).
      let room = ''
      for (let up = el.parentElement; up && up !== root && !room; up = up.parentElement) {
        const cs = getComputedStyle(up)
        if (cs.containerType === 'normal') continue
        const r = up.getBoundingClientRect()
        room = `;container-name:${cs.containerName};container-type:${cs.containerType};width:${r.width}px${cs.containerType === 'size' ? `;height:${r.height}px` : ''}`
      }
      const outer = [{ orig: el as Element, siblings: Array.from(el.parentElement?.children ?? []) }]
      // Every piece's old ancestors and their siblings, read before any piece is moved out of them.
      const inner = gone.map(({ node }) => {
        const chain: Element[] = [node]
        for (let up = node.parentElement; up; up = up.parentElement) chain.unshift(up)
        return chain.map((orig, k) => ({ orig, siblings: k === 0 ? was : Array.from(orig.parentElement!.children) }))
      })
      const top = shell(root)
      top.style.cssText += room
      shadow.appendChild(top)
      gone.forEach(({ node, box: b }, i) => {
        let at: HTMLElement = top
        for (const { orig, siblings } of outer) {
          const copy = shell(orig)
          place(at, copy, orig, siblings)
          at = copy
        }
        for (const { orig, siblings } of inner[i]!) {
          const copy = orig === node ? node : shell(orig)
          if (orig === node) {
            node.classList.remove('is-new', 'is-same')
            node.style.cssText += `;position:absolute;margin:0;left:${b.left - view.left}px;top:${b.top - view.top}px;width:${b.width}px;height:${b.height}px;transform-origin:18% 50%;animation:mb-deflate 0.2s cubic-bezier(0.4, 0, 0.9, 0.6) ${i * 12}ms both`
          }
          place(at, copy, orig, siblings)
          at = copy
        }
      })
      fx.appendChild(host)
      window.setTimeout(() => host.remove(), 200 + gone.length * 12 + 80)
    }
    // small bubbles burst from each piece as it goes
    const drop = (css: string, life: number) => {
      const node = document.createElement('span')
      node.className = 'mb-drop'
      node.style.cssText = css
      fx.appendChild(node)
      window.setTimeout(() => node.remove(), life)
    }
    gone.forEach(({ rect }, i) => {
      const top = Math.max(rect.top, view.top)
      const height = Math.min(rect.bottom, view.bottom) - top
      if (height < 6) return
      const wait = i * 12 + 80
      const drops = Math.min(6, 2 + Math.round(rect.width / 130))
      for (let k = 0; k < drops; k++) {
        const size = 6 + Math.random() * 9
        const x = rect.left - box.left + ((k + 0.5) / drops) * rect.width * 0.8 + (Math.random() - 0.5) * 14
        const y = top - box.top + height * (0.3 + Math.random() * 0.4)
        drop(`left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${size.toFixed(0)}px;height:${size.toFixed(0)}px;--dx:${((Math.random() - 0.5) * 44).toFixed(0)}px;--dy:${(-12 - Math.random() * 30).toFixed(0)}px;animation-delay:${(wait + Math.random() * 60).toFixed(0)}ms`, wait + 640)
      }
    })
  }
  /** After a region is redrawn, every piece of it that changed gets the same treatment: what left
   *  deflates and bursts, and what is new blows up into place, one piece after another. A piece
   *  whose words changed counts as one that left and one that is new. `all` is a move to another
   *  step, where the whole step leaves and the whole new step arrives. */
  const bubbles = (el: HTMLElement, pieces: string, olds: Old[], view: DOMRect, all: boolean, was: Element[]) => {
    const news = [...el.querySelectorAll<HTMLElement>(pieces)].map((node) => ({ node, key: stamp(node) }))
    const before = new Set(olds.map((c) => c.key))
    const after = new Set(news.map((c) => c.key))
    const gone = outermost(olds.filter((c) => all || !after.has(c.key)))
      .filter((c) => c.rect.height > 0 && c.rect.bottom > view.top && c.rect.top < view.bottom)
      .slice(0, 8)
    if (gone.length) deflate(el, gone, view, was)
    // the new pieces wait a beat while the old ones go
    el.style.setProperty('--wait', gone.length ? '0.14s' : '0s')
    outermost(news.filter((c) => all || !before.has(c.key))).forEach(({ node }, i) => {
      node.classList.add('is-new')
      node.style.setProperty('--i', String(Math.min(i, 7)))
      settle(node)
    })
  }
  /** A piece that is still growing into place has buttons that are moving, and a tap aimed at
   *  one of them can land on its neighbor. So a piece takes no taps until its entrance has ended. */
  const settle = (node: HTMLElement) => {
    if (calm) return
    holdTaps(node, PAGE_CLOCK)
  }
  /** Where each thing that can slide is: a piece by what it shows, a row by its name. */
  const places = (el: HTMLElement, pieces: string) => {
    const at = new Map<string, { node: HTMLElement; top: number }>()
    for (const node of el.querySelectorAll<HTMLElement>(pieces + o.slidesToo)) at.set(node.matches(o.rows) ? `row:${node.dataset.k}` : stamp(node), { node, top: node.getBoundingClientRect().top })
    return at
  }
  /** Text that stayed but now sits higher or lower (something above it left, arrived or changed
   *  size) slides to its new place instead of jumping there. */
  const slide = (el: HTMLElement, pieces: string, was: Map<string, { top: number }>, wait: number) => {
    for (const [key, now] of places(el, pieces)) {
      const dy = (was.get(key)?.top ?? now.top) - now.top
      if (Math.abs(dy) < 1 || Math.abs(dy) > 700 || now.node.classList.contains('is-new')) continue
      now.node.animate([{ translate: `0 ${dy.toFixed(1)}px` }, { translate: '0 0' }], { duration: 260, delay: wait, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' })
    }
  }

  const paint = (name: R, html: string, swap = false) => {
    if (lastHtml[name] === html) return
    lastHtml[name] = html
    const el = regions[name]
    const pieces = calm ? undefined : o.pieces[name]
    const olds: Old[] = pieces ? [...el.querySelectorAll<HTMLElement>(pieces)].map((node) => old(node)) : []
    // the part of the region its pieces show in: text that scrolls does so inside a smaller box
    const view = o.view(name, el)?.getBoundingClientRect() ?? el.getBoundingClientRect()
    const was = pieces && !swap ? places(el, pieces) : null
    const active = document.activeElement instanceof HTMLElement && el.contains(document.activeElement) ? document.activeElement.getAttribute('data-key') : null
    const scroll = el.querySelector(o.scroller)?.scrollTop ?? 0
    // A redraw rebuilds the whole region, which would replay every pop, rise and shake in it.
    // Whatever the region already showed is marked is-same, and the styles keep it still, so
    // only the number or card that changed moves.
    const shown = new Set<string>()
    for (const node of el.querySelectorAll<HTMLElement>(o.oneShot)) shown.add(stamp(node))
    // looping motion in the new markup picks up where the old markup's left off (see the module's styles)
    el.style.setProperty('--now', ((performance.now() - o.opened) / 1000).toFixed(2))
    const kids = Array.from(el.children)
    if (pieces) freezeState(el)
    el.innerHTML = html
    for (const node of el.querySelectorAll<HTMLElement>(o.oneShot)) if (shown.has(stamp(node))) node.classList.add('is-same')
    const sc = el.querySelector(o.scroller)
    if (sc) sc.scrollTop = scroll
    if (pieces) bubbles(el, pieces, olds, view, swap, kids)
    o.marked?.(name, el)
    if (pieces && was) slide(el, pieces, was, el.style.getPropertyValue('--wait') === '0s' ? 0 : 70)
    if (active) {
      const again = el.querySelector<HTMLElement>(`[data-key="${active}"]`)
      if (again && !(again as HTMLButtonElement).disabled) {
        again.focus({ preventScroll: true })
        // a redraw while typing keeps the caret at the end of what was typed
        if (again instanceof HTMLInputElement) again.setSelectionRange(again.value.length, again.value.length)
      } else o.focusLost?.(name, el)
    }
    o.painted?.(name, el)
  }

  return { paint, settle, last: (name) => lastHtml[name] }
}
