// Ball colors, shared by the 3D board and the panel so an oxygen looks the same in both.
// `ink` is the label color that reads on that ball.
// Moved from src/modules/lewis/palette.ts (W-011, D-0039), so the native shell and every module read
// one table. This folder imports nothing (T1), so the symbols are listed here: every El of
// src/chem/elements.ts, plus He, Li and Ne for the MO module. tests/kit-balls.test.ts checks that
// every El and every atom of the MO engine's table has a ball; tests/theme-colors.test.ts pins He, Li and Ne
// and the color-difference and contrast bars they were picked against (D-0048).

/** The symbols that have a ball color. */
export type BallSym = 'H' | 'He' | 'Li' | 'Be' | 'B' | 'C' | 'N' | 'O' | 'F' | 'Ne' | 'Al' | 'Si' | 'P' | 'S' | 'Cl' | 'As' | 'Se' | 'Br' | 'Kr' | 'I' | 'Xe'

/** Balls still on a placeholder color. Empty since D-0048 (2026-11-30); tests/kit-balls.test.ts holds it empty. */
export const BALL_PLACEHOLDER: readonly BallSym[] = []

export const BALL: Record<BallSym, { color: number; ink: string }> = {
  H: { color: 0xfff6e6, ink: '#3a3358' },
  He: { color: 0x9bd6f3, ink: '#224759' }, // sky blue; ink 6.30:1 on the ball (D-0048)
  Li: { color: 0xec6b55, ink: '#341814' }, // lithium-flame red; ink 5.29:1 (D-0048)
  Be: { color: 0xc8dc9c, ink: '#3a3358' },
  B: { color: 0xf4b9a7, ink: '#3a3358' },
  C: { color: 0x504a6c, ink: '#ffffff' },
  N: { color: 0x7d9cf5, ink: '#232042' },
  O: { color: 0xff8fa3, ink: '#3a2440' },
  F: { color: 0x9fe5c6, ink: '#24453a' },
  Ne: { color: 0x23a6b2, ink: '#0f2729' }, // teal, in the Kr and Xe family; ink 5.34:1 (D-0048)
  Al: { color: 0xcfd1dd, ink: '#3a3358' },
  Si: { color: 0xd3c5a2, ink: '#3a3358' },
  P: { color: 0xffb680, ink: '#4a2c1c' },
  S: { color: 0xdbe06e, ink: '#3d4014' },
  Cl: { color: 0x6fd6a8, ink: '#173d2e' },
  As: { color: 0xcbadda, ink: '#3a2a4a' },
  Se: { color: 0xf3b765, ink: '#4a3410' },
  Br: { color: 0xd48f77, ink: '#3f1f14' },
  Kr: { color: 0xaee3ea, ink: '#1d4047' },
  I: { color: 0xb99cec, ink: '#2e2150' },
  Xe: { color: 0x86d6e2, ink: '#143f47' },
}

/** How much white goes over the ball's color to make the pale patch its face sits on. */
export const FACE_WHITE = 0.72

/** The color of the face patch on a ball of the given color. Mixed channel by channel, the way a browser lays white over a color. */
export function faceColor(ball: number): number {
  const mix = (c: number) => Math.round(c + (255 - c) * FACE_WHITE)
  return (mix((ball >> 16) & 255) << 16) | (mix((ball >> 8) & 255) << 8) | mix(ball & 255)
}

export function ballStyle(el: BallSym): string {
  const b = BALL[el]
  return `background:#${b.color.toString(16).padStart(6, '0')};color:${b.ink}`
}
