// The He, Li and Ne balls and the six phase colors Sam handed to the lead on 2026-11-30 ("choose the best colors to
// your judgement"); the lead took candidate 3, plum and amber, of the plan's design/colors-for-sam.md (D-0048).
// This pins the values and the bars that file measured them against, so a later edit that breaks a bar fails here.
// The math is ported from that file's scripts/cv.py: WCAG 2 contrast, CIEDE2000 (checked against Sharma 2005's
// published pairs below), and Machado 2009 protanopia and deuteranopia at full severity in linear sRGB.
import { describe, expect, it } from 'vitest'

import { BALL, type BallSym } from '../src/theme/balls'
import { color } from '../src/theme/tokens'

type Lab = readonly [number, number, number]

const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
const lin = (c: number) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)
const unlin = (v: number) => {
  const x = Math.max(0, Math.min(1, v))
  return 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)
}
const hexOf = (c: readonly number[]) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`
const ballHex = (el: BallSym) => hexOf([(BALL[el].color >> 16) & 255, (BALL[el].color >> 8) & 255, BALL[el].color & 255])

function lum(h: string): number {
  const [r, g, b] = rgb(h).map(lin) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

const MACHADO = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
} as const
type Vision = 'normal' | keyof typeof MACHADO
function sim(h: string, kind: Vision): string {
  if (kind === 'normal') return h
  const v = rgb(h).map(lin)
  return hexOf(MACHADO[kind].map((row) => unlin(row[0] * v[0]! + row[1] * v[1]! + row[2] * v[2]!)))
}

function lab(h: string): Lab {
  const [r, g, b] = rgb(h).map(lin) as [number, number, number]
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116)
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
}

const rad = (d: number) => (d * Math.PI) / 180
function de2000Lab([L1, a1, b1]: Lab, [L2, a2, b2]: Lab): number {
  const Cb = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)))
  const [a1p, a2p] = [(1 + G) * a1, (1 + G) * a2]
  const [C1p, C2p] = [Math.hypot(a1p, b1), Math.hypot(a2p, b2)]
  const hue = (b: number, ap: number, c: number) => (c ? (((Math.atan2(b, ap) * 180) / Math.PI) % 360 + 360) % 360 : 0)
  const [h1p, h2p] = [hue(b1, a1p, C1p), hue(b2, a2p, C2p)]
  let dh = 0
  if (C1p * C2p !== 0) {
    dh = h2p - h1p
    if (dh > 180) dh -= 360
    else if (dh < -180) dh += 360
  }
  const dL = L2 - L1
  const dC = C2p - C1p
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dh / 2))
  const Lb = (L1 + L2) / 2
  const Cbp = (C1p + C2p) / 2
  const hb = C1p * C2p === 0 ? h1p + h2p : Math.abs(h1p - h2p) <= 180 ? (h1p + h2p) / 2 : h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2
  const T = 1 - 0.17 * Math.cos(rad(hb - 30)) + 0.24 * Math.cos(rad(2 * hb)) + 0.32 * Math.cos(rad(3 * hb + 6)) - 0.2 * Math.cos(rad(4 * hb - 63))
  const dth = 30 * Math.exp(-(((hb - 275) / 25) ** 2))
  const Rc = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7))
  const Sl = 1 + (0.015 * (Lb - 50) ** 2) / Math.sqrt(20 + (Lb - 50) ** 2)
  const Sc = 1 + 0.045 * Cbp
  const Sh = 1 + 0.015 * Cbp * T
  const Rt = -Math.sin(rad(2 * dth)) * Rc
  return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh))
}
const de = (a: string, b: string, kind: Vision = 'normal') => de2000Lab(lab(sim(a, kind)), lab(sim(b, kind)))

describe('the color math, checked first', () => {
  it('matches WCAG 2 contrast on known pairs', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    // the values tokens.ts noted beside the old phase colors, worked with the same formula
    expect(contrast('#4a6fd8', '#fffdfb')).toBeCloseTo(4.54, 2)
    expect(contrast('#9a4a12', '#fff0e3')).toBeCloseTo(5.6, 2)
  })
  it("matches Sharma 2005's CIEDE2000 test pairs to 4 decimals", () => {
    const pairs: [Lab, Lab, number][] = [
      [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
      [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
      [[50, 0, 0], [50, -1, 2], 2.3669],
      [[50, 2.5, 0], [73, 25, -18], 27.1492],
      [[50, 2.5, 0], [61, -5, 29], 22.8977],
      [[50, 2.5, 0], [56, -27, -3], 31.903],
      [[50, 2.5, 0], [58, 24, 15], 19.4535],
    ]
    // each pair both ways round: ΔE2000 is symmetric, and the swap runs the hue-wrap branches (dh < -180, h1 + h2 >= 360)
    for (const [a, b, want] of pairs) {
      expect(de2000Lab(a, b)).toBeCloseTo(want, 4)
      expect(de2000Lab(b, a)).toBeCloseTo(want, 4)
    }
  })
  it("matches colors-for-sam.md's He, Li and Ne gaps under each simulation", () => {
    // the file's table for candidate 3: He-Li 50.3 / 40.0 / 41.8, He-Ne 18.6 / 14.7 / 16.1 (normal / protan / deutan)
    expect(de('#9bd6f3', '#ec6b55', 'protan')).toBeCloseTo(40.0, 1)
    expect(de('#9bd6f3', '#23a6b2', 'deutan')).toBeCloseTo(16.1, 1)
  })
})

describe('He, Li and Ne (D-0048)', () => {
  it('are the plum-and-amber set: He sky blue, Li flame red, Ne teal, each with its own ink', () => {
    expect(BALL.He).toEqual({ color: 0x9bd6f3, ink: '#224759' })
    expect(BALL.Li).toEqual({ color: 0xec6b55, ink: '#341814' })
    expect(BALL.Ne).toEqual({ color: 0x23a6b2, ink: '#0f2729' })
  })
  it('sit at least 14 apart (ΔE2000) from each other in normal vision', () => {
    // 14 is the closest pair among the MO atoms before them (Be and F, 14.2); measured 50.3, 18.6 and 50.4
    const trio: BallSym[] = ['He', 'Li', 'Ne']
    for (const a of trio) for (const b of trio) if (a < b) expect(de(ballHex(a), ballHex(b)), `${a}-${b}`).toBeGreaterThanOrEqual(14)
  })
  it("clear colors-for-sam.md's bars against every other ball: 14 / 5 against the MO atoms, 8 / 3 against the rest", () => {
    const mo: BallSym[] = ['H', 'Be', 'B', 'C', 'N', 'O', 'F']
    for (const a of ['He', 'Li', 'Ne'] as BallSym[]) {
      for (const b of Object.keys(BALL) as BallSym[]) {
        if (b === a) continue
        const close = mo.includes(b) || ['He', 'Li', 'Ne'].includes(b)
        expect(de(ballHex(a), ballHex(b)), `${a}-${b} normal`).toBeGreaterThanOrEqual(close ? 14 : 8)
        for (const kind of ['protan', 'deutan'] as const) expect(de(ballHex(a), ballHex(b), kind), `${a}-${b} ${kind}`).toBeGreaterThanOrEqual(close ? 5 : 3)
      }
    }
  })
  it('have a label ink that reads at 5:1 or more on the ball and 4.5:1 on its face patch', () => {
    for (const el of ['He', 'Li', 'Ne'] as BallSym[]) {
      const face = hexOf(rgb(ballHex(el)).map((c) => c + (255 - c) * 0.72))
      expect(contrast(BALL[el].ink, ballHex(el)), el).toBeGreaterThanOrEqual(5)
      expect(contrast(BALL[el].ink, face), el).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('the six phase colors (D-0048)', () => {
  it('are plum for + and amber for −', () => {
    expect([color.phasePlus, color.phasePlusSoft, color.phasePlusDeep]).toEqual(['#a8329a', '#f6dcf2', '#962c86'])
    expect([color.phaseMinus, color.phaseMinusSoft, color.phaseMinusDeep]).toEqual(['#a8661a', '#f8e8cc', '#6e420c'])
  })
  it('let a butter electron read at 3:1 or more on each full lobe color (WCAG 1.4.11, a graphic)', () => {
    // measured 4.05 on + and 3.17 on −
    expect(contrast(color.butter, color.phasePlus)).toBeGreaterThanOrEqual(3)
    expect(contrast(color.butter, color.phaseMinus)).toBeGreaterThanOrEqual(3)
  })
  it('keep the deep color (the sign glyph, the wave stroke) at 4.5:1 or more on its soft fill and on paper', () => {
    // measured 5.48 on + soft and 7.11 on − soft
    expect(contrast(color.phasePlusDeep, color.phasePlusSoft)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(color.phaseMinusDeep, color.phaseMinusSoft)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(color.phasePlusDeep, color.paper)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(color.phaseMinusDeep, color.paper)).toBeGreaterThanOrEqual(4.5)
  })
  it('no longer share a value with the key-term blues or the N ball', () => {
    // the W3 director's finding on the old set: + soft and + deep were blueSoft and blueDeep exactly
    expect(de(color.phasePlusSoft, color.blueSoft)).toBeGreaterThanOrEqual(10)
    expect(de(color.phasePlusDeep, color.blueDeep)).toBeGreaterThanOrEqual(10)
    expect(de(color.phasePlus, ballHex('N'))).toBeGreaterThanOrEqual(30)
  })
  it('keep butter on a soft fill under 3:1, which is why an electron never sits on one (the rule this test records)', () => {
    // colors-for-sam.md "What no candidate fixes": 1.13 and 1.20 here. If a later pick passes 3:1, the rule can be relaxed.
    expect(contrast(color.butter, color.phasePlusSoft)).toBeLessThan(3)
    expect(contrast(color.butter, color.phaseMinusSoft)).toBeLessThan(3)
  })
})
