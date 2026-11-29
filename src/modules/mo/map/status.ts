// The placement probe's read-only status (M-MAP, W5; lead ruling 2026-11-28 on learning B2 and code M5). State is
// frozen, so the map keeps this beside it: which probe runs, the lessons of its block not finished yet (their terms stay
// plain and their cards shut while it runs), and that a probe hides Hint and plays shorts. terms.ts reads it in its
// marked M-MAP section; M-GUIDED reads it at the merge. Only map/part.ts writes it. No imports at run time.
import type { LessonId } from '../flow'

export type ProbeStatus = {
  /** The probe running ('P1' to 'P4'), the ready check that starts a placement ('L0'), or null. */
  readonly probe: 'L0' | 'P1' | 'P2' | 'P3' | 'P4' | null
  /** The block's lessons not finished yet. */
  readonly lessons: readonly LessonId[]
  /** A probe shows no Hint button (ladder §5 item 3). */
  readonly hints: boolean
  /** A probe plays every step shot short (ladder §5 item 7). */
  readonly shorts: boolean
}

const NONE: ProbeStatus = { probe: null, lessons: [], hints: true, shorts: false }
let now: ProbeStatus = NONE

/** What runs now. */
export const probeStatus = (): ProbeStatus => now
/** map/part.ts only. */
export function setProbeStatus(s: ProbeStatus | null): void {
  now = s ?? NONE
}

/** The note the map opens a lesson with (the probe's intro and stop line, the nudge, "I've done this before"): M-GUIDED's
 *  panel renders it at the top of the lesson's first screen (merge seam 12; lead 2026-11-29), and the map puts it on a
 *  foundations screen itself. Its buttons take presses from `liveAt` (performance.now() ms). */
export type LessonNote = { readonly lesson: LessonId; readonly html: string; readonly liveAt: number }
let note: LessonNote | null = null
export const lessonNote = (): LessonNote | null => note
/** map/part.ts only. */
export function setLessonNote(n: LessonNote | null): void {
  note = n
}
