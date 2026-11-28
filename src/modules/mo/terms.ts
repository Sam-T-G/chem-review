// The MO key terms (D-0027, D-0028): the term table, the skip rules and each card, on the kit's term finder.
// W4a stub (platform.md §13 W4b: "Until M-TERMS merges, the finder is the W4a stub with an empty table"): the export
// names are final; M-TERMS fills the tables and the picture and narrows `MoTermId` to its ids.
import { createRich, makeTermFinder, type Rich, type TermCard, type TermEntry, type TermFinder, type TermSkip } from '../../kit/terms'
import { definePart, type PartCtx } from './plug'

/** A term id ("bond-order", "sigma"). M-TERMS narrows it to a union of its ids. */
export type MoTermId = string
/** What a card's picture is drawn from (M-TERMS). */
export type MoTermPicture = unknown

/** Each term and the pattern of the words that name it, longer names first. Empty until M-TERMS. */
export const MO_TERM_ENTRIES: readonly TermEntry<MoTermId>[] = []
/** Each term's card (MO6: the example is never the species on screen). Empty until M-TERMS. */
export const MO_TERM_CARDS: Readonly<Record<MoTermId, TermCard<MoTermId, MoTermPicture>>> = {}

/** Words a pattern finds that do not mean the term where they stand (D-0028). */
export const moSkip: TermSkip<MoTermId> = () => false

/** The finder. With no entries every sentence is one plain piece. */
export const moFinder: TermFinder<MoTermId> = MO_TERM_ENTRIES.length
  ? makeTermFinder(MO_TERM_ENTRIES, moSkip)
  : { pieces: (text) => (text ? [{ text, term: null }] : []) }

/** One rich() per mount: a sentence as HTML with each term's first use on the screen as its button. */
export function makeRich(): Rich<MoTermId> {
  return createRich(moFinder)
}

/** A term's card, or null. */
export function termCard(id: MoTermId): TermCard<MoTermId, MoTermPicture> | null {
  return MO_TERM_CARDS[id] ?? null
}

/** A card's picture as HTML. Empty until M-TERMS draws them. */
export function termPicture(_picture: MoTermPicture, _label: string): string {
  return ''
}

let ctx: PartCtx | null = null

/** The terms part: a press on a highlighted word opens its card (the kit term card places and closes it). */
export const termsPart = definePart({
  id: 'terms',
  host: null,
  mount(c) {
    ctx = c
    c.root.addEventListener(
      'click',
      (e) => {
        const word = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-term]')
        const id = word?.dataset.term
        const card = id ? termCard(id) : null
        if (word && id && card) c.terms.show(id, card, word)
      },
      { signal: c.signal },
    )
    return () => {
      ctx = null
    }
  },
  showTerm(id) {
    const card = termCard(id)
    if (!ctx || !card) return false
    ctx.terms.show(id, card, null)
    return true
  },
  termPicture: (pic, label) => termPicture(pic, label),
})
