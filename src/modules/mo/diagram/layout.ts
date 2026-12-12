// Where every part of the MO energy diagram sits: the engine's diagram (src/chem/mo.ts) and the screen frame in,
// coordinates in the diagram's viewBox out. Pure, no DOM. svg.ts draws the still parts from these numbers, and
// the HTML layers (electrons, overlay bars, labels' hover copies, element tags, the order box, the G1 empty
// column) are placed from the same numbers (D-0044).
//
// The numbers come from the MO plan (on Sam's machine): the phone frame and the pitch rule are
// B-guided/board-and-sim.md §13.1 and DESIGN-SPEC §6.1 rules 2 to 4; the columns §2.2 with its width rule; the
// rows §2.3; the bars §2.4; the labels §2.5; the axis §2.6; the correlation lines §2.7; the G2 pictures §2.8
// and §11. Where the plan says nothing, the choice is marked "choice" and listed in HANDOFF.md.
import type { Diagram, LevelId, MoOrder, MoStep, OrbitalKey } from '../../../chem/mo'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}
export interface Col {
  x: number
  w: number
}
export interface Seg {
  x1: number
  y1: number
  x2: number
  y2: number
}

/** The screen the board sits in. `step` picks the step group: G1 and G2, G3 (G3c and free build too), G4 to G7. */
export interface Frame {
  width: number
  height: number
  step: MoStep | 'free'
  /** G1 and G2 share the lesson's panel minimum (steps-g1-g3.md §1.2): G1 only, G2 asked, or MO-L9. Default 'g2'. */
  asks?: 'g1' | 'g2' | 'l9'
  /** The order box shows on every period 2 board from L6's H4 on (RULINGS X-M7). */
  orderBox?: boolean
  /** G6's give-back: the board drops to the 36 px floor where its panel budget needs it (§13.1). */
  giveBack?: boolean
  /** MO rethink R3 (DIRECTION.md §3.3 "Fit the floor"): the floor box the board host gives the diagram on desktop, in
   *  px, inside the tray's rim and padding. Given, the desktop pitch and column spacing fit this box and the view
   *  carries the top band; left out, the desktop layout is the fixed W4b one (foundations and practice pictures). */
  floor?: { width: number; height: number }
}
export type BoardMode = 'desktop' | 'phone' | 'landscape'
export type BoardGroup = 'g12' | 'g3' | 'g47'

/** Stroke and type sizes for one board size (§2.4 to §2.7, DS §3). */
export interface Look {
  bar: number
  lipH: number
  /** How far the lip shows below the bar. */
  lipPeek: number
  dash: string
  dashW: number
  glyph: number
  sub: number
  subDrop: number
  star: number
  /** The star's baseline above the subscript's baseline (choice: §2.5's "baseline −8" read from the subscript). */
  starRise: number
  labelH: number
  aoLabel: number
  tag: number
  /** Electron rest spots on an MO line: line center ± this (DS §3 Electron glyph). */
  spot: number
  axisWord: number
  /** The electron arrow's height and how far its tail ends below the bar's top (DS §3 Electron glyph). */
  arrowH: number
  arrowDrop: number
  /** The arrow's head width and shaft width, each drawn with a 1.5 px outline (DS §3 Electron glyph). */
  arrowHeadW: number
  arrowShaftW: number
}
const DESKTOP_LOOK: Look = { bar: 4, lipH: 4, lipPeek: 3, dash: '6 5', dashW: 1.75, glyph: 17, sub: 10.5, subDrop: 4, star: 11, starRise: 8, labelH: 22, aoLabel: 12, tag: 26, spot: 7, axisWord: 12, arrowH: 22, arrowDrop: 5, arrowHeadW: 11, arrowShaftW: 3.5 }
const PHONE_LOOK: Look = { bar: 3.5, lipH: 3, lipPeek: 3, dash: '4 4', dashW: 1.25, glyph: 14, sub: 9, subDrop: 3, star: 9.5, starRise: 6.5, labelH: 18, aoLabel: 10, tag: 22, spot: 5.5, axisWord: 10, arrowH: 18, arrowDrop: 4, arrowHeadW: 9, arrowShaftW: 3 }
/** The two looks, for a label drawn outside a board (M-FOUND, lead 2026-11-28: H4 and the F1-P name chips use the
 *  board's label renderer). */
export const LOOKS = { desktop: DESKTOP_LOOK, phone: PHONE_LOOK } as const

export interface Glyph {
  letter: 'σ' | 'π'
  star: boolean
  sub: '1s' | '2s' | '2p'
}
export interface LabelBox extends Box {
  glyph: Glyph
}
export interface OrbitalBox {
  key: OrbitalKey
  level: LevelId
  x1: number
  x2: number
  y: number
  /** The two electron rest spots, left then right. */
  spots: readonly [number, number]
  /** The orbital's tap and drop zone (§2.4 "Targets"). */
  zone: Box
}
export interface LevelBox {
  level: LevelId
  kind: 'sigma' | 'pi'
  bonding: boolean
  from: '1s' | '2s' | '2p'
  y: number
  orbitals: readonly OrbitalBox[]
  /** Where the label is drawn (est. width until greek.ts gives the glyphs' advance widths). */
  label: LabelBox
  /** The label's own target: on a phone the label column by the row pitch; on desktop the label box. */
  labelHit: Box
  /** Horizontal dashes from a station to the σ line's end (§2.7). Left first. */
  stubs: readonly Seg[]
  /** Phone: the 3 px dot where the left dashes end at the label column's edge. */
  dot: { x: number; y: number } | null
}
export interface AoBox {
  side: 'left' | 'right'
  ao: '1s' | '2s' | '2p'
  y: number
  /** Each line with its two electron rest spots, left then right: line center ± max((line + gap) / 4, the 1 px
   *  clearance floor) (DS v1.2 r3, R2-5). */
  lines: readonly { x1: number; x2: number; spots: readonly [number, number] }[]
  /** Where its correlation lines leave: the inner end of the inner line (§2.7 "Fans"). */
  fan: { x: number; y: number }
  label: Box
}
export interface LinkLine extends Seg {
  level: LevelId
  side: 'left' | 'right'
  ao: '1s' | '2s' | '2p'
}
export interface Columns {
  axis: Col
  leftAo: Col
  leftLinks: Col
  mo: Col
  rightLinks: Col
  rightAo: Col
  /** Phone only: the label column at the MO column's left (DS §9 D15). */
  label: Col | null
}
export interface MoLayout {
  mode: BoardMode
  group: BoardGroup
  order: MoOrder
  look: Look
  /** The tray (phone: the board's height from the pitch rule; desktop: the stage beside the panel). */
  board: { width: number; height: number }
  /** The width left for the columns inside the rim and the padding. */
  space: number
  rows: number
  pitch: number
  /** The diagram's own box; every coordinate here is in it. */
  view: { width: number; height: number }
  /** The view's left edge in the board: rim + side padding + half the space it leaves (§2.2: centered). */
  viewX: number
  columns: Columns
  /** The part of the MO column that holds the lines. */
  lines: Col
  /** The lines' center: every MO line is centered on it (V 4.3). */
  center: number
  /** The two correlation line stations, at the outer ends of the π pair. */
  stations: readonly [number, number]
  levels: readonly LevelBox[]
  aos: readonly AoBox[]
  links: readonly LinkLine[]
  /** Phone from G4 on: the dashed vertical in each folded AO rail. */
  rails: readonly Seg[]
  /** Element tags above each AO column, left then right (HTML, layer.ts). On a fitted desktop floor (R3) each is the
   *  faced atom's box, 46 px (DIRECTION.md §3.1 Atoms). */
  tags: readonly Box[]
  /** R3 (DIRECTION.md §3.3 "A top band"): the room kept free above the top level for the molecule after its bond
   *  forms, in view coordinates; one pitch tall on a fitted desktop floor. On a phone (no floor) it is the room above
   *  the top level's arrows inside the view, which may be 0 tall. */
  band: Box
  /** True when the layout fits a floor box (`Frame.floor`, desktop). */
  fitted: boolean
  axis: { x: number; y1: number; y2: number; headW: number; headH: number; wordX: number; wordY: number }
  /** Behind slots 3 and 4 (layer.ts, under the SVG); null unless asked for on a period 2 board. */
  orderBox: Box | null
  /** G1's empty outline over the MO column (layer.ts). */
  emptyColumn: Box
  /** H5's neutral state (§2.8): σ2p and the π2p pair at 0.6, side by side, halfway between slots 3 and 4. */
  neutral: Neutral | null
  /** The atoms' own arrows on the AO lines: the board arrow, or a smaller head and shaft at 320 wide. */
  aoArrow: { headW: number; shaftW: number; h?: number; drop?: number }
}
export interface Neutral {
  y: number
  scale: number
  sigma: { x1: number; x2: number }
  pi: readonly [{ x1: number; x2: number }, { x1: number; x2: number }]
  /** σ2p's and π2p's four slants, from the 2p fans to the stations at the mid height (a phone's left ones end at
   *  the label column's dot, as every phone left slant does, §2.5). None when the AO columns are folded. */
  slants: readonly LinkLine[]
  /** The π2p label: centered under the pair, 4 px below its lip at the neutral scale (§2.8). */
  piLabel: LabelBox
}

// ---- named values the board uses (DS §2.3: constants here, not tokens)

/** Tray rim and floor radius, desktop and phone (DS §2.3, §3 Surface). */
export const TRAY = { rimDesktop: 14, rimPhone: 10, floorRadiusDesktop: 24, floorRadiusPhone: 18 } as const
/** Row pitch on a phone: target, floor, and the floor in G1 and G2 (DS §6.1 rule 4). Desktop slots 56 to 76 (§2.3). */
export const PITCH = { target: 48, floor: 36, floorG12: 28, deskMin: 56, deskMax: 76 } as const
/** MO rethink R3, the fitted desktop floor (DIRECTION.md §3.3, Sam's answers 2026-12-09): the pitch caps (96 px for
 *  period 2, 120 px for the 1s diagram), the most the columns widen over their W4b widths (choice, R3: 1.2, so the
 *  diagram keeps a margin inside a 900 px floor), the electron arrow's height (28 px, 30 px from an 86 px pitch:
 *  DIRECTION §3.3 "28 to 30 px on desktop"), the faced atom at the top of each AO column (46 px desktop, 30 px phone,
 *  DIRECTION §3.1 Atoms) and the top band (one pitch). */
export const FIT = { capP2: 96, capP1: 120, kxMax: 1.2, arrow: 28, arrowTall: 30, tallFrom: 86, atom: 46, phoneAtom: 30 } as const
/** The W4b desktop columns the fitted floor scales: axis, AO, links, lines (σ, π and the π gap), AO lines and gaps. */
const DESK_COLS = { axis: 28, ao: 150, links: 70, lines: 220, sigma: 88, pi: 88, piGap: 22, aoLine: 32, aoGap: 12 } as const
const DESK_COLS_W = DESK_COLS.axis + 2 * DESK_COLS.ao + 2 * DESK_COLS.links + DESK_COLS.lines
/** Board overhead on a phone (§13.1): top bar 54, ledger 38 (G1, G2), strip 24 (G3 on), rim 20, padding 16. */
export const OVERHEAD = { g12: 128, rest: 114 } as const
/** Choice (the plan gives no desktop figure): top bar and ledger 112, dock 80, rim 2 × 14, padding 2 × 20. */
const DESK_OVERHEAD = 112 + 80 + 28 + 40
/** Choice: landscape moves the top bar into the panel (§13.1 rule 8), so its overhead drops the 54. */
const LANDSCAPE_OVERHEAD = { g12: 74, rest: 60 } as const
const LANDSCAPE_PANEL = 300
/** Wider than this is the desktop frame (board-and-sim.md §8.2). */
const DESKTOP_MIN_WIDTH = 880
/** DS §3 Order box: desktop 18 px past the station span each side, radius 14. */
export const ORDER_BOX_PAD = 18
export const ORDER_BOX_RADIUS = 14
/** DS v1.2 §3 Order box, phone clause: 4 px left of the label column; 2 px inside the right link column (G1 to G3);
 *  top min(5, pitch / 2 − labelH / 2 − 2) under the 2p AO row, bottom mirrored (r3, R2-11). From G4 on (r3, R2-1):
 *  6 px out from the widest label's left edge and from the π end. Desktop (r3, R2-4): top 8 px under the 2p AO row. */
const ORDER_BOX_PHONE = { labelOut: 4, linkIn: 2, aoClear: 5, labelGap: 2, foldOut: 6 } as const
const ORDER_BOX_DESK_INSET = 8
/** DS v1.2 r3 (R2-3, R2-10): the box's non-color carrier is a row of round ink2 dots at 0.75 (a 0.1 px dash with
 *  round caps every 3.6 px), which no correlation line (butt-capped dashes 4 4 or 6 5) or rail (4 4) looks like.
 *  ink2 #5f577f at 0.75 over mint #cfebdb is 3.21:1, the worst case on the floor (mintSoft 3.46:1, the box's own
 *  fill 3.37:1, paper 3.67:1); WCAG formula on tokens.ts hex values. That stays over 3:1, so the dots stay 1.75 px. */
export const ORDER_BOX_EDGE = { width: 1.75, dash: '0.1 3.5', opacity: 0.75, linecap: 'round' } as const
/** DS v1.2 r3 (R2-1, R2-2): each folded rail sits 14 px out from what is drawn (the widest label's left edge on the
 *  left, the π end on the right), so the box's side edges, 6 px out, keep 8 px to their rails. */
const RAIL_OUT = 14
/** Choice: the left rail column is 20 px, so the left rail sits 9.5 px right of the axis shaft's center. */
const RAIL_COL = 20

const groupOf = (step: Frame['step']): BoardGroup => (step === 'G1' || step === 'G2' ? 'g12' : step === 'G3' || step === 'G3c' || step === 'free' ? 'g3' : 'g47')
export const modeOf = (w: number, h: number): BoardMode => (h < 500 && w > h ? 'landscape' : w > DESKTOP_MIN_WIDTH ? 'desktop' : 'phone')

/** The panel minimum on a phone (§13.1 rule 3; steps-g1-g3.md §1.2). G4 to G7: choice, from steps-g4-g7.md §2.9's
 *  panel model (head 44 + content + foot 56: 262 at 600 px tall and up, 218 under), which gives §13.1's G4 row. */
function panelMin(f: Frame, group: BoardGroup): number {
  const tall = f.height >= 600
  if (group === 'g3') return 200
  if (group === 'g47') return tall ? 262 : 218
  const asks = f.asks ?? 'g2'
  if (!tall) return asks === 'g1' ? 206 : 227
  return asks === 'g1' ? 246 : asks === 'g2' ? 275 : 295
}

// ---- columns

interface Geometry {
  columns: Columns
  /** Lengths inside the columns. */
  sigma: number
  pi: number
  piGap: number
  aoLine: number
  aoGap: number
  rim: number
  padSide: number
  space: number
  folded: boolean
  /** The atoms' own arrows: smaller at 320 wide, where the lines step 15 px (review r1 low 9). */
  aoArrow?: { headW: number; shaftW: number }
}

function lay(widths: { axis: number; ao: number; aoRight?: number; links: number; label: number; lines: number }): Columns {
  let x = 0
  const col = (w: number): Col => {
    const c = { x, w }
    x += w
    return c
  }
  const axis = col(widths.axis)
  const leftAo = col(widths.ao)
  const leftLinks = col(widths.links)
  const mo = { x, w: widths.label + widths.lines }
  const label = widths.label ? { x, w: widths.label } : null
  x += mo.w
  const rightLinks = col(widths.links)
  const rightAo = col(widths.aoRight ?? widths.ao)
  return { axis, leftAo, leftLinks, mo, rightLinks, rightAo, label }
}

function desktopGeometry(boardWidth: number): Geometry {
  const rim = TRAY.rimDesktop
  const padSide = 24
  const space = boardWidth - 2 * (rim + padSide)
  // choice: a narrow desktop window shrinks the AO and link columns (and the AO lines in them), never the MO column
  const k = Math.min(1, Math.max(0, (space - 28 - 220) / 440))
  const ao = Math.floor(150 * k)
  const links = Math.floor(70 * k)
  return {
    columns: lay({ axis: 28, ao, links, label: 0, lines: 220 }),
    sigma: 88,
    pi: 88,
    piGap: 22,
    aoLine: 32 * k,
    aoGap: 12 * k,
    rim,
    padSide,
    space,
    folded: false,
  }
}

/** R3: the desktop columns fitted to a floor `space` px wide: every column but the axis grows with the floor up to
 *  FIT.kxMax; a floor narrower than the W4b columns shrinks the AO and link columns as desktopGeometry does. */
function fittedGeometry(space: number): Geometry {
  if (space < DESK_COLS_W) return { ...desktopGeometry(space + 2 * (TRAY.rimDesktop + 24)), rim: 0, padSide: 0, space }
  const kx = Math.min(FIT.kxMax, space / DESK_COLS_W)
  const w = (n: number) => Math.floor(n * kx)
  const lines = w(DESK_COLS.lines)
  const sigma = DESK_COLS.sigma * kx
  // the π pair and its gap fill the lines' column as in W4b (88 + 22 + 88 = 198 of 220)
  return {
    columns: lay({ axis: DESK_COLS.axis, ao: w(DESK_COLS.ao), links: w(DESK_COLS.links), label: 0, lines }),
    sigma,
    pi: DESK_COLS.pi * kx,
    piGap: DESK_COLS.piGap * kx,
    aoLine: DESK_COLS.aoLine * kx,
    aoGap: DESK_COLS.aoGap * kx,
    rim: 0,
    padSide: 0,
    space,
    folded: false,
  }
}

/** R3: the desktop look for a fitted floor: the arrow FIT.arrow or FIT.arrowTall px tall, its head, shaft, tail drop
 *  and rest spots scaled by the same factor over the W4b 22 px arrow (DIRECTION.md §3.3 "Electrons you can read"),
 *  and the faced atom's size in place of the 26 px tag. */
export function fittedLook(pitch: number): Look {
  const arrowH = pitch >= FIT.tallFrom ? FIT.arrowTall : FIT.arrow
  const k = arrowH / DESKTOP_LOOK.arrowH
  const half = (n: number) => Math.round(n * k * 2) / 2
  return { ...DESKTOP_LOOK, arrowH, arrowDrop: half(DESKTOP_LOOK.arrowDrop), arrowHeadW: half(DESKTOP_LOOK.arrowHeadW), arrowShaftW: half(DESKTOP_LOOK.arrowShaftW), spot: half(DESKTOP_LOOK.spot), tag: FIT.atom }
}

/** R3 (Sam's answers 2026-12-11 in DIRECTION.md: phone electrons "Approve, 22 px (Recommended)"): on a phone board
 *  whose pitch is 44 px or more the MO column's arrows are 22 px, their head, shaft, tail drop and rest spots scaled
 *  by 22 / 18. The atoms' own arrows on the AO lines keep the 18 px look (`aoArrow`), so their spacing rules
 *  (DS v1.2 r3, R2-5, R2-17) hold as they are. */
export const PHONE_TALL = { arrow: 22, from: 44 } as const
export function phoneLook(pitch: number): Look {
  if (pitch < PHONE_TALL.from) return PHONE_LOOK
  const k = PHONE_TALL.arrow / PHONE_LOOK.arrowH
  const half = (n: number) => Math.round(n * k * 2) / 2
  return { ...PHONE_LOOK, arrowH: PHONE_TALL.arrow, arrowDrop: half(PHONE_LOOK.arrowDrop), arrowHeadW: half(PHONE_LOOK.arrowHeadW), arrowShaftW: half(PHONE_LOOK.arrowShaftW), spot: half(PHONE_LOOK.spot) }
}

/** §2.2's width rule (G1 to G3 and free build) and the folded layout (G4 to G7), on a phone or held sideways. */
function phoneGeometry(boardWidth: number, folded: boolean): Geometry {
  const fit = (rim: number, padSide: number) => boardWidth - 2 * rim - 2 * padSide
  if (folded) {
    // DS v1.2 r3 (R2-2): the label column is the widest label's estimated width (σ*2p) + 6. The view is as wide right
    // of the σ line's center as left of it, so the σ line sits on the board's center: the right rail column takes
    // the axis + the left rail column + the label column. 2 × (14 + 20 + 25.12 + 88 + 6) = 306.24 fits 322 (390)
    // and 307 (375). At 320 wide (rim 6, padding 4, space 268) the lines shrink to fit: 68 px.
    const label = labelTextWidth(PHONE_LOOK) + 6
    const left = 14 + RAIL_COL + label
    const room = (space: number) => Math.floor(space / 2 - left - 6)
    const full = room(fit(10, 8)) >= 88
    const [rim, padSide] = full ? [10, 8] : [6, 4]
    const line = Math.min(88, room(fit(rim, padSide)))
    return { columns: lay({ axis: 14, ao: RAIL_COL, aoRight: left, links: 0, label, lines: 2 * line + 12 }), sigma: line, pi: line, piGap: 12, aoLine: 0, aoGap: 0, rim, padSide, space: fit(rim, padSide), folded }
  }
  // DS v1.2: the AO columns shrink 64 → 56 before the links 18 → 10 (F10), and the AO line group sits 3 px in
  // from each column edge (F12): 3 × 16 + 2 × 5 = 58 in 64, 3 × 14 + 2 × 4 = 50 in 56, 3 × 12 + 2 × 3 = 42 in 48.
  const steps = [
    { rim: 10, padSide: 8, ao: 64, aoLine: 16, aoGap: 5, links: 18, label: 44, line: 52, gap: 10 },
    { rim: 10, padSide: 8, ao: 56, aoLine: 14, aoGap: 4, links: 18, label: 44, line: 52, gap: 10 },
    { rim: 10, padSide: 8, ao: 56, aoLine: 14, aoGap: 4, links: 10, label: 44, line: 52, gap: 10 },
    { rim: 10, padSide: 4, ao: 56, aoLine: 14, aoGap: 4, links: 10, label: 44, line: 52, gap: 10 },
    { rim: 6, padSide: 4, ao: 48, aoLine: 12, aoGap: 3, links: 10, label: 40, line: 44, gap: 8 },
  ]
  const total = (s: (typeof steps)[number]) => 14 + 2 * s.ao + 2 * s.links + s.label + 2 * s.line + s.gap
  const s = steps.find((st) => total(st) <= fit(st.rim, st.padSide)) ?? nth(steps, steps.length - 1)
  // 320 wide (overflow only): the AO lines step 15 px, so the atoms' arrows take a 7 px head and a 2.5 px shaft and
  // keep 1 px clear inside a pair and across lines, as BUILD-LOG's follow-up asked ("smaller AO arrow head")
  const narrow = s.aoLine + s.aoGap < 17
  return {
    aoArrow: narrow ? { headW: 7, shaftW: 2.5 } : undefined,
    columns: lay({ axis: 14, ao: s.ao, links: s.links, label: s.label, lines: 2 * s.line + s.gap }),
    sigma: s.line,
    pi: s.line,
    piGap: s.gap,
    aoLine: s.aoLine,
    aoGap: s.aoGap,
    rim: s.rim,
    padSide: s.padSide,
    space: fit(s.rim, s.padSide),
    folded,
  }
}

// ---- label sizes (est.: greek.ts, K-MOTION in W3, will give the glyphs' advance widths)

export function glyphOf(level: LevelId): Glyph {
  return { letter: level.startsWith('pi') ? 'π' : 'σ', star: level.endsWith('-star'), sub: level.includes('1s') ? '1s' : level.includes('2s') ? '2s' : '2p' }
}
/** Est. width of a label's text: the Greek letter plus its two-character subscript (the star sits over the subscript). */
export const labelTextWidth = (look: Look): number => 0.62 * look.glyph + 2 * 0.58 * look.sub
/** Desktop: the 12 px cube mark after the label, 4 px clear (§2.5). */
export const CUBE = { size: 12, gap: 4 } as const

// ---- the layout

const r2 = (n: number) => Math.round(n * 100) / 100
/** a[i], for an index the code has already bounded. */
function nth<T>(a: readonly T[], i: number): T {
  const v = a[i]
  if (v === undefined) throw new Error(`no item ${i}`)
  return v
}

export function layout(d: Diagram, f: Frame): MoLayout {
  const mode = modeOf(f.width, f.height)
  const group = groupOf(f.step)
  const fitted = mode === 'desktop' && !!f.floor
  let look = mode === 'desktop' ? DESKTOP_LOOK : PHONE_LOOK
  const period1 = d.order === '1s'
  const folded = mode !== 'desktop' && group === 'g47'
  // §2.3: the 1.5-slot gap between the 2s and 2p blocks closes when the AO columns fold
  const gap = !folded
  const rows = period1 ? (folded ? 2 : 2.5) : gap ? 6.5 : 6

  // ---- height: the pitch rule
  let boardWidth: number
  let boardHeight: number
  let pitch: number
  let bottomExtra = 0
  if (fitted) {
    // R3 (DIRECTION.md §3.3 "Fit the floor"; Sam's answers 2026-12-09): the rows plus the top band share the floor's
    // height, the lowest label keeps its room under its line when the slot is short, and the pitch stops at its cap
    const fl = f.floor!
    boardWidth = fl.width
    boardHeight = fl.height
    const labelRoom = look.bar / 2 + look.lipPeek + 4 + look.labelH
    const even = fl.height / (rows + 1)
    const raw = even >= 2 * labelRoom ? even : (fl.height - labelRoom) / (rows + 0.5)
    pitch = Math.max(PITCH.floor, Math.min(period1 ? FIT.capP1 : FIT.capP2, raw))
    look = fittedLook(pitch)
    bottomExtra = Math.max(0, labelRoom - pitch / 2)
  } else if (mode === 'desktop') {
    const panel = Math.min(452, Math.max(370, 0.32 * f.width))
    boardWidth = f.width - panel
    boardHeight = f.height
    // period 1 uses period 2's slot (§2.3)
    pitch = Math.min(PITCH.deskMax, Math.max(PITCH.deskMin, (f.height - DESK_OVERHEAD) / 6.5))
    // room for the lowest label under its line when the slot is short
    bottomExtra = Math.max(0, look.bar / 2 + look.lipPeek + 4 + look.labelH - pitch / 2)
  } else {
    const floor = group === 'g12' ? PITCH.floorG12 : PITCH.floor
    const overhead = mode === 'landscape' ? LANDSCAPE_OVERHEAD[group === 'g12' ? 'g12' : 'rest'] : OVERHEAD[group === 'g12' ? 'g12' : 'rest']
    if (mode === 'landscape') {
      boardWidth = f.width - LANDSCAPE_PANEL - 32
      boardHeight = f.height
      pitch = Math.min(PITCH.target, Math.max(floor, (f.height - overhead) / rows))
    } else {
      boardWidth = f.width - 32
      if (f.giveBack && group === 'g47') boardHeight = overhead + rows * PITCH.floor
      else {
        boardHeight = Math.min(0.62 * f.height, Math.max(0.44 * f.height, overhead + rows * PITCH.target))
        boardHeight = Math.min(boardHeight, f.height - panelMin(f, group))
        boardHeight = Math.max(boardHeight, overhead + rows * floor)
      }
      pitch = Math.min(PITCH.target, (boardHeight - overhead) / rows)
    }
  }

  // R3: a phone's arrows grow at a 44 px pitch and up (phoneLook); the AO arrows keep the 18 px look
  if (mode !== 'desktop') look = phoneLook(pitch)
  const aoBase = mode !== 'desktop' ? { headW: PHONE_LOOK.arrowHeadW, shaftW: PHONE_LOOK.arrowShaftW, h: PHONE_LOOK.arrowH, drop: PHONE_LOOK.arrowDrop } : null

  // ---- columns
  const g = fitted ? fittedGeometry(boardWidth) : mode === 'desktop' ? desktopGeometry(boardWidth) : phoneGeometry(boardWidth, folded)
  const c = g.columns
  const lines: Col = c.label ? { x: c.label.x + c.label.w, w: c.mo.w - c.label.w } : c.mo
  const center = lines.x + lines.w / 2
  const half = g.pi + g.piGap / 2
  const stations = [center - half, center + half] as const
  const viewWidth = c.rightAo.x + c.rightAo.w
  const tw = labelTextWidth(look)
  // phone: a label's right edge sits 6 px from the lines; its target stops 3 px past it and the zones start there (F6)
  const labelEdge = lines.x - 6

  // ---- rows: slots bottom to top in units of the pitch (§2.3)
  const units = period1 ? [0, 1] : gap ? [0, 1, 2.5, 3.5, 4.5, 5.5] : [0, 1, 2, 3, 4, 5]
  // R3: a fitted floor keeps one pitch free above the top level's slot (the top band)
  const bandH = fitted ? pitch : 0
  const H = r2((rows + (fitted ? 1 : 0)) * pitch + bottomExtra)
  const yAt = (u: number) => H - bottomExtra - (0.5 + u) * pitch
  const ys = d.levels.map((_, i) => yAt(nth(units, i)))

  const levels: LevelBox[] = d.levels.map((lv, i) => {
    const y = nth(ys, i)
    const top = i === d.levels.length - 1 ? 0 : (y + nth(ys, i + 1)) / 2
    const bottom = i === 0 ? H : (y + nth(ys, i - 1)) / 2
    const zx1 = mode === 'desktop' ? c.mo.x - 24 : labelEdge + 3
    // DS v1.2 (F7): never past the view, so a hit layer clipped to the SVG keeps every zone whole
    const zx2 = mode === 'desktop' ? c.mo.x + c.mo.w + 24 : Math.min(c.mo.x + c.mo.w + 12, viewWidth)
    const spans: { x1: number; x2: number }[] = lv.kind === 'pi' ? [{ x1: center - half, x2: center - half + g.pi }, { x1: center + g.piGap / 2, x2: center + half }] : [{ x1: center - g.sigma / 2, x2: center + g.sigma / 2 }]
    const orbitals: OrbitalBox[] = lv.orbitals.map((key, j) => {
      const s = nth(spans, j)
      const mid = (s.x1 + s.x2) / 2
      const zl = lv.kind === 'pi' && j === 1 ? center : zx1
      const zr = lv.kind === 'pi' && j === 0 ? center : zx2
      return { key, level: lv.level, x1: s.x1, x2: s.x2, y, spots: [mid - look.spot, mid + look.spot], zone: { x: zl, y: top, w: zr - zl, h: bottom - top } }
    })
    let label: LabelBox
    let labelHit: Box
    if (c.label) {
      label = { x: labelEdge - tw, y: y - look.labelH / 2, w: tw, h: look.labelH, glyph: glyphOf(lv.level) }
      // folded (r3): the label column is only the label + 6, so the target starts at the axis column's right edge
      const hx = folded ? c.axis.x + c.axis.w : c.label.x
      labelHit = { x: hx, y: y - pitch / 2, w: labelEdge + 3 - hx, h: pitch }
    } else {
      const w = tw + CUBE.gap + CUBE.size
      label = { x: center - w / 2, y: y + look.bar / 2 + look.lipPeek + 4, w, h: look.labelH, glyph: glyphOf(lv.level) }
      labelHit = { x: label.x, y: label.y, w: label.w, h: label.h }
    }
    const stubs: Seg[] = []
    if (lv.kind === 'sigma' && !folded) {
      if (!c.label) stubs.push({ x1: stations[0], y1: y, x2: nth(spans, 0).x1, y2: y })
      stubs.push({ x1: nth(spans, 0).x2, y1: y, x2: stations[1], y2: y })
    }
    const dot = c.label && !folded ? { x: c.label.x, y } : null
    return { level: lv.level, kind: lv.kind, bonding: lv.bonding, from: lv.from, y, orbitals, label, labelHit, stubs, dot }
  })
  const yOf = (id: LevelId) => levels.find((v) => v.level === id)!.y

  // ---- AO columns, their links, the rails
  const aos: AoBox[] = []
  const links: LinkLine[] = []
  const rails: Seg[] = []
  const tags: Box[] = []
  if (folded) {
    for (const x of [c.mo.x - RAIL_OUT, stations[1] + RAIL_OUT]) rails.push({ x1: x, y1: nth(ys, 0), x2: x, y2: nth(ys, ys.length - 1) })
  } else {
    for (const side of ['left', 'right'] as const) {
      const col = side === 'left' ? c.leftAo : c.rightAo
      const mid = col.x + col.w / 2
      for (const a of d.atomic) {
        const y = (yOf(a.between[0]) + yOf(a.between[1])) / 2
        const n = a.orbitals
        const span = n * g.aoLine + (n - 1) * g.aoGap
        // DS v1.2 r3 (R2-5, R2-12, R2-17): a quarter of the line step balances the gap inside a pair against the gap
        // to the next line; the floor keeps a head (outline 1.5) 1 px clear of the partner's shaft inside a pair
        const aa = g.aoArrow ?? aoBase ?? { headW: look.arrowHeadW, shaftW: look.arrowShaftW }
        const floor = ((aa.headW + 1.5) / 2 + (aa.shaftW + 1.5) / 2 + 1) / 2
        const s = Math.max((g.aoLine + g.aoGap) / 4, floor)
        const ls = Array.from({ length: n }, (_, k) => {
          const x1 = mid - span / 2 + k * (g.aoLine + g.aoGap)
          const m = x1 + g.aoLine / 2
          return { x1, x2: x1 + g.aoLine, spots: [m - s, m + s] as const }
        })
        const fan = { x: side === 'left' ? nth(ls, n - 1).x2 : nth(ls, 0).x1, y }
        const lh = look.aoLabel + 2
        const lw = 2 * 0.6 * look.aoLabel
        aos.push({ side, ao: a.ao, y, lines: ls, fan, label: { x: mid - lw / 2, y: y + look.bar / 2 + look.lipPeek + 2, w: lw, h: lh } })
        for (const lv of levels.filter((v) => v.from === a.ao)) {
          const x2 = side === 'right' ? stations[1] : c.label ? c.label.x : stations[0]
          links.push({ level: lv.level, side, ao: a.ao, x1: fan.x, y1: y, x2, y2: lv.y })
        }
      }
      // the element tag sits above the top AO line (2p, or 1s for period 1), 4 px clear of the arrows that grow up
      // from its bar: (arrow height − tail drop) + 4 above the bar's top (DS v1.2, F17)
      const topAo = aos.filter((a) => a.side === side).reduce((a, b) => (b.y < a.y ? b : a))
      // R3: over the AO arrows, which keep the 18 px look on a phone (aoBase)
      const aoH = aoBase?.h ?? look.arrowH
      const aoDrop = aoBase?.drop ?? look.arrowDrop
      tags.push({ x: mid - look.tag / 2, y: topAo.y - look.bar / 2 - (aoH - aoDrop) - 4 - look.tag, w: look.tag, h: look.tag })
    }
  }

  // ---- axis (§2.6): from 8 px under the lowest level to 8 px over the highest, in its column
  const axis =
    mode === 'desktop'
      ? { x: 20, wordX: 12 }
      : // phone: the word at 10 px inside the 14 px column, beside the shaft
        { x: 10.5, wordX: 7 }
  const axisY1 = nth(ys, 0) + 8
  const axisY2 = nth(ys, ys.length - 1) - 8

  // ---- order box, empty column, H5's neutral state
  let orderBox: Box | null = null
  if (f.orderBox && !period1) {
    if (!c.label) {
      // r3 (R2-4): the top sits 8 px under the 2p AO row; the bottom insets 8 too where the lower label (under its
      // line) keeps 2 px inside, and otherwise stops 2 px under that label
      const top = nth(ys, 3) - pitch / 2 + ORDER_BOX_DESK_INSET
      const low = nth(levels, 2).label
      const bottom = Math.max(nth(ys, 2) + pitch / 2 - ORDER_BOX_DESK_INSET, low.y + low.h + 2)
      orderBox = { x: stations[0] - ORDER_BOX_PAD, y: top, w: stations[1] - stations[0] + 2 * ORDER_BOX_PAD, h: bottom - top }
    } else {
      // DS v1.2 §3 Order box, phone clause (F1, F2, F4, F16) and r3: σ2p's and π2p's labels sit inside; G1 to G3 the
      // right edge stays in the link column and the top starts under the 2p AO row; from G4 on the box hugs what is
      // drawn (R2-1), 6 px out from the widest label and the π end, 8 px from each rail.
      const labelLeft = Math.min(...levels.map((v) => v.label.x))
      const x1 = folded ? labelLeft - ORDER_BOX_PHONE.foldOut : c.label.x - ORDER_BOX_PHONE.labelOut
      const x2 = folded ? stations[1] + ORDER_BOX_PHONE.foldOut : c.rightLinks.x + c.rightLinks.w - ORDER_BOX_PHONE.linkIn
      const inset = folded ? 0 : Math.min(ORDER_BOX_PHONE.aoClear, pitch / 2 - look.labelH / 2 - ORDER_BOX_PHONE.labelGap)
      const top = nth(ys, 3) - pitch / 2 + inset
      const bottom = nth(ys, 2) + pitch / 2 - inset
      orderBox = { x: x1, y: top, w: x2 - x1, h: bottom - top }
    }
  }
  let neutral: Neutral | null = null
  if (!period1) {
    const k = 0.6
    const nGap = mode === 'desktop' ? 12 : 8
    const sw = g.sigma * k
    const pw = (2 * g.pi + g.piGap) * k
    const x0 = center - (sw + nGap + pw) / 2
    const px = x0 + sw + nGap
    const ny = (yOf('sigma2p') + yOf('pi2p')) / 2
    const slants: LinkLine[] = []
    for (const a of aos.filter((x) => x.ao === '2p'))
      for (const level of ['sigma2p', 'pi2p'] as const) slants.push({ level, side: a.side, ao: '2p', x1: a.fan.x, y1: a.fan.y, x2: a.side === 'right' ? stations[1] : c.label ? c.label.x : stations[0], y2: ny })
    const piMid = px + pw / 2
    const piW = c.label ? tw : tw + CUBE.gap + CUBE.size
    neutral = {
      y: ny,
      scale: k,
      sigma: { x1: x0, x2: x0 + sw },
      pi: [
        { x1: px, x2: px + g.pi * k },
        { x1: px + (g.pi + g.piGap) * k, x2: px + pw },
      ],
      slants,
      piLabel: { x: piMid - piW / 2, y: ny + k * (look.bar / 2 + look.lipPeek) + 4, w: piW, h: look.labelH, glyph: glyphOf('pi2p') },
    }
  }

  // the band: a fitted floor's top pitch; elsewhere the room over the top level's arrows (layer.ts places the molecule)
  const topArrow = nth(ys, ys.length - 1) - look.bar / 2 - (look.arrowH - look.arrowDrop) - 4
  const band: Box = { x: 0, y: 0, w: viewWidth, h: fitted ? bandH : Math.max(0, topArrow) }

  return {
    mode,
    group,
    order: d.order,
    look,
    band,
    fitted,
    board: { width: boardWidth, height: r2(boardHeight) },
    space: g.space,
    rows,
    pitch,
    view: { width: viewWidth, height: H },
    viewX: g.rim + g.padSide + (g.space - viewWidth) / 2,
    columns: c,
    lines,
    center,
    stations,
    levels,
    aos,
    links,
    rails,
    tags,
    axis: { x: axis.x, y1: axisY1, y2: axisY2, headW: 8, headH: 7, wordX: axis.wordX, wordY: (axisY1 + axisY2) / 2 },
    orderBox,
    emptyColumn: { x: c.mo.x, y: 0, w: c.mo.w, h: H },
    neutral,
    aoArrow: g.aoArrow ?? aoBase ?? { headW: look.arrowHeadW, shaftW: look.arrowShaftW },
  }
}

// ---- the G4 fold (board §2.2's snapshot crossfade on a phone; DS v1.2, F18)

/** One block of level rows that moves as one: the 2s rows and the 2p rows (period 1: its two rows). */
export interface FoldBlock {
  levels: readonly LevelId[]
  /** The block's center y in G3's view and in G4's view (the two views' tops sit at one board y: G3 and G4 share the
   *  114 px overhead, §13.1). */
  y3: number
  y4: number
}
export interface Fold {
  /** G4's view sits this far right of G3's in the board (each is centered in the space for columns). */
  dx: number
  /** The lines' centers, each in its own view. */
  x3: number
  x4: number
  /** G4's π pair span over G3's (188 / 114 at 390 wide), and G4's pitch over G3's. */
  scaleX: number
  scaleY: number
  blocks: readonly FoldBlock[]
  /** r3 (R2-14): each level's label moves by translate only, from its G3 box to its G4 box (in the board). */
  labels: readonly FoldMove[]
  /** Each level's G3 dot moves by translate only to G4's label column edge on its row (G4 draws no dot). */
  dots: readonly FoldMove[]
}
/** A translate-only move for one level's label or dot: (tx, ty) in the snapshot's view units carries the G3 part onto
 *  its G4 place; the live SVG starts its part at (−tx, −ty). */
export interface FoldMove {
  level: LevelId
  tx: number
  ty: number
}

/** The geometry of the G3 → G4 fold: which way each block of bars moves and by how much, and each label's and dot's
 *  own translate (r3, R2-14: a label scaled with its block would land 16 px off and 1.65 times too wide). Rows
 *  outside the blocks (axis, AO rows, slants, rails) cross-fade in place with no transform. */
export function foldTransform(g3: MoLayout, g4: MoLayout): Fold {
  const dx = g4.viewX - g3.viewX
  const span = (l: MoLayout) => l.stations[1] - l.stations[0]
  const groups: LevelId[][] = g3.order === '1s' ? [['sigma1s', 'sigma1s-star']] : [['sigma2s', 'sigma2s-star'], g3.levels.slice(2).map((v) => v.level)]
  const mean = (l: MoLayout, ids: readonly LevelId[]) => ids.reduce((s, id) => s + l.levels.find((v) => v.level === id)!.y, 0) / ids.length
  return {
    dx,
    x3: g3.center,
    x4: g4.center,
    scaleX: span(g4) / span(g3),
    scaleY: g4.pitch / g3.pitch,
    blocks: groups.map((levels) => ({ levels, y3: mean(g3, levels), y4: mean(g4, levels) })),
    labels: g3.levels.map((v3) => {
      const v4 = g4.levels.find((v) => v.level === v3.level)!
      return { level: v3.level, tx: v4.label.x + dx - v3.label.x, ty: v4.label.y - v3.label.y }
    }),
    dots: g3.levels.map((v3) => {
      const v4 = g4.levels.find((v) => v.level === v3.level)!
      const from = v3.dot ?? { x: v3.label.x, y: v3.y }
      return { level: v3.level, tx: (g4.columns.label?.x ?? v4.label.x) + dx - from.x, ty: v4.y - from.y }
    }),
  }
}

/** One label's or dot's CSS for the crossfade, translate only (sx = sy = 1): the snapshot runs it from none to this
 *  over 0 to 240 ms; the live SVG's label starts at this and runs back to none by 320 ms. */
export function foldPartCss(m: FoldMove, layer: 'snapshot' | 'live'): { tx: number; ty: number; css: string } {
  const [tx, ty] = layer === 'snapshot' ? [m.tx, m.ty] : [-m.tx, -m.ty]
  return { tx, ty, css: `translate(${r2(tx)}px, ${r2(ty)}px)` }
}

/** One block's CSS for the crossfade, in that layer's own view units: transform-origin (ox, oy), then
 *  translate(tx, ty) scale(sx, sy). The snapshot (G3's SVG) runs it from none to this over 0 to 240 ms; the live
 *  SVG (G4's) starts at this and runs back to none by 320 ms. */
export function foldCss(f: Fold, b: FoldBlock, layer: 'snapshot' | 'live'): { ox: number; oy: number; tx: number; ty: number; sx: number; sy: number; css: string } {
  const t =
    layer === 'snapshot'
      ? { ox: f.x3, oy: b.y3, tx: f.x4 + f.dx - f.x3, ty: b.y4 - b.y3, sx: f.scaleX, sy: f.scaleY }
      : { ox: f.x4, oy: b.y4, tx: f.x3 - f.dx - f.x4, ty: b.y3 - b.y4, sx: 1 / f.scaleX, sy: 1 / f.scaleY }
  return { ...t, css: `translate(${r2(t.tx)}px, ${r2(t.ty)}px) scale(${Math.round(t.sx * 1e4) / 1e4}, ${Math.round(t.sy * 1e4) / 1e4})` }
}

// ---- the G2 pictures (§2.8, §11): the MO column only, σ one line, π a pair, the order box in both period 2
// pictures, no labels, no arrows, lines 3 px, rows at least 18 px, the 1s picture centered at the same pitch.

export interface MiniLayout {
  order: MoOrder
  width: number
  height: number
  pitch: number
  bar: number
  levels: readonly { level: LevelId; kind: 'sigma' | 'pi'; y: number; orbitals: readonly { key: OrbitalKey; x1: number; x2: number; y: number }[] }[]
  orderBox: Box | null
  /** DS v1.2 (F14): the board's radius 14 scaled by the mini pitch over the 48 px phone pitch. */
  orderBoxRadius: number
}
/** Choice: the order box runs 6 px past the stations each side, the π gap is 8 px and σ is as long as one π line. */
const MINI = { boxPad: 6, piGap: 8, bar: 3, lip: 3 } as const

export function miniLayout(d: Diagram, size: { width: number; height: number; padding: number }): MiniLayout {
  const inner = size.width - 2 * size.padding
  const half = inner / 2 - MINI.boxPad
  const line = (2 * half - MINI.piGap) / 2
  const center = size.width / 2
  // six rows span five pitches; the frame's lip and the bar's own height come off the inner height (steps-g1-g3 §1.2)
  const pitch = Math.max(18, (size.height - 2 * size.padding - MINI.lip - MINI.bar) / 5)
  const n = d.levels.length
  const y0 = size.height / 2 + ((n - 1) / 2) * pitch
  const levels = d.levels.map((lv, i) => {
    const y = y0 - i * pitch
    const spans = lv.kind === 'pi' ? [center - half, center + MINI.piGap / 2] : [center - line / 2]
    return { level: lv.level, kind: lv.kind, y, orbitals: lv.orbitals.map((key, j) => ({ key, x1: nth(spans, j), x2: nth(spans, j) + line, y })) }
  })
  const orderBox = d.order === '1s' ? null : { x: center - half - MINI.boxPad, y: nth(levels, 3).y - pitch / 2, w: 2 * (half + MINI.boxPad), h: pitch * 2 }
  return { order: d.order, width: size.width, height: size.height, pitch, bar: MINI.bar, levels, orderBox, orderBoxRadius: r2((ORDER_BOX_RADIUS * pitch) / PITCH.target) }
}
