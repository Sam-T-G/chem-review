// The HTML layer over the still SVG (M-DIAG, W4b; platform.md §7 "Where each diagram part lives"): under the SVG the
// order box and G1's empty outline; over it the element tags, the atoms' own electrons, the one glow container, the
// electron arrows, the bar overlays for lift, dip and refusal, the drop preview, the lit correlation copies and the
// "Inner 1s" tag. Everything that moves here moves by transform or opacity (DS §6.3); the SVG never repaints for it.
// Films: the landing (DS §4.2), the pair (§4.3), the refusal (§4.4), the nudge (§4.5), removal and Clear (§3.4).
import { levelOfOrbital, MO_ATOMS, type MoAtom, type OrbitalKey, type Spin } from '../../../chem/mo'
import { color, motion } from '../../../theme/tokens'
import type { State } from '../actions'
import type { DiagramReport, PartCtx } from '../plug'
import { ms } from '../timing'
import { AFTER_MOVE, arrowBox, arrowSvg, atomHtml, springFrames } from './glyphs'
import { FIT } from './layout'
import { ORDER_BOX_EDGE, type MoLayout, type OrbitalBox } from './layout'
import type { BoardView } from './model'

const T = motion.t
const EASE = motion.ease

export type Layer = {
  electrons: (s: State, v: BoardView) => void
  highlight: (level: string | null) => void
  land: (k: OrbitalKey, idx: number, from: { x: number; y: number }, kind: 'tap' | 'drop', onImpact: () => void, opts?: { speed?: number; onPair?: (k: OrbitalKey) => void }) => void
  /** "spins the other way" beside a level whose pair just formed (steps-g1-g3.md §5.5, the first 3 times a lesson). */
  spinLabel: (k: OrbitalKey, text: string) => void
  refuse: (k: OrbitalKey) => void
  /** Cancel the layer's timers (the board stops). */
  stop: () => void
  nudge: (k: OrbitalKey) => void
  nudgeAll: () => void
  press: (k: OrbitalKey, down: boolean) => void
  lift: (k: OrbitalKey, idx: number, carried: boolean) => void
  preview: (k: OrbitalKey, on: boolean) => void
  electronPoint: (k: OrbitalKey, idx: number) => { x: number; y: number } | null
  flyToBank: (from: { x: number; y: number }, to: { x: number; y: number }, speed?: number, landed?: () => void) => void
  clearFilm: (before: State, to: { x: number; y: number }) => void
  aoPoints: () => { x: number; y: number }[]
  copies: () => DiagramReport['copies']
  busy: () => boolean
}

/** Each atom's own electrons on its AO lines (K0, §2.9): 2s first, then the 2p lines one each before pairing. */
export function aoFill(el: MoAtom): Record<'1s' | '2s' | '2p', Spin[][]> {
  const o = MO_ATOMS[el].outer
  const pair = (n: number): Spin[] => (n >= 2 ? ['up', 'down'] : n === 1 ? ['up'] : [])
  const p = o['2p'] ?? 0
  return {
    '1s': [pair(o['1s'] ?? 0)],
    '2s': [pair(o['2s'] ?? 0)],
    '2p': [0, 1, 2].map((i) => pair((p > i ? 1 : 0) + (p > i + 3 ? 1 : 0))),
  }
}

export function createLayer(ctx: PartCtx, stage: HTMLElement, l: MoLayout, view: BoardView): Layer {
  const svg = stage.querySelector('svg.mo-diagram')
  const under = document.createElement('div')
  under.className = 'mo-under'
  const over = document.createElement('div')
  over.className = 'mo-layer'
  stage.insertBefore(under, svg)
  stage.insertBefore(over, svg?.nextSibling ?? null)
  const tier = () => ctx.motion.fx().tier
  const still = () => tier() === 'still'
  const look = l.look
  const ab = arrowBox(look)
  let films = 0
  const timers = new Set<number>()
  const later = (fn: () => void, wait: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      fn()
    }, wait)
    timers.add(id)
  }
  const film = (a: Animation) => {
    films++
    a.addEventListener('finish', () => films--, { once: true })
    a.addEventListener('cancel', () => films--, { once: true })
    return a
  }
  const run = (el: Element, kf: Keyframe[], o: KeyframeAnimationOptions) => (still() ? null : film(el.animate(kf, o)))

  // ---- the parts that only change with the layout

  const ob = l.orderBox
  // on a phone the shared "Inner 1s" tag sits 4 px under σ2s's lip, so G1's outline ends at that lip (review r1)
  const lowestRow = l.levels[0]
  const emptyH = l.mode !== 'desktop' && view.inner1s && lowestRow ? Math.min(l.emptyColumn.h, lowestRow.y + look.bar / 2 + look.lipPeek - l.emptyColumn.y) : l.emptyColumn.h
  under.innerHTML =
    (ob && view.center === 'diagram'
      ? `<svg class="mo-order-box" style="left:${ob.x}px;top:${ob.y}px" width="${ob.w}" height="${ob.h}" aria-hidden="true"><rect x="0.9" y="0.9" width="${ob.w - 1.8}" height="${ob.h - 1.8}" rx="14" fill="${color.boardPanel}" fill-opacity="0.7" stroke="${color.boardInk}" stroke-opacity="${ORDER_BOX_EDGE.opacity}" stroke-width="${ORDER_BOX_EDGE.width}" stroke-dasharray="${ORDER_BOX_EDGE.dash}" stroke-linecap="${ORDER_BOX_EDGE.linecap}"/></svg>`
      : '') +
    (view.center === 'empty' ? `<span class="mo-empty-col" style="left:${l.emptyColumn.x}px;top:${l.emptyColumn.y}px;width:${l.emptyColumn.w}px;height:${emptyH}px" aria-hidden="true"></span>` : '')
  const atoms = view.species?.atoms ?? ['H', 'H']
  // R3 (DIRECTION.md §3.1 Atoms): a faced atom stands at the top of each AO column in place of the letter tag: the
  // fitted desktop's tag box is the atom (46 px); on a phone the 30 px atom sits on the 22 px tag box's bottom center
  const tags = l.tags
    .map((t, i) => {
      const side = i === 0 ? 'left' : 'right'
      if (l.fitted) return atomHtml(atoms[i] as MoAtom, t.x, t.y, t.w, side)
      const d = FIT.phoneAtom
      return atomHtml(atoms[i] as MoAtom, t.x + t.w / 2 - d / 2, t.y + t.h - d, d, side)
    })
    .join('')
  const lowest = l.levels[0]
  // "Inner 1s": desktop one tag under each atom's column, 6 px under its 2s line; phone one shared tag centered under
  // the diagram, its top 4 px under σ2s's lip (board-and-sim.md §2.9, gate p6)
  const lip = look.bar / 2 + look.lipPeek
  const s2 = l.aos.filter((a) => a.ao === '2s')
  const inner = !view.inner1s || !lowest || !s2.length
    ? ''
    : l.mode === 'desktop'
      ? s2.map((a) => `<span class="mo-inner1s" data-k="inner1s-${a.side}" style="left:${a.label.x + a.label.w / 2}px;top:${a.label.y + a.label.h + 6}px">${ctx.words.html('w.board.inner-1s')}</span>`).join('')
      : `<span class="mo-inner1s" data-k="inner1s" style="left:${l.view.width / 2}px;top:${lowest.y + lip + 4}px">${ctx.words.html('w.board.inner-1s-phone')}</span>`
  over.innerHTML = `${tags}<span class="mo-glow" data-glow aria-hidden="true"></span><span class="mo-aos" aria-hidden="true"></span><span class="mo-es" aria-hidden="true"></span><span class="mo-lit" aria-hidden="true"></span>${inner}`
  const glow = over.querySelector<HTMLElement>('.mo-glow')!
  const aos = over.querySelector<HTMLElement>('.mo-aos')!
  const es = over.querySelector<HTMLElement>('.mo-es')!
  const lit = over.querySelector<HTMLElement>('.mo-lit')!

  const orbitals = new Map<OrbitalKey, OrbitalBox>(l.levels.flatMap((v) => v.orbitals.map((o) => [o.key, o] as const)))
  const levelIndex = new Map<string, number>(l.levels.map((v, i) => [v.level, i]))
  /** The arrow's box at a spot: its tail ends `arrowDrop` below the bar's top (DS §3 Electron glyph). */
  const arrowAt = (x: number, y: number) => ({ left: x - ab.w / 2, top: y - look.bar / 2 + look.arrowDrop - ab.h })

  // the atoms' own electrons: violet while they wait, hollow outlines from G3 on (§2.9; glyphs.ts AFTER_MOVE); at 320 wide a smaller head (layout aoArrow)
  const aoLook = { ...look, arrowHeadW: l.aoArrow.headW, arrowShaftW: l.aoArrow.shaftW, arrowH: l.aoArrow.h ?? look.arrowH, arrowDrop: l.aoArrow.drop ?? look.arrowDrop }
  if (view.aoElectrons !== 'none' && view.species) {
    const parts: string[] = []
    for (const a of l.aos) {
      const el = view.species.atoms[a.side === 'left' ? 0 : 1] as MoAtom
      const f = aoFill(el)[a.ao]
      a.lines.forEach((ln, i) => {
        ;(f[i] ?? []).forEach((spin, j) => {
          const p = { left: ln.spots[j]! - arrowBox(aoLook).w / 2, top: a.y - look.bar / 2 + aoLook.arrowDrop - aoLook.arrowH }
          parts.push(`<span class="mo-e mo-ao-e" data-side="${a.side}" style="left:${p.left}px;top:${p.top}px">${arrowSvg(aoLook, spin, view.aoElectrons === 'ghost' ? AFTER_MOVE : 'ao')}</span>`)
        })
      })
    }
    aos.innerHTML = parts.join('')
  }

  // ---- electrons on the MO column, keyed by orbital and index, patched in place (M-0004)

  let bob = false
  const gk = l.fitted ? look.arrowH / 22 : 1
  function electrons(s: State, v: BoardView) {
    const want = new Map<string, { k: OrbitalKey; i: number; spin: Spin; who: string }>()
    if (v.center === 'diagram')
      for (const [k, spins] of Object.entries(s.board.placed) as [OrbitalKey, readonly Spin[]][])
        spins.forEach((spin, i) => want.set(`${k}:${i}`, { k, i, spin, who: s.board.owner[k]?.[i] ?? 'student' }))
    // the MO column holds still while its parts are targets (F-12): G3, G3c, G4.1, G5.1, G6's tap form
    bob = !v.fill && !['G4.1', 'G5.1', 'G6'].includes(s.step ?? '') && tier() === 'full'
    for (const el of [...es.children] as HTMLElement[]) if (!want.has(el.dataset.k!)) el.remove()
    for (const [key, e] of want) {
      const o = orbitals.get(e.k)
      if (!o) continue
      let el = es.querySelector<HTMLElement>(`[data-k="${key}"]`)
      const sig = `${e.spin}|${e.who}`
      if (!el) {
        el = document.createElement('span')
        el.className = 'mo-e'
        el.dataset.k = key
        el.innerHTML = '<span class="mo-e-in"></span>'
        es.append(el)
      }
      if (el.dataset.sig !== sig) {
        el.dataset.sig = sig
        el.firstElementChild!.innerHTML = arrowSvg(look, e.spin, e.who === 'app' ? 'app' : 'student')
        el.classList.toggle('is-app', e.who === 'app')
      }
      const n = s.board.placed[e.k]?.length ?? 0
      // the first electron sits at the left spot; a lone electron is always at the left (§3.3)
      const p = arrowAt(o.spots[n === 1 ? 0 : e.i]!, o.y)
      el.style.left = `${p.left}px`
      el.style.top = `${p.top}px`
      el.toggleAttribute('data-bob', bob)
      el.style.setProperty('--lv', String(levelIndex.get(o.level) ?? 0))
    }
    // the glow: one static ellipse behind each student arrow, all in one pulsing container (DS §3)
    glow.innerHTML = [...want.values()]
      .filter((e) => e.who !== 'app' && orbitals.has(e.k))
      .map((e) => {
        const o = orbitals.get(e.k)!
        const n = s.board.placed[e.k]?.length ?? 0
        // R3: the glow grows with a fitted desktop's bigger arrow (30 x 34 at the W4b 22 px arrow)
        return gk === 1 ? `<i style="left:${o.spots[n === 1 ? 0 : e.i]! - 15}px;top:${o.y - look.arrowH / 2 - 17 + 2}px"></i>` : `<i style="left:${o.spots[n === 1 ? 0 : e.i]! - 15 * gk}px;top:${o.y - look.arrowH / 2 - 17 * gk + 2}px;width:${30 * gk}px;height:${34 * gk}px"></i>`
      })
      .join('')
  }

  const elOf = (k: OrbitalKey, i: number) => es.querySelector<HTMLElement>(`[data-k="${k}:${i}"]`)
  const stagePoint = () => {
    const r = stage.getBoundingClientRect()
    return { x: r.left, y: r.top }
  }
  function electronPoint(k: OrbitalKey, idx: number) {
    const el = elOf(k, idx)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }

  // ---- bar overlays: a copy of an orbital's bar on its page box, shown for a moment (DS §3, P 5.2)

  function overlay(k: OrbitalKey, kind: 'lift' | 'no' | 'dip'): HTMLElement | null {
    const o = orbitals.get(k)
    if (!o) return null
    let el = over.querySelector<HTMLElement>(`.mo-bar-ov[data-k="${k}"][data-kind="${kind}"]`)
    if (!el) {
      el = document.createElement('span')
      el.className = 'mo-bar-ov'
      el.dataset.k = k
      el.dataset.kind = kind
      el.style.cssText = `left:${o.x1}px;top:${o.y - look.bar / 2}px;width:${o.x2 - o.x1}px;height:${look.bar}px`
      over.prepend(el)
    }
    return el
  }

  function preview(k: OrbitalKey, onOff: boolean) {
    const o = orbitals.get(k)
    if (!o) return
    const ov = overlay(k, 'lift')!
    ov.classList.toggle('is-up', onOff)
    let out = over.querySelector<HTMLElement>(`.mo-outline[data-k="${k}"]`)
    if (!onOff) {
      out?.remove()
      return
    }
    const n = ctx.store.getState().board.placed[k]?.length ?? 0
    if (n >= 2) return
    if (!out) {
      out = document.createElement('span')
      out.className = 'mo-outline'
      out.dataset.k = k
      over.append(out)
    }
    const p = arrowAt(o.spots[n]!, o.y)
    out.style.cssText = `left:${p.left}px;top:${p.top - motion.px.lift}px`
    out.innerHTML = arrowSvg(look, n === 0 ? 'up' : 'down', 'ghost')
  }

  function press(k: OrbitalKey, down: boolean) {
    overlay(k, 'dip')?.classList.toggle('is-down', down)
  }

  /** The landing film (DS §4.2): travel (drop 90 to 160 ms on `fall`, or a 30 px arc 220 to 340 ms on `move`), the
   *  impact squash and `land`, the arrow growing out of the line, the bar's dip and one white ring. */
  function land(k: OrbitalKey, idx: number, from: { x: number; y: number }, kind: 'tap' | 'drop', onImpact: () => void, opts: { speed?: number; onPair?: (k: OrbitalKey) => void } = {}) {
    const sp = opts.speed ?? 1
    const o = orbitals.get(k)
    const el = elOf(k, idx)
    if (!o || !el) {
      onImpact()
      return
    }
    const n = ctx.store.getState().board.placed[k]?.length ?? 0
    const pairs = n === 2
    if (still()) {
      onImpact()
      if (pairs) opts.onPair?.(k)
      return
    }
    const stp = stagePoint()
    const spot = { x: o.spots[idx]!, y: o.y - look.arrowH / 2 }
    const fx = from.x - stp.x
    const fy = from.y - stp.y
    const dist = Math.hypot(spot.x - fx, spot.y - fy)
    const travel = kind === 'drop' ? clamp(ms('dropMin') + dist * 0.4, ms('dropMin'), ms('dropMax')) : clamp(ms('arcMin') + dist * 0.35, ms('arcMin'), ms('arcMax'))
    el.classList.add('is-hidden')
    const ball = document.createElement('b')
    ball.className = 'mo-ball mo-land-ball'
    over.append(ball)
    const mid = { x: (fx + spot.x) / 2, y: Math.min(fy, spot.y) - 30 }
    const path =
      kind === 'drop'
        ? [{ transform: `translate(${fx}px, ${fy}px)` }, { transform: `translate(${spot.x}px, ${o.y - 4}px)` }]
        : [{ transform: `translate(${fx}px, ${fy}px)` }, { transform: `translate(${mid.x}px, ${mid.y}px)`, offset: 0.5 }, { transform: `translate(${spot.x}px, ${o.y - 4}px)` }]
    const a = film(ball.animate(path, { duration: travel / sp, easing: kind === 'drop' ? EASE.fall : EASE.move, fill: 'forwards' }))
    a.onfinish = () => {
      onImpact()
      const sq = film(ball.animate([{ transform: `translate(${spot.x}px, ${o.y - 4}px) scale(1, 1)` }, { transform: `translate(${spot.x}px, ${o.y - 2}px) scale(1.25, 0.75)` }], { duration: ms('impact') / sp, fill: 'forwards' }))
      sq.onfinish = () => {
        ball.remove()
        el.classList.remove('is-hidden')
        const inner = el.firstElementChild as HTMLElement
        film(inner.animate([{ transform: 'scaleY(0.3)' }, { transform: 'scaleY(1.12)', offset: 0.6 }, { transform: 'scaleY(1)' }], { duration: ms('grow') / sp, easing: EASE.spring }))
        const dip = overlay(k, 'dip')!
        // the bar copy dips 2 px onto its lip in 60 ms on fall, then comes back on the snap spring (DS §4.2 step 5)
        const down = run(dip, [{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${motion.px.lift}px)`, opacity: 1 }], { duration: ms('dip'), easing: EASE.fall, fill: 'forwards' })
        if (down)
          down.onfinish = () => {
            const sp = springFrames(motion.spring.snap)
            down.cancel()
            run(dip, sp.frames.map((f) => ({ offset: f.offset, opacity: 1, transform: `translateY(${motion.px.lift * (1 - f.p)}px)` })), { duration: sp.ms })
          }
        ripple(spot.x, o.y)
        if (pairs) {
          pairFilm(k)
          opts.onPair?.(k)
        }
      }
    }
  }
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
  /** Whether a segment crosses a box (its ends inside, or it cuts one of the box's edges). */
  function segBox(g: { x1: number; y1: number; x2: number; y2: number }, b: { x1: number; x2: number; y1: number; y2: number }): boolean {
    const inBox = (x: number, y: number) => x >= b.x1 && x <= b.x2 && y >= b.y1 && y <= b.y2
    if (inBox(g.x1, g.y1) || inBox(g.x2, g.y2)) return true
    const cut = (ax: number, ay: number, bx: number, by: number) => {
      const d = (g.x2 - g.x1) * (by - ay) - (g.y2 - g.y1) * (bx - ax)
      if (Math.abs(d) < 1e-9) return false
      const t = ((ax - g.x1) * (by - ay) - (ay - g.y1) * (bx - ax)) / d
      const u = ((ax - g.x1) * (g.y2 - g.y1) - (ay - g.y1) * (g.x2 - g.x1)) / d
      return t >= 0 && t <= 1 && u >= 0 && u <= 1
    }
    return cut(b.x1, b.y1, b.x2, b.y1) || cut(b.x1, b.y2, b.x2, b.y2) || cut(b.x1, b.y1, b.x1, b.y2) || cut(b.x2, b.y1, b.x2, b.y2)
  }

  function ripple(x: number, y: number) {
    const r = document.createElement('i')
    r.className = 'mo-ripple'
    r.style.cssText = `left:${x}px;top:${y}px`
    over.append(r)
    const a = film(r.animate([{ transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0.6 }, { transform: 'translate(-50%, -50%) scale(1.6)', opacity: 0 }], { duration: ms('ripple'), easing: EASE.ripple, fill: 'forwards' }))
    a.onfinish = () => r.remove()
  }

  /** A pair forms (DS §4.3): both arrows close 3 px and spring back; four white dots puff out from between them. */
  function pairFilm(k: OrbitalKey) {
    const o = orbitals.get(k)!
    const a = elOf(k, 0)
    const b = elOf(k, 1)
    if (a) run(a.firstElementChild!, [{ translate: '0 0' }, { translate: '3px 0', offset: 0.4 }, { translate: '0 0' }], { duration: T.quick, easing: EASE.spring })
    if (b) run(b.firstElementChild!, [{ translate: '0 0' }, { translate: '-3px 0', offset: 0.4 }, { translate: '0 0' }], { duration: T.quick, easing: EASE.spring })
    const cx = (o.spots[0] + o.spots[1]) / 2
    const cy = o.y - look.arrowH / 2
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      const d = document.createElement('i')
      d.className = 'mo-puff'
      d.style.cssText = `left:${cx}px;top:${cy}px`
      over.append(d)
      const an = run(d, [{ transform: 'translate(-50%, -50%)', opacity: 0.5 }, { transform: `translate(calc(-50% + ${dx * 7}px), calc(-50% + ${dy * 7}px))`, opacity: 0 }], { duration: ms('puff'), easing: EASE.ease, fill: 'forwards' })
      if (an) an.onfinish = () => d.remove()
      else d.remove()
    }
  }

  /** The strawDeep overlay bar blinks 0 → 1 → 0 over 400 ms (600 ms held under Still). The electrons already on the
   *  orbital stay still: the refused ball is the one that shakes (DS §4.4 F-04, lead r1). */
  function refuse(k: OrbitalKey) {
    const ov = overlay(k, 'no')!
    if (still()) {
      ov.classList.add('is-on')
      later(() => ov.classList.remove('is-on'), ms('refuseStill'))
    } else run(ov, [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: T.enter, easing: EASE.ease })
  }
  function shake(el: HTMLElement, cls: 'mo-shake' | 'mo-nudge') {
    if (still()) return
    el.classList.remove(cls)
    void el.offsetWidth
    el.classList.add(cls)
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true })
  }

  /** A tap that costs nothing (DS §4.5): mo-nudge on what was tapped, no color, no haptic. */
  function nudge(k: OrbitalKey) {
    const els = [elOf(k, 0), elOf(k, 1)].filter(Boolean) as HTMLElement[]
    if (els.length) for (const el of els) shake(el.firstElementChild as HTMLElement, 'mo-nudge')
    else {
      const ov = overlay(k, 'dip')!
      ov.classList.add('is-shown')
      // W6-C (w6-code.md item 9): Still plays no nudge, so no animationend comes; the dip shows as long as a Still
      // refusal does, then lets go
      if (still()) return later(() => ov.classList.remove('is-shown'), ms('refuseStill'))
      shake(ov, 'mo-nudge')
      ov.addEventListener('animationend', () => ov.classList.remove('is-shown'), { once: true })
    }
  }
  function nudgeAll() {
    for (const k of orbitals.keys()) nudge(k)
  }

  /** The arrow being carried off an orbital leaves its spot (it is in the ghost now), and comes back on a return. */
  function lift(k: OrbitalKey, idx: number, carried: boolean) {
    elOf(k, idx)?.classList.toggle('is-carried', carried)
  }

  /** A removed electron shrinks to a ball and arcs to the bank (§3.4). */
  function flyToBank(from: { x: number; y: number }, to: { x: number; y: number }, speed = 1, landed?: () => void) {
    if (still()) {
      landed?.()
      return
    }
    const root = ctx.root.getBoundingClientRect()
    const ball = document.createElement('b')
    ball.className = 'mo-ball mo-flyer'
    ctx.fx.append(ball)
    const f = { x: from.x - root.left, y: from.y - root.top }
    const t = { x: to.x - root.left, y: to.y - root.top }
    const mid = { x: (f.x + t.x) / 2, y: Math.min(f.y, t.y) - 30 }
    const d = clamp(ms('arcMin') + Math.hypot(t.x - f.x, t.y - f.y) * 0.35, ms('arcMin'), ms('arcMax'))
    const a = film(ball.animate([{ transform: `translate(${f.x}px, ${f.y}px) scale(1.2)` }, { transform: `translate(${mid.x}px, ${mid.y}px) scale(1)`, offset: 0.5 }, { transform: `translate(${t.x}px, ${t.y}px) scale(1)` }], { duration: d / speed, easing: EASE.move, fill: 'forwards' }))
    a.onfinish = a.oncancel = () => {
      ball.remove()
      landed?.()
    }
  }

  /** Clear (§3.4): every student electron arcs back to the bank, top orbital first, clearStep apart. */
  function clearFilm(before: State, to: { x: number; y: number }) {
    if (still()) return
    const list: { k: OrbitalKey; i: number }[] = []
    for (const v of [...l.levels].reverse())
      for (const o of v.orbitals) (before.board.owner[o.key] ?? []).forEach((w, i) => w === 'student' && list.push({ k: o.key, i }))
    list.forEach((e, j) => {
      const p = electronPoint(e.k, e.i)
      if (p) later(() => flyToBank(p, to), j * ms('clearStep'))
    })
  }

  /** "spins the other way" (steps-g1-g3.md §5.5): a paper pill 6 px past the level's right end, centered on the bar,
   *  inflating 120 ms after the second electron's impact and deflating after spinLabelHold. It takes no input. */
  function spinLabel(k: OrbitalKey, text: string) {
    const o = orbitals.get(k)
    if (!o) return
    const v = l.levels.find((x) => x.orbitals.some((y) => y.key === k))!
    const right = Math.max(...v.orbitals.map((y) => y.x2))
    const pill = document.createElement('span')
    pill.className = 'mo-spin-label'
    pill.textContent = text
    // its width from the text (11/800, about 6.4 px a character, 6 px padding each side), no layout read on the impact
    // frame (DS §6.3). It sits 6 px past the level's right end; where that would leave the board or cover an Inner 1s
    // tag it goes above the selected ring's outer edge (the ring's top, its 6.5 px outset and 2 px), still right-aligned
    // with the level (steps-g1-g3.md §5.5; review r2)
    const w = Math.ceil(text.length * 6.4 + 12)
    const room = l.view.width + (l.mode === 'desktop' ? 24 : 4) - 2
    const box = (x: number, y: number) => ({ x1: x, x2: x + w, y1: y, y2: y + 18 })
    const labels = l.levels.map((v) => ({ x1: v.label.x, x2: v.label.x + v.label.w, y1: v.label.y, y2: v.label.y + v.label.h }))
    const hits = (b: { x1: number; x2: number; y1: number; y2: number }) =>
      labels.some((r) => b.x1 < r.x2 && b.x2 > r.x1 && b.y1 < r.y2 && b.y2 > r.y1) ||
      [...over.querySelectorAll<HTMLElement>('.mo-inner1s')].some((t) => {
        const tx = parseFloat(t.style.left)
        const ty = parseFloat(t.style.top)
        const tw = t.textContent!.length * 6 + 4
        return b.x1 < tx + tw / 2 && b.x2 > tx - tw / 2 && b.y1 < ty + 14 && b.y2 > ty
      })
    // R3 (DIRECTION.md §3.3 "Labels and links"): the pill goes to the side of the level away from its correlation
    // lines: past its right end, or before its left end, whichever crosses no dashed line; else above the ring
    const segs = [...l.links, ...l.levels.flatMap((x) => x.stubs)]
    const crosses = (b: { x1: number; x2: number; y1: number; y2: number }) => segs.some((g) => segBox(g, b))
    const left = Math.min(...v.orbitals.map((y) => y.x1))
    const ok = (b: { x1: number; x2: number; y1: number; y2: number }) => b.x1 >= 0 && b.x2 <= room && !hits(b) && !crosses(b)
    const sides = [{ x: right + 6, y: o.y - 9 }, { x: left - 6 - w, y: o.y - 9 }]
    let at = sides.find((c) => ok(box(c.x, c.y))) ?? null
    if (!at) {
      const ringTop = o.y - look.bar / 2 + look.arrowDrop - look.arrowH - 4 - 6.5 - 2
      // phone: left-aligned with the ring, so it stays off the label column; desktop: right-aligned with the level
      const ringLeft = left - 6
      at = { x: l.mode === 'desktop' ? Math.max(0, Math.min(right - w, room - w)) : Math.max(0, Math.min(ringLeft, room - w)), y: ringTop - 18 }
    }
    pill.style.cssText = `left:${at.x}px;top:${at.y}px;width:${w}px`
    over.append(pill)
    const out = () => {
      const a = run(pill, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.8)' }], { duration: T.fade, easing: EASE.fall, fill: 'forwards' })
      if (a) a.onfinish = () => pill.remove()
      else pill.remove()
    }
    run(pill, [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: T.pop, delay: T.press, easing: EASE.spring, fill: 'backwards' })
    later(out, ms('spinLabelHold'))
  }

  /** The atoms' arrows as page points, left atom first (the bank fill's sources, §2.9). */
  function aoPoints() {
    return [...aos.querySelectorAll<HTMLElement>('.mo-ao-e')]
      .sort((a, b) => (a.dataset.side === b.dataset.side ? 0 : a.dataset.side === 'left' ? -1 : 1))
      .map((e) => {
        const r = e.getBoundingClientRect()
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
      })
  }

  /** Lit correlation copies of a hovered or lit level (§2.7 "Lit"): one small SVG in its own wrapper, faded by opacity. */
  let litLevel: string | null = null
  function highlight(level: string | null) {
    if (level === litLevel) return
    litLevel = level
    lit.classList.remove('is-on')
    if (!level) return
    const links = l.links.filter((k) => k.level === level)
    const v = l.levels.find((x) => x.level === level)
    if (!v) return
    const lines = links.map((k) => `<line x1="${k.x1}" y1="${k.y1}" x2="${k.x2}" y2="${k.y2}"/>`).join('') + v.stubs.map((s) => `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}"/>`).join('')
    const under = l.aos.filter((a) => a.ao === v.from).map((a) => `<line class="mo-lit-ao" x1="${a.lines[0]!.x1}" y1="${a.y + look.bar / 2 + look.lipPeek + 3}" x2="${a.lines[a.lines.length - 1]!.x2}" y2="${a.y + look.bar / 2 + look.lipPeek + 3}"/>`).join('')
    lit.innerHTML = `<svg width="${l.view.width}" height="${l.view.height}" stroke="${color.grapeDeep}" stroke-width="2.25" stroke-linecap="round">${lines}${under}</svg>`
    void lit.offsetWidth
    lit.classList.add('is-on')
  }

  void levelOfOrbital
  return {
    electrons,
    highlight,
    land,
    spinLabel,
    refuse,
    nudge,
    nudgeAll,
    press,
    lift,
    preview,
    electronPoint,
    flyToBank,
    clearFilm,
    aoPoints,
    copies: () => [],
    busy: () => films > 0,
    stop: () => {
      for (const id of timers) window.clearTimeout(id)
      timers.clear()
    },
  }
}
