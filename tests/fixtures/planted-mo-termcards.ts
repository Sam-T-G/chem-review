// Planted faults for the key-term card checks of tests/mo-termcards.test.ts (P-SHOTS; CHECK-AUDIT-2026-11-30 §5 item 7).
// Plain data. Each is a change to one real card (`term`) as it opens on a real screen of the sweep (`ctx`: the first
// screen whose step or screen, species and open part match, where the card opens), run through every give-away check
// of the file (`CARD_CHECKS`); at least one must name it. The kinds are the M-TERMS reviewer's plants
// (plan/reviews/w4b-mterms-review.md: round 1 Major 1 and 2, round 2 R2-M1 and R2-M2, round 3 R3-B1; BUILD-LOG L121:
// the new checks caught 5 more give-aways) and the rules of terms-and-nav.md §2.3 (MT1 to MT12).
// `missed` pins a kind no check catches today (the test then expects no finding; a fix flips it).
export type PlantedTermCard = {
  kind: string
  source: string
  ctx: { step?: string; screen?: string; species?: string; open?: string; lesson?: string }
  term: string
  patch: { example?: string; note?: string | null; also?: string | null; means?: string; pictureLabel?: string; picture?: unknown }
  missed?: string
}

const R1 = 'w4b-mterms-review round 1'
export const PLANTED_TERMCARDS: readonly PlantedTermCard[] = [
  // the card's picture draws the screen's own molecule, filled (MT1 reads pictures)
  { kind: "picture of the screen's molecule (3a)", source: `${R1} Major 1 plant 3a (bond order card's N2 example draws O2 on O2's G4.3)`, ctx: { step: 'G4.3', species: 'o2', open: 'G4.3' }, term: 'bond-order', patch: { picture: { kind: 'levels', diagram: 'unmixed', species: 'o2', filled: true, bands: true } } },
  { kind: "picture of the screen's ion (3b)", source: `${R1} Major 1 plant 3b (paired card's H2^− example draws the screen's species, on G5.1)`, ctx: { step: 'G5.1', species: 'h2-m1', open: 'G5.1' }, term: 'paired', patch: { picture: { kind: 'levels', diagram: '1s', species: 'h2-m1', filled: true } } },
  // the example states the screen's bond order
  { kind: 'example states the screen bond order (1a)', source: `${R1} Major 2 plant 1a (He2^+ example loses its bo tag and shows on ½ screens)`, ctx: { step: 'G4.3', species: 'h2-p1', open: 'G4.3' }, term: 'bond-order', patch: { example: 'He2^+ has bond order ½: 2 bonding electrons and 1 antibonding.' } },
  // holds together, in other words
  { kind: 'forms in other words (1c)', source: `${R1} Major 2 plant 1c (G4.4 on He2: "...so its 2 atoms come apart.")`, ctx: { step: 'G4.4', species: 'he2', open: 'G4.4' }, term: 'bond-order', patch: { note: 'A molecule with 2 bonding and 2 antibonding electrons has nothing left over, so its 2 atoms come apart.' } },
  // the sort rule in words
  { kind: 'sort rule with "asterisk" (2a)', source: `${R1} Major 2 plant 2a (antibonding keep-in-mind on G4.1)`, ctx: { step: 'G4.1', open: 'G4.1' }, term: 'antibonding', patch: { note: 'Every orbital written with an asterisk after its Greek letter is antibonding.' } },
  { kind: 'sort rule with "star" (2c)', source: `${R1} Major 2 plant 2c`, ctx: { step: 'G4.1', open: 'G4.1' }, term: 'antibonding', patch: { note: 'Every orbital written with a star is antibonding.' } },
  // the order in words
  { kind: 'order without names or "below" (2b2)', source: `${R1} Major 2 plant 2b2 (G2, L9 N2)`, ctx: { step: 'G2', species: 'n2', open: 'G2' }, term: 'mo-diagram', patch: { note: 'The lighter period 2 molecules put π2p under σ2p, and the heavier ones put σ2p under π2p.' } },
  { kind: 'order with "before" (R2-M2)', source: 'w4b-mterms-review round 2 R2-M2 (the "fills before" G2 line)', ctx: { step: 'G2', species: 'n2', open: 'G2' }, term: 'mo-diagram', patch: { note: 'In the first half of the period 2 row π2p fills before σ2p, and in the second half σ2p fills before π2p.' } },
  // a table picture that writes the asked atom's count
  { kind: "table picture writes the asked atom's count (R2-M1)", source: 'w4b-mterms-review round 2 R2-M1 (every count drawn with no attribute)', ctx: { step: 'G1a', species: 'o2', open: 'G1a' }, term: 'valence', patch: { picture: { kind: 'table', mark: 'O', split: false } } },
  // bands on the sort
  { kind: 'banded diagram on the sort (R3-B1)', source: 'w4b-mterms-review round 3 R3-B1 (bond order card N2 and C2 diagrams carry bands on G4.1)', ctx: { step: 'G4.1', open: 'G4.1' }, term: 'bond-order', patch: { picture: { kind: 'levels', diagram: 'mixed', species: 'c2', filled: true, bands: true } } },
  // an also line that names a level and its kind on the sort
  { kind: 'also line names σ* as antibonding on the sort (R2-B2)', source: 'w4b-mterms-review round 2 R2-B2 (sigma\'s also line on G4.1)', ctx: { step: 'G4.1', open: 'G4.1' }, term: 'sigma', patch: { also: 'Written σ, σ* is the antibonding one' } },
  // MT2: a molecule with the screen's electron count
  { kind: 'example names a molecule with the screen electron count (MT2)', source: 'terms-and-nav.md §2.3 MT2 (same count, same answers)', ctx: { step: 'G3', species: 'n2', open: 'G3' }, term: 'aufbau', patch: { example: 'C2^2− fills σ2s, σ*2s, π2p and σ2p.' } },
  // MT3: an atom with the asked atom's valence count
  { kind: "example names an atom with the asked atom's count (MT3)", source: 'terms-and-nav.md §2.3 MT3', ctx: { step: 'G1a', species: 'n2', open: 'G1a' }, term: 'valence', patch: { example: 'Phosphorus has 5 valence electrons in its outer shell.' } },
  // MT8: a lesson not reached
  { kind: 'example uses O2 before L10 (MT8)', source: 'terms-and-nav.md §2.3 MT8 (O2 before L10)', ctx: { step: 'G4.3', open: 'G4.3', lesson: 'L4' }, term: 'bond-order', patch: { example: 'O2 has bond order 2.' } },
  // MT10: the O2 story
  { kind: 'the O2 story (MT10)', source: 'terms-and-nav.md §2.3 MT10', ctx: { step: 'G5.1', species: 'h2-m1', open: 'G5.1' }, term: 'paired', patch: { example: "O2's Lewis structure pairs every electron, but O2 has 2 unpaired electrons." } },
]
