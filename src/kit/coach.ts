// The card a wrong answer gets: what the answer was taken for, why it does not answer the question, and
// what to do next (D-0012, D-0017). W0 stub: K1 (W2) moves Coach and coachText from the Lewis module;
// K2 (W3) adds coachHtml with the picture renderer passed in. Learning design reviews this file.
function notBuilt(): never {
  throw new Error('not built')
}

/** A coach card's three parts. The picture type belongs to the module that shows it. */
export interface Coach<S = never> {
  lead: string
  why: string
  ask: string
  show?: S
}
export const coachText = <S>(_c: Coach<S>): string => notBuilt()
export function coachHtml<S>(_c: Coach<S>, _rich: (text: string) => string, _picture: (show: S) => string): string {
  return notBuilt()
}
