// The browser lock and the lock runner (scripts/lib/lock.mjs, `node scripts/lib/browser.mjs --locked`),
// run against a lock folder in a temp directory, never the shared one. Every wait is shortened.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { ownsLock, releaseLockAt, takeLock, withLock } from '../scripts/lib/lock.mjs'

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
  const child = spawn(process.execPath, [BROWSER, '--locked', ...args], {
    env: { ...process.env, MB_LOCK_PATH: lock, MB_LOCK_GAP_MS: '300', MB_LOCK_EVERY_MS: '50', MB_LOCK_MAX_MS: '3000', ...env },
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
