// H5, the order switch, on the board (M-DIAG, W4b; board-and-sim.md §2.8, DS §5.2 H5, steps-g1-g3.md §4.4 times).
// σ2p's and π2p's rows move as HTML overlay copies (a bar group that scales and a label that rides by translate only),
// over their hidden SVG rows; the four σ2p and π2p slants follow by their endpoints (the allowed paint, at most 12
// pairs a frame). The beats come from the shot the panel plays (ui/shots.ts rows H5.pick and H5.morph): the board
// reads `ctx.shots.stamp()` for the start and the beat times, so the two never drift. Hand-off: at the first frame
// the SVG rows hide and the copies show on their exact boxes; at the end the rows show and the copies go, one frame.
//   pick  (short, 850): A inflate to the neutral state at 0.6 inside the order box (which fades in), B stage 1 (the
//         first 40%) straight up or down to each slot at 0.8, stage 2 sideways to center at 1.0, C lands on `snap`
//         with a 3 px overshoot along stage 2's travel, 6 sparks at the box corners; the four outer rows draw in
//         from 0 to 580 in parallel. Hand-off at D + 200.
//   morph (full, 2400): from the other order's rows; A lift, the spotlight dims every group but slots 3 and 4 to 0.45,
//         the desktop push-in to 1.06 on the stage (the kit's spotlightAt and pushInAt, so the curves are shot.ts's);
//         B the swap on `move`, the desktop π pair spreads to a gap of σ2p's length + 12 so σ2p falls straight
//         through, the phone σ2p passes in front at 1.04 with the π lines at 0.55; the crossing label rule (π2p's
//         label at 0 from 30% to 70% of B); C a 3 px overshoot; hand-off at D + 200; spotlight back by D + 300 and
//         the push-in by D + 400. Lite: no push-in, spotlight kept.
//   swap  (free build's what-if, 750): the morph's B compressed to 450 on `move`, then C to 750; no A, spotlight,
//         push-in, sparks or haptic; the electrons ride with their orbitals; hand-off at C's end.
//   drawin (DS §4.8): every row grows from its center, st.item apart from the bottom up; each row's slants fade in
//         as it lands; hand-off after the last row's dashes, (n − 1) × st.item + t.enter + t.fade.
// While rows draw in (the pick's outer rows and the draw-in), the SVG's slant row is hidden and each row's slants are
// HTML copies that fade in when the row lands, so no slant shows before its row (board-and-sim.md §2.8 draw-in).
import type { LevelId, MoAtom } from '../../../chem/mo'
import { ballStyle } from '../../../theme/balls'
import { curveOf, springStep } from '../../../kit/motion'
import { pushInAt, SHOT, spotlightAt, type BeatTable, type ShotStamp } from '../../../kit/shot'
import { sparkCount, createSparks } from '../../../kit/sparks-dom'
import { color, motion } from '../../../theme/tokens'
import type { DiagramReport, PartCtx } from '../plug'
import { ms } from '../timing'
import type { MoLayout } from './layout'

const MOVE = curveOf(motion.ease.move)
const EASE = curveOf(motion.ease.ease)
const SPRING = curveOf(motion.ease.spring)

/** The H5 film's own fractions and offsets (board-and-sim.md §2.8). Times stay in ui/shots.ts's beat rows. */
export const H5_MOVES = {
  /** Stage 1 is the first 40% of B in the short version. */
  stage1: 0.4,
  /** The crossing label rule: π2p's label is out from 30% to 70% of B; each fade is 80 ms. */
  labelOut: [0.3, 0.7] as const,
  /** Desktop spread: the first and last 35% of B open and close the π pair's gap. */
  spread: 0.35,
  overshoot: 3,
  phoneSpread: 7,
  phoneFront: 1.04,
  phoneDim: 0.55,
  neutralFrom: 0.36,
} as const

/** The film's times in ms from the shot's start, read from the pick's beat table (ui/shots.ts through
 *  `ctx.shots.beats`), never typed here. The hand-off is D + t.fade for H5 (the stubs' fade, §2.8 "Paint during the
 *  swap"), C's end for the what-if; the morph's spotlight and push-in settle by D + the kit's 400 ms push-in return. */
export type SwapTimes = { A: number; B: number; C: number; D: number; handOff: number; fxEnd: number }
export function swapTimes(table: BeatTable | null, kind: Exclude<SwapKind, 'drawin'>): SwapTimes | null {
  if (!table) return null
  const { A, B, C, D } = table
  const handOff = kind === 'swap' ? D : D + motion.t.fade
  return { A, B, C, D, handOff, fxEnd: kind === 'morph' ? Math.max(handOff, D + SHOT.pushMin) : handOff }
}
/** A skip (DS §5.1): the rows jump to the end of C (their rest, D's start) in one frame and D runs in 200 ms from the
 *  skip frame: the spotlight and push-in return over it from where they were, the stubs fade in, then the hand-off. */
export function skipTimes(t: SwapTimes, skipAt: number): { rowsAt: number; end: number } {
  return { rowsAt: t.D, end: skipAt + SHOT.skipD }
}
/** The landing overshoot (§2.8 C): the snap spring (DS §2.4, k 420, c 24) from rest with the speed that carries it
 *  about 3 px past the spot, then back. `ms` from C. */
export function snapOvershoot(ms: number): number {
  return springStep(motion.spring.snap, 0, SNAP_V0, ms / 1000).x
}
const SNAP_V0 = (() => {
  let peak = 0
  for (let ms = 0; ms <= 300; ms += 1) peak = Math.max(peak, springStep(motion.spring.snap, 0, 1, ms / 1000).x)
  return H5_MOVES.overshoot / peak
})()

type Copy = { level: LevelId; wrap: HTMLElement; bars: HTMLElement; label: HTMLElement; links: SVGSVGElement | null; stubs: SVGSVGElement | null }

export type Swap = { copies: () => DiagramReport['copies']; running: () => boolean; finish: () => void; stop: () => void }
export type SwapKind = 'pick' | 'morph' | 'swap' | 'drawin'

const SVGNS = 'http://www.w3.org/2000/svg'

/** What the board hands a film beyond the layouts: the morph's element tags follow the header formula (N2, then O2
 *  at A, then F2 when the hold starts, §2.8 L9 worked), and the atoms' own arrows wait for the last species. */
export type SwapOpts = { relabel?: readonly { at: 'A' | 'end'; el: MoAtom }[]; sparks?: ReturnType<typeof createSparks> }

/** Plays H5 or the draw-in on the board's stage. `stamp` is the shot the panel or the board started (its start and its
 *  skip); `table` is that shot's beat table from its ui/shots.ts row (`ctx.shots.beats`), so the film keeps the
 *  director's beats. Returns at once; the film runs on rAF until its hand-off, then the spotlight and push-in settle. */
export function playSwap(ctx: PartCtx, stage: HTMLElement, l: MoLayout, from: MoLayout | null, stamp: ShotStamp, table: BeatTable | null, onEnd: () => void, kind: SwapKind, opts: SwapOpts = {}): Swap {
  const svg = stage.querySelector<SVGSVGElement>('svg.mo-diagram')!
  const layer = stage.querySelector<HTMLElement>('.mo-layer')!
  const tier = ctx.motion.fx().tier
  const phone = l.mode !== 'desktop'
  const look = l.look
  const row = (id: LevelId) => l.levels.find((v) => v.level === id)!
  const subject: LevelId[] = kind === 'drawin' || l.order === '1s' ? [] : ['sigma2p', 'pi2p']
  const growing = kind === 'pick' || kind === 'drawin'
  const outer = growing ? l.levels.filter((v) => !subject.includes(v.level)).map((v) => v.level) : []
  const moving = [...subject, ...outer]
  const linksRow = svg.querySelector<SVGGElement>('[data-row][data-k="links"]')
  // copies of the SVG's dashed lines carry its stroke: ink2 at 0.8, the board's dash and width (svg.ts dash)
  const line = (x1: number, y1: number, x2: number, y2: number, cls: string, extra = '') => `<line class="${cls}"${extra} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${cls === 'mo-dash' ? ` stroke="${color.ink2}" stroke-opacity="0.8" stroke-width="${look.dashW}" stroke-dasharray="${look.dash}"` : ''}/>`
  const svgEl = (cls: string, html: string) => {
    const e = document.createElementNS(SVGNS, 'svg')
    e.setAttribute('class', cls)
    e.setAttribute('width', String(l.view.width))
    e.setAttribute('height', String(l.view.height))
    e.innerHTML = html
    return e
  }

  // ---- times: the draw-in from the tokens (DS §4.8), H5 from its shot row
  const t0 = stamp.startedAt
  const times: SwapTimes | null =
    kind === 'drawin'
      ? { A: 0, B: 0, C: 0, D: 0, handOff: (Math.max(1, outer.length) - 1) * motion.st.item + motion.t.enter + motion.t.fade, fxEnd: 0 }
      : swapTimes(table, kind)
  if (times && kind === 'drawin') times.fxEnd = times.handOff

  // ---- the copies: one wrapper per row on its final box; bars scale inside it, the label rides it; while rows draw
  // in, each row also carries a copy of its slants; σ2p carries its two stubs, shown from D (§2.8 D, gate p5)
  const copies: Copy[] = moving.map((id) => {
    const v = row(id)
    const x1 = Math.min(...v.orbitals.map((o) => o.x1))
    const x2 = Math.max(...v.orbitals.map((o) => o.x2))
    const wrap = document.createElement('div')
    wrap.className = 'mo-copy'
    wrap.dataset.row = `level:${id}`
    const bars = document.createElement('div')
    bars.className = 'mo-copy-bars'
    bars.style.cssText = `transform-origin:${(x1 + x2) / 2}px ${v.y}px`
    bars.innerHTML = v.orbitals.map((o) => `<span class="mo-copy-lip" style="left:${o.x1}px;top:${v.y + look.bar / 2 + look.lipPeek - look.lipH}px;width:${o.x2 - o.x1}px;height:${look.lipH}px"></span><span class="mo-copy-bar" style="left:${o.x1}px;top:${v.y - look.bar / 2}px;width:${o.x2 - o.x1}px;height:${look.bar}px"></span>`).join('')
    const label = document.createElement('div')
    label.className = 'mo-copy-label'
    const g = svg.querySelector(`[data-row][data-k="level:${id}"] [data-fold="label"]`)
    label.innerHTML = `<svg width="${l.view.width}" height="${l.view.height}" aria-hidden="true">${g ? g.outerHTML : ''}</svg>`
    let links: SVGSVGElement | null = null
    if (growing) {
      links = svgEl('mo-copy-links', [...svg.querySelectorAll(`line[data-link="${id}"]`)].map((ln) => ln.outerHTML).join(''))
      links.style.opacity = '0'
      layer.prepend(links)
    }
    wrap.append(bars, label)
    let stubs: SVGSVGElement | null = null
    if (id === 'sigma2p' && v.stubs.length) {
      stubs = svgEl('mo-copy-links mo-copy-stubs', v.stubs.map((st) => line(st.x1, st.y1, st.x2, st.y2, 'mo-dash')).join(''))
      stubs.style.opacity = '0'
      wrap.append(stubs)
    }
    layer.append(wrap)
    return { level: id, wrap, bars, label, links, stubs }
  })
  // the lit slants of σ2p and π2p (solid grapeDeep, §2.7 Lit), over the dashed ones, in A to C of the pick and the morph
  const lit = subject.length && kind !== 'swap' ? svgEl('mo-copy-links mo-copy-lit-set', [...svg.querySelectorAll<SVGLineElement>('line[data-link="sigma2p"], line[data-link="pi2p"]')].map((ln) => line(+ln.getAttribute('x1')!, +ln.getAttribute('y1')!, +ln.getAttribute('x2')!, +ln.getAttribute('y2')!, 'mo-copy-lit', ` data-link="${ln.dataset.link}"`)).join('')) : null
  if (lit) {
    lit.style.opacity = '0'
    layer.append(lit)
  }
  const svgRow = (id: LevelId) => svg.querySelector<SVGGElement>(`[data-row][data-k="level:${id}"]`)
  for (const id of moving) svgRow(id)?.style.setProperty('visibility', 'hidden')
  if (growing) linksRow?.style.setProperty('visibility', 'hidden')
  // the SVG's own σ2p and π2p slants follow the rows by their endpoints (the allowed paint), except while hidden
  const links = growing ? [] : [...svg.querySelectorAll<SVGLineElement>('line[data-link="sigma2p"], line[data-link="pi2p"]')]
  const linkY = new Map(links.map((ln) => [ln, Number(ln.getAttribute('y2'))]))
  const litLines = lit ? [...lit.querySelectorAll<SVGLineElement>('line')] : []
  const riders = kind === 'swap' ? [...layer.querySelectorAll<HTMLElement>('.mo-e')].filter((e) => /^(sigma2p|pi2p-y|pi2p-z):/.test(e.dataset.k ?? '')) : []
  const aosEl = layer.querySelector<HTMLElement>('.mo-aos')
  const tags = [...layer.querySelectorAll<HTMLElement>('.mo-tag')]
  const tagTo = (el: MoAtom) => {
    // through the CSSOM: the spotlight has written style.opacity, so the attribute text is reserialized (review r2)
    const [bg, fg] = ballStyle(el).split(';').map((d) => d.slice(d.indexOf(':') + 1))
    for (const t of tags) {
      t.style.background = bg!
      t.style.color = fg!
      t.innerHTML = `<b>${el}</b>`
      t.dataset.tag = el
    }
  }
  if (opts.relabel?.length && aosEl) aosEl.style.visibility = 'hidden'

  // ---- geometry of the two subject rows: centers at rest, and where they start
  const cOf = (lay: MoLayout, id: LevelId) => {
    const v = lay.levels.find((x) => x.level === id)!
    return { x: (Math.min(...v.orbitals.map((o) => o.x1)) + Math.max(...v.orbitals.map((o) => o.x2))) / 2, y: v.y }
  }
  const has = subject.length > 0
  const end = has ? { sigma2p: cOf(l, 'sigma2p'), pi2p: cOf(l, 'pi2p') } : null!
  const n = has ? l.neutral! : null!
  const start = !has ? null! : from ? { sigma2p: cOf(from, 'sigma2p'), pi2p: cOf(from, 'pi2p') } : { sigma2p: { x: (n.sigma.x1 + n.sigma.x2) / 2, y: n.y }, pi2p: { x: (n.pi[0].x1 + n.pi[1].x2) / 2, y: n.y } }
  const sigmaLen = has ? n.sigma.x2 - n.sigma.x1 : 0
  const piGap = has ? row('pi2p').orbitals[1]!.x1 - row('pi2p').orbitals[0]!.x2 : 0
  const spreadEach = !has ? 0 : phone ? H5_MOVES.phoneSpread : Math.max(0, (sigmaLen / n.scale + 12 - piGap) / 2)
  const box = stage.querySelector<HTMLElement>('.mo-order-box')
  const { A, B, C, D } = times ?? { A: 0, B: 0, C: 0, D: 0 }
  // the morph's framing (DS §5.1): spotlight on slots 3 and 4, and on desktop outside Lite the push-in
  const beats: BeatTable = { A, B, C, D, end: D + SHOT.pushMin }
  const spot = kind === 'morph'
  const push = kind === 'morph' && !phone && stamp.cuts !== 'lite'
  const subjectLines = new Set(['sigma2p', 'pi2p'])
  const dimmed: { style: CSSStyleDeclaration }[] = spot
    ? [
        ...[...svg.querySelectorAll<SVGGElement>('[data-row]')].filter((g) => !['level:sigma2p', 'level:pi2p', 'links'].includes(g.dataset.k ?? '')),
        // the slants of every other row dim with their bars (one line each, so the subject's slants stay lit)
        ...[...svg.querySelectorAll<SVGLineElement>('line[data-link]')].filter((ln) => !subjectLines.has(ln.dataset.link ?? '')),
        ...[...layer.querySelectorAll<HTMLElement>('.mo-tag, .mo-aos, .mo-es, .mo-glow, .mo-inner1s')],
      ]
    : []
  if (push) {
    stage.style.transformOrigin = `${l.center}px ${(end.sigma2p.y + end.pi2p.y) / 2}px`
    stage.style.willChange = 'transform'
  }
  const lifted = (t: number) => motion.px.lift * EASE(clamp01((t - A) / motion.t.press)) * (t < C ? 1 : 1 - EASE(clamp01((t - C) / Math.max(1, D - C))))

  /** One frame. `t` ms from the shot's start for the rows; `fx` the time the spotlight, push-in and lit slants use. */
  let skip: { at: number; spot: number; push: number; lit: number } | null = null
  const cut = (from: number) => (skip ? { at: skip.at, from, ms: SHOT.skipD } : undefined)
  function frame(t: number, fx: number) {
    if (spot) {
      const o = String(spotlightAt(fx, beats, skip ? cut(skip.spot) : undefined))
      for (const g of dimmed) g.style.opacity = o
    }
    if (push) stage.style.transform = `scale(${pushInAt(fx, beats, skip ? cut(skip.push) : undefined)})`
    if (lit) lit.style.opacity = String(skip ? Math.max(0, 1 - (fx - skip.at) / SHOT.skipD) * skip.lit : clamp01((fx - A) / motion.t.fade) * clamp01(1 - (fx - D) / motion.t.fade))
    if (opts.relabel) for (const r of opts.relabel) if ((r.at === 'A' ? fx >= A : fx >= (times?.fxEnd ?? 0)) && tags[0]?.dataset.tag !== r.el && (r.at === 'end' || fx < (times?.fxEnd ?? 0))) tagTo(r.el)
    if (!times || t >= times.handOff) return
    for (const c of copies) {
      if (c.stubs) c.stubs.style.opacity = String(skip ? clamp01((fx - skip.at) / SHOT.skipD) : clamp01((fx - D) / motion.t.fade))
      if (outer.includes(c.level)) {
        // the draw-in: each orbital grows from its center over t.enter on spring, st.item apart from the bottom up;
        // its slants fade in over t.fade from the frame it lands
        const i = outer.indexOf(c.level)
        const k = clamp01((t - i * motion.st.item) / motion.t.enter)
        c.bars.style.transform = `scaleX(${SPRING(k)})`
        const landed = clamp01((t - i * motion.st.item - motion.t.enter * 0.5) / motion.t.fade)
        c.label.style.opacity = String(landed)
        if (c.links) c.links.style.opacity = String(landed)
        continue
      }
      const id = c.level as 'sigma2p' | 'pi2p'
      const s0 = start[id]
      const e = end[id]
      let x = e.x
      let y = e.y
      let k = 1
      const lift = kind === 'swap' ? 0 : lifted(t)
      let labelOpacity = 1
      let barOpacity = 1
      let front = 1
      let spread = 0
      // the landing (C): the snap spring's overshoot along each bar's own travel (DS §2.4; §2.8 C)
      const over = t >= C ? snapOvershoot(t - C) : 0
      if (kind === 'pick') {
        const u = clamp01((t - A) / Math.max(1, B - A))
        const sb = clamp01((t - B) / Math.max(1, (C - B) * H5_MOVES.stage1))
        const sc = clamp01((t - B - (C - B) * H5_MOVES.stage1) / Math.max(1, (C - B) * (1 - H5_MOVES.stage1)))
        k = t < B ? H5_MOVES.neutralFrom + (n.scale - H5_MOVES.neutralFrom) * EASE(u) : t < B + (C - B) * H5_MOVES.stage1 ? n.scale + (0.8 - n.scale) * MOVE(sb) : 0.8 + 0.2 * MOVE(sc)
        y = s0.y + (e.y - s0.y) * MOVE(sb)
        x = s0.x + (e.x - s0.x) * MOVE(sc) + Math.sign(e.x - s0.x) * over
      } else {
        const u = clamp01((t - B) / Math.max(1, C - B))
        y = s0.y + (e.y - s0.y) * MOVE(u) + Math.sign(e.y - s0.y) * over
        const [lo, hi] = H5_MOVES.labelOut
        const fade = ms('h5LabelFade') / Math.max(1, C - B)
        if (id === 'pi2p') labelOpacity = u < lo - fade ? 1 : u < lo ? (lo - u) / fade : u < hi ? 0 : u < hi + fade ? (u - hi) / fade : 1
        const sp = H5_MOVES.spread
        const open = u < sp ? EASE(u / sp) : u < 1 - sp ? 1 : 1 - EASE((u - (1 - sp)) / sp)
        if (id === 'pi2p') spread = spreadEach * open
        if (phone && u > sp && u < 1 - sp) {
          if (id === 'sigma2p') front = H5_MOVES.phoneFront
          else barOpacity = H5_MOVES.phoneDim
        }
      }
      c.wrap.style.transform = `translate(${x - e.x}px, ${y - e.y - lift}px)`
      c.wrap.style.zIndex = id === 'sigma2p' ? '2' : '1'
      c.bars.style.opacity = String(barOpacity)
      const sides = [...c.bars.children] as HTMLElement[]
      sides.forEach((el, i) => (el.style.translate = id === 'pi2p' && spread ? `${i < 2 ? -spread : spread}px 0` : ''))
      c.bars.style.transform = `scale(${k * front})`
      for (const r of riders) {
        const of = r.dataset.k!.split(':')[0]!
        if ((id === 'sigma2p' && of === 'sigma2p') || (id === 'pi2p' && of.startsWith('pi2p-'))) r.style.translate = `${x - e.x + (id === 'pi2p' && spread ? (of.endsWith('-y') ? -spread : spread) : 0)}px ${y - e.y}px`
      }
      // labels keep board size: they ride by translate only. Desktop: under the bar. Phone: σ2p's stays in the label
      // column at its bar's height; in the pick π2p's sits centered under the pair, riding it through stage 1, and
      // goes to its place in the label column during stage 2 (§2.8 "Labels in H5")
      let lx = phone ? -(x - e.x) : 0
      let ly = 0
      if (phone && kind === 'pick' && id === 'pi2p') {
        const p2 = MOVE(clamp01((t - B - (C - B) * H5_MOVES.stage1) / Math.max(1, (C - B) * (1 - H5_MOVES.stage1))))
        const rest = row('pi2p').label
        lx = n.piLabel.x + (rest.x - n.piLabel.x) * p2 - rest.x - (x - e.x)
        ly = (e.y + (n.piLabel.y - n.y) - rest.y) * (1 - p2)
      }
      c.label.style.transform = `translate(${lx}px, ${ly + lift}px)`
      c.label.style.opacity = String(labelOpacity)
      // the slants follow: their station ends ride the row's height (the SVG's for the morph and the what-if, the
      // copies for the pick)
      const yy = String(Math.round((y - lift) * 100) / 100)
      for (const ln of links) if (ln.dataset.link === id) ln.setAttribute('y2', yy)
      for (const ln of litLines) if (ln.dataset.link === id) ln.setAttribute('y2', yy)
      if (c.links) for (const ln of c.links.querySelectorAll('line')) ln.setAttribute('y2', yy)
    }
    if (box && kind === 'pick') box.style.opacity = String(Math.min(1, t / motion.t.press))
  }

  let raf = 0
  let sparked = false
  let handed = false
  let done = false
  // one pool per board (the board passes it), so films never add spark elements (DS §5.1: a 24-element pool)
  const sparks = opts.sparks ?? createSparks(ctx.fx)
  function tick() {
    const now = performance.now() - t0
    const st = ctx.shots.stamp()
    if (!skip && st?.skipped && st.startedAt === t0) {
      // a skip: rows to the end of C now, D in 200 ms from here; no sparks on the skip frame (DS §5.1)
      sparked = true
      skip = { at: now, spot: spot ? spotlightAt(now, beats) : 1, push: push ? pushInAt(now, beats) : 1, lit: Number(lit?.style.opacity || 0) }
    }
    const rowsT = skip && times ? Math.max(times.D, now) : now
    if (!sparked && (kind === 'pick' || kind === 'morph') && now >= C && box && tier !== 'still') {
      sparked = true
      // the order box on the live stage now (a redraw may have replaced the one the film began with); none drawn, no burst
      const live = stage.querySelector<HTMLElement>('.mo-order-box')
      const r = live?.getBoundingClientRect()
      const rb = ctx.root.getBoundingClientRect()
      if (!r || r.width === 0) return void (raf = requestAnimationFrame(tick))
      const count = sparkCount(6, tier)
      const corners = [[r.left, r.top], [r.right, r.top], [r.left, r.bottom], [r.right, r.bottom]]
      corners.forEach(([x, y], i) => sparks.burst(x! - rb.left, y! - rb.top, Math.floor(count / 4) + (i < count % 4 ? 1 : 0)))
    }
    frame(rowsT, now)
    const handAt = skip && times ? skipTimes(times, skip.at).end : (times?.handOff ?? 0)
    const endAt = skip && times ? skipTimes(times, skip.at).end : (times?.fxEnd ?? 0)
    if (now >= handAt) handOver()
    if (now >= endAt) return finish()
    raf = requestAnimationFrame(tick)
  }
  /** One frame: the hidden SVG rows show and the copies go (one visibility swap per moved row). */
  function handOver() {
    if (handed) return
    handed = true
    for (const ln of links) ln.setAttribute('y2', String(linkY.get(ln)))
    for (const id of moving) svgRow(id)?.style.removeProperty('visibility')
    linksRow?.style.removeProperty('visibility')
    for (const c of copies) {
      c.wrap.remove()
      c.links?.remove()
    }
    lit?.remove()
    for (const r of riders) r.style.translate = ''
    if (box) box.style.opacity = ''
  }
  let alive = true
  function finish() {
    if (done) return
    done = true
    cancelAnimationFrame(raf)
    handOver()
    for (const g of dimmed) g.style.opacity = ''
    if (opts.relabel?.length) tagTo(opts.relabel[opts.relabel.length - 1]!.el)
    if (aosEl) aosEl.style.visibility = ''
    if (push) {
      stage.style.transform = ''
      stage.style.willChange = ''
    }
    if (alive) onEnd()
  }
  if (tier === 'still' || !times) finish()
  else {
    frame(Math.max(0, performance.now() - t0), Math.max(0, performance.now() - t0))
    raf = requestAnimationFrame(tick)
  }

  return {
    running: () => !done,
    finish,
    stop: () => {
      alive = false
      finish()
    },
    copies: () => {
      if (handed) return []
      const sr = stage.getBoundingClientRect()
      if (!sr.width) return []
      return copies.map((c) => {
        // the bar box is the union of the row's drawn bars (the bars group itself spans the view)
        const rs = [...c.bars.querySelectorAll('.mo-copy-bar')].map((e) => e.getBoundingClientRect())
        const x1 = Math.min(...rs.map((r) => r.left))
        const y1 = Math.min(...rs.map((r) => r.top))
        const br = { x: x1, y: y1, width: Math.max(...rs.map((r) => r.right)) - x1, height: Math.max(...rs.map((r) => r.bottom)) - y1 }
        const lr = c.label.querySelector('g')?.getBoundingClientRect()
        return { row: `level:${c.level}`, bar: { x: br.x, y: br.y, w: br.width, h: br.height }, label: lr ? { x: lr.x, y: lr.y, w: lr.width, h: lr.height } : null, svgHidden: svgRow(c.level)?.style.visibility === 'hidden' }
      })
    },
  }
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
