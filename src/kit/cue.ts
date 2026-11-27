// The glow and the pointing hand on the next action (D-0024, D-0026). Moved from the Lewis module's ui.ts
// in K2 (W3). The kit owns the layer's elements (the glows, the hand, the atom it carries, the line it
// draws), the loop that places them on every frame, and the pose of a pointing or dragging hand. The
// module's `target` says, on each frame, what glows and where the hand is, from the module's own state.
// All of it is drawn in the layer over the page, so no control's own styles or animations are touched.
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
  /** True: the loop stops asking for frames while nothing glows and the hand is hidden, and while the page
   *  is hidden; `wake()`, a resize and a scroll start it again. False: a frame every frame. */
  sleep: boolean
  /** While true, the hand waits (the board is moving). */
  busy?: () => boolean
}

export interface Cue {
  /** For tests: what the layer showed on its last frame. */
  shown: () => { halos: { x: number; y: number; w: number; h: number }[]; hand: 'off' | 'point' | 'demo' }
  hand: HTMLElement
  carried: HTMLElement
  /** The glow elements made so far. */
  halos: () => HTMLElement[]
  /** The target changed: with `sleep`, start the loop again. */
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

  const tick = (now: number) => {
    raf = o.sleep ? 0 : requestAnimationFrame(tick)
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
    // asleep: a frame with something on it asks for the next one, and an empty one lets the loop stop
    if (o.sleep && !document.hidden && (f.halos.length || f.hand || f.carry || f.line)) raf = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (!raf && !document.hidden) raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
  root.addEventListener('pointerdown', () => (pressed = true), on)
  window.addEventListener('pointerup', () => (pressed = false), on)
  window.addEventListener('pointercancel', () => (pressed = false), on)
  window.addEventListener('blur', () => (pressed = false), on)
  // a mouse button let go outside the window never sends its pointerup here: the next move shows it is up
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && e.buttons === 0) pressed = false
  }, on)
  if (o.sleep) {
    window.addEventListener('resize', wake, on)
    window.addEventListener('scroll', wake, { capture: true, passive: true, signal: off.signal })
    document.addEventListener('visibilitychange', wake, on)
  }
  return {
    shown: () => shown,
    hand,
    carried,
    halos: () => halos,
    wake,
    stop: () => {
      off.abort()
      cancelAnimationFrame(raf)
      raf = 0
    },
  }
}
