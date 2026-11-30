// The shared browser lock (one browser run at a time on Sam's machine, M-0007) and the lock runner
// (PM-2026-11-27-k1 E5). The lock is a folder: `mkdir` takes it and `rmdir` gives it back. A run
// that took it writes an `owner` file inside with its own token, so it removes only a lock it made,
// and a bare `rmdir` from another session's loop fails on it instead of removing it. After a run gives
// the lock back it waits `gap` ms (40 s, longer than the 30 s retry) before it may take it again, so a
// loop of runs cannot keep the lock from everyone else (M-0024).
//
// Slots (P-SLOTS): with MB_LOCK_SLOTS=N (default 1, which is the old single lock), up to N runs hold the browser at
// once. Slot 1 is the `browser.lock` folder itself, with the same name and owner file as before, so other sessions'
// older runners keep working; slot k is `browser.lock-k` beside it. Each run launches its own Chromium with a fresh
// context, so runs in different slots share nothing but the CPU. A run takes another slot only while the run in
// slot 1 says it shares (its owner file's third line is `slots: shared`): an older runner, a bare mkdir or a solo run
// in slot 1 may be measuring time, so nothing starts beside it. A solo run (one that measures time on the page clock,
// `SOLO_RUNS`) takes every slot from MAX_SLOTS down to 1, holding each while it waits for the next. One fixed order
// means two solo runs never hold each other up, and while a solo run holds slot MAX_SLOTS a shared run with more than
// one slot takes nothing, so it starts after the solo run instead of slipping in ahead of it.
//
// No browser here: scripts/lib/browser.mjs re-exports all of it and adds the `--locked` command, and
// tests/browser-lock.test.ts runs it against a lock folder of its own.
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { constants, homedir } from 'node:os'
import { basename, join } from 'node:path'

/** The one browser lock shared by every session on this machine. `MB_LOCK_PATH` points it somewhere else (the tests). */
export const LOCK = process.env.MB_LOCK_PATH || join(homedir(), 'Documents/Claude/chem-review-review-modes-2026-11-17/browser.lock')

/** The defaults: try every 30 s for up to 30 min, and wait 40 s after giving the lock back before taking it again. */
export const LOCK_TIMES = { every: 30_000, max: 30 * 60_000, gap: 40_000 }

/** Set in the environment of a command the runner starts: that command already holds the lock (`acquireLock` then takes
 *  nothing). Its value is the slot the runner holds (slot 1, the lock path itself, for a solo run). */
export const HELD_ENV = 'MB_LOCK_HELD'
/** Set to `1` beside MB_LOCK_HELD when the runner holds every slot (a solo run). */
export const HELD_SOLO_ENV = 'MB_LOCK_HELD_SOLO'

/** The most slots there can be. A solo run takes all of them, whatever MB_LOCK_SLOTS says, so a session that runs with
 *  more slots than this one cannot start beside it. Four Chromiums at once on Sam's 14 cores leave room for the rest. */
export const MAX_SLOTS = 4

/** How many slots this run may choose from: MB_LOCK_SLOTS, 1 when unset or not a whole number of at least 1, at most MAX_SLOTS.
 *  @param {Record<string, string | undefined>} [env] */
export function lockSlots(env = process.env) {
  const n = Math.floor(Number(env.MB_LOCK_SLOTS ?? 1))
  return Number.isFinite(n) && n >= 1 ? Math.min(n, MAX_SLOTS) : 1
}

/** Slot k's folder: slot 1 is `base` itself (the old lock's exact name), slot k is `<base>-k`. */
export const slotPath = (k, base = LOCK) => (k === 1 ? base : `${base}-${k}`)

/** The slot of `base` that MB_LOCK_HELD in `env` names, or null: a nested script holds a slot when its runner said so.
 *  @param {Record<string, string | undefined>} [env] */
export function heldSlot(env = process.env, base = LOCK) {
  const held = env[HELD_ENV]
  for (let k = 1; k <= MAX_SLOTS; k++) if (held === slotPath(k, base)) return held
  return null
}

/**
 * The runs that measure time and need the machine to themselves, by script and first argument (`*`: every run of it).
 * Another Chromium beside them would move the numbers they compare: shot beats on the page clock, frame counts and
 * input times, or reads made while a piece is still moving. `pnpm` aliases name their script.
 */
export const SOLO_RUNS = {
  'check-mo.mjs': {
    motion: 'H5 shot beats within 10% and the frame-loop census',
    'found-motion': 'H1 to H4 shot beats',
    map: 'H9, H9.again, H9.chips and H10 shot beats, and the 450 ms after a skip',
    '3d': "Play again's 1600 ms and the press that cuts it short",
    land: "H7's chip and line before 1500 ms and from 1550 ms",
  },
  'evidence.mjs': { '*': 'frame strips at beat times, input timings and frames over 33 ms' },
  'check-ghost.mjs': { take: 'it reads each leaving copy mid-animation and records the load average' },
  'snap-dom.mjs': { take: "it compares the 3D scene's boxes run against run and records the load average" },
}
const SOLO_ALIASES = { 'check:mo': 'check-mo.mjs', evidence: 'evidence.mjs', 'check:ghost': 'check-ghost.mjs', 'snap:dom': 'snap-dom.mjs' }

/** Why the command `argv` must run solo (`<script> <mode>: <reason>`), or null when it can share. Words inside one
 *  argument count too, so `sh -c "node scripts/check-mo.mjs map"` is found. */
export function soloReason(argv) {
  // quotes go; shell punctuation splits words, so `map;` and `motion>run.log` read as map and motion
  const words = argv.flatMap((a) => String(a).replace(/['"]/g, '').split(/[\s;&|<>()]+/)).filter(Boolean)
  for (let i = 0; i < words.length; i++) {
    const script = SOLO_ALIASES[words[i]] ?? basename(words[i])
    const modes = SOLO_RUNS[script]
    if (!modes) continue
    const mode = words[i + 1] === '--' ? words[i + 2] : words[i + 1]
    if (modes['*']) return `${script}: ${modes['*']}`
    if (mode && Object.hasOwn(modes, mode)) return `${script} ${mode}: ${modes[mode]}`
  }
  return null
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** When this process last gave back a slot of each lock, by the lock's path (slot 1), so `takeLock` keeps the gap. */
const lastRelease = new Map()
/** The slots this process holds now, by path: the token in its owner file and the lock it belongs to. */
const mine = new Map()

/** Whether the lock folder at `path` is one this process made (its owner file holds our token). */
export function ownsLock(path = LOCK) {
  const token = mine.get(path)?.token
  if (!token) return false
  try { return readFileSync(join(path, 'owner'), 'utf8').split('\n')[0] === token } catch { return false }
}

/**
 * Takes the lock at `path`: waits out the gap since this process last gave it back, then tries every `every` ms for up
 * to `max` ms. With `slots` > 1 it takes the first free slot of 1 to `slots` (a slot past 1 only while slot 1's run
 * shares, and none while a solo run waits); with `solo` it takes every slot, MAX_SLOTS down to 1. Returns a release function that removes the slots
 * this process made, and is safe to call twice; `release.slot` is the slot to name in MB_LOCK_HELD and `release.paths`
 * every slot held. Never removes another run's lock.
 */
export async function takeLock({ path = LOCK, every = LOCK_TIMES.every, max = LOCK_TIMES.max, gap = LOCK_TIMES.gap, log = console.log, slots = 1, solo = false } = {}) {
  for (let k = 1; k <= MAX_SLOTS; k++) if (mine.has(slotPath(k, path))) throw new Error(`this process already holds ${slotPath(k, path)}`)
  const since = lastRelease.get(path)
  if (since !== undefined && Date.now() - since < gap) await sleep(gap - (Date.now() - since))
  const start = Date.now()
  const overdue = () => Date.now() - start >= max
  const giveUp = (what) => new Error(`the browser lock is still held after ${Math.round(max / 60000)} min (${path}): ${what}`)
  const secs = Math.round(every / 1000)

  if (solo) {
    const held = []
    try {
      for (let k = MAX_SLOTS; k >= 1; k--) {
        const p = slotPath(k, path)
        let waits = 0
        while (!makeSlot(p, path, 'solo')) {
          if (overdue()) throw giveUp(`${basename(p)}: ${holder(p)}`)
          const holding = held.length ? `, holding ${held.map((h) => basename(h)).join(', ')} so nothing new starts` : ''
          log(`${basename(p)} is held by another run${waits++ === 0 ? ` (${holder(p)})` : ''}; a solo run waits for every slot${holding}; trying again in ${secs} s`)
          await sleep(every)
        }
        held.unshift(p)
      }
    } catch (e) {
      for (const p of held) releaseLockAt(p)
      throw e
    }
    return releaser(held)
  }

  let waits = 0
  for (;;) {
    const got = tryShared(path, slots)
    if (got.taken) return releaser([got.taken])
    if (overdue()) throw giveUp(got.why)
    // the first line names the holder; later ones stay short (one every 30 s)
    log(`${got.short}${waits++ === 0 ? ` (${got.why})` : ''}; trying again in ${secs} s`)
    await sleep(every)
  }
}

/** One try at the first free slot of 1 to `slots`: `{ taken }`, or `{ why, short }` saying what holds them. With one
 *  slot it is the old single lock, with no other rule. */
function tryShared(base, slots) {
  const top = slotPath(MAX_SLOTS, base)
  if (slots > 1 && soloAt(top)) return { why: `a solo run waits for every slot (${basename(top)}: ${holder(top)})`, short: 'a solo run is waiting for the browser' }
  for (let pass = 0; pass < 3; pass++) {
    if (makeSlot(base, base, 'shared')) return { taken: base }
    if (slots === 1) return { why: holder(base), short: `${basename(base)} is held by another run` }
    const share = sharesSlot1(base)
    if (share === 'free') continue // slot 1 was given back between the two reads: try it again
    if (!share) return { why: `${basename(base)}: ${holder(base)}; a run in slot 1 that does not say it shares may be measuring time, so no other slot is taken beside it`, short: `${basename(base)} is held by a run that does not say it shares (an older runner, a bare mkdir or a solo run)` }
    for (let k = 2; k <= slots; k++) if (makeSlot(slotPath(k, base), base, 'shared')) return { taken: slotPath(k, base) }
    const all = Array.from({ length: slots }, (_, i) => slotPath(i + 1, base))
    return { why: all.map((p) => `${basename(p)}: ${holder(p)}`).join('; '), short: `all ${slots} browser slots are held` }
  }
  return { why: `${basename(base)} keeps changing hands`, short: `${basename(base)} keeps changing hands` }
}

/** Whether a run may take another slot beside slot 1's run: true when that run says it shares or is no longer running,
 *  'free' when slot 1 is gone, false otherwise (an older runner, a bare mkdir, an owner file not yet written, a solo run). */
function sharesSlot1(base) {
  let lines
  try {
    lines = readFileSync(join(base, 'owner'), 'utf8').split('\n')
  } catch {
    return existsSync(base) ? false : 'free'
  }
  const pid = Number(lines[0].split(' ')[0])
  if (!pid) return false
  if (!alive(pid)) return true
  return lines[2] === 'slots: shared'
}

/** Whether a solo run that is still running holds the slot at `p`. A folder with no owner file yet counts: a solo run
 *  makes the top slot first, and between its mkdir and its owner file a shared run must not take slot 1 ahead of it. */
function soloAt(p) {
  try {
    const lines = readFileSync(join(p, 'owner'), 'utf8').split('\n')
    return lines[2] === 'slots: solo' && alive(Number(lines[0].split(' ')[0]))
  } catch {
    return existsSync(p)
  }
}

/** `mkdir` of one slot with our owner file: true when this process made it, false when it was there already. The owner
 *  file's first two lines are the old lock's (token; when, pid and command); the third says whether the run shares. */
function makeSlot(p, base, kind) {
  try {
    mkdirSync(p)
  } catch (e) {
    if (e.code === 'EEXIST') return false
    throw e
  }
  const token = `${process.pid} ${randomUUID()}`
  try {
    writeFileSync(join(p, 'owner'), `${token}\nTaken ${new Date().toISOString()} by pid ${process.pid}: ${process.argv.slice(1).join(' ')}\nslots: ${kind}\n`)
  } catch (e) {
    // the folder is ours and empty: give it back before failing, or it would block every run
    try { rmdirSync(p) } catch { /* gone */ }
    throw e
  }
  mine.set(p, { token, base })
  return true
}

/** The release function for the slots `paths`: true when it removed every one, false on a second call. */
function releaser(paths) {
  const release = () => paths.map((p) => releaseLockAt(p)).every(Boolean)
  release.slot = paths[0]
  release.paths = paths
  return release
}

const alive = (pid) => {
  try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' }
}

/**
 * Who holds the lock, for the first wait line and the message when the wait runs out: the pid, whether it still
 * runs, how long it has held the lock and the command it runs (the owner file's second line). A run that was
 * killed with kill -9 leaves its lock behind.
 */
function holder(path) {
  let pid = null
  let what = ''
  try {
    const [first, second = '', third = ''] = readFileSync(join(path, 'owner'), 'utf8').split('\n')
    pid = Number(first.split(' ')[0])
    const m = /^Taken (\S+) by pid \d+: (.*)$/.exec(second)
    if (m) {
      const mins = Math.floor((Date.now() - Date.parse(m[1])) / 60_000)
      what = ` (held it for ${Number.isFinite(mins) ? mins : '?'} min${third === 'slots: solo' ? ', a solo run' : ''}, running: ${m[2]})`
    }
  } catch { /* a lock with no owner file: a bare mkdir */ }
  if (!pid) return 'another session holds it (no owner file); wait for it, never remove its lock'
  return alive(pid)
    ? `pid ${pid} holds it and is still running${what}; wait for it, never remove its lock`
    : `pid ${pid} holds it and is no longer running${what}: its run was killed; check \`ps -p ${pid}\`, then remove the folder by hand (rm -r)`
}

/** Gives back the lock at `path` if this process made it. A lock folder this process did not make is left alone. */
export function releaseLockAt(path = LOCK) {
  if (!mine.has(path)) return false
  const ours = ownsLock(path)
  lastRelease.set(mine.get(path).base, Date.now())
  mine.delete(path)
  if (!ours) return false
  try { unlinkSync(join(path, 'owner')) } catch { /* already gone */ }
  try { rmdirSync(path) } catch { return false }
  return true
}

/** The signals the lock code gives the lock back on. SIGHUP too: a closed terminal or a stopped agent shell sends it,
 *  and by default it kills the process without the exit handler, leaving the lock behind (M-0033). */
export const STOP_SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP']

/** Gives back every lock this process holds. Runs on exit, on SIGINT, SIGTERM and SIGHUP. */
export function releaseAll() {
  for (const path of [...mine.keys()]) releaseLockAt(path)
}
process.on('exit', releaseAll)

/**
 * Runs `fn` while holding the lock and gives it back afterwards, also when `fn` throws. Options are
 * `takeLock`'s. A second `withLock` in the same process waits the gap first.
 */
export async function withLock(fn, opts = {}) {
  // the handlers go on before the wait: a solo wait already holds the slots above the one it waits for
  const onSignal = (sig) => { releaseAll(); process.exit(128 + constants.signals[sig]) }
  for (const sig of STOP_SIGNALS) process.once(sig, onSignal)
  let release = null
  try {
    release = await takeLock(opts)
    return await fn()
  } finally {
    for (const sig of STOP_SIGNALS) process.off(sig, onSignal)
    release?.()
  }
}
