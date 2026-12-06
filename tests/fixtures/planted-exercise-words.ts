// Planted faults for tests/exercise-words.test.ts ('what a card gives away' and the M-0026 group count rule). Each
// is put on a real card from `cardsFor` (molecule, part, pick, try, parts known) in place of its text, and run
// through the detector named in `by`: `own` (a part's own answer before the third try, L3), `open` (another part
// still open, M-0026) or `groups` (the molecule's electron group count while the electron geometry is open).
// `missed` pins a kind no detector sees today, so a detector that learns it turns that test red on purpose.

export interface PlantedExerciseWords {
  kind: string
  source: string
  by: 'own' | 'open' | 'groups'
  molecule: string
  part: 'valence' | 'structure' | 'resonance' | 'eg' | 'mg' | 'angle' | 'bonds' | 'net'
  /** The student's pick on the real card (null for a structure card). */
  pick: string | null
  tries: number
  /** The parts answered when the card shows: none, the structure built, or every other part. */
  known: 'none' | 'built' | 'every'
  text: string
  missed?: string
}

export const PLANTED: readonly PlantedExerciseWords[] = [
  // a molecular pick that is the open electron geometry, named by the card
  { kind: 'pick is another open answer', source: 'docs/mistakes.md M-0026 (the water card)', by: 'open', molecule: 'H2O', part: 'mg', pick: 'tetrahedral', tries: 1, known: 'none', text: 'Tetrahedral is the molecular geometry for 4 bonded atoms and no lone pairs around the middle atom.' },
  // an electron pick that is the open molecular geometry, named by the card
  { kind: 'pick names the next part', source: 'docs/mistakes.md M-0026 (the ICl2- card)', by: 'open', molecule: 'ICl2-', part: 'eg', pick: 'linear', tries: 1, known: 'none', text: 'Linear is the electron geometry for 2 electron groups, the number of atoms bonded to iodine.' },
  // the open electron geometry confirmed by its places, with no name
  { kind: 'confirm by places', source: 'reviews/shapes-leak-learning.md H1 (lead 3, rendered H2O try 1)', by: 'groups', molecule: 'H2O', part: 'mg', pick: 'tetrahedral', tries: 1, known: 'none', text: 'Your pick has an atom in every place around oxygen and no lone pairs. Oxygen has 2 bonded atoms. Count the bonded atoms and the lone pairs on oxygen, then pick again.' },
  // the molecule's electron group count stated while the electron geometry is open
  { kind: 'group count stated', source: 'reviews/shapes-leak-learning.md R2-M1 (the old "4 electron groups around 1 atom" line)', by: 'groups', molecule: 'CCl4', part: 'mg', pick: 'square planar', tries: 1, known: 'none', text: 'Square planar is how 4 bonds look in a flat drawing, 90° apart. In 3D, 4 electron groups around 1 atom spread further apart than 90°.' },
  // the structure's counts given by bonds instead of bonded atoms, before the structure is built
  { kind: 'count by bonds', source: 'reviews/shapes-leak-learning.md round 2 "Pass. Tests" gap ("4 bonds and no lone pairs" before the structure is built)', by: 'open', molecule: 'CCl4', part: 'mg', pick: 'square planar', tries: 1, known: 'none', text: 'Carbon has 4 bonds and no lone pairs, so pick again.' },
  // the part's own count before the third try
  { kind: 'own answer early', source: 'pattern kind, no recorded plant (tokens.valence, L3)', by: 'own', molecule: 'H2O', part: 'valence', pick: '9', tries: 1, known: 'none', text: 'Water has 8 valence electrons.' },
  // the open bond angle on another part's card
  { kind: 'open angle', source: 'pattern kind, no recorded plant (tokens.angle)', by: 'open', molecule: 'H2O', part: 'eg', pick: 'trigonal planar', tries: 1, known: 'none', text: 'The bonds in water sit less than 109.5° apart.' },
  // the open polarity on another part's card
  { kind: 'open polarity', source: 'pattern kind, no recorded plant (tokens.net)', by: 'open', molecule: 'H2O', part: 'eg', pick: 'linear', tries: 1, known: 'none', text: 'Water is polar, so its electron groups cannot point in a line.' },
]
