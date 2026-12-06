// The shared browser lock (one browser run at a time on Sam's machine, M-0007) and the lock runner
// (PM-2026-11-27-k1 E5). The lock is a folder: `mkdir` takes it and `rmdir` gives it back. A run
// that took it writes an `owner` file inside with its own token, so it removes only a lock it made,
// and a bare `rmdir` from another session's loop fails on it instead of removing it. After a run gives
// the lock back it waits `gap` ms (40 s, longer than the 30 s retry) before it may take it again, so a
// loop of runs cannot keep the lock from everyone else (M-0024).
//
// Slots (P-SLOTS): up to MB_LOCK_SLOTS runs (default 4 since P-QUEUE; 1 is the old single lock) hold the browser at
// once. Slot 1 is the `browser.lock` folder itself, with the same name and owner file as before, so other sessions'
// older runners keep working; slot k is `browser.lock-k` beside it. Each run launches its own Chromium with a fresh
// context, so runs in different slots share nothing but the CPU. A run takes another slot only while the run in slot 1
// says it shares (its owner file's third line is `slots: shared`): an older runner, a bare mkdir or a solo run in slot 1
// may be measuring time, so nothing starts beside it. A solo run (one that measures time on the page clock, `SOLO_RUNS`)
// takes every slot from MAX_SLOTS down to 1. One fixed order means two solo runs never hold each other up.
//
// The queue (P-QUEUE): a waiting run takes a ticket, a file in the queue folder beside the lock (`browser.queue`) named
// by a number that only grows, holding its pid. A free slot goes to the oldest live ticket that fits it, so runs start in
// the order they came, however often each one looks. A ticket whose pid is gone is skipped and removed by any runner.
// A solo run keeps its place in line: while runs are ahead of it, it holds no slot and keeps none of them out; once it is
// first, it takes slots from the top down as they free, and every run behind it waits until it has the machine. Older
// runners that do not know the queue still take slot 1 by mkdir as before; queued runs look every second, so they
// rarely lose a free slot to an older runner's 30 s retry. A waiting run gives up only when the line has not moved for
// the max wait (30 min), so a long line that keeps moving never times out.
//
// No browser here: scripts/lib/browser.mjs re-exports all of it and adds the `--locked` command, and
// tests/browser-lock.test.ts runs it against a lock folder of its own.
import { randomUUID } from 'node:crypto'
import { existsSync, linkSync, mkdirSync, readdirSync, readFileSync, rmdirSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { constants, homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'

/** The one browser lock shared by every session on this machine. `MB_LOCK_PATH` points it somewhere else (the tests). */
export const LOCK = process.env.MB_LOCK_PATH || join(homedir(), 'Documents/Claude/chem-review-review-modes-2026-11-17/browser.lock')

/** The defaults: look at the line every second, give up when it has not moved for 30 min, wait 40 s after giving the
 *  lock back before taking it again (older runners retry every 30 s), and say again that the run waits every 30 s. */
export const LOCK_TIMES = { every: 1_000, max: 30 * 60_000, gap: 40_000, say: 30_000 }

/** Set in the environment of a command the runner starts: that command already holds the lock (`acquireLock` then takes
 *  nothing). Its value is the slot the runner holds (slot 1, the lock path itself, for a solo run). */
export const HELD_ENV = 'MB_LOCK_HELD'
/** Set to `1` beside MB_LOCK_HELD when the runner holds every slot (a solo run). */
export const HELD_SOLO_ENV = 'MB_LOCK_HELD_SOLO'

/** The most slots there can be. A solo run takes all of them, whatever MB_LOCK_SLOTS says, so a session that runs with
 *  more slots than this one cannot start beside it. Four Chromiums at once on Sam's 14 cores leave room for the rest. */
export const MAX_SLOTS = 4

/** How many slots this run may choose from: MB_LOCK_SLOTS, MAX_SLOTS when unset or empty (P-QUEUE), 1 when it is not a
 *  whole number of at least 1, at most MAX_SLOTS.
 *  @param {Record<string, string | undefined>} [env] */
export function lockSlots(env = process.env) {
  if (env.MB_LOCK_SLOTS === undefined || env.MB_LOCK_SLOTS === '') return MAX_SLOTS
  const n = Math.floor(Number(env.MB_LOCK_SLOTS))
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

/** The words of a command line: quotes go; shell punctuation splits words, so `map;` and `motion>run.log` read as map
 *  and motion, and the words inside one argument (`sh -c "node scripts/check-mo.mjs map"`) count. */
const commandWords = (argv) => argv.flatMap((a) => String(a).replace(/['"]/g, '').split(/[\s;&|<>()]+/)).filter(Boolean)

/** Why the command `argv` must run solo (`<script> <mode>: <reason>`), or null when it can share. Words inside one
 *  argument count too, so `sh -c "node scripts/check-mo.mjs map"` is found. */
export function soloReason(argv) {
  const words = commandWords(argv)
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

/** The lock runner's limit on its own command's run time (P-SHOTS): a run that stalls while it holds slots keeps every
 *  other run waiting (a land run sat 60+ min at 0.2% CPU holding all four, BUILD-LOG 2026-11-30). MB_LOCK_RUN_MS sets
 *  another limit for one run. */
export const RUN_LIMIT_MS = 45 * 60_000

/** Commands that are known to run longer than RUN_LIMIT_MS, by script, with their own limit and why. */
export const LONG_RUNS = {
  // the demo pass plays all 15 lessons by real input: about 40 min per size and tier at 390x664 Full (lead, P-SHOTS
  // brief 2026-11-30), and it runs three by default (1360x840 and 390x664 Full, 1360x840 Still), so 120 min plus room
  'check-mo-demo.mjs': { ms: 180 * 60_000, why: 'the MO demo pass runs three sizes and tiers of about 40 min each by default' },
}

/** The run time limit for the command `argv`: `{ ms, why }`. MB_LOCK_RUN_MS in `env` when it is a positive number, else
 *  the LONG_RUNS entry of a script in the command (also inside `sh -c "..."`), else RUN_LIMIT_MS.
 *  @param {string[]} argv @param {Record<string, string | undefined>} [env] */
export function runLimit(argv, env = process.env) {
  const set = Number(env.MB_LOCK_RUN_MS)
  // setTimeout takes at most 2^31 - 1 ms (about 24.8 days); more would fire at once
  if (env.MB_LOCK_RUN_MS && Number.isFinite(set) && set > 0) return { ms: Math.min(set, 2 ** 31 - 1), why: 'set by MB_LOCK_RUN_MS' }
  for (const w of commandWords(argv)) {
    const script = basename(w)
    if (Object.hasOwn(LONG_RUNS, script)) return { ms: LONG_RUNS[script].ms, why: `${script}: ${LONG_RUNS[script].why}` }
  }
  return { ms: RUN_LIMIT_MS, why: 'the default' }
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

/** The queue folder beside the lock: `browser.queue` for `browser.lock` (a name older runners and slot listings never
 *  read, since it does not start with the lock's name). */
export function queuePath(base = LOCK) {
  return join(dirname(base), `${basename(base).replace(/\.lock$/, '')}.queue`)
}
const TICKET = /^(\d+)\.ticket$/
/** A waiting run touches its ticket at every look (at least every 30 s). A ticket nobody touched for 2 min counts as
 *  gone even when its pid runs: that pid may be a new process that got a killed run's number, or the run is stopped. */
export const TICKET_STALE = 2 * 60_000
const ticketName = (n) => `${String(n).padStart(15, '0')}.ticket`
/** The tickets this process holds now, by file, with their token. */
const myTickets = new Map()

/**
 * Takes a ticket: a file named by a number above every ticket in the queue and above the clock's ms, so numbers only
 * grow and are never used twice. It is written in full under a temp name, then linked to its number, which fails when
 * that number is taken (the next one is tried), so nobody ever reads half a ticket. Lines: token (pid first), when and
 * what, solo or shared, the slots the run may use.
 */
function takeTicket(base, solo, slots) {
  const q = queuePath(base)
  mkdirSync(q, { recursive: true })
  const token = `${process.pid} ${randomUUID()}`
  const tmp = join(q, `.new-${process.pid}-${randomUUID()}`)
  writeFileSync(tmp, `${token}\nWaiting since ${new Date().toISOString()} by pid ${process.pid}: ${process.argv.slice(1).join(' ')}\nkind: ${solo ? 'solo' : 'shared'}\nslots: ${slots}\n`)
  try {
    for (let tries = 0; tries < 100; tries++) {
      let top = 0
      for (const name of readdirSync(q)) { const m = TICKET.exec(name); if (m) top = Math.max(top, Number(m[1])) }
      const n = Math.max(Date.now(), top + 1)
      const file = join(q, ticketName(n))
      try {
        linkSync(tmp, file)
      } catch (e) {
        if (e.code === 'EEXIST') continue
        throw e
      }
      myTickets.set(file, token)
      return { file, n, token }
    }
    throw new Error(`could not take a ticket in ${q}: every number tried was taken`)
  } finally {
    try { unlinkSync(tmp) } catch { /* gone */ }
  }
}

/** Removes this process's ticket (only when the file still holds our token). */
function dropTicket(file) {
  const token = myTickets.get(file)
  myTickets.delete(file)
  try { if (readFileSync(file, 'utf8').split('\n')[0] === token) unlinkSync(file) } catch { /* gone */ }
}

/**
 * The line: every live ticket in the queue of `base`, oldest first, as `{ n, file, token, pid, solo, slots, what }`.
 * A ticket whose pid no longer runs (its run was killed), or that nobody touched for TICKET_STALE, is skipped and removed;
 * so is a temp file a killed run left. `judgeStale: false` leaves the touch time out: a run that was itself asleep longer
 * than that (a closed lid) cannot tell a stale ticket from one whose run slept too.
 * Tickets are not locks: removing a dead one frees no slot.
 */
export function readLine(base = LOCK, { judgeStale = true } = {}) {
  const q = queuePath(base)
  let names
  try { names = readdirSync(q) } catch { return [] }
  const line = []
  for (const name of names) {
    const tmp = /^\.new-(\d+)-/.exec(name)
    if (tmp) {
      if (!alive(Number(tmp[1]))) try { unlinkSync(join(q, name)) } catch { /* gone */ }
      continue
    }
    const m = TICKET.exec(name)
    if (!m) continue
    const file = join(q, name)
    let lines
    try { lines = readFileSync(file, 'utf8').split('\n') } catch { continue }
    const pid = Number(lines[0].split(' ')[0])
    let touched = 0
    try { touched = statSync(file).mtimeMs } catch { continue }
    if (!pid || !alive(pid) || (judgeStale && Date.now() - touched > TICKET_STALE)) {
      // read again right before the unlink: a new ticket may have taken this name since
      try { if (readFileSync(file, 'utf8').split('\n')[0] === lines[0]) unlinkSync(file) } catch { /* another run removed it first */ }
      continue
    }
    const slots = Number(/^slots: (\d+)$/.exec(lines[3] ?? '')?.[1] ?? 1)
    line.push({ n: Number(m[1]), file, token: lines[0], pid, solo: lines[2] === 'kind: solo', slots: Math.min(Math.max(slots, 1), MAX_SLOTS), what: lines[1] ?? '' })
  }
  return line.sort((a, b) => a.n - b.n)
}

/** A ticket for a message: its pid and the command it runs. */
function ticketSays(t) {
  const m = /^Waiting since (\S+) by pid \d+: (.*)$/.exec(t.what)
  const mins = m ? Math.floor((Date.now() - Date.parse(m[1])) / 60_000) : null
  return `pid ${t.pid}${t.solo ? ', a solo run' : ''}${m ? `, waiting ${Number.isFinite(mins) ? mins : '?'} min, running: ${m[2]}` : ''}`
}

/**
 * Takes the lock at `path`: waits out the gap since this process last gave it back, takes a ticket, and waits its turn.
 * A shared run (`slots` from 1 to MAX_SLOTS) takes a free slot of 1 to `slots` that the live tickets ahead of it leave
 * over (`tryTurn`: none beside a slot 1 run that does not share, none behind a solo ticket, and with more than one slot
 * none while a solo run holds the top slot). A solo run waits until it is first in line, then takes every slot, MAX_SLOTS
 * down to 1, holding each while it waits for the next. It looks every `every` ms and gives up when the line has not
 * moved for `max` ms (no ticket ahead left and no slot changed hands), or at once when a solo run first in line meets a
 * slot whose run was killed. It touches its ticket at every look (TICKET_STALE). Returns a release function that removes the slots this
 * process made, and is safe to call twice; `release.slot` is the slot to name in MB_LOCK_HELD and `release.paths` every
 * slot held. Never removes another run's lock.
 */
export async function takeLock({ path = LOCK, every = LOCK_TIMES.every, max = LOCK_TIMES.max, gap = LOCK_TIMES.gap, say = LOCK_TIMES.say, log = console.log, slots = 1, solo = false } = {}) {
  for (let k = 1; k <= MAX_SLOTS; k++) if (mine.has(slotPath(k, path))) throw new Error(`this process already holds ${slotPath(k, path)}`)
  const since = lastRelease.get(path)
  if (since !== undefined && Date.now() - since < gap) await sleep(gap - (Date.now() - since))
  const want = solo ? MAX_SLOTS : Math.min(Math.max(Math.floor(slots) || 1, 1), MAX_SLOTS)
  const looks = every >= 1000 ? `${Math.round(every / 1000)} s` : `${every} ms`
  let ticket = takeTicket(path, solo, want)
  /** a solo run's slots so far, top down (held only while it is first in line) */
  const held = []
  let moved = Date.now()
  let ahead = null
  let seen = null
  let said = null
  let lastLook = null
  let lost = 0
  try {
    for (;;) {
      // the heartbeat, before the read: a ticket that is still looked after is never stale
      try { const now = new Date(); utimesSync(ticket.file, now, now) } catch { /* gone: taken again just below */ }
      // after a long sleep of our own (a closed lid) every ticket looks stale: judge none on this look
      const line = readLine(path, { judgeStale: lastLook === null || Date.now() - lastLook < TICKET_STALE / 2 })
      lastLook = Date.now()
      if (!line.some((t) => t.token === ticket.token)) {
        // our ticket is gone (the queue folder was removed by hand): take a new one at the back of the line
        if (++lost > 5) throw new Error(`the browser lock queue keeps losing this run's ticket (${queuePath(path)}): check that the folder can be read and written`)
        dropTicket(ticket.file)
        ticket = takeTicket(path, solo, want)
        log(`browser lock: this run's ticket was gone from ${basename(queuePath(path))}; it took a new one at the back of the line`)
        await sleep(Math.min(every, 30_000))
        continue
      }
      lost = 0
      const before = line.filter((t) => t.n < ticket.n)
      if (ahead !== null && before.length < ahead) moved = Date.now()
      ahead = before.length
      // a slot that changed hands moves the line too (a solo run ahead taking its slots, runs coming and going)
      const now = slotsSeen(path)
      if (seen !== null && now !== seen) moved = Date.now()
      seen = now
      const got = solo ? trySolo(path, before, held) : tryTurn(path, before, want)
      if (got.taken) return releaser(got.taken)
      if (got.stuck) throw new Error(`the browser lock cannot be taken (${path}): ${got.why}`)
      if (got.progress) moved = Date.now()
      if (Date.now() - moved >= max) {
        throw new Error(`the browser lock is still held and the line has not moved for ${Math.round(max / 60000)} min (${path}): ${got.why}`)
      }
      const place = ahead === 0 ? 'first in line' : `${ahead} run${ahead === 1 ? '' : 's'} ahead in line`
      // the first line names the holder; later ones only when something changes, or every `say` ms
      if (!said) log(`${got.short} (${got.why}); ${place}; looking again every ${looks}`)
      else if (`${got.short}; ${place}` !== said.text || Date.now() - said.at >= say) log(`still waiting: ${got.short}; ${place}`)
      if (!said || `${got.short}; ${place}` !== said.text || Date.now() - said.at >= say) said = { text: `${got.short}; ${place}`, at: Date.now() }
      await sleep(Math.min(every, 30_000))
    }
  } catch (e) {
    for (const p of held) releaseLockAt(p)
    throw e
  } finally {
    dropTicket(ticket.file)
  }
}

/** A solo run's turn: first in line, it takes the free slots from the top down (`held` keeps them); with runs ahead of
 *  it, it gives back any it held and waits. `{ taken }` once it holds them all, else `{ why, short, progress }`. */
function trySolo(base, before, held) {
  if (before.length) {
    for (const p of held.splice(0)) releaseLockAt(p)
    return { why: `the run ahead in line goes first (${ticketSays(before[0])})`, short: 'a solo run waits for its turn in line' }
  }
  let progress = false
  for (let k = MAX_SLOTS - held.length; k >= 1; k--) {
    const p = slotPath(k, base)
    if (!makeSlot(p, base, 'solo')) {
      // a slot whose run was killed never frees itself: say so now instead of after 30 min (and every solo run after)
      if (deadHolder(p)) return { stuck: true, why: `${basename(p)}: ${holder(p)}` }
      const holding = held.length ? `, holding ${held.map((h) => basename(h)).join(', ')} so nothing new starts` : ''
      return { why: `${basename(p)}: ${holder(p)}`, short: `${basename(p)} is held by another run; a solo run waits for every slot${holding}`, progress }
    }
    held.unshift(p)
    progress = true
  }
  return { taken: [...held] }
}

/**
 * A shared run's turn. The live tickets ahead are served first in this run's picture of the slots: each takes the slot
 * it would take, and a solo ticket ahead stops the line there. This run takes the slot left for it, if any. With the
 * machine in shared use a run with more than one slot takes slots 2 and up before slot 1, so older runners (slot 1
 * only, every 30 s) still find it free; nothing starts beside a slot 1 run that does not say it shares, or beside a
 * solo run. `{ taken }`, or `{ why, short }` saying what it waits for.
 */
function tryTurn(base, before, slots) {
  const soloAhead = before.find((t) => t.solo)
  if (soloAhead) return { why: `a solo run is waiting ahead in line for every slot (${ticketSays(soloAhead)})`, short: 'a solo run is waiting ahead in line' }
  const top = slotPath(MAX_SLOTS, base)
  for (let pass = 0; pass < 3; pass++) {
    const share = sharesSlot1(base)
    const topSolo = soloAt(top)
    const taken = new Map()
    const free = (k) => !taken.has(k) && !existsSync(slotPath(k, base))
    // the machine is in shared use: some slot is held, or promised to a ticket ahead
    let busy = share === true
    for (let k = 2; k <= MAX_SLOTS; k++) if (existsSync(slotPath(k, base)) && !deadHolder(slotPath(k, base))) busy = true
    const fit = (n) => {
      if (n === 1) return free(1) ? 1 : 0
      // nothing starts beside a run in slot 1 that may be measuring time, or beside a solo run
      if (topSolo || (share === false && !taken.has(1))) return 0
      // in shared use, slots 2 and up go first and slot 1 is left for older runners, which only know slot 1 and look
      // every 30 s; on an idle machine slot 1 goes first, as before
      if (!busy && !taken.size && free(1)) return 1
      for (let k = 2; k <= n; k++) if (free(k)) return k
      return free(1) ? 1 : 0
    }
    for (const t of before) { const k = fit(t.slots); if (k) taken.set(k, t) }
    const k = fit(slots)
    if (k) {
      const p = slotPath(k, base)
      if (!makeSlot(p, base, 'shared')) continue // another run took it between the look and the mkdir: look again
      // a slot past 1 again after the mkdir: if a run that does not share took slot 1, or a solo run the top slot, in
      // the meantime, give it back and wait
      if (k > 1 && (sharesSlot1(base) === false || (p !== top && soloAt(top)))) {
        releaseLockAt(p)
        continue
      }
      return { taken: [p] }
    }
    if (slots > 1 && topSolo) return { why: `a solo run waits for every slot (${basename(top)}: ${holder(top)})`, short: 'a solo run is waiting for the browser' }
    const says = (k) => `${basename(slotPath(k, base))}: ${taken.has(k) ? `the run ahead in line takes it (${ticketSays(taken.get(k))})` : holder(slotPath(k, base))}`
    if (slots === 1) return taken.has(1) ? { why: says(1), short: 'a run ahead in line goes first' } : { why: holder(base), short: `${basename(base)} is held by another run` }
    if (!taken.has(1) && share === false) return { why: `${basename(base)}: ${holder(base)}; a run in slot 1 that does not say it shares may be measuring time, so no other slot is taken beside it`, short: `${basename(base)} is held by a run that does not say it shares (an older runner, a bare mkdir or a solo run)` }
    const all = Array.from({ length: slots }, (_, i) => i + 1)
    return { why: all.map(says).join('; '), short: taken.size ? `the free browser slots go to runs ahead in line; all ${slots} are taken or promised` : `all ${slots} browser slots are held` }
  }
  return { why: `${basename(base)} keeps changing hands`, short: `${basename(base)} keeps changing hands` }
}

/** The slots as this look sees them: each one's owner token, `-` when free, `?` with no owner file yet. */
function slotsSeen(base) {
  const out = []
  for (let k = 1; k <= MAX_SLOTS; k++) {
    const p = slotPath(k, base)
    try { out.push(readFileSync(join(p, 'owner'), 'utf8').split('\n')[0]) } catch { out.push(existsSync(p) ? '?' : '-') }
  }
  return out.join('|')
}

/** Whether the run that holds the slot at `p` is gone (its owner file names a pid that no longer runs). */
function deadHolder(p) {
  try {
    const pid = Number(readFileSync(join(p, 'owner'), 'utf8').split(' ')[0])
    return !!pid && !alive(pid)
  } catch {
    return false
  }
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

/** Gives back every lock this process holds and removes its tickets. Runs on exit, on SIGINT, SIGTERM and SIGHUP. */
export function releaseAll() {
  for (const path of [...mine.keys()]) releaseLockAt(path)
  for (const file of [...myTickets.keys()]) dropTicket(file)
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
