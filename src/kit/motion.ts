// The motion kit: springs and tweens on one shared ticker, `busy`, the motion tier (full, lite, still)
// with the ?fx= reader and the frame-sample decision, the switch's wind-down, the HUD, and throttleFeel.
// Plan: platform.md §2.2 (the motion kit table, "The tier decision") and DESIGN-SPEC §2.4, §4.10, §6.4,
// §7.7. Every motion is timed from the clock the caller gives (performance.now() in the browser), never
// from frame counts, so a duration holds on a slow renderer. Everything that touches the page goes
// through `MotionEnv`, so tests/kit-motion.test.ts runs it on a fake clock.
import { motion as tokens } from '../theme/tokens'

// ---------------------------------------------------------------------------------------------
// curves

/** A CSS `cubic-bezier(x1, y1, x2, y2)` as a function of progress 0..1, solved the way browsers do. */
export function bezier(x1: number, y1: number, x2: number, y2: number): (p: number) => number {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const x = (s: number) => ((ax * s + bx) * s + cx) * s
  const dx = (s: number) => (3 * ax * s + 2 * bx) * s + cx
  const y = (s: number) => ((ay * s + by) * s + cy) * s
  return (p: number) => {
    if (p <= 0) return 0
    if (p >= 1) return 1
    let s = p
    for (let i = 0; i < 8; i++) {
      const err = x(s) - p
      if (Math.abs(err) < 1e-7) return y(s)
      const d = dx(s)
      if (Math.abs(d) < 1e-6) break
      s -= err / d
    }
    let lo = 0
    let hi = 1
    s = p
    for (let i = 0; i < 40; i++) {
      if (x(s) < p) lo = s
      else hi = s
      s = (lo + hi) / 2
    }
    return y(s)
  }
}

/** Reads `cubic-bezier(a, b, c, d)` (a `motion.ease` value) into a curve function. */
export function curveOf(css: string): (p: number) => number {
  const m = /^cubic-bezier\(([^)]*)\)$/.exec(css.trim())
  if (!m) throw new Error(`not a cubic-bezier: ${css}`)
  const n = (m[1] ?? '').split(',').map(Number)
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) throw new Error(`not a cubic-bezier: ${css}`)
  return bezier(n[0]!, n[1]!, n[2]!, n[3]!)
}

export const linear = (p: number) => Math.min(1, Math.max(0, p))

// ---------------------------------------------------------------------------------------------
// springs (mass 1)

export type SpringParams = { k: number; c: number }

/** The damping ratio c / (2 √k) of a spring of mass 1. */
export function dampingRatio(s: SpringParams): number {
  return s.c / (2 * Math.sqrt(s.k))
}

/** The first overshoot, as a share of the distance, from k and c (0 when the ratio is 1 or more). */
export function overshoot(s: SpringParams): number {
  const z = dampingRatio(s)
  return z >= 1 ? 0 : Math.exp((-z * Math.PI) / Math.sqrt(1 - z * z))
}

/**
 * Seconds until the spring stays within `tol` (2% by default) of its target, from rest at distance 1.
 * Below a ratio of 1 this is the envelope e^(−ζω t) reaching `tol`; at 1 or more it is the first time
 * the exact motion gets inside `tol`, found by bisection (the motion only falls from there).
 */
export function settleTime(s: SpringParams, tol = 0.02): number {
  const z = dampingRatio(s)
  const w = Math.sqrt(s.k)
  if (z < 1) return -Math.log(tol) / (z * w)
  const at = (t: number) => Math.abs(springStep(s, 1, 0, t).x)
  let hi = 0.01
  while (at(hi) > tol) hi *= 2
  let lo = 0
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (at(mid) > tol) lo = mid
    else hi = mid
  }
  return hi
}

/**
 * One exact step of the spring x'' = −k x − c x' over `dt` seconds, where x is the offset from the
 * target. Exact for any dt, so a long frame on a slow phone lands where a run of short frames would.
 */
export function springStep(s: SpringParams, x0: number, v0: number, dt: number): { x: number; v: number } {
  const w = Math.sqrt(s.k)
  const z = s.c / (2 * w)
  if (Math.abs(z - 1) < 1e-6) {
    const e = Math.exp(-w * dt)
    const b = v0 + w * x0
    return { x: (x0 + b * dt) * e, v: (b - w * (x0 + b * dt)) * e }
  }
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z)
    const a = z * w
    const e = Math.exp(-a * dt)
    const cos = Math.cos(wd * dt)
    const sin = Math.sin(wd * dt)
    const B = (v0 + a * x0) / wd
    const x = e * (x0 * cos + B * sin)
    const v = e * (-a * (x0 * cos + B * sin) + (-x0 * wd * sin + B * wd * cos))
    return { x, v }
  }
  const r = w * Math.sqrt(z * z - 1)
  const r1 = -z * w + r
  const r2 = -z * w - r
  const c2 = (v0 - r1 * x0) / (r2 - r1)
  const c1 = x0 - c2
  const e1 = Math.exp(r1 * dt)
  const e2 = Math.exp(r2 * dt)
  return { x: c1 * e1 + c2 * e2, v: c1 * r1 * e1 + c2 * r2 * e2 }
}

// ---------------------------------------------------------------------------------------------
// the tier

export type Tier = 'full' | 'lite' | 'still'
export type FxState = { tier: Tier; provisional: boolean; hud: boolean }

/** Frame intervals over this p75 (ms) make a provisional full visit lite (DS §6.4). */
export const SLOW_P75_MS = 22
/** Ticked time (ms) the frame sample needs before the tier is decided ("The tier decision", step 2). */
export const SAMPLE_WINDOW_MS = 3000

/** What `?fx=` says: a pinned tier, the HUD, or neither. Values may be comma-separated (`?fx=lite,hud`). */
export function readFx(search: string): { pin: Tier | null; hud: boolean } {
  const out: { pin: Tier | null; hud: boolean } = { pin: null, hud: false }
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  for (const raw of params.getAll('fx'))
    for (const word of raw.split(',').map((w) => w.trim().toLowerCase())) {
      if (word === 'full' || word === 'lite' || word === 'still') out.pin = word
      else if (word === 'hud') out.hud = true
    }
  return out
}

/**
 * The tier at mount (step 1): a `?fx=` pin wins, then reduced motion gives `still`, then the hardware
 * hint gives `lite` (only when the browser reports both numbers), all final. Otherwise `full`, provisional.
 */
export function tierAtMount(input: { search?: string; reducedMotion?: boolean; hardwareConcurrency?: number; deviceMemory?: number }): FxState {
  const fx = readFx(input.search ?? '')
  if (fx.pin) return { tier: fx.pin, provisional: false, hud: fx.hud }
  if (input.reducedMotion) return { tier: 'still', provisional: false, hud: fx.hud }
  const cores = input.hardwareConcurrency
  const memory = input.deviceMemory
  if (typeof cores === 'number' && typeof memory === 'number' && cores <= 4 && memory <= 3) return { tier: 'lite', provisional: false, hud: fx.hud }
  return { tier: 'full', provisional: true, hud: fx.hud }
}

/** The q-quantile (0..1) of a list, by the nearest-rank rule. */
export function quantile(values: readonly number[], q: number): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const rank = Math.min(sorted.length, Math.max(1, Math.ceil(q * sorted.length)))
  return sorted[rank - 1] ?? 0
}

// ---------------------------------------------------------------------------------------------
// haptics

/** Passes one haptic per `gapMs` and drops any later one inside the gap (DS §4.10: one per 100 ms). */
export function throttleFeel<K extends string>(onFeel: (kind: K) => void, gapMs = 100, now: () => number = () => performance.now()): (kind: K) => void {
  let last = -Infinity
  return (kind: K) => {
    const t = now()
    if (t - last < gapMs) return
    last = t
    onFeel(kind)
  }
}

// ---------------------------------------------------------------------------------------------
// the page, as the kit needs it

/** One element the wind-down reads and animates. The browser's elements fit it. */
export type IdleEl = {
  animate?: (frames: Keyframe[], options: KeyframeAnimationOptions) => unknown
  getAnimations?: () => { effect: { getComputedTiming(): { currentIteration?: number | null }; updateTiming(t: { iterations: number }): void } | null; finished: Promise<unknown> }[]
  setAttribute?: (name: string, value: string) => void
  removeAttribute?: (name: string) => void
}

export type MotionEnv = {
  now(): number
  raf(cb: (t: number) => void): unknown
  /** The module root that carries `fx-full`, `fx-lite` or `fx-still`. */
  root?: { classList: { add(c: string): void; remove(...c: string[]): void } }
  /** The idle pieces the switch to lite winds down (step 4); read on the decision frame. */
  idle?: () => { bobs: IdleEl[]; glows: IdleEl[]; bubbles: IdleEl[] }
  /** The bob's current vertical offset in px and the glow's opacity, from getComputedStyle. */
  readBob?: (el: IdleEl) => number
  readGlow?: (el: IdleEl) => number
}

/** The rest values the wind-down eases to (DS §4.11 Lite: bob off, glow steady at 0.7). */
export const REST = { bob: 0, glow: 0.7 }

/** The browser's env: performance.now, requestAnimationFrame, and the module root's idle pieces by selector. */
export function browserEnv(root: HTMLElement, selectors: { bob: string; glow: string; bubble: string } = { bob: '[data-bob]', glow: '[data-glow]', bubble: '[data-bubble]' }): MotionEnv {
  const all = (sel: string) => Array.from(root.querySelectorAll<HTMLElement>(sel)) as unknown as IdleEl[]
  return {
    now: () => performance.now(),
    raf: (cb) => requestAnimationFrame(cb),
    root,
    idle: () => ({ bobs: all(selectors.bob), glows: all(selectors.glow), bubbles: all(selectors.bubble) }),
    readBob: (el) => {
      const t = getComputedStyle(el as unknown as Element)
      const translate = t.translate && t.translate !== 'none' ? t.translate.split(/\s+/) : null
      if (translate && translate[1]) return parseFloat(translate[1])
      if (t.transform && t.transform !== 'none') return new DOMMatrixReadOnly(t.transform).m42
      return 0
    },
    readGlow: (el) => parseFloat(getComputedStyle(el as unknown as Element).opacity) || 0,
  }
}

// ---------------------------------------------------------------------------------------------
// the shared ticker

/** A job runs once per frame with the frame's time; it returns false when it has finished. */
export type Job = (now: number, dt: number) => boolean

/** A tween or a spring started on the ticker. */
export type Run = { stop(): void; readonly running: boolean; readonly done: Promise<void> }

export type SpringRun = Run & { retarget(to: number): void; readonly value: number }

export type Motion = ReturnType<typeof createMotion>

/**
 * The shared ticker and the tier for one module mount. One rAF loop, tagged `motion` for the census,
 * that schedules a frame only while a job runs and starts again on the next start.
 */
export function createMotion(env: MotionEnv, start: { search?: string; reducedMotion?: boolean; hardwareConcurrency?: number; deviceMemory?: number } = {}) {
  const fx: FxState = tierAtMount(start)
  const jobs = new Set<Job>()
  const holds = new Set<() => number>()
  let scheduled = false
  let lastFrame: number | null = null
  let sampling = false
  let sampled = 0
  const intervals: number[] = []
  let decidedAt: number | null = null
  const listeners = new Set<(fx: FxState) => void>()

  const setRootClass = (tier: Tier) => {
    if (!env.root) return
    env.root.classList.remove('fx-full', 'fx-lite', 'fx-still')
    env.root.classList.add(`fx-${tier}`)
  }
  setRootClass(fx.tier)

  function windDown() {
    // Step 4 and gate n8: one read pass, then the writes, all in this one frame. Every read comes before
    // the class flip, because a read after it (getComputedTiming included) makes the browser apply
    // fx-lite at once, which cancels the CSS loops of every bubble not marked yet (review MA1).
    const idle = env.idle?.() ?? { bobs: [], glows: [], bubbles: [] }
    const bobs = idle.bobs.map((el) => ({ el, from: env.readBob?.(el) ?? 0 }))
    const glows = idle.glows.map((el) => ({ el, from: env.readGlow?.(el) ?? REST.glow }))
    const passes = idle.bubbles
      .map((el) => ({ el, anims: (el.getAnimations?.() ?? []).map((a) => ({ a, iteration: a.effect?.getComputedTiming().currentIteration ?? 0 })) }))
      .filter((p) => p.anims.length > 0)
    // writes: mark the bubbles first, so the fx-lite bubble rule skips them, then flip, then the one-offs
    for (const p of passes) p.el.setAttribute?.('data-finishing', '')
    setRootClass('lite')
    for (const p of passes) {
      for (const { a, iteration } of p.anims) a.effect?.updateTiming({ iterations: iteration + 1 })
      const unmark = () => p.el.removeAttribute?.('data-finishing')
      Promise.all(p.anims.map(({ a }) => a.finished)).then(unmark, unmark)
    }
    const timing: KeyframeAnimationOptions = { duration: tokens.t.fade, easing: tokens.ease.ease, fill: 'none' }
    for (const b of bobs) b.el.animate?.([{ translate: `0 ${b.from}px` }, { translate: `0 ${REST.bob}px` }], timing)
    for (const g of glows) g.el.animate?.([{ opacity: g.from }, { opacity: REST.glow }], timing)
  }

  /** Step 3: the decision lands once the window is closed and no shot runs at this frame. */
  function maybeDecide(now: number) {
    if (!fx.provisional || sampled < SAMPLE_WINDOW_MS) return
    for (const until of holds) if (until() > now) return
    fx.provisional = false
    decidedAt = now
    if (quantile(intervals, 0.75) > SLOW_P75_MS) {
      fx.tier = 'lite'
      windDown()
    }
    for (const l of listeners) l({ ...fx })
  }

  const frame = (t: number) => {
    scheduled = false
    const now = env.now()
    void t
    const dt = lastFrame === null ? 0 : now - lastFrame
    // a frame right after the ticker slept spans the sleep, so it is never sampled
    if (lastFrame !== null && fx.provisional && sampling) {
      intervals.push(dt)
      sampled += dt
    }
    maybeDecide(now)
    for (const job of [...jobs]) if (!job(now, dt)) jobs.delete(job)
    if (jobs.size > 0) {
      lastFrame = now
      schedule()
    } else lastFrame = null
  }
  ;(frame as unknown as { censusTag: string }).censusTag = 'motion'

  function schedule() {
    if (scheduled) return
    scheduled = true
    env.raf(frame)
  }

  /** Runs `job` every frame from the next one until it returns false. */
  function add(job: Job): () => void {
    jobs.add(job)
    schedule()
    return () => {
      jobs.delete(job)
    }
  }

  function makeRun(stopJob: () => void): { run: Run; finish: () => void } {
    let running = true
    let resolve!: () => void
    const done = new Promise<void>((r) => (resolve = r))
    const finish = () => {
      if (!running) return
      running = false
      resolve()
    }
    return {
      run: {
        stop() {
          stopJob()
          finish()
        },
        get running() {
          return running
        },
        done,
      },
      finish,
    }
  }

  /** A value from `from` to `to` over `ms` on a curve (a `motion.ease` value or a function). */
  function tween(ms: number, curve: string | ((p: number) => number), onUpdate: (p: number) => void): Run {
    const f = typeof curve === 'string' ? curveOf(curve) : curve
    // timed from the clock at the start call, never from frames, so a slow renderer ends it on time
    const t0 = env.now()
    let finish: () => void = () => {}
    const remove = add((now) => {
      const p = ms <= 0 ? 1 : Math.min(1, (now - t0) / ms)
      onUpdate(f(p))
      if (p >= 1) {
        finish()
        return false
      }
      return true
    })
    const made = makeRun(remove)
    finish = made.finish
    return made.run
  }

  /** A spring from `from` toward `to`; `retarget` changes the target mid-flight and keeps the speed. */
  function spring(params: SpringParams, from: number, to: number, onUpdate: (x: number) => void, opts: { v0?: number; restPos?: number; restVel?: number } = {}): SpringRun {
    let target = to
    let x = from - to
    let v = opts.v0 ?? 0
    const restPos = opts.restPos ?? 0.01
    const restVel = opts.restVel ?? 0.05
    let finish: () => void = () => {}
    // stepped from its own last time, starting at the start call, so the first frame moves it too
    let last = env.now()
    const job: Job = (now) => {
      const step = springStep(params, x, v, Math.max(0, now - last) / 1000)
      last = now
      x = step.x
      v = step.v
      if (Math.abs(x) < restPos && Math.abs(v) < restVel) {
        x = 0
        v = 0
        onUpdate(target)
        finish()
        return false
      }
      onUpdate(target + x)
      return true
    }
    const remove = add(job)
    const made = makeRun(remove)
    finish = made.finish
    const run = made.run as SpringRun
    Object.defineProperty(run, 'value', { get: () => target + x })
    run.retarget = (next: number) => {
      x += target - next
      target = next
      if (!made.run.running) return
      jobs.add(job)
      schedule()
    }
    return run
  }

  return {
    /** `{ tier, provisional, hud }` as `__mo.fx()` reports it. */
    fx: (): FxState => ({ ...fx }),
    /** True while anything on the ticker moves or a shot holds. */
    busy: (): boolean => jobs.size > 0 || [...holds].some((until) => until() > env.now()),
    add,
    tween,
    spring,
    /** Starts the frame sample (a shot's A beat, or the first carry); later calls do nothing. */
    beginSample() {
      if (fx.provisional) sampling = true
    },
    /** Holds the decision until `until()` is past (a shot holds it to the end of its D). Returns the release. */
    hold(until: () => number): () => void {
      holds.add(until)
      return () => {
        holds.delete(until)
      }
    },
    /** Called when the decision lands, with the state after it. */
    onDecide(l: (fx: FxState) => void): () => void {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    /** For the HUD and the tests: the sample so far and when the decision landed. */
    sample: () => ({ sampling, sampledMs: sampled, intervals: [...intervals], decidedAt }),
    /** Whether a frame is asked for. */
    scheduled: () => scheduled,
  }
}

// ---------------------------------------------------------------------------------------------
// the HUD (DS §7.7, plan platform.md §9.3)

export type HudStats = { innerHeight: number; dpr: number; tier: Tier; provisional: boolean; p95: number; dropped: number; insets: { top: number; right: number; bottom: number; left: number } }

/** Frames longer than this many 60 Hz frames count the extra ones as dropped. */
const FRAME_MS = 1000 / 60

/**
 * p95 of the rAF intervals in the last `windowMs` (10 s) and the frames dropped in them: each interval
 * counts round(interval / 16.7) − 1 dropped frames.
 */
export function frameStats(samples: readonly { at: number; dt: number }[], now: number, windowMs = 10_000): { p95: number; dropped: number } {
  const recent = samples.filter((s) => now - s.at <= windowMs).map((s) => s.dt)
  return { p95: quantile(recent, 0.95), dropped: recent.reduce((n, dt) => n + Math.max(0, Math.round(dt / FRAME_MS) - 1), 0) }
}

export function hudText(s: HudStats): string {
  const i = s.insets
  return [
    `innerHeight ${s.innerHeight}`,
    `dpr ${s.dpr}`,
    `tier ${s.tier}${s.provisional ? ' (provisional)' : ''}`,
    `p95 ${s.p95.toFixed(1)} ms (10 s)`,
    `dropped ${s.dropped}`,
    `safe area ${i.top} ${i.right} ${i.bottom} ${i.left}`,
  ].join('\n')
}

/**
 * The HUD overlay for `?fx=hud`: its own rAF loop (tag `hud`) measures every frame while it is shown,
 * and the text is rewritten twice a second. `insets` reads the module's safe-area probe.
 */
export function showHud(host: HTMLElement, m: Motion, insets: () => HudStats['insets']): () => void {
  const box = host.ownerDocument.createElement('pre')
  box.className = 'kit-hud'
  box.setAttribute('aria-hidden', 'true')
  box.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99;margin:0;padding:6px 8px;border-radius:8px;font:11px/1.35 ui-monospace,monospace;background:var(--ink);color:var(--paper);opacity:0.85;pointer-events:none'
  host.appendChild(box)
  const samples: { at: number; dt: number }[] = []
  let last: number | null = null
  let wrote = 0
  let alive = true
  const loop = (t: number) => {
    if (!alive) return
    if (last !== null) samples.push({ at: t, dt: t - last })
    while (samples.length && t - (samples[0]?.at ?? t) > 10_000) samples.shift()
    last = t
    if (t - wrote > 500) {
      wrote = t
      const f = m.fx()
      const s = frameStats(samples, t)
      box.textContent = hudText({ innerHeight: window.innerHeight, dpr: window.devicePixelRatio, tier: f.tier, provisional: f.provisional, p95: s.p95, dropped: s.dropped, insets: insets() })
    }
    requestAnimationFrame(loop)
  }
  ;(loop as unknown as { censusTag: string }).censusTag = 'hud'
  requestAnimationFrame(loop)
  return () => {
    alive = false
    box.remove()
  }
}
