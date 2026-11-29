// The pair view (M-DIAG, W4b; board-and-sim.md §9, DS §3 Pair view): the molecule's two atoms as faced balls with bond
// sticks between them, and the shots that move them: H3 (H2 forms, He2 comes apart, and the short apart) and H-BOND.
// The panel header (M-GUIDED) and the F2 screens (M-FOUND) mount it with `createPairView()`; the caller passes the
// beat table it got from ui/shots.ts, so beat times live in one place, and the moves here are fractions of beats.
// Distances are in units of the ball size d: middle 2.2 d, far 3.4 d (DS §2.3). Every move is a transform.
import type { MoAtom } from '../../../chem/mo'
import { ball } from '../../../kit/html'
import type { Tier } from '../../../kit/motion'
import type { BeatTable } from '../../../kit/shot'
import { createSparks, sparkCount } from '../../../kit/sparks-dom'
import { motion } from '../../../theme/tokens'
import { ms } from '../timing'

export const PAIR = { middle: 2.2, far: 3.4, nearHold: 2.4, floorW: 2.8, floorH: 0.35, floorDrop: 0.25 } as const
/** H3's and H-BOND's moves (board-and-sim.md §9.1): the overshoot past the middle spot, the bond lean, stick spacing. */
export const H3_MOVES = { overshoot: 3, lean: motion.px.leanBond, hopGap: motion.st.cheer, ghost: 0.35 } as const

export type PairLook = { d: number; stick: number; stickGap: number; dash: readonly [number, number]; q: number }
/** Desktop header d 44, phone head d 30 (DS §3, R20). */
export const PAIR_LOOK = {
  desktop: { d: 44, stick: 6, stickGap: 5, dash: [9, 5], q: 26 },
  phone: { d: 30, stick: 5, stickGap: 4, dash: [7, 4], q: 22 },
} as const satisfies Record<string, PairLook>

export type PairState = { distance: 'middle' | 'far' | number; bondOrder: number | null; question: boolean }

export type PairView = {
  el: HTMLElement
  set: (s: PairState) => void
  /** H3-forms (full), H3-apart (full from far, or short from middle) and H-BOND (full or short), on `beats`. */
  play: (film: 'forms' | 'apart' | 'apart-short' | 'bond' | 'bond-short', beats: BeatTable, opts?: { bondOrder?: number }) => Promise<void>
  stop: () => void
}

/** The sticks for a bond order: whole sticks, and a half bond as the dashed bottom stick (§9 table). */
export function sticksFor(bo: number): { whole: number; half: boolean } {
  const whole = Math.floor(bo)
  return { whole, half: bo - whole >= 0.5 }
}

export function createPairView(host: HTMLElement, o: { atoms: readonly [MoAtom, MoAtom]; look: PairLook; tier: () => Tier; fx?: HTMLElement }): PairView {
  const { d } = o.look
  const el = document.createElement('div')
  el.className = 'mo-pv'
  const width = PAIR.far * d + d
  el.style.cssText = `width:${width}px;height:${d + 6}px;--d:${d}px`
  // built element by element (no innerHTML parse), so every node the films touch is held here
  const part = (cls: string, html = '') => {
    const e = document.createElement('span')
    e.className = cls
    if (html) e.innerHTML = html
    el.append(e)
    return e
  }
  const floor = part('mo-pv-floor')
  floor.style.cssText = `width:${PAIR.floorW * d}px;height:${PAIR.floorH * d}px;top:${d * (1 + PAIR.floorDrop) - (PAIR.floorH * d) / 2}px`
  const sticks = part('mo-pv-sticks')
  const ghost = part('mo-pv-ghost')
  ghost.setAttribute('aria-hidden', 'true')
  const left = part('mo-pv-atom', ball(o.atoms[0]))
  left.dataset.side = 'left'
  const right = part('mo-pv-atom', ball(o.atoms[1]))
  right.dataset.side = 'right'
  const q = part('mo-pv-q')
  q.textContent = '?'
  q.setAttribute('aria-hidden', 'true')
  host.append(el)
  const cx = width / 2
  let dist: number = PAIR.middle
  const still = () => o.tier() === 'still'
  const sparks = o.fx ? createSparks(o.fx) : null

  const at = (u: number, lean = 0) => {
    left.style.transform = `translateX(${cx - (u * d) / 2 - d / 2 + lean}px)`
    right.style.transform = `translateX(${cx + (u * d) / 2 - d / 2 - lean}px)`
  }
  function drawSticks(bo: number | null) {
    if (!bo) {
      sticks.innerHTML = ''
      return
    }
    const { whole, half } = sticksFor(bo)
    const n = whole + (half ? 1 : 0)
    const span = dist * d - d + 8
    const top = (d - (n * o.look.stick + (n - 1) * o.look.stickGap)) / 2
    sticks.innerHTML = Array.from({ length: n }, (_, i) => `<i class="mo-pv-stick${half && i === n - 1 ? ' is-half' : ''}" style="left:${cx - span / 2}px;width:${span}px;top:${top + i * (o.look.stick + o.look.stickGap)}px;height:${o.look.stick}px;--dash:${o.look.dash[0]}px;--gap:${o.look.dash[1]}px"></i>`).join('')
  }
  function set(s: PairState) {
    gen++
    for (const n of [left, right, q, sticks, ghost]) for (const a of n.getAnimations?.() ?? []) a.cancel()
    dist = s.distance === 'middle' ? PAIR.middle : s.distance === 'far' ? PAIR.far : s.distance
    at(dist)
    drawSticks(s.bondOrder)
    q.hidden = !s.question
    q.style.opacity = s.question ? '1' : '0'
  }

  /** One move. At its end the last frame is written to the element and the animation is cancelled, so a later set()
   *  always takes effect and no finished animation piles up on the node (review r1 high 3). */
  // a generation per film: set() or a newer film bumps it, so an older film's move never writes its end over the
  // newer state (review r2)
  let gen = 0
  const run = (target: Element, kf: Keyframe[], ms: number, delay: number, easing: string): Promise<void> => {
    if (still()) return Promise.resolve()
    const mine = gen
    const a = target.animate(kf, { duration: ms, delay, easing, fill: 'both' })
    return a.finished.then(
      () => {
        // a film that ends while its view is not rendered (a screen opened over the board, or the view taken off the page
        // mid-film) keeps no end style; the next set() writes the state (M-FOUND fix round 3 and M-GUIDED PM item 1:
        // commitStyles threw InvalidStateError there)
        if (mine === gen && target.isConnected && (target as HTMLElement).offsetParent !== null) {
          try {
            a.commitStyles()
          } catch {
            /* not rendered: nothing to keep */
          }
        }
        a.cancel()
      },
      () => undefined,
    )
  }
  const pos = (u: number, side: 'l' | 'r', lean = 0) => `translateX(${side === 'l' ? cx - (u * d) / 2 - d / 2 + lean : cx + (u * d) / 2 - d / 2 - lean}px)`
  const burst = () => {
    if (!sparks || still()) return
    const r = el.getBoundingClientRect()
    const fx = o.fx!.getBoundingClientRect()
    sparks.burst(r.left + cx - fx.left, r.top + d / 2 - fx.top, sparkCount(d >= 44 ? 6 : 4, o.tier()))
  }
  const hop = (a: HTMLElement, delay: number) => run(a.firstElementChild ?? a, [{ translate: '0 0' }, { translate: `0 ${-motion.px.hop}px`, offset: 0.4 }, { translate: '0 0' }], motion.t.pop, delay, motion.ease.spring)

  async function play(film: Parameters<PairView['play']>[0], b: BeatTable, opts: { bondOrder?: number } = {}) {
    gen++
    const E = motion.ease
    if (film === 'forms') {
      // A look; B far → 3 px past the middle on ease; C back on snap, one stick, hops 90 ms apart, sparks
      set({ distance: 'far', bondOrder: null, question: false })
      const over = PAIR.middle - (2 * H3_MOVES.overshoot) / d
      void run(left, [{ transform: pos(PAIR.far, 'l') }, { transform: pos(over, 'l') }], b.C - b.B, b.B, E.ease)
      await run(right, [{ transform: pos(PAIR.far, 'r') }, { transform: pos(over, 'r') }], b.C - b.B, b.B, E.ease)
      dist = PAIR.middle
      void run(left, [{ transform: pos(over, 'l') }, { transform: pos(PAIR.middle, 'l') }], b.D - b.C, 0, E.spring)
      void run(right, [{ transform: pos(over, 'r') }, { transform: pos(PAIR.middle, 'r') }], b.D - b.C, 0, E.spring)
      drawSticks(1)
      void run(sticks, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], ms('h3Stick'), 0, E.spring)
      burst()
      void hop(left, 0)
      await hop(right, H3_MOVES.hopGap)
      set({ distance: 'middle', bondOrder: 1, question: false })
    } else if (film === 'apart') {
      // B1 far → 2.4 d and hold; B2 back to far; C the dotted outline of the bonded spot flashes at 0.35, a blink
      set({ distance: 'far', bondOrder: null, question: false })
      const b1 = (b.C - b.B) * 0.4
      void run(left, [{ transform: pos(PAIR.far, 'l') }, { transform: pos(PAIR.nearHold, 'l'), offset: 0.4 }, { transform: pos(PAIR.nearHold, 'l'), offset: 0.5 }, { transform: pos(PAIR.far, 'l') }], b.C - b.B, b.B, E.ease)
      await run(right, [{ transform: pos(PAIR.far, 'r') }, { transform: pos(PAIR.nearHold, 'r'), offset: 0.4 }, { transform: pos(PAIR.nearHold, 'r'), offset: 0.5 }, { transform: pos(PAIR.far, 'r') }], b.C - b.B, b.B, E.ease)
      void b1
      ghost.style.cssText = `left:${cx - (PAIR.middle * d) / 2 - d / 2}px;width:${PAIR.middle * d + d}px;height:${d}px`
      await run(ghost, [{ opacity: H3_MOVES.ghost }, { opacity: 0 }], motion.t.move, 0, E.ease)
      blink()
      set({ distance: 'far', bondOrder: null, question: false })
    } else if (film === 'apart-short') {
      // A eyes ahead, the "?" deflates; B middle → far on soft; C a blink
      void run(q, [{ opacity: 1 }, { opacity: 0 }], motion.t.fade, 0, E.ease)
      void run(left, [{ transform: pos(dist, 'l') }, { transform: pos(PAIR.far, 'l') }], b.C - b.B, b.B, E.ease)
      await run(right, [{ transform: pos(dist, 'r') }, { transform: pos(PAIR.far, 'r') }], b.C - b.B, b.B, E.ease)
      blink()
      set({ distance: 'far', bondOrder: null, question: false })
    } else {
      // H-BOND: A lean 4 px and the "?" deflates; B the sticks scale in from their centers 70 ms apart; C hop, sparks
      const bo = opts.bondOrder ?? 1
      void run(q, [{ opacity: 1 }, { opacity: 0 }], motion.t.fade, 0, E.ease)
      if (film === 'bond') {
        void run(left, [{ transform: pos(dist, 'l') }, { transform: pos(dist, 'l', H3_MOVES.lean) }], b.B, 0, E.ease)
        void run(right, [{ transform: pos(dist, 'r') }, { transform: pos(dist, 'r', H3_MOVES.lean) }], b.B, 0, E.ease)
      }
      drawSticks(bo)
      const each = [...sticks.children]
      await Promise.all(each.map((s, i) => run(s, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], ms('grow'), b.B + (film === 'bond' ? i * ms('bondStickStep') : 0), E.ease)))
      burst()
      void hop(left, 0)
      await hop(right, 0)
      set({ distance: dist, bondOrder: bo, question: false })
    }
  }
  function blink() {
    for (const a of [left, right]) {
      const eyes = a.querySelector<HTMLElement>('.mb-eyes')
      if (eyes && !still()) eyes.animate([{ scale: '1 1' }, { scale: '1 0.12' }, { scale: '1 1' }], { duration: motion.t.quick, easing: motion.ease.ease })
    }
  }

  set({ distance: 'middle', bondOrder: null, question: true })
  return {
    el,
    set,
    play,
    stop: () => {
      for (const a of el.getAnimations({ subtree: true })) a.cancel()
      el.remove()
    },
  }
}
