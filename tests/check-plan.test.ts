// The check plan (P-CHECKS; CHECK-AUDIT-2026-11-30 sections 6, 8 and 9): the MO checks' tier defaults (full and
// still; Lite by name and in the release matrix), `land`'s row split (layout rows in Still, film rows in Full),
// `pnpm check:changed` against the path table in scripts/lib/check-table.json, and scripts/land.mjs against made-up
// git repos in a temp folder. The browser checks are read in their dry run (MB_DRY=1: no browser, no server), which
// prints each session's size and tier where it would open /mo.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import {
  ALL_TIERS,
  CHECK_MO_MODES,
  LAND_ROWS,
  landRowRuns,
  landRowsFor,
  planChanged,
  planRelease,
  renderPlan,
  ROUND_TIERS,
  rowsFor,
  sectionModes,
  TABLE,
  tableMarkdown,
  tiersOf,
} from '../scripts/lib/check-plan.mjs'
import { afterLand, beforeLand, git } from '../scripts/land.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8')

/** The sessions a check-mo run would open, from its dry run: "size tier" per line, in order. */
function dry(...args: string[]) {
  const r = spawnSync(process.execPath, ['scripts/check-mo.mjs', ...args], { cwd: ROOT, env: { ...process.env, MB_DRY: '1', MB_LOCK_HELD: '' }, encoding: 'utf8', timeout: 30000 })
  const sessions = [...r.stdout.matchAll(/^dry: (\S+) (\S+)$/gm)].map((m) => `${m[1]} ${m[2]}`)
  const rows = Object.fromEntries([...r.stdout.matchAll(/^ {2}land rows (\S+) (\S+): (.*)$/gm)].map((m) => [`${m[1]} ${m[2]}`, m[3] === 'none' ? [] : m[3]!.split(' ')]))
  const launches = [...r.stdout.matchAll(/^dry launch: (\S+)$/gm)].map((m) => m[1])
  return { sessions: [...new Set(sessions)], launches, rows, out: r.stdout, status: r.status }
}
const tiersIn = (sessions: string[]) => [...new Set(sessions.map((x) => x.split(' ')[1]))].sort()

describe('tier defaults: full and still, Lite only by name', () => {
  it('tiersOf takes a comma list and falls back to full,still', () => {
    expect(ROUND_TIERS).toEqual(['full', 'still'])
    expect(ALL_TIERS).toEqual(['full', 'lite', 'still'])
    expect(tiersOf(undefined)).toEqual(['full', 'still'])
    expect(tiersOf('')).toEqual(['full', 'still'])
    expect(tiersOf('lite')).toEqual(['lite'])
    expect(tiersOf('full,lite,still')).toEqual(['full', 'lite', 'still'])
    expect(() => tiersOf('full,fast')).toThrow(/fast/)
  })

  it('no MO check script writes the three tiers out as a default', () => {
    for (const f of ['scripts/check-mo.mjs', 'scripts/check-mo-guided.mjs']) {
      const src = read(f)
      expect(src, f).not.toMatch(/\[\s*'full',\s*'lite',\s*'still'\s*\]/)
      expect(src, f).not.toMatch(/args\[1\] \? args\[1\]\.split\(','\)/)
    }
  })

  // each mode with no tier passed, in its dry run
  const cases: [string[], string[]][] = [
    [['desktop'], ['full', 'still']],
    [['phone'], ['full', 'still']],
    [['guided'], ['full', 'still']],
    [['motion'], ['full', 'still']],
    [['land'], ['full', 'still']],
    [['found'], ['full', 'still']],
    [['found-motion'], ['full', 'still']],
    [['found-items'], ['full', 'still']],
    [['map'], ['full', 'still']],
    [['shots'], ['full', 'still']],
    [['3d', 'desktop'], ['full', 'still']],
    [['3d', 'phone'], ['full', 'still']],
    [['terms', 'desktop'], ['full', 'still']],
    [['terms', 'phone'], ['full', 'still']],
  ]
  for (const [args, want] of cases)
    it(`check-mo ${args.join(' ')} runs ${want.join(' and ')} by default`, () => {
      const d = dry(...args)
      expect(d.sessions.length, d.out.slice(-2000)).toBeGreaterThan(0)
      expect(tiersIn(d.sessions)).toEqual(want)
    })

  it('the default sizes stay as they were', () => {
    expect(dry('desktop').sessions).toEqual(['1360x840 full', '1360x840 still'])
    expect(dry('phone').sessions.filter((x) => x.endsWith('full')).map((x) => x.split(' ')[0])).toEqual(['390x664', '390x763', '390x844', '375x667', '375x548', '320x568', '844x340'])
    // P-SHOTS: the shot guard at the two builder sizes
    expect(dry('shots').sessions).toEqual(['1360x840 full', '1360x840 still', '390x664 full', '390x664 still'])
    const map = dry('map').sessions
    expect(map).toHaveLength(16)
    // the board's guided: full and still at the two builder sizes, full elsewhere; then the panel's guided in full
    const g = dry('guided').sessions
    expect(g).toContain('390x844 full')
    expect(g).not.toContain('390x844 still')
    expect(g).toContain('390x664 still')
    expect(dry('found').sessions).toEqual(['1360x840 full', '1360x840 still', '390x664 full', '390x664 still', '375x548 full'])
  })

  it('Lite still runs when it is named', () => {
    expect(tiersIn(dry('motion', '390x664', 'lite').sessions)).toEqual(['lite'])
    expect(tiersIn(dry('map', '390x664', 'full,lite,still').sessions)).toEqual(['full', 'lite', 'still'])
    expect(tiersIn(dry('3d', 'desktop', 'lite').sessions)).toEqual(['lite'])
    expect(tiersIn(dry('lite').sessions)).toEqual(['lite'])
    expect(tiersIn(dry('desktop', '1360x840', 'lite').sessions)).toEqual(['lite'])
    expect(tiersIn(dry('found-motion', '1360x840', 'lite').sessions)).toEqual(['lite'])
  })

  it('a named size list runs the extras head-fit rows at their own sizes too', () => {
    // headFit ran only with no size named, so a builder naming 844x340 lost it
    const d = dry('extras', '844x340')
    expect(d.sessions).toEqual(['844x340 full'])
    expect(d.launches).toEqual(['844x340', '844x340'])
    expect(dry('extras', '390x664').launches).toEqual(['390x664'])
  })

  it('a flag check-mo does not know stops the run with its usage', () => {
    const d = dry('map', '390x664', 'full', '--every-tier')
    expect(d.status).toBe(2)
    expect(d.sessions).toEqual([])
  })
})

describe("land: layout rows in Still, film rows in Full (audit section 4.4)", () => {
  it('every row has a class, and the classes are the audit\'s', () => {
    for (const id of ['item2', 'item1', 'item4', 'item5', 'W5', 'H8']) expect(LAND_ROWS[id], id).toBe('film')
    for (const id of ['item3', 'item6', 'item9', 'item8']) expect(LAND_ROWS[id], id).toBe('layout')
    for (const id of ['item7', 'M1', 'handoff']) expect(LAND_ROWS[id], id).toBe('flow')
  })

  it('the row ids in check-mo-guided.mjs and the table are the same', () => {
    const src = read('scripts/check-mo-guided.mjs')
    const used = new Set([...src.matchAll(/\bon\('([A-Za-z0-9]+)'\)/g)].map((m) => m[1]))
    expect([...used].sort()).toEqual(Object.keys(LAND_ROWS).sort())
  })

  it('full,still: each row runs once per size, in its own tier', () => {
    const t = ['full', 'still']
    expect(landRowsFor('still', t)).toEqual(['item3', 'item8', 'item9', 'item6'])
    expect(landRowsFor('full', t)).toEqual(['item2', 'item4', 'item5', 'item1', 'W5', 'H8', 'item7', 'M1', 'handoff'])
    for (const id of Object.keys(LAND_ROWS)) expect(t.filter((x) => landRowRuns(id, x, t)), id).toHaveLength(1)
  })

  it('a run without a row\'s own tier runs that row in its first tier, so no row is dropped', () => {
    expect(landRowsFor('full', ['full'])).toEqual(Object.keys(LAND_ROWS))
    expect(landRowsFor('still', ['still'])).toEqual(Object.keys(LAND_ROWS))
    expect(landRowsFor('lite', ['lite'])).toEqual(Object.keys(LAND_ROWS))
    expect(landRowsFor('lite', ['full', 'lite', 'still'])).toEqual([])
  })

  it('--every-tier runs every row in every tier (the release matrix)', () => {
    for (const t of ALL_TIERS) expect(landRowsFor(t, ALL_TIERS, true)).toEqual(Object.keys(LAND_ROWS))
  })

  it('the dry run prints the split per session', () => {
    const d = dry('land', '390x664')
    expect(d.rows['390x664 still']).toEqual(['item3', 'item8', 'item9', 'item6'])
    expect(d.rows['390x664 full']).toContain('item2')
    expect(d.rows['390x664 full']).not.toContain('item3')
    const all = dry('land', '390x664', 'full,lite,still', '--every-tier')
    expect(all.rows['390x664 lite']).toEqual(Object.keys(LAND_ROWS))
    expect(dry('land', '390x664', 'full,still', '--every-row').status).toBe(2)
  })
})

// ------------------------------------------------------------------------------------------------
const cmds = (p: { browser: string[] }) => p.browser
const mo = (mode: string, rest: string) => `node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs ${mode} ${rest}`.trim()
const B = '1360x840,390x664'
const L5 = '1360x840,390x664,375x548,320x568,844x340'
const moModes = CHECK_MO_MODES.filter((m: string) => !TABLE.modes[m]?.planned)

describe('pnpm check:changed: the path table', () => {
  it('reads every check-mo mode from the script, and the table names each one', () => {
    const src = read('scripts/check-mo.mjs')
    const listed = /\['guided', 'motion'[^\]]*\]/.exec(src)![0]
    for (const m of [...listed.matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1])) expect(CHECK_MO_MODES).toContain(m)
    for (const m of ['desktop', 'phone', 'terms', '3d']) expect(CHECK_MO_MODES).toContain(m)
    const named = new Set<string>(TABLE.rows.flatMap((r: { modes: string[] | 'all'; release?: string[]; extra?: { mode: string }[] }) => [...(r.modes === 'all' ? [] : r.modes), ...(r.release ?? []), ...(r.extra ?? []).map((e) => e.mode)]))
    for (const m of CHECK_MO_MODES) expect(named.has(m), `check-mo mode "${m}" has no row in scripts/lib/check-table.json`).toBe(true)
    for (const m of named) expect(TABLE.modes[m], `the table names mode "${m}", which TABLE.modes does not list`).toBeTruthy()
  })

  it('every folder and file under src/modules/mo/ has a row', () => {
    const walk = (d: string): string[] => readdirSync(join(ROOT, d)).flatMap((n) => (statSync(join(ROOT, d, n)).isDirectory() ? [`${d}/${n}/`, ...walk(`${d}/${n}`)] : [`${d}/${n}`]))
    const all = walk('src/modules/mo')
    expect(all.length).toBeGreaterThan(40)
    for (const p of all) expect(rowsFor(p).length, `${p} has no row in scripts/lib/check-table.json`).toBeGreaterThan(0)
    // a new part folder fails until its row is written
    expect(rowsFor('src/modules/mo/newpart/part.ts')).toEqual([])
    expect(rowsFor('src/modules/mo/practice/part.ts').map((r: { id: string }) => r.id)).toEqual(['practice'])
  })

  it("each section marker of check-mo.mjs is on exactly one line, in order", () => {
    const lines = read('scripts/check-mo.mjs').split('\n')
    let last = -1
    for (const s of TABLE.sections['scripts/check-mo.mjs']) {
      const at = lines.flatMap((l, i) => (new RegExp(s.from).test(l) ? [i] : []))
      expect(at, s.from).toHaveLength(1)
      expect(at[0]!).toBeGreaterThan(last)
      last = at[0]!
    }
  })

  it('the tall-phone pitch row is only in the guided board section', () => {
    const text = read('scripts/check-mo.mjs')
    const n = text.split('\n').findIndex((l) => /geo\.ih >= 763/.test(l)) + 1
    expect(sectionModes('scripts/check-mo.mjs', text, [n])).toEqual(['guided'])
    expect(Object.entries(TABLE.modes).filter(([, v]) => (v as { tallPitch?: boolean }).tallPitch).map(([k]) => k)).toEqual(['guided'])
  })

  it('docs/platform/verify.md shows the table as the script renders it', () => {
    const doc = read('docs/platform/verify.md')
    const m = /<!-- check-table:start[^>]*-->\n([\s\S]*?)<!-- check-table:end -->/.exec(doc)
    expect(m, 'verify.md has no check-table section; run pnpm check:changed --write-docs').toBeTruthy()
    expect(m![1]).toBe(tableMarkdown())
  })
})

describe('pnpm check:changed: round end', () => {
  it('a words-only change: the sweeps and terms at 390x664', () => {
    const p = planChanged({ paths: ['src/modules/mo/words.ts'] })
    expect(cmds(p)).toEqual([mo('terms', '390x664 full,still')])
    // P-SHOTS: the aria sweep reads the words on every screen too
    expect(p.vitest).toEqual(['pnpm exec vitest run mo-words mo-termcards mo-aria'])
    // terms leaves out 844x340: its phone rows read the portrait sheet (TABLE.modes.terms)
    expect(p.last).toEqual([mo('terms', '320x568 full')])
    expect(p.checks).toEqual([])
    expect(p.verify).toEqual(['CI=true pnpm verify'])
  })

  // P-SHOTS: the parts that play shots (diagram, panel, foundations, map) also run the shot guard
  it('a foundations change: found, found-motion, found-items and shots at both sizes in full,still', () => {
    const p = planChanged({ paths: ['src/modules/mo/foundations/l0.ts'] })
    expect(cmds(p)).toEqual([mo('found', `${B} full,still`), mo('found-motion', `${B} full,still`), mo('found-items', `${B} full,still`), mo('shots', `${B} full,still`)])
    expect(p.last).toEqual([mo('found', '320x568,844x340 full'), mo('found-motion', '320x568,844x340 full'), mo('found-items', '320x568,844x340 full'), mo('shots', '320x568,844x340 full')])
  })

  it('a kit change: every MO mode at both sizes, the Lewis suites, ghost and the snapshot diff', () => {
    const p = planChanged({ paths: ['src/kit/painter.ts'] })
    for (const m of moModes) expect(cmds(p).some((c: string) => c.startsWith(mo(m, ''))), m).toBe(true)
    expect(cmds(p)).toContain(mo('guided', `${B} full,still`))
    expect(cmds(p)).toContain(mo('extras', B))
    expect(cmds(p)).toContain(mo('desktop', '1360x840 full,still'))
    expect(cmds(p)).toContain(mo('3d', 'desktop full,still'))
    expect(cmds(p)).toContain(mo('3d', 'phone full,still'))
    expect(p.checks).toContain('node scripts/lib/browser.mjs --locked node scripts/check-browser.mjs phone terms')
    expect(p.checks.some((c: string) => c.includes('check-ghost.mjs take'))).toBe(true)
    expect(p.checks.some((c: string) => c.includes('snap-dom.mjs diff'))).toBe(true)
    expect(p.checks.some((c: string) => c.includes('shell'))).toBe(false)
    // the last round is Full: the still and lite modes stay out of it
    expect(p.last.some((c: string) => / (still|lite) /.test(c))).toBe(false)
    expect(p.last).toContain(mo('extras', '320x568,844x340'))
  })

  it('a words file and a kit file together: terms at both sizes, the words row does not narrow it', () => {
    const p = planChanged({ paths: ['src/modules/mo/words.ts', 'src/kit/painter.ts'] })
    expect(cmds(p)).toContain(mo('terms', `${B} full,still`))
    expect(cmds(p)).not.toContain(mo('terms', '390x664 full,still'))
  })

  it('a map change: map and shots at both sizes and guided at 390x664 Full', () => {
    const p = planChanged({ paths: ['src/modules/mo/map/model.ts'] })
    expect(cmds(p)).toEqual([mo('map', `${B} full,still`), mo('shots', `${B} full,still`), mo('guided', '390x664 full')])
  })

  it('a shared file: every MO mode at 390x664 Full, plus desktop and phone', () => {
    const p = planChanged({ paths: ['src/modules/mo/actions.ts'] })
    expect(cmds(p)).toContain(mo('desktop', '1360x840 full,still'))
    expect(cmds(p)).toContain(mo('phone', '390x664,390x763,390x844,375x667,375x548,320x568,844x340 full,still'))
    expect(cmds(p)).toContain(mo('land', '390x664 full'))
    expect(cmds(p)).toContain(mo('still', '390x664'))
  })

  it('a doc under src/modules/mo/ runs no browser check', () => {
    const p = planChanged({ paths: ['src/modules/mo/foundations/AGENTS.md'] })
    expect(cmds(p)).toEqual([])
    expect(p.files[0]!.rows).toEqual(['docs'])
  })

  it('a path with no row is named, never dropped in silence', () => {
    const p = planChanged({ paths: ['scripts/lib/lock.mjs'] })
    expect(p.files[0]!.rows).toEqual([])
    expect(renderPlan(p)).toMatch(/scripts\/lib\/lock\.mjs.*no row/)
  })

  it('check-mo.mjs: the modes of the sections that changed, plus a red run on the old build', () => {
    const text = read('scripts/check-mo.mjs')
    const at = (re: RegExp) => text.split('\n').findIndex((l) => re.test(l)) + 1
    const map = planChanged({ paths: ['scripts/check-mo.mjs'], lines: { 'scripts/check-mo.mjs': [at(/^async function\* mapCheck/) + 2] }, text: () => text })
    expect(cmds(map)).toEqual([mo('map', `${B} full,still`)])
    expect(renderPlan(map)).toMatch(/red run/)
    const every = (p: { browser: string[] }) => moModes.every((m: string) => cmds(p).some((c: string) => c.startsWith(`${mo(m, '')} `)))
    expect(every(map)).toBe(false)
    expect(every(planChanged({ paths: ['scripts/check-mo.mjs'], lines: { 'scripts/check-mo.mjs': [30] }, text: () => text }))).toBe(true)
    expect(every(planChanged({ paths: ['scripts/check-mo.mjs'], text: () => text }))).toBe(true)
  })

  it('the practice row prints a note until its mode exists', () => {
    const p = planChanged({ paths: ['src/modules/mo/practice/part.ts'] })
    expect(cmds(p)).toEqual([])
    expect(renderPlan(p)).toMatch(/P-PRACTICE/)
  })
})

describe('pnpm check:changed --landing', () => {
  it('a foundations change: its modes at 5 sizes, every other mode at 390x664 Full, the demo', () => {
    const p = planChanged({ paths: ['src/modules/mo/foundations/l0.ts'], landing: true })
    expect(cmds(p).slice(0, 3)).toEqual([mo('found', `${L5} full,still`), mo('found-motion', `${L5} full,still`), mo('found-items', `${L5} full,still`)])
    expect(cmds(p)).toContain(mo('guided', '390x664 full'))
    expect(cmds(p)).toContain(mo('map', '390x664 full'))
    expect(cmds(p)).toContain(mo('desktop', '1360x840 full'))
    expect(cmds(p)).not.toContain(mo('found', '390x664 full'))
    expect(cmds(p).filter((c: string) => c.includes(' guided '))).toEqual([mo('guided', '390x664 full')])
    expect(p.checks).toEqual(['node scripts/lib/browser.mjs --locked node scripts/check-mo-demo.mjs 390x664 full'])
    expect(p.last).toEqual([])
  })

  it('a words-only change: terms at 5 sizes, no demo, no Lewis suites', () => {
    const p = planChanged({ paths: ['src/modules/mo/words-steps.ts'], landing: true })
    expect(cmds(p)[0]).toBe(mo('terms', '1360x840,390x664,375x548,320x568 full,still'))
    expect(p.checks).toEqual([])
  })

  it('a guided board change adds 390x844 Full for the tall-phone pitch row', () => {
    const p = planChanged({ paths: ['src/modules/mo/diagram/layout.ts'], landing: true })
    expect(cmds(p)).toContain(mo('guided', `${L5} full,still`))
    expect(cmds(p)).toContain(mo('guided', '390x844 full'))
    expect(cmds(p).filter((c: string) => c.includes('390x844'))).toEqual([mo('guided', '390x844 full')])
  })

  it('a kit change: every mode at 5 sizes, the Lewis suites and ghost; no demo', () => {
    const p = planChanged({ paths: ['src/theme/tokens.ts'], landing: true })
    expect(cmds(p)).toContain(mo('map', `${L5} full,still`))
    expect(cmds(p)).toContain(mo('phone', '390x664,375x548,320x568,844x340 full,still'))
    expect(p.checks.some((c: string) => c.includes('check-shapes.mjs desktop'))).toBe(true)
    expect(p.checks.some((c: string) => c.includes('check-ghost.mjs'))).toBe(true)
    expect(p.checks.some((c: string) => c.includes('check-mo-demo'))).toBe(false)
  })

  it('a Lewis-only change: no MO mode beyond the one pass, the Lewis suites and ghost', () => {
    const p = planChanged({ paths: ['src/modules/lewis/panel.ts'], landing: true })
    expect(cmds(p).every((c: string) => / 390x664 full$| 1360x840 full$| (desktop|phone) full$| 390x664$/.test(c))).toBe(true)
    expect(p.checks.some((c: string) => c.includes('check-ghost.mjs'))).toBe(true)
  })
})

describe('pnpm check:changed --release', () => {
  it('all 8 sizes in 3 tiers, demo at 3 settings, every Lewis suite, ghost, snap-dom, orb, shell, timing 3x solo', () => {
    const p = planRelease()
    const S8 = '1360x840,390x664,390x763,390x844,375x667,375x548,320x568,844x340'
    expect(cmds(p)).toContain(mo('land', `${S8} full,lite,still --every-tier`))
    expect(cmds(p)).toContain(mo('map', `${S8} full,lite,still`))
    expect(cmds(p)).toContain(mo('extras', S8))
    expect(cmds(p)).toContain(mo('lite', S8))
    expect(cmds(p)).toContain(mo('3d', 'desktop full,lite,still'))
    expect(cmds(p)).toContain(mo('desktop', '1360x840 full,lite,still'))
    for (const m of moModes) expect(cmds(p).some((c: string) => c.startsWith(mo(m, ''))), m).toBe(true)
    expect(p.checks).toContain('node scripts/lib/browser.mjs --locked node scripts/check-mo-demo.mjs')
    expect(p.checks).toContain('node scripts/lib/browser.mjs --locked node scripts/check-browser.mjs desktop shell')
    expect(p.checks.some((c: string) => c.includes('check-orb.mjs'))).toBe(true)
    expect(p.checks.some((c: string) => c.includes('snap-dom.mjs diff'))).toBe(true)
    expect(p.checks.some((c: string) => c.includes('check-ghost.mjs take'))).toBe(true)
    for (const m of ['motion', 'found-motion', 'map', 'land']) expect(p.timing).toContain(`for i in 1 2 3; do node scripts/lib/browser.mjs --locked --solo node scripts/check-mo.mjs ${m}; done`)
    expect(p.timing).toContain('for i in 1 2 3; do node scripts/lib/browser.mjs --locked --solo node scripts/check-mo.mjs 3d desktop; done')
  })
})

// ------------------------------------------------------------------------------------------------
describe('scripts/land.mjs against made-up repos', () => {
  let dir = ''
  const g = (...a: string[]) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { cwd: dir, encoding: 'utf8' })
  const put = (f: string, s: string) => writeFileSync(join(dir, f), s)
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'mb-land-'))
    g('init', '-q', '-b', 'lead')
    put('a.txt', 'one\ntwo\nthree\n')
    put('b.txt', 'b\n')
    g('add', '.')
    g('commit', '-qm', 'base')
    g('branch', 'feat')
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('stops on a conflict and lists the files', () => {
    put('a.txt', 'one\nLEAD\nthree\n')
    g('commit', '-qam', 'lead moves')
    g('switch', '-q', 'feat')
    put('a.txt', 'one\nFEAT\nthree\n')
    g('commit', '-qam', 'feat')
    g('switch', '-q', 'lead')
    const r = beforeLand(dir, 'feat', 'HEAD')
    expect(r.clean).toBe(false)
    expect(r.conflicts).toEqual(['a.txt'])
  })

  it('a clean merge says whether the squash lands the branch tree as it is', () => {
    g('switch', '-q', 'feat')
    put('b.txt', 'b2\n')
    g('commit', '-qam', 'feat')
    g('switch', '-q', 'lead')
    const same = beforeLand(dir, 'feat', 'HEAD')
    expect(same.clean).toBe(true)
    expect(same.sameAsBranch).toBe(true)
    put('a.txt', 'one\ntwo\nthree\nfour\n')
    g('commit', '-qam', 'lead moves')
    const moved = beforeLand(dir, 'feat', 'HEAD')
    expect(moved.clean).toBe(true)
    expect(moved.sameAsBranch).toBe(false)
    expect(moved.differs).toEqual(['a.txt'])
  })

  it('after the squash: equal trees need no post-land verify; different trees list the files', () => {
    g('switch', '-q', 'feat')
    put('b.txt', 'b2\n')
    g('commit', '-qam', 'feat')
    g('switch', '-q', 'lead')
    g('merge', '-q', '--squash', 'feat')
    g('commit', '-qm', 'land feat')
    const eq = afterLand(dir, 'feat')
    expect(eq.same).toBe(true)
    put('a.txt', 'changed on lead\n')
    g('commit', '-qam', 'lead after')
    const ne = afterLand(dir, 'feat')
    expect(ne.same).toBe(false)
    expect(ne.differs).toEqual(['a.txt'])
  })

  it('never runs a git command that writes history', () => {
    for (const sub of ['commit', 'reset', 'tag', 'merge', 'rebase', 'checkout', 'stash', 'push', 'update-ref', 'cherry-pick']) expect(() => git(dir, [sub]), sub).toThrow(/land\.mjs runs no/)
    expect(() => git(dir, ['-c', 'x=y', 'commit'])).toThrow()
  })
})
