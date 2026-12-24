// mount(root, opts): the MO module on a page (plan platform.md §6.2). It builds the regions and the three part hosts,
// writes the token and timing custom properties on the root (cssVars() first, or the kit's .mo-spark has no
// background; BUILD-LOG 2026-11-27), wires the kit painter, the kit cue (no loop at rest), the kit term card, the motion
// kit (tier class, shared ticker), the shot director with its haptics and skip, throttleFeel, the safe-area probe
// (platform.md §5) and the test handle `window.__mo`, then mounts each part of ui/parts.ts with one PartCtx (plug.ts)
// and asks the parts for the handle's readers. Generic: W4b packages fill their part files, never this one.
// Frozen at W4a: the regions and hosts, the data-region and data-host names, and `MoHandle`.
// MO rethink R2 (lead's leave, docs/mo-rethink/SEAMS.md): the stage. The page sky (kit skyHtml), the floating top bar
// (the kit's back pill and tab switch: Lessons, Waves, Free build, Practice), the kit tray around the board and screen
// hosts (the camera: ui/director.ts createCamera writes data-mo-camera and data-mo-pivot on the root), and the
// director's camera half of the shots (the push-in on .mo .mo-stage, M6's tip and dim). MoHandle is unchanged: a check
// reads the camera from the root's data-mo-camera and data-mo-pivot and the computed transforms of
// .mo .mo-cam .mb-tray3d-turn (the tray's turn) and .mo .mo-stage (the push-in).
import { createCue, type CueFrame } from '../../../kit/cue'
import { ICON } from '../../../kit/html'
import { browserEnv, createMotion, showHud, throttleFeel, type FxState, type Motion } from '../../../kit/motion'
import { createPainter } from '../../../kit/painter'
import type { ShotStamp } from '../../../kit/shot'
import { skyHtml } from '../../../kit/sky'
import { createTermCard } from '../../../kit/termcard'
import { trayHtml, trayPerspective } from '../../../kit/tray'
import { cssVars, motion as tokens } from '../../../theme/tokens'
import * as actions from '../actions'
import { loadPieces } from '../art/pieces'
import { initialState, setTier, type State } from '../actions'
import type { Feel, Mode } from '../contract'
import { LESSON_IDS, type ShotContext } from '../flow'
import type { CheckReport, DiagramReport, HostName, Part, PartCtx, PartMotion, PickLike, Region, ShapeReport } from '../plug'
import { cueSelector } from '../cue'
import { createStore, type Store } from '../store'
import { ms, timingVars } from '../timing'
import * as words from '../words'
import { html, lessonTitle, markup } from '../words'
import { createCamera, createDirector } from './director'
import { lessonNote } from '../map/status'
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
  // the board's pictures (D-0055): fetched and decoded once, before the board shows
  loadPieces(root, ms('artCap'), off.signal)

  // the tabs (Sam's answers, lead call: Lessons, Waves, Free build, Practice; "Build" where the bar is 430 px or narrower)
  const TABS: readonly { mode: Mode; word: string; narrow?: string }[] = [
    { mode: 'lessons', word: 'w.nav.tab.lessons' },
    { mode: 'waves', word: 'w.nav.tab.waves' },
    { mode: 'build', word: 'w.nav.tab.build', narrow: 'w.nav.tab.build.narrow' },
    { mode: 'practice', word: 'w.nav.tab.practice' },
  ]
  const tab = (t: (typeof TABS)[number]) =>
    `<button type="button" role="tab" class="mo-tab" aria-selected="false" data-act="tab" data-mode="${t.mode}">` +
    (t.narrow ? `<span class="mo-tab-wide">${html(t.word as never)}</span><span class="mo-tab-narrow" aria-hidden="true">${html(t.narrow as never)}</span>` : html(t.word as never)) +
    '</button>'
  // the hosts stand on the tray's floor, so they turn with it (SEAMS.md "The camera contract")
  const hostsHtml = `<div class="mo-host" data-host="board"></div><div class="mo-host mo-screen" data-host="screen" hidden></div>`
  root.innerHTML = `
    <div class="mo-skybox" aria-hidden="true">${skyHtml({ page: true })}</div>
    <header class="mo-top" data-region="top"><button type="button" class="mb-back mo-back" data-act="back" aria-label="${html('w.nav.back')}">${ICON.back}<span>${html('w.nav.back')}</span></button><h1 class="mo-title mb-sr" id="mo-title">${html('w.home.title')}</h1><div class="mb-modes mo-modes" role="tablist" aria-labelledby="mo-title">${TABS.map(tab).join('')}</div></header>
    <section class="mo-board" data-region="board" aria-label="${html('w.mo.aria.board')}">
      <div class="mo-cam">${trayHtml({ view: 'atom', inner: hostsHtml })}</div>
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
  // the sky's bubbles join Lite's wind-down so the switch marks them (data-finishing) before fx-lite would cut them;
  // fadeSky below then fades them out (DIRECTION.md §4: "sky paused" in Lite; mo.css R2 holds the clouds and stops the
  // bubbles under fx-lite)
  const motion = createMotion(browserEnv(root, { bob: '[data-bob]', glow: '[data-glow]', bubble: '[data-bubble], .mb-sky .mb-bub' }), {
    search: location.search,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
  })
  const store = createStore(initialState(opts.start, opts.solved, motion.fx().tier))
  const stopDecide = motion.onDecide((fx) => store.update((s: State) => setTier(s, fx.tier)))
  // Sam's answers (2026-12-13, DIRECTION.md "Lite bubbles": "Fade out (Recommended)"): when a page that started in
  // Full drops to Lite, each sky bubble the wind-down marked stops its rise and fades out over t.fade, instead of
  // finishing a 17 to 26 s rise, so the page matches one that starts in Lite and comes to rest (shots H10's redraw
  // check). Its mark then comes off and mo.css's Lite rule takes it out. The clouds keep their pause.
  const fadeSky = () => {
    for (const el of root.querySelectorAll<HTMLElement>('.mb-sky .mb-bub[data-finishing]')) {
      const from = getComputedStyle(el).opacity
      for (const a of el.getAnimations()) a.pause()
      const fade = el.animate([{ opacity: from }, { opacity: 0 }], { duration: tokens.t.fade, easing: tokens.ease.ease, fill: 'forwards' })
      const done = () => {
        el.removeAttribute('data-finishing')
        fade.cancel()
      }
      fade.finished.then(done, done)
    }
  }
  const stopSkyFade = motion.onDecide((fx) => {
    if (fx.tier === 'lite') fadeSky()
  })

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
  // ---- the camera (MO rethink R2; DIRECTION.md §3.2, §4 M1, M5, M6, M8, M9)
  const cam = q('.mo-cam')
  const turn = () => cam.querySelector<HTMLElement>('.mb-tray3d-turn')
  const stageEl = () => hosts.board.querySelector<HTMLElement>('.mo-stage')
  /** A cue target on the board or its dock takes input (an orbital, a level, the bank): the board faces the student
   *  and nothing turns or pushes in (§3.2). */
  let partsIn = false
  const boardLive = () => {
    if (!partsIn) return false
    const name = ask(parts, (p) => p.cue?.())
    if (!name) return false
    // a group name ('slots', 'levels') glows each of its members (cue.ts cueSelector)
    return [...root.querySelectorAll(cueSelector(name))].some((el) => !!el.closest('.mo-board, .mo-dock'))
  }
  /** The subject's centre in the stage's own px: σ2p and π2p for H5's morph (board-and-sim.md §2.8), the atoms for a
   *  bond payoff (M6), else null (the stage's middle). Read at the shot's start, while the stage is at rest. */
  const subjectOrigin = (name: string): string | null => {
    // only the shots that name a subject read the page (a box read forces a layout on the commit's frame)
    if (name !== 'H5.morph' && name !== 'H-BOND' && name !== 'H3.forms') return null
    const st = stageEl()
    if (!st) return null
    const at = st.getBoundingClientRect()
    let boxes: { x: number; y: number; w: number; h: number }[] = []
    if (name === 'H5.morph') boxes = (ask(parts, (p) => p.diagram?.())?.levels ?? []).filter((v) => v.id === 'sigma2p' || v.id === 'pi2p').map((v) => v.box)
    else if (name === 'H-BOND' || name === 'H3.forms')
      boxes = [...st.querySelectorAll<HTMLElement>('[data-atom], .mo-tag')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => ({ x: r.left, y: r.top, w: r.width, h: r.height }))
    if (!boxes.length) return null
    const l = Math.min(...boxes.map((b) => b.x))
    const r = Math.max(...boxes.map((b) => b.x + b.w))
    const t = Math.min(...boxes.map((b) => b.y))
    const b = Math.max(...boxes.map((b) => b.y + b.h))
    return `${((l + r) / 2 - at.left).toFixed(1)}px ${((t + b) / 2 - at.top).toFixed(1)}px`
  }
  const director = createDirector({
    motion: motion as Motion,
    now: () => performance.now(),
    feel,
    desktop,
    stage: { setHand: () => cue.wake(), onBeat: (beat, spec) => camera.onBeat(beat, spec.name) },
    camera: {
      wrapper: stageEl,
      origin: subjectOrigin,
      // M6: the rest of the diagram dims (the SVG levels and the electrons; the atoms stay lit)
      dimmed: () => [...hosts.board.querySelectorAll<HTMLElement | SVGElement>('.mo-stage svg.mo-diagram, .mo-stage .mo-e-in')] as unknown as { style: { opacity: string } }[],
      // M6: the tray tips toward the atom view, about its middle; 0 gives the turn back to the camera's pose
      tip: (deg) => {
        const t = turn()
        if (!t || camera.view() !== 'diagram') return
        // data-mo-tip gives the tray its camera back while it tips (mo.css R2: the diagram view is flat otherwise)
        if (deg > 0) root.dataset.moTip = 'on'
        else delete root.dataset.moTip
        t.style.transform = deg > 0 ? `rotateX(${deg.toFixed(3)}deg)` : 'none'
      },
      live: boardLive,
    },
  })
  const camera = createCamera({
    root,
    tray: () => cam.querySelector<HTMLElement>('.mb-tray3d'),
    motion,
    tier: () => motion.fx().tier,
    // the map's picture: the screen host once R4 draws it there (SEAMS.md), the map's own board layer until then
    dive: {
      from: () => (!hosts.screen.hidden ? hosts.screen : root.querySelector<HTMLElement>('.mo-mapboard')),
      target: () => root.querySelector<HTMLElement>('[data-host="screen"]:not([hidden]) [data-next], .mo-mapboard .mo-maptray-floor'),
      layer: () => q('.mo-board'),
    },
    live: boardLive,
    raf: (cb) => void requestAnimationFrame(cb),
  })
  // the camera's perspective matches the Lewis camera for the board's height (tray.ts trayPerspective)
  const fitCam = () => cam.style.setProperty('--tray3d-persp', `${trayPerspective(q('.mo-board').clientHeight || 1).toFixed(1)}px`)
  const sizer = new ResizeObserver(fitCam)
  sizer.observe(q('.mo-board'))
  fitCam()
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
    // fix2 (land W4, 1360x840 Full): a foundations panel does not draw the map's lesson note, so map/part.ts puts it back
    // after each repaint, after the painter has measured where its pieces slide; every repaint (each + on F2-6's counter)
    // then slid the pieces by the note's height (145 px) and a press aimed at Check landed on the panel. The note goes
    // back here, before that measure, as map/part.ts showNote would put it, and a note already shown stays still
    marked: (name, el) => {
      if (name === 'panel') keepNote(el)
    },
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

  /** The map's lesson note (seam 12, map/status.ts) back at the top of a repainted panel that left it out. */
  let keptNote = ''
  function keepNote(el: HTMLElement) {
    const sc = el.querySelector<HTMLElement>('.mo-scroll')
    const drawn = sc?.querySelector<HTMLElement>('.mo-mapnote')
    if (drawn) keptNote = drawn.innerHTML
    const n = lessonNote()
    const s = store.getState()
    // fix3: map/part.ts showNote drops the note once the lesson has an answer; a repaint that runs before it does must
    // not put the note back for one frame (it slid H10's lineup at L14's gate, 1360x840)
    if (!sc || drawn || !n || !n.html || n.lesson !== s.lesson || Object.keys(s.answers).length > 0) return
    const note = document.createElement('div')
    note.className = n.html === keptNote ? 'mo-mapnote is-same' : 'mo-mapnote'
    note.innerHTML = n.html
    sc.prepend(note)
    keptNote = n.html
  }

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
  // the camera hears a change before the parts draw it (the dive copies the map's picture as it stood)
  store.subscribe((s) => camera.sync(s))
  // the tab switch: the current tab marked; a press runs setMode (from a lesson, by way of the map, as the map's own
  // links do)
  const tabs = [...root.querySelectorAll<HTMLElement>('.mo-tab')]
  const markTab = (s: State) => {
    for (const t of tabs) {
      const on = t.dataset.mode === s.mode
      if (t.getAttribute('aria-selected') !== String(on)) t.setAttribute('aria-selected', String(on))
    }
  }
  markTab(store.getState())
  store.subscribe(markTab)
  regions.top.addEventListener(
    'click',
    (e) => {
      const t = (e.target as Element).closest<HTMLElement>('.mo-tab')
      if (!t) return
      const mode = t.dataset.mode as Mode
      const s = store.getState()
      if (s.mode === mode && s.lesson === null) return
      store.set(actions.setMode(s.lesson !== null ? actions.toMap(s) : s, mode))
    },
    on,
  )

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
  partsIn = true
  camera.sync(store.getState())
  // after the parts drew: the guard for live input (DIRECTION.md §3.2)
  store.subscribe(() => camera.guard())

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
    camera.stop()
    sizer.disconnect()
    for (const run of [...runs]) run.stop()
    for (const t of teardowns.reverse()) t()
    off.abort()
    for (const stop of stopSkip) stop()
    stopDecide()
    stopSkyFade()
    stopHud()
    cue.stop()
    const w = window as unknown as { __mo?: MoHandle }
    if (w.__mo === handle) delete w.__mo
    root.innerHTML = ''
    root.classList.remove('mo', 'kit', 'fx-full', 'fx-lite', 'fx-still', 'mo-art', 'mo-artless')
  }
}
