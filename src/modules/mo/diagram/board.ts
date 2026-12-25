// The MO board on a page (M-DIAG, W4b): the tray, the still SVG (svg.ts) and the HTML layer over it (layer.ts), the
// orbital hit buttons and the level name buttons, the dock (dock.ts), the carry, tap and key input, and the films
// that answer them (DS §4.1 to §4.5, §4.7; board-and-sim.md §2 to §6, §13). It reads the store and writes the board
// only through the frozen actions (ctx.actions). Coordinates: every layout number is in the diagram's view, which is
// placed 1:1 in px at the stage's corner, so a view point plus the stage's page corner is a page point.
import { diagram as engineDiagram, MO_ATOMS, moFormulaText, type OrbitalKey } from '../../../chem/mo'
import { orbSpoken } from '../../../kit/greek'
import { motion } from '../../../theme/tokens'
import type { State } from '../actions'
import type { Box, DiagramReport, PartCtx } from '../plug'
import { ms } from '../timing'
import { dockHtml, dockTight } from './dock'
import { ARROW_DEFS, orbMarkup, springFrames } from './glyphs'
import { foldTransform, layout, modeOf, type Frame, type MoLayout, type OrbitalBox } from './layout'
import { createLayer, type Layer } from './layer'
import { bankCue, boardView, demoRound, givenList, seedOf, snapName, speakLine, whatIfHolds, type BoardView } from './model'
import { diagramSvg } from './svg'
import { createSparks } from '../../../kit/sparks-dom'
import { playSwap, type Swap } from './swap'
import { createMolecule, type MoleculeApi } from './molecule'

const T = motion.t
const EASE = motion.ease
/** The spec's top bar height (§13.1 overhead); the module's real one is measured and the difference comes off the frame. */
const TOP_BAR = 54
/** Undo plays the last move's film reversed at 1.5x speed (board-and-sim.md §3.4, DS §4.8). */
const UNDO_SPEED = 1.5

export type Geo = {
  l: MoLayout
  /** The stage's corner in the host, in px. */
  sx: number
  sy: number
}

export type BoardApi = {
  report: () => DiagramReport | null
  cue: () => string | null
  cueFrame: (now: number, box: DOMRect, free: boolean) => import('../../../kit/cue').CueFrame | null
  busy: () => boolean
  stop: () => void
  // ---- M-FREE (lead fix round 1, rulings 2 and 7): free build's what-if switch and the refusal line
  /** Whether the board shows the other period 2 order (the what-if switch is on). */
  whatIf: () => boolean
  /** Turn the what-if switch (free build's panel row at the widths where the dock has no room for it). */
  toggleWhatIf: () => void
  /** Take the refusal line off (a species change, Fill for me). */
  clearToast: () => void
  /** Fix round 2 (code r2 n3): the dock has no room for the switch (the same test the dock uses), so free build's panel
   *  row carries it. */
  swapInPanel: () => boolean
  // ---- end M-FREE
}

type Carry = {
  from: 'bank' | OrbitalKey
  id: number
  touch: boolean
  start: { x: number; y: number }
  at: { x: number; y: number }
  carrying: boolean
  target: OrbitalKey | 'bank' | 'ao' | null
  ghost: HTMLElement | null
  pressed: HTMLElement | null
  zones: { key: OrbitalKey; r: DOMRect }[]
  aos: DOMRect[]
  bank: DOMRect | null
  vx: number
  last: number
}

export function createBoard(ctx: PartCtx): BoardApi {
  const { store, actions, words, root } = ctx
  const host = ctx.host!
  const dock = ctx.regions.dock
  const boardSection = dock.parentElement!
  const panel = ctx.regions.panel
  host.innerHTML = `<div class="mo-bd" data-center="none">${ARROW_DEFS}<div class="mo-tray" hidden><div class="mo-stage"></div></div><div class="mo-toast" aria-hidden="true"></div><div class="mo-say" aria-live="polite"></div><div class="mo-shout" aria-live="assertive"></div></div>`
  const bd = host.querySelector<HTMLElement>('.mo-bd')!
  const tray = bd.querySelector<HTMLElement>('.mo-tray')!
  const stage = bd.querySelector<HTMLElement>('.mo-stage')!
  const toast = bd.querySelector<HTMLElement>('.mo-toast')!
  const say = bd.querySelector<HTMLElement>('.mo-say')!
  const shout = bd.querySelector<HTMLElement>('.mo-shout')!
  // the board's own listeners end when it stops, or when the module leaves
  const off = new AbortController()
  ctx.signal.addEventListener('abort', () => off.abort(), { once: true })
  const on = { signal: off.signal }
  // the board's haptics, logged on the board element for the browser checks (T-HAPTIC): the web build plays none
  const feelLog: string[] = []
  const feel = (kind: Parameters<PartCtx['feel']>[0]) => {
    feelLog.push(kind)
    if (feelLog.length > 30) feelLog.shift()
    bd.dataset.feels = feelLog.join(' ')
    ctx.feel(kind)
  }
  const tier = () => ctx.motion.fx().tier
  const still = () => tier() === 'still'

  let view: BoardView = boardView(store.getState())
  let geo: Geo | null = null
  let drawnKey = ''
  let layer: Layer | null = null
  let films = 0
  let stepOpened = performance.now()
  let firstTry = false
  let carry: Carry | null = null
  let toastTimer = 0
  /** M-FREE (lead fix round 1, ruling 7): the species the refusal line is about. */
  let toastKey: string | null = null
  let retryRaf = 0
  const timers = new Set<number>()
  /** A timeout the board cancels when it stops (review r1 medium 7). */
  const later = (fn: () => void, wait: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      fn()
    }, wait)
    timers.add(id)
  }
  let lastStep: string | null = null
  /** Free build's what-if switch (board-and-sim.md §2.8, H5.swap): the board draws the other order for this species. */
  let whatIf = false
  let whatIfKey: string | null = null

  // ---- frame and size

  // held sideways the top bar sits in the panel's head, so it takes nothing from the board's height
  const topExcess = () => (window.innerHeight < 500 && window.innerWidth > window.innerHeight ? 0 : Math.max(0, ctx.regions.top.getBoundingClientRect().height - TOP_BAR))
  function frameOf(v: BoardView): Frame {
    // M-GUIDED (PM-2026-11-28 item 6, lead ruling): G6 gives the board's height back to the 36 px pitch floor (§13.1)
    const f: Frame = { width: window.innerWidth, height: window.innerHeight - topExcess(), step: v.step, asks: v.asks, orderBox: v.orderBox, giveBack: v.step === 'G6' }
    // ---- R3 (DIRECTION.md §3.3 "Fit the floor"): on desktop the diagram fits the floor box the host gives it
    const fb = floorBox()
    if (fb && modeOf(f.width, f.height) === 'desktop') f.floor = { width: fb.fw, height: fb.fh }
    // ---- end R3
    return f
  }

  // ---- R3: the floor box. Inside the kit tray (R2's mount: the host sits on `.mb-tray3d`'s floor) the whole host is
  // the floor and the kit draws the rim; before that the board draws its own tray in today's board region (tray at
  // 16, 58 with 100 px under it for the dock), and the floor is that tray inside its 14 px rim and 20 px padding.
  const FLOOR_PAD = 20
  const inKitTray = () => !!host.closest('.mb-tray3d')
  // Lead, R3 merge (2026-12-11): R2's host keeps the board region's box (mo.css R2, `.mo .mo-cam .mo-host`), so the
  // floor inside the kit tray is the host less the camera's insets and the tray's edge, read from the CSS that places
  // them (`--mo-cam-t/r/b/l` on `.mo-cam`, `--tray3d-edge` on `.mb-tray3d`); the kit draws the rim outside the floor.
  function kitFloor(hw: number, hh: number): [number, number, number, number] {
    const cam = host.closest<HTMLElement>('.mo-cam')
    const tray = host.closest<HTMLElement>('.mb-tray3d')
    const px = (el: HTMLElement | null, name: string) => (el ? parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0 : 0)
    const e = px(tray, '--tray3d-edge')
    const t = px(cam, '--mo-cam-t') + e
    const r = px(cam, '--mo-cam-r') + e
    const b = px(cam, '--mo-cam-b') + e
    const l = px(cam, '--mo-cam-l') + e
    return [l, t, hw - l - r, hh - t - b]
  }
  function floorBox(): { tx: number; ty: number; tw: number; th: number; fx: number; fy: number; fw: number; fh: number } | null {
    const hw = host.clientWidth
    const hh = host.clientHeight
    const kit = inKitTray()
    const [tx, ty, tw, th] = kit ? kitFloor(hw, hh) : [16, 58, hw - 32, hh - 158]
    const inset = kit ? FLOOR_PAD : 14 + FLOOR_PAD
    const fw = tw - 2 * inset
    const fh = th - 2 * inset
    // a host not laid out yet (hidden, or 0 tall) gives no floor: the W4b desktop layout draws until it is
    if (fw < 200 || fh < 120) return null
    return { tx, ty, tw, th, fx: inset, fy: inset, fw, fh }
  }
  // ---- end R3

  /** On a phone the board takes its height from the pitch rule (§13.1); the dock moves to the seam row from G3 on. */
  function size(v: BoardView, l: MoLayout | null) {
    const phone = !!l && l.mode === 'phone'
    root.classList.toggle('mo-sized', phone)
    root.classList.toggle('mo-sized-l', !!l && l.mode === 'landscape')
    if (phone) root.style.setProperty('--mo-board-h', `${Math.round(l.board.height - TOP_BAR)}px`)
    else root.style.removeProperty('--mo-board-h')
    // the seam row holds the dock in the fill steps; from G4 on it collapses (board-and-sim.md §13.1 seam table)
    const seam = !!l && l.mode !== 'desktop' && v.center === 'diagram' && v.fill
    root.classList.toggle('mo-has-seam', seam && l.mode === 'phone')
    dock.classList.toggle('is-seam', seam)
    dock.classList.toggle('is-board', !seam)
    if (seam && l.mode === 'phone' && dock.parentElement !== root) root.insertBefore(dock, panel)
    else if (seam && l.mode === 'landscape' && dock.parentElement !== panel) panel.prepend(dock)
    else if (!seam && dock.parentElement !== boardSection) boardSection.append(dock)
  }

  /** W6-C (FD1 free): the phone check strip's lowest edge in the board: `top: 0` (mo.css W6-C), a 48 px chip and its
   *  3 px lip (the phone `.mo-chip` rule). */
  const STRIP_END = 0 + 48 + 3
  function place(l: MoLayout) {
    const hw = host.clientWidth
    const hh = host.clientHeight
    let tx: number, ty: number, tw: number, th: number, sx: number, sy: number
    const rim = l.mode === 'desktop' ? 14 : l.board.width <= 288 ? 6 : 10
    const pad = l.mode === 'desktop' ? 20 : 8
    const fb = l.fitted ? floorBox() : null
    if (fb) {
      // R3: the view (the top band included) centered on both axes in the floor
      ;({ tx, ty, tw, th } = fb)
      sx = fb.fx + (fb.fw - l.view.width) / 2
      sy = fb.fy + Math.max(0, (fb.fh - l.view.height) / 2)
    } else if (l.mode === 'desktop') {
      tx = 16
      ty = 58
      tw = hw - 32
      th = hh - ty - 100
      sx = (tw - l.view.width) / 2
      sy = Math.max(rim + pad, (th - l.view.height) / 2)
    } else {
      tx = 16
      ty = l.group === 'g12' && l.mode === 'phone' ? 38 : 24
      tw = l.board.width
      th = hh - ty
      sx = l.viewX
      sy = rim + pad + Math.max(0, (th - 2 * (rim + pad) - l.view.height) / 2)
      // ---- W6-C (FD1 free): from G3 on the check strip hangs half over the rim (board-and-sim.md §5.1), and the top
      // row's arrows grow up from its bar, so the stage moves down until those arrows clear the strip's 48 px chips
      // and their 3 px lip by 2 px, at most 1 px into the tray's rim at the bottom (the pitch table of §13.1 stays as it
      // is; at 375x548 the Inner 1s line already sits at the rim)
      if (l.group !== 'g12' && l.levels.length) {
        // an arrow's top: the bar's center less half the bar, less the arrow's height over its tail (layer.ts arrows)
        const top = Math.min(...l.levels.map((v) => v.y)) - l.look.bar / 2 - (l.look.arrowH - l.look.arrowDrop)
        // the strip as drawn when it has chips (a wrapped name makes a chip taller than 48), else the phone rule's
        const strip = ctx.regions.checks
        const drawn = strip.childElementCount > 0 ? strip.getBoundingClientRect().bottom - host.getBoundingClientRect().top + 3 : 0
        const end = Math.max(drawn, window.innerWidth <= 880 ? STRIP_END : 0)
        const need = end + 2 - (ty + sy + top)
        sy += Math.max(0, Math.min(need, th - rim + 1 - sy - l.view.height))
      }
      // ---- end W6-C
    }
    Object.assign(tray.style, { left: `${tx}px`, top: `${ty}px`, width: `${tw}px`, height: `${Math.max(0, th)}px` })
    Object.assign(stage.style, { left: `${sx}px`, top: `${sy}px`, width: `${l.view.width}px`, height: `${l.view.height}px` })
    tray.dataset.mode = l.mode
    tray.dataset.group = l.group
    // R3: inside the kit tray the board's own tray loses its flat look (mo.css R3); the element stays for the checks
    tray.toggleAttribute('data-kit', inKitTray())
    geo = { l, sx: tx + sx, sy: ty + sy }
  }

  // ---- drawing

  function draw(s: State) {
    view = boardView(s)
    bd.dataset.center = view.center
    if (view.center === 'none' || !view.order || !view.species) {
      tray.hidden = true
      drawnKey = ''
      geo = null
      size(view, null)
      ctx.painter.paint('dock', '')
      return
    }
    // W6-fix: the switch belongs to the element, so a charge step keeps it (whatIfHolds)
    if (!whatIfHolds(whatIfKey, view.key) || s.mode !== 'build') whatIf = false
    // ---- M-FREE (lead fix round 1, ruling 7; design M2): a refusal line ends with the species it was about
    if (view.key !== toastKey) {
      hideToast()
      toastKey = view.key
    }
    // ---- end M-FREE
    const order = whatIf && view.order !== '1s' ? (view.order === 'mixed' ? 'unmixed' : 'mixed') : view.order
    const f = frameOf(view)
    const l = layout(diagramOf(order), f)
    const key = [view.key, order, l.group, l.mode, f.width, f.height, f.floor?.width, f.floor?.height, view.center, view.orderBox, view.aoElectrons, view.inner1s].join('|')
    size(view, l)
    tray.hidden = false
    if (key !== drawnKey) {
      const was = geo
      const sameSpecies = drawnKey.split('|')[0] === view.key && !!was
      drawnKey = key
      swap?.finish()
      const snap = sameSpecies && was && was.l.group !== l.group && was.l.mode !== 'desktop' && !still() ? snapshotOf(was) : null
      // electrons, rings and AO arrows are HTML: they FLIP from their old boxes on the crossfade's clock (§2.2)
      flipFrom = snap ? new Map([...stage.querySelectorAll<HTMLElement>('.mo-e[data-k]')].map((e) => [e.dataset.k!, e.getBoundingClientRect()])) : null
      place(l)
      stage.innerHTML =
        (view.center === 'diagram' ? diagramSvg(l, { axisWord: words.text('w.board.axis') }) : emptySvg(l)) + `<div class="mo-hits" role="group" aria-label="${words.html('w.mo.aria.board')}"></div>`
      layer = createLayer(ctx, stage, l, view)
      hits(l, s)
      if (snap) crossfade(snap, was!, l)
    }
    if (layer && geo) {
      layer.electrons(s, view)
      if (flipFrom) flip(flipFrom)
      flipFrom = null
      // M-3D-R (D13): the level the shape card explains is lit like a hovered one; never while a prediction is open,
      // where the card names no level (MO7)
      layer.highlight(s.view.highlight ?? (s.view.shape && !s.masked.includes('labels') ? s.view.shape : null))
    }
    names(s)
    paintDock(s)
    if (geo) ring(s.board.selected)
    // R3: the atoms' pose from the state (the bond in the top band, the magnet), unless a film owns them
    molecule?.sync(s)
  }

  function diagramOf(order: NonNullable<BoardView['order']>) {
    return diagramCache[order]
  }

  /** G1 and G2 before the pick: the axis only, the AO columns, no level (§2.8 "Before the pick"). */
  function emptySvg(l: MoLayout): string {
    return diagramSvg({ ...l, levels: [], links: [], neutral: null }, { axisWord: words.text('w.board.axis') })
  }

  /** One hit button per orbital zone (§2.4 "Targets"), roving tab stop (§3.6), and the name buttons (§2.5). */
  function hits(l: MoLayout, s: State) {
    const box = stage.querySelector<HTMLElement>('.mo-hits')!
    if (view.center !== 'diagram') {
      box.innerHTML = ''
      return
    }
    const sel = s.board.selected ?? l.levels[0]?.orbitals[0]?.key
    box.innerHTML =
      l.levels
        .flatMap((v) => v.orbitals.map((o) => `<button type="button" class="mo-hit" data-slot="${o.key}" data-cue="slot:${o.key}" tabindex="${o.key === sel ? 0 : -1}" style="left:${o.zone.x}px;top:${o.zone.y}px;width:${o.zone.w}px;height:${o.zone.h}px"></button>`))
        .join('') +
      l.levels.map((v) => `<span class="mo-levelbox" data-cue="level:${v.level}" style="left:${Math.min(...v.orbitals.map((o) => o.zone.x))}px;top:${v.orbitals[0]!.zone.y}px;width:${Math.max(...v.orbitals.map((o) => o.zone.x + o.zone.w)) - Math.min(...v.orbitals.map((o) => o.zone.x))}px;height:${v.orbitals[0]!.zone.h}px" aria-hidden="true"></span>`).join('') +
      l.levels.map((v) => `<button type="button" class="mo-name" data-cue="name:${v.level}" data-level="${v.level}" style="left:${v.labelHit.x}px;top:${v.labelHit.y}px;width:${v.labelHit.w}px;height:${v.labelHit.h}px" aria-label="${orbSpoken(snapName(v.orbitals[0]!.key))}"></button>`).join('') +
      `<span class="mo-focus" aria-hidden="true"></span>`
    names(s)
  }

  /** Each orbital button's accessible name follows what is shown (§14): no kind word, no masked count. */
  function names(s: State) {
    for (const b of stage.querySelectorAll<HTMLElement>('.mo-hit')) {
      const k = b.dataset.slot as OrbitalKey
      b.setAttribute('aria-label', orbitalName(k, s.board.placed[k]?.length ?? 0))
      b.toggleAttribute('aria-disabled', !view.fill)
    }
    const g41 = s.step === 'G4.1'
    for (const b of stage.querySelectorAll<HTMLButtonElement>('.mo-name')) {
      b.disabled = g41
      // M-3D-R (D13): the name says whether its shape card is open; a name that opens no card here (G4.1, a prediction
      // open, MO7) says nothing about one (code r2 N5)
      if (g41 || s.masked.includes('labels')) b.removeAttribute('aria-expanded')
      else b.setAttribute('aria-expanded', String(s.view.shape === b.dataset.level))
    }
  }
  function orbitalName(k: OrbitalKey, n: number): string {
    const spoken = orbSpoken(snapName(k))
    const st = S()
    // the kind word joins the name once G4.1 is answered, and in free build (board-and-sim.md §14); never before
    const kind = st.mode === 'build' || st.answers['G4.1']?.right === true || ['G4.2', 'G4.3', 'G4.4', 'G5.1', 'G5.2', 'G6', 'G7.1', 'G7.2'].includes(st.step ?? '')
    const lv = geo?.l.levels.find((v) => v.orbitals.some((o) => o.key === k))
    const marked = st.board.marks.some((m) => m.key === k)
    let name: string
    if (kind && lv && !k.startsWith('pi')) name = words.text('w.aria.orb-kind', { spoken, 'bonding / antibonding': lv.bonding ? 'bonding' : 'antibonding', electrons: words.plural(n, 'electron') })
    else if (k.startsWith('pi')) name = words.text('w.aria.pi', { spoken: kind && lv ? `${spoken}, ${lv.bonding ? 'bonding' : 'antibonding'}` : spoken, 'left / right': k.endsWith('-y') ? 'left' : 'right', electrons: words.plural(n, 'electron') })
    else name = words.text('w.aria.orb', { spoken, electrons: words.plural(n, 'electron') })
    return marked ? `${name}, ${words.text('w.aria.marked')}` : name
  }

  function paintDock(s: State) {
    if (!view.fill || !view.species || !geo) {
      ctx.painter.paint('dock', '')
      return
    }
    const student = Object.values(s.board.owner).reduce((n, w) => n + (w ?? []).filter((x) => x === 'student').length, 0)
    const q = view.species.charge
    const tag = q !== 0 && student === 0 && view.step !== 'free' ? words.text(q < 0 ? 'w.board.charge-minus' : 'w.board.charge-plus', { q: `${Math.abs(q)}${q < 0 ? '−' : '+'}`, k: Math.abs(q) }) : null
    const count = s.board.bank > 0 ? words.text('w.board.bank', { n: s.board.bank }) : words.text('w.board.bank-done')
    const phone = geo.l.mode !== 'desktop'
    const swap = view.step === 'free' && view.order !== '1s' && S().solved.includes('L9') ? whatIf : null
    ctx.painter.paint(
      'dock',
      dockHtml(
        ctx,
        {
          sockets: s.board.bank + student,
          bank: s.board.bank,
          line: tag ?? count,
          label: tag ? `${count}. ${tag}` : count,
          canRemove: student > 0,
          canUndo: s.history.length > 0,
          canClear: student > 0,
          // the what-if switch: in the dock on desktop and on a phone wide enough; at 320 wide and held sideways it goes
          // to free build's panel row (W5, lead r3). M-FREE (lead fix round 1, ruling 2; DECISIONS Q52): only once L9
          // is finished
          swap,
          // M-GUIDED (DEMO-FIX 3): the bank stays the glow target through the fill, not only until the first try
          cue: bankCue(S(), actions),
        },
        // (mo.css: the desktop dock stands 16 px in from the board's sides)
        { phone, narrow: swapInPanel(), tight: phone ? 0 : dockTight((dock.parentElement?.clientWidth ?? 0) - 32, swap !== null) },
      ),
    )
    dock.dataset.layout = phone ? 'seam' : 'desk'
    // 320 wide, and held sideways (the dock in the 300 px panel): the 117 px bank and icon buttons (§13.1)
    dock.classList.toggle('is-narrow', swapInPanel())
  }

  /** The grape ring on the selected or focused orbital (§2.4 "Selected"); it slides between orbitals. */
  function ring(k: OrbitalKey | null) {
    const r = stage.querySelector<HTMLElement>('.mo-focus')
    if (!r || !geo) return
    const o = k ? orbital(k) : null
    r.classList.toggle('is-on', !!o && view.fill)
    if (!o) return
    // the ring holds the orbital's arrows and its bar, never the label under a desktop line
    const lk = geo.l.look
    // its 6.5 px outset stays clear of the text under the line: a desktop label, or the phone's Inner 1s tag
    const lv = geo.l.levels.find((v) => v.orbitals.some((x) => x.key === k))!
    // ---- M-FREE fix round 2 (gate r2 m5; a guided change too): a phone's label sits 6 px left of the line, so the
    // ring's left edge and its 6.5 px outset start past the label's right edge, never over its last glyph
    // edge. The drawn text (its star and subscript included) runs past the layout's label box, so it is measured
    let labelRight = -Infinity
    if (geo.l.mode !== 'desktop') {
      const sr = stage.getBoundingClientRect()
      const sk = stage.offsetWidth > 0 ? sr.width / stage.offsetWidth : 1
      for (const g of stage.querySelectorAll<SVGGElement>('g.mo-label')) {
        const r = g.getBoundingClientRect()
        const cy = (r.top + r.height / 2 - sr.top) / sk
        const right = (r.right - sr.left) / sk
        if (r.width > 0 && Math.abs(cy - o.y) < lk.bar + lv.label.h && right <= o.x1 + 1) labelRight = Math.max(labelRight, right + 6.5 + 1)
      }
    }
    // ---- end M-FREE
    const x = Math.max(o.x1 - 6, Math.min(o.x1 + 3, labelRight))
    const w = o.x2 + 6 - x
    const top = o.y - lk.bar / 2 + lk.arrowDrop - lk.arrowH - 4
    // the ring ends at the bar's bottom plus the lip's peek, so the bar and its refusal overlay stay inside it (r3); it
    // pulls up toward the text under the line (the desktop label's drawn top, the phone's Inner 1s tag) but never onto
    // the bar itself
    const barBottom = o.y + lk.bar / 2
    const textTop = geo.l.mode === 'desktop' ? lv.label.y + (lk.labelH - lk.subDrop) * 0.78 - lk.glyph * 0.75 : lv === geo.l.levels[0] && view.inner1s ? o.y + lk.bar / 2 + lk.lipPeek + 4 : Infinity
    const bottom = Math.max(barBottom + 0.5, Math.min(barBottom + lk.lipPeek, textTop - 6.5 - 1))
    const h = bottom - top
    r.style.width = `${w}px`
    r.style.height = `${h}px`
    r.style.transform = `translate(${x}px, ${top}px)`
  }

  const orbital = (k: OrbitalKey): OrbitalBox | null => geo?.l.levels.flatMap((v) => v.orbitals).find((o) => o.key === k) ?? null

  // ---- words on the board

  function showToast(text: string, loud = false, k?: OrbitalKey) {
    // inside the tray, under its top rim; on a phone, at the bottom when the level it names is in the top half
    if (geo) {
      // desktop: inside the tray under its rim; phone: in the band above the tray (r3), over the rim, never a row's text
      const trayTop = parseFloat(tray.style.top) || 0
      toast.style.top = geo.l.mode === 'desktop' ? `${trayTop + 18}px` : '2px'
      // ---- M-FREE (lead fix round 1, ruling 6; design B2): on a phone and held sideways the check strip sits over that
      // band, so the line goes under the strip, where nothing covers it
      const strip = ctx.regions.checks.getBoundingClientRect()
      if (geo.l.mode !== 'desktop' && strip.height > 0 && ctx.regions.checks.childElementCount > 0) toast.style.top = `${Math.round(strip.bottom - bd.getBoundingClientRect().top + 6)}px`
      // ---- end M-FREE
      toast.style.bottom = ''
    }
    toast.innerHTML = `<span class="mo-toast-in mo-piece">${orbMarkup(words.markup, text)}</span>`
    // ---- M-FREE fix round 2 (gate r2 n3): on a phone the line under the strip covered the board's top rows, so a
    // refused press on a top orbital hid that orbital. When the line would sit over the orbital it names, it goes just
    // under that orbital's row, or above it where there is no room under it
    if (geo && geo.l.mode !== 'desktop' && k) {
      const hit = stage.querySelector<HTMLElement>(`.mo-hit[data-slot="${k}"]`)?.getBoundingClientRect()
      const t = toast.getBoundingClientRect()
      const b = bd.getBoundingClientRect()
      if (hit && hit.height > 0 && t.top < hit.bottom && t.bottom > hit.top) {
        // under the row where it fits, else above it where it fits, else in the bigger of the two gaps
        const under = hit.bottom - b.top + 6
        const above = hit.top - b.top - t.height - 6
        const top = under + t.height <= b.height ? under : above >= 0 ? above : b.height - (hit.bottom - b.top) >= hit.top - b.top ? under : Math.max(0, above)
        toast.style.top = `${Math.round(top)}px`
      }
    }
    // ---- end M-FREE
    toast.classList.add('is-on')
    speak(loud ? shout : say, text)
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => toast.classList.remove('is-on'), ms('toastHold'))
  }
  // ---- M-FREE (lead fix round 1, ruling 7; fix round 2, code r2 n3: one rule for where the switch goes)
  /** 320 wide, and held sideways (the dock in the 300 px panel): the 117 px bank and icon buttons, with no room for the
   *  what-if switch (§13.1). Before a layout, the window's own shape. */
  function swapInPanel(): boolean {
    return window.innerWidth <= 340 || (geo ? geo.l.mode === 'landscape' : window.innerHeight < 500 && window.innerWidth > window.innerHeight)
  }
  function hideToast() {
    window.clearTimeout(toastTimer)
    toast.classList.remove('is-on')
  }
  // ---- end M-FREE
  // ---- W6-C (w6-code.md item 20): the same refusal said twice is heard twice; fix/h3-forms: a new line is written at
  // once, with the move (model.ts speakLine)
  const liveFrames = new Map<HTMLElement, number>()
  const speak = (el: HTMLElement, text: string) => speakLine(el, text, requestAnimationFrame, cancelAnimationFrame, liveFrames)
  const announce = (text: string) => speak(say, text)
  off.signal.addEventListener('abort', () => liveFrames.forEach((f) => cancelAnimationFrame(f)))
  // ---- end W6-C

  // ---- moves

  const S = () => store.getState()
  const total = () => {
    const s = S()
    return s.board.bank + Object.values(s.board.placed).reduce((n, v) => n + (v?.length ?? 0), 0)
  }
  const studentIn = (k: OrbitalKey) => (S().board.owner[k] ?? []).includes('student')
  const appIn = (k: OrbitalKey) => (S().board.owner[k] ?? []).includes('app')

  /** A tap, Enter, Space or + on an orbital (§3.2, §3.5, §3.8). `from` is where a flying ball starts (a page point). */
  function addTo(k: OrbitalKey, from: { x: number; y: number } | null, kind: 'tap' | 'drop') {
    const s = S()
    if (!view.fill) return
    if (s.board.bank <= 0) {
      layer?.nudge(k)
      // W6-C (w6-code.md item 7): H2+'s one electron reads singular
      showToast(words.text(total() === 1 ? 'w.board.empty-bank.one' : 'w.board.empty-bank', { n: total() }))
      store.update((x) => actions.selectOrbital(x, k))
      return
    }
    const next = actions.addElectron(s, k)
    if (next === s) {
      refuseHere(k)
      return
    }
    firstTry = true
    const src = from ?? bankBallPoint()
    store.set(next)
    const n = next.board.placed[k]?.length ?? 0
    layer?.land(k, n - 1, src, kind, () => feel('land'), { onPair })
    announce(words.text('w.g3.aria.add', { 'orb spoken': orbSpoken(snapName(k)), electrons: words.plural(n, 'electron'), m: placedCount(next), n: total() }))
  }
  const placedCount = (s: State) => Object.values(s.board.placed).reduce((n, v) => n + (v?.length ?? 0), 0)

  /** The first 3 pairs a lesson forms get the "spins the other way" label (steps-g1-g3.md §5.5). */
  let pairsShown = 0
  let pairLesson: string | null = null
  function onPair(k: OrbitalKey) {
    const lesson = `${S().lesson}`
    if (lesson !== pairLesson) {
      pairLesson = lesson
      pairsShown = 0
    }
    if (pairsShown >= 3 || S().mode === 'build') return
    pairsShown++
    layer?.spinLabel(k, words.text('w.g3.spin-label'))
  }

  /** A tap, Enter, Space or + on a full orbital (DS §4.4 F-04, lead r1): a ball leaves the bank for 6 px above the
   *  orbital, shakes there while the strawDeep bar blinks, and goes back to the bank on its carry. The pair on the
   *  orbital stays still, so only the refused electron reads as wrong. The bank count never changes. */
  function refuseHere(k: OrbitalKey) {
    store.update((x) => actions.selectOrbital(x, k))
    const g = ghostAt(bankBallPoint())
    refuseGhost(g, bankBallPoint(), k, bankBallPoint())
  }
  /** A ball like the carried one, at a page point (for a refusal that starts from the bank). */
  function ghostAt(p: { x: number; y: number }): HTMLElement {
    const rb = root.getBoundingClientRect()
    const g = document.createElement('span')
    g.className = 'mo-ghost'
    g.innerHTML = '<span class="mo-ghost-shadow"></span><b class="mo-ball"></b><span class="mo-snap"></span>'
    g.style.transform = `translate3d(${p.x - rb.left}px, ${p.y - rb.top}px, 0)`
    ctx.fx.append(g)
    return g
  }

  /** "− electron", Delete, Backspace or − on an orbital (§3.4, §3.8, RULINGS X-M11). */
  function removeFrom(k: OrbitalKey) {
    const s = S()
    if (!view.fill) return
    if (!studentIn(k)) {
      layer?.nudge(k)
      if (appIn(k)) given()
      return
    }
    const idx = (s.board.owner[k] ?? []).lastIndexOf('student')
    const from = layer?.electronPoint(k, idx) ?? null
    const next = actions.removeElectron(s, k)
    if (next === s) {
      if (g3cRefused()) layer?.nudge(k)
      return
    }
    firstTry = true
    store.set(next)
    if (from) layer?.flyToBank(from, bankBallPoint())
    const n = next.board.placed[k]?.length ?? 0
    announce(words.text('w.g3.aria.remove', { 'orb spoken': orbSpoken(snapName(k)), electrons: words.plural(n, 'electron'), m: placedCount(next), n: total() }))
  }

  // M-GUIDED (DEMO-FIX review B1, lead 2026-11-29): a G3c move the step does not take says why and points at Undo
  function g3cRefused(): boolean {
    const s = S()
    if (s.step !== 'G3c.move' || !view.species) return false
    const n = Object.values(s.board.placed).reduce((m, e) => m + (e?.length ?? 0), 0)
    showToast(words.text('w.g3c.toast.extra', { S: moFormulaText(view.species), n }), true)
    return true
  }

  function given() {
    if (!view.order) return
    const list = givenList(view.order, S().board, words)
    if (list) showToast(words.text('w.g3.toast.given', { list }))
  }

  function aoRefusal() {
    if (!view.species) return
    const el = view.species.atoms[0]
    const p1 = MO_ATOMS[el].period === 1
    showToast(words.text(p1 ? 'w.g3.toast.ao-p1' : 'w.g3.toast.ao', { X: MO_ATOMS[el].name.toLowerCase(), S: moFormulaText(view.species) }), true)
  }

  function bankBallPoint(): { x: number; y: number } {
    const balls = [...dock.querySelectorAll<HTMLElement>('.mo-socket.has-ball')]
    const b = balls[balls.length - 1] ?? dock.querySelector<HTMLElement>('.mo-bank')
    if (!b) return { x: window.innerWidth / 2, y: window.innerHeight }
    const r = b.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }

  // ---- input: press, carry, drop (DS §4.1; board-and-sim.md §3.2, §3.4)

  const pageOfView = (x: number, y: number) => {
    const h = host.getBoundingClientRect()
    return { x: h.left + (geo?.sx ?? 0) + x, y: h.top + (geo?.sy ?? 0) + y }
  }
  function zonesNow(): Carry['zones'] {
    return [...stage.querySelectorAll<HTMLElement>('.mo-hit')].map((b) => ({ key: b.dataset.slot as OrbitalKey, r: b.getBoundingClientRect() }))
  }
  function aoBoxes(): DOMRect[] {
    if (!geo) return []
    const l = geo.l
    const half = Math.max(14, l.pitch / 2)
    return l.aos.map((a) => {
      const p = pageOfView(a.lines[0]!.x1 - 4, a.y - half)
      return new DOMRect(p.x, p.y, a.lines[a.lines.length - 1]!.x2 - a.lines[0]!.x1 + 8, 2 * half)
    })
  }
  const inside = (r: DOMRect, p: { x: number; y: number }, pad = 0) => p.x >= r.left - pad && p.x <= r.right + pad && p.y >= r.top - pad && p.y <= r.bottom + pad

  /** The ball's center under a pointer: 40 px above a finger (px.ride), under the mouse. */
  const ballAt = (c: Carry, p: { x: number; y: number }) => ({ x: p.x, y: p.y - (c.touch ? motion.px.ride : 0) })

  function targetOf(c: Carry, p: { x: number; y: number }): Carry['target'] {
    if (c.bank && c.from !== 'bank' && inside(c.bank, p)) return 'bank'
    // hysteresis: the current zone holds until the ball is px.hysteresis past its edge (F-02)
    if (c.target && c.target !== 'bank' && c.target !== 'ao') {
      const z = c.zones.find((z) => z.key === c.target)
      if (z && inside(z.r, p, motion.px.hysteresis)) return c.target
    }
    const z = c.zones.find((z) => inside(z.r, p))
    if (z) return z.key
    if (c.aos.some((r) => inside(r, p))) return 'ao'
    return null
  }

  function onDown(e: PointerEvent) {
    if (carry || e.button > 0) return
    const t = e.target as HTMLElement
    const hit = t.closest<HTMLElement>('.mo-hit')
    const bank = t.closest<HTMLElement>('.mo-bank')
    if (!view.fill || (!hit && !bank)) return
    if (bank && S().board.bank <= 0) return
    e.preventDefault()
    const from: Carry['from'] = bank ? 'bank' : (hit!.dataset.slot as OrbitalKey)
    carry = { from, id: e.pointerId, touch: e.pointerType === 'touch', start: { x: e.clientX, y: e.clientY }, at: { x: e.clientX, y: e.clientY }, carrying: false, target: null, ghost: null, pressed: null, zones: [], aos: [], bank: null, vx: 0, last: performance.now() }
    try {
      ;(bank ?? hit!).setPointerCapture(e.pointerId)
    } catch {
      /* a synthetic press has no capture */
    }
    // every target answers on pointerdown within one frame (F-18): the ball or the arrow squashes, a bar sinks
    if (bank) {
      const ball = [...dock.querySelectorAll<HTMLElement>('.mo-socket.has-ball .mo-ball')].pop() ?? null
      carry.pressed = ball
      ball?.classList.add('is-pressed')
    } else layer?.press(from as OrbitalKey, true)
  }

  function onMove(e: PointerEvent) {
    const c = carry
    if (!c || e.pointerId !== c.id) return
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      endCarry(c, true)
      return
    }
    c.at = { x: e.clientX, y: e.clientY }
    const dist = Math.hypot(c.at.x - c.start.x, c.at.y - c.start.y)
    if (!c.carrying) {
      if (dist < (c.touch ? motion.px.dragTouch : motion.px.dragMouse)) return
      if (c.from !== 'bank') {
        const k = c.from
        layer?.press(k, false)
        if (!studentIn(k)) {
          // an app-given electron does not lift: the nudge and the toast (X-M11); an empty orbital starts nothing
          if (appIn(k)) {
            layer?.nudge(k)
            given()
          }
          carry = null
          return
        }
      }
      startCarry(c)
    }
    moveGhost(c)
  }

  function startCarry(c: Carry) {
    c.carrying = true
    firstTry = true
    ctx.cue.wake()
    c.zones = zonesNow()
    c.aos = aoBoxes()
    const bankEl = dock.querySelector<HTMLElement>('.mo-bank')
    c.bank = c.from === 'bank' ? null : dock.classList.contains('is-seam') ? dock.getBoundingClientRect() : (bankEl?.getBoundingClientRect() ?? null)
    c.pressed?.classList.remove('is-pressed')
    if (c.from === 'bank') c.pressed?.closest('.mo-socket')?.classList.add('is-lifted')
    else {
      layer?.lift(c.from, (S().board.owner[c.from] ?? []).lastIndexOf('student'), true)
      dock.classList.add('is-drop')
    }
    const g = document.createElement('span')
    g.className = 'mo-ghost'
    g.innerHTML = '<span class="mo-ghost-shadow"></span><b class="mo-ball"></b><span class="mo-snap"></span>'
    ctx.fx.append(g)
    c.ghost = g
    if (!still()) g.querySelector('.mo-ball')!.animate([{ scale: motion.scale.press }, { scale: motion.scale.carried }], { duration: T.press, easing: EASE.spring, fill: 'forwards' })
    else g.classList.add('is-still')
    feel('tick')
  }

  function moveGhost(c: Carry) {
    const g = c.ghost
    if (!g) return
    const p = ballAt(c, c.at)
    const rb = root.getBoundingClientRect()
    const now = performance.now()
    const dt = Math.max(1, now - c.last)
    const v = (p.x - (c.last ? c.vx : p.x)) / dt
    c.last = now
    c.vx = p.x
    const s = still() ? 0 : Math.min(0.12, Math.abs(v) * 0.02)
    g.style.transform = `translate3d(${p.x - rb.left}px, ${p.y - rb.top}px, 0)`
    ;(g.querySelector('.mo-ball') as HTMLElement).style.setProperty('--stretch', `${1 + s}, ${1 - s / 2}`)
    const t = targetOf(c, p)
    if (t !== c.target) {
      if (c.target && c.target !== 'bank' && c.target !== 'ao') layer?.preview(c.target, false)
      c.target = t
      const snap = g.querySelector<HTMLElement>('.mo-snap')!
      if (t && t !== 'bank' && t !== 'ao') {
        const full = (S().board.placed[t]?.length ?? 0) >= 2 && t !== c.from
        layer?.preview(t, !full)
        snap.innerHTML = orbMarkup(words.markup, words.text(full ? 'w.board.snap-full' : 'w.board.snap', { orb: snapName(t) }), 600)
        snap.classList.toggle('is-full', full)
        snap.classList.add('is-on')
        feel('tick')
      } else snap.classList.remove('is-on')
      dock.classList.toggle('is-over', t === 'bank')
    }
    // the label sits away from the thumb: left of the ball in the right 60% of the board
    const snap = g.querySelector<HTMLElement>('.mo-snap')!
    snap.classList.toggle('is-left', p.x - rb.left > rb.width * 0.4)
  }

  function endCarry(c: Carry, cancel: boolean) {
    carry = null
    if (!c.carrying) {
      c.pressed?.classList.remove('is-pressed')
      if (c.from !== 'bank') layer?.press(c.from, false)
      if (!cancel && c.from !== 'bank') tap(c.from)
      return
    }
    const g = c.ghost!
    const p = ballAt(c, c.at)
    const t = cancel ? null : c.target
    if (c.target && c.target !== 'bank' && c.target !== 'ao') layer?.preview(c.target, false)
    dock.classList.remove('is-drop', 'is-over')
    c.pressed?.closest('.mo-socket')?.classList.remove('is-lifted')
    const back = () => {
      if (c.from === 'bank') returnGhost(g, bankBallPoint())
      else {
        const idx = (S().board.owner[c.from] ?? []).lastIndexOf('student')
        const pt = layer?.electronPoint(c.from, idx)
        returnGhost(g, pt ?? bankBallPoint(), () => layer?.lift(c.from as OrbitalKey, idx, false))
      }
    }
    if (!t) return back()
    // a refused drop returns the electron where it came from: the bank, or its own orbital, visible again (r1 high 1)
    const fromIdx = c.from === 'bank' ? -1 : (S().board.owner[c.from] ?? []).lastIndexOf('student')
    const home = c.from === 'bank' ? bankBallPoint() : (layer?.electronPoint(c.from, fromIdx) ?? bankBallPoint())
    const relift = c.from === 'bank' ? undefined : () => layer?.lift(c.from as OrbitalKey, fromIdx, false)
    if (t === 'ao') {
      refuseGhost(g, p, null, home, relift, aoRefusal)
      return
    }
    if (t === 'bank') {
      g.remove()
      if (c.from !== 'bank') {
        const k = c.from
        const s = S()
        const next = actions.removeElectron(s, k)
        if (next !== s) store.set(next)
        else g3cRefused()
        dock.querySelector('.mo-bank')?.animate([{ scale: 0.94 }, { scale: 1 }], { duration: still() ? 0 : T.quick, easing: EASE.spring })
      }
      return
    }
    if (c.from === 'bank') {
      const s = S()
      const next = actions.addElectron(s, t)
      if (next === s) {
        refuseGhost(g, p, t, home, relift)
        return
      }
      g.remove()
      store.set(next)
      layer?.land(t, (next.board.placed[t]?.length ?? 1) - 1, p, 'drop', () => feel('land'), { onPair })
      announce(words.text('w.g3.aria.add', { 'orb spoken': orbSpoken(snapName(t)), electrons: words.plural(next.board.placed[t]?.length ?? 0, 'electron'), m: placedCount(next), n: total() }))
      return
    }
    // an arrow carried from one orbital to another
    if (t === c.from) return back()
    const s = S()
    const next = actions.moveElectron(s, c.from, t)
    if (next === s) {
      refuseGhost(g, p, t, home, relift)
      return
    }
    g.remove()
    store.set(next)
    layer?.land(t, (next.board.placed[t]?.length ?? 1) - 1, p, 'drop', () => feel('land'), { onPair })
  }

  /** A press released before the drag threshold: a tap on the orbital adds (§3.8; a tap on an electron is a tap on its orbital). */
  function tap(k: OrbitalKey) {
    firstTry = true
    store.update((x) => actions.selectOrbital(x, k))
    addTo(k, null, 'tap')
  }

  /** Release with no target: back to where it came from on the carry spring, scale 0.85 → 1, no shake (F-05). */
  function returnGhost(g: HTMLElement, to: { x: number; y: number }, done?: () => void) {
    if (still()) {
      g.remove()
      done?.()
      return
    }
    // back on the carry spring, scale 0.85 -> 1 (DS §4.1 F-05, §4.4 F-04)
    const rb = root.getBoundingClientRect()
    const m = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(g.getAnimations().length ? getComputedStyle(g).transform : g.style.transform)
    const fromM = new DOMMatrix(getComputedStyle(g).transform)
    const fx = m ? Number(m[1]) : fromM.e
    const fy = m ? Number(m[2]) : fromM.f
    const tx = to.x - rb.left
    const ty = to.y - rb.top
    const sp = springFrames(motion.spring.carry)
    for (const an of g.getAnimations()) an.cancel()
    const a = g.animate(
      sp.frames.map((f) => ({ offset: f.offset, transform: `translate3d(${fx + (tx - fx) * f.p}px, ${fy + (ty - fy) * f.p}px, 0) scale(${0.85 + 0.15 * f.p})` })),
      { duration: sp.ms, fill: 'forwards' },
    )
    films++
    a.onfinish = a.oncancel = () => {
      films--
      g.remove()
      done?.()
    }
  }

  /** The refusal film (DS §4.4): 6 px above the spot in 80 ms, mb-no with the strawDeep overlay, `refuse`, the line, then back. */
  function refuseGhost(g: HTMLElement, p: { x: number; y: number }, k: OrbitalKey | null, home: { x: number; y: number }, after?: () => void, onShake?: () => void) {
    // the line, the strawDeep blink and the haptic all start on the first shake frame (DS §4.4 F-04)
    const shake = () => {
      if (k) {
        // M-GUIDED (DEMO-FIX review B1): in G3c a refused move is the step's rule unless the orbital is full
        if ((S().board.placed[k]?.length ?? 0) >= 2 || !g3cRefused()) showToast(words.text('w.board.full', { orb: snapName(k) }), true, k)
        layer?.refuse(k)
      }
      onShake?.()
      feel('refuse')
    }
    if (still()) {
      shake()
      g.remove()
      after?.()
      return
    }
    const rb = root.getBoundingClientRect()
    const o = k ? orbital(k) : null
    // 6 px above the spot: over a full orbital, 6 px above its arrows' tops, so the pair the line names stays in view
    const lk = geo?.l.look
    const above = o && lk ? pageOfView((o.x1 + o.x2) / 2, o.y - lk.bar / 2 + lk.arrowDrop - lk.arrowH - 6 - 8) : p
    films++
    const ball = g.querySelector<HTMLElement>('.mo-ball')!
    g.animate([{ transform: g.style.transform }, { transform: `translate3d(${above.x - rb.left}px, ${above.y - rb.top}px, 0)` }], { duration: ms('refuseLift'), easing: EASE.ease, fill: 'forwards' }).onfinish = () => {
      ball.classList.add('mo-shake')
      shake()
      later(() => {
        films--
        returnGhost(g, home, after)
      }, T.enter)
    }
  }

  function onUp(e: PointerEvent) {
    if (!carry || e.pointerId !== carry.id) return
    endCarry(carry, false)
  }
  function onCancel(e: PointerEvent) {
    if (!carry || e.pointerId !== carry.id) return
    endCarry(carry, true)
  }

  // ---- keys (§3.6, §3.8): one tab stop with a roving focus, Enter / Space / + add, Delete / Backspace / − take off

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && carry) {
      endCarry(carry, true)
      return
    }
    if (carry) return
    if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      undoMove()
      return
    }
    const hit = (e.target as HTMLElement).closest?.('.mo-hit') as HTMLElement | null
    const bank = (e.target as HTMLElement).closest?.('.mo-bank')
    if (bank && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      const k = S().board.selected
      if (k) addTo(k, null, 'tap')
      else layer?.nudgeAll()
      return
    }
    if (!hit || !geo) return
    const k = hit.dataset.slot as OrbitalKey
    const order = geo.l.levels
    const li = order.findIndex((v) => v.orbitals.some((o) => o.key === k))
    const lv = order[li]!
    const oi = lv.orbitals.findIndex((o) => o.key === k)
    let to: OrbitalKey | null = null
    if (e.key === 'ArrowUp') to = order[Math.min(order.length - 1, li + 1)]!.orbitals[0]!.key
    else if (e.key === 'ArrowDown') to = order[Math.max(0, li - 1)]!.orbitals[0]!.key
    else if (e.key === 'ArrowLeft') to = lv.orbitals[Math.max(0, oi - 1)]!.key
    else if (e.key === 'ArrowRight') to = lv.orbitals[Math.min(lv.orbitals.length - 1, oi + 1)]!.key
    if (to) {
      e.preventDefault()
      focusOrbital(to)
      return
    }
    if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      undoMove()
      return
    }
    if (!view.fill) return
    if (e.key === 'Enter' || e.key === ' ' || e.key === '+') {
      e.preventDefault()
      firstTry = true
      addTo(k, null, 'tap')
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '-' || e.key === '−') {
      e.preventDefault()
      firstTry = true
      removeFrom(k)
    }
  }
  function focusOrbital(k: OrbitalKey) {
    for (const b of stage.querySelectorAll<HTMLElement>('.mo-hit')) b.tabIndex = b.dataset.slot === k ? 0 : -1
    stage.querySelector<HTMLElement>(`.mo-hit[data-slot="${k}"]`)?.focus()
    store.update((x) => actions.selectOrbital(x, k))
  }
  function onFocus(e: FocusEvent) {
    const hit = (e.target as HTMLElement).closest?.('.mo-hit') as HTMLElement | null
    if (!hit) return
    for (const b of stage.querySelectorAll<HTMLElement>('.mo-hit')) b.tabIndex = b === hit ? 0 : -1
    store.update((x) => actions.selectOrbital(x, hit.dataset.slot as OrbitalKey))
  }

  function onDockClick(e: MouseEvent) {
    if (carry) return
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')
    if (!b || !dock.contains(b)) return
    const act = b.dataset.act
    const k = S().board.selected
    if (act === 'add') {
      if (k) addTo(k, null, 'tap')
      else layer?.nudgeAll()
    } else if (act === 'remove') {
      if (k) removeFrom(k)
    } else if (act === 'undo') {
      firstTry = true
      undoMove()
    } else if (act === 'whatif') {
      whatIfSwitch()
    } else if (act === 'clear') {
      firstTry = true
      // M-FREE (design M2): Clear takes the refusal line off with the electrons
      hideToast()
      const before = S()
      const next = actions.clearBoard(before)
      if (next !== before) {
        layer?.clearFilm(before, bankBallPoint())
        store.set(next)
        feel('land')
      }
    }
  }

  /** Free build's what-if switch (H5.swap): the board plays the shot itself, since free build's place always gives the
   *  short version (DS §5.1) and Still its end frame; the electrons ride with their orbitals. */
  function whatIfSwitch() {
    if (!geo || view.order === '1s' || swap) return
    const before = geo.l
    whatIf = !whatIf
    whatIfKey = view.key
    drawnKey = ''
    draw(S())
    // M-FREE (lead fix round 1, ruling 2): free build's readings follow the order shown
    root.dispatchEvent(new CustomEvent('mo-whatif'))
    if (!geo) return
    const t = tier()
    void ctx.shots.play(t === 'still' ? { play: 'H5', part: 'swap', version: 'end' } : { play: 'H5', part: 'swap', version: 'short', cuts: t === 'lite' ? 'lite' : 'none' })
    if (t === 'still') return
    const pick = { play: 'H5', part: 'swap', version: 'short' as const, cuts: t === 'lite' ? ('lite' as const) : ('none' as const) }
    const st = ctx.shots.stamp()
    if (!st) return
    followed = st.startedAt
    swap = playSwap(ctx, stage, geo.l, before, st, ctx.shots.beats(pick), () => {
      swap = null
      ctx.cue.wake()
    }, 'swap')
  }

  /** Undo (board-and-sim.md §3.4, DS §4.8): the last move's film reversed at 1.5x speed, with that film's haptic. An
   *  electron that comes back to an orbital lands from where it left (the bank, or the orbital it was moved to) and
   *  fires `land`; an electron that leaves arcs back to the bank, which fires nothing, as a removal does. */
  function undoMove() {
    const before = S()
    const next = actions.undo(before)
    if (next === before) return
    const studentOf = (st: State, k: OrbitalKey) => (st.board.owner[k] ?? []).filter((w) => w === 'student').length
    const keys = geo ? geo.l.levels.flatMap((v) => v.orbitals.map((o) => o.key)) : []
    const leaving: { k: OrbitalKey; p: { x: number; y: number } }[] = []
    const arriving: { k: OrbitalKey; i: number }[] = []
    for (const k of keys) {
      const d = studentOf(next, k) - studentOf(before, k)
      const n0 = before.board.placed[k]?.length ?? 0
      for (let j = 0; j < -d; j++) {
        const p = layer?.electronPoint(k, n0 - 1 - j)
        if (p) leaving.push({ k, p })
      }
      const n1 = next.board.placed[k]?.length ?? 0
      for (let j = 0; j < d; j++) arriving.push({ k, i: n1 - 1 - j })
    }
    const bank = bankBallPoint()
    store.set(next)
    const speed = UNDO_SPEED
    arriving.forEach((a, j) => {
      const from = leaving[j]?.p ?? bank
      layer?.land(a.k, a.i, from, leaving[j] ? 'drop' : 'tap', () => feel('land'), { speed })
    })
    // the sockets those electrons go back to stay empty until each flight lands (r3)
    const back = leaving.slice(arriving.length)
    const sockets = [...dock.querySelectorAll<HTMLElement>('.mo-socket.has-ball')].slice(-back.length || Infinity)
    if (back.length) for (const so of sockets) so.classList.add('is-coming')
    back.forEach((l, j) => layer?.flyToBank(l.p, bank, speed, () => sockets[j]?.classList.remove('is-coming')))
  }

  function onLabel(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.mo-name')
    if (!b || b.disabled) return
    store.update((s) => actions.setView(s, { shape: b.dataset.level as State['view']['shape'] }))
  }
  function onHover(e: PointerEvent, enter: boolean) {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.mo-name')
    if (!b || e.pointerType !== 'mouse') return
    store.update((s) => actions.setView(s, { highlight: enter ? (b.dataset.level as State['view']['highlight']) : null }))
  }

  bd.addEventListener('pointerdown', onDown, on)
  dock.addEventListener('pointerdown', onDown, on)
  window.addEventListener('pointermove', onMove, on)
  window.addEventListener('pointerup', onUp, on)
  window.addEventListener('pointercancel', onCancel, on)
  bd.addEventListener('lostpointercapture', (e) => carry && e.pointerId === carry.id && carry.carrying && endCarry(carry, true), on)
  dock.addEventListener('lostpointercapture', (e) => carry && e.pointerId === carry.id && carry.carrying && endCarry(carry, true), on)
  bd.addEventListener('keydown', onKey, on)
  dock.addEventListener('keydown', onKey, on)
  window.addEventListener('keydown', (e) => e.key === 'Escape' && carry && endCarry(carry, true), on)
  bd.addEventListener('focusin', onFocus, on)
  dock.addEventListener('click', onDockClick, on)
  bd.addEventListener('click', onLabel, on)
  bd.addEventListener('pointerover', (e) => onHover(e, true), on)
  bd.addEventListener('pointerout', (e) => onHover(e, false), on)
  let resizeQueued = 0
  const redrawSoon = () => {
    cancelAnimationFrame(resizeQueued)
    resizeQueued = requestAnimationFrame(() => {
      drawnKey = ''
      draw(S())
    })
  }
  window.addEventListener('resize', redrawSoon, on)
  // ---- R3: the floor can change size without the window (R2's tray and regions), so the host's own size redraws too
  let hostSize = ''
  const sizeWatch = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const now = `${host.clientWidth}x${host.clientHeight}`
    if (now === hostSize) return
    const first = hostSize === ''
    hostSize = now
    // a floor that changed size changes the layout's key (frameOf), so draw() lays the board out again only then
    if (!first) {
      cancelAnimationFrame(resizeQueued)
      resizeQueued = requestAnimationFrame(() => draw(S()))
    }
  }) : null
  sizeWatch?.observe(host)
  off.signal.addEventListener('abort', () => sizeWatch?.disconnect())
  // ---- end R3

  // ---- the store

  // ---- the step-group change on a phone (board-and-sim.md §2.2 "The snapshot crossfade", §13.1 rule 7): the old SVG
  // is cloned into a snapshot over the live one, which is redrawn once in the new layout; 0 to 240 ms the snapshot
  // runs its transform toward the new geometry and fades out, 80 to 320 ms the live SVG fades in from its inverse
  // start transform. Lite: opacity only. Still: never called (the new layout in one frame).

  function snapshotOf(g: Geo): HTMLElement | null {
    const svg = stage.querySelector('svg.mo-diagram')
    if (!svg) return null
    const el = document.createElement('div')
    el.className = 'mo-snapshot'
    el.style.cssText = `left:${g.sx}px;top:${g.sy}px;width:${g.l.view.width}px;height:${g.l.view.height}px`
    el.append(svg.cloneNode(true))
    return el
  }
  let flipFrom: Map<string, DOMRect> | null = null
  function flip(from: Map<string, DOMRect>) {
    if (tier() === 'still') return
    for (const e of stage.querySelectorAll<HTMLElement>('.mo-e[data-k]')) {
      const a = from.get(e.dataset.k!)
      if (!a) continue
      const b = e.getBoundingClientRect()
      const dx = a.left - b.left
      const dy = a.top - b.top
      if (Math.abs(dx) + Math.abs(dy) < 0.5) continue
      e.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: ms('foldFlip'), easing: EASE.ease })
    }
  }

  /** The G4 fold (board-and-sim.md §2.2 table, row "G4 fold"; layout.ts foldTransform, r3 R2-14): one snapshot of
   *  the G3 SVG over the live G4 SVG. Inside it, per block of rows (the 2s rows, the 2p rows; period 1 its two rows)
   *  the bars and stubs scale and translate onto their G4 bars, and each label and dot moves by translate only; the
   *  axis, AO rows, slants and rails cross-fade in place. The live SVG's blocks, labels and dots start at the inverse
   *  and run back to none from 80 to 320 ms. The stage offsets between the two views are measured, not assumed. */
  function foldFade(snap: HTMLElement, was: Geo, l: MoLayout) {
    const f = foldTransform(was.l, l)
    const ddx = geo!.sx - was.sx
    const ddy = geo!.sy - was.sy
    const lite = tier() === 'lite'
    const out = ms('foldFlip') - motion.st.fly
    const opts = { duration: out, easing: EASE.ease, fill: 'forwards' as const }
    const live = stage.querySelector<SVGSVGElement>('svg.mo-diagram')
    const back = { duration: out, delay: motion.st.fly, easing: EASE.ease, fill: 'backwards' as const }
    const g = (root: Element, id: string, part: string) => root.querySelector<SVGGElement>(`[data-row][data-k="level:${id}"] [data-fold="${part}"]`)
    if (!lite)
      for (const b of f.blocks) {
        const tx = f.x4 + ddx - f.x3
        const ty = b.y4 + ddy - b.y3
        for (const id of b.levels) {
          const s3 = g(snap, id, 'bars')
          if (s3) {
            s3.style.transformOrigin = `${f.x3}px ${b.y3}px`
            s3.animate([{ transform: 'none' }, { transform: `translate(${tx}px, ${ty}px) scale(${f.scaleX}, ${f.scaleY})` }], opts)
          }
          const l4 = live && g(live, id, 'bars')
          if (l4) {
            l4.style.transformOrigin = `${f.x4}px ${b.y4}px`
            l4.animate([{ transform: `translate(${-tx}px, ${-ty}px) scale(${1 / f.scaleX}, ${1 / f.scaleY})` }, { transform: 'none' }], back)
          }
          const v3 = was.l.levels.find((v) => v.level === id)!
          const v4 = l.levels.find((v) => v.level === id)!
          const lx = v4.label.x + ddx - v3.label.x
          const ly = v4.label.y + ddy - v3.label.y
          g(snap, id, 'label')?.animate([{ transform: 'none' }, { transform: `translate(${lx}px, ${ly}px)` }], opts)
          if (live) g(live, id, 'label')?.animate([{ transform: `translate(${-lx}px, ${-ly}px)` }, { transform: 'none' }], back)
          if (v3.dot) g(snap, id, 'dot')?.animate([{ transform: 'none' }, { transform: `translate(${(l.columns.label?.x ?? v4.label.x) + ddx - v3.dot.x}px, ${v4.y + ddy - v3.dot.y}px)` }], opts)
        }
      }
    const a = snap.animate([{ opacity: 1 }, { opacity: 0 }], opts)
    films++
    a.onfinish = a.oncancel = () => {
      films--
      snap.remove()
    }
    live?.animate([{ opacity: 0 }, { opacity: 1 }], back)
  }

  function crossfade(snap: HTMLElement, was: Geo, l: MoLayout) {
    if (was.l.group === 'g3' && l.group === 'g47') {
      bd.append(snap)
      foldFade(snap, was, l)
      return
    }
    bd.append(snap)
    const span = (x: MoLayout) => x.stations[1] - x.stations[0]
    const lite = tier() === 'lite'
    const sy = l.pitch / was.l.pitch
    const sx = l.group === 'g47' || was.l.group === 'g47' ? span(l) / span(was.l) : 1
    const dy = geo!.sy + l.view.height / 2 - (was.sy + was.l.view.height / 2)
    const dx = geo!.sx + l.center - (was.sx + was.l.center)
    const fold = ms('foldFlip')
    snap.style.transformOrigin = `${was.l.center}px ${was.l.view.height / 2}px`
    const live = stage.querySelector<SVGSVGElement>('svg.mo-diagram')
    if (live) live.style.transformOrigin = `${l.center}px ${l.view.height / 2}px`
    const a = snap.animate(
      lite ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }],
      { duration: fold - motion.st.fly, easing: EASE.ease, fill: 'forwards' },
    )
    films++
    a.onfinish = a.oncancel = () => {
      films--
      snap.remove()
    }
    live?.animate(
      lite ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translate(${-dx}px, ${-dy}px) scale(${1 / sx}, ${1 / sy})` }, { opacity: 1, transform: 'none' }],
      { duration: fold - motion.st.fly, delay: motion.st.fly, easing: EASE.ease, fill: 'backwards' },
    )
  }

  // ---- H5 and the draw-in: when G2's answer turns right the board follows the shot the panel started
  // (ctx.shots.stamp(): H5.pick, H5.morph), or draws the diagram in when no shot plays (DS §4.8)
  let swap: Swap | null = null
  let followed = -1
  const sparks = createSparks(ctx.fx)
  function followSwap(s: State, drawInToo: boolean) {
    if (!geo || view.center !== 'diagram' || !view.order) return
    const st = ctx.shots.stamp()
    // a shot this board has not followed yet and still running: the one the panel started with this answer
    const fresh = st && !st.done && st.startedAt !== followed && st.name.startsWith('H5.')
    const l = geo.l
    const done = () => {
      swap = null
      ctx.cue.wake()
    }
    const pick = (part: string) => ({ play: 'H5', part, version: st!.version, cuts: st!.cuts })
    if (fresh && st.name === 'H5.pick' && l.order !== '1s' && st.version !== 'end') {
      followed = st.startedAt
      swap = playSwap(ctx, stage, l, null, st, ctx.shots.beats(pick('pick')), done, 'pick', { sparks })
    } else if (fresh && st.name === 'H5.morph' && l.order !== '1s' && st.version !== 'end') {
      followed = st.startedAt
      const other = layout(diagramOf(l.order === 'mixed' ? 'unmixed' : 'mixed'), frameOf(view))
      // L9 worked: the tags follow the header formula, N2 then O2 at A, then the species itself when the hold starts
      const el = view.species!.atoms[0]
      swap = playSwap(ctx, stage, l, other, st, ctx.shots.beats(pick('morph')), done, 'morph', { relabel: [{ at: 'A', el: 'O' }, { at: 'end', el }], sparks })
    } else if (drawInToo && !fresh && !still()) {
      const t = performance.now()
      swap = playSwap(ctx, stage, l, null, { name: 'draw-in', version: 'short', cuts: 'none', beat: null, startedAt: t, beats: {}, skipped: false, done: false, endedAt: null }, null, done, 'drawin')
    }
    void s
  }

  // ---- R3 (DIRECTION.md §4 M2, M3, M4, M6): the atoms' films and the molecule on the top band (molecule.ts)
  /** M4 on demand: the diagram draws in (DS §4.8), as G2's right answer draws it when no H5 shot plays. */
  function drawInNow() {
    if (!geo || view.center !== 'diagram' || swap || still()) return
    const t = performance.now()
    swap = playSwap(ctx, stage, geo.l, null, { name: 'draw-in', version: 'short', cuts: 'none', beat: null, startedAt: t, beats: {}, skipped: false, done: false, endedAt: null }, null, () => {
      swap = null
      ctx.cue.wake()
    }, 'drawin')
  }
  const molecule: MoleculeApi | null = createMolecule(ctx, {
    stage: () => stage,
    layout: () => geo?.l ?? null,
    tier,
    sparks,
    drawIn: drawInNow,
    film: (d) => {
      films += d
      if (films === 0) ctx.cue.wake()
    },
  })
  // ---- end R3

  const unsubscribe = store.subscribe((s, before) => {
    const stepKey = `${s.lesson}|${s.entry}|${s.member}|${s.step}|${s.mode}`
    if (stepKey !== lastStep) {
      lastStep = stepKey
      stepOpened = performance.now()
      firstTry = false
    }
    const opening = s.step === 'G3' && before.step !== 'G3' && s.board.bank > 0
    const g2Turns = s.step === 'G2' && s.answers.G2?.right === true && before.answers.G2?.right !== true && s.species === before.species
    draw(s)
    if (opening && layer) bankFill()
    if (g2Turns) {
      // the panel may start H5 on the same frame, after this store change: look again on the next frame
      followSwap(s, false)
      if (!swap) retryRaf = requestAnimationFrame(() => !swap && followSwap(S(), true))
    }
  })
  lastStep = `${S().lesson}|${S().entry}|${S().member}|${S().step}|${S().mode}`
  draw(S())

  /** G3 opens: the atoms' electrons fly to the bank (DS §4.7; board-and-sim.md §2.9). Cosmetic: a press lands them all. */
  function bankFill() {
    const balls = [...dock.querySelectorAll<HTMLElement>('.mo-socket.has-ball')]
    const sources = layer?.aoPoints() ?? []
    if (still() || !balls.length) {
      feel('land')
      return
    }
    const n = balls.length
    const gap = Math.min(motion.st.item, ms('bankSpread') / Math.max(1, n - 1))
    const rb = root.getBoundingClientRect()
    films++
    let left = n
    const flights: Animation[] = []
    const landAll = () => {
      for (const f of flights) f.finish()
    }
    window.addEventListener('pointerdown', landAll, { once: true, capture: true, signal: ctx.signal })
    balls.forEach((b, i) => {
      b.classList.add('is-coming')
      const r = b.getBoundingClientRect()
      const to = { x: r.left + r.width / 2 - rb.left, y: r.top + r.height / 2 - rb.top }
      const src = sources[i % Math.max(1, sources.length)] ?? { x: to.x, y: to.y - 80 }
      const from = { x: src.x - rb.left, y: src.y - rb.top }
      const fly = document.createElement('b')
      fly.className = 'mo-ball mo-flyer'
      ctx.fx.append(fly)
      const lite = tier() === 'lite'
      const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 30 }
      const kf = lite
        ? [{ transform: `translate(${from.x}px, ${from.y}px)` }, { transform: `translate(${to.x}px, ${to.y}px)` }]
        : [
            { transform: `translate(${from.x}px, ${from.y}px)`, offset: 0 },
            { transform: `translate(${from.x}px, ${from.y - 6}px)`, offset: 0.25 },
            { transform: `translate(${mid.x}px, ${mid.y}px)`, offset: 0.62 },
            { transform: `translate(${to.x}px, ${to.y}px)`, offset: 1 },
          ]
      const a = fly.animate(kf, { duration: lite ? ms('bankLite') : ms('bankLift') + ms('bankArc'), delay: i * gap, easing: EASE.move, fill: 'both' })
      flights.push(a)
      a.onfinish = a.oncancel = () => {
        fly.remove()
        b.classList.remove('is-coming')
        b.querySelector('.mo-ball')?.animate([{ scale: 0.6 }, { scale: 1 }], { duration: ms('bankPop'), easing: EASE.spring })
        if (--left === 0) {
          films--
          feel('land')
          window.removeEventListener('pointerdown', landAll, { capture: true })
        }
      }
    })
  }

  // ---- the cue (board-and-sim.md §6; steps-g1-g3.md §5.3): the bank glows until the first try; the hand plays the round

  function cueName(): string | null {
    const s = S()
    if (!view.fill || s.mode === 'build' || s.step !== 'G3') return null
    if (s.board.bank > 0 && !firstTry && !(s.history.length > 0)) return 'bank'
    return null
  }

  let demoBall: HTMLElement | null = null
  let demoStop: OrbitalKey | null = null
  function cueFrame(now: number, box: DOMRect, free: boolean): import('../../../kit/cue').CueFrame | null {
    if (cueName() !== 'bank' || !geo || !view.order || !view.key) {
      demo(null, null)
      return null
    }
    const bank = dock.querySelector<HTMLElement>('.mo-bank')
    if (!bank) return null
    const r = bank.getBoundingClientRect()
    const halos = [{ left: r.left - box.left - 4, top: r.top - box.top - 4, width: r.width + 8, height: r.height + 8, radius: 16 }]
    const since = now - stepOpened
    if (!free || since < ms('handFree')) {
      demo(null, null)
      // the hand's wait ends on its own: the kit runs no loop at rest, so name when (M-0032)
      return { halos, hand: null, carry: null, line: null, ...(since < ms('handFree') ? { again: ms('handFree') - since + 5 } : {}) }
    }
    const round = demoRound(view.order, S().board, seedOf(view.key))
    const b = bankBallPoint()
    const scale = Math.max(0.62, Math.min(1.25, geo.l.pitch / 2 / 30))
    if (still()) {
      demo(null, null)
      return { halos, hand: { x: b.x - box.left, y: b.y - box.top, deg: -118, how: 'demo', scale, opacity: 1 }, carry: null, line: null }
    }
    const t = (now - stepOpened - ms('handFree')) % ms('demoRound')
    const stops = round.kind === 'stops' ? round.stops.map((k) => {
      const o = orbital(k)!
      return { k, p: pageOfView((o.x1 + o.x2) / 2, o.y - (geo!.l.look.arrowH / 2)) }
    }) : []
    const pts = [b, ...stops.map((s) => s.p), b]
    const i0 = ms('demoIn') + ms('demoPress')
    const tr = ms('demoTravel')
    const hold = ms('demoHold')
    let p = b
    let at: OrbitalKey | null = null
    let opacity = 1
    let carrying = t >= ms('demoIn') && t < i0 + tr + 3 * hold * 2 - hold + ms('demoBack')
    if (t < ms('demoIn')) opacity = t / ms('demoIn')
    else if (t < i0) p = b
    else if (stops.length) {
      // travel to A (600), hold 450, travel 450, hold 450, travel 450, hold 450, back 700
      const legs = [tr, hold, hold, hold, hold, hold, ms('demoBack')]
      let u = t - i0
      let leg = 0
      while (leg < legs.length && u > legs[leg]!) u -= legs[leg++]!
      if (leg >= legs.length) {
        p = b
        carrying = false
        const end = t - i0 - legs.reduce((a, x) => a + x, 0)
        opacity = Math.max(0, 1 - end / ms('demoDrop'))
      } else {
        const k = u / legs[leg]!
        const e = motionEase(k)
        const from = leg === 0 ? pts[0]! : pts[Math.ceil(leg / 2)]!
        if (leg % 2 === 1) {
          p = pts[(leg + 1) / 2]!
          at = stops[(leg - 1) / 2]!.k
        } else {
          const to = pts[leg / 2 + 1]!
          p = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }
        }
      }
    } else {
      // rule 5: press a bank ball, lift it 20 px, hold, drop it back
      const u = t - i0
      p = { x: b.x, y: b.y - (u < T.quick ? (20 * u) / T.quick : u < T.quick + hold ? 20 : 0) }
    }
    demo(carrying ? p : null, at)
    return { halos, hand: { x: p.x - box.left, y: p.y - box.top + 6, deg: -118, how: 'demo', scale, opacity }, carry: null, line: null }
  }
  const motionEase = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)

  /** The demo's see-through ball and the stop's lift, outline and label, exactly as a carry shows them. */
  function demo(p: { x: number; y: number } | null, at: OrbitalKey | null) {
    if (!p) {
      demoBall?.remove()
      demoBall = null
    } else {
      if (!demoBall) {
        demoBall = document.createElement('span')
        demoBall.className = 'mo-ghost is-demo'
        demoBall.innerHTML = '<b class="mo-ball"></b><span class="mo-snap"></span>'
        ctx.fx.append(demoBall)
      }
      const rb = root.getBoundingClientRect()
      demoBall.style.transform = `translate3d(${p.x - rb.left}px, ${p.y - rb.top}px, 0)`
      const snap = demoBall.querySelector<HTMLElement>('.mo-snap')!
      snap.classList.toggle('is-on', !!at)
      if (at) snap.innerHTML = orbMarkup(words.markup, words.text('w.board.snap', { orb: snapName(at) }), 600)
    }
    if (at !== demoStop) {
      if (demoStop) layer?.preview(demoStop, false)
      if (at) layer?.preview(at, true)
      demoStop = at
    }
  }

  // ---- the handle's reader (plug.ts DiagramReport)

  function report(): DiagramReport | null {
    if (!geo || view.center !== 'diagram') return { levels: [], copies: swap?.copies() ?? [] }
    const s = S()
    const h = host.getBoundingClientRect()
    const ox = h.left + geo.sx
    const oy = h.top + geo.sy
    const bx = (b: { x: number; y: number; w: number; h: number }): Box => ({ x: ox + b.x, y: oy + b.y, w: b.w, h: b.h })
    const l = geo.l
    return {
      levels: l.levels.map((v) => ({
        id: v.level,
        box: bx({ x: Math.min(...v.orbitals.map((o) => o.x1)), y: v.y - l.look.bar / 2, w: Math.max(...v.orbitals.map((o) => o.x2)) - Math.min(...v.orbitals.map((o) => o.x1)), h: l.look.bar }),
        label: bx(v.label),
        orbitals: v.orbitals.map((o) => ({
          key: o.key,
          box: bx({ x: o.x1, y: o.y - l.look.bar / 2, w: o.x2 - o.x1, h: l.look.bar }),
          hit: bx(o.zone),
          electrons: [...(s.board.placed[o.key] ?? [])],
          given: (s.board.owner[o.key] ?? []).filter((w) => w === 'app').length,
        })),
      })),
      copies: swap?.copies() ?? [],
    }
  }

  return {
    report,
    cue: cueName,
    cueFrame,
    busy: () => films > 0 || (layer?.busy() ?? false) || (swap?.running() ?? false),
    // ---- M-FREE (lead fix round 1)
    whatIf: () => whatIf && whatIfHolds(whatIfKey, view.key) && S().mode === 'build',
    toggleWhatIf: () => whatIfSwitch(),
    clearToast: () => hideToast(),
    swapInPanel: () => swapInPanel(),
    // ---- end M-FREE
    stop: () => {
      // leaving: the film first (its end calls no cue), then every frame and timer the board asked for (review r1 m7)
      swap?.stop()
      molecule?.stop()
      unsubscribe()
      off.abort()
      cancelAnimationFrame(resizeQueued)
      cancelAnimationFrame(retryRaf)
      for (const id of timers) window.clearTimeout(id)
      layer?.stop()
      window.clearTimeout(toastTimer)
      demo(null, null)
      carry?.ghost?.remove()
      root.classList.remove('mo-sized', 'mo-sized-l', 'mo-has-seam')
      root.style.removeProperty('--mo-board-h')
      if (dock.parentElement !== boardSection) boardSection.append(dock)
      host.innerHTML = ''
    },
  }
}

const diagramCache = { '1s': engineDiagram('1s'), mixed: engineDiagram('mixed'), unmixed: engineDiagram('unmixed') } as const
