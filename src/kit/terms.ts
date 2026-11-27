// Key-term cards (D-0027, D-0028): the card's shape, its headings, and the finder that marks terms in a
// sentence. TermCard and TERM_WORDS moved from the Lewis module's guide.ts in K1 (W2), generic over the id
// and picture types (the about field stays the module's). makeTermFinder and createRich moved from the
// Lewis module's guide.ts and ui.ts in K2 (W3): a module makes one finder from its own terms, with its own
// rule for a word that is not the term (the Lewis verb "bond"), and one rich() from that finder.
// Learning design reviews this file.
import { esc } from './html'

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

/** A term and the pattern (a regular expression's source) of the words that name it. */
export interface TermEntry<Id extends string = string> {
  id: Id
  match: string
}
/** A piece of a sentence: plain text, or the words that name a term. */
export interface TermPiece<Id extends string = string> {
  text: string
  term: Id | null
}
/** True when the words a pattern found do not mean the term here. `at` is where they start in `text`. */
export type TermSkip<Id extends string = string> = (id: Id, words: string, text: string, at: number) => boolean
export interface TermFinder<Id extends string = string> {
  /** A sentence cut into plain text and the terms in it, every use of each term. Terms in `plain` stay plain text. */
  pieces: (text: string, plain?: readonly Id[]) => TermPiece<Id>[]
}

/** The finder for a module's terms. An entry that comes first wins where two patterns match at the same
 *  place, so a module lists a longer name before a shorter one inside it. A match must stand alone: no
 *  letter or digit right before or after it. */
export function makeTermFinder<Id extends string>(entries: readonly TermEntry<Id>[], skip?: TermSkip<Id>): TermFinder<Id> {
  const ids = entries.map((x) => x.id)
  const re = new RegExp(`(?<![\\p{L}\\d])(?:${entries.map((x) => `(${x.match})`).join('|')})(?![\\p{L}\\d])`, 'giu')
  return {
    pieces: (text, plain = []) => {
      const out: TermPiece<Id>[] = []
      const push = (part: string, term: Id | null) => {
        if (!part) return
        const last = out[out.length - 1]
        if (last && last.term === null && term === null) last.text += part
        else out.push({ text: part, term })
      }
      let at = 0
      for (const m of text.matchAll(re)) {
        const id = ids[m.slice(1).findIndex((g) => g !== undefined)]!
        push(text.slice(at, m.index), null)
        push(m[0], plain.includes(id) || skip?.(id, m[0], text, m.index) ? null : id)
        at = m.index + m[0].length
      }
      push(text.slice(at), null)
      return out
    },
  }
}

/** A sentence as HTML, with the first use of each term on the screen as a button that opens its card. */
export interface Rich<Id extends string = string> {
  /** `seen` is the set of terms a card or a list of hints keeps for itself; left out, the screen's own. */
  (text: string, seen?: Set<string>): string
  /** A new screen: no term is highlighted on it yet, and the terms in `plain` stay plain. */
  screen: (plain: readonly Id[]) => void
}

/** One rich() for a module. Each highlighted word gets its own `data-key` (term-0, term-1, ...), counted from the start of the screen. */
export function createRich<Id extends string>(finder: TermFinder<Id>): Rich<Id> {
  let seenOnScreen = new Set<string>()
  let plain: readonly Id[] = []
  let made = 0
  const rich = ((text: string, seen: Set<string> = seenOnScreen) =>
    finder
      .pieces(text, plain)
      .map((piece) => {
        if (!piece.term || seen.has(piece.term)) return esc(piece.text)
        seen.add(piece.term)
        return `<button type="button" class="mb-term" data-term="${piece.term}" data-key="term-${made++}" aria-haspopup="dialog" aria-expanded="false" title="${TERM_WORDS.opens}">${esc(piece.text)}</button>`
      })
      .join('')) as Rich<Id>
  rich.screen = (next) => {
    seenOnScreen = new Set()
    plain = next
    made = 0
  }
  return rich
}
