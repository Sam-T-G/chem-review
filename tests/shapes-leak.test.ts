// No wrong-answer card names the answer of a part that is still open on its screen (M-0026). The
// shapes quiz: every row of the shape table, every question kind, every wrong pick and every try,
// with the card as the panel shows it. The exercises: every electron geometry card for every
// molecule, wrong pick and try. The answer patterns are the ones scripts/check-shapes.mjs uses (a
// name, a tetrahedron counting as tetrahedral, or a number of degrees), built from a table written
// by hand from OpenStax Chemistry 2e, section 7.6. The student's own pick may be named only for the
// part it was picked for: a pick that is wrong there can be the answer of another open part (linear
// on row 2,3 is the molecular geometry).
import { describe, expect, it } from 'vitest'
import type { Geometry } from '../src/chem/vsepr'
import { coachText } from '../src/modules/lewis/guide'
import { NO_ANGLE, sheetOf, type PartId } from '../src/modules/lewis/exercise/sheet'
import * as EW from '../src/modules/lewis/exercise/words'
import { KINDS, ROW_KEYS, TRIES, choicesFor, rowOf, type Ask, type Kind, type RowKey } from '../src/modules/lewis/shapes/deck'
import { feedbackFor, heldBack } from '../src/modules/lewis/shapes/words'
import { ALL } from './exercise-pool'
import { PLANTED } from './fixtures/planted-shapes-leak'

// bonded,lonePairs: electron geometry, molecular geometry, bond angle (as in scripts/check-shapes.mjs)
const TABLE: Record<RowKey, [string, string, string]> = {
  '2,0': ['linear', 'linear', '180°'],
  '3,0': ['trigonal planar', 'trigonal planar', '120°'],
  '2,1': ['trigonal planar', 'bent', 'less than 120°'],
  '4,0': ['tetrahedral', 'tetrahedral', '109.5°'],
  '3,1': ['tetrahedral', 'trigonal pyramidal', 'less than 109.5°'],
  '2,2': ['tetrahedral', 'bent', 'less than 109.5°'],
  '5,0': ['trigonal bipyramidal', 'trigonal bipyramidal', '90° and 120°'],
  '4,1': ['trigonal bipyramidal', 'seesaw', 'less than 90° and less than 120°'],
  '3,2': ['trigonal bipyramidal', 'T-shaped', 'less than 90°'],
  '2,3': ['trigonal bipyramidal', 'linear', '180°'],
  '6,0': ['octahedral', 'octahedral', '90°'],
  '5,1': ['octahedral', 'square pyramidal', 'less than 90°'],
  '4,2': ['octahedral', 'square planar', '90°'],
}
const answerOf = (ask: Ask, key: RowKey) => TABLE[key]![ask === 'electron' ? 0 : ask === 'molecular' ? 1 : 2]
/** What on screen would give an answer away: the name, or a number of degrees in the angle (check-shapes.mjs `answerRe`). */
function answerRe(ask: Ask, a: string): RegExp {
  if (ask === 'angle') return new RegExp(`(?<![\\d.])(?:${(a.match(/\d+(?:\.\d+)?°/g) ?? []).map((n) => n.replace('.', '\\.')).join('|')})`)
  const stem = a.endsWith('al') ? `${a.slice(0, -2)}(?:al|on)?` : a
  return new RegExp(`(?<![\\p{L}-])${stem}(?!\\p{L})`, 'iu')
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** The card's text with the student's own pick taken out. */
const withoutPick = (text: string, pick: string) => text.split(pick).join(' ').split(cap(pick)).join(' ')

interface Open {
  ask: Ask
  /** True for the part the card answers: the student's own pick may be named there. */
  own: boolean
}
interface Shown {
  /** The row key, or the exercise molecule's id. */
  id: string
  where: string
  pick: string
  text: string
  open: Open[]
  /** The card's own answer, given on the exercises' last try. With no lone pairs it is the molecular
   *  geometry's name too, which tests/exercise-words.test.ts lets through as the same word. */
  given?: string
}

/** Every wrong-answer card of the shapes quiz, as the panel shows it, with the parts still open beside it. */
function quizCards(): Shown[] {
  const out: Shown[] = []
  for (const key of ROW_KEYS) {
    const row = rowOf(key)
    const who = (kind: Kind) => (kind === 'electron' || kind === 'molecular' ? 'xenon' : 'the middle atom')
    for (const kind of KINDS) {
      const asks: Ask[] = kind === 'counts' ? ['electron', 'molecular'] : [kind as Ask]
      asks.forEach((ask, i) => {
        for (const pick of choicesFor(ask, row).filter((c) => c !== answerOf(ask, key))) {
          for (let tries = 1; tries <= TRIES; tries++) {
            const where = `${key} ${kind} ${ask} "${pick}" try ${tries}`
            if (kind !== 'counts') {
              // one part: on the last try the question is finished and nothing is open
              if (tries < TRIES) out.push({ id: key, where, pick, text: feedbackFor(ask, row, who(kind), pick, tries, kind).text, open: [{ ask, own: true }] })
              continue
            }
            if (i === 0) {
              const s = feedbackFor(ask, row, who(kind), pick, tries, kind)
              // the electron part's card: before the last try both parts are open; after it the card
              // stays above the molecular part with its answer held back (`heldBack`, part.ts)
              if (tries < TRIES) out.push({ id: key, where, pick, text: s.text, open: [{ ask: 'electron', own: true }, { ask: 'molecular', own: false }] })
              else out.push({ id: key, where, pick, text: coachText(heldBack(s.coach!)), open: [{ ask: 'electron', own: true }, { ask: 'molecular', own: false }] })
              continue
            }
            // the molecular part, after the electron part was right or was missed and held back
            if (tries >= TRIES) continue
            for (const held of [false, true]) {
              const text = feedbackFor(ask, row, who(kind), pick, tries, kind, held).text
              out.push({ id: key, where: `${where}${held ? ' held' : ''}`, pick, text, open: [{ ask: 'molecular', own: true }, ...(held ? [{ ask: 'electron' as Ask, own: false }] : [])] })
            }
          }
        }
      })
    }
  }
  return out
}

const leaks = (cards: Shown[], answer: (ask: Ask) => string | null) =>
  cards.flatMap((c) =>
    c.open
      .filter((o) => {
        const a = answer(o.ask)
        const text = c.given ? withoutPick(c.text, c.given) : c.text
        return a !== null && answerRe(o.ask, a).test(o.own ? withoutPick(text, c.pick) : text)
      })
      .map((o) => `${c.where} names the open ${o.ask} answer: ${c.text}`),
  )

describe('the shapes quiz: no card names an open answer (M-0026)', () => {
  const cards = quizCards()
  it('sweeps every row, question kind, wrong pick and try', () => {
    expect(cards.length).toBeGreaterThan(400)
    for (const key of ROW_KEYS) expect(cards.some((c) => c.where.startsWith(`${key} counts electron`)), key).toBe(true)
  })
  it('no card names the answer of a part still open on its screen', () => {
    const found = cards.flatMap((c) => leaks([c], (ask) => answerOf(ask, c.id)))
    expect(found).toEqual([])
  })
})

/** The parts that can be answered before the electron geometry card shows: none, the structure, every other. */
const KNOWNS: EW.Known[] = [new Set(), new Set<PartId>(['valence', 'structure', 'resonance']), new Set<PartId>(['valence', 'structure', 'resonance', 'mg', 'angle', 'bonds', 'net'])]
const GEOMETRIES: Geometry[] = ['linear', 'trigonal planar', 'tetrahedral', 'trigonal bipyramidal', 'octahedral']

/** Every electron geometry card of the exercises, with each molecule's answers (molecule, wrong pick, try, known). */
function exerciseCards(): { cards: Shown[]; answers: Map<string, Record<Ask, string | null>> } {
  const cards: Shown[] = []
  const answers = new Map<string, Record<Ask, string | null>>()
  for (const p of ALL) {
    const sh = sheetOf(p)
    answers.set(p.id, { electron: sh.info.geometry, molecular: sh.info.shape, angle: sh.angle === NO_ANGLE ? null : sh.angle })
    for (const known of KNOWNS) {
      for (const pick of GEOMETRIES.filter((g) => g !== sh.info.geometry)) {
        // the third try gives the electron geometry and finishes the part
        for (let tries = 1; tries <= 3; tries++) {
          const open: Open[] = [...(tries < 3 ? [{ ask: 'electron' as Ask, own: true }] : []), ...(known.has('mg') ? [] : [{ ask: 'molecular' as Ask, own: false }]), ...(known.has('angle') ? [] : [{ ask: 'angle' as Ask, own: false }])]
          cards.push({ id: p.id, where: `${p.id} [${[...known].join(' ')}] eg "${pick}" try ${tries}`, pick, text: coachText(EW.geometryCoach(sh, pick, tries, known)), open, ...(tries === 3 ? { given: sh.info.geometry } : {}) })
        }
      }
    }
  }
  return { cards, answers }
}

describe('the exercises: no electron geometry card names an open answer (M-0026)', () => {
  const { cards, answers } = exerciseCards()
  it('sweeps every molecule, wrong pick and try', () => {
    expect(cards.length).toBeGreaterThan(300)
    expect(cards.some((c) => c.id === 'ICl2-')).toBe(true)
  })
  it('no card names the answer of a part still open beside it', () => {
    const found = cards.flatMap((c) => leaks([c], (ask) => answers.get(c.id)![ask]))
    expect(found).toEqual([])
  })
})

describe('planted faults (tests/fixtures/planted-shapes-leak.ts): the sweep catches each', () => {
  const quiz = quizCards()
  const ex = exerciseCards()
  for (const f of PLANTED) {
    it(`${f.kind}${f.missed ? ' (known miss, pinned)' : ''}`, () => {
      const pool = f.sweep === 'quiz' ? quiz : ex.cards
      const real = pool.find((c) => c.where === f.where)
      expect(real, `no swept card at ${f.where}`).toBeDefined()
      const answer = (ask: Ask) => (f.sweep === 'quiz' ? answerOf(ask, real!.id as RowKey) : ex.answers.get(real!.id)![ask])
      const found = leaks([{ ...real!, text: f.text }], answer)
      // a known miss stays pinned as passing, so a detector that learns the kind flips this test
      if (f.missed) expect(found, f.missed).toEqual([])
      else expect(found.length, `${f.source}: ${f.text}`).toBeGreaterThan(0)
    })
  }
})
