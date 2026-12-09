// The 3D shape card's scene (plan board-and-sim.md §8.3 to §8.5, §8.8; platform.md §7). Loaded only through the
// dynamic import() in part.ts, so `three` never weighs on the MO route's first paint. One WebGLRenderer for the whole
// module: part.ts makes one scene at warm-up and shows every level in it, never a second context. The render loop
// runs only while something moves (the combine, the electron drift, the slow turn, a drag or its glide) and is never
// scheduled while the card is closed. Every motion is time-based from performance.now(). Setup and cleanup follow
// the Lewis scene (src/modules/lewis/scene.ts: renderer, RoomEnvironment through PMREMGenerator, the hemisphere and
// sun lights, dispose).
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import type { LevelId } from '../../../chem/mo'
import { glowTexture } from '../../../kit/fx'
import { curveOf, type Tier } from '../../../kit/motion'
import type { BeatTable } from '../../../kit/shot'
import { color, motion } from '../../../theme/tokens'
import { combineAt } from './card'
import { cardView, type CardVersion, type Cam, DOT_REST, DOT_Z, dotSpot, FLOOR, FOV, GLYPH, haloPx, lobeProfile, MARK_MIN, marksAt, nodePlanes, NUCLEUS_R, NUCLEUS_X, SHAPES, signAt, signSize, startPose, TAG, TAG_BAND, VIEW, type Lobe } from './shapes'

const ease = curveOf(motion.ease.ease)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const rad = (d: number) => (d * Math.PI) / 180

/** board-and-sim.md §8.2, §8.3, §8.4, §8.8: the numbers of the scene, each with its line. */
const LOOK = {
  /** "see-through lobes (opacity 0.85, depthWrite: false)" */
  lobeOpacity: 0.85,
  /** "the node plane fades in to its 0.3 opacity"; "MeshBasicMaterial white at 0.3 with a ... ink2 edge at 0.6" */
  nodeOpacity: 0.3,
  nodeEdge: 0.6,
  /** "the axis a 1 px ink2 line at 0.4 extending 15% past each nucleus" */
  axisOpacity: 0.4,
  axisPast: 0.15,
  /** "Two nuclei as 0.06-unit ink spheres" */
  nucleus: NUCLEUS_R,
  /** "butter spheres (radius 0.08 of a lobe length, emissive butter at 0.35, a static butterSoft sprite halo at 0.5)" */
  dot: 0.08,
  dotEmissive: 0.35,
  halo: 0.5,
  /** "drifting ... on a closed loop at 0.15 lobe lengths per second" */
  drift: 0.15,
  /** a small turn at rest, so a node plane between the nuclei reads as a plane, as S19 draws it (design r1) */
  restYaw: VIEW.yaw,
  /** "Camera: axis across the screen, tipped 20°" (the full version's 30° start is shapes.ts startPose) */
  tip: VIEW.tip,
  /** "the model turns about the vertical axis at 12° per second" */
  turn: 12,
  /** "any drag turns the model: 0.5° per px, tilt held to ±60°" */
  perPx: 0.5,
  tiltMax: 60,
  /** "its turn speed decays time-based, v × 0.9^(dt / 16.7 ms)" */
  decay: 0.9,
  frame: 16.7,
  /** "pinch or wheel zooms 0.7 to 1.6×" */
  zoomMin: 0.7,
  zoomMax: 1.6,
  /** "Pixel ratio: min(2, dpr) on desktop as Lewis does; min(1.5, dpr) on phone; 1 with no antialias in Lite" */
  dprDesktop: 2,
  dprPhone: 1.5,
} as const

export type ShowOpts = {
  /** Electrons in the shown orbital, 0 to 2, or 0 while a count is masked. */
  dots: number
  /** Predict mode or a prediction open: no drift, no slow turn (§8.5, MO7). */
  frozen: boolean
}

export type OrbitalScene = ReturnType<typeof createOrbitalScene>

/** A lobe and its + or − sprite. `mark` is the sprite's spot on the unmoved lobe, `size` its glyph in model units at
 *  rest (the 10 px floor is applied every frame), `to` an atom's lobe's MO lobe of the same sign (D5). */
type Piece = { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; lobe: Lobe; sign: THREE.Sprite; signMat: THREE.SpriteMaterial; mark: [number, number]; size: number; to: number; halo: number }

/**
 * Points the camera at the model as the card's rest view: distance `cam.d` from the origin, tipped `cam.tip` above the
 * axis, looking at the origin, the origin drawn half the tag band above the canvas's middle. shapes.ts projectPx is
 * this camera on paper (tests/mo-shape3d.test.ts holds them equal), so the poster is the canvas's frame.
 */
export function aimCamera(camera: THREE.PerspectiveCamera, cam: Cam, w: number, h: number) {
  camera.fov = FOV
  camera.aspect = w / h
  camera.position.set(0, cam.d * Math.sin(rad(cam.tip)), cam.d * Math.cos(rad(cam.tip)))
  camera.lookAt(0, 0, 0)
  camera.setViewOffset(w, h, 0, TAG_BAND / 2, w, h)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

/**
 * Makes the renderer, the environment map and the lights: the warm-up (§8.1, §8.8), never on the tap that opens the
 * card. Throws when WebGL is missing (getContext returns null); the card keeps its poster then.
 */
export function createOrbitalScene(opts: { tier: Tier; phone: boolean; slowTurnAfter: number; enter: number }) {
  const lite = opts.tier === 'lite'
  const still = opts.tier === 'still'
  // one ask for a context, made here: three.js asks a second time to word its own error when the first fails (code
  // review r2: WebGL is asked for once)
  const canvas = document.createElement('canvas')
  const attrs = { alpha: true, antialias: !lite, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false }
  const gl = canvas.getContext('webgl2', attrs) as WebGL2RenderingContext | null
  if (!gl) throw new Error('orbital3d: no WebGL 2 context')
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, ...attrs })
  try {
    return build(renderer, opts, lite, still)
  } catch (e) {
    // a failure after the context exists must not leave it behind (code finding 6)
    renderer.dispose()
    renderer.forceContextLoss()
    throw e
  }
}

function build(renderer: THREE.WebGLRenderer, opts: { tier: Tier; phone: boolean; slowTurnAfter: number; enter: number }, lite: boolean, still: boolean) {
  const dpr = window.devicePixelRatio || 1
  renderer.setPixelRatio(lite ? 1 : Math.min(opts.phone ? LOOK.dprPhone : LOOK.dprDesktop, dpr))
  renderer.setClearColor(0x000000, 0)
  const canvas = renderer.domElement
  canvas.className = 'mo-card3d-canvas'
  canvas.setAttribute('aria-hidden', 'true')

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  pmrem.dispose()
  scene.environmentIntensity = 0.5
  scene.add(new THREE.HemisphereLight(color.paper, color.tint2, 1.55))
  const sun = new THREE.DirectionalLight(color.paper, 1.5)
  sun.position.set(-5, 14, 6)
  scene.add(sun)

  const camera = new THREE.PerspectiveCamera(FOV, 1.5, 0.1, 50)
  const glow = glowTexture()
  // the + and − textures, drawn near the size they show at (no mipmaps, so the halo never blends into the stroke; D3)
  const signTex = new Map<string, THREE.Texture>()
  /** The texture for a sign whose halo is `halo` of its glyph each side, `px` device px square (design m4: the halo is
   *  2 to 3 px, so its share of the glyph depends on the glyph's size; shares are kept to 0.02 steps). */
  const texFor = (sign: 1 | -1, px: number, halo: number) => {
    const size = [32, 64, 128, 256].find((b) => b >= px) ?? 256
    const share = Math.round(halo * 50) / 50
    const key = `${sign}:${size}:${share}`
    let t = signTex.get(key)
    if (!t) signTex.set(key, (t = signTexture(sign, size, share)))
    return t
  }
  /** The sprite square around a glyph, as a multiple of the glyph: the glyph, its halo each side, 0.05 to spare each side. */
  const spriteOf = (p: Piece) => 1 + 2 * p.halo + 0.1
  const pixelRatio = () => renderer.getPixelRatio()

  // the floor shadow does not turn with the model
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR.w, FLOOR.d), new THREE.MeshBasicMaterial({ map: glow, color: color.ink, transparent: true, opacity: FLOOR.opacity, depthWrite: false }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = FLOOR.y
  scene.add(floor)

  const model = new THREE.Group()
  scene.add(model)

  let level: LevelId | null = null
  let aos: Piece[] = []
  let mos: Piece[] = []
  let nuclei: THREE.Mesh[] = []
  let axis: THREE.Line | null = null
  let nodes: { group: THREE.Group; mats: THREE.Material[] }[] = []
  let dots: { group: THREE.Group; mat: THREE.MeshStandardMaterial; rim: THREE.MeshBasicMaterial; halo: THREE.SpriteMaterial; i: number; n: number }[] = []
  let axisMat: THREE.LineBasicMaterial | null = null
  let shown: ShowOpts = { dots: 0, frozen: false }

  // the combine (§8.5)
  let combine: { t0: number; b: BeatTable; full: boolean } | null = null
  let combineDone = false
  /** Predict mode: the combine holds at its first frame until the answer (§8.5). */
  let held = false
  // turning
  let yaw = 0
  let tilt = 0
  let zoom = 1
  let glide = 0 // deg per ms
  let lastTouch = 0
  let dragging = false
  let turnSince = 0 // when the slow turn may start
  let tip: number = LOOK.tip
  /** The tip the running combine starts from (30° for the full version and predict mode, else 20°). */
  let tipStart: number = LOOK.tip
  /** The element tags' line for the whole play, in canvas px (shapes.ts cardView; D8). */
  let tagY = 0
  /** The play's own line (cardView), and whether a drag, glide or zoom has ended since the line was last taken: the
   *  line is taken again from the model as drawn once it rests, never above the play's (code m2). */
  let playTagY = 0
  let retag = false
  /** The model's lowest point when the line was last taken again, in canvas px, or null this play (the checks read it). */
  let tagLow: number | null = null

  let frames = 0
  let raf = 0
  let lastFrame = 0
  let lost = false
  /** False once the card closes: drag, zoom and draw do nothing until the next play (code finding 2). */
  let active = false
  /** The camera distances that fit the combine's start pose and its finished MO at the rest turn (shapes.ts cardView,
   *  the poster's own fit, so the poster is the first frame; D1); A eases between. */
  let distStart = 4
  let distEnd = 4
  let pAnow = 1
  let onFrame: (() => void) | null = null
  let onFirstFrame: (() => void) | null = null
  let width = 300
  let height = 200

  canvas.addEventListener('webglcontextlost', () => {
    lost = true
    stop()
    onLost?.()
  })
  let onLost: (() => void) | null = null

  function clearModel() {
    model.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.geometry) m.geometry.dispose()
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      for (const mat of mats) mat.dispose()
    })
    model.clear()
    aos = []
    mos = []
    nuclei = []
    axis = null
    nodes = []
    dots = []
  }

  function piece(l: Lobe, order: number): Piece {
    const pts = lobeProfile(l, 24).map(([a, r]) => new THREE.Vector2(Math.max(r, 1e-4), a))
    const geo = new THREE.LatheGeometry(pts, 32)
    const mat = new THREE.MeshStandardMaterial({ color: l.sign === 1 ? color.phasePlus : color.phaseMinus, transparent: true, opacity: LOOK.lobeOpacity, roughness: 0.7, depthWrite: false })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.rotation.z = rad(l.angle) - Math.PI / 2
    mesh.position.set(l.x, l.y, 0)
    // a fixed draw order per lobe, so the four π* lobes never flicker as the model turns (§8.4)
    mesh.renderOrder = order
    const signMat = new THREE.SpriteMaterial({ map: texFor(l.sign, 64, GLYPH.pad), transparent: true, depthWrite: false })
    const sign = new THREE.Sprite(signMat)
    const at = signAt(l)
    sign.position.set(at[0], at[1], 0)
    sign.renderOrder = 100 + order
    model.add(mesh, sign)
    return { mesh, mat, lobe: l, sign, signMat, mark: at, size: signSize(l), to: -1, halo: GLYPH.pad }
  }

  /** Builds the level's model: the AOs, the MO, nuclei, axis, node planes and electron dots. */
  /** What a level's first frame cost, in ms: building its model (show) and its first render, where the shaders compile
   *  and the textures upload (design m8: which step owns the one long frame per level; the perf check logs it). */
  const cost = { show: 0, render: -1 }
  function show(id: LevelId, o: ShowOpts) {
    const t0 = performance.now()
    clearModel()
    level = id
    shown = o
    const s = SHAPES[id]
    aos = s.aos.map((l, i) => piece(l, i))
    mos = s.mo.map((l, i) => piece(l, 10 + i))
    // each atom's lobe hands its mark to the nearest MO lobe of the same sign across B (D5)
    for (const a of aos) {
      let best = -1
      let bd = Infinity
      mos.forEach((m, j) => {
        const d = Math.hypot(m.mark[0] - a.mark[0], m.mark[1] - a.mark[1])
        if (m.lobe.sign === a.lobe.sign && d < bd) [best, bd] = [j, d]
      })
      a.to = best
    }
    const nucGeo = new THREE.SphereGeometry(LOOK.nucleus, 20, 14)
    for (const x of [-NUCLEUS_X, NUCLEUS_X]) {
      const m = new THREE.Mesh(nucGeo.clone(), new THREE.MeshStandardMaterial({ color: color.ink, roughness: 0.4 }))
      m.position.set(x, 0, 0)
      model.add(m)
      nuclei.push(m)
    }
    nucGeo.dispose()
    // the axis runs 15% past each nucleus; pose() stretches it with the nuclei
    const reach = NUCLEUS_X * (1 + LOOK.axisPast)
    axisMat = new THREE.LineBasicMaterial({ color: color.ink2, transparent: true, opacity: LOOK.axisOpacity })
    axis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-reach, 0, 0), new THREE.Vector3(reach, 0, 0)]), axisMat)
    model.add(axis)
    // node planes sized from the MO lobes (shapes.ts nodePlanes; design r2)
    for (const { kind: n, half } of nodePlanes(id)) {
      const geo = new THREE.PlaneGeometry(2 * half[0], 2 * half[1])
      const fill = new THREE.MeshBasicMaterial({ color: color.paper, transparent: true, opacity: LOOK.nodeOpacity, depthWrite: false, side: THREE.DoubleSide })
      const edge = new THREE.LineBasicMaterial({ color: color.ink2, transparent: true, opacity: LOOK.nodeEdge })
      const group = new THREE.Group()
      const plane = new THREE.Mesh(geo, fill)
      plane.renderOrder = 50
      group.add(plane, new THREE.LineSegments(new THREE.EdgesGeometry(geo), edge))
      if (n === 'between') group.rotation.y = Math.PI / 2
      else group.rotation.x = Math.PI / 2
      model.add(group)
      nodes.push({ group, mats: [fill, edge] })
    }
    // the electrons (shapes.ts dotSpot: in the lobe's body, never on its mark), butter with an ink rim so a dot holds
    // its contrast on both phase colors (design r1: butter on the old phaseMinus was 1.21:1; on D-0048 amber 3.17:1)
    const n = Math.min(2, o.dots)
    for (let i = 0; i < n; i++) {
      const r = dotSpot(id, i, n, 0).r
      const mat = new THREE.MeshStandardMaterial({ color: color.butter, emissive: color.butter, emissiveIntensity: LOOK.dotEmissive, roughness: 0.3, transparent: true })
      const rim = new THREE.MeshBasicMaterial({ color: color.ink, side: THREE.BackSide, transparent: true })
      const halo = new THREE.SpriteMaterial({ map: glow, color: color.butterSoft, transparent: true, opacity: LOOK.halo, depthWrite: false })
      const group = new THREE.Group()
      const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat)
      ball.renderOrder = 201
      const ring = new THREE.Mesh(new THREE.SphereGeometry(r * 1.3, 18, 14), rim)
      ring.renderOrder = 200
      const h = new THREE.Sprite(halo)
      h.scale.set(r * 5, r * 5, 1)
      h.renderOrder = 199
      group.add(h, ring, ball)
      model.add(group)
      dots.push({ group, mat, rim, halo, i, n })
    }
    yaw = LOOK.restYaw
    tilt = 0
    zoom = 1
    glide = 0
    cost.show = performance.now() - t0
    cost.render = -1
  }

  // ------------------------------------------------------------------ the pose at a time

  function pose(t: number, now: number) {
    if (!level) return
    const s = SHAPES[level]
    const c = combine
    // one frame of the combine (card.ts combineAt, pure and tested); with no combine, the finished MO
    const f = combineAt(t, { b: c?.b ?? null, full: !!c?.full, bonding: s.bonding, node: { from: nodeFrom, to: nodeTo }, tipStart })
    // the camera eases from the start pose's framing to the MO's over A
    pAnow = c ? f.pA : 1
    for (const n of nuclei) n.position.x = Math.sign(n.position.x || 1) * (NUCLEUS_X + f.sep)
    axis?.scale.setX((NUCLEUS_X + f.sep) / NUCLEUS_X)
    for (const p of mos) {
      p.mesh.scale.setScalar(f.grow)
      p.mesh.position.set(p.lobe.x * f.pull, p.lobe.y, 0)
      p.sign.position.set(p.mark[0] * f.pull, p.mark[1], 0)
      p.sign.userData.size = p.size
      p.mat.opacity = LOOK.lobeOpacity * f.moIn
      p.mesh.visible = f.moIn > 0.001
      // one glyph per lobe at every frame: the MO's marks show once the atoms' marks have reached them (D5)
      p.sign.visible = f.moMarks
    }
    // each atom's mark holds on its lobe, then moves onto its MO lobe's mark over 0.45 to 0.55 of B and hands over
    // there, so no frame shows two half-faded glyphs (design r3; PM-2026-11-28-m3d D5)
    for (const p of aos) {
      const side = p.lobe.atom === 'left' ? -1 : 1
      p.mesh.position.x = p.lobe.x + side * f.sep
      const to = mos[p.to]
      const own: [number, number] = [p.mark[0] + side * f.sep, p.mark[1]]
      const there: [number, number] = to ? [to.sign.position.x, to.sign.position.y] : own
      p.sign.position.set(own[0] + (there[0] - own[0]) * f.hand, own[1] + (there[1] - own[1]) * f.hand, 0)
      p.sign.userData.size = to ? p.size + (to.size - p.size) * f.hand : p.size
      p.mat.opacity = LOOK.lobeOpacity * f.aoIn
      p.mesh.visible = f.aoIn > 0.001
      p.sign.visible = !f.moMarks
    }
    // the node plane: C of the short; 800 to 1100 ms of the full
    for (const n of nodes) {
      ;(n.mats[0] as THREE.MeshBasicMaterial).opacity = LOOK.nodeOpacity * f.nodeIn
      ;(n.mats[1] as THREE.LineBasicMaterial).opacity = LOOK.nodeEdge * f.nodeIn
      n.group.visible = f.nodeIn > 0.001
    }
    // the dots fade in during C and drift once it ends (not in Lite or Still, never during a prediction)
    const driftOn = opts.tier === 'full' && !shown.frozen
    for (const d of dots) {
      const rest = dotSpot(level, d.i, d.n, DOT_REST)
      // 0.15 lobe lengths per second along the loop
      const a = driftOn ? DOT_REST + ((now / 1000) * LOOK.drift * rest.lobe.len) / rest.loop.rad : DOT_REST
      const spot = dotSpot(level, d.i, d.n, a)
      d.group.position.set(spot.at[0] * f.pull, spot.at[1], DOT_Z * Math.sin(a * 2))
      d.mat.opacity = f.dotsIn
      d.rim.opacity = f.dotsIn
      d.halo.opacity = LOOK.halo * f.dotsIn
      d.group.visible = f.dotsIn > 0.001
    }
    tip = f.tip
  }
  let nodeFrom = 0
  let nodeTo = 0

  /** Every visible + and − at its glyph size for this frame: 40% of its lobe's short axis, never under MARK_MIN px at
   *  its depth now (the camera moves in over A, and zoom moves it), in the sprite square around the glyph (D3). */
  const v3 = new THREE.Vector3()
  function sizeSprites() {
    const k = height / (2 * Math.tan(rad(FOV / 2)))
    for (const p of [...aos, ...mos]) {
      if (!p.sign.visible) continue
      const depth = Math.max(1e-3, -p.sign.getWorldPosition(v3).applyMatrix4(camera.matrixWorldInverse).z)
      const glyph = Math.max(p.sign.userData.size ?? p.size, (MARK_MIN * depth) / k)
      p.sign.scale.set(glyph * spriteOf(p), glyph * spriteOf(p), 1)
    }
  }

  function place() {
    aimCamera(camera, { d: (distStart + (distEnd - distStart) * pAnow) / zoom, tip }, width, height)
    model.rotation.set(rad(tilt), rad(yaw), 0)
    model.updateMatrixWorld(true)
    sizeSprites()
  }

  /** The cameras, the tag line and the marks for a version at the canvas's size: shapes.ts cardView, the poster's own
   *  fit, so the poster is the first frame (D1). Runs on every play and every resize. */
  let shownVersion: CardVersion = 'end'
  /** The model's lowest point on the canvas this frame, in px: every visible lobe's vertices and every visible mark with
   *  its halo, through the camera as it is now (code m2). */
  function lowestNow(): number {
    scene.updateMatrixWorld()
    const k = height / (2 * Math.tan(rad(FOV / 2)))
    let y = -Infinity
    for (const p of [...aos, ...mos]) {
      if (p.mesh.visible) {
        const pos = p.mesh.geometry.getAttribute('position')
        for (let i = 0; i < pos.count; i++) {
          v3.fromBufferAttribute(pos, i).applyMatrix4(p.mesh.matrixWorld).project(camera)
          y = Math.max(y, ((1 - v3.y) / 2) * height)
        }
      }
      if (p.sign.visible) {
        const w = p.sign.getWorldPosition(v3)
        const depth = Math.max(1e-3, -w.clone().applyMatrix4(camera.matrixWorldInverse).z)
        const g = ((p.sign.scale.x / spriteOf(p)) * k) / depth
        y = Math.max(y, ((1 - w.project(camera).y) / 2) * height + g / 2 + haloPx(g))
      }
    }
    return y
  }
  function fit(version: CardVersion) {
    shownVersion = version
    if (!level) return
    const v = cardView(level, version, width, height)
    distStart = v.start.d
    distEnd = v.end.d
    tipStart = startPose(version).tip
    tagY = playTagY = v.tagY
    retag = false
    tagLow = null
    const ao = marksAt(SHAPES[level].aos.map((l) => ({ ...l, x: l.x + (l.atom === 'left' ? -v.start.sep : v.start.sep) })), v.start, width, height)
    const mo = marksAt(SHAPES[level].mo, v.end, width, height)
    const set = (p: Piece, m: { sizePx: number; size: number }) => {
      p.size = m.size
      p.halo = haloPx(m.sizePx) / m.sizePx
      p.signMat.map = texFor(p.lobe.sign, m.sizePx * spriteOf(p) * pixelRatio(), p.halo)
    }
    aos.forEach((p, i) => {
      const side = p.lobe.atom === 'left' ? -1 : 1
      p.mark = [ao[i]!.at[0] - side * v.start.sep, ao[i]!.at[1]]
      set(p, ao[i]!)
    })
    mos.forEach((p, i) => {
      p.mark = mo[i]!.at
      set(p, mo[i]!)
    })
  }

  // ------------------------------------------------------------------ the loop

  /** Something moves: a drag or its glide, the combine, or in Full the drift and the slow turn (which waits 2.5 s). */
  function moving(): boolean {
    if (dragging || glide !== 0) return true
    if (combine && !combineDone && !held) return true
    if (gated) return true
    return opts.tier === 'full' && !shown.frozen
  }

  const frame = (now: number) => {
    raf = 0
    if (lost) return
    const dt = lastFrame ? Math.min(100, now - lastFrame) : LOOK.frame
    lastFrame = now
    let t = 0
    if (combine) {
      // the combine starts once the canvas has faded in over the poster, so beat A is never hidden (design r1)
      // beat A starts on the first frame drawn: at the press for Play again and the predict answer, and with the
      // canvas's fade-in on a cold open (the fade runs in parallel with A, never before it; design r2)
      // on an open the canvas fades in over the poster first, between two same frames, then A starts (D1)
      if (combine.t0 === Infinity) combine.t0 = now + hold
      // A waits on the canvas as drawn: its fade over the poster ended (startAfter), read each frame, so a fade that the
      // browser restarts is waited out too
      if (gated && (!ready || ready())) {
        gated = false
        ready = null
        combine.t0 = now
      }
      t = held || gated ? 0 : Math.max(0, now - combine.t0)
      if (!held && t >= combine.b.end && !combineDone) {
        combineDone = true
        turnSince = Math.max(turnSince, now)
        doneNext = true
      }
    }
    // the glide after a release, and the slow turn after 2.5 s untouched (eased in over t.enter)
    if (!dragging && glide !== 0) {
      yaw += glide * dt
      glide *= LOOK.decay ** (dt / LOOK.frame)
      if (Math.abs(glide) < 1e-3) glide = 0
    }
    if (opts.tier === 'full' && !shown.frozen && !dragging && glide === 0 && combineDone) {
      const since = now - Math.max(turnSince, lastTouch) - opts.slowTurnAfter
      if (since > 0) yaw += (LOOK.turn / 1000) * dt * ease(clamp01(since / opts.enter))
    }
    pose(combine ? t : Infinity, now)
    place()
    // after a drag, its glide or a zoom, with the combine done: the tags move down under the model as it now rests (code
    // m2: a tilt or a 1.6× zoom could put a lobe over them); they hold that line until the next one
    if (retag && combineDone && !dragging && glide === 0) {
      retag = false
      tagLow = lowestNow()
      tagY = Math.min(height - TAG.h, Math.max(playTagY, tagLow + TAG.gap))
    }
    const r0 = cost.render < 0 ? performance.now() : 0
    renderer.render(scene, camera)
    if (cost.render < 0) cost.render = performance.now() - r0
    // the canvas's fade over the poster starts with this frame's first-frame call, after its render (a level's first
    // render can take 200 ms or more: shaders and textures, design m8), so A waits the whole fade from here, never from
    // the frame's start: no frame shows the canvas half faded in over a moving model (code m1, D1). Taken before
    // onFrame, so what the part reports this frame is the start A keeps.
    if (firstPending && combine && hold > 0 && !combineDone) combine.t0 = performance.now() + hold
    frames++
    onFrame?.()
    if (frames === 1 || firstPending) {
      firstPending = false
      onFirstFrame?.()
    }
    if (doneNext) {
      doneNext = false
      onDone?.()
    }
    if (moving()) schedule()
    else lastFrame = 0
  }
  ;(frame as unknown as { censusTag: string }).censusTag = 'three'
  let firstPending = false
  /** The combine holds at its first frame until `ready` says the canvas's fade over the poster has ended (startAfter). */
  let gated = false
  let ready: (() => boolean) | null = null
  let hold = 0
  let doneNext = false
  let onDone: (() => void) | null = null

  function schedule() {
    if (raf || lost || !active) return
    raf = requestAnimationFrame(frame)
  }
  function stop() {
    active = false
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    lastFrame = 0
    dragging = false
    glide = 0
  }

  return {
    canvas,
    get frames() {
      return frames
    },
    get combineDone() {
      return combineDone
    },
    get lost() {
      return lost
    },
    get level() {
      return level
    },
    set onFrame(f: (() => void) | null) {
      onFrame = f
    },
    set onLost(f: (() => void) | null) {
      onLost = f
    },
    /** Called after the frame that finishes a combine. */
    set onDone(f: (() => void) | null) {
      onDone = f
    },
    show,
    /** Plays the combine (`short` on open, `full` from "Play again"), or shows its first frame frozen (`first`, predict
     *  mode) or its end (`end`, Still). `node` is the full version's node window. Calls `first` after the frame drawn. */
    play(version: CardVersion, b: BeatTable, node: { from: number; to: number }, first?: () => void, o: { hold?: number } = {}) {
      stop()
      active = true
      nodeFrom = node.from
      nodeTo = node.to
      hold = o.hold ?? 0
      gated = false
      ready = null
      onFirstFrame = first ?? null
      firstPending = !!first
      const now = performance.now()
      lastTouch = 0
      turnSince = now
      held = version === 'first'
      fit(version)
      tip = version === 'end' ? LOOK.tip : tipStart
      model.rotation.set(rad(tilt), rad(yaw), 0)
      if (version === 'end') {
        combine = null
        combineDone = true
      } else {
        combine = { t0: version === 'first' ? now : Infinity, b, full: version !== 'short' }
        combineDone = false
        if (version === 'first') {
          // frozen at its first frame: two AOs apart, colors shown; the loop does not run
          pose(0, now)
          place()
          renderer.render(scene, camera)
          frames++
          onFrame?.()
          firstPending = false
          onFirstFrame?.()
          return
        }
      }
      schedule()
    },
    /** Draws one frame (a resize, a mask change in Still). */
    draw() {
      schedule()
    },
    /** The page shows again with the card open: the loop may run again. */
    resume() {
      if (!level) return
      active = true
      schedule()
    },
    resize(w: number, h: number) {
      width = Math.max(1, Math.round(w))
      height = Math.max(1, Math.round(h))
      renderer.setSize(width, height, false)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      // the model's center sits half the tag band above the canvas's middle (aimCamera), and the fit is for this size
      fit(shownVersion)
      place()
      // setSize empties the canvas: draw the frame again now, so a live card never shows an empty stage for a frame
      // (design m2: the phone's predict-answer words frame)
      if (level && active && !lost) renderer.render(scene, camera)
    },
    /** Clears the drawing, so a reused canvas never shows the last level's frame (D2). */
    clear() {
      renderer.clear()
    },
    /** A drag on the canvas: dx, dy in px. Stops the slow turn at once. */
    drag(dx: number, dy: number, dtMs: number) {
      if (!active) return
      dragging = true
      lastTouch = performance.now()
      yaw += dx * LOOK.perPx
      tilt = Math.max(-LOOK.tiltMax, Math.min(LOOK.tiltMax, tilt + dy * LOOK.perPx))
      if (dtMs > 0) glide = (dx * LOOK.perPx) / dtMs
      schedule()
    },
    release() {
      if (!active) return
      dragging = false
      lastTouch = performance.now()
      retag = true
      if (still) glide = 0
      schedule()
    },
    /** Zoom by a factor, held to 0.7 to 1.6. */
    zoomBy(k: number) {
      if (!active) return
      zoom = Math.max(LOOK.zoomMin, Math.min(LOOK.zoomMax, zoom * k))
      lastTouch = performance.now()
      retag = true
      schedule()
    },
    /** Each + and − on the canvas this frame: its center and its glyph's size cap to cap, in px (the checks read it). */
    marksOnCanvas(): { x: number; y: number; px: number }[] {
      const k = height / (2 * Math.tan(rad(FOV / 2)))
      return [...aos, ...mos]
        .filter((p) => p.sign.visible)
        .map((p) => {
          const w = p.sign.getWorldPosition(new THREE.Vector3())
          const depth = -w.clone().applyMatrix4(camera.matrixWorldInverse).z
          const v = w.project(camera)
          return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, px: ((p.sign.scale.x / spriteOf(p)) * k) / depth }
        })
    },
    /** Each electron dot on the canvas this frame: its center and radius in px (the color check reads it). */
    dotsOnCanvas(): { x: number; y: number; r: number }[] {
      const k = height / (2 * Math.tan(rad(FOV / 2)))
      return dots
        .filter((d) => d.group.visible)
        .map((d) => {
          const w = d.group.getWorldPosition(new THREE.Vector3())
          const depth = -w.clone().applyMatrix4(camera.matrixWorldInverse).z
          const v = w.project(camera)
          return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, r: (dotSpot(level!, d.i, d.n, 0).r * k) / depth }
        })
    },
    /** Each nucleus on the canvas in px, for the element tags. */
    nucleiOnCanvas(): { x: number; y: number }[] {
      return nuclei.map((n) => {
        const v = n.getWorldPosition(new THREE.Vector3()).project(camera)
        return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height }
      })
    },
    /** The element tags' line for this play, in canvas px: under the lower of the start pose and the finished MO (D8). */
    get tagY() {
      return tagY
    },
    /** The level's first-frame cost in ms (show, first render; design m8), render -1 until that frame is drawn. */
    get cost(): { show: number; render: number } {
      return { ...cost }
    },
    /** The model's lowest point in px when a drag or zoom last ended and the tag line was taken again, else null (code m2). */
    get tagLow(): number | null {
      return tagLow
    },
    /** A press during the combine finishes it in this frame (DS §5.1 skip; design r2). True when there was one. */
    /** Holds the running combine at its first frame until `isReady()` (read every frame) says the canvas's own fade-in
     *  over the poster has ended, then starts A in that frame. The browser starts that fade on a later frame than the
     *  one that asked for it, and may restart it, so no clock taken here can stand for it (code m1, D1). */
    /** True when it gated A; false when there is nothing to hold (no combine, already done or skipped, or held). */
    startAfter(isReady: () => boolean): boolean {
      if (!combine || combineDone || held) return false
      gated = true
      ready = isReady
      schedule()
      return true
    },
    skip(): boolean {
      if (!combine || combineDone || held || !active) return false
      gated = false
      combine.t0 = performance.now() - combine.b.end
      schedule()
      return true
    },
    /** When the running combine's beat A started (page clock), or null: for the evidence strips. */
    get startedAt(): number | null {
      return combine && !gated && Number.isFinite(combine.t0) ? combine.t0 : null
    },
    /** Freeze or free the drift and the slow turn (a prediction opens or closes). */
    setFrozen(f: boolean) {
      shown = { ...shown, frozen: f }
      schedule()
    },
    get active() {
      return active
    },
    running: () => raf !== 0,
    stop,
    /** Lets go of the canvas and the GPU objects; the context is lost on purpose so the browser frees it now. */
    dispose() {
      stop()
      clearModel()
      floor.geometry.dispose()
      ;(floor.material as THREE.Material).dispose()
      scene.environment?.dispose()
      glow.dispose()
      for (const t of signTex.values()) t.dispose()
      signTex.clear()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

/** A + or − mark as a sprite texture `px` square, in phasePlusDeep or phaseMinusDeep over a paper halo `halo` of the
 *  glyph each side, in the GLYPH look (shapes.ts; the poster draws the same), 0.05 of the glyph to spare each side. Strokes only (§8.4:
 *  no badge, ring or circle behind it, so a sign never reads as a charge). Drawn near the size it shows at, filtered
 *  linearly with no mipmaps, so the halo stays a clear 2 px at the 10 px floor (PM-2026-11-28-m3d D3). */
function signTexture(sign: 1 | -1, px: number, halo: number): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = c.height = px
  const g = c.getContext('2d')!
  const glyph = px / (1 + 2 * halo + 0.1)
  const sw = GLYPH.stroke * glyph
  const h = (glyph - sw) / 2
  const mid = px / 2
  g.lineCap = 'round'
  const mark = () => {
    g.beginPath()
    g.moveTo(mid - h, mid)
    g.lineTo(mid + h, mid)
    if (sign === 1) {
      g.moveTo(mid, mid - h)
      g.lineTo(mid, mid + h)
    }
  }
  // a paper halo under the mark keeps it readable on the lobe (phasePlusDeep on phasePlus is 1.20:1 with the D-0048 colors)
  g.strokeStyle = color.paper
  g.lineWidth = sw + 2 * halo * glyph
  mark()
  g.stroke()
  g.strokeStyle = sign === 1 ? color.phasePlusDeep : color.phaseMinusDeep
  g.lineWidth = sw
  mark()
  g.stroke()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.generateMipmaps = false
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  return tex
}
