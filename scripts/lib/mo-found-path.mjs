// The foundations screens for the design evidence (M-FOUND, W4b; scripts/evidence.mjs plan `mo-found`): each screen of
// L0 to L3 and L6 at rest, the reveals of H1, H2, H3 and H4 as pressed moments, and the end frames. Setup goes through
// __mo.store (an entry in a phase; the screen opens itself); every answer is a real press or drag.
const SEL = {
  pick: (v) => `.mo [data-region="panel"] [data-value="${v}"]`,
  next: '.mo [data-region="panel"] [data-fact="next"]',
}
async function entry(b, o) {
  await b.eval(({ lesson, set = 'main', entry, phase, setup = '' }) => {
    const st = window.__mo.store
    const g = st.getState()
    st.set({ ...g, mode: 'lessons', lesson, set, entry, species: entry.includes(':') ? null : entry, member: null, screen: null, step: null, move: 0, answers: {}, lastWrong: {}, predictions: {}, masked: [], atom: null, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 }, draft: setup ? { setup: { kind: 'choice', value: setup } } : {}, ladder: { ...g.ladder, [set]: { phase, streak: { count: 0, on: [] }, coverage: [], known: false } }, queue: [] })
  }, o)
  await b.wait(900)
}
const settle = (b) => b.wait(2600)

/** The foundations walk. `tier` is the ?fx= pin (full, lite or still). */
export async function foundPath(b, at, tier = 'full') {
  await b.goto(`/mo?fx=${tier}`)
  await b.page.waitForFunction(() => !!window.__mo)
  await entry(b, { lesson: 'L0', set: 'boxes', entry: 'item:boxes-C', phase: 'worked' })
  await at('f0-0-open')
  for (let i = 0; i < 5; i++) await b.press(SEL.next, { after: 400 })
  await at('f0-0-predict')
  await b.press('.mo [data-box="2p-y"]', { after: 900 })
  await at('f0-0-reveal')
  await entry(b, { lesson: 'L0', set: 'boxes', entry: 'item:boxes-O', phase: 'independent' })
  await at('f0-1i-open')
  for (const x of ['1s', '1s', '2s', '2s', '2p-x', '2p-x', '2p-y', '2p-y']) await b.press(`.mo [data-box="${x}"]`, { after: 120 })
  await b.press('.mo [data-fact="check"]', { after: 900 })
  await at('f0-1i-card')
  await entry(b, { lesson: 'L0', set: 'valence', entry: 'item:valence-He', phase: 'independent' })
  await at('f0-4-open')
  await entry(b, { lesson: 'L0', set: 'shapes', entry: 'item:shapes-F0-3', phase: 'faded', setup: 's,p,two-s' })
  await at('f0-3-q1')
  await b.press('.mo .mo-ftile[data-value="p"]', { after: 700 })
  await at('f0-3-q2')
  await entry(b, { lesson: 'L0', set: 'shapes', entry: 'item:shapes-F0-3i', phase: 'independent', setup: 'across:p,s,two-s:+' })
  await at('f0-3i-open')
  await entry(b, { lesson: 'L1', entry: 'item:F1-1', phase: 'worked' })
  await at('f1-1-predict')
  await b.press(SEL.pick('taller'))
  await settle(b)
  await at('f1-1-h1-end')
  // F1-2's H1.cancel end frame (PM C6)
  await entry(b, { lesson: 'L1', entry: 'item:F1-2', phase: 'worked' })
  await b.eval(() => { const st = window.__mo.store; st.set({ ...st.getState(), answers: { ...st.getState().answers, 'screen:F1-2:drag': { tries: 0, right: true, answer: null, given: false } } }) })
  await b.wait(400)
  await b.press(SEL.pick('flat'))
  await settle(b)
  await at('f1-2-h1-end')
  await entry(b, { lesson: 'L1', entry: 'item:F1-3', phase: 'worked' })
  await at('f1-3-open')
  await entry(b, { lesson: 'L1', entry: 'item:F1-4', phase: 'faded' })
  await at('f1-4-predict')
  await b.press(SEL.pick('bigger'))
  await settle(b)
  await at('f1-4-h2-end')
  await entry(b, { lesson: 'L1', entry: 'item:F1-5', phase: 'faded' })
  await b.press('.mo [data-fact="flip"]', { after: 600 })
  await at('f1-5-predict')
  await b.press('.mo [data-axis="halfway"]')
  await settle(b)
  await at('f1-5-h2-end')
  await entry(b, { lesson: 'L1', entry: 'item:F1-6', phase: 'faded' })
  await at('f1-6-predict')
  // F1-I's antibonding end frame (PM C6)
  await entry(b, { lesson: 'L1', entry: 'item:F1-I', phase: 'independent', setup: 'anti-r' })
  await b.press(SEL.pick('antibonding'), { after: 700 })
  await b.press('.mo [data-axis="halfway"]')
  await settle(b)
  await at('f1-i-end')
  await entry(b, { lesson: 'L2', entry: 'h2', phase: 'worked' })
  await at('f2-1-open')
  await entry(b, { lesson: 'L2', entry: 'he2', phase: 'faded' })
  await at('f2-l-count')
  await entry(b, { lesson: 'L3', entry: 'he2', phase: 'faded' })
  await at('f2-5-predict')
  // H3: F2-5's pick, then L3's fill with the app's σ1s pair; the student's two σ*1s electrons are set through the store
  // (the board's own drags are M-DIAG's and checked there), and H3.apart plays with the pair view (design r1)
  await b.press(SEL.pick('no'), { after: 900 })
  await b.press(SEL.next, { after: 900 })
  await at('l3-board')
  const fillIn = (level) => b.eval((lv) => {
    const st = window.__mo.store
    const g = st.getState()
    st.set({ ...g, board: { ...g.board, placed: { ...g.board.placed, [lv]: ['up', 'down'] }, owner: { ...g.board.owner, [lv]: ['student', 'student'] }, bank: 0 } })
  }, level)
  await fillIn('sigma1s-star')
  await settle(b)
  await at('h3-apart-end')
  // H3.forms from a real F2-4 fill: σ1s holds the first electron, the second goes in by a real press (PM C3)
  await entry(b, { lesson: 'L3', entry: 'h2', phase: 'worked' })
  await b.eval(() => { const st = window.__mo.store; const g = st.getState(); st.set({ ...g, step: 'G3', board: { placed: { sigma1s: ['up'] }, owner: { sigma1s: ['app'] }, marks: [], selected: null, bank: 1 } }) })
  await b.wait(700)
  const s1 = await b.eval(() => window.__mo.diagram().levels.flatMap((v) => v.orbitals).find((o) => o.key === 'sigma1s').box)
  await b.tapAt({ x: s1.x + s1.w / 2, y: s1.y + s1.h / 2 - 6 }, '.mo-hit[data-slot="sigma1s"]', { after: 300 })
  await settle(b)
  await at('h3-forms-end')
  await entry(b, { lesson: 'L4', entry: 'item:F2-6', phase: 'worked' })
  await at('f2-6-open')
  await entry(b, { lesson: 'L6', entry: 'item:F1-P1', phase: 'worked' })
  await at('f1-p1-predict')
  await b.press(SEL.pick('bonding'))
  await settle(b)
  await at('f1-p1-reveal')
  await entry(b, { lesson: 'L6', entry: 'item:F1-P2', phase: 'worked' })
  await b.press(SEL.pick('bonding'), { after: 1300 })
  await b.press('.mo [data-fact="flip"]', { after: 1300 })
  await b.press(SEL.pick('antibonding'), { after: 1400 })
  await b.press(SEL.next, { after: 900 })
  await at('f1-p2-z')
  await b.press(SEL.next)
  await settle(b)
  await at('h4-end')
  // F1-P3's three end frames (a, b with H2.zero, c) (PM C6)
  await entry(b, { lesson: 'L6', entry: 'item:F1-P3', phase: 'faded' })
  for (const [part, pick] of [['a', 'bonding'], ['b', 'none'], ['c', 'antibonding']]) {
    await b.press(SEL.pick(pick))
    await settle(b)
    await at(`f1-p3-${part}-end`)
    if (part !== 'c') await b.press(SEL.next, { after: 700 })
  }
  // the Waves tab: open, then the atoms brought together (H2's short) (PM C6)
  await b.goto(`/mo/waves?fx=${tier}`)
  await b.page.waitForFunction(() => !!window.__mo && window.__mo.store.getState().screen === 'waves')
  await b.wait(800)
  await at('waves-open')
  const ra = await b.aim('.mo .mo-fwavesorb [data-cue="atom:right"]')
  const la = await b.aim('.mo .mo-fwavesorb .mo-fface[data-side="left"]')
  await b.drag(ra, { x: la.x + 10, y: ra.y }, '.mo .mo-fwavesorb [data-cue="atom:right"]', { after: 200 })
  await settle(b)
  await at('waves-h2-end')
}

/** The moments filmed: the presses that start H1, H2 and H4, with strips at their beats. */
// each moment has its own file stem; a shared Next press is filmed only in the state its moment names (PM-2026-11-28 C6)
const onScreen = (screen, part) => new Function(`const g = window.__mo.store.getState(); return g.screen === ${JSON.stringify(screen)} && !!g.answers['screen:${screen}:${part}'] === false`)
export const FOUND_MOMENTS = [
  { id: 'h1-add', sel: SEL.pick('taller'), once: true, beats: [0, 300, 750, 1200, 1320, 1600, 2150], next: null, window: 2400 },
  { id: 'h1-cancel', sel: SEL.pick('flat'), once: true, beats: [0, 300, 750, 1200, 1320, 1600, 2150], next: null, window: 2400 },
  { id: 'h2-zero', sel: SEL.pick('none'), once: true, beats: [0, 200, 400, 520, 700], next: null },
  { id: 'z-beat', sel: SEL.next, once: true, when: onScreen('F1-P2', 'z'), beats: [0, 200, 600, 720, 1000], next: null },
  { id: 'h2-bloom', sel: SEL.pick('bigger'), once: true, beats: [0, 350, 750, 1150, 1270, 1550, 2300], next: null, window: 2500 },
  { id: 'h2-node', sel: '.mo [data-axis="halfway"]', once: true, beats: [0, 350, 750, 1150, 1270, 1550, 2400], next: null, window: 2600 },
  { id: 'h2-short', sel: SEL.pick('bonding'), once: true, beats: [0, 200, 400, 520, 700], next: null },
  { id: 'h4', sel: SEL.next, once: true, when: onScreen('F1-P2', 'h4'), beats: [0, 300, 750, 1200, 1690, 1810, 2010, 2350], next: null, window: 2600 },
]
