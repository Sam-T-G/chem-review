// The card a wrong answer gets: what the answer was taken for, why it does not answer the question, and
// what to do next (D-0012, D-0017). Coach and coachText moved from the Lewis module's guide.ts in K1 (W2)
// as they were, with the picture type passed in (Lewis's is CoachShow). coachHtml moved from the Lewis
// module's ui.ts in K2 (W3), with the module's rich() and picture renderer passed in. Learning design
// reviews this file.
import { ICON } from './html'

/** What the panel says after a wrong answer, in three short parts. A wrong answer usually comes
 *  from a wrong idea, so the first part names what the answer is, the second says why that does
 *  not answer the question, and the third hands the question back. Any part but the first can
 *  be empty. The picture type belongs to the module that shows it. */
export interface Coach<S = never> {
  /** The answer named as what it is ("6 is carbon's atomic number."), or the plain fact that it is wrong. */
  lead: string
  /** Why that does not answer the question. */
  why: string
  /** What to count, look at or do next. */
  ask: string
  /** A picture that goes with the words. */
  show?: S
}

/** A coach's sentences as one line. */
export const coachText = <S>(c: Coach<S>) => [c.lead, c.why, c.ask].filter(Boolean).join(' ')

/** A wrong answer explained: what the answer is, why it does not fit, what to do next, and a picture when
 *  there is one. `rich` marks the key terms; the card keeps its own list of them, so a student who is stuck
 *  on it finds each word in it. `picture` draws the card's `show`. */
export function coachHtml<S>(c: Coach<S>, rich: (text: string, seen: Set<string>) => string, picture: (show: S) => string): string {
  const pic = c.show === undefined ? '' : picture(c.show)
  const seen = new Set<string>()
  return `<div class="mb-fb mb-coach" role="status" data-tone="warn">
    <p class="mb-coach-lead">${ICON.cross}<span>${rich(c.lead, seen)}</span></p>
    ${c.why ? `<p class="mb-coach-why">${rich(c.why, seen)}</p>` : ''}
    ${c.ask ? `<p class="mb-coach-ask">${rich(c.ask, seen)}</p>` : ''}
    ${pic}
  </div>`
}
