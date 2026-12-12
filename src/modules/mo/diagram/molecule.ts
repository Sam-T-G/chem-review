// The molecule on the board (MO rethink R3; DIRECTION.md §3.1 Atoms, §3.3 "A top band", §4 M2, M3, M6; SEAMS.md).
// The two faced atoms stand at the tops of their AO columns (layer.ts draws them as `.mo-tag.mo-atomtag`). This file
// moves them: once the state says the bond formed (model.ts moleculeOf) they stand together in the board's top band
// with their bond sticks, and H7's magnet stands beside them (Sam's answers 2026-12-09: payoffs "On the board
// (Recommended)"). The films that take them there follow the shot the panel plays (H-BOND, H3.forms, H6.order, then
// H7.magnet), read through the director's stamp and beat table, never typed here. Where the root says the camera
// is in the atom view (R2's `data-mo-camera`), the atoms stand on the floor's middle, drop in (M2) and ride up to
// their columns while the pivot plays (M3, `data-mo-pivot`), and the diagram draws in from 70% of the pivot (M4).
// With no camera attribute on the root nothing here moves before a bond, so the board is as it was. Every move is
// a transform or an opacity; the end of every film is the pose `sync` writes from the state.
import { sparkCount, type createSparks } from '../../../kit/sparks-dom'
import type { Tier } from '../../../kit/motion'
import type { ShotStamp } from '../../../kit/shot'
import { motion } from '../../../theme/tokens'
import type { State } from '../actions'
import type { PartCtx } from '../plug'
import { ms } from '../timing'
import { sticksFor } from './pairview'
import { springFrames } from './glyphs'
import type { MoLayout } from './layout'
import { moleculeOf, type Molecule } from './model'

const T = motion.t
const EASE = motion.ease

/** The molecule's geometry, in units of the atom's size d: centers 1.74 d apart (the mock's 80 px for a 46 px atom,
 *  docs/mo-rethink/mock/mock.src.html payScreen), sticks 0.13 d thick and 0.11 d apart (the pair view's 6 and 5 at 44,
 *  pairview.ts PAIR_LOOK), running 10 px into the atoms; the magnet 12 px past the right atom, 0.8 d tall. The
 *  floor pose of the atom view: the atoms 2.4 d apart on the floor's middle at 1.9 times their column size (the
 *  mock's ride from scale 1.9), the drop starting 120 px above. Choices (R3) where the mock gives none. */
export const MOL = { gap: 1.74, stick: 0.13, stickGap: 0.11, stickIn: 10, magGap: 12, mag: 0.8, floorGap: 2.4, floorScale: 1.9, dropFrom: 120 } as const

/** The shots whose board half is the bond film (DIRECTION.md §4 M6: H-BOND and H3.forms; H6.order, an ion's bond
 *  change, uses the same staging). */
const BOND_SHOTS = ['H-BOND', 'H3.forms', 'H6.order'] as const
/** How long a new bond waits for its shot's stamp before it takes its end pose (the panel starts H-BOND in the same
 *  task; foundations starts H3.forms after verdictDelay; the magnet's shot follows G5.2's commit). */
const waitForShot = () => ms('verdictDelay') + T.enter + T.quick

type Opts = {
  stage: () => HTMLElement | null
  layout: () => MoLayout | null
  tier: () => Tier
  sparks: ReturnType<typeof createSparks>
  /** The board's draw-in (M4), from the board's own playSwap. */
  drawIn: () => void
  /** The board's film counter, so `busy()` holds while a film runs. */
  film: (delta: 1 | -1) => void
}

export type MoleculeApi = {
  /** After each draw: the pose from the state, unless a film owns the atoms. */
  sync: (s: State) => void
  stop: () => void
}

type Pose = { left: { x: number; y: number }; right: { x: number; y: number } }

export function createMolecule(ctx: PartCtx, o: Opts): MoleculeApi {
  const root = ctx.root
  const still = () => o.tier() === 'still'
  let last: { key: string | null; mol: Molecule } = { key: null, mol: APART }
  /** A film or a wait that owns the atoms now; `nodes` are the atom elements it moves. */
  let running: { cancel: () => void; settle: () => void; nodes: readonly HTMLElement[]; camera: boolean } | null = null
  let waitRaf = 0
  let floorFor: string | null = null
  let atomView = false

  const atomsOf = (): HTMLElement[] => [...(o.stage()?.querySelectorAll<HTMLElement>('.mo-atomtag') ?? [])]
  const boxOf = (e: HTMLElement) => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top), d: parseFloat(e.style.width) })
  const homeOf = (e: HTMLElement) => {
    const b = boxOf(e)
    return { x: b.x + b.d / 2, y: b.y + b.d / 2 }
  }

  /** Where the two atoms' centers stand once bonded: the top band's middle, a bond apart (DIRECTION §3.3). */
  function bandPose(l: MoLayout, d: number): Pose {
    const half = (MOL.gap * d) / 2
    // a fitted floor's band is a pitch tall; a phone's is the room over the top level's arrows, where the atoms sit
    // on its bottom when it is shorter than an atom
    const y = l.band.h >= d + 4 ? l.band.y + l.band.h / 2 : l.band.y + l.band.h - d / 2 - 2
    return { left: { x: l.center - half, y }, right: { x: l.center + half, y } }
  }
  /** The atom view's pose: on the floor's middle (the view's middle), apart, bigger. */
  function floorPose(l: MoLayout, d: number): Pose {
    const half = (MOL.floorGap * d * MOL.floorScale) / 2
    const y = l.view.height / 2
    return { left: { x: l.center - half, y }, right: { x: l.center + half, y } }
  }
  const shift = (e: HTMLElement, to: { x: number; y: number }, scale = 1, dx = 0) => {
    const h = homeOf(e)
    return `translate(${r2(to.x - h.x + dx)}px, ${r2(to.y - h.y)}px)${scale !== 1 ? ` scale(${scale})` : ''}`
  }

  // ---- the molecule's own parts: the sticks and the magnet, in one box in the layer over the SVG
  function partsEl(): HTMLElement | null {
    const layer = o.stage()?.querySelector<HTMLElement>('.mo-layer')
    if (!layer) return null
    let el = layer.querySelector<HTMLElement>(':scope > .mo-mol')
    if (!el) {
      el = document.createElement('span')
      el.className = 'mo-mol'
      el.setAttribute('aria-hidden', 'true')
      layer.prepend(el)
    }
    return el
  }
  function drawParts(l: MoLayout, d: number, mol: Molecule, sticksOn: boolean, magOn: boolean): { sticks: HTMLElement[]; mag: HTMLElement | null } {
    const el = partsEl()
    if (!el) return { sticks: [], mag: null }
    const p = bandPose(l, d)
    const { whole, half } = sticksFor(mol.bondOrder)
    const n = mol.bonded ? whole + (half ? 1 : 0) : 0
    const th = Math.max(4, Math.round(MOL.stick * d))
    const gap = Math.max(3, Math.round(MOL.stickGap * d))
    const w = p.right.x - p.left.x - d + 2 * MOL.stickIn
    const top = p.left.y - (n * th + (n - 1) * gap) / 2
    const lean = mol.magnet === 'paramagnetic' ? motion.px.leanMagnet : 0
    const magH = MOL.mag * d
    const magX = p.right.x + d / 2 + MOL.magGap
    el.innerHTML =
      Array.from({ length: n }, (_, i) => `<i class="mo-mol-stick${half && i === n - 1 ? ' is-half' : ''}" style="left:${r2(l.center - w / 2 + lean)}px;top:${r2(top + i * (th + gap))}px;width:${r2(w)}px;height:${th}px"></i>`).join('') +
      (mol.magnet ? `<span class="mo-mol-mag" data-mag="${mol.magnet}" style="left:${r2(magX)}px;top:${r2(p.left.y - magH / 2)}px;width:${r2(magH * 0.94)}px;height:${r2(magH)}px">${MAGNET}</span>` : '')
    const sticks = [...el.querySelectorAll<HTMLElement>('.mo-mol-stick')]
    for (const s of sticks) s.style.opacity = sticksOn ? '' : '0'
    const mag = el.querySelector<HTMLElement>('.mo-mol-mag')
    if (mag) mag.style.opacity = magOn ? '' : '0'
    el.dataset.state = mol.bonded ? 'bonded' : 'apart'
    return { sticks, mag }
  }

  /** The state's pose, written at once: bonded in the top band (with the magnet's lean), or home at the columns
   *  (on the floor's middle while the camera is in the atom view). */
  function pose(mol: Molecule) {
    const l = o.layout()
    const atoms = atomsOf()
    if (!l || atoms.length !== 2) {
      partsEl()?.replaceChildren()
      return
    }
    const d = boxOf(atoms[0]!).d
    drawParts(l, d, mol, true, true)
    const lean = mol.magnet === 'paramagnetic' ? motion.px.leanMagnet : 0
    const p = mol.bonded ? bandPose(l, d) : atomView ? floorPose(l, d) : null
    atoms.forEach((a, i) => {
      a.classList.toggle('is-bonded', mol.bonded)
      a.style.transform = p ? shift(a, i === 0 ? p.left : p.right, !mol.bonded && atomView ? MOL.floorScale : 1, lean) : ''
    })
    o.stage()?.classList.toggle('is-atomview', atomView && !mol.bonded)
  }

  // ---- films

  /** One animation the film owns; Still never gets here. */
  const anims: Animation[] = []
  const run = (el: Element, kf: Keyframe[], opts: KeyframeAnimationOptions) => {
    const a = el.animate(kf, { fill: 'both', ...opts })
    anims.push(a)
    return a
  }
  function own(nodes: HTMLElement[], end: () => void, total: number, camera = false) {
    o.film(1)
    let done = false
    const finish = (apply: boolean) => {
      if (done) return
      done = true
      window.clearTimeout(timer)
      for (const a of anims.splice(0)) a.cancel()
      running = null
      o.film(-1)
      if (apply) end()
    }
    const timer = window.setTimeout(() => finish(true), Math.max(0, total) + 30)
    running = { cancel: () => finish(false), settle: () => finish(true), nodes, camera }
    return finish
  }

  /** M6, the board half (DIRECTION.md §4 M6, SEAMS.md): A the atoms lean px.leanBond toward each other; B they ride
   *  from their columns to the top band's middle (B to B + 400 on ease.move, or less where the row's sticks start
   *  sooner); the sticks grow from their centers, 220 ms each (timing grow), 70 ms apart (bondStickStep), ending at
   *  C; C both hop and the sparks fly. A short plays B and C only. The beats are the row's, from the director. */
  function bondFilm(st: ShotStamp, mol: Molecule) {
    const l = o.layout()
    const atoms = atomsOf()
    const pick = { play: st.name.split('.')[0]!, part: st.name.includes('.') ? st.name.split('.')[1]! : null, version: st.version, cuts: st.cuts }
    const n = sticksFor(mol.bondOrder).whole + (sticksFor(mol.bondOrder).half ? 1 : 0)
    const b = ctx.shots.beats(pick, st.name === 'H-BOND' && st.version === 'full' ? String(Math.min(3, Math.ceil(mol.bondOrder))) : undefined)
    if (!l || atoms.length !== 2 || !b) return pose(mol)
    const d = boxOf(atoms[0]!).d
    const at = performance.now() - st.startedAt
    const t = (beat: number) => Math.max(0, beat - at)
    const grow = ms('grow')
    const step = ms('bondStickStep')
    const sticksFrom = Math.max(b.B, b.C - (grow + step * (n - 1)))
    const rideFrom = sticksFrom - b.B >= T.quick || st.version === 'short' ? b.B : b.A
    const rideTo = Math.min(rideFrom + T.enter, sticksFrom)
    const p = bandPose(l, d)
    const { sticks } = drawParts(l, d, { ...mol, magnet: '' }, true, false)
    const finish = own(atoms, () => pose(mol), t(b.D))
    const lean = motion.px.leanBond
    atoms.forEach((a, i) => {
      a.classList.add('is-bonded')
      const sign = i === 0 ? 1 : -1
      const home = 'translate(0px, 0px)'
      const leaned = `translate(${sign * lean}px, 0px)`
      const to = shift(a, i === 0 ? p.left : p.right)
      const frames: Keyframe[] = st.version === 'full' && rideFrom > b.A ? [{ transform: home }, { transform: leaned }] : [{ transform: home }, { transform: home }]
      // later animations win while they run: the lean holds from A, the ride from its start on, the hop only during C
      run(a, frames, { duration: Math.max(1, rideFrom - b.A), delay: t(b.A), easing: EASE.ease, fill: 'both' })
      run(a, [{ transform: rideFrom > b.A && st.version === 'full' ? leaned : home }, { transform: to }], { duration: Math.max(1, rideTo - rideFrom), delay: t(rideFrom), easing: EASE.move, fill: 'forwards' })
      // C: the hop (px.hop on the spring), 90 ms apart as the pair view's hop (st.cheer)
      run(a, [{ transform: to }, { transform: `${to} translateY(${-motion.px.hop}px)`, offset: 0.4 }, { transform: to }], { duration: T.pop, delay: t(b.C) + i * motion.st.cheer, easing: EASE.spring, fill: 'none' })
    })
    sticks.forEach((s, i) => {
      s.style.opacity = ''
      run(s, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: grow, delay: t(sticksFrom + i * step), easing: EASE.ease })
    })
    window.setTimeout(() => {
      if (running?.nodes !== atoms) return
      burst(p, st)
    }, t(b.C))
    void finish
  }

  /** H7's magnet on the board (board-and-sim.md §9.2, as the head plays it in ui/panel.ts): from G5.2's payoff +
   *  magnetAfter, B the magnet slides in 24 px with its opacity on ease; C paramagnetic: the molecule leans
   *  px.leanMagnet toward it on the soft spring and the field arcs come in over t.fade; diamagnetic: it settles to
   *  0.45. */
  function magnetFilm(st: ShotStamp, mol: Molecule) {
    const l = o.layout()
    const atoms = atomsOf()
    const b = ctx.shots.beats({ play: 'H7', part: 'magnet', version: st.version, cuts: st.cuts })
    if (!l || atoms.length !== 2 || !b) return pose(mol)
    const d = boxOf(atoms[0]!).d
    const at = performance.now() - st.startedAt
    const wait = ms('magnetAfter')
    const B = Math.max(0, wait + b.B - at)
    const C = Math.max(0, wait + b.C - at)
    const para = mol.magnet === 'paramagnetic'
    // the end pose first (the magnet and the lean are the state's), then each part runs in from its start
    pose(mol)
    const { mag, sticks } = { mag: partsEl()?.querySelector<HTMLElement>('.mo-mol-mag') ?? null, sticks: [...(partsEl()?.querySelectorAll<HTMLElement>('.mo-mol-stick') ?? [])] }
    if (!mag) return
    const lean = springFrames(motion.spring.soft)
    const finish = own(atoms, () => pose(mol), C + Math.max(lean.ms, T.fade))
    run(mag, [{ transform: 'translateX(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: Math.max(1, b.C - b.B), delay: B, easing: EASE.ease })
    if (para) {
      const p = bandPose(l, d)
      atoms.forEach((a, i) => {
        const to = (k: number) => shift(a, i === 0 ? p.left : p.right, 1, motion.px.leanMagnet * k)
        run(a, lean.frames.map((f) => ({ offset: f.offset, transform: to(f.p) })), { duration: lean.ms, delay: C })
      })
      for (const s of sticks) run(s, lean.frames.map((f) => ({ offset: f.offset, transform: `translateX(${r2(motion.px.leanMagnet * (f.p - 1))}px)` })), { duration: lean.ms, delay: C })
      const arcs = mag.querySelector('.mo-mol-arcs')
      if (arcs) run(arcs, [{ opacity: 0 }, { opacity: 0.6 }], { duration: T.fade, delay: C, easing: EASE.ease })
    } else run(mag, [{ opacity: 1 }, { opacity: 0.45 }], { duration: T.fade, delay: C, easing: EASE.ease, fill: 'forwards' })
    void finish
  }

  function burst(p: Pose, st: ShotStamp) {
    const stage = o.stage()
    if (!stage || still()) return
    const r = stage.getBoundingClientRect()
    const fx = ctx.fx.getBoundingClientRect()
    const k = stage.offsetWidth > 0 ? r.width / stage.offsetWidth : 1
    const x = r.left + ((p.left.x + p.right.x) / 2) * k - fx.left
    const y = r.top + p.left.y * k - fx.top
    // 6 sparks (DIRECTION §4 M6), halved by Lite's cuts (DS §6.3)
    o.sparks.burst(x, y, sparkCount(6, st.cuts === 'lite' ? 'lite' : o.tier()))
  }

  /** A new bond or magnet: hold the atoms where they were until the panel's shot shows on the director, then play
   *  its board half; a shot that does not come (Still's end frame, a handed-over answer) gives the end pose. */
  function waitFor(names: readonly string[], since: number, mol: Molecule, play: (st: ShotStamp, mol: Molecule) => void) {
    cancelAnimationFrame(waitRaf)
    const look = () => {
      waitRaf = 0
      const st = ctx.shots.stamp()
      const fresh = st && names.includes(st.name) && st.startedAt >= since - 100
      if (fresh && st.version !== 'end' && !st.done && !still()) {
        running?.cancel()
        play(st, mol)
        return
      }
      if (fresh || performance.now() - since > waitForShot() || still()) {
        pose(mol)
        return
      }
      waitRaf = requestAnimationFrame(look)
    }
    look()
  }

  // ---- the camera (SEAMS.md): R2 writes data-mo-camera and data-mo-pivot on the root; nothing here runs without them

  function cameraChanged() {
    const cam = root.dataset.moCamera
    const pivot = root.dataset.moPivot === 'on'
    const l = o.layout()
    const atoms = atomsOf()
    const s = ctx.store.getState()
    const mol = molOf(s)
    if (cam === undefined) {
      if (atomView) {
        atomView = false
        pose(mol)
      }
      return
    }
    // a bond or magnet film owns the atoms until its end, which poses them from the state
    if (running && !running.camera) {
      atomView = cam === 'atom'
      return
    }
    if (cam === 'atom' && !atomView) {
      atomView = true
      running?.cancel()
      pose(mol)
      // M2: a new molecule's atoms drop onto the floor and squash (spring.bouncy, st.cheer apart)
      if (l && atoms.length === 2 && !mol.bonded && floorFor !== s.species && !still()) {
        floorFor = s.species
        const sp = springFrames(motion.spring.bouncy)
        const finish = own(atoms, () => pose(molNow()), sp.ms + motion.st.cheer, true)
        atoms.forEach((a, i) => {
          const end = a.style.transform
          run(a, sp.frames.map((f) => ({ offset: f.offset, transform: `${end} translateY(${r2(-MOL.dropFrom * (1 - f.p))}px) scale(${r2(1 + 0.18 * Math.max(0, f.p - 1) * 4)}, ${r2(1 - 0.18 * Math.max(0, f.p - 1) * 4)})` })), { duration: sp.ms, delay: i * motion.st.cheer })
        })
        void finish
      }
      return
    }
    if (cam === 'diagram' && atomView) {
      atomView = false
      const from = atoms.map((a) => a.style.transform)
      running?.cancel()
      pose(mol)
      if (!pivot || still() || !l || atoms.length !== 2 || mol.bonded) return
      // M3: the atoms ride from the floor to their columns on the pivot's clock, st.fly apart; M4 from 70% of it
      const stage = o.stage()
      stage?.classList.add('is-atomview')
      const finish = own(atoms, () => {
        stage?.classList.remove('is-atomview')
        pose(molNow())
      }, T.pivot + motion.st.fly, true)
      atoms.forEach((a, i) => run(a, [{ transform: from[i] || 'none' }, { transform: 'none' }], { duration: T.pivot - motion.st.fly, delay: i * motion.st.fly, easing: EASE.move }))
      window.setTimeout(() => {
        if (running?.nodes !== atoms) return
        stage?.classList.remove('is-atomview')
        o.drawIn()
      }, Math.round(T.pivot * 0.7))
      void finish
    }
  }
  const watch = new MutationObserver(cameraChanged)
  watch.observe(root, { attributes: true, attributeFilter: ['data-mo-camera', 'data-mo-pivot'] })

  /** The molecule this board shows. A phone keeps every pitch row of DS §6.1 (DIRECTION.md §3.3), so its board has
   *  no top band to hold the molecule: there the payoff stays where it plays today, and the atoms stay home. */
  const molOf = (s: State): Molecule => (o.layout()?.fitted ? moleculeOf(s) : APART)
  /** The molecule of the state now (a camera film ends on it, not on the state it started from). */
  const molNow = () => molOf(ctx.store.getState())
  function sync(s: State) {
    const mol = molOf(s)
    const key = s.species
    const was = last
    last = { key, mol }
    if (root.dataset.moCamera !== undefined && root.dataset.moCamera === 'atom') atomView = true
    // a film that lost its atoms (the layer was drawn again) gives way to the state
    if (running && running.nodes.some((n) => !n.isConnected)) running.cancel()
    // a camera film (the drop, the ride to the columns) gives way when the bond or the magnet arrives during it, so
    // the bond's film follows its shot (R2 merge: H-BOND committed while the species-open pivot still played)
    if (running?.camera && (mol.bonded !== was.mol.bonded || mol.magnet !== was.mol.magnet)) running.settle()
    if (running) return
    const same = was.key === key && key !== null
    if (same && !was.mol.bonded && mol.bonded && !still()) {
      pose(APART)
      waitFor(BOND_SHOTS, performance.now(), mol, bondFilm)
      return
    }
    if (same && mol.bonded && !was.mol.magnet && mol.magnet && !still()) {
      pose({ ...mol, magnet: '' })
      waitFor(['H7.magnet'], performance.now(), mol, magnetFilm)
      return
    }
    // a wait still looking for its shot keeps the atoms where they are
    if (waitRaf && same && mol.bonded === was.mol.bonded && mol.magnet === was.mol.magnet) return
    pose(mol)
  }

  return {
    sync,
    stop: () => {
      watch.disconnect()
      cancelAnimationFrame(waitRaf)
      running?.cancel()
    },
  }
}

const r2 = (n: number) => Math.round(n * 100) / 100
const APART: Molecule = { bonded: false, bondOrder: 0, magnet: '' }

/** H7's magnet as the board draws it: a grape horseshoe with paper tips and the field arcs (DS §3 Magnet, the head's
 *  drawing in ui/panel.ts), colored by mo.css R3. */
const MAGNET = `<svg class="mo-mol-arcs" viewBox="0 0 16 32"><path d="M14 9q-6 7 0 14M10 6q-8 10 0 20M6 3q-10 13 0 26"/></svg><svg class="mo-mol-u" viewBox="0 0 30 32"><path class="mo-mol-lip" d="M28 4H16a12 12 0 0 0 0 24h12" transform="translate(0 2)"/><path class="mo-mol-body" d="M28 4H16a12 12 0 0 0 0 24h12"/><rect class="mo-mol-tip" x="23" y="1" width="6.5" height="6" rx="1.5"/><rect class="mo-mol-tip" x="23" y="25" width="6.5" height="6" rx="1.5"/></svg>`
