// L0's boards (M-FOUND, W4b; foundations.md §4.1): the atom's orbital boxes with a tray (F0-0 carbon worked, F0-1
// nitrogen faded, F0-1i oxygen then B to Ne, F0-2 oxygen's finished boxes), one atom alone (F0-4), the three orbital
// pictures (F0-3) and three p orbitals on a nucleus (F0-3i). Electrons are the full arrows of DS §3; a box takes a tap,
// a drop from the tray, or Enter and Backspace; an app-given arrow nudges and never leaves (RULINGS X-M11).
import { MO_ATOMS, type AtomBox, type MoAtom } from '../../../chem/mo'
import { ball } from '../../../kit/html'
import { color, motion } from '../../../theme/tokens'
import { arrowSvg } from '../diagram/glyphs'
import type { State } from '../actions'
import { ms } from '../timing'
import { centerOf, roundOf, type CueSpec, type Env, type Stage } from './env'
import { lobeSvg, sphereSvg } from './look'

const ARROW = { desk: { arrowH: 22, arrowHeadW: 11, arrowShaftW: 4 }, phone: { arrowH: 18, arrowHeadW: 9, arrowShaftW: 3.5 } }
const BOX_ORDER: readonly AtomBox[] = ['1s', '2s', '2p-x', '2p-y', '2p-z']
const SPOT = { desk: 7, phone: 5.5 }
/** F0-3i's dead circle around the nucleus: 24 px across (foundations.md K0 phone table). */
const DEAD = 12

export function createL0(env: Env): Stage {
  const { ctx } = env
  const a = ctx.actions
  let host: HTMLElement | null = null
  let drag: { from: 'tray' | AtomBox; ghost: HTMLElement; x0: number; y0: number; moved: boolean; id: number } | null = null
  let rings: string[] = []

  const look = () => (env.phone() ? ARROW.phone : ARROW.desk)
  const arrow = (spin: 'up' | 'down', who: 'student' | 'app', i: number, phone: boolean) =>
    `<span class="mo-farrow" data-spin="${spin}" data-who="${who}" style="--dx:${(i === 0 ? -1 : 1) * (phone ? SPOT.phone : SPOT.desk)}px">${arrowSvg(look(), spin, who)}</span>`

  function boxesHtml(s: State): string {
    const at = s.atom!
    const phone = env.phone()
    const box = (b: AtomBox) => {
      const spins = at.fill[b] ?? []
      const who = at.owner[b] ?? []
      const n = spins.length
      const name = ctx.words.text('w.f0-1.aria.box', { x: cap(nameOf(at.el)), sub: b.startsWith('2p') ? '2p' : b, k: n })
      return `<button type="button" class="mo-fbox" data-box="${b}" data-cue="atombox:${b}" aria-label="${name}">${spins.map((sp, i) => arrow(sp, who[i] === 'app' ? 'app' : 'student', n === 1 ? -1 : i, phone)).join('')}</button>`
    }
    const group = (bs: AtomBox[], label: string, row: number) => `<div class="mo-fgroup" data-row="${row}">${bs.map(box).join('')}<span class="mo-fsub">${label}</span></div>`
    const has2 = (b: AtomBox) => (a.atomFor('F0-1i', at.el)?.fill as Record<string, unknown>)[b] !== undefined
    const groups = [group(['1s'], '1s', 0), has2('2s') ? group(['2s'], '2s', 1) : '', has2('2p-x') ? group(['2p-x', '2p-y', '2p-z'], '2p', 2) : '']
    const tray = Array.from({ length: at.tray }, (_, i) => `<span class="mo-ftray-e" ${i === 0 ? 'data-cue="tray"' : ''} data-tray="${i}">${arrowSvg(look(), 'up', 'student')}</span>`).join('')
    const placed = Object.values(at.fill).reduce((n, v) => n + (v?.length ?? 0), 0)
    const total = placed + at.tray
    // while F0-0's prediction is open the line stops at w.f0-0.config-frozen, which is where the live line stands
    const cfg = a.atomLine(at.fill)
    const strip = s.screen === 'F0-1' || s.screen === 'F0-1i' ? `<p class="mo-fstrip" data-chip="placed">${ctx.words.html('w.f0-1.check', { k: placed, N: total })}</p>` : ''
    return (
      `${strip}<div class="mo-fatomrow"><span class="mo-fatom" data-bob>${ball(at.el)}</span><div class="mo-fboxes">${groups.reverse().join('')}</div></div>` +
      // W6 FD12: with no electron placed the pill keeps its room but is not drawn (no empty pill)
      `<p class="mo-fconfig${cfg ? '' : ' is-empty'}"${cfg ? '' : ' aria-hidden="true"'}>${cfg ? ctx.words.markup(cfg) : '&nbsp;'}</p>` +
      (s.screen === 'F0-2' ? '' : `<div class="mo-ftray" data-zone="tray">${tray}</div>`)
    )
  }

  function draw(s: State) {
    if (!host) return
    if (s.screen === 'F0-4') {
      const el = s.entry!.slice(s.entry!.indexOf('-') + 1) as never
      host.innerHTML = `<div class="mo-fstage mo-fone"><span class="mo-fatom mo-fbig" data-bob>${ball(el)}</span><p class="mo-fname">${ctx.words.markup(cap(nameOf(el)))}</p></div>`
      return
    }
    if (s.screen === 'F0-3' || (s.screen === 'F0-3i' && a.setupOf(s).startsWith('picture'))) return drawPictures(s)
    if (s.screen === 'F0-3i') return drawPs(s)
    if (!s.atom) return
    host.innerHTML = `<div class="mo-fstage mo-fl0" data-screen="${s.screen}">${boxesHtml(s)}</div>`
  }

  // ---- F0-3: three pictures, then the p picture alone
  function drawPictures(s: State) {
    const set = a.setupOf(s)
    const order = (s.screen === 'F0-3' ? set : set.split(':')[1] ?? 'p,s,two-s').split(',')
    const q2 = s.screen === 'F0-3' && a.openPart(s)?.id === 'q2'
    const q2done = s.screen === 'F0-3' && !a.openPart(s)
    const pic = (k: string) => (k === 's' ? sphereSvg(90) : k === 'p' ? lobeSvg(130, 'h', '+') : `<span class="mo-ftwo">${sphereSvg(56)}${sphereSvg(56)}</span>`)
    if (q2 || q2done) {
      const outline = q2done && env.ui.shown.has(a.askKey({ item: 'shapes-F0-3', part: 'q2' }))
      host!.innerHTML = `<div class="mo-fstage mo-fq2"><div class="mo-ftile mo-falone">${lobeSvg(200, 'h', '+')}<span class="mo-foutline${outline ? ' is-on' : ''}" aria-hidden="true"></span></div></div>`
      return
    }
    host!.innerHTML = `<div class="mo-fstage mo-fpics">${order
      .map((k, i) => `<button type="button" class="mo-ftile" data-fact="choice" data-value="${k}" data-cue="choice:${k}" data-key="${i + 1}" aria-label="${ctx.words.text(`w.fo.f0-3.aria.${k}` as never, { L: 'ABC'[i]! })}"><span class="mo-fletter">${ctx.words.html(`w.f0-3.tile.${'abc'[i]}` as never)}</span><span class="mo-fpic" data-bob>${pic(k)}</span></button>`)
      .join('')}</div>`
  }

  // ---- F0-3i: three p orbitals on the left nucleus; taps by angle (foundations.md K0 phone table)
  function drawPs(s: State) {
    const sign = a.setupOf(s).split(':')[2] === '-' ? '-' : '+'
    const ring = (k: string) => (rings.includes(k) ? ' is-ringed' : '')
    const rec = s.answers[a.askKey({ item: 'shapes-F0-3i' })]
    // the answer try rings the right orbital or orbitals, so the answer line's "ringed" points at them (review M9)
    const verdict = (k: string) => (rec?.given && judgeRight(s, k) ? ' is-ringed is-right' : rec && rec.answer?.kind === 'taps' && rec.answer.targets.includes(k) ? (judgeRight(s, k) ? ' is-right' : ' is-wrong') : '')
    host!.innerHTML =
      // the line between the nuclei: an SVG line from one nucleus center to the other, in the same coordinates as the
      // nuclei (30% and 80% across, 150 px down; a phone 85% and 110 px; mo.css .mo-fnuc), never a CSS background
      `<div class="mo-fstage mo-fps" role="group" aria-label="${ctx.words.text('w.fo.f0-3i.aria.nuclei' as never)}"><svg class="mo-fline-ax" width="100%" height="100%" aria-hidden="true"><line x1="30%" x2="${env.phone() ? 85 : 80}%" y1="${env.phone() ? 110 : 150}" y2="${env.phone() ? 110 : 150}" stroke="${color.ink2}" stroke-width="2" stroke-dasharray="7 5"/></svg><span class="mo-fnuc" data-nuc="left"></span><span class="mo-fnuc" data-nuc="right"></span>` +
      // the order (tab and screen-reader order) is shuffled per item from the setup, and each name says the direction
      // the picture shows, numbered by place, so "1 of 3" is never the answer every time (design r1 blocking)
      orderOf(s)
        .map((k, i) => {
          const dir = k === 'x' ? 'h' : k === 'y' ? 'v' : 'd'
          return `<button type="button" class="mo-fporb${ring(k)}${verdict(k)}" data-p="${k}" data-cue="p:${k}" aria-label="${ctx.words.text(`w.fo.f0-3i.aria.${dir}` as never, { i: i + 1 })}">${lobeSvg(160, dir, sign)}</button>`
        })
        .join('') +
      `</div>`
  }
  /** Which p orbital a press at (x, y) means: the nearest direction around the left nucleus (x along the line, y up and
   *  down, z on the 45° line), or null inside the 24 px dead circle. */
  function pAt(x: number, y: number): string | null {
    const nuc = host?.querySelector('.mo-fnuc[data-nuc="left"]')?.getBoundingClientRect()
    if (!nuc) return null
    const dx = x - (nuc.left + nuc.width / 2)
    const dy = (nuc.top + nuc.height / 2) - y
    if (Math.hypot(dx, dy) < DEAD) return null
    const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 180) % 180
    const off = (d: number) => Math.min(Math.abs(deg - d), 180 - Math.abs(deg - d))
    return [['x', 0], ['z', 45], ['y', 90]].sort((p, q) => off(p[1] as number) - off(q[1] as number))[0]![0] as string
  }
  /** F0-3i's orbital order for this item, from the setup's picture order (p, s, two-s stand for x, y, z). */
  const orderOf = (s: State): string[] => {
    const pics = a.setupOf(s).split(':')[1]?.split(',') ?? []
    const out = pics.map((p) => ({ p: 'x', s: 'y', 'two-s': 'z' })[p as 'p' | 's' | 'two-s']).filter(Boolean) as string[]
    return out.length === 3 ? out : ['z', 'y', 'x']
  }
  const judgeRight = (s: State, k: string) => (a.setupOf(s).startsWith('along') ? k === 'x' : k !== 'x')

  /** The answer waiting out the ring's pop: each new tap replaces it, so a tap taken back within t.pop is never judged
   *  (W6 code review major 4). */
  let pending = 0
  function tapP(k: string) {
    const s = env.get()
    const kind = a.setupOf(s).split(':')[0]
    if (kind === 'along') rings = [k]
    else if (rings.includes(k)) rings = rings.filter((x) => x !== k)
    else rings = [...rings, k]
    draw(s)
    const want = kind === 'along' ? 1 : 2
    const token = ++pending
    if (rings.length !== want) return
    void env.wait(motion.t.pop).then(() => {
      // the rings as they are when the wait ends, and only if no tap came since
      if (ctx.signal.aborted || token !== pending || rings.length !== want) return
      env.answer({ item: 'shapes-F0-3i' }, { kind: 'taps', targets: [...rings] })
    })
  }

  // ---- input on the boxes
  function onDown(e: PointerEvent) {
    swallow = false
    const s = env.get()
    const t = e.target as HTMLElement
    const pOrb = t.closest<HTMLElement>('[data-p]')
    if (pOrb && s.screen === 'F0-3i') return
    if (!s.atom || (s.screen !== 'F0-1' && s.screen !== 'F0-1i')) return
    const from = t.closest<HTMLElement>('.mo-ftray-e') ? 'tray' : (t.closest<HTMLElement>('.mo-farrow[data-who="student"]') ? (t.closest<HTMLElement>('[data-box]')!.dataset.box as AtomBox) : null)
    if (!from) return
    const g = document.createElement('div')
    g.className = 'mo-fghost'
    g.innerHTML = arrowSvg(look(), 'up', 'student')
    g.hidden = true
    ctx.fx.append(g)
    drag = { from, ghost: g, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId }
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  function onMove(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return
    const far = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > (e.pointerType === 'touch' ? motion.px.dragTouch : motion.px.dragMouse)
    if (far) drag.moved = true
    if (!drag.moved) return
    const fx = ctx.fx.getBoundingClientRect()
    drag.ghost.hidden = false
    const ride = e.pointerType === 'touch' ? motion.px.ride : 0
    drag.ghost.style.transform = `translate(${e.clientX - fx.left - 11}px, ${e.clientY - fx.top - 11 - ride}px) scale(${motion.scale.carried})`
  }
  function onUp(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return
    const d = drag
    drag = null
    d.ghost.remove()
    if (!d.moved) return
    const ride = e.pointerType === 'touch' ? motion.px.ride : 0
    const under = document.elementFromPoint(e.clientX, e.clientY - ride) as HTMLElement | null
    const box = under?.closest<HTMLElement>('[data-box]')?.dataset.box as AtomBox | undefined
    const tray = !!under?.closest('[data-zone="tray"]')
    swallow = true
    if (d.from === 'tray' && box) env.set((s) => a.placeAtomElectron(s, box))
    else if (d.from !== 'tray' && tray) env.set((s) => a.removeAtomElectron(s, d.from as AtomBox))
    else if (d.from !== 'tray' && box && box !== d.from) env.set((s) => a.placeAtomElectron(a.removeAtomElectron(s, d.from as AtomBox), box))
  }
  let swallow = false
  function onClick(e: MouseEvent) {
    if (swallow) {
      swallow = false
      return
    }
    const s = env.get()
    const t = e.target as HTMLElement
    // a key press on a focused orbital is that orbital; a pointer press is judged by its angle around the nucleus
    const pOrb = e.detail > 0 ? null : t.closest<HTMLElement>('[data-p]')
    if (pOrb && s.screen === 'F0-3i' && a.openPart(s)) return tapP(pOrb.dataset.p!)
    if (e.detail > 0 && s.screen === 'F0-3i' && a.openPart(s) && t.closest('.mo-fps')) {
      const k = pAt(e.clientX, e.clientY)
      if (k) return tapP(k)
      return
    }
    const tile = t.closest<HTMLElement>('.mo-ftile[data-fact="choice"]')
    if (tile && a.openPart(s)) {
      const part = s.screen === 'F0-3' ? { item: 'shapes-F0-3', part: 'q1' } : { item: 'shapes-F0-3i' }
      return env.answer(part, { kind: 'choice', value: tile.dataset.value! })
    }
    const b = t.closest<HTMLElement>('[data-box]')
    if (!b || !s.atom) return
    const box = b.dataset.box as AtomBox
    if (s.screen === 'F0-0') {
      if (a.openPart(s)?.id !== 'pick') return
      const before = env.get()
      env.answer({ screen: 'F0-0', part: 'pick' }, { kind: 'choice', value: box })
      if (env.get() === before) nudge(b)
      return
    }
    if (s.screen !== 'F0-1' && s.screen !== 'F0-1i') return
    // a tap on an electron takes it out; a tap on the box adds one; an app-given arrow nudges
    const onArrow = t.closest<HTMLElement>('.mo-farrow')
    if (onArrow?.dataset.who === 'app') return nudge(b)
    const next = onArrow ? a.removeAtomElectron(s, box) : a.placeAtomElectron(s, box)
    if (next === s) return nudge(b)
    env.set(() => next)
  }
  function onKey(e: KeyboardEvent) {
    const s = env.get()
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-box]')
    if (b && s.atom && (s.screen === 'F0-1' || s.screen === 'F0-1i')) {
      const box = b.dataset.box as AtomBox
      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault()
        env.set((x) => a.removeAtomElectron(x, box))
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        env.set((x) => a.placeAtomElectron(x, box))
      }
    }
  }
  const nudge = (el: HTMLElement) => {
    if (env.tier() === 'still') return
    el.animate(motion.px.nudge.map((x) => ({ transform: `translateX(${x}px)` })), { duration: motion.t.nudge, easing: motion.ease.ease })
  }

  /** The landing film of a new arrow (DS §4.2: it grows from the box floor on spring, about 220 ms). */
  function land(before: State, s: State) {
    if (!host || env.tier() === 'still' || !s.atom || !before.atom) return
    for (const b of BOX_ORDER) {
      const was = before.atom.fill[b]?.length ?? 0
      const now = s.atom.fill[b]?.length ?? 0
      if (now <= was) continue
      const el = host.querySelector(`[data-box="${b}"] .mo-farrow:nth-child(${now})`)
      el?.animate([{ transform: 'translateX(var(--dx)) scaleY(0)' }, { transform: 'translateX(var(--dx)) scaleY(1)' }], { duration: ms(ctx.motion.fx().tier === 'lite' ? 'landLite' : 'grow'), easing: motion.ease.spring })
      if (now === 2) ctx.feel('land')
      else ctx.feel('land')
    }
  }

  return {
    screens: ['F0-0', 'F0-1', 'F0-1i', 'F0-2', 'F0-4', 'F0-3', 'F0-3i'],
    build(h, s) {
      host = h
      rings = []
      draw(s)
      h.addEventListener('pointerdown', onDown, { signal: ctx.signal })
      window.addEventListener('pointermove', onMove, { signal: ctx.signal })
      window.addEventListener('pointerup', onUp, { signal: ctx.signal })
      h.addEventListener('click', onClick, { signal: ctx.signal })
      h.addEventListener('keydown', onKey, { signal: ctx.signal })
    },
    sync(s, before) {
      if (s.answers !== before.answers && s.screen === 'F0-3i') {
        const rec = s.answers[a.askKey({ item: 'shapes-F0-3i' })]
        if (rec && !rec.right && !rec.given) rings = []
      }
      const focus = (document.activeElement as HTMLElement | null)?.dataset?.box
      draw(s)
      if (focus) host?.querySelector<HTMLElement>(`[data-box="${focus}"]`)?.focus()
      land(before, s)
    },
    committed(key, s) {
      // the right count pops; the reveal line inflates 120 ms after (DS §4.10 S1)
      void key
      void s
      return env.wait(ms('countLine'))
    },
    cue(s): CueSpec | null {
      if (!host) return null
      const open = a.openPart(s)
      if (!open) return null
      const q = (sel: string) => [...host!.querySelectorAll(sel)]
      if (s.screen === 'F0-0' && open.id === 'pick') {
        // glow on the three 2p boxes; the hand's round starts on the full 2p box and ends on 2s, never on an empty box
        const els = ['2p-x', '2p-y', '2p-z'].map((b) => host!.querySelector<HTMLElement>(`[data-box="${b}"]`)!).filter(Boolean)
        const tour = ['2p-x', '2p-y', '2p-z', '2s'].map((b) => host!.querySelector<HTMLElement>(`[data-box="${b}"]`)!).filter(Boolean)
        return { name: 'atomboxes', glow: els, demo: { kind: 'taps', els: roundOf(tour, (el) => (s.atom?.fill[el.dataset.box as AtomBox]?.length ?? 1) === 0 && el.dataset.box!.startsWith('2p')) } }
      }
      if (s.screen === 'F0-1' || s.screen === 'F0-1i') {
        const first = host.querySelector('[data-cue="tray"]')
        if (!first) return null
        // F0-1: one drag to the middle 2p box and back; F0-1i: to 2s, then a 2p box, never to 1s (DS §4.12)
        const to = s.screen === 'F0-1' ? q('[data-box="2p-y"]') : [...q('[data-box="2s"]'), ...q('[data-box="2p-y"]')]
        return { name: 'tray', glow: [first], demo: { kind: 'drag', from: first, to } }
      }
      if (s.screen === 'F0-3' || (s.screen === 'F0-3i' && a.setupOf(s).startsWith('picture'))) {
        const tiles = q('.mo-ftile[data-fact="choice"]') as HTMLElement[]
        return tiles.length ? { name: 'choices', glow: tiles, demo: { kind: 'taps', els: roundOf(tiles, (el) => el.dataset.value === 'p') } } : null
      }
      if (s.screen === 'F0-3i') {
        const ps = (q('[data-p]') as HTMLElement[]).filter((x) => !x.classList.contains('is-ringed'))
        return { name: 'ps', glow: ps, demo: { kind: 'taps', els: roundOf(ps, (el) => judgeRight(s, el.dataset.p!)) } }
      }
      return null
    },
    stop() {
      drag?.ghost.remove()
      drag = null
      host = null
    },
  }
}

const nameOf = (el: string) => MO_ATOMS[el as MoAtom]?.name ?? el
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
export { centerOf }
