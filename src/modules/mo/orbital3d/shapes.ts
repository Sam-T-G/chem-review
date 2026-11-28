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
  if (l.kind === 'ball') return [l.x, l.y + (l.atom ? 0.055 + 0.15 * l.wid : 0)]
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
    const along = Math.abs(l.y) > 0 ? 0.27 : 0.2
    center = [l.x + c * l.len * along * side - s * l.wid * 0.22 * away, l.y + s * l.len * along * side + c * l.wid * 0.22 * away]
    loopR = Math.min(0.08, 0.2 * l.wid)
  } else if (l.kind === 'half') {
    // a half-sphere's nucleus sits on its axis near the dome, and its mark above the axis: the dots loop below the
    // axis, clear of both (design r2)
    center = [l.x + c * l.len * 0.5 + s * l.wid * 0.25, l.y + s * l.len * 0.5 - c * l.wid * 0.25]
    loopR = 0.055 * l.len
  } else {
    center = [l.x + c * l.len * 0.8, l.y + s * l.len * 0.8]
    loopR = 0.09 * l.len
  }
  const r = 0.08 * Math.min(l.len, 0.6)
  return { at: [center[0] + loopR * Math.cos(a), center[1] + loopR * Math.sin(a)], r, lobe: l, loop: { c: center, rad: loopR } }
}

/** The mark's size: 40% of the lobe's short axis (board-and-sim.md §8.4). */
export function signSize(l: Lobe): number {
  // an atom's s orbital shares its circle with its nucleus, so its mark is smaller (PM-2026-11-28-m3d land patch 3)
  return l.kind === 'ball' && l.atom ? 0.3 * l.wid : 0.4 * Math.min(l.wid, l.len)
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
/** The element tag's band under the model, in px: a 22 px tag and a 4 px gap. */
export const TAG_BAND = 26
/** The smallest a + or − may be on screen, in px (design r2). */
export const MARK_MIN = 10

/** A model point (x, y, z), y up, as the resting view sees it, flat (y up). */
export function project(x: number, y: number, z = 0): [number, number] {
  const cy = Math.cos(rad(VIEW.yaw))
  const sy = Math.sin(rad(VIEW.yaw))
  const X = x * cy + z * sy
  const Z = -x * sy + z * cy
  return [X, y * Math.cos(rad(VIEW.tip)) - Z * Math.sin(rad(VIEW.tip))]
}

/** A lobe's mark: inside the lobe at `signAt` and 40% of its short axis, but never smaller than `min` (model units);
 *  a lobe too small to hold that gets its mark just outside its tip, on its axis (design r2). */
export function markOf(l: Lobe, min: number, halo = 0): { at: [number, number]; size: number; outside: boolean } {
  const size = Math.max(signSize(l), min)
  const hs = size / 2 + halo
  const c = Math.cos(rad(l.angle))
  const s = Math.sin(rad(l.angle))
  if (l.kind === 'ball' && l.atom) {
    // above the nucleus, glyph and halo inside the circle; else just above the circle (land patch 3)
    const r = l.wid / 2
    const up = 0.055 + hs
    if (hs * hs + (up + hs) ** 2 <= (0.97 * r) ** 2) return { at: [l.x, l.y + up], size, outside: false }
    return { at: [l.x, l.y + r + hs + 0.03], size, outside: true }
  }
  if (l.kind === 'ball') return { at: signAt(l), size, outside: false }
  const at = signAt(l)
  const outline = lobeOutline(l, 28)
  const fits = size <= 0.75 * Math.min(l.wid, l.len) && [[-hs, -hs], [hs, -hs], [hs, hs], [-hs, hs]].every(([dx, dy]) => within([at[0] + dx!, at[1] + dy!], outline))
  if (fits) return { at, size, outside: false }
  const out = l.len + hs + 0.03
  return { at: [l.x + c * out, l.y + s * out], size, outside: true }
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

const markPath = (at: [number, number], size: number, sign: 1 | -1, cls = 'mo-lobe-sign') => {
  const [x, y] = at
  const h = size / 2
  const bar = `M${f(x - h)} ${f(y)}H${f(x + h)}`
  const d = sign === 1 ? `${bar}M${f(x)} ${f(y - h)}V${f(y + h)}` : bar
  return `<path class="${cls}-halo" d="${d}"/><path class="${cls} ${cls}-${sign === 1 ? 'plus' : 'minus'}" d="${d}"/>`
}

/** The atoms' orbitals moved `sep` apart on each side, each with its atom. */
function apart(level: LevelId, sep: number): Lobe[] {
  return SHAPES[level].aos.map((l) => ({ ...l, x: l.x + (l.atom === 'left' ? -sep : sep) }))
}

type Variant = 'end' | 'start'
const lobesOf = (level: LevelId, variant: Variant, sep: number) => (variant === 'end' ? [...SHAPES[level].mo] : apart(level, sep))

/** Everything the poster draws, in the resting view's flat coordinates (y up). */
function scenePoints(level: LevelId, variant: Variant, sep: number, min: number) {
  const lobes = lobesOf(level, variant, sep)
  const outlines = lobes.map((l) => lobeOutline(l, 28).map(([x, y]) => project(x, y)))
  const marks = lobes.map((l) => {
    const m = markOf(l, min)
    return { ...m, at: project(m.at[0], m.at[1]), sign: l.sign }
  })
  const nx = NUCLEUS_X + (variant === 'start' ? sep : 0)
  const nuclei = [project(-nx, 0), project(nx, 0)]
  const planes = variant === 'end' ? nodePlanes(level).map((p) => p.corners.map(([x, y, z]) => project(x, y, z))) : []
  return { lobes, outlines, marks, nuclei, planes }
}

/**
 * How a poster sits in a `w` × `h` px stage: px per model unit `k`, with the projected origin half the tag band above
 * the stage's center (where the 3D camera puts it), the drawing inside 88% of the width and 6% clear of the top and of
 * the tag band, which stays free under it. The marks get their 10 px floor at that scale. `box` is the SVG view box (y down).
 */
export function posterFit(level: LevelId, variant: Variant = 'end', sep = 0, w = 300, h = 200): { k: number; box: { x: number; y: number; w: number; h: number }; min: number } {
  let k = 100
  for (let i = 0; i < 3; i++) {
    const p = scenePoints(level, variant, sep, MARK_MIN / k)
    const all = [...p.outlines.flat(), ...p.marks.map((m) => m.at), ...p.planes.flat()]
    const mx = Math.max(...all.map(([x]) => Math.abs(x)))
    const top = Math.max(0.01, ...all.map(([, y]) => y))
    const bottom = Math.max(0.01, ...all.map(([, y]) => -y))
    const half = h / 2 - TAG_BAND / 2 - VIEW.edge * h
    k = Math.min((VIEW.fill * w) / 2 / mx, half / top, half / bottom)
  }
  // the origin sits half the tag band above the stage's middle, where the 3D camera puts it (scene.ts resize)
  const oy = h / 2 - TAG_BAND / 2
  return { k, box: { x: f(-w / 2 / k), y: f(-oy / k), w: f(w / k), h: f(h / k) }, min: MARK_MIN / k }
}

/** The poster's view box (y down) for a stage of `w` × `h` px. */
export function posterBox(level: LevelId, variant: Variant = 'end', sep = 0, w = 300, h = 200): { x: number; y: number; w: number; h: number } {
  return posterFit(level, variant, sep, w, h).box
}

export type PosterOpts = { variant?: Variant; sep?: number; dots?: number; w?: number; h?: number }

/**
 * The poster: the resting view drawn flat, so it matches the canvas's first frame. `end`: the finished MO in the two
 * phase classes, each lobe with its + or −, the node planes, the axis, the nuclei and the level's dots when its count
 * is shown. `start`: only the two atoms' orbitals `sep` apart with their marks and nuclei: the picture the combine
 * starts from, and the only picture while a prediction is open (MO7: no MO lobe, no node). Colors and strokes are
 * classes in mo.css (tokens only).
 */
export function posterSvg(level: LevelId, o: PosterOpts = {}): string {
  const variant = o.variant ?? 'end'
  const sep = variant === 'start' ? (o.sep ?? START.full) : 0
  const fit = posterFit(level, variant, sep, o.w, o.h)
  const p = scenePoints(level, variant, sep, fit.min)
  const path = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`
  const lobes = p.lobes.map((l, i) => `<path class="mo-lobe mo-lobe-${l.sign === 1 ? 'plus' : 'minus'}" d="${path(p.outlines[i]!)}"/>`).join('')
  const planes = p.planes.map((c) => `<path class="mo-lobe-node" d="${path(c)}"/>`).join('')
  const nx = NUCLEUS_X + sep
  const [a0, a1] = [project(-nx * 1.15, 0), project(nx * 1.15, 0)]
  const axis = `<path class="mo-lobe-axis" d="M${f(a0[0])} ${f(a0[1])}L${f(a1[0])} ${f(a1[1])}"/>`
  const nuclei = p.nuclei.map(([x, y]) => `<circle class="mo-lobe-nucleus" cx="${f(x)}" cy="${f(y)}" r="0.035"/>`).join('')
  const marks = p.marks.map((m) => markPath(m.at, m.size, m.sign)).join('')
  const n = Math.min(2, o.dots ?? 0)
  const dots =
    variant === 'end'
      ? Array.from({ length: n }, (_, i) => {
          const d = dotSpot(level, i, n, DOT_REST)
          const [x, y] = project(d.at[0], d.at[1])
          return `<circle class="mo-card3d-dot" cx="${f(x)}" cy="${f(y)}" r="${f(d.r)}"/>`
        }).join('')
      : ''
  const b = fit.box
  // y up in the drawing, so the group flips it
  return `<svg class="mo-lobe-poster" viewBox="${b.x} ${b.y} ${b.w} ${b.h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><g transform="scale(1 -1)">${lobes}${planes}${axis}${nuclei}${marks}${dots}</g></svg>`
}

/** Where the poster's element tags go, in stage px: at each nucleus's x, under the drawing's lowest point. */
export function posterTagSpots(level: LevelId, variant: Variant, sep: number, w = 300, h = 200): { xs: [number, number]; y: number } {
  const fit = posterFit(level, variant, sep, w, h)
  const p = scenePoints(level, variant, sep, fit.min)
  const low = Math.min(...p.outlines.flat().map(([, y]) => y), ...p.planes.flat().map(([, y]) => y))
  const px = ([x]: [number, number]) => w / 2 + x * fit.k
  return { xs: [px(p.nuclei[0]!), px(p.nuclei[1]!)], y: h / 2 - TAG_BAND / 2 - low * fit.k + (TAG_BAND - 22) }
}

/** How the AO row is drawn at `h` px tall and at most `maxW` px wide: px per unit `k`, the marks (10 px or more, with
 *  a 1.5 px halo, inside each lobe or just outside one too small) and the view box (y down). */
export function aoPairFit(level: LevelId, h = 44, maxW = 150) {
  const lobes = apart(level, 0.55)
  const nx = NUCLEUS_X + 0.55
  const pad = 0.06
  let k = 200
  let marks: { at: [number, number]; size: number; outside: boolean; lobe: Lobe; outline: [number, number][]; nucleus: [number, number] }[] = []
  let box = { x: 0, y: 0, w: 1, h: 1 }
  // k only shrinks: a smaller k makes the 10 px marks larger in units, which grows the box, until the marks drawn at k
  // fit the box at k
  for (let i = 0; i < 40; i++) {
    const min = MARK_MIN / k
    const halo = 1.5 / k
    marks = lobes.map((l) => ({ ...markOf(l, min, halo), lobe: l, outline: lobeOutline(l, 28), nucleus: [l.atom === 'left' ? -nx : nx, 0] as [number, number] }))
    const pts: [number, number][] = [...lobes.flatMap((l) => lobeOutline(l, 28)), [-nx, 0], [nx, 0]]
    for (const m of marks) {
      const hs = m.size / 2 + halo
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
  const marks = fit.marks.map((m) => markPath(m.at, m.size, m.lobe.sign)).join('')
  // the + between the two atoms: an addition, drawn in ink so it never reads as a phase
  const plus = markPath([0, box.y * -1 - box.h / 2], MARK_MIN / fit.k, 1, 'mo-lobe-sum')
  return `<svg class="mo-lobe-pair" viewBox="${f(box.x)} ${f(box.y)} ${f(box.w)} ${f(box.h)}" width="${f(fit.w)}" height="${f(fit.h)}" aria-hidden="true" focusable="false"><g transform="scale(1 -1)">${body}${nuclei}${marks}${plus}</g></svg>`
}
