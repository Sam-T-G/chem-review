// Everything on screen that is not the 3D board: the guide panel, the electron counter, the atom
// tray and the buttons. Each region is rebuilt as an HTML string and only touched when it changes.
import { assess } from '../../chem/assess'
import { ELEMENTS, shellsOf, type El } from '../../chem/elements'
import { GROUPS, PROBLEMS, chargeLabel, chargeWord, formulaHtml, formulaText, speciesOf, totalElectrons, type Problem } from '../../chem/problems'
import { bondPolarity, courseEN } from '../../chem/polarity'
import { idealDirs, type V3 } from '../../chem/repulsion'
import { atomById, electronsOnBoard, sharedElectrons, shellCount, type Structure } from '../../chem/structure'
import { shapeOf, type ShapeInfo, type ShapeName } from '../../chem/vsepr'
import {
  ALL_TERMS,
  BIN_WORDS,
  GROUPS_VIEW_WORDS,
  FREE_POLAR_WORDS,
  bondKindsOn,
  freeBondLine,
  freeNetLine,
  geometryPicks,
  PICKS_NAME,
  geometryQuestion,
  groupsQuestion,
  shapeQuestion,
  twoAtomsLine,
  DIPOLE_WORDS,
  HYBRIDS,
  STEPS,
  aimWords,
  angleMarks,
  arrowCaption,
  arrowLabel,
  bondInstruction,
  bondQuestion,
  bondStatus,
  cap,
  checkChips,
  checkCoach,
  checkRows,
  drawingOf,
  elementsOf,
  finishedLine,
  finishedNotes,
  formalChargeSum,
  groupFacts,
  howTo,
  howToFree,
  hybridLabel,
  hybridQuestion,
  inventory,
  lower,
  middleChoices,
  middleNeeded,
  mixedOuter,
  netArrowLabel,
  netArrowQuestion,
  netQuestion,
  nextMove,
  pairWords,
  placeInstruction,
  placedCount,
  plainTerms,
  polarity,
  bondName,
  profile,
  sampleShape,
  shapeChoices,
  shapeInfoFor,
  shapeReadout,
  shellsWords,
  sigmaPiQuestion,
  termCard,
  termPieces,
  titleOf,
  totalSum,
  totalTally,
  type BondAnswer,
  type CheckRow,
  type Coach,
  type Hybrid,
  type Sample,
  type TallyReveal,
  type StepId,
  type TermId,
  type TermPicture,
} from './guide'
import { celebrate as throwPaper } from '../../kit/celebrate'
import { coachHtml } from '../../kit/coach'
import { ROUND, actOut, createCue, pose, sized, type CueFrame } from '../../kit/cue'
import { BUBBLES, ICON, ball, esc, fb as feedback } from '../../kit/html'
import { howBox } from '../../kit/howto'
import { f1, grow, lewisFigure as drawLewis, picAtom as kitPicAtom, picBox, picDots, picFrame, type LewisDrawing, type PicBox } from '../../kit/lewis-figure'
import { createPainter } from '../../kit/painter'
import { skyHtml } from '../../kit/sky'
import { createTermCard } from '../../kit/termcard'
import { createRich } from '../../kit/terms'
import { BALL } from '../../theme/balls'
import { cssVars } from '../../theme/tokens'
import { OPEN_PARTS, PARTS } from './parts'
import { Scene, type SceneInput } from './scene'
import * as store from './store'
import type { State } from './store'

export interface MountOptions {
  /** Leave the module (back to the app's list of modules). Shows a back button when given. */
  onExit?: () => void
  /** Problems the app already has down as finished. */
  solved?: string[]
  /** Called with every finished problem id each time one more is finished. */
  onSolved?: (ids: string[]) => void
  /** Called when something happens that a phone can answer with a tap of its motor. */
  onFeel?: (kind: Feel) => void
  /** The mode the module opens in. Left out: the mode it was last in (the guided steps the first time). */
  start?: store.Mode
}
export type Feel = 'land' | 'bond' | 'refuse' | 'done'

// moved to src/kit/ in K1 (W2); still exported from here so every Lewis file and test imports them as before
export { BUBBLES, ICON, ball, esc, howBox }

/** A feedback line, with its key terms marked (the line itself is the kit's, src/kit/html.ts). */
export const fb = (text: string | null | undefined, tone: 'info' | 'warn' | 'good') => feedback(text, tone, rich)

/** An atom's electron shells as rings around its symbol. The inner shells and their electrons
 *  are gray; the outer shell is the colored ring, with its electrons drawn like the ones on the board. */
function shellsFigure(el: El): string {
  const shells = shellsOf(el)
  const words = shellsWords(el)
  const gap = shells.length > 3 ? 11 : 13
  const radii = shells.map((_, i) => 24 + i * gap)
  const half = radii[radii.length - 1]! + 9
  // atoms with few shells are drawn larger, so the picture is about the same size for every atom
  const zoom = shells.length > 3 ? 1.05 : 1.3
  const ring = (r: number, n: number, outer: boolean) => {
    const dots = Array.from({ length: n }, (_, k) => {
      const a = (k / n) * Math.PI * 2 - Math.PI / 2
      return `<circle class="${outer ? 'mb-sh-e' : 'mb-sh-core'}" cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${outer ? 4.4 : 2.3}"/>`
    }).join('')
    return `<circle class="${outer ? 'mb-sh-outer' : 'mb-sh-inner'}" r="${r}"/>${dots}`
  }
  const ball = BALL[el]
  const key = `${words.inner ? `<li><i class="is-inner"></i>${esc(words.inner)}</li>` : ''}<li><i class="is-outer"></i>${esc(words.outer)}</li>`
  return `<figure class="mb-shells" data-el="${el}" data-outer="${shells[shells.length - 1]}">
    <svg viewBox="${-half} ${-half} ${half * 2} ${half * 2}" width="${Math.round(half * 2 * zoom)}" height="${Math.round(half * 2 * zoom)}" role="img" aria-label="${esc(words.label)}">
      ${shells.map((n, i) => ring(radii[i]!, n, i === shells.length - 1)).join('')}
      <circle class="mb-sh-nucleus" r="13" fill="#${ball.color.toString(16).padStart(6, '0')}"/>
      <text class="mb-sh-sym" y="${el.length > 1 ? 4 : 4.6}" font-size="${el.length > 1 ? 11.5 : 13.5}" fill="${ball.ink}">${el}</text>
    </svg>
    <ul class="mb-shells-key" aria-hidden="true">${key}</ul>
  </figure>`
}

/** How a molecule's total is built: a row for each kind of atom, with one ball for every atom of
 *  that kind and what each brings, a row for an ion's charge, and the total. `reveal` says how
 *  much is filled in: the atoms alone, then each row's sum, then the total. */
function tallyFigure(p: Problem, reveal: TallyReveal): string {
  const t = totalTally(p, reveal)
  const rows = t.rows
    .map((r) => {
      const atoms = r.el ? Array.from({ length: r.count }, () => ball(r.el!, 'is-small')).join('') : `<b class="mb-tally-charge">${esc(chargeWord(p.charge))}</b>`
      return `<li><span class="mb-tally-atoms">${atoms}</span><span class="mb-tally-text">${esc(r.text)}</span><span class="mb-tally-sum">${r.sum === null ? '' : esc(r.sum)}</span></li>`
    })
    .join('')
  return `<figure class="mb-tally" data-reveal="${reveal}" role="img" aria-label="${esc(t.label)}">
    <ul>${rows}</ul>
    <p class="mb-tally-total"><span>${esc(t.totalLabel)}</span><b>${esc(t.total)}</b></p>
  </figure>`
}

/** A wrong answer explained: what the answer is, why it does not fit, what to do next, and a picture when there is one. */
export const coach = (c: Coach | null | undefined, p?: Problem): string =>
  // the card is the kit's (src/kit/coach.ts); the pictures of an atom's shells and of a total are this module's
  c ? coachHtml(c, rich, (show) => (show.kind === 'shells' ? shellsFigure(show.el) : show.kind === 'tally' && p ? tallyFigure(p, show.reveal) : '')) : ''

// ---------------------------------------------------------------- key terms

/** The kit's rich() over this module's terms. It keeps the terms already highlighted on the screen being
 *  built, the ones this step leaves plain, and a running number that gives each highlighted word its own key. */
const richer = createRich<TermId>({ pieces: (text, plain = []) => termPieces(text, plain as TermId[]) })
/** A sentence as HTML. The first use of each key term on a screen is a button that opens the
 *  term's card. `seen` is the set a card or a list of hints keeps for itself. */
export function rich(text: string, seen?: Set<string>): string {
  return richer(text, seen)
}

// The picture helpers (f1, picDots, picBox, grow, picFrame) and the flat Lewis drawing are the kit's
// (src/kit/lewis-figure.ts). An atom's radius in a picture comes from its period, which only this module reads.
/** How big an atom is drawn in a card's picture. */
const picR = (el: El) => (ELEMENTS[el].period === 1 ? 12 : 16)
const picAtom = (el: El, x: number, y: number, r = picR(el)) => kitPicAtom(el, x, y, r)
/** A dipole arrow as the board draws one: a shaft, a head, and a short cross near its tail. */
function picArrow(x1: number, y1: number, x2: number, y2: number, kind: 'is-bond' | 'is-net'): string {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const ux = (x2 - x1) / len
  const uy = (y2 - y1) / len
  const head = kind === 'is-net' ? 10 : 7
  const bx = x2 - ux * head
  const by = y2 - uy * head
  const cx = x1 + ux * 6
  const cy = y1 + uy * 6
  const w = head * 0.6
  return `<g class="mb-pic-arrow ${kind}"><path d="M${f1(x1)} ${f1(y1)}L${f1(bx)} ${f1(by)}M${f1(cx - uy * 4.2)} ${f1(cy + ux * 4.2)}L${f1(cx + uy * 4.2)} ${f1(cy - ux * 4.2)}"/><path class="is-head" d="M${f1(x2)} ${f1(y2)}L${f1(bx - uy * w)} ${f1(by + ux * w)}L${f1(bx + uy * w)} ${f1(by - ux * w)}z"/></g>`
}
/** A sample's Lewis structure as the kit's drawing takes it: each atom with its radius, and an ion's charge. */
function lewisData(m: Sample, form: number): LewisDrawing {
  const d = drawingOf(m, form)
  return { center: d.center, centerR: picR(d.center), lone: d.lone, fc: d.fc, outer: d.outer.map((o) => ({ ...o, r: picR(o.el) })), charge: chargeLabel(m.charge) }
}
function lewisFigure(pic: Extract<TermPicture, { kind: 'lewis' }>): string {
  return drawLewis({ drawings: pic.samples.map((m, i) => lewisData(m, pic.forms?.[i] ?? 0)), mark: pic.mark, resonance: !!pic.forms, captions: pic.captions })
}

/** Two bonded atoms with the course table's electronegativity under each. The shared pair sits
 *  nearer the atom that pulls harder. */
function pairFigure(pic: Extract<TermPicture, { kind: 'pair' }>): string {
  const pol = bondPolarity(pic.a, pic.b)
  const L = 108
  const ra = picR(pic.a) + 3
  const rb = picR(pic.b) + 3
  const hiRight = pol.negative === pic.b
  const from = ra + 1.5
  const to = L - rb - 1.5
  const at = from + (to - from) * (hiRight ? 0.7 : 0.3)
  const below = Math.max(ra, rb) + 18
  let svg = `<line class="mb-pic-bond" x1="${f1(from)}" y1="0" x2="${f1(to)}" y2="0"/>${picDots(at, 0, { x: 1, y: 0 })}${picAtom(pic.a, 0, 0, ra)}${picAtom(pic.b, L, 0, rb)}`
  svg += `<text class="mb-pic-num" x="0" y="${below}">${courseEN(pic.a)}</text><text class="mb-pic-num" x="${L}" y="${below}">${courseEN(pic.b)}</text>`
  const box: PicBox = { x0: -ra - 16, x1: L + rb + 16, y0: -Math.max(ra, rb) - 3, y1: below + 5 }
  if (pic.arrow) {
    const y = box.y0 - 8
    svg += picArrow(hiRight ? 8 : L - 8, y, hiRight ? L - 8 : 8, y, 'is-bond')
    svg += `<text class="mb-pic-delta" x="${hiRight ? 0 : L}" y="${f1(y - 9)}">δ+</text><text class="mb-pic-delta" x="${hiRight ? L : 0}" y="${f1(y - 9)}">δ−</text>`
    box.y0 = y - 24
  }
  if (pic.sum) {
    svg += `<text class="mb-pic-sum" x="${L / 2}" y="${below + 22}">${esc(pic.sum)}</text>`
    box.y1 = below + 28
  }
  return picFrame(svg, box)
}

const rotX = (p: V3, a: number): V3 => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)]
const rotY = (p: V3, a: number): V3 => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)]
const rotZ = (p: V3, a: number): V3 => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]]
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit3 = (a: V3): V3 => {
  const len = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / len, a[1] / len, a[2] / len]
}
/** The textbook seats for a shape, turned so the drawing reads well on a page: x to the right, y
 *  up, z toward the reader. Lone pairs go to the top where the shape allows it, one bond comes
 *  toward the reader, and the whole thing is tipped forward a little. Bonded atoms first. */
function viewSeats(bonded: number, lonePairs: number, steep = false): V3[] {
  const seats = idealDirs(bonded, lonePairs) ?? []
  const n = bonded + lonePairs
  const deg = Math.PI / 180
  if (n <= 2) return seats
  if (n === 3) {
    // the three seats lie flat: turn their plane to face the reader, then put the lone pair, or the first atom, on top
    const flat = seats.map((p) => rotX(p, -90 * deg))
    const up = flat[lonePairs > 0 ? n - 1 : 0]!
    const turn = Math.PI / 2 - Math.atan2(up[1], up[0])
    return flat.map((p) => rotZ(p, turn))
  }
  if (n === 4) {
    const lone = seats.slice(bonded)
    const up = unit3(lone.length ? lone.reduce<V3>((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]) : seats[0]!)
    const ref = seats[lone.length ? 0 : 1]!
    const along = dot3(ref, up)
    const ex = unit3([ref[0] - along * up[0], ref[1] - along * up[1], ref[2] - along * up[2]])
    const ez: V3 = [ex[1] * up[2] - ex[2] * up[1], ex[2] * up[0] - ex[0] * up[2], ex[0] * up[1] - ex[1] * up[0]]
    const spin = (lonePairs === 2 ? 205 : 200) * deg
    // seen from higher up when arrows are drawn beside the bonds, so the bond that comes forward is long enough for one
    return seats.map((p) => rotX(rotY([dot3(p, ex), dot3(p, up), dot3(p, ez)], -spin), (steep ? 35 : 14) * deg))
  }
  // Five or six seats: the ones on the axis stay upright. The ring around the middle is turned so that no atom
  // sits straight in front of the middle atom, and tipped far enough forward to tell front from back.
  // With five seats a single lone pair goes to the left, and two lone pairs go to the left, front and back.
  const spin = (n === 5 ? (lonePairs === 2 ? 0 : 300) : 30) * deg
  return seats.map((p) => rotX(rotY(p, -spin), (n === 5 ? 28 : 30) * deg))
}

/** A molecule drawn in its 3D shape: nearer atoms larger and on top, lone pairs as pale lobes. */
function modelFigure(pic: Extract<TermPicture, { kind: 'model' }>): string {
  const d = drawingOf(pic.sample)
  const info = sampleShape(pic.sample)
  const seats = viewSeats(info.bonded, info.lonePairs, pic.arrows !== 'none' && info.lonePairs === 1)
  const S = 62
  const rc = picR(d.center)
  const box = picBox()
  grow(box, 0, 0, rc + 2)
  const items: { z: number; svg: string }[] = [{ z: 0, svg: picAtom(d.center, 0, 0) }]
  let over = ''
  const sum: V3 = [0, 0, 0]
  d.outer.forEach((o, i) => {
    const p = seats[i]!
    const x = p[0] * S
    const y = -p[1] * S
    const len = Math.hypot(x, y)
    const u = len > 1 ? { x: x / len, y: y / len } : { x: 0, y: 1 }
    const ro = picR(o.el) * (1 + 0.14 * p[2])
    grow(box, x, y, ro + 2)
    if (len > rc + ro) items.push({ z: p[2] / 2, svg: `<line class="mb-pic-bond" x1="${f1(u.x * (rc - 1))}" y1="${f1(u.y * (rc - 1))}" x2="${f1(x - u.x * (ro - 1))}" y2="${f1(y - u.y * (ro - 1))}"/>` })
    items.push({ z: p[2], svg: picAtom(o.el, x, y, ro) })
    const pol = bondPolarity(d.center, o.el)
    if (pic.arrows === 'none' || pol.kind === 'nonpolar') return
    const out = pol.negative === o.el ? 1 : -1
    for (let k = 0; k < 3; k++) sum[k]! += p[k]! * out * pol.tenths
    // the arrow runs beside the bond, between the two atoms, on the side that is higher on the page
    let nx = -u.y
    let ny = u.x
    if (ny > 0.01 || (Math.abs(ny) <= 0.01 && nx < 0)) {
      nx = -nx
      ny = -ny
    }
    const side = 13
    const a = rc
    const b = len - ro * 0.75
    if (b - a < 16) return
    const [s, e] = out === 1 ? [a, b] : [b, a]
    over += picArrow(u.x * s + nx * side, u.y * s + ny * side, u.x * e + nx * side, u.y * e + ny * side, 'is-bond')
    grow(box, u.x * a + nx * side, u.y * a + ny * side, 6)
    grow(box, u.x * b + nx * side, u.y * b + ny * side, 6)
  })
  for (let i = info.bonded; i < seats.length; i++) {
    const p = seats[i]!
    const x = p[0] * S * 0.64
    const y = -p[1] * S * 0.64
    grow(box, x, y, 12)
    items.push({ z: p[2] / 2, svg: `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1((Math.atan2(y, x) * 180) / Math.PI + 90)})"><ellipse class="mb-pic-lobe" rx="10" ry="6.6"/><circle class="mb-pic-dot" cx="-3.9" r="2.5"/><circle class="mb-pic-dot" cx="3.9" r="2.5"/></g>` })
  }
  if (pic.arrows === 'net') {
    const len = Math.hypot(sum[0], sum[1])
    if (len > 1e-6) {
      // the sum of the bond arrows, drawn beside the molecule so that it covers no atom
      const ux = sum[0] / len
      const uy = -sum[1] / len
      const px = Math.abs(ux) > Math.abs(uy) ? 0 : box.x1 + 20
      const py = Math.abs(ux) > Math.abs(uy) ? box.y1 + 20 : (box.y0 + box.y1) / 2
      over += picArrow(px - ux * 27, py - uy * 27, px + ux * 27, py + uy * 27, 'is-net')
      grow(box, px - ux * 27, py - uy * 27, 8)
      grow(box, px + ux * 27, py + uy * 27, 8)
    }
  }
  if (pic.angle && d.outer.length >= 2) {
    // the angle between the first two bonds, with the shape table's number beside it
    const flat = (p: V3) => {
      const len = Math.hypot(p[0], p[1]) || 1
      return { x: p[0] / len, y: -p[1] / len }
    }
    const a = flat(seats[0]!)
    const b = flat(seats[1]!)
    const r = rc + 9
    const mid = { x: a.x + b.x, y: a.y + b.y }
    const ml = Math.hypot(mid.x, mid.y) || 1
    over += `<path class="mb-pic-arc" d="M${f1(a.x * r)} ${f1(a.y * r)}A${r} ${r} 0 0 ${a.x * b.y - a.y * b.x > 0 ? 1 : 0} ${f1(b.x * r)} ${f1(b.y * r)}"/><text class="mb-pic-angle" x="${f1((mid.x / ml) * (r + 17))}" y="${f1((mid.y / ml) * (r + 17) + 4)}">${esc(info.angle)}</text>`
    grow(box, (mid.x / ml) * (r + 17), (mid.y / ml) * (r + 17), 18)
  }
  return picFrame(items.sort((p, q) => p.z - q.z).map((it) => it.svg).join('') + over, box)
}

/** The picture in a term's card, with its description for a screen reader. */
function termPicture(pic: TermPicture, label: string): string {
  const inner =
    pic.kind === 'shells' ? shellsFigure(pic.el) : pic.kind === 'table' ? periodicTable(new Set(pic.els), false) : pic.kind === 'lewis' ? lewisFigure(pic) : pic.kind === 'pair' ? pairFigure(pic) : modelFigure(pic)
  return `<div class="mb-term-pic" data-pic="${pic.kind}" role="img" aria-label="${esc(label)}">${inner}</div>`
}

// ---------------------------------------------------------------- panel pieces

function header(s: State): string {
  if (s.mode === 'free') {
    return `<header class="mb-head">${BUBBLES}<div><h1 class="mb-formula mb-formula-word">Free build</h1><p class="mb-name">Build any molecule or ion</p></div></header>`
  }
  const p = store.problemOf(s)
  // one atom of each kind in the molecule, in the order the formula names them
  const crew = `<span class="mb-crew" aria-hidden="true">${elementsOf(p).map((el) => ball(el)).join('')}</span>`
  return `<header class="mb-head">${BUBBLES}
    <div><h1 class="mb-formula" aria-label="${esc(formulaText(p))}">${formulaHtml(p)}</h1><p class="mb-name">${esc(titleOf(p))}</p></div>
    ${crew}
    <button class="mb-btn mb-btn-quiet mb-change" data-act="picker" data-key="picker" aria-expanded="${s.pickerOpen}">${ICON.swap}<span>Change molecule</span></button>
  </header>`
}

function picker(s: State): string {
  const groups = GROUPS.map((g) => {
    const items = PROBLEMS.map((p, i) => ({ p, i }))
      .filter(({ p }) => p.group === g)
      .map(({ p, i }) => {
        const done = s.solved.includes(p.id)
        return `<li><button class="mb-pick" data-act="pick" data-i="${i}" data-key="pick-${i}" ${i === s.problem ? 'aria-current="true"' : ''}>
          <span class="mb-pick-f">${formulaHtml(p)}</span><span class="mb-pick-n">${esc(titleOf(p))}</span>${done ? `<span class="mb-pick-done" title="Finished">${ICON.check}<span class="mb-sr">finished</span></span>` : ''}
        </button></li>`
      })
      .join('')
    return `<section><h3>${esc(g)}</h3><ul>${items}</ul></section>`
  }).join('')
  return `<div class="mb-picker" role="dialog" aria-label="Choose a molecule">
    <div class="mb-picker-top"><h2>Choose a molecule</h2><button class="mb-btn mb-btn-quiet" data-act="picker" data-key="picker-close">Close</button></div>
    ${groups}
  </div>`
}

function rail(s: State): string {
  const open = store.unlocked(s)
  const items = STEPS.map((step, i) => {
    const done = store.stepDone(step.id, s) && i < open
    const current = step.id === s.step
    const locked = i > open
    return `<li><button class="mb-rail-step" data-act="step" data-step="${step.id}" data-key="step-${step.id}" ${locked ? 'disabled' : ''} ${current ? 'aria-current="step"' : ''} data-done="${done}">
      <span class="mb-rail-dot">${done && !current ? ICON.check : i + 1}</span><span class="mb-rail-label">${step.label}</span>
    </button></li>`
  }).join('')
  return `<ol class="mb-rail" aria-label="Steps" style="--n:${STEPS.length};--p:${Math.min(open, STEPS.length - 1) / (STEPS.length - 1)}">${items}</ol>`
}

/** Main-group columns of the periodic table, periods 1 to 5, with the atoms in `mine` marked. */
export function periodicTable(mine: Set<string>, withValence: boolean): string {
  const groups = [1, 2, 13, 14, 15, 16, 17, 18]
  const rows = [
    ['H', '', '', '', '', '', '', 'He'],
    ['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'],
    ['Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar'],
    ['K', 'Ca', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr'],
    ['Rb', 'Sr', 'In', 'Sn', 'Sb', 'Te', 'I', 'Xe'],
  ]
  const head = `<tr><th scope="row">Group</th>${groups.map((g) => `<th scope="col">${g}</th>`).join('')}</tr>`
  const val = withValence ? `<tr class="mb-pt-val"><th scope="row">Valence electrons</th>${groups.map((_, i) => `<td>${i + 1}</td>`).join('')}</tr>` : ''
  const body = rows.map((r) => `<tr><th scope="row"></th>${r.map((sym) => `<td${mine.has(sym) ? ' class="is-mine"' : ''}>${sym}</td>`).join('')}</tr>`).join('')
  return `<figure class="mb-pt"><table><thead>${head}${val}</thead><tbody>${body}</tbody></table>${withValence ? '<figcaption>Helium is the exception in group 18: it has 2.</figcaption>' : ''}</figure>`
}

function hints(s: State): string {
  const shown = store.currentHints(s)
  if (!shown.length) return ''
  const p = store.problemOf(s)
  // the periodic table goes with the hints about one atom's count; the hints about the total have no table
  const table = s.step === 'count' && !store.totalNext(s) ? periodicTable(new Set<string>(elementsOf(p)), shown.length >= 2) : ''
  const seen = new Set<string>()
  return `<div class="mb-hints" data-k="hints" data-kv="">${shown.map((h) => `<p class="mb-hint">${ICON.hint}<span>${rich(h, seen)}</span></p>`).join('')}${table}</div>`
}

function stepCount(s: State, p: Problem): string {
  const c = s.count
  const els = elementsOf(p)
  const allRight = els.every((el) => c.right[el])
  const rows = els
    .map((el) => {
      const right = !!c.right[el]
      const n = c.answers[el] ?? 0
      const name = lower(el)
      return `<div class="mb-row" data-k="row-${el}" data-kv="${c.tries[el] ?? 0}" data-state="${right ? 'right' : c.feedback[el] && !c.changed[el] ? 'wrong' : 'idle'}">
        ${ball(el)}<span class="mb-row-name">${cap(name)}</span>
        ${
          right
            ? `<span class="mb-row-val" data-k="value-${el}">${n}</span><span class="mb-mark" data-ok="true">${ICON.check}<span class="mb-sr">correct</span></span>`
            : `<div class="mb-stepper" role="group" aria-label="Valence electrons of ${name}" data-cue="count-${el}">
                <button data-act="count" data-el="${el}" data-d="-1" data-key="dec-${el}" aria-label="One fewer for ${name}" ${n <= 0 ? 'disabled' : ''}>−</button>
                <output aria-live="polite" data-k="count-${el}">${n}</output>
                <button data-act="count" data-el="${el}" data-d="1" data-key="inc-${el}" aria-label="One more for ${name}" ${n >= 8 ? 'disabled' : ''}>+</button>
              </div>`
        }
      </div>${coach(c.feedback[el])}`
    })
    .join('')

  let total = ''
  if (allRight) {
    total = c.totalRight
      ? `<div class="mb-total is-right" data-k="total" data-kv="right"><p class="mb-total-big"><b data-k="total-value">${totalElectrons(p)}</b> valence electrons</p><p class="mb-eq">${esc(totalSum(p))} = ${totalElectrons(p)}</p></div>`
      : `<div class="mb-total" data-k="total" data-kv="open">
          <label for="mb-total">${formulaHtml(p)} has ${esc(inventory(p))}. How many valence electrons is that in total?</label>
          <div class="mb-total-row" data-cue="total">
            <input id="mb-total" class="mb-num" type="text" inputmode="numeric" autocomplete="off" maxlength="2" data-key="total" value="${c.total ?? ''}" />
            <button class="mb-btn mb-btn-soft" data-act="total-check" data-key="total-check">Check the total</button>
          </div>
          ${coach(c.totalFeedback, p)}
        </div>`
  }
  return `<p class="mb-body">${rich("Valence electrons are the electrons in an atom's outer shell. Set the number for each atom.")}</p>
    <div class="mb-rows" data-k="rows" data-kv="">${rows}</div>
    ${allRight ? '' : `<button class="mb-btn mb-btn-soft" data-act="count-check" data-key="count-check" data-cue="count-check">Check my counts</button>`}
    ${total}`
}

function stepPlace(s: State, p: Problem): string {
  let question = ''
  if (middleNeeded(p)) {
    const chips = middleChoices(p)
      .map((el) => {
        const picked = s.middle.pick === el
        const state = picked ? (s.middle.right ? 'right' : 'wrong') : 'idle'
        return `<button class="mb-choice" data-act="middle" data-el="${el}" data-key="mid-${el}" data-state="${state}" ${s.middle.right ? 'disabled' : ''}>${ball(el, 'is-small')}<span>${cap(lower(el))}</span></button>`
      })
      .join('')
    question = `<p class="mb-q">Which atom goes in the middle?</p><div class="mb-choices" data-cue="middle">${chips}</div>${s.middle.right ? fb(s.middle.text, 'good') : coach(s.middle.coach)}`
  }
  const ready = !middleNeeded(p) || s.middle.right
  const { placed, of } = placedCount(p, s.s)
  const done = placed === of
  return `${question}
    ${
      ready
        ? `<p class="mb-body">${rich(placeInstruction(p))}</p>
           ${done ? '' : howBox(howTo('place', p))}
           ${fb(done ? `All ${of} atoms are on the board, each with its own valence electrons.` : `${placed} of ${of} atoms on the board.`, done ? 'good' : 'info')}`
        : ''
    }`
}

function stepBond(s: State, p: Problem): string {
  const st = bondStatus(p, s.s)
  return `<p class="mb-body">${rich(bondInstruction(p))}</p>${st.done ? '' : howBox(howTo('bond', p))}${fb(st.text, st.tone)}`
}

export function checklist(rows: CheckRow[]): string {
  return `<ul class="mb-checks" data-k="checks" data-kv="" data-cue="checks">${rows
    .map(
      (r) =>
        `<li data-state="${r.state}"><span class="mb-mark" data-ok="${r.state === 'pass'}" data-wait="${r.state === 'wait'}">${r.state === 'pass' ? ICON.check : r.state === 'fail' ? ICON.cross : ''}</span><span>${rich(r.text)}<span class="mb-sr">${r.state === 'pass' ? ' (done)' : r.state === 'fail' ? ' (not yet)' : ''}</span></span></li>`,
    )
    .join('')}</ul>`
}

function stepCheck(s: State, p: Problem): string {
  const notes = finishedNotes(p, s.s)
  const done = store.stepDone('check', s)
  return `<p class="mb-body">${rich('Count the electrons around each atom. Shared electrons count for both atoms in the bond.')}</p>
    ${checklist(checkRows(p, s.s))}
    ${done ? fb(`This is the Lewis structure of ${p.name}.`, 'good') : coach(checkCoach(p, s.s))}
    ${done ? '' : howBox(howTo('check', p))}
    ${notes.map((n) => `<p class="mb-note">${rich(n)}</p>`).join('')}`
}

/** The table of what is known about the molecule. `more` adds rows under the shape's three (polarity, bonds, hybridization). */
/** The table of results for a finished molecule. `pair` names the two atoms of a molecule of two
 *  atoms, which has no middle atom: its table leaves out the electron groups. */
export function readout(p: Problem | null, center: El, info: ShapeInfo, mixed: boolean, more: { label: string; value: string }[] = [], tryIt = true, pair: [El, El] | null = null): string {
  const r = shapeReadout(p, center, info, mixed, pair)
  return `<dl class="mb-readout">
      <div><dt>${rich('Molecular geometry')}</dt><dd class="is-big">${rich(cap(r.shape))}</dd></div>
      <div><dt>${rich('Electron geometry')}</dt><dd>${rich(cap(r.arrangement))}</dd></div>
      ${r.groups ? `<div><dt>${rich('Electron groups')}</dt><dd>${esc(r.groups)}</dd></div>` : ''}
      <div><dt>${rich('Bond angle')}</dt><dd>${esc(r.angle)}</dd></div>
      ${more.map((row) => `<div><dt>${rich(row.label)}</dt><dd>${esc(row.value)}</dd></div>`).join('')}
    </dl>
    ${r.why ? `<p class="mb-note" data-k="readout-why" data-kv="">${rich(r.why)}</p>` : ''}
    ${tryIt && !info.diatomic ? '<p class="mb-body mb-try">Drag an atom or a lone pair, then let go. The other groups move out of the way.</p>' : ''}`
}

/** The atoms of the bonds in question with the course table's electronegativity under each. */
export function enStrip(els: El[]): string {
  return `<figure class="mb-en" data-k="en" data-kv=""><figcaption>${rich(DIPOLE_WORDS.table)}</figcaption><ul>${els
    .map((el) => `<li>${ball(el, 'is-small')}<span>${esc(cap(lower(el)))}</span><b>${courseEN(el)}</b></li>`)
    .join('')}</ul></figure>`
}
/** A small dipole arrow, beside the line that says how to draw one. */
const DRAW_ICON = '<svg class="mb-draw-icon" viewBox="0 0 34 16" aria-hidden="true"><path d="M3 8h24M8 3.5v9"/><path class="is-head" d="M31.5 8l-8-4.6v9.2z"/></svg>'
/** What the arrows on the board are. */
function dipoleKey(net: boolean): string {
  return `<ul class="mb-key" data-k="dipole-key" data-kv="${net}"><li><i class="is-bond"></i>${rich(DIPOLE_WORDS.bondKey)}</li>${net ? `<li><i class="is-net"></i>${rich(DIPOLE_WORDS.netKey)}</li>` : ''}</ul>`
}

function stepPolar(s: State, p: Problem): string {
  const m = polarity(s.s)
  if (!m) return `<p class="mb-body">Finish the Lewis structure first.</p>`
  const asked = store.bondAsked(s)
  let html = enStrip([...new Set([m.center.el, ...m.kinds.map((k) => k.terminal)])])
  // each kind of bond folds down to its answer once it is right, so the answers stay in view
  for (const k of m.kinds) {
    const a = s.polar.bonds[k.terminal]
    if (a?.right) html += fb(a.text, 'good')
    else if (k.terminal === asked) {
      // a polar bond is answered on the board, by drawing its arrow; a nonpolar bond with the button
      const q = bondQuestion(k.center, k.terminal)
      const none = `<button class="mb-choice" data-act="bond-polar" data-el="${k.terminal}" data-answer="nonpolar" data-key="pol-${k.terminal}-nonpolar" data-cue="no-arrow" data-state="${a?.pick === 'nonpolar' ? 'wrong' : 'idle'}">${esc(q.none)}</button>`
      html += `<p class="mb-q">${rich(q.ask)}</p><p class="mb-body mb-sub">${rich(q.sub)}</p><p class="mb-body mb-draw">${DRAW_ICON}<span>${rich(q.draw)}</span></p><div class="mb-choices">${none}</div>${coach(a?.coach)}`
    }
  }
  if (asked !== null) return html
  const net = s.polar.net
  const shown = m.bonds.some((b) => b.out !== 0)
  if (net.pick === null) {
    const q = netQuestion(p)
    const chips = q.choices.map((c) => `<button class="mb-choice" data-act="net-polar" data-polar="${c.polar}" data-key="net-${c.polar ? 'polar' : 'nonpolar'}" data-state="idle">${esc(c.label)}</button>`).join('')
    return `${html}${shown ? dipoleKey(false) : ''}<p class="mb-q">${rich(q.ask)}</p><p class="mb-body mb-sub">${rich(q.sub)}</p><div class="mb-choices" data-cue="net">${chips}</div>`
  }
  html += net.right ? fb(net.text, 'good') : coach(net.coach)
  if (!m.polar) return `${html}${shown ? dipoleKey(false) : ''}`
  // a polar molecule: the student draws the net dipole on the 3D model
  const arrow = s.polar.arrow
  if (arrow.right) return `${html}${fb(arrow.text, 'good')}${dipoleKey(true)}`
  const q = netArrowQuestion(p)
  return `${html}${dipoleKey(false)}<p class="mb-q">${rich(q.ask)}</p><p class="mb-body mb-draw is-net">${DRAW_ICON}<span>${rich(q.draw)}</span></p>${coach(arrow.coach)}`
}

function stepOrbitals(s: State, p: Problem): string {
  const o = s.orbitals
  const info = shapeInfoFor(s.s)
  const f = groupFacts(s.s)
  if (!info || !f) return `<p class="mb-body">Finish the Lewis structure first.</p>`
  const q = sigmaPiQuestion(p)
  if (!o.counts.right) {
    const row = (kind: 'sigma' | 'pi', label: string, n: number) => `<div class="mb-row" data-k="row-${kind}" data-kv="${o.counts.tries}" data-state="idle">
        <span class="mb-row-name">${esc(label)}</span>
        <div class="mb-stepper" role="group" aria-label="${esc(label)}">
          <button data-act="bond-count" data-kind="${kind}" data-d="-1" data-key="dec-${kind}" aria-label="One fewer" ${n <= 0 ? 'disabled' : ''}>−</button>
          <output aria-live="polite" data-k="count-${kind}">${n}</output>
          <button data-act="bond-count" data-kind="${kind}" data-d="1" data-key="inc-${kind}" aria-label="One more" ${n >= 9 ? 'disabled' : ''}>+</button>
        </div>
      </div>`
    return `<p class="mb-q">${rich(q.ask)}</p><p class="mb-body mb-sub">${rich(q.sub)}</p>
      <div class="mb-rows" data-k="rows" data-kv="" data-cue="bond-counts">${row('sigma', q.sigma, o.sigma)}${row('pi', q.pi, o.pi)}</div>
      <button class="mb-btn mb-btn-soft" data-act="bonds-check" data-key="bonds-check">${esc(q.check)}</button>
      ${coach(o.counts.coach)}`
  }
  if (!o.hybrid.right) {
    const chips = HYBRIDS.map((h) => `<button class="mb-choice is-num" data-act="hybrid" data-h="${h}" data-key="hyb-${h}" data-state="${o.hybrid.pick === h ? 'wrong' : 'idle'}">${esc(hybridLabel(h))}</button>`).join('')
    return `${fb(o.counts.text, 'good')}<p class="mb-q">${rich(hybridQuestion(p.center))}</p><div class="mb-choices" data-cue="hybrid">${chips}</div>${coach(o.hybrid.coach)}`
  }
  return `${fb(o.counts.text, 'good')}${fb(o.hybrid.text, 'good')}${readout(p, p.center, info, mixedOuter(s.s), profile(p, s.s), false)}${fb(finishedLine(p), 'good')}`
}


function stepShape(s: State, p: Problem): string {
  const info = shapeInfoFor(s.s)
  if (!info) return `<p class="mb-body">Finish the Lewis structure first.</p>`
  const sh = s.shape
  // each question folds down to its answer once it is settled, so the result stays in view
  if (!sh.groupsRight) {
    const q = groupsQuestion(p.center)
    const groupChips = [2, 3, 4, 5, 6]
      .map((n) => `<button class="mb-choice is-num" data-act="groups" data-n="${n}" data-key="grp-${n}" data-state="${sh.groups === n ? 'wrong' : 'idle'}">${n}</button>`)
      .join('')
    return `<p class="mb-q">${rich(q.ask)}</p>
      <p class="mb-body mb-sub">${rich(q.sub)}</p>
      <div class="mb-choices" data-cue="groups">${groupChips}</div>
      ${coach(sh.groupsCoach)}`
  }
  if (!sh.geometryRight) {
    // the electron geometry: the student picks until it is right, and a wrong pick stays marked
    const q = geometryQuestion(p.center)
    const chips = geometryPicks(info)
      .map((name) => `<button class="mb-choice" data-act="geometry" data-name="${name}" data-key="geo-${name}" data-state="${sh.geometry === name ? 'wrong' : 'idle'}">${cap(name)}</button>`)
      .join('')
    return `${fb(sh.groupsFeedback, 'good')}
      <p class="mb-q">${rich(q.ask)}</p>
      <p class="mb-body mb-sub">${rich(q.sub)}</p>
      <div class="mb-choices" data-cue="geometry"><span class="mb-choices-name">${PICKS_NAME.geometry}</span>${chips}</div>
      ${coach(sh.geometryCoach)}`
  }
  if (!sh.pick) {
    const q = shapeQuestion(p.center)
    const chips = shapeChoices(info)
      .map((name) => `<button class="mb-choice" data-act="shape" data-name="${name}" data-key="shp-${name}" data-state="idle">${cap(name)}</button>`)
      .join('')
    return `${fb(sh.groupsFeedback, 'good')}${fb(sh.geometryFeedback, 'good')}
      <p class="mb-q">${rich(q.ask)}</p>
      <p class="mb-body mb-sub">${rich(q.sub)}</p>
      <div class="mb-choices" data-cue="shapes"><span class="mb-choices-name">${PICKS_NAME.shapes}</span>${chips}</div>`
  }
  return `${sh.pickRight ? fb(sh.pickFeedback, 'good') : coach(sh.pickCoach)}${readout(p, p.center, info, mixedOuter(s.s))}`
}

function freePanel(s: State): string {
  const a = assess(s.s)
  const info = a.complete ? shapeOf(s.s) : null
  const center = a.topology.kind === 'star' ? atomById(s.s, a.topology.center) : undefined
  const charge = a.charge === 0 ? '0' : chargeLabel(a.charge).replace(/^([+−])$/, '1$1')
  // a middle atom from period 3 onward that holds more than 8
  const held = center ? shellCount(s.s, center.id) : 0
  const note = a.complete && center && held > 8 ? `<p class="mb-note">${rich(`${cap(lower(center.el))} has ${held} electrons around it. Atoms from period 3 onward can hold more than 8.`)}</p>` : ''
  // a molecule of two atoms has no middle atom: the panel says so on the flat board, and the 3D table says it in place of the groups
  const pair: [El, El] | null = info?.diatomic && s.s.atoms.length === 2 ? [s.s.atoms[0]!.el, s.s.atoms[1]!.el] : null
  // the less electronegative atom first, as the bond is named
  const ordered: [El, El] | null = pair && bondPolarity(pair[0], pair[1]).positive === pair[1] ? [pair[1], pair[0]] : pair
  const shapeBlock =
    s.view === 'shape' && info && center
      ? `${readout(null, center.el, info, mixedOuter(s.s), profile(null, s.s), true, ordered)}`
      : `${ordered ? `<p class="mb-note" data-k="two-atoms" data-kv="">${rich(twoAtomsLine(ordered[0], ordered[1]))}</p>` : ''}
         <button class="mb-btn mb-btn-soft" data-act="view" data-view="shape" data-key="see-shape" ${info ? '' : 'disabled'}>See the 3D shape</button>
         ${
           a.complete && !info && s.s.atoms.length > 1
             ? `<p class="mb-note">${a.topology.kind === 'star' ? `This demo has no 3D shape for ${a.topology.terminals.length + Math.floor((center?.lone ?? 0) / 2)} electron groups.` : 'This demo shows 3D shapes only for molecules with one middle atom.'}</p>`
             : ''
         }`
  return `${howBox(howToFree())}
    ${checklist(checkRows(null, s.s))}
    ${s.s.atoms.length ? `<p class="mb-charge">Charge of everything on the board: <b>${charge}</b></p>` : ''}
    ${note}
    ${shapeBlock}
    ${freePolar(s, a.complete, info)}`
}

/** Free build: each element's electronegativity, each kind of bond worked from the table, and once
 *  every shell is full, whether the whole molecule is polar. Nothing is asked (D-0029). */
function freePolar(s: State, complete: boolean, info: ShapeInfo | null): string {
  if (!s.s.atoms.length) return ''
  const els = [...new Set(s.s.atoms.map((x) => x.el))]
  let html = enStrip(els)
  const kinds = bondKindsOn(s.s)
  if (!kinds.length) return html
  html += `<h3 class="mb-h3">${esc(FREE_POLAR_WORDS.bonds)}</h3><ul class="mb-pol" data-k="free-bonds" data-kv="${kinds.map((k) => `${k.a}${k.b}`).join(' ')}">${kinds
    .map((k) => `<li data-pol="${k.byCharge ? 'charge' : k.pol.kind}"><b>${esc(bondName(k.a, k.b))}</b><span>${rich(freeBondLine(k.a, k.b, k.pol, k.byCharge))}</span></li>`)
    .join('')}</ul>`
  const m = polarity(s.s)
  html += `<h3 class="mb-h3">${esc(FREE_POLAR_WORDS.net)}</h3>`
  // one middle atom with an odd electron has no dipoles worked out yet: that is a shell to fill, not a chain
  if (!m) return `${html}<p class="mb-note" data-k="free-wait" data-kv="">${rich(assess(s.s).topology.kind === 'star' ? FREE_POLAR_WORDS.notFull : FREE_POLAR_WORDS.notStar)}</p>`
  const arrows = m.bonds.some((b) => b.out !== 0)
  if (!complete) return `${html}<p class="mb-note" data-k="free-wait" data-kv="">${rich(FREE_POLAR_WORDS.notFull)}</p>${arrows ? dipoleKey(false) : ''}`
  return `${html}<p class="mb-body" data-k="free-net" data-kv="${m.depends ? 'depends' : m.polar}">${rich(freeNetLine(m, info))}</p>${arrows ? dipoleKey(freeNetShown(s, s.s)) : ''}`
}

function panel(s: State): string {
  // each screen highlights a term where it first appears
  richer.screen(plainTerms(s.mode === 'guided' ? s.step : null, s.mode === 'guided' && !s.shape.pick))
  const part = PARTS[s.mode]
  if (part) return part.panel(s)
  if (s.mode === 'guided' && s.pickerOpen) return `${header(s)}${picker(s)}`
  if (s.mode === 'free') {
    return `${header(s)}<div class="mb-scroll"><div class="mb-step" tabindex="-1">${freePanel(s)}</div></div>`
  }
  const p = store.problemOf(s)
  const step = STEPS.find((x) => x.id === s.step)!
  const screens: Record<StepId, (s: State, p: Problem) => string> = { count: stepCount, place: stepPlace, bond: stepBond, check: stepCheck, shape: stepShape, polar: stepPolar, orbitals: stepOrbitals }
  const body = screens[s.step](s, p)
  const done = store.stepDone(s.step, s)
  const last = s.step === STEPS[STEPS.length - 1]!.id
  const nextLabel = last ? (s.problem < PROBLEMS.length - 1 ? `<span>Next molecule: ${formulaHtml(PROBLEMS[s.problem + 1]!)}</span>` : 'Open free build') : step.next
  const left = store.hintsLeft(s)
  return `${header(s)}${rail(s)}
    <div class="mb-scroll"><div class="mb-step" tabindex="-1">
      <h2 class="mb-title">${esc(step.title)}</h2>
      ${body}
      ${hints(s)}
    </div></div>
    <footer class="mb-foot">
      <button class="mb-btn mb-btn-quiet" data-act="hint" data-key="hint" ${left > 0 && !done ? '' : 'disabled'}>${ICON.hint}<span>Hint</span></button>
      <button class="mb-btn mb-btn-main" data-act="next" data-key="next" ${done ? '' : 'disabled'}>${nextLabel}</button>
    </footer>`
}

/** True in the two guided steps that are about dipoles and bonding, where the board shows arrows in place of angle marks. */
const showsDipoles = (s: State) => s.mode === 'guided' && (s.step === 'polar' || s.step === 'orbitals')
/** The bond dipoles the board draws in those steps: each bond's arrow appears once that bond is
 *  answered right, and the net dipole once the student has drawn it the right way. Free build gives
 *  polarity as a row of its table and draws no arrows. */
function dipolesFor(s: State, st: Structure): SceneInput['dipoles'] {
  if (s.mode === 'free') {
    // free build: every polar bond's arrow as soon as it is on the board, and the net dipole on the 3D shape of a finished polar molecule
    const f = polarity(st)
    if (!f) return null
    const bonds = f.bonds.filter((b) => b.out !== 0).map((b) => ({ atomId: b.atomId, out: b.out as -1 | 1, size: b.size }))
    return bonds.length ? { center: f.center.id, bonds, net: freeNetShown(s, st), plus: DIPOLE_WORDS.plus, minus: DIPOLE_WORDS.minus, netLabel: DIPOLE_WORDS.net } : null
  }
  const m = showsDipoles(s) ? polarity(st) : null
  if (!m) return null
  const bonds = m.bonds.filter((b) => b.out !== 0 && s.polar.bonds[b.el]?.right).map((b) => ({ atomId: b.atomId, out: b.out as -1 | 1, size: b.size }))
  return { center: m.center.id, bonds, net: m.polar && s.polar.arrow.right, plus: DIPOLE_WORDS.plus, minus: DIPOLE_WORDS.minus, netLabel: DIPOLE_WORDS.net }
}
/** Free build draws the net dipole on the 3D shape of a finished polar molecule. Not when the answer
 *  depends on which corners unlike outer atoms take. */
function freeNetShown(s: State, st: Structure): boolean {
  if (s.mode !== 'free' || s.view !== 'shape') return false
  const m = polarity(st)
  return !!m && m.polar && !m.depends && assess(st).complete
}
/** What a student can draw on the board now, the last arrow that was drawn wrong, and what a
 *  screen reader says for each atom an arrow can start or end on. */
function drawFor(s: State, st: Structure): SceneInput['draw'] {
  const kind = store.drawing(s)
  const m = kind ? polarity(st) : null
  if (!kind || !m) return null
  const labels: Record<string, string> = {}
  if (kind === 'net') {
    labels[m.center.id] = netArrowLabel(m.center.el)
    return { kind, center: m.center.id, aim: s.polar.aim, wrong: s.polar.arrow.drawn ? { dir: s.polar.arrow.drawn } : null, labels, captions: {}, aims: aimWords(m) }
  }
  const started = s.selection?.kind === 'atom' ? s.selection.id : null
  const captions: Record<string, string> = {}
  for (const a of st.atoms) {
    labels[a.id] = arrowLabel(a.el, started !== null && started !== a.id)
    captions[a.id] = arrowCaption(a.el)
  }
  const asked = store.bondAsked(s)
  return { kind, center: m.center.id, aim: s.polar.aim, wrong: (asked && s.polar.bonds[asked]?.drawn) || null, labels, captions, aims: null }
}

/** The groups the board should ring after a wrong group count, while that question is still open. */
function ringGroups(s: State): SceneInput['point'] {
  const at = s.mode === 'guided' && s.step === 'shape' ? s.shape : null
  const c = !at ? null : !at.groupsRight ? at.groupsCoach : !at.geometryRight ? at.geometryCoach : null
  return c?.show?.kind === 'groups' ? { n: c.n, which: c.show.which } : null
}

// ---------------------------------------------------------------- stage chrome

function topbar(s: State, canExit: boolean): string {
  const tab = (mode: store.Mode, label: string) => `<button role="tab" aria-selected="${s.mode === mode}" data-act="mode" data-mode="${mode}" data-key="mode-${mode}">${label}</button>`
  const back = canExit ? `<button class="mb-back" data-act="exit" data-key="exit" aria-label="Back to all modules">${ICON.back}<span>Modules</span></button>` : ''
  return `<div class="mb-lead">${back}<div class="mb-brand"><b>Lewis structures and shapes</b></div></div>
    <div class="mb-modes" role="tablist" aria-label="Mode">${tab('guided', 'Guided')}${tab('free', 'Free build')}${OPEN_PARTS.map((mode) => tab(mode, PARTS[mode]!.tab)).join('')}</div>`
}

function ledger(s: State): string {
  const part = PARTS[s.mode]
  if (part?.ledger) return part.ledger(s)
  if (store.isSpecimen(s)) return ''
  const have = electronsOnBoard(s.s)
  const shared = sharedElectrons(s.s)
  const tile = (label: string, value: string, extra = '', state = '', lead = '') => `<div class="mb-tile" data-k="tile-box-${label}" data-kv="" data-state="${state}"><span class="mb-tile-l">${label}</span><span class="mb-tile-v">${lead}<b data-k="tile-${label}">${value}</b>${extra}</span></div>`
  const bead = '<i class="mb-bead" aria-hidden="true"></i>'
  let first: string
  if (s.mode === 'guided') {
    const p = store.problemOf(s)
    const need = totalElectrons(p)
    const { placed, of } = placedCount(p, s.s)
    const state = placed < of ? '' : have === need ? 'ok' : 'warn'
    first = tile('Electrons on the board', String(have), `<i>of ${need}</i>`, state, bead)
  } else first = tile('Electrons on the board', String(have), '', '', bead)
  const a = s.mode === 'free' && s.s.atoms.length ? assess(s.s) : null
  const chargeTile = a ? tile('Charge', a.charge === 0 ? '0' : `${Math.abs(a.charge)}${a.charge > 0 ? '+' : '−'}`) : ''
  const pairs = pairWords(s.s)
  const more = (text: string) => (text ? `<i class="mb-tile-more">${esc(text)}</i>` : '')
  return `${first}${tile('In bonds', String(shared), more(pairs.bonded))}${tile('Unshared', String(have - shared), more(pairs.lone))}${chargeTile}`
}

/** The three checks, in a strip that stays under the counter in every step that has a board:
 *  a mark, a name, and a count where the check has one. The full sentence is there for a screen
 *  reader and as a tooltip. */
function checkbar(s: State): string {
  const part = PARTS[s.mode]
  if (part?.checks) return part.checks(s)
  if (store.isSpecimen(s)) return ''
  // before the check step an ion's charge has not been dealt with yet, so its electron total waits
  return checkChips(s.mode === 'guided' ? store.problemOf(s) : null, s.s, s.mode === 'guided' && (s.step === 'place' || s.step === 'bond'))
    .map(
      (c) =>
        `<li class="mb-chk" data-k="chk-${c.id}" data-kv="${c.state}" data-state="${c.state}" title="${esc(c.says)}"><span class="mb-mark" data-ok="${c.state === 'pass'}" data-wait="${c.state === 'wait'}">${
          c.state === 'pass' ? ICON.check : c.state === 'fail' ? ICON.cross : ''
        }</span><span class="mb-chk-l" aria-hidden="true">${esc(c.label)}</span><span class="mb-chk-s" aria-hidden="true">${esc(c.short)}</span>${c.value ? `<b aria-hidden="true">${esc(c.value)}</b>` : ''}<span class="mb-sr">${esc(c.says)}${
          c.state === 'pass' ? ' (done)' : c.state === 'fail' ? ' (not yet)' : ''
        }</span></li>`,
    )
    .join('')
}

function selectionCard(s: State, st: Structure): string {
  const sel = s.selection
  if (!sel) return ''
  if (sel.kind === 'atom') {
    const atom = atomById(st, sel.id)
    if (!atom) return ''
    const report = assess(st).atoms.find((x) => x.id === atom.id)
    const name = ELEMENTS[atom.el].name
    const showCharge = s.mode === 'free' || s.step === 'check'
    return `<div class="mb-sel" data-k="selection" data-kv="${atom.id}">
      ${ball(atom.el)}
      <div class="mb-sel-text"><b>${name}</b><span>${report && report.count > report.target && report.status === 'full' ? report.count : `${report?.count ?? 0} of ${report?.target ?? 8}`} electrons${showCharge ? `<span class="mb-sel-fc">, formal charge ${esc(formalChargeSum(st, atom.id))}</span>` : ''}${s.mode === 'free' ? `<span class="mb-sel-fc">, electronegativity ${courseEN(atom.el)}</span>` : ''}</span></div>
      <div class="mb-sel-acts">
        <button class="mb-btn mb-btn-soft" data-act="e-plus" data-key="e-plus">+ electron</button>
        <button class="mb-btn mb-btn-soft" data-act="e-minus" data-key="e-minus">− electron</button>
        <button class="mb-btn mb-btn-quiet" data-act="remove" data-key="remove">Remove</button>
      </div>
    </div>`
  }
  const bond = st.bonds.find((b) => b.id === sel.id)
  const A = bond ? atomById(st, bond.a) : undefined
  const B = bond ? atomById(st, bond.b) : undefined
  if (!bond || !A || !B) return ''
  const kind = bond.order === 1 ? 'single' : bond.order === 2 ? 'double' : 'triple'
  return `<div class="mb-sel" data-k="selection" data-kv="${bond.id}">
    <div class="mb-sel-text"><b>${ELEMENTS[A.el].name}–${ELEMENTS[B.el].name.toLowerCase()} ${kind} bond</b><span>${bond.order * 2} shared electrons${s.mode === 'free' ? `, ΔEN ${bondPolarity(A.el, B.el).delta}` : ''}</span></div>
    <div class="mb-sel-acts">
      <button class="mb-btn mb-btn-soft" data-act="bond-plus" data-key="bond-plus" ${bond.order >= 3 ? 'disabled' : ''}>Add a bond</button>
      <button class="mb-btn mb-btn-soft" data-act="bond-minus" data-key="bond-minus">Remove a bond</button>
    </div>
  </div>`
}

function dock(s: State): string {
  const part = PARTS[s.mode]
  if (part?.dock) return part.dock(s)
  if (store.isSpecimen(s)) return ''
  const canEdit = store.editable(s)
  const tools = `<div class="mb-tools">
      <button class="mb-icon" data-act="undo" data-key="undo" ${canEdit && s.past.length ? '' : 'disabled'} aria-label="Undo">${ICON.undo}<span>Undo</span></button>
      <button class="mb-icon" data-act="clear" data-key="clear" data-bin="${esc(BIN_WORDS)}" ${s.s.atoms.length ? '' : 'disabled'} aria-label="Clear the board">${ICON.clear}<span>Clear</span></button>
    </div>`
  // Guided: the switch appears once the shape has been revealed. Free build: only while the 3D
  // shape is showing (the panel's "See the 3D shape" button opens it), so the tray keeps its room.
  const canShape = s.mode === 'guided' ? store.onModel(s) : s.view === 'shape'
  const views = canShape
    ? `<div class="mb-views" role="tablist" aria-label="View">
        <button role="tab" aria-selected="${s.view === 'flat'}" data-act="view" data-view="flat" data-key="view-flat">Flat drawing</button>
        <button role="tab" aria-selected="${s.view === 'shape'}" data-act="view" data-view="shape" data-key="view-shape" data-cue="view-shape">3D shape</button>
      </div>`
    : ''
  let middle = ''
  let kind = s.selection && canEdit ? 'selection' : 'tray'
  // On the lifted model, a middle atom with a lone pair has two geometries, and the switch shows
  // either one. It waits for the lift, so it never answers a question asked before the lift.
  const lifted = canShape && s.view === 'shape' ? shapeOf(store.boardStructure(s)) : null
  if (lifted && !lifted.diatomic && lifted.lonePairs > 0 && store.canSwitchGroups(s)) {
    const choice = (v: 'all' | 'atoms') =>
      `<button role="tab" aria-selected="${s.groupsView === v}" data-act="groups-view" data-groups="${v}" data-key="groups-${v}">${GROUPS_VIEW_WORDS[v]}</button>`
    middle = `<div class="mb-views mb-groups" role="tablist" aria-label="${GROUPS_VIEW_WORDS.label}">${choice('all')}${choice('atoms')}</div>`
    kind = 'groups'
  } else if (s.selection && canEdit) middle = selectionCard(s, s.s)
  else if (canEdit) {
    const items = store.trayItems(s).filter((x) => x.n > 0)
    if (items.length) {
      middle = `<div class="mb-tray" data-k="tray" data-kv="" role="group" aria-label="Atoms to put on the board">${items
        .map(
          ({ el, n }) =>
            `<button class="mb-chip" data-tray="${el}" data-key="tray-${el}" aria-label="Put ${n === Infinity ? 'a' : n === 1 ? 'the' : 'a'} ${lower(el)} atom on the board${Number.isFinite(n) && n > 1 ? ` (${n} left)` : ''}">${ball(el)}${Number.isFinite(n) && n > 1 ? `<span class="mb-chip-n">×${n}</span>` : ''}</button>`,
        )
        .join('')}</div>`
    }
  }
  return `${tools}<div class="mb-dock-mid" data-kind="${kind}">${middle}</div>${views}`
}

/** Everything in a redrawn region that moves once when it appears: numbers that pop, boxes that
 *  rise, answers and cards that shake or flash. */
const ONE_SHOT = '.mb-stepper output, .mb-row, .mb-row-val, .mb-tile-v b, .mb-total-big b, .mb-fb, .mb-choice, .mb-sel, .mb-picker, .mb-chk'
/** The pieces of each redrawn region that leave and arrive like bubbles: in the panel, each chunk
 *  of a step's text, each row of the checklist, each hint, and the cards under the counters. Above
 *  the board, the tiles of the electron counter. Under it, the atom tray or the card for a
 *  selected atom, and the switch between the flat drawing and the 3D shape. */
const PIECES: Record<string, string> = {
  panel: '.mb-step > *, .mb-checks > li, .mb-rows > .mb-fb, .mb-total > .mb-fb, .mb-hints > *',
  ledger: '.mb-tile',
  dock: '.mb-dock-mid > *, .mb-views',
}
/** Counter rows sit between pieces (a card can open under one), so they slide with the pieces when the text around them grows or shrinks. */
const SLIDES_TOO = ', .mb-rows > .mb-row'

// ---------------------------------------------------------------- mount

/** Put the module on the page inside `root`. Returns a function that takes it down again. */
export function mount(root: HTMLElement, opts: MountOptions = {}): () => void {
  // mb is this module's own class, kit the shared kit's (src/kit/kit.css)
  root.classList.add('mb', 'kit')
  for (const [name, value] of Object.entries(cssVars())) root.style.setProperty(name, value)
  const off = new AbortController()
  const on = { signal: off.signal }
  if (opts.solved?.length) store.mergeSolved(opts.solved)
  // a part that is not open yet starts in the guided steps
  if (opts.start && (!PARTS[opts.start] || OPEN_PARTS.includes(opts.start))) store.setMode(opts.start)
  let solvedTold = store.getState().solved.length
  root.innerHTML = `
    <section class="mb-stage" aria-label="Board">
      ${skyHtml()}
      <div class="mb-canvas-wrap"></div>
      <div class="mb-overlay"></div>
      <div class="mb-top"></div>
      <div class="mb-center"><div class="mb-ledger" role="group" aria-label="Electrons"></div><ul class="mb-checkbar" aria-label="Checks"></ul><p class="mb-toast" role="status"></p></div>
      <div class="mb-dock"></div>
    </section>
    <aside class="mb-panel" aria-label="Guide"></aside>
    <div class="mb-fx" aria-hidden="true"></div>
    <div class="mb-termscrim" hidden></div>
    <div class="mb-termcard" role="dialog" aria-modal="false" aria-labelledby="mb-term-name" tabindex="-1" hidden></div>`
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!
  const stage = q('.mb-stage')
  const wrap = q('.mb-canvas-wrap')
  const regions = { top: q('.mb-top'), ledger: q('.mb-ledger'), checks: q('.mb-checkbar'), dock: q('.mb-dock'), panel: q('.mb-panel') }
  const toastEl = q('.mb-toast')
  const fx = q('.mb-fx')
  const opened = performance.now()
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const termEl = q('.mb-termcard')
  // the key term's card: placing, opening and closing it is the kit's; which card a word opens is this module's
  const terms = createTermCard<TermId, TermPicture>({
    root,
    panel: regions.panel,
    card: termEl,
    scrim: q('.mb-termscrim'),
    picture: termPicture,
    home: () => regions.panel.querySelector<HTMLElement>('.mb-step'),
  })

  // The atoms drawn in the panel and the tray look toward the pointer, like the ones on the board.
  let pointerAt: { x: number; y: number } | null = null
  let aiming = 0
  const aimEyes = () => {
    aiming = 0
    for (const eyes of root.querySelectorAll<HTMLElement>('.mb-eyes')) {
      let lx = 0
      let ly = 0
      if (pointerAt) {
        const r = eyes.getBoundingClientRect()
        const dx = pointerAt.x - (r.left + r.width / 2)
        const dy = pointerAt.y - (r.top + r.height / 2)
        const far = Math.hypot(dx, dy)
        if (far > 1) {
          const reach = Math.min(1, far / 90)
          lx = (dx / far) * reach
          ly = (dy / far) * reach
        }
      }
      eyes.style.setProperty('--lx', lx.toFixed(2))
      eyes.style.setProperty('--ly', ly.toFixed(2))
    }
  }
  const aimSoon = () => {
    if (!aiming) aiming = requestAnimationFrame(aimEyes)
  }
  root.addEventListener('pointermove', (e) => {
    pointerAt = { x: e.clientX, y: e.clientY }
    aimSoon()
  }, on)
  root.addEventListener('pointerleave', () => {
    pointerAt = null
    aimSoon()
  }, on)

  /** A step was just finished: the atoms hop, paper flies from the button that leads on, and the button bounces. */
  const celebrate = (last: boolean) => {
    opts.onFeel?.('done')
    scene.cheer()
    if (calm) return
    throwPaper({ layer: fx, origin: root, button: regions.panel.querySelector<HTMLElement>('.mb-btn-main'), stage, last })
  }

  /** True when a point on the page is on the bin (the Clear button), with some room around it. */
  const overBin = (x: number, y: number) => {
    const r = regions.dock.querySelector('[data-key="clear"]')?.getBoundingClientRect()
    return !!r && r.width > 0 && x >= r.left - 18 && x <= r.right + 18 && y >= r.top - 18 && y <= r.bottom + 18
  }
  let scene: Scene
  try {
    scene = new Scene(wrap, q('.mb-overlay'), store.positions, {
      tapAtom: (id, key) => store.tapAtom(id, key),
      tapBond: (id) => store.tapBond(id),
      tapEmpty: () => store.clearSelection(),
      bond: (a, b) => store.bond(a, b),
      cut: (id) => store.unbond(id),
      // the bin: while an atom is carried, the Clear button opens up as the place to drop it
      carry: (id, x, y) => {
        regions.dock.classList.toggle('is-binning', id !== null)
        regions.dock.classList.toggle('is-bin-hot', id !== null && overBin(x, y))
      },
      drop: (id, x, y) => {
        if (!overBin(x, y)) return false
        store.remove(id)
        return true
      },
      drawBond: (from, to) => store.drawBondArrow(from, to),
      drawNet: (drawn, seen, world) => store.drawNetArrow(drawn, seen, world),
      place: (el, at) => store.place(el, at),
      remove: (id) => store.remove(id),
      feel: (kind) => opts.onFeel?.(kind),
    })
  } catch {
    wrap.innerHTML = '<p class="mb-nogl">This browser could not start 3D graphics. Try the latest Chrome, Safari or Firefox.</p>'
    return () => {
      root.replaceChildren()
      root.classList.remove('mb', 'kit')
    }
  }

  scene.onBoardSize = (halfW, halfH) => {
    store.board.halfW = halfW
    store.board.halfH = halfH
  }

  // ---------------------------------------------------------------- where to look next
  //
  // The place of the student's next action glows, and a pointing hand shows it: it points at a
  // question in the panel, and on the board it acts out the drag the step needs. All of it is
  // drawn in the layer over the page, so no control's own styles or animations are touched, and
  // it is placed again on every frame, because the model turns and the panel scrolls.
  let cueNow: store.Cue | null = null
  let cueKey = ''
  let cueAt = performance.now()
  const radii = new WeakMap<Element, number>()
  const arrived = new WeakSet<Element>()
  /** The cue whose question was last scrolled fully into view, so the panel scrolls once for it and leaves the student's own scrolling alone. */
  let cueBrought = ''

  const setCue = (c: store.Cue | null) => {
    const key = JSON.stringify(c)
    if (key !== cueKey) {
      cueKey = key
      cueAt = performance.now()
      // a new cue may scroll its question into view again, even when it repeats an earlier one (the next molecule's)
      cueBrought = ''
      cue.wake()
    }
    cueNow = c
  }

  /** What the layer shows on this frame, worked out from the cue the store names. `free` is false while
   *  the student presses or the board moves (src/kit/cue.ts). */
  const cueFrame = (now: number, box: DOMRect, free: boolean): CueFrame => {
    const frame: CueFrame = { halos: [], hand: null, carry: null, line: null }
    /** A glow around a box on the page, in the layer's own coordinates. */
    const glow = (left: number, top: number, width: number, height: number, radius: number) => frame.halos.push({ left, top, width, height, radius })
    /** The hand with its fingertip at a point, pointing along `deg` (0 is to the right, 90 is down). */
    const pointAt = (x: number, y: number, deg: number, how: 'point' | 'demo', scale = 1, opacity = 1) => {
      frame.hand = pose(x, y, deg, how, scale, opacity)
    }
    /** One round of a drag acted out by the hand (actOut in src/kit/cue.ts). Returns how far along the way it is, 0 to 1. */
    const act = (t: number, a: { x: number; y: number }, b: { x: number; y: number }, size = 1): number => {
      const r = actOut(t, a, b, size)
      frame.hand = r.hand
      return r.go
    }
    const age = (now - cueAt) / 1000
    const c = cueNow
    // the hand waits for the new step's text to arrive, and stays away while the student is acting
    const handFree = age > 0.7 && free && !terms.open()
    const round = calm ? 1.2 : ((age - 0.7) % ROUND + ROUND) % ROUND
    const circle = (at: { x: number; y: number; r: number }, pad = 7) => glow(at.x - box.left - at.r - pad, at.y - box.top - at.r - pad, (at.r + pad) * 2, (at.r + pad) * 2, at.r + pad)
    const rel = (p: { x: number; y: number }) => ({ x: p.x - box.left, y: p.y - box.top })
    const elOf = (id: string) => store.getState().s.atoms.find((a) => a.id === id)?.el

    /** The glow on a control in the panel or under the board, and with `withHand` the hand that
     *  points at it from the left. False when the control is not there to point at. */
    const controlGlow = (el: HTMLElement | null, withHand: boolean): boolean => {
      const r = el?.getBoundingClientRect()
      // inside the panel the text scrolls: a question that is scrolled out of view gets no glow
      const view = el?.closest('.mb-scroll')?.getBoundingClientRect()
      // a piece that is still blowing up into place is not there to point at yet: settle() marks it,
      // and while its entrance runs it is not fully opaque
      let arriving = false
      for (let up: HTMLElement | null = el; up && up !== root && !arriving; up = up.parentElement) arriving = up.style.pointerEvents === 'none'
      const piece = el?.closest<HTMLElement>('.is-new')
      if (piece && !arriving && !arrived.has(piece)) {
        arriving = parseFloat(getComputedStyle(piece).opacity) < 0.95
        // once a piece has arrived it is not measured again
        if (!arriving) arrived.add(piece)
      }
      if (!el || !r || r.width === 0 || arriving || (view && (r.bottom < view.top + 12 || r.top > view.bottom - 12))) return false
      // the panel scrolled to the question while it was still growing into place, so a tall block of
      // choices can end up cut off at the bottom (5 long names on a phone): once it has arrived, bring all of it into view
      // with a margin, so its glow is not cut by the edge
      const margin = 12
      if (view && withHand && cueBrought !== cueKey && r.height < view.height - margin * 2 && (r.top < view.top + 2 || r.bottom > view.bottom - margin)) {
        cueBrought = cueKey
        const by = r.top < view.top + 2 ? r.top - view.top - margin : r.bottom - view.bottom + margin
        el.closest('.mb-scroll')?.scrollBy({ top: by, behavior: 'smooth' })
      }
      let radius = radii.get(el)
      if (radius === undefined) {
        radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 14, r.height / 2)
        radii.set(el, radius)
      }
      const pad = 5
      const top = Math.max(r.top - pad, view ? view.top + 2 : -Infinity)
      const bottom = Math.min(r.bottom + pad, view ? view.bottom - 2 : Infinity)
      glow(r.left - pad - box.left, top - box.top, r.width + pad * 2, bottom - top, radius + pad)
      // The hand points at a control from the left, where there is room beside the panel. On a phone
      // the panel fills the width and the hand would cover the words beside the control: the glow
      // does the job there.
      if (!withHand || !handFree || box.width <= 880 || r.left - pad - box.left <= 34) return true
      const y = Math.min(Math.max(r.top + Math.min(r.height / 2, 24), top + 8), bottom - 8)
      pointAt(r.left - pad - 2 - box.left, y - box.top, 0, 'point')
      return true
    }

    if (c && age > 0.25) {
      if (c.kind === 'ask' || c.kind === 'next') {
        controlGlow(c.kind === 'next' ? regions.panel.querySelector<HTMLElement>('.mb-btn-main:not([disabled])') : root.querySelector<HTMLElement>(`[data-cue="${c.key}"]`), c.kind === 'ask')
      } else if (c.kind === 'tray') {
        const chip = regions.dock.querySelector<HTMLElement>(`[data-tray="${c.el}"]`)
        const r = chip?.getBoundingClientRect()
        // on a phone, free build's row of atoms scrolls sideways: a chip that is scrolled out of the row is not pointed at
        const row = chip?.closest('.mb-tray')?.getBoundingClientRect()
        if (r && r.width > 0 && (!row || (r.left >= row.left - 4 && r.right <= row.right + 4))) {
          const at = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }
          circle(at, 5)
          if (handFree) {
            if (c.demo && !calm) {
              const go = act(round, rel(at), rel(scene.boardOnPage()), sized(at.r))
              if (round > 0.45 && round < 2.35) frame.carry = { ...rel({ x: at.x + (scene.boardOnPage().x - at.x) * go, y: at.y + (scene.boardOnPage().y - at.y) * go }), size: r.width * 0.86, el: c.el }
            } else pointAt(at.x - box.left, r.top - 4 - box.top, 90, 'point', sized(at.r))
          }
        }
      } else if (c.kind === 'drag' || c.kind === 'arrow') {
        const a = scene.atomOnPage(c.kind === 'drag' ? c.from : c.a)
        const b = scene.atomOnPage(c.kind === 'drag' ? c.to : c.b)
        if (a && b) {
          circle(a)
          circle(b)
          if (c.kind === 'arrow') for (const id of c.also) { const o = scene.atomOnPage(id); if (o) circle(o) }
          // a bond's question has a third answer, the button for a bond with no arrow: it glows with the atoms
          const button = c.kind === 'arrow' ? root.querySelector<HTMLElement>(`[data-cue="${c.key}"]`) : null
          // the hand takes the answers in turn: the arrow one way, the arrow the other way, the button
          const turn = c.kind === 'arrow' ? (Math.floor(Math.max(0, age - 0.7) / ROUND) + c.first) % 3 : 0
          const atButton = turn === 2 && !calm && !!button && controlGlow(button, true)
          if (button && turn !== 2) controlGlow(button, false)
          if (handFree && !atButton) {
            if (calm) pointAt(a.x + a.r * 0.7 - box.left, a.y + a.r * 0.7 - box.top, -135, 'point', sized(a.r))
            else if (c.kind === 'drag') {
              const go = act(round, rel(a), rel(b), sized(a.r))
              const el = elOf(c.from)
              if (el && round > 0.45 && round < 2.35) frame.carry = { x: a.x + (b.x - a.x) * go - box.left, y: a.y + (b.y - a.y) * go - box.top, size: a.r * 2, el }
            } else {
              // a bond's arrow: one round from the middle atom out, another one back, so neither way is shown as the answer
              // (on a phone, or with the button out of view, the button's turn is one more arrow)
              const back = turn === 1 || (turn === 2 && Math.floor(Math.max(0, age - 0.7) / ROUND) % 2 === 1)
              const [from, to] = back ? [b, a] : [a, b]
              const len = Math.hypot(to.x - from.x, to.y - from.y) || 1
              const ux = (to.x - from.x) / len
              const uy = (to.y - from.y) / len
              const start = { x: from.x + ux * from.r * 0.5, y: from.y + uy * from.r * 0.5 }
              const end = { x: to.x - ux * to.r * 0.5, y: to.y - uy * to.r * 0.5 }
              const go = act(round, rel(start), rel(end), sized(a.r))
              if (round > 0.6 && round < 2.6) frame.line = { a: rel(start), b: rel(end), go }
            }
          }
        }
      } else if (c.kind === 'atoms' || c.kind === 'aim') {
        const ids = c.kind === 'aim' ? [c.id] : c.ids
        const at = ids.map((id) => scene.atomOnPage(id)).filter((x): x is { x: number; y: number; r: number } => !!x)
        for (const a of at) circle(a)
        if (c.kind === 'atoms' && c.key) controlGlow(root.querySelector<HTMLElement>(`[data-cue="${c.key}"]`), false)
        const first = at[0]
        if (first && handFree) {
          const aims = c.kind === 'aim' && !calm ? scene.aimsOnPage() : []
          if (aims.length) {
            // the net dipole: the hand drags from the middle atom to each aim point in turn
            const to = aims[Math.floor((age - 0.7) / ROUND) % aims.length]!
            const go = act(round, rel(first), rel(to), sized(first.r))
            if (round > 0.6 && round < 2.6) frame.line = { a: rel(first), b: rel(to), go }
          } else pointAt(first.x + first.r * 0.72 - box.left, first.y + first.r * 0.72 - box.top, -135, 'point', sized(first.r))
        }
      }
    }
    // under reduced motion the kit draws the layer only when something changes: the glow's wait (0.25 s) and
    // the hand's (0.7 s) end on their own, so name when, and it is drawn again then
    if (c && age < 0.7) frame.again = ((age < 0.25 ? 0.25 : 0.7) - age) * 1000 + 5
    return frame
  }
  // the glow, the hand and their loop are the kit's; this module passes false for sleep (platform.md §2.2).
  // Under reduced motion the kit runs no loop, and the scene says when the atoms or the camera moved.
  const cue = createCue({ root, layer: fx, target: cueFrame, sleep: false, busy: () => scene.busy })
  if (calm) scene.onMoved = () => cue.wake()

  // the text transitions (D-0019): the engine is the kit's, the regions and their pieces are this module's
  const painter = createPainter({
    root,
    fx,
    regions,
    pieces: PIECES,
    oneShot: ONE_SHOT,
    slidesToo: SLIDES_TOO,
    rows: '.mb-row',
    scroller: '.mb-scroll',
    // the panel's text scrolls inside a smaller box
    view: (name, el) => (name === 'panel' ? el.querySelector('.mb-scroll') : null),
    calm,
    opened,
    marked: (name, el) => {
      // the molecule picker inflates as a whole, so it waits the same way
      if (name === 'panel') for (const list of el.querySelectorAll<HTMLElement>('.mb-picker:not(.is-same)')) painter.settle(list)
    },
    focusLost: (name, el) => {
      if (name === 'dock') {
        // Clear emptied the board and switched itself off: Undo, which brings the atoms back, takes the focus
        el.querySelector<HTMLElement>('[data-key="undo"]:not([disabled])')?.focus({ preventScroll: true })
      } else if (name === 'panel') {
        // The control that had the focus is gone or switched off (an answer was accepted, the hints
        // ran out). Move to the step's main button when it is ready. Otherwise park the focus on
        // the step itself, which does nothing on Enter, so a repeated key press can't answer a question.
        const main = el.querySelector<HTMLElement>('.mb-btn-main:not([disabled])')
        ;(main ?? el.querySelector<HTMLElement>('.mb-step'))?.focus({ preventScroll: true })
      }
    },
    painted: (name, el) => {
      if (name === 'panel' && selectTotal) {
        // a total was just checked and was wrong: put the focus back in the box with the old answer
        // selected, so the next digits replace it
        const box = el.querySelector<HTMLInputElement>('#mb-total')
        if (box) {
          box.focus({ preventScroll: true })
          box.select()
        }
      }
    },
  })
  const paint = painter.paint

  // ---- key terms: the card that opens from a highlighted word

  const showTerm = (id: TermId, from: HTMLElement | null) => {
    const s = store.getState()
    const guided = s.mode === 'guided'
    // a part names the terms whose card would give an open answer away: those never open, and no card links to them
    const blocked = PARTS[s.mode]?.blockedTerms?.(s)
    if (blocked?.has(id)) return
    const card = termCard(id, guided ? store.problemOf(s) : null, guided ? s.step : null)
    terms.show(id, blocked ? { ...card, related: card.related.filter((r) => !blocked.has(r.id)) } : card, from)
  }
  const hideTerm = (refocus: boolean) => terms.hide(refocus)
  const termAnchor = () => terms.anchor()

  let toastTimer = 0
  let toastSeen = 0
  let lastStep: string | null = null
  let lastPanel = ''
  /** The step the panel showed at the last redraw, and whether that step was finished then. */
  let lastPanelStep: string | null = null
  let wasDone = false
  /** Set just before a total is checked: if the check fails, the box comes back with its text selected. */
  let selectTotal = false
  let dockRest = 0
  const measure = () => {
    const sr = stage.getBoundingClientRect()
    const lr = regions.ledger.getBoundingClientRect()
    const cr = regions.checks.getBoundingClientRect()
    const tr = regions.top.getBoundingClientRect()
    const dr = regions.dock.getBoundingClientRect()
    // On a phone the board is short, and the strip of checks would take a fifth of it. There the
    // strip keeps half its height clear and lies over the board's top rim with the rest.
    const strip = cr.height ? (sr.width <= 560 ? cr.top + cr.height / 2 : cr.bottom) : 0
    const top = Math.max(lr.height ? lr.bottom : 0, strip, tr.bottom) - sr.top + 14
    // The board keeps clear of the dock at its resting height. The card for a selected atom can be
    // taller; it is allowed to overlap the board's edge so the board does not jump when it opens.
    if (!regions.dock.querySelector('.mb-sel')) dockRest = dr.height ? sr.bottom - dr.top : 0
    const clear = Math.max(lr.height ? lr.bottom : 0, cr.height ? cr.bottom : 0, tr.bottom) - sr.top
    // the dock's own boxes span whole grid columns, so read its buttons and the selection card
    const avoid = [...regions.dock.querySelectorAll('button, .mb-sel')]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0)
      .map((r) => ({ l: r.left - sr.left - 4, t: r.top - sr.top - 4, r: r.right - sr.left + 4, b: r.bottom - sr.top + 4 }))
    scene.setInsets({ top, bottom: dockRest + 18, left: 14, right: 14, clear, avoid })
  }

  const render = (s: State) => {
    const part = PARTS[s.mode]
    const stepKey = part ? `${s.mode}:${part.screen(s)}` : `${s.mode}:${s.problem}:${s.step}`
    // a card belongs to the step it was opened in
    if (terms.open() && lastStep !== null && stepKey !== lastStep) hideTerm(false)
    paint('top', topbar(s, !!opts.onExit))
    paint('ledger', ledger(s))
    paint('checks', checkbar(s))
    paint('dock', dock(s))
    // on a move to another step every chunk of the old step leaves and every chunk of the new one arrives
    paint('panel', panel(s), lastStep !== null && stepKey !== lastStep)
    root.dataset.mode = s.mode
    root.dataset.view = s.view
    root.dataset.step = s.mode === 'guided' ? s.step : s.mode
    if (terms.open()) terms.mark()

    const panelChanged = painter.last('panel') !== lastPanel
    lastPanel = painter.last('panel') ?? ''
    const stepDone = part ? !!part.done?.(s) : s.mode === 'guided' && store.stepDone(s.step, s)
    if (stepKey !== lastStep) {
      lastStep = stepKey
      regions.panel.querySelector('.mb-scroll')?.scrollTo({ top: 0 })
    } else if (stepDone && !wasDone) celebrate(s.step === 'shape')
    wasDone = stepDone
    if (panelChanged && lastPanelStep === stepKey) {
      // same step, new content (feedback, the next question, a hint): bring the newest part into view
      const scroller = regions.panel.querySelector('.mb-scroll')
      const fresh = regions.panel.querySelector('.mb-coach:not(.is-same)')
      if (regions.panel.querySelector('.mb-readout')) scroller?.scrollTo({ top: 0, behavior: 'smooth' }) // the shape result reads from its first line
      else if (fresh) fresh.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) // a new explanation is read from its first line
      else {
        const parts = regions.panel.querySelectorAll('.mb-step > :is(.mb-fb, .mb-choices, .mb-total, .mb-hints, .mb-note, .mb-btn, .mb-draw)')
        parts[parts.length - 1]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      }
    }

    lastPanelStep = stepKey
    if (pointerAt) aimEyes()

    const st = store.boardStructure(s)
    const report = store.isSpecimen(s) ? null : assess(st)
    // the shape whose angles get marked on the lifted model
    const shown = s.view === 'shape' ? shapeInfoFor(st) : null
    const input: SceneInput = {
      s: st,
      editable: store.editable(s),
      selection: s.selection,
      view: s.view,
      specimen: store.isSpecimen(s),
      // each atom's electron count stays beside it from the moment it is on the board; formal charges come in with step 4
      showCounts: !store.isSpecimen(s),
      showCharges: s.mode === 'free' || !['count', 'place', 'bond'].includes(s.step),
      shells: new Map((report?.atoms ?? []).map((a) => [a.id, { count: a.count, target: a.target, status: a.status }])),
      refused: s.refused,
      point: ringGroups(s),
      dipoles: dipolesFor(s, st),
      draw: drawFor(s, st),
      // an atom dropped from the tray onto another atom is bonded to it, except in the place step, where bonding is the next step
      dropBonds: s.mode === 'free' || s.step === 'bond' || s.step === 'check',
      // the switch on the lifted model is the guided steps' and free build's; a part draws its own model
      groupsView: store.groupsViewShown(s),
      // the net dipole runs along the same line as an angle's label, so the two are never drawn together
      angles: shown && !showsDipoles(s) && !freeNetShown(s, st) ? angleMarks(s.mode === 'guided' ? store.problemOf(s) : null, shown, mixedOuter(st)) : [],
    }
    const onAtom = document.activeElement instanceof HTMLButtonElement && document.activeElement.classList.contains('mb-hit') ? document.activeElement : null
    scene.sync(part?.scene ? part.scene(s, input) : input)
    if (onAtom?.disabled) {
      // The atom that had the keyboard's focus is switched off (the last arrow was just drawn). Move
      // to the step's main button when it is ready, otherwise to the step itself, as the panel does.
      const main = regions.panel.querySelector<HTMLElement>('.mb-btn-main:not([disabled])')
      ;(main ?? regions.panel.querySelector<HTMLElement>('.mb-step'))?.focus({ preventScroll: true })
    }

    setCue(part ? (part.cue?.(s) ?? null) : store.cue(s))

    if (s.toast && s.toast.n !== toastSeen) {
      toastSeen = s.toast.n
      toastEl.textContent = s.toast.text
      toastEl.dataset.tone = s.toast.tone
      toastEl.classList.add('is-on')
      window.clearTimeout(toastTimer)
      toastTimer = window.setTimeout(() => {
        toastEl.classList.remove('is-on')
        store.clearToast()
      }, 5200)
    } else if (!s.toast) toastEl.classList.remove('is-on')
    selectTotal = false
    if (s.solved.length !== solvedTold) {
      solvedTold = s.solved.length
      opts.onSolved?.(s.solved)
    }
    measure()
  }

  // A press anywhere outside an open card closes it, and the press still does what it would have done.
  root.addEventListener(
    'pointerdown',
    (e) => {
      const target = e.target as HTMLElement
      if (!terms.open() || termEl.contains(target) || target.closest('.mb-term, .mb-termscrim')) return
      const word = termAnchor()
      const inCard = termEl.contains(document.activeElement)
      hideTerm(false)
      // The keyboard was inside the card, which is gone now. If the press lands on something that
      // takes the focus, it has it by the next turn. If it lands on bare page, the focus goes back
      // to the word, so a keyboard user keeps their place.
      if (inCard) window.setTimeout(() => (document.activeElement === document.body || document.activeElement === null ? word?.focus({ preventScroll: true }) : undefined), 0)
    },
    { capture: true, signal: off.signal },
  )
  root.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    const word = target.closest<HTMLElement>('.mb-term')
    if (word) {
      // a second press on the word closes its card; if the card has moved on to a related term, the press brings the word's own card back
      if (terms.open() && termAnchor() === word && terms.open()?.id === word.dataset.term) hideTerm(true)
      else showTerm(word.dataset.term as TermId, word)
      return
    }
    const go = target.closest<HTMLElement>('[data-term-go]')
    if (go) {
      showTerm(go.dataset.termGo as TermId, terms.open()?.from ?? null)
      return
    }
    if (target.closest('[data-term-close], .mb-termscrim')) {
      hideTerm(true)
      return
    }
    const t = target.closest<HTMLElement>('[data-act]')
    if (!t || (t as HTMLButtonElement).disabled) return
    const s = store.getState()
    const sel = s.selection
    switch (t.dataset.act) {
      case 'exit':
        opts.onExit?.()
        break
      case 'mode':
        store.setMode(t.dataset.mode as store.Mode)
        break
      case 'picker':
        store.togglePicker()
        break
      case 'pick':
        store.selectProblem(Number(t.dataset.i))
        break
      case 'step':
        store.goStep(t.dataset.step as StepId)
        break
      case 'next':
        store.next()
        break
      case 'hint':
        store.moreHint()
        break
      case 'count':
        store.setCount(t.dataset.el as El, (s.count.answers[t.dataset.el as El] ?? 0) + Number(t.dataset.d))
        break
      case 'count-check':
        store.checkCounts()
        break
      case 'total-check':
        selectTotal = true
        store.checkTotal()
        break
      case 'middle':
        store.pickMiddle(t.dataset.el as El)
        break
      case 'groups':
        store.answerGroups(Number(t.dataset.n))
        break
      case 'bond-polar':
        store.answerBond(t.dataset.el as El, t.dataset.answer as BondAnswer)
        break
      case 'net-polar':
        store.answerNet(t.dataset.polar === 'true')
        break
      case 'bond-count': {
        const kind = t.dataset.kind as 'sigma' | 'pi'
        store.setBondCount(kind, s.orbitals[kind] + Number(t.dataset.d))
        break
      }
      case 'bonds-check':
        store.checkBondCounts()
        break
      case 'hybrid':
        store.pickHybrid(t.dataset.h as Hybrid)
        break
      case 'geometry':
        store.pickGeometry(t.dataset.name as ShapeName)
        break
      case 'shape':
        store.pickShape(t.dataset.name as ShapeName)
        break
      case 'view':
        store.setView(t.dataset.view as 'flat' | 'shape')
        break
      case 'undo':
        store.undo()
        break
      case 'clear':
        store.clearBoard()
        break
      case 'groups-view':
        store.setGroupsView(t.dataset.groups === 'atoms' ? 'atoms' : 'all')
        break
      case 'e-plus':
        if (sel?.kind === 'atom') store.plusElectron(sel.id)
        break
      case 'e-minus':
        if (sel?.kind === 'atom') store.minusElectron(sel.id)
        break
      case 'remove':
        if (sel?.kind === 'atom') store.remove(sel.id)
        break
      case 'bond-plus':
        if (sel?.kind === 'bond') store.addBondOn(sel.id)
        break
      case 'bond-minus':
        if (sel?.kind === 'bond') store.unbond(sel.id)
        break
      default:
        // a part's own control (parts.ts)
        PARTS[s.mode]?.act?.(t, s)
    }
  }, on)

  // tray chips: press and drag an atom onto the board, or click to drop it on a free spot
  root.addEventListener('pointerdown', (e) => {
    const chip = (e.target as HTMLElement).closest<HTMLElement>('[data-tray]')
    if (!chip || e.button !== 0) return
    e.preventDefault()
    scene.beginPlace(chip.dataset.tray as El, e)
  }, on)
  root.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement
    const chip = target.closest<HTMLElement>('[data-tray]')
    if (chip && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      store.place(chip.dataset.tray as El, null)
      return
    }
    if (target.id === 'mb-total' && e.key === 'Enter') {
      // without this, the same key press would also activate whichever button receives the focus next
      e.preventDefault()
      selectTotal = true
      store.checkTotal()
      return
    }
    const s = store.getState()
    if (e.key === 'Escape' && terms.open()) {
      hideTerm(true)
      return
    }
    if (PARTS[s.mode]?.key?.(e, s)) return
    if (e.key === 'Escape') {
      if (s.pickerOpen) store.togglePicker(false)
      else store.clearSelection()
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && s.selection?.kind === 'atom' && target.tagName !== 'INPUT') store.remove(s.selection.id)
  }, on)
  root.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement
    if (PARTS[store.getState().mode]?.input?.(input, store.getState())) return
    if (input.id !== 'mb-total') return
    const digits = input.value.replace(/\D/g, '').slice(0, 2)
    if (digits !== input.value) input.value = digits
    store.typeTotal(digits === '' ? null : Number(digits))
  }, on)

  // The dock's buttons grow into place, so the boxes the board's labels keep clear of are read
  // again once they have arrived.
  regions.dock.addEventListener('animationend', () => measure(), on)
  const ro = new ResizeObserver(() => {
    measure()
    terms.place()
  })
  // the card stays level with its word while the panel's text scrolls under it
  regions.panel.addEventListener('scroll', () => terms.place(), { capture: true, passive: true, signal: off.signal })
  ro.observe(stage)
  const unsubscribe = store.subscribe(render)
  render(store.getState())

  // a handle for scripts/check-browser.mjs: screen positions of what is on the board, the state, and the checker
  const handle = {
    scene,
    store,
    report: () => assess(store.getState().s, store.getState().mode === 'guided' ? speciesOf(store.problemOf()) : undefined),
    nextMove: () => nextMove(store.getState().mode === 'guided' ? store.problemOf() : null, store.getState().s),
    /** Every key term, for a check that opens each card in turn. */
    terms: ALL_TERMS,
    /** Open a term's card without a word to open it from, so a check can look at every card. */
    showTerm: (id: string) => showTerm(id as TermId, null),
    /** The key term whose card is open, read from the page: the term, where the card is, and its heading. */
    term: () => {
      if (!terms.open() || termEl.hidden) return null
      const r = termEl.getBoundingClientRect()
      return { id: termEl.dataset.term, side: termEl.dataset.side, name: termEl.querySelector('h3')?.textContent ?? '', x: r.left, y: r.top, w: r.width, h: r.height }
    },
    /** What the glow and the pointing hand show now, read from the page itself: each glow that is
     *  switched on, where it is, and whether the hand can be seen. */
    cue: () => {
      const seen = (n: Element) => {
        const r = n.getBoundingClientRect()
        return { x: r.left, y: r.top, w: r.width, h: r.height, opacity: Number(getComputedStyle(n).opacity) }
      }
      const { hand, carried } = cue
      const h = seen(hand)
      const handSeen = hand.classList.contains('is-on') && h.opacity > 0.5 && h.x + h.w > 0 && h.y + h.h > 0 && h.x < window.innerWidth && h.y < window.innerHeight
      const eyes = carried.classList.contains('is-on') ? carried.querySelector('.mb-eyes') : null
      return {
        // in a part the cue is the part's own
        cue: PARTS[store.getState().mode] ? (PARTS[store.getState().mode]!.cue?.(store.getState()) ?? null) : store.cue(),
        hand: handSeen ? cue.shown().hand : 'off',
        halos: cue.halos().filter((n) => n.classList.contains('is-on')).map(seen),
        /** The atom the hand carries: how wide its eyes are drawn, or null when no atom is carried. */
        carriedEyes: eyes ? eyes.getBoundingClientRect().width : null,
      }
    },
  }
  ;(window as unknown as { __mb?: unknown }).__mb = handle

  return () => {
    off.abort()
    unsubscribe()
    ro.disconnect()
    cancelAnimationFrame(aiming)
    cue.stop()
    window.clearTimeout(toastTimer)
    scene.dispose()
    root.replaceChildren()
    root.classList.remove('mb', 'kit')
    const w = window as unknown as { __mb?: unknown }
    if (w.__mb === handle) delete w.__mb
  }
}
