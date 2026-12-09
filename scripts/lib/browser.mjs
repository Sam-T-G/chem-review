// The browser helper library for the real-input checks (plan platform.md §9.2, package P-LIB):
// the shared browser lock, launch at a named screen size, real mouse and touch input sent through
// the DevTools protocol with a hit test before every press, the census wrappers and the trace
// reader (from ./census.mjs), and the timing probes the evidence script uses.
//
// Every press goes through `Input.dispatchMouseEvent` or `Input.dispatchTouchEvent` after the page
// says `document.elementFromPoint` at that point lands in the target. Nothing here calls `.click()`
// or `.focus()` on an element (D-0013). Frame times from the headless software renderer are only
// compared run against run, never read as phone speed.
//
// Run as a command, it is the lock runner (PM-2026-11-27-k1 E5): it takes the browser lock, runs the
// command, gives the lock back the moment the command exits (also on Ctrl-C, SIGTERM, SIGHUP or a crash),
// says so, then waits 40 s before it exits without the lock,
// so a shell loop of runs leaves a gap for other sessions (M-0024). The command it runs sees
// MB_LOCK_HELD, so a script inside it that takes the lock itself (snap-dom.mjs, evidence.mjs) does not
// wait on its parent. Exit code: the command's.
//
// Run time limit (P-SHOTS, lock.mjs `runLimit`): the runner stops its command after 45 min (MB_LOCK_RUN_MS sets another
// limit; lock.mjs `LONG_RUNS` gives a known long command more), so a run that stalls cannot hold its slots for hours.
// It says so in one line, sends SIGTERM to the command and everything it started, SIGKILL to what is left 10 s later,
// gives back every slot and exits 124.
//
// Slots (P-SLOTS, lock.mjs): up to 4 runs hold the browser at once, each in its own slot (MB_LOCK_SLOTS lowers it; 1 is
// the old single lock). A run that measures time (lock.mjs `SOLO_RUNS`: check-mo motion, found-motion, map, 3d, land;
// evidence; ghost and snapshot takes) goes solo on its own: it waits until no other run holds a slot, then holds them
// all. `--solo` or MB_LOCK_SOLO=1 makes any other command solo too. Waiting runs stand in one line, first come first
// served (P-QUEUE, lock.mjs).
//
//   node scripts/lib/browser.mjs --locked [--solo] <command> [args ...]
import { execFileSync, spawn } from 'node:child_process'
import { constants, loadavg } from 'node:os'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

import { countTrace, installCensus, summarizeRaf, summarizeWebgl } from './census.mjs'
import { HELD_ENV, HELD_SOLO_ENV, heldSlot, LOCK, LOCK_TIMES, lockSlots, MAX_SLOTS, ownsLock, releaseAll, releaseLockAt, runLimit, slotPath, soloReason, STOP_SIGNALS, takeLock, withLock } from './lock.mjs'

export { countTrace, installCensus, summarizeRaf, summarizeWebgl }
export { HELD_ENV, HELD_SOLO_ENV, heldSlot, LOCK, LOCK_TIMES, lockSlots, MAX_SLOTS, ownsLock, releaseLockAt, slotPath, soloReason, STOP_SIGNALS, takeLock, withLock }

/** The screen sizes the checks run at: desktop, and the phone heights of DESIGN-SPEC §6.2. A size is
 *  a name here or any `WIDTHxHEIGHT`; every size but desktop takes touch input. */
export const SIZES = {
  desktop: '1360x840',
  phone: '390x664',
}
export const PHONE_HEIGHTS = ['390x664', '390x763', '390x844', '375x667', '375x548', '320x568', '844x340']

export function sizeOf(name) {
  const dims = SIZES[name] ?? name
  const m = /^(\d+)x(\d+)$/.exec(dims)
  if (!m) throw new Error(`unknown size "${name}": use desktop, phone or WIDTHxHEIGHT such as 390x664`)
  const width = Number(m[1])
  const height = Number(m[2])
  return { name: dims, width, height, touch: dims !== SIZES.desktop }
}

/** The built site the checks run against: MB_URL, or the default port of `pnpm web:serve`. */
export const baseUrl = () => (process.env.MB_URL ?? 'http://localhost:5210').replace(/\/$/, '')

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let release = null
/** Takes a browser slot (lock.mjs `takeLock`: a ticket in the line, looked at every second), unless the lock runner that started this process
 *  already holds one. Solo (every slot) when `solo` says so, MB_LOCK_SOLO=1, or this script's own command measures time
 *  (`soloReason`); a solo script under a runner that holds only one slot says so and goes on. */
export async function acquireLock({ every = LOCK_TIMES.every, max = LOCK_TIMES.max, log = console.log, solo } = {}) {
  const reason = soloReason(process.argv.slice(1))
  const wantSolo = solo ?? (process.env.MB_LOCK_SOLO === '1' || !!reason)
  if (heldSlot()) {
    if (wantSolo && process.env[HELD_SOLO_ENV] !== '1') log(`browser lock: this run measures time (${reason ?? 'solo'}) but its lock runner holds one shared slot, so other runs may share the machine; run it as node scripts/lib/browser.mjs --locked --solo ...`)
    return
  }
  // the handlers go on before the wait: a solo wait already holds the slots above the one it waits for, and a signal's
  // default action would exit without the 'exit' handler and leave them behind
  for (const sig of STOP_SIGNALS) process.once(sig, () => { releaseAll(); process.exit(128 + constants.signals[sig]) })
  release = await takeLock({ every, max, log, slots: lockSlots(), solo: wantSolo })
}
/** Gives the lock back, if this process took it. */
export function releaseLock() {
  release?.()
  release = null
}

/** Runs in the page: the timing probes. Their frame callbacks carry the `probe` tag, so the census leaves them out. */
function installProbe(win) {
  if (win.__probe) return
  const raf = (fn) => { fn.censusTag = 'probe'; return win.requestAnimationFrame(fn) }
  const now = () => win.performance.now()
  const state = { input: null, mutation: null, frame: null, watching: false }
  const onInput = (e) => {
    if (!state.watching) return
    const kind = e.type === 'pointerdown' || e.type === 'keydown' ? 'down' : 'up'
    state.input = state.input ?? {}
    state.input[kind] ??= e.timeStamp
  }
  for (const type of ['pointerdown', 'pointerup', 'keydown', 'keyup']) win.addEventListener(type, onInput, true)
  let observer = null
  win.__probe = {
    /** Starts watching for the response to the next input: the first DOM change after it, and the frame
     *  that shows it. Inline style changes are left out (the cue loop and the 3D scene write those every
     *  frame), and so is any change inside an element that matches one of `ignore`. */
    arm(ignore = []) {
      state.input = null
      state.mutation = null
      state.frame = null
      state.watching = true
      observer?.disconnect()
      const counts = (r) => {
        if (r.type === 'attributes' && r.attributeName === 'style') return false
        const el = r.target.nodeType === 1 ? r.target : r.target.parentElement
        return !(el && ignore.some((sel) => el.closest(sel)))
      }
      observer = new win.MutationObserver((records) => {
        if (!state.input || state.mutation !== null || !records.some(counts)) return
        state.mutation = now()
        raf((t) => { state.frame = t })
        observer.disconnect()
      })
      observer.observe(win.document, { subtree: true, childList: true, attributes: true, characterData: true })
    },
    /** Times in ms on the page clock: input down and up, the first DOM change after it, the frame after that. */
    read() {
      state.watching = state.frame === null
      return { down: state.input?.down ?? null, up: state.input?.up ?? null, mutation: state.mutation, frame: state.frame }
    },
    /** Records every frame time until `stopFrames`. */
    startFrames() {
      const times = []
      let on = true
      const tick = (t) => { times.push(t); if (on) raf(tick) }
      raf(tick)
      win.__probe.stopFrames = () => { on = false; return times }
    },
    /** Resolves with the ms from now until a press at the middle of `sel` would land in it, or null after `timeout` ms. */
    tappable(sel, timeout = 3000) {
      const t0 = now()
      return new Promise((resolve) => {
        const tick = () => {
          const el = win.document.querySelector(sel)
          const b = el?.getBoundingClientRect()
          const hit = b && b.width > 0 ? win.document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) : null
          if (hit && (hit === el || el.contains(hit))) return resolve(now() - t0)
          if (now() - t0 > timeout) return resolve(null)
          raf(tick)
        }
        raf(tick)
      })
    },
  }
}

/**
 * Opens headless Chromium at a size and returns a session. Options: `reducedMotion` emulates
 * `prefers-reduced-motion: reduce`; `census` installs the rAF and WebGL census before the app loads;
 * `seed` replaces Math.random with a seeded one that starts again from the seed at every press and key,
 * and stops Date.now at a fixed time (the shapes quiz deals its deck from both), so two runs draw the
 * same random layout and deal the same questions.
 */
export async function launch({ size = 'desktop', reducedMotion = false, census = false, seed = null, scale = 2 } = {}) {
  const v = sizeOf(size)
  if (process.env.MB_DRY === '1') return drySession(v)
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const ctx = await browser.newContext({
    viewport: { width: v.width, height: v.height },
    deviceScaleFactor: scale,
    hasTouch: v.touch,
    isMobile: v.touch,
    reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
  })
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  // without these a headless page counts as hidden, and its animations and frames stand still
  await cdp.send('Page.bringToFront')
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true })
  // page.addInitScript is Playwright's Page.addScriptToEvaluateOnNewDocument for every frame of the page; the
  // same call sent on a separate CDP session did not reach the page's scripts
  if (census) await page.addInitScript({ content: `(${installCensus})(window);` })
  await page.addInitScript({ content: `(${installProbe})(window);` })
  if (seed !== null) {
    // Math.random also starts again from the seed at every press and key, before the app's own
    // handlers run: idle motion (the blinks) draws from it a number of times that depends on timing
    const source = `(() => {
      const seed = ${Number(seed) >>> 0} || 1
      let s = seed
      Math.random = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 }
      for (const type of ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup']) window.addEventListener(type, () => { s = seed }, true)
      const t = 1764115200000
      Date.now = () => t
    })();`
    await page.addInitScript({ content: source })
  }
  return new Session({ browser, ctx, page, cdp, size: v, reducedMotion })
}

/**
 * The dry run (MB_DRY=1, P-CHECKS): no browser and no server. A session prints `dry launch: <size>`, then
 * `dry: <size> <tier>` where it would open a page (the tier from `?fx=`), and stops there: every other call on it, or
 * on its page, fails with "dry run", which the checks' own try blocks record. tests/check-plan.test.ts reads the
 * sessions a check would open this way, so the tiers and sizes a mode runs by default are tested without a browser.
 */
function drySession(v) {
  console.log(`dry launch: ${v.name}`)
  const stop = () => Promise.reject(new Error('dry run'))
  const deep = () => new Proxy(stop, { get: (_, k) => (k === 'then' ? undefined : deep()), apply: stop })
  const s = {
    size: v,
    touch: v.touch,
    passed: 0,
    failed: [],
    errors: [],
    ok(cond) {
      if (cond) this.passed++
      return !!cond
    },
    async goto(path) {
      console.log(`dry: ${v.name} ${/[?&]fx=([a-z]+)/.exec(path)?.[1] ?? 'auto'}`)
      throw new Error('dry run')
    },
    async close() {},
    page: deep(),
  }
  return new Proxy(s, { get: (t, k) => (k in t ? t[k] : k === 'then' ? undefined : deep()) })
}

export class Session {
  constructor({ browser, ctx, page, cdp, size, reducedMotion }) {
    Object.assign(this, { browser, ctx, page, cdp, size, reducedMotion })
    this.touch = size.touch
    this.passed = 0
    this.failed = []
    this.errors = []
    this.mouse = { x: 0, y: 0 }
    page.on('console', (m) => { if (m.type() === 'error') this.errors.push(m.text()) })
    page.on('pageerror', (e) => this.errors.push(String(e)))
  }

  /** Records a check: passes, or prints the label and keeps it for the summary. */
  ok(cond, label) {
    if (cond) this.passed++
    else { this.failed.push(label); console.log(`  FAIL ${label}`) }
    return !!cond
  }
  wait(ms) { return this.page.waitForTimeout(ms) }
  eval(fn, arg) { return this.page.evaluate(fn, arg) }
  async goto(path) {
    if (process.env.MB_TRACE === '1') console.log(`  trace ${this.size.name}: goto ${path}`)
    await this.page.goto(`${baseUrl()}${path}`, { waitUntil: 'networkidle' })
  }
  async close() { await this.browser.close() }

  /** The middle of the first element that matches `sel`, scrolled into view first. Null when it has no box. */
  async centerOf(sel) {
    const loc = this.page.locator(sel).first()
    await loc.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {})
    const b = await loc.boundingBox({ timeout: 3000 }).catch(() => null)
    return b && { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  }

  /** Whether `document.elementFromPoint` at `p` lands in the first element that matches `sel`, and what it lands on. */
  hitTest(p, sel) {
    return this.eval(({ x, y, sel }) => {
      const n = document.elementFromPoint(x, y)
      const want = document.querySelector(sel)
      const name = (el) => (el ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${[...el.classList].map((c) => `.${c}`).join('')}` : 'nothing')
      return { ok: !!n && !!want && (n === want || want.contains(n)), at: name(n) }
    }, { ...p, sel })
  }

  /** Whether an element that matches `sel` is in the page: one cheap read, no Playwright wait. */
  present(sel) { return this.eval((sel) => !!document.querySelector(sel), sel) }

  /** Waits (up to `tries` × 80 ms) until a press at the middle of `sel` lands in it: a piece that is still arriving takes no taps.
   *  A target that is not in the page fails fast (P-SHOTS): first a cheap look every 80 ms for the same window, and inside
   *  the loop a look before each box read, since `centerOf` on a missing element waits out two 3 s timeouts per try. */
  async aim(sel, tries = 40) {
    let there = false
    for (let i = 0; i < tries && !(there = await this.present(sel)); i++) await this.wait(80)
    if (!there) throw new PressError(`a press on ${sel} found nothing to press: the control is missing (no element matches it after ${(tries * 80) / 1000} s)`)
    let p = null
    let hit = { ok: false, at: 'no box' }
    let gone = false
    for (let i = 0; i < tries; i++) {
      // the first try follows the look above; later ones look again first, so a control that left skips the box read
      gone = i > 0 && !(await this.present(sel))
      if (!gone) {
        p = await this.centerOf(sel)
        if (p) hit = await this.hitTest(p, sel)
        if (hit.ok) return p
      }
      await this.wait(80)
    }
    if (gone) throw new PressError(`a press on ${sel} found nothing to press: the control is missing (it left the page during the aim)`)
    throw new PressError(`a press on ${sel} would land on ${hit.at}: the control is covered or still arriving`)
  }

  // ---- the raw input, through the DevTools protocol
  async down(p) {
    if (this.touch) await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] })
    else {
      await this.cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y, button: 'none' })
      await this.cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', buttons: 1, clickCount: 1 })
    }
    this.mouse = p
  }
  async move(p) {
    if (this.touch) await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x, y: p.y }] })
    else await this.cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y, button: 'left', buttons: 1 })
    this.mouse = p
  }
  async up(p = this.mouse) {
    if (this.touch) await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await this.cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', buttons: 0, clickCount: 1 })
  }

  /** Presses the first element that matches `sel` at its middle, once the hit test lands in it. */
  async press(sel, { after = 140 } = {}) {
    if (process.env.MB_TRACE === '1') console.log(`  trace ${this.size.name}: press ${sel}`)
    const p = await this.aim(sel)
    const t0 = await this.inputAt()
    await this.down(p)
    await this.up(p)
    if (after) await this.wait(after)
    await this.rightMoment(t0)
    return p
  }

  /** M-RIGHT: while an MO right answer's moment holds what leads on (`data-mo-right` on the module root: the why-line
   *  inflating and its read pause, about 1 to 2 s), wait for it to end, as a student reads before the next control
   *  arrives (look-and-motion.md "A right answer"). At most 4 s; a page with no MO module, or with a shot running (a
   *  check filming it), returns at once. */
  async rightMoment(t0 = 0) {
    // (a shot the input started, at once or a beat later: the check is filming it, so it reads the page now)
    await this.page.waitForFunction((t0) => !document.querySelector('.mo[data-mo-right]') || (window.__mo?.shot?.()?.startedAt ?? -1) >= t0, t0, { timeout: 4000, polling: 50 }).catch(() => undefined)
  }
  /** The page clock just before an input, for `rightMoment`. */
  async inputAt() {
    return this.page.evaluate(() => performance.now()).catch(() => 0)
  }

  /** Presses at a point, after the hit test says the point lands in `sel` (the target, for example the board's canvas). */
  async tapAt(p, sel, { after = 180 } = {}) {
    const hit = await this.hitTest(p, sel)
    if (!hit.ok) throw new PressError(`a press at ${Math.round(p.x)}, ${Math.round(p.y)} would land on ${hit.at}, not ${sel}`)
    const t0 = await this.inputAt()
    await this.down(p)
    await this.up(p)
    if (after) await this.wait(after)
    await this.rightMoment(t0)
  }

  /** Drags from `from` to `to` in `steps` moves per leg, after the hit test says `from` lands in `sel`. `via` lists points
   *  the drag passes first, each one leg (a finger that starts upward on a tray that scrolls sideways). `during` runs before the release. */
  async drag(from, to, sel, { steps = 14, hold = 0, during = null, after = 520, via = [] } = {}) {
    const hit = await this.hitTest(from, sel)
    if (!hit.ok) throw new PressError(`a drag from ${Math.round(from.x)}, ${Math.round(from.y)} would start on ${hit.at}, not ${sel}`)
    const t0 = await this.inputAt()
    await this.down(from)
    let a = from
    for (const b of [...via, to]) {
      for (let i = 1; i <= steps; i++) { await this.move({ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps }); await this.wait(this.touch ? 12 : 8) }
      a = b
    }
    if (hold) await this.wait(hold)
    if (during) await during()
    await this.up(to)
    if (after) await this.wait(after)
    await this.rightMoment(t0)
  }

  /** A real key press (the keyboard events go through the DevTools protocol). */
  async key(name) {
    const t0 = await this.inputAt()
    await this.page.keyboard.press(name)
    await this.rightMoment(t0)
  }
  /** Types into a box: a real press on it gives it focus, then real key presses. */
  async typeInto(sel, text) {
    await this.press(sel)
    await this.page.keyboard.type(text, { delay: 30 })
  }

  // ---- census and trace
  /** The page clock now, in ms. */
  pageNow() { return this.eval(() => performance.now()) }
  /** The rAF census from `since` (page ms) to now: loops, callbacks per second by tag, one-off callbacks. Needs `launch({ census: true })`. */
  async raf(since) {
    const read = await this.eval((since) => window.__census.read(since), since)
    return summarizeRaf(read, { from: since, to: read.now })
  }
  /** The WebGL census: contexts made, live and lost. Needs `launch({ census: true })`. */
  async webgl() { return summarizeWebgl(await this.eval(() => window.__census.read(Infinity))) }

  /** Runs `during` inside a trace with the devtools.timeline categories and returns the trace events. */
  async trace(during) {
    const events = []
    const take = (e) => events.push(...e.value)
    this.cdp.on('Tracing.dataCollected', take)
    await this.cdp.send('Tracing.start', { traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] }, transferMode: 'ReportEvents' })
    try {
      await during()
    } finally {
      const done = new Promise((r) => this.cdp.once('Tracing.tracingComplete', r))
      await this.cdp.send('Tracing.end')
      await done
      this.cdp.off('Tracing.dataCollected', take)
    }
    return events
  }
  /** The backend node ids of the first element that matches `sel` and everything inside it, for `countTrace`'s `nodeIds`. */
  async nodeIds(sel) {
    const { root } = await this.cdp.send('DOM.getDocument', { depth: 0 })
    const { nodeId } = await this.cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel })
    if (!nodeId) return []
    const { node } = await this.cdp.send('DOM.describeNode', { nodeId, depth: -1, pierce: true })
    const ids = []
    const walk = (n) => { ids.push(n.backendNodeId); for (const c of n.children ?? []) walk(c) }
    walk(node)
    return ids
  }

  // ---- timing probes (relative only: the headless renderer is not a phone)
  /** Presses `sel` and measures, on the page clock, from the press's release to the first frame after the first DOM change
   *  (inline style changes and changes inside `ignore` left out, see `arm`). */
  async timedPress(sel, { ignore = [] } = {}) {
    const p = await this.aim(sel)
    await this.eval((ignore) => window.__probe.arm(ignore), ignore)
    await this.down(p)
    await this.up(p)
    let r = null
    for (let i = 0; i < 40; i++) {
      r = await this.eval(() => window.__probe.read())
      if (r.frame !== null) break
      await this.wait(25)
    }
    return { fromDown: r.frame !== null && r.down !== null ? r.frame - r.down : null, fromUp: r.frame !== null && r.up !== null ? r.frame - r.up : null }
  }
  /** Ms from now until a press at the middle of `sel` would land in it (null when it never does within `timeout`). */
  tappableIn(sel, timeout = 3000) { return this.eval(({ sel, timeout }) => window.__probe.tappable(sel, timeout), { sel, timeout }) }
  /** Starts recording frame times; `stopFrames` returns the frame count and the frames over 33 ms. */
  startFrames() { return this.eval(() => window.__probe.startFrames()) }
  async stopFrames() {
    const times = await this.eval(() => window.__probe.stopFrames())
    const gaps = times.slice(1).map((t, i) => t - times[i])
    return { frames: times.length, long: gaps.filter((g) => g > 33.4).length, worst: gaps.length ? Math.round(Math.max(...gaps)) : 0 }
  }

  /** Prints the summary line and returns the exit code: 1 when a check failed or the page logged an error. */
  summary(name) {
    if (this.errors.length) console.log(`  page errors:\n${this.errors.map((e) => `   - ${e}`).join('\n')}`)
    console.log(`${name}: ${this.passed} passed, ${this.failed.length} failed`)
    return this.failed.length || this.errors.length ? 1 : 0
  }
}

/** A press the hit test refused. The message says what was under the point. */
export class PressError extends Error {}

/** The load average, to record beside any timing (M-0007). */
export const loadAverage = () => loadavg().map((n) => Math.round(n * 10) / 10)

/** `pid` (or each pid of a list) and every process under it, from one `ps` listing (the pids alone when `ps` fails). */
function processTree(pid) {
  let rows = []
  try {
    rows = execFileSync('ps', ['-A', '-o', 'pid=,ppid='], { encoding: 'utf8' }).trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number))
  } catch { /* no ps: the command alone */ }
  const tree = [pid].flat()
  for (let i = 0; i < tree.length; i++) for (const [p, pp] of rows) if (pp === tree[i] && !tree.includes(p)) tree.push(p)
  return tree
}
const signalAll = (pids, sig) => { for (const p of pids) try { process.kill(p, sig) } catch { /* gone */ } }
const anyAlive = (pids) => pids.some((p) => { try { process.kill(p, 0); return true } catch (e) { return e.code === 'EPERM' } })
const timeSays = (ms) => (ms >= 60_000 ? `${Math.round(ms / 6000) / 10} min` : ms >= 1000 ? `${Math.round(ms / 100) / 10} s` : `${ms} ms`)

/** The lock runner: `node scripts/lib/browser.mjs --locked [--solo] <command> [args ...]`. MB_LOCK_SLOTS sets the slots
 *  (4 when unset), MB_LOCK_SOLO=1 is `--solo`. MB_LOCK_RUN_MS sets the command's run time limit (lock.mjs `runLimit`).
 *  MB_LOCK_GAP_MS, MB_LOCK_EVERY_MS (how often a waiting run looks at the line), MB_LOCK_MAX_MS (how long the line may
 *  stand still before the run gives up) and MB_LOCK_KILL_MS (SIGTERM to SIGKILL after the limit) change the waits (the tests). */
async function runLocked(argv) {
  const gap = Number(process.env.MB_LOCK_GAP_MS ?? LOCK_TIMES.gap)
  const grace = Number(process.env.MB_LOCK_KILL_MS ?? 10_000)
  const every = Number(process.env.MB_LOCK_EVERY_MS ?? LOCK_TIMES.every)
  const max = Number(process.env.MB_LOCK_MAX_MS ?? LOCK_TIMES.max)
  let asked = process.env.MB_LOCK_SOLO === '1'
  while (argv[0] === '--solo') { asked = true; argv = argv.slice(1) }
  if (!argv[0]) { console.log('usage: node scripts/lib/browser.mjs --locked [--solo] <command> [args ...]'); return 2 }
  const reason = soloReason(argv)
  const solo = asked || !!reason
  const slots = lockSlots()
  if (solo) console.log(`lock runner: a solo run (${reason ?? '--solo'}); it waits until no other run holds a browser slot, then holds all ${MAX_SLOTS}`)
  let child = null
  let running = false
  let stopped = null
  // every slot this process took, and only those (lock.mjs keeps the list)
  const quit = (sig) => { releaseAll(); process.exit(128 + constants.signals[sig]) }
  const onSignal = (sig) => {
    if (stopped) return quit(sig) // a second signal, or one during the gap: stop now
    stopped = sig
    if (!running) return quit(sig)
    // Ctrl-C in a terminal reaches the command too: give it a second to stop on its own before passing the signal on
    if (sig === 'SIGINT') setTimeout(() => { if (running) child.kill(sig) }, 1000).unref()
    else child.kill(sig)
  }
  for (const sig of STOP_SIGNALS) process.on(sig, onSignal)
  let code = 1
  try {
    const free = await takeLock({ every, max, gap, slots, solo })
    if (slots > 1 || solo) console.log(`lock runner: holding ${free.paths.map((p) => p.split('/').pop()).join(', ')}`)
    // the command sees the slot it holds (slot 1 for a solo run) and whether it holds them all
    const env = { ...process.env, [HELD_ENV]: free.slot }
    if (solo) env[HELD_SOLO_ENV] = '1'
    else delete env[HELD_SOLO_ENV]
    // the lock goes back on the command's 'exit', never 'close': a grandchild that inherited stdout (a server, a
    // browser helper) can keep the pipes open long after the command is gone, and the runner does not wait for it
    const limit = runLimit(argv)
    let timer = null
    try {
      code = await new Promise((done) => {
        child = spawn(argv[0], argv.slice(1), { stdio: 'inherit', env })
        running = true
        // the time limit: SIGTERM to the command and everything under it (a check under sh -c, its Chromium), SIGKILL to
        // whatever is left after the grace; the slots go back only once all of it is gone or killed
        let stopping = null
        timer = setTimeout(() => {
          if (!running) return
          const tree = processTree(child.pid)
          console.log(`lock runner: ${argv.join(' ')} ran past its time limit of ${timeSays(limit.ms)} (${limit.why}; MB_LOCK_RUN_MS sets another); stopping it now (SIGTERM, SIGKILL after ${timeSays(grace)}) and giving back every slot (exit code 124)`)
          signalAll(tree, 'SIGTERM')
          stopping = (async () => {
            const until = Date.now() + grace
            while (anyAlive(tree) && Date.now() < until) await new Promise((r) => setTimeout(r, 100))
            // a second listing: what the survivors started during the grace gets the SIGKILL too
            signalAll(processTree(tree.filter((p) => anyAlive([p]))), 'SIGKILL')
          })()
        }, limit.ms)
        child.on('error', (e) => { running = false; console.log(`lock runner: could not start ${argv[0]}: ${e.message}`); done(127) })
        child.on('exit', (c, sig) => {
          running = false
          clearTimeout(timer)
          if (stopping) stopping.then(() => done(124))
          else done(c ?? 128 + (constants.signals[sig] ?? 0))
        })
      })
    } finally {
      clearTimeout(timer)
      free()
    }
  } catch (e) {
    console.log(`lock runner: ${e.message}`)
    return 1
  }
  // the gap: a loop that calls the runner again cannot take the lock straight back (M-0024); a stopped run skips it.
  // Said out loud, because a silent 40 s after the command's summary reads as a hang (M-0033).
  if (gap > 0 && !stopped) {
    console.log(`lock runner: gave the lock back; waiting ${gap / 1000} s before exiting so a loop of runs leaves room for others (exit code ${code})`)
    await new Promise((r) => setTimeout(r, gap))
  }
  return code
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv[2] === '--locked') {
  if (!process.argv[3]) { console.log('usage: node scripts/lib/browser.mjs --locked [--solo] <command> [args ...]'); process.exit(2) }
  process.exit(await runLocked(process.argv.slice(3)))
}
