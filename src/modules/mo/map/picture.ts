// The map's idle picture per lesson (M-MAP, W5; plan terms-and-nav.md §9.5 "The idle picture per lesson", V §12 with
// the merge pass's leak check): one small drawing of the Up next lesson's question, never its answer. Each is an SVG in
// one 240 x 140 box (scaled as one piece into the desktop tray or the phone's 150 px strip), with HTML balls from the
// kit where a picture has atoms. Pure: strings only. tests/mo-flow checks each against the answers its lesson asks
// first (T-LEAK, §9.14): no σ1s label before L2, no filled H2 before L3, no half-filled π2p before L8, no filled O2
// before L10, no configuration before L11.
import { ball } from '../../../kit/html'
import type { BallSym } from '../../../theme/balls'
import type { LessonId } from '../flow'
import { LINEUP } from './model'

const W = 240
const H = 140

/** An electron arrow centered at (x, y): up or down, `h` tall (DS §3 Electron glyph at mini size). */
export function arrow(x: number, y: number, up = true, h = 16): string {
  const s = h / 16
  const k = up ? 1 : -1
  const head = `${x - 4.6 * s},${y - k * 2 * s} ${x},${y - k * 8 * s} ${x + 4.6 * s},${y - k * 2 * s}`
  return `<g class="mo-mp-e"><path class="mo-mp-shaft" d="M${x} ${y + k * 8 * s}V${y - k * 2 * s}"/><polygon points="${head}"/></g>`
}
const bar = (x: number, y: number, w: number, cls = '') => `<path class="mo-mp-bar ${cls}" d="M${x - w / 2} ${y}h${w}"/>`
const dash = (x1: number, y1: number, x2: number, y2: number) => `<path class="mo-mp-dash" d="M${x1} ${y1}L${x2} ${y2}"/>`
/** The picture's SVG. Its levels draw in from their centers bottom up (each bar's --k, DS §4.8), and its electrons are
 *  lifted into one SVG per level over it: the board's bob moves each by a composited transform with that level's phase
 *  (DS §4.11; moving shapes inside an SVG would cost a layout every frame, DS §6.3). */
function svg(body: string, label = ''): string {
  const E = /<g class="mo-mp-e">.*?<\/g>/g
  const electrons = body.match(E) ?? []
  const yOf = (g: string) => Math.round(Number(/d="M[\d.]+ ([\d.]+)V/.exec(g)?.[1] ?? 0))
  const levels = [...new Set(electrons.map(yOf))].sort((a, b) => b - a)
  const layers = levels.map((y, lv) => `<svg class="mo-mp-svg mo-mp-electrons" style="--lv:${lv}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${electrons.filter((g) => yOf(g) === y).join('')}</svg>`).join('')
  const ys = [...new Set([...body.matchAll(/class="mo-mp-bar[^"]*" d="M[\d.]+ ([\d.]+)h/g)].map((m) => Number(m[1])))].sort((a, b) => b - a)
  const rest = body.replace(E, '').replace(/class="mo-mp-bar([^"]*)" d="M([\d.]+) ([\d.]+)h/g, (_, c: string, x: string, y: string) => `class="mo-mp-bar${c}" style="--k:${ys.indexOf(Number(y))}" d="M${x} ${y}h`)
  return `<svg class="mo-mp-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">${rest}</svg>${layers}${label}`
}
/** A faced ball placed over the SVG (R4: with its eyes, Lewis's atom; DIRECTION §3.4), by its center in the 240 x 140 box (percent, so it scales with the drawing). */
const atom = (el: BallSym, x: number, y: number, d = 26) => `<span class="mo-mp-atom" style="left:${((x - d / 2) / W) * 100}%;top:${((y - d / 2) / H) * 100}%;width:${(d / W) * 100}%;--ad:${d}">${ball(el)}</span>`

/** The 1s diagram's lines: the two atom lines at the sides and, when `mo`, the two MO bars, empty (no labels, so the
 *  heights name no orbital: F2-1 asks which line is σ1s). */
function oneS(mo: boolean, cx = 120, top = 30): string {
  const ao = top + 40
  let out = bar(cx - 80, ao, 34) + bar(cx + 80, ao, 34)
  if (mo) out += bar(cx, ao + 26, 40) + bar(cx, ao - 26, 40) + dash(cx - 63, ao, cx - 20, ao + 26) + dash(cx - 63, ao, cx - 20, ao - 26) + dash(cx + 63, ao, cx + 20, ao + 26) + dash(cx + 63, ao, cx + 20, ao - 26)
  return out
}
/** The bank well with `n` electrons waiting, standing side by side, one up and one down (§9.2's mark). */
function bank(cx: number, cy: number, n: number): string {
  const arrows = Array.from({ length: n }, (_, i) => arrow(cx + (i - (n - 1) / 2) * 11, cy, i % 2 === 0, 15)).join('')
  return `<rect class="mo-mp-well" x="${cx - 6 - n * 6}" y="${cy - 12}" width="${12 + n * 12}" height="24" rx="7"/>${arrows}`
}
/** A period 2 MO column, empty: six heights (σ2s, σ*2s, then the π pair and σ2p, then π*2p, σ*2p) with the order box
 *  around the two middle levels that can swap (DS §3, RULINGS X-M7), drawn the same for either order. */
function period2(cx: number, top: number, pitch: number, w = 34): string {
  const ys = [0, 1, 2, 3, 4, 5].map((i) => top + (5 - i) * pitch)
  const pair = (y: number) => bar(cx - w * 0.62, y, w) + bar(cx + w * 0.62, y, w)
  const box = `<rect class="mo-mp-order" x="${cx - w * 1.3}" y="${ys[3]! - pitch * 0.45}" width="${w * 2.6}" height="${pitch * 1.9}" rx="6"/>`
  return box + bar(cx, ys[0]!, w) + bar(cx, ys[1]!, w) + pair(ys[2]!) + bar(cx, ys[3]!, w) + pair(ys[4]!) + bar(cx, ys[5]!, w)
}
/** A small wave from x0 to x1 on the line y. */
function wave(x0: number, x1: number, y: number, amp: number, cls: string): string {
  const pts = Array.from({ length: 41 }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / 40
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${(y - amp * Math.sin((i / 40) * Math.PI * 4)).toFixed(1)}`
  })
  return `<path class="mo-mp-wave ${cls}" d="${pts.join('')}"/><path class="mo-mp-axis" d="M${x0} ${y}H${x1}"/>`
}
/** One p orbital: two lobes along an axis through (x, y), `deg` from the x axis. Each soft lobe carries its + or − in
 *  the deep color, kept upright (COLORS, D-0048 rule 2: the + soft looks like the key-term highlight under deuteranopia). */
const pOrb = (x: number, y: number, deg: number) => {
  // drawn as strokes, as the poster draws its marks (orbital3d/shapes.ts markPath), so the picture holds no text
  const sign = (cx: number, plus: boolean) =>
    `<path class="mo-mp-lobe-sign ${plus ? 'is-plus' : 'is-minus'}" d="M${cx - 3.5} 0H${cx + 3.5}${plus ? `M${cx} -3.5V3.5` : ''}" transform="rotate(${-deg} ${cx} 0)" data-sign="${plus ? '+' : '−'}"/>`
  return `<g transform="translate(${x} ${y}) rotate(${deg})"><ellipse class="mo-mp-lobe is-plus" cx="12" cy="0" rx="12" ry="7"/><ellipse class="mo-mp-lobe is-minus" cx="-12" cy="0" rx="12" ry="7"/>${sign(13, true)}${sign(-13, false)}</g>`
}
/** A pair view: two faced balls at middle distance with `sticks` bond sticks, or far apart with none. */
type Split = { svg: string; html: string }
function pairOf(el: BallSym, cx: number, cy: number, sticks: number, d = 26): Split {
  const half = sticks > 0 ? 1.1 * d : 1.7 * d
  const st = Array.from({ length: sticks }, (_, i) => `<path class="mo-mp-stick" d="M${cx - half + d / 2} ${cy + (i - (sticks - 1) / 2) * 5}H${cx + half - d / 2}"/>`).join('')
  return { svg: `${st}<ellipse class="mo-mp-shadow" cx="${cx}" cy="${cy + d * 0.75}" rx="${1.4 * d}" ry="${0.17 * d}"/>`, html: atom(el, cx - half, cy, d) + atom(el, cx + half, cy, d) }
}

/** The O2 Lewis drawing: O=O with two lone pairs on each oxygen (flat, as steps-g4-g7.md §8.1 draws it). */
function lewisO2(cx: number, cy: number): string {
  const o = (x: number) => `<text class="mo-mp-sym" x="${x}" y="${cy + 7}" text-anchor="middle">O</text>`
  const dots = (x: number, side: -1 | 1) => [-7, 7].map((dy) => `<circle class="mo-mp-dot" cx="${x + side * 13}" cy="${cy + dy}" r="2.2"/>`).join('') + [-6, 6].map((dx) => `<circle class="mo-mp-dot" cx="${x + dx}" cy="${cy - 16}" r="2.2"/>`).join('')
  return `${o(cx - 22)}${o(cx + 22)}<path class="mo-mp-stick" d="M${cx - 10} ${cy - 3}h20M${cx - 10} ${cy + 4}h20"/>${dots(cx - 22, -1)}${dots(cx + 22, 1)}`
}

/** The picture for the Up next lesson, as HTML for the tray. `finished`: the saved ids (L14's lineup shows only the
 *  pairs whose lessons the student has finished). */
export function mapPicture(id: LessonId, finished: readonly string[] = []): string {
  switch (id) {
    case 'L0': {
      // carbon's boxes, filled (F0-0's worked atom): 1s and 2s paired, two 2p boxes with one electron each, one empty
      const box = (x: number, spins: boolean[]) => `<rect class="mo-mp-box" x="${x}" y="60" width="26" height="30" rx="5"/>${spins.map((up, i) => arrow(x + 13 + (spins.length === 2 ? (i ? 5 : -5) : 0), 75, up, 18)).join('')}`
      return svg(box(30, [true, false]) + box(76, [true, false]) + box(122, [true]) + box(152, [true]) + box(182, []), atom('C', 22, 30, 28))
    }
    case 'L1':
      // two wave rows, peak on peak, still, no sum row (the sum answers F1-1)
      return svg(wave(30, 210, 46, 14, 'is-a') + wave(30, 210, 96, 14, 'is-b'))
    case 'L2':
      // the two 1s atom lines at the sides, the middle column empty
      return svg(oneS(false), atom('H', 40, 32) + atom('H', 200, 32))
    case 'L3':
      // H2's 1s diagram, empty, with its 2 electrons in the bank under it (F2-4 asks where the second one goes)
      return svg(oneS(true, 120, 14) + bank(120, 124, 2), atom('H', 40, 26) + atom('H', 200, 26))
    case 'L4': {
      // H2 and He2 pair views side by side, one with a stick, one far (both shown in L3)
      const a = pairOf('H', 66, 70, 1)
      const b = pairOf('He', 174, 70, 0, 24)
      return svg(a.svg + b.svg, a.html + b.html)
    }
    case 'L5':
      // the magnet beside an empty 1s diagram, no field arcs
      return svg(oneS(true, 96, 22) + `<g class="mo-mp-magnet" transform="translate(220 70)"><path class="mo-mp-mag" d="M-14 -22v28a14 14 0 0028 0v-28h-9v28a5 5 0 01-10 0v-28z"/><path class="mo-mp-mag-tip" d="M-14 -22h9v8h-9zM5 -22h9v8h-9z"/></g>`)
    case 'L6':
      // two 2p orbitals end to end, and a second pair side by side, not combined
      return svg(pOrb(64, 44, 0) + pOrb(118, 44, 0) + pOrb(150, 100, 90) + pOrb(186, 100, 90))
    case 'L7':
      // Li2's period 2 diagram, empty, with the order box
      return svg(period2(120, 20, 19), atom('Li', 36, 70, 28) + atom('Li', 204, 70, 28))
    case 'L8':
      // the empty π2p pair, two lines at one height, one electron held above them, not placed
      return svg(bar(96, 92, 46) + bar(144, 92, 46) + arrow(120, 40, true, 20))
    case 'L9':
      // the three G2 mini boards in a row, MO column only: the 1s pair and the two period 2 columns with the order box
      return svg(bar(40, 54, 32) + bar(40, 94, 32) + period2(120, 22, 18, 24) + period2(200, 22, 18, 24))
    case 'L10':
      // O2's Lewis drawing beside a closed card with "?"
      return svg(lewisO2(82, 74) + `<rect class="mo-mp-card" x="150" y="40" width="62" height="70" rx="10"/><text class="mo-mp-q" x="181" y="88" text-anchor="middle">?</text>`)
    case 'L11':
      // an empty configuration well with three blank chips
      return svg(`<rect class="mo-mp-well" x="24" y="50" width="192" height="44" rx="12"/>${[0, 1, 2].map((i) => `<rect class="mo-mp-chip" x="${36 + i * 60}" y="58" width="48" height="28" rx="8"/>`).join('')}`)
    case 'L12':
      // O2's π*2p pair, each orbital with one electron, and a "?" chip beside it
      return svg(bar(80, 84, 44) + bar(128, 84, 44) + arrow(80, 76) + arrow(128, 76) + `<rect class="mo-mp-chip" x="170" y="62" width="40" height="36" rx="9"/><text class="mo-mp-q" x="190" y="88" text-anchor="middle">?</text>`)
    case 'L13':
      // three G7 cards with formulas and masked "?" bond order wells
      return svg(
        [0, 1, 2].map((i) => `<rect class="mo-mp-card" x="${22 + i * 68}" y="34" width="60" height="76" rx="10"/><rect class="mo-mp-well" x="${34 + i * 68}" y="78" width="36" height="22" rx="6"/><text class="mo-mp-q is-small" x="${52 + i * 68}" y="95" text-anchor="middle">?</text>`).join(''),
        ['N', 'N', 'N'].map((el, i) => atom(el as BallSym, 52 + i * 68, 52, 22)).join(''),
      )
    case 'L14': {
      // the H10 lineup as far as the student has finished it (a pair shows once the lesson that works it is finished)
      // W6 fix-map (w6-design major 9): five pairs a row at a 48 pitch with d 10, so a pair drawn apart (4.4 d wide:
      // He2, Be2, Ne2) clears a bonded neighbour (3.2 d) by 10 and the row stays inside the 240 box; at a 44 pitch with
      // d 12 He2 and Be2 landed on H2, Li2 and B2
      const shown = LINEUP.filter((_, i) => finished.includes(i < 2 ? 'L4' : i < 4 ? 'L7' : i < 7 ? 'L8' : 'L9'))
      const parts = shown.map((p, i) => pairOf(p.key.slice(0, -1).replace(/^./, (c) => c.toUpperCase()) as BallSym, 24 + (i % 5) * 48, 46 + Math.floor(i / 5) * 54, p.sticks, 10))
      return svg(parts.map((p) => p.svg).join(''), parts.map((p) => p.html).join(''))
    }
    default:
      return svg('')
  }
}
