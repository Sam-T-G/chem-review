// The still SVG of the MO energy diagram, built from layout.ts's numbers: level bars on their lips, AO lines,
// the correlation lines as <line> elements, the level labels, the energy axis. Nothing in it moves or fades: the
// electrons, overlay bars, lit copies, bands, element tags, the order box and the G1 empty column are HTML in
// layer.ts, placed from the same layout (D-0044; the plan's platform.md §7 "Where each diagram part lives").
//
// Markup as a string, the way the Lewis module builds its pictures. Every row is one <g data-row data-k> and
// rows are siblings, so a redraw patches keyed rows in place and a hand-off hides a row by visibility. A level
// row holds its bars, label, stubs and dot; the slants sit in their own row, so the order switch moves their
// endpoints while the level rows are hidden. `data-level` holds a LevelId and `data-slot` an OrbitalKey.
// Pure. Colors come from the theme tokens; the font comes from the module's CSS on the `mo-*` text classes.
import { levelText, type OrbitalKey } from '../../../chem/mo'
import { greekAdvance, greekPath } from '../../../kit/greek'
import { color } from '../../../theme/tokens'
import { CUBE, labelTextWidth, ORDER_BOX_EDGE, type LabelBox, type Look, type MiniLayout, type MoLayout } from './layout'

const n = (v: number) => String(Math.round(v * 100) / 100)

/** How far a level's top face shows above its front, in px. */
export const LEVEL_TOP = 3.5

/** An orbital's name as the slides write it, with y or z on the two orbitals of a π level ("π*2py"). */
export function orbitalName(key: OrbitalKey): string {
  const level = key.replace(/-[yz]$/, '') as Parameters<typeof levelText>[0]
  return levelText(level) + (key === level ? '' : key.slice(-1))
}

/** One level (§2.4; D-0055): a violet bar seen a little from above. The front is the line and the lip under it, in the
 *  places the layout gives them; the lighter top face goes up behind the arrows' feet, and a shadow falls to the lower
 *  right. A mini picture (no lip) is the front line alone. */
function bar(x1: number, x2: number, y: number, look: Pick<Look, 'bar' | 'lipH' | 'lipPeek'>): string {
  const lipTop = y + look.bar / 2 + look.lipPeek - look.lipH
  const r = look.lipH / 2
  // a phone's atom levels are 14 px long under arrows of the same violet: less top face keeps the arrows readable
  const up = x2 - x1 < 20 ? LEVEL_TOP / 2 : LEVEL_TOP
  const lip = look.lipH
    ? `<path class="mo-cast" d="M${n(x1 + 2)} ${n(lipTop + 2)}H${n(x2)}L${n(x2 + look.lipH)} ${n(lipTop + look.lipH * 2.6)}H${n(x1 + 2 + look.lipH)}Z" fill="url(#mo-cast)"/>` +
      `<rect class="mo-face" x="${n(x1)}" y="${n(y - look.bar / 2 - up)}" width="${n(x2 - x1)}" height="${n(look.bar + up)}" rx="${n(2.5)}" fill="${color.levelTop}"/>` +
      `<rect class="mo-lip" x="${n(x1)}" y="${n(lipTop)}" width="${n(x2 - x1)}" height="${n(look.lipH)}" rx="${n(r)}" fill="${color.levelLip}"/>`
    : ''
  return `${lip}<line class="mo-bar" x1="${n(x1 + look.bar / 2)}" y1="${n(y)}" x2="${n(x2 - look.bar / 2)}" y2="${n(y)}" stroke="${color.level}" stroke-width="${n(look.bar)}" stroke-linecap="round"/>`
}

function dash(x1: number, y1: number, x2: number, y2: number, look: Look, extra: string): string {
  return `<line class="mo-dash"${extra} x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${color.boardInk}" stroke-opacity="0.8" stroke-width="${look.dashW}" stroke-dasharray="${look.dash}" stroke-linecap="butt" vector-effect="non-scaling-stroke"/>`
}

/** A level's label (§2.5): the letter as greek.ts's path drawn to Fredoka 600 in `ink` (DS §2.2: Fredoka and
 *  Nunito ship no Greek), the subscript in `ink2` dropped below the baseline, the star in `ink` stacked over the
 *  subscript's first character. The subscript starts at the letter's advance. */
function label(b: LabelBox, look: Look, cube: boolean): string {
  const base = b.y + (look.labelH - look.subDrop) * 0.78
  const subX = b.x + greekAdvance(b.glyph.letter, look.glyph)
  const g = b.glyph
  const star = g.star ? `<text class="mo-star" x="${n(subX)}" y="${n(base + look.subDrop - look.starRise)}" font-size="${look.star}" font-weight="600" fill="${color.ink}">*</text>` : ''
  const mark = cube ? cubeMark(b.x + labelTextWidth(look) + CUBE.gap, base - look.glyph * 0.35) : ''
  return (
    `<g data-fold="label" class="mo-label" aria-hidden="true" color="${color.ink}">` +
    greekPath(g.letter, b.x, base, look.glyph, 'mo-glyph') +
    `<text class="mo-sub" x="${n(subX)}" y="${n(base + look.subDrop)}" font-size="${look.sub}" font-weight="600" fill="${color.boardInk}">${g.sub}</text>` +
    `${star}${mark}</g>`
  )
}

/** A level's label on its own, as a small SVG sized to the label (M-FOUND, lead 2026-11-28: H4's column and the F1-P
 *  name chips draw orbital names with this renderer, so they match the board). */
export function labelSvg(glyph: { letter: 'σ' | 'π'; star: boolean; sub: '1s' | '2s' | '2p' }, look: Look): string {
  const w = labelTextWidth(look)
  return `<svg class="mo-labelsvg" viewBox="0 0 ${n(w)} ${n(look.labelH + look.subDrop + 2)}" width="${n(w)}" height="${n(look.labelH + look.subDrop + 2)}" aria-hidden="true">${label({ x: 0, y: 0, w, h: look.labelH, glyph }, look, false)}</svg>`
}

/** The 12 px grape cube after a desktop label: the cue that the label opens the 3D view (§2.5). */
function cubeMark(x: number, cy: number): string {
  const s = CUBE.size / 2
  const cx = x + s
  const h = s * 0.5
  return `<path class="mo-cube" d="M${n(cx)} ${n(cy - s)}L${n(cx + s)} ${n(cy - h)}V${n(cy + h)}L${n(cx)} ${n(cy + s)}L${n(cx - s)} ${n(cy + h)}V${n(cy - h)}ZM${n(cx - s)} ${n(cy - h)}L${n(cx)} ${n(cy)}L${n(cx + s)} ${n(cy - h)}M${n(cx)} ${n(cy)}V${n(cy + s)}" fill="none" stroke="${color.grape}" stroke-width="1.5" stroke-linejoin="round"/>`
}

/** The diagram's still SVG. `axisWord` is the axis's word, which the module passes from its words file (MO1). */
export function diagramSvg(l: MoLayout, opts: { axisWord?: string } = {}): string {
  const look = l.look
  const rows: string[] = []

  // the energy axis (§2.6): a 2 px shaft with round caps and an 8 × 7 head
  const a = l.axis
  const word = opts.axisWord
    ? `<text class="mo-axis-word" transform="translate(${n(a.wordX)} ${n(a.wordY)}) rotate(-90)" text-anchor="middle" font-size="${look.axisWord}" font-weight="500" letter-spacing="0.04em" fill="${color.boardInk}">${opts.axisWord}</text>`
    : ''
  rows.push(
    `<g data-row data-k="axis" class="mo-axis" aria-hidden="true">` +
      `<line x1="${n(a.x)}" y1="${n(a.y1)}" x2="${n(a.x)}" y2="${n(a.y2 + a.headH - 1)}" stroke="${color.boardInk}" stroke-width="2" stroke-linecap="round"/>` +
      `<path class="mo-axis-head" d="M${n(a.x)} ${n(a.y2)}L${n(a.x + a.headW / 2)} ${n(a.y2 + a.headH)}H${n(a.x - a.headW / 2)}Z" fill="${color.boardInk}" stroke="${color.boardInk}" stroke-width="1" stroke-linejoin="round"/>` +
      `${word}</g>`,
  )

  // the atoms' lines, with "2s", "2p" or "1s" under each set (S24)
  for (const ao of l.aos) {
    const mid = ao.label.x + ao.label.w / 2
    rows.push(
      `<g data-row data-k="ao:${ao.side}:${ao.ao}" data-ao="${ao.ao}" data-side="${ao.side}" class="mo-ao" aria-hidden="true">` +
        ao.lines.map((ln) => bar(ln.x1, ln.x2, ao.y, look)).join('') +
        `<text class="mo-ao-label" x="${n(mid)}" y="${n(ao.label.y + look.aoLabel * 0.85)}" text-anchor="middle" font-size="${look.aoLabel}" font-weight="600" fill="${color.boardInk}">${ao.ao}</text>` +
        `</g>`,
    )
  }

  // phone from G4 on: one dashed vertical in each folded AO rail (§2.7), ink2 at 0.75 (DS v1.2, F5; 3.21:1 on mint)
  for (const [i, r] of l.rails.entries())
    rows.push(
      `<g data-row data-k="rail:${i === 0 ? 'left' : 'right'}" class="mo-rail" aria-hidden="true">` +
        `<line class="mo-rail-dash" x1="${n(r.x1)}" y1="${n(r.y1)}" x2="${n(r.x2)}" y2="${n(r.y2)}" stroke="${color.boardInk}" stroke-opacity="0.75" stroke-width="1.25" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>` +
        `</g>`,
    )

  // the slants, one row of their own (§2.7)
  if (l.links.length)
    rows.push(
      `<g data-row data-k="links" class="mo-links" aria-hidden="true">` +
        l.links.map((k) => dash(k.x1, k.y1, k.x2, k.y2, look, ` data-link="${k.level}" data-side="${k.side}" data-ao="${k.ao}"`)).join('') +
        `</g>`,
    )

  // the levels: bars on lips, stubs, the phone's dot, the label
  for (const v of l.levels) {
    const slots = v.orbitals.map((o) => `<g data-slot="${o.key}" aria-label="${orbitalName(o.key)}" class="mo-slot">${bar(o.x1, o.x2, o.y, look)}</g>`).join('')
    const stubs = v.stubs.map((s, i) => dash(s.x1, s.y1, s.x2, s.y2, look, ` data-stub="${v.stubs.length === 2 && i === 0 ? 'left' : 'right'}"`)).join('')
    const dot = v.dot ? `<circle data-fold="dot" class="mo-dot" cx="${n(v.dot.x)}" cy="${n(v.dot.y)}" r="1.5" fill="${color.boardInk}"/>` : ''
    // r3 (R2-14): the bars and stubs, the dot and the label each sit in their own data-fold group, so the G4 fold
    // scales only the bars and moves the dot and the label by translate (layout.ts foldCss, foldPartCss)
    rows.push(
      `<g data-row data-k="level:${v.level}" data-level="${v.level}" class="mo-level"><g data-fold="bars">${stubs}${slots}</g>${dot}` +
        label(v.label, look, l.columns.label === null) +
        `</g>`,
    )
  }

  return `<svg class="mo-diagram" viewBox="0 0 ${l.view.width} ${l.view.height}" width="${l.view.width}" height="${l.view.height}" data-mode="${l.mode}" role="group">${rows.join('')}</svg>`
}

/** A G2 picture (§11): the bars only, and the order box behind slots 3 and 4 on both period 2 pictures, with the
 *  board box's dotted ink2 edge (DS v1.2, F3, F14; dots from r3). The
 *  picture never changes once drawn, so its box is part of it; its rings are HTML over it. */
export function miniSvg(m: MiniLayout): string {
  const look = { bar: m.bar, lipH: 0, lipPeek: 0 }
  const box = m.orderBox
    ? `<rect class="mo-mini-box" x="${n(m.orderBox.x)}" y="${n(m.orderBox.y)}" width="${n(m.orderBox.w)}" height="${n(m.orderBox.h)}" rx="${n(m.orderBoxRadius)}" fill="${color.boardPanel}" fill-opacity="0.7" stroke="${color.ink2}" stroke-opacity="${ORDER_BOX_EDGE.opacity}" stroke-width="${ORDER_BOX_EDGE.width}" stroke-dasharray="${ORDER_BOX_EDGE.dash}" stroke-linecap="${ORDER_BOX_EDGE.linecap}"/>`
    : ''
  const levels = m.levels
    .map((v) => `<g data-row data-k="level:${v.level}" data-level="${v.level}">${v.orbitals.map((o) => `<g data-slot="${o.key}">${bar(o.x1, o.x2, o.y, look)}</g>`).join('')}</g>`)
    .join('')
  return `<svg class="mo-mini" viewBox="0 0 ${m.width} ${m.height}" width="${m.width}" height="${m.height}" aria-hidden="true">${box}${levels}</svg>`
}
