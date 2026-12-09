// The right-answer moment in practice (M-PRACTICE, W5), behind one function the lead can swap for M-RIGHT's shared
// helper (foundations/right.ts on mo/right-feedback, not landed): the rule of look-and-motion.md "A right answer"
// (M-RIGHT): the answered control pops with the Lewis rail's mb-yes values over t.pop, a mint ring flashes around it
// over t.celebrate, 6 butter sparks leave it (Lite 3, Still none), the success haptic (`done`) on iOS and Android; the
// why-line stays in view and what leads on waits for the line to inflate plus a read pause (`readPause`). A
// handed-over answer plays nothing (DS §4.10).
// M-RIGHT (lead 2026-11-30): the moment is the shared one now (foundations/right.ts popRight and readPause), so practice
// and the lessons play the same pop, mint ring and sparks, and wait the same read pause; practice keeps its own hold.
import type { Tier } from '../../../kit/motion'
import { popRight, readPause as rightPause } from '../foundations/right'
import { ms } from '../timing'
import type { PartCtx } from '../plug'

export type RightMoment = {
  /** A right answer on `el` (the control or its row): the success haptic (`done`), the pop, the mint ring and sparks. */
  right: (el: HTMLElement | null) => void
  /** A handed-over answer: nothing plays (DS §4.10). */
  given: (el: HTMLElement | null) => void
}

/** The practice moment. Still: the haptic only (every end state is already drawn). */
export function createRightMoment(ctx: PartCtx, tier: () => Tier): RightMoment {
  return {
    right(el) {
      ctx.feel('done')
      if (!el || tier() === 'still') return
      popRight(ctx, el)
    },
    given() {},
  }
}

/** How long what leads on waits after a why-line: it inflates, then the shared read pause (600 ms plus 8 ms per
 *  character past 60, at most 1400 ms). Still: nothing waits. */
export function readPause(line: string, tier: Tier): number {
  if (tier === 'still') return 0
  return ms('practiceInflate') + rightPause(line.length)
}
