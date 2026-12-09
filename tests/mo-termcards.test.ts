// The MO key-term cards (plan platform.md §9.1 `tests/mo-termcards.test.ts`; terms-and-nav.md §8; words/terms-draft.md).
// Sam's rule (learning-apps): a card opens on every screen where its term appears and never gives away what that
// screen asks. So nothing here is a hand-picked sentence list: the sweep runs every body sentence of words.ts on every
// screen it can stand on (lesson x pool entry x sub-step, foundations screens, items and predictions), through the
// module's own finder with the screen's plain list, and every card that can open on each screen is checked against
// what that screen asks, by reading the card's own words: the molecules, ions and atoms it names (their counts, bond
// orders and unpaired counts come from the hand key tests/mo-pool.ts, never from the code under test), and every
// bond order, unpaired count and configuration it states. "Different" is checked against what the question tests:
// another molecule with the same electron count, or the same diagram, gives the same answer (terms-and-nav.md §2.1).
import { describe, expect, it } from 'vitest'

import { parseMoKey, moId, type MoAtom } from '../src/chem/mo'
import { initialState, type State } from '../src/modules/mo/actions'
import { LESSON_IDS, LESSONS, L0_SETS, SUB_STEPS, type LessonId, type Phase, type SubStep } from '../src/modules/mo/flow'
import {
  CARD_HELD,
  cardFor,
  heldTerms,
  holdTable,
  makeRich,
  moFinder,
  MO_TERM_CARDS,
  MO_TERM_ENTRIES,
  MO_TERMS,
  plainTerms,
  termCard,
  termPicture,
  type MoTermId,
} from '../src/modules/mo/terms'
import { WORDS } from '../src/modules/mo/words'
import { setProbeStatus } from '../src/modules/mo/map/status'
import { voiceProblems } from './helpers'
import { MO_WORKED, type MoWorked } from './mo-pool'

const IDS = Object.keys(MO_TERMS) as MoTermId[]
/** A list that must be empty, with its first entries in the failure message. */
const expectNone = (bad: readonly unknown[]) => expect(bad.length, bad.slice(0, 12).map(String).join('\n')).toBe(0)
const lessonIndex = (l: LessonId) => LESSON_IDS.indexOf(l)

// ---------------------------------------------------------------------------------------------
// hand facts (never from the code under test)

/** The hand key by moKey. */
const KEY: Record<string, MoWorked> = Object.fromEntries(MO_WORKED.map((r) => [r.key, r]))
const fact = (key: string) => {
  const r = KEY[key]
  if (!r) throw new Error(`no hand row for ${key}`)
  return r
}
/** Valence electrons of each atom by its name in a sentence (OS 6.4 table for period 3; hand typed). */
const ATOM_NAMES: Record<string, { el: string; valence: number }> = {
  hydrogen: { el: 'H', valence: 1 },
  helium: { el: 'He', valence: 2 },
  lithium: { el: 'Li', valence: 1 },
  beryllium: { el: 'Be', valence: 2 },
  boron: { el: 'B', valence: 3 },
  carbon: { el: 'C', valence: 4 },
  nitrogen: { el: 'N', valence: 5 },
  oxygen: { el: 'O', valence: 6 },
  fluorine: { el: 'F', valence: 7 },
  neon: { el: 'Ne', valence: 8 },
  sodium: { el: 'Na', valence: 1 },
  magnesium: { el: 'Mg', valence: 2 },
  aluminum: { el: 'Al', valence: 3 },
  silicon: { el: 'Si', valence: 4 },
  phosphorus: { el: 'P', valence: 5 },
  chlorine: { el: 'Cl', valence: 7 },
  argon: { el: 'Ar', valence: 8 },
}
const VALENCE_OF_EL: Record<string, number> = Object.fromEntries(Object.values(ATOM_NAMES).map((a) => [a.el, a.valence]))

/** The molecules and ions a card's words name, as moKeys: "O2^2+", "He2^+", "H2". HCl is not in scope. */
function speciesIn(text: string): string[] {
  const out: string[] = []
  for (const m of text.matchAll(/(?<![A-Za-z])(He|Li|Be|Ne|H|B|C|N|O|F)2(?:\^(\d?)([+−-]))?(?![A-Za-z\d])/g)) {
    const [, el = '', n = '', sign = ''] = m
    const q = sign ? (sign === '+' ? 1 : -1) * Number(n || 1) : 0
    out.push(`${el.toLowerCase()}2${q ? `-${q > 0 ? 'p' : 'm'}${Math.abs(q)}` : ''}`)
  }
  return [...new Set(out)]
}
/** The atoms a card's words name ("a boron atom", "Sodium's", "phosphorus atoms"). */
function atomsIn(text: string): string[] {
  const out: string[] = []
  for (const name of Object.keys(ATOM_NAMES)) if (new RegExp(`\\b${name}\\b`, 'i').test(text)) out.push(ATOM_NAMES[name]!.el)
  return out
}
/** Every bond order a card states: "bond order ½", "Bond order = ... = 3", "has bond order 1". */
function bondOrdersIn(text: string): number[] {
  const v = (s: string) => Number(s.replace('½', '.5').replace(/^\./, '0.'))
  const out: number[] = []
  for (const m of text.matchAll(/bond order (?:of |is )?(\d?½|\d+)(?![\d½])/gi)) out.push(v(m[1]!))
  for (const m of text.matchAll(/Bond order = [^.]*?= (\d?½|\d+)\.(?:\s|$)/g)) out.push(v(m[1]!))
  return out
}
/** Every count of unpaired electrons a card states. */
const unpairedIn = (text: string) => [...text.matchAll(/(\d+) unpaired/g)].map((m) => Number(m[1]))
/** Every electron count a card states for a whole molecule or ion: "has 3 electrons", "has 4 core electrons". */
const countsIn = (text: string) => [...text.matchAll(/\b(?:has|have) (\d+) (?:valence |core )?electrons/g)].map((m) => Number(m[1]))
/** The configuration terms a card writes: "(π2p)^4". */
const configTermsIn = (text: string) => [...text.matchAll(/\([σπ]\*?[12][sp]\)\^\d/g)].map((m) => m[0])

/** A hand row's configuration as the card notation writes it: (σ2s)^2(σ*2s)^2(π2p)^4. */
const SUP: Record<string, string> = { '¹': '1', '²': '2', '³': '3', '⁴': '4' }
const configOf = (key: string) => fact(key).config.replace(/[¹²³⁴]/g, (c) => `^${SUP[c]}`)

// ---------------------------------------------------------------------------------------------
// the screens: every place a sentence or a card can stand

type Ctx = {
  name: string
  state: State
  /** What is asked and still open on the screen, in hand terms. */
  open: Set<string>
  lesson: LessonId | null
  /** Species on screen, as moKeys. */
  species: string[]
  /** Atoms on screen or asked about. */
  atoms: string[]
}

const fresh = (): State => initialState('lessons', [], 'full')
const right = { tries: 1, right: true, answer: null, given: false }

function entrySpecies(entry: string): string[] {
  if (entry.startsWith('series:')) return entry.slice(7).split(',')
  if (entry.startsWith('item:')) return []
  return [entry]
}
const elementOf = (key: string) => {
  const p = parseMoKey(key)
  return p.ok ? p.s.atoms[0] : null
}

/** One guided screen: lesson, pool entry, phase and the shown sub-step; `answered` lists sub-steps already resolved. */
function guided(lesson: LessonId, entry: string, phase: Phase, step: SubStep | null, answered: SubStep[] = []): Ctx {
  const species = entrySpecies(entry)
  const answers: Record<string, typeof right> = {}
  for (const a of answered) answers[a] = right
  const state: State = {
    ...fresh(),
    lesson,
    set: 'main',
    entry,
    species: species[0] ?? null,
    member: entry.startsWith('series:') ? 0 : null,
    step,
    answers,
    ladder: { main: { phase, streak: { count: 0, on: [] }, coverage: [], known: false } },
  }
  const open = new Set<string>()
  if (step && !answered.includes(step)) open.add(step)
  return { name: `${lesson} ${phase} ${entry} ${step ?? '-'}${answered.length ? ` (done ${answered.join(',')})` : ''}`, state, open, lesson, species, atoms: [...new Set(species.map(elementOf).filter(Boolean) as string[])] }
}

/** The sub-steps a lesson shows. G2 'P' is filled in and asks nothing (I-10). */
const shown = (l: LessonId) => SUB_STEPS.filter((s) => LESSONS[l].steps[s] !== 'H')
const asks = (l: LessonId, s: SubStep) => LESSONS[l].steps[s] === 'N' || LESSONS[l].steps[s] === 'R'

/** Every guided screen: each lesson, each species or series entry in each phase, each shown sub-step open. */
function guidedScreens(): Ctx[] {
  const out: Ctx[] = []
  for (const l of LESSON_IDS) {
    const lesson = LESSONS[l]
    for (const phase of ['worked', 'faded', 'independent'] as const) {
      const entries = [...lesson.pools[phase], ...(phase === 'independent' ? lesson.pools.spiral : [])].filter((e) => !e.startsWith('item:'))
      for (const entry of entries)
        for (const step of shown(l)) {
          const before = shown(l).slice(0, shown(l).indexOf(step))
          out.push(guided(l, entry, phase, asks(l, step) ? step : null, before))
          // the same screen after its question is answered (the right line shows, the next question follows: M-0010)
          if (asks(l, step)) out.push(guided(l, entry, phase, step, [...before, step]))
        }
    }
  }
  return out
}

/** A foundations screen or a lesson item (L0, L1, L2, L6, L10), open or answered. */
function screenCtx(lesson: LessonId, screen: string | null, item: string | null, part: string | null, opts: { answered?: boolean; atoms?: string[]; species?: string[] } = {}): Ctx {
  const answers: Record<string, typeof right> = {}
  const key = item ? `item:${item}${part ? `:${part}` : ''}` : `screen:${screen}${part ? `:${part}` : ''}`
  // parts before the open one are answered
  if (part && /^\d$/.test(part)) for (let i = 1; i < Number(part); i++) answers[item ? `item:${item}:${i}` : `screen:${screen}:${i}`] = right
  if (part === 'Q2') answers[item ? `item:${item}:Q1` : `screen:${screen}:Q1`] = right
  if (opts.answered) answers[key] = right
  const state: State = { ...fresh(), lesson, set: 'main', entry: item ? `item:${item}` : null, screen, step: null, answers, ladder: { main: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known: false } } }
  const open = new Set<string>()
  if (!opts.answered) open.add(screen ? `screen:${screen}${part ? `:${part}` : ''}` : `item:${item}${part ? `:${part}` : ''}`)
  return { name: `${lesson} ${screen ?? item}${part ? ` part ${part}` : ''}${opts.answered ? ' (answered)' : ''}`, state, open, lesson, species: opts.species ?? [], atoms: opts.atoms ?? [] }
}

/** A prediction (I-13) on its species, before the pick is committed, and after. */
function predictionCtx(lesson: LessonId, entry: string, id: string, committed: boolean): Ctx {
  const c = guided(lesson, entry, 'faded', null)
  c.state = { ...c.state, predictions: { [id]: { pick: committed ? 'yes' : null, committed } } }
  if (!committed) c.open.add(`pred:${id}`)
  c.name = `${lesson} ${entry} prediction ${id}${committed ? ' (committed)' : ''}`
  return c
}

const L0_ATOMS = ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne']
function foundationScreens(): Ctx[] {
  const out: Ctx[] = []
  for (const answered of [false, true]) {
    for (const el of ['C', 'N', ...L0_ATOMS]) out.push(screenCtx('L0', el === 'C' ? 'F0-0' : el === 'N' ? 'F0-1' : 'F0-1i', `boxes-${el}`, null, { answered, atoms: [el] }))
    out.push(screenCtx('L0', 'F0-2', 'valence-O', null, { answered, atoms: ['O'] }))
    for (const el of L0_ATOMS) out.push(screenCtx('L0', 'F0-4', `valence-${el}`, null, { answered, atoms: [el] }))
    for (const part of ['Q1', 'Q2']) out.push(screenCtx('L0', 'F0-3', 'shapes-F0-3', part, { answered }))
    out.push(screenCtx('L0', 'F0-3i', 'shapes-F0-3i', null, { answered }))
    for (const s of ['F1-1', 'F1-3', 'F1-4']) out.push(screenCtx('L1', s, null, null, { answered }))
    for (const s of ['F1-2', 'F1-5']) for (const part of ['1', '2']) out.push(screenCtx('L1', s, null, part, { answered }))
    for (const part of ['1', '2', '3']) out.push(screenCtx('L1', 'F1-6', null, part, { answered }))
    for (const part of ['Q1', 'Q2']) out.push(screenCtx('L1', null, 'F1-I', part, { answered }))
    for (const part of ['1', '2']) out.push(screenCtx('L2', 'F2-1', null, part, { answered, species: ['h2'] }))
    for (const part of ['Q1', 'Q2']) out.push(screenCtx('L2', 'F2-2', null, part, { answered, species: ['h2'] }))
    out.push(screenCtx('L2', 'F2-3', null, null, { answered, species: ['h2'], atoms: ['H'] }))
    out.push(screenCtx('L2', 'F2-L', null, null, { answered, species: ['he2'] }))
    for (const item of ['label', 'tap-bonding', 'mo-count']) out.push(screenCtx('L2', null, item, null, { answered, species: ['h2'] }))
    out.push(screenCtx('L3', 'F2-4', null, null, { answered, species: ['h2'] }))
    for (const part of ['1', '2']) out.push(screenCtx('L3', 'F2-5', null, part, { answered, species: ['he2'] }))
    for (const part of ['1', '2']) out.push(screenCtx('L4', 'F2-6', 'F2-6', part, { answered, species: ['h2', 'he2'] }))
    for (const s of ['F1-P1', 'F1-P2', 'F1-P3']) out.push(screenCtx('L6', s, null, null, { answered, atoms: ['N'] }))
    for (const item of ['p-pair', 'p-count-atom', 'mo-count-six']) out.push(screenCtx('L6', null, item, null, { answered }))
    out.push(screenCtx('L7', null, 'hold-be2', null, { answered, species: ['be2'] }))
    out.push(screenCtx('L10', null, 'PR-O2-LEWIS', null, { answered, species: ['o2'] }))
    for (const item of ['agree-N2', 'agree-F2', 'agree-O2']) out.push(screenCtx('L10', null, item, null, { answered, species: [item.slice(6).toLowerCase() + ''] }))
  }
  return out
}

function predictionScreens(): Ctx[] {
  const out: Ctx[] = []
  for (const committed of [false, true]) {
    out.push(predictionCtx('L4', 'he2-p1', 'He2+-holds', committed))
    out.push(predictionCtx('L7', 'be2', 'Be2', committed))
    out.push(predictionCtx('L8', 'b2', 'B2', committed))
    out.push(predictionCtx('L10', 'o2', 'PR-O2-LEWIS', committed))
    out.push(predictionCtx('L12', 'o2-p1', 'PR-O2-PLUS', committed))
    out.push(predictionCtx('L12', 'n2-p1', 'PR-N2-PLUS', committed))
  }
  return out
}

/** Free build: nothing asked, a molecule on the board (MT1, MT2 only). */
function freeScreens(): Ctx[] {
  return MO_WORKED.filter((r) => r.id !== 'O2 4+').map((r) => {
    const state: State = { ...initialState('build', [], 'full'), species: r.key, entry: r.key }
    return { name: `free build ${r.key}`, state, open: new Set<string>(), lesson: null, species: [r.key], atoms: [r.atom] }
  })
}

const GUIDED = guidedScreens()
const FOUND = foundationScreens()
const PRED = predictionScreens()
const FREE = freeScreens()

/** Practice items (W5 wires them; the keys are the ones terms.ts reads): QT1 what a pair of orbitals makes, QT2 read a
 *  filled diagram's two counts (no G4.1 sort before it), QT8 part 2 the paramagnetic or diamagnetic pick, QT15 part 1
 *  "Is every electron in {S} paired?". Each on a few molecules and ions, open and answered. */
function practiceScreens(): Ctx[] {
  const out: Ctx[] = []
  const one = (item: string, part: string | null, key: string | null, answered: boolean): Ctx => {
    const answers: Record<string, typeof right> = {}
    if (part === '2') answers[`item:${item}:1`] = right
    if (answered) answers[part ? `item:${item}:${part}` : `item:${item}`] = right
    const state: State = { ...initialState('practice', LESSON_IDS.filter((x) => x.startsWith('L')), 'full'), entry: `item:${item}`, species: key, answers }
    const open = new Set<string>(answered ? [] : [`item:${item}${part ? `:${part}` : ''}`])
    return { name: `practice ${item}${part ? ` part ${part}` : ''} ${key ?? ''}${answered ? ' (answered)' : ''}`, state, open, lesson: null, species: key ? [key] : [], atoms: key ? [elementOf(key)!] : [] }
  }
  for (const answered of [false, true]) {
    out.push(one('QT1', null, null, answered))
    for (const key of ['h2-m1', 'he2', 'b2', 'n2', 'o2', 'f2-m1', 'c2-p2']) {
      out.push(one('QT2', null, key, answered))
      out.push(one('QT8', '2', key, answered))
      out.push(one('QT15', '1', key, answered))
      // QT6 and QT7: practice G2 (which diagram), review R2-m2
      out.push(one('QT6', null, key, answered))
      out.push(one('QT7', null, key, answered))
    }
  }
  return out
}
const PRACTICE = practiceScreens()
const ALL: Ctx[] = [...GUIDED, ...FOUND, ...PRED, ...FREE, ...PRACTICE]

// ---------------------------------------------------------------------------------------------
// what each screen asks, in hand terms

const L = (c: Ctx) => (c.lesson ? lessonIndex(c.lesson) : 99)
const isOpen = (c: Ctx, ...keys: string[]) => keys.some((k) => [...c.open].some((o) => o === k || o.startsWith(`${k}:`)))
/** Bond order is asked, or follows on the same species in this lesson (M-0010: G3 then G4). */
function boAsked(c: Ctx): boolean {
  if (isOpen(c, 'G4.1', 'G4.2', 'G4.3', 'G4.4', 'G3c.dir', 'G7.1', 'G7.2', 'pred:He2+-holds', 'pred:Be2', 'pred:PR-O2-PLUS', 'pred:PR-N2-PLUS', 'screen:F2-6', 'item:F2-6', 'item:hold-be2', 'screen:F2-5')) return true
  const step = c.state.step
  if (!c.lesson || !step || !c.open.size) return false
  const s = shown(c.lesson)
  return s.some((x) => x.startsWith('G4') && asks(c.lesson!, x)) && s.indexOf(step) < s.indexOf('G4.4' as SubStep) + 1 && step < 'G5'
}
function unpairedAsked(c: Ctx): boolean {
  if (isOpen(c, 'G5.1', 'G5.2', 'pred:B2', 'pred:PR-O2-LEWIS', 'item:PR-O2-LEWIS')) return true
  const step = c.state.step
  if (!c.lesson || !step || !c.open.size) return false
  return asks(c.lesson, 'G5.1') && step < 'G5.1'
}

// ---------------------------------------------------------------------------------------------
// the hold table (terms-and-nav.md §3, terms-draft.md "Hold-table additions", BUILD-LOG B4 and B5), hand typed

/** The hold table, row by row as terms-and-nav.md §3 states it (with its parts), then the rows terms-draft.md adds
 *  and the lead's rulings. Typed from the plan's table, not from terms.ts: each row is the plan row's open question
 *  and the cards it names in its "Cards held" column. */
const HOLD_ROWS: { row: string; open: string[]; held: MoTermId[]; when?: (c: Ctx) => boolean }[] = [
  { row: '§3 F0-0, F0-1, F0-1i build an atom\'s boxes', open: ['screen:F0-0', 'screen:F0-1', 'screen:F0-1i'], held: ['electron-config', 'orbital-diagram'] },
  { row: '§3 F0-3 Q1 pick the p orbital; F0-3i which p orbital', open: ['screen:F0-3', 'screen:F0-3i'], held: ['s-p'] },
  { row: '§3 F1-1, F1-2 predict a wave sum (F1-2 part 2)', open: ['screen:F1-1', 'screen:F1-2:2'], held: ['in-phase'] },
  { row: '§3 F1-4 density halfway, plus PM change 9', open: ['screen:F1-4'], held: ['density', 'bonding', 'in-phase'] },
  { row: '§3 F1-5 where density is zero', open: ['screen:F1-5'], held: ['antibonding'] },
  { row: '§3 F1-5 part 2: node', open: ['screen:F1-5:2'], held: ['node'] },
  { row: '§3 F1-6 part 1: molecular orbital', open: ['screen:F1-6:1'], held: ['molecular-orbital'] },
  { row: '§3 F1-6 part 3: bonding, antibonding', open: ['screen:F1-6:3'], held: ['bonding', 'antibonding'] },
  { row: '§3 F1-I bonding or antibonding', open: ['item:F1-I'], held: ['bonding', 'antibonding'] },
  { row: '§3 F1-I Q2: node', open: ['item:F1-I:Q2'], held: ['node'] },
  { row: '§3 F1-P1 to F1-P3, plus PM change 9', open: ['screen:F1-P1', 'screen:F1-P2', 'screen:F1-P3'], held: ['sigma', 'pi', 'node', 'overlap', 'in-phase', 'bonding', 'antibonding'] },
  { row: '§3 F2-1 place σ1s and σ*1s', open: ['screen:F2-1'], held: ['mo-diagram', 'energy-level'] },
  { row: '§3 F2-1 part 1: bonding', open: ['screen:F2-1:1'], held: ['bonding'] },
  // M-FOUND (lead 2026-11-28; learning round 3, R3-M2): antibonding stays held through part 1 too, until part 2 is answered
  { row: '§3 F2-1 part 2: antibonding', open: ['screen:F2-1:1', 'screen:F2-1:2'], held: ['antibonding'] },
  { row: '§3 F2-2 Q1: node, antibonding', open: ['screen:F2-2:Q1'], held: ['node', 'antibonding'] },
  { row: '§3 F2-L, F2-I label the 1s diagram', open: ['screen:F2-L', 'item:label', 'item:tap-bonding', 'item:mo-count'], held: ['bonding', 'antibonding', 'mo-diagram', 'energy-level'] },
  { row: '§3 F2-I how many MOs', open: ['item:mo-count'], held: ['molecular-orbital'] },
  { row: '§3 F2-6 what decides whether a molecule forms', open: ['screen:F2-6', 'item:F2-6'], held: ['bond-order', 'stability'] },
  { row: '§3 F2-6 part 2: bonding electrons', open: ['screen:F2-6:2', 'item:F2-6:2'], held: ['bonding-electrons'] },
  { row: '§3 G2 which diagram', open: ['G2'], held: ['sp-mixing', 'mo-config', 'same-count'] },
  { row: '§3 G3c direction, plus terms-draft PR-O2-PLUS row', open: ['G3c.dir'], held: ['stability', 'bond-order', 'bond-length', 'bond-energy'] },
  { row: '§3 G4.1 sort', open: ['G4.1'], held: ['bonding-electrons', 'label'] },
  { row: 'terms-draft t.stability "G4 (all) Held"', open: ['G4.1', 'G4.2', 'G4.3', 'G4.4'], held: ['stability'] },
  { row: '§3 L4 He2+ and L7 Be2 predictions', open: ['pred:He2+-holds', 'pred:Be2'], held: ['stability', 'bond-order'] },
  { row: '§3 L8 B2 prediction', open: ['pred:B2'], held: ['paired', 'degenerate', 'hund', 'paramagnetic', 'diamagnetic'] },
  { row: '§3 PR-O2-PLUS and its N2 twin, plus terms-draft', open: ['pred:PR-O2-PLUS', 'pred:PR-N2-PLUS'], held: ['stability', 'bond-order', 'bond-length', 'bond-energy'] },
  { row: '§3 L10 prediction', open: ['pred:PR-O2-LEWIS', 'item:PR-O2-LEWIS'], held: ['paramagnetic', 'diamagnetic'] },
  { row: 'lead ruling B5: G5.2 until committed', open: ['G5.2'], held: ['paramagnetic', 'diamagnetic'] },
  { row: 'lead ruling B4: any G7.2 part open', open: ['G7.2'], held: ['bond-length', 'bond-energy', 'stability'] },
  { row: 'terms-draft L6 p-count-atom', open: ['item:p-count-atom'], held: ['s-p'] },
  { row: 'terms-draft L6 mo-count-six', open: ['item:mo-count-six'], held: ['molecular-orbital'] },
  { row: 'terms-draft t.sp-mixing "every G2 (and QT6, QT7)" with §3 G2\'s cards (review R2-m2)', open: ['item:QT6', 'item:QT7'], held: ['sp-mixing', 'mo-config', 'same-count'] },
  { row: 'terms-draft L6 p-pair and QT1', open: ['item:p-pair', 'item:QT1'], held: ['sigma', 'pi', 'bonding', 'antibonding', 'in-phase'] },
  { row: 'review M3: QT2 is a sort with no G4.1 before it (as §3 G4.1)', open: ['item:QT2'], held: ['label', 'bonding-electrons'] },
  { row: 'lead ruling B5 extended: QT8 part 2', open: ['item:QT8:2'], held: ['paramagnetic', 'diamagnetic'] },
  { row: '§2.3 MT12: every p pair is in L6\'s pool', open: [], held: ['pi', 'overlap'], when: (c) => c.lesson === 'L6' },
]
function expectedHeld(c: Ctx): MoTermId[] {
  return [...new Set(HOLD_ROWS.filter((r) => (r.when ? r.when(c) : isOpen(c, ...r.open))).flatMap((r) => r.held))]
}

// ---------------------------------------------------------------------------------------------
// helpers on cards

type Card = NonNullable<ReturnType<typeof cardFor>>
const words = (c: Card) => [c.name, c.also ?? '', c.means, c.example, c.note ?? '', c.pictureLabel].join(' ')
/** What a card works: its example, its keep-in-mind line and its picture. The meaning is a definition and names no
 *  worked case, except the X-05 line of s-p mixing, which is a rule the course states (§2.3 rules apply to examples). */
const formulaOf = (key: string) => {
  const m = /^([a-z]+)2(?:-([pm])(\d))?$/.exec(key)!
  const el = m[1]![0]!.toUpperCase() + m[1]!.slice(1)
  return `${el}2${m[2] ? `^${m[3] === '1' ? '' : m[3]}${m[2] === 'p' ? '+' : '−'}` : ''}`
}
/** The molecules and ions a card's picture draws, written as formulas, so the rules read pictures too (review M1). */
const pictureSpecies = (c: Card) => [...JSON.stringify(c.picture).matchAll(/"species":"([a-z0-9-]+)"/g)].map((m) => formulaOf(m[1]!)).join(' ')
const worked = (c: Card) => [c.example, c.note ?? '', c.pictureLabel, pictureSpecies(c)].join(' ')
/** What the answer-phrase checks read: the worked parts and the also line. */
const visible = (c: Card) => [worked(c), c.also ?? ''].join(' ')

/** The open answer in the words a card could use, one list per kind of open question (§8.2; review M2). */
const ANSWER_PHRASES: { kind: string; open: string[]; re: RegExp[] }[] = [
  // the sort: the star rule in any words, or a level's name next to bonding or antibonding
  { kind: 'sort', open: ['G4.1', 'item:QT2'], re: [/\bstar\b/i, /asterisk/i, /[^.]*[σπ]\*?[12][sp][^.]*\b(anti-?)?bonding\b/i, /[^.]*\b(anti-?)?bonding\b[^.]*[σπ]\*?[12][sp]/i] },
  // holds together or not
  { kind: 'forms', open: ['G4.4', 'pred:He2+-holds', 'pred:Be2', 'item:hold-be2'], re: [/hold(s)? together/i, /do(es)? not bond/i, /\bno bond\b/i, /come apart/i, /fall apart/i] },
  // which order: σ2p and π2p with a position word in one sentence, or a molecule named with its order or diagram
  { kind: 'order', open: ['G2', 'item:QT6', 'item:QT7'], re: [/(?=[^.]*σ2p)(?=[^.]*π2p)[^.]*\b(below|under|above|over|lower|higher|bottom|before|after|first|then)\b/i, /(He|Li|Be|Ne|B|C|N|O|F)2[^.]*(\b(?<!bond |fill )order\b|\bdrawn on\b|\buses\b)/] },
  // the magnetism pick
  { kind: 'magnetism', open: ['G5.2', 'item:QT8:2'], re: [/paramagnetic/i, /diamagnetic/i, /\bmagnet/i] },
  // the G7.2 ranking rule
  { kind: 'rank', open: ['G7.2'], re: [/higher bond order means/i, /\bshorter\b/i, /\bstronger\b/i, /more stable/i] },
]
/** Every number drawn as its own text in a period row picture, with the element whose cell it sits in: at most one,
 *  and never an atom on screen or asked (review R2-M1: reads what the student sees, not an attribute). */
function tableCounts(svg: string, atoms: string[]): string | null {
  const texts = [...svg.matchAll(/<text x="([\d.]+)"[^>]*>([^<]+)<\/text>/g)].map((m) => ({ x: Number(m[1]), t: m[2]!.trim() }))
  const els = texts.filter((x) => /^[A-Z][a-z]?$/.test(x.t))
  const nums = texts.filter((x) => /^\d+$/.test(x.t))
  if (nums.length > 1) return `draws ${nums.length} counts`
  for (const n of nums) {
    const el = els.reduce((a, b) => (Math.abs(b.x - n.x) < Math.abs(a.x - n.x) ? b : a), els[0]!)
    if (el && atoms.includes(el.t)) return `draws ${el.t}'s count`
  }
  return null
}
const NO_LABEL_LINES = ['Two orbitals that combine in phase make a bonding orbital, with more electron density between the nuclei.', 'Two orbitals that combine out of phase make an antibonding orbital, with a node between the nuclei.']
/** The sort's whole-card rule (review R2-M2): any visible line with an orbital name (σ or π, with or without star or
 *  digits) and the card saying bonding or antibonding anywhere, the two no-label lines excepted. */
function sortHit(card: Card): string | null {
  const parts = [card.also ?? '', card.means, card.example, card.note ?? '', card.pictureLabel].filter((x) => !NO_LABEL_LINES.includes(x))
  const all = parts.join(' ')
  const named = parts.find((x) => /[σπ]/.test(x))
  return named && /\b(anti-?)?bonding\b/i.test(all) ? `names "${named.slice(0, 50)}" on a card that says bonding or antibonding` : null
}
const answerHit = (c: Ctx, text: string): string | null => {
  for (const k of ANSWER_PHRASES) {
    if (!isOpen(c, ...k.open)) continue
    for (const re of k.re) {
      const m = re.exec(text)
      if (m) return `${k.kind}: "${m[0].trim().slice(0, 60)}"`
    }
  }
  return null
}
/** The lesson pools of flow.ts (never a copy): species and atoms named there, every phase and the spiral. */
function poolOf(l: LessonId): { species: Set<string>; atoms: Set<string> } {
  const lesson = LESSONS[l]
  const entries = [...lesson.pools.worked, ...lesson.pools.faded, ...lesson.pools.independent, ...lesson.pools.spiral, ...(lesson.sets ?? []).flatMap((s) => [...s.pools.worked, ...s.pools.faded, ...s.pools.independent])]
  const species = new Set<string>()
  const atoms = new Set<string>()
  for (const e of entries) {
    for (const k of entrySpecies(e)) species.add(k)
    const it = /^item:(?:valence|boxes)-([A-Z][a-z]?)$/.exec(e)
    if (it) atoms.add(it[1]!)
    const sp = /^item:(?:hold|agree|PR)-([A-Za-z0-9]+?)(?:-LEWIS)?$/.exec(e)
    if (sp) {
      const key = sp[1]!.replace(/^O2$/, 'o2').toLowerCase()
      if (/^[a-z]+2$/.test(key)) species.add(key)
    }
  }
  for (const k of species) {
    const el = elementOf(k)
    if (el) atoms.add(el)
  }
  return { species, atoms }
}
const POOLS = Object.fromEntries(LESSON_IDS.map((l) => [l, poolOf(l)])) as Record<LessonId, ReturnType<typeof poolOf>>
/** The lessons a student on this screen knows or is in (MT8): every lesson up to the current one. */
const upTo = (c: Ctx, l: LessonId) => c.lesson === null || L(c) >= lessonIndex(l)
const knows = (c: Ctx, l: LessonId) => c.lesson === null || L(c) > lessonIndex(l)
const hasPi = (key: string) => /π/.test(fact(key).config)

// ---------------------------------------------------------------------------------------------

describe('the term table (terms-and-nav.md §5)', () => {
  // M-EXTRAS: plus EXT rows 41 and 42 (HOMO, LUMO), from X1, now that X1 is built (DECISIONS Q57)
  it('has the 38 core terms and the 2 EXT terms of X1, each with a name, a lesson, a pattern, related terms and a card', () => {
    expect(IDS.length).toBe(40)
    expect(IDS.filter((id) => MO_TERMS[id].from.startsWith('X'))).toEqual(['homo', 'lumo'])
    for (const id of IDS) {
      const t = MO_TERMS[id]
      expect(t.name.length, id).toBeGreaterThan(2)
      expect(LESSON_IDS, id).toContain(t.from)
      for (const r of t.related) expect(IDS, `${id} -> ${r}`).toContain(r)
      expect(MO_TERM_CARDS[id], id).toBeTruthy()
      expect(termCard(id)?.id, id).toBe(id)
    }
    expect(MO_TERM_ENTRIES.map((e) => e.id).sort()).toEqual([...IDS].sort())
  })
  it('each term opens in its own lesson from at least one real sentence', () => {
    const found = new Set<string>()
    for (const text of Object.values(WORDS)) for (const p of moFinder.pieces(text)) if (p.term) found.add(p.term)
    // the cards a sentence of words.ts names (the rest open from the coach cards and practice items, W4b/W5)
    expect(found.size).toBeGreaterThan(25)
  })
})

describe('the matcher (terms-and-nav.md §4.3; the M-WORDS risk note)', () => {
  const marked = (text: string) => moFinder.pieces(text).filter((p) => p.term).map((p) => `${p.term}:${p.text}`)
  it('a digit right before s or p keeps "2p orbitals" and "1s orbitals" plain (the kit boundary rule, pinned)', () => {
    expect(marked('Two 2p orbitals point at each other, end to end.')).toEqual([])
    expect(marked('Both 1s orbitals have the same sign.')).toEqual([])
    expect(marked('How many 2p orbitals does one atom have?')).toEqual([])
    expect(marked('Which molecular orbital do these two p orbitals make?')).toEqual(['molecular-orbital:molecular orbital', 's-p:p orbitals'])
    expect(marked('An s orbital is a sphere.')).toEqual(['s-p:s orbital'])
  })
  it('σ and π stay plain, and bare "pi", "sigma" and "bond" are never a term', () => {
    expect(marked('The pi bond and the sigma bond; σ and π.')).toEqual([])
    expect(marked('A bond forms.')).toEqual([])
    expect(marked('A pi orbital and a sigma antibonding orbital.')).toEqual(['pi:pi orbital', 'sigma:sigma antibonding orbital'])
  })
  it('antibonding (with or without a hyphen) and nonbonding are never read as bonding', () => {
    expect(marked('An antibonding orbital.')).toEqual(['antibonding:antibonding orbital'])
    expect(marked('An anti-bonding orbital.')).toEqual(['antibonding:anti-bonding orbital'])
    expect(marked('A nonbonding orbital.')).toEqual([])
    expect(marked('The bonding orbitals.')).toEqual(['bonding:bonding orbitals'])
    expect(marked('2 bonding electrons and 1 antibonding electron.')).toEqual(['bonding-electrons:bonding electrons', 'bonding-electrons:antibonding electron'])
  })
  it('longer names first: MO configuration and MO diagram before MO, electron configuration inside them', () => {
    expect(marked('Write the MO configuration.')).toEqual(['mo-config:MO configuration'])
    expect(marked('On the MO diagram.')).toEqual(['mo-diagram:MO diagram'])
    expect(marked('Two MOs come out.')).toEqual(['molecular-orbital:MOs'])
    expect(marked('Its electron configuration.')).toEqual(['electron-config:electron configuration'])
  })
  it('a period 2 orbital name is a term, σ1s and σ*1s stay plain, and π2px is not π2p', () => {
    expect(marked('σ2s, σ*2s, σ2p, π2p, π*2p and σ*2p.')).toEqual(['label:σ2s', 'label:σ*2s', 'label:σ2p', 'label:π2p', 'label:π*2p', 'label:σ*2p'])
    expect(marked('σ1s and σ*1s.')).toEqual([])
    expect(marked('π2px')).toEqual([])
  })
  it('"stable" is the term only in a sentence about bond order or a molecule', () => {
    expect(marked('Which one is most stable?')).toEqual([])
    expect(marked('A higher bond order means a more stable molecule.')).toEqual(['bond-order:bond order', 'stability:stable'])
  })
  it('opposite spins is two per orbital; spin alone is electron spin', () => {
    expect(marked('2 electrons with opposite spins.')).toEqual(['pauli:opposite spins'])
    expect(marked('Its spin.')).toEqual(['spin:spin'])
  })
  it('"paired" alone is not a term (QT15 "Is every electron paired?")', () => {
    expect(marked('Is every electron in O2 paired?')).toEqual([])
    expect(marked('How many unpaired electrons does O2 have?')).toEqual(['paired:unpaired electrons'])
  })
})

describe('the sweep: every body sentence on every screen it stands on (terms-and-nav.md §8.1)', { timeout: 120_000 }, () => {
  /** Rows that are not body copy: labels, buttons, headings, how-to lines, the check strip, screen reader text and
   *  navigation are never highlighted (§4.1). */
  const NOT_BODY = /\.(btn|tab|pill|title|title-early|rail|foot|howto|howto-phone|howto-auto|aria|aria-[a-z-]+|sr|row|tile|label|ledger|ledger-phone|tag|badge|val|box|list|chip|live)(\.|$)|^w\.(map|nav|results|home|sheet|head|place|check|aria|pair|wave|x1|x2|howto|l)\./
  const body = Object.keys(WORDS).filter((id) => !NOT_BODY.test(id))
  /** After-the-answer rows: the right line, the reveal, the answer line. */
  const AFTER = /\.(right|right\d|reveal|reveal\d|answer|summary|settle|match|compare)(\.|$)/

  /** Which screens a row stands on, by its id (words-draft.md part and section). */
  function screensOf(id: string): Ctx[] {
    const after = AFTER.test(id)
    const pick = (cs: Ctx[]) => cs.filter((c) => (after ? c.open.size === 0 : true))
    const step = (...steps: SubStep[]) => pick(GUIDED.filter((c) => c.state.step && steps.includes(c.state.step)))
    const scr = (...keys: string[]) => pick(FOUND.filter((c) => keys.some((k) => c.state.screen === k || c.state.entry === `item:${k}`)))
    const pre = (...ids: string[]) => pick(PRED.filter((c) => ids.some((x) => c.name.includes(` ${x}`))))
    const inLesson = (l: LessonId) => pick(GUIDED.filter((c) => c.lesson === l && c.state.step === shown(l)[0]))
    const m = /^w\.([a-z0-9-]+)\.?/.exec(id)
    const head = m?.[1] ?? ''
    if (/^g1a$|^g1$/.test(head) || id === 'w.l7.g1a') return step('G1a')
    if (head === 'g1b') return step('G1b')
    if (head === 'g2' || /^w\.l\d+\.g2/.test(id)) return step('G2')
    if (head === 'g3' || head === 'board' || /^w\.l\d+\.g3/.test(id)) return step('G3')
    if (head === 'g3c') return step('G3c.move', 'G3c.dir')
    if (head === 'g4-1') return step('G4.1')
    if (head === 'g4-2') return step('G4.2')
    if (head === 'g4-3') return step('G4.3')
    if (head === 'g4-4') return step('G4.4')
    if (head === 'g4' || head === 'g47' || id.startsWith('w.worked.g4')) return step('G4.1', 'G4.2', 'G4.3', 'G4.4')
    if (head === 'g5-1' || head === 'g5' || id.startsWith('w.worked.g5')) return step('G5.1')
    if (head === 'g5-2') return step('G5.2')
    if (head === 'g6' || id.startsWith('w.worked.g6')) return step('G6')
    if (head === 'g7-1') return step('G7.1')
    if (head === 'g7-2' || head === 'g7' || id.startsWith('w.worked.g7')) return step('G7.1', 'G7.2')
    if (head === 'pr-lewis') return [...pre('PR-O2-LEWIS'), ...scr('PR-O2-LEWIS')]
    if (head === 'pr-plus') return pre('PR-O2-PLUS', 'PR-N2-PLUS')
    if (id.startsWith('w.l4.predict')) return pre('He2+-holds')
    if (id.startsWith('w.l7.predict')) return pre('Be2')
    if (id.startsWith('w.l7.hold')) return scr('hold-be2')
    if (id.startsWith('w.l8.predict')) return pre('B2')
    if (id.startsWith('w.l10.compare')) return pick(FOUND.filter((c) => /agree-/.test(c.state.entry ?? '')))
    if (id.startsWith('w.l6.count')) return scr('p-count-atom', 'mo-count-six')
    if (id.startsWith('w.l6.pic')) return scr('p-pair')
    if (id.startsWith('w.l2.')) return scr('label', 'tap-bonding', 'mo-count')
    // M-FOUND (lead 2026-11-28): the foundations rows stand on the foundations screens (L0, L1, L6's own screens, the
    // L2 items, F2-5 and F2-6), and each card row (w.fc.<face>, w.fo.<face>) on the screen its face answers
    const fs = foundRows(id)
    if (fs) return pick(FOUND.filter((c) => fs.some((k) => c.state.screen === k || c.state.entry === `item:${k}`)))
    const ln = /^w\.l(\d+)\./.exec(id)
    if (ln) return inLesson(`L${ln[1]}` as LessonId)
    const f = /^w\.(f\d(?:-[a-z0-9]+)?)\./i.exec(id)
    if (f) {
      const s = f[1]!.toUpperCase()
      if (s === 'F1-P') return scr('F1-P1', 'F1-P2', 'F1-P3')
      if (s === 'F2') return scr('F2-1', 'F2-2', 'F2-L', 'F2-3')
      if (s === 'F0-1') return scr('F0-1', 'F0-1i')
      if (s === 'F1-I') return scr('F1-I')
      return scr(s)
    }
    if (head === 'free') return FREE
    if (head === 'shape3d' || head === 'h4') return pick(GUIDED.filter((c) => c.lesson && L(c) >= lessonIndex('L6') && c.state.step === 'G3'))
    if (head === 'worked') return step('G4.1')
    return []
  }

  // M-FOUND (lead 2026-11-28): which foundations screens or items a row stands on, or null when the row is not a
  // foundations row. The face is the part after w.fc. or w.fo. (a card row), or the row's own screen part.
  const FOUND_FACE: Record<string, string[]> = {
    l0: ['F0-0', 'F0-1', 'F0-1i', 'F0-2', 'F0-4', 'F0-3', 'F0-3i'],
    l1: ['F1-1', 'F1-2', 'F1-3', 'F1-4', 'F1-5', 'F1-6', 'F1-I'],
    l6: ['F1-P1', 'F1-P2', 'F1-P3', 'p-pair', 'p-count-atom', 'mo-count-six'],
    f1: ['F1-1', 'F1-2'],
    'f0-1': ['F0-1', 'F0-1i'],
    'f0-1i': ['F0-1i'],
    'f0-2': ['F0-2'],
    'f0-3': ['F0-3'],
    'f0-3i': ['F0-3i'],
    'f0-4': ['F0-4'],
    'f1-4': ['F1-4'],
    'f1-5': ['F1-5'],
    'f1-6': ['F1-6'],
    'f1-i': ['F1-I'],
    'f2-1': ['F2-1'],
    'f2-2': ['F2-2'],
    'f2-3': ['F2-3'],
    'f2-l': ['F2-L'],
    'f2-i': ['label', 'tap-bonding', 'mo-count'],
    'f2-6': ['F2-6'],
    'l6-pair': ['p-pair'],
    'l6-count': ['p-count-atom', 'mo-count-six'],
    h4: ['F1-P2'],
  }
  /** Foundations rows that never stand on a foundations screen as body copy, each with its reason. */
  const FOUND_UNREACHED: Record<string, string> = {
    'w.l1.nudge': "the lesson map's test-out nudge for L1 (a nav sheet, not built on this branch); no foundations screen shows it",
    'w.l6.nudge': "the lesson map's test-out nudge for L6 (a nav sheet, not built on this branch); no foundations screen shows it",
    'w.l6.lewis': "L6's link to N2's Lewis structure: no foundations screen draws it on this branch (an open plan row, foundations.md L6)",
  }
  function foundRows(id: string): string[] | null {
    if (/^w\.l[016]\.nudge|^w\.l6\.lewis$/.test(id)) return []
    const card = /^w\.f[co]\.([a-z0-9-]+)\./.exec(id)
    if (card) return FOUND_FACE[card[1]!] ?? null
    if (/^w\.l[016]\./.test(id)) return FOUND_FACE[/^w\.(l\d)\./.exec(id)![1]!]!
    const scrn = /^w\.(f1|f0-1i|f0-3i|f2-i)\./.exec(id)
    return scrn ? FOUND_FACE[scrn[1]!]! : null
  }

  /** The row's text on one screen: {slots} filled from the screen's molecule or ion; a "{a / b}" slot gives each choice. */
  function fills(id: string, c: Ctx): string[] {
    const t = WORDS[id]!
    const key = c.species[0] ?? 'o2'
    const r = KEY[key] ?? fact('o2')
    const name = Object.keys(ATOM_NAMES).find((n) => ATOM_NAMES[n]!.el === r.atom) ?? 'oxygen'
    const formula = (k: string) => {
      const p = parseMoKey(k)
      return p.ok ? moId(p.s).replace(' ', '^').replace(/(\d)([+-])$/, '$1^$2').replace(/\^(\d)([+-])/, '^$1$2').replace('-', '−') : k
    }
    const orb = r.order === '1s' ? 'σ1s' : 'π2p'
    const val: Record<string, string> = { S: formula(key), S1: formula(key), S2: formula(c.species[1] ?? key), S3: formula(c.species[2] ?? key), P: formula(key), X: name, Xc: name[0]!.toUpperCase() + name.slice(1), X2: name, orb, orb2: orb, lvl: orb, ao: r.order === '1s' ? '1s' : '2p', 'orb spoken': 'pi 2p', spoken: 'pi 2p' }
    const alts = [...t.matchAll(/\{([^}]+ \/ [^}]+)\}/g)].map((x) => x[1]!)
    const base = (choice: number) =>
      t.replace(/\{([^}]+)\}/g, (_, n: string) => {
        if (n.includes(' / ')) {
          const parts = n.split(' / ')
          return parts[Math.min(choice, parts.length - 1)]!
        }
        return val[n] ?? '2'
      })
    return alts.length ? [base(0), base(1)] : [base(0)]
  }

  /** A row tied to one lesson, diagram or element by its id ("w.l7.g3.faded", ".mixed", ".2p", ".be2", "h7", ".o2-l10") stands only there. */
  function fits(id: string, c: Ctx): boolean {
    const ln = /^w\.l(\d+)\./.exec(id)
    if (ln && c.lesson !== `L${ln[1]}`) return false
    if ((/\.h7\.|\.o2-l10/.test(id)) && c.lesson !== 'L10') return false
    const order = c.species[0] && KEY[c.species[0]] ? fact(c.species[0]).order : null
    if (/\.mixed(\.|$)/.test(id) && order !== 'mixed') return false
    if (/\.unmixed(\.|$)/.test(id) && order !== 'unmixed') return false
    if (/\.2p(\.|$)/.test(id) && (order === null || order === '1s')) return false
    const el = /\.(h|he|li|be|b|c|n|o|f|ne)2(?:-[pm]\d)?(\.|$)/.exec(id)
    if (el && !c.species.some((k) => k.startsWith(`${el[1]}2`))) return false
    return true
  }
  const rows = body.flatMap((id) => screensOf(id).filter((c) => fits(id, c)).map((c) => ({ id, c })))

  it('M-FOUND (lead 2026-11-28): every foundations body row reaches a foundations screen, except the listed ones', () => {
    const found = body.filter((id) => foundRows(id) !== null)
    expect(found.length).toBeGreaterThan(150)
    const none = found.filter((id) => screensOf(id).length === 0)
    expect(none.filter((id) => !(id in FOUND_UNREACHED) && !/\.(test|go)$/.test(id))).toEqual([])
    for (const id of Object.keys(FOUND_UNREACHED)) expect(none, id).toContain(id)
  })
  it('reaches a screen for most body rows (the rest are listed, never silent)', () => {
    const none = body.filter((id) => screensOf(id).length === 0)
    // rows with no screen of their own here: shown only inside cards built by other packages, or nav-like copy
    expect(none.length, none.join(', ')).toBeLessThan(body.length / 4)
    expect(rows.length).toBeGreaterThan(5000)
  })

  it('no held term, no bare pi, sigma or bond, and every highlighted word opens a card on that screen', () => {
    const bad: string[] = []
    for (const { id, c } of rows) {
      const plain = plainTerms(c.state)
      const held = expectedHeld(c)
      for (const text of fills(id, c))
        for (const p of moFinder.pieces(text, plain)) {
          if (!p.term) continue
          if (held.includes(p.term as MoTermId)) bad.push(`${c.name} ${id}: held ${p.term} highlighted ("${p.text}")`)
          if (/^(pi|sigma|bonds?)$/i.test(p.text)) bad.push(`${c.name} ${id}: bare "${p.text}"`)
          if (!cardFor(p.term as MoTermId, c.state)) bad.push(`${c.name} ${id}: "${p.text}" highlighted but its card does not open`)
        }
    }
    expectNone(bad)
  })

  it('no term from a later lesson is highlighted in a lesson (§4.5); the rows that use one are listed for copy review', () => {
    const highlighted: string[] = []
    const later = new Set<string>()
    for (const { id, c } of rows) {
      if (!c.lesson) continue
      const plain = plainTerms(c.state)
      for (const text of fills(id, c)) {
        for (const p of moFinder.pieces(text, plain)) if (p.term && lessonIndex(MO_TERMS[p.term as MoTermId].from) > L(c)) highlighted.push(`${c.name} ${id}: ${p.term}`)
        for (const p of moFinder.pieces(text)) if (p.term && lessonIndex(MO_TERMS[p.term as MoTermId].from) > L(c)) later.add(`${id} (${c.lesson}): ${p.term}`)
      }
    }
    expectNone(highlighted)
    // the copy fix belongs to the words' owners (§4.5: "the fix is the copy"); this list is reported, and a new row fails
    expect([...later].sort()).toEqual(LATER_TERM_ROWS)
  })
})

/** Rows of words.ts that use a term before its lesson, as of W4b: each stays plain there (no card opens early), and the
 *  copy fix goes to the rows' owners (M-FOUND, M-GUIDED; learning reviews). A new row fails until it is reviewed. */
// M-FOUND (lead 2026-11-28): the two foundations coach rows were reworded (learning round 3), so the list is empty
const LATER_TERM_ROWS: string[] = []

describe('holds (terms-and-nav.md §3; terms-draft.md hold-table additions; BUILD-LOG lead rulings B4, B5)', () => {
  it('every held card is held on every screen of its row: the word stays plain and the card does not open', () => {
    const bad: string[] = []
    for (const c of ALL)
      for (const id of expectedHeld(c)) {
        if (!heldTerms(c.state).includes(id)) bad.push(`${c.name}: ${id} not held`)
        if (cardFor(id, c.state)) bad.push(`${c.name}: ${id} card opens`)
        if (!plainTerms(c.state).includes(id)) bad.push(`${c.name}: ${id} not plain`)
      }
    expectNone(bad)
  })
  it('B5: paramagnetic and diamagnetic open on G5.2 once the pick is committed, and on G5.1', () => {
    const g52 = GUIDED.filter((c) => c.state.step === 'G5.2')
    expect(g52.length).toBeGreaterThan(20)
    for (const c of g52) {
      const open = c.open.has('G5.2')
      for (const id of ['paramagnetic', 'diamagnetic'] as const) {
        if (open) expect(cardFor(id, c.state), `${c.name} ${id}`).toBeNull()
        // committed: the hold lifts (the card may still be held where its example pool runs dry, MT3 on Ne2's neon)
        else expect(holdTable(c.state), `${c.name} ${id}`).not.toContain(id)
      }
    }
    // A's L5 screens: the cards open on all five, never held (terms-and-nav.md §8.2)
    for (const c of GUIDED.filter((x) => x.lesson === 'L5' && x.state.step === 'G5.1')) {
      expect(cardFor('paramagnetic', c.state), c.name).not.toBeNull()
      expect(cardFor('paired', c.state), c.name).not.toBeNull()
    }
  })
  it('B4: bond length, bond energy and stability open on G7.2 only after its last part is committed', () => {
    const g72 = GUIDED.filter((c) => c.state.step === 'G7.2')
    expect(g72.length).toBeGreaterThan(4)
    for (const c of g72)
      for (const id of ['bond-length', 'bond-energy', 'stability'] as const) {
        if (c.open.has('G7.2')) expect(cardFor(id, c.state), `${c.name} ${id}`).toBeNull()
        else expect(holdTable(c.state), `${c.name} ${id}`).not.toContain(id)
      }
  })
  it('M4: the bond order card stays open on every G4.3, and its example never has the screen bond order', () => {
    const g43 = GUIDED.filter((c) => c.state.step === 'G4.3' && c.open.has('G4.3'))
    expect(g43.length).toBeGreaterThan(30)
    const bad: string[] = []
    for (const c of g43) {
      const card = cardFor('bond-order', c.state)
      if (!card) {
        bad.push(`${c.name}: held`)
        continue
      }
      const screen = c.species.map((k) => fact(k).bondOrder)
      const stated = bondOrdersIn(card.example)
      if (!stated.length) bad.push(`${c.name}: example states no bond order`)
      for (const v of stated) if (screen.includes(v)) bad.push(`${c.name}: example bond order ${v} = screen`)
      // the keep-in-mind's fractions never name the screen's
      for (const v of bondOrdersIn(card.note ?? '').concat([...(card.note ?? '').matchAll(/(\d?½)/g)].map((m) => Number(m[1]!.replace('½', '.5').replace(/^\./, '0.')))))
        if (screen.includes(v)) bad.push(`${c.name}: note names ${v}`)
    }
    expectNone(bad)
  })
  it('G4.1: the antibonding card uses the out-of-phase line with no name and no shape, and the star lines are cut', () => {
    for (const c of GUIDED.filter((x) => x.open.has('G4.1'))) {
      const a = cardFor('antibonding', c.state)!
      expect(a.example, c.name).toBe('Two orbitals that combine out of phase make an antibonding orbital, with a node between the nuclei.')
      expect(a.also, c.name).toBeNull()
      expect(cardFor('bonding', c.state)!.note, c.name).toBeNull()
      expect(words(a), c.name).not.toMatch(/[σπ]\*|star/)
    }
  })
  it('a held card is left out of every other card\'s related terms', () => {
    const bad: string[] = []
    for (const c of ALL) {
      const held = new Set(heldTerms(c.state))
      for (const id of IDS) {
        const card = cardFor(id, c.state)
        if (!card) continue
        for (const r of card.related) {
          if (held.has(r.id)) bad.push(`${c.name}: ${id} links held ${r.id}`)
          if (c.lesson && lessonIndex(MO_TERMS[r.id].from) > L(c)) bad.push(`${c.name}: ${id} links later ${r.id}`)
        }
      }
    }
    expectNone(bad)
  })
})

// ---------------------------------------------------------------------------------------------
// the give-away checks on one card on one screen (P-SHOTS: lifted unchanged out of the tests below, so the planted
// faults of tests/fixtures/planted-mo-termcards.ts run through the same checks)

type CardCheck = (c: Ctx, id: MoTermId, card: Card, text: string) => string | null
// M-FOUND (lead 2026-11-28; learning round 3, R3-M2): a card that can open while a screen's earlier part is open is
// read against the screen's later parts too, whose question is still to come (the words sweep does the same for F2-6)
const LATER_PARTS: { at: string; later: string; re: RegExp }[] = [
  // F2-1 part 2 places σ*1s: above the 1s levels
  { at: 'screen:F2-1:1', later: 'σ*1s sits above the 1s levels', re: /higher in energy than the (atomic|1s) orbitals|above the (atomic|1s) (orbitals|levels)/i },
]
const CARD_CHECKS = {
  laterParts: (c, _id, card) => {
    for (const lp of LATER_PARTS) if (isOpen(c, lp.at) && lp.re.test(words(card))) return `says "${lp.later}"`
    return null
  },
  phrases: (c, _id, card) => answerHit(c, visible(card)),
  MT1: (c, _id, _card, t) => speciesIn(t).find((k) => c.species.includes(k)) ?? null,
  MT2: (c, _id, card, t) => {
      const counts = c.species.map((k) => fact(k).electrons)
      const same = speciesIn(t).find((k) => KEY[k] && counts.includes(fact(k).electrons))
      if (same) return `names ${same} (${fact(same).electrons})`
      const stated = card.example.split(/(?<=\.) /).filter((x) => speciesIn(x).length || /molecule|between them/.test(x)).flatMap(countsIn).find((n) => counts.includes(n))
      return stated !== undefined && c.species.length ? `states ${stated}` : null
    },
  MT3: (c, _id, _card, t) => {
      if (!isOpen(c, 'G1a', 'screen:F0-2', 'screen:F0-4')) return null
      const asked = c.atoms.map((el) => VALENCE_OF_EL[el])
      const hit = atomsIn(t).find((el) => asked.includes(VALENCE_OF_EL[el]))
      return hit ? `names ${hit}` : null
    },
  MT4: (c, _id, card, t) => {
      const sp = c.species.filter((k) => KEY[k])
      if (boAsked(c)) {
        const bos = sp.map((k) => fact(k).bondOrder)
        const hit = bondOrdersIn(t).find((v) => bos.includes(v))
        if (hit !== undefined) return `bond order ${hit}`
      }
      if (unpairedAsked(c)) {
        const us = sp.map((k) => fact(k).unpaired)
        const hit = unpairedIn(card.example + ' ' + (card.note ?? '')).find((v) => us.includes(v))
        if (hit !== undefined) return `${hit} unpaired`
      }
      return null
    },
  MT5: (c, _id, card, t) => {
      if (!isOpen(c, 'G3', 'G6') || L(c) < lessonIndex('L7')) return null
      const orders = c.species.map((k) => fact(k).order)
      const written = speciesIn(t).find((k) => KEY[k] && orders.includes(fact(k).order) && (configTermsIn(t).length > 0 || /fill/.test(card.example)))
      if (written) return `fills ${written} on the screen's diagram`
      const pic = JSON.stringify(card.picture)
      const drawn = [...pic.matchAll(/"species":"([a-z0-9-]+)"/g)].map((m) => m[1]!).find((k) => KEY[k] && orders.includes(fact(k).order) && /"filled":true/.test(pic))
      return drawn ? `draws ${drawn} filled` : null
    },
  MT6: (_c, _id, card, t) => {
      if (!isOpen(_c, 'G2')) return null
      if (/(σ2p|π2p)[^.]*below[^.]*(σ2p|π2p)/.test(t)) return 'names an order'
      if (/"diagram":"(mixed|unmixed)"/.test(JSON.stringify(card.picture))) return 'draws a period 2 diagram'
      return null
    },
  MT6G6: (c, _id, card) => {
      if (!isOpen(c, 'G6')) return null
      const answer = c.species.flatMap((k) => configTermsIn(configOf(k)))
      const hit = configTermsIn(card.note ?? '').find((x) => answer.includes(x))
      return hit ? `note writes ${hit}` : null
    },
  MT8: (c, _id, _card, t) => {
      for (const k of speciesIn(t)) {
        if (!KEY[k]) continue
        // a π electron shown: the molecule filled in the picture, or a sentence that names it with a level, a fill or an unpaired count
        const shown = (/"filled":true/.test(JSON.stringify(_card.picture)) && JSON.stringify(_card.picture).includes(`"species":"${k}"`)) || t.split(/(?<=\.) /).some((x) => speciesIn(x).includes(k) && /[σπ]|unpaired|fill/.test(x))
        if (shown && hasPi(k) && !knows(c, 'L8') && !(c.lesson === 'L8' && c.open.size === 0)) return `${k} has π electrons before L8`
        if (k === 'o2' && !knows(c, 'L10')) return 'O2 before L10'
        // a period 2 diagram shown (a formula alone, as in the diatomic card's list, shows none)
        if (shown && fact(k).order !== '1s' && !upTo(c, 'L7')) return `${k} before L7`
      }
      if (configTermsIn(t).length && !upTo(c, 'L11')) return 'a configuration before L11'
      return null
    },
  MT10: (_c, _id, _card, t) => (/Lewis/.test(t) && speciesIn(t).includes('o2') ? 'Lewis and O2' : null),
  MT11: (_c, id, card) => {
      if (id !== 'bond-length' && id !== 'bond-energy') return null
      const els = new Set(speciesIn(card.example).map(elementOf))
      return els.size > 1 ? `compares ${[...els].join(', ')}` : null
    },
  MT12: (c, _id, _card, t) => {
      if (!c.lesson || c.state.mode !== 'lessons') return null
      const pool = POOLS[c.lesson]
      const sp = speciesIn(t).find((k) => pool.species.has(k))
      if (sp) return `names ${sp}`
      const at = atomsIn(t).find((el) => pool.atoms.has(el))
      return at ? `names atom ${at}` : null
    },
  table: (c, _id, card) => {
      if (card.picture.kind !== 'table') return null
      const why = tableCounts(termPicture(card.picture, card.pictureLabel), c.atoms)
      return why
    },
  sort: (c, _id, card) => (isOpen(c, 'G4.1', 'item:QT2') ? sortHit(card) : null),
  // learning round 3 (R3-B1): while the sort is open, no banded diagram, counts line, hatch or bonding words in a picture
  bands: (c, _id, card) => {
    if (!isOpen(c, 'G4.1', 'item:QT2')) return null
    const json = JSON.stringify(card.picture)
    const svg = termPicture(card.picture, card.pictureLabel)
    const drawn = svg.replace(/<[^>]+>/g, ' ')
    if (/"bands":true/.test(json)) return 'bands in the picture data'
    if (/"counts":true/.test(json)) return 'counts in the picture data'
    if (/mo-tp-hatch/.test(svg)) return 'hatch drawn'
    if (/\b(anti-?)?bonding\b/i.test(drawn)) return '"bonding" drawn'
    return null
  },
} satisfies Record<string, CardCheck>

describe('give-aways: every card that can open on every screen, read against what that screen asks (§2.3, §8.2)', { timeout: 120_000 }, () => {
  const each = (check: (c: Ctx, id: MoTermId, card: Card, text: string) => string | null) => {
    const bad: string[] = []
    for (const c of ALL)
      for (const id of IDS) {
        const card = cardFor(id, c.state)
        if (!card) continue
        const why = check(c, id, card, worked(card))
        if (why) bad.push(`${c.name} / ${id}: ${why}`)
      }
    return bad
  }
  it('M-FOUND (lead 2026-11-28): no card that opens on an earlier part answers a later part still to come', () => {
    expectNone(each((c, id, card) => CARD_CHECKS.laterParts(c, id, card)))
  })
  it('no card says the open answer in other words (answer phrases per open kind, review M2)', () => {
    expectNone(each(CARD_CHECKS.phrases))
  })
  it('MT1: no card works a molecule or ion on screen, in words or in its picture', () => {
    expectNone(each(CARD_CHECKS.MT1))
  })
  it('MT2: no card names a molecule or ion with a screen electron count, or states one (same count, same answers)', () => {
    const bad = each(CARD_CHECKS.MT2)
    expectNone(bad)
  })
  it('MT3: while an atom\'s count is asked, no card names an atom with the same valence count', () => {
    const bad = each(CARD_CHECKS.MT3)
    expectNone(bad)
  })
  it('MT4: while a bond order or an unpaired count is asked (or follows), no card states the screen value', () => {
    const bad = each(CARD_CHECKS.MT4)
    expectNone(bad)
  })
  it('MT5: while a fill or a configuration is asked from L7 on, no card fills or writes the screen diagram', () => {
    const bad = each(CARD_CHECKS.MT5)
    expectNone(bad)
  })
  it('MT6: while G2 is open no card names an order or draws a period 2 diagram', () => {
    const bad = each(CARD_CHECKS.MT6)
    expectNone(bad)
  })
  it('MT6/MT5: while G6 is open the keep-in-mind writes no term of the screen configuration', () => {
    const bad = each(CARD_CHECKS.MT6G6)
    expectNone(bad)
  })
  it('MT8: no example uses a lesson the student has not reached (π electrons before L8 is known, O2 before L10)', () => {
    const bad = each(CARD_CHECKS.MT8)
    expectNone(bad)
  })
  it('MT10: no card tells the O2 story', () => {
    expect(each(CARD_CHECKS.MT10)).toEqual([])
  })
  it('MT11: bond length, bond energy and stability compare two of one element (stability\'s bond order 0 contrast excepted)', () => {
    const bad = each(CARD_CHECKS.MT11)
    expectNone(bad)
  })
  it('MT12: in a lesson no card names a molecule, ion or atom from that lesson\'s pool', () => {
    const bad = each(CARD_CHECKS.MT12)
    expectNone(bad)
  })
  it('the numbers in every card sentence match the hand key (§8.3)', () => {
    const bad = new Set<string>()
    for (const c of ALL)
      for (const id of IDS) {
        const card = cardFor(id, c.state)
        if (!card) continue
        for (const sentence of [card.example, card.note ?? ''].join(' ').split(/(?<=\.) /)) {
          const sp = speciesIn(sentence).filter((k) => KEY[k])
          if (sp.length !== 1) continue
          const r = fact(sp[0]!)
          for (const v of bondOrdersIn(sentence)) if (v !== r.bondOrder) bad.add(`${id}: "${sentence}" bond order ${v}, key ${r.bondOrder}`)
          for (const v of unpairedIn(sentence)) if (v !== r.unpaired) bad.add(`${id}: "${sentence}" ${v} unpaired, key ${r.unpaired}`)
          for (const v of countsIn(sentence)) if (/valence|has \d+ electrons/.test(sentence) && !/core/.test(sentence) && v !== r.electrons) bad.add(`${id}: "${sentence}" ${v} electrons, key ${r.electrons}`)
          const cfg = configTermsIn(sentence).join('')
          if (cfg && cfg !== configOf(sp[0]!)) bad.add(`${id}: "${sentence}" config ${cfg}, key ${configOf(sp[0]!)}`)
        }
      }
    expectNone([...bad])
  })
})

// Planted faults (tests/fixtures/planted-mo-termcards.ts; CHECK-AUDIT-2026-11-30 §5 item 7): each reviewer plant, put on a
// real card as it opens on a real screen, is named by at least one give-away check
import { PLANTED_TERMCARDS } from './fixtures/planted-mo-termcards'
describe('planted faults (tests/fixtures/planted-mo-termcards.ts): the card checks catch each', () => {
  const screenFor = (f: (typeof PLANTED_TERMCARDS)[number]) =>
    ALL.find((c) => (!f.ctx.step || c.state.step === f.ctx.step) && (!f.ctx.screen || c.state.screen === f.ctx.screen) && (!f.ctx.species || c.species.includes(f.ctx.species)) && (!f.ctx.open || isOpen(c, f.ctx.open)) && (!f.ctx.lesson || c.lesson === f.ctx.lesson) && !!cardFor(f.term as MoTermId, c.state))
  for (const f of PLANTED_TERMCARDS)
    it(`${f.kind}${f.missed ? ' (known miss)' : ''}`, () => {
      const c = screenFor(f)
      expect(c, `no screen where the ${f.term} card opens for ${JSON.stringify(f.ctx)}`).toBeDefined()
      const card = { ...cardFor(f.term as MoTermId, c!.state)!, ...f.patch } as Card
      const found = Object.entries(CARD_CHECKS).flatMap(([name, check]) => {
        const why = (check as CardCheck)(c!, f.term as MoTermId, card, worked(card))
        return why ? [`${name}: ${why}`] : []
      })
      if (f.missed) expect(found, `pinned known miss: ${f.missed}`).toEqual([])
      else expect(found.length, `${f.kind} on ${c!.name}`).toBeGreaterThan(0)
    })
})

describe('named give-aways from the drafts (terms-draft.md "Riskiest give-aways")', () => {
  const on = (pred: (c: Ctx) => boolean) => ALL.filter(pred)
  it('F2-6: the antibonding card drops its cancel sentence and its σ*1s example on both parts', () => {
    for (const c of on((x) => x.state.screen === 'F2-6' || x.state.entry === 'item:F2-6')) {
      const a = cardFor('antibonding', c.state)
      if (a) expect(words(a), c.name).not.toMatch(/cancels one bonding electron|σ\*1s/)
      const b = cardFor('bonding', c.state)
      // lead ruling (fix round 1): no empty example; the in-phase line names no level on the board
      if (b) expect(b.example, c.name).toBe('Two orbitals that combine in phase make a bonding orbital, with more electron density between the nuclei.')
    }
  })
  it('L5 G5.1 on a 1-unpaired screen: the paired card uses phosphorus (3), never aluminum (1)', () => {
    for (const c of on((x) => x.lesson === 'L5' && x.open.has('G5.1'))) {
      const card = cardFor('paired', c.state)!
      const u = c.species.map((k) => fact(k).unpaired)
      expect(unpairedIn(card.example).some((v) => u.includes(v)), c.name).toBe(false)
    }
  })
  it('G1a from L7: the core card keeps only its first sentence while an atom count is open', () => {
    for (const c of on((x) => x.open.has('G1a') && L(x) >= lessonIndex('L7'))) {
      const card = cardFor('core', c.state)
      if (card) expect(card.means, c.name).toBe('Core electrons are the electrons in an atom\'s full inner shells.')
    }
  })
  it('G4.3 on a 2½ or ½ screen: the bond order keep-in-mind names other fractions', () => {
    for (const c of on((x) => x.open.has('G4.3'))) {
      const bo = fact(c.species[0]!).bondOrder
      const note = cardFor('bond-order', c.state)?.note ?? ''
      if (bo === 2.5) expect(note, c.name).not.toMatch(/2½/)
      if (bo === 0.5) expect(note, c.name).not.toMatch(/(?<!\d)½/)
    }
  })
  it('QT-free: the in-phase card never says "bigger wave" on F1-4 while it is open (held)', () => {
    for (const c of on((x) => x.open.has('screen:F1-4'))) expect(cardFor('in-phase', c.state), c.name).toBeNull()
  })
})

describe('card words (§8.3)', () => {
  const all = new Set<string>()
  for (const c of ALL)
    for (const id of IDS) {
      const card = cardFor(id, c.state)
      if (card) for (const t of [card.name, card.also ?? '', card.means, card.example, card.note ?? '', card.pictureLabel]) if (t) all.add(t)
    }
  const lines = [...all]
  it('voiceProblems() finds nothing in any card line', () => {
    expect(lines.map((t) => [t, voiceProblems(t)] as const).filter(([, p]) => p.length)).toEqual([])
  })
  it('no em dash, no "species", "tally", "axis", "(s)", "BO", "Hund", "Aufbau", "Pauli", no [TBD], no Unicode superscripts', () => {
    expect(lines.filter((t) => /—|\b(species|tally|axis|BO|Hund|Aufbau|Pauli)\b|\(s\)|\[TBD|[⁰-₟¹²³]/.test(t))).toEqual([])
  })
  it('the s-p mixing meaning is the X-05 line word for word', () => {
    expect(MO_TERM_CARDS['sp-mixing'].means).toBe('In Li2 through N2, the 2s and 2p orbitals mix, which pushes σ2p up above the two π2p orbitals. From O2 on they mix less, and σ2p sits below π2p.')
  })
})

describe('pictures and rich text', () => {
  it('every card has a picture drawn as SVG with its label, and the label names no molecule the example does not', () => {
    for (const c of [...GUIDED.slice(0, 400), ...FOUND, ...FREE.slice(0, 10)])
      for (const id of IDS) {
        const card = cardFor(id, c.state)
        if (!card) continue
        const svg = termPicture(card.picture, card.pictureLabel)
        expect(svg, `${c.name} ${id}`).toMatch(/^<div class="mb-term-pic"[^>]*role="img"[^>]*aria-label="/)
        expect(svg, `${c.name} ${id}`).not.toMatch(/NaN|undefined/)
        for (const k of speciesIn(card.pictureLabel)) expect(speciesIn(card.example + card.means + (card.note ?? '')), `${c.name} ${id} label`).toContain(k)
      }
  })
  it('makeRich with the state: held terms stay plain in that state, and open again once it changes', () => {
    let s = guided('L5', 'h2', 'independent', 'G5.2', ['G1a', 'G1b', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G4.4', 'G5.1']).state
    const rich = makeRich(() => s)
    rich.screen([])
    expect(rich('Is H2 paramagnetic or diamagnetic?')).not.toMatch(/data-term="paramagnetic"/)
    s = { ...s, answers: { ...s.answers, 'G5.2': right } }
    rich.screen([])
    expect(rich('Is H2 paramagnetic or diamagnetic?')).toMatch(/data-term="paramagnetic"/)
  })
})

describe('the checks catch what they look for (planted fixtures, review M1 to M3)', () => {
  const g41 = GUIDED.find((c) => c.open.has('G4.1') && c.species[0] === 'o2')!
  const g44 = GUIDED.find((c) => c.open.has('G4.4') && c.species[0] === 'he2')!
  const g2 = GUIDED.find((c) => c.open.has('G2') && c.species[0] === 'n2')!
  const g52 = GUIDED.find((c) => c.open.has('G5.2'))!
  const g72 = GUIDED.find((c) => c.open.has('G7.2'))!
  const g43 = GUIDED.find((c) => c.open.has('G4.3') && c.species[0] === 'o2')!
  it('the answer phrases catch the reviewer\'s planted lines', () => {
    expect(answerHit(g41, 'Every orbital written with an asterisk after its Greek letter is antibonding.')).toMatch(/^sort/)
    expect(answerHit(g41, 'Two 2p orbitals end to end make σ2p, a bonding orbital.')).toMatch(/^sort/)
    expect(answerHit(g44, 'A molecule with 2 bonding and 2 antibonding electrons has nothing left over, so its 2 atoms come apart.')).toMatch(/^forms/)
    expect(answerHit(g2, 'The lighter period 2 molecules put π2p under σ2p, and the heavier ones put σ2p under π2p.')).toMatch(/^order/)
    expect(answerHit(g2, 'An ion uses the diagram of its element: N2^2− is drawn on N2\'s diagram.')).toMatch(/^order/)
    expect(answerHit(g52, 'A magnet pulls it in.')).toMatch(/^magnetism/)
    expect(answerHit(g72, 'A higher bond order means a shorter bond.')).toMatch(/^rank/)
    // and stay quiet where the question is not open, or on a line that answers nothing
    expect(answerHit(g43, 'Every orbital written with an asterisk is antibonding.')).toBeNull()
    expect(answerHit(g41, 'Two orbitals that combine in phase make a bonding orbital, with more electron density between the nuclei.')).toBeNull()
  })
  it('round 2 plants: the aufbau note, a σ* also line, "fills before", and an undecorated count row are caught', () => {
    const base = cardFor('bond-order', g43.state)!
    expect(sortHit({ ...base, note: 'An antibonding level fills before a higher bonding level. σ*2s fills before π2p and σ2p.' })).not.toBeNull()
    expect(sortHit({ ...base, also: 'Written σ, σ* is the antibonding one' })).not.toBeNull()
    expect(sortHit({ ...base, example: NO_LABEL_LINES[0]!, note: null, also: null, means: 'Bond order is a number.', pictureLabel: 'Two count boxes.' })).toBeNull()
    expect(answerHit(g2, 'In the first half of the period 2 row π2p fills before σ2p, and in the second half σ2p fills before π2p.')).toMatch(/^order/)
    const row = ['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'].map((el, i) => `<text x="${15 + i * 33}" y="30">${el}</text><text x="${15 + i * 33}" y="40">${i + 1}</text>`).join('')
    expect(tableCounts(row, ['O'])).toMatch(/draws 8 counts/)
    expect(tableCounts('<text x="81" y="30">B</text><text x="81" y="40">3</text><text x="180" y="30">O</text>', ['O'])).toBeNull()
    expect(tableCounts('<text x="81" y="30">B</text><text x="180" y="30">O</text><text x="180" y="40">6</text>', ['O'])).toMatch(/O's count/)
  })
  it('a picture of the screen molecule counts as naming it (review M1, plant 3a)', () => {
    const card = { ...cardFor('bond-order', g43.state)!, picture: { kind: 'levels', diagram: 'unmixed', species: 'o2', filled: true, bands: true } } as unknown as Card
    expect(speciesIn(worked(card))).toContain('o2')
    expect(bondOrdersIn(worked(card)).length).toBeGreaterThan(0)
  })
  it('the hold rows are the plan\'s, not the code\'s: a row the code drops would fail the hold test', () => {
    expect(HOLD_ROWS.length).toBeGreaterThan(30)
    for (const r of HOLD_ROWS) expect(r.row).toMatch(/^(§|terms-draft|lead ruling|review)/)
  })
})

describe('fix round 1 (design r1 and learning review)', () => {
  const each = (pred: (c: Ctx, id: MoTermId, card: Card) => string | null) => {
    const bad: string[] = []
    for (const c of ALL)
      for (const id of IDS) {
        const card = cardFor(id, c.state)
        if (!card) continue
        const why = pred(c, id, card)
        if (why) bad.push(`${c.name} / ${id}: ${why}`)
      }
    return bad
  }
  it('no card shows an empty example anywhere (lead ruling)', () => {
    expectNone(each((_c, _id, card) => (card.example.trim() ? null : 'empty example')))
  })
  it('G4.1 and QT2: the bonding and antibonding examples name no level, star or shape (learning B1, M3)', () => {
    const bad = each((c, id, card) => {
      if (!isOpen(c, 'G4.1', 'item:QT2') || (id !== 'bonding' && id !== 'antibonding')) return null
      const want = id === 'bonding' ? 'Two orbitals that combine in phase make a bonding orbital, with more electron density between the nuclei.' : 'Two orbitals that combine out of phase make an antibonding orbital, with a node between the nuclei.'
      if (card.example !== want) return `example "${card.example}"`
      if (id === 'bonding' && card.note) return 'keeps its star note'
      if (id === 'antibonding' && card.also) return 'keeps its star also line'
      return null
    })
    expectNone(bad)
  })
  it('on a 1s screen the bonding and antibonding examples name no level on the board (lead ruling)', () => {
    const bad = each((c, id, card) => {
      if (id !== 'bonding' && id !== 'antibonding') return null
      return c.species.some((k) => fact(k).order === '1s') && /[σπ]/.test(card.example) ? `names a level: "${card.example}"` : null
    })
    expectNone(bad)
  })
  it('the bond order keep-in-mind: never empty (G4.4 excepted), its 0 line only where the screen bond order is not 0', () => {
    const bad = each((c, id, card) => {
      if (id !== 'bond-order') return null
      if (isOpen(c, 'G4.4')) return null
      if (!card.note) return 'empty note'
      const zero = c.species.some((k) => KEY[k] && fact(k).bondOrder === 0)
      if (zero && /bond order of 0/.test(card.note)) return 'names 0 on a bond order 0 screen'
      if (!zero && !/A bond order of 0 means the 2 atoms do not bond\./.test(card.note)) return 'lost its 0 line'
      return null
    })
    expectNone(bad)
  })
  it('a table picture writes no valence count for an atom on screen or asked (learning B2, R2-M1: reads every drawn number)', () => {
    const bad = each(CARD_CHECKS.table)
    expectNone(bad)
  })
  it('while the sort is open no card puts an orbital name and bonding or antibonding together anywhere on it (review R2-M2)', () => {
    const bad = each(CARD_CHECKS.sort)
    expectNone(bad)
  })
  it('no "(S17)"-style source and no [TBD in any card field, and no line is held back from the scan', () => {
    const bad = each((_c, _id, card) => {
      const t = [card.name, card.also ?? '', card.means, card.example, card.note ?? '', card.pictureLabel].join(' | ')
      return /\(S\d+\)|\[TBD/.test(t) ? t.match(/\(S\d+\)|\[TBD[^\]]*\]?/)![0] : null
    })
    expectNone(bad)
    expect(Object.keys(CARD_HELD)).toEqual([])
  })
  it('the One each before pairing card has its keep-in-mind (learning m3)', () => {
    expect(MO_TERM_CARDS.hund.note).toBe('Putting one electron in each orbital first leaves the most unpaired electrons, and that is the lowest-energy way to fill orbitals at the same energy.')
  })
  it('the period 3 configurations match OpenStax 2e 6.4 (Na, Mg, Al quoted; Si, P, Cl, Ar from its "analogous" line and Example 6.10)', () => {
    // hand key, typed from OS 2e 6.4 (fetched 2026-11-27): outer shell of each period 3 atom, inner shells [Ne]
    const KEY3: Record<string, [number, number[]]> = { Na: [1, [0, 0, 0]], Mg: [2, [0, 0, 0]], Al: [2, [1, 0, 0]], Si: [2, [1, 1, 0]], P: [2, [1, 1, 1]], Cl: [2, [2, 2, 1]], Ar: [2, [2, 2, 2]] }
    const FULL: Record<string, string> = { Na: '1s^2 2s^2 2p^6 3s^1', Mg: '1s^2 2s^2 2p^6 3s^2', Al: '1s^2 2s^2 2p^6 3s^2 3p^1' }
    const seen = new Set<string>()
    for (const c of ALL)
      for (const id of IDS) {
        const card = cardFor(id, c.state)
        if (!card) continue
        for (const [el, cfg] of Object.entries(FULL)) if (new RegExp(`\\b${Object.keys(ATOM_NAMES).find((n) => ATOM_NAMES[n]!.el === el)}\\b is 1s`, 'i').test(card.example)) {
          expect(card.example, `${id}`).toContain(cfg)
          seen.add(el)
        }
        const pics = card.picture.kind === 'boxes' ? [card.picture] : card.picture.kind === 'atoms' ? [card.picture.a, card.picture.b] : []
        for (const p of pics as { el?: string; groups: { label: string; e: number[] }[] }[]) {
          if (!p.el || !(p.el in KEY3)) continue
          const [s3, p3] = KEY3[p.el]!
          for (const g of p.groups) {
            if (g.label === '3s') expect(g.e, `${id} ${p.el} 3s`).toEqual([s3])
            if (g.label === '3p') expect([...g.e].sort().reverse(), `${id} ${p.el} 3p`).toEqual([...p3].sort().reverse())
          }
          seen.add(p.el)
        }
      }
    expect([...seen].sort()).toEqual(['Al', 'Ar', 'Cl', 'Mg', 'Na', 'P', 'Si'])
  })
  it('the atom-pair pictures name each atom and carry the magnet (design r1)', () => {
    const bad = each((_c, id, card) => {
      if (id !== 'paramagnetic' && id !== 'diamagnetic') return null
      if (card.picture.kind === 'boxes') return 'atom pair drawn as one atom\'s boxes'
      if (card.picture.kind === 'atoms') {
        const svgText = termPicture(card.picture, card.pictureLabel)
        if (!/data-magnet="para"/.test(svgText) || !/data-magnet="dia"/.test(svgText)) return 'no magnets'
        if (!/data-atom=/.test(svgText)) return 'no atom names'
      }
      return null
    })
    expectNone(bad)
  })
  it('every picture sits in the picture well with one label, and every sign glyph is 11 px or more', () => {
    for (const c of [...GUIDED.slice(0, 300), ...FOUND, ...PRACTICE.slice(0, 6)])
      for (const id of IDS) {
        const card = cardFor(id, c.state)
        if (!card) continue
        const html = termPicture(card.picture, card.pictureLabel)
        expect(html, `${c.name} ${id}`).toMatch(/^<div class="mb-term-pic" data-pic="[a-z]+" role="img" aria-label="[^"]+"><svg [^>]*aria-hidden="true"/)
        for (const m of html.matchAll(/data-sign="[+−]"[^>]*font-size="([\d.]+)"/g)) expect(Number(m[1]), `${c.name} ${id} glyph`).toBeGreaterThanOrEqual(11)
        for (const m of html.matchAll(/<text [^>]*font-size="([\d.]+)"[^>]*>([^<]*)</g)) if (m[2]!.trim()) expect(Number(m[1]), `${c.name} ${id} "${m[2]}"`).toBeGreaterThanOrEqual(9.5)
      }
  })
})

describe('fix round 2 pictures (design r2)', () => {
  const spin = { kind: 'spin', refused: { from: '3s', to: '3p' } } as const
  it('the refused arrow plays the drop on ease then the kit mb-no, from the per-side settle; Lite and Still draw the end frame', () => {
    const beside = termPicture(spin, 'x', { tier: 'full', side: 'beside' })
    const sheet = termPicture(spin, 'x', { tier: 'full', side: 'sheet' })
    expect(beside).toMatch(/mb-no var\(--t-enter\) var\(--ease\)/)
    expect(beside).toMatch(/var\(--mo-term-settle-beside\)/)
    expect(sheet).toMatch(/var\(--mo-term-settle-sheet\)/)
    expect(beside).not.toMatch(/<animate|<set /)
    for (const tier of ['lite', 'still'] as const) expect(termPicture(spin, 'x', { tier, side: 'beside' })).not.toMatch(/animation/)
    expect(termPicture(spin, 'x')).not.toMatch(/animation/)
  })
  it('two diagrams carry their names, the bands the card sets (R3-B1) and rings, and stack in a narrow well', () => {
    const two = { kind: 'two', a: { kind: 'levels', diagram: '1s', species: 'h2-m1', filled: true, bands: true }, b: { kind: 'levels', diagram: '1s', species: 'he2-p1', filled: true, bands: true } } as const
    const wide = termPicture(two, 'x', { width: 320 })
    const narrow = termPicture(two, 'x', { width: 260 })
    expect(wide).toMatch(/data-name="h2-m1"/)
    expect(wide).toMatch(/data-name="he2-p1"/)
    expect(wide).toMatch(/mo-tp-hatch/)
    const vb = (h: string) => /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(h)!.slice(1).map(Number)
    expect(vb(wide)[0]!).toBeGreaterThan(vb(wide)[1]!)
    expect(vb(narrow)[1]!).toBeGreaterThan(vb(narrow)[0]!)
    expect(vb(narrow)[0]!).toBeLessThanOrEqual(160)
  })
  it('the count boxes say Bonding electrons and Antibonding electrons, and sign glyphs use the deep phase colors', () => {
    const counts = termPicture({ kind: 'counts', pairs: [[6, 2]] }, 'x')
    expect(counts.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).toMatch(/Bonding electrons .*Antibonding electrons/)
    const lobes = termPicture({ kind: 'combine', pair: 's-s', sign: 'opposite', result: 'mo' }, 'x')
    for (const m of lobes.matchAll(/<text [^>]*data-sign="([+−])"[^>]*>/g)) expect(m[0]).toMatch(m[1] === '+' ? /var\(--phase-plus-deep\)/ : /var\(--phase-minus-deep\)/)
  })
  it('the out-of-phase sum is the ink2 center line, with no phase color', () => {
    const waves = termPicture({ kind: 'waves' }, 'x')
    const out = waves.slice(waves.indexOf('Out of phase'))
    expect(out).toMatch(/data-sum="zero"[^>]*stroke="var\(--ink-2\)"/)
  })
})

describe('card text (design r2)', () => {
  it('a written configuration stays on one line with its parens', async () => {
    const { decorateHtml } = await import('../src/modules/mo/terms')
    const { markup } = await import('../src/modules/mo/words')
    expect(decorateHtml('<p>Both are (σ1s)^2(σ*1s)^1 with bond order ½.</p>', markup)).toMatch(/<span style="white-space:nowrap">\(<span class="mo-orb">/)
  })
})

describe('design r3 polish', () => {
  /** Every rect, circle and absolute path point a picture draws, inside its viewBox (a 1 px stroke allowed). */
  function outside(html: string): string | null {
    const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(html)
    if (!vb) return null
    const [W, H] = [Number(vb[1]), Number(vb[2])]
    const body = html.replace(/<g transform="[^"]*">[\s\S]*?<\/g>/g, '').replace(/<defs>[\s\S]*?<\/defs>/g, '')
    for (const m of body.matchAll(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)) {
      const [x, y, w, h] = m.slice(1).map(Number) as [number, number, number, number]
      if (x < -1 || y < -1 || x + w > W + 1 || y + h > H + 1) return `rect ${m[0]} outside ${W}x${H}`
    }
    for (const m of body.matchAll(/<circle cx="(-?[\d.]+)" cy="(-?[\d.]+)" r="([\d.]+)"/g)) {
      const [x, y, r] = m.slice(1).map(Number) as [number, number, number]
      if (x - r < -1 || y - r < -1 || x + r > W + 1 || y + r > H + 1) return `circle ${m[0]} outside ${W}x${H}`
    }
    return null
  }
  it('every picture of every card stays inside its viewBox', () => {
    const bad = new Set<string>()
    for (const c of [...GUIDED.filter((_, i) => i % 5 === 0), ...FOUND, ...PRACTICE, ...FREE])
      for (const id of IDS) {
        const card = cardFor(id, c.state)
        if (!card) continue
        for (const width of [undefined, 242]) {
          const why = outside(termPicture(card.picture, card.pictureLabel, { width }))
          if (why) bad.add(`${id} ${card.picture.kind}: ${why}`)
        }
      }
    expectNone([...bad])
  })
  it('a planted bar past the edge is caught', () => {
    expect(outside('<svg viewBox="0 0 280 100"><rect x="146" y="2" width="150" height="8"/></svg>')).not.toBeNull()
  })
  it('two diagrams stack only under the 268 px they are drawn at, with a rule between them', () => {
    const two = { kind: 'two', a: { kind: 'levels', diagram: '1s', species: 'h2-m1', filled: true }, b: { kind: 'levels', diagram: '1s', species: 'he2-p1', filled: true } } as const
    const vbw = (h: string) => Number(/viewBox="0 0 ([\d.]+)/.exec(h)![1])
    expect(vbw(termPicture(two, 'x', { width: 278 }))).toBe(268)
    const stacked = termPicture(two, 'x', { width: 242 })
    expect(vbw(stacked)).toBeLessThan(200)
    expect(stacked).toMatch(/data-rule="between"/)
  })
  it('lobes and spheres carry the white highlight; the atom pair is 300 wide or less; boxes rise 34', () => {
    expect(termPicture({ kind: 'combine', pair: 's-s', sign: 'same', result: 'mo' }, 'x')).toMatch(/data-highlight/)
    expect(termPicture({ kind: 'sp' }, 'x')).toMatch(/data-highlight/)
    const atoms = termPicture({ kind: 'atoms', a: { el: 'Al', name: 'Aluminum', groups: [{ label: '3s', e: [2] }, { label: '3p', e: [1, 0, 0] }], magnet: 'para' }, b: { el: 'Ar', name: 'Argon', groups: [{ label: '3s', e: [2] }, { label: '3p', e: [2, 2, 2] }], magnet: 'dia' } }, 'x')
    expect(Number(/viewBox="0 0 ([\d.]+)/.exec(atoms)![1])).toBeLessThanOrEqual(300)
    const boxes = termPicture({ kind: 'boxes', groups: [{ label: '1s', e: [2] }, { label: '2s', e: [2] }, { label: '2p', e: [2, 2, 2] }, { label: '3s', e: [1] }] }, 'x')
    const ys = [...boxes.matchAll(/<rect x="[\d.]+" y="([\d.]+)" width="26"/g)].map((m) => Number(m[1]))
    const levels = [...new Set(ys)].sort((a, b) => b - a)
    for (let i = 1; i < levels.length; i++) expect(levels[i - 1]! - levels[i]!).toBe(34)
  })
  it('the core lines sit at least 22 px apart, and the 2s block is filled', () => {
    const core = termPicture({ kind: 'levels', diagram: '2s', species: null, filled: false, core: true }, 'x')
    const ys = [...core.matchAll(/data-core="(\d[\d.]*)"/g)].map((m) => Number(m[1]))
    expect(ys.length).toBe(2)
    expect(Math.abs(ys[0]! - ys[1]!)).toBeGreaterThanOrEqual(22)
    expect((core.match(/<path d="M[\d.]+ [\d.]+ L[\d.]+ [\d.]+ L[\d.]+ [\d.]+ Z" fill="var\(--butter\)"/g) ?? []).length).toBeGreaterThanOrEqual(8)
  })
  it('the count boxes set both titles on two lines at one height and both counts on one baseline', () => {
    const counts = termPicture({ kind: 'counts', pairs: [[6, 2]] }, 'x')
    const t = [...counts.matchAll(/<text x="[\d.]+" y="([\d.]+)"[^>]*>([^<]+)</g)].map((m) => ({ y: Number(m[1]), s: m[2]! }))
    const y = (s: string) => t.filter((x) => x.s === s).map((x) => x.y)
    expect(y('Bonding')).toEqual(y('Antibonding'))
    expect(new Set(y('electrons')).size).toBe(1)
    expect(y('6')).toEqual(y('2'))
  })
})

describe('learning round 3 (R3-B1): no banded diagram, counts line or bonding words in a picture on the sort', () => {
  it('while G4.1 or QT2 is open no card picture has bands, counts, the hatch or the words bonding or antibonding', () => {
    const bad: string[] = []
    for (const c of ALL) {
      if (!isOpen(c, 'G4.1', 'item:QT2')) continue
      for (const id of IDS) {
        const card = cardFor(id, c.state)
        if (!card) continue
        const why = CARD_CHECKS.bands(c, id, card)
        if (why) bad.push(`${c.name} / ${id}: ${why}`)
      }
    }
    expectNone(bad)
  })
})

// M-MAP (lead 2026-11-28, learning review B2): while a placement probe runs, the terms of its block's unfinished
// lessons stay plain and their cards shut, so no card answers what the probe tests
describe('M-MAP: no term card answers a running probe', () => {
  const probeAt = (lesson: LessonId, entry: string, step: SubStep, solved: string[]): State => ({
    ...initialState('lessons', solved),
    lesson,
    set: 'main',
    entry,
    species: entry,
    step,
    ladder: { main: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known: false } },
  })
  it('P3 in L11: s-p mixing and MO configuration stay shut until the probe ends', () => {
    const s = probeAt('L11', 'b2', 'G3', ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'])
    setProbeStatus({ probe: 'P3', lessons: ['L9', 'L10', 'L11'], hints: false, shorts: true })
    try {
      expect(cardFor('sp-mixing', s)).toBeNull()
      expect(cardFor('mo-config', s)).toBeNull()
      expect(plainTerms(s)).toEqual(expect.arrayContaining(['sp-mixing', 'mo-config']))
    } finally {
      setProbeStatus(null)
    }
    const after = { ...s }
    expect(cardFor('sp-mixing', after)).not.toBeNull()
  })
  it('P2 in L8: the equal-energy card stays shut during B2\'s fill', () => {
    const s = probeAt('L8', 'b2', 'G3', ['L0', 'L1', 'L2', 'L3', 'L4', 'L5'])
    setProbeStatus({ probe: 'P2', lessons: ['L6', 'L7', 'L8'], hints: false, shorts: true })
    try {
      expect(cardFor('degenerate', s)).toBeNull()
    } finally {
      setProbeStatus(null)
    }
  })
})

// M-FOUND (lead 2026-11-28; code review of fix round 3, finding 1): the holds read the parts foundations really stores
// (F1-I q1 and q2, F1-5 flip and tap, F2-1 s and ss, F1-6 count, names and sort), so each case builds its state with
// the real actions, never hand-written answer keys.
describe('M-FOUND (lead 2026-11-28): holds on states made by the real foundations actions', async () => {
  const F = await import('../src/modules/mo/actions')
  const entryIn = (lesson: LessonId, phase: Phase, entry: string, setup?: string) => {
    const base: State = { ...initialState('lessons', [], 'full'), lesson, set: 'main', ladder: { main: { phase, streak: { count: 0, on: [] }, coverage: [], known: false } } }
    const s = F.openFoundEntry(base, entry, () => 0)
    return setup ? { ...s, draft: { ...s.draft, setup: { kind: 'choice' as const, value: setup } } } : s
  }
  it('F1-I: after Q1 the node card is held while Q2 (where the node is) is open', () => {
    let s = entryIn('L1', 'independent', 'item:F1-I', 'anti-l')
    s = F.foundAnswer(s, { item: 'F1-I', part: 'q1' }, { kind: 'choice', value: 'antibonding' })
    expect(F.openPart(s)?.id).toBe('q2')
    expect(cardFor('node', s)).toBeNull()
  })
  it('F1-5: after the flip the node card is held while the tap is open', () => {
    let s = entryIn('L1', 'faded', 'item:F1-5')
    expect(s.screen).toBe('F1-5')
    s = F.foundAct(s, 'flip')
    expect(F.openPart(s)?.id).toBe('tap')
    expect(cardFor('node', s)).toBeNull()
  })
  it('F2-1: bonding and antibonding are held while σ1s is placed; antibonding stays held for σ*1s, then both open', () => {
    let s = entryIn('L2', 'worked', 'h2')
    expect(s.screen).toBe('F2-1')
    expect(cardFor('bonding', s)).toBeNull()
    expect(cardFor('antibonding', s)).toBeNull()
    s = F.foundAnswer(s, { screen: 'F2-1', part: 's' }, { kind: 'choice', value: 'below' })
    expect(F.openPart(s)?.id).toBe('ss')
    expect(cardFor('antibonding', s)).toBeNull()
    s = F.foundAnswer(s, { screen: 'F2-1', part: 'ss' }, { kind: 'choice', value: 'above' })
    expect(F.openPart(s)).toBeNull()
    expect(cardFor('antibonding', s)).not.toBeNull()
  })
  it('F1-6: bonding and antibonding are held while the label sort is open', () => {
    let s = entryIn('L1', 'faded', 'item:F1-6')
    s = F.foundAnswer(s, { screen: 'F1-6', part: 'count' }, { kind: 'choice', value: '2' })
    s = F.foundNext(s)
    expect(F.openPart(s)?.id).toBe('sort')
    expect(cardFor('bonding', s)).toBeNull()
    expect(cardFor('antibonding', s)).toBeNull()
  })
})

// ---- M-PRACTICE (W5): the exercise sheet's screens join every sweep above (ALL is read when the tests run): each sheet
// at each stage, its open parts' kinds as their union (terms-and-nav §3 "Practice item"), registered for the term rules
// the way the practice part registers them (practice/status.ts)
import { openKinds, openSheet, answer as sheetAnswer, checkFill as sheetFill, rightOf as sheetRight, asked as sheetAsked, settled as sheetSettled } from '../src/modules/mo/practice/sheet'
import { knownOf } from '../src/modules/mo/practice/pool'
import { setPracticeStatus } from '../src/modules/mo/practice/status'
import { fill as engineFill } from '../src/chem/mo'

function sheetScreens(): Ctx[] {
  const out: Ctx[] = []
  const known = knownOf(LESSON_IDS.filter((x) => x.startsWith('L')))
  for (const key of ['h2-m1', 'he2-p1', 'li2', 'be2-p1', 'b2', 'c2', 'n2-m2', 'o2', 'o2-p1', 'f2-m1', 'c2-p4', 'n2-p2']) {
    let sh = openSheet(key, known)
    for (let stage = 0; stage <= 7; stage++) {
      const open = openKinds(sh)
      const state: State = { ...initialState('practice', LESSON_IDS.filter((x) => x.startsWith('L')), 'full'), entry: key, species: key }
      setPracticeStatus(state, { open, species: [key] })
      out.push({ name: `practice sheet ${key} stage ${stage} (open ${open.join(',')})`, state, open: new Set(open), lesson: null, species: [key], atoms: [elementOf(key)!] })
      // answer the next part right
      const p = ([1, 2, 3, 4, 5, 6, 7] as const).find((q) => sheetAsked(sh, q) && !sheetSettled(sh, q))
      if (!p) break
      if (p === 3) { const pk = parseMoKey(key); if (pk.ok) sh = sheetFill(sh, engineFill(pk.s).fill).sheet }
      else while (!sheetSettled(sh, p)) sh = sheetAnswer(sh, p, sheetRight(sh, p)!).sheet
    }
  }
  return out
}
ALL.push(...sheetScreens())
// ---- end M-PRACTICE

// ---- M-SRC fix round 1 (review w5-msrc-code M1): no card draws a magnet beside a bond order 0 species. OS 8.4: Be2 and
// Ne2 "do not exist" and helium "exists as discrete atoms" (plan SOURCES-2026-11-30 §Q36); the lead ruled the magnet off
// every bond order 0 species (BUILD-LOG 2026-11-30), and flow.ts BOND_ORDER_0_MAGNET keeps it off the head.
describe('M-SRC: no magnet beside a bond order 0 species on a key-term card', () => {
  type Lv = { kind: 'levels'; species: string | null; magnet?: 'para' | 'dia' }
  const levelsOf = (p: unknown): Lv[] => {
    const x = p as { kind?: string; a?: unknown; b?: unknown }
    if (!x || typeof x !== 'object') return []
    if (x.kind === 'levels') return [x as Lv]
    if (x.kind === 'two') return [...levelsOf(x.a), ...levelsOf(x.b)]
    return []
  }
  // typed from the sources: He2 (OS 8.4: bond order "would be zero"), Be2 and Ne2 (OS 8.4: "a bond order of 0"), C2 4+ (S29)
  const BO0 = new Set(['he2', 'be2', 'ne2', 'c2-p4', 'h2-m2', 'li2-m2', 'b2-p2', 'f2-m2'])
  it('the sweep sees the magnetism cards with a magnet drawn (so a clean sweep means something)', () => {
    let drawn = 0
    for (const c of ALL) for (const id of ['paramagnetic', 'diamagnetic'] as const) drawn += levelsOf(cardFor(id, c.state)?.picture).filter((l) => l.magnet).length
    expect(drawn).toBeGreaterThan(10)
  })
  it('every screen: the paramagnetic and diamagnetic cards draw no magnet beside He2, Be2, Ne2 or another bond order 0 species', () => {
    const bad = new Set<string>()
    for (const c of ALL) for (const id of ['paramagnetic', 'diamagnetic'] as const) {
      for (const l of levelsOf(cardFor(id, c.state)?.picture)) if (l.magnet && l.species && BO0.has(l.species)) bad.add(`${id}: ${l.species} with a ${l.magnet} magnet (first on ${c.name})`)
    }
    expect([...bad]).toEqual([])
  })
})

// W6 3R10 (BUILD-LOG:337): open()'s deferred view.term write (a frame, backed by a 100 ms timer) is cancelled when the
// part unmounts, so it never writes to a dead store.
import { afterFrame } from '../src/modules/mo/terms'
describe('the deferred term write (W6 3R10)', () => {
  const fakeFrames = () => {
    const frames = new Map<number, () => void>()
    let n = 0
    const g = globalThis as unknown as { requestAnimationFrame: (f: () => void) => number; cancelAnimationFrame: (id: number) => void }
    const saved = { raf: g.requestAnimationFrame, caf: g.cancelAnimationFrame }
    g.requestAnimationFrame = (f) => (frames.set(++n, f), n)
    g.cancelAnimationFrame = (id) => void frames.delete(id)
    return { frames, restore: () => ((g.requestAnimationFrame = saved.raf), (g.cancelAnimationFrame = saved.caf)) }
  }
  it('writes once, on the frame or the timer, whichever comes first', async () => {
    const f = fakeFrames()
    try {
      let writes = 0
      afterFrame(new AbortController().signal, () => writes++, 20)
      for (const go of [...f.frames.values()]) go()
      await new Promise((r) => setTimeout(r, 40))
      expect(writes).toBe(1)
    } finally {
      f.restore()
    }
  })
  it('an unmount before the frame and the timer cancels both: nothing writes', async () => {
    const f = fakeFrames()
    try {
      let writes = 0
      const unmount = new AbortController()
      afterFrame(unmount.signal, () => writes++, 20)
      unmount.abort()
      expect(f.frames.size).toBe(0)
      await new Promise((r) => setTimeout(r, 40))
      expect(writes).toBe(0)
    } finally {
      f.restore()
    }
  })
})

// W6 words review M2 (X-06): the lessons call the action "Flip the sign" (w.f1-5.btn.flip), so no card gives it a
// second name ("turn one around")
describe('one name for flipping a sign (W6 words M2)', () => {
  it('no card says "turn ... around"', () => {
    const all = JSON.stringify(MO_TERM_CARDS)
    expect(all).not.toMatch(/\b[Tt]urn(ing|ed)?\b[^."]*\baround\b/)
    expect(all).toMatch(/Flip the sign of one/)
  })
})

// W6 chemistry minor 2 (reviews/w6-chem.md): bond order ranks bond length and energy only between the same two elements
// (measured: Be2+ 196 kJ/mol beats Li2 105), so the cards' rule lines say so, not only their examples
describe('the bond length and energy rule names the same two elements (W6 chem minor 2)', () => {
  it('the headline of both cards and the energy note', () => {
    expect(MO_TERM_CARDS['bond-length'].means).toMatch(/same two elements/)
    expect(MO_TERM_CARDS['bond-energy'].means).toMatch(/same two elements/)
    expect(JSON.stringify(MO_TERM_CARDS['bond-energy'])).toMatch(/For the same two elements, bond energy goes up/)
  })
})

// W6-L29 (reviews/w4b-mterms-design-r3.md): a step change closes the card (M-0017), also in the frame between the press
// and open()'s deferred view.term write, when view.term is still null on both sides of the change
import { termCloses } from '../src/modules/mo/terms'
describe('the term card closes on a step change before its first frame (W6-L29)', () => {
  const base: State = { ...initialState('lessons'), lesson: 'L4', step: 'G4.2', species: 'o2', entry: 'o2' }
  it('view.term still null: a new step, species or mode closes it', () => {
    expect(termCloses({ ...base, step: 'G4.3' }, base, 'bonding')).toBe(true)
    expect(termCloses({ ...base, species: 'n2', entry: 'n2' }, base, 'bonding')).toBe(true)
    expect(termCloses({ ...base, mode: 'practice' }, base, 'bonding')).toBe(true)
  })
  it('a store write on the same screen leaves it open', () => {
    expect(termCloses({ ...base, answers: { x: { tries: 1, right: true, answer: null, given: false } } }, base, 'bonding')).toBe(false)
  })
  it('once view.term is written, only clearing it closes the card (as before)', () => {
    const shown = { ...base, view: { ...base.view, term: 'bonding' } }
    expect(termCloses({ ...shown, answers: {} }, shown, 'bonding')).toBe(false)
    expect(termCloses({ ...shown, view: { ...shown.view, term: null } }, shown, 'bonding')).toBe(true)
  })
})

// W6-L28: the refused arrow's keyframes live in mo.css, at motion.px.hop, and no picture writes a <style>
import { motion as W6_MOTION } from '../src/theme/tokens'
describe('the term pictures write no style sheet (W6-L28)', () => {
  it('mo.css holds mo-term-drop at px.hop and mo-term-show; no picture carries a <style>', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(new URL('../src/modules/mo/mo.css', import.meta.url), 'utf8')
    expect(css).toContain(`@keyframes mo-term-drop { from { opacity: 0; translate: 0 -${W6_MOTION.px.hop}px; }`)
    expect(css).toContain('@keyframes mo-term-show')
    for (const id of Object.keys(MO_TERM_CARDS)) {
      const c = MO_TERM_CARDS[id as keyof typeof MO_TERM_CARDS]
      expect(termPicture(c.picture, c.pictureLabel, { tier: 'full', side: 'beside', width: 278 }), id).not.toContain('<style')
    }
  })
})
