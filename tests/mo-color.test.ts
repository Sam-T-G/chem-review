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

// Lead ruling (M-FOUND fix round 3, design gate r2): an undefined custom property makes its whole declaration invalid
// at computed-value time, so a var(--ink2) (the token is --ink-2) silently draws nothing. Every var(--name) in MO CSS
// and in MO's inline style strings must name a property cssVars() or timingVars() writes on the root, one the kit's
// root rules declare, one an MO TS file sets on an element (setProperty or an inline `--name:`), or one declared in the
// same CSS rule. A var() with a fallback is allowed.
import { cssVars as tokenVars } from '../src/theme/tokens'
import { timingVars as moTimingVars } from '../src/modules/mo/timing'

const KIT_CSS = readFileSync(join(__dirname, '../src/kit/kit.css'), 'utf8')
/** The names every MO element can read: the root's token and timing properties and the kit root's own. */
function rootNames(): Set<string> {
  const out = new Set([...Object.keys(tokenVars()), ...Object.keys(moTimingVars())])
  for (const m of strip(KIT_CSS).matchAll(/(?:^|})\s*\.kit\s*\{([^{}]*)\}/g)) for (const d of m[1]!.matchAll(/(--[\w-]+)\s*:/g)) out.add(d[1]!)
  return out
}
/** Names MO TS sets on elements: setProperty('--x', ...) and `--x:` inside a string or template literal. */
export function setNames(src: string): string[] {
  const code = strip(src)
  const out = [...code.matchAll(/setProperty\(\s*['"`](--[\w-]+)/g)].map((m) => m[1]!)
  for (const lit of code.match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g) ?? []) for (const m of lit.matchAll(/(--[\w-]+)\s*:/g)) out.push(m[1]!)
  return out
}
/** The var(--name) uses with no fallback that nothing defines. `known` are the names defined outside the text. */
export function undefinedVars(css: string, known: Set<string>, isCss: boolean): string[] {
  const out: string[] = []
  const uses = (body: string, local: Set<string>) => {
    for (const m of body.matchAll(/var\(\s*(--[\w-]+)(\$\{)?\s*(,)?/g)) {
      // a name built in a template (`var(--mo-term-settle-${side})`): some defined name must start with its fixed part
      if (m[2]) {
        if (![...known].some((k) => k.startsWith(m[1]!))) out.push(`${m[1]!}*`)
      } else if (!m[3] && !known.has(m[1]!) && !local.has(m[1]!)) out.push(m[1]!)
    }
  }
  if (!isCss) {
    // every var(--x) anywhere in the comment-stripped source, so no nesting of template literals can hide one (code
    // review of fix round 3, finding 3); a property the same file declares inline counts as local
    const code = strip(css)
    uses(code, new Set([...code.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]!)))
    return out
  }
  for (const m of strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) uses(m[2]!, new Set([...m[2]!.matchAll(/(--[\w-]+)\s*:/g)].map((d) => d[1]!)))
  return out
}

describe('custom properties (lead ruling, design gate r2 for M-FOUND)', () => {
  const known = rootNames()
  for (const f of ALL.filter((x) => x.endsWith('.ts') || x.endsWith('.tsx'))) for (const n of setNames(readFileSync(f, 'utf8'))) known.add(n)
  it('the scanner fails a planted var(--ink2) and passes --ink-2, a fallback and a local declaration', () => {
    expect(undefinedVars('.mo .a { color: var(--ink2); }', known, true)).toEqual(['--ink2'])
    expect(undefinedVars('.mo .a { color: var(--ink-2); border-color: var(--nope, red); --w: 3px; width: var(--w); }', known, true)).toEqual([])
    expect(undefinedVars("el.innerHTML = `<i style=\"color:var(--tint2)\"></i>`", known, false)).toEqual(['--tint2'])
    expect(known.has('--ink-2') && known.has('--mo-coach-card') && known.has('--display')).toBe(true)
    // a nested template literal cannot hide one (code review of fix round 3, finding 3)
    expect(undefinedVars('const a = `<p>${ok ? `<i style="color:var(--tint2)"></i>` : \'\'}</p>`', known, false)).toEqual(['--tint2'])
    expect(undefinedVars('const c = `<p>${x ? `<b>` : ``}<i style="color:var(--tint2)"></i></p>`', known, false)).toEqual(['--tint2'])
    expect(undefinedVars("const b = `<a data-side=\"${i ? 'right' : 'left'}\" style=\"color:var(--ink2)\"></a>`", known, false)).toEqual(['--ink2'])
  })
  it('no MO CSS or inline style reads a custom property nothing defines', () => {
    const bad = ALL.flatMap((f) => undefinedVars(readFileSync(f, 'utf8'), known, f.endsWith('.css')).map((n) => `${relative(ROOT, f)}: ${n}`))
    expect([...new Set(bad)]).toEqual([])
  })
})
