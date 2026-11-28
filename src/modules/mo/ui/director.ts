// The module's shot player around the kit's createShots (src/kit/shot.ts): it plays a shotVersion pick with the beat
// table of ui/shots.ts, fires the row's haptics (ShotRow.feel, DS §4.10, §5.2; review w4a M1), plays a `then` pick
// where the first one ends (H9.lead then H10 on L14's gate), and stops everything it started when the module leaves:
// the running shot, its ticker jobs and holds, and any haptic still to come (review w4a minor 1). No DOM of its own,
// so tests/mo-flow drives it on a fake clock.
import type { Motion } from '../../../kit/motion'
import { createShots, type ShotStage } from '../../../kit/shot'
import type { Feel } from '../contract'
import type { ShotContext } from '../flow'
import type { PickLike, ShotPlayer } from '../plug'
import { beatsOf, feelsAt, shotName, shotRow, type ShotPick } from './shots'

export type Director = ShotPlayer & {
  /** Space, Enter or a press on `region` skips the running shot (DS §5.1). Returns the detach. */
  listen: (region: HTMLElement) => () => void
  /** The module leaves: cancel the running shot, its jobs and holds; no haptic fires after this. */
  stop: () => void
}

export function createDirector(o: { motion: Motion; now: () => number; feel: (kind: Feel) => void; stage?: ShotStage; desktop?: () => boolean }): Director {
  let alive = true
  const jobs = new Set<() => void>()
  const holds = new Set<() => void>()
  // the kit's shot player runs on this view of the ticker, so every job and hold it starts can be taken back
  const tracked: Motion = {
    ...o.motion,
    add: (job) => {
      const stop = o.motion.add(job)
      const take = () => {
        jobs.delete(take)
        stop()
      }
      jobs.add(take)
      return take
    },
    hold: (until) => {
      const release = o.motion.hold(until)
      const take = () => {
        holds.delete(take)
        release()
      }
      holds.add(take)
      return take
    },
  }
  let playing: { pick: ShotPick; variant?: string; quiet: boolean; context?: ShotContext } | null = null
  const fire = (at: 'C' | 'end') => {
    if (!alive || !playing || playing.quiet) return
    for (const kind of feelsAt(playing.pick, at, playing.variant, playing.context)) o.feel(kind)
  }
  const shots = createShots(tracked, o.now, {
    ...o.stage,
    desktop: o.desktop ?? o.stage?.desktop,
    onBeat: (beat, spec) => {
      if (!alive) return
      if (beat === 'C') fire('C')
      if (beat === 'end') fire('end')
      o.stage?.onBeat?.(beat, spec)
    },
    onPayoff: (counts) => {
      if (alive) o.stage?.onPayoff?.(counts)
    },
  })

  async function play(pick: PickLike, opts: { variant?: string; quiet?: boolean; context?: ShotContext } = {}): Promise<void> {
    if (!alive) return
    const p = pick as ShotPick
    const row = shotRow(p.play, p.part)
    const beats = beatsOf(p, opts.variant) ?? { A: 0, B: 0, C: 0, D: 0, end: 0 }
    playing = { pick: p, variant: opts.variant, quiet: !!opts.quiet, context: opts.context }
    await shots.play({
      name: shotName(p),
      version: p.version,
      cuts: p.cuts ?? 'none',
      beats,
      pushIn: row?.pushIn,
      sparks: row ? (o.desktop?.() === false && row.phoneSparks !== undefined ? row.phoneSparks : row.sparks) : undefined,
      confetti: row?.confetti ? [...row.confetti] : undefined,
      spotlight: row?.spotlight,
    })
    if (p.then && alive) await play(p.then, { quiet: opts.quiet, context: opts.context })
  }

  return {
    play,
    press: () => shots.press(),
    listen: (region) => shots.listen(region),
    stamp: () => shots.stamp(),
    beats: (pick, variant) => beatsOf(pick as ShotPick, variant),
    running: () => shots.running(),
    stop: () => {
      alive = false
      playing = null
      for (const take of [...jobs]) take()
      for (const take of [...holds]) take()
    },
  }
}
