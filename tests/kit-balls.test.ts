// The ball colors in src/theme/balls.ts. BALL is keyed by BallSym, a list written in that file (src/theme/
// imports nothing, T1), so the compile-time check that Record<El, ...> gave in the Lewis module's
// palette.ts is this test now: every element the app has and every atom of the MO engine's table has a
// ball. He, Li and Ne had a placeholder until D-0048 (2026-11-30); the last case keeps the placeholder list empty, and
// tests/theme-colors.test.ts pins their colors.
import { describe, expect, it } from 'vitest'

import { EL_ORDER } from '../src/chem/elements'
import { MO_ATOMS } from '../src/chem/mo'
import { BALL, BALL_PLACEHOLDER, ballStyle, faceColor, type BallSym } from '../src/theme/balls'

const has = (sym: string): sym is BallSym => Object.hasOwn(BALL, sym)

describe('ball colors', () => {
  it('has a ball for every element in src/chem/elements.ts, none of them a placeholder', () => {
    for (const el of EL_ORDER) {
      expect(has(el), el).toBe(true)
      expect(BALL_PLACEHOLDER, el).not.toContain(el)
    }
  })
  it('has a ball for every atom of the MO engine table', () => {
    for (const sym of Object.keys(MO_ATOMS)) expect(has(sym), sym).toBe(true)
  })
  it('has no ball for a symbol that is neither an element of the app nor an MO atom', () => {
    const known = new Set<string>([...EL_ORDER, ...Object.keys(MO_ATOMS)])
    for (const sym of Object.keys(BALL)) expect(known.has(sym), sym).toBe(true)
  })
  it('gives each ball a 24-bit color and a #rrggbb ink, and ballStyle writes both', () => {
    for (const [sym, b] of Object.entries(BALL) as [BallSym, { color: number; ink: string }][]) {
      expect(Number.isInteger(b.color) && b.color >= 0 && b.color <= 0xffffff, sym).toBe(true)
      expect(b.ink, sym).toMatch(/^#[0-9a-f]{6}$/)
      expect(ballStyle(sym)).toBe(`background:#${b.color.toString(16).padStart(6, '0')};color:${b.ink}`)
    }
  })
  it('mixes the face patch as white laid over the ball at 0.72', () => {
    // carbon's 0x504a6c: 0x50 = 80 gives 80 + 175 * 0.72 = 206 = 0xce, 0x4a = 74 gives 204 = 0xcc, 0x6c = 108 gives 214 = 0xd6
    expect(faceColor(0x504a6c)).toBe(0xceccd6)
  })
  it('keeps the 18 colors, inks and face patches the Lewis module had before the move (palette.ts at ef0a971)', () => {
    // color and ink copied from that file; the face patch worked from it as each channel + (255 - channel) * 0.72, rounded
    const before: Record<string, [number, string, number]> = {
      H: [0xfff6e6, '#3a3358', 0xfffcf8],
      Be: [0xc8dc9c, '#3a3358', 0xf0f5e3],
      B: [0xf4b9a7, '#3a3358', 0xfcebe6],
      C: [0x504a6c, '#ffffff', 0xceccd6],
      N: [0x7d9cf5, '#232042', 0xdbe3fc],
      O: [0xff8fa3, '#3a2440', 0xffe0e5],
      F: [0x9fe5c6, '#24453a', 0xe4f8ef],
      Al: [0xcfd1dd, '#3a3358', 0xf2f2f5],
      Si: [0xd3c5a2, '#3a3358', 0xf3efe5],
      P: [0xffb680, '#4a2c1c', 0xffebdb],
      S: [0xdbe06e, '#3d4014', 0xf5f6d6],
      Cl: [0x6fd6a8, '#173d2e', 0xd7f4e7],
      As: [0xcbadda, '#3a2a4a', 0xf0e8f5],
      Se: [0xf3b765, '#4a3410', 0xfcebd4],
      Br: [0xd48f77, '#3f1f14', 0xf3e0d9],
      Kr: [0xaee3ea, '#1d4047', 0xe8f7f9],
      I: [0xb99cec, '#2e2150', 0xebe3fa],
      Xe: [0x86d6e2, '#143f47', 0xddf4f7],
    }
    expect(Object.keys(before).sort()).toEqual([...EL_ORDER].sort())
    for (const [el, [color, ink, face]] of Object.entries(before)) {
      const b = BALL[el as BallSym]
      expect([b.color, b.ink, faceColor(b.color)], el).toEqual([color, ink, face])
    }
  })
  it('has no ball left on a placeholder: He, Li and Ne have their own colors (D-0048, was D-0039)', () => {
    expect([...BALL_PLACEHOLDER]).toEqual([])
    const colors = new Set(Object.values(BALL).map((b) => b.color))
    expect(colors.size, 'every ball its own color').toBe(Object.keys(BALL).length)
  })
})
