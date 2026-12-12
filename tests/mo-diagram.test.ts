// The MO energy diagram's layout and its still SVG (src/modules/mo/diagram/layout.ts and svg.ts). Expected
// numbers are written from the plan, never copied from what the code returns (TS3): the phone frame and its
// pitch table are board-and-sim.md §13.1 and DESIGN-SPEC §6.1 (DS), the columns §2.2, the rows §2.3, the bars
// §2.4, the labels §2.5, the axis §2.6, the correlation lines §2.7, the G2 pictures §2.8 and §11 (plan folder
// on Sam's machine, plan/B-guided/ and plan/design/). The engine's diagrams come from src/chem/mo.ts.
import { describe, expect, it } from 'vitest'
import { diagram, levelText, orderFor, type Diagram, type LevelId, type MoAtom, type MoOrder, type OrbitalKey } from '../src/chem/mo'
import { foldCss, foldPartCss, foldTransform, layout, miniLayout, ORDER_BOX_EDGE, ORDER_BOX_RADIUS, type Box, type Frame, type MoLayout, type OrbitalBox } from '../src/modules/mo/diagram/layout'
import { diagramSvg, miniSvg } from '../src/modules/mo/diagram/svg'
import { answerSet, boardView, demoRound, givenList, speakLine, whatIfHolds } from '../src/modules/mo/diagram/model'
import { miniPicks } from '../src/modules/mo/diagram/mini'
import { createPairView, PAIR, PAIR_LOOK, sticksFor } from '../src/modules/mo/diagram/pairview'
import { skipTimes, snapOvershoot, swapTimes } from '../src/modules/mo/diagram/swap'
import * as Words from '../src/modules/mo/words'
import { EMPTY_BOARD, goTo, initialState, type Board, type State } from '../src/modules/mo/actions'
import type { LessonId, SubStep } from '../src/modules/mo/flow'
import { color } from '../src/theme/tokens'

const MIXED = diagram('mixed')
const UNMIXED = diagram('unmixed')
const ONE_S = diagram('1s')
const ALL: readonly Diagram[] = [ONE_S, MIXED, UNMIXED]

// DS §6.2: every check runs at these sizes.
const PHONES = [
  [390, 664],
  [390, 763],
  [390, 844],
  [375, 667],
  [375, 548],
  [320, 568],
] as const
const LANDSCAPE = [844, 340] as const
const DESKTOP = [1360, 840] as const
const SIZES = [...PHONES, LANDSCAPE, DESKTOP] as const
const STEPS = ['G1', 'G2', 'G3', 'G3c', 'free', 'G4', 'G5', 'G6', 'G7'] as const

const at = (w: number, h: number, step: Frame['step'], extra: Partial<Frame> = {}): Frame => ({ width: w, height: h, step, ...extra })
const near = (a: number, b: number, tol = 0.05) => Math.abs(a - b) <= tol
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01
const within = (inner: Box, outer: Box) => inner.x >= outer.x - 0.01 && inner.y >= outer.y - 0.01 && inner.x + inner.w <= outer.x + outer.w + 0.01 && inner.y + inner.h <= outer.y + outer.h + 0.01
const orbitalsOf = (l: MoLayout) => l.levels.flatMap((v) => v.orbitals)
const yOf = (l: MoLayout, id: LevelId) => l.levels.find((v) => v.level === id)!.y

describe('the phone pitch rule (board §13.1, DS §6.1 rules 2 to 4)', () => {
  // board = clamp(44% of h, overhead + rows × 48, 62% of h); overhead 128 in G1 and G2, 114 from G3 on; rows 6.5
  // in G1 to G3 and free build, 6 from G4 on; panel minimum 200 in G3 (rule 3), 275 or 227 in a lesson that
  // asks G2 (steps-g1-g3 §1.2); the floor (36, or 28 in G1 and G2) wins. Expected values: §13.1's table.
  const table: [number, number, Frame['step'], number, number][] = [
    // w, h, step, board, pitch
    [390, 844, 'G3', 426, 48],
    [390, 763, 'G3', 426, 48],
    [390, 664, 'G3', 411.7, 45.8],
    [375, 667, 'G3', 413.5, 46.0],
    [375, 548, 'G3', 348, 36],
    [390, 844, 'G4', 402, 48],
    [390, 763, 'G4', 402, 48],
    [390, 664, 'G4', 402, 48],
    [375, 667, 'G4', 402, 48],
    [375, 548, 'G4', 330, 36],
    [390, 844, 'G2', 440, 48],
    [390, 763, 'G2', 440, 48],
    [390, 664, 'G2', 389, 40.2],
    [375, 667, 'G2', 392, 40.6],
    [375, 548, 'G2', 321, 29.7],
  ]
  for (const [w, h, step, board, pitch] of table)
    it(`${w} × ${h} ${step}: board ${board}, pitch ${pitch}`, () => {
      const l = layout(MIXED, at(w, h, step))
      expect(l.mode).toBe('phone')
      expect(near(l.board.height, board, 0.5)).toBe(true)
      expect(near(l.pitch, pitch, 0.1)).toBe(true)
    })

  it('G1 and G2 take the lesson panel minimum: 246 G1 only, 295 in MO-L9 (§13.1 G1, G2 row at 390 × 664)', () => {
    expect(near(layout(MIXED, at(390, 664, 'G1', { asks: 'g1' })).pitch, 43.6, 0.06)).toBe(true)
    expect(near(layout(MIXED, at(390, 664, 'G2', { asks: 'l9' })).pitch, 37.1, 0.06)).toBe(true)
    expect(near(layout(MIXED, at(375, 548, 'G1', { asks: 'g1' })).pitch, 32.6, 0.06)).toBe(true)
  })

  it('G6 after its give-back sits at the floor: board 330, pitch 36 (§13.1 G6 row)', () => {
    for (const [w, h] of PHONES.filter(([, h]) => h > 600)) {
      const l = layout(MIXED, at(w, h, 'G6', { giveBack: true }))
      expect(near(l.board.height, 330, 0.5)).toBe(true)
      expect(l.pitch).toBe(36)
    }
  })

  it('pitch never goes under 36 px from G3 on, or under 28 px in G1 and G2, at every DS §6.2 size', () => {
    for (const [w, h] of SIZES)
      for (const d of ALL)
        for (const step of STEPS) {
          const l = layout(d, at(w, h, step))
          expect(l.pitch).toBeGreaterThanOrEqual(step === 'G1' || step === 'G2' ? 28 : 36)
          expect(l.pitch).toBeLessThanOrEqual(76)
        }
  })

  it('pitch is at least 44 px from G3 on at 763 px tall and up (platform.md §9.1)', () => {
    for (const [w, h] of SIZES.filter(([, h]) => h >= 763))
      for (const step of ['G3', 'free', 'G4', 'G7'] as const) expect(layout(MIXED, at(w, h, step)).pitch).toBeGreaterThanOrEqual(44)
  })

  it('the panel keeps its minimum wherever the floor allows: 200 in G3 at every phone size', () => {
    for (const [w, h] of PHONES) expect(h - layout(MIXED, at(w, h, 'G3')).board.height).toBeGreaterThanOrEqual(199.5)
  })

  it('period 1 uses the 48 px pitch and the 44% board (§13.1 period 1 row, §2.3)', () => {
    const l = layout(ONE_S, at(390, 664, 'G3'))
    expect(l.pitch).toBe(48)
    expect(near(l.board.height, 292.2, 0.5)).toBe(true)
    expect(l.rows).toBe(2.5)
    expect(layout(ONE_S, at(390, 664, 'G4')).rows).toBe(2)
  })

  it('desktop slots: the height over the slot count, between 56 and 76 px (§2.3); period 1 uses the same', () => {
    const l = layout(MIXED, at(...DESKTOP, 'G3'))
    expect(l.mode).toBe('desktop')
    expect(l.pitch).toBeGreaterThanOrEqual(56)
    expect(l.pitch).toBeLessThanOrEqual(76)
    expect(layout(ONE_S, at(...DESKTOP, 'G3')).pitch).toBe(l.pitch)
  })

  it('landscape under 500 px tall is the two-column frame with a 300 px panel (§13.1 rule 8)', () => {
    const l = layout(MIXED, at(...LANDSCAPE, 'G3'))
    expect(l.mode).toBe('landscape')
    expect(l.board.width).toBeLessThanOrEqual(844 - 300)
    expect(l.view.height).toBeLessThanOrEqual(340)
  })
})

describe('columns and widths (§2.2)', () => {
  it('desktop columns: 28, 150, 70, 220, 70, 150', () => {
    const c = layout(MIXED, at(...DESKTOP, 'G3')).columns
    expect([c.axis.w, c.leftAo.w, c.leftLinks.w, c.mo.w, c.rightLinks.w, c.rightAo.w]).toEqual([28, 150, 70, 220, 70, 150])
  })

  it('phone G1 to G3 width rule: 320 at 390 wide, 304 at 375, 266 at 320', () => {
    expect(layout(MIXED, at(390, 664, 'G3')).view.width).toBe(320)
    expect(layout(MIXED, at(375, 667, 'G3')).view.width).toBe(304)
    expect(layout(MIXED, at(320, 568, 'G3')).view.width).toBe(266)
  })

  it('the width rule shrinks the AO columns 64 → 56 before the links 18 → 10 (DS v1.2, F10): links stay 18 at 390', () => {
    const cols = (w: number, h: number) => {
      const c = layout(MIXED, at(w, h, 'G3')).columns
      return [c.leftAo.w, c.leftLinks.w, c.rightLinks.w, c.rightAo.w]
    }
    // 14 + 2 × 56 + 2 × 18 + 158 = 320 ≤ 322 at 390; 304 ≤ 307 at 375 needs the links at 10 too
    expect(cols(390, 664)).toEqual([56, 18, 18, 56])
    expect(cols(375, 667)).toEqual([56, 10, 10, 56])
    expect(cols(320, 568)).toEqual([48, 10, 10, 48])
    // wider than 404: nothing shrinks
    expect(cols(430, 932)).toEqual([64, 18, 18, 64])
  })

  it('on a phone the AO line group sits at least 3 px inside its column, clear of the axis (DS v1.2, F12)', () => {
    for (const [w, h] of [...PHONES, LANDSCAPE, [430, 932] as const])
      for (const d of ALL) {
        const l = layout(d, at(w, h, 'G3'))
        for (const a of l.aos) {
          const col = a.side === 'left' ? l.columns.leftAo : l.columns.rightAo
          expect(a.lines[0]!.x1 - col.x, `${w} ${a.side} ${a.ao}`).toBeGreaterThanOrEqual(3 - 0.001)
          expect(col.x + col.w - a.lines[a.lines.length - 1]!.x2, `${w} ${a.side} ${a.ao}`).toBeGreaterThanOrEqual(3 - 0.001)
        }
      }
  })

  // DS v1.2 r3 (R2-1, R2-2, R2-8, R2-9, R2-16): the folded label column is the widest label's estimated width
  // (σ*2p: 0.62 × 14 + 2 × 0.58 × 9 = 19.12) plus 6, so 25.12; the left rail column is 20 (choice); the view is
  // as wide on the right of the σ line's center as on its left, so the σ line sits on the board's center.
  const FOLD_LABEL = 0.62 * 14 + 2 * 0.58 * 9 + 6
  const FOLD_SIZES = [[390, 664], [375, 548], [320, 568], LANDSCAPE] as const
  it('phone from G4 on: the label column shrinks to the widest label + 6 px and the lines keep 88 px (68 at 320 wide)', () => {
    const l = layout(MIXED, at(390, 664, 'G4'))
    expect(near(l.columns.label!.w, FOLD_LABEL, 0.001)).toBe(true)
    expect(l.columns.leftAo.w).toBe(20)
    expect(l.lines.w).toBe(2 * 88 + 12)
    // 2 × (14 + 20 + 25.12 + 94) = 306.24: fits 322 at 390 and 307 at 375
    expect(near(l.view.width, 2 * (14 + 20 + FOLD_LABEL + 94), 0.001)).toBe(true)
    expect(layout(MIXED, at(375, 548, 'G4')).lines.w).toBe(188)
    // at 320 (space 268) the lines shrink so the view stays centered on the σ line: 2 × (59.12 + 68 + 6) = 266.24
    const s = layout(MIXED, at(320, 568, 'G4'))
    expect(s.lines.w).toBe(2 * 68 + 12)
    expect(s.view.width).toBeLessThanOrEqual(268)
    expect(l.aos).toEqual([])
    expect(l.links).toEqual([])
    expect(l.rails).toHaveLength(2)
  })

  it("folded: the σ line's center sits on the board's center within 2 px (R2-2)", () => {
    for (const d of [MIXED, UNMIXED])
      for (const [w, h] of FOLD_SIZES)
        for (const step of ['G4', 'G5', 'G7'] as const) {
          const l = layout(d, at(w, h, step, { orderBox: true }))
          const sigma = l.levels.find((v) => v.level === 'sigma2p')!.orbitals[0]!
          const mid = l.viewX + (sigma.x1 + sigma.x2) / 2
          expect(Math.abs(mid - l.board.width / 2), `${w}x${h} ${step}`).toBeLessThanOrEqual(2)
        }
  })

  it("the two rails mirror each other about what is drawn: the left rail as far from the widest label's left edge as the right rail from the π end, within 1 px (R2-2, R2-9)", () => {
    for (const [w, h] of [...PHONES, LANDSCAPE]) {
      const l = layout(MIXED, at(w, h, 'G4'))
      const [left, right] = l.rails as [typeof l.rails[0], typeof l.rails[0]]
      expect(left.x1).toBe(left.x2)
      const labelLeft = Math.min(...l.levels.map((v) => v.label.x))
      const gapLeft = labelLeft - left.x1
      const gapRight = right.x1 - l.stations[1]
      expect(Math.abs(gapLeft - gapRight), `${w}x${h} ${gapLeft} ${gapRight}`).toBeLessThanOrEqual(1)
      // each rail clear of the axis's 14 px column and inside the view
      expect(left.x1).toBeGreaterThan(l.columns.axis.x + l.columns.axis.w)
      expect(right.x1).toBeLessThan(l.view.width)
    }
  })

  it('folded: every label, label target, zone, rail and the order box sit inside the viewBox at 390, 375 × 548, 320 and 844 × 340', () => {
    for (const d of [MIXED, UNMIXED])
      for (const [w, h] of FOLD_SIZES) {
        const l = layout(d, at(w, h, 'G4', { orderBox: true }))
        const view = { x: 0, y: 0, w: l.view.width, h: l.view.height }
        const parts: Box[] = [l.orderBox!, ...l.levels.flatMap((v) => [v.label, v.labelHit, ...v.orbitals.map((o) => o.zone)]), ...l.rails.map((r) => ({ x: r.x1 - 0.625, y: r.y1, w: 1.25, h: r.y2 - r.y1 }))]
        for (const p of parts) expect(within(p, view), `${d.order} ${w}x${h} ${JSON.stringify(p)}`).toBe(true)
      }
  })

  it('folded: a label target runs from the axis column to 3 px past the label, so it stays about 42 px wide', () => {
    for (const [w, h] of FOLD_SIZES) {
      const l = layout(MIXED, at(w, h, 'G4'))
      for (const v of l.levels) {
        expect(v.labelHit.x).toBe(l.columns.axis.x + l.columns.axis.w)
        expect(near(v.labelHit.x + v.labelHit.w, v.label.x + v.label.w + 3, 0.001)).toBe(true)
        expect(v.labelHit.w).toBeGreaterThanOrEqual(42)
      }
    }
  })

  it('the diagram fits the space for columns at every size, so nothing scrolls sideways', () => {
    for (const [w, h] of SIZES)
      for (const step of STEPS) {
        const l = layout(MIXED, at(w, h, step))
        expect(l.view.width).toBeLessThanOrEqual(l.space + 0.01)
        expect(l.board.width).toBeLessThanOrEqual(w)
      }
    // a narrow desktop window (wider than 880) still fits
    const l = layout(MIXED, at(900, 700, 'G3'))
    expect(l.mode).toBe('desktop')
    expect(l.view.width).toBeLessThanOrEqual(l.space + 0.01)
  })

  it('the MO column and the axis never shrink at 375 wide or more (§2.2 width rule)', () => {
    for (const [w, h] of PHONES.filter(([w]) => w >= 375)) {
      const l = layout(MIXED, at(w, h, 'G3'))
      expect(l.columns.mo.w).toBe(158)
      expect(l.columns.axis.w).toBe(14)
      expect(l.columns.label!.w).toBe(44)
    }
  })
})

describe('rows: the engine order, the π pair, the AO lines (§2.3)', () => {
  for (const d of ALL)
    for (const [w, h] of SIZES)
      it(`${d.order} at ${w} × ${h}: levels bottom to top in the engine's order`, () => {
        for (const step of STEPS) {
          const l = layout(d, at(w, h, step))
          expect(l.levels.map((v) => v.level)).toEqual(d.levels.map((v) => v.level))
          for (let i = 1; i < l.levels.length; i++) expect(l.levels[i]!.y).toBeLessThan(l.levels[i - 1]!.y)
        }
      })

  const order = (o: MoOrder): LevelId[] => layout(diagram(o), at(390, 664, 'G3')).levels.map((v) => v.level)
  it('mixed (S24 left, S23): π2p below σ2p; unmixed (S24 right): σ2p below π2p', () => {
    expect(order('mixed')).toEqual(['sigma2s', 'sigma2s-star', 'pi2p', 'sigma2p', 'pi2p-star', 'sigma2p-star'])
    expect(order('unmixed')).toEqual(['sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p', 'pi2p-star', 'sigma2p-star'])
    expect(order('1s')).toEqual(['sigma1s', 'sigma1s-star'])
  })

  it('the two orders differ only in slots 3 and 4 (§2.3)', () => {
    const a = layout(MIXED, at(...DESKTOP, 'G3'))
    const b = layout(UNMIXED, at(...DESKTOP, 'G3'))
    for (const id of ['sigma2s', 'sigma2s-star', 'pi2p-star', 'sigma2p-star'] as const) expect(yOf(a, id)).toBe(yOf(b, id))
    expect(yOf(a, 'pi2p')).toBe(yOf(b, 'sigma2p'))
    expect(yOf(a, 'sigma2p')).toBe(yOf(b, 'pi2p'))
  })

  it('equal slots, with 1.5 slots between slot 2 and slot 3 while the AO columns show', () => {
    const l = layout(MIXED, at(390, 664, 'G3'))
    const ys = l.levels.map((v) => v.y)
    const gaps = ys.slice(1).map((y, i) => (ys[i]! - y) / l.pitch)
    expect(gaps.map((g) => Math.round(g * 100) / 100)).toEqual([1, 1.5, 1, 1, 1])
    const folded = layout(MIXED, at(390, 664, 'G4'))
    const fy = folded.levels.map((v) => v.y)
    expect(fy.slice(1).map((y, i) => Math.round(((fy[i]! - y) / folded.pitch) * 100) / 100)).toEqual([1, 1, 1, 1, 1])
    // the desktop keeps its AO columns drawn from G4 on, so it keeps the gap
    const desk = layout(MIXED, at(...DESKTOP, 'G4'))
    expect(Math.round(((yOf(desk, 'sigma2s-star') - yOf(desk, 'pi2p')) / desk.pitch) * 100) / 100).toBe(1.5)
  })

  it('a π level is two bars at one height, side by side, with the gap of §2.4', () => {
    const cases: [number, number, Frame['step'], number, number][] = [
      [1360, 840, 'G3', 88, 22],
      [390, 664, 'G3', 52, 10],
      [390, 664, 'G4', 88, 12],
      [320, 568, 'G3', 44, 8],
      // r3 (R2-2): at 320 wide the folded lines shrink 80 → 68 so the view stays centered on the σ line
      [320, 568, 'G4', 68, 12],
    ]
    for (const d of [MIXED, UNMIXED])
      for (const [w, h, step, len, gap] of cases) {
        const l = layout(d, at(w, h, step))
        for (const v of l.levels.filter((v) => v.kind === 'pi')) {
          const [a, b] = v.orbitals as [OrbitalBox, OrbitalBox]
          expect(a.y).toBe(b.y)
          expect(a.y).toBe(v.y)
          expect(a.x2 - a.x1).toBe(len)
          expect(b.x2 - b.x1).toBe(len)
          expect(near(b.x1 - a.x2, gap, 0.001)).toBe(true)
        }
        for (const v of l.levels.filter((v) => v.kind === 'sigma')) expect(v.orbitals[0]!.x2 - v.orbitals[0]!.x1).toBe(len)
      }
  })

  it('every MO line is centered in the lines area (no stagger, V 4.3)', () => {
    for (const [w, h] of SIZES) {
      const l = layout(MIXED, at(w, h, 'G3'))
      for (const v of l.levels) {
        const o = v.orbitals
        expect(near((o[0]!.x1 + o[o.length - 1]!.x2) / 2, l.center, 0.001)).toBe(true)
      }
    }
  })

  it('AO lines sit at slot 1.5 and between slots 4 and 5, never on a level row', () => {
    for (const d of ALL) {
      const l = layout(d, at(390, 664, 'G3'))
      const levelYs = new Set(l.levels.map((v) => v.y))
      for (const a of l.aos) expect(levelYs.has(a.y)).toBe(false)
      for (const a of l.aos) {
        const [lo, hi] = d.atomic.find((x) => x.ao === a.ao)!.between
        expect(near(a.y, (yOf(l, lo) + yOf(l, hi)) / 2, 0.001)).toBe(true)
      }
    }
  })

  it('AO columns: three 2p lines and one 2s line a side (S24), one 1s line for period 1', () => {
    const p2 = layout(MIXED, at(...DESKTOP, 'G3'))
    expect(p2.aos.map((a) => `${a.side} ${a.ao} ${a.lines.length}`).sort()).toEqual(['left 2p 3', 'left 2s 1', 'right 2p 3', 'right 2s 1'])
    for (const a of p2.aos) for (const ln of a.lines) expect(ln.x2 - ln.x1).toBe(32)
    const twoP = p2.aos.find((a) => a.ao === '2p' && a.side === 'left')!
    expect(twoP.lines[1]!.x1 - twoP.lines[0]!.x2).toBe(12)
    // DS v1.2 (F10, F12): a 56 px AO column at 390 and 375 holds 3 × 14 + 2 × 4 = 50, 3 px in from each edge
    const phone = layout(MIXED, at(390, 664, 'G3')).aos.find((a) => a.ao === '2p')!
    expect(phone.lines.map((ln) => ln.x2 - ln.x1)).toEqual([14, 14, 14])
    expect(phone.lines[1]!.x1 - phone.lines[0]!.x2).toBe(4)
    const narrow = layout(MIXED, at(375, 667, 'G3')).aos.find((a) => a.ao === '2p')!
    expect(narrow.lines.map((ln) => ln.x2 - ln.x1)).toEqual([14, 14, 14])
    expect(layout(ONE_S, at(390, 664, 'G3')).aos.map((a) => `${a.side} ${a.ao} ${a.lines.length}`).sort()).toEqual(['left 1s 1', 'right 1s 1'])
  })

  it('Li2 and Be2 show the empty 2p levels and the 2p AO lines (Q33)', () => {
    for (const el of ['Li', 'Be'] as MoAtom[]) {
      const d = diagram(orderFor({ atoms: [el, el], charge: 0 }))
      const l = layout(d, at(390, 664, 'G3'))
      const keys: OrbitalKey[] = ['sigma2s', 'sigma2s-star', 'pi2p-y', 'pi2p-z', 'sigma2p', 'pi2p-star-y', 'pi2p-star-z', 'sigma2p-star']
      expect(orbitalsOf(l).map((o) => o.key).sort()).toEqual([...keys].sort())
      expect(l.aos.filter((a) => a.ao === '2p')).toHaveLength(2)
    }
  })

  it('period 1: two levels, one 1s line a side, no order box even when asked for', () => {
    const l = layout(ONE_S, at(390, 664, 'G3', { orderBox: true }))
    expect(l.levels.map((v) => v.level)).toEqual(['sigma1s', 'sigma1s-star'])
    expect(l.orderBox).toBeNull()
    expect(l.neutral).toBeNull()
  })
})

describe('labels, tags, axis, links and zones', () => {
  const labelBoxes = (l: MoLayout): Box[] => [...l.levels.map((v) => v.label), ...l.aos.map((a) => a.label)]
  const barBoxes = (l: MoLayout): Box[] => [
    ...orbitalsOf(l).map((o) => ({ x: o.x1, y: o.y - l.look.bar / 2, w: o.x2 - o.x1, h: l.look.bar / 2 + l.look.lipPeek + l.look.bar / 2 })),
    ...l.aos.flatMap((a) => a.lines.map((ln) => ({ x: ln.x1, y: a.y - l.look.bar / 2, w: ln.x2 - ln.x1, h: l.look.bar + l.look.lipPeek }))),
  ]

  it('no two labels overlap, and no label sits on a bar or a tag, at every size and step', () => {
    for (const d of ALL)
      for (const [w, h] of SIZES)
        for (const step of STEPS) {
          const l = layout(d, at(w, h, step))
          const labels = labelBoxes(l)
          for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) expect(overlaps(labels[i]!, labels[j]!), `${d.order} ${w}x${h} ${step} labels ${i} ${j}`).toBe(false)
          for (const lb of labels) for (const b of [...barBoxes(l), ...l.tags]) expect(overlaps(lb, b), `${d.order} ${w}x${h} ${step}`).toBe(false)
          for (const lb of labels) expect(within(lb, { x: 0, y: 0, w: l.view.width, h: l.view.height }), `${d.order} ${w}x${h} ${step} inside`).toBe(true)
        }
  })

  it('phone labels sit in the label column, right-aligned 6 px from the lines and centered on the row (§2.5)', () => {
    const l = layout(UNMIXED, at(390, 664, 'G3'))
    const col = l.columns.label!
    for (const v of l.levels) {
      expect(near(v.label.x + v.label.w, l.lines.x - 6, 0.001)).toBe(true)
      expect(v.label.x).toBeGreaterThanOrEqual(col.x)
      expect(near(v.label.y + v.label.h / 2, v.y, 0.001)).toBe(true)
      // DS v1.2 (F6): the label's target stops 3 px past the label's right edge; the orbital zone starts there
      expect(v.labelHit.x).toBe(col.x)
      expect(near(v.labelHit.x + v.labelHit.w, v.label.x + v.label.w + 3, 0.001)).toBe(true)
      expect(v.labelHit.y).toBe(v.y - l.pitch / 2)
      expect(v.labelHit.h).toBe(l.pitch)
    }
  })

  it('desktop labels sit under the line, centered on the level (S24)', () => {
    const l = layout(MIXED, at(...DESKTOP, 'G3'))
    expect(l.columns.label).toBeNull()
    for (const v of l.levels) {
      expect(v.label.y).toBeGreaterThan(v.y + l.look.bar / 2 + l.look.lipPeek)
      expect(near(v.label.x + v.label.w / 2, l.center, 0.001)).toBe(true)
    }
  })

  it('the element tag sits above each AO column (above 2p, or 1s for period 1), and folds away from G4 on a phone', () => {
    for (const d of ALL) {
      const l = layout(d, at(390, 664, 'G3'))
      expect(l.tags).toHaveLength(2)
      const top = d.order === '1s' ? '1s' : '2p'
      for (const [i, t] of l.tags.entries()) {
        const a = l.aos.find((x) => x.ao === top && x.side === (i === 0 ? 'left' : 'right'))!
        expect(t.y + t.h).toBeLessThan(a.y - l.look.bar / 2)
        expect(t.w).toBe(22)
      }
      expect(layout(d, at(390, 664, 'G4')).tags).toEqual([])
      expect(layout(d, at(...DESKTOP, 'G4')).tags).toHaveLength(2)
    }
  })

  it('the element tag clears the AO arrows: (arrow height − tail drop) + 4 px above the top AO bar (DS v1.2, F17)', () => {
    // DS §3 Electron glyph: arrow 18 px phone, 22 desktop; the tail ends 4 px (5) below the bar's top; head 9 (11) wide
    // with a 1.5 px outline. So the arrow's top is 14 (17) px over the bar's top, and the tag sits 4 px over that.
    for (const d of ALL)
      for (const [w, h] of SIZES)
        for (const step of ['G1', 'G3', 'free'] as const) {
          const l = layout(d, at(w, h, step))
          const desk = l.mode === 'desktop'
          const [arrowH, drop, headW] = desk ? [22, 5, 11] : [18, 4, 9]
          for (const [i, t] of l.tags.entries()) {
            const side = i === 0 ? 'left' : 'right'
            const top = l.aos.filter((a) => a.side === side).reduce((a, b) => (b.y < a.y ? b : a))
            const barTop = top.y - l.look.bar / 2
            expect(t.y + t.h, `${d.order} ${w}x${h} ${step}`).toBeLessThanOrEqual(barTop - (arrowH - drop) - 4 + 0.001)
            expect(t.y).toBeGreaterThanOrEqual(0)
            for (const a of l.aos.filter((x) => x.side === side))
              for (const ln of a.lines)
                for (const sx of ln.spots) {
                  const arrow = { x: sx - headW / 2 - 0.75, y: a.y - l.look.bar / 2 + drop - arrowH, w: headW + 1.5, h: arrowH }
                  expect(overlaps(t, arrow), `${d.order} ${w}x${h} ${step} tag ${side}`).toBe(false)
                }
          }
        }
  })

  it('AO rest spots: line center ± max((AO line + gap) / 4, the 1 px clearance floor) (DS v1.2 r3, R2-5, R2-12, R2-17)', () => {
    // The floor: a head (9 + 1.5 outline on a phone, 11 + 1.5 on desktop) against a shaft (3 + 1.5, 3.5 + 1.5)
    // with 1 px between, over two: (5.25 + 2.25 + 1) / 2 = 4.25 phone, (6.25 + 2.5 + 1) / 2 = 4.875 desktop.
    // 14 px lines with 4 px gaps at 390 and 375: 18 / 4 = 4.5. 16 and 5 wider than 404 (and held sideways):
    // 5.25. 12 and 3 at 320: 3.75. At 320 the atoms' arrows take a 7 px head and a 2.5 px shaft (review M-DIAG r1
    // low 9: the 4.25 floor of the full-size arrow left the next line's arrow 1 px into it), so their floor is
    // (4.25 + 2 + 1) / 2 = 3.625 and the step's 3.75 holds. Desktop 32 and 12: 11.
    const expected = (l: MoLayout, w: number) => (l.mode === 'desktop' ? 11 : l.mode === 'landscape' || w >= 430 ? 5.25 : w >= 375 ? 4.5 : 3.75)
    for (const [w, h] of [...SIZES, [430, 932] as const]) {
      const l = layout(MIXED, at(w, h, 'G3'))
      const k = expected(l, w)
      for (const a of l.aos)
        for (const ln of a.lines) {
          const mid = (ln.x1 + ln.x2) / 2
          expect(near(ln.spots[0], mid - k, 0.001) && near(ln.spots[1], mid + k, 0.001), `${w}x${h} ${ln.spots}`).toBe(true)
        }
    }
  })

  it('AO arrows clear each other by at least 1 px at 390, 375 and 320 wide: inside a pair and across neighboring lines (R2-5, R2-17; review M-DIAG r1 low 9)', () => {
    // The AO lines hold each atom's own configuration (board §2.9). Inside a pair the ↑ (left spot, head at the
    // top) faces the ↓ (right spot, head at the bottom); across two lines the ↓ of a pair faces the next line's ↑.
    // Either way the closest approach is a head, 9 + 1.5 outline = 10.5 wide, against a shaft, 3 + 1.5 = 4.5
    // wide: the two centers need 5.25 + 2.25 + 1 px between them.
    for (const [w, h] of PHONES.filter(([w]) => w >= 320)) {
      const lay = layout(MIXED, at(w, h, 'G3'))
      // the arrows drawn there: the board's 9 px head and 3 px shaft, or at 320 the smaller AO arrow
      const need = (lay.aoArrow.headW + 1.5) / 2 + (lay.aoArrow.shaftW + 1.5) / 2 + 1 - 0.001
      if (w >= 375) expect(need).toBeCloseTo(5.25 + 2.25 + 1, 2)
      for (const a of lay.aos) {
        for (const ln of a.lines) expect(ln.spots[1] - ln.spots[0], `${w} ${a.side} ${a.ao} pair`).toBeGreaterThanOrEqual(need)
        for (let k = 1; k < a.lines.length; k++) {
          const gap = a.lines[k]!.spots[0] - a.lines[k - 1]!.spots[1]
          expect(gap, `${w} ${a.side} ${a.ao} lines ${k - 1},${k}`).toBeGreaterThanOrEqual(need)
        }
      }
    }
  })

  it('the axis runs from 8 px under the lowest level to 8 px over the highest, in its own column (§2.6)', () => {
    for (const d of ALL) {
      const l = layout(d, at(390, 664, 'G3'))
      expect(l.axis.y1).toBe(l.levels[0]!.y + 8)
      expect(l.axis.y2).toBe(l.levels[l.levels.length - 1]!.y - 8)
      expect(l.axis.x).toBeLessThan(l.columns.axis.x + l.columns.axis.w)
    }
  })

  it('stations at the π pair ends; σ stubs 55 px desktop and 31 px phone; fans from the inner ends (§2.7)', () => {
    const desk = layout(MIXED, at(...DESKTOP, 'G3'))
    expect(desk.stations).toEqual([desk.center - 99, desk.center + 99])
    const s = desk.levels.find((v) => v.level === 'sigma2s')!
    expect(s.stubs.map((st) => Math.abs(st.x2 - st.x1))).toEqual([55, 55])
    const phone = layout(MIXED, at(390, 664, 'G3'))
    expect(phone.stations[1]).toBe(phone.center + 57)
    const ps = phone.levels.find((v) => v.level === 'sigma2p')!
    // on a phone the left dashes end at the label column's left edge in a dot, so only the right side has a stub
    expect(ps.stubs.map((st) => Math.abs(st.x2 - st.x1))).toEqual([31])
    expect(ps.dot).toEqual({ x: phone.columns.label!.x, y: ps.y })
    for (const v of phone.levels.filter((v) => v.kind === 'pi')) expect(v.stubs).toEqual([])
    // 2s fans to σ2s and σ*2s; 2p to the four 2p levels; each side; slants end at the stations (or the dot)
    const fan = (l: MoLayout, ao: string) => l.links.filter((k) => k.ao === ao).map((k) => `${k.side} ${k.level}`).sort()
    expect(fan(phone, '2s')).toEqual(['left sigma2s', 'left sigma2s-star', 'right sigma2s', 'right sigma2s-star'])
    expect(fan(phone, '2p')).toHaveLength(8)
    for (const k of phone.links) {
      const a = phone.aos.find((x) => x.ao === k.ao && x.side === k.side)!
      expect(k.x1).toBe(a.fan.x)
      expect(k.y1).toBe(a.y)
      expect(k.x2).toBe(k.side === 'left' ? phone.columns.label!.x : phone.stations[1])
      expect(k.y2).toBe(yOf(phone, k.level))
    }
    const left2p = phone.aos.find((a) => a.ao === '2p' && a.side === 'left')!
    expect(left2p.fan.x).toBe(left2p.lines[2]!.x2)
    const right2p = phone.aos.find((a) => a.ao === '2p' && a.side === 'right')!
    expect(right2p.fan.x).toBe(right2p.lines[0]!.x1)
  })

  it('every point of the MO lines area belongs to exactly one orbital zone, each at least one pitch tall', () => {
    for (const d of ALL)
      for (const [w, h] of SIZES)
        for (const step of ['G3', 'G4'] as const) {
          const l = layout(d, at(w, h, step))
          const zones = orbitalsOf(l).map((o) => o.zone)
          for (const z of zones) expect(z.h).toBeGreaterThanOrEqual(l.pitch - 0.001)
          for (let i = 0; i < zones.length; i++) for (let j = i + 1; j < zones.length; j++) expect(overlaps(zones[i]!, zones[j]!)).toBe(false)
          const x0 = l.lines.x
          const x1 = l.lines.x + l.lines.w
          for (let x = x0 + 1; x < x1; x += 7)
            for (let y = 1; y < l.view.height; y += 5) {
              const hits = zones.filter((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h).length
              expect(hits, `${d.order} ${w}x${h} ${step} at ${x},${y}`).toBe(1)
            }
          for (const o of orbitalsOf(l)) expect(o.zone.y <= o.y && o.y < o.zone.y + o.zone.h).toBe(true)
        }
  })

  it('every zone and label target lies inside the view, folded or not (DS v1.2, F7)', () => {
    for (const d of ALL)
      for (const [w, h] of SIZES)
        for (const step of ['G3', 'G4', 'G7'] as const) {
          const l = layout(d, at(w, h, step))
          const view = { x: 0, y: 0, w: l.view.width, h: l.view.height }
          for (const o of orbitalsOf(l)) expect(within(o.zone, view), `${d.order} ${w}x${h} ${step} ${o.key}`).toBe(true)
          for (const v of l.levels) expect(within(v.labelHit, view), `${d.order} ${w}x${h} ${step} ${v.level}`).toBe(true)
        }
  })

  it('on a phone a label target and the orbital zones beside it meet with no gap and no overlap (F6)', () => {
    for (const [w, h] of PHONES)
      for (const step of ['G3', 'G4'] as const) {
        const l = layout(UNMIXED, at(w, h, step))
        for (const v of l.levels) {
          const left = v.orbitals[0]!.zone
          expect(near(left.x, v.labelHit.x + v.labelHit.w, 0.001), `${w} ${step} ${v.level}`).toBe(true)
          expect(near(left.x, l.lines.x - 3, 0.001)).toBe(true)
        }
      }
  })

  it('zones run 24 px into each link column on desktop; on a phone from the lines to the MO column plus 12 (§2.4)', () => {
    const desk = layout(MIXED, at(...DESKTOP, 'G3'))
    const sig = desk.levels.find((v) => v.level === 'sigma2s')!.orbitals[0]!.zone
    expect(sig.x).toBe(desk.columns.mo.x - 24)
    expect(sig.w).toBe(220 + 48)
    const phone = layout(MIXED, at(390, 664, 'G3'))
    const ps = phone.levels.find((v) => v.level === 'sigma2s')!.orbitals[0]!.zone
    // DS v1.2 (F6): the zone takes the 6 px gap from 3 px past the label's edge, i.e. 3 px before the lines
    expect(ps.x).toBe(phone.lines.x - 3)
    expect(ps.x + ps.w).toBe(phone.columns.mo.x + phone.columns.mo.w + 12)
    const [a, b] = phone.levels.find((v) => v.level === 'pi2p')!.orbitals as [OrbitalBox, OrbitalBox]
    expect(a.zone.x + a.zone.w).toBe(b.zone.x)
    expect(near(a.zone.x + a.zone.w, phone.center, 0.001)).toBe(true)
  })

  it('electron rest spots: line center ± 7 desktop, ± 5.5 phone, ± 6.5 on a phone pitch of 44 px and up (DS §3 Electron glyph)', () => {
    const o = layout(MIXED, at(...DESKTOP, 'G3')).levels[0]!.orbitals[0]!
    expect(o.spots).toEqual([(o.x1 + o.x2) / 2 - 7, (o.x1 + o.x2) / 2 + 7])
    // Changed expectation, "Sam's answers (2026-12-11)" in docs/mo-rethink/DIRECTION.md: phone electrons "Approve, 22 px
    // (Recommended)". 390 x 664's G3 pitch is 44.9, so its arrows are 22 px and the rest spots scale by 22 / 18:
    // 5.5 x 22 / 18 = 6.72, to the half pixel 6.5 (was ± 5.5). Under a 44 px pitch the 18 px look and ± 5.5 stay.
    const p = layout(MIXED, at(390, 664, 'G3')).levels[0]!.orbitals[0]!
    expect(p.spots).toEqual([(p.x1 + p.x2) / 2 - 6.5, (p.x1 + p.x2) / 2 + 6.5])
    const q = layout(MIXED, at(375, 548, 'G3')).levels[0]!.orbitals[0]!
    expect(q.spots).toEqual([(q.x1 + q.x2) / 2 - 5.5, (q.x1 + q.x2) / 2 + 5.5])
  })
})

describe('the order box and the G2 pictures (§2.8, DS §3 Order box)', () => {
  it('the order box is there only when asked for (L6 on), behind slots 3 and 4; desktop 18 px past the stations each side', () => {
    for (const d of [MIXED, UNMIXED])
      for (const [w, h] of SIZES) {
        expect(layout(d, at(w, h, 'G3')).orderBox).toBeNull()
        const l = layout(d, at(w, h, 'G3', { orderBox: true }))
        const box = l.orderBox!
        if (l.mode === 'desktop') {
          expect(box.x).toBe(l.stations[0] - 18)
          expect(box.x + box.w).toBe(l.stations[1] + 18)
        }
        for (const id of ['sigma2p', 'pi2p'] as const) {
          const v = l.levels.find((x) => x.level === id)!
          expect(v.y > box.y && v.y < box.y + box.h).toBe(true)
        }
        for (const id of ['sigma2s-star', 'pi2p-star'] as const) {
          const v = l.levels.find((x) => x.level === id)!
          expect(v.y > box.y && v.y < box.y + box.h).toBe(false)
        }
      }
  })

  // DS v1.2 §3 Order box, phone clause (F1, F2, F4, F8, F9, F15, F16), with the r3 rulings (R2-1, R2-8, R2-11, R2-16)
  const PHONE_BOX_STEPS = ['G2', 'G3', 'free', 'G4', 'G5', 'G7'] as const
  const labelsOf = (l: MoLayout) => (['sigma2p', 'pi2p'] as const).map((id) => l.levels.find((v) => v.level === id)!.label)
  it("phone: σ2p's and π2p's labels sit fully inside the box; G1 to G3 its left edge is 4 px left of the label column", () => {
    for (const d of [MIXED, UNMIXED])
      for (const [w, h] of [...PHONES, LANDSCAPE])
        for (const step of PHONE_BOX_STEPS) {
          const l = layout(d, at(w, h, step, { orderBox: true }))
          const box = l.orderBox!
          if (l.group !== 'g47') expect(box.x, `${w}x${h} ${step}`).toBe(l.columns.label!.x - 4)
          for (const lb of labelsOf(l)) expect(within(lb, box), `${d.order} ${w}x${h} ${step}`).toBe(true)
        }
  })

  // r3 (R2-11): the inset under the 2p AO row is min(5, pitch / 2 − labelH / 2 − 2), so a label never touches the edge
  const inset = (l: MoLayout) => Math.min(5, l.pitch / 2 - l.look.labelH / 2 - 2)
  it('phone G1 to G3: the right edge is 2 px inside the right link column, the top min(5, pitch/2 − 11) under the 2p AO row', () => {
    for (const d of [MIXED, UNMIXED])
      for (const [w, h] of [...PHONES, LANDSCAPE])
        for (const step of ['G2', 'G3', 'free'] as const) {
          const l = layout(d, at(w, h, step, { orderBox: true }))
          const box = l.orderBox!
          const rl = l.columns.rightLinks
          expect(box.x + box.w).toBe(rl.x + rl.w - 2)
          const ao2p = l.aos.filter((a) => a.ao === '2p')
          expect(near(box.y, ao2p[0]!.y + inset(l), 0.001), `${w}x${h} ${step}`).toBe(true)
          // the box never meets an AO bar, its lip or its fan point
          for (const a of l.aos)
            for (const ln of a.lines) expect(overlaps(box, { x: ln.x1, y: a.y - l.look.bar / 2, w: ln.x2 - ln.x1, h: l.look.bar + l.look.lipPeek }), `${w}x${h} ${step} ${a.side} ${a.ao}`).toBe(false)
          for (const a of ao2p) expect(a.fan.y).toBeLessThan(box.y)
          // the bottom mirrors the top around slots 3 and 4
          const [y3, y4] = [l.levels[2]!.y, l.levels[3]!.y]
          expect(near(box.y + box.h - y3, y4 - box.y, 0.001)).toBe(true)
        }
  })

  it('phone 375 × 548 G2 with the box on: the inset drops under 5 so each label keeps 2 px to the edge (R2-11)', () => {
    for (const d of [MIXED, UNMIXED])
      for (const asks of ['g1', 'g2', 'l9'] as const) {
        const l = layout(d, at(375, 548, 'G2', { orderBox: true, asks }))
        const box = l.orderBox!
        const ao2p = l.aos.find((a) => a.ao === '2p')!
        // G2 asked and MO-L9: pitch 29.7 (§13.1), so 14.85 − 9 − 2 = 3.85; G1 only: pitch 32.6, so the 5 holds
        expect(near(box.y - ao2p.y, asks === 'g1' ? 5 : 29.7 / 2 - 11, 0.01), `${asks} ${box.y - ao2p.y}`).toBe(true)
        for (const lb of labelsOf(l)) {
          expect(lb.y - box.y, `${d.order} ${asks}`).toBeGreaterThanOrEqual(2 - 0.001)
          expect(box.y + box.h - (lb.y + lb.h), `${d.order} ${asks}`).toBeGreaterThanOrEqual(2 - 0.001)
        }
      }
  })

  it('phone from G4 on: the box is anchored to what is drawn, 6 px out from the widest label and the π end, and each side 8 px or more from its rail (R2-1, R2-8, R2-16)', () => {
    for (const d of [MIXED, UNMIXED])
      for (const [w, h] of [...PHONES, LANDSCAPE])
        for (const step of ['G4', 'G5', 'G7'] as const) {
          const l = layout(d, at(w, h, step, { orderBox: true }))
          const box = l.orderBox!
          const labelLeft = Math.min(...l.levels.map((v) => v.label.x))
          expect(near(box.x, labelLeft - 6, 0.001), `${w}x${h} ${step} left`).toBe(true)
          expect(near(box.x + box.w, l.stations[1] + 6, 0.001), `${w}x${h} ${step} right`).toBe(true)
          expect(box.x - l.rails[0]!.x1, `${w}x${h} ${step}`).toBeGreaterThanOrEqual(8 - 0.001)
          expect(l.rails[1]!.x1 - (box.x + box.w), `${w}x${h} ${step}`).toBeGreaterThanOrEqual(8 - 0.001)
        }
  })

  it('desktop: the box starts 8 px under the 2p AO row; σ2p\'s and π2p\'s labels stay inside (R2-4)', () => {
    for (const d of [MIXED, UNMIXED])
      for (const [w, h] of [DESKTOP, [900, 600] as const, [1440, 1000] as const]) {
        const l = layout(d, at(w, h, 'G3', { orderBox: true }))
        const box = l.orderBox!
        const ao2p = l.aos.find((a) => a.ao === '2p')!
        expect(near(box.y, ao2p.y + 8, 0.001), `${d.order} ${w}x${h}`).toBe(true)
        for (const lb of labelsOf(l)) {
          expect(within(lb, box), `${d.order} ${w}x${h}`).toBe(true)
          expect(box.y + box.h - (lb.y + lb.h)).toBeGreaterThanOrEqual(2 - 0.001)
        }
        // the bottom insets 8 too wherever that keeps the lower label 2 px inside
        const low = l.levels[2]!
        expect(near(box.y + box.h, Math.max(low.y + l.pitch / 2 - 8, low.label.y + low.label.h + 2), 0.001)).toBe(true)
      }
  })

  it('the order box stays inside the viewBox at every size and step (F2, F9)', () => {
    for (const d of [MIXED, UNMIXED])
      for (const [w, h] of SIZES)
        for (const step of PHONE_BOX_STEPS) {
          const l = layout(d, at(w, h, step, { orderBox: true }))
          expect(within(l.orderBox!, { x: 0, y: 0, w: l.view.width, h: l.view.height }), `${d.order} ${w}x${h} ${step}`).toBe(true)
        }
  })

  it('the box edge is round-cap ink2 dots at 0.75, 1.75 px, 0.1 3.5, unlike any correlation line, at 3:1 or more on the mint floor (r3, R2-3, R2-10)', () => {
    // WCAG relative luminance from tokens.ts hex values, the edge blended over the tray in sRGB. Each dot is ink2
    // #5f577f at 0.75. Over mint #cfebdb (the floor's darker end, the worst case) it is 3.21:1; over mintSoft
    // #e6f6ed 3.46:1; over the box's own fill (butterSoft at 0.7 on mint) 3.37:1; over paper #fffdfb (the mini
    // frame) 3.67:1. The formula has no width term, so a 1.75 px dot measures the same 3.21:1 as the 1.5 px dash
    // did, and the ruling's 2 px fallback is not needed. inkDim #9a93b8 tops out at 2.29:1 on mint.
    const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
    const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    const lum = (c: number[]) => 0.2126 * lin(c[0]!) + 0.7152 * lin(c[1]!) + 0.0722 * lin(c[2]!)
    const over = (fg: string, bg: string, a: number) => hex(fg).map((v, i) => v * a + hex(bg)[i]! * (1 - a))
    const ratio = (a: number[], b: number[]) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
    const onMint = ratio(over(color.ink2, color.mint, ORDER_BOX_EDGE.opacity), hex(color.mint))
    expect(ORDER_BOX_EDGE.width).toBe(onMint >= 3 ? 1.75 : 2)
    expect(ORDER_BOX_EDGE.dash).toBe('0.1 3.5')
    expect(ORDER_BOX_EDGE.linecap).toBe('round')
    expect(ORDER_BOX_EDGE.opacity).toBe(0.75)
    for (const bg of [color.mint, color.mintSoft, color.paper]) expect(ratio(over(color.ink2, bg, ORDER_BOX_EDGE.opacity), hex(bg))).toBeGreaterThanOrEqual(3)
    expect(onMint).toBeLessThan(3.3)
    // the slants are butt-capped dashes 4 4 or 6 5; the rails 4 4: the box's dots match neither
    for (const [w, h] of [[390, 664], DESKTOP] as const) expect(layout(MIXED, at(w, h, 'G3')).look.dash).not.toBe(ORDER_BOX_EDGE.dash)
    expect(ORDER_BOX_RADIUS).toBe(14)
  })

  it('the mini box: the same dotted edge, its radius 14 scaled by the mini pitch over the 48 px phone pitch (F14)', () => {
    const m = miniLayout(MIXED, { width: 112, height: 120, padding: 10 })
    expect(near(m.orderBoxRadius, (14 * m.pitch) / 48, 0.01)).toBe(true)
    const svg = miniSvg(m)
    const rect = svg.match(/<rect class="mo-mini-box"[^>]*>/)![0]
    expect(rect).toContain(`rx="${Math.round(m.orderBoxRadius * 100) / 100}"`)
    expect(rect).toContain(`stroke="${color.ink2}"`)
    expect(rect).toContain('stroke-opacity="0.75"')
    expect(rect).toContain('stroke-width="1.75"')
    expect(rect).toContain('stroke-dasharray="0.1 3.5"')
    expect(rect).toContain('stroke-linecap="round"')
  })

  it('G1 empty column covers the MO column, the same for every species', () => {
    const a = layout(MIXED, at(390, 664, 'G1'))
    const b = layout(ONE_S, at(390, 664, 'G1'))
    expect(a.emptyColumn.x).toBe(a.columns.mo.x)
    expect(a.emptyColumn.w).toBe(a.columns.mo.w)
    expect(b.emptyColumn.w).toBe(a.emptyColumn.w)
  })

  it('H5 neutral state: σ2p left, the π2p pair right, at 0.6, one height halfway between slots 3 and 4', () => {
    for (const [w, h, gap] of [
      [1360, 840, 12],
      [390, 664, 8],
    ] as const) {
      const l = layout(MIXED, at(w, h, 'G2'))
      const n = l.neutral!
      expect(n.y).toBe((yOf(l, 'pi2p') + yOf(l, 'sigma2p')) / 2)
      const sw = n.sigma.x2 - n.sigma.x1
      expect(near(n.pi[0].x1 - n.sigma.x2, gap, 0.001)).toBe(true)
      expect(near(sw, (w > 880 ? 88 : 52) * 0.6, 0.001)).toBe(true)
      expect(near((n.sigma.x1 + n.pi[1].x2) / 2, l.center, 0.001)).toBe(true)
    }
  })

  it("H5 neutral slants end at their stations at the mid height; a phone's left slants end at the label dot (F19)", () => {
    for (const [w, h] of [[1360, 840], [390, 664], [375, 548], [320, 568]] as const) {
      const l = layout(MIXED, at(w, h, 'G2'))
      const n = l.neutral!
      expect(n.slants.map((s) => `${s.side} ${s.level}`).sort()).toEqual(['left pi2p', 'left sigma2p', 'right pi2p', 'right sigma2p'])
      for (const s of n.slants) {
        const fan = l.aos.find((a) => a.ao === '2p' && a.side === s.side)!.fan
        expect([s.x1, s.y1]).toEqual([fan.x, fan.y])
        expect(s.y2).toBe(n.y)
        const x2 = s.side === 'right' ? l.stations[1] : l.mode === 'desktop' ? l.stations[0] : l.columns.label!.x
        expect(s.x2).toBe(x2)
      }
    }
    expect(layout(MIXED, at(390, 664, 'G4')).neutral!.slants).toEqual([])
  })

  it("H5 neutral π2p label: centered under the pair, 4 px below its lip at 0.6, clear of σ2p's label (F19)", () => {
    for (const [w, h] of [[1360, 840], [390, 664], [375, 548], [320, 568]] as const) {
      const l = layout(MIXED, at(w, h, 'G2'))
      const n = l.neutral!
      const lb = n.piLabel
      expect(lb.glyph).toEqual({ letter: 'π', star: false, sub: '2p' })
      expect(near(lb.x + lb.w / 2, (n.pi[0].x1 + n.pi[1].x2) / 2, 0.001)).toBe(true)
      expect(near(lb.y, n.y + 0.6 * (l.look.bar / 2 + l.look.lipPeek) + 4, 0.001)).toBe(true)
      const sigmaLabel = l.levels.find((v) => v.level === 'sigma2p')!.label
      // on a phone σ2p's label sits in the label column at the neutral height (its usual x)
      const sAt = l.mode === 'desktop' ? sigmaLabel : { ...sigmaLabel, y: n.y - sigmaLabel.h / 2 }
      expect(overlaps(lb, sAt), `${w}x${h}`).toBe(false)
      expect(within(lb, { x: 0, y: 0, w: l.view.width, h: l.view.height })).toBe(true)
    }
  })

  it('mini pictures: MO column only, rows at least 18 px, the order box in both period 2 pictures, 1s centered', () => {
    for (const [w, h, pad] of [
      [112, 120, 10],
      [112, 112, 6],
      [125, 120, 10],
    ] as const) {
      const minis = ALL.map((d) => miniLayout(d, { width: w, height: h, padding: pad }))
      for (const m of minis.slice(1)) {
        expect(m.pitch).toBeGreaterThanOrEqual(18)
        expect(m.orderBox).not.toBeNull()
        expect(m.levels).toHaveLength(6)
      }
      expect(minis[0]!.orderBox).toBeNull()
      expect(minis[0]!.pitch).toBe(minis[1]!.pitch)
      const ys = minis[0]!.levels.map((v) => v.y)
      expect(near((ys[0]! + ys[1]!) / 2, h / 2, 0.001)).toBe(true)
      for (const m of minis) for (const v of m.levels) for (const o of v.orbitals) expect(o.x1 >= pad && o.x2 <= w - pad).toBe(true)
    }
  })
})

describe('the G4 fold transform (board §2.2 snapshot crossfade, DS v1.2, F18)', () => {
  // The snapshot (G3's SVG) and the live SVG (G4's) sit in one board with their tops at the same y (G3 and G4
  // share the 114 px overhead) and each centered in the space for columns. Per block of rows, the snapshot's
  // transform must carry each G3 bar onto the G4 bar, and the live SVG's start transform each G4 bar back.
  const apply = (t: { ox: number; oy: number; tx: number; ty: number; sx: number; sy: number }, x: number, y: number) => [t.ox + t.tx + (x - t.ox) * t.sx, t.oy + t.ty + (y - t.oy) * t.sy] as const
  for (const d of [MIXED, UNMIXED, ONE_S])
    for (const [w, h] of PHONES)
      it(`${d.order} at ${w} × ${h}: every level's G3 bar lands on its G4 bar and back`, () => {
        const g3 = layout(d, at(w, h, 'G3'))
        const g4 = layout(d, at(w, h, 'G4'))
        const f = foldTransform(g3, g4)
        expect(f.blocks.map((b) => b.levels.length)).toEqual(d.order === '1s' ? [2] : [2, 4])
        const dx = g4.viewX - g3.viewX
        for (const b of f.blocks) {
          const snap = foldCss(f, b, 'snapshot')
          const live = foldCss(f, b, 'live')
          for (const id of b.levels) {
            const v3 = g3.levels.find((v) => v.level === id)!
            const v4 = g4.levels.find((v) => v.level === id)!
            const [a3, z3] = [v3.orbitals[0]!.x1, v3.orbitals[v3.orbitals.length - 1]!.x2]
            const [a4, z4] = [v4.orbitals[0]!.x1 + dx, v4.orbitals[v4.orbitals.length - 1]!.x2 + dx]
            const [sa, sy] = apply(snap, a3, v3.y)
            const [sz] = apply(snap, z3, v3.y)
            expect(near(sy, v4.y, 0.01), `${id} y`).toBe(true)
            // π pairs land exactly; a σ line is 52 → 88 against the pair's 114 → 188, so its ends land within 1.5 px
            const tol = v3.kind === 'pi' ? 0.01 : 1.5
            expect(near(sa, a4, tol) && near(sz, z4, tol), `${id} x ${sa} ${a4}`).toBe(true)
            const [la, ly] = apply(live, v4.orbitals[0]!.x1, v4.y)
            expect(near(ly, v3.y, 0.01)).toBe(true)
            expect(near(la + dx, a3, tol)).toBe(true)
          }
        }
      })
  // r3 (R2-14): labels and dots leave the scaled block and move by translate only, from their G3 box to their G4
  // box, so a label is never drawn stretched or twice in two places during the 80 to 240 ms overlap
  for (const d of [MIXED, UNMIXED, ONE_S])
    for (const [w, h] of PHONES)
      it(`${d.order} at ${w} × ${h}: every label and dot moves by translate only, landing on its G4 place and back`, () => {
        const g3 = layout(d, at(w, h, 'G3'))
        const g4 = layout(d, at(w, h, 'G4'))
        const f = foldTransform(g3, g4)
        const dx = g4.viewX - g3.viewX
        expect(f.labels.map((m) => m.level)).toEqual(d.levels.map((v) => v.level))
        expect(f.dots.map((m) => m.level)).toEqual(d.levels.map((v) => v.level))
        for (const v3 of g3.levels) {
          const v4 = g4.levels.find((v) => v.level === v3.level)!
          const lm = f.labels.find((m) => m.level === v3.level)!
          const snap = foldPartCss(lm, 'snapshot')
          const live = foldPartCss(lm, 'live')
          expect(snap.css).toMatch(/^translate\([-\d.]+px, [-\d.]+px\)$/)
          expect(live.css).not.toMatch(/scale/)
          // the snapshot's label box lands on the G4 label box (in the board), within 1.5 px, the same size
          expect(v3.label.w).toBe(v4.label.w)
          expect(v3.label.h).toBe(v4.label.h)
          expect(Math.abs(v3.label.x + snap.tx - (v4.label.x + dx)), `${v3.level} x`).toBeLessThanOrEqual(1.5)
          expect(Math.abs(v3.label.y + snap.ty - v4.label.y), `${v3.level} y`).toBeLessThanOrEqual(1.5)
          // the live label starts on the G3 label box
          expect(Math.abs(v4.label.x + live.tx - (v3.label.x - dx))).toBeLessThanOrEqual(1.5)
          expect(Math.abs(v4.label.y + live.ty - v3.label.y)).toBeLessThanOrEqual(1.5)
          // G4 draws no dot: the G3 dot slides to G4's label column edge on its row while the snapshot fades
          const dm = f.dots.find((m) => m.level === v3.level)!
          const ds = foldPartCss(dm, 'snapshot')
          expect(ds.css).not.toMatch(/scale/)
          expect(v4.dot).toBeNull()
          expect(Math.abs(v3.dot!.x + ds.tx - (g4.columns.label!.x + dx))).toBeLessThanOrEqual(1.5)
          expect(Math.abs(v3.dot!.y + ds.ty - v4.y)).toBeLessThanOrEqual(1.5)
        }
      })

  it('the SVG puts each level row\'s bars and stubs, its dot and its label in their own data-fold groups, so the block transform scales only the bars', () => {
    const svg = diagramSvg(layout(MIXED, at(390, 664, 'G3')))
    const rows = svg.split('<g data-row ').filter((r) => r.startsWith('data-k="level:'))
    expect(rows).toHaveLength(6)
    for (const r of rows) {
      expect(r.match(/data-fold="bars"/g)).toHaveLength(1)
      expect(r.match(/data-fold="label"/g)).toHaveLength(1)
      expect(r.match(/data-fold="dot"/g)).toHaveLength(1)
      // the label and the dot sit outside the bars group: walk the <g> nesting to the bars group's close
      const start = r.indexOf('data-fold="bars"')
      let depth = 1
      let i = r.indexOf('>', start) + 1
      while (depth > 0) {
        const open = r.indexOf('<g', i)
        const close = r.indexOf('</g>', i)
        if (open !== -1 && open < close) [depth, i] = [depth + 1, open + 2]
        else [depth, i] = [depth - 1, close + 4]
      }
      const bars = r.slice(start, i)
      expect(bars).toMatch(/data-slot=/)
      expect(bars).not.toMatch(/mo-label|mo-dot/)
    }
  })
})

describe('the still SVG (D-0044; platform.md §7 parts table)', () => {
  const svgs: [string, string][] = []
  for (const d of ALL)
    for (const [w, h] of [[390, 664] as const, DESKTOP, LANDSCAPE])
      for (const step of ['G1', 'G3', 'G4'] as const) svgs.push([`${d.order} ${w}x${h} ${step}`, diagramSvg(layout(d, at(w, h, step, { orderBox: d.order !== '1s' })))])

  it('every level has data-level, every orbital data-slot and an aria-label naming that orbital', () => {
    for (const d of ALL) {
      const svg = diagramSvg(layout(d, at(390, 664, 'G3')))
      for (const v of d.levels) {
        expect(svg.match(new RegExp(`data-level="${v.level}"`, 'g'))).toHaveLength(1)
        for (const k of v.orbitals) {
          const name = v.kind === 'pi' ? `${levelText(v.level)}${k.endsWith('-y') ? 'y' : 'z'}` : levelText(v.level)
          expect(svg).toMatch(new RegExp(`data-slot="${k}"[^>]*aria-label="${name.replace('*', '\\*')}"`))
        }
      }
    }
  })

  it('each row is one <g data-row data-k>, with keys unique in the SVG', () => {
    for (const [name, svg] of svgs) {
      const keys = [...svg.matchAll(/<g data-row data-k="([^"]+)"/g)].map((m) => m[1])
      expect(keys.length, name).toBeGreaterThan(0)
      expect(new Set(keys).size, name).toBe(keys.length)
    }
  })

  it('holds no moving or layered part: no electron, ring, glow, band, lit copy, underline, tag, order box or empty column', () => {
    for (const [name, svg] of svgs) expect(svg, name).not.toMatch(/electron|arrow|ring|glow|band|lit|underline|tag|order|empty|ghost|spark|<animate|<style/i)
  })

  it('correlation lines are <line> elements, never paths, with the dash and stroke of §2.7', () => {
    const desk = diagramSvg(layout(MIXED, at(...DESKTOP, 'G3')))
    const dashes = [...desk.matchAll(/<line class="mo-dash"[^>]*>/g)].map((m) => m[0])
    // 12 slants (2s: 2 a side, 2p: 4 a side) and 2 stubs on each of the 4 σ levels
    expect(dashes).toHaveLength(12 + 8)
    for (const ln of dashes) {
      expect(ln).toContain('stroke-dasharray="6 5"')
      expect(ln).toContain('stroke-width="1.75"')
      expect(ln).toContain('vector-effect="non-scaling-stroke"')
    }
    expect(desk).not.toMatch(/<path[^>]*mo-dash/)
    const phone = diagramSvg(layout(MIXED, at(390, 664, 'G3')))
    expect(phone).toContain('stroke-dasharray="4 4"')
    expect(phone).toContain('stroke-width="1.25"')
  })

  it('the slants sit outside the level rows, so a hand-off can hide a row while its slants stay drawn', () => {
    const svg = diagramSvg(layout(MIXED, at(...DESKTOP, 'G3')))
    // rows are siblings, so each piece between two row openings is one row's markup
    const rows = svg.split('<g data-row ').filter((r) => r.startsWith('data-k="level:'))
    expect(rows).toHaveLength(6)
    for (const r of rows) expect(r).not.toMatch(/data-link=/)
    expect(svg.match(/data-link="/g)).toHaveLength(12)
  })

  it('no student-visible words but orbital labels (and the axis word only when the module passes it)', () => {
    const allowed = new Set(['σ', 'π', '*', '1s', '2s', '2p'])
    for (const [name, svg] of svgs) {
      const texts = [...svg.matchAll(/>([^<>]+)</g)].map((m) => m[1]!.trim()).filter(Boolean)
      for (const t of texts) expect(allowed.has(t), `${name}: "${t}"`).toBe(true)
    }
    const withWord = diagramSvg(layout(MIXED, at(390, 664, 'G3')), { axisWord: 'Energy' })
    expect(withWord.match(/>Energy</g)).toHaveLength(1)
  })

  it('a folded phone diagram draws the two rails and no AO lines or dashes', () => {
    const svg = diagramSvg(layout(MIXED, at(390, 664, 'G4')))
    expect(svg.match(/data-k="rail:/g)).toHaveLength(2)
    expect(svg).not.toMatch(/data-ao=/)
    expect(svg).not.toMatch(/class="mo-dash"/)
    // DS v1.2 (F5): the rail is ink2 at 0.75 (3.21:1 on mint, lead r1 follow-up)
    for (const r of svg.match(/<line class="mo-rail-dash"[^>]*>/g)!) expect(r).toContain('stroke-opacity="0.75"')
  })

  it('every step from G4 on folds at 375 too: G5 draws the rails at 0.75', () => {
    const svg = diagramSvg(layout(MIXED, at(375, 667, 'G5')))
    expect(svg.match(/<line class="mo-rail-dash"[^>]*stroke-opacity="0.75"/g)).toHaveLength(2)
  })

  it('the viewBox is the layout view, with a transparent background', () => {
    const l = layout(UNMIXED, at(390, 664, 'G3'))
    const svg = diagramSvg(l)
    expect(svg.startsWith(`<svg class="mo-diagram" viewBox="0 0 ${l.view.width} ${l.view.height}"`)).toBe(true)
    expect(svg).not.toMatch(/<rect[^>]*width="100%"/)
  })

  it('a mini picture: bars only, no labels, no dashes, no text', () => {
    for (const d of ALL) {
      const svg = miniSvg(miniLayout(d, { width: 112, height: 120, padding: 10 }))
      expect(svg).not.toMatch(/<text|mo-dash|mo-axis/)
      expect(svg.match(/data-slot="/g)).toHaveLength(d.levels.flatMap((v) => v.orbitals).length)
    }
  })
})

// ---------------------------------------------------------------------------------------------
// M-DIAG (W4b): the board's model (diagram/model.ts): what shows when, the demo stops, the app-given toast's list.
describe('M-DIAG: the board model', () => {
  const at = (lesson: LessonId, species: string, step: SubStep | null, extra: Partial<State> = {}): State => ({ ...goTo(initialState('lessons'), lesson, species), step, ...extra })
  const boardOf = (order: MoOrder, cells: Partial<Record<OrbitalKey, ('student' | 'app')[]>>): Board => ({
    ...EMPTY_BOARD,
    placed: Object.fromEntries(Object.entries(cells).map(([k, w]) => [k, w!.map((_, i) => (i === 0 ? 'up' : 'down'))])),
    owner: cells,
  })
  it('G1 shows the empty outline, G2 too until its answer is right; a lesson that fills G2 in draws the diagram', () => {
    expect(boardView(at('L10', 'o2', 'G1a')).center).toBe('empty')
    expect(boardView(at('L10', 'o2', 'G2')).center).toBe('empty')
    expect(boardView(at('L10', 'o2', 'G2', { answers: { G2: { tries: 1, right: true, given: false, answer: null } } })).center).toBe('diagram')
    expect(boardView(at('L7', 'be2', 'G2')).center).toBe('diagram')
    expect(boardView(at('L10', 'o2', 'G3')).center).toBe('diagram')
  })
  it('fill input in G3, G3c.move and free build only', () => {
    expect([boardView(at('L10', 'o2', 'G3')).fill, boardView(at('L12', 'o2-p1', 'G3c.move')).fill, boardView(at('L10', 'o2', 'G4.2')).fill]).toEqual([true, true, false])
    expect(boardView({ ...initialState('build'), species: 'n2' }).fill).toBe(true)
  })
  it('the order box on period 2 from L6 on (RULINGS X-M7), never on period 1', () => {
    expect([boardView(at('L7', 'be2', 'G3')).orderBox, boardView(at('L3', 'he2', 'G3')).orderBox, boardView(at('L10', 'o2', 'G3')).orderBox]).toEqual([true, false, true])
  })
  it('AO electrons: none while G1a is open, full after G1, ghosts from G3 on (§2.9)', () => {
    expect([boardView(at('L10', 'o2', 'G1a')).aoElectrons, boardView(at('L10', 'o2', 'G1b')).aoElectrons, boardView(at('L10', 'o2', 'G3')).aoElectrons]).toEqual(['none', 'full', 'ghost'])
  })
  it('the answer set is the lowest level with room, both orbitals of a π level', () => {
    expect(answerSet('unmixed', EMPTY_BOARD)).toEqual(['sigma2s'])
    expect(answerSet('mixed', boardOf('mixed', { sigma2s: ['student', 'student'], 'sigma2s-star': ['student', 'student'] }))).toEqual(['pi2p-y', 'pi2p-z'])
  })
  it('demo stops follow steps-g1-g3.md §5.3 on every board state of its table (T-LEAK)', () => {
    const cases: [MoOrder, Board][] = [
      ['unmixed', EMPTY_BOARD],
      ['mixed', EMPTY_BOARD],
      ['1s', EMPTY_BOARD],
      ['mixed', boardOf('mixed', { sigma2s: ['app'] })],
      ['mixed', boardOf('mixed', { sigma2s: ['app', 'app'], 'sigma2s-star': ['app', 'app'] })],
      ['mixed', boardOf('mixed', { sigma2s: ['app', 'app'] })],
      ['mixed', boardOf('mixed', { sigma2s: ['app', 'app'], 'sigma2s-star': ['app', 'app'], 'pi2p-y': ['app'], 'pi2p-z': ['app'] })],
      ['unmixed', boardOf('unmixed', { sigma2s: ['student', 'student'], 'sigma2s-star': ['student', 'student'], sigma2p: ['student', 'student'], 'pi2p-y': ['student', 'student'], 'pi2p-z': ['student', 'student'], 'pi2p-star-y': ['student'], 'pi2p-star-z': ['student'] })],
    ]
    for (const [order, b] of cases)
      for (const seed of [0, 1, 2, 5, 17, 101]) {
        const r = demoRound(order, b, seed)
        if (r.kind === 'lift') throw new Error(`${order}: lift`)
        const ans = answerSet(order, b)
        const [a, m, c] = r.stops
        expect(ans.includes(a) || ans.includes(c), `${order} ${seed}`).toBe(false)
        for (const k of r.stops) {
          expect(b.placed[k]?.length ?? 0).toBeLessThan(2)
          expect((b.owner[k] ?? []).includes('app')).toBe(false)
        }
        expect(a === m && m === c).toBe(false)
      }
    expect(demoRound('1s', EMPTY_BOARD, 3)).toEqual({ kind: 'stops', stops: ['sigma1s-star', 'sigma1s', 'sigma1s-star'] })
    // F2-5 part 2: σ1s full of app electrons leaves only σ*1s, the answer: the press-and-lift round
    expect(demoRound('1s', boardOf('1s', { sigma1s: ['app', 'app'] }), 0)).toEqual({ kind: 'lift' })
  })
  it('the app-given toast names the screens of steps-g1-g3.md §5.4', () => {
    expect(givenList('mixed', boardOf('mixed', { sigma2s: ['app', 'app'] }), Words)).toBe('σ2s')
    expect(givenList('mixed', boardOf('mixed', { sigma2s: ['app', 'app'], 'sigma2s-star': ['app', 'app'], 'pi2p-y': ['app'], 'pi2p-z': ['app'] }), Words)).toBe('σ2s, σ*2s and one electron in each π2p orbital')
    expect(givenList('mixed', boardOf('mixed', { sigma2s: ['app', 'app'], 'sigma2s-star': ['app', 'app'] }), Words)).toBe('σ2s and σ*2s')
    expect(givenList('mixed', boardOf('mixed', { 'pi2p-y': ['app', 'app'], 'pi2p-z': ['app', 'app'] }), Words)).toBe('both π2p orbitals')
    expect(givenList('mixed', EMPTY_BOARD, Words)).toBeNull()
  })
})

describe('M-DIAG: the G2 pictures and the pair view (mini.ts, pairview.ts)', () => {
  it('three radio picks in the fixed order, each with its choice cue and a name that says what it shows, never a range', () => {
    const html = miniPicks(Words, { phone: true, faded: false, row: 358 })
    expect([...html.matchAll(/data-cue="(choice:[^"]+)"/g)].map((m) => m[1])).toEqual(['choice:1s', 'choice:mixed', 'choice:unmixed'])
    expect(html).toContain('aria-label="Diagram with π2p below σ2p"')
    expect(html).not.toMatch(/through/)
    expect(miniPicks(Words, { phone: true, faded: false, row: 288 })).toMatch(/width="88"/)
    expect(miniPicks(Words, { phone: true, faded: true, row: 358 })).toContain('B<sub>2</sub> through N<sub>2</sub>')
    const wrong = miniPicks(Words, { phone: false, faded: false, state: { mixed: 'wrong' }, row: 400 })
    expect(wrong).toMatch(/data-state="wrong" data-order="mixed"/)
  })
  it('the order box sits in both period 2 pictures (RULINGS X-M7), never in the 1s picture', () => {
    const html = miniPicks(Words, { phone: true, faded: false, row: 358 })
    const cards = html.split('mo-mini-pick').slice(1)
    expect(cards.map((c) => c.includes('mo-mini-box'))).toEqual([false, true, true])
  })
  it('sticks per bond order: whole sticks and a dashed half on the bottom (§9)', () => {
    expect([0.5, 1, 1.5, 2, 2.5, 3].map(sticksFor)).toEqual([
      { whole: 0, half: true },
      { whole: 1, half: false },
      { whole: 1, half: true },
      { whole: 2, half: false },
      { whole: 2, half: true },
      { whole: 3, half: false },
    ])
  })
  it('pair distances: middle 2.2 d, far 3.4 d (DS §2.3)', () => {
    expect([PAIR.middle, PAIR.far, PAIR_LOOK.desktop.d, PAIR_LOOK.phone.d]).toEqual([2.2, 3.4, 44, 30])
  })
})

describe('M-DIAG: the orbital buttons read their count with the right noun (copy W-11)', () => {
  it('"1 electron", "2 electrons"', () => {
    expect(Words.text('w.aria.orb', { spoken: 'sigma 2s', electrons: Words.plural(1, 'electron') })).toBe('sigma 2s, 1 electron')
    expect(Words.text('w.aria.orb', { spoken: 'sigma 2s', electrons: Words.plural(2, 'electron') })).toBe('sigma 2s, 2 electrons')
  })
})

describe('M-DIAG fix round 1: timing from the shot rows, the pair view after a film, the app-given words', () => {
  it('the H5 film times itself from the beat table it is given: a fake row with other beats moves every phase (review r1 high 2)', () => {
    const real = swapTimes({ A: 0, B: 100, C: 550, D: 850, end: 850 }, 'pick')!
    const fake = swapTimes({ A: 0, B: 200, C: 900, D: 1300, end: 1300 }, 'pick')!
    expect([real.B, real.C, real.D]).toEqual([100, 550, 850])
    expect([fake.B, fake.C, fake.D]).toEqual([200, 900, 1300])
    expect(fake.handOff - real.handOff).toBe(450)
    const morph = swapTimes({ A: 0, B: 400, C: 1150, D: 1500, end: 2400 }, 'morph')!
    expect(morph.fxEnd).toBeGreaterThan(morph.handOff)
    expect(swapTimes(null, 'pick')).toBeNull()
  })
  it('a skip at any point lands the rows at the end of C and runs D in 200 ms from the skip (DS §5.1)', () => {
    const t = swapTimes({ A: 0, B: 400, C: 1150, D: 1500, end: 2400 }, 'morph')!
    const k = skipTimes(t, 600)
    expect(k.rowsAt).toBe(t.D)
    expect(k.end - 600).toBe(200)
  })
  it('the H5 landing overshoot comes from the snap spring and peaks near 3 px (DS §2.4, board §2.8 C)', () => {
    let peak = 0
    for (let ms = 0; ms <= 400; ms += 2) peak = Math.max(peak, snapOvershoot(ms))
    expect(peak).toBeGreaterThan(2.8)
    expect(peak).toBeLessThan(3.2)
    expect(Math.abs(snapOvershoot(400))).toBeLessThan(0.5)
  })
  it('set() after any film moves the atoms and shows the "?" again (review r1 high 3)', async () => {
    const env = fakeDom()
    const host = env.el('div')
    const pv = createPairView(host as unknown as HTMLElement, { atoms: ['N', 'N'], look: PAIR_LOOK.desktop, tier: () => 'full' })
    await pv.play('bond', { A: 0, B: 140, C: 360, D: 720, end: 860 }, { bondOrder: 3 })
    await pv.play('apart-short', { A: 0, B: 100, C: 600, D: 800, end: 800 })
    pv.set({ distance: 'middle', bondOrder: null, question: true })
    expect(env.running()).toBe(0)
    const [left, right] = env.find('mo-pv-atom')
    expect(left!.style.transform).not.toBe('')
    expect(left!.style.transform).not.toBe(right!.style.transform)
    expect(env.find('mo-pv-q')[0]!.style.opacity).not.toBe('0')
    env.restore()
  })
  it('the app-given toast is built from word rows (MO1, review r1 medium 8)', () => {
    const w = (id: string) => (Words.WORDS as Record<string, string>)[id]
    for (const id of ['w.g3.given.both', 'w.g3.given.each', 'w.g3.given.one', 'w.list.pair', 'w.list.more']) expect(w(id), id).toBeTruthy()
  })
})

/** A small fake DOM: elements with class lists, inline style, children and an animate() whose fills win over inline
 *  style until cancelled, as in the browser. */
function fakeDom() {
  type Anim = { el: FakeEl; kf: Keyframe[]; cancelled: boolean }
  const anims: Anim[] = []
  class FakeEl {
    className = ''
    hidden = false
    textContent = ''
    dataset: Record<string, string> = {}
    children: FakeEl[] = []
    innerHTML = ''
    style: Record<string, string> & { setProperty: (k: string, v: string) => void } = Object.assign(Object.create(null), { setProperty(this: Record<string, string>, k: string, v: string) { this[k] = v } })
    constructor(public tag: string) {}
    append(...c: FakeEl[]) { this.children.push(...c) }
    remove() {}
    setAttribute() {}
    get firstElementChild(): FakeEl | null { return this.children[0] ?? null }
    querySelector(sel: string) { return this.all(sel.replace(/^\./, ''))[0] ?? null }
    querySelectorAll(sel: string) { return this.all(sel.replace(/^\./, '')) }
    all(cls: string): FakeEl[] { return this.children.flatMap((c) => [...(c.className.split(' ').includes(cls) ? [c] : []), ...c.all(cls)]) }
    getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 40, right: 100, bottom: 40 } }
    getAnimations() { return anims.filter((a) => a.el === this && !a.cancelled) }
    animate(kf: Keyframe[]) {
      const a: Anim = { el: this, kf, cancelled: false }
      anims.push(a)
      return { finished: Promise.resolve(), commitStyles: () => { const last = kf[kf.length - 1] as Record<string, string>; for (const [k, v] of Object.entries(last)) if (k !== 'offset') this.style[k] = String(v) }, cancel: () => { a.cancelled = true } }
    }
  }
  const was = (globalThis as { document?: unknown }).document
  ;(globalThis as { document?: unknown }).document = { createElement: (t: string) => new FakeEl(t) }
  const root = new FakeEl('root')
  return {
    el: (t: string) => { const e = new FakeEl(t); root.append(e); return e },
    find: (cls: string) => root.all(cls),
    running: () => anims.filter((a) => !a.cancelled).length,
    restore: () => { (globalThis as { document?: unknown }).document = was },
  }
}

// ---- W6-fix (package A's small item): free build's what-if switch belongs to the element, so a charge step keeps it
// (board.ts used to drop it when the species key changed, and the charge step took electrons off in the species' own
// order while the board showed the swapped one)
describe('W6-fix: the what-if switch holds across a charge step, not across elements', () => {
  it('O2 to O2+ and C2 to C2 2- keep it; O2 to N2 drops it; no species drops it', () => {
    expect(whatIfHolds('o2', 'o2-p1')).toBe(true)
    expect(whatIfHolds('c2', 'c2-m2')).toBe(true)
    expect(whatIfHolds('o2-p1', 'o2')).toBe(true)
    expect(whatIfHolds('o2', 'o2')).toBe(true)
    expect(whatIfHolds('o2', 'n2')).toBe(false)
    expect(whatIfHolds('b2-p1', 'c2-p1')).toBe(false)
    expect(whatIfHolds(null, 'o2')).toBe(false)
    expect(whatIfHolds('o2', null)).toBe(false)
  })
})
// ---- end W6-fix

// ---- fix/h3-forms: the board's live line
describe('speakLine: the board says a new line at once and a repeated line on the next frame', () => {
  const rig = () => {
    const queue = new Map<number, () => void>()
    let id = 0
    const raf = (f: () => void) => (queue.set(++id, f), id)
    const caf = (n: number) => void queue.delete(n)
    const flush = () => { const fs = [...queue.values()]; queue.clear(); fs.forEach((f) => f()) }
    return { el: { textContent: '' as string | null }, pending: new Map<{ textContent: string | null }, number>(), raf, caf, flush, queue }
  }
  it('writes a new line in the same task as the move, so it lands with the press and before any shot it starts (H3.forms)', () => {
    const r = rig()
    speakLine(r.el, 'sigma 1s, 2 electrons. 2 of 2 placed.', r.raf, r.caf, r.pending)
    expect(r.el.textContent).toBe('sigma 1s, 2 electrons. 2 of 2 placed.')
    expect(r.queue.size).toBe(0)
  })
  it('empties a repeated line and fills it on the next frame, so the same refusal said twice is heard twice (W6-C item 20)', () => {
    const r = rig()
    speakLine(r.el, 'The bank is empty.', r.raf, r.caf, r.pending)
    speakLine(r.el, 'The bank is empty.', r.raf, r.caf, r.pending)
    expect(r.el.textContent).toBe('')
    r.flush()
    expect(r.el.textContent).toBe('The bank is empty.')
  })
  it('a new line cancels a repeat still waiting for its frame', () => {
    const r = rig()
    speakLine(r.el, 'a', r.raf, r.caf, r.pending)
    speakLine(r.el, 'a', r.raf, r.caf, r.pending)
    speakLine(r.el, 'b', r.raf, r.caf, r.pending)
    expect(r.el.textContent).toBe('b')
    r.flush()
    expect(r.el.textContent).toBe('b')
  })
})
// ---- end fix/h3-forms

// ---- R3 (MO rethink, the board): the desktop diagram fitted to its floor (docs/mo-rethink/DIRECTION.md §3.3 and
// §3.1 Atoms; "Sam's answers" in DIRECTION.md, 2026-12-09: board "Tilt + turn (Recommended)", payoffs "On the board
// (Recommended)", app-placed electrons "Solid like the student's (Recommended)"). Expected numbers come from §3.3's
// rule and the floor measured at 1360 x 840 (check-mo.mjs guided on the R3 build: tray 968 x 619 at 16, 58 in a
// 1000 x 777 board region; its floor is that inside the 14 px rim and 20 px padding, 900 x 551), never from the code.
// The rows of the unfitted layout above (foundations' and practice's pictures, and every phone row) do not change.
import { arrowSvg as r3Arrow } from '../src/modules/mo/diagram/glyphs'
// R3, Sam's answers (2026-12-11): phone electrons 22 px where the pitch is 44 or more; the atoms' own AO arrows keep 18
describe('R3: phone electrons 22 px from a 44 px pitch ("Sam\'s answers (2026-12-11)", DIRECTION.md)', () => {
  it('390 x 664 G3 (pitch 44.9): 22 px arrows, head 11, shaft 3.5, tail drop 5; 375 x 548 (36): 18 px', () => {
    const l = layout(MIXED, at(390, 664, 'G3'))
    expect([l.look.arrowH, l.look.arrowHeadW, l.look.arrowShaftW, l.look.arrowDrop]).toEqual([22, 11, 3.5, 5])
    expect(layout(MIXED, at(375, 548, 'G3')).look.arrowH).toBe(18)
    expect(layout(MIXED, at(...LANDSCAPE, 'G3')).look.arrowH).toBe(18)
  })
  it("the atoms' own AO arrows keep the 18 px look (head 9, shaft 3), so their spacing rows hold", () => {
    const l = layout(MIXED, at(390, 664, 'G3'))
    expect(l.aoArrow).toEqual({ headW: 9, shaftW: 3, h: 18, drop: 4 })
  })
})
import { moleculeOf } from '../src/modules/mo/diagram/model'
describe('R3: the desktop diagram fitted to its floor (DIRECTION.md §3.3)', () => {
  const FLOOR = { width: 900, height: 551 }
  const fit = (d: Diagram, step: Frame['step'] = 'G3', floor = FLOOR) => layout(d, at(...DESKTOP, step, { floor }))

  it('1360 x 840 period 2: 6.5 rows and the one-pitch top band share the 551 px floor, 551 / 7.5 = 73.47 px (measured 73.5)', () => {
    const l = fit(MIXED)
    expect(l.fitted).toBe(true)
    expect(near(l.pitch, 551 / 7.5, 0.01)).toBe(true)
    expect(l.view.height).toBeLessThanOrEqual(551 + 0.01)
  })
  it('1360 x 840 period 1: the 1s diagram takes its 120 px cap (3.5 rows would give 157)', () => {
    expect(fit(ONE_S).pitch).toBe(120)
  })
  it('the caps: 96 px for period 2 and 120 px for the 1s diagram on a tall floor', () => {
    const tall = { width: 1100, height: 1400 }
    expect(fit(MIXED, 'G3', tall).pitch).toBe(96)
    expect(fit(UNMIXED, 'G4', tall).pitch).toBe(96)
    expect(fit(ONE_S, 'G3', tall).pitch).toBe(120)
  })
  it('a short floor keeps the lowest label inside it: (h − 31) / 7 when h / 7.5 is under 62 (label room 2 + 3 + 4 + 22)', () => {
    const l = fit(MIXED, 'G3', { width: 900, height: 420 })
    expect(near(l.pitch, (420 - 31) / 7, 0.01)).toBe(true)
    expect(l.view.height).toBeLessThanOrEqual(420 + 0.01)
    const low = l.levels[0]!.label
    expect(low.y + low.h).toBeLessThanOrEqual(l.view.height + 0.01)
  })
  it('the top band: one pitch above the top level slot holds no level, label, arrow or atom', () => {
    for (const d of ALL) {
      const l = fit(d)
      expect(l.band).toEqual({ x: 0, y: 0, w: l.view.width, h: l.pitch })
      const top = Math.min(...l.levels.map((v) => v.y))
      expect(top - l.look.bar / 2 - (l.look.arrowH - l.look.arrowDrop)).toBeGreaterThanOrEqual(l.band.h)
      for (const t of l.tags) expect(t.y).toBeGreaterThanOrEqual(l.band.h)
    }
  })
  it('centered on both axes in the floor; the columns widen 1.2 times at most (688 px of W4b columns, 820 at 1360 x 840)', () => {
    const l = fit(MIXED)
    expect(l.view.width).toBe(28 + 2 * Math.floor(150 * 1.2) + 2 * Math.floor(70 * 1.2) + Math.floor(220 * 1.2))
    expect(l.view.width).toBe(820)
    expect(l.viewX).toBe((900 - 820) / 2)
  })
  it('electrons 28 px (30 from an 86 px pitch), head, shaft, tail drop and rest spots scaled by the same factor', () => {
    const l = fit(MIXED)
    expect(l.look.arrowH).toBe(28)
    const k = 28 / 22
    expect(l.look.arrowHeadW).toBe(Math.round(11 * k * 2) / 2)
    expect(l.look.arrowShaftW).toBe(Math.round(3.5 * k * 2) / 2)
    expect(l.look.arrowDrop).toBe(Math.round(5 * k * 2) / 2)
    expect(l.look.spot).toBe(Math.round(7 * k * 2) / 2)
    for (const o of orbitalsOf(l)) expect(near(o.spots[1] - o.spots[0], 2 * l.look.spot, 0.001)).toBe(true)
    expect(fit(ONE_S).look.arrowH).toBe(30)
  })
  it('the faced atoms: 46 px at the top of each AO column, 4 px over the AO arrows (DIRECTION.md §3.1 Atoms)', () => {
    for (const d of ALL) {
      const l = fit(d)
      expect(l.tags.map((t) => t.w)).toEqual([46, 46])
      for (const [i, t] of l.tags.entries()) {
        const side = i === 0 ? 'left' : 'right'
        const top = l.aos.filter((a) => a.side === side).reduce((a, b) => (b.y < a.y ? b : a))
        expect(near(t.y + t.h, top.y - l.look.bar / 2 - (l.look.arrowH - l.look.arrowDrop) - 4, 0.001)).toBe(true)
        expect(near(t.x + t.w / 2, top.lines[0]!.x1 + (top.lines[top.lines.length - 1]!.x2 - top.lines[0]!.x1) / 2, 0.001)).toBe(true)
      }
    }
  })
  it('a floor on a phone or held sideways changes nothing: every phone row keeps its numbers', () => {
    for (const [w, h] of [...PHONES, LANDSCAPE])
      for (const step of STEPS) {
        const a = layout(MIXED, at(w, h, step))
        const b = layout(MIXED, at(w, h, step, { floor: FLOOR }))
        expect(b.fitted).toBe(false)
        expect([b.pitch, b.board, b.view, b.viewX]).toEqual([a.pitch, a.board, a.view, a.viewX])
      }
  })
  it('targets on the fitted board stay at least 44 x 36 and never overlap', () => {
    for (const d of ALL) {
      const z = orbitalsOf(fit(d)).map((o) => o.zone)
      for (const b of z) expect(b.w >= 44 && b.h >= 36).toBe(true)
      expect(z.some((a, i) => z.some((b, j) => i < j && overlaps(a, b)))).toBe(false)
    }
  })
  it("the app's electrons are drawn like the student's (Sam's answers: \"Solid like the student's (Recommended)\")", () => {
    const look = fit(MIXED).look
    expect(r3Arrow(look, 'up', 'app')).toBe(r3Arrow(look, 'up', 'student'))
    expect(r3Arrow(look, 'up', 'app')).not.toContain('stroke-dasharray')
  })
})

describe('R3: the molecule on the top band, from the state (DIRECTION.md §4 M6, M-0035)', () => {
  const R = { tries: 1, right: true, given: false, answer: null } as never
  const base = (patch: Partial<State>): State => ({ ...initialState('lessons'), mode: 'lessons', lesson: 'L10', set: 'main', entry: 'o2', species: 'o2', step: 'G4.3', ...patch }) as State
  it('apart until G4.3 is settled; bonded with O2\'s bond order 2 after it; the magnet once G5.2 is settled (paramagnetic)', () => {
    expect(moleculeOf(base({})).bonded).toBe(false)
    expect(moleculeOf(base({ answers: { 'G4.3': R } }))).toEqual({ bonded: true, bondOrder: 2, magnet: '' })
    expect(moleculeOf(base({ step: 'G6', answers: { 'G4.3': R, 'G5.2': R } }))).toEqual({ bonded: true, bondOrder: 2, magnet: 'paramagnetic' })
    expect(moleculeOf(base({ species: 'n2', entry: 'n2', step: 'G6', answers: { 'G4.3': R, 'G5.2': R } })).magnet).toBe('diamagnetic')
  })
  it('a species with no bond never bonds (He2, bond order 0), and a practice sheet draws none', () => {
    expect(moleculeOf(base({ species: 'he2', entry: 'he2', answers: { 'G4.3': R } })).bonded).toBe(false)
    expect(moleculeOf(base({ mode: 'practice', answers: { 'G4.3': R } })).bonded).toBe(false)
  })
})
// ---- end R3
