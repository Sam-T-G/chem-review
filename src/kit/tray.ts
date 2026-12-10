// The board's tray drawn in CSS: a copy of the Lewis 3D tray (src/modules/lewis/scene.ts: a mint slab, a raised
// rim and a floor with one dot per board unit) that a DOM board can stand on. Built in the MO rethink, package R1
// (plan/rethink/DIRECTION.md §3.1, §3.2). The CSS is .mb-tray3d in kit.css; the colors are the tray tokens in
// src/theme/tokens.ts (traySlab, trayRim, trayFloor, trayDot, trayShade).
//
// Two views and the turn between them. The atom view tilts the tray the way the Lewis camera sees its board and
// backs the camera off a little; the diagram view faces the student with no transform at all, so hit tests and
// box reads see the same geometry as a flat board. A pose is one number k: 0 is the diagram view, 1 the atom
// view. This file draws poses; the module plays the turn (the pivot, motion.t.pivot on ease.move).
import { motion } from '../theme/tokens'
import { curveOf } from './motion'

/** The tray's numbers, each with where it comes from. */
export const TRAY = {
  /** The atom view's tilt in radians away from straight down: scene.ts `TILT = 0.34` (about 19.5°). */
  tilt: 0.34,
  /** The Lewis camera's vertical field of view in degrees: scene.ts `new THREE.PerspectiveCamera(30, ...)`. */
  fov: 30,
  /** The atom view backs the camera off to this scale so the near edge stays on screen (DIRECTION.md §3.2). */
  atomZoom: 0.9,
  /** How strongly the floor's dots show in the diagram view, so they never read as part of the diagram
   *  (DIRECTION.md §3.1: "the dots fade to about 0.28"). The atom view shows them at 1. */
  diagramDots: 0.28,
  /** The dot's radius as a share of the board unit: scene.ts draws each dot at `px * 0.055` for `px` per unit. */
  dotRadius: 0.055,
} as const

export type TrayView = 'atom' | 'diagram'

/** The pose number of a view: 0 for the diagram view, 1 for the atom view. */
export const viewPose = (view: TrayView): number => (view === 'atom' ? 1 : 0)

const clamp01 = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k)
const round = (n: number, places = 4) => Math.round(n * 10 ** places) / 10 ** places

/** The CSS perspective in px that matches the Lewis camera for a view this many px tall: the distance at which a
 *  30° field of view spans the height, h / (2 tan 15°), about 1.866 h. Give it the height of the box the camera
 *  sees (the board's whole stage), not the tray's own height, as Lewis's camera frames its canvas. */
export function trayPerspective(viewHeight: number): number {
  return viewHeight / (2 * Math.tan((TRAY.fov * Math.PI) / 360))
}

/** The tray's pose at k (0 diagram view, 1 atom view; clamped): its tilt in degrees, its scale, and how strongly
 *  the floor's dots show. Each moves linearly in k, so the module's tween supplies the curve. */
export function trayPose(k: number): { tilt: number; zoom: number; dots: number } {
  const p = clamp01(k)
  return {
    tilt: round(((TRAY.tilt * 180) / Math.PI) * p),
    zoom: round(1 + (TRAY.atomZoom - 1) * p),
    dots: round(TRAY.diagramDots + (1 - TRAY.diagramDots) * p),
  }
}

/** The turning box's CSS transform at pose k. The diagram view (k = 0) is `none`, never an identity matrix, so
 *  a check that reads the computed transform sees no transform while input is live (DIRECTION.md §3.2 rule). */
export function trayTransform(k: number): string {
  const { tilt, zoom } = trayPose(k)
  return clamp01(k) === 0 ? 'none' : `rotateX(${tilt}deg) scale(${zoom})`
}

/** How wide the tray's far edge is drawn against its near edge at pose k, for a tray `trayHeight` px tall seen by
 *  a camera framing `viewHeight` px (`trayPerspective`), turned about its middle. 1 means no taper. A check can
 *  hold the CSS tray to the taper measured on a Lewis screenshot with it. */
export function farNearRatio(trayHeight: number, viewHeight: number, k: number): number {
  const { tilt, zoom } = trayPose(k)
  const d = trayPerspective(viewHeight)
  const s = (trayHeight / 2) * zoom * Math.sin((tilt * Math.PI) / 180)
  return (d - s) / (d + s)
}

const move = curveOf(motion.ease.move)

/** The pose t ms into the pivot from one view to the other: motion.t.pivot (Lewis's 1.25 s lift) on ease.move,
 *  the CSS form of scene.ts's in-out cubic. Before 0 it is the start pose; from motion.t.pivot on, the end pose. */
export function pivotPose(t: number, from: TrayView, to: TrayView): number {
  const a = viewPose(from)
  const b = viewPose(to)
  return a + (b - a) * move(clamp01(t / motion.t.pivot))
}

/** The tray's inline style at pose k: the turning box's transform and the dots' strength. */
const turnStyle = (k: number) => `transform:${trayTransform(k)}`
const floorStyle = (k: number) => `--tray3d-dots:${trayPose(k).dots}`

/**
 * The tray's markup. `inner` is drawn on the floor's plane (it turns with the tray), so atoms and the diagram put
 * there tilt with it. The host sizes and places `.mb-tray3d`; it can set `--tray3d-persp` (px, from
 * `trayPerspective` of its stage's height), `--tray3d-unit` (the dot spacing), `--tray3d-edge` (the rim's width)
 * and `--tray3d-r` (the outer corner radius). It is drawn only: no part of it takes a press, apart from what
 * `inner` brings.
 */
export function trayHtml(o: { view?: TrayView; inner?: string } = {}): string {
  const view = o.view ?? 'diagram'
  const k = viewPose(view)
  return (
    `<div class="mb-tray3d" data-view="${view}">` +
    `<div class="mb-tray3d-turn" style="${turnStyle(k)}">` +
    '<i class="mb-tray3d-slab" aria-hidden="true"></i><i class="mb-tray3d-rim" aria-hidden="true"></i>' +
    `<div class="mb-tray3d-floor" style="${floorStyle(k)}" aria-hidden="true"></div>` +
    `<div class="mb-tray3d-on">${o.inner ?? ''}</div>` +
    '</div></div>'
  )
}

/** Sets a mounted tray to pose k, one frame of the module's pivot tween. `data-view` names the view the tray is
 *  in or turning toward: `atom` above 0, `diagram` at 0. */
export function setTrayPose(tray: HTMLElement, k: number): void {
  const turn = tray.querySelector<HTMLElement>('.mb-tray3d-turn')
  const floor = tray.querySelector<HTMLElement>('.mb-tray3d-floor')
  if (turn) turn.style.transform = trayTransform(k)
  if (floor) floor.style.setProperty('--tray3d-dots', String(trayPose(k).dots))
  tray.dataset.view = clamp01(k) > 0 ? 'atom' : 'diagram'
}
