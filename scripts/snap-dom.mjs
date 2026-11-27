// DOM and computed-style snapshot of the Lewis module's screens, to prove that a refactor changed
// nothing a student sees (plan platform.md §2.4 step 3). With reduced motion emulated, real input
// only and Math.random seeded, it drives a fixed list of screens at each size and writes, per screen,
// the HTML under the module's root (a canvas kept as a bare <canvas>), the computed style and box
// of every element in it and the styles of its ::before and ::after, the keyframe names its rules use
// with motion on, and those keyframes (scripts/lib/snap.mjs). Take a snapshot on main and one on the branch, then
// diff them. A screen is written only once two captures 250 ms apart agree; one that never settles
// is marked in index.json and fails the run.
//
// Usage: node scripts/snap-dom.mjs take <out dir> [size ...]      sizes: desktop (default) and 390x844 (default), or WIDTHxHEIGHT
//        node scripts/snap-dom.mjs diff <dir a> <dir b> [--allow kit-class,root-vars] [--max 60]
// `take` needs the built site served (pnpm web:build, then pnpm web:serve or serve dist -l <port>),
// with MB_URL pointing at it, and takes the shared browser lock. `diff` exits 1 on any difference that
// is not allowed: `kit-class` (the root's class gains kit) and `root-vars` (the root's inline style
// gains custom properties) are the two the plan allows.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { acquireLock, baseUrl, launch, loadAverage, PressError, releaseLock, sizeOf } from './lib/browser.mjs'
import { exerciseFirst, freeThree, methane, shapesFirst, waterPolarTerm } from './lib/lewis-path.mjs'
import { capture, diffSnaps, PROPS, SCENE_NEAR } from './lib/snap.mjs'

const [cmd, ...rest] = process.argv.slice(2)
const ROOT = '.mb'
const SEED = 20261126
// the containers whose children the 3D scene and the cue loop place on the board (see capture in scripts/lib/snap.mjs)
const SCENE = ['.mb-overlay', '.mb-fx']

/** The screens, in the order they are taken. Each path runs in a fresh browser, so nothing saved carries over. */
const PATHS = [
  ['methane', (b, at) => methane(b, at, { wrongCount: true, middleTerm: true })],
  ['water', waterPolarTerm],
  ['free', freeThree],
  ['shapes', shapesFirst],
  ['exercise', exerciseFirst],
]

// Where the scene's boxes are left out of the snapshot: after the 3D lift, and on the screens where the scene
// lays the atoms out itself (from the check step on, the electron groups push apart, src/chem/repulsion.ts).
// Two runs of one build ended methane-check and methane-shape at 1360 x 840 with hit areas up to 3.5 px apart.
const SCENE_LAYOUT = ['methane-check', 'methane-shape']
const lifted = (b) => b.eval(() => (window.__mb?.scene?.debugPoints?.().lift ?? 0) > 0.001)
const grab = async (b, screen) => b.page.evaluate(capture, { root: ROOT, props: PROPS, scene: SCENE, sceneBoxes: !SCENE_LAYOUT.includes(screen) && !(await lifted(b)), near: SCENE_NEAR })

/** Captures the root until two captures in a row agree. */
async function settled(b, screen) {
  let last = await grab(b, screen)
  for (let i = 0; i < 24; i++) {
    await b.wait(250)
    const now = await grab(b, screen)
    if (last && now && diffSnaps(last, now).length === 0) return { snap: now, settled: true }
    last = now
  }
  return { snap: last, settled: false, changing: last ? diffSnaps(last, await grab(b, screen)).slice(0, 5) : [] }
}

async function take(out, sizes) {
  mkdirSync(out, { recursive: true })
  const index = { url: baseUrl(), root: ROOT, scene: SCENE, seed: SEED, sizes, props: PROPS, screens: [], failures: [], load: { start: loadAverage() } }
  await acquireLock()
  try {
    for (const size of sizes) {
      const dir = join(out, sizeOf(size).name)
      mkdirSync(dir, { recursive: true })
      for (const [name, path] of PATHS) {
        const b = await launch({ size, reducedMotion: true, seed: SEED })
        try {
          await path(b, async (screen) => {
            const { snap, settled: still, changing } = await settled(b, screen)
            if (!snap) throw new Error(`${screen}: no ${ROOT} root on the page`)
            writeFileSync(join(dir, `${screen}.json`), JSON.stringify({ screen, size: sizeOf(size).name, settled: still, ...snap }))
            index.screens.push({ screen, size: sizeOf(size).name, file: `${sizeOf(size).name}/${screen}.json`, settled: still, sceneBoxes: snap.sceneBoxes, nodes: snap.nodes.length })
            console.log(`${sizeOf(size).name} ${screen}: ${snap.nodes.length} nodes${snap.sceneBoxes ? '' : ', scene boxes left out'}${still ? '' : ' NOT SETTLED'}`)
            if (!still) index.failures.push(`${sizeOf(size).name} ${screen}: the screen kept changing (${JSON.stringify(changing)})`)
          })
          if (b.errors.length) index.failures.push(`${sizeOf(size).name} ${name}: page errors: ${b.errors.join(' | ')}`)
        } catch (e) {
          const why = e instanceof PressError ? e.message : String(e.stack ?? e)
          index.failures.push(`${sizeOf(size).name} ${name}: ${why}`)
          console.log(`  FAIL ${sizeOf(size).name} ${name}: ${why.split('\n')[0]}`)
        } finally {
          await b.close()
        }
      }
    }
  } finally {
    releaseLock()
  }
  index.load.end = loadAverage()
  writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 2))
  console.log(`snap-dom take: ${index.screens.length} screens in ${out}, ${index.failures.length} failures`)
  for (const f of index.failures) console.log(` - ${f}`)
  return index.failures.length ? 1 : 0
}

function diff(a, b, allow, max) {
  const ia = JSON.parse(readFileSync(join(a, 'index.json'), 'utf8'))
  const ib = JSON.parse(readFileSync(join(b, 'index.json'), 'utf8'))
  const key = (s) => `${s.size}/${s.screen}`
  const inA = new Map(ia.screens.map((s) => [key(s), s]))
  const inB = new Map(ib.screens.map((s) => [key(s), s]))
  let total = 0
  let shown = 0
  const say = (line) => { total++; if (shown < max) { shown++; console.log(line) } }
  for (const k of inA.keys()) if (!inB.has(k)) say(`${k}: screen missing from ${b}`)
  for (const k of inB.keys()) if (!inA.has(k)) say(`${k}: screen missing from ${a}`)
  for (const [k, sa] of inA) {
    const sb = inB.get(k)
    if (!sb) continue
    const ja = JSON.parse(readFileSync(join(a, sa.file), 'utf8'))
    const jb = JSON.parse(readFileSync(join(b, sb.file), 'utf8'))
    for (const f of diffSnaps(ja, jb, { allow })) {
      if (f.kind === 'html') say(`${k} html at ${f.at}:\n    was ${JSON.stringify(f.was)}\n    now ${JSON.stringify(f.now)}`)
      else if (f.kind === 'style') say(`${k} ${f.path} ${f.prop}: ${f.was} -> ${f.now}`)
      else if (f.kind === 'box') say(`${k} ${f.path} box: ${f.was.join(',')} -> ${f.now.join(',')}`)
      else say(`${k} ${f.path} ${f.kind}`)
    }
  }
  if (total > shown) console.log(`... and ${total - shown} more`)
  console.log(`snap-dom diff: ${inA.size} screens in ${a}, ${inB.size} in ${b}, ${total} differences${allow.length ? ` (allowed: ${allow.join(', ')})` : ''}`)
  return total ? 1 : 0
}

if (cmd === 'take' && rest[0]) {
  const sizes = rest.slice(1).length ? rest.slice(1) : ['desktop', '390x844']
  process.exitCode = await take(rest[0], sizes)
} else if (cmd === 'diff' && rest[0] && rest[1]) {
  const flag = (name, dflt) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : dflt }
  const allow = (flag('--allow', '') ?? '').split(',').filter(Boolean)
  const bad = allow.filter((x) => !['kit-class', 'root-vars'].includes(x))
  if (bad.length) { console.log(`unknown allowance ${bad.join(', ')}: use kit-class or root-vars`); process.exit(2) }
  process.exitCode = diff(rest[0], rest[1], allow, Number(flag('--max', '60')))
} else {
  console.log('usage: node scripts/snap-dom.mjs take <out dir> [size ...] | diff <dir a> <dir b> [--allow kit-class,root-vars] [--max 60]')
  process.exitCode = 2
}
