// The diagram part (W4b, M-DIAG): the board host's diagram, its HTML layer, the dock and the input (board.ts), and the
// `__mo.diagram()` reader. The cue readers belong to the foundations screen and the guided panel (tests/mo-plug), so
// the board's G3 cue is two exported functions the panel calls: `boardCue()` names the next board action ('bank'
// until the first try), and `boardCueFrame()` draws its glow and the fill demo round (board-and-sim.md §6,
// steps-g1-g3.md §5.3), with the stops' lift, outline and snap label drawn by the board. Other packages meet it here:
//  - M-3D: each level's name label is a button `.mo-name[data-cue="name:<LevelId>"]` that calls the frozen action
//    `setView(s, { shape: level })`; M-3D opens its card from `view.shape`. Hover or focus of a label sets
//    `view.highlight`, which lights the level's correlation copies.
//  - M-FOUND: draws the 1s diagram with `layout()` and `diagramSvg()` (layout.ts, svg.ts) and the pair view with
//    `createPairView()` (pairview.ts); the G2 pictures are `miniPicks()` (mini.ts).
//  - M-GUIDED: opens G3 by setting `board.bank` and app-given electrons (`addElectron(s, k, 'app')`), then the board
//    takes the input. A shot the panel plays (H5) is followed by the board through `ctx.shots.stamp()`.
import type { CueFrame } from '../../../kit/cue'
import { definePart } from '../plug'
import { createBoard, type BoardApi } from './board'

let board: BoardApi | null = null

export const diagramPart = definePart({
  id: 'diagram',
  host: 'board',
  mount: (ctx) => {
    // the slot belongs to the newest mount; an older teardown never clears a newer board (review r1 medium 6)
    const mine = createBoard(ctx)
    board = mine
    return () => {
      mine.stop()
      if (board === mine) board = null
    }
  },
  diagram: () => board?.report() ?? null,
  busy: () => board?.busy() ?? false,
})

/** The board's next action in G3 ('bank' until the student's first try), or null. M-GUIDED's `cue()` returns it. */
export function boardCue(): string | null {
  return board?.cue() ?? null
}
/** The bank's glow and the G3 fill demo round for the kit cue, or null when the board has no cue. M-GUIDED's
 *  `cueFrame()` returns it while `boardCue()` is 'bank'. */
export function boardCueFrame(now: number, box: DOMRect, free: boolean): CueFrame | null {
  return board?.cueFrame(now, box, free) ?? null
}

// ---- M-FREE (lead fix round 1, rulings 2 and 7): free build reads the order the board shows, turns the what-if switch
// from its panel row where the dock has no room, and takes the refusal line off on a species change or Fill for me
/** Whether the board shows the other period 2 order (free build's what-if switch is on). */
export function boardWhatIf(): boolean {
  return board?.whatIf() ?? false
}
export function boardToggleWhatIf(): void {
  board?.toggleWhatIf()
}
export function boardClearToast(): void {
  board?.clearToast()
}
/** Where the dock has no room for the what-if switch (code r2 n3: the dock's own test, so the switch is in one place). */
export function boardSwapInPanel(): boolean {
  return board?.swapInPanel() ?? (window.innerWidth <= 340 || (window.innerHeight < 500 && window.innerWidth > window.innerHeight))
}
// ---- end M-FREE
