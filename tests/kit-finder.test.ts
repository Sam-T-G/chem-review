// The kit's term finder (src/kit/terms.ts) against the Lewis module's own finder before K2 moved it.
// kit-finder.fixture.json.gz was recorded on lead/mo-hooks 2081867, before the move: every distinct
// sentence that tests/guide.test.ts, tests/shapes-words.test.ts and tests/exercise-words.test.ts collect
// (8501 sentences), cut by the old termPieces() with each plain list the panel can pass. Each spans list
// holds [start, length, term] for the term pieces only; the plain text between them is one piece.
// Plan: platform.md §13 W3. Team design, reviewed by learning and lewis.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

import { describe, expect, it } from 'vitest'

import { createRich, makeTermFinder } from '../src/kit/terms'
import { termPieces, type TermId } from '../src/modules/lewis/guide'

interface Fixture {
  recordedFrom: string
  plains: string[][]
  sentences: [string, ...[number, number, string][][]][]
}
const fixture = JSON.parse(gunzipSync(readFileSync(new URL('./kit-finder.fixture.json.gz', import.meta.url))).toString('utf8')) as Fixture

/** The pieces a spans list stands for. */
function piecesOf(text: string, spans: [number, number, string][]): { text: string; term: string | null }[] {
  const out: { text: string; term: string | null }[] = []
  let at = 0
  for (const [start, length, term] of spans) {
    if (start > at) out.push({ text: text.slice(at, start), term: null })
    out.push({ text: text.slice(start, start + length), term })
    at = start + length
  }
  if (at < text.length) out.push({ text: text.slice(at), term: null })
  return out
}

describe('the term finder after the move', () => {
  it('holds the sentences recorded before the move', () => {
    expect(fixture.recordedFrom).toBe('2081867')
    expect(fixture.sentences.length).toBeGreaterThan(8000)
    expect(fixture.plains.length).toBe(3)
  })
  it('cuts every Lewis sentence into the same pieces as before, with each plain list', () => {
    let terms = 0
    for (const [text, ...lists] of fixture.sentences) {
      lists.forEach((spans, i) => {
        terms += spans.length
        expect(termPieces(text, fixture.plains[i] as TermId[]), `${i}: ${text}`).toEqual(piecesOf(text, spans))
      })
    }
    // the recording found terms (a fixture of plain text only would prove nothing)
    expect(terms).toBeGreaterThan(5000)
  })
})

describe('the kit finder on its own', () => {
  const finder = makeTermFinder<'pair' | 'lone-pair' | 'bond'>(
    [
      { id: 'lone-pair', match: 'lone pairs?' },
      { id: 'pair', match: 'pairs?' },
      { id: 'bond', match: 'bonds?' },
    ],
    (id, words) => id === 'bond' && words !== words.toLowerCase(),
  )
  it('takes the entry listed first where two match at one place', () => {
    expect(finder.pieces('two lone pairs and a pair')).toEqual([
      { text: 'two ', term: null },
      { text: 'lone pairs', term: 'lone-pair' },
      { text: ' and a ', term: null },
      { text: 'pair', term: 'pair' },
    ])
  })
  it('needs the words to stand alone', () => {
    expect(finder.pieces('repairs')).toEqual([{ text: 'repairs', term: null }])
  })
  it('leaves a skipped match and a plain term as plain text, joined to the text around it', () => {
    expect(finder.pieces('Bond the pair', ['pair'])).toEqual([{ text: 'Bond the pair', term: null }])
  })
})

describe('rich() from the kit', () => {
  const finder = makeTermFinder<'pair'>([{ id: 'pair', match: 'pairs?' }])
  const rich = createRich(finder)
  it('makes the first use of a term on a screen a button, numbered from the start of the screen', () => {
    rich.screen([])
    expect(rich('a pair & a pair')).toBe(
      'a <button type="button" class="mb-term" data-term="pair" data-key="term-0" aria-haspopup="dialog" aria-expanded="false" title="What this word means">pair</button> &amp; a pair',
    )
    rich.screen([])
    expect(rich('pairs')).toContain('data-key="term-0"')
  })
  it('keeps a separate list for a card, and leaves plain terms plain', () => {
    rich.screen([])
    const seen = new Set<string>()
    rich('a pair')
    expect(rich('a pair', seen)).toContain('data-key="term-1"')
    rich.screen(['pair'])
    expect(rich('a pair')).toBe('a pair')
  })
})
