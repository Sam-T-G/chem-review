// Key-term cards (D-0027, D-0028): the card's shape, its headings, and the finder that marks terms in a
// sentence. W0 stub: K1 (W2) moves TermCard and TERM_WORDS from the Lewis module, generic over the id and
// picture types (the about field stays the module's); K2 (W3) adds makeTermFinder and createRich, one
// instance per module. Learning design reviews this file.
function notBuilt(): never {
  throw new Error('not built')
}

export interface TermCard<Id extends string = string, Picture = never> {
  id: Id
  name: string
  also: string | null
  means: string
  example: string
  note: string | null
  picture: Picture
  pictureLabel: string
  related: { id: Id; name: string }[]
}
export const TERM_WORDS: Readonly<Record<string, string>> = {}
export function makeTermFinder(_entries: readonly unknown[], _skip?: (...args: unknown[]) => boolean): never {
  return notBuilt()
}
export function createRich(_finder: unknown): (text: string) => string {
  return notBuilt()
}
