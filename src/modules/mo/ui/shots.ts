// The shot table: the one place in code for beat times (plan platform.md §6.1 `ui/shots.ts`). One row per
// DESIGN-SPEC (DS) §5.2 shot or shot part, each with the section that owns its numbers, the full and short beat
// tables (each beat's start in ms from the commit, and `end`, the next control's entrance), and the `lite`
// field: what a full place plays in Lite (DS §5.1's one Lite rule, RULINGS X-M2 + X-M3). Then shotVersion: the
// lesson's ShotRule list from flow.ts, the module-wide list, DS §5.1's place rule R5 where both are silent, and
// the tier step last. Pure; imports flow only (platform.md §6.1 dependency rule) and the kit's types.
// W4a (2026-11-27). The row shape, the shot names and shotVersion's result are frozen (src/modules/mo/AGENTS.md).
import type { BeatTable, ShotCuts, ShotVersion } from '../../../kit/shot'
import type { Tier } from '../../../kit/motion'
import { LESSONS, MODULE_SHOTS, SHOT_HOME, type LessonId, type Phase, type ShotContext, type ShotId, type ShotPlay, type ShotRule } from '../flow'

/** One row. `part` is null for a shot with no parts (H4, H10, H-BOND), `main` for the main film of one that has. */
/** One haptic of a shot: its kind and when (the payoff C, or the shot's end). */
export type ShotFeel = { readonly at: 'C' | 'end'; readonly kind: 'bond' | 'done' }

export type ShotRow = {
  readonly id: string
  readonly shot: ShotId
  readonly part: string | null
  /** The section that owns the numbers (DS §5.2, or the plan file RULINGS names). */
  readonly ds: string
  readonly full?: BeatTable
  readonly short?: BeatTable
  /** Named full tables where one row has more than one length (H-BOND by stick count, H6.order by species). */
  readonly variants?: Readonly<Record<string, BeatTable>>
  /** What a full place plays in Lite. */
  readonly lite: ShotPlay
  /** DS §5.1: the push-in runs in H5 full, H6 part 1 and H7; MO rethink M5 and M6 add the bond payoffs (H-BOND,
   *  H3.forms), which also tip the board 12° toward the atom view (DIRECTION.md §4). */
  readonly pushIn?: boolean
  /** Haptics the shot fires (DS §4.10, §5.2; review w4a M1): at C, or at the shot's end. Empty: none. */
  readonly feel: readonly ShotFeel[]
  /** Per-variant haptics where one row's variants differ (H6.order: O2+ bond, N2+ none). */
  readonly feelVariants?: Readonly<Record<string, readonly ShotFeel[]>>
  /** Sparks and confetti at C before Lite's cuts (DS §6.3). */
  readonly sparks?: number
  /** Sparks on a phone, where the payoff sits in the 36 px head band (DS §6.3: H-BOND and H6 part 2 throw 4). */
  readonly phoneSparks?: number
  readonly confetti?: readonly number[]
  /** False where DS says "no spotlight" (H-BOND, the 3D combine). */
  readonly spotlight?: boolean
  /** A number the owning section does not give yet, and what would settle it. */
  readonly tbd?: string
}

/** The bond payoffs that play M6's camera half: the board tips toward the atom view while it pushes in on the
 *  atoms, and the rest of the diagram dims (DIRECTION.md §4 M6). */
export const M6_SHOTS: readonly string[] = ['H-BOND', 'H3.forms']

const BOND: readonly ShotFeel[] = [{ at: 'C', kind: 'bond' }]
const DONE: readonly ShotFeel[] = [{ at: 'C', kind: 'done' }]
const NONE: readonly ShotFeel[] = []

const b = (A: number, B: number, C: number, D: number, end: number): BeatTable => ({ A, B, C, D, end })

export const SHOT_ROWS: readonly ShotRow[] = [
  { id: 'H1.add', feel: NONE, shot: 'H1', part: 'add', ds: 'foundations.md F1-1 (DS §5.2 H1)', full: b(0, 300, 1200, 1600, 2150), lite: 'end', sparks: 3 },
  { id: 'H1.cancel', feel: NONE, shot: 'H1', part: 'cancel', ds: 'foundations.md F1-2 (DS §5.2 H1)', full: b(0, 300, 1200, 1600, 2200), lite: 'end' },
  { id: 'H2.bloom', feel: BOND, shot: 'H2', part: 'bloom', ds: 'foundations.md F1-4 and its H2 short table (DS §5.2 H2, DP-08)', full: b(0, 350, 1150, 1550, 2300), short: b(0, 0, 400, 700, 700), lite: 'short', sparks: 6 },
  { id: 'H2.node', feel: NONE, shot: 'H2', part: 'node', ds: 'foundations.md F1-5 and F1-4 H2 short table (DS §5.2 H2, DP-08)', full: b(0, 350, 1150, 1550, 2400), short: b(0, 0, 400, 700, 700), lite: 'short' },
  { id: 'H2.zero', feel: NONE, shot: 'H2', part: 'zero', ds: 'foundations.md §4.7 F1-P3 (b) (PM-2026-11-27-shots S-2)', short: b(0, 0, 400, 700, 700), lite: 'short' },
  {
    id: 'H2.combine3d', feel: NONE,
    shot: 'H2',
    part: 'combine3d',
    ds: 'board-and-sim.md §8.5 (DS §5.2 H2)',
    // full: "Play again", M 4.6: approach 0 to 500, morph 500 to 1200, dots 1200 to 1600
    full: b(0, 500, 1200, 1600, 1600),
    // short: A 0 to 250, B 250 to 900, C 900 to 1250, D none. Over DS §5.1's 900 ms short cap: OVER_CAP below
    short: b(0, 250, 900, 1250, 1250),
    lite: 'short',
    spotlight: false,
  },
  // MO rethink M6 (plan/rethink/DIRECTION.md §4 M6, SEAMS.md): H3.forms plays the bond payoff's staging on the board, as
  // H-BOND's one-stick row: the camera tips and pushes in during A (0 to 400), the atoms ride to the top band and the
  // stick grows in B, C at 800 + 220 = 1020, D 360 later, the end 500 after D. Before: board-and-sim.md §9.1 H3-forms
  // b(0, 300, 1000, 1450, 2200)
  { id: 'H3.forms', feel: BOND, shot: 'H3', part: 'forms', ds: 'DIRECTION.md §4 M6 (H3 forms with the same staging); board-and-sim.md §9.1 H3-forms before it', full: b(0, 400, 1020, 1380, 1880), lite: 'full', pushIn: true, sparks: 6 },
  { id: 'H3.apart', feel: NONE, shot: 'H3', part: 'apart', ds: 'board-and-sim.md §9.1 H3-apart', full: b(0, 300, 1700, 1950, 2300), short: b(0, 100, 600, 800, 800), lite: 'full' },
  { id: 'H4', feel: NONE, shot: 'H4', part: null, ds: 'foundations.md §4.7 H4 table (RULINGS X-M7)', full: b(0, 300, 1690, 2010, 2350), lite: 'full' },
  { id: 'H5.morph', feel: BOND, shot: 'H5', part: 'morph', ds: 'board-and-sim.md §2.8 (DS §5.2 H5, X2-M3)', full: b(0, 400, 1150, 1500, 2400), lite: 'full', pushIn: true, sparks: 6 },
  { id: 'H5.pick', feel: BOND, shot: 'H5', part: 'pick', ds: 'steps-g1-g3.md §4.4 times, board-and-sim.md §2.8 geometry (RULINGS X-M6)', short: b(0, 100, 550, 850, 850), lite: 'short', sparks: 6 },
  { id: 'H5.swap', feel: NONE, shot: 'H5', part: 'swap', ds: 'board-and-sim.md §2.8 "Free build\'s what-if switch"', short: b(0, 0, 450, 750, 750), lite: 'short' },
  { id: 'H6.leave', feel: NONE, shot: 'H6', part: 'leave', ds: 'steps-g1-g3.md §5.11 row 1 (RULINGS X-M9); short P-11', full: b(0, 400, 1000, 1300, 1700), short: b(0, 0, 400, 600, 600), lite: 'short', pushIn: true },
  {
    id: 'H6.order', feel: BOND,
    shot: 'H6',
    part: 'order',
    ds: 'steps-g4-g7.md §8.2',
    full: b(0, 150, 550, 900, 1100),
    variants: { 'O2+': b(0, 150, 550, 900, 1100), 'N2+': b(0, 150, 600, 850, 1000) },
    // O2+: dashed third stick, hop, bond; N2+: blink only, no haptic (DS §5.2 H6)
    feelVariants: { 'O2+': BOND, 'N2+': NONE },
    phoneSparks: 4,
    short: b(0, 0, 250, 500, 500),
    lite: 'short',
    sparks: 6,
  },
  { id: 'H7', feel: BOND, shot: 'H7', part: 'main', ds: 'steps-g4-g7.md §8.1 (DS §5.2 H7)', full: b(0, 400, 1500, 1900, 2400), lite: 'full', pushIn: true },
  { id: 'H7.magnet', feel: NONE, shot: 'H7', part: 'magnet', ds: 'board-and-sim.md §9.2 (RULINGS X-M10)', full: b(0, 200, 800, 1200, 1400), short: b(0, 0, 300, 600, 600), lite: 'short' },
  { id: 'H8.rank', feel: BOND, shot: 'H8', part: 'rank', ds: 'steps-g4-g7.md §7.1', full: b(0, 250, 1050, 1450, 2000), short: b(0, 0, 400, 700, 900), lite: 'short' },
  { id: 'H8.length', feel: NONE, shot: 'H8', part: 'length', ds: 'steps-g4-g7.md §7.2', full: b(0, 200, 1000, 1300, 1500), short: b(0, 0, 400, 600, 600), lite: 'short' },
  // MO rethink M8 (DIRECTION.md §4 M8, SEAMS.md): A 0 to 320 while the last streak mark fills, the pivot back to the
  // atom view 320 to 1570 (B, motion.t.pivot), the lesson's molecules drop from 900 (90 ms apart), C at 1820 (the hops
  // and the confetti), D to 2400. D's start is not in DIRECTION: 2000 is R2's choice (C's hop is spring.bouncy, about
  // 570 ms; D keeps the push-in's 400 ms back to rest). Before: terms-and-nav.md §9.6 b(0, 320, 1000, 1500, 2400)
  { id: 'H9', feel: DONE, shot: 'H9', part: 'main', ds: 'DIRECTION.md §4 M8; terms-and-nav.md §9.6 before it', full: b(0, 320, 1820, 2000, 2400), lite: 'full', confetti: [34, 40] },
  // M-MAP (W5): the chips' length. terms-and-nav.md §9.5 and ladder §5 item 7 give the pops 120 ms apart (2 x st.item)
  // and no pop length; M-MAP takes the map node's pop as t.pop (360 ms, the mb-yes pop of §9.5's finished row) and one
  // variant per count of lessons marked at once (a test-out marks 1, a whole placement up to 14): C at the last pop's start, the end
  // when it settles. Ladder §5 item 7's one 'done' at the end; no spotlight on the map.
  {
    id: 'H9.chips', feel: [{ at: 'end', kind: 'done' }],
    shot: 'H9',
    part: 'chips',
    ds: 'terms-and-nav.md §9.5, §9.6 "Other places"; ladder.md §5 item 7 (pop length: M-MAP, t.pop)',
    full: b(0, 0, 0, 0, 360),
    // one variant per count a placement can pop at once: the ready check and lessons 1 to 13 (code review H5)
    variants: Object.fromEntries(Array.from({ length: 14 }, (_, i) => [String(i + 1), b(0, 0, 120 * i, 120 * i, 120 * i + 360)])),
    lite: 'full',
    spotlight: false,
  },
  { id: 'H9.again', feel: DONE, shot: 'H9', part: 'again', ds: 'terms-and-nav.md §9.6 "Other places"', full: b(0, 0, 0, 500, 900), lite: 'full', confetti: [14] },
  { id: 'H9.lead', feel: NONE, shot: 'H9', part: 'lead', ds: 'terms-and-nav.md §9.6 "Hand-off from H9 on L14"', full: b(0, 320, 320, 320, 320), lite: 'full' },
  { id: 'H10', feel: DONE, shot: 'H10', part: null, ds: 'terms-and-nav.md §9.6 H10 (DS §9 D14 waits on Sam)', full: b(0, 400, 1540, 2040, 2640), lite: 'full', confetti: [40] },
  {
    id: 'H-BOND', feel: BOND,
    shot: 'H-BOND',
    part: null,
    ds: 'DIRECTION.md §4 M6 (MO rethink, SEAMS.md); board-and-sim.md §9.1 (RULINGS X-M5) for the short',
    // M6 on the board: A 0 to 400 (the camera tips 12°, pushes in 1.1 on the atoms, the rest dims to 0.45), the ride
    // 400 to 800, sticks 220 ms each 70 ms apart from 800, so C0 = 800 + 70 (n - 1) + 220; C to C0 + 360; end C0 + 860.
    // n = 2: A 0, B 400, C 1090, D 1450, end 1950; n = 1: end 1880; n = 3: end 2020. Before: C0 = 140 + 70 (n - 1) +
    // 220, end C0 + 500, no spotlight and no push-in (DS §5.2 H-BOND, played in the panel head's pair view)
    full: b(0, 400, 1020, 1380, 1880),
    // bond at C0; the `done` at C0 + 500 is the handle's test flag, not a haptic (board-and-sim.md §9.1 owns it)
    phoneSparks: 4,
    variants: { '1': b(0, 400, 1020, 1380, 1880), '2': b(0, 400, 1090, 1450, 1950), '3': b(0, 400, 1160, 1520, 2020) },
    short: b(0, 0, 220, 580, 720),
    lite: 'short',
    pushIn: true,
    sparks: 6,
  },
]

/** Rows whose short is over DS §5.1's 900 ms cap in the owning file. Each is a plan conflict for the lead. */
export const OVER_CAP: Readonly<Record<string, string>> = {
  'H2.combine3d': 'board-and-sim.md §8.5 gives the 3D combine short 1250 ms (A 0 to 250, B to 900, C to 1250); DS §5.1 caps a short at 900 ms. Lead ruling (BUILD-LOG, W4a calls (1)): a named exception, like H10 for full, because the card is opened and nothing waits on it. The card runs these beats on its own clock (timing.ts combine*), never through the director.',
}

export function shotRow(shot: ShotId, part: string | null): ShotRow | undefined {
  return SHOT_ROWS.find((r) => r.shot === shot && r.part === part)
}

// ---------------------------------------------------------------------------------------------
// shotVersion

/** What the caller asks: the shot and the part its place names. Null for a shot with no parts. */
export type ShotAsk = { shot: ShotId; part: string | null }
/** Where it is asked. `species` is moId text (`'O2 2+'`); `step` a sub-step or screen id. Null: not named. */
export type ShotPlace = { lesson: LessonId | null; phase: Phase | null; context: ShotContext; species?: string | null; step?: string | null }
/** A play. `cuts` is left out in Still (PM-2026-11-27-shots S-7). */
export type ShotPick = { play: ShotId; part: string | null; version: ShotVersion; cuts?: ShotCuts; then?: ShotPick }
/** Null `play`: nothing plays. */
export type ShotResult = ShotPick | { play: null }

const END: readonly ShotContext[] = ['practice', 'quiz', 'reopened', 'third-miss', 'last-miss', 'filled-in']
const PARTLESS: readonly ShotId[] = ['H4', 'H10', 'H-BOND']

function matches(r: ShotRule, ask: ShotAsk, at: ShotPlace): boolean {
  if (r.shot !== ask.shot) return false
  if (r.part !== undefined && r.part !== ask.part) return false
  if (r.phases && (at.phase === null || !r.phases.includes(at.phase))) return false
  if (r.contexts && !r.contexts.includes(at.context)) return false
  if (r.step !== undefined && r.step !== at.step) return false
  if (r.species !== undefined) {
    const list: readonly string[] = typeof r.species === 'string' ? [r.species] : r.species
    if (!at.species || !list.includes(at.species)) return false
  }
  return true
}

/** DS §5.1 R5, where the lesson list and the module-wide list are silent. */
function r5(ask: ShotAsk, at: ShotPlace): ShotPlay {
  if (END.includes(at.context)) return 'end'
  const home = SHOT_HOME[ask.part && ask.part !== 'main' ? `${ask.shot}.${ask.part}` : ask.shot]
  if (at.context === 'step' && home && at.lesson === home && (at.phase === 'worked' || at.phase === 'faded')) return 'full'
  if (at.context === 'step' || at.context === 'spiral' || at.context === 'free' || at.context === 'waves') return 'short'
  return 'full'
}

function split(name: string): ShotAsk {
  const [shot, part] = name.split('.') as [ShotId, string | undefined]
  return { shot, part: part ?? (PARTLESS.includes(shot) ? null : 'main') }
}

function tiered(shot: ShotId, part: string | null, play: ShotPlay, tier: Tier): ShotPick {
  if (tier === 'still') return { play: shot, part, version: 'end' }
  if (tier === 'lite') {
    const row = shotRow(shot, part)
    return { play: shot, part, version: play === 'full' && row ? row.lite : play, cuts: 'lite' }
  }
  return { play: shot, part, version: play, cuts: 'none' }
}

/**
 * The version a place plays: the lesson's ShotRule list (flow.ts), then the module-wide list, then R5; then the
 * tier (Still gives the end frame; Lite turns a full into the row's `lite` and gives cuts 'lite'). A version with
 * no beat table in the row plays nothing (a short asked of a shot with no short).
 */
export function shotVersion(ask: ShotAsk, at: ShotPlace, tier: Tier): ShotResult {
  // H9 may be asked with no part named (a placement, "I've done this before", "Practice again"): its rules pick it
  if (!shotRow(ask.shot, ask.part) && !(ask.shot === 'H9' && ask.part === null)) throw new Error(`no shot row ${ask.shot}.${ask.part}`)
  const lesson = at.lesson ? LESSONS[at.lesson].shots : []
  const rule = [...lesson, ...MODULE_SHOTS].find((r) => matches(r, ask, at))
  const play: ShotPlay | 'none' = rule ? rule.play : r5(ask, at)
  const target = rule?.instead ? split(rule.instead) : ask.shot === 'H9' && ask.part === null ? { shot: ask.shot, part: 'main' } : ask
  if (play === 'none') return { play: null }
  const row = shotRow(target.shot, target.part)
  if (!row) return { play: null }
  if (play !== 'end' && !row[play]) {
    // R5 asked for a version the row does not have: a short of a full-only shot plays nothing (S-14)
    if (rule) throw new Error(`rule asks ${play} of ${row.id}, which has none`)
    return { play: null }
  }
  const out = tiered(target.shot, target.part, play, tier)
  if (rule?.then) out.then = tiered(rule.then.shot, rule.then.part ?? (PARTLESS.includes(rule.then.shot) ? null : 'main'), rule.then.play, tier)
  return out
}

/** The beat table a pick plays: the full or short table (Lite's cuts change counts, never beats). Null for an end frame. */
export function beatsOf(p: ShotPick, variant?: string): BeatTable | null {
  if (p.version === 'end') return null
  const row = shotRow(p.play, p.part)
  if (!row) return null
  if (p.version === 'full' && variant && row.variants?.[variant]) return row.variants[variant]
  return row[p.version] ?? null
}

/** `__mo.shot()`'s name: the row id (`H5.pick`, `H7` for H7's main film). */
export function shotName(p: { play: ShotId; part: string | null }): string {
  return p.part && p.part !== 'main' ? `${p.play}.${p.part}` : p.play
}

/** Contexts where the answer was handed over or nothing happens now: no haptic, in any tier (DS §4.10; lead ruling
 *  on review w4a R2-M2). */
export const SILENT: readonly ShotContext[] = ['third-miss', 'last-miss', 'filled-in', 'reopened']

/**
 * The haptics a pick fires at a beat ('C' or 'end'), for its variant where the row has per-variant haptics.
 * Haptics belong to the event, not the motion tier (DS §4.10; lead ruling on review w4a R2-M2): an end frame fires
 * every haptic of its row at once, on its 'end' beat, so Still keeps `bond` on G4.3 and `done` at a lesson's end. A
 * place in a SILENT context fires nothing. With no context given, an end frame fires only when it came from the
 * Still tier (no `cuts` field, PM-2026-11-27-shots S-7), never a handed-over end frame in Full or Lite.
 */
export function feelsAt(p: ShotPick, at: 'C' | 'end', variant?: string, context?: ShotContext): ('bond' | 'done')[] {
  if (context && SILENT.includes(context)) return []
  const row = shotRow(p.play, p.part)
  if (!row) return []
  const list = (variant && row.feelVariants?.[variant]) || row.feel
  if (p.version === 'end') {
    if (at !== 'end') return []
    if (!context && p.cuts !== undefined) return []
    return list.map((f) => f.kind)
  }
  return list.filter((f) => f.at === at).map((f) => f.kind)
}
