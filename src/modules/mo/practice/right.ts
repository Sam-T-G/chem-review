// The right-answer moment in practice (M-PRACTICE, W5), behind one function the lead can swap for M-RIGHT's shared
// helper (foundations/right.ts on mo/right-feedback, not landed): the rule of look-and-motion.md "A right answer"
// (M-RIGHT): the answered control pops with the Lewis rail's mb-yes values over t.pop, a mint ring flashes around it
// over t.celebrate, 6 butter sparks leave it (Lite 3, Still none), the success haptic (`done`) on iOS and Android; the
// why-line stays in view and what leads on waits for the line to inflate plus a read pause (`readPause`). A
// handed-over answer plays nothing (DS §4.10).
import { sparkCount, createSparks } from '../../../kit/sparks-dom'
import type { Tier } from '../../../kit/motion'
import { motion } from '../../../theme/tokens'
import { ms } from '../timing'
import type { PartCtx } from '../plug'

export type RightMoment = {
  /** A right answer on `el` (the control or its row): haptic `bond`, the pop, the mint flash, sparks from its center. */
  right: (el: HTMLElement | null) => void
  /** A handed-over answer: nothing plays (DS §4.10). */
  given: (el: HTMLElement | null) => void
}

/** The practice moment. Still: the haptic only (every end state is already drawn). */
export function createRightMoment(ctx: PartCtx, tier: () => Tier): RightMoment {
  const sparks = createSparks(ctx.fx)
  return {
    right(el) {
      ctx.feel('done')
      if (!el || tier() === 'still') return
      el.animate([{ scale: '0.9 0.86' }, { scale: '1.07 1.1', offset: 0.55 }, { scale: '1 1' }], { duration: motion.t.pop, easing: motion.ease.spring })
      el.classList.remove('mo-pflash')
      void el.offsetWidth
      el.classList.add('mo-pflash')
      el.addEventListener('animationend', () => el.classList.remove('mo-pflash'), { once: true })
      const r = el.getBoundingClientRect()
      const box = ctx.fx.getBoundingClientRect()
      sparks.burst(r.left - box.left + r.width / 2, r.top - box.top + r.height / 2, sparkCount(6, tier()))
    },
    given() {},
  }
}

/** How long what leads on waits after a why-line: it inflates, then 600 ms plus 8 ms per character past 60, at most
 *  1400 ms (M-RIGHT's rule). Still: nothing waits. */
export function readPause(line: string, tier: Tier): number {
  if (tier === 'still') return 0
  const pause = Math.min(ms('practiceReadMax'), ms('practiceRead') + ms('practiceReadPerChar') * Math.max(0, line.length - 60))
  return ms('practiceInflate') + pause
}
