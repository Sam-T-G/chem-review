// The shared browser lock (one browser run at a time on Sam's machine, M-0007) and the lock runner
// (PM-2026-11-27-k1 E5). The lock is a folder: `mkdir` takes it and `rmdir` gives it back. A run
// that took it writes an `owner` file inside with its own token, so it removes only a lock it made,
// and a bare `rmdir` from another session's loop fails on it instead of removing it. After a run gives
// the lock back it waits `gap` ms (40 s, longer than the 30 s retry) before it may take it again, so a
// loop of runs cannot keep the lock from everyone else (M-0024).
//
// No browser here: scripts/lib/browser.mjs re-exports all of it and adds the `--locked` command, and
// tests/browser-lock.test.ts runs it against a lock folder of its own.
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { constants, homedir } from 'node:os'
import { join } from 'node:path'

/** The one browser lock shared by every session on this machine. `MB_LOCK_PATH` points it somewhere else (the tests). */
export const LOCK = process.env.MB_LOCK_PATH || join(homedir(), 'Documents/Claude/chem-review-review-modes-2026-11-17/browser.lock')

/** The defaults: try every 30 s for up to 30 min, and wait 40 s after giving the lock back before taking it again. */
export const LOCK_TIMES = { every: 30_000, max: 30 * 60_000, gap: 40_000 }

/** Set in the environment of a command the runner starts: that command already holds the lock (`acquireLock` then takes nothing). */
export const HELD_ENV = 'MB_LOCK_HELD'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** When this process last gave back each lock path, so `takeLock` keeps the gap. */
const lastRelease = new Map()
/** The locks this process holds now, by path: the token in its owner file. */
const mine = new Map()

/** Whether the lock folder at `path` is one this process made (its owner file holds our token). */
export function ownsLock(path = LOCK) {
  const token = mine.get(path)
  if (!token) return false
  try { return readFileSync(join(path, 'owner'), 'utf8').split('\n')[0] === token } catch { return false }
}

/**
 * Takes the lock at `path`: waits out the gap since this process last gave it back, then tries `mkdir`
 * every `every` ms for up to `max` ms. Returns a release function that removes the lock only if this
 * process made it, and is safe to call twice. Never removes another run's lock.
 */
export async function takeLock({ path = LOCK, every = LOCK_TIMES.every, max = LOCK_TIMES.max, gap = LOCK_TIMES.gap, log = console.log } = {}) {
  if (mine.has(path)) throw new Error(`this process already holds ${path}`)
  const since = lastRelease.get(path)
  if (since !== undefined && Date.now() - since < gap) await sleep(gap - (Date.now() - since))
  const start = Date.now()
  let waits = 0
  for (;;) {
    try {
      mkdirSync(path)
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
      if (Date.now() - start >= max) throw new Error(`the browser lock is still held after ${Math.round(max / 60000)} min (${path}): ${holder(path)}`)
      // the first line names the holder; later ones stay short (one every 30 s)
      log(`browser.lock is held by another run${waits++ === 0 ? ` (${holder(path)})` : ''}; trying again in ${Math.round(every / 1000)} s`)
      await sleep(every)
      continue
    }
    const token = `${process.pid} ${randomUUID()}`
    try {
      writeFileSync(join(path, 'owner'), `${token}\nTaken ${new Date().toISOString()} by pid ${process.pid}: ${process.argv.slice(1).join(' ')}\n`)
    } catch (e) {
      // the folder is ours and empty: give it back before failing, or it would block every run
      try { rmdirSync(path) } catch { /* gone */ }
      throw e
    }
    mine.set(path, token)
    return () => releaseLockAt(path)
  }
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
    const [first, second = ''] = readFileSync(join(path, 'owner'), 'utf8').split('\n')
    pid = Number(first.split(' ')[0])
    const m = /^Taken (\S+) by pid \d+: (.*)$/.exec(second)
    if (m) {
      const mins = Math.floor((Date.now() - Date.parse(m[1])) / 60_000)
      what = ` (held it for ${Number.isFinite(mins) ? mins : '?'} min, running: ${m[2]})`
    }
  } catch { /* a lock with no owner file: a bare mkdir */ }
  if (!pid) return 'another session holds it (no owner file); wait for it, never remove its lock'
  let alive = true
  try { process.kill(pid, 0) } catch (e) { alive = e.code === 'EPERM' }
  return alive
    ? `pid ${pid} holds it and is still running${what}; wait for it, never remove its lock`
    : `pid ${pid} holds it and is no longer running${what}: its run was killed; check \`ps -p ${pid}\`, then remove the folder by hand (rm -r)`
}

/** Gives back the lock at `path` if this process made it. A lock folder this process did not make is left alone. */
export function releaseLockAt(path = LOCK) {
  if (!mine.has(path)) return false
  const ours = ownsLock(path)
  mine.delete(path)
  lastRelease.set(path, Date.now())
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
  const release = await takeLock(opts)
  const onSignal = (sig) => { release(); process.exit(128 + constants.signals[sig]) }
  for (const sig of STOP_SIGNALS) process.once(sig, onSignal)
  try {
    return await fn()
  } finally {
    for (const sig of STOP_SIGNALS) process.off(sig, onSignal)
    release()
  }
}
