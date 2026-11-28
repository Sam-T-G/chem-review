// The 3D shape card's pure half (M-3D; plan board-and-sim.md §8.3 to §8.5, §8.7, platform.md §7): the drawn shapes of
// each level as the slides draw them (S18, S19), the flat poster each card opens on, the words the card shows under the
// masks (MO7, §5.3, §8.3), when the card may open at all, and the combine's beat times kept equal to the shot row.
import { describe, expect, it } from 'vitest'

import type { LevelId } from '../src/chem/mo'
import { initialState, type State } from '../src/modules/mo/actions'
import { cardBlocked, cardWords, combineBeats, levelCount, SHOW_3D, shownOrbital } from '../src/modules/mo/orbital3d/card'
import { aoPairFit, aoPairSvg, dotSpot, lobeOutline, markOf, nodePlanes, posterFit, posterSvg, posterTagSpots, project, SHAPES, signAt, signSize, START, TAG_BAND, type Lobe } from '../src/modules/mo/orbital3d/shapes'
import { TIMING } from '../src/modules/mo/timing'
import { shotRow } from '../src/modules/mo/ui/shots'
import * as words from '../src/modules/mo/words'

const LEVELS: LevelId[] = ['sigma1s', 'sigma1s-star', 'sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p', 'pi2p-star', 'sigma2p-star']

const at = (over: Partial<State>): State => ({ ...initialState('lessons'), ...over })
const allText = (w: ReturnType<typeof cardWords>) => [w.title, w.line, w.aoRow].join(' | ')

describe('the shapes (board-and-sim.md §8.4)', () => {
  it('has every level, and a node where the table puts one', () => {
    for (const id of LEVELS) expect(SHAPES[id], id).toBeTruthy()
    // σ* and π* have a node plane between the nuclei; π and π* the plane through the axis; σ bonding none
    expect(SHAPES['sigma1s'].nodes).toEqual([])
    expect(SHAPES['sigma2s'].nodes).toEqual([])
    expect(SHAPES['sigma2p'].nodes).toEqual([])
    expect(SHAPES['sigma1s-star'].nodes).toEqual(['between'])
    expect(SHAPES['sigma2s-star'].nodes).toEqual(['between'])
    expect(SHAPES['sigma2p-star'].nodes).toEqual(['between'])
    expect(SHAPES['pi2p'].nodes).toEqual(['axis'])
    expect([...SHAPES['pi2p-star'].nodes].sort()).toEqual(['axis', 'between'])
  })
  it('draws the lobe counts and signs of S18 and S19', () => {
    const signs = (id: LevelId) => SHAPES[id].mo.map((l) => l.sign)
    expect(signs('sigma2s')).toEqual([1]) // one oval, one color
    expect(signs('sigma2s-star').sort()).toEqual([-1, 1]) // two halves, two colors
    expect(SHAPES['sigma2p'].mo).toHaveLength(3) // a large oval and a small lobe outside each nucleus
    expect(SHAPES['sigma2p-star'].mo).toHaveLength(4)
    expect(signs('pi2p').sort()).toEqual([-1, 1]) // top one color, bottom the other
    expect(SHAPES['pi2p-star'].mo).toHaveLength(4)
    // the large σ2p oval is one sign and its two small lobes the other
    const [big, ...small] = [...SHAPES['sigma2p'].mo].sort((a, b) => b.len * b.wid - a.len * a.wid)
    expect(small.every((l) => l.sign === -big!.sign)).toBe(true)
  })
  it('crosses the node between the nuclei with a sign change, and never on a bonding σ', () => {
    for (const id of LEVELS) {
      const s = SHAPES[id]
      const left = s.mo.filter((l) => signAt(l)[0] < -0.01)
      const right = s.mo.filter((l) => signAt(l)[0] > 0.01)
      if (!s.nodes.includes('between') || id.startsWith('pi')) continue
      // the lobes nearest the middle on each side have opposite signs
      const near = (ls: typeof left) => ls.reduce((a, b) => (Math.abs(signAt(a)[0]) < Math.abs(signAt(b)[0]) ? a : b))
      expect(near(left).sign, id).toBe(-near(right).sign)
    }
  })
  it('makes each level from the two atoms’ orbitals it names', () => {
    expect(SHAPES['sigma1s'].ao).toBe('1s')
    expect(SHAPES['sigma2s-star'].ao).toBe('2s')
    expect(SHAPES['pi2p-star'].ao).toBe('2p')
    // the starting atomic orbitals: one piece set on each nucleus, out of phase for an antibonding level
    for (const id of LEVELS) {
      const aos = SHAPES[id].aos
      expect(aos.some((l) => l.atom === 'left') && aos.some((l) => l.atom === 'right'), id).toBe(true)
    }
  })
  it('gives each lobe a closed outline', () => {
    for (const id of LEVELS)
      for (const l of [...SHAPES[id].mo, ...SHAPES[id].aos]) {
        const pts = lobeOutline(l, 24)
        expect(pts.length, id).toBeGreaterThan(20)
        expect(pts.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) < 1.6 && Math.abs(y) < 1)).toBe(true)
      }
  })
})

/** Each lobe as "<where>:<sign>": where = the side its mark sits on (L, R or C for the middle) and the way the lobe
 *  points (out, in, up, down, or - for an oval around its center). Typed by hand from S18 and S19 (board-and-sim.md
 *  §8.4), not read from shapes.ts: the + and − of each picture (review M-3D code finding 4). */
function where(l: Lobe): string {
  const side = l.x < -0.01 ? 'L' : l.x > 0.01 ? 'R' : 'C'
  if (l.kind === 'ball' && Math.abs(l.y) < 0.01) return `${side}:-`
  if (l.kind === 'ball') return `${side}:${l.y > 0 ? 'up' : 'down'}`
  const dx = Math.cos((l.angle * Math.PI) / 180)
  const dy = Math.sin((l.angle * Math.PI) / 180)
  if (Math.abs(dy) > Math.abs(dx)) return `${side}:${dy > 0 ? 'up' : 'down'}`
  const out = (side === 'L' && dx < 0) || (side === 'R' && dx > 0)
  return `${side}:${out ? 'out' : 'in'}`
}
const signsOf = (ls: readonly Lobe[]) => Object.fromEntries(ls.map((l) => [where(l), l.sign]))
const HAND: Record<LevelId, { aos: Record<string, 1 | -1>; mo: Record<string, 1 | -1> }> = {
  // S18 "Add": two s orbitals of one sign make one oval of that sign
  sigma1s: { aos: { 'L:-': 1, 'R:-': 1 }, mo: { 'C:-': 1 } },
  sigma2s: { aos: { 'L:-': 1, 'R:-': 1 }, mo: { 'C:-': 1 } },
  // S18 "Subtract": opposite signs make two halves, one of each sign, flat faces toward the node
  'sigma1s-star': { aos: { 'L:-': 1, 'R:-': -1 }, mo: { 'L:out': 1, 'R:out': -1 } },
  'sigma2s-star': { aos: { 'L:-': 1, 'R:-': -1 }, mo: { 'L:out': 1, 'R:out': -1 } },
  // S19 σpx: the facing lobes agree (+ and +); the big middle oval is +, the small outer lobes −
  sigma2p: { aos: { 'L:in': 1, 'L:out': -1, 'R:in': 1, 'R:out': -1 }, mo: { 'C:-': 1, 'L:out': -1, 'R:out': -1 } },
  // S19 σ*px: the facing lobes disagree; each atom keeps a big outer lobe and a small inner one, alternating
  'sigma2p-star': { aos: { 'L:in': 1, 'L:out': -1, 'R:in': -1, 'R:out': 1 }, mo: { 'L:out': -1, 'L:in': 1, 'R:in': -1, 'R:out': 1 } },
  // S19 πp: top lobes agree (+), bottom lobes agree (−): one long + lobe above, one long − below
  pi2p: { aos: { 'L:up': 1, 'L:down': -1, 'R:up': 1, 'R:down': -1 }, mo: { 'C:up': 1, 'C:down': -1 } },
  // S19 π*p: the right atom's p orbital is flipped; four lobes whose signs alternate across the node
  'pi2p-star': { aos: { 'L:up': 1, 'L:down': -1, 'R:up': -1, 'R:down': 1 }, mo: { 'L:up': 1, 'L:down': -1, 'R:up': -1, 'R:down': 1 } },
}

describe('the signs of every lobe, typed by hand from S18 and S19 (code finding 4)', () => {
  for (const id of LEVELS)
    it(id, () => {
      expect(signsOf(SHAPES[id].aos)).toEqual(HAND[id].aos)
      expect(signsOf(SHAPES[id].mo)).toEqual(HAND[id].mo)
      // one lobe per hand-typed place: two lobes at one place would hide in the map (code review r2)
      expect(SHAPES[id].aos.length, id).toBe(Object.keys(HAND[id].aos).length)
      expect(SHAPES[id].mo.length, id).toBe(Object.keys(HAND[id].mo).length)
    })
})

const dist = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])

describe('nothing covers a sign glyph (design r1: dots, nuclei)', () => {
  it('no electron dot, at any point of its loop, touches any lobe’s mark', () => {
    for (const id of LEVELS)
      for (const n of [1, 2])
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 24; k++) {
            const d = dotSpot(id, i, n, (k / 24) * 2 * Math.PI)
            for (const l of SHAPES[id].mo) expect(dist(d.at, signAt(l)), `${id} dot ${i} of ${n} at step ${k}`).toBeGreaterThan(signSize(l) / 2 + d.r)
          }
  })
  it('no dot loop runs over a nucleus (design r2: σ*2s)', () => {
    for (const id of LEVELS)
      for (const n of [1, 2])
        for (let i = 0; i < n; i++) {
          const d = dotSpot(id, i, n, 0)
          for (const nx of [-0.5, 0.5]) expect(dist(d.loop.c, [nx, 0]), `${id} dot ${i} of ${n}`).toBeGreaterThan(d.r + 0.06 + d.loop.rad)
        }
  })
  it('a mark is never under 10 px: a lobe too small for it gets the mark just outside its tip (design r2)', () => {
    // at 300 px wide a model unit is about 115 px, so 10 px is 0.087 units; on a phone canvas about 0.07
    for (const min of [0.07, 0.087, 0.12])
      for (const id of LEVELS)
        for (const l of [...SHAPES[id].mo, ...SHAPES[id].aos]) {
          const m = markOf(l, min)
          expect(m.size, id).toBeGreaterThanOrEqual(min)
          if (!m.outside) expect(m.size, `${id} ${where(l)}`).toBeLessThanOrEqual(0.75 * Math.min(l.wid, l.len) + 1e-9)
          else expect(dist(m.at, [l.x, l.y]), `${id} ${where(l)}`).toBeGreaterThan(l.len)
        }
  })
  it('node planes are sized from the MO lobes, never far past them (design r2)', () => {
    for (const id of LEVELS)
      for (const p of nodePlanes(id)) {
        const ys = SHAPES[id].mo.flatMap((l) => lobeOutline(l, 16).map(([, y]) => Math.abs(y)))
        const top = Math.max(...p.corners.map(([, y]) => Math.abs(y)))
        if (p.kind === 'between') expect(top, id).toBeLessThanOrEqual(1.1 * Math.max(...ys) + 1e-9)
      }
  })
  it('no nucleus sits on a mark, at the start or at the end', () => {
    for (const id of LEVELS)
      for (const l of [...SHAPES[id].mo, ...SHAPES[id].aos])
        for (const nx of [-0.5, 0.5]) expect(dist([nx, 0], signAt(l)), `${id} ${where(l)}`).toBeGreaterThan(signSize(l) / 2 + 0.035)
  })
})

describe('the poster (platform.md §7 "Poster first")', () => {
  it('the start poster shows only the two atoms’ orbitals, apart: no MO lobe, no node (code finding 1, design r1)', () => {
    for (const id of LEVELS) {
      const svg = posterSvg(id, { variant: 'start', sep: START.full })
      expect(svg, id).not.toMatch(/mo-lobe-node/)
      expect((svg.match(/class="mo-lobe mo-lobe-(plus|minus)"/g) ?? []).length, id).toBe(SHAPES[id].aos.length)
      expect((svg.match(/class="mo-lobe-sign mo-lobe-sign-(plus|minus)"/g) ?? []).length, id).toBe(SHAPES[id].aos.length)
      // the finished MO's own outline never appears in the start poster
      const end = posterSvg(id)
      for (const d of end.match(/class="mo-lobe mo-lobe-[a-z]+" d="[^"]+"/g) ?? []) expect(svg.includes(d), id).toBe(false)
    }
  })
  it('every lobe sits inside the poster’s view box with the tag band free under it, at desktop and phone sizes (code finding 9, design r2)', () => {
    for (const [w, h] of [[300, 200], [390, 180], [220, 160]] as const)
      for (const id of LEVELS)
        for (const v of [{ variant: 'end' as const, sep: 0 }, { variant: 'start' as const, sep: START.full }, { variant: 'start' as const, sep: START.short }]) {
          const { box, k } = posterFit(id, v.variant, v.sep, w, h)
          const lobes = v.variant === 'end' ? SHAPES[id].mo : SHAPES[id].aos.map((l) => ({ ...l, x: l.x + (l.atom === 'left' ? -v.sep : v.sep) }))
          let lowest = Infinity
          for (const l of lobes)
            for (const [x0, y0] of lobeOutline(l, 24)) {
              const [x, y] = project(x0, y0)
              lowest = Math.min(lowest, y)
              expect(x, `${id} ${v.variant}`).toBeGreaterThanOrEqual(box.x)
              expect(x, `${id} ${v.variant}`).toBeLessThanOrEqual(box.x + box.w)
              expect(-y, `${id} ${v.variant}`).toBeGreaterThanOrEqual(box.y)
            }
          // the tag band: from the lowest lobe point to the box's foot is at least TAG_BAND px
          expect((box.y + box.h - -lowest) * k, `${id} ${v.variant} ${w}x${h}`).toBeGreaterThanOrEqual(TAG_BAND - 0.5)
          const tags = posterTagSpots(id, v.variant, v.sep, w, h)
          expect(tags.y + 22, `${id} tag inside the stage`).toBeLessThanOrEqual(h + 0.5)
        }
  })
  it('the AO pair row draws both atoms’ orbitals small with their marks, for every tier (design r1)', () => {
    for (const id of LEVELS) {
      const svg = aoPairSvg(id)
      expect(svg, id).toMatch(/class="mo-lobe-sum mo-lobe-sum-plus"/)
      // at most 44 px tall: PM-2026-11-28-m3d also caps the row's width, so a wide pair is shorter
      expect(Number(/height="([\d.]+)"/.exec(svg)?.[1]), id).toBeLessThanOrEqual(44)
      expect((svg.match(/class="mo-lobe-sign mo-lobe-sign-(plus|minus)"/g) ?? []).length, id).toBe(SHAPES[id].aos.length)
      expect((svg.match(/class="mo-lobe mo-lobe-minus"/g) ?? []).length, id).toBe(SHAPES[id].aos.filter((l) => l.sign === -1).length)
    }
  })
  it('draws the finished MO in the phase classes with a + or − mark on each lobe', () => {
    for (const id of LEVELS) {
      const svg = posterSvg(id)
      const lobes = SHAPES[id].mo
      expect((svg.match(/class="mo-lobe mo-lobe-plus"/g) ?? []).length, id).toBe(lobes.filter((l) => l.sign === 1).length)
      expect((svg.match(/class="mo-lobe mo-lobe-minus"/g) ?? []).length, id).toBe(lobes.filter((l) => l.sign === -1).length)
      expect((svg.match(/class="mo-lobe-sign mo-lobe-sign-plus"/g) ?? []).length, id).toBe(lobes.filter((l) => l.sign === 1).length)
      expect((svg.match(/class="mo-lobe-sign mo-lobe-sign-minus"/g) ?? []).length, id).toBe(lobes.filter((l) => l.sign === -1).length)
      expect((svg.match(/class="mo-lobe-node"/g) ?? []).length, id).toBe(SHAPES[id].nodes.length)
      // no raw color: the colors are the token classes in mo.css
      expect(svg).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i)
      expect(svg).toMatch(/^<svg [^>]*aria-hidden="true"/)
    }
  })
})

describe('the card words (board-and-sim.md §8.3, §8.5, §8.7; MO7)', () => {
  const free = at({ mode: 'build', species: 'o2' })
  it('names the level and its kind once G4.1 is behind the student', () => {
    const w = cardWords(free, 'sigma2s-star', words)
    expect(w.title).toBe('σ*2s: antibonding')
    expect(w.line).toBe(words.text('w.shape3d.sa', { ao: '2s', lvl: 'σ*2s' }))
    expect(cardWords(free, 'sigma2p', words).line).toBe(words.text('w.shape3d.pb'))
    expect(cardWords(free, 'pi2p-star', words).title).toBe('π*2p: antibonding')
  })
  it('adds the twin line on a π level', () => {
    expect(cardWords(free, 'pi2p', words).line).toContain(words.text('w.shape3d.twin', { lvl: 'π2p' }))
  })
  it('says Empty for an empty level once electrons are on the board', () => {
    const filled = at({ mode: 'build', species: 'o2', board: { placed: { sigma2s: ['up', 'down'] }, owner: {}, marks: [], selected: null, bank: 0 } })
    expect(cardWords(filled, 'sigma2p-star', words).line).toContain(words.text('w.shape3d.empty', { lvl: 'σ*2p', S: 'O2' }))
    expect(cardWords(filled, 'sigma2s', words).line).not.toContain('Empty')
    // before any electron is placed, nothing says Empty
    expect(cardWords(free, 'sigma2p-star', words).line).not.toContain('Empty')
  })
  it('before G4.1 is answered: the name only, and the source line', () => {
    // L4 asks G4.1; the student is on G3
    const early = at({ lesson: 'L4', step: 'G3', species: 'o2' })
    const w = cardWords(early, 'sigma2s-star', words)
    expect(w.title).toBe('σ*2s')
    expect(w.line).toBe(words.text('w.shape3d.source', { ao: '2s' }))
    expect(allText(w)).not.toMatch(/bonding|antibonding|node|hold the atoms/)
    // L3 never asks G4: the full words
    expect(cardWords(at({ lesson: 'L3', step: 'G3', species: 'h2' }), 'sigma1s-star', words).title).toBe('σ*1s: antibonding')
  })
  it('while G4.1 is open the card does not open', () => {
    expect(cardBlocked(at({ lesson: 'L4', step: 'G4.1', species: 'o2' }))).toBe(true)
    expect(cardBlocked(at({ lesson: 'L4', step: 'G4.2', species: 'o2' }))).toBe(false)
    expect(cardBlocked(free)).toBe(false)
  })
  it('a masked count is absent: no dots, no Empty; the kind word stays unless it is the open answer (lead ruling, finding 8)', () => {
    const board = { placed: { sigma2s: ['up', 'down'] as const }, owner: {}, marks: [], selected: null, bank: 0 }
    const masked = at({ mode: 'build', species: 'o2', board, masked: ['bonding', 'antibonding', 'unpaired'] })
    const w = cardWords(masked, 'sigma2p-star', words)
    expect(allText(w)).not.toMatch(/Empty/)
    expect(w.dots).toBe(false)
    // 'bonding' and 'antibonding' mask G4.2's counts (board-and-sim.md §5.3), not the kind of a level
    expect(w.title).toBe('σ*2p: antibonding')
    expect(w.frozen).toBe(false)
    // a bonding count masked hides the dots of a bonding level only
    const g42 = at({ mode: 'build', species: 'o2', board, masked: ['bonding'] })
    expect(cardWords(g42, 'sigma2s', words).dots).toBe(false)
    expect(cardWords(g42, 'sigma2s-star', words).dots).toBe(true)
    // predict mode: the title shows only the atomic orbitals, and the card is frozen
    const predict = cardWords(at({ mode: 'build', species: 'o2', masked: ['labels'] }), 'sigma2s', words)
    expect(predict.title).toBe('2s + 2s')
    expect(predict.predict).toBe(true)
    expect(predict.frozen).toBe(true)
    expect(allText(predict)).not.toMatch(/bonding|antibonding|σ/)
  })
})

describe('the electrons the card shows (board-and-sim.md §8.3)', () => {
  it('reads the board: the left orbital of a π pair, a σ level’s one orbital', () => {
    expect(shownOrbital('pi2p')).toBe('pi2p-y')
    expect(shownOrbital('sigma2p-star')).toBe('sigma2p-star')
    const placed = { 'pi2p-y': ['up'], 'pi2p-z': ['up'], sigma2s: ['up', 'down'] } as const
    expect(levelCount(placed, 'pi2p')).toBe(2)
    expect(levelCount(placed, 'sigma2s')).toBe(2)
    expect(levelCount(placed, 'sigma2p')).toBe(0)
  })
})

describe('the combine beats (board-and-sim.md §8.5; lead ruling: short 1250 ms is a named exception)', () => {
  it('equal the H2.combine3d row of ui/shots.ts, so the card and the shot table never drift apart', () => {
    const row = shotRow('H2', 'combine3d')!
    expect(combineBeats('short')).toEqual(row.short)
    expect(combineBeats('full')).toEqual(row.full)
    expect(TIMING.combineShort.ms).toBe(1250)
  })
})

describe('the 3D switch (PM-2026-11-28-m3d)', () => {
  it('is off: the card opens the flat poster until M-3D-R passes its gate and Sam has seen it on his phone', () => {
    expect(SHOW_3D).toBe(false)
  })
})

/** Whether a point lies inside a closed outline (ray casting). */
function inside([px, py]: readonly [number, number], poly: readonly (readonly [number, number])[]): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!
    const [xj, yj] = poly[j]!
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

describe('the AO row (PM-2026-11-28-m3d land patch 3)', () => {
  it('stays under 45% of the stage and 150 px wide, and 44 px tall', () => {
    for (const id of LEVELS)
      for (const stage of [300, 390, 220]) {
        const fit = aoPairFit(id, 44, Math.min(0.45 * stage, 150))
        expect(fit.w, `${id} at ${stage}`).toBeLessThanOrEqual(Math.min(0.45 * stage, 150) + 0.5)
        expect(fit.h, id).toBeLessThanOrEqual(44 + 0.5)
      }
  })
  it('keeps each mark and its halo inside its lobe, off the nucleus, or just outside a lobe too small for 10 px', () => {
    for (const id of LEVELS)
      for (const stage of [300, 390, 220]) {
        const fit = aoPairFit(id, 44, Math.min(0.45 * stage, 150))
        for (const m of fit.marks) {
          // the glyph box with its halo (1.5 px each side), in model units
          const h = m.size / 2 + 1.5 / fit.k
          const corners = [[m.at[0] - h, m.at[1] - h], [m.at[0] + h, m.at[1] - h], [m.at[0] + h, m.at[1] + h], [m.at[0] - h, m.at[1] + h]] as const
          if (m.outside) expect(corners.some((c) => inside(c, m.outline)), `${id} outside mark clear of its lobe`).toBe(false)
          else expect(corners.every((c) => inside(c, m.outline)), `${id} ${where(m.lobe)} at ${stage}: mark inside its lobe`).toBe(true)
          expect(m.size * fit.k, `${id} mark at least 10 px`).toBeGreaterThanOrEqual(10 - 1e-6)
          // never on its nucleus
          expect(dist(m.at, m.nucleus) > h + 0.04 || m.lobe.kind !== 'ball', `${id} mark off the nucleus`).toBe(true)
        }
      }
  })
})
