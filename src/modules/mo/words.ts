// Every sentence of the MO guided steps, the foundations screens, the board, free build and the lesson map
// (MO1, MD5): the reviewed draft in plan/words/words-draft.md ("plan/words/ is READY", BUILD-LOG 2026-11-27),
// kept row for row in words-found.ts, words-steps.ts and words-nav.ts by the draft's ids, with these functions on
// top. Pure. Practice and quiz strings go in practice/words.ts (W5); coach cards in coach.ts and term cards in
// terms.ts (W4b).
// W4a (2026-11-27): the signatures below are frozen. A row the wording scan (tests/mo-words.test.ts) would fail
// sits in HELD with its draft and the reason, and `text()` gives a stub for it until learning rewords it.
import { LESSONS, type LessonId } from './flow'
import { FOUNDATION_COACH, FOUNDATION_EXTRA, FOUNDATION_OWN, FOUNDATION_REWORDED, FOUNDATION_WORDS } from './words-found'
import { NAV_WORDS } from './words-nav'
import { STEP_WORDS } from './words-steps'

/**
 * Rows written in W4a's fix round (review w4a M3, minor 15), not in the reviewed draft. First wording, following
 * prose-voice; each waits on learning's review (MO-PLAN §6.5 copy review). The three aria rows replace the draft's
 * "{k} electron(s)" with `{electrons}`, which the caller fills with plural(k, 'electron') (copy review W-11); the
 * other slot names are the draft's.
 */
export const OWN_WORDS = {
  'w.g3.aria.add': '{orb spoken}, {electrons}. {m} of {n} placed.',
  'w.g3.aria.remove': '{orb spoken}, {electrons}. {m} of {n} placed.',
  'w.aria.pi': '{spoken} {left / right} orbital, {electrons}',
  'w.shape3d.howto': "Tap a level's name, for example {lvl}, to see its shape in 3D.",
  'w.mo.aria.board': 'Diagram',
  'w.mo.aria.checks': 'Checks',
  'w.mo.aria.panel': 'Steps',
  // M-GUIDED (W4b): the five rows W4a held (words-draft.md's text failed the scan), in learning's replacement lines
  // (review w4b-mguided-learning m7, m8); w.g5.pred.paired ships as first worded.
  // the Lewis card opens from L6, so this row does not name the Lewis structure (M-TERMS sweep §4.5)
  'w.g5.pred.paired': "Your prediction: every electron on O2's MO diagram is paired.",
  'w.g6.howto.worked': "Tap the lowest orbital with electrons that the configuration doesn't list yet.",
  'w.worked.g6.2': "Tap the lowest orbital with electrons that the configuration doesn't list yet.",
  'w.map.aria.afterlesson': 'Lesson {N} finished. The Start button now opens Lesson {N2}: {title}.',
  'w.map.aria.afterprobe': 'Lessons {N} to {N2} finished. The Start button now opens Lesson {N3}: {title}.',
  // M-GUIDED: panel rows the draft has no line for (first wording, learning review)
  'w.g47.check.counts-btn': 'Check my counts',
  'w.g5-1.faded.btn': 'Check my counts',
  'w.g3.check.btn': 'Check my diagram',
  'w.lesson.done': 'Lesson {N} finished: {title}.',
  'w.lesson.done.btn': 'Back to the lessons',
  'w.lesson.start': 'Start',
  // learning review r2 m1: the refresher's why, the reviewer's line ({step} is the lesson's step rail name)
  'w.refresher.why': 'One from Lesson {N}: your first try at {step} was wrong on 2 of your last 3 molecules.',
  // M-GUIDED design fix round 1 (first wording, learning review)
  'w.g7.rail': 'Compare',
  'w.g1b.right.p1-neutral': 'Each {X} atom brings {v}, so {S} has {n} electrons, all from the 1s orbitals.',
  'w.pr-lewis.aria': 'Lewis structure of O2: a double bond between the two oxygen atoms, and 2 lone pairs on each oxygen.',
  'w.g7-1.aria.up': 'Move {S} up',
  'w.g7-1.aria.down': 'Move {S} down',
  'w.g7-1.aria.moved': '{S} is now number {i} of {n}.',
  'w.g7-1.aria.card.masked': '{S}, bond order not worked out yet',
  // M-DIAG r1 (MO1): the app-given toast's list pieces (steps-g1-g3.md §5.4), joined lowest first
  'w.g3.given.both': 'both {lvl} orbitals',
  'w.g3.given.each': 'one electron in each {lvl} orbital',
  'w.g3.given.one': 'one electron in the {left / right} {lvl} orbital',
  'w.g3.given.full-one': 'the {left / right} {lvl} orbital',
  'w.list.pair': '{a} and {b}',
  'w.list.more': '{a}, {b}',
} as const
/** The rows learning still has to review (all of OWN_WORDS). */
export const NEEDS_REVIEW: readonly (keyof typeof OWN_WORDS)[] = Object.keys(OWN_WORDS) as (keyof typeof OWN_WORDS)[]

/** The draft's text by id, and the rows written here. */
export const WORDS: Readonly<Record<string, string>> = { ...FOUNDATION_WORDS, ...FOUNDATION_EXTRA, ...FOUNDATION_COACH, ...FOUNDATION_REWORDED, ...FOUNDATION_OWN, ...STEP_WORDS, ...NAV_WORDS, ...OWN_WORDS }

/** Draft rows held back from the screen, each with the reason. W4b rewords them with learning as reviewer. */
export const HELD = {} as const satisfies Record<string, { draft: string; why: string }>
/** The five rows W4a held, with their draft and why, now worded in OWN_WORDS (M-GUIDED, W4b; learning reviews). */
export const REWORDED = {
  'w.g5.pred.paired': { draft: 'Your prediction: O2\'s MO diagram has every electron paired, like the Lewis structure.', why: 'voiceProblems() bans \'like\'' },
  'w.g6.howto.worked': { draft: 'Tap the orbital that goes next in the configuration.', why: 'copy.md no-ref list: \'next\' in body copy' },
  'w.worked.g6.2': { draft: 'Tap the orbital that goes next in the configuration.', why: 'copy.md no-ref list: \'next\' in body copy' },
  'w.map.aria.afterlesson': { draft: 'Lesson {N} finished. Up next: Lesson {N2}, {title}.', why: 'copy.md no-ref list: \'next\' in body copy' },
  'w.map.aria.afterprobe': { draft: 'Lessons {N} to {N2} finished. Up next: Lesson {N3}, {title}.', why: 'copy.md no-ref list: \'next\' in body copy' },
} as const satisfies Record<string, { draft: string; why: string }>

export type WordId = keyof typeof FOUNDATION_WORDS | keyof typeof FOUNDATION_EXTRA | keyof typeof FOUNDATION_COACH | keyof typeof FOUNDATION_REWORDED | keyof typeof FOUNDATION_OWN | keyof typeof STEP_WORDS | keyof typeof NAV_WORDS | keyof typeof OWN_WORDS | keyof typeof HELD
/** Slot values by the text inside the braces: `{ S: 'O2^+', 'left / right': 'left' }`. */
export type Slots = Readonly<Record<string, string | number>>

/** The slot names a row asks for, in order of first use. */
export function slotsOf(id: WordId): string[] {
  const t = WORDS[id] ?? ''
  return [...new Set([...t.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]!))]
}

/** The stub a held row shows until it is reworded: its id in brackets, so a check can find it. */
export const stub = (id: string): string => `[${id}]`

/**
 * One row's text with its slots filled, in the draft's notation (^ for charges and counts). Throws on an
 * unknown id or a slot left empty, so a test finds a missing value before a student does.
 */
export function text(id: WordId, slots: Slots = {}): string {
  if (id in HELD) return stub(id)
  const t = WORDS[id]
  if (t === undefined) throw new Error(`words: no row ${id}`)
  return t.replace(/\{([^}]+)\}/g, (_, name: string) => {
    const v = slots[name]
    if (v === undefined) throw new Error(`words: ${id} needs {${name}}`)
    return String(v)
  })
}

const ELEMENT_INDEX = /\b(He|Li|Be|Ne|H|B|C|N|O|F)(\d+)/g
const CHARGE = /\^(\d*[+−-]|\d+)/g

/** Markup for the draft's notation (DS §2.2): a digit after an element symbol becomes `<sub>`, a `^` mark `<sup>`.
 *  Text is escaped first. No Unicode superscripts or subscripts are ever written. */
export function markup(plain: string): string {
  const escaped = plain.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  return escaped.replace(ELEMENT_INDEX, '$1<sub>$2</sub>').replace(CHARGE, (_, v: string) => `<sup>${v.replace('-', '−')}</sup>`)
}

/** `text()` as markup for the panel. */
export function html(id: WordId, slots: Slots = {}): string {
  return markup(text(id, slots))
}

/** A count with its noun, so no "(s)" reaches the screen (copy.md W-11): plural(1, 'electron') is "1 electron". */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

/** The lesson's title as the map and the rail show it: the draft's row for L0, the ladder's title (flow.ts) for the rest. */
export function lessonTitle(id: LessonId): string {
  return id === 'L0' ? text('w.l0.title') : LESSONS[id].title
}
