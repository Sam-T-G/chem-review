// The `mo-motion` scan (DESIGN-SPEC §7.5; plan platform.md §9.1 `tests/mo-motion.test.ts` row) over
// src/modules/mo/** (the kit and tokens.ts are outside it): curves only from the tokens, no raw duration outside
// timing.ts and ui/shots.ts, the scanner itself tested on planted strings (gate n1), every timing constant and
// shot row naming its owning section, the shot rows' beats and caps (RULINGS m12, R3X-06), and no keyframe or
// WAAPI call on DS §6.3's never-animated list.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

import { createMotion, curveOf, type MotionEnv } from '../src/kit/motion'
import { beatProblems, createShots, pushInAt, pushInPose, SHOT, type BeatTable } from '../src/kit/shot'
import { motion } from '../src/theme/tokens'
import { initialState } from '../src/modules/mo/actions'
import { TIMING } from '../src/modules/mo/timing'
import { cameraMove, cameraOf, createDirector } from '../src/modules/mo/ui/director'
import { OVER_CAP, SHOT_ROWS, shotRow } from '../src/modules/mo/ui/shots'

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

// ---- R2 (MO rethink, the stage and camera; plan/rethink/DIRECTION.md §3.2, §4 M1, M5, M6, M8; docs/mo-rethink/SEAMS.md)
function r2Clock() {
  let time = 1000
  let queue: ((t: number) => void)[] = []
  const env: MotionEnv = { now: () => time, raf: (cb) => queue.push(cb) }
  return {
    env,
    now: () => time,
    frame(ms: number) {
      time += ms
      const q = queue
      queue = []
      for (const cb of q) cb(time)
    },
  }
}

describe('R2: the beat tables typed from DIRECTION.md §4 M6 and M8 (SEAMS.md)', () => {
  it('H-BOND on the board: n = 2 A 0, B 400, C 1090, D 1450, end 1950; n = 1 ends 1880; n = 3 ends 2020', () => {
    const r = shotRow('H-BOND', null)!
    expect(r.variants).toEqual({
      '1': { A: 0, B: 400, C: 1020, D: 1380, end: 1880 },
      '2': { A: 0, B: 400, C: 1090, D: 1450, end: 1950 },
      '3': { A: 0, B: 400, C: 1160, D: 1520, end: 2020 },
    })
    expect(r.full).toEqual(r.variants!['1'])
    expect(r.pushIn).toBe(true)
    expect(r.spotlight).not.toBe(false)
  })
  it('H3.forms plays the same staging as one stick', () => {
    expect(shotRow('H3', 'forms')!.full).toEqual({ A: 0, B: 400, C: 1020, D: 1380, end: 1880 })
    expect(shotRow('H3', 'forms')!.pushIn).toBe(true)
  })
  it('H9: A 0 to 320, the pivot from 320 (B), C at 1820, the end at 2400; the pivot ends before C', () => {
    const h9 = shotRow('H9', 'main')!.full!
    expect(h9).toMatchObject({ A: 0, B: 320, C: 1820, end: 2400 })
    expect(h9.B + motion.t.pivot).toBe(1570)
    expect(h9.B + motion.t.pivot).toBeLessThan(h9.C)
    expect(TIMING.h9Wait.ms).toBe(h9.B)
  })
})

describe('R2: the generalized push-in (kit shot.ts pushInAt, pushInPose)', () => {
  const H5: BeatTable = { A: 0, B: 400, C: 1150, D: 1500, end: 2400 }
  it("1.1 on desktop and 1.05 on a phone (Sam's answers 2026-12-09, Turn + small zoom); the kit's default stays scale.pushIn", () => {
    expect(SHOT.pushDesk).toBe(1.1)
    expect(SHOT.pushPhone).toBe(1.05)
    expect(SHOT.tipBond).toBe(12)
    expect(pushInAt(1500, H5)).toBeCloseTo(motion.scale.pushIn, 9)
    expect(pushInAt(1500, H5, undefined, 1.1)).toBeCloseTo(1.1, 9)
  })
  it('the tilt moves with the scale on one curve, both at rest together', () => {
    const top = pushInPose(1500, H5, { scale: 1.1, tilt: 12 })
    expect(top.scale).toBeCloseTo(1.1, 9)
    expect(top.tilt).toBeCloseTo(12, 9)
    const mid = pushInPose(200, H5, { scale: 1.1, tilt: 12 })
    expect(mid.tilt / 12).toBeCloseTo((mid.scale - 1) / 0.1, 9)
    expect(mid.scale).toBeCloseTo(1 + 0.1 * curveOf(motion.ease.move)(0.5), 9)
    expect(pushInPose(1900, H5, { scale: 1.1, tilt: 12 })).toEqual({ scale: 1, tilt: 0 })
  })
  function film(desktop: boolean, name: string, live = false) {
    const c = r2Clock()
    const m = createMotion(c.env)
    const wrapper = { style: { transform: '', willChange: '', transformOrigin: '' } }
    const seen = { scale: 1, tilt: 0, tips: [] as number[], origins: new Set<string>(), dimmed: 0 }
    const groups = [{ style: { opacity: '' } }]
    const d = createDirector({
      motion: m,
      now: c.now,
      feel: () => {},
      desktop: () => desktop,
      camera: { wrapper: () => wrapper, origin: () => '10px 20px', tip: (deg) => seen.tips.push(deg), dimmed: () => groups, live: () => live },
    })
    const row = shotRow(name.split('.')[0] as never, name.includes('.') ? name.split('.')[1]! : name === 'H-BOND' ? null : 'main')!
    void d.play({ play: row.shot, part: row.part, version: 'full', cuts: 'none' })
    while (d.running()) {
      c.frame(16)
      const sc = /scale\(([\d.]+)\)/.exec(wrapper.style.transform)
      if (sc) seen.scale = Math.max(seen.scale, parseFloat(sc[1]!))
      if (wrapper.style.transformOrigin) seen.origins.add(wrapper.style.transformOrigin)
      if (groups[0]!.style.opacity) seen.dimmed = Math.max(seen.dimmed, 1 - parseFloat(groups[0]!.style.opacity))
    }
    return { seen, wrapper, groups }
  }
  it('H5.morph, H6.leave and H7 push in on the director: 1.1 desktop, 1.05 phone, from the subject, back to rest', () => {
    for (const name of ['H5.morph', 'H6.leave', 'H7']) {
      const desk = film(true, name)
      expect(desk.seen.scale, name).toBeCloseTo(1.1, 3)
      expect([...desk.seen.origins], name).toEqual(['10px 20px'])
      expect(desk.wrapper.style, name).toEqual({ transform: '', willChange: '', transformOrigin: '' })
      expect(desk.seen.tips, name).toEqual([])
      expect(film(false, name).seen.scale, name).toBeCloseTo(1.05, 3)
    }
  })
  it('M6 (H-BOND): the board tips 12° while it pushes in, the rest dims to 0.45, all back at rest', () => {
    const f = film(true, 'H-BOND')
    expect(f.seen.scale).toBeCloseTo(1.1, 3)
    expect(Math.max(...f.seen.tips)).toBeCloseTo(12, 1)
    expect(f.seen.tips[f.seen.tips.length - 1]).toBe(0)
    expect(f.seen.dimmed).toBeCloseTo(1 - SHOT.dim, 2)
    expect(f.groups[0]!.style.opacity).toBe('')
  })
  it("a phone keeps M6 in the panel head: no tip, dim or push-in on its board (Sam's answers 2026-12-11)", () => {
    const f = film(false, 'H-BOND')
    expect(f.seen.scale).toBe(1)
    expect(f.seen.tips).toEqual([])
    expect(f.seen.dimmed).toBe(0)
  })
  it('no push-in starts while a cue target on the board takes input (DIRECTION.md §3.2)', () => {
    expect(film(true, 'H7', true).seen.scale).toBe(1)
  })
  it('Lite: no push-in (applyCuts)', () => {
    const c = r2Clock()
    const wrapper = { style: { transform: '', willChange: '' } }
    let max = 1
    const shots = createShots(createMotion(c.env), c.now, { wrapper: () => wrapper, pushTo: () => ({ scale: 1.1 }) })
    void shots.play({ name: 'H7', version: 'full', cuts: 'lite', beats: { A: 0, B: 400, C: 1500, D: 1900, end: 2400 }, pushIn: true })
    while (shots.running()) {
      c.frame(16)
      const sc = /scale\(([\d.]+)\)/.exec(wrapper.style.transform)
      if (sc) max = Math.max(max, parseFloat(sc[1]!))
    }
    expect(max).toBe(1)
  })
})

describe('R2: the camera view rule and its moves (SEAMS.md "The camera contract")', () => {
  const base = initialState('lessons')
  it('atom view: the map, a closed gate, practice home and picker, free build locked; else the diagram view', () => {
    expect(cameraOf(base)).toBe('atom')
    expect(cameraOf({ ...base, lesson: 'L3', entry: 'h2', species: 'h2', step: 'G1a' } as never)).toBe('diagram')
    expect(cameraOf({ ...base, lesson: 'L3', entry: null, step: null, screen: null })).toBe('atom')
    expect(cameraOf({ ...base, lesson: 'L1', entry: null, step: null, screen: 'F1-1' })).toBe('diagram')
    expect(cameraOf({ ...base, mode: 'practice' }, 'home')).toBe('atom')
    expect(cameraOf({ ...base, mode: 'practice' }, 'picker')).toBe('atom')
    expect(cameraOf({ ...base, mode: 'practice' }, 'quiz')).toBe('diagram')
    expect(cameraOf({ ...base, mode: 'practice', entry: 'o2' })).toBe('diagram')
    expect(cameraOf({ ...base, mode: 'build' })).toBe('atom')
    expect(cameraOf({ ...base, mode: 'build', solved: ['L3'] })).toBe('diagram')
    expect(cameraOf({ ...base, mode: 'waves' })).toBe('diagram')
  })
  it('fix1: a level’s 3D card open is the diagram view on any tab; closed, the view is the tab’s again', () => {
    const build = { ...base, mode: 'build' as const }
    expect(cameraOf({ ...build, view: { ...build.view, shape: 'pi2p' } })).toBe('diagram')
    expect(cameraOf({ ...base, view: { ...base.view, shape: 'sigma2s' } })).toBe('diagram')
    expect(cameraOf({ ...build, view: { ...build.view, shape: null } })).toBe('atom')
    expect(cameraMove(build, { ...build, view: { ...build.view, shape: 'pi2p' } }, 'atom')).toEqual({ to: 'diagram', how: 'cut' })
  })
  it('the pivot plays once per molecule; from the map it follows the dive; the gate turns back on H9; a tab cuts', () => {
    const map = base
    const g1 = { ...base, lesson: 'L3', entry: 'h2', species: 'h2', step: 'G1a' } as typeof base
    expect(cameraMove(map, g1, 'atom')).toEqual({ to: 'diagram', how: 'dive' })
    expect(cameraMove(g1, { ...g1, step: 'G3' } as typeof base, 'diagram')).toBeNull()
    expect(cameraMove(g1, { ...g1, entry: 'he2', species: 'he2' }, 'diagram')).toEqual({ to: 'diagram', how: 'pivot' })
    expect(cameraMove(g1, { ...g1, entry: null, species: null, step: null }, 'diagram')).toEqual({ to: 'atom', how: 'h9' })
    expect(cameraMove(map, { ...map, mode: 'waves' }, 'atom')).toEqual({ to: 'diagram', how: 'cut' })
    expect(cameraMove(null, g1, 'atom')).toEqual({ to: 'diagram', how: 'pivot' })
  })
  it('the pivot is Lewis\'s lift: motion.t.pivot 1250 ms; the drop and the dive come first', () => {
    expect(motion.t.pivot).toBe(1250)
    expect(TIMING.pivotAfter.ms).toBe(660)
    expect(TIMING.dive.ms).toBe(SHOT.pushMin)
  })
})
