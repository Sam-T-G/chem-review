// M-EXTRAS: the screens of the two extra lessons (ladder MO-X1, MO-X2), drawn as a foundations stage inside M-GUIDED's
// ladder, the way DEMO-ITEMS draws L7's hold item and L10's compare items (items.ts).
// - X1-cn: CN⁻'s diagram on M-DIAG's layout, with S30's labels (2σ, 2σ*, 1π, 3σ, 1π*, 3σ*) and each atom's 2s and 2p
//   at its own height: carbon's sit higher (board-and-sim.md K11 row: "AO heights per side can differ"). Until the
//   student has answered which atom sits higher (or the worked move shows it), the two sides sit level and nothing on
//   screen says which is higher (MO7). The fill is the app's (CN⁻ fills in N2's order, S30).
// - X1-pick: N2's, F2's or C2's filled diagram after its steps. Both X1 screens take the HOMO and the LUMO as a tap on
//   a level: a level is one target (a π pair too), an empty level is a target as well (ladder X1 "Motion and data"),
//   and the column holds still while the levels are targets (DS §4.11). The HOMO and LUMO tags appear only once their
//   question is settled.
// - X2-ozone: ozone's two Lewis structures (the Lewis engine, src/chem/solve.ts, drawn by the kit's figure), its three
//   π levels as rows on an energy arrow, and the three π orbital pictures (S31: three O atoms in a bent chain, each with
//   an upright 2p; lobes in the phase colors with their sign, node planes white with an ink2 edge, DS §3 3D card). The
//   pictures go from a tray onto the levels (drag, or tap a picture then a level); electrons go on by a tap on a level;
//   the level names show only once "which level is nonbonding" is settled.
// Every count, label and verdict comes from the engine (src/chem/mo-ext.ts) and the store; the words from words.ts.
import { diagram, fill as moFill, parseMoKey, type Fill, type LevelId, type MoOrder } from '../../../chem/mo'
import { cnFill, frontier, heteroLabel, OZONE_COEF, SLOTS, type OzoneLevel, type Slot } from '../../../chem/mo-ext'
import { bestStructures, solveStar } from '../../../chem/solve'
import { greekPath } from '../../../kit/greek'
import { lewisFigure, type LewisDrawing } from '../../../kit/lewis-figure'
import { createSparks, sparkCount } from '../../../kit/sparks-dom'
import { color, motion } from '../../../theme/tokens'
import type { Answer, State } from '../actions'
import { arrowSvg, tagHtml } from '../diagram/glyphs'
import { layout, type MoLayout } from '../diagram/layout'
import { diagramSvg } from '../diagram/svg'
import { ms } from '../timing'
import { SHOT } from '../../../kit/shot'
import { cardOf, cardText, revealOf } from './extras-panel'
import { roundOf, type CueSpec, type Env, type Stage } from './env'
import { lobe } from './look'

const n = (x: number) => Math.round(x * 100) / 100
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

export const EXTRAS_SCREENS = ['X1-cn', 'X1-pick', 'X2-ozone'] as const
export const isExtrasScreen = (sc: string | null): boolean => !!sc && (EXTRAS_SCREENS as readonly string[]).includes(sc)

/** The desktop layout frame (as items.ts), the phone frame that gives a 36 px pitch or more, the stage padding, the top
 *  bar and the panel's least height on a phone (part.ts FIT), and the X1 electronegativity row. */
const SIZE = { deskFrame: 900, phoneFrameH: 420, pad: 24, topBar: 54, panelMin: 200, panelShort: 280, enRow: 34 }

// ---------------------------------------------------------------------------------------------
// the state each screen reads (pure; extras-panel.ts reads the same)

type A = Env['ctx']['actions']
export const itemKey = (item: string, part: string) => `item:${item}:${part}`
const rec = (s: State, item: string, part: string) => s.answers[itemKey(item, part)]
const settled = (s: State, item: string, part: string) => !!rec(s, item, part) && (rec(s, item, part)!.right || rec(s, item, part)!.given)
export const phaseOf = (s: State) => (s.set ? s.ladder[s.set]?.phase : null) ?? null

/** What an X1 screen shows now: the atoms' heights apart, the fill, each tag, and which pick is open. */
export function x1View(s: State, a: A): { order: MoOrder; hetero: boolean; offset: boolean; filled: boolean; homo: boolean; lumo: boolean; open: 'homo' | 'lumo' | null; fill: Fill; species: string } {
  const open = a.openPart(s)
  const pick = open?.kind === 'ask' && (open.id === 'homo' || open.id === 'lumo') ? open.id : null
  if (s.screen === 'X1-cn') {
    const worked = phaseOf(s) === 'worked'
    return {
      order: 'mixed',
      hetero: true,
      offset: worked ? settled(s, 'x1-cn', 'm1') : settled(s, 'x1-cn', 'side'),
      filled: settled(s, 'x1-cn', worked ? 'm3' : 'fill'),
      homo: settled(s, 'x1-cn', worked ? 'm4' : 'homo'),
      lumo: settled(s, 'x1-cn', 'lumo'),
      open: pick,
      fill: cnFill(),
      species: 'CN^−',
    }
  }
  const p = parseMoKey(s.species ?? '')
  const f = p.ok ? moFill(p.s) : null
  return { order: f?.order ?? 'mixed', hetero: false, offset: false, filled: true, homo: settled(s, 'x1-pick', 'homo'), lumo: settled(s, 'x1-pick', 'lumo'), open: pick, fill: f?.fill ?? {}, species: p.ok ? `${p.s.atoms[0]}2` : '' }
}

/** Where each π picture sits: placed in the draft, or the answer once settled (the right places once handed over). */
export function nodePlaces(s: State, a: A): Partial<Record<number, Slot>> {
  const key = itemKey('ozone', 'nodes')
  const r = s.answers[key]
  if (r?.right || r?.given) return { 0: 'low', 1: 'mid', 2: 'high' }
  const d = s.draft[key]
  void a
  return d?.kind === 'labels' ? (Object.fromEntries(Object.entries(d.map).map(([k, v]) => [Number(k), v as Slot])) as Partial<Record<number, Slot>>) : {}
}
/** The π electrons on each level: the draft's taps, the answer once settled (the right fill once handed over). */
export function piTaps(s: State): readonly OzoneLevel[] {
  const key = itemKey('ozone', 'fill')
  const r = s.answers[key]
  if (r?.given) return ['pi', 'pi', 'nb', 'nb']
  if (r?.right && r.answer?.kind === 'taps') return r.answer.targets as OzoneLevel[]
  const d = s.draft[key]
  return d?.kind === 'taps' ? (d.targets as OzoneLevel[]) : []
}
export const SLOT_LEVEL: Readonly<Record<Slot, OzoneLevel>> = { low: 'pi', mid: 'nb', high: 'pi-star' }
/** A picture by its node count: the level it belongs to. */
export const NODE_LEVEL: readonly OzoneLevel[] = ['pi', 'nb', 'pi-star']

// ---------------------------------------------------------------------------------------------
// pictures (still SVG and HTML strings, pure)

/** A two-atom label as the slide writes it, "3σ*": the number, the Greek letter drawn as the board's labels draw it,
 *  then the star. SVG, placed at a label box's left and baseline. */
function heteroLabelSvg(level: LevelId, x: number, base: number, size: number): string {
  const l = heteroLabel(level)
  const numW = size * 0.58
  return (
    `<g class="mo-label mo-xlabel" aria-hidden="true">` +
    `<text x="${n(x)}" y="${n(base)}" font-size="${n(size * 0.86)}" font-weight="600" fill="${color.ink}" font-family="Fredoka, system-ui">${l.n}</text>` +
    greekPath(l.letter, x + numW, base, size, 'mo-glyph') +
    (l.star ? `<text x="${n(x + numW + size * 0.62)}" y="${n(base - size * 0.32)}" font-size="${n(size * 0.66)}" font-weight="600" fill="${color.ink}" font-family="Fredoka, system-ui">*</text>` : '') +
    `</g>`
  )
}

/** The X1 diagram: M-DIAG's still SVG with its labels swapped for the slide's on CN⁻, each atom's 2s and 2p moved by
 *  `dy` (carbon's up, nitrogen's down) and the slants that leave them moved with them. Two slant sets, level and apart,
 *  so the reveal crossfades them. */
export function x1Svg(l: MoLayout, hetero: boolean, dy: number): string {
  let svg = diagramSvg(l)
  if (!hetero) return svg
  // the slide's labels: the board's σ2s-style label groups stay in the markup and the CSS hides them (mo.css M-EXTRAS,
  // `.mo-xdia[data-hetero]`); each level's own label is drawn over them
  const look = l.look
  const labels = l.levels.map((v) => heteroLabelSvg(v.level, v.label.x, v.label.y + (look.labelH - look.subDrop) * 0.78, look.glyph)).join('')
  // the atoms' lines move by transform (the reveal's film); the slants are drawn twice, level and apart
  svg = svg.replace(/<g data-row data-k="ao:(left|right):(2s|2p)"/g, (m, side: string) => `${m} class="mo-xao" data-xside="${side}" style="--mo-xdy:${side === 'left' ? -dy : dy}px"`)
  const slants = (apart: boolean) =>
    l.links
      .map((k) => {
        const y1 = k.y1 + (apart ? (k.side === 'left' ? -dy : dy) : 0)
        return `<line x1="${n(k.x1)}" y1="${n(y1)}" x2="${n(k.x2)}" y2="${n(k.y2)}" stroke="${color.ink2}" stroke-opacity="0.8" stroke-width="${look.dashW}" stroke-dasharray="${look.dash}" vector-effect="non-scaling-stroke"/>`
      })
      .join('')
  svg = svg.replace(/<g data-row data-k="links"[^>]*>[\s\S]*?<\/g>/, `<g class="mo-xlinks" data-set="level" aria-hidden="true">${slants(false)}</g>${dy ? `<g class="mo-xlinks" data-set="apart" aria-hidden="true">${slants(true)}</g>` : ''}`)
  return svg.replace('</svg>', `${labels}</svg>`)
}

/** Ozone's two Lewis structures from the Lewis engine: the best structure and its mirror (the double bond on the other
 *  side), with the double arrow chemists put between resonance structures. */
export function ozoneLewis(): string {
  const ref = solveStar('O', ['O', 'O'], 0)
  const best = ref ? bestStructures(ref)[0] : undefined
  if (!best) throw new Error('no Lewis structure for O3')
  const side = (i: number) => ({ el: 'O' as const, r: 15, order: best.orders[i]!, lone: best.termLone[i]!, fc: best.fcTerm[i]! })
  const one: LewisDrawing = { center: 'O', centerR: 15, lone: best.centerLone, fc: best.fcCenter, outer: [side(0), side(1)], charge: '' }
  const two: LewisDrawing = { ...one, outer: [side(1), side(0)] }
  return lewisFigure({ drawings: [one, two], mark: 'none', resonance: true }).replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
}

/** One π orbital of ozone (S31): three O atoms in a bent chain, an upright 2p lobe pair on each, sized by its share and
 *  signed (OZONE_COEF), and a node plane wherever the sign changes (through the middle atom when it has no lobe). */
export function piPicture(level: OzoneLevel, w = 132, h = 84): string {
  const c = OZONE_COEF[level]
  const xs = [w * 0.17, w * 0.5, w * 0.83]
  const ys = [h * 0.56, h * 0.44, h * 0.56]
  const len = h * 0.36
  const parts: string[] = []
  // node planes first, under the lobes: between two neighbors of opposite sign, or through an atom with no lobe
  const planes: number[] = []
  if (c[1] === 0) planes.push(xs[1]!)
  else for (let i = 0; i < 2; i++) if (Math.sign(c[i]!) !== Math.sign(c[i + 1]!)) planes.push((xs[i]! + xs[i + 1]!) / 2)
  // the molecule's plane, tilted away from the viewer: the chain lies in it and the 2p lobes stand up out of it (S31)
  parts.push(`<path class="mo-xplane" d="M${n(w * 0.02)} ${n(h * 0.7)}L${n(w * 0.86)} ${n(h * 0.7)}L${n(w * 0.98)} ${n(h * 0.32)}L${n(w * 0.14)} ${n(h * 0.32)}Z" fill="${color.ink2}" fill-opacity="0.08" stroke="${color.ink2}" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="3 3"/>`)
  for (const x of planes) parts.push(`<rect class="mo-xnode" x="${n(x - 2.5)}" y="2" width="5" height="${n(h - 4)}" rx="2" fill="${color.paper}" fill-opacity="0.3" stroke="${color.ink2}" stroke-width="1.25" stroke-dasharray="3 3"/>`)
  for (let i = 0; i < 3; i++) {
    const k = Math.abs(c[i]!) / Math.SQRT1_2
    const up = c[i]! > 0 ? '+' : '-'
    const down = up === '+' ? '-' : '+'
    if (k > 0) parts.push(`<g transform="translate(${n(xs[i]!)} ${n(ys[i]!)})">${lobe(len, -90, up, k)}${lobe(len, 90, down, k)}</g>`)
  }
  // the chain and the nuclei over the lobes
  parts.push(`<path d="M${n(xs[0]!)} ${n(ys[0]!)}L${n(xs[1]!)} ${n(ys[1]!)}L${n(xs[2]!)} ${n(ys[2]!)}" fill="none" stroke="${color.ink}" stroke-width="1.5" stroke-linecap="round"/>`)
  for (let i = 0; i < 3; i++) parts.push(`<circle cx="${n(xs[i]!)}" cy="${n(ys[i]!)}" r="3.5" fill="${color.ink}"/>`)
  return `<svg class="mo-xpic-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${parts.join('')}</svg>`
}

// ---------------------------------------------------------------------------------------------
// the stage

export function createExtras(env: Env): Stage {
  const { ctx } = env
  const a = ctx.actions
  const w = ctx.words
  let host: HTMLElement | null = null
  const sparks = createSparks(ctx.fx)
  /** The tray picture picked by a tap, waiting for a tap on a level (the keyboard's path too). */
  let picked: number | null = null
  /** What the last draw showed, so a reveal plays its film once. */
  let shown = { offset: false, filled: false, entry: '' }
  let drag: { pic: number; el: HTMLElement; x0: number; y0: number; moved: boolean } | null = null
  let dragged = false
  /** The fill's refused tap, as the line that says why (until the next move). */
  let refusal: 'w.x2.fill.full' | 'w.x2.fill.done4' | null = null

  const phone = () => env.phone()
  const room = () => {
    const width = Math.max(240, (host?.clientWidth ?? window.innerWidth) - (phone() ? 32 : 64))
    // a short phone (under 640 px) leaves the panel more, so a question and its controls fit under the screen (320x568)
    const panel = window.innerHeight < 640 ? SIZE.panelShort : SIZE.panelMin
    // held sideways the panel sits beside the screen, which then has the whole height
    const under = phone() && ctx.regions.panel.getBoundingClientRect().left < 40
    const height = under ? window.innerHeight - SIZE.topBar - panel - SIZE.pad : (host?.clientHeight ?? window.innerHeight) - 2 * SIZE.pad
    return { width, height }
  }

  // ---- X1
  function x1Html(s: State): string {
    const v = x1View(s, a)
    const frame = phone() ? { width: window.innerWidth, height: SIZE.phoneFrameH } : { width: SIZE.deskFrame, height: window.innerHeight }
    const l = layout(diagram(v.order), { ...frame, step: 'G3' })
    const r = room()
    const k = Math.max(0.6, Math.min(phone() ? 1 : 1.15, r.width / l.view.width, (r.height - (v.hetero ? SIZE.enRow : 0)) / l.view.height))
    const look = l.look
    // the sides' offset and the apart slants are in the DOM only once the question is settled (MO7)
    const dy = v.hetero && v.offset ? Math.round(l.pitch * 0.32) : 0
    // the electrons, as app-given arrows (a lone one at its orbital's left spot, as on the board)
    const aw = look.arrowHeadW + 3
    const arrows = v.filled
      ? l.levels
          .flatMap((lv, li) =>
            lv.orbitals.map((o) => {
              const c = v.fill[o.key]?.length ?? 0
              return Array.from({ length: c }, (_, i) => {
                const x = o.spots[c === 1 ? 0 : i]!
                const top = o.y - look.bar / 2 + look.arrowDrop - look.arrowH
                return `<span class="mo-fe mo-xe" style="left:${n(x - aw / 2)}px;top:${n(top)}px;--i:${li}">${arrowSvg(look, i === 0 ? 'up' : 'down', 'app')}</span>`
              }).join('')
            }),
          )
          .join('')
      : ''
    // the element tags ride with their atom's lines
    const tags = v.hetero
      ? l.tags.map((t, i) => `<span class="mo-xtag" data-xside="${i === 0 ? 'left' : 'right'}" style="--mo-xdy:${i === 0 ? -dy : dy}px">${tagHtml(i === 0 ? 'C' : 'N', t.x, t.y, t.w)}</span>`).join('')
      : l.tags.map((t) => tagHtml(v.species.slice(0, -1) as 'N', t.x, t.y, t.w)).join('')
    // a level is one target: the row's height, from its label to the end of its lines (a π pair is one level)
    const counts = (lv: (typeof l.levels)[number]) => lv.orbitals.reduce((m, o) => m + (v.fill[o.key]?.length ?? 0), 0)
    const name = (id: LevelId) => (v.hetero ? heteroLabel(id).text : levelName(id))
    const pickKey = s.screen === 'X1-cn' ? 'x1-cn' : 'x1-pick'
    const tagFor = (lv: LevelId): string => {
      const out: string[] = []
      if (v.homo && frontierOf(v)?.homo === lv) out.push(`<span class="mo-xft" data-ft="homo">${w.html('w.x1.tag.homo')}</span>`)
      if (v.lumo && frontierOf(v)?.lumo === lv) out.push(`<span class="mo-xft" data-ft="lumo">${w.html('w.x1.tag.lumo')}</span>`)
      return out.join('')
    }
    const wrong = v.open ? s.lastWrong[itemKey(pickKey, v.open)] : undefined
    const rows = l.levels
      .map((lv) => {
        const x1 = Math.min(lv.labelHit.x, ...lv.orbitals.map((o) => o.x1)) - 6
        const x2 = Math.max(...lv.orbitals.map((o) => o.x2)) + 8
        // at least 44 px on screen (DS §6.1 targets), centred on the row; rows closer than that overlap by the excess
        const th = Math.max(l.pitch, 44 / k)
        const box = `left:${n(x1)}px;top:${n(lv.y - th / 2)}px;width:${n(x2 - x1)}px;height:${n(th)}px`
        const label = w.text('w.x1.aria.level', { L: name(lv.level), electrons: w.plural(counts(lv), 'electron') })
        const isWrong = wrong?.kind === 'choice' && wrong.value === lv.level ? ' is-wrong' : ''
        const tag = tagFor(lv.level)
        // the tag sits on the level's own row, on paper over the dashes: at the lines' right end on desktop, left of the
        // label on a phone, where the rows are too close for it above the electrons (design gate r1 major 2)
        const xEnd = Math.max(...lv.orbitals.map((o) => o.x2))
        const tagEl = tag ? `<span class="mo-xftrow" data-side="${phone() ? 'left' : 'right'}" style="left:${n(phone() ? lv.label.x - 4 : xEnd + 8)}px;top:${n(lv.y)}px">${tag}</span>` : ''
        if (!v.open || env.ui.busy) return tagEl
        return `<button type="button" class="mo-xlevel${isWrong}" data-xlevel="${lv.level}" data-cue="level:${lv.level}" aria-label="${esc(label)}" style="${box}"></button>${tagEl}`
      })
      .join('')
    const en = v.hetero
      ? `<div class="mo-xen" aria-hidden="true"><span class="mo-xen-cap">${w.html('w.x1.el.cap')}</span><span class="mo-xen-chip" data-el="C">${w.html('w.x1.el.C')}</span><span class="mo-xen-chip" data-el="N">${w.html('w.x1.el.N')}</span></div>`
      : ''
    const aria = v.hetero ? `${w.text('w.x1.aria.cn')}${v.offset ? ` ${w.text('w.x1.aria.cn.offset')}` : ''}` : w.text('w.di.cap.mo', { S: v.species })
    return (
      `<figure class="mo-xfig" data-off="${v.offset ? 1 : 0}" data-open="${v.open ?? ''}">` +
      `<div class="mo-xfit" role="img" aria-label="${esc(aria.replace(/\^/g, ''))}" style="width:${n(l.view.width * k)}px;height:${n(l.view.height * k)}px">` +
      `<div class="mo-f2 mo-xdia"${v.hetero ? ' data-hetero' : ''} style="width:${l.view.width}px;height:${l.view.height}px;transform:scale(${n(k)})" data-k="${k}">${x1Svg(l, v.hetero, dy)}${tags}<div class="mo-xes">${arrows}</div>${rows}</div>` +
      `</div>${en}</figure>`
    )
  }

  // ---- X2
  function x2Html(s: State): string {
    const open = a.openPart(s)
    const places = nodePlaces(s, a)
    const taps = piTaps(s)
    const typed = settled(s, 'ozone', 'type')
    const nodesOpen = open?.id === 'nodes' && !env.ui.busy
    const fillOpen = open?.id === 'fill' && !env.ui.busy
    const typeOpen = open?.id === 'type' && !env.ui.busy
    const lewis = `<figure class="mo-xlewis"><figcaption class="mo-dicap">${w.html('w.x2.cap.lewis')}</figcaption><span class="mo-xlewis-pic" role="img" aria-label="${esc(w.text('w.x2.aria.lewis'))}">${ozoneLewis()}</span></figure>`
    const countOf = (lv: OzoneLevel) => taps.filter((t) => t === lv).length
    const nodesOf = (slot: Slot) => Object.entries(places).find(([, v]) => v === slot)?.[0]
    const wrongType = typeOpen ? s.lastWrong[itemKey('ozone', 'type')] : undefined
    // the last wrong map or fill, while the draft still holds it (the student's next move clears the mark)
    const lwN = s.lastWrong[itemKey('ozone', 'nodes')]
    const dN = s.draft[itemKey('ozone', 'nodes')]
    const wrongNodes = lwN?.kind === 'labels' && JSON.stringify(lwN) === JSON.stringify(dN) ? (lwN.map as Record<string, Slot>) : null
    const lwF = s.lastWrong[itemKey('ozone', 'fill')]
    const dF = s.draft[itemKey('ozone', 'fill')]
    const wrongFill = lwF?.kind === 'taps' && JSON.stringify(lwF) === JSON.stringify(dF) ? piFillCount(lwF.targets) : null
    const rows = [...SLOTS]
      .reverse()
      .map((slot) => {
        const lv = SLOT_LEVEL[slot]
        const k = countOf(lv)
        const given = !!s.answers[itemKey('ozone', 'fill')]?.given
        const e = Array.from({ length: k }, (_, i) => `<span class="mo-xpe">${arrowSvg(phone() ? LOOK_ARROW : LOOK_ARROW_DESK, i === 0 ? 'up' : 'down', given ? 'app' : 'student')}</span>`).join('')
        // a wrong fill marks the levels whose count is off until the next move (DS §4.6: the named electrons in straw)
        const fillWrong = fillOpen && wrongFill && wrongFill[lv] !== RIGHT_FILL[lv]
        const name = typed ? `<span class="mo-xlv-name">${w.html(`w.x2.lv.${lv}` as 'w.x2.lv.pi')}</span>` : '<span class="mo-xlv-name" aria-hidden="true"></span>'
        const aria = w.text(`w.x2.aria.level.${slot}` as 'w.x2.aria.level.low', { electrons: w.plural(k, 'electron') })
        const bar = fillOpen || typeOpen
          ? `<button type="button" class="mo-xbar${(wrongType?.kind === 'choice' && wrongType.value === lv) || fillWrong ? ' is-wrong' : ''}" data-xlevel="${lv}" data-cue="level:${lv}" aria-label="${esc(aria)}"><i class="mo-xbar-line" aria-hidden="true"></i><span class="mo-xpes">${e}</span></button>`
          : `<span class="mo-xbar" role="img" aria-label="${esc(aria)}"><i class="mo-xbar-line" aria-hidden="true"></i><span class="mo-xpes">${e}</span></span>`
        const has = nodesOf(slot)
        const pic = has !== undefined ? `<span class="mo-xpic is-placed" data-xpic="${has}" aria-label="${esc(w.text('w.x2.aria.pic', { nodes: w.plural(Number(has), 'node') }))}" role="img">${piPicture(NODE_LEVEL[Number(has)]!)}</span>` : ''
        const slotWrong = nodesOpen && wrongNodes && has !== undefined && wrongNodes[Number(has)] === slot && SLOTS[Number(has)] !== slot
        const slotEl = nodesOpen
          ? `<button type="button" class="mo-xslot${has !== undefined ? ' is-full' : ''}${slotWrong ? ' is-wrong' : ''}" data-xslot="${slot}" data-cue="level:${slot}" aria-label="${esc(aria)}">${pic}</button>`
          : `<span class="mo-xslot${has !== undefined ? ' is-full' : ''}">${pic}</span>`
        const remove = fillOpen && k > 0 ? `<button type="button" class="mb-btn mb-btn-soft mo-xremove" data-xremove="${lv}" aria-label="${esc(w.text('w.x2.aria.remove', { electrons: w.plural(k, 'electron') }))}">−</button>` : ''
        return `<div class="mo-xrow" data-slot="${slot}">${name}${bar}${remove}${slotEl}</div>`
      })
      .join('')
    const left = [0, 1, 2].filter((p) => places[p] === undefined)
    const order = (TRAY as readonly number[]).filter((p) => left.includes(p))
    const tray = nodesOpen && order.length
      ? `<div class="mo-xtray" role="group" aria-label="${esc(w.text('w.x2.aria.tray'))}">${order.map((p) => `<button type="button" class="mo-xpic${picked === p ? ' is-picked' : ''}" data-xpic="${p}" data-cue="label:n${p}" aria-label="${esc(w.text('w.x2.aria.pic', { nodes: w.plural(p, 'node') }))}" aria-pressed="${picked === p}"><span class="mo-xpic-in" data-bob>${piPicture(NODE_LEVEL[p]!)}</span></button>`).join('')}</div>`
      : ''
    const intro = open?.id === 'intro'
    const refuse = fillOpen && refusal ? `<p class="mo-xrefuse" role="status">${w.html(refusal)}</p>` : ''
    // a phone shows the Lewis structures only where a question reads them (the lead-in, the π count, the O–O bond
    // order), so the levels and the tray fit above the panel (design run 1 at 390x664)
    const showLewis = !phone() || !open || ['intro', 'count', 'bo'].includes(open.id)
    return `${showLewis ? lewis : ''}<div class="mo-xlevels${intro ? ' is-quiet' : ''}"><p class="mo-dicap">${w.html('w.x2.cap.levels')}</p><div class="mo-xaxis" aria-hidden="true"></div>${rows}</div>${refuse}${tray}`
  }

  /** The last markup drawn: a redraw with the same markup is skipped, so a film or a pop on the stage runs on. */
  let drawn = ''
  function draw(s: State) {
    if (!host) return
    const sc = s.screen
    const html = `<div class="mo-fstage mo-xs" data-screen="${sc}">${sc === 'X2-ozone' ? x2Html(s) : x1Html(s)}</div>`
    if (html === drawn && host.firstElementChild) return
    // the focus stays on the same control across a redraw (DS §4.13: the keyboard path keeps its place)
    const f = document.activeElement as HTMLElement | null
    const keep = f && host.contains(f) ? (['xpic', 'xslot', 'xlevel', 'xremove'] as const).map((k) => (f.dataset[k] !== undefined ? `[data-${k}="${f.dataset[k]}"]` : '')).find(Boolean) : ''
    drawn = html
    host.innerHTML = html
    if (keep) (host.querySelector<HTMLElement>(keep) ?? host.querySelector<HTMLElement>('[data-xpic], [data-xslot], [data-xlevel]'))?.focus({ preventScroll: true })
    // the cue reads the new targets once the screen has its height (part.ts fitPhone runs after the panel's paint)
    requestAnimationFrame(() => !ctx.signal.aborted && ctx.cue.wake())
  }

  /** The films a change plays once: the atoms' lines move apart (X1), the electrons pop in from the bottom. */
  function films(s: State) {
    if (!host || s.screen === 'X2-ozone') return
    const v = x1View(s, a)
    const entry = `${s.entry}|${s.species}|${s.screen}`
    if (entry !== shown.entry) shown = { offset: v.offset, filled: v.filled, entry }
    const fig = host.querySelector<HTMLElement>('.mo-xfig')
    if (!fig) return
    const still = env.tier() === 'still'
    if (v.offset && !shown.offset && !still) {
      // the reveal: the sides start level and move apart on `move` (DS §4.8 "Worked move" travel)
      fig.dataset.off = '0'
      void fig.offsetWidth
      requestAnimationFrame(() => {
        fig.dataset.off = '1'
      })
    }
    if (v.filled && !shown.filled && !still) for (const el of host.querySelectorAll<HTMLElement>('.mo-xe')) el.classList.add('is-in')
    shown.offset = v.offset
    shown.filled = v.filled
  }

  /** The right answer's moment (M-RIGHT's rule as practice/right.ts plays it, swappable for M-RIGHT's shared helper):
   *  the answered control pops over t.pop on `spring`, a mint flash, 6 butter sparks (Lite 3, Still none). The
   *  success haptic is part.ts's (commitFeel). */
  function rightMoment(el: Element | null) {
    if (!el || env.tier() === 'still') return
    const h = el as HTMLElement
    h.animate([{ scale: '0.9 0.86' }, { scale: '1.07 1.1', offset: 0.55 }, { scale: '1 1' }], { duration: motion.t.pop, easing: motion.ease.spring })
    h.classList.remove('mo-xflash')
    void h.offsetWidth
    h.classList.add('mo-xflash')
    const r = h.getBoundingClientRect()
    const box = ctx.fx.getBoundingClientRect()
    sparks.burst(r.left - box.left + r.width / 2, r.top - box.top + r.height / 2, sparkCount(6, env.tier()))
  }

  // ---- input
  const setDraft = (part: string, v: Answer) => env.set((x) => a.setDraft(x, { item: 'ozone', part }, v))
  function place(pic: number, slot: Slot) {
    const s = env.get()
    const map: Record<string, string> = {}
    for (const [k, v] of Object.entries(nodePlaces(s, a))) if (v && v !== slot && Number(k) !== pic) map[k] = v
    map[String(pic)] = slot
    picked = null
    setDraft('nodes', { kind: 'labels', map })
  }
  function unplace(slot: Slot) {
    const s = env.get()
    const map: Record<string, string> = {}
    for (const [k, v] of Object.entries(nodePlaces(s, a))) if (v && v !== slot) map[k] = v
    setDraft('nodes', { kind: 'labels', map })
  }
  function nudge(el: Element | null) {
    if (!el || env.tier() === 'still') return
    ;(el as HTMLElement).animate(motion.px.nudge.map((x) => ({ translate: `${x}px 0` })), { duration: motion.t.nudge, easing: motion.ease.ease })
  }

  function onClick(e: MouseEvent) {
    const s = env.get()
    if (!isExtrasScreen(s.screen) || env.ui.busy) return
    const t = e.target as HTMLElement
    const open = a.openPart(s)
    if (!open || open.kind !== 'ask') return
    const lvl = t.closest<HTMLElement>('[data-xlevel]')
    if (lvl && s.screen !== 'X2-ozone') return env.answer(open.ask, { kind: 'choice', value: lvl.dataset.xlevel! })
    if (s.screen !== 'X2-ozone') return
    if (lvl && open.id === 'type') return env.answer(open.ask, { kind: 'choice', value: lvl.dataset.xlevel! })
    const rm = t.closest<HTMLElement>('[data-xremove]')
    if (rm && open.id === 'fill') {
      refusal = null
      const taps = [...piTaps(s)]
      const i = taps.lastIndexOf(rm.dataset.xremove as OzoneLevel)
      if (i >= 0) taps.splice(i, 1)
      return setDraft('fill', { kind: 'taps', targets: taps })
    }
    if (lvl && open.id === 'fill') {
      const lv = lvl.dataset.xlevel as OzoneLevel
      const taps = piTaps(s)
      // a refused tap says why, in every tier (DS §4.5: Still shows the line with no motion)
      if (taps.length >= 4 || taps.filter((x) => x === lv).length >= 2) {
        refusal = taps.length >= 4 ? 'w.x2.fill.done4' : 'w.x2.fill.full'
        draw(env.get())
        return nudge(host?.querySelector(`[data-xlevel="${lv}"]`) ?? lvl)
      }
      refusal = null
      return setDraft('fill', { kind: 'taps', targets: [...taps, lv] })
    }
    if (open.id !== 'nodes') return
    if (dragged) return
    const pic = t.closest<HTMLElement>('.mo-xtray [data-xpic]')
    if (pic) {
      const p = Number(pic.dataset.xpic)
      picked = picked === p ? null : p
      return draw(s)
    }
    const slot = t.closest<HTMLElement>('[data-xslot]')
    if (slot) {
      const sl = slot.dataset.xslot as Slot
      if (picked !== null) return place(picked, sl)
      if (slot.classList.contains('is-full')) return unplace(sl)
      return nudge(slot)
    }
  }

  // a picture's drag (DS §4.1: press, carry, snap): it follows the finger and lands on the level it is let go over
  function onDown(e: PointerEvent) {
    const s = env.get()
    if (s.screen !== 'X2-ozone' || a.openPart(s)?.id !== 'nodes' || env.ui.busy) return
    const el = (e.target as HTMLElement).closest<HTMLElement>('.mo-xtray [data-xpic]')
    if (!el) return
    drag = { pic: Number(el.dataset.xpic), el, x0: e.clientX, y0: e.clientY, moved: false }
  }
  function onMove(e: PointerEvent) {
    if (!drag) return
    const dx = e.clientX - drag.x0
    const dy = e.clientY - drag.y0
    if (!drag.moved && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? motion.px.dragTouch : motion.px.dragMouse)) return
    drag.moved = true
    drag.el.classList.add('is-carried')
    drag.el.style.translate = `${n(dx)}px ${n(dy)}px`
    for (const sl of host?.querySelectorAll<HTMLElement>('[data-xslot]') ?? []) {
      const r = sl.getBoundingClientRect()
      sl.toggleAttribute('data-over', e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)
    }
  }
  function onUp(e: PointerEvent) {
    const d = drag
    if (!d) return
    if (!d.moved) {
      drag = null
      return
    }
    d.el.style.visibility = 'hidden'
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-xslot]')
    d.el.style.visibility = ''
    // the drag is over before the store changes (sync redraws only when no drag runs); the click that follows the
    // release belongs to the drag
    drag = null
    dragged = true
    setTimeout(() => {
      dragged = false
    })
    if (under) place(d.pic, under.dataset.xslot as Slot)
    else {
      d.el.classList.remove('is-carried')
      d.el.style.translate = ''
    }
  }

  function onPanel(e: MouseEvent) {
    const s = env.get()
    if (!isExtrasScreen(s.screen) || env.ui.busy) return
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-xact]')
    if (!b) return
    const open = a.openPart(s)
    if (!open || open.kind !== 'ask') return
    const key = a.askKey(open.ask)
    const act = b.dataset.xact
    const isBo = open.id === 'bo'
    const d = s.draft[key]
    const cur = d?.kind === 'number' ? d.value : isBo ? 1 : 0
    if (act === 'minus' || act === 'plus') {
      const step = isBo ? 0.5 : 1
      const max = isBo ? 3 : 20
      const nv = Math.max(0, Math.min(max, cur + (act === 'plus' ? step : -step)))
      if (nv === cur) return nudge(b)
      return env.set((x) => a.setDraft(x, open.ask, { kind: 'number', value: nv }))
    }
    if (act === 'clear') return setDraft('fill', { kind: 'taps', targets: [] })
    if (act === 'check') {
      if (open.id === 'count' || isBo) return env.answer(open.ask, { kind: 'number', value: cur })
      if (open.id === 'fill') return piTaps(s).length === 4 ? env.answer(open.ask, { kind: 'taps', targets: [...piTaps(s)] }) : nudge(b)
      if (open.id === 'nodes') {
        const map = Object.fromEntries(Object.entries(nodePlaces(s, a)).map(([k, v]) => [k, v!]))
        return Object.keys(map).length === 3 ? env.answer(open.ask, { kind: 'labels', map }) : nudge(b)
      }
    }
  }

  /** The text the student reads after an answer settles: its why-line, or its card. */
  function revealText(s: State, key: string): string[] {
    const p = a.partsOf(s).find((x) => a.askKey(x.ask) === key)
    const r = s.answers[key]
    if (!p || !r) return []
    if (r.right) return revealOf(s, p, r, a).map((l) => w.text(l.id, l.slots))
    const v = s.lastWrong[key] ?? r.answer
    const verdict = v ? a.judgeFound(s, p.ask, v) : null
    const last = verdict ? a.answerTryOf(verdict) : 3
    const c = v ? cardOf(s, p, v, Math.max(r.tries, last), last, a.frontierOf(s)) : null
    return c ? cardText(c, (id, sl) => w.text(id, sl)) : []
  }

  return {
    screens: EXTRAS_SCREENS,
    build(h, s) {
      host = h
      drawn = ''
      picked = null
      shown = { offset: false, filled: false, entry: '' }
      draw(s)
      films(s)
      h.addEventListener('click', onClick, { signal: ctx.signal })
      h.addEventListener('pointerdown', onDown, { signal: ctx.signal })
      window.addEventListener('pointermove', onMove, { signal: ctx.signal })
      window.addEventListener('pointerup', onUp, { signal: ctx.signal })
      // a cancelled touch is a drop over nothing: the picture goes back to the tray
      window.addEventListener('pointercancel', (e) => onUp(new PointerEvent('pointerup', { clientX: -1, clientY: -1, pointerType: e.pointerType })), { signal: ctx.signal })
      ctx.regions.panel.addEventListener('click', onPanel, { signal: ctx.signal })
    },
    sync(s) {
      if (drag) return
      draw(s)
      films(s)
    },
    async committed(key, s) {
      draw(s)
      films(s)
      const r = s.answers[key]
      if (!r) return
      // the right answer's control: the level tapped, the picture row, the fill, or the panel's control
      if (r.right) {
        const v = r.answer
        const part = key.split(':').pop()
        const el =
          part === 'homo' || part === 'lumo'
            ? host?.querySelector(`.mo-xft[data-ft="${part}"]`)
            : v?.kind === 'choice'
              ? (host?.querySelector(`[data-xlevel="${v.value}"]`)?.closest('.mo-xrow') ?? ctx.regions.panel.querySelector(`.mo-fpill[data-pill="${part}"]`))
              : part === 'nodes' || part === 'fill'
                ? host?.querySelector('.mo-xlevels')
                : ctx.regions.panel.querySelector('.mo-fcount')
        rightMoment(el ?? null)
      }
      // M-RIGHT's rule: the next question waits for the why-line (or a handed-over answer's card) to inflate, plus a read
      // pause of 600 ms and 8 ms per character past 60, at most 1.4 s (practice/right.ts readPause). Still: no wait.
      const lines = revealText(s, key)
      const len = lines.reduce((m, x) => m + x.length, 0)
      const pause = ms('practiceInflate') + Math.min(ms('practiceReadMax'), ms('practiceRead') + ms('practiceReadPerChar') * Math.max(0, len - 60))
      const lead = r.right ? SHOT.wordsAfterC : ms('coachCard')
      void env.wait(lead + pause).then(() => {
        if (ctx.signal.aborted) return
        env.ui.shown.add(`${key}#read`)
        env.repaint()
      })
      await env.wait(ms('verdictDelay'))
    },
    cue(s): CueSpec | null {
      if (!host) return null
      const open = a.openPart(s)
      if (!open || open.kind !== 'ask' || env.ui.busy) return null
      const panel = ctx.regions.panel
      if (s.screen !== 'X2-ozone' && (open.id === 'homo' || open.id === 'lumo')) {
        const els = [...host.querySelectorAll('[data-xlevel]')]
        const c = frontierOf(x1View(s, a))
        const right = open.id === 'homo' ? c?.homo : c?.lumo
        return { name: 'levels', glow: els, demo: { kind: 'taps', els: roundOf(els, (el) => (el as HTMLElement).dataset.xlevel === right) } }
      }
      if (open.id === 'nodes') {
        const pics = [...host.querySelectorAll('.mo-xtray [data-xpic]')]
        const slots = [...host.querySelectorAll('[data-xslot]')]
        if (!pics.length) {
          const check = panel.querySelector('[data-cue="check"]')
          return check ? { name: 'check', glow: [check], demo: { kind: 'point', el: check } } : null
        }
        // the hand carries the first picture to every level in turn, so the drag shows no answer
        return { name: 'labels', glow: pics, demo: { kind: 'drag', from: pics[0]!, to: slots } }
      }
      if (open.id === 'fill' || open.id === 'type') {
        const els = [...host.querySelectorAll('[data-xlevel]')]
        if (open.id === 'fill' && piTaps(s).length === 4) {
          const check = panel.querySelector('[data-cue="check"]')
          return check ? { name: 'check', glow: [check], demo: { kind: 'point', el: check } } : null
        }
        const right = open.id === 'type' ? 'nb' : 'pi'
        return { name: 'levels', glow: els, demo: { kind: 'taps', els: roundOf(els, (el) => (el as HTMLElement).dataset.xlevel === right) } }
      }
      const choices = [...panel.querySelectorAll('.mo-fchoice')]
      if (choices.length) return { name: 'choices', glow: choices, demo: { kind: 'none' } }
      const key = a.askKey(open.ask)
      const changed = !!s.draft[key]
      const el = panel.querySelector(changed ? '[data-cue="check"]' : '[data-cue="stepper:count"]')
      return el ? { name: changed ? 'check' : 'stepper:count', glow: [el], demo: { kind: 'point', el } } : null
    },
    stop() {
      host = null
      drag = null
    },
  }
}

/** A homonuclear level's name as the board writes it: 'σ*2p'. */
function levelName(id: LevelId): string {
  const star = id.endsWith('-star')
  return `${id.startsWith('pi') ? 'π' : 'σ'}${star ? '*' : ''}${id.includes('2s') ? '2s' : id.includes('1s') ? '1s' : '2p'}`
}
/** The HOMO and LUMO of what an X1 screen shows (its fill on its order). */
function frontierOf(v: { fill: Fill; order: MoOrder }): { homo: LevelId | null; lumo: LevelId | null } | null {
  return frontier(v.fill, v.order)
}
/** The π pictures in the tray, by their node count (actions.ts NODE_TRAY, never bottom to top or top to bottom). */
const TRAY = [2, 0, 1] as const
/** The arrows on ozone's levels: the board's phone arrow. */
const LOOK_ARROW = { arrowH: 18, arrowHeadW: 9, arrowShaftW: 3 }
/** Desktop: the board's desktop arrow (DS §3 Electron glyph). */
const LOOK_ARROW_DESK = { arrowH: 22, arrowHeadW: 11, arrowShaftW: 3.5 }
const RIGHT_FILL: Readonly<Record<OzoneLevel, number>> = { pi: 2, nb: 2, 'pi-star': 0 }
function piFillCount(t: readonly string[]): Record<OzoneLevel, number> {
  const f = { pi: 0, nb: 0, 'pi-star': 0 } as Record<OzoneLevel, number>
  for (const x of t) if (x in f) f[x as OzoneLevel]++
  return f
}
