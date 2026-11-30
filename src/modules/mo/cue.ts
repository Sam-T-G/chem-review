// The one place that is the next action (D-0026), for the guided panel (W4b, M-GUIDED): steps-g1-g3.md §1.4,
// §3.2, §3.3, §4.3, §5.3, steps-g4-g7.md §2.5 and each step's "Glow" line. Pure: the panel works out what the
// student has done (a `CueView`) and this file names the place by contract.ts's data-cue grammar. The glow sits on
// the place to act, never on the right answer: a group of choices glows as one, and a level or orbital glows by
// name only where a hint already named it (ladder §2.2; learning-apps "Show where to act").
import type { CueName } from './contract'
import type { SubStep } from './flow'

/** What the cue reads from the panel's state. */
export type CueView = {
  step: SubStep | null
  /** The step's group is done: the foot button leads on. */
  groupDone: boolean
  /** A prediction is open (its choices glow as a group). */
  predicting: boolean
  /** The worked walk-through: 'line' while the app has moves to show, 'pick' at its prediction. */
  worked: 'line' | 'pick' | null
  /** The input differs from the last check (a stepper changed, a box typed, a mark made, a card moved). */
  changed: boolean
  /** The step's form: G1a's element, the G4.2 box still to set, G5's faded level, G6's well state. */
  atom?: string
  /** G4.2: the first box whose stepper has not been set since the last check. */
  box?: 'bonding' | 'antibonding' | null
  /** G5 faded: the level whose stepper is open, or 'unpaired' for the count. */
  faded?: string | null
  /** G6: the student has written at least one term. */
  terms?: number
  /** G3: electrons still in the bank. G3c: the move is made. */
  bank?: number
  /** A hint named this orbital (G3, G3c). */
  hinted?: string | null
  /** G3c: the board is off the chain after a wrong move, so Undo is the place to act (DEMO-FIX review B1). */
  g3cOff?: boolean
}

/** The data-cue name of the next action, or null when nothing waits on the student. */
export function cueName(v: CueView): CueName | null {
  if (v.predicting) return 'choices'
  if (v.worked === 'line') return 'next'
  if (v.worked === 'pick') return 'choices'
  if (v.groupDone) return 'next'
  switch (v.step) {
    case null:
      return null
    case 'G1a':
      return v.changed ? 'check' : `stepper:${v.atom ?? 'O'}`
    case 'G1b':
      return v.changed ? 'check' : 'stepper:total'
    case 'G2':
    case 'G3c.dir':
    case 'G4.4':
    case 'G5.2':
      return 'choices'
    case 'G3':
      if (v.hinted) return `slot:${v.hinted}`
      return (v.bank ?? 1) > 0 ? 'bank' : 'slots'
    case 'G3c.move':
      if (v.g3cOff) return 'undo'
      if (v.hinted) return `slot:${v.hinted}`
      return 'slots'
    case 'G4.1':
      // a wrong drop's card names its level, and that level is the place to act while the card is open (design r1)
      return v.hinted ? `level:${v.hinted}` : 'levels'
    case 'G4.2':
      return v.box ? `stepper:${v.box}` : 'check'
    case 'G4.3':
      return v.changed ? 'check' : 'stepper:bond-order'
    case 'G5.1':
      if (v.faded) return v.changed ? 'check' : `stepper:${v.faded}`
      return v.changed ? 'check' : 'slots'
    case 'G6':
      return v.changed && (v.terms ?? 0) > 0 ? 'check' : 'well'
    case 'G7.1':
      return v.changed ? 'check' : 'cards'
    case 'G7.2':
      return 'cards'
  }
}

/** The elements a cue name glows: one element by its exact name, or every element of a group. */
export function cueSelector(name: string): string {
  const group: Record<string, string> = { choices: 'choice', levels: 'level', slots: 'slot', axes: 'axis', ps: 'p', atomboxes: 'atombox', labels: 'label', cards: 'card', boxes: 'box' }
  const prefix = group[name]
  return prefix ? `[data-cue^="${prefix}:"]` : `[data-cue="${name}"]`
}
