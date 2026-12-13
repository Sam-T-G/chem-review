// The module's shot player around the kit's createShots (src/kit/shot.ts): it plays a shotVersion pick with the beat
// table of ui/shots.ts, fires the row's haptics (ShotRow.feel, DS §4.10, §5.2; review w4a M1), plays a `then` pick
// where the first one ends (H9.lead then H10 on L14's gate), and stops everything it started when the module leaves:
// the running shot, its ticker jobs and holds, and any haptic still to come (review w4a minor 1). No DOM of its own,
// so tests/mo-flow drives it on a fake clock.
// MO rethink R2 (plan/rethink/DIRECTION.md §3.2, §4 M1, M5, M6, M8, M9; docs/mo-rethink/SEAMS.md "The camera contract")
// adds the camera: the push-in generalized (scale, origin, tilt) for every push-in row through one writer, M6's dim,
// the view rule (`cameraOf`) and the pivot between the atom view and the diagram view (`createCamera`), which writes
// `data-mo-camera` and `data-mo-pivot` on the module root for the parts and the checks to read.
import type { Motion, Tier } from '../../../kit/motion'
import { createShots, SHOT, type PushTo, type ShotSpec, type ShotStage } from '../../../kit/shot'
import { setTrayPose, trayPose, viewPose, type TrayView } from '../../../kit/tray'
import { motion as tokens } from '../../../theme/tokens'
import type { State } from '../actions'
import type { Feel } from '../contract'
import type { ShotContext } from '../flow'
import type { PickLike, ShotPlayer } from '../plug'
import { ms } from '../timing'
import { beatsOf, feelsAt, M6_SHOTS, shotName, shotRow, type ShotPick } from './shots'

export type Director = ShotPlayer & {
  /** Space, Enter or a press on `region` skips the running shot (DS §5.1). Returns the detach. */
  listen: (region: HTMLElement) => () => void
  /** The module leaves: cancel the running shot, its jobs and holds; no haptic fires after this. */
  stop: () => void
}

/** What the camera half of a shot touches on the page (MO rethink M5, M6). All optional, so a test can leave it out. */
export type DirectorCamera = {
  /** The element the push-in scales: `.mo .mo-stage` (the checks read its transform). */
  wrapper: () => { style: { transform: string; willChange: string; transformOrigin?: string } } | null
  /** The subject's centre in the wrapper's own px as a CSS transform-origin, or null for the wrapper's middle. */
  origin?: (name: string) => string | null
  /** The rest of the diagram, which M6 dims to 0.45 (SHOT.dim). */
  dimmed?: () => { style: { opacity: string } }[]
  /** The board's tip toward the atom view in degrees, during M6. */
  tip?: (deg: number) => void
  /** True while a cue target on the board takes input: then no push-in starts (DIRECTION.md §3.2). */
  live?: () => boolean
}

export function createDirector(o: { motion: Motion; now: () => number; feel: (kind: Feel) => void; stage?: ShotStage; desktop?: () => boolean; camera?: DirectorCamera }): Director {
  let alive = true
  const jobs = new Set<() => void>()
  const holds = new Set<() => void>()
  // the kit's shot player runs on this view of the ticker, so every job and hold it starts can be taken back
  const tracked: Motion = {
    ...o.motion,
    add: (job) => {
      const stop = o.motion.add(job)
      const take = () => {
        jobs.delete(take)
        stop()
      }
      jobs.add(take)
      return take
    },
    hold: (until) => {
      const release = o.motion.hold(until)
      const take = () => {
        holds.delete(take)
        release()
      }
      holds.add(take)
      return take
    },
  }
  let playing: { pick: ShotPick; variant?: string; quiet: boolean; context?: ShotContext } | null = null
  const fire = (at: 'C' | 'end') => {
    if (!alive || !playing || playing.quiet) return
    for (const kind of feelsAt(playing.pick, at, playing.variant, playing.context)) o.feel(kind)
  }
  const cam = o.camera
  const desk = () => (o.desktop ?? o.stage?.desktop)?.() ?? false
  const isM6 = (name: string) => M6_SHOTS.includes(name)
  const camStage: ShotStage = !cam
    ? {}
    : {
        wrapper: cam.wrapper,
        // M6's dim is the camera half of the bond payoff on a desktop board (DIRECTION §4 M6, approved with "Sam's answers"
        // 2026-12-09); other shots' spotlights stay the parts' own. A phone keeps the payoff in the panel head ("Sam's answers" 2026-12-11, "Panel head on
        // phones"), so its board does not dim, tip or push in for it
        dimmed: () => (playing && isM6(shotName(playing.pick)) && desk() ? (cam.dimmed?.() ?? []) : []),
        tip: cam.tip,
        // M5: 1.1 on a desktop, 1.05 on a phone ("Sam's answers" 2026-12-09, "Turn + small zoom"); Lite's cuts have
        // already taken the push-in away; M6 adds the 12° tip; none while a board target takes input (§3.2)
        pushTo: (spec: ShotSpec): PushTo | null => {
          if (cam.live?.()) return null
          if (isM6(spec.name) && !desk()) return null
          // (the push-in leaves the shot's first frames to the film's own clock: timing.ts pushAfter)
          return { scale: desk() ? SHOT.pushDesk : SHOT.pushPhone, tilt: isM6(spec.name) ? SHOT.tipBond : 0, origin: cam.origin?.(spec.name) ?? null, after: ms('pushAfter') }
        },
      }
  const shots = createShots(tracked, o.now, {
    ...o.stage,
    ...camStage,
    desktop: o.desktop ?? o.stage?.desktop,
    onBeat: (beat, spec) => {
      if (!alive) return
      if (beat === 'C') fire('C')
      if (beat === 'end') fire('end')
      o.stage?.onBeat?.(beat, spec)
    },
    onPayoff: (counts) => {
      if (alive) o.stage?.onPayoff?.(counts)
    },
  })

  async function play(pick: PickLike, opts: { variant?: string; quiet?: boolean; context?: ShotContext } = {}): Promise<void> {
    if (!alive) return
    const p = pick as ShotPick
    const row = shotRow(p.play, p.part)
    const beats = beatsOf(p, opts.variant) ?? { A: 0, B: 0, C: 0, D: 0, end: 0 }
    playing = { pick: p, variant: opts.variant, quiet: !!opts.quiet, context: opts.context }
    await shots.play({
      name: shotName(p),
      version: p.version,
      cuts: p.cuts ?? 'none',
      beats,
      pushIn: row?.pushIn,
      sparks: row ? (o.desktop?.() === false && row.phoneSparks !== undefined ? row.phoneSparks : row.sparks) : undefined,
      confetti: row?.confetti ? [...row.confetti] : undefined,
      spotlight: row?.spotlight,
    })
    if (p.then && alive) await play(p.then, { quiet: opts.quiet, context: opts.context })
  }

  return {
    play,
    press: () => shots.press(),
    listen: (region) => shots.listen(region),
    stamp: () => shots.stamp(),
    beats: (pick, variant) => beatsOf(pick as ShotPick, variant),
    running: () => shots.running(),
    stop: () => {
      alive = false
      playing = null
      for (const take of [...jobs]) take()
      for (const take of [...holds]) take()
    },
  }
}

// ---------------------------------------------------------------------------------------------
// The camera's two views and the pivot between them (MO rethink R2; DIRECTION.md §3.2, §4 M1, M8, M9; SEAMS.md)

export type CameraView = TrayView

/** The lesson that opens free build (free/model.ts FREE_OPENS; terms-and-nav.md §9.4). */
const FREE_OPENS = 'L3'

/**
 * The view a screen stands in, from the store's state (SEAMS.md "The camera contract"). Atom view: the lesson map, a
 * lesson whose gate closed (H9, H10 and the done screen: no entry, no step, no screen), the practice home and picker,
 * and free build while it is locked. Every other screen is the diagram view. `practice` is the Practice tab's screen
 * as its part marks it on the root (`data-mo-practice`), since the store holds no entry on the home, the picker, the
 * quiz or a series alike. The species-open film and the guard for live input are `createCamera`'s.
 * A level's 3D card open (`view.shape`, opened by a press on the level's name on the board) is the diagram view on
 * every tab: the card's sheet moves the diagram up by its own px so the lit row stays in view (orbital3d/part.ts
 * placePhone), which holds only on the flat board (§3.2: the student works on the diagram; fix1 2026-12-12, on the
 * turned tray a 126 px move lifted the row 116 px and the sheet covered it).
 */
export function cameraOf(s: Pick<State, 'mode' | 'lesson' | 'entry' | 'step' | 'screen' | 'solved'> & { view?: { shape?: string | null } }, practice?: string): CameraView {
  if (s.view?.shape) return 'diagram'
  if (s.mode === 'lessons') return s.lesson === null || (s.entry === null && s.step === null && s.screen === null) ? 'atom' : 'diagram'
  if (s.mode === 'practice') return s.entry === null && (practice === undefined || practice === 'home' || practice === 'picker') ? 'atom' : 'diagram'
  if (s.mode === 'build') return s.solved.includes(FREE_OPENS) ? 'diagram' : 'atom'
  return 'diagram'
}

/** How the camera moves to a new view: the pivot (M1), the pivot after the map's dive (M9), at H9's B (M8), or at once. */
export type CameraMove = { to: CameraView; how: 'pivot' | 'dive' | 'h9' | 'cut' }

/**
 * What a store change does to the camera (pure, so tests/mo-motion drives it). `was` is the state before the change.
 * - A guided molecule opens (the species changes while a lesson is open): the pivot from the atom view, once per
 *   molecule; from the map in Full it follows the dive (M9).
 * - A lesson's gate closes (the atom view with the lesson still open): back to the atom view on H9's clock (M8).
 * - Any other change of view (a tab, the map's back): at once, with no film.
 * Null: the camera stays where it is.
 */
export function cameraMove(was: Pick<State, 'mode' | 'lesson' | 'species' | 'entry' | 'step' | 'screen' | 'solved'> | null, now: Pick<State, 'mode' | 'lesson' | 'species' | 'entry' | 'step' | 'screen' | 'solved'> & { view?: { shape?: string | null } }, at: CameraView, practice?: string): CameraMove | null {
  const to = cameraOf(now, practice)
  const opened = now.mode === 'lessons' && now.lesson !== null && now.species !== null && (was === null || was.species !== now.species || was.lesson !== now.lesson || was.mode !== now.mode)
  if (opened && to === 'diagram') return { to, how: was !== null && was.mode === 'lessons' && was.lesson === null ? 'dive' : 'pivot' }
  if (to === at) return null
  if (to === 'atom' && now.mode === 'lessons' && now.lesson !== null && was !== null && was.mode === 'lessons' && was.lesson === now.lesson) return { to, how: 'h9' }
  return { to, how: 'cut' }
}

/** The dive's scale (DIRECTION.md §4 M9: "the camera dives 1.25 into the up-next picture"). */
export const DIVE_SCALE = 1.25

export type Camera = {
  /** Called on every store change, before the parts draw (the dive copies the map's picture as it was). */
  sync: (s: State) => void
  /** After the parts drew: a cue target on the board takes input, so the board faces the student at once (§3.2). */
  guard: () => void
  /** The director's beats: H9's B starts the pivot back to the atom view (M8). */
  onBeat: (beat: string, name: string) => void
  /** The view the camera is in (`atom` while the tray is turned at all) and whether the pivot plays. */
  view: () => CameraView
  pivoting: () => boolean
  stop: () => void
}

/**
 * The camera on the page. It turns the kit tray (`setTrayPose`) between pose 1 (atom view) and pose 0 (diagram view,
 * no transform at all) and writes on the root, from the store's state alone:
 *   data-mo-camera="atom|diagram": atom while the tray is turned at all, diagram only at pose 0;
 *   data-mo-pivot="on": while the pivot plays (motion.t.pivot on ease.move), removed at its end.
 * Lite keeps the pivot and the H9 turn; Still sets the end pose at once and never writes data-mo-pivot (DIRECTION §4).
 * The dive (M9) plays in Full only: a copy of the map's screen scales 1.25 into the up-next picture and fades.
 */
export function createCamera(o: {
  root: HTMLElement
  tray: () => HTMLElement | null
  motion: Pick<Motion, 'tween'>
  tier: () => Tier
  /** The screen host, its picture to dive into, and where the copy goes (MO9's dive, M9). */
  dive?: { from: () => HTMLElement | null; target: () => HTMLElement | null; layer: () => HTMLElement | null }
  /** True while a cue target on the board takes input: the board faces the student then (DIRECTION §3.2). */
  live?: () => boolean
  /** The next frame (requestAnimationFrame), to look again once the parts have drawn. */
  raf?: (cb: () => void) => void
}): Camera {
  let pose = 1
  let view: CameraView = 'atom'
  let at: State | null = null
  let run: { stop(): void } | null = null
  let diveRun: { stop(): void } | null = null
  let diveCopy: HTMLElement | null = null
  let waitFor: CameraView | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let guardQueued = false
  /** The view a running pivot ends in. */
  let runTo: CameraView | null = null

  const write = (k: number) => {
    pose = k
    const tray = o.tray()
    if (tray) setTrayPose(tray, k)
    const v: CameraView = k > 0 ? 'atom' : 'diagram'
    view = v
    if (o.root.dataset.moCamera !== v) o.root.dataset.moCamera = v
  }
  const clearWait = () => {
    if (timer !== null) clearTimeout(timer)
    timer = null
    waitFor = null
  }
  const endPivot = () => {
    run?.stop()
    run = null
    runTo = null
    delete o.root.dataset.moPivot
  }
  /** At once: the end pose, no film (Still, a tab change, the guard). */
  const cut = (to: CameraView) => {
    clearWait()
    endPivot()
    write(viewPose(to))
  }
  /** The pivot (M1): from the pose it is at to the view's pose over motion.t.pivot on ease.move. */
  const pivot = (to: CameraView) => {
    clearWait()
    endPivot()
    if (o.tier() === 'still') return write(viewPose(to))
    const a = pose
    const b = viewPose(to)
    if (a === b) return write(b)
    // the guard: a cue target on the board takes input, so the board faces the student now (§3.2)
    if (o.live?.()) return cut('diagram')
    o.root.dataset.moPivot = 'on'
    const r = o.motion.tween(tokens.t.pivot, tokens.ease.move, (p) => {
      if (p < 1 && o.live?.()) return cut('diagram')
      write(a + (b - a) * p)
      if (p >= 1 && run === r) {
        run = null
        runTo = null
        delete o.root.dataset.moPivot
      }
    })
    run = r
    runTo = to
  }
  const later = (to: CameraView, wait: number, then: () => void) => {
    clearWait()
    waitFor = to
    timer = setTimeout(() => {
      timer = null
      waitFor = null
      then()
    }, wait)
    // the parts draw after this store change; if what they drew puts a cue target on the board, the board faces the
    // student at once rather than after the wait (§3.2)
    o.raf?.(() => {
      if (waitFor === to && o.live?.()) cut('diagram')
    })
  }
  /** M9: a copy of the map's screen scales into the up-next picture and fades, over the dive's time on ease.move. */
  const dive = () => {
    diveRun?.stop()
    diveCopy?.remove()
    const from = o.dive?.from()
    const layer = o.dive?.layer()
    if (!from || !layer || from.hidden) return
    const box = from.getBoundingClientRect()
    if (box.width === 0 || box.height === 0) return
    const host = layer.getBoundingClientRect()
    const pic = o.dive?.target()?.getBoundingClientRect()
    const copy = from.cloneNode(true) as HTMLElement
    copy.removeAttribute('data-host')
    // (its own class would follow the parts' view rules and hide it; the copy keeps the box and padding as drawn)
    copy.removeAttribute('class')
    copy.style.padding = getComputedStyle(from).padding
    // the copy is a picture only: no cue name, action, id or key the parts and the checks look up
    for (const el of [copy, ...copy.querySelectorAll<HTMLElement>('[data-cue], [data-act], [id], [data-k]')]) for (const n of ['data-cue', 'data-act', 'id', 'data-k']) el.removeAttribute(n)
    copy.setAttribute('aria-hidden', 'true')
    copy.inert = true
    copy.classList.add('mo-dive')
    copy.style.left = `${box.left - host.left}px`
    copy.style.top = `${box.top - host.top}px`
    copy.style.width = `${box.width}px`
    copy.style.height = `${box.height}px`
    if (pic && pic.width > 0) copy.style.transformOrigin = `${pic.left + pic.width / 2 - box.left}px ${pic.top + pic.height / 2 - box.top}px`
    layer.append(copy)
    diveCopy = copy
    const r = o.motion.tween(ms('dive'), tokens.ease.move, (p) => {
      copy.style.transform = `scale(${(1 + (DIVE_SCALE - 1) * p).toFixed(4)})`
      copy.style.opacity = (1 - p).toFixed(3)
      if (p >= 1 && diveRun === r) {
        copy.remove()
        diveCopy = null
        diveRun = null
      }
    })
    diveRun = r
  }

  write(1)
  return {
    sync(s) {
      const practice = o.root.dataset.moPractice
      // the view the camera is in or on its way to: a waiting turn's or a running pivot's end, else where it stands
      const move = cameraMove(at, s, waitFor ?? runTo ?? view, practice)
      at = s
      // (the guard for live input runs after the parts have drawn this change: `guard`, and each frame of the pivot)
      if (!move) return
      const still = o.tier() === 'still'
      if (still || move.how === 'cut') return cut(move.to)
      // M8: the turn starts at H9's B (onBeat), or A's length after the gate closed when H9's B comes later or not at all
      if (move.how === 'h9') return later(move.to, ms('h9Wait'), () => pivot(move.to))
      // a molecule opens: the atom view first (its film: the atoms drop, M2), then the pivot; after the dive from the
      // map in Full (M9)
      endPivot()
      write(1)
      const dived = move.how === 'dive' && o.tier() === 'full'
      if (dived) dive()
      later(move.to, ms('pivotAfter') + (dived ? ms('dive') : 0), () => pivot(move.to))
    },
    guard() {
      // on the next frame, once the parts' redraws are in, so the look forces no layout inside a store change
      if (guardQueued || !(pose !== 0 || run || waitFor)) return
      guardQueued = true
      const look = () => {
        guardQueued = false
        if ((pose !== 0 || run || waitFor) && o.live?.()) cut('diagram')
      }
      if (o.raf) o.raf(look)
      else look()
    },
    onBeat(beat, name) {
      if (waitFor === 'atom' && beat === 'B' && /^H(9|10)\b/.test(name)) pivot('atom')
    },
    view: () => view,
    pivoting: () => run !== null,
    stop() {
      clearWait()
      endPivot()
      diveRun?.stop()
      diveCopy?.remove()
    },
  }
}

/** The tray's turn as tray.ts draws it at a pose, for a check or a test that reads the camera. */
export const cameraPose = (k: number) => trayPose(k)
