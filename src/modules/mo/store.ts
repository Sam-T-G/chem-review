// The MO store: one per mount (plan platform.md §6.3), so a test makes a fresh one and a remount starts clean.
// It holds the current state and tells subscribers; every change goes through actions.ts. No DOM.
import type { State } from './actions'

export type Store = {
  getState: () => State
  /** Replace the state. Subscribers hear it when it is a new object. */
  set: (next: State) => void
  /** Apply an action: `store.update((s) => goTo(s, 'L4', 'h2'))`. */
  update: (action: (s: State) => State) => void
  /** Returns the unsubscribe. */
  subscribe: (listener: (s: State, before: State) => void) => () => void
}

export function createStore(initial: State): Store {
  let state = initial
  const listeners = new Set<(s: State, before: State) => void>()
  const set = (next: State) => {
    if (next === state) return
    const before = state
    state = next
    for (const l of [...listeners]) l(state, before)
  }
  return {
    getState: () => state,
    set,
    update: (action) => set(action(state)),
    subscribe: (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
  }
}
