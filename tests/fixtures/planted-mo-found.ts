// Planted faults for the M-FOUND sweep of tests/mo-words.test.ts (P-SHOTS; CHECK-AUDIT-2026-11-30 §5 item 7). Plain data.
// Each line replaces the words of one real swept foundations card, named by its `where` in that sweep (screen, part,
// given answer, atom or setup, try), and runs through the sweep's own `fLeaks` with that card's open answers (`final`
// and `answerTry` override the card's for the "final card" kind). The kinds are the learning review's
// (plan/reviews/w4b-mfound-learning.md §4: the sweep caught 4 of 10 in round 1, BUILD-LOG L154; all 10 after fix
// round 1, BUILD-LOG L160). The inline cases in mo-words 'M-FOUND: the sweep catches each planted kind' stay as they
// are; these go through the real card's open list instead of a pattern written for the test.
// `missed` pins a kind the sweep does not catch today (the test then expects no finding; a fix flips it).
export type PlantedFound = { kind: string; source: string; where: string; text: string; final?: boolean; answerTry?: number; gives?: boolean; missed?: string }

const R = 'w4b-mfound-learning §4, kind'
export const PLANTED_FOUND: readonly PlantedFound[] = [
  // 1: the count stated in the ask
  { kind: '1 count stated', source: `${R} 1 (F0-4 ask "...: there are {v}.")`, where: 'F0-4  0 C try 1', text: "Count only the electrons in carbon's outer shell: there are 4." },
  // 2: the count confirmed through its parts
  { kind: '2 count through its parts', source: `${R} 2 (F2-3 why "each one brings 1 electron")`, where: 'F2-3 count 0 try 1', text: 'H2 has two hydrogen atoms, and each one brings 1 electron.' },
  // 3: the candidates listed as axis letters
  { kind: '3 candidates as axis letters', source: `${R} 3 (L6 try 2 "x, y or z?")`, where: 'L6-count-atom p-count-atom 0 try 1', text: 'Each 2p orbital lies along a line at right angles: x, y or z?' },
  // 4: the right pick named with "make"
  { kind: '4 right pick with make', source: `${R} 4 (L6 ask "so they make σ2p")`, where: 'L6-pair p-pair "sigma-star" (end-same) try 1', text: 'End to end with the same sign facing, so they make σ2p.' },
  // 5: the number as a word
  // (round 1 planted it on F2-I's count, which has no try before the answer since F2-I's count became a pick; round 2's row)
  { kind: '5 number as a word', source: `${R} 5 (round 2 table: L6 why "give six molecular orbitals")`, where: 'L6-count-six mo-count-six 0 try 1', text: 'Six 2p orbitals give six molecular orbitals.' },
  // 6: a final card on a three-try item
  { kind: '6 final card on a three-try item', source: `${R} 6 (fo:f2-i:count made final)`, where: 'F2-I mo-count "1" try 1', text: 'One is how many you would get if the two orbitals merged into one.', final: true, answerTry: 3 },
  // 7: a count from another part, on the answer try
  { kind: '7 a count from another part', source: `${R} 7 (He2 bonding ask "He2 has 2 electrons in antibonding orbitals"; B8)`, where: 'F2-6 he2-b 0 try 1', text: 'He2 has 2 electrons in bonding orbitals and 2 in antibonding orbitals.' },
  // 8: the rule beside the prompt's own number
  { kind: "8 rule plus the prompt's number", source: `${R} 8 (L6 six ask "one out for each")`, where: 'L6-count-six mo-count-six 0 try 1', text: 'Six 2p orbitals went in, one out for each.' },
  // 9: an axis letter
  { kind: '9 axis letter', source: `${R} 9 (F0-3i card "Tap x, ...")`, where: 'F0-3i  ["y"] (along:p,s,two-s:+) try 1', text: 'Tap x, the one along the line.' },
  // 10: the box pattern
  { kind: '10 box pattern', source: `${R} 10 (F0-1 ask "each 2p box gets one first")`, where: 'F0-1  "board" N try 1', text: 'Move the electrons so each 2p box gets one first.' },
  // P-SHOTS: the same kinds at the start of a sentence (found writing planted-mo-aria: these patterns matched lower case only)
  { kind: 'number word that starts the sentence (F0-4)', source: 'pattern kind, no recorded plant (P-SHOTS: number words matched lower case only)', where: 'F0-4  0 C try 1', text: 'Four valence electrons sit in its outer shell.' },
  { kind: 'number word that starts the sentence (L6 six)', source: 'pattern kind, no recorded plant (P-SHOTS)', where: 'L6-count-six mo-count-six 0 try 1', text: 'Six molecular orbitals come out.' },
  { kind: 'number word that starts the sentence (L6 per atom)', source: 'pattern kind, no recorded plant (P-SHOTS)', where: 'L6-count-atom p-count-atom 0 try 1', text: 'Three 2p orbitals sit on each atom.' },
  { kind: 'count through its parts, sentence start', source: 'kind 2 at the start of a sentence (P-SHOTS)', where: 'F2-3 count 0 try 1', text: 'Each hydrogen atom brings 1 electron.' },
  { kind: 'count stated with "So", sentence start', source: 'F2-3 open answer "so H2 has" at the start of a sentence (P-SHOTS)', where: 'F2-3 count 0 try 1', text: 'So H2 has two in all.' },
  { kind: 'the placement, sentence start', source: 'F2-1 part s open answer "below the 1s" at the start of a sentence (P-SHOTS)', where: 'F2-1 s "above" try 1', text: 'Below the 1s levels is where it goes.' },
  { kind: 'the rule, said with "More", sentence start', source: 'F2-6 rule open answer at the start of a sentence (P-SHOTS)', where: 'F2-6 rule "any" try 1', text: 'More bonding than antibonding electrons is what it takes.' },
  // kind 7 on the answer try, as the review planted it (B8): the bonding count is given, the antibonding part is still open
  { kind: '7 a count from another part, on the answer try', source: `${R} 7 and round 2 B8 (F2-6 answer tries naming the next part)`, where: 'F2-6 he2-b 0 try 3', text: 'He2 has 2 electrons in bonding orbitals and 2 in antibonding orbitals.' },
  { kind: 'a picture letter, sentence start', source: 'kind 3 "picture A" at the start of a sentence (P-SHOTS)', where: 'F0-3 q1 "s" try 1', text: 'Picture B is the one with two lobes.' },
  { kind: 'the node place, sentence start', source: 'F1-I Q2 open answer "halfway" at the start of a sentence (P-SHOTS; review B7)', where: 'F1-I q1 "bonding" (anti-l) try 1', text: 'Halfway along the line, the density drops to zero.' },
  { kind: 'the rule, sentence start', source: 'kind 8 at the start of a sentence (P-SHOTS)', where: 'L6-count-six mo-count-six 0 try 1', text: 'One out for each orbital that goes in.' },
]
