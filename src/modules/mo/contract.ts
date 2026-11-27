// What the shell may import from the MO module besides its top component: the names of its tabs, the
// lessons and their titles, the saved list and the prefixes of its saved ids, and the kinds of haptic it
// asks for. Plain values and types with no imports, so a route that reads them does not pull the module
// into the native bundle.
// W0 hooks (2026-11-26): frozen. A change goes through the lead.

/** The tab the module opens in. Each has a route in src/app/mo/. */
export type Mode = 'lessons' | 'waves' | 'build' | 'practice'

/** The lessons in teaching order, with the titles from the plan's MO-PLAN.md §3 headings (L14 from
 *  A-ladder/ladder.md MO-L14). A lesson known is saved as its id. */
export const MO_LESSONS: readonly { readonly id: `L${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14}`; readonly title: string }[] = [
  { id: 'L0', title: 'Ready check' },
  { id: 'L1', title: 'In phase or out of phase' },
  { id: 'L2', title: 'The 1s diagram' },
  { id: 'L3', title: 'Fill the levels' },
  { id: 'L4', title: 'Bond order' },
  { id: 'L5', title: 'Unpaired electrons' },
  { id: 'L6', title: 'Two ways p orbitals combine' },
  { id: 'L7', title: 'Li2 and Be2' },
  { id: 'L8', title: 'Two orbitals at the same height' },
  { id: 'L9', title: 'Which diagram?' },
  { id: 'L10', title: 'Oxygen: Lewis structure vs MO diagram' },
  { id: 'L11', title: 'Write the MO configuration' },
  { id: 'L12', title: 'Add or take away an electron' },
  { id: 'L13', title: 'Compare a series' },
  { id: 'L14', title: 'Every step on your own' },
]

/** The one saved list, stored by the shell at chem-review:progress:mo. Ids inside it carry no "mo:" prefix. */
export const SAVED_LIST = 'mo'
/** The one saved place, stored by the shell at chem-review:place:mo. */
export const PLACE_ID = 'mo'

/** The prefixes of saved ids, up to and including the one ":" that ends them. A lesson known is "L<n>" or
 *  "X<n>", and a species finished inside a lesson is "L<n>:<moKey>". */
export const SAVED_PREFIX = {
  /** An exercise sheet finished with every asked part right on the first try. */
  exercise: 'x:',
  /** An exercise sheet finished with a missed part. */
  exerciseMissed: 'xm:',
  /** A series sheet finished. */
  series: 'xs:',
  /** A quiz row known. */
  quiz: 'q:',
} as const

/** The haptics the module asks for. Every kind is one the shell plays (src/shell/feel.ts). */
export type Feel = 'land' | 'bond' | 'refuse' | 'done' | 'tick'
