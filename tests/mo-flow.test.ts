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

// =============================================================================================
// M-FOUND (W4b): the foundations screens and their ladder (plan A-ladder/foundations.md §4, ladder.md L0 to L3, L6):
// which screens each entry runs, the L0 boxes, the judges against the engine, the try counts, and whole lessons from
// their first entry to the gate with right answers.
import * as F from '../src/modules/mo/actions'
import { atomGroundFill, fill as moFillF, MO_ATOMS as ATOMS_F, type MoAtom as AtomF } from '../src/chem/mo'

const fresh = () => initialState('lessons')
const chooseF = (value: string): F.Answer => ({ kind: 'choice', value })
const numF = (value: number): F.Answer => ({ kind: 'number', value })
/** The right answer for the open part of the screen on display. */
function rightFor(s: F.State, p: F.FoundPart): F.Answer {
  const item = s.entry?.slice(5) ?? ''
  const setup = F.setupOf(s)
  switch (s.screen) {
    case 'F0-0':
      return chooseF('2p-y')
    case 'F0-1':
    case 'F0-1i':
      return { kind: 'atomFill', fill: atomGroundFill(s.atom!.el) }
    case 'F0-2':
    case 'F0-4':
      return numF(ATOMS_F[item.slice(8) as AtomF].valence)
    case 'F0-3':
      return p.id === 'q1' ? chooseF('p') : numF(1)
    case 'F0-3i':
      return setup.startsWith('along') ? { kind: 'taps', targets: ['x'] } : setup.startsWith('across') ? { kind: 'taps', targets: ['y', 'z'] } : chooseF('p')
    case 'F1-1':
      return chooseF('taller')
    case 'F1-2':
      return chooseF('flat')
    case 'F1-4':
      return chooseF('bigger')
    case 'F1-5':
      return { kind: 'taps', targets: ['halfway'] }
    case 'F1-6':
      return chooseF('2')
    case 'F1-I':
      return p.id === 'q2' ? { kind: 'taps', targets: ['halfway'] } : chooseF(setup.startsWith('anti') ? 'antibonding' : 'bonding')
    case 'F2-1':
      return chooseF(p.id === 's' ? 'below' : 'above')
    case 'F2-2':
      return chooseF(p.id === 'q1' ? 'sigma1s-star' : '1s-left')
    case 'F2-3':
      return numF(2)
    case 'F2-L':
      return numF(4)
    case 'F2-I':
      return item === 'tap-bonding' ? chooseF('sigma1s') : chooseF('2')
    case 'F2-5':
      return chooseF('no')
    case 'F2-6': {
      if (p.id === 'rule') return chooseF('more')
      const [m, k] = p.id.split('-') as [string, string]
      const pm = parseMoKey(m)
      if (!pm.ok) throw new Error(m)
      const f = moFillF(pm.s)
      return numF(k === 'b' ? f.bonding : f.antibonding)
    }
    case 'F1-P1':
    case 'F1-P2':
    case 'F1-P3':
      return chooseF(F.pAnswer(F.pairOf(s.screen, p.id)))
    case 'L6-pair':
      return chooseF(F.pFive(F.pairOf('p-pair', '', setup)))
    case 'L6-count-atom':
      return numF(3)
    case 'L6-count-six':
      return numF(6)
    default:
      throw new Error(`no right answer for ${s.screen}`)
  }
}
/** One move on the screen: answer the open part right (label parts drop each label on its place), act, or Next. */
function stepF(s: F.State): F.State {
  const p = F.openPart(s)
  if (!p || p.kind === 'move' || p.kind === 'next') return F.foundNext(s)
  if (p.kind === 'act') return F.foundAct(s, p.id)
  if ((s.screen === 'F1-6' && p.id === 'sort') || (s.screen === 'F2-L' && p.id === 'labels') || (s.screen === 'F2-I' && s.entry === 'item:label')) {
    const right: Record<string, string> = s.screen === 'F1-6' ? F.F16_LABELS : F.F2_LABELS
    const placed = s.answers[askKey(p.ask)]?.answer
    const done = placed?.kind === 'labels' ? placed.map : {}
    const label = Object.keys(right).find((l) => !done[l])!
    return F.foundAnswer(s, p.ask, { kind: 'labels', map: { [label]: right[label]! } })
  }
  return F.foundAnswer(s, p.ask, rightFor(s, p))
}

describe('M-FOUND: which screens each entry runs (foundations.md §0.1)', () => {
  it('L0, L1, L2, L3, L4 and L6 entries open their screens', () => {
    const at = (lesson: LessonId, entry: string, phase: 'worked' | 'faded' | 'independent', set = 'main') => F.screensOf({ ...fresh(), lesson, entry, set, ladder: { [set]: { phase, streak: { count: 0, on: [] }, coverage: [], known: false } } })
    expect(at('L0', 'item:boxes-C', 'worked', 'boxes')).toEqual(['F0-0'])
    expect(at('L0', 'item:boxes-N', 'faded', 'boxes')).toEqual(['F0-1'])
    expect(at('L0', 'item:boxes-O', 'independent', 'boxes')).toEqual(['F0-1i'])
    expect(at('L0', 'item:valence-O', 'faded', 'valence')).toEqual(['F0-2'])
    expect(at('L0', 'item:valence-He', 'independent', 'valence')).toEqual(['F0-4'])
    expect(at('L0', 'item:shapes-F0-3i', 'independent', 'shapes')).toEqual(['F0-3i'])
    expect(at('L1', 'item:F1-5', 'faded')).toEqual(['F1-5'])
    expect(at('L2', 'h2', 'worked')).toEqual(['F2-1', 'F2-2', 'F2-3'])
    expect(at('L2', 'he2', 'faded')).toEqual(['F2-L'])
    expect(at('L2', 'item:mo-count', 'independent')).toEqual(['F2-I'])
    expect(at('L3', 'he2', 'faded')).toEqual(['F2-5'])
    expect(at('L3', 'h2', 'worked')).toEqual([])
    expect(at('L4', 'item:F2-6', 'worked')).toEqual(['F2-6'])
    expect(at('L6', 'item:p-pair', 'independent')).toEqual(['L6-pair'])
  })
  it('a screen opens with no G step, so the board under it stays empty', () => {
    const s = F.openFound(fresh(), 'L2')
    expect(s.entry).toBe('h2')
    expect(s.screen).toBe('F2-1')
    expect(s.step).toBeNull()
  })
})

describe('M-FOUND: the L0 boxes (foundations.md F0-0, F0-1, F0-1i)', () => {
  it('F0-0: five worked moves, then the sixth electron is the prediction; the configuration stays masked until then', () => {
    let s = F.openFound(fresh(), 'L0', 'boxes')
    expect(s.screen).toBe('F0-0')
    expect(s.masked).toContain('config')
    for (let i = 0; i < 5; i++) s = F.foundNext(s)
    expect(F.atomLine(s.atom!.fill)).toBe('1s^2 2s^2 2p^1')
    expect(F.openPart(s)!.id).toBe('pick')
    // a tap on the full 1s box counts nothing
    expect(F.foundAnswer(s, { screen: 'F0-0', part: 'pick' }, chooseF('1s'))).toBe(s)
    const wrong = F.foundAnswer(s, { screen: 'F0-0', part: 'pick' }, chooseF('2p-x'))
    expect(wrong.answers['screen:F0-0:pick']).toMatchObject({ tries: 1, right: false, given: true })
    expect(wrong.atom!.fill['2p-y']).toEqual(['up'])
    expect(wrong.masked).toEqual([])
    const right = F.foundAnswer(s, { screen: 'F0-0', part: 'pick' }, chooseF('2p-z'))
    expect(right.atom!.fill['2p-z']).toEqual(['up'])
    expect(F.atomLine(right.atom!.fill)).toBe('1s^2 2s^2 2p^2')
  })
  it('F0-1: nitrogen opens with 1s and 2s given; a given electron cannot be taken out; a third in a box is refused', () => {
    let s = F.openFound(fresh(), 'L0', 'boxes')
    for (let i = 0; i < 5; i++) s = F.foundNext(s)
    s = F.foundAnswer(s, { screen: 'F0-0', part: 'pick' }, chooseF('2p-y'))
    s = F.foundNext(s)
    expect(s.screen).toBe('F0-1')
    expect(s.atom!.el).toBe('N')
    expect(s.atom!.tray).toBe(3)
    expect(F.removeAtomElectron(s, '1s')).toBe(s)
    s = F.placeAtomElectron(s, '2p-x')
    s = F.placeAtomElectron(s, '2p-x')
    expect(s.atom!.fill['2p-x']).toEqual(['up', 'down'])
    expect(F.placeAtomElectron(s, '2p-x')).toBe(s)
    // W-MO-63 on nitrogen: 2p ↑↓ ↑ _
    s = F.placeAtomElectron(s, '2p-y')
    const ask = { item: 'boxes-N' }
    const v = F.judgeFound(s, ask, { kind: 'atomFill', fill: s.atom!.fill })!
    expect(v.ideas).toContain('paired-early')
    s = F.removeAtomElectron(s, '2p-x')
    expect(s.atom!.tray).toBe(1)
  })
  it('F0-1i: an electron left in the tray is not a check; three misses fill the boxes and the item counts as missed', () => {
    const el: AtomF = 'O'
    let s = F.openFoundEntry({ ...fresh(), lesson: 'L0', set: 'boxes', ladder: { boxes: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known: false } } }, 'item:boxes-O')
    expect(s.screen).toBe('F0-1i')
    const ask = { item: 'boxes-O' }
    const seven = { '1s': ['up', 'down'], '2s': ['up', 'down'], '2p-x': ['up', 'down'], '2p-y': ['up'] } as const
    expect(F.foundAnswer(s, ask, { kind: 'atomFill', fill: seven })).toBe(s)
    const bads = [
      { '1s': ['up', 'down'], '2s': ['up', 'down'], '2p-x': ['up', 'down'], '2p-y': ['up', 'down'], '2p-z': [] },
      { '1s': ['up', 'down'], '2s': ['up'], '2p-x': ['up', 'down'], '2p-y': ['up', 'down'], '2p-z': ['up'] },
      { '1s': ['up'], '2s': ['up', 'down'], '2p-x': ['up', 'down'], '2p-y': ['up', 'down'], '2p-z': ['up'] },
    ] as const
    for (const b of bads) s = F.foundAnswer(s, ask, { kind: 'atomFill', fill: b })
    expect(s.answers['item:boxes-O']).toMatchObject({ tries: 3, given: true, right: false })
    expect(s.atom!.fill).toEqual(atomGroundFill(el))
    expect(F.foundClean(s)).toBe(false)
  })
})

describe('M-FOUND: the judges name the engine\'s ideas (wrong-ideas.md, foundations.md §4)', () => {
  const s = fresh()
  it('valence counts: helium 8, lithium 3, oxygen 4 and 2', () => {
    expect(F.judgeFound(s, { item: 'valence-He' }, numF(8))!.ideas).toContain('helium-as-8')
    expect(F.judgeFound(s, { item: 'valence-Li' }, numF(3))!.ideas).toContain('atomic-number')
    expect(F.judgeFound(s, { item: 'valence-O' }, numF(4))!.ideas).toContain('p-only')
    expect(F.judgeFound(s, { item: 'valence-O' }, numF(6))!.right).toBe(true)
  })
  it('waves and orbitals: F1-4 zero, F1-5 a nucleus, F1-6 one out, F2-1 heights', () => {
    expect(F.judgeFound(s, { screen: 'F1-4', part: 'pick' }, chooseF('zero'))!.ideas).toContain('in-phase-cancels')
    expect(F.judgeFound(s, { screen: 'F1-5', part: 'tap' }, { kind: 'taps', targets: ['left-nucleus'] })!.ideas).toContain('node-at-nucleus')
    expect(F.judgeFound(s, { screen: 'F1-6', part: 'count' }, chooseF('1'))!.ideas).toContain('fewer-mos')
    expect(F.judgeFound(s, { screen: 'F2-1', part: 's' }, chooseF('above'))!.ideas).toContain('sigma-above-atoms')
    expect(F.judgeFound(s, { screen: 'F2-1', part: 'ss' }, chooseF('at'))!.ideas).toContain('antibonding-below')
  })
  it('the p pairs: end to end and side by side combine, a lying and a standing p do not (S19, S20)', () => {
    expect(F.pAnswer('end-same')).toBe('bonding')
    expect(F.pAnswer('end-flip')).toBe('antibonding')
    expect(F.pAnswer('side-flip')).toBe('antibonding')
    expect(F.pAnswer('none')).toBe('none')
    expect(F.pFive('side-same')).toBe('pi')
  })
  it('F2-6: H2 2 and 0, He2 2 and 2; He2 antibonding 0 is antibonding-ignored, the rule picks name their ideas', () => {
    expect(F.judgeFound(s, { item: 'F2-6', part: 'he2-a' }, numF(0))!.ideas).toEqual(['antibonding-ignored'])
    expect(F.judgeFound(s, { item: 'F2-6', part: 'he2-b' }, numF(4))!.ideas).toEqual(['antibonding-added'])
    expect(F.judgeFound(s, { item: 'F2-6', part: 'h2-b' }, numF(2))!.right).toBe(true)
    expect(F.judgeFound(s, { item: 'F2-6', part: 'rule' }, chooseF('any'))!.ideas).toEqual(['bonding-is-enough'])
  })
  it("L7's hold item and L10's compare items, the shape M-GUIDED's stand-ins assumed (mo-flow on mo/guided)", () => {
    expect(F.FOUND_JUDGES['hold-be2']!(s, { item: 'hold-be2' }, chooseF('no'))!.right).toBe(true)
    expect(F.FOUND_JUDGES['hold-be2']!(s, { item: 'hold-be2', part: 'be2p' }, chooseF('yes'))!.right).toBe(true)
    expect(F.FOUND_JUDGES['agree-N2']!(s, { item: 'agree-N2' }, chooseF('agree'))!.right).toBe(true)
    expect(F.FOUND_JUDGES['agree-F2']!(s, { item: 'agree-F2' }, chooseF('agree'))!.right).toBe(true)
    expect(F.FOUND_JUDGES['agree-O2']!(s, { item: 'agree-O2' }, chooseF('disagree'))!.right).toBe(true)
    expect(F.FOUND_JUDGES['agree-O2']!(s, { item: 'agree-O2' }, chooseF('agree'))!.right).toBe(false)
  })
})

describe('M-FOUND: tries (wrong-ideas.md §1.3, §1.4)', () => {
  it('a first-pick-final pick is settled by one try, and its masks lift', () => {
    let s = F.openFoundEntry({ ...fresh(), lesson: 'L1', set: 'main', ladder: { main: { phase: 'worked', streak: { count: 0, on: [] }, coverage: [], known: false } } }, 'item:F1-1')
    expect(s.masked).toEqual(['sum'])
    s = F.foundAnswer(s, { screen: 'F1-1', part: 'pick' }, chooseF('flat'))
    expect(s.answers['screen:F1-1:pick']).toMatchObject({ tries: 1, given: true })
    expect(s.masked).toEqual([])
  })
  it('the same wrong count twice is one try; the third miss hands the count over', () => {
    let s = F.openFoundEntry({ ...fresh(), lesson: 'L0', set: 'valence', ladder: { valence: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known: false } } }, 'item:valence-He')
    s = F.foundAnswer(s, { item: 'valence-He' }, numF(8))
    s = F.foundAnswer(s, { item: 'valence-He' }, numF(8))
    expect(s.answers['item:valence-He']!.tries).toBe(1)
    s = F.foundAnswer(s, { item: 'valence-He' }, numF(0))
    s = F.foundAnswer(s, { item: 'valence-He' }, numF(8))
    expect(s.answers['item:valence-He']).toMatchObject({ tries: 3, given: true })
  })
  it('F2-1: σ1s gets two tries, σ*1s one (three heights, then two)', () => {
    let s = F.openFound(fresh(), 'L2')
    s = F.foundAnswer(s, { screen: 'F2-1', part: 's' }, chooseF('above'))
    expect(F.openPart(s)!.id).toBe('s')
    s = F.foundAnswer(s, { screen: 'F2-1', part: 's' }, chooseF('at'))
    expect(s.answers['screen:F2-1:s']!.given).toBe(true)
    s = F.foundAnswer(s, { screen: 'F2-1', part: 'ss' }, chooseF('at'))
    expect(s.answers['screen:F2-1:ss']!.given).toBe(true)
  })
  it('F2-L: a label has two places, so its first wrong drop is final and puts it in its place (wrong-ideas.md §1.4)', () => {
    let s = F.openFoundEntry({ ...fresh(), lesson: 'L2', set: 'main', ladder: { main: { phase: 'faded', streak: { count: 0, on: [] }, coverage: [], known: false } } }, 'he2')
    s = F.foundAnswer(s, { screen: 'F2-L', part: 'count' }, numF(4))
    const ask = { screen: 'F2-L', part: 'labels' }
    s = F.foundAnswer(s, ask, { kind: 'labels', map: { s: 'high' } })
    expect(s.answers['screen:F2-L:labels']!.answer).toEqual({ kind: 'labels', map: { s: 'low' } })
    expect(F.openPart(s)!.id).toBe('labels')
    s = F.foundAnswer(s, ask, { kind: 'labels', map: { ss: 'high' } })
    expect(s.answers['screen:F2-L:labels']).toMatchObject({ right: false, given: true, answer: { kind: 'labels', map: { s: 'low', ss: 'high' } } })
    expect(F.openPart(s)).toBeNull()
  })
  it('only the open part takes an answer', () => {
    const s = F.openFound(fresh(), 'L2')
    expect(F.foundAnswer(s, { screen: 'F2-1', part: 'ss' }, chooseF('above'))).toBe(s)
  })
})

describe('M-FOUND: whole lessons from the first entry to the gate (ladder §2.3)', () => {
  const run = (lesson: LessonId, s0 = F.openFound(fresh(), lesson)) => {
    let s = s0
    let n = 0
    for (; n < 1500 && !s.solved.includes(lesson); n++) {
      const before = s
      s = stepF(s)
      if (s === before) throw new Error(`${lesson} stuck on ${s.entry} ${s.screen} ${F.openPart(s)?.id}`)
    }
    return { s, n }
  }
  for (const lesson of ['L0', 'L1', 'L2', 'L6'] as const)
    it(`${lesson} reaches its gate and is saved known`, () => {
      const { s } = run(lesson)
      expect(s.solved).toContain(lesson)
      expect(s.entry).toBeNull()
    })
  it('L0 is known only when all three sets close, and each set saves nothing on its own', () => {
    let s = F.openFound(fresh(), 'L0')
    expect(s.set).toBe('boxes')
    for (let i = 0; i < 400 && !s.ladder.boxes?.known; i++) s = stepF(s)
    expect(s.ladder.boxes!.known).toBe(true)
    expect(s.solved).not.toContain('L0')
    expect(s.set).toBe('valence')
    expect(s.screen).toBe('F0-2')
  })
  it('L0 valence: the first independent item is helium or lithium', () => {
    let s = F.openFound(fresh(), 'L0', 'valence')
    s = stepF(s)
    s = stepF(s)
    expect(['item:valence-He', 'item:valence-Li']).toContain(s.entry)
  })
  it('L1: the gate waits for both kinds of picture, and a miss on the node tap is not clean', () => {
    let s = F.openFound(fresh(), 'L1')
    for (let i = 0; i < 200 && here(s).phase !== 'independent'; i++) s = stepF(s)
    expect(s.screen).toBe('F1-I')
    const base = s
    s = { ...base, draft: { setup: chooseF('anti-l') } }
    s = F.foundAnswer(s, { item: 'F1-I', part: 'q1' }, chooseF('antibonding'))
    expect(F.openPart(s)!.id).toBe('q2')
    expect(s.masked).toEqual(['sum', 'density'])
    s = F.foundAnswer(s, { item: 'F1-I', part: 'q2' }, { kind: 'taps', targets: ['right-nucleus'] })
    expect(F.foundClean(s)).toBe(false)
    s = F.foundNext(s)
    expect(here(s).streak.count).toBe(0)
    expect(s.queue.some((q) => q.entry === 'item:F1-I')).toBe(true)
    const { s: done } = run('L1', s)
    expect(here(done).coverage).toEqual(expect.arrayContaining(["item('F1-I', 'bonding')", "item('F1-I', 'antibonding')"]))
  })
  it('L2: two clean rounds of the three item kinds close the gate, one round does not', () => {
    let s = F.openFound(fresh(), 'L2')
    for (let i = 0; i < 200 && here(s).phase !== 'independent'; i++) s = stepF(s)
    let rounds = 0
    for (let i = 0; i < 200 && !s.solved.includes('L2'); i++) {
      const was = here(s).streak.count
      s = stepF(s)
      if (here(s).streak.count > was) rounds++
      if (rounds === 1 && s.entry && here(s).streak.count === 1) expect(s.solved).not.toContain('L2')
    }
    expect(rounds).toBe(2)
    expect(s.solved).toContain('L2')
  })
  it('L6: F1-P2 ends with the z beat and H4 as two Next parts before F1-P3', () => {
    let s = F.openFound(fresh(), 'L6')
    for (let i = 0; i < 40 && s.screen !== 'F1-P2'; i++) s = stepF(s)
    for (let i = 0; i < 10 && F.openPart(s)?.id !== 'z'; i++) s = stepF(s)
    expect(F.openPart(s)!.kind).toBe('next')
    s = F.foundNext(s)
    expect(F.openPart(s)!.id).toBe('h4')
    s = F.foundNext(s)
    s = F.foundNext(s)
    expect(s.screen).toBe('F1-P3')
  })
  it('L3 faded: F2-5 opens the fill with the app\'s two σ1s electrons and 2 in the bank', () => {
    let s = F.openFoundEntry({ ...fresh(), lesson: 'L3', set: 'main', ladder: { main: { phase: 'faded', streak: { count: 0, on: [] }, coverage: [], known: false } } }, 'he2')
    expect(s.screen).toBe('F2-5')
    s = F.foundAnswer(s, { screen: 'F2-5', part: '1' }, chooseF('yes'))
    expect(s.predictions['He2-forms']).toEqual({ pick: 'yes', committed: true })
    s = F.foundNext(s)
    expect(s.screen).toBeNull()
    expect(s.step).toBe('G3')
    expect(s.board.placed.sigma1s).toEqual(['up', 'down'])
    expect(s.board.owner.sigma1s).toEqual(['app', 'app'])
    expect(s.board.bank).toBe(2)
  })
})

describe('M-FOUND: foundations/shot.ts writes out shotVersion for its own places (it may not import ui/)', () => {
  const shots = ['H1.add', 'H1.cancel', 'H2.bloom', 'H2.node', 'H2.zero', 'H3.forms', 'H3.apart', 'H4'] as const
  const places: { lesson: LessonId | null; phase: Phase | null; context: ShotContext }[] = []
  for (const lesson of [null, 'L1', 'L3', 'L4', 'L6', 'L14'] as const)
    for (const phase of [null, 'worked', 'faded', 'independent'] as const)
      for (const context of ['step', 'waves', 'reopened', 'third-miss'] as const) places.push({ lesson, phase, context })
  it('foundPick equals shotVersion at every foundations-shaped place and tier', async () => {
    const { foundPick } = await import('../src/modules/mo/foundations/shot')
    for (const sh of shots)
      for (const at of places)
        for (const tier of ['full', 'lite', 'still'] as const) {
          const [shot, part = null] = sh.split('.') as [ShotId, string | undefined]
          // the places a foundations screen asks: H3 only in L3, H4 only in L6, H1 and H2 in L1, L6 and the Waves tab
          if (sh.startsWith('H3') && at.lesson !== 'L3') continue
          if (sh === 'H4' && at.lesson !== 'L6') continue
          if ((sh.startsWith('H1') || sh.startsWith('H2')) && !['L1', 'L6', null].includes(at.lesson)) continue
          const want = shotVersion({ shot, part }, at, tier)
          const got = foundPick(sh, at, tier)
          expect(got ?? { play: null }, `${sh} ${JSON.stringify(at)} ${tier}`).toEqual(want.play === null ? { play: null } : want)
        }
  })
})

describe('M-FOUND fix round 2: runFilm follows the director (design r1: skip, clock)', () => {
  it('a skip lands the end of C at once, runs the rest of D in 200 ms and resolves then, not at the full end', async () => {
    const { vi } = await import('vitest')
    vi.useFakeTimers({ toFake: ['performance', 'setTimeout'] })
    try {
      const { runFilm } = await import('../src/modules/mo/foundations/shot')
      const b = { A: 0, B: 300, C: 1200, D: 1600, end: 2150 }
      const t0 = performance.now()
      let skipped = false
      const jobs = new Set<() => void>()
      const ctx = {
        shots: { beats: () => b, play: () => new Promise<void>((r) => setTimeout(r, 0)), stamp: () => ({ startedAt: t0, skipped, done: false }) },
        motion: {
          tween: (_ms: number, _c: unknown, f: () => void) => {
            let res!: () => void
            const done = new Promise<void>((r) => (res = r))
            jobs.add(f)
            return { stop: () => { jobs.delete(f); res() }, done, running: true }
          },
        },
        signal: new AbortController().signal,
      } as never
      const seen: number[] = []
      let over = false
      const film = runFilm(ctx, { play: 'H1', part: 'add', version: 'full', cuts: 'none' }, (t) => seen.push(t)).then(() => (over = true))
      const tick = (ms: number) => {
        vi.advanceTimersByTime(ms)
        for (const f of [...jobs]) f()
      }
      tick(500)
      expect(seen.at(-1)).toBe(500)
      skipped = true
      tick(16)
      expect(seen.at(-1)).toBe(1600)
      tick(100)
      expect(seen.at(-1)).toBeGreaterThan(1600)
      tick(100)
      await Promise.resolve()
      await vi.runAllTimersAsync()
      await film
      expect(over).toBe(true)
      expect(seen.at(-1)).toBe(Infinity)
      // the whole film took 716 ms, not 2150
      expect(performance.now() - t0).toBeLessThan(800)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('M-FOUND fix round 2: misses on the ladder (code review 2, 4, 9)', () => {
  /** A wrong answer for the open part of F0-3i or F1-I. */
  const wrongFor = (s: F.State, p: F.FoundPart): F.Answer => {
    const setup = F.setupOf(s)
    if (s.screen === 'F0-3i') return setup.startsWith('along') ? { kind: 'taps', targets: ['y'] } : setup.startsWith('across') ? { kind: 'taps', targets: ['x', 'y'] } : chooseF('s')
    if (p.id === 'q2') return { kind: 'taps', targets: ['right-nucleus'] }
    return chooseF(setup.startsWith('anti') ? 'bonding' : 'antibonding')
  }
  /** Runs a lesson to its gate, missing the first `misses` items of `item` once each; returns each same-entry reopen. */
  const runWithMisses = (lesson: LessonId, set: string | undefined, item: string, misses: number) => {
    let s = F.openFound(fresh(), lesson, set)
    const reopens: { before: F.State; after: F.State }[] = []
    let missed = 0
    let missedThis = false
    for (let n = 0; n < 2000 && !(set ? s.ladder[set]?.known : s.solved.includes(lesson)); n++) {
      const before = s
      const p = F.openPart(s)
      if (p && p.kind === 'ask' && s.entry === item && here(s).phase === 'independent' && missed < misses && !missedThis) {
        s = F.foundAnswer(s, p.ask, wrongFor(s, p))
        missedThis = true
        missed++
        // a first-pick-final miss settles; a three-try one gets its other tries right
      } else s = stepF(s)
      if (s === before) throw new Error(`stuck on ${s.entry} ${s.screen} ${p?.id}`)
      if (before.entry !== null && s.entry === before.entry && F.foundOpened(before, s)) {
        reopens.push({ before, after: s })
        missedThis = false
      } else if (s.entry !== before.entry) missedThis = false
    }
    return { s, reopens }
  }
  for (const [lesson, set, item] of [['L0', 'shapes', 'item:shapes-F0-3i'], ['L1', undefined, 'item:F1-I']] as const)
    it(`${item}: a miss brings the same item back, and it opens fresh: no answers, wrong tries, picks or hints carried over`, () => {
      const { s, reopens } = runWithMisses(lesson, set, item, 2)
      expect(set ? s.ladder[set]!.known : s.solved.includes(lesson)).toBe(true)
      expect(reopens.length).toBeGreaterThan(1)
      for (const { after } of reopens) {
        expect(after.answers).toEqual({})
        expect(after.lastWrong).toEqual({})
        expect(after.hints).toEqual({})
        expect(Object.keys(after.draft).filter((k) => k !== 'setup')).toEqual([])
        expect(F.openPart(after)?.kind).toBe('ask')
      }
    })
  it('foundOpened: a Next inside one entry is not a new opening; a new entry or the same entry reopened is', () => {
    let s = F.openFound(fresh(), 'L6')
    const a = s
    s = stepF(s)
    expect(F.foundOpened(a, s)).toBe(false)
    expect(F.foundOpened(a, { ...a, entry: 'item:F1-P2' })).toBe(true)
  })
  it('a first-pick-final miss brings the item back after one other item; a handed-over three-try count after three (ladder §2.3, lead ruling Q9)', () => {
    let s = F.openFound(fresh(), 'L1')
    for (let i = 0; i < 200 && here(s).phase !== 'independent'; i++) s = stepF(s)
    s = { ...s, draft: { setup: chooseF('same+') } }
    s = F.foundAnswer(s, { item: 'F1-I', part: 'q1' }, chooseF('antibonding'))
    expect(s.answers['item:F1-I:q1']).toMatchObject({ tries: 1, given: true })
    s = F.foundNext(s)
    expect(s.queue.find((q) => q.entry === 'item:F1-I')?.after).toBe(1)
    let v = F.openFound(fresh(), 'L0', 'valence')
    for (let i = 0; i < 50 && here(v).phase !== 'independent'; i++) v = stepF(v)
    const e = v.entry!
    for (const n of [9, 10, 11]) {
      const p = F.openPart(v)!
      v = F.foundAnswer(v, p.ask, numF(n))
    }
    expect(Object.values(v.answers).some((r) => r.given && r.tries === 3)).toBe(true)
    v = F.foundNext(v)
    expect(v.queue.find((q) => q.entry === e)?.after).toBe(3)
  })
  it('L6: the six-orbital count never comes before the per-atom count is answered clean (ladder A-18, M-0015)', () => {
    let s = F.openFound(fresh(), 'L6')
    for (let i = 0; i < 200 && here(s).phase !== 'independent'; i++) s = stepF(s)
    let atomClean = false
    let sawSix = false
    let missedAtom = false
    for (let i = 0; i < 400 && !s.solved.includes('L6'); i++) {
      if (s.entry === 'item:mo-count-six' && !sawSix) {
        sawSix = true
        expect(atomClean, 'mo-count-six before a clean p-count-atom').toBe(true)
      }
      const p = F.openPart(s)
      if (s.entry === 'item:p-count-atom' && p?.kind === 'ask' && !missedAtom) {
        missedAtom = true
        s = F.foundAnswer(s, p.ask, numF(6))
        s = stepF(s)
        continue
      }
      const before = s
      s = stepF(s)
      if (before.entry === 'item:p-count-atom' && s.entry !== before.entry && F.foundClean(before)) atomClean = true
    }
    expect(missedAtom && sawSix).toBe(true)
    expect(s.solved).toContain('L6')
  })
})

describe('M-FOUND (code review of fix round 3, finding 2): the haptic of a committed answer', () => {
  it('a right F2-5 pick buzzes nothing (H3.apart gives the haptic); shots give their own; one haptic otherwise', async () => {
    const { commitFeel } = await import('../src/modules/mo/foundations/env')
    expect(commitFeel('F2-5', 'screen:F2-5:1', true)).toBeNull()
    expect(commitFeel('F1-4', 'screen:F1-4:pick', true)).toBeNull()
    expect(commitFeel('F2-3', 'screen:F2-3:count', false)).toBeNull()
    expect(commitFeel('F2-3', 'screen:F2-3:count', true)).toBe('bond')
    expect(commitFeel('F2-1', 'screen:F2-1:s', true)).toBe('land')
    expect(commitFeel('F2-L', 'screen:F2-L:labels', true)).toBe('land')
    expect(commitFeel('F1-6', 'screen:F1-6:count', true)).toBe('bond')
  })
})
