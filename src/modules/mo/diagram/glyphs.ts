// The board's small HTML pictures as strings (M-DIAG, W4b): the electron arrow (DS §3 Electron glyph), the bank ball
// and its socket, the element tag. Pure; colors come from the theme tokens, never a hex here (mo-color).
import { orbHtml } from '../../../kit/greek'
import { settleTime, springStep, type SpringParams } from '../../../kit/motion'
import { ballStyle, type BallSym } from '../../../theme/balls'
import { color } from '../../../theme/tokens'
import type { Look } from './layout'

/** `ao`: an electron waiting in an atom's own orbital, violet where an electron in an MO is gold (D-0055). `moved`: the
 *  same electron once it is in an MO, a hollow outline. `ghost`: where an electron would land. */
export type ArrowLook = 'student' | 'app' | 'ao' | 'moved' | 'ghost'
/** How an atom's electrons look after they moved into the MOs: outlines, so that only electrons that count are solid
 *  (Sam, 2026-12-24: "Faint violet outlines (Recommended)", DIRECTION.md). */
export const AFTER_MOVE: ArrowLook = 'moved'

const stops = (...c: string[]) => c.map((v, i) => `<stop offset="${[0, 0.55, 1][i]}" stop-color="${v}"/>`).join('')
/** The gradients every arrow fills with, gold in an MO and violet in an atom, the lobes' rounded
 *  shading, and a level's cast shadow. The arrow image
 *  (art/pieces.ts) covers the fill once it has loaded; the fill is what a page without the image shows. */
export const ARROW_DEFS =
  `<svg class="mo-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>` +
  `<linearGradient id="mo-egrad" x1="0" y1="0" x2="1" y2="0">${stops(color.goldSoft, color.gold, color.gold)}</linearGradient>` +
  `<linearGradient id="mo-agrad" x1="0" y1="0" x2="1" y2="0">${stops(color.violetSoft, color.violet, color.violet)}</linearGradient>` +
  ([['p', color.lobePlusSoft, color.lobePlus, color.lobePlusShade], ['m', color.lobeMinusSoft, color.lobeMinus, color.lobeMinusShade]] as const)
    .map(([id, ...c]) => `<radialGradient id="mo-lobe-${id}" cx="0.4" cy="0.34" r="0.75">${stops(...c)}</radialGradient>`)
    .join('') +
  `<radialGradient id="mo-shine"><stop offset="0" stop-color="${color.paper}" stop-opacity="0.8"/><stop offset="1" stop-color="${color.paper}" stop-opacity="0"/></radialGradient>` +
  `<linearGradient id="mo-cast" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color.levelLip}" stop-opacity="0.22"/><stop offset="1" stop-color="${color.levelLip}" stop-opacity="0"/></linearGradient></defs></svg>`

/** The arrow's box: as wide as its head plus the outline, as tall as the arrow (DS §3, board-and-sim.md §3.1). */
export function arrowBox(look: Pick<Look, 'arrowH' | 'arrowHeadW'>): { w: number; h: number } {
  return { w: look.arrowHeadW + 3, h: look.arrowH }
}

/** How far an arrow's shadow falls, in px. */
const CAST = { x: 2, y: 1.5 }

/** One full-headed arrow pointing up or down: a round-ended shaft and a head with rounded joins. */
export function arrowSvg(look: Pick<Look, 'arrowH' | 'arrowHeadW' | 'arrowShaftW'>, spin: 'up' | 'down', kind: ArrowLook): string {
  const { w, h } = arrowBox(look)
  const cx = w / 2
  // drawn fatter than the layout's numbers, as in the approved picture: the head to the box's edge and the shaft half as
  // wide again. An atom's arrows sit 9 px apart on a phone, so theirs are drawn no wider than that
  const hollow = kind === 'ghost' || kind === 'moved'
  const slim = hollow || kind === 'ao'
  const small = slim && h < 22
  const hw = small ? Math.min(look.arrowHeadW / 2, 4) : look.arrowHeadW / 2 + (slim ? 0 : 0.9)
  const sw = (look.arrowShaftW / 2) * (hollow ? 1 : slim ? 1.25 : 1.5)
  const hh = look.arrowHeadW * (hollow ? 0.73 : 0.82)
  const down = spin === 'down'
  const Y = (v: number) => (down ? h - v : v)
  const top = 1.5
  const bot = h - 1.5
  const d = `M${cx} ${Y(top)}L${cx + hw} ${Y(top + hh)}H${cx + sw}V${Y(bot - sw)}A${sw} ${sw} 0 0 ${down ? 0 : 1} ${cx - sw} ${Y(bot - sw)}V${Y(top + hh)}H${cx - hw}Z`
  // the thin dark edge keeps a gold or violet arrow at 3:1 or more against the pale field
  const paint =
    hollow
      ? `fill="none" stroke="${color.violetRim}" stroke-opacity="0.75" stroke-width="1.5"`
      : `fill="url(#${kind === 'ao' ? 'mo-agrad' : 'mo-egrad'})" stroke="${kind === 'ao' ? color.violetRim : color.goldRim}" stroke-width="1"`
  // a solid arrow stands off the board: its shadow falls to the lower right (none on a phone's 18 px atom arrows). The
  // picture (art/pieces.ts) fills the same path, so the tap shape and the edge stay the path's
  const cast = hollow || small ? '' : `<polygon class="mo-arrow-cast" points="${[[cx, top], [cx + hw, top + hh], [cx + sw, top + hh], [cx + sw, bot], [cx - sw, bot], [cx - sw, top + hh], [cx - hw, top + hh]].map(([x, y]) => `${x! + CAST.x},${Y(y!) + CAST.y}`).join(' ')}" fill="${color.boardShade}" fill-opacity="0.26" stroke="${color.boardShade}" stroke-opacity="0.12" stroke-width="2" stroke-linejoin="round"/>`
  const art = hollow ? '' : ` data-art="${spin}${kind === 'ao' ? '-ao' : ''}"`
  return `<svg class="mo-arrow-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${cast}<path d="${d}"${art} ${paint} stroke-linejoin="round"/></svg>`
}

/** An element tag above an atom's column (DS §3 Element tags): the ball's color, its letter, an ink ring. */
export function tagHtml(el: BallSym, x: number, y: number, size: number): string {
  return `<span class="mo-tag" data-tag="${el}" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px;${ballStyle(el)}" aria-hidden="true"><b>${el}</b></span>`
}

/** R3 (DIRECTION.md §3.1 Atoms): the atom at the top of an AO column, in place of the letter tag. It keeps the tag's
 *  class and `data-tag` (the browser checks read `.mo .mo-tag` and its letter, MO5); `data-atom` names it for R2's
 *  push-in, which centers M6 on `[data-atom]` (`ui/mount.ts`). D-0055: a glossy ball with no face. */
export function atomHtml(el: BallSym, x: number, y: number, size: number, side: 'left' | 'right'): string {
  return `<span class="mo-tag mo-atomtag mb-ball" data-tag="${el}" data-atom="${el}" data-side="${side}" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px;${ballStyle(el)}" aria-hidden="true"><b>${el}</b></span>`
}
/** An atom's ball anywhere else on an MO screen: the kit's ball box without the face, named by `data-el` so mo.css puts
 *  the element's picture over it (D-0055). The kit's own `ball()` keeps the face for Lewis. */
export const atomBall = (el: BallSym, extra = ''): string => `<span class="mb-ball${extra ? ` ${extra}` : ''}" data-el="${el}" style="${ballStyle(el)}" aria-hidden="true"><b>${el}</b></span>`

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
