// Planted faults for tests/shapes-leak.test.ts: card texts that hand over the answer of a part still open on their
// screen, each put on a real swept card (found by its `where`) and run through the sweep's own `leaks()`. A planted
// text replaces the card's text only; the open parts, the pick and the given answer stay the real card's.
// `missed` pins a kind the sweep cannot see today, so a detector that learns it turns that test red on purpose.

export interface PlantedShapes {
  kind: string
  source: string
  /** Which sweep of the file: the shapes quiz cards or the exercises' electron geometry cards. */
  sweep: 'quiz' | 'exercise'
  /** The real card's `where`, exactly as the sweep writes it. */
  where: string
  text: string
  missed?: string
}

export const PLANTED: readonly PlantedShapes[] = [
  // another open part's answer named by the student's own pick (row 2,3: linear is the molecular answer)
  { kind: 'pick names the next part', source: 'docs/mistakes.md M-0026 (the XeF2 counts card)', sweep: 'quiz', where: '2,3 counts electron "linear" try 1', text: 'Linear is the electron geometry for 2 electron groups.' },
  // the card names the molecular geometry while the molecular part waits after it
  { kind: 'card names the following question', source: 'docs/mistakes.md M-0010 (the xenon difluoride card)', sweep: 'quiz', where: '2,3 counts electron "linear" try 1', text: 'Linear is where the 2 atoms bonded to xenon sit: the molecular geometry.' },
  // the same leak on the exercises, with the molecular part open beside the card
  { kind: 'pick names the next part (exercises)', source: 'docs/mistakes.md M-0026 (the ICl2- card)', sweep: 'exercise', where: 'ICl2- [] eg "linear" try 1', text: 'Linear is the electron geometry for 2 electron groups, the number of atoms bonded to iodine.' },
  // the card's own answer before the last try
  { kind: 'own answer before the last try', source: 'pattern kind, no recorded plant (answerRe on the own part)', sweep: 'quiz', where: '4,0 electron electron "trigonal planar" try 1', text: 'The electron geometry is tetrahedral: 4 electron groups.' },
  // the answer as its noun: a tetrahedron counts as tetrahedral
  { kind: 'answer as its noun', source: 'tests/shapes-leak.test.ts header and scripts/check-shapes.mjs answerRe ("a tetrahedron counting as tetrahedral")', sweep: 'quiz', where: '4,0 electron electron "trigonal planar" try 1', text: 'Four electron groups point to the corners of a tetrahedron.' },
  // the open bond angle given in degrees
  { kind: 'open angle in degrees', source: 'pattern kind, no recorded plant (answerRe for the angle)', sweep: 'exercise', where: 'CCl4 [] eg "trigonal planar" try 1', text: 'Four electron groups spread out until they are 109.5° apart.' },
  // the electron answer left in a card that should be held back above the molecular part
  { kind: 'reveal not held back', source: 'reviews/shapes-leak-learning.md "Pass. Try 2" (the row 2,3 reveal heldBack must strip)', sweep: 'quiz', where: '2,3 counts electron "linear" try 2', text: 'The electron geometry is trigonal bipyramidal: 5 electron groups, 2 bonded atoms and 3 lone pairs.' },
  // the held-back electron answer named on the molecular part's card
  { kind: 'held-back answer on the next card', source: 'pattern kind, no recorded plant (the molecular card with the electron part held)', sweep: 'quiz', where: '2,3 counts molecular "bent" try 1 held', text: 'With 5 electron groups the electron geometry is trigonal bipyramidal, so bent cannot be right.' },
  // a count that confirms the held-back electron geometry without its name
  { kind: 'confirm by count', source: 'reviews/shapes-leak-learning.md "Out of scope, noted" (FQ-4)', sweep: 'quiz', where: '2,3 counts molecular "bent" try 1 held', text: 'Your pick counts all 5 electron groups around the middle atom, lone pairs included.', missed: 'the sweep matches names and degrees only; a card that confirms an answer by its count needs its own rule (M-0026 prevention)' },
]
