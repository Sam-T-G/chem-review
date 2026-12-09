// What the 3D shape card says and shows for the state on screen (plan board-and-sim.md §8.3, §8.5, §8.7): its title,
// the line under the canvas, whether the electron dots show, predict mode, and when the card may not open at all.
// The masks follow MO7: a value masked anywhere is left out of the card too. Pure; the words come in as the module's
// words.ts (a type import here), so tests pass the real table.
import { levelText, parseMoKey, type Fill, type LevelId, type OrbitalKey } from '../../../chem/mo'
import { curveOf } from '../../../kit/motion'
import type { BeatTable } from '../../../kit/shot'
import { motion } from '../../../theme/tokens'
import type { State } from '../actions'
import { LESSONS, SUB_STEPS } from '../flow'
import { ms } from '../timing'
import type * as Words from '../words'
import { SHAPES, START, VIEW } from './shapes'

/**
 * The 3D switch (PM-2026-11-28-m3d). Off: a level's name, and a coach picture `node`, open the flat poster card (the
 * no-WebGL path); no dynamic import runs and no WebGL context is made. It turns on only after the W5 stage M-3D-R
 * logs its gate PASS in BUILD-LOG and Sam has seen the 3D card on his phone. `?mo3d=on` turns it on for the checks.
 */
export const SHOW_3D = false

export type CardWords = {
  /** Plain text, in the draft's notation; the part sets orbital names with orbHtml. */
  title: string
  line: string
  /** "2s + 2s": the two atomic orbitals, for Still's row above the model and predict mode's title. */
  aoRow: string
  /** False while a count is masked (MO7): no dots, no "Empty". */
  dots: boolean
  /** A prediction about this picture is open: frozen at the first frame, Play off, kind labels masked (§8.5). */
  predict: boolean
  /** No drift and no slow turn: only while a prediction is open (§8.3, §8.5), recomputed on every mask change. */
  frozen: boolean
}

/** The orbital the card draws: a σ level's one orbital, or the left orbital of a π pair (§8.4, S23 π2py). */
export function shownOrbital(level: LevelId): OrbitalKey {
  return (level.startsWith('pi') ? `${level}-y` : level) as OrbitalKey
}

/** Electrons in a level, both orbitals of a π pair counted. */
export function levelCount(placed: Fill, level: LevelId): number {
  const keys = (level.startsWith('pi') ? [`${level}-y`, `${level}-z`] : [level]) as OrbitalKey[]
  return keys.reduce((n, k) => n + (placed[k]?.length ?? 0), 0)
}

const before41 = (s: State) => {
  if (s.mode === 'build' || !s.lesson || !s.step) return false
  if (LESSONS[s.lesson].steps['G4.1'] === 'H') return false
  return SUB_STEPS.indexOf(s.step) < SUB_STEPS.indexOf('G4.1')
}

// W6 words review B2: until the fill is settled the board is the student's half-built diagram, not the molecule's, so
// the card says nothing about an empty level. Settled: free build; otherwise a step past G3 (the practice sheet sets
// step G3 while its fill is open and G1b while its count is). A lesson's screen with no step (its end) counts as
// settled; a practice screen with no step does not.
function fillSettled(s: State): boolean {
  if (s.mode === 'build') return true
  if (!s.step) return s.mode !== 'practice'
  return SUB_STEPS.indexOf(s.step) > SUB_STEPS.indexOf('G3')
}

/** While G4.1 is open the level names are its drag source, and the card does not open (§8.1, §5.3). */
export function cardBlocked(s: State): boolean {
  return s.step === 'G4.1' && s.mode !== 'build'
}

/** The species as the draft's slot notation: "O2", "O2^+", "N2^2−". */
function speciesSlot(key: string | null): string | null {
  if (!key) return null
  const p = parseMoKey(key)
  if (!p.ok) return null
  const q = p.s.charge
  return `${p.s.atoms[0]}2${q === 0 ? '' : `^${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '−'}`}`
}

const KIND_LINE = {
  sigma1s: 'w.shape3d.sb',
  sigma2s: 'w.shape3d.sb',
  'sigma1s-star': 'w.shape3d.sa',
  'sigma2s-star': 'w.shape3d.sa',
  sigma2p: 'w.shape3d.pb',
  'sigma2p-star': 'w.shape3d.pa',
  pi2p: 'w.shape3d.pib',
  'pi2p-star': 'w.shape3d.pia',
} as const satisfies Record<LevelId, Words.WordId>

export function cardWords(s: State, level: LevelId, words: typeof Words): CardWords {
  const shape = SHAPES[level]
  const lvl = levelText(level)
  const ao = shape.ao
  const predict = s.masked.includes('labels')
  // the kind word is hidden only while it is the open answer: a prediction, or before G4.1 sorts the levels (§8.3).
  // 'bonding' and 'antibonding' mask G4.2's counts (board-and-sim.md §5.3), so they hide the dots of that kind of level.
  const kindMasked = predict || before41(s)
  const countMasks = ['unpaired', 'config', 'density', shape.bonding ? 'bonding' : 'antibonding'] as const
  const dots = !countMasks.some((m) => s.masked.includes(m))
  const aoRow = words.text('w.shape3d.ao-row', { ao })
  if (predict) return { title: aoRow, line: words.text('w.shape3d.source', { ao }), aoRow, dots, predict, frozen: true }

  const title = kindMasked ? words.text('w.shape3d.title-early', { lvl }) : words.text('w.shape3d.title', { lvl, 'bonding / antibonding': shape.bonding ? 'bonding' : 'antibonding' })
  const lines: string[] = [kindMasked ? words.text('w.shape3d.source', { ao }) : words.text(KIND_LINE[level], { ao, lvl })]
  if (level.startsWith('pi')) lines.push(words.text('w.shape3d.twin', { lvl }))
  const S = speciesSlot(s.species)
  const anyPlaced = Object.values(s.board.placed).some((e) => (e?.length ?? 0) > 0)
  if (dots && S && anyPlaced && fillSettled(s) && levelCount(s.board.placed, level) === 0) lines.push(words.text('w.shape3d.empty', { lvl, S }))
  return { title, line: lines.join(' '), aoRow, dots, predict, frozen: false }
}

/** The combine's beats (board-and-sim.md §8.5): short on every open, full from "Play again". */
export function combineBeats(version: 'short' | 'full'): BeatTable {
  return version === 'short'
    ? { A: 0, B: ms('combineShortB'), C: ms('combineShortC'), D: ms('combineShort'), end: ms('combineShort') }
    : { A: 0, B: ms('combineFullB'), C: ms('combineFullC'), D: ms('combineFull'), end: ms('combineFull') }
}

const ease = curveOf(motion.ease.ease)
const move = curveOf(motion.ease.move)
const spring = curveOf(motion.ease.spring)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/** board-and-sim.md §8.5: "a bonding MO's overlap swells to 1.15" (the short version 1.04); "an antibonding MO's facing
 *  lobes pull back 6%". */
export const MORPH = { swell: 1.15, swellShort: 1.04, pullBack: 0.06 } as const

/** One frame of the combine: how far apart the atoms' orbitals are (`sep`, added on each side), the atoms' lobes' and
 *  the MO's opacity shares (`aoIn`, `moIn`), the MO's growth and an antibonding pair's pull (1 at rest), the node plane
 *  and the dots fading in, the camera's tip and its move from the start framing (`pA`), and the sign glyph hand-over:
 *  `hand` 0 to 1 moves each atom's mark onto its MO lobe's mark, and `moMarks` says the MO's marks show (D5). */
export type CombineFrame = { sep: number; pA: number; aoIn: number; moIn: number; grow: number; pull: number; nodeIn: number; dotsIn: number; tip: number; hand: number; moMarks: boolean }

/**
 * The combine at `t` ms after A starts (pure; scene.ts poses the model from it). `b` null: the finished MO. The short
 * version: A drifts in, B grows the MO in, C settles it on spring and fades in the node and the dots. The full version
 * (§8.5 "Play again"): the morph runs 500 to 1200 ms and every lobe is still by C, so the dots beat moves only the dots
 * (PM-2026-11-28-m3d D4); the tip settles from `tipStart` to 20° over 0 to C.
 */
export function combineAt(t: number, o: { b: BeatTable | null; full: boolean; bonding: boolean; node: { from: number; to: number }; tipStart: number }): CombineFrame {
  const b = o.b
  const pA = b ? move(clamp01(t / b.B)) : 1
  const rawB = b ? clamp01((t - b.B) / (b.C - b.B)) : 1
  const pB = ease(rawB)
  const pC = b ? clamp01((t - b.C) / (b.D - b.C)) : 1
  const sep = (o.full ? START.full : START.short) * (1 - pA)
  const peak = o.bonding ? (o.full ? MORPH.swell : MORPH.swellShort) : 1
  let grow: number
  let pull: number
  if (b && o.full) {
    const q = rawB
    grow = q < 0.6 ? 0.8 + (peak - 0.8) * ease(q / 0.6) : peak + (1 - peak) * spring((q - 0.6) / 0.4)
    pull = o.bonding ? 1 : 1 - MORPH.pullBack * (1 - spring(clamp01((t - o.node.from) / (b.C - o.node.from))))
  } else {
    grow = pB < 1 ? 0.8 + (peak - 0.8) * pB : peak + (1 - peak) * spring(pC)
    pull = o.bonding ? 1 : pB < 1 ? 1 - MORPH.pullBack : 1 - MORPH.pullBack * (1 - spring(pC))
  }
  const nodeIn = !b ? 1 : o.full ? clamp01((t - o.node.from) / (o.node.to - o.node.from)) : pC
  const tip = b && o.full ? o.tipStart + (VIEW.tip - o.tipStart) * move(clamp01(t / b.C)) : VIEW.tip
  return { sep, pA, aoIn: 1 - pB, moIn: pB, grow, pull, nodeIn: ease(nodeIn), dotsIn: ease(pC), tip, hand: ease(clamp01((rawB - 0.45) / 0.1)), moMarks: rawB >= 0.55 }
}

// ---- W6-D (3R2): the desktop card never cuts a label in half (PM-2026-12-07-m3dr §D)
export type Box = { x: number; y: number; w: number; h: number }
const GAP = 4
const cutBy = (c: Box, l: Box): boolean => {
  const ix = Math.min(l.x + l.w, c.x + c.w) - Math.max(l.x, c.x)
  const iy = Math.min(l.y + l.h, c.y + c.h) - Math.max(l.y, c.y)
  return ix > 0 && iy > 0 && ix * iy < l.w * l.h - 0.5
}
/** Moves along one axis that leave label `l` clear of the card or whole under it, with a 4 px gap. */
function movesFor(c0: number, size: number, l0: number, lsize: number): number[] {
  const out = [l0 - GAP - (c0 + size), l0 + lsize + GAP - c0]
  const lo = l0 + lsize + GAP - (c0 + size)
  const hi = l0 - GAP - c0
  if (lo <= hi) out.push(lo > 0 ? lo : hi < 0 ? hi : 0)
  return out
}
/**
 * Where the card goes so that each label (level names, AO labels) is under it whole or clear of it: the least move
 * along one axis, inside `bounds` (the card's least and greatest x and y). With no such move the card stays put.
 */
export function clearOfLabels(card: Box, labels: readonly Box[], bounds: { minX: number; maxX: number; minY: number; maxY: number }): { x: number; y: number } {
  const ok = (c: Box) => c.x >= bounds.minX - 0.5 && c.x <= bounds.maxX + 0.5 && c.y >= bounds.minY - 0.5 && c.y <= bounds.maxY + 0.5 && !labels.some((l) => cutBy(c, l))
  if (!labels.some((l) => cutBy(card, l))) return { x: card.x, y: card.y }
  const moves: { dx: number; dy: number }[] = []
  for (const l of labels) {
    for (const dx of movesFor(card.x, card.w, l.x, l.w)) moves.push({ dx, dy: 0 })
    for (const dy of movesFor(card.y, card.h, l.y, l.h)) moves.push({ dx: 0, dy })
  }
  moves.sort((a, b) => Math.abs(a.dx) + Math.abs(a.dy) - (Math.abs(b.dx) + Math.abs(b.dy)))
  const best = moves.find((m) => ok({ ...card, x: card.x + m.dx, y: card.y + m.dy }))
  return best ? { x: card.x + best.dx, y: card.y + best.dy } : { x: card.x, y: card.y }
}
// ---- end W6-D
