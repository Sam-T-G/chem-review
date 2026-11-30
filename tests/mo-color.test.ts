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

// ---- COLORS (D-0048): the plum and amber phase colors' two drawing rules, from the plan's design/colors-for-sam.md
// "What no candidate fixes". Rule 2: every soft phase fill carries its + or − in its deep color, because under
// deuteranopia the + soft looks the same as the key-term highlight fill (ΔE2000 0.6). Rule 1 (an electron sits only on
// a full lobe color) is held by where the pictures put their dots; tests/theme-colors.test.ts records why.
import { color as tok } from '../src/theme/tokens'
import { waveShade } from '../src/modules/mo/foundations/look'
import { mapPicture } from '../src/modules/mo/map/picture'
import { MO_TERM_CARDS, termPicture } from '../src/modules/mo/terms'
import { MAP_IDS } from '../src/modules/mo/map/model'

const signs = (svg: string, sign: '+' | '−', fill: string) => [...svg.matchAll(/<text [^>]*>/g)].filter((m) => m[0].includes(`data-sign="${sign}"`) && m[0].includes(fill)).length

describe('COLORS: a soft phase fill always carries its sign in the deep color (D-0048 rule 2)', () => {
  it('the foundations wave shading puts a + on every crest and a − in every trough, + above the line and − below', () => {
    // F1-1, F1-2 and the Waves tab at 1360 wide: W 600, a row 120 tall, λ 200, amp 24; and a phone row 72 tall (amp 14.4)
    for (const [w, h, lam, amp] of [[600, 120, 200, 24], [326, 72, 120, 14.4]] as const) {
      const svg = waveShade(w, h, lam, amp, 'x')
      const marks = [...svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"[^>]*data-sign="([+−])"/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]), sign: m[3] }))
      // crests at λ/4 + kλ and troughs at 3λ/4 + kλ, from one wavelength before the row to one after it
      const want = (first: number) => Array.from({ length: 20 }, (_, k) => first + (k - 2) * lam).filter((x) => x >= -lam && x <= w + lam)
      expect(marks.filter((m) => m.sign === '+').map((m) => m.x), `${h} crests`).toEqual(want(lam / 4))
      expect(marks.filter((m) => m.sign === '−').map((m) => m.x), `${h} troughs`).toEqual(want((3 * lam) / 4))
      for (const m of marks) {
        // the glyph's baseline sits so its middle is half the wave's height from the line, inside the shaded part
        if (m.sign === '+') expect(m.y, `+ at ${m.x}`).toBeLessThan(h / 2)
        else expect(m.y, `− at ${m.x}`).toBeGreaterThan(h / 2 + amp * 0.4)
      }
      expect(signs(svg, '+', tok.phasePlusDeep)).toBe(want(lam / 4).length)
      expect(signs(svg, '−', tok.phaseMinusDeep)).toBe(want((3 * lam) / 4).length)
    }
  })
  it("a + under a still row's name moves down clear of the name and stays above the line; the thumbnail has no shading", () => {
    // the name pill (mo.css .mo-fwell-name): left 8, top 5, 13.5 px text with 1 px padding, so about 84 wide and 26 tall
    const label = { right: 84, bottom: 26 }
    for (const [w, h, lam, amp] of [[600, 120, 200, 24], [600, 120, 200, 48], [326, 88, 120, 17.6], [326, 88, 120, 35.2], [290, 72, 120, 14.4], [290, 72, 120, 28.8]] as const) {
      const svg = waveShade(w, h, lam, amp, 'x', { label })
      const plus = [...svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)" font-size="([\d.]+)"[^>]*data-sign="\+"/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]), size: Number(m[3]) }))
      // every crest in view still has its +
      expect(plus.map((m) => m.x), `${h}/${amp}`).toEqual(Array.from({ length: 20 }, (_, k) => lam / 4 + (k - 2) * lam).filter((x) => x >= -lam && x <= w + lam))
      for (const m of plus) {
        // the glyph's visible top is about 0.6 of the font size above its baseline, its bottom at the baseline
        const top = m.y - 0.6 * m.size
        if (m.x - 0.35 * m.size < label.right) expect(top, `${h}/${amp} + at ${m.x} clears the name`).toBeGreaterThanOrEqual(label.bottom + 2)
        expect(m.y, `${h}/${amp} + at ${m.x} stays above the line`).toBeLessThanOrEqual(h / 2)
        expect(m.size, `${h}/${amp} + at ${m.x} is 11 px or more`).toBeGreaterThanOrEqual(11)
      }
    }
    expect(waveShade(600, 120, 200, 24, 'x', { marks: false })).not.toMatch(/data-sign/)
    // F1-3's thumbnail asks for the rows with no shading at all (a fill there would carry no readable mark)
    expect(strip(readFileSync(join(ROOT, 'foundations/waves.ts'), 'utf8'))).toMatch(/\(thumb \? '' : waveShade\(/)
    expect(strip(readFileSync(join(ROOT, 'foundations/waves.ts'), 'utf8'))).toMatch(/mo-fthumb">\$\{rowsHtml\(\{ \.\.\.s, masked: \[\] \}, 'cancel', true\)/)
  })
  it('the free sum keeps its marks upright under its squash and hides them when the crest is low', () => {
    const css = strip(readFileSync(join(ROOT, 'mo.css'), 'utf8'))
    expect(css).toMatch(/\.mo \.mo-fsum \.mo-fwave-signs text \{[^}]*transform: scaleY\(calc\(1 \/ var\(--sy, 1\)\)\)/)
    // below |cos| 0.4 the sum's fill hides with its marks, so no fill is left without its sign (design gate r2 B1)
    expect(css).toMatch(/\.mo \.mo-fsum\.is-low \.mo-fwave-shade,\s*\.mo \.mo-fsum\.is-low \.mo-fwave-signs \{[^}]*opacity: 0/)
    expect((waveShade(600, 120, 200, 24, 'x').match(/<path class="mo-fwave-shade"[^>]*fill-opacity="0\.22"/g) ?? []).length).toBe(2)
    const src = strip(readFileSync(join(ROOT, 'foundations/waves.ts'), 'utf8'))
    expect(src).toMatch(/setProperty\('--sy'/)
    expect(src).toMatch(/classList\.toggle\('is-low'/)
  })
  it('the in-phase term card picture marks + and − on each of its waves', () => {
    const svg = termPicture({ kind: 'waves' }, 'x')
    // in phase: A, B and the sum, each a + above and a − below; out of phase: A and B (the flat sum has no sign)
    expect(signs(svg, '+', 'var(--phase-plus-deep)')).toBe(5)
    expect(signs(svg, '−', 'var(--phase-minus-deep)')).toBe(5)
  })
  it("L6's map picture marks every soft lobe with its sign, drawn in the deep color", () => {
    const svg = mapPicture('L6')
    const lobes = (cls: string) => (svg.match(new RegExp(`mo-mp-lobe ${cls}"`, 'g')) ?? []).length
    expect(lobes('is-plus')).toBe(4)
    expect((svg.match(/class="mo-mp-lobe-sign is-plus"[^>]*data-sign="\+"/g) ?? []).length).toBe(lobes('is-plus'))
    expect((svg.match(/class="mo-mp-lobe-sign is-minus"[^>]*data-sign="−"/g) ?? []).length).toBe(lobes('is-minus'))
    const css = strip(readFileSync(join(ROOT, 'mo.css'), 'utf8'))
    // strokes, as the poster draws its marks, since the map pictures hold no text (mo-flow, M-MAP fix round 1)
    expect(css).toMatch(/\.mo \.mo-mp-lobe-sign\.is-plus \{[^}]*stroke: var\(--phase-plus-deep\)/)
    expect(css).toMatch(/\.mo \.mo-mp-lobe-sign\.is-minus \{[^}]*stroke: var\(--phase-minus-deep\)/)
  })
  it('a disc drawn without its glyph gets the glyph from a layer above (F1-3 on)', () => {
    const src = strip(readFileSync(join(ROOT, 'foundations/waves.ts'), 'utf8'))
    expect((src.match(/discHtml\([^\n]*?, false\)/g) ?? []).length).toBe((src.match(/discGlyphSvg\(/g) ?? []).length)
  })
  it('soft and faint phase fills are drawn only at the sites checked above: a new one changes these counts', () => {
    const soft = /phase-(plus|minus)-soft|phase(Plus|Minus)Soft|color\.phase(Plus|Minus)}" fill-opacity="0\.[0-4]|phase-(plus|minus)\)"? ?(fill-)?opacity="?0\.[0-4]/g
    const at = Object.fromEntries(ALL.map((f) => [relative(ROOT, f), (strip(readFileSync(f, 'utf8')).match(soft) ?? []).length]).filter(([, k]) => k))
    // look.ts: discHtml's gradient (2) and waveShade (2); mo.css: the map tray's lobes (2); terms.ts: the waves picture (2);
    // practice/picture.ts: lobe()'s soft fill (2), whose sign is drawn in the deep color in the same element (checked below)
    expect(at).toEqual({ 'foundations/look.ts': 4, 'mo.css': 2, 'practice/picture.ts': 2, 'terms.ts': 2 })
  })
  it('practice lobes: every soft-filled lobe draws its sign in the deep color (lead, at the M-PRACTICE + COLORS merge)', () => {
    const src = strip(readFileSync(join(ROOT, 'practice/picture.ts'), 'utf8'))
    const body = src.slice(src.indexOf('function lobe('), src.indexOf('function orbital('))
    expect(body).toMatch(/fill="\$\{fillOf\(ph\)\}"/)
    expect(body).toMatch(/<text[^`]*fill="\$\{deepOf\(ph\)\}"[^`]*\$\{sign\(ph\)\}/)
  })
})

describe('COLORS: no electron on a soft phase fill (D-0048 rule 1: butter on either soft fill is about 1.2:1)', () => {
  const softIn = /phase-(plus|minus)-soft|#f6dcf2|#f8e8cc|fill-opacity="0\.2|mo-mp-lobe is-/
  const butterIn = /--butter\b(?!-)|var\(--butter\)|#ffd15c|mo-mp-e\b|mo-card3d-dot/
  it('the scan finds a planted butter dot beside a soft fill', () => {
    expect(softIn.test('<path fill="var(--phase-plus-soft)"/>') && butterIn.test('<circle fill="var(--butter)"/>')).toBe(true)
  })
  it('no map picture and no term card picture holds both a soft phase fill and an electron', () => {
    const pics = [...MAP_IDS.map((id) => [id, mapPicture(id)] as const), ...Object.values(MO_TERM_CARDS).map((c) => [c.id, termPicture(c.picture, 'x')] as const), ['waves', termPicture({ kind: 'waves' }, 'x')] as const]
    expect(pics.filter(([, svg]) => softIn.test(svg) && butterIn.test(svg)).map(([id]) => id)).toEqual([])
    // the two pictures with soft fills are among them
    expect(pics.filter(([, svg]) => softIn.test(svg)).map(([id]) => id).sort()).toEqual(expect.arrayContaining(['L6', 'waves']))
  })
  it('the foundations wave shading holds no electron', () => {
    expect(butterIn.test(waveShade(600, 120, 200, 24, 'x'))).toBe(false)
  })
})
// ---- end COLORS
