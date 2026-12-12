// The board's small HTML pictures as strings (M-DIAG, W4b): the electron arrow (DS §3 Electron glyph), the bank ball
// and its socket, the element tag. Pure; colors come from the theme tokens, never a hex here (mo-color).
import { orbHtml } from '../../../kit/greek'
import { settleTime, springStep, type SpringParams } from '../../../kit/motion'
import { ballStyle, type BallSym } from '../../../theme/balls'
import { color } from '../../../theme/tokens'
import type { Look } from './layout'

export type ArrowLook = 'student' | 'app' | 'ghost'

/** The one gradient every arrow fills with (DS §3: one shared linearGradient butterSoft → butter → butterLip). */
export const ARROW_DEFS = `<svg class="mo-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><linearGradient id="mo-egrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${color.butterSoft}"/><stop offset="0.55" stop-color="${color.butter}"/><stop offset="1" stop-color="${color.butterLip}"/></linearGradient></defs></svg>`

/** The arrow's box: as wide as its head plus the outline, as tall as the arrow (DS §3, board-and-sim.md §3.1). */
export function arrowBox(look: Pick<Look, 'arrowH' | 'arrowHeadW'>): { w: number; h: number } {
  return { w: look.arrowHeadW + 3, h: look.arrowH }
}

/** One full-headed arrow pointing up or down: a round-ended shaft and a head with rounded joins. */
export function arrowSvg(look: Pick<Look, 'arrowH' | 'arrowHeadW' | 'arrowShaftW'>, spin: 'up' | 'down', kind: ArrowLook): string {
  const { w, h } = arrowBox(look)
  const cx = w / 2
  const hw = look.arrowHeadW / 2
  const sw = look.arrowShaftW / 2
  const hh = look.arrowHeadW * 0.73
  const top = 1.5
  const bot = h - 1.5
  const d = `M${cx} ${top}L${cx + hw} ${top + hh}H${cx + sw}V${bot - sw}A${sw} ${sw} 0 0 1 ${cx - sw} ${bot - sw}V${top + hh}H${cx - hw}Z`
  // MO rethink R3: the app's electrons are drawn like the student's (Sam's answers 2026-12-09, DIRECTION.md §7 Q4:
  // "Solid like the student's (Recommended)"); the `app` kind stays so the board can still tell them apart (is-app)
  const paint =
    kind === 'student' || kind === 'app'
      ? `fill="url(#mo-egrad)" stroke="${color.ink}" stroke-width="1.5"`
      : `fill="none" stroke="${color.ink2}" stroke-opacity="0.55" stroke-width="1.5"`
  const flip = spin === 'down' ? ` transform="rotate(180 ${cx} ${h / 2})"` : ''
  return `<svg class="mo-arrow-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false"><path d="${d}" ${paint} stroke-linejoin="round"${flip}/></svg>`
}

/** An element tag above an atom's column (DS §3 Element tags): the ball's color, its letter, an ink ring. */
export function tagHtml(el: BallSym, x: number, y: number, size: number): string {
  return `<span class="mo-tag" data-tag="${el}" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px;${ballStyle(el)}" aria-hidden="true"><b>${el}</b></span>`
}

/** R3 (DIRECTION.md §3.1 Atoms): the faced atom at the top of an AO column, in place of the letter tag. It keeps the
 *  tag's class and `data-tag` (the browser checks read `.mo .mo-tag` and its letter, MO5) and the kit's ball face;
 *  `data-atom` names it for R2's push-in, which centers M6 on `[data-atom]` (`ui/mount.ts`). */
export function atomHtml(el: BallSym, x: number, y: number, size: number, side: 'left' | 'right'): string {
  return `<span class="mo-tag mo-atomtag mb-ball" data-tag="${el}" data-atom="${el}" data-side="${side}" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px;${ballStyle(el)}" aria-hidden="true">${atomFace(el)}</span>`
}
/** The inside of a faced atom: the eyes and the letter (swap.ts relabels a tag with it). */
export const atomFace = (el: string): string => `<i class="mb-eyes"></i><b>${el}</b>`

/** Markup with every orbital name (σ2s, σ*2p, π2p, π*2p) drawn as the kit's orbHtml, so σ and π and the stacked
 *  subscript match the board's labels (board-and-sim.md §2.5; review r1). `markup` is words.markup. */
export function orbMarkup(markup: (plain: string) => string, plain: string, weight: 600 | 700 | 800 = 700): string {
  return markup(plain).replace(/[σπ]\*?[12][sp]/g, (m) => orbHtml(m, weight))
}

/** A spring token as WAAPI keyframe progress (0 at the start, 1 at rest, past 1 on an overshoot), sampled every
 *  16 ms over the spring's settle time from rest-offset 1 and speed 0, so a CSS film moves on the kit's spring (DS
 *  §2.4; MO8). Returns the duration in ms and the progress per keyframe, each with its offset. */
export function springFrames(sp: SpringParams): { ms: number; frames: { p: number; offset: number }[] } {
  const total = Math.max(16, Math.round(settleTime(sp) * 1000))
  const frames: { p: number; offset: number }[] = []
  for (let t = 0; t <= total; t += 16) frames.push({ p: 1 - springStep(sp, 1, 0, t / 1000).x, offset: t / total })
  frames[frames.length - 1] = { p: 1, offset: 1 }
  return { ms: total, frames }
}
