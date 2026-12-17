// The pure parts of the kit painter's leaving copy (src/kit/painter.ts, K2): the box a copy is drawn at,
// taken from the original's layout size so a piece caught while growing into place leaves at its full
// size, and the stand-ins that keep a copy's place among its siblings for :first-child and like rules.
// fix15: `holdTaps`, the wait that keeps an arriving piece from taking taps, on a fake clock and a fake piece. The
// expected behaviour is Sam's answer of 2026-12-17 (docs/mo-rethink/DIRECTION.md, "Count from motion"): "the timer
// starts when the entrance starts, so a piece takes taps only once it has arrived", and every piece takes taps in the end.
import { describe, expect, it } from 'vitest'

import { arriving, holdTaps, layoutBox, SETTLE_LIMIT_MS, siblingSlots, type TapClock } from '../src/kit/painter'

const never = (): readonly [number, number] => {
  throw new Error('the origin is read only for a scaled element')
}

describe('layoutBox', () => {
  it('keeps the seen box when nothing scales the element', () => {
    expect(layoutBox({ left: 10.25, top: 20.5, width: 372.6, height: 40.2 }, 373, 40, never)).toEqual({ left: 10.25, top: 20.5, width: 372.6, height: 40.2 })
  })

  it('takes the layout size of a piece caught while growing in, and moves its corner back about the origin', () => {
    // a checklist line 373 x 40 at scale 0.4 0.45 about 18% 50%, as the free build caught it (seen 149.2 x 18)
    const ox = 0.18 * 373
    const oy = 20
    const left = 100
    const top = 200
    const rect = { left: left + ox * (1 - 0.4), top: top + oy * (1 - 0.45), width: 373 * 0.4, height: 40 * 0.45 }
    const box = layoutBox(rect, 373, 40, () => [ox, oy])
    expect(box.width).toBe(373)
    expect(box.height).toBe(40)
    expect(box.left).toBeCloseTo(left, 9)
    expect(box.top).toBeCloseTo(top, 9)
  })

  it('keeps the seen box of an element with no layout box (display: contents, or not rendered)', () => {
    expect(layoutBox({ left: 1, top: 2, width: 30, height: 4 }, 0, 0, never)).toEqual({ left: 1, top: 2, width: 30, height: 4 })
  })
})

describe('siblingSlots', () => {
  it('puts the copy where the original was among its siblings', () => {
    expect(siblingSlots(['a', 'b', 'c'], 'a')).toEqual([null, 'b', 'c'])
    expect(siblingSlots(['a', 'b', 'c'], 'c')).toEqual(['a', 'b', null])
  })

  it('gives the copy alone when the original is not among the siblings', () => {
    expect(siblingSlots(['a', 'b'], 'z')).toEqual([null])
  })
})

/** A fake clock: timers run when `to` moves the time past them. */
function fakeClock() {
  let now = 0
  let next = 1
  let hidden = false
  const timers = new Map<number, { at: number; fn: () => void }>()
  const clock: TapClock = {
    set: (fn, ms) => {
      timers.set(next, { at: now + ms, fn })
      return next++
    },
    clear: (id) => void timers.delete(id),
    hidden: () => hidden,
  }
  const to = (t: number) => {
    for (;;) {
      const due = [...timers.entries()].filter(([, x]) => x.at <= t).sort((a, b) => a[1].at - b[1].at)[0]
      if (!due) break
      timers.delete(due[0])
      now = due[1].at
      due[1].fn()
    }
    now = t
  }
  return { clock, to, hide: () => (hidden = true), live: () => timers.size }
}

type FakeAnim = { animationName: string; playState: string; effect: { getComputedTiming: () => { endTime: number } } }
const anim = (playState: string, endTime = 380): FakeAnim => ({ animationName: 'mb-inflate', playState, effect: { getComputedTiming: () => ({ endTime }) } })

/** A fake piece: its style, its animations and its listeners. `fire` sends an animation event from it or a child. */
function fakePiece() {
  const listeners = new Map<string, ((e: { target: unknown }) => void)[]>()
  const child = {}
  const piece: {
    style: { pointerEvents: string }
    animations: unknown[]
    getAnimations: () => unknown[]
    addEventListener: (t: string, fn: (e: { target: unknown }) => void) => void
    removeEventListener: (t: string, fn: (e: { target: unknown }) => void) => void
    fire: (t: string, from?: unknown) => void
    listening: () => number
    child: object
  } = {
    style: { pointerEvents: '' },
    animations: [] as unknown[],
    getAnimations() {
      return this.animations
    },
    addEventListener: (t, fn) => void listeners.set(t, [...(listeners.get(t) ?? []), fn]),
    removeEventListener: (t, fn) => void listeners.set(t, (listeners.get(t) ?? []).filter((f) => f !== fn)),
    fire: (t: string, from: unknown = piece) => (listeners.get(t) ?? []).forEach((fn) => fn({ target: from })),
    listening: () => [...listeners.values()].reduce((n, l) => n + l.length, 0),
    child,
  }
  return piece
}
const hold = (p: ReturnType<typeof fakePiece>, c: TapClock) => holdTaps(p as unknown as HTMLElement, c)

describe('holdTaps (fix15)', () => {
  it('takes no taps from the redraw, and takes them when its entrance ends', () => {
    const { clock, to, live } = fakeClock()
    const p = fakePiece()
    p.animations = [anim('running')]
    hold(p, clock)
    expect(p.style.pointerEvents).toBe('none')
    p.fire('animationstart')
    to(500)
    expect(p.style.pointerEvents).toBe('none')
    p.fire('animationend')
    expect(p.style.pointerEvents).toBe('')
    expect(live()).toBe(0)
    expect(p.listening()).toBe(0)
  })

  it('on a slow device, takes no taps at the limit while the entrance that started late still runs', () => {
    const { clock, to } = fakeClock()
    const p = fakePiece()
    // the entrance waits for its first frame, then starts at 900 ms
    p.animations = [anim('running')]
    hold(p, clock)
    to(900)
    p.fire('animationstart')
    to(SETTLE_LIMIT_MS + 300)
    expect(p.style.pointerEvents).toBe('none')
    // the limit counts from the start: at 900 + 1200 ms the entrance is still running, so the piece looks again later
    to(900 + SETTLE_LIMIT_MS)
    expect(p.style.pointerEvents).toBe('none')
    p.fire('animationend')
    expect(p.style.pointerEvents).toBe('')
  })

  it('takes no taps while an entrance waits for its first frame, and takes them once it has ended with no event', () => {
    const { clock, to } = fakeClock()
    const p = fakePiece()
    p.animations = [anim('running')]
    hold(p, clock)
    to(SETTLE_LIMIT_MS * 2)
    expect(p.style.pointerEvents).toBe('none')
    p.animations = [anim('finished')]
    to(SETTLE_LIMIT_MS * 3)
    expect(p.style.pointerEvents).toBe('')
  })

  it('takes taps at the limit when no entrance runs (Still rows, styles not loaded, a piece hidden or gone)', () => {
    const { clock, to } = fakeClock()
    const p = fakePiece()
    hold(p, clock)
    to(SETTLE_LIMIT_MS - 1)
    expect(p.style.pointerEvents).toBe('none')
    to(SETTLE_LIMIT_MS)
    expect(p.style.pointerEvents).toBe('')
  })

  it('takes taps at the limit when the tab is hidden, whatever its entrance', () => {
    const { clock, to, hide } = fakeClock()
    const p = fakePiece()
    p.animations = [anim('running')]
    hold(p, clock)
    hide()
    to(SETTLE_LIMIT_MS)
    expect(p.style.pointerEvents).toBe('')
  })

  it('takes taps when its entrance is cancelled, or at the next limit when it was paused', () => {
    const a = fakeClock()
    const p = fakePiece()
    p.animations = [anim('running')]
    hold(p, a.clock)
    p.fire('animationstart')
    p.fire('animationcancel')
    expect(p.style.pointerEvents).toBe('')
    const b = fakeClock()
    const q = fakePiece()
    q.animations = [anim('running')]
    hold(q, b.clock)
    q.fire('animationstart')
    q.animations = [anim('paused')]
    b.to(SETTLE_LIMIT_MS)
    expect(q.style.pointerEvents).toBe('')
  })

  it("reads no event of something inside the piece as its own", () => {
    const { clock, to } = fakeClock()
    const p = fakePiece()
    p.animations = [anim('running')]
    hold(p, clock)
    p.fire('animationend', p.child)
    p.fire('animationcancel', p.child)
    expect(p.style.pointerEvents).toBe('none')
    to(600)
    p.fire('animationstart', p.child)
    // a child's start does not move the limit: at 1200 ms the piece looks at its own entrance, which has ended
    p.animations = []
    to(SETTLE_LIMIT_MS)
    expect(p.style.pointerEvents).toBe('')
  })
})

describe('arriving (fix15)', () => {
  it('counts a CSS animation on the piece with a finite end that is running or waiting', () => {
    expect(arriving({ getAnimations: () => [anim('running')] } as never)).toBe(true)
    expect(arriving({ getAnimations: () => [anim('finished')] } as never)).toBe(false)
    expect(arriving({ getAnimations: () => [anim('paused')] } as never)).toBe(false)
    expect(arriving({ getAnimations: () => [] } as never)).toBe(false)
  })

  it('does not count an animation with no end, or one made from script (a slide has no animationName)', () => {
    expect(arriving({ getAnimations: () => [anim('running', Infinity)] } as never)).toBe(false)
    expect(arriving({ getAnimations: () => [{ playState: 'running', effect: { getComputedTiming: () => ({ endTime: 260 }) } }] } as never)).toBe(false)
  })
})
