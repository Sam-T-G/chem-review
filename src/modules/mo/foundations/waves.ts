// L1's wave sim and orbital view, the Waves tab, and L6's p pairs (M-FOUND, W4b; foundations.md §4.2, §4.7): three
// wave rows (wave B drags sideways), two atoms on an axis with their 1s discs and profiles, the sign flip, the node
// targets, the two result pictures with the label sort (F1-6), F1-I's pictures, and the p pairs with "See it in 3D".
// Every film plays on the director's clock (shot.ts runFilm) and moves only transform and opacity. While a prediction
// is open the waves and atoms hold still and the sum, the density and the labels are left out of the DOM (MO7).
import { curveOf, type Tier } from '../../../kit/motion'
import { SHOT, type BeatTable } from '../../../kit/shot'
import { createSparks, sparkCount } from '../../../kit/sparks-dom'
import { color, motion } from '../../../theme/tokens'
import type { State } from '../actions'
import { ms } from '../timing'
import { attr, focusWhenShown, refocusChip, roundOf, type CueSpec, type Env, type Stage } from './env'
import { discGlyphSvg, discHtml, lobe, lobeGlyph, orbitalLabel, profilePath, sumPath, waveShade, wavePath } from './look'
import { h4Frame, h4Html } from './h4'
import { foundPick, runFilm, span, type FoundShot } from './shot'
import { atomBall as ball } from '../diagram/glyphs'

const SPOTS = ['left-nucleus', 'halfway', 'right-nucleus', 'past-right'] as const
/** The tapped spot's verdict marks (W6 FD10): a check for right, a cross for wrong; mo.css shows the one that applies. */
const VERDICT_MARKS = '<svg class="mo-faxis-mark" data-mark="right" viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M4.5 9.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><svg class="mo-faxis-mark" data-mark="wrong" viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M5.5 5.5l7 7M12.5 5.5l-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'
const SPOT_WORD = { 'left-nucleus': 'w.f1-5.target.left', halfway: 'w.f1-5.target.half', 'right-nucleus': 'w.f1-5.target.right', 'past-right': 'w.f1-5.target.past' } as const
const n = (x: number) => Math.round(x * 100) / 100
/** The token curves the films run on (MO8; design r1: no linear moves). */
const EASE = curveOf(motion.ease.ease)
const SPRING = curveOf(motion.ease.spring)
const MOVE = curveOf(motion.ease.move)
/** Ids for the sign shading's clip paths, unique in the page. */
let clipId = 0
/** Under this |cos| the free sum counts as flat and its flat line shows. */
const FLAT = 0.05
/** Below this |cos| the free sum's crest is lower than its + and − marks, so mo.css hides them (COLORS review 1). */
const SIGN_LOW = 0.4
/** The row name's box at a row's top left (mo.css .mo-fwell-name: left 8, top 5, 13.5 px text, 1 px by 8 px padding). */
const ROW_NAME = { right: 84, bottom: 26 }

export function createWaves(env: Env): Stage {
  const { ctx } = env
  const a = ctx.actions
  let host: HTMLElement | null = null
  let W = 600
  let rowH = 120
  /** W6 design major 8: the Waves tab on a phone packs its rows, the H pair and "Flip the sign" into the
   *  board's height (part.ts fitPhone: the viewport less 254 px), so both atoms and the button show as the tab opens.
   *  Under 654 px tall the outline profile gives way (each phone's budget: 294 px at 375 x 548, 410 at 390 x 664).
   *  Held sideways (under 500 px tall: the board's column, about 277 px at 844 x 340) the rows are 36 px and the button
   *  sits at the right end of the pair's axis, with the atoms kept clear of it (far 30% of the width, not 36%). */
  let tight = false
  let side = false
  const TIGHT = { rowShort: 40, rowSide: 36, row: 56, viewH: 88, D: 56, profH: 56, profFrom: 654, farSide: 0.3 }
  /** How far apart the nuclei start, the drag's full travel (nucleiX, the atom drag). */
  const farX = () => Math.min(W * (side ? TIGHT.farSide : 0.36), 260)
  /** Wave B's offset in px (F1-2, the Waves tab), and the atoms' distance as a share of far (F1-3, the Waves tab). */
  let offset = 0
  let gap = 1
  let flipped = false
  // one spark pool for the whole part, made on the first build (code review 7)
  let sparks: ReturnType<typeof createSparks> | null = null
  /** True while a film runs: a store change then redraws after the film, never mid-shot (DS §5.1, §6.3; design r1). */
  let filming = false
  /** The part whose reveal film is running (its density is drawn for the film before its line lands). */
  let filmKey: string | null = null
  let dirty = false
  let dragging: null | { kind: 'wave' | 'atom'; x0: number; start: number; id: number } = null
  let freeSign: 1 | -1 = 1
  let sorting: { label: string; ghost: HTMLElement; id: number; x0: number; y0: number; moved: boolean } | null = null

  const tier = (): Tier => env.tier()
  const lambda = () => Math.max(120, Math.min(260, W / 3))
  // the sum is 2A, and with its 1.06 overshoot and the 5 px stroke it stays inside the well (design r1)
  const amp = () => rowH * 0.2
  const place = () => {
    const s = env.get()
    return { lesson: s.mode === 'waves' ? null : s.lesson, phase: s.mode === 'waves' ? null : (s.set ? (s.ladder[s.set]?.phase ?? null) : null), context: s.mode === 'waves' ? ('waves' as const) : ('step' as const) }
  }
  const masked = (s: State, what: 'sum' | 'density' | 'labels') => s.masked.includes(what)
  const frozen = (s: State) => !!a.openPart(s) && a.openPart(s)!.kind === 'ask'

  // ---- the wave rows (F1-1, F1-2, the Waves tab)
  function rowsHtml(s: State, live: 'none' | 'add' | 'cancel' | 'free', thumb = false): string {
    const w = ctx.words
    const lam = lambda()
    const A = amp()
    const well = (k: 'a' | 'b' | 'sum', inner: string, extra = '') => `<div class="mo-fwell" data-row="${k}" ${extra}><span class="mo-fwell-name">${w.html(`w.f1.row.${k}` as never)}</span>${inner}</div>`
    const svg = (cls: string, body: string) => `<svg class="mo-fwave ${cls}" viewBox="0 0 ${W} ${rowH}" width="${W}" height="${rowH}" aria-hidden="true">${body}</svg>`
    // the sign shading with its + and − marks (look.ts waveShade; COLORS, D-0048 rule 2)
    // a still row moves the + under its name down clear of the name (ROW_NAME); in a row that moves the name covers
    // whatever slides under it. F1-3's thumbnail is scaled so small that a mark would be a speck, and a fill with no mark
    // breaks D-0048 rule 2, so it draws the wave lines alone (COLORS review 8, 9; design gate r1 M1, r2 B1)
    const shade = (amp2: number, moves = false) => (thumb ? '' : waveShade(W, rowH, lam, amp2, `mo-fclip-${++clipId}`, { label: moves ? null : ROW_NAME }))
    const line = (amp2: number, cls: string, stroke: string, sw: number) => `<path class="${cls}" d="${wavePath(W, rowH, lam, amp2)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`
    const mid = `<line x1="0" x2="${W}" y1="${rowH / 2}" y2="${rowH / 2}" stroke="${color.inkDim}" stroke-opacity="0.6" stroke-width="1.5" stroke-dasharray="6 5"/>`
    const stroke = env.phone() ? 3 : 4
    // H1's riding dots (foundations.md F1-1 B beat): one on wave A, one on wave B and one in the sum row, joined by a tick
    const dots = live === 'add' || live === 'cancel'
    const dot = (k: string) => (dots ? `<span class="mo-frdot" data-dot="${k}" aria-hidden="true"></span>` : '')
    const rowA = well('a', svg('', mid + shade(A) + line(A, '', color.ink, stroke)) + dot('a'))
    // W6 code review blocker 1: while F1-2's drag is open wave B is a slider a keyboard can reach (onKey moves it)
    const keyB = !thumb && s.screen === 'F1-2' && a.openPart(s)?.id === 'drag' ? ` tabindex="0" role="slider" data-kbd="wave-b" aria-label="${attr(w.text('w.f1.row.b'))}" aria-valuetext="${attr(snapWord() || w.text('w.fo.f1-2.aria.between'))}"` : ''
    const rowB = well('b', `<div class="mo-fwave-b" data-cue="wave:b"${keyB} style="transform:translateX(${n(offset)}px)">${svg('', mid + shade(A, true) + line(A, '', color.ink, stroke))}</div><span class="mo-fsnap" aria-live="polite"></span>${dot('b')}`)
    let sum = ''
    if (masked(s, 'sum') || live === 'none') sum = well('sum', `<span class="mo-fq">?</span>`, 'data-masked="sum"')
    else {
      const c = Math.cos((Math.PI * 2 * offset) / lam / 2)
      const tx = offset / 2 + (c < 0 ? lam / 2 : 0)
      const body = live === 'cancel' ? `${mid}<line x1="0" x2="${W}" y1="${rowH / 2}" y2="${rowH / 2}" stroke="${color.grapeDeep}" stroke-width="5" stroke-linecap="round"/>` : `<g class="mo-fsum${live === 'free' && Math.abs(c) < SIGN_LOW ? ' is-low' : ''}" style="transform:translateX(${n(live === 'free' ? tx : 0)}px) scaleY(${n(live === 'free' ? Math.abs(c) : 1)});--sy:${n(live === 'free' ? Math.max(0.01, Math.abs(c)) : 1)}">${shade(A * 2, true)}${line(A * 2, 'mo-fsum-line', color.grapeDeep, 5)}</g>`
      // the butter glow behind the sum's peaks (F1-1 C: 0 → 0.8 → 0.3); it rests at 0.3 in the end frame
      const glow = live === 'add' ? `<span class="mo-fglow" aria-hidden="true"></span>` : ''
      // where the free sum scales to nothing (peak to trough) the flat result line stays drawn, as 'cancel' draws it
      // (PM check: F1-2's end frame had no A + B line); a drag fades it in and out with |c|
      const flatLine = live === 'free' ? `<rect class="mo-fsumflat" x="0" y="${rowH / 2 - 2.5}" width="${W}" height="5" rx="2.5" fill="${color.grapeDeep}" opacity="${Math.abs(c) < FLAT ? 1 : 0}"/>` : ''
      sum = well('sum', `${glow}${svg('mo-fsumsvg', (live === 'cancel' ? '' : mid) + flatLine + body)}<span class="mo-fcover" aria-hidden="true"></span><span class="mo-fcursor" aria-hidden="true"></span>${dot('sum')}${dots ? '<span class="mo-frtick" aria-hidden="true"></span>' : ''}`)
    }
    // (W6 FD9: the sum row's name sits at the bottom left, mo.css, so its + marks need no room under the name)
    // every well is W wide, the masked one too (design r1)
    return `<div class="mo-frows${frozen(s) ? ' is-frozen' : ''}" style="--row:${rowH}px;--w:${W}px">${rowA}${rowB}${sum}</div>`
  }

  // ---- the orbital view (F1-3 on, F1-I, the Waves tab)
  const discD = () => (tight ? TIGHT.D : env.phone() ? 70 : 96)
  function nucleiX(): [number, number] {
    const mid = W / 2
    const bond = discD() * 0.9
    const far = farX()
    const half = (bond + (far - bond) * gap) / 2
    return [mid - half, mid + half]
  }
  function orbitalHtml(s: State, o: { profile: boolean; flip: boolean; signs: readonly [1 | -1, 1 | -1]; drag: boolean; targets: boolean; bonded: boolean }): string {
    const [x1, x2] = nucleiX()
    const D = discD()
    const viewH = tight ? TIGHT.viewH : env.phone() ? 170 : 220
    const profH = tight ? TIGHT.profH : env.phone() ? (window.innerHeight < 700 ? 84 : 96) : 140
    const profile = o.profile && (!tight || window.innerHeight >= TIGHT.profFrom)
    const sign = (v: 1 | -1) => (v === 1 ? '+' : '-')
    // each atom in two layers: the disc (its fill and sign) under the density, the face above it (design r2)
    const atom = (side: 'left' | 'right', x: number, v: 1 | -1) =>
      `<div class="mo-fatomslot" data-side="${side}" style="transform:translateX(${n(x - D / 2)}px)">${discHtml(sign(v), D, false)}</div>`
    // the face and the disc's sign badge sit above the density, so every + and − reads at full ink (PM-2026-11-28 C2)
    const face = (side: 'left' | 'right', x: number, v: 1 | -1) =>
      `<div class="mo-fatomslot mo-fface" data-side="${side}" ${side === 'right' && o.drag ? 'data-cue="atom:right"' : ''}${side === 'right' && o.drag && s.screen === 'F1-3' ? atomKeys() : ''} style="transform:translateX(${n(x - D / 2)}px);width:${D}px;height:${D}px">${discGlyphSvg(sign(v), D)}<span class="mo-fball" data-bob>${ball('H')}</span></div>`
    const tick = o.bonded ? `<span class="mo-ftick" style="left:${n(W / 2)}px"></span>` : ''
    const density = !masked(s, 'density') && o.bonded ? densityHtml(o.signs) : ''
    const targets = o.targets
      ? SPOTS.map((k, i) => {
          const x = [x1, W / 2, x2, x2 + (x2 - x1) * 0.55][i]!
          // the ring sits on the axis's own x under the disc, so it never covers an atom's face (design r1)
          // the tapped spot keeps its picked ring; its verdict comes with the line (design r2)
          const tk = a.askKey(s.screen === 'F1-I' ? { item: 'F1-I', part: 'q2' } : { screen: 'F1-5', part: 'tap' })
          const tr = s.answers[tk]
          const picked = tr?.answer?.kind === 'taps' && tr.answer.targets.includes(k)
          const verdict = picked && env.ui.shown.has(tk) ? (tr!.right ? 'right' : 'wrong') : null
          const mark = picked ? ` is-picked${verdict ? ` is-${verdict}` : ''}` : ''
          // W6 FD10: the verdict is also a check or a cross in the ring and in the spot's name, never color alone
          return `<button type="button" class="mo-faxis${mark}" data-axis="${k}" data-cue="axis:${k}" style="left:${n(x)}px;top:${n(viewH / 2 + D / 2 - 4)}px;--up:${n(D / 2 + 4)}px" aria-pressed="${picked}" aria-label="${attr(spotName(k, verdict))}"><i></i>${VERDICT_MARKS}<span class="mo-faxis-label">${ctx.words.html(SPOT_WORD[k])}</span></button>`
        }).join('')
      : ''
    const flipBtn = o.flip && !env.ui.busy ? `<button type="button" class="mb-btn mb-btn-soft mo-fflip${side ? ' is-side' : tight ? ' is-row' : ''}" data-fact="flip" data-cue="flip"${tight ? '' : ` style="left:${n(x2)}px"`}>${ctx.words.html('w.f1-5.btn.flip')}</button>` : ''
    const prof = profile
      ? `<div class="mo-fprof" style="height:${profH}px">` +
        [x1, x2].map((x, i) => `<svg class="mo-fprof-c" data-side="${i ? 'right' : 'left'}" viewBox="0 0 ${W} ${profH}" width="${W}" height="${profH}" style="transform:translateX(${n(x - W / 2)}px) scaleY(${o.signs[i]})" aria-hidden="true"><path d="${profilePath(W, profH, W / 2, D * 0.45, 1)}" fill="none" stroke="${color.ink}" stroke-width="3" stroke-dasharray="${o.bonded ? '6 5' : 'none'}"/></svg>`).join('') +
        // with both signs the same the sum is all above the line: its label sits under the line at the flat right tail, clear
        // of the summit (PM-2026-11-28 C5)
        (o.bonded ? `<span class="mo-fown${o.signs[0] === o.signs[1] ? ' is-below' : ''}">${ctx.words.html('w.f1-4.outline')}</span>` : '') +
        (!masked(s, 'sum') && o.bonded ? `<svg class="mo-fprof-sum" viewBox="0 0 ${W} ${profH}" width="${W}" height="${profH}" aria-hidden="true"><path d="${sumPath(W, profH, [x1, x2], D * 0.45, o.signs)}" fill="none" stroke="${color.grapeDeep}" stroke-width="4"/></svg><span class="mo-fcover-l" aria-hidden="true"></span><span class="mo-fcover-r" aria-hidden="true"></span>` : '') +
        `<span class="mo-fprof-axis"></span></div>`
      : ''
    // tight: the button takes its own row under the pair (inside the view it sat on the right atom)
    return `<div class="mo-forb${frozen(s) ? ' is-frozen' : ''}${tight ? ' is-tight' : ''}" style="height:${viewH}px"><span class="mo-faxisline"></span>${tick}${atom('left', x1, o.signs[0])}${atom('right', x2, o.signs[1])}${density}${face('left', x1, o.signs[0])}${face('right', x2, o.signs[1])}${targets}${tight && !side ? '' : flipBtn}</div>${prof}${tight && !side ? flipBtn : ''}`
  }
  /** W6 code review blocker 1: F1-3's right atom as a slider a keyboard can reach (onKey moves it). */
  const atomKeys = () => ` tabindex="0" role="slider" data-kbd="atom-right" aria-label="${attr(ctx.words.text('w.fo.f1-3.aria.atom'))}" aria-valuetext="${attr(ctx.words.text(gap < 0.12 ? 'w.fo.f1-3.aria.bond' : 'w.fo.f1-3.aria.apart'))}"`
  /** A spot's name, with the verdict once it has landed (W6 FD10). */
  const spotName = (k: (typeof SPOTS)[number], verdict: 'right' | 'wrong' | null) => {
    const spot = ctx.words.text(SPOT_WORD[k])
    return verdict ? ctx.words.text(verdict === 'right' ? 'w.fo.f1-5.aria.right' : 'w.fo.f1-5.aria.wrong', { spot }) : spot
  }
  function densityHtml(signs: readonly [1 | -1, 1 | -1]): string {
    const [x1, x2] = nucleiX()
    const D = discD()
    if (signs[0] === signs[1]) return `<span class="mo-fdens mo-foval" style="left:${n(x1 - D * 0.55)}px;width:${n(x2 - x1 + D * 1.1)}px"></span>`
    return `<span class="mo-fdens mo-flobe" data-side="left" style="left:${n(x1 - D * 0.6)}px;width:${n((x2 - x1) / 2 + D * 0.45)}px"></span><span class="mo-fdens mo-flobe" data-side="right" style="left:${n(W / 2 + (x2 - x1) * 0.08)}px;width:${n((x2 - x1) / 2 + D * 0.45)}px"></span><span class="mo-fnode" style="left:${n(W / 2)}px"><span class="mo-fnode-word">${ctx.words.html('w.f1-5.node')}</span></span>`
  }

  // ---- F1-6's two pictures and the label sort
  function picturesHtml(s: State): string {
    const open = a.openPart(s)
    const masks = masked(s, 'labels') && open?.id === 'count'
    const named = !open || open.id !== 'count'
    const sorting3 = open?.id === 'sort' || !open
    const rec = s.answers[a.askKey({ screen: 'F1-6', part: 'sort' })]
    const placed = rec?.answer?.kind === 'labels' ? rec.answer.map : {}
    const chip = (l: string) => `<span class="mo-fchip" data-label="${l}">${ctx.words.html(`w.f1-6.sort.${l}` as never)}</span>`
    const pic = (k: 'added' | 'flipped') => {
      const body = masks ? `<span class="mo-fq">?</span>` : `<div class="mo-fminiorb">${k === 'added' ? `<span class="mo-fdens mo-foval"></span>` : `<span class="mo-fdens mo-flobe" data-side="left"></span><span class="mo-fdens mo-flobe" data-side="right"></span><span class="mo-fnode"></span>`}</div>`
      const name = named ? `<span class="mo-fname-chip">${ctx.words.html(k === 'added' ? 'w.f1-6.name.bonding' : 'w.f1-6.name.anti').replace(sorting3 ? /, .*$/ : /$^/, '')}</span>` : ''
      const labels = Object.entries(placed).filter(([, to]) => to === k).map(([l]) => chip(l)).join('')
      // W6 code review blocker 2: while a label is picked each picture is a place a keyboard can reach (Enter drops it)
      const keys = open?.id === 'sort' && env.ui.picked ? ` tabindex="0" role="button" aria-label="${attr(ctx.words.text('w.fo.f1-6.aria.zone', { label: ctx.words.text(`w.f1-6.sort.${env.ui.picked}` as never), name: ctx.words.text(k === 'added' ? 'w.f2-l.label.s' : 'w.f2-l.label.ss') }))}"` : ''
      return `<div class="mo-fpicture" data-zone="${k}" data-cue="label:${k}"${keys}>${body}${name}<div class="mo-fplaced">${labels}</div></div>`
    }
    // on a phone part 3 folds the 1s pair row and the arrows away (foundations.md §4.3 F1-6 part 3, the fold)
    // the arrows and their labels ("In phase", "Out of phase") name two ways: they draw only after the count is answered
    // (review B6, MO7)
    const counted = !!s.answers[a.askKey({ screen: 'F1-6', part: 'count' })] && env.ui.shown.has(a.askKey({ screen: 'F1-6', part: 'count' }))
    const arrows = counted ? `<div class="mo-farrows"><span>${ctx.words.html('w.f1-6.arrow.in')}</span><span>${ctx.words.html('w.f1-6.arrow.out')}</span></div>` : ''
    const pair = open?.id !== 'sort' || !env.phone() ? `<div class="mo-fpair">${discHtml('+', 36)}${discHtml('+', 36)}<span>${ctx.words.html('w.f1-6.pair')}</span></div>${arrows}` : ''
    const left = ['bonding', 'anti', 'node', 'density'].filter((l) => !placed[l])
    const tray = open?.id === 'sort' && !env.phone() ? `<div class="mo-ftray mo-flabels" data-zone="tray">${left.map((l, i) => `<button type="button" class="mo-fchip mo-fsortchip${env.ui.picked === l ? ' is-picked' : ''}" data-label="${l}" ${i === 0 ? 'data-cue="tray"' : ''}>${ctx.words.html(`w.f1-6.sort.${l}` as never)}</button>`).join('')}</div>` : ''
    // while the count is open one mask spans both picture places: two masks would count the answer (design r1, lead
    // ruling; foundations.md F1-6 "Frozen / masked")
    const pics = masks ? `<div class="mo-fpics2 is-masked"><div class="mo-fpicture mo-fmaskboth" data-masked="labels"><span class="mo-fq">?</span></div></div>` : `<div class="mo-fpics2">${pic('added')}${pic('flipped')}</div>`
    return `<div class="mo-fstage mo-f16" data-part="${open?.id ?? 'done'}">${pair}${pics}${tray}</div>`
  }

  // ---- the p pairs (F1-P1 to F1-P3, L6's p-pair picture)
  function pairOf(s: State): string {
    const open = a.openPart(s)
    if (s.screen === 'L6-pair') return a.pairOf('p-pair', '', a.setupOf(s))
    if (s.screen === 'F1-P3') {
      const done = ['a', 'b', 'c'].filter((p) => s.answers[a.askKey({ screen: 'F1-P3', part: p })])
      const cur = open && !open.id.includes('next') ? open.id : (done[done.length - 1] ?? 'a')
      return a.pairOf('F1-P3', cur)
    }
    const flippedNow = !!s.answers[a.askKey({ screen: s.screen!, part: 'flip' })]
    return a.pairOf(s.screen!, flippedNow ? 'p2' : 'p1')
  }
  function pHtml(s: State): string {
    const pair = pairOf(s)
    // W6 FD14: end to end the pair spans 4.25 lobe lengths, so on a narrow phone the lobes shrink to keep both outer
    // ends inside the stage (at 320 wide the outer lobes were clipped)
    const L = Math.min(env.phone() ? 72 : 100, (W - 8) / 4.25)
    const side = pair.startsWith('side')
    const none = pair === 'none'
    const flip = pair.endsWith('flip')
    const cx = W / 2
    const h = env.phone() ? 170 : 240
    const gapX = side ? (env.phone() ? 86 : 120) : L * 2 + L * 0.25
    const xL = cx - gapX / 2
    const xR = cx + gapX / 2 + (none ? L * 0.15 : 0)
    const orb = (x: number, dir: 'h' | 'v', signs: ['+' | '-', '+' | '-'], whichSide: 'left' | 'right') => {
      const [a1, a2] = dir === 'h' ? [0, 180] : [-90, 90]
      return `<g class="mo-fp" data-side="${whichSide}" transform="translate(${n(x)} ${n(h / 2)})">${lobe(L, a1, signs[0], 1, false)}${lobe(L, a2, signs[1], 1, false)}<circle r="3" fill="${color.ink}"/></g>`
    }
    // the lobes' sign glyphs in their own layer above the density (PM-2026-11-28 C2)
    const orbSigns = (x: number, dir: 'h' | 'v', signs: ['+' | '-', '+' | '-']) => {
      const [a1, a2] = dir === 'h' ? [0, 180] : [-90, 90]
      return `<g transform="translate(${n(x)} ${n(h / 2)})">${lobeGlyph(L, a1, signs[0])}${lobeGlyph(L, a2, signs[1])}</g>`
    }
    // end to end: + lobes face each other; side by side: + lobes up; flipped: the right orbital's signs swap
    const left = side ? orb(xL, 'v', ['-', '+'], 'left') : orb(xL, 'h', ['+', '-'], 'left')
    const rs: ['+' | '-', '+' | '-'] = side ? (flip ? ['+', '-'] : ['-', '+']) : flip ? ['+', '-'] : ['-', '+']
    const right = none ? orb(xR, 'v', ['-', '+'], 'right') : side ? orb(xR, 'v', rs, 'right') : orb(xR, 'h', rs, 'right')
    const signsL = side ? orbSigns(xL, 'v', ['-', '+']) : orbSigns(xL, 'h', ['+', '-'])
    const signsR = none ? orbSigns(xR, 'v', ['-', '+']) : orbSigns(xR, side ? 'v' : 'h', rs)
    // W6 FD4: at F1-P2's z beat π*2p's density, node, label and "See it in 3D" leave (they deflate while the turn film
    // starts, foundations.md §4.7 F1-P step 6), so no node line crosses the turned pair
    const zOn = s.screen === 'F1-P2' && !!s.answers[a.askKey({ screen: 'F1-P2', part: 'z' })]
    const reveal = !masked(s, 'density') && revealedP(s) && (!zOn || turning)
    const ans = a.pFive(pair as never)
    // the committing pick's density, node or zero outline is in the DOM while its film runs, so the film plays it
    // (design r2); the name and "See it in 3D" wait for the line at C + 120
    const dens = reveal || (filmKey !== null && !masked(s, 'density')) ? pDensity(ans, xL, xR, h, L) : ''
    const label = reveal && !masked(s, 'labels') ? `<span class="mo-fplabel">${orbitalLabel({ sigma: 'σ2p', 'sigma-star': 'σ*2p', pi: 'π2p', 'pi-star': 'π*2p', none: '' }[ans] ?? '', env.phone())}</span>` : ''
    const flipBtn = a.openPart(s)?.id === 'flip' && !env.ui.busy ? `<button type="button" class="mb-btn mb-btn-soft mo-fflip" data-fact="flip" data-cue="flip" style="left:${n(xR)}px">${ctx.words.html('w.f1-5.btn.flip')}</button>` : ''
    // each turned copy keeps its upright original's signs (the top lobe turns to the far one)
    const z = zOn ? `<g class="mo-fz">${orbTurn(xL, h, L, '-')}${orbTurn(xR, h, L, rs[0])}</g>` : ''
    const see = reveal && (!!s.screen?.startsWith('F1-P') || s.screen === 'L6-pair') && ans !== 'none' && !a.openPart(s)?.kind.includes('ask') ? `<button type="button" class="mb-btn mb-btn-quiet mo-fsee" data-fact="see3d" data-cue="see-3d" data-level="${ans === 'sigma' ? 'sigma2p' : ans === 'sigma-star' ? 'sigma2p-star' : ans === 'pi' ? 'pi2p' : 'pi2p-star'}">${ctx.words.html('w.f1-p.btn.3d')}</button>` : ''
    // the stage is the picture's own width, so the density spans sit over the lobes they belong to
    return `<div class="mo-fstage mo-fpp${frozen(s) ? ' is-frozen' : ''}" data-pair="${pair}" style="height:${h}px;width:${W}px">${dens}<svg class="mo-fpsvg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" aria-hidden="true"><line x1="0" x2="${W}" y1="${h / 2}" y2="${h / 2}" stroke="${color.ink2}" stroke-width="1.5" stroke-dasharray="4 4"/>${z ? `<g class="mo-fzorig" opacity="0.35">${left}${right}</g>${z}` : left + right}</svg>${z && !turning ? '' : `<svg class="mo-fpsvg mo-fpsigns" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" aria-hidden="true">${signsL}${signsR}</svg>`}${label}${flipBtn}${see}</div>`
  }
  /** A p orbital turned a quarter turn about the line between the nuclei, drawn on F0-3i's 45° perspective line: the far
   *  lobe (the upright top one, sign `top`) at 75% behind the near one (W6 FD4). The turn film moves the group's rotate
   *  from -45 (upright) to 0 and the far lobe's scale from 1/0.75 to 1; this is the end frame. */
  const orbTurn = (x: number, h: number, L: number, top: '+' | '-') =>
    `<g class="mo-fzturn" data-x="${n(x)}" data-y="${n(h / 2)}" transform="translate(${n(x)} ${n(h / 2)})"><g class="mo-fzfar">${lobe(L, -45, top, 0.75)}</g>${lobe(L, 135, top === '+' ? '-' : '+')}</g>`
  function pDensity(ans: string, xL: number, xR: number, h: number, L: number): string {
    const mid = (xL + xR) / 2
    if (ans === 'none') return `<span class="mo-fzero" style="left:${n(xR - L * 0.6)}px;top:${n(h / 2 - L * 0.6)}px;width:${n(L * 1.2)}px;height:${n(L * 1.2)}px"></span>`
    if (ans === 'sigma') return `<span class="mo-fdens mo-foval" style="left:${n(mid - L * 0.9)}px;width:${n(L * 1.8)}px;top:${n(h / 2 - L * 0.35)}px;height:${n(L * 0.7)}px"></span>`
    if (ans === 'pi') return `<span class="mo-fdens mo-foval" style="left:${n(xL - L * 0.3)}px;width:${n(xR - xL + L * 0.6)}px;top:${n(h / 2 - L * 1.05)}px;height:${n(L * 0.7)}px"></span><span class="mo-fdens mo-foval" style="left:${n(xL - L * 0.3)}px;width:${n(xR - xL + L * 0.6)}px;top:${n(h / 2 + L * 0.35)}px;height:${n(L * 0.7)}px"></span>`
    return `<span class="mo-fnode" style="left:${n(mid)}px"><span class="mo-fnode-word">${ctx.words.html('w.f1-5.node')}</span></span>`
  }
  /** W6 FD5: F1-2's flat-line strip stays as a reference thumbnail from F1-3 on (foundations.md F1-3 Board), at the
   *  stage's top left over the orbital view on F1-4 and F1-5, so H2.node's D beat can pulse it. */
  function refThumb(): string {
    return `<div class="mo-fthumb is-ref" aria-hidden="true">${rowsHtml({ ...env.get(), masked: [] }, 'cancel', true)}</div>`
  }
  /** The current pair's question is answered and its reveal has landed. */
  function revealedP(s: State): boolean {
    const keys = s.screen === 'L6-pair' ? [a.askKey({ item: 'p-pair' })] : s.screen === 'F1-P3' ? ['a', 'b', 'c'].map((p) => a.askKey({ screen: 'F1-P3', part: p })) : [a.askKey({ screen: s.screen!, part: s.answers[a.askKey({ screen: s.screen!, part: 'flip' })] ? 'p2' : 'p1' })]
    const open = a.openPart(s)
    if (s.screen === 'F1-P3') {
      const cur = open && !open.id.includes('next') ? null : keys.filter((k) => s.answers[k]).pop()
      return !!cur && env.ui.shown.has(cur)
    }
    return keys.some((k) => s.answers[k] && env.ui.shown.has(k))
  }

  // ---- one draw for the screen on display
  function draw(s: State) {
    if (!host) return
    W = Math.max(280, Math.min(900, host.clientWidth - (env.phone() ? 32 : 64)))
    // under 600 px tall the wells shrink so all three rows and the reveal fit without scrolling (design r2)
    const sc = s.screen
    tight = sc === 'waves' && env.phone()
    side = tight && window.innerHeight < 500
    rowH = tight ? (side ? TIGHT.rowSide : window.innerHeight < 600 ? TIGHT.rowShort : TIGHT.row) : env.phone() ? (window.innerHeight < 600 ? 72 : window.innerHeight < 700 ? 76 : 88) : 120
    const part = a.openPart(s)
    const settled = (p: string) => !!s.answers[a.askKey({ screen: sc!, part: p })]
    let html = ''
    if (sc === 'F1-1') html = rowsHtml(s, env.ui.shown.has(a.askKey({ screen: 'F1-1', part: 'pick' })) || (settled('pick') && !masked(s, 'sum')) ? 'add' : 'none')
    else if (sc === 'F1-2') html = rowsHtml(s, !settled('pick') ? 'none' : env.ui.shown.has(a.askKey({ screen: 'F1-2', part: 'pick' })) ? 'free' : 'cancel')
    else if (sc === 'F1-3') {
      html = `<div class="mo-fthumb">${rowsHtml({ ...s, masked: [] }, 'cancel', true)}</div>` + orbitalHtml(s, { profile: true, flip: false, signs: [1, 1], drag: !settled('drag'), targets: false, bonded: false })
    } else if (sc === 'F1-4') html = refThumb() + orbitalHtml(s, { profile: true, flip: false, signs: [1, 1], drag: false, targets: false, bonded: true })
    else if (sc === 'F1-5') html = refThumb() + orbitalHtml(s, { profile: true, flip: part?.id === 'flip', signs: [1, settled('flip') ? -1 : 1], drag: false, targets: part?.id === 'tap' || settled('tap'), bonded: true })
    else if (sc === 'F1-6') html = picturesHtml(s)
    else if (sc === 'F1-I') {
      const set = a.setupOf(s)
      const signs: [1 | -1, 1 | -1] = set === 'same-' ? [-1, -1] : set === 'anti-l' ? [-1, 1] : set === 'anti-r' ? [1, -1] : [1, 1]
      html = orbitalHtml(s, { profile: false, flip: false, signs, drag: false, targets: a.openPart(s)?.id === 'q2' || !!s.answers[a.askKey({ item: 'F1-I', part: 'q2' })], bonded: true })
    } else if (sc === 'waves') {
      html = rowsHtml({ ...s, masked: [] }, 'free') + `<div class="mo-fwavesorb">${orbitalHtml({ ...s, masked: dragging?.kind === 'atom' ? ['sum', 'density'] : [] }, { profile: true, flip: true, signs: [1, freeSign], drag: true, targets: false, bonded: gap < 0.05 })}</div>`
    } else if (sc === 'F1-P2' && (!!s.answers[a.askKey({ screen: 'F1-P2', part: 'h4' })] || h4Running)) html = h4Html(ctx, env.phone(), (host?.clientWidth ?? 999) < 346)
    else if (sc?.startsWith('F1-P') || sc === 'L6-pair') html = pHtml(s)
    // a keyboard user's slider keeps focus through the rebuild (W6 code review blocker 1)
    const act = document.activeElement as HTMLElement | null
    const kbd = act && host.contains(act) ? (act.dataset.kbd ?? null) : null
    host.innerHTML = `<div class="mo-fstage mo-fwaves${tight ? ' is-tight' : ''}" data-screen="${sc}">${html}</div>`
    if (kbd) host.querySelector<HTMLElement>(`[data-kbd="${kbd}"]`)?.focus({ preventScroll: true })
    const label = host.querySelector<HTMLElement>('.mo-fsnap')
    if (label) label.textContent = snapWord()
  }
  const snapWord = () => {
    const lam = lambda()
    const d = ((offset % lam) + lam) % lam
    const z = motion.px.hysteresis * 3
    return d < z || lam - d < z ? ctx.words.text('w.f1-2.snap.p2p') : Math.abs(d - lam / 2) < z ? ctx.words.text('w.f1-2.snap.p2t') : ''
  }

  // ---- input
  function onDown(e: PointerEvent) {
    swallow = false
    const s = env.get()
    const t = e.target as HTMLElement
    const chip = t.closest<HTMLElement>('.mo-fsortchip')
    if (chip && s.screen === 'F1-6') {
      const g = chip.cloneNode(true) as HTMLElement
      g.classList.add('mo-fghost')
      g.hidden = true
      ctx.fx.append(g)
      sorting = { label: chip.dataset.label!, ghost: g, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false }
      // fix7 (found F1-I T-LEAK in Still, 390x664, 390x844, 844x340): a finger's drag of a chip left its touch moves
      // uncancelled, and the browser then took the next tap after the drop (about 1 s) as the end of that gesture, with
      // no click: F1-6's own Next, pressed 0.5 s after the last drop, did nothing. The drag's moves are cancelled on the
      // chip itself, where every touch event of the drag goes (the drop redraws the panel before the touch's end)
      if (e.pointerType === 'touch') chip.addEventListener('touchmove', holdTouch, { passive: false, signal: ctx.signal })
      return
    }
    // W6 FD11: a press on the spots row names the spot a release takes (the nearest one) while the finger is down
    if (t.closest('[data-axis]') && host) {
      aiming = e.pointerId
      aimAt(e.clientX)
      return
    }
    const wave = t.closest('[data-cue="wave:b"], .mo-fwave-b')
    const canWave = (s.screen === 'F1-2' && (a.openPart(s)?.id === 'drag' || !a.openPart(s))) || s.screen === 'waves'
    if (wave && canWave) {
      dragging = { kind: 'wave', x0: e.clientX, start: offset, id: e.pointerId }
      ;(t as Element).setPointerCapture?.(e.pointerId)
      return
    }
    const atom = t.closest<HTMLElement>('.mo-fatomslot')
    if (atom && ((s.screen === 'F1-3' && a.openPart(s)?.id === 'drag') || s.screen === 'waves')) {
      dragging = { kind: 'atom', x0: e.clientX, start: gap, id: e.pointerId }
      atomSide = atom.dataset.side === 'left' ? -1 : 1
      ;(t as Element).setPointerCapture?.(e.pointerId)
      if (s.screen === 'waves') draw(s)
    }
  }
  /** A chip's drag cancels its own touch moves (fix7), so the first tap after the drop clicks. */
  function holdTouch(e: TouchEvent) {
    if (sorting && e.cancelable) e.preventDefault()
  }
  let atomSide = 1
  let aiming: number | null = null
  /** The spot nearest to x gets `is-aim` (its label shows), the others lose it (W6 FD11). */
  function aimAt(x: number | null) {
    if (!host) return
    const spots = [...host.querySelectorAll<HTMLElement>('[data-axis]')]
    const near = x === null ? null : spots.map((el) => { const r = el.getBoundingClientRect(); return { el, d: Math.abs(r.left + r.width / 2 - x) } }).sort((p, q) => p.d - q.d)[0]?.el
    for (const el of spots) el.classList.toggle('is-aim', el === near)
  }
  function onMove(e: PointerEvent) {
    if (aiming !== null && e.pointerId === aiming) return aimAt(e.clientX)
    if (sorting && e.pointerId === sorting.id) {
      if (Math.hypot(e.clientX - sorting.x0, e.clientY - sorting.y0) > motion.px.dragMouse) sorting.moved = true
      if (!sorting.moved) return
      const fx = ctx.fx.getBoundingClientRect()
      sorting.ghost.hidden = false
      const ride = e.pointerType === 'touch' ? motion.px.ride : 0
      sorting.ghost.style.transform = `translate(${e.clientX - fx.left - 40}px, ${e.clientY - fx.top - 20 - ride}px) scale(${env.scale()})`
      return
    }
    if (!dragging || e.pointerId !== dragging.id || !host) return
    const dx = (e.clientX - dragging.x0) / env.scale()
    if (dragging.kind === 'wave') {
      offset = dragging.start + dx
      const b = host.querySelector<HTMLElement>('.mo-fwave-b')
      if (b) b.style.transform = `translateX(${n(offset)}px)`
      const label = host.querySelector<HTMLElement>('.mo-fsnap')
      if (label) label.textContent = snapWord()
      const sum = host.querySelector<SVGGElement>('.mo-fsum')
      if (sum && env.get().screen !== 'F1-1') {
        const lam = lambda()
        const c = Math.cos((Math.PI * 2 * offset) / lam / 2)
        sum.style.transform = `translateX(${n(offset / 2 + (c < 0 ? lam / 2 : 0))}px) scaleY(${n(Math.abs(c))})`
        // the sum's + and − keep their shape (mo.css undoes the squash with --sy) and hide once the crest is too low
        // for them, so a squashed + never reads as a − (COLORS review 1)
        sum.style.setProperty('--sy', String(n(Math.max(0.01, Math.abs(c)))))
        sum.classList.toggle('is-low', Math.abs(c) < SIGN_LOW)
        host.querySelector('.mo-fsumflat')?.setAttribute('opacity', Math.abs(c) < FLAT ? '1' : '0')
      }
    } else {
      const far = farX() - discD() * 0.9
      gap = Math.max(0, Math.min(1, dragging.start + (atomSide * dx * 2) / Math.max(1, far)))
      const [x1, x2] = nucleiX()
      const D = discD()
      for (const el of host.querySelectorAll<HTMLElement>('.mo-fatomslot')) el.style.transform = `translateX(${n((el.dataset.side === 'left' ? x1 : x2) - D / 2)}px)`
      for (const el of host.querySelectorAll<SVGElement>('.mo-fprof-c')) el.style.transform = `translateX(${n((el.dataset.side === 'left' ? x1 : x2) - W / 2)}px) scaleY(${el.dataset.side === 'right' && env.get().screen === 'waves' ? freeSign : 1})`
    }
  }
  function onUp(e: PointerEvent) {
    if (aiming !== null && e.pointerId === aiming) {
      aiming = null
      aimAt(null)
    }
    if (sorting && e.pointerId === sorting.id) {
      const d = sorting
      sorting = null
      d.ghost.remove()
      if (!d.moved) return
      const ride = e.pointerType === 'touch' ? motion.px.ride : 0
      const zone = (document.elementFromPoint(e.clientX, e.clientY - ride) as HTMLElement | null)?.closest<HTMLElement>('[data-zone="added"], [data-zone="flipped"]')
      swallow = true
      if (zone) env.answer({ screen: 'F1-6', part: 'sort' }, { kind: 'labels', map: { [d.label]: zone.dataset.zone! } })
      return
    }
    if (!dragging || e.pointerId !== dragging.id) return
    const d = dragging
    dragging = null
    const s = env.get()
    if (d.kind === 'wave') {
      const lam = lambda()
      const z = lam / 4
      const rel = ((offset % lam) + lam) % lam
      if (s.screen === 'F1-2' && a.openPart(s)?.id === 'drag') {
        if (Math.abs(rel - lam / 2) < z) {
          offset = Math.round(offset / lam - 0.5) * lam + lam / 2
          ctx.feel('tick')
          env.set((x) => a.foundAct(x, 'drag'))
        } else offset = d.start
        draw(env.get())
      }
      return
    }
    if (gap < 0.12) {
      gap = 0
      ctx.feel('tick')
      if (s.screen === 'F1-3') env.set((x) => a.foundAct(x, 'drag'))
      if (s.screen === 'waves') void wavesCombine()
    }
    draw(env.get())
  }
  let swallow = false
  function onClick(e: MouseEvent) {
    if (swallow) {
      swallow = false
      return
    }
    const s = env.get()
    const t = e.target as HTMLElement
    const flip = t.closest('[data-fact="flip"]')
    if (flip) {
      if (s.screen === 'waves') {
        freeSign = freeSign === 1 ? -1 : 1
        draw(s)
        if (gap < 0.05) void wavesCombine()
        return
      }
      return void doFlip()
    }
    const see = t.closest<HTMLElement>('[data-fact="see3d"]')
    if (see) return env.set((x) => a.setView(x, { shape: see.dataset.level as never }))
    let ax = t.closest<HTMLElement>('[data-axis]')
    if (ax && host && e.detail > 0) {
      // (a key press on a focused spot keeps that spot) the spots can sit closer than 44 px on a phone: a tap anywhere on the row takes the nearest spot (design r1)
      const near = [...host.querySelectorAll<HTMLElement>('[data-axis]')].map((el) => {
        const r = el.getBoundingClientRect()
        return { el, d: Math.abs(r.left + r.width / 2 - e.clientX) }
      })
      ax = near.sort((p, q) => p.d - q.d)[0]?.el ?? ax
    }
    if (ax) {
      const part = a.openPart(s)
      if (s.screen === 'F1-5' && part?.id === 'tap') return env.answer({ screen: 'F1-5', part: 'tap' }, { kind: 'taps', targets: [ax.dataset.axis!] })
      if (s.screen === 'F1-I' && part?.id === 'q2') return env.answer({ item: 'F1-I', part: 'q2' }, { kind: 'taps', targets: [ax.dataset.axis!] })
      return
    }
    const chip = t.closest<HTMLElement>('.mo-fsortchip')
    if (chip) {
      env.ui.picked = env.ui.picked === chip.dataset.label ? null : chip.dataset.label!
      env.repaint()
      draw(s)
      // a pick by Enter or Space (detail 0): focus goes to the first place for the label (W6 code review blocker 2)
      if (e.detail === 0) (env.ui.picked ? host?.querySelector<HTMLElement>('[data-zone="added"][tabindex]') : ctx.regions.panel.querySelector<HTMLElement>(`.mo-fsortchip[data-label="${chip.dataset.label}"]`) ?? host?.querySelector<HTMLElement>(`.mo-fsortchip[data-label="${chip.dataset.label}"]`))?.focus({ preventScroll: true })
      return
    }
    const zone = t.closest<HTMLElement>('[data-zone="added"], [data-zone="flipped"]')
    if (zone && env.ui.picked && s.screen === 'F1-6') dropOn(zone, e.detail === 0)
  }
  function dropOn(zone: HTMLElement, byKey: boolean) {
    const l = env.ui.picked!
    env.ui.picked = null
    env.answer({ screen: 'F1-6', part: 'sort' }, { kind: 'labels', map: { [l]: zone.dataset.zone! } })
    if (byKey) refocusChip(ctx, () => host)
  }
  function onKey(e: KeyboardEvent) {
    const s = env.get()
    // a place for the picked label, reached by Tab: Enter or Space drops it (W6 code review blocker 2)
    const zone = (e.target as HTMLElement).closest<HTMLElement>('[data-zone="added"][tabindex], [data-zone="flipped"][tabindex]')
    if (zone && (e.key === 'Enter' || e.key === ' ') && env.ui.picked && s.screen === 'F1-6') {
      e.preventDefault()
      return dropOn(zone, true)
    }
    if ((e.target as HTMLElement).closest('.mo-fwave-b, .mo-fatomslot') === null) return
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    if (s.screen === 'F1-2' && a.openPart(s)?.id === 'drag') {
      offset = e.key === 'ArrowRight' ? lambda() / 2 : 0
      if (offset > 0) env.set((x) => a.foundAct(x, 'drag'))
      draw(env.get())
      if (offset > 0) focusWhenShown(ctx, nextControl)
    } else if (s.screen === 'F1-3' && a.openPart(s)?.id === 'drag') {
      gap = Math.max(0, Math.min(1, gap + (e.key === 'ArrowLeft' ? -0.25 : 0.25)))
      if (gap < 0.12) {
        gap = 0
        env.set((x) => a.foundAct(x, 'drag'))
        focusWhenShown(ctx, nextControl)
      }
      draw(env.get())
    }
  }

  /** What a keyboard user goes on to once the slider's move is done: the panel's next choice, Check or Next. */
  const nextControl = () => ctx.regions.panel.querySelector<HTMLElement>('.mo-fchoice, [data-fact="check"], [data-fact="next"]')
  async function doFlip() {
    const s = env.get()
    if (a.openPart(s)?.id !== 'flip') return
    const disc = host?.querySelector<HTMLElement>('.mo-fatomslot[data-side="right"] .mo-fdisc, .mo-fp[data-side="right"]')
    if (disc && tier() !== 'still') {
      await disc.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms('signFlip'), easing: motion.ease.ease }).finished.catch(() => undefined)
    }
    // no store write once the module has left (W6 code review minor 14)
    if (ctx.signal.aborted) return
    env.set((x) => a.foundAct(x, 'flip'))
    const after = host?.querySelector<HTMLElement>('.mo-fatomslot[data-side="right"] .mo-fdisc, .mo-fp[data-side="right"]')
    if (after && tier() !== 'still') after.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms('signFlip'), easing: motion.ease.spring })
  }

  /** The Waves tab: bring the atoms together and the sum and density draw with H2's short (same sign bloom, else node). */
  async function wavesCombine() {
    const pick = foundPick(freeSign === 1 ? 'H2.bloom' : 'H2.node', place(), tier())
    draw(env.get())
    // the film sets its start state before the first paint (the rest state is the end frame)
    paid = true
    bloomFrame(0, pick && pick.version !== 'end' ? ctx.shots.beats(pick) : null, freeSign === 1)
    await runFilm(ctx, pick, (t, b) => bloomFrame(t, b, freeSign === 1), { quiet: freeSign !== 1 })
  }

  // ---- the reveal films
  /** H1: the cursor sweeps the rows, the sum draws behind a moving cover, C lands it with a spring overshoot, a butter
   *  glow and 3 sparks from the highest peak (F1-1, F1-2; foundations.md F1-1 C, DS §5.2 H1). Infinity: the end frame,
   *  which is the CSS rest state with the inline values cleared. */
  /** H1's elements, looked up once per drawn stage rather than on every frame (W6 FD2: per-frame lookups). */
  let sweepEls: { cover: HTMLElement | null; cursor: HTMLElement | null; sum: SVGElement | null; glow: HTMLElement | null; rows: HTMLElement[]; dots: Record<string, HTMLElement | null>; tick: HTMLElement | null } | null = null
  function sweepParts() {
    const h = host!
    if (sweepEls && sweepEls.rows.every((r) => r.isConnected) && (!sweepEls.cover || sweepEls.cover.isConnected)) return sweepEls
    sweepEls = {
      cover: h.querySelector<HTMLElement>('.mo-fcover'),
      cursor: h.querySelector<HTMLElement>('.mo-fcursor'),
      sum: h.querySelector<SVGElement>('.mo-fsumsvg'),
      glow: h.querySelector<HTMLElement>('.mo-fglow'),
      rows: [...h.querySelectorAll<HTMLElement>('[data-row="a"] svg, [data-row="b"] .mo-fwave-b')],
      dots: { a: h.querySelector<HTMLElement>('[data-dot="a"]'), b: h.querySelector<HTMLElement>('[data-dot="b"]'), sum: h.querySelector<HTMLElement>('[data-dot="sum"]') },
      tick: h.querySelector<HTMLElement>('.mo-frtick'),
    }
    return sweepEls
  }
  function sweepFrame(t: number, b: BeatTable | null, add: boolean) {
    if (!host) return
    const { cover, cursor, sum, glow, rows, dots, tick: rtick } = sweepParts()
    if (!b || t === Infinity) {
      for (const el of [cover, cursor, sum, glow]) if (el) el.style.cssText = ''
      for (const el of host.querySelectorAll<HTMLElement>('[data-dot], .mo-frtick')) el.style.opacity = '0'
      for (const el of rows) {
        el.style.translate = ''
        el.style.opacity = add ? '' : '0.6'
      }
      return
    }
    const p = span(t, b.B, b.C - b.B)
    if (cover) cover.style.transform = `scaleX(${n(1 - p)})`
    // the dots ride the waves at the cursor through B: the height of B stacks on A at every point
    const x = p * W
    const lam = lambda()
    const A = amp()
    const yA = A * Math.sin((2 * Math.PI * x) / lam)
    const yB = A * Math.sin((2 * Math.PI * (x - offset)) / lam)
    const riding = t >= b.B && t < b.C
    const place2 = (k: string, y: number) => {
      const d = dots[k]
      if (!d) return
      d.style.opacity = riding ? '1' : '0'
      d.style.transform = `translate(${n(x - 4.5)}px, ${n(rowH / 2 - y - 4.5)}px)`
    }
    place2('a', yA)
    place2('b', yB)
    place2('sum', yA + yB)
    const tick = rtick
    if (tick) {
      const sm = yA + yB
      tick.style.opacity = riding ? '1' : '0'
      tick.style.transform = `translate(${n(x - 0.75)}px, ${n(rowH / 2 - Math.max(0, sm))}px) scaleY(${n(Math.max(0.01, Math.abs(sm)))})`
    }
    if (cursor) {
      cursor.style.opacity = t < b.C ? '0.7' : String(n(1 - EASE(span(t, b.C, motion.t.fade))))
      cursor.style.transform = `translateX(${n(p * W)}px)`
    }
    if (sum && add) {
      // C: scaleY 1.06 → 1 on spring (foundations.md F1-1 C)
      sum.style.transform = t >= b.C ? `scaleY(${n(1.06 - 0.06 * SPRING(span(t, b.C, b.D - b.C)))})` : ''
    }
    if (glow && add) {
      const up = EASE(span(t, b.C, (b.D - b.C) / 2))
      const down = EASE(span(t, b.C + (b.D - b.C) / 2, (b.D - b.C) / 2))
      glow.style.opacity = t < b.C ? '0' : String(n(0.8 * up - 0.5 * down))
    }
    if (add && t >= b.C && !paid) {
      paid = true
      // 3 butter sparks from the highest peak (DS §5.2 H1 edits), from the rect read before the film (no layout in a
      // frame; design r2)
      if (origin && sparks) sparks.burst(origin.x, origin.y, sparkCount(3, tier()))
    }
    // A: the two waves lift 4 px on ease; D: they settle back (foundations.md F1-1)
    const lift = t < b.B ? EASE(span(t, b.A, b.B - b.A)) : t < b.D ? 1 : 1 - EASE(span(t, b.D, b.end - b.D))
    for (const el of rows) {
      el.style.translate = add ? `0 ${n(-motion.px.lift * 2 * lift)}px` : ''
      if (!add && t >= b.C) el.style.opacity = String(n(1 - 0.4 * EASE(span(t, b.C, motion.t.fade))))
    }
  }
  /** H2: the sum sweeps in from both ends on ease, then the density blooms (same signs) or the node draws and two lobes
   *  bloom. The film sets the start state inline and runs it to the CSS rest state, which is the end frame: a redraw
   *  after the film keeps the sum, the density and the node (design r1 blocking). */
  function bloomFrame(t: number, b: BeatTable | null, bonding: boolean) {
    if (!host) return
    const covers = host.querySelectorAll<HTMLElement>('.mo-fcover-l, .mo-fcover-r')
    const dens = host.querySelectorAll<HTMLElement>('.mo-fdens')
    const node = host.querySelector<HTMLElement>('.mo-fnode')
    const thumb = !bonding && env.get().screen === 'F1-5' ? host.querySelector<HTMLElement>('.mo-fthumb.is-ref .mo-frows') : null
    if (!b || t === Infinity) {
      thumb?.style.removeProperty('opacity')
      for (const el of [...covers, ...dens, node])
        if (el) {
          el.style.removeProperty('opacity')
          el.style.removeProperty('transform')
        }
      return
    }
    const sweep = EASE(span(t, b.B, b.C - b.B))
    for (const c of covers) c.style.transform = `scaleX(${n(1 - sweep)})`
    const grow = span(t, b.C, ms('grow') + motion.t.quick)
    for (const d of dens) {
      d.style.opacity = String(n(0.85 * EASE(grow)))
      d.style.transform = `scale(${n(0.6 + 0.4 * SPRING(grow))})`
    }
    if (node) node.style.transform = `scaleY(${n(EASE(span(t, b.C, ms('grow'))))})`
    // (on the rows inside: the spotlight writes the thumbnail's own opacity)
    // F1-5 D: the flat-line thumbnail pulses once, 1 → 0.5 → 1 over 600 ms from 150 ms into D (1700 to 2300 in the full)
    if (thumb) thumb.style.opacity = String(n(1 - 0.5 * Math.sin(Math.PI * EASE(span(t, b.D + motion.st.count, motion.t.move)))))
    if (bonding && t >= b.C && !paid) {
      paid = true
      if (sparks && origin) sparks.burst(origin.x, origin.y, sparkCount(env.get().screen === 'F1-4' ? 6 : 0, tier()))
    }
  }
  /** H2.zero (F1-P3 (b), foundations.md §4.7): the two orbitals pulse once (0 to C), then the dashed "nothing forms"
   *  outline draws in from C on ease. The end frame is the CSS rest state. */
  function zeroFrame(t: number, b: BeatTable | null) {
    if (!host) return
    const zero = host.querySelector<HTMLElement>('.mo-fzero')
    const ps = host.querySelectorAll<SVGGElement>('.mo-fp')
    if (!b || t === Infinity) {
      zero?.style.removeProperty('opacity')
      zero?.style.removeProperty('transform')
      for (const p of ps) p.style.removeProperty('scale')
      return
    }
    const pulse = Math.sin(Math.PI * span(t, 0, b.C))
    for (const p of ps) p.style.scale = String(n(1 + 0.06 * pulse))
    const grow = EASE(span(t, b.C, b.D - b.C || motion.t.fade))
    if (zero) {
      zero.style.opacity = String(n(grow))
      zero.style.transform = `scale(${n(0.7 + 0.3 * grow)})`
    }
  }
  /** Where H2's sparks start, read once before the film (no layout read inside a frame; design r1). */
  let origin: { x: number; y: number } | null = null
  let paid = false
  let h4Running = false
  /** W6 FD4: F1-P2's z beat is playing its turn film (the first reveal is still drawn, to deflate). */
  let turning = false
  const ZKEY = 'screen:F1-P2:z'
  /** F1-P2's z beat (foundations.md §4.7 F1-P step 6, a worked move): at 0 π*2p's density, node, label and "See it in
   *  3D" deflate over t.fade; from t.fade a copy of each standing p orbital turns a quarter turn to the 45° line over
   *  t.enter on `move`, its far lobe 1 → 0.75, while the upright originals fade to 0.35; the line lands 120 ms after the
   *  turn. Next (H4) waits for the line. Lite plays the same; Still draws the end frame at once (W6 FD4). */
  async function playTurn() {
    const D = motion.t.fade
    const TURN = motion.t.enter
    const total = D + TURN + SHOT.wordsAfterC
    const line = () => {
      if (env.ui.shown.has(ZKEY)) return
      env.ui.shown.add(ZKEY)
      env.repaint()
    }
    if (tier() === 'still' || !host) {
      draw(env.get())
      line()
      return
    }
    turning = true
    env.ui.busy = true
    draw(env.get())
    const frame = (t: number) => {
      if (!host) return
      const out = EASE(span(t, 0, D))
      for (const el of host.querySelectorAll<HTMLElement>('.mo-fpp .mo-fdens, .mo-fpp .mo-fnode, .mo-fplabel, .mo-fsee')) {
        el.style.opacity = String(n(1 - out))
        el.style.scale = String(n(1 - 0.4 * out))
      }
      const q = MOVE(span(t, D, TURN))
      for (const g of host.querySelectorAll<SVGGElement>('.mo-fzturn')) {
        g.style.opacity = t < D ? '0' : ''
        g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) rotate(${n(-45 * (1 - q))})`)
        g.querySelector('.mo-fzfar')?.setAttribute('transform', `scale(${n((1 - 0.25 * q) / 0.75)})`)
      }
      const fade = EASE(span(t, D, motion.t.fade))
      const orig = host.querySelector<SVGGElement>('.mo-fzorig')
      // the group's own opacity attribute is the end's 0.35: from 1 to 0.35 means style 1/0.35 down to 1
      if (orig) orig.style.opacity = String(n(Math.min(1 / 0.35, (1 - 0.65 * fade) / 0.35)))
      const signs = host.querySelector<SVGElement>('.mo-fpsigns')
      if (signs) signs.style.opacity = String(n(1 - fade))
      if (t >= D + TURN + SHOT.wordsAfterC) line()
    }
    frame(0)
    filming = true
    dirty = false
    await new Promise<void>((resolve) => {
      const run = ctx.motion.tween(total, (p: number) => p, (p) => frame(p * total))
      void run.done.then(() => resolve(), () => resolve())
      ctx.signal.addEventListener('abort', () => resolve(), { once: true })
    })
    filming = false
    turning = false
    if (ctx.signal.aborted || !host) return
    env.ui.busy = false
    draw(env.get())
    dirty = false
    line()
    env.repaint()
  }
  /** F1-6's fold on a phone: one FLIP of the two picture cards from their old boxes, the pair row and arrows fading
   *  as they leave (foundations.md §4.3; 320 ms on ease; one frame in Lite and Still). */
  function fold(s: State) {
    if (!host) return draw(s)
    const before = [...host.querySelectorAll<HTMLElement>('.mo-fpicture')].map((e) => e.getBoundingClientRect())
    const gone = [...host.querySelectorAll<HTMLElement>('.mo-fpair, .mo-farrows')].map((e) => {
      const r = e.getBoundingClientRect()
      const c = e.cloneNode(true) as HTMLElement
      const fx = ctx.fx.getBoundingClientRect()
      c.style.cssText = `position:absolute;left:${r.left - fx.left}px;top:${r.top - fx.top}px;width:${r.width}px;margin:0;transform-origin:50% 0`
      return c
    })
    draw(s)
    if (tier() !== 'full') return
    for (const c of gone) {
      ctx.fx.append(c)
      void c.animate([{ opacity: 1, transform: 'scaleY(1)' }, { opacity: 0, transform: 'scaleY(0.6)' }], { duration: motion.t.fade, easing: motion.ease.ease }).finished.then(() => c.remove(), () => c.remove())
    }
    const after = [...host.querySelectorAll<HTMLElement>('.mo-fpicture')]
    after.forEach((e, i) => {
      const a0 = before[i]
      if (!a0) return
      const r = e.getBoundingClientRect()
      e.animate([{ transform: `translateY(${a0.top - r.top}px) scaleY(${a0.height / r.height})`, transformOrigin: '50% 0' }, { transform: 'none', transformOrigin: '50% 0' }], { duration: ms('foldFlip'), easing: motion.ease.ease })
    })
  }
  const H4KEY = 'screen:F1-P2:h4'
  async function playH4() {
    h4Running = true
    env.ui.busy = true
    draw(env.get())
    const pick = foundPick('H4', place(), tier())
    // the start state before the first paint (the CSS rest state is the end frame)
    if (host) h4Frame(host, 0, pick && pick.version !== 'end' ? ctx.shots.beats(pick) : null, env.phone())
    filming = true
    dirty = false
    await runFilm(ctx, pick, (t, b) => {
      if (host) h4Frame(host, t, b, env.phone())
      if (b && t >= b.C + SHOT.wordsAfterC && !env.ui.shown.has(H4KEY)) {
        env.ui.shown.add(H4KEY)
        env.repaint()
      }
      // Next starts its entrance at D (foundations.md §4.7 H4 row 2010); presses wait for the shot's end (part.ts next)
      if (b && t >= b.D && env.ui.busy) {
        env.ui.busy = false
        env.repaint()
      }
    }, { dim: () => [...ctx.regions.panel.querySelectorAll<HTMLElement>('.mo-piece:not(.mo-fpill)')] }).finally(() => {
      filming = false
    })
    if (ctx.signal.aborted) return
    env.ui.shown.add(H4KEY)
    h4Running = false
    env.ui.busy = false
    if (dirty) draw(env.get())
    dirty = false
    env.repaint()
  }

  /** Which film a committed part plays, and its shot. */
  function filmFor(s: State, key: string): { shot: FoundShot; frame: (t: number, b: BeatTable | null) => void; quiet?: boolean } | null {
    const sc = s.screen
    const rec = s.answers[key]
    if (sc === 'F1-1') return { shot: 'H1.add', frame: (t, b) => sweepFrame(t, b, true) }
    if (sc === 'F1-2' && key.endsWith(':pick')) return { shot: 'H1.cancel', frame: (t, b) => sweepFrame(t, b, false) }
    if (sc === 'F1-4') return { shot: 'H2.bloom', frame: (t, b) => bloomFrame(t, b, true) }
    if (sc === 'F1-5' && key.endsWith(':tap')) return { shot: 'H2.node', frame: (t, b) => bloomFrame(t, b, false) }
    if (sc === 'F1-I') {
      const anti = a.setupOf(s).startsWith('anti')
      if (key.endsWith(':q1') && anti) return null
      return { shot: anti ? 'H2.node' : 'H2.bloom', frame: (t, b) => bloomFrame(t, b, !anti), quiet: !rec?.right }
    }
    if (sc?.startsWith('F1-P') || sc === 'L6-pair') {
      const ans = a.pFive(pairOf(s) as never)
      const shot: FoundShot = ans === 'none' ? 'H2.zero' : ans.endsWith('-star') ? 'H2.node' : 'H2.bloom'
      if (shot === 'H2.zero') return { shot, frame: (t, b) => zeroFrame(t, b), quiet: !rec?.right }
      return { shot, frame: (t, b) => bloomFrame(t, b, shot === 'H2.bloom'), quiet: !rec?.right }
    }
    return null
  }

  return {
    screens: ['F1-1', 'F1-2', 'F1-3', 'F1-4', 'F1-5', 'F1-6', 'F1-I', 'waves', 'F1-P1', 'F1-P2', 'F1-P3', 'L6-pair'],
    build(h, s) {
      host = h
      offset = 0
      gap = s.screen === 'F1-3' || s.screen === 'waves' ? 1 : 0
      flipped = false
      env.ui.picked = null
      sparks ??= createSparks(ctx.fx)
      filming = false
      dirty = false
      draw(s)
      h.addEventListener('pointerdown', onDown, { signal: ctx.signal })
      // on a phone F1-6's label tray sits at the top of the panel (foundations.md §4.3 F1-6 part 3)
      ctx.regions.panel.addEventListener('pointerdown', onDown, { signal: ctx.signal })
      ctx.regions.panel.addEventListener('click', onClick, { signal: ctx.signal })
      window.addEventListener('pointermove', onMove, { signal: ctx.signal })
      window.addEventListener('pointerup', onUp, { signal: ctx.signal })
      h.addEventListener('click', onClick, { signal: ctx.signal })
      h.addEventListener('keydown', onKey, { signal: ctx.signal })
    },
    sync(s, before) {
      if (dragging) return
      // a store change during a film redraws once the film ends (no innerHTML rebuild mid-shot; design r1)
      if (filming) {
        dirty = true
        return
      }
      if (s.screen === 'F1-6' && env.phone() && a.openPart(s)?.id === 'sort' && a.openPart(before)?.id !== 'sort') return void fold(s)
      // H4 plays on the Next press after F1-P2's z beat (foundations.md §4.7)
      const h4 = a.askKey({ screen: 'F1-P2', part: 'h4' })
      if (s.screen === 'F1-P2' && s.answers[h4] && !before.answers[h4]) {
        void playH4()
        return
      }
      if (s.screen === 'F1-P2' && s.answers[ZKEY] && !before.answers[ZKEY]) {
        void playTurn()
        return
      }
      if (s.screen === 'F1-2' && s.answers[a.askKey({ screen: 'F1-2', part: 'drag' })] && offset === 0) offset = lambda() / 2
      draw(s)
    },
    async committed(key, s) {
      const f = filmFor(s, key)
      if (!f) return env.wait(SHOT.wordsAfterC)
      const pick = foundPick(f.shot, place(), tier())
      paid = false
      // the masks come off, the board draws the revealed parts under their covers, then the film runs
      filmKey = key
      draw(s)
      const b0 = pick ? ctx.shots.beats(pick) : null
      f.frame(0, b0)
      const sumRow = s.screen === 'F1-1' ? host?.querySelector('.mo-fsumsvg')?.getBoundingClientRect() : null
      const o = pick && pick.version !== 'end' ? (sumRow ?? host?.querySelector('.mo-ftick, .mo-fdens')?.getBoundingClientRect()) : null
      const fxr = o ? ctx.fx.getBoundingClientRect() : null
      // H2: the tick's or density's center; H1: the sum's highest peak (a quarter wave in, 2A above the line)
      origin = o && fxr ? (sumRow ? { x: o.left + (lambda() / 4) * env.scale() - fxr.left, y: o.top + (rowH / 2 - 2 * amp()) * env.scale() - fxr.top } : { x: o.left + o.width / 2 - fxr.left, y: o.top + o.height / 2 - fxr.top }) : null
      let shownAt = false
      filming = true
      dirty = false
      await runFilm(ctx, pick, (t, b) => {
        f.frame(t, b)
        if (!shownAt && (t === Infinity || (b && t >= b.C + SHOT.wordsAfterC))) {
          shownAt = true
          env.ui.shown.add(key)
          // the tapped spot takes its verdict with the line (F1-5, F1-I Q2)
          for (const el of host?.querySelectorAll<HTMLElement>('.mo-faxis.is-picked') ?? []) {
            const v = s.answers[key]?.right ? 'right' : 'wrong'
            el.classList.add(`is-${v}`)
            el.setAttribute('aria-label', spotName(el.dataset.axis as (typeof SPOTS)[number], v))
          }
          env.repaint()
        }
        // F1-5's second line once the first has settled (foundations.md F1-5 D: 1700 ms full, 950 ms in Lite)
        if (s.screen === 'F1-5' && !env.ui.shown.has(`${key}#2`) && (t === Infinity || (b && t >= b.D + motion.t.quick))) {
          env.ui.shown.add(`${key}#2`)
          env.repaint()
        }
        // M-RIGHT: a right answer's haptic is its moment's success (foundations/right.ts), so its film plays quiet
      }, { quiet: f.quiet || !!s.answers[key]?.right, dim: pick?.version !== 'full' ? undefined : () => (host ? [...host.querySelectorAll<HTMLElement>('.mo-fown, .mo-fprof-c, .mo-fthumb, .mo-fpair, .mo-farrows')] : []) }).finally(() => {
        filming = false
        filmKey = null
      })
      if (ctx.signal.aborted) return
      if (dirty && host) draw(env.get())
      dirty = false
    },
    cue(s): CueSpec | null {
      if (!host) return null
      const open = a.openPart(s)
      const q = (sel: string) => [...host!.querySelectorAll(sel)]
      if (!open) {
        const see = host.querySelector('[data-cue="see-3d"]')
        return see ? { name: 'see-3d', glow: [see], demo: { kind: 'none' } } : null
      }
      if (open.id === 'drag' && s.screen === 'F1-2') {
        const b = host.querySelector('[data-cue="wave:b"]')
        return b ? { name: 'wave:b', glow: [b], demo: { kind: 'drag', from: b, to: [b] } } : null
      }
      if (open.id === 'drag' && s.screen === 'F1-3') {
        const r = host.querySelector('[data-cue="atom:right"]')
        const l = host.querySelector('.mo-fface[data-side="left"]')
        return r && l ? { name: 'atom:right', glow: [r], demo: { kind: 'drag', from: r, to: [l] } } : null
      }
      if (open.id === 'flip') {
        const f = host.querySelector('[data-cue="flip"]')
        return f ? { name: 'flip', glow: [f], demo: { kind: 'point', el: f } } : null
      }
      if ((s.screen === 'F1-5' && open.id === 'tap') || (s.screen === 'F1-I' && open.id === 'q2')) {
        // every target, never starting or ending on halfway (DS §4.12, FD5)
        const all = SPOTS.map((k) => host!.querySelector<HTMLElement>(`[data-axis="${k}"]`)!).filter(Boolean)
        return { name: 'axes', glow: all, demo: { kind: 'taps', els: roundOf(all, (el) => el.dataset.axis === 'halfway') } }
      }
      if (s.screen === 'F1-6' && open.id === 'sort') {
        const first = host.querySelector('[data-cue="tray"]') ?? ctx.regions.panel.querySelector('[data-cue="tray"]')
        return first ? { name: 'tray', glow: [first], demo: { kind: 'drag', from: first, to: q('[data-zone="added"], [data-zone="flipped"]') } } : null
      }
      return null
    },
    stop() {
      sorting?.ghost.remove()
      sorting = null
      dragging = null
      host = null
      void flipped
    },
  }
}
