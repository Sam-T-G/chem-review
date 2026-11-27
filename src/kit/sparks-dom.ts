// A pool of spark elements in a module's effects layer (`.mb-fx`), for bond-type payoffs only (DESIGN-SPEC
// §4.10 S1, §5.1, §6.3; plan platform.md §2.2 `sparks-dom.ts` row). 24 elements made once; each spark
// is a 6 px butter dot with the glow gradient (`.kit .mo-spark` in kit.css) that travels 14 to 28 px into
// the upper half and fades over 450 to 800 ms, animating transform and opacity only. 6 per payoff, Lite
// halves the count, Still throws none. The phone's pair-view payoff passes its own count, travel and fan.
//
// One owner for the count: `burst` throws exactly the count it is given. A shot's payoff gets its count
// from `applyCuts` in shot.ts (already halved for Lite), so it is passed on as it is; a payoff outside a
// shot gets its count from `sparkCount(asked, tier)` first (review MA5: halving twice gave 1 in Lite).
import type { Tier } from './motion'

export const SPARK = {
  /** DS §5.1: "24-element pool in .mb-fx" */
  pool: 24,
  /** DS §4.10 S1: "bond-type payoffs add 6 butter sparks" */
  perPayoff: 6,
  /** DS §5.1: "6 px butter dots" */
  size: 6,
  /** DS §5.1: "14 to 28 px travel in the upper half" */
  travel: [14, 28] as const,
  /** DS §5.1: "life 450 to 800 ms" */
  life: [450, 800] as const,
  /** The upper half: directions from straight left (180°) over the top to straight right (360°). */
  fan: 180,
} as const

/** The count for a tier, for a payoff outside a shot: full as asked, Lite half (rounded down), Still none (DS §6.3, §6.4). */
export function sparkCount(asked: number, tier: Tier): number {
  if (tier === 'still') return 0
  return tier === 'lite' ? Math.floor(asked / 2) : asked
}

export type SparkPlan = { dx: number; dy: number; life: number }

/**
 * Where each spark goes: evenly spread over an upward fan centred on straight up (`fan` degrees wide), with
 * a jitter of a fifth of a slot, a travel inside `travel` and a life inside `life`. `random` is
 * Math.random in the page and a seeded one in the tests.
 */
export function planSparks(count: number, random: () => number = Math.random, opts: { travel?: readonly [number, number]; fan?: number; life?: readonly [number, number] } = {}): SparkPlan[] {
  const [t0, t1] = opts.travel ?? SPARK.travel
  const [l0, l1] = opts.life ?? SPARK.life
  const fan = ((opts.fan ?? SPARK.fan) * Math.PI) / 180
  const out: SparkPlan[] = []
  for (let i = 0; i < count; i++) {
    const slot = fan / count
    const a = -Math.PI / 2 - fan / 2 + slot * (i + 0.5) + (random() - 0.5) * slot * 0.4
    const d = t0 + (t1 - t0) * random()
    out.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d, life: l0 + (l1 - l0) * random() })
  }
  return out
}

type SparkEl = HTMLElement

/** The pool for one effects layer. `burst` returns how many sparks it threw (fewer when the pool is busy). */
export function createSparks(layer: HTMLElement, random: () => number = Math.random) {
  const free: SparkEl[] = []
  const all: SparkEl[] = []
  const take = (): SparkEl | null => {
    const el = free.pop()
    if (el) return el
    if (all.length >= SPARK.pool) return null
    const made = layer.ownerDocument.createElement('i')
    made.className = 'mo-spark'
    made.setAttribute('aria-hidden', 'true')
    layer.appendChild(made)
    all.push(made)
    return made
  }
  return {
    /**
     * Throws exactly `count` sparks from (x, y) in the layer's px: the final count, already cut for the
     * tier (`applyCuts` in a shot, `sparkCount` outside one).
     */
    burst(x: number, y: number, count: number, opts: { travel?: readonly [number, number]; fan?: number } = {}): number {
      const plans = planSparks(Math.max(0, Math.floor(count)), random, opts)
      let thrown = 0
      for (const p of plans) {
        const el = take()
        if (!el) break
        thrown++
        // the origin rides in the transform, so nothing writes left or top (review m8: no layout write)
        const at = (k: number) => `translate(${(x + p.dx * k).toFixed(1)}px, ${(y + p.dy * k).toFixed(1)}px)`
        const anim = el.animate(
          [
            { transform: `${at(0)} scale(1)`, opacity: 1 },
            { transform: `${at(0.7)} scale(0.9)`, opacity: 1, offset: 0.45 },
            { transform: `${at(1)} scale(0.4)`, opacity: 0 },
          ],
          { duration: p.life, easing: 'linear', fill: 'none' },
        )
        const back = () => {
          if (!free.includes(el)) free.push(el)
        }
        anim.finished.then(back, back)
      }
      return thrown
    },
    /** The elements made so far (never more than 24) and how many are free. */
    size: () => ({ made: all.length, free: free.length }),
    /** Removes every spark element from the layer. */
    destroy() {
      for (const el of all) el.remove()
      all.length = 0
      free.length = 0
    },
  }
}
