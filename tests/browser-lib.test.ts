// The parts of the browser helper library that run without a browser: the census wrappers
// (installed here on a made-up window with a hand-driven frame clock), the summary of their log,
// the trace counter over made-up trace events, and the snapshot of scripts/snap-dom.mjs: its diff, and
// what `capture` keeps inside the scene's containers, of pseudo-elements and of animation names
// (run on a made-up page).
// What they do in a real browser is checked by running the scripts (docs/platform/verify.md).
import { describe, expect, it } from 'vitest'

import { PressError, Session } from '../scripts/lib/browser.mjs'
import { countTrace, installCensus, summarizeRaf, summarizeWebgl } from '../scripts/lib/census.mjs'
import { capture, diffSnaps } from '../scripts/lib/snap.mjs'

type Cb = ((t: number) => void) & { censusTag?: string }

/** A window with a frame clock the test advances by hand, and a canvas whose getContext hands out objects. */
function fakeWindow() {
  let queue: { id: number; cb: Cb }[] = []
  let next = 1
  let clock = 0
  const listeners = new Map<object, Map<string, (() => void)[]>>()
  class FakeCanvas {
    made = new Map<string, object>()
    isConnected = true
    addEventListener(type: string, fn: () => void) {
      const m = listeners.get(this) ?? new Map<string, (() => void)[]>()
      m.set(type, [...(m.get(type) ?? []), fn])
      listeners.set(this, m)
    }
    fire(type: string) { for (const fn of listeners.get(this)?.get(type) ?? []) fn() }
  }
  ;(FakeCanvas.prototype as unknown as { getContext: (type: string) => object | null }).getContext = function (this: FakeCanvas, type: string) {
    if (type === 'none') return null
    const have = this.made.get(type)
    if (have) return have
    const ctx = { type }
    this.made.set(type, ctx)
    return ctx
  }
  const win = {
    performance: { now: () => clock },
    requestAnimationFrame(cb: Cb) { const id = next++; queue.push({ id, cb }); return id },
    cancelAnimationFrame(id: number) { queue = queue.filter((q) => q.id !== id) },
    HTMLCanvasElement: FakeCanvas,
  } as unknown as Window & { __census: { read: (since?: number) => unknown } }
  /** Runs one frame 16 ms after the last one: every callback queued before it starts. */
  const frame = () => {
    clock += 16
    const now = queue
    queue = []
    for (const q of now) q.cb(clock)
  }
  const frames = (n: number) => { for (let i = 0; i < n; i++) frame() }
  const at = () => clock
  const later = (ms: number) => { clock += ms }
  return { win, frame, frames, at, later, FakeCanvas }
}

describe('rAF census', () => {
  it('counts a function that asks for the next frame from inside itself as one loop', () => {
    const { win, frames } = fakeWindow()
    installCensus(win)
    const tick = () => { win.requestAnimationFrame(tick) }
    win.requestAnimationFrame(tick)
    frames(60)
    const s = summarizeRaf(win.__census.read())
    expect(s.loops).toHaveLength(1)
    expect(s.loops[0]!.calls).toBe(60)
    expect(s.loops[0]!.tag).toBe('untagged')
    expect(s.oneShots).toBe(0)
  })

  it('counts a loop that schedules a new arrow function every frame as one loop', () => {
    const { win, frames } = fakeWindow()
    installCensus(win)
    const step = (_t: number) => { win.requestAnimationFrame((t) => step(t)) }
    win.requestAnimationFrame((t) => step(t))
    frames(30)
    const s = summarizeRaf(win.__census.read())
    expect(s.loops).toHaveLength(1)
    expect(s.loops[0]!.calls).toBe(30)
  })

  it('counts two running copies of the same loop as two loops', () => {
    const { win, frames } = fakeWindow()
    installCensus(win)
    const makeLoop = () => { const tick = () => { win.requestAnimationFrame(tick) }; return tick }
    win.requestAnimationFrame(makeLoop())
    win.requestAnimationFrame(makeLoop())
    frames(10)
    expect(summarizeRaf(win.__census.read()).loops).toHaveLength(2)
  })

  it('groups callbacks by the tag the caller sets, and reports callbacks per second', () => {
    const { win, frames } = fakeWindow()
    installCensus(win)
    const cue: Cb = () => { win.requestAnimationFrame(cue) }
    cue.censusTag = 'cue'
    const motion: Cb = () => { win.requestAnimationFrame(motion) }
    motion.censusTag = 'motion'
    win.requestAnimationFrame(cue)
    win.requestAnimationFrame(motion)
    frames(62)
    const s = summarizeRaf(win.__census.read())
    expect(s.loops.map((l) => l.tag).sort()).toEqual(['cue', 'motion'])
    // 62 frames 16 ms apart: the first callback at 16 ms, the last at 992 ms
    expect(s.byTag.cue).toBeCloseTo(62 / 0.976, 0)
    expect(s.byTag.motion).toBeCloseTo(62 / 0.976, 0)
  })

  it('reads only the callbacks after a time, so an idle window after a loop stops reads 0', () => {
    const { win, frames, at, later } = fakeWindow()
    installCensus(win)
    let left = 20
    const tick = () => { if (--left > 0) win.requestAnimationFrame(tick) }
    win.requestAnimationFrame(tick)
    frames(40)
    later(100)
    const quiet = at()
    later(5000)
    const s = summarizeRaf(win.__census.read(quiet), { from: quiet, to: at() })
    expect(s.loops).toHaveLength(0)
    expect(s.perSecond).toBe(0)
  })

  it('keeps a one-off callback asked for from outside any frame out of the loops', () => {
    const { win, frame } = fakeWindow()
    installCensus(win)
    const aim = () => {}
    for (let i = 0; i < 5; i++) { win.requestAnimationFrame(aim); frame() }
    const s = summarizeRaf(win.__census.read())
    expect(s.loops).toHaveLength(0)
    expect(s.oneShots).toBe(5)
  })

  it('leaves out the checks\' own probe frames', () => {
    const { win, frames } = fakeWindow()
    installCensus(win)
    const probe: Cb = () => { win.requestAnimationFrame(probe) }
    probe.censusTag = 'probe'
    win.requestAnimationFrame(probe)
    frames(10)
    const s = summarizeRaf(win.__census.read())
    expect(s.loops).toHaveLength(0)
    expect(s.perSecond).toBe(0)
  })
})

describe('WebGL census', () => {
  it('counts each WebGL context once, leaves out 2D, and drops a lost one from the live count', () => {
    const { win, FakeCanvas } = fakeWindow()
    installCensus(win)
    const a = new FakeCanvas() as unknown as { getContext: (t: string) => object; fire: (t: string) => void }
    const b = new FakeCanvas() as unknown as { getContext: (t: string) => object; fire: (t: string) => void }
    a.getContext('webgl2')
    a.getContext('webgl2')
    a.getContext('2d')
    b.getContext('webgl')
    expect(summarizeWebgl(win.__census.read())).toEqual({ made: 2, live: 2, lost: 0 })
    a.fire('webglcontextlost')
    expect(summarizeWebgl(win.__census.read())).toEqual({ made: 2, live: 1, lost: 1 })
  })
})

describe('trace reader', () => {
  const ev = (name: string, data: object = {}, ts = 1000) => ({ name, ph: 'X', ts, dur: 10, args: { data } })
  it('counts Layout events, all Paint events, and the Paint events of one part of the page', () => {
    const events = [
      ev('Layout'), ev('Layout'), { name: 'Layout', ph: 'B', ts: 1200, args: { beginData: {} } },
      ev('Paint', { nodeId: 7, clip: [0, 0, 10, 0, 10, 10, 0, 10] }),
      ev('Paint', { nodeId: 8, clip: [0, 0, 10, 0, 10, 10, 0, 10] }),
      ev('Paint', { nodeId: 3, clip: [500, 500, 600, 500, 600, 600, 500, 600] }),
      ev('Paint', { nodeId: 3, clip: [100, 100, 140, 100, 140, 140, 100, 140] }),
      ev('UpdateLayoutTree'),
    ]
    expect(countTrace(events)).toMatchObject({ layout: 3, paint: 4 })
    expect(countTrace(events, { nodeIds: [7, 8] }).paintOn).toBe(2)
    // a part of the page that is not its own layer is found by where the paint was: here 90..150 on both axes
    expect(countTrace(events, { rect: { x: 90, y: 90, width: 60, height: 60 } }).paintOn).toBe(1)
  })

  it('counts only the events inside a time window', () => {
    const events = [ev('Layout', {}, 1000), ev('Layout', {}, 5000), ev('Paint', {}, 9000)]
    expect(countTrace(events, { from: 2000, to: 8000 })).toMatchObject({ layout: 1, paint: 0 })
  })
})

describe('snapshot diff', () => {
  const snap = (cls = 'mb', color = 'rgb(0, 0, 0)', extra: { path: string; style: Record<string, string> }[] = []) => ({
    screen: 'methane-count',
    size: '1360x840',
    html: `<div class="${cls}"><p>Count</p></div>`,
    nodes: [
      { path: `div.${cls.split(' ').join('.')}`, rect: [0, 0, 100, 50], style: { color, opacity: '1' } },
      { path: `div.${cls.split(' ').join('.')}>p:1`, rect: [0, 0, 100, 20], style: { color, opacity: '1' } },
      ...extra.map((e) => ({ ...e, rect: [0, 0, 1, 1] })),
    ],
  })

  it('finds nothing between two equal snapshots', () => {
    expect(diffSnaps(snap(), snap())).toEqual([])
  })

  it('names the element and the property of a style that changed', () => {
    const found = diffSnaps(snap(), snap('mb', 'rgb(255, 0, 0)'))
    expect(found).toContainEqual(expect.objectContaining({ kind: 'style', path: 'div.mb>p:1', prop: 'color', was: 'rgb(0, 0, 0)', now: 'rgb(255, 0, 0)' }))
  })

  it('reports an element that is new or gone', () => {
    const found = diffSnaps(snap(), snap('mb', 'rgb(0, 0, 0)', [{ path: 'div.mb>span:2', style: {} }]))
    expect(found).toContainEqual(expect.objectContaining({ kind: 'added', path: 'div.mb>span:2' }))
  })

  it('reports the root class gaining kit, unless that difference is allowed', () => {
    expect(diffSnaps(snap(), snap('mb kit')).length).toBeGreaterThan(0)
    expect(diffSnaps(snap(), snap('mb kit'), { allow: ['kit-class'] })).toEqual([])
    // the allowance covers the class only: a style change on the same build is still found
    expect(diffSnaps(snap(), snap('mb kit', 'rgb(255, 0, 0)'), { allow: ['kit-class'] }).length).toBeGreaterThan(0)
  })

  it('reports new custom properties in the root style, unless that difference is allowed', () => {
    const a = { ...snap(), html: '<div class="mb" style="--ink: #222;"><p>Count</p></div>' }
    const b = { ...snap(), html: '<div class="mb" style="--ink: #222; --t-fade: 200ms;"><p>Count</p></div>' }
    expect(diffSnaps(a, b).length).toBeGreaterThan(0)
    expect(diffSnaps(a, b, { allow: ['root-vars'] })).toEqual([])
    // a changed value of a custom property that was there before is still a finding
    const c = { ...snap(), html: '<div class="mb" style="--ink: #333; --t-fade: 200ms;"><p>Count</p></div>' }
    expect(diffSnaps(a, c, { allow: ['root-vars'] }).length).toBeGreaterThan(0)
  })
})

type Styles = Record<string, string>
interface Spec { tag?: string; cls?: string[]; inline?: Styles; css?: Styles; before?: Styles; after?: Styles; rect?: number[]; text?: string; kids?: Spec[] }

/** A made-up element: enough of the DOM for `capture`. Selectors: `tag`, `*`, `.a.b`, `[attr]`, descendants. */
class FakeEl {
  tagName: string
  classes: string[]
  attrs: Record<string, string> = {}
  children: FakeEl[]
  parent: FakeEl | null
  constructor(public spec: Spec, parent: FakeEl | null = null) {
    this.parent = parent
    this.tagName = (spec.tag ?? 'div').toUpperCase()
    this.classes = spec.cls ?? []
    if (spec.inline) this.attrs.style = Object.entries(spec.inline).map(([k, v]) => `${k}: ${v}`).join('; ')
    this.children = (spec.kids ?? []).map((k) => new FakeEl(k, this))
  }
  get classList() { return this.classes }
  get textContent(): string { return (this.spec.text ?? '') + this.children.map((c) => c.textContent).join('') }
  get style() { const inl = this.spec.inline ?? {}; return { getPropertyValue: (p: string) => inl[p] ?? '' } }
  getAttribute(n: string) { return n === 'class' ? this.classes.join(' ') : (this.attrs[n] ?? null) }
  setAttribute(n: string, v: string) { this.attrs[n] = v }
  removeAttribute(n: string) { delete this.attrs[n] }
  getBoundingClientRect() { const [x, y, width, height] = this.spec.rect ?? [0, 0, 10, 10]; return { x, y, width, height } }
  one(part: string) {
    if (part === '*') return true
    const m = part.match(/^([a-z]+)?((?:\.[\w-]+)*)(?:\[([\w-]+)\])?$/)
    if (!m) return false
    if (m[1] && m[1] !== this.tagName.toLowerCase()) return false
    if (m[3] && !(m[3] in this.attrs)) return false
    return (m[2] ?? '').split('.').filter(Boolean).every((c) => this.classes.includes(c))
  }
  matches(sel: string): boolean {
    return sel.split(',').some((alt) => {
      const parts = alt.trim().split(/\s+/)
      if (!this.one(parts.pop()!)) return false
      let at = this.parent
      for (const p of parts.reverse()) { while (at && !at.one(p)) at = at.parent; if (!at) return false; at = at.parent }
      return true
    })
  }
  all(): FakeEl[] { return this.children.flatMap((c) => [c, ...c.all()]) }
  querySelectorAll(sel: string) { return this.all().filter((e) => e.matches(sel)) }
  cloneNode() { return new FakeEl(this.spec) }
  appendChild(k: FakeEl) { this.children = [...this.children.filter((c) => c !== k), k] }
  replaceWith() { /* a canvas: none in these pages */ }
  get outerHTML(): string {
    const a = Object.entries(this.attrs).map(([k, v]) => ` ${k}="${v}"`).join('')
    return `<${this.tagName.toLowerCase()} class="${this.classes.join(' ')}"${a}>${this.spec.text ?? ''}${this.children.map((c) => c.outerHTML).join('')}</${this.tagName.toLowerCase()}>`
  }
}

type Rule = { type: number; selectorText?: string; decl?: Styles; mediaText?: string; rules?: Rule[]; name?: string; cssText?: string }
const sheetRule = (r: Rule): object => ({
  type: r.type,
  selectorText: r.selectorText,
  name: r.name,
  cssText: r.cssText,
  media: r.mediaText !== undefined ? { mediaText: r.mediaText } : undefined,
  conditionText: r.mediaText,
  style: { getPropertyValue: (p: string) => r.decl?.[p] ?? '' },
  cssRules: r.rules?.map(sheetRule),
})

type Snap = { html: string; sceneBoxes: boolean; nodes: { path: string; rect: unknown[]; near?: number; style: Record<string, string> }[] }

/** `capture` on a made-up page whose root is `spec`, with the given style rules. */
function snapOf(spec: Spec, { rules = [] as Rule[], sceneBoxes = true } = {}): Snap {
  const root = new FakeEl(spec)
  const env = {
    document: { querySelector: (sel: string) => (root.matches(sel) ? root : null), styleSheets: [{ cssRules: rules.map(sheetRule) }], createElement: (tag: string) => new FakeEl({ tag }) },
    getComputedStyle: (el: FakeEl, pseudo?: string) => {
      const s: Styles = pseudo ? (pseudo === '::before' ? el.spec.before : el.spec.after) ?? { content: 'none' } : { ...el.spec.css, ...el.spec.inline }
      return { getPropertyValue: (p: string) => s[p] ?? '' }
    },
    matchMedia: () => ({ matches: true }),
  }
  const args = { root: '.mb', props: ['color', 'width', 'right', 'transform', 'box-shadow', 'content', 'animation-name'], scene: ['.mb-overlay', '.mb-fx'], sceneBoxes }
  return capture(args as never, env as never) as unknown as Snap
}

describe('snapshot capture', () => {
  // the board as the Lewis module builds it: a hit area the scene places with an inline transform, its width from the CSS
  const board = ({ right = '362px', color = 'rgb(0, 0, 0)', width = '28px', at = 'matrix(1, 0, 0, 1, 10, 20)', rect = [10, 20, 28, 28], glow = '0 0 22px 11px', pupil = 'rgb(34, 34, 34)', inlineWidth = false } = {}): Spec => ({
    cls: ['mb'],
    rect: [0, 0, 400, 300],
    kids: [
      { cls: ['mb-overlay'], rect: [0, 0, 400, 300], kids: [
        { tag: 'button', cls: ['mb-hit', 'mb-hit-bond'], rect, inline: { transform: at, ...(inlineWidth ? { width } : {}) }, css: { color, width, right, 'animation-name': 'none' } },
      ] },
      { cls: ['mb-fx'], rect: [0, 0, 400, 300], kids: [
        { tag: 'span', cls: ['mb-halo'], rect: [5, 5, 40, 40], inline: { transform: at, width: '40px' }, css: { 'box-shadow': 'none', 'animation-name': 'none' }, after: { content: '""', width: '40px', 'box-shadow': glow, 'animation-name': 'none' } },
      ] },
      { cls: ['mb-eyes'], rect: [100, 100, 30, 10], css: { color }, before: { content: '""', color: pupil }, after: { content: '""', color: pupil } },
    ],
  })
  const changes = (a: Spec, b: Spec, opts = {}) => diffSnaps(snapOf(a, opts), snapOf(b, opts))

  it('finds nothing between two captures of the same page', () => {
    expect(changes(board(), board())).toEqual([])
  })

  it('reports a color change on an element inside a scene container', () => {
    expect(changes(board(), board({ color: 'rgb(255, 0, 0)' }))).toContainEqual(expect.objectContaining({ kind: 'style', prop: 'color', path: expect.stringContaining('mb-hit-bond') }))
  })

  it('leaves out a scene property the inline style sets, and keeps one the CSS sets', () => {
    // the scene turned the model a little: the inline transform differs, and that is not a finding
    expect(changes(board(), board({ at: 'matrix(1, 0, 0, 1, 10.1, 20)', rect: [10.1, 20, 28, 28] }))).toEqual([])
    // the hit area's CSS width 28 -> 40 px is
    const found = changes(board(), board({ width: '40px', rect: [10, 20, 40, 40] }))
    expect(found).toContainEqual(expect.objectContaining({ kind: 'style', prop: 'width', was: '28px', now: '40px' }))
    // a width the scene sets inline is left out, and so is the inset that follows from it
    expect(changes(board({ inlineWidth: true }), board({ inlineWidth: true, width: '40px', right: '332px' })).filter((f) => f.kind === 'style')).toEqual([])
    // with the width from the CSS, the inset is kept
    expect(changes(board({ right: '362px' }), board({ right: '360px' }))).toContainEqual(expect.objectContaining({ kind: 'style', prop: 'right' }))
  })

  it('compares scene boxes within 0.5 px, and leaves them out when told to (after the lift)', () => {
    expect(changes(board(), board({ rect: [10.4, 20, 28, 28] }))).toEqual([])
    expect(changes(board(), board({ rect: [11, 20, 28, 28] }))).toContainEqual(expect.objectContaining({ kind: 'box', path: expect.stringContaining('mb-hit-bond') }))
    expect(changes(board(), board({ rect: [210, 120, 28, 28] }), { sceneBoxes: false })).toEqual([])
  })

  it('records ::before and ::after when they have content, and only then', () => {
    const s = snapOf(board())
    expect(s.nodes.map((n) => n.path).filter((p: string) => p.includes('::'))).toEqual([
      expect.stringMatching(/mb-halo.*::after$/),
      expect.stringMatching(/mb-eyes::before$/),
      expect.stringMatching(/mb-eyes::after$/),
    ])
    expect(changes(board(), board({ glow: '0 0 40px 30px' }))).toContainEqual(expect.objectContaining({ kind: 'style', prop: 'box-shadow', path: expect.stringMatching(/::after$/) }))
    const pupils = changes(board(), board({ pupil: 'rgb(238, 0, 0)' }))
    expect(pupils.map((f) => f.path)).toEqual([expect.stringMatching(/mb-eyes::before$/), expect.stringMatching(/mb-eyes::after$/)])
  })

  it('takes animation names from the rules outside the reduced-motion block, and records the keyframes they name', () => {
    const rules = (name: string, body = '50% { opacity: 0.35; }'): Rule[] => [
      { type: 1, selectorText: '.mb .mb-halo::after', decl: { 'animation-name': name } },
      // a shorthand with var() leaves its longhands empty in the CSSOM: the name is read from the shorthand
      { type: 1, selectorText: '.mb .mb-eyes', decl: { animation: 'mb-float var(--t) linear infinite' } },
      { type: 7, name, cssText: `@keyframes ${name} { ${body} }` },
      { type: 7, name: 'mb-float', cssText: '@keyframes mb-float { 50% { translate: 0 4px; } }' },
      { type: 4, mediaText: '(prefers-reduced-motion: reduce)', rules: [{ type: 1, selectorText: '.mb *, .mb *::before, .mb *::after', decl: { 'animation-name': 'none' } }] },
    ]
    const s = snapOf(board(), { rules: rules('mb-halo') })
    const halo = s.nodes.find((n) => /mb-halo.*#0::after$/.test(n.path))
    expect(halo?.style['animation-name (motion on)']).toBe('mb-halo')
    expect(s.nodes.find((n) => n.path.endsWith('mb-eyes'))?.style['animation-name (motion on)']).toBe('mb-float')
    expect(s.nodes.map((n) => n.path)).toEqual(expect.arrayContaining(['@keyframes mb-halo', '@keyframes mb-float']))
    // a renamed keyframe is a finding, and so is a changed keyframe body
    const renamed = diffSnaps(s, snapOf(board(), { rules: rules('kit-halo') }))
    expect(renamed).toContainEqual(expect.objectContaining({ kind: 'style', prop: 'animation-name (motion on)', was: 'mb-halo', now: 'kit-halo' }))
    expect(renamed).toContainEqual(expect.objectContaining({ kind: 'removed', path: '@keyframes mb-halo' }))
    expect(diffSnaps(s, snapOf(board(), { rules: rules('mb-halo', '50% { opacity: 0.5; }') }))).toContainEqual(expect.objectContaining({ path: '@keyframes mb-halo' }))
  })
})

// Session.aim on a made-up page (P-SHOTS item 5b). The page's own functions run against a made-up `document`, and
// Playwright's waits move a made-up clock: a box read on an element that is not there costs the 3 s timeout
// `centerOf` gives it, as it does in Chromium, without the test waiting for it.
describe('Session.aim', () => {
  type El = { tagName: string; id: string; classList: string[]; contains: (n: unknown) => boolean }
  const el = (cls: string): El => ({ tagName: 'BUTTON', id: '', classList: [cls], contains(n) { return n === this } })
  /** `present(ms)`: whether the target is in the page at that page time. `cover`: an element on top of it. */
  function fakePage({ present = (_ms: number): boolean => true, cover = null as El | null } = {}) {
    const target = el('target')
    let clock = 0
    const calls = { evaluate: 0, scroll: 0, box: 0 }
    const here = () => present(clock)
    const doc = {
      querySelector: () => (here() ? target : null),
      elementFromPoint: () => cover ?? (here() ? target : null),
    }
    const page = {
      on() {},
      evaluate: async (fn: (arg: unknown) => unknown, arg: unknown) => {
        calls.evaluate++
        const g = globalThis as { document?: unknown }
        const before = g.document
        g.document = doc
        try { return await fn(arg) } finally { g.document = before }
      },
      waitForTimeout: async (ms: number) => { clock += ms },
      locator: () => ({
        first: () => ({
          scrollIntoViewIfNeeded: async ({ timeout }: { timeout: number }) => {
            calls.scroll++
            if (!here()) { clock += timeout; throw new Error('Timeout') }
          },
          boundingBox: async ({ timeout }: { timeout: number }) => {
            calls.box++
            if (!here()) { clock += timeout; throw new Error('Timeout') }
            return { x: 10, y: 20, width: 40, height: 30 }
          },
        }),
      }),
    }
    const s = new Session({ browser: null, ctx: null, page, cdp: null, size: { name: '390x664', width: 390, height: 664, touch: true }, reducedMotion: false } as never)
    return { s, calls, clock: () => clock }
  }

  it('a present target that the hit test reaches is aimed at its middle with one box read and one hit test', async () => {
    const { s, calls, clock } = fakePage()
    await expect(s.aim('.target')).resolves.toEqual({ x: 30, y: 35 })
    expect(calls.scroll).toBe(1)
    expect(calls.box).toBe(1)
    expect(clock()).toBe(0)
  })

  it('a missing target fails within 5 s of page time, says "missing", and never reads its box', async () => {
    const { s, calls, clock } = fakePage({ present: () => false })
    const err = await s.aim('.target').catch((e: Error) => e)
    expect(err).toBeInstanceOf(PressError)
    expect(String(err)).toMatch(/missing/)
    expect(String(err)).not.toMatch(/covered/)
    expect(clock()).toBeLessThanOrEqual(5000)
    expect(calls.box).toBe(0)
    expect(calls.scroll).toBe(0)
  })

  it('a target that arrives within the aim window (tries x 80 ms) is still found and aimed at', async () => {
    // not in the page for the first 1.6 s, then there
    const { s, clock } = fakePage({ present: (ms) => ms >= 1600 })
    await expect(s.aim('.target')).resolves.toEqual({ x: 30, y: 35 })
    expect(clock()).toBeGreaterThanOrEqual(1600)
    expect(clock()).toBeLessThan(3200)
  })

  it('a covered target fails as covered, naming what is on top, and does not say "missing"', async () => {
    const { s, calls } = fakePage({ cover: el('sheet') })
    const err = await s.aim('.target').catch((e: Error) => e)
    expect(err).toBeInstanceOf(PressError)
    expect(String(err)).toMatch(/covered/)
    expect(String(err)).toContain('button.sheet')
    expect(String(err)).not.toMatch(/missing/)
    // a present target keeps today's loop: a box read and a hit test on each of the 40 tries
    expect(calls.box).toBe(40)
  })

  it('a target that leaves the page during the aim fails as missing without waiting out a box read per try', async () => {
    // there for the first try (behind a cover, so it misses), gone after that
    const { s, calls, clock } = fakePage({ present: (ms) => ms < 80, cover: el('sheet') })
    const err = await s.aim('.target').catch((e: Error) => e)
    expect(String(err)).toMatch(/missing/)
    expect(calls.box).toBeLessThanOrEqual(2)
    expect(clock()).toBeLessThanOrEqual(10_000)
  })
})
