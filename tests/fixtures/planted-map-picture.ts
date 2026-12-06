// Planted faults for the map picture leak tests in tests/mo-flow.test.ts (M-MAP, T-LEAK §9.14): each is an edit on the
// real mapPicture(lesson) output that draws part of the lesson's first answer, run through `pictureLeaks`. `insert`
// goes in before the first </svg> (the picture's main drawing); `find` (a regex source, replaced everywhere) moves
// what is drawn. The first eleven are the code review's plants (w5-mmap-code.md L1), one at a time as it ran them.

export interface PlantedPicture {
  kind: string
  source: string
  lesson: 'L1' | 'L2' | 'L3' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9' | 'L10' | 'L11' | 'L12' | 'L13'
  insert?: string
  find?: string
  replace?: string
  missed?: string
}

const e = (x: number, y: number) => `<g class="mo-mp-e"><path class="mo-mp-shaft" d="M${x} ${y + 8}V${y - 2}"/><polygon points="${x - 4.6},${y - 2} ${x},${y - 8} ${x + 4.6},${y - 2}"/></g>`

export const PLANTED: readonly PlantedPicture[] = [
  // L3: H2's two electrons drawn on the bars instead of the bank
  { kind: 'L3 electrons on the bars', source: 'reviews/w5-mmap-code.md L1 (caught in round 1)', lesson: 'L3', find: 'class="mo-mp-shaft" d="M([\\d.]+) [\\d.]+V[\\d.]+"', replace: 'class="mo-mp-shaft" d="M$1 80V70"' },
  // L8: the held electron dropped onto the π pair
  { kind: 'L8 electron on the π pair', source: 'reviews/w5-mmap-code.md L1 (caught in round 1)', lesson: 'L8', find: 'class="mo-mp-shaft" d="M([\\d.]+) [\\d.]+V[\\d.]+"', replace: 'class="mo-mp-shaft" d="M$1 92V82"' },
  // L1: the sum row F1-1 asks for
  { kind: 'L1 a third sum wave', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L1', insert: '<path class="mo-mp-wave is-sum" d="M30 124L120 110L210 124"/>' },
  // L5: H2+'s electron on the 1s diagram
  { kind: 'L5 an H2+ electron on the diagram', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L5', insert: e(96, 60) },
  // L6: MO bars under the p lobes
  { kind: 'L6 MO bars under the lobes', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L6', insert: '<path class="mo-mp-bar " d="M70 128h40"/><path class="mo-mp-bar " d="M130 128h40"/>' },
  // L7: σ2s filled on Li2's diagram
  { kind: 'L7 σ2s filled', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L7', insert: e(115, 107) + e(125, 107) },
  // L12: an electron lifted off the π* pair (the answer to G3c)
  { kind: 'L12 the lifted ghost arrow', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L12', insert: e(104, 48) },
  // L13: a bond order in a masked well
  { kind: 'L13 "2.5" in a bond-order well', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L13', find: '>\\?</text>', replace: '>2.5</text>' },
  // L11: a configuration term with no σ in it
  { kind: 'L11 a configuration text without σ', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L11', insert: '<text class="mo-mp-q" x="60" y="78">(2s)^2</text>' },
  // L2: the 1s labels F2-1 asks the student to place
  { kind: 'L2 "1s" labels', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L2', insert: '<text class="mo-mp-q" x="40" y="90">1s</text><text class="mo-mp-q" x="200" y="90">1s</text>' },
  // L10: an MO bar with a ringed (unpaired) electron beside the closed card
  { kind: 'L10 a ring and a bar beside the card', source: 'reviews/w5-mmap-code.md L1 (missed in round 1 and still in round 2, line 138)', lesson: 'L10', insert: '<path class="mo-mp-bar " d="M216 124h20"/><circle class="mo-mp-ring" cx="226" cy="116" r="7"/>' },
  // L9: one of the three G2 boards marked as picked
  { kind: 'L9 a picked mark', source: 'reviews/w5-mmap-code.md L1 fix list ("L9: no picked mark")', lesson: 'L9', insert: '<rect class="mo-mp-pick is-picked" x="160" y="16" width="80" height="110" rx="8"/>' },
]
