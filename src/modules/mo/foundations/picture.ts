// The coach pictures of the foundations cards (M-FOUND fix round 1, review M4; wrong-ideas.md §1.4a picture kinds): the
// fill order beside an atom's boxes (F0-1, F0-1i, try 2 on), the count picture "each brings ..." (F2-3, F2-L count
// cards, from try 2), and the shells with the inner shell grayed (F0-2, F0-4). Still SVG and HTML, drawn once with the
// card; the words come in through `text` (MO1). Pure.
import { MO_ATOMS, type MoAtom } from '../../../chem/mo'
import { color } from '../../../theme/tokens'
import type { Slots, WordId } from '../words'
import type { FoundCase } from './coach'
import { atomBall as ball } from '../diagram/glyphs'

const box = (x: number, y: number) => `<rect x="${x}" y="${y}" width="22" height="22" rx="4" fill="${color.paper}" stroke="${color.ink}" stroke-width="1.5"/>`

/** The picture for a card on a try, as HTML, or ''. */
export function pictureHtml(key: string, c: FoundCase, tryN: number, text: (id: WordId, slots?: Slots) => string, markup: (s: string) => string): string {
  const face = key.split(':')[0]
  if (face === 'f0-1' && tryN >= 2) {
    // 1s at the bottom, 2s, then the three 2p boxes, each named in the board's label style; one arrow climbs through
    // them in filling order (review round 2, R2-m2)
    const lab = (x: number, y: number, t: string) => `<text x="${x}" y="${y}" font-size="15" font-weight="800" fill="${color.ink2}">${t}</text>`
    return `<svg class="mo-fcpic" viewBox="0 0 170 104" width="170" height="104" aria-hidden="true">${box(28, 74)}${lab(6, 90, '1s')}${box(28, 44)}${lab(6, 60, '2s')}${box(70, 8)}${box(92, 8)}${box(114, 8)}${lab(140, 24, '2p')}<path d="M56 85 C72 85 72 55 56 55 M56 55 C84 55 74 19 68 19" fill="none" stroke="${color.grapeDeep}" stroke-width="2.5" stroke-linecap="round"/><path d="M68 19 l7 -4 l-1 8 z" fill="${color.grapeDeep}"/></svg>`
  }
  // the count picture "each brings ..." shows from try 2 on (coach-draft W-MO-03, W-MO-04, lead ruling on review round 2
  // R2-B1), and only on a count card: a label card gets none (R2-M1)
  const countCard = (c.screen === 'F2-3' || c.screen === 'F2-L') && c.part === 'count'
  if ((face === 'f2-3' || face === 'f2-l') && countCard && tryN >= 2) {
    const el = face === 'f2-3' ? 'H' : 'He'
    return `<div class="mo-fcpic mo-fcount-pic">${ball(el, 'is-small')}${ball(el, 'is-small')}<span>${markup(text(face === 'f2-3' ? 'w.f2-3.tally' : 'w.f2-l.tally'))}</span></div>`
  }
  if ((face === 'f0-4' || face === 'f0-2') && c.atom) {
    const one = MO_ATOMS[c.atom as MoAtom].period === 1
    // the inner shell grayed and empty, the outer shell drawn: the count stays the student's to make
    const rings = one ? `<circle cx="40" cy="40" r="26" fill="none" stroke="${color.grapeDeep}" stroke-width="2.5"/>` : `<circle cx="40" cy="40" r="16" fill="none" stroke="${color.inkDim}" stroke-width="2" opacity="0.5"/><circle cx="40" cy="40" r="32" fill="none" stroke="${color.grapeDeep}" stroke-width="2.5"/>`
    return `<svg class="mo-fcpic" viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">${rings}<circle cx="40" cy="40" r="5" fill="${color.ink}"/></svg>`
  }
  return ''
}
