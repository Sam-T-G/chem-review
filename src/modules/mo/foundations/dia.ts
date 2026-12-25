// The 1s diagram screens (M-FOUND, W4b; foundations.md §4.4): F2-1 (place σ1s and σ*1s), F2-2 (read the diagram), F2-3
// and F2-L (count, then label He2's orbitals), F2-I's three item kinds, F2-5's prediction before the fill, F2-6 (H2
// beside He2), and L6's two count items. The still diagram is M-DIAG's (`layout()` and `diagramSvg()` on the period 1
// order); this file adds the HTML over it: the waiting line, the snap heights, the orbital taps, the label tray, the
// atoms' arrows and the count chips. Rows of the diagram the screen has not reached yet are left out of the DOM.
import { diagram, fill as moFill, levelText, parseMoKey, type MoAtom } from '../../../chem/mo'
import { SHOT } from '../../../kit/shot'
import { motion } from '../../../theme/tokens'
import type { State } from '../actions'
import { atomBall as ball, arrowSvg, tagHtml } from '../diagram/glyphs'
import { layout, type MoLayout } from '../diagram/layout'
import { createPairView, PAIR_LOOK, type PairView } from '../diagram/pairview'
import { diagramSvg } from '../diagram/svg'
import { ms } from '../timing'
import { attr, refocusChip, roundOf, type CueSpec, type Env, type Stage } from './env'
import { lobeSvg } from './look'

const n = (x: number) => Math.round(x * 100) / 100
/** F2-6's sizes (PM-2026-11-28 C1): the desktop layout frame (desktop looks at any board), the stage padding, the
 *  height of a block's head row on desktop, and on a phone the top bar, the panel's least height (part.ts FIT) and the
 *  tabs, tag and chips above the diagram. */
const F26 = { deskFrame: 900, pad: 40, deskHead: 52, topBar: 54, panelMin: 200, phoneHead: 150 }
/** fix24: what stands around a desktop's 1s diagram: the pair view, the label tray, the gaps and the frame. */
const DESK_AROUND = 250
type Height = 'below' | 'at' | 'above'
const HEIGHT_WORD = { below: 'w.f2-1.height.below', at: 'w.f2-1.height.level', above: 'w.f2-1.height.above' } as const

export function createDia(env: Env): Stage {
  const { ctx } = env
  const a = ctx.actions
  let host: HTMLElement | null = null
  let pv: PairView | null = null
  let drag: { label?: string; line?: 's' | 'ss'; ghost: HTMLElement; id: number; x0: number; y0: number; moved: boolean } | null = null
  let keyH: Height | null = null
  const heightWord = (h: Height) => ctx.words.text(HEIGHT_WORD[h])
  let picked: string | null = null
  /** F2-6's tab picked by hand on a phone, or null to follow the open count. */
  let tab: 'h2' | 'he2' | 'both' | null = null

  // fix24: on a desktop the diagram takes the board's own box, as the lessons' does, less the pair above it and the tray
  // under it (the same through the screen's parts); a phone keeps its fixed layout
  const lay = (): MoLayout =>
    layout(diagram('1s'), { width: window.innerWidth, height: window.innerHeight, step: 'G3', ...(env.phone() || !host ? {} : { floor: { width: host.clientWidth - 44, height: Math.max(230, host.clientHeight - DESK_AROUND) } }) })
  const atoms = (s: State): MoAtom => (s.screen === 'F2-L' || s.screen === 'F2-5' || (s.screen === 'F2-I' && a.setupOf(s) === 'he2') ? 'He' : 'H')

  /** Where σ1s and σ*1s sit now on F2-1: placed right, or still waiting. */
  function placedF21(s: State): { s: boolean; ss: boolean } {
    const k = (p: string) => a.askKey({ screen: 'F2-1', part: p })
    const ok = (p: string) => !!s.answers[k(p)] && (s.answers[k(p)]!.right || s.answers[k(p)]!.given)
    return { s: ok('s'), ss: ok('ss') }
  }

  function diagramHtml(s: State, o: { show: { s: boolean; ss: boolean }; aoElectrons: number; moElectrons?: { s: number; ss: number }; labels: boolean; taps: boolean; tray: boolean; wait?: 's' | 'ss' | null }): string {
    const l = lay()
    const el = atoms(s)
    const svg = diagramSvg(l, { axisWord: ctx.words.text('w.f2.axis') })
    const hide = [!o.show.s ? 'sigma1s' : '', !o.show.ss ? 'sigma1s-star' : ''].filter(Boolean)
    const look = l.mode === 'desktop' ? l.look : { arrowH: 18, arrowHeadW: 9, arrowShaftW: 3.5 }
    const arrows = (spots: readonly [number, number], y: number, k: number, who: 'student' | 'app' | 'ao') =>
      Array.from({ length: k }, (_, i) => `<span class="mo-fe" style="left:${n((k === 1 ? (spots[0] + spots[1]) / 2 : spots[i]!) - look.arrowHeadW / 2 - 1)}px;top:${n(y - look.arrowH - 2)}px">${arrowSvg(look, i === 0 ? 'up' : 'down', who)}</span>`).join('')
    const aoE = l.aos.map((ao) => arrows(ao.lines[0]!.spots, ao.y, o.aoElectrons, 'ao')).join('')
    const moE = o.moElectrons ? l.levels.map((v) => arrows(v.orbitals[0]!.spots, v.y, v.level === 'sigma1s' ? o.moElectrons!.s : o.moElectrons!.ss, 'app')).join('') : ''
    const tags = l.tags.map((t) => tagHtml(el, t.x, t.y, t.w)).join('')
    const zoneOf = (key: string, x1: number, x2: number, y: number) => `<button type="button" class="mo-forbzone" data-orb="${key}" data-cue="${key.startsWith('1s') ? `level:${key}` : `level:${key}`}" style="left:${n(x1 - 6)}px;top:${n(y - 22)}px;width:${n(x2 - x1 + 12)}px;height:44px" aria-label="${key.startsWith('1s') ? '1s' : levelText(key as never)}"></button>`
    const taps = o.taps ? [...l.aos.map((ao) => zoneOf(`1s-${ao.side}`, ao.lines[0]!.x1, ao.lines[0]!.x2, ao.y)), ...l.levels.map((v) => zoneOf(v.level, v.orbitals[0]!.x1, v.orbitals[0]!.x2, v.y))].join('') : ''
    const rec = s.answers[a.askKey(s.screen === 'F2-L' ? { screen: 'F2-L', part: 'labels' } : { item: 'label' })]
    const map = rec?.answer?.kind === 'labels' ? rec.answer.map : {}
    const placedLabel = (lv: string) => Object.entries(map).find(([, to]) => to === lv)?.[0]
    const labelZones = o.labels
      ? l.levels
          .map((v) => {
            const z = v.level === 'sigma1s' ? 'low' : 'high'
            const lab = placedLabel(z)
            // W6 code review blocker 2: while a label is picked each place is reachable by Tab (Enter drops it)
            const keys = picked && o.tray ? ` tabindex="0" role="button" aria-label="${attr(ctx.words.text(`w.fo.f2-l.aria.zone.${z}` as never, { label: ctx.words.text(`w.f2-l.label.${picked}` as never) }))}"` : ''
            return `<div class="mo-flzone" data-zone="${z}" data-cue="label:${z}"${keys} style="left:${n(v.orbitals[0]!.x2 + 10)}px;top:${n(v.y - 20)}px">${lab ? `<span class="mo-fchip is-placed">${ctx.words.html(`w.f2-l.label.${lab}` as never)}</span>` : ''}</div>`
          })
          .join('')
      : ''
    // F2-1: the waiting line and its three heights
    let wait = ''
    if (o.wait) {
      const ao = l.aos[0]!.y
      const lv = (id: string) => l.levels.find((v) => v.level === id)!.y
      const ys: Record<Height, number> = { below: lv('sigma1s'), at: ao, above: lv('sigma1s-star') }
      const x1 = l.levels[0]!.orbitals[0]!.x1
      const x2 = l.levels[0]!.orbitals[0]!.x2
      const word = o.wait === 's' ? 'σ1s' : 'σ*1s'
      // it waits over the middle column, above the three heights, until it is moved (clear of the 1s lines and the pair)
      const y = keyH ? ys[keyH] : ys.above - l.pitch * 0.9
      const wx = x1
      const boxH = Math.min(40, Math.min(Math.abs(ys.at - ys.below), Math.abs(ys.above - ys.at)) - 4)
      wait =
        // each height's box is as tall as the gap to its neighbour allows, so the three never overlap (a phone's pitch is short)
        (Object.entries(ys) as [Height, number][]).filter(([h]) => !(o.wait === 'ss' && h === 'below')).map(([h, yy]) => `<span class="mo-fheight" data-height="${h}" style="left:${n(x1 - 8)}px;top:${n(yy - boxH / 2)}px;width:${n(x2 - x1 + 16)}px;height:${n(boxH)}px"></span>`).join('') +
        `<div class="mo-fwait" data-cue="level:${o.wait === 's' ? 'sigma1s' : 'sigma1s-star'}" tabindex="0" role="slider" aria-label="${word}"${keyH ? ` aria-valuetext="${attr(heightWord(keyH))}"` : ''} style="left:${n(wx)}px;top:${n(y - 8)}px;width:${n(x2 - x1)}px"><i class="mo-fwait-bar"></i><span class="mo-fwait-name">${ctx.words.markup(word)}</span></div><span class="mo-fsnaplabel" aria-live="polite"></span>`
    }
    const tray = o.tray ? `<div class="mo-ftray mo-flabels" data-zone="tray">${['s', 'ss'].filter((x) => !map[x]).map((x, i) => `<button type="button" class="mo-fchip mo-fsortchip${picked === x ? ' is-picked' : ''}" data-label="${x}" ${i === 0 ? 'data-cue="tray"' : ''}>${ctx.words.html(`w.f2-l.label.${x}` as never)}</button>`).join('')}</div>` : ''
    return `<div class="mo-f2" data-hide="${hide.join(' ')}" style="width:${l.view.width}px;height:${l.view.height}px">${svg}${aoE}${moE}${tags}${taps}${labelZones}${wait}</div>${tray}`
  }

  function draw(s: State) {
    if (!host) return
    const sc = s.screen
    const open = a.openPart(s)
    const done = (k: string) => !!s.answers[k] && (s.answers[k]!.right || s.answers[k]!.given)
    let html = ''
    if (sc === 'F2-1') {
      const p = placedF21(s)
      html = diagramHtml(s, { show: p, aoElectrons: 0, labels: false, taps: false, tray: false, wait: open ? (open.id as 's' | 'ss') : null })
    } else if (sc === 'F2-2') html = diagramHtml(s, { show: { s: true, ss: true }, aoElectrons: 0, labels: false, taps: !!open, tray: false })
    else if (sc === 'F2-3') html = diagramHtml(s, { show: { s: true, ss: true }, aoElectrons: done(a.askKey({ screen: 'F2-3', part: 'count' })) ? 1 : 0, labels: false, taps: false, tray: false })
    else if (sc === 'F2-L') {
      const counted = done(a.askKey({ screen: 'F2-L', part: 'count' }))
      html = diagramHtml(s, { show: { s: true, ss: true }, aoElectrons: counted ? 2 : 0, labels: counted, taps: false, tray: counted && open?.id === 'labels' })
    } else if (sc === 'F2-I') {
      const it = s.entry?.slice(5)
      html = diagramHtml(s, { show: { s: it !== 'mo-count', ss: it !== 'mo-count' }, aoElectrons: 0, labels: it === 'label', taps: it === 'tap-bonding' && !!open, tray: it === 'label' && !!open })
    } else if (sc === 'F2-5') html = diagramHtml(s, { show: { s: true, ss: true }, aoElectrons: 2, labels: false, taps: false, tray: false })
    else if (sc === 'F2-6') html = f26Html(s)
    else if (sc === 'L6-count-atom') html = `<div class="mo-fstage mo-fps">${['z', 'y', 'x'].map((k) => `<span class="mo-fporb">${lobeSvg(160, k === 'x' ? 'h' : k === 'y' ? 'v' : 'd', '+')}</span>`).join('')}</div>`
    else if (sc === 'L6-count-six') html = `<div class="mo-fstage mo-fsix">${[0, 1].map(() => `<span class="mo-fsix-atom">${['z', 'y', 'x'].map((k) => `<span class="mo-fporb">${lobeSvg(120, k === 'x' ? 'h' : k === 'y' ? 'v' : 'd', '+')}</span>`).join('')}</span>`).join('')}</div>`
    host.innerHTML = `<div class="mo-fstage mo-fdia" data-screen="${sc}"><div class="mo-fpvslot"></div>${html}</div>`
    // while the labels are the question, the diagram's own σ1s and σ*1s names and the slots' names leave the DOM
    // (MO7; code review 1)
    const labelsOpen = (sc === 'F2-L' && !done(a.askKey({ screen: 'F2-L', part: 'labels' }))) || (sc === 'F2-I' && s.entry === 'item:label' && !!open)
    if (labelsOpen) {
      for (const el of host.querySelectorAll('.mo-f2 .mo-label')) el.remove()
      for (const el of host.querySelectorAll('.mo-f2 [data-slot][aria-label]')) el.removeAttribute('aria-label')
    }
    // the pair view at far on the L2 screens and F2-5 (foundations.md §4.4): no electrons, no bond shown before F2-5 asks
    const slot = host.querySelector<HTMLElement>('.mo-fpvslot')!
    pv?.stop()
    pv = null
    if (sc?.startsWith('F2-') && sc !== 'F2-6') {
      pv = createPairView(slot, { atoms: [atoms(s), atoms(s)], look: env.phone() ? PAIR_LOOK.phone : PAIR_LOOK.desktop, tier: env.tier, fx: ctx.fx })
      pv.set({ distance: 'far', bondOrder: null, question: false })
    }
  }

  /** F2-6: H2 beside He2, each filled from the engine, with its bonding and antibonding chips waiting until answered.
   *  Each diagram is the full 1s board scaled to fit its half (a phone: the open tab's whole width) in a box of the
   *  scaled size, with its tag in a row of its own above it (design r1 blocking). */
  function f26Html(s: State): string {
    // desktop: each diagram from a board-sized desktop layout, stacked, at about half the board's height; a phone: the
    // open tab's diagram sized to the room between its chips and the panel seam (PM-2026-11-28 C1; foundations.md §4.5)
    const l = env.phone() ? lay() : layout(diagram('1s'), { width: F26.deskFrame, height: window.innerHeight, step: 'G3' })
    const filled = (sp: 'h2' | 'he2') => {
      const p = parseMoKey(sp)
      return p.ok ? moFill(p.s) : null
    }
    const chip = (sp: 'h2' | 'he2', k: 'b' | 'a') => {
      const rec = s.answers[a.askKey({ item: 'F2-6', part: `${sp}-${k}` })]
      const f = filled(sp)
      // a settled chip shows the engine's count (MO2; code review 8)
      const val = rec && (rec.right || rec.given) && f ? String(k === 'b' ? f.bonding : f.antibonding) : '?'
      // the chip the open counter sets is ringed on the board (design r2)
      const active = a.openPart(s)?.id === `${sp}-${k}`
      return `<span class="mo-fchip mo-fwaitchip${val === '?' ? ' is-waiting' : ''}${active ? ' is-active' : ''}" data-chip="${sp}-${k}"><b>${ctx.words.html(k === 'b' ? 'w.f2-6.chip.b' : 'w.f2-6.chip.a')}</b> <span>${val}</span></span>`
    }
    // W6 FD16: each diagram's strip keeps "Electrons placed" from F2-4 and F2-5, full (the app filled both)
    const placedChip = (sp: 'h2' | 'he2') => {
      const e = filled(sp)?.electrons ?? 0
      return `<span class="mo-fchip mo-fwaitchip" data-chip="${sp}-placed">${ctx.words.html('w.f2-4.check', { k: e, N: e })}</span>`
    }
    const look = l.mode === 'desktop' ? { arrowH: 22, arrowHeadW: 11, arrowShaftW: 4 } : { arrowH: 18, arrowHeadW: 9, arrowShaftW: 3.5 }
    const hostW = Math.max(240, (host?.clientWidth ?? window.innerWidth) - (env.phone() ? 32 : 64))
    const hostH = (host?.clientHeight ?? window.innerHeight) - F26.pad
    const fitK = (width: number, height: number) => Math.max(0.5, Math.min(width / l.view.width, height / l.view.height))
    const one = (sp: 'h2' | 'he2', width: number, height: number) => {
      const f = filled(sp)
      const count = (lv: string) => f?.config.find((c) => c.level === lv)?.count ?? 0
      const arrows = l.levels.map((v) => Array.from({ length: count(v.level) }, (_, i) => `<span class="mo-fe" style="left:${n((count(v.level) === 1 ? (v.orbitals[0]!.spots[0]! + v.orbitals[0]!.spots[1]!) / 2 : v.orbitals[0]!.spots[i]!) - look.arrowHeadW / 2 - 1)}px;top:${n(v.y - look.arrowH - 2)}px">${arrowSvg(look, i === 0 ? 'up' : 'down', 'app')}</span>`).join('')).join('')
      // up to 1.5 times the board size where the half has room, never wider than the half
      const k = fitK(width, height)
      // a phone's names stand beside their lines, so the slot under the lowest line is empty: its last px are cut there
      // (fix24: the counts and Check fit under the board)
      const boxH = env.phone() ? Math.min(l.view.height, Math.max(Math.max(...l.levels.map((v) => v.y)) + 13, 120 / k)) : l.view.height
      return `<div class="mo-f26one" data-sp="${sp}"><div class="mo-f26head"><p class="mo-f26tag">${ctx.words.markup(sp === 'h2' ? 'H2' : 'He2')}: ${ctx.words.html(sp === 'h2' ? 'w.f2-6.tag.forms' : 'w.f2-6.tag.not')}</p><div class="mo-f26strip">${placedChip(sp)}${chip(sp, 'b')}${chip(sp, 'a')}</div></div><div class="mo-f26fit" style="width:${n(l.view.width * k)}px;height:${n(boxH * k)}px"><div class="mo-f2 mo-f2half" style="width:${l.view.width}px;height:${l.view.height}px;transform:scale(${n(k)})">${diagramSvg(l, { axisWord: ctx.words.text('w.f2.axis') })}${arrows}${l.tags.map((t) => tagHtml(sp === 'h2' ? 'H' : 'He', t.x, t.y, t.w)).join('')}</div></div></div>`
    }
    const open = a.openPart(s)
    if (!env.phone()) {
      const each = hostH / 2 - F26.deskHead
      return `<div class="mo-f26 is-stacked">${one('h2', hostW, each) + one('he2', hostW, each)}</div>`
    }
    // a phone (foundations.md F2-6 "Part 2 on a phone"): the "H2" and "He2" tabs, one diagram at a time; in part 2 a
    // third tab "H2 and He2" shows both molecules as two rows with their tags, label and answered chips
    const part2 = !open || open.id === 'rule'
    const auto = part2 ? 'both' : open.id.startsWith('he2') ? 'he2' : 'h2'
    const cur = tab && (tab !== 'both' || part2) ? tab : auto
    const tabs = (['h2', 'he2', ...(part2 ? ['both'] : [])] as const).map((k) => `<button type="button" class="mo-ftab${cur === k ? ' is-on' : ''}" data-tab="${k}" aria-pressed="${cur === k}">${ctx.words.markup(ctx.words.text(`w.f2-6.tab.${k}` as never))}</button>`).join('')
    const row = (sp: 'h2' | 'he2') =>
      `<div class="mo-f26row" data-sp="${sp}"><div class="mo-f26who"><span class="mo-f26tags">${ball(sp === 'h2' ? 'H' : 'He', 'is-small')}${ball(sp === 'h2' ? 'H' : 'He', 'is-small')}</span><span class="mo-f26tag">${ctx.words.html(sp === 'h2' ? 'w.f2-6.tag.forms' : 'w.f2-6.tag.not')}</span></div>${chip(sp, 'b')}${chip(sp, 'a')}</div>`
    // held sideways under 500 px tall the panel sits beside the board and the top bar moves into it (board-and-sim.md
    // §13.1 rule 8): the room is the whole height under the head
    const sideways = window.innerHeight < 500
    const room = sideways ? window.innerHeight - F26.phoneHead - 16 : window.innerHeight - F26.topBar - F26.panelMin - F26.phoneHead
    const body = cur === 'both' ? `<div class="mo-f26rows">${row('h2')}${row('he2')}</div>` : one(cur, hostW, room)
    return `<div class="mo-f26 is-tab" data-tab-on="${cur}"><div class="mo-ftabs" role="group">${tabs}</div>${body}</div>`
  }

  // ---- input
  function onDown(e: PointerEvent) {
    swallow = false
    const s = env.get()
    const t = e.target as HTMLElement
    const chip = t.closest<HTMLElement>('.mo-fsortchip')
    const w = t.closest<HTMLElement>('.mo-fwait')
    if (!chip && !w) return
    const g = (chip ?? w)!.cloneNode(true) as HTMLElement
    g.classList.add('mo-fghost')
    g.hidden = true
    ctx.fx.append(g)
    drag = { label: chip?.dataset.label, line: w ? (a.openPart(s)?.id as 's' | 'ss') : undefined, ghost: g, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false }
    ;(t as Element).setPointerCapture?.(e.pointerId)
  }
  const heightAt = (y: number): Height | null => {
    if (!host) return null
    let best: { h: Height; d: number } | null = null
    for (const el of host.querySelectorAll<HTMLElement>('[data-height]')) {
      const r = el.getBoundingClientRect()
      const d = Math.abs(r.top + r.height / 2 - y)
      if (!best || d < best.d) best = { h: el.dataset.height as Height, d }
    }
    return best && best.d < 60 ? best.h : null
  }
  function onMove(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > (e.pointerType === 'touch' ? motion.px.dragTouch : motion.px.dragMouse)) drag.moved = true
    if (!drag.moved) return
    const fx = ctx.fx.getBoundingClientRect()
    const ride = e.pointerType === 'touch' ? motion.px.ride : 0
    drag.ghost.hidden = false
    drag.ghost.style.transform = `translate(${e.clientX - fx.left - 30}px, ${e.clientY - fx.top - 12 - ride}px)`
    if (drag.line && host) {
      const h = heightAt(e.clientY - ride)
      const lab = host.querySelector<HTMLElement>('.mo-fsnaplabel')
      if (lab) lab.textContent = h ? heightWord(h) : ''
    }
  }
  function onUp(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return
    const d = drag
    drag = null
    d.ghost.remove()
    if (!d.moved) return
    swallow = true
    const ride = e.pointerType === 'touch' ? motion.px.ride : 0
    if (d.line) {
      const h = heightAt(e.clientY - ride)
      if (h) env.answer({ screen: 'F2-1', part: d.line }, { kind: 'choice', value: h })
      return
    }
    const zone = (document.elementFromPoint(e.clientX, e.clientY - ride) as HTMLElement | null)?.closest<HTMLElement>('[data-zone="low"], [data-zone="high"]')
    if (zone && d.label) dropLabel(d.label, zone.dataset.zone!)
  }
  function dropLabel(label: string, to: string) {
    const s = env.get()
    const ask = s.screen === 'F2-L' ? { screen: 'F2-L', part: 'labels' } : { item: 'label' }
    env.answer(ask, { kind: 'labels', map: { [label]: to } })
  }
  let swallow = false
  function onClick(e: MouseEvent) {
    if (swallow) {
      swallow = false
      return
    }
    const s = env.get()
    const t = e.target as HTMLElement
    const orb = t.closest<HTMLElement>('[data-orb]')
    if (orb) {
      const open = a.openPart(s)
      if (s.screen === 'F2-2' && open) return env.answer(open.ask, { kind: 'choice', value: orb.dataset.orb! })
      if (s.screen === 'F2-I' && open) return env.answer(open.ask, { kind: 'choice', value: orb.dataset.orb! })
      return
    }
    const tb = t.closest<HTMLElement>('[data-tab]')
    if (tb) {
      tab = tb.dataset.tab as 'h2' | 'he2' | 'both'
      draw(s)
      // the switch crossfades over t.fade (foundations.md F2-6)
      if (env.tier() !== 'still') host?.querySelector('.mo-f26 > :last-child')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: motion.t.fade, easing: motion.ease.ease })
      return
    }
    const chip = t.closest<HTMLElement>('.mo-fsortchip')
    if (chip) {
      picked = picked === chip.dataset.label ? null : chip.dataset.label!
      draw(s)
      // a pick by Enter or Space (detail 0): focus goes to the first place for the label (W6 code review blocker 2)
      if (e.detail === 0) host?.querySelector<HTMLElement>(picked ? '.mo-flzone[tabindex]' : `.mo-fsortchip[data-label="${chip.dataset.label}"]`)?.focus({ preventScroll: true })
      return
    }
    const zone = t.closest<HTMLElement>('[data-zone="low"], [data-zone="high"]')
    if (zone && picked) {
      const l = picked
      picked = null
      dropLabel(l, zone.dataset.zone!)
      if (e.detail === 0) refocusChip(ctx, () => host)
    }
  }
  function onKey(e: KeyboardEvent) {
    const s = env.get()
    // a place for the picked label, reached by Tab: Enter or Space drops it (W6 code review blocker 2)
    const zone = (e.target as HTMLElement).closest<HTMLElement>('.mo-flzone[tabindex]')
    if (zone && picked && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      const l = picked
      picked = null
      dropLabel(l, zone.dataset.zone!)
      return refocusChip(ctx, () => host)
    }
    if (!(e.target as HTMLElement).closest('.mo-fwait')) return
    const open = a.openPart(s)
    if (s.screen !== 'F2-1' || !open) return
    const order: Height[] = open.id === 'ss' ? ['at', 'above'] : ['below', 'at', 'above']
    const i = keyH ? order.indexOf(keyH) : -1
    if (e.key === 'ArrowUp') keyH = order[Math.min(order.length - 1, i + 1)]!
    else if (e.key === 'ArrowDown') keyH = order[Math.max(0, i - 1)]!
    else if (e.key === 'Enter' && keyH) {
      const h = keyH
      keyH = null
      e.preventDefault()
      return env.answer({ screen: 'F2-1', part: open.id }, { kind: 'choice', value: h })
    } else return
    e.preventDefault()
    draw(s)
    host?.querySelector<HTMLElement>('.mo-fwait')?.focus()
    // the arrow keys' height, said and shown, as a drag's live label does (W6 code review major 12)
    const lab = host?.querySelector<HTMLElement>('.mo-fsnaplabel')
    if (lab && keyH) lab.textContent = heightWord(keyH)
    if (keyH) ctx.announce(heightWord(keyH))
  }

  return {
    screens: ['F2-1', 'F2-2', 'F2-3', 'F2-L', 'F2-I', 'F2-5', 'F2-6', 'L6-count-atom', 'L6-count-six'],
    build(h, s) {
      host = h
      tab = null
      keyH = null
      picked = null
      draw(s)
      h.addEventListener('pointerdown', onDown, { signal: ctx.signal })
      window.addEventListener('pointermove', onMove, { signal: ctx.signal })
      window.addEventListener('pointerup', onUp, { signal: ctx.signal })
      h.addEventListener('click', onClick, { signal: ctx.signal })
      h.addEventListener('keydown', onKey, { signal: ctx.signal })
    },
    sync(s, before) {
      if (drag) return
      // F2-6: part 2 opens on the "H2 and He2" rows, whatever tab part 1 was read on
      if (s.screen === 'F2-6' && a.openPart(s)?.id === 'rule' && a.openPart(before)?.id !== 'rule') tab = null
      draw(s)
    },
    async committed(key, s) {
      // a right placement lands with its correlation lines; a right count lands the atoms' arrows (foundations.md F2-1, F2-3)
      draw(s)
      if (env.tier() !== 'still' && host) {
        const l = host.querySelector<HTMLElement>('.mo-f2')
        l?.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: ms('grow'), easing: motion.ease.ease })
      }
      // the haptic comes from part.ts commitFeel, once per answer
      await env.wait(SHOT.wordsAfterC)
    },
    cue(s): CueSpec | null {
      if (!host) return null
      const open = a.openPart(s)
      if (!open) return null
      const q = (sel: string) => [...host!.querySelectorAll(sel)]
      if (s.screen === 'F2-1') {
        const w = host.querySelector('.mo-fwait')
        const hs = q('[data-height]')
        // three stops with equal holds, first and last at a wrong height (DS §4.12, gate m8)
        const stops = open.id === 's' ? ['above', 'below', 'at'] : ['at', 'above', 'at']
        const to = stops.map((x) => hs.find((h) => (h as HTMLElement).dataset.height === x)).filter(Boolean) as Element[]
        return w ? { name: open.id === 's' ? 'level:sigma1s' : 'level:sigma1s-star', glow: [w], demo: { kind: 'drag', from: w, to } } : null
      }
      if (s.screen === 'F2-2' || (s.screen === 'F2-I' && s.entry === 'item:tap-bonding')) {
        const els = q('[data-orb]')
        // a round of taps that never ends on a right one (σ*1s on Q1, a 1s on Q2, σ1s on the item)
        const right = s.screen === 'F2-I' ? ['sigma1s'] : open.id === 'q1' ? ['sigma1s-star'] : ['1s-left', '1s-right']
        return { name: 'levels', glow: els, demo: { kind: 'taps', els: roundOf(els, (x) => right.includes((x as HTMLElement).dataset.orb!)) } }
      }
      if ((s.screen === 'F2-L' && open.id === 'labels') || (s.screen === 'F2-I' && s.entry === 'item:label')) {
        const first = host.querySelector('[data-cue="tray"]')
        return first ? { name: 'tray', glow: [first], demo: { kind: 'drag', from: first, to: q('[data-zone="low"], [data-zone="high"]') } } : null
      }
      return null
    },
    stop() {
      drag?.ghost.remove()
      drag = null
      pv?.stop()
      pv = null
      host = null
    },
  }
}
