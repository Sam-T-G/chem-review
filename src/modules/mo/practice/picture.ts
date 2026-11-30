// Practice's still pictures (M-PRACTICE, W5; plan C-practice/practice.md §7.2, §7.5, §7.6, §7.7): a filled diagram for the
// series cards and the Read, Change and Find the mistake questions (M-DIAG's layout and SVG, the electrons as the board's
// arrows, no bands or rings while a question is open), the level taps of Find the mistake, and the orbital pair pictures
// of QT1 (lobes in the phase colors with their sign inside, the facing lobes' signs as drawn on S19). Pure HTML strings.
import { diagram, levelsOf, levelText, orderFor, type Fill, type LevelId, type MoOrder } from '../../../chem/mo'
import { color } from '../../../theme/tokens'
import { arrowSvg, tagHtml } from '../diagram/glyphs'
import { layout } from '../diagram/layout'
import { diagramSvg } from '../diagram/svg'
import { PAIR_PICKS } from './items'
import { sp, type PairRow } from './pool'

const n = (x: number) => Math.round(x * 100) / 100

/** A filled diagram for a frame (the window, as the board's own layout reads it). `taps` puts a button over each level
 *  (Find the mistake: the full row is the target, a π pair one target, DS §6.1 rule 4). */
export function diagramPicture(key: string, f: Fill, frame: { width: number; height: number }, o: { taps?: boolean; axisWord: string; picked?: LevelId | null; wrong?: readonly string[]; right?: LevelId | null } = { axisWord: '' }): { html: string; width: number; height: number } {
  const s = sp(key)
  const order: MoOrder = orderFor(s)
  const l = layout(diagram(order), { width: frame.width, height: frame.height, step: 'G3', orderBox: order !== '1s' })
  const svg = diagramSvg(l, { axisWord: o.axisWord })
  const look = l.look
  const arrows: string[] = []
  for (const v of l.levels)
    for (const orb of v.orbitals) {
      const spins = f[orb.key] ?? []
      spins.forEach((spin, i) => {
        const x = spins.length === 1 ? (orb.spots[0] + orb.spots[1]) / 2 : orb.spots[i]!
        arrows.push(`<span class="mo-fe mo-pfe" data-level="${v.level}" style="left:${n(x - look.arrowHeadW / 2 - 1)}px;top:${n(v.y - look.arrowH - 2)}px">${arrowSvg(look, spin, 'app')}</span>`)
      })
    }
  const el = s.atoms[0]
  const tags = l.tags.map((t) => tagHtml(el, t.x, t.y, t.w)).join('')
  const taps = o.taps
    ? l.levels
        .map((v, i) => {
          const state = o.right === v.level ? 'right' : o.wrong?.includes(v.level) ? 'wrong' : o.picked === v.level ? 'selected' : ''
          return `<button type="button" class="mo-plevel" data-px="level" data-v="${v.level}" data-cue="level:${v.level}" data-state="${state}" aria-keyshortcuts="ArrowUp ArrowDown" tabindex="${i === 0 ? 0 : -1}" aria-label="${levelText(v.level)}" style="left:0;top:${n(v.y - l.pitch / 2)}px;width:${n(l.view.width)}px;height:${n(l.pitch)}px"></button>`
        })
        .join('')
    : ''
  return { html: `<div class="mo-ppic" data-order="${order}" style="width:${n(l.view.width)}px;height:${n(l.view.height)}px">${svg}${arrows.join('')}${tags}${taps}</div>`, width: l.view.width, height: l.view.height }
}

/** The levels of a species' diagram, bottom up. */
export const levelsOfKey = (key: string): LevelId[] => levelsOf(orderFor(sp(key))).map((v) => v.level)

// ---- the orbital pairs (§7.1, §7.7)
const sign = (p: 1 | -1) => (p === 1 ? '+' : '−')
// the lobe in its phase's soft fill and edge, the sign in the deep color (tokens: phase*Deep is 6.25:1 on phase*Soft);
// a strong fill under a deep sign hid the sign (design gate r1)
const fillOf = (p: 1 | -1) => (p === 1 ? color.phasePlusSoft : color.phaseMinusSoft)
const edgeOf = (p: 1 | -1) => (p === 1 ? color.phasePlus : color.phaseMinus)
const deepOf = (p: 1 | -1) => (p === 1 ? color.phasePlusDeep : color.phaseMinusDeep)
/** One lobe as an ellipse at (cx, cy), long along x or y, its sign at (sx, sy) (the middle unless given). */
function lobe(cx: number, cy: number, rx: number, ry: number, ph: 1 | -1, sx = cx, sy = cy): string {
  const fs = Math.max(16, Math.min(26, Math.min(rx, ry) * 0.8))
  return `<g class="mo-plobe"><ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fillOf(ph)}" fill-opacity="0.9" stroke="${edgeOf(ph)}" stroke-width="2"/><text x="${n(sx)}" y="${n(sy + fs * 0.35)}" text-anchor="middle" font-size="${n(fs)}" font-weight="800" fill="${deepOf(ph)}" style="font-family:var(--font)">${sign(ph)}</text></g>`
}
/** One atomic orbital at (cx, cy) whose lobe facing the other atom (to the right when `facing` is 1) has sign `ph`. */
function orbital(ao: string, cx: number, cy: number, facing: 1 | -1, ph: 1 | -1, size: number): string {
  const r = size * 0.13
  // an s orbital's sign sits above its nucleus, so the nucleus dot never covers it
  if (ao === 's') return lobe(cx, cy, r * 1.25, r * 1.25, ph, cx, cy - r * 0.6)
  const L = size * 0.11
  if (ao === 'px') return lobe(cx + facing * L, cy, L, r * 0.72, ph) + lobe(cx - facing * L, cy, L, r * 0.72, (ph === 1 ? -1 : 1) as 1 | -1)
  // py, pz: side by side, the upper lobe carries the sign the pair compares
  return lobe(cx, cy - L, r * 0.72, L, ph) + lobe(cx, cy + L, r * 0.72, L, (ph === 1 ? -1 : 1) as 1 | -1)
}
/** QT1's picture: the two atomic orbitals as the row draws them, nuclei as small dots on the line between them. */
export function pairPicture(p: PairRow, size = 200, label = ''): string {
  const [a, b] = PAIR_PICKS[p]
  const cy = size * 0.5
  const gap = a.ao === 's' && b.ao === 's' ? size * 0.3 : size * 0.38
  const x1 = size / 2 - gap / 2
  const x2 = size / 2 + gap / 2
  const line = `<line x1="${n(size * 0.06)}" y1="${n(cy)}" x2="${n(size * 0.94)}" y2="${n(cy)}" stroke="${color.inkDim}" stroke-width="1.2" stroke-dasharray="4 4"/>`
  const dots = `<circle cx="${n(x1)}" cy="${n(cy)}" r="3" fill="${color.ink}"/><circle cx="${n(x2)}" cy="${n(cy)}" r="3" fill="${color.ink}"/>`
  return `<svg class="mo-plobes" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${label}">${line}${orbital(a.ao, x1, cy, 1, a.phase, size)}${orbital(b.ao, x2, cy, -1, b.phase, size)}${dots}</svg>`
}
