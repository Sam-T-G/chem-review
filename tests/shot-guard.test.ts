// The shot guard (P-SHOTS; CHECK-AUDIT-2026-11-30 §5 items 2 and 3): what needs no browser. `check-mo.mjs shots` plays
// every row of ui/shots.ts or names where it is checked instead, and the judge turns each record the in-page guard
// returns into a failing row for a redraw that changed the end frame, a payoff piece before C, or a check cut short.
// The guard itself runs in the page; its red runs on past bad builds are logged in docs/verified.md (P-SHOTS).
import { describe, expect, it } from 'vitest'

import { SHOT_ROWS } from '../src/modules/mo/ui/shots'
import { BLOCKS, NOT_HERE, rowsOf } from '../scripts/check-mo-shots.mjs'
import { AFTER_S1, EARLY_TOLERANCE_MS, earlyOf, judgeRecords, LEADS, S1_WORDS_MS } from '../scripts/lib/shot-guard.mjs'

type Block = { id: string; rows: string[] }
type Check = { ok: boolean; label: string }
const rec = (o: Record<string, unknown> = {}) => ({ name: 'H7', version: 'full', cuts: 'none', startedAt: 0, C: 1500, where: 'L10/o2 G5.1', redraw: { diff: [], calm: true }, early: [], payoff: ['a', 'b', 'c'], baseline: 40, baseAge: 12, ...o })

describe('every shot row is guarded', () => {
  it('each row of SHOT_ROWS is played by a block of check-mo shots, or NOT_HERE says where it is checked', () => {
    const ids = SHOT_ROWS.map((r) => r.id)
    const played: Set<string> = rowsOf(BLOCKS)
    const missing = ids.filter((id) => !played.has(id) && !(id in NOT_HERE))
    expect(missing, `shot rows with no path in scripts/check-mo-shots.mjs BLOCKS and no NOT_HERE line: ${missing.join(' ')}`).toEqual([])
    // and the lists name only real rows
    for (const id of [...played, ...Object.keys(NOT_HERE)]) expect(ids, `"${id}" is not a row of SHOT_ROWS`).toContain(id)
    for (const id of Object.keys(NOT_HERE)) expect(played.has(id), `${id} is both played and in NOT_HERE`).toBe(false)
  })

  it('block ids are unique, so --only picks one block', () => {
    const ids = (BLOCKS as Block[]).map((b) => b.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('a lead-in shot is a real row that hands over to another', () => {
    for (const id of Object.keys(LEADS)) expect(SHOT_ROWS.map((r) => r.id)).toContain(id)
  })
})

describe('the judge', () => {
  const judge = (r: ReturnType<typeof rec>, tier = 'full'): Check[] => judgeRecords([r], 'shots 390x664 full', tier)
  it('a clean record passes both rows', () => {
    const c = judge(rec())
    expect(c).toHaveLength(2)
    expect(c.every((x) => x.ok)).toBe(true)
  })
  it('an end frame the redraw changes fails, naming what changed (M-0035: the sum and density gone on the redraw)', () => {
    const c = judge(rec({ name: 'H2.bloom', redraw: { diff: ['div.mo-fprof-sum: drawn 1->0, hidden 0->1'], calm: true } }))
    expect(c[0]!.ok).toBe(false)
    expect(c[0]!.label).toContain('mo-fprof-sum')
  })
  it('a shot that starts again on the redraw fails', () => {
    expect(judge(rec({ redraw: { diff: ['the redraw started H7'], calm: true } }))[0]!.ok).toBe(false)
  })
  it('a check cut short fails and says why, never passes silently', () => {
    const c = judge(rec({ redraw: { cut: 'the state changed during the redraw check' } }))
    expect(c[0]!.ok).toBe(false)
    expect(c[0]!.label).toContain('could not run')
  })
  it('a redraw check that never came to rest fails instead of comparing frames mid-motion', () => {
    const c = judge(rec({ redraw: { diff: [], calm: false } }))
    expect(c[0]!.ok).toBe(false)
    expect(c[0]!.label).toContain('did not come to rest')
  })
  it('a shot the next one cut short before its C fails as not judged; a lead-in hands over and passes', () => {
    const cut = judge(rec({ name: 'H5.pick', redraw: null, C: null }))
    expect(cut).toHaveLength(1)
    expect(cut[0]!.ok).toBe(false)
    expect(cut[0]!.label).toContain('not judged')
    expect(judge(rec({ name: 'H9.lead', redraw: null, C: null }))).toEqual([])
  })
  it('a payoff piece before C fails with the piece and how early (H7 lines 1.1 s early)', () => {
    const c = judge(rec({ early: [{ piece: 'O2 has 2 unpaired electrons', ms: 1100 }] }))
    expect(c[1]!.ok).toBe(false)
    expect(c[1]!.label).toContain('1100 ms early')
  })
  it('Still and end frames judge no early answer (there is no time before C)', () => {
    for (const c of [judge(rec({ early: [{ piece: 'x', ms: 900 }] }), 'still'), judge(rec({ version: 'end', C: null, early: [{ piece: 'x', ms: 900 }] }))]) {
      expect(c).toHaveLength(1)
      expect(c[0]!.label).toContain('the end frame survives a redraw')
      expect(c[0]!.ok).toBe(true)
    }
    // Still still judges the redraw
    expect(judge(rec({ redraw: { diff: ['p.mo-piece: drawn 1->0, hidden 0->0'], calm: true } }), 'still')[0]!.ok).toBe(false)
  })
  it('the tolerance is a tenth of the smallest early answer reviewers found (H7 lines 1.1 s early), and more than a frame', () => {
    expect(EARLY_TOLERANCE_MS).toBeLessThanOrEqual(110)
    expect(EARLY_TOLERANCE_MS).toBeGreaterThan(17)
  })
})

// The lead's ruling of 2026-12-05 (BUILD-LOG): after an S1 step (DS §4.10 S1: G1a, G1b, G2, G4.2, G4.3, G5.1, G5.2, G6
// check, G7.1, each G7.2) the payoff is the S1 pop at the commit, and P2's 120 ms counts from that frame. Those shots'
// words are judged against S1 + 120 ms, never against the shot's C; G4.4 (m6) and worked moves (DS §4.8) are not S1.
describe('early pieces after an S1 step (lead ruling 2026-12-05)', () => {
  const cfg = { afterS1: Object.keys(AFTER_S1), tolerance: EARLY_TOLERANCE_MS }
  const S1 = 10_000
  const shot = (name: string, C = S1 + 550) => ({ name, C, startedAt: S1 })
  it('H-BOND, H6.order, H5.pick, H8.length and H7.magnet are judged from S1, with the ruling as their source; H3.apart and H5.morph are not', () => {
    for (const id of ['H-BOND', 'H6.order', 'H5.pick', 'H8.length']) expect(AFTER_S1[id as keyof typeof AFTER_S1], id).toContain('lead ruling 2026-12-05')
    expect(Object.keys(AFTER_S1)).toContain('H7.magnet')
    for (const id of ['H3.apart', 'H5.morph']) expect(Object.keys(AFTER_S1), id).not.toContain(id)
    expect(S1_WORDS_MS).toBe(120)
  })
  it('a planted line 50 ms after S1 fails, named against S1 + 120 ms', () => {
    const e = earlyOf(S1 + 50, 'The bond order of H2- is ½.', shot('H5.pick'), S1, cfg)
    expect(e).toEqual({ ms: 70, ref: 'S1 + 120 ms' })
  })
  it('a line from S1 + 120 ms on passes, however far before the shot\'s C', () => {
    expect(earlyOf(S1 + 125, 'The bond order of H2- is ½.', shot('H-BOND'), S1, cfg)).toBeNull()
    expect(earlyOf(S1 + 300, 'B2+ has the longest bond.', shot('H8.length', S1 + 900), S1, cfg)).toBeNull()
  })
  it('a chip at the S1 frame passes (chips change at the payoff, P2)', () => {
    expect(earlyOf(S1 + 5, 'chip:bond-order=right', shot('H6.order'), S1, cfg)).toBeNull()
  })
  it('a shot outside S1 is judged against its C: G4.4\'s line before H3.apart\'s C fails', () => {
    expect(earlyOf(S1 + 20, 'No. He2 does not form.', shot('H3.apart', S1 + 600), S1, cfg)).toEqual({ ms: 580, ref: 'C' })
    expect(earlyOf(S1 + 590, 'No. He2 does not form.', shot('H3.apart', S1 + 600), S1, cfg)).toBeNull()
  })
})

// W6 RD5 (PM-2026-12-06-mright §D): the guard's rest rule, pinned. The page is not at rest while the right answer's
// moment holds what leads on (`data-mo-right` on the module root), even with no shot, tween, film or animation.
import { restRule } from '../scripts/lib/shot-guard.mjs'
describe('the rest rule (W6 RD5)', () => {
  const page = (o: { busy?: boolean; moRight?: boolean; shot?: { done: boolean } | null; film?: boolean; anims?: { playState: string; iterations: number }[] } = {}) => {
    const m = { motion: { busy: !!o.busy }, shot: () => o.shot ?? null }
    const r = {
      dataset: o.moRight ? { moRight: '' } : {},
      querySelector: (sel: string) => (sel === '[data-mo-film]' && o.film ? {} : null),
      getAnimations: () => (o.anims ?? []).map((a) => ({ playState: a.playState, effect: { getTiming: () => ({ iterations: a.iterations }), target: { closest: () => null } } })),
    }
    return { m, r }
  }
  const rest = (o: Parameters<typeof page>[0]) => {
    const { m, r } = page(o)
    return restRule(m, r, '.mb-fx')
  }
  it('a quiet page is at rest', () => expect(rest({})).toBe(true))
  it('data-mo-right holds it, with nothing else moving', () => expect(rest({ moRight: true })).toBe(false))
  it('a busy tween, a shot not done, a film, or a finite running animation hold it; an endless loop does not', () => {
    expect(rest({ busy: true })).toBe(false)
    expect(rest({ shot: { done: false } })).toBe(false)
    expect(rest({ shot: { done: true } })).toBe(true)
    expect(rest({ film: true })).toBe(false)
    expect(rest({ anims: [{ playState: 'running', iterations: 1 }] })).toBe(false)
    expect(rest({ anims: [{ playState: 'running', iterations: Infinity }] })).toBe(true)
  })
  it('no module mounted counts as rest', () => expect(restRule(undefined, null, '.mb-fx')).toBe(true))
})
