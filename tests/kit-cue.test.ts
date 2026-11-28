// The kit cue in Still (src/kit/cue.ts; DESIGN-SPEC §6.4, §7.3): with reduced motion or fx-still on the root, the
// glow and the hand are drawn with no requestAnimationFrame loop, and drawn again only when something says the
// picture changed. Runs on a fake clock with a small fake DOM (the suite runs in plain Node).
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

function setup({ still = 'class' as 'class' | 'reduced', sleep = true, frame = (): CueFrame => glowAt(10) } = {}) {
  const root = new FakeEl()
  const layer = new FakeEl()
  root.append(layer)
  if (still === 'class') root.classList.add('fx-still')
  else reduced = true
  const target = vi.fn((_now: number, _box: DOMRect, _free: boolean) => frame())
  const cue = createCue({ root: root as unknown as HTMLElement, layer: layer as unknown as HTMLElement, target, sleep })
  return { root, layer, target, cue }
}

describe('createCue in Still', () => {
  for (const sleep of [true, false]) {
    it(`asks for no frame while a target glows, and draws the static glow and the hand's end pose (sleep ${sleep})`, async () => {
      const { cue, target } = setup({ sleep })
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
    const { cue, target } = setup({ still: 'reduced', sleep: false })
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

describe('createCue with motion on', () => {
  it('still runs its frame loop (the Lewis module passes sleep false)', () => {
    const root = new FakeEl()
    const layer = new FakeEl()
    root.append(layer)
    const target = vi.fn(() => glowAt(10))
    const cue = createCue({ root: root as unknown as HTMLElement, layer: layer as unknown as HTMLElement, target, sleep: false })
    expect(raf).toHaveBeenCalledTimes(1)
    const tick = raf.mock.calls[0]![0] as (t: number) => void
    tick(16)
    expect(raf).toHaveBeenCalledTimes(2)
    expect(target).toHaveBeenCalledTimes(1)
    cue.stop()
  })

  it('stops the loop when fx-still is put on the root, and draws without one from then on', async () => {
    const root = new FakeEl()
    const layer = new FakeEl()
    root.append(layer)
    const target = vi.fn(() => glowAt(10))
    const cue = createCue({ root: root as unknown as HTMLElement, layer: layer as unknown as HTMLElement, target, sleep: true })
    expect(raf).toHaveBeenCalledTimes(1)
    root.classList.add('fx-still')
    // the class watch (the second observer made) hears the change
    observers[1]!.saw(root)
    await flush()
    const tick = raf.mock.calls[0]![0] as (t: number) => void
    tick(16)
    expect(raf).toHaveBeenCalledTimes(1)
    expect(cue.shown().hand).toBe('point')
    cue.stop()
  })
})
