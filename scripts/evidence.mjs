// The design evidence capture (plan design/PRODUCTION-LOOP.md step 2, DESIGN-SPEC §6.2 and §7; package
// P-LIB). A script, not an agent: it drives a plan of screens with real input, one browser at a time
// under the shared lock, and writes what the design critics judge from:
//   - a screenshot of every screen of the plan at each size, with motion on and with reduced motion
//   - frame strips of each moment, taken from the screencast at the moment's beat times (motion on)
//   - timings with real input: from the press to the first frame after the page changed, and how long
//     until the next control takes a press again (M-0006); the frame count and the frames over 33 ms
//   - the rAF loop census and the WebGL census once the page has been idle 5 s, and a 2 s idle trace
//     (Layout and Paint counts)
// Frame times come from the headless software renderer: compare them run against run, never read
// them as phone speed. The load average is recorded beside them (M-0007).
//
// Usage: node scripts/evidence.mjs <package> [--plan lewis-methane] [--sizes desktop,390x664,...] [--run <name>] [--out <dir>]
// Writes evidence/<package>/<run>/ (run defaults to the date and time) with index.json, or <dir>/ with
// --out (a reviewer writes outside the worktree that way). Needs the
// built site served, with MB_URL pointing at it. Plans: lewis-methane (the Lewis module's methane
// steps), mo-terms (the MO key-term cards). A module adds its plan to PLANS below.
import { Buffer } from 'node:buffer'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { acquireLock, baseUrl, countTrace, launch, loadAverage, PressError, releaseLock, sizeOf } from './lib/browser.mjs'
import { methane } from './lib/lewis-path.mjs'
import { mapEvidence } from './lib/mo-map-path.mjs'
import { FILL, placeFill, setUp } from './check-mo-guided.mjs'
import { FOUND_MOMENTS, foundPath } from './lib/mo-found-path.mjs'
import { termsEvidence } from './lib/mo-terms-path.mjs'
import { rightEvidence, watchRight } from './lib/mo-right.mjs'
import { PRACTICE_MOMENTS, practiceEvidence } from './lib/mo-practice-path.mjs'
// M-SRC: the moments the sourced research changed
import { SRC_MOMENTS, srcEvidence } from './lib/mo-src-path.mjs'

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt }
const pkg = args[0]
if (!pkg || pkg.startsWith('--')) {
  console.log('usage: node scripts/evidence.mjs <package> [--plan lewis-methane] [--sizes desktop,390x664] [--run <name>] [--out <dir>]')
  process.exit(2)
}

/**
 * A plan: `drive(b, at)` walks the screens and calls `at(name)` at each screen at rest; `moments` names
 * the presses to film and time, by the selector pressed, with the beat times of the strip in ms after
 * the press and the control whose return to taking presses is timed (null when there is none).
 */
/** M-GUIDED (W4b): the guided panel's screens through real input; board moves set up through `__mo.store` until
 *  M-DIAG's board lands. `tier` pins ?fx= (the reduced-motion pass shows Still either way). */
async function moGuided(b, at, tier) {
  await b.goto(`/mo?fx=${tier}`)
  await b.page.waitForFunction(() => !!window.__mo && !!document.querySelector('.mo .mo-rowcard'), null, { timeout: 15000 })
  await at('mo-lessons')
  await b.press('.mo .mo-rowcard[data-v="L3"]', { after: 900 })
  await at('g1a')
  await b.press('.mo [data-act="check"]', { after: 900 })
  await at('g1a-card')
  await b.press('.mo [data-act="inc"][data-id="H"]', { after: 300 })
  await b.press('.mo [data-k="g1a-btn"] [data-act="check"]', { after: 900 })
  await b.typeInto('.mo input[data-act="type"]', '2')
  await b.key('Enter')
  await b.wait(900)
  await at('g1b-right')
  await b.press('.mo [data-act="next"]', { after: 900 })
  await at('g2-filled')
  await b.press('.mo [data-k^="foot-G2"] [data-act="next"]', { after: 900 })
  // F2-4 (PM W4): the app's first electron on Next with its line, then the student's second electron
  await at('f2-4-move1')
  await b.press('.mo [data-k="foot-f24-0"] [data-act="next"]', { after: 900 })
  await at('f2-4-line')
  await b.press('.mo [data-k="foot-f24-1"] [data-act="next"]', { after: 900 })
  await at('f2-4-fill')
  const s1 = await b.eval(() => window.__mo.diagram().levels.flatMap((l) => l.orbitals).find((x) => x.key === 'sigma1s'))
  await b.tapAt({ x: s1.box.x + s1.box.w / 2, y: s1.box.y + s1.box.h / 2 - 6 }, '.mo-hit[data-slot="sigma1s"]', { after: 300 })
  await b.page.waitForFunction(() => !!document.querySelector('.mo [data-region="panel"] .mo-foot'), null, { timeout: 6000 }).catch(() => undefined)
  await at('g3-right')
  // G3's two hints on an independent fill (L3 independent, H2^+)
  await setUp(b, { lesson: 'L3', phase: 'independent', entry: 'h2-p1', step: 'G3', settled: ['G1a', 'G1b', 'G2'], fill: {}, bank: 1 })
  await b.press('.mo [data-act="hint"]', { after: 400 })
  await b.press('.mo [data-act="hint"]', { after: 600 })
  await at('g3-hints')
  // an open term card from a prompt (learning review r2 B1): N2's G3 prompt on L9, its first highlighted word
  await setUp(b, { lesson: 'L9', phase: 'independent', entry: 'n2', step: 'G3', settled: ['G1a', 'G1b', 'G2'], fill: {} })
  await b.press('.mo [data-k="g3-q"] .mb-term', { after: 900 })
  await at('g3-term-card')
  await b.press('.mb-termcard [data-term-close]', { after: 500 })
  await setUp(b, { lesson: 'L4', phase: 'independent', entry: 'h2-m1', step: 'G4.2', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1'], fill: FILL['h2-m1'] })
  await at('g4-2')
  for (const id of ['bonding', 'bonding', 'antibonding']) await b.press(`.mo [data-act="inc"][data-id="${id}"]`, { after: 200 })
  await b.press('.mo [data-k="g42-btn"] [data-act="check"]', { after: 900 })
  await at('g4-3')
  await b.press('.mo [data-act="inc"][data-id="bond-order"]', { after: 300 })
  await b.press('.mo [data-k="g43-btn"] [data-act="check"]', { after: 1500 })
  await at('g4-3-right')
  // G4.1 and G5.1 on the board by real input (lead 2026-11-28)
  await setUp(b, { lesson: 'L4', phase: 'independent', entry: 'o2', step: 'G4.1', settled: ['G1a', 'G1b', 'G2', 'G3'], fill: FILL.o2 })
  await at('g4-1')
  const mid = (id) => b.eval((id) => { const v = window.__mo.diagram().levels.find((l) => l.id === id); return { x: v.box.x + v.box.w / 2, y: v.box.y + v.box.h / 2 } }, id)
  // the box first: bringing it into view can scroll the page, and the level is read where it then sits
  const bondBox = await b.centerOf('.mo .mo-countbox[data-box="bonding"]')
  const ride = (p) => ({ x: p.x, y: p.y + (b.touch ? 40 : 0) })
  await b.drag(await mid('sigma2s'), ride(bondBox), '.mo [data-region="board"]', { after: 700 })
  await at('g4-1-sorted')
  const antiBox = await b.centerOf('.mo .mo-countbox[data-box="antibonding"]')
  await b.drag(await mid('pi2p'), ride(antiBox), '.mo [data-region="board"]', { after: 900 })
  await at('g4-1-card')
  await setUp(b, { lesson: 'L5', phase: 'independent', entry: 'o2', step: 'G5.1', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3'], fill: FILL.o2 })
  for (const k of ['pi2p-star-y', 'pi2p-star-z']) {
    const o = await b.eval((k) => window.__mo.diagram().levels.flatMap((l) => l.orbitals).find((x) => x.key === k), k)
    await b.tapAt({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, `.mo-hit[data-slot="${k}"]`, { after: 400 })
  }
  await at('g5-1-marked')
  await setUp(b, { lesson: 'L5', phase: 'independent', entry: 'o2', step: 'G5.2', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1'], fill: FILL.o2 })
  await at('g5-2')
  await b.press('.mo [data-act="pick"][data-v="paramagnetic"]', { after: 2400 })
  await at('g5-2-right')
  // H7 on O2 in L10 after PR-O2-LEWIS (steps-g4-g7.md §8.1): G5.1's marks by real taps, then Check plays H7
  await setUp(b, { lesson: 'L10', phase: 'faded', entry: 'o2', step: 'G5.1', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3'], fill: FILL.o2, masked: ['unpaired', 'magnetism'], predictions: { 'PR-O2-LEWIS': { pick: 'paired', committed: true } } })
  await at('g5-1-l10')
  for (const k of ['pi2p-star-y', 'pi2p-star-z']) {
    const o = await b.eval((k) => window.__mo.diagram().levels.flatMap((l) => l.orbitals).find((x) => x.key === k), k)
    await b.tapAt({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, `.mo-hit[data-slot="${k}"]`, { after: 400 })
  }
  await b.press('.mo [data-k="g51-btn"] [data-act="check"]', { after: 3000 })
  await at('h7-end')
  // the diamagnetic magnet: N2 in L5
  await setUp(b, { lesson: 'L5', phase: 'independent', entry: 'n2', step: 'G5.2', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1'], fill: N2 })
  await b.press('.mo [data-act="pick"][data-v="diamagnetic"]', { after: 2400 })
  await at('g5-2-dia')
  await setUp(b, { lesson: 'L11', phase: 'independent', entry: 'o2', step: 'G6', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1', 'G5.2'], fill: FILL.o2 })
  for (const v of ['sigma2s', 'sigma2s-star']) await b.press(`.mo [data-act="term"][data-v="${v}"]`, { after: 250 })
  // the first term's '?' opens its number row (a phone shows the row only for an open superscript; review pm-code B1)
  await b.press('.mo .mo-well [data-act="sup"][data-i="0"]', { after: 250 })
  await b.press('.mo [data-act="supn"][data-v="2"]', { after: 250 })
  await at('g6')
  await setUp(b, { lesson: 'L13', phase: 'independent', entry: 'series:c2,c2-p2,c2-p4', species: 'c2-p4', step: 'G7.1', settled: [], fill: {} })
  await b.eval(() => { const x = window.__mo.store.getState(); window.__mo.store.set({ ...x, member: 2 }) })
  await b.wait(500)
  await at('g7-1')
  // the one move that ranks the cards right, so H8's rank film plays (design r2)
  // real presses on the cards' move buttons until the rail reads the right order (each press moves one card one place)
  const rightList = ['c2', 'c2-p2', 'c2-p4']
  const right = rightList.join()
  const cards = () => b.eval(() => [...document.querySelectorAll('.mo .mo-railcards li[data-v]')].map((x) => x.dataset.v))
  for (let n = 0; n < 6; n++) {
    const now = await cards()
    const k = now.findIndex((v, j) => v !== rightList[j])
    if (k < 0) break
    await b.press(`.mo [data-act="up"][data-v="${rightList[k]}"]`, { after: 400 })
  }
  const order = (await cards()).join()
  // PM item 10: the H8 strips are of the right order only; a wrong one stops the run here
  if (order !== right) throw new Error(`G7.1: the cards read ${order} before Check, not ${right}`)
  await b.press('.mo [data-k="g71-btn"] [data-act="check"]', { after: 300 })
  const g71 = await b.eval(() => window.__mo.store.getState().answers['G7.1'])
  if (!g71?.right) throw new Error(`G7.1: Check on ${order} was not judged right (${JSON.stringify(g71)})`)
  await at('g7-1-right')
  await b.page.waitForFunction(() => !document.querySelector('.mo [data-region="panel"][data-mo-film]') && !window.__mo.shot(), null, { timeout: 8000 }).catch(() => undefined)
  await b.wait(100)
  await at('h8-rank-end')
  await b.press('.mo [data-act="next"]', { after: 900 }).catch(() => undefined)
  await at('g7-2')
  await setUp(b, { lesson: 'L10', phase: 'faded', entry: 'item:PR-O2-LEWIS', step: null, settled: [], masked: ['unpaired', 'magnetism'] })
  await b.press('.mo [data-act="check"]', { after: 900 })
  await at('predict')
}
const N2 = { sigma2s: ['up', 'down'], 'sigma2s-star': ['up', 'down'], 'pi2p-y': ['up', 'down'], 'pi2p-z': ['up', 'down'], sigma2p: ['up', 'down'] }
const MO_MOMENTS = [
  { id: 'h7', sel: '.mo [data-k="g51-btn"] [data-act="check"]', beats: [0, 400, 900, 1500, 1900, 2400], next: null, window: 2800 },
  { id: 'magnet-dia', sel: '.mo [data-act="pick"][data-v="diamagnetic"]', beats: [0, 440, 740, 1040, 1840], next: null, window: 2200 },
  { id: 'coach-card', sel: '.mo [data-act="check"]', once: true, beats: [0, 160, 400, 700], next: '.mo [data-act="inc"]' },
  { id: 'step-to-g2', sel: '.mo [data-act="next"]', once: true, beats: [0, 140, 280, 560, 700], next: '.mo [data-act="next"]' },
  { id: 'h-bond', sel: '.mo [data-k="g43-btn"] [data-act="check"]', beats: [0, 200, 500, 800, 1200], next: null, window: 1500 },
  { id: 'magnet', sel: '.mo [data-act="pick"][data-v="paramagnetic"]', beats: [0, 440, 740, 1040, 1500, 1900], next: null, window: 2200 },
  { id: 'h8-rank', sel: '.mo [data-k="g71-btn"] [data-act="check"]', beats: [0, 250, 1050, 1450, 2000], next: null, window: 2400 },
  { id: 'f2-4-move1', sel: '.mo [data-k="foot-f24-0"] [data-act="next"]', beats: [0, 120, 400, 700], next: '.mo [data-k="foot-f24-1"] [data-act="next"]' },
]
const PLANS = {
  'mo-guided': { drive: (b, at) => moGuided(b, at, 'full'), moments: MO_MOMENTS, ignore: ['.mb-fx'], census: ['g1a', 'g4-3-right'] },
  'mo-guided-lite': { drive: (b, at) => moGuided(b, at, 'lite'), moments: MO_MOMENTS, ignore: ['.mb-fx'], census: ['g1a'] },
  'lewis-methane': {
    drive: (b, at) => methane(b, at),
    moments: [
      { id: 'count-tick', sel: '[data-key="inc-C"]', once: true, beats: [0, 80, 160, 320], next: '[data-key="inc-C"]' },
      { id: 'count-right', sel: '[data-key="total-check"]', beats: [0, 140, 280, 560], next: '[data-key="next"]' },
      { id: 'to-place', sel: '[data-key="next"]', step: 'count', beats: [0, 140, 280, 560], next: '[data-key="mid-C"]' },
      { id: 'to-shape', sel: '[data-key="next"]', step: 'check', beats: [0, 140, 280, 560], next: '[data-key="grp-4"]' },
      { id: 'lift', sel: '[data-key="shp-tetrahedral"]', beats: [0, 300, 600, 1200, 2000], next: '[data-key="next"]', window: 2400 },
      { id: 'to-orbitals', sel: '[data-key="next"]', step: 'polar', beats: [0, 140, 280, 560], next: '[data-key="inc-sigma"]' },
      { id: 'finish', sel: '[data-key="hyb-sp3"]', beats: [0, 200, 400, 800], next: null },
    ],
    // changes that are not a response to a press: the glows, the hand and the board's labels move every frame
    ignore: ['.mb-fx', '.mb-overlay'],
    // the screens where the census and the idle trace are taken, after 5 s with no input
    census: ['methane-count', 'methane-done'],
  },
  // M-FOUND (W4b): the foundations screens and the H1, H2 and H4 reveals; `mo-found-lite` pins Lite, Still is the
  // reduced-motion pass of either
  'mo-found': { drive: (b, at) => foundPath(b, at, b.reducedMotion ? 'still' : 'full'), moments: FOUND_MOMENTS, ignore: ['.mb-fx'], census: ['f1-1-predict', 'f1-4-predict'] },
  'mo-found-lite': { drive: (b, at) => foundPath(b, at, b.reducedMotion ? 'still' : 'lite'), moments: FOUND_MOMENTS, ignore: ['.mb-fx'], census: [] },
  // M-TERMS (W4b): the MO key-term cards, one per picture kind, in Full and Lite (motion on) and Still (reduced)
  'mo-terms': {
    drive: (b, at) => termsEvidence(b, at),
    moments: [{ id: 'card-open', sel: '.mo .mo-terms-check .mb-term', once: true, beats: [0, 80, 160, 320, 480], next: '.mo .mb-termcard [data-term-close]' }],
    ignore: ['.mb-fx'],
    census: ['terms-bond-order-full', 'terms-bond-order-still'],
  },
  // M-MAP (W5): the lesson map, H9 and H10. The shots start from a gate closing (no press), so the plan films them
  // itself through `film` at their DS §5.2 beat times; moments stay for the presses it makes.
  'mo-map': {
    drive: (b, at, film) => mapEvidence(b, at, film),
    moments: [{ id: 'map-start', sel: '.mo [data-cue="next"]', once: true, beats: [0, 120, 240, 480], next: null }],
    ignore: ['.mb-fx'],
    census: ['map-first', 'map-first-lite', 'h9-end', 'h10-end'],
  },
  // M-RIGHT: right answers' moments, each filmed from one screencast around the answer and cut at three beats: the
  // answer (0), the why-line settled, and the control that leads on taking presses (`keep` files the strip)
  'mo-right': {
    drive: (b, at, film, more) => rightEvidence(b, at, more),
    moments: [],
    ignore: ['.mb-fx'],
    census: [],
  },
  // M-PRACTICE (W5): the Practice tab, an O2 sheet part by part, the quiz and a series sheet
  'mo-practice': { drive: (b, at) => practiceEvidence(b, at), moments: PRACTICE_MOMENTS, ignore: ['.mb-fx'], census: ['practice-home', 'sheet-finished'] },
  // M-SRC (2026-12-05): G5.2's magnet lines (B2, N2) and He2 with no magnet, F2-1's and F2-5's lines (SOURCES-2026-11-30)
  'mo-src': { drive: (b, at) => srcEvidence(b, at), moments: SRC_MOMENTS, ignore: ['.mb-fx'], census: [] },
}

const planName = flag('--plan', 'lewis-methane')
const plan = PLANS[planName]
if (!plan) { console.log(`unknown plan ${planName}: one of ${Object.keys(PLANS).join(', ')}`); process.exit(2) }
const sizes = flag('--sizes', 'desktop,390x664,390x844,375x667').split(',').map((s) => sizeOf(s).name)
const run = flag('--run', new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'))
const out = flag('--out', null) ? resolve(flag('--out')) : join(REPO, 'evidence', pkg, run)
mkdirSync(out, { recursive: true })

const index = {
  package: pkg,
  plan: planName,
  run,
  url: baseUrl(),
  createdAt: new Date().toISOString(),
  relativeOnly: 'frame times are from the headless software renderer: compare runs with each other, never with a phone',
  load: { start: loadAverage(), end: null },
  sizes,
  motions: ['full', 'reduced'],
  screens: [],
  strips: [],
  timings: [],
  census: [],
  failures: [],
}

/** Films the screen from just before `act` until the last beat, and saves the frame showing at each beat. */
async function strip(b, dir, moment, act) {
  const frames = []
  const onFrame = async (f) => {
    frames.push({ t: f.metadata.timestamp * 1000, data: f.data })
    await b.cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
  }
  b.cdp.on('Page.screencastFrame', onFrame)
  await b.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: b.size.width * 2, maxHeight: b.size.height * 2, everyNthFrame: 1 })
  await b.wait(150)
  const t0 = Date.now()
  const result = await act()
  const last = moment.beats[moment.beats.length - 1]
  await b.wait(Math.max(0, last + 120 - (Date.now() - t0)))
  await b.cdp.send('Page.stopScreencast')
  b.cdp.off('Page.screencastFrame', onFrame)
  const beats = []
  for (const at of moment.beats) {
    const shown = frames.filter((f) => f.t <= t0 + at).pop() ?? frames[0]
    const file = `${dir}/strip-${moment.id}-${at}ms.jpg`
    if (shown) writeFileSync(join(out, file), Buffer.from(shown.data, 'base64'))
    beats.push({ at, file: shown ? file : null, offset: shown ? Math.round(shown.t - t0) : null })
  }
  return { beats, result }
}

/** Wraps the session's press so the plan's moments are filmed and timed where the path presses them. */
function watchMoments(b, size, dir) {
  const press = b.press.bind(b)
  const done = new Set()
  b.press = async (sel, opts) => {
    let moment = null
    for (const m of plan.moments) {
      if (m.sel !== sel || (m.once && done.has(m.id))) continue
      if (m.step && (await b.eval(() => window.__mb?.store.getState().step)) !== m.step) continue
      // a moment can name the state it belongs to (M-FOUND, PM-2026-11-28 C6: a shared Next press filmed only for H4)
      if (m.when && !(await b.eval(m.when))) continue
      moment = m
      break
    }
    if (!moment) return press(sel, opts)
    done.add(moment.id)
    await b.startFrames()
    const { beats, result } = await strip(b, dir, moment, async () => {
      const timed = await b.timedPress(sel, { ignore: plan.ignore })
      const tappable = moment.next ? await b.tappableIn(moment.next, 3000) : null
      return { ...timed, tappable }
    })
    if (moment.window) await b.wait(Math.max(0, moment.window - moment.beats[moment.beats.length - 1]))
    const frames = await b.stopFrames()
    const round = (n) => (n === null ? null : Math.round(n))
    index.strips.push({ size, motion: 'full', moment: moment.id, beats })
    index.timings.push({ size, motion: 'full', moment: moment.id, pressToFrameMs: round(result.fromUp), downToFrameMs: round(result.fromDown), takesPressesAfterMs: round(result.tappable), next: moment.next, ...frames })
    await b.wait(opts?.after ?? 140)
    return null
  }
}

await acquireLock()
try {
  for (const size of sizes) {
    for (const motion of index.motions) {
      const dir = `${size}/${motion}`
      mkdirSync(join(out, dir), { recursive: true })
      const b = await launch({ size, reducedMotion: motion === 'reduced', census: true, seed: 20261126 })
      // M-RIGHT: the right-answer reader goes in before the plan's first page
      if (planName === 'mo-right') await watchRight(b)
      if (motion === 'full') watchMoments(b, size, dir)
      try {
        // M-MAP: `film(id, beats, act)` films an act that is not a press (a gate closing) at the beat times given
        const film = async (id, beats, act) => {
          const { beats: got } = await strip(b, dir, { id, beats }, act)
          index.strips.push({ size, motion, moment: id, beats: got })
        }
        await plan.drive(b, async (screen) => {
          const file = `${dir}/${screen}.png`
          await b.wait(400)
          await b.page.screenshot({ path: join(out, file) })
          // PM item 10: every screen's sideways overflow (the 320 px phone is shot for this)
          const overflow = await b.eval(() => Math.max(0, document.scrollingElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.mo [data-region="panel"] .mo-scroll, .mo [data-region="panel"]')].map((e) => e.scrollWidth - e.clientWidth)))
          index.screens.push({ size, motion, screen, file, overflow })
          if (overflow > 1) index.failures.push(`${dir}/${screen}: ${overflow} px sideways overflow`)
          if (!plan.census.includes(screen)) return
          // the census after 5 s with no input, over 2 s, and a trace of the same 2 s
          await b.wait(5000)
          const from = await b.pageNow()
          const panel = await b.page.locator('.mb-panel').boundingBox().catch(() => null)
          const events = await b.trace(() => b.wait(2000))
          const raf = await b.raf(from)
          index.census.push({
            size, motion, screen,
            loops: raf.loops.map((l) => ({ tag: l.tag, name: l.name, perSecond: Math.round(l.perSecond), src: l.src.slice(0, 100) })),
            byTag: Object.fromEntries(Object.entries(raf.byTag).map(([k, v]) => [k, Math.round(v)])),
            oneShots: raf.oneShots,
            webgl: await b.webgl(),
            trace: countTrace(events, { rect: panel }),
          })
        }, film, { keep: (x) => index.strips.push({ size, motion, ...x }), out, dir })
        if (b.errors.length) index.failures.push(`${dir}: page errors: ${b.errors.join(' | ')}`)
      } catch (e) {
        const why = e instanceof PressError ? e.message : String(e.stack ?? e)
        index.failures.push(`${dir}: ${why}`)
        console.log(`  FAIL ${dir}: ${why.split('\n')[0]}`)
      } finally {
        await b.close()
      }
      console.log(`${dir}: ${index.screens.filter((s) => s.size === size && s.motion === motion).length} screens`)
    }
  }
} finally {
  releaseLock()
}
index.load.end = loadAverage()
writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 2))
console.log(`evidence: ${index.screens.length} screens, ${index.strips.length} strips, ${index.timings.length} timings, ${index.census.length} census reads in evidence/${pkg}/${run}, ${index.failures.length} failures`)
for (const f of index.failures) console.log(` - ${f.split('\n')[0]}`)
process.exitCode = index.failures.length ? 1 : 0
