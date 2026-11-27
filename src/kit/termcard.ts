// A key term's card (D-0027, D-0028): its markup, where it opens and opening and closing it. Moved from
// the Lewis module's ui.ts in K2 (W3). The module decides which card a word opens (and that a blocked one
// does not), draws the card's picture, and says where the focus goes when nothing else can take it.
import { ICON, esc } from './html'
import { TERM_WORDS, type TermCard } from './terms'

/** A term's card: its name, what the word means, an example with a picture, one thing to keep in mind,
 *  and the terms next to it. `picture` draws the card's picture with its description for a screen reader. */
export function termCardHtml<Id extends string, P>(c: TermCard<Id, P>, picture: (pic: P, label: string) => string): string {
  return `<div class="mb-termcard-in">
    <div class="mb-termcard-top"><h3 id="mb-term-name">${esc(c.name)}</h3><button type="button" class="mb-termcard-x" data-term-close data-key="term-close" aria-label="${TERM_WORDS.close}">${ICON.cross}</button></div>
    ${c.also ? `<p class="mb-term-also">${esc(c.also)}</p>` : ''}
    <p class="mb-term-means">${esc(c.means)}</p>
    <section class="mb-term-ex"><h4>${TERM_WORDS.example}</h4>${picture(c.picture, c.pictureLabel)}<p>${esc(c.example)}</p></section>
    ${c.note ? `<section class="mb-term-note"><h4>${TERM_WORDS.note}</h4><p>${esc(c.note)}</p></section>` : ''}
    ${c.related.length ? `<nav class="mb-term-rel" aria-label="${TERM_WORDS.related}"><h4>${TERM_WORDS.related}</h4><div>${c.related.map((r) => `<button type="button" class="mb-term-go" data-term-go="${r.id}" data-key="term-go-${r.id}">${esc(r.name)}</button>`).join('')}</div></nav>` : ''}
  </div>`
}

export interface TermCardOptions<P> {
  /** The module's root: the card is placed in its coordinates, and every highlighted word in it is marked. */
  root: HTMLElement
  /** The panel the words are in. On a wide screen the card opens beside it. */
  panel: HTMLElement
  /** The card element and the scrim behind it on a phone. */
  card: HTMLElement
  scrim: HTMLElement
  /** Draws a card's picture (see termCardHtml). */
  picture: (pic: P, label: string) => string
  /** Where the keyboard goes when a card closes and the word it was opened from is gone. */
  home: () => HTMLElement | null
}

export interface TermCardControl<Id extends string, P> {
  /** Open `card` (the card of term `id`), from the highlighted word `from` when there is one. */
  show: (id: Id, card: TermCard<Id, P>, from: HTMLElement | null) => void
  /** Close the card. `refocus` puts the keyboard back on the word the card was opened from. */
  hide: (refocus: boolean) => void
  /** Place the card again: beside its word on a wide screen, a sheet from the bottom edge on a phone. */
  place: () => void
  /** Mark the word the open card belongs to as expanded, and every other word as not. */
  mark: () => void
  /** The highlighted word the open card belongs to, as it is on the page now. */
  anchor: () => HTMLElement | null
  /** The open card's term and the word it was opened from, or null. */
  open: () => { id: Id; from: HTMLElement | null } | null
}

export function createTermCard<Id extends string, P>(o: TermCardOptions<P>): TermCardControl<Id, P> {
  const { root, panel, card: termEl, scrim: termScrim } = o
  /** The key term whose card is open, and the highlighted word it was opened from. */
  let termOpen: { id: Id; from: HTMLElement | null } | null = null

  /** A redraw replaces the button the card was opened from, so the word is found again by its term. */
  const termAnchor = () => {
    if (!termOpen) return null
    if (termOpen.from && root.contains(termOpen.from)) return termOpen.from
    return panel.querySelector<HTMLElement>(`.mb-term[data-term="${termOpen.id}"]`)
  }
  const markTerms = () => {
    // the word is marked as open only while the card shows that word's own term (a related term may have taken its place)
    const anchor = termAnchor()
    for (const b of root.querySelectorAll<HTMLElement>('.mb-term')) b.setAttribute('aria-expanded', String(b === anchor && b.dataset.term === termOpen?.id))
  }
  /** Where the card sits. Beside the panel on a wide screen, level with its word, with a small tip
   *  that points at the word. On a phone it is a sheet that comes up from the bottom edge. */
  const placeTerm = () => {
    if (!termOpen) return
    const box = root.getBoundingClientRect()
    const wide = box.width > 880
    termEl.dataset.side = wide ? 'beside' : 'sheet'
    termScrim.hidden = wide
    if (!wide) {
      termEl.style.left = ''
      termEl.style.top = ''
      return
    }
    const pr = panel.getBoundingClientRect()
    const ar = termAnchor()?.getBoundingClientRect()
    const w = termEl.offsetWidth
    const h = termEl.offsetHeight
    const at = ar ? Math.min(Math.max(ar.top + ar.height / 2 - box.top, 24), box.height - 24) : box.height / 2
    const top = Math.min(Math.max(12, at - 58), Math.max(12, box.height - h - 12))
    termEl.style.left = `${Math.max(12, pr.left - box.left - w - 16)}px`
    termEl.style.top = `${top}px`
    termEl.style.setProperty('--tip', `${Math.min(Math.max(at - top, 26), h - 26)}px`)
  }
  const show = (id: Id, card: TermCard<Id, P>, from: HTMLElement | null) => {
    termEl.innerHTML = termCardHtml(card, o.picture)
    termEl.hidden = false
    termEl.dataset.term = id
    termOpen = { id, from }
    // the card pops each time it opens or moves on to another term
    termEl.classList.remove('is-in')
    void termEl.offsetWidth
    termEl.classList.add('is-in')
    placeTerm()
    markTerms()
    termEl.focus({ preventScroll: true })
  }
  const hide = (refocus: boolean) => {
    if (!termOpen) return
    const back = termAnchor()
    termOpen = null
    termEl.hidden = true
    termScrim.hidden = true
    termEl.classList.remove('is-in')
    termEl.replaceChildren()
    markTerms()
    if (refocus) (back ?? o.home())?.focus({ preventScroll: true })
  }
  return { show, hide, place: placeTerm, mark: markTerms, anchor: termAnchor, open: () => termOpen }
}
