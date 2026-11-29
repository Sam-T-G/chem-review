// H4, the end of L6's worked part (M-FOUND, W4b; foundations.md §4.7 H4 timetable, RULINGS X-M7): the four icons of
// the F1-P results (small pictures of each pair) lift in A, fly bottom up on `move` to their line in the energy column,
// each line grows from its center on `spring`, the order box fades in on `ease` behind σ2p and π2p, the labels and
// the two "×2" tags inflate through the kit bubble's curve during B, the counter ticks 1, 3, 5, 6 and pops on 6 at C,
// and the icons fade by D + 200. The line starts at C + 120 (waves.ts playH4). Every move is a transform or an opacity
// on HTML drawn once. Times come from timing.ts (MO8).
import { curveOf } from '../../../kit/motion'
import type { BeatTable } from '../../../kit/shot'
import { color, motion } from '../../../theme/tokens'
import type { PartCtx } from '../plug'
import { ms } from '../timing'
import { lobe, orbitalLabel } from './look'
import { span } from './shot'

const n = (x: number) => Math.round(x * 100) / 100
const EASE = curveOf(motion.ease.ease)
const MOVE = curveOf(motion.ease.move)
const SPRING = curveOf(motion.ease.spring)
/** The flights, bottom up (σ2p, π2p, π*2p, σ*2p), and the counter after each landing. */
const ROWS = [
  { k: 's', word: 'w.h4.label.s', row: 0, x: 0, lines: 1, count: 1, side: false, star: false },
  { k: 'p', word: 'w.h4.label.p', row: 0, x: 1, lines: 2, count: 3, side: true, star: false },
  { k: 'ps', word: 'w.h4.label.ps', row: 1, x: 1, lines: 2, count: 5, side: true, star: true },
  { k: 'ss', word: 'w.h4.label.ss', row: 2, x: 0, lines: 1, count: 6, side: false, star: true },
] as const

/** The column's geometry: each row's top and left, each line's center, each icon's start. */
function geo(phone: boolean, narrow = false) {
  const pitch = phone ? 48 : 56
  // under 346 px of board width the icons shrink so the counter tile fits at the row's right end (PM-2026-11-28 C4)
  const icon = narrow ? { w: 32, h: 28, gap: 6 } : { w: phone ? 40 : 48, h: phone ? 32 : 36, gap: phone ? 10 : 14 }
  const bar = 56
  const barGap = phone ? 58 : 70
  const top0 = icon.h + 28
  return ROWS.map((r, i) => {
    const top = (2 - r.row) * pitch + top0
    const left = (phone ? 60 : 0) + (r.x === 0 ? 0 : phone ? 72 : 96)
    const cx = left + (r.lines === 1 ? bar / 2 : (barGap + bar) / 2)
    const ix = (phone ? 60 : 0) + i * (icon.w + icon.gap)
    return { r, top, left, cx, cy: top + 12, ix, iy: 0, pitch, icon, barGap, top0 }
  })
}

/** A small picture of one F1-P result: two p orbitals end to end or side by side, a node line on a star. */
function iconSvg(side: boolean, star: boolean, w: number, h: number): string {
  const L = Math.min(h * 0.42, w / 4.4)
  const signs = star ? (['+', '-'] as const) : (['-', '+'] as const)
  const left = side ? `<g transform="translate(${n(w / 2 - L * 0.6)} ${n(h / 2)})">${lobe(L, -90, '+', 1, false)}${lobe(L, 90, '-', 1, false)}</g>` : `<g transform="translate(${n(w / 2 - L)} ${n(h / 2)})">${lobe(L, 0, '+', 1, false)}${lobe(L, 180, '-', 1, false)}</g>`
  const right = side
    ? `<g transform="translate(${n(w / 2 + L * 0.6)} ${n(h / 2)})">${lobe(L, -90, star ? '-' : '+', 1, false)}${lobe(L, 90, star ? '+' : '-', 1, false)}</g>`
    : `<g transform="translate(${n(w / 2 + L)} ${n(h / 2)})">${lobe(L, 180, signs[1], 1, false)}${lobe(L, 0, signs[0], 1, false)}</g>`
  const node = star ? `<line x1="${n(w / 2)}" x2="${n(w / 2)}" y1="1" y2="${n(h - 1)}" stroke="${color.ink}" stroke-width="1.5"/>` : ''
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" overflow="hidden">${left}${right}${node}</svg>`
}

/** `narrow`: under 346 px of board width the counter tile moves under the column (PM-2026-11-28 C4). */
export function h4Html(ctx: PartCtx, phone: boolean, narrow = false): string {
  const w = ctx.words
  const g = geo(phone, narrow)
  const rows = g
    .map(({ r, top, left, ix, icon, barGap }) => {
      const lines = Array.from({ length: r.lines }, (_, i) => `<i class="mo-fh4-bar" style="left:${i * barGap}px"></i>`).join('')
      const tag = r.lines === 2 ? `<span class="mo-fh4-x2" data-h4="x2-${r.k}">${w.html('w.h4.x2')}</span>` : ''
      return (
        `<div class="mo-fh4-row" data-h4="row-${r.k}" style="top:${top}px;left:${left}px">${lines}${tag}<span class="mo-fh4-label" data-h4="label-${r.k}">${orbitalLabel(w.text(r.word as never), phone)}</span></div>` +
        `<span class="mo-fh4-icon" data-h4="icon-${r.k}" style="left:${ix}px;width:${icon.w}px;height:${icon.h}px" role="img" aria-label="${w.text(r.word as never)}">${iconSvg(r.side, r.star, icon.w, icon.h)}</span>`
      )
    })
    .join('')
  const top0 = g[0]!.top0
  const pitch = g[0]!.pitch
  return `<div class="mo-fh4${phone ? ' is-phone' : ''}${narrow ? ' is-narrow' : ''}" style="height:${3 * pitch + top0 + 40}px"><span class="mo-fh4-box" data-h4="box" style="top:${2 * pitch + top0 - 12}px;left:${(phone ? 60 : 0) - 14}px"></span>${rows}<span class="mo-fh4-tile"><span class="mo-fh4-count" data-h4="count" role="img" aria-label="${w.text('w.h4.aria.counter', { n: 6 })}" data-label0="${w.text('w.h4.aria.counter', { n: 0 })}">6</span><span class="mo-fh4-what">${w.html('w.fo.h4.count' as never)}</span></span></div>`
}

/** The kit bubble's (mb-inflate) scale at progress p: 0.4 → 1.05 at half → 0.985 → 1. */
const inflate = (p: number) => (p <= 0 ? 0.4 : p < 0.5 ? 0.4 + 0.65 * EASE(p / 0.5) : p < 0.74 ? 1.05 - 0.065 * EASE((p - 0.5) / 0.24) : 0.985 + 0.015 * EASE((p - 0.74) / 0.26))

/** The frame t ms into H4 (Infinity: the end frame, which clears every inline value back to the CSS rest state). */
export function h4Frame(host: HTMLElement, t: number, b: BeatTable | null, phone: boolean): void {
  const q = (k: string) => host.querySelector<HTMLElement>(`[data-h4="${k}"]`)
  const end = !b || t === Infinity
  const B = b?.B ?? 0
  const fly = ms('h4Fly')
  const step = ms('h4Step')
  let count = 0
  for (const [i, x] of geo(phone, !!host.querySelector('.mo-fh4.is-narrow')).entries()) {
    const r = x.r
    const flyAt = B + i * step
    const landed = end || t >= flyAt + fly
    const icon = q(`icon-${r.k}`)
    if (icon) {
      if (end) {
        icon.style.opacity = '0'
        icon.style.transform = ''
      } else {
        // A: lift 4 px on ease; B: fly on move to the line's center; D: fade over t.fade on ease
        const lift = -motion.px.lift * 2 * EASE(span(t, b!.A, b!.B - b!.A))
        const p = MOVE(span(t, flyAt, fly))
        const dx = x.cx - (x.ix + x.icon.w / 2)
        // each icon lands just above its line, so it never covers the line's label (design r2)
        const dy = x.cy - x.icon.h / 2 - 6 - (x.iy + x.icon.h / 2)
        icon.style.opacity = String(n(1 - EASE(span(t, b!.D, motion.t.fade))))
        icon.style.transform = `translate(${n(dx * p)}px, ${n(dy * p + lift * (1 - p))}px)`
      }
    }
    const row = q(`row-${r.k}`)
    if (row) for (const bar of row.querySelectorAll<HTMLElement>('.mo-fh4-bar')) bar.style.transform = end ? '' : `scaleX(${n(Math.max(0, SPRING(span(t, flyAt + fly, ms('h4Grow')))))})`
    const bubble = (el: HTMLElement | null, at: number) => {
      if (!el) return
      if (end) {
        el.style.removeProperty('opacity')
        el.style.removeProperty('scale')
        return
      }
      const p = span(t, at, ms('h4Bubble'))
      el.style.opacity = String(n(Math.min(1, p * 2)))
      el.style.scale = String(n(inflate(p)))
    }
    bubble(q(`label-${r.k}`), flyAt + fly + ms('h4LabelAfter'))
    bubble(q(`x2-${r.k}`), flyAt + fly)
    if (landed) count = r.count
  }
  const box = q('box')
  if (box) box.style.opacity = end ? '' : String(n(0.7 * EASE(span(t, B + step + fly, motion.t.fade))))
  const c = q('count')
  if (c) {
    const shown = end ? 6 : count
    if (c.textContent !== String(shown)) {
      c.textContent = String(shown)
      // the screen-reader name follows the number on screen (learning round 3, R3-m3)
      c.setAttribute('aria-label', (c.dataset.label0 ?? '').replace(/\d+/, String(shown)))
    }
    // a tick on each landing (t.press, the kit's mb-tick size), then C's pop: 1 → 1.12 on spring, back to 1 on ease,
    // over the whole h4Pop (design r2)
    let sc = 1
    if (!end) {
      for (const [i] of ROWS.entries()) {
        const at = B + i * step + fly
        if (t >= at && t < at + motion.t.press) sc = 1 + 0.08 * Math.sin(Math.PI * span(t, at, motion.t.press))
      }
      const p = span(t, b!.C, ms('h4Pop'))
      if (p > 0 && p < 1) sc = p < 0.5 ? 1 + 0.12 * SPRING(p * 2) : 1.12 - 0.12 * EASE((p - 0.5) * 2)
    }
    c.style.transform = sc === 1 ? '' : `scale(${n(sc)})`
  }
}
