// The foundations shots (M-FOUND, W4b): H1, H2, H3 and H4 at the foundations places, and the one film runner the screens
// use. foundations/ may not import ui/shots.ts (tests/mo-imports), so `foundPick` writes out shotVersion's answer for
// these places only; tests/mo-flow compares it with shotVersion and tests/mo-shot-places.json for every place, so the
// two cannot drift. The beat times come from the director (`ctx.shots.beats`), never from here.
import type { Tier } from '../../../kit/motion'
import { SHOT, spotlightAt, type BeatTable } from '../../../kit/shot'
import type { Phase, ShotContext } from '../flow'
import type { PartCtx, PickLike } from '../plug'

/** The shot parts the foundations screens play. */
export type FoundShot = 'H1.add' | 'H1.cancel' | 'H2.bloom' | 'H2.node' | 'H2.zero' | 'H3.forms' | 'H3.apart' | 'H4'
/** Where it plays: the lesson, its phase and the context (platform.md §6.1 ShotContext). */
export type FoundPlace = { lesson: string | null; phase: Phase | null; context: ShotContext }

/** The lesson and phases that play each part in full (DS §5.1 R5 homes and the lessons' Shots rows). */
const FULL_AT: Readonly<Record<FoundShot, { lesson: string; phases: readonly Phase[] } | null>> = {
  'H1.add': { lesson: 'L1', phases: ['worked'] },
  'H1.cancel': { lesson: 'L1', phases: ['worked'] },
  'H2.bloom': { lesson: 'L1', phases: ['worked', 'faded'] },
  'H2.node': { lesson: 'L1', phases: ['worked', 'faded'] },
  'H2.zero': null,
  'H3.forms': { lesson: 'L3', phases: ['worked', 'faded'] },
  'H3.apart': { lesson: 'L3', phases: ['worked', 'faded'] },
  H4: { lesson: 'L6', phases: ['worked'] },
}
/** What a full place plays in Lite (each ui/shots.ts row's `lite`). */
const LITE: Readonly<Record<FoundShot, 'full' | 'short' | 'end'>> = { 'H1.add': 'end', 'H1.cancel': 'end', 'H2.bloom': 'short', 'H2.node': 'short', 'H2.zero': 'short', 'H3.forms': 'full', 'H3.apart': 'full', H4: 'full' }
/** Parts with a short version. */
const HAS_SHORT: readonly FoundShot[] = ['H2.bloom', 'H2.node', 'H2.zero', 'H3.apart']
const END: readonly ShotContext[] = ['practice', 'quiz', 'reopened', 'third-miss', 'last-miss', 'filled-in']

/** The version a foundations place plays, as shotVersion gives it, or null when nothing plays. */
export function foundPick(shot: FoundShot, at: FoundPlace, tier: Tier): PickLike | null {
  const [play, part = null] = shot.split('.') as [string, string | undefined]
  const home = FULL_AT[shot]
  let v: 'full' | 'short' | 'end'
  // L3's independent fills play only the G3 cascade (ladder L3): no H3
  if (shot.startsWith('H3') && at.lesson === 'L3' && at.phase === 'independent' && (at.context === 'step' || at.context === 'spiral')) return null
  // H4 plays once: at L6's worked end, and its end frame in a reopened lesson; nowhere else (DS §5.2 H4)
  if (shot === 'H4' && at.context !== 'reopened' && !(at.context === 'step' && at.lesson === 'L6' && at.phase === 'worked')) return null
  if (END.includes(at.context)) v = 'end'
  else if (home && at.context === 'step' && at.lesson === home.lesson && at.phase && home.phases.includes(at.phase)) v = 'full'
  else if (HAS_SHORT.includes(shot)) v = 'short'
  // H1 has no short (S-14), H3 plays only at its two places, H4 once: none elsewhere
  else return null
  if (tier === 'still') return { play, part, version: 'end' }
  if (tier === 'lite') return { play, part, version: v === 'full' ? LITE[shot] : v, cuts: 'lite' }
  return { play, part, version: v, cuts: 'none' }
}

/** One film on a shot: `frame(t)` draws the moment t ms after the commit. The film runs on the director's clock (its
 *  stamp's start, so the film and the director's beats agree). A skip jumps it to the end of C in one frame and runs the
 *  rest of D in min(what is left, SHOT.skipD), as the director does (DS §5.1), and the film resolves when the director's
 *  shot ends, not at the full version's end. The end frame draws at once in Still or on an `end` pick. Resolves at the end. */
export async function runFilm(ctx: PartCtx, pick: PickLike | null, frame: (t: number, b: BeatTable | null) => void, opts: { context?: ShotContext; quiet?: boolean; dim?: () => readonly HTMLElement[] } = {}): Promise<void> {
  if (!pick) {
    frame(Infinity, null)
    return
  }
  // M-RIGHT: `data-mo-film` on the root while the film plays, so a press on the screen reaches it and skips it (DS §5.1);
  // with no film, a right answer's hold takes presses off the screen (mo.css M-RIGHT)
  // (a film driven without a module root, as the flow tests do, marks nothing)
  const root = ctx.root as HTMLElement | undefined
  if (root) {
    films.set(root, (films.get(root) ?? 0) + 1)
    root.dataset.moFilm = '1'
  }
  try {
    await filmOn(ctx, pick, frame, opts)
  } finally {
    if (root) {
      const n = Math.max(0, (films.get(root) ?? 1) - 1)
      films.set(root, n)
      if (!n) delete root.dataset.moFilm
    }
  }
}
const films = new WeakMap<HTMLElement, number>()
async function filmOn(ctx: PartCtx, pick: PickLike, frame: (t: number, b: BeatTable | null) => void, opts: { context?: ShotContext; quiet?: boolean; dim?: () => readonly HTMLElement[] }): Promise<void> {
  const b = ctx.shots.beats(pick)
  const played = ctx.shots.play(pick, { context: opts.context, quiet: opts.quiet })
  if (!b || pick.version === 'end') {
    frame(Infinity, b)
    await played
    return
  }
  // the spotlight: the shot's non-subject groups dim to 0.45 over t.fade in A and come back in D (DS §5.1 Framing), on
  // the kit's own curve; after a skip they come back over what is left (design r1)
  // the groups are read on each frame, so a repaint mid-shot dims the live elements, not detached ones (design r2)
  let dimmed: readonly HTMLElement[] = []
  let lit = 1
  const spot = (t: number, cut?: { at: number; from: number; ms: number }) => {
    lit = spotlightAt(t, b, cut)
    if (!dimmed.length || dimmed.some((g) => !g.isConnected)) dimmed = opts.dim?.() ?? []
    for (const g of dimmed) g.style.opacity = lit >= 1 ? '' : lit.toFixed(3)
  }
  const st0 = ctx.shots.stamp()
  const t0 = st0 && !st0.done ? st0.startedAt : performance.now()
  await new Promise<void>((resolve) => {
    let skip: { at: number; from: number; ms: number; real: number; lit: number } | null = null
    let finished = false
    const fin = () => {
      if (finished) return
      finished = true
      for (const g of dimmed) g.style.opacity = ''
      run.stop()
      // no end frame once the module has left: it would reach the right moment and announce on a dead root (W6 code
      // review minor 14)
      if (!ctx.signal.aborted) frame(Infinity, b)
      resolve()
    }
    // the tween only drives the frames; the film ends when its own clock reaches b.end
    const run = ctx.motion.tween(b.end + SHOT.skipD, (p: number) => p, () => {
      if (finished) return
      const now = performance.now()
      let t = now - t0
      if (!skip && ctx.shots.stamp()?.skipped) {
        const from = Math.max(t, b.D)
        skip = { at: now, from, ms: Math.max(1, Math.min(SHOT.skipD, b.end - t)), real: t, lit }
      }
      if (opts.dim) spot(now - t0, skip ? { at: skip.real, from: skip.lit, ms: skip.ms } : undefined)
      if (skip) t = skip.from + (b.end - skip.from) * Math.min(1, (now - skip.at) / skip.ms)
      if (t >= b.end || ctx.signal.aborted) return fin()
      frame(t, b)
    })
    void run.done.then(fin)
  })
  await played
}

/** Progress 0 to 1 of a moment from `a` to `a + ms`. */
export const span = (t: number, a: number, ms: number): number => (ms <= 0 ? (t >= a ? 1 : 0) : Math.max(0, Math.min(1, (t - a) / ms)))
