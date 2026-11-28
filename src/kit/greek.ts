// σ and π as SVG glyph paths drawn to match Fredoka 600, because Fredoka and Nunito ship no Greek
// (DESIGN-SPEC §2.2; checked: the cmap of Fredoka_600SemiBold.ttf has neither U+03C3 nor U+03C0).
//
// How the numbers were found. fontTools read node_modules/@expo-google-fonts/fredoka/600SemiBold/
// Fredoka_600SemiBold.ttf (units per em 1000):
// - x-height 500 (OS/2 sxHeight). 'o' runs from y −17 to 501, so a round top overshoots by about 1 and a
//   round bottom by 17; 'n' and 'x' have flat-ish tops at 491 to 499 and stems that end at y −8 to −9.
// - Stroke 150. A horizontal cut through 'n' at y 250 crosses its stems at x 41 to 191 and 374 to 526
//   (150 and 152); 'l' at y 300 is 43 to 193 (150); 'o' cut across its middle is 151 wide at each side,
//   and cut down its middle 151 at the top and at the bottom. Fredoka 600 is close to one stroke width.
// - 'o': advance 559, side bearings 21 and 21, ink x 21 to 538. Its centre line is a circle of radius
//   about 183.5 at (279.5, 242).
// - 'n': advance 563, side bearings 41 and 37.
// - 'T' (for a bar that overhangs a stem): bar 131 thick (y 560 to 691, thinner than the 150 stems), ink
//   x 23 to 626, stem x 250 to 399: the bar runs 227 past each side of the stem, ends rounded.
// - For π's shape, SF Pro Rounded (/System/Library/Fonts/SFNSRounded.ttf, 2048 per em, scaled to 1000):
//   bar ink 21 to 602, legs 130 to 212 and 409 to 490, so the bar runs about 1.3 of its stems past each
//   leg; the right leg curls out to the right at the foot (to 588). That overhang and foot are what tell
//   π from 'n' and from Cyrillic 'п' (whose top is flush with its legs).
// So each glyph below is a set of centre lines, each stroked with its own width, round caps and joins
// (Fredoka's ends are round), in font units with y down and the baseline at 0 (x-height at y −500).
// - σ: the bowl is the 'o' centre line (circle r 183.5 at x 279.5, y −242), ink from y −501 to 17 like
//   'o'; a bar leaves its top to the right at y −425.5 and ends at x 545 (ink to 620). Left bearing 21
//   like 'o', right bearing 21: advance 641.
// - π (redrawn after review MA2: the first π, with its bar half a stroke past each leg, read as 'n' at
//   label sizes): the bar is 131 thick like 'T', ink top at the x-height (centre y −434.5), ink x 21 to 746.
//   Legs 150 wide at x 246 and 521: the bar runs one full stem (150) past each leg's outer edge, and the
//   counter between the legs is 125. The left leg runs straight down to y −67 (round end at y 8, like 'n');
//   the right leg turns out at the foot, from y −175 to (618, −67). Bearings 21 and 21: advance 767.
//   Chosen over a narrower draft (overhang 115, advance 692) in the 12 to 28 px screenshot named in
//   docs/verified.md, where the narrower one was closer to 'п' at 12 px.
// [TBD: design reviews these beside Fredoka 'o' and 'n' in the screenshot named in
// docs/verified.md and decides whether the hand-drawn shapes are close enough.]

/** Fredoka 600 as measured above, in its units per em. */
export const FREDOKA_600 = { upm: 1000, xHeight: 500, stem: 150, ascent: 974, descent: 236, advance: { o: 559, n: 563 } } as const

export type GreekChar = 'σ' | 'π'

export type Glyph = {
  /** Centre lines in font units, y down, baseline at 0, each stroked `w` wide with round caps and joins. */
  strokes: readonly { d: string; w: number }[]
  /** Advance width in font units. */
  advance: number
  /** Ink box in font units, y down: [left, top, right, bottom]. */
  ink: readonly [number, number, number, number]
}

const R = 183.5
const CX = 279.5
const CY = -242

export const GREEK: Record<GreekChar, Glyph> = {
  σ: {
    strokes: [{ d: `M545 ${CY - R}H${CX}A${R} ${R} 0 1 0 ${CX} ${CY + R}A${R} ${R} 0 1 0 ${CX} ${CY - R}`, w: 150 }],
    advance: 641,
    ink: [21, -501, 620, 17],
  },
  π: {
    strokes: [
      { d: 'M86.5 -434.5H680.5', w: 131 },
      { d: 'M246 -434.5V-67', w: 150 },
      { d: 'M521 -434.5V-175Q521 -67 618 -67', w: 150 },
    ],
    advance: 767,
    ink: [21, -500, 746, 8],
  },
}

export function isGreek(ch: string): ch is GreekChar {
  return ch === 'σ' || ch === 'π'
}

/** The glyph's advance width in px at a font size of `px`. */
export function greekAdvance(ch: GreekChar, px: number): number {
  return (GREEK[ch].advance / FREDOKA_600.upm) * px
}

/**
 * A face's measures for drawing σ and π beside its letters, in its units (1000 per em), y up, from the
 * font file (fontTools, see the notes in `NUNITO`):
 * - `stem`: the vertical stem of 'n' cut at y 250, so the strokes match the text's weight;
 * - `xTop`: the top of 'n' (where π's bar ends), `oTop` and `oBot`: the ink top and bottom of 'o' (σ's bowl);
 * - `stemBot`: the bottom of the stems of 'n' (where π's legs end).
 */
export type GreekFace = { stem: number; xTop: number; oTop: number; oBot: number; stemBot: number }

/** Fredoka 600 in those terms: the measures `GREEK` was drawn to. */
export const FREDOKA_FACE: GreekFace = { stem: 150, xTop: 500, oTop: 501, oBot: -17, stemBot: -8 }

/**
 * Nunito, the sentence face, at the weights sentences use. Read with fontTools from
 * node_modules/@expo-google-fonts/nunito/{600SemiBold,700Bold,800ExtraBold}/*.ttf (1000 per em; the
 * same outlines as the variable woff2 the app loads): 'n' cut at y 250 has stems 101 (600), 125 (700)
 * and 151 (800) wide; the bounds of 'n' run y −6 to 497 (600), −8 to 499 (700) and −9 to 501 (800), and
 * its left stem ends at −6, −7 and −8; 'o' runs −9 to 497, −10 to 499 and −11 to 501.
 */
export const NUNITO: Record<600 | 700 | 800, GreekFace> = {
  600: { stem: 101, xTop: 497, oTop: 497, oBot: -9, stemBot: -6 },
  700: { stem: 125, xTop: 499, oTop: 499, oBot: -10, stemBot: -7 },
  800: { stem: 151, xTop: 501, oTop: 501, oBot: -11, stemBot: -8 },
}
export type NunitoWeight = keyof typeof NUNITO

const r1 = (n: number) => Math.round(n * 10) / 10

/**
 * σ or π drawn to a face's measures with the same construction as `GREEK`: every stroke is the face's stem
 * wide (π's bar 131/150 of it, like Fredoka's 'T'), σ's bowl spans the face's 'o', π's bar tops out at
 * the top of 'n' and its legs end with the stems of 'n'. Widths scale by `xTop / 500`, so a thinner
 * weight keeps the glyph's width and opens π's counter (it does not fill in at 12 px). With
 * `FREDOKA_FACE` it gives `GREEK` within one unit.
 */
export function greekGlyph(ch: GreekChar, f: GreekFace): Glyph {
  const k = f.xTop / FREDOKA_600.xHeight
  const s = f.stem
  if (ch === 'σ') {
    const r = (f.oTop - f.oBot - s) / 2
    const cy = -(f.oTop + f.oBot) / 2
    const cx = 21 * k + s / 2 + r
    const barEnd = cx + r + 82 * k
    const right = barEnd + s / 2
    return {
      strokes: [{ d: `M${r1(barEnd)} ${r1(cy - r)}H${r1(cx)}A${r1(r)} ${r1(r)} 0 1 0 ${r1(cx)} ${r1(cy + r)}A${r1(r)} ${r1(r)} 0 1 0 ${r1(cx)} ${r1(cy - r)}`, w: r1(s) }],
      advance: r1(right + 21 * k),
      ink: [r1(21 * k), -f.oTop, r1(right), -f.oBot],
    }
  }
  const wb = (s * 131) / 150
  const barY = -f.xTop + wb / 2
  const footY = -f.stemBot - s / 2
  const lx = 246 * k
  const rx = 521 * k
  return {
    strokes: [
      { d: `M${r1(21 * k + wb / 2)} ${r1(barY)}H${r1(746 * k - wb / 2)}`, w: r1(wb) },
      { d: `M${r1(lx)} ${r1(barY)}V${r1(footY)}`, w: r1(s) },
      { d: `M${r1(rx)} ${r1(barY)}V${r1(-175 * k)}Q${r1(rx)} ${r1(footY)} ${r1(618 * k)} ${r1(footY)}`, w: r1(s) },
    ],
    advance: r1(767 * k),
    ink: [r1(21 * k), -f.xTop, r1(746 * k), -f.stemBot],
  }
}

const paths = (g: Glyph) => g.strokes.map((s) => `<path d="${s.d}" stroke-width="${s.w}"/>`).join('')
const strokeAttrs = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"'

/** A `<g>` for inside an SVG: the glyph at font size `px` with its baseline's left end at (x, y). */
export function greekPath(ch: GreekChar, x: number, y: number, px: number, cls = 'mo-greek'): string {
  const s = px / FREDOKA_600.upm
  return `<g class="${cls}" transform="translate(${+x.toFixed(2)} ${+y.toFixed(2)}) scale(${+s.toFixed(5)})" ${strokeAttrs}>${paths(GREEK[ch])}</g>`
}

/**
 * An inline `<svg>` for HTML, as wide as the advance, sitting on the baseline. It takes the text color.
 * - With no options: drawn to Fredoka 600 (`GREEK`), 1em tall from 0.8em above the baseline to 0.2em below
 *   (`vertical-align: -0.2em`).
 * - `face`: drawn to another face's measures (`greekGlyph`), such as `NUNITO[700]` for bold sentence text.
 * - `tight`: the box runs only from 0.6em above the baseline to 0.1em below (`vertical-align: -0.1em`),
 *   which holds the ink of both glyphs and fits inside the line of text set at `line-height: 1`, so the
 *   letter never makes its line taller. The ink may still draw past the box (`overflow: visible`).
 */
export function greekSvg(ch: GreekChar, cls = 'mo-greek', opts: { face?: GreekFace; tight?: boolean } = {}): string {
  const g = opts.face ? greekGlyph(ch, opts.face) : GREEK[ch]
  const [top, h, va] = opts.tight ? [-600, 700, -0.1] : [-800, 1000, -0.2]
  const w = +(g.advance / FREDOKA_600.upm).toFixed(4)
  return `<svg class="${cls}" viewBox="0 ${top} ${g.advance} ${h}" width="${w}em" height="${h / FREDOKA_600.upm}em" style="vertical-align:${va}em;overflow:visible" aria-hidden="true" focusable="false"><g ${strokeAttrs}>${paths(g)}</g></svg>`
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * The words a screen reader says for an orbital name: `σ*2p` is "sigma star 2p", `π2p` is "pi 2p".
 * [copy review: the learning team checks these words with the MO words scan.]
 */
export function orbSpoken(name: string): string {
  const m = /^([σπ])(\*?)(.*)$/.exec(name)
  if (!m) return name
  const [, letter = '', star = '', sub = ''] = m
  return [letter === 'σ' ? 'sigma' : 'pi', star ? 'star' : '', sub].filter(Boolean).join(' ')
}

/**
 * An orbital name in Nunito text, as `.kit .mo-orb` sets it. The letter is the drawn σ or π (`greekSvg`,
 * tight box) with strokes as wide as the stems of Nunito at `weight`, the weight of the sentence around
 * it (700 by default, the weight of the kit's feedback, coach and term text), so it is the same letter on
 * every platform and matches the drawn σ and π on boards and chips (review W3 D1: the system rounded face
 * it used before is Safari's only). It sits on the sentence's baseline, and the star stacks over the
 * subscript in one column (`.mo-orb-ix`); neither changes the line's height (review R2-M1,
 * `scripts/check-orb.mjs`). `name` is read like `σ*2p` or `π2p`.
 * The drawn parts are hidden from screen readers, and a visually hidden span carries the spoken name
 * (`orbSpoken`), so it is read inside its sentence ("Bond: sigma star 2p is full"). An `aria-label` on the
 * span would not be read: a plain span may not be named (ARIA 1.2), review MA3.
 */
export function orbHtml(name: string, weight: NunitoWeight = 700): string {
  const m = /^([σπ])(\*?)(.*)$/.exec(name)
  if (!m) return esc(name)
  const [, letter = '', star = '', sub = ''] = m
  return `<span class="mo-orb">${greekSvg(letter as GreekChar, 'mo-orb-l', { face: NUNITO[weight], tight: true })}<span class="mo-orb-ix" aria-hidden="true"><sup>${star}</sup><sub>${esc(sub)}</sub></span><span class="mo-orb-say">${esc(orbSpoken(name))}</span></span>`
}
