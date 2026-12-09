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
  // w.home.next.first and w.home.next.all (MO plan words-draft.md part C)
  const READY = 'Start with the ready check: valence electrons and orbital boxes for H to Ne.'
  const ALL_DONE = 'All 14 lessons finished. Practice has every molecule and ion now.'

  // opened at W6 (2026-12-09, OVERNIGHT F6 and D8: after the whole-module reviews' fix rounds); it was "stays closed"
  it('is built and open on the home screen', () => {
    expect(mo).toBeDefined()
    expect(MODULES.some((m) => m.id === 'mo')).toBe(true)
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
    expect(mo.next(EMPTY)).toBe(READY)
    expect(mo.next(['L0'])).toBe('Next: Lesson 1, In phase or out of phase')
    expect(mo.next(TO_L3)).toBe('Next: Lesson 4, Bond order')
    expect(mo.next(['L0', 'L1', 'L2', 'L3', 'L5'])).toBe('Next: Lesson 4, Bond order')
    expect(mo.next(EVERY)).toBe(ALL_DONE)
  })

  // OQ-C-01 (MO plan PM-2026-11-27-words.md): the ready check never blocks, so its line shows only on a true
  // first visit, when no lesson id is saved at all.
  it('shows the ready check line only while no lesson id is saved', () => {
    expect(mo.next(EMPTY)).toBe(READY)
    // ids that are not lesson ids leave the student on a first visit
    expect(mo.next(['x:o2-p2', 'q:o2'])).toBe(READY)
  })

  it('names the lowest unfinished of lessons 1 to 14 once any lesson id is saved, even with no ready check', () => {
    expect(mo.next(['L3'])).toBe('Next: Lesson 1, In phase or out of phase')
    expect(mo.next(['L0', 'L1'])).toBe('Next: Lesson 2, The 1s diagram')
    expect(mo.next(['L1', 'L2', 'L3', 'L4'])).toBe('Next: Lesson 5, Unpaired electrons')
    // a species finished inside a lesson is a lesson id saved, and that lesson is not finished
    expect(mo.next(['L3:h2'])).toBe('Next: Lesson 1, In phase or out of phase')
    for (const ids of [['L3'], ['L0', 'L1'], ['L3:h2'], EVERY.filter((id) => id !== 'L0').slice(0, 5)]) {
      expect(mo.next(ids), ids.join(',')).not.toBe(READY)
    }
  })

  it('says every lesson is finished once lessons 1 to 14 are, with or without the ready check', () => {
    const L1_TO_L14 = EVERY.filter((id) => id !== 'L0')
    expect(L1_TO_L14).toHaveLength(14)
    expect(mo.next(L1_TO_L14)).toBe(ALL_DONE)
    expect(mo.next(EVERY)).toBe(ALL_DONE)
    expect(mo.action(L1_TO_L14)).toBe('Continue')
  })

  it('says Start on a first visit and Continue after', () => {
    expect(mo.action(EMPTY)).toBe('Start')
    expect(mo.action(['L0'])).toBe('Continue')
    expect(mo.action(EVERY)).toBe('Continue')
  })

  // M-MAP (W5), BUILD-LOG follow-ups of the moNext fix: the lesson id test reads MO_LESSONS, and the button says
  // what the line says (Start beside the ready check line, Continue beside a "Next:" line)
  it('M-MAP: only the ids of MO_LESSONS are lesson ids', () => {
    for (const ids of [['L15'], ['L99:o2-p1'], ['L'], ['L01'], ['l3'], ['X1']]) {
      expect(mo.next(ids), ids.join(',')).toBe(READY)
      expect(mo.action(ids), ids.join(',')).toBe('Start')
    }
    expect(mo.next(['L14:o2'])).toBe('Next: Lesson 1, In phase or out of phase')
  })
  it('M-MAP: the button says Start beside the ready check line and Continue beside a Next line', () => {
    const cases = [EMPTY, ['x:o2-p2'], ['q:o2', 'xm:n2'], ['xs:c2'], ['L0'], ['L3:h2'], TO_L3, EVERY]
    for (const ids of cases) expect(mo.action(ids), ids.join(',')).toBe(mo.next(ids) === READY ? 'Start' : 'Continue')
    expect(mo.action(['x:o2-p2', 'q:o2'])).toBe('Start')
  })

  it('every line the card can show follows the wording rules', () => {
    const lines = new Set<string>()
    for (const ids of [EMPTY, ['L0', 'L1'], ['L3'], TO_L3, EVERY, ...EVERY.map((_, i) => EVERY.slice(0, i))]) {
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
    // the Lewis cards only: the MO card, open since W6, has its own picture, count, next line and button word (above)
    const lewis = MODULES.filter((m) => m.id !== 'mo')
    expect(lewis.map((m) => m.id)).toEqual(['lewis', 'shapes', 'exercises'])
    for (const m of lewis) {
      expect(m.mark, m.id).toBeUndefined()
      expect(m.finished, m.id).toBeUndefined()
      expect(m.next, m.id).toBeUndefined()
      expect(m.action, m.id).toBeUndefined()
    }
  })
})
