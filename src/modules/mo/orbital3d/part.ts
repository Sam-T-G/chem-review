// The 3D shape part (W4b, M-3D): the orbital-shape card in the sheet host (plan board-and-sim.md §8, platform.md §7,
// DS §6.1 rule 10). The card opens when `view.shape` names a level (M-DIAG's name label sets it through `setView`), on
// the level's flat poster at once; `three` and scene.ts load through a dynamic import() at warm-up, and the canvas
// fades in over the poster when its first frame is drawn. One WebGL context for the module, made at warm-up and
// reused for every level; the render loop stops on close and while the page is hidden; disposed on unmount, 60 s
// after the card closes, or 30 s after the page hides. Desktop: a 300 × 260 card in the board beside the MO column.
// Phone: a sheet over the panel that slides up in the tap's frame. Reader: `__mo.shape()`.
import { orbHtml, orbSpoken } from '../../../kit/greek'
import { ballStyle, type BallSym } from '../../../theme/balls'
import { motion as tokens } from '../../../theme/tokens'
import type { LevelId } from '../../../chem/mo'
import type { State } from '../actions'
import { definePart, type PartCtx, type ShapeReport } from '../plug'
import { ms } from '../timing'
import { cardBlocked, cardWords, clearOfLabels, combineBeats, SHOW_3D, shownOrbital, type CardWords } from './card'
import type { OrbitalScene } from './scene'
import { SHOT } from '../../../kit/shot'
import { aoPairSvg, nucleiPx, posterSvg, posterTagSpots, TAG, type CardVersion } from './shapes'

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
  /** the side-by-side card under 500 px tall: its canvas's width, and the words column's least height (PM D10) */
  wideCanvas: 130,
  wideMinH: 200,
  wideRoomy: 280,
  /** the AO row's width on the side-by-side card (design B1) */
  wideAos: 110,
  /** the canvas's least height on a phone sheet held under the lit row (design M1, lead ruling 3) */
  canvasLow: 140,
  /** the More cue's height at a line's foot (mo.css `.mo-card3d-more` min-height): a first row of words reads above it */
  moreCue: 44,
  /** a narrow-desktop or landscape card may shrink its canvas this far before its line scrolls */
  canvasFloorDesktop: 120,
  canvasMin: 160,
  /** the sheet stops this far under the lit row */
  underRow: 8,
  /** the most the diagram moves up for the sheet before the sheet stops growing for its line (§8.2: about 63 px) */
  shiftMax: 63,
  /** a drag past this closes the sheet, or a flick faster than `flick` px per ms */
  closeDrag: 80,
  flick: 0.5,
} as const

const PHONE = '(max-width: 880px) and (min-height: 500px)'
const LEVELS = new Set<string>(['sigma1s', 'sigma1s-star', 'sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p', 'pi2p-star', 'sigma2p-star'])

/** A card's words as a screen reader hears them: each orbital name spoken ("sigma star 2s"), no markup marks. */
const spoken = (t: string) => t.replace(/[σπ]\*?[12][sp]/g, (m) => orbSpoken(m)).replace(/\^/g, '')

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
  /** `version`: the combine the canvas plays (short on open, full from Play again or a prediction's answer). */
  type Open = { level: LevelId; pinned: boolean; words: CardWords; shown: CardWords; done: boolean; dots: number; version: 'short' | 'full' }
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
  function posterOf(o: Open): { variant: 'start' | 'end'; version: CardVersion } {
    if (o.words.predict) return { variant: 'start', version: 'first' }
    if (tier() === 'still' || noGl || scene?.lost) return { variant: 'end', version: 'end' }
    return { variant: 'start', version: o.version }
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
  const stageW = () => (phone() ? ctx.root.getBoundingClientRect().width : SIZE.cardW)
  // under 500 px tall the row sits in the words column, not over the 130 px canvas: 110 px wide, so every lobe is at
  // least 6 px across (design B1)
  const aosW = () => (!phone() && ctx.root.getBoundingClientRect().height < 500 ? SIZE.wideAos : Math.min(0.45 * stageW(), 150))
  const aosHtml = (o: Open) => `${aoPairSvg(o.level, 44, aosW())}${o.shown.title === o.shown.aoRow ? '' : `<span class="mo-card3d-aos-name">${words.markup(o.shown.aoRow)}</span>`}`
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
    // the old line leaves the observer with its card's old content (code m6)
    const old = card.querySelector('.mo-card3d-line')
    if (old) ro.unobserve(old)
    card.innerHTML = `<div class="mo-card3d-grab" aria-hidden="true"></div>
      <div class="mo-card3d-head">${headHtml(o)}</div>
      <div class="mo-card3d-aos">${aosHtml(o)}</div>
      <div class="mo-card3d-stage"><div class="mo-card3d-poster"></div><div class="mo-card3d-tags" aria-hidden="true">${tags}</div></div>
      <p class="mo-card3d-line">${lineHtml(o)}</p>
      <button type="button" class="mo-card3d-more" data-act="shape-more" tabindex="-1" aria-hidden="true">${words.html('w.sheet.more')}</button>`
    observeLine()
  }

  /** Says the card's title and line through the module's live region (D13): on a pinned open, a pin, the answer. */
  function announce(o: Open) {
    ctx.announce(`${spoken(o.shown.title)}. ${spoken(o.shown.line)}`)
  }

  /** The words arrive: the title, the AO row's caption, the line and Play again (after a prediction's payoff). */
  function showWords(o: Open) {
    o.shown = o.words
    if (o.pinned) announce(o)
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
    const key = `${o.level}:${p.variant}:${p.version}:${st.clientWidth}x${st.clientHeight}:${dots}`
    if (el.dataset.key !== key) {
      el.dataset.key = key
      el.dataset.poster = p.variant
      el.innerHTML = posterSvg(o.level, { ...p, dots, w: st.clientWidth, h: st.clientHeight })
      // where the poster draws the nuclei, for the check that the canvas's first frame is the same picture (D1)
      el.dataset.nuclei = nucleiPx(o.level, p.variant, p.version, st.clientWidth, st.clientHeight).map((n) => n.map((v) => v.toFixed(1)).join(',')).join(' ')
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
    const spots = posterTagSpots(o.level, p.variant, p.version, st.clientWidth, st.clientHeight)
    ;[...el.children].forEach((tag, i) => {
      ;(tag as HTMLElement).style.transform = `translate(${(spots.xs[i] ?? 0).toFixed(1)}px, ${spots.y.toFixed(1)}px)`
    })
  }

  /** A line that does not fit shows a "More" cue at its foot over a fade (design r2: 844 x 340, a capped sheet). A line
   *  that scrolls is in the tab order, so a keyboard can scroll it too (PM-2026-11-28-m3d D14); it takes no region role
   *  of its own, since the card is already the region named by the title (code m5). */
  function markMore() {
    const line = card.querySelector<HTMLElement>('.mo-card3d-line')
    if (!line) return
    const scrolls = line.scrollHeight - line.clientHeight > 1
    // the cue sits over the card's foot, outside the line, so showing it never changes what overflows
    card.classList.toggle('has-more', scrolls && line.scrollTop + line.clientHeight < line.scrollHeight - 1)
    if (scrolls) line.tabIndex = 0
    else line.removeAttribute('tabindex')
  }

  // ---------------------------------------------------------------- where it sits
  let shifted = 0
  function placeDesktop(level: LevelId) {
    card.classList.remove('is-roomy')
    host.classList.remove('is-sheet')
    host.style.transform = ''
    const root = ctx.root.getBoundingClientRect()
    const board = ctx.root.querySelector<HTMLElement>('[data-region="board"]')!.getBoundingClientRect()
    const label = ctx.root.querySelector<HTMLElement>(`[data-cue="name:${level}"]`)?.getBoundingClientRect() ?? null
    const st = stage()
    // under 500 px tall (844 x 340 landscape) the card lies on its side over the 300 px panel, at most the board's
    // right margin into the board, so it never covers the MO column: the canvas on the left, the title, AO row and line
    // on the right, as tall as the words need (at least 200 px), centered in the room under the top bar, and it inflates
    // from the level's name (design r3; PM-2026-11-28-m3d D10, D11)
    if (root.height < 500) {
      host.classList.add('is-wide')
      host.style.setProperty('--mo-card3d-wide', `${SIZE.wideCanvas}px`)
      const panel = ctx.regions.panel.getBoundingClientRect()
      const top = ctx.regions.top.getBoundingClientRect().bottom + 12
      const room = root.bottom - 12 - top
      // where the words need more room than that, the card widens to the left in 24 px steps over the right AO column
      // (the desktop card may cover one AO column, §8.2), stopping 8 px short of the MO column
      const rows = [...ctx.hosts.board.querySelectorAll<HTMLElement>('[data-cue^="level:"]')].map((r) => r.getBoundingClientRect().right)
      const stop = Math.max(root.left + 12, rows.length ? Math.max(...rows) + 8 : panel.left - SIZE.inset)
      let left = Math.max(stop, panel.left - SIZE.inset)
      if (st) st.style.height = ''
      const fit = () => {
        Object.assign(host.style, { left: `${left - root.left}px`, top: `${top - root.top}px`, width: `${root.right - 12 - left}px`, height: 'auto', right: 'auto', bottom: 'auto' })
        // a words column of 280 px or more holds the title, Play again and the close button on one line
        card.classList.toggle('is-roomy', root.right - 12 - left - SIZE.wideCanvas >= SIZE.wideRoomy)
        return host.offsetHeight
      }
      let natural = fit()
      while (natural > room && left > stop) {
        left = Math.max(stop, left - 24)
        natural = fit()
      }
      const h = Math.min(room, Math.max(SIZE.wideMinH, natural))
      const y = top + (room - h) / 2
      const origin = label ? `${(label.left + label.width / 2 - left).toFixed(0)}px ${(label.top + label.height / 2 - y).toFixed(0)}px` : '50% 50%'
      Object.assign(host.style, { top: `${y - root.top}px`, height: `${h}px`, transformOrigin: origin })
      if (st) st.style.height = `${h}px`
      return { w: SIZE.wideCanvas, h }
    }
    host.classList.remove('is-wide')
    const midX = board.left + board.width / 2
    // the MO column as drawn (its level rows), else 220 px about the board's middle. R3 fits the diagram to the tray's
    // floor and widens the columns up to 1.2 times (diagram/layout.ts), so at 1360 x 840 the column is 312 px wide and
    // a card beside a 220 px column covered it (fix1, 2026-12-12)
    const levelRows = [...ctx.hosts.board.querySelectorAll<HTMLElement>('[data-cue^="level:"]')].map((r) => r.getBoundingClientRect()).filter((r) => r.width > 0)
    const moLeft = levelRows.length ? Math.min(...levelRows.map((r) => r.left)) : midX - SIZE.moColumn / 2
    const moRight = levelRows.length ? Math.max(...levelRows.map((r) => r.right)) : midX + SIZE.moColumn / 2
    // the room beside it on each side: 8 px clear of the column, 12 px inside the board
    const roomL = moLeft - 8 - (board.left + 12)
    const roomR = board.right - 12 - (moRight + 8)
    // the card is 300 wide, the canvas 200 tall; its height is what the title and line need, at least 260
    Object.assign(host.style, { width: `${SIZE.cardW}px`, height: 'auto', right: 'auto', bottom: 'auto' })
    if (st) st.style.height = `${SIZE.canvasH}px`
    const cardH = Math.max(SIZE.cardH, host.offsetHeight)
    let x: number
    let y: number
    // W6 3R2: how far the card may move to keep from cutting a label in half (null: over the panel, no labels there)
    let roam: { minX: number; maxX: number } | null = null
    // the lowest the card's foot may go: the window's edge, or beside the diagram its foot (below)
    let limit = root.bottom - 12
    if (Math.max(roomL, roomR) >= SIZE.cardW) {
      // away from the label when it sits off the column's middle, else the right; the other side when that one is short
      const away = !label || label.left + label.width / 2 <= (moLeft + moRight) / 2
      const right = away ? roomR >= SIZE.cardW : roomL < SIZE.cardW
      roam = right ? { minX: moRight + 8, maxX: board.right - 12 - SIZE.cardW } : { minX: board.left + 12, maxX: moLeft - 8 - SIZE.cardW }
      // inside the tray's rim and padding where that leaves the column clear, else as near it as the column allows
      x = right ? Math.max(roam.minX, Math.min(board.right - SIZE.inset - SIZE.cardW, roam.maxX)) : Math.min(roam.maxX, Math.max(board.left + SIZE.inset, roam.minX))
      const cy = label ? label.top + label.height / 2 : board.top + board.height / 2
      // its foot stays inside the drawn diagram and above the dock (the board section also holds the ledger, the checks
      // and the dock): a low level's card sits higher than its row rather than cover the dock (design r2 N1, §8.2)
      const dock = ctx.regions.dock.getBoundingClientRect()
      const rim = ctx.hosts.board.getBoundingClientRect()
      const foot = Math.min(rim.bottom, dock.height > 0 ? dock.top : rim.bottom)
      limit = Math.min(limit, foot - SIZE.inset / 2)
      y = Math.max(Math.min(cy - cardH / 2, limit - cardH), board.top + SIZE.inset / 2)
    } else {
      // narrow desktop: over the panel's top
      const panel = ctx.regions.panel.getBoundingClientRect()
      x = panel.left + Math.max(0, (panel.width - SIZE.cardW) / 2)
      y = panel.top + 12
    }
    // kept inside the window (and beside the diagram, above the dock): the canvas gives up height first, then the line
    // scrolls under its More cue
    const room = limit - y
    let canvasH: number = SIZE.canvasH
    let h = cardH
    if (h > room) {
      canvasH = Math.max(SIZE.canvasFloorDesktop, SIZE.canvasH - (h - room))
      if (st) st.style.height = `${canvasH}px`
      h = Math.min(host.offsetHeight, room)
    }
    // W6 3R2: every level name and AO label is under the card whole or clear of it (the raised σ2s card cut the left
    // 2p label in half at 1360x840, the poster card too); the card makes the least move that does it, never onto the MO
    // column, out of the board or below its foot
    if (roam) {
      const boxes = [...ctx.root.querySelectorAll<Element>('.mo-ao-label, [data-cue^="name:"]')].map((el) => {
        const b = el.getBoundingClientRect()
        return { x: b.left, y: b.top, w: b.width, h: b.height }
      }).filter((b) => b.w > 0 && b.h > 0)
      const to = clearOfLabels({ x, y, w: SIZE.cardW, h }, boxes, { ...roam, minY: board.top + SIZE.inset / 2, maxY: limit - h })
      x = to.x
      y = to.y
    }
    // the card inflates from the level's name and deflates back into it (board-and-sim.md §8.1, like the term card)
    const origin = label ? `${(label.left + label.width / 2 - x).toFixed(0)}px ${(label.top + label.height / 2 - y).toFixed(0)}px` : '50% 50%'
    Object.assign(host.style, { left: `${x - root.left}px`, top: `${y - root.top}px`, height: `${h}px`, transformOrigin: origin })
    return { w: SIZE.cardW, h: canvasH }
  }

  /** The diagram's move up as it is drawn this frame (its transform may be halfway through diagramShift). */
  function boardShift(): number {
    const t = getComputedStyle(ctx.hosts.board).transform
    const m = /^matrix\(([^)]*)\)$/.exec(t)
    return m ? -Number(m[1]!.split(',')[5] ?? 0) : 0
  }

  function placePhone(level: LevelId) {
    card.classList.remove('is-roomy')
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
    // the lit row: measured where it would sit with no shift (code finding 7), taking off the diagram's shift as it
    // is this frame, also halfway through its 250 ms move (code r2: a redraw mid-shift; PM-2026-11-28-m3d D12)
    const row = ctx.root.querySelector<HTMLElement>(`[data-cue="level:${level}"]`) ?? ctx.root.querySelector<HTMLElement>(`[data-cue="name:${level}"]`)
    const moved = boardShift()
    const rowBox = row?.getBoundingClientRect() ?? null
    const rowBottom = rowBox ? rowBox.bottom + moved : null
    const topBar = ctx.regions.top.getBoundingClientRect().bottom
    // the row the card explains always stays in view (lead ruling 3, design M1): the diagram may move up until that
    // row meets the top bar, rows above it going under the bar
    const litRoom = rowBox ? Math.max(0, rowBox.top + moved - topBar) : 0
    // the sheet stops 8 px under the lit row (or under the top bar with no row); past that the line scrolls under
    // its More cue (board-and-sim.md §8.2; design r2)
    const below = rowBottom === null ? root.bottom - topBar - SIZE.underRow : root.bottom - rowBottom - SIZE.underRow
    const floor = Math.max(panel.height, SIZE.sheetMin)
    // how far the diagram may move for the sheet: 600 px tall and up, until the line is whole; under 600 px tall, about
    // 63 px (§8.2, D12), past which the line scrolls under More (DS §6.1 rule 5)
    const tall = root.height >= 600
    const maxH = rowBottom === null ? below : below + (tall ? litRoom : Math.min(SIZE.shiftMax, litRoom))
    const cs = line ? getComputedStyle(line) : null
    const oneLine = cs ? parseFloat(cs.lineHeight) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) : 0
    // the least sheet: the chrome, a 140 px canvas and the line's first row readable above the More cue; the diagram
    // moves past 63 px before the sheet gets smaller than that, its lit row still under the top bar
    // (never over the floor: past 63 px the sheet may only go under 330, lead ruling 3 and D12)
    const least = Math.min(floor, chrome + SIZE.canvasLow + oneLine + SIZE.moreCue)
    let h = Math.min(maxH, Math.max(floor, chrome + SIZE.canvasMin + lineH))
    if (rowBottom !== null && h < least) h = Math.min(least, below + litRoom)
    // under 600 px tall, or a sheet under its floor, the canvas gives up height down to 140 px before the words do
    const canvasFloor = h < floor || !tall ? SIZE.canvasLow : SIZE.canvasMin
    host.style.height = `${h}px`
    let canvasH = Math.max(canvasFloor, h - chrome - lineH)
    if (st) st.style.height = `${canvasH}px`
    // measured again once laid out at this size (the title row can settle a few px taller): what the line still
    // lacks comes from the canvas above its floor, then from the sheet up to its cap
    for (let i = 0; i < 2 && line; i++) {
      const over = line.scrollHeight - line.clientHeight
      if (over <= 0) break
      const fromCanvas = Math.min(over, canvasH - canvasFloor)
      canvasH -= fromCanvas
      h = Math.max(h, Math.min(maxH, h + over - fromCanvas))
      host.style.height = `${h}px`
      if (st) st.style.height = `${canvasH}px`
    }
    // the diagram moves up by what the sheet would cover, so the sheet's top is 8 px under the lit row
    shifted = rowBottom === null ? 0 : Math.min(litRoom, Math.max(0, h - below))
    ctx.hosts.board.style.transform = shifted ? `translateY(${-shifted}px)` : ''
    card.dataset.shift = String(Math.round(shifted))
    return { w: root.width, h: canvasH }
  }

  // ---------------------------------------------------------------- open and close
  function liveCanvas(on: boolean) {
    // a new picture fades in again; a skip's cut ends with the play it cut (design m1)
    if (!on) card.classList.remove('is-cut')
    // a canvas that is not live runs no combine: the start reported for the last one goes with it (the checks and the
    // evidence read data-t0; a replay sets it again when its A starts)
    if (!on) delete card.dataset.t0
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

  /** The open whose attach is waiting on the scene's load: a second attach for it then does nothing (a cold open's
   *  page shown again, say), so it never plays the combine a second time over the first one's fade-in. */
  let attaching: Open | null = null
  async function attach(o: Open, size: { w: number; h: number }) {
    if (attaching === o) return
    attaching = o
    const sc = await warm().finally(() => {
      if (attaching === o) attaching = null
    })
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
    // a canvas that is not live yet fades in over the poster: it starts hidden with no fade and empty, so it never
    // shows the last level's frame over the start poster (PM-2026-11-28-m3d D2)
    const wasLive = card.classList.contains('is-live')
    if (!wasLive) sc.clear()
    st.insertBefore(sc.canvas, st.querySelector('.mo-card3d-tags'))
    sc.resize(size.w, size.h)
    sc.show(o.level, { dots: o.dots, frozen: o.words.frozen })
    sc.onFrame = () => {
      placeTags(sc)
      // the model's lowest point when the tag line was last taken again after a drag or zoom (code m2; the checks read it)
      const low = sc.tagLow === null ? '' : sc.tagLow.toFixed(1)
      if (st.dataset.tagLow !== low) st.dataset.tagLow = low
      // the level's first-frame cost (design m8; the perf check logs it)
      const c = sc.cost
      if (c.render >= 0 && !st.dataset.cost) st.dataset.cost = `${c.show.toFixed(1)},${c.render.toFixed(1)}`
      const t0 = sc.startedAt
      if (t0 !== null && card.dataset.t0 !== String(t0)) card.dataset.t0 = String(t0)
    }
    const node = { from: ms('combineNodeFrom'), to: ms('combineNodeTo') }
    const t = tier()
    // Lite plays the short version wherever the full one would (board-and-sim.md §8.5; design r2)
    const ver = t === 'lite' ? 'short' : o.version
    const v: CardVersion = o.words.predict ? 'first' : t === 'still' ? 'end' : ver
    // where the poster under it shows the start pose, the canvas fades in over it first and A starts when the fade
    // ends, so the dissolve runs between two same frames (D1); Play again and an answer start A at the press
    const hold = wasLive || v === 'end' ? 0 : tokens.t.fade
    // what the first and the last frame draw, for the checks: the nuclei (D1) and each mark's size (D3)
    const marks = () => sc.marksOnCanvas().map((m) => `${m.x.toFixed(1)},${m.y.toFixed(1)},${m.px.toFixed(2)}`).join(' ')
    const dots = () => sc.dotsOnCanvas().map((d) => `${d.x.toFixed(1)},${d.y.toFixed(1)},${d.r.toFixed(2)}`).join(' ')
    sc.onDone = () => {
      if (open !== o) return
      st.dataset.endMarks = marks()
      st.dataset.endDots = dots()
    }
    sc.play(v, combineBeats(ver), node, () => {
      st.dataset.firstNuclei = sc.nucleiOnCanvas().map((n) => `${n.x.toFixed(1)},${n.y.toFixed(1)}`).join(' ')
      st.dataset.firstMarks = marks()
      if (v === 'end') {
        st.dataset.endMarks = st.dataset.firstMarks
        st.dataset.endDots = dots()
      }
      liveCanvas(true)
      // A starts when the canvas's fade over the poster has ended, not on a clock: the browser starts that transition on
      // a later frame, as late as the next one after a slow first render (code m1, D1)
      if (hold > 0) {
        const gated = sc.startAfter(() => card.classList.contains('is-live') && sc.canvas.getAnimations().every((a) => a.playState !== 'running') && Number(getComputedStyle(sc.canvas).opacity) >= 0.999)
        // this frame reported the start the clock gave; A has not started, and its real start is written when it does.
        // After an early skip nothing is gated and the start stands (W6 3R5)
        if (gated) delete card.dataset.t0
      }
    }, { hold })
    if (v === 'end') o.done = true
    // after a prediction's answer, the words arrive 120 ms after the payoff C (DS §5.1 P2; design r2)
    if (o.shown !== o.words) {
      clearTimeout(wordsTimer)
      if (v === 'end') showWords(o)
      else wordsTimer = setTimeout(() => (open === o ? showWords(o) : undefined), hold + combineBeats(ver).C + SHOT.wordsAfterC)
    }
  }
  let wordsTimer: ReturnType<typeof setTimeout> | undefined

  /** A press, Space or Enter finishes a running combine in this frame (DS §5.1 skip); words waiting on its payoff arrive
   *  wordsAfterC later, not on the old timer (PM-2026-11-28-m3d D7). */
  function skipCombine(): boolean {
    if (!scene?.skip()) return false
    // a skip during the canvas's fade-in shows the finished MO at once, with no fade over the start poster, so the two
    // pictures never mix (code m1)
    card.classList.add('is-cut')
    const o = open
    if (o && o.shown !== o.words) {
      clearTimeout(wordsTimer)
      wordsTimer = setTimeout(() => (open === o ? showWords(o) : undefined), SHOT.wordsAfterC)
    }
    return true
  }

  /** The element tags under the model's lowest point, at each nucleus's x, inside the stage at its measured height, so
   *  a tag never covers a lobe or its mark and never leaves the stage (design r1, r2). */
  function placeTags(sc: OrbitalScene) {
    const el = tagsEl()
    const st = stage()
    if (!el || !st || !card.classList.contains('is-live')) return
    const at = sc.nucleiOnCanvas()
    // the tags hold one line for the whole play and follow the nuclei across (D8)
    const y = Math.min(st.clientHeight - TAG.h, sc.tagY)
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
    const o: Open = { level, pinned, words: w, shown: w, done: false, dots: dotsFor(level, w), version: 'short' }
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
    if (pinned) announce(o)
    void attach(o, size)
  }

  function hideCard() {
    if (!open) return
    const level = open.level
    open = null
    // focus inside the card goes back to the level's name, where the card came from (code m4; §8.1 keeps it there)
    if (card.contains(document.activeElement)) ctx.root.querySelector<HTMLElement>(`[data-cue="name:${level}"]`)?.focus({ preventScroll: true })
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
      // nothing plays (OS reduced motion turned on mid-session while the tier stays Full: kit.css then gives the close
      // no transition and no animation): it ends now, as the kit term card's does, never waiting on an event that cannot
      // come and leaving an unseen dim layer over the board (code r2 N1)
      if (!host.getAnimations().some((a) => a.playState === 'running')) finishHide()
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
  // W6 3R4: OS reduced motion turning on during the close cancels the close's animation and transition, so no end event
  // comes; once nothing on the card is running, the close ends now and takes the dim layer with it
  const cancelled = (e: Event) => {
    if (closing && e.target === host && !host.getAnimations().some((a) => a.playState === 'running')) finishHide()
  }
  host.addEventListener('animationcancel', cancelled, { signal: ctx.signal })
  host.addEventListener('transitioncancel', cancelled, { signal: ctx.signal })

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
        // the same card with its words brought up to date, in place: a new object here made an attach still waiting on a
        // cold load drop out (it checks `open === o`), leaving the card on its start poster (code r2, older gap)
        // (shown follows when it was these words, so nothing reads them as words still to arrive)
        if (open.shown === open.words) open.shown = w
        open.words = w
        return
      }
      if (wasPredict && !w.predict) {
        // the answer to a prediction: the full version plays from the press on the canvas already there, and the
        // title and line keep their predict words until the payoff (§8.5; design r2)
        const o: Open = { ...open, words: w, dots, done: false, version: 'full' }
        open = o
        card.dataset.level = o.level
        card.removeAttribute('data-predict')
        drawPoster(o)
        void attach(o, { w: stage()!.clientWidth, h: stage()!.clientHeight })
        return
      }
      const o: Open = { ...open, words: w, shown: w, dots, done: false, version: 'short' }
      open = o
      liveCanvas(false)
      paint(o)
      const size = phone() ? placePhone(o.level) : placeDesktop(o.level)
      drawPoster(o)
      markMore()
      void attach(o, size)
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
        const o: Open = { ...open, done: false, version: 'full' }
        open = o
        void attach(o, { w: stage()!.clientWidth, h: stage()!.clientHeight })
      }
    },
    on,
  )
  document.addEventListener(
    'keydown',
    (e) => {
      // a held key, a key with a modifier or one already handled does nothing here (code m9)
      if (e.repeat || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key === 'Escape' && open?.pinned) close()
      // Space or Enter finishes a running combine (DS §5.1 skip): with focus on the open level's name (§8.1 keeps it
      // there) or in the card off its buttons (design r3; PM-2026-11-28-m3d D7)
      else if ((e.key === ' ' || e.key === 'Enter') && open && keySkips(document.activeElement) && skipCombine()) e.preventDefault()
    },
    on,
  )
  function keySkips(el: Element | null): boolean {
    if (!el || !open) return false
    if (el.closest(`[data-cue="name:${open.level}"]`)) return true
    return card.contains(el) && !el.closest('button')
  }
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
    announce(o)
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
      if (t.closest('.mo-card3d-stage')) skipCombine()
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
        else if (open && !scene && !noGl) void attach(open, { w: stage()?.clientWidth ?? SIZE.cardW, h: stage()?.clientHeight ?? SIZE.canvasH })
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
