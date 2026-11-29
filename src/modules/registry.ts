// Every card on the home screen; each one has a route in src/app/. The Lewis module has three:
// its guided molecules, its shapes quiz and its exercises. Each card has its own saved list.
// To add a module: build it under src/modules/<id>/, add a route file, and add an entry here.
import type { Href } from 'expo-router'

import { EXERCISES } from '@/chem/exercises'
import { PROBLEMS } from '@/chem/problems'
import { ALL_CASES } from '@/chem/vsepr'
import { MO_LESSONS } from '@/modules/mo/contract'

/** The picture on a card. `water` is the water molecule every Lewis card shows. The MO card shows H2's 1s
 *  diagram in three states: the two atoms and the two electrons in a bank (`mo-bank`), the same with two empty
 *  levels (`mo-bars`), and both electrons on the lower level (`mo-filled`). */
export type CardMark = 'water' | 'mo-bank' | 'mo-bars' | 'mo-filled'

export interface ModuleInfo {
  id: string
  route: Href
  title: string
  /** One or two plain sentences: what the student does in this module. */
  summary: string
  /** How many problems it has, for the progress line on its card. */
  problems: number
  problemWord: string
  // The rest are pure functions of the card's saved ids. A card without them shows the water molecule, counts
  // every saved id, has no next line, and its button says "Open".
  /** Which picture the card shows. */
  mark?: (ids: readonly string[]) => CardMark
  /** How many of `problems` are finished. */
  finished?: (ids: readonly string[]) => number
  /** The line under the meter that names what comes next, or null for none. */
  next?: (ids: readonly string[]) => string | null
  /** The word on the card's button. */
  action?: (ids: readonly string[]) => string
}

// The MO card reads the lesson ids it saves: "L4" is lesson 4 known (the saved id grammar, MO plan
// platform.md §3.4). Only contract.ts may be imported from the module, so the card matches ids against
// MO_LESSONS instead of calling the module's own parser.
const known = (ids: readonly string[], id: string) => ids.includes(id)
/** Lessons 1 to 14 finished; the ready check (L0) is not counted. */
export function moFinished(ids: readonly string[]): number {
  return MO_LESSONS.filter((l) => l.id !== 'L0' && known(ids, l.id)).length
}
/** The mark asks lesson 3's question before it shows its answer: no levels until lesson 2 is finished, empty
 *  levels until lesson 3 is, then H2 filled (plan C-practice terms-and-nav.md §9.2). */
export function moMark(ids: readonly string[]): CardMark {
  if (known(ids, 'L3')) return 'mo-filled'
  if (known(ids, 'L2')) return 'mo-bars'
  return 'mo-bank'
}
/** A lesson id: a lesson known ("L4") or a species finished inside one ("L4:he2-p1"), for the lessons of MO_LESSONS
 *  only, so "L15" or "L01" is not one (M-MAP, W5: BUILD-LOG follow-up of the moNext fix). */
const isLessonId = (id: string) => MO_LESSONS.some((l) => id === l.id || id.startsWith(`${l.id}:`))
/** The card's next line (plan C-practice words-draft.md w.home.next*, OQ-C-01). The ready check never blocks,
 *  so its line shows only on a first visit, while no lesson id is saved. After that the line names the
 *  lowest-numbered of lessons 1 to 14 not finished, even if L0 is missing (a student who opened Lesson 3
 *  first). A "Practice again" lesson coming first is session state the saved ids do not hold; the module's
 *  own lesson map shows it. */
export function moNext(ids: readonly string[]): string {
  if (!ids.some(isLessonId)) {
    return 'Start with the ready check: valence electrons and orbital boxes for H to Ne.'
  }
  const lesson = MO_LESSONS.find((l) => l.id !== 'L0' && !known(ids, l.id))
  if (!lesson) return 'All 14 lessons finished. Practice has every molecule and ion now.'
  return `Next: Lesson ${lesson.id.slice(1)}, ${lesson.title}`
}
/** "Start" while the next line is the ready check's (no lesson id saved), then "Continue", so the button says what the
 *  line says (M-MAP, W5: BUILD-LOG follow-up; practice ids alone leave the student on a first visit). */
export function moAction(ids: readonly string[]): string {
  return ids.some(isLessonId) ? 'Continue' : 'Start'
}

const ALL: ModuleInfo[] = [
  {
    id: 'lewis',
    route: '/lewis',
    title: 'Lewis structures and shapes',
    summary: "Count the valence electrons, bond the atoms on a 3D board, check every atom, then see the molecule's shape.",
    problems: PROBLEMS.length,
    problemWord: 'molecules',
  },
  {
    id: 'shapes',
    route: '/shapes',
    title: 'Shapes quiz',
    summary: 'See each electron geometry and molecular geometry as a 3D model, then name them from memory.',
    problems: ALL_CASES.length,
    problemWord: 'shapes',
  },
  {
    id: 'exercises',
    route: '/exercises',
    title: 'Exercises',
    summary: 'Work a molecule from start to finish without the guided steps: the electron count, the Lewis structure, both geometries, the bond angles and the dipoles.',
    problems: EXERCISES.length,
    problemWord: 'molecules',
  },
  {
    // Built and closed: it stays out of OPEN until the MO reviews are fixed (W-030). The card text is a
    // draft from the MO plan (C-practice terms-and-nav.md §9.2).
    id: 'mo',
    route: '/mo',
    title: 'Molecular orbitals',
    summary:
      'Build molecular orbital (MO) diagrams for two-atom molecules and ions, one skill per lesson: combine the atoms\' orbitals, fill them with electrons, then find the bond order and count the unpaired electrons.',
    problems: 14, // lessons L1 to L14; the ready check L0 is not counted
    problemWord: 'lessons',
    mark: moMark,
    finished: moFinished,
    next: moNext,
    action: moAction,
  },
]

/** The cards a student can open. A card that is built stays out of this list until its review findings are
 *  fixed: the MO card does now. The Lewis module has the same switch for its tabs (`OPEN_PARTS` in
 *  `src/modules/lewis/parts.ts`): change both together. Opening a card also moves its row in
 *  `scripts/lib/cards.mjs` from WAITING to CARDS (`tests/shell-cards.test.ts` fails until it does). */
const OPEN: readonly string[] = ['lewis', 'shapes', 'exercises']

/** Every card that is built, open or not. The home screen shows only MODULES. */
export const ALL_MODULES: readonly ModuleInfo[] = ALL
export const MODULES: ModuleInfo[] = ALL.filter((m) => OPEN.includes(m.id))
