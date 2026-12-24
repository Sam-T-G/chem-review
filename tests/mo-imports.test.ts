// The MO module's dependency direction (plan platform.md §6.1 "Dependency direction", §9.1 `mo-imports` row; review
// w4a minor 14): it reads every file under src/modules/mo/, builds the import graph and fails on a cycle or a
// wrong-way import. Type-only imports of plug.ts are allowed everywhere (the plug-in API, W4a fix round 1).
// Lead rulings, W4a review round 2 (plan/reviews/w4a.md "Round 2" R2-B1, R2-M1; plan/final/BUILD-LOG.md, 2026-11-27
// "W4a review r2"): foundations/ may import diagram/ (the F2 screens and the H3 pair view draw with it), and a
// type-only import of contract, actions, flow or words is allowed from any MO file (erased at build). Value imports
// keep the boundaries below.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, normalize, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '../src/modules/mo')
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]))
const SOURCES = files(ROOT).filter((f) => /\.(ts|tsx)$/.test(f))

type Edge = { to: string; typeOnly: boolean }
/** Each file's imports: module files as paths relative to src/modules/mo without the extension, others as
 *  'engine', 'kit', 'theme', 'three', 'react' or the package name. */
export function importsOf(file: string, src: string): Edge[] {
  const out: Edge[] = []
  for (const m of src.matchAll(/^import\s+(type\s+)?[^'"]*?from\s+'([^']+)'|^import\s+'([^']+)'/gm)) {
    const spec = m[2] ?? m[3]!
    const typeOnly = !!m[1]
    if (!spec.startsWith('.')) {
      out.push({ to: spec, typeOnly })
      continue
    }
    const abs = normalize(join(dirname(file), spec))
    const rel = relative(ROOT, abs)
    if (rel.startsWith('..')) {
      const top = relative(join(ROOT, '../..'), abs).split('/')
      out.push({ to: top[0] === 'chem' ? 'engine' : top[0]!, typeOnly })
    } else out.push({ to: rel.replace(/\.(tsx?|css)$/, ''), typeOnly })
  }
  return out
}

const graph = new Map(SOURCES.map((f) => [relative(ROOT, f).replace(/\.tsx?$/, ''), importsOf(f, readFileSync(f, 'utf8'))]))
const isModuleFile = (to: string) => graph.has(to) || to.endsWith('.css') || /^(ui|diagram|foundations|map|orbital3d|practice|free)\//.test(to)

/** Type-only imports any MO file may make (lead ruling R2-M1). */
const TYPE_ANYWHERE = ['contract', 'actions', 'flow', 'words', 'plug']

/** Whether one import edge keeps the direction: a run-time import by `allowed`, a type-only one also by TYPE_ANYWHERE. */
export function edgeOk(file: string, e: Edge): boolean {
  if (!isModuleFile(e.to)) return true
  // plug.ts holds types and one identity function and imports nothing at run time (its own test below)
  if (e.to === 'plug') return true
  if (e.typeOnly && (file === 'plug' || TYPE_ANYWHERE.includes(e.to))) return true
  return allowed(file, e.to)
}

/** Which module files a file may import at run time (type-only imports of plug.ts are always fine). */
function allowed(file: string, to: string): boolean {
  if (to === 'timing') return true
  if (file === 'MoModule') return true
  if (file.startsWith('ui/')) return true
  if (to.startsWith('ui/')) return false
  if (['contract', 'flow', 'timing'].includes(file)) return false
  if (file === 'saved') return ['contract', 'flow'].includes(to)
  if (file === 'store') return to === 'actions'
  if (file === 'actions') return ['flow', 'contract'].includes(to)
  if (file === 'words' || file.startsWith('words-')) return to === 'flow' || to.startsWith('words-')
  // M-MAP (lead 2026-11-28): terms.ts reads the probe's read-only status
  if (file === 'terms' && to === 'map/status') return true
  // M-PRACTICE (W5): terms.ts reads a practice screen's open parts (practice/status.ts, as map/status.ts)
  if (file === 'terms' && to === 'practice/status') return true
  if (['cue', 'coach', 'terms'].includes(file)) return to === 'flow' || to === 'plug'
  if (file === 'plug') return false
  // D-0055 (2026-12-24): art/ holds rendered images and their lists. Any part may read it, and it reads nothing of the module
  // (lead ruling 2026-12-24)
  if (file.startsWith('art/')) return false
  if (to.startsWith('art/')) return true
  // lead ruling R2-B1: foundations/ may import diagram/
  if (file.startsWith('foundations/') && to.startsWith('diagram/')) return true
  // ---- M-FREE (W5): free/ draws the pair view and the empty 1s picture (diagram/), names the elements and formulas
  // (coach.ts), links its key terms (terms.ts) and reads its words (words.ts), as practice/ does
  if (file.startsWith('free/')) return to.startsWith('free/') || to.startsWith('diagram/') || ['flow', 'contract', 'coach', 'words', 'terms'].includes(to)
  // ---- end M-FREE
  if (/^(diagram|foundations|map|orbital3d)\//.test(file)) return to === 'flow' || to.split('/')[0] === file.split('/')[0]
  // ---- M-PRACTICE (W5): practice/ draws the board's still pictures (diagram/), shows the catalog's coach cards (coach.ts)
  // and the key-term cards (terms.ts), and reads the saved-id prefixes and lesson titles (contract.ts, no imports)
  // M-RIGHT (lead 2026-11-30): practice plays the shared right-answer moment, foundations/right.ts
  if (file === 'practice/right' && to === 'foundations/right') return true
  if (file.startsWith('practice/')) return to.startsWith('practice/') || to.startsWith('diagram/') || ['flow', 'contract', 'coach', 'words', 'terms'].includes(to)
  // ---- end M-PRACTICE
  return false
}

describe('src/modules/mo/ dependency direction', () => {
  it('reads the module', () => {
    expect(graph.size).toBeGreaterThan(15)
    expect(graph.get('ui/mount')!.some((e) => e.to === 'ui/parts')).toBe(true)
  })
  it('no wrong-way import', () => {
    const bad = [...graph].flatMap(([file, edges]) => edges.filter((e) => !edgeOk(file, e)).map((e) => `${file} -> ${e.to}`))
    expect(bad).toEqual([])
  })
  it('plug.ts imports nothing at run time', () => {
    expect(graph.get('plug')!.filter((e) => !e.typeOnly)).toEqual([])
  })
  it('nothing outside ui/ imports ui/, except MoModule.tsx', () => {
    const bad = [...graph].flatMap(([file, edges]) => edges.filter((e) => e.to.startsWith('ui/') && !file.startsWith('ui/') && file !== 'MoModule').map((e) => `${file} -> ${e.to}`))
    expect(bad).toEqual([])
  })
  it('diagram/, foundations/ and map/ import outside the module only the engine, the kit and the theme', () => {
    // platform.md §6.1 says "engine types"; M-LAYOUT's landed svg.ts already calls levelText and reads the theme's
    // colors, both pure (MD1 allows src/chem and src/theme), so the rule here is the module boundary of MD1
    const bad: string[] = []
    for (const [file, edges] of graph) {
      // M-FREE (W5): free/ keeps the same boundary
      if (!/^(diagram|foundations|map|free)\//.test(file)) continue
      for (const e of edges) if (!isModuleFile(e.to) && !['engine', 'kit', 'theme'].includes(e.to)) bad.push(`${file} -> ${e.to}`)
    }
    expect(bad).toEqual([])
  })
  it('no cycle among run-time imports', () => {
    const seen = new Set<string>()
    const stack = new Set<string>()
    const cycles: string[] = []
    const visit = (f: string, path: string[]) => {
      if (stack.has(f)) return void cycles.push([...path, f].join(' -> '))
      if (seen.has(f)) return
      seen.add(f)
      stack.add(f)
      for (const e of graph.get(f) ?? []) if (!e.typeOnly && graph.has(e.to)) visit(e.to, [...path, f])
      stack.delete(f)
    }
    for (const f of graph.keys()) visit(f, [])
    expect(cycles).toEqual([])
  })
  it('lead ruling R2-M1: a type-only import of contract, actions, flow or words passes from any file; a value import still fails', () => {
    const typeOnly = importsOf(join(ROOT, 'cue.ts'), "import type { State } from './actions'\nimport type { CueName } from './contract'\n")
    expect(typeOnly.every((e) => edgeOk('cue', e))).toBe(true)
    const diagramTypes = importsOf(join(ROOT, 'diagram/x.ts'), "import type { Board, Who } from '../actions'\nimport type { WordId } from '../words'\n")
    expect(diagramTypes.every((e) => edgeOk('diagram/x', e))).toBe(true)
    expect(edgeOk('cue', { to: 'actions', typeOnly: false })).toBe(false)
    expect(edgeOk('diagram/x', { to: 'actions', typeOnly: false })).toBe(false)
    expect(edgeOk('diagram/x', { to: 'words', typeOnly: false })).toBe(false)
    expect(edgeOk('diagram/x', { to: 'ui/mount', typeOnly: true })).toBe(false)
  })
  it('lead ruling R2-B1: foundations/ may import diagram/, and diagram/ still may not import foundations/', () => {
    expect(edgeOk('foundations/x', { to: 'diagram/layout', typeOnly: false })).toBe(true)
    expect(edgeOk('diagram/x', { to: 'foundations/part', typeOnly: false })).toBe(false)
    expect(edgeOk('orbital3d/x', { to: 'diagram/layout', typeOnly: false })).toBe(false)
  })
  it('the scanner sees a planted wrong-way import', () => {
    const edges = importsOf(join(ROOT, 'diagram/x.ts'), "import { mount } from '../ui/mount'\nimport type { Part } from '../plug'\n")
    expect(edges).toEqual([
      { to: 'ui/mount', typeOnly: false },
      { to: 'plug', typeOnly: true },
    ])
    expect(allowed('diagram/x', 'ui/mount')).toBe(false)
    expect(allowed('flow', 'actions')).toBe(false)
  })
})
