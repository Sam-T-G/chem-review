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
import { LESSON_IDS, LESSONS, MODULE_SHOTS, phasesOf, SHOT_CONTEXTS, SUB_STEPS, type LessonId, type Phase, type ShotContext, type ShotId, type SubStep } from '../src/modules/mo/flow'
import { createStore } from '../src/modules/mo/store'
import { beatsOf, SHOT_ROWS, shotVersion, type ShotPick, type ShotResult } from '../src/modules/mo/ui/shots'
// M-MAP (W5)
import { lessonLine, changedSince, doneTable, endLine, firstVisit, gateEvent, gatePick, glowTarget, GROUPS, LINEUP, lineupLayout, MAP_IDS, mapRows, molsOf, needsOf, notation, nudgeAct, placementLink, probeStop, rowLabel, tabOpen, testOutMissed, upNext, type Progress } from '../src/modules/mo/map/model'
import type { SceneObject } from '../src/modules/mo/art/map'
import { mapPicture, mapScene } from '../src/modules/mo/map/picture'
import { PLANTED as PLANTED_PICTURES } from './fixtures/planted-map-picture'
import { abandon, afterProbe, entryEnded, PROBES, probeLesson, probeStepName, probeTests, verdict } from '../src/modules/mo/map/probes'
import { MO_LESSONS } from '../src/modules/mo/contract'
import { testOut } from '../src/modules/mo/actions'
import { mapOwns, panelHtml } from '../src/modules/mo/ui/panel'
import { markup, text, WORDS } from '../src/modules/mo/words'
import { motion } from '../src/theme/tokens'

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
  // 128 PM-settled entries, plus M-SRC's three bond order 0 magnet places (lead ruling 2026-11-30, notes S-MAG-BO0)
  it('has the PM-settled 128 entries plus the 3 bond order 0 magnet places', () => {
    expect(fixture.entries.length).toBe(131)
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
    // lead ruling on review w4b-mguided-code B5: L14 runs in runs of 5 with a series in each, so its pool's species
    // are every species of L3 to L13, each at least once, and its series are L13's
    const pool = LESSONS.L14.pools.independent
    const species = pool.filter((e) => !e.startsWith('series:'))
    expect(new Set(species)).toEqual(want)
    const l13 = [...LESSONS.L13.pools.worked, ...LESSONS.L13.pools.faded, ...LESSONS.L13.pools.independent]
    for (const e of pool.filter((x) => x.startsWith('series:'))) expect(l13, e).toContain(e)
    expect(pool.length % 5).toBe(0)
  })
  // ---- M-EXTRAS: the lead's Q57 ruling (BUILD-LOG 2026-11-30) supersedes the chem-check hold: the X1 pool is
  // closed-shell, O2 and B2 are out of it (not held), CN- runs worked and independent, N2 faded, F2 and C2 independent
  it('X1: CN- worked then independent, N2 faded, F2 and C2 independent; O2 and B2 out, nothing held (lead ruling Q57)', () => {
    expect(LESSONS.X1.pools).toEqual({ worked: ['item:x1-cn'], faded: ['n2'], independent: ['item:x1-cn', 'f2', 'c2'], spiral: [] })
    expect(LESSONS.X1.held ?? []).toEqual([])
    const all = [...LESSONS.X1.pools.worked, ...LESSONS.X1.pools.faded, ...LESSONS.X1.pools.independent]
    expect(all).not.toContain('o2')
    expect(all).not.toContain('b2')
    expect(LESSONS.X1.coverage.map((k) => k.id)).toEqual(["item('x1-cn')", 'one homonuclear species'])
  })
  it('X2: one ozone entry run as one pass, twice (ladder X2 gate)', () => {
    expect(LESSONS.X2.pools).toEqual({ worked: [], faded: [], independent: ['item:ozone'], spiral: [] })
    expect(LESSONS.X2.streak).toBe(2)
    expect(LESSONS.X2.coverage.map((k) => k.id)).toEqual(["item('ozone')"])
  })
  // ---- end M-EXTRAS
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

// =============================================================================================
// M-GUIDED (W4b): the step rules, run with the moves a student makes (platform.md §6.3, TS4).
import * as A from '../src/modules/mo/actions'
import { fill as moFill, fillCount as moFillCount, orderFor as moOrderFor, rank as moRank } from '../src/chem/mo'
import { CORE_RUN_SPECIES as CORE_SPECIES } from '../src/modules/mo/flow'

const sp = (key: string) => {
  const p = parseMoKey(key)
  if (!p.ok) throw new Error(key)
  return p.s
}
/** A lesson opened on one entry and phase, at its first step. */
function at(lesson: LessonId, entry: string, phase: Phase = 'independent'): A.State {
  const s = A.openLesson(initialState('lessons'), lesson)
  return A.openEntryAt(s, entry, phase)
}
const num = (value: number): A.Answer => ({ kind: 'number', value })
const pick = (value: string): A.Answer => ({ kind: 'choice', value })
const ans = (s: A.State, step: string, v: A.Answer) => A.answer(s, { step: step as never }, v)

describe('M-GUIDED: the order of a species\' sub-steps (ladder §1, §2.1)', () => {
  it('groups: G1a and G1b share a screen, G4.1 to G4.4 share one, G3c.move and G3c.dir share one', () => {
    expect(['G1a', 'G1b', 'G2', 'G3c.move', 'G3c.dir', 'G3', 'G4.1', 'G4.4', 'G5.2', 'G6', 'G7.1'].map((x) => A.groupOf(x as never))).toEqual(['G1', 'G1', 'G2', 'G3c', 'G3c', 'G3', 'G4', 'G4', 'G5', 'G6', 'G7'])
  })
  it('L5 on H2: G4.4 only on bond order 0, so H2 runs G1a to G5.2 without it; He2 has it', () => {
    expect(A.stepsFor(at('L5', 'h2'))).toEqual(['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1', 'G5.2'])
    expect(A.stepsFor(at('L5', 'he2'))).toContain('G4.4')
  })
  it('L12 runs G3c on an ion before G3; L11 does not', () => {
    const s = at('L12', 'o2-p2')
    expect(A.stepsFor(s).slice(0, 6)).toEqual(['G1a', 'G1b', 'G2', 'G3c.move', 'G3c.dir', 'G3'])
    expect(A.changesOf(s)!.map((c) => c.level)).toEqual(['pi2p-star', 'pi2p-star'])
    expect(A.stepsFor(at('L11', 'n2'))).not.toContain('G3c.move')
  })
  it('L13: G7 only on the last member of a series, G6 only on the first', () => {
    const s = at('L13', 'series:h2,h2-p1,h2-m1')
    expect(A.stepsFor(s)).toContain('G6')
    expect(A.stepsFor(s)).not.toContain('G7.1')
    const last = { ...s, member: 2, species: 'h2-m1' }
    expect(A.stepsFor(last)).toContain('G7.1')
    expect(A.stepsFor(last)).not.toContain('G6')
  })
  it('a P step opens filled in: L3\'s G2 is recorded as the app\'s and draws the 1s diagram\'s fill only at G3', () => {
    let s = at('L3', 'h2-p1')
    expect(s.step).toBe('G1a')
    s = ans(s, 'G1a', { kind: 'atoms', counts: { H: 1 } })
    expect(s.step).toBe('G1b')
    s = ans(s, 'G1b', num(1))
    expect(A.groupDone(s)).toBe(true)
    s = A.next(s)
    expect(s.step).toBe('G2')
    expect(s.answers.G2).toMatchObject({ right: true, tries: 0, given: false })
    expect(Object.keys(s.board.placed)).toEqual([])
  })
})

describe('M-GUIDED: tries and the answer handed over (wrong-ideas.md §1.3, §1.4)', () => {
  it('a typed count: the same wrong answer again is not a new try; the third miss hands it over', () => {
    let s = at('L5', 'o2')
    s = ans(s, 'G1a', { kind: 'atoms', counts: { O: 8 } })
    s = ans(s, 'G1a', { kind: 'atoms', counts: { O: 8 } })
    expect(s.answers.G1a).toMatchObject({ tries: 1, right: false, given: false })
    s = ans(s, 'G1a', { kind: 'atoms', counts: { O: 2 } })
    expect(s.step).toBe('G1a')
    s = ans(s, 'G1a', { kind: 'atoms', counts: { O: 7 } })
    expect(s.answers.G1a).toMatchObject({ tries: 3, right: false, given: true })
    expect(s.step).toBe('G1b')
  })
  it('an answer for another step, or one the step does not take, is refused: no try', () => {
    const s = at('L5', 'o2')
    expect(ans(s, 'G1b', num(12))).toBe(s)
    expect(ans(s, 'G1a', pick('1s'))).toBe(s)
  })
  it('G2 (three pictures) gives the answer on try 2; the two-way form on Li2 on try 1', () => {
    let s = toStep(at('L9', 'o2'), 'G2')
    s = ans(s, 'G2', pick('mixed'))
    expect(s.answers.G2).toMatchObject({ tries: 1, given: false })
    s = ans(s, 'G2', pick('1s'))
    expect(s.answers.G2).toMatchObject({ tries: 2, given: true })
    let li = toStep(at('L9', 'li2'), 'G2')
    expect(A.shortForm(li)).toBe(true)
    li = ans(li, 'G2', pick('1s'))
    expect(li.answers.G2).toMatchObject({ tries: 1, given: true })
  })
  it('G4.2 judges each box on its own; G4.3 hands the bond order over on try 3', () => {
    let s = toStep(at('L4', 'o2'), 'G4.2')
    s = A.answer(s, { step: 'G4.2' }, { kind: 'tallies', bonding: 8, antibonding: 0 })
    expect(s.answers['G4.2']!.parts).toEqual({ bonding: { tries: 1, right: true }, antibonding: { tries: 1, right: false } })
    s = A.answer(s, { step: 'G4.2' }, { kind: 'tallies', bonding: 8, antibonding: 4 })
    expect(s.answers['G4.2']).toMatchObject({ right: true, tries: 2 })
    expect(s.step).toBe('G4.3')
    for (const v of [4, 3, 1]) s = ans(s, 'G4.3', num(v))
    expect(s.answers['G4.3']).toMatchObject({ tries: 3, given: true })
  })
  it('G4.4 and G5.2 are first pick final', () => {
    let he = toStep(at('L4', 'he2'), 'G4.4')
    he = ans(he, 'G4.4', pick('yes'))
    expect(he.answers['G4.4']).toMatchObject({ tries: 1, given: true })
    let o = toStep(at('L5', 'o2'), 'G5.2')
    o = ans(o, 'G5.2', pick('diamagnetic'))
    expect(o.answers['G5.2']).toMatchObject({ tries: 1, given: true })
  })
  it('G4.1: each level is judged per drop; the third miss on a level moves it into its box', () => {
    let s = toStep(at('L4', 'o2'), 'G4.1')
    s = A.sortLevel(s, 'pi2p', 'antibonding')
    s = A.sortLevel(s, 'pi2p', 'antibonding')
    s = A.sortLevel(s, 'pi2p', 'antibonding')
    const r = s.answers['G4.1']!
    expect(r.parts!.pi2p).toEqual({ tries: 3, right: false })
    expect(r.answer).toEqual({ kind: 'sort', sort: { pi2p: 'bonding' } })
    for (const l of ['sigma2s', 'sigma2p'] as const) s = A.sortLevel(s, l, 'bonding')
    for (const l of ['sigma2s-star', 'pi2p-star'] as const) s = A.sortLevel(s, l, 'antibonding')
    expect(s.answers['G4.1']).toMatchObject({ given: true, right: false })
    expect(s.step).toBe('G4.2')
  })
  it('G3: a wrong fill is a try with the engine\'s idea; three failed checks put the right fill on the board as the app\'s', () => {
    let s = toStep(at('L8', 'c2'), 'G3')
    const order = moOrderFor(sp('c2'))
    const wrong = moFillCount(8, 'unmixed')
    expect(order).toBe('mixed')
    s = A.answer(s, { step: 'G3' }, { kind: 'fill', fill: wrong })
    expect(A.judge(s, { step: 'G3' }, { kind: 'fill', fill: wrong })!.ideas.length).toBeGreaterThan(0)
    s = A.answer(s, { step: 'G3' }, { kind: 'fill', fill: {} })
    s = A.answer(s, { step: 'G3' }, { kind: 'fill', fill: { sigma2s: ['up'] } })
    expect(s.answers.G3).toMatchObject({ tries: 3, given: true })
    expect(s.board.placed).toEqual(moFill(sp('c2')).fill)
    expect(Object.values(s.board.owner).flat().every((w) => w === 'app')).toBe(true)
  })
  it('G5.2 after a right G5.1 reads a wrong word as the two words swapped (W-MO-40)', () => {
    let s = toStep(at('L5', 'o2'), 'G5.1')
    const marks = [{ key: 'pi2p-star-y', spot: 'left' }, { key: 'pi2p-star-z', spot: 'left' }] as const
    for (const m of marks) s = A.toggleMark(s, m)
    s = A.answer(s, { step: 'G5.1' }, { kind: 'marks', marks: s.board.marks })
    expect(s.answers['G5.1']).toMatchObject({ right: true })
    expect(s.step).toBe('G5.2')
    expect(A.judge(s, { step: 'G5.2' }, pick('diamagnetic'))!.ideas).toEqual(['terms-swapped'])
  })
  it('G7.2 asks part by part; a pair hands each part over on the first wrong pick', () => {
    let s = toStep(at('L13', 'series:b2,b2-p1'), 'G7.2')
    expect(A.g72Part(s)).toBe('a')
    s = ans(s, 'G7.2', pick('b2-p1'))
    expect(A.g72Part(s)).toBe('b')
    s = ans(s, 'G7.2', pick('b2'))
    expect(A.g72Part(s)).toBe('c')
  })
})

describe('M-GUIDED: the ladder (ladder §2.3, §2.4)', () => {
  it('a clean independent try adds to the streak; a miss resets it and brings the entry back after 1 other', () => {
    let s = at('L4', 'h2-m1')
    s = runClean(s)
    expect(A.here(s).streak.count).toBe(1)
    const missed = s.entry!
    s = runWith(s, { 'G4.3': [num(3)] })
    expect(A.here(s).streak.count).toBe(0)
    expect(s.queue.find((q) => q.entry === missed)?.after).toBe(1)
  })
  it('an answer handed over on the new step brings the entry back after 3 others', () => {
    let s = at('L4', 'h2-m1')
    const e = s.entry!
    s = runWith(s, { 'G4.3': [num(3), num(4), num(2)] })
    expect(s.queue.find((q) => q.entry === e)?.after).toBe(3)
  })
  it('the gate closes with the streak and every coverage kind: L4 known after clean tries on ½ and 0 species', () => {
    let s = at('L4', 'h2-m1')
    for (let i = 0; i < 6 && !s.solved.includes('L4'); i++) s = runClean(s)
    expect(s.solved).toContain('L4')
    expect(s.ladder.main!.coverage).toEqual(expect.arrayContaining(['boHalf(s)', 'boZero(s)']))
    // the lesson stays on screen for its gate (H9), with no entry running
    expect([s.lesson, s.entry, s.step]).toEqual(['L4', null, null])
  })
})

describe('M-GUIDED: worked examples and predictions (ladder §2.2, MO7)', () => {
  it('L5 worked on H2: Next shows each line, the pick commits on one tap, then G5 is the app\'s', () => {
    let s = toStep(at('L5', 'h2', 'worked'), 'G5.1')
    expect(A.worked(s)?.at).toBe('G5.1')
    for (let i = 0; i < 3; i++) s = A.next(s)
    expect(s.move).toBe(3)
    expect(A.next(s)).toBe(s)
    s = A.predictWorked(s, 'paramagnetic')
    expect(s.predictions.worked).toEqual({ pick: 'paramagnetic', committed: true })
    const done = A.next(s)
    // G5 is H2's last group: the entry ends and the faded phase opens on H2^+
    expect(done.entry).toBe('h2-p1')
    expect(here(done).phase).toBe('faded')
  })
  it('PR-O2-LEWIS masks unpaired and magnetism on O2 until G5.1 is settled', () => {
    let s = at('L10', 'item:PR-O2-LEWIS', 'faded')
    expect(A.openPrediction(s)?.id).toBe('PR-O2-LEWIS')
    expect(s.masked).toEqual(['unpaired', 'magnetism'])
    expect(A.next(s)).toBe(s)
    s = A.commitHook(s, 'paired')
    s = A.next(s)
    expect(s.entry).toBe('o2')
    expect(s.masked).toEqual(['unpaired', 'magnetism'])
    s = toStep(s, 'G5.1')
    s = A.answer(s, { step: 'G5.1' }, { kind: 'marks', marks: [] })
    s = A.answer(s, { step: 'G5.1' }, { kind: 'marks', marks: [{ key: 'pi2p-star-y', spot: 'left' }] })
    expect(s.masked).toEqual(['unpaired', 'magnetism'])
    s = A.answer(s, { step: 'G5.1' }, { kind: 'marks', marks: [{ key: 'pi2p-star-y', spot: 'left' }, { key: 'pi2p-star-z', spot: 'left' }] })
    expect(s.masked).toEqual([])
  })
})

/** Answer every step right until `step` opens (a test shortcut through the student's own moves). */
function toStep(s: A.State, step: string): A.State {
  for (let i = 0; i < 150 && s.step !== step; i++) s = rightMove(s)
  if (s.step !== step) throw new Error(`never reached ${step} (at ${s.step})`)
  return s
}
/** One right move on the current step, or Next when the group is done. */
function rightMove(s: A.State): A.State {
  if (A.worked(s)) {
    const w = A.worked(s)!
    if (s.move < w.lines.length) return A.next(s)
    if (w.predict && !s.predictions.worked?.committed) return A.predictWorked(s, w.predict.right)
    return A.next(s)
  }
  if (A.groupDone(s) || !s.step) return A.next(s)
  const x = A.speciesOf(s)!
  const f = moFill(x)
  const step = s.step
  if (step === 'G4.1') {
    const l = f.tally.find((t) => t.n > 0 && !s.answers['G4.1']?.parts?.[t.level])!
    return A.sortLevel(s, l.level, l.bonding ? 'bonding' : 'antibonding')
  }
  return A.answer(s, { step }, rightAnswer(s))
}
function rightAnswer(s: A.State): A.Answer {
  const x = A.speciesOf(s)!
  const f = moFill(x)
  switch (s.step) {
    case 'G1a': return { kind: 'atoms', counts: { [x.atoms[0]]: f.electrons / 2 + x.charge / 2 } }
    case 'G1b': return num(f.electrons)
    case 'G2': return pick(f.order)
    case 'G3c.move': {
      const ch = A.changesOf(s)!
      const done = Object.values(s.answers['G3c.move']?.parts ?? {}).filter((p) => p.right).length
      return { kind: 'change', delta: ch[done]!.delta, level: ch[done]!.level }
    }
    case 'G3c.dir': {
      const ch = A.changesOf(s)!
      const d = ch[ch.length - 1]!.after - ch[0]!.before
      return pick(d > 0 ? 'up' : d < 0 ? 'down' : 'same')
    }
    case 'G3': return { kind: 'fill', fill: f.fill }
    case 'G4.2': return { kind: 'tallies', bonding: f.bonding, antibonding: f.antibonding }
    case 'G4.3': return num(f.bondOrder)
    case 'G4.4': return pick(f.forms ? 'yes' : 'no')
    case 'G5.1': return { kind: 'marks', marks: (Object.entries(f.fill) as [string, string[]][]).filter(([, e]) => e.length === 1).map(([key]) => ({ key: key as never, spot: 'left' as const })) }
    case 'G5.2': return pick(f.magnetism)
    case 'G6': return { kind: 'config', terms: f.config.map((t) => ({ level: t.level, count: t.count })) }
    case 'G7.1': return { kind: 'ranking', groups: moRank(A.seriesOf(s)!, 'bond-order').groups }
    case 'G7.2': {
      const part = A.g72Part(s)!
      const key = part === 'c' ? 'stability' : part === 'a' || part === 'b' ? 'bond-strength' : 'bond-length'
      return pick(moRank(A.seriesOf(s)!, key).groups[0]![0]!)
    }
    default: throw new Error(`no right answer for ${s.step}`)
  }
}
/** Run the entry on screen to its end with right answers, except the listed wrong ones first on their steps. */
function runWith(s: A.State, wrong: Record<string, A.Answer[]>): A.State {
  const entry = s.entry
  const left = Object.fromEntries(Object.entries(wrong).map(([k, v]) => [k, [...v]]))
  for (let i = 0; i < 80 && s.entry === entry && s.lesson; i++) {
    const w = s.step ? left[s.step] : undefined
    if (w?.length && !A.settled(s.answers[s.step!])) s = A.answer(s, { step: s.step! }, w.shift()!)
    else s = rightMove(s)
  }
  return s
}
const runClean = (s: A.State) => runWith(s, {})

/** The items M-FOUND's screens ask (L7's hold item, L10's compare items) get stand-in judges here, so a whole-lesson
 *  run can answer them; M-FOUND's own judges replace these when it lands. */
const ITEM_RIGHT: Record<string, string> = { 'hold-be2': 'no', 'agree-N2': 'agree', 'agree-F2': 'agree', 'agree-O2': 'disagree' }
for (const [id, right] of Object.entries(ITEM_RIGHT)) A.ITEM_JUDGES[id] ??= (_s, _a, v) => (v.kind === 'choice' ? { right: v.value === right, ideas: [], choices: 2 } : null)
/** Answer the item entry on screen right, if it has a judge. */
function answerItem(s: A.State): A.State {
  const id = s.entry?.slice(5) ?? ''
  if (!ITEM_RIGHT[id] || A.settled(s.answers[`item:${id}`])) return s
  return A.answer(s, { item: id }, pick(ITEM_RIGHT[id]!))
}

describe('M-GUIDED: whole lessons from Start to the gate with right answers (platform.md §6.3)', () => {
  for (const lesson of ['L3', 'L4', 'L5', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13', 'L14'] as LessonId[]) {
    it(`${lesson} reaches its gate and is saved known`, () => {
      // L14 needs every lesson L1 to L13 known first (ladder L14)
      const before = lesson === 'L14' ? ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13'] : []
      let s = A.openLesson(initialState('lessons', before), lesson)
      let moves = 0
      for (; moves < 3000 && !s.solved.includes(lesson); moves++) {
        if (s.entry === 'item:PR-O2-LEWIS') {
          if (!A.settled(s.answers['item:PR-O2-LEWIS'])) s = A.answer(s, { item: 'PR-O2-LEWIS' }, num(0))
          else if (A.openPrediction(s)) s = A.commitHook(s, 'paired')
          else s = A.next(s)
          continue
        }
        if (A.openPrediction(s)) {
          s = A.commitHook(s, A.openPrediction(s)!.choices[0]!.value)
          continue
        }
        if (s.entry?.startsWith('item:') && answerItem(s) !== s) {
          s = answerItem(s)
          continue
        }
        const before = s
        s = s.step || A.worked(s) ? rightMove(s) : A.next(s)
        if (s === before) throw new Error(`${lesson} stuck at ${s.entry} ${s.step} move ${s.move}`)
      }
      expect(s.solved).toContain(lesson)
    })
  }
})

describe('M-GUIDED hand-off W1: the item judges are M-FOUND\'s (PM-2026-11-28-mguided §D)', () => {
  it('ITEM_JUDGES holds every FOUND_JUDGES judge, not a stand-in', () => {
    for (const id of Object.keys(A.FOUND_JUDGES)) expect(A.ITEM_JUDGES[id], id).toBe(A.FOUND_JUDGES[id])
  })
  /** Run a lesson to its gate; an item entry is answered wrong the first time it comes up, right after that. */
  const missThenPass = (lesson: LessonId, wrongOf: Record<string, string>) => {
    let s = A.openLesson(initialState('lessons'), lesson)
    const missed = new Set<string>()
    for (let moves = 0; moves < 3000 && !s.solved.includes(lesson); moves++) {
      if (s.entry === 'item:PR-O2-LEWIS') {
        if (!A.settled(s.answers['item:PR-O2-LEWIS'])) s = A.answer(s, { item: 'PR-O2-LEWIS' }, num(0))
        else if (A.openPrediction(s)) s = A.commitHook(s, 'paired')
        else s = A.next(s)
        continue
      }
      if (A.openPrediction(s)) {
        s = A.commitHook(s, A.openPrediction(s)!.choices[0]!.value)
        continue
      }
      const id = s.entry?.startsWith('item:') ? s.entry.slice(5) : ''
      if (wrongOf[id] && !A.settled(s.answers[`item:${id}`])) {
        const miss = !missed.has(id)
        missed.add(id)
        const out = A.answer(s, { item: id }, pick(miss ? wrongOf[id]! : ITEM_RIGHT[id]!))
        expect(out, `${lesson} ${id}: the real judge takes the pick`).not.toBe(s)
        expect(out.answers[`item:${id}`]!.right).toBe(!miss)
        s = out
        continue
      }
      const before = s
      s = s.step || A.worked(s) ? rightMove(s) : A.next(s)
      if (s === before) throw new Error(`${lesson} stuck at ${s.entry} ${s.step} move ${s.move}`)
    }
    return { s, missed }
  }
  it('L7 closes through the real hold judge after a miss on hold-be2', () => {
    const { s, missed } = missThenPass('L7', { 'hold-be2': 'yes' })
    expect(missed.has('hold-be2')).toBe(true)
    expect(s.solved).toContain('L7')
  })
  it('L10 closes through the real compare judges after a miss on agree-O2 (the streak resets and the pass runs clean)', () => {
    const { s, missed } = missThenPass('L10', { 'agree-O2': 'agree', 'agree-N2': 'disagree', 'agree-F2': 'disagree' })
    expect([...missed].sort()).toEqual(['agree-F2', 'agree-N2', 'agree-O2'])
    expect(s.solved).toContain('L10')
  })
})

describe('M-GUIDED hand-off W3: L0, L1, L2 and L6 run on the foundations ladder (PM-2026-11-28-mguided §D)', () => {
  const FIRST: Record<string, string> = { L0: 'F0-0', L1: 'F1-1', L2: 'F2-1', L6: 'F1-P1' }
  for (const lesson of ['L0', 'L1', 'L2', 'L6'] as LessonId[]) {
    it(`${lesson}: Start opens its first foundations screen, and Next is foundNext's`, () => {
      const s = A.openLesson(initialState('lessons'), lesson)
      const f = A.openFound(initialState('lessons'), lesson)
      expect({ set: s.set, entry: s.entry, screen: s.screen, step: s.step }).toEqual({ set: f.set, entry: f.entry, screen: FIRST[lesson], step: null })
      expect(A.next(s)).toEqual(A.foundNext(s))
      // the entry's end: Next takes the ladder's next entry the foundations way (its screens, never a G step)
      const end = { ...s, answers: Object.fromEntries(A.screensOf(s).flatMap((sc) => A.partsOf(s, sc)).map((p) => [A.askKey(p.ask), { tries: 1, right: true, answer: null, given: false }])), screen: null }
      const n = A.next(end)
      expect(n).toEqual(A.foundNext(end))
      expect(n.step).toBe(null)
    })
  }
})

describe('M-GUIDED hand-off W4: F2-4\'s worked move 1 and F2-6\'s continuation (PM-2026-11-28-mguided §D)', () => {
  it('F2-4: Next plays the app\'s first electron into σ1s with its line, the next Next opens the student\'s move, and the right fill leads on to F2-5', () => {
    let s = toStep(at('L3', 'h2', 'worked'), 'G3')
    expect(A.f24Part(s)).toBe('move1')
    expect(A.addElectron(s, 'sigma1s')).toBe(s)
    s = A.next(s)
    expect(A.f24Part(s)).toBe('line')
    expect(s.board.placed.sigma1s).toEqual(['up'])
    expect(s.board.owner.sigma1s).toEqual(['app'])
    expect(s.board.bank).toBe(1)
    expect(A.addElectron(s, 'sigma1s')).toBe(s)
    s = A.next(s)
    expect(A.f24Part(s)).toBe('fill')
    expect(A.f24Fill(s)).toBe(true)
    expect(A.next(s)).toBe(s)
    s = A.addElectron(s, 'sigma1s')
    expect(s.board.bank).toBe(0)
    s = A.answer(s, { step: 'G3' }, { kind: 'fill', fill: s.board.placed })
    expect(s.answers.G3).toMatchObject({ right: true, tries: 1 })
    s = A.next(s)
    expect({ entry: s.entry, phase: A.phaseOfState(s) }).toEqual({ entry: 'he2', phase: 'faded' })
    expect(A.screensOf(s)).toEqual(['F2-5'])
  })
  it('F2-6: after the last right answer, Next (foundNext, then the guided next) opens L4\'s worked H2 on its first step', () => {
    // the foundations part opens an entry's due screen from the store (foundations/part.ts screenDue)
    let s = A.openLesson(initialState('lessons'), 'L4')
    expect(A.screensOf(s)).toEqual(['F2-6'])
    s = A.openScreen(s, 'F2-6')
    const right: Record<string, A.Answer> = { 'h2-b': num(2), 'h2-a': num(0), 'he2-b': num(2), 'he2-a': num(2), rule: pick('more') }
    for (const part of A.partsOf(s)) s = A.foundAnswer(s, part.ask, right[part.id]!)
    expect(A.partsOf(s).every((p) => A.partDone(s, p))).toBe(true)
    const out = A.foundNext(s)
    expect(out.screen).toBe(null)
    const n = A.next(out)
    expect({ entry: n.entry, phase: A.phaseOfState(n), step: n.step, screen: n.screen }).toEqual({ entry: 'h2', phase: 'worked', step: A.stepsFor(n)[0], screen: null })
  })
})

describe('DEMO-FIX 1: G3c takes the move the ion needs, and nothing else (steps-g1-g3.md §5.10)', () => {
  const total = (s: A.State) => A.placedCount(s.board.placed)
  /** The entry's G3c, its prediction (PR-N2-PLUS, PR-O2-PLUS) committed first where it has one. */
  const g3c = (lesson: LessonId, entry: string, phase: Phase = 'independent') => {
    let s = at(lesson, entry, phase)
    const hook = A.openPrediction(s)
    if (hook) s = A.commitHook(s, hook.choices[0]!.value)
    return toStep(s, 'G3c.move')
  }
  it('a cation (L12 faded N2+): the parent\'s electrons can come off, one per electron the ion lacks, and none go on', () => {
    let s = g3c('L12', 'n2-p1', 'faded')
    expect(total(s)).toBe(10)
    expect(s.board.bank).toBe(0)
    const off = A.removeElectron(s, 'sigma2p')
    expect(total(off)).toBe(9)
    expect(off.board.bank).toBe(1)
    // once the count matches, a further removal is refused; the electron can go back where it came from (review B1:
    // the way back is open), and Undo puts it back too
    expect(A.removeElectron(off, 'sigma2s')).toBe(off)
    expect(A.addElectron(off, 'sigma2s')).toBe(off)
    expect(total(A.addElectron(off, 'sigma2p'))).toBe(10)
    expect(total(A.undo(off))).toBe(10)
  })
  it('an anion (L14 C2-): the bank holds the added electron, it goes on, and the parent\'s electrons stay', () => {
    let s = g3c('L12', 'c2-m1')
    expect(total(s)).toBe(8)
    expect(s.board.bank).toBe(1)
    expect(A.removeElectron(s, 'sigma2s')).toBe(s)
    const on = A.addElectron(s, 'sigma2p')
    expect(total(on)).toBe(9)
    expect(on.board.bank).toBe(0)
    // the added electron can come back off; nothing else
    expect(total(A.removeElectron(on, 'sigma2p'))).toBe(8)
  })
  it('a two-electron ion (O2 2+): two removals, then no more', () => {
    // each removal is judged before the next is taken (the panel answers it), as in the app
    const judged = (x: A.State, k: Parameters<typeof A.removeElectron>[1]) => {
      const out = A.removeElectron(x, k)
      return A.answer(out, { step: 'G3c.move' }, { kind: 'change', delta: -1, level: A.changedLevel(x.board.placed, out.board.placed)! })
    }
    let s = g3c('L12', 'o2-p2')
    s = judged(s, 'pi2p-star-y')
    expect(A.removeElectron(s, 'sigma2p')).not.toBe(s)
    s = judged(s, 'pi2p-star-z')
    expect(total(s)).toBe(10)
    expect(s.step).toBe('G3c.dir')
  })
})

describe('DEMO-FIX 2: the independent round goes on after a spiral or a returning entry (ladder §2.3, §2.4)', () => {
  /** Run a lesson with right answers; the independent phase's entries in the order they opened. */
  const run = (lesson: LessonId) => {
    let s = A.openLesson(initialState('lessons'), lesson)
    const seen: string[] = []
    for (let moves = 0; moves < 3000 && !s.solved.includes(lesson); moves++) {
      if (A.openPrediction(s)) {
        s = A.commitHook(s, A.openPrediction(s)!.choices[0]!.value)
        continue
      }
      if (s.entry === 'item:PR-O2-LEWIS') {
        s = !A.settled(s.answers['item:PR-O2-LEWIS']) ? A.answer(s, { item: 'PR-O2-LEWIS' }, num(0)) : A.next(s)
        continue
      }
      if (s.entry?.startsWith('item:') && answerItem(s) !== s) {
        s = answerItem(s)
        continue
      }
      const before = s
      s = s.step || A.worked(s) ? rightMove(s) : A.next(s)
      if (s.entry !== before.entry && s.entry && A.phaseOfState(s) === 'independent') seen.push(s.entry)
      if (s === before) throw new Error(`${lesson} stuck at ${s.entry} ${s.step}`)
    }
    return { s, seen }
  }
  it('L9: the round goes on after each spiral (no pool entry twice before the gate) and the gate closes within one round', () => {
    const l = LESSONS.L9
    const { s, seen } = run('L9')
    const round = l.pools.independent.length + l.pools.spiral.length
    const pooled = seen.filter((e) => l.pools.independent.includes(e))
    expect(new Set(pooled).size, seen.join(' ')).toBe(pooled.length)
    expect(s.solved).toContain('L9')
    expect(seen.length).toBeLessThanOrEqual(round)
  })
  for (const lesson of LESSON_IDS.filter((x) => LESSONS[x].pools.spiral.length > 0 && !['L0', 'L1', 'L2', 'L6', 'L14'].includes(x))) {
    it(`${lesson}: no independent pool entry waits more than one round plus the spirals`, () => {
      const l = LESSONS[lesson]
      const { seen } = run(lesson)
      const round = l.pools.independent.length + l.pools.spiral.length
      const first = seen.slice(0, round)
      // the gate can close before the round ends; until then the round reaches each entry in turn
      const shown = l.pools.independent.filter((e) => first.includes(e))
      expect(shown.length === l.pools.independent.length || seen.length < round, `${lesson}: ${seen.join(' ')}`).toBe(true)
    })
  }
})

describe('DEMO-FIX 3: the bank carries its glow target for the whole G3 fill', () => {
  it('after the first electron the cue is still the bank, and the dock still marks the bank as the cue', async () => {
    const { cueOf } = await import('../src/modules/mo/ui/panel')
    const { bankCue } = await import('../src/modules/mo/diagram/model')
    let s = toStep(at('L5', 'o2'), 'G3')
    expect(cueOf(s)).toBe('bank')
    expect(bankCue(s, A)).toBe(true)
    s = A.addElectron(s, 'sigma2s')
    expect(s.board.bank).toBeGreaterThan(0)
    expect(cueOf(s)).toBe('bank')
    expect(bankCue(s, A)).toBe(true)
    // an empty bank is no longer the place to act
    expect(bankCue({ ...s, board: { ...s.board, bank: 0 } }, A)).toBe(false)
  })
})

describe('DEMO-FIX review: G3c after a wrong move, judged by the board (demo-fix-review.md B1, B2)', () => {
  const total = (s: A.State) => A.placedCount(s.board.placed)
  const counts = (f: Partial<Record<string, readonly unknown[]>>) => Object.fromEntries(Object.entries(f).filter(([, e]) => (e?.length ?? 0) > 0).map(([k, e]) => [k, e!.length]))
  const g3c = (lesson: LessonId, entry: string, phase: Phase = 'independent') => {
    let s = at(lesson, entry, phase)
    const hook = A.openPrediction(s)
    if (hook) s = A.commitHook(s, hook.choices[0]!.value)
    return toStep(s, 'G3c.move')
  }
  /** A board action the way the panel runs it: when the count moves by one, the change is answered (judgeBoard). */
  const act = (s: A.State, f: (x: A.State) => A.State): A.State => {
    const out = f(s)
    const d = total(out) - total(s)
    const level = A.changedLevel(s.board.placed, out.board.placed)
    if ((d === 1 || d === -1) && level && out.step === 'G3c.move' && !A.settled(out.answers['G3c.move'])) return A.answer(out, { step: 'G3c.move' }, { kind: 'change', delta: d as 1 | -1, level })
    return out
  }
  const ionFill = (s: A.State) => counts(fill(A.speciesOf(s)!).fill)
  it('B1: after a wrong removal on N2+, only the way back is open: a further removal is refused, putting it back works, the cue is Undo', async () => {
    const { cueOf } = await import('../src/modules/mo/ui/panel')
    let s = g3c('L12', 'n2-p1', 'faded')
    s = act(s, (x) => A.removeElectron(x, 'sigma2s'))
    expect(s.answers['G3c.move']?.right).toBe(false)
    expect(A.removeElectron(s, 'sigma2p')).toBe(s)
    expect(cueOf(s)).toBe('undo')
    const back = act(s, (x) => A.addElectron(x, 'sigma2s'))
    expect(total(back)).toBe(10)
    expect(back.answers['G3c.move']?.tries).toBe(1)
    // and from there the right removal is taken and judged right
    const right = act(back, (x) => A.removeElectron(x, 'sigma2p'))
    expect(right.answers['G3c.move']?.right).toBe(true)
  })
  it('B1: a drag cannot sidestep the move, and Clear on a cation goes back to the parent\'s diagram', () => {
    const s = g3c('L12', 'o2-p1')
    expect(A.moveElectron(s, 'sigma2p', 'pi2p-star-y')).toBe(s)
    const off = act(s, (x) => A.removeElectron(x, 'sigma2s'))
    const cleared = A.clearBoard(off)
    expect(counts(cleared.board.placed)).toEqual(counts(fill(A.parentOf(s)!).fill))
    expect(cleared.board.bank).toBe(0)
  })
  it('B2: O2 2+: a wrong first removal, then Undo and the two right ones: judged right only on the ion\'s board', () => {
    let s = g3c('L12', 'o2-p2')
    s = act(s, (x) => A.removeElectron(x, 'sigma2p'))
    expect(A.removeElectron(s, 'pi2p-star-y')).toBe(s)
    s = act(s, (x) => A.undo(x))
    s = act(s, (x) => A.removeElectron(x, 'pi2p-star-y'))
    expect(s.answers['G3c.move']?.right).toBe(false)
    // the review's path: take the first right one back off the chain; it is refused, so the board cannot go wrong
    expect(A.addElectron(s, 'pi2p-star-y')).toBe(s)
    s = act(s, (x) => A.removeElectron(x, 'pi2p-star-z'))
    expect(s.answers['G3c.move']?.right).toBe(true)
    expect(counts(s.board.placed)).toEqual(ionFill(s))
  })
  it('B2: a right change on a board that is not the parent minus the right moves is judged wrong', () => {
    const s = g3c('L12', 'o2-p1')
    const off = { ...s, board: { ...s.board, placed: { ...s.board.placed, sigma2p: ['up'], 'pi2p-star-y': ['up', 'down'] } } } as A.State
    const out = A.answer(A.removeElectron(off, 'pi2p-star-y'), { step: 'G3c.move' }, { kind: 'change', delta: -1, level: 'pi2p-star' as never })
    expect(out.answers['G3c.move']?.right).not.toBe(true)
  })
  it('the 2+ ion\'s prompt says 2 fewer electrons', () => {
    const s = g3c('L12', 'o2-p2')
    expect(panelHtml(s).replace(/<[^>]+>/g, '')).toMatch(/2 fewer electrons/)
  })
  it('should-fix 1: the L12 worked O2+ walk-through takes no student removal', () => {
    const s = g3c('L12', 'o2-p1', 'worked')
    expect(A.worked(s)).not.toBe(null)
    expect(A.removeElectron(s, 'pi2p-star-y')).toBe(s)
  })
  it('should-fix 2: the bank glows only when the guided cue is the bank (not with a hint naming an orbital, not on F2-4\'s line)', async () => {
    const { cueOf } = await import('../src/modules/mo/ui/panel')
    const { bankCue } = await import('../src/modules/mo/diagram/model')
    let s = toStep(at('L5', 'o2'), 'G3')
    s = A.useHint(A.useHint(s, { step: 'G3' }), { step: 'G3' })
    expect(cueOf(s)).not.toBe('bank')
    expect(bankCue(s, A)).toBe(false)
    let f = toStep(at('L3', 'h2', 'worked'), 'G3')
    f = A.next(f)
    expect(A.f24Part(f)).toBe('line')
    expect(bankCue(f, A)).toBe(false)
  })
})

describe('M-GUIDED: review fixes (step rules)', () => {
  const change = (level: string, delta: 1 | -1 = -1): A.Answer => ({ kind: 'change', delta, level: level as never })
  it('G3c on a two-electron ion: a handed-over first electron counts, and the record keeps its tries and the hand-over', () => {
    let s = toStep(at('L12', 'o2-p2'), 'G3c.move')
    for (const l of ['sigma2s', 'sigma2p', 'pi2p']) s = ans(s, 'G3c.move', change(l))
    expect(s.answers['G3c.move']!.parts!.e1).toEqual({ tries: 3, right: false })
    expect(s.step).toBe('G3c.move')
    s = ans(s, 'G3c.move', change('pi2p-star'))
    expect(s.answers['G3c.move']).toMatchObject({ given: true, right: false })
    expect(s.answers['G3c.move']!.tries).toBeGreaterThanOrEqual(3)
    expect(s.step).toBe('G3c.dir')
  })
  it('G3c: one miss on the first electron is not a clean move', () => {
    let s = toStep(at('L12', 'o2-p2'), 'G3c.move')
    s = ans(s, 'G3c.move', change('sigma2s'))
    s = ans(s, 'G3c.move', change('pi2p-star'))
    s = ans(s, 'G3c.move', change('pi2p-star'))
    expect(s.answers['G3c.move']).toMatchObject({ right: true, given: false })
    expect(s.answers['G3c.move']!.tries).toBe(2)
  })
  it('G7.2: the same wrong pick again on one part is not a new try', () => {
    let s = toStep(at('L13', 'series:f2,f2-p1,f2-m1'), 'G7.2')
    s = ans(s, 'G7.2', pick('f2-m1'))
    s = ans(s, 'G7.2', pick('f2-m1'))
    expect(s.answers['G7.2']!.parts!.a).toEqual({ tries: 1, right: false })
  })
  it('G5.1: the same marks in another order are not a new try', () => {
    let s = toStep(at('L5', 'o2'), 'G5.1')
    const a = { key: 'pi2p-star-y', spot: 'left' } as const
    const b = { key: 'sigma2s', spot: 'left' } as const
    s = A.answer(s, { step: 'G5.1' }, { kind: 'marks', marks: [a, b] })
    s = A.answer(s, { step: 'G5.1' }, { kind: 'marks', marks: [b, a] })
    expect(s.answers['G5.1']!.tries).toBe(1)
  })
  it('a typed number that is not a number is refused, not a try', () => {
    const s = toStep(at('L5', 'o2'), 'G1b')
    expect(ans(s, 'G1b', num(NaN))).toBe(s)
  })
  it('L12 worked O2^+: PR-O2-PLUS\'s masks lift when the worked G3c ends', () => {
    let s = at('L12', 'o2-p1', 'worked')
    s = A.commitHook(s, 'weaker')
    s = toStep(s, 'G4.1')
    expect(s.masked).toEqual([])
  })
  it('the spiral comes about 1 in 4 (after 3, 7, 11 others) and a queued entry waits its turn in the round', () => {
    let s = A.openEntryAt(A.openLesson(initialState('lessons'), 'L3'), 'h2-p1', 'faded')
    s = A.nextSpecies({ ...s, entry: 'he2', ladder: { main: { ...here(s), phase: 'faded' } } })
    expect(here(s).phase).toBe('independent')
    expect(s.queue.map((q) => q.after)).toEqual([3, 7])
    const t = { ...s, queue: [...s.queue, { entry: 'h2-m1', after: 2 }] }
    const n = A.nextSpecies(t)
    expect(n.entry).not.toBe('h2-m1')
  })
})

describe('M-GUIDED fix round 1 (reviews w4b-mguided-code and -learning)', () => {
  it('B1: L10 does not close on unanswered compare items; it closes on one pass: O2\'s G5 first try and the three items first try', () => {
    let s = A.openLesson(initialState('lessons'), 'L10')
    for (let i = 0; i < 400 && !s.solved.includes('L10') && s.entry; i++) {
      if (s.entry === 'item:PR-O2-LEWIS') {
        s = !A.settled(s.answers['item:PR-O2-LEWIS']) ? A.answer(s, { item: 'PR-O2-LEWIS' }, num(0)) : A.openPrediction(s) ? A.commitHook(s, 'paired') : A.next(s)
        continue
      }
      s = s.step || A.worked(s) ? rightMove(s) : A.next(s)
    }
    expect(s.solved).not.toContain('L10')
    // with the items answered right first try in the same run as O2's clean G5, the gate closes
    let t = A.openEntryAt(A.openLesson(initialState('lessons'), 'L10'), 'o2', 'faded')
    t = runClean(t)
    for (const item of ['agree-N2', 'agree-F2', 'agree-O2']) {
      t = A.openEntryAt(t, `item:${item}`, 'independent')
      t = A.answer(t, { item }, pick(item === 'agree-O2' ? 'disagree' : 'agree'))
      t = A.next(t)
    }
    expect(t.solved).toContain('L10')
  })
  it('B1: a compare item answered wrong first try breaks the pass', () => {
    let t = A.openEntryAt(A.openLesson(initialState('lessons'), 'L10'), 'o2', 'faded')
    t = runClean(t)
    t = A.openEntryAt(t, 'item:agree-N2', 'independent')
    t = A.answer(t, { item: 'agree-N2' }, pick('disagree'))
    t = A.answer(t, { item: 'agree-N2' }, pick('agree'))
    t = A.next(t)
    for (const item of ['agree-F2', 'agree-O2']) {
      t = A.openEntryAt(t, `item:${item}`, 'independent')
      t = A.answer(t, { item }, pick(item === 'agree-O2' ? 'disagree' : 'agree'))
      t = A.next(t)
    }
    expect(t.solved).not.toContain('L10')
  })
  it('B2: G7.1 opens with a start order that is neither right nor the reverse (a pair starts reversed)', () => {
    for (const e of [...LESSONS.L13.pools.faded, ...LESSONS.L13.pools.independent]) {
      const s = toStep(at('L13', e), 'G7.1')
      const d = s.draft['G7.1']
      expect(d?.kind, e).toBe('ranking')
      const order = (d as unknown as { groups: string[][] }).groups.flat()
      const list = A.seriesOf(s)!
      const right = moRank(list, 'bond-order').groups
      const fwd = A.judge(s, { step: 'G7.1' }, { kind: 'ranking', groups: order.map((k) => [k]) })!
      expect(fwd.right, e).toBe(false)
      if (list.length > 2) {
        const rev = [...order].reverse()
        expect(A.judge(s, { step: 'G7.1' }, { kind: 'ranking', groups: rev.map((k) => [k]) })!.right, `${e} reversed`).toBe(false)
      } else expect(order, e).toEqual(right.flat().reverse())
    }
  })
  it('M4: G7.1 hands the order over on try min(3, k - 1): a pair on try 1, three cards on try 2', () => {
    expect(A.answerTryFor('G7.1', 2)).toBe(1)
    expect(A.answerTryFor('G7.1', 3)).toBe(2)
    expect(A.answerTryFor('G7.1', 5)).toBe(3)
  })
  it('M5: G5 faded hands a level over on its third miss and opens the unpaired count', () => {
    let s = toStep(at('L5', 'h2-p1', 'faded'), 'G5.1')
    expect(A.stepMode(s, 'G5.1')).toBe('faded')
    for (const n of [0, 2, 3]) s = A.answer(s, { step: 'G5.1' }, { kind: 'levels', counts: { sigma1s: n } })
    expect(s.answers['G5.1']!.parts!.sigma1s).toEqual({ tries: 3, right: false })
    expect(A.levelsDone(s)).toBe(true)
  })
  it('B3: the G6 tray order never reads as a right configuration of 2 or more terms', () => {
    const tray = A.G6_TRAY
    expect(tray).toEqual(['sigma1s-star', 'sigma1s', 'sigma2s-star', 'sigma2s', 'pi2p-star', 'pi2p', 'sigma2p-star', 'sigma2p'])
    for (const k of CORE_SPECIES) {
      const cfg = moFill(sp(k)).config.map((x) => x.level)
      if (cfg.length < 2) continue
      expect(tray.filter((l) => cfg.includes(l)), k).not.toEqual(cfg)
    }
  })
  it('B3: G6 takes any chip and lets the engine judge (an empty level and 1s terms are wrong answers, not refused)', () => {
    const s = toStep(at('L11', 'n2'), 'G6')
    const v = A.judge(s, { step: 'G6' }, { kind: 'config', terms: [{ level: 'sigma1s', count: 2 }, { level: 'sigma2s', count: 2 }] })
    expect(v).not.toBeNull()
    expect(v!.right).toBe(false)
  })
})

describe('M-GUIDED fix round 1: G3 opens with the bank full (M-DIAG note)', () => {
  it('an asked G3 opens with every electron in the bank and an empty board', () => {
    const s = toStep(at('L8', 'n2'), 'G3')
    expect(s.board.bank).toBe(10)
    expect(Object.keys(s.board.placed)).toEqual([])
  })
  it('a faded G3 opens with all but the last 2 electrons placed as the app\'s, and 2 in the bank', () => {
    const s = toStep(at('L8', 'c2', 'faded'), 'G3')
    expect(A.stepMode(s, 'G3')).toBe('faded')
    expect(s.board.bank).toBe(2)
    expect(A.placedCount(s.board.placed)).toBe(6)
    expect(Object.values(s.board.owner).flat().every((w) => w === 'app')).toBe(true)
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

// ---------------------------------------------------------------------------------------------
// M-MAP (W5): the lesson map's logic (terms-and-nav.md §9.5 to §9.7), the gate events and the H9 and H10 picks
// (§9.6, DS §5.2), test-out and the placement probes (ladder.md §2.5, §5), the lineup (§9.6 H10).

const L = (...n: number[]) => n.map((k) => `L${k}`)
const ALL14 = L(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14)

describe('M-MAP: the map rows (terms-and-nav.md §9.5)', () => {
  it('lists the ready check and lessons 1 to 14 once each, in the group order of §9.13', () => {
    expect(MAP_IDS).toEqual(L(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14))
    // M-EXTRAS (DECISIONS Q57, lead 2026-11-30: built after the core): the extras follow under their own heading
    expect(GROUPS.flatMap((g) => g.ids)).toEqual([...MAP_IDS, 'X1', 'X2'])
    expect(GROUPS.map((g) => g.word)).toEqual(['w.map.group.ready', 'w.map.group.waves', 'w.map.group.fill', 'w.map.group.p2', 'w.map.group.o2', 'w.map.group.capstone', 'w.map.group.ext'])
  })
  // ---- M-EXTRAS
  it('the extras are rows "Extra 1" and "Extra 2" that never take Up next and never block the module (§9.2, §9.5)', () => {
    const all = MAP_IDS.filter((x) => x !== 'L0')
    expect(upNext(['L0', ...all])).toBe(null)
    expect(upNext(['L0', 'X1', 'X2'])).toBe('L1')
    const rows = mapRows(['L0', ...all], [], null)
    expect(rows.map((r) => r.id).slice(-2)).toEqual(['X1', 'X2'])
    expect(rows.filter((r) => r.next)).toEqual([])
    expect(rows.find((r) => r.id === 'X1')!.status).toBe('open')
    expect(lessonLine('X2')).toEqual({ word: 'w.xm.line', slots: { k: 2, title: "Ozone's pi electrons and resonance" } })
    // X1 starts from filled period 2 diagrams (L9 picks the diagram); X2 fills π levels from the bottom (L8)
    expect(needsOf('X1', ['L0'])).toBe('L9')
    expect(needsOf('X2', ['L0', 'L8'])).toBe(null)
    expect(molsOf('X1')).toEqual(['CN^−', 'N2', 'F2', 'C2'])
    expect(endLine('X1', [])).toEqual({ word: 'w.x1.end', slots: {} })
  })
  // ---- end M-EXTRAS
  it('Up next is the ready check on a first visit, then the lowest unfinished of lessons 1 to 14 (the home card rule)', () => {
    expect(upNext([])).toBe('L0')
    expect(upNext(['x:o2', 'q:o2', 'L15'])).toBe('L0')
    expect(upNext(['L0'])).toBe('L1')
    expect(upNext(['L3'])).toBe('L1')
    expect(upNext(['L3:h2'])).toBe('L1')
    expect(upNext(L(0, 1, 2, 3, 5))).toBe('L4')
    expect(upNext(ALL14)).toBeNull()
  })
  it('names the lesson each one needs (ladder §2.6, the nudge rows of words-draft part A)', () => {
    const need = Object.fromEntries(MAP_IDS.filter((id) => id !== 'L14').map((id) => [id, needsOf(id as LessonId, [])]))
    expect(need).toEqual({ L0: null, L1: 'L0', L2: 'L1', L3: 'L2', L4: 'L3', L5: 'L4', L6: 'L1', L7: 'L6', L8: 'L7', L9: 'L8', L10: 'L9', L11: 'L9', L12: 'L11', L13: 'L12' })
    expect(needsOf('L14', L(1, 2, 3, 4, 5))).toBe('L6')
    expect(needsOf('L14', ALL14.slice(0, 13))).toBeNull()
    expect(needsOf('L4', ['L3'])).toBeNull()
  })
  it('a first visit: the ready check is Up next with Start, lessons that need an unfinished one say so', () => {
    const rows = mapRows([], [], null)
    const by = Object.fromEntries(rows.map((r) => [r.id, r]))
    expect(rows.filter((r) => r.next).map((r) => r.id)).toEqual(['L0'])
    expect(by.L0!.pill).toEqual({ word: 'w.map.pill.next', slots: {} })
    expect(by.L0!.action).toBe('start')
    expect(by.L4!.status).toBe('uses')
    expect(by.L4!.pill).toEqual({ word: 'w.map.pill.uses', slots: { N: 3 } })
    // the ready check never blocks (§9.7), so no row says it uses the ready check; the lesson's own nudge still does
    expect(by.L1!.status).toBe('open')
    expect(by.L1!.pill).toBeNull()
  })
  it('finished, practice again, in progress and plain rows', () => {
    const progress: Progress = { lesson: 'L4', phase: 'faded', species: 'h2-p1', streak: 0, total: 2 }
    const rows = mapRows(L(0, 1, 2, 3), ['L2'], progress)
    const by = Object.fromEntries(rows.map((r) => [r.id, r]))
    expect(['L0', 'L1', 'L3'].map((id) => by[id]!.status)).toEqual(['finished', 'finished', 'finished'])
    expect(by.L0!.pill?.word).toBe('w.map.pill.finished')
    expect(by.L2!.status).toBe('again')
    expect(by.L2!.pill?.word).toBe('w.map.pill.again')
    expect(by.L4!.next).toBe(true)
    expect(by.L4!.status).toBe('progress')
    expect(by.L4!.pill).toEqual({ word: 'w.map.pill.faded', slots: { S: 'H2^+' } })
    expect(by.L4!.action).toBe('continue')
    expect(by.L5!.status).toBe('uses')
    // L6 needs L1, which is finished: no pill
    expect(by.L6!.status).toBe('open')
    expect(by.L6!.pill).toBeNull()
    expect(rows.filter((r) => r.next)).toHaveLength(1)
    // practice again comes first (§9.2: during the visit that marked it)
    expect(glowTarget(rows)).toBe('L2')
    expect(glowTarget(mapRows(L(0, 1, 2, 3), [], progress))).toBe('L4')
  })
  it('the in-progress pill per phase, and the streak in the independent phase', () => {
    const at = (p: Partial<Progress>) => mapRows(L(0, 1, 2), [], { lesson: 'L3', phase: 'worked', species: 'h2', streak: 0, total: 2, ...p }).find((r) => r.id === 'L3')!.pill
    expect(at({})).toEqual({ word: 'w.map.pill.worked', slots: { S: 'H2' } })
    expect(at({ phase: 'independent', streak: 1, total: 2 })).toEqual({ word: 'w.map.pill.indep', slots: { k: 1, total: 2 } })
  })
  it('every row and pill word is a reviewed row of words.ts and fills its slots', () => {
    for (const ids of [[], L(0, 1, 2, 3), ALL14])
      for (const r of mapRows(ids, ['L1'], { lesson: 'L5', phase: 'worked', species: 'h2', streak: 0, total: 2 })) if (r.pill) expect(() => text(r.pill!.word, r.pill!.slots), r.id).not.toThrow()
  })
  it('the molecules line: the pools as formulas, "two atoms\' orbitals" on the sim lessons', () => {
    expect(molsOf('L4')).toEqual(['H2', 'H2^+', 'H2^-', 'He2^+', 'He2'])
    expect(molsOf('L1')).toBe('sim')
    expect(molsOf('L6')).toBe('sim')
    expect(molsOf('L0')).toEqual([])
    expect(molsOf('L13').length).toBeGreaterThan(3)
    expect(markup(notation('o2-p2'))).toBe('O<sub>2</sub><sup>2+</sup>')
    expect(notation('n2-m1')).toBe('N2^-')
    expect(markup(notation('n2-m1'))).toBe('N<sub>2</sub><sup>−</sup>')
  })
  it('free build opens with Lesson 3 and practice with Lesson 4 (§9.4)', () => {
    expect([tabOpen('build', ['L2']), tabOpen('build', ['L3']), tabOpen('practice', ['L3']), tabOpen('practice', ['L4'])]).toEqual([false, true, false, true])
  })
  it('what changed since the map was last seen: newly finished lessons and the links they open', () => {
    expect(changedSince(L(0, 1, 2), [...L(0, 1, 2, 3), 'x:o2'])).toEqual({ finished: ['L3'], unlocks: ['build'] })
    expect(changedSince(L(0, 1, 2, 3), L(0, 1, 2, 3))).toEqual({ finished: [], unlocks: [] })
    expect(changedSince([], L(0, 1, 2, 3, 4))).toEqual({ finished: L(0, 1, 2, 3, 4), unlocks: ['build', 'practice'] })
  })
})

describe('M-MAP: the gate and its shot (terms-and-nav.md §9.6, DS §5.2 H9 and H10)', () => {
  const at = (lesson: LessonId, patch: Partial<State> = {}, known = false): State => {
    const s = initialState('lessons', [])
    return { ...s, lesson, set: 'main', ladder: { main: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known } }, ...patch }
  }
  it('a gate closes when the set turns known on the same lesson; nothing else is a gate', () => {
    const before = at('L4')
    expect(gateEvent(before, at('L4', {}, true), { firstPhase: 'worked' })).toEqual({ lesson: 'L4', context: 'gate' })
    expect(gateEvent(at('L4', {}, true), at('L4', {}, true), { firstPhase: 'worked' })).toBeNull()
    expect(gateEvent(before, at('L5', {}, true), { firstPhase: 'worked' })).toBeNull()
    expect(gateEvent(before, before, { firstPhase: 'worked' })).toBeNull()
  })
  it('the place picks the part: practice again, I\'ve done this before, a probe, L14', () => {
    const again = { ...at('L4'), refresher: { misses: {}, pending: null, again: ['L4' as LessonId] } }
    expect(gateEvent(again, at('L4', {}, true), { firstPhase: 'worked' })?.context).toBe('practice-again')
    expect(gateEvent(at('L4'), at('L4', {}, true), { firstPhase: 'independent' })?.context).toBe('done-before')
    expect(gateEvent(at('L4'), at('L4', {}, true), { firstPhase: 'independent', probe: true })?.context).toBe('placement')
    // L14 runs only its independent phase, so starting there is not a test-out
    expect(gateEvent(at('L14'), at('L14', {}, true), { firstPhase: 'independent' })?.context).toBe('gate')
  })
  it('gatePick gives what shotVersion gives for every lesson, place and tier', () => {
    const contexts: ShotContext[] = ['gate', 'practice-again', 'done-before', 'placement', 'reopened']
    for (const lesson of MAP_IDS as LessonId[])
      for (const context of contexts)
        for (const tier of ['full', 'lite', 'still'] as const) {
          const ask = { shot: 'H9' as const, part: lesson === 'L14' && (context === 'gate' || context === 'reopened') ? 'lead' : context === 'gate' || context === 'reopened' ? 'main' : null }
          const want = shotVersion(ask, { lesson, phase: null, context }, tier)
          expect(gatePick(lesson, context, tier), `${lesson} ${context} ${tier}`).toEqual(want)
        }
  })
  it('H9.chips has its duration: pops st.item × 2 apart (120 ms), each t.pop long, one variant per count; one done at the end', () => {
    const row = SHOT_ROWS.find((r) => r.id === 'H9.chips')!
    expect(row.tbd).toBeUndefined()
    for (let n = 1; n <= 5; n++) expect(row.variants?.[String(n)]?.end, String(n)).toBe(2 * motion.st.item * (n - 1) + motion.t.pop)
    expect(row.full!.end).toBe(motion.t.pop)
    expect(row.feel).toEqual([{ at: 'end', kind: 'done' }])
  })
  it('the done table names what the student found in this run, and the end line lists the run', () => {
    const t4 = doneTable('L4', ['h2-p1', 'he2'])
    expect(t4.cols).toEqual(['w.results.tile.bond', 'w.results.tile.anti', 'w.results.row.bo'])
    expect(t4.rows).toEqual([
      { key: 'h2-p1', formula: 'H2^+', values: ['1', '0', '½'] },
      { key: 'he2', formula: 'He2', values: ['2', '2', '0'] },
    ])
    expect(doneTable('L5', ['h2-p1']).rows[0]!.values).toEqual(['1', { word: 'w.g5-2.btn.para' }])
    expect(doneTable('L1', []).rows).toEqual([])
    expect(endLine('L4', ['h2-p1', 'he2'])).toEqual({ word: 'w.nav.end.line', slots: { N: 4, 'S list': 'H2^+ and He2' } })
    // fix round 1 (learning B4, lead ruling 7): each lesson has its own end line in place of w.map.end.plain
    expect(endLine('L3', ['h2'])).toEqual({ word: 'w.l3.end', slots: { 'S list': 'H2' } })
    expect(endLine('L0', [])).toEqual({ word: 'w.map.end.ready', slots: {} })
  })
})

describe('M-MAP: H10\'s lineup (terms-and-nav.md §9.6)', () => {
  it('ten pairs H2 to Ne2 with the sticks of their bond orders and rings only on B2 and O2', () => {
    expect(LINEUP.map((p) => p.key)).toEqual(['h2', 'he2', 'li2', 'be2', 'b2', 'c2', 'n2', 'o2', 'f2', 'ne2'])
    expect(LINEUP.map((p) => p.sticks)).toEqual([1, 0, 1, 0, 1, 2, 3, 2, 1, 0])
    expect(LINEUP.filter((p) => p.rings > 0).map((p) => [p.key, p.rings])).toEqual([['b2', 2], ['o2', 2]])
    // against the engine (HW Q41, OS 8.4): sticks = bond order, rings = unpaired electrons
    for (const p of LINEUP) {
      const s = parseMoKey(p.key)
      if (!s.ok) throw new Error(p.key)
      expect([p.sticks, p.rings], p.key).toEqual([fill(s.s).bondOrder, fill(s.s).unpaired])
    }
  })
  it('rows on a wide floor, columns on a phone, d from §9.6\'s table', () => {
    expect(lineupLayout(880, 500, true)).toEqual({ layout: 'rows', d: 44 })
    expect(lineupLayout(640, 500, true)).toEqual({ layout: 'rows', d: 31 })
    expect(lineupLayout(322, 288, false)).toEqual({ layout: 'columns', d: 27 })
    expect(lineupLayout(307, 288, false)).toEqual({ layout: 'columns', d: 25 })
    expect(lineupLayout(252, 238, false)).toEqual({ layout: 'columns', d: 19 })
  })
})

describe('M-MAP: the placement probes (ladder.md §5)', () => {
  const pick0 = (list: readonly string[]) => list[0]!
  it('the four probes run in order and mark lessons 1 to 13 once each', () => {
    expect(PROBES.map((p) => p.id)).toEqual(['P1', 'P2', 'P3', 'P4'])
    expect(PROBES.flatMap((p) => p.marks)).toEqual(L(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13))
  })
  it('each lesson a probe marks gets at least its own streak of clean tries (ladder §5 item 6)', () => {
    for (const p of PROBES)
      for (const l of p.marks) {
        const n = probeTests(p, pick0).filter((t) => t.gates.includes(l)).length
        expect(n, `${p.id} ${l}`).toBeGreaterThanOrEqual(LESSONS[l].streak)
      }
  })
  it('a probe with every test clean marks its block known', () => {
    for (const p of PROBES) {
      const tests = probeTests(p, pick0)
      expect(verdict(p, tests, tests.map(() => true))).toEqual({ known: p.marks, sendTo: null, passed: true })
    }
  })
  // lead ruling 2026-11-28 (fix round 1, learning B1, code B3): a miss sends the student to the first unfinished lesson
  // of the probe's block, never into a finished lesson
  it('a probe stops at its first fail: only lessons whose whole gate came before the fail stay known, and the student goes to the first unfinished lesson of its block', () => {
    const p1 = PROBES[0]!
    const tests = probeTests(p1, pick0)
    const failAt = (pred: (t: (typeof tests)[number]) => boolean) => {
      const i = tests.findIndex(pred)
      return verdict(p1, tests, tests.slice(0, i + 1).map((_, k) => k !== i))
    }
    expect(failAt((t) => t.owner === 'L1')).toEqual({ known: [], sendTo: 'L1', passed: false })
    expect(failAt((t) => t.owner === 'L2')).toEqual({ known: ['L1'], sendTo: 'L2', passed: false })
    expect(failAt((t) => t.step === 'G4')).toEqual({ known: ['L1', 'L2'], sendTo: 'L3', passed: false })
    expect(failAt((t) => t.step === 'G1')).toEqual({ known: ['L1', 'L2'], sendTo: 'L3', passed: false })
    // the fail on the second species' G5: L3 and L4 had both their species before it
    const lastG5 = tests.map((t) => t.step).lastIndexOf('G5')
    expect(verdict(p1, tests, tests.slice(0, lastG5 + 1).map((_, k) => k !== lastG5))).toEqual({ known: ['L1', 'L2', 'L3', 'L4'], sendTo: 'L5', passed: false })
  })
  it('the drawn species come from the ladder\'s lists', () => {
    const p1 = probeTests(PROBES[0]!, (list) => list[list.length - 1]!)
    expect([...new Set(p1.filter((t) => t.step === 'G3').map((t) => t.entry))]).toEqual(['he2', 'h2-p1'])
  })
})

// The pictures are rendered images since D-0055, so the T-LEAK rules read the list of objects each is rendered from
// (Sam's answers 2026-12-24, "Real 3D in the app", docs/mo-rethink/DIRECTION.md: every rule kept; the labels 1s, 2s and
// 2p on L0 and 1s on L3 are the one thing newly allowed).
const ofKind = (o: readonly SceneObject[], kind: string) => o.filter((x) => x.kind === kind)
const heights = (o: readonly SceneObject[], kind: string) => ofKind(o, kind).map((x) => x.height ?? Number.NaN)
const labelsOf = (html: string) => [...html.matchAll(/class="mo-mp-lb"[^>]*>([^<]*)</g)].map((m) => m[1]!)
/** The words in the render itself; the labels the page draws over it are in the list too, marked `html`. */
const rendered = (o: readonly SceneObject[]) => o.flatMap((x) => (x.text === undefined || x.html ? [] : [x.text]))
const LABELS: Partial<Record<LessonId, string[]>> = { L0: ['1s', '2p', '2s'], L3: ['1s', '1s'] }
/** Everything a picture may be made of. An object of any other kind fails, so a new kind is looked at here first. */
const KINDS = ['atom', 'level', 'electron', 'wave', 'stick', 'lobe', 'magnet', 'card', 'text', 'orderbox', 'cell', 'box', 'dot', 'well', 'board', 'axis', 'step', 'line', 'letter', 'tile', 'strip', 'slot', 'pencil']
/** In scene units: an electron this far under the lowest level is in the bank, or this far over the highest is held. */
const BANK_UNDER = 1
const HELD_OVER = 0.5

/** What a map picture draws of its lesson's first answer (§9.14 T-LEAK; code review L1's one rule per lesson). Every rule
 *  the two describes below pin by hand, as one detector, so the planted faults in tests/fixtures/planted-map-picture.ts
 *  run through the same rules. L10 (code review round 2: a ring and a bar beside the card passed): only the Lewis
 *  drawing and the closed card, so no level, no electron and nothing round but the Lewis dots. */
function pictureLeaks(id: LessonId, o: readonly SceneObject[], html: string): string[] {
  const count = (kind: string) => ofKind(o, kind).length
  const texts = rendered(o)
  const [electrons, levels] = [heights(o, 'electron'), heights(o, 'level')]
  const out: string[] = []
  const bad = (what: string) => out.push(`${id}: ${what}`)
  if (!html.includes('<img') || !o.length) bad('no picture')
  const named = /σ|π|sigma|pi2p|\d\s*unpaired|paramagnetic|diamagnetic/i.exec(JSON.stringify(o) + html)
  if (named) bad(`names "${named[0]}"`)
  for (const t of texts) if (!['O', '?'].includes(t)) bad(`text "${t}"`)
  for (const t of [...labelsOf(html), ...o.flatMap((x) => (x.html ? [x.text!] : []))]) if (!LABELS[id]?.includes(t)) bad(`label "${t}"`)
  for (const x of o) if (!KINDS.includes(x.kind)) bad(`a "${x.kind}"`)
  if ([...electrons, ...levels].some(Number.isNaN)) bad('an electron or a level with no height')
  if (id === 'L1' && count('wave') !== 2) bad(`${count('wave')} waves`)
  if (id === 'L2' && count('level') !== 2) bad(`${count('level')} levels`)
  if (id === 'L3') {
    if (count('level') !== 4) bad(`${count('level')} levels`)
    if (ofKind(o, 'electron').some((e) => e.placed !== false)) bad('an electron placed on a level')
    if (electrons.length !== 2 || electrons.some((h) => !(h <= Math.min(...levels) - BANK_UNDER))) bad(`electrons at ${electrons.join(', ')}, not both in the bank`)
  }
  if ((['L5', 'L6', 'L7', 'L10', 'L11'] as LessonId[]).includes(id) && count('electron')) bad(`${count('electron')} electrons`)
  if (id === 'L6' && count('level')) bad(`${count('level')} levels`)
  if (id === 'L8' && (electrons.length !== 1 || !(electrons[0]! >= Math.max(...levels) + HELD_OVER))) bad(`electrons at ${electrons.join(', ')}, not one held above`)
  if (id === 'L9' && /pick/i.test(JSON.stringify(o))) bad('a picked mark')
  if (id === 'L10') {
    if (count('level')) bad(`${count('level')} levels`)
    const others = o.filter((x) => !['board', 'letter', 'text', 'stick', 'dot', 'card'].includes(x.kind))
    if (others.length) bad(`${others.length} things that are not the Lewis drawing or the card`)
  }
  if (id === 'L12' && (electrons.length !== 2 || electrons.some((h) => !levels.includes(h)))) bad(`electrons at ${electrons.join(', ')}, not both on the π* pair`)
  if (id === 'L13' && !texts.every((t) => t === '?')) bad('a well that is not "?"')
  return out
}

describe('M-MAP: the map picture asks the Up next lesson\'s question, never its answer (§9.5, §9.14 T-LEAK)', () => {
  const count = (id: LessonId, kind: string, done: readonly string[] = []) => ofKind(mapScene(id, done), kind).length
  it('every lesson has a picture, with no orbital name and no answer text in any', () => {
    for (const id of MAP_IDS) {
      const h = mapPicture(id, ALL14)
      expect(h, id).toContain('<img')
      expect(mapScene(id, ALL14).length, id).toBeGreaterThan(0)
      expect(h + JSON.stringify(mapScene(id, ALL14)), id).not.toMatch(/σ|π|sigma|pi2p|\d\s*unpaired|paramagnetic|diamagnetic/i)
    }
  })
  it('L2 shows only the two atom lines (no MO heights before F2-1); L3 keeps both electrons in the bank', () => {
    expect(count('L2', 'level')).toBe(2)
    expect(count('L3', 'level')).toBe(4)
    // both arrows stand in front of the board, well under its lowest level
    const l3 = mapScene('L3')
    expect(heights(l3, 'electron')).toHaveLength(2)
    for (const h of heights(l3, 'electron')) expect(h).toBeLessThanOrEqual(Math.min(...heights(l3, 'level')) - BANK_UNDER)
  })
  it('L8 holds its electron above the π pair, not on it; L10 draws no electron of O2', () => {
    const l8 = mapScene('L8')
    expect(heights(l8, 'electron')).toHaveLength(1)
    expect(heights(l8, 'electron')[0]!).toBeGreaterThanOrEqual(Math.max(...heights(l8, 'level')) + HELD_OVER)
    expect(count('L10', 'electron')).toBe(0)
    expect(count('L11', 'electron')).toBe(0)
  })
  it('L14\'s lineup shows only the pairs of lessons the student has finished', () => {
    expect(count('L14', 'stick')).toBe(0)
    expect(count('L14', 'atom')).toBe(0)
    expect(ofKind(mapScene('L14', ['L4']), 'atom').map((a) => a.el)).toEqual(['H', 'H', 'He', 'He'])
    // the image agrees: the empty cabinet alone, then the full one cut to two cells over it, then the full one alone
    const imgs = (done: readonly string[]) => [...mapPicture('L14', done).matchAll(/<img[^>]*src="([^"]*)"[^>]*>/g)].map((m) => ({ src: m[1]!, cells: (m[0].match(/0% 0%/g) ?? []).length - 1 }))
    expect(imgs([])).toEqual([{ src: expect.stringContaining('L14-empty-desk'), cells: -1 }])
    expect(imgs(['L4'])).toEqual([{ src: expect.stringContaining('L14-empty-desk'), cells: -1 }, { src: expect.stringContaining('L14-desk'), cells: 2 }])
    expect(imgs(ALL14)).toEqual([{ src: expect.stringContaining('L14-desk'), cells: -1 }])
  })
  it('the labels are 1s, 2s and 2p on L0, 1s on L3, and none on any other (Sam\'s answers 2026-12-24)', () => {
    for (const id of MAP_IDS) for (const size of ['desk', 'phone'] as const) expect(labelsOf(mapPicture(id, ALL14, size)).sort(), `${id} ${size}`).toEqual(LABELS[id] ?? [])
  })
})

// ---------------------------------------------------------------------------------------------
// M-MAP fix round 1 (reviews w5-mmap-code, -design-r1, -learning; lead rulings 2026-11-28)
describe('M-MAP fix round 1: the probes', () => {
  const pick0 = (list: readonly string[]) => list[0]!
  const SHOWS: Record<string, SubStep[]> = { G1: ['G1a', 'G1b'], G2: ['G2'], G3: ['G3'], G3c: ['G3c.move', 'G3c.dir'], G4: ['G4.1', 'G4.2', 'G4.3'], G5: ['G5.1'], G6: ['G6'], G7: ['G7.1'] }
  it('code B1: every species and series test opens in a lesson whose steps show the step it tests (P4 G3c in L12)', () => {
    for (const p of PROBES)
      for (const t of probeTests(p, pick0).filter((x) => !x.entry.startsWith('item:'))) {
        const l = probeLesson(p, t)
        expect(SHOWS[t.step]!.some((st) => LESSONS[l].steps[st] !== 'H'), `${p.id} ${t.entry} ${t.step} in ${l}`).toBe(true)
      }
    const p4 = PROBES[3]!
    expect(probeLesson(p4, probeTests(p4, pick0)[0]!)).toBe('L12')
  })
  it('ruling 3: a miss goes to the first lesson of the block that is neither known now nor finished before', () => {
    const p2 = PROBES[1]!
    const tests = probeTests(p2, pick0)
    const i = tests.findIndex((t) => t.step === 'G4')
    expect(verdict(p2, tests, tests.slice(0, i + 1).map((_, k) => k !== i), ['L7']).sendTo).toBe('L8')
  })
  it('code B2: an entry ends when its entry changes, or when the ladder moves on with the same entry (a repeated item)', () => {
    const s = { ...initialState('lessons', []), lesson: 'L1' as LessonId, set: 'main', entry: 'item:F1-I', ladder: { main: { phase: 'independent' as Phase, streak: { count: 0, on: [] }, coverage: [], known: false } } }
    expect(entryEnded(s, s)).toBe(false)
    expect(entryEnded(s, { ...s, answers: { x: { tries: 1, right: true, answer: null, given: false } } })).toBe(false)
    expect(entryEnded(s, { ...s, ladder: { main: { ...s.ladder.main, streak: { count: 1, on: ['item:F1-I'] } } } })).toBe(true)
    expect(entryEnded(s, { ...s, entry: 'item:F1-I2' })).toBe(true)
  })
  it('code B3, ruling 3: leaving a probe mid-test is not a miss: the lessons whose whole gate ran stay known and nothing opens', () => {
    const p1 = PROBES[0]!
    const tests = probeTests(p1, pick0)
    // the four pictures and the first round of L2's items clean, then the student leaves
    const left = abandon(p1, tests, tests.slice(0, 7).map(() => true))
    expect(left).toEqual({ known: ['L1'], sendTo: null, passed: false })
  })
  it('code H5: H9.chips has a variant for every count a full placement can pop (the ready check and 13 lessons)', () => {
    const row = SHOT_ROWS.find((r) => r.id === 'H9.chips')!
    const most = 1 + PROBES.reduce((n, p) => n + p.marks.length, 0)
    for (let n = 1; n <= most; n++) expect(row.variants?.[String(n)]?.end, String(n)).toBe(2 * motion.st.item * (n - 1) + motion.t.pop)
  })
})

describe('M-MAP fix round 1: the gate and the map', () => {
  const at = (lesson: LessonId, patch: Partial<State> = {}, known = false, phase: Phase = 'independent'): State => {
    const s = initialState('lessons', [])
    return { ...s, lesson, set: 'main', ladder: { main: { phase, streak: { count: 0, on: [] }, coverage: [], known } }, ...patch }
  }
  it('code H2, ruling 4: a test-out that dropped to the worked phase ends with H9, not chips', () => {
    expect(gateEvent(at('L4'), at('L4', {}, true), { firstPhase: 'independent', leftIndependent: true })?.context).toBe('gate')
    expect(gateEvent(at('L4'), at('L4', {}, true), { firstPhase: 'independent' })?.context).toBe('done-before')
  })
  it('code H2, ruling 4: a test-out miss is an ended entry in the independent phase with the streak back at 0 after a try', () => {
    const before = at('L4', { entry: 'h2-m1', answers: { 'G4.3': { tries: 1, right: false, answer: null, given: false } } })
    const miss = at('L4', { entry: 'he2-p1' })
    expect(testOutMissed(before, miss)).toBe(true)
    const clean = { ...miss, ladder: { main: { ...miss.ladder.main!, streak: { count: 1, on: ['h2-m1'] } } } }
    expect(testOutMissed(before, clean)).toBe(false)
    expect(testOutMissed(before, before)).toBe(false)
  })
  it('code H4: closing the gate of a lesson already finished is a reopened lesson (no paper)', () => {
    const was = at('L4', { solved: ['L4'] })
    expect(gateEvent(was, { ...at('L4', { solved: ['L4'] }, true) }, { firstPhase: 'worked' })?.context).toBe('reopened')
    expect(gatePick('L4', 'reopened', 'full').version).toBe('end')
  })
  it('code L2, learning m3: a first visit is no lesson id saved, and the placement link stays until one of lessons 1 to 14 is finished', () => {
    expect([firstVisit([]), firstVisit(['x:o2', 'q:o2']), firstVisit(['L0']), firstVisit(['L3:h2'])]).toEqual([true, true, false, false])
    expect([placementLink(['L0']), placementLink(['L0', 'L1']), placementLink(['x:o2'])]).toEqual([true, false, true])
  })
  it('learning B4, M1: each lesson has its own end line naming what the student found', () => {
    for (const id of MAP_IDS.filter((x) => x !== 'L14')) {
      const line = endLine(id, ['h2-p1', 'he2'])
      const want = id === 'L0' ? 'w.map.end.ready' : id === 'L4' ? 'w.nav.end.line' : `w.l${id.slice(1)}.end`
      expect(line.word, id).toBe(want)
      expect(() => text(line.word, line.slots), id).not.toThrow()
      expect(text(line.word, line.slots), id).not.toMatch(/\?\.|: [A-Z][^:]*\?/)
    }
    expect(text('w.map.end.ready')).toBe('Ready check finished: you counted valence electrons, picked out p orbitals and filled orbital boxes for atoms.')
    expect(text('w.l3.end', endLine('L3', ['h2', 'he2']).slots)).toBe('Lesson 3 finished: you filled the 1s diagram for H2 and He2.')
  })
  it('learning m2: Lesson 10 is "Oxygen: Lewis structure and MO diagram" everywhere', () => {
    expect(LESSONS.L10.title).toBe('Oxygen: Lewis structure and MO diagram')
    expect(MO_LESSONS.find((l) => l.id === 'L10')!.title).toBe('Oxygen: Lewis structure and MO diagram')
    expect(text('w.l10.title')).toBe('Oxygen: Lewis structure and MO diagram')
    for (const t of Object.values(WORDS)) expect(t).not.toMatch(/Lewis structure vs MO diagram/)
  })
  it('learning M5, design: a row\'s accessible name carries its status', () => {
    const rows = mapRows(L(0, 1, 2), [], null)
    const name = (id: string) => rowLabel(rows.find((r) => r.id === id)!).map((w) => text(w.word, w.slots)).join(', ')
    expect(name('L3')).toBe('Lesson 3 · Fill the levels, Up next')
    expect(name('L0')).toBe('Ready check, Finished')
    expect(name('L4')).toBe('Lesson 4 · Bond order, Uses Lesson 3')
    expect(name('L6')).toBe('Lesson 6 · Two ways p orbitals combine')
  })
  // MF5 (lead, code review r2 debt): the stop line names where the student starts, not a lesson that teaches the step
  it('learning B3, MF5: the probe lines, by how many lessons the check marked, name the lesson the student starts at', () => {
    const many = probeStop(['L1', 'L2', 'L3'], 'Bond order', 'L4')
    expect(text(many.word, many.slots)).toBe('Your first try at Bond order was wrong, so the check stopped there. The check marked Lessons 1 to 3 finished. You start at Lesson 4, Bond order.')
    const one = probeStop(['L1'], 'Fill', 'L3')
    expect(text(one.word, one.slots)).toBe('Your first try at Fill was wrong, so the check stopped there. The check marked Lesson 1 finished. You start at Lesson 3, Fill the levels.')
    const none = probeStop([], 'Count', 'L1')
    expect(text(none.word, none.slots)).toBe('Your first try at Count was wrong, so the check stopped there. You start at Lesson 1, In phase or out of phase.')
    expect(WORDS['w.map.probe.intro']).not.toMatch(/lesson that teaches it/)
    // the names a miss can give its step: every probe test has one, items and G3c included
    for (const pr of PROBES) for (const t of probeTests(pr, (l) => l[0]!)) expect(text(probeStepName(t)), `${pr.id} ${t.entry} ${t.step}`).not.toMatch(/^\[/)
    expect(text(probeStepName({ entry: 'o2-p1', step: 'G3c', owner: 'L12', gates: ['L12'], place: 0 }))).toBe('adding or taking away an electron')
    expect(WORDS['w.map.probe.intro']).toBeTruthy()
    expect(WORDS['w.map.again.why']).toBeTruthy()
    expect(WORDS['w.map.aria.afterready']).toBe('Ready check finished. The Start button now opens Lesson 1, In phase or out of phase.')
    expect(WORDS['w.map.howto']).toBe('Tap Start or any lesson to open it. With a keyboard, press Tab to reach a lesson and Enter to open it.')
    expect(WORDS['w.map.aria.finished']).toBeUndefined()
  })
})

describe('M-MAP fix round 1: the map pictures hold no answer (code L1, 11 planted leaks)', () => {
  const count = (id: LessonId, kind: string) => ofKind(mapScene(id), kind).length
  const texts = (id: LessonId) => rendered(mapScene(id, ALL14))
  it('every picture: no text in the render but "O" and "?"', () => {
    for (const id of MAP_IDS) for (const t of texts(id)) expect(['O', '?'], `${id}: ${t}`).toContain(t)
  })
  it('L1 two waves and no sum; L2 no MO bars; L5, L6 and L7 no electron; L6 no bar; L9 no pick; L13 only "?"', () => {
    expect(count('L1', 'wave')).toBe(2)
    expect(count('L2', 'level')).toBe(2)
    for (const id of ['L5', 'L6', 'L7'] as const) expect(count(id, 'electron'), id).toBe(0)
    expect(count('L6', 'level')).toBe(0)
    expect(JSON.stringify(mapScene('L9'))).not.toMatch(/pick/i)
    expect(texts('L13').length).toBeGreaterThan(0)
    expect(texts('L13').every((t) => t === '?')).toBe(true)
  })
  it('L12: the two electrons stand on the π* pair, none lifted', () => {
    const o = mapScene('L12')
    expect(heights(o, 'electron')).toHaveLength(2)
    for (const h of heights(o, 'electron')) expect(heights(o, 'level'), String(h)).toContain(h)
  })
})


describe('planted faults (tests/fixtures/planted-map-picture.ts): the sweep catches each', () => {
  it('pictureLeaks finds nothing on any lesson\'s picture, as drawn at first and with every lesson finished', () => {
    for (const id of MAP_IDS) expect([...pictureLeaks(id, mapScene(id), mapPicture(id)), ...pictureLeaks(id, mapScene(id, ALL14), mapPicture(id, ALL14))], id).toEqual([])
  })
  for (const f of PLANTED_PICTURES) {
    it(`${f.kind}${f.missed ? ' (known miss, pinned)' : ''}`, () => {
      const real = mapScene(f.lesson)
      const low = Math.min(...heights(real, 'level'))
      const planted = [...real.map((o) => (f.set && o.kind === f.set.of ? { ...o, ...f.set.to, ...(f.set.onLevel ? { height: low } : {}) } : o)), ...(f.insert ?? [])]
      const html = mapPicture(f.lesson) + (f.label ? `<span class="mo-mp-lb">${f.label}</span>` : '')
      if (!f.label) expect(planted, 'the plant changed nothing').not.toEqual(real)
      // a known miss stays pinned as passing, so a detector that learns the kind flips this test
      if (f.missed) expect(pictureLeaks(f.lesson, planted, html), f.missed).toEqual([])
      else expect(pictureLeaks(f.lesson, planted, html).length, f.source).toBeGreaterThan(0)
    })
  }
})
describe('M-MAP must-fix round (lead 2026-11-29)', () => {
  it('MF6: no line the map announces is a held stub', () => {
    for (const id of ['w.map.aria.afterlesson', 'w.map.aria.afterprobe', 'w.map.aria.afterready', 'w.map.aria.again', 'w.nav.unlock.aria', 'w.nav.module.end'] as const) {
      const out = text(id, { N: 4, N2: 5, N3: 6, title: 'Unpaired electrons', tab: 'Practice' })
      expect(out, id).not.toMatch(/^\[w\./)
    }
    expect(text('w.map.aria.afterlesson', { N: 4, N2: 5, title: 'Unpaired electrons' })).toBe('Lesson 4 finished. The Start button now opens Lesson 5, Unpaired electrons.')
  })
  it('MF7: a miss with the whole block already finished goes on to the next probe; after the last, the no-lesson stop line', () => {
    const p1 = PROBES[0]!
    const tests = probeTests(p1, (l) => l[0]!)
    const i = tests.findIndex((t) => t.step === 'G1')
    const all = L(0, 1, 2, 3, 4, 5)
    const v = verdict(p1, tests, tests.slice(0, i + 1).map((_, k) => k !== i), all)
    expect(v.sendTo).toBeNull()
    expect(afterProbe(0, v, all)).toEqual({ go: 'probe', to: null })
    const p4 = PROBES[3]!
    const t4 = probeTests(p4, (l) => l[0]!)
    const solved = L(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13)
    const v4 = verdict(p4, t4, [false], solved)
    // the last probe: the student starts at the first lesson not finished (the stop line's no-lesson form), or the map
    expect(afterProbe(3, v4, solved)).toEqual({ go: 'lesson', to: 'L14' })
    expect(afterProbe(3, v4, L(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12))).toEqual({ go: 'lesson', to: 'L13' })
    expect(afterProbe(3, v4, [...solved, 'L14'])).toEqual({ go: 'map', to: null })
    // a miss that sends the student somewhere goes there; a pass goes on
    expect(afterProbe(0, { known: [], sendTo: 'L1', passed: false }, [])).toEqual({ go: 'lesson', to: 'L1' })
    expect(afterProbe(0, { known: p1.marks.slice(), sendTo: null, passed: true }, [])).toEqual({ go: 'probe', to: null })
    expect(afterProbe(3, { known: p4.marks.slice(), sendTo: null, passed: true }, [])).toEqual({ go: 'map', to: null })
  })
})

describe('M-GUIDED: the refresher (ladder §2.4)', () => {
  /** L9's independent phase with L3 known, so G3 is a review step of a known lesson. */
  const onL9 = () => {
    const s = A.openLesson(initialState('lessons', ['L3']), 'L9')
    return A.openEntryAt(s, 'n2', 'independent')
  }
  const missG3 = (s: A.State) => runWith(s, { G3: [{ kind: 'fill', fill: {} }] })
  it('the step\'s lesson is the one where it is new', () => {
    expect(A.ownerOf('G3')).toBe('L3')
    expect(A.ownerOf('G4.3')).toBe('L4')
    expect(A.ownerOf('G7.2')).toBe('L13')
    expect(A.ownerOf('G1a')).toBeNull()
  })
  it('a review step of a known lesson missed first try on 2 of the last 3 species puts a refresher from that lesson in front', () => {
    let s = onL9()
    s = missG3(s)
    expect(s.refresher.pending).toBeNull()
    s = runClean(s)
    s = missG3(s)
    // the entry just opened is the refresher, from L3's independent pool
    expect(s.refresher.pending).toBe('L3')
    expect(LESSONS.L3.pools.independent).toContain(s.entry)
  })
  it('a missed refresher marks the lesson "practice again"; a clean one does not', () => {
    let s = missG3(runClean(missG3(onL9())))
    const missed = missG3(s)
    expect(missed.refresher.again).toContain('L3')
    expect(missed.refresher.pending).toBeNull()
    s = runClean(s)
    expect(s.refresher.again).toEqual([])
    expect(s.refresher.pending).toBeNull()
  })
  it('a "practice again" lesson closes its gate again after 2 clean tries and leaves the list', () => {
    let s = A.openEntryAt(A.openLesson({ ...initialState('lessons', ['L3']), refresher: { misses: {}, pending: null, again: ['L3'] } }, 'L3'), 'h2-p1', 'independent')
    s = runClean(s)
    expect(s.refresher.again).toContain('L3')
    s = runClean(s)
    expect(s.refresher.again).toEqual([])
  })
})

describe('M-GUIDED fix round 2 (review w4b-mguided-code-r2)', () => {
  const answerItems = (t: A.State, items: string[], miss: string | null = null) => {
    for (const item of items) {
      t = A.openEntryAt(t, `item:${item}`, 'independent')
      if (item === miss) t = A.answer(t, { item }, pick(ITEM_RIGHT[item] === 'agree' ? 'disagree' : 'agree'))
      else t = A.answer(t, { item }, pick(ITEM_RIGHT[item]!))
      t = A.next(t)
    }
    return t
  }
  it('N1: after a miss in L10, O2 comes back so a new pass can start, and a clean pass closes the gate', () => {
    let t = runClean(A.openEntryAt(A.openLesson(initialState('lessons'), 'L10'), 'o2', 'faded'))
    t = answerItems(t, ['agree-N2'], 'agree-N2')
    expect(t.solved).not.toContain('L10')
    // the entry the lesson opens next is O2 again
    expect(t.entry).toBe('o2')
    let u = runClean(t)
    u = answerItems(u, ['agree-N2', 'agree-F2', 'agree-O2'])
    expect(u.solved).toContain('L10')
  })
  it('refresher: an owner whose pool is all series (L13) still gives an item, and never leaves the refresher stuck', () => {
    const s = { ...A.openEntryAt(A.openLesson(initialState('lessons', ['L13']), 'L14'), 'o2', 'independent'), refresher: { misses: {}, pending: 'L13' as const, again: [] } }
    const n = A.nextSpecies(s)
    expect(n.entry?.startsWith('series:')).toBe(true)
  })
  it('refresher: a refresher entry adds no coverage to the lesson it runs in', () => {
    let s = A.openLesson(initialState('lessons', ['L3']), 'L4')
    s = { ...s, refresher: { misses: {}, pending: 'L3', again: [] } }
    s = A.openEntryAt(s, 'h2-m1', 'independent')
    const r = A.nextSpecies(s)
    const cov = here(r).coverage.length
    const after = runClean(r)
    expect(here(after).coverage.length).toBe(cov)
  })
  it('R2-m1 (learning r2): a refresher item says why it is there, above its first prompt; any other entry does not', async () => {
    const { panelHtml } = await import('../src/modules/mo/ui/panel')
    const plain = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ')
    const s = A.openEntryAt(A.openLesson(initialState('lessons', ['L3']), 'L9'), 'n2', 'independent')
    expect(A.refresherOf(s)).toBeNull()
    expect(plain(panelHtml(s))).not.toContain('One from Lesson')
    const r = A.nextSpecies({ ...s, refresher: { misses: {}, pending: 'L3', again: [] } })
    expect(A.refresherOf(r)).toBe('L3')
    const html = panelHtml(r)
    expect(plain(html)).toContain('One from Lesson 3: your first try at Fill was wrong on 2 of your last 3 molecules.')
    expect(html.indexOf('data-k="refresher"')).toBeLessThan(html.indexOf('data-k="g1a-q"'))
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

// M-MAP (lead 2026-11-29): the merge seams with M-GUIDED and M-FOUND
describe('M-MAP merge seams (lead 2026-11-29)', () => {
  it('seam 6: a foundations lesson\'s test-out opens its independent part on its first screen', () => {
    for (const id of ['L1', 'L2', 'L6'] as const) {
      const s = testOut(initialState('lessons', []), id)
      expect(s.lesson, id).toBe(id)
      expect(s.ladder.main?.phase, id).toBe('independent')
      expect(s.entry, id).toBe(LESSONS[id].pools.independent[0])
      expect(s.screen, id).not.toBeNull()
    }
    const g = testOut(initialState('lessons', []), 'L4')
    expect([g.lesson, g.ladder.main?.phase]).toEqual(['L4', 'independent'])
  })
  it('seams 1 and 2: the guided panel paints nothing on the map or on a closed gate', () => {
    const map = initialState('lessons', [])
    expect(mapOwns(map)).toBe(true)
    expect(panelHtml(map)).not.toMatch(/data-lesson|mo-lessons/)
    const closed = { ...map, lesson: 'L4' as LessonId, set: 'main', entry: null, ladder: { main: { phase: 'independent' as Phase, streak: { count: 2, on: [] }, coverage: [], known: true } } }
    expect(mapOwns(closed)).toBe(true)
    expect(panelHtml(closed)).not.toMatch(/w\.lesson\.done|Back to the lessons/)
    expect(mapOwns({ ...closed, entry: 'h2-p1' })).toBe(false)
  })
})

// =============================================================================================
// DEMO-ITEMS: L7's hold item and L10's three compare items as foundations screens (ladder L7 "Hold item", L10 step 5).
// Each item opens its screen inside the lesson's ladder, is judged by FOUND_JUDGES with its first pick final, and its
// screen ends with the records the guided ladder reads (item keys, a clean try, the coverage subject). The whole-lesson
// runs to the gate go through M-GUIDED's `next`, which this branch does not have yet (DEMO-ITEMS return note).
describe('DEMO-ITEMS: the hold item and the compare items open their screens (ladder L7, L10)', () => {
  const at = (lesson: LessonId, entry: string, phase: Phase) => ({ ...fresh(), lesson, entry, species: entry.includes(':') ? null : entry, set: 'main', ladder: { main: { phase, streak: { count: 0, on: [] }, coverage: [], known: false } } }) as F.State
  it('item:hold-be2 opens L7-hold, each item:agree-* opens L10-agree; the species and PR-O2-LEWIS open none', () => {
    expect(F.screensOf(at('L7', 'item:hold-be2', 'independent'))).toEqual(['L7-hold'])
    for (const x of ['N2', 'F2', 'O2']) expect(F.screensOf(at('L10', `item:agree-${x}`, 'independent'))).toEqual(['L10-agree'])
    expect(F.screensOf(at('L7', 'be2-p1', 'independent'))).toEqual([])
    expect(F.screensOf(at('L10', 'item:PR-O2-LEWIS', 'faded'))).toEqual([])
    expect(F.screensOf(at('L10', 'o2', 'faded'))).toEqual([])
  })
  it('the hold item asks Be2^+ first and then Be2, each part an item ask; a compare item is one pick', () => {
    const s = F.openScreen(at('L7', 'item:hold-be2', 'independent'), 'L7-hold')
    expect(s.step).toBeNull()
    expect(F.partsOf(s).map((p) => askKey(p.ask))).toEqual(['item:hold-be2:be2p', 'item:hold-be2:be2'])
    const c = F.openScreen(at('L10', 'item:agree-O2', 'independent'), 'L10-agree')
    expect(F.partsOf(c).map((p) => askKey(p.ask))).toEqual(['item:agree-O2'])
  })
  it('Be2 waits until Be2^+ is answered', () => {
    const s = F.openScreen(at('L7', 'item:hold-be2', 'independent'), 'L7-hold')
    expect(F.foundAnswer(s, { item: 'hold-be2', part: 'be2' }, chooseF('no'))).toBe(s)
  })
})

describe('DEMO-ITEMS: each pick is judged once, first pick final (ladder L7 hold item, L10 G-L12)', () => {
  const open = (lesson: LessonId, entry: string, screen: string) => F.openScreen({ ...fresh(), lesson, entry, set: 'main', ladder: { main: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known: false } } }, screen)
  it('Be2^+ holds together (bond order ½), Be2 does not (bond order 0); two right picks are a clean try that leads on', () => {
    let s = open('L7', 'item:hold-be2', 'L7-hold')
    s = F.foundAnswer(s, { item: 'hold-be2', part: 'be2p' }, chooseF('yes'))
    expect(s.answers['item:hold-be2:be2p']).toMatchObject({ tries: 1, right: true, given: false })
    expect(F.foundCanNext(s)).toBe(false)
    s = F.foundAnswer(s, { item: 'hold-be2', part: 'be2' }, chooseF('no'))
    expect(s.answers['item:hold-be2:be2']).toMatchObject({ tries: 1, right: true, given: false })
    expect(F.foundClean(s)).toBe(true)
    expect(F.foundCanNext(s)).toBe(true)
    expect(F.foundSubject(s)).toEqual({ kind: 'item', item: 'hold-be2' })
    expect(LESSONS.L7.coverage.find((k) => k.id.includes('hold-be2'))!.test(F.foundSubject(s)!)).toBe(true)
    // the screen closes and hands the entry back to the lesson's own ladder (M-GUIDED's next)
    const out = F.foundNext(s)
    expect(out.screen).toBeNull()
    expect(out.entry).toBe('item:hold-be2')
  })
  it('a wrong pick is final: the answer is handed over on the first try, the engine names the idea, a second pick is refused', () => {
    let s = open('L7', 'item:hold-be2', 'L7-hold')
    s = F.foundAnswer(s, { item: 'hold-be2', part: 'be2p' }, chooseF('no'))
    expect(s.answers['item:hold-be2:be2p']).toMatchObject({ tries: 1, right: false, given: true })
    expect(F.judgeFound(s, { item: 'hold-be2', part: 'be2p' }, chooseF('no'))!.ideas).toEqual(['any-antibonding-breaks'])
    expect(F.foundAnswer(s, { item: 'hold-be2', part: 'be2p' }, chooseF('yes'))).toBe(s)
    s = F.foundAnswer(s, { item: 'hold-be2', part: 'be2' }, chooseF('yes'))
    expect(s.answers['item:hold-be2:be2']).toMatchObject({ tries: 1, right: false, given: true })
    expect(F.judgeFound(s, { item: 'hold-be2', part: 'be2' }, chooseF('yes'))!.ideas).toEqual(['antibonding-not-all-full'])
    expect(F.foundClean(s)).toBe(false)
    expect(F.foundNext(s).screen).toBeNull()
  })
  it('N2 and F2 agree, O2 does not; each compare item is clean on a right first pick and given on a wrong one', () => {
    for (const [x, right, wrong] of [['N2', 'agree', 'disagree'], ['F2', 'agree', 'disagree'], ['O2', 'disagree', 'agree']] as const) {
      const s0 = open('L10', `item:agree-${x}`, 'L10-agree')
      const r = F.foundAnswer(s0, { item: `agree-${x}` }, chooseF(right))
      expect(r.answers[`item:agree-${x}`], x).toMatchObject({ tries: 1, right: true, given: false })
      expect(F.foundClean(r)).toBe(true)
      expect(LESSONS.L10.coverage.find((k) => k.id.includes(`agree-${x}`))!.test(F.foundSubject(r)!)).toBe(true)
      const w = F.foundAnswer(s0, { item: `agree-${x}` }, chooseF(wrong))
      expect(w.answers[`item:agree-${x}`], x).toMatchObject({ tries: 1, right: false, given: true })
      expect(F.foundClean(w)).toBe(false)
      expect(F.foundNext(r).screen).toBeNull()
    }
  })
})

describe('DEMO-ITEMS: on a compare item the unpaired count is the question (terms.ts holds, MT4)', () => {
  it('the term place of an open compare item marks the unpaired count as asked, and not once it is answered', async () => {
    const { placeOf } = await import('../src/modules/mo/terms')
    const s = F.openScreen({ ...fresh(), lesson: 'L10', entry: 'item:agree-N2', set: 'main', ladder: { main: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known: false } } }, 'L10-agree')
    expect(placeOf(s).unpairedAsked).toBe(true)
    expect(placeOf(F.foundAnswer(s, { item: 'agree-N2' }, chooseF('agree'))).unpairedAsked).toBe(false)
  })
})

// DEMO-ITEMS (needs M-GUIDED's `next`): L7 and L10 from Start to the gate with the hold item and the compare items
// answered on their screens, the way foundations/part.ts runs them: the screen opens on the item entry, each part is
// pressed, Next closes the screen (foundNext) and the guided `next` ends the entry. A first miss on each item resets the
// streak (L10) or leaves it alone (L7: the hold item sits outside the G1 and G3 streak), and the gate still closes.
describe('DEMO-ITEMS: L7 and L10 close their gates through the item screens', () => {
  const RIGHT: Record<string, string> = { be2p: 'yes', be2: 'no', 'agree-N2': 'agree', 'agree-F2': 'agree', 'agree-O2': 'disagree' }
  const WRONG: Record<string, string> = { be2p: 'no', be2: 'yes', 'agree-N2': 'disagree', 'agree-F2': 'disagree', 'agree-O2': 'agree' }
  const run = (lesson: LessonId, missFirst: boolean) => {
    let s = A.openLesson(initialState('lessons'), lesson)
    const seen: string[] = []
    const missed = new Set<string>()
    for (let moves = 0; moves < 3000 && !s.solved.includes(lesson); moves++) {
      if (s.entry === 'item:PR-O2-LEWIS') {
        if (!A.settled(s.answers['item:PR-O2-LEWIS'])) s = A.answer(s, { item: 'PR-O2-LEWIS' }, num(0))
        else if (A.openPrediction(s)) s = A.commitHook(s, 'paired')
        else s = A.next(s)
        continue
      }
      if (A.openPrediction(s)) {
        s = A.commitHook(s, A.openPrediction(s)!.choices[0]!.value)
        continue
      }
      const due = A.screensOf(s)[0]
      if (due && !s.screen) {
        // the part opens the item's screen (foundations/part.ts screenDue)
        s = A.openScreen(s, due)
        seen.push(`${s.entry}>${s.screen}`)
        continue
      }
      if (s.screen) {
        const p = A.openPart(s)
        if (p) {
          const miss = missFirst && !missed.has(p.id)
          missed.add(p.id)
          const out = A.foundAnswer(s, p.ask, pick(miss ? WRONG[p.id]! : RIGHT[p.id]!))
          expect(out, `${s.screen} ${p.id}`).not.toBe(s)
          s = out
          continue
        }
        const closed = A.foundNext(s)
        expect(closed.screen).toBeNull()
        s = A.next(closed)
        continue
      }
      const before = s
      s = s.step || A.worked(s) ? rightMove(s) : A.next(s)
      if (s === before) throw new Error(`${lesson} stuck at ${s.entry} ${s.step} move ${s.move}`)
    }
    return { s, seen }
  }
  for (const missFirst of [false, true]) {
    it(`L7 reaches its gate with the hold item on its screen${missFirst ? ' after a miss on both picks' : ''}`, () => {
      const { s, seen } = run('L7', missFirst)
      expect(seen).toContain('item:hold-be2>L7-hold')
      expect(s.solved).toContain('L7')
      expect(here(s).coverage).toContain("item('hold-be2')")
    })
    it(`L10 reaches its gate with the three compare items on their screen${missFirst ? ' after a miss on each' : ''}`, () => {
      const { s, seen } = run('L10', missFirst)
      for (const x of ['N2', 'F2', 'O2']) expect(seen).toContain(`item:agree-${x}>L10-agree`)
      expect(s.solved).toContain('L10')
    })
  }
})

// M-MAP code review round 3 (lead 2026-11-29)
describe('M-MAP round 3 fixes', () => {
  const at = (patch: Partial<State>, streak: { count: number; on: string[] }, known = false): State => {
    const s = initialState('lessons', [])
    return { ...s, lesson: 'L2', set: 'main', entry: 'item:label', ladder: { main: { phase: 'independent', streak, coverage: [], known } }, ...patch }
  }
  it('B1: an L2 test-out item that ran clean is not a miss; a reset streak is', () => {
    const before = at({ answers: { 'screen:F2-1': { tries: 1, right: true, answer: null, given: false } } }, { count: 0, on: [] })
    const clean = at({ entry: 'item:tap-bonding' }, { count: 0, on: ['item:label'] })
    expect(testOutMissed(before, clean)).toBe(false)
    const miss = at({ entry: 'item:tap-bonding' }, { count: 0, on: [] })
    expect(testOutMissed(before, miss)).toBe(true)
  })
  it('debt 1: the nudge to the ready check opens it; other nudges run the earlier lesson\'s test-out', () => {
    expect(nudgeAct('L0')).toBe('open')
    expect(nudgeAct('L3')).toBe('test')
  })
  it('debt 2: a probe\'s skipped prediction prints no prediction line', () => {
    const s0 = initialState('lessons', [])
    const s: State = { ...s0, lesson: 'L12', set: 'main', entry: 'o2-p1', species: 'o2-p1', step: 'G4.1', predictions: { 'PR-O2-PLUS': { pick: null, committed: true } }, answers: { 'G3c.move': { tries: 1, right: true, answer: null, given: false }, 'G3c.dir': { tries: 1, right: true, answer: { kind: 'choice', value: 'stronger' }, given: false } }, ladder: { main: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known: false } } }
    expect(panelHtml(s)).not.toMatch(/data-k="pr-plus-PR-O2-PLUS"/)
    const made = { ...s, predictions: { 'PR-O2-PLUS': { pick: 'stronger', committed: true } } }
    expect(panelHtml(made)).toMatch(/data-k="pr-plus-PR-O2-PLUS"/)
  })
})

// =============================================================================================
// M-PLAYFIX (2026-11-30): the three dead ends the model-level playthrough found (tests/mo-play.test.ts PLAY-1 to
// PLAY-3; docs/mistakes.md M-0037 to M-0039)
import { cueOf as playfixCue, h7Done } from '../src/modules/mo/ui/panel'

describe("M-PLAYFIX: L10's test-out and Practice again run O2 (M-0037, ladder §5 P3 and item 5)", () => {
  it('the test-out opens O2 in the independent phase with no warm-up prediction, then the three compare items close the gate', () => {
    let s = testOut(initialState('lessons'), 'L10')
    expect(here(s).phase).toBe('independent')
    expect(s.entry).toBe('o2')
    expect(s.masked).toEqual([])
    s = runClean(s)
    expect(here(s).streak.on).toEqual(['o2'])
    for (const item of ['agree-N2', 'agree-F2', 'agree-O2']) {
      expect(s.entry).toBe(`item:${item}`)
      s = A.next(answerItem(s))
    }
    expect(here(s).known).toBe(true)
    expect(s.solved).toContain('L10')
  })
  it('Practice again on L10 (the same testOut, with the lesson in the list) closes the same way', () => {
    let s = initialState('lessons', ['L10'])
    s = testOut({ ...s, refresher: { ...s.refresher, again: ['L10'] } }, 'L10')
    expect(s.entry).toBe('o2')
    s = runClean(s)
    for (const item of ['agree-N2', 'agree-F2', 'agree-O2']) {
      expect(s.entry).toBe(`item:${item}`)
      s = A.next(answerItem(s))
    }
    expect(here(s).known).toBe(true)
    expect(s.refresher.again).not.toContain('L10')
  })
  it("H7 (PR-O2-LEWIS's reveal) is due on the faded O2 after the prediction, never on the test-out's O2", () => {
    let t = testOut(initialState('lessons'), 'L10')
    t = toStep(t, 'G5.2')
    expect(A.settled(t.answers['G5.1'])).toBe(true)
    expect(h7Done(t)).toBe(false)
    let f = A.openLesson(initialState('lessons'), 'L10')
    f = A.answer(f, { item: 'PR-O2-LEWIS' }, num(0))
    f = A.commitHook(f, 'paired')
    f = A.next(f)
    expect(f.entry).toBe('o2')
    f = toStep(f, 'G5.2')
    expect(h7Done(f)).toBe(true)
  })
})

describe('M-PLAYFIX: the independent round never hands back a finished entry (M-0038, ladder §2.4)', () => {
  it("no lesson's spiral list holds an entry of its own independent pool (layer 2: a spiral entry is from an earlier pool)", () => {
    for (const id of LESSON_IDS) {
      const l = LESSONS[id]
      for (const p of [l.pools, ...(l.sets ?? []).map((x) => x.pools)]) expect(p.spiral.filter((e) => p.independent.includes(e)), id).toEqual([])
    }
  })
  it('with every other pool entry waiting, Next opens the queued entry with the shortest wait, fresh, and out of the queue', () => {
    for (const lesson of ['L4', 'L5'] as LessonId[]) {
      const s0 = testOut(initialState('lessons'), lesson)
      const first = s0.entry!
      const others = LESSONS[lesson].pools.independent.filter((e) => e !== first)
      const s = { ...s0, queue: [{ entry: 'h2', after: 9 }, ...others.map((entry, k) => ({ entry, after: 5 + k }))] }
      const n = A.nextSpecies(s)
      expect(n.entry, lesson).toBe(others[0])
      expect(n.answers).toEqual({})
      expect(n.queue.map((q) => q.entry)).not.toContain(others[0])
    }
  })
  it('L4 and L5: Next after each independent entry opens a new one, and the streak counts each entry once', () => {
    for (const lesson of ['L4', 'L5'] as LessonId[]) {
      let s = testOut(initialState('lessons'), lesson)
      for (let i = 0; i < 6 && !here(s).known; i++) {
        const before = here(s).streak.count
        const entry = s.entry
        s = runClean(s)
        expect(s.entry === entry && !here(s).known, `${lesson} ${entry}`).toBe(false)
        expect(here(s).streak.count - before).toBeLessThanOrEqual(1)
      }
      expect(here(s).known, lesson).toBe(true)
    }
  })
})

describe('M-PLAYFIX: G5.1 after a wrong Check (M-0039, steps-g4-g7.md §5.1)', () => {
  const m = { key: 'sigma1s', spot: 'left' } as const
  it('a wrong Check on a marked paired electron moves the glow to the electrons; a changed mark brings it back to Check', () => {
    let s = toStep(at('L5', 'he2'), 'G5.1')
    expect(A.stepMode(s, 'G5.1')).not.toBe('faded')
    s = A.toggleMark(s, m)
    expect(playfixCue(s)).toBe('check')
    s = A.answer(s, { step: 'G5.1' }, { kind: 'marks', marks: s.board.marks })
    expect(s.answers['G5.1']).toMatchObject({ right: false, tries: 1 })
    expect(playfixCue(s)).toBe('slots')
    s = A.toggleMark(s, m)
    expect(playfixCue(s)).toBe('check')
  })
  it("the same after the glow's timed move to Check (local.g51Moved), and with no marks on a species with unpaired electrons", () => {
    let s = toStep(at('L5', 'he2'), 'G5.1')
    s = A.toggleMark(s, m)
    s = A.answer(s, { step: 'G5.1' }, { kind: 'marks', marks: s.board.marks })
    expect(playfixCue(s, { boxes: new Set(), g51Moved: true })).toBe('slots')
    let u = toStep(at('L5', 'h2-m1'), 'G5.1')
    expect(playfixCue(u, { boxes: new Set(), g51Moved: true })).toBe('check')
    u = A.answer(u, { step: 'G5.1' }, { kind: 'marks', marks: [] })
    expect(u.answers['G5.1']).toMatchObject({ right: false, tries: 1 })
    expect(playfixCue(u, { boxes: new Set(), g51Moved: true })).toBe('slots')
  })
  it('the faded G5.1 steppers keep their own cue (L5 faded H2^+)', () => {
    const s = toStep(at('L5', 'h2-p1', 'faded'), 'G5.1')
    expect(A.stepMode(s, 'G5.1')).toBe('faded')
    expect(playfixCue(s)).toMatch(/^stepper:/)
  })
  it('after a wrong Check the how-to line says to change the marks', () => {
    let s = toStep(at('L5', 'he2'), 'G5.1')
    const plain = (x: State) => panelHtml(x).replace(/<[^>]+>/g, '').replace(/&quot;/g, '"')
    const fix = text('w.g5-1.howto.fix', { btn: text('w.g5-1.btn.check') })
    expect(plain(s)).not.toContain(fix)
    s = A.toggleMark(s, m)
    s = A.answer(s, { step: 'G5.1' }, { kind: 'marks', marks: s.board.marks })
    expect(plain(s)).toContain(fix)
    expect(plain(s)).not.toContain(text('w.g5-1.howto'))
  })
})

// M-SRC (2026-12-05): the G5.2 right lines and the magnet beat after the sourced research (plan/final/SOURCES-2026-11-30.md
// §Q36; lead rulings BUILD-LOG 2026-11-30). Expected lines are typed from SOURCES' recommendation, which rests on OS 8.4:
// paramagnetic "attracted to magnetic fields"; diamagnetic materials "weakly repel a magnetic field" (liquid N2 passes a
// magnet "with no visible interactions", OS 8 intro); He2, Be2 and Ne2 have bond order 0 (OS 8.4: Be2 and Ne2
// "do not exist"; helium "exists as discrete atoms").
import { headMag as headMagSrc } from '../src/modules/mo/ui/panel'
describe('M-SRC: G5.2 right lines and the magnet on the panel head (SOURCES §Q36)', () => {
  const plainSrc = (x: State) => panelHtml(x).replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  const g52 = (lesson: LessonId, entry: string, phase: Phase = 'independent') => {
    const s = toStep(at(lesson, entry, phase), 'G5.2')
    return A.answer(s, { step: 'G5.2' }, pick(moFill(A.speciesOf(s)!).magnetism))
  }
  it('paramagnetic, 2 unpaired (B2): a magnet pulls it in, and even 1 unpaired electron is enough', () => {
    expect(plainSrc(g52('L9', 'b2'))).toContain('B2 is paramagnetic because it has 2 unpaired electrons, so a magnet pulls it in. Even 1 unpaired electron makes a molecule or ion paramagnetic.')
  })
  it('paramagnetic, 1 unpaired (H2+): a magnet pulls it in', () => {
    expect(plainSrc(g52('L5', 'h2-p1'))).toContain('H2+ is paramagnetic because it has 1 unpaired electron, so a magnet pulls it in.')
  })
  it('diamagnetic with a bond (N2): a magnet pushes it away, too weakly to see', () => {
    expect(plainSrc(g52('L9', 'n2'))).toContain('N2 is diamagnetic: every electron is paired. A magnet pushes it away, but too weakly to see.')
  })
  it('bond order 0 (He2 in L5, Be2 in L7, Ne2 in L9): the right line says nothing about a magnet', () => {
    for (const [lesson, entry, S, phase] of [['L5', 'he2', 'He2', 'independent'], ['L7', 'be2', 'Be2', 'faded'], ['L9', 'ne2', 'Ne2', 'faded']] as const) {
      const t = plainSrc(g52(lesson, entry, phase))
      expect(t, entry).toContain(`${S} is diamagnetic: every electron is paired.`)
      expect(t, entry).not.toMatch(/magnet (pulls|pushes)/)
    }
  })
  it('O2 in L10 keeps its merged Lewis line (unchanged by SOURCES)', () => {
    const s = g52('L10', 'o2', 'faded')
    expect(plainSrc(s)).toContain("O2 is paramagnetic because it has 2 unpaired electrons. Its Lewis structure pairs every electron, so it can't show this.")
  })
  // fix round 1 (design MS-2): the head's HTML carries the magnet, but its stamp (data-kv) does not, so the painter keeps
  // the drawn head when the magnet arrives and syncStage sets it in place (headMag); check-mo guided reads the DOM
  it('the magnet sits on the head after G5.2 on a species with a bond, and never on bond order 0', () => {
    const at52 = (lesson: LessonId, entry: string, phase: Phase) => { const s = g52(lesson, entry, phase); return headMagSrc(s, A.speciesOf(s)!) }
    expect(at52('L9', 'b2', 'independent')).toBe('paramagnetic')
    expect(at52('L9', 'n2', 'independent')).toBe('diamagnetic')
    for (const [lesson, entry, phase] of [['L5', 'he2', 'independent'], ['L7', 'be2', 'faded'], ['L9', 'ne2', 'faded']] as const) expect(at52(lesson, entry, phase), entry).toBe('')
    expect(panelHtml(g52('L9', 'b2'))).toMatch(/data-mag="paramagnetic"[^>]*>.*class="mo-magnet"/s)
    for (const [lesson, entry, phase] of [['L5', 'he2', 'independent'], ['L7', 'be2', 'faded'], ['L9', 'ne2', 'faded']] as const) expect(panelHtml(g52(lesson, entry, phase)), entry).not.toMatch(/data-mag=|class="mo-magnet"/)
    // before G5.2 is answered there is no magnet; the head's stamp is the same before and after, so the painter keeps it
    const open = toStep(at('L9', 'b2'), 'G5.2')
    expect(headMagSrc(open, A.speciesOf(open)!)).toBe('')
    const kvOf = (h: string) => /class="mo-head[^"]*"[^>]*data-kv="([^"]*)"/.exec(h)?.[1]
    expect(kvOf(panelHtml(open))).toBeTruthy()
    expect(kvOf(panelHtml(g52('L9', 'b2')))).toBe(kvOf(panelHtml(open)))
  })
  // fix round 2 (code R2-M1, lead ruling): the room comes at the Next into G5, and the head's stamp stays the same from
  // G5.1's opening through G5.2's answer, so the painter never redraws the head inside G5
  it('the head keeps the magnet\'s room from the Next into G5 on a species that will show one (data-magroom), never on bond order 0', () => {
    expect(panelHtml(toStep(at('L9', 'b2'), 'G1b'))).not.toMatch(/data-magroom/)
    expect(panelHtml(toStep(at('L9', 'b2'), 'G4.3'))).not.toMatch(/data-magroom/)
    expect(panelHtml(toStep(at('L9', 'b2'), 'G5.1'))).toMatch(/data-magroom="streak"/)
    expect(panelHtml(toStep(at('L9', 'b2'), 'G5.2'))).toMatch(/data-magroom="streak"/)
    const kvOf = (h: string) => /class="mo-head[^"]*"[^>]*data-kv="([^"]*)"/.exec(h)?.[1]
    const g51 = kvOf(panelHtml(toStep(at('L9', 'b2'), 'G5.1')))
    expect(g51).toBeTruthy()
    expect(kvOf(panelHtml(toStep(at('L9', 'b2'), 'G5.2')))).toBe(g51)
    expect(kvOf(panelHtml(g52('L9', 'b2')))).toBe(g51)
    expect(panelHtml(g52('L9', 'b2'))).toMatch(/data-magroom="streak"/)
    expect(panelHtml(toStep(at('L5', 'he2'), 'G5.2'))).not.toMatch(/data-magroom/)
    // L4 runs no G5.2, so no room is kept there
    expect(panelHtml(toStep(at('L4', 'h2-m1'), 'G1b'))).not.toMatch(/data-magroom/)
  })
  it('the magnet beat is skipped on bond order 0 in every place G5.2 runs (shotVersion)', () => {
    const ask = { shot: 'H7' as ShotId, part: 'magnet' }
    for (const [lesson, phase, context, species] of [['L5', 'independent', 'step', 'He2'], ['L5', 'independent', 'spiral', 'He2'], ['L7', 'faded', 'step', 'Be2'], ['L9', 'faded', 'step', 'Ne2'], ['L13', 'worked', 'step', 'C2 4+'], ['L14', 'independent', 'step', 'Ne2'], ['L14', 'independent', 'step', 'Be2']] as const) {
      for (const tier of ['full', 'lite', 'still'] as const) expect(shotVersion(ask, { lesson, phase, context, species, step: 'G5.2' }, tier), `${lesson} ${species} ${tier}`).toEqual({ play: null })
    }
    // a species with a bond still gets its magnet (L5 independent H2+: short; L14 N2: short)
    expect(shotVersion(ask, { lesson: 'L5', phase: 'independent', context: 'step', species: 'H2+', step: 'G5.2' }, 'full')).toMatchObject({ play: 'H7', part: 'magnet', version: 'short' })
    expect(shotVersion(ask, { lesson: 'L14', phase: 'independent', context: 'step', species: 'N2', step: 'G5.2' }, 'full')).toMatchObject({ play: 'H7', part: 'magnet', version: 'short' })
  })
})
// ---- W6-C (W6-L25; w5-mmap-code.md r2 item 5): L7's end line says the period 2 diagram, so it names only period 2
// species even when the run's spiral brought He2 or H2- back
describe('W6-C: L7\'s end line names period 2 species only', () => {
  it('drops the spiral\'s period 1 species, and falls back to the pool when nothing else is left', () => {
    expect(endLine('L7', ['li2', 'he2', 'be2', 'h2-m1'])).toEqual({ word: 'w.l7.end', slots: { 'S list': 'Li2 and Be2' } })
    expect(endLine('L7', ['he2']).slots['S list']).not.toMatch(/He2|H2/)
  })
})
// ---- end W6-C

// ---- W6-A (package A, guided-phone) -------------------------------------------------------------------------------
// W6-L06 (PM-2026-12-06-mright §F, w5-mright-code-r2 side note): a guided board judged right is done. Undo, Clear and
// taking an electron off change nothing on it, and its undo steps are gone, so the dock's Undo is off.
describe('W6-A W6-L06: a guided board judged right keeps its electrons', () => {
  it('G3 (L5 H2): after the right fill, Undo, Clear and a removal change nothing and no undo step is left', () => {
    let s = toStep(at('L5', 'h2'), 'G3')
    const f = moFill(A.speciesOf(s)!).fill
    for (const [k, e] of Object.entries(f)) for (let i = 0; i < (e?.length ?? 0); i++) s = A.addElectron(s, k as never)
    expect(s.history.length).toBeGreaterThan(0)
    s = A.answer(s, { step: 'G3' }, { kind: 'fill', fill: s.board.placed })
    expect(s.answers.G3?.right).toBe(true)
    expect(s.step).toBe('G3')
    expect(s.history).toEqual([])
    expect(A.undo(s)).toBe(s)
    expect(A.clearBoard(s)).toBe(s)
    expect(A.removeElectron(s, 'sigma1s')).toBe(s)
  })
  it('G3c (L12 O2 2+): after the first right removal, Undo cannot put that electron back', () => {
    let s = at('L12', 'o2-p2')
    const hook = A.openPrediction(s)
    if (hook) s = A.commitHook(s, hook.choices[0]!.value)
    s = toStep(s, 'G3c.move')
    const before = s
    s = A.removeElectron(s, 'pi2p-star-y')
    s = A.answer(s, { step: 'G3c.move' }, { kind: 'change', delta: -1, level: A.changedLevel(before.board.placed, s.board.placed)! })
    expect(s.answers['G3c.move']?.parts?.e1?.right).toBe(true)
    expect(A.undo(s)).toBe(s)
  })
})

// W-MO-40 (BUILD-LOG M-SRC open item; wrong-ideas.md X-M10): W-MO-40's picture is the board's H7 magnet, which
// ui/panel.ts plays when G5.2 settles (a wrong pick hands the answer over, so it settles too). No card renderer draws
// kind 'magnet', so the card names it only where that shot plays: never on bond order 0 (BOND_ORDER_0_MAGNET).
describe('W6-A W-MO-40: the paramagnetic/diamagnetic card names the magnet only where the magnet plays', () => {
  it('every pool species: picture kind magnet exactly when the bond order is above 0, and the shot plays there', async () => {
    const { pickCard } = await import('../src/modules/mo/coach')
    const { MO_WORKED, speciesOf: poolSpecies } = await import('./mo-pool')
    const ask = { shot: 'H7' as ShotId, part: 'magnet' }
    for (const r of MO_WORKED) {
      const s = poolSpecies(r)
      const card = pickCard({ face: 'G5.2', s, ideas: ['terms-swapped'] })
      expect(card.id, r.id).toBe('W-MO-40')
      const plays = shotVersion(ask, { lesson: 'L14', phase: 'independent', context: 'step', species: r.id, step: 'G5.2' }, 'full').play !== null
      expect(plays, `${r.id}: H7.magnet plays`).toBe(moFill(s).bondOrder > 0)
      expect(card.picture?.kind === 'magnet', `${r.id}: card picture`).toBe(plays)
    }
  })
})

// w6-words B1 (ARIA-1) and B3 (X-08): coach lines read while an answer is open
describe('W6-A w6-words B1, B3: G5 and G4.2 coach lines', () => {
  it('B1: L10 O2 W-MO-37 try 1 names the no-marks pick, hands back a question, and names no count, no π*2p, no ring on a level', async () => {
    const { pickCard } = await import('../src/modules/mo/coach')
    const { S: poolS } = await import('./mo-pool')
    const card = pickCard({ face: 'G5.1', s: poolS('O2'), ideas: ['even-means-paired'], predictedPaired: true })
    expect(card.id).toBe('W-MO-37')
    const lines = [card.try1.what, card.try1.why, card.try1.ask].join(' ')
    expect(card.try1.what).toMatch(/unmarked/)
    expect(card.try1.ask).toMatch(/\?$/)
    expect(lines).not.toMatch(/\d unpaired|π\*2p|unpaired electrons, and/)
    expect(card.picture?.levels ?? []).toEqual([])
  })
  it('B3: a count of the diagram\'s electrons is called valence electrons (B2 6, N2+ 9, O2 12)', async () => {
    const { pickCard } = await import('../src/modules/mo/coach')
    const { S: poolS } = await import('./mo-pool')
    const b2 = pickCard({ face: 'G5.2', s: poolS('B2'), ideas: ['even-means-paired'] })
    expect(b2.try1.what).toBe('B2 has 6 valence electrons, an even number, and 2 of them are still unpaired.')
    const n2p = pickCard({ face: 'G5.2', s: poolS('N2+'), ideas: ['odd-can-be-paired'] })
    expect(n2p.try1.what).toMatch(/has 9 valence electrons, an odd number\./)
    const o2 = pickCard({ face: 'G4.2', s: poolS('O2'), ideas: ['antibonding-added'], nb: 12, na: 0 })
    expect(o2.id).toBe('W-MO-30')
    expect(o2.try1.what).toBe("12 is all of O2's valence electrons.")
  })
})

// w6-chem F1, F2 (lead rulings 2026-12-09): on a series that mixes elements (Li2, Be2+, Be2 in L13 and L14), bond
// order does not rank measured bond strength (CRC: Be2+ 196 kJ/mol, Li2 105), and no source ranks length across
// elements (mo.ts I-03). G7.2 asks for the bond order's prediction (OpenStax 2e ch 8 Q41c) and every line that states
// a member's result says it is that prediction; the summary claims no length.
describe('W6-A w6-chem F1, F2: G7.2 on the mixed series asks and answers as the bond order\'s prediction', () => {
  const plain = (h: string) => h.replace(/<\/?(sub|sup)[^>]*>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')
  const sentences = (h: string) => plain(h).split(/(?<=[.?!])\s+/).map((x) => x.trim()).filter(Boolean)
  const member = /\b(Li2|Be2)/
  // (a line naming the student's own pick, "For the strongest bond you picked Be2+, ...", states no result)
  const states = (x: string) => member.test(x) && /strong|stable|short|long/i.test(x) && !/you picked/.test(x)
  // a repeated wrong pick is not a new try, so each path alternates; three cards hand the answer over on try 2
  const paths: Record<string, string[]> = { right: [], 'be2-p1': ['be2-p1', 'be2', 'be2-p1', 'be2'], be2: ['be2', 'be2-p1', 'be2', 'be2-p1'], once: ['be2-p1', 'li2', 'be2'] }
  it('every question, coach line, right line and the summary that names a member\'s strength or stability says "predict"; no length line', () => {
    const seen: string[] = []
    for (const [name, wrongs] of Object.entries(paths)) {
      let s = toStep(at('L13', 'series:li2,be2-p1,be2'), 'G7.2')
      expect(A.g72Parts(A.seriesOf(s)!)).toEqual(['b', 'c'])
      for (let i = 0; i < 12 && !A.settled(s.answers['G7.2']); i++) {
        seen.push(...sentences(panelHtml(s)))
        const w = wrongs.shift()
        s = A.answer(s, { step: 'G7.2' }, pick(w ?? 'li2'))
        seen.push(...sentences(panelHtml(s)))
      }
      seen.push(...sentences(panelHtml(s)))
    }
    const qs = seen.filter((x) => /^Which one/.test(x))
    expect(qs.length).toBeGreaterThan(0)
    expect([...new Set(qs.filter((x) => !/predict/.test(x)))]).toEqual([])
    expect([...new Set(seen.filter((x) => states(x) && !/predict/.test(x)))]).toEqual([])
    expect([...new Set(seen.filter((x) => member.test(x) && /shortest|longest|shorter|longer/.test(x)))]).toEqual([])
  })
})
describe('W6-A w6-chem F1: every G7.2 coach card on a mixed-element list states a member\'s strength or stability as the prediction', () => {
  it('guided and practice lists (Li2, Be2+, Be2; Be2, Li2), parts b and c, every card and collision at every try', async () => {
    const { CARDS, COLLISIONS, FALLBACKS, coachShown } = await import('../src/modules/mo/coach')
    const { moKey } = await import('../src/chem/mo')
    const lists = [['li2', 'be2-p1', 'be2'], ['be2', 'li2']].map((l) => l.map(sp))
    const bad = new Set<string>()
    const ideaSets = [...Object.keys(CARDS).filter((k) => k.endsWith('@G7.2')).map((k) => [k.split('@')[0]!]), ...COLLISIONS.filter((c) => c.face === 'G7.2').map((c) => [...c.ideas]), []]
    for (const list of lists) for (const part of ['b', 'c'] as const) for (const X of list) for (const ideas of ideaSets) {
      const c = { face: 'G7.2' as const, s: list[0]!, ideas: ideas as never[], list, part, given: moKey(X) }
      for (const n of [1, 2, 3]) {
        let shown: { lines: string[] } | null = null
        try { shown = coachShown(c, n, list.length) } catch { shown = null }
        for (const line of shown?.lines ?? []) for (const x of line.split(/(?<=[.?!])\s+/)) if (/\b(Li2|Be2)/.test(x) && /strong|weak|stab/i.test(x) && !/predict|you picked/.test(x)) bad.add(x)
      }
    }
    void FALLBACKS
    expect([...bad]).toEqual([])
  })
})

// w6-code #10: G6's superscript button names its number once set ("not set" only while it is "?")
describe('W6-A w6-code #10: a G6 superscript says its number to a screen reader', () => {
  it('L11 O2 G6 asked: a term with 2 reads "Number of electrons in σ2s, 2"; an unset one reads "not set"', () => {
    let s = toStep(at('L11', 'o2'), 'G6')
    s = A.setDraft(s, { step: 'G6' }, { kind: 'config', terms: [{ level: 'sigma2s', count: 2 }, { level: 'sigma2s-star', count: null }] })
    const h = panelHtml(s)
    expect(h).toMatch(/aria-label="Number of electrons in σ2s, 2"/)
    expect(h).toMatch(/aria-label="Number of electrons in σ\*2s, not set"/)
  })
})

// w6-code #6: the painter gives focus back only to a control with the same data-key after a redraw
describe('W6-A w6-code #6: every guided panel control has a data-key, one per control', () => {
  it('each step of L11 O2 and L13\'s B2/B2+ series, painted through withKeys', async () => {
    const { withKeys } = await import('../src/modules/mo/ui/panel')
    const seen: string[] = []
    for (const [lesson, entry] of [['L11', 'o2'], ['L13', 'series:b2,b2-p1'], ['L12', 'o2-p1']] as const) {
      let s = at(lesson, entry)
      const hook = A.openPrediction(s)
      if (hook) s = A.commitHook(s, hook.choices[0]!.value)
      for (let i = 0; i < 60 && s.entry === entry; i++) {
        const h = withKeys(panelHtml(s))
        const tags = [...h.matchAll(/<(button|input)\b[^>]*data-act="[^"]*"[^>]*>/g)].map((m) => m[0])
        const keys = tags.map((t) => /data-key="([^"]*)"/.exec(t)?.[1])
        expect(keys.filter((k) => !k), `${entry} ${s.step}`).toEqual([])
        const dup = keys.filter((k, j) => keys.indexOf(k) !== j)
        expect(dup, `${entry} ${s.step}: ${dup.join()}`).toEqual([])
        seen.push(...(keys as string[]))
        s = rightMove(s)
      }
    }
    expect(seen).toContain('inc:bond-order::')
  })
})

// w6-words M7 (coach-draft r1 B8): W-MO-48's three-card try 1 names what the student picked and as what
describe('W6-A w6-words M7: W-MO-48 try 1 names the pick', () => {
  it('O2 2+, O2, O2 2-: O2 2+ picked as the longest bond; O2 2- picked as the strongest', async () => {
    const { pickCard } = await import('../src/modules/mo/coach')
    const list = ['o2-p2', 'o2', 'o2-m2'].map(sp)
    const d = pickCard({ face: 'G7.2', s: list[0]!, ideas: ['length-backwards'], list, part: 'd', given: 'o2-p2' })
    const b = pickCard({ face: 'G7.2', s: list[0]!, ideas: [], list, part: 'b', given: 'o2-m2' })
    expect(d.id).toBe('W-MO-48')
    expect(d.try1.what).toMatch(/^For the longest bond you picked O2\^2\+, and O2\^2\+ has the highest bond order of the three\.$/)
    expect(b.id).toBe('W-MO-48')
    expect(b.try1.what).toMatch(/^For the strongest bond you picked O2\^2\S, and it has the lowest bond order of the ones that bond\.$/)
  })
})

// GD7 (PM-2026-11-28-mguided §F): the phone's compact rail and narrow head hide step names from sight only; a screen
// reader still reads every step's name (display: none took them out of the accessibility tree)
describe('W6-A GD7: compact rail names stay readable', () => {
  it('no rail name rule in mo.css uses display: none', () => {
    const css = readFileSync(join(__dirname, '../src/modules/mo/mo.css'), 'utf8')
    const bad = css.split('\n').filter((l) => /\.mo-rail[^{]*\bem\s*\{[^}]*display:\s*none/.test(l))
    expect(bad).toEqual([])
  })
})

// GD2 (PM-2026-11-28-mguided §F): H7's spotlight keeps the π*2p level's bars and label lit, not only its electrons
describe('W6-A GD2: H7\'s spotlight leaves the π*2p row lit', () => {
  it('the pi spotlight never dims the whole diagram svg; it dims every row but pi2p-star', () => {
    const css = readFileSync(join(__dirname, '../src/modules/mo/mo.css'), 'utf8')
    const dim = css.split('\n').find((l) => /\{ opacity: 0\.45; transition/.test(l) && l.includes('data-mo-spot'))!
    const sels = dim.slice(0, dim.indexOf('{')).split(',').map((x) => x.trim())
    expect(sels).not.toContain('.mo[data-mo-spot] .mo-board svg.mo-diagram')
    expect(sels).toContain(".mo[data-mo-spot='pi'] .mo-board svg.mo-diagram > g[data-row]:not([data-level='pi2p-star'])")
  })
})

// w6-code #22: G1b's typed box is named by the same question the panel shows, the charge included on an ion
describe('W6-A w6-code #22: G1b\'s box names the ion\'s charge', () => {
  it('L12 O2+ G1b: the input\'s aria-label is the ion prompt', () => {
    let s = at('L12', 'o2-p1')
    const hook = A.openPrediction(s)
    if (hook) s = A.commitHook(s, hook.choices[0]!.value)
    s = toStep(s, 'G1b')
    expect(panelHtml(s)).toMatch(/<input[^>]*data-act="type"[^>]*aria-label="[^"]*charge[^"]*"/)
  })
})

// W6-L41 (give-away ruling, lead 2026-12-09): G4.1's per-level line ("σ2s has no star, so it's bonding ...") hands over
// the rest of the sort when it shows after the first drop. It is held until the sort is done; then one line states the rule.
describe('W6-A W6-L41: G4.1 states the star rule once, when the sort is done', () => {
  it('L7 O2 G4.1 settled: the step\'s why-line is the one rule line, naming no level', async () => {
    const { rightWhy } = await import('../src/modules/mo/ui/panel')
    let s = toStep(at('L7', 'o2'), 'G4.1')
    for (let i = 0; i < 20 && !A.settled(s.answers['G4.1']); i++) s = rightMove(s)
    expect(A.settled(s.answers['G4.1'])).toBe(true)
    const line = rightWhy(s, 'G4.1')
    expect(line).toBe(text('w.right.g4-1.done'))
    expect(line).not.toMatch(/σ|π/)
  })
})

// RD2 (PM-2026-12-06-mright §D): G7.2's stacked right lines never open with the same words
describe('W6-A RD2: G7.2\'s right lines start differently', () => {
  it('O2 2+, O2, O2 2- run right: no two of the right lines share their first six words', () => {
    let s = toStep(at('L13', 'series:o2-p2,o2,o2-m2'), 'G7.2')
    for (let i = 0; i < 12 && !A.settled(s.answers['G7.2']); i++) s = A.answer(s, { step: 'G7.2' }, rightAnswer(s))
    const lines = [...panelHtml(s).matchAll(/data-k="g72-r-[a-z0-9]+"[^>]*>[\s\S]*?<span>([\s\S]*?)<\/span><\/p>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, '').split(/\s+/).slice(0, 6).join(' '))
    expect(lines.length).toBeGreaterThan(2)
    expect(lines.filter((x, i) => lines.indexOf(x) !== i)).toEqual([])
  })
})

// W6-L14 (BUILD-LOG:248, package C's note): O2's bond order answered 4. The engine names two mistakes there (4 is 8 − 4
// not halved, and 4 is half of the 8 bonding electrons with the antibonding ones left out); the card's reason must fit
// whichever it was, and never state a false count
describe('W6-A W6-L14: O2 with bond order 4 gets a card whose reason is true for its mistake', () => {
  it('the card for O2 and 4 names no count that is not O2\'s', async () => {
    const { pickCard } = await import('../src/modules/mo/coach')
    const { checkBondOrder } = await import('../src/chem/mo-assess')
    const o2 = sp('o2')
    const ck = checkBondOrder(o2, 4)
    if (ck.right) throw new Error('4 judged right on O2')
    const card = pickCard({ face: 'G4.3', s: o2, ideas: ck.ideas, facts: ck.facts, given: 4 })
    expect(ck.ideas).toEqual(expect.arrayContaining(['antibonding-ignored', 'not-halved']))
    expect(card.try1.why).not.toMatch(/is a number of electrons/)
    expect(card.try1.why).toMatch(/antibonding/)
    expect(card.try1.why).toMatch(/pairs/)
    expect(card.try1.ask).toMatch(/antibonding/)
    expect(card.try1.ask).toMatch(/pairs/)
    expect([card.try1.why, card.try1.ask].join(' ')).not.toMatch(/\b2\b/)
  })
})

// w6-code #17: a charge step in free build takes electrons off in the order the board shows (the what-if switch's)
describe('W6-A w6-code #17: pickFree keeps the shown order', () => {
  it('C2 filled in the swapped order (σ2p below π2p), then C2+: the electron comes off π2p, not σ2p', () => {
    let s = A.setMode(initialState('build'), 'build')
    s = A.pickFree(s, 'c2')
    const steps = A.freeFillSteps(s, 'unmixed')
    s = steps[steps.length - 1]!
    expect(s.board.placed.sigma2p?.length).toBe(2)
    const out = A.pickFree(s, 'c2-p1', 'unmixed')
    expect(out.board.placed.sigma2p?.length).toBe(2)
    expect((out.board.placed['pi2p-y']?.length ?? 0) + (out.board.placed['pi2p-z']?.length ?? 0)).toBe(1)
  })
})

// ---- W6 fix-map (w6-design.md major 9): the L14 lineup picture's pairs never overlap and stay in the 240 box
describe('W6 fix-map: the map\'s lineup picture keeps its ten pairs apart', () => {
  it('each pair (both balls, left to right) clears its neighbours in the row and stays inside the box', () => {
    // from the render's list since D-0055: x and r are shares of the image's width, so 240 of them span it as the box did
    const scene = mapScene('L14', ALL14)
    const atoms = ofKind(scene, 'atom').map((a) => ({ l: (a.x - a.r!) * 240, r: (a.x + a.r!) * 240, y: a.y, pair: a.pair }))
    expect(atoms).toHaveLength(20)
    for (let k = 0; k < 10; k++) expect(atoms[2 * k]!.pair).toBe(atoms[2 * k + 1]!.pair)
    const pairs = Array.from({ length: 10 }, (_, k) => ({ l: Math.min(atoms[2 * k]!.l, atoms[2 * k + 1]!.l), r: Math.max(atoms[2 * k]!.r, atoms[2 * k + 1]!.r), y: atoms[2 * k]!.y }))
    for (const p of pairs) expect(p.l >= 0 && p.r <= 240, `${p.l} to ${p.r}`).toBe(true)
    let beside = 0
    for (let k = 1; k < 10; k++) if (Math.abs(pairs[k]!.y - pairs[k - 1]!.y) < 0.03) {
      beside++
      expect(pairs[k]!.l - pairs[k - 1]!.r, `pair ${k}`).toBeGreaterThanOrEqual(8)
    }
    // five rows of two, so the row rule has five gaps to read
    expect(beside).toBe(5)
  })
})
