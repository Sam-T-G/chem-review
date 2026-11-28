// What the 3D shape card says and shows for the state on screen (plan board-and-sim.md §8.3, §8.5, §8.7): its title,
// the line under the canvas, whether the electron dots show, predict mode, and when the card may not open at all.
// The masks follow MO7: a value masked anywhere is left out of the card too. Pure; the words come in as the module's
// words.ts (a type import here), so tests pass the real table.
import { levelText, parseMoKey, type Fill, type LevelId, type OrbitalKey } from '../../../chem/mo'
import type { BeatTable } from '../../../kit/shot'
import type { State } from '../actions'
import { LESSONS, SUB_STEPS } from '../flow'
import { ms } from '../timing'
import type * as Words from '../words'
import { SHAPES } from './shapes'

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
  if (dots && S && anyPlaced && levelCount(s.board.placed, level) === 0) lines.push(words.text('w.shape3d.empty', { lvl, S }))
  return { title, line: lines.join(' '), aoRow, dots, predict, frozen: false }
}

/** The combine's beats (board-and-sim.md §8.5): short on every open, full from "Play again". */
export function combineBeats(version: 'short' | 'full'): BeatTable {
  return version === 'short'
    ? { A: 0, B: ms('combineShortB'), C: ms('combineShortC'), D: ms('combineShort'), end: ms('combineShort') }
    : { A: 0, B: ms('combineFullB'), C: ms('combineFullC'), D: ms('combineFull'), end: ms('combineFull') }
}
