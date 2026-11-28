// The MO module's words (plan platform.md §9.1 `tests/mo-words.test.ts` row), W4a part: the signatures of
// src/modules/mo/words.ts, every row through voiceProblems() and copy.md's list (MO-PLAN §6.5), and the notation
// rule (DS §2.2, §7.5: indices and charges are <sub>/<sup> markup, never Unicode superscripts). The coach-card
// half (every card for every idea id of wrong-ideas.md, cards true per species, no card naming the next answer)
// comes with coach.ts in W4b (M-GUIDED).
import { describe, expect, it } from 'vitest'

import * as words from '../src/modules/mo/words'
import { HELD, html, lessonTitle, markup, NEEDS_REVIEW, OWN_WORDS, plural, slotsOf, stub, text, WORDS, type WordId } from '../src/modules/mo/words'
import { LESSON_IDS } from '../src/modules/mo/flow'
import { voiceProblems } from './helpers'

const ids = Object.keys(WORDS) as WordId[]
/** A row's words with its {slots} taken out: a slot name is not copy. */
const bare = (id: string) => (WORDS[id] ?? '').replace(/\{[^}]*\}/g, ' ')
/** Labels (buttons, pills, tabs) are not body copy for the "next" rule (copy.md no-ref). */
const isLabel = (id: string) => /\.(btn|pill|tab|foot)(\.|$)|\.next-phone$/.test(id)

describe('words.ts signatures (frozen at W4a)', () => {
  it('exports the frozen functions with their arity', () => {
    const arity = { text: 2, html: 2, markup: 1, plural: 3, slotsOf: 1, lessonTitle: 1, stub: 1 } as const
    for (const [name, n] of Object.entries(arity)) {
      const f = (words as Record<string, unknown>)[name]
      expect(typeof f, name).toBe('function')
      // parameters with defaults do not count toward length
      expect((f as (...a: unknown[]) => unknown).length, name).toBeLessThanOrEqual(n)
    }
  })
  it('has the reviewed draft: 750 and more rows, ids in the w.* grammar', () => {
    expect(ids.length).toBeGreaterThan(750)
    for (const id of ids) expect(id).toMatch(/^w\.[a-z0-9.-]+$/i)
  })
  it('text fills every slot and throws on a missing one', () => {
    for (const id of ids) {
      const slots = Object.fromEntries(slotsOf(id).map((s) => [s, 'x']))
      expect(() => text(id, slots), id).not.toThrow()
      if (slotsOf(id).length) expect(() => text(id), id).toThrow(/needs/)
    }
    expect(() => text('w.nope' as WordId)).toThrow(/no row/)
  })
  it('a held row gives its stub and is not in WORDS', () => {
    for (const id of Object.keys(HELD)) {
      expect(WORDS[id], id).toBeUndefined()
      expect(text(id as WordId)).toBe(stub(id))
    }
  })
  it('the rows written in the fix round: no "(s)", the {electrons} slot, and every one waiting on learning (review w4a M3)', () => {
    expect(Object.keys(OWN_WORDS).sort()).toEqual([...NEEDS_REVIEW].sort())
    expect(text('w.aria.pi', { spoken: 'pi 2p', 'left / right': 'left', electrons: plural(1, 'electron') })).toBe('pi 2p left orbital, 1 electron')
    expect(text('w.g3.aria.add', { 'orb spoken': 'sigma 2s', electrons: plural(2, 'electron'), m: 3, n: 8 })).toBe('sigma 2s, 2 electrons. 3 of 8 placed.')
    for (const id of ['w.g3.aria.add', 'w.g3.aria.remove', 'w.aria.pi', 'w.shape3d.howto']) expect(HELD, id).not.toHaveProperty(id)
  })
  it('every lesson has a title', () => {
    for (const id of LESSON_IDS) expect(lessonTitle(id).length, id).toBeGreaterThan(2)
    expect(lessonTitle('L0')).toBe('Ready check')
  })
  it('plural writes the count with its noun', () => {
    expect(plural(1, 'electron')).toBe('1 electron')
    expect(plural(2, 'electron')).toBe('2 electrons')
    expect(plural(0, 'electron')).toBe('0 electrons')
  })
})

describe('notation (DS §2.2, §7.5)', () => {
  it('markup writes indices and charges as tags', () => {
    expect(markup('O2^+')).toBe('O<sub>2</sub><sup>+</sup>')
    expect(markup('N2^2−')).toBe('N<sub>2</sub><sup>2−</sup>')
    expect(markup('(σ2s)^2')).toBe('(σ2s)<sup>2</sup>')
    expect(markup('1s^2 2s^2 2p^4')).toBe('1s<sup>2</sup> 2s<sup>2</sup> 2p<sup>4</sup>')
    expect(markup('He2 and Ne2')).toBe('He<sub>2</sub> and Ne<sub>2</sub>')
    expect(markup('a < b')).toBe('a &lt; b')
  })
  it('no row holds a Unicode superscript or subscript, or a Latin-1 ¹ ² ³', () => {
    for (const id of ids) expect(WORDS[id], id).not.toMatch(/[⁰-₟¹²³]/)
  })
  it('html of every row stays free of them too', () => {
    for (const id of ids) expect(html(id, Object.fromEntries(slotsOf(id).map((s) => [s, '2']))), id).not.toMatch(/[⁰-₟]/)
  })
})

describe('the wording scan (prose-voice; copy.md list, MO-PLAN §6.5)', () => {
  it('voiceProblems() finds nothing', () => {
    const bad = ids.map((id) => [id, voiceProblems(bare(id))] as const).filter(([, p]) => p.length)
    expect(bad).toEqual([])
  })
  it('no "species", "tally", "axis", "as before", "later", or "(s)"', () => {
    const bad = ids.filter((id) => /\b(species|tally|axis|as before|later)\b|\(s\)/i.test(bare(id)))
    expect(bad).toEqual([])
  })
  it('no "next" in body copy (labels may say Next)', () => {
    expect(ids.filter((id) => !isLabel(id) && /\bnext\b/i.test(bare(id)))).toEqual([])
  })
  it('no abbreviations BO, B · A, Para, Dia', () => {
    expect(ids.filter((id) => /\bBO\b|B · A|\bPara\b|\bDia\b/.test(bare(id)))).toEqual([])
  })
  it('no "Hund\'s rule" while DECISIONS Q28 is open, and no "gap" outside L1', () => {
    expect(ids.filter((id) => /Hund/i.test(bare(id)))).toEqual([])
    expect(ids.filter((id) => !/^w\.(l1|f1-)/.test(id) && /\bgap\b/i.test(bare(id)))).toEqual([])
  })
  it('no "the line" in G6', () => {
    expect(ids.filter((id) => /^w\.(g6|worked\.g6)/.test(id) && /\bthe line\b/i.test(bare(id)))).toEqual([])
  })
  it('no em dash inside a sentence', () => {
    expect(ids.filter((id) => /—/.test(WORDS[id]!))).toEqual([])
  })
})
