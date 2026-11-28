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
//     after load; then, with a glow on (?cue=probe: the back button is marked data-cue-probe and the cue woken through
//     __mo.store), the glow and the hand are on the button, the census stays at 0 loops, and when the mark moves to
//     the title the glow follows it with no wake (DESIGN-SPEC §6.4, §7.3);
//   - a real press on the back button goes home (once per size, Full);
//   - desktop also opens /mo with the saved list and place reads refused (BUILD-LOG follow-up "a failed place read").
// W4b and W5 add the subcommands of §9.2 (guided, extras, terms, predict, free, practice, motion, still, lite).
//
//   MB_URL=http://localhost:5225 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs desktop
//   MB_URL=http://localhost:5225 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs phone
import { baseUrl, launch, loadAverage, PHONE_HEIGHTS, SIZES } from './lib/browser.mjs'

const mode = process.argv[2] ?? 'desktop'
if (mode !== 'desktop' && mode !== 'phone') {
  console.log('usage: node scripts/check-mo.mjs desktop|phone')
  process.exit(2)
}
const sizes = mode === 'desktop' ? [SIZES.desktop] : PHONE_HEIGHTS
const TIERS = ['full', 'lite', 'still']

let passed = 0
const failed = []
const tally = (s) => {
  passed += s.passed
  failed.push(...s.failed)
  for (const e of s.errors) failed.push(`${s.size.name}: page error ${e.split('\n')[0]}`)
}

/** Opens /mo pinned to a tier and waits for the handle. */
async function open(s, tier) {
  await s.goto(`/mo?fx=${tier}${tier === 'still' ? '&cue=probe' : ''}`)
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
    s.ok(root.parts.join(',') === 'found,diagram,guided,shape3d,terms', `${tag}: the five parts mounted in order (${root.parts.join(', ')})`)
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

      // a glow on: mark the back button and wake the cue through the store (setup, not input)
      const glowFrom = await s.pageNow()
      await s.eval(() => {
        document.querySelector('.mo [data-act="back"]').setAttribute('data-cue-probe', '')
        window.__mo.store.set({ ...window.__mo.store.getState() })
      })
      await s.wait(1000)
      const lit = () =>
        s.eval(() => {
          const near = (a, b) => Math.abs(a - b) <= 6
          const on = [...document.querySelectorAll('.mo .mb-fx .mb-halo.is-on')]
          const target = document.querySelector('.mo [data-cue-probe]').getBoundingClientRect()
          const halo = on[0]?.getBoundingClientRect()
          return {
            halos: on.length,
            hand: document.querySelector('.mo .mb-fx .mb-finger')?.classList.contains('is-on') ?? false,
            around: !!halo && near(halo.left, target.left - 5) && near(halo.top, target.top - 5) && near(halo.right, target.right + 5) && near(halo.bottom, target.bottom + 5),
            anims: document.getAnimations().length,
          }
        })
      const first = await lit()
      s.ok(first.halos === 1 && first.hand && first.around, `${tag}: a woken cue glows around the back button with the hand on (${JSON.stringify(first)})`)
      s.ok(first.anims === 0, `${tag}: getAnimations() empty with the glow on (${first.anims})`)
      // the mark moves to the title with no wake: the cue's DOM watch draws it there
      await s.eval(() => {
        document.querySelector('.mo [data-cue-probe]').removeAttribute('data-cue-probe')
        document.querySelector('.mo .mo-title').setAttribute('data-cue-probe', '')
      })
      await s.wait(500)
      const moved = await lit()
      s.ok(moved.halos === 1 && moved.around, `${tag}: the glow follows its target to the title with no loop (${JSON.stringify(moved)})`)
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
