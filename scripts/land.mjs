// The landing helper for the lead (P-CHECKS; CHECK-AUDIT-2026-11-30 section 6, Tier 2, and section 9 item 3). It reads
// git and prints; it never commits, merges, tags or resets (`git()` refuses every git command outside READ_ONLY).
//
//   node scripts/land.mjs <branch> [--into <ref>]   before the squash: git merge-tree --write-tree --name-only <ref>
//                                                    <branch>. A conflict stops it (exit 1) with the files. Clean: it
//                                                    says whether the squash lands the branch's tree as it is, and
//                                                    prints the commands for the lead to run.
//   node scripts/land.mjs <branch> --after           after the squash: HEAD^{tree} against <branch>^{tree}. Equal: no
//                                                    post-land verify (the branch's verify holds for the same bytes).
//                                                    Different: the files, then verify and the affected modes at
//                                                    390x664 Full.
// <ref> is HEAD unless named: run it in the lead's checkout. tests/check-plan.test.ts runs it on made-up repos.
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { planChanged, renderPlan } from './lib/check-plan.mjs'

/** The only git commands this script runs: none of them writes a ref, the index or the work tree. */
export const READ_ONLY = ['merge-tree', 'rev-parse', 'diff', 'merge-base', 'symbolic-ref']

/** Runs a read-only git command in `cwd` and returns its output; throws on any other command or on a failure. */
export function git(cwd, args, { allow = [0] } = {}) {
  if (!READ_ONLY.includes(args[0])) throw new Error(`land.mjs runs no "git ${args[0]}": it only reads (${READ_ONLY.join(', ')}); the lead runs the history commands it prints`)
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (!allow.includes(r.status ?? -1)) throw new Error(`git ${args.join(' ')} failed (${r.status}): ${(r.stderr || r.stdout).trim().split('\n')[0]}`)
  return { out: r.stdout, status: r.status }
}
const tree = (cwd, ref) => git(cwd, ['rev-parse', `${ref}^{tree}`]).out.trim()
const diffNames = (cwd, a, b) => git(cwd, ['diff', '--name-only', a, b]).out.split('\n').filter(Boolean)

/** Before the squash: whether <branch> merges into <into> cleanly, the merged tree, and whether it is the branch's. */
export function beforeLand(cwd, branch, into = 'HEAD') {
  // exit 0: clean; 1: conflicts. The first line is the merged tree; with --name-only the conflicted files follow,
  // then a blank line and git's messages.
  const r = git(cwd, ['merge-tree', '--write-tree', '--name-only', into, branch], { allow: [0, 1] })
  const [first = '', ...rest] = r.out.split('\n')
  const conflicts = []
  for (const l of rest) {
    if (!l) break
    conflicts.push(l)
  }
  if (r.status === 1) return { clean: false, conflicts: [...new Set(conflicts)], merged: first.trim() }
  const merged = first.trim()
  const branchTree = tree(cwd, branch)
  return { clean: true, conflicts: [], merged, branchTree, sameAsBranch: merged === branchTree, differs: merged === branchTree ? [] : diffNames(cwd, branch, merged) }
}

/** After the squash: HEAD's tree against the branch's. */
export function afterLand(cwd, branch, head = 'HEAD') {
  const a = tree(cwd, head)
  const b = tree(cwd, branch)
  return { same: a === b, head: a, branch: b, differs: a === b ? [] : diffNames(cwd, branch, head) }
}

function main(argv) {
  const cwd = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const after = argv.includes('--after')
  const i = argv.indexOf('--into')
  const into = i >= 0 ? argv[i + 1] : 'HEAD'
  const branch = argv.filter((a, n) => !a.startsWith('--') && !(i >= 0 && n === i + 1))[0]
  if (!branch || (i >= 0 && !into)) {
    console.error('usage: node scripts/land.mjs <branch> [--into <ref>]   or   node scripts/land.mjs <branch> --after')
    return 2
  }
  const short = (ref) => git(cwd, ['rev-parse', '--short', ref]).out.trim()
  if (after) {
    const r = afterLand(cwd, branch)
    console.log(`land --after: HEAD (${short('HEAD')}) against ${branch} (${short(branch)})`)
    if (r.same) {
      console.log(`  same tree ${r.head}: post-land verify not needed; the branch's verify and browser runs hold for these bytes.`)
      return 0
    }
    console.log(`  the trees differ (HEAD ${r.head}, ${branch} ${r.branch}) in ${r.differs.length} file(s):`)
    for (const f of r.differs) console.log(`    ${f}`)
    console.log('  post-land verify needed:')
    console.log(renderPlan(planChanged({ paths: r.differs, after: true })).replace(/^/gm, '    '))
    return 1
  }
  console.log(`land: ${branch} (${short(branch)}) into ${into} (${short(into)})`)
  const r = beforeLand(cwd, branch, into)
  if (!r.clean) {
    console.log(`  CONFLICT: git merge-tree stops on ${r.conflicts.length} file(s):`)
    for (const f of r.conflicts) console.log(`    ${f}`)
    console.log(`  nothing to land: the branch merges ${into} in first (the builder returns "blocked: need merge").`)
    return 1
  }
  console.log(`  clean: merged tree ${r.merged}`)
  if (r.sameAsBranch) console.log(`  the merged tree is ${branch}'s tree: the squash lands the bytes the builder verified, and --after will say so.`)
  else {
    console.log(`  the merged tree differs from ${branch}'s in ${r.differs.length} file(s) (${into} moved since the branch left it):`)
    for (const f of r.differs) console.log(`    ${f}`)
  }
  console.log('  Commands for the lead (this script runs none of them):')
  console.log(`    git worktree add --detach <scratch>/land-snap ${branch}    # verify the tip on a detached snapshot with its own install`)
  console.log('    CI=true pnpm --dir <scratch>/land-snap verify')
  console.log(`    pnpm check:changed --landing ${into}    # from the snapshot: the landing browser set`)
  console.log(`    git merge --squash ${branch} && git commit    # in the lead checkout, with the package's message`)
  console.log(`    node scripts/land.mjs ${branch} --after`)
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exit(main(process.argv.slice(2)))
