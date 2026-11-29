// The foundations pictures as still SVG (M-FOUND, W4b; DS §3 "Wave sim", "L0 boxes", V 9.2 lobes): s spheres, p lobes
// in the two phase colors with their + or − glyph inside (no badge, so it never reads as a charge), 1s discs, a wave
// path and a profile curve. Drawn once; films move them by transform and opacity only (DS §6.3). Pure.
import { color } from '../../../theme/tokens'
import { LOOKS } from '../diagram/layout'
import { labelSvg } from '../diagram/svg'

const n = (x: number) => Math.round(x * 100) / 100
const fillOf = (sign: '+' | '-') => (sign === '+' ? color.phasePlus : color.phaseMinus)
const deepOf = (sign: '+' | '-') => (sign === '+' ? color.phasePlusDeep : color.phaseMinusDeep)
/** The sign glyph on a small paper disc, so the + reads on phasePlus at 3:1 or more (DS §2.1 rates phasePlusDeep on
 *  phasePlusSoft and paper, not on phasePlus; design r1). At least 12 px. */
const glyph = (x: number, y: number, size: number, sign: '+' | '-') => {
  const g = Math.max(12, size)
  return `<g class="mo-fsign"><circle cx="${n(x)}" cy="${n(y)}" r="${n(g * 0.52)}" fill="${color.paper}" fill-opacity="0.92"/><text x="${n(x)}" y="${n(y + g * 0.35)}" text-anchor="middle" font-size="${n(g)}" font-weight="700" fill="${deepOf(sign)}" font-family="Fredoka, system-ui">${sign === '+' ? '+' : '−'}</text></g>`
}

/** An s orbital: a sphere with a highlight (F0-3). */
export function sphereSvg(size: number): string {
  const r = size / 2 - 2
  return `<svg class="mo-fsvg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${n(r)}" fill="${color.phasePlus}" fill-opacity="0.85" stroke="${color.phasePlusDeep}" stroke-width="1.5"/><ellipse cx="${n(size * 0.38)}" cy="${n(size * 0.35)}" rx="${n(r * 0.35)}" ry="${n(r * 0.22)}" fill="${color.paper}" opacity="0.45"/></svg>`
}

/** One lobe from the nucleus at (0, 0) along +x, `len` long and 1/1.7 as wide (S19 proportions): pointed at the nucleus,
 *  rounded at its outer end as the slides draw it (design r1). */
function lobePath(len: number): string {
  const w = len / 1.7 / 2
  const r = w * 0.95
  const x = len - r
  return `M0 0C${n(len * 0.12)} ${n(-w * 0.75)} ${n(x * 0.6)} ${n(-r)} ${n(x)} ${n(-r)}A${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(r)}C${n(x * 0.6)} ${n(r)} ${n(len * 0.12)} ${n(w * 0.75)} 0 0Z`
}
/** A lobe's sign glyph on its own, at the place `lobe()` draws it, for a layer above the density (PM-2026-11-28 C2). */
export function lobeGlyph(len: number, deg: number, sign: '+' | '-', scale = 1): string {
  const s = len * scale
  return `<g transform="rotate(${deg})"><g transform="rotate(${-deg} ${n(s * 0.55)} 0)">${glyph(s * 0.55, 0, s * 0.2, sign)}</g></g>`
}
/** One lobe, drawn from the nucleus outward, as a group rotated by `deg`. */
export function lobe(len: number, deg: number, sign: '+' | '-', scale = 1, glyphs = true): string {
  const s = len * scale
  return `<g transform="rotate(${deg})"><path d="${lobePath(s)}" fill="${fillOf(sign)}" fill-opacity="0.85" stroke="${deepOf(sign)}" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="${n(s * 0.45)}" cy="${n(-s * 0.08)}" rx="${n(s * 0.18)}" ry="${n(s * 0.07)}" fill="${color.paper}" opacity="0.45"/>${glyphs ? `<g transform="rotate(${-deg} ${n(s * 0.55)} 0)">${glyph(s * 0.55, 0, s * 0.2, sign)}</g>` : ''}</g>`
}

/** A p orbital: two lobes meeting at the nucleus dot, opposite signs. `h` along the line, `v` standing up, `d` the
 *  45° perspective of the one out of the screen (far lobe at 75%, F0-3i). `first` is the sign of the right or top lobe. */
export function lobeSvg(size: number, dir: 'h' | 'v' | 'd', first: '+' | '-'): string {
  const len = size * 0.46
  const other = first === '+' ? '-' : '+'
  const c = size / 2
  const [a1, a2] = dir === 'h' ? [0, 180] : dir === 'v' ? [-90, 90] : [-45, 135]
  const far = dir === 'd' ? 0.75 : 1
  return `<svg class="mo-fsvg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><g transform="translate(${c} ${c})">${lobe(len, a1, first, far)}${lobe(len, a2, other)}<circle r="3" fill="${color.ink}"/></g></svg>`
}

/** A 1s orbital disc in its phase color with its glyph (F1-3 on). */
/** A disc's sign badge on its own, the size of the disc, for the face layer above the density (PM-2026-11-28 C2). */
export function discGlyphSvg(sign: '+' | '-', size: number): string {
  return `<svg class="mo-fdiscsign" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">${glyph(size * 0.8, size * 0.24, size * 0.24, sign)}</svg>`
}
export function discHtml(sign: '+' | '-', size: number, withGlyph = true): string {
  return `<span class="mo-fdisc" data-sign="${sign}" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="mo-fd-${sign === '+' ? 'p' : 'm'}" cx="0.4" cy="0.38" r="0.65"><stop offset="0" stop-color="${sign === '+' ? color.phasePlusSoft : color.phaseMinusSoft}"/><stop offset="1" stop-color="${fillOf(sign)}"/></radialGradient></defs><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 1.5}" fill="url(#mo-fd-${sign === '+' ? 'p' : 'm'})" fill-opacity="0.85" stroke="${deepOf(sign)}" stroke-width="1.5"/>${withGlyph ? glyph(size * 0.8, size * 0.24, size * 0.24, sign) : ''}</svg></span>`
}

/** A sine wave across `w` (one period every `lambda` px), `amp` high, centered on y = h / 2, running one
 *  wavelength past each end so a shift never shows its end. With `fill`, the shading above and below the line. */
export function wavePath(w: number, h: number, lambda: number, amp: number, phase = 0): string {
  const pts: string[] = []
  for (let x = -lambda; x <= w + lambda; x += 4) pts.push(`${n(x)} ${n(h / 2 - amp * Math.sin(((x - phase) / lambda) * 2 * Math.PI))}`)
  return `M${pts.join('L')}`
}
/** The area between a wave and its center line, for the sign shading (phasePlus above, phaseMinus below). */
export function waveArea(w: number, h: number, lambda: number, amp: number, phase = 0): string {
  return `${wavePath(w, h, lambda, amp, phase)}L${n(w + lambda)} ${n(h / 2)}L${n(-lambda)} ${n(h / 2)}Z`
}
/** One atom's profile: a peak at its nucleus falling off on both sides (e^(−|x| / width)), signed. */
export function profilePath(w: number, h: number, x0: number, width: number, sign: 1 | -1): string {
  const pts: string[] = []
  for (let x = 0; x <= w; x += 3) pts.push(`${n(x)} ${n(h / 2 - sign * (h * 0.28) * Math.exp(-Math.abs(x - x0) / width))}`)
  return `M${pts.join('L')}`
}
/** Two profiles added (the sum curve of F1-4 and F1-5's reveals). */
export function sumPath(w: number, h: number, xs: readonly [number, number], width: number, signs: readonly [1 | -1, 1 | -1]): string {
  const pts: string[] = []
  for (let x = 0; x <= w; x += 3) {
    const y = signs[0] * Math.exp(-Math.abs(x - xs[0]) / width) + signs[1] * Math.exp(-Math.abs(x - xs[1]) / width)
    pts.push(`${n(x)} ${n(h / 2 - (h * 0.28) * y)}`)
  }
  return `M${pts.join('L')}`
}

/** An orbital name drawn with M-DIAG's label renderer (the board's glyph paths, the star stacked over the subscript),
 *  with the name as text for a screen reader (design r2: one product with the board). Other text passes through. */
export function orbitalLabel(name: string, phone = false): string {
  const m = /^([σπ])(\*?)(1s|2s|2p)$/.exec(name)
  if (!m) return name
  return `${labelSvg({ letter: m[1] as 'σ' | 'π', star: !!m[2], sub: m[3] as '1s' | '2s' | '2p' }, phone ? LOOKS.phone : LOOKS.desktop)}<span class="mb-sr">${name}</span>`
}
