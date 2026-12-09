// The one plug-in API of the MO module (W4a fix round 1, lead ruling B1 on review w4a). Each W4b package builds its
// part in its own file and describes it with `definePart`; `ui/parts.ts` lists the five parts, and `ui/mount.ts`
// mounts each into its host with one `PartCtx` and asks the parts for the handle's readers. No package edits
// `ui/mount.ts` or `ui/parts.ts`. Types and one identity function only, so any module file may import it
// (type imports of plug.ts are allowed from diagram/, foundations/ and orbital3d/; tests/mo-imports.test.ts).
// Frozen at W4a: every exported name and shape here, and the host and part names.
import type { CueFrame } from '../../kit/cue'
import type { FxState, Run } from '../../kit/motion'
import type { Painter } from '../../kit/painter'
import type { ShotStamp } from '../../kit/shot'
import type { TermCardControl } from '../../kit/termcard'
import type * as Actions from './actions'
import type { Feel } from './contract'
import type { ShotContext } from './flow'
import type { Store } from './store'
import type * as Words from './words'

/** The painter's regions. `dock` sits in the board on desktop and moves to the panel's 56 px seam row on a phone
 *  from G3 on (DS §6.1 rule 1); M-DIAG moves the element, and the name and `data-region` stay. */
export type Region = 'top' | 'ledger' | 'checks' | 'dock' | 'panel'

/** Where a part draws. `board`: the diagram host inside the board (M-DIAG). `screen`: the foundations screen host,
 *  over the board, hidden until a screen opens (M-FOUND). `sheet`: the 3D card's sheet, on the root, hidden until it
 *  opens (M-3D). Each host element carries `data-host="<name>"`. */
export type HostName = 'board' | 'screen' | 'sheet'

/** The five W4b parts (platform.md §13 W4b), W5's map (M-MAP: the lesson map, H9 and H10; lead brief 2026-11-28) and
 *  W5's practice (M-PRACTICE: the Practice tab) and free build (M-FREE: the Free build tab); each added as the map was, for the lead. */
export type PartId = 'diagram' | 'guided' | 'found' | 'shape3d' | 'terms' | 'map' | 'practice' | 'free'

export type Box = { x: number; y: number; w: number; h: number }

/** `__mo.diagram()` (platform.md §6.2, §9.2 "Hand-off frames"): each level's box and label box, each orbital's box,
 *  hit box and electrons, and each overlay copy layer.ts shows (bar and label boxes, and whether its SVG row is
 *  hidden), so a check can compare a copy with its original within 0.5 px. Filled by M-DIAG. */
export type DiagramReport = {
  levels: {
    id: string
    box: Box
    label: Box | null
    orbitals: { key: string; box: Box; hit: Box; electrons: ('up' | 'down')[]; given: number }[]
  }[]
  copies: { row: string; bar: Box | null; label: Box | null; svgHidden: boolean }[]
}

/** `__mo.shape()` (board-and-sim.md §8.8; filled by M-3D). */
export type ShapeReport = { open: string | null; frames: number; contexts: number; combineDone: boolean }

/** `__mo.checks()`: the check strip's chips (D-0024; filled by M-GUIDED). */
export type CheckReport = { key: string; state: 'wait' | 'right' | 'wrong' | 'masked'; text: string }[]

/** A shot pick as ui/shots.ts gives it (structural, so this file imports nothing from ui/). */
export type PickLike = { play: string; part: string | null; version: 'full' | 'short' | 'end'; cuts?: 'none' | 'lite'; then?: PickLike }

/** The shot player a part plays its shots on. `variant` picks a row's variant beats and haptics (H-BOND '1' to '3',
 *  H6.order 'O2+' or 'N2+'); `quiet` drops the haptics (a reveal after a wrong pick, foundations.md F1-I); `context`
 *  is the place's ShotContext, so an end frame fires its haptics for the event in Still and none where the answer was
 *  handed over (ui/shots.ts `feelsAt`, lead ruling on review w4a R2-M2). */
export type ShotPlayer = {
  play: (pick: PickLike, opts?: { variant?: string; quiet?: boolean; context?: ShotContext }) => Promise<void>
  stamp: () => ShotStamp | null
  /** A pick's whole beat table (start times of A to D and the end, ms from the shot's start) from its ui/shots.ts row,
   *  so a part times its own film from the one table (lead, M-DIAG review r1 finding 2). Null when the row has none. */
  beats: (pick: PickLike, variant?: string) => { A: number; B: number; C: number; D: number; end: number } | null
  running: () => boolean
  press: () => boolean
}

/** The motion a part may use: tweens and springs on the shared ticker, stopped for the part when the module leaves. */
export type PartMotion = {
  tween: (ms: number, curve: string | ((p: number) => number), onUpdate: (p: number) => void) => Run
  busy: () => boolean
  fx: () => FxState
}

/** What a part's `mount` gets. Everything a part needs comes through here, so diagram/, foundations/ and orbital3d/
 *  import no module file at run time. */
export type PartCtx = {
  root: HTMLElement
  /** The part's own host (null for a part with no host). */
  host: HTMLElement | null
  hosts: Readonly<Record<HostName, HTMLElement>>
  regions: Readonly<Record<Region, HTMLElement>>
  /** The layer over the page for sparks, the hand and leaving copies. */
  fx: HTMLElement
  store: Store
  actions: typeof Actions
  words: typeof Words
  painter: Painter<Region>
  /** Ask the cue for a new frame after the target changes (the cue sleeps when nothing glows). */
  cue: { wake: () => void }
  terms: TermCardControl<string, unknown>
  shots: ShotPlayer
  motion: PartMotion
  /** Haptics, throttled to one per feelGap (DS §4.10). */
  feel: (kind: Feel) => void
  onSolved: (ids: string[]) => void
  onPlace: (place: unknown) => void
  onExit: () => void
  /** The saved place as read, unchecked (saved.ts checks it). */
  place: unknown
  /** Aborts when the module leaves: pass it to addEventListener. */
  signal: AbortSignal
  /** M-3D-R (PM-2026-11-28-m3d D13): says one short line to screen readers through the module's one polite live
   *  region (`role="status"` in ui/mount.ts). A part calls it for a change it makes that a screen reader would not
   *  otherwise hear, such as the shape card opening; a new line replaces the one before. */
  announce: (text: string) => void
}

/**
 * A part. `mount` runs once per module mount and returns its teardown. The readers are asked in the order of
 * `PARTS` in ui/parts.ts; for `diagram`, `shape`, `cue`, `cueFrame` and `checks` the first part that returns a
 * value (not null, not empty) answers; `showTerm` asks each until one returns true.
 */
export type Part = {
  id: PartId
  host: HostName | null
  mount: (ctx: PartCtx) => (() => void) | void
  diagram?: () => DiagramReport | null
  shape?: () => ShapeReport | null
  /** The data-cue name of the next action (contract.ts `CueName`), or null. */
  cue?: () => string | null
  /** What the kit cue shows this frame, or null to let another part answer. */
  cueFrame?: (now: number, box: DOMRect, free: boolean) => CueFrame | null
  checks?: () => CheckReport | null
  showTerm?: (id: string) => boolean
  /** A term card's picture as HTML (the kit term card's `picture`). */
  termPicture?: (picture: unknown, label: string) => string | null
  /** True while the part's board or screen moves on its own (the hand waits). */
  busy?: () => boolean
}

/** Describe a part. Identity at run time; it types the object and keeps the names checked. */
export function definePart(p: Part): Part {
  return p
}
