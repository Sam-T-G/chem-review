// The 3D shape part (W4b, M-3D): the orbital-shape card in the sheet host (plan board-and-sim.md §8, platform.md §7,
// DS §6.1 rule 10). The card opens when `view.shape` names a level (M-DIAG's name label sets it through `setView`), on
// the level's flat poster at once; `three` and scene.ts load through a dynamic import() at warm-up, and the canvas
// fades in over the poster when its first frame is drawn. One WebGL context for the module, made at warm-up and
// reused for every level; the render loop stops on close and while the page is hidden; disposed on unmount, 60 s
// after the card closes, or 30 s after the page hides. Desktop: a 300 × 260 card in the board beside the MO column.
// Phone: a sheet over the panel that slides up in the tap's frame. Reader: `__mo.shape()`.
import { orbHtml } from '../../../kit/greek'
import { ballStyle, type BallSym } from '../../../theme/balls'
import { motion as tokens } from '../../../theme/tokens'
import type { LevelId } from '../../../chem/mo'
import type { State } from '../actions'
import { definePart, type PartCtx, type ShapeReport } from '../plug'
import { ms } from '../timing'
import { cardBlocked, cardWords, combineBeats, SHOW_3D, shownOrbital, type CardWords } from './card'
import type { OrbitalScene } from './scene'
import { SHOT } from '../../../kit/shot'
import { aoPairSvg, posterSvg, posterTagSpots, START } from './shapes'

/** board-and-sim.md §8.2: the card's and the sheet's sizes in px. */
const SIZE = {
  cardW: 300,
  cardH: 260,
  /** the canvas on desktop */
  canvasH: 200,
  /** the MO column is 220 px wide (§2.2); the card never covers it */
  moColumn: 220,
  /** tray rim 14 and padding 24 inside the board */
  inset: 38,
  sheetMin: 330,
  /** grab bar, title and one line */
  sheetChrome: 100,
  /** the side-by-side card under 500 px tall: its width and its canvas's */
  wideW: 560,
  wideCanvas: 220,
  /** a narrow-desktop or landscape card may shrink its canvas this far before its line scrolls */
  canvasFloorDesktop: 120,
  /** the element tag's height and its gap under the model */
  tag: 22,
  tagGap: 4,
  canvasMin: 160,
  /** the sheet stops this far under the lit row */
  underRow: 8,
  /** a drag past this closes the sheet, or a flick faster than `flick` px per ms */
  closeDrag: 80,
  flick: 0.5,
} as const

const PHONE = '(max-width: 880px) and (min-height: 500px)'
const LEVELS = new Set<string>(['sigma1s', 'sigma1s-star', 'sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p', 'pi2p-star', 'sigma2p-star'])

/** The orbital names in a line of markup set as `.mo-orb` (the drawn σ and π, star over subscript). */
const withOrbs = (h: string, weight: 600 | 700 | 800 = 700) => h.replace(/[σπ]\*?[12][sp]/g, (m) => orbHtml(m, weight))

function createShapeCard(ctx: PartCtx) {
  const host = ctx.host!
  const { store, words } = ctx
  const phone = () => window.matchMedia(PHONE).matches
  const tier = () => ctx.motion.fx().tier

  // ---------------------------------------------------------------- the scene, made once (warm-up)
  let scene: OrbitalScene | null = null
  let warming: Promise<OrbitalScene | null> | null = null
  let contexts = 0
  let framesBefore = 0
  // the 3D switch (card.ts SHOW_3D, PM-2026-11-28-m3d): off, the card is the poster card and nothing asks for WebGL;
  // ?mo3d=on turns the 3D path on for the browser checks
  let noGl = !(SHOW_3D || /[?&]mo3d=on(&|$)/.test(location.search))
  let alive = true

  function warm(): Promise<OrbitalScene | null> {
    // no WebGL on this page: never ask again (code finding 6)
    if (noGl) return Promise.resolve(null)
    if (scene && !scene.lost) return Promise.resolve(scene)
    if (scene?.lost) dropScene()
    if (warming) return warming
    warming = import('./scene')
      .then(({ createOrbitalScene }) => {
        if (!alive) return null
        try {
          const made = createOrbitalScene({ tier: tier(), phone: phone(), slowTurnAfter: ms('slowTurnAfter'), enter: tokens.t.enter })
          contexts++
          made.onLost = () => showPoster()
          scene = made
          return made
        } catch {
          // no WebGL context (getContext returned null, or the scene failed and let its context go): the poster stays
          // the picture (platform.md §7)
          noGl = true
          return null
        }
      })
      .catch((e: unknown) => {
        // the chunk did not load (offline, a deploy in between): the poster stays, and the next open tries again
        console.warn('orbital3d: the 3D scene did not load', e)
        return null
      })
      .finally(() => {
        warming = null
      })
    return warming
  }
  function dropScene() {
    if (!scene) return
    framesBefore += scene.frames
    scene.dispose()
    scene = null
  }

  // ---------------------------------------------------------------- the card's DOM
  /** `shown`: the words on screen, which trail `words` after a prediction's answer until the payoff (design r2). */
  type Open = { level: LevelId; pinned: boolean; words: CardWords; shown: CardWords; done: boolean; dots: number; sep: number }
  let open: Open | null = null
  let closing = false

  const card = document.createElement('div')
  card.className = 'mo-card3d'
  host.append(card)

  const stage = () => card.querySelector<HTMLElement>('.mo-card3d-stage')
  const tagsEl = () => card.querySelector<HTMLElement>('.mo-card3d-tags')

  function titleHtml(w: CardWords): string {
    const [name, kind] = w.title.split(': ')
    return `<span class="mo-card3d-name">${withOrbs(words.markup(name ?? ''), 800)}</span>${kind ? `<span class="mo-card3d-kind">${words.markup(kind)}</span>` : ''}`
  }

  function atoms(): string[] {
    const sp = store.getState().species
    const m = sp ? /^([a-z]{1,2})2/.exec(sp) : null
    if (!m) return []
    const el = m[1]!.charAt(0).toUpperCase() + m[1]!.slice(1)
    return [el, el]
  }

  /** The poster under the canvas: the start pose (the atoms' orbitals apart) where a combine plays or a prediction is
   *  open, the finished MO where nothing plays (Still, no WebGL, a lost context). Never the MO while predicting. */
  function posterOf(o: Open): { variant: 'start' | 'end'; sep: number } {
    if (o.words.predict) return { variant: 'start', sep: START.full }
    if (tier() === 'still' || noGl || scene?.lost) return { variant: 'end', sep: 0 }
    return { variant: 'start', sep: o.sep }
  }
  /** Play again needs the 3D scene: none in Still, without WebGL or with a lost context (design r1). */
  const canPlay = () => tier() !== 'still' && !noGl && !scene?.lost

  const headHtml = (o: Open) => {
    const w = o.shown
    const play = canPlay() ? `<button type="button" class="mb-btn mb-btn-quiet mo-card3d-again" data-act="shape-again" ${w.predict ? 'disabled' : ''}>${words.html(w.predict ? 'w.shape3d.play' : 'w.shape3d.again')}</button>` : ''
    const close = o.pinned ? `<button type="button" class="mo-card3d-close" data-act="shape-close" aria-label="${words.html('w.shape3d.close')}"><span aria-hidden="true">×</span></button>` : ''
    return `<h2 class="mo-card3d-title" id="mo-card3d-title">${titleHtml(w)}</h2>${play}${close}`
  }
  // the AO row's caption is left out while the title already says it (predict mode; design r2)
  /** The stage's width for the AO row's 45% cap, from the layout the card will take (PM-2026-11-28-m3d). */
  const stageW = () => (phone() ? ctx.root.getBoundingClientRect().width : ctx.root.getBoundingClientRect().height < 500 ? SIZE.wideCanvas : SIZE.cardW)
  const aosHtml = (o: Open) => `${aoPairSvg(o.level, 44, Math.min(0.45 * stageW(), 150))}${o.shown.title === o.shown.aoRow ? '' : `<span class="mo-card3d-aos-name">${words.markup(o.shown.aoRow)}</span>`}`
  const lineHtml = (o: Open) => withOrbs(words.markup(o.shown.line))

  function paint(o: Open) {
    // while a prediction is open nothing on the card names the level (code finding 1)
    if (o.words.predict) delete card.dataset.level
    else card.dataset.level = o.level
    card.toggleAttribute('data-pinned', o.pinned)
    card.toggleAttribute('data-predict', o.words.predict)
    card.setAttribute('role', 'region')
    card.setAttribute('aria-labelledby', 'mo-card3d-title')
    card.removeAttribute('aria-label')
    delete card.dataset.t0
    const tags = atoms()
      .map((el) => `<span class="mo-card3d-tag" style="${ballStyle(el as BallSym)}">${el}</span>`)
      .join('')
    card.innerHTML = `<div class="mo-card3d-grab" aria-hidden="true"></div>
      <div class="mo-card3d-head">${headHtml(o)}</div>
      <div class="mo-card3d-aos">${aosHtml(o)}</div>
      <div class="mo-card3d-stage"><div class="mo-card3d-poster"></div><div class="mo-card3d-tags" aria-hidden="true">${tags}</div></div>
      <p class="mo-card3d-line">${lineHtml(o)}</p>
      <button type="button" class="mo-card3d-more" data-act="shape-more" tabindex="-1" aria-hidden="true">${words.html('w.sheet.more')}</button>`
    observeLine()
  }

  /** The words arrive: the title, the AO row's caption, the line and Play again (after a prediction's payoff). */
  function showWords(o: Open) {
    o.shown = o.words
    card.querySelector('.mo-card3d-head')!.innerHTML = headHtml(o)
    card.querySelector('.mo-card3d-aos')!.innerHTML = aosHtml(o)
    card.querySelector('.mo-card3d-line')!.innerHTML = lineHtml(o)
    // the card grows to the answer's line: placed again, the canvas giving up height first (PM-2026-11-28-m3d 1);
    // it is never sized ahead for the answer, since the two answers' lines differ in length
    replace(o)
  }

  /** Places the card again for its words now, then the poster, the canvas, the tags and the More cue. */
  function replace(o: Open) {
    const size = phone() ? placePhone(o.level) : placeDesktop(o.level)
    drawPoster(o)
    if (scene && card.classList.contains('is-live')) {
      scene.resize(size.w, size.h)
      scene.draw()
      placeTags(scene)
    }
    markMore()
  }

  /** Draws the poster for the stage's measured size (posterFit frames it like the canvas's first frame) and places
   *  the tags on it. Runs after every placement and on every stage resize (design r2). */
  function drawPoster(o: Open) {
    const el = card.querySelector<HTMLElement>('.mo-card3d-poster')
    const st = stage()
    if (!el || !st || st.clientWidth === 0) return
    const p = posterOf(o)
    // no dots while predicting: the start poster draws none, so a count change must not redraw it (land review 3)
    const dots = o.words.predict ? 0 : o.dots
    const key = `${p.variant}:${p.sep}:${st.clientWidth}x${st.clientHeight}:${dots}`
    if (el.dataset.key !== key) {
      el.dataset.key = key
      el.dataset.poster = p.variant
      el.innerHTML = posterSvg(o.level, { ...p, dots, w: st.clientWidth, h: st.clientHeight })
    }
    if (!card.classList.contains('is-live')) placePosterTags(o)
  }

  /** Swaps the poster (a lost context, or no WebGL found after the card opened) and drops Play again. */
  function repaintPoster(o: Open) {
    drawPoster(o)
    if (!canPlay()) card.querySelector('.mo-card3d-again')?.remove()
    placePosterTags(o)
  }

  /** The element tags on the poster: under the drawing's lowest point, at each nucleus (design r1: never on a lobe). */
  function placePosterTags(o: Open) {
    const st = stage()
    const el = tagsEl()
    if (!st || !el) return
    const p = posterOf(o)
    const spots = posterTagSpots(o.level, p.variant, p.sep, st.clientWidth, st.clientHeight)
    const y = Math.min(st.clientHeight - SIZE.tag, spots.y)
    ;[...el.children].forEach((tag, i) => {
      ;(tag as HTMLElement).style.transform = `translate(${(spots.xs[i] ?? 0).toFixed(1)}px, ${y.toFixed(1)}px)`
    })
  }

  /** A line that does not fit shows a "More" cue at its foot over a fade (design r2: 844 x 340, a capped sheet). */
  function markMore() {
    const line = card.querySelector<HTMLElement>('.mo-card3d-line')
    if (!line) return
    // the cue sits over the card's foot, outside the line, so showing it never changes what overflows
    card.classList.toggle('has-more', line.scrollHeight - line.clientHeight > 1 && line.scrollTop + line.clientHeight < line.scrollHeight - 1)
  }

  // ---------------------------------------------------------------- where it sits
  let shifted = 0
  function placeDesktop(level: LevelId) {
    host.classList.remove('is-sheet')
    host.style.transform = ''
    const root = ctx.root.getBoundingClientRect()
    const board = ctx.root.querySelector<HTMLElement>('[data-region="board"]')!.getBoundingClientRect()
    const label = ctx.root.querySelector<HTMLElement>(`[data-cue="name:${level}"]`)?.getBoundingClientRect() ?? null
    const st = stage()
    // under 500 px tall (844 x 340 landscape) the card lies on its side: the canvas on the left, the title, AO row
    // and line on the right, 12 px in from the window (design r2)
    if (root.height < 500) {
      host.classList.add('is-wide')
      const top = ctx.regions.top.getBoundingClientRect().bottom
      const w = Math.min(root.width - 24, SIZE.wideW)
      const h = root.bottom - top - 12
      Object.assign(host.style, { left: `${root.width - 12 - w}px`, top: `${top - root.top}px`, width: `${w}px`, height: `${h}px`, right: 'auto', bottom: 'auto', transformOrigin: '50% 50%' })
      if (st) st.style.height = `${h}px`
      return { w: SIZE.wideCanvas, h }
    }
    host.classList.remove('is-wide')
    const midX = board.left + board.width / 2
    const side = (board.width - SIZE.moColumn) / 2 - SIZE.inset
    // the card is 300 wide, the canvas 200 tall; its height is what the title and line need, at least 260
    Object.assign(host.style, { width: `${SIZE.cardW}px`, height: 'auto', right: 'auto', bottom: 'auto' })
    if (st) st.style.height = `${SIZE.canvasH}px`
    const cardH = Math.max(SIZE.cardH, host.offsetHeight)
    let x: number
    let y: number
    if (side >= SIZE.cardW) {
      // the side with more room: away from the label when it sits off center, else the right
      const right = !label || label.left + label.width / 2 <= midX
      x = right ? board.right - SIZE.inset - SIZE.cardW : board.left + SIZE.inset
      const cy = label ? label.top + label.height / 2 : board.top + board.height / 2
      y = Math.min(Math.max(cy - cardH / 2, board.top + SIZE.inset / 2), board.bottom - cardH - SIZE.inset / 2)
    } else {
      // narrow desktop: over the panel's top
      const panel = ctx.regions.panel.getBoundingClientRect()
      x = panel.left + Math.max(0, (panel.width - SIZE.cardW) / 2)
      y = panel.top + 12
    }
    // kept inside the window: the canvas gives up height first, then the line scrolls under its More cue
    const room = root.bottom - y - 12
    let canvasH: number = SIZE.canvasH
    let h = cardH
    if (h > room) {
      canvasH = Math.max(SIZE.canvasFloorDesktop, SIZE.canvasH - (h - room))
      if (st) st.style.height = `${canvasH}px`
      h = Math.min(host.offsetHeight, room)
    }
    // the card inflates from the level's name and deflates back into it (board-and-sim.md §8.1, like the term card)
    const origin = label ? `${(label.left + label.width / 2 - x).toFixed(0)}px ${(label.top + label.height / 2 - y).toFixed(0)}px` : '50% 50%'
    Object.assign(host.style, { left: `${x - root.left}px`, top: `${y - root.top}px`, height: `${h}px`, transformOrigin: origin })
    return { w: SIZE.cardW, h: canvasH }
  }

  function placePhone(level: LevelId) {
    host.classList.add('is-sheet')
    host.classList.remove('is-wide')
    const root = ctx.root.getBoundingClientRect()
    const panel = ctx.regions.panel.getBoundingClientRect()
    // the sheet holds the grab bar, the title row, the AO row, a canvas of at least 160 px and the whole line (with
    // the safe-area inset under it): at least 330 px and the panel's height, more when the line needs it (design r1)
    Object.assign(host.style, { left: '0px', right: '0px', bottom: '0px', top: 'auto', width: 'auto', height: `${Math.max(panel.height, SIZE.sheetMin)}px` })
    const st = stage()
    const line = card.querySelector<HTMLElement>('.mo-card3d-line')
    // everything but the canvas and the line, margins included (the grab bar's 10 px of margin, code r1)
    const chrome = card.getBoundingClientRect().height - (st?.getBoundingClientRect().height ?? 0) - (line?.getBoundingClientRect().height ?? 0)
    const lineH = line?.scrollHeight ?? 0
    // the lit row: measured where it would sit with no shift (code finding 7)
    const row = ctx.root.querySelector<HTMLElement>(`[data-cue="level:${level}"]`) ?? ctx.root.querySelector<HTMLElement>(`[data-cue="name:${level}"]`)
    const rowBottom = row ? row.getBoundingClientRect().bottom + shifted : null
    const topBar = ctx.regions.top.getBoundingClientRect().bottom
    // the sheet stops 8 px under the lit row (or under the top bar with no row); past that the line scrolls under
    // its More cue (board-and-sim.md §8.2; design r2)
    const cap = rowBottom === null ? root.bottom - topBar - SIZE.underRow : Math.max(SIZE.sheetMin, root.bottom - rowBottom - SIZE.underRow)
    let h = Math.min(cap, Math.max(panel.height, SIZE.sheetMin, chrome + SIZE.canvasMin + lineH))
    host.style.height = `${h}px`
    let canvasH = Math.max(SIZE.canvasMin, h - chrome - lineH)
    if (st) st.style.height = `${canvasH}px`
    // measured again once laid out at this size (the title row can settle a few px taller): what the line still
    // lacks comes from the canvas above its floor, then from the sheet up to its cap
    for (let i = 0; i < 2 && line; i++) {
      const over = line.scrollHeight - line.clientHeight
      if (over <= 0) break
      const fromCanvas = Math.min(over, canvasH - SIZE.canvasMin)
      canvasH -= fromCanvas
      h = Math.min(cap, h + over - fromCanvas)
      host.style.height = `${h}px`
      if (st) st.style.height = `${canvasH}px`
    }
    // the lit row stays in view: the diagram moves up by what the sheet would cover
    const top = root.bottom - h
    shifted = rowBottom === null ? 0 : Math.max(0, rowBottom + SIZE.underRow - top)
    ctx.hosts.board.style.transform = shifted ? `translateY(${-shifted}px)` : ''
    return { w: root.width, h: canvasH }
  }

  // ---------------------------------------------------------------- open and close
  function liveCanvas(on: boolean) {
    card.classList.toggle('is-live', on)
    if (on && scene) placeTags(scene)
    else if (!on && open) placePosterTags(open)
  }

  function showPoster() {
    liveCanvas(false)
    if (!open) return
    open.done = true
    repaintPoster(open)
  }

  async function attach(o: Open, version: 'short' | 'full', size: { w: number; h: number }) {
    const sc = await warm()
    if (!alive || open !== o) return
    if (!sc) {
      // no WebGL: the finished poster is the picture (the start one while predicting), no Play again, nothing to wait on
      o.done = true
      if (o.shown !== o.words) showWords(o)
      repaintPoster(o)
      return
    }
    const st = stage()
    if (!st) return
    st.insertBefore(sc.canvas, st.querySelector('.mo-card3d-tags'))
    sc.resize(size.w, size.h)
    sc.show(o.level, { dots: o.dots, frozen: o.words.frozen })
    sc.onFrame = () => {
      placeTags(sc)
      const t0 = sc.startedAt
      if (t0 !== null && card.dataset.t0 !== String(t0)) card.dataset.t0 = String(t0)
    }
    const node = { from: ms('combineNodeFrom'), to: ms('combineNodeTo') }
    const t = tier()
    // Lite plays the short version wherever the full one would (board-and-sim.md §8.5; design r2)
    const ver = t === 'lite' ? 'short' : version
    const v = o.words.predict ? 'first' : t === 'still' ? 'end' : ver
    sc.play(v, combineBeats(ver), node, () => liveCanvas(true))
    if (v === 'end') o.done = true
    // after a prediction's answer, the words arrive 120 ms after the payoff C (DS §5.1 P2; design r2)
    if (o.shown !== o.words) {
      clearTimeout(wordsTimer)
      if (v === 'end') showWords(o)
      else wordsTimer = setTimeout(() => (open === o ? showWords(o) : undefined), combineBeats(ver).C + SHOT.wordsAfterC)
    }
  }
  let wordsTimer: ReturnType<typeof setTimeout> | undefined

  /** The element tags under the model's lowest point, at each nucleus's x, inside the stage at its measured height, so
   *  a tag never covers a lobe or its mark and never leaves the stage (design r1, r2). */
  function placeTags(sc: OrbitalScene) {
    const el = tagsEl()
    const st = stage()
    if (!el || !st || !card.classList.contains('is-live')) return
    const at = sc.nucleiOnCanvas()
    const y = Math.min(st.clientHeight - SIZE.tag, sc.belowOnCanvas() + SIZE.tagGap)
    ;[...el.children].forEach((tag, i) => {
      const p = at[i]
      if (p) (tag as HTMLElement).style.transform = `translate(${p.x.toFixed(1)}px, ${y.toFixed(1)}px)`
    })
  }

  function dotsFor(level: LevelId, w: CardWords): number {
    return w.dots ? (store.getState().board.placed[shownOrbital(level)]?.length ?? 0) : 0
  }

  function openCard(level: LevelId, pinned: boolean) {
    const s = store.getState()
    if (cardBlocked(s)) return
    clearTimeout(disposeTimer)
    const w = cardWords(s, level, words)
    const o: Open = { level, pinned, words: w, shown: w, done: false, dots: dotsFor(level, w), sep: START.short }
    scene?.stop()
    open = o
    closing = false
    liveCanvas(false)
    paint(o)
    host.hidden = false
    const size = phone() ? placePhone(level) : placeDesktop(level)
    const still = tier() === 'still'
    scrim.hidden = !host.classList.contains('is-sheet') || !pinned
    if (!scrim.hidden) {
      if (!still) void scrim.offsetHeight
      scrim.classList.add('is-on')
    }
    host.classList.toggle('is-preview', !pinned)
    // the sheet slides up in the tap's frame, on the poster; the card inflates from the label (Still: at once)
    host.classList.remove('is-out', 'is-in', 'is-settling')
    if (!still) {
      void host.offsetHeight
      host.classList.add('is-in')
    }
    drawPoster(o)
    markMore()
    if (noGl) o.done = true
    void attach(o, 'short', size)
  }

  function hideCard() {
    if (!open) return
    open = null
    // the render loop stops on the first frame of the close
    scene?.stop()
    liveCanvas(false)
    ctx.hosts.board.style.transform = ''
    shifted = 0
    host.style.transform = ''
    scrim.classList.remove('is-on')
    host.classList.remove('is-settling')
    if (tier() === 'still') finishHide()
    else {
      closing = true
      host.classList.remove('is-in')
      host.classList.add('is-out')
    }
    clearTimeout(disposeTimer)
    disposeTimer = setTimeout(dropScene, ms('closedDispose'))
  }
  function finishHide() {
    closing = false
    if (open) return
    scrim.hidden = true
    host.hidden = true
    host.classList.remove('is-out', 'is-in', 'is-preview')
    card.innerHTML = ''
  }
  host.addEventListener(
    'animationend',
    (e) => {
      if (closing && e.target === host) finishHide()
    },
    { signal: ctx.signal },
  )
  host.addEventListener(
    'transitionend',
    (e) => {
      if (closing && e.target === host) finishHide()
    },
    { signal: ctx.signal },
  )

  const close = () => store.update((s) => ctx.actions.setView(s, { shape: null }))

  // ---------------------------------------------------------------- the store
  let disposeTimer: ReturnType<typeof setTimeout> | undefined
  const unsubscribe = store.subscribe((s: State, before: State) => {
    const want = s.view.shape
    if (want !== before.view.shape) {
      // a press on the name of the previewed level pins that card where it is: no collapse, no second combine (design r2)
      if (want && open && !open.pinned && open.level === want && !closing) promote(open)
      else if (want && LEVELS.has(want) && !cardBlocked(s)) openCard(want, true)
      else if (open?.pinned || !want) hideCard()
      return
    }
    if (open && (s.masked !== before.masked || s.board !== before.board || s.step !== before.step)) {
      const w = cardWords(s, open.level, words)
      const wasPredict = open.words.predict
      const dots = dotsFor(open.level, w)
      // the drift and the slow turn follow the masks on every change (lead ruling on code finding 8)
      if (w.frozen !== open.words.frozen) scene?.setFrozen(w.frozen)
      const redraw = w.title !== open.words.title || w.line !== open.words.line || w.predict !== wasPredict || dots !== open.dots
      if (!redraw) {
        open = { ...open, words: w }
        return
      }
      if (wasPredict && !w.predict) {
        // the answer to a prediction: the full version plays from the press on the canvas already there, and the
        // title and line keep their predict words until the payoff (§8.5; design r2)
        const o: Open = { ...open, words: w, dots, done: false, sep: START.full }
        open = o
        card.dataset.level = o.level
        card.removeAttribute('data-predict')
        drawPoster(o)
        void attach(o, 'full', { w: stage()!.clientWidth, h: stage()!.clientHeight })
        return
      }
      const o: Open = { ...open, words: w, shown: w, dots, done: false }
      open = o
      paint(o)
      const size = phone() ? placePhone(o.level) : placeDesktop(o.level)
      drawPoster(o)
      markMore()
      void attach(o, 'short', size)
    }
    // G2's reveal settled: warm up on an idle main thread 2 s later (§8.1)
    if (before.step === 'G2' && s.step !== 'G2') idleWarm()
  })

  let idleTimer: ReturnType<typeof setTimeout> | undefined
  function idleWarm() {
    clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
      if (ric) ric(() => void warm(), { timeout: ms('idleWarm') })
      else void warm()
    }, ms('idleWarm'))
  }

  // ---------------------------------------------------------------- input
  const on = { signal: ctx.signal }
  card.addEventListener(
    'click',
    (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act
      if (act === 'shape-close') close()
      if (act === 'shape-again' && open && !open.words.predict) {
        const o: Open = { ...open, done: false, sep: START.full }
        open = o
        void attach(o, 'full', { w: stage()!.clientWidth, h: stage()!.clientHeight })
      }
    },
    on,
  )
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && open?.pinned) close()
      // Space or Enter inside the card finishes a running combine (DS §5.1 skip; design r2)
      else if ((e.key === ' ' || e.key === 'Enter') && open && card.contains(document.activeElement) && !(document.activeElement as HTMLElement).closest('button') && scene?.skip()) e.preventDefault()
    },
    on,
  )
  // the poster and the tags follow the stage's measured size, also in Still where no frame runs (design r2); the line
  // is observed too, so the More cue follows its final layout (land patch 1)
  const ro = new ResizeObserver(() => {
    if (!open) return
    drawPoster(open)
    if (scene && card.classList.contains('is-live')) placeTags(scene)
    markMore()
  })
  ro.observe(card)
  const observeLine = () => {
    const line = card.querySelector('.mo-card3d-line')
    if (line) ro.observe(line)
  }
  void document.fonts?.ready.then(() => markMore())
  host.addEventListener(
    'transitionend',
    (e) => {
      if (e.target === host) host.classList.remove('is-settling')
    },
    { signal: ctx.signal },
  )
  card.addEventListener('scroll', () => markMore(), { signal: ctx.signal, capture: true })
  card.addEventListener(
    'click',
    (e) => {
      const line = card.querySelector<HTMLElement>('.mo-card3d-line')
      if (line && (e.target as HTMLElement).closest('.mo-card3d-more')) line.scrollBy({ top: line.clientHeight - 20 })
    },
    on,
  )

  /** The previewed card becomes the pinned one in place: the close button, the grape edge, the dim layer. */
  function promote(o: Open) {
    o.pinned = true
    card.toggleAttribute('data-pinned', true)
    host.classList.remove('is-preview')
    card.querySelector('.mo-card3d-head')!.innerHTML = headHtml(o)
    if (host.classList.contains('is-sheet')) {
      scrim.hidden = false
      scrim.classList.add('is-on')
    }
  }
  // the phone sheet's dim layer over the board: a flat ink fade (§8.2, never a blur); a tap on it closes the sheet
  const scrim = document.createElement('div')
  scrim.className = 'mo-card3d-scrim'
  scrim.hidden = true
  // over the board only, so the top bar keeps its own taps (design r2)
  ctx.root.querySelector<HTMLElement>('[data-region="board"]')!.append(scrim)
  scrim.addEventListener(
    'pointerdown',
    (e) => {
      e.preventDefault()
      if (open?.pinned) close()
    },
    on,
  )

  // the canvas turns the model; the sheet's grab bar and title row drag it down
  let drag: { x: number; y: number; t: number; mode: 'turn' | 'sheet'; dy: number; v: number } | null = null
  card.addEventListener(
    'pointerdown',
    (e) => {
      const t = e.target as HTMLElement
      // a closing card takes no drag (code finding 2)
      if (t.closest('button') || !open || closing) return
      // a press on the canvas finishes a running combine in this frame, then turns the model as usual (design r2)
      if (t.closest('.mo-card3d-stage')) scene?.skip()
      if (t.closest('.mo-card3d-stage') && scene && card.classList.contains('is-live')) {
        drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, mode: 'turn', dy: 0, v: 0 }
        card.setPointerCapture(e.pointerId)
        e.preventDefault()
      } else if (host.classList.contains('is-sheet') && t.closest('.mo-card3d-grab, .mo-card3d-head')) {
        drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, mode: 'sheet', dy: 0, v: 0 }
        card.setPointerCapture(e.pointerId)
        host.classList.add('is-dragging')
      }
    },
    on,
  )
  card.addEventListener(
    'pointermove',
    (e) => {
      if (!drag) return
      if (!open || closing) {
        drag = null
        return
      }
      const dt = Math.max(1, e.timeStamp - drag.t)
      if (drag.mode === 'turn') scene?.drag(e.clientX - drag.x, e.clientY - drag.y, dt)
      else {
        const dy = Math.max(0, drag.dy + e.clientY - drag.y)
        drag.v = (e.clientY - drag.y) / dt
        drag.dy = dy
        host.style.transform = `translateY(${dy}px)`
      }
      drag.x = e.clientX
      drag.y = e.clientY
      drag.t = e.timeStamp
    },
    on,
  )
  const endDrag = () => {
    if (!drag) return
    const d = drag
    drag = null
    if (d.mode === 'turn') return scene?.release()
    host.classList.remove('is-dragging')
    if (d.dy > SIZE.closeDrag || d.v > SIZE.flick) close()
    else {
      // under the close distance: the sheet springs back over t.slide on spring (board-and-sim.md §8.2; land patch 2);
      // a tap that never moved the sheet leaves no spring behind (land review 1)
      if (d.dy > 0) host.classList.add('is-settling')
      host.style.transform = ''
    }
  }
  card.addEventListener('pointerup', endDrag, on)
  card.addEventListener('pointercancel', endDrag, on)
  card.addEventListener(
    'wheel',
    (e) => {
      if (!scene || !open || closing || !(e.target as HTMLElement).closest('.mo-card3d-stage')) return
      e.preventDefault()
      scene.zoomBy(e.deltaY < 0 ? 1.06 : 1 / 1.06)
    },
    { signal: ctx.signal, passive: false },
  )

  // desktop: warm up on a 120 ms hover or the first press on a level's name; a 250 ms rest previews the card
  let hoverTimer: ReturnType<typeof setTimeout> | undefined
  let warmTimer: ReturnType<typeof setTimeout> | undefined
  let leaveTimer: ReturnType<typeof setTimeout> | undefined
  const nameOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('[data-cue^="name:"]') : null)
  ctx.root.addEventListener('pointerdown', (e) => (nameOf(e.target) ? void warm() : undefined), { signal: ctx.signal, capture: true })
  ctx.root.addEventListener(
    'pointerover',
    (e) => {
      const el = nameOf(e.target)
      if (el || card.contains(e.target as Node)) clearTimeout(leaveTimer)
      // no preview while an electron is carried or picked for tap-then-place (§8.1; code finding 10)
      if (!el || e.pointerType !== 'mouse' || e.buttons !== 0 || phone() || store.getState().board.selected !== null) return
      const level = el.dataset.cue!.slice(5) as LevelId
      clearTimeout(warmTimer)
      clearTimeout(hoverTimer)
      warmTimer = setTimeout(() => void warm(), ms('hoverWarm'))
      hoverTimer = setTimeout(() => {
        if (!open?.pinned && LEVELS.has(level) && store.getState().board.selected === null) openCard(level, false)
      }, ms('hoverPreview'))
    },
    on,
  )
  ctx.root.addEventListener(
    'pointerout',
    (e) => {
      const from = nameOf(e.target) ?? (card.contains(e.target as Node) ? card : null)
      if (!from) return
      clearTimeout(hoverTimer)
      clearTimeout(warmTimer)
      if (open && !open.pinned) leaveTimer = setTimeout(() => (open && !open.pinned ? hideCard() : undefined), ms('previewClose'))
    },
    on,
  )

  // the page hides: no frame is scheduled, and after 30 s the context goes (§8.8)
  let hiddenTimer: ReturnType<typeof setTimeout> | undefined
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        scene?.stop()
        hiddenTimer = setTimeout(() => {
          if (open) showPoster()
          dropScene()
        }, ms('hiddenDispose'))
      } else {
        clearTimeout(hiddenTimer)
        if (open && scene && !scene.lost) scene.resume()
        else if (open && !scene && !noGl) void attach(open, 'short', { w: stage()?.clientWidth ?? SIZE.cardW, h: stage()?.clientHeight ?? SIZE.canvasH })
      }
    },
    on,
  )

  return {
    report(): ShapeReport {
      return {
        // the level is the answer while a prediction is open, so the handle names none (code finding 1)
        open: open && !open.words.predict ? open.level : null,
        frames: framesBefore + (scene?.frames ?? 0),
        contexts,
        combineDone: !!open && (open.done || (!!scene && scene.level === open.level && card.classList.contains('is-live') && scene.combineDone)),
      }
    },
    busy: () => false,
    teardown() {
      alive = false
      unsubscribe()
      for (const t of [disposeTimer, idleTimer, hoverTimer, warmTimer, leaveTimer, hiddenTimer, wordsTimer]) clearTimeout(t)
      ro.disconnect()
      dropScene()
      ctx.hosts.board.style.transform = ''
      card.remove()
      scrim.remove()
      host.hidden = true
    },
  }
}

let current: ReturnType<typeof createShapeCard> | null = null

export const shape3dPart = definePart({
  id: 'shape3d',
  host: 'sheet',
  mount: (ctx) => {
    const c = createShapeCard(ctx)
    current = c
    return () => {
      c.teardown()
      if (current === c) current = null
    }
  },
  shape: () => current?.report() ?? null,
})
