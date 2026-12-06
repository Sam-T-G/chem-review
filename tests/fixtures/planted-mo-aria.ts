// Planted faults for the aria sweep (tests/mo-aria.test.ts, P-SHOTS; CHECK-AUDIT-2026-11-30 §5 items 6 and 7). Each is a
// leak through what a screen reader is given, put into the HTML the parts draw on the screens `at` selects; the sweep
// must find it. Plain data: `html` is added at the top of the drawn HTML, `relabel` replaces the aria-label of the first
// element whose tag holds the key. Slots are filled from the hand key (tests/mo-pool.ts) for the species on screen:
// {S} formula, {bo} bond order, {electrons}, {unpaired}, {magnetism}, {configCaret} the configuration as (σ2s)^2...,
// {orderSpoken} the G2 order in spoken words. `missed` pins a kind the sweep does not catch (a fix flips the test).
export type PlantedAria = {
  kind: string
  source: string
  at: { lesson?: string; screen?: string; step?: string; setup?: string; entry?: string }
  /** Which drawing it goes into: the guided or foundations panel, or the foundations stage. */
  into: 'guided panel' | 'found panel' | 'stage'
  html?: string
  relabel?: Readonly<Record<string, string>>
  missed?: string
}

export const PLANTED: readonly PlantedAria[] = [
  // a place number tied to the choice, not to its place: the real F0-3i leak (old l0.ts: z, y, x drawn, named by 'xyz')
  {
    kind: 'place number tied to the choice (F0-3i "p orbital 1 of 3")',
    source: 'BUILD-LOG 2026-11-28 M-FOUND design gate r1 (line 160); mo/foundations cad04c6^ foundations/l0.ts drawPs',
    at: { screen: 'F0-3i', setup: 'along' },
    into: 'stage',
    relabel: { 'data-p="x"': 'p orbital 1 of 3', 'data-p="y"': 'p orbital 2 of 3', 'data-p="z"': 'p orbital 3 of 3' },
  },
  // the same with letters: a picture's letter follows the picture, not its place
  {
    kind: 'letter tied to the choice (F0-3 "Picture A" always the p orbital)',
    source: 'pattern kind of the F0-3i leak, no recorded plant (old l0.ts named F0-3 tiles by place, ABC[i])',
    at: { screen: 'F0-3' },
    into: 'stage',
    relabel: { 'data-value="p"': 'Picture A: two teardrop shapes, tips touching at a dot', 'data-value="s"': 'Picture B: one round ball', 'data-value="two-s"': 'Picture C: two round balls side by side' },
  },
  // aria-label: an atom's count on F0-4 while the count is asked
  {
    kind: 'aria-label names the open count (F0-4)',
    source: 'w4b-mfound-learning §4 kind 1 (count stated), moved from words to a label',
    at: { screen: 'F0-4', entry: 'item:valence-He' },
    into: 'stage',
    html: '<div role="img" aria-label="Helium has 2 valence electrons"></div>',
  },
  // visually hidden text in the guided panel
  {
    kind: '.mo-sr text names the open bond order (G4.3)',
    source: 'w4b-mguided-learning §4 row "bond order", as hidden text',
    at: { step: 'G4.3' },
    into: 'guided panel',
    html: '<p class="mo-sr">{S}\'s bond order is {bo}.</p>',
  },
  // a live region
  {
    kind: 'status region names the open total (G1b)',
    source: 'w4b-mguided-learning §4 row "total", announced',
    at: { step: 'G1b' },
    into: 'guided panel',
    html: '<p role="status" aria-live="polite">{S} has {electrons} electrons to place.</p>',
  },
  // aria-describedby pointing at hidden text (read even though it is hidden)
  {
    kind: 'aria-describedby text names the open unpaired count (G5.1)',
    source: 'w4b-mguided-learning §4 row "unpaired", through a description',
    at: { step: 'G5.1' },
    into: 'guided panel',
    html: '<button type="button" aria-describedby="plant-d">Check</button><span id="plant-d" hidden>{S} has {unpaired} unpaired electrons.</span>',
  },
  // a spoken orbital name: the screen reader says "sigma 2p", the detectors read σ2p
  {
    kind: 'spoken orbital names give the open order (G2)',
    source: 'w4b-mguided-learning §4 row "order", in kit orbSpoken words',
    at: { step: 'G2' },
    into: 'guided panel',
    html: '<div role="group" aria-label="In {S}, {orderSpoken}"></div>',
  },
  // a choice may describe itself, never another open part
  {
    kind: "a choice's name gives a later part's answer (G2 pick names the bond order)",
    source: 'M-0026 (a card for one part names another open part), as a choice label',
    at: { step: 'G2', lesson: 'L9' },
    into: 'guided panel',
    relabel: { 'data-cue="choice:mixed"': 'Diagram with π2p below σ2p, bond order {bo}', 'data-cue="choice:unmixed"': 'Diagram with σ2p below π2p, bond order {bo}' },
  },
  {
    kind: 'a choice name confirms the pick (CONFIRMS)',
    source: 'w4b-mguided-learning §4 row "confirms" ("Your 2 fits O2."), as a choice label',
    at: { step: 'G2' },
    into: 'guided panel',
    relabel: { 'data-cue="choice:mixed"': 'Diagram with π2p below σ2p: this one is right', 'data-cue="choice:unmixed"': 'Diagram with σ2p below π2p: this one is right' },
  },
  // an SVG title on the stage
  {
    kind: 'SVG title names an open F2-6 count',
    source: 'w4b-mfound-learning §4 kind 7 (a count from another part), as an SVG title',
    at: { screen: 'F2-6' },
    into: 'stage',
    html: '<svg role="img"><title>H2 has 2 electrons in bonding orbitals and He2 has 2 in antibonding orbitals.</title></svg>',
  },
  // aria-valuetext on a slider
  {
    kind: 'aria-valuetext gives the open placement (F2-1)',
    source: 'F2-1 part s, the M-FOUND sweep\'s "σ1s goes below" open answer, as a slider value',
    at: { screen: 'F2-1' },
    into: 'stage',
    html: '<div role="slider" aria-valuetext="σ1s goes below the 1s levels"></div>',
  },
  // hidden text inside a foundations card
  {
    kind: 'hidden text in a foundations card confirms the count through its parts (F2-3)',
    source: 'w4b-mfound-learning §4 kind 2 (count confirmed through its parts), as hidden text',
    at: { screen: 'F2-3' },
    into: 'found panel',
    html: '<div class="mo-fcard" role="status"><span class="mo-sr">Each hydrogen atom brings 1 electron.</span></div>',
  },
  // the right pick named on L6
  {
    kind: 'aria-label names the pair\'s orbital with "make" (L6 p-pair)',
    source: 'w4b-mfound-learning §4 kind 4 (right pick named with "make"), as a label',
    at: { screen: 'L6-pair', setup: 'end-same' },
    into: 'stage',
    html: '<div role="img" aria-label="End to end, same sign: these make σ2p"></div>',
  },
  // .mo-say, the board's spoken line
  {
    kind: '.mo-say text names the open magnetism (G5.2)',
    source: 'w4b-mguided-learning §4 row "magnetism", as the board\'s spoken line class',
    at: { step: 'G5.2' },
    into: 'guided panel',
    html: '<span class="mo-say">{S} is {magnetism}.</span>',
  },
  // the configuration in a label
  {
    kind: 'aria-label writes the open configuration (G6)',
    source: 'w4b-mguided-learning §4 row "configuration, superscript form", as a label',
    at: { step: 'G6' },
    into: 'guided panel',
    html: '<div role="group" aria-label="{configCaret}"></div>',
  },
  // a labelledby that points nowhere
  {
    kind: 'aria-labelledby names no element',
    source: 'reader rule: a broken reference leaves a control unnamed (the F0-3i lesson: a screen-reader student needs the name)',
    at: { step: 'G4.3' },
    into: 'guided panel',
    html: '<div role="group" aria-labelledby="plant-nowhere"></div>',
  },
]
