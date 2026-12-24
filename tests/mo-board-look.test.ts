// The MO lesson board's 3D look (D-0055): the contrast its pieces keep on the pale field, the arrow shapes, and how the
// rendered pictures are placed (src/modules/mo/art/pieces.ts). Expected contrast bars: 4.5:1 for words and 3:1 for
// pieces, the lead's brief of 2026-12-24 (WCAG 2 AA). Team mo.
import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it, vi } from 'vitest'

vi.mock('expo-asset', () => ({ Asset: { fromModule: () => ({ uri: '' }) } }))

import { arrowPaint } from '../src/modules/mo/art/pieces'
import pieces from '../src/modules/mo/art/pieces/pieces.json'
import { arrowBox, arrowSvg, atomBall, atomHtml } from '../src/modules/mo/diagram/glyphs'
import { BALL } from '../src/theme/balls'
import { color } from '../src/theme/tokens'

const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

describe('the lesson board on its pale field', () => {
  it('words 4.5:1 and the edges of pieces 3:1 or more, at the light and the dark end of the field and on the panel', () => {
    for (const field of [color.boardFieldSoft, color.boardField, color.boardPanel]) {
      expect(contrast(color.boardInk, field), field).toBeGreaterThanOrEqual(4.5)
      expect(contrast(color.violetRim, field), field).toBeGreaterThanOrEqual(3)
      expect(contrast(color.level, field), field).toBeGreaterThanOrEqual(3)
      expect(contrast(color.goldRim, field), field).toBeGreaterThanOrEqual(3)
      expect(contrast(color.phasePlusDeep, field), field).toBeGreaterThanOrEqual(3)
      expect(contrast(color.phaseMinusDeep, field), field).toBeGreaterThanOrEqual(3)
    }
    // a gold arrow in an atom's violet box needs no edge
    expect(contrast(color.gold, color.level)).toBeGreaterThanOrEqual(3)
  })
})

describe('arrows', () => {
  const LOOK = { arrowH: 28, arrowHeadW: 14, arrowShaftW: 4.5 }
  it('gold in an MO, violet waiting in an atom, a hollow outline once moved: never told apart by color alone', () => {
    const [mo, ao, moved] = [arrowSvg(LOOK, 'up', 'student'), arrowSvg(LOOK, 'up', 'ao'), arrowSvg(LOOK, 'up', 'moved')]
    expect(mo).toContain('fill="url(#mo-egrad)"')
    expect(ao).toContain('fill="url(#mo-agrad)"')
    expect(moved).toContain('fill="none"')
    expect(moved).not.toMatch(/data-art|<polygon/)
    expect(arrowSvg(LOOK, 'up', 'app')).toBe(mo)
  })
  it('stay inside the box the layout gives them, and a down arrow is the up arrow turned over', () => {
    const { w, h } = arrowBox(LOOK)
    for (const spin of ['up', 'down'] as const) {
      const d = / d="([^"]+)"/.exec(arrowSvg(LOOK, spin, 'student'))![1]!
      const pts = [...d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const)
      expect(pts.every(([x, y]) => x >= 0.5 && x <= w - 0.5 && y >= 0 && y <= h)).toBe(true)
      expect(pts[0]).toEqual([w / 2, spin === 'up' ? 1.5 : h - 1.5])
    }
  })
  it('the picture is placed so the arrow in it fills its path: the frame starts left of and above the shape', () => {
    const m = /x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/.exec(arrowPaint('up', 'a.webp', pieces.up))!.slice(1).map(Number) as [number, number, number, number]
    // the 211 x 229 px frame holds the arrow at x 41 to 104 and y 57 to 176 (read off the file: pixels over 94% opaque)
    const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.03)
    near(m[0], -41 / 64)
    near(m[1], -57 / 120)
    near(m[2], 211 / 64)
    near(m[3], 229 / 120)
  })
})

describe('atoms', () => {
  it('carry their letter as text and no face, and every element of the module has its picture', () => {
    for (const el of ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'] as const) {
      expect(BALL[el]).toBeDefined()
      expect(atomBall(el)).toContain(`<b>${el}</b>`)
      expect(atomHtml(el, 0, 0, 46, 'left') + atomBall(el)).not.toContain('mb-eyes')
      expect(existsSync(join(__dirname, `../src/modules/mo/art/pieces/atom-${el}.webp`)), el).toBe(true)
    }
  })
})
