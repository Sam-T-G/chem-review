// The flat Lewis drawing in a key-term card, as plain data in and SVG markup out, so the MO module can show
// O2's Lewis structure beside its MO diagram. Moved from the Lewis module's ui.ts in K2 (W3) with the
// picture helpers it calls. The kit imports nothing from src/chem/ (KIT2), so the module works out the
// drawing (which atoms, bond orders, lone electrons, formal charges), each atom's radius and an ion's
// charge label, and passes them in. The CSS is the .mb-pic-* rules in kit.css.
import { BALL, type BallSym } from '../theme/balls'
import { esc } from './html'

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`
export const f1 = (n: number) => String(Math.round(n * 10) / 10)
const signedText = (n: number) => (n > 0 ? `+${n}` : `−${-n}`)
/** An atom in a card's picture: a ball of its color with its symbol, `r` across from the middle. */
export const picAtom = (el: BallSym, x: number, y: number, r: number) =>
  `<g transform="translate(${f1(x)} ${f1(y)})"><circle class="mb-pic-atom" r="${f1(r)}" fill="${hex(BALL[el].color)}"/><text class="mb-pic-sym" y="${f1(r * 0.36)}" font-size="${f1(r * (el.length > 1 ? 0.86 : 1.02))}" fill="${BALL[el].ink}">${el}</text></g>`
/** A small round label with a number or a sign in it. */
export const picBadge = (x: number, y: number, text: string, kind: string) => `<g class="mb-pic-badge ${kind}" transform="translate(${f1(x)} ${f1(y)})"><circle r="8.6"/><text y="3.7">${text}</text></g>`
/** Two electrons side by side across the direction `u`. */
export const picDots = (x: number, y: number, u: { x: number; y: number }) =>
  `<circle class="mb-pic-dot" cx="${f1(x - u.y * 3.9)}" cy="${f1(y + u.x * 3.9)}" r="2.5"/><circle class="mb-pic-dot" cx="${f1(x + u.y * 3.9)}" cy="${f1(y - u.x * 3.9)}" r="2.5"/>`
/** The box a picture takes up. */
export interface PicBox {
  x0: number
  x1: number
  y0: number
  y1: number
}
export const picBox = (): PicBox => ({ x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity })
export const grow = (b: PicBox, x: number, y: number, pad: number) => {
  b.x0 = Math.min(b.x0, x - pad)
  b.x1 = Math.max(b.x1, x + pad)
  b.y0 = Math.min(b.y0, y - pad)
  b.y1 = Math.max(b.y1, y + pad)
}
export const picFrame = (inner: string, b: PicBox, zoom = 1.2) =>
  `<svg class="mb-pic-svg" viewBox="${f1(b.x0 - 5)} ${f1(b.y0 - 5)} ${f1(b.x1 - b.x0 + 10)} ${f1(b.y1 - b.y0 + 10)}" width="${Math.round((b.x1 - b.x0 + 10) * zoom)}" height="${Math.round((b.y1 - b.y0 + 10) * zoom)}" aria-hidden="true">${inner}</svg>`

/** What a drawing marks. */
export type LewisMark = 'none' | 'ion' | 'middle' | 'bond' | 'lone' | 'shell' | 'charges' | 'groups' | 'lines' | 'sigma-pi'
/** One Lewis structure: the middle atom and each outer atom, each with the radius it is drawn at. */
export interface LewisDrawing {
  center: BallSym
  centerR: number
  /** Unshared electrons on the middle atom, and its formal charge. */
  lone: number
  fc: number
  outer: { el: BallSym; r: number; order: number; lone: number; fc: number }[]
  /** An ion's charge as written beside its brackets ("−", "2+"). Read only when the mark is `ion`. */
  charge: string
}
/** Flat Lewis drawings side by side, with one thing marked. `resonance`: the drawings are resonance
 *  structures of one molecule, with the double arrow between them. */
export interface LewisPicture {
  drawings: LewisDrawing[]
  mark: LewisMark
  resonance: boolean
  captions?: string[]
}

/** One flat Lewis drawing: the middle atom at the origin, each outer atom on a seat around it, and
 *  each lone pair on a seat of its own. A molecule of two atoms lies left to right. */
export function lewisGroup(d: LewisDrawing, mark: LewisMark): { svg: string; box: PicBox } {
  const dots = mark !== 'lines' && mark !== 'sigma-pi'
  // a longer bond where something is marked on it
  const L = mark === 'sigma-pi' ? 104 : mark === 'bond' ? 84 : mark === 'shell' ? 72 : 58
  const n = d.outer.length
  const pairs = Math.floor(d.lone / 2)
  const k = n + pairs
  const angles = n === 1 ? Array.from({ length: k }, (_, i) => (i * 360) / k) : k === 2 ? [180, 0] : Array.from({ length: k }, (_, i) => 90 + (i * 360) / k)
  // lone pairs take the top seat first, and seats spread evenly when there are two
  const loneSeats = n === 1 ? Array.from({ length: pairs }, (_, j) => j + 1) : Array.from({ length: pairs }, (_, j) => Math.round((j * k) / pairs))
  const atomSeats = angles.map((_, i) => i).filter((i) => !loneSeats.includes(i))
  const rc = d.centerR
  const box = picBox()
  grow(box, 0, 0, rc + 2)
  const dir = (deg: number) => ({ x: Math.cos((deg * Math.PI) / 180), y: -Math.sin((deg * Math.PI) / 180) })
  const pair = (cx: number, cy: number, r: number, deg: number, ring: boolean) => {
    const u = dir(deg)
    const px = cx + u.x * (r + 7)
    const py = cy + u.y * (r + 7)
    grow(box, px, py, ring ? 11 : 6.5)
    return `${ring ? `<ellipse class="mb-pic-ring" cx="${f1(px)}" cy="${f1(py)}" rx="9.6" ry="6.2" transform="rotate(${f1(90 - deg)} ${f1(px)} ${f1(py)})"/>` : ''}${picDots(px, py, u)}`
  }
  let back = ''
  let lines = ''
  let atoms = picAtom(d.center, 0, 0, rc)
  let front = ''
  let groupNo = 0
  d.outer.forEach((o, i) => {
    const deg = angles[atomSeats[i]!]!
    const u = dir(deg)
    const ro = o.r
    const ax = u.x * L
    const ay = u.y * L
    grow(box, ax, ay, ro + 2)
    const gap = mark === 'sigma-pi' ? 11 : 5
    const from = rc + 1.5
    const to = L - ro - 1.5
    const mid = (from + to) / 2
    // of a double or triple bond's lines, the one in the middle (or the lower one) is the sigma bond
    const sigmaAt = Math.floor(o.order / 2)
    for (let b = 0; b < o.order; b++) {
      const off = (b - (o.order - 1) / 2) * gap
      const ox = -u.y * off
      const oy = u.x * off
      lines += `<line class="mb-pic-bond" x1="${f1(u.x * from + ox)}" y1="${f1(u.y * from + oy)}" x2="${f1(u.x * to + ox)}" y2="${f1(u.y * to + oy)}"/>`
      if (mark === 'sigma-pi') {
        const t = mid + (b - (o.order - 1) / 2) * 20
        front += `<g class="mb-pic-tag" transform="translate(${f1(u.x * t + ox)} ${f1(u.y * t + oy)})"><rect x="-8" y="-8" width="16" height="16" rx="5"/><text y="4.2">${b === sigmaAt ? 'σ' : 'π'}</text></g>`
      }
    }
    if (mark === 'bond') front += `<ellipse class="mb-pic-ring" cx="${f1(u.x * mid)}" cy="${f1(u.y * mid)}" rx="10.5" ry="7" transform="rotate(${f1(90 - deg)} ${f1(u.x * mid)} ${f1(u.y * mid)})"/>`
    if (mark === 'bond' || mark === 'shell') front += picDots(u.x * mid, u.y * mid, u)
    if (mark === 'groups') front += picBadge(u.x * mid - u.y * 12, u.y * mid + u.x * 12, String(++groupNo), 'is-count')
    if (dots) {
      const p = Math.floor(o.lone / 2)
      for (let j = 1; j <= p; j++) front += pair(ax, ay, ro, deg + 180 + (j * 360) / (p + 1), mark === 'lone')
    }
    atoms += picAtom(o.el, ax, ay, o.r)
    if (mark === 'charges' && o.fc !== 0) {
      front += picBadge(ax + (ro + 9) * 0.72, ay - (ro + 9) * 0.72, signedText(o.fc), 'is-charge')
      grow(box, ax + (ro + 9) * 0.72, ay - (ro + 9) * 0.72, 10)
    }
  })
  if (dots) {
    for (const i of loneSeats) {
      front += pair(0, 0, rc, angles[i]!, mark === 'lone')
      if (mark === 'groups') {
        const u = dir(angles[i]!)
        front += picBadge(u.x * (rc + 23), u.y * (rc + 23), String(++groupNo), 'is-count')
        grow(box, u.x * (rc + 23), u.y * (rc + 23), 10)
      }
    }
  }
  if (mark === 'middle') {
    back += `<circle class="mb-pic-halo" r="${f1(rc + 6.5)}"/>`
    grow(box, 0, 0, rc + 9)
  }
  if (mark === 'charges' && d.fc !== 0) {
    front += picBadge((rc + 9) * 0.72, -(rc + 9) * 0.72, signedText(d.fc), 'is-charge')
    grow(box, (rc + 9) * 0.72, -(rc + 9) * 0.72, 10)
  }
  if (mark === 'shell') {
    // a ring around everything that counts for one atom: its own dots and both electrons of each of its bonds
    const o = d.outer[0]!
    const own = d.lone > 0
    const u = dir(angles[atomSeats[0]!]!)
    const hx = own ? 0 : u.x * L
    const hy = own ? 0 : u.y * L
    const mid = (rc + L - o.r) / 2
    const R = (own ? mid : L - mid) + 7.5
    const count = own ? d.lone + 2 * d.outer.reduce((sum, x) => sum + x.order, 0) : o.lone + 2 * o.order
    back += `<circle class="mb-pic-shell" cx="${f1(hx)}" cy="${f1(hy)}" r="${f1(R)}"/>`
    front += picBadge(hx + R * 0.72, hy - R * 0.72, String(count), 'is-count')
    grow(box, hx, hy, R + 2)
    grow(box, hx + R * 0.72, hy - R * 0.72, 10)
  }
  let svg = back + lines + atoms + front
  if (mark === 'ion') {
    const x0 = box.x0 - 5
    const x1 = box.x1 + 5
    const y0 = box.y0 - 3
    const y1 = box.y1 + 3
    svg += `<path class="mb-pic-bracket" d="M${f1(x0 + 6)} ${f1(y0)}H${f1(x0)}V${f1(y1)}H${f1(x0 + 6)}M${f1(x1 - 6)} ${f1(y0)}H${f1(x1)}V${f1(y1)}H${f1(x1 - 6)}"/><text class="mb-pic-charge" x="${f1(x1 + 4)}" y="${f1(y0 + 9)}">${d.charge}</text>`
    grow(box, x0, y0, 2)
    grow(box, x1 + 18, y1, 2)
  }
  return { svg, box }
}

/** The drawings of a picture, framed as one SVG. */
export function lewisFigure(pic: LewisPicture): string {
  const groups = pic.drawings.map((d) => lewisGroup(d, pic.mark))
  if (pic.mark === 'sigma-pi') {
    // the labels on the lines are small, so these drawings go one under the other at full size
    let y = 0
    let svg = ''
    for (const g of groups) {
      svg += `<g transform="translate(${f1(-(g.box.x0 + g.box.x1) / 2)} ${f1(y - g.box.y0)})">${g.svg}</g>`
      y += g.box.y1 - g.box.y0 + 12
    }
    const half = Math.max(...groups.map((g) => (g.box.x1 - g.box.x0) / 2))
    return picFrame(svg, { x0: -half, x1: half, y0: 0, y1: y - 12 })
  }
  const gap = pic.resonance ? 36 : 22
  const top = Math.min(...groups.map((g) => g.box.y0))
  const bottom = Math.max(...groups.map((g) => g.box.y1))
  let x = 0
  let svg = ''
  groups.forEach((g, i) => {
    const dx = x - g.box.x0
    svg += `<g transform="translate(${f1(dx)} 0)">${g.svg}</g>`
    const caption = pic.captions?.[i]
    if (caption) svg += `<text class="mb-pic-cap" x="${f1(dx + (g.box.x0 + g.box.x1) / 2)}" y="${f1(bottom + 15)}">${esc(caption)}</text>`
    x += g.box.x1 - g.box.x0
    if (i < groups.length - 1) {
      // two drawings of the same molecule get the double arrow chemists put between resonance structures
      if (pic.resonance) svg += `<text class="mb-pic-swap" x="${f1(x + gap / 2)}" y="${f1((top + bottom) / 2 + 6)}">↔</text>`
      x += gap
    }
  })
  return picFrame(svg, { x0: 0, x1: x, y0: top, y1: bottom + (pic.captions ? 20 : 0) })
}
