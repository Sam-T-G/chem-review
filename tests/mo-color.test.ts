// The `mo-color` scan (DESIGN-SPEC §7.5; plan platform.md §9.1 `tests/mo-color.test.ts` row) over
// src/modules/mo/**: no hex color in MO code (colors live in src/theme/tokens.ts and balls.ts, outside the
// module); no butter token on an unpaired, coach or map-status selector; no mint token on a band or on the
// bonding and antibonding count boxes; phase tokens only on wave and lobe selectors (DS §2.1, R11). The scanner
// is tested on planted strings first.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '../src/modules/mo')
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]))
const ALL = files(ROOT).filter((f) => /\.(ts|tsx|css)$/.test(f))

const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1')

/** Hex, rgb() and hsl() colors in code (comments left out). */
export function hexColors(src: string): string[] {
  // hex, and rgb(), rgba(), hsl(), hsla() (review w4a M7)
  return strip(src).match(/#[0-9a-fA-F]{3,8}\b(?![\w-])|\b(?:rgba?|hsla?)\(/g) ?? []
}

/** Token misuse in CSS rules: each `selector { decls }` read as one. */
export function tokenMisuse(css: string): string[] {
  const out: string[] = []
  for (const m of strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1]!.trim()
    const decls = m[2]!
    if (/var\(--butter/.test(decls) && /unpaired|coach|status/.test(sel)) out.push(`butter on ${sel}`)
    if (/var\(--mint/.test(decls) && /band|count|tally/.test(sel)) out.push(`mint on ${sel}`)
    if (/var\(--phase-/.test(decls) && !/wave|lobe/.test(sel)) out.push(`phase on ${sel}`)
  }
  return out
}

describe('the scanner itself', () => {
  it('finds a hex color in code and skips one in a comment', () => {
    expect(hexColors("el.style.color = '#7467c2'")).toEqual(['#7467c2'])
    expect(hexColors('// ink2 #5f577f over mint')).toEqual([])
    expect(hexColors('.mo .a { color: #fff; }')).toEqual(['#fff'])
    expect(hexColors("el.style.color = 'rgb(116, 103, 194)'")).toEqual(['rgb('])
    expect(hexColors('.mo .a { color: hsla(250, 40%, 60%, 0.5); }')).toEqual(['hsla('])
  })
  it('finds each token misuse', () => {
    expect(tokenMisuse('.mo .mo-unpaired { background: var(--butter); }')).toEqual(['butter on .mo .mo-unpaired'])
    expect(tokenMisuse('.mo .mo-map-status { color: var(--butter-deep); }')).toHaveLength(1)
    expect(tokenMisuse('.mo .mo-band-bonding { background: var(--mint-soft); }')).toHaveLength(1)
    expect(tokenMisuse('.mo .mo-count-box { border-color: var(--mint-line); }')).toHaveLength(1)
    expect(tokenMisuse('.mo .mo-chip { fill: var(--phase-plus); }')).toHaveLength(1)
    expect(tokenMisuse('.mo .mo-wave-a { stroke: var(--phase-plus-deep); } .mo .mo-electron { fill: var(--butter); }')).toEqual([])
  })
})

describe('src/modules/mo/**', () => {
  it('has files to scan', () => {
    expect(ALL.length).toBeGreaterThan(8)
  })
  it('no hex color in MO code', () => {
    expect(ALL.flatMap((f) => hexColors(readFileSync(f, 'utf8')).map((h) => `${relative(ROOT, f)}: ${h}`))).toEqual([])
  })
  it('butter, mint and phase tokens only where DS §2.1 allows them', () => {
    expect(ALL.filter((f) => f.endsWith('.css')).flatMap((f) => tokenMisuse(readFileSync(f, 'utf8')).map((p) => `${relative(ROOT, f)}: ${p}`))).toEqual([])
  })
})
