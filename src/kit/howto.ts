// The how-to lines under a question, each with a small picture of its gesture, and the pointing hand
// (D-0024). W0 stub: K1 (W2) moves HAND, GESTURE, howBox and HowTo from the Lewis module.
function notBuilt(): never {
  throw new Error('not built')
}

/** One way to act on the board, and the gesture it takes. */
export interface HowTo {
  gesture: 'drag' | 'tap' | 'swipe'
  text: string
}
export const HAND = ''
export const GESTURE: Readonly<Partial<Record<HowTo['gesture'], string>>> = {}
export function howBox(_lines: HowTo[]): string {
  return notBuilt()
}
