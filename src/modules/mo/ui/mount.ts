// mount(root, opts): the MO module on a page (plan platform.md §6.2). It builds the regions and the three part hosts,
// writes the token and timing custom properties on the root (cssVars() first, or the kit's .mo-spark has no
// background; BUILD-LOG 2026-11-27), wires the kit painter, the kit cue (no loop at rest), the kit term card, the motion
// kit (tier class, shared ticker), the shot director with its haptics and skip, throttleFeel, the safe-area probe
// (platform.md §5) and the test handle `window.__mo`, then mounts each part of ui/parts.ts with one PartCtx (plug.ts)
// and asks the parts for the handle's readers. Generic: W4b packages fill their part files, never this one.
// Frozen at W4a: the regions and hosts, the data-region and data-host names, and `MoHandle`.
import { createCue, type CueFrame } from '../../../kit/cue'
import { browserEnv, createMotion, showHud, throttleFeel, type FxState, type Motion } from '../../../kit/motion'
import { createPainter } from '../../../kit/painter'
import type { ShotStamp } from '../../../kit/shot'
import { createTermCard } from '../../../kit/termcard'
import { cssVars } from '../../../theme/tokens'
import * as actions from '../actions'
import { initialState, setTier, type State } from '../actions'
import type { Feel, Mode } from '../contract'
import { LESSON_IDS, type ShotContext } from '../flow'
import type { CheckReport, DiagramReport, HostName, Part, PartCtx, PartMotion, PickLike, Region, ShapeReport } from '../plug'
import { createStore, type Store } from '../store'
import { ms, timingVars } from '../timing'
import * as words from '../words'
import { html, lessonTitle, markup } from '../words'
import { createDirector } from './director'
import { PARTS } from './parts'

export type MountOptions = {
  start: Mode
  solved: readonly string[]
  /** The saved place, unchecked: any JSON value or null. The place check (saved.ts, W5) reads it. */
  place: unknown
  onSolved: (ids: string[]) => void
  onPlace: (place: unknown) => void
  onExit: () => void
  onFeel: (kind: Feel) => void
}

/** The handle's shape (frozen at W4a). Reading and setup only; checks act through real input (MO5). */
export type MoHandle = {
  store: Store
  /** The data-cue name of the next action (contract.ts CueName), from the parts. */
  cue: () => string | null
  term: () => string | null
  showTerm: (id: string) => boolean
  diagram: () => DiagramReport
  checks: () => CheckReport
  shape: () => ShapeReport
  shot: () => ShotStamp | null
  motion: { readonly busy: boolean }
  fx: () => FxState
  /** The four env(safe-area-inset-*) values the probe reads, in px. */
  safeArea: () => { top: number; right: number; bottom: number; left: number }
  /** Setup for timing checks: play a shotVersion pick on the director. */
  play: (pick: PickLike, opts?: { variant?: string; quiet?: boolean; context?: ShotContext }) => Promise<void>
  /** The part ids mounted, in order. */
  parts: () => string[]
}

const NOTHING: CueFrame = { halos: [], hand: null, carry: null, line: null }
const NO_DIAGRAM: DiagramReport = { levels: [], copies: [] }
const NO_SHAPE: ShapeReport = { open: null, frames: 0, contexts: 0, combineDone: false }

/** The first part's answer that is there (not null, not an empty list). */
function ask<T>(parts: readonly Part[], read: (p: Part) => T | null | undefined): T | null {
  for (const p of parts) {
    const v = read(p)
    if (v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0)) return v
  }
  return null
}

/** The lesson map placeholder until W5's map/ lands: the heading, the lede and the lesson titles. */
function mapHtml(): string {
  const rows = LESSON_IDS.filter((id) => id !== 'X1' && id !== 'X2')
    .map((id) => `<li class="mo-piece" data-lesson="${id}">${markup(lessonTitle(id))}</li>`)
    .join('')
  return `<h2 class="mo-piece">${html('w.map.title')}</h2><p class="mo-piece mo-lede">${html('w.map.lede')}</p><ul class="mo-lessons">${rows}</ul>`
}

export function mount(root: HTMLElement, opts: MountOptions, parts: readonly Part[] = PARTS): () => void {
  // mo is this module's own class, kit the shared kit's; never mb (MO4)
  root.classList.add('mo', 'kit')
  for (const [name, value] of Object.entries({ ...cssVars(), ...timingVars() })) root.style.setProperty(name, value)
  const off = new AbortController()
  const on = { signal: off.signal }

  root.innerHTML = `
    <header class="mo-top" data-region="top"><button type="button" class="mb-btn mb-btn-quiet mo-back" data-act="back">${html('w.nav.back')}</button><h1 class="mo-title">${html('w.home.title')}</h1></header>
    <section class="mo-board" data-region="board" aria-label="${html('w.mo.aria.board')}">
      <div class="mo-host" data-host="board"></div>
      <div class="mo-host mo-screen" data-host="screen" hidden></div>
      <div class="mo-ledger" data-region="ledger"></div>
      <ul class="mo-checks" data-region="checks" aria-label="${html('w.mo.aria.checks')}"></ul>
      <div class="mo-dock" data-region="dock"></div>
    </section>
    <aside class="mo-panel" data-region="panel" aria-label="${html('w.mo.aria.panel')}"><div class="mo-scroll"></div></aside>
    <div class="mo-sheet" data-host="sheet" hidden></div>
    <div class="mb-fx" aria-hidden="true"></div>
    <div class="mb-termscrim" hidden></div>
    <div class="mb-termcard" role="dialog" aria-modal="false" tabindex="-1" hidden></div>
    <div class="mo-safe-probe" aria-hidden="true"></div>
    <div class="mo-live" role="status" aria-live="polite"></div>`
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!
  const regions: Record<Region, HTMLElement> = { top: q('.mo-top'), ledger: q('.mo-ledger'), checks: q('.mo-checks'), dock: q('.mo-dock'), panel: q('.mo-panel') }
  const hosts: Record<HostName, HTMLElement> = { board: q('[data-host="board"]'), screen: q('[data-host="screen"]'), sheet: q('[data-host="sheet"]') }
  const fxLayer = q('.mb-fx')
  const probe = q('.mo-safe-probe')
  const opened = performance.now()

  // the tier: a ?fx= pin, then reduced motion, then the hardware hint; the kit sets fx-* on the root
  const nav = navigator as Navigator & { deviceMemory?: number }
  const motion = createMotion(browserEnv(root), {
    search: location.search,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
  })
  const store = createStore(initialState(opts.start, opts.solved, motion.fx().tier))
  const stopDecide = motion.onDecide((fx) => store.update((s: State) => setTier(s, fx.tier)))

  // haptics: one per event, at most one per feelGap (DS §4.10); none after the module leaves
  let alive = true
  const throttled = throttleFeel<Feel>(opts.onFeel, ms('feelGap'))
  const feel = (kind: Feel) => {
    if (alive) throttled(kind)
  }

  // the tweens and springs parts start, so leaving stops them with the shot (review w4a minor 1)
  const runs = new Set<{ stop(): void }>()
  const partMotion: PartMotion = {
    tween: (t, curve, onUpdate) => {
      const run = motion.tween(t, curve, onUpdate)
      runs.add(run)
      void run.done.then(() => runs.delete(run))
      return run
    },
    busy: () => motion.busy(),
    fx: () => motion.fx(),
  }

  const desktop = () => window.matchMedia('(min-width: 881px)').matches
  const director = createDirector({ motion: motion as Motion, now: () => performance.now(), feel, desktop, stage: { setHand: () => cue.wake() } })
  // the skip: a press on the board or on the panel's shot region, Space or Enter (DS §5.1; review w4a R2-m1)
  const stopSkip = [director.listen(q('.mo-board')), director.listen(regions.panel)]

  const busy = () => motion.busy() || director.running() || parts.some((p) => p.busy?.() === true)
  // the glow and the hand: the kit's, drawn on changes with no loop at rest in any tier, and followed per frame
  // only while something moves (DS §6.3 "Cue loop", §6.4; M-0032)
  const cue = createCue({ root, layer: fxLayer, target: (now, box, free) => ask(parts, (p) => p.cueFrame?.(now, box, free)) ?? NOTHING, busy })

  // the text transitions (D-0019)
  const painter = createPainter<Region>({
    root,
    fx: fxLayer,
    regions,
    pieces: { panel: '.mo-piece', ledger: '.mo-piece', dock: '.mo-piece' },
    oneShot: '.mo-piece',
    slidesToo: '',
    rows: '.mo-row',
    scroller: '.mo-scroll',
    view: (name, el) => (name === 'panel' ? el.querySelector('.mo-scroll') : null),
    calm: motion.fx().tier === 'still',
    opened,
    // W6 (w6-code #6): the focused control is gone or disabled after a redraw: focus goes to the panel's first control
    // of the step on screen (or the foot's Next), never to the page
    focusLost: (name, el) => {
      if (name !== 'panel') return
      const steps = el.querySelectorAll<HTMLElement>('.mo-step')
      const scope = steps[steps.length - 1] ?? el
      const go = [...scope.querySelectorAll<HTMLElement>('button[data-act]:not([disabled]), input[data-act]:not([disabled])'), ...el.querySelectorAll<HTMLElement>('.mo-foot:not([disabled])')][0]
      go?.focus({ preventScroll: true })
    },
  })

  const terms = createTermCard<string, unknown>({
    root,
    panel: regions.panel,
    card: q('.mb-termcard'),
    scrim: q('.mb-termscrim'),
    picture: (pic, label) => ask(parts, (p) => p.termPicture?.(pic, label)) ?? '',
    home: () => regions.panel.querySelector<HTMLElement>('.mo-scroll'),
  })

  painter.paint('panel', `<div class="mo-scroll">${mapHtml()}</div>`, true)
  q('.mo-back').addEventListener('click', () => opts.onExit(), on)
  store.subscribe(() => cue.wake())

  // M-3D-R (D13): the one polite live region; emptied first and filled on the next frame, so the same line said twice
  // is heard twice
  const live = q('.mo-live')
  let liveFrame = 0
  const announce = (text: string) => {
    cancelAnimationFrame(liveFrame)
    live.textContent = ''
    liveFrame = requestAnimationFrame(() => (live.textContent = text))
  }
  off.signal.addEventListener('abort', () => cancelAnimationFrame(liveFrame))

  const ctxFor = (p: Part): PartCtx => ({
    root,
    host: p.host ? hosts[p.host] : null,
    hosts,
    regions,
    fx: fxLayer,
    store,
    actions,
    words,
    painter,
    cue: { wake: () => cue.wake() },
    terms,
    shots: director,
    motion: partMotion,
    feel,
    onSolved: opts.onSolved,
    onPlace: opts.onPlace,
    onExit: opts.onExit,
    place: opts.place,
    signal: off.signal,
    announce,
  })
  const teardowns = parts.map((p) => p.mount(ctxFor(p)) ?? (() => {}))

  const px = (v: string) => parseFloat(v) || 0
  const safeArea = () => {
    const s = getComputedStyle(probe)
    return { top: px(s.paddingTop), right: px(s.paddingRight), bottom: px(s.paddingBottom), left: px(s.paddingLeft) }
  }
  const stopHud = motion.fx().hud ? showHud(root, motion, safeArea) : () => {}

  const handle: MoHandle = {
    store,
    cue: () => ask(parts, (p) => p.cue?.()),
    term: () => terms.open()?.id ?? null,
    showTerm: (id) => parts.some((p) => p.showTerm?.(id) === true),
    diagram: () => ask(parts, (p) => p.diagram?.()) ?? NO_DIAGRAM,
    checks: () => ask(parts, (p) => p.checks?.()) ?? [],
    shape: () => ask(parts, (p) => p.shape?.()) ?? NO_SHAPE,
    shot: () => director.stamp(),
    motion: {
      get busy() {
        return busy()
      },
    },
    fx: () => motion.fx(),
    safeArea,
    play: (pick, o) => director.play(pick, o),
    parts: () => parts.map((p) => p.id),
  }
  ;(window as unknown as { __mo?: MoHandle }).__mo = handle

  return () => {
    // leaving stops every shot, tween and haptic first, then the parts, then the kit pieces (review w4a minor 1)
    alive = false
    director.stop()
    for (const run of [...runs]) run.stop()
    for (const t of teardowns.reverse()) t()
    off.abort()
    for (const stop of stopSkip) stop()
    stopDecide()
    stopHud()
    cue.stop()
    const w = window as unknown as { __mo?: MoHandle }
    if (w.__mo === handle) delete w.__mo
    root.innerHTML = ''
    root.classList.remove('mo', 'kit', 'fx-full', 'fx-lite', 'fx-still')
  }
}
