// Key-term cards (D-0027, D-0028): the card's shape, its headings, and the finder that marks terms in a
// sentence. TermCard and TERM_WORDS moved from the Lewis module's guide.ts in K1 (W2), generic over the id
// and picture types (the about field stays the module's); K2 (W3) adds makeTermFinder and createRich, one
// instance per module. Learning design reviews this file.
function notBuilt(): never {
  throw new Error('not built')
}

export interface TermCard<Id extends string = string, Picture = never> {
  id: Id
  name: string
  /** Another name the course or a textbook uses, or how a symbol is said. */
  also: string | null
  means: string
  example: string
  /** One more thing that is easy to get wrong. */
  note: string | null
  picture: Picture
  /** What the picture shows, for a screen reader. */
  pictureLabel: string
  related: { id: Id; name: string }[]
}

/** The headings inside a card. */
export const TERM_WORDS = { example: 'Example', note: 'Keep in mind', related: 'Related terms', close: 'Close', opens: 'What this word means' }

export function makeTermFinder(_entries: readonly unknown[], _skip?: (...args: unknown[]) => boolean): never {
  return notBuilt()
}
export function createRich(_finder: unknown): (text: string) => string {
  return notBuilt()
}
