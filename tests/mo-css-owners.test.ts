// A class mo.css styles belongs to one package folder of the MO module (M-0043: free build's markup used
// foundations' mo-fline, mo-fnote and mo-fconfig, so a rule of one package restyled the other). Every mo-… token a
// file writes counts, not only class="…": foundations passes classes as function arguments. A class may be shared
// when a shared folder (ui/, diagram/ or the module's root files) also uses it, or when SHARED names the reuse and why.
// Proposed by the M-FREE code review (plan/reviews/w5-mfree-code.md); team mo.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const BASE = join(__dirname, '../src/modules/mo')
const PACKAGES = new Set(['free', 'foundations', 'map', 'practice', 'orbital3d'])
/** Deliberate reuse across packages, each with its reason. */
const SHARED: Readonly<Record<string, string>> = {
  'mo-maptray': "free build's empty board before a pick is the map's mint tray (board-and-sim.md §10.1 V 14)",
  'mo-maptray-floor': 'as mo-maptray',
  'mo-fe': "practice's mini diagrams draw their electron arrows with foundations' arrow (practice adds mo-pfe for its own rules; lead at the M-FREE tip merge)",
}
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : /\.tsx?$/.test(f) ? [join(d, f)] : []))
const TOKEN = /(?<![\w-])(mo-[a-z0-9]+(?:-[a-z0-9]+)*)(?![\w-])/g

/** The classes `css` styles that two package folders use, given each file's path (relative to the module) and text. */
export function clashes(css: string, sources: readonly { path: string; text: string }[], shared: Readonly<Record<string, string>> = SHARED): string[] {
  const styled = new Set([...css.matchAll(/\.(mo-[a-z0-9-]+)/g)].map((m) => m[1]!))
  const users = new Map<string, Set<string>>()
  for (const { path, text } of sources) {
    const top = path.includes('/') ? path.split('/')[0]! : '(root)'
    for (const [, c] of text.matchAll(TOKEN)) if (styled.has(c!)) users.set(c!, (users.get(c!) ?? new Set()).add(top))
  }
  return [...users]
    .filter(([c, by]) => !shared[c] && [...by].filter((x) => PACKAGES.has(x)).length > 1 && [...by].every((x) => PACKAGES.has(x)))
    .map(([c, by]) => `${c}: ${[...by].sort().join(', ')}`)
    .sort()
}

describe('mo.css class owners (M-0043)', () => {
  it('no styled class is used by two package folders without a SHARED row', () => {
    const sources = files(BASE).map((f) => ({ path: relative(BASE, f), text: readFileSync(f, 'utf8') }))
    expect(clashes(readFileSync(join(BASE, 'mo.css'), 'utf8'), sources)).toEqual([])
  })
  it('the check finds a planted clash, a class passed as an argument, and lets a shared folder or a SHARED row through', () => {
    const css = '.mo .mo-fline { margin: 0 } .mo .mo-fnote { color: red } .mo .mo-tray { x: 0 } .mo .mo-maptray { x: 0 }'
    const planted = [
      { path: 'free/part.ts', text: "`<p class=\"mo-fline\">`; line('x', 'mo-fnote')" },
      { path: 'foundations/panel.ts', text: "`<p class=\"mo-fline\">`; p('k', 'mo-fnote')" },
      { path: 'map/part.ts', text: '`<div class="mo-tray mo-maptray">`' },
      { path: 'free/x.ts', text: '`<div class="mo-tray mo-maptray">`' },
      { path: 'diagram/board.ts', text: '`<div class="mo-tray">`' },
    ]
    expect(clashes(css, planted)).toEqual(['mo-fline: foundations, free', 'mo-fnote: foundations, free'])
    expect(clashes(css, planted, {})).toEqual(['mo-fline: foundations, free', 'mo-fnote: foundations, free', 'mo-maptray: free, map'])
  })
})
