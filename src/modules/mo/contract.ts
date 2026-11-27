// What the shell may import from the MO module besides its top component: the names of its tabs, the
// saved list and the prefixes of its saved ids, and the kinds of haptic it asks for. Plain values and
// types with no imports, so a route that reads them does not pull the module into the native bundle.
// W0 hooks (2026-11-26): frozen. A change goes through the lead.

/** The tab the module opens in. Each has a route in src/app/mo/. */
export type Mode = 'lessons' | 'waves' | 'build' | 'practice'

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
