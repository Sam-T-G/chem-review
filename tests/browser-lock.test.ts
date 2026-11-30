// The browser lock and the lock runner (scripts/lib/lock.mjs, `node scripts/lib/browser.mjs --locked`),
// run against a lock folder in a temp directory, never the shared one. Every wait is shortened.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { heldSlot, lockSlots, MAX_SLOTS, ownsLock, releaseLockAt, slotPath, soloReason, takeLock, withLock } from '../scripts/lib/lock.mjs'

const BROWSER = fileURLToPath(new URL('../scripts/lib/browser.mjs', import.meta.url))
const quiet = () => {}
let dir = ''
let lock = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mb-lock-'))
  lock = join(dir, 'browser.lock')
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

const fast = (extra = {}) => ({ path: lock, every: 20, max: 400, gap: 0, log: quiet, ...extra })

describe('takeLock and withLock', () => {
  it('takes the lock with mkdir, marks it as its own, and removes it on release', async () => {
    const release = await takeLock(fast())
    expect(existsSync(lock)).toBe(true)
    expect(ownsLock(lock)).toBe(true)
    expect(release()).toBe(true)
    expect(existsSync(lock)).toBe(false)
    expect(release()).toBe(false)
  })

  it('waits while another run holds the lock and takes it once that run gives it back', async () => {
    mkdirSync(lock)
    const t0 = Date.now()
    setTimeout(() => rmSync(lock, { recursive: true }), 120)
    const release = await takeLock(fast({ max: 2000 }))
    expect(Date.now() - t0).toBeGreaterThanOrEqual(100)
    release()
  })

  it('gives up after max and leaves the other run\'s lock in place', async () => {
    mkdirSync(lock)
    await expect(takeLock(fast({ max: 100 }))).rejects.toThrow(/still held/)
    expect(existsSync(lock)).toBe(true)
  })

  it('says whether the run that holds the lock is still running when the wait runs out', async () => {
    mkdirSync(lock)
    writeFileSync(join(lock, 'owner'), `${process.pid} token\n`)
    await expect(takeLock(fast({ max: 60 }))).rejects.toThrow(`pid ${process.pid} holds it and is still running`)
    // a pid far above any real one: that run is gone, and the lock stays where it is
    writeFileSync(join(lock, 'owner'), '99999999 token\n')
    await expect(takeLock(fast({ max: 60 }))).rejects.toThrow(/pid 99999999 holds it and is no longer running/)
    expect(existsSync(join(lock, 'owner'))).toBe(true)
  })

  it('names the command the holder runs and how long it has held the lock when the wait runs out (M-0033)', async () => {
    mkdirSync(lock)
    const taken = new Date(Date.now() - 12 * 60_000).toISOString()
    writeFileSync(join(lock, 'owner'), `${process.pid} token\nTaken ${taken} by pid ${process.pid}: scripts/lib/browser.mjs --locked node scripts/check-mo.mjs found\n`)
    const err = await takeLock(fast({ max: 60 })).catch((e: Error) => e)
    expect(String(err)).toContain(`pid ${process.pid} holds it and is still running`)
    expect(String(err)).toContain('node scripts/check-mo.mjs found')
    expect(String(err)).toMatch(/held it for 12 min/)
  })

  it('names the holder in its first wait line', async () => {
    mkdirSync(lock)
    writeFileSync(join(lock, 'owner'), `${process.pid} token\nTaken ${new Date().toISOString()} by pid ${process.pid}: node scripts/check-browser.mjs phone\n`)
    const lines: string[] = []
    await takeLock(fast({ max: 60, log: (l: string) => lines.push(l) })).catch(() => {})
    expect(lines[0]).toContain(`pid ${process.pid}`)
    expect(lines[0]).toContain('node scripts/check-browser.mjs phone')
  })

  it('never removes a lock it did not make', async () => {
    const release = await takeLock(fast())
    // someone removed ours by hand and another run took the folder
    rmSync(lock, { recursive: true })
    mkdirSync(lock)
    writeFileSync(join(lock, 'owner'), 'another run\n')
    expect(ownsLock(lock)).toBe(false)
    expect(release()).toBe(false)
    expect(readFileSync(join(lock, 'owner'), 'utf8')).toBe('another run\n')
  })

  it('releaseLockAt leaves a lock alone that this process never took', () => {
    mkdirSync(lock)
    expect(releaseLockAt(lock)).toBe(false)
    expect(existsSync(lock)).toBe(true)
  })

  it('withLock gives the lock back when the function throws', async () => {
    await expect(withLock(async () => { expect(existsSync(lock)).toBe(true); throw new Error('boom') }, fast())).rejects.toThrow('boom')
    expect(existsSync(lock)).toBe(false)
  })

  it('waits the gap after giving the lock back before it takes it again', async () => {
    await withLock(async () => {}, fast({ gap: 250 }))
    const t0 = Date.now()
    await withLock(async () => {}, fast({ gap: 250 }))
    expect(Date.now() - t0).toBeGreaterThanOrEqual(230)
  })
})

/** Runs the lock runner with the lock at `lock` and short waits. */
function runner(args: string[], env: Record<string, string> = {}) {
  // the slot settings of the shell that runs the tests never reach the runners here; each test sets its own
  const base: NodeJS.ProcessEnv = { ...process.env }
  for (const k of ['MB_LOCK_SLOTS', 'MB_LOCK_SOLO', 'MB_LOCK_HELD', 'MB_LOCK_HELD_SOLO']) delete base[k]
  const child = spawn(process.execPath, [BROWSER, '--locked', ...args], {
    env: { ...base, MB_LOCK_PATH: lock, MB_LOCK_GAP_MS: '300', MB_LOCK_EVERY_MS: '50', MB_LOCK_MAX_MS: '3000', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let out = ''
  child.stdout.on('data', (d) => (out += d))
  child.stderr.on('data', (d) => (out += d))
  const done = new Promise<{ code: number | null; out: string; ms: number }>((resolve) => {
    const t0 = Date.now()
    child.on('exit', (code) => resolve({ code, out, ms: Date.now() - t0 }))
  })
  return { child, done }
}

describe('the --locked runner', () => {
  it('holds the lock while the command runs, passes its exit code, removes the lock and waits the gap', async () => {
    const script = `const fs=require('fs');console.log('held='+fs.existsSync(${JSON.stringify(lock)})+' env='+(process.env.MB_LOCK_HELD===${JSON.stringify(lock)}));process.exit(3)`
    const { done } = runner([process.execPath, '-e', script])
    const r = await done
    expect(r.out).toContain('held=true env=true')
    expect(r.code).toBe(3)
    expect(existsSync(lock)).toBe(false)
    expect(r.ms).toBeGreaterThanOrEqual(300)
  }, 15000)

  it('waits for a lock another run holds and never removes it', async () => {
    mkdirSync(lock)
    const { done } = runner([process.execPath, '-e', 'process.exit(0)'], { MB_LOCK_MAX_MS: '300' })
    const r = await done
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/still held/)
    expect(existsSync(lock)).toBe(true)
  }, 15000)

  // M-0033: the runner reports from the M-FOUND build were runs still inside the 40 s gap, which printed nothing.
  // These pin what the runner promises: the lock goes the moment the command exits, never held through the gap,
  // the runner exits on the command's 'exit' (a grandchild that keeps stdout open does not hold it), and it says so.
  it('exits after the gap even when a grandchild keeps stdout open, with the command\'s exit code', async () => {
    const pidFile = join(dir, 'grandchild.pid')
    // the command starts a grandchild that inherits stdout and lives 8 s, then exits 7 at once
    const cmd = `const g=require('child_process').spawn(process.execPath,['-e','setTimeout(()=>{},8000)'],{stdio:'inherit'});require('fs').writeFileSync(${JSON.stringify(pidFile)},String(g.pid));g.unref();process.exit(7)`
    const { child, done } = runner([process.execPath, '-e', cmd])
    let closed = 0
    const t0 = Date.now()
    child.on('close', () => (closed = Date.now() - t0))
    try {
      const r = await done
      expect(r.code).toBe(7)
      expect(r.ms).toBeLessThan(300 + 3000)
      expect(existsSync(lock)).toBe(false)
      // the pipe is still open: only the grandchild holds it now, and the runner did not wait for it
      expect(closed).toBe(0)
    } finally {
      try { process.kill(Number(readFileSync(pidFile, 'utf8')), 'SIGKILL') } catch { /* gone */ }
    }
  }, 15000)

  it('gives the lock back within 1 s of the command\'s exit and holds nothing through the gap', async () => {
    const mark = join(dir, 'exited')
    const cmd = `require('fs').writeFileSync(${JSON.stringify(mark)},String(Date.now()));process.exit(0)`
    const { done } = runner([process.execPath, '-e', cmd], { MB_LOCK_GAP_MS: '2500' })
    let seen = false
    let freed = 0
    const watch = setInterval(() => {
      const held = existsSync(lock)
      if (held) seen = true
      else if (seen && !freed) freed = Date.now()
    }, 5)
    const r = await done
    const exitedAt = Date.now()
    clearInterval(watch)
    expect(seen).toBe(true)
    expect(freed).toBeGreaterThan(0)
    const childExit = Number(readFileSync(mark, 'utf8'))
    expect(freed - childExit).toBeLessThan(1000)
    // the runner was still in its gap, lock-free, for most of the 2.5 s
    expect(exitedAt - freed).toBeGreaterThan(2000)
    expect(r.code).toBe(0)
    expect(r.out).toMatch(/gave the lock back; waiting 2\.5 s/)
  }, 15000)

  it('gives the lock back when it is stopped with SIGHUP', async () => {
    const { child, done } = runner([process.execPath, '-e', 'setTimeout(() => {}, 20000)'])
    for (let i = 0; i < 100 && !existsSync(lock); i++) await new Promise((r) => setTimeout(r, 30))
    expect(existsSync(lock)).toBe(true)
    child.kill('SIGHUP')
    const r = await done
    expect(r.code).not.toBe(0)
    expect(existsSync(lock)).toBe(false)
  }, 15000)

  it('gives the lock back when it is stopped with SIGTERM', async () => {
    const { child, done } = runner([process.execPath, '-e', 'setTimeout(() => {}, 20000)'])
    for (let i = 0; i < 100 && !existsSync(lock); i++) await new Promise((r) => setTimeout(r, 30))
    expect(existsSync(lock)).toBe(true)
    child.kill('SIGTERM')
    const r = await done
    expect(r.code).not.toBe(0)
    expect(existsSync(lock)).toBe(false)
  }, 15000)
})

// ---------------------------------------------------------------------------------------------
// P-SLOTS: up to MB_LOCK_SLOTS runs hold the browser at once. Slot 1 is `browser.lock` itself (name and owner file as
// before, so other sessions' runners keep working); slot k is `browser.lock-k` beside it. A solo run (one that measures
// time) takes every slot, MAX_SLOTS down to 1.

/** An owner file as this version's runner writes it: token, when and what, and whether the run shares the machine. */
const owner = (pid: number, kind?: 'shared' | 'solo') => `${pid} token\nTaken ${new Date().toISOString()} by pid ${pid}: node a-check.mjs\n${kind ? `slots: ${kind}\n` : ''}`
/** A slot folder another run holds. */
function holdSlot(k: number, pid: number, kind?: 'shared' | 'solo') {
  const p = slotPath(k, lock)
  mkdirSync(p)
  writeFileSync(join(p, 'owner'), owner(pid, kind))
  return p
}
const slotDirs = () => readdirSync(dir).filter((n) => n.startsWith('browser.lock')).sort()
const tick = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('slots: the names and the settings', () => {
  it('slot 1 is the lock path itself and slot k sits beside it as <path>-k', () => {
    expect(slotPath(1, lock)).toBe(lock)
    expect(slotPath(2, lock)).toBe(`${lock}-2`)
    expect(slotPath(4, lock)).toBe(`${lock}-4`)
  })

  it('MB_LOCK_SLOTS: 1 when unset or not a number, capped at MAX_SLOTS', () => {
    expect(lockSlots({})).toBe(1)
    expect(lockSlots({ MB_LOCK_SLOTS: '2' })).toBe(2)
    expect(lockSlots({ MB_LOCK_SLOTS: 'two' })).toBe(1)
    expect(lockSlots({ MB_LOCK_SLOTS: '0' })).toBe(1)
    expect(lockSlots({ MB_LOCK_SLOTS: '99' })).toBe(MAX_SLOTS)
    expect(MAX_SLOTS).toBe(4)
  })

  it('heldSlot: a nested script holds a slot when MB_LOCK_HELD names any slot of its lock, and only then', () => {
    expect(heldSlot({ MB_LOCK_HELD: lock }, lock)).toBe(lock)
    expect(heldSlot({ MB_LOCK_HELD: `${lock}-2` }, lock)).toBe(`${lock}-2`)
    expect(heldSlot({ MB_LOCK_HELD: `${lock}-9` }, lock)).toBe(null)
    expect(heldSlot({ MB_LOCK_HELD: join(dir, 'other.lock') }, lock)).toBe(null)
    expect(heldSlot({}, lock)).toBe(null)
  })

  it('soloReason names the runs that measure time, by script and mode, also through sh -c and the pnpm aliases', () => {
    for (const mode of ['motion', 'found-motion', 'map', '3d', 'land']) expect(soloReason(['node', 'scripts/check-mo.mjs', mode, '390x664'])).toBeTruthy()
    for (const mode of ['desktop', 'phone', 'guided', 'extras', 'predict', 'still', 'lite', 'found', 'found-items', 'terms']) expect(soloReason(['node', 'scripts/check-mo.mjs', mode])).toBe(null)
    expect(soloReason(['node', '/abs/path/scripts/evidence.mjs', 'mo-map'])).toBeTruthy()
    expect(soloReason(['node', 'scripts/check-ghost.mjs', 'take', 'out'])).toBeTruthy()
    expect(soloReason(['node', 'scripts/check-ghost.mjs', 'diff', 'a', 'b'])).toBe(null)
    expect(soloReason(['node', 'scripts/snap-dom.mjs', 'take', 'out'])).toBeTruthy()
    expect(soloReason(['sh', '-c', 'MB_URL=x node scripts/check-mo.mjs map 390x664 full'])).toBeTruthy()
    expect(soloReason(['pnpm', 'check:mo', 'motion'])).toBeTruthy()
    expect(soloReason(['pnpm', 'evidence', 'mo-found'])).toBeTruthy()
    expect(soloReason(['node', 'scripts/check-mo-demo.mjs'])).toBe(null)
    expect(soloReason(['node', 'scripts/check-browser.mjs', 'phone'])).toBe(null)
    // shell punctuation and quotes around the mode, and pnpm's --
    expect(soloReason(['sh', '-c', 'node scripts/check-mo.mjs map; echo done'])).toBeTruthy()
    expect(soloReason(['sh', '-c', 'node scripts/check-mo.mjs motion>run.log'])).toBeTruthy()
    expect(soloReason(['sh', '-c', "node scripts/check-mo.mjs '3d' desktop"])).toBeTruthy()
    expect(soloReason(['pnpm', 'check:mo', '--', 'found-motion'])).toBeTruthy()
    expect(soloReason(['sh', '-c', 'node scripts/check-mo.mjs guided && echo map'])).toBe(null)
  })
})

describe('slots: takeLock', () => {
  it('with slots unset it takes only browser.lock, exactly as before, and its owner file keeps the first two lines', async () => {
    const release = await takeLock(fast())
    expect(slotDirs()).toEqual(['browser.lock'])
    const lines = readFileSync(join(lock, 'owner'), 'utf8').split('\n')
    expect(lines[0]).toMatch(new RegExp(`^${process.pid} [0-9a-f-]{36}$`))
    expect(lines[1]).toMatch(new RegExp(`^Taken \\S+ by pid ${process.pid}: `))
    expect(lines[2]).toBe('slots: shared')
    release()
    // a second run while the first holds it waits, and never takes slot 2
    holdSlot(1, process.pid, 'shared')
    await expect(takeLock(fast({ max: 100 }))).rejects.toThrow(/still held/)
    expect(slotDirs()).toEqual(['browser.lock'])
  })

  it('with 2 slots it takes slot 2 while another shared run holds slot 1', async () => {
    holdSlot(1, process.pid, 'shared')
    const release = await takeLock(fast({ slots: 2 }))
    expect(release.slot).toBe(`${lock}-2`)
    expect(ownsLock(`${lock}-2`)).toBe(true)
    expect(release()).toBe(true)
    expect(existsSync(`${lock}-2`)).toBe(false)
    expect(existsSync(lock)).toBe(true)
  })

  it('takes slot 1 first when it is free', async () => {
    const release = await takeLock(fast({ slots: 2 }))
    expect(release.slot).toBe(lock)
    expect(slotDirs()).toEqual(['browser.lock'])
    release()
  })

  it('waits when both slots are held, and names both holders when the wait runs out', async () => {
    holdSlot(1, process.pid, 'shared')
    holdSlot(2, process.pid, 'shared')
    const err = await takeLock(fast({ slots: 2, max: 100 })).catch((e: Error) => e)
    expect(String(err)).toMatch(/still held/)
    expect(String(err)).toContain('browser.lock-2')
    expect(slotDirs()).toEqual(['browser.lock', 'browser.lock-2'])
  })

  it('never takes another slot beside a run that may measure time: an older runner (no slots line), a bare mkdir, or a solo run', async () => {
    for (const setUp of [() => holdSlot(1, process.pid), () => mkdirSync(lock), () => holdSlot(1, process.pid, 'solo')]) {
      setUp()
      await expect(takeLock(fast({ slots: 2, max: 100 }))).rejects.toThrow(/still held/)
      expect(existsSync(`${lock}-2`)).toBe(false)
      rmSync(lock, { recursive: true })
    }
  })

  it('takes slot 2 beside a slot 1 whose holder is no longer running (its folder stays where it is)', async () => {
    holdSlot(1, 99999999)
    const release = await takeLock(fast({ slots: 2 }))
    expect(release.slot).toBe(`${lock}-2`)
    release()
    expect(existsSync(join(lock, 'owner'))).toBe(true)
  })

  it('solo takes every slot, 1 to MAX_SLOTS, marks each solo, and gives them all back', async () => {
    const release = await takeLock(fast({ slots: 2, solo: true }))
    expect(release.paths).toEqual([1, 2, 3, 4].map((k) => slotPath(k, lock)))
    expect(slotDirs()).toEqual(['browser.lock', 'browser.lock-2', 'browser.lock-3', 'browser.lock-4'])
    for (const p of release.paths) expect(readFileSync(join(p, 'owner'), 'utf8').split('\n')[2]).toBe('slots: solo')
    expect(release()).toBe(true)
    expect(slotDirs()).toEqual([])
  })

  it('a shared run with 2 slots takes nothing while a solo run that is still running holds the top slot, even slot 1', async () => {
    holdSlot(MAX_SLOTS, process.pid, 'solo')
    await expect(takeLock(fast({ slots: 2, max: 100 }))).rejects.toThrow(/solo run waits/)
    expect(existsSync(lock)).toBe(false)
    // with one slot it is the old lock: no queue, it takes slot 1
    const release = await takeLock(fast())
    expect(release.slot).toBe(lock)
    release()
    // a solo run that is no longer running holds nothing up
    rmSync(`${lock}-4`, { recursive: true })
    holdSlot(MAX_SLOTS, 99999999, 'solo')
    const again = await takeLock(fast({ slots: 2 }))
    expect(again.slot).toBe(lock)
    again()
  })

  it('a top slot whose owner file is not written yet counts as a solo run on its way in', async () => {
    mkdirSync(`${lock}-4`)
    await expect(takeLock(fast({ slots: 2, max: 100 }))).rejects.toThrow(/solo run waits/)
    expect(existsSync(lock)).toBe(false)
  })

  it('solo with slots unset still takes every slot, so a session that runs with 2 slots cannot share its time', async () => {
    const release = await takeLock(fast({ solo: true }))
    expect(release.paths).toHaveLength(MAX_SLOTS)
    release()
  })

  it('solo waits for a held slot while holding the slots above it, then takes the rest', async () => {
    const other = holdSlot(2, process.pid, 'shared')
    let done = false
    const p = takeLock(fast({ solo: true, max: 3000 })).then((r) => { done = true; return r })
    await tick(150)
    expect(done).toBe(false)
    expect(ownsLock(`${lock}-4`) && ownsLock(`${lock}-3`)).toBe(true)
    expect(existsSync(lock)).toBe(false)
    rmSync(other, { recursive: true })
    const release = await p
    expect(release.paths).toHaveLength(MAX_SLOTS)
    release()
  })

  it('solo gives up after max, gives back the slots it took and leaves the other run\'s slot in place', async () => {
    const other = holdSlot(3, process.pid, 'shared')
    const before = readFileSync(join(other, 'owner'), 'utf8')
    await expect(takeLock(fast({ solo: true, max: 120 }))).rejects.toThrow(/still held.*browser\.lock-3/s)
    expect(slotDirs()).toEqual(['browser.lock-3'])
    expect(readFileSync(join(other, 'owner'), 'utf8')).toBe(before)
  })
})

/** A command that writes when it started and ended (ms) and the slot it was told it holds, then lives `ms`. */
const stamp = (name: string, ms = 900) => {
  const f = join(dir, `${name}.json`)
  const code = `const fs=require('fs');const t0=Date.now();const ls=fs.readdirSync(${JSON.stringify(dir)}).filter(n=>n.startsWith('browser.lock')).sort();setTimeout(()=>{fs.writeFileSync(${JSON.stringify(f)},JSON.stringify({start:t0,end:Date.now(),held:process.env.MB_LOCK_HELD,solo:process.env.MB_LOCK_HELD_SOLO??null,ls}))},${ms})`
  return { args: [process.execPath, '-e', code], read: () => JSON.parse(readFileSync(f, 'utf8')) as { start: number; end: number; held: string; solo: string | null; ls: string[] } }
}
const overlap = (a: { start: number; end: number }, b: { start: number; end: number }) => a.start < b.end && b.start < a.end
/** Waits (up to 5 s) until `test` holds, so the next runner starts only once the earlier one holds what the test says. */
async function until(test: () => boolean) {
  for (let i = 0; i < 250 && !test(); i++) await tick(20)
  expect(test()).toBe(true)
}
const ownerOf = (p: string) => { try { return readFileSync(join(p, 'owner'), 'utf8') } catch { return '' } }

describe('slots: the --locked runner', () => {
  it('SLOTS=2: two runners run at once in different slots, and a third waits for one of them', async () => {
    const [a, b, c] = [stamp('a'), stamp('b'), stamp('c')]
    const ra = runner(a.args, { MB_LOCK_SLOTS: '2' })
    await until(() => ownerOf(lock).includes('slots: shared'))
    const rb = runner(b.args, { MB_LOCK_SLOTS: '2' })
    await until(() => ownerOf(`${lock}-2`).includes('slots: shared'))
    const rc = runner(c.args, { MB_LOCK_SLOTS: '2' })
    const codes = await Promise.all([ra.done, rb.done, rc.done].map((d) => d.then((r) => r.code)))
    expect(codes).toEqual([0, 0, 0])
    const [A, B, C] = [a.read(), b.read(), c.read()]
    expect(overlap(A, B)).toBe(true)
    expect(new Set([A.held, B.held])).toEqual(new Set([lock, `${lock}-2`]))
    expect(C.start).toBeGreaterThanOrEqual(Math.min(A.end, B.end))
    expect(slotDirs()).toEqual([])
  }, 20000)

  it('SLOTS unset: a second runner waits for the first, and only browser.lock is ever used', async () => {
    const [a, b] = [stamp('a', 600), stamp('b', 300)]
    const ra = runner(a.args)
    await until(() => ownerOf(lock).includes('slots: shared'))
    const rb = runner(b.args)
    await Promise.all([ra.done, rb.done])
    const [A, B] = [a.read(), b.read()]
    expect(overlap(A, B)).toBe(false)
    expect(A.held).toBe(lock)
    expect(B.held).toBe(lock)
    expect(A.ls).toEqual(['browser.lock'])
    expect(B.ls).toEqual(['browser.lock'])
    expect(A.solo).toBe(null)
  }, 20000)

  it('--solo waits until both shared runs are done, holds every slot, and the child sees MB_LOCK_HELD_SOLO', async () => {
    const [a, b, s] = [stamp('a'), stamp('b'), stamp('s', 300)]
    const ra = runner(a.args, { MB_LOCK_SLOTS: '2' })
    const rb = runner(b.args, { MB_LOCK_SLOTS: '2' })
    await until(() => ownerOf(lock).includes('slots: shared') && ownerOf(`${lock}-2`).includes('slots: shared'))
    const rs = runner(['--solo', ...s.args], { MB_LOCK_SLOTS: '2' })
    await Promise.all([ra.done, rb.done, rs.done])
    const [A, B, S] = [a.read(), b.read(), s.read()]
    expect(overlap(A, B)).toBe(true)
    expect(S.start).toBeGreaterThanOrEqual(Math.max(A.end, B.end))
    expect(S.solo).toBe('1')
    expect(S.held).toBe(lock)
    expect(S.ls).toEqual(['browser.lock', 'browser.lock-2', 'browser.lock-3', 'browser.lock-4'])
    expect(slotDirs()).toEqual([])
  }, 20000)

  it('a solo run blocks others: a shared run that starts while the solo run waits or runs starts only after it', async () => {
    const [a, s, c] = [stamp('a', 700), stamp('s', 500), stamp('c', 100)]
    const ra = runner(a.args, { MB_LOCK_SLOTS: '2' })
    await until(() => ownerOf(lock).includes('slots: shared'))
    const rs = runner(s.args, { MB_LOCK_SLOTS: '2', MB_LOCK_SOLO: '1' })
    // the solo run now holds slots 4, 3 and 2 and waits for slot 1
    await until(() => ownerOf(`${lock}-2`).includes('slots: solo'))
    const rc = runner(c.args, { MB_LOCK_SLOTS: '2' })
    const [, , rcOut] = await Promise.all([ra.done, rs.done, rc.done])
    const [A, S, C] = [a.read(), s.read(), c.read()]
    expect(S.start).toBeGreaterThanOrEqual(A.end)
    expect(S.solo).toBe('1')
    expect(C.start).toBeGreaterThanOrEqual(S.end)
    expect(rcOut.out).toMatch(/a solo run is waiting/)
  }, 20000)

  it('a command that measures time goes solo on its own (here a stand-in check-mo.mjs motion)', async () => {
    const f = join(dir, 'fake.json')
    const script = join(dir, 'check-mo.mjs')
    writeFileSync(script, `import fs from 'node:fs';fs.writeFileSync(${JSON.stringify(f)},JSON.stringify({solo:process.env.MB_LOCK_HELD_SOLO??null,ls:fs.readdirSync(${JSON.stringify(dir)}).filter(n=>n.startsWith('browser.lock')).sort()}))`)
    const r = await runner([process.execPath, script, 'motion', '390x664']).done
    expect(r.code).toBe(0)
    expect(r.out).toMatch(/solo run/)
    const got = JSON.parse(readFileSync(f, 'utf8'))
    expect(got.solo).toBe('1')
    expect(got.ls).toEqual(['browser.lock', 'browser.lock-2', 'browser.lock-3', 'browser.lock-4'])
    // and a mode that does not measure time shares
    const r2 = await runner([process.execPath, script, 'guided'], { MB_LOCK_SLOTS: '2' }).done
    expect(r2.code).toBe(0)
    expect(JSON.parse(readFileSync(f, 'utf8'))).toEqual({ solo: null, ls: ['browser.lock'] })
  }, 20000)

  it('SIGTERM frees the slot the runner took (slot 2) and leaves the other run\'s slot 1 alone', async () => {
    holdSlot(1, process.pid, 'shared')
    const { child, done } = runner([process.execPath, '-e', 'setTimeout(() => {}, 20000)'], { MB_LOCK_SLOTS: '2' })
    for (let i = 0; i < 100 && !existsSync(`${lock}-2`); i++) await tick(30)
    expect(existsSync(`${lock}-2`)).toBe(true)
    child.kill('SIGTERM')
    const r = await done
    expect(r.code).not.toBe(0)
    expect(existsSync(`${lock}-2`)).toBe(false)
    expect(readFileSync(join(lock, 'owner'), 'utf8')).toContain('slots: shared')
  }, 15000)

  it('SIGINT while a solo run still waits for slot 1 frees the slots it took and leaves slot 1 alone', async () => {
    holdSlot(1, process.pid, 'shared')
    const { child, done } = runner(['--solo', process.execPath, '-e', 'setTimeout(() => {}, 20000)'])
    await until(() => ownerOf(`${lock}-2`).includes('slots: solo'))
    child.kill('SIGINT')
    await done
    expect(slotDirs()).toEqual(['browser.lock'])
  }, 15000)

  it('a script that takes the lock itself (acquireLock, solo) frees the slots it took when stopped during its wait', async () => {
    holdSlot(1, process.pid, 'shared')
    const script = `import { acquireLock } from ${JSON.stringify(BROWSER)}; await acquireLock({ solo: true, every: 50, max: 10000, log: () => {} }); console.log('took it')`
    const child = spawn(process.execPath, ['--input-type=module', '-e', script], { env: { ...process.env, MB_LOCK_PATH: lock, MB_LOCK_HELD: '', MB_LOCK_SLOTS: '' }, stdio: 'ignore' })
    const done = new Promise((r) => child.on('exit', r))
    await until(() => ownerOf(`${lock}-2`).includes('slots: solo'))
    child.kill('SIGTERM')
    await done
    expect(slotDirs()).toEqual(['browser.lock'])
  }, 15000)

  it('SIGHUP during a solo run frees every slot it held', async () => {
    const { child, done } = runner(['--solo', process.execPath, '-e', 'setTimeout(() => {}, 20000)'])
    for (let i = 0; i < 100 && !existsSync(`${lock}-4`); i++) await tick(30)
    expect(slotDirs()).toHaveLength(4)
    child.kill('SIGHUP')
    await done
    expect(slotDirs()).toEqual([])
  }, 15000)
})
