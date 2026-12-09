// The glow and the pointing hand on the next action (D-0024, D-0026). Moved from the Lewis module's ui.ts
// in K2 (W3). The kit owns the layer's elements (the glows, the hand, the atom it carries, the line it
// draws), the drawing that places them, and the pose of a pointing or dragging hand. The
// module's `target` says, on each frame, what glows and where the hand is, from the module's own state.
// All of it is drawn in the layer over the page, so no control's own styles or animations are touched.
// No tier runs a loop at rest (DESIGN-SPEC §6.3, §6.4): the layer is drawn again only when something tells it the
// picture may have changed (`wake()`, a press, a resize or scroll, a change in the root's DOM or size, a font load,
// a transition or animation that starts or ends, the time a frame's `again` names). With motion on it then follows
// per frame while something moves (`busy()`, a transition or animation that will end, the pointer carrying
// something, a hand acting out a drag) and stops on the first frame where nothing has moved (M-0032). In Still
// (reduced motion, or `fx-still` on the root) it never follows (M-0029).
import { ball } from './html'
import { HAND } from './howto'
import type { BallSym } from '../theme/balls'

/** A glow around a box, in the layer's coordinates. */
export interface CueHalo {
  left: number
  top: number
  width: number
  height: number
  radius: number
}
/** The hand with its fingertip at a point, pointing along `deg` (0 is to the right, 90 is down). */
export interface CuePose {
  x: number
  y: number
  deg: number
  how: 'point' | 'demo'
  scale: number
  opacity: number
}
/** What one frame shows. `carry` is the atom the hand carries while it acts out a drag; `line` the
 *  line it draws while it acts out an arrow, `go` of the way from `a` to `b`. */
export interface CueFrame {
  halos: CueHalo[]
  hand: CuePose | null
  carry: { x: number; y: number; size: number; el: BallSym } | null
  line: { a: { x: number; y: number }; b: { x: number; y: number }; go: number } | null
  /** This frame changes on its own after this many ms (a wait in the module's rule, such as the hand's wait
   *  after a step opens), so the layer is drawn once more then. Left out: nothing changes on its own. */
  again?: number
}

/** The fingertip inside the hand's 38 by 48 box. */
export const TIP = { x: 17.2, y: 2.6 }
/** How long one round of an acted-out drag takes, in seconds. */
export const ROUND = 3.3
export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
export const pose = (x: number, y: number, deg: number, how: 'point' | 'demo', scale = 1, opacity = 1): CuePose => ({ x, y, deg, how, scale, opacity })
/** One round of a drag acted out by the hand, from A to B: it comes down on A, presses, moves to B,
 *  lets go and fades. `t` is seconds into the round. `go` is how far along the way it is, 0 to 1. */
export const actOut = (t: number, a: { x: number; y: number }, b: { x: number; y: number }, size = 1): { go: number; hand: CuePose } => {
  const go = t < 0.75 ? 0 : t > 1.95 ? 1 : ease((t - 0.75) / 1.2)
  const x = a.x + (b.x - a.x) * go
  const y = a.y + (b.y - a.y) * go
  const fade = t < 0.3 ? t / 0.3 : t > 2.35 ? Math.max(0, 1 - (t - 2.35) / 0.35) : 1
  const down = t > 0.45 && t < 2.1
  // the hand comes in from the lower right, so it never covers what it presses on
  return { go, hand: pose(x, y + (t < 0.45 ? (0.45 - t) * 30 : 0), -118, 'demo', size * (down ? 0.9 : 1), fade) }
}
/** The hand's size beside an atom drawn with this radius: smaller on a phone, where the atoms are small. */
export const sized = (r: number) => Math.max(0.62, Math.min(1.25, r / 30))

export interface CueOptions {
  /** The module's root: the layer covers it, and a press on it holds the hand back. */
  root: HTMLElement
  /** The layer over the page the glows and the hand are drawn in. */
  layer: HTMLElement
  /** What to show on this frame. `box` is the root's box; `free` is false while the student presses or `busy()` is true. */
  target: (now: number, box: DOMRect, free: boolean) => CueFrame
  /** While true, the hand waits (the board is moving), and with motion on the cue follows per frame. */
  busy?: () => boolean
}

export interface Cue {
  /** For tests: what the layer showed on its last frame. */
  shown: () => { halos: { x: number; y: number; w: number; h: number }[]; hand: 'off' | 'point' | 'demo' }
  hand: HTMLElement
  carried: HTMLElement
  /** The glow elements made so far. */
  halos: () => HTMLElement[]
  /** The target changed, or what it is drawn from moved: draw the layer once (and with motion on, follow it
   *  per frame while something moves). */
  wake: () => void
  /** Stop the loop and the listeners. */
  stop: () => void
}

export function createCue(o: CueOptions): Cue {
  const { root, layer } = o
  const off = new AbortController()
  const on = { signal: off.signal }
  const halos: HTMLElement[] = []
  const hand = document.createElement('span')
  hand.className = 'mb-finger'
  hand.innerHTML = `<svg viewBox="0 0 48 60" aria-hidden="true">${HAND}</svg>`
  const carried = document.createElement('span')
  carried.className = 'mb-cue-ball'
  const trail = document.createElement('span')
  trail.className = 'mb-cue-line'
  layer.append(trail, carried, hand)
  let raf = 0
  let pressed = false
  let stopped = false
  let shown: ReturnType<Cue['shown']> = { halos: [], hand: 'off' }

  /** A glow around a box on the page, in the layer's own coordinates. */
  const glow = (i: number, h: CueHalo) => {
    let el = halos[i]
    if (!el) {
      el = document.createElement('span')
      el.className = 'mb-halo'
      layer.prepend(el)
      halos[i] = el
    }
    // styles are written only when the box has moved or changed size: most frames nothing has
    const box = `${h.left.toFixed(1)},${h.top.toFixed(1)},${h.width.toFixed(1)},${h.height.toFixed(1)},${h.radius.toFixed(1)}`
    if (el.dataset.box !== box) {
      el.dataset.box = box
      el.style.transform = `translate(${h.left.toFixed(1)}px, ${h.top.toFixed(1)}px)`
      el.style.width = `${h.width.toFixed(1)}px`
      el.style.height = `${h.height.toFixed(1)}px`
      el.style.borderRadius = `${h.radius.toFixed(1)}px`
    }
    el.classList.add('is-on')
  }
  const pointAt = (p: CuePose) => {
    const at = `translate(${(p.x - TIP.x).toFixed(1)}px, ${(p.y - TIP.y).toFixed(1)}px) rotate(${(p.deg + 90).toFixed(1)}deg) scale(${p.scale.toFixed(3)})`
    if (hand.style.transform !== at) hand.style.transform = at
    const seen = p.opacity.toFixed(2)
    if (hand.style.opacity !== seen) hand.style.opacity = seen
    hand.classList.toggle('is-poking', p.how === 'point')
  }

  /** Draws one frame and returns it. */
  const draw = (now: number): CueFrame => {
    const box = root.getBoundingClientRect()
    const f = o.target(now, box, !pressed && !o.busy?.())
    shown = { halos: f.halos.map((h) => ({ x: h.left, y: h.top, w: h.width, h: h.height })), hand: f.hand ? f.hand.how : 'off' }
    f.halos.forEach((h, i) => glow(i, h))
    for (let i = f.halos.length; i < halos.length; i++) halos[i]!.classList.remove('is-on')
    if (f.hand) pointAt(f.hand)
    hand.classList.toggle('is-on', !!f.hand)
    if (!f.hand) hand.style.opacity = ''
    carried.classList.toggle('is-on', !!f.carry)
    if (f.carry) {
      if (carried.dataset.el !== f.carry.el) {
        carried.dataset.el = f.carry.el
        carried.innerHTML = ball(f.carry.el)
      }
      carried.style.transform = `translate(${(f.carry.x - 23).toFixed(1)}px, ${(f.carry.y - 23).toFixed(1)}px) scale(${(f.carry.size / 46).toFixed(3)})`
    }
    trail.classList.toggle('is-on', !!f.line)
    if (f.line) {
      const dx = f.line.b.x - f.line.a.x
      const dy = f.line.b.y - f.line.a.y
      trail.style.width = `${(Math.hypot(dx, dy) * Math.max(0.02, f.line.go)).toFixed(1)}px`
      trail.style.transform = `translate(${f.line.a.x.toFixed(1)}px, ${(f.line.a.y - 2.5).toFixed(1)}px) rotate(${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1)}deg)`
    }
    return f
  }

  // ---- No loop at rest, in every tier (M-0029 for Still, M-0032 for Full and Lite). The layer is drawn once per
  // change, after the code that made the change has run. With motion on, the cue then follows per frame only while
  // something moves, and stops on the first frame where nothing has.
  const reduce = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
  const isStill = () => root.classList.contains('fx-still') || !!reduce?.matches
  let still = false
  let queued = false
  let later: ReturnType<typeof setTimeout> | undefined
  /** What the last frame drew, to tell whether the next one moved anything. Null before the first. */
  let last: string | null = null
  /** The student moved the pointer while pressing: an atom, an electron or the model may be on the move. */
  let carrying = false
  const where = (f: CueFrame) => JSON.stringify([f.halos, f.hand, f.carry, f.line])
  /** The frame acts out a drag over time (the demo hand, the atom it carries, the line it draws). */
  const acting = (f: CueFrame) => f.hand?.how === 'demo' || !!f.carry || !!f.line
  /** A transition or animation that will end runs on the root, inside it, or on one of its ancestors. The
   *  glow's pulse and the hand's poke run in the layer and never end, and neither counts. */
  const animating = () => {
    if (typeof root.getAnimations !== 'function') return false
    const list = root.getAnimations({ subtree: true })
    for (let up = root.parentElement; up; up = up.parentElement) list.push(...up.getAnimations())
    return list.some((a) => {
      if (a.playState !== 'running') return false
      const t = (a.effect as KeyframeEffect | null)?.target
      if (t && layer.contains(t)) return false
      return Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity)
    })
  }
  const follow = () => {
    if (!raf && !stopped && !still && !document.hidden) raf = requestAnimationFrame(tick)
  }
  /** Draws one frame, and asks for the next only while something moves (never in Still). */
  const drawAt = (now: number) => {
    clearTimeout(later)
    later = undefined
    const f = draw(now)
    const key = where(f)
    const moved = last !== null && key !== last
    last = key
    if (f.again !== undefined && Number.isFinite(f.again) && f.again >= 0) later = setTimeout(drawSoon, f.again)
    if (!still && (moved || acting(f) || carrying || !!o.busy?.() || animating())) follow()
  }
  const drawQueued = () => {
    queued = false
    if (stopped || document.hidden) return
    setMode()
    drawAt(performance.now())
  }
  function drawSoon() {
    if (queued || stopped) return
    queued = true
    queueMicrotask(drawQueued)
  }
  // what the module draws on can change without telling: the root's DOM (text painted in, a control
  // switched on), its size, a font arriving. Changes inside the layer are the cue's own and are left out.
  const watch = typeof MutationObserver === 'function'
    ? new MutationObserver((records) => {
        if (records.some((r) => !layer.contains(r.target))) drawSoon()
        // a box added next to the root is watched for its size, one removed is let go with its own children (the cue's
        // own layer left out; code review r2 N2, W6 3R6)
        const boxes = records.filter((r) => r.type === 'childList' && r.target !== layer && !layer.contains(r.target) && (r.target === root || r.target.parentNode === root))
        if (boxes.length) near()
      })
    : null
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(() => drawSoon()) : null

  function tick(now: number) {
    raf = 0
    if (stopped || setMode() || document.hidden) return
    drawAt(now)
  }
  /** Reads the mode and, when it has changed, switches between Still and motion. True in Still. */
  function setMode(): boolean {
    const now = isStill()
    if (now === still) return still
    still = now
    if (still) {
      cancelAnimationFrame(raf)
      raf = 0
    }
    drawSoon()
    return still
  }
  /** The target changed, or what it is drawn from moved: draw once, and with motion on follow while it moves. */
  const wake = () => {
    setMode()
    drawSoon()
  }
  /** The press changed: draw once, so the hand waits or comes back. */
  const pressSet = (down: boolean) => {
    pressed = down
    if (!down) carrying = false
    drawSoon()
  }
  watch?.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
  sizes?.observe(root)
  // the layout boxes next to the root (its children and theirs, the layer left out) tell the cue when they change size,
  // since a box that grows or shrinks moves what is inside it. M-3D-R: under reduced motion kit.css now leaves no
  // transition at all, so no transitionrun reports a layout change any more (a scroller's padding, say)
  // Each box is observed once (W6 code review 13: a second observe() can queue one more callback and draw in WebKit), and
  // a box no longer under the root is let go, a removed child's own children too (W6 3R6)
  const watched = new Set<Element>()
  const near = () => {
    if (!sizes || typeof root.querySelectorAll !== 'function') return
    for (const el of watched)
      if (!el.isConnected || !root.contains(el)) {
        sizes.unobserve(el)
        watched.delete(el)
      }
    for (const el of root.querySelectorAll(':scope > *, :scope > * > *'))
      if (el !== layer && !layer.contains(el) && !watched.has(el)) {
        sizes.observe(el)
        watched.add(el)
      }
  }
  near()
  // a style sheet arriving or changing in the head moves the layout with no change under the root (a CSS chunk loaded
  // later, say). M-3D-R: under reduced motion kit.css leaves no transition, so no transitionrun reports it any more
  const sheets = typeof MutationObserver === 'function' && typeof document !== 'undefined' && document.head ? new MutationObserver(() => drawSoon()) : null
  sheets?.observe(document.head, { subtree: true, childList: true, characterData: true, attributes: true })
  // and a class or style change on the page's html or body (a theme, a mode), which moves layout the same way (code
  // review r2 N3; a :hover or :focus-visible rule that moves a box is still unseen until the next wake, kit/AGENTS.md)
  if (sheets && document.documentElement) sheets.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  if (sheets && document.body) sheets.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] })
  document.head?.addEventListener?.('load', drawSoon, { capture: true, signal: off.signal })
  still = isStill()
  if (still) drawSoon()
  else raf = requestAnimationFrame(tick)
  root.addEventListener('pointerdown', () => pressSet(true), on)
  window.addEventListener('pointerup', () => pressSet(false), on)
  window.addEventListener('pointercancel', () => pressSet(false), on)
  window.addEventListener('blur', () => pressSet(false), on)
  // a mouse button let go outside the window never sends its pointerup here: the next move shows it is up
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && e.buttons === 0 && pressed) pressSet(false)
  }, on)
  // moving while pressing carries something (an electron, an atom, the model's turn): follow it
  window.addEventListener('pointermove', (e) => {
    if (!pressed || (e.pointerType === 'mouse' && e.buttons === 0)) return
    carrying = true
    if (!still) follow()
  }, on)
  window.addEventListener('resize', wake, on)
  window.addEventListener('scroll', wake, { capture: true, passive: true, signal: off.signal })
  document.addEventListener('visibilitychange', wake, on)
  // Still turns on or off: reduced motion is switched in the system settings, or the root's fx-* class changes
  reduce?.addEventListener?.('change', () => wake(), on)
  const modeWatch = typeof MutationObserver === 'function' ? new MutationObserver(() => isStill() !== still && wake()) : null
  modeWatch?.observe(root, { attributes: true, attributeFilter: ['class'] })
  // a font arriving moves the text, and with it the controls the glow is around; a transition or animation that
  // starts may move them (with motion on the cue follows it while it runs), and one that ends has left something
  // where it stays
  document.fonts?.addEventListener?.('loadingdone', drawSoon, on)
  for (const type of ['transitionrun', 'animationstart', 'transitionend', 'transitioncancel', 'animationend', 'animationcancel']) root.addEventListener(type, drawSoon, on)
  return {
    shown: () => shown,
    hand,
    carried,
    halos: () => halos,
    wake,
    stop: () => {
      stopped = true
      off.abort()
      cancelAnimationFrame(raf)
      raf = 0
      clearTimeout(later)
      watch?.disconnect()
      sizes?.disconnect()
      modeWatch?.disconnect()
      sheets?.disconnect()
    },
  }
}
