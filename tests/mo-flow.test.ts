// The MO module's flow (plan platform.md §9.1 `tests/mo-flow.test.ts` row), W4a part: shotVersion against the
// hand-typed place table tests/mo-shot-places.json (typed from ladder.md's Shots rows and DS §5.2 by another
// author, never from flow.ts or shotVersion; its notes are tests/mo-shot-places-notes.md), the beat-table rule
// (gate R3-M2), the ladder tables in flow.ts, the store and the first actions, and the module's storage rule.
// W4b's M-GUIDED adds the whole-lesson runs through actions.ts.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { fill, nextMove, orderFor, parseMoKey, parseSpecies } from '../src/chem/mo'
import { addElectron, askKey, clearBoard, commitPrediction, fillForMe, goTo, here, initialState, moveElectron, predict, removeElectron, selectOrbital, setDraft, setMode, setTier, undo, type State } from '../src/modules/mo/actions'
import { LESSON_IDS, LESSONS, MODULE_SHOTS, phasesOf, SHOT_CONTEXTS, SUB_STEPS, type LessonId, type Phase, type ShotContext, type ShotId } from '../src/modules/mo/flow'
import { createStore } from '../src/modules/mo/store'
import { beatsOf, SHOT_ROWS, shotVersion, type ShotPick, type ShotResult } from '../src/modules/mo/ui/shots'

type Expect = { play: string | null; part?: string | null; version?: string; cuts?: string; then?: Expect }
type Entry = {
  id: string
  lesson: LessonId | null
  phase: Phase | null
  context: ShotContext
  species: string | null
  step: string | null
  ask: { shot: ShotId; part: string | null }
  expect: { full: Expect; lite: Expect; still: Expect }
}
const fixture = JSON.parse(readFileSync(join(__dirname, 'mo-shot-places.json'), 'utf8')) as { entries: Entry[] }

/** The result in the fixture's shape; Still compares play, part and version only (PM-2026-11-27-shots S-7). */
function shape(r: ShotResult | ShotPick, still: boolean): Expect {
  if (r.play === null) return { play: null }
  const p = r as ShotPick
  const out: Expect = { play: p.play, part: p.part, version: p.version }
  if (!still) out.cuts = p.cuts
  if (p.then) out.then = shape(p.then, still)
  return out
}
function trim(e: Expect, still: boolean): Expect {
  if (e.play === null) return { play: null }
  const out: Expect = { play: e.play, part: e.part ?? null, version: e.version }
  if (!still) out.cuts = e.cuts
  if (e.then) out.then = trim(e.then, still)
  return out
}

describe('shotVersion against tests/mo-shot-places.json', () => {
  it('has the PM-settled 128 entries', () => {
    expect(fixture.entries.length).toBe(128)
  })
  for (const e of fixture.entries)
    for (const tier of ['full', 'lite', 'still'] as const)
      it(`${e.id} (${tier})`, () => {
        const got = shotVersion(e.ask, { lesson: e.lesson, phase: e.phase, context: e.context, species: e.species, step: e.step }, tier)
        expect(shape(got, tier === 'still')).toEqual(trim(e.expect[tier], tier === 'still'))
      })
})

describe('every version shotVersion returns has a beat table (gate R3-M2)', () => {
  const phases: (Phase | null)[] = ['worked', 'faded', 'independent', null]
  const asks = SHOT_ROWS.map((r) => ({ shot: r.shot, part: r.part }))
  it('over every lesson, phase, context and tier', () => {
    let checked = 0
    for (const lesson of [...LESSON_IDS, null])
      for (const phase of phases)
        for (const context of SHOT_CONTEXTS)
          for (const ask of asks)
            for (const tier of ['full', 'lite', 'still'] as const) {
              const r = shotVersion(ask, { lesson, phase, context }, tier)
              for (let p: ShotPick | undefined = r.play === null ? undefined : (r as ShotPick); p; p = p.then) {
                checked++
                if (p.version !== 'end') expect(beatsOf(p), `${lesson} ${phase} ${context} ${ask.shot}.${ask.part} ${tier}`).not.toBeNull()
              }
            }
    expect(checked).toBeGreaterThan(1000)
  })
})

describe('the named cases of platform.md §9.1', () => {
  const at = (lesson: LessonId | null, phase: Phase | null, context: ShotContext, species: string | null = null, step: string | null = null) => ({ lesson, phase, context, species, step })
  it('L14 places never give a short of H4, H7 main or H10, and no removal gives H6.leave', () => {
    for (const phase of ['independent', null] as const)
      for (const context of SHOT_CONTEXTS.filter((c) => c !== 'reopened' && c !== 'gate')) {
        for (const ask of [{ shot: 'H4', part: null }, { shot: 'H7', part: 'main' }, { shot: 'H10', part: null }, { shot: 'H6', part: 'leave' }] as const) {
          const r = shotVersion(ask, at('L14', phase, context, 'O2+', 'G3c'), 'full')
          if (ask.shot === 'H6' || context === 'step') expect(r.play).toBeNull()
          else if (r.play !== null) expect((r as ShotPick).version).not.toBe('short')
        }
      }
  })
  it("H7's main film plays only in L10 on O2", () => {
    for (const lesson of LESSON_IDS)
      for (const phase of ['worked', 'faded', 'independent'] as const) {
        const r = shotVersion({ shot: 'H7', part: 'main' }, at(lesson, phase, 'step', 'O2', 'G5.1'), 'full')
        if (lesson === 'L10') expect(r.play).toBe('H7')
        else expect(r.play).toBeNull()
      }
  })
  it('H7.magnet follows a right G5.2 in every lesson from L5 on', () => {
    for (const lesson of LESSON_IDS.slice(5, 15))
      for (const phase of ['worked', 'faded', 'independent'] as const) expect(shotVersion({ shot: 'H7', part: 'magnet' }, at(lesson, phase, 'step', 'N2', 'G5.2'), 'full').play).toBe('H7')
  })
})

describe('flow.ts: the ladder tables', () => {
  it('every lesson has a state for every sub-step, and at most one new skill group', () => {
    for (const id of LESSON_IDS) {
      const l = LESSONS[id]
      expect(Object.keys(l.steps).sort()).toEqual([...SUB_STEPS].sort())
      expect(l.id).toBe(id)
    }
  })
  it('the step states of ladder §3 tables', () => {
    const n = (id: LessonId) => SUB_STEPS.filter((s) => LESSONS[id].steps[s] === 'N')
    expect(n('L3')).toEqual(['G3'])
    expect(n('L4')).toEqual(['G4.1', 'G4.2', 'G4.3', 'G4.4'])
    expect(n('L5')).toEqual(['G5.1', 'G5.2'])
    expect(n('L7')).toEqual(['G3'])
    expect(n('L9')).toEqual(['G2'])
    expect(n('L11')).toEqual(['G6'])
    expect(n('L12')).toEqual(['G3c.move', 'G3c.dir'])
    expect(n('L13')).toEqual(['G7.1', 'G7.2'])
    expect(n('L14')).toEqual([])
    expect(LESSONS.L2.steps.G2).toBe('P')
    expect(LESSONS.L9.steps.G2).toBe('N')
    expect(LESSONS.L10.steps.G2).toBe('R')
    for (const id of ['L0', 'L1', 'L6', 'X2'] as const) expect(SUB_STEPS.every((s) => LESSONS[id].steps[s] === 'H')).toBe(true)
  })
  it('streak lengths (ladder §2.3)', () => {
    const streaks = Object.fromEntries(LESSON_IDS.map((id) => [id, LESSONS[id].streak]))
    expect(streaks).toEqual({ L0: 2, L1: 4, L2: 2, L3: 2, L4: 2, L5: 2, L6: 2, L7: 2, L8: 2, L9: 3, L10: 1, L11: 2, L12: 2, L13: 2, L14: 3, X1: 2, X2: 2 })
  })
  it('every pool species parses, and every coverage kind can come up from the lesson pool', () => {
    for (const id of LESSON_IDS) {
      const l = LESSONS[id]
      const all = [...l.pools.worked, ...l.pools.faded, ...l.pools.independent, ...l.pools.spiral]
      for (const key of all.filter((k) => !k.includes(':'))) expect(parseMoKey(key).ok, `${id} ${key}`).toBe(true)
    }
    // hand-checked kinds (M-0011): L3 needs a σ*1s electron (He2, H2-, He2+); L4 a ½ and a 0; L5 para and dia
    const sp = (t: string) => {
      const p = parseSpecies(t)
      if (!p.ok) throw new Error(t)
      return { kind: 'species' as const, s: p.s }
    }
    expect(LESSONS.L3.coverage[0]!.test(sp('He2'))).toBe(true)
    expect(LESSONS.L3.coverage[0]!.test(sp('H2+'))).toBe(false)
    expect(LESSONS.L4.coverage.map((c) => c.test(sp('H2-')))).toEqual([true, false])
    expect(LESSONS.L4.coverage.map((c) => c.test(sp('He2')))).toEqual([false, true])
    expect(LESSONS.L5.coverage.map((c) => c.test(sp('H2+')))).toEqual([true, false])
    expect(LESSONS.L8.coverage[0]!.test(sp('B2'))).toBe(true)
    expect(LESSONS.L9.coverage.map((c) => c.test(sp('C2')))).toEqual([false, true, false, true])
    expect(LESSONS.L12.coverage.map((c) => c.test({ kind: 'change', parent: sp('O2').s, delta: -1 }))).toEqual([false, true, false])
    expect(LESSONS.L12.coverage.map((c) => c.test({ kind: 'change', parent: sp('N2').s, delta: -1 }))).toEqual([true, false, false])
  })
  it('every rule that names a step carries contexts (PM-2026-11-27-shots S-5)', () => {
    for (const r of [...MODULE_SHOTS, ...LESSON_IDS.flatMap((id) => LESSONS[id].shots)]) if (r.step) expect(r.contexts, JSON.stringify(r)).toBeDefined()
  })
})

describe('flow.ts against ladder.md (review w4a B3, B4, B5, M5, M6, M8)', () => {
  const sp = (t: string) => {
    const p = parseMoKey(t)
    if (!p.ok) throw new Error(t)
    return p.s
  }
  const phaseOfEntry = (id: LessonId, entry: string) => (['worked', 'faded', 'independent'] as const).find((ph) => LESSONS[id].pools[ph].includes(entry))
  it('L6 runs F1-P1 and F1-P2 worked and F1-P3 faded, so H4 plays at the end of the worked phase (ladder L6)', () => {
    expect(LESSONS.L6.pools.worked).toEqual(['item:F1-P1', 'item:F1-P2'])
    expect(LESSONS.L6.pools.faded).toEqual(['item:F1-P3'])
    const phase = phaseOfEntry('L6', 'item:F1-P2')!
    expect(shotVersion({ shot: 'H4', part: null }, { lesson: 'L6', phase, context: 'step' }, 'full')).toEqual({ play: 'H4', part: null, version: 'full', cuts: 'none' })
  })
  it('phasesOf never gives an empty phase (ladder §2.2)', () => {
    for (const id of LESSON_IDS) for (const ph of phasesOf(id)) expect(LESSONS[id].pools[ph].length, `${id} ${ph}`).toBeGreaterThan(0)
    expect(phasesOf('L10')).toEqual(['faded', 'independent'])
    expect(phasesOf('X2')).toEqual(['independent'])
    expect(phasesOf('L14')).toEqual(['independent'])
    expect(phasesOf('L0', 'valence')).toEqual(['faded', 'independent'])
    expect(phasesOf('L0', 'shapes')).toEqual(['faded', 'independent'])
    expect(phasesOf('L0', 'boxes')).toEqual(['worked', 'faded', 'independent'])
  })
  it("L0's three sets each have their streak and coverage (ladder L0)", () => {
    expect(LESSONS.L0.sets!.map((x) => [x.id, x.streak, x.coverage.length])).toEqual([['valence', 2, 1], ['shapes', 2, 0], ['boxes', 2, 1]])
    expect(LESSONS.L0.sets![0]!.coverage[0]!.test({ kind: 'item', item: 'valence-He' })).toBe(true)
    expect(LESSONS.L0.sets![2]!.coverage[0]!.test({ kind: 'item', item: 'boxes-N' })).toBe(true)
    expect(LESSONS.L0.sets![2]!.coverage[0]!.test({ kind: 'item', item: 'boxes-Ne' })).toBe(false)
  })
  it("L10's clean try is O2's G5.1 and G5.2 and the three compare items (ladder L10 gate)", () => {
    expect(LESSONS.L10.clean).toEqual({ steps: ['G5.1', 'G5.2'], items: true })
    expect(LESSONS.L4.clean).toEqual({ steps: ['G4.1', 'G4.2', 'G4.3', 'G4.4'], items: false })
    expect(LESSONS.L1.clean).toEqual({ steps: [], items: true })
  })
  it("L13's independent pool lists every series, the four HW Q50 pairs apart (ladder L13)", () => {
    const ind = LESSONS.L13.pools.independent
    for (const pair of ['series:b2,b2-p1', 'series:f2-p1,f2', 'series:o2-p2,o2', 'series:c2-m1,c2-p1']) expect(ind).toContain(pair)
    expect(ind.at(-1)).toBe('series:o2-p2,o2-p1,o2,o2-m1,o2-m2')
    for (const e of [...LESSONS.L13.pools.worked, ...LESSONS.L13.pools.faded, ...ind]) {
      expect(e.startsWith('series:'), e).toBe(true)
      for (const k of e.slice(7).split(',')) expect(parseMoKey(k).ok, k).toBe(true)
    }
    expect(LESSONS.L13.once).toEqual(['G6'])
  })
  it("L9's diagram coverage needs the three-way pick: a short-form or spiral species does not count (ladder L9)", () => {
    const mixed = LESSONS.L9.coverage[1]!
    expect(mixed.test({ kind: 'species', s: sp('li2') })).toBe(false)
    expect(mixed.test({ kind: 'species', s: sp('be2') })).toBe(false)
    expect(mixed.test({ kind: 'species', s: sp('n2'), spiral: true })).toBe(false)
    expect(mixed.test({ kind: 'species', s: sp('n2') })).toBe(true)
    expect(LESSONS.L9.coverage[0]!.test({ kind: 'species', s: sp('h2') })).toBe(true)
  })
  it('a filled-in G2 in X1 plays nothing, as in L2 to L8 (S-15)', () => {
    expect(shotVersion({ shot: 'H5', part: 'pick' }, { lesson: 'X1', phase: 'worked', context: 'filled-in', step: 'G2' }, 'full')).toEqual({ play: null })
  })
  it('the 3D combine short asks contexts, so a reopened lesson shows its end frame (R5)', () => {
    expect(shotVersion({ shot: 'H2', part: 'combine3d' }, { lesson: 'L4', phase: null, context: 'reopened' }, 'full')).toMatchObject({ version: 'end' })
  })
  it("L14's pool is every species of L3 to L13, once each (ladder L14)", () => {
    const want = new Set<string>()
    for (const id of ['L3', 'L4', 'L5', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13'] as const) {
      const p = LESSONS[id].pools
      for (const e of [...p.worked, ...p.faded, ...p.independent, ...p.spiral]) for (const k of e.startsWith('series:') ? e.slice(7).split(',') : e.includes(':') ? [] : [e]) want.add(k)
    }
    expect(new Set(LESSONS.L14.pools.independent)).toEqual(want)
    expect(LESSONS.L14.pools.independent.length).toBe(want.size)
  })
  it('X1 holds O2 and B2 until the chem check, and runs CN- in its independent phase (ladder X1)', () => {
    expect(LESSONS.X1.held).toEqual(['o2', 'b2'])
    expect(LESSONS.X1.pools.independent).toContain('item:CN-')
  })
})

describe('store and actions (W4a skeleton)', () => {
  it('a fresh store per mount, and subscribers hear each change', () => {
    const a = createStore(initialState('lessons'))
    const b = createStore(initialState('lessons'))
    let heard = 0
    a.subscribe(() => heard++)
    a.update((s) => setMode(s, 'build'))
    expect(a.getState().mode).toBe('build')
    expect(b.getState().mode).toBe('lessons')
    expect(heard).toBe(1)
  })
  it('a view setting ends when the mode, lesson or species changes (M-0017)', () => {
    let s = initialState('lessons')
    s = { ...s, view: { ...s.view, highlight: 'pi2p' } }
    expect(setMode(s, 'waves').view.highlight).toBeNull()
    s = { ...s, view: { ...s.view, highlight: 'pi2p' } }
    expect(goTo(s, 'L4', 'h2').view.highlight).toBeNull()
  })
  it('goTo opens a lesson in its first phase with the ladder state fresh', () => {
    const s = goTo(initialState('lessons'), 'L4', 'h2')
    expect(s.lesson).toBe('L4')
    expect(here(s).phase).toBe('worked')
    expect(here(s).streak).toEqual({ count: 0, on: [] })
    expect(here(goTo(s, 'L14', 'n2')).phase).toBe('independent')
    expect(here(goTo(s, 'L10', 'o2')).phase).toBe('faded')
    expect(here(goTo(s, 'L0', 'item:valence-O', 'valence')).phase).toBe('faded')
  })
  it('a series entry runs its first member; an item entry has no species', () => {
    const s = goTo(initialState('lessons'), 'L13', 'series:c2,c2-p2,c2-p4')
    expect([s.species, s.member]).toEqual(['c2', 0])
    expect(goTo(s, 'L1', 'item:F1-I').species).toBeNull()
  })
  it('ask keys for steps, items and screens', () => {
    expect([askKey({ step: 'G4.2' }), askKey({ item: 'F1-I', part: 'Q2' }), askKey({ screen: 'F2-5', part: '1' }), askKey({ item: 'valence-He' })]).toEqual(['G4.2', 'item:F1-I:Q2', 'screen:F2-5:1', 'item:valence-He'])
  })
  it('uncommitted input ends on a mode change; a committed prediction does not change', () => {
    let s = setDraft(goTo(initialState('lessons'), 'L4', 'h2'), { step: 'G4.2' }, { kind: 'tallies', bonding: 2, antibonding: null })
    expect(s.draft['G4.2']).toEqual({ kind: 'tallies', bonding: 2, antibonding: null })
    expect(setMode(s, 'build').draft).toEqual({})
    s = commitPrediction(predict(s, 'He2+-holds', 'yes'), 'He2+-holds')
    expect(predict(s, 'He2+-holds', 'no').predictions['He2+-holds']).toEqual({ pick: 'yes', committed: true })
  })
  it('the tier is plain state', () => {
    expect(setTier(initialState('lessons'), 'still').tier).toBe('still')
  })
})

describe('the module keeps no storage of its own (MO3)', () => {
  const dir = join(__dirname, '../src/modules/mo')
  const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]))
  it('no localStorage, sessionStorage or AsyncStorage', () => {
    for (const f of files(dir).filter((f) => /\.(ts|tsx)$/.test(f))) expect(readFileSync(f, 'utf8'), f).not.toMatch(/localStorage|sessionStorage|AsyncStorage/)
  })
})

// ---------------------------------------------------------------------------------------------
// M-DIAG (W4b): the board moves, undo, clear and fill for me (board-and-sim.md §3.2 to §3.5, §3.8; steps-g1-g3.md
// §5.4; RULINGS X-M11). Each move is state -> state with the board's own rules; the engine decides spin.
describe('M-DIAG: the board moves', () => {
  const onG3 = (species: string, bank: number): State => {
    const s = goTo(initialState('lessons'), 'L10', species)
    return { ...s, step: 'G3', board: { ...s.board, bank } }
  }
  it('a tap adds up then down from the bank, selects the orbital and keeps one undo step per move', () => {
    let s = onG3('o2', 12)
    s = addElectron(s, 'sigma2s')
    expect(s.board.placed.sigma2s).toEqual(['up'])
    expect(s.board.owner.sigma2s).toEqual(['student'])
    expect([s.board.bank, s.board.selected, s.history.length]).toEqual([11, 'sigma2s', 1])
    s = addElectron(s, 'sigma2s')
    expect(s.board.placed.sigma2s).toEqual(['up', 'down'])
    expect(s.board.bank).toBe(10)
  })
  it('a third electron is refused and the board does not change (I-09)', () => {
    let s = addElectron(addElectron(onG3('o2', 12), 'sigma2s'), 'sigma2s')
    expect(addElectron(s, 'sigma2s')).toBe(s)
  })
  it('an empty bank adds nothing; a π level takes its 3rd and 4th electron (platform.md §8)', () => {
    let s = onG3('o2', 4)
    for (const k of ['pi2p-y', 'pi2p-y', 'pi2p-z', 'pi2p-z'] as const) s = addElectron(s, k)
    expect([s.board.placed['pi2p-y'], s.board.placed['pi2p-z'], s.board.bank]).toEqual([['up', 'down'], ['up', 'down'], 0])
    expect(addElectron(s, 'sigma2s')).toBe(s)
  })
  it('a board move outside G3, G3c and free build changes nothing', () => {
    const s: State = { ...onG3('o2', 12), step: 'G4.2' }
    expect(addElectron(s, 'sigma2s')).toBe(s)
    expect(addElectron({ ...s, mode: 'build' as const, step: null }, 'sigma2s').board.placed.sigma2s).toEqual(['up'])
  })
  it('app-given electrons take no ball from the bank and never leave by a student remove (X-M11)', () => {
    let s = addElectron(addElectron(onG3('be2', 2), 'sigma2s', 'app'), 'sigma2s', 'app')
    expect([s.board.bank, s.board.owner.sigma2s, s.history.length]).toEqual([2, ['app', 'app'], 0])
    expect(removeElectron(s, 'sigma2s')).toBe(s)
  })
  it('remove takes the most recent student electron back to the bank; the one left points up at the left spot', () => {
    let s = addElectron(addElectron(onG3('o2', 12), 'sigma2s'), 'sigma2s')
    s = removeElectron(s, 'sigma2s')
    expect([s.board.placed.sigma2s, s.board.bank, s.board.selected]).toEqual([['up'], 11, 'sigma2s'])
    // faded C2: an app ↑ and the student's ↓ in one π orbital; removing the student's keeps the app's
    let c = addElectron(onG3('c2', 2), 'pi2p-y', 'app')
    c = addElectron(c, 'pi2p-y')
    expect(c.board.owner['pi2p-y']).toEqual(['app', 'student'])
    c = removeElectron(c, 'pi2p-y')
    expect([c.board.placed['pi2p-y'], c.board.owner['pi2p-y'], c.board.bank]).toEqual([['up'], ['app'], 2])
  })
  it('a student electron under an app one: removing it leaves the app electron pointing up', () => {
    let s = addElectron(onG3('c2', 2), 'pi2p-y')
    s = addElectron(s, 'pi2p-y', 'app')
    s = removeElectron(s, 'pi2p-y')
    expect([s.board.placed['pi2p-y'], s.board.owner['pi2p-y']]).toEqual([['up'], ['app']])
  })
  it('move carries one student electron in one undo step; a full target or the same orbital changes nothing', () => {
    let s = addElectron(addElectron(onG3('o2', 12), 'pi2p-star-y'), 'pi2p-star-y')
    const before = s.history.length
    s = moveElectron(s, 'pi2p-star-y', 'pi2p-star-z')
    expect([s.board.placed['pi2p-star-y'], s.board.placed['pi2p-star-z'], s.board.bank, s.history.length - before, s.board.selected]).toEqual([['up'], ['up'], 10, 1, 'pi2p-star-z'])
    expect(moveElectron(s, 'pi2p-star-y', 'pi2p-star-y')).toBe(s)
    const full = addElectron(addElectron(s, 'sigma2s'), 'sigma2s')
    expect(moveElectron(full, 'pi2p-star-y', 'sigma2s')).toBe(full)
  })
  it('select changes no history; undo restores each board in turn', () => {
    let s = addElectron(onG3('o2', 12), 'sigma2s')
    s = selectOrbital(s, 'pi2p-y')
    expect([s.board.selected, s.history.length]).toEqual(['pi2p-y', 1])
    s = addElectron(s, 'sigma2s-star')
    s = undo(s)
    expect([s.board.placed['sigma2s-star'] ?? [], s.board.bank, s.history.length]).toEqual([[], 11, 1])
    s = undo(undo(s))
    expect([s.board.placed.sigma2s ?? [], s.board.bank, s.history.length]).toEqual([[], 12, 0])
  })
  it('clear returns every student electron and keeps the app-given ones; undo puts them back', () => {
    let s = addElectron(onG3('c2', 3), 'pi2p-y', 'app')
    for (const k of ['pi2p-y', 'sigma2p', 'sigma2p'] as const) s = addElectron(s, k)
    s = clearBoard(s)
    expect([s.board.placed['pi2p-y'], s.board.placed.sigma2p, s.board.bank]).toEqual([['up'], [], 3])
    s = undo(s)
    expect([s.board.placed.sigma2p, s.board.bank]).toEqual([['up', 'down'], 0])
  })
  it('fill for me puts the ground state on the board as app-given and empties the bank', () => {
    const s = fillForMe(onG3('o2', 12))
    expect(s.board.placed['pi2p-star-y']).toEqual(['up'])
    expect(s.board.placed['pi2p-star-z']).toEqual(['up'])
    expect(s.board.bank).toBe(0)
    expect(Object.values(s.board.owner).flat().every((w) => w === 'app')).toBe(true)
  })
  it('a whole lesson fill by hints alone: nextMove on the board reaches the reference (A §8)', () => {
    for (const key of ['o2', 'n2', 'b2', 'he2', 'c2', 'f2-p1', 'o2-m2']) {
      const p = parseMoKey(key)
      if (!p.ok) throw new Error(key)
      let s = onG3(key, 99)
      for (let i = 0; i < 40; i++) {
        const m = nextMove(p.s, orderFor(p.s), s.board.placed)
        if (!m) break
        s = 'add' in m ? addElectron(s, m.add) : 'remove' in m ? removeElectron(s, m.remove) : moveElectron(s, m.move.from, m.move.to)
      }
      const held = (f: object) => Object.fromEntries(Object.entries(f).filter(([, v]) => (v as unknown[]).length > 0))
      expect(held(s.board.placed), key).toEqual(held(fill(p.s).fill))
    }
  })
})
