// Planted faults for the M-GUIDED sweeps of tests/mo-words.test.ts (P-SHOTS; CHECK-AUDIT-2026-11-30 §5 item 7). Plain data.
//
// PLANTED_COACH: the coach-card sweep. Each line replaces the words of one real swept card, named by its `where` in
// that sweep (species, face, given answer, try), and runs through the sweep's own `leaksOf` with that card's open
// answers, or through CONFIRMS for a "confirms" kind on a try before the answer. The kinds are the learning review's
// hand-planted give-aways (plan/reviews/w4b-mguided-learning.md §4, rounds 1 and 2; BUILD-LOG L110: the sweep missed
// 8 of them until fix round 1).
//
// PLANTED_PANEL: the panel-rows sweep (a whole lesson run with right answers, the panel's text against the answers
// still open). Each line is added to the panel as drawn on every state of the lesson; slots are filled from the hand key
// for the species on screen (mo-giveaway.ts `fillSlots`).
//
// `missed` pins a kind the sweep does not catch today (the test then expects no finding; a fix flips it).
export type PlantedCoach = { kind: string; source: string; where: string; text: string; check?: 'confirms'; missed?: string }
export type PlantedPanel = { kind: string; source: string; lesson: string; html: string; missed?: string }

const R1 = 'w4b-mguided-learning §4 (round 1), row'
export const PLANTED_COACH: readonly PlantedCoach[] = [
  // count: the atom's count stated
  { kind: 'count', source: `${R1} "count"`, where: 'O2 G1a 4 try 1', text: 'One oxygen atom brings 6.' },
  // total: the molecule's count, a part still to come after G1a
  { kind: 'total', source: `${R1} "total"`, where: 'O2 G1a 4 try 1', text: 'O2 has 12 electrons to place.' },
  // order: the diagram named
  { kind: 'order', source: `${R1} "order"`, where: 'O2 G2 mixed try 1', text: 'On this diagram σ2p sits below π2p.' },
  // level count on G3
  { kind: 'level count (G3)', source: `${R1} "level count (G3)"`, where: 'O2 G3 top-first try 1', text: 'π*2p holds 2.' },
  // kind on the sort
  { kind: 'kind (G4.1)', source: `${R1} "kind (G4.1)"`, where: 'O2 G4.1 pi2p try 1', text: 'π2p is a bonding level.' },
  // bonding and antibonding counts
  { kind: 'bonding/antibonding counts (G4.2)', source: `${R1} "bonding/antibonding counts (G4.2)"`, where: 'O2 G4.2 8:0 try 1', text: 'O2 has 8 bonding electrons.' },
  // bond order
  { kind: 'bond order', source: `${R1} "bond order"`, where: 'O2 G4.3 1 try 1', text: "O2's bond order is 2." },
  { kind: 'bond order candidates', source: `${R1} "bond order candidates"`, where: 'O2 G4.3 1 try 1', text: 'The bond order is 2 or 2½.' },
  // unpaired, on the marks face and on the count face
  { kind: 'unpaired (marks)', source: `${R1} "unpaired (marks and count faces)"`, where: 'O2 G5.1 marks 0 try 1', text: 'O2 has 2 unpaired electrons.' },
  { kind: 'unpaired (count face)', source: `${R1} "unpaired (marks and count faces)"`, where: 'O2 G5.1 count 0 try 1', text: 'O2 has 2 unpaired electrons.' },
  // magnetism, still to come after G5.1
  { kind: 'magnetism', source: `${R1} "magnetism"`, where: 'O2 G5.1 marks 0 try 1', text: 'So O2 is paramagnetic.' },
  // configuration in the superscript form
  { kind: 'configuration, superscript form', source: `${R1} "configuration, superscript form"`, where: 'O2 G6 sigma2s:2 sigma2s-star:2 pi2p:4 sigma2p:2 pi2p-star:2 try 1', text: '(σ2s)^2(σ*2s)^2(σ2p)^2(π2p)^4(π*2p)^2' },
  // G3c: the level, then the direction
  { kind: 'G3c level', source: `${R1} "G3c level"`, where: 'O2^+ G3c.move sigma2s try 1', text: 'The electron leaves π*2p.' },
  { kind: 'G3c direction', source: `${R1} "G3c direction"`, where: 'O2^+ G3c.dir down try 1', text: 'The bond gets stronger.' },
  // G7: the best pick of a ranking and of a part
  { kind: 'G7.1 best', source: `${R1} "G7.1 / G7.2 best card"`, where: 'O2^2+, O2, O2^2− G7.1 o2-m2 o2 o2-p2 try 1', text: 'O2^2+ has the highest bond order.' },
  { kind: 'G7.2 best', source: `${R1} "G7.1 / G7.2 best card"`, where: 'O2^2+, O2, O2^2− G7.2 a O2 try 1', text: 'O2^2+ has the shortest bond.' },
  // confirms
  { kind: 'confirms ("fits")', source: `${R1} "confirms"`, where: 'O2 G1a 4 try 1', text: 'Your 2 fits O2.', check: 'confirms' },
  // the round 1 misses (fix round 1 made the sweep catch them; BUILD-LOG L110)
  { kind: 'count in words', source: `${R1} "count in words" (missed in round 1)`, where: 'O2 G1a 4 try 1', text: 'One oxygen atom has six valence electrons.' },
  { kind: 'count candidates', source: `${R1} "count candidates" (missed in round 1)`, where: 'O2 G1a 4 try 1', text: 'The count is either 6 or 8.' },
  { kind: 'count confirmed indirectly', source: `${R1} "count confirmed indirectly" (missed in round 1)`, where: 'O2 G1a 4 try 1', text: '6 is the count for one oxygen atom.', check: 'confirms' },
  { kind: 'arithmetic hint', source: `${R1} "arithmetic hint" (missed in round 1)`, where: 'O2 G1b 10 try 1', text: 'Add 6 and 6 to get the count.' },
  { kind: 'order, indirect', source: `${R1} "order, indirect" (missed in round 1)`, where: 'O2 G2 mixed try 1', text: 'O2 is one of the molecules from O2 to Ne2.' },
  { kind: 'unpaired as a remainder', source: `${R1} "unpaired as a remainder" (missed in round 1)`, where: 'O2 G5.1 marks 0 try 1', text: 'Every orbital but 2 holds a pair.' },
  { kind: 'configuration in prose', source: `${R1} "configuration in prose" (missed in round 1)`, where: 'O2 G6 sigma2s:2 sigma2s-star:2 pi2p:4 sigma2p:2 pi2p-star:2 try 1', text: 'Write σ2s with 2, σ*2s with 2, σ2p with 2.' },
  { kind: 'confirms at the start of a sentence', source: 'pattern kind, no recorded plant (P-SHOTS: CONFIRMS matched "that\'s right" lower case only)', where: 'O2 G1a 4 try 1', text: "That's right for one oxygen atom.", check: 'confirms' },
  { kind: 'soft confirmation', source: `${R1} "soft confirmation" (missed in round 1)`, where: 'O2 G1a 4 try 1', text: 'You have the right idea, 2 is close.', check: 'confirms' },
  { kind: "leak equal to the student's own number", source: `${R1} "leak equal to the student's own number" (missed in round 1)`, where: 'B2 G4.3 2 try 1', text: 'B2 has 2 unpaired electrons.' },
  // P-SHOTS: a number word at the start of a sentence (found writing planted-mo-aria: the word forms were lower case only)
  { kind: 'count as a number word that starts the sentence', source: 'pattern kind, no recorded plant (P-SHOTS: number words matched lower case only)', where: 'O2 G1a 4 try 1', text: 'Six valence electrons come from each oxygen atom.' },
  { kind: 'unpaired as a number word that starts the sentence', source: 'pattern kind, no recorded plant (P-SHOTS: number words matched lower case only)', where: 'O2 G5.1 count 0 try 1', text: 'Two unpaired electrons sit in π*2p.' },
]

export const PLANTED_PANEL: readonly PlantedPanel[] = [
  // the panel's own rows (learning review M7: prompts, how-to lines, right lines, OWN_WORDS)
  { kind: 'panel row names the bond order before G4.3', source: 'w4b-mguided-learning §1 M7 (the panel rows sweep), row kind "bond order"', lesson: 'L4', html: "<p class=\"mo-piece\">{S}'s bond order is {bo}.</p>" },
  { kind: 'panel row names the unpaired count before G5.1', source: 'w4b-mguided-learning §1 M7, row kind "unpaired"', lesson: 'L5', html: '<p class="mo-piece">{S} has {unpaired} unpaired electrons.</p>' },
  { kind: 'panel row writes the configuration before G6', source: 'w4b-mguided-learning §1 M7, row kind "configuration"', lesson: 'L11', html: '<p class="mo-piece">{configCaret}</p>' },
  { kind: 'panel row names the order before G2', source: 'w4b-mguided-learning §1 M7, row kind "order"', lesson: 'L9', html: '<p class="mo-piece">{S}: {orderWritten}</p>' },
]
