// The how-to lines under a question, each with a small picture of its gesture, and the pointing hand
// (D-0024). Moved from the Lewis module (ui.ts and guide.ts) in K1 (W2) as they were.
import { esc } from './html'

/** One way to act on the board, and the gesture it takes. */
export interface HowTo {
  gesture: 'drag' | 'tap' | 'swipe'
  text: string
}

/** The pointing hand: a white glove with a grape cuff, drawn pointing up. The finger that points
 *  at things on the page is this drawing, and so are the two small pictures beside a how-to line. */
export const HAND = `<path class="mb-hand-cuff" d="M17 50h21a2.500 2.500 0 0 1 2.500 2.500v3A2.500 2.500 0 0 1 38 58H17a2.500 2.500 0 0 1-2.500-2.500v-3A2.500 2.500 0 0 1 17 50z"/><path class="mb-hand-skin" d="M16 30V8.500a5.500 5.500 0 0 1 11 0V21c.6-2.400 5.600-2.600 6 .6.8-2 5.400-1.800 6 1.200 1-1.600 5-1 5 2V38c0 9-6 15-15 15h-5c-5 0-8.500-2.500-11-7L6 36.500c-2-3.200 2.200-6.400 5-3.800l5 4.300z"/><path class="mb-hand-line" d="M27 21v6M33 22v5M39 23.500v4"/><path class="mb-hand-shine" d="M20 10.500v8"/>`
export const GESTURE: Record<HowTo['gesture'], string> = {
  // the hand with an arrow beside it: press, move, let go
  drag: `<svg class="mb-how-icon" viewBox="-2 0 72 60" aria-hidden="true"><path class="mb-how-mark" d="M50 30h14M58 23l7 7-7 7"/>${HAND}</svg>`,
  // the hand with two short arcs over the fingertip: a tap
  tap: `<svg class="mb-how-icon" viewBox="-2 -8 72 68" aria-hidden="true"><path class="mb-how-mark" d="M9 4a13 13 0 0 1 25 0M3 0a20 20 0 0 1 37 0"/>${HAND}</svg>`,
  // the hand beside a line with a stroke through it: a swipe across a bond
  swipe: `<svg class="mb-how-icon" viewBox="-2 0 72 60" aria-hidden="true"><path class="mb-how-mark is-bond" d="M58 6v44"/><path class="mb-how-mark" d="M48 38l20-18"/>${HAND}</svg>`,
}
/** How the board is worked in this step: one line for each gesture, with a small picture of it. */
export function howBox(lines: HowTo[]): string {
  if (!lines.length) return ''
  return `<ul class="mb-how" data-k="how" data-kv="">${lines.map((h) => `<li>${GESTURE[h.gesture]}<span>${esc(h.text)}</span></li>`).join('')}</ul>`
}
