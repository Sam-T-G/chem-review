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
import { FOUND_MOMENTS, foundPath } from './lib/mo-found-path.mjs'
import { termsEvidence } from './lib/mo-terms-path.mjs'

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
const PLANS = {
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
      if (motion === 'full') watchMoments(b, size, dir)
      try {
        await plan.drive(b, async (screen) => {
          const file = `${dir}/${screen}.png`
          await b.wait(400)
          await b.page.screenshot({ path: join(out, file) })
          index.screens.push({ size, motion, screen, file })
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
        })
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
