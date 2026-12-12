// What the board shows and allows for a state, as plain data (M-DIAG, W4b): the step group and frame the layout
// takes, whether the center holds G1's empty outline or the diagram, whether the board takes fill input, the G3
// hand demo's three stops (steps-g1-g3.md §5.3, board-and-sim.md §6) and the app-given toast's list (steps-g1-g3.md
// §5.4). Pure; tests/mo-diagram.test.ts runs it in Node. part.ts and board.ts draw from it.
import { fill as moFill, levelOfOrbital, levelsOf, levelText, orderFor, parseMoKey, type LevelId, type MoOrder, type MoSpecies, type MoStep, type OrbitalKey } from '../../../chem/mo'
import type { Board, State } from '../actions'
import { assessFill } from '../../../chem/mo-assess'
import type * as Words from '../words'
import { LESSONS, type SubStep } from '../flow'
import type { Frame } from './layout'

/** The board's three looks: nothing (no species, a foundations screen), G1's empty outline, or the diagram. */
export type Center = 'none' | 'empty' | 'diagram'

export type BoardView = {
  center: Center
  species: MoSpecies | null
  key: string | null
  order: MoOrder | null
  /** The layout's step group input. */
  step: Frame['step']
  asks: NonNullable<Frame['asks']>
  /** The order box shows on every period 2 board from L6's H4 on (RULINGS X-M7), and in free build. */
  orderBox: boolean
  /** Fill input (G3, G3c's move, free build by hand): taps, drags and keys place and take electrons. */
  fill: boolean
  /** The atoms' own electrons: none while G1a is open, full arrows after it, ghosts from G3 on (§2.9). */
  aoElectrons: 'none' | 'full' | 'ghost'
  /** The "Inner 1s" tag shows once G1 is answered on a period 2 species, until the AO columns fold (§2.9). */
  inner1s: boolean
}

const stepGroup = (step: SubStep): MoStep => (step.startsWith('G3c') ? 'G3c' : (step.slice(0, 2) as MoStep))
const lessonNumber = (id: string | null) => (id && /^L\d+$/.test(id) ? Number(id.slice(1)) : id ? 99 : 0)

/** The board's live line (`.mo-say`, `.mo-shout`). A new line is written at once, in the task of the move that says it,
 *  so it lands with the press, before any shot the move starts (H3.forms after F2-4's second electron: written a frame
 *  later it showed inside the shot, 1.1 s before C, check-mo shots on phones). The same line said again is emptied and
 *  filled on the next frame, so a screen reader hears it twice (W6-C, w6-code.md item 20). `pending` holds each
 *  element's waiting frame. */
export function speakLine<E extends { textContent: string | null }>(el: E, text: string, raf: (f: () => void) => number, caf: (id: number) => void, pending: Map<E, number>): void {
  caf(pending.get(el) ?? 0)
  pending.delete(el)
  if (el.textContent !== text) {
    el.textContent = text
    return
  }
  el.textContent = ''
  pending.set(el, raf(() => {
    pending.delete(el)
    el.textContent = text
  }))
}

/** W6-fix: free build's what-if switch, turned on at species `onKey`, still holds at `key` when both are the same
 *  element: a charge step (O2 to O2+) keeps it, another element or no species turns it off. */
export function whatIfHolds(onKey: string | null, key: string | null): boolean {
  if (!onKey || !key) return false
  const a = parseMoKey(onKey)
  const b = parseMoKey(key)
  return a.ok && b.ok && a.s.atoms[0] === b.s.atoms[0]
}

/** The board for a state. */
export function boardView(s: State): BoardView {
  const parsed = s.species ? parseMoKey(s.species) : null
  const species = parsed?.ok ? parsed.s : null
  const none: BoardView = { center: 'none', species: null, key: null, order: null, step: 'G3', asks: 'g2', orderBox: false, fill: false, aoElectrons: 'none', inner1s: false }
  if (!species || s.screen) return none
  // ---- M-PRACTICE (W5): an exercise sheet's board (practice.md §6.1, §6.4): the G3 column for the sheet's whole life, G1's
  // empty outline until the diagram part is answered (or filled in), the order box on every period 2 board, the atoms'
  // electrons hidden until the count is answered and ghosts from the fill on, fill input only while the fill is open
  if (s.mode === 'practice') return practiceBoard(s, species, none)
  // ---- end M-PRACTICE
  const order = orderFor(species)
  const lesson = s.lesson ? LESSONS[s.lesson] : null
  const g2 = lesson?.steps.G2 ?? 'H'
  const asks: BoardView['asks'] = s.lesson === 'L9' ? 'l9' : g2 === 'N' || g2 === 'R' ? 'g2' : 'g1'
  const free = s.mode === 'build'
  const step: Frame['step'] = free ? 'free' : s.step ? stepGroup(s.step) : 'G3'
  const g2Right = s.answers.G2?.right === true || g2 === 'P' || g2 === 'H'
  // L9 worked (board-and-sim.md §2.8, RULINGS X-M3): the board waits on N2's drawn mixed diagram with its order box
  // before the worked pick, so H5.morph starts from a board at rest
  const phase = s.set ? s.ladder[s.set]?.phase : null
  const l9Worked = s.lesson === 'L9' && phase === 'worked' && s.step === 'G2' && !(s.answers.G2?.right === true)
  if (l9Worked && order !== '1s') {
    const n2: MoSpecies = { atoms: ['N', 'N'], charge: 0 }
    return { center: 'diagram', species: n2, key: s.species, order: 'mixed', step: 'G2', asks: 'l9', orderBox: true, fill: false, aoElectrons: 'full', inner1s: true }
  }
  const center: Center = free ? 'diagram' : step === 'G1' || (step === 'G2' && !g2Right) ? 'empty' : 'diagram'
  const g1Done = s.step !== 'G1a' || s.answers.G1a?.right === true
  const aoElectrons: BoardView['aoElectrons'] = step === 'G1' || step === 'G2' ? (g1Done && s.step !== 'G1a' ? 'full' : 'none') : 'ghost'
  return {
    center,
    species,
    key: s.species,
    order,
    step,
    asks,
    orderBox: order !== '1s' && (free || lessonNumber(s.lesson) >= 6),
    fill: free || s.step === 'G3' || s.step === 'G3c.move',
    aoElectrons,
    inner1s: order !== '1s' && aoElectrons !== 'none' && !(step === 'G1' && s.step === 'G1a'),
  }
}

const count = (b: Board, k: OrbitalKey) => b.placed[k]?.length ?? 0
const appCount = (b: Board, k: OrbitalKey) => (b.owner[k] ?? []).filter((w) => w === 'app').length

/** The orbitals the next right move may go to: the lowest level that still has room, both orbitals of a π level
 *  (steps-g1-g3.md §5.3 rule 1). The engine's fill order is the diagram's level order, bottom up. */
export function answerSet(order: MoOrder, b: Board): OrbitalKey[] {
  for (const l of levelsOf(order)) {
    const room = l.orbitals.filter((k) => count(b, k) < 2)
    if (room.length) return [...l.orbitals]
  }
  return []
}

export type DemoRound = { kind: 'stops'; stops: readonly [OrbitalKey, OrbitalKey, OrbitalKey] } | { kind: 'lift' }

/** The G3 fill demo's three stops against the board as it is (steps-g1-g3.md §5.3 rules 1 to 5). `seed` varies the
 *  path per species. The first and last stops lie outside the answer set; no stop is full or holds an app electron. */
export function demoRound(order: MoOrder, b: Board, seed: number): DemoRound {
  const answers = answerSet(order, b)
  const all = levelsOf(order).flatMap((l) => [...l.orbitals])
  const ok = all.filter((k) => count(b, k) < 2 && appCount(b, k) === 0)
  const outside = ok.filter((k) => !answers.includes(k))
  if (!outside.length) return { kind: 'lift' }
  const n = outside.length
  const i = seed % n
  const first = outside[i]!
  const last = n > 1 ? outside[(i + 1 + (Math.floor(seed / n) % (n - 1))) % n]! : first
  const middle = ok.find((k) => answers.includes(k) && k !== first) ?? ok.find((k) => k !== first) ?? first
  if (middle === first && last === first) return { kind: 'lift' }
  return { kind: 'stops', stops: [first, middle, last] }
}

/** The G3-app-given toast's list (steps-g1-g3.md §5.4): every orbital holding an app-given electron, lowest first. A
 *  full orbital by its name; a π level with one app electron in each orbital "one electron in each π2p orbital"; a
 *  π level with four "both π2p orbitals". Null when the board holds none. */
export function givenList(order: MoOrder, b: Board, words: { text: (id: Words.WordId, slots?: Words.Slots) => string }): string | null {
  const parts: string[] = []
  for (const l of levelsOf(order)) {
    const ns = l.orbitals.map((k) => appCount(b, k))
    if (ns.every((n) => n === 0)) continue
    const lvl = levelText(l.level)
    if (l.kind === 'sigma') parts.push(lvl)
    else if (ns.every((n) => n === 2)) parts.push(words.text('w.g3.given.both', { lvl }))
    else if (ns.every((n) => n === 1)) parts.push(words.text('w.g3.given.each', { lvl }))
    else
      for (const [i, n] of ns.entries())
        if (n) parts.push(words.text(n === 2 ? 'w.g3.given.full-one' : 'w.g3.given.one', { 'left / right': i === 0 ? 'left' : 'right', lvl }))
  }
  if (!parts.length) return null
  if (parts.length === 1) return parts[0]!
  const head = parts.slice(0, -1).reduce((a, b) => words.text('w.list.more', { a, b }))
  return words.text('w.list.pair', { a: head, b: parts[parts.length - 1]! })
}

/** An orbital's name for the snap label and the refusal line: a π orbital gives its level's name (§3.2). */
export const snapName = (k: OrbitalKey): string => levelText(levelOfOrbital(k))

/** A stable small number from a moKey, so the demo path and the hand's order change from species to species. */
export function seedOf(key: string): number {
  let h = 7
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 9973
  return h
}

export type { LevelId }

// ---- M-GUIDED (DEMO-FIX 3, lead 2026-11-29): the bank is G3's glow target for the whole fill
/** Whether the dock marks the bank as the step's cue (data-cue="bank"): in G3 while the bank holds electrons, the same
 *  rule as the guided cue (cue.ts, G3: 'bank' while the bank is not empty). The hand's demo is the board's own and still
 *  stops at the first try. */
export function bankCue(s: State, A: { f24Part: (s: State) => string | null; hintOrbital: (s: State) => OrbitalKey | null }): boolean {
  if (s.mode === 'build' || s.step !== 'G3' || s.board.bank <= 0) return false
  // the guided cue's own guards (DEMO-FIX review should-fix 2): F2-4's app move and its line point at Next, and a second
  // hint names its orbital, which then is the one place to act
  const f24 = A.f24Part(s)
  if (f24 === 'move1' || f24 === 'line') return false
  return !((s.hints.G3 ?? 0) >= 2 && A.hintOrbital(s))
}

// ---- M-PRACTICE (W5): the practice part writes the sheet into the store as these fields (practice/part.ts): `step` 'G3'
// while the fill is open, 'G1b' while the count is open, otherwise the open part's step; `answers.G1b` and `answers.G2`
// settled once the count and the diagram are answered (or the diagram is filled in); `answers.G3` once the fill is checked
function practiceBoard(s: State, species: MoSpecies, none: BoardView): BoardView {
  const order = orderFor(species)
  const ok = (k: string) => s.answers[k]?.right === true || s.answers[k]?.given === true
  const counted = ok('G1b')
  const fillOn = s.step === 'G3'
  const center: Center = ok('G2') ? 'diagram' : 'empty'
  const aoElectrons: BoardView['aoElectrons'] = !counted ? 'none' : fillOn || ok('G3') ? 'ghost' : 'full'
  void none
  return { center, species, key: s.species, order, step: 'G3', asks: 'g1', orderBox: order !== '1s', fill: fillOn && center === 'diagram', aoElectrons, inner1s: order !== '1s' && aoElectrons !== 'none' }
}
// ---- end M-PRACTICE

// ---- R3 (DIRECTION.md §3.3, §4 M6; Sam's answers 2026-12-09: payoffs "On the board (Recommended)")
/** The molecule on the board's top band, from the state alone (M-0035: a shot's end frame is the state's). `bonded`:
 *  the atoms stand together in the top band with `sticks` bond sticks (a half bond as a dashed last stick), once G4.3
 *  is settled on a species with a bond, and on L3's worked H2 fill once it is whole and right (H3.forms, F2-4).
 *  `magnet`: H7's magnet beside the molecule once G5.2 is settled (the head's rule, ui/panel.ts headMag). */
export type Molecule = { bonded: boolean; bondOrder: number; magnet: '' | 'paramagnetic' | 'diamagnetic' }

/** A step answered right or handed over (actions.ts `settled`; diagram/ imports no runtime value from actions.ts). */
const settled = (r: State['answers'][string] | undefined): boolean => !!r && (r.right || r.given)

export function moleculeOf(s: State): Molecule {
  const none: Molecule = { bonded: false, bondOrder: 0, magnet: '' }
  const parsed = s.species ? parseMoKey(s.species) : null
  if (!parsed?.ok || s.screen || s.mode !== 'lessons') return none
  const f = moFill(parsed.s)
  if (f.bondOrder <= 0) return none
  const phase = s.set ? s.ladder[s.set]?.phase : null
  const placed = Object.values(s.board.placed).reduce((n, v) => n + (v?.length ?? 0), 0)
  const f24 = s.lesson === 'L3' && phase === 'worked' && s.step === 'G3' && s.board.bank === 0 && placed === f.electrons && assessFill(parsed.s, orderFor(parsed.s), s.board.placed).complete
  const bonded = f24 || settled(s.answers['G4.3'])
  if (!bonded) return none
  return { bonded, bondOrder: f.bondOrder, magnet: settled(s.answers['G5.2']) ? f.magnetism : '' }
}
