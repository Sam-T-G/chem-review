// The `mo-motion` scan (DESIGN-SPEC §7.5; plan platform.md §9.1 `tests/mo-motion.test.ts` row) over
// src/modules/mo/** (the kit and tokens.ts are outside it): curves only from the tokens, no raw duration outside
// timing.ts and ui/shots.ts, the scanner itself tested on planted strings (gate n1), every timing constant and
// shot row naming its owning section, the shot rows' beats and caps (RULINGS m12, R3X-06), and no keyframe or
// WAAPI call on DS §6.3's never-animated list.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

import { beatProblems, type BeatTable } from '../src/kit/shot'
import { TIMING } from '../src/modules/mo/timing'
import { OVER_CAP, SHOT_ROWS } from '../src/modules/mo/ui/shots'

const ROOT = join(__dirname, '../src/modules/mo')
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]))
const ALL = files(ROOT).filter((f) => /\.(ts|tsx|css)$/.test(f))
/** The two files a raw duration may sit in (KIT5, gate M1). */
const TIME_HOMES = ['timing.ts', 'ui/shots.ts']

/** Code without its comments, so a source note can quote a number or a curve. */
export function stripComments(src: string, css: boolean): string {
  const block = src.replace(/\/\*[\s\S]*?\*\//g, ' ')
  return css ? block : block.replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1')
}

const CURVE = /cubic-bezier\(|ease-in-out|\bease-in\b/
const CSS_TIME = /(?<![\w.-])\d*\.?\d+m?s\b/
const NEVER = /\b(box-shadow|boxShadow|filter|backdrop-filter|backdropFilter|clip-path|clipPath|width|height|top|left|margin|padding|grid-template-[a-z]+|gridTemplate[A-Z]\w*|stroke-width|strokeWidth|stroke-dashoffset|strokeDashoffset)\b/

/** The top-level arguments of a call whose '(' ends just before `from`, as text. */
export function callArgs(code: string, from: number): string[] {
  const args: string[] = []
  let depth = 0
  let start = from
  let quote: string | null = null
  for (let i = from; i < code.length; i++) {
    const c = code[i]!
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = null
      continue
    }
    if (c === "'" || c === '"' || c === '`') quote = c
    else if (c === '(' || c === '[' || c === '{') depth++
    else if (c === ')' || c === ']' || c === '}') {
      if (depth === 0) {
        args.push(code.slice(start, i))
        return args
      }
      depth--
    } else if (c === ',' && depth === 0) {
      args.push(code.slice(start, i))
      start = i + 1
    }
  }
  return args
}

/** Every raw duration a file holds, as text. `path` is relative to src/modules/mo. */
export function rawDurations(path: string, src: string): string[] {
  const css = path.endsWith('.css')
  const code = stripComments(src, css)
  const out: string[] = []
  if (css) {
    for (const decl of code.match(/[\w-]+\s*:[^;{}]+/g) ?? []) if (CSS_TIME.test(decl)) out.push(decl.trim())
    return out
  }
  // a CSS time inside a TS string or template literal ('opacity 300ms', an inline style)
  for (const lit of code.match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g) ?? []) {
    if (/\b\d*\.?\d+ms\b/.test(lit)) out.push(lit)
    else if (/transition|animation|duration|delay|opacity|transform|ease|linear|infinite/.test(lit) && /(?<![\w.σπ*])\d*\.?\d+s\b/.test(lit)) out.push(lit)
  }
  // a number literal as a setTimeout or setInterval delay, a timing option, or a duration-named property
  // the last argument of setTimeout or setInterval, and the second of animate(), read with the brackets balanced so a
  // block body full of semicolons is skipped (review w4a M7)
  for (const m of code.matchAll(/\b(setTimeout|setInterval|\.animate)\(/g)) {
    const args = callArgs(code, m.index + m[0].length)
    const delay = m[1] === '.animate' ? args[1] : args[args.length - 1]
    if (delay !== undefined && /^[1-9]\d*(?:\.\d+)?$/.test(delay.trim())) out.push(`${m[1]}(..., ${delay.trim()})`)
  }
  for (const m of code.matchAll(/\b(duration|delay|endDelay|\w+Ms)\s*:\s*([1-9]\d*(?:\.\d+)?)\b/g)) out.push(m[0])
  // a number of two or more digits anywhere in a duration option's value (a ternary, a sum) (review w4b-mfound-code 3)
  for (const m of code.matchAll(/\b(duration|delay|endDelay)\s*:\s*([^,}\n]*)/g)) if (!/^\s*[1-9]\d*(?:\.\d+)?\s*$/.test(m[2]!) && /(?<![\w.'"])[1-9]\d+(?![\w.])/.test(m[2]!)) out.push(m[0])
  // a const whose name says it is a time (FLY, LABEL_AFTER, growMs) set to a number
  for (const m of code.matchAll(/\bconst\s+(\w+)\s*=\s*([1-9]\d*(?:\.\d+)?)\b(?!\s*[*/+-])/g)) if (/FLY|GROW|AFTER|DELAY|DURATION|HOLD|WAIT|FADE|_MS\b|^STEP$|Ms$|Delay$|Duration$|Hold$|After$|Wait$|Fade$/.test(m[1]!)) out.push(m[0])
  // wait(n) and sleep(n); span(t, a, n)'s length; tween(n, ...)'s length
  for (const m of code.matchAll(/\b(wait|sleep|span|tween)\(/g)) {
    const args = callArgs(code, m.index + m[0].length)
    const v = m[1] === 'span' ? args[2] : args[0]
    if (v !== undefined && /^[1-9]\d*(?:\.\d+)?$/.test(v.trim())) out.push(`${m[1]}(..., ${v.trim()})`)
  }
  // M-FREE F-R3 (PM-2026-12-05-mfree item 4): a raw ms window against performance.now(), and a raw ms added to a
  // token or a timing row ('motion.t.move + 100')
  for (const m of code.matchAll(/performance\.now\(\)[^;\n]*?[<>]=?\s*([1-9]\d{2,})(?![\w.])/g)) out.push(m[0])
  for (const m of code.matchAll(/(?:motion\.t\.\w+|\bms\('\w+'\))\s*[+-]\s*([1-9]\d+)(?![\w.])/g)) out.push(m[0])
  return out
}

/** Keyframes or WAAPI calls that animate a never-animated property (DS §6.3). */
export function neverAnimated(path: string, src: string): string[] {
  const code = stripComments(src, path.endsWith('.css'))
  const out: string[] = []
  for (const m of code.matchAll(/@keyframes\s+[\w-]+\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)) for (const d of m[1]!.match(/[\w-]+\s*:/g) ?? []) if (NEVER.test(d)) out.push(d)
  for (const m of code.matchAll(/\.animate\(\s*(\[[\s\S]*?\]|\{[\s\S]*?\})/g)) for (const d of m[1]!.match(/[\w-]+\s*:/g) ?? []) if (NEVER.test(d)) out.push(d)
  return out
}

describe('the scanner itself (gate n1)', () => {
  it('a raw value in ui/panel.ts fails and the same value in timing.ts would pass', () => {
    expect(rawDurations('ui/panel.ts', 'el.animate(frames, { duration: 300 })')).toHaveLength(1)
    expect(TIME_HOMES.includes('timing.ts')).toBe(true)
    expect(TIME_HOMES.includes('ui/panel.ts')).toBe(false)
  })
  it("an 'opacity 300ms' template literal in ui/panel.ts fails", () => {
    expect(rawDurations('ui/panel.ts', 'el.style.transition = `opacity 300ms ${curve}`')).toHaveLength(1)
    expect(rawDurations('ui/panel.ts', "el.style.transition = 'opacity 0.3s ease'")).toHaveLength(1)
  })
  it('a setTimeout with a block body, and animate(kf, 300), fail (review w4a M7)', () => {
    expect(rawDurations('ui/x.ts', 'setTimeout(() => { f(); f() }, 250)')).toHaveLength(1)
    expect(rawDurations('ui/x.ts', 'el.animate(kf, 300)')).toHaveLength(1)
    expect(rawDurations('ui/x.ts', "el.animate([{ opacity: 0 }, { opacity: 1 }], 300)")).toHaveLength(1)
    expect(rawDurations('ui/x.ts', 'setTimeout(() => { f(); g(1, 2) }, ms("nextIgnore"))')).toEqual([])
  })
  it('setTimeout, setInterval and *Ms properties fail; 0 and token reads pass', () => {
    expect(rawDurations('ui/x.ts', 'setTimeout(go, 250)')).toHaveLength(1)
    expect(rawDurations('ui/x.ts', 'setInterval(go, 16)')).toHaveLength(1)
    expect(rawDurations('ui/x.ts', 'const o = { waitMs: 120 }')).toHaveLength(1)
    expect(rawDurations('ui/x.ts', 'setTimeout(go, 0); setTimeout(go, ms("nextIgnore")); el.animate(f, { duration: t.fade })')).toEqual([])
  })
  it('a raw window against performance.now() and a raw ms added to a token fail (M-FREE F-R3 item 4)', () => {
    expect(rawDurations('free/part.ts', 'if (touching || performance.now() - userScrollAt < 800) return')).toHaveLength(1)
    expect(rawDurations('free/part.ts', 'for (const t of [motion.t.move + 100, x]) f(t)')).toHaveLength(1)
    expect(rawDurations('free/part.ts', "if (performance.now() - userScrollAt < ms('freeUserScroll')) return; const w = motion.t.move + ms('x')")).toEqual([])
  })
  it('a time-named const, a ternary in a duration, wait(n), span(t, a, n) and tween(n) fail (review w4b-mfound-code 3)', () => {
    expect(rawDurations('foundations/h4.ts', 'const FLY = 450')).toHaveLength(1)
    expect(rawDurations('foundations/h4.ts', 'const LABEL_AFTER = 60')).toHaveLength(1)
    expect(rawDurations('foundations/x.ts', 'const growMs = 220')).toHaveLength(1)
    expect(rawDurations('foundations/l0.ts', "el.animate(kf, { duration: tier === 'lite' ? 200 : 220, easing })")).toHaveLength(1)
    expect(rawDurations('foundations/l0.ts', 'return env.wait(120)')).toHaveLength(1)
    expect(rawDurations('foundations/h4.ts', 'const p = span(t, flyAt, 400)')).toHaveLength(1)
    expect(rawDurations('foundations/x.ts', 'ctx.motion.tween(900, (p) => p, f)')).toHaveLength(1)
    // sizes and token reads pass
    expect(rawDurations('diagram/layout.ts', 'const DESK_OVERHEAD = 112; const pitch = phone ? 48 : 56')).toEqual([])
    expect(rawDurations('foundations/x.ts', "env.wait(ms('coachCard')); span(t, b.C, ms('grow')); tween(b.end, f, g); const n = 3; el.animate(kf, { duration: motion.t.fade * 2 })")).toEqual([])
  })
  it('a CSS time in a declaration fails; orbital names and comments pass', () => {
    expect(rawDurations('mo.css', '.mo .a { transition: opacity 200ms; }')).toHaveLength(1)
    expect(rawDurations('mo.css', '.mo .a { transition: opacity var(--t-fade) var(--ease-ease); } /* 200ms */')).toEqual([])
    expect(rawDurations('words.ts', "const a = 'σ1s and 2s fill first'")).toEqual([])
  })
  it('never-animated properties in keyframes and animate() calls fail', () => {
    expect(neverAnimated('mo.css', '@keyframes mo-x { from { height: 0 } to { height: 10px } }')).toHaveLength(2)
    expect(neverAnimated('ui/x.ts', "el.animate([{ boxShadow: 'none' }, { boxShadow: 'x' }], o)")).toHaveLength(2)
    expect(neverAnimated('mo.css', '@keyframes mo-x { from { transform: scale(0) } to { opacity: 1 } }')).toEqual([])
  })
})

describe('src/modules/mo/**', () => {
  it('has files to scan', () => {
    expect(ALL.length).toBeGreaterThan(8)
  })
  it('no cubic-bezier(, ease-in-out or ease-in: curves come from the tokens', () => {
    expect(ALL.filter((f) => CURVE.test(stripComments(readFileSync(f, 'utf8'), f.endsWith('.css')))).map((f) => relative(ROOT, f))).toEqual([])
  })
  it('no raw duration outside timing.ts and ui/shots.ts', () => {
    const bad = ALL.map((f) => [relative(ROOT, f), rawDurations(relative(ROOT, f), readFileSync(f, 'utf8'))] as const).filter(([p, found]) => found.length && !TIME_HOMES.includes(p))
    expect(bad).toEqual([])
  })
  it('no keyframe or WAAPI call on a never-animated property', () => {
    expect(ALL.flatMap((f) => neverAnimated(relative(ROOT, f), readFileSync(f, 'utf8')).map((d) => `${relative(ROOT, f)}: ${d}`))).toEqual([])
  })
  it('no mb-glow', () => {
    expect(ALL.filter((f) => /mb-glow/.test(readFileSync(f, 'utf8')))).toEqual([])
  })
})

describe('timing.ts and ui/shots.ts', () => {
  it('every timing constant carries its owning section', () => {
    for (const [name, v] of Object.entries(TIMING)) {
      expect(v.ds, name).toMatch(/DS §|\.md §|RULINGS/)
      expect(v.ms, name).toBeGreaterThan(0)
    }
  })
  it('every shot row carries its owning section and its lite field', () => {
    for (const r of SHOT_ROWS) {
      expect(r.ds, r.id).toMatch(/DS §|\.md|RULINGS/)
      expect(['full', 'short', 'end'], r.id).toContain(r.lite)
      expect(r.full || r.short, r.id).toBeTruthy()
    }
  })
  it('one row per shot part, ids unique', () => {
    const ids = SHOT_ROWS.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(['H1.add', 'H1.cancel', 'H2.bloom', 'H2.node', 'H2.zero', 'H2.combine3d', 'H3.forms', 'H3.apart', 'H4', 'H5.morph', 'H5.pick', 'H5.swap', 'H6.leave', 'H6.order', 'H7', 'H7.magnet', 'H8.rank', 'H8.length', 'H9', 'H9.chips', 'H9.again', 'H9.lead', 'H10', 'H-BOND'])
  })
  it('beats in order from 0; a full at most 2400 ms and a short at most 900 ms; H10 the one exception (2640, chain 2960, cap 3000)', () => {
    for (const r of SHOT_ROWS) {
      const tables: [string, BeatTable | undefined][] = [['full', r.full], ['short', r.short], ...Object.entries(r.variants ?? {}).map(([k, t]): [string, BeatTable] => [`full ${k}`, t])]
      for (const [version, table] of tables) {
        if (!table) continue
        const v = version.startsWith('full') ? 'full' : 'short'
        const problems = beatProblems(r.id, v, table)
        if (OVER_CAP[r.id] && v === 'short') expect(problems.filter((p) => !p.includes('cap')), r.id).toEqual([])
        else expect(problems, `${r.id} ${version}`).toEqual([])
      }
    }
    const h10 = SHOT_ROWS.find((r) => r.id === 'H10')!.full!
    const lead = SHOT_ROWS.find((r) => r.id === 'H9.lead')!.full!
    expect(h10.end).toBe(2640)
    expect(lead.end + h10.end).toBe(2960)
    expect(lead.end + h10.end).toBeLessThanOrEqual(3000)
  })
  it('the over-cap list holds only rows the lead has been told about', () => {
    expect(Object.keys(OVER_CAP)).toEqual(['H2.combine3d'])
  })
})
