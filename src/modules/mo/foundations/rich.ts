// M-EXTRAS: the key-term finder for the sentences of a foundations screen, set from outside this folder. foundations/
// may not import terms.ts (tests/mo-imports.test.ts), so the guided panel (ui/panel.ts, which may) hands its finder
// over at mount, the way map/status.ts hands the probe's status to terms.ts. Without it a sentence is plain markup.
import type { State } from '../actions'

export type FoundRich = {
  /** A new paint: the first use of each term on the screen becomes its button again. */
  screen: (s: State) => void
  /** A sentence as HTML: indices and charges as sub and sup, orbital names drawn, each term's first use a button. */
  html: (plain: string) => string
}
let impl: FoundRich | null = null

/** Set by ui/panel.ts at mount (null at teardown). */
export function setFoundRich(r: FoundRich | null): void {
  impl = r
}
/** The finder, or plain markup (`fallback`) when no panel has set one (the browser-free tests). */
export function foundRich(fallback: (plain: string) => string): FoundRich {
  return impl ?? { screen: () => {}, html: fallback }
}
