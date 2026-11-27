// The home screen's cards (team shell): the shell browser check's card list matches the open cards in the
// registry, and the MO card's picture, next line and button word follow its saved ids (MO plan platform.md §4,
// C-practice terms-and-nav.md §9.2). Named so the shell's filter does not also run MO's term card tests.
import { describe, expect, it } from 'vitest'

import { MO_LESSONS } from '../src/modules/mo/contract'
import { ALL_MODULES, MODULES, type ModuleInfo } from '../src/modules/registry'
import { CARDS, WAITING } from '../scripts/lib/cards.mjs'

interface Row {
  id: string
  route: string
  handle: string
}

describe("the shell check's card list", () => {
  const open = MODULES.map((m) => m.id)
  const closed = ALL_MODULES.filter((m) => !open.includes(m.id)).map((m) => m.id)

  it('has a row in CARDS for every open card, and no row for a card that is not open', () => {
    expect((CARDS as Row[]).map((c) => c.id).sort()).toEqual([...open].sort())
  })

  it('keeps every built card that is not open in WAITING, so opening it means moving its row', () => {
    expect((WAITING as Row[]).map((c) => c.id).sort()).toEqual([...closed].sort())
  })

  it("gives each row the card's route and the test handle its module sets", () => {
    for (const c of [...CARDS, ...WAITING] as Row[]) {
      const m = ALL_MODULES.find((x) => x.id === c.id)!
      expect(c.route, c.id).toBe(m.route)
      expect(['__mb', '__mo'], c.id).toContain(c.handle)
    }
  })
})

/** The wording rules every line a student reads follows (DOC7 in docs/AGENTS.md, and Sam's voice rules). */
function voiceProblems(line: string): string[] {
  const out: string[] = []
  if (/[—–]/.test(line)) out.push('a dash inside a sentence')
  if (/ {2}|^\s|\s$/.test(line)) out.push('extra spaces')
  if (/\[TBD/.test(line)) out.push('a [TBD] mark')
  if (/\b(seamless|comprehensive|robust|leverage|delve|showcase|elevate|unlock|simply|just|wants?|likes?|think of|imagine|journey|let's)\b/i.test(line)) out.push('a banned word')
  if (/\bnot only\b|\bnot just\b|\bmore than\b|\bless about\b/i.test(line)) out.push('a literary turn')
  if (/[⁰-₟¹²³]/.test(line)) out.push('a superscript or subscript character')
  if (/\b(it|this|that)\b/i.test(line)) out.push('a pronoun where the part should be named')
  return out
}

describe('the MO card', () => {
  const mo = ALL_MODULES.find((m) => m.id === 'mo') as Required<ModuleInfo>
  const EMPTY: string[] = []
  const TO_L3 = ['L0', 'L1', 'L2', 'L3', 'L2:h2', 'L3:h2']
  const EVERY = MO_LESSONS.map((l) => l.id)

  it('is built and stays closed', () => {
    expect(mo).toBeDefined()
    expect(MODULES.some((m) => m.id === 'mo')).toBe(false)
  })

  it('shows no levels until lesson 2 is finished, empty levels until lesson 3 is, then H2 filled', () => {
    expect(mo.mark(EMPTY)).toBe('mo-bank')
    expect(mo.mark(['L0', 'L1'])).toBe('mo-bank')
    expect(mo.mark(['L0', 'L1', 'L2'])).toBe('mo-bars')
    expect(mo.mark(TO_L3)).toBe('mo-filled')
    expect(mo.mark(EVERY)).toBe('mo-filled')
    // a species finished inside lesson 3 is not lesson 3 known
    expect(mo.mark(['L2', 'L3:h2'])).toBe('mo-bars')
  })

  it('counts lessons 1 to 14 and leaves out the ready check', () => {
    expect(mo.problems).toBe(14)
    expect(mo.finished(EMPTY)).toBe(0)
    expect(mo.finished(['L0'])).toBe(0)
    expect(mo.finished(TO_L3)).toBe(3)
    expect(mo.finished(EVERY)).toBe(14)
    expect(mo.finished(['L4:he2-p1', 'x:o2-p2', 'q:o2', 'X1'])).toBe(0)
  })

  it('names the lowest-numbered lesson that is not finished', () => {
    expect(mo.next(EMPTY)).toBe('Start with the ready check: valence electrons and orbital boxes for H to Ne.')
    expect(mo.next(['L0'])).toBe('Next: Lesson 1, In phase or out of phase')
    expect(mo.next(TO_L3)).toBe('Next: Lesson 4, Bond order')
    expect(mo.next(['L0', 'L1', 'L2', 'L3', 'L5'])).toBe('Next: Lesson 4, Bond order')
    expect(mo.next(EVERY)).toBeNull()
  })

  it('says Start on a first visit and Continue after', () => {
    expect(mo.action(EMPTY)).toBe('Start')
    expect(mo.action(['L0'])).toBe('Continue')
    expect(mo.action(EVERY)).toBe('Continue')
  })

  it('every line the card can show follows the wording rules', () => {
    const lines = new Set<string>()
    for (const ids of [EMPTY, ['L0', 'L1'], TO_L3, EVERY, ...EVERY.map((_, i) => EVERY.slice(0, i))]) {
      const next = mo.next(ids)
      if (next) lines.add(next)
      lines.add(mo.action(ids))
    }
    lines.add(mo.title)
    lines.add(mo.summary)
    expect(lines.size).toBeGreaterThan(14)
    for (const line of lines) expect(voiceProblems(line), line).toEqual([])
  })
})

describe('a Lewis card', () => {
  it('keeps its look: water, every saved id counted, no next line, the button says Open', () => {
    for (const m of MODULES) {
      expect(m.mark, m.id).toBeUndefined()
      expect(m.finished, m.id).toBeUndefined()
      expect(m.next, m.id).toBeUndefined()
      expect(m.action, m.id).toBeUndefined()
    }
  })
})
