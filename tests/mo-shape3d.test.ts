// The 3D shape card's pure half (M-3D; plan board-and-sim.md §8.3 to §8.5, §8.7, platform.md §7): the drawn shapes of
// each level as the slides draw them (S18, S19), the flat poster each card opens on, the words the card shows under the
// masks (MO7, §5.3, §8.3), when the card may open at all, and the combine's beat times kept equal to the shot row.
import { describe, expect, it } from 'vitest'

import { levelText, type LevelId } from '../src/chem/mo'
import { OPEN_KIND } from '../src/modules/mo/practice/status'
import { initialState, type State } from '../src/modules/mo/actions'
import * as THREE from 'three'

import { cardBlocked, cardWords, combineAt, combineBeats, levelCount, SHOW_3D, shownOrbital } from '../src/modules/mo/orbital3d/card'
import { aimCamera } from '../src/modules/mo/orbital3d/scene'
import { aoPairFit, aoPairSvg, cardView, type CardVersion, DOT_Z, dotSpot, FOV, GLYPH, lobeOutline, lobeSurface, MARK_MIN, markOf, marksAt, nodePlanes, nucleiPx, posterSvg, posterTagSpots, projectPx, SHAPES, signAt, signSize, START, startPose, TAG, TAG_BAND, VIEW, type Lobe } from '../src/modules/mo/orbital3d/shapes'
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
            // the glyph with its paper halo (GLYPH.pad of it each side), and the dot with its ink rim (1.3 times its radius)
            for (const l of SHAPES[id].mo) expect(dist(d.at, signAt(l)), `${id} dot ${i} of ${n} at step ${k}`).toBeGreaterThan(signSize(l) * (0.5 + GLYPH.pad) + 1.3 * d.r)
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
          // just outside: past a drop's tip, or (an atom's s orbital) the whole glyph above its circle
          else expect(dist(m.at, [l.x, l.y]), `${id} ${where(l)}`).toBeGreaterThan(l.kind === 'ball' ? l.wid / 2 + m.size / 2 : l.len)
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
      const svg = posterSvg(id, { variant: 'start', version: 'full' })
      expect(svg, id).not.toMatch(/mo-lobe-node/)
      expect((svg.match(/class="mo-lobe mo-lobe-(plus|minus)"/g) ?? []).length, id).toBe(SHAPES[id].aos.length)
      expect((svg.match(/class="mo-lobe-sign mo-lobe-sign-(plus|minus)"/g) ?? []).length, id).toBe(SHAPES[id].aos.length)
      // the finished MO's own outline never appears in the start poster
      const end = posterSvg(id)
      for (const d of end.match(/class="mo-lobe mo-lobe-[a-z]+" d="[^"]+"/g) ?? []) expect(svg.includes(d), id).toBe(false)
    }
  })
  it('every lobe sits inside the poster’s stage with the tag band free under it, at desktop and phone sizes (code finding 9, design r2)', () => {
    for (const [w, h] of [[300, 200], [390, 180], [220, 160], [130, 230]] as const)
      for (const id of LEVELS)
        for (const version of ['short', 'full', 'end'] as CardVersion[]) {
          const v = cardView(id, version, w, h)
          const poses = version === 'end' ? [{ lobes: SHAPES[id].mo, cam: v.end }] : [{ lobes: SHAPES[id].aos.map((l) => ({ ...l, x: l.x + (l.atom === 'left' ? -v.start.sep : v.start.sep) })), cam: v.start }, { lobes: SHAPES[id].mo, cam: v.end }]
          for (const { lobes, cam } of poses) {
            let lowest = -Infinity
            for (const l of lobes)
              for (const p of lobeSurface(l)) {
                const [x, y] = projectPx(p, cam, w, h).at
                lowest = Math.max(lowest, y)
                expect(Math.abs(x - w / 2), `${id} ${version} ${w}x${h}`).toBeLessThanOrEqual((VIEW.fill * w) / 2 + 0.01)
                expect(y, `${id} ${version} ${w}x${h}`).toBeGreaterThanOrEqual(VIEW.edge * h - 0.01)
              }
            // the tag band: the tags sit under the lowest lobe point and inside the stage
            expect(v.tagY, `${id} ${version} ${w}x${h} tag under the model`).toBeGreaterThanOrEqual(lowest + TAG.gap - 0.01)
          }
          expect(v.tagY + TAG.h, `${id} tag inside the stage`).toBeLessThanOrEqual(h + 0.01)
          expect(h - (v.tagY + TAG.h), `${id} ${version} ${w}x${h} tag band`).toBeGreaterThanOrEqual(-0.01)
          const tags = posterTagSpots(id, version === 'end' ? 'end' : 'start', version, w, h)
          expect(tags.y, id).toBe(v.tagY)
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
  // W6 words review B2: mid-fill the student's half-built board is not the molecule, so "Empty" waits until the fill is
  // settled (in a lesson, from G4.1 on; in practice, while no fill, count or change part is open; free build always)
  it('says nothing about an empty level while the fill is still open (W6 words B2)', () => {
    const board = { placed: { sigma2s: ['up', 'down'] as const }, owner: {}, marks: [], selected: null, bank: 0 }
    const empty = words.text('w.shape3d.empty', { lvl: 'π*2p', S: 'O2' })
    for (const step of ['G1b', 'G2', 'G3c.move', 'G3c.dir', 'G3'] as const) expect(cardWords(at({ lesson: 'L10', step, species: 'o2', board }), 'pi2p-star', words).line, step).not.toContain('Empty')
    expect(cardWords(at({ lesson: 'L10', step: 'G4.2', species: 'o2', board }), 'pi2p-star', words).line).toContain(empty)
    // the practice sheet sets step G3 while its fill is open and G1b while its count is (practice/part.ts sync)
    for (const step of ['G1b', 'G3', null] as const) expect(cardWords(at({ mode: 'practice', lesson: null, step, species: 'o2', board }), 'pi2p-star', words).line, String(step)).not.toContain('Empty')
    expect(cardWords(at({ mode: 'practice', lesson: null, step: 'G4.3', species: 'o2', board }), 'pi2p-star', words).line).toContain(empty)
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
  // W6 code review 8: the two ways in say what opens. Off, the flat card: no "3D". The 3D words wait in the .3d rows,
  // and turning the switch on fails this test until the two rows take them (orbital3d/AGENTS.md 3D0)
  it('the F1-P button and free build\'s How-to line promise 3D only when the switch is on (W6 code 8)', () => {
    const lines = [words.text('w.f1-p.btn.3d'), words.text('w.shape3d.howto', { lvl: 'σ2s' })]
    for (const line of lines) expect(line.includes('3D'), line).toBe(SHOW_3D)
    expect(words.text('w.f1-p.btn.3d.3d' as words.WordId)).toMatch(/3D/)
    expect(words.text('w.shape3d.howto.3d' as words.WordId, { lvl: 'σ2s' })).toMatch(/3D/)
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
          // the glyph box with its halo (GLYPH.pad of the glyph each side, 2 px at the floor), in model units
          const h = m.size / 2 + GLYPH.pad * m.size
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

const SIZES = [[300, 200], [390, 180], [390, 260], [220, 160], [130, 230]] as const
const VERSIONS: CardVersion[] = ['short', 'full', 'first', 'end']

describe('the poster is the canvas’s frame (PM-2026-11-28-m3d D1)', () => {
  it('projectPx is the scene’s camera: every point lands where three.js puts it, at both tips and several distances', () => {
    const camera = new THREE.PerspectiveCamera(FOV, 1.5, 0.1, 50)
    const model = new THREE.Group()
    model.rotation.set(0, (VIEW.yaw * Math.PI) / 180, 0)
    model.updateMatrixWorld(true)
    const pts: [number, number, number][] = [[0, 0, 0], [0.5, 0, 0], [-1.05, 0, 0], [0.3, 0.6, -0.2], [-0.7, -0.4, 0.35], [0.9, 0.1, 0.45]]
    for (const [w, h] of SIZES)
      for (const tip of [VIEW.tip, 30])
        for (const d of [3.5, 5, 8]) {
          aimCamera(camera, { d, tip }, w, h)
          for (const p of pts) {
            const v = new THREE.Vector3(...p).applyMatrix4(model.matrixWorld).project(camera)
            const three = [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]
            const ours = projectPx(p, { d, tip }, w, h).at
            expect(Math.abs(ours[0] - three[0]!), `x ${p} ${w}x${h} tip ${tip} d ${d}`).toBeLessThan(0.01)
            expect(Math.abs(ours[1] - three[1]!), `y ${p} ${w}x${h} tip ${tip} d ${d}`).toBeLessThan(0.01)
          }
        }
  })
  it('the start poster draws the nuclei where the canvas’s first frame does, for every version (within 0.05 px)', () => {
    for (const [w, h] of SIZES)
      for (const id of LEVELS)
        for (const version of VERSIONS) {
          const variant = version === 'end' ? 'end' : 'start'
          const svg = posterSvg(id, { variant, version, w, h })
          const drawn = [...svg.matchAll(/class="mo-lobe-nucleus" cx="([-\d.]+)" cy="([-\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])])
          const v = cardView(id, version, w, h)
          const cam = variant === 'end' ? v.end : v.start
          const nx = 0.5 + (variant === 'start' ? startPose(version).sep : 0)
          const want = [projectPx([-nx, 0, 0], cam, w, h).at, projectPx([nx, 0, 0], cam, w, h).at]
          expect(drawn.length, id).toBe(2)
          drawn.forEach((p, i) => expect(Math.hypot(p[0]! - want[i]![0], p[1]! - want[i]![1]), `${id} ${version} ${w}x${h}`).toBeLessThan(0.05))
          expect(nucleiPx(id, variant, version, w, h), id).toEqual(want)
        }
  })
  it('the full version and predict mode start tipped 30°, from their own nuclei; the short one at 20° from half the way', () => {
    expect(startPose('full')).toEqual({ sep: START.full, tip: 30 })
    expect(startPose('first')).toEqual({ sep: START.full, tip: 30 })
    expect(startPose('short')).toEqual({ sep: START.short, tip: VIEW.tip })
    for (const id of LEVELS) for (const version of VERSIONS) expect(cardView(id, version, 300, 200).start.d, id).toBeGreaterThanOrEqual(cardView(id, version, 300, 200).end.d)
  })
})

describe('the + and − glyphs (PM-2026-11-28-m3d D3, D6)', () => {
  it('every glyph is at least 10 px cap to cap with a halo of at least 2 px each side, at the start and the end, at every size', () => {
    expect(GLYPH.pad * MARK_MIN).toBeGreaterThanOrEqual(2)
    for (const [w, h] of SIZES)
      for (const id of LEVELS)
        for (const version of ['short', 'full'] as CardVersion[]) {
          const v = cardView(id, version, w, h)
          const ao = marksAt(SHAPES[id].aos.map((l) => ({ ...l, x: l.x + (l.atom === 'left' ? -v.start.sep : v.start.sep) })), v.start, w, h)
          for (const m of [...ao, ...marksAt(SHAPES[id].mo, v.end, w, h)]) {
            expect(m.sizePx, `${id} ${version} ${w}x${h}`).toBeGreaterThanOrEqual(MARK_MIN - 1e-6)
            expect(GLYPH.pad * m.sizePx, id).toBeGreaterThanOrEqual(2 - 1e-6)
          }
        }
  })
  it('the poster draws each glyph at the sprite’s size and look: stroke and halo widths are GLYPH shares of its size', () => {
    for (const id of LEVELS) {
      const v = cardView(id, 'end', 300, 200)
      const want = marksAt(SHAPES[id].mo, v.end, 300, 200)
      const svg = posterSvg(id, { variant: 'end', version: 'end', w: 300, h: 200 })
      const halos = [...svg.matchAll(/class="mo-lobe-sign-halo" stroke-width="([\d.]+)"/g)].map((m) => Number(m[1]))
      const strokes = [...svg.matchAll(/class="mo-lobe-sign mo-lobe-sign-(?:plus|minus)" stroke-width="([\d.]+)"/g)].map((m) => Number(m[1]))
      expect(halos.length, id).toBe(want.length)
      want.forEach((m, i) => {
        expect(strokes[i], id).toBeCloseTo(GLYPH.stroke * m.sizePx, 2)
        // design m4: the halo is 20% of the glyph each side, held to 2 to 3 px
        expect(halos[i], id).toBeCloseTo(GLYPH.stroke * m.sizePx + 2 * haloPx(m.sizePx), 2)
      })
    }
  })
})

describe('the combine’s frames (card.ts combineAt; PM-2026-11-28-m3d D4, D5)', () => {
  const node = { from: TIMING.combineNodeFrom.ms, to: TIMING.combineNodeTo.ms }
  const at = (t: number, full: boolean, bonding: boolean) => combineAt(t, { b: combineBeats(full ? 'full' : 'short'), full, bonding, node, tipStart: full ? 30 : VIEW.tip })
  it('in the full version every lobe is still from C on: the dots beat moves only the dots (D4)', () => {
    const b = combineBeats('full')
    for (const bonding of [true, false])
      for (let t = b.C; t <= b.end; t += 20) {
        const f = at(t, true, bonding)
        expect(f.grow, `grow at ${t}`).toBeCloseTo(1, 6)
        expect(f.pull, `pull at ${t}`).toBeCloseTo(1, 6)
        expect(f.tip, `tip at ${t}`).toBeCloseTo(VIEW.tip, 6)
      }
    // an antibonding pair is pulled in during the morph and is back by C; a bonding overlap swells to 1.15 on the way
    expect(at(900, true, false).pull).toBeLessThan(1)
    expect(Math.max(...Array.from({ length: 36 }, (_, i) => at(500 + i * 20, true, true).grow))).toBeGreaterThan(1.14)
  })
  it('the short version settles in C, as §8.5 says', () => {
    expect(at(950, false, false).pull).toBeLessThan(1)
    expect(at(1250, false, false).pull).toBeCloseTo(1, 6)
  })
  it('one glyph per lobe in every frame: the atoms’ marks move onto the MO’s and hand over there (D5)', () => {
    for (const full of [true, false]) {
      const b = combineBeats(full ? 'full' : 'short')
      let handed = false
      for (let t = 0; t <= b.end; t += 5) {
        const f = at(t, full, true)
        // the atoms' marks show until the hand-over, then only the MO's: never both, never none
        if (f.moMarks) {
          handed = true
          expect(f.hand, `${t}`).toBeCloseTo(1, 6)
        } else expect(handed, `${t}: the atoms' marks never come back`).toBe(false)
      }
      expect(handed).toBe(true)
    }
    expect(combineAt(0, { b: null, full: false, bonding: true, node, tipStart: 20 })).toMatchObject({ grow: 1, pull: 1, moMarks: true, aoIn: 0, sep: 0 })
  })
})

describe('the card in practice (PM-2026-11-28-m3d D15, W6 give-away review)', () => {
  // W6 D15 ruling (package D, for the lead and learning to confirm): the kind word stays in practice. No practice part
  // asks which levels are bonding (OPEN_KIND has no G4.1 row), and every level's name on the board already carries the
  // kind: a star for antibonding, none for bonding. Hiding the word would hide nothing the name does not show.
  it('a practice sheet (lesson null, no G4.1 sort) shows the kind word, and the star in the name says the same', () => {
    const s = at({ mode: 'practice', lesson: null, step: 'G4.3', species: 'o2', masked: [] })
    const w = cardWords(s, 'sigma2s-star', words)
    expect(w.title).toMatch(/antibonding/)
    expect(cardBlocked(s)).toBe(false)
    for (const id of LEVELS) expect(levelText(id).includes('*'), id).toBe(!SHAPES[id].bonding)
    expect(Object.values(OPEN_KIND).flat()).not.toContain('G4.1')
  })
})

describe('the AO row’s + between the atoms (M-3D-R design: it never reads as a lobe’s sign)', () => {
  it('keeps at least 8 px clear of every lobe and every mark in the row', () => {
    for (const id of LEVELS)
      for (const stage of [300, 390, 130]) {
        const fit = aoPairFit(id, 44, Math.min(0.45 * stage, 150))
        const sumHalf = (MARK_MIN / fit.k) * 0.5 + haloPx(MARK_MIN) / fit.k
        for (const m of fit.marks) {
          expect((Math.abs(m.at[0]) - m.size * 0.5 - haloPx(m.size * fit.k) / fit.k - sumHalf) * fit.k, `${id} at ${stage}: mark`).toBeGreaterThanOrEqual(8 - 0.05)
          for (const [x] of m.outline) expect((Math.abs(x) - sumHalf) * fit.k, `${id} at ${stage}: lobe`).toBeGreaterThanOrEqual(8 - 0.05)
        }
      }
  })
})

/** The glyph's halo in px for a glyph `g` px cap to cap: 20% of it each side, never under 2 px nor over 3 px. */
const haloPx = (g: number) => Math.min(3, Math.max(2, GLYPH.pad * g))
const WIDE: [number, number][] = [[130, 200], [130, 253], [130, 230]]

describe('M-3D-R fix round 1: marks never pile up (design B2) and halos stay light (m4)', () => {
  /** Every pose's marks in stage px, with the projected node planes of the finished MO. */
  const poses = (id: LevelId, version: CardVersion, w: number, h: number) => {
    const v = cardView(id, version, w, h)
    const out = [{ name: 'end', marks: marksAt(SHAPES[id].mo, v.end, w, h), planes: nodePlanes(id).map((p) => p.corners.map((c) => projectPx(c, v.end, w, h).at)) }]
    if (version !== 'end') out.push({ name: 'start', marks: marksAt(SHAPES[id].aos.map((l) => ({ ...l, x: l.x + (l.atom === 'left' ? -v.start.sep : v.start.sep) })), v.start, w, h), planes: [] })
    return out
  }
  it('no two marks overlap, glyph and halo, in any pose, at every size and the 844x340 canvas', () => {
    for (const [w, h] of [...SIZES, ...WIDE])
      for (const id of LEVELS)
        for (const version of ['short', 'full', 'end'] as CardVersion[])
          for (const p of poses(id, version, w, h))
            p.marks.forEach((a, i) =>
              p.marks.slice(i + 1).forEach((b) => {
                const ra = a.sizePx / 2 + haloPx(a.sizePx)
                const rb = b.sizePx / 2 + haloPx(b.sizePx)
                const apart = Math.abs(a.px[0] - b.px[0]) >= ra + rb || Math.abs(a.px[1] - b.px[1]) >= ra + rb
                expect(apart, `${id} ${version} ${p.name} ${w}x${h}: marks at ${a.px.map(Math.round)} and ${b.px.map(Math.round)}`).toBe(true)
              }),
            )
  })
  it('no mark sits on a node plane of the finished MO', () => {
    for (const [w, h] of [...SIZES, ...WIDE])
      for (const id of LEVELS)
        for (const p of poses(id, 'end', w, h))
          for (const m of p.marks)
            for (const plane of p.planes) {
              // a plane seen nearly edge on is a band: the mark's center stays out of it and out of 3 px around it
              const near = plane.some((c, i) => {
                const d = plane[(i + 1) % plane.length]!
                const [x1, y1] = c
                const [x2, y2] = d
                const len = Math.hypot(x2 - x1, y2 - y1) || 1
                const t = Math.max(0, Math.min(1, ((m.px[0] - x1) * (x2 - x1) + (m.px[1] - y1) * (y2 - y1)) / len ** 2))
                return Math.hypot(m.px[0] - (x1 + t * (x2 - x1)), m.px[1] - (y1 + t * (y2 - y1))) < 3
              })
              expect(inside(m.px, plane) || near, `${id} ${w}x${h}: a mark at ${m.px.map(Math.round)} on a node plane`).toBe(false)
            }
  })
  it('the halo is 20% of the glyph each side, at least 2 px and at most 3 px, in the poster', () => {
    for (const id of LEVELS) {
      const v = cardView(id, 'end', 390, 260)
      const want = marksAt(SHAPES[id].mo, v.end, 390, 260)
      const svg = posterSvg(id, { variant: 'end', version: 'end', w: 390, h: 260 })
      const halos = [...svg.matchAll(/class="mo-lobe-sign-halo" stroke-width="([\d.]+)"/g)].map((m) => Number(m[1]))
      want.forEach((m, i) => expect(halos[i], id).toBeCloseTo(GLYPH.stroke * m.sizePx + 2 * haloPx(m.sizePx), 2))
    }
  })
})

describe('M-3D-R fix round 1: the AO row on the 844x340 card (design B1)', () => {
  it('draws every lobe at least 6 px across and every mark inside the row, at 110 px wide and up', () => {
    for (const id of LEVELS)
      for (const maxW of [110, 135, 150]) {
        const fit = aoPairFit(id, 44, maxW)
        for (const m of fit.marks) {
          expect(Math.min(m.lobe.wid, m.lobe.len) * fit.k, `${id} at ${maxW}: lobe across`).toBeGreaterThanOrEqual(6)
          const r = m.size / 2 + haloPx(m.size * fit.k) / fit.k
          expect(m.at[0] - r, id).toBeGreaterThanOrEqual(fit.box.x - 1e-6)
          expect(m.at[0] + r, id).toBeLessThanOrEqual(fit.box.x + fit.box.w + 1e-6)
          expect(-(m.at[1] + r), id).toBeGreaterThanOrEqual(fit.box.y - 1e-6)
          expect(-(m.at[1] - r), id).toBeLessThanOrEqual(fit.box.y + fit.box.h + 1e-6)
        }
        expect(fit.w, id).toBeLessThanOrEqual(maxW + 0.5)
      }
  })
})

describe('M-3D-R fix round 1: the poster lit as the canvas (design m3) and dots off the marks on screen (m6)', () => {
  it('the poster draws its nuclei under the lobes and fills each lobe with its lit gradient', () => {
    for (const id of LEVELS) {
      const svg = posterSvg(id, { variant: 'end', version: 'end', w: 300, h: 200 })
      expect(svg.indexOf('mo-lobe-nucleus'), id).toBeLessThan(svg.indexOf('class="mo-lobe mo-lobe-'))
      expect(svg, id).toMatch(/<radialGradient id="mo-lobe-lit-plus"/)
      expect(svg, id).toMatch(/<radialGradient id="mo-lobe-lit-minus"/)
    }
  })
  it('no drifting dot, with its ink rim, touches a mark’s halo as drawn in px, at every stage size', () => {
    for (const [w, h] of SIZES)
      for (const id of LEVELS) {
        const v = cardView(id, 'end', w, h)
        const marks = marksAt(SHAPES[id].mo, v.end, w, h)
        for (const n of [1, 2])
          for (let i = 0; i < n; i++)
            for (let k = 0; k < 48; k++) {
              const a = (k / 48) * 2 * Math.PI
              const d = dotSpot(id, i, n, a)
              const p = projectPx([d.at[0], d.at[1], DOT_Z * Math.sin(2 * a)], v.end, w, h)
              const rim = 1.3 * d.r * p.s
              // the glyph as drawn: one bar (−) or two (+), each a round-capped stroke under its paper halo
              for (const m of marks) {
                const sw = GLYPH.stroke * m.sizePx
                const half = (m.sizePx - sw) / 2
                const dx = Math.abs(p.at[0] - m.px[0])
                const dy = Math.abs(p.at[1] - m.px[1])
                const bar = Math.hypot(Math.max(0, dx - half), dy)
                const off = (m.sign === 1 ? Math.min(bar, Math.hypot(dx, Math.max(0, dy - half))) : bar) - (sw / 2 + haloPx(m.sizePx)) - rim
                expect(off, `${id} ${w}x${h} dot ${i} of ${n} at step ${k}: px clear of the mark at ${m.px.map(Math.round)}`).toBeGreaterThanOrEqual(1)
              }
              // and the dot's center stays in its lobe's body
              expect(inside(d.at, lobeOutline(d.lobe, 48)), `${id} dot ${i} of ${n} at step ${k} inside its lobe`).toBe(true)
            }
      }
  })
})

// W6 3R2 (PM-2026-12-07-m3dr §D): the desktop card never cuts a label in half. Each level name and AO label is either
// under the card whole or clear of it; the card moves the least it can, inside its bounds, to get there.
import { clearOfLabels } from '../src/modules/mo/orbital3d/card'
describe('the desktop card and the labels (W6 3R2)', () => {
  const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h })
  const cuts = (c: { x: number; y: number; w: number; h: number }, ls: { x: number; y: number; w: number; h: number }[]) =>
    ls.filter((l) => {
      const ix = Math.min(l.x + l.w, c.x + c.w) - Math.max(l.x, c.x)
      const iy = Math.min(l.y + l.h, c.y + c.h) - Math.max(l.y, c.y)
      return ix > 0 && iy > 0 && ix * iy < l.w * l.h
    })
  const bounds = { minX: 100, maxX: 400, minY: 50, maxY: 500 }
  it('a label across the right edge: the card moves left to clear it, or right to cover it, whichever is less', () => {
    const card = box(168, 300, 300, 260)
    const label = box(458, 600 - 300 + 300, 20, 16) // straddles x = 468
    const got = clearOfLabels(card, [label], bounds)
    expect(cuts({ ...card, ...got }, [label])).toEqual([])
    expect(Math.abs(got.x - card.x) + Math.abs(got.y - card.y)).toBeLessThanOrEqual(16)
  })
  it('a label across the top edge moves the card vertically when that is the smaller move', () => {
    const card = box(168, 300, 300, 260)
    const label = box(250, 295, 20, 16)
    const got = clearOfLabels(card, [label], bounds)
    expect(cuts({ ...card, ...got }, [label])).toEqual([])
    expect(got.x).toBe(card.x)
  })
  it('labels already whole or clear leave the card where it is', () => {
    const card = box(168, 300, 300, 260)
    expect(clearOfLabels(card, [box(200, 320, 20, 16), box(600, 320, 20, 16)], bounds)).toEqual({ x: 168, y: 300 })
  })
  it('stays inside its bounds even when a cut cannot be mended there', () => {
    const card = box(100, 50, 300, 260)
    const got = clearOfLabels(card, [box(92, 40, 20, 16)], { minX: 100, maxX: 100, minY: 50, maxY: 50 })
    expect(got).toEqual({ x: 100, y: 50 })
  })
})
