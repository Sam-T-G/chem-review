// One staged moment on screen in four beats: A anticipation, B action, C payoff, D settle (DESIGN-SPEC
// §5.1, plan platform.md §2.2 `shot.ts` row). The module passes the beat table, the version (`full`,
// `short`, `end`) and the cut set (`none`, `lite`) it picked through its own `shotVersion`; this file
// runs the beats on the shared ticker of src/kit/motion.ts, with skip, the spotlight, the desktop
// push-in, the shared gaze and the hidden hand, and writes the beat stamps `__mo.shot()` returns.
// The kit is outside the MO `mo-motion` scan, so the shot grammar's own numbers are named here.
import { motion as tokens } from '../theme/tokens'
import { curveOf, type Motion } from './motion'

/** The shot grammar's numbers, each with its DESIGN-SPEC §5.1 line. */
export const SHOT = {
  /** "a full shot at most 2400 ms from commit to the next control's entrance" */
  fullCap: 2400,
  /** "short at most 900 ms" */
  shortCap: 900,
  /** "One named exception: H10 (2640 ms ...), capped at 3000 ms" (RULINGS m12, X2-M7) */
  longCap: 3000,
  /** "Skip: ... jumps to the end of C in one frame and runs D in 200 ms" */
  skipD: 200,
  /** "the next control ignores presses for 250 ms after D ends" */
  ignoreAfter: 250,
  /** "spotlight dims every non-subject group to 0.45 over t.fade (ease) in A" */
  dim: 0.45,
  /** "... and restores over 300 ms in D" */
  restore: 300,
  /** "Push-in (... move curve, at least 400 ms each way)" */
  pushMin: 400,
  /** "Words start 120 ms after C begins (P2)" */
  wordsAfterC: 120,
  /** MO rethink M5 (plan/rethink/DIRECTION.md §4, "Sam's answers" 2026-12-09, "Turn + small zoom"): the generalized
   *  push-in's top on a desktop in Full. The kit's default stays scale.pushIn for a module that passes no `pushTo`. */
  pushDesk: 1.1,
  /** The same answer's phone push-in: "the turn plus a 1.05 push-in on phones", Full only. */
  pushPhone: 1.05,
  /** DIRECTION §4 M6 A: "the tray tips 12° toward the atom view" during a bond payoff. Degrees. */
  tipBond: 12,
} as const

const ease = curveOf(tokens.ease.ease)
const move = curveOf(tokens.ease.move)

/** The one shot DS §5.1 lets run past the full cap. */
export const LONG_SHOTS: readonly string[] = ['H10']

export type ShotVersion = 'full' | 'short' | 'end'
export type ShotCuts = 'none' | 'lite'
export type Beat = 'A' | 'B' | 'C' | 'D'
/** Each beat's start in ms from the commit, and the end (the next control's entrance). */
export type BeatTable = { A: number; B: number; C: number; D: number; end: number }

export type ShotSpec = {
  name: string
  version: ShotVersion
  cuts: ShotCuts
  beats: BeatTable
  /** The shot asks for the push-in (DS §5.1: H5 full, H6 part 1, H7). */
  pushIn?: boolean
  /** Sparks at C, before cuts (6 for a bond-type payoff). */
  sparks?: number
  /** Confetti bursts at C, before cuts (H9: [34, 40]; H10: [40]). */
  confetti?: number[]
  /** Where the faced atoms look during A and B. */
  gaze?: { x: number; y: number }
  /** False for a shot with no spotlight (DS §5.2 H-BOND: "No spotlight, no push-in"). Default true. */
  spotlight?: boolean
}

/** The generalized push-in (MO rethink M5): how far the stage scales, where it scales from, and how far the board
 *  tips toward the atom view at the push-in's top. `origin` is a CSS transform-origin in the wrapper's own px. */
export type PushTo = { scale: number; tilt?: number; origin?: string | null; after?: number }

/** A cut-short ending (a skip, or a press during D): from the values on frame `at`, to rest over `ms`. */
export type Cut = { at: number; from: number; ms: number }

/** What the page does for a shot. Every callback is optional; the module wires the ones it uses. */
export type ShotStage = {
  /** The non-subject groups the spotlight dims, as elements whose style.opacity it writes. */
  dimmed?: () => { style: { opacity: string } }[]
  /** The wrapper that holds the SVG and the electron layer, for the push-in. */
  wrapper?: () => { style: { transform: string; willChange: string; transformOrigin?: string } } | null
  /** True on a desktop layout; with no `pushTo`, the push-in runs on a desktop only, at scale.pushIn. */
  desktop?: () => boolean
  /** The generalized push-in for a shot that asks for one (after Lite's cuts), or null for none. When given it
   *  decides alone, on any layout: the module picks the scale, the tilt and the origin (MO rethink M5). */
  pushTo?: (spec: ShotSpec) => PushTo | null
  /** The board's tip toward the atom view in degrees, each frame while a push-in with a tilt runs; 0 at rest. */
  tip?: (deg: number) => void
  onBeat?: (beat: Beat | 'end', spec: ShotSpec) => void
  /** At C: the sparks and confetti counts after cuts. */
  onPayoff?: (counts: { sparks: number; confetti: number[] }) => void
  /** Hidden for the whole shot. */
  setHand?: (hidden: boolean) => void
  /** The shared gaze target in A and B, then null. */
  setGaze?: (at: { x: number; y: number } | null) => void
}

/** What `__mo.shot()` returns: beat stamps are clock times (performance.now()). */
export type ShotStamp = {
  name: string
  version: ShotVersion
  cuts: ShotCuts
  beat: Beat | 'end' | null
  startedAt: number
  beats: Partial<Record<Beat, number>>
  skipped: boolean
  done: boolean
  endedAt: number | null
}

/** The cap a version's total must stay within. */
export function shotCap(name: string, version: ShotVersion): number {
  if (version === 'short') return SHOT.shortCap
  if (version === 'end') return 0
  return LONG_SHOTS.includes(name.split('.')[0] ?? name) ? SHOT.longCap : SHOT.fullCap
}

/** Problems with a beat table: beats out of order, or a total over its cap. Empty when it is fine. */
export function beatProblems(name: string, version: ShotVersion, b: BeatTable): string[] {
  const out: string[] = []
  if (version === 'end') return out
  if (b.A !== 0) out.push(`${name}: A starts at ${b.A}, not 0`)
  if (!(b.A <= b.B && b.B <= b.C && b.C <= b.D && b.D <= b.end)) out.push(`${name}: beats out of order`)
  const cap = shotCap(name, version)
  if (b.end > cap) out.push(`${name} ${version}: ${b.end} ms is over the ${cap} ms cap`)
  return out
}

/** Lite's cuts (DS §5.1, §6.4): no push-in, sparks and confetti halved, spotlight and every beat kept. */
/** The counts it returns are final: `onPayoff` hands them on, and `createSparks().burst` throws exactly that many. */
export function applyCuts(spec: Pick<ShotSpec, 'cuts' | 'pushIn' | 'sparks' | 'confetti' | 'spotlight'>): { pushIn: boolean; sparks: number; confetti: number[]; spotlight: boolean } {
  const lite = spec.cuts === 'lite'
  const half = (n: number) => (lite ? Math.floor(n / 2) : n)
  return { pushIn: !lite && !!spec.pushIn, sparks: half(spec.sparks ?? 0), confetti: (spec.confetti ?? []).map(half), spotlight: spec.spotlight !== false }
}

/**
 * The spotlight's opacity on a non-subject group at `t` ms from the commit: down to 0.45 over t.fade in A,
 * held, then back to 1 over 300 ms from D's start. After a cut at `cut.at` (a skip, or a press during D)
 * the restore runs on the same curve from the opacity `cut.from` it had on that frame, over `cut.ms`, so
 * nothing is dimmed when D ends.
 */
export function spotlightAt(t: number, b: BeatTable, cut?: Cut): number {
  if (cut && t >= cut.at) return cut.from + (1 - cut.from) * ease(Math.min(1, (t - cut.at) / cut.ms))
  const down = (at: number) => 1 - (1 - SHOT.dim) * ease((at - b.A) / tokens.t.fade)
  if (t < b.A) return 1
  if (t < b.D) return down(t)
  const low = down(b.D)
  return low + (1 - low) * ease((t - b.D) / Math.min(SHOT.restore, Math.max(1, b.end - b.D)))
}

/**
 * The push-in's scale at `t`: up to scale.pushIn on `move` over 400 ms from A; back to 1 on `move` over
 * 400 ms from D's start, then held at rest to the shot's end (DS §5.2 H5: "the push-in back over all of D
 * (400 ms on move)"). When D is shorter than 400 ms the return starts 400 ms before the end, so it is at
 * rest when the shot ends. After a cut it returns over `cut.ms` from where it was.
 */
export function pushInAt(t: number, b: BeatTable, cut?: Cut, top: number = tokens.scale.pushIn): number {
  if (cut && t >= cut.at) return cut.from + (1 - cut.from) * move(Math.min(1, (t - cut.at) / cut.ms))
  const up = (at: number) => 1 + (top - 1) * move((at - b.A) / SHOT.pushMin)
  const outStart = Math.max(b.A, Math.min(b.D, b.end - SHOT.pushMin))
  if (t < b.A) return 1
  if (t < outStart) return up(t)
  const peak = up(outStart)
  return peak + (1 - peak) * move((t - outStart) / SHOT.pushMin)
}

/**
 * The generalized push-in at `t` (MO rethink M5): the scale of `pushInAt` toward `to.scale`, and the tilt in degrees
 * that moves with it, so the board tips and pushes in on one curve and both are at rest together. `to.after` holds the
 * push-in at rest for that many ms from A, so the shot's own first frames (a film's clock starting) are not the frames
 * that start a new layer; the return from D is unchanged.
 */
export function pushInPose(t: number, b: BeatTable, to: PushTo, cut?: Cut): { scale: number; tilt: number } {
  const scale = pushInAt(t, pushBeats(b, to), cut, to.scale)
  const k = to.scale === 1 ? 0 : (scale - 1) / (to.scale - 1)
  return { scale, tilt: (to.tilt ?? 0) * k }
}

/** The beats the push-in runs on: A moved later by `to.after` (never past D). */
export function pushBeats(b: BeatTable, to: Pick<PushTo, 'after'>): BeatTable {
  return to.after ? { ...b, A: Math.min(b.D, b.A + to.after) } : b
}

export type Shots = ReturnType<typeof createShots>

/** The shot player for one module mount. One shot at a time; a new play ends the one before at its end. */
export function createShots(m: Motion, now: () => number, stage: ShotStage = {}) {
  let stamp: ShotStamp | null = null
  let ignoreUntil = -Infinity
  type Playing = { spec: ShotSpec; t0: number; cut: { at: number; opacity: number; scale: number; ms: number } | null; endAt: number; opacity: number; scale: number; finish: () => void; payoff: () => void }
  let current: Playing | null = null

  function play(spec: ShotSpec): Promise<void> {
    const problems = beatProblems(spec.name, spec.version, spec.beats)
    if (problems.length) throw new Error(problems.join('; '))
    if (current) current.finish()
    const t0 = now()
    const cuts = applyCuts(spec)
    const to: PushTo | null = !cuts.pushIn ? null : stage.pushTo ? stage.pushTo(spec) : (stage.desktop?.() ?? false) ? { scale: tokens.scale.pushIn } : null
    const pushIn = !!to && to.scale !== 1
    stamp = { name: spec.name, version: spec.version, cuts: spec.cuts, beat: null, startedAt: t0, beats: {}, skipped: false, done: false, endedAt: null }
    const s = stamp
    if (spec.version === 'end') {
      // the end frame only: no beat plays, nothing is dimmed or pushed
      s.beat = 'end'
      s.done = true
      s.endedAt = t0
      stage.onBeat?.('end', spec)
      ignoreUntil = t0
      return Promise.resolve()
    }
    const b = spec.beats
    let resolve!: () => void
    const done = new Promise<void>((r) => (resolve = r))
    let release = () => {}
    let stopJob = () => {}
    let paidOff = false
    const state: Playing = {
      spec,
      t0,
      cut: null,
      endAt: t0 + b.end,
      opacity: 1,
      scale: 1,
      finish: () => {},
      payoff: () => {
        if (paidOff) return
        paidOff = true
        stage.onPayoff?.({ sparks: cuts.sparks, confetti: cuts.confetti })
      },
    }
    const order: Beat[] = ['A', 'B', 'C', 'D']
    const enter = (beat: Beat, at: number) => {
      if (s.beats[beat] !== undefined) return
      s.beats[beat] = at
      s.beat = beat
      if (beat === 'A') {
        m.beginSample()
        stage.setHand?.(true)
        if (spec.gaze) stage.setGaze?.(spec.gaze)
      }
      if (beat === 'C') {
        stage.setGaze?.(null)
        state.payoff()
      }
      stage.onBeat?.(beat, spec)
    }
    // the push-in writes only what changed since the last frame, so a frame at the top of the push-in or at rest costs
    // the page nothing (MO rethink R2: H7's chip arrives on the film's own clock and must not wait for style work)
    let wrote: { transform: string; origin: string; tip: number } = { transform: '', origin: '', tip: 0 }
    const write = () => {
      const { opacity, scale } = state
      if (cuts.spotlight) for (const g of stage.dimmed?.() ?? []) g.style.opacity = opacity >= 1 ? '' : opacity.toFixed(3)
      if (!pushIn || !to) return
      const k = to.scale === 1 ? 0 : (scale - 1) / (to.scale - 1)
      const tip = to.tilt ? (k <= 0 ? 0 : to.tilt * k) : 0
      if (to.tilt && tip !== wrote.tip) stage.tip?.(tip)
      const w = stage.wrapper?.()
      if (!w) return
      const transform = scale === 1 ? '' : `scale(${scale.toFixed(4)})`
      const origin = scale === 1 || !to.origin ? '' : to.origin
      if (to.origin !== undefined && origin !== wrote.origin) w.style.transformOrigin = origin
      if (transform !== wrote.transform) {
        if (!wrote.transform || !transform) w.style.willChange = transform ? 'transform' : ''
        w.style.transform = transform
      }
      wrote = { transform, origin, tip }
    }
    let ended = false
    const end = (at: number) => {
      if (ended) return
      ended = true
      state.opacity = 1
      state.scale = 1
      write()
      s.beat = 'end'
      s.done = true
      s.endedAt = at
      ignoreUntil = at + SHOT.ignoreAfter
      stage.setHand?.(false)
      stage.setGaze?.(null)
      stage.onBeat?.('end', spec)
      release()
      stopJob()
      if (current === state) current = null
      resolve()
    }
    state.finish = () => end(now())
    const job = (t: number) => {
      const local = t - t0
      const c = state.cut
      if (c) {
        if (t >= state.endAt) {
          end(t)
          return false
        }
        state.opacity = cuts.spotlight ? spotlightAt(local, b, { at: c.at - t0, from: c.opacity, ms: c.ms }) : 1
        state.scale = pushIn ? pushInAt(local, pushBeats(b, to!), { at: c.at - t0, from: c.scale, ms: c.ms }, to!.scale) : 1
        write()
        return true
      }
      for (const beat of order) if (local >= b[beat]) enter(beat, t)
      if (local >= b.end) {
        end(t)
        return false
      }
      state.opacity = cuts.spotlight ? spotlightAt(local, b) : 1
      state.scale = pushIn ? pushInAt(local, pushBeats(b, to!), undefined, to!.scale) : 1
      write()
      return true
    }
    current = state
    release = m.hold(() => state.endAt)
    stopJob = m.add(job)
    enter('A', t0)
    return done
  }

  /**
   * A press on the board or the shot region, or Space or Enter. Returns true when the press is used up.
   * - Before D: jumps to the end of C in this frame and runs D in 200 ms (DS §5.1 skip).
   * - During D: the rest of D runs in min(what is left, 200 ms) on the same curves (lead ruling on review m3).
   * - Within 250 ms after a shot's D ends: ignored. Otherwise the press is not the shot's (false).
   */
  function press(): boolean {
    const t = now()
    const st = current
    if (!st) return t < ignoreUntil
    if (st.cut) return true
    const b = st.spec.beats
    const local = t - st.t0
    const left = st.endAt - t
    if (local >= b.D && left <= SHOT.skipD) return true
    if (local < b.D && stamp) {
      for (const beat of ['A', 'B', 'C'] as Beat[])
        if (stamp.beats[beat] === undefined) {
          stamp.beats[beat] = t
          stamp.beat = beat
          if (beat === 'C') st.payoff()
          stage.onBeat?.(beat, st.spec)
        }
      stamp.beats.D = t
      stamp.beat = 'D'
      stage.setGaze?.(null)
      stage.onBeat?.('D', st.spec)
    }
    const ms = Math.min(left, SHOT.skipD)
    st.cut = { at: t, opacity: st.opacity, scale: st.scale, ms }
    st.endAt = t + ms
    if (stamp) stamp.skipped = true
    return true
  }

  /** Space, Enter or a press on `region` calls press(); a used-up press goes no further. Returns the detach. */
  function listen(region: HTMLElement): () => void {
    const onPointer = (e: Event) => {
      if (press()) {
        e.stopPropagation()
        e.preventDefault()
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return
      if (press()) {
        e.stopPropagation()
        e.preventDefault()
      }
    }
    region.addEventListener('pointerdown', onPointer, true)
    region.ownerDocument.addEventListener('keydown', onKey, true)
    return () => {
      region.removeEventListener('pointerdown', onPointer, true)
      region.ownerDocument.removeEventListener('keydown', onKey, true)
    }
  }

  return {
    play,
    press,
    listen,
    /** The stamp for `__mo.shot()`: the last shot played, or null. */
    stamp: (): ShotStamp | null => (stamp ? { ...stamp, beats: { ...stamp.beats } } : null),
    running: () => current !== null,
    /** True while presses are ignored after a shot's D (250 ms). */
    ignoring: () => current === null && now() < ignoreUntil,
  }
}
