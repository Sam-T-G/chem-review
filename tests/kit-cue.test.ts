// The kit cue (src/kit/cue.ts; DESIGN-SPEC §6.3, §6.4, §7.3). In Still (reduced motion or fx-still on the root) the
// glow and the hand are drawn with no requestAnimationFrame loop, and drawn again only when something says the
// picture changed. With motion on (M-0032) the same events draw it, and it follows per frame only while something
// moves, then stops. Runs on a fake clock with a small fake DOM (the suite runs in plain Node).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createCue, pose, type CueFrame } from '../src/kit/cue'

type Listener = (e: { type: string; pointerType?: string; buttons?: number }) => void

class FakeTarget {
  listeners = new Map<string, Listener[]>()
  addEventListener(type: string, fn: Listener, opts?: { signal?: AbortSignal } | boolean) {
    const signal = typeof opts === 'object' ? opts.signal : undefined
    if (signal?.aborted) return
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn])
    signal?.addEventListener('abort', () => this.listeners.set(type, (this.listeners.get(type) ?? []).filter((f) => f !== fn)))
  }
  fire(type: string, e: Partial<Parameters<Listener>[0]> = {}) {
    for (const fn of this.listeners.get(type) ?? []) fn({ type, ...e })
  }
}

class FakeEl extends FakeTarget {
  className = ''
  innerHTML = ''
  style: Record<string, string> = {}
  dataset: Record<string, string> = {}
  children: FakeEl[] = []
  parent: FakeEl | null = null
  private names = new Set<string>()
  classList = {
    add: (...c: string[]) => c.forEach((x) => this.names.add(x)),
    remove: (...c: string[]) => c.forEach((x) => this.names.delete(x)),
    contains: (c: string) => this.names.has(c),
    toggle: (c: string, on?: boolean) => {
      const want = on ?? !this.names.has(c)
      if (want) this.names.add(c)
      else this.names.delete(c)
      return want
    },
  }
  append(...els: FakeEl[]) {
    for (const el of els) {
      el.parent = this
      this.children.push(el)
    }
  }
  prepend(el: FakeEl) {
    el.parent = this
    this.children.unshift(el)
  }
  contains(other: FakeEl | null): boolean {
    for (let up = other; up; up = up.parent) if (up === this) return true
    return false
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0 } as DOMRect
  }
}

/** The observers made, so a test can say what they saw. */
const observers: FakeMutationObserver[] = []
class FakeMutationObserver {
  on = false
  constructor(private readonly cb: (records: { target: FakeEl }[]) => void) {
    observers.push(this)
  }
  observe() {
    this.on = true
  }
  disconnect() {
    this.on = false
  }
  /** Tells the observer that these elements changed, as the browser would after the change. */
  saw(...targets: FakeEl[]) {
    if (this.on) this.cb(targets.map((target) => ({ target })))
  }
}
class FakeResizeObserver {
  observe() {}
  disconnect() {}
}

let win: FakeTarget & Record<string, unknown>
let doc: FakeTarget & Record<string, unknown>
let raf: ReturnType<typeof vi.fn>
let reduced: boolean

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] })
  observers.length = 0
  reduced = false
  raf = vi.fn(() => 1)
  win = Object.assign(new FakeTarget(), {
    matchMedia: (q: string) => ({ matches: q.includes('reduce') && reduced, addEventListener: () => {} }),
  }) as unknown as FakeTarget & Record<string, unknown>
  doc = Object.assign(new FakeTarget(), { hidden: false, createElement: () => new FakeEl() }) as unknown as FakeTarget & Record<string, unknown>
  vi.stubGlobal('window', win)
  vi.stubGlobal('document', doc)
  vi.stubGlobal('requestAnimationFrame', raf)
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal('MutationObserver', FakeMutationObserver)
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** A frame that glows around a box at `x` with the hand pointing at it, the hand's end pose. */
const glowAt = (x: number, again?: number): CueFrame => ({
  halos: [{ left: x, top: 20, width: 100, height: 40, radius: 12 }],
  hand: pose(x + 50, 70, -90, 'point'),
  carry: null,
  line: null,
  ...(again === undefined ? {} : { again }),
})

/** Runs the microtasks the cue queued. */
const flush = () => vi.advanceTimersByTimeAsync(0)

function setup({ still = 'class' as 'class' | 'reduced', frame = (): CueFrame => glowAt(10) } = {}) {
  const root = new FakeEl()
  const layer = new FakeEl()
  root.append(layer)
  if (still === 'class') root.classList.add('fx-still')
  else reduced = true
  const target = vi.fn((_now: number, _box: DOMRect, _free: boolean) => frame())
  const cue = createCue({ root: root as unknown as HTMLElement, layer: layer as unknown as HTMLElement, target })
  return { root, layer, target, cue }
}

describe('createCue in Still', () => {
  for (const still of ['class', 'reduced'] as const) {
    it(`asks for no frame while a target glows, and draws the static glow and the hand's end pose (${still})`, async () => {
      const { cue, target } = setup({ still })
      await flush()
      expect(raf).not.toHaveBeenCalled()
      expect(cue.shown()).toEqual({ halos: [{ x: 10, y: 20, w: 100, h: 40 }], hand: 'point' })
      const [halo] = cue.halos()
      expect((halo as unknown as FakeEl).classList.contains('is-on')).toBe(true)
      expect((halo as unknown as FakeEl).style.transform).toBe('translate(10.0px, 20.0px)')
      expect((cue.hand as unknown as FakeEl).classList.contains('is-on')).toBe(true)
      // ten seconds with nothing changing: still no frame asked for, and the target is not asked again
      await vi.advanceTimersByTimeAsync(10_000)
      expect(raf).not.toHaveBeenCalled()
      expect(target).toHaveBeenCalledTimes(1)
      cue.stop()
    })
  }

  it('runs no loop under reduced motion with no fx-still class (the Lewis module)', async () => {
    const { cue, target } = setup({ still: 'reduced' })
    await flush()
    await vi.advanceTimersByTimeAsync(5_000)
    expect(raf).not.toHaveBeenCalled()
    expect(target).toHaveBeenCalledTimes(1)
    expect(cue.shown().hand).toBe('point')
    cue.stop()
  })

  it('draws again when woken, when the root DOM or the window changes, and on a press, never on its own', async () => {
    let x = 10
    const { cue, target, root, layer } = setup({ frame: () => glowAt(x) })
    await flush()
    const halo = cue.halos()[0] as unknown as FakeEl

    x = 30
    cue.wake()
    cue.wake()
    await flush()
    expect(target).toHaveBeenCalledTimes(2)
    expect(halo.style.transform).toBe('translate(30.0px, 20.0px)')

    // a change in the root's DOM outside the layer: drawn again
    x = 50
    const control = new FakeEl()
    root.append(control)
    const watch = observers.find((m) => m.on && observers.indexOf(m) === 0)!
    watch.saw(control)
    await flush()
    expect(target).toHaveBeenCalledTimes(3)
    expect(halo.style.transform).toBe('translate(50.0px, 20.0px)')

    // the cue's own writes inside the layer: not drawn again
    watch.saw(layer, halo)
    await flush()
    expect(target).toHaveBeenCalledTimes(3)

    // a resize, a scroll, a press and its release
    win.fire('resize')
    await flush()
    win.fire('scroll')
    await flush()
    root.fire('pointerdown')
    await flush()
    expect(target.mock.calls.at(-1)![2]).toBe(false)
    win.fire('pointerup')
    await flush()
    expect(target.mock.calls.at(-1)![2]).toBe(true)
    expect(target).toHaveBeenCalledTimes(7)

    await vi.advanceTimersByTimeAsync(10_000)
    expect(target).toHaveBeenCalledTimes(7)
    expect(raf).not.toHaveBeenCalled()
    cue.stop()
  })

  it('draws once more when a frame names a wait that ends on its own (`again`), then stops', async () => {
    let n = 0
    const { cue, target } = setup({ frame: () => (n++ === 0 ? { halos: [], hand: null, carry: null, line: null, again: 700 } : glowAt(10)) })
    await flush()
    expect(cue.shown().hand).toBe('off')
    await vi.advanceTimersByTimeAsync(699)
    expect(target).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(target).toHaveBeenCalledTimes(2)
    expect(cue.shown().hand).toBe('point')
    await vi.advanceTimersByTimeAsync(10_000)
    expect(target).toHaveBeenCalledTimes(2)
    expect(raf).not.toHaveBeenCalled()
    cue.stop()
  })

  it('draws nothing after stop', async () => {
    const { cue, target } = setup()
    await flush()
    cue.stop()
    cue.wake()
    win.fire('resize')
    await flush()
    expect(target).toHaveBeenCalledTimes(1)
  })
})

describe('createCue with motion on (M-0032)', () => {
  /** The frame callbacks asked for and not yet run or cancelled. */
  let pending: Map<number, (t: number) => void>
  let now = 0
  let animations: { playState: string; effect: { target: unknown; getComputedTiming: () => { endTime: number } } }[]
  beforeEach(() => {
    pending = new Map()
    let id = 0
    raf.mockImplementation((fn: (t: number) => void) => {
      pending.set(++id, fn)
      return id
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn((n: number) => pending.delete(n)))
    animations = []
  })
  /** Runs the frame callbacks the cue asked for, as the browser does once per frame, then its microtasks. */
  const frame = async () => {
    now += 16
    const due = [...pending.values()]
    pending.clear()
    for (const fn of due) fn(now)
    await flush()
  }
  function motionSetup(frameOf: () => CueFrame, busy?: () => boolean) {
    const root = new FakeEl()
    const layer = new FakeEl()
    root.append(layer)
    Object.assign(root, { getAnimations: () => animations })
    const target = vi.fn((_now: number, _box: DOMRect, _free: boolean) => frameOf())
    const cue = createCue({ root: root as unknown as HTMLElement, layer: layer as unknown as HTMLElement, target, busy })
    return { root, layer, target, cue }
  }

  it('with a static glowing target asks for no frame after the first draw', async () => {
    const { cue, target } = motionSetup(() => glowAt(10))
    expect(raf).toHaveBeenCalledTimes(1)
    await frame()
    expect(cue.shown()).toEqual({ halos: [{ x: 10, y: 20, w: 100, h: 40 }], hand: 'point' })
    expect(target).toHaveBeenCalledTimes(1)
    expect(pending.size).toBe(0)
    // ten seconds with nothing changing: no frame asked for, and the target is not asked again
    await vi.advanceTimersByTimeAsync(10_000)
    expect(raf).toHaveBeenCalledTimes(1)
    expect(target).toHaveBeenCalledTimes(1)
    // a wake that changes nothing draws once and asks for no frame
    cue.wake()
    await flush()
    expect(target).toHaveBeenCalledTimes(2)
    expect(pending.size).toBe(0)
    // a running glow pulse (infinite, in the layer) and an infinite animation elsewhere keep no loop going
    animations.push({ playState: 'running', effect: { target: cue.halos()[0], getComputedTiming: () => ({ endTime: 1000 }) } })
    animations.push({ playState: 'running', effect: { target: new FakeEl(), getComputedTiming: () => ({ endTime: Infinity }) } })
    cue.wake()
    await flush()
    expect(pending.size).toBe(0)
    cue.stop()
  })

  it('follows a moving target per frame and stops on the first frame where nothing moved', async () => {
    let x = 10
    const { cue, target } = motionSetup(() => glowAt(x))
    await frame()
    expect(pending.size).toBe(0)
    // the target moves on three frames after a wake: the cue follows each and stops after the last
    x = 20
    cue.wake()
    await flush()
    expect(cue.shown().halos[0]!.x).toBe(20)
    expect(pending.size).toBe(1)
    for (const to of [30, 40]) {
      x = to
      await frame()
      expect(cue.shown().halos[0]!.x).toBe(to)
      expect(pending.size).toBe(1)
    }
    await frame()
    expect(pending.size).toBe(0)
    const calls = target.mock.calls.length
    await vi.advanceTimersByTimeAsync(5_000)
    expect(target).toHaveBeenCalledTimes(calls)
    cue.stop()
  })

  it('keeps following while motion is busy, an animation runs on the page, or the pointer carries something', async () => {
    let busy = false
    const { cue, root } = motionSetup(() => glowAt(10), () => busy)
    await frame()
    expect(pending.size).toBe(0)

    // motion.busy: a frame every frame though the glow has not moved, then one more frame once it ends
    busy = true
    cue.wake()
    await flush()
    for (let i = 0; i < 5; i++) {
      expect(pending.size).toBe(1)
      await frame()
    }
    busy = false
    await frame()
    expect(pending.size).toBe(0)

    // a finite transition running in the root: followed until it ends
    const running = { playState: 'running', effect: { target: new FakeEl(), getComputedTiming: () => ({ endTime: 300 }) } }
    animations.push(running)
    root.fire('transitionrun')
    await flush()
    for (let i = 0; i < 3; i++) {
      expect(pending.size).toBe(1)
      await frame()
    }
    running.playState = 'finished'
    await frame()
    expect(pending.size).toBe(0)

    // a press alone asks for one draw; carrying (moving while pressed) follows until the pointer is let go
    root.fire('pointerdown')
    await flush()
    expect(pending.size).toBe(0)
    win.fire('pointermove', { pointerType: 'touch', buttons: 1 })
    await flush()
    for (let i = 0; i < 3; i++) {
      expect(pending.size).toBe(1)
      await frame()
    }
    win.fire('pointerup')
    await frame()
    await frame()
    expect(pending.size).toBe(0)
    cue.stop()
  })

  it('follows a hand that acts out a drag on its own, and stops when the frame has no acted-out drag', async () => {
    let acting = true
    const { cue } = motionSetup(() => (acting ? { ...glowAt(10), hand: pose(60, 70, -118, 'demo') } : glowAt(10)))
    await frame()
    for (let i = 0; i < 5; i++) {
      expect(pending.size).toBe(1)
      await frame()
    }
    acting = false
    await frame()
    await frame()
    expect(pending.size).toBe(0)
    cue.stop()
  })

  it('draws again after a frame\'s `again` wait with no loop in between', async () => {
    let n = 0
    const { cue, target } = motionSetup(() => (n++ === 0 ? { halos: [], hand: null, carry: null, line: null, again: 700 } : glowAt(10)))
    await frame()
    expect(pending.size).toBe(0)
    await vi.advanceTimersByTimeAsync(700)
    expect(target).toHaveBeenCalledTimes(2)
    expect(cue.shown().hand).toBe('point')
    // the glow came on: one frame to see that nothing moves, then none
    await frame()
    expect(pending.size).toBe(0)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(target).toHaveBeenCalledTimes(3)
    cue.stop()
  })

  it('stops the loop when fx-still is put on the root, and draws without one from then on', async () => {
    const { cue, root } = motionSetup(() => glowAt(10), () => true)
    expect(raf).toHaveBeenCalledTimes(1)
    root.classList.add('fx-still')
    // the class watch (the second observer made) hears the change
    observers[1]!.saw(root)
    await flush()
    expect(pending.size).toBe(0)
    await frame()
    expect(raf).toHaveBeenCalledTimes(1)
    expect(cue.shown().hand).toBe('point')
    cue.stop()
  })
})

// W6 3R6 and code review 13: the cue watches the size of the root's children and grandchildren. It lets go of every
// box that leaves the root (a removed child's children too), and observes a box once, not again on every paint.
describe('the boxes the cue watches for size (W6 3R6, code 13)', () => {
  class Box extends FakeEl {
    get isConnected(): boolean {
      let up: FakeEl | null = this
      while (up?.parent) up = up.parent
      return up === top
    }
    querySelectorAll(sel: string) {
      if (sel !== ':scope > *, :scope > * > *') throw new Error(sel)
      return this.children.flatMap((c) => [c, ...c.children])
    }
    remove(child: FakeEl) {
      this.children = this.children.filter((c) => c !== child)
      child.parent = null
    }
  }
  let top: Box
  it('lets go of a removed child and its children, and observes each box once', async () => {
    const seen = new Map<unknown, number>()
    const watched = new Set<unknown>()
    vi.stubGlobal('ResizeObserver', class {
      observe(el: unknown) {
        seen.set(el, (seen.get(el) ?? 0) + 1)
        watched.add(el)
      }
      unobserve(el: unknown) {
        watched.delete(el)
      }
      disconnect() {}
    })
    top = new Box()
    const layer = new Box()
    const a = new Box()
    const a1 = new Box()
    const b = new Box()
    a.append(a1)
    top.append(layer, a, b)
    top.classList.add('fx-still')
    createCue({ root: top as unknown as HTMLElement, layer: layer as unknown as HTMLElement, target: () => glowAt(10) })
    expect(watched.has(a) && watched.has(a1) && watched.has(b)).toBe(true)
    const mo = observers[0] as unknown as { cb: (r: unknown[]) => void }
    // a paint adds a box next to the others: only the new one is observed
    const c = new Box()
    top.append(c)
    mo.cb([{ type: 'childList', target: top, addedNodes: [c], removedNodes: [] }])
    expect(watched.has(c)).toBe(true)
    for (const el of [a, a1, b, c]) expect(seen.get(el), 'observed once').toBe(1)
    // a is removed: a and its child a1 are let go
    top.remove(a)
    mo.cb([{ type: 'childList', target: top, addedNodes: [], removedNodes: [a] }])
    expect(watched.has(a)).toBe(false)
    expect(watched.has(a1)).toBe(false)
    expect(watched.has(b) && watched.has(c)).toBe(true)
    await flush()
  })
})
