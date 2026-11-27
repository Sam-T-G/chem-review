// The card a wrong answer gets: what the answer was taken for, why it does not answer the question, and
// what to do next (D-0012, D-0017). Coach and coachText moved from the Lewis module's guide.ts in K1 (W2)
// as they were, with the picture type passed in (Lewis's is CoachShow). K2 (W3) adds coachHtml with the
// picture renderer passed in. Learning design reviews this file.
function notBuilt(): never {
  throw new Error('not built')
}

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

export function coachHtml<S>(_c: Coach<S>, _rich: (text: string) => string, _picture: (show: S) => string): string {
  return notBuilt()
}
