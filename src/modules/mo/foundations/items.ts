// DEMO-ITEMS: two graded items that M-GUIDED's ladder runs and that have no board of their own, drawn as foundations
// screens (ladder.md L7 "Hold item", L10 step 5; words-draft.md L7 and L10 rows).
// - L7-hold: "Does Be2^+ hold together? Does Be2?" Be2^+'s and Be2's filled diagrams side by side, each with its own two
//   choices under it, Be2^+ first. Each first pick is final and becomes a pill under its diagram that takes its verdict
//   120 ms after the pick (the compare items' timing, ladder L10 G-L12); the panel carries the prompt, the right line or
//   the card.
// - L10-agree: "Do the Lewis structure and the MO diagram agree about unpaired electrons?" for N2, F2 or O2: the Lewis
//   structure from the Lewis engine (src/chem/solve.ts) drawn by the kit's Lewis figure, beside the filled MO diagram.
//   The two choices sit in the panel and commit as the pick pill (foundations.md §4 conventions).
// The diagrams are M-DIAG's still SVG (`layout()`, `diagramSvg()`) with the engine's fill as app-given arrows, the way
// F2-6 draws H2 and He2. Nothing on either screen counts the electrons for the student: no unpaired or bond order label.
import { diagram, fill as moFill, levelText, parseMoKey, type MoAtom, type MoSpecies } from '../../../chem/mo'
import { bestStructures, solveStar } from '../../../chem/solve'
import { lewisFigure, type LewisDrawing } from '../../../kit/lewis-figure'
import { SHOT } from '../../../kit/shot'
import { motion } from '../../../theme/tokens'
import type { State } from '../actions'
import { arrowSvg, tagHtml } from '../diagram/glyphs'
import { layout, type MoLayout } from '../diagram/layout'
import { diagramSvg } from '../diagram/svg'
import type { WordId } from '../words'
import type { CueSpec, Env, Stage } from './env'

const n = (x: number) => Math.round(x * 100) / 100

/** The hold item's two parts in the order asked, each with its molecule and the formula over its diagram. */
export const HOLD_PARTS = [
  { part: 'be2p', key: 'be2-p1', formula: 'Be2^+' },
  { part: 'be2', key: 'be2', formula: 'Be2' },
] as const
/** The two choices of a hold part, in the order drawn (words-draft w.l7.hold.yes / .no). */
export const HOLD_CHOICES = [
  { value: 'yes', label: 'w.l7.hold.yes' },
  { value: 'no', label: 'w.l7.hold.no' },
] as const satisfies readonly { value: string; label: WordId }[]

/** Sizes: the desktop layout frame (as F2-6), the phone frame that gives the 36 px pitch, the stage padding, and on a
 *  phone the top bar and the panel's least height (part.ts FIT). */
const SIZE = { deskFrame: 900, phoneFrameH: 400, pad: 24, topBar: 54, panelMin: 200, tag: 30, choices: 104, caption: 28, lewisPhone: 80, panelCompare: 236 }

const speciesOf = (key: string): MoSpecies => {
  const p = parseMoKey(key)
  if (!p.ok) throw new Error(`no species ${key}`)
  return p.s
}
/** The compare item's molecule: 'agree-N2' gives 'N2'. */
export const compareOf = (entry: string | null): 'N2' | 'F2' | 'O2' | null => (/^item:agree-(N2|F2|O2)$/.exec(entry ?? '')?.[1] as 'N2' | 'F2' | 'O2' | undefined) ?? null

/** The Lewis structure of N2, F2 or O2 as the Lewis module's engine draws it (src/chem/solve.ts, the best structure):
 *  the bond order and each atom's unshared electrons. */
export function lewisOf(x: 'N2' | 'F2' | 'O2'): LewisDrawing {
  const el = x[0] as 'N' | 'F' | 'O'
  const ref = solveStar(el, [el], 0)
  const best = ref ? bestStructures(ref)[0] : undefined
  if (!best) throw new Error(`no Lewis structure for ${x}`)
  return { center: el, centerR: 16, lone: best.centerLone, fc: best.fcCenter, outer: [{ el, r: 16, order: best.orders[0]!, lone: best.termLone[0]!, fc: best.fcTerm[0]! }], charge: '' }
}

/** The screen-reader name of a filled diagram: each level from the lowest up, with its electrons (only what is drawn). */
export function moAria(words: Env['ctx']['words'], key: string, formula: string): string {
  const f = moFill(speciesOf(key))
  const levels = [...diagram(f.order).levels]
  const parts = levels.map((lv) => {
    const counts = lv.orbitals.map((k) => f.fill[k]?.length ?? 0)
    const orb = levelText(lv.level)
    const el = (k: number) => `${k} ${k === 1 ? 'electron' : 'electrons'}`
    if (counts.every((c) => c === 0)) return words.text('w.di.aria.level.empty', { orb })
    if (counts.length === 1) return words.text('w.di.aria.level', { orb, electrons: el(counts[0]!) })
    if (counts[0] === counts[1]) return words.text('w.di.aria.level.each', { orb, electrons: el(counts[0]!) })
    return words.text('w.di.aria.level.split', { orb, left: el(counts[0]!), right: el(counts[1]!) })
  })
  return words.text('w.di.aria.mo', { S: formula.replace('^', ''), levels: parts.join(', ') })
}

/** A filled diagram: the still SVG, the element tags and the engine's electrons as app-given arrows (a lone electron
 *  at its orbital's left spot, as on the board), scaled by `k` inside a box of the scaled size. */
function filledHtml(l: MoLayout, key: string, k: number, aria: string): string {
  const s = speciesOf(key)
  const f = moFill(s)
  const look = l.look
  const w = look.arrowHeadW + 3
  const arrows = l.levels
    .flatMap((v) =>
      v.orbitals.map((o) => {
        const c = f.fill[o.key]?.length ?? 0
        return Array.from({ length: c }, (_, i) => {
          const x = o.spots[c === 1 ? 0 : i]!
          const top = o.y - look.bar / 2 + look.arrowDrop - look.arrowH
          return `<span class="mo-fe" style="left:${n(x - w / 2)}px;top:${n(top)}px">${arrowSvg(look, i === 0 ? 'up' : 'down', 'app')}</span>`
        }).join('')
      }),
    )
    .join('')
  const el = s.atoms[0] as MoAtom
  const tags = l.tags.map((t) => tagHtml(el, t.x, t.y, t.w)).join('')
  return `<div class="mo-difit" role="img" aria-label="${aria.replace(/"/g, '&quot;')}" style="width:${n(l.view.width * k)}px;height:${n(l.view.height * k)}px"><div class="mo-f2 mo-dihalf" aria-hidden="true" style="width:${l.view.width}px;height:${l.view.height}px;transform:scale(${n(k)})">${diagramSvg(l)}${arrows}${tags}</div></div>`
}

export function createItems(env: Env): Stage {
  const { ctx } = env
  const a = ctx.actions
  const w = ctx.words
  let host: HTMLElement | null = null
  /** Pills whose right verdict has popped once (S1), by answer key. */
  const popped = new Set<string>()

  const frame = (): { width: number; height: number } => (env.phone() ? { width: window.innerWidth, height: SIZE.phoneFrameH } : { width: SIZE.deskFrame, height: window.innerHeight })
  const room = () => {
    const width = Math.max(240, (host?.clientWidth ?? window.innerWidth) - (env.phone() ? 32 : 64))
    // a phone's screen grows to its content (part.ts fitPhone), so its room is what the top bar and the panel leave
    const height = env.phone() ? window.innerHeight - SIZE.topBar - SIZE.panelMin - SIZE.pad : (host?.clientHeight ?? window.innerHeight) - 2 * SIZE.pad
    return { width, height }
  }
  const fit = (l: MoLayout, width: number, height: number, max = 1) => Math.max(0.45, Math.min(max, width / l.view.width, height / l.view.height))

  function holdHtml(s: State): string {
    const open = a.openPart(s)
    const r = room()
    const gap = env.phone() ? 12 : 32
    const half = (r.width - gap) / 2
    const blocks = HOLD_PARTS.map((h) => {
      const l = layout(diagram(moFill(speciesOf(h.key)).order), { ...frame(), step: 'G3' })
      const k = fit(l, half, r.height - SIZE.tag - SIZE.choices, env.phone() ? 1 : 1.1)
      const ask = { item: 'hold-be2', part: h.part }
      const key = a.askKey(ask)
      const rec = s.answers[key]
      let pick = '<div class="mo-dipick is-waiting" aria-hidden="true"></div>'
      if (rec?.answer?.kind === 'choice') {
        const v = rec.answer.value
        const c = HOLD_CHOICES.find((x) => x.value === v)!
        const shown = env.ui.shown.has(key)
        const verdict = shown ? (rec.right ? ' is-right' : ' is-wrong') : ''
        pick = `<div class="mo-dipick"><div class="mo-fpill mo-dipill${verdict}" data-pill="${h.part}">${shown && rec.right ? '<i class="mo-fcheck" aria-hidden="true"></i>' : ''}<span>${w.html(c.label)}</span></div></div>`
      } else if (open?.id === h.part && !env.ui.busy)
        pick = `<div class="mo-dipick" role="group" aria-label="${w.text(h.part === 'be2p' ? 'w.di.aria.hold.be2p' : 'w.di.aria.hold.be2').replace(/\^/g, '')}" data-part="${h.part}">${HOLD_CHOICES.map((c, i) => `<button type="button" class="mb-btn mb-btn-soft mo-fchoice mo-dichoice" data-dchoice="${h.part}" data-value="${c.value}" data-cue="choice:${c.value}" data-key="${i + 1}"><span>${w.html(c.label)}</span></button>`).join('')}</div>`
      return `<section class="mo-dione" data-sp="${h.part}"><p class="mo-ditag">${w.markup(h.formula)}</p>${filledHtml(l, h.key, k, moAria(w, h.key, h.formula))}${pick}</section>`
    })
    return `<div class="mo-dihold">${blocks.join('')}</div>`
  }

  function compareHtml(s: State): string {
    const x = compareOf(s.entry)
    if (!x) return ''
    const key = x.toLowerCase()
    const r = room()
    const lewis = lewisFigure({ drawings: [lewisOf(x)], mark: 'none', resonance: false }).replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
    const l = layout(diagram(moFill(speciesOf(key)).order), { ...frame(), step: 'G3' })
    // desktop: the Lewis structure at the left takes about 220 px; a phone stacks it over the diagram
    // a phone keeps the panel's question, how-to line and both choices in view (about 236 px under the screen), so the
    // diagram takes what is left under the Lewis structure (design check: at 390 x 664 the second choice sat off screen)
    const top = host?.getBoundingClientRect().top ?? SIZE.topBar
    const phoneH = window.innerHeight - top - SIZE.panelCompare - SIZE.lewisPhone - 2 * SIZE.caption - SIZE.pad
    const k = env.phone() ? fit(l, r.width, phoneH, 1.1) : fit(l, r.width - 260, r.height - SIZE.caption, 1.1)
    return (
      `<div class="mo-dicmp">` +
      `<figure class="mo-difig mo-dilewis"><figcaption class="mo-dicap">${w.html('w.di.cap.lewis', { S: x })}</figcaption><span class="mo-dilewis-pic" role="img" aria-label="${w.text(`w.di.aria.lewis.${x}` as WordId)}">${lewis}</span></figure>` +
      `<figure class="mo-difig mo-dimo"><figcaption class="mo-dicap">${w.html('w.di.cap.mo', { S: x })}</figcaption>${filledHtml(l, key, k, moAria(w, key, x))}</figure>` +
      `</div>`
    )
  }

  function draw(s: State) {
    if (!host) return
    const sc = s.screen
    host.innerHTML = `<div class="mo-fstage mo-di" data-screen="${sc}">${sc === 'L7-hold' ? holdHtml(s) : compareHtml(s)}</div>`
  }

  /** S1 on a right pill (DS §4.10): one swell and settle on `spring`, once per pick; none in Still. */
  function pop(root: ParentNode, key: string) {
    if (popped.has(key) || env.tier() === 'still') return
    const pill = root.querySelector<HTMLElement>('.mo-fpill.is-right')
    if (!pill) return
    popped.add(key)
    pill.animate([{ scale: '0.9 0.86' }, { scale: '1.07 1.1', offset: 0.55 }, { scale: '1 1' }], { duration: motion.t.pop, easing: motion.ease.spring })
  }

  function onClick(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-dchoice]')
    if (!b) return
    const s = env.get()
    const open = a.openPart(s)
    if (s.screen !== 'L7-hold' || !open || open.id !== b.dataset.dchoice) return
    env.answer(open.ask, { kind: 'choice', value: b.dataset.value! })
  }

  return {
    screens: ['L7-hold', 'L10-agree'],
    build(h, s) {
      host = h
      popped.clear()
      draw(s)
      h.addEventListener('click', onClick, { signal: ctx.signal })
    },
    sync(s) {
      draw(s)
      if (!host) return
      // the verdict has landed: the right pill swells once (the hold item's under its diagram, a compare item's in the
      // panel once the panel has painted it)
      for (const h of HOLD_PARTS) {
        const key = a.askKey({ item: 'hold-be2', part: h.part })
        if (s.screen === 'L7-hold' && s.answers[key]?.right && env.ui.shown.has(key)) pop(host.querySelector(`[data-sp="${h.part}"]`) ?? host, key)
      }
      const x = compareOf(s.entry)
      if (s.screen === 'L10-agree' && x) {
        const key = a.askKey({ item: `agree-${x}` })
        if (s.answers[key]?.right && env.ui.shown.has(key)) requestAnimationFrame(() => pop(ctx.regions.panel, key))
      }
    },
    async committed(_key, s) {
      draw(s)
      // the verdict lands on the pill 120 ms after the pick (ladder L10 G-L12; DS §4.10 S1); 0 in Still
      await env.wait(SHOT.wordsAfterC)
    },
    cue(s): CueSpec | null {
      if (!host) return null
      const open = a.openPart(s)
      if (!open || open.kind !== 'ask') return null
      // the open pick glows; the hand acts the pick out both ways, on each choice in screen order with equal holds, the
      // same order whichever is right, so it carries nothing about the answer (learning-apps "act a two-way choice out
      // both ways"; a pointing pose at the pair's middle landed on the lower choice, and on O2 that is the right one)
      const els = s.screen === 'L7-hold' ? [...host.querySelectorAll(`.mo-dipick[data-part="${open.id}"] .mo-dichoice`)] : [...ctx.regions.panel.querySelectorAll('.mo-fchoices .mo-fchoice')]
      return els.length ? { name: 'choices', glow: els, demo: { kind: 'taps', els } } : null
    },
    stop() {
      host = null
    },
  }
}
