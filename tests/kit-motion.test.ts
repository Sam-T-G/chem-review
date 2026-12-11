// The motion kit's pure parts on a fake clock (plan platform.md §9.1 `tests/kit-motion.test.ts` row):
// the motion tokens key by key against their Lewis sources, cssVars(), the springs, the shared ticker,
// the tier sequence and the switch's wind-down ("The tier decision", gates M3 and R2-M1), throttleFeel,
// the shot beats, skip and cut sets (gates M4, R2-M3, m4), the spark pool and the Greek glyphs.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { FREDOKA_600, FREDOKA_FACE, GREEK, greekAdvance, greekGlyph, greekPath, greekSvg, NUNITO, orbHtml, orbSpoken } from '../src/kit/greek'
import {
  createMotion,
  curveOf,
  dampingRatio,
  frameStats,
  overshoot,
  quantile,
  readFx,
  REST,
  settleTime,
  springStep,
  throttleFeel,
  tierAtMount,
  type IdleEl,
  type MotionEnv,
} from '../src/kit/motion'
import { applyCuts, beatProblems, createShots, pushInAt, SHOT, shotCap, spotlightAt, type BeatTable, type ShotSpec } from '../src/kit/shot'
import { createSparks, planSparks, SPARK, sparkCount } from '../src/kit/sparks-dom'
import * as tokens from '../src/theme/tokens'
import { color, cssVars, motion } from '../src/theme/tokens'

const ROOT = join(__dirname, '..')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')

/** A fake page clock: `frame(ms)` moves the time on and runs the frames asked for; `idle(ms)` moves it with none. */
function fakeClock(extra: Partial<MotionEnv> = {}) {
  let time = 1000
  let queue: ((t: number) => void)[] = []
  let frames = 0
  const env: MotionEnv = { now: () => time, raf: (cb) => queue.push(cb), ...extra }
  return {
    env,
    now: () => time,
    frameNo: () => frames,
    pending: () => queue.length,
    idle(ms: number) {
      time += ms
    },
    frame(ms: number) {
      time += ms
      frames++
      const q = queue
      queue = []
      for (const cb of q) cb(time)
    },
  }
}

const SHOT_FULL: BeatTable = { A: 0, B: 400, C: 1200, D: 1800, end: 2400 }
const spec = (over: Partial<ShotSpec> = {}): ShotSpec => ({ name: 'H7', version: 'full', cuts: 'none', beats: SHOT_FULL, ...over })

// ---------------------------------------------------------------------------------------------

describe('motion tokens against their Lewis sources', () => {
  // K2 moved Lewis's shared rules into the kit, keeping every value: the :root curves, the text-piece
  // stagger, mb-no and mb-confetti now sit in kit.css, the leaving and sliding text in painter.ts, and the
  // next button's squash in celebrate.ts. Each value is read from the file that holds it now.
  const styles = read('src/modules/lewis/styles.css')
  const kit = read('src/kit/kit.css')
  const painter = read('src/kit/painter.ts')
  const celebrate = read('src/kit/celebrate.ts')
  const scene = read('src/modules/lewis/scene.ts')
  const fx = read('src/kit/fx.ts')
  /** The 1-based line of the first match, so a failure names where Lewis has the value. */
  const lineOf = (text: string, needle: string | RegExp) => {
    const lines = text.split('\n')
    const i = lines.findIndex((l) => (typeof needle === 'string' ? l.includes(needle) : needle.test(l)))
    return i + 1
  }
  /** `0.4s` and `30ms` from CSS, a bare `260` (ms) from a WAAPI call, `0.09` (s) from scene.ts. */
  const ms = (s: string) => Math.round(parseFloat(s) * (s.endsWith('ms') ? 1 : s.endsWith('s') || s.includes('.') ? 1000 : 1))

  it('ease and spring equal the Lewis --ease and --spring curves (kit.css)', () => {
    expect(lineOf(kit, `--ease: ${motion.ease.ease};`)).toBeGreaterThan(0)
    expect(lineOf(kit, `--spring: ${motion.ease.spring};`)).toBeGreaterThan(0)
  })
  it('fall equals the falling half of mb-confetti (kit.css)', () => {
    const at = lineOf(kit, /^\s*42% \{.*animation-timing-function: cubic-bezier\(0\.5, 0, 0\.9, 0\.5\)/)
    expect(at).toBeGreaterThan(lineOf(kit, '@keyframes mb-confetti'))
    expect(motion.ease.fall).toBe('cubic-bezier(0.5, 0, 0.9, 0.5)')
  })
  it('ripple is the CSS form of the cubic ease-out in fx.ts Ripples, within 0.005 everywhere', () => {
    expect(lineOf(fx, 'const out = 1 - (1 - k) ** 3')).toBeGreaterThan(0)
    const f = curveOf(motion.ease.ripple)
    let worst = 0
    for (let i = 0; i <= 200; i++) {
      const k = i / 200
      worst = Math.max(worst, Math.abs(f(k) - (1 - (1 - k) ** 3)))
    }
    expect(worst).toBeLessThan(0.005)
  })
  it('bouncy equals the squash spring in scene.ts', () => {
    const m = /squashV \+= \(-(\d+) \* view\.squash - (\d+) \* view\.squashV\)/.exec(scene)
    expect(m).not.toBeNull()
    expect({ k: Number(m![1]), c: Number(m![2]) }).toEqual(motion.spring.bouncy)
  })
  it('each duration and stagger that names a Lewis value equals it', () => {
    const found = (text: string, re: RegExp) => {
      const m = re.exec(text)
      expect(m, String(re)).not.toBeNull()
      return ms(m![1]!)
    }
    // press: the 0.12s scale of the aim points (the lip press itself is a 0.1s translate, styles.css:184)
    expect(found(styles, /\.mb-aim \{[^}]*scale (0\.12s)/)).toBe(motion.t.press)
    // fade: the leaving text, mb-deflate 0.2s (painter.ts)
    expect(found(painter, /animation:mb-deflate (0\.2s)/)).toBe(motion.t.fade)
    // slide: text that stayed slides, duration 260 on --ease (painter.ts)
    expect(found(painter, /duration: (260), delay: wait, easing: 'cubic-bezier\(0\.2, 0\.7, 0\.2, 1\)'/) ).toBe(motion.t.slide)
    // pop: mb-tick 0.36s on a counter tile (kit.css since the MO rethink R1 moved the counter tiles; was styles.css)
    expect(found(kit, /\.mb-tile-v b \{[^}]*mb-tick (0\.36s)/)).toBe(motion.t.pop)
    // enter: mb-inflate 0.4s on the selected-atom card, and mb-no 0.4s
    expect(found(styles, /mb-inflate (0\.4s) var\(--spring\)/)).toBe(motion.t.enter)
    expect(found(styles, /mb-no (0\.4s) var\(--ease\)/)).toBe(motion.t.enter)
    // celebrate: the next button's squash, duration 520 (celebrate.ts)
    expect(found(celebrate, /\{ duration: (520), easing: 'ease-out' \}/)).toBe(motion.t.celebrate)
    // confetti: mb-confetti 1.3s (kit.css)
    expect(found(kit, /animation: mb-confetti (1\.3s) linear/)).toBe(motion.t.confetti)
    // st.text: --i * 30ms between text pieces (kit.css)
    expect(found(kit, /var\(--i, 0\) \* (30ms)/)).toBe(motion.st.text)
    // st.cheer: atoms hop 0.09 s apart (scene.ts cheer)
    expect(found(scene, /this\.time \+ (0\.09) \* i\+\+/)).toBe(motion.st.cheer)
    // pivot: the lift between the flat drawing and the 3D shape moves at 1 / 1.25 per second (scene.ts), so it
    // takes 1.25 s; the MO board's turn between its two views takes that time (plan/rethink/DIRECTION.md §4 M1)
    expect(found(scene, /const speed = this\.reduced \? 100 : 1 \/ (1\.25)$/m)).toBe(motion.t.pivot)
  })
  it('the distances and scales that name a Lewis value equal it', () => {
    // mb-hop and the tab switch's press are in kit.css since the MO rethink R1 (were styles.css)
    expect(kit).toMatch(/@keyframes mb-hop \{[^\n]*translate: 0 -6px/)
    expect(motion.px.hop).toBe(6)
    const no = /@keyframes mb-no \{ 0% \{ translate: 0 0; \} 20% \{ translate: (-?\d+)px 0; \} 45% \{ translate: (-?\d+)px 0; \} 70% \{ translate: (-?\d+)px 0; \} 100% \{ translate: 0 0; \} \}/.exec(kit)
    expect(no).not.toBeNull()
    expect([Number(no![1]), Number(no![2]), Number(no![3]), 0]).toEqual([...motion.px.shake])
    expect(kit).toMatch(/\.mb-modes button:active, \.kit \.mb-views button:active \{ scale: 0\.94; \}/)
    expect(motion.scale.press).toBe(0.94)
  })
  it('lists the keys that have no Lewis value, so a new key cannot slip in unchecked', () => {
    // move and nudge are new (DS §2.4, gate m10). quick, item, fly and count come from the MO plan
    // (critique-motion.md, board-and-sim.md §3.2), not from Lewis: Lewis has no 180, 60, 80 or 150 ms value.
    const checked = { t: ['press', 'fade', 'slide', 'pop', 'enter', 'celebrate', 'pivot', 'confetti'], st: ['text', 'cheer'] }
    const noLewis = { t: ['quick', 'nudge', 'move'], st: ['item', 'fly', 'count'] }
    expect(Object.keys(motion.t).sort()).toEqual([...checked.t, ...noLewis.t].sort())
    expect(Object.keys(motion.st).sort()).toEqual([...checked.st, ...noLewis.st].sort())
    expect(Object.keys(motion.ease).sort()).toEqual(['ease', 'fall', 'move', 'ripple', 'spring'])
    expect(Object.keys(motion.spring).sort()).toEqual(['bouncy', 'carry', 'snap', 'soft'])
  })
  it('keeps DESIGN-SPEC §2.4 values as written', () => {
    // pivot is not a DESIGN-SPEC §2.4 key: the MO rethink added it (plan/rethink/DIRECTION.md §4 M1 and §5, approved
    // by Sam 2026-12-09, "Tilt + turn (Recommended)"); the other ten are §2.4's as written
    expect(motion.t).toEqual({ press: 120, quick: 180, fade: 200, nudge: 240, slide: 260, pop: 360, enter: 400, celebrate: 520, move: 600, pivot: 1250, confetti: 1300 })
    expect(motion.st).toEqual({ text: 30, item: 60, fly: 80, cheer: 90, count: 150 })
    expect(motion.ease.move).toBe('cubic-bezier(0.65, 0, 0.35, 1)')
    expect(motion.ease.ripple).toBe('cubic-bezier(0.33, 1, 0.68, 1)')
    expect(motion.spring).toEqual({ carry: { k: 600, c: 49 }, snap: { k: 420, c: 24 }, bouncy: { k: 190, c: 14 }, soft: { k: 90, c: 15 } })
    expect(motion.scale.pushIn).toBe(1.06)
  })
})

describe('cssVars and the phase colors', () => {
  const vars = cssVars()
  it('writes --t-*, --ease-* and --st-* for every motion key, and the six --phase-* colors', () => {
    for (const [k, v] of Object.entries(motion.t)) expect(vars[`--t-${k}`]).toBe(`${v}ms`)
    for (const [k, v] of Object.entries(motion.st)) expect(vars[`--st-${k}`]).toBe(`${v}ms`)
    for (const [k, v] of Object.entries(motion.ease)) expect(vars[`--ease-${k}`]).toBe(v)
    expect(Object.keys(vars).filter((k) => k.startsWith('--phase-')).sort()).toEqual(['--phase-minus', '--phase-minus-deep', '--phase-minus-soft', '--phase-plus', '--phase-plus-deep', '--phase-plus-soft'])
    expect(vars['--phase-plus']).toBe('#a8329a')
    expect(vars['--phase-minus-deep']).toBe('#6e420c')
  })
  it("leaves Lewis's --ease and --spring alone; --ease-ease carries the same curve", () => {
    expect(vars['--ease']).toBeUndefined()
    expect(vars['--spring']).toBeUndefined()
    expect(read('src/kit/kit.css')).toContain(`--ease: ${vars['--ease-ease']};`)
  })
  it('has exactly six phase colors and no provisional flag: they are the pick of D-0048 (was PHASE_PROVISIONAL, D-0039)', () => {
    expect(Object.keys(color).filter((k) => k.startsWith('phase')).sort()).toEqual(['phaseMinus', 'phaseMinusDeep', 'phaseMinusSoft', 'phasePlus', 'phasePlusDeep', 'phasePlusSoft'])
    expect(Object.keys(tokens)).not.toContain('PHASE_PROVISIONAL')
  })
  it('no Lewis rule reads a new custom property', () => {
    // kit.css and painter.ts hold the Lewis rules K2 moved, so they are read as well
    const lewis = [...['styles.css', 'ui.ts', 'scene.ts', 'LewisModule.tsx'].map((f) => `src/modules/lewis/${f}`), 'src/kit/kit.css', 'src/kit/painter.ts']
      .map(read)
      .join('\n')
    expect(lewis).not.toMatch(/var\(--(t|st|ease|phase)-/)
  })
})

describe('springs', () => {
  const expected = { carry: [1.0, 0.24], snap: [0.59, 0.33], bouncy: [0.51, 0.57], soft: [0.79, 0.53] } as const
  for (const [name, [ratio, settle]] of Object.entries(expected)) {
    const s = motion.spring[name as keyof typeof expected]
    it(`${name}: damping ratio ${ratio} from k and c, settles in about ${settle} s`, () => {
      expect(dampingRatio(s)).toBeCloseTo(ratio, 2)
      expect(Math.abs(settleTime(s) - settle)).toBeLessThan(0.02)
    })
  }
  it('overshoot from k and c: carry none, snap about 10%, bouncy about 16%, soft about 2%', () => {
    expect(overshoot(motion.spring.carry)).toBe(0)
    expect(overshoot(motion.spring.snap)).toBeCloseTo(0.1, 2)
    expect(overshoot(motion.spring.bouncy)).toBeCloseTo(0.16, 2)
    expect(overshoot(motion.spring.soft)).toBeCloseTo(0.02, 2)
  })
  it('one long step lands where many short steps do (time-based, not frame-based)', () => {
    for (const s of Object.values(motion.spring)) {
      const long = springStep(s, 1, 0, 0.1)
      let x = 1
      let v = 0
      for (let i = 0; i < 10; i++) ({ x, v } = springStep(s, x, v, 0.01))
      expect(long.x).toBeCloseTo(x, 9)
      expect(long.v).toBeCloseTo(v, 9)
    }
  })
  it('a spring on the ticker settles at its target in about its settle time on 33 ms frames', () => {
    const c = fakeClock()
    const m = createMotion(c.env)
    let x = 0
    const run = m.spring(motion.spring.snap, 0, 100, (v) => (x = v))
    let elapsed = 0
    while (run.running && elapsed < 2000) {
      c.frame(33)
      elapsed += 33
    }
    expect(x).toBe(100)
    expect(elapsed).toBeLessThan(1000)
  })
})

describe('the shared ticker', () => {
  it('stops asking for frames once nothing moves, and starts again on the next start', () => {
    const c = fakeClock()
    const m = createMotion(c.env)
    expect(c.pending()).toBe(0)
    m.tween(100, motion.ease.ease, () => {})
    expect(c.pending()).toBe(1)
    expect(m.busy()).toBe(true)
    for (let i = 0; i < 10; i++) c.frame(16)
    expect(c.pending()).toBe(0)
    expect(m.busy()).toBe(false)
    c.frame(16)
    expect(c.pending()).toBe(0)
    m.tween(50, motion.ease.ease, () => {})
    expect(c.pending()).toBe(1)
  })
  it('tags its one frame callback motion for the census', () => {
    const c = fakeClock()
    let cb: unknown = null
    c.env.raf = (f) => (cb = f)
    createMotion(c.env).tween(10, motion.ease.ease, () => {})
    expect((cb as { censusTag?: string }).censusTag).toBe('motion')
  })
})

describe('the tier at mount', () => {
  it('reduced motion gives still, final', () => {
    expect(tierAtMount({ reducedMotion: true, hardwareConcurrency: 2, deviceMemory: 1 })).toEqual({ tier: 'still', provisional: false, hud: false })
  })
  it('the hardware hint gives lite, final, only when both numbers are reported', () => {
    expect(tierAtMount({ hardwareConcurrency: 4, deviceMemory: 3 })).toEqual({ tier: 'lite', provisional: false, hud: false })
    expect(tierAtMount({ hardwareConcurrency: 4 })).toEqual({ tier: 'full', provisional: true, hud: false })
    expect(tierAtMount({ hardwareConcurrency: 6, deviceMemory: 2 }).tier).toBe('full')
  })
  it('otherwise full and provisional', () => {
    expect(tierAtMount({})).toEqual({ tier: 'full', provisional: true, hud: false })
    expect(tierAtMount({ search: '?fx=auto' })).toEqual({ tier: 'full', provisional: true, hud: false })
  })
  it('?fx= pins override everything and are never provisional; hud only shows the HUD', () => {
    expect(tierAtMount({ search: '?fx=full', reducedMotion: true })).toEqual({ tier: 'full', provisional: false, hud: false })
    expect(tierAtMount({ search: '?fx=lite' })).toEqual({ tier: 'lite', provisional: false, hud: false })
    expect(tierAtMount({ search: '?fx=still', hardwareConcurrency: 2, deviceMemory: 1 })).toEqual({ tier: 'still', provisional: false, hud: false })
    expect(tierAtMount({ search: '?fx=hud' })).toEqual({ tier: 'full', provisional: true, hud: true })
    expect(readFx('fx=lite,hud')).toEqual({ pin: 'lite', hud: true })
  })
  it('puts fx-<tier> on the root at mount', () => {
    const classes = new Set<string>()
    const root = { classList: { add: (c: string) => classes.add(c), remove: (...c: string[]) => c.forEach((x) => classes.delete(x)) } }
    createMotion({ ...fakeClock().env, root }, { reducedMotion: true })
    expect([...classes]).toEqual(['fx-still'])
  })
})

describe('the frame-sample decision', () => {
  /** Plays `n` full shots on `frameMs` frames with an idle second between, checking every frame. */
  function run(frameMs: number) {
    const c = fakeClock()
    const m = createMotion(c.env)
    const shots = createShots(m, c.now)
    const log: { shot: number; beat: string | null; tier: string; provisional: boolean; done: boolean; t: number }[] = []
    for (let n = 0; n < 2; n++) {
      void shots.play(spec())
      for (let i = 0; i < 1000 && shots.running(); i++) {
        c.frame(frameMs)
        const st = shots.stamp()!
        log.push({ shot: n, beat: st.beat, tier: m.fx().tier, provisional: m.fx().provisional, done: st.done, t: c.now() })
      }
      c.idle(1000)
    }
    return { m, log }
  }
  it('30 ms frames: full and provisional through every beat, lite on the frame a D ends, never before', () => {
    const { m, log } = run(30)
    const first = log.findIndex((r) => !r.provisional)
    expect(first).toBeGreaterThan(0)
    // the 3 s window takes the first shot (2.4 s) and part of the second, so the second shot's D end decides
    expect(log[first]!.shot).toBe(1)
    expect(log[first]!.done).toBe(true)
    expect(log[first]!.tier).toBe('lite')
    for (const r of log.slice(0, first)) expect([r.tier, r.provisional]).toEqual(['full', true])
    for (const beat of ['A', 'B', 'C', 'D']) expect(log.slice(0, first).some((r) => r.shot === 1 && r.beat === beat), beat).toBe(true)
    expect(m.sample().decidedAt).toBe(log[first]!.t)
  })
  it('16 ms frames: confirms full at the end of a D', () => {
    const { m, log } = run(16)
    const first = log.findIndex((r) => !r.provisional)
    expect(log[first]!.done).toBe(true)
    expect(m.fx()).toEqual({ tier: 'full', provisional: false, hud: false })
  })
  it('frames while the ticker sleeps are not sampled', () => {
    const c = fakeClock()
    const m = createMotion(c.env)
    m.beginSample()
    m.tween(160, motion.ease.ease, () => {})
    for (let i = 0; i < 12; i++) c.frame(16)
    const before = m.sample().sampledMs
    c.idle(5000)
    m.tween(160, motion.ease.ease, () => {})
    c.frame(16) // the first frame after the sleep spans it and is left out
    expect(m.sample().sampledMs).toBe(before)
    expect(m.sample().intervals.every((dt) => dt === 16)).toBe(true)
  })
  it('does not sample before the first shot or carry', () => {
    const c = fakeClock()
    const m = createMotion(c.env)
    m.tween(500, motion.ease.ease, () => {})
    for (let i = 0; i < 40; i++) c.frame(30)
    expect(m.sample().sampledMs).toBe(0)
  })
  it('a window that closes during a carry with no shot running decides at once', () => {
    const c = fakeClock()
    const m = createMotion(c.env)
    m.beginSample() // the first carry
    const carry = m.tween(60_000, motion.ease.ease, () => {}) // a long drag
    let frame = 0
    while (m.fx().provisional && frame < 500) {
      c.frame(30)
      frame++
    }
    // the first frame has no interval; 100 more of 30 ms close the 3000 ms window
    expect(frame).toBe(101)
    expect(m.sample().decidedAt).toBe(c.now())
    expect(m.fx().tier).toBe('lite')
    carry.stop()
  })
  it('a second slow window never switches again', () => {
    const c = fakeClock()
    const m = createMotion(c.env)
    let decisions = 0
    m.onDecide(() => decisions++)
    m.beginSample()
    m.tween(3500, motion.ease.ease, () => {})
    for (let i = 0; i < 230; i++) c.frame(16)
    expect(m.fx()).toEqual({ tier: 'full', provisional: false, hud: false })
    m.beginSample()
    m.tween(10_000, motion.ease.ease, () => {})
    for (let i = 0; i < 300; i++) c.frame(40)
    expect(m.fx().tier).toBe('full')
    expect(decisions).toBe(1)
  })
  it('quantile is nearest-rank', () => {
    expect(quantile([10, 20, 30, 40], 0.75)).toBe(30)
    expect(quantile([16, 16, 16, 30], 0.75)).toBe(16)
  })
})

describe('the wind-down on the switch to lite (gate R2-M1)', () => {
  type Played = { frames: Keyframe[]; opts: KeyframeAnimationOptions; frame: number; at: number }
  function setup() {
    const flips: { frame: number; cls: string }[] = []
    const c = fakeClock()
    const fakeEl = (): IdleEl & { played: Played[]; attrs: Map<string, string> } => {
      const el = {
        played: [] as Played[],
        attrs: new Map<string, string>(),
        animate(frames: Keyframe[], opts: KeyframeAnimationOptions) {
          el.played.push({ frames, opts, frame: c.frameNo(), at: c.now() })
          return {}
        },
        setAttribute: (n: string, v: string) => void el.attrs.set(n, v),
        removeAttribute: (n: string) => void el.attrs.delete(n),
      }
      return el
    }
    const bobUp = fakeEl()
    const bobDown = fakeEl()
    const glow = fakeEl()
    let iterations = Infinity
    let finish!: () => void
    const finished = new Promise<void>((r) => (finish = r))
    const bubble = Object.assign(fakeEl(), {
      getAnimations: () => [{ effect: { getComputedTiming: () => ({ currentIteration: 3 }), updateTiming: (t: { iterations: number }) => void (iterations = t.iterations) }, finished }],
    })
    const cloud = fakeEl()
    const offsets = new Map<IdleEl, number>([[bobUp, 1.2], [bobDown, -1.5]])
    const root = { classList: { add: (cls: string) => flips.push({ frame: c.frameNo(), cls }), remove: () => {} } }
    const m = createMotion({ ...c.env, root, idle: () => ({ bobs: [bobUp, bobDown], glows: [glow], bubbles: [bubble] }), readBob: (el) => offsets.get(el) ?? 0, readGlow: () => 0.93 })
    return { c, m, flips, bobUp, bobDown, glow, bubble, cloud, iterations: () => iterations, finish }
  }
  function decideSlow(s: ReturnType<typeof setup>) {
    s.m.beginSample()
    s.m.tween(60_000, motion.ease.ease, () => {}) // a long drag
    for (let i = 0; i < 500 && s.m.fx().provisional; i++) s.c.frame(30)
  }
  it('flips the class and starts every one-off in the same frame', () => {
    const s = setup()
    decideSlow(s)
    const flip = s.flips.find((f) => f.cls === 'fx-lite')!
    expect(flip.frame).toBe(s.c.frameNo())
    for (const el of [s.bobUp, s.bobDown, s.glow]) {
      expect(el.played).toHaveLength(1)
      expect(el.played[0]!.frame).toBe(flip.frame)
    }
  })
  it('each one-off runs from the value read on that frame to rest over t.fade on ease, fill none', () => {
    const s = setup()
    decideSlow(s)
    const up = s.bobUp.played[0]!
    expect(up.frames).toEqual([{ translate: '0 1.2px' }, { translate: '0 0px' }])
    expect(up.opts).toEqual({ duration: motion.t.fade, easing: motion.ease.ease, fill: 'none' })
    expect(s.bobDown.played[0]!.frames[0]).toEqual({ translate: '0 -1.5px' })
    expect(s.glow.played[0]!.frames).toEqual([{ opacity: 0.93 }, { opacity: REST.glow }])
  })
  it('every bob is at rest and the glow at 0.7 by the decision frame + t.fade + one frame; bobs move only toward rest, no step over the curve plus 0.5 px', () => {
    const s = setup()
    decideSlow(s)
    const curve = curveOf(motion.ease.ease)
    for (const el of [s.bobUp, s.bobDown]) {
      const p = el.played[0]!
      const from = parseFloat(String(p.frames[0]!.translate).split(' ')[1]!)
      const dur = Number(p.opts.duration)
      const at = (t: number) => (t >= dur ? 0 : from * (1 - curve(t / dur)))
      let prev = from
      for (let t = 30; t <= motion.t.fade + 30; t += 30) {
        const x = at(t)
        expect(Math.abs(x)).toBeLessThanOrEqual(Math.abs(prev))
        const curveStep = Math.abs(from) * (curve(Math.min(1, t / 200)) - curve((t - 30) / 200))
        expect(Math.abs(x - prev)).toBeLessThanOrEqual(curveStep + 0.5 + 1e-9)
        prev = x
      }
      expect(at(motion.t.fade + 30)).toBe(0)
    }
    const g = s.glow.played[0]!
    expect(g.frames[1]).toEqual({ opacity: 0.7 })
  })
  it('a bubble mid-rise finishes its pass and then stops; the clouds are left where they are', async () => {
    const s = setup()
    decideSlow(s)
    expect(s.iterations()).toBe(4)
    expect(s.bubble.attrs.has('data-finishing')).toBe(true)
    s.finish()
    await Promise.resolve()
    await Promise.resolve()
    expect(s.bubble.attrs.has('data-finishing')).toBe(false)
    expect(s.cloud.played).toHaveLength(0)
    expect(s.cloud.attrs.size).toBe(0)
  })
  it('a confirmed full visit winds nothing down', () => {
    const s = setup()
    s.m.beginSample()
    s.m.tween(60_000, motion.ease.ease, () => {})
    for (let i = 0; i < 500 && s.m.fx().provisional; i++) s.c.frame(16)
    expect(s.bobUp.played).toHaveLength(0)
    expect(s.flips.map((f) => f.cls)).toEqual(['fx-full'])
  })
})

describe('throttleFeel', () => {
  it('passes one call per 100 ms and drops the later one', () => {
    let t = 0
    const got: [string, number][] = []
    const feel = throttleFeel<'land' | 'bond' | 'tick'>((k) => got.push([k, t]), 100, () => t)
    for (const [at, k] of [[0, 'land'], [50, 'bond'], [99, 'tick'], [100, 'bond'], [150, 'land'], [260, 'tick']] as const) {
      t = at
      feel(k)
    }
    expect(got).toEqual([['land', 0], ['bond', 100], ['tick', 260]])
  })
})

describe('shot.ts', () => {
  function stage() {
    const groups = [{ style: { opacity: '' } }, { style: { opacity: '' } }]
    const wrapper = { style: { transform: '', willChange: '' } }
    const events: string[] = []
    const payoffs: { sparks: number; confetti: number[] }[] = []
    let hand = false
    let maxScale = 1
    let minOpacity = 1
    return {
      groups,
      wrapper,
      events,
      payoffs,
      hand: () => hand,
      seen: () => ({ maxScale, minOpacity }),
      track() {
        const m = /scale\(([\d.]+)\)/.exec(wrapper.style.transform)
        if (m) maxScale = Math.max(maxScale, parseFloat(m[1]!))
        for (const g of groups) if (g.style.opacity) minOpacity = Math.min(minOpacity, parseFloat(g.style.opacity))
      },
      stage: {
        dimmed: () => groups,
        wrapper: () => wrapper,
        desktop: () => true,
        onBeat: (b: string) => void events.push(b),
        onPayoff: (p: { sparks: number; confetti: number[] }) => void payoffs.push(p),
        setHand: (h: boolean) => void (hand = h),
      },
    }
  }
  function player() {
    const c = fakeClock()
    const m = createMotion(c.env)
    const s = stage()
    const shots = createShots(m, c.now, s.stage)
    const tick = (ms: number) => {
      c.frame(ms)
      s.track()
    }
    return { c, m, s, shots, tick }
  }

  it('stamps each beat on the frame it starts, from the commit', () => {
    const p = player()
    void p.shots.play(spec({ pushIn: true }))
    const t0 = p.c.now()
    while (p.shots.running()) p.tick(16)
    const st = p.shots.stamp()!
    expect(st.startedAt).toBe(t0)
    for (const beat of ['A', 'B', 'C', 'D'] as const) {
      const late = st.beats[beat]! - (t0 + SHOT_FULL[beat])
      expect(late, beat).toBeGreaterThanOrEqual(0)
      expect(late, beat).toBeLessThan(16)
    }
    expect(st.done).toBe(true)
    expect(st.endedAt! - t0).toBeGreaterThanOrEqual(2400)
    expect(p.s.events).toEqual(['A', 'B', 'C', 'D', 'end'])
  })
  it('hides the hand for the whole shot, dims to 0.45, pushes in to 1.06 on desktop, and leaves nothing behind', () => {
    const p = player()
    void p.shots.play(spec({ pushIn: true }))
    expect(p.s.hand()).toBe(true)
    while (p.shots.running()) {
      p.tick(16)
      if (p.shots.running()) expect(p.s.hand()).toBe(true)
    }
    expect(p.s.hand()).toBe(false)
    expect(p.s.seen().minOpacity).toBeCloseTo(SHOT.dim, 2)
    expect(p.s.seen().maxScale).toBeCloseTo(motion.scale.pushIn, 3)
    expect(p.s.groups.every((g) => g.style.opacity === '')).toBe(true)
    expect(p.s.wrapper.style).toEqual({ transform: '', willChange: '' })
  })
  it('skip: the end of C in one frame, D in 200 ms, the press used up, presses ignored 250 ms after D', () => {
    const p = player()
    void p.shots.play(spec())
    for (let t = 0; t < 600; t += 20) p.tick(20) // into B
    const pressAt = p.c.now()
    expect(p.shots.press()).toBe(true)
    const st = p.shots.stamp()!
    expect(st.beats.C).toBe(pressAt)
    expect(st.beats.D).toBe(pressAt)
    expect(st.skipped).toBe(true)
    expect(p.s.payoffs).toHaveLength(1)
    while (p.shots.running()) p.tick(20)
    const ended = p.shots.stamp()!.endedAt!
    expect(ended - pressAt).toBeGreaterThanOrEqual(SHOT.skipD)
    expect(ended - pressAt).toBeLessThan(SHOT.skipD + 20)
    expect(p.shots.ignoring()).toBe(true)
    expect(p.shots.press()).toBe(true)
    p.c.idle(SHOT.ignoreAfter)
    expect(p.shots.ignoring()).toBe(false)
    expect(p.shots.press()).toBe(false)
  })
  it('a skip during A leaves no group dimmed and no push-in at D’s end (gate m4)', () => {
    const p = player()
    void p.shots.play(spec({ pushIn: true }))
    for (let t = 0; t < 120; t += 16) p.tick(16) // inside A, mid-dim and mid-push
    const dimmedAtSkip = parseFloat(p.s.groups[0]!.style.opacity)
    expect(dimmedAtSkip).toBeLessThan(1)
    expect(p.s.wrapper.style.transform).toMatch(/scale/)
    p.shots.press()
    const opacities: number[] = []
    while (p.shots.running()) {
      p.tick(16)
      opacities.push(p.s.groups[0]!.style.opacity === '' ? 1 : parseFloat(p.s.groups[0]!.style.opacity))
    }
    // the restore starts from the opacity the group had on the skip frame and only rises
    expect(opacities[0]!).toBeGreaterThanOrEqual(dimmedAtSkip)
    for (let i = 1; i < opacities.length; i++) expect(opacities[i]!).toBeGreaterThanOrEqual(opacities[i - 1]!)
    expect(p.s.groups.every((g) => g.style.opacity === '')).toBe(true)
    expect(p.s.wrapper.style).toEqual({ transform: '', willChange: '' })
  })
  it('the restore from a skip is the ease curve over 200 ms from the skip-frame opacity', () => {
    expect(spotlightAt(1000, SHOT_FULL, { at: 1000, from: 0.6, ms: 200 })).toBeCloseTo(0.6, 9)
    expect(spotlightAt(1200, SHOT_FULL, { at: 1000, from: 0.6, ms: 200 })).toBe(1)
    expect(spotlightAt(2400, SHOT_FULL)).toBe(1)
    expect(spotlightAt(1000, SHOT_FULL)).toBeCloseTo(SHOT.dim, 9)
  })
  it('lite cuts: no push-in, sparks and confetti halved, spotlight and every beat kept', () => {
    const p = player()
    void p.shots.play(spec({ cuts: 'lite', pushIn: true, sparks: 6 }))
    while (p.shots.running()) p.tick(16)
    expect(p.s.seen().maxScale).toBe(1)
    expect(p.s.wrapper.style.transform).toBe('')
    expect(p.s.seen().minOpacity).toBeCloseTo(SHOT.dim, 2)
    expect(p.s.events).toEqual(['A', 'B', 'C', 'D', 'end'])
    expect(p.s.payoffs).toEqual([{ sparks: 3, confetti: [] }])
  })
  it('H9 with lite cuts fires 17 + 20 confetti; H10 fires 20', () => {
    expect(applyCuts({ cuts: 'lite', confetti: [34, 40] }).confetti).toEqual([17, 20])
    expect(applyCuts({ cuts: 'none', confetti: [34, 40] }).confetti).toEqual([34, 40])
    expect(applyCuts({ cuts: 'lite', confetti: [40] }).confetti).toEqual([20])
    expect(applyCuts({ cuts: 'lite', pushIn: true }).pushIn).toBe(false)
  })
  it('no push-in on a phone even with no cuts', () => {
    const c = fakeClock()
    const s = stage()
    const shots = createShots(createMotion(c.env), c.now, { ...s.stage, desktop: () => false })
    void shots.play(spec({ pushIn: true }))
    while (shots.running()) {
      c.frame(16)
      s.track()
    }
    expect(s.seen().maxScale).toBe(1)
  })
  it('the end version shows the end frame at once: no beat, no dim, no sample', () => {
    const p = player()
    void p.shots.play(spec({ version: 'end' }))
    expect(p.shots.running()).toBe(false)
    expect(p.shots.stamp()).toMatchObject({ version: 'end', beat: 'end', done: true, beats: {} })
    expect(p.s.events).toEqual(['end'])
    expect(p.m.sample().sampling).toBe(false)
  })
  it("pins the shot grammar's own numbers to DESIGN-SPEC §5.1 (review R2-m1)", () => {
    expect(SHOT).toMatchObject({
      fullCap: 2400, // "a full shot at most 2400 ms from commit to the next control's entrance"
      shortCap: 900, // "short at most 900 ms"
      longCap: 3000, // "One named exception: H10 ... capped at 3000 ms"
      skipD: 200, // "jumps to the end of C in one frame and runs D in 200 ms"
      ignoreAfter: 250, // "the next control ignores presses for 250 ms after D ends"
      dim: 0.45, // "spotlight dims every non-subject group to 0.45 over t.fade"
      restore: 300, // "and restores over 300 ms in D"
      pushMin: 400, // "at least 400 ms each way"
      wordsAfterC: 120, // "Words start 120 ms after C begins"
    })
    expect(motion.scale.pushIn).toBe(1.06) // "Push-in (desktop only, scale.pushIn ...)", DS §2.4: pushIn 1.06
    expect(motion.t.fade).toBe(200) // the spotlight's dim runs over t.fade
  })
  it('caps: full 2400 ms, short 900 ms, H10 the one exception at 3000 ms (2640 as planned)', () => {
    expect(shotCap('H7', 'full')).toBe(2400)
    expect(shotCap('H8', 'short')).toBe(900)
    expect(shotCap('H10', 'full')).toBe(3000)
    expect(beatProblems('H7', 'full', SHOT_FULL)).toEqual([])
    expect(beatProblems('H7', 'full', { ...SHOT_FULL, end: 2500 })).toHaveLength(1)
    expect(beatProblems('H10', 'full', { A: 0, B: 320, C: 1400, D: 2100, end: 2640 })).toEqual([])
    expect(beatProblems('H10', 'full', { A: 0, B: 320, C: 1400, D: 2100, end: 3100 })).toHaveLength(1)
    expect(beatProblems('H8', 'short', { A: 0, B: 0, C: 400, D: 700, end: 950 })).toHaveLength(1)
    expect(beatProblems('H8', 'full', { A: 0, B: 500, C: 400, D: 700, end: 900 })).toHaveLength(1)
    expect(() => player().shots.play(spec({ beats: { ...SHOT_FULL, end: 2500 } }))).toThrow(/cap/)
  })
  it('a shot holds the tier decision and starts the sample at A', () => {
    const p = player()
    void p.shots.play(spec())
    expect(p.m.sample().sampling).toBe(true)
    expect(p.m.busy()).toBe(true)
  })
})

describe('sparks-dom', () => {
  const seeded = (seed = 7) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  it('6 per payoff, Lite half, Still none', () => {
    expect(sparkCount(SPARK.perPayoff, 'full')).toBe(6)
    expect(sparkCount(SPARK.perPayoff, 'lite')).toBe(3)
    expect(sparkCount(4, 'lite')).toBe(2)
    expect(sparkCount(6, 'still')).toBe(0)
  })
  it('each spark travels 14 to 28 px into the upper half and lives 450 to 800 ms', () => {
    const plans = planSparks(400, seeded())
    for (const p of plans) {
      const d = Math.hypot(p.dx, p.dy)
      expect(d).toBeGreaterThanOrEqual(14 - 1e-9)
      expect(d).toBeLessThanOrEqual(28 + 1e-9)
      expect(p.dy).toBeLessThanOrEqual(0)
      expect(p.life).toBeGreaterThanOrEqual(450)
      expect(p.life).toBeLessThanOrEqual(800)
    }
  })
  it("the phone's pair-view fan: 4 sparks, 8 to 14 px, within 60° of straight up", () => {
    for (const p of planSparks(4, seeded(3), { travel: [8, 14], fan: 120 })) {
      expect(Math.hypot(p.dx, p.dy)).toBeLessThanOrEqual(14 + 1e-9)
      expect(Math.abs(Math.atan2(p.dx, -p.dy))).toBeLessThanOrEqual(Math.PI / 3 + 1e-9)
    }
  })
  it('keeps a pool of at most 24 elements, animating transform and opacity only', async () => {
    const made: { className: string; style: Record<string, string>; frames: Keyframe[][]; done: (() => void)[] }[] = []
    const doc = {
      createElement: () => {
        const el = {
          className: '',
          style: {} as Record<string, string>,
          frames: [] as Keyframe[][],
          done: [] as (() => void)[],
          setAttribute: () => {},
          remove: () => {},
          animate(frames: Keyframe[]) {
            el.frames.push(frames)
            return { finished: new Promise<void>((r) => el.done.push(r)) }
          },
        }
        made.push(el)
        return el
      },
    }
    const layer = { ownerDocument: doc, appendChild: () => {} } as unknown as HTMLElement
    const pool = createSparks(layer, seeded())
    let thrown = 0
    for (let i = 0; i < 6; i++) thrown += pool.burst(10, 10, sparkCount(SPARK.perPayoff, 'full'))
    expect(thrown).toBe(24)
    expect(pool.size()).toEqual({ made: 24, free: 0 })
    expect(made.every((e) => e.className === 'mo-spark')).toBe(true)
    for (const e of made) for (const f of e.frames) for (const k of f) expect(Object.keys(k).filter((p) => p !== 'offset').sort()).toEqual(['opacity', 'transform'])
    for (const e of made) for (const r of e.done) r()
    await new Promise((r) => setTimeout(r, 0))
    expect(pool.size()).toEqual({ made: 24, free: 24 })
    expect(pool.burst(0, 0, sparkCount(SPARK.perPayoff, 'still'))).toBe(0)
    // the origin rides in the transform: no spark ever gets left or top written (review m8)
    for (const e of made) expect(Object.keys(e.style)).toEqual([])
    expect(String(made[0]!.frames[0]![0]!.transform)).toMatch(/^translate\(10\.0px, 10\.0px\) scale\(1\)$/)
  })
})

describe('greek.ts', () => {
  it('has no Greek in the shipped Fredoka, so the glyphs are drawn (checked by reading the font cmap)', () => {
    // The cmap check itself is in the BUILD notes (fontTools); here the drawn glyphs must sit on Fredoka's measures.
    expect(FREDOKA_600).toMatchObject({ upm: 1000, xHeight: 500, stem: 150 })
  })
  it("draws σ's bowl as the 'o' centre line and both glyphs to the x-height with Fredoka's overshoot", () => {
    const [, top, , bottom] = GREEK.σ.ink
    expect(-top).toBeCloseTo(501, 0) // like 'o'
    expect(bottom).toBeCloseTo(17, 0)
    expect(-GREEK.π.ink[1]).toBe(FREDOKA_600.xHeight)
    expect(GREEK.π.ink[3]).toBe(8) // like the stems of 'n'
    for (const g of Object.values(GREEK)) {
      expect(g.ink[0]).toBe(21)
      expect(g.advance - g.ink[2]).toBe(21)
    }
  })
  it('gives advance widths in px for layout', () => {
    expect(greekAdvance('σ', 17)).toBeCloseTo(10.897, 3)
    expect(greekAdvance('π', 17)).toBeCloseTo(13.039, 3)
  })
  it("π's bar runs at least one Fredoka stem past each leg, and its right leg turns out at the foot (review MA2)", () => {
    const [bar, left, right] = GREEK.π.strokes
    const barX = /^M([\d.]+) [-\d.]+H([\d.]+)$/.exec(bar!.d)!
    const barInk = [Number(barX[1]) - bar!.w / 2, Number(barX[2]) + bar!.w / 2]
    const legX = (d: string) => Number(/^M([\d.]+)/.exec(d)![1])
    const leftInk = legX(left!.d) - left!.w / 2
    const rightInk = legX(right!.d) + right!.w / 2
    expect(leftInk - barInk[0]!).toBeGreaterThanOrEqual(FREDOKA_600.stem)
    expect(barInk[1]! - rightInk).toBeGreaterThanOrEqual(FREDOKA_600.stem)
    expect(right!.d).toMatch(/Q/) // the foot curl
    expect(bar!.w).toBe(131) // Fredoka's 'T' bar
  })
  it('writes each stroke with its own width and round ends, as an SVG group and as an inline svg on the baseline', () => {
    expect(greekPath('π', 10, 20, 17)).toBe('<g class="mo-greek" transform="translate(10 20) scale(0.017)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M86.5 -434.5H680.5" stroke-width="131"/><path d="M246 -434.5V-67" stroke-width="150"/><path d="M521 -434.5V-175Q521 -67 618 -67" stroke-width="150"/></g>')
    expect(greekSvg('σ')).toContain('viewBox="0 -800 641 1000" width="0.641em" height="1em"')
    expect(greekSvg('π')).toContain('viewBox="0 -800 767 1000" width="0.767em"')
  })
  it('orbHtml puts the star over the subscript, hides the drawn parts and carries the spoken name as text (review MA3)', () => {
    expect(orbHtml('σ*2p')).toBe(`<span class="mo-orb">${greekSvg('σ', 'mo-orb-l', { face: NUNITO[700], tight: true })}<span class="mo-orb-ix" aria-hidden="true"><sup>*</sup><sub>2p</sub></span><span class="mo-orb-say">sigma star 2p</span></span>`)
    // with no star the column still holds an empty sup, so the subscript keeps its place (review R2-M1)
    expect(orbHtml('π2p')).toContain('<span class="mo-orb-ix" aria-hidden="true"><sup></sup><sub>2p</sub></span><span class="mo-orb-say">pi 2p</span>')
    // a name on a plain span is not read (ARIA 1.2 prohibits naming a generic), so none is set
    expect(orbHtml('σ*2p')).not.toContain('aria-label')
    expect(orbSpoken('σ1s')).toBe('sigma 1s')
    expect(orbSpoken('π*2p')).toBe('pi star 2p')
  })
})

describe('greek.ts: the drawn letter in sentences (review W3 D1)', () => {
  const nums = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number)
  it('greekGlyph at the Fredoka measures gives GREEK within one unit', () => {
    for (const ch of ['σ', 'π'] as const) {
      const a = greekGlyph(ch, FREDOKA_FACE)
      const b = GREEK[ch]
      expect(Math.abs(a.advance - b.advance)).toBeLessThanOrEqual(1)
      a.ink.forEach((v, i) => expect(Math.abs(v - b.ink[i]!)).toBeLessThanOrEqual(1))
      a.strokes.forEach((st, i) => {
        expect(st.w).toBe(b.strokes[i]!.w)
        nums(st.d).forEach((v, j) => expect(Math.abs(v - nums(b.strokes[i]!.d)[j]!)).toBeLessThanOrEqual(1))
      })
    }
  })
  it("draws to Nunito's stems and to its 'o' and 'n' at each weight", () => {
    for (const w of [600, 700, 800] as const) {
      const f = NUNITO[w]
      const σ = greekGlyph('σ', f)
      const π = greekGlyph('π', f)
      expect(σ.strokes[0]!.w).toBe(f.stem)
      expect(π.strokes[1]!.w).toBe(f.stem)
      expect(π.strokes[0]!.w).toBeCloseTo((f.stem * 131) / 150, 1)
      // σ's ink spans 'o', π's bar tops out at 'n' and its legs end where the stems of 'n' end
      const bowlBottom = Number(/A[\d.]+ [\d.]+ 0 1 0 [\d.]+ (-?[\d.]+)/.exec(σ.strokes[0]!.d)![1])
      expect(Math.abs(bowlBottom + f.stem / 2 + f.oBot)).toBeLessThanOrEqual(0.5)
      expect(Math.abs(nums(σ.strokes[0]!.d)[1]! - f.stem / 2 + f.oTop)).toBeLessThanOrEqual(0.5)
      const barY = nums(π.strokes[0]!.d)[1]!
      expect(Math.abs(barY - π.strokes[0]!.w / 2 + f.xTop)).toBeLessThanOrEqual(0.5)
      const legEnd = nums(π.strokes[1]!.d).at(-1)!
      expect(Math.abs(legEnd + f.stem / 2 + f.stemBot)).toBeLessThanOrEqual(0.5)
      // a thinner weight opens π's counter instead of narrowing the glyph
      const legs = [nums(π.strokes[1]!.d)[0]!, nums(π.strokes[2]!.d)[0]!]
      expect(legs[1]! - legs[0]! - f.stem).toBeGreaterThanOrEqual(124)
    }
    expect(NUNITO[600].stem).toBeLessThan(NUNITO[700].stem)
  })
  it('orbHtml draws the letter as an svg at the weight given, with no Greek text outside the spoken name', () => {
    const h = orbHtml('π2p', 600)
    expect(h).toContain(greekSvg('π', 'mo-orb-l', { face: NUNITO[600], tight: true }))
    expect(h.replace(/<svg[\s\S]*?<\/svg>/, '')).not.toMatch(/[σπ]/)
    expect(orbHtml('σ2p')).toContain(`stroke-width="${NUNITO[700].stem}"`)
    // the tight box: 0.6em above the baseline to 0.1em below
    expect(greekSvg('σ', 'x', { tight: true })).toContain('viewBox="0 -600 641 700" width="0.641em" height="0.7em" style="vertical-align:-0.1em;overflow:visible"')
  })
})

describe('HUD numbers', () => {
  it('p95 over the last 10 s and dropped frames', () => {
    const samples = [
      { at: 0, dt: 100 }, // older than 10 s at now = 20 000
      ...Array.from({ length: 19 }, (_, i) => ({ at: 15_000 + i, dt: 16.7 })),
      { at: 19_000, dt: 50 },
    ]
    expect(frameStats(samples, 20_000)).toEqual({ p95: 16.7, dropped: 2 })
  })
})

// Review w3-k-motion.md, fix round 1: each case below fails on the fault the review planted or found.
describe('review fixes', () => {
  it('MA1, m2: the decision frame reads everything, marks the bubbles, then flips the class, then starts the one-offs', () => {
    const log: string[] = []
    const c = fakeClock()
    const el = (name: string): IdleEl => ({
      animate: () => void log.push(`oneoff ${name}`),
      setAttribute: (n: string) => void log.push(`mark ${name} ${n}`),
      removeAttribute: () => {},
      getAnimations: () => {
        log.push(`read ${name} animations`)
        return [
          {
            effect: {
              getComputedTiming: () => (log.push(`read ${name} timing`), { currentIteration: 2 }),
              updateTiming: () => void log.push(`timing ${name}`),
            },
            finished: new Promise(() => {}),
          },
        ]
      },
    })
    const bubbles = [el('b1'), el('b2'), el('b3')]
    const bob = el('bob')
    const glow = el('glow')
    const root = { classList: { add: (cls: string) => void log.push(`flip ${cls}`), remove: () => {} } }
    const m = createMotion({
      ...c.env,
      root,
      idle: () => ({ bobs: [bob], glows: [glow], bubbles }),
      readBob: () => (log.push('read bob'), 1),
      readGlow: () => (log.push('read glow'), 0.9),
    })
    log.length = 0 // the fx-full class at mount
    m.beginSample()
    m.tween(60_000, motion.ease.ease, () => {})
    for (let i = 0; i < 500 && m.fx().provisional; i++) c.frame(30)
    const flip = log.indexOf('flip fx-lite')
    expect(flip).toBeGreaterThan(0)
    const before = log.slice(0, flip)
    const after = log.slice(flip + 1)
    // every read, and every bubble's mark, comes before the flip; nothing is read after it
    expect(before.filter((l) => l.startsWith('read')).length).toBe(2 + 3 * 2)
    expect(before.filter((l) => l.startsWith('mark')).sort()).toEqual(['mark b1 data-finishing', 'mark b2 data-finishing', 'mark b3 data-finishing'])
    expect(after.some((l) => l.startsWith('read'))).toBe(false)
    // the reads are one pass: no write sits between two reads
    const lastRead = before.map((l) => l.startsWith('read')).lastIndexOf(true)
    expect(before.slice(0, lastRead).some((l) => !l.startsWith('read'))).toBe(false)
    expect(after.filter((l) => l.startsWith('oneoff')).sort()).toEqual(['oneoff bob', 'oneoff glow'])
    expect(after.filter((l) => l.startsWith('timing')).sort()).toEqual(['timing b1', 'timing b2', 'timing b3'])
  })

  it('m1: a tween ends by the clock, so 600 ms on 33 ms frames ends when 600 ms on 16 ms frames does, within a frame', () => {
    for (const frameMs of [16, 33, 50]) {
      const c = fakeClock()
      const m = createMotion(c.env)
      const start = c.now()
      let endedAt = 0
      let last = 0
      const run = m.tween(600, motion.ease.ease, (p) => (last = p))
      void run.done.then(() => {})
      for (let i = 0; i < 200 && run.running; i++) {
        c.frame(frameMs)
        if (!run.running) endedAt = c.now()
      }
      expect(last).toBe(1)
      expect(endedAt - start, `${frameMs} ms frames`).toBeGreaterThanOrEqual(600)
      expect(endedAt - start, `${frameMs} ms frames`).toBeLessThan(600 + frameMs)
    }
  })

  it('m1: a tween at 60% of its time sits at the curve value for 60%, on any frame length', () => {
    const curve = curveOf(motion.ease.move)
    for (const frameMs of [20, 40]) {
      const c = fakeClock()
      const m = createMotion(c.env)
      let p = 0
      m.tween(1000, motion.ease.move, (v) => (p = v))
      for (let t = 0; t < 600; t += frameMs) c.frame(frameMs)
      expect(p).toBeCloseTo(curve(0.6), 9)
    }
  })

  function dPlayer() {
    const c = fakeClock()
    const m = createMotion(c.env)
    const groups = [{ style: { opacity: '' } }]
    const wrapper = { style: { transform: '', willChange: '' } }
    const shots = createShots(m, c.now, { dimmed: () => groups, wrapper: () => wrapper, desktop: () => true })
    return { c, shots, groups, wrapper }
  }
  // H7-shaped: D runs 500 ms (1900 to 2400)
  const H7: BeatTable = { A: 0, B: 400, C: 1200, D: 1900, end: 2400 }

  it('m3: a press during D runs the rest of D in min(what is left, 200 ms), is used up, and the 250 ms ignore runs from the new end', () => {
    const p = dPlayer()
    void p.shots.play(spec({ beats: H7, pushIn: true }))
    const t0 = p.c.now()
    while (p.c.now() - t0 < 2000) p.c.frame(20) // 100 ms into D, 400 ms left
    const dimmed = parseFloat(p.groups[0]!.style.opacity)
    expect(dimmed).toBeLessThan(1)
    const pressAt = p.c.now()
    expect(p.shots.press()).toBe(true)
    expect(p.shots.stamp()!.beats.D).toBeLessThan(pressAt) // D keeps its own start
    let prev = dimmed
    while (p.shots.running()) {
      p.c.frame(20)
      const o = p.groups[0]!.style.opacity === '' ? 1 : parseFloat(p.groups[0]!.style.opacity)
      expect(o).toBeGreaterThanOrEqual(prev) // the same curve, from where it was
      prev = o
    }
    const ended = p.shots.stamp()!.endedAt!
    expect(ended - pressAt).toBeGreaterThanOrEqual(SHOT.skipD)
    expect(ended - pressAt).toBeLessThan(SHOT.skipD + 20)
    expect(p.groups[0]!.style.opacity).toBe('')
    expect(p.wrapper.style).toEqual({ transform: '', willChange: '' })
    expect(p.shots.ignoring()).toBe(true)
    p.c.idle(SHOT.ignoreAfter - 1)
    expect(p.shots.press()).toBe(true)
    p.c.idle(1)
    expect(p.shots.press()).toBe(false)
  })

  it('m3: a press in the last 200 ms of D is used up and leaves D as it is', () => {
    const p = dPlayer()
    void p.shots.play(spec({ beats: H7 }))
    const t0 = p.c.now()
    while (p.c.now() - t0 < 2300) p.c.frame(20) // 100 ms left
    expect(p.shots.press()).toBe(true)
    while (p.shots.running()) p.c.frame(20)
    expect(p.shots.stamp()!.endedAt! - t0).toBe(2400)
  })

  it('MA4: the push-in returns over all of D (400 ms on move) and is at rest, with no will-change, through the hold', () => {
    const H5: BeatTable = { A: 0, B: 400, C: 1150, D: 1500, end: 2400 } // DS §5.2 H5 full
    expect(pushInAt(1500, H5)).toBeCloseTo(motion.scale.pushIn, 9)
    expect(pushInAt(1700, H5)).toBeCloseTo(1 + (motion.scale.pushIn - 1) * (1 - curveOf(motion.ease.move)(0.5)), 9)
    expect(pushInAt(1900, H5)).toBe(1)
    expect(pushInAt(2100, H5)).toBe(1)
    const p = dPlayer()
    void p.shots.play(spec({ name: 'H5', beats: H5, pushIn: true }))
    const t0 = p.c.now()
    while (p.shots.running()) {
      p.c.frame(20)
      if (p.c.now() - t0 >= 1900 && p.shots.running()) expect(p.wrapper.style).toEqual({ transform: '', willChange: '' })
    }
    // a D shorter than 400 ms starts the return 400 ms before the end
    expect(pushInAt(2000, { A: 0, B: 400, C: 1200, D: 2200, end: 2400 })).toBeCloseTo(motion.scale.pushIn, 9)
    expect(pushInAt(2400, { A: 0, B: 400, C: 1200, D: 2200, end: 2400 })).toBe(1)
  })

  it('MA5: a Lite shot with 6 sparks throws 3 when its payoff is wired to the pool as the review wrote it', () => {
    const made: { frames: Keyframe[][] }[] = []
    const doc = {
      createElement: () => {
        const e = { className: '', style: {}, frames: [] as Keyframe[][], setAttribute: () => {}, remove: () => {}, animate: (f: Keyframe[]) => (e.frames.push(f), { finished: new Promise(() => {}) }) }
        made.push(e)
        return e
      },
    }
    const pool = createSparks({ ownerDocument: doc, appendChild: () => {} } as unknown as HTMLElement)
    const c = fakeClock()
    let thrown = -1
    const shots = createShots(createMotion(c.env), c.now, { onPayoff: ({ sparks }) => (thrown = pool.burst(0, 0, sparks)) })
    void shots.play(spec({ cuts: 'lite', sparks: 6 }))
    while (shots.running()) c.frame(16)
    expect(thrown).toBe(3)
    // outside a shot the caller cuts with sparkCount, once
    expect(pool.burst(0, 0, sparkCount(SPARK.perPayoff, 'lite'))).toBe(3)
  })

  it('m7: a shot with spotlight false never dims a group', () => {
    const p = dPlayer()
    void p.shots.play(spec({ name: 'H-BOND', spotlight: false }))
    while (p.shots.running()) {
      p.c.frame(20)
      expect(p.groups[0]!.style.opacity).toBe('')
    }
    expect(applyCuts({ cuts: 'none' }).spotlight).toBe(true)
    expect(applyCuts({ cuts: 'lite', spotlight: false }).spotlight).toBe(false)
  })
})

// W6-L35 (BUILD-LOG:204): in Still the hand appears and goes at once, so kit.css drops its 0.2 s opacity fade there
describe('the hand in Still (W6-L35)', () => {
  it('kit.css gives .fx-still .mb-finger no transition', async () => {
    const { readFileSync } = await import('node:fs')
    const kit = readFileSync(new URL('../src/kit/kit.css', import.meta.url), 'utf8')
    expect(kit).toMatch(/\.kit\.fx-still \.mb-finger\s*\{[^}]*transition:\s*none/)
  })
})
