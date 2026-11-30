// What a practice screen asks, for the key-term cards (M-PRACTICE, W5; terms-and-nav.md §3 "Practice item": the union
// of the rows for the item's open parts; practice.md §10's map from each part to the open-question kind). The practice
// part registers each store state it writes with the parts still open and the species on screen; terms.ts reads it for
// that state only (the pattern of map/status.ts, held per state so a cached place is never stale). Pure.
import type { State } from '../actions'
import type { AskKind } from './items'

export type PracticeStatus = { open: readonly string[]; species: readonly string[] }
const BY_STATE = new WeakMap<State, PracticeStatus>()

/** The open-question kind terms.ts keys its hold rows by, for each kind of practice part (practice.md §10). */
export const OPEN_KIND: Readonly<Record<AskKind, readonly string[]>> = {
  valence: ['G1b'],
  order: ['G2', 'item:QT7'],
  fill: ['G3'],
  bo: ['G4.3'],
  tallies: ['item:QT2'],
  unpaired: ['G5.1'],
  magnetism: ['G5.2', 'item:QT8:2'],
  paired: ['item:QT15:1'],
  config: ['G6'],
  move: ['G3c.move'],
  dir: ['G3c.dir'],
  pair: ['item:QT1'],
  pairPic: ['item:QT1'],
  mistake: ['G3'],
  rule: ['G3'],
  stack: ['item:QT6'],
  charge: ['G4.3'],
  stronger: ['G7.2'],
  rank: ['G7.1'],
  stable: ['G7.2'],
  longest: ['G7.2'],
}

export function setPracticeStatus(s: State, status: PracticeStatus): void {
  BY_STATE.set(s, status)
}
/** The practice screen's open parts and species for this state, or null (not a practice screen). */
export function practiceStatusOf(s: State): PracticeStatus | null {
  return BY_STATE.get(s) ?? null
}
