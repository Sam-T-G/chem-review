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
// M-EXTRAS: the extra lessons' rows (first wording, for learning's review)
import { EXTRAS_WORDS } from './words-extras'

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
  // W6-E (code review 8): with SHOW_3D off a level's name opens a flat picture; the 3D wording is w.shape3d.howto.3d
  'w.shape3d.howto': "Tap an orbital's name, for example {lvl}, to see a picture of its shape.",
  'w.mo.aria.board': 'Diagram',
  'w.mo.aria.checks': 'Checks',
  'w.mo.aria.panel': 'Steps',
  // M-GUIDED (W4b): the five rows W4a held (words-draft.md's text failed the scan), in learning's replacement lines
  // (review w4b-mguided-learning m7, m8); w.g5.pred.paired ships as first worded.
  // the Lewis card opens from L6, so this row does not name the Lewis structure (M-TERMS sweep §4.5)
  'w.g5.pred.paired': "Your prediction: every electron on O2's MO diagram is paired.",
  'w.g6.howto.worked': "Tap the lowest orbital with electrons that the configuration doesn't list yet.",
  'w.worked.g6.2': "Tap the lowest orbital with electrons that the configuration doesn't list yet.",
  'w.map.aria.afterlesson': 'Lesson {N} finished. The Start button now opens Lesson {N2}, {title}.',
  'w.map.aria.afterprobe': 'Lessons {N} to {N2} finished. The Start button now opens Lesson {N3}, {title}.',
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
  // DEMO-FIX review: a 2+ ion's G3c prompt (O2 2+, C2 2+, F2 2+), the add2 row's pattern
  'w.g3c.prompt.remove2': '{S} has 2 fewer electrons than {P}. Take them off {P}\'s diagram.',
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
  // M-MAP (W5), fix round 1: learning's rows as given (w5-mmap-learning B3, B4, M1, M2, M3, m1; lead ruling 7). One
  // end line per lesson (L4's is words-nav's w.nav.end.line), the ready check's, the probe lines, the Practice again
  // reason, the ready check's map announcement and the ready check's Start name.
  'w.map.end.ready': 'Ready check finished: you counted valence electrons, picked out p orbitals and filled orbital boxes for atoms.',
  'w.l1.end': 'Lesson 1 finished: you told bonding from antibonding on 4 pictures in a row.',
  'w.l2.end': 'Lesson 2 finished: on the 1s diagram you labeled σ1s and σ*1s, tapped the bonding orbital and counted the molecular orbitals.',
  'w.l3.end': 'Lesson 3 finished: you filled the 1s diagram for {S list}.',
  'w.l5.end': 'Lesson 5 finished: you counted the unpaired electrons in {S list} and called each one paramagnetic or diamagnetic.',
  'w.l6.end': "Lesson 6 finished: you found which p orbital pairs make σ, which make π, and which don't combine.",
  'w.l7.end': 'Lesson 7 finished: you filled the period 2 diagram and found the bond order of {S list}.',
  'w.l8.end': 'Lesson 8 finished: you filled {S list} and counted their unpaired electrons.',
  'w.l9.end': 'Lesson 9 finished: you picked the right diagram for {S list}.',
  'w.l10.end': "Lesson 10 finished: you found O2's 2 unpaired electrons, which its Lewis structure doesn't show.",
  'w.l11.end': 'Lesson 11 finished: you wrote the MO configuration of {S list}.',
  'w.l12.end': 'Lesson 12 finished: you added or took away an electron for {S list} and found how the bond order changed.',
  'w.l13.end': 'Lesson 13 finished: you put each series in order of bond order and used it to compare their bonds.',
  'w.map.probe.intro': "The check starts with the ready check, then asks questions from Lessons 1 to 13 with no examples and no hints. A question counts only when your first try is right. The first one you miss ends the check, and you start at the first lesson the check didn't finish.",
  // MF5 (lead 2026-11-29): the stop line names the lesson the student starts at
  'w.map.probe.stop': 'Your first try at {step} was wrong, so the check stopped there. The check marked Lessons {N} to {N2} finished. You start at Lesson {N3}, {title}.',
  'w.map.probe.stop.one': 'Your first try at {step} was wrong, so the check stopped there. The check marked Lesson {N} finished. You start at Lesson {N3}, {title}.',
  'w.map.probe.stop.none': 'Your first try at {step} was wrong, so the check stopped there. You start at Lesson {N3}, {title}.',
  'w.map.probe.step.picture': 'a phase picture',
  'w.map.probe.step.l2': 'a 1s diagram question',
  'w.map.probe.step.pair': 'a p orbital pair',
  'w.map.probe.step.count': 'a count of orbitals',
  'w.map.probe.step.hold': "the Be2 question",
  'w.map.probe.step.agree': 'an agree or disagree question',
  'w.map.probe.step.g3c': 'adding or taking away an electron',
  'w.map.probe.step.g7': 'ranking a series',
  'w.map.again.why': 'Your first try at {step} was wrong on 2 of your last 3 molecules, and on the extra Lesson {N} one after that. Get 2 right in a row on your own to finish it again.',
  'w.map.aria.afterready': 'Ready check finished. The Start button now opens Lesson 1, In phase or out of phase.',
  'w.map.btn.start.ready': 'Start the ready check',
  // M-MAP fix round 1 (design minor): what a screen reader hears for each H10 pair (first wording, for learning)
  // W6-C (W6-L25): the lessons name the sticks by bond order, never "bond lines"
  'w.map.lu.bonded': '{S}: bond order {BO}',
  'w.map.lu.unpaired': '{S}: bond order {BO}, {unpaired}',
  'w.map.lu.apart': '{S}: no bond',
  'w.map.phases.done': 'All 3 phases done',
  // M-PLAYFIX (M-0039): G5.1's how-to line after a wrong Check
  'w.g5-1.howto.fix': 'Change your marks: tap an electron to mark it or unmark it. Then tap "{btn}" again.',
  // ---- M-RIGHT (Sam 2026-11-30: every right answer gets a line saying why it's right): the right lines of the asks
  // that had none. Each says how the answer is built, never praise; first wording, learning reviews. Asks whose
  // reviewed "answer" row already says how it is built reuse that row (ui/panel.ts rightWhy, foundations/panel.ts).
  // (short: on a phone the line and G4.2's counters share the panel under the pinned head)
  'w.right.g4-1.bond': "{orb} has no star, so it's bonding and goes in Bonding electrons.",
  'w.right.g4-1.anti': "{orb} has a star, so it's antibonding and goes in Antibonding electrons.",
  'w.right.g4-2': '{S} has {bonding}, in {bond}, and {antibonding}, in {anti}.',
  'w.right.g4-2.none': '{S} has {bonding}, in {bond}, and 0 antibonding electrons.',
  'w.right.g5-1.levels': "Filling {S}'s {electrons} from the lowest level up puts {list}.",
  'w.right.g3c.rm': '{orb} is the highest level of {P} that has electrons, so the electron comes off {orb}.',
  'w.right.g3c.add': '{orb} is the lowest level of {P} with room, so the new electron goes in {orb}.',
  'w.right.f0-3i.along': "That p orbital's two lobes lie on the line between the nuclei, so it points at the other nucleus.",
  'w.right.f0-3i.across': 'Those two p orbitals cross the line between the nuclei at a right angle, so neither one points at the other nucleus.',
  'w.right.f1-6.bonding': "σ1s comes from the two 1s waves with the same sign, so it's the bonding orbital.",
  'w.right.f1-6.anti': "σ*1s comes from the two 1s waves with opposite signs, so it's the antibonding orbital.",
  'w.right.f1-6.node': 'In σ*1s the two waves cancel halfway between the nuclei, so σ*1s has the node.',
  'w.right.f1-6.density': 'In σ1s the two waves add between the nuclei, so σ1s has more electron density there.',
  'w.right.f1-i.anti-q1': 'The two 1s orbitals have opposite signs, so together they make an antibonding orbital.',
  'w.right.l6.count-atom': 'Each atom has three 2p orbitals: one along x, one along y and one along z.',
  'w.right.l6.count-six': 'The six 2p orbitals combine in 3 pairs, and each pair makes 2 molecular orbitals, so they make 6 molecular orbitals.',
  // G3 with one electron (H2^+): the reviewed row reads "All 1 of ..." there (design gate r1)
  'w.right.g3.p1-one': "{S}'s 1 electron goes in σ1s, the lowest level.",
  'w.right.f2-2.q1': 'In σ*1s one wave has its sign flipped, so the two waves cancel halfway between the nuclei and leave a node.',
  'w.right.f2-l.s': 'σ1s is the bonding orbital, so it sits lower in energy than the 1s orbitals.',
  'w.right.f2-l.ss': 'σ*1s is the antibonding orbital, so it sits higher in energy than the 1s orbitals.',
  // (each says only what its own count is built from, so the count asked after it stays open: review M-RIGHT r1 major 5)
  'w.right.f2-6.h2-b': 'In H2, σ1s is a bonding orbital, and it holds 2 electrons.',
  'w.right.f2-6.h2-a': 'In H2, σ*1s is the antibonding orbital, and it holds no electrons.',
  'w.right.f2-6.he2-b': 'In He2, σ1s is a bonding orbital, and it holds 2 electrons.',
  'w.right.f2-6.he2-a': 'In He2, σ*1s is the antibonding orbital, and it holds 2 electrons.',
  // ---- end M-RIGHT
  // M-FREE (W5): free build's own rows (first wording, for learning). The magnetism pieces fill w.free.mag's sentence
  // slot.
  'w.free.broken.one': 'This diagram has 1 electron in {orb} while {orb2} has room.',
  'w.free.mag.sigma': '{orb} holds 1 electron',
  'w.free.mag.pi1': 'One {lvl} orbital holds 1 electron',
  'w.free.mag.pi2': 'The two {lvl} orbitals hold 1 electron each',
  'w.free.mag.one': '{sentence}, so {S} has 1 unpaired electron and is paramagnetic.',
  'w.free.mag.sr': 'Magnetism: {paramagnetic / diamagnetic}, with {unpaired electrons} on the diagram',
  'w.free.howto.pick': 'Tap an element to build the MO diagram of a molecule made of two of its atoms.',
  'w.free.howto.charge': 'Tap + beside Charge to take an electron away, or − to add one.',
  'w.free.charge': 'Charge',
  'w.free.aria.minus': 'Lower the charge by 1',
  'w.free.aria.plus': 'Raise the charge by 1',
  'w.free.aria.picker': 'Elements',
  'w.free.aria.locked': '{Xc}, opens after Lesson {L}',
  'w.free.config': 'MO configuration: {config}',
  'w.free.back': 'Lesson map',
  // M-FREE fix round 1 (reviews w5-mfree-design and w5-mfree-code; lead rulings 1 to 9): the lock lines in the comma
  // form (§10.1 R3X-11) for any element or species; the count with its noun (code minor 4); the order line once, with
  // its range (code minor 6) and on the what-if order; the tally with a singular for one σ orbital (code minor 5); the
  // spoken Bond order chip with its nouns (code minor 3); the what-if magnetism; the phone picker's Change element.
  'w.free.locked.el': '{Xc} opens in free build after Lesson {L}, {title}.',
  'w.free.locked.sp': '{S} opens in free build after Lesson {L}, {title}.',
  'w.free.total': 'Each {X} atom brings {v} valence electrons, so {S} has {v} + {v} = {total}.',
  'w.free.total.ion': 'Each {X} atom brings {v} valence electrons, and the {q} charge {adds / takes away} {k}, so {S} has {total}.',
  'w.free.order.mixed': '{S} uses the diagram with π2p below σ2p, the one for Li2 through N2 and their ions.',
  'w.free.order.o': '{S} uses the diagram with σ2p below π2p, the one for O2 through Ne2 and their ions.',
  'w.free.order.whatif': 'With σ2p and π2p swapped, this diagram puts {shown}. {S} really uses the one with {real}.',
  'w.free.bo.part': 'the {kind} orbitals {list} hold {electrons}',
  'w.free.bo.part.one': 'the {kind} orbital {orb} holds {electrons}',
  'w.free.bo.sum': '{bonding part} and {antibonding part}. Bond order = ½ × ({B} − {A}) = {BO}.',
  'w.free.bo.sum.none-anti': '{bonding part}, and no electrons are in antibonding orbitals. Bond order = ½ × ({B} − 0) = {BO}.',
  'w.free.bo.sr': 'Bond order {BO}: {bonding electrons} in bonding orbitals, {antibonding electrons} in antibonding orbitals',
  // M-FREE fix round 2: one name for the switch ("Swap σ2p and π2p"), so the swapped board's lines say "swapped" (code
  // r2 n7), and every reading of a swapped board is marked as what the species would have there (gate r2 NM1)
  'w.free.mag.swapped': 'On the swapped diagram, {S} would have {unpaired electrons} and would be {paramagnetic / diamagnetic}.',
  'w.free.swapped': 'On the swapped diagram, {sentence}',
  'w.free.config.swapped': 'On the swapped diagram, the MO configuration would be {config}.',
  'w.free.tile.swapped': 'Swapped: {order}',
  // the desktop count tile on H2+ and Li2+ (code r2 n5; w.g1b.ledger reads "1 valence electrons")
  'w.free.tile.count.one': '1 valence electron',
  // the line under the list in the lock lines' comma form (gate r2 m1; w.nav.build.more reads "Lesson 10: Oxygen: ...")
  'w.free.more': 'More molecules and ions open after Lesson {N}, {title}.',
  'w.free.change': 'Change element',
  // the draft's count rows read "brings 1 valence electrons" on hydrogen and lithium
  'w.free.count.v1': 'Each {X} atom brings 1 valence electron, so {S} has 1 + 1 = 2 valence electrons.',
  'w.free.count.ion.v1': 'Each {X} atom brings 1 valence electron, and the {q} charge {adds / takes away} {k}, so {S} has {total}.',
  // ---- W6-E (code review 7): the one-electron forms. text() uses a row's .one twin when its {n} is 1 (H2^+ and Li2^+)
  'w.g1b.pop.one': '1 valence electron',
  'w.g1b.ledger.one': '1 valence electron',
  'w.g1b.ledger-phone.one': '1 electron',
  'w.g1b.right.cation.one': 'Each {X} atom brings {v}, and the {q} charge takes {k} away, so {S} has 1 valence electron.',
  'w.g1b.right.p1-ion.one': 'Each {X} atom brings {v}, and the {q} charge {adds k more / takes k away}, so {S} has 1 electron on the 1s diagram.',
  'w.g2.right.small.one': "{S} has 1 valence electron, so the order of the 2p levels doesn't change its fill.",
  'w.g3.prompt.one': "Put {S}'s 1 valence electron on its diagram. Each short line is one molecular orbital.",
  'w.g3.filled.one': "{S}'s 1 valence electron is already on its diagram.",
  'w.g3.right.one': "{S}'s 1 valence electron is on its diagram, in the lowest level.",
  'w.board.empty-bank.one': 'The 1 electron is already on the diagram.',
  'w.check.sr.placed.one': 'The 1 electron is on the diagram.',
  'w.check.filled-sr.one': 'The 1 electron is placed, in the lowest level.',
  'w.check.filled-sr.early.one': 'The 1 electron is placed, in the lowest level.',
  'w.g3c.toast.extra.one': '{S} has 1 valence electron, and it is already on the diagram. Undo puts the last one back.',
  'w.g6.right.one': "{config} lists {S}'s 1 valence electron, in the lowest level.",
  'w.g6.right.p1.one': "{config} lists {S}'s 1 electron, in the lowest level.",
  'w.pr-lewis.warm.lead.one': '1 would mean 1 electron sits alone in this Lewis structure.',
  'w.xc.pi.pi-other.what.one': "Ozone doesn't have 1 π electron.",
  // a hydrogen atom has one electron (the draft's H note on w.g2.right.p1)
  'w.g2.right.p1.h': "{S} uses the 1s diagram. Hydrogen's electron is in 1s, so {S}'s diagram is built from the two atoms' 1s orbitals.",
  // the 3D wording of the two ways into the shape card, for when SHOW_3D turns on (orbital3d/AGENTS.md 3D0)
  'w.f1-p.btn.3d.3d': 'See it in 3D',
  'w.shape3d.howto.3d': "Tap an orbital's name, for example {lvl}, to see its shape in 3D.",
  // ---- end W6-E
} as const
/** The rows learning still has to review (all of OWN_WORDS). */
export const NEEDS_REVIEW: readonly (keyof typeof OWN_WORDS)[] = Object.keys(OWN_WORDS) as (keyof typeof OWN_WORDS)[]

/** The draft's text by id, and the rows written here. */
export const WORDS: Readonly<Record<string, string>> = { ...FOUNDATION_WORDS, ...FOUNDATION_EXTRA, ...FOUNDATION_COACH, ...FOUNDATION_REWORDED, ...FOUNDATION_OWN, ...STEP_WORDS, ...NAV_WORDS, ...OWN_WORDS, ...EXTRAS_WORDS }

/** Draft rows held back from the screen, each with the reason. W4b rewords them with learning as reviewer. */
export const HELD = {} as const satisfies Record<string, { draft: string; why: string }>
/** The five rows W4a held, with their draft and why, now worded in OWN_WORDS (M-GUIDED, W4b; learning reviews). */
export const REWORDED = {
  'w.g5.pred.paired': { draft: 'Your prediction: O2\'s MO diagram has every electron paired, like the Lewis structure.', why: 'voiceProblems() bans \'like\'' },
  'w.g6.howto.worked': { draft: 'Tap the orbital that goes next in the configuration.', why: 'copy.md no-ref list: \'next\' in body copy' },
  'w.worked.g6.2': { draft: 'Tap the orbital that goes next in the configuration.', why: 'copy.md no-ref list: \'next\' in body copy' },
} as const satisfies Record<string, { draft: string; why: string }>

export type WordId = keyof typeof FOUNDATION_WORDS | keyof typeof FOUNDATION_EXTRA | keyof typeof FOUNDATION_COACH | keyof typeof FOUNDATION_REWORDED | keyof typeof FOUNDATION_OWN | keyof typeof STEP_WORDS | keyof typeof NAV_WORDS | keyof typeof OWN_WORDS | keyof typeof EXTRAS_WORDS | keyof typeof HELD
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
  // W6-E (code review 7): a count of 1 takes the row's .one twin, so no "1 electrons" reaches the screen
  const one = `${id}.one`
  const t = slots.n !== undefined && Number(slots.n) === 1 && WORDS[one] !== undefined ? WORDS[one] : WORDS[id]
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
