// The MO module's browser check (plan platform.md §9.2; D-0013: real input only). W4a skeleton: it opens /mo by
// address (the card stays closed, D8) at every DESIGN-SPEC §6.2 size in each tier, pinned with ?fx=, and checks
// what the mount promises before any lesson exists:
//   - the six regions, the three part hosts and the five parts (plug.ts) are there, and diagram() and shape() answer;
//   - the root carries `mo kit fx-<tier>` and never `mb`; `__mo.fx()` reports the pinned tier, not provisional;
//   - the token variables are on the root (cssVars(): without them the kit's .mo-spark has no background) and the
//     `--mo-*` timing variables beside them;
//   - no console error, no page error, no sideways scroll;
//   - the safe-area probe reads 0 on all four sides (headless web build; platform.md §5);
//   - Still (?fx=still with reduced motion emulated): getAnimations() is empty and the rAF loop census is 0, 1 s
//     after load; then, with a real cue on (L3 opened by a real press: the guided cue on H2's hydrogen stepper), the
//     glow and the hand are on the stepper, the census stays at 0 loops, and when the stepper moves (the panel's top
//     padding grows, setup) the glow follows it with no wake (DESIGN-SPEC §6.4, §7.3);
//   - a real press on the back button goes home (once per size, Full);
//   - desktop also opens /mo with the saved list and place reads refused (BUILD-LOG follow-up "a failed place read").
// W4b and W5 add the subcommands of §9.2 (guided, extras, terms, predict, free, practice, motion, still, lite).
//
//   MB_URL=http://localhost:5225 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs desktop
//   MB_URL=http://localhost:5225 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs phone
import { readFileSync } from 'node:fs'

import { baseUrl, countTrace, launch, loadAverage, PHONE_HEIGHTS, SIZES, sizeOf } from './lib/browser.mjs'
import { tiersOf } from './lib/check-plan.mjs'
import { cardState, setScreen, writeSentence } from './lib/mo-terms-path.mjs'

const mode = process.argv[2] ?? 'desktop'
// P-CHECKS (CHECK-AUDIT-2026-11-30 §6): the positional arguments after the mode, and its flags. A tier list not passed
// is full,still (tiersOf); Lite runs when it is named and in the release matrix (pnpm check:changed --release).
// `land` alone takes --every-tier (every row in every tier; otherwise layout rows run in Still, film rows in Full).
const ARGS = process.argv.slice(3).filter((a) => !a.startsWith('--'))
ARGS.flags = process.argv.slice(3).filter((a) => a.startsWith('--'))
const USAGE = 'usage: node scripts/check-mo.mjs desktop|phone|guided|motion|extras|predict|still|lite|land|3d|found|found-motion|found-items|map|practice|right|free|shots|extras-x|found-w6|terms [sizes] [tiers] (3d: desktop|phone [tiers]; land: [--every-tier]; shots: [--only=<block>,...])'
if (ARGS.flags.some((f) => !(mode === 'land' && f === '--every-tier') && !((mode === 'right' || mode === 'shots') && f.startsWith('--only=')))) {
  console.log(`check-mo ${mode} takes no ${ARGS.flags.join(' ')}\n${USAGE}`)
  process.exit(2)
}
// M-TERMS (W4b): `check-mo.mjs terms desktop|phone|<sizes> [tiers]` runs the key-term section at the end of this file
if (mode === 'terms') process.exit(await termsCheck(ARGS[0] ?? 'desktop', ARGS[1]))
/** Subcommands each W4b package adds in its own section at the end of this file (MO11): name -> async (args) => sessions. */
const SUBCOMMANDS = {}
if (mode !== 'desktop' && mode !== 'phone' && !['guided', 'motion', 'extras', 'predict', 'still', 'lite', 'land', '3d', 'found', 'found-motion', 'found-items', 'map', 'practice', 'right', 'free', 'shots', 'extras-x', 'found-w6'].includes(mode)) {
  console.log(USAGE)
  process.exit(2)
}

let passed = 0
const failed = []
const tally = (s) => {
  passed += s.passed
  failed.push(...s.failed)
  for (const e of s.errors) failed.push(`${s.size.name}: page error ${e.split('\n')[0]}`)
}
// M-3D: `check-mo.mjs 3d desktop|phone` runs the 3D card's rows (section "M-3D" at the end of this file)
if (mode === '3d') process.exit(await shape3d(ARGS[0] ?? 'desktop', tiersOf(ARGS[1])))

/** Opens /mo pinned to a tier and waits for the handle. */
async function open(s, tier) {
  await s.goto(`/mo?fx=${tier}`)
  return s.page.waitForFunction(() => !!window.__mo && !!document.querySelector('.mo'), null, { timeout: 15000 }).then(
    () => true,
    () => false,
  )
}

async function oneSize(size, tier) {
  const s = await launch({ size, reducedMotion: tier === 'still', census: true })
  const tag = `${size} ${tier}`
  try {
    const opened = await open(s, tier)
    s.ok(opened, `${tag}: /mo opens and window.__mo is there`)
    if (!opened) return s
    const loadedAt = await s.pageNow()
    const root = await s.eval(() => {
      const el = document.querySelector('.mo')
      const cs = getComputedStyle(el)
      return {
        classes: [...el.classList],
        fx: window.__mo.fx(),
        paper: cs.getPropertyValue('--paper').trim(),
        butter: cs.getPropertyValue('--butter').trim(),
        tFade: cs.getPropertyValue('--t-fade').trim(),
        moFeel: cs.getPropertyValue('--mo-feel-gap').trim(),
        safe: window.__mo.safeArea(),
        scrollW: document.scrollingElement.scrollWidth,
        innerW: window.innerWidth,
        regions: ['top', 'ledger', 'checks', 'dock', 'panel', 'board'].filter((r) => document.querySelector(`.mo [data-region="${r}"]`)),
        hosts: ['board', 'screen', 'sheet'].filter((h) => document.querySelector(`.mo [data-host="${h}"]`)),
        parts: window.__mo.parts(),
        diagram: window.__mo.diagram(),
        shape: window.__mo.shape(),
      }
    })
    s.ok(root.classes.includes('mo') && root.classes.includes('kit') && !root.classes.includes('mb'), `${tag}: root is "mo kit", never "mb" (${root.classes.join(' ')})`)
    s.ok(root.classes.includes(`fx-${tier}`), `${tag}: root has fx-${tier} (${root.classes.join(' ')})`)
    s.ok(root.fx.tier === tier && root.fx.provisional === false, `${tag}: __mo.fx() is ${tier}, not provisional (${JSON.stringify(root.fx)})`)
    s.ok(!!root.paper && !!root.butter && !!root.tFade, `${tag}: token variables on the root (--paper ${root.paper}, --butter ${root.butter}, --t-fade ${root.tFade})`)
    s.ok(root.moFeel === '100ms', `${tag}: timing variables on the root (--mo-feel-gap ${root.moFeel})`)
    s.ok(root.regions.length === 6, `${tag}: all six regions (${root.regions.join(', ')})`)
    s.ok(root.hosts.length === 3, `${tag}: the three part hosts board, screen, sheet (${root.hosts.join(', ')})`)
    // M-MAP (W5) adds the map part, then M-PRACTICE (W5) the practice part and M-FREE (W5) the free build part last (ui/parts.ts)
    s.ok(root.parts.join(',') === 'found,diagram,guided,shape3d,terms,map,practice,free', `${tag}: the eight parts mounted in order (${root.parts.join(', ')})`)
    s.ok(Array.isArray(root.diagram.levels) && Array.isArray(root.diagram.copies) && root.shape.contexts === 0, `${tag}: diagram() and shape() answer in their frozen shapes`)
    s.ok(root.scrollW <= root.innerW, `${tag}: no sideways scroll (${root.scrollW} > ${root.innerW})`)
    const z = root.safe
    s.ok(z.top === 0 && z.right === 0 && z.bottom === 0 && z.left === 0, `${tag}: safe-area probe reads 0 (${JSON.stringify(z)})`)
    console.log(`  ${tag}: fx ${JSON.stringify(root.fx)}, safe area ${JSON.stringify(z)}`)

    if (tier === 'still') {
      await s.wait(1000)
      const anims = await s.eval(() => document.getAnimations().map((a) => a.animationName ?? a.constructor.name))
      s.ok(anims.length === 0, `${tag}: getAnimations() empty 1 s after load (${anims.length}: ${anims.slice(0, 5).join(', ')})`)
      const census = await s.raf(loadedAt + 500)
      s.ok(census.loops.length === 0, `${tag}: loop census 0 (${census.loops.map((l) => `${l.tag}:${l.name}`).join(', ') || 'none'})`)
      console.log(`  ${tag}: ${anims.length} animations, ${census.loops.length} loops, load ${loadAverage().join(' ')}`)

      // a real cue on: L3 by a real press opens H2 at G1a, whose cue is the hydrogen stepper (M-GUIDED). Its Still
      // contract: one static halo; on desktop the hand drawn at the stepper once its free time is over, on a phone
      // glow only (steps-g1-g3.md §1.4: the panel fills the width, D-0026); nothing running at rest. The read waits
      // for rest: the hand's free time (700 ms) and any finite fade; an endless animation never ends and fails here.
      // The waits poll on a timer, so they add no frame loop to the census.
      // M-MAP (lead 2026-11-29), seam 1: the lesson rows are the map's
      await s.press('.mo .mo-rowcard[data-v="L3"]', { after: 300 })
      const glowFrom = await s.pageNow()
      const desk = s.size.width > 880
      await s.page.waitForFunction((desk) => window.__mo.cue() === 'stepper:H' && !!document.querySelector('.mo .mb-fx .mb-halo.is-on') && (!desk || document.querySelector('.mo .mb-fx .mb-finger')?.classList.contains('is-on')), desk, { timeout: 4000, polling: 100 }).catch(() => undefined)
      const rest = () => s.page.waitForFunction(() => document.getAnimations().length === 0, null, { timeout: 2000, polling: 100 }).catch(() => undefined)
      await rest()
      const lit = () =>
        s.eval(() => {
          const near = (a, b) => Math.abs(a - b) <= 6
          const on = [...document.querySelectorAll('.mo .mb-fx .mb-halo.is-on')]
          const target = document.querySelector('.mo [data-cue="stepper:H"]').getBoundingClientRect()
          const halo = on[0]?.getBoundingClientRect()
          return {
            halos: on.length,
            hand: document.querySelector('.mo .mb-fx .mb-finger')?.classList.contains('is-on') ?? false,
            around: !!halo && near(halo.left, target.left - 5) && near(halo.top, target.top - 5) && near(halo.right, target.right + 5) && near(halo.bottom, target.bottom + 5),
            anims: document.getAnimations().length,
          }
        })
      const first = await lit()
      s.ok(first.halos === 1 && first.hand === desk && first.around, `${tag}: the cue glows around the hydrogen stepper, ${desk ? 'with the hand on' : 'glow only (a phone)'} (${JSON.stringify(first)})`)
      s.ok(first.anims === 0, `${tag}: getAnimations() empty with the glow on (${first.anims})`)
      // the stepper moves 40 px down with no store change: the cue's DOM watch draws the glow there (a style rule, so a
      // redraw of the panel keeps it)
      const y0 = await s.eval(() => document.querySelector('.mo [data-cue="stepper:H"]').getBoundingClientRect().top)
      await s.eval(() => { const st = document.createElement('style'); st.textContent = '.mo [data-region="panel"] .mo-scroll { padding-top: 56px !important; }'; document.head.append(st) })
      await s.wait(500)
      await rest()
      const y1 = await s.eval(() => document.querySelector('.mo [data-cue="stepper:H"]').getBoundingClientRect().top)
      const moved = await lit()
      s.ok(y1 - y0 >= 30 && moved.halos === 1 && moved.around, `${tag}: the glow follows the stepper ${Math.round(y1 - y0)} px down with no loop (${JSON.stringify(moved)})`)
      const glowCensus = await s.raf(glowFrom)
      s.ok(glowCensus.loops.length === 0, `${tag}: loop census 0 with the glow on (${glowCensus.loops.map((l) => `${l.tag}:${l.name}`).join(', ') || 'none'})`)
      console.log(`  ${tag}: glow on, ${glowCensus.loops.length} loops, ${glowCensus.oneShots} one-off frames`)
    }

    if (tier === 'full') {
      // the way back, with a real press after the hit test
      await s.press('.mo [data-act="back"]')
      const home = await s.page.waitForFunction(() => location.pathname === '/' && !window.__mo, null, { timeout: 8000 }).then(
        () => true,
        () => false,
      )
      s.ok(home, `${tag}: the back button goes home and the handle is gone (${await s.eval(() => location.pathname)})`)
    }
  } catch (e) {
    s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
    console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
  }
  return s
}

/** /mo with the saved list and the saved place reads refused: the module still opens, at the lesson map. */
async function failedRead() {
  const s = await launch({ size: SIZES.desktop })
  try {
    await s.page.addInitScript(() => {
      const get = Storage.prototype.getItem
      Storage.prototype.getItem = function (k) {
        if (this === window.localStorage && /^chem-review:(progress|place):mo$/.test(k)) throw new Error('read refused by the check')
        return get.call(this, k)
      }
    })
    const opened = await open(s, 'full')
    s.ok(opened, 'failed read: /mo still opens when its saved list and place cannot be read')
    if (opened) s.ok(await s.eval(() => !!document.querySelector('.mo [data-lesson="L0"]')), 'failed read: the lesson list is there')
    // the shell logs a refused read as a warning it retries; an uncaught error would be a page error
  } catch (e) {
    s.failed.push(`failed read: ${String(e).split('\n')[0]}`)
  }
  return s
}

// the subcommands register in their sections below this line, so the run starts after the whole file has loaded
setTimeout(() => void (SUBCOMMANDS[mode] ? runSub() : runSizes()), 0)
async function runSub() {
  for await (const s of SUBCOMMANDS[mode](ARGS)) {
    tally(s)
    await s.close()
  }
  console.log(`\ncheck-mo ${mode}: ${passed} passed, ${failed.length} failed`)
  if (failed.length) console.log(failed.map((f) => ` - ${f}`).join('\n'))
  process.exit(failed.length ? 1 : 0)
}
async function runSizes() {
// P-CHECKS: [sizes] [tiers] as the subcommands take them; each mode's own sizes and full,still when not named
const sizes = ARGS[0] ? ARGS[0].split(',').map((x) => sizeOf(x).name) : mode === 'desktop' ? [SIZES.desktop] : PHONE_HEIGHTS
const TIERS = tiersOf(ARGS[1])
console.log(`check-mo ${mode} against ${baseUrl()} (${sizes.join(', ')}; tiers ${TIERS.join(', ')})`)
for (const size of sizes)
  for (const tier of TIERS) {
    const s = await oneSize(size, tier)
    tally(s)
    await s.close()
  }
if (mode === 'desktop') {
  const s = await failedRead()
  tally(s)
  await s.close()
}
console.log(`\ncheck-mo ${mode}: ${passed} passed, ${failed.length} failed`)
if (failed.length) console.log(failed.map((f) => ` - ${f}`).join('\n'))
process.exit(failed.length ? 1 : 0)
}

// ---------------------------------------------------------------------------------------------
// M-DIAG (W4b): `guided`, the board's fill steps (board-and-sim.md §15, platform.md §9.2 rows "Place an electron",
// "Take an electron off", "Layout"; steps-g1-g3.md §5.4). Setup goes through __mo.store (setup only, MO5); every
// move is a real press, drag or key through the DevTools protocol after a hit test. Each size of DS §6.2, Full;
// Lite and Still at 1360x840 and 390x664. Prints the measured pitch and board height per size.
//   MB_URL=http://localhost:5226 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs guided [sizes] [tiers]

/** Puts a lesson's G3 on the board: the species, the step, the bank, and any app-given electrons. */
async function fillStep(s, { lesson = 'L10', species = 'o2', bank = 12, app = {} } = {}) {
  await s.eval(({ lesson, species, bank, app }) => {
    const st = window.__mo.store
    const g = st.getState()
    const placed = {}
    const owner = {}
    for (const [k, n] of Object.entries(app)) {
      placed[k] = n === 2 ? ['up', 'down'] : ['up']
      owner[k] = Array(n).fill('app')
    }
    // (W6-A W6-L06: a new entry starts with no answers, as openEntry gives it; a G3 judged right on the last species
    // kept its record here and now locks the board)
    st.set({ ...g, mode: 'lessons', lesson, set: 'main', entry: species, species, member: null, screen: null, step: 'G3', history: [], answers: {}, draft: {}, lastWrong: {}, board: { placed, owner, marks: [], selected: null, bank } })
  }, { lesson, species, bank, app })
  await s.wait(350)
}
const boardOf = (s) => s.eval(() => window.__mo.store.getState().board)
const zoneOf = (d, key) => d.levels.flatMap((v) => v.orbitals).find((o) => o.key === key)
const mid = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })
/** A press on an orbital: on its line, 6 px up where its arrows stand (a desktop label sits under the line and is
 *  the 3D button, never the orbital's target, board-and-sim.md §2.4). */
const onLine = (o) => ({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 })
/** Where a finger goes so the carried ball's center lands on `p` (the ball rides px.ride = 40 px above a touch). */
const fingerFor = (s, p) => ({ x: p.x, y: p.y + (s.touch ? 40 : 0) })
const feels = (s) => s.eval(() => (document.querySelector('.mo .mo-bd')?.dataset.feels ?? '').split(' ').filter(Boolean))
// the toast draws σ and π as orbHtml, so its words are read from its live region (the same plain sentence)
const toastText = (s) => s.eval(() => (document.querySelector('.mo .mo-toast.is-on') ? `${document.querySelector('.mo .mo-shout')?.textContent ?? ''} | ${document.querySelector('.mo .mo-say')?.textContent ?? ''}` : ''))

async function* guidedFill(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, ...PHONE_HEIGHTS]
  const tiersFor = (size) => (args[1] ? tiersOf(args[1]) : size === SIZES.desktop || size === '390x664' ? tiersOf() : ['full'])
  console.log(`check-mo guided (M-DIAG fill steps) against ${baseUrl()}`)
  for (const size of sizes)
    for (const tier of tiersFor(size)) {
      const s = await launch({ size, reducedMotion: tier === 'still' })
      const tag = `${size} ${tier}`
      try {
        await s.goto(`/mo?fx=${tier}`)
        await s.page.waitForFunction(() => !!window.__mo)
        await fillStep(s)
        let d = await s.eval(() => window.__mo.diagram())
        const levels = d.levels
        // ---- layout (platform.md §9.2 "Layout"; board-and-sim.md §13.1)
        const pitch = Math.abs(levels[1].box.y - levels[0].box.y)
        const geo = await s.eval(() => ({ sw: document.scrollingElement.scrollWidth, iw: innerWidth, ih: innerHeight, board: document.querySelector('.mo [data-region="board"]').getBoundingClientRect().height, top: document.querySelector('.mo [data-region="top"]').getBoundingClientRect().height, panel: document.querySelector('.mo [data-region="panel"]').getBoundingClientRect().height }))
        console.log(`  ${tag}: pitch ${pitch.toFixed(1)} px, board region ${geo.board.toFixed(0)} + top bar ${geo.top.toFixed(0)}, panel ${geo.panel.toFixed(0)}`)
        s.ok(levels.length === 6, `${tag}: O2's six levels on the board (${levels.length})`)
        s.ok(pitch >= 36 - 0.01, `${tag}: G3 pitch at least 36 px (${pitch.toFixed(1)})`)
        if (geo.ih >= 763 && size !== SIZES.desktop) s.ok(pitch >= 44 - 0.01, `${tag}: pitch at least 44 px at ${geo.ih} px tall (${pitch.toFixed(1)})`)
        s.ok(geo.sw <= geo.iw, `${tag}: no sideways scroll (${geo.sw} > ${geo.iw})`)
        const allHits = levels.flatMap((v) => v.orbitals.map((o) => o.hit))
        s.ok(allHits.every((h) => h.h >= 35.9 && h.w >= 44), `${tag}: every orbital target at least 44 x 36 (${allHits.map((h) => `${h.w.toFixed(0)}x${h.h.toFixed(0)}`).join(' ')})`)
        const overlap = allHits.some((a, i) => allHits.some((b, j) => i < j && a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5))
        s.ok(!overlap, `${tag}: no two orbital targets overlap`)
        const labels = levels.map((v) => v.label)
        const labOverlap = labels.some((a, i) => labels.some((b, j) => i < j && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h))
        s.ok(!labOverlap, `${tag}: no two level labels overlap`)
        const bankBox = await s.eval(() => { const r = document.querySelector('.mo .mo-bank')?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right } })
        s.ok(!!bankBox && bankBox.b <= geo.ih + 0.5 && bankBox.r <= geo.iw + 0.5, `${tag}: the bank is on screen (${JSON.stringify(bankBox)})`)
        const btns = await s.eval(() => [...document.querySelectorAll('.mo .mo-dock button')].map((b) => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, x: r.x, y: r.y, act: b.dataset.act } }))
        s.ok(btns.every((b) => b.w >= 43.5 && b.h >= 43.5), `${tag}: every dock button at least 44 x 44 (${btns.map((b) => `${b.act} ${b.w.toFixed(0)}x${b.h.toFixed(0)}`).join(', ')})`)
        const dockBox = await s.eval(() => { const r = document.querySelector('.mo [data-region="dock"]').getBoundingClientRect(); return { l: r.left, r: r.right } })
        s.ok(btns.every((b) => b.x >= dockBox.l - 0.5 && b.x + b.w <= dockBox.r + 0.5 && b.x + b.w <= geo.iw + 0.5), `${tag}: every dock button sits inside the dock and the screen (${btns.map((b) => (b.x + b.w).toFixed(0)).join(' ')} of ${dockBox.r.toFixed(0)})`)
        const btnOverlap = btns.some((a, i) => btns.some((b, j) => i < j && a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5))
        s.ok(!btnOverlap, `${tag}: no two dock controls overlap`)
        s.ok(await s.eval(() => !!document.querySelector('.mo [data-cue="bank"]')), `${tag}: the bank carries data-cue="bank" before the first try`)

        // ---- tap adds; selection follows (§3.2)
        const sig = zoneOf(d, 'sigma2s')
        await s.tapAt(onLine(sig), '.mo-hit[data-slot="sigma2s"]', { after: 700 })
        let b = await boardOf(s)
        s.ok(/1 electron$/.test(await s.eval(() => document.querySelector('.mo .mo-hit[data-slot="sigma2s"]').getAttribute('aria-label'))), `${tag}: σ2s's button reads "1 electron"`)
        s.ok(JSON.stringify(b.placed.sigma2s) === '["up"]' && b.bank === 11 && b.selected === 'sigma2s', `${tag}: a tap on σ2s places ↑ from the bank and selects it (${JSON.stringify(b.placed.sigma2s)}, bank ${b.bank})`)
        // lead ruling (DEMO-FIX 3, 2026-11-29): the bank stays the glow target while it holds electrons, the same rule
        // as the guided cue; the hand's demo of the drag is what ends with the first try
        s.ok(await s.eval(() => !!document.querySelector('.mo [data-cue="bank"]') && window.__mo.cue() === 'bank'), `${tag}: the bank stays the cue while it holds electrons`)
        await s.wait(400)
        s.ok(!(await s.eval(() => !!document.querySelector('.mo .mb-fx .mb-finger.is-on'))), `${tag}: the hand's demo ends with the first try`)
        // ---- drag from the bank (the ball's center decides the target)
        const bankPt = await s.aim('.mo-bank')
        const ss = zoneOf(d, 'sigma2s-star')
        await s.drag(bankPt, fingerFor(s, onLine(ss)), '.mo-bank', { after: 700 })
        b = await boardOf(s)
        s.ok(JSON.stringify(b.placed['sigma2s-star']) === '["up"]' && b.bank === 10, `${tag}: a drag from the bank lands on σ*2s (${JSON.stringify(b.placed['sigma2s-star'])}, bank ${b.bank})`)
        // ---- the pair, then the third electron refused in place (§3.5)
        await s.tapAt(onLine(sig), '.mo-hit[data-slot="sigma2s"]', { after: 700 })
        b = await boardOf(s)
        s.ok(JSON.stringify(b.placed.sigma2s) === '["up","down"]', `${tag}: the second tap pairs σ2s ↑↓ (${JSON.stringify(b.placed.sigma2s)})`)
        {
          const pill = await s.eval(() => { const e = document.querySelector('.mo .mo-spin-label'); if (!e) return null; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); const t = document.querySelector('.mo .mo-tray').getBoundingClientRect(); const tags = [...document.querySelectorAll('.mo .mo-inner1s')].map((x) => x.getBoundingClientRect()); return { font: `${cs.fontSize}/${cs.fontWeight}`, inside: r.left >= t.left && r.right <= t.right, clear: tags.every((g) => r.right <= g.left || r.left >= g.right || r.bottom <= g.top || r.top >= g.bottom) } })
          s.ok(!!pill && pill.font === '11px/800' && pill.inside && pill.clear, `${tag}: "spins the other way" at 11/800, inside the board, clear of the Inner 1s tags (${JSON.stringify(pill)})`)
        }
        const f0 = (await feels(s)).length
        await s.tapAt(onLine(sig), '.mo-hit[data-slot="sigma2s"]', { after: 200 })
        b = await boardOf(s)
        const t1 = await toastText(s)
        const f1 = await feels(s)
        s.ok(b.bank === 9 && b.placed.sigma2s.length === 2, `${tag}: a third tap on σ2s changes nothing (bank ${b.bank})`)
        {
          // the ring holds its bar: its inner edge stays below the bar's bottom, and the refusal's strawDeep bar shows (r3)
          const rg = await s.eval(() => { const f = document.querySelector('.mo .mo-focus').getBoundingClientRect(); const o = window.__mo.diagram().levels[0].orbitals[0]; const ov = document.querySelector('.mo .mo-bar-ov[data-kind="no"]'); return { inner: f.bottom, bar: o.box.y + o.box.h, ov: ov ? Number(getComputedStyle(ov).opacity) : -1 } })
          s.ok(rg.inner >= rg.bar - 0.01, `${tag}: the selected ring's inner edge stays below σ2s's bar (${rg.inner.toFixed(1)} >= ${rg.bar.toFixed(1)})`)
          s.ok(rg.ov > 0.2, `${tag}: the strawDeep bar shows during the refusal (opacity ${rg.ov})`)
        }
        if (tier !== 'still') {
          const film = await s.eval(() => ({ ghost: !!document.querySelector('.mo-ghost'), pairShakes: [...document.querySelectorAll('.mo .mo-e[data-k^="sigma2s:"] .mo-e-in')].some((e) => e.classList.contains('mo-shake') || e.getAnimations().length > 0) }))
          s.ok(film.ghost && !film.pairShakes, `${tag}: the refused ball leaves the bank and the placed pair stays still (DS §4.4 F-04) (${JSON.stringify(film)})`)
        }
        // the board's small type resolves (review r2 blocker: an undefined --body fell back to 16/400)
        const fonts = await s.eval(() => Object.fromEntries(['.mo-toast-in', '.mo-bank-line', '.mo-inner1s'].map((c) => { const e = document.querySelector(`.mo ${c}`); const cs = e && getComputedStyle(e); return [c, cs ? `${cs.fontSize}/${cs.fontWeight}` : 'none'] })))
        const modes = await s.eval(() => ({ tray: document.querySelector('.mo .mo-tray').dataset.mode, dock: document.querySelector('.mo [data-region="dock"]').classList.contains('is-board') }))
        s.ok(fonts['.mo-toast-in'] === '13px/700' && fonts['.mo-bank-line'] === (modes.dock ? '13px/700' : '11px/700') && fonts['.mo-inner1s'] === (modes.tray === 'phone' ? '10px/700' : '11px/700'), `${tag}: toast 13/700, bank line, Inner 1s tag at their spec sizes (${JSON.stringify(fonts)})`)
        const toastBox = await s.eval(() => { const t = document.querySelector('.mo .mo-toast-in'); if (!t) return null; const r = t.getBoundingClientRect(); return { h: r.height, w: r.width, lh: parseFloat(getComputedStyle(t).lineHeight) } })
        s.ok(!!toastBox && toastBox.h <= toastBox.lh * 3 + 20, `${tag}: the refusal toast takes the board's width and stays within 3 lines (${JSON.stringify(toastBox)})`)
        s.ok(/already holds 2 electrons/.test(t1), `${tag}: the refusal line shows ("${t1}")`)
        s.ok(f1.slice(f0).filter((k) => k === 'refuse').length === 1, `${tag}: one refuse haptic (${f1.slice(f0).join(' ')})`)
        // ---- a drag onto the full orbital: the refusal film, no state change
        await s.drag(await s.aim('.mo-bank'), fingerFor(s, onLine(sig)), '.mo-bank', { after: 1000 })
        b = await boardOf(s)
        s.ok(b.bank === 9 && b.placed.sigma2s.length === 2, `${tag}: a drop on a full σ2s is refused (bank ${b.bank})`)
        // ---- release away from every target returns the ball
        d = await s.eval(() => window.__mo.diagram())
        const tray = await s.eval(() => { const r = document.querySelector('.mo .mo-tray').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } })
        await s.drag(await s.aim('.mo-bank'), fingerFor(s, { x: tray.x + 30, y: tray.y + 30 }), '.mo-bank', { after: 600 })
        b = await boardOf(s)
        s.ok(b.bank === 9, `${tag}: a release off every target returns the ball (bank ${b.bank})`)
        // ---- a drop on an AO line is refused with its line
        const aoPt = await s.eval(() => { const e = document.querySelector('.mo .mo-ao-e'); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.bottom - 4 } })
        await s.drag(await s.aim('.mo-bank'), fingerFor(s, aoPt), '.mo-bank', { during: async () => {}, after: 300 })
        const t2 = await toastText(s)
        b = await boardOf(s)
        s.ok(b.bank === 9 && /own orbitals/.test(t2), `${tag}: a drop on an atom's own line is refused with its line ("${t2.slice(0, 50)}", bank ${b.bank})`)
        await s.wait(800)
        // ---- a placed arrow dragged onto an AO line comes back to its orbital, visible (review r1 high 1)
        {
          const arrow = await s.eval(() => { const e = document.querySelector('.mo .mo-e[data-k="sigma2s:1"]'); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
          const ao2 = await s.eval(() => { const e = document.querySelector('.mo .mo-ao-e'); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.bottom - 4 } })
          await s.drag(arrow, fingerFor(s, ao2), '.mo-hit[data-slot="sigma2s"]', { after: 1300 })
          b = await boardOf(s)
          const seen = await s.eval(() => { const e = document.querySelector('.mo .mo-e[data-k="sigma2s:1"]'); return e ? getComputedStyle(e).opacity : 'missing' })
          s.ok(b.placed.sigma2s.length === 2 && b.bank === 9 && seen === '1', `${tag}: a σ2s arrow dropped on an atom's line returns to σ2s and shows (opacity ${seen}, bank ${b.bank})`)
        }
        // ---- the zone border: a 6 px wobble across the π2p pair's middle never changes the target (F-02)
        const py = zoneOf(d, 'pi2p-y')
        const border = { x: py.hit.x + py.hit.w, y: py.hit.y + py.hit.h / 2 }
        const into = { x: border.x - 12, y: border.y }
        await s.drag(await s.aim('.mo-bank'), fingerFor(s, { x: border.x + 4, y: border.y }), '.mo-bank', { via: [fingerFor(s, into)], after: 700 })
        b = await boardOf(s)
        s.ok((b.placed['pi2p-y'] ?? []).length === 1 && !(b.placed['pi2p-z'] ?? []).length, `${tag}: a wobble 4 px past the π pair's middle keeps π2p's left orbital (${JSON.stringify(b.placed['pi2p-y'])} / ${JSON.stringify(b.placed['pi2p-z'])})`)
        // ---- take it off: drag the arrow to the bank
        const eArrow = await s.eval(() => { const e = document.querySelector('.mo .mo-e[data-k="pi2p-y:0"]'); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
        const bankNow = await s.eval(() => { const r = document.querySelector('.mo .mo-bank').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
        await s.drag(eArrow, fingerFor(s, bankNow), '.mo-hit[data-slot="pi2p-y"]', { after: 600 })
        b = await boardOf(s)
        s.ok(!(b.placed['pi2p-y'] ?? []).length && b.bank === 9, `${tag}: an arrow dragged onto the bank comes off (bank ${b.bank})`)
        // ---- "− electron" after a placement takes that electron off; Undo brings it back
        await s.tapAt(onLine(ss), '.mo-hit[data-slot="sigma2s-star"]', { after: 700 })
        const fr = (await feels(s)).length
        await s.press('.mo [data-act="remove"]', { after: 600 })
        b = await boardOf(s)
        s.ok(b.placed['sigma2s-star'].length === 1 && b.bank === 9 && !(await feels(s)).slice(fr).includes('refuse'), `${tag}: "− electron" takes the last placed electron off, no refusal (σ*2s ${JSON.stringify(b.placed['sigma2s-star'])})`)
        const fu = (await feels(s)).length
        await s.press('.mo [data-act="undo"]', { after: 500 })
        b = await boardOf(s)
        s.ok(b.placed['sigma2s-star'].length === 2 && b.bank === 8, `${tag}: Undo brings it back (bank ${b.bank})`)
        s.ok((await feels(s)).slice(fu).join(' ') === 'land', `${tag}: Undo's reversed landing fires its land (${(await feels(s)).slice(fu).join(' ')})`)
        s.ok(await s.eval(() => (document.querySelector('.mo [data-k="sigma2s-star:1"]')?.getBoundingClientRect().width ?? 0) > 0), `${tag}: the electron is back on σ*2s`)
        // ---- a carry with the mouse button let go outside (no buttons on the next move) ends as cancelled (r1 low 10)
        if (!s.touch) {
          const bk = await s.aim('.mo-bank')
          await s.down(bk)
          await s.move({ x: bk.x + 20, y: bk.y - 40 })
          await s.move({ x: bk.x + 40, y: bk.y - 80 })
          await s.cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: bk.x + 60, y: bk.y - 120, button: 'none', buttons: 0 })
          await s.wait(500)
          const gone = await s.eval(() => !document.querySelector('.mo-ghost'))
          const bb = await boardOf(s)
          s.ok(gone && bb.bank === 8, `${tag}: a lost press ends the carry with nothing moved (bank ${bb.bank})`)
          await s.up({ x: bk.x + 60, y: bk.y - 120 })
        }
        // ---- a second pointer mid-carry acts on nothing (r1 medium 5): a touch carries, a mouse presses Clear
        if (s.touch) {
          const arrow = await s.eval(() => { const e = document.querySelector('.mo .mo-e[data-k="sigma2s-star:1"]') ?? document.querySelector('.mo .mo-e[data-k="sigma2s-star:0"]'); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
          const clear = await s.aim('.mo [data-act="clear"]')
          const off = await s.eval(() => { const r = document.querySelector('.mo .mo-stage').getBoundingClientRect(); return { x: r.left + 6, y: r.top + r.height / 2 } })
          const before2 = await boardOf(s)
          const fr2 = (await feels(s)).length
          await s.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: arrow.x, y: arrow.y, id: 1 }] })
          await s.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: arrow.x - 20, y: arrow.y - 10, id: 1 }] })
          await s.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: off.x, y: off.y + 40, id: 1 }] })
          await s.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: clear.x, y: clear.y, button: 'left', buttons: 1, clickCount: 1 })
          await s.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: clear.x, y: clear.y, button: 'left', buttons: 0, clickCount: 1 })
          await s.wait(100)
          await s.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
          await s.wait(900)
          const after2 = await boardOf(s)
          s.ok(JSON.stringify(after2.placed) === JSON.stringify(before2.placed) && after2.bank === before2.bank && !(await feels(s)).slice(fr2).includes('refuse'), `${tag}: a mouse press on Clear during a touch carry changes nothing and refuses nothing`)
        }
        // ---- keyboard focus stays on a dock button after it acts and the dock repaints (r1 medium 4)
        if (!s.touch) {
          let onUndo = false
          for (let i = 0; i < 30 && !onUndo; i++) {
            await s.key('Tab')
            onUndo = await s.eval(() => document.activeElement?.getAttribute('data-act') === 'remove')
          }
          if (onUndo) {
            await s.key('Enter')
            await s.wait(500)
            const kept = await s.eval(() => document.activeElement?.getAttribute('data-key') ?? document.activeElement?.tagName)
            s.ok(kept === 'dock:remove', `${tag}: focus stays on "− electron" after it acts (${kept})`)
          } else s.ok(false, `${tag}: Tab reaches "− electron"`)
        }
        // ---- Clear, then Undo
        await s.press('.mo [data-act="clear"]', { after: 800 })
        b = await boardOf(s)
        s.ok(b.bank === 12, `${tag}: Clear returns every electron (bank ${b.bank})`)
        await s.press('.mo [data-act="undo"]', { after: 400 })
        // ---- keyboard (desktop): Tab to the diagram, arrows, Enter, Delete
        if (size === SIZES.desktop) {
          await fillStep(s)
          let found = false
          for (let i = 0; i < 25 && !found; i++) {
            await s.key('Tab')
            found = await s.eval(() => !!document.activeElement?.classList.contains('mo-hit'))
          }
          s.ok(found, `${tag}: Tab reaches the diagram`)
          if (found) {
            const at0 = await s.eval(() => document.activeElement.dataset.slot)
            await s.key('ArrowUp')
            const at1 = await s.eval(() => document.activeElement.dataset.slot)
            await s.key('Enter')
            await s.wait(650)
            b = await boardOf(s)
            s.ok(at1 !== at0 && (b.placed[at1] ?? []).length === 1, `${tag}: ↑ moves the focus (${at0} → ${at1}) and Enter adds there`)
            await s.key('Delete')
            await s.wait(500)
            b = await boardOf(s)
            s.ok(!(b.placed[at1] ?? []).length && b.bank === 12, `${tag}: Delete takes it off`)
          }
        }
        // ---- the whole fill by taps, in order: the bank empties, "All placed"
        await fillStep(s)
        const order = ['sigma2s', 'sigma2s', 'sigma2s-star', 'sigma2s-star', 'sigma2p', 'sigma2p', 'pi2p-y', 'pi2p-z', 'pi2p-y', 'pi2p-z', 'pi2p-star-y', 'pi2p-star-z']
        for (const k of order) await s.tapAt(onLine(zoneOf(d, k)), `.mo-hit[data-slot="${k}"]`, { after: tier === 'still' ? 60 : 160 })
        await s.wait(900)
        b = await boardOf(s)
        const line = await s.eval(() => document.querySelector('.mo .mo-bank-line')?.textContent ?? '')
        s.ok(b.bank === 0 && JSON.stringify(b.placed['pi2p-star-y']) === '["up"]' && JSON.stringify(b.placed['pi2p-star-z']) === '["up"]', `${tag}: O2 filled by taps, bank empty, π*2p one each`)
        s.ok(/All placed/.test(line), `${tag}: the bank reads "All placed" ("${line}")`)
        const t3 = await (async () => { await s.tapAt(onLine(sig), '.mo-hit[data-slot="sigma2s"]', { after: 150 }); return toastText(s) })()
        s.ok(/All 12 electrons are on the diagram/.test(t3), `${tag}: a tap with an empty bank shows its line ("${t3}")`)
        const g3 = await s.eval(() => window.__mo.diagram())
        const g3e = g3.levels.flatMap((v) => v.orbitals).find((o) => o.key === 'pi2p-star-y')
        s.ok(JSON.stringify(g3e.electrons) === '["up"]' && g3e.given === 0, `${tag}: diagram() reports the electrons and given count`)
        // ---- app-given electrons, faded C2 (RULINGS X-M11)
        await fillStep(s, { lesson: 'L8', species: 'c2', bank: 2, app: { sigma2s: 2, 'sigma2s-star': 2, 'pi2p-y': 1, 'pi2p-z': 1 } })
        d = await s.eval(() => window.__mo.diagram())
        const appE = await s.eval(() => { const e = document.querySelector('.mo .mo-e[data-k="pi2p-y:0"]'); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, app: e.classList.contains('is-app') } })
        s.ok(appE.app, `${tag}: an app-given electron has the app-given look`)
        const fa = (await feels(s)).length
        await s.drag(appE, { x: appE.x + 30, y: appE.y - 30 }, '.mo-hit[data-slot="pi2p-y"]', { after: 300 })
        b = await boardOf(s)
        const t4 = await toastText(s)
        s.ok(b.placed['pi2p-y'].length === 1 && b.bank === 2 && /fills σ2s, σ\*2s and one electron in each π2p orbital for you/.test(t4) && !(await feels(s)).slice(fa).includes('refuse'), `${tag}: a drag on an app-given electron starts no carry, the toast names what the app filled ("${t4}")`)
        await s.tapAt(appE, '.mo-hit[data-slot="pi2p-y"]', { after: 700 })
        b = await boardOf(s)
        s.ok(JSON.stringify(b.owner['pi2p-y']) === '["app","student"]' && b.bank === 1, `${tag}: a tap on an app-given electron adds to its orbital (${JSON.stringify(b.owner['pi2p-y'])})`)
        await s.tapAt(onLine(zoneOf(d, 'sigma2s')), '.mo-hit[data-slot="sigma2s"]', { after: 200 })
        await s.press('.mo [data-act="remove"]', { after: 300 })
        b = await boardOf(s)
        s.ok(b.placed.sigma2s.length === 2 && b.bank === 1, `${tag}: "− electron" on σ2s (app-given only) removes nothing`)
        if (tier === 'still') {
          await s.wait(700)
          const anims = await s.eval(() => document.getAnimations().map((a) => a.animationName ?? a.constructor.name))
          s.ok(anims.length === 0, `${tag}: no animation runs after the moves (${anims.slice(0, 5).join(', ')})`)
        }
        s.ok(s.errors.length === 0, `${tag}: no page error (${s.errors.slice(0, 2).join(' | ')})`)
      } catch (e) {
        s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
        console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
      }
      yield s
    }
}
SUBCOMMANDS.guided = guidedFill

// ---------------------------------------------------------------------------------------------
// M-DIAG (W4b): `motion`, the board's design checks (platform.md §9.2 design checks; DS §7): the loop census, the
// layout and SVG paint census at idle with the bob on, the animated-property audit, the step-group crossfade, and
// T-SHOT for H5 (H5.pick short and H5.morph full, the hand-off and the crossing label rule) in Full, Lite and Still.
//   MB_URL=http://localhost:5226 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs motion [sizes]

/** A beat is stamped on the first frame at or after its time, so a beat under 340 ms is held to two frames, not 10%. */
const TWO_FRAMES = 34
const ALLOWED = new Set(['transform', 'opacity', 'translate', 'scale', 'offset', 'composite', 'easing', 'computedOffset'])
/** Every running animation's properties that are not transform or opacity. */
const badProps = (s) => s.eval((allowed) => document.getAnimations().flatMap((a) => (a.effect?.getKeyframes?.() ?? []).flatMap((k) => Object.keys(k).filter((p) => !allowed.includes(p)).map((p) => `${a.animationName ?? 'waapi'}:${p}`))), [...ALLOWED])

async function onStep(s, patch) {
  await s.eval((patch) => {
    const st = window.__mo.store
    st.set({ ...st.getState(), mode: 'lessons', set: 'main', member: null, screen: null, history: [], ...patch })
  }, patch)
}
const filledO2 = { placed: { sigma2s: ['up', 'down'], 'sigma2s-star': ['up', 'down'], sigma2p: ['up', 'down'], 'pi2p-y': ['up', 'down'], 'pi2p-z': ['up', 'down'], 'pi2p-star-y': ['up'], 'pi2p-star-z': ['up'] }, owner: { sigma2s: ['student', 'student'], 'sigma2s-star': ['student', 'student'], sigma2p: ['student', 'student'], 'pi2p-y': ['student', 'student'], 'pi2p-z': ['student', 'student'], 'pi2p-star-y': ['student'], 'pi2p-star-z': ['student'] }, marks: [], selected: null, bank: 0 }

/** Polls the shot stamp until it is done; returns the stamps' beats relative to its start, and samples. */
async function followShot(s, sample) {
  const out = { beats: null, samples: [] }
  for (let i = 0; i < 80; i++) {
    const r = await s.eval(() => {
      const st = window.__mo.shot()
      return st && { t: performance.now() - st.startedAt, beats: Object.fromEntries(Object.entries(st.beats).map(([k, v]) => [k, v - st.startedAt])), done: st.done, end: st.endedAt && st.endedAt - st.startedAt, name: st.name, version: st.version, cuts: st.cuts }
    })
    if (sample) out.samples.push({ ...r, ...(await sample(r)) })
    if (r?.done) {
      out.beats = r
      break
    }
    await s.wait(40)
  }
  return out
}

async function* boardMotion(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, '390x664']
  const tiers = tiersOf(args[1])
  console.log(`check-mo motion (M-DIAG board) against ${baseUrl()} (${sizes.join(', ')}; ${tiers.join(', ')})`)
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still', census: true })
      const tag = `${size} ${tier}`
      try {
        await s.goto(`/mo?fx=${tier}`)
        await s.page.waitForFunction(() => !!window.__mo)
        // ---- idle on a filled board in G4.2 (the bob on in Full): loops, layouts, SVG paints, animated properties
        await onStep(s, { lesson: 'L10', entry: 'o2', species: 'o2', step: 'G4.2', board: filledO2 })
        // MO rethink R2: a molecule opened from the map plays its opening film first (the dive, the atoms' drop and the
        // pivot to the diagram view, about 2.3 s; DIRECTION.md §4 M1, M2, M9); idle is counted from the camera's rest.
        // Before: idle from the store write. Approved in "Sam's answers" (2026-12-11) in plan/rethink/DIRECTION.md, "R2's
        // beat rows" (3)
        await s.page.waitForFunction(() => document.querySelector('.mo')?.dataset.moCamera === 'diagram' && !document.querySelector('.mo')?.dataset.moPivot, null, { timeout: 5000, polling: 50 }).catch(() => undefined)
        await s.wait(1500)
        const since = await s.pageNow()
        const svgIds = await s.nodeIds('.mo svg.mo-diagram')
        const events = await s.trace(() => s.wait(2000))
        const c = countTrace(events, { nodeIds: svgIds })
        const census = await s.raf(since + 200)
        const anims = await s.eval(() => document.getAnimations().length)
        const bobs = await s.eval(() => document.querySelectorAll('.mo .mo-e[data-bob]').length)
        console.log(`  ${tag}: idle ${anims} animations, ${bobs} bobbing electrons, ${c.layout} layouts, ${c.paintOn} SVG paints, loops ${census.loops.map((l) => l.tag).join(',') || 'none'}`)
        s.ok(c.layout === 0, `${tag}: 0 layouts in 2 s idle (${c.layout})`)
        s.ok(c.paintOn === 0, `${tag}: 0 paints of the diagram SVG in 2 s idle with the bob on (${c.paintOn})`)
        s.ok(census.loops.length === 0, `${tag}: no rAF loop at idle (${census.loops.map((l) => `${l.tag}:${l.name}`).join(', ')})`)
        s.ok(anims <= 40, `${tag}: at most 40 running animations at idle (${anims})`)
        if (tier === 'full') s.ok(bobs === 12, `${tag}: the 12 electrons bob in G4.2 (${bobs})`)
        else s.ok(anims === 0 || tier === 'lite', `${tag}: no animation in Still (${anims})`)
        const bad = await badProps(s)
        s.ok(bad.length === 0, `${tag}: only transform and opacity animate (${bad.slice(0, 4).join(', ')})`)
        // the bob is the same per level (T-LEAK): one animation name, the delay by level only
        const leak = await s.eval(() => [...document.querySelectorAll('.mo .mo-e[data-bob]')].map((e) => `${getComputedStyle(e).animationName}|${getComputedStyle(e).animationDelay}|${e.style.getPropertyValue('--lv')}`))
        const byLevel = new Map()
        for (const x of leak) { const [name, delay, lv] = x.split('|'); byLevel.set(lv, (byLevel.get(lv) ?? new Set()).add(`${name}|${delay}`)) }
        s.ok([...byLevel.values()].every((v) => v.size === 1), `${tag}: every electron of a level bobs alike (T-LEAK)`)

        // ---- G4 on desktop dims the AO columns to 0.4 (§2.2, §2.4); on a phone the empty seam row collapses (§13.1)
        {
          const g4 = await s.eval(() => ({ aos: getComputedStyle(document.querySelector('.mo .mo-aos')).opacity, seam: document.querySelector('.mo').classList.contains('mo-has-seam') }))
          if (size === SIZES.desktop) s.ok(g4.aos === '0.4', `${tag}: desktop G4 dims the atoms' columns to 0.4 (${g4.aos})`)
          else s.ok(!g4.seam, `${tag}: G4.2 has no seam row on a phone`)
        }
        // ---- G3 holds the column still (F-12); a carry runs only transform and opacity
        await onStep(s, { lesson: 'L10', entry: 'o2', species: 'o2', step: 'G3', board: { placed: {}, owner: {}, marks: [], selected: null, bank: 12 } })
        await s.wait(900)
        s.ok((await s.eval(() => document.querySelectorAll('.mo .mo-e[data-bob]').length)) === 0, `${tag}: no electron bobs in G3`)
        const bank = await s.aim('.mo-bank')
        const d0 = await s.eval(() => window.__mo.diagram())
        const z = d0.levels[3].orbitals[0].hit
        await s.down(bank)
        for (let i = 1; i <= 10; i++) await s.move({ x: bank.x + ((z.x + 20 - bank.x) * i) / 10, y: bank.y + ((z.y + z.h / 2 + (s.touch ? 40 : 0) - bank.y) * i) / 10 })
        const midBad = await badProps(s)
        const ghost = await s.eval(() => !!document.querySelector('.mo-ghost .mo-snap.is-on'))
        await s.up()
        await s.wait(700)
        s.ok(midBad.length === 0, `${tag}: mid-carry only transform and opacity animate (${midBad.slice(0, 4).join(', ')})`)
        s.ok(ghost, `${tag}: the snap label shows over an orbital during a carry`)

        // ---- the G3 -> G4 step-group change on a phone: the snapshot crossfade, gone by 320 ms, hit boxes current
        if (size !== SIZES.desktop) {
          await onStep(s, { lesson: 'L10', entry: 'o2', species: 'o2', step: 'G3', board: filledO2 })
          await s.wait(500)
          // lead ruling 2026-11-28 (M-GUIDED's report): note each copy added to the effects layer from here on, with the
          // time it came and whether it left the panel (the panel's painter) or the board's regions
          await s.eval(() => {
            const fx = document.querySelector('.mo .mb-fx')
            window.__fxAdded = []
            new MutationObserver((ms) => {
              for (const m of ms)
                for (const n of m.addedNodes) {
                  if (!(n instanceof Element)) continue
                  // the panel's place when this copy was added (review r2 N2: the panel moves with the fold)
                  const panel = document.querySelector('.mo [data-region="panel"]').getBoundingClientRect()
                  const r = (n.shadowRoot?.firstElementChild ?? n).getBoundingClientRect()
                  const inner = n.shadowRoot ? [...n.shadowRoot.querySelectorAll('*')].map((e) => e.getBoundingClientRect()) : [r]
                  const fromPanel = inner.some((b) => b.left + b.width / 2 >= panel.left && b.left + b.width / 2 <= panel.right && b.top + b.height / 2 >= panel.top - 2 && b.top + b.height / 2 <= panel.bottom)
                  // a leave never runs past 1000 ms; an endless animation is no leaving copy (review r2 N2)
                  const ends = [n, ...(n.shadowRoot ? n.shadowRoot.querySelectorAll('*') : [])].flatMap((e) => e.getAnimations()).map((a) => Number(a.effect?.getComputedTiming().endTime))
                  const dur = Math.min(1000, Math.max(0, ...ends.map((x) => (Number.isFinite(x) ? x : 1000))))
                  window.__fxAdded.push({ n, t0: performance.now(), fromPanel, dur })
                }
            }).observe(fx, { childList: true })
          })
          await onStep(s, { step: 'G4.1' })
          const at80 = await s.eval(() => {
            const sn = document.querySelector('.mo .mo-snapshot')
            const moving = sn ? [...sn.querySelectorAll('[data-fold]')].filter((g) => g.getAnimations().length).map((g) => g.getAttribute('data-fold')) : []
            return { snap: document.querySelectorAll('.mo .mo-snapshot').length, bars: moving.filter((x) => x === 'bars').length, labels: moving.filter((x) => x === 'label').length }
          })
          await s.wait(420)
          const after = await s.eval(() => {
            const d = window.__mo.diagram()
            const hit = document.querySelector('.mo .mo-hit[data-slot="sigma2p"]').getBoundingClientRect()
            const o = d.levels.flatMap((v) => v.orbitals).find((x) => x.key === 'sigma2p')
            return { snap: document.querySelectorAll('.mo .mo-snapshot').length, dx: Math.abs(hit.x - o.hit.x), dy: Math.abs(hit.y - o.hit.y), pitch: Math.abs(d.levels[1].box.y - d.levels[0].box.y) }
          })
          s.ok(tier === 'still' ? at80.snap === 0 : at80.snap === 1, `${tag}: the G4 fold runs one snapshot over the live SVG (${at80.snap})`)
          if (tier === 'full') s.ok(at80.bars === 6 && at80.labels === 6, `${tag}: inside it each row's bars move with their block and each label by its own translate (${at80.bars} bars, ${at80.labels} labels)`)
          s.ok(after.snap === 0 && after.dx < 0.5 && after.dy < 0.5, `${tag}: by 320 ms the snapshot is gone and the hit boxes match the new rows`)
          // lead ruling 2026-11-28: a leaving copy the panel's painter made may still be there up to its own leave
          // duration plus 100 ms; the guided overlay (bands, rings) is no leaving copy. Board copies count as before.
          const strays = await s.eval(() => { const t = document.querySelector('.mo .mo-tray').getBoundingClientRect(); const now = performance.now(); const panelCopy = (e) => (window.__fxAdded ?? []).some((a) => a.fromPanel && (a.n === e || a.n.contains(e)) && now - a.t0 <= a.dur + 100); return [...document.querySelectorAll('.mo .mo-socket, .mo .mb-fx *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).opacity !== '0' && r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top && !e.closest('.mb-finger') && !e.classList.contains('mb-halo') && !e.classList.contains('mo-spark') && !e.classList.contains('mo-g-overlay') && !panelCopy(e) }).map((e) => { const a = (window.__fxAdded ?? []).find((x) => x.n === e || x.n.contains(e)); return a ? `${e.className} (${a.fromPanel ? 'panel' : 'board'}, ${Math.round(now - a.t0)} of ${Math.round(a.dur)} ms)` : e.className }) })
          const overlay = await s.eval(() => document.querySelectorAll('.mo .mo-g-overlay > *').length)
          s.ok(overlay === 0, `${tag}: the guided overlay draws nothing at the fold, where no level is sorted yet (${overlay})`)
          s.ok(strays.length === 0, `${tag}: the fold's end frame has no bank socket or leftover copy on the board (${strays.slice(0, 4).join(', ')})`)
          console.log(`  ${tag}: G4 pitch ${after.pitch.toFixed(1)} px`)
        }

        // ---- H5.pick (L9 independent, a right period 2 pick): T-SHOT, the hand-off, sparks
        await onStep(s, { lesson: 'L9', entry: 'o2', species: 'o2', step: 'G2', answers: {}, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 } })
        await s.wait(400)
        s.ok(await s.eval(() => !!document.querySelector('.mo .mo-empty-col') && !document.querySelector('.mo svg.mo-diagram [data-level]')), `${tag}: G2 before the pick shows the empty outline and no level`)
        const pickVersion = tier === 'still' ? 'end' : 'short'
        await s.eval(({ version, cuts }) => {
          const st = window.__mo.store
          void window.__mo.play({ play: 'H5', part: 'pick', version, ...(version === 'end' ? {} : { cuts }) })
          st.set({ ...st.getState(), answers: { G2: { tries: 1, right: true, given: false, answer: { kind: 'choice', value: 'unmixed' } } } })
        }, { version: pickVersion, cuts: tier === 'lite' ? 'lite' : 'none' })
        // M-RIGHT: the right answer's own sparks (in .mo-rightfx, foundations/right.ts) are not the film's
        let sparksAtC = 0
        let sparkOut = 0
        const sigX = []
        let slantsEarly = null
        const pick = await followShot(s, async (r) => {
          if (slantsEarly === null && r && r.t < 120) slantsEarly = await s.eval(() => ({ row: getComputedStyle(document.querySelector('.mo svg.mo-diagram [data-k="links"]')).visibility, top: getComputedStyle(document.querySelector('.mo .mo-copy-links:last-of-type') ?? document.body).opacity }))
          const x = await s.eval(() => ({ copies: window.__mo.diagram().copies, sparks: [...document.querySelectorAll('.mo .mo-spark:not(.mo-rightfx > *)')].filter((e) => e.getAnimations().some((a) => a.playState === 'running')).length }))
          if (r && r.t > 560 && r.t < 760) sparksAtC = Math.max(sparksAtC, x.sparks)
          if (r && r.t > 560 && r.t < 700) sparkOut += await s.eval(() => { const t = document.querySelector('.mo .mo-tray').getBoundingClientRect(); return [...document.querySelectorAll('.mo .mo-spark:not(.mo-rightfx > *)')].filter((e) => e.getAnimations().some((a) => a.playState === 'running')).filter((e) => { const r = e.getBoundingClientRect(); return r.right < t.left - 30 || r.left > t.right + 30 || r.bottom < t.top - 30 || r.top > t.bottom + 30 }).length })
          const sc = x.copies.find((c) => c.row === 'level:sigma2p')
          if (r && sc) sigX.push({ t: r.t, x: sc.bar.x + sc.bar.w / 2 })
          return x
        })
        const pb = pick.beats
        if (tier === 'still') s.ok(pb?.version === 'end', `${tag}: H5.pick plays its end frame in Still (${pb?.version})`)
        else {
          const want = { A: 0, B: 100, C: 550, D: 850 }
          const near = Object.entries(want).every(([k, v]) => Math.abs((pb?.beats[k] ?? -999) - v) <= Math.max(TWO_FRAMES, v * 0.1))
          s.ok(!!pb && near, `${tag}: H5.pick beats within 10% of A 0, B 100, C 550, D 850 (${JSON.stringify(pb?.beats)})`)
          s.ok(!!pb && pb.end <= 900, `${tag}: H5.pick ends by 900 ms (${pb?.end?.toFixed(0)})`)
          const during = pick.samples.filter((x) => x?.t > 120 && x?.t < 800)
          s.ok(during.length > 0 && during.every((x) => x.copies.length >= 2 && x.copies.every((c) => c.svgHidden)), `${tag}: σ2p and π2p ride as copies over hidden SVG rows during the shot`)
          const finalX = await s.eval(() => { const v = window.__mo.diagram().levels.find((l) => l.id === 'sigma2p'); return v.box.x + v.box.w / 2 })
          const C = pb?.beats.C ?? 550
          const atC = sigX.filter((q) => q.t >= C + 40 && q.t <= C + 250)
          const beforeC = sigX.filter((q) => q.t < C - 150 && q.t > 150)
          s.ok(atC.length > 0 && atC.every((q) => Math.abs(q.x - finalX) <= 4.5) && beforeC.some((q) => Math.abs(q.x - finalX) > 4.5), `${tag}: the board's σ2p copy reaches its rest at the director's C, not before (${atC.map((q) => (q.x - finalX).toFixed(1)).join(' ')} | ${beforeC.map((q) => (q.x - finalX).toFixed(0)).join(' ')})`)
          s.ok(slantsEarly?.row === 'hidden', `${tag}: no SVG slant shows before its row lands (${JSON.stringify(slantsEarly)})`)
          s.ok(sparkOut === 0, `${tag}: every spark starts at the order box, inside the tray (${sparkOut} outside)`)
          s.ok(sparksAtC === (tier === 'lite' ? 3 : 6), `${tag}: ${tier === 'lite' ? 3 : 6} sparks leave the order box at C (${sparksAtC})`)
        }
        await s.wait(500)
        const handed = await s.eval(() => ({ copies: window.__mo.diagram().copies.length, hidden: [...document.querySelectorAll('.mo svg.mo-diagram [data-row]')].filter((g) => g.style.visibility === 'hidden').length, levels: window.__mo.diagram().levels.map((v) => v.id) }))
        s.ok(handed.copies === 0 && handed.hidden === 0, `${tag}: after the hand-off every SVG row shows and no copy is left (${JSON.stringify(handed)})`)
        s.ok(handed.levels.join(',') === 'sigma2s,sigma2s-star,sigma2p,pi2p,pi2p-star,sigma2p-star', `${tag}: O2's diagram in its order after the pick`)
        if (tier === 'still') {
          await s.wait(500)
          s.ok((await s.eval(() => document.getAnimations().length)) === 0, `${tag}: no animation after the shot in Still`)
        }

        // ---- H5.morph (L9 worked F2): T-SHOT and the crossing label rule at 50% of B
        const worked = { main: { phase: 'worked', streak: { count: 0, on: [] }, coverage: [], known: false } }
        {
          await onStep(s, { lesson: 'L9', entry: 'f2', species: 'f2', step: 'G2', answers: {}, ladder: worked, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 } })
          await s.wait(400)
          const rest0 = await s.eval(() => ({ levels: window.__mo.diagram().levels.map((v) => v.id).join(','), tag: document.querySelector('.mo .mo-tag')?.dataset.tag, box: !!document.querySelector('.mo .mo-order-box') }))
          s.ok(rest0.levels === 'sigma2s,sigma2s-star,pi2p,sigma2p,pi2p-star,sigma2p-star' && rest0.tag === 'N' && rest0.box, `${tag}: L9 worked waits on N2's drawn mixed diagram with its order box and N tags (${JSON.stringify(rest0)})`)
        }
        if (tier !== 'still') {
          await s.eval((cuts) => {
            const st = window.__mo.store
            void window.__mo.play({ play: 'H5', part: 'morph', version: 'full', cuts })
            st.set({ ...st.getState(), answers: { G2: { tries: 1, right: true, given: true, answer: null } } })
          }, tier === 'lite' ? 'lite' : 'none')
          let crossing = null
          let framing = null
          const morph = await followShot(s, async (r) => {
            if (!framing && r && r.t > 700 && r.t < 1100)
              framing = await s.eval(() => ({ bg: getComputedStyle(document.querySelector('.mo .mo-tag')).backgroundColor, lit: Number(document.querySelector('.mo .mo-copy-lit-set')?.style.opacity ?? 0), tag: document.querySelector('.mo .mo-tag')?.dataset.tag, slant: Number(getComputedStyle(document.querySelector('.mo svg.mo-diagram line[data-link="sigma2s"]')).opacity), dim: Number(getComputedStyle(document.querySelector('.mo svg.mo-diagram [data-k="level:sigma2s"]')).opacity), keep: Number(getComputedStyle(document.querySelector('.mo svg.mo-diagram [data-k="links"]')).opacity), scale: new DOMMatrix(getComputedStyle(document.querySelector('.mo .mo-stage')).transform).a }))
            if (!crossing && r && r.t > 740 && r.t < 820)
              crossing = await s.eval(() => {
                const lab = (id) => getComputedStyle(document.querySelector(`.mo .mo-copy[data-row="level:${id}"] .mo-copy-label`)).opacity
                return { sigma: lab('sigma2p'), pi: lab('pi2p') }
              })
            return {}
          })
          const mb = morph.beats
          const want = { A: 0, B: 400, C: 1150, D: 1500 }
          s.ok(!!mb && Object.entries(want).every(([k, v]) => Math.abs((mb.beats[k] ?? -999) - v) <= Math.max(TWO_FRAMES, v * 0.1)), `${tag}: H5.morph beats within 10% of A 0, B 400, C 1150, D 1500 (${JSON.stringify(mb?.beats)})`)
          s.ok(!!mb && mb.end <= 2400 + 60, `${tag}: H5.morph ends by 2400 ms (${mb?.end?.toFixed(0)})`)
          s.ok(!!crossing && crossing.sigma === '1' && crossing.pi === '0', `${tag}: at 50% of B σ2p's label rides alone, π2p's is out (${JSON.stringify(crossing)})`)
          s.ok(!!framing && framing.bg === 'rgb(255, 143, 163)', `${tag}: during the morph the tags take oxygen's color with its letter (${framing?.bg})`)
          s.ok(!!framing && framing.lit > 0.9 && framing.tag === 'O' && Math.abs(framing.slant - 0.45) < 0.02, `${tag}: during B σ2p's and π2p's slants are lit, other rows' slants dim with their bars, the tags read O (${JSON.stringify(framing)})`)
          s.ok(!!framing && Math.abs(framing.dim - 0.45) < 0.02 && framing.keep === 1, `${tag}: the spotlight holds every group but slots 3 and 4 at 0.45 during B (${JSON.stringify(framing)})`)
          // MO rethink R2: the push-in is 1.1 on desktop and 1.05 on a phone in Full ("Sam's answers" 2026-12-09, "Turn +
          // small zoom", plan/rethink/DIRECTION.md §4 M5); off in Lite as before. Before: 1.06 on desktop Full only
          const wantPush = tier === 'full'
          const pushTop = size === SIZES.desktop ? 1.1 : 1.05
          s.ok(!!framing && (wantPush ? Math.abs(framing.scale - pushTop) < 0.01 : Math.abs(framing.scale - 1) < 0.001), `${tag}: the push-in ${wantPush ? `holds ${pushTop} in Full` : 'stays off'} (${framing?.scale})`)
          await s.wait(300)
          const d = await s.eval(() => window.__mo.diagram())
          const rest = await s.eval(() => ({ dim: getComputedStyle(document.querySelector('.mo svg.mo-diagram [data-k="level:sigma2s"]')).opacity, scale: getComputedStyle(document.querySelector('.mo .mo-stage')).transform }))
          s.ok(d.copies.length === 0 && d.levels[2].id === 'sigma2p' && (await s.eval(() => document.querySelector('.mo .mo-tag')?.dataset.tag)) === 'F', `${tag}: F2's unmixed diagram at rest after H5.morph, tags F`)

          // ---- a skip during B: rows at rest on the next frame, D in 200 ms, the spotlight and push-in return over it
          await onStep(s, { lesson: 'L9', entry: 'f2', species: 'f2', step: 'G2', answers: {}, ladder: worked, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 } })
          await s.wait(400)
          await s.eval((cuts) => {
            const st = window.__mo.store
            void window.__mo.play({ play: 'H5', part: 'morph', version: 'full', cuts })
            st.set({ ...st.getState(), answers: { G2: { tries: 1, right: true, given: true, answer: null } } })
          }, tier === 'lite' ? 'lite' : 'none')
          await s.wait(650)
          const tray = await s.eval(() => { const r = document.querySelector('.mo .mo-tray').getBoundingClientRect(); return { x: r.x + 30, y: r.y + 30 } })
          await s.tapAt(tray, '.mo [data-region="board"]', { after: 0 })
          const sk = []
          // (M-RIGHT: the sparks counted are the film's, not the right answer's own in .mo-rightfx)
          for (const wait of [40, 60, 60, 60, 80]) {
            await s.wait(wait)
            sk.push(await s.eval(() => ({ dim: Number(getComputedStyle(document.querySelector('.mo svg.mo-diagram [data-k="level:sigma2s"]')).opacity), scale: new DOMMatrix(getComputedStyle(document.querySelector('.mo .mo-stage')).transform).a, sparks: [...document.querySelectorAll('.mo .mo-spark:not(.mo-rightfx > *)')].filter((e) => e.getAnimations().some((a) => a.playState === 'running')).length, copies: window.__mo.diagram().copies.length })))
          }
          const glide = sk[0].dim < 0.999 && sk[0].dim > 0.44
          s.ok(glide, `${tag}: after a skip the spotlight returns over D, never in one frame (${sk.map((x) => x.dim.toFixed(2)).join(' ')})`)
          // (MO rethink R2: wantPush is Full on desktop and on a phone, "Sam's answers" 2026-12-09, DIRECTION.md §4 M5)
          if (wantPush) s.ok(sk[0].scale > 1.001, `${tag}: after a skip the push-in returns over D (${sk.map((x) => x.scale.toFixed(3)).join(' ')})`)
          s.ok(sk.every((x) => x.sparks === 0), `${tag}: no sparks on a skip before C`)
          const last = sk[sk.length - 1]
          s.ok(last.dim === 1 && Math.abs(last.scale - 1) < 0.0005 && last.copies === 0, `${tag}: 300 ms after the skip the board is at rest (${JSON.stringify(last)})`)
          s.ok(rest.dim === '1' && (rest.scale === 'none' || rest.scale === 'matrix(1, 0, 0, 1, 0, 0)'), `${tag}: spotlight and push-in back at rest after H5.morph (${JSON.stringify(rest)})`)
        }

        // ---- H5.swap (free build's what-if): a real press on the switch; 750 ms, the electrons ride, no sparks
        {
          // M-FREE (lead fix round 1, ruling 2; DECISIONS Q52): the switch opens after L9 and sits in the dock on desktop and
          // on a phone wide enough (at 320 wide and held sideways it is in free build's panel row instead)
          await onStep(s, { mode: 'build', lesson: null, entry: 'o2', species: 'o2', step: null, answers: {}, board: filledO2, solved: ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10'] })
          await s.wait(500)
          const fit = await s.eval(() => [...document.querySelectorAll('.mo .mo-dock button')].every((b) => { const r = b.getBoundingClientRect(); return r.right <= innerWidth + 0.5 && r.width >= 43.5 && r.height >= 43.5 }))
          const hasSwitch = await s.eval(() => !!document.querySelector('.mo [data-region="dock"] [data-act="whatif"]'))
          const wideDock = sizeOf(size).width > 340 && !(sizeOf(size).height < 500 && sizeOf(size).width > sizeOf(size).height)
          s.ok(fit && hasSwitch === wideDock, `${tag}: free build's dock fits on screen with 44 px buttons, the what-if switch in it after L9 where the dock has room (M-FREE ruling 2) (${hasSwitch})`)
          if (hasSwitch) {
          const before = await s.eval(() => window.__mo.diagram().levels.map((v) => v.id).join(','))
          const fs = (await feels(s)).length
          await s.press('.mo [data-act="whatif"]', { after: 0 })
          let rode = null
          const sw = tier === 'still' ? { beats: await s.eval(() => window.__mo.shot()) } : await followShot(s, async (r) => {
            if (!rode && r && r.t > 150 && r.t < 400) rode = await s.eval(() => document.querySelector('.mo .mo-e[data-k="sigma2p:0"]')?.style.translate ?? '')
            return {}
          })
          await s.wait(300)
          const after = await s.eval(() => ({ order: window.__mo.diagram().levels.map((v) => v.id).join(','), e: window.__mo.diagram().levels.flatMap((v) => v.orbitals).find((o) => o.key === 'sigma2p').electrons.length, copies: window.__mo.diagram().copies.length }))
          s.ok(after.order !== before && after.e === 2 && after.copies === 0, `${tag}: the what-if switch draws the other order with σ2p's electrons on it (${after.order})`)
          if (tier !== 'still') {
            const wb = sw.beats
            s.ok(!!wb && wb.name === 'H5.swap' && Math.abs((wb.beats.C ?? -999) - 450) <= Math.max(TWO_FRAMES, 45) && (wb.end ?? 9999) <= 750 + TWO_FRAMES, `${tag}: H5.swap runs B 0 to 450, C to 750 (${JSON.stringify(wb?.beats)}, end ${wb?.end?.toFixed(0)})`)
            s.ok(!!rode && rode !== '' && rode !== '0px 0px', `${tag}: σ2p's electrons ride with their orbital during the swap (${rode})`)
          }
          s.ok(!(await feels(s)).slice(fs).length, `${tag}: the what-if switch fires no haptic`)
          }
        }
        s.ok(s.errors.length === 0, `${tag}: no page error (${s.errors.slice(0, 2).join(' | ')})`)
      } catch (e) {
        s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
        console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
      }
      yield s
    }
}
SUBCOMMANDS.motion = boardMotion

// ---------------------------------------------------------------------------------------------
// M-GUIDED (W4b): the guided panel's subcommands (scripts/check-mo-guided.mjs): `guided` and `motion` run after
// M-DIAG's board checks of the same name; `extras`, `predict`, `still` and `lite` are the panel's own. At 1360x840
// and 390x664 unless sizes are named (a comma list, as above).
//   MB_URL=http://localhost:5227 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs extras [sizes]
{
  const board = { guided: SUBCOMMANDS.guided, motion: SUBCOMMANDS.motion }
  for (const m of ['guided', 'motion', 'extras', 'predict', 'still', 'lite', 'land'])
    SUBCOMMANDS[m] = async function* (args) {
      if (board[m]) yield* board[m](args)
      const { guidedSessions } = await import('./check-mo-guided.mjs')
      yield* guidedSessions(m, args)
    }
}
// =============================================================================================
// M-TERMS (W4b): the key-term cards (terms-and-nav.md §8.4; D-0013 real input only).
// Until M-GUIDED's panel lands the panel shows the lesson list, so each case sets the screen up through __mo.store
// (setup, as the handle allows) and writes one real sentence of words.ts into the panel, read from the source file,
// with its term as the button the kit's rich() makes. Every press after that is real input through CDP after a hit
// test: open by a press on the word, where the card sits (beside the panel on desktop, a sheet on a phone), close by
// Escape, the close button, a second press on the word and the dimmed screen (phone), a related term, a held word
// that opens nothing until its question is answered, the tallest card's sheet at 390x844 and 375x548, and the σ
// in card text drawn with the .mo-orb glyph.

// ---- W6-D (code review 3): a tap during a shot, or in the 250 ms after it, skips it and is used up whole, its click
// included (kit/shot.ts listen). A row that means to press a word waits for the shot the store write started to end.
async function shotQuiet(s, max = 6000) {
  for (let t = 0; t < max; t += 100) {
    const q = await s.eval(() => {
      const st = window.__mo.shot()
      return !st || (st.done && performance.now() - (st.endedAt ?? 0) > 300)
    })
    if (q) return true
    await s.wait(100)
  }
  return false
}
// ---- end W6-D

async function termsCase(s, tag, phone) {
  // 1. open by a press on the word: G4.3 on N2 in L9's independent phase
  await setScreen(s, { lesson: 'L9', entry: 'n2', step: 'G4.3', answered: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2'] })
  await writeSentence(s, 'w.g4-3.prompt', { S: 'N2' }, 'bond-order', 'bond order')
  await s.press('.mo .mo-terms-check .mb-term', { after: 450 })
  let c = await cardState(s)
  s.ok(c.open && c.term === 'bond-order' && c.name === 'Bond order', `${tag}: a press on "bond order" opens its card (${c.term}, ${c.name})`)
  s.ok(c.handle === 'bond-order' && c.view === 'bond-order', `${tag}: __mo.term() and view.term name the open card (${c.handle}, ${c.view})`)
  s.ok(c.side === (phone ? 'sheet' : 'beside'), `${tag}: the card sits ${phone ? 'as a sheet' : 'beside the panel'} (${c.side})`)
  if (!phone) s.ok(c.box.x + c.box.w <= c.panel + 1, `${tag}: the card is left of the panel (${Math.round(c.box.x + c.box.w)} <= ${Math.round(c.panel)})`)
  else s.ok(Math.abs(c.box.y + c.box.h - c.vh) < 2 && c.scrim && c.scrim.filter === 'none', `${tag}: the sheet sits on the bottom edge over a dimmed layer with no backdrop-filter (${JSON.stringify(c.scrim)})`)
  s.ok(c.expanded === 'true', `${tag}: the word is marked expanded (${c.expanded})`)
  s.ok(!/= 3\./.test(c.text) && /Bond order = ½ ×/.test(c.text), `${tag}: the example's bond order is not N2's 3`)
  s.ok(!c.raw, `${tag}: no ^ and no Unicode superscript shows in the card text`)
  const inCard = await s.hitTest(await s.centerOf('.mo .mb-termcard h3'), '.mo .mb-termcard')
  s.ok(inCard.ok, `${tag}: elementFromPoint on the card's title lands in the card (${inCard.at})`)
  // 2. a related term opens its own card
  const rel = await s.eval(() => document.querySelector('.mo .mb-termcard [data-term-go]')?.dataset.termGo ?? null)
  if (rel) {
    await s.press(`.mo .mb-termcard [data-term-go="${rel}"]`, { after: 450 })
    c = await cardState(s)
    s.ok(c.term === rel, `${tag}: a press on a related term opens ${rel} (${c.term})`)
    // its keep-in-mind names σ*2s and π2p: drawn with the .mo-orb glyph, no raw σ or π left in the text
    const raw = await s.eval(() => { const w = document.createTreeWalker(document.querySelector('.mo .mb-termcard'), NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (/[σπ]/.test(n.data) && !n.parentElement.closest('svg, .mo-orb')) return n.data; return null })
    s.ok(c.orb && raw === null, `${tag}: σ and π in card text are the drawn .mo-orb glyph (orb ${c.orb}, raw ${raw})`)
  } else s.ok(false, `${tag}: the bond order card links a related term`)
  // 3. Escape closes and the keyboard goes back to the word
  await s.key('Escape')
  await s.wait(200)
  c = await cardState(s)
  s.ok(!c.open && c.view === null && c.handle === null, `${tag}: Escape closes the card and clears view.term (${c.open}, ${c.view})`)
  s.ok(/mb-term/.test(c.focus), `${tag}: focus returns to the word (${c.focus})`)
  // 4. the close button
  await s.press('.mo .mo-terms-check .mb-term', { after: 450 })
  await s.press('.mo .mb-termcard [data-term-close]', { after: 300 })
  c = await cardState(s)
  s.ok(!c.open, `${tag}: the close button closes the card`)
  // 5. a second press on the word (desktop) or a press on the dimmed screen (phone)
  await s.press('.mo .mo-terms-check .mb-term', { after: 450 })
  if (phone) {
    const p = { x: Math.round(c.vw / 2), y: 12 }
    await s.tapAt(p, '.mo .mb-termscrim', { after: 300 })
    c = await cardState(s)
    s.ok(!c.open, `${tag}: a press on the dimmed screen closes the sheet`)
  } else {
    await s.press('.mo .mo-terms-check .mb-term', { after: 300 })
    c = await cardState(s)
    s.ok(!c.open, `${tag}: a second press on the word closes the card`)
  }
  // a press anywhere outside the open card closes it (Lewis's rule, terms-and-nav.md §1; design r1)
  if (!phone) {
    await s.press('.mo .mo-terms-check .mb-term', { after: 450 })
    // MO rethink R2 (SEAMS.md "The page title"): the title is visually hidden now, so the press outside the card lands on
    // an empty point of the floating top bar, between the back pill and the tab switch, hit-tested. Before: .mo .mo-title
    const gap = await s.eval(() => {
      const back = document.querySelector('.mo .mo-back').getBoundingClientRect()
      const tabs = document.querySelector('.mo .mo-modes').getBoundingClientRect()
      return { x: Math.round((back.right + tabs.left) / 2), y: Math.round(back.top + back.height / 2) }
    })
    await s.tapAt(gap, '.mo [data-region="top"]', { after: 250 })
    c = await cardState(s)
    s.ok(!c.open && c.handle === null, `${tag}: a press outside the card (the top bar) closes it (${c.open})`)
  }
  // a store write in the same task as the press (another part answering the same click) leaves the card open (design r2)
  await s.eval(() => document.addEventListener('click', () => window.__mo.store.set({ ...window.__mo.store.getState() }), { capture: true, once: true }))
  await s.press('.mo .mo-terms-check .mb-term', { after: 450 })
  c = await cardState(s)
  s.ok(c.open && c.term === 'bond-order' && c.view === 'bond-order', `${tag}: a store write in the press's task leaves the card open (${c.open}, ${c.view})`)
  await s.key('Escape')
  await s.wait(200)
  // the card dialog is named by its title, and is modal only as a phone sheet
  await s.press('.mo .mo-terms-check .mb-term', { after: 450 })
  const aria = await s.eval(() => { const el = document.querySelector('.mo .mb-termcard'); return { by: el.getAttribute('aria-labelledby'), modal: el.getAttribute('aria-modal'), name: document.getElementById(el.getAttribute('aria-labelledby') ?? '')?.textContent ?? '' } })
  s.ok(aria.by === 'mb-term-name' && aria.name.length > 2 && aria.modal === String(phone), `${tag}: the card is named by its title and modal only as a sheet (${JSON.stringify(aria)})`)
  await s.key('Escape')
  await s.wait(200)
  // 6. held words open nothing while their question is open, and open once it is answered
  const held = [
    { name: 'G5.2 (B5)', screen: { lesson: 'L5', entry: 'h2-p1', step: 'G5.2', answered: ['G1a', 'G1b', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1'] }, row: 'w.g5-2.prompt', slots: { S: 'H2^+' }, term: 'paramagnetic', phrase: 'paramagnetic', after: { answered: ['G5.2'] } },
    { name: 'G7.2 (B4)', screen: { lesson: 'L14', entry: 'series:o2-p2,o2,o2-m2', step: 'G7.2', answered: ['G7.1'] }, row: 'w.g7-2.q.a', slots: {}, term: 'bond-length', phrase: 'shortest bond', after: { answered: ['G7.2'] } },
    { name: "L8's B2 prediction", screen: { lesson: 'L8', entry: 'b2', step: 'G1a', predictions: { B2: { pick: null, committed: false } } }, row: 'w.l8.predict', slots: {}, term: 'paired', phrase: 'unpaired', after: { predictions: { B2: { pick: 'yes', committed: true } } } },
    { name: 'PR-O2-PLUS', screen: { lesson: 'L12', entry: 'o2-p1', step: 'G1a', predictions: { 'PR-O2-PLUS': { pick: null, committed: false } } }, row: 'w.pr-plus.q.o2', slots: {}, term: 'bond-order', phrase: 'bond order', after: { predictions: { 'PR-O2-PLUS': { pick: 'stronger', committed: true } } } },
  ]
  for (const h of held) {
    await setScreen(s, h.screen)
    await writeSentence(s, h.row, h.slots, h.term, h.phrase)
    await s.press('.mo .mo-terms-check .mb-term', { after: 400 })
    c = await cardState(s)
    s.ok(!c.open, `${tag}: ${h.name}: a press on held "${h.phrase}" opens nothing (${c.term})`)
    await setScreen(s, { ...h.screen, answered: [...(h.screen.answered ?? []), ...(h.after.answered ?? [])], predictions: h.after.predictions ?? h.screen.predictions ?? {} })
    // W6-D: the answer set here can start its shot (G5.2's magnet); a press during it would skip the shot, not open
    await shotQuiet(s)
    await writeSentence(s, h.row, h.slots, h.term, h.phrase)
    await s.press('.mo .mo-terms-check .mb-term', { after: 450 })
    c = await cardState(s)
    s.ok(c.open && c.term === h.term, `${tag}: ${h.name}: once answered, "${h.phrase}" opens ${h.term} (${c.term})`)
    await s.key('Escape')
    await s.wait(150)
  }
  // 7. the tallest card (paramagnetic, two diagrams): its close button stays reachable and the sheet scrolls
  await setScreen(s, { lesson: 'L13', entry: 'series:o2-p2,o2,o2-m2', step: 'G5.1', answered: ['G1a', 'G1b', 'G3', 'G4.1', 'G4.2', 'G4.3'] })
  await writeSentence(s, 'w.g5-1.prompt', {}, 'paramagnetic', 'unpaired')
  await s.press('.mo .mo-terms-check .mb-term', { after: 450 })
  c = await cardState(s)
  const close = await s.centerOf('.mo .mb-termcard [data-term-close]')
  const reach = close && close.y > 0 && close.y < c.vh ? await s.hitTest(close, '.mo .mb-termcard [data-term-close]') : { ok: false, at: 'off screen' }
  s.ok(c.open && reach.ok, `${tag}: the tallest card's close button is reachable (${reach.at})`)
  s.ok(c.inner && (c.inner.sh <= c.inner.ch + 1 || c.box.h <= c.vh), `${tag}: the card fits or scrolls inside the screen (${JSON.stringify(c.inner)}, ${Math.round(c.box.h)} of ${c.vh})`)
  await s.key('Escape')
  await s.wait(150)
  const scroll = await s.eval(() => ({ w: document.scrollingElement.scrollWidth, iw: innerWidth }))
  s.ok(scroll.w <= scroll.iw, `${tag}: no sideways scroll (${scroll.w} > ${scroll.iw})`)
}

async function termsCheck(which, tiersArg) {
  // P-CHECKS: desktop, phone (its three sizes) or a comma list of sizes; tiers full,still unless named
  const sizes = which === 'phone' ? ['390x844', '375x548', '390x664'] : which === 'desktop' ? [SIZES.desktop] : which.split(',').map((x) => sizeOf(x).name)
  const tiers = tiersOf(tiersArg)
  console.log(`check-mo terms ${which} against ${baseUrl()} (${sizes.join(', ')}; tiers ${tiers.join(', ')})`)
  let passed = 0
  const failed = []
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still' })
      const tag = `terms ${size} ${tier}`
      try {
        await s.goto(`/mo?fx=${tier}`)
        const ok = await s.page.waitForFunction(() => !!window.__mo && !!document.querySelector('.mo'), null, { timeout: 15000 }).then(() => true, () => false)
        if (s.ok(ok, `${tag}: /mo opens`)) await termsCase(s, tag, size !== SIZES.desktop)
      } catch (e) {
        s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
        console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
      }
      passed += s.passed
      failed.push(...s.failed, ...s.errors.map((e) => `${tag}: page error ${e.split('\n')[0]}`))
      await s.close()
    }
  console.log(`\ncheck-mo terms ${which}: ${passed} passed, ${failed.length} failed`)
  if (failed.length) console.log(failed.map((f) => ` - ${f}`).join('\n'))
  return failed.length ? 1 : 0
}

// ---------------------------------------------------------------------------------------------------------------
// M-3D: the 3D shape card (plan platform.md §9.2 rows "Open a level's 3D shape" and "One WebGL context", the WebGL and
// loop census, the Still pass; board-and-sim.md §8; review M-3D r1). Until M-DIAG's name labels land, the card opens
// through the frozen action `setView(s, { shape })` applied on `__mo.store` (setup only, MO5); every close, drag and
// hover is real input. Each check waits on `__mo.shape().combineDone`, never a fixed time (§8.8).
// The section's values are functions: the dispatch near the top runs before a const down here would exist.

function five() {
  return ['sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p', 'pi2p-star']
}

/** Sets view.shape the way `setView` does. Before it, a frame sampler starts (probe-tagged, so the census leaves it
 *  out) that records, for each of the next frames, whether the card shows its poster and whether the canvas is live:
 *  `firstFrames(s)` reads it (code finding 11: a check in the same task as the open could never fail). */
function openShape(s, level, extra = {}) {
  return s.eval(({ level, extra }) => {
    const log = []
    window.__shapeFrames = log
    const sample = () => {
      const card = document.querySelector('.mo .mo-card3d')
      const poster = card?.querySelector('.mo-card3d-poster')
      const canvas = card?.querySelector('.mo-card3d-canvas')
      log.push({ poster: !!poster?.querySelector('svg .mo-lobe') && Number(getComputedStyle(poster).opacity) > 0.5, live: !!card?.classList.contains('is-live'), variant: poster?.dataset.poster ?? null, canvasOp: canvas ? Number(getComputedStyle(canvas).opacity) : 0 })
      if (log.length < 4) requestAnimationFrame(sample)
    }
    sample.censusTag = 'probe'
    // M-3D-R D8: the first element tag's line, every frame from the tap until 1.5 s after the combine ends (15 s at
    // most: a cold open on the software renderer can spend seconds loading the scene and draws few frames of it)
    const tags = []
    window.__shapeTags = tags
    window.__shapeTagsDone = false
    const t0 = performance.now()
    let doneAt = null
    const sampleTags = () => {
      const tag = document.querySelector('.mo .mo-card3d-tag')
      const m = tag && /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(tag.style.transform)
      const cv = document.querySelector('.mo .mo-card3d-canvas')
      const t0a = Number(document.querySelector('.mo .mo-card3d')?.dataset.t0)
      if (m) tags.push({ t: performance.now() - t0, x: Number(m[1]), y: Number(m[2]), live: !!document.querySelector('.mo .mo-card3d.is-live'), op: cv ? Number(getComputedStyle(cv).opacity) : 0, started: Number.isFinite(t0a) && performance.now() >= t0a })
      if (window.__mo?.shape()?.combineDone) doneAt ??= performance.now()
      if (performance.now() - t0 < 15000 && (doneAt === null || performance.now() - doneAt < 1500)) requestAnimationFrame(sampleTags)
      else window.__shapeTagsDone = true
    }
    sampleTags.censusTag = 'probe'
    requestAnimationFrame(sampleTags)
    const st = window.__mo.store.getState()
    window.__mo.store.set({ ...st, ...extra, view: { ...st.view, shape: level } })
    requestAnimationFrame(sample)
    return { hidden: document.querySelector('.mo [data-host="sheet"]').hidden }
  }, { level, extra })
}
async function firstFrames(s) {
  await s.page.waitForFunction(() => (window.__shapeFrames ?? []).length >= 2, null, { timeout: 5000 }).catch(() => {})
  return s.eval(() => window.__shapeFrames ?? [])
}

/** Waits for the combine (or the poster) to finish; false on time out. `level` null: any open card (predict hides it). */
function combined(s, level, timeout = 15000) {
  return s.page.waitForFunction((level) => {
    const r = window.__mo.shape()
    return (level === null || r.open === level) && r.combineDone
  }, level, { timeout }).then(() => true, () => false)
}
function shapeOf(s) {
  return s.eval(() => window.__mo.shape())
}
function cardText(s) {
  return s.eval(() => document.querySelector('.mo .mo-card3d')?.innerText ?? '')
}
/** What the card shows, for the predict, AO row, tag and Play-again rows. */
function shapeCardState(s) {
  return s.eval(() => {
    const card = document.querySelector('.mo .mo-card3d')
    const poster = card.querySelector('.mo-card3d-poster')
    const boxes = (sel) => [...card.querySelectorAll(sel)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0)
    const tags = boxes('.mo-card3d-tag')
    const marks = boxes('.mo-card3d-poster .mo-lobe-sign')
    const dots = boxes('.mo-card3d-poster .mo-card3d-dot')
    const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
    return {
      level: card.dataset.level ?? null,
      open: window.__mo.shape().open,
      title: card.querySelector('.mo-card3d-title')?.innerText.trim(),
      variant: poster?.dataset.poster,
      node: !!poster?.querySelector('.mo-lobe-node'),
      posterLobes: poster?.querySelectorAll('.mo-lobe').length ?? 0,
      aoMarks: card.querySelectorAll('.mo-card3d-aos .mo-lobe-sign').length,
      again: !!card.querySelector('[data-act="shape-again"]'),
      againDisabled: card.querySelector('[data-act="shape-again"]')?.disabled ?? null,
      live: card.classList.contains('is-live'),
      tagOnMark: tags.some((t) => marks.some((m) => hit(t, m))) || dots.some((d) => marks.some((m) => hit(d, m))),
      tags: tags.length,
      // PM-2026-11-28-m3d: the More cue shows exactly when the line overflows; the AO row within its caps
      moreOk: (() => {
        const line = card.querySelector('.mo-card3d-line')
        return card.classList.contains('has-more') === line.scrollHeight - line.clientHeight > 1
      })(),
      lineFits: (() => {
        const line = card.querySelector('.mo-card3d-line')
        return line.scrollHeight <= line.clientHeight + 1
      })(),
      // M-3D-R (lead ruling 4, code M1): a line may scroll under More only under 600 px tall (DS §6.1 rule 5), and only
      // where the sheet cannot grow: the check works that out itself, from the diagram's shift as drawn and the sheet's
      // top against the lit row: the diagram has moved its 63 px or its lit row has met the top bar, and the sheet's top
      // is 8 px under that row. At 600 px and taller, and on desktop, the line is whole.
      lineOk: (() => {
        const line = card.querySelector('.mo-card3d-line')
        if (line.scrollHeight <= line.clientHeight + 1) return true
        if (innerHeight >= 600 || !card.classList.contains('has-more') || line.getAttribute('tabindex') !== '0') return false
        const level = window.__mo.store.getState().view.shape
        const row = document.querySelector(`.mo [data-cue="level:${level}"]`)?.getBoundingClientRect()
        const sheet = document.querySelector('.mo [data-host="sheet"]').getBoundingClientRect()
        const topBar = document.querySelector('.mo [data-region="top"]').getBoundingClientRect().bottom
        const m = /matrix\(([^)]*)\)/.exec(getComputedStyle(document.querySelector('.mo [data-host="board"]')).transform)
        const shift = m ? -Number(m[1].split(',')[5]) : 0
        if (!row) return false
        // (63: the floating top bar's height, re-measured for the MO rethink by check-mo R2's `top bar` rows at every
        // size: 14 + 44 + 5 on desktop, 10 + 44 + 9 on a phone; unchanged, and orbital3d's shiftMax)
        const held = shift >= 63 - 1 || row.top - topBar <= 1
        // and the line's first row still reads above the More cue (its top 30% is nearly clear; below, solid paper)
        const more = card.querySelector('.mo-card3d-more').getBoundingClientRect()
        const cs = getComputedStyle(line)
        const firstRow = line.getBoundingClientRect().top + parseFloat(cs.paddingTop) + parseFloat(cs.lineHeight) - line.scrollTop
        return held && Math.abs(sheet.top - (row.bottom + 8)) <= 1.5 && firstRow <= more.top + 0.3 * more.height + 0.5
      })(),
      // design B1: every lobe of the AO row at least 6 px across; B2: no two marks of the poster overlap, glyph and
      // halo, and none sits on a node plane
      aoLobesOk: [...card.querySelectorAll('.mo-card3d-aos .mo-lobe')].every((p) => {
        const r = p.getBoundingClientRect()
        return Math.min(r.width, r.height) >= 6 - 0.25
      }),
      marksApart: (() => {
        const ms = [...card.querySelectorAll('.mo-card3d-poster .mo-lobe-sign-halo')].map((e) => e.getBoundingClientRect())
        return ms.every((a, i) => ms.slice(i + 1).every((b) => !(a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5)))
      })(),
      marksOffNode: (() => {
        const nodes = [...card.querySelectorAll('.mo-card3d-poster .mo-lobe-node')]
        return [...card.querySelectorAll('.mo-card3d-poster .mo-lobe-sign')].every((m) => {
          const b = m.getBBox()
          const pt = new DOMPoint(b.x + b.width / 2, b.y + b.height / 2)
          return nodes.every((n) => !n.isPointInFill(pt))
        })
      })(),
      aosOk: (() => {
        const svg = card.querySelector('.mo-card3d-aos svg')
        const st = card.querySelector('.mo-card3d-stage').getBoundingClientRect()
        if (!svg) return false
        const w = svg.getBoundingClientRect().width
        // the side-by-side card's row sits in its words column at 110 px (design B1); elsewhere 45% of the stage
        const cap = document.querySelector('.mo [data-host="sheet"]').classList.contains('is-wide') ? 110 : Math.min(0.45 * st.width, 150)
        return w <= cap + 1 && svg.getBoundingClientRect().height <= 44.5
      })(),
      // design r2: every tag whole inside the stage, in every tier
      tagsInStage: (() => {
        const st = card.querySelector('.mo-card3d-stage').getBoundingClientRect()
        return tags.every((t) => t.left >= st.left - 0.5 && t.right <= st.right + 0.5 && t.top >= st.top - 0.5 && t.bottom <= st.bottom + 0.5)
      })(),
    }
  })
}

/** A buildable state: free build on O2 with electrons in σ2s, σ*2s and π2p. */
function build() {
  return { mode: 'build', species: 'o2', board: { placed: { sigma2s: ['up', 'down'], 'sigma2s-star': ['up', 'down'], 'pi2p-y': ['up'] }, owner: {}, marks: [], selected: null, bank: 0 } }
}

async function shapeRun(size, tier, body, { clock = false, poster = false } = {}) {
  const s = await launch({ size, reducedMotion: tier === 'still', census: true })
  const tag = `${size} ${tier}${clock ? ' clock' : ''}${poster ? ' poster-card' : ''} 3d`
  try {
    if (clock) await s.page.clock.install()
    // the 3D rows run with the switch's test hook on (PM-2026-11-28-m3d); the poster rows run with it off
    await s.goto(`/mo?fx=${tier}${poster ? '' : '&mo3d=on'}`)
    const up = await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 }).then(() => true, () => false)
    if (s.ok(up, `${tag}: /mo opens`)) await body(s, tag)
  } catch (e) {
    s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
    console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
  }
  return s
}

/** The predict rows (code finding 1, design r1): the start poster only, no node, no MO lobe, nothing names the level. */
async function predictRows(s, tag, { gl, play = gl ? 'off' : 'gone' }) {
  await openShape(s, 'sigma2s-star', { masked: ['labels'] })
  await s.page.waitForFunction(() => !!document.querySelector('.mo .mo-card3d-poster'), null, { timeout: 5000 })
  if (gl) await s.page.waitForFunction(() => window.__mo.shape().frames > 0 && document.querySelector('.mo .mo-card3d.is-live'), null, { timeout: 15000 }).then(() => true, () => false).then((ok) => s.ok(ok, `${tag}: predict mode draws its first frame`))
  else await s.wait(600)
  const p = await shapeCardState(s)
  s.ok(p.variant === 'start' && !p.node && p.posterLobes === 2, `${tag}: predict poster is the two atoms' orbitals apart, no node, no MO lobe (${JSON.stringify(p)})`)
  s.ok(p.level === null && p.open === null, `${tag}: predict mode names no level (data-level ${p.level}, shape().open ${p.open})`)
  s.ok(p.title === '2s + 2s' && !/bonding|antibonding|σ/.test(await cardText(s)), `${tag}: predict title "2s + 2s", no kind word (${p.title})`)
  s.ok(play === 'off' ? p.again && p.againDisabled === true : !p.again, `${tag}: Play is ${play} while predicting (${p.again}, ${p.againDisabled})`)
  // D13 with MO7: while predicting no name says its card is open and no level is lit, so the board names none either
  const named = await s.eval(() => ({ expanded: [...document.querySelectorAll('.mo .mo-name[aria-expanded="true"]')].length, lit: !!document.querySelector('.mo .mo-lit.is-on svg line') }))
  s.ok(named.expanded === 0 && !named.lit, `${tag}: predicting, no name is expanded and no level is lit (${JSON.stringify(named)})`)
  return p
}

/** Full: poster first, five levels, one context, the loop stops on close, a drag turns the model, masks, predict. */
async function shapeFull(s, tag) {
  const phone = s.touch
  const before = await shapeOf(s)
  const glBefore = await s.webgl()
  s.ok(before.contexts === 0 && glBefore.made === 0, `${tag}: no WebGL context at mount (${before.contexts}, census ${glBefore.made})`)
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())

  for (const [i, level] of five().entries()) {
    const first = await openShape(s, level)
    s.ok(!first.hidden, `${tag}: ${level} opens`)
    const frames = await firstFrames(s)
    s.ok(frames.length >= 2 && frames[0].poster && !frames[0].live && frames[0].variant === 'start', `${tag}: ${level} the frame after the tap shows the start poster, before any WebGL frame (${JSON.stringify(frames.slice(0, 2))})`)
    // M-3D-R D2: no stale frame of an earlier level over the start poster in the tap's frame
    s.ok(frames.length >= 1 && frames[0].canvasOp === 0, `${tag}: ${level} the tap's frame shows no canvas over the start poster (canvas opacity ${frames[0]?.canvasOp})`)
    const done = await combined(s, level)
    s.ok(done, `${tag}: ${level} combine finished`)
    await shapeFrameRows(s, `${tag}: ${level}`)
    const r = await shapeOf(s)
    s.ok(r.frames > 0, `${tag}: ${level} rendered frames (${r.frames})`)
    const st = await shapeCardState(s)
    s.ok(st.aoMarks >= 2 && st.tags === 2, `${tag}: ${level} the AO row draws the atoms' orbitals with their marks, and two element tags (${st.aoMarks}, ${st.tags})`)
    s.ok(st.tagsInStage, `${tag}: ${level} both element tags lie whole inside the stage`)
    s.ok(st.moreOk && st.aosOk, `${tag}: ${level} the More cue shows only over a line that overflows, and the AO row keeps its caps (${st.moreOk}, ${st.aosOk})`)
    const box = await s.eval(() => {
      const b = document.querySelector('.mo [data-host="sheet"]').getBoundingClientRect()
      const c = document.querySelector('.mo .mo-card3d-canvas')?.getBoundingClientRect()
      const line = document.querySelector('.mo .mo-card3d-line')
      return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, h: b.height, canvasH: c?.height ?? 0, vw: innerWidth, vh: innerHeight, scrollW: document.scrollingElement.scrollWidth, lineHidden: line.scrollHeight - line.clientHeight, pad: parseFloat(getComputedStyle(line).paddingBottom), scrim: !!document.querySelector('.mo .mo-card3d-scrim.is-on:not([hidden])') }
    })
    s.ok(box.left >= 0 && box.right <= box.vw + 0.5 && box.bottom <= box.vh + 0.5 && box.scrollW <= box.vw, `${tag}: ${level} card inside the viewport, no sideways scroll (${JSON.stringify(box)})`)
    if (phone) {
      s.ok(box.h >= 330 - 0.5 && box.canvasH >= 160 - 0.5 && box.lineHidden <= 1, `${tag}: ${level} sheet at least 330 px, canvas at least 160, the whole line shown (${box.h}, ${box.canvasH}, hidden ${box.lineHidden})`)
      await litRowRow(s, `${tag}: ${level}`, level)
      s.ok(box.pad >= 12 && box.scrim, `${tag}: ${level} the sheet's line keeps its bottom padding plus the safe-area inset, and the board is dimmed (${box.pad}, scrim ${box.scrim})`)
      const back = await s.centerOf('.mo [data-act="back"]')
      s.ok((await s.hitTest(back, '.mo [data-act="back"]')).ok, `${tag}: ${level} the dim layer leaves the top bar's buttons pressable`)
    } else {
      s.ok(Math.round(box.canvasH) === 200, `${tag}: ${level} desktop canvas 200 px tall (${box.canvasH})`)
      // M-3D-R D13: on M-DIAG's board the card never covers the MO column (board-and-sim.md §8.2)
      const mo = await s.eval(() => {
        const rows = [...document.querySelectorAll('.mo [data-cue^="level:"]')].map((e) => e.getBoundingClientRect())
        return rows.length ? { left: Math.min(...rows.map((x) => x.left)), right: Math.max(...rows.map((x) => x.right)) } : null
      })
      s.ok(mo && (box.right <= mo.left + 0.5 || box.left >= mo.right - 0.5), `${tag}: ${level} the card sits beside the MO column, never over it (card ${Math.round(box.left)} to ${Math.round(box.right)}, MO column ${JSON.stringify(mo)})`)
      await litRowRow(s, `${tag}: ${level}`, level)
      await cardOnBoardRow(s, `${tag}: ${level}`)
    }

    if (i === 0) {
      // a real drag on the canvas turns the model and draws frames
      const c = await s.centerOf('.mo .mo-card3d-stage')
      const f0 = (await shapeOf(s)).frames
      await s.drag(c, { x: c.x + 60, y: c.y + 10 }, '.mo .mo-card3d-stage', { steps: 8, after: 200 })
      s.ok((await shapeOf(s)).frames > f0, `${tag}: a drag on the canvas draws new frames`)
      // code m2: after a drag that tips the model far over, once it rests, the element tags sit under its lowest point
      // (or at the stage's foot), not on the play's old line under a lobe
      const tagAt = () => s.eval(() => {
        const t = document.querySelector('.mo .mo-card3d-tag')
        const m = t && /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(t.style.transform)
        const st = document.querySelector('.mo .mo-card3d-stage')
        return { y: m ? Number(m[2]) : null, low: st.dataset.tagLow ? Number(st.dataset.tagLow) : null, foot: st.clientHeight - 22 }
      })
      const before = await tagAt()
      await s.drag(c, { x: c.x, y: c.y + 140 }, '.mo .mo-card3d-stage', { steps: 10, after: 900 })
      const after = await tagAt()
      s.ok(after.y !== null && after.low !== null && (after.y >= after.low + 4 - 0.5 || Math.abs(after.y - after.foot) <= 0.5), `${tag}: after a tilting drag the tags sit under the model's lowest point or at the stage's foot (tags at ${before.y} then ${after.y}, lowest ${after.low}, foot ${after.foot})`)
      // design r2 BLOCKING: Play again starts beat A at the press and runs 0 to 1600 ms (§8.5)
      // the press's time is the page's own click event, so the input's travel over the debugger link is not counted
      await s.eval(() => document.querySelector('.mo [data-act="shape-again"]').addEventListener('click', (e) => (window.__againAt = e.timeStamp), { once: true }))
      await s.press('.mo [data-act="shape-again"]', { after: 0 })
      await s.page.waitForFunction(() => window.__againAt !== undefined, null, { timeout: 3000 }).catch(() => {})
      const pressAt = await s.eval(() => window.__againAt ?? 0)
      const doneAt = await s.page.waitForFunction(() => window.__mo.shape().combineDone && performance.now(), null, { timeout: 8000 }).then((h) => h.jsonValue(), () => null)
      const t0 = Number(await s.eval(() => document.querySelector('.mo .mo-card3d').dataset.t0))
      s.ok(t0 - pressAt < 120 && doneAt !== null && doneAt - t0 >= 1550 && doneAt - t0 <= 1800, `${tag}: Play again starts A at the press and runs the full 1600 ms (A after ${Math.round(t0 - pressAt)} ms, ${Math.round((doneAt ?? 0) - t0)} ms long)`)
      // a press on the canvas during the combine finishes it in that frame (DS §5.1 skip)
      await s.press('.mo [data-act="shape-again"]', { after: 300 })
      const c2 = await s.centerOf('.mo .mo-card3d-stage')
      const skipAt = await s.pageNow()
      await s.tapAt(c2, '.mo .mo-card3d-stage', { after: 0 })
      const skipped = await s.page.waitForFunction(() => window.__mo.shape().combineDone && performance.now(), null, { timeout: 3000 }).then((h) => h.jsonValue(), () => null)
      s.ok(skipped !== null && skipped - skipAt < 400, `${tag}: a press on the canvas finishes the running combine (${skipped === null ? 'never' : Math.round(skipped - skipAt) + ' ms'})`)
    }

    // close with a real press: the close button, Escape on desktop, a tap on the dim layer above the phone sheet
    const closeAt = await s.pageNow()
    if (!phone && i === 1) await s.key('Escape')
    else if (phone && i === 1) {
      const p = await s.eval(() => {
        const b = document.querySelector('.mo [data-region="board"]').getBoundingClientRect()
        return { x: b.left + b.width / 2, y: b.top + 12 }
      })
      await s.tapAt(p, '.mo .mo-card3d-scrim')
    } else {
      // code finding 2: a drag on the closing card's canvas draws nothing
      const c = await s.centerOf('.mo .mo-card3d-stage')
      await s.press('.mo [data-act="shape-close"]', { after: 0 })
      if (i === 2) {
        const hit = await s.hitTest(c, '.mo .mo-card3d-stage')
        if (hit.ok) await s.drag(c, { x: c.x + 50, y: c.y }, '.mo .mo-card3d-stage', { steps: 5, after: 0 })
        s.ok(hit.ok, `${tag}: ${level} the closing card is still under the finger for the drag (${hit.at})`)
      }
    }
    // the census window starts at the close itself (the page clock when the store closed), not at the press: a touch
    // reaches the page later than a mouse press
    const shutAt = await s.page.waitForFunction(() => window.__mo.shape().open === null && window.__mo.store.getState().view.shape === null && performance.now(), null, { timeout: 4000 }).then((h) => h.jsonValue(), () => null)
    const shut = shutAt !== null
    s.ok(shut, `${tag}: ${level} closes (${!phone && i === 1 ? 'Escape' : phone && i === 1 ? 'tap on the dim layer' : 'close button'})`)
    const f1 = (await shapeOf(s)).frames
    await s.wait(700)
    const f2 = (await shapeOf(s)).frames
    const census = await s.raf((shutAt ?? closeAt) + 50)
    const three = census.loops.filter((l) => l.tag === 'three')
    s.ok(f2 === f1 && three.length === 0, `${tag}: ${level} the render loop stops on close${i === 2 ? ', a drag on the closing card included' : ''} (frames ${f1} -> ${f2}, three loops ${three.length})`)
    const hidden = await s.page.waitForFunction(() => document.querySelector('.mo [data-host="sheet"]').hidden, null, { timeout: 3000 }).then(() => true, () => false)
    s.ok(hidden, `${tag}: ${level} the card leaves`)
  }
  const after = await shapeOf(s)
  const gl = await s.webgl()
  s.ok(after.contexts === 1 && gl.made === 1, `${tag}: one WebGL context after opening five levels (shape ${after.contexts}, census ${JSON.stringify(gl)})`)
  console.log(`  ${tag}: contexts ${after.contexts}, frames ${after.frames}, census ${JSON.stringify(gl)}`)

  // masked counts are absent from the card; the kind word stays unless it is the open answer (MO7, lead ruling)
  await openShape(s, 'sigma2p-star', { masked: ['bonding', 'antibonding', 'unpaired'] })
  await combined(s, 'sigma2p-star')
  const masked = await cardText(s)
  s.ok(!/Empty/.test(masked) && /antibonding/.test(masked), `${tag}: masked counts absent, the kind word kept (${JSON.stringify(masked)})`)
  await s.press('.mo [data-act="shape-close"]')

  if (phone) await settleRow(s, tag)
  await predictRows(s, tag, { gl: true })
  const pf = (await shapeOf(s)).frames
  await s.wait(600)
  s.ok((await shapeOf(s)).frames === pf, `${tag}: predict mode holds still (no drift, no turn)`)
  // the answer arrives: the labels come back and the full version plays
  const answerAt = await s.eval(() => {
    window.__mo.store.set({ ...window.__mo.store.getState(), masked: [] })
    return performance.now()
  })
  // design r2: the words wait for the payoff: still "2s + 2s" 600 ms after the answer, the kind by C + 120 ms
  await s.wait(500)
  const early = await s.eval(() => document.querySelector('.mo .mo-card3d-title').innerText.trim())
  s.ok(early === '2s + 2s', `${tag}: 500 ms after the answer the title still reads "2s + 2s" (${early})`)
  s.ok(await combined(s, 'sigma2s-star'), `${tag}: after the prediction the full version plays to its end`)
  const wordsAt = await s.page.waitForFunction(() => /antibonding/.test(document.querySelector('.mo .mo-card3d').innerText) && performance.now(), null, { timeout: 4000 }).then((h) => h.jsonValue(), () => null)
  const t0a = Number(await s.eval(() => document.querySelector('.mo .mo-card3d').dataset.t0))
  await s.wait(300)
  const ans = await shapeCardState(s)
  s.ok(ans.lineOk && ans.moreOk, `${tag}: the answer's line is whole after the prediction, no More cue, or, under 600 px tall, under More on a sheet that cannot grow (PM-2026-11-28-m3d 1; ${ans.lineFits}, ${ans.lineOk}, ${ans.moreOk})`)
  s.ok(wordsAt !== null && wordsAt - t0a >= 1300 && t0a - answerAt < 120, `${tag}: the kind label arrives after the payoff (${Math.round((wordsAt ?? 0) - t0a)} ms after A, A ${Math.round(t0a - answerAt)} ms after the answer)`)

  // code finding 5: a lost context shows the poster, drops Play again; the next open builds a new context
  await s.eval(() => document.querySelector('.mo .mo-card3d-canvas').getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext())
  const lostOk = await s.page.waitForFunction(() => !document.querySelector('.mo .mo-card3d.is-live'), null, { timeout: 4000 }).then(() => true, () => false)
  const lst = await shapeCardState(s)
  s.ok(lostOk && lst.variant === 'end' && !lst.again, `${tag}: a lost context shows the finished poster and drops Play again (${JSON.stringify(lst)})`)
  await s.press('.mo [data-act="shape-close"]')
  await openShape(s, 'pi2p')
  s.ok(await combined(s, 'pi2p'), `${tag}: after a lost context the next open plays again`)
  s.ok((await shapeOf(s)).contexts === 2, `${tag}: the rebuild made one new context (${(await shapeOf(s)).contexts})`)
  await s.press('.mo [data-act="shape-close"]')

  // leaving the route disposes the context
  await s.press('.mo [data-act="back"]')
  await s.page.waitForFunction(() => !window.__mo, null, { timeout: 8000 }).catch(() => {})
  const left = await s.webgl()
  s.ok(left.live === 0, `${tag}: the context is lost or disposed after leaving the route (${JSON.stringify(left)})`)
}

/** M-3D-R rows after a combine opened from the tap: the canvas's first frame is the poster (D1: each nucleus within
 *  2 px), every + and − at least 10 px at the first and the last frame (D3), and the element tags on one line from the
 *  tap to the end (D8). */
async function shapeFrameRows(s, tag) {
  await s.page.waitForFunction(() => !!document.querySelector('.mo .mo-card3d-stage')?.dataset.endMarks, null, { timeout: 4000 }).catch(() => {})
  await s.page.waitForFunction(() => window.__shapeTagsDone, null, { timeout: 18000 }).catch(() => {})
  const r = await s.eval(() => {
    const st = document.querySelector('.mo .mo-card3d-stage')
    const poster = document.querySelector('.mo .mo-card3d-poster')
    const pts = (v) => (v ?? '').split(' ').filter(Boolean).map((p) => p.split(',').map(Number))
    return { first: pts(st.dataset.firstNuclei), poster: pts(poster?.dataset.nuclei), firstMarks: pts(st.dataset.firstMarks), endMarks: pts(st.dataset.endMarks), tags: window.__shapeTags ?? [] }
  })
  const off = r.first.length === 2 && r.poster.length === 2 ? Math.max(...r.first.map((p, i) => Math.hypot(p[0] - r.poster[i][0], p[1] - r.poster[i][1]))) : Infinity
  s.ok(off <= 2, `${tag} the canvas's first frame puts each nucleus within 2 px of the poster's (${off.toFixed(2)} px; canvas ${JSON.stringify(r.first)}, poster ${JSON.stringify(r.poster)})`)
  const sizes = [...r.firstMarks, ...r.endMarks].map((m) => m[2])
  s.ok(r.firstMarks.length > 0 && r.endMarks.length > 0 && sizes.every((px) => px >= 10 - 0.05), `${tag} every + and − is at least 10 px at the first and the last frame (smallest ${Math.min(...sizes).toFixed(2)} px; ${r.firstMarks.length} then ${r.endMarks.length} marks)`)
  const ys = r.tags.map((t) => t.y)
  const spread = ys.length ? Math.max(...ys) - Math.min(...ys) : Infinity
  const live = r.tags.filter((t) => t.live).length
  s.ok(live > 10 && spread <= 0.5, `${tag} the element tags hold one line from the tap through the combine (${ys.length} frames, ${live} live, ${spread.toFixed(2)} px of drift)`)
  // D1 and code m1 (relabelled, code r2 m3; D2 is the tap-frame row in shapeFull): while the canvas fades in over the start poster, it shows the start pose too: no frame has the canvas
  // half faded in while the combine has started (two pictures in one frame)
  // code r2 N4: "moving" is read from the page, not from data-t0: the element tags follow the nuclei on the canvas each
  // frame, and the nuclei move only once A runs, so a tag that moves while the canvas is part faded in is a moving
  // model under a half-faded canvas
  const mixed = r.tags.filter((t, i) => i > 0 && t.live && r.tags[i - 1].live && t.op > 0.02 && t.op < 0.98 && Math.abs(t.x - r.tags[i - 1].x) > 0.3)
  s.ok(mixed.length === 0, `${tag} the canvas fades in over the poster before A starts, never over a moving model (${mixed.length} mixed frames${mixed[0] ? `, first at ${Math.round(mixed[0].t)} ms, opacity ${mixed[0].op.toFixed(2)}` : ''})`)
  // design B2 on the canvas: no two marks overlap, glyph and halo (2 to 3 px), at the first and the last frame
  const halo = (g) => Math.min(3, Math.max(2, 0.2 * g))
  const apart = (ms) => ms.every((a, i) => ms.slice(i + 1).every((b) => {
    const d = a[2] / 2 + halo(a[2]) + b[2] / 2 + halo(b[2])
    return Math.abs(a[0] - b[0]) >= d - 0.5 || Math.abs(a[1] - b[1]) >= d - 0.5
  }))
  s.ok(apart(r.firstMarks) && apart(r.endMarks), `${tag} no two marks overlap on the canvas, glyph and halo (design B2; first ${JSON.stringify(r.firstMarks)}, last ${JSON.stringify(r.endMarks)})`)
}

/** M-3D-R round 2 (code N1): OS reduced motion turns on mid-session while the tier stays Full (it is read once at mount):
 *  a card closed then must go at once, sheet and dim layer with it, and the board must take a press again. With no
 *  transition and no animation the close used to wait on an event that never came, and an invisible dim layer held
 *  every tap on the board. */
async function shapeCloseReduced(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await s.wait(600)
  await s.page.emulateMedia({ reducedMotion: 'reduce' })
  await s.wait(200)
  await s.press('.mo [data-cue="name:sigma2s"]', { after: 900 })
  const opened = await s.eval(() => window.__mo.store.getState().view.shape)
  await s.press('.mo [data-act="shape-close"]', { after: 700 })
  const r = await s.eval(() => ({ sheet: document.querySelector('.mo [data-host="sheet"]').hidden, scrim: document.querySelector('.mo .mo-card3d-scrim')?.hidden ?? true, shape: window.__mo.store.getState().view.shape }))
  const name = await s.centerOf('.mo [data-cue="name:sigma2s-star"]')
  const hit = await s.hitTest(name, '.mo [data-cue="name:sigma2s-star"]')
  s.ok(opened === 'sigma2s' && r.shape === null && r.sheet && r.scrim && hit.ok, `${tag}: with reduced motion turned on mid-session, a closed card goes at once and the board takes a press (opened ${opened}, sheet hidden ${r.sheet}, dim layer hidden ${r.scrim}, a press on σ*2s's name lands ${hit.ok})`)
}

// ---- W6-D (3R4)
/** W6 3R4 (PM-2026-12-07-m3dr §D): OS reduced motion turns on during the 250 ms close. The close's transition and
 *  animation are cancelled (no end event), and the sheet, the dim layer and the card must still go, so the board takes a
 *  press again. Runs on the 3D card and on the poster card (SHOW_3D off). */
async function shapeCloseReducedMid(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await s.wait(600)
  await s.press('.mo [data-cue="name:sigma2s"]', { after: 1200 })
  const opened = await s.eval(() => window.__mo.store.getState().view.shape)
  await s.press('.mo [data-act="shape-close"]', { after: 0 })
  await s.wait(40)
  const midway = await s.eval(() => !document.querySelector('.mo [data-host="sheet"]').hidden)
  await s.page.emulateMedia({ reducedMotion: 'reduce' })
  await s.wait(900)
  const r = await s.eval(() => ({ sheet: document.querySelector('.mo [data-host="sheet"]').hidden, scrim: document.querySelector('.mo .mo-card3d-scrim')?.hidden ?? true, shape: window.__mo.store.getState().view.shape }))
  const hit = await s.hitTest(await s.centerOf('.mo [data-cue="name:sigma2s-star"]'), '.mo [data-cue="name:sigma2s-star"]')
  s.ok(opened === 'sigma2s' && midway && r.shape === null && r.sheet && r.scrim && hit.ok, `${tag}: reduced motion turned on during the close: the card and dim layer still go and the board takes a press (opened ${opened}, still closing at 40 ms ${midway}, sheet hidden ${r.sheet}, dim layer hidden ${r.scrim}, a press on σ*2s's name lands ${hit.ok})`)
}
// ---- end W6-D (3R4)

/** M-3D-R round 3R-F (code r2 N5): a level's name says whether its card is open only where a card can open: at G4.1
 *  (the names sort, no card) and on a board whose labels are masked (a prediction open) no name carries aria-expanded;
 *  with a card open its level's name reads "true" and the others "false". */
async function shapeNameState(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await s.wait(500)
  const names = () => s.eval(() => [...document.querySelectorAll('.mo .mo-name')].map((b) => [b.dataset.level, b.getAttribute('aria-expanded')]))
  await s.eval(() => window.__mo.store.set({ ...window.__mo.store.getState(), step: 'G4.1' }))
  await s.wait(400)
  const g41 = await names()
  await s.eval(() => window.__mo.store.set({ ...window.__mo.store.getState(), step: null, masked: ['labels'] }))
  await s.wait(400)
  const masked = await names()
  await s.eval(() => window.__mo.store.set({ ...window.__mo.store.getState(), masked: [] }))
  await s.wait(300)
  await openShape(s, 'sigma2s')
  await s.wait(600)
  const open = await names()
  const none = (list) => list.length > 0 && list.every(([, v]) => v === null)
  s.ok(none(g41) && none(masked), `${tag}: at G4.1 and with the labels masked no level name carries aria-expanded (G4.1 ${JSON.stringify(g41.filter(([, v]) => v !== null))}, masked ${JSON.stringify(masked.filter(([, v]) => v !== null))})`)
  s.ok(open.length > 0 && open.every(([l, v]) => v === (l === 'sigma2s' ? 'true' : 'false')), `${tag}: with σ2s's card open its name reads expanded and the others not (${JSON.stringify(open)})`)
}

/** M-3D-R round 2 (code r2, older gap): a store change that brings no new words (the same board as a new object)
 *  while a cold card waits on the scene's load must not leave the card on its start poster. */
async function shapeColdChange(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await s.wait(300)
  await openShape(s, 'sigma2s')
  await s.eval(() => { const st = window.__mo.store.getState(); window.__mo.store.set({ ...st, board: { ...st.board } }) })
  const done = await combined(s, 'sigma2s', 15000)
  const live = await s.eval(() => !!document.querySelector('.mo .mo-card3d.is-live'))
  s.ok(done && live, `${tag}: a store change during a cold load still lets the card play to its end on the canvas (combine done ${done}, canvas live ${live})`)
}

/** M-3D-R round 2 (design N1): the desktop card stays inside the board's drawn diagram and never covers the dock (its
 *  status and buttons); on the 844x340 card, which lies over the panel, it never covers the dock either. */
async function cardOnBoardRow(s, tag) {
  await cardSettled(s)
  const r = await s.eval(() => {
    const box = (q) => { const b = document.querySelector(q)?.getBoundingClientRect(); return b ? [b.left, b.top, b.right, b.bottom].map((v) => Math.round(v * 10) / 10) : null }
    return { card: box('.mo [data-host="sheet"]'), board: box('.mo [data-host="board"]'), dock: box('.mo [data-region="dock"]'), wide: document.querySelector('.mo [data-host="sheet"]').classList.contains('is-wide') }
  })
  const [l, t, rr, b] = r.card
  if (r.wide) {
    // 844x340: the card lies over the panel by design (D10), where the dock also sits: it stays 12 px inside the window
    // and off the MO column (the dock there is a design question, in the M-3D-R return)
    const { mo, vw, vh } = await s.eval(() => { const rows = [...document.querySelectorAll('.mo [data-cue^="level:"]')].map((e) => e.getBoundingClientRect()); return { mo: rows.length ? Math.max(...rows.map((x) => x.right)) : 0, vw: innerWidth, vh: innerHeight } })
    s.ok(l >= mo - 0.5 && t >= -0.5 && rr <= vw - 12 + 0.5 && b <= vh - 12 + 0.5, `${tag} the card stays inside the window and off the MO column (card ${JSON.stringify(r.card)}, MO column ends ${Math.round(mo)})`)
    return
  }
  const offDock = !r.dock || r.dock[2] - r.dock[0] < 1 || rr <= r.dock[0] + 0.5 || l >= r.dock[2] - 0.5 || b <= r.dock[1] + 0.5 || t >= r.dock[3] - 0.5
  const inBoard = l >= r.board[0] - 0.5 && t >= r.board[1] - 0.5 && rr <= r.board[2] + 0.5 && b <= r.board[3] + 0.5
  s.ok(offDock && inBoard, `${tag} the card stays inside the board and off the dock (card ${JSON.stringify(r.card)}, board ${JSON.stringify(r.board)}, dock ${JSON.stringify(r.dock)})`)
}

/** Waits until the card, the sheet and the diagram stand still: no running animation on them and their boxes the same
 *  over 5 frames (3 s at most). The sheet's slide, the diagram's shift and the side-by-side card's inflate move them
 *  after an open; a layout row read before then reads a box on its way. */
function cardSettled(s) {
  return s.page.waitForFunction(() => {
    const els = ['.mo [data-host="sheet"]', '.mo [data-host="board"]', '.mo .mo-card3d'].map((q) => document.querySelector(q)).filter(Boolean)
    const moving = document.getAnimations().some((a) => a.playState === 'running' && els.some((e) => e === a.effect?.target || e.contains(a.effect?.target ?? null)))
    const key = els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => v.toFixed(1)).join(',') }).join(';')
    const w = (window.__settle ??= { key: '', n: 0 })
    w.n = !moving && key === w.key ? w.n + 1 : 0
    w.key = key
    return w.n >= 5
  }, null, { timeout: 3000, polling: 'raf' }).then(() => true, () => false)
}

/** M-3D-R (lead ruling 3, design M1): the row the card explains is wholly in view: its corners and middle answer
 *  elementFromPoint with something that is neither the card nor the top bar (the dim layer over the board counts as in
 *  view). Also D13: the open level's name has aria-expanded="true" and its correlation lines are lit. */
async function litRowRow(s, tag, level) {
  await cardSettled(s)
  const r = await s.eval((level) => {
    const row = document.querySelector(`.mo [data-cue="level:${level}"]`)?.getBoundingClientRect()
    if (!row) return { row: null }
    const pts = [[row.left + 2, row.top + 2], [row.right - 2, row.top + 2], [row.left + 2, row.bottom - 2], [row.right - 2, row.bottom - 2], [(row.left + row.right) / 2, (row.top + row.bottom) / 2]]
    const hidden = pts.filter(([x, y]) => {
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return true
      const el = document.elementFromPoint(x, y)
      return !el || !!el.closest('.mo [data-host="sheet"], .mo [data-region="top"]')
    })
    const name = document.querySelector(`.mo [data-cue="name:${level}"]`)
    return { row: [row.left, row.top, row.right, row.bottom].map(Math.round), hidden: hidden.length, expanded: name?.getAttribute('aria-expanded'), lit: !!document.querySelector('.mo .mo-lit.is-on svg line') }
  }, level)
  s.ok(r.row && r.hidden === 0, `${tag} the lit row stays wholly in view (row ${JSON.stringify(r.row)}, ${r.hidden} of 5 points covered)`)
  s.ok(r.expanded === 'true' && r.lit, `${tag} the level's name says the card is open and its lines are lit (D13; aria-expanded ${r.expanded}, lit ${r.lit})`)
}

/** PM-2026-11-28-m3d 2: a 40 px drag on the phone sheet's grab bar and its release spring the sheet back over t.slide
 *  on spring (board-and-sim.md §8.2), and the sheet stays open. */
async function settleRow(s, tag) {
  await openShape(s, 'sigma2s')
  await combined(s, 'sigma2s')
  await s.wait(400)
  const g = await s.centerOf('.mo .mo-card3d-grab')
  const top0 = await s.eval(() => document.querySelector('.mo [data-host="sheet"]').getBoundingClientRect().top)
  await s.drag({ x: g.x, y: g.y + 2 }, { x: g.x, y: g.y + 42 }, '.mo .mo-card3d-grab', { steps: 8, after: 0 })
  const t0 = await s.eval(() => {
    const host = document.querySelector('.mo [data-host="sheet"]')
    const cs = getComputedStyle(host)
    return { settling: host.classList.contains('is-settling'), dur: cs.transitionDuration, ease: cs.transitionTimingFunction, slide: getComputedStyle(document.querySelector('.mo')).getPropertyValue('--t-slide').trim() }
  })
  const t = { ...t0, top0 }
  // Still moves nothing: the sheet is back in one frame (DS §6.4)
  const still = await s.eval(() => document.querySelector('.mo').classList.contains('fx-still'))
  if (still) s.ok(t.dur === '0s' || parseFloat(t.dur) < 0.001, `${tag}: in Still a release puts the sheet back in one frame (${JSON.stringify(t)})`)
  else s.ok(t.settling && t.dur === '0.26s' && /cubic-bezier\(0\.34, 1\.56, 0\.64, 1\)/.test(t.ease), `${tag}: a 40 px drag and release springs the sheet back over 260 ms on spring (${JSON.stringify(t)})`)
  await s.wait(500)
  s.ok((await shapeOf(s)).open === 'sigma2s', `${tag}: the sheet stays open after the spring-back`)
  if (still) {
    const top = await s.eval(() => document.querySelector('.mo [data-host="sheet"]').getBoundingClientRect().top)
    s.ok(Math.abs(top - t.top0) < 0.5, `${tag}: in Still the sheet's top is back where it started (${t.top0} -> ${top})`)
  }
  await s.press('.mo [data-act="shape-close"]')
  if (still) return
  // land review 1: a tap (no drag) on the title row leaves no spring behind; the next open slides over 320 ms on ease
  await openShape(s, 'sigma2s')
  await combined(s, 'sigma2s')
  await s.wait(400)
  await s.press('.mo .mo-card3d-title', { after: 100 })
  const afterTap = await s.eval(() => document.querySelector('.mo [data-host="sheet"]').classList.contains('is-settling'))
  s.ok(!afterTap, `${tag}: a tap on the title row that never moved the sheet adds no spring-back (is-settling ${afterTap})`)
  await s.press('.mo [data-act="shape-close"]', { after: 600 })
  await openShape(s, 'pi2p')
  const reopen = await s.eval(() => {
    const host = document.querySelector('.mo [data-host="sheet"]')
    const cs = getComputedStyle(host)
    return { settling: host.classList.contains('is-settling'), dur: cs.transitionDuration, ease: cs.transitionTimingFunction }
  })
  s.ok(!reopen.settling && reopen.dur === '0.32s' && /cubic-bezier\(0\.2, 0\.7, 0\.2, 1\)/.test(reopen.ease), `${tag}: after a tap on the title, the next open slides 320 ms on ease (${JSON.stringify(reopen)})`)
  await combined(s, 'pi2p')
  await s.press('.mo [data-act="shape-close"]')
}

/** The poster card (the 3D switch off, PM-2026-11-28-m3d), in every tier: the finished poster, no canvas, no context,
 *  no Play again, tags inside the stage, the AO row within its caps, More only over an overflowing line, predict on
 *  the start poster, and the answer's line whole. */
async function shapePosterCard(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  // design B2's level (σ*2p, whose inner signs piled up on the node at 844x340) joins the five
  for (const level of [...five(), 'sigma2p-star']) {
    await openShape(s, level)
    s.ok(await combined(s, level, 5000), `${tag}: ${level} opens`)
    await s.wait(300)
    await cardSettled(s)
    const st = await shapeCardState(s)
    const canvas = await s.eval(() => !!document.querySelector('.mo .mo-card3d canvas'))
    s.ok(st.variant === 'end' && !canvas && !st.again, `${tag}: ${level} the finished poster, no canvas, no Play again (${JSON.stringify({ v: st.variant, canvas, again: st.again })})`)
    s.ok(st.tags === 2 && st.tagsInStage && !st.tagOnMark, `${tag}: ${level} tags inside the stage and off every mark (${st.tags} tags, in the stage ${st.tagsInStage}, on a mark ${st.tagOnMark})`)
    s.ok(st.moreOk && st.aosOk && st.lineOk, `${tag}: ${level} the line whole (or, under 600 px tall, under More on a sheet that cannot grow), no stray More cue, the AO row within its caps (${st.lineFits}, ${st.lineOk}, ${st.moreOk}, ${st.aosOk})`)
    s.ok(st.aoLobesOk && st.marksApart && st.marksOffNode, `${tag}: ${level} every AO lobe at least 6 px across, no two marks overlapping, none on a node plane (design B1, B2; ${st.aoLobesOk}, ${st.marksApart}, ${st.marksOffNode})`)
    await litRowRow(s, `${tag}: ${level}`, level)
    if (!s.touch) await cardOnBoardRow(s, `${tag}: ${level}`)
    await s.press('.mo [data-act="shape-close"]')
  }
  await predictRows(s, tag, { gl: false })
  await s.eval(() => window.__mo.store.set({ ...window.__mo.store.getState(), masked: [] }))
  await s.page.waitForFunction(() => /antibonding/.test(document.querySelector('.mo .mo-card3d')?.innerText ?? ''), null, { timeout: 4000 }).catch(() => {})
  await s.wait(300)
  const ans = await shapeCardState(s)
  s.ok(ans.lineOk && ans.moreOk && /antibonding/.test(await cardText(s)), `${tag}: after the answer the kind arrives and its line is whole, or, under 600 px tall, under More on a sheet that cannot grow (PM-2026-11-28-m3d 1; ${ans.lineFits}, ${ans.lineOk}, ${ans.moreOk})`)
  await s.press('.mo [data-act="shape-close"]')
  const gl = await s.webgl()
  const sh = await shapeOf(s)
  const census = await s.raf((await s.pageNow()) - 1000)
  s.ok(gl.made === 0 && sh.contexts === 0 && !census.loops.some((l) => l.tag === 'three'), `${tag}: no WebGL context and no 3D loop with the switch off (${JSON.stringify(gl)})`)
  if (s.touch && s.size.height >= 500) await settleRow(s, tag)
}

/** Code finding 5: the 60 s closed and 30 s hidden dispose timers, on Playwright's clock. */
async function shapeTimers(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await openShape(s, 'sigma2s')
  s.ok(await combined(s, 'sigma2s'), `${tag}: opens`)
  await s.press('.mo [data-act="shape-close"]')
  await s.page.clock.fastForward(59000)
  s.ok((await s.webgl()).live === 1, `${tag}: 59 s after closing the context is still there`)
  await s.page.clock.fastForward(2000)
  await s.wait(200)
  s.ok((await s.webgl()).live === 0, `${tag}: 61 s after closing the context is gone (${JSON.stringify(await s.webgl())})`)
  await openShape(s, 'sigma2s')
  s.ok(await combined(s, 'sigma2s'), `${tag}: reopens with a new context (${(await shapeOf(s)).contexts})`)
  // the page hides for 30 s: the context goes and the poster shows; back again, a new one draws
  const setHidden = (h) => s.eval((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h })
    document.dispatchEvent(new Event('visibilitychange'))
  }, h)
  await setHidden(true)
  await s.page.clock.fastForward(31000)
  await s.wait(200)
  const hid = await shapeCardState(s)
  s.ok((await s.webgl()).live === 0 && !hid.live, `${tag}: 31 s hidden: the context is gone and the poster shows (${JSON.stringify(await s.webgl())})`)
  await setHidden(false)
  s.ok(await s.page.waitForFunction(() => !!document.querySelector('.mo .mo-card3d.is-live'), null, { timeout: 15000 }).then(() => true, () => false), `${tag}: shown again: a new context draws the card`)
  await s.press('.mo [data-act="shape-close"]')
}

/** Code finding 2 (review r2): a drag in progress when Escape closes the card, then its release, and a wheel during
 *  the deflate: no frame and no loop after the close. */
async function shapeClosingInput(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await openShape(s, 'pi2p')
  s.ok(await combined(s, 'pi2p'), `${tag}: opens`)
  const c = await s.centerOf('.mo .mo-card3d-stage')
  s.ok((await s.hitTest(c, '.mo .mo-card3d-stage')).ok, `${tag}: the press lands on the canvas`)
  await s.down(c)
  await s.move({ x: c.x + 20, y: c.y })
  await s.key('Escape')
  const shutAt = await s.page.waitForFunction(() => window.__mo.shape().open === null && performance.now(), null, { timeout: 3000 }).then((h) => h.jsonValue(), () => null)
  const f1 = (await shapeOf(s)).frames
  await s.move({ x: c.x + 60, y: c.y + 5 })
  await s.up({ x: c.x + 60, y: c.y + 5 })
  await s.cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: c.x, y: c.y, deltaX: 0, deltaY: -120 })
  await s.wait(700)
  const census = await s.raf((shutAt ?? 0) + 50)
  const f2 = (await shapeOf(s)).frames
  s.ok(shutAt !== null && f2 === f1 && !census.loops.some((l) => l.tag === 'three'), `${tag}: a drag held through Escape, its release and a wheel on the closing card draw nothing (frames ${f1} -> ${f2}, loops ${census.loops.map((l) => l.tag).join(', ') || 'none'})`)
}

/** Code finding 10: the desktop hover preview, never while an electron is picked. A stand-in name label (M-DIAG's is not
 *  merged) carries the frozen data-cue name; the pointer is real. */
async function shapeHover(s, tag) {
  await s.eval((b) => {
    window.__mo.store.set({ ...window.__mo.store.getState(), ...b })
    const el = document.createElement('button')
    el.dataset.cue = 'name:sigma2s'
    el.textContent = 'σ2s'
    el.style.cssText = 'position:absolute;left:40px;top:120px;width:80px;height:44px;z-index:5'
    document.querySelector('.mo [data-region="board"]').append(el)
  }, build())
  const p = await s.centerOf('.mo [data-cue="name:sigma2s"]')
  const away = { x: p.x, y: p.y + 300 }
  const hover = async (q) => { await s.cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: q.x, y: q.y, button: 'none' }) }
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), board: { ...b.board, selected: 'sigma2s' } }), build())
  await hover(p)
  await s.wait(500)
  s.ok(await s.eval(() => document.querySelector('.mo [data-host="sheet"]').hidden), `${tag}: no preview while an electron is picked`)
  await hover(away)
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), board: b.board }), build())
  await hover(p)
  const shown = await s.page.waitForFunction(() => !document.querySelector('.mo [data-host="sheet"]').hidden && !document.querySelector('.mo .mo-card3d[data-pinned]'), null, { timeout: 3000 }).then(() => true, () => false)
  s.ok(shown, `${tag}: a 250 ms rest on the name previews the card, unpinned`)
  await hover(away)
  const gone = await s.page.waitForFunction(() => document.querySelector('.mo [data-host="sheet"]').hidden, null, { timeout: 3000 }).then(() => true, () => false)
  s.ok(gone, `${tag}: the preview leaves after the pointer does`)
  // design r2: a press on the previewed name pins the same card in place: no second entrance, no second combine
  await hover(p)
  await s.page.waitForFunction(() => window.__mo.shape().combineDone, null, { timeout: 15000 }).catch(() => {})
  const t0 = await s.eval(() => document.querySelector('.mo .mo-card3d').dataset.t0)
  await s.eval(() => {
    const el = document.querySelector('.mo [data-cue="name:sigma2s"]')
    el.addEventListener('click', () => {
      const st = window.__mo.store.getState()
      window.__mo.store.set({ ...st, view: { ...st.view, shape: 'sigma2s' } })
    })
  })
  await s.press('.mo [data-cue="name:sigma2s"]', { after: 300 })
  const pinned = await s.eval(() => ({ pinned: !!document.querySelector('.mo .mo-card3d[data-pinned]'), t0: document.querySelector('.mo .mo-card3d').dataset.t0, close: !!document.querySelector('.mo [data-act="shape-close"]') }))
  s.ok(pinned.pinned && pinned.close && pinned.t0 === t0, `${tag}: the previewed card is pinned in place, its combine not replayed (${JSON.stringify(pinned)}, was ${t0})`)
  await s.press('.mo [data-act="shape-close"]')
}

/** 844 x 340 (design r2): the card lies on its side, 12 px inside the window, its line whole or under a More cue. */
async function shapeLandscape(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  for (const level of ['pi2p', 'sigma2s-star', 'sigma2p-star']) {
    await openShape(s, level)
    s.ok(await combined(s, level), `${tag}: ${level} opens`)
    const r = await s.eval(() => {
      const host = document.querySelector('.mo [data-host="sheet"]')
      const b = host.getBoundingClientRect()
      const line = document.querySelector('.mo .mo-card3d-line')
      const more = document.querySelector('.mo .mo-card3d-more')
      return { wide: host.classList.contains('is-wide'), left: b.left, right: b.right, top: b.top, bottom: b.bottom, vw: innerWidth, vh: innerHeight, over: line.scrollHeight - line.clientHeight, more: !!more && getComputedStyle(more).display !== 'none' }
    })
    s.ok(r.wide && r.right <= r.vw - 12 + 0.5 && r.bottom <= r.vh - 12 + 0.5 && r.left >= 12 - 0.5, `${tag}: ${level} the card lies on its side 12 px inside the window (${JSON.stringify(r)})`)
    s.ok(r.over <= 1 || r.more, `${tag}: ${level} the line is whole, or a More cue shows (${r.over} px over, More ${r.more})`)
    const st = await shapeCardState(s)
    s.ok(st.tagsInStage, `${tag}: ${level} the tags lie inside the stage`)
    await landscapeRows(s, `${tag}: ${level}`, level)
    await litRowRow(s, `${tag}: ${level}`, level)
    await cardOnBoardRow(s, `${tag}: ${level}`)
    // design B1 and B2 on the 130 px canvas: the AO row's lobes 6 px across, and no two of the canvas's marks overlapping
    // (glyph and halo) at its last frame, nor the poster's, nor one on a node plane
    const ends = await s.eval(() => (document.querySelector('.mo .mo-card3d-stage')?.dataset.endMarks ?? '').split(' ').filter(Boolean).map((t) => t.split(',').map(Number)))
    const halo = (g) => Math.min(3, Math.max(2, 0.2 * g))
    const apart = ends.every((a, i) => ends.slice(i + 1).every((b) => {
      const d = a[2] / 2 + halo(a[2]) + b[2] / 2 + halo(b[2])
      return Math.abs(a[0] - b[0]) >= d - 0.5 || Math.abs(a[1] - b[1]) >= d - 0.5
    }))
    s.ok(ends.length > 0 && apart && st.aoLobesOk && st.marksApart && st.marksOffNode, `${tag}: ${level} every AO lobe 6 px across, no two marks overlapping on the canvas or the poster, none on a node plane (design B1, B2; canvas marks apart ${apart} ${JSON.stringify(ends)}, AO lobes ${st.aoLobesOk}, poster marks apart ${st.marksApart}, off the node ${st.marksOffNode})`)
    await s.press('.mo [data-act="shape-close"]')
  }
}

/** M-3D-R D10, D11, D14 at 844 x 340: the card over the panel never covers the MO column, is as tall as its words (at
 *  least 200 px) and centered under the top bar, inflates from the level's name, and a line that scrolls is a named
 *  region the keyboard reaches and scrolls. */
async function landscapeRows(s, tag, level) {
  const r = await s.eval((level) => {
    const host = document.querySelector('.mo [data-host="sheet"]')
    const b = host.getBoundingClientRect()
    const rows = [...document.querySelectorAll('.mo [data-cue^="level:"]')].map((e) => e.getBoundingClientRect())
    const mo = rows.length ? { left: Math.min(...rows.map((x) => x.left)), right: Math.max(...rows.map((x) => x.right)), top: Math.min(...rows.map((x) => x.top)), bottom: Math.max(...rows.map((x) => x.bottom)) } : null
    const top = document.querySelector('.mo [data-region="top"]').getBoundingClientRect().bottom
    const label = document.querySelector(`.mo [data-cue="name:${level}"]`)?.getBoundingClientRect()
    const [ox, oy] = getComputedStyle(host).transformOrigin.split(' ').map(parseFloat)
    const line = document.querySelector('.mo .mo-card3d-line')
    const stage = document.querySelector('.mo .mo-card3d-stage').getBoundingClientRect()
    return { b: { left: b.left, right: b.right, top: b.top, bottom: b.bottom, h: b.height }, mo, top, vh: innerHeight, label: label ? { x: label.left + label.width / 2 - b.left, y: label.top + label.height / 2 - b.top } : null, origin: { x: ox, y: oy }, scrolls: line.scrollHeight - line.clientHeight > 1, tabindex: line.getAttribute('tabindex'), role: line.getAttribute('role'), labelled: line.getAttribute('aria-labelledby'), canvasW: stage.width }
  }, level)
  const hit = r.mo && r.b.left < r.mo.right && r.mo.left < r.b.right && r.b.top < r.mo.bottom && r.mo.top < r.b.bottom
  s.ok(r.mo && !hit, `${tag} the card never covers the MO column (card ${JSON.stringify(r.b)}, MO column ${JSON.stringify(r.mo)})`)
  const room = r.vh - 12 - (r.top + 12)
  s.ok(r.b.h >= Math.min(200, room) - 0.5 && Math.abs(r.b.top - (r.top + 12) - (r.vh - 12 - r.b.bottom)) <= 1 && r.canvasW >= 120 && r.canvasW <= 140, `${tag} the card is as tall as its words (200 px or more), centered under the top bar, with a 120 to 140 px canvas (${JSON.stringify({ ...r.b, top: r.top, canvasW: r.canvasW })})`)
  s.ok(r.label && Math.abs(r.origin.x - r.label.x) <= 2 && Math.abs(r.origin.y - r.label.y) <= 2, `${tag} the card inflates from the level's name (origin ${JSON.stringify(r.origin)}, name at ${JSON.stringify(r.label)})`)
  if (!r.scrolls) {
    s.ok(r.tabindex === null && r.role === null, `${tag} a line that fits is no stop in the tab order (${r.tabindex}, ${r.role})`)
    return
  }
  s.ok(r.tabindex === '0' && r.role === 'region' && r.labelled === 'mo-card3d-title', `${tag} a line that scrolls is a region named by the title, in the tab order (${r.tabindex}, ${r.role}, ${r.labelled})`)
  // the keyboard reaches it with Tab and scrolls it with the arrow key
  let on = false
  for (let i = 0; i < 16 && !on; i++) {
    await s.key('Tab')
    on = await s.eval(() => document.activeElement?.classList.contains('mo-card3d-line'))
  }
  const before = await s.eval(() => document.querySelector('.mo .mo-card3d-line').scrollTop)
  if (on) {
    await s.key('ArrowDown')
    await s.key('ArrowDown')
    await s.wait(400)
  }
  const after = await s.eval(() => document.querySelector('.mo .mo-card3d-line').scrollTop)
  s.ok(on && after > before, `${tag} Tab reaches the line and the arrow key scrolls it (focus ${on}, scrollTop ${before} -> ${after})`)
}

/** M-3D-R D7: Space with focus on the level's name (a real press on it opens the card and keeps focus there) finishes
 *  the running combine; a press on the canvas during a prediction's answer brings the words wordsAfterC later, not on
 *  the old timer. */
async function shapeSkip(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await s.wait(600)
  await openShape(s, 'pi2p')
  s.ok(await combined(s, 'pi2p'), `${tag}: warm-up open`)
  await s.press('.mo [data-act="shape-close"]', { after: 600 })
  await s.press('.mo [data-cue="name:sigma2s"]', { after: 0 })
  await s.page.waitForFunction(() => document.querySelector('.mo .mo-card3d.is-live') && document.querySelector('.mo .mo-card3d')?.dataset.level === 'sigma2s', null, { timeout: 5000 }).catch(() => {})
  const focus = await s.eval(() => document.activeElement?.dataset?.cue ?? document.activeElement?.tagName)
  const keyAt = await s.pageNow()
  await s.key(' ')
  // code m1: a skip while the canvas fades in over the start poster shows the finished MO at once, no fade between
  const opAfter = await s.eval(() => Number(getComputedStyle(document.querySelector('.mo .mo-card3d-canvas')).opacity))
  const doneAt = await s.page.waitForFunction(() => window.__mo.shape().combineDone && performance.now(), null, { timeout: 3000 }).then((h) => h.jsonValue(), () => null)
  s.ok(focus === 'name:sigma2s' && doneAt !== null && doneAt - keyAt < 400, `${tag}: Space with focus on the level's name finishes the combine (focus ${focus}, ${doneAt === null ? 'never' : Math.round(doneAt - keyAt) + ' ms'})`)
  s.ok(opAfter === 1, `${tag}: a skip during the fade-in cuts to the canvas, never two pictures in one frame (canvas opacity ${opAfter} right after the key)`)
  const still = await s.eval(() => window.__mo.store.getState().view.shape)
  s.ok(still === 'sigma2s', `${tag}: the card stays open after the skip (${still})`)
  // D13: the open is said through the live region, in spoken orbital names
  const said = await s.page.waitForFunction(() => document.querySelector('.mo .mo-live')?.textContent || false, null, { timeout: 2000 }).then((h) => h.jsonValue(), () => '')
  s.ok(/sigma 2s/.test(said) && !/σ/.test(said), `${tag}: the open card is said to screen readers ("${said}")`)
  // code m4: closing with focus in the card puts focus back on the level's name
  await s.press('.mo [data-act="shape-close"]', { after: 600 })
  const back = await s.eval(() => document.activeElement?.dataset?.cue ?? document.activeElement?.tagName)
  s.ok(back === 'name:sigma2s', `${tag}: the close button gives focus back to the level's name (${back})`)
  // a prediction's answer, then a press on the canvas 150 ms in: the kind arrives about 120 ms later
  await openShape(s, 'sigma2s-star', { masked: ['labels'] })
  await s.page.waitForFunction(() => document.querySelector('.mo .mo-card3d.is-live'), null, { timeout: 15000 }).catch(() => {})
  await s.eval(() => window.__mo.store.set({ ...window.__mo.store.getState(), masked: [] }))
  await s.wait(150)
  const c = await s.centerOf('.mo .mo-card3d-stage')
  const pressAt = await s.pageNow()
  await s.tapAt(c, '.mo .mo-card3d-stage', { after: 0 })
  const wordsAt = await s.page.waitForFunction(() => /antibonding/.test(document.querySelector('.mo .mo-card3d').innerText) && performance.now(), null, { timeout: 4000 }).then((h) => h.jsonValue(), () => null)
  s.ok(wordsAt !== null && wordsAt - pressAt < 450, `${tag}: after a skip the words arrive with the end frame, not on the old timer (${wordsAt === null ? 'never' : Math.round(wordsAt - pressAt) + ' ms after the press'})`)
  await s.press('.mo [data-act="shape-close"]')
}

/** M-3D-R D12 on the short phones: the diagram's move up for σ2s, π2p and σ*2p, logged; never past about 63 px while
 *  the sheet grows past 330 for its line, and never so far that the highest row goes under the top bar; a redraw
 *  halfway through the move lands on the same shift as a fresh open. */
async function shapeShift(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await s.wait(600)
  const shifts = {}
  for (const level of ['sigma2s', 'pi2p', 'sigma2p-star']) {
    await openShape(s, level)
    s.ok(await combined(s, level), `${tag}: ${level} opens`)
    await s.wait(400)
    const r = await s.eval(() => {
      const host = document.querySelector('.mo [data-host="sheet"]').getBoundingClientRect()
      const top = document.querySelector('.mo [data-region="top"]').getBoundingClientRect().bottom
      const rows = [...document.querySelectorAll('.mo [data-cue^="level:"]')].map((e) => e.getBoundingClientRect().top)
      return { shift: Number(document.querySelector('.mo .mo-card3d').dataset.shift ?? 0), h: host.height, top, highest: Math.min(...rows) }
    })
    shifts[level] = r
    // lead ruling 3 (design M1): rows above the lit one may go under the top bar; the lit row stays in view
    await litRowRow(s, `${tag}: ${level}`, level)
    // (63: the floating top bar's height, re-measured for the MO rethink by check-mo R2's `top bar` rows; unchanged)
    s.ok(r.h <= 330 + 0.5 || r.shift <= 63 + 0.5, `${tag}: ${level} the sheet grows past 330 px only while the diagram moves 63 px or less (sheet ${r.h.toFixed(1)}, shift ${r.shift})`)
    await s.press('.mo [data-act="shape-close"]', { after: 600 })
  }
  console.log(`  ${tag}: diagram shift ${Object.entries(shifts).map(([k, v]) => `${k} ${v.shift} px (sheet ${Math.round(v.h)})`).join(', ')}`)
  // open σ2s, and 100 ms into its move open π2p: the shift is π2p's own
  await openShape(s, 'sigma2s')
  await s.wait(100)
  await openShape(s, 'pi2p')
  await combined(s, 'pi2p')
  await s.wait(400)
  const mid = await s.eval(() => Number(document.querySelector('.mo .mo-card3d').dataset.shift ?? 0))
  s.ok(Math.abs(mid - shifts.pi2p.shift) <= 1, `${tag}: a redraw halfway through the diagram's move lands on the fresh open's shift (${mid} against ${shifts.pi2p.shift})`)
  await s.press('.mo [data-act="shape-close"]')
}

/** The phone budget (§8.8, M-3D-R): frame times of the three.js loop during a combine and the drift after it, and the
 *  JS heap and the GPU objects before, with five levels opened, and after leaving. The software renderer is not a phone:
 *  logged run against run, with a loop that never runs faster than the display and a heap that comes back. */
async function shapePerf(s, tag) {
  // the heap after a full garbage collection, so the numbers compare (code m7)
  const heap = async () => {
    await s.cdp.send('HeapProfiler.collectGarbage').catch(() => {})
    return (await s.cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize').value / 1048576
  }
  await s.cdp.send('Performance.enable')
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await s.wait(600)
  const h0 = await heap()
  const rows = []
  for (const level of five()) {
    await openShape(s, level)
    const since = await s.pageNow()
    await combined(s, level)
    await s.wait(1500)
    const read = await s.eval((since) => window.__census.read(since), since)
    const ids = new Set(read.loops.filter((l) => l.tag === 'three').map((l) => l.id))
    const ts = []
    for (let i = 0; i < read.calls.length; i += 2) if (ids.has(read.calls[i + 1])) ts.push(read.calls[i])
    const gaps = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b)
    const q = (p) => gaps[Math.min(gaps.length - 1, Math.floor(p * gaps.length))] ?? 0
    // design m8: which step owns the long frame, the level's model build or its first render (shaders, textures)
    const cost = await s.eval(() => document.querySelector('.mo .mo-card3d-stage')?.dataset.cost ?? '')
    rows.push({ level, frames: ts.length, median: q(0.5), p95: q(0.95), max: gaps.at(-1) ?? 0, cost })
    await s.press('.mo [data-act="shape-close"]', { after: 500 })
  }
  const h1 = await heap()
  console.log(`  ${tag}: three.js frame gaps ms (median / p95 / max): ${rows.map((r) => `${r.level} ${r.median.toFixed(1)}/${r.p95.toFixed(1)}/${r.max.toFixed(1)} over ${r.frames}`).join('; ')}`)
  console.log(`  ${tag}: first frame per level, ms to build the model, ms for its first render (design m8): ${rows.map((r) => `${r.level} ${r.cost || 'none'}`).join('; ')}`)
  s.ok(rows.every((r) => r.frames > 10 && r.median >= 12), `${tag}: the 3D loop draws at the display's rate, never faster (${rows.map((r) => r.median.toFixed(1)).join(', ')} ms median)`)
  await s.press('.mo [data-act="back"]')
  await s.page.waitForFunction(() => !window.__mo, null, { timeout: 8000 }).catch(() => {})
  await s.eval(() => window.gc?.())
  await s.wait(500)
  const h2 = await heap()
  console.log(`  ${tag}: JS heap ${h0.toFixed(1)} MB at mount, ${h1.toFixed(1)} MB after five levels, ${h2.toFixed(1)} MB after leaving; WebGL ${JSON.stringify(await s.webgl())}`)
  s.ok(h1 - h0 < 20, `${tag}: five levels cost under 20 MB of JS heap (${(h1 - h0).toFixed(1)} MB)`)
  // code m7: the cards' memory comes back on leaving. The heap after leaving also holds the page the student lands on,
  // so it is logged only; the assert counts what the cards made: every canvas (the WebGL one and each sign texture's)
  // still alive but cut off from the page, after a full garbage collection (Runtime.queryObjects collects first)
  const proto = await s.cdp.send('Runtime.evaluate', { expression: 'HTMLCanvasElement.prototype' })
  const all = await s.cdp.send('Runtime.queryObjects', { prototypeObjectId: proto.result.objectId })
  const loose = await s.cdp.send('Runtime.callFunctionOn', { objectId: all.objects.objectId, functionDeclaration: 'function () { return this.filter((c) => !c.isConnected).length }', returnByValue: true })
  s.ok(loose.result.value === 0, `${tag}: after leaving the route no card canvas is left alive off the page (${loose.result.value} detached canvases; heap ${h1.toFixed(1)} MB with five levels, ${h2.toFixed(1)} MB after leaving)`)
}

/** getContext stubbed to null: the poster is the picture, Play again is gone, nothing breaks, nothing asks twice. */
async function shapeNoGl(size) {
  const s = await launch({ size, census: true })
  const tag = `${size} no-webgl 3d`
  try {
    await s.page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      window.__glAsks = 0
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        if (/webgl/i.test(String(type))) {
          window.__glAsks++
          return null
        }
        return get.call(this, type, ...rest)
      }
    })
    await s.goto('/mo?fx=full&mo3d=on')
    await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
    await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
    await openShape(s, 'pi2p-star')
    s.ok(await combined(s, 'pi2p-star'), `${tag}: nothing to wait on: combineDone with no WebGL`)
    const st = await shapeCardState(s)
    s.ok(st.variant === 'end' && st.posterLobes === 4 && !st.again && st.aoMarks === 4, `${tag}: the finished poster, the AO row with its marks, no Play again (${JSON.stringify(st)})`)
    s.ok(st.tags === 2 && !st.tagOnMark && st.tagsInStage, `${tag}: the element tags lie inside the stage, and tags and dots never cover a mark (${JSON.stringify(st)})`)
    s.ok((await shapeOf(s)).contexts === 0, `${tag}: no context`)
    await s.press('.mo [data-act="shape-close"]')
    await openShape(s, 'sigma2p')
    await combined(s, 'sigma2p')
    const asks = await s.eval(() => window.__glAsks)
    s.ok(asks === 1, `${tag}: WebGL is asked for once, and a second open does not ask again (${asks} asks)`)
    await s.press('.mo [data-act="shape-close"]')
    await predictRows(s, tag, { gl: false })
    await s.press('.mo [data-act="shape-close"]')
  } catch (e) {
    s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
  }
  // three.js logs its own "Error creating WebGL context" here, which is the case under test
  s.errors = s.errors.filter((e) => !/WebGL context/i.test(e))
  return s
}

/** Still (reduced motion): the finished MO at once, the AO row drawn, no animation, one frame, no loop. */
async function shapeStill(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await openShape(s, 'sigma2s-star')
  s.ok(await combined(s, 'sigma2s-star', 8000), `${tag}: the end frame at once`)
  await s.wait(1000)
  const at = await s.pageNow()
  await s.wait(800)
  const anims = await s.eval(() => document.getAnimations().map((a) => a.animationName ?? a.transitionProperty ?? a.constructor.name))
  const census = await s.raf(at)
  s.ok(anims.length === 0, `${tag}: getAnimations() empty with the card open (${anims.join(', ')})`)
  s.ok(census.loops.length === 0, `${tag}: no running loop with the card open (${census.loops.map((l) => l.tag).join(', ')})`)
  const st = await shapeCardState(s)
  const name = await s.eval(() => document.querySelector('.mo .mo-card3d-aos')?.innerText ?? '')
  s.ok(st.aoMarks === 2 && /2s \+ 2s/.test(name), `${tag}: the two AOs drawn small with their marks above the model, "2s + 2s" (${st.aoMarks}, "${name}")`)
  s.ok(!st.again, `${tag}: no Play again in Still`)
  s.ok(st.tagsInStage && st.tags === 2, `${tag}: both element tags lie whole inside the stage in Still (design r2)`)
  // Still has no Play at all (nothing plays there, so no button may sit idle)
  await predictRows(s, tag, { gl: true, play: 'gone' })
  await s.eval(() => window.__mo.store.set({ ...window.__mo.store.getState(), masked: [] }))
  await s.page.waitForFunction(() => /antibonding/.test(document.querySelector('.mo .mo-card3d')?.innerText ?? ''), null, { timeout: 4000 }).catch(() => {})
  await s.wait(300)
  const ans = await shapeCardState(s)
  s.ok(ans.lineOk && ans.moreOk, `${tag}: after the answer the line is whole, no More cue, or, under 600 px tall, under More on a sheet that cannot grow (land review 2; ${ans.lineFits}, ${ans.lineOk}, ${ans.moreOk})`)
  await s.press('.mo [data-act="shape-close"]', { after: 0 })
  const gone = await s.eval(() => document.querySelector('.mo [data-host="sheet"]').hidden)
  s.ok(gone, `${tag}: closes in one frame`)
}
async function shapeLite(s, tag) {
  await s.eval((b) => window.__mo.store.set({ ...window.__mo.store.getState(), ...b }), build())
  await openShape(s, 'sigma2s')
  s.ok(await combined(s, 'sigma2s'), `${tag}: the short combine plays`)
  const st = await shapeCardState(s)
  s.ok(st.aoMarks === 2, `${tag}: the AO row with its marks`)
  await s.wait(300)
  const at = await s.pageNow()
  await s.wait(3000)
  const census = await s.raf(at)
  s.ok(!census.loops.some((l) => l.tag === 'three'), `${tag}: no slow turn and no drift: the loop stops after the combine (${census.loops.map((l) => l.tag).join(', ') || 'none'})`)
  s.ok(st.tagsInStage, `${tag}: the tags lie inside the stage`)
  // design r2: Lite's Play again plays the short version (1250 ms), never the full one
  await s.press('.mo [data-act="shape-again"]', { after: 0 })
  const doneAt = await s.page.waitForFunction(() => window.__mo.shape().combineDone && performance.now(), null, { timeout: 8000 }).then((h) => h.jsonValue(), () => null)
  const t0 = Number(await s.eval(() => document.querySelector('.mo .mo-card3d').dataset.t0))
  s.ok(doneAt !== null && doneAt - t0 >= 1200 && doneAt - t0 <= 1450, `${tag}: Play again in Lite plays the short 1250 ms (${Math.round((doneAt ?? 0) - t0)} ms)`)
  await s.press('.mo [data-act="shape-close"]')
  await predictRows(s, tag, { gl: true })
  await s.eval(() => window.__mo.store.set({ ...window.__mo.store.getState(), masked: [] }))
  await s.page.waitForFunction(() => /antibonding/.test(document.querySelector('.mo .mo-card3d')?.innerText ?? ''), null, { timeout: 4000 }).catch(() => {})
  await s.wait(300)
  const ans = await shapeCardState(s)
  s.ok(ans.lineOk && ans.moreOk, `${tag}: after the answer the line is whole, no More cue, or, under 600 px tall, under More on a sheet that cannot grow (land review 2; ${ans.lineFits}, ${ans.lineOk}, ${ans.moreOk})`)
  await s.press('.mo [data-act="shape-close"]')
}

async function shape3d(which, tiers) {
  const sizes = which === 'phone' ? [SIZES.phone] : [SIZES.desktop]
  console.log(`check-mo 3d ${which} against ${baseUrl()} (${sizes.join(', ')}; ${tiers.join(', ')})`)
  for (const size of sizes) {
    for (const [tier, body] of [['full', shapeFull], ['still', shapeStill], ['lite', shapeLite]].filter(([t]) => tiers.includes(t))) {
      const s = await shapeRun(size, tier, body)
      tally(s)
      await s.close()
    }
    // the rows below run in Full only, so a run that names other tiers leaves them out
    if (!tiers.includes('full')) continue
    const t = await shapeRun(size, 'full', shapeTimers, { clock: true })
    tally(t)
    await t.close()
    for (const body of [shapeCloseReduced, shapeColdChange, shapeNameState]) {
      const r2 = await shapeRun(size, 'full', body)
      tally(r2)
      await r2.close()
    }
    // ---- W6-D (3R4): on the 3D card and on the poster card students get
    for (const poster of [false, true]) {
      const r3 = await shapeRun(size, 'full', shapeCloseReducedMid, { poster })
      tally(r3)
      await r3.close()
    }
    // ---- end W6-D (3R4)
    if (which !== 'phone') {
      for (const body of [shapeHover, shapeClosingInput, shapeSkip]) {
        const h = await shapeRun(size, 'full', body)
        tally(h)
        await h.close()
      }
    }
    const s = await shapeNoGl(size)
    tally(s)
    await s.close()
  }
  if (which !== 'phone' && tiers.includes('full')) {
    const l = await shapeRun('844x340', 'full', shapeLandscape)
    tally(l)
    await l.close()
  }
  // M-3D-R: the short phones' diagram shift (D12), and the phone budget, in Full
  if (which === 'phone' && tiers.includes('full')) {
    for (const size of ['375x548', '320x568']) {
      const t = await shapeRun(size, 'full', shapeShift)
      tally(t)
      await t.close()
    }
    const p = await shapeRun(SIZES.phone, 'full', shapePerf)
    tally(p)
    await p.close()
  }
  // the poster card, the switch off (PM-2026-11-28-m3d): every tier, and 844 x 340 with the desktop run
  for (const size of which === 'phone' ? [SIZES.phone, '320x568'] : [SIZES.desktop, '844x340'])
    for (const tier of tiers) {
      const p = await shapeRun(size, tier, shapePosterCard, { poster: true })
      tally(p)
      await p.close()
    }
  console.log(`\ncheck-mo 3d ${which}: ${passed} passed, ${failed.length} failed`)
  if (failed.length) console.log(failed.map((f) => ` - ${f}`).join('\n'))
  return failed.length ? 1 : 0
}
// ---- end M-3D

// ---------------------------------------------------------------------------------------------
// M-FOUND (W4b): `found`, the foundations screens of L0 to L3 and L6 (foundations.md §9), and `found-motion`, T-SHOT and
// T-LEAK for H1 and H2 (waves and atoms still and the sum masked during both predictions), H3 and H4 beats, and the
// Still pass. Setup goes through __mo.store (an entry and its phase; the screen opens itself), every answer is a real
// press, drag or key after a hit test (D-0013).
//   MB_URL=http://localhost:5233 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs found [sizes] [tiers]
//   MB_URL=http://localhost:5233 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs found-motion [sizes]

/** Puts an entry of a foundations lesson on screen in a phase; the part opens its screen. */
async function entryAt(s, { lesson, set = 'main', entry, phase, setup = '', solved = [] }) {
  await s.eval(({ lesson, set, entry, phase, setup, solved }) => {
    const st = window.__mo.store
    const g = st.getState()
    st.set({ ...g, mode: 'lessons', lesson, set, entry, species: entry.includes(':') ? null : entry, member: null, screen: null, step: null, move: 0, answers: {}, lastWrong: {}, predictions: {}, masked: [], atom: null, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 }, draft: setup ? { setup: { kind: 'choice', value: setup } } : {}, solved, ladder: { ...g.ladder, [set]: { phase, streak: { count: 0, on: [] }, coverage: [], known: false } }, queue: [] })
  }, { lesson, set, entry, phase, setup, solved })
  await s.wait(500)
}
const fstate = (s) => s.eval(() => {
  const x = window.__mo.store.getState()
  return { screen: x.screen, entry: x.entry, step: x.step, answers: x.answers, masked: x.masked, atom: x.atom, board: x.board, predictions: x.predictions, solved: x.solved, move: x.move }
})
const panelText = (s) => s.eval(() => document.querySelector('.mo [data-region="panel"]')?.textContent ?? '')
const screenText = (s) => s.eval(() => document.querySelector('.mo [data-host="screen"]')?.textContent ?? '')
/** Waits until the director's shot is done (or `ms` pass). */
async function shotDone(s, ms = 4000) {
  for (let t = 0; t < ms; t += 100) {
    const st = await s.eval(() => window.__mo.shot())
    if (st?.done && !(await s.eval(() => window.__mo.motion.busy))) return st
    await s.wait(100)
  }
  return s.eval(() => window.__mo.shot())
}
const pressNext = (s) => s.press('.mo [data-region="panel"] [data-fact="next"]', { after: 450 })

/** How many pixels in a clip of the page are dark ink (luminance under 140), read from a real screenshot. */
async function inkAt(s, clip) {
  const b64 = (await s.page.screenshot({ clip })).toString('base64')
  return s.eval(async (b64) => {
    const img = new Image()
    img.src = `data:image/png;base64,${b64}`
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const g = c.getContext('2d')
    g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height).data
    let n = 0
    for (let i = 0; i < d.length; i += 4) if (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] < 140) n++
    return n
  }, b64)
}

/** PM-2026-11-28 C2: every sign glyph on the board, with whether it is drawn above every density shape at its center. */
const glyphsOnTop = (s) => s.eval(() => {
  // the glyphs and the density take no presses, so hit testing skips them: they are made hit-testable for this read only
  const parts = [...document.querySelectorAll('.mo [data-host="screen"] .mo-fsign, .mo [data-host="screen"] .mo-fsign *, .mo [data-host="screen"] .mo-fdens')]
  const keep = parts.map((e) => e.style.pointerEvents)
  for (const e of parts) e.style.pointerEvents = 'auto'
  const out = [...document.querySelectorAll('.mo [data-host="screen"] .mo-fsign')].map((g) => {
    const r = g.getBoundingClientRect()
    const stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    const gi = stack.findIndex((e) => e === g || g.contains(e))
    const di = stack.findIndex((e) => e.classList?.contains('mo-fdens'))
    return { ok: gi >= 0 && (di < 0 || gi < di), gi, di }
  })
  parts.forEach((e, i) => { e.style.pointerEvents = keep[i] })
  return out
})
/** PM-2026-11-28 C5: the F1-4 own-atoms label clear of the sum's box within ±15% of the width around the midpoint. */
const ownLabelClear = (s) => s.eval(() => {
  const lab = document.querySelector('.mo .mo-fown')?.getBoundingClientRect()
  const sum = document.querySelector('.mo .mo-fprof-sum path')?.getBoundingClientRect()
  const ax = document.querySelector('.mo .mo-fprof')?.getBoundingClientRect()
  if (!lab || !sum || !ax) return { ok: false, why: 'missing' }
  const mid = ax.left + ax.width / 2
  const box = { left: mid - 0.15 * ax.width, right: mid + 0.15 * ax.width, top: sum.top, bottom: ax.top + ax.height / 2 }
  const hit = lab.left < box.right && box.left < lab.right && lab.top < box.bottom && box.top < lab.bottom
  return { ok: !hit, lab: [Math.round(lab.left), Math.round(lab.top), Math.round(lab.right), Math.round(lab.bottom)], box: [Math.round(box.left), Math.round(box.top), Math.round(box.right), Math.round(box.bottom)] }
})

/** fix24: a phone's panel shows the open question whole and never a cut lesson title, on opening and after an answer; a
 *  desktop's board has its pieces in its middle, drawn large, and does not scroll. */
async function foundRest(s, tag) {
  const wide = await s.eval(() => window.innerWidth > 880)
  const open = async (lesson, entry, phase, set = 'main', setup = '') => {
    await entryAt(s, { lesson, set, entry, phase, setup })
    await s.wait(700)
  }
  if (!wide) {
    const panel = () => s.eval(() => {
      const sc = document.querySelector('.mo [data-region="panel"] .mo-scroll')
      const q = sc.getBoundingClientRect()
      const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round((r.top - q.top) * 10) / 10, Math.round((r.bottom - q.top) * 10) / 10] }
      const H = Math.min(window.innerHeight, q.bottom) - q.top
      const title = box(sc.querySelector('.mo-fhead-row'))
      const ask = box([...sc.querySelectorAll('.mo-fprompt')].pop())
      const btn = box([...sc.querySelectorAll('[data-fact="next"], [data-fact="check"], .mo-fchoice')].pop())
      return { H: Math.round(H), title, ask, btn, titleOk: !!title && ((title[0] >= -0.5 && title[1] <= H + 0.5) || title[1] <= 0.5), askOk: !ask || (ask[0] >= -0.5 && ask[1] <= H + 0.5), btnOk: !!btn && btn[1] <= H + 0.5 }
    })
    for (const [name, ...o] of [['L0 boxes', 'L0', 'item:boxes-O', 'independent', 'boxes'], ['F1-1', 'L1', 'item:F1-1', 'worked'], ['F1-4', 'L1', 'item:F1-4', 'faded'], ['F2-6', 'L4', 'item:F2-6', 'worked'], ['L6 pair', 'L6', 'item:p-pair', 'independent']]) {
      await open(...o)
      const p = await panel()
      s.ok(p.askOk && !!p.ask && p.titleOk, `${tag}: ${name} opens with its question whole and its lesson title whole or out of view (${JSON.stringify(p)})`)
      if (tag.startsWith('390x664')) s.ok(p.btnOk, `${tag}: ${name}: its last button is in view as it opens (${JSON.stringify(p.btn)} of ${p.H})`)
    }
    // at rest after a right answer and its moment (F1-5's two lines and Next outgrow the panel)
    await open('L1', 'item:F1-5', 'faded')
    await s.press('.mo [data-fact="flip"]', { after: 500 })
    await s.press('.mo [data-axis="halfway"]', { after: 200 })
    await shotDone(s)
    await s.page.waitForSelector('.mo [data-region="panel"] [data-fact="next"]', { timeout: 15000 })
    await s.wait(900)
    const p = await panel()
    s.ok(p.titleOk && p.btnOk, `${tag}: F1-5 rests after its answer with the lesson title whole or out of view, and Next in view (${JSON.stringify(p)})`)
    return
  }
  // [screen, its pieces, the least share of the board's width or height they take, setup]
  for (const [name, pieces, side, least, ...o] of [
    ['F0-4', '.mo-fbig .mb-ball, .mo-fname', 'h', 0.3, 'L0', 'item:valence-He', 'independent', 'valence'],
    ['F0-3', '.mo-ftile', 'w', 0.7, 'L0', 'item:shapes-F0-3', 'faded', 'shapes', 's,p,two-s'],
    ['F1-1', '.mo-fwell', 'h', 0.65, 'L1', 'item:F1-1', 'worked'],
    ['F1-4', '.mo-forb, .mo-fprof', 'h', 0.6, 'L1', 'item:F1-4', 'faded'],
    ['F2-1', '.mo-f2, .mo-fpvslot', 'h', 0.55, 'L2', 'h2', 'worked'],
    ['F1-P1', '.mo-fp', 'w', 0.65, 'L6', 'item:F1-P1', 'worked'],
    ['F1-P2', '.mo-fp', 'h', 0.3, 'L6', 'item:F1-P2', 'worked'],
    ['L6 count', '.mo-fporb', 'h', 0.38, 'L6', 'item:p-count-atom', 'independent'],
  ]) {
    await open(...o)
    const b = await s.eval((sel) => {
      const host = document.querySelector('.mo [data-host="screen"]')
      const f = host.getBoundingClientRect()
      const rs = [...host.querySelectorAll(sel)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0)
      const u = { l: Math.min(...rs.map((r) => r.left)), t: Math.min(...rs.map((r) => r.top)), r: Math.max(...rs.map((r) => r.right)), b: Math.max(...rs.map((r) => r.bottom)) }
      const r2 = (x) => Math.round(x * 100) / 100
      return { n: rs.length, w: r2((u.r - u.l) / f.width), h: r2((u.b - u.t) / f.height), dx: r2(((u.l + u.r) / 2 - f.left - f.width / 2) / f.width), dy: r2(((u.t + u.b) / 2 - f.top - f.height / 2) / f.height), scrolls: host.scrollHeight > host.clientHeight + 1, in: u.l >= f.left + 13.5 && u.r <= f.right - 13.5 && u.t >= f.top + 13.5 && u.b <= f.bottom - 13.5 }
    }, pieces.split(', ').map((x) => `.mo-fhost ${x}`).join(', '))
    s.ok(b.n > 0 && Math.abs(b.dx) <= 0.05 && Math.abs(b.dy) <= 0.08 && b[side] >= least && b.in && !b.scrolls, `${tag}: ${name}: the pieces stand in the board's middle and fill ${Math.round(least * 100)}% of its ${side === 'w' ? 'width' : 'height'} or more (${JSON.stringify(b)})`)
  }
}

async function* found(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, '390x664', '375x548']
  const tiersFor = (size) => (args[1] ? tiersOf(args[1]) : size === '375x548' ? ['full'] : tiersOf())
  console.log(`check-mo found (M-FOUND, L0 to L3 and L6) against ${baseUrl()}`)
  for (const size of sizes)
    for (const tier of tiersFor(size)) {
      const s = await launch({ size, reducedMotion: tier === 'still', census: true })
      const tag = `${size} ${tier}`
      try {
        await s.goto(`/mo?fx=${tier}`)
        await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
        const noScroll = async (where) => s.ok(await s.eval(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${tag}: ${where}: no sideways scroll`)

        // ---- F0-0: five worked presses, then the prediction with no equal-energy line, then the reveal
        await entryAt(s, { lesson: 'L0', set: 'boxes', entry: 'item:boxes-C', phase: 'worked' })
        s.ok((await fstate(s)).screen === 'F0-0', `${tag}: F0-0 opens`)
        // the board's frame is 10 px wide on a foundations screen (mo.css, the 3D look, D-0055): the ready check's boxes with
        // their raised edge, the atom and the tray keep 4 px from its inner edge (the lead's review of fix21, 2026-12-24)
        const clear = await s.eval(() => {
          const b = document.querySelector('.mo [data-host="screen"]').getBoundingClientRect()
          const gaps = [...document.querySelectorAll('.mo .mo-fl0 :is(.mo-fbox, .mb-ball, .mo-ftray, .mo-fsub)')].map((e) => {
            const r = e.getBoundingClientRect()
            const ring = Math.max(0, ...[...getComputedStyle(e).boxShadow.matchAll(/px 0px (-?[\d.]+)px(?! inset)/g)].map((m) => Number(m[1])))
            return { piece: e.className.split(' ')[0], gap: Math.min(r.top - b.top, r.left - b.left, b.right - r.right, b.bottom - r.bottom) - ring - 10 }
          })
          return { n: gaps.length, least: gaps.sort((x, y) => x.gap - y.gap)[0] }
        })
        s.ok(clear.n >= 10 && clear.least.gap >= 4, `${tag}: F0-0: every box, the atom and the tray stand 4 px or more inside the board's frame (${clear.least?.piece} ${clear.least?.gap.toFixed(1)}, ${clear.n} pieces)`)
        for (let i = 0; i < 5; i++) await pressNext(s)
        let st = await fstate(s)
        s.ok(st.move === 5 && st.atom.fill['2p-x'].length === 1, `${tag}: F0-0: five presses place carbon's first five electrons`)
        s.ok(!/equal in energy/.test(await panelText(s)) && (await s.eval(() => document.querySelector('.mo .mo-fconfig')?.textContent?.trim())) === '1s2 2s2 2p1', `${tag}: F0-0: while the prediction is open no line says "equal in energy" and the configuration stays at 2p one`)
        s.ok((await s.eval(() => window.__mo.cue())) === 'atomboxes', `${tag}: F0-0: the cue is the three 2p boxes`)
        await s.press('.mo [data-box="1s"]', { after: 300 })
        s.ok(!(await fstate(s)).answers['screen:F0-0:pick'], `${tag}: F0-0: a tap on the full 1s box counts nothing`)
        await s.press('.mo [data-box="2p-z"]', { after: 900 })
        st = await fstate(s)
        s.ok(st.answers['screen:F0-0:pick']?.right && st.atom.fill['2p-z'].length === 1, `${tag}: F0-0: the sixth electron goes in the tapped empty 2p box`)
        s.ok(/equal in energy/.test(await panelText(s)), `${tag}: F0-0: the reveal line arrives`)
        await noScroll('F0-0')

        // ---- F0-1i: oxygen by real taps and one real drag; the early pair card; then right
        await entryAt(s, { lesson: 'L0', set: 'boxes', entry: 'item:boxes-O', phase: 'independent' })
        s.ok((await fstate(s)).screen === 'F0-1i', `${tag}: F0-1i opens on oxygen`)
        const tray = await s.aim('.mo [data-cue="tray"]')
        const box1s = await s.aim('.mo [data-box="1s"]')
        await s.drag(tray, { x: box1s.x, y: box1s.y + (s.touch ? 40 : 0) }, '.mo [data-cue="tray"]', { after: 400 })
        s.ok((await fstate(s)).atom.fill['1s'].length === 1, `${tag}: F0-1i: a drag from the tray puts an electron in 1s`)
        // a tap on the box half away from its arrow adds one (an arrow takes the remove press on its own half)
        const tapBox = async (b) => {
          const c = await s.aim(`.mo [data-box="${b}"]`)
          await s.tapAt({ x: c.x - 15, y: c.y + 14 }, `.mo [data-box="${b}"]`, { after: 120 })
        }
        for (const b of ['1s', '2s', '2s', '2p-x', '2p-x', '2p-y', '2p-y']) await tapBox(b)
        st = await fstate(s)
        s.ok(st.atom.tray === 0 && st.atom.fill['2p-z'].length === 0, `${tag}: F0-1i: taps fill the boxes, 8 placed`)
        await s.press('.mo [data-fact="check"]', { after: 700 })
        s.ok(/two pairs/.test(await panelText(s)), `${tag}: F0-1i: ↑↓ ↑↓ _ shows the "two pairs and one box empty" card`)
        const card = await s.eval(() => { const r = document.querySelector('.mo .mo-fcard')?.getBoundingClientRect(); return r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), h: window.innerHeight } : null })
        s.ok(!!card && card.top >= 0 && card.top < card.h - 40, `${tag}: F0-1i: the card comes into view in the panel (design r1) (${JSON.stringify(card)})`)
        await s.press('.mo [data-box="2p-y"] .mo-farrow:last-child', { after: 200 })
        await tapBox('2p-z')
        await s.press('.mo [data-fact="check"]', { after: 900 })
        s.ok((await fstate(s)).answers['item:boxes-O']?.right, `${tag}: F0-1i: the right boxes check right`)
        await noScroll('F0-1i')

        // ---- F0-4: helium given 8 opens W-MO-02's card
        await entryAt(s, { lesson: 'L0', set: 'valence', entry: 'item:valence-He', phase: 'independent' })
        for (let i = 0; i < 8; i++) await s.press('.mo [data-fact="plus"]', { after: 60 })
        await s.press('.mo [data-fact="check"]', { after: 600 })
        s.ok(/neon/.test(await panelText(s)), `${tag}: F0-4: helium 8 opens the card that names neon`)
        s.ok(!/Helium has 2/.test(await panelText(s)), `${tag}: F0-4: the first card does not give helium's count`)

        // ---- F0-3: the picture pick and the one-orbital pick
        await entryAt(s, { lesson: 'L0', set: 'shapes', entry: 'item:shapes-F0-3', phase: 'faded', setup: 's,p,two-s' })
        await s.press('.mo .mo-ftile[data-value="p"]', { after: 500 })
        await s.press('.mo [data-region="panel"] [data-value="1"]', { after: 1100 })
        s.ok(/One p orbital has two lobes/.test(await panelText(s)) && (await s.eval(() => !!document.querySelector('.mo .mo-fpill'))), `${tag}: F0-3: Q2's pill and reveal line`)

        // ---- F0-3i: names that say each picture's direction in screen order, never "1 of 3" for the same one; the line
        for (const setup of ['along:s,p,two-s:+', 'along:two-s,s,p:-']) {
          await entryAt(s, { lesson: 'L0', set: 'shapes', entry: 'item:shapes-F0-3i', phase: 'independent', setup })
          const names = await s.eval(() => [...document.querySelectorAll('.mo [data-p]')].map((e) => [e.dataset.p, e.getAttribute('aria-label')]))
          s.ok(names.every(([, l]) => /lobes pointing/.test(l) && !/\b[xyz]\b/.test(l)), `${tag}: F0-3i: each orbital's name says its direction and no axis letter (${JSON.stringify(names)})`)
          s.ok(names.find(([k]) => k === 'x')[1].includes(setup.startsWith('along:s') ? '2 of 3' : '3 of 3'), `${tag}: F0-3i: the numbers follow the shuffled order (${setup})`)
        }
        // a sampled strip of pixels halfway between the nuclei holds the line's ink (design r2: the element existed while
        // nothing painted)
        const mid = await s.eval(() => { const [l, r] = [...document.querySelectorAll('.mo .mo-fnuc')].map((e) => e.getBoundingClientRect()); return { x: (l.left + r.right) / 2 + 20, y: l.top + l.height / 2 } })
        const ink = await inkAt(s, { x: mid.x - 12, y: mid.y - 3, width: 24, height: 6 })
        s.ok(ink > 6, `${tag}: F0-3i: the line between the nuclei paints (${ink} ink pixels at ${Math.round(mid.x)},${Math.round(mid.y)})`)
        // a miss on an across item, then the item again: it opens with no ring and no verdict (code review 2)
        await entryAt(s, { lesson: 'L0', set: 'shapes', entry: 'item:shapes-F0-3i', phase: 'independent', setup: 'across:p,s,two-s:+' })
        // each orbital is pressed on its own lobe, away from the shared nucleus
        const px = await s.centerOf('.mo [data-p="x"]')
        // a press is judged by its angle around the nucleus (the three pictures overlap there)
        await s.tapAt({ x: px.x + 55, y: px.y + 4 }, '.mo .mo-fps', { after: 150 })
        await s.tapAt({ x: px.x - 4, y: px.y - 55 }, '.mo .mo-fps', { after: 900 })
        const took = (await fstate(s)).answers['item:shapes-F0-3i']?.answer?.targets ?? []
        s.ok(took.join() === 'x,y', `${tag}: F0-3i: presses on the right lobe and the top lobe take x and y (${took.join()})`)
        await s.eval(() => { const st = window.__mo.store; const g = st.getState(); st.set({ ...g, answers: {}, lastWrong: {}, draft: { setup: { kind: 'choice', value: 'across:s,p,two-s:+' } } }) })
        await s.wait(400)
        s.ok(await s.eval(() => !document.querySelector('.mo .mo-fporb.is-ringed, .mo .mo-fporb.is-right, .mo .mo-fporb.is-wrong') && !document.querySelector('.mo .mo-fcard')), `${tag}: F0-3i: the same item opened again carries no ring and no card`)

        // ---- F1-1: while the prediction is open waves are still and A + B masked (T-LEAK); then H1.add
        await entryAt(s, { lesson: 'L1', entry: 'item:F1-1', phase: 'worked' })
        const leak = await s.eval(() => ({ q: !!document.querySelector('.mo [data-masked="sum"]'), sum: !!document.querySelector('.mo .mo-fsum, .mo .mo-fsumsvg'), anim: document.querySelector('.mo .mo-frows').getAnimations({ subtree: true }).length, frozen: !!document.querySelector('.mo .mo-frows.is-frozen') }))
        s.ok(leak.q && !leak.sum && leak.anim === 0 && leak.frozen, `${tag}: F1-1 T-LEAK: A + B masked and no sum in the DOM, no animation on the rows (${JSON.stringify(leak)})`)
        const wells = await s.eval(() => [...document.querySelectorAll('.mo .mo-fwell')].map((e) => Math.round(e.getBoundingClientRect().width)))
        s.ok(wells.length === 3 && wells.every((w) => Math.abs(w - wells[0]) <= 1), `${tag}: F1-1: the masked A + B well is as wide as wave A's and wave B's (${wells.join(',')})`)
        await s.press('.mo [data-region="panel"] [data-value="taller"]', { after: 200 })
        const h1 = await shotDone(s)
        s.ok(h1?.name === 'H1.add' && h1.version === (tier === 'full' ? 'full' : 'end'), `${tag}: F1-1 plays H1.add ${tier === 'full' ? 'full' : 'end'} (${h1?.name} ${h1?.version})`)
        await s.wait(300)
        s.ok(/twice as tall/.test(await panelText(s)) && (await s.eval(() => !!document.querySelector('.mo .mo-fpill.is-right'))), `${tag}: F1-1: the pill takes its verdict and the reveal line stays`)
        const fit = await s.eval(() => { const w = document.querySelector('.mo [data-row="sum"]').getBoundingClientRect(); const p = document.querySelector('.mo .mo-fsum-line').getBoundingClientRect(); return { top: p.top - w.top, bottom: w.bottom - p.bottom } })
        s.ok(fit.top >= 0 && fit.bottom >= 0, `${tag}: F1-1: the sum (twice as tall) fits inside its well (${JSON.stringify(fit)})`)

        // ---- F1-2: drag wave B half a wave; the label; then the cancel pick
        await entryAt(s, { lesson: 'L1', entry: 'item:F1-2', phase: 'worked' })
        const wb = await s.aim('.mo [data-cue="wave:b"]')
        const lam = await s.eval(() => Math.max(120, Math.min(260, Math.max(280, Math.min(900, document.querySelector('.mo [data-host="screen"]').clientWidth - (window.innerWidth > 880 ? 64 : 32))) / 3)))
        await s.drag(wb, { x: wb.x + lam / 2, y: wb.y }, '.mo [data-cue="wave:b"]', { during: async () => s.ok(/peak to trough/.test(await screenText(s)), `${tag}: F1-2: the live label names peak to trough`) })
        st = await fstate(s)
        s.ok(!!st.answers['screen:F1-2:drag'], `${tag}: F1-2: wave B snaps to peak to trough`)
        s.ok(await s.eval(() => !!document.querySelector('.mo [data-masked="sum"]')), `${tag}: F1-2: A + B stays masked until the pick`)
        await s.press('.mo [data-region="panel"] [data-value="flat"]', { after: 200 })
        const c1 = await shotDone(s)
        s.ok(c1?.name === 'H1.cancel', `${tag}: F1-2 plays H1.cancel (${c1?.name})`)
        // PM check: the end frame draws A + B as a visible flat line across the well (the pill says "A flat line")
        await s.wait(500)
        const flat = await s.eval(() => {
          const well = document.querySelector('.mo [data-row="sum"]')?.getBoundingClientRect()
          const lines = [...document.querySelectorAll('.mo [data-row="sum"] .mo-fsumsvg line, .mo [data-row="sum"] .mo-fsumsvg path, .mo [data-row="sum"] .mo-fsumsvg rect')].filter((e) => ((e.getAttribute('stroke') ?? '') + (e.getAttribute('fill') ?? '')).length && e.getAttribute('stroke-dasharray') === null)
          const seen = lines.map((e) => { const r = e.getBoundingClientRect(); let o = 1; for (let x = e; x && x instanceof Element; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return { w: r.width, h: r.height, o } })
          return { well: well?.width ?? 0, seen: seen.some((x) => x.w >= 0.8 * (well?.width ?? 1) && x.h >= 1 && x.o > 0.5), all: seen.map((x) => [Math.round(x.w), Math.round(x.h * 10) / 10, x.o]) }
        })
        s.ok(flat.seen, `${tag}: F1-2 end: A + B is a visible flat line across the well (${JSON.stringify(flat)})`)

        // ---- F1-3: drag an atom to bond distance
        await entryAt(s, { lesson: 'L1', entry: 'item:F1-3', phase: 'worked' })
        const r = await s.aim('.mo [data-cue="atom:right"]')
        const l = await s.aim('.mo .mo-fface[data-side="left"]')
        await s.drag(r, { x: l.x + 10, y: r.y }, '.mo [data-cue="atom:right"]')
        s.ok(!!(await fstate(s)).answers['screen:F1-3:drag'], `${tag}: F1-3: the atoms reach bond distance`)

        // ---- F1-4's end frame (PM-2026-11-28 C2, C5): the sign glyphs above the density, the own-atoms label clear
        await entryAt(s, { lesson: 'L1', entry: 'item:F1-4', phase: 'faded' })
        await s.press('.mo [data-region="panel"] [data-value="bigger"]', { after: 200 })
        await shotDone(s)
        await s.wait(300)
        const g4 = await glyphsOnTop(s)
        s.ok(g4.length >= 2 && g4.every((g) => g.ok), `${tag}: F1-4 end: every sign glyph is drawn above the density (${JSON.stringify(g4)})`)
        const own = await ownLabelClear(s)
        s.ok(own.ok, `${tag}: F1-4 end: "the two atoms on their own" stays clear of the sum around the middle (${JSON.stringify(own)})`)

        // ---- F1-5: flip, then the halfway tap; H2.node
        await entryAt(s, { lesson: 'L1', entry: 'item:F1-5', phase: 'faded' })
        await s.press('.mo [data-fact="flip"]', { after: 500 })
        st = await fstate(s)
        s.ok(!!st.answers['screen:F1-5:flip'] && st.masked.includes('density'), `${tag}: F1-5: Flip the sign flips the right orbital, density masked`)
        s.ok(await s.eval(() => !document.querySelector('.mo .mo-fdens, .mo .mo-fnode, .mo .mo-fprof-sum')), `${tag}: F1-5 T-LEAK: no lobe, node or sum while the tap is open`)
        await s.press('.mo [data-axis="halfway"]', { after: 200 })
        const n1 = await shotDone(s)
        s.ok(n1?.name === 'H2.node' && n1.version === (tier === 'full' ? 'full' : tier === 'lite' ? 'short' : 'end'), `${tag}: F1-5 plays H2.node (${n1?.name} ${n1?.version})`)
        await s.wait(300)
        const g5 = await glyphsOnTop(s)
        s.ok(g5.length >= 2 && g5.every((g) => g.ok), `${tag}: F1-5 end: every sign glyph is drawn above the density (${JSON.stringify(g5)})`)

        // ---- F1-6: count, names, the label sort by real drags
        await entryAt(s, { lesson: 'L1', entry: 'item:F1-6', phase: 'faded' })
        // one mask over both picture places: two masks would count the answer (design r1, lead ruling)
        s.ok(await s.eval(() => document.querySelectorAll('.mo .mo-fpicture .mo-fq').length === 1 && !document.querySelector('.mo [data-zone="added"], .mo [data-zone="flipped"]')), `${tag}: F1-6 T-LEAK: one mask spans both pictures while the count is open`)
        s.ok(await s.eval(() => !document.querySelector('.mo .mo-farrows') && !/In phase|Out of phase/.test(document.querySelector('.mo [data-host="screen"]').textContent)), `${tag}: F1-6 T-LEAK: no "In phase" or "Out of phase" label while the count is open`)
        await s.press('.mo [data-region="panel"] [data-value="2"]', { after: 900 })
        await pressNext(s)
        if (s.touch) s.ok(await s.eval(() => !document.querySelector('.mo .mo-fpair') && [...document.querySelectorAll('.mo .mo-fpicture')].every((e) => { const r = e.getBoundingClientRect(); return r.bottom <= window.innerHeight && r.top >= 0 })), `${tag}: F1-6: part 3 folds the pair row away and both pictures stay in view`)
        for (const [lab, to] of [['bonding', 'added'], ['anti', 'flipped'], ['node', 'flipped'], ['density', 'added']]) {
          const from = await s.aim(`.mo .mo-fsortchip[data-label="${lab}"]`)
          const zone = await s.aim(`.mo [data-zone="${to}"]`)
          await s.drag(from, { x: zone.x, y: zone.y + (s.touch ? 40 : 0) }, `.mo .mo-fsortchip[data-label="${lab}"]`, { after: 500 })
        }
        s.ok((await fstate(s)).answers['screen:F1-6:sort']?.right, `${tag}: F1-6: four labels dragged to their orbitals`)

        // ---- F1-I antibonding: Q2 asked with no lobe, oval, sum or node in the DOM
        await entryAt(s, { lesson: 'L1', entry: 'item:F1-I', phase: 'independent', setup: 'anti-r' })
        await s.press('.mo [data-region="panel"] [data-value="antibonding"]', { after: 700 })
        s.ok(await s.eval(() => !document.querySelector('.mo .mo-fdens, .mo .mo-fnode')) && (await s.eval(() => !!document.querySelector('.mo [data-axis="halfway"]'))), `${tag}: F1-I T-LEAK: Q2 open with no lobe, oval or node line`)
        await s.press('.mo [data-axis="halfway"]', { after: 200 })
        const i1 = await shotDone(s)
        s.ok(i1?.name === 'H2.node' && i1.version === (tier === 'still' ? 'end' : 'short'), `${tag}: F1-I: H2.node short after the tap (${i1?.name} ${i1?.version})`)
        // the same item again (a one-item pool): no pill, no card and no reveal line carried over (code review 2)
        await s.wait(600)
        await s.eval(() => { const st = window.__mo.store; const g = st.getState(); st.set({ ...g, answers: {}, lastWrong: {}, masked: ['sum', 'density', 'labels'], draft: { setup: { kind: 'choice', value: 'anti-l' } } }) })
        await s.wait(400)
        s.ok(await s.eval(() => !document.querySelector('.mo .mo-fpill, .mo .mo-fcard, .mo .mo-freveal') && !!document.querySelector('.mo [data-region="panel"] .mo-fchoice')), `${tag}: F1-I: the same item opened again starts clean, its choices open`)

        // ---- F2-1: σ1s by drag to below, σ*1s by keys
        await entryAt(s, { lesson: 'L2', entry: 'h2', phase: 'worked' })
        await s.wait(700)
        const boxes = await s.eval(() => [...document.querySelectorAll('.mo [data-height]')].map((e) => e.getBoundingClientRect()).sort((a, b) => a.top - b.top).map((r) => [r.top, r.bottom]))
        s.ok(boxes.every((b, i) => i === 0 || b[0] >= boxes[i - 1][1] - 0.5), `${tag}: F2-1: the three snap heights do not overlap (${JSON.stringify(boxes.map((b) => b.map(Math.round)))})`)
        const w1 = await s.aim('.mo .mo-fwait')
        const below = await s.centerOf('.mo [data-height="below"]')
        await s.drag(w1, { x: below.x, y: below.y + (s.touch ? 40 : 0) }, '.mo .mo-fwait', { after: 800 })
        s.ok((await fstate(s)).answers['screen:F2-1:s']?.right, `${tag}: F2-1: σ1s dragged below the 1s levels`)
        await s.press('.mo .mo-fwait', { after: 100 })
        await s.key('ArrowUp')
        await s.key('ArrowUp')
        await s.key('Enter')
        await s.wait(700)
        s.ok((await fstate(s)).answers['screen:F2-1:ss']?.right, `${tag}: F2-1: σ*1s placed above with the arrow keys and Enter`)
        await pressNext(s)
        // F2-2 Q1: σ*1s
        await s.press('.mo [data-orb="sigma1s-star"]', { after: 700 })
        s.ok((await fstate(s)).answers['screen:F2-2:q1']?.right, `${tag}: F2-2: a tap on σ*1s answers Q1`)
        await noScroll('F2-2')

        // ---- F2-L: no electron while the count is open; then the labels by drag
        await entryAt(s, { lesson: 'L2', entry: 'he2', phase: 'faded' })
        s.ok(await s.eval(() => !document.querySelector('.mo [data-host="screen"] .mo-fe')), `${tag}: F2-L T-LEAK: no electron on the board while the count is open`)
        for (let i = 0; i < 4; i++) await s.press('.mo [data-fact="plus"]', { after: 60 })
        await s.press('.mo [data-fact="check"]', { after: 1000 })
        s.ok(await s.eval(() => document.querySelectorAll('.mo [data-host="screen"] .mo-fe').length === 4), `${tag}: F2-L: the right count lands two arrows on each 1s line`)
        // PM C1: F2-L's σ1s label and arrow heights, the size F2-6's diagrams may not go under
        const f2lSize = await s.eval(() => ({ arrow: document.querySelector('.mo [data-host="screen"] .mo-fe')?.getBoundingClientRect().height ?? 0 }))
        s.ok(await s.eval(() => !document.querySelector('.mo [data-host="screen"] .mo-label') && !document.querySelector('.mo [data-host="screen"] [data-slot][aria-label]')), `${tag}: F2-L T-LEAK: no σ1s or σ*1s name on the diagram while the labels part is open (code review 1)`)
        for (const [lab, to] of [['s', 'low'], ['ss', 'high']]) {
          const from = await s.aim(`.mo .mo-fsortchip[data-label="${lab}"]`)
          const zone = await s.aim(`.mo [data-zone="${to}"]`)
          await s.drag(from, { x: zone.x, y: zone.y + (s.touch ? 40 : 0) }, `.mo .mo-fsortchip[data-label="${lab}"]`, { after: 500 })
        }
        s.ok((await fstate(s)).answers['screen:F2-L:labels']?.right, `${tag}: F2-L: σ1s and σ*1s dragged onto He2's orbitals`)

        // ---- F2-5 (L3 faded): the prediction, then the fill opens on the board with the app's pair
        await entryAt(s, { lesson: 'L3', entry: 'he2', phase: 'faded' })
        s.ok((await fstate(s)).screen === 'F2-5', `${tag}: F2-5 opens before L3's faded fill`)
        await s.press('.mo [data-region="panel"] [data-value="no"]', { after: 900 })
        await pressNext(s)
        st = await fstate(s)
        s.ok(st.screen === null && st.step === 'G3' && st.board.bank === 2 && st.board.owner.sigma1s?.join() === 'app,app', `${tag}: F2-5: the fill opens with 2 in the bank and σ1s app-given`)
        // T-LEAK (design r2): while the bank holds electrons the pick stays unjudged and no reveal line is in the panel
        const held = await s.eval(() => ({ reveal: !!document.querySelector('.mo [data-region="panel"] .mo-freveal'), verdict: !!document.querySelector('.mo .mo-fpill.is-right, .mo .mo-fpill.is-wrong'), card: !!document.querySelector('.mo .mo-fcard'), prompt: /last 2 electrons/.test(document.querySelector('.mo [data-region="panel"]')?.textContent ?? '') }))
        s.ok(!held.reveal && !held.verdict && !held.card && held.prompt, `${tag}: F2-5 T-LEAK: no verdict, line or card while the bank is above 0, part 2's prompt shown (${JSON.stringify(held)})`)
        await s.eval(() => { const st = window.__mo.store; const g = st.getState(); st.set({ ...g, board: { ...g.board, placed: { ...g.board.placed, 'sigma1s-star': ['up', 'down'] }, owner: { ...g.board.owner, 'sigma1s-star': ['student', 'student'] }, bank: 0 } }) })
        // wait for H3.apart itself (it starts after the verdict delay), then its end
        for (let i = 0; i < 40 && (await s.eval(() => window.__mo.shot()?.name)) !== 'H3.apart'; i++) await s.wait(100)
        await shotDone(s)
        await s.wait(500)
        s.ok(await s.eval(() => !!document.querySelector('.mo [data-region="panel"] .mo-freveal') && !!document.querySelector('.mo .mo-fpill.is-right')), `${tag}: F2-5: once the bank is empty, H3.apart brings the verdict and the line`)
        // a second visit to the same entry plays H3.apart and its verdict again (code review of fix round 3, finding 4)
        await entryAt(s, { lesson: 'L3', entry: 'he2', phase: 'faded' })
        await s.press('.mo [data-region="panel"] [data-value="no"]', { after: 900 })
        await pressNext(s)
        await s.eval(() => { const st = window.__mo.store; const g = st.getState(); st.set({ ...g, board: { ...g.board, placed: { ...g.board.placed, 'sigma1s-star': ['up', 'down'] }, owner: { ...g.board.owner, 'sigma1s-star': ['student', 'student'] }, bank: 0 } }) })
        for (let i = 0; i < 40 && !(await s.eval(() => !!document.querySelector('.mo .mo-fpill.is-right'))); i++) await s.wait(100)
        s.ok(await s.eval(() => !!document.querySelector('.mo [data-region="panel"] .mo-freveal') && !!document.querySelector('.mo .mo-fpill.is-right')), `${tag}: F2-5 again: the second visit's verdict and line arrive too`)

        // ---- L6: F1-P1's two predictions with the flip between
        await entryAt(s, { lesson: 'L6', entry: 'item:F1-P1', phase: 'worked' })
        s.ok(await s.eval(() => !document.querySelector('.mo [data-cue="see-3d"]')), `${tag}: F1-P1: no "See it in 3D" while the prediction is open`)
        await s.press('.mo [data-region="panel"] [data-value="bonding"]', { after: 200 })
        const p1 = await shotDone(s)
        s.ok(p1?.name === 'H2.bloom' && p1.version === (tier === 'still' ? 'end' : 'short'), `${tag}: F1-P1 plays H2.bloom short (${p1?.name} ${p1?.version})`)
        await s.wait(400)
        const gp = await glyphsOnTop(s)
        s.ok(gp.length >= 4 && gp.every((g) => g.ok), `${tag}: F1-P1 reveal: every lobe's sign glyph is drawn above the density (${JSON.stringify(gp)})`)
        await s.press('.mo [data-fact="flip"]', { after: 600 })
        s.ok(await s.eval(() => !document.querySelector('.mo .mo-fdens, .mo .mo-fplabel')), `${tag}: F1-P1: the flip takes the first reveal off the board before the second question`)
        await s.press('.mo [data-region="panel"] [data-value="antibonding"]', { after: 200 })
        const p2 = await shotDone(s)
        s.ok(p2?.name === 'H2.node', `${tag}: F1-P1 second reveal is H2.node (${p2?.name})`)
        await noScroll('F1-P1')

        // ---- F2-6 (L4's lead-in): the chips wait, a wrong He2 antibonding 0 opens W-MO-28's card
        await entryAt(s, { lesson: 'L4', entry: 'item:F2-6', phase: 'worked' })
        s.ok(await s.eval(() => document.querySelectorAll('.mo .mo-fwaitchip.is-waiting').length >= 2), `${tag}: F2-6: the bonding and antibonding chips wait with "?"`)
        // PM-2026-11-28 C1: against the viewport and the panel's top edge, not the board host
        const fit26 = () => s.eval(() => {
          const panelTop = document.querySelector('.mo [data-region="panel"]').getBoundingClientRect().top
          const board = document.querySelector('.mo [data-host="screen"]').getBoundingClientRect()
          return [...document.querySelectorAll('.mo .mo-f26fit')].map((fit) => {
            const parts = [...fit.querySelectorAll('[data-level="sigma1s"] .mo-bar, [data-level="sigma1s"] .mo-label, .mo-fe')].map((e) => e.getBoundingClientRect())
            const arrows = [...fit.querySelectorAll('.mo-fe')].map((e) => { const r = e.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { r, inside: !!hit && fit.contains(hit) } })
            // the panel's top edge where the panel is under the board (a phone held upright), else the viewport's bottom
            const under = panelTop > board.top + 10 ? panelTop : window.innerHeight
            return {
              seen: parts.length > 2 && parts.every((r) => r.bottom <= under + 0.5 && r.top >= 0 && r.right <= window.innerWidth + 0.5 && r.left >= -0.5),
              hits: arrows.every((a) => a.inside),
              share: fit.getBoundingClientRect().height / board.height,
              arrow: arrows[0]?.r.height ?? 0,
            }
          })
        })
        const f26 = await fit26()
        if (s.touch) s.ok(f26.length === 1 && f26.every((m) => m.seen && m.hits), `${tag}: F2-6 (H2 tab): σ1s, its label and every arrow above the panel and in the viewport, each arrow's center on the diagram (${JSON.stringify(f26)})`)
        else s.ok(f26.length === 2 && f26.every((m) => m.seen && m.hits && m.share >= 0.4 && m.arrow >= f2lSize.arrow - 0.5), `${tag}: F2-6: each diagram at least 40% of the board, arrows no smaller than F2-L's (${f2lSize.arrow}) (${JSON.stringify(f26)})`)
        if (s.touch) {
          await s.press('.mo [data-tab="he2"]', { after: 400 })
          const f26b = await fit26()
          s.ok(f26b.length === 1 && f26b.every((m) => m.seen && m.hits), `${tag}: F2-6 (He2 tab): σ1s, its label and every arrow above the panel and in the viewport (${JSON.stringify(f26b)})`)
          await s.press('.mo [data-tab="h2"]', { after: 400 })
        }
        const minis = await s.eval(() => [...document.querySelectorAll('.mo .mo-f26fit')].map((e) => { const r = e.getBoundingClientRect(); const t = e.parentElement.querySelector('.mo-f26tag').getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), clear: t.bottom <= r.top + 0.5, in: r.right <= window.innerWidth + 0.5, arrows: e.querySelectorAll('.mo-fe').length } }))
        s.ok(minis.length === (s.touch ? 1 : 2) && minis.every((m) => m.h >= 120 && m.clear && m.in && m.arrows >= 2), `${tag}: F2-6: ${s.touch ? 'the open tab\'s diagram is' : 'both diagrams are'} drawn at a real height with the tag above (${JSON.stringify(minis)})`)
        for (const n of [2, 0, 2, 2]) {
          for (let i = 0; i < n; i++) await s.press('.mo [data-fact="plus"]', { after: 50 })
          await s.press('.mo [data-fact="check"]', { after: 700 })
        }
        st = await fstate(s)
        s.ok(['h2-b', 'h2-a', 'he2-b', 'he2-a'].every((p) => st.answers[`item:F2-6:${p}`]?.right), `${tag}: F2-6: the four counts answered by the counter`)
        if (s.touch) {
          const rows = await s.eval(() => [...document.querySelectorAll('.mo .mo-f26row')].map((e) => { const r = e.getBoundingClientRect(); return { in: r.top >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth + 0.5, tags: e.querySelectorAll('.mb-ball').length, chips: e.querySelectorAll('.mo-fchip:not(.is-waiting)').length } }))
          s.ok(rows.length === 2 && rows.every((r) => r.in && r.tags === 2 && r.chips === 2), `${tag}: F2-6 part 2 on a phone: the H2 and He2 rows with tags and answered chips, in view (${JSON.stringify(rows)})`)
          await s.press('.mo [data-tab="he2"]', { after: 400 })
          s.ok(await s.eval(() => !!document.querySelector('.mo .mo-f26one[data-sp="he2"]') && !document.querySelector('.mo .mo-f26row')), `${tag}: F2-6: the He2 tab opens He2's diagram`)
          await s.press('.mo [data-tab="both"]', { after: 400 })
          s.ok(await s.eval(() => document.querySelectorAll('.mo .mo-f26row').length === 2), `${tag}: F2-6: "H2 and He2" returns to the rows`)
          await noScroll('F2-6')
        }
        // ---- PM-2026-11-28 C3: H3.forms from a real F2-4 fill (L3 worked H2: the second electron placed by a real press)
        await entryAt(s, { lesson: 'L3', entry: 'h2', phase: 'worked' })
        await s.eval(() => { const st = window.__mo.store; const g = st.getState(); st.set({ ...g, step: 'G3', board: { placed: { sigma1s: ['up'] }, owner: { sigma1s: ['app'] }, marks: [], selected: null, bank: 1 } }) })
        await s.wait(700)
        const d3 = await s.eval(() => window.__mo.diagram())
        const s1 = zoneOf(d3, 'sigma1s')
        await s.tapAt(onLine(s1), '.mo-hit[data-slot="sigma1s"]', { after: 300 })
        for (let i = 0; i < 40 && (await s.eval(() => window.__mo.shot()?.name)) !== 'H3.forms'; i++) await s.wait(100)
        await shotDone(s)
        await s.wait(500)
        const pairAt = () => s.eval(() => {
          const atoms = [...document.querySelectorAll('.mo .mo-fpvboard .mo-pv-atom')].map((e) => e.getBoundingClientRect())
          const d = atoms[0]?.width ?? 0
          const dist = atoms.length === 2 ? Math.abs(atoms[1].left + atoms[1].width / 2 - (atoms[0].left + atoms[0].width / 2)) : -1
          const panel = document.querySelector('.mo [data-region="panel"]')?.textContent ?? ''
          return { atoms: atoms.length, off: Math.abs(dist - 2.2 * d), sticks: document.querySelectorAll('.mo .mo-fpvboard .mo-pv-stick').length, forms: /H2 forms/.test(panel), he2: /He2/.test(panel) }
        })
        const h3 = await pairAt()
        s.ok(h3.atoms === 2 && h3.off <= 2 && h3.sticks === 1 && h3.forms && !h3.he2, `${tag}: H3.forms end: the pair at the middle spot with one stick, the panel says H2 forms and not He2 (${JSON.stringify(h3)})`)
        await s.page.setViewportSize({ width: s.size.width, height: s.size.height - 1 })
        await s.wait(400)
        await s.page.setViewportSize({ width: s.size.width, height: s.size.height })
        await s.wait(400)
        const h3b = await pairAt()
        s.ok(h3b.atoms === 2 && h3b.off <= 2 && h3b.sticks === 1 && h3b.forms && !h3b.he2, `${tag}: H3.forms end after a resize repaint (${JSON.stringify(h3b)})`)

        // ---- PM check: F1-P3 c's "See it in 3D" never covers a pill
        await entryAt(s, { lesson: 'L6', entry: 'item:F1-P3', phase: 'faded' })
        for (const [i, v] of ['bonding', 'none', 'antibonding'].entries()) {
          await s.press(`.mo [data-region="panel"] [data-value="${v}"]`, { after: 200 })
          await shotDone(s)
          await s.wait(500)
          if (i < 2) await pressNext(s)
        }
        const cover = await s.eval(() => {
          const see = document.querySelector('.mo [data-cue="see-3d"]')?.getBoundingClientRect()
          // a pill counts where it shows: its rect clipped to the panel's (a pill scrolled up under the board is hidden)
          const pr = document.querySelector('.mo [data-region="panel"]').getBoundingClientRect()
          const pills = [...document.querySelectorAll('.mo .mo-fpill')].map((e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: Math.max(r.top, pr.top), bottom: Math.min(r.bottom, pr.bottom) } }).filter((r) => r.bottom > r.top)
          const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
          return { see: !!see, pills: pills.length, over: see ? pills.filter((p) => hit(see, p)).length : 0 }
        })
        s.ok(cover.see && cover.over === 0, `${tag}: F1-P3 c: "See it in 3D" covers no pill (${JSON.stringify(cover)})`)

        // ---- PM-2026-11-28 C4: H4's counter tile inside the viewport and the board, its caption whole
        await entryAt(s, { lesson: 'L6', entry: 'item:F1-P2', phase: 'worked' })
        await s.press('.mo [data-region="panel"] [data-value="bonding"]', { after: 1400 })
        await s.press('.mo [data-fact="flip"]', { after: 1300 })
        await s.press('.mo [data-region="panel"] [data-value="antibonding"]', { after: 1400 })
        await pressNext(s)
        await s.wait(300)
        await pressNext(s)
        await shotDone(s)
        await s.wait(400)
        const tile = await s.eval(() => {
          const t = document.querySelector('.mo .mo-fh4-tile')?.getBoundingClientRect()
          const b = document.querySelector('.mo [data-host="screen"]').getBoundingClientRect()
          const cap = document.querySelector('.mo .mo-fh4-what')
          return t ? { in: t.left >= Math.max(0, b.left) - 0.5 && t.right <= Math.min(window.innerWidth, b.right) + 0.5 && t.top >= Math.max(0, b.top) - 0.5 && t.bottom <= Math.min(window.innerHeight, b.bottom) + 0.5, whole: !!cap && cap.scrollWidth <= cap.clientWidth, r: [Math.round(t.left), Math.round(t.right)], b: [Math.round(b.left), Math.round(b.right)] } : null
        })
        s.ok(!!tile && tile.in && tile.whole, `${tag}: H4: the counter tile inside the viewport and the board, its caption whole (${JSON.stringify(tile)})`)

        // ---- fix24 (Sam, 2026-12-24, "fix problems"): the panel and the board as a screen opens and rests
        await foundRest(s, tag)

        // ---- DEMO-ITEMS: L7's hold item and L10's compare items (section at the end of this file)
        await demoItems(s, tag, tier)

        s.ok(s.errors.length === 0, `${tag}: no page error (${s.errors.slice(0, 2).join(' | ')})`)
      } catch (e) {
        s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
        console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
      }
      yield s
    }
}
SUBCOMMANDS.found = found

async function* foundMotion(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, '390x664']
  console.log(`check-mo found-motion (M-FOUND shots) against ${baseUrl()}`)
  const within = (got, want) => got !== undefined && Math.abs(got - want) <= Math.max(0.1 * want, 50)
  for (const size of sizes)
    for (const tier of tiersOf(args[1])) {
      const s = await launch({ size, reducedMotion: tier === 'still', census: true })
      const tag = `${size} ${tier}`
      try {
        await s.goto(`/mo?fx=${tier}`)
        await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
        const beatsOf = (st) => Object.fromEntries(Object.entries(st?.beats ?? {}).map(([k, v]) => [k, Math.round(v - st.startedAt)]))
        // H1: waves frozen while open (T-LEAK) and the beats of F1-1 (T-SHOT)
        await entryAt(s, { lesson: 'L1', entry: 'item:F1-1', phase: 'worked' })
        await s.wait(1500)
        const still1 = await s.eval(() => ({ anim: document.querySelector('.mo .mo-frows').getAnimations({ subtree: true }).length, bob: [...document.querySelectorAll('.mo .mo-frows [data-bob]')].filter((e) => getComputedStyle(e).animationName !== 'none').length }))
        s.ok(still1.anim === 0 && still1.bob === 0, `${tag}: H1 T-LEAK: nothing on the wave rows moves while the F1-1 pick is open`)
        await s.press('.mo [data-region="panel"] [data-value="same"]', { after: 50 })
        if (tier === 'full') {
          await s.wait(650)
          const dots = await s.eval(() => [...document.querySelectorAll('.mo [data-dot]')].map((e) => getComputedStyle(e).opacity))
          s.ok(dots.length === 3 && dots.every((o) => o === '1'), `${tag}: H1.add: three dots ride the waves during B (${dots.join(',')})`)
        }
        const h1 = await shotDone(s)
        if (tier === 'full') {
          const b = beatsOf(h1)
          s.ok(within(b.B, 300) && within(b.C, 1200) && within(b.D, 1600), `${tag}: H1.add T-SHOT: B 300, C 1200, D 1600 (${JSON.stringify(b)})`)
        } else s.ok(h1?.version === 'end', `${tag}: H1.add plays its end frame (${h1?.version})`)
        await s.wait(500)
        s.ok(await s.eval(() => !!document.querySelector('.mo .mo-fcard')), `${tag}: H1: a wrong pick's card arrives after the shot`)
        // H2: atoms and discs still while F1-4's pick is open; then the bloom's beats
        await entryAt(s, { lesson: 'L1', entry: 'item:F1-4', phase: 'faded' })
        await s.wait(1200)
        // the eyes still blink (foundations.md F1-4: the atoms stop bobbing; a blink says nothing about the answer)
        const still2 = await s.eval(() => ({ anim: document.querySelector('.mo .mo-forb').getAnimations({ subtree: true }).filter((x) => x.animationName !== 'mb-blink').length, dens: !!document.querySelector('.mo .mo-fdens'), sum: !!document.querySelector('.mo .mo-fprof-sum') }))
        s.ok(still2.anim === 0 && !still2.dens && !still2.sum, `${tag}: H2 T-LEAK: atoms still and no density or sum while F1-4 is open (${JSON.stringify(still2)})`)
        await s.press('.mo [data-region="panel"] [data-value="bigger"]', { after: 50 })
        const h2 = await shotDone(s)
        if (tier === 'full') {
          const b = beatsOf(h2)
          s.ok(h2?.version === 'full' && within(b.B, 350) && within(b.C, 1150) && within(b.D, 1550), `${tag}: H2.bloom full T-SHOT: B 350, C 1150, D 1550 (${JSON.stringify(b)})`)
        } else if (tier === 'lite') s.ok(h2?.version === 'short' && within(beatsOf(h2).C, 400), `${tag}: H2.bloom short in Lite, C at 400 (${h2?.version} ${JSON.stringify(beatsOf(h2))})`)
        else s.ok(h2?.version === 'end', `${tag}: H2.bloom end frame in Still`)
        await s.wait(300)
        s.ok(await s.eval(() => !!document.querySelector('.mo .mo-fdens')) && /more electron density/.test(await panelText(s)), `${tag}: H2: the end frame holds the density and the line`)
        // the end frame survives a redraw: a store change rebuilds the board, and the sum, density and covers stay at
        // their end state (design r1 blocking)
        const endOf = () => s.eval(() => ({
          dens: [...document.querySelectorAll('.mo .mo-fdens')].map((e) => Number(getComputedStyle(e).opacity)),
          covers: [...document.querySelectorAll('.mo .mo-fcover-l, .mo .mo-fcover-r')].map((e) => new DOMMatrix(getComputedStyle(e).transform).a),
          node: [...document.querySelectorAll('.mo .mo-fnode')].map((e) => new DOMMatrix(getComputedStyle(e).transform).d),
          sum: !!document.querySelector('.mo .mo-fprof-sum'),
        }))
        await s.eval(() => { const st = window.__mo.store; st.set({ ...st.getState(), view: { ...st.getState().view } }) })
        await s.wait(300)
        const e4 = await endOf()
        s.ok(e4.sum && e4.dens.length > 0 && e4.dens.every((o) => o > 0.5) && e4.covers.length === 2 && e4.covers.every((a) => a < 0.01), `${tag}: H2.bloom end frame survives a redraw (${JSON.stringify(e4)})`)
        await entryAt(s, { lesson: 'L1', entry: 'item:F1-5', phase: 'faded' })
        await s.press('.mo [data-fact="flip"]', { after: 500 })
        await s.press('.mo [data-axis="halfway"]', { after: 50 })
        await shotDone(s)
        await s.wait(300)
        await s.eval(() => { const st = window.__mo.store; st.set({ ...st.getState(), view: { ...st.getState().view } }) })
        await s.wait(300)
        const e5 = await endOf()
        s.ok(e5.sum && e5.node.length === 1 && e5.node[0] > 0.99 && e5.dens.every((o) => o > 0.5) && e5.covers.every((a) => a < 0.01), `${tag}: H2.node end frame (node, lobes, sum) survives a redraw (${JSON.stringify(e5)})`)
        // a press during the shot skips to its end (T-INT), Full only
        if (tier === 'full') {
          await entryAt(s, { lesson: 'L1', entry: 'item:F1-4', phase: 'faded' })
          await s.press('.mo [data-region="panel"] [data-value="bigger"]', { after: 500 })
          const p = await s.aim('.mo [data-host="screen"]')
          await s.tapAt(p, '.mo [data-host="screen"]', { after: 400 })
          const sk = await s.eval(() => window.__mo.shot())
          s.ok(sk?.skipped && sk.done, `${tag}: H2: a press on the board skips to the end`)
          // the film ends with the director: the screen is free (the next part's controls back) well before the full end
          s.ok(!(await s.eval(() => window.__mo.motion.busy)) && /more electron density/.test(await panelText(s)), `${tag}: H2: after a skip the film and the reveal end within D's 200 ms, not at the full end`)
        }
        // Still: no animation 1 s after a reveal
        if (tier === 'still') {
          await s.wait(1000)
          s.ok(await s.eval(() => document.getAnimations().length === 0), `${tag}: Still: getAnimations() is empty after the reveal`)
        }
        // the Waves tab: free play; wave B drags with the sum following by transform only, never scaleY below 0; the atoms
        // brought together play H2's short with the waves context
        await s.goto(`/mo/waves?fx=${tier}`)
        await s.page.waitForFunction(() => !!window.__mo && window.__mo.store.getState().screen === 'waves', null, { timeout: 15000 })
        const wv = await s.aim('.mo [data-cue="wave:b"]')
        let minScale = 1
        await s.drag(wv, { x: wv.x + 90, y: wv.y }, '.mo [data-cue="wave:b"]', {
          during: async () => {
            minScale = await s.eval(() => Number((document.querySelector('.mo .mo-fsum')?.style.transform.match(/scaleY\(([-\d.]+)\)/) ?? [])[1] ?? 1))
          },
        })
        s.ok(minScale >= 0, `${tag}: Waves tab: the sum layer's scaleY stays at or above 0 (${minScale})`)
        const ra = await s.aim('.mo .mo-fwavesorb [data-cue="atom:right"]')
        const la = await s.aim('.mo .mo-fwavesorb .mo-fface[data-side="left"]')
        await s.drag(ra, { x: la.x + 10, y: ra.y }, '.mo .mo-fwavesorb [data-cue="atom:right"]', { after: 200 })
        const wsh = await shotDone(s)
        s.ok(wsh?.name === 'H2.bloom' && wsh.version === (tier === 'still' ? 'end' : 'short'), `${tag}: Waves tab: H2.bloom short when the atoms meet (${wsh?.name} ${wsh?.version})`)
        // PM check: after H2 the row names are all inside the viewport (the board did not shift)
        await s.wait(400)
        const names = await s.eval(() => [...document.querySelectorAll('.mo .mo-fwell-name, .mo .mo-fwavesorb .mo-fface')].map((e) => { const r = e.getBoundingClientRect(); return r.left >= -0.5 && r.right <= window.innerWidth + 0.5 }))
        s.ok(names.length === 5 && names.every(Boolean), `${tag}: Waves tab after H2: every row name and both atoms inside the viewport (${JSON.stringify(names)})`)
        // H4 at the end of F1-P2
        await entryAt(s, { lesson: 'L6', entry: 'item:F1-P2', phase: 'worked' })
        for (const v of ['bonding']) await s.press(`.mo [data-region="panel"] [data-value="${v}"]`, { after: 1200 })
        await s.press('.mo [data-fact="flip"]', { after: 1200 })
        await s.press('.mo [data-region="panel"] [data-value="antibonding"]', { after: 1300 })
        await pressNext(s)
        await s.wait(300)
        await s.press('.mo [data-region="panel"] [data-fact="next"]', { after: 300 })
        if (tier !== 'still') s.ok(!/depends on the element/.test(await panelText(s)), `${tag}: H4: the line is not in the panel 300 ms into the shot (it starts at C + 120)`)
        const h4 = await shotDone(s)
        s.ok(h4?.name === 'H4' && h4.version === (tier === 'still' ? 'end' : 'full'), `${tag}: H4 at the end of L6's worked part (${h4?.name} ${h4?.version})`)
        if (tier === 'full') s.ok(within(beatsOf(h4).C, 1690), `${tag}: H4 T-SHOT: C at 1690 (${JSON.stringify(beatsOf(h4))})`)
        await s.wait(400)
        s.ok(await s.eval(() => ['σ', 'π'].every((g) => (document.querySelector('.mo .mo-fh4')?.textContent ?? '').includes(g)) && document.querySelector('.mo [data-h4="count"]')?.textContent === '6'), `${tag}: H4's end frame: the labels and the 6`)
        // no two labels of the column overlap (design r2: σ2p and π2p printed on top of each other on a phone)
        const over = await s.eval(() => {
          const rs = [...document.querySelectorAll('.mo .mo-fh4-label')].map((e) => e.getBoundingClientRect())
          const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
          return rs.flatMap((a, i) => rs.slice(i + 1).filter((b) => hit(a, b)).map(() => i))
        })
        s.ok(over.length === 0, `${tag}: H4: no two orbital labels overlap (${over.length})`)
        const inView = await s.eval(() => { const nxt = document.querySelector('.mo [data-region="panel"] [data-fact="next"]')?.getBoundingClientRect(); const line = [...document.querySelectorAll('.mo .mo-freveal')].pop()?.getBoundingClientRect(); return !!nxt && !!line && nxt.bottom <= window.innerHeight + 0.5 && line.top >= 0 && line.bottom <= window.innerHeight + 0.5 })
        s.ok(inView, `${tag}: H4: the line and Next are in view at the end`)
        s.ok(s.errors.length === 0, `${tag}: no page error (${s.errors.slice(0, 2).join(' | ')})`)
      } catch (e) {
        s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
        console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
      }
      yield s
    }
}
SUBCOMMANDS['found-motion'] = foundMotion

// =============================================================================================
// DEMO-ITEMS: L7's hold item ("Does Be2^+ hold together? Does Be2?") and L10's three compare items ("Do the Lewis
// structure and the MO diagram agree about unpaired electrons?") as foundations screens (foundations/items.ts). Part of
// `found` (each size and tier), and on its own as `found-items [sizes] [tiers]`. Every answer is a real press or key
// after a hit test (D-0013). With MO_DI_SHOTS=<folder> it saves each item's open and answered screen.
//   MB_URL=http://localhost:5242 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs found-items 1360x840,390x664 full,still
async function demoItems(s, tag, tier) {
  const shotDir = process.env.MO_DI_SHOTS
  const shoot = async (name) => {
    if (!shotDir) return
    const { mkdirSync } = await import('node:fs')
    mkdirSync(shotDir, { recursive: true })
    await s.wait(tier === 'still' ? 100 : 500)
    await s.page.screenshot({ path: `${shotDir}/${tag.replace(/ /g, '-')}-${name}.png` })
  }
  const panelRect = () => s.eval(() => { const r = document.querySelector('.mo [data-region="panel"]').getBoundingClientRect(); return { top: r.top, left: r.left } })
  /** The boxes of `sel` inside the viewport, and on a phone a screen element above the panel (the screen sits over it).
   *  With `beside` (the L7-hold diagrams row and the L10 pictures row only): where the panel sits beside the screen (a
   *  phone held sideways, the panel's left edge past 0.5 px), a screen element is inside the viewport and does not
   *  overlap the panel's box, with the same 0.5 px tolerance; an upright phone keeps "above the panel". Sam's answers,
   *  2026-12-15 (docs/mo-rethink/DIRECTION.md, "Sideways found rows": "Yes, retarget (Recommended)"). */
  const allInView = async (sel, { beside = false } = {}) => {
    // read the end frame: the panel's pieces have finished inflating in (Full), up to 2 s
    await s.page.waitForFunction(() => document.querySelector('.mo [data-region="panel"]').getAnimations({ subtree: true }).length === 0, null, { timeout: 2000 }).catch(() => {})
    const p = await panelRect()
    return s.eval(({ sel, p, beside }) => {
      const phone = window.innerWidth <= 880
      const q = document.querySelector('.mo [data-region="panel"]').getBoundingClientRect()
      const side = beside && phone && p.left > 0.5
      const out = [...document.querySelectorAll(sel)].map((e) => {
        const r = e.getBoundingClientRect()
        const inPanel = !!e.closest('[data-region="panel"]')
        const clear = side ? r.right <= q.left + 0.5 || r.left >= q.right - 0.5 || r.bottom <= q.top + 0.5 || r.top >= q.bottom - 0.5 : r.bottom <= p.top + 0.5
        return { ok: r.width > 0 && r.left >= -0.5 && r.right <= window.innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= window.innerHeight + 0.5 && (!phone || inPanel || clear), box: `${e.className.split(' ').pop()} ${side ? `x${Math.round(r.left)}-${Math.round(r.right)} ` : ''}${Math.round(r.top)}-${Math.round(r.bottom)}` }
      })
      return { ok: out.length > 0 && out.every((x) => x.ok), side, boxes: out.filter((x) => !x.ok).map((x) => x.box).join('; ') }
    }, { sel, p, beside })
  }
  /** Where the hand goes over a pick's choices: the nearest choice to the finger at 6 samples 600 ms apart (Full only). */
  const handVisits = async (sel) => {
    const seen = []
    for (let i = 0; i < 6; i++) {
      seen.push(await s.eval((sel) => {
        const f = document.querySelector('.mo .mb-fx .mb-finger.is-on')?.getBoundingClientRect()
        if (!f) return 'none'
        const p = { x: f.left + f.width / 2, y: f.top }
        let best = null
        for (const c of document.querySelectorAll(sel)) {
          const r = c.getBoundingClientRect()
          const d = Math.hypot(Math.max(r.left - p.x, 0, p.x - r.right), Math.max(r.top - p.y, 0, p.y - r.bottom))
          if (!best || d < best.d) best = { d, v: c.dataset.value }
        }
        return best && best.d < 60 ? best.v : 'off'
      }, sel))
      await s.wait(600)
    }
    return seen
  }
  const leakText = (t) => /bond order|unpaired|holds together|doesn't hold|they agree|don't agree/i.test(t)

  // ---- L7-hold: both diagrams and Be2+'s choices on screen; Be2+ right by a press, Be2 wrong by a press; the card
  await entryAt(s, { lesson: 'L7', entry: 'item:hold-be2', phase: 'independent' })
  let st = await fstate(s)
  s.ok(st.screen === 'L7-hold', `${tag}: L7-hold opens for item:hold-be2 (${st.screen})`)
  const holdOpen = await s.eval(() => ({
    blocks: document.querySelectorAll('.mo .mo-dione .mo-difit').length,
    arrows: [...document.querySelectorAll('.mo .mo-dione')].map((b) => b.querySelectorAll('.mo-fe').length),
    choices: [...document.querySelectorAll('.mo [data-dchoice]')].map((b) => `${b.dataset.dchoice}:${b.dataset.value}`).join(),
    cue: window.__mo.cue(),
    screen: document.querySelector('.mo [data-host="screen"]').textContent,
    panel: document.querySelector('.mo [data-region="panel"]').textContent,
  }))
  s.ok(holdOpen.blocks === 2 && holdOpen.arrows.join() === '3,4', `${tag}: L7-hold: Be2+ (3 electrons) beside Be2 (4) (${JSON.stringify(holdOpen.arrows)})`)
  s.ok(holdOpen.choices === 'be2p:yes,be2p:no' && holdOpen.cue === 'choices', `${tag}: L7-hold: only Be2+'s two choices are open and glow (${holdOpen.choices}; cue ${holdOpen.cue})`)
  s.ok(!/bond order|cancel/i.test(holdOpen.screen + holdOpen.panel), `${tag}: L7-hold: no bond order or reveal line on screen while the picks are open`)
  // held sideways: in the window and clear of the panel beside the screen (Sam's answers, 2026-12-15, docs/mo-rethink/DIRECTION.md)
  { const v = await allInView('.mo .mo-dione .mo-difit, .mo [data-dchoice]', { beside: true }); s.ok(v.ok, `${tag}: L7-hold: both diagrams and the choices fit in view${v.side ? ', clear of the panel beside the screen' : tag.includes('390') ? ', above the panel' : ''} ${v.boxes}`) }
  if (tier === 'full') {
    const v = await handVisits('.mo [data-dchoice]')
    s.ok(v.includes('yes') && v.includes('no'), `${tag}: L7-hold: the hand taps both of Be2+'s choices in turn (${v.join()})`)
  }
  await shoot('hold-open')
  await s.press('.mo [data-dchoice="be2p"][data-value="yes"]', { after: tier === 'still' ? 300 : 700 })
  st = await fstate(s)
  const afterOne = await s.eval(() => ({ pill: document.querySelector('.mo [data-pill="be2p"]')?.className ?? '', next: [...document.querySelectorAll('.mo [data-dchoice]')].map((b) => `${b.dataset.dchoice}:${b.dataset.value}`).join(), panel: document.querySelector('.mo [data-region="panel"]').textContent }))
  s.ok(st.answers['item:hold-be2:be2p']?.right && /is-right/.test(afterOne.pill), `${tag}: L7-hold: a press on Be2+ "Holds together" is right and its pill takes the check (${afterOne.pill})`)
  s.ok(/bond order is ½ and it holds together/.test(afterOne.panel) && afterOne.next === 'be2:yes,be2:no', `${tag}: L7-hold: Be2+'s line lands and Be2's choices open (${afterOne.next})`)
  s.ok(!/Be2 has 2 bonding|Be2's bond order/.test(afterOne.panel), `${tag}: L7-hold: nothing on screen answers Be2 while it is open`)
  await s.press('.mo [data-dchoice="be2"][data-value="yes"]', { after: tier === 'still' ? 400 : 900 })
  st = await fstate(s)
  const afterTwo = await s.eval(() => ({ pill: document.querySelector('.mo [data-pill="be2"]')?.className ?? '', card: document.querySelector('.mo .mo-fcard')?.textContent ?? '', next: !!document.querySelector('.mo [data-region="panel"] [data-fact="next"]'), choices: document.querySelectorAll('.mo [data-dchoice]').length }))
  s.ok(st.answers['item:hold-be2:be2']?.given && /is-wrong/.test(afterTwo.pill) && afterTwo.choices === 0, `${tag}: L7-hold: Be2 "Holds together" is final: handed over, the pill takes the straw border, no choices left`)
  s.ok(/π\*2p and σ\*2p orbitals are empty/.test(afterTwo.card) && /bond order is 0/.test(afterTwo.card), `${tag}: L7-hold: the W-MO-32 card names the empty orbitals and gives the answer (${afterTwo.card.slice(0, 80)})`)
  { const v = await allInView('.mo .mo-fcard, .mo [data-region="panel"] [data-fact="next"]'); s.ok(afterTwo.next && v.ok, `${tag}: L7-hold: the card and Next are in view ${v.boxes}`) }
  const lead = await s.eval(() => { const l = document.querySelector('.mo .mo-fcard .mb-coach-lead'); const sub = l?.querySelector('sub')?.getBoundingClientRect(); const box = l?.getBoundingClientRect(); return { kids: l ? [...l.children].map((c) => c.tagName).join() : '', subLeft: sub ? Math.round(sub.left - box.left) : -1 } })
  s.ok(lead.kids === 'SPAN' && lead.subLeft >= 0 && lead.subLeft < 40, `${tag}: L7-hold: the card's lead keeps Be2's subscript beside its letters (${JSON.stringify(lead)})`)
  await shoot('hold-answered')
  await pressNext(s)
  st = await fstate(s)
  s.ok(st.screen === null || st.entry !== 'item:hold-be2', `${tag}: L7-hold: Next closes the screen and hands the entry back to the lesson (${st.screen} ${st.entry})`)
  // the keys 1 and 2 pick the open part's choices
  await entryAt(s, { lesson: 'L7', entry: 'item:hold-be2', phase: 'independent' })
  await s.key('1')
  await s.wait(tier === 'still' ? 300 : 600)
  s.ok((await fstate(s)).answers['item:hold-be2:be2p']?.answer?.value === 'yes', `${tag}: L7-hold: the key 1 picks Be2+'s first choice`)
  await s.key('2')
  await s.wait(tier === 'still' ? 300 : 600)
  st = await fstate(s)
  s.ok(st.answers['item:hold-be2:be2']?.right, `${tag}: L7-hold: the key 2 picks "Doesn't hold together" for Be2, right`)

  s.ok(await s.eval(() => !document.querySelector('.mo .mo-di .mo-cube') || [...document.querySelectorAll('.mo .mo-di .mo-cube')].every((c) => c.getBoundingClientRect().width === 0)), `${tag}: L7-hold: no 3D cube mark on the still diagrams`)

  // ---- L10-agree: the Lewis structure beside the MO diagram; N2 and F2 right, O2 wrong
  const want = { N2: { dots: 4, arrows: 10, right: 'agree', press: 'agree' }, F2: { dots: 12, arrows: 14, right: 'agree', press: 'agree' }, O2: { dots: 8, arrows: 12, right: 'disagree', press: 'agree' } }
  for (const [x, w] of Object.entries(want)) {
    await entryAt(s, { lesson: 'L10', entry: `item:agree-${x}`, phase: 'independent' })
    st = await fstate(s)
    const open = await s.eval(() => ({
      dots: document.querySelectorAll('.mo .mo-dilewis-pic .mb-pic-dot').length,
      arrows: document.querySelectorAll('.mo .mo-dimo .mo-fe').length,
      caps: [...document.querySelectorAll('.mo .mo-dicap')].map((e) => e.textContent).join(' | '),
      cue: window.__mo.cue(),
      screen: document.querySelector('.mo [data-host="screen"]').textContent,
      lines: document.querySelectorAll('.mo .mo-freveal, .mo .mo-fcard, .mo .mo-fpill').length,
    }))
    s.ok(st.screen === 'L10-agree' && open.dots === w.dots && open.arrows === w.arrows, `${tag}: L10 ${x}: the Lewis structure (${open.dots} dots) beside the MO diagram (${open.arrows} electrons)`)
    s.ok(/Lewis structure/.test(open.caps) && /MO diagram/.test(open.caps) && open.cue === 'choices', `${tag}: L10 ${x}: both pictures named, the choices glow (${open.caps}; ${open.cue})`)
    s.ok(!leakText(open.screen) && open.lines === 0, `${tag}: L10 ${x}: no count, verdict or line on screen while the pick is open`)
    // held sideways: in the window and clear of the panel beside the screen (Sam's answers, 2026-12-15, docs/mo-rethink/DIRECTION.md)
    { const v = await allInView('.mo .mo-dilewis-pic, .mo .mo-dimo .mo-difit', { beside: true }); s.ok(v.ok, `${tag}: L10 ${x}: both pictures in view${v.side ? ', clear of the panel beside the screen' : tag.includes('390') ? ', above the panel' : ''} ${v.boxes}`) }
    { const v = await allInView('.mo [data-region="panel"] .mo-fprompt, .mo [data-region="panel"] .mo-fchoice'); s.ok(v.ok, `${tag}: L10 ${x}: the question and both choices are in view without a scroll ${v.boxes}`) }
    // W6 DI-D1: on any phone (881 px wide or less, foundations/part.ts phone()) a panel question gets the glow alone and
    // no hand (D-0026); the row skipped only 390 wide, so it failed at 375x548
    const deskW = await s.eval(() => window.matchMedia('(min-width: 881px)').matches)
    if (tier === 'full' && deskW) {
      const v = await handVisits('.mo [data-region="panel"] .mo-fchoice')
      s.ok(v.includes('agree') && v.includes('disagree'), `${tag}: L10 ${x}: the hand taps both choices in turn (${v.join()})`)
    } else if (tier === 'full') {
      const v = await handVisits('.mo [data-region="panel"] .mo-fchoice')
      s.ok(v.every((h) => h === 'none'), `${tag}: L10 ${x}: on a phone the panel's choices glow with no hand (D-0026) (${v.join()})`)
    }
    if (x === 'O2') await shoot('agree-O2-open')
    await s.press(`.mo [data-region="panel"] .mo-fchoice[data-value="${w.press}"]`, { after: tier === 'still' ? 400 : 900 })
    st = await fstate(s)
    const rec = st.answers[`item:agree-${x}`]
    const after = await s.eval(() => ({ pill: document.querySelector('.mo .mo-fpill')?.className ?? '', pillText: document.querySelector('.mo .mo-fpill')?.textContent ?? '', line: document.querySelector('.mo .mo-freveal')?.textContent ?? '', card: document.querySelector('.mo .mo-fcard')?.textContent ?? '', choices: document.querySelectorAll('.mo .mo-fchoice').length, next: !!document.querySelector('.mo [data-region="panel"] [data-fact="next"]') }))
    const right = w.press === w.right
    s.ok(!!rec && rec.tries === 1 && rec.right === right && rec.given === !right, `${tag}: L10 ${x}: "${w.press}" is judged ${right ? 'right' : 'wrong and final'} on the first pick`)
    s.ok(after.choices === 0 && (right ? /is-right/.test(after.pill) : /is-wrong/.test(after.pill)), `${tag}: L10 ${x}: the pick becomes the pill with its verdict (${after.pillText}: ${after.pill})`)
    s.ok(right ? /both have 0 unpaired electrons/.test(after.line) : /2 unpaired electrons/.test(after.card) && /every electron paired/.test(after.card), `${tag}: L10 ${x}: ${right ? 'the right line' : 'the card'} lands (${(right ? after.line : after.card).slice(0, 70)})`)
    { const v = await allInView('.mo .mo-fpill, .mo [data-region="panel"] [data-fact="next"]'); s.ok(after.next && v.ok, `${tag}: L10 ${x}: the pill and Next are in view ${v.boxes}`) }
    if (x === 'O2') await shoot('agree-O2-answered')
    if (x === 'N2') await shoot('agree-N2-answered')
    await pressNext(s)
    // without M-GUIDED's ladder the lesson waits with the screen closed; with it the next entry is on (another compare
    // item opens the screen again for its own molecule)
    { const n = await fstate(s); s.ok(n.screen === null || n.entry !== `item:agree-${x}`, `${tag}: L10 ${x}: Next closes the screen and leaves the item (${n.screen} ${n.entry})`) }
  }
}

async function* foundItems(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, '390x664']
  const tiers = tiersOf(args[1])
  console.log(`check-mo found-items (DEMO-ITEMS: L7 hold item, L10 compare items) against ${baseUrl()}`)
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still', census: true })
      const tag = `${size} ${tier}`
      try {
        await s.goto(`/mo?fx=${tier}`)
        await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
        await demoItems(s, tag, tier)
        s.ok(await s.eval(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${tag}: no sideways scroll`)
        s.ok(s.errors.length === 0, `${tag}: no page error (${s.errors.slice(0, 2).join(' | ')})`)
      } catch (e) {
        s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
        console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
      }
      yield s
    }
}
SUBCOMMANDS['found-items'] = foundItems
// ---- end DEMO-ITEMS

// =============================================================================================================
// M-MAP (W5): `map`, the lesson map, H9 and H10 (plan terms-and-nav.md §9.4 to §9.6 and §9.14, DS §4.9, §5.2, §7.2
// T-SHOT). Saved ids are seeded in the shell's storage and the gates are closed through __mo.store (setup only,
// MO5: M-GUIDED runs the lessons once it merges); every press is a real press after a hit test. Each DS §6.2 size in
// Full, Lite and Still.
//   MB_URL=http://localhost:5234 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs map [sizes] [tiers]

const MAP_KEY = 'chem-review:progress:mo'
const upTo = (n) => Array.from({ length: n + 1 }, (_, i) => `L${i}`)
/** Opens /mo with these saved ids in the tier, and waits for the map. */
async function mapOpen(s, tier, ids) {
  await s.goto(`/mo?fx=${tier}`)
  await s.eval(({ key, ids }) => localStorage.setItem(key, JSON.stringify(ids)), { key: MAP_KEY, ids })
  await s.goto(`/mo?fx=${tier}`)
  await s.page.waitForFunction(() => !!window.__mo && document.querySelector('.mo')?.dataset.moView === 'map', null, { timeout: 15000 })
}
const mapState = (s) =>
  s.eval(() => {
    const rows = [...document.querySelectorAll('.mo .mo-maprow')]
    const t = document.querySelector('.mo [data-cue="next"]')
    const halo = document.querySelector('.mo .mb-fx .mb-halo.is-on')?.getBoundingClientRect()
    const tb = t?.getBoundingClientRect()
    return {
      view: document.querySelector('.mo').dataset.moView,
      rows: rows.map((r) => ({ id: r.dataset.lesson, status: r.dataset.status, next: !!r.dataset.next, pill: r.querySelector('.mo-pill')?.textContent ?? '' })),
      // R4 (MO rethink, DIRECTION §3.4): the target's Start moved from its row to the panel's pinned foot (.mo-mapfoot
      // .mo-start, its data-v the lesson), outside the scroll: the target is read from either place, and on screen means
      // inside the panel's box (was: the row, and the scroll's box)
      target: t?.closest('.mo-maprow')?.dataset.lesson ?? (t?.classList.contains('mo-start') ? t.dataset.v : null),
      cue: window.__mo.cue(),
      inView: !!tb && (() => {
        const sc = (t.closest('.mo-scroll') ?? t.closest('[data-region="panel"]')).getBoundingClientRect()
        return tb.top >= sc.top - 1 && tb.bottom <= Math.min(sc.bottom, innerHeight) + 1
      })(),
      glow: !!halo && !!tb && Math.abs(halo.left - (tb.left - 5)) < 7 && Math.abs(halo.top - (tb.top - 5)) < 7,
      hand: document.querySelector('.mo .mb-fx .mb-finger')?.classList.contains('is-on') ?? false,
      board: document.querySelector('.mo [data-region="board"]').getBoundingClientRect().height,
      picture: document.querySelector('.mo .mo-mp')?.dataset.lesson ?? null,
      sideways: document.scrollingElement.scrollWidth > innerWidth,
      links: Object.fromEntries([...document.querySelectorAll('.mo .mo-link[data-act="link"]')].map((l) => [l.dataset.v, l.dataset.locked])),
      anims: document.getAnimations().map((a) => a.animationName ?? 'waapi'),
    }
  })
/** Polls the shot stamps until the last of `names` is done: each one's start and beats on the page clock, and the most
 *  paper on screen at once. */
async function followChain(s, names, limit = 6000) {
  const seen = {}
  let paper = 0
  const t0 = Date.now()
  while (Date.now() - t0 < limit) {
    const r = await s.eval(() => ({ st: window.__mo.shot(), paper: document.querySelectorAll('.mo .mb-fx > i').length }))
    paper = Math.max(paper, r.paper)
    if (r.st && names.includes(r.st.name)) seen[r.st.name] = r.st
    if (seen[names[names.length - 1]]?.done) break
    await s.wait(30)
  }
  return { seen, paper }
}
const rel = (st) => st && Object.fromEntries(Object.entries(st.beats).map(([k, v]) => [k, Math.round(v - st.startedAt)]).concat([['end', st.endedAt === null ? null : Math.round(st.endedAt - st.startedAt)]]))
/** T-SHOT: each beat within 10% of the table, or two frames under 340 ms. */
function beatsOk(s, tag, name, got, want) {
  for (const [k, v] of Object.entries(want)) {
    const g = got?.[k]
    const tol = Math.max(TWO_FRAMES, v * 0.1)
    s.ok(g !== undefined && g !== null && Math.abs(g - v) <= tol, `${tag}: T-SHOT ${name} ${k} at ${g} ms (want ${v} ± ${Math.round(tol)})`)
  }
}
/** Opens a lesson on the store as a lesson visit would leave it, then closes its gate (setup, MO5). */
async function closeGate(s, { lesson, entries = [], again = null, start = 'worked', streak = 2 }) {
  await s.eval(({ lesson, entries, again, start }) => {
    const st = window.__mo.store
    const lad = { phase: start, streak: { count: 0, on: [] }, coverage: [], known: false }
    const g = st.getState()
    st.set({ ...g, mode: 'lessons', lesson, set: 'main', entry: entries[0] ?? null, species: entries[0]?.includes(':') ? null : (entries[0] ?? null), step: null, ladder: { main: lad }, refresher: again ? { ...g.refresher, again } : g.refresher })
    // the lesson runs on to its independent phase, where the gate closes
    for (const e of entries.slice(1)) st.set({ ...st.getState(), entry: e, species: e, ladder: { main: { ...lad, phase: 'independent' } } })
    if (entries.length < 2) st.set({ ...st.getState(), ladder: { main: { ...lad, phase: 'independent' } } })
  }, { lesson, entries, again, start })
  // a gate closes minutes into a lesson, never while the map's text is still leaving
  await s.wait(900)
  return s.eval(({ lesson, streak }) => {
    const st = window.__mo.store
    const g = st.getState()
    st.set({ ...g, entry: null, species: null, solved: [...g.solved, lesson], ladder: { main: { ...g.ladder.main, streak: { count: streak, on: [] }, known: true } }, refresher: { ...g.refresher, again: g.refresher.again.filter((x) => x !== lesson) } })
    return performance.now()
  }, { lesson, streak })
}

// W6-L33: the number of rows the map draws, from the module's own list (map/model.ts ROW_IDS: lessons 0 to 14 and
// the extras), loaded through Vite as check-mo-demo.mjs loads its judges, so a new row never makes the check stale.
async function mapRowCount() {
  const { createServer } = await import('vite')
  const { fileURLToPath } = await import('node:url')
  const root = fileURLToPath(new URL('..', import.meta.url))
  const v = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] }, resolve: { alias: { '@': `${root}src` } } })
  try {
    const { ROW_IDS } = await v.ssrLoadModule('/src/modules/mo/map/model.ts')
    if (!Array.isArray(ROW_IDS) || !ROW_IDS.length) throw new Error('check-mo map: map/model.ts has no ROW_IDS')
    return ROW_IDS.length
  } finally {
    await v.close()
  }
}

// ---- fix20 (D-0055): the map's picture is a rendered image. The rows that hold for each: loaded, true to its shape,
// whole on screen, and its labels where the render's list puts them
const SCENES = JSON.parse(readFileSync(new URL('../src/modules/mo/art/map/scenes.json', import.meta.url), 'utf8'))
/** The faults of the picture on screen. `scene` is the lesson's entry in scenes.json. Runs in the page. */
const artFaults = ({ id, scene }) => {
  const out = []
  const mp = [...document.querySelectorAll('.mo .mo-mapboard .mo-mp:not(.is-leaving)')]
  if (mp.length !== 1) return [`${mp.length} pictures on the map`]
  if (mp[0].dataset.lesson !== id) out.push(`shows ${mp[0].dataset.lesson}`)
  const imgs = [...mp[0].querySelectorAll('img')]
  if (!imgs.length) out.push('no image')
  const size = matchMedia('(min-width: 881px)').matches ? 'desk' : 'phone'
  for (const i of imgs) {
    const r = i.getBoundingClientRect()
    if (!(i.complete && i.naturalWidth > 0 && i.naturalHeight > 0)) out.push(`not loaded: ${i.src}`)
    else if (Math.abs(r.width / r.height / (i.naturalWidth / i.naturalHeight) - 1) > 0.01) out.push(`stretched: ${r.width / r.height} for ${i.naturalWidth / i.naturalHeight}`)
    if (i.naturalWidth && i.naturalWidth !== scene.size[size][0]) out.push(`not the ${size} file (${i.naturalWidth} px)`)
  }
  const im = imgs[0]?.getBoundingClientRect()
  if (!im) return out
  // the pictured things without their shadow: inside the board, under the top bar, clear of the panel
  const [l, t, r, b] = scene.box[size]
  const box = { l: im.left + l * im.width, t: im.top + t * im.height, r: im.left + r * im.width, b: im.top + b * im.height }
  const board = document.querySelector('.mo [data-region="board"]').getBoundingClientRect()
  const panel = document.querySelector('.mo .mo-panel').getBoundingClientRect()
  if (box.l < board.left - 0.5 || box.r > board.right + 0.5 || box.t < board.top - 0.5 || box.b > board.bottom + 0.5) out.push(`cut off: ${JSON.stringify(box)} in ${JSON.stringify(board)}`)
  if (box.r > panel.left + 0.5 && box.l < panel.right - 0.5 && box.b > panel.top + 0.5 && box.t < panel.bottom - 0.5) out.push('under the panel')
  // each label is centered on its row's height, reads at 12 px or more, and stays on screen
  const labels = [...mp[0].querySelectorAll('.mo-mp-lb')]
  const want = Object.entries(scene.labels[size])
  if (labels.length !== want.length) out.push(`${labels.length} labels for ${want.length}`)
  for (const [name, [x, y]] of want) {
    const e = labels.find((q) => q.dataset.level === name)
    if (!e) { out.push(`no label ${name}`); continue }
    const q = e.getBoundingClientRect()
    const at = { x: im.left + x * im.width, y: im.top + y * im.height }
    if (e.textContent !== name.split('-')[0]) out.push(`label ${name} reads ${e.textContent}`)
    if (id === 'L0' ? Math.abs((q.top + q.bottom) / 2 - at.y) > 3 || q.right > at.x + 3 || q.right < at.x - 24 : Math.abs((q.left + q.right) / 2 - at.x) > 3 || q.top < at.y - 3 || q.top > at.y + 24) out.push(`label ${name} is off its row (${JSON.stringify(q)} for ${JSON.stringify(at)})`)
    if (parseFloat(getComputedStyle(e).fontSize) < 12) out.push(`label ${name} under 12 px`)
    if (q.left < board.left || q.top < board.top || q.right > board.right || q.bottom > board.bottom) out.push(`label ${name} is cut off`)
  }
  return out
}
async function mapArtRows(s, tag, id) {
  const faults = await s.eval(artFaults, { id, scene: SCENES[id] })
  s.ok(faults.length === 0, `${tag}: ${id}'s picture is loaded, true to its shape, whole on screen, and its labels sit on their rows (${faults.join('; ') || 'no faults'}) (D-0055)`)
}
/** Samples the map's stage each frame until `window.__stage.on` is false: how solid the pictures on it are together (1 is one whole picture, 0 an
 *  empty stage). Each picture counts only when its images are loaded. Runs in the page; read `window.__stage` after. */
const stageFilm = () => {
  const out = (window.__stage = { on: true, frames: 0, low: 1, ids: [] })
  const step = () => {
    if (document.querySelector('.mo')?.dataset.moView === 'map') {
      let clear = 1
      for (const mp of document.querySelectorAll('.mo .mo-mapboard .mo-mp')) {
        if (![...mp.querySelectorAll('img')].every((i) => i.complete && i.naturalWidth > 0) || !mp.getClientRects().length) continue
        clear *= 1 - Number(getComputedStyle(mp).opacity) * Number(getComputedStyle(mp.querySelector('.mo-mp-pic')).opacity)
        if (!out.ids.includes(mp.dataset.lesson)) out.ids.push(mp.dataset.lesson)
      }
      out.frames++
      out.low = Math.min(out.low, 1 - clear)
    }
    if (out.on) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
// ---- end fix20

async function mapCase(s, size, tier, rowCount) {
  const tag = `${size} ${tier}`
  const desk = sizeOf(size).width > 880
  const portraitPhone = !desk && sizeOf(size).height >= 500
  const want = (full, lite) => (tier === 'full' ? full : tier === 'lite' ? lite : 0)

  // ---- a first visit (§9.5, §9.14 "Map"): the ready check is the one target, the placement buttons are there
  await mapOpen(s, tier, [])
  await s.wait(1500)
  let m = await mapState(s)
  s.ok(m.rows.length === rowCount && m.rows.filter((r) => r.next).map((r) => r.id).join() === 'L0', `${tag}: ${rowCount} rows (map/model.ts ROW_IDS), the ready check is the one Up next (${m.rows.length} rows; Up next ${m.rows.filter((r) => r.next).map((r) => r.id)})`)
  s.ok(m.target === 'L0' && m.cue === 'next', `${tag}: the Start button on the ready check is the target (${m.target}, cue ${m.cue})`)
  s.ok(m.glow, `${tag}: the glow sits on the Start button`)
  s.ok(m.inView, `${tag}: the ready check's Start is on screen on a first visit`)
  s.ok(m.hand === desk, `${tag}: the hand ${desk ? 'pokes the Start button on desktop' : 'stays away on a phone'} (${m.hand})`)
  s.ok(m.picture === 'L0', `${tag}: the tray shows the ready check's picture (${m.picture})`)
  // 221 px at 390 x 664 (Sam's answers 2026-12-24, "Phone picture height", docs/mo-rethink/DIRECTION.md; was 150)
  const strip = size === '390x664' ? 221 : sizeOf(size).height < 600 ? 150 : (sizeOf(size).height * 221) / 664
  if (portraitPhone) s.ok(Math.abs(m.board - strip) <= 1, `${tag}: the map's board is the ${Math.round(strip)} px strip (${m.board})`)
  s.ok(!m.sideways, `${tag}: no sideways scroll on the map`)
  s.ok(await s.eval(() => document.querySelectorAll('.mo .mo-place [data-act^="place-"]').length === 2), `${tag}: the two placement buttons show on a first visit`)
  if (tier === 'still') s.ok(m.anims.length === 0, `${tag}: Still: no animation on the map (${m.anims.slice(0, 4)})`)
  // Lite keeps the Up next hop (§9.5, DS §6.4) and the picture rests (design r1; the electrons are part of the image
  // since D-0055, so the row reads the whole picture where it read .mo-mp-electrons)
  if (tier === 'lite') s.ok((await s.eval(() => document.querySelector('.mo .mo-mp')?.getAnimations({ subtree: true }).length ?? -1)) === 0, `${tag}: Lite: the picture's electrons do not bob`)
  // ---- fix20 (D-0055): the rendered pictures
  await mapArtRows(s, tag, 'L0')
  const got = await s.eval(() => performance.getEntriesByType('resource').map((e) => e.name.split('/').pop()).filter((n) => /^L\d+.*\.webp/.test(n)))
  s.ok(got.length === 1 && got[0].startsWith(`L0-${desk ? 'desk' : 'phone'}`), `${tag}: the map loads only the picture it shows (${got.join(', ')}) (D-0055)`)
  if (size === '390x664') {
    const f = await s.eval(() => {
      const q = (x) => document.querySelector(x).getBoundingClientRect()
      const [card, start, list] = [q('.mo .mo-maprow .mo-rowcard'), q('.mo .mo-start'), q('.mo .mo-map')]
      return { card: card.top >= list.top && card.bottom <= list.bottom + 0.5, start: start.top >= list.bottom - 0.5 && start.bottom <= innerHeight, scroll: document.querySelector('.mo .mo-map').scrollTop }
    })
    s.ok(f.card && f.start && f.scroll === 0, `${tag}: Start and the first lesson card fit under the picture with nothing scrolled (${JSON.stringify(f)}) (Sam's answers 2026-12-24, "Phone picture height")`)
  }
  // ---- end fix20
  await s.press('.mo [data-cue="next"]')
  s.ok((await s.eval(() => window.__mo.store.getState().lesson)) === 'L0', `${tag}: a real press on Start opens the ready check`)

  // ---- lessons 0 to 3 finished: statuses, links, the lock line (§9.4, §9.5)
  await mapOpen(s, tier, upTo(3))
  await s.wait(1200)
  m = await mapState(s)
  const by = Object.fromEntries(m.rows.map((r) => [r.id, r]))
  s.ok(['L0', 'L1', 'L2', 'L3'].every((id) => by[id].status === 'finished') && by.L4.next && m.target === 'L4', `${tag}: L0 to L3 finished, L4 Up next and the target`)
  s.ok(by.L5.status === 'uses' && /Uses Lesson 4/.test(by.L5.pill), `${tag}: L5 says it uses Lesson 4 (${by.L5.pill})`)
  s.ok(m.links.build === '0' && m.links.practice === '1', `${tag}: free build open, practice locked (${JSON.stringify(m.links)})`)
  // MF2 (design r2): every status pill sits inside its card
  const pillsOut = await s.eval(() => [...document.querySelectorAll('.mo .mo-maprow')].filter((r) => {
    const p = r.querySelector('.mo-pill')?.getBoundingClientRect()
    const c = r.querySelector('.mo-rowcard').getBoundingClientRect()
    return p && (p.left < c.left - 0.5 || p.right > c.right + 0.5 || p.top < c.top - 0.5 || p.bottom > c.bottom + 0.5)
  }).map((r) => r.dataset.lesson))
  s.ok(pillsOut.length === 0, `${tag}: every status pill sits inside its card (${pillsOut.join(',')})`)
  // ---- W6-C (W6-L23; w5-mmap-design-r2.md): each green rail piece sits on the rail, centered on the nodes, so a phone
  // shows one line, not two side by side
  const railX = await s.eval(() => {
    const mid = (r) => r.left + r.width / 2
    const node = mid(document.querySelector('.mo .mo-maprow .mo-node').getBoundingClientRect())
    return { node, segs: [...document.querySelectorAll('.mo .mo-rail-seg[data-on]')].map((e) => Math.round((mid(e.getBoundingClientRect()) - node) * 10) / 10) }
  })
  s.ok(railX.segs.length > 0 && railX.segs.every((d) => Math.abs(d) <= 1), `${tag}: the green rail is centered on the nodes (offsets ${railX.segs.join(',')}) (W6-L23)`)
  // ---- W6-C (W6-L22; w5-mmap-design-r2.md major): a row's press eases on t.press; only the Up next lift takes t.slide
  if (tier === 'full') {
    const press = await s.eval(() => {
      const root = getComputedStyle(document.querySelector('.mo'))
      const dur = (v) => parseFloat(v) * (/ms$/.test(v.trim()) ? 1 : 1000)
      const row = document.querySelector('.mo .mo-maprow:not([data-next]) .mo-rowcard')
      return { row: row ? dur(getComputedStyle(row).transitionDuration.split(',')[0]) : -1, press: dur(root.getPropertyValue('--t-press')) }
    })
    s.ok(press.row === press.press && press.press > 0, `${tag}: a map row's press moves in t.press (${press.row} ms, t.press ${press.press} ms) (W6-L22)`)
  }
  // ---- end W6-C
  await s.aim('.mo .mo-link[data-v="practice"]')
  const before = await s.eval(() => [document.querySelector('.mo [data-region="board"]').getBoundingClientRect().top, document.querySelector('.mo .mo-maprow').getBoundingClientRect().top])
  await s.press('.mo .mo-link[data-v="practice"]', { after: 60 })
  const line = await s.eval(() => ({ text: document.querySelector('.mo .mo-lockline p')?.textContent ?? '', moved: [document.querySelector('.mo [data-region="board"]').getBoundingClientRect().top, document.querySelector('.mo .mo-maprow').getBoundingClientRect().top], view: window.__mo.store.getState().mode }))
  s.ok(/Practice opens after Lesson 4/.test(line.text) && line.view === 'lessons', `${tag}: a locked link shows its lock line and does not switch (${line.text.slice(0, 40)})`)
  s.ok(line.moved[0] === before[0] && line.moved[1] === before[1], `${tag}: the lock line moves nothing (${before} -> ${line.moved})`)
  await s.wait(tier === 'still' ? 50 : 450)
  await s.press('.mo .mo-lockline [data-act="lock-go"]')
  s.ok((await s.eval(() => window.__mo.store.getState().lesson)) === 'L4', `${tag}: the lock line's "Go to Lesson 4" opens Lesson 4`)

  // ---- W6-C (W6-L21, lead ruling 2026-12-09): the map links to Waves next to free build and practice; it opens after
  // Lesson 1, its screen opens on a real press, and the screen's back link returns to the map
  await mapOpen(s, tier, ['L0'])
  await s.wait(1200)
  const wLocked = await s.eval(() => document.querySelector('.mo .mo-link[data-act="link"][data-v="waves"]')?.dataset.locked ?? null)
  if (wLocked === '1') {
    await s.press('.mo .mo-link[data-v="waves"]', { after: 60 })
    const wl = await s.eval(() => ({ text: document.querySelector('.mo .mo-lockline p')?.textContent ?? '', mode: window.__mo.store.getState().mode }))
    s.ok(/Waves opens after Lesson 1/.test(wl.text) && wl.mode === 'lessons', `${tag}: before Lesson 1 the Waves link is locked and says when it opens (${wl.text.slice(0, 40)}) (W6-L21)`)
  } else s.ok(false, `${tag}: before Lesson 1 the map has a locked Waves link (${wLocked}) (W6-L21)`)
  await mapOpen(s, tier, upTo(3))
  await s.wait(1200)
  const wOpen = await s.eval(() => document.querySelector('.mo .mo-link[data-act="link"][data-v="waves"]')?.dataset.locked ?? null)
  s.ok(wOpen === '0', `${tag}: after Lesson 1 the map's Waves link is open (${wOpen}) (W6-L21)`)
  if (wOpen === '0') {
    await s.press('.mo .mo-link[data-v="waves"]', { after: 1200 })
    const ws = await s.eval(() => ({ mode: window.__mo.store.getState().mode, screen: window.__mo.store.getState().screen, panel: !!document.querySelector('.mo [data-region="panel"] [data-screen="waves"]') }))
    s.ok(ws.mode === 'waves' && ws.screen === 'waves' && ws.panel, `${tag}: a press on the Waves link opens the Waves screen (${JSON.stringify(ws)}) (W6-L21)`)
    await s.press('.mo [data-region="panel"] [data-act="map"]', { after: 1200 })
    const back = await s.eval(() => ({ mode: window.__mo.store.getState().mode, lesson: window.__mo.store.getState().lesson, view: document.querySelector('.mo').dataset.moView }))
    s.ok(back.mode === 'lessons' && back.lesson === null && back.view === 'map', `${tag}: the Waves screen's back link returns to the map (${JSON.stringify(back)}) (W6-L21)`)
  }
  // ---- end W6-C

  // ---- H9: Lesson 4's gate closes on its second clean try (§9.6, DS §5.2, T-SHOT)
  await mapOpen(s, tier, upTo(3))
  await closeGate(s, { lesson: 'L4', entries: ['h2-p1', 'he2'] })
  const h9 = await followChain(s, ['H9'])
  const st9 = h9.seen.H9
  s.ok(st9 && st9.version === (tier === 'still' ? 'end' : 'full') && st9.cuts === (tier === 'lite' ? 'lite' : 'none'), `${tag}: __mo.shot() reports H9 ${st9?.version} cuts ${st9?.cuts}`)
  // (MO rethink R2: H9's beats are DIRECTION.md §4 M8's, typed in ui/shots.ts (SEAMS.md): C 1820, D 2000. Before: C 1000,
  // D 1500. Approved in "Sam's answers" (2026-12-11) in plan/rethink/DIRECTION.md, "R2's beat rows" (1))
  if (tier !== 'still') beatsOk(s, tag, 'H9', rel(st9), { B: 320, C: 1820, D: 2000, end: 2400 })
  s.ok(h9.paper === want(74, 37), `${tag}: H9 throws ${want(74, 37)} paper pieces (${h9.paper})`)
  const inView = () => s.eval(() => {
    const r = document.querySelector('.mo .mo-donemain').getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    return r.top >= 0 && r.bottom <= innerHeight && !!hit?.closest('.mo-donemain')
  })
  s.ok(await inView(), `${tag}: H9's main button is on screen at its end frame with no scroll by the student`)
  // MF4 (design r2): the head's check, the merged bar and the main button all in view at the end frame
  const endView = await s.eval(() => {
    const sc = document.querySelector('.mo .mo-scroll').getBoundingClientRect()
    const vis = (sel) => {
      const r = document.querySelector(sel)?.getBoundingClientRect()
      return !!r && r.height > 0 && r.top >= Math.max(0, sc.top) - 1 && r.bottom <= Math.min(innerHeight, sc.bottom) + 1
    }
    return { chip: vis('.mo .mo-donechip'), bar: vis('.mo .mo-mergebar'), main: vis('.mo .mo-donemain') }
  })
  s.ok(endView.chip && endView.bar && endView.main, `${tag}: H9's end frame shows the check, the bar and the main button (${JSON.stringify(endView)})`)
  // ---- W6 fix-map (w6-design.md major 11): the main button and its glow ring (kit .mb-halo: the box plus a 5.5 px
  // ring) stay clear of the end line, so the line saying what the student finished can be read (at 844 x 340 the ring
  // sat over its second line)
  const clear = await s.eval(() => {
    const end = document.querySelector('.mo .mo-doneend')?.getBoundingClientRect()
    const main = document.querySelector('.mo .mo-donemain')?.getBoundingClientRect()
    const halo = document.querySelector('.mo .mb-fx .mb-halo.is-on')?.getBoundingClientRect()
    const ring = halo ? halo.top - 5.5 : null
    return { end: end && Math.round(end.bottom * 10) / 10, main: main && Math.round(main.top * 10) / 10, ring: ring === null ? null : Math.round(ring * 10) / 10 }
  })
  s.ok(clear.end !== null && clear.main !== null && clear.ring !== null && clear.end <= clear.main && clear.end <= clear.ring, `${tag}: H9's end line sits clear of the main button and its glow ring (line ends ${clear.end}, ring from ${clear.ring}, button from ${clear.main}) (w6-design major 11)`)
  // ---- end W6 fix-map
  const d9 = await s.eval(() => ({ rows: document.querySelectorAll('.mo .mo-donetable tbody tr').length, line: document.querySelector('.mo .mo-doneend')?.textContent ?? '', bar: getComputedStyle(document.querySelector('.mo .mo-mergebar')).opacity, chip: getComputedStyle(document.querySelector('.mo .mo-donechip')).opacity, cue: window.__mo.cue() }))
  s.ok(d9.rows === 2 && /Lesson 4 finished: you found the bond order of H2\+ and He2/.test(d9.line.replace(/−/g, '-')), `${tag}: the done table lists H2+ and He2 and the end line names them (${d9.rows}, ${d9.line})`)
  s.ok(d9.bar === '1' && d9.chip === '1' && d9.cue === 'next', `${tag}: end frame: the merged bar, the mint check and the main button the target (${JSON.stringify(d9)})`)
  // ruling 1 (code review B6): the gate's lesson is saved through onSolved, so the shell's list holds it
  await s.wait(300)
  const saved = await s.eval((key) => JSON.parse(localStorage.getItem(key) ?? '[]'), MAP_KEY)
  s.ok(saved.includes('L4'), `${tag}: the finished lesson is saved (${saved.join(',')})`)
  await s.eval(stageFilm) // fix20
  await s.press('.mo .mo-donequiet[data-act="map"]', { after: 0 })
  // MF1 (design r2 blocker): through H9's map part no Finished row shows a Start, and a lifted row's pill reads Up next
  const film = []
  let ghosts = 0
  for (let k = 0; k < 30; k++) {
    const f = await s.eval(() => ({
      rows: [...document.querySelectorAll('.mo .mo-maprow')].map((r) => {
        const st = r.querySelector('.mo-start')
        const shown = !!st && st.isConnected && getComputedStyle(st).opacity !== '0' && !st.classList.contains('is-gone')
        return { id: r.dataset.lesson, status: r.dataset.status, start: shown, next: !!r.dataset.next, pill: r.querySelector('.mo-pill')?.textContent ?? '' }
      }),
      // the painter's leaving copies are drawn in the effects layer: a Start or an old "Uses" pill there is on screen too
      ghosts: [...document.querySelectorAll('.mo .mb-fx > *')].filter((g) => !g.matches('.mb-halo, .mb-finger, .mb-cue-ball, .mb-cue-line, i') && /^Start$|Uses Lesson/.test((g.textContent ?? '').trim()) && Number(getComputedStyle(g).opacity) > 0.2).length,
    }))
    film.push(f.rows)
    ghosts = Math.max(ghosts, f.ghosts)
    await s.wait(40)
  }
  const badStart = film.flat().filter((r) => r.status === 'finished' && r.start).map((r) => r.id)
  const badPill = film.flat().filter((r) => r.next && !/Up next/.test(r.pill)).map((r) => `${r.id}:${r.pill}`)
  s.ok(badStart.length === 0 && ghosts === 0, `${tag}: no Finished row shows a Start in H9's map part (${[...new Set(badStart)].join(',')}; leaving copies ${ghosts})`)
  s.ok(badPill.length === 0, `${tag}: the lifted row's pill reads Up next at every beat (${[...new Set(badPill)].join(',')})`)
  await s.wait(tier === 'still' ? 100 : 300)
  m = await mapState(s)
  const b2 = Object.fromEntries(m.rows.map((r) => [r.id, r]))
  // ---- fix20 (D-0055): the picture changes with Up next and the stage is never empty on the way
  const stage = await s.eval(() => Object.assign(window.__stage, { on: false }))
  s.ok(stage.frames > 10 && stage.low >= 0.4 && stage.ids.at(-1) === 'L5', `${tag}: H9's map part never shows an empty stage (${stage.frames} frames, least ${Math.round(stage.low * 100)}% of a picture, ${stage.ids.join(' to ')})`)
  await mapArtRows(s, tag, 'L5')
  // ---- end fix20
  s.ok(b2.L4.status === 'finished' && b2.L5.next && m.target === 'L5' && m.glow, `${tag}: back on the map, L4 finished and the glow on Lesson 5's Start (${b2.L4.status}, ${m.target}, glow ${m.glow})`)
  s.ok(m.links.practice === '0', `${tag}: finishing Lesson 4 unlocks practice on the map`)
  s.ok(m.inView, `${tag}: after the map's scroll, Lesson 5's Start is on screen with no scroll by the student`)

  // ---- a skip (DS §5.1): one press on the panel during H9's B lands on C's end and runs D in 200 ms
  if (tier !== 'still') {
    await closeGate(s, { lesson: 'L5', entries: ['h2-p1', 'he2'] })
    await s.wait(500)
    const p = await s.eval(() => {
      const r = document.querySelector('.mo .mo-donehead').getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    })
    await s.tapAt(p, '.mo [data-region="panel"]', { after: 0 })
    const sk = await followChain(s, ['H9'], 2000)
    const k = sk.seen.H9
    s.ok(k?.skipped && k.endedAt - k.beats.D <= 260, `${tag}: a press in B skips H9 to C's end and D ends ${Math.round(k?.endedAt - k?.beats.D)} ms later`)
    const early = await s.eval(() => ({ shut: document.querySelector('.mo .mo-donemain')?.disabled, t: performance.now() - window.__mo.shot().beats.D }))
    s.ok(early.shut === true || early.t >= 430, `${tag}: after a skip the main button stays shut until 450 ms after the press (live at ${Math.round(early.t)} ms)`)
    await s.wait(300)
    await s.press('.mo .mo-donemain')
    s.ok((await s.eval(() => window.__mo.store.getState().lesson)) === 'L6', `${tag}: after the skip the main button opens Lesson 6`)
  }

  // ---- "Practice again" (§9.5, §9.6 H9.again)
  await mapOpen(s, tier, upTo(5))
  await s.eval(() => {
    const st = window.__mo.store
    st.set({ ...st.getState(), refresher: { ...st.getState().refresher, again: ['L3'] } })
  })
  await s.wait(900)
  m = await mapState(s)
  s.ok(m.rows.find((r) => r.id === 'L3').status === 'again' && m.target === 'L3', `${tag}: a Practice again lesson shows its pill and takes the glow (${m.target})`)
  await s.press('.mo [data-cue="next"]')
  const ag = await s.eval(() => ({ lesson: window.__mo.store.getState().lesson, phase: window.__mo.store.getState().ladder.main?.phase }))
  s.ok(ag.lesson === 'L3' && ag.phase === 'independent', `${tag}: Practice again opens Lesson 3's independent part (${JSON.stringify(ag)})`)
  await s.wait(900)
  await s.eval(() => {
    const st = window.__mo.store
    const g = st.getState()
    st.set({ ...g, entry: null, species: null, ladder: { main: { ...g.ladder.main, known: true } }, refresher: { ...g.refresher, again: [] } })
  })
  const ha = await followChain(s, ['H9.again'], 3000)
  s.ok(ha.seen['H9.again'] && ha.paper === want(14, 7), `${tag}: H9.again plays with ${want(14, 7)} pieces (${ha.seen['H9.again']?.name}, ${ha.paper})`)
  if (tier !== 'still') beatsOk(s, tag, 'H9.again', rel(ha.seen['H9.again']), { C: 0, D: 500, end: 900 })

  // ---- "I've done this before" (H9.chips): the gate closes after an independent start, and the map pops the chip
  await mapOpen(s, tier, upTo(5))
  await closeGate(s, { lesson: 'L6', entries: ['item:p-pair'], start: 'independent' })
  const ch = await followChain(s, ['H9.chips'], 3000)
  await s.wait(200)
  m = await mapState(s)
  s.ok(ch.seen['H9.chips'] && m.view === 'map' && m.rows.find((r) => r.id === 'L6').status === 'finished' && ch.paper === 0, `${tag}: a test-out pops Lesson 6's chip on the map with no paper (${ch.seen['H9.chips']?.name}, ${m.view})`)
  if (tier !== 'still') beatsOk(s, tag, 'H9.chips', rel(ch.seen['H9.chips']), { end: 360 })

  // ---- the placement run (ladder §5): the ready check first, then P1's tests one entry at a time; a miss sends the
  // student to the lesson that owns the step and marks only the lessons whose whole gate came before it
  await mapOpen(s, tier, [])
  await s.press('.mo [data-act="place-check"]')
  s.ok((await s.eval(() => window.__mo.store.getState().lesson)) === 'L0', `${tag}: "Check what I know" starts with the ready check`)
  await s.eval(() => {
    const st = window.__mo.store
    const g = st.getState()
    const set = (known) => ({ phase: 'independent', streak: { count: 2, on: [] }, coverage: [], known })
    st.set({ ...g, ladder: { valence: set(false), shapes: set(false), boxes: set(false) } })
    st.set({ ...st.getState(), solved: [...g.solved, 'L0'], ladder: { valence: set(true), shapes: set(true), boxes: set(true) } })
  })
  await s.wait(100)
  let pr = await s.eval(() => ({ lesson: window.__mo.store.getState().lesson, entry: window.__mo.store.getState().entry }))
  s.ok(pr.lesson === 'L1' && pr.entry === 'item:F1-I', `${tag}: after the ready check, P1 opens its first phase picture (${JSON.stringify(pr)})`)
  // seam 7: through M-FOUND's opener, on its screen, with the setup pinned; and seam 8: the probe flag is up
  const f1 = await s.eval(() => ({ screen: window.__mo.store.getState().screen, setup: window.__mo.store.getState().draft.setup?.value, probe: document.querySelector('.mo').dataset.moProbe }))
  s.ok(!!f1.screen && ['same+', 'same-', 'anti-l', 'anti-r'].includes(f1.setup) && f1.probe === 'P1', `${tag}: P1's picture opens on M-FOUND's screen with a pinned setup and the probe flag (${JSON.stringify(f1)})`)
  // a clean first picture, then a miss on the second
  const answerAndLeave = (right) =>
    s.eval((right) => {
      const st = window.__mo.store
      const g = st.getState()
      st.set({ ...g, answers: { 'item:F1-I': { tries: 1, right, answer: null, given: false } } })
      st.set({ ...st.getState(), entry: 'item:next', answers: {} })
    }, right)
  await answerAndLeave(true)
  await s.wait(100)
  pr = await s.eval(() => ({ lesson: window.__mo.store.getState().lesson, entry: window.__mo.store.getState().entry }))
  s.ok(pr.entry === 'item:F1-I', `${tag}: a clean test moves to the next one (${JSON.stringify(pr)})`)
  await answerAndLeave(false)
  await s.wait(150)
  pr = await s.eval(() => ({ lesson: window.__mo.store.getState().lesson, solved: window.__mo.store.getState().solved }))
  s.ok(pr.lesson === 'L1' && !pr.solved.includes('L1'), `${tag}: a missed picture sends the student to Lesson 1 and marks nothing (${JSON.stringify(pr)})`)

  // ---- L14's gate: H9.lead then H10 (§9.6, DS §5.2, T-SHOT, gate G2-02)
  await mapOpen(s, tier, upTo(13))
  const gateAt = await closeGate(s, { lesson: 'L14', entries: ['o2'] })
  const chain = followChain(s, ['H9.lead', 'H10'], 6000)
  if (tier !== 'still') {
    await s.wait(700)
    const early10 = await s.eval(() => ({ line: getComputedStyle(document.querySelector('.mo .mo-doneend')).opacity, btn: getComputedStyle(document.querySelector('.mo .mo-donebtns')).opacity }))
    s.ok(early10.line === '0' && early10.btn === '0', `${tag}: H10's line and button wait for their own beats (at 700 ms: ${JSON.stringify(early10)})`)
  }
  const h10 = await chain
  const lead = h10.seen['H9.lead']
  const ten = h10.seen.H10
  // in Still both are end frames drawn in one frame, so the poll may see only H10
  s.ok(tier === 'still' ? !!ten : !!lead && !!ten, `${tag}: L14's gate plays H9.lead then H10 (${Object.keys(h10.seen)})`)
  if (tier !== 'still' && lead && ten) {
    s.ok(Math.abs(lead.startedAt - gateAt) < 80 && Math.abs(ten.startedAt - lead.startedAt - 320) <= 40, `${tag}: H10 starts 320 ms after H9.lead (${Math.round(ten.startedAt - lead.startedAt)})`)
    beatsOk(s, tag, 'H10', rel(ten), { B: 400, C: 1540, D: 2040, end: 2640 })
  }
  s.ok(h10.paper === want(40, 20), `${tag}: one burst of ${want(40, 20)} paper on L14's gate (${h10.paper})`)
  await s.wait(500)
  const lu = await s.eval(() => {
    const host = document.querySelector('.mo .mo-lineup-host').getBoundingClientRect()
    const list = document.querySelector('.mo .mo-lineup')
    const pairs = [...document.querySelectorAll('.mo .mo-lu-pair')].map((p) => ({ key: p.dataset.key, rings: p.querySelectorAll('.mo-lu-ring').length, box: p.getBoundingClientRect(), label: p.querySelector('.mo-lu-label'), opacity: getComputedStyle(p).opacity }))
    const inside = (b) => b.left >= host.left - 1 && b.right <= host.right + 1 && b.top >= host.top - 1 && b.bottom <= host.bottom + 1
    const overlap = pairs.some((a, i) => pairs.some((b, j) => j > i && a.box.left < b.box.right - 1 && b.box.left < a.box.right - 1 && a.box.top < b.box.bottom - 1 && b.box.top < a.box.bottom - 1))
    return {
      layout: list?.dataset.layout, d: Number(list?.dataset.d), n: pairs.length,
      rings: pairs.filter((p) => p.rings).map((p) => `${p.key}:${p.rings}`).join(),
      inside: pairs.every((p) => inside(p.box)), overlap, shown: pairs.every((p) => p.opacity === '1'),
      labels: pairs.every((p) => p.label.scrollWidth <= p.label.clientWidth + 1),
      done: document.querySelectorAll('.mo .mo-donetable').length, line: document.querySelector('.mo .mo-doneend')?.textContent,
      button: document.querySelector('.mo .mo-donemain')?.disabled === false,
    }
  })
  console.log(`  ${tag}: lineup ${lu.layout} d ${lu.d}`)
  // MF3 (design r2): a tray floor is visible behind the lineup at H10's end
  const floor = await s.eval(() => {
    const f = document.querySelector('.mo .mo-maptray-floor')
    const t = document.querySelector('.mo .mo-maptray')
    const lu = document.querySelector('.mo .mo-lineup')?.getBoundingClientRect()
    if (!f || !t || !lu) return { ok: false }
    const r = f.getBoundingClientRect()
    const cs = getComputedStyle(t)
    const cx = lu.left + lu.width / 2
    const cy = lu.top + lu.height / 2
    return { ok: cs.visibility === 'visible' && Number(cs.opacity) === 1 && getComputedStyle(document.querySelector('.mo .mo-mapboard')).display !== 'none' && cx > r.left && cx < r.right && cy > r.top && cy < r.bottom, vis: cs.visibility }
  })
  s.ok(floor.ok, `${tag}: the tray floor is visible behind H10's lineup (${JSON.stringify(floor)})`)
  s.ok(lu.n === 10 && lu.shown && lu.rings === 'b2:2,o2:2', `${tag}: ten pairs landed, rings only on B2 and O2 (${lu.n}, ${lu.rings})`)
  s.ok(lu.layout === (desk ? 'rows' : 'columns'), `${tag}: lineup in ${desk ? 'rows' : 'columns'} (${lu.layout}, d ${lu.d})`)
  s.ok(lu.inside && !lu.overlap && lu.labels, `${tag}: every pair inside the floor, none overlapping, every label fits`)
  s.ok(lu.done === 0 && /You finished all 14 lessons/.test(lu.line ?? '') && lu.button, `${tag}: no done table on L14, the module line, Open practice live`)
  s.ok(await inView(), `${tag}: Open practice is on screen at H10's end frame`)
  await s.press('.mo .mo-donemain')
  s.ok((await s.eval(() => window.__mo.store.getState().mode)) === 'practice', `${tag}: Open practice opens the Practice tab`)

  // ---- M-MAP fix round 1
  // a finished module: the practice link carries the glow (learning M4)
  await mapOpen(s, tier, upTo(14))
  await s.wait(900)
  m = await mapState(s)
  s.ok(m.cue === 'next' && (await s.eval(() => !!document.querySelector('.mo .mo-link[data-v="practice"][data-cue="next"]'))) && m.glow, `${tag}: with every lesson finished, Open practice carries the glow`)
  // ---- W6 fix-map (w6-design.md major 9): the tray's lineup picture (map/picture.ts L14) draws ten pairs, two atoms
  // each in order; each pair's box (both balls and their letters) overlaps no other pair's box
  // read from the list the image is rendered from, at the image's place on screen (D-0055; was the SVG's .mo-mp-atom)
  await mapArtRows(s, tag, 'L14')
  const lp = await s.eval((atoms) => {
    const im = document.querySelector('.mo .mo-mp[data-lesson="L14"]:not(.is-leaving) .mo-mp-img')?.getBoundingClientRect()
    if (!im) return { n: 0, hits: [] }
    const boxOf = (a) => ({ l: im.left + (a.x - a.r) * im.width, r: im.left + (a.x + a.r) * im.width, t: im.top + a.y * im.height - a.r * im.width, b: im.top + a.y * im.height + a.r * im.width })
    const pairs = []
    for (let i = 0; i + 1 < atoms.length; i += 2) {
      const rs = [boxOf(atoms[i]), boxOf(atoms[i + 1])]
      pairs.push({ name: atoms[i].el + '2', l: Math.min(...rs.map((r) => r.l)), r: Math.max(...rs.map((r) => r.r)), t: Math.min(...rs.map((r) => r.t)), b: Math.max(...rs.map((r) => r.b)) })
    }
    const hits = []
    pairs.forEach((a, i) => pairs.forEach((b, j) => { if (j > i && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5) hits.push(`${a.name}/${b.name}`) }))
    return { n: pairs.length, hits }
  }, SCENES.L14.objects.filter((o) => o.kind === 'atom'))
  s.ok(lp.n === 10 && lp.hits.length === 0, `${tag}: the map's lineup picture draws 10 pairs and no two overlap (${lp.n} pairs; overlapping ${lp.hits.join(',') || 'none'}) (w6-design major 9)`)
  // ---- end W6 fix-map
  // a finished lesson done again closes on its end frame with no paper (code review H4)
  await closeGate(s, { lesson: 'L4', entries: ['h2-p1', 'he2'] })
  const re = await followChain(s, ['H9'], 3000)
  s.ok(re.seen.H9?.version === 'end' && re.paper === 0, `${tag}: a finished lesson done again plays H9's end frame with no paper (${re.seen.H9?.version}, ${re.paper})`)
  // Enter on the live main button is the button's, not the kit's skip key (code review M1, design blocker)
  await s.wait(400)
  let focused = false
  for (let i = 0; i < 12 && !focused; i++) {
    await s.key('Tab')
    focused = await s.eval(() => document.activeElement?.classList.contains('mo-donemain') ?? false)
  }
  if (focused) await s.key('Enter')
  await s.wait(200)
  s.ok(focused && (await s.eval(() => window.__mo.store.getState().lesson)) === null, `${tag}: Tab to the done screen's main button (Back to all lessons) and Enter presses it (focused ${focused})`)

  // the nudge and the test-out (ladder §2.5, §2.6; code review H1): Lesson 4 with Lesson 3 unfinished
  // The buttons are read on every frame from before the press, and the page notes whether the button was live when the
  // early press came down: on a loaded machine a press can come after the 0.7 s, and that one says nothing about the
  // wait, so the lesson is opened again (5 tries; with no early press the rows fail). A button that is live from the
  // start is in the recorder's first look, so it fails there
  const nudge = { text: '', shut: false, early: false, tries: 0 }
  while (!nudge.early && nudge.tries < 5) {
    nudge.tries++
    await mapOpen(s, tier, upTo(2))
    await s.eval(() => {
      const seen = (window.__nudge = [])
      window.__nudgeDown = []
      document.addEventListener('pointerdown', () => {
        const b = document.querySelector('.mo .mo-mapnote [data-act="test"]')
        if (b) window.__nudgeDown.push(b.disabled)
      }, true)
      const t0 = performance.now()
      const frame = () => {
        const b = [...document.querySelectorAll('.mo .mo-mapnote button')]
        const off = b.map((x) => x.disabled)
        if (b.length && JSON.stringify(seen.at(-1)?.off) !== JSON.stringify(off)) seen.push({ off, t: Math.round(performance.now() - t0) })
        if (performance.now() - t0 < 12000) requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
    await s.press('.mo .mo-rowcard[data-v="L4"]', { after: 0 })
    nudge.text = await s.eval(() => document.querySelector('.mo .mo-mapnote')?.textContent ?? '')
    // the nudge's buttons take presses 0.7 s after the lesson opens: an earlier real press does nothing
    await s.press('.mo .mo-mapnote [data-act="test"]', { after: 60 })
    nudge.early = await s.eval(() => window.__nudgeDown[0] === true)
    nudge.shut = nudge.early && (await s.eval(() => window.__mo.store.getState().lesson)) === 'L4'
  }
  s.ok(/Lesson 4 starts from filled diagrams/.test(nudge.text) && /Try 2 fills/.test(nudge.text) && /Go to Lesson 3/.test(nudge.text), `${tag}: Lesson 4 opens with the nudge (${nudge.text.slice(0, 50)})`)
  s.ok(nudge.shut === true, `${tag}: the nudge's buttons wait 0.7 s (an early press on try ${nudge.tries}: ${nudge.early})`)
  // ---- W6-C (W6-L24; w5-mmap-code.md r3 debt 3): while they wait the buttons look it (disabled), then turn live
  const noteBtns = () => s.eval(() => [...document.querySelectorAll('.mo .mo-mapnote button')].map((b) => b.disabled))
  await s.wait(800)
  const liveLook = await noteBtns()
  const looks = await s.eval(() => window.__nudge)
  const waited = looks.length > 1 ? looks[1].t - looks[0].t : 0
  s.ok(looks.length === 2 && looks[0].off.length === 2 && looks[0].off.every(Boolean) && waited >= 400 && waited <= 1000 && liveLook.length === 2 && liveLook.every((d) => !d), `${tag}: the nudge's buttons are disabled while they wait and live after (${JSON.stringify(looks)} then ${JSON.stringify(liveLook)}) (W6-L24)`)
  // ---- end W6-C
  await s.press('.mo .mo-mapnote [data-act="test"]')
  const to = await s.eval(() => ({ lesson: window.__mo.store.getState().lesson, phase: window.__mo.store.getState().ladder.main?.phase }))
  s.ok(to.lesson === 'L3' && to.phase === 'independent', `${tag}: "Try 2 fills" runs Lesson 3's test-out (${JSON.stringify(to)})`)

  // Practice again says why (learning M3), and the row's name carries its status (learning M5)
  await mapOpen(s, tier, upTo(5))
  await s.eval(() => {
    const st = window.__mo.store
    st.set({ ...st.getState(), refresher: { ...st.getState().refresher, again: ['L3'] } })
  })
  await s.wait(900)
  const ag2 = await s.eval(() => ({ why: document.querySelector('.mo .mo-maprow[data-lesson="L3"] .mo-again-why')?.textContent ?? '', name: document.querySelector('.mo .mo-rowcard[data-v="L3"]')?.getAttribute('aria-label') }))
  s.ok(/wrong on 2 of your last 3/.test(ag2.why) && /Practice again$/.test(ag2.name ?? ''), `${tag}: the Practice again row says why, and its name ends with its status (${ag2.name})`)
  m = await mapState(s)
  s.ok(m.inView, `${tag}: the Practice again row's Start is on screen`)

  // leaving a probe mid-test is not a miss: the map stays, nothing opens, the probe ends (ruling 3; code review B3, B4)
  await mapOpen(s, tier, [])
  await s.press('.mo [data-act="place-check"]')
  // the student leaves the ready check for the map (setup through the store: All lessons is M-GUIDED's button)
  await s.eval(() => window.__mo.store.set({ ...window.__mo.store.getState(), mode: 'lessons', lesson: null, entry: null, species: null, step: null }))
  await s.wait(300)
  const ab = await s.eval(() => ({ lesson: window.__mo.store.getState().lesson, probe: document.querySelector('.mo').dataset.moProbe ?? null, view: document.querySelector('.mo').dataset.moView }))
  s.ok(ab.lesson === null && ab.probe === null && ab.view === 'map', `${tag}: leaving the check stays on the map and ends the probe (${JSON.stringify(ab)})`)

  // a second mount of the module starts fresh (code review B5): leave by the back button, come back
  await mapOpen(s, tier, upTo(3))
  await s.press('.mo [data-act="back"]')
  // back to /mo inside the app (the router's own history entry, no reload), so the module mounts a second time
  await s.page.waitForFunction(() => location.pathname === '/', null, { timeout: 5000 }).catch(() => {})
  await s.eval((tier) => {
    window.__mountMark = 1
    history.pushState({}, '', `/mo?fx=${tier}`)
    dispatchEvent(new PopStateEvent('popstate'))
  }, tier)
  await s.page.waitForFunction(() => !!window.__mo && document.querySelector('.mo')?.dataset.moView === 'map', null, { timeout: 15000 }).catch(() => {})
  await s.wait(900)
  const again2 = await s.eval(() => ({ url: location.pathname, rows: document.querySelectorAll('.mo .mo-maprow').length, view: document.querySelector('.mo')?.dataset.moView, sameDocument: window.__mountMark === 1 }))
  s.ok(again2.rows === rowCount && again2.sameDocument, `${tag}: the map draws again on the module's second mount (${JSON.stringify(again2)})`)
}

async function* mapCheck(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, ...PHONE_HEIGHTS]
  const tiers = tiersOf(args[1])
  console.log(`check-mo map (M-MAP) against ${baseUrl()} (${sizes.join(', ')}; ${tiers.join(', ')})`)
  const rowCount = await mapRowCount()
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still' })
      try {
        await mapCase(s, size, tier, rowCount)
      } catch (e) {
        s.failed.push(`${size} ${tier}: ${String(e).split('\n')[0]}`)
        console.log(`  FAIL ${size} ${tier}: ${String(e).split('\n')[0]}`)
      }
      yield s
    }
}
SUBCOMMANDS.map = mapCheck
// ---- end M-MAP

// M-RIGHT (Sam 2026-11-30): `right`, the right answer's moment on every row of the audit table (scratch
// M-RIGHT/audit.md; look-and-motion.md "A right answer"). The rows are every sub-step a student answers, in each form
// (asked, faded), every part judged on its own (a G4.1 level, G5's level counts, a G3c electron, a G7.2 question),
// PR-O2-LEWIS's count, and every ask of every foundations screen (and each label of a label sort), found from the
// module's own flow and judges (loaded through Vite, as check-mo-demo.mjs does). Each row: the store is set to the
// lesson, entry and phase (setup only, MO5), then check-mo-demo's players answer by real input, right, until the row's
// answer is in; scripts/lib/mo-right.mjs reads the moment and `judgeMoment` judges it.
//   MB_URL=http://localhost:5235 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs right [sizes] [tiers] [--only=<row text>]
async function* rightCheck(args) {
  const players = await import('./check-mo-demo.mjs')
  const { watchRight, judgeMoment, rowOf, rightRows, setRow, playTo, finishMoment, readCue, cueClear, placeFor, readPlace } = await import('./lib/mo-right.mjs')
  const { mkdirSync } = await import('node:fs')
  const { join } = await import('node:path')
  const { tmpdir } = await import('node:os')
  // P-CHECKS keeps flags out of the positional arguments, so the row filter is one flag: --only=<row text>
  const onlyFlag = (args.flags ?? []).find((f) => f.startsWith('--only='))
  const only = onlyFlag ? onlyFlag.slice('--only='.length) : null
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, '390x664']
  const tiers = tiersOf(args[1])
  const E = await players.loadEngine()
  const rows = rightRows(E)
  const want = only ? rows.filter((r) => only.split(',').some((o) => r.name.includes(o))) : rows
  console.log(`check-mo right (M-RIGHT) against ${baseUrl()}: ${want.length} of ${rows.length} rows`)
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still' })
      const tag = `${size} ${tier}`
      const dir = join(process.env.MO_RIGHT_OUT ?? join(tmpdir(), 'mo-right'), `${size}-${tier}`)
      mkdirSync(dir, { recursive: true })
      await watchRight(s)
      const R = new players.Run(s, E, tag, dir)
      try {
        await s.goto(`/mo?fx=${tier}`)
        await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
        for (const row of want) {
          // (the PM file's fallback, Sam 2026-12-08 S1: a phone's guided rows move to W6, RW1; not played here: a guided
          // step row, G1a to G7.2, the hand-backs after F2-4 and F2-5, and PR-O2-LEWIS's warm-up count)
          if (s.touch && /^(G\d|item:PR-O2-LEWIS)/.test(row.name)) {
            console.log(`  ${tag} ${row.name}: a guided row on a phone, moved to W6 (RW1)`)
            continue
          }
          await setRow(s, E, row)
          const hit = await playTo(s, R, row, players)
          if (!hit) {
            s.ok(false, `${tag} ${row.name}: the row's right answer never came (${row.L} ${row.entry} ${row.ph}); see ${R.log}`)
            continue
          }
          const ev = await finishMoment(s, row, players.settle)
          if (!ev) {
            s.ok(false, `${tag} ${row.name}: the moment was not recorded`)
            continue
          }
          // the guided panel on a phone, until W6 (PM-2026-12-08-mright-scope, RW1; Sam 2026-12-08 S1): C1 to C3 in
          // judgeMoment, and the cue, pinned-row and belowTap rows below are not run on these rows
          const guidedPhone = !!s.touch && !ev.at?.screen
          const place = guidedPhone && ev.markedInView === null ? placeFor((await readPlace(s)) ?? { line: { top: 0, bottom: Infinity }, lines: [], edge: 0, bottom: 0, t0: 0, max: 0 }) : null
          // (the PM file's fallback: the guided panel on a phone runs as 38e6daa with no moment, so its rows move to W6
          // with it and are not judged here; Sam 2026-12-08 S1)
          if (guidedPhone) {
            console.log(`  ${tag} ${row.name}: a guided row on a phone, moved to W6 (RW1)`)
            continue
          }
          const bad = judgeMoment(ev, tier, { hold: row.hold !== false, guidedPhone, place, noLine: !!row.noLine })
          s.ok(bad.length === 0, `${tag} ${row.name} (${rowOf(ev)}; ${row.L} ${row.entry}): ${bad.join('; ') || 'ok'}`)
          if (bad.length) await R.shot(`fail-${row.name.replace(/[^A-Za-z0-9.-]+/g, '_')}`)
          // R-R3 (PM-2026-12-06-mright C1): on the short phones the why-line and its reveal lines stay whole and the cue
          // below is clear of them, near the panel's bottom edge
          if (tier === 'full' && ['320x568', '375x548', '844x340'].includes(size) && !guidedPhone) {
            // (a reveal line under the why-line may scroll under a pinned Next, D-0050 part 1: here the why-line is whole
            // and the cue is clear of it and of its reveal lines)
            const r = await readCue(s)
            const bad = cueClear({ ...r, lines: r.lines.slice(0, 1) })
            s.ok(bad.length === 0, `${tag} ${row.name}: the why-line whole, the cue clear of it and its reveal lines (${bad.join('; ') || 'ok'})`)
            // W6-A RD1 (PM-2026-12-06-mright §D): no control shows cut under the pinned head after the right answer
            const cut = await cutUnderHead(s)
            s.ok(cut.length === 0, `${tag} ${row.name}: W6 RD1: no control or chip shows cut under the pinned head (${cut.join('; ') || 'ok'})`)
          }
          // (the turn test leaves the row at a new layout: its tap is the other rows' and the other sizes')
          const turned = row.name === 'F2-6 h2-b' && size === '320x568' && tier === 'full'
          if (['F2-6 h2-b', 'F2-6 he2-b'].includes(row.name) && size === '320x568' && tier === 'full') await cueRows(s, `${tag} ${row.name}`, turned ? 'turn' : 'keys')
          // R-R3 C3 (M3): a pinned Next sits in a paper row that reaches the panel's bottom edge: no text piece shows
          // across the panel's width from 12 px above the pinned button down to the panel's visible bottom
          if (tier === 'full' && ['320x568', '375x548', '844x340'].includes(size) && ['F1-5 tap', 'G3c.dir asked'].includes(row.name) && !guidedPhone) {
            const z = await pinnedRow(s)
            if (z) s.ok(z.bad.length === 0, `${tag} ${row.name}: the pinned Next's paper row covers the panel's width down to its bottom edge (text at ${z.bad.slice(0, 4).join(', ') || 'none'}; ${z.n} points)`)
            else s.ok(false, `${tag} ${row.name}: Next is pinned (no pinned Next found)`)
          }
          // D-0050 part 2: where the cue below shows, a real tap on it brings the control the cue's glow is on fully into
          // view, and that control takes the next press
          if (ev.belowHit !== null && ev.belowHit !== undefined && !turned && !guidedPhone) {
            const cueName = await s.eval(() => window.__mo.cue())
            await belowTap(s, `${tag} ${row.name}`)
            // R-R3 C5 (M4): two real presses on the control's + after the tap: it stays whole in view, at most 2 px moved
            if (size === '320x568' && tier === 'full' && ['F2-6 he2-b', 'G4.1 asked'].includes(row.name)) await plusTwice(s, `${tag} ${row.name}`, cueName)
          }
        }
      } catch (e) {
        s.ok(false, `${tag}: ${String(e).split('\n')[0]}`)
      }
      yield s
    }
  await E.close()
}
// ---- W6-A (package A) --------------------------------------------------------------------------------------------
/** RD1: the controls and chips of the panel's scroll that sit part under the pinned pieces' edge (more than 0.5 px each
 *  side of it): a cut sliver. The edge is the lowest sticky piece near the scroll's top, as readPlace reads it. */
async function cutUnderHead(s) {
  return s.eval(() => {
    const sc = document.querySelector('.mo [data-region="panel"] .mo-scroll')
    if (!sc) return []
    const top = sc.getBoundingClientRect().top
    let edge = top
    const sticky = []
    for (const x of sc.querySelectorAll('*')) {
      if (getComputedStyle(x).position !== 'sticky') continue
      sticky.push(x)
      const r = x.getBoundingClientRect()
      if (r.height && r.top <= top + 80) edge = Math.max(edge, r.bottom)
    }
    if (edge <= top + 0.5) return []
    const out = []
    for (const el of sc.querySelectorAll('button, input, [data-cue], .mo-chip, .mo-fpill')) {
      if (sticky.some((x) => x.contains(el)) || el.closest('.mo-footrow')) continue
      const r = el.getBoundingClientRect()
      if (r.height > 2 && r.top < edge - 0.5 && r.bottom > edge + 0.5) out.push(`${el.tagName.toLowerCase()}${el.dataset.cue ? `[${el.dataset.cue}]` : ''} ${Math.round(r.top)}..${Math.round(r.bottom)} at edge ${Math.round(edge)}`)
    }
    return out
  })
}
// ---- end W6-A
/** R-R3 C3: with Next pinned, the hit at 9 points across the panel's width on 5 rows from 12 px above the pinned button
 *  to the panel's visible bottom is never a text piece (a paragraph or panel piece with words, other than the pinned
 *  row and its button). Null when no Next is pinned. */
async function pinnedRow(s) {
  return s.eval(() => {
    const panel = document.querySelector('.mo [data-region="panel"]')
    if (!panel?.hasAttribute('data-mo-pin')) return null
    const sc = panel.querySelector('.mo-scroll')
    const row = sc.querySelector('.mo-footrow') ?? null
    const btn = row?.querySelector('button') ?? sc.querySelector(':scope > .mo-fnext')
    if (!btn) return null
    const b = btn.getBoundingClientRect()
    const pb = panel.getBoundingClientRect()
    const bottom = Math.min(innerHeight, sc.getBoundingClientRect().bottom) - 1
    const top = b.top - 12
    const bad = []
    let n = 0
    for (let j = 0; j < 5; j++) {
      const y = top + ((bottom - top) * j) / 4
      for (let i = 0; i < 9; i++) {
        const x = Math.max(0, pb.left) + 6 + ((Math.min(innerWidth, pb.right) - Math.max(0, pb.left) - 12) * i) / 8
        n++
        const h = document.elementFromPoint(x, y)
        if (!h || (row && row.contains(h)) || btn.contains(h)) continue
        const piece = h.closest('p, li, h3, .mo-piece, [data-right]')
        if (piece && (piece.textContent ?? '').trim()) bad.push(`${Math.round(x)},${Math.round(y)} ${piece.className.slice(0, 24)}`)
      }
    }
    return { n, bad }
  })
}
/** R-R3 C5: after the cue tap, two real presses on the + of the control the glow is on, 400 ms apart; after each the
 *  control is whole in view and its top has moved by at most 2 px. */
async function plusTwice(s, tag, name) {
  // (the control the cue pointed to, by the cue name it had: a press moves the glow on to the next control)
  const read = () => s.eval((n) => {
    const el = document.querySelector(`.mo [data-cue="${n}"]`)
    if (!el) return null
    document.querySelectorAll('[data-mo-probe]').forEach((e) => e.removeAttribute('data-mo-probe'))
    const plus = el.querySelector('[data-fact="plus"], [data-act="inc"], [data-xact="plus"]') ?? el.parentElement?.querySelector('[data-fact="plus"], [data-act="inc"], [data-xact="plus"]')
    plus?.setAttribute('data-mo-probe', '1')
    const b = el.getBoundingClientRect()
    const sc = el.closest('.mo-scroll')
    const bottom = Math.min(innerHeight, sc ? sc.getBoundingClientRect().bottom : innerHeight)
    return { top: b.top, whole: b.top >= 0 && b.bottom <= bottom + 0.5, plus: !!plus }
  }, name)
  const r0 = await read()
  if (!r0?.plus) return s.ok(false, `${tag}: the control the cue points to has a + to press (${JSON.stringify(r0)})`)
  let prev = r0.top
  for (let i = 1; i <= 2; i++) {
    await s.press('[data-mo-probe]', { after: 400 })
    const r = await read()
    s.ok(!!r && r.whole && Math.abs(r.top - prev) <= 2, `${tag}: press ${i} on its +: it stays whole in view where it was (top ${Math.round(prev)} to ${Math.round(r?.top ?? -1)}, whole ${r?.whole})`)
    if (r) prev = r.top
  }
}
/** R-R3 C2, C6 and C7 on F2-6 h2-b at 320x568 Full: the cue's words are the question's, with H₂ drawn as on the panel;
 *  turning the phone and back leaves no cue, or one inside the panel clear of the lines; Tab to the cue and Enter puts
 *  the focus on the control it points to. */
async function cueRows(s, tag, part) {
  const { readCue } = await import('./lib/mo-right.mjs')
  const r = await readCue(s)
  const want = part === 'turn' ? "How many of H₂'s" : "How many of He₂'s"
  s.ok(!!r.cue && r.cue.text.startsWith(want), `${tag}: the cue's words are the question's, "${want}..." (${JSON.stringify(r.cue?.text ?? null)})`)
  if (part === 'keys') return cueKeys(s, tag)
  const [w, h] = [s.size.width, s.size.height]
  for (const [vw, vh] of [[h, w], [w, h]]) {
    await s.page.setViewportSize({ width: vw, height: vh })
    await s.wait(150)
    const q = await readCue(s)
    s.ok(!q.cue || (q.cue.inside && q.cue.meets.length === 0), `${tag}: at ${vw}x${vh} after turning, no cue or one inside the panel clear of the lines (${JSON.stringify(q.cue)})`)
  }
}
/** R-R3 C7: Tab to the cue and Enter puts the focus on the control it points to. */
async function cueKeys(s, tag) {
  let on = false
  // (the focus may already be on the cue: a keyboard user starts there when the control is under the fold)
  on = await s.eval(() => !!document.activeElement?.classList.contains('mo-belowcue'))
  for (let i = 0; i < 40 && !on; i++) {
    await s.key('Tab')
    on = await s.eval(() => !!document.activeElement?.classList.contains('mo-belowcue'))
  }
  if (on) {
    await s.key('Enter')
    await s.wait(300)
  }
  const f = await s.eval(() => { const n = window.__mo.cue(); const el = document.querySelector(`.mo [data-cue="${n}"]`); const a = document.activeElement; return { n, at: a ? `${a.tagName.toLowerCase()}.${[...a.classList].join('.')}` : null, inside: !!el && !!a && (a === el || el.contains(a)) } })
  s.ok(on && f.inside, `${tag}: Tab to the cue and Enter puts the focus on ${f.n} (cue reached ${on}; focus on ${f.at})`)
}
/** D-0050: taps the cue below and checks that the cue's target is then whole in view and takes a press. */
async function belowTap(s, tag) {
  // the cue goes once its control is in view (a panel that grew and placed it again): then the control itself is checked
  const tapped = await s.eval(() => !!document.querySelector('.mo .mo-belowcue'))
  if (tapped) await s.press('.mo .mo-belowcue', { after: 400 })
  const r = await s.eval(() => {
    const groups = { choices: 'choice', levels: 'level', slots: 'slot', axes: 'axis', ps: 'p', atomboxes: 'atombox', labels: 'label', cards: 'card', boxes: 'box' }
    const name = window.__mo.cue()
    const el = name && (document.querySelector(`.mo [data-cue="${name}"]`) ?? (groups[name] ? document.querySelector(`.mo [data-cue^="${groups[name]}:"]`) : null))
    if (!el) return { name, el: false }
    const b = el.getBoundingClientRect()
    const sc = el.closest('.mo-scroll')
    const bottom = Math.min(innerHeight, sc ? sc.getBoundingClientRect().bottom : innerHeight)
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
    return { name, el: true, whole: b.top >= 0 && b.bottom <= bottom + 0.5 && b.left >= 0 && b.right <= innerWidth + 0.5, hit: !!hit && el.contains(hit), cueGone: !document.querySelector('.mo .mo-belowcue'), box: [Math.round(b.top), Math.round(b.bottom), Math.round(bottom)] }
  })
  // (with no cue left to tap, its control's middle came into view on its own: then it must take the press)
  s.ok(r.el && (r.whole || !tapped) && r.hit && r.cueGone, `${tag}: a tap on the cue below brings ${r.name} whole into view (${JSON.stringify({ ...r, tapped })})`)
  if (r.el && r.hit) {
    const sel = await s.eval(() => { const n = window.__mo.cue(); return document.querySelector(`.mo [data-cue="${n}"]`) ? `.mo [data-cue="${n}"]` : null })
    if (sel) await s.press(sel, { after: 200 })
  }
}
SUBCOMMANDS.right = rightCheck
// ---- end M-RIGHT
// M-FREE (W5): `free`, the Free build tab (plan board-and-sim.md §10, §9.1, §9.2, §5.1, §3.5; terms-and-nav.md §9.4).
// Saved ids are seeded in the shell's storage (mapOpen, M-MAP's section); every move is a real press or key after a hit
// test: open the tab from the map, a locked element, pick a species, fill it by taps with the live chips read against
// values worked by hand at each checkpoint, a refused third electron and a refused electron past the count (each with
// its line), the charge stepper (a step, an engine refusal, the O2 lock), Fill for me with bond order 0, the keyboard
// path and the way back to the map. MO_EVIDENCE=<dir> saves a screenshot at each stop for the design gate.
//   MB_URL=http://localhost:5229 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs free [sizes] [tiers]

const freeState = (s) =>
  s.eval(() => {
    const st = window.__mo.store.getState()
    const chips = Object.fromEntries([...document.querySelectorAll('.mo [data-region="checks"] [data-chip]')].map((c) => [c.dataset.chip, { state: c.dataset.state, value: c.querySelector('.mo-chip-v')?.textContent ?? '', aria: c.getAttribute('aria-label') ?? '' }]))
    const halo = document.querySelector('.mo .mb-fx .mb-halo.is-on')?.getBoundingClientRect()
    const cueName = window.__mo.cue()
    const target = cueName === 'picker' ? document.querySelector('.mo [data-cue="picker"]') : cueName === 'bank' ? document.querySelector('.mo .mo-bank') : null
    const tb = target?.getBoundingClientRect()
    const head = document.querySelector('.mo .mo-free-head')
    const hb = head?.getBoundingClientRect()
    const panel = document.querySelector('.mo [data-region="panel"]').getBoundingClientRect()
    const inView = (sel) => {
      const e = document.querySelector(sel)
      if (!e) return null
      const b = e.getBoundingClientRect()
      return b.top >= Math.max(0, panel.top) - 1 && b.bottom <= Math.min(innerHeight, panel.bottom) + 1
    }
    const name = head?.querySelector('.mo-hname')
    return {
      mode: st.mode,
      species: st.species,
      bank: st.board.bank,
      placed: Object.values(st.board.placed).reduce((n, e) => n + (e?.length ?? 0), 0),
      chips,
      cue: cueName,
      glow: !!halo && !!tb && Math.abs(halo.left - (tb.left - 5)) < 7 && Math.abs(halo.top - (tb.top - 5)) < 7,
      lines: [...document.querySelectorAll('.mo .mo-free .mo-free-line')].map((p) => p.textContent),
      panelText: document.querySelector('.mo .mo-free')?.textContent ?? '',
      note: document.querySelector('.mo .mo-free-note')?.textContent ?? '',
      toast: document.querySelector('.mo .mo-toast.is-on')?.textContent ?? '',
      mag: head?.dataset.mag ?? null,
      magnet: !!head?.querySelector('.mo-magnet'),
      pvQ: getComputedStyle(head?.querySelector('.mo-pv-q') ?? document.body).opacity,
      sticks: head?.querySelectorAll('.mo-pv-stick').length ?? 0,
      // every pair-view ball inside the head's box (design M5)
      pvInside: !hb || [...head.querySelectorAll('.mo-pv-atom .mb-ball')].every((b) => { const r = b.getBoundingClientRect(); return r.top >= hb.top - 0.5 && r.bottom <= hb.bottom + 0.5 && r.right <= Math.min(hb.right, panel.right) + 0.5 }),
      nameWhole: !name || getComputedStyle(name).display === 'none' || name.scrollWidth <= name.clientWidth + 1,
      headInView: hb ? hb.top >= panel.top - 1 && hb.bottom <= innerHeight : null,
      chargeInView: inView('.mo .mo-free-charge .mo-free-fill') && inView('.mo .mo-free-charge [data-act="free-q"]'),
      nums: [...document.querySelectorAll('.mo .mo-free-num')].map((n) => n.textContent).join(','),
      ghosts: document.querySelectorAll('.mo .mo-free-ghost').length,
      sideways: document.scrollingElement.scrollWidth > innerWidth,
      view: document.querySelector('.mo')?.dataset.moView ?? null,
      // M-FREE fix round 2: the rows the pinned head cuts (gate r2 NM2: a row whose top is under the head and whose
      // bottom is below it), "Not to scale" (code r2 R2-M1), the desktop tiles (gate r2 NM1), the name against the pair
      // view (gate r2 n1)
      cut: (() => {
        // the pinned head's bottom on a phone; the scroll's own top held sideways (under the dock) and on desktop
        const sc = document.querySelector('.mo .mo-scroll.mo-free')
        if (!sc) return []
        const pin = head && getComputedStyle(head).position === 'sticky' ? hb.bottom : sc.getBoundingClientRect().top
        return [...sc.children]
          .filter((c) => c !== head && c.getBoundingClientRect().height > 0)
          .filter((c) => {
            const r = c.getBoundingClientRect()
            return r.top < pin - 1 && r.bottom > pin + 1
          })
          .map((c) => c.dataset.k ?? c.className)
      })(),
      scale: !!document.querySelector('.mo .mo-free-scale'),
      // the order numbers that touch a dashed correlation line or the order box's edge (gate r2 n2)
      numsOnLines: [...document.querySelectorAll('.mo .mo-free-num')].filter((nEl) => {
        const c = nEl.getBoundingClientRect()
        const cx = c.left + c.width / 2
        const cy = c.top + c.height / 2
        const r = c.width / 2 + 0.5
        const near = (ax, ay, bx, by) => {
          const dx = bx - ax
          const dy = by - ay
          const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy || 1)))
          return Math.hypot(ax + t * dx - cx, ay + t * dy - cy) < r
        }
        const dash = [...document.querySelectorAll('.mo .mo-stage line.mo-dash')].some((ln) => {
          const m = ln.getScreenCTM()
          const p = (x, y) => new DOMPoint(x, y).matrixTransform(m)
          const a = p(ln.x1.baseVal.value, ln.y1.baseVal.value)
          const b = p(ln.x2.baseVal.value, ln.y2.baseVal.value)
          return near(a.x, a.y, b.x, b.y)
        })
        const ob = document.querySelector('.mo .mo-stage .mo-order-box')?.getBoundingClientRect()
        const edge = !!ob && (near(ob.left, ob.top, ob.right, ob.top) || near(ob.left, ob.bottom, ob.right, ob.bottom) || near(ob.left, ob.top, ob.left, ob.bottom) || near(ob.right, ob.top, ob.right, ob.bottom))
        return dash || edge
      }).map((nEl) => nEl.textContent),
      tiles: [...document.querySelectorAll('.mo [data-region="ledger"] .mo-tile')].map((t) => t.textContent),
      // the text's own box (a Range), since text that runs past its box draws outside the element's rect
      nameClear: !name || [...(head?.querySelectorAll('.mo-pv-atom .mb-ball') ?? [])].every((b) => {
        const r = b.getBoundingClientRect()
        const rg = document.createRange()
        rg.selectNodeContents(name)
        const n = rg.getBoundingClientRect()
        return n.right <= r.left + 0.5 || n.left >= r.right - 0.5 || n.bottom <= r.top + 0.5 || n.top >= r.bottom - 0.5
      }),
    }
  })

async function freeCase(s, size, tier) {
  const tag = `${size} ${tier}`
  const dir = process.env.MO_EVIDENCE
  const snap = async (name) => {
    if (dir) await s.page.screenshot({ path: `${dir}/${size}-${tier}-${name}.png` })
  }
  const settle = () => s.wait(tier === 'still' ? 250 : 700)
  const tap = (k) => s.press(`.mo .mo-hit[data-slot="${k}"]`, { after: tier === 'still' ? 120 : 420 })
  const desk = sizeOf(size).width > 880
  /** A phone folds the picker after a pick: Change element opens it again (design M4). */
  const pick = async (el) => {
    if (await s.eval(() => !!document.querySelector('.mo .mo-free-change'))) await s.press('.mo .mo-free-change', { after: 300 })
    await s.press(`.mo .mo-free-el[data-v="${el}"]`)
    await settle()
  }
  // M-FREE F-R3 (PM-2026-12-05-mfree item 4): waits for the film's end (the bank empty), then the late settle plus
  // 200 ms, both read from timing.ts through the root's --mo-* variables
  const timing = (name) => s.eval((v) => parseFloat(getComputedStyle(document.querySelector('.mo')).getPropertyValue(v)) || 0, `--mo-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`)
  const fillEnd = () => s.eval(() => new Promise((done) => {
    const t0 = performance.now()
    const tick = () => (window.__mo.store.getState().board.bank === 0 || performance.now() - t0 > 12000 ? done(performance.now()) : requestAnimationFrame(tick))
    tick()
  }))
  const fillForMe = async () => {
    await s.press('.mo [data-act="free-fill"]')
    await fillEnd()
    await s.wait((await timing('freeSettleLate')) + 200)
  }
  /** Fill for me, then every frame's panel scroll from the last electron's landing to 1500 ms after it (item 3). */
  const fillAndWatch = async () => {
    await s.press('.mo [data-act="free-fill"]', { after: 0 })
    const tops = await s.eval(() => new Promise((done) => {
      const t0 = performance.now()
      const out = []
      let from = 0
      const tick = () => {
        const now = performance.now()
        if (!from && (window.__mo.store.getState().board.bank === 0 || now - t0 > 12000)) from = now
        if (from) out.push(document.querySelector('.mo .mo-scroll.mo-free')?.scrollTop ?? 0)
        if (from && now - from > 1500) return done(out)
        requestAnimationFrame(tick)
      }
      tick()
    }))
    await s.wait(300)
    return tops.filter((v, i) => i === 0 || Math.abs(v - tops[i - 1]) > 0.5).length - 1
  }
  /** A touch (or mouse) drag on the panel from `sel`'s middle, `dy` px up, held still for 150 ms before the lift so no
   *  glide follows; returns the panel's scrollTop at each step (items 2 and 5). */
  const dragPanel = async (sel, dy, { steps = 10, stepMs = 16 } = {}) => {
    const p = await s.centerOf(sel)
    const tops = []
    const top = () => s.eval(() => document.querySelector('.mo .mo-scroll.mo-free')?.scrollTop ?? 0)
    await s.down(p)
    for (let i = 1; i <= steps; i++) {
      await s.move({ x: p.x, y: p.y - (dy * i) / steps })
      await s.wait(stepMs)
      tops.push(await top())
    }
    await s.wait(150)
    await s.up({ x: p.x, y: p.y - dy })
    return tops
  }
  /** scrollTop sampled every frame for `ms` ms: the largest change from the first sample. */
  const holdStill = (ms) => s.eval((ms) => new Promise((done) => {
    const sc = () => document.querySelector('.mo .mo-scroll.mo-free')?.scrollTop ?? 0
    const a = sc()
    let most = 0
    const t0 = performance.now()
    const tick = () => {
      most = Math.max(most, Math.abs(sc() - a))
      if (performance.now() - t0 > ms) return done(most)
      requestAnimationFrame(tick)
    }
    tick()
  }), ms)
  /** A row's distance below the pin, so a drag can leave it part under the head. */
  const firstRowBelowPin = () => s.eval(() => {
    const sc = document.querySelector('.mo .mo-scroll.mo-free')
    const head = sc.querySelector(':scope > .mo-free-head')
    const pin = head && getComputedStyle(head).position === 'sticky' ? head.getBoundingClientRect().bottom : sc.getBoundingClientRect().top
    const row = [...sc.children].find((c) => c !== head && c.getBoundingClientRect().top >= pin + 1 && c.getBoundingClientRect().height > 14)
    return row ? row.getBoundingClientRect().top - pin : 0
  })
  /** Item 5 (code r3 M2): wheel the panel 40 px with a note line on, note the first whole row under the pin, wait out
   *  the note, then check that no row is cut and (when the panel was scrolled past the note) that row kept its place. */
  const noteGoes = async (what) => {
    const box = await s.centerOf('.mo .mo-scroll.mo-free')
    await s.page.mouse.move(box.x, box.y)
    await s.page.mouse.wheel(0, 40)
    await s.wait(250)
    const anchor = () => s.eval(() => {
      const sc = document.querySelector('.mo .mo-scroll.mo-free')
      const head = sc.querySelector(':scope > .mo-free-head')
      const pin = head && getComputedStyle(head).position === 'sticky' ? head.getBoundingClientRect().bottom : sc.getBoundingClientRect().top
      const row = [...sc.children].find((c) => c !== head && !/^fnote/.test(c.dataset.k ?? '') && c.getBoundingClientRect().height > 0 && c.getBoundingClientRect().top >= pin - 0.5)
      const note = sc.querySelector('.mo-free-note')
      return { k: row?.dataset.k ?? '', top: row ? row.getBoundingClientRect().top : 0, scrollTop: sc.scrollTop, noteH: note ? note.getBoundingClientRect().height : 0 }
    })
    const a = await anchor()
    await s.wait((await timing('lockLine')) + 300)
    const f2 = await freeState(s)
    const b = await s.eval((k) => document.querySelector(`.mo .mo-scroll.mo-free > [data-k="${k}"]`)?.getBoundingClientRect().top ?? null, a.k)
    const held = a.noteH === 0 || a.scrollTop < a.noteH || (b !== null && Math.abs(b - a.top) <= 2)
    s.ok(f2.note === '' && f2.cut.length === 0 && held, `${tag}: when the ${what} goes, no row is cut and the row under the pin stays (cut ${f2.cut.join(',')}; ${a.k} ${Math.round(a.top)} -> ${b === null ? 'gone' : Math.round(b)}, scrolled ${Math.round(a.scrollTop)}, note ${Math.round(a.noteH)}) (code r3 M2, PM item 5)`)
  }
  const openTab = async (ids) => {
    await mapOpen(s, tier, ids)
    await s.wait(900)
    await s.press('.mo .mo-link[data-act="link"][data-v="build"]')
    await settle()
  }
  const NO_L4 = /bond order|stay together/i
  const NO_L5 = /unpaired|paramagnetic|diamagnetic/i

  // ---- L0 to L3 finished (§9.4): the link opens the picker; a locked element says when it opens; nothing L4 or L5
  // asks shows on L4's own species (lead ruling 1, design B1)
  await openTab(upTo(3))
  let f = await freeState(s)
  s.ok(f.mode === 'build' && f.species === null && f.cue === 'picker', `${tag}: the map's link opens free build on the picker (${f.mode}, ${f.species}, cue ${f.cue})`)
  s.ok(f.glow, `${tag}: the picker glows`)
  s.ok(await s.eval(() => !document.querySelector('.mo .mo-freetray').hidden), `${tag}: the empty 1s picture sits on the board before a pick`)
  if (desk) {
    // the desktop hand points at the first open ball and covers neither the title nor a ball's symbol (gate r2 m3)
    await s.wait(900)
    const hand = await s.eval(() => {
      const f = document.querySelector('.mo .mb-finger')
      const h = f?.getBoundingClientRect()
      if (!h || h.width === 0 || getComputedStyle(f).opacity === '0') return { ok: false, at: 'no hand' }
      const hit = (sel) => [...document.querySelectorAll(sel)].filter((e) => {
        const r = e.getBoundingClientRect()
        return h.left < r.right && h.right > r.left && h.top < r.bottom && h.bottom > r.top
      }).length
      return { ok: hit('.mo .mo-free-title') === 0 && hit('.mo .mo-free-el .mb-ball > b') === 0, at: `title ${hit('.mo .mo-free-title')}, symbols ${hit('.mo .mo-free-el .mb-ball > b')}` }
    })
    s.ok(hand.ok, `${tag}: the picker's hand covers neither the title nor a ball's symbol (${hand.at}) (gate r2 m3)`)
  }
  await snap('picker')
  await s.press('.mo .mo-free-el[data-v="Li"]', { after: 200 })
  f = await freeState(s)
  s.ok(f.species === null && /Lithium opens in free build after Lesson 7, Li2 and Be2\./.test(f.note) && /Go to Lesson 7/.test(f.note), `${tag}: a press on locked Li changes nothing and says when it opens (${f.note.slice(0, 60)})`)
  s.ok(tier === 'still' || (await s.eval(() => document.querySelector('.mo .mo-free-el[data-v="Li"]').classList.contains('mo-shake'))), `${tag}: the locked ball shakes`)
  // the line under the list does not say it again while the lock note shows, and comes back after (PM item 8)
  const sevens = () => s.eval(() => [...document.querySelectorAll('.mo .mo-free p, .mo .mo-free .mo-free-note')].filter((p) => /after Lesson 7/.test(p.textContent) && !p.querySelector('p')).length)
  const goSeven = await s.eval(() => !!document.querySelector('.mo .mo-free-goto[data-v="L7"]'))
  const once = await sevens()
  s.ok(once === 1 && goSeven, `${tag}: with the lock note on, one line says "after Lesson 7" (${once}), and Go to Lesson 7 shows (PM item 8)`)
  await snap('locked')
  await s.wait((await timing('lockLine')) + 300)
  const back = await s.eval(() => [...document.querySelectorAll('.mo .mo-free .mo-note')].some((p) => /after Lesson 7/.test(p.textContent)))
  s.ok(back && (await sevens()) === 1, `${tag}: after the lock note goes, the line under the list is back (PM item 8)`)
  await pick('H')
  f = await freeState(s)
  s.ok(f.species === 'h2' && f.bank === 2 && f.cue === 'bank' && f.glow, `${tag}: H opens H2 with 2 in the bank, and the bank glows (${f.species}, ${f.bank}, cue ${f.cue}, glow ${f.glow})`)
  // lead ruling 6: in view at 390x664 and 320x568 (held sideways the panel scrolls)
  if (!desk && sizeOf(size).height >= 500) s.ok(f.chargeInView, `${tag}: after a pick, Charge and Fill for me are in view (design M4)`)
  await pick('He')
  await s.press('.mo [data-act="free-q"][data-v="1"]')
  await settle()
  await fillForMe()
  f = await freeState(s)
  const l3Text = [f.panelText, ...Object.values(f.chips).flatMap((c) => [c.value, c.aria])].join(' | ')
  s.ok(f.species === 'he2-p1' && f.placed === 3 && !NO_L4.test(l3Text) && !NO_L5.test(l3Text) && !f.chips.bo && !f.chips.mag && f.pvQ !== '0' && f.sticks === 0 && !f.magnet, `${tag}: with L3 finished, He2+ filled shows no bond order, no magnetism, "?" in the pair view (${Object.keys(f.chips)}, sticks ${f.sticks})`)
  await snap('l3-he2p')

  // ---- L0 to L9 finished: N2 by taps; a board part filled shows its count only (ruling 3); filled, bond order and
  // magnetism but no configuration before L11
  await openTab(upTo(9))
  await pick('N')
  f = await freeState(s)
  s.ok(f.species === 'n2' && f.bank === 10 && f.chips.placed?.value.includes('0 of 10'), `${tag}: N2 opens with 10 to place (${f.species}, ${f.bank}, ${JSON.stringify(f.chips.placed)})`)
  s.ok(f.magnet === false && f.pvQ !== '0', `${tag}: an empty board shows "?" in the pair view and no magnet`)
  s.ok(f.pvInside, `${tag}: the pair view sits inside the head (design M5)`)
  for (const k of ['sigma2s', 'sigma2s', 'sigma2s-star', 'sigma2s-star', 'pi2p-y']) await tap(k)
  f = await freeState(s)
  // the selection ring on π2p and its 6.5 px outset cover no level's name (gate r2 m5)
  const ringOver = await s.eval(() => {
    const ring = document.querySelector('.mo .mo-stage .mo-focus.is-on')?.getBoundingClientRect()
    if (!ring) return 'no ring'
    const o = { left: ring.left - 6.5, right: ring.right + 6.5, top: ring.top - 6.5, bottom: ring.bottom + 6.5 }
    return [...document.querySelectorAll('.mo .mo-stage g.mo-label')].filter((g) => {
      const r = g.getBoundingClientRect()
      return r.width > 0 && r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top
    }).map((g) => g.textContent).join(',')
  })
  s.ok(ringOver === '', `${tag}: the selection ring covers no level's name (${ringOver}) (gate r2 m5)`)
  s.ok(f.placed === 5 && Object.keys(f.chips).join() === 'placed' && !f.lines.some((l) => /Bond order|magnetic/.test(l)), `${tag}: 5 of 10 placed: the placed count only, no bond order or magnetism (ruling 3, design M1) (${Object.keys(f.chips)})`)
  await snap('half')
  for (const k of ['pi2p-z', 'pi2p-y', 'pi2p-z', 'sigma2p', 'sigma2p']) await tap(k)
  await settle()
  f = await freeState(s)
  s.ok(f.bank === 0 && f.chips.placed?.state === 'right' && f.chips.bo?.value === '3' && /diamagnetic/i.test(f.chips.mag?.value ?? ''), `${tag}: N2 filled: bond order 3, diamagnetic, Placed green (${JSON.stringify(f.chips)})`)
  s.ok(f.lines.some((l) => /every electron on N2's diagram is paired/i.test(l)) && !f.lines.some((l) => /MO configuration/.test(l)), `${tag}: the magnetism line, and no configuration before L11 (ruling 1)`)
  s.ok(f.sticks === 3 && f.mag === 'diamagnetic' && f.magnet && f.pvInside, `${tag}: the ground state draws 3 sticks and the dimmed magnet inside the head (${f.sticks}, ${f.mag})`)
  if (desk) s.ok(f.nameWhole, `${tag}: the element's name is whole on desktop (design M6)`)
  await snap('filled')
  // refused: an electron past the count, then a third electron in σ2s; the line is readable (design B2)
  await tap('sigma2p')
  f = await freeState(s)
  s.ok(f.placed === 10 && /All 10 electrons are on the diagram/.test(f.toast), `${tag}: a tap with every electron placed changes nothing and says so (${f.toast})`)
  await s.press('.mo [data-region="dock"] [data-act="remove"]')
  await settle()
  f = await freeState(s)
  s.ok(f.placed === 9 && f.bank === 1, `${tag}: − electron takes the selected orbital's electron off (${f.placed}, ${f.bank})`)
  await tap('sigma2s')
  f = await freeState(s)
  const hit = await s.eval(() => {
    const t = document.querySelector('.mo .mo-toast.is-on .mo-toast-in')
    if (!t) return { ok: false, at: 'no toast' }
    const b = t.getBoundingClientRect()
    // the toast takes no presses (pointer-events: none), so elementFromPoint would pass through it: for this read only,
    // it takes them, and whatever sits over it in the stacking order answers instead
    const box = t.closest('.mo-toast')
    box.style.pointerEvents = 'auto'
    t.style.pointerEvents = 'auto'
    const pts = [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5]].map(([x, y]) => document.elementFromPoint(b.left + b.width * x, b.top + b.height * y))
    box.style.pointerEvents = ''
    t.style.pointerEvents = ''
    return { ok: pts.every((n) => !!n && t.contains(n)) && b.top >= 0 && b.bottom <= innerHeight, at: pts.map((n) => n?.className?.baseVal ?? n?.className ?? 'none').join(' / ') }
  })
  s.ok(f.placed === 9 && /already holds 2 electrons/.test(f.toast), `${tag}: a third electron in σ2s is refused with its line (${f.toast.slice(0, 60)})`)
  s.ok(hit.ok, `${tag}: nothing covers the refusal line (elementFromPoint: ${hit.at}) (design B2)`)
  await snap('refused')
  // the line goes with the species (ruling 7, design M2)
  await pick('Ne')
  f = await freeState(s)
  s.ok(f.species === 'ne2' && f.toast === '', `${tag}: a species change takes the refusal line off (${f.toast.slice(0, 30)})`)
  await s.press('.mo [data-act="free-q"][data-v="-1"]', { after: 200 })
  f = await freeState(s)
  s.ok(f.species === 'ne2' && /Ne2's 16 electrons fill all 8 orbitals/.test(f.note), `${tag}: − on Ne2 is refused with its line (${f.species}, ${f.note.slice(0, 50)})`)
  await noteGoes('refusal line')
  // Fill for me on Ne2: the order numbers, bond order 0, no magnetism chip or magnet (ruling 4, design B3, M3); the
  // panel scrolls at most once after the last electron lands (PM item 3, a timing row: the lead runs it solo)
  const hops = await fillAndWatch()
  await s.wait((await timing('freeSettleLate')) + 200)
  s.ok(hops <= 1, `${tag}: after Fill for me the panel's scroll takes at most one new value (${hops}) (PM item 3, timing row)`)
  f = await freeState(s)
  s.ok(f.bank === 0 && f.placed === 16 && f.chips.bo?.value === '0' && !f.chips.mag && !f.chips.unpaired && !f.magnet && f.sticks === 0, `${tag}: Fill for me fills Ne2: bond order 0, no magnetism chip, no sticks, no magnet (${Object.keys(f.chips)}, magnet ${f.magnet})`)
  s.ok(f.lines.some((l) => /Bond order 0: the two atoms don't stay together/.test(l)) && !f.lines.some((l) => /magnetic/.test(l)), `${tag}: the bond order 0 line and no magnetism line`)
  s.ok(f.nums === '1,2,3,4,5,6' && f.note === '', `${tag}: Fill for me numbers the six levels in filling order and takes the refusal line off (${f.nums})`)
  s.ok(f.cut.length === 0, `${tag}: after Fill for me the pinned head cuts no row (${f.cut.join(', ')}) (gate r2 NM2)`)
  s.ok(f.numsOnLines.length === 0, `${tag}: no order number sits on a dashed line or the order box's edge (${f.numsOnLines.join(',')}) (gate r2 n2)`)
  // ---- W6-C (FD1 free): on a phone and held sideways no check chip, with its 3 px lip, covers any part of an electron
  // arrow, with 1.5 px to spare (the 2 px gap less rounding); Ne2 fills σ*2p, the top row, right under the strip (PM-2026-12-05-mfree §D FD1)
  if (!desk) {
    const under = await s.eval(() => {
      const chips = [...document.querySelectorAll('.mo [data-region="checks"] [data-chip]')].map((c) => c.getBoundingClientRect())
      return [...document.querySelectorAll('.mo .mo-stage .mo-e')].filter((e) => {
        const b = e.getBoundingClientRect()
        return b.width > 0 && chips.some((r) => b.left < r.right && b.right > r.left && b.top < r.bottom + 3 + 1.5 && b.bottom > r.top)
      }).map((e) => `${e.dataset.k} top ${Math.round(e.getBoundingClientRect().top)}, chips end ${Math.round(Math.max(...chips.map((r) => r.bottom + 3)))}`)
    })
    s.ok(under.length === 0, `${tag}: Ne2 filled, no check chip covers an electron arrow (${under.join('; ')}) (FD1 free)`)
  }
  // ---- end W6-C
  await snap('bo0')
  // a refused third electron on a top orbital: on a phone the line sits clear of the orbital it names (gate r2 n3)
  await tap('sigma2s')
  await s.press('.mo [data-region="dock"] [data-act="remove"]')
  await settle()
  await tap('sigma2p-star')
  const over = await s.eval(() => {
    const t = document.querySelector('.mo .mo-toast.is-on .mo-toast-in')?.getBoundingClientRect()
    const o = document.querySelector('.mo .mo-hit[data-slot="sigma2p-star"]')?.getBoundingClientRect()
    if (!t || !o) return { ok: false, at: `toast ${!!t}, orbital ${!!o}` }
    return { ok: !(t.top < o.bottom && t.bottom > o.top && t.left < o.right && t.right > o.left), at: `line ${Math.round(t.top)}-${Math.round(t.bottom)}, σ*2p ${Math.round(o.top)}-${Math.round(o.bottom)}` }
  })
  if (!desk) s.ok(over.ok, `${tag}: the refusal line on σ*2p sits clear of σ*2p (${over.at}) (gate r2 n3)`)
  else console.log(`  info ${tag}: desktop refusal line on σ*2p: ${over.at}`)
  await snap('refused-top')
  // O waits for L10: the ball is locked and says so
  if (await s.eval(() => !!document.querySelector('.mo .mo-free-change'))) await s.press('.mo .mo-free-change', { after: 300 })
  await s.press('.mo .mo-free-el[data-v="O"]', { after: 200 })
  f = await freeState(s)
  s.ok(f.species === 'ne2' && /Oxygen opens in free build after Lesson 10, Oxygen: Lewis structure and MO diagram\./.test(f.note), `${tag}: O waits for L10 and says so (${f.note.slice(0, 60)})`)
  // the what-if switch (ruling 2): open after L9, in the dock on desktop and wide phones, in the panel row at 320 and
  // held sideways; the lines follow the order shown
  await s.press('.mo .mo-free-el[data-v="B"]')
  await settle()
  const swapSel = (await s.eval(() => !!document.querySelector('.mo .mo-free-swap'))) ? '.mo .mo-free-swap' : '.mo [data-region="dock"] [data-act="whatif"]'
  s.ok(await s.eval((sel) => !!document.querySelector(sel), swapSel), `${tag}: the what-if switch is there after L9 (${swapSel})`)
  // the switch's icon is drawn as the dock's icon buttons are: 20 px, stroked in the button's color (gate r2 NB1)
  const icon = await s.eval((sel) => {
    const b = document.querySelector(sel)
    const svg = b?.querySelector('svg')
    if (!svg) return null
    const r = svg.getBoundingClientRect()
    const cs = getComputedStyle(svg)
    return { w: r.width, h: r.height, stroke: cs.stroke, fill: cs.fill, color: getComputedStyle(b).color }
  }, swapSel)
  if (!desk) s.ok(!!icon && icon.w >= 20 && icon.h >= 20 && icon.fill === 'none' && icon.stroke === icon.color, `${tag}: the swap switch's icon is 20 px and stroked in the button's color (${JSON.stringify(icon)}) (gate r2 NB1)`)
  await s.press(swapSel, { after: tier === 'still' ? 300 : 1100 })
  // PM item 6 (gate r3 NM-new-1): while the switch is on, a label says the board is swapped: a chip beside Placed on
  // every size (Sam 2026-12-07: desktop too, with its tile); in view, pressable at its middle, over no electron, line or
  // level name
  const swapLabel = () => s.eval(() => {
    const el = document.querySelector('.mo [data-region="checks"] [data-chip="swap"]')
    if (!el) return { there: false }
    const r = el.getBoundingClientRect()
    const inView = r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
    const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    const meets = [...document.querySelectorAll('.mo .mo-stage .mo-e, .mo .mo-stage line.mo-bar, .mo .mo-stage g.mo-label')].filter((o) => {
      const b = o.getBoundingClientRect()
      return b.width > 0 && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top
    }).length
    return { there: true, text: el.textContent.replace(/\s+/g, ' ').trim(), inView, hit: !!at && el.contains(at), meets }
  })
  const labelOk = (l) => l.there && /Swapped/.test(l.text) && l.inView && l.hit && l.meets === 0
  await tap('sigma2s')
  let label = await swapLabel()
  s.ok(labelOk(label), `${tag}: swapped, after a hand move a label says so (${JSON.stringify(label)}) (gate r3 NM-new-1, PM item 6)`)
  await fillForMe()
  label = await swapLabel()
  s.ok(labelOk(label), `${tag}: swapped, after Fill for me the label still shows (${JSON.stringify(label)}) (PM item 6)`)
  f = await freeState(s)
  // a swapped board states nothing as fact about B2: Placed and the swapped chip only, and every reading line says
  // swapped (gate r2 NM1); the ledger draws no order tile while swapped, so the swap is said once, by the chip (Sam 2026-12-07)
  const pressed = await s.eval((sel) => document.querySelector(sel)?.getAttribute('aria-pressed'), swapSel)
  const facts = f.lines.filter((l) => /bond order|unpaired|magnetic|configuration/i.test(l) && !/^Bond order 0/.test(l))
  s.ok(pressed === 'true' && Object.keys(f.chips).join() === 'placed,swap' && facts.length > 0 && facts.every((l) => /^(On the swapped diagram, |With σ2p and π2p swapped)/.test(l)), `${tag}: swapped, the chips show Placed and the swapped label only and every reading says swapped (${Object.keys(f.chips)}; ${facts.map((l) => l.slice(0, 28)).join(' | ')})`)
  s.ok(!f.tiles.some((t) => /below|Swapped/.test(t)), `${tag}: swapped, the ledger draws no order tile, so the swap shows once (${JSON.stringify(f.tiles)}) (Sam 2026-12-07)`)
  s.ok(f.cut.length === 0, `${tag}: after the switch and Fill for me the pinned head cuts no row (${f.cut.join(', ')}) (gate r2 NM2)`)
  s.ok(f.lines.some((l) => /^With .* swapped, this diagram puts .* really uses the one with/.test(l)) && f.lines.some((l) => /would have 0 unpaired electrons and would be diamagnetic/.test(l)) && !f.chips.mag, `${tag}: B2 on the swapped order fills and reads diamagnetic, as a what-if (${f.lines[0]?.slice(0, 50)})`)
  await snap('whatif')
  // PM item 7 (code r3 n1): turned sideways and back with the switch on, there is exactly one switch, still on
  if (size === '390x664') {
    for (const [width, height] of [[844, 340], [390, 664]]) {
      await s.page.setViewportSize({ width, height })
      await s.wait(100)
      const sw = await s.eval(() => [...document.querySelectorAll('.mo .mo-free-swap, .mo [data-region="dock"] [data-act="whatif"]')].filter((b) => {
        const r = b.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== 'hidden'
      }).map((b) => b.getAttribute('aria-pressed')))
      s.ok(sw.length === 1 && sw[0] === 'true', `${tag}: at ${width}x${height} with the switch on, one switch shows and it is on (${JSON.stringify(sw)}) (code r3 n1, PM item 7)`)
    }
    await s.wait(400)
  }
  // switched back, the order numbers of the swapped fill go (code r2 n1)
  const offSel = (await s.eval(() => !!document.querySelector('.mo .mo-free-swap'))) ? '.mo .mo-free-swap' : '.mo [data-region="dock"] [data-act="whatif"]'
  await s.press(offSel, { after: tier === 'still' ? 300 : 1100 })
  f = await freeState(s)
  s.ok(f.nums === '' && !f.lines.some((l) => /swapped/.test(l)), `${tag}: the switch takes the swapped fill's order numbers off (${f.nums})`)
  label = await swapLabel()
  s.ok(!label.there, `${tag}: with the switch off, no swapped label (PM item 6)`)

  // ---- L0 to L11 finished: the configuration shows; N2's ions wait for L12 (fix round 2, plan gap ruling)
  await openTab(upTo(11))
  await pick('N')
  await fillForMe()
  f = await freeState(s)
  s.ok(f.lines.some((l) => /^MO configuration/.test(l)) && f.nums === '1,2,3,4', `${tag}: after L11 the configuration shows; N2's four levels are numbered (${f.nums})`)
  s.ok(f.cut.length === 0, `${tag}: after Fill for me on N2 the pinned head cuts no row (${f.cut.join(', ')}) (gate r2 NM2)`)
  // ---- W6-C (w6-code.md item 9): a tap on empty σ*2p with the bank empty dips its bar for a moment, in Still too,
  // and the bar comes back up (Still waited for an animationend that never came)
  await tap('sigma2p-star')
  await s.wait(900)
  const dipped = await s.eval(() => document.querySelectorAll('.mo .mo-bar-ov[data-kind="dip"].is-shown, .mo .mo-bar-ov[data-kind="dip"].is-down').length)
  s.ok(dipped === 0, `${tag}: after a tap on empty σ*2p with the bank empty, no bar stays pressed (${dipped}) (w6-code item 9)`)
  // ---- end W6-C
  await s.press('.mo [data-act="free-q"][data-v="1"]')
  await settle()
  f = await freeState(s)
  s.ok(f.species === 'n2' && /opens in free build after Lesson 12, Add or take away an electron\./.test(f.note) && /Go to Lesson 12/.test(f.note), `${tag}: before L12, + on N2 stays on N2 and says N2+ opens after Lesson 12 (${f.species}, ${f.note.slice(0, 50)})`)

  await noteGoes('lock line')
  // M3 (lead ruling, PM item 1; code r3 n5's skip-path row): before L12 C2's + passes over C2+ (L12's) to C2 2+ at once,
  // with no ghost outline and no electron leaving for the charge
  await pick('C')
  await fillForMe()
  await s.press('.mo [data-act="free-q"][data-v="1"]', { after: 0 })
  const quiet = await s.eval(() => new Promise((done) => {
    const t0 = performance.now()
    let ghosts = 0
    let flights = 0
    let anims = 0
    const tick = () => {
      ghosts = Math.max(ghosts, document.querySelectorAll('.mo .mo-free-ghost').length)
      flights = Math.max(flights, document.querySelectorAll('.mo .mo-free-fly').length)
      anims = Math.max(anims, [...document.querySelectorAll('.mo .mo-stage .mo-e')].reduce((n, e) => n + e.getAnimations({ subtree: true }).length, 0))
      if (performance.now() - t0 > 600) return done({ ghosts, flights, anims })
      requestAnimationFrame(tick)
    }
    tick()
  }))
  f = await freeState(s)
  s.ok(f.species === 'c2-p2' && f.placed === 6 && /opens in free build after Lesson 12/.test(f.note) && quiet.ghosts === 0 && quiet.flights === 0 && quiet.anims === 0, `${tag}: before L12, + on C2 goes to C2 2+ with no ghost, no flight and no electron animation (${f.species}, ${f.placed}, ${JSON.stringify(quiet)}) (lead ruling M3, PM item 1)`)
  // PM item 2 (code r3 M1): the panel never moves under the student's finger. Phones only, where the head is pinned
  if (!desk && sizeOf(size).height >= 500 && tier === 'full') {
    const scrollRow = async (what, rows) => {
      const after = await holdStill(1200)
      const moved = rows.length > 1 && rows[rows.length - 1] - rows[0] >= 8
      const back = rows.some((v, i) => i > 0 && v < rows[i - 1] - 1)
      s.ok(moved && !back && after <= 1, `${tag}: ${what}: the panel follows the finger only and stays put after it lifts (moved ${moved}, against the finger ${back}, after ${after.toFixed(1)} px) (code r3 M1, PM item 2)`)
    }
    // (b) a drag that starts on a button within 500 ms of a charge press (− on C2 2+ passes over C2+ back to C2)
    await s.press('.mo [data-act="free-q"][data-v="-1"]', { after: 100 })
    let d = await firstRowBelowPin()
    await scrollRow('a drag from a button right after a charge press', await dragPanel('.mo .mo-free-charge [data-act="free-q"][data-v="1"]', d + 10))
    // (c) two drags 200 ms apart, the second still moving 300 ms after the first lifts
    await s.press('.mo [data-act="free-q"][data-v="1"]', { after: 50 })
    d = await firstRowBelowPin()
    await dragPanel('.mo .mo-free-fill', Math.max(12, d / 2), { steps: 4 })
    await s.wait(200)
    await scrollRow('a second drag 200 ms after the first', await dragPanel('.mo .mo-free-fill', 40, { steps: 20, stepMs: 40 }))
    // (a) a drag on the panel 300 ms into Fill for me's film (N2)
    await pick('N')
    await s.press('.mo [data-act="free-fill"]', { after: 300 })
    d = await firstRowBelowPin()
    await scrollRow('a drag 300 ms into Fill for me', await dragPanel('.mo .mo-free .mo-free-line', d + 10))
    await fillEnd()
    await s.wait((await timing('freeSettleLate')) + 200)
    // (ii) re-check r3: a drag that starts on Fill for me late in its film (the film runs on), lifted just before it ends
    const gap = await timing('fillForMe')
    await s.press('.mo [data-act="free-fill"]', { after: Math.max(0, gap * 9 - 500) })
    d = await firstRowBelowPin()
    // 30 px past the row, so the touch slop still leaves it part under the head
    await scrollRow('a drag from Fill for me late in its film', await dragPanel('.mo .mo-free-fill', d + 30))
    await fillEnd()
    await s.wait((await timing('freeSettleLate')) + 200)
    // (i) re-check r3 B1: a slow drag through the lock note's expiry; nothing moves the panel but the finger, during the
    // drag and for 1.2 s after the note goes
    await s.press('.mo [data-act="free-q"][data-v="1"]', { after: 0 })
    await s.wait((await timing('lockLine')) - 700)
    d = await firstRowBelowPin()
    const slow = await dragPanel('.mo .mo-free .mo-free-line', Math.max(40, d + 10), { steps: 35, stepMs: 40 })
    const gone = await s.eval(() => new Promise((done) => {
      const t0 = performance.now()
      const tick = () => (!document.querySelector('.mo .mo-free-note') || performance.now() - t0 > 4000 ? done(!document.querySelector('.mo .mo-free-note')) : requestAnimationFrame(tick))
      tick()
    }))
    const still = await holdStill(1200)
    const backB1 = slow.some((v, i) => i > 0 && v < slow[i - 1] - 1)
    const movedB1 = slow[slow.length - 1] - slow[0] >= 8
    s.ok(gone && movedB1 && !backB1 && still <= 1, `${tag}: a drag through the lock note's end: the panel follows the finger only, and stays put for 1.2 s after the note goes (note gone ${gone}, moved ${movedB1}, against the finger ${backB1}, after ${still.toFixed(1)} px) (re-check r3 B1)`)
  }

  // ---- L0 to L12 finished: a charge change leaves ghost outlines where the removed electrons sat (§10.2), and the pair
  // view stays at the middle distance with no "Not to scale" before L13 (code r2 R2-M1)
  await openTab(upTo(12))
  await pick('N')
  await fillForMe()
  await s.press('.mo [data-act="free-q"][data-v="1"]')
  await settle()
  f = await freeState(s)
  s.ok(f.species === 'n2-p1' && f.ghosts === 1 && f.placed === 9, `${tag}: + takes N2 to N2+ and leaves 1 ghost outline (${f.species}, ghosts ${f.ghosts}, ${f.placed})`)
  s.ok(!f.scale && f.sticks > 0, `${tag}: before L13 the pair view stays at the middle distance, no "Not to scale" (code r2 R2-M1)`)
  await snap('charge')
  // a + with electrons still in the bank takes one from the bank, and it flies to the charge (code r2 n4)
  await s.press('.mo [data-region="dock"] [data-act="clear"]')
  await settle()
  for (const k of ['sigma2s', 'sigma2s', 'sigma2s-star']) await tap(k)
  await s.press('.mo [data-act="free-q"][data-v="-1"]', { after: 60 })
  const flying = await s.eval(() => document.querySelectorAll('.mo .mo-free-fly').length)
  await settle()
  f = await freeState(s)
  s.ok(f.species === 'n2' && f.placed === 3, `${tag}: − on a part-filled N2+ keeps the 3 placed electrons (${f.species}, ${f.placed})`)
  await s.press('.mo [data-act="free-q"][data-v="1"]', { after: 60 })
  const flyingOut = await s.eval(() => document.querySelectorAll('.mo .mo-free-fly').length)
  await settle()
  f = await freeState(s)
  s.ok(f.species === 'n2-p1' && f.placed === 3 && f.bank === 6, `${tag}: + takes the electron from the bank (${f.species}, ${f.placed}, bank ${f.bank})`)
  if (tier !== 'still') s.ok(flying > 0 && flyingOut > 0, `${tag}: an electron flies between the charge and the bank both ways (in ${flying}, out ${flyingOut}) (code r2 n4)`)
  // a step that takes two electrons with both species open: C2 2+ to C2 4+ after L12 leaves 2 ghosts (code r3 n5)
  await pick('C')
  await fillForMe()
  for (let i = 0; i < 3; i++) {
    await s.press('.mo [data-act="free-q"][data-v="1"]')
    await settle()
  }
  f = await freeState(s)
  s.ok(f.species === 'c2-p4' && f.ghosts === 2 && f.placed === 4, `${tag}: after L12, C2 2+ to C2 4+ leaves 2 ghost outlines (${f.species}, ghosts ${f.ghosts}, ${f.placed}) (code r3 n5)`)

  // ---- after L13 the pair view moves by bond order with "Not to scale", and the name stays clear of it (gate r2 n1)
  await openTab(upTo(13))
  await pick('N')
  await fillForMe()
  await s.press('.mo [data-act="free-q"][data-v="1"]')
  await settle()
  await s.press('.mo [data-act="free-q"][data-v="1"]')
  await settle()
  f = await freeState(s)
  s.ok(f.species === 'n2-p2' && f.scale && f.nameClear, `${tag}: after L13, N2 2+ shows "Not to scale" and its name clear of the pair view (${f.species}, scale ${f.scale}, clear ${f.nameClear})`)
  await snap('charge-l13')

  // ---- the keyboard path: from the chosen element (a phone opens the picker with Change element, which focuses it), Tab
  // to the next element and Enter picks it; Tab reaches the diagram and Enter adds
  if (await s.eval(() => !!document.querySelector('.mo .mo-free-change'))) await s.press('.mo .mo-free-change', { after: 300 })
  else await s.press('.mo .mo-free-el[data-v="N"]', { after: 300 })
  const focusN = await s.eval(() => document.activeElement?.getAttribute('data-key'))
  await s.key('Tab')
  await s.key('Enter')
  await settle()
  f = await freeState(s)
  s.ok(focusN === 'free-el-N' && f.species === 'o2', `${tag}: from N (focused: ${focusN}), Tab and Enter pick O (${f.species})`)
  let onBoard = false
  for (let i = 0; i < 40 && !onBoard; i++) {
    await s.key('Tab')
    onBoard = await s.eval(() => !!document.activeElement?.classList.contains('mo-hit'))
  }
  s.ok(onBoard, `${tag}: Tab reaches the diagram`)
  // ---- W6-C (FD2 free): after Tab walks the panel, no row stays cut at the scroll's top or the pinned head (844x340
  // left the how-to box's first line under the dock, 320x568 a sliver of its edge)
  await s.wait(400)
  const tabCut = (await freeState(s)).cut
  s.ok(tabCut.length === 0, `${tag}: after Tab reaches the diagram, no panel row is cut at its top (${tabCut.join(', ')}) (FD2 free)`)
  // ---- end W6-C
  if (onBoard) {
    await s.key('Enter')
    await s.wait(300)
    await s.key('Enter')
    await s.wait(300)
    await s.key('ArrowUp')
    await s.key('Enter')
    await settle()
    f = await freeState(s)
    s.ok(f.placed === 3 && Object.keys(f.chips).join() === 'placed', `${tag}: Enter adds on the focused orbital and ↑ moves up; 3 of 12 shows the count only (${f.placed}, ${Object.keys(f.chips)})`)
  }
  if (desk) s.ok(f.headInView, `${tag}: the head stays in view with the how-to rows folded (design M8)`)
  s.ok(!f.sideways, `${tag}: no sideways scroll`)
  if (tier === 'still') {
    await s.wait(600)
    const anims = await s.eval(() => document.getAnimations().length)
    s.ok(anims === 0, `${tag}: Still: nothing animates at rest (${anims})`)
  }
  await snap('keyboard')
  // ---- the way back
  await s.press('.mo [data-act="free-map"]')
  await settle()
  f = await freeState(s)
  s.ok(f.mode === 'lessons' && f.view === 'map', `${tag}: Lesson map goes back to the map (${f.mode}, ${f.view})`)
  const padding = await s.eval(() => document.querySelector('.mo [data-region="panel"]').style.getPropertyValue('--mo-sticky-h'))
  s.ok(padding === '', `${tag}: the map keeps none of free build's scroll padding ("${padding}") (code r2 n2)`)
  s.ok(s.errors.length === 0, `${tag}: no page error (${s.errors[0] ?? ''})`)
}

async function* freeCheck(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, '390x664']
  const tiers = tiersOf(args[1])
  console.log(`check-mo free (M-FREE) against ${baseUrl()} (${sizes.join(', ')}; ${tiers.join(', ')})`)
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still' })
      try {
        await freeCase(s, size, tier)
      } catch (e) {
        s.failed.push(`${size} ${tier}: ${String(e).split('\n')[0]}`)
        console.log(`  FAIL ${size} ${tier}: ${String(e).split('\n')[0]}`)
      }
      yield s
    }
  if (!args[0]) for (const size of ['900x700', '1024x768']) yield await dockFit(size)
}
/** fix23: the desktop's dock on tablets (900x700, 1024x768), in the G3 step and in free build with the what-if switch:
 *  the bank and every button whole inside the dock, 44 px or more, each with a name. */
async function dockFit(size) {
  const s = await launch({ size })
  try {
    for (const mode of ['G3', 'free build']) {
      await s.goto('/mo?fx=full')
      await s.wait(500)
      await s.eval((mode) => {
        const st = window.__mo.store, g = st.getState(), F = { tries: 0, right: true, answer: null, given: false }, free = mode === 'free build'
        st.set({ ...g, mode: free ? 'build' : 'lessons', lesson: free ? null : 'L10', set: 'main', entry: 'o2', species: 'o2', member: null, screen: null, step: free ? null : 'G3', answers: free ? {} : { G1a: F, G1b: F, G2: F }, draft: {}, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 12 }, solved: Array.from({ length: 15 }, (_, i) => `L${i}`) })
      }, mode)
      await s.wait(1200)
      const d = await s.eval(() => {
        const k = document.querySelector('.mo [data-region="dock"]').getBoundingClientRect()
        return [...document.querySelectorAll('.mo .mo-dock button')].map((e) => { const r = e.getBoundingClientRect(); return { act: e.dataset.act, in: r.left >= k.left - 0.5 && r.right <= k.right + 0.5, big: r.width >= 43.5 && r.height >= 43.5, name: (e.getAttribute('aria-label') || e.innerText).trim() } })
      })
      s.ok(d.length === (mode === 'G3' ? 5 : 6) && d.every((b) => b.in && b.big && b.name), `${size} full: fix23: the dock's bank and buttons are whole inside it in ${mode} (${d.map((b) => `${b.act} ${b.in ? 'in' : 'out'}`).join(', ')})`)
    }
  } catch (e) {
    s.failed.push(`${size} dock: ${String(e).split('\n')[0]}`)
  }
  return s
}
SUBCOMMANDS.free = freeCheck
// ---- end M-FREE
// ---- M-PRACTICE (W5): `practice`, the Practice tab with real input (scripts/check-mo-practice.mjs): an O2 sheet with one
// wrong answer per part, a reload, the quiz to a known row, the keyboard path and the give-away scan, at 1360x840 and
// 390x664 in Full and Still by default.
//   MB_URL=http://localhost:5230 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs practice [sizes] [tiers]
SUBCOMMANDS.practice = async function* (args) {
  const { practiceSessions } = await import('./check-mo-practice.mjs')
  yield* practiceSessions(args)
}
// ---- end M-PRACTICE
// ======================================================================================================

// ===============================================================================================
// ---- P-SHOTS: `shots`, every shot row played by real input with the shot guard riding along (scripts/check-mo-shots.mjs):
// each end frame against a forced redraw, and no payoff piece before C, at 1360x840 and 390x664 in Full and Still by default.
//   MB_URL=http://localhost:5247 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs shots [sizes] [tiers] [--only=<block>,...]
SUBCOMMANDS.shots = async function* (args) {
  const { shotsSessions } = await import('./check-mo-shots.mjs')
  yield* shotsSessions(args)
}
// ---- end P-SHOTS

// M-EXTRAS: `extras-x`, the extra lessons X1 and X2 with real input (scripts/check-mo-extras.mjs): CN⁻'s worked moves and
// its questions, a molecule's HOMO and LUMO, ozone's pictures, count, fill, type, where and O–O bond order, one wrong
// answer per step and the keyboard, at 1360x840 and 390x664 in Full and Still by default.
//   MB_URL=http://localhost:5244 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs extras-x [sizes] [tiers]
SUBCOMMANDS['extras-x'] = async function* (args) {
  const { extrasSessions } = await import('./check-mo-extras.mjs')
  yield* extrasSessions(args)
}
// ---- end M-EXTRAS

// W6 package B: `found-w6`, the foundations and extras fixes of W6 with real input (scripts/check-mo-found-w6.mjs), each
// block named by its W6-LIST id, at 1360x840 and 390x664 in Full and Still by default.
//   MB_URL=http://localhost:5241 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs found-w6 [sizes] [tiers]
SUBCOMMANDS['found-w6'] = async function* (args) {
  const { foundW6Sessions } = await import('./check-mo-found-w6.mjs')
  yield* foundW6Sessions(args)
}
// ---- end W6 package B

// ---- R4 (MO rethink, docs/mo-rethink/DIRECTION.md §5 `check-mo right` row): confetti must not cover the why-line (it did
// at G4.3's right answer, d-guided-g4-3-right). A row added to `right`: G4.3 answered right on H2− in L4 by real presses;
// from the why-line's arrival (C + 120, the M-RIGHT rule) until the last confetti piece is gone, every frame reads the
// why-line's box and every confetti piece in the effects layer, and no piece may overlap the box. Full and Lite only throw
// confetti; in Still the row checks that none is thrown. The line is G4.3's own right line (data-k right-G4.3).
async function* confettiRows(args) {
  const { setUp, FILL } = await import('./check-mo-guided.mjs')
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, '390x664']
  const tiers = tiersOf(args[1])
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still' })
      const tag = `${size} ${tier} R4 confetti`
      try {
        await s.goto(`/mo?fx=${tier}`)
        await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
        await setUp(s, { lesson: 'L4', phase: 'independent', entry: 'h2-m1', step: 'G4.3', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2'], fill: FILL['h2-m1'] })
        await s.press('.mo [data-act="inc"][data-id="bond-order"]', { after: 300 })
        // the watch starts before the press, so the why-line's first frame is seen
        const watch = s.eval(() => new Promise((done) => {
          const t0 = performance.now()
          let lineAt = null
          let atLine = null
          let pieces = 0
          let worst = null
          const hits = new Set()
          const step = () => {
            const now = performance.now()
            // G4.3's own right line (a phone's guided panel draws it without the moment, RW1; G4.2's line is still above it)
            const line = document.querySelector('.mo [data-region="panel"] [data-k="right-G4.3"]')
            // the shot on screen when the line arrives: the line's time against its C beat
            if (line && lineAt === null) {
              lineAt = now
              const st = window.__mo.shot()
              atLine = st && st.beats && st.beats.C !== undefined ? { name: st.name, after: Math.round(now - (st.startedAt + st.beats.C)) } : { name: st?.name ?? null, after: null }
            }
            const flying = [...document.querySelectorAll('.mo .mb-fx > i')].filter((p) => Number(getComputedStyle(p).opacity) > 0.05)
            pieces = Math.max(pieces, flying.length)
            if (line && lineAt !== null) {
              const b = line.getBoundingClientRect()
              for (const p of flying) {
                const r = p.getBoundingClientRect()
                if (r.width && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) {
                  hits.add(p)
                  worst ??= `${Math.round(now - lineAt)} ms after the line: piece at ${Math.round(r.left)},${Math.round(r.top)} over the line ${Math.round(b.left)},${Math.round(b.top)} to ${Math.round(b.right)},${Math.round(b.bottom)}`
                }
              }
            }
            if ((lineAt !== null && now - lineAt > 2600) || now - t0 > 9000) return done({ line: lineAt !== null, pieces, hits: hits.size, worst, lineAfterC: atLine?.after ?? null, shot: atLine?.name ?? null })
            requestAnimationFrame(step)
          }
          requestAnimationFrame(step)
        }))
        await s.press('.mo [data-k="g43-btn"] [data-act="check"]', { after: 0 })
        const r = await watch
        s.ok(r.line, `${tag}: G4.3 right on H2−: the why-line shows (${JSON.stringify(r)})`)
        if (tier === 'still') s.ok(r.pieces === 0, `${tag}: Still throws no confetti (${r.pieces} pieces)`)
        else s.ok(r.line && r.hits === 0, `${tag}: the why-line's box is clear of confetti pieces from its arrival at C + 120 to the last piece (${r.hits} pieces over it${r.worst ? `; first ${r.worst}` : ''}; ${r.pieces} pieces in all; shot ${r.shot}, line at C + ${r.lineAfterC})`)
      } catch (e) {
        s.ok(false, `${tag}: ${String(e).split('\n')[0]}`)
      }
      yield s
    }
}
{
  const before = SUBCOMMANDS.right
  SUBCOMMANDS.right = async function* (args) {
    yield* before(args)
    yield* confettiRows(args)
  }
}
// ---- end R4
// ===============================================================================================
// ---- R2 (MO rethink, the stage and camera; plan/rethink/DIRECTION.md §3.1, §3.2, §4 M1, M5, M8, M9, §6 row 2;
// docs/mo-rethink/SEAMS.md). Rows added to `desktop` and `phone` (the stage: sky, the floating top bar and its 63 px,
// the tabs by real presses, the tray's taper) and to `motion`, `lite` and `still` (the camera: data-mo-camera, the
// pivot once per molecule, the stage at identity whenever a cue target on the board is live, H9's turn back, the dive,
// Lite's still sky). Real presses after a hit test; setup through __mo.store where a row says so.
//   MB_URL=http://localhost:5220 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs motion 1360x840
//   MB_R2_ONLY=1 runs only these rows in those modes (to see them red on the base build first).
/** The camera as a check reads it: the root's marks and the computed transforms of the tray's turn and the stage. */
const r2Camera = (s) =>
  s.eval(() => {
    const root = document.querySelector('.mo')
    const turn = document.querySelector('.mo .mo-cam .mb-tray3d-turn')
    const stage = document.querySelector('.mo .mo-stage')
    return { camera: root.dataset.moCamera ?? null, pivot: root.dataset.moPivot ?? null, turn: turn ? getComputedStyle(turn).transform : null, stage: stage ? getComputedStyle(stage).transform : 'none' }
  })
/** Counts every time data-mo-pivot appears on the root, from now on (window.__r2pivots). */
const r2CountPivots = (s) =>
  s.eval(() => {
    window.__r2pivots = 0
    const root = document.querySelector('.mo')
    let on = !!root.dataset.moPivot
    new MutationObserver(() => {
      const now = !!root.dataset.moPivot
      if (now && !on) window.__r2pivots++
      on = now
    }).observe(root, { attributes: true, attributeFilter: ['data-mo-pivot'] })
  })
/** Samples the camera every 40 ms for `ms`; each sample says whether the cue's target sits on the board or its dock. */
async function r2Watch(s, ms) {
  const out = []
  for (let t = 0; t < ms; t += 40) {
    out.push(
      await s.eval(() => {
        const name = window.__mo.cue()
        // a group name glows each of its members (src/modules/mo/cue.ts cueSelector)
        const group = { choices: 'choice', levels: 'level', slots: 'slot', axes: 'axis', ps: 'p', atomboxes: 'atombox', labels: 'label', cards: 'card', boxes: 'box' }[name]
        const els = name ? [...document.querySelectorAll(group ? `.mo [data-cue^="${group}:"]` : `.mo [data-cue="${CSS.escape(name)}"]`)] : []
        const onBoard = els.some((el) => !!el.closest('.mo-board, .mo-dock'))
        const root = document.querySelector('.mo')
        const turn = document.querySelector('.mo .mo-cam .mb-tray3d-turn')
        const stage = document.querySelector('.mo .mo-stage')
        return { cue: name, onBoard, camera: root.dataset.moCamera ?? null, turn: turn ? getComputedStyle(turn).transform : null, stage: stage ? getComputedStyle(stage).transform : 'none', running: !!window.__mo.shot() && !window.__mo.shot().done }
      }),
    )
    await s.wait(40)
  }
  return out
}

/** The stage rows: the sky, the floating top bar (63 px, back pill, four tabs), a tab press, the tray's taper on a screen that draws it. */
async function r2Stage(size, tier) {
  const s = await launch({ size, reducedMotion: tier === 'still' })
  const tag = `${size} ${tier} R2`
  try {
    await s.goto(`/mo?fx=${tier}`)
    await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
    await s.wait(600)
    const st = await s.eval(() => {
      const r = (e) => (e ? e.getBoundingClientRect() : null)
      const top = r(document.querySelector('.mo [data-region="top"]'))
      const back = r(document.querySelector('.mo [data-region="top"] .mo-back'))
      const tabs = [...document.querySelectorAll('.mo [data-region="top"] [role="tab"]')].map((t) => ({ mode: t.dataset.mode, on: t.getAttribute('aria-selected'), text: t.innerText.trim(), box: r(t) }))
      const panel = r(document.querySelector('.mo [data-region="panel"]'))
      return {
        sky: !!document.querySelector('.mo .mb-sky.is-page'),
        tray: !!document.querySelector('.mo [data-region="board"] .mb-tray3d [data-host="board"]') && !!document.querySelector('.mo [data-region="board"] .mb-tray3d [data-host="screen"]'),
        topH: top?.height ?? 0,
        back: back && { w: back.width, h: back.height, in: back.left >= 0 && back.right <= innerWidth },
        tabs: tabs.map((t) => ({ mode: t.mode, on: t.on, text: t.text, h: t.box.height, in: t.box.left >= -0.5 && t.box.right <= innerWidth + 0.5 })),
        title: (() => { const h = document.querySelector('.mo h1.mo-title'); return !!h && h.getBoundingClientRect().width <= 1 && !!h.textContent.trim() })(),
        panel: panel && { top: panel.top, right: innerWidth - panel.right },
        iw: innerWidth,
      }
    })
    console.log(`  ${tag}: top bar ${st.topH.toFixed(1)} px, tabs ${st.tabs.map((t) => t.text).join(' | ')}`)
    s.ok(st.sky, `${tag}: the page sky is mounted (skyHtml page)`)
    s.ok(st.tray, `${tag}: the board and screen hosts stand in the kit tray`)
    s.ok(Math.abs(st.topH - 63) <= 0.5, `${tag}: the floating top bar is 63 px tall, the height the 3D sheet rows use (${st.topH.toFixed(1)})`)
    s.ok(!!st.back && st.back.h >= 43.5 && st.back.w >= 43.5 && st.back.in, `${tag}: the back pill is at least 44 x 44 and on screen (${JSON.stringify(st.back)})`)
    const narrow = st.tabs.length && (await s.eval(() => document.querySelector('.mo [data-region="top"]').getBoundingClientRect().width <= 430))
    const want = ['Lessons', 'Waves', narrow ? 'Build' : 'Free build', 'Practice']
    s.ok(st.tabs.map((t) => t.text).join('|') === want.join('|'), `${tag}: the tabs read ${want.join(', ')} (${st.tabs.map((t) => t.text).join(', ')})`)
    s.ok(st.tabs.length === 4 && st.tabs.every((t) => t.in && t.h >= 33.5), `${tag}: the four tabs sit on screen (${JSON.stringify(st.tabs.map((t) => t.in))})`)
    s.ok(st.tabs.filter((t) => t.on === 'true').map((t) => t.mode).join() === 'lessons', `${tag}: the Lessons tab is marked on the map`)
    s.ok(st.title, `${tag}: the page title is in the page for screen readers, not drawn`)
    if (size === SIZES.desktop) s.ok(!!st.panel && Math.abs(st.panel.top - 14) <= 0.5 && Math.abs(st.panel.right - 14) <= 0.5, `${tag}: the panel is the Lewis card, 14 px from the top and the right (${JSON.stringify(st.panel)})`)
    // a real press on the Practice tab runs setMode; then Lessons brings the map back
    if (st.tabs.length === 4) {
      await s.press('.mo [data-region="top"] [role="tab"][data-mode="practice"]', { after: 500 })
      const p = await s.eval(() => ({ mode: window.__mo.store.getState().mode, on: document.querySelector('.mo [role="tab"][aria-selected="true"]')?.dataset.mode }))
      s.ok(p.mode === 'practice' && p.on === 'practice', `${tag}: a press on Practice opens the Practice tab and marks it (${JSON.stringify(p)})`)
      await s.press('.mo [data-region="top"] [role="tab"][data-mode="lessons"]', { after: 500 })
      s.ok((await s.eval(() => window.__mo.store.getState().mode)) === 'lessons', `${tag}: a press on Lessons brings the lessons back`)
    }
    // the tray's taper in the atom view, against the Lewis tray's 0.875 (DIRECTION.md §3.1) and tray.ts farNearRatio: a
    // probe line along the floor's far edge and one along its near edge, read as drawn. DIRECTION.md "Sam's answers"
    // (2026-12-24, the two map checks): read on a screen that draws the tray, since the map's 3D picture has none:
    // Practice on a desktop; on a phone, where Practice hides the tray, Free build before Lesson 3 opens it. (The
    // lesson-finished screen reads 0.8545 at 390x844 on main too: its board is the tallest)
    const where = size === SIZES.desktop ? 'Practice' : 'Free build, still locked,'
    await s.press(`.mo [data-region="top"] [role="tab"][data-mode="${size === SIZES.desktop ? 'practice' : 'build'}"]`, { after: 0 })
    await s.wait(2200)
    const taper = await s.eval(() => {
      const on = document.querySelector('.mo .mo-cam .mb-tray3d-rim')
      if (!on) return null
      const line = (top) => {
        const e = document.createElement('i')
        e.style.cssText = `position:absolute;left:0;right:0;height:0;${top ? 'top:0' : 'bottom:0'}`
        on.append(e)
        const w = e.getBoundingClientRect().width
        e.remove()
        return w
      }
      const c = getComputedStyle(on)
      return { far: line(true), near: line(false), camera: document.querySelector('.mo').dataset.moCamera, drawn: c.visibility === 'visible' && Number(c.opacity) === 1 && on.getBoundingClientRect().height > 100 }
    })
    if (taper) console.log(`  ${tag}: tray taper far/near ${(taper.far / taper.near).toFixed(3)} (${taper.far.toFixed(1)} / ${taper.near.toFixed(1)} px, ${taper.camera} view)`)
    s.ok(!!taper && taper.drawn && taper.camera === 'atom' && Math.abs(taper.far / taper.near - 0.875) <= 0.02, `${tag}: on ${where} the tray is drawn and tapers as the Lewis tray does (0.875 ± 0.02; ${taper ? `${(taper.far / taper.near).toFixed(3)}, ${taper.drawn ? 'drawn' : 'not drawn'}` : 'no tray'})`)
  } catch (e) {
    s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
    console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
  }
  return s
}

/** The camera rows in one tier: the map in the atom view with its picture flat and no tray; a guided molecule opened by a real press pivots once
 *  (Full, Lite) or not at all (Still); the stage at identity whenever a cue target on the board is live; a step change
 *  on the same molecule does not pivot; a new molecule does; H9's turn back; the dive (Full); Lite's still sky. */
async function r2CameraCase(size, tier) {
  const s = await launch({ size, reducedMotion: tier === 'still' })
  const tag = `${size} ${tier} R2 camera`
  try {
    await s.goto(`/mo?fx=${tier}`)
    await s.page.waitForFunction(() => !!window.__mo && document.querySelector('.mo')?.dataset.moView === 'map', null, { timeout: 15000 })
    await s.wait(800)
    const map = await r2Camera(s)
    // DIRECTION.md "Sam's answers" (2026-12-24, the two map checks): the 3D picture stands on the sky, so it lies flat to
    // the page and no part of the tray is drawn (before: the tray stood turned behind it)
    const flat = await s.eval(() => {
      const pic = document.querySelector('.mo .mo-maptray .mo-mp') ?? document.querySelector('.mo .mo-mp')
      const img = pic?.querySelector('.mo-mp-img')
      const r = pic?.getBoundingClientRect()
      const parts = ['slab', 'rim', 'floor'].map((n) => document.querySelector(`.mo .mo-cam .mb-tray3d-${n}`))
      return {
        picture: !!img && img.complete && img.naturalWidth > 0,
        scale: r ? [r.width / pic.offsetWidth, r.height / pic.offsetHeight].map((v) => Number(v.toFixed(3))) : null,
        tray: parts.filter((e) => e && getComputedStyle(e).visibility === 'visible' && Number(getComputedStyle(e).opacity) > 0).length,
      }
    })
    s.ok(map.camera === 'atom' && map.turn === 'none' && flat.picture && !!flat.scale && flat.scale.every((v) => Math.abs(v - 1) <= 0.01) && flat.tray === 0, `${tag}: the map is in the atom view, its picture flat to the page and no tray drawn (${JSON.stringify({ ...map, ...flat })})`)
    if (tier === 'lite') {
      const sky = await s.eval(() => ({ blobs: [...document.querySelectorAll('.mo .mb-sky .mb-blob')].flatMap((e) => e.getAnimations()).map((a) => a.playState), bubbles: [...document.querySelectorAll('.mo .mb-sky .mb-bub')].filter((e) => getComputedStyle(e).opacity !== '0' && e.getAnimations().length > 0).length }))
      s.ok(sky.blobs.length > 0 && sky.blobs.every((p) => p === 'paused') && sky.bubbles === 0, `${tag}: Lite's sky stands still: clouds paused, no bubble rising (${JSON.stringify(sky)})`)
    }
    await r2CountPivots(s)
    // L3 by a real press on its row opens H2 at G1a (as the Still census above does)
    await s.press('.mo .mo-rowcard[data-v="L3"]', { after: 0 })
    const dive = tier === 'full' ? await s.page.waitForFunction(() => !!document.querySelector('.mo .mo-dive'), null, { timeout: 600, polling: 20 }).then(() => true, () => false) : null
    if (tier === 'full') s.ok(dive, `${tag}: the map's open dives into the picture (a .mo-dive copy plays, M9)`)
    const opening = await r2Watch(s, 3200)
    const pivots = await s.eval(() => window.__r2pivots)
    const end = await r2Camera(s)
    const want = tier === 'still' ? 0 : 1
    s.ok(pivots === want, `${tag}: opening H2 ${tier === 'still' ? 'plays no pivot (the end pose at once)' : 'plays the pivot once'} (${pivots})`)
    s.ok(end.camera === 'diagram' && end.turn === 'none' && !end.pivot, `${tag}: after the opening the camera is in the diagram view, the tray with no transform (${JSON.stringify(end)})`)
    if (tier === 'still') s.ok(opening.every((x) => x.camera === 'diagram' && x.turn === 'none'), `${tag}: in Still the diagram view is set at once (${opening.filter((x) => x.camera !== 'diagram').length} samples in the atom view)`)
    if (tier === 'full') {
      const after = (await s.eval(() => !!document.querySelector('.mo .mo-dive')))
      s.ok(!after, `${tag}: the dive's copy is gone after it plays`)
    }
    // the same molecule's next step: no pivot (setup: the step through the store, as the guided checks do)
    // (on her own with an empty bank: the cue is the board's orbitals, 'slots', a target on the tray; the worked phase
    // would lead with Next)
    await s.eval(() => { const st = window.__mo.store; st.set({ ...st.getState(), step: 'G3', answers: {}, ladder: { main: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known: false } }, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 } }) })
    const fill = await r2Watch(s, 1600)
    s.ok((await s.eval(() => window.__r2pivots)) === want, `${tag}: a step change on the same molecule plays no pivot (${await s.eval(() => window.__r2pivots)})`)
    const live = [...opening, ...fill].filter((x) => x.onBoard)
    s.ok(live.length > 0 && live.every((x) => x.camera === 'diagram' && x.turn === 'none' && x.stage === 'none'), `${tag}: whenever a cue target on the board is live the camera is in the diagram view and the tray and the stage carry no transform (${live.length} live samples, ${live.filter((x) => !(x.camera === 'diagram' && x.turn === 'none' && x.stage === 'none')).map((x) => `${x.cue} ${x.camera} ${x.turn} ${x.stage}`).slice(0, 3).join('; ')})`)
    // a new molecule in the same lesson opens at its count and pivots once more (setup: the next species through the
    // store); a molecule opened straight at a board step does not turn, the guard above (§3.2)
    await s.eval(() => { const st = window.__mo.store; st.set({ ...st.getState(), entry: 'he2', species: 'he2', step: 'G1a', answers: {}, draft: {}, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 } }) })
    await s.wait(2600)
    s.ok((await s.eval(() => window.__r2pivots)) === want * 2, `${tag}: a new molecule plays the pivot once more (${await s.eval(() => window.__r2pivots)})`)
    // the gate closes (setup: no entry and no step, the lesson still open): back to the atom view (M8)
    await s.eval(() => { const st = window.__mo.store; st.set({ ...st.getState(), entry: null, species: null, step: null, screen: null, answers: {} }) })
    await s.wait(2200)
    const h9 = await r2Camera(s)
    s.ok((await s.eval(() => window.__r2pivots)) === want * 3 && h9.camera === 'atom' && h9.turn !== 'none' && !h9.pivot, `${tag}: when the lesson's gate closes the board turns back to the atom view${tier === 'still' ? ' at once' : ' with one pivot'} (${JSON.stringify(h9)}, ${await s.eval(() => window.__r2pivots)} pivots)`)
    s.ok(s.errors.length === 0, `${tag}: no page error (${s.errors[0] ?? ''})`)
  } catch (e) {
    s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
    console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
  }
  return s
}
{
  const r2Sizes = (args, fallback) => (args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : fallback)
  // desktop and phone: the mount's rows as before, then the stage rows
  for (const m of ['desktop', 'phone'])
    SUBCOMMANDS[m] = async function* (args) {
      const sizes = r2Sizes(args, m === 'desktop' ? [SIZES.desktop] : PHONE_HEIGHTS)
      console.log(`check-mo ${m} against ${baseUrl()} (${sizes.join(', ')}; tiers ${tiersOf(args[1]).join(', ')})`)
      // MB_R2_ONLY=1 runs the R2 rows alone (to see them on another build, such as the base)
      if (process.env.MB_R2_ONLY !== '1') {
        for (const size of sizes) for (const tier of tiersOf(args[1])) yield await oneSize(size, tier)
        if (m === 'desktop') yield await failedRead()
      }
      for (const size of sizes) for (const tier of tiersOf(args[1])) yield await r2Stage(size, tier)
    }
  // motion (Full, or the tiers named), lite and still: their rows as before, then the camera rows in that tier
  const before = { motion: SUBCOMMANDS.motion, lite: SUBCOMMANDS.lite, still: SUBCOMMANDS.still }
  for (const m of ['motion', 'lite', 'still'])
    SUBCOMMANDS[m] = async function* (args) {
      if (process.env.MB_R2_ONLY !== '1') yield* before[m](args)
      const tiers = m === 'motion' ? (args[1] ? tiersOf(args[1]) : ['full']) : [m]
      console.log(`check-mo ${m}: R2 camera rows (${tiers.join(', ')})`)
      for (const size of r2Sizes(args, [SIZES.desktop, SIZES.phone])) for (const tier of tiers) yield await r2CameraCase(size, tier)
    }
}
// ---- end R2
// ---- R3 (MO rethink, the board; docs/mo-rethink/DIRECTION.md §3.1 Atoms and Dock, §3.3, §4 M6): rows that run after
// `guided` at the same sizes and tiers. Setup through __mo.store, as every guided row does (MO5); the bond's commit is
// the store write the panel's Check makes, with the director's H-BOND, as the motion rows play H5 (onStep, followShot).
//   desktop: the diagram fits the floor (centered on both axes in the tray, the top band free), 28 to 30 px arrows,
//   the rendered 46 px atoms at the AO column tops (.mo-tag kept, MO5), the app's electrons solid, the dock one centered
//   row with the bank as a tile, and after H-BOND the molecule in the top band, drawn by the state (a redraw keeps it).
//   phone: the 30 px rendered atoms, the app's electrons solid, and every pitch row as before (guided's own rows).
{
  const before = SUBCOMMANDS.guided
  SUBCOMMANDS.guided = async function* (args) {
    yield* before(args)
    const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, '390x664']
    const tiers = tiersOf(args[1])
    console.log(`check-mo guided, R3 board rows, against ${baseUrl()} (${sizes.join(', ')}; ${tiers.join(', ')})`)
    for (const size of sizes)
      for (const tier of tiers) {
        const s = await launch({ size, reducedMotion: tier === 'still' })
        const tag = `${size} ${tier} R3`
        try {
          await s.goto(`/mo?fx=${tier}`)
          await s.page.waitForFunction(() => !!window.__mo)
          await fillStep(s, { lesson: 'L8', species: 'c2', bank: 2, app: { sigma2s: 2, 'sigma2s-star': 2, 'pi2p-y': 1, 'pi2p-z': 1 } })
          const g = await s.eval(async () => {
            const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } }
            const d = window.__mo.diagram()
            // the atom's rendered picture: the element's own file, painted, decoded here and shown (D-0055)
            const picture = async (e) => {
              const at = getComputedStyle(e, '::before')
              const url = /url\("([^"]+)"\)/.exec(at.backgroundImage)?.[1] ?? ''
              const img = new Image()
              img.src = url
              return !!url && new RegExp(`/atom-${e.dataset.tag}\\.[^/]*webp`).test(url) && at.display !== 'none' && Number(at.opacity) > 0.99 && (await img.decode().then(() => img.naturalWidth > 0, () => false))
            }
            const atoms = await Promise.all([...document.querySelectorAll('.mo .mo-tag')].map(async (e) => ({ ...box(e), atom: e.classList.contains('mo-atomtag'), face: !!e.querySelector('.mb-eyes'), art: await picture(e), tag: e.dataset.tag })))
            const app = document.querySelector('.mo .mo-e.is-app path')
            const tray = box(document.querySelector('.mo .mo-tray'))
            const stage = box(document.querySelector('.mo .mo-stage'))
            const arrow = box(document.querySelector('.mo .mo-e.is-app svg'))
            const dock = [...document.querySelectorAll('.mo [data-region="dock"] .mo-bank, .mo [data-region="dock"] .mo-dock-tools button')].map(box)
            return { atoms, app: app ? { dash: app.getAttribute('stroke-dasharray'), fill: app.getAttribute('fill') } : null, tray, stage, arrow, dock, mode: document.querySelector('.mo .mo-tray').dataset.mode, tile: !!document.querySelector('.mo .mo-bank.mb-tile'), top: Math.min(...d.levels.map((v) => v.box.y)), pitch: Math.abs(d.levels[1].box.y - d.levels[0].box.y) }
          })
          const desk = g.mode === 'desktop'
          const size0 = desk ? 46 : 30
          // no faces on the MO atoms: Sam, 2026-12-24, "No faces, as mocked up (Recommended)" (DIRECTION.md "Sam's answers")
          s.ok(g.atoms.length === 2 && g.atoms.every((a) => a.atom && a.art && !a.face && a.tag === 'C' && Math.abs(a.w - size0) < 0.5), `${tag}: a rendered ${size0} px atom without a face at the top of each AO column keeps .mo-tag and data-tag (${JSON.stringify(g.atoms.map((a) => `${a.tag} ${a.w.toFixed(0)} ${a.atom} picture ${a.art} face ${a.face}`))})`)
          s.ok(!!g.app && g.app.dash === null && /url\(#mo-egrad\)/.test(g.app.fill ?? ''), `${tag}: an app-given electron is drawn solid like the student's (${JSON.stringify(g.app)})`)
          // Sam, 2026-12-24, "Faint violet outlines (Recommended)" (DIRECTION.md "Sam's answers"): only electrons that count
          // are solid. O2 has 12 valence electrons, 6 from each atom, so 12 solid in the MOs and 12 outlines left behind.
          await onStep(s, { lesson: 'L10', entry: 'o2', species: 'o2', step: 'G3', board: filledO2 })
          await s.wait(700)
          const o2 = await s.eval(() => {
            const seen = (e) => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) < 0.05) return false } return e.getBoundingClientRect().width > 0 }
            const all = [...document.querySelectorAll('.mo [data-host="board"] .mo-e')].filter(seen).map((e) => {
              const c = getComputedStyle(e.querySelector('path'))
              return { ao: e.classList.contains('mo-ao-e'), solid: c.fill !== 'none' && Number(c.fillOpacity) > 0.95, line: c.stroke !== 'none' && Number(c.strokeOpacity) > 0 }
            })
            return { solid: all.filter((e) => e.solid).length, solidAo: all.filter((e) => e.solid && e.ao).length, moved: all.filter((e) => e.ao && !e.solid && e.line).length, all: all.length }
          })
          s.ok(o2.solid === 12 && o2.solidAo === 0 && o2.moved === 12 && o2.all === 24, `${tag}: a full O2 board shows 12 solid electrons, all in the MOs, and the 12 that moved out of the atoms as outlines (${JSON.stringify(o2)})`)
          if (desk) {
            s.ok(g.arrow.h >= 28 - 0.5 && g.arrow.h <= 30 + 0.5, `${tag}: the electrons are 28 to 30 px tall (${g.arrow.h.toFixed(1)})`)
            const cx = (g.stage.x + g.stage.w / 2) - (g.tray.x + g.tray.w / 2)
            const cy = (g.stage.y + g.stage.h / 2) - (g.tray.y + g.tray.h / 2)
            s.ok(Math.abs(cx) <= 1 && Math.abs(cy) <= 1, `${tag}: the diagram is centered on both axes in the tray (${cx.toFixed(1)}, ${cy.toFixed(1)})`)
            s.ok(g.top - 14 - g.stage.y >= g.pitch - 0.5, `${tag}: one pitch above the top level's arrows is free for the molecule (${(g.top - g.stage.y).toFixed(1)} px over ${g.pitch.toFixed(1)})`)
            const row = g.dock
            const mid = (row[0].x + row[row.length - 1].x + row[row.length - 1].w) / 2
            s.ok(g.tile && row.every((b) => Math.abs(b.y + b.h / 2 - (row[0].y + row[0].h / 2)) <= 2) && Math.abs(mid - (g.tray.x + g.tray.w / 2)) <= 2, `${tag}: the dock is one row centered under the tray, the bank a tile first (${mid.toFixed(0)} vs ${(g.tray.x + g.tray.w / 2).toFixed(0)})`)
            // ---- H-BOND on G4.3: the molecule rides to the top band and stays there, drawn by the state
            await onStep(s, { lesson: 'L10', entry: 'o2', species: 'o2', step: 'G4.3', answers: {}, board: filledO2 })
            await s.wait(500)
            await s.eval(({ still, cuts }) => {
              const st = window.__mo.store
              void window.__mo.play({ play: 'H-BOND', part: null, version: still ? 'end' : 'full', ...(still ? {} : { cuts }) })
              st.set({ ...st.getState(), answers: { 'G4.3': { tries: 1, right: true, given: false, answer: { kind: 'number', value: 2 } } } })
            }, { still: tier === 'still', cuts: tier === 'lite' ? 'lite' : 'none' })
            await followShot(s)
            await s.wait(400)
            const mol = async () => s.eval(() => {
              const t = document.querySelector('.mo .mo-tray').getBoundingClientRect()
              const top = Math.min(...window.__mo.diagram().levels.map((v) => v.box.y))
              const a = [...document.querySelectorAll('.mo .mo-atomtag')].map((e) => e.getBoundingClientRect())
              // the pose is the inline transform; the idle bob (mb-bob, 4 px) moves the box, never the transform
              const tf = [...document.querySelectorAll('.mo .mo-atomtag')].map((e) => e.style.transform)
              return { tf, atoms: a.map((r) => ({ x: Math.round(r.x), y: Math.round(r.y), b: r.bottom, l: r.left, r: r.right })), top, inside: a.every((r) => r.left >= t.left && r.right <= t.right && r.top >= t.top), sticks: document.querySelectorAll('.mo .mo-mol-stick').length, gap: a.length === 2 ? a[1].left - a[0].right : null }
            })
            const m1 = await mol()
            s.ok(m1.atoms.length === 2 && m1.atoms.every((a) => a.b <= m1.top - 14) && m1.inside, `${tag}: after H-BOND both atoms stand in the top band, above the top level's arrows and inside the tray (${JSON.stringify(m1.atoms)} over ${m1.top.toFixed(0)})`)
            s.ok(m1.sticks === 2 && m1.gap > 0 && m1.gap < 60, `${tag}: O2's two bond sticks join the atoms (${m1.sticks} sticks, ${m1.gap?.toFixed(0)} px apart)`)
            await s.eval(() => { const st = window.__mo.store; st.set({ ...st.getState(), view: { ...st.getState().view } }) })
            await s.wait(300)
            const m2 = await mol()
            s.ok(m1.tf.every((t) => t !== '') && JSON.stringify(m2.tf) === JSON.stringify(m1.tf) && m2.sticks === m1.sticks, `${tag}: a redraw keeps the molecule where the film left it (M-0035) (${JSON.stringify(m2.tf)})`)
            s.ok((await s.eval(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.mo-mol') || (a.effect?.target?.classList?.contains('mo-atomtag') && a.animationName !== 'mb-bob')).length)) === 0, `${tag}: no bond film runs at rest`)
          }
        } catch (e) {
          s.ok(false, `${tag}: ${e.message.split('\n')[0]}`)
        }
        yield s
      }
  }
}
// ---- end R3
