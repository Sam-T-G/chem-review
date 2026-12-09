// The drawn shape of each MO level, as the course slides draw them (plan board-and-sim.md §8.4: S18 "Add" and
// "Subtract", S19 σpx, σ*px, πp, π*p), and the flat SVG poster each card opens on (platform.md §7 "Poster first").
// Drawn shapes, not computed surfaces: a few lobe outlines (oval, teardrop, half-sphere), scaled and placed. The 3D
// scene (scene.ts) turns the same outlines into lathe meshes, so the poster and the 3D model always agree. Pure.
//
// Units: the two nuclei sit on the x axis at x = -0.5 and +0.5 (the bond along x, as src/chem/mo.ts `combine` has
// it); y is up. Every lobe lies in the xy plane: a π level shows its left orbital (π2py, above and below the axis).
import type { LevelId } from '../../../chem/mo'

/** One lobe. `ball`: an oval centered on (x, y), `len` along `angle` and `wid` across. `drop`: a p-orbital lobe with its
 *  point on (x, y) running `len` along `angle`, `wid` at its widest. `half`: a half-sphere whose flat face sits on (x, y),
 *  its dome `len` along `angle`. `sign` is the phase: +1 or -1 (the + and − of S18, S19). `angle` in degrees, 0 = +x. */
export type Lobe = { kind: 'ball' | 'drop' | 'half'; sign: 1 | -1; x: number; y: number; angle: number; len: number; wid: number; atom?: 'left' | 'right' }

export type Node = 'between' | 'axis'

export type LevelShape = {
  /** The finished MO's lobes. */
  mo: readonly Lobe[]
  /** The two atoms' orbitals the combine starts from, each on its own nucleus. */
  aos: readonly Lobe[]
  /** Node planes: between the nuclei (σ*, π*), through the axis (π, π*). */
  nodes: readonly Node[]
  /** The atomic orbitals it is made from. */
  ao: '1s' | '2s' | '2p'
  bonding: boolean
}

export const NUCLEUS_X = 0.5

const L = -NUCLEUS_X
const R = NUCLEUS_X

/** Two s orbitals on the nuclei, in phase or out of phase (S18). */
const sAos = (bonding: boolean): Lobe[] => [
  { kind: 'ball', sign: 1, x: L, y: 0, angle: 0, len: 0.7, wid: 0.7, atom: 'left' },
  { kind: 'ball', sign: bonding ? 1 : -1, x: R, y: 0, angle: 0, len: 0.7, wid: 0.7, atom: 'right' },
]
/** Two p orbitals end to end (px), the facing lobes in phase or out of phase (S19 σpx, σ*px). */
const pxAos = (bonding: boolean): Lobe[] => {
  const p = (x: number, angle: number, sign: 1 | -1, atom: 'left' | 'right'): Lobe => ({ kind: 'drop', sign, x, y: 0, angle, len: 0.6, wid: 0.42, atom })
  return [p(L, 0, 1, 'left'), p(L, 180, -1, 'left'), p(R, 180, bonding ? 1 : -1, 'right'), p(R, 0, bonding ? -1 : 1, 'right')]
}
/** Two p orbitals side by side (py), in phase or out of phase (S19 πp, π*p). */
const pyAos = (bonding: boolean): Lobe[] => {
  const p = (x: number, angle: number, sign: 1 | -1, atom: 'left' | 'right'): Lobe => ({ kind: 'drop', sign, x, y: 0, angle, len: 0.6, wid: 0.42, atom })
  return [p(L, 90, 1, 'left'), p(L, 270, -1, 'left'), p(R, 90, bonding ? 1 : -1, 'right'), p(R, 270, bonding ? -1 : 1, 'right')]
}

/** σ from s: one oval around both nuclei, one color (S18 "Add"). */
const sigmaS: Lobe[] = [{ kind: 'ball', sign: 1, x: 0, y: 0, angle: 0, len: 1.7, wid: 0.92 }]
/** σ* from s: a half-sphere on each nucleus, flat faces toward each other, in the two colors (S18 "Subtract"). */
const sigmaSStar: Lobe[] = [
  { kind: 'half', sign: 1, x: -0.12, y: 0, angle: 180, len: 0.66, wid: 0.88 },
  { kind: 'half', sign: -1, x: 0.12, y: 0, angle: 0, len: 0.66, wid: 0.88 },
]
/** σ from p: a large oval between the nuclei, a small lobe outside each, the small lobes the other color (S19 σpx). */
const sigmaP: Lobe[] = [
  { kind: 'ball', sign: 1, x: 0, y: 0, angle: 0, len: 1.3, wid: 0.74 },
  { kind: 'drop', sign: -1, x: L, y: 0, angle: 180, len: 0.42, wid: 0.32 },
  { kind: 'drop', sign: -1, x: R, y: 0, angle: 0, len: 0.42, wid: 0.32 },
]
/** σ* from p: on each nucleus a large lobe facing out and a small one facing in, each atom's lobes alternating (S19 σ*px). */
const sigmaPStar: Lobe[] = [
  { kind: 'drop', sign: -1, x: L, y: 0, angle: 180, len: 0.74, wid: 0.5 },
  { kind: 'drop', sign: 1, x: L, y: 0, angle: 0, len: 0.3, wid: 0.26 },
  { kind: 'drop', sign: -1, x: R, y: 0, angle: 180, len: 0.3, wid: 0.26 },
  { kind: 'drop', sign: 1, x: R, y: 0, angle: 0, len: 0.74, wid: 0.5 },
]
/** π: one long lobe above the axis spanning both nuclei, one below, in the two colors (S19 πp). */
const pi: Lobe[] = [
  { kind: 'ball', sign: 1, x: 0, y: 0.34, angle: 0, len: 1.75, wid: 0.5 },
  { kind: 'ball', sign: -1, x: 0, y: -0.34, angle: 0, len: 1.75, wid: 0.5 },
]
/** π*: four lobes, one up and one down on each nucleus, leaning apart; the colors alternate across the node (S19 π*p). */
const piStar: Lobe[] = [
  { kind: 'drop', sign: 1, x: L, y: 0, angle: 110, len: 0.68, wid: 0.42 },
  { kind: 'drop', sign: -1, x: L, y: 0, angle: 250, len: 0.68, wid: 0.42 },
  { kind: 'drop', sign: -1, x: R, y: 0, angle: 70, len: 0.68, wid: 0.42 },
  { kind: 'drop', sign: 1, x: R, y: 0, angle: 290, len: 0.68, wid: 0.42 },
]

export const SHAPES: Readonly<Record<LevelId, LevelShape>> = {
  sigma1s: { mo: sigmaS, aos: sAos(true), nodes: [], ao: '1s', bonding: true },
  'sigma1s-star': { mo: sigmaSStar, aos: sAos(false), nodes: ['between'], ao: '1s', bonding: false },
  sigma2s: { mo: sigmaS, aos: sAos(true), nodes: [], ao: '2s', bonding: true },
  'sigma2s-star': { mo: sigmaSStar, aos: sAos(false), nodes: ['between'], ao: '2s', bonding: false },
  sigma2p: { mo: sigmaP, aos: pxAos(true), nodes: [], ao: '2p', bonding: true },
  'sigma2p-star': { mo: sigmaPStar, aos: pxAos(false), nodes: ['between'], ao: '2p', bonding: false },
  pi2p: { mo: pi, aos: pyAos(true), nodes: ['axis'], ao: '2p', bonding: true },
  'pi2p-star': { mo: piStar, aos: pyAos(false), nodes: ['between', 'axis'], ao: '2p', bonding: false },
}

/** The lobe's profile as (axial, radial) pairs from its base (axial 0) to its far end, `n` steps, for a lathe around
 *  its own axis. A ball's profile runs from -len/2 to +len/2. */
export function lobeProfile(l: Lobe, n = 24): [number, number][] {
  const out: [number, number][] = []
  const hw = l.wid / 2
  if (l.kind === 'ball') {
    for (let i = 0; i <= n; i++) {
      const t = Math.PI * (i / n)
      out.push([(-l.len / 2) * Math.cos(t), hw * Math.sin(t)])
    }
  } else if (l.kind === 'half') {
    out.push([0, 0])
    for (let i = 0; i <= n; i++) {
      const t = (Math.PI / 2) * (i / n)
      out.push([l.len * Math.sin(t), hw * Math.cos(t)])
    }
  } else {
    // a p lobe: polar radius cos^2 of the angle from the axis, pointed at the nucleus and round at the far end
    const peak = 0.3849 // the largest radial value of cos^2 t sin t, at tan^2 t = 1/2
    for (let i = 0; i <= n; i++) {
      const t = (Math.PI / 2) * (1 - i / n)
      const rho = Math.cos(t) ** 2
      out.push([l.len * rho * Math.cos(t), (hw / peak) * rho * Math.sin(t)])
    }
  }
  return out
}

const rad = (deg: number) => (deg * Math.PI) / 180

/** The lobe's outline in the xy plane, closed, as [x, y] points. */
export function lobeOutline(l: Lobe, n = 24): [number, number][] {
  const prof = lobeProfile(l, n)
  const c = Math.cos(rad(l.angle))
  const s = Math.sin(rad(l.angle))
  const put = (a: number, r: number): [number, number] => [l.x + a * c - r * s, l.y + a * s + r * c]
  return [...prof.map(([a, r]) => put(a, r)), ...prof.reverse().map(([a, r]) => put(a, -r))]
}

/** Where the lobe's + or − mark sits, inside the lobe and clear of the nucleus and the electron dots (design r1). */
export function signAt(l: Lobe): [number, number] {
  const c = Math.cos(rad(l.angle))
  const s = Math.sin(rad(l.angle))
  // an atom's s orbital has its nucleus at the center, so its mark sits above the nucleus
  // the σ oval between the nuclei: its dots loop below the axis (dotSpot), so its mark sits above the middle (design m6)
  if (l.kind === 'ball') return [l.x, l.y + (l.atom ? 0.055 + 0.15 * l.wid : l.y === 0 ? 0.15 * l.wid : 0)]
  // a half-sphere's nucleus sits on its axis near the dome: the mark goes off the axis, above it
  if (l.kind === 'half') return [l.x + c * l.len * 0.3 - s * l.wid * 0.28, l.y + s * l.len * 0.3 + c * l.wid * 0.28]
  return [l.x + c * l.len * 0.45, l.y + s * l.len * 0.45]
}

/** The starting separation of the combine, added on each side (board-and-sim.md §8.5: the short version drifts in
 *  from half the way, the full one and predict mode start from their own nuclei apart). */
export const START = { short: 0.28, full: 0.55 } as const

/** The resting angle of a dot on its loop in Lite and Still (no drift). */
export const DOT_REST = 0.6

/** The lobes the level's dots sit in: the largest, or one in each of the two largest when they are equal. */
function dotLobes(level: LevelId): { lobes: Lobe[]; twin: boolean } {
  const bySize = [...SHAPES[level].mo].sort((a, b) => b.len * b.wid - a.len * a.wid)
  const twin = bySize.length > 1 && Math.abs(bySize[0]!.len * bySize[0]!.wid - bySize[1]!.len * bySize[1]!.wid) < 1e-6
  return { lobes: bySize, twin }
}

/**
 * Electron dot `i` of `n` at loop angle `a` (board-and-sim.md §8.3: 0, 1 or 2 dots drifting inside the lobes). Each
 * loop sits in the body of its lobe away from the lobe's mark, so no dot ever covers a + or −. `r` is the dot's
 * radius (0.08 of a p lobe's length), `loop` the loop's center and radius, for the drift speed.
 */
export function dotSpot(level: LevelId, i: number, n: number, a: number): { at: [number, number]; r: number; lobe: Lobe; loop: { c: [number, number]; rad: number } } {
  const { lobes, twin } = dotLobes(level)
  const l = (twin ? lobes[i] : lobes[0])!
  const c = Math.cos(rad(l.angle))
  const s = Math.sin(rad(l.angle))
  let center: [number, number]
  let loopR: number
  if (l.kind === 'ball') {
    // two dots in one oval sit at its two ends; a twin or a lone dot at its far end
    // and off the axis, away from the line between the nuclei, so no dot sits on a nucleus (design r2)
    const side = n === 2 && !twin && i === 0 ? -1 : 1
    const away = l.y === 0 ? -1 : Math.sign(l.y)
    const along = Math.abs(l.y) > 0 ? 0.27 : 0.25
    center = [l.x + c * l.len * along * side - s * l.wid * 0.22 * away, l.y + s * l.len * along * side + c * l.wid * 0.22 * away]
    loopR = Math.min(0.08, 0.2 * l.wid)
  } else if (l.kind === 'half') {
    // a half-sphere's nucleus sits on its axis near the dome, and its mark above the axis: the dots loop below the
    // axis, clear of both (design r2)
    center = [l.x + c * l.len * 0.5 + s * l.wid * 0.25, l.y + s * l.len * 0.5 - c * l.wid * 0.25]
    loopR = 0.055 * l.len
  } else {
    // far enough out that a dot and its rim stay off the mark's halo (M-3D-R: the GLYPH halo)
    // (design m6: a smaller loop nearer the tip, so the rim stays 1 px or more off the halo on screen)
    center = [l.x + c * l.len * 0.87, l.y + s * l.len * 0.87]
    loopR = 0.05 * l.len
  }
  const r = 0.08 * Math.min(l.len, 0.6)
  return { at: [center[0] + loopR * Math.cos(a), center[1] + loopR * Math.sin(a)], r, lobe: l, loop: { c: center, rad: loopR } }
}

/** The mark's size: 40% of the lobe's short axis (board-and-sim.md §8.4). */
export function signSize(l: Lobe): number {
  // an atom's s orbital shares its circle with its nucleus, so its mark is smaller: small enough that the glyph and its
  // halo fit above the nucleus inside the circle (PM-2026-11-28-m3d land patch 3, D3)
  return l.kind === 'ball' && l.atom ? 0.24 * l.wid : 0.4 * Math.min(l.wid, l.len)
}

/** Whether a point lies inside a closed outline (ray casting). */
function within([px, py]: readonly [number, number], poly: readonly (readonly [number, number])[]): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!
    const [xj, yj] = poly[j]!
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

const f = (v: number) => +v.toFixed(3)

/** The card's resting view: the model turned 22° about the vertical and the camera tipped 20° (board-and-sim.md §8.3;
 *  design r1 rest turn), and the share of the canvas it fills. scene.ts frames the 3D model by the same numbers, and the
 *  posters are this view drawn flat, so the poster and the canvas's first frame are one picture (design r2). */
export const VIEW = { yaw: 22, tip: 20, fill: 0.88, edge: 0.06 } as const
/** The full version and predict mode start tipped 30° and settle to 20° (board-and-sim.md §8.5 "Play again"). */
export const TIP_FULL = 30
/** The element tag's band under the model, in px: a 22 px tag and a 4 px gap. */
export const TAG_BAND = 26
/** The element tag's height and its gap under the model, in px. */
export const TAG = { h: 22, gap: 4 } as const
/** The smallest a + or − glyph may be on screen, in px, measured cap to cap (design r2, PM-2026-11-28-m3d D3). */
export const MARK_MIN = 10
/** The glyph's look, as shares of its size cap to cap: the stroke, and the paper halo on each side of the stroke (held to
 *  2 to 3 px by `haloPx`, design m4). One look for the 3D sprite, the poster and the AO row (PM-2026-11-28-m3d D6); at
 *  the 10 px floor the stroke is 2.6 px and the halo 2 px each side (D3: at least 2 CSS px). */
export const GLYPH = { stroke: 0.26, pad: 0.2 } as const
/** The 3D camera's vertical field of view in degrees (scene.ts makes its PerspectiveCamera with it). */
export const FOV = 30

/** A model point (x, y, z), y up, as the resting view sees it, flat (y up). */
export function project(x: number, y: number, z = 0): [number, number] {
  const cy = Math.cos(rad(VIEW.yaw))
  const sy = Math.sin(rad(VIEW.yaw))
  const X = x * cy + z * sy
  const Z = -x * sy + z * cy
  return [X, y * Math.cos(rad(VIEW.tip)) - Z * Math.sin(rad(VIEW.tip))]
}

/** The camera at the rest turn: its distance from the origin and its tip in degrees. */
export type Cam = { d: number; tip: number }

/**
 * A model point as the 3D camera at `cam` sees it, in stage px (y down) for a `w` × `h` stage, with `s`, the px per
 * model unit at that point's depth. The same perspective as scene.ts: the model turned VIEW.yaw about the vertical,
 * the camera at distance d tipped `tip` above the axis, looking at the origin, FOV tall, and the origin drawn half the
 * tag band above the stage's middle (its setViewOffset). So a poster drawn with it is the canvas's frame, flat.
 */
export function projectPx(p: readonly [number, number, number], cam: Cam, w: number, h: number): { at: [number, number]; s: number } {
  const [x, y, z] = p
  const cy = Math.cos(rad(VIEW.yaw))
  const sy = Math.sin(rad(VIEW.yaw))
  const X = x * cy + z * sy
  const Z = -x * sy + z * cy
  const ct = Math.cos(rad(cam.tip))
  const st = Math.sin(rad(cam.tip))
  const depth = Math.max(1e-3, cam.d - (y * st + Z * ct))
  const s = h / (2 * Math.tan(rad(FOV / 2)) * depth)
  return { at: [w / 2 + X * s, h / 2 - TAG_BAND / 2 - (y * ct - Z * st) * s], s }
}

/** A lobe's surface as points: its lathe profile turned around its own axis in 16 steps, grown `grow` about its base
 *  point (scene.ts scales its mesh the same way). */
export function lobeSurface(l: Lobe, grow = 1): [number, number, number][] {
  const c = Math.cos(rad(l.angle))
  const s = Math.sin(rad(l.angle))
  const out: [number, number, number][] = []
  for (const [a, r] of lobeProfile(l, 24))
    for (let k = 0; k < 16; k++) {
      const phi = (2 * Math.PI * k) / 16
      const u = r * Math.cos(phi)
      out.push([l.x + grow * (a * c - u * s), l.y + grow * (a * s + u * c), grow * r * Math.sin(phi)])
    }
  return out
}

/** The convex hull of points, counterclockwise (Andrew's monotone chain). Every lobe is convex, so the hull of its
 *  projected surface is its outline on screen. */
export function hull(pts: readonly [number, number][]): [number, number][] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (p.length < 3) return p
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower: [number, number][] = []
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, q) <= 0) lower.pop()
    lower.push(q)
  }
  const upper: [number, number][] = []
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, q) <= 0) upper.pop()
    upper.push(q)
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)]
}

/** A lobe's mark: inside the lobe at `signAt` and 40% of its short axis, but never smaller than `min` (model units);
 *  a lobe too small to hold that, with the glyph's halo, gets its mark just outside its tip, on its axis (design r2,
 *  PM-2026-11-28-m3d D3). `halo` is extra room around the glyph's halo, in model units. */
export function markOf(l: Lobe, min: number, halo = 0, beside = false): { at: [number, number]; size: number; outside: boolean } {
  const natural = Math.max(signSize(l), min)
  const c = Math.cos(rad(l.angle))
  const s = Math.sin(rad(l.angle))
  // the halo in model units: 20% of the glyph each side, 2 to 3 px at the scale `min` stands for (MARK_MIN px)
  const px = min > 0 ? MARK_MIN / min : 0
  const haloU = (size: number) => (px ? haloPx(size * px) / px : GLYPH.pad * size)
  if (l.kind === 'ball' && l.atom) {
    // above the nucleus, glyph and halo inside the circle; else just above the circle (land patch 3)
    const hs = natural / 2 + haloU(natural) + halo
    const r = l.wid / 2
    const up = 0.055 + hs
    if (hs * hs + (up + hs) ** 2 <= (0.97 * r) ** 2) return { at: [l.x, l.y + up], size: natural, outside: false }
    return { at: [l.x, l.y + r + hs + 0.03], size: natural, outside: true }
  }
  if (l.kind === 'ball') return { at: signAt(l), size: natural, outside: false }
  // a drop or a half-sphere: the largest glyph from 40% of its short axis down to the floor that fits inside it with
  // half its halo (the rest of the halo may lie over the lobe's edge); only a lobe too small for the floor sends its
  // mark outside it (design r3, PM-2026-11-28-m3d D3)
  const at = signAt(l)
  const outline = lobeOutline(l, 28)
  for (let size = natural; ; size = Math.max(min, size * 0.92)) {
    const hs = size / 2 + haloU(size) / 2 + halo
    const fits = size <= 0.75 * Math.min(l.wid, l.len) && [[-hs, -hs], [hs, -hs], [hs, hs], [-hs, hs]].every(([dx, dy]) => within([at[0] + dx!, at[1] + dy!], outline))
    if (fits) return { at, size, outside: false }
    if (size <= min) break
  }
  const hs = natural / 2 + haloU(natural) + halo
  // outside: past its tip, unless that spot lies between the nuclei (a lobe that points at the other atom), where it
  // would sit on the node or on the other atom's mark; then beside the lobe's middle, above it (design B2). `beside`
  // asks for that spot always (the flat AO row, where a mark past a tip costs the row its width; design B1)
  const inward = l.x !== 0 && Math.abs(c) > 0.5 && Math.sign(c) === -Math.sign(l.x)
  if (beside || inward) {
    let [nx, ny] = [-s, c]
    if (ny < 0 || (ny === 0 && nx < 0)) [nx, ny] = [-nx, -ny]
    const along = l.kind === 'half' ? 0.4 * l.len : 0.58 * l.len
    const off = l.wid / 2 + hs + 0.02
    return { at: [l.x + c * along + nx * off, l.y + s * along + ny * off], size: natural, outside: true }
  }
  const out = l.len + hs + 0.03
  return { at: [l.x + c * out, l.y + s * out], size: natural, outside: true }
}

/** The glyph's paper halo each side, in px, for a glyph `g` px cap to cap: 20% of it, at least 2 px and at most 3 px,
 *  so a big sign is not a white sticker (design m4, PM-2026-11-28-m3d D3's 2 px floor). */
export function haloPx(g: number): number {
  return Math.min(3, Math.max(2, GLYPH.pad * g))
}

/** The node planes as squares sized from the level's MO lobes (1.1 × their reach), each as its four corners in model
 *  space: between the nuclei (the yz plane) and through the axis (the xz plane). Shared by the poster and the scene. */
export function nodePlanes(level: LevelId): { kind: Node; half: [number, number]; corners: [number, number, number][] }[] {
  const pts = SHAPES[level].mo.flatMap((l) => lobeOutline(l, 16))
  const hx = 1.1 * Math.max(...pts.map(([x]) => Math.abs(x)))
  const hy = 1.1 * Math.max(...pts.map(([, y]) => Math.abs(y)))
  const hz = 1.1 * (Math.max(...SHAPES[level].mo.map((l) => l.wid)) / 2)
  return SHAPES[level].nodes.map((kind) =>
    kind === 'between'
      ? { kind, half: [hz, hy], corners: [[0, hy, hz], [0, hy, -hz], [0, -hy, -hz], [0, -hy, hz]] }
      : { kind, half: [hx, hz], corners: [[hx, 0, hz], [hx, 0, -hz], [-hx, 0, -hz], [-hx, 0, hz]] },
  )
}

/** The soft floor shadow under the model (board-and-sim.md §8.3): a 2.2 × 0.8 plane 0.78 under the axis, ink at .16
 *  fading out to its edge. It does not turn with the model. scene.ts and the poster draw the same one. */
export const FLOOR = { w: 2.2, d: 0.8, y: -0.78, opacity: 0.16 } as const
/** A nucleus's radius in model units (board-and-sim.md §8.3: "0.06-unit ink spheres"). */
export const NUCLEUS_R = 0.06
/** How far a drifting electron leaves the lobe's plane, in model units (scene.ts pose: 0.06 sin 2a). */
export const DOT_Z = 0.06

/** A + or − glyph centered on `at`, `size` cap to cap, in the GLYPH look: the deep stroke over a paper halo. `unit` is
 *  screen px per drawing unit (the strokes are non-scaling, so their widths are written in px). */
const markPath = (at: [number, number], size: number, sign: 1 | -1, cls = 'mo-lobe-sign', unit = 1) => {
  const [x, y] = at
  const sw = GLYPH.stroke * size
  const h = (size - sw) / 2
  const bar = `M${f(x - h)} ${f(y)}H${f(x + h)}`
  const d = sign === 1 ? `${bar}M${f(x)} ${f(y - h)}V${f(y + h)}` : bar
  return `<path class="${cls}-halo" stroke-width="${f(sw * unit + 2 * haloPx(size * unit))}" d="${d}"/><path class="${cls} ${cls}-${sign === 1 ? 'plus' : 'minus'}" stroke-width="${f(sw * unit)}" d="${d}"/>`
}

/** The atoms' orbitals moved `sep` apart on each side, each with its atom. */
function apart(level: LevelId, sep: number): Lobe[] {
  return SHAPES[level].aos.map((l) => ({ ...l, x: l.x + (l.atom === 'left' ? -sep : sep) }))
}

type Variant = 'end' | 'start'
/** Which combine the card plays: `short` on open, `full` from Play again and a prediction's answer, `first` frozen at
 *  its first frame while a prediction is open, `end` the finished MO (Still, no WebGL). */
export type CardVersion = 'short' | 'full' | 'first' | 'end'

/** The pose a version starts from: how far apart the atoms' orbitals are, and the camera's tip (§8.5). */
export function startPose(version: CardVersion): { sep: number; tip: number } {
  if (version === 'end') return { sep: 0, tip: VIEW.tip }
  return version === 'short' ? { sep: START.short, tip: VIEW.tip } : { sep: START.full, tip: TIP_FULL }
}

/** What a pose draws in model space: its lobes, the node planes' corners (the finished MO only), the nuclei's x. */
function poseOf(level: LevelId, variant: Variant, sep: number) {
  return {
    lobes: variant === 'end' ? [...SHAPES[level].mo] : apart(level, sep),
    planes: variant === 'end' ? nodePlanes(level).map((p) => p.corners) : [],
    nx: NUCLEUS_X + (variant === 'start' ? sep : 0),
  }
}

export type MarkAt = { at: [number, number]; size: number; outside: boolean; px: [number, number]; sizePx: number; sign: 1 | -1 }

/**
 * Each lobe's mark as the camera at `cam` sees it: at `markOf`'s spot for the 10 px floor at that depth, its glyph
 * `size` in model units the larger of 40% of the lobe's short axis and MARK_MIN px there. scene.ts sizes its sprites by
 * the same rule every frame, so the poster's marks and the canvas's are one size (PM-2026-11-28-m3d D3, D6).
 */
export function marksAt(lobes: readonly Lobe[], cam: Cam, w: number, h: number): MarkAt[] {
  return lobes.map((l) => {
    const s0 = projectPx([...signAt(l), 0], cam, w, h).s
    const m = markOf(l, MARK_MIN / s0)
    const p = projectPx([m.at[0], m.at[1], 0], cam, w, h)
    const size = Math.max(m.size, MARK_MIN / p.s)
    return { at: m.at, size, outside: m.outside, px: p.at, sizePx: size * p.s, sign: l.sign }
  })
}

/** Whether every point of a pose, with its marks' halos, lies in the stage's room at `cam`: inside VIEW.fill of the
 *  width, VIEW.edge clear of the top, and the tag band free under it. */
function fitsAt(pts: readonly (readonly [number, number, number])[], lobes: readonly Lobe[], cam: Cam, w: number, h: number): boolean {
  const half = (VIEW.fill * w) / 2
  const top = VIEW.edge * h
  const bottom = h - TAG_BAND - VIEW.edge * h
  const ok = (x: number, y: number, r = 0) => Math.abs(x - w / 2) + r <= half && y - r >= top && y + r <= bottom
  for (const p of pts) {
    const [x, y] = projectPx(p, cam, w, h).at
    if (!ok(x, y)) return false
  }
  return marksAt(lobes, cam, w, h).every((m) => ok(m.px[0], m.px[1], m.sizePx / 2 + haloPx(m.sizePx)))
}

/** The nearest camera distance at which a pose fits the stage at tip `tip` (bisection; the fit only grows with d). */
function fitD(level: LevelId, variant: Variant, sep: number, tip: number, w: number, h: number): number {
  const { lobes, planes } = poseOf(level, variant, sep)
  const pts = [...lobes.flatMap((l) => lobeSurface(l)), ...planes.flat()]
  let lo = 1
  let hi = 80
  for (let i = 0; i < 36; i++) {
    const mid = (lo + hi) / 2
    if (fitsAt(pts, lobes, { d: mid, tip }, w, h)) hi = mid
    else lo = mid
  }
  return hi
}

/** The lowest point of a pose on screen at `cam`, its marks' halos included, in stage px. */
function lowestPx(level: LevelId, variant: Variant, sep: number, cam: Cam, w: number, h: number): number {
  const { lobes, planes } = poseOf(level, variant, sep)
  let y = -Infinity
  for (const p of [...lobes.flatMap((l) => lobeSurface(l)), ...planes.flat()]) y = Math.max(y, projectPx(p, cam, w, h).at[1])
  for (const m of marksAt(lobes, cam, w, h)) y = Math.max(y, m.px[1] + m.sizePx / 2 + haloPx(m.sizePx))
  return y
}

/**
 * The card's cameras for a version on a `w` × `h` stage: the start pose's (its separation, tip and distance) and the
 * finished MO's, each the nearest distance that fits the stage, the start never nearer than the end, so A only moves
 * in (design r1). `tagY` is where the element tags sit for the whole play: under the lower of the start pose and the
 * finished MO, and inside the stage (PM-2026-11-28-m3d D8). scene.ts and the poster both read this, so the poster is
 * the canvas's first frame and its last (D1).
 */
export type CardView = { start: Cam & { sep: number }; end: Cam; tagY: number }
const views = new Map<string, CardView>()
export function cardView(level: LevelId, version: CardVersion, w: number, h: number): CardView {
  const W = Math.max(1, Math.round(w))
  const H = Math.max(1, Math.round(h))
  const key = `${level}:${version}:${W}x${H}`
  const hit = views.get(key)
  if (hit) return hit
  const end: Cam = { d: fitD(level, 'end', 0, VIEW.tip, W, H), tip: VIEW.tip }
  const sp = startPose(version)
  const start = version === 'end' ? { ...end, sep: 0 } : { d: Math.max(fitD(level, 'start', sp.sep, sp.tip, W, H), end.d), tip: sp.tip, sep: sp.sep }
  const low = Math.max(lowestPx(level, 'end', 0, end, W, H), version === 'end' ? -Infinity : lowestPx(level, 'start', start.sep, start, W, H))
  const v: CardView = { start, end, tagY: Math.min(H - TAG.h, low + TAG.gap) }
  if (views.size > 200) views.clear()
  views.set(key, v)
  return v
}

/** The two nuclei on screen for a pose, in stage px. */
export function nucleiPx(level: LevelId, variant: Variant, version: CardVersion, w: number, h: number): [[number, number], [number, number]] {
  const v = cardView(level, version, w, h)
  const cam = variant === 'end' ? v.end : v.start
  const nx = NUCLEUS_X + (variant === 'start' ? v.start.sep : 0)
  return [projectPx([-nx, 0, 0], cam, w, h).at, projectPx([nx, 0, 0], cam, w, h).at]
}

export type PosterOpts = { variant?: Variant; version?: CardVersion; dots?: number; w?: number; h?: number }

/**
 * The poster: the canvas's frame drawn flat in stage px, through the same camera (projectPx, cardView), so the canvas
 * fades in over the same picture (PM-2026-11-28-m3d D1). `end`: the finished MO in the two phase classes, each lobe
 * with its + or −, the node planes, the axis, the nuclei and the level's dots when its count is shown. `start`: only the
 * two atoms' orbitals apart (the version's start pose) with their marks and nuclei: the picture the combine starts
 * from, and the only picture while a prediction is open (MO7: no MO lobe, no node). Colors are classes in mo.css.
 */
export function posterSvg(level: LevelId, o: PosterOpts = {}): string {
  const variant = o.variant ?? 'end'
  const version = o.version ?? (variant === 'end' ? 'end' : 'full')
  const w = Math.max(1, Math.round(o.w ?? 300))
  const h = Math.max(1, Math.round(o.h ?? 200))
  const v = cardView(level, version, w, h)
  const cam = variant === 'end' ? v.end : v.start
  const { lobes, planes, nx } = poseOf(level, variant, variant === 'end' ? 0 : v.start.sep)
  const at = (p: readonly [number, number, number]) => projectPx(p, cam, w, h)
  const path = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`
  const body = lobes.map((l) => `<path class="mo-lobe mo-lobe-${l.sign === 1 ? 'plus' : 'minus'}" d="${path(hull(lobeSurface(l).map((p) => at(p).at)))}"/>`).join('')
  const nodes = planes.map((c) => `<path class="mo-lobe-node" d="${path(c.map((p) => at(p).at))}"/>`).join('')
  // the axis: a line 15% past each nucleus (board-and-sim.md §8.3), as scene.ts draws it
  const [a0, a1] = [at([-nx * 1.15, 0, 0]).at, at([nx * 1.15, 0, 0]).at]
  const axis = `<path class="mo-lobe-axis" d="M${f(a0[0])} ${f(a0[1])}L${f(a1[0])} ${f(a1[1])}"/>`
  const nuclei = [-nx, nx].map((x) => {
    const p = at([x, 0, 0])
    return `<circle class="mo-lobe-nucleus" cx="${f(p.at[0])}" cy="${f(p.at[1])}" r="${f(NUCLEUS_R * p.s)}"/>`
  }).join('')
  const marks = marksAt(lobes, cam, w, h).map((m) => markPath(m.px, m.sizePx, m.sign)).join('')
  // the floor shadow, as the scene's (its center at x = z = 0, so the turn does not move it)
  const fl = at([0, FLOOR.y, 0])
  // each lobe lit from the upper left as the scene's lights show it: its color lighter at the middle, its own color at
  // the edge, so the canvas fading in over the poster does not lighten the lobes (design m3)
  const lit = (sign: 'plus' | 'minus') => `<radialGradient id="mo-lobe-lit-${sign}" cx="0.4" cy="0.36" r="0.72"><stop offset="0" class="mo-lobe-lit-${sign}-0"/><stop offset="1" class="mo-lobe-lit-${sign}-1"/></radialGradient>`
  const floor = `<defs><radialGradient id="mo-lobe-floor-g"><stop offset="0" class="mo-lobe-floor-0"/><stop offset="0.35" class="mo-lobe-floor-1"/><stop offset="1" class="mo-lobe-floor-2"/></radialGradient>${lit('plus')}${lit('minus')}</defs><ellipse fill="url(#mo-lobe-floor-g)" cx="${f(fl.at[0])}" cy="${f(fl.at[1])}" rx="${f((FLOOR.w / 2) * fl.s)}" ry="${f((FLOOR.d / 2) * fl.s * Math.sin(rad(cam.tip)))}"/>`
  const n = Math.min(2, o.dots ?? 0)
  const dots =
    variant === 'end'
      ? Array.from({ length: n }, (_, i) => {
          const d = dotSpot(level, i, n, DOT_REST)
          const p = at([d.at[0], d.at[1], DOT_Z * Math.sin(2 * DOT_REST)])
          // the scene's butter sphere inside its ink rim (a sphere 1.3 times as large, drawn behind it)
          return `<circle class="mo-card3d-dot" cx="${f(p.at[0])}" cy="${f(p.at[1])}" r="${f(1.15 * d.r * p.s)}" stroke-width="${f(0.3 * d.r * p.s)}"/>`
        }).join('')
      : ''
  return `<svg class="mo-lobe-poster" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${floor}${nuclei}${body}${nodes}${axis}${marks}${dots}</svg>`
}

/** Where the poster's element tags go, in stage px: at each nucleus's x, at the play's tag line (cardView `tagY`). */
export function posterTagSpots(level: LevelId, variant: Variant, version: CardVersion, w = 300, h = 200): { xs: [number, number]; y: number } {
  const [n0, n1] = nucleiPx(level, variant, version, w, h)
  return { xs: [n0[0], n1[0]], y: cardView(level, version, w, h).tagY }
}


/** How the AO row is drawn at `h` px tall and at most `maxW` px wide: px per unit `k`, the marks (10 px or more, with
 *  the GLYPH halo, inside each lobe or just outside one too small) and the view box (y down). */
export function aoPairFit(level: LevelId, h = 44, maxW = 150) {
  let sep = 0.55
  let lobes = apart(level, sep)
  let nx = NUCLEUS_X + sep
  const pad = 0.06
  let k = 200
  let marks: { at: [number, number]; size: number; outside: boolean; lobe: Lobe; outline: [number, number][]; nucleus: [number, number] }[] = []
  let box = { x: 0, y: 0, w: 1, h: 1 }
  // k only shrinks and the atoms only move apart: a smaller k makes the 10 px marks larger in units, which grows the
  // box, until the marks drawn at k fit the box at k
  for (let i = 0; i < 400; i++) {
    const min = MARK_MIN / k
    // the row is flat and small: the whole halo stays inside a lobe (land patch 3), so half of it is asked for on top
    // a mark too big for its small lobe goes beside it, not past its tip, so the row keeps its width (design B1)
    marks = lobes.map((l) => ({ ...markOf(l, min, haloPx(MARK_MIN) / k / 2, true), lobe: l, outline: lobeOutline(l, 28), nucleus: [l.atom === 'left' ? -nx : nx, 0] as [number, number] }))
    // the + between the atoms keeps 8 px clear of every lobe and mark, so it never reads as one of their signs
    const sumHalf = min * 0.5 + haloPx(MARK_MIN) / k + 8 / k
    const inner = Math.min(...lobes.flatMap((l) => lobeOutline(l, 28).map(([x]) => Math.abs(x))), ...marks.map((m) => Math.abs(m.at[0]) - m.size * 0.5 - haloPx(m.size * k) / k))
    if (inner < sumHalf - 1e-6) {
      sep += sumHalf - inner
      lobes = apart(level, sep)
      nx = NUCLEUS_X + sep
      continue
    }
    const pts: [number, number][] = [...lobes.flatMap((l) => lobeOutline(l, 28)), [-nx, 0], [nx, 0]]
    for (const m of marks) {
      const hs = m.size / 2 + haloPx(m.size * k) / k
      pts.push([m.at[0] - hs, m.at[1] - hs], [m.at[0] + hs, m.at[1] + hs])
    }
    const x1 = Math.max(...pts.map(([x]) => Math.abs(x))) + pad
    const y0 = Math.min(...pts.map(([, y]) => y)) - pad
    const y1 = Math.max(...pts.map(([, y]) => y)) + pad
    box = { x: -x1, y: -y1, w: 2 * x1, h: y1 - y0 }
    const next = Math.min(h / box.h, maxW / box.w)
    if (next >= k * 0.9995) break
    k = next
  }
  // within the caps to the half per mille the loop stops at
  return { k, w: Math.min(box.w * k, maxW), h: Math.min(box.h * k, h), box, marks, nx }
}

/** The two atoms' orbitals drawn small side by side, each on its own nucleus with its marks, and a + between them:
 *  the row above the model in every tier (board-and-sim.md §8.5 Still; design r1 to r3). At most `h` px tall and
 *  `maxW` px wide (45% of the stage and 150 px, PM-2026-11-28-m3d), so it stays secondary to the model. */
export function aoPairSvg(level: LevelId, h = 44, maxW = 150): string {
  const fit = aoPairFit(level, h, maxW)
  const { box, nx } = fit
  const lobes = fit.marks.map((m) => m.lobe)
  const nuclei = `<circle class="mo-lobe-nucleus" cx="${f(-nx)}" cy="0" r="0.04"/><circle class="mo-lobe-nucleus" cx="${f(nx)}" cy="0" r="0.04"/>`
  const body = lobes.map((l) => `<path class="mo-lobe mo-lobe-${l.sign === 1 ? 'plus' : 'minus'}" d="M${lobeOutline(l, 28).map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z"/>`).join('')
  const marks = fit.marks.map((m) => markPath(m.at, m.size, m.lobe.sign, 'mo-lobe-sign', fit.k)).join('')
  // the + between the two atoms: an addition, drawn in ink so it never reads as a phase
  const plus = markPath([0, box.y * -1 - box.h / 2], MARK_MIN / fit.k, 1, 'mo-lobe-sum', fit.k)
  return `<svg class="mo-lobe-pair" viewBox="${f(box.x)} ${f(box.y)} ${f(box.w)} ${f(box.h)}" width="${f(fit.w)}" height="${f(fit.h)}" aria-hidden="true" focusable="false"><g transform="scale(1 -1)">${body}${nuclei}${marks}${plus}</g></svg>`
}
