// The kit term card's close, Still and free placement (src/kit/termcard.ts, kit.css; terms-and-nav.md §9.10,
// §9.12, DESIGN-SPEC §6.4). On a fake clock with a small fake DOM (the suite runs in plain Node): a close that
// plays closes the card at once (hidden, inert) and keeps it drawn until its own animationend or animationcancel;
// a close with no animation (Still) stops drawing it at once; a card that opens again during a close replaces it;
// a card with no word to point at has no tip.
// The CSS half reads kit.css as text: the close runs on the motion tokens, Still stops the card and the scrim,
// and the phone buttons are 44 px.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createTermCard } from '../src/kit/termcard'
import type { TermCard } from '../src/kit/terms'
import { motion } from '../src/theme/tokens'

type Rect = { left: number; top: number; width: number; height: number }
const rect = (r: Rect) => ({ ...r, right: r.left + r.width, bottom: r.top + r.height, x: r.left, y: r.top }) as DOMRect

class FakeEl {
  hidden = false
  inert = false
  innerHTML = ''
  dataset: Record<string, string> = {}
  styleProps: Record<string, string> = {}
  style = Object.assign({} as Record<string, string>, { setProperty: (k: string, v: string) => (this.styleProps[k] = v) })
  parent: FakeEl | null = null
  box: Rect = { left: 0, top: 0, width: 0, height: 0 }
  offsetWidth = 356
  offsetHeight = 300
  /** What getAnimations returns: the animations kit.css would start, or none in Still. */
  animations: { playState: string }[] = []
  listeners = new Map<string, ((e: { target: unknown }) => void)[]>()
  focused = 0
  private names = new Set<string>()
  classList = {
    add: (...c: string[]) => c.forEach((x) => this.names.add(x)),
    remove: (...c: string[]) => c.forEach((x) => this.names.delete(x)),
    contains: (c: string) => this.names.has(c),
  }
  words: FakeEl[] = []
  contains(other: FakeEl | null): boolean {
    for (let up = other; up; up = up.parent) if (up === this) return true
    return false
  }
  getBoundingClientRect() {
    return rect(this.box)
  }
  querySelector(sel: string) {
    const m = /data-term="([^"]+)"/.exec(sel)
    return this.words.find((w) => w.dataset.term === m?.[1]) ?? null
  }
  querySelectorAll() {
    return this.words
  }
  setAttribute(k: string, v: string) {
    this.dataset[`attr:${k}`] = v
  }
  focus() {
    this.focused++
  }
  replaceChildren() {
    this.innerHTML = ''
  }
  getAnimations() {
    return this.animations
  }
  addEventListener(type: string, fn: (e: { target: unknown }) => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn])
  }
  removeEventListener(type: string, fn: (e: { target: unknown }) => void) {
    this.listeners.set(type, (this.listeners.get(type) ?? []).filter((f) => f !== fn))
  }
  fire(type: string, target: unknown = this) {
    for (const fn of this.listeners.get(type) ?? []) fn({ target })
  }
}

const CARD: TermCard<'bond', null> = { id: 'bond', name: 'Bond', also: null, means: 'Two atoms share electrons.', example: 'H2', note: null, picture: null, pictureLabel: 'H2', related: [] }

let root: FakeEl, panel: FakeEl, card: FakeEl, scrim: FakeEl, word: FakeEl
const make = (width: number) => {
  root = new FakeEl()
  root.box = { left: 0, top: 0, width, height: 800 }
  panel = new FakeEl()
  panel.parent = root
  panel.box = { left: width - 400, top: 0, width: 400, height: 800 }
  card = new FakeEl()
  card.parent = root
  scrim = new FakeEl()
  scrim.parent = root
  word = new FakeEl()
  word.parent = panel
  word.dataset.term = 'bond'
  word.box = { left: width - 300, top: 500, width: 60, height: 20 }
  card.hidden = true
  scrim.hidden = true
  return createTermCard<'bond', null>({ root: root as unknown as HTMLElement, panel: panel as unknown as HTMLElement, card: card as unknown as HTMLElement, scrim: scrim as unknown as HTMLElement, picture: () => '<svg></svg>', home: () => null })
}
const el = (e: FakeEl) => e as unknown as HTMLElement

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => vi.useRealTimers())

/** Whether kit.css draws the element: not hidden, or hidden while its close plays (`[hidden].is-out`, tested below). */
const drawn = (e: FakeEl) => !e.hidden || e.classList.contains('is-out')

describe('closing a term card', () => {
  it('beside the panel: the card is closed (hidden, inert) at once and stays drawn until its deflate ends', () => {
    const t = make(1360)
    panel.words = [word]
    t.show('bond', CARD, el(word))
    expect(card.dataset.side).toBe('beside')
    card.animations = [{ playState: 'running' }]
    t.hide(true)
    expect(t.open()).toBeNull()
    expect(word.focused).toBe(1)
    expect(card.hidden).toBe(true)
    expect(drawn(card)).toBe(true)
    expect(card.inert).toBe(true)
    expect(card.classList.contains('is-in')).toBe(false)
    // an animationend from a picture inside the card does not end the close
    card.fire('animationend', {})
    expect(drawn(card)).toBe(true)
    card.fire('animationend')
    expect(drawn(card)).toBe(false)
    expect(card.inert).toBe(false)
    expect(card.innerHTML).toBe('')
    expect(card.listeners.get('animationend')).toEqual([])
  })

  it('on a phone: the sheet and the scrim both play their close, and neither is drawn when it ends', () => {
    const t = make(390)
    t.show('bond', CARD, el(word))
    expect(card.dataset.side).toBe('sheet')
    expect(scrim.hidden).toBe(false)
    card.animations = [{ playState: 'running' }]
    t.hide(false)
    expect(scrim.hidden).toBe(true)
    expect(drawn(scrim)).toBe(true)
    card.fire('animationend')
    expect(drawn(scrim)).toBe(false)
    expect(drawn(card)).toBe(false)
  })

  it('stops drawing the card when its close is cancelled instead of ending', () => {
    const t = make(1360)
    t.show('bond', CARD, el(word))
    card.animations = [{ playState: 'running' }]
    t.hide(false)
    vi.advanceTimersByTime(10_000)
    expect(drawn(card)).toBe(true)
    card.fire('animationcancel')
    expect(drawn(card)).toBe(false)
    expect(card.listeners.get('animationcancel')).toEqual([])
  })

  it('in Still (no animation runs) the card and the scrim go at once', () => {
    const t = make(390)
    t.show('bond', CARD, el(word))
    card.animations = []
    t.hide(false)
    expect(drawn(card)).toBe(false)
    expect(drawn(scrim)).toBe(false)
    expect(card.inert).toBe(false)
  })

  it('a card that opens during a close replaces it in the same call', () => {
    const t = make(1360)
    t.show('bond', CARD, el(word))
    card.animations = [{ playState: 'running' }]
    t.hide(false)
    t.show('bond', CARD, el(word))
    expect(t.open()?.id).toBe('bond')
    expect(card.hidden).toBe(false)
    expect(card.inert).toBe(false)
    expect(card.classList.contains('is-out')).toBe(false)
    expect(card.classList.contains('is-in')).toBe(true)
    // the old close's listeners are gone, so the open card is not closed later
    card.fire('animationend')
    card.fire('animationcancel')
    expect(card.hidden).toBe(false)
  })
})

describe('where a card with no word sits', () => {
  it('opened with no word on the page: no tip, centered in the root', () => {
    const t = make(1360)
    t.show('bond', CARD, null)
    expect(card.dataset.tip).toBe('none')
    expect(card.style.top).toBe(`${(800 - 300) / 2}px`)
  })
  it('opened by code while its word is on the page: the tip points at the word', () => {
    const t = make(1360)
    panel.words = [word]
    t.show('bond', CARD, null)
    expect(card.dataset.tip).toBeUndefined()
    expect(card.styleProps['--tip']).toBeDefined()
  })
  it('a card that had no word loses the none mark when it opens from a word', () => {
    const t = make(1360)
    t.show('bond', CARD, null)
    t.show('bond', CARD, el(word))
    expect(card.dataset.tip).toBeUndefined()
  })
})

describe('kit.css for the term card', () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src/kit/kit.css'), 'utf8')
  const rule = (sel: string) => {
    const at = css.indexOf(`${sel} {`)
    expect(at, `no rule ${sel}`).toBeGreaterThanOrEqual(0)
    return css.slice(at, css.indexOf('}', at))
  }
  // kit.css writes the token values out (Lewis rules read no --t-* or --ease-* variable, kit-motion.test.ts)
  const s = (ms: number) => `${ms / 1000}s`
  const { t, ease } = motion
  it('closes on the motion tokens: deflate over t.fade beside, the sheet and the scrim over t.quick, all on fall', () => {
    expect(rule('.kit .mb-termcard.is-out')).toContain(`animation: mb-deflate ${s(t.fade)} ${ease.fall} both; pointer-events: none;`)
    expect(rule(".kit .mb-termcard[data-side='sheet'].is-out")).toContain(`animation: mb-sheet-out ${s(t.quick)} ${ease.fall} both;`)
    expect(rule('.kit .mb-termscrim.is-out')).toContain(`animation: mb-dim-out ${s(t.quick)} ${ease.fall} both; pointer-events: none;`)
    // the scrim fades in over t.fade on ease (kit.css's --ease is ease.ease, kit-motion.test.ts)
    expect(rule('.kit .mb-termscrim')).toContain(`animation: mb-dim ${s(t.fade)} var(--ease) both`)
    expect(css).toContain(`--ease: ${ease.ease};`)
    expect(css).toMatch(/@keyframes mb-dim \{ from \{ opacity: 0; \} \}/)
    // each close has its own keyframes, so it starts its own clock instead of the entrance's ended one
    expect(css).toMatch(/@keyframes mb-dim-out \{ to \{ opacity: 0; \} \}/)
    expect(css).toMatch(/@keyframes mb-sheet-out \{ to \{ translate: 0 100%; \} \}/)
  })
  it('a hidden card or scrim stays drawn while its close plays', () => {
    expect(css).toMatch(/\.kit \.mb-termcard\[hidden\]\.is-out,\s*\.kit \.mb-termscrim\[hidden\]\.is-out \{ display: block !important; \}/)
  })
  it('Still stops the card and the scrim', () => {
    expect(css).toMatch(/\.kit\.fx-still \.mb-termcard,\s*\.kit\.fx-still \.mb-termscrim \{ animation: none !important; \}/)
  })
  it('a card with no word has no tip and scales from its center', () => {
    expect(css).toContain(".kit .mb-termcard[data-side='beside']:not([data-tip='none'])::after {")
    expect(css).toMatch(/\.kit \.mb-termcard\[data-tip='none'\]\.is-in,\s*\.kit \.mb-termcard\[data-tip='none'\]\.is-out \{ transform-origin: 50% 50%; \}/)
  })
  it('on a phone the close button and the related-term buttons are 44 px tall', () => {
    expect(rule(".kit .mb-termcard[data-side='sheet'] .mb-termcard-x")).toContain('height: 44px')
    expect(rule(".kit .mb-termcard[data-side='sheet'] .mb-term-go")).toContain('min-height: 44px')
  })
})
