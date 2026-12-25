// The dock (M-DIAG, W4b; board-and-sim.md §2.1, §3.8, §13.1 "Seam row layout"): the bank with its balls, sockets and
// count line, and the buttons "+ electron" (desktop only), "− electron", Undo and Clear. It paints `ctx.regions.dock`.
// On a phone from G3 on the dock element moves to the root's 56 px seam row under the board (DS §6.1 rule 1); its
// name and data-region stay. Markup only; board.ts wires the presses.
import { ICON } from '../../../kit/html'
import type { PartCtx } from '../plug'
import { orbMarkup } from './glyphs'

/** `tight` (desktop layout only): 0 every button in words, 1 the switch, Undo and Clear as icons, 2 all of them. */
export type DockLook = { phone: boolean; narrow: boolean; tight?: 0 | 1 | 2 }

/** How tight the desktop row is for a dock `width` px wide, with or without the what-if switch. The row's own widths:
 *  the bank 214, + and − electron 109 and 110, the switch 170, Undo 74, Clear 76, an icon 44, 10 between. */
export function dockTight(width: number, swap: boolean): 0 | 1 | 2 {
  if (width <= 0) return 0
  if (width >= (swap ? 802 : 622)) return 0
  return width >= (swap ? 616 : 562) ? 1 : 2
}
export type DockState = {
  /** Sockets: every electron the student places on this step (the bank plus the student's electrons on the board). */
  sockets: number
  bank: number
  /** The bank's line under the balls: the count, or an ion's charge tag until the first electron is placed (§2.10). */
  line: string
  /** The bank's accessible name carries both (§13.1 "The bank's line"). */
  label: string
  canRemove: boolean
  canUndo: boolean
  canClear: boolean
  /** Free build, period 2: the what-if switch and whether it shows the other order now (null: no switch). */
  swap?: boolean | null
  /** The bank glows as the step's cue (data-cue="bank") while it is the next action. */
  cue: boolean
}

/** The dock's markup for one step. The balls fill sockets from the first, the last ball is the one a press picks up. */
export function dockHtml(ctx: PartCtx, d: DockState, look: DockLook): string {
  const w = ctx.words
  const balls = Array.from({ length: d.sockets }, (_, i) => `<i class="mo-socket${i < d.bank ? ' has-ball' : ''}" data-i="${i}"><b class="mo-ball" data-bob></b></i>`).join('')
  // R3 (DIRECTION.md §3.1 Dock): on desktop the bank is a kit tile (.mb-tile) at the head of one centered row
  const bank = `<button type="button" data-key="dock:bank" class="mo-bank${look.phone ? '' : ' mb-tile'}${d.bank === 0 ? ' is-empty' : ''}" data-act="bank"${d.cue ? ' data-cue="bank"' : ''} aria-label="${w.markup(d.label)}"><span class="mo-balls">${balls}</span><span class="mo-bank-line" data-k="bank-line">${w.markup(d.line)}</span><span class="mo-bank-drop" aria-hidden="true">${w.html('w.board.bank-drop')}</span></button>`
  // M-GUIDED (DEMO-FIX review B1): Undo is the cue's target after a wrong G3c move, so it carries data-cue="undo"
  const btn = (act: string, label: string, icon: string | null, on: boolean) =>
    `<button type="button" data-key="dock:${act}" class="mb-btn mb-btn-soft mo-dock-btn${icon ? ' is-icon' : ''}" data-act="${act}"${act === 'undo' ? ' data-cue="undo"' : ''}${on ? '' : ' disabled'}${icon ? ` aria-label="${label}"` : ''}>${icon ?? label}</button>`
  const tight = look.phone ? 0 : (look.tight ?? 0)
  const remove = tight === 2 || look.narrow || (look.phone && d.swap !== null && d.swap !== undefined) ? btn('remove', w.html('w.board.remove'), '<b aria-hidden="true">−</b>', d.canRemove) : btn('remove', w.html('w.board.remove'), null, d.canRemove)
  const tools = look.phone
    ? `${remove}${btn('undo', w.html('w.board.undo'), ICON.undo, d.canUndo)}${btn('clear', w.html('w.board.clear'), ICON.clear, d.canClear)}`
    : `${btn('add', w.html('w.board.add'), tight === 2 ? '<b aria-hidden="true">+</b>' : null, d.bank > 0)}${remove}<span class="mo-dock-gap"></span>${btn('undo', w.html('w.board.undo'), tight ? ICON.undo : null, d.canUndo)}${btn('clear', w.html('w.board.clear'), tight ? ICON.clear : null, d.canClear)}`
  // on a phone the seam row has room for four 44 px buttons beside the bank, so the switch is an icon with its words as its name
  // at 320 wide (overflow only, board-and-sim.md §13.1) the row holds the bank and three buttons; there the switch
  // waits for free build's panel control row (W5), where §13.1 rule 1 puts the Fill switch on a phone
  const swap =
    d.swap === null || d.swap === undefined || look.narrow
      ? ''
      : look.phone || tight
        ? `<button type="button" data-key="dock:whatif" class="mb-btn mb-btn-soft mo-dock-btn mo-whatif is-icon" data-act="whatif" aria-pressed="${d.swap}" aria-label="${w.html('w.free.swap')}">${ICON.swap}</button>`
        : `<button type="button" data-key="dock:whatif" class="mb-btn mb-btn-soft mo-dock-btn mo-whatif" data-act="whatif" aria-pressed="${d.swap}">${orbMarkup(w.markup, w.text('w.free.swap'), 800)}</button>`
  return `${bank}<span class="mo-dock-tools">${swap}${tools}</span>`
}

// ===== M-GUIDED (lead 2026-11-28): additive only. A slot in the dock that the guided steps fill (G4.1's two count
// boxes on desktop, steps-g4-g7.md §4.1). M-DIAG's painter leaves it alone while the dock paints nothing (G4 on).
export function guidedSlot(dock: HTMLElement): HTMLElement {
  let el = dock.querySelector<HTMLElement>(':scope > .mo-guided-slot')
  if (!el) {
    el = document.createElement('div')
    el.className = 'mo-guided-slot'
    dock.append(el)
  }
  return el
}
