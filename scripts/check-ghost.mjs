// The ghost check (plan platform.md §2.4 step 5, PM-2026-11-27-k1 A): when text leaves a region of the
// Lewis module, the painter draws a copy of it in a closed shadow root (the leaving copy, `deflate` in
// the painter) and that copy has to look like the text it copies. With motion on and real input only,
// this script drives the Lewis board (methane from the count step to the end, with a wrong count), the
// shapes quiz (a coach card replaced after a second wrong pick) and the first exercise (a wrong total,
// then the right one), and reads every leaving copy that appears.
//
// - The original: the page's own `innerHTML` setter is wrapped (in this browser only) so that, when a
//   painter region (top, ledger, checks, dock, panel) is redrawn, every element in it is read just
//   before its markup is replaced: the frame it was last drawn in.
// - The copy: when a copy's host is attached, a `debugger` statement in this script's own observer pauses
//   the page, the CDP Animation domain stops every animation (playback rate 0), and the closed shadow
//   root is read through CDP (`DOM.getDocument` with `pierce: true`). Each element of each copy is read
//   with `getComputedStyle` over the snap-dom property list (scripts/lib/snap.mjs `PROPS`), the custom
//   properties the Lewis rules read (`--font`, `--display`, `--ease`, every `--r-*`) and its box. Then the
//   page goes on.
// - Before every input the script waits for the regions' entrances to end, so an original is read at
//   rest and two runs read the same values.
//
// Pass rule (absolute): each copied element's font, color, background, border, padding and box size equal
// its original's, the piece's `animation-name` is `mb-deflate`, and no custom property is empty. Coverage:
// at least one copy from the panel, the ledger and the dock on the board, one on the shapes quiz and one on
// the first exercise. The top bar and the strip of checks have no pieces in the painter today, so no copy
// leaves them; any copy that does is checked the same way.
//
// Usage: node scripts/check-ghost.mjs take <out dir> [size ...] [--expect-fail <file>] [--break font] [--shots]
//        node scripts/check-ghost.mjs diff <dir a> <dir b> [--max 40]
// Sizes default to 1360x840, 390x664 and 320x568. `take` needs the built site served (MB_URL) and takes
// the browser lock (or runs inside `node scripts/lib/browser.mjs --locked`). It writes <size>/<path>.json,
// index.json and failures.txt (one failure id per line), and prints counts, failures and paths only.
// `--expect-fail <file>` takes such a list: a failure on it does not fail the run, and one that no longer
// fails is printed as "now passes". `--break font` blanks `--font` on every copy through CDP before it is
// read (the break test: the run must fail). `--shots` saves a screenshot before each input that made a
// copy and one with the copy frozen. `diff` compares two takes (two runs of one build must give 0).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { acquireLock, baseUrl, launch, loadAverage, PressError, releaseLock, sizeOf } from './lib/browser.mjs'
import { freeThree, methane, open } from './lib/lewis-path.mjs'
import { PROPS } from './lib/snap.mjs'

const SEED = 20261127
const SIZES = ['1360x840', '390x664', '320x568']
const REGIONS = { 'mb-top': 'top', 'mb-ledger': 'ledger', 'mb-checkbar': 'checks', 'mb-dock': 'dock', 'mb-panel': 'panel' }
const REGION_SEL = Object.keys(REGIONS).map((c) => `.${c}`).join(', ')
const VARS = ['--font', '--display', '--ease']
/** The properties the absolute rule compares, copy against original (plan §2.4 step 5 (a)). */
const SAME = PROPS.filter((p) => /^(font-|line-height|letter-spacing|color$|background-|border-|padding-)/.test(p))
/** What may differ between two runs of one build: nothing. Moments a path has to make, by path. */
/** What an idle loop moves: left out of the diff for an original that was looping when it was read. */
const MOTION = ['transform', 'translate', 'scale', 'rotate', 'opacity']
/** Where the painter puts a copied piece, written inline from its box on screen: left out of the diff for the piece itself. */
const PLACE = ['top', 'right', 'bottom', 'left']
const SETTLE_MS = 1000
const NEED = { board: ['panel', 'dock'], free: ['ledger'], shapes: ['panel'], exercise: ['panel'] }

const [cmd, ...rest] = process.argv.slice(2)
const VALUED = ['--expect-fail', '--break', '--max']
const SWITCHES = ['--shots']
const flag = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : null }
const has = (name) => rest.includes(name)
const positional = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && VALUED.includes(rest[i - 1])))
const badArg = rest.find((a, i) => (a.startsWith('--') && !VALUED.includes(a) && !SWITCHES.includes(a)) || (VALUED.includes(a) && (!rest[i + 1] || rest[i + 1].startsWith('--'))))

/** Runs in the page before the app: reads each painter region's elements before a redraw replaces them,
 *  and pauses the page (when the checker asks) the moment a leaving copy's host is attached. */
function installWatch({ regionSel, props, vars }) {
  const orig = new WeakMap()
  let all = null
  // the custom properties to read: the fixed ones and every --r-* the module's root resolves
  const varList = () => {
    if (all) return all
    const root = document.querySelector('.mb')
    if (!root) return vars
    all = [...vars, ...[...getComputedStyle(root)].filter((n) => n.startsWith('--r-')).sort()]
    return all
  }
  const read = (el) => {
    const cs = getComputedStyle(el)
    const style = {}
    for (const p of props) style[p] = cs.getPropertyValue(p)
    const v = {}
    for (const n of varList()) v[n] = cs.getPropertyValue(n).trim()
    // the layout size, before transforms: a piece still growing in, or a pressed button, is scaled
    const box = el instanceof HTMLElement ? [el.offsetWidth, el.offsetHeight] : [cs.width, cs.height]
    // an idle loop (a ball's bob, a blink) moves it whenever it is read: the diff leaves its motion out
    const loop = el.getAnimations().some((a) => a.effect?.getComputedTiming().iterations === Infinity)
    return loop ? { style, vars: v, box, loop } : { style, vars: v, box }
  }
  const rest = new WeakMap()
  // where an element sits in its region (region, child indexes, data-key): the original's identity, the same in every run
  const where = new WeakMap()
  const place = (region, el) => {
    const steps = []
    for (let n = el; n && n !== region; n = n.parentElement) steps.unshift(`${[...n.parentElement.children].indexOf(n)}${n.tagName.toLowerCase()}`)
    const key = el.getAttribute('data-key')
    return `${[...region.classList].find((c) => regionSel.includes(`.${c}`)) ?? '?'}/${steps.join('>')}${key ? `[${key}]` : ''}`
  }
  const set = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML').set
  const get = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML').get
  Object.defineProperty(Element.prototype, 'innerHTML', {
    configurable: true,
    get() { return get.call(this) },
    set(html) {
      if (this.isConnected && this.matches?.(regionSel)) {
        for (const el of this.querySelectorAll('*')) {
          if (rest.has(el)) continue
          where.set(el, place(this, el))
          // made by this input's first redraw: it may still be under the pointer or pressed
          const r = read(el)
          const under = [':hover', ':active', ':focus-visible'].filter((q) => el.matches(q))
          orig.set(el, under.length ? { ...r, under } : r)
        }
      }
      set.call(this, html)
    },
  })
  const watch = {
    pause: true, hosts: 0, varList, orig, rest, where, read,
    /** Reads every element of every painter region at rest, before an input: nothing pressed, nothing moving. */
    restRead() { for (const region of document.querySelectorAll(regionSel)) for (const el of region.querySelectorAll('*')) { rest.set(el, read(el)); where.set(el, place(region, el)) } },
  }
  window.__ghostWatch = watch
  new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) {
      if (n.nodeType !== 1 || !n.classList.contains('mb-ghost')) continue
      watch.hosts++
      // eslint-disable-next-line no-debugger
      if (watch.pause) debugger // the checker reads the copy now, through CDP, then lets the page go on
    }
  }).observe(document, { childList: true, subtree: true })
}

/** Runs on a copied piece (`this`): reads it and everything inside it, and the original of each. */
function readCopy() {
  const w = window.__ghostWatch
  const name = (el) => `${el.tagName.toLowerCase()}${[...el.classList].filter((c) => !/^is-/.test(c)).map((c) => `.${c}`).join('')}`
  let shell = this
  while (shell.parentElement?.parentElement) shell = shell.parentElement
  const els = [this, ...this.querySelectorAll('*')]
  const pathOf = (el) => {
    const steps = []
    for (let n = el; n && n !== this; n = n.parentElement) steps.unshift(`${[...n.parentElement.children].indexOf(n)}${name(n)}`)
    return steps.join('>') || '.'
  }
  return {
    region: [...shell.classList].join(' '),
    piece: name(this),
    origin: w.where.get(this) ?? null,
    text: (this.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 48),
    nodes: els.map((el) => ({ path: pathOf(el), copy: w.read(el), orig: w.rest.get(el) ?? w.orig.get(el) ?? null, origAt: w.rest.has(el) ? 'rest' : w.orig.has(el) ? 'redraw' : null })),
  }
}

/** Finds every leaving copy in the closed shadow roots through CDP and reads it. */
async function readCopies(b, { breakFont }) {
  const { root } = await b.cdp.send('DOM.getDocument', { depth: -1, pierce: true })
  const pieces = []
  const walk = (n, inGhost) => {
    const attrs = {}
    for (let i = 0; i < (n.attributes?.length ?? 0); i += 2) attrs[n.attributes[i]] = n.attributes[i + 1]
    if (inGhost && /mb-deflate/.test(attrs.style ?? '')) { pieces.push(n); return }
    const host = !inGhost && n.nodeName === 'SPAN' && /(^|\s)mb-ghost(\s|$)/.test(attrs.class ?? '')
    // a copy that is still on the page from an earlier pause was read then
    if (host && b.readHosts.has(n.backendNodeId)) return
    if (host) b.readHosts.add(n.backendNodeId)
    const ghost = inGhost || host
    for (const c of n.children ?? []) walk(c, ghost)
    for (const s of n.shadowRoots ?? []) walk(s, ghost)
  }
  walk(root, false)
  const out = []
  for (const p of pieces) {
    if (breakFont) {
      const attrs = {}
      for (let i = 0; i < p.attributes.length; i += 2) attrs[p.attributes[i]] = p.attributes[i + 1]
      await b.cdp.send('DOM.setAttributeValue', { nodeId: p.nodeId, name: 'style', value: `${attrs.style};--font: ;` })
    }
    const { object } = await b.cdp.send('DOM.resolveNode', { backendNodeId: p.backendNodeId })
    const r = await b.cdp.send('Runtime.callFunctionOn', { objectId: object.objectId, functionDeclaration: readCopy.toString(), returnByValue: true })
    if (r.exceptionDetails) throw new Error(`reading a copy failed: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`)
    out.push(r.result.value)
    await b.cdp.send('Runtime.releaseObject', { objectId: object.objectId })
  }
  return out
}

/** Sets a session up for the check: the watch in the page, the pause at each copy, the wait before each input. */
async function prepare(b, { breakFont, shots, dir, name }) {
  await b.page.addInitScript({ content: `(${installWatch})(${JSON.stringify({ regionSel: REGION_SEL, props: PROPS, vars: VARS })});` })
  b.copies = []
  b.readHosts = new Set()
  b.moment = `${name}-open`
  b.inputs = 0
  b.readErrors = []
  let shotN = 0
  await b.cdp.send('Debugger.enable')
  await b.cdp.send('Animation.enable')
  b.cdp.on('Debugger.paused', async (e) => {
    let found = []
    try {
      if (e.reason !== 'other' && e.reason !== 'debugCommand') return
      await b.cdp.send('Animation.setPlaybackRate', { playbackRate: 0 })
      found = await readCopies(b, { breakFont })
      for (const c of found) b.copies.push({ moment: `${b.moment} #${b.inputs}`, screen: b.moment, ...c })
    } catch (err) {
      b.readErrors.push(String(err.message ?? err))
    } finally {
      // a page left paused would hang the run with the lock held: try twice, then close the browser so the path fails
      const go = () => b.cdp.send('Debugger.resume')
      await go().catch(() => go()).catch((err) => { b.readErrors.push(`the page could not be resumed: ${err.message}`); b.close().catch(() => {}) })
    }
    if (shots && found.length) {
      const n = String(++shotN).padStart(2, '0')
      if (b.lastBefore) writeFileSync(join(dir, `${name}-${n}-before.png`), Buffer.from(b.lastBefore, 'base64'))
      const png = await b.cdp.send('Page.captureScreenshot', { format: 'png' }).catch(() => null)
      if (png) writeFileSync(join(dir, `${name}-${n}-copy.png`), Buffer.from(png.data, 'base64'))
    }
    await b.cdp.send('Animation.setPlaybackRate', { playbackRate: 1 }).catch(() => {})
  })
  // before each input: the regions' entrances have ended, so an original is read at rest
  const atRest = () => b.page.waitForFunction((sel) => document.getAnimations().every((a) => {
    const t = a.effect?.target
    if (!t || !t.closest?.(sel)) return true
    const end = a.effect.getComputedTiming().endTime
    return !Number.isFinite(end) || a.playState !== 'running'
  }), REGION_SEL, { timeout: 4000, polling: 50 }).catch(() => {})
  // after the mouse leaves: no transition runs on a region's element or on any ancestor of one (a :hover background
  // fades back over 0.15 s, M-0028). Capped at SETTLE_MS; a run that hits the cap counts it in index.json `settleCapped`.
  const settled = () => b.page.waitForFunction((sel) => document.getAnimations().every((a) => {
    const t = a.effect?.target
    if (!t || !(t.closest?.(sel) || [...document.querySelectorAll(sel)].some((r) => t.contains(r)))) return true
    const end = a.effect.getComputedTiming().endTime
    return !Number.isFinite(end) || a.playState !== 'running'
  }), REGION_SEL, { timeout: SETTLE_MS, polling: 'raf' }).then(() => true, () => false)
  b.settleCapped = 0
  const before = async () => {
    await atRest()
    // the mouse leaves the last thing it pressed, so no original is read hovered (a real move, to the top left corner)
    if (!b.touch) { await b.cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2, button: 'none' }); await b.wait(60) }
    if (!(await settled())) b.settleCapped++
    await b.eval(() => window.__ghostWatch.restRead())
    b.inputs++
    if (shots) {
      const png = await b.cdp.send('Page.captureScreenshot', { format: 'png' }).catch(() => null)
      if (png) b.lastBefore = png.data
    }
  }
  // before the hit test of every press, tap, drag and key, so a control that was still moving is aimed at where it rests
  for (const name of ['press', 'tapAt', 'drag', 'key']) {
    const real = b[name].bind(b)
    b[name] = async (...args) => { await before(); return real(...args) }
  }
}

/** The board: methane from the count step to the end of step 7, with a wrong count and the "outer atoms" card. */
async function board(b) {
  await methane(b, async (screen) => { b.moment = screen; b.inputs = 0 }, { wrongCount: true, middleTerm: true })
}

/** Free build with three atoms (scripts/lib/lewis-path.mjs), then Clear: the Charge tile leaves the counter (the ledger's moment). */
async function free(b) {
  await freeThree(b, async (screen) => { b.moment = screen; b.inputs = 0 })
  await b.press('[data-key="clear"]')
  await b.wait(700)
}

/** The shapes quiz: picks the open part's choices in order until one is wrong (a coach card), then picks
 *  the next choice, which replaces the card. The deal is seeded, so every run gets the same question. */
async function shapes(b) {
  await open(b, '/shapes')
  await b.press('[data-key="sq-phase-quiz"]')
  await b.wait(900)
  b.moment = 'shapes-quiz'
  b.inputs = 0
  const q = () => b.eval(() => window.__mb.store.getState().shapes.q)
  for (let tries = 0; tries < 12; tries++) {
    const now = await q()
    const a = now.asks.find((x) => x.right === null)
    if (!a) {
      await b.press('.mb-panel .mb-btn-main')
      await b.wait(700)
      continue
    }
    const coached = a.picks.length > 0 && (await b.page.locator('.mb-panel .mb-coach').count()) > 0
    const choice = a.choices.find((c) => !a.picks.includes(c))
    await b.press(`.mb-panel [data-act="sq-pick"][data-pick="${choice}"]`)
    await b.wait(700)
    if (coached) return
  }
  throw new Error('the shapes quiz never showed a coach card that a second pick replaced')
}

/** The first exercise: a wrong valence total (a coach card), the right one (the card goes, inside its part, with no copy), then Change molecule (the sheet's parts leave). */
async function exercise(b) {
  await open(b, '/exercises')
  b.moment = 'exercise-first'
  b.inputs = 0
  const formula = await b.eval(() => window.__mb.store.problemOf().formula)
  const VALENCE = { H: 1, C: 4, N: 5, O: 6, F: 7, S: 6, Cl: 7, P: 5, B: 3, Br: 7, I: 7, Xe: 8, Be: 2, Si: 4, Se: 6 }
  const charge = await b.eval(() => window.__mb.store.problemOf().charge ?? 0)
  let total = -charge
  for (const [el, n] of formula) {
    if (VALENCE[el] === undefined) throw new Error(`no valence for ${el}: add it to the exercise path`)
    total += VALENCE[el] * n
  }
  await b.typeInto('[data-key="ex-valence"]', String(total + 1))
  await b.press('[data-key="ex-valence-check"]')
  await b.page.waitForSelector('.mb-panel .mb-coach', { timeout: 4000 })
  await b.wait(500)
  await b.press('[data-key="ex-valence"]')
  for (let i = 0; i < 4; i++) await b.key('Backspace')
  await b.page.keyboard.type(String(total), { delay: 30 })
  await b.press('[data-key="ex-valence-check"]')
  await b.wait(700)
  if (await b.page.locator('[data-key="ex-valence"]').count()) throw new Error(`the total ${total} was not taken as right`)
  // the sheet's parts never leave while it is worked (each part keeps its box, data-kv=""): they leave when the picker opens
  await b.press('[data-key="picker"]')
  await b.wait(700)
}

const PATHS = [['board', board], ['free', free], ['shapes', shapes], ['exercise', exercise]]

/** The absolute rule for one copy. Returns failures as { id, says }. */
function judge(size, path, c, key) {
  const out = []
  const fail = (what, says) => out.push({ id: `${size}|${path}|${c.moment}|${key}|${what}`, says })
  const top = c.nodes[0]
  if (top.copy.style['animation-name'] !== 'mb-deflate') fail('.|animation-name', `animation-name is ${top.copy.style['animation-name']}, not mb-deflate`)
  for (const n of c.nodes) {
    for (const [v, val] of Object.entries(n.copy.vars)) if (!val) fail(`${n.path}|${v}`, `${n.path} ${v} is empty`)
    if (!n.orig) { fail(`${n.path}|original`, `${n.path}: the original was not read before it left`); continue }
    const why = n.orig.under ? ` (the original was read ${n.orig.under.join(' ')})` : ''
    for (const p of SAME) if (n.copy.style[p] !== n.orig.style[p]) fail(`${n.path}|${p}`, `${n.path} ${p}: ${n.orig.style[p]} -> ${n.copy.style[p]}${why}`)
    if (n.orig.box.join() !== n.copy.box.join()) fail(`${n.path}|box`, `${n.path} box: ${n.orig.box.join('x')} -> ${n.copy.box.join('x')}`)
  }
  return out
}

async function take(out, sizes) {
  const expectFile = flag('--expect-fail')
  const expected = new Set(expectFile ? readFileSync(expectFile, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : [])
  const breakFont = flag('--break') === 'font'
  if (flag('--break') && !breakFont) { console.log('unknown --break: use --break font'); return 2 }
  mkdirSync(out, { recursive: true })
  const index = { url: baseUrl(), seed: SEED, sizes, break: breakFont ? 'font' : null, files: [], copies: 0, failures: [], problems: [], settleCapped: 0, load: { start: loadAverage() } }
  const failures = []
  await acquireLock()
  try {
    for (const size of sizes) {
      const sz = sizeOf(size).name
      const dir = join(out, sz)
      mkdirSync(dir, { recursive: true })
      for (const [name, path] of PATHS) {
        let b = null
        try {
          b = await launch({ size, seed: SEED })
          await prepare(b, { breakFont, shots: has('--shots'), dir, name })
          await path(b)
          await b.wait(400)
          const hosts = await b.eval(() => window.__ghostWatch.hosts)
          const copies = b.copies.map((c) => ({ ...c }))
          const seen = new Map()
          const seenAt = new Map()
          for (const c of copies) {
            const base = `${REGIONS[c.region.split(' ')[0]] ?? c.region} ${c.piece} "${c.text}"`
            // inputKey: the moment with its input count, as failure ids name it (a retried input shifts the count)
            const n = (seen.get(`${c.moment}|${base}`) ?? 0) + 1
            seen.set(`${c.moment}|${base}`, n)
            c.key = n > 1 ? `${base} (${n})` : base
            c.inputKey = `${c.moment} ${c.key}`
            // stableKey: the screen, the region and where the original sat in it; the same when an input is retried
            const stable = `${c.screen} ${base} @${c.origin ?? '?'}`
            const m = (seenAt.get(stable) ?? 0) + 1
            seenAt.set(stable, m)
            c.stableKey = m > 1 ? `${stable} (${m})` : stable
          }
          const regions = [...new Set(copies.map((c) => REGIONS[c.region.split(' ')[0]] ?? c.region))]
          for (const need of NEED[name]) if (!regions.includes(need)) failures.push({ id: `${sz}|${name}|coverage|${need}`, says: `no leaving copy from the ${need} on the ${name} path` })
          if (b.readErrors.length) index.problems.push(`${sz} ${name}: ${b.readErrors.length} copy reads failed: ${b.readErrors[0]}`)
          if (b.errors.length) index.problems.push(`${sz} ${name}: page errors: ${b.errors.slice(0, 3).join(' | ')}`)
          for (const c of copies) failures.push(...judge(sz, name, c, c.key))
          const file = `${sz}/${name}.json`
          index.settleCapped += b.settleCapped
          writeFileSync(join(out, file), JSON.stringify({ size: sz, path: name, hosts, vars: await b.eval(() => window.__ghostWatch.varList()), copies }, null, 1))
          index.files.push({ file, size: sz, path: name, hosts, copies: copies.length, regions, moments: [...new Set(copies.map((c) => `${c.moment} (${REGIONS[c.region.split(' ')[0]] ?? c.region})`))] })
          index.copies += copies.length
          console.log(`${sz} ${name}: ${copies.length} copies from ${hosts} hosts, regions ${regions.join(', ') || 'none'}`)
        } catch (e) {
          const why = e instanceof PressError ? e.message : String(e.stack ?? e)
          index.problems.push(`${sz} ${name}: ${why.split('\n')[0]}`)
          console.log(`  FAIL ${sz} ${name}: ${why.split('\n')[0]}`)
        } finally {
          await b?.close().catch(() => {})
        }
      }
    }
  } finally {
    releaseLock()
  }
  index.load.end = loadAverage()
  const unexpected = failures.filter((f) => !expected.has(f.id))
  const failed = new Set(failures.map((f) => f.id))
  const nowPass = [...expected].filter((id) => !failed.has(id) && sizes.some((s) => id.startsWith(`${sizeOf(s).name}|`)))
  index.failures = failures
  index.expectFail = expectFile ? { file: expectFile, listed: expected.size, stillFailing: failures.length - unexpected.length, nowPass } : null
  writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 1))
  writeFileSync(join(out, 'failures.txt'), failures.map((f) => f.id).join('\n') + (failures.length ? '\n' : ''))
  writeFileSync(join(out, 'failures-said.txt'), failures.map((f) => `${f.id}\n    ${f.says}`).join('\n') + '\n')
  // counts by size, path and rule
  const tally = new Map()
  for (const f of failures) {
    const parts = f.id.split('|')
    const [sz, path] = parts
    const what = parts[2] === 'coverage' ? `coverage ${parts[3]}` : parts[5]
    const k = `${sz} ${path} ${what}${expected.has(f.id) ? ' (expected)' : ''}`
    tally.set(k, (tally.get(k) ?? 0) + 1)
  }
  for (const [k, n] of [...tally].sort()) console.log(`  ${n} x ${k}`)
  for (const p of index.problems) console.log(`  PROBLEM ${p}`)
  if (nowPass.length) console.log(`  now passes (on the expect-fail list, not failing): ${nowPass.length}`)
  console.log(`check-ghost take: ${index.copies} copies, ${failures.length} failures (${unexpected.length} not expected), ${index.problems.length} problems, ${index.settleCapped} settle waits capped; ${join(out, 'index.json')}, ${join(out, 'failures-said.txt')}`)
  return unexpected.length || index.problems.length ? 1 : 0
}

function diff(a, b, max) {
  const ia = JSON.parse(readFileSync(join(a, 'index.json'), 'utf8'))
  const ib = JSON.parse(readFileSync(join(b, 'index.json'), 'utf8'))
  let total = 0
  let shown = 0
  const say = (line) => { total++; if (shown < max) { shown++; console.log(line) } }
  const files = new Set([...ia.files, ...ib.files].map((f) => f.file))
  for (const file of [...files].sort()) {
    if (!existsSync(join(a, file))) { say(`${file}: missing from ${a}`); continue }
    if (!existsSync(join(b, file))) { say(`${file}: missing from ${b}`); continue }
    const ja = JSON.parse(readFileSync(join(a, file), 'utf8'))
    const jb = JSON.parse(readFileSync(join(b, file), 'utf8'))
    // keyed without the input count; if either take is from before stableKey, both are keyed by the moment and count
    const stable = [...ja.copies, ...jb.copies].every((c) => c.stableKey)
    const keyOf = (c) => (stable ? c.stableKey : `${c.moment} ${c.key}`)
    const ka = new Map(ja.copies.map((c) => [keyOf(c), c]))
    const kb = new Map(jb.copies.map((c) => [keyOf(c), c]))
    for (const k of ka.keys()) if (!kb.has(k)) say(`${file} ${k}: copy missing from ${b}`)
    for (const k of kb.keys()) if (!ka.has(k)) say(`${file} ${k}: copy missing from ${a}`)
    if (ja.hosts !== jb.hosts) say(`${file}: ${ja.hosts} copy hosts -> ${jb.hosts}`)
    if ((ja.vars ?? []).join() !== (jb.vars ?? []).join()) say(`${file}: custom properties read: ${(ja.vars ?? []).join(' ')} -> ${(jb.vars ?? []).join(' ')}`)
    for (const [k, ca] of ka) {
      const cb = kb.get(k)
      if (!cb) continue
      if (ca.region !== cb.region) say(`${file} ${k}: region ${ca.region} -> ${cb.region}`)
      const nb = new Map(cb.nodes.map((n) => [n.path, n]))
      for (const na of ca.nodes) {
        const m = nb.get(na.path)
        if (!m) { say(`${file} ${k} ${na.path}: element missing from ${b}`); continue }
        if (na.origAt !== m.origAt) say(`${file} ${k} ${na.path}: original read at ${na.origAt} -> ${m.origAt}`)
        for (const side of ['orig', 'copy']) {
          const x = na[side]
          const y = m[side]
          if (!x || !y) { if (!x !== !y) say(`${file} ${k} ${na.path} ${side}: read in one run only`); continue }
          // the piece's place in its copy is written inline from where it was on screen (deflate), so a 1 px scroll differs
          if ((x.under ?? []).join() !== (y.under ?? []).join()) say(`${file} ${k} ${na.path} ${side}: read ${(x.under ?? []).join(' ') || 'at rest'} -> ${(y.under ?? []).join(' ') || 'at rest'}`)
          if (!!x.loop !== !!y.loop) say(`${file} ${k} ${na.path} ${side}: idle loop ${!!x.loop} -> ${!!y.loop}`)
          const loose = side === 'orig' ? (x.loop && y.loop ? MOTION : []) : na.path === '.' ? PLACE : []
          for (const p of Object.keys({ ...x.style, ...y.style })) if (!loose.includes(p) && x.style[p] !== y.style[p]) say(`${file} ${k} ${na.path} ${side} ${p}: ${x.style[p]} -> ${y.style[p]}`)
          for (const v of Object.keys({ ...x.vars, ...y.vars })) if (x.vars[v] !== y.vars[v]) say(`${file} ${k} ${na.path} ${side} ${v}: ${x.vars[v]} -> ${y.vars[v]}`)
          if (x.box.join() !== y.box.join()) say(`${file} ${k} ${na.path} ${side} box: ${x.box.join('x')} -> ${y.box.join('x')}`)
        }
      }
      for (const n of cb.nodes) if (!ca.nodes.some((x) => x.path === n.path)) say(`${file} ${k} ${n.path}: element missing from ${a}`)
    }
  }
  if (total > shown) console.log(`... and ${total - shown} more`)
  console.log(`check-ghost diff: ${files.size} files, ${total} differences`)
  return total ? 1 : 0
}

if (badArg) {
  console.log(`check-ghost: unknown option or option with no value: ${badArg} (options: ${[...VALUED, ...SWITCHES].join(', ')})`)
  process.exitCode = 2
} else if (cmd === 'take' && positional[0]) {
  process.exitCode = await take(positional[0], positional.slice(1).length ? positional.slice(1) : SIZES)
} else if (cmd === 'diff' && positional[0] && positional[1]) {
  const max = Number(flag('--max') ?? '40')
  if (!Number.isInteger(max) || max < 0) { console.log('check-ghost: --max takes a whole number'); process.exitCode = 2 } else process.exitCode = diff(positional[0], positional[1], max)
} else {
  console.log('usage: node scripts/check-ghost.mjs take <out dir> [size ...] [--expect-fail <file>] [--break font] [--shots] | diff <dir a> <dir b> [--max 40]')
  process.exitCode = 2
}
