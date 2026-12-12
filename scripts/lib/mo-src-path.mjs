// M-SRC (2026-12-05): the moments the sourced research changed, for the design evidence (scripts/evidence.mjs plan
// `mo-src`): F2-1's σ1s line (L2) and F2-5's He2 line (L3) from OS 8.4, G5.1's answer then G5.2's right lines with the
// magnet on B2 (paramagnetic) and N2 (diamagnetic), and He2's G5.2 with no magnet (bond order 0; SOURCES-2026-11-30 §Q36,
// §Q41; fix round 2 films from G5.1's answer).
// Setup goes through __mo.store; every answer is a real press or drag.
import { setUp } from '../check-mo-guided.mjs'

const G5 = ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1']
const ud = ['up', 'down']
const FILLS = {
  b2: { sigma2s: ud, 'sigma2s-star': ud, 'pi2p-y': ['up'], 'pi2p-z': ['up'] },
  n2: { sigma2s: ud, 'sigma2s-star': ud, 'pi2p-y': ud, 'pi2p-z': ud, sigma2p: ud },
  he2: { sigma1s: ud, 'sigma1s-star': ud },
}

async function entry(b, o) {
  await b.eval(({ lesson, entry, phase }) => {
    const st = window.__mo.store
    const g = st.getState()
    st.set({ ...g, mode: 'lessons', lesson, set: 'main', entry, species: entry, member: null, screen: null, step: null, move: 0, answers: {}, lastWrong: {}, predictions: {}, masked: [], atom: null, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 }, draft: {}, ladder: { ...g.ladder, main: { phase, streak: { count: 0, on: [] }, coverage: [], known: false } }, queue: [] })
  }, o)
  await b.wait(900)
}

export async function srcEvidence(b, at) {
  await b.goto('/mo?fx=full')
  await b.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
  // L2, F2-1: σ1s dragged below the 1s levels; the right line names "attracted by both nuclei at once"
  await entry(b, { lesson: 'L2', entry: 'h2', phase: 'worked' })
  const w1 = await b.centerOf('.mo .mo-fwait')
  const below = await b.centerOf('.mo [data-height="below"]')
  await b.drag(w1, { x: below.x, y: below.y + (b.touch ? 40 : 0) }, '.mo .mo-fwait', { after: 1600 })
  await at('f2-1-right')
  // L3, F2-5: "No" on the prediction, the app's σ1s pair, the student's σ*1s pair (store, as mo-found-path), H3 apart's line
  await entry(b, { lesson: 'L3', entry: 'he2', phase: 'faded' })
  await b.press('.mo [data-region="panel"] [data-value="no"]', { after: 900 })
  await b.press('.mo [data-region="panel"] [data-fact="next"]', { after: 900 })
  await b.eval(() => {
    const st = window.__mo.store
    const g = st.getState()
    st.set({ ...g, board: { ...g.board, placed: { ...g.board.placed, 'sigma1s-star': ['up', 'down'] }, owner: { ...g.board.owner, 'sigma1s-star': ['student', 'student'] }, bank: 0 } })
  })
  await b.wait(3200)
  await at('f2-5-reveal')
  // B2 (paramagnetic, the magnet pulls) and N2 (diamagnetic, the magnet dimmed), L9 independent, from G5.1's answer
  // through G5.2 and the magnet (fix round 2, code R2-M1: the head is laid out at the Next into G5 and holds still after)
  for (const c of [{ entry: 'b2', marks: ['pi2p-y', 'pi2p-z'], pick: 'paramagnetic', at: 'g5-2-b2-para' }, { entry: 'n2', marks: [], pick: 'diamagnetic', at: 'g5-2-n2-dia' }]) {
    await setUp(b, { lesson: 'L9', phase: 'independent', entry: c.entry, step: 'G5.1', settled: G5.slice(0, 7), fill: FILLS[c.entry] })
    await at(`g5-1-${c.entry}-open`)
    for (const k of c.marks) {
      const o = await b.eval((k) => window.__mo.diagram().levels.flatMap((l) => l.orbitals).find((x) => x.key === k), k)
      await b.tapAt({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, `.mo-hit[data-slot="${k}"]`, { after: 300 })
    }
    await b.press('.mo [data-k="g51-btn"] [data-act="check"]', { after: 1500 })
    await at(`g5-2-${c.entry}-open`)
    await b.press(`.mo [data-act="pick"][data-v="${c.pick}"]`, { after: 2400 })
    await at(c.at)
  }
  // He2, bond order 0 (L5 independent): the line has no magnet sentence and no magnet comes in
  await setUp(b, { lesson: 'L5', phase: 'independent', entry: 'he2', step: 'G5.2', settled: [...G5.slice(0, 7), 'G4.4', 'G5.1'], fill: FILLS.he2 })
  await b.press('.mo [data-act="pick"][data-v="diamagnetic"]', { after: 2400 })
  // Sam's answers (2026-12-11), "Magnet rows: Yes, retarget (Recommended)" (docs/mo-rethink/DIRECTION.md): a desktop reads
  // the board's magnet (R3's .mo-mol-mag), a phone the head's
  const magnet = await b.eval((desk) => (desk ? [...document.querySelectorAll('.mo .mo-mol-mag')].some((m) => getComputedStyle(m).opacity !== '0') : !!document.querySelector('.mo .mo-head .mo-magnet')), !b.touch)
  if (magnet) throw new Error('mo-src: a magnet on He2 (bond order 0)')
  await at('g5-2-he2-nobond')
}

export const SRC_MOMENTS = [
  // fix round 2: G5.1's answer on B2 and N2, the moment G5.2 opens (the head holds still)
  { id: 'g51-b2', sel: '.mo [data-k="g51-btn"] [data-act="check"]', when: () => window.__mo.store.getState().entry === 'b2', beats: [0, 200, 500, 900, 1300], next: null, window: 1500 },
  { id: 'g51-n2', sel: '.mo [data-k="g51-btn"] [data-act="check"]', when: () => window.__mo.store.getState().entry === 'n2', beats: [0, 200, 500, 900, 1300], next: null, window: 1500 },
  { id: 'magnet-para', sel: '.mo [data-act="pick"][data-v="paramagnetic"]', beats: [0, 440, 740, 1040, 1500, 1900], next: null, window: 2200 },
  // N2 and He2 press the same choice, so each strip names its entry (design w5-msrc MS-3: He2's strip overwrote N2's)
  { id: 'magnet-dia', sel: '.mo [data-act="pick"][data-v="diamagnetic"]', when: () => window.__mo.store.getState().entry === 'n2', beats: [0, 440, 740, 1040, 1500, 1900], next: null, window: 2200 },
  { id: 'magnet-bo0', sel: '.mo [data-act="pick"][data-v="diamagnetic"]', when: () => window.__mo.store.getState().entry === 'he2', beats: [0, 440, 740, 1040, 1500, 1900], next: null, window: 2200 },
]
