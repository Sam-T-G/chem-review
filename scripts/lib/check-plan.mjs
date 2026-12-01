// The check plan (P-CHECKS; CHECK-AUDIT-2026-11-30 sections 6 and 9, accepted by the lead 2026-11-30):
//   - the MO checks' tiers: full and still unless named (`tiersOf`); Lite by name, and in the release matrix;
//   - `land`'s rows by class: layout rows in Still, film and flow rows in Full (`LAND_ROWS`, `landRowRuns`);
//   - the path-to-check table (`check-table.json`) and the commands it gives for a diff at round end, at landing and
//     for the release (`planChanged`, `planRelease`, `renderPlan`), and its rendering in docs/platform/verify.md.
// tests/check-plan.test.ts tests it. It reads scripts/check-mo.mjs as text and imports nothing from src/.
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
/** @type {any} */
export const TABLE = JSON.parse(readFileSync(join(ROOT, 'scripts/lib/check-table.json'), 'utf8'))

// ---------------------------------------------------------------------------------------------
// tiers

export const ALL_TIERS = ['full', 'lite', 'still']
export const ROUND_TIERS = [...TABLE.tiers.round]

/** A tier argument as a list: a comma list of full, lite and still, or full,still when none is passed. */
export function tiersOf(arg, fallback = ROUND_TIERS) {
  if (!arg) return [...fallback]
  const tiers = String(arg).split(',').filter(Boolean)
  const bad = tiers.filter((t) => !ALL_TIERS.includes(t))
  if (bad.length) throw new Error(`unknown tier "${bad.join(', ')}": name full, lite or still, as a comma list such as full,still`)
  return tiers
}

/** `land`'s rows (scripts/check-mo-guided.mjs, `on('<id>')`) and their class (audit section 4.4): a layout row asks
 *  whether a line or tray fits and stays in view, a film row what a shot shows and when, a flow row where a press
 *  leads. M2 and B1 are rows of item 6's block. */
/** @type {Record<string, 'layout' | 'film' | 'flow'>} */
export const LAND_ROWS = {
  item2: 'film',
  item3: 'layout',
  item4: 'film',
  item5: 'film',
  item1: 'film',
  W5: 'film',
  H8: 'film',
  item8: 'layout',
  item9: 'layout',
  item6: 'layout',
  item7: 'flow',
  M1: 'flow',
  handoff: 'flow',
}
/** The tier each class runs in: Still lands end frames at once, so a layout row needs only Still; a film needs Full. */
export const LAND_HOME = { layout: 'still', film: 'full', flow: 'full' }

/** Whether `land` runs a row in this tier of a run over `tiers`. Each row runs once per size: in its class's tier when
 *  the run has it, else in the run's first tier. With `every` (the release matrix) every row runs in every tier. */
export function landRowRuns(id, tier, tiers, every = false) {
  const cls = LAND_ROWS[id]
  if (!cls) throw new Error(`land has no row "${id}": add it to LAND_ROWS in scripts/lib/check-plan.mjs with its class`)
  if (every) return true
  const home = LAND_HOME[cls]
  return tiers.includes(home) ? tier === home : tier === tiers[0]
}
export const landRowsFor = (tier, tiers, every = false) => Object.keys(LAND_ROWS).filter((id) => landRowRuns(id, tier, tiers, every))

// ---------------------------------------------------------------------------------------------
// the table

const CHECK_MO = readFileSync(join(ROOT, 'scripts/check-mo.mjs'), 'utf8')
/** The modes check-mo.mjs answers to, read from its usage line and its mode list. */
/** @type {string[]} */
export const CHECK_MO_MODES = (() => {
  const usage = /usage: node scripts\/check-mo\.mjs ([a-z0-9|-]+)/.exec(CHECK_MO)?.[1].split('|') ?? []
  const list = [...(/\[('guided', 'motion'[^\]]*)\]\.includes\(mode\)/.exec(CHECK_MO)?.[1].matchAll(/'([a-z0-9-]+)'/g) ?? [])].map((m) => m[1])
  const all = new Set([...usage, ...list])
  // in the table's order, then any the table does not list (the completeness test fails on those)
  return [...Object.keys(TABLE.modes).filter((m) => all.has(m)), ...[...all].filter((m) => !TABLE.modes[m])]
})()
const MODE_ORDER = [...Object.keys(TABLE.modes), ...CHECK_MO_MODES.filter((m) => !TABLE.modes[m])]
const SIZE_ORDER = TABLE.sizes.all
const sizesNamed = (v) => (typeof v === 'string' ? TABLE.sizes[v] : v ?? null)

function matches(pattern, path) {
  if (pattern.includes('*')) {
    const re = new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '\0').replace(/\*/g, '[^/]*').replace(/\0/g, '(?:.*/)?')}$`)
    return re.test(path)
  }
  if (path.endsWith('/')) return pattern.startsWith(path) || path.startsWith(pattern)
  return pattern.endsWith('/') ? path.startsWith(pattern) : path === pattern
}

/** The table's rows for a path (a folder path ends in /: the rows that cover something in it). */
export function rowsFor(path) {
  const rows = TABLE.rows.filter((r) => r.paths.some((p) => matches(p, path)))
  const alone = rows.filter((r) => r.alone)
  return alone.length ? alone : rows
}

/** The check-mo modes a change at these lines of a check script runs (all its modes when `lines` is null). */
export function sectionModes(file, text, lines) {
  if (TABLE.scriptModes[file]) return [...TABLE.scriptModes[file]]
  const sections = TABLE.sections[file]
  if (!sections) return []
  if (!lines) return [...CHECK_MO_MODES]
  const rows = text.split('\n')
  const starts = sections.map((s) => ({ at: rows.findIndex((l) => new RegExp(s.from).test(l)) + 1, modes: s.modes })).filter((s) => s.at > 0)
  const out = new Set()
  for (const n of lines) {
    const sec = starts.filter((s) => s.at <= n).at(-1)
    for (const m of sec ? sec.modes : CHECK_MO_MODES) out.add(m)
  }
  return MODE_ORDER.filter((m) => out.has(m))
}

// ---------------------------------------------------------------------------------------------
// jobs: a mode at some sizes in some tiers, merged and printed as commands

const RUN = 'node scripts/lib/browser.mjs --locked node scripts/'

class Jobs {
  constructor() {
    this.map = new Map()
    this.notes = []
  }
  /** Adds a mode at sizes and tiers. A mode with fixed sizes (desktop, phone) keeps the ones it has; with none left it
   *  runs at its first size when `fallback`, else not at all. */
  add(mode, sizes, tiers, { fallback = false, flags = [], group = '', strictTier = false } = {}) {
    const spec = TABLE.modes[mode] ?? {}
    if (spec.planned) {
      const note = `${mode}: ${spec.planned}`
      if (!this.notes.includes(note)) this.notes.push(note)
      return
    }
    const domain = spec.sizes ? sizesNamed(spec.sizes) : SIZE_ORDER
    let at = sizes.filter((s) => domain.includes(s))
    if (!at.length) {
      if (!fallback) return
      at = [domain[0]]
    }
    // `strictTier`: a mode with a fixed tier (still, lite) is left out of a run of other tiers (the last round's Full)
    if (strictTier && spec.tier && !tiers.includes(spec.tier)) return
    const t = spec.tier ? [spec.tier] : ALL_TIERS.filter((x) => tiers.includes(x))
    const key = `${mode}|${t.join(',')}|${flags.join(' ')}|${group}`
    const job = this.map.get(key) ?? { mode, sizes: new Set(), tiers: t, flags }
    for (const s of at) job.sizes.add(s)
    this.map.set(key, job)
  }
  /** The jobs no other job of the same mode covers, as commands. */
  commands(cover = []) {
    const jobs = [...this.map.values()]
    const covers = (k, j) => k !== j && k.mode === j.mode && j.tiers.every((t) => k.tiers.includes(t)) && [...j.sizes].every((s) => k.sizes.has(s))
    const keep = jobs.filter((j) => !jobs.some((k) => covers(k, j) && !(covers(j, k) && jobs.indexOf(j) < jobs.indexOf(k))) && !cover.some((k) => covers(k, j)))
    return { jobs: keep, lines: keep.flatMap(jobLines) }
  }
}

function jobLines(j) {
  const spec = TABLE.modes[j.mode] ?? {}
  const sizes = SIZE_ORDER.filter((s) => j.sizes.has(s))
  const tiers = spec.tier ? '' : ` ${j.tiers.join(',')}`
  const flags = j.flags.length ? ` ${j.flags.join(' ')}` : ''
  if (spec.which) {
    const which = [...(sizes.includes('1360x840') ? ['desktop'] : []), ...(sizes.some((s) => s !== '1360x840') ? ['phone'] : [])]
    return which.map((w) => `${RUN}check-mo.mjs ${j.mode} ${w}${tiers}${flags}`)
  }
  return [`${RUN}check-mo.mjs ${j.mode} ${sizes.join(',')}${tiers}${flags}`]
}

// a check entry that starts with "node " needs no browser slot and is printed as it is
const checkLines = (names) => [...new Set(names)].flatMap((n) => TABLE.checks[n].map((c) => (c.startsWith('node ') ? c : `${RUN}${c}`)))
const modesOf = (row) => (row.modes === 'all' ? CHECK_MO_MODES : row.modes)
const byOrder = (modes) => MODE_ORDER.filter((m) => modes.includes(m))

/**
 * The checks for a set of changed paths.
 * @param {{ paths: string[], lines?: Record<string, number[]>, text?: (path: string) => string, landing?: boolean, after?: boolean, base?: string }} o
 *   `lines`: the changed line numbers of a check script (all of it when missing); `text`: reads a file of the tree.
 */
export function planChanged({ paths, lines = {}, text = (p) => readFileSync(join(ROOT, p), 'utf8'), landing = false, after = false, base = TABLE.base }) {
  const files = paths.map((path) => ({ path, rows: rowsFor(path).map((r) => r.id) }))
  const rows = TABLE.rows.filter((r) => files.some((f) => f.rows.includes(r.id)))
  const notes = []
  // the modes each row runs, with the check scripts' own modes by section
  const affected = new Set()
  // the round-end sizes of each mode: the union over its rows (a row's modeSizes or roundSizes, else both builder sizes)
  const roundAt = new Map()
  const addAt = (m, sizes) => roundAt.set(m, [...new Set([...(roundAt.get(m) ?? []), ...sizes])])
  for (const r of rows) for (const m of modesOf(r)) { affected.add(m); addAt(m, sizesNamed(r.modeSizes?.[m]) ?? r.roundSizes ?? TABLE.sizes.builder) }
  const scriptRows = rows.filter((r) => r.script)
  for (const f of files.filter((x) => x.rows.includes('check-mo'))) {
    const changed = lines[f.path] ?? null
    for (const m of sectionModes(f.path, TABLE.sections[f.path] ? text(f.path) : '', changed)) { affected.add(m); addAt(m, TABLE.sizes.builder) }
  }
  const modes = byOrder([...affected])
  const round = ROUND_TIERS
  const jobs = new Jobs()
  const last = new Jobs()
  const checks = []
  const vitest = [...new Set(rows.flatMap((r) => r.vitest ?? []))]

  if (after) {
    // after a landing whose tree differs from the branch's (audit Tier 2): the affected modes at 390x664 Full
    for (const m of modes) jobs.add(m, [TABLE.sizes.spot], ['full'], { fallback: true })
  } else if (!landing) {
    for (const m of modes) {
      jobs.add(m, roundAt.get(m), round)
      last.add(m, TABLE.sizes.lastRound, ['full'], { strictTier: true })
    }
    for (const r of rows) for (const e of r.extra ?? []) jobs.add(e.mode, e.sizes, e.tiers ?? round)
    for (const r of rows.filter((x) => x.everyMode)) for (const m of byOrder(CHECK_MO_MODES)) jobs.add(m, sizesNamed(r.everyMode.sizes), r.everyMode.tiers, { fallback: true })
    if (rows.some((r) => r.demoRound)) checks.push(`${RUN}check-mo-demo.mjs ${TABLE.sizes.builder.join(',')} full`)
  } else {
    for (const m of modes) jobs.add(m, TABLE.sizes.landing, round)
    for (const m of modes.filter((x) => TABLE.modes[x]?.tallPitch)) jobs.add(m, [TABLE.sizes.tall], ['full'], { group: 'tall' })
    for (const r of rows) for (const e of r.extra ?? []) jobs.add(e.mode, e.sizes, e.tiers ?? round)
    // every other MO mode once at 390x664 Full, to catch a package breaking another one's screens
    for (const m of byOrder(CHECK_MO_MODES).filter((x) => !modes.includes(x))) jobs.add(m, [TABLE.sizes.spot], ['full'], { fallback: true })
    if (rows.some((r) => r.demo || r.demoRound)) checks.push(`${RUN}check-mo-demo.mjs ${TABLE.sizes.spot} full`)
  }
  checks.push(...checkLines(rows.flatMap((r) => r.checks ?? [])))
  const browser = jobs.commands()
  const lastLines = landing || after ? [] : last.commands(browser.jobs).lines
  notes.push(...jobs.notes)
  for (const r of scriptRows)
    notes.push(`${r.label.replace(/`/g, '')} changed: a new or changed assert gets a red run on the old build first (git worktree add --detach <scratch>/old ${base}, build and serve it there, run the same command against it) and the run goes in your return`)
  for (const r of rows.filter((x) => x.note)) notes.push(`${r.id}: ${r.note}`)
  return { kind: after ? 'after' : landing ? 'landing' : 'round', base, files, verify: ['CI=true pnpm verify'], vitest: vitest.length ? [`pnpm exec vitest run ${vitest.join(' ')}`] : [], browser: browser.lines, last: lastLines, checks, timing: [], notes }
}

/** The final matrix, once before the MO card opens (audit Tier 3). */
export function planRelease() {
  const jobs = new Jobs()
  for (const m of byOrder(CHECK_MO_MODES)) {
    const flags = TABLE.modes[m]?.everyTier ? [TABLE.modes[m].everyTier] : []
    jobs.add(m, TABLE.sizes.all, TABLE.tiers.release, { flags })
  }
  const timing = byOrder(CHECK_MO_MODES)
    .filter((m) => TABLE.modes[m]?.timing)
    .flatMap((m) => (TABLE.modes[m].which ? [`${m} desktop`, `${m} phone`] : [m]))
    .map((m) => `for i in 1 2 3; do node scripts/lib/browser.mjs --locked --solo node scripts/check-mo.mjs ${m}; done`)
  const checks = [`${RUN}check-mo-demo.mjs`, ...checkLines(['lewis', 'shell', 'ghost', 'snap', 'orb'])]
  const notes = [
    'Verify on the exact commit to ship, and run everything against that build.',
    'check-mo-demo.mjs with no sizes plays its three settings: 1360x840 Full, 390x664 Full, 1360x840 Still, with its wrong moves.',
    "snap-dom's diff compares this build with main's build.",
    "check-browser shell's MO rows fail while the MO card is closed (BUILD-LOG L228); rewrite them before this run.",
    "Sam's phone look (D11) stays his.",
  ]
  return { kind: 'release', base: TABLE.base, files: [], verify: ['CI=true pnpm verify'], vitest: [], browser: jobs.commands().lines, last: [], checks, timing, notes: [...jobs.notes, ...notes] }
}

/** The plan as the lines check:changed prints. */
export function renderPlan(p) {
  const out = []
  const block = (title, lines) => {
    if (!lines.length) return
    out.push('', title)
    for (const l of lines) out.push(`  ${l}`)
  }
  if (p.kind !== 'release') {
    out.push(`${p.files.length} changed file(s), each with its rows in scripts/lib/check-table.json:`)
    for (const f of p.files) out.push(`  ${f.path}: ${f.rows.length ? f.rows.join(', ') : `no row in scripts/lib/check-table.json; verify covers it (add a row if a browser check should run)`}`)
  }
  const title = { after: 'After the landing (the trees differ)', round: 'Round end', landing: 'Landing (lead, from a detached snapshot and its own dist)', release: 'Release (once, before the MO card opens)' }[p.kind]
  block(`${title}:`, [...p.verify, ...p.vitest])
  if (p.browser.length || p.checks.length || p.timing.length)
    out.push('', 'Browser: build and serve dist on your port first, then export MB_URL=http://localhost:<port> (browser runs share 4 slots by default)')
  block('MO modes (land runs its layout rows in Still and its film rows in Full on its own):', p.browser)
  block('Your last round before hand-off, also:', p.last)
  block('Other browser checks:', p.checks)
  block('Timing rows, solo, three runs each:', p.timing)
  const timingNote = p.kind === 'round' && p.browser.length ? ['Timing rows are not judged at shared load; the lead runs them solo at landing.'] : []
  block('Notes:', [...p.notes, ...timingNote])
  return out.join('\n').replace(/^\n/, '')
}

// ---------------------------------------------------------------------------------------------
// the table as docs/platform/verify.md shows it

const CHECK_NAMES = { lewis: 'the Lewis suites at both sizes', shell: 'check-browser shell', ghost: 'check-ghost', snap: 'the snap-dom diff', orb: 'check-orb', demo: 'check-mo-demo' }

/** The table rows as markdown, between the check-table markers in docs/platform/verify.md. */
export function tableMarkdown() {
  const out = ['| Files touched | Round end: modes at 1360x840 and 390x664, Full and Still | Also |', '|---|---|---|']
  for (const r of TABLE.rows) {
    const modes = r.modesText ? r.modesText : r.modes === 'all' ? 'every MO mode' : r.modes.length ? r.modes.join(', ') + (r.roundSizes ? ` (at ${r.roundSizes.join(', ')} only)` : '') : 'none'
    const also = []
    for (const [m, v] of Object.entries(r.modeSizes ?? {})) also.push(`${m} at every ${v === 'phones' ? 'phone size' : v}`)
    for (const e of r.extra ?? []) also.push(`${e.mode} at ${e.sizes.join(', ')} ${(e.tiers ?? ROUND_TIERS).map((t) => t[0].toUpperCase() + t.slice(1)).join(' and ')} (${e.why})`)
    if (r.everyMode) also.push(`every MO mode at ${sizesNamed(r.everyMode.sizes).join(', ')} ${r.everyMode.tiers.map((t) => t[0].toUpperCase() + t.slice(1)).join(' and ')}`)
    if (r.release) also.push(`${r.release.join(', ')} in the release matrix`)
    if (r.vitest) also.push(`\`pnpm exec vitest run ${r.vitest.join(' ')}\``)
    for (const c of r.checks ?? []) also.push(CHECK_NAMES[c])
    if (r.demoRound) also.push('check-mo-demo at both sizes, Full')
    if (r.demo) also.push('check-mo-demo at landing')
    if (r.script) also.push('a red run on the old build')
    if (r.note) also.push(r.note)
    out.push(`| ${r.label} | ${modes} | ${also.join('; ') || 'nothing more'} |`)
  }
  return `${out.join('\n')}\n`
}
