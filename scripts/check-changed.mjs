// `pnpm check:changed`: the exact check commands for what this branch changed (P-CHECKS; FINISH-BRIEF "Checks and
// gates", CHECK-AUDIT-2026-11-30 section 6). It reads the changed paths from git, matches them against the path table
// in scripts/lib/check-table.json, and prints the commands. It runs none of them.
//
//   pnpm check:changed [base]               round end: verify, the touched modes at 1360x840 and 390x664 in full,still,
//                                           and the last round's 844x340 and 320x568 in Full (base: lead/mo-hooks)
//   pnpm check:changed [base] --landing     the lead's landing set (audit Tier 2)
//   pnpm check:changed --release            the final matrix (audit Tier 3); it reads no diff
//   pnpm check:changed --files <a,b,...>    the same for these paths instead of the diff (round end, or with --landing)
//   pnpm check:changed --write-docs         writes the table into docs/platform/verify.md
//
// The paths: `git diff --name-only <base>...HEAD`, plus what is not committed yet (changed or new files), so a round
// end before the commit sees its own work. A check script's changed lines pick its sections' modes.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { planChanged, planRelease, renderPlan, TABLE, tableMarkdown } from './lib/check-plan.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const argv = process.argv.slice(2)
const flag = (name) => {
  const i = argv.indexOf(name)
  if (i < 0) return null
  argv.splice(i, 1)
  return true
}
const value = (name) => {
  const i = argv.indexOf(name)
  if (i < 0) return null
  const v = argv[i + 1]
  argv.splice(i, 2)
  return v ?? ''
}
const landing = flag('--landing')
const release = flag('--release')
const writeDocs = flag('--write-docs')
const files = value('--files')
const unknown = argv.filter((a) => a.startsWith('--'))
if (unknown.length || argv.length > 1 || files === '') {
  console.error('usage: pnpm check:changed [base] [--landing] | --release | --files <a,b,...> [--landing] | --write-docs')
  process.exit(2)
}

const VERIFY = join(ROOT, 'docs/platform/verify.md')
const START = '<!-- check-table:start (pnpm check:changed --write-docs writes this table from scripts/lib/check-table.json) -->'
const END = '<!-- check-table:end -->'
if (writeDocs) {
  const doc = readFileSync(VERIFY, 'utf8')
  const a = doc.indexOf(START)
  const b = doc.indexOf(END)
  if (a < 0 || b < a) {
    console.error(`docs/platform/verify.md has no check-table markers. Put these two lines where the table goes:\n${START}\n${END}`)
    process.exit(1)
  }
  writeFileSync(VERIFY, `${doc.slice(0, a + START.length)}\n${tableMarkdown()}${doc.slice(b)}`)
  console.log('docs/platform/verify.md: the check table is written')
  process.exit(0)
}

if (release) {
  console.log(renderPlan(planRelease()))
  process.exit(0)
}

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' })
const base = argv[0] ?? TABLE.base
let paths
const lines = {}
let source
if (files) {
  paths = files.split(',').filter(Boolean)
  source = `--files (${paths.length})`
} else {
  let mb
  try {
    mb = git('merge-base', base, 'HEAD').trim()
  } catch {
    console.error(`check:changed: cannot find where HEAD left ${base}. Name the base branch: pnpm check:changed <base>`)
    process.exit(1)
  }
  const names = (s) => s.split('\n').filter(Boolean)
  const committed = names(git('diff', '--name-only', `${base}...HEAD`))
  // the work tree against the merge base: committed and not yet committed, in one list
  const tracked = names(git('diff', '--name-only', mb))
  const untracked = names(git('ls-files', '--others', '--exclude-standard'))
  paths = [...new Set([...committed, ...tracked, ...untracked])].sort()
  const notCommitted = paths.filter((p) => !committed.includes(p)).length
  source = `${base}...HEAD${notCommitted ? `, plus ${notCommitted} not committed` : ''}`
  // a check script's changed lines in the work tree (a new file: all of it)
  for (const p of paths.filter((x) => TABLE.sections[x] && !untracked.includes(x))) {
    lines[p] = []
    for (const m of git('diff', '-U0', mb, '--', p).matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
      const from = Number(m[1])
      const n = m[2] === undefined ? 1 : Number(m[2])
      if (n === 0) lines[p].push(Math.max(from, 1))
      for (let i = 0; i < n; i++) lines[p].push(from + i)
    }
  }
}
const plan = planChanged({ paths, lines, landing: !!landing, base })
console.log(`check:changed (${source})`)
console.log(renderPlan(plan))
