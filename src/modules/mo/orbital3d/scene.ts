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
import { DOT_REST, dotSpot, lobeProfile, MARK_MIN, markOf, nodePlanes, NUCLEUS_X, SHAPES, START, TAG_BAND, VIEW, type Lobe } from './shapes'

const ease = curveOf(motion.ease.ease)
const move = curveOf(motion.ease.move)
const spring = curveOf(motion.ease.spring)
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
  nucleus: 0.06,
  /** "butter spheres (radius 0.08 of a lobe length, emissive butter at 0.35, a static butterSoft sprite halo at 0.5)" */
  dot: 0.08,
  dotEmissive: 0.35,
  halo: 0.5,
  /** "drifting ... on a closed loop at 0.15 lobe lengths per second" */
  drift: 0.15,
  /** a small turn at rest, so a node plane between the nuclei reads as a plane, as S19 draws it (design r1) */
  restYaw: VIEW.yaw,
  /** "Camera: axis across the screen, tipped 20°"; full version "starts tipped 30°" */
  tip: VIEW.tip,
  tipFull: 30,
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
  /** "a static soft floor shadow (an ellipse 70% of the canvas width, ink at .16)" */
  floor: 0.16,
  /** "a bonding MO's overlap swells to 1.15"; "an antibonding MO's facing lobes pull back 6%" */
  swell: 1.15,
  pullBack: 0.06,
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

type Piece = { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; lobe: Lobe; sign: THREE.Sprite; signMat: THREE.SpriteMaterial; mark: [number, number] }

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

  const camera = new THREE.PerspectiveCamera(30, 1.5, 0.1, 50)
  const glow = glowTexture()
  const signTex = { 1: signTexture(1), [-1]: signTexture(-1) } as Record<1 | -1, THREE.Texture>

  // the floor shadow does not turn with the model
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.8), new THREE.MeshBasicMaterial({ map: glow, color: color.ink, transparent: true, opacity: LOOK.floor, depthWrite: false }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.78
  scene.add(floor)

  const model = new THREE.Group()
  scene.add(model)

  let level: LevelId | null = null
  let aos: Piece[] = []
  let mos: Piece[] = []
  let nuclei: THREE.Mesh[] = []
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

  let frames = 0
  let raf = 0
  let lastFrame = 0
  let lost = false
  /** False once the card closes: drag, zoom and draw do nothing until the next play (code finding 2). */
  let active = false
  /** The camera distance that fits the combine's start pose and its finished MO at the rest turn, measured by
   *  projecting the posed model (design r1: the first frame and the predict frame fit the canvas); A eases between. */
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
    const signMat = new THREE.SpriteMaterial({ map: signTex[l.sign], transparent: true, depthWrite: false })
    const sign = new THREE.Sprite(signMat)
    const m = markOf(l, 0)
    sign.position.set(m.at[0], m.at[1], 0)
    sign.scale.set(m.size, m.size, 1)
    sign.renderOrder = 100 + order
    model.add(mesh, sign)
    return { mesh, mat, lobe: l, sign, signMat, mark: m.at }
  }

  /** Builds the level's model: the AOs, the MO, nuclei, axis, node planes and electron dots. */
  function show(id: LevelId, o: ShowOpts) {
    clearModel()
    level = id
    shown = o
    const s = SHAPES[id]
    aos = s.aos.map((l, i) => piece(l, i))
    mos = s.mo.map((l, i) => piece(l, 10 + i))
    const nucGeo = new THREE.SphereGeometry(LOOK.nucleus, 20, 14)
    for (const x of [-NUCLEUS_X, NUCLEUS_X]) {
      const m = new THREE.Mesh(nucGeo.clone(), new THREE.MeshStandardMaterial({ color: color.ink, roughness: 0.4 }))
      m.position.set(x, 0, 0)
      model.add(m)
      nuclei.push(m)
    }
    nucGeo.dispose()
    const reach = NUCLEUS_X * (1 + LOOK.axisPast) + LOOK.axisPast * NUCLEUS_X
    axisMat = new THREE.LineBasicMaterial({ color: color.ink2, transparent: true, opacity: LOOK.axisOpacity })
    model.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-reach, 0, 0), new THREE.Vector3(reach, 0, 0)]), axisMat))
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
  }

  // ------------------------------------------------------------------ the pose at a time

  function pose(t: number, now: number) {
    if (!level) return
    const s = SHAPES[level]
    const c = combine
    const b = c?.b
    // progress of each stage; with no combine, the finished MO
    const pA = c && b ? move(clamp01(t / b.B)) : 1
    const rawB = c && b ? clamp01((t - b.B) / (b.C - b.B)) : 1
    const pB = ease(rawB)
    const pC = c && b ? clamp01((t - b.C) / (b.D - b.C)) : 1
    const start = c?.full ? START.full : START.short
    const sep = start * (1 - pA)
    // the camera eases from the start pose's framing to the MO's over A
    pAnow = c ? pA : 1
    for (const n of nuclei) n.position.x = Math.sign(n.position.x || 1) * (NUCLEUS_X + sep)
    // one mark per lobe across B: each atom's mark holds until the MO's mark starts, then the two cross over a short
    // overlap in the middle of B, so no frame has no mark and none has two (design r2)
    const aoSign = 1 - clamp01((rawB - 0.45) / 0.1)
    const moSign = clamp01((rawB - 0.45) / 0.1)
    for (const p of aos) {
      const side = p.lobe.atom === 'left' ? -1 : 1
      p.mesh.position.x = p.lobe.x + side * sep
      p.sign.position.set(p.mark[0] + side * sep, p.mark[1], 0)
      const op = LOOK.lobeOpacity * (1 - pB)
      p.mat.opacity = op
      p.signMat.opacity = aoSign
      p.mesh.visible = op > 0.001
      p.sign.visible = aoSign > 0.001
    }
    const peak = s.bonding ? (c?.full ? LOOK.swell : 1.04) : 1
    // B: the MO grows in (a bonding overlap swells); C: it settles on spring. An antibonding pair starts pulled in
    // toward the node and pulls back to its place on spring across C (§8.5)
    const grow = pB < 1 ? 0.8 + (peak - 0.8) * pB : peak + (1 - peak) * spring(pC)
    const pull = s.bonding ? 1 : pB < 1 ? 1 - LOOK.pullBack : 1 - LOOK.pullBack * (1 - spring(pC))
    for (const p of mos) {
      p.mesh.scale.setScalar(grow)
      p.mesh.position.set(p.lobe.x * pull, p.lobe.y, 0)
      p.sign.position.set(p.mark[0] * pull, p.mark[1], 0)
      p.mat.opacity = LOOK.lobeOpacity * pB
      p.signMat.opacity = moSign
      p.mesh.visible = pB > 0.001
      p.sign.visible = moSign > 0.001
    }
    // the node plane: C of the short; 800 to 1100 ms of the full
    const nodeIn = !c || !b ? 1 : c.full ? clamp01((t - nodeFrom) / (nodeTo - nodeFrom)) : pC
    for (const n of nodes) {
      ;(n.mats[0] as THREE.MeshBasicMaterial).opacity = LOOK.nodeOpacity * ease(nodeIn)
      ;(n.mats[1] as THREE.LineBasicMaterial).opacity = LOOK.nodeEdge * ease(nodeIn)
      n.group.visible = nodeIn > 0.001
    }
    // the dots fade in during C and drift once it ends (not in Lite or Still, never during a prediction)
    const dotsIn = ease(pC)
    const driftOn = opts.tier === 'full' && !shown.frozen
    for (const d of dots) {
      const rest = dotSpot(level, d.i, d.n, DOT_REST)
      // 0.15 lobe lengths per second along the loop
      const a = driftOn ? DOT_REST + ((now / 1000) * LOOK.drift * rest.lobe.len) / rest.loop.rad : DOT_REST
      const spot = dotSpot(level, d.i, d.n, a)
      d.group.position.set(spot.at[0] * pull, spot.at[1], 0.06 * Math.sin(a * 2))
      d.mat.opacity = dotsIn
      d.rim.opacity = dotsIn
      d.halo.opacity = LOOK.halo * dotsIn
      d.group.visible = dotsIn > 0.001
    }
    tip = c?.full && b ? LOOK.tipFull + (LOOK.tip - LOOK.tipFull) * move(clamp01(t / b.C)) : LOOK.tip
  }
  let nodeFrom = 0
  let nodeTo = 0

  /** The distance at which the model as posed now, at the rest view, sits in the canvas the way the poster does
   *  (shapes.ts posterFit): inside 88% of the width and of the top half, with the tag band free under it (design r2). */
  function need(): number {
    const half = Math.tan(rad(camera.fov / 2))
    let d = Math.max(0.92 / half, 1.15 / (half * camera.aspect))
    model.rotation.set(0, rad(LOOK.restYaw), 0)
    const room = { x: VIEW.fill, top: 1 - 2 * VIEW.edge, bottom: 1 - 2 * (VIEW.edge + TAG_BAND / Math.max(1, height)) }
    for (let k = 0; k < 6; k++) {
      camera.position.set(0, d * Math.sin(rad(tip)), d * Math.cos(rad(tip)))
      camera.lookAt(0, 0, 0)
      camera.updateMatrixWorld()
      model.updateMatrixWorld(true)
      const box = boxOfModel()
      if (box.isEmpty()) break
      let r = 0
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) {
            const v = new THREE.Vector3(x, y, z).project(camera)
            r = Math.max(r, Math.abs(v.x) / room.x, v.y / room.top, -v.y / Math.max(0.2, room.bottom))
          }
      if (Math.abs(r - 1) < 0.01) break
      d *= r
    }
    return d
  }

  /** The visible lobes and node planes, in world space. */
  function boxOfModel(): THREE.Box3 {
    const box = new THREE.Box3()
    for (const p of [...aos, ...mos]) if (p.mesh.visible) box.expandByObject(p.mesh)
    for (const n of nodes) if (n.group.visible) box.expandByObject(n.group)
    return box
  }

  /** Marks never under 10 px on screen at the finished framing; a lobe too small for that has its mark outside its tip. */
  function sizeMarks() {
    const worldPerPx = (2 * distEnd * Math.tan(rad(camera.fov / 2))) / Math.max(1, height)
    const min = MARK_MIN * worldPerPx
    for (const p of [...aos, ...mos]) {
      const m = markOf(p.lobe, min)
      p.mark = m.at
      p.sign.scale.set(m.size, m.size, 1)
    }
  }

  function place() {
    const d = (distStart + (distEnd - distStart) * pAnow) / zoom
    camera.position.set(0, d * Math.sin(rad(tip)), d * Math.cos(rad(tip)))
    camera.lookAt(0, 0, 0)
    model.rotation.set(rad(tilt), rad(yaw), 0)
  }

  // ------------------------------------------------------------------ the loop

  /** Something moves: a drag or its glide, the combine, or in Full the drift and the slow turn (which waits 2.5 s). */
  function moving(): boolean {
    if (dragging || glide !== 0) return true
    if (combine && !combineDone && !held) return true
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
      if (combine.t0 === Infinity) combine.t0 = now
      t = held ? 0 : Math.max(0, now - combine.t0)
      if (!held && t >= combine.b.end && !combineDone) {
        combineDone = true
        turnSince = Math.max(turnSince, now)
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
    renderer.render(scene, camera)
    frames++
    onFrame?.()
    if (frames === 1 || firstPending) {
      firstPending = false
      onFirstFrame?.()
    }
    if (moving()) schedule()
    else lastFrame = 0
  }
  ;(frame as unknown as { censusTag: string }).censusTag = 'three'
  let firstPending = false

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
    show,
    /** Plays the combine (`short` on open, `full` from "Play again"), or shows its first frame frozen (`first`, predict
     *  mode) or its end (`end`, Still). `node` is the full version's node window. Calls `first` after the frame drawn. */
    play(version: 'short' | 'full' | 'first' | 'end', b: BeatTable, node: { from: number; to: number }, first?: () => void) {
      stop()
      active = true
      nodeFrom = node.from
      nodeTo = node.to
      onFirstFrame = first ?? null
      firstPending = !!first
      const now = performance.now()
      lastTouch = 0
      turnSince = now
      held = version === 'first'
      // the camera distance for the start pose and the finished MO (pose() at t = 0 and at the end)
      combine = version === 'end' ? null : { t0: now, b, full: version !== 'short' }
      if (combine) {
        pose(0, now)
        distStart = need()
      }
      const saved = combine
      combine = null
      pose(Infinity, now)
      distEnd = need()
      distStart = saved ? Math.max(distStart, distEnd) : distEnd
      combine = saved
      sizeMarks()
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
      camera.aspect = width / height
      // the model's center sits half the tag band above the canvas's middle, so the tag band under it costs the model
      // no size (shapes.ts posterFit puts the poster's origin at the same spot; design r2)
      camera.setViewOffset(width, height, 0, TAG_BAND / 2, width, height)
      camera.updateProjectionMatrix()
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
      if (still) glide = 0
      schedule()
    },
    /** Zoom by a factor, held to 0.7 to 1.6. */
    zoomBy(k: number) {
      if (!active) return
      zoom = Math.max(LOOK.zoomMin, Math.min(LOOK.zoomMax, zoom * k))
      lastTouch = performance.now()
      schedule()
    },
    /** Each nucleus on the canvas in px, for the element tags. */
    nucleiOnCanvas(): { x: number; y: number }[] {
      return nuclei.map((n) => {
        const v = n.getWorldPosition(new THREE.Vector3()).project(camera)
        return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height }
      })
    },
    /** The lowest point of the visible model on the canvas, in px: the element tags sit under it (design r1). */
    belowOnCanvas(): number {
      const box = boxOfModel()
      if (box.isEmpty()) return height * 0.7
      let y = 0
      for (const x of [box.min.x, box.max.x])
        for (const yy of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) {
            const v = new THREE.Vector3(x, yy, z).project(camera)
            y = Math.max(y, ((1 - v.y) / 2) * height)
          }
      return y
    },
    /** A press during the combine finishes it in this frame (DS §5.1 skip; design r2). True when there was one. */
    skip(): boolean {
      if (!combine || combineDone || held || !active) return false
      combine.t0 = performance.now() - combine.b.end
      schedule()
      return true
    },
    /** When the running combine's beat A started (page clock), or null: for the evidence strips. */
    get startedAt(): number | null {
      return combine && Number.isFinite(combine.t0) ? combine.t0 : null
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
      signTex[1].dispose()
      signTex[-1].dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

/** A + or − mark as a sprite texture, in phasePlusDeep or phaseMinusDeep, drawn as strokes (§8.4: no badge, ring or
 *  circle behind it, so a sign never reads as a charge). */
function signTexture(sign: 1 | -1): THREE.Texture {
  const c = document.createElement('canvas')
  // drawn at 128 px whatever the pixel ratio, with a mark 14/64 of the sprite over a 22/64 paper halo, so the + stays
  // a clear cross in Lite's pixel ratio 1 too (design r2)
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.lineCap = 'round'
  const mark = () => {
    g.beginPath()
    g.moveTo(26, 64)
    g.lineTo(102, 64)
    if (sign === 1) {
      g.moveTo(64, 26)
      g.lineTo(64, 102)
    }
  }
  // a paper halo under the mark keeps it readable on the lobe (phasePlusDeep on phasePlus is 1.20:1 with the D-0048 colors)
  g.strokeStyle = color.paper
  g.lineWidth = 44
  mark()
  g.stroke()
  g.strokeStyle = sign === 1 ? color.phasePlusDeep : color.phaseMinusDeep
  g.lineWidth = 28
  mark()
  g.stroke()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
