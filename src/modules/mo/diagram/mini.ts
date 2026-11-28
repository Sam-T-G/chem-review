// The G2 pictures (M-DIAG, W4b; board-and-sim.md §11, §2.8, DS §3 Mini boards): three small static diagrams in one
// fixed row, the 1s diagram, π2p below σ2p, σ2p below π2p (periodic-table order, so a pick's place says nothing),
// each a real radio button. The SVG never changes once drawn; the selected, wrong and right looks are HTML over it.
// M-GUIDED paints the row in the panel with `miniPicks()` and sets each pick's state; practice reuses it.
// Words come in through `words` (MO1); the faded phase alone prints the element ranges under the pictures.
import { diagram, type MoOrder } from '../../../chem/mo'
import { ICON } from '../../../kit/html'
import type * as Words from '../words'
import { miniLayout } from './layout'
import { miniSvg } from './svg'

export type PickState = 'idle' | 'selected' | 'wrong' | 'right' | 'dim'

/** The three orders in the row's fixed order. */
export const PICK_ORDERS: readonly MoOrder[] = ['1s', 'mixed', 'unmixed']

const ARIA: Record<MoOrder, Words.WordId> = { '1s': 'w.g2.aria.p1', mixed: 'w.g2.aria.mixed', unmixed: 'w.g2.aria.o' }
const RANGE: Record<MoOrder, Words.WordId> = { '1s': 'w.g2.range.p1', mixed: 'w.g2.range.mixed', unmixed: 'w.g2.range.o' }

/** The picture's size: about 112 px wide on a phone (three in a row, 11 px gaps at 358 px), 125 px on desktop. */
export function pickSize(phone: boolean, row?: number): { width: number; height: number; padding: number } {
  const base = phone ? { width: 112, height: 128, padding: 10 } : { width: 125, height: 140, padding: 10 }
  // narrower panels (375, 320 wide): three in a row with 11 px gaps, never wider than the spec's size (review r1)
  if (row === undefined) return base
  const width = Math.min(base.width, Math.floor((row - 2 * 11) / 3))
  return { width, height: Math.round((base.height * width) / base.width), padding: base.padding }
}

/** The row's markup. Each pick carries `data-cue="choice:<order>"` (contract.ts) and `role="radio"`. */
/** `row` is the panel row's measured width in px: the three picks share it with 11 px gaps (required, review r2). */
export function miniPicks(words: typeof Words, o: { phone: boolean; faded: boolean; state?: Partial<Record<MoOrder, PickState>>; row: number }): string {
  const size = pickSize(o.phone, o.row)
  const picks = PICK_ORDERS.map((order) => {
    const st = o.state?.[order] ?? 'idle'
    const svg = miniSvg(miniLayout(diagram(order), size))
    const mark = st === 'right' ? `<span class="mo-mini-badge" aria-hidden="true">${ICON.check}</span>` : st === 'wrong' ? `<span class="mo-mini-cross" aria-hidden="true">${ICON.cross}</span>` : ''
    const range = o.faded ? `<span class="mo-mini-range">${words.html(RANGE[order])}</span>` : ''
    return `<button type="button" role="radio" class="mo-mini-pick" data-state="${st}" data-order="${order}" data-cue="choice:${order}" aria-checked="${st === 'selected' || st === 'right'}" aria-label="${words.html(ARIA[order])}"><span class="mo-mini-card">${svg}${mark}</span>${range}</button>`
  }).join('')
  return `<div class="mo-mini-row" role="radiogroup">${picks}</div>`
}
