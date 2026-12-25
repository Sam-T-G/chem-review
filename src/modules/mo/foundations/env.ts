// What every foundations stage shares (M-FOUND, W4b): the store and its actions, the tier, the layout, the reveal
// state the panel reads (which reveal lines and cards have landed), and the cue shape a stage gives. Types and small
// helpers only.
import type { CueFrame } from '../../../kit/cue'
import type { Tier } from '../../../kit/motion'
import type { Answer, Ask, State } from '../actions'
import type { PartCtx } from '../plug'

/** What the panel shows that the store does not hold: reveal lines that have started (at C + 120 ms), cards that
 *  have arrived (+160 ms after a wrong answer, or after a shot's D), and a stage's live label. */
export type Ui = {
  shown: Set<string>
  cards: Set<string>
  /** True while a stage's film runs: Next and the choices wait, the hand hides. */
  busy: boolean
  /** The first try on the screen: the hand stops (D-0026). */
  tried: Set<string>
  /** When the screen opened (the hand waits 0.7 s, M-0006). */
  openedAt: number
  /** A label picked by a tap, waiting for the tap on its place (F1-6 part 3 on a phone, where the tray is in the panel). */
  picked: string | null
  /** W6 FD13: "More" was pressed on a short phone, so every how-to line of the screen shows. */
  howMore?: boolean
  /** M-RIGHT: the answer whose moment is running (foundations/right.ts): what leads on (the next part, Next) waits. */
  held?: string | null
  /** M-RIGHT: the newest right label drop of a label sort still open, so its why-line shows until the next drop. */
  lastLabel?: { key: string; label: string } | null
}

/** A stage's cue: the elements that glow, and what the hand acts out (never the answer, DS §4.12). */
export type CueSpec = {
  name: string
  glow: Element[]
  demo: { kind: 'none' } | { kind: 'point'; el: Element } | { kind: 'taps'; els: Element[] } | { kind: 'drag'; from: Element; to: Element[] }
}

export type Env = {
  ctx: PartCtx
  get: () => State
  set: (f: (s: State) => State) => void
  /** Commit an answer through foundAnswer, with the screen's reaction (reveal, card, haptic). */
  answer: (ask: Ask, value: Answer) => void
  tier: () => Tier
  phone: () => boolean
  /** How much larger the screen's element is drawn (a desktop, part.ts fitDesk; 1 on a phone): a distance on the page is
   *  this many times the stage's own px. */
  scale: () => number
  ui: Ui
  /** Paint the panel again (a reveal line or a card landed). */
  repaint: () => void
  /** Ms helpers that are 0 in Still. */
  wait: (ms: number) => Promise<void>
}

/** A screen family's board: it draws into the screen host, follows the store, and gives the cue. */
export type Stage = {
  /** The screens it draws. */
  screens: readonly string[]
  build: (host: HTMLElement, s: State) => void
  sync: (s: State, before: State) => void
  /** After an answer commits on a part (`key`): play the reveal; resolves when its shot ends. */
  committed?: (key: string, s: State, before: State) => Promise<void> | void
  /** M-RIGHT: the control a right answer on `key` pops in the shared moment, when the stage knows it better than the
   *  last press (foundations/right.ts). */
  rightAnchor?: (key: string, s: State) => Element | null
  cue: (s: State) => CueSpec | null
  stop: () => void
}

/** A box relative to the root box, grown by `pad`. */
export function haloOf(el: Element, root: DOMRect, pad = 5, radius = 12): CueFrame['halos'][number] | null {
  const r = el.getBoundingClientRect()
  if (r.width === 0 && r.height === 0) return null
  return { left: r.left - root.left - pad, top: r.top - root.top - pad, width: r.width + 2 * pad, height: r.height + 2 * pad, radius }
}
export const centerOf = (el: Element, root: DOMRect) => {
  const r = el.getBoundingClientRect()
  return { x: r.left - root.left + r.width / 2, y: r.top - root.top + r.height / 2 }
}

/** A hand round over `els` that never starts or ends on a right target (DS §4.12, FD5): a wrong one first, the right
 *  ones in the middle, a wrong one last (the first wrong again when there is only one). With no wrong target, no round. */
export function roundOf<T>(els: readonly T[], right: (el: T, i: number) => boolean): T[] {
  const wrong = els.filter((e, i) => !right(e, i))
  const good = els.filter((e, i) => right(e, i))
  if (!wrong.length) return []
  if (!good.length) return [...wrong]
  return wrong.length === 1 ? [wrong[0]!, ...good, wrong[0]!] : [wrong[0]!, ...good, ...wrong.slice(1)]
}

/** The haptic a committed answer gives, or null (DS §4.10: one per event). A wrong answer gives none (DS §9 D7); a
 *  part whose reveal is a shot gets the director's; F2-5's pick gets none, since H3.apart judges it after the fill
 *  (code review of fix round 3, finding 2). A placement or a label lands; anything else bonds. */
export function commitFeel(screen: string | null, key: string, right: boolean): 'bond' | 'land' | null {
  if (!right || screen === 'F2-5') return null
  const shot = ['F1-1', 'F1-2', 'F1-4', 'F1-5', 'F1-I', 'F1-P1', 'F1-P2', 'F1-P3', 'L6-pair'].includes(screen ?? '') && !key.endsWith(':count') && !key.endsWith(':sort')
  if (shot) return null
  return screen === 'F2-1' || key.endsWith(':labels') || key === 'item:label' ? 'land' : 'bond'
}

/** Text for an HTML attribute. */
export const attr = (x: string): string => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

/** W6 code review blocker 2: after a label dropped by Enter or Space, focus goes back to a label still in the tray (the
 *  screen or the panel), once the drop's repaint (and a right drop's moment) has drawn it. It stops when the student
 *  focuses something else, when no label is left (the part's own focus move takes Next), or after 4 s. */
export function refocusChip(ctx: PartCtx, host: () => HTMLElement | null): void {
  focusWhenShown(ctx, () => host()?.querySelector<HTMLElement>('.mo-fsortchip') ?? ctx.regions.panel.querySelector<HTMLElement>('.mo-fsortchip'))
}
/** While focus is lost to the page (the control a key acted on left in a redraw), focus `find()`'s element once it is
 *  drawn; stops when the student focuses something else, or after 4 s (W6 code review blockers 1 and 2). */
export function focusWhenShown(ctx: PartCtx, find: () => HTMLElement | null | undefined): void {
  const until = performance.now() + 4000
  const look = () => {
    if (ctx.signal.aborted || performance.now() > until) return
    const act = document.activeElement
    if (act && act !== document.body && act.isConnected) return
    const el = find()
    if (el) return el.focus({ preventScroll: true })
    requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
}
