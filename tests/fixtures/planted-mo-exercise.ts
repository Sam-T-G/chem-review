// Planted faults for the give-away sweep in tests/mo-exercise.test.ts (M-PRACTICE's sheet, M-0010). Each line is
// read the way the sweep reads a card or a why-line on a real sheet: `line` runs `lineLeaks` with the species'
// `giveaways` patterns against `couldBeOpen` for the part the card belongs to, and `format` runs the P-01 check
// (`formatNumbers`) for the sheet's own bond order. `missed` pins a kind the sweep cannot see today, so a detector
// that learns it turns that test red on purpose.

export interface PlantedPractice {
  kind: string
  source: string
  by: 'line' | 'format'
  /** The sheet's species key, as in SHEET_KEYS. */
  species: string
  /** The part whose card or why-line carries the planted line (the parts that can still be open come from it). */
  part: 1 | 2 | 3 | 4 | 5 | 6 | 7
  known: 'all' | 'upTo8'
  text: string
  missed?: string
}

export const PLANTED: readonly PlantedPractice[] = [
  // the bond order stated at the end of a sentence
  { kind: 'bond order stated', source: 'pattern kind, no recorded plant (giveaways part 4)', by: 'line', species: 'o2', part: 1, known: 'all', text: "O2's bond order is 2." },
  // the bond order stated mid-sentence
  { kind: 'bond order stated mid-sentence', source: 'pattern kind, no recorded plant (giveaways part 4)', by: 'line', species: 'n2', part: 1, known: 'all', text: 'N2 has a bond order of 3 once every electron is placed.' },
  // the open diagram order stated
  { kind: 'order stated', source: 'pattern kind, no recorded plant (giveaways part 2; M-0010)', by: 'line', species: 'n2', part: 1, known: 'all', text: 'In N2, π2p sits below σ2p.' },
  // the open diagram order given by the range of molecules that use it
  { kind: 'order by range', source: 'pattern kind, no recorded plant (giveaways part 2 "From (Li2|O2) to (N2|Ne2)")', by: 'line', species: 'o2', part: 1, known: 'all', text: 'From O2 to Ne2, σ2p sits lowest of the 2p levels.' },
  // a list of orbitals written in diagram order, which shows which of σ2p and π2p is lower
  { kind: 'order by a list in diagram order', source: 'src/modules/mo/practice/sheet.ts order names comment (M-0010, practice.md §9.1)', by: 'line', species: 'n2', part: 1, known: 'all', text: "N2's electrons go into σ2s, σ*2s, π2p and σ2p." },
  // the open fill given as a level's count
  { kind: 'fill: a level count', source: 'tests/mo-exercise.test.ts giveaways part 3 ("the fill (code review r1)")', by: 'line', species: 'o2', part: 1, known: 'all', text: "π*2p has 2 of O2's electrons." },
  // the open fill given as the list of orbitals that hold electrons
  { kind: 'fill: the filled orbitals in brackets', source: 'tests/mo-exercise.test.ts giveaways part 3 ("the fill (code review r1)")', by: 'line', species: 'o2', part: 1, known: 'all', text: 'The electrons sit in (σ2s, σ*2s, σ2p, π2p, π*2p).' },
  // the open unpaired count
  { kind: 'unpaired count', source: 'pattern kind, no recorded plant (giveaways part 5)', by: 'line', species: 'o2', part: 4, known: 'all', text: 'O2 has 2 unpaired electrons.' },
  // the open magnetism pick
  { kind: 'magnetism', source: 'pattern kind, no recorded plant (giveaways part 5)', by: 'line', species: 'o2', part: 4, known: 'all', text: 'So O2 is paramagnetic.' },
  // the whole open configuration
  { kind: 'configuration', source: 'pattern kind, no recorded plant (giveaways part 6)', by: 'line', species: 'o2', part: 4, known: 'all', text: 'Its configuration is (σ2s)^2(σ*2s)^2(σ2p)^2(π2p)^4(π*2p)^2.' },
  // one term of the open configuration
  { kind: 'configuration: one term', source: 'pattern kind, no recorded plant (the guided sweep has OPEN.term; practice part 6 matches the whole configuration only)', by: 'line', species: 'o2', part: 4, known: 'all', text: 'O2 ends in (π*2p)^2.', missed: 'part 6 matches the whole configuration only; a single right term like (σ2s)^2 is right on most species, so a term rule needs a choice of which terms count' },
  // the open direction of part 7
  { kind: 'direction', source: 'pattern kind, no recorded plant (giveaways part 7)', by: 'line', species: 'o2', part: 1, known: 'all', text: 'Taking an electron off O2 and the bond order goes up.' },
  // the open direction of part 7 in other words
  { kind: 'direction in other words', source: 'pattern kind, no recorded plant (giveaways part 7)', by: 'line', species: 'o2', part: 1, known: 'all', text: 'Take an electron off O2 and its bond order rises.' },
  // the open direction told as bond strength
  { kind: 'direction as bond strength', source: 'pattern kind, no recorded plant (giveaways part 7)', by: 'line', species: 'o2', part: 5, known: 'all', text: 'Take an electron off O2 and the bond gets stronger.', missed: 'part 7 reads bond order words only; "stronger" and "weaker" are true of other parts\' cards too, so a rule needs the change card context' },
  // a format line whose example is the sheet's own bond order
  { kind: 'format example is the answer', source: 'plan C-practice/practice.md P-01 (blocking): the example never equals the item bond order (B2^- 1½)', by: 'format', species: 'b2-m1', part: 4, known: 'all', text: 'Type the bond order as a number, for example 3, 1.5 or 1 1/2.' },
]
