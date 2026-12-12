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
  // R3 fix (order-independent handover, lead round 4): the inline style is always the state's pose (`pose`, written on
  // every store change and every camera change), and a film is only a set of animations laid over it that end on that
  // same pose. So whatever frame the bond, the magnet or a camera change lands on, the atoms come to rest where
  // moleculeOf(state) and the camera put them, and a redraw changes nothing (M-0035).
  let last: { key: string | null; mol: Molecule } = { key: null, mol: APART }
  /** The animations of the film running now, by kind; a new film of a kind takes over from any older one. */
  const films = new Map<'camera' | 'bond' | 'magnet' | 'hold', Animation[]>()
  let waitRaf = 0
  let floorFor: string | null = null
  /** The M3 ride keeps the diagram hidden until 70% of the pivot (M4 draws it in then). */
  let hideTimer = 0

  const atomsOf = (): HTMLElement[] => [...(o.stage()?.querySelectorAll<HTMLElement>('.mo-atomtag') ?? [])]
  const boxOf = (e: HTMLElement) => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top), d: parseFloat(e.style.width) })
  const homeOf = (e: HTMLElement) => {
    const b = boxOf(e)
    return { x: b.x + b.d / 2, y: b.y + b.d / 2 }
  }
  const atomView = () => root.dataset.moCamera === 'atom'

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
  const HOME = 'translate(0px, 0px)'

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
  /** The sticks and the magnet for a molecule, drawn only when they change, so a film running on them goes on. */
  function drawParts(l: MoLayout, d: number, mol: Molecule): { sticks: HTMLElement[]; mag: HTMLElement | null } {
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
    const html =
      Array.from({ length: n }, (_, i) => `<i class="mo-mol-stick${half && i === n - 1 ? ' is-half' : ''}" style="left:${r2(l.center - w / 2 + lean)}px;top:${r2(top + i * (th + gap))}px;width:${r2(w)}px;height:${th}px"></i>`).join('') +
      (mol.magnet ? `<span class="mo-mol-mag" data-mag="${mol.magnet}" style="left:${r2(magX)}px;top:${r2(p.left.y - magH / 2)}px;width:${r2(magH * 0.94)}px;height:${r2(magH)}px">${MAGNET}</span>` : '')
    if (el.dataset.html !== html) {
      el.innerHTML = html
      el.dataset.html = html
    }
    el.dataset.state = mol.bonded ? 'bonded' : 'apart'
    return { sticks: [...el.querySelectorAll<HTMLElement>('.mo-mol-stick')], mag: el.querySelector<HTMLElement>('.mo-mol-mag') }
  }

  /** The pose an atom rests in for a molecule and the camera: bonded in the top band (with the magnet's lean), on the
   *  floor's middle in the atom view, else home at its column (no transform). */
  function restOf(l: MoLayout, a: HTMLElement, i: number, mol: Molecule): string {
    const d = boxOf(a).d
    if (mol.bonded) {
      const p = bandPose(l, d)
      return shift(a, i === 0 ? p.left : p.right, 1, mol.magnet === 'paramagnetic' ? motion.px.leanMagnet : 0)
    }
    if (atomView()) {
      const p = floorPose(l, d)
      return shift(a, i === 0 ? p.left : p.right, MOL.floorScale)
    }
    return ''
  }

  /** The state's pose, written at once. Films never write the inline style; they only lay animations over it. */
  function pose(mol: Molecule) {
    const l = o.layout()
    const atoms = atomsOf()
    if (!l || atoms.length !== 2) {
      partsEl()?.replaceChildren()
      const el = partsEl()
      if (el) delete el.dataset.html
      return
    }
    drawParts(l, boxOf(atoms[0]!).d, mol)
    atoms.forEach((a, i) => {
      a.classList.toggle('is-bonded', mol.bonded)
      a.style.transform = restOf(l, a, i, mol)
    })
    o.stage()?.classList.toggle('is-atomview', !mol.bonded && (atomView() || hideTimer !== 0))
  }

  // ---- films: animations over the resting pose. Each film is one animation per element, its keyframes spanning
  // the whole film, so no two animations of one film fight over an element.

  /** The pose an element shows now (its running animation's frame included), as a transform for a first keyframe. */
  const shownOf = (e: HTMLElement) => {
    const t = getComputedStyle(e).transform
    return t && t !== 'none' ? t : HOME
  }
  function stopFilm(kind: 'camera' | 'bond' | 'magnet' | 'hold') {
    for (const a of films.get(kind) ?? []) a.cancel()
    films.delete(kind)
  }
  function stopAll() {
    for (const k of [...films.keys()]) stopFilm(k)
  }
  /** Starts a film of a kind: its animations, counted on the board's busy() until every one finishes or is cancelled. */
  function startFilm(kind: 'camera' | 'bond' | 'magnet' | 'hold', list: Animation[]) {
    films.set(kind, list)
    o.film(1)
    void Promise.allSettled(list.map((a) => a.finished)).then(() => {
      if (films.get(kind) === list) films.delete(kind)
      o.film(-1)
    })
  }
  const anim = (el: Element, kf: Keyframe[], duration: number, delay = 0) => el.animate(kf, { duration: Math.max(1, duration), delay, fill: 'backwards' })

  /** Keeps every atom, stick and the magnet where it shows now while a new bond or magnet waits for its shot. */
  function hold(ms: number, partsHidden: 'sticks' | 'mag') {
    stopFilm('hold')
    const list: Animation[] = []
    for (const a of atomsOf()) {
      const now = shownOf(a)
      list.push(anim(a, [{ transform: now }, { transform: now }], ms))
    }
    const el = partsEl()
    const parts = partsHidden === 'sticks' ? [...(el?.querySelectorAll('.mo-mol-stick') ?? [])] : [...(el?.querySelectorAll('.mo-mol-mag') ?? [])]
    for (const p of parts) list.push(anim(p, [{ opacity: 0 }, { opacity: 0 }], ms))
    startFilm('hold', list)
  }

  /** M6, the board half (DIRECTION.md §4 M6, SEAMS.md): A the atoms lean px.leanBond toward each other; B they ride
   *  from where they stand to the top band's middle (B to B + 400 on ease.move, or less where the row's sticks start
   *  sooner); the sticks grow from their centers, 220 ms each (timing grow), 70 ms apart (bondStickStep), ending at
   *  C; C both hop (st.cheer apart) and the sparks fly. A short plays B and C only. The beats are the row's, from the
   *  director. Every keyframe track ends on the resting pose `pose` wrote. */
  function bondFilm(st: ShotStamp, mol: Molecule) {
    const l = o.layout()
    const atoms = atomsOf()
    const pick = { play: st.name.split('.')[0]!, part: st.name.includes('.') ? st.name.split('.')[1]! : null, version: st.version, cuts: st.cuts }
    const sk = sticksFor(mol.bondOrder)
    const n = sk.whole + (sk.half ? 1 : 0)
    const b = ctx.shots.beats(pick, st.name === 'H-BOND' && st.version === 'full' ? String(Math.min(3, Math.ceil(mol.bondOrder))) : undefined)
    if (!l || atoms.length !== 2 || !b) return
    const d = boxOf(atoms[0]!).d
    const at = Math.max(0, performance.now() - st.startedAt)
    const grow = ms('grow')
    const step = ms('bondStickStep')
    const sticksFrom = Math.max(b.B, b.C - (grow + step * (n - 1)))
    const rideFrom = sticksFrom - b.B >= T.quick || st.version === 'short' ? b.B : b.A
    const rideTo = Math.min(rideFrom + T.enter, sticksFrom)
    const total = b.C + motion.st.cheer + T.pop
    const off = (t: number) => Math.min(1, Math.max(0, t / total))
    const p = bandPose(l, d)
    const { sticks } = drawParts(l, d, mol)
    const list: Animation[] = []
    atoms.forEach((a, i) => {
      const from = shownOf(a)
      const rest = a.style.transform || HOME
      const sign = i === 0 ? 1 : -1
      const lean = st.version === 'full' && rideFrom > b.A ? `${from} translateX(${sign * motion.px.leanBond}px)` : from
      const to = shift(a, i === 0 ? p.left : p.right)
      const hopAt = b.C + i * motion.st.cheer
      const kf: Keyframe[] = [
        { offset: 0, transform: from, easing: EASE.ease },
        { offset: off(rideFrom), transform: lean, easing: EASE.move },
        { offset: off(rideTo), transform: to },
        { offset: off(hopAt), transform: to, easing: EASE.spring },
        { offset: off(hopAt + T.pop * 0.4), transform: `${to} translateY(${-motion.px.hop}px)`, easing: EASE.spring },
        { offset: 1, transform: rest },
      ]
      a.classList.add('is-bonded')
      list.push(a.animate(kf, { duration: total, delay: -at }))
    })
    sticks.forEach((s, i) => {
      const t0 = sticksFrom + i * step
      list.push(s.animate([{ offset: 0, transform: 'scaleX(0)' }, { offset: off(t0), transform: 'scaleX(0)', easing: EASE.ease }, { offset: off(t0 + grow), transform: 'scaleX(1)' }, { offset: 1, transform: 'scaleX(1)' }], { duration: total, delay: -at }))
    })
    stopFilm('hold')
    stopFilm('camera')
    startFilm('bond', list)
    followShot(st, list)
    const atC = Math.max(0, b.C - at)
    window.setTimeout(() => {
      if (films.get('bond') !== list) return
      burst(p, st)
    }, atC)
  }

  /** H7's magnet on the board (board-and-sim.md §9.2, as the head plays it in ui/panel.ts): from G5.2's payoff +
   *  magnetAfter, B the magnet slides in 24 px with its opacity on ease; C paramagnetic: the molecule leans
   *  px.leanMagnet toward it on the soft spring and the field arcs come in over t.fade; diamagnetic: it settles to
   *  0.45. */
  function magnetFilm(st: ShotStamp, mol: Molecule) {
    const l = o.layout()
    const atoms = atomsOf()
    const b = ctx.shots.beats({ play: 'H7', part: 'magnet', version: st.version, cuts: st.cuts })
    if (!l || atoms.length !== 2 || !b) return
    const el = partsEl()
    const mag = el?.querySelector<HTMLElement>('.mo-mol-mag')
    if (!mag) return
    const at = Math.max(0, performance.now() - st.startedAt)
    const wait = ms('magnetAfter')
    const B = wait + b.B
    const C = wait + b.C
    const para = mol.magnet === 'paramagnetic'
    const lean = springFrames(motion.spring.soft)
    const total = C + Math.max(lean.ms, T.fade)
    const off = (t: number) => Math.min(1, Math.max(0, t / total))
    const list: Animation[] = []
    const restOp = para ? 1 : 0.45
    list.push(mag.animate([{ offset: 0, transform: 'translateX(24px)', opacity: 0 }, { offset: off(B), transform: 'translateX(24px)', opacity: 0, easing: EASE.ease }, { offset: off(C), transform: 'none', opacity: 1 }, { offset: off(C + T.fade), transform: 'none', opacity: restOp }, { offset: 1, transform: 'none', opacity: restOp }], { duration: total, delay: -at }))
    if (para) {
      const arcs = mag.querySelector('.mo-mol-arcs')
      if (arcs) list.push(arcs.animate([{ offset: 0, opacity: 0 }, { offset: off(C), opacity: 0, easing: EASE.ease }, { offset: off(C + T.fade), opacity: 0.6 }, { offset: 1, opacity: 0.6 }], { duration: total, delay: -at }))
      const k = (t: number) => {
        // the soft spring's progress t ms after C (0 before C)
        if (t <= C) return 0
        const f = lean.frames.find((x) => x.offset * lean.ms >= t - C)
        return f ? f.p : 1
      }
      const times = [0, C, ...lean.frames.map((f) => C + f.offset * lean.ms), total]
      atoms.forEach((a, i) => {
        const p = bandPose(l, boxOf(a).d)
        list.push(a.animate(times.map((t) => ({ offset: off(t), transform: shift(a, i === 0 ? p.left : p.right, 1, motion.px.leanMagnet * k(t)) })), { duration: total, delay: -at }))
      })
      for (const s of el?.querySelectorAll<HTMLElement>('.mo-mol-stick') ?? []) list.push(s.animate(times.map((t) => ({ offset: off(t), transform: `translateX(${r2(motion.px.leanMagnet * (k(t) - 1))}px)` })), { duration: total, delay: -at }))
    }
    stopFilm('hold')
    startFilm('magnet', list)
    // the magnet's film runs past its shot's clock (payoff + magnetAfter, as the head's does), so only a skip or the
    // next shot ends it early
    followShot(st, list, false)
  }

  /** A film follows its shot: when the shot ends early (a skip, or the next shot starting, which ends this one at
   *  its end, kit/shot.ts), the film jumps to its end too, so nothing of it runs once its shot is over (R4 merge:
   *  the species-open pivot started as the next shot ended H-BOND early, and the bond film ran on at rest). */
  function followShot(st: ShotStamp, list: Animation[], endsWithShot = true) {
    const look = () => {
      if (list.every((a) => a.playState === 'finished' || a.playState === 'idle')) return
      const now = ctx.shots.stamp()
      if (!now || now.startedAt !== st.startedAt || now.skipped || (endsWithShot && now.done)) {
        for (const a of list) if (a.playState !== 'idle') a.finish()
        return
      }
      requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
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

  /** A new bond or magnet: the pose is the state's at once, held where it showed until the panel's shot shows on the
   *  director, then its board half plays over it; a shot that does not come (Still's end frame, a handed-over answer)
   *  lets the hold end on the state's pose. */
  function waitFor(names: readonly string[], since: number, mol: Molecule, play: (st: ShotStamp, mol: Molecule) => void) {
    cancelAnimationFrame(waitRaf)
    waitRaf = 0
    const look = () => {
      waitRaf = 0
      const st = ctx.shots.stamp()
      const fresh = st && names.includes(st.name) && st.startedAt >= since - 100
      if (fresh && st.version !== 'end' && !st.done && !still()) {
        const now = molNow()
        play(st, now.bonded ? now : mol)
        return
      }
      if (fresh || performance.now() - since > waitForShot()) {
        stopFilm('hold')
        return
      }
      waitRaf = requestAnimationFrame(look)
    }
    look()
  }

  // ---- the camera (SEAMS.md): R2 writes data-mo-camera and data-mo-pivot on the root; nothing here runs without them
  let camWas: string | undefined = root.dataset.moCamera
  function cameraChanged() {
    const cam = root.dataset.moCamera
    const was = camWas
    camWas = cam
    const pivot = root.dataset.moPivot === 'on'
    const l = o.layout()
    const atoms = atomsOf()
    const s = ctx.store.getState()
    const mol = molOf(s)
    if (cam === was) return
    // the shown frames before the pose changes, for a film from where the atoms are
    const from = atoms.map((a) => shownOf(a))
    pose(mol)
    // a bond or magnet film, or a wait for one, owns the atoms: the camera changes only their resting pose
    if (mol.bonded || films.has('bond') || films.has('magnet') || films.has('hold') || still() || !l || atoms.length !== 2) return
    if (cam === 'atom') {
      // M2: a new molecule's atoms drop onto the floor and squash (spring.bouncy, st.cheer apart)
      if (floorFor === s.species) return
      floorFor = s.species
      stopFilm('camera')
      const sp = springFrames(motion.spring.bouncy)
      const list = atoms.map((a, i) => {
        const end = a.style.transform || HOME
        return a.animate(
          sp.frames.map((f) => ({ offset: f.offset, transform: `${end} translateY(${r2(-MOL.dropFrom * (1 - f.p))}px) scale(${r2(1 + 0.18 * Math.max(0, f.p - 1) * 4)}, ${r2(1 - 0.18 * Math.max(0, f.p - 1) * 4)})` })),
          { duration: sp.ms, delay: i * motion.st.cheer, fill: 'backwards' },
        )
      })
      startFilm('camera', list)
      return
    }
    if (was === 'atom' && pivot) {
      // M3: the atoms ride from the floor to their columns on the pivot's clock, st.fly apart; M4 from 70% of it
      stopFilm('camera')
      const list = atoms.map((a, i) => anim(a, [{ transform: from[i]!, easing: EASE.move }, { transform: a.style.transform || HOME }], T.pivot - motion.st.fly, i * motion.st.fly))
      startFilm('camera', list)
      window.clearTimeout(hideTimer)
      hideTimer = window.setTimeout(() => {
        hideTimer = 0
        pose(molNow())
        if (films.get('camera') === list) o.drawIn()
      }, Math.round(T.pivot * 0.7))
      pose(mol)
    }
  }
  const watch = new MutationObserver(cameraChanged)
  watch.observe(root, { attributes: true, attributeFilter: ['data-mo-camera', 'data-mo-pivot'] })

  /** The molecule this board shows. A phone keeps every pitch row of DS §6.1 (DIRECTION.md §3.3), so its board has
   *  no top band to hold the molecule: there the payoff stays in the panel head (Sam's answers 2026-12-11). */
  const molOf = (s: State): Molecule => (o.layout()?.fitted ? moleculeOf(s) : APART)
  /** The molecule of the state now. */
  const molNow = () => molOf(ctx.store.getState())

  function sync(s: State) {
    const mol = molOf(s)
    const key = s.species
    const was = last
    last = { key, mol }
    const same = was.key === key && key !== null
    const bondNew = same && !was.mol.bonded && mol.bonded && !still()
    const magNew = same && mol.bonded && !was.mol.magnet && !!mol.magnet && !still()
    // the hold takes the shown frames before the pose changes, so the atoms stay where they are until the shot
    if (bondNew || magNew) {
      hold(waitForShot(), bondNew ? 'sticks' : 'mag')
      // the camera's film gives way to the bond (its animations end on the old resting pose); the hold, laid over it
      // first, keeps the frame it showed
      if (bondNew) stopFilm('camera')
    }
    // a film whose atoms were drawn again is gone with them; the state's pose is written every time
    pose(mol)
    if (bondNew) waitFor(BOND_SHOTS, performance.now(), mol, bondFilm)
    else if (magNew) waitFor(['H7.magnet'], performance.now(), mol, magnetFilm)
  }

  return {
    sync,
    stop: () => {
      watch.disconnect()
      cancelAnimationFrame(waitRaf)
      window.clearTimeout(hideTimer)
      stopAll()
    },
  }
}

const r2 = (n: number) => Math.round(n * 100) / 100
const APART: Molecule = { bonded: false, bondOrder: 0, magnet: '' }

/** H7's magnet as the board draws it: a grape horseshoe with paper tips and the field arcs (DS §3 Magnet, the head's
 *  drawing in ui/panel.ts), colored by mo.css R3. */
const MAGNET = `<svg class="mo-mol-arcs" viewBox="0 0 16 32"><path d="M14 9q-6 7 0 14M10 6q-8 10 0 20M6 3q-10 13 0 26"/></svg><svg class="mo-mol-u" viewBox="0 0 30 32"><path class="mo-mol-lip" d="M28 4H16a12 12 0 0 0 0 24h12" transform="translate(0 2)"/><path class="mo-mol-body" d="M28 4H16a12 12 0 0 0 0 24h12"/><rect class="mo-mol-tip" x="23" y="1" width="6.5" height="6" rx="1.5"/><rect class="mo-mol-tip" x="23" y="25" width="6.5" height="6" rx="1.5"/></svg>`
