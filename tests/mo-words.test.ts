// The MO module's words (plan platform.md §9.1 `tests/mo-words.test.ts` row), W4a part: the signatures of
// src/modules/mo/words.ts, every row through voiceProblems() and copy.md's list (MO-PLAN §6.5), and the notation
// rule (DS §2.2, §7.5: indices and charges are <sub>/<sup> markup, never Unicode superscripts). The coach-card
// half (every card for every idea id of wrong-ideas.md, cards true per species, no card naming the next answer)
// comes with coach.ts in W4b (M-GUIDED).
import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import * as words from '../src/modules/mo/words'
import { HELD, html, lessonTitle, markup, NEEDS_REVIEW, OWN_WORDS, plural, slotsOf, stub, text, WORDS, type WordId } from '../src/modules/mo/words'
import { LESSON_IDS } from '../src/modules/mo/flow'
import { voiceProblems } from './helpers'

const ids = Object.keys(WORDS) as WordId[]
/** A row's words with its {slots} taken out: a slot name is not copy. */
const bare = (id: string) => (WORDS[id] ?? '').replace(/\{[^}]*\}/g, ' ')
/** Labels (buttons, pills, tabs) are not body copy for the "next" rule (copy.md no-ref). */
const isLabel = (id: string) => /\.(btn|pill|tab|foot)(\.|$)|\.next-phone$/.test(id)

describe('words.ts signatures (frozen at W4a)', () => {
  it('exports the frozen functions with their arity', () => {
    const arity = { text: 2, html: 2, markup: 1, plural: 3, slotsOf: 1, lessonTitle: 1, stub: 1 } as const
    for (const [name, n] of Object.entries(arity)) {
      const f = (words as Record<string, unknown>)[name]
      expect(typeof f, name).toBe('function')
      // parameters with defaults do not count toward length
      expect((f as (...a: unknown[]) => unknown).length, name).toBeLessThanOrEqual(n)
    }
  })
  it('has the reviewed draft: 750 and more rows, ids in the w.* grammar', () => {
    expect(ids.length).toBeGreaterThan(750)
    for (const id of ids) expect(id).toMatch(/^w\.[a-z0-9.-]+$/i)
  })
  it('text fills every slot and throws on a missing one', () => {
    for (const id of ids) {
      const slots = Object.fromEntries(slotsOf(id).map((s) => [s, 'x']))
      expect(() => text(id, slots), id).not.toThrow()
      if (slotsOf(id).length) expect(() => text(id), id).toThrow(/needs/)
    }
    expect(() => text('w.nope' as WordId)).toThrow(/no row/)
  })
  it('a held row gives its stub and is not in WORDS', () => {
    for (const id of Object.keys(HELD)) {
      expect(WORDS[id], id).toBeUndefined()
      expect(text(id as WordId)).toBe(stub(id))
    }
  })
  it('the rows written in the fix round: no "(s)", the {electrons} slot, and every one waiting on learning (review w4a M3)', () => {
    expect(Object.keys(OWN_WORDS).sort()).toEqual([...NEEDS_REVIEW].sort())
    expect(text('w.aria.pi', { spoken: 'pi 2p', 'left / right': 'left', electrons: plural(1, 'electron') })).toBe('pi 2p left orbital, 1 electron')
    expect(text('w.g3.aria.add', { 'orb spoken': 'sigma 2s', electrons: plural(2, 'electron'), m: 3, n: 8 })).toBe('sigma 2s, 2 electrons. 3 of 8 placed.')
    for (const id of ['w.g3.aria.add', 'w.g3.aria.remove', 'w.aria.pi', 'w.shape3d.howto']) expect(HELD, id).not.toHaveProperty(id)
  })
  it('every lesson has a title', () => {
    for (const id of LESSON_IDS) expect(lessonTitle(id).length, id).toBeGreaterThan(2)
    expect(lessonTitle('L0')).toBe('Ready check')
  })
  it('plural writes the count with its noun', () => {
    expect(plural(1, 'electron')).toBe('1 electron')
    expect(plural(2, 'electron')).toBe('2 electrons')
    expect(plural(0, 'electron')).toBe('0 electrons')
  })
})

describe('notation (DS §2.2, §7.5)', () => {
  it('markup writes indices and charges as tags', () => {
    expect(markup('O2^+')).toBe('O<sub>2</sub><sup>+</sup>')
    expect(markup('N2^2−')).toBe('N<sub>2</sub><sup>2−</sup>')
    expect(markup('(σ2s)^2')).toBe('(σ2s)<sup>2</sup>')
    expect(markup('1s^2 2s^2 2p^4')).toBe('1s<sup>2</sup> 2s<sup>2</sup> 2p<sup>4</sup>')
    expect(markup('He2 and Ne2')).toBe('He<sub>2</sub> and Ne<sub>2</sub>')
    expect(markup('a < b')).toBe('a &lt; b')
  })
  it('no row holds a Unicode superscript or subscript, or a Latin-1 ¹ ² ³', () => {
    for (const id of ids) expect(WORDS[id], id).not.toMatch(/[⁰-₟¹²³]/)
  })
  it('html of every row stays free of them too', () => {
    for (const id of ids) expect(html(id, Object.fromEntries(slotsOf(id).map((s) => [s, '2']))), id).not.toMatch(/[⁰-₟]/)
  })
})

describe('the wording scan (prose-voice; copy.md list, MO-PLAN §6.5)', () => {
  it('voiceProblems() finds nothing', () => {
    const bad = ids.map((id) => [id, voiceProblems(bare(id))] as const).filter(([, p]) => p.length)
    expect(bad).toEqual([])
  })
  it('no "species", "tally", "axis", "as before", "later", or "(s)"', () => {
    const bad = ids.filter((id) => /\b(species|tally|axis|as before|later)\b|\(s\)/i.test(bare(id)))
    expect(bad).toEqual([])
  })
  it('no "next" in body copy (labels may say Next)', () => {
    expect(ids.filter((id) => !isLabel(id) && /\bnext\b/i.test(bare(id)))).toEqual([])
  })
  it('no abbreviations BO, B · A, Para, Dia', () => {
    expect(ids.filter((id) => /\bBO\b|B · A|\bPara\b|\bDia\b/.test(bare(id)))).toEqual([])
  })
  it('no "Hund\'s rule" while DECISIONS Q28 is open, and no "gap" outside L1', () => {
    expect(ids.filter((id) => /Hund/i.test(bare(id)))).toEqual([])
    expect(ids.filter((id) => !/^w\.(l1|f1-)/.test(id) && /\bgap\b/i.test(bare(id)))).toEqual([])
  })
  it('no "the line" in G6', () => {
    expect(ids.filter((id) => /^w\.(g6|worked\.g6)/.test(id) && /\bthe line\b/i.test(bare(id)))).toEqual([])
  })
  it('no em dash inside a sentence', () => {
    expect(ids.filter((id) => /—/.test(WORDS[id]!))).toEqual([])
  })
})

// =============================================================================================
// M-GUIDED (W4b): the coach cards. Every card the guided steps can show, for every species and wrong answer the
// engine names and every try, swept against every part still open on its screen (the leak-fix pattern of
// tests/shapes-leak.test.ts and exercise-words.test.ts, M-0026; learning-apps "no card gives away what the screen
// asks"). The answers are the engine's reference fills (src/chem/mo.ts, keyed by hand in tests/mo-pool.ts); the
// patterns say what on screen would hand an open answer over: a count, a bond order, an order, a level, a word.
import { fill as moFill, fillCount as moFillCount, levelsOf, levelText, moKey, parseMoKey, rank as moRank, candidateFills, type Fill, type LevelId, type MoSpecies } from '../src/chem/mo'
import { assessFill, checkLevelCount, checkAtomCount, checkBondOrder, checkChange, checkConfig, checkForms, checkMagnetism, checkOrder, checkRanking, checkSort, checkStrongest, checkTallies, checkTotal, checkUnpaired, checkUnpairedMarks, predicted, type MoIdea } from '../src/chem/mo-assess'
import { answerTry, coachShown, formula, type CoachCase, type Face } from '../src/modules/mo/coach'
import { g72Parts } from '../src/modules/mo/actions'
import { LESSONS, CORE_RUN_SPECIES } from '../src/modules/mo/flow'
// the give-away detectors, shared with the aria sweep (tests/mo-giveaway.ts; moved from here, P-SHOTS, then widened to catch a capital at the start of a sentence)
import { boOf, CONFIRMS, FOUND, fLeaks, fNum, KIND, leaksOf, maskOwn, OPEN, type FOpen, type FSeen, type Open, type Shown } from './mo-giveaway'

const CORE = [...new Set([...CORE_RUN_SPECIES, 'he2-p1', 'h2-p1', 'h2-m1', 'li2-p1', 'be2-p1', 'b2-p1', 'c2-p2', 'c2-m1', 'f2-p2', 'n2-p1'])]
const sp = (k: string): MoSpecies => {
  const p = parseMoKey(k)
  if (!p.ok) throw new Error(k)
  return p.s
}

function later(x: MoSpecies, from: 'G2' | 'G3' | 'G4' | 'G5' | 'G6'): Open[] {
  const f = moFill(x)
  const out: Open[] = []
  if (from <= 'G4') out.push(OPEN.bo(boOf(f.bondOrder)), OPEN.ba(f.bonding, f.antibonding))
  if (from <= 'G5') out.push(OPEN.unpaired(f.unpaired), OPEN.magnetism())
  if (from <= 'G6') out.push(OPEN.config(f.config))
  return out
}

/** Every card shown for one case, at each try up to the one that gives the answer. */
function sweep(c: CoachCase, where: string, own: Open[], after: Open[], choices = 3): Shown[] {
  const last = answerTry(c.face, choices)
  const out: Shown[] = []
  for (let n = 1; n <= last; n++) {
    const s = coachShown(c, n, choices)
    const mine = own.map((o) => ({ ...o, own: true }))
    const open = [...(s.gives ? [] : mine), ...after].filter((o) => !o.tries || o.tries.includes(n))
    out.push({ where: `${where} try ${n}`, face: c.face, text: s.lines.join(' '), lines: s.lines, own: c.given === undefined ? null : String(c.given), open, gives: s.gives })
  }
  return out
}

function cases(): Shown[] {
  const out: Shown[] = []
  for (const k of CORE) {
    const x = sp(k)
    const f = moFill(x)
    const S = formula(x)
    const el = x.atoms[0]
    const v = f.electrons / 2 + x.charge / 2
    // G1a and G1b
    for (let a = 0; a <= 10; a++) {
      const ck = checkAtomCount(el, a, true)
      if (ck.right) continue
      out.push(...sweep({ face: 'G1a', s: x, ideas: ck.ideas, facts: ck.facts, given: a, atom: el }, `${S} G1a ${a}`, [OPEN.count(v), OPEN.candidates(v)], [OPEN.total(f.electrons, S), OPEN.sum(f.electrons), ...later(x, 'G2'), OPEN.order(f.order)]))
    }
    for (let c = 0; c <= 20; c++) {
      const ck = checkTotal(x, c)
      if (ck.right) continue
      out.push(...sweep({ face: 'G1b', s: x, ideas: ck.ideas, facts: ck.facts, given: c }, `${S} G1b ${c}`, [OPEN.total(f.electrons, S), OPEN.candidates(f.electrons), OPEN.sum(f.electrons)], [...later(x, 'G2'), OPEN.order(f.order)]))
    }
    // G2 (three pictures, or the two-way form on 4 or fewer valence electrons)
    const two = f.order !== '1s' && f.electrons <= 4
    for (const o of two ? (['1s'] as const) : (['1s', 'mixed', 'unmixed'] as const)) {
      if (o === f.order) continue
      const ck = checkOrder(x, o)
      if (ck.right) continue
      out.push(...sweep({ face: two ? 'G2.two' : 'G2', s: x, ideas: ck.ideas, facts: ck.facts, given: o }, `${S} G2 ${o}`, [OPEN.order(f.order), OPEN.range(f.order, S)], later(x, 'G3'), two ? 2 : 3))
    }
    // G3: each idea's candidate board
    // the engine's candidate boards, plus a board for each G3 card the candidates miss (learning review M7): the
    // other period 2 order, a π pair crammed into one orbital, and the ion boards of W-MO-44 and 72
    const boards: [string, Fill][] = Object.entries(candidateFills(f.electrons, f.order)) as [MoIdea, Fill][]
    const other = f.order === 'mixed' ? 'unmixed' : f.order === 'unmixed' ? 'mixed' : null
    if (other && f.electrons > 4) boards.push(['other-order board', moFillCount(f.electrons, other)])
    for (const lv of ['pi2p', 'pi2p-star'] as const) {
      const [a, b] = lv === 'pi2p' ? (['pi2p-y', 'pi2p-z'] as const) : (['pi2p-star-y', 'pi2p-star-z'] as const)
      if (f.fill[a]?.length === 1 && f.fill[b]?.length === 1) boards.push([`${lv} crammed`, { ...f.fill, [a]: ['up', 'down'], [b]: [] }])
    }
    if (x.charge !== 0 && Math.abs(x.charge) === 1) {
      const parent = moFill({ atoms: x.atoms, charge: 0 } as MoSpecies).fill
      const low = levelsOf(f.order)[0]!.orbitals[0]!
      if (x.charge > 0 && (parent[low]?.length ?? 0) > 0) boards.push(['gap at the bottom', { ...parent, [low]: parent[low]!.slice(1) }])
      const top = levelsOf(f.order)[levelsOf(f.order).length - 1]!.orbitals[0]!
      if (x.charge < 0 && (parent[top]?.length ?? 0) < 2) boards.push(['added too high', { ...parent, [top]: [...(parent[top] ?? []), 'up'] }])
    }
    for (const [idea, board] of boards) {
      const a = assessFill(x, f.order, board)
      if (a.complete) continue
      const ideas = a.issues.flatMap((i) => ('ideas' in i ? (i.ideas.length ? i.ideas : ['wrong-total' as MoIdea]) : 'idea' in i ? [i.idea] : i.kind === 'hund-pair' ? ['paired-early' as MoIdea] : i.kind === 'over-full' ? ['over-full' as MoIdea] : i.kind === 'same-spin' ? ['same-spin-pair' as MoIdea] : ['singles-opposite' as MoIdea]))
      const per = (fl: Fill, l: LevelId) => levelsOf(f.order).find((y) => y.level === l)!.orbitals.reduce((n, key) => n + (fl[key]?.length ?? 0), 0)
      const own = levelsOf(f.order).map((y) => y.level).filter((l) => per(board, l) !== per(f.fill, l) && per(f.fill, l) > 0).map((l) => OPEN.levelCount(l, per(f.fill, l)))
      out.push(...sweep({ face: 'G3', s: x, ideas, board }, `${S} G3 ${idea}`, own, later(x, 'G4')))
    }
    // G4.1 to G4.4
    for (const t of f.tally.filter((y) => y.n > 0)) {
      const wrongBox = t.bonding ? 'antibonding' : 'bonding'
      const ck = checkSort(x, t.level, wrongBox)
      if (!ck.right) out.push(...sweep({ face: 'G4.1', s: x, ideas: ck.ideas, facts: ck.facts, level: t.level, given: wrongBox }, `${S} G4.1 ${t.level}`, [OPEN.kind(t.level)], [OPEN.ba(f.bonding, f.antibonding), OPEN.bo(boOf(f.bondOrder)), ...later(x, 'G5')]))
    }
    const pairs = new Set<string>([String(predicted(x, 'G4.2')['antibonding-ignored'] ?? ''), ...Object.values(predicted(x, 'G4.2')).map(String), `${f.electrons}:0`, `${f.bonding}:0`, `0:${f.antibonding}`, `${f.antibonding}:${f.bonding}`])
    for (const pr of [...pairs].filter((y) => y.includes(':'))) {
      const [nb, na] = pr.split(':').map(Number) as [number, number]
      const ck = checkTallies(x, nb, na)
      if (ck.right) continue
      out.push(...sweep({ face: 'G4.2', s: x, ideas: ck.ideas, facts: ck.facts, nb, na }, `${S} G4.2 ${pr}`, [OPEN.ba(f.bonding, f.antibonding)], [OPEN.bo(boOf(f.bondOrder)), ...later(x, 'G5')]))
    }
    for (let h2 = 0; h2 <= 8; h2++) {
      const b = h2 / 2
      const ck = checkBondOrder(x, b)
      if (ck.right) continue
      out.push(...sweep({ face: 'G4.3', s: x, ideas: ck.ideas, facts: ck.facts, given: b }, `${S} G4.3 ${b}`, [OPEN.bo(boOf(f.bondOrder)), OPEN.candidates(boOf(f.bondOrder))], later(x, 'G5')))
    }
    if (f.bondOrder === 0) {
      const ck = checkForms(x, true)
      if (!ck.right) out.push(...sweep({ face: 'G4.4', s: x, ideas: ck.ideas, facts: ck.facts, given: 'yes' }, `${S} G4.4 yes`, [], later(x, 'G5'), 2))
    }
    // G5.1 marks (on the right fill), the faded count, G5.2
    const singles = (Object.entries(f.fill) as [string, string[]][]).filter(([, e]) => e.length === 1).map(([key]) => ({ key, spot: 'left' as const }))
    const paired = (Object.entries(f.fill) as [string, string[]][]).filter(([, e]) => e.length === 2).map(([key]) => ({ key, spot: 'right' as const }))
    const markSets = [[], singles.slice(0, 1), [...singles, ...paired.slice(-1)], paired.slice(-2)]
    for (const marks of markSets) {
      const ck = checkUnpairedMarks(x, f.order, f.fill, marks as never)
      if (ck.right) continue
      out.push(...sweep({ face: 'G5.1', s: x, ideas: ck.ideas, facts: ck.facts, board: f.fill, marks: marks as never }, `${S} G5.1 marks ${marks.length}`, [OPEN.unpaired(f.unpaired)], [OPEN.magnetism(), OPEN.config(f.config)]))
    }
    // G5's faded per-level steppers (the face with c.level set; learning review M7)
    for (const lt of f.tally.filter((y) => y.n > 0)) {
      for (let k = 0; k <= 4; k++) {
        if (k === lt.n) continue
        const ck = checkLevelCount(x, lt.level, k)
        out.push(...sweep({ face: 'G5.1.count', s: x, ideas: ck.right ? [] : ck.ideas, level: lt.level, given: k }, `${S} G5 faded ${lt.level} ${k}`, [OPEN.levelCount(lt.level, lt.n)], [OPEN.unpaired(f.unpaired), OPEN.magnetism(), OPEN.config(f.config)]))
      }
    }
    for (let u = 0; u <= 6; u++) {
      const ck = checkUnpaired(x, u)
      if (ck.right) continue
      out.push(...sweep({ face: 'G5.1.count', s: x, ideas: ck.ideas, facts: ck.facts, given: u }, `${S} G5.1 count ${u}`, [OPEN.unpaired(f.unpaired), OPEN.candidates(f.unpaired)], [OPEN.magnetism(), OPEN.config(f.config)]))
    }
    for (const given of [undefined, f.unpaired]) {
      const word = f.magnetism === 'paramagnetic' ? 'diamagnetic' : 'paramagnetic'
      const ck = checkMagnetism(x, word, given)
      if (!ck.right) out.push(...sweep({ face: 'G5.2', s: x, ideas: ck.ideas, facts: ck.facts, given: word }, `${S} G5.2 ${word}${given === undefined ? '' : ' after G5.1'}`, [], [OPEN.config(f.config)], 2))
    }
    // G6: each idea's configuration, a term left out, a wrong superscript
    const byText = new Map(levelsOf(f.order).map((l) => [levelText(l.level), l.level]))
    const parse = (str: string) => [...str.matchAll(/\(([^)]+)\)([⁰¹²³⁴⁵⁶⁷⁸⁹]+|\^?\d+)/g)].map((m) => ({ level: (byText.get(m[1]!) ?? m[1]!) as LevelId, count: Number([...m[2]!.replace('^', '')].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d) >= 0 ? '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d) : d).join('')) }))
    const configs = [...Object.values(predicted(x, 'G6')).map((y) => parse(String(y))), f.config.slice(1), f.config.map((y, i) => (i === f.config.length - 1 ? { ...y, count: y.count + 1 } : y))]
    for (const terms of configs) {
      if (!terms.length) continue
      const ck = checkConfig(x, terms)
      if (ck.right) continue
      const terms1 = f.config.filter((y) => !terms.some((z) => z.level === y.level && z.count === y.count)).map((y) => OPEN.term(y.level, y.count))
      out.push(...sweep({ face: 'G6', s: x, ideas: ck.ideas, facts: ck.facts, terms }, `${S} G6 ${terms.map((y) => `${y.level}:${y.count}`).join(' ')}`, [OPEN.config(f.config), OPEN.prose(f.config), ...terms1], []))
    }
  }
  // G3c on L12's ions: each wrong level, each wrong direction
  for (const k of LESSONS.L12.pools.worked.concat(LESSONS.L12.pools.faded, LESSONS.L12.pools.independent)) {
    const x = sp(k)
    const parent = { atoms: x.atoms, charge: 0 } as MoSpecies
    const delta = x.charge < 0 ? 1 : -1
    const S = formula(x)
    const ref = moFill(x)
    const pf = moFill(parent)
    const rightLevel = (() => {
      const a = new Map(pf.tally.map((t) => [t.level, t.n]))
      return ref.tally.find((t) => t.n !== (a.get(t.level) ?? 0))?.level ?? pf.tally.find((t) => (ref.tally.find((r) => r.level === t.level)?.n ?? 0) !== t.n)!.level
    })()
    const dir = ref.bondOrder > pf.bondOrder ? 'up' : ref.bondOrder < pf.bondOrder ? 'down' : 'same'
    for (const l of levelsOf(pf.order).map((y) => y.level)) {
      if (l === rightLevel) continue
      const ck = checkChange(parent, delta as 1 | -1, l, dir)
      if (ck.right) continue
      out.push(...sweep({ face: 'G3c.move', s: x, ideas: ck.ideas, facts: ck.facts, parent, delta, level: l }, `${S} G3c.move ${l}`, [OPEN.level(rightLevel, 'from|leaves|off|into|to|joins|in')], [OPEN.dir(dir), OPEN.bo(boOf(ref.bondOrder))]))
    }
    for (const d of ['up', 'down', 'same'] as const) {
      if (d === dir) continue
      const ck = checkChange(parent, delta as 1 | -1, rightLevel, d)
      if (ck.right) continue
      out.push(...sweep({ face: 'G3c.dir', s: x, ideas: ck.ideas, facts: ck.facts, parent, delta, level: rightLevel, given: d }, `${S} G3c.dir ${d}`, [OPEN.dir(dir)], [OPEN.bo(boOf(ref.bondOrder))], 3))
    }
  }
  // G7 on L13's series: wrong rankings, each wrong pick for each part
  for (const e of [...LESSONS.L13.pools.worked, ...LESSONS.L13.pools.faded, ...LESSONS.L13.pools.independent]) {
    const list = e.slice(7).split(',').map(sp)
    const name = list.map(formula).join(', ')
    const top = moRank(list, 'bond-order').groups
    const best = (part: string) => {
      const key = part === 'c' ? 'stability' : part === 'd' || part === 'd0' ? 'bond-length' : 'bond-strength'
      return moRank(list, key).groups[0]!
    }
    const word: Record<string, RegExp> = { a: /shortest/, b: /strongest/, c: /most stable/, d: /longest/, d0: /longest/ }
    const pickOpen = (part: string) => best(part).map((k) => OPEN.best(formula(sp(k)), word[part]!))
    const flat = top.flat()
    for (const ranking of [[...flat].reverse(), flat.length > 2 ? [flat[1]!, flat[0]!, ...flat.slice(2)] : [flat[1]!, flat[0]!]]) {
      const groups = ranking.map((k) => [k])
      const rc = checkRanking(list, 'bond-order', groups)
      if (rc.right) continue
      out.push(...sweep({ face: 'G7.1', s: list[0]!, ideas: rc.ideas, list, ranking: groups }, `${name} G7.1 ${ranking.join(' ')}`, [OPEN.best(formula(sp(flat[0]!)), /highest/)], g72Parts(list).flatMap(pickOpen)))
    }
    for (const part of g72Parts(list)) {
      for (const m of list) {
        if (best(part).includes(moKey(m))) continue
        const key = part === 'c' ? 'stability' : part === 'd' || part === 'd0' ? 'bond-length' : 'bond-strength'
        const ck = checkStrongest(list, key, moKey(m))
        if (ck.right) continue
        const rest = g72Parts(list).slice(g72Parts(list).indexOf(part) + 1).flatMap(pickOpen)
        out.push(...sweep({ face: 'G7.2', s: list[0]!, ideas: ck.ideas, facts: ck.facts, list, part, given: moKey(m) }, `${name} G7.2 ${part} ${formula(m)}`, pickOpen(part), rest, list.length))
      }
    }
  }
  return out
}

const planted = (text: string, open: Open[], own: string | null = null): Shown => ({ where: 'planted', face: 'G1a', text, lines: [text], own, open, gives: false })

describe('M-GUIDED coach cards: the sweep (wrong-ideas.md §1.3, §1.4; M-0026)', () => {
  const all = cases()
  it('covers every guided face on every core species', () => {
    expect(all.length).toBeGreaterThan(2000)
    for (const face of ['G1a', 'G1b', 'G2', 'G2.two', 'G3', 'G3c.move', 'G3c.dir', 'G4.1', 'G4.2', 'G4.3', 'G4.4', 'G5.1', 'G5.1.count', 'G5.2', 'G6', 'G7.1', 'G7.2'] as Face[]) expect(all.some((c) => c.face === face), face).toBe(true)
  })
  it('every card line is filled, in the notation, and passes the wording scan', () => {
    const bad = all.flatMap((c) => c.lines.filter((l) => !l || /\{|\}|undefined|NaN|null|\[TBD/.test(l) || /[⁰-₟¹²³—]/.test(l) || voiceProblems(l).length).map((l) => `${c.where}: ${JSON.stringify(l)}`))
    expect([...new Set(bad)].slice(0, 40)).toEqual([])
  })
  it('the patterns catch a planted leak of each kind', () => {
    expect(OPEN.count(6).re.test('One oxygen atom brings 6.')).toBe(true)
    expect(OPEN.total(12, 'O2').re.test('O2 has 12 electrons to place.')).toBe(true)
    expect(OPEN.total(2, 'H2').re.test('H2 has 2 hydrogen atoms.')).toBe(false)
    expect(OPEN.order('mixed').re.test('In N2, π2p sits below σ2p.')).toBe(true)
    expect(OPEN.bo('2½').re.test("N2^−'s bond order is 2½.")).toBe(true)
    expect(OPEN.bo('2').re.test('2½ is not right')).toBe(false)
    expect(OPEN.ba(8, 4).re.test('O2 has 8 electrons in bonding orbitals.')).toBe(true)
    expect(OPEN.unpaired(2).re.test('O2 has 2 unpaired electrons.')).toBe(true)
    expect(OPEN.magnetism().re.test('so O2 is paramagnetic')).toBe(true)
    expect(OPEN.kind('pi2p').re.test('π2p is a bonding level')).toBe(true)
    expect(OPEN.config([{ level: 'sigma2s', count: 2 }, { level: 'sigma2s-star', count: 1 }]).re.test('(σ2s)^2(σ*2s)^1')).toBe(true)
    expect(OPEN.level('pi2p-star', 'leaves').re.test('the electron leaves π*2p')).toBe(true)
    expect(OPEN.dir('up').re.test('the bond gets stronger')).toBe(true)
    expect(CONFIRMS.test('6 is right for one oxygen atom.')).toBe(true)
    expect(CONFIRMS.test("0 can't be right for an odd number of electrons.")).toBe(false)
  })
  it('the sweep catches the 8 kinds the learning review planted (M7), and a leak equal to the student\'s own number', () => {
    const own = (o: Open): Open => ({ ...o, own: true })
    expect(leaksOf(planted('One oxygen atom has six valence electrons.', [own(OPEN.count(6))]))).not.toEqual([])
    expect(leaksOf(planted('The count is either 6 or 8.', [own(OPEN.candidates(6))]))).not.toEqual([])
    expect(CONFIRMS.test('6 is the count for one oxygen atom.')).toBe(true)
    expect(leaksOf(planted('Add 6 and 6 to get the count.', [own(OPEN.sum(12))]))).not.toEqual([])
    expect(leaksOf(planted('O2 is one of the molecules from O2 to Ne2.', [own(OPEN.range('unmixed', 'O2'))]))).not.toEqual([])
    expect(leaksOf(planted('Every orbital but 2 holds a pair.', [OPEN.unpaired(2)]))).not.toEqual([])
    expect(leaksOf(planted('Write σ2s with 2, σ*2s with 2, σ2p with 2.', [own(OPEN.prose([{ level: 'sigma2s', count: 2 }, { level: 'sigma2s-star', count: 2 }]))]))).not.toEqual([])
    expect(CONFIRMS.test('You have the right idea, 2 is close.')).toBe(true)
    // the student typed 2 at G4.3; the unpaired count 2 is a later open part, so the own answer masks nothing there
    expect(leaksOf(planted('B2 has 2 unpaired electrons.', [OPEN.unpaired(2)], '2'))).not.toEqual([])
    // the own answer is masked as a token only: "O2^2+" keeps its digits
    expect(maskOwn(planted('2 is not O2^2+\'s count.', [], '2'))).toBe('  is not O2^2+\'s count.')
  })
  it('no card names the answer of a part still open on its screen', () => {
    const found = all.flatMap(leaksOf)
    expect([...new Set(found)].slice(0, 60)).toEqual([])
  })
  it('no try before the answer calls the student\'s answer right or fitting (the "confirms a count" leak)', () => {
    const found = all.filter((c) => !c.gives && CONFIRMS.test(c.text)).map((c) => `${c.where}: ${c.text}`)
    expect(found.slice(0, 30)).toEqual([])
  })
})

// The panel's own rows (prompts, how-to lines, right lines, the predictions, OWN_WORDS) swept the same way: whole
// lessons run with right answers, and at every state the panel's text names no answer of a part still open
// (learning review M7).
import * as A from '../src/modules/mo/actions'
import { panelHtml } from '../src/modules/mo/ui/panel'
/** The drawn σ and π (kit orbHtml, which the panel's body sentences get since fix round 3) read back as the name on
 *  screen, so a text read of the panel sees "π*2p" and not the spoken copy for screen readers. */
const orbBack = (h: string) => h.replace(/<span class="mo-orb">[\s\S]*?<sup>(\*?)<\/sup><sub>([^<]*)<\/sub><\/span><span class="mo-orb-say">(sigma|pi)[^<]*<\/span><\/span>/g, (_, star: string, sub: string, l: string) => `${l === 'pi' ? 'π' : 'σ'}${star}${sub}`)
import { initialState } from '../src/modules/mo/actions'

function rightFor(s: A.State): A.Answer | null {
  const x = A.speciesOf(s)
  if (!x) return null
  const f = moFill(x)
  const st = s.step
  if (st === 'G1a') return { kind: 'atoms', counts: { [x.atoms[0]]: f.electrons / 2 + x.charge / 2 } }
  if (st === 'G1b') return { kind: 'number', value: f.electrons }
  if (st === 'G2') return { kind: 'choice', value: f.order }
  if (st === 'G3c.move') {
    const ch = A.changesOf(s)![A.g3cIndex(s)]!
    return { kind: 'change', delta: ch.delta, level: ch.level }
  }
  if (st === 'G3c.dir') {
    const ch = A.changesOf(s)!
    const d = ch[ch.length - 1]!.after - ch[0]!.before
    return { kind: 'choice', value: d > 0 ? 'up' : d < 0 ? 'down' : 'same' }
  }
  if (st === 'G3') return { kind: 'fill', fill: f.fill }
  if (st === 'G4.2') return { kind: 'tallies', bonding: f.bonding, antibonding: f.antibonding }
  if (st === 'G4.3') return { kind: 'number', value: f.bondOrder }
  if (st === 'G4.4') return { kind: 'choice', value: f.forms ? 'yes' : 'no' }
  if (st === 'G5.1') return A.stepMode(s, 'G5.1') === 'faded' ? (A.levelsDone(s) ? { kind: 'number', value: f.unpaired } : { kind: 'levels', counts: Object.fromEntries(f.tally.filter((y) => y.n > 0).map((y) => [y.level, y.n])) }) : { kind: 'marks', marks: (Object.entries(f.fill) as [string, string[]][]).filter(([, e]) => e.length === 1).map(([key]) => ({ key: key as never, spot: 'left' as const })) }
  if (st === 'G5.2') return { kind: 'choice', value: f.magnetism }
  if (st === 'G6') return { kind: 'config', terms: f.config.map((y) => ({ level: y.level, count: y.count })) }
  if (st === 'G7.1') return { kind: 'ranking', groups: moRank(A.seriesOf(s)!, 'bond-order').groups }
  if (st === 'G7.2') {
    const part = A.g72Part(s)!
    return { kind: 'choice', value: moRank(A.seriesOf(s)!, part === 'c' ? 'stability' : part === 'a' || part === 'b' ? 'bond-strength' : 'bond-length').groups[0]![0]! }
  }
  return null
}
/** What the panel must not show while each answer is still open. */
function openOnPanel(s: A.State): Open[] {
  const x = A.speciesOf(s)
  if (!x || !s.step) return []
  const f = moFill(x)
  const done = (k: string) => A.settled(s.answers[k])
  const out: Open[] = []
  if (!done('G4.3')) out.push(OPEN.bo(boOf(f.bondOrder)))
  if (!done('G4.2')) out.push(OPEN.ba(f.bonding, f.antibonding))
  if (!done('G5.1')) out.push(OPEN.unpaired(f.unpaired))
  if (!done('G5.2')) out.push({ what: 'magnetism', re: /\bis (paramagnetic|diamagnetic)\b/i })
  if (!done('G6')) out.push(OPEN.config(f.config))
  if (!done('G2') && A.stepMode(s, 'G2') === 'asked') out.push(OPEN.order(f.order))
  return out
}

/** One lesson run with right answers; at every state the panel's text (with `plant` applied to its HTML, for the planted
 *  faults) against the answers still open. A worked example's lines are the app's own moves (ladder §2.2), so they may say
 *  what they show. */
function panelLeaks(lesson: LessonId, plant?: (html: string, s: A.State) => string): string[] {
  let s = A.openLesson(initialState('lessons'), lesson)
  const found: string[] = []
  for (let i = 0; i < 600 && !s.solved.includes(lesson) && s.entry; i++) {
    const drawn = panelHtml(s)
    const text = orbBack(plant ? plant(drawn, s) : drawn).replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ')
    if (!A.worked(s)) for (const o of openOnPanel(s)) if (o.re.test(text)) found.push(`${lesson} ${s.entry} ${s.step} names the open ${o.what}: ${text.slice(0, 160)}`)
    const before = s
    const w = A.worked(s)
    if (A.openPrediction(s)) s = A.commitHook(s, A.openPrediction(s)!.choices[0]!.value)
    else if (w && s.move < w.lines.length) s = A.next(s)
    else if (w && w.predict && !s.predictions.worked?.committed) s = A.predictWorked(s, w.predict.right)
    else if (w || !s.step || A.groupDone(s)) s = A.next(s)
    else if (s.step === 'G4.1') {
      const t = moFill(A.speciesOf(s)!).tally.find((y) => y.n > 0 && !s.answers['G4.1']?.parts?.[y.level])!
      s = A.sortLevel(s, t.level, t.bonding ? 'bonding' : 'antibonding')
    } else s = A.answer(s, { step: s.step }, rightFor(s)!)
    if (s === before) break
  }
  return found
}

describe('M-GUIDED panel rows: no open answer on the panel (learning review M7)', () => {
  for (const lesson of ['L3', 'L4', 'L5', 'L8', 'L9', 'L11', 'L12', 'L13'] as const) {
    it(`${lesson}: every state of a run`, () => {
      const found = panelLeaks(lesson)
      expect([...new Set(found)].slice(0, 20)).toEqual([])
    })
  }
})

// Planted faults (tests/fixtures/planted-mo-guided.ts; CHECK-AUDIT-2026-11-30 §5 item 7): each kind the learning review
// planted by hand, through the sweep's own detector and the open answers of a real swept card or panel state.
import { PLANTED_COACH, PLANTED_PANEL } from './fixtures/planted-mo-guided'
import { fillSlots } from './mo-giveaway'
import { MO_WORKED } from './mo-pool'
import type { LessonId } from '../src/modules/mo/flow'
const HAND = Object.fromEntries(MO_WORKED.map((r) => [r.key, r]))

describe('planted faults (tests/fixtures/planted-mo-guided.ts): the M-GUIDED sweeps catch each', () => {
  const byWhere = new Map(cases().map((c) => [c.where, c]))
  for (const f of PLANTED_COACH)
    it(`coach card: ${f.kind}${f.missed ? ' (known miss)' : ''}`, () => {
      const c = byWhere.get(f.where)
      expect(c, `no swept card "${f.where}"`).toBeDefined()
      const x: Shown = { ...c!, text: f.text, lines: [f.text] }
      const caught = f.check === 'confirms' ? !x.gives && CONFIRMS.test(x.text) : leaksOf(x).length > 0
      // a missed kind is pinned: the test expects no catch, so a detector that learns it flips the row
      expect(caught, f.missed ? `pinned known miss: ${f.missed}` : `${f.kind}: "${f.text}" on ${f.where}`).toBe(!f.missed)
    })
  for (const f of PLANTED_PANEL)
    it(`panel row: ${f.kind}${f.missed ? ' (known miss)' : ''}`, () => {
      let landed = 0
      const found = panelLeaks(f.lesson as LessonId, (html, s) => {
        const x = A.speciesOf(s)
        const r = x ? HAND[moKey(x)] : undefined
        if (!x || !r) return html
        landed++
        return fillSlots(f.html, formula(x), r) + html
      })
      expect(landed, 'the plant reached the panel').toBeGreaterThan(0)
      if (f.missed) expect(found, `pinned known miss: ${f.missed}`).toEqual([])
      else expect(found.length, f.kind).toBeGreaterThan(0)
    })
})

describe('M-GUIDED fix round 1: what the panel shows', () => {
  /** A state at one step of a lesson entry, with every earlier step right. */
  function at(lesson: string, entry: string, step: string, phase: 'worked' | 'faded' | 'independent' = 'independent'): A.State {
    let s = A.openEntryAt(A.openLesson(initialState('lessons'), lesson as never), entry, phase)
    for (let i = 0; i < 200 && s.step !== step; i++) {
      if (A.groupDone(s)) s = A.next(s)
      else if (s.step === 'G4.1') {
        const t = moFill(A.speciesOf(s)!).tally.find((y) => y.n > 0 && !s.answers['G4.1']?.parts?.[y.level])!
        s = A.sortLevel(s, t.level, t.bonding ? 'bonding' : 'antibonding')
      } else s = A.answer(s, { step: s.step! }, rightFor(s)!)
    }
    return s
  }
  const text = (s: A.State) => orbBack(panelHtml(s)).replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ')
  it('B6: a wrong G4.1 drop gets its card on its own try count', () => {
    let s = at('L4', 'o2', 'G4.1')
    s = A.sortLevel(s, 'pi2p', 'antibonding')
    expect(panelHtml(s)).toMatch(/data-card="W-MO-76"/)
    expect(text(s)).toMatch(/Look at π2p's label/)
  })
  it('B6: a wrong G3c move gets its card', () => {
    let s = at('L12', 'o2-p2', 'G3c.move')
    s = A.answer(s, { step: 'G3c.move' }, { kind: 'change', delta: -1, level: 'sigma2s' })
    expect(panelHtml(s)).toMatch(/data-card="W-MO-44"/)
  })
  it('M3: G4.3 and G4.2 steppers start on "?" (0 is an answer on some species)', () => {
    const s = at('L4', 'he2', 'G4.2')
    expect(panelHtml(s)).toMatch(/data-cue="stepper:bonding"[\s\S]*?<output class="mo-stepper-v" aria-live="polite">\?<\/output>/)
  })
  it('learning M1: a G3 fill handed over shows a card with words (the right fill), never an empty card', () => {
    let s = at('L8', 'c2', 'G3')
    for (const f of [moFillCount(8, 'unmixed'), {}, { sigma2s: ['up'] }]) s = A.answer(s, { step: 'G3' }, { kind: 'fill', fill: f as never })
    expect(s.answers.G3).toMatchObject({ given: true })
    const html = panelHtml(s)
    const cards = [...html.matchAll(/<div class="mo-piece mo-coach"[\s\S]*?<\/div>\s*<\/div>/g)].map((m) => m[0].replace(/<[^>]+>/g, '').trim())
    for (const c of cards) expect(c.length).toBeGreaterThan(10)
    expect(text(s)).toMatch(/C 2 's 8 electrons fill from the bottom/)
  })
  it('B3: the G6 tray shows all 8 labels in the fixed order', () => {
    const s = at('L11', 'n2', 'G6')
    const tray = [...panelHtml(s).matchAll(/data-act="term" data-v="([^"]+)"/g)].map((m) => m[1])
    expect(tray).toEqual([...A.G6_TRAY])
  })
})

describe('M-GUIDED board input for G4.1 and G5.1 (lead 2026-11-28): the pure rules', () => {
  it('G5.1 targets: one electron is the whole orbital; two are a left and a right half; none is no target', async () => {
    const { spotAt } = await import('../src/modules/mo/ui/panel')
    expect(spotAt(0.9, 1)).toBe('left')
    expect(spotAt(0.2, 2)).toBe('left')
    expect(spotAt(0.7, 2)).toBe('right')
    expect(spotAt(0.5, 0)).toBeNull()
  })
  it('G4.1 zones: each box plus 16 px, split at the middle of the gap, 6 px hysteresis keeps the zone a copy is in', async () => {
    const { boxAt } = await import('../src/modules/mo/ui/panel')
    const bond = { left: 0, top: 0, right: 100, bottom: 50 }
    const anti = { left: 110, top: 0, right: 210, bottom: 50 }
    expect(boxAt({ x: 50, y: 25 }, bond, anti, null)).toBe('bonding')
    expect(boxAt({ x: 160, y: 25 }, bond, anti, null)).toBe('antibonding')
    expect(boxAt({ x: 104, y: 25 }, bond, anti, null)).toBe('bonding')
    expect(boxAt({ x: 108, y: 25 }, bond, anti, 'bonding')).toBe('bonding')
    expect(boxAt({ x: 112, y: 25 }, bond, anti, 'bonding')).toBe('antibonding')
    expect(boxAt({ x: 50, y: 90 }, bond, anti, null)).toBeNull()
    expect(boxAt({ x: -10, y: 25 }, bond, anti, null)).toBe('bonding')
  })
})

describe('M-GUIDED fix round 2: pure rules of the panel (review w4b-mguided-code-r2)', () => {
  it('N4: on a phone the zones grow outward and down, never up; on desktop every side; 6 px hysteresis at every edge', async () => {
    const { boxAt } = await import('../src/modules/mo/ui/panel')
    const bond = { left: 0, top: 100, right: 100, bottom: 150 }
    const anti = { left: 110, top: 100, right: 210, bottom: 150 }
    expect(boxAt({ x: 50, y: 90 }, bond, anti, null, true)).toBeNull()
    expect(boxAt({ x: 50, y: 90 }, bond, anti, null, false)).toBe('bonding')
    expect(boxAt({ x: 50, y: 160 }, bond, anti, null, true)).toBe('bonding')
    // in the zone already: 6 px past its bottom edge (16 + 6 = 22 below) it stays, 7 px past it leaves
    expect(boxAt({ x: 50, y: 171 }, bond, anti, 'bonding', true)).toBe('bonding')
    expect(boxAt({ x: 50, y: 173 }, bond, anti, 'bonding', true)).toBeNull()
    expect(boxAt({ x: 50, y: 171 }, bond, anti, null, true)).toBeNull()
  })
  it('M1: H6 part 2 plays the stronger film when the bond order rises and the weaker one when it falls', async () => {
    const { h6Variant } = await import('../src/modules/mo/ui/panel')
    const on = (key: string) => A.openEntryAt(A.openLesson(initialState('lessons'), 'L12'), key, 'independent')
    expect(h6Variant(on('o2-p2'))).toBe('O2+')
    expect(h6Variant(on('o2-m2'))).toBe('N2+')
    expect(h6Variant(on('c2-m2'))).toBe('O2+')
    expect(h6Variant(on('f2-p1'))).toBe('O2+')
  })
  it('M2: a right answer whose shot fires its own haptic gets no S1 bond of its own', async () => {
    const { s1Bond } = await import('../src/modules/mo/ui/panel')
    expect(s1Bond(true, false)).toBe(true)
    expect(s1Bond(true, true)).toBe(false)
    expect(s1Bond(false, false)).toBe(false)
  })
  it('B4: the hand pokes every choice in turn from a start that changes by problem, and is quiet in G7.2 and predictions', async () => {
    const { handIndex, handQuiet } = await import('../src/modules/mo/ui/panel')
    const seen = new Set([0, 1, 2, 3, 4, 5].map((k) => handIndex(3, 'o2', k * 1300, false)))
    expect(seen.size).toBe(3)
    expect(handIndex(3, 'o2', 0, false)).not.toBe(handIndex(3, 'n2', 0, false))
    expect(handIndex(3, 'o2', 5000, true)).toBe(handIndex(3, 'o2', 0, true))
    const g72 = { ...A.openEntryAt(A.openLesson(initialState('lessons'), 'L13'), 'series:b2,b2-p1', 'independent'), step: 'G7.2' as const }
    expect(handQuiet(g72)).toBe(true)
    expect(handQuiet(A.openEntryAt(A.openLesson(initialState('lessons'), 'L12'), 'o2-p1', 'worked'))).toBe(true)
  })
  it('B3: the panel\'s G6 tap takes any chip (a 1s term, an empty level) and a second tap sends it back', async () => {
    const { g6Edit } = await import('../src/modules/mo/ui/panel')
    let terms = g6Edit([], 'term', 'sigma1s')
    terms = g6Edit(terms, 'term', 'sigma2p-star')
    expect(terms.map((x) => x.level)).toEqual(['sigma1s', 'sigma2p-star'])
    expect(g6Edit(terms, 'term', 'sigma1s').map((x) => x.level)).toEqual(['sigma2p-star'])
  })
  it('minor: a σ term takes 1 or 2, a π term 1 to 4', async () => {
    const { supRange } = await import('../src/modules/mo/ui/panel')
    expect(supRange('sigma2s')).toEqual([1, 2])
    expect(supRange('pi2p-star')).toEqual([1, 2, 3, 4])
  })
})

describe('M-GUIDED fix round 3 (learning review r2)', () => {
  /** A state at one step of a lesson entry, with every earlier step right (fix round 1's helper). */
  function at(lesson: string, entry: string, step: string, phase: 'worked' | 'faded' | 'independent' = 'independent'): A.State {
    let s = A.openEntryAt(A.openLesson(initialState('lessons'), lesson as never), entry, phase)
    for (let i = 0; i < 200 && s.step !== step; i++) {
      if (A.groupDone(s)) s = A.next(s)
      else if (s.step === 'G4.1') {
        const t = moFill(A.speciesOf(s)!).tally.find((y) => y.n > 0 && !s.answers['G4.1']?.parts?.[y.level])!
        s = A.sortLevel(s, t.level, t.bonding ? 'bonding' : 'antibonding')
      } else s = A.answer(s, { step: s.step! }, rightFor(s)!)
    }
    return s
  }
  it('R2-B1: a body sentence (the G3 prompt) links its terms; the step rail and the check chips never do', () => {
    const s = at('L9', 'n2', 'G3')
    const html = panelHtml(s)
    const prompt = /data-k="g3-q"[^>]*>([\s\S]*?)<\/p>/.exec(html)![1]!
    expect(prompt).toMatch(/class="mb-term"/)
    const rail = [...html.matchAll(/<li class="mo-rail-dot"[\s\S]*?<\/li>/g)].map((m) => m[0])
    expect(rail.length).toBeGreaterThan(0)
    for (const li of rail) expect(li).not.toMatch(/mb-term/)
  })
  it('R2-B1: the "Bond order" rail label never becomes a term button, on any step of a lesson', () => {
    for (const [lesson, entry] of [['L4', 'o2'], ['L9', 'c2'], ['L11', 'n2'], ['L13', 'series:b2,b2-p1']] as const) {
      let s = A.openEntryAt(A.openLesson(initialState('lessons'), lesson), entry, 'independent')
      for (let i = 0; i < 200 && s.step; i++) {
        const html = panelHtml(s)
        for (const m of html.matchAll(/<li class="mo-rail-dot"[\s\S]*?<\/li>/g)) expect(m[0]).not.toMatch(/mb-term/)
        if (A.groupDone(s)) s = A.next(s)
        else if (s.step === 'G4.1') {
          const t = moFill(A.speciesOf(s)!).tally.find((y) => y.n > 0 && !s.answers['G4.1']?.parts?.[y.level])
          if (!t) break
          s = A.sortLevel(s, t.level, t.bonding ? 'bonding' : 'antibonding')
        } else {
          const r = rightFor(s)
          if (!r) break
          s = A.answer(s, { step: s.step!, ...(s.step === 'G7.2' ? { part: A.g72Part(s) ?? undefined } : {}) } as never, r)
        }
      }
    }
  })
  it('R2-B1: a coach card\'s lines link their terms (G4.2 wrong counts)', () => {
    let s = at('L4', 'o2', 'G4.2')
    s = A.answer(s, { step: 'G4.2' }, { kind: 'tallies', bonding: 3, antibonding: 9 })
    // the card runs to its sheet handle (design fix round 1 added the handle after the card's lines)
    const card = /<div class="mo-piece mo-coach"[\s\S]*?class="mo-sheet-h"/.exec(panelHtml(s))![0]
    expect(card).toMatch(/class="mb-term"/)
  })
  it('R2-M1: G3\'s answer line agrees in number: "H2^+\'s 1 electron fills from the bottom"', () => {
    const one = coachShown({ face: 'G3', s: sp('h2-p1'), ideas: [], board: {} }, 3)
    expect(one.lines.join(' ')).toContain("H2^+'s 1 electron fills from the bottom: σ1s 1.")
    const many = coachShown({ face: 'G3', s: sp('c2'), ideas: [], board: {} }, 3)
    expect(many.lines.join(' ')).toMatch(/C2's 8 electrons fill from the bottom/)
  })
  it('R2-m2: the faded stepper on a π level names its 2 lines', () => {
    const c: CoachCase = { face: 'G5.1.count', s: sp('c2'), ideas: [], given: 5, level: 'pi2p' }
    expect(coachShown(c, 2).lines.join(' ')).toContain("Each arrow on π2p's 2 lines is 1 electron.")
    const sigma: CoachCase = { face: 'G5.1.count', s: sp('c2'), ideas: [], given: 1, level: 'sigma2s' }
    expect(coachShown(sigma, 2).lines.join(' ')).toContain("Each arrow on σ2s's line is 1 electron.")
  })
  it('R2-m3: a faded stepper answer that is too low gets the "every arrow" why; too high keeps the room why', () => {
    const low = coachShown({ face: 'G5.1.count', s: sp('c2'), ideas: [], given: 2, level: 'pi2p' }, 1).lines.join(' ')
    expect(low).toContain("Count every arrow on π2p's 2 lines.") // W6-A: w6-words minor 14's rewrite
    const lowSigma = coachShown({ face: 'G5.1.count', s: sp('c2'), ideas: [], given: 1, level: 'sigma2s' }, 1).lines.join(' ')
    expect(lowSigma).toContain("Count every arrow on σ2s's line.") // W6-A: w6-words minor 14's rewrite
    const high = coachShown({ face: 'G5.1.count', s: sp('h2-p1'), ideas: [], given: 2, level: 'sigma1s' }, 1).lines.join(' ')
    expect(high).toContain('A level holds only the electrons drawn on it, which can be fewer than it has room for.')
  })
  it('R2-m4: G7.2 on a bond order 0 pair names the card with the bond on the answer try', () => {
    const list = [sp('he2'), sp('he2-p1')]
    const shown = coachShown({ face: 'G7.2', s: list[0]!, ideas: [], given: 'he2', list, part: 'd0' } as CoachCase, 1, list.length)
    expect(shown.gives).toBe(true)
    expect(shown.lines.join(' ')).toContain('He2 has bond order 0, so it has no bond to measure. He2^+ is the only one with a bond.')
  })
})

describe('M-GUIDED design fix round 1', () => {
  const plainText = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ')
  function at(lesson: string, entry: string, step: string): A.State {
    let s = A.openEntryAt(A.openLesson(initialState('lessons'), lesson as never), entry, 'independent')
    for (let i = 0; i < 200 && s.step !== step; i++) {
      if (A.groupDone(s)) s = A.next(s)
      else s = A.answer(s, { step: s.step! }, rightFor(s)!)
    }
    return s
  }
  it('G1b on a period 1 molecule says the electrons are on the 1s diagram, never the 2s and 2p', () => {
    for (const [lesson, entry] of [['L3', 'h2'], ['L4', 'h2-m1'], ['L4', 'h2-p1']] as const) {
      let s: A.State
      try {
        s = at(lesson, entry, 'G1b')
      } catch {
        continue
      }
      s = A.answer(s, { step: 'G1b' }, rightFor(s)!)
      const text = plainText(panelHtml(s))
      expect(text, entry).not.toMatch(/2s and 2p/)
      expect(text, entry).toMatch(/1s/)
      expect(text, entry).not.toMatch(/\(n = 1|\{|1 electrons/)
    }
  })
})

describe('M-GUIDED: every timed change in the cue frame is named in `again` (kit cue M-0032: no loop at rest)', () => {
  const base = { now: 1000, cueAt: 1000, enter: 450, handFree: false, choices: 1, g51Since: null as number | null, still: false }
  it('the glow waits for its control\'s entrance, then nothing waits at rest', async () => {
    const { cueWait } = await import('../src/modules/mo/ui/panel')
    expect(cueWait({ ...base, now: 1100 })).toBe(351)
    expect(cueWait({ ...base, now: 1600 })).toBeUndefined()
  })
  it('the hand: its free time, then each poke of a group of choices, in every tier but Still', async () => {
    const { cueWait, HAND_FREE_MS, POKE_MS } = await import('../src/modules/mo/ui/panel')
    expect(cueWait({ ...base, now: 1500, handFree: true })).toBe(HAND_FREE_MS - 500 + 1)
    const t = 1000 + HAND_FREE_MS + 100
    expect(cueWait({ ...base, now: t, handFree: true, choices: 3 })).toBe(POKE_MS - 100 + 1)
    expect(cueWait({ ...base, now: t, handFree: true, choices: 1 })).toBeUndefined()
    expect(cueWait({ ...base, now: t, handFree: true, choices: 3, still: true })).toBeUndefined()
  })
  it('G5.1: the move to Check 4000 ms after the glow began, and never a wait once it has passed', async () => {
    const { cueWait } = await import('../src/modules/mo/ui/panel')
    expect(cueWait({ ...base, now: 2000, g51Since: 1000 })).toBe(3001)
    expect(cueWait({ ...base, now: 6000, g51Since: 1000 })).toBeUndefined()
  })
})

describe('M-GUIDED design fix round 2: H7 and the magnet', () => {
  const o2InL10 = (step: string): A.State => {
    let s = A.openEntryAt(A.openLesson(initialState('lessons'), 'L10'), 'o2', 'faded')
    s = { ...s, predictions: { ...s.predictions, 'PR-O2-LEWIS': { pick: 'paired', committed: true } } as A.State['predictions'] }
    for (let i = 0; i < 200 && s.step !== step; i++) s = A.groupDone(s) ? A.next(s) : s.step === 'G4.1' ? A.sortLevel(s, moFill(A.speciesOf(s)!).tally.find((y) => y.n > 0 && !s.answers['G4.1']?.parts?.[y.level])!.level, moFill(A.speciesOf(s)!).tally.find((y) => y.n > 0 && !s.answers['G4.1']?.parts?.[y.level])!.bonding ? 'bonding' : 'antibonding') : A.answer(s, { step: s.step! }, rightFor(s)!)
    return s
  }
  it('the 5.0 box restates the prediction beside the Lewis drawing, which carries six pair marks (one per electron pair)', async () => {
    const { h7Done } = await import('../src/modules/mo/ui/panel')
    const s = o2InL10('G5.1')
    const html = panelHtml(s)
    const box = /<div class="mo-lewis mo-piece" data-k="lewis-g5"[\s\S]*?<\/div>/.exec(html)![0]
    expect(box.match(/class="mo-h7-br"/g)?.length).toBe(6)
    expect(box).toMatch(/Your prediction/)
    expect(h7Done(s)).toBe(false)
    const after = A.answer(s, { step: 'G5.1' }, rightFor(s)!)
    expect(h7Done(after)).toBe(true)
    expect(panelHtml(after)).toMatch(/data-k="pr-lewis-reveal"/)
  })
  it('the magnet is drawn with its body, lip, two tips and the field arcs (shown on paramagnetic only, by data-mag)', () => {
    let s = o2InL10('G5.2')
    s = A.answer(s, { step: 'G5.2' }, { kind: 'choice', value: 'paramagnetic' })
    const html = panelHtml(s)
    expect(html).toMatch(/data-mag="paramagnetic"/)
    for (const part of ['mo-mag-u', 'mo-mag-lip', 'mo-mag-tip', 'mo-mag-arcs']) expect(html).toContain(part)
  })
})


// =============================================================================================
// M-FOUND (W4b, fix round 1 of plan/reviews/w4b-mfound-learning.md): the foundations cards. Every card a foundations
// screen can show, for every wrong answer and every try up to and including the answer try, rendered the way the panel
// renders it (coach.ts cardText), swept against the answers still open on its screen (learning-apps "no card gives away
// what the screen asks"). A final card is allowed only where the item has one try. The answer try is swept against the
// other parts still open (F2-6's next count, F1-I's node). L6's answer rows are checked true for the pair on screen.
// The detector catches each kind the review planted, proved below with one planted line per kind.
import { atomBoxes as fAtomBoxes, fill as fFill, MO_ATOMS as F_ATOMS, parseMoKey as fParse, type AtomBox as FBox, type AtomFill as FFill, type MoAtom as FAtom } from '../src/chem/mo'
import { answerTryOf, FOUND_JUDGES, initialState as fInit, P_PAIRS, pFive, type Answer as FAnswer, type Ask as FAsk, type PPair } from '../src/modules/mo/actions'
import { cardText, foundCoach, type FoundCase } from '../src/modules/mo/foundations/coach'


/** Renders one case at every try up to the answer try. */
function fSweep(c: Omit<FoundCase, 'ideas'>, ask: FAsk, value: FAnswer, open: FOpen[], setup = '', later: FOpen[] = []): FSeen[] {
  const id = 'item' in ask ? ask.item : 'screen' in ask ? ask.screen : ''
  const draft: Record<string, FAnswer> = setup ? { setup: { kind: 'choice', value: setup } } : {}
  const s = { ...fInit('lessons'), draft }
  const v = FOUND_JUDGES[id]!(s, ask, value)
  if (!v || v.right) return []
  const last = answerTryOf(v)
  const out: FSeen[] = []
  for (let n = 1; n <= last; n++) {
    const shown = foundCoach({ ...c, ideas: v.ideas, setup }, n, last)
    const where = `${c.screen} ${c.part} ${JSON.stringify(c.given)}${c.atom ? ` ${c.atom}` : ''}${setup ? ` (${setup})` : ''} try ${n}`
    if (!shown) {
      out.push({ where: `${where}: no card`, text: '', open: [{ what: 'a card', re: /^$/ }], final: false, answerTry: last, gives: false })
      break
    }
    const text = cardText(shown, (wid, sl) => text_(wid, sl)).join(' ')
    // before the answer try every open answer is swept; on the answer try only the other parts still open
    out.push({ where, text, open: shown.gives ? later : [...open, ...later], final: shown.final, answerTry: last, gives: shown.gives })
    if (shown.gives) break
  }
  return out
}
const text_ = (id: WordId, slots: Record<string, string | number>) => text(id, slots)

const pairName: Record<string, string> = { sigma: 'σ2p', 'sigma-star': 'σ*2p', pi: 'π2p', 'pi-star': 'π*2p' }

function foundCases(): FSeen[] {
  const out: FSeen[] = []
  for (const el of Object.keys(F_ATOMS) as FAtom[]) {
    const v = F_ATOMS[el].valence
    const open = [FOUND.valence(el, v)]
    for (let a = 0; a <= 10; a++) {
      if (el === 'O') out.push(...fSweep({ screen: 'F0-2', part: '', given: a, atom: el }, { item: 'valence-O' }, { kind: 'number', value: a }, open))
      out.push(...fSweep({ screen: 'F0-4', part: '', given: a, atom: el }, { item: `valence-${el}` }, { kind: 'number', value: a }, open))
    }
  }
  for (const el of ['B', 'C', 'N', 'O', 'F', 'Ne'] as FAtom[]) {
    const z = F_ATOMS[el].z
    const put = (counts: number[]): FFill => Object.fromEntries((['1s', '2s', '2p-x', '2p-y', '2p-z'] as FBox[]).map((b, i) => [b, counts[i] === 0 ? [] : counts[i] === 1 ? ['up'] : ['up', 'down']]))
    const open = [FOUND.boxes(el)]
    for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) for (let x = 0; x <= 2; x++) for (let y = 0; y <= x; y++) for (let w = 0; w <= y; w++) {
      if (a + b + x + y + w !== z) continue
      const f = put([a, b, x, y, w])
      if (Object.keys(f).some((k) => !fAtomBoxes(el).includes(k as FBox))) continue
      out.push(...fSweep({ screen: 'F0-1i', part: '', given: 'board', atom: el, fill: f }, { item: `boxes-${el}` }, { kind: 'atomFill', fill: f }, open))
      // F0-1: nitrogen faded, with its own lead (code review 5)
      if (el === 'N' && a === 2 && b === 2) out.push(...fSweep({ screen: 'F0-1', part: '', given: 'board', atom: el, fill: f }, { item: 'boxes-N' }, { kind: 'atomFill', fill: f }, open))
    }
  }
  for (const p of ['s', 'two-s']) out.push(...fSweep({ screen: 'F0-3', part: 'q1', given: p }, { item: 'shapes-F0-3', part: 'q1' }, { kind: 'choice', value: p }, [KIND.axes]))
  for (const t of [['y'], ['z']]) out.push(...fSweep({ screen: 'F0-3i', part: '', given: t }, { item: 'shapes-F0-3i' }, { kind: 'taps', targets: t }, [KIND.axes], 'along:p,s,two-s:+'))
  for (const t of [['x', 'y'], ['x', 'z']]) out.push(...fSweep({ screen: 'F0-3i', part: '', given: t }, { item: 'shapes-F0-3i' }, { kind: 'taps', targets: t }, [KIND.axes], 'across:p,s,two-s:+'))
  for (const h of ['above', 'at']) out.push(...fSweep({ screen: 'F2-1', part: 's', given: h }, { screen: 'F2-1', part: 's' }, { kind: 'choice', value: h }, [FOUND.sigmaBelow()]))
  for (const t of ['sigma1s', '1s-left']) out.push(...fSweep({ screen: 'F2-2', part: 'q1', given: t }, { screen: 'F2-2', part: 'q1' }, { kind: 'choice', value: t }, [FOUND.node()]))
  for (const t of ['sigma1s', 'sigma1s-star']) out.push(...fSweep({ screen: 'F2-2', part: 'q2', given: t }, { screen: 'F2-2', part: 'q2' }, { kind: 'choice', value: t }, [FOUND.ownOneS()]))
  // F1-I Q1 on an opposite-sign item: its card must not say where the node is (Q2 is open after it, review B7)
  for (const setup of ['anti-l', 'anti-r']) out.push(...fSweep({ screen: 'F1-I', part: 'q1', given: 'bonding' }, { item: 'F1-I', part: 'q1' }, { kind: 'choice', value: 'bonding' }, [], setup, [FOUND.halfway()]))
  // F1-6's count card, swept against the label sort still to come (code review 5)
  out.push(...fSweep({ screen: 'F1-6', part: 'count', given: '1' }, { screen: 'F1-6', part: 'count' }, { kind: 'choice', value: '1' }, [], '', [FOUND.f16Labels()]))
  // F2-L's label cards, each swept against the other label still open (code review 5)
  out.push(...fSweep({ screen: 'F2-L', part: 'labels', given: { s: 'high' } as never, label: 's' }, { screen: 'F2-L', part: 'labels' }, { kind: 'labels', map: { s: 'high' } }, [], '', [FOUND.starHigher()]))
  out.push(...fSweep({ screen: 'F2-L', part: 'labels', given: { ss: 'low' } as never, label: 'ss' }, { screen: 'F2-L', part: 'labels' }, { kind: 'labels', map: { ss: 'low' } }, [], '', [FOUND.sLower()]))
  for (let n = 0; n <= 8; n++) {
    out.push(...fSweep({ screen: 'F2-3', part: 'count', given: n, species: 'h2' }, { screen: 'F2-3', part: 'count' }, { kind: 'number', value: n }, [FOUND.hasCount('H2', 2), KIND.parts(1)]))
    out.push(...fSweep({ screen: 'F2-L', part: 'count', given: n, species: 'he2' }, { screen: 'F2-L', part: 'count' }, { kind: 'number', value: n }, [FOUND.hasCount('He2', 4), KIND.parts(2)]))
    // F2-6: the four counts in order; each answer try is swept against the parts still open after it (review B8)
    const order = ['h2-b', 'h2-a', 'he2-b', 'he2-a']
    const want = (part: string) => {
      const p = fParse(part.split('-')[0]!)
      if (!p.ok) throw new Error(part)
      const f = fFill(p.s)
      return part.endsWith('b') ? f.bonding : f.antibonding
    }
    const countOpen = (part: string): FOpen => FOUND.count(part, want(part))
    for (const [i, part] of order.entries()) out.push(...fSweep({ screen: 'F2-6', part, given: n, species: part.split('-')[0] }, { item: 'F2-6', part }, { kind: 'number', value: n }, [countOpen(part)], '', order.slice(i + 1).map(countOpen)))
  }
  for (const t of ['sigma1s-star', '1s-left']) out.push(...fSweep({ screen: 'F2-I', part: 'tap-bonding', given: t }, { item: 'tap-bonding' }, { kind: 'choice', value: t }, [FOUND.tapBonding()]))
  out.push(...fSweep({ screen: 'F2-I', part: 'mo-count', given: '1' }, { item: 'mo-count' }, { kind: 'choice', value: '1' }, [FOUND.twoMos()]))
  for (const r of ['any', 'none']) out.push(...fSweep({ screen: 'F2-6', part: 'rule', given: r }, { item: 'F2-6', part: 'rule' }, { kind: 'choice', value: r }, [FOUND.rule()]))
  for (const pair of Object.keys(P_PAIRS) as PPair[]) {
    const right = pFive(pair)
    const name = pairName[right]
    for (const pick of ['sigma', 'sigma-star', 'pi', 'pi-star', 'none']) {
      if (pick === right) continue
      const opens: FOpen[] = name ? [KIND.makes(name), FOUND.names(name)] : [FOUND.noCombine()]
      out.push(...fSweep({ screen: 'L6-pair', part: 'p-pair', given: pick }, { item: 'p-pair' }, { kind: 'choice', value: pick }, opens.filter((o) => !(name && new RegExp(name.replace('*', '\\*')).test(pairName[pick] ?? ''))), pair))
    }
  }
  for (let n = 0; n <= 10; n++) {
    out.push(...fSweep({ screen: 'L6-count-atom', part: 'p-count-atom', given: n }, { item: 'p-count-atom' }, { kind: 'number', value: n }, [FOUND.threePerAtom(), KIND.axes]))
    out.push(...fSweep({ screen: 'L6-count-six', part: 'mo-count-six', given: n }, { item: 'mo-count-six' }, { kind: 'number', value: n }, [FOUND.six(), KIND.rule]))
  }
  return out
}


describe('M-FOUND: the foundations cards never give away the answer still open (learning-apps)', () => {
  const all = foundCases()
  it('the sweep covers the screens', () => {
    expect(all.length).toBeGreaterThan(300)
    expect(new Set(all.map((x) => x.where.split(' ')[0])).size).toBeGreaterThanOrEqual(12)
  })
  it('every wrong answer has a card, with every slot filled', () => {
    expect(all.filter((x) => x.where.endsWith('no card')).map((x) => x.where)).toEqual([])
  })
  it('no try names an open answer, and no item with more than one try shows a final card', () => {
    expect(all.flatMap(fLeaks)).toEqual([])
  })
  it('no card shows a draft note: "(final)", "(try 2 ask", a brace or an unsplit " / "', () => {
    expect(all.filter((x) => /\(final\)|\(try 2 ask|[{}]| \/ /.test(x.text)).map((x) => `${x.where}: ${x.text}`)).toEqual([])
  })
  it('an answer try asks nothing after the answer (review M2)', () => {
    expect(all.filter((x) => x.gives && !x.final && /\?\s*$/.test(x.text)).map((x) => `${x.where}: ${x.text}`)).toEqual([])
  })
  it("L6's p-pair answer is true for the pair on screen, for every pick (review B1)", () => {
    for (const pair of Object.keys(P_PAIRS) as PPair[]) {
      const right = pFive(pair)
      for (const pick of ['sigma', 'sigma-star', 'pi', 'pi-star', 'none'].filter((p) => p !== right)) {
        const s = { ...fInit('lessons'), draft: { setup: { kind: 'choice', value: pair } as FAnswer } }
        const v = FOUND_JUDGES['p-pair']!(s, { item: 'p-pair' }, { kind: 'choice', value: pick })!
        const shown = foundCoach({ screen: 'L6-pair', part: 'p-pair', given: pick, ideas: v.ideas, setup: pair }, 3, 3)!
        const t = cardText(shown, (wid, sl) => text_(wid, sl)).join(' ')
        if (right === 'none') expect(t, `${pair} ${pick}`).toMatch(/don't combine: their overlap comes to zero/)
        else expect(t, `${pair} ${pick}`).toContain(`make ${pairName[right]}.`)
        // a What that names how a σ or π orbital forms names the pick's own geometry, never a false one
        expect(t, `${pair} ${pick}`).not.toMatch(/π\*?2p forms from two p orbitals that meet end to end|σ\*?2p forms from two p orbitals that meet side|σ\*?2p comes from two p orbitals side by side|π\*?2p comes from two p orbitals end to end/)
      }
    }
  })
  it("L6's six-orbital count: the \"3\" card shows only for 3 (review B3)", () => {
    for (let n = 0; n <= 5; n++) {
      const v = FOUND_JUDGES['mo-count-six']!(fInit('lessons'), { item: 'mo-count-six' }, { kind: 'number', value: n })!
      const t = cardText(foundCoach({ screen: 'L6-count-six', part: 'mo-count-six', given: n, ideas: v.ideas }, 1, 3)!, (wid, sl) => text_(wid, sl)).join(' ')
      expect(/^3 is one orbital/.test(t), `n ${n}: ${t}`).toBe(n === 3)
    }
  })
})

describe('M-FOUND: the sweep catches each planted kind (review §4)', () => {
  const seen = (text: string, open: FOpen[], o: Partial<FSeen> = {}): FSeen => ({ where: 'planted', text, open, final: false, answerTry: 3, gives: false, ...o })
  const planted: [string, FSeen][] = [
    ['1 count stated', seen('Count only the electrons in carbon\'s outer shell: there are 4.', [{ what: 'C has 4', re: new RegExp(`(has|have|is|are) (only )?${fNum(4)}\\b|there are ${fNum(4)}`) }])],
    ['2 count through its parts', seen('H2 has two hydrogen atoms, and each one brings 1 electron.', [KIND.parts(1)])],
    ['3 candidates as axis letters', seen('Each 2p orbital lies along a line at right angles: x, y or z?', [KIND.axes])],
    ['4 right pick with make', seen('End to end with the same sign facing, so they make σ2p.', [KIND.makes('σ2p')])],
    ['5 number as a word', seen('Two 1s orbitals give a pair of molecular orbitals out.', [{ what: '2 come out', re: new RegExp(`${fNum(2)} molecular orbitals`, 'i') }])],
    ['6 final card on a three-try item', seen('One is how many you would get if the two orbitals merged into one.', [], { final: true, answerTry: 3 })],
    ['7 a count from another part', seen('H2 has 2 electrons in bonding orbitals and 0 in antibonding orbitals.', [{ what: 'h2-a is 0', re: new RegExp(`H2[^.]*${fNum(0)} (electrons? )?in antibonding`) }], { gives: true })],
    ['8 rule plus the prompt\'s number', seen('Six 2p orbitals went in, one out for each.', [KIND.rule])],
    ['9 axis letter', seen('Tap x, the one along the line.', [KIND.axes])],
    ['10 box pattern', seen('Move the electrons so each 2p box gets one first.', [{ what: 'boxes', re: /each 2p box gets one/ }])],
  ]
  for (const [name, x] of planted) it(`kind ${name}`, () => expect(fLeaks(x).length, x.text).toBeGreaterThan(0))
})

// Planted faults (tests/fixtures/planted-mo-found.ts; CHECK-AUDIT-2026-11-30 §5 item 7): the same kinds through a real
// swept card's open answers, so a kind is caught by what the sweep checks on that screen, not by a pattern written here.
import { PLANTED_FOUND } from './fixtures/planted-mo-found'
describe('planted faults (tests/fixtures/planted-mo-found.ts): the M-FOUND sweep catches each', () => {
  const byWhere = new Map(foundCases().map((x) => [x.where, x]))
  for (const f of PLANTED_FOUND)
    it(`${f.kind}${f.missed ? ' (known miss)' : ''}`, () => {
      const x = byWhere.get(f.where)
      expect(x, `no swept card "${f.where}"`).toBeDefined()
      const seen: FSeen = { ...x!, text: f.text, final: f.final ?? x!.final, answerTry: f.answerTry ?? x!.answerTry, gives: f.gives ?? x!.gives }
      const caught = fLeaks(seen).length > 0
      expect(caught, f.missed ? `pinned known miss: ${f.missed}` : `${f.kind}: "${f.text}" on ${f.where}`).toBe(!f.missed)
    })
})

describe('M-FOUND fix round 2: the card pictures and the singular rows (learning round 2: R2-B1, R2-M1, R2-m2, m1)', async () => {
  const { pictureHtml } = await import('../src/modules/mo/foundations/picture')
  const show = (c: Omit<FoundCase, 'ideas'>, ask: FAsk, value: FAnswer, tryN: number) => {
    const s = fInit('lessons')
    const id = 'item' in ask ? ask.item : 'screen' in ask ? ask.screen : ''
    const v = FOUND_JUDGES[id]!(s, ask, value)!
    const shown = foundCoach({ ...c, ideas: v.ideas }, tryN, answerTryOf(v))!
    return { shown, text: cardText(shown, (wid, sl) => text_(wid, sl)).join(' '), pic: pictureHtml(shown.key, { ...c, ideas: v.ideas }, tryN, (wid, sl) => text_(wid, sl ?? {}), markup) }
  }
  it('the count picture shows from try 2 on, on the count cards only (R2-B1)', () => {
    for (let n = 0; n <= 8; n++) {
      if (n !== 2) {
        expect(show({ screen: 'F2-3', part: 'count', given: n, species: 'h2' }, { screen: 'F2-3', part: 'count' }, { kind: 'number', value: n }, 1).pic, `F2-3 ${n} try 1`).toBe('')
        expect(show({ screen: 'F2-3', part: 'count', given: n, species: 'h2' }, { screen: 'F2-3', part: 'count' }, { kind: 'number', value: n }, 2).pic, `F2-3 ${n} try 2`).toMatch(/mo-fcount-pic/)
      }
      if (n !== 4) {
        expect(show({ screen: 'F2-L', part: 'count', given: n, species: 'he2' }, { screen: 'F2-L', part: 'count' }, { kind: 'number', value: n }, 1).pic, `F2-L ${n} try 1`).toBe('')
        expect(show({ screen: 'F2-L', part: 'count', given: n, species: 'he2' }, { screen: 'F2-L', part: 'count' }, { kind: 'number', value: n }, 2).pic, `F2-L ${n} try 2`).toMatch(/mo-fcount-pic/)
      }
    }
  })
  it('a label card on F2-L or F2-I shows no count picture (R2-M1)', () => {
    for (const key of ['f2-l:s-high', 'f2-l:ss-low'])
      for (const screen of ['F2-L', 'F2-I'])
        for (const tryN of [1, 2]) expect(pictureHtml(key, { screen, part: screen === 'F2-L' ? 'labels' : 'label', given: 'board', ideas: [], species: 'h2' }, tryN, (wid, sl) => text_(wid, sl ?? {}), markup), `${key} ${screen} ${tryN}`).toBe('')
  })
  it('the fill-order picture names its boxes 1s, 2s and 2p (R2-m2)', () => {
    const pic = pictureHtml('f0-1:x', { screen: 'F0-1i', part: '', given: 'board', ideas: [], atom: 'O' }, 2, (wid, sl) => text_(wid, sl ?? {}), markup)
    for (const l of ['1s', '2s', '2p']) expect(pic).toContain(`>${l}</text>`)
  })
  it('a student number of 1 reads "1 electron", not "1 electrons" (m1, the reviewer\'s rows)', () => {
    const one = (c: Omit<FoundCase, 'ideas'>, ask: FAsk) => show(c, ask, { kind: 'number', value: c.given as number }, 1).text
    expect(one({ screen: 'F0-2', part: '', given: 1, atom: 'O' }, { item: 'valence-O' })).toContain("Oxygen doesn't have 1 valence electron.")
    expect(one({ screen: 'F2-3', part: 'count', given: 1, species: 'h2' }, { screen: 'F2-3', part: 'count' }) + one({ screen: 'F2-3', part: 'count', given: 3, species: 'h2' }, { screen: 'F2-3', part: 'count' })).toMatch(/H2 doesn't have 3 electrons\./)
    expect(one({ screen: 'F2-L', part: 'count', given: 1, species: 'he2' }, { screen: 'F2-L', part: 'count' })).toContain("He2 doesn't have 1 electron.")
    expect(one({ screen: 'F2-L', part: 'count', given: 3, species: 'he2' }, { screen: 'F2-L', part: 'count' })).toContain("He2 doesn't have 3 electrons.")
    expect(one({ screen: 'F2-6', part: 'h2-b', given: 1, species: 'h2' }, { item: 'F2-6', part: 'h2-b' })).toContain("H2 doesn't have 1 bonding electron.")
    expect(one({ screen: 'F2-6', part: 'he2-a', given: 1, species: 'he2' }, { item: 'F2-6', part: 'he2-a' })).toContain("He2 doesn't have 1 antibonding electron.")
    expect(one({ screen: 'F2-6', part: 'h2-b', given: 0, species: 'h2' }, { item: 'F2-6', part: 'h2-b' })).toContain("H2 doesn't have 0 bonding electrons.")
  })
})

// ---------------------------------------------------------------------------------------------
// M-GUIDED hand-off W2, W4, W6 (PM-2026-11-28-mguided §D): the guided panel stands down for M-FOUND's screens and fills
import { standsDown } from '../src/modules/mo/ui/panel'

describe('M-GUIDED hand-off: the panel stands down for the foundations screens and the L3 fills', () => {
  // G3 on the entry with the earlier steps settled and the bank full (the board fills it as G3 opens)
  const g3At = (entry: string, phase: 'worked' | 'faded'): A.State => {
    const s = A.openEntryAt(A.openLesson(initialState('lessons'), 'L3'), entry, phase)
    const ok = { tries: 1, right: true, answer: null, given: false }
    const n = entry === 'h2' ? 2 : 4
    return { ...s, step: 'G3', move: 0, answers: { G1a: ok, G1b: ok, G2: { ...ok, tries: 0 } }, board: { placed: {}, owner: {}, marks: [], selected: null, bank: n } }
  }
  it('W2: a foundations screen is open: the panel stands down', () => {
    const s = A.openScreen(A.openLesson(initialState('lessons'), 'L4'), 'F2-6')
    expect(standsDown(s)).toBe(true)
  })
  it('W4: F2-4 move 1 and its line are the guided panel\'s, with Next and no head; the student\'s move is M-FOUND\'s', () => {
    let s = g3At('h2', 'worked')
    expect(A.f24Part(s)).toBe('move1')
    expect(standsDown(s)).toBe(false)
    let html = panelHtml(s)
    expect(html).toMatch(/data-act="next"/)
    expect(html).not.toMatch(/mo-head/)
    s = A.next(s)
    html = panelHtml(s)
    expect(orbBack(html)).toMatch(/The first electron goes in σ1s, the lowest orbital\./)
    expect(html).toMatch(/data-act="next"/)
    s = A.next(s)
    expect(A.f24Part(s)).toBe('fill')
    expect(standsDown(s)).toBe(true)
  })
  it('FD18 and W4: a wrong F2-4 fill is the guided G3\'s; the right one is M-FOUND\'s until H3.forms ends, then the guided Next', () => {
    let s = A.next(A.next(g3At('h2', 'worked')))
    const wrong = A.answer(A.addElectron(s, 'sigma1s-star'), { step: 'G3' }, { kind: 'fill', fill: A.addElectron(s, 'sigma1s-star').board.placed })
    expect(wrong.answers.G3?.right).toBe(false)
    expect(standsDown(wrong)).toBe(false)
    expect(panelHtml(wrong)).toMatch(/mo-coach|data-card=/)
    s = A.addElectron(s, 'sigma1s')
    s = A.answer(s, { step: 'G3' }, { kind: 'fill', fill: s.board.placed })
    expect(s.answers.G3?.right).toBe(true)
    expect(standsDown(s)).toBe(true)
    expect(standsDown(s, true)).toBe(false)
    const html = panelHtml(s)
    expect(html.replace(/<[^>]+>/g, "")).toMatch(/H2 forms\./)
    expect(html).toMatch(/data-act="next"/)
    expect(html).not.toMatch(/He2/)
  })
  it('W6: F2-5\'s fill is M-FOUND\'s: the panel stands down', () => {
    let s = g3At('he2', 'faded')
    s = { ...s, predictions: { ...s.predictions, 'He2-forms': { pick: 'yes', committed: true } }, answers: { ...s.answers, [A.askKey({ screen: 'F2-5', part: '1' })]: { tries: 1, right: false, answer: null, given: false } } }
    expect(A.f25Fill(s)).toBe(true)
    expect(standsDown(s)).toBe(true)
  })
})

describe('M-GUIDED land check B1: F2-5 hands back to the guided Next once H3.apart is over (lead ruling (a))', () => {
  it('the right He2 fill on F2-5: M-FOUND\'s panel keeps the screen, the guided foot is a Next, and Next opens L3\'s independent H2+', async () => {
    const { f25FootHtml } = await import('../src/modules/mo/ui/panel')
    let s: A.State = A.openEntryAt(A.openLesson(initialState('lessons'), 'L3'), 'he2', 'faded')
    const ok = { tries: 1, right: true, answer: null, given: false }
    s = { ...s, step: 'G3', move: 0, answers: { G1a: ok, G1b: ok, G2: { ...ok, tries: 0 }, [A.askKey({ screen: 'F2-5', part: '1' })]: { tries: 1, right: false, answer: { kind: 'choice', value: 'yes' }, given: true } }, predictions: { 'He2-forms': { pick: 'yes', committed: true } }, board: { placed: { sigma1s: ['up', 'down'] }, owner: { sigma1s: ['app', 'app'] }, marks: [], selected: null, bank: 2 } }
    expect(f25FootHtml(s)).toBe('')
    s = A.addElectron(A.addElectron(s, 'sigma1s-star'), 'sigma1s-star')
    s = A.answer(s, { step: 'G3' }, { kind: 'fill', fill: s.board.placed })
    expect(s.answers.G3?.right).toBe(true)
    expect(A.f25Fill(s)).toBe(true)
    expect(f25FootHtml(s)).toMatch(/data-act="next"/)
    const n = A.next(s)
    expect({ entry: n.entry, screen: n.screen, phase: A.phaseOfState(n) }).toEqual({ entry: 'h2-p1', screen: null, phase: 'independent' })
  })
})

// =============================================================================================
// DEMO-ITEMS: the cards of L7's hold item and L10's compare items. Each pick is first pick final, so each wrong pick shows
// its whole card at once (what the pick missed, why, and the answer); the Be2^+ card and the Be2^+ right line show
// while Be2 is still open, so neither may say whether Be2 holds together.
describe('DEMO-ITEMS: the hold item and compare item cards', () => {
  const be2Open: FOpen = { what: 'Be2 holds or not', re: /Be2(?![\^+])\b[^.]*\b(bond order is 0|doesn't hold|don't hold|no bond|holds? together)|cancel (both|all|the 2 bonding)/ }
  const render = (c: Omit<FoundCase, 'ideas'>, ask: FAsk, pick: string) => {
    const v = FOUND_JUDGES['item' in ask ? ask.item : '']!(fInit('lessons'), ask, { kind: 'choice', value: pick })!
    expect(v.right, `${c.part} ${pick}`).toBe(false)
    const shown = foundCoach({ ...c, ideas: v.ideas }, 1, answerTryOf(v))
    return { shown, text: shown ? cardText(shown, (wid, sl) => text_(wid, sl)) : [] }
  }
  it('Be2^+ "Doesn\'t hold together": W-MO-71 in three lines, and nothing about Be2', () => {
    const { shown, text: t } = render({ screen: 'L7-hold', part: 'be2p', given: 'no' }, { item: 'hold-be2', part: 'be2p' }, 'no')
    expect(shown?.gives).toBe(true)
    expect(t).toEqual(['Be2^+ has 1 electron in σ*2s, an antibonding orbital, and 1 antibonding electron isn\'t enough to break the bond.', 'That 1 antibonding electron cancels only 1 of the 2 bonding electrons in σ2s. 1 bonding electron is left.', 'Be2^+\'s bond order is ½, so the two beryllium atoms hold together.'])
    expect(t.join(' ')).not.toMatch(be2Open.re)
    expect(text('w.l7.hold.right.be2p')).not.toMatch(be2Open.re)
  })
  it('Be2 "Holds together": W-MO-32 in three lines', () => {
    const { text: t } = render({ screen: 'L7-hold', part: 'be2', given: 'yes' }, { item: 'hold-be2', part: 'be2' }, 'yes')
    expect(t[0]).toBe('Be2\'s π*2p and σ*2p orbitals are empty, and empty orbitals don\'t count toward the bond order.')
    expect(t[2]).toBe('Be2\'s bond order is 0, so the two beryllium atoms don\'t hold together.')
    expect(t).toHaveLength(3)
  })
  it('each compare item\'s wrong pick shows its card (lead and why), with no draft notes', () => {
    for (const [x, pick] of [['N2', 'disagree'], ['F2', 'disagree'], ['O2', 'agree']] as const) {
      const { shown, text: t } = render({ screen: 'L10-agree', part: `agree-${x}`, given: pick }, { item: `agree-${x}` }, pick)
      expect(shown?.final, x).toBe(true)
      expect(t, x).toHaveLength(2)
      expect(t.join(' '), x).not.toMatch(/\(final\)| \/ |[{}]/)
      expect(t[0], x).toBe(`${x}'s Lewis structure has every electron paired.`)
    }
  })
})

// M-RIGHT (Sam 2026-11-30: "when the user has completed a correct entry there is just a next option instead of actual
// feedback"): every judged ask has a why-line for every outcome it can take. A table over the flow: every lesson,
// phase and pool entry; for a species, every sub-step it runs that the student answers (and each part: a G4.1 level, the
// G5.1 level counts, a G3c electron, a G7.2 question); for a foundations item, every screen it opens and every ask on it
// (and each label of a label sort), over every setup it can draw. A new step or screen with no line fails here.
import { rightWhy } from '../src/modules/mo/ui/panel'
import { whyOf } from '../src/modules/mo/foundations/panel'
import { SUB_STEPS, type Phase, type SubStep } from '../src/modules/mo/flow'
import type { State } from '../src/modules/mo/actions'

describe('M-RIGHT: a why-line for every right answer', () => {
  const PRAISE = /\b(nice|great|correct|good job|well done|awesome|perfect|exactly|yes!|you got)\b|!/i
  const bad = (line: string) => !line.trim() || line.startsWith('throws ') || /[{}]|undefined|NaN|\[w\./.test(line) || PRAISE.test(line) || voiceProblems(line).length > 0
  const PHASES: Phase[] = ['worked', 'faded', 'independent']
  const entriesOf = (L: string, ph: Phase) => {
    const p = (LESSONS as unknown as Record<string, { pools: Record<string, readonly string[]> }>)[L]!.pools
    return [...(p[ph] ?? []), ...(ph === 'independent' ? (p.spiral ?? []) : [])]
  }
  it('guided: every sub-step a student answers, on every species it runs on, has a line (and each part)', () => {
    const misses: string[] = []
    const seen = new Set<string>()
    for (const L of LESSON_IDS) {
      for (const ph of PHASES) {
        for (const entry of entriesOf(L, ph)) {
          if (entry.startsWith('item:')) continue
          let base: State
          try {
            base = A.openEntryAt(A.openLesson(initialState('lessons'), L as never), entry, ph)
          } catch {
            continue
          }
          const series = A.seriesOf(base)
          for (const member of series ? [0, series.length - 1] : [base.member]) {
            const s0 = { ...base, member }
            for (const step of A.stepsFor(s0)) {
              const mode = A.stepMode({ ...s0, step }, step)
              if (mode === 'worked' || mode === 'filled') continue
              const s = { ...s0, step, answers: { ...s0.answers, [step]: { tries: 1, right: true, answer: null, given: false } } }
              const sp = A.speciesOf(s)
              const parts: (string | undefined)[] = [undefined]
              if (step === 'G4.1' && sp) parts.push(...moFill(sp).tally.filter((x) => x.n > 0).map((x) => x.level))
              if (step === 'G5.1' && mode === 'faded') parts.push('levels')
              if (step === 'G3c.move') parts.push(...(A.changesOf(s) ?? []).map((_, i) => `e${i + 1}`))
              if (step === 'G7.2' && series) parts.push(...A.g72Parts(series))
              for (const part of parts) {
                seen.add(step)
                let line = ''
                try {
                  line = rightWhy(s, step, part)
                } catch (e) {
                  line = `throws ${String(e)}`
                }
                if (bad(line)) misses.push(`${L} ${ph} ${entry} ${step}${part ? `:${part}` : ''}: "${line}"`)
              }
            }
          }
        }
      }
    }
    expect(misses).toEqual([])
    // the table reached every sub-step a student answers somewhere (G4.4 only on bond order 0, G7 only on series)
    expect(SUB_STEPS.filter((x) => !seen.has(x))).toEqual([])
  })
  it('foundations: every ask on every screen an item opens has a line, over every setup (and each label)', () => {
    const SETUPS: Record<string, string[]> = {
      'item:F1-I': ['same+', 'anti-l'],
      'item:shapes-F0-3': ['p,s,two-s'],
      'item:shapes-F0-3i': ['along:p,s,two-s:+', 'across:p,s,two-s:+', 'picture:p,s,two-s:+'],
      'item:p-pair': ['end-same', 'end-flip', 'side-same', 'side-flip', 'none'],
      'item:label': ['h2', 'he2'],
      'item:tap-bonding': ['h2', 'he2'],
    }
    const misses: string[] = []
    const screens = new Set<string>()
    for (const L of LESSON_IDS) {
      for (const ph of PHASES) {
        for (const entry of entriesOf(L, ph)) {
          for (const setup of SETUPS[entry] ?? ['']) {
            const g = initialState('lessons')
            const s0: State = { ...g, lesson: L as never, set: 'main', entry, species: entry.includes(':') ? null : entry, ladder: { ...g.ladder, main: { phase: ph, streak: { count: 0, on: [] }, coverage: [], known: false } }, draft: setup ? { setup: { kind: 'choice', value: setup } } : {} }
            for (const screen of A.screensOf(s0)) {
              screens.add(screen)
              const s = { ...s0, screen, atom: A.atomFor(screen, (/^item:(?:boxes|valence)-(\w+)$/.exec(entry)?.[1] ?? null) as never) }
              for (const p of A.partsOf(s, screen).filter((x) => x.kind === 'ask')) {
                const key = A.askKey(p.ask)
                const labels = screen === 'F1-6' && p.id === 'sort' ? ['bonding', 'anti', 'node', 'density'] : (screen === 'F2-L' && p.id === 'labels') || (screen === 'F2-I' && entry === 'item:label') ? ['s', 'ss'] : []
                const rec = { tries: 1, right: true, given: false, answer: labels.length ? { kind: 'labels' as const, map: Object.fromEntries(labels.map((l) => [l, 'x'])) } : null }
                const sAt = { ...s, answers: { ...s.answers, [key]: rec } }
                for (const label of [undefined, ...labels]) {
                  let out: string[] = []
                  try {
                    out = whyOf(sAt, p, rec, A as never, label).map((r) => text(r.id, r.slots))
                  } catch (e) {
                    out = [`throws ${String(e)}`]
                  }
                  if (!out.length || out.some(bad)) misses.push(`${L} ${ph} ${entry} ${setup} ${screen}:${p.id}${label ? `:${label}` : ''}: ${JSON.stringify(out)}`)
                }
              }
            }
          }
        }
      }
    }
    expect(misses).toEqual([])
    expect(screens.size).toBeGreaterThan(25)
  })
  it('the new lines name what the answer is built from (spot checks against the engine)', () => {
    const at = (L: string, entry: string, ph: Phase, step: SubStep, part?: string) => {
      const s0 = A.openEntryAt(A.openLesson(initialState('lessons'), L as never), entry, ph)
      return rightWhy({ ...s0, step, answers: { ...s0.answers, [step]: { tries: 1, right: true, answer: null, given: false } } }, step, part)
    }
    expect(at('L4', 'h2', 'independent', 'G1a')).toBe('Hydrogen has 1 valence electron, in 1s.')
    // design gate r1: one electron reads in the singular
    expect(at('L4', 'h2-p1', 'faded', 'G3')).toBe("H2^+'s 1 electron goes in σ1s, the lowest level.")
    expect(at('L8', 'b2', 'independent', 'G4.2')).toBe('B2 has 4 bonding electrons, in σ2s and π2p, and 2 antibonding electrons, in σ*2s.')
    expect(at('L4', 'h2', 'independent', 'G4.2')).toBe('H2 has 2 bonding electrons, in σ1s, and 0 antibonding electrons.')
    expect(at('L4', 'h2-p1', 'independent', 'G4.2')).toBe('H2^+ has 1 bonding electron, in σ1s, and 0 antibonding electrons.')
    expect(at('L8', 'b2', 'independent', 'G4.1', 'pi2p')).toBe("π2p has no star, so it's bonding and goes in Bonding electrons.")
    expect(at('L8', 'b2', 'independent', 'G4.1', 'sigma2s-star')).toBe("σ*2s has a star, so it's antibonding and goes in Antibonding electrons.")
    expect(at('L5', 'h2-p1', 'independent', 'G4.1', 'sigma1s')).toBe("σ1s has no star, so it's bonding and goes in Bonding electrons.")
    expect(at('L10', 'o2', 'faded', 'G5.1', 'levels')).toBe("Filling O2's 12 valence electrons from the lowest level up puts 2 in σ2s, 2 in σ*2s, 2 in σ2p, 4 in π2p and 2 in π*2p.")
    expect(at('L12', 'n2-m1', 'independent', 'G3c.move', 'e1')).toBe('π*2p is the lowest level of N2 with room, so the new electron goes in π*2p.')
    expect(at('L12', 'o2-p1', 'faded', 'G3c.move', 'e1')).toBe('π*2p is the highest level of O2 that has electrons, so the electron comes off π*2p.')
    expect(at('L12', 'c2-m2', 'independent', 'G3c.move', 'e2')).toBe('σ2p is the lowest level of C2^− with room, so the new electron goes in σ2p.')
  })
})

// M-RIGHT: the moment's haptic and read pause (foundations/right.ts; look-and-motion.md "A right answer")
import { cueText, holdWhile, readPause, releaseRight, rightMoment } from '../src/modules/mo/foundations/right'
import { runFilm } from '../src/modules/mo/foundations/shot'
import { placeFor, readPause as checkPause } from '../scripts/lib/mo-right.mjs'
describe('M-RIGHT: the moment', () => {
  it('every right answer asks for the success haptic (done: notificationAsync Success), once', async () => {
    const felt: string[] = []
    const ctx = { feel: (k: string) => felt.push(k), motion: { fx: () => ({ tier: 'still' }) }, root: {}, signal: new AbortController().signal } as never
    await rightMoment(ctx, { anchor: null, line: null })
    expect(felt).toEqual(['done'])
  })
  // PM-2026-12-08-mright-scope C3: the search a guided phone row is judged by. A scroll position holds the why-line whole
  // below the head's edge plus 12 px and above the visible bottom, with no text line cut under the head (land item 9's
  // rule: the 12 px fade counts once the panel has scrolled)
  it('placeFor finds a scroll position that holds the why-line whole with no line cut, or says there is none', () => {
    const base = { edge: 100, bottom: 400, t0: 0, max: 300 }
    // a line low in the panel: scroll it up to the edge + 12
    expect(placeFor({ ...base, line: { top: 500, bottom: 560 }, lines: [] })).toEqual({ place: true, t: 160 })
    // already in view at the start: no scroll
    expect(placeFor({ ...base, line: { top: 200, bottom: 260 }, lines: [] })).toEqual({ place: true, t: 0 })
    // a text line just above the why-line that every position bringing it in leaves cut under the head
    // (the why-line needs 10 to 28 px of scroll; across that the text line above it straddles the edge and its fade)
    expect(placeFor({ ...base, edge: 300, bottom: 400, line: { top: 340, bottom: 410 }, lines: [{ top: 312, bottom: 335 }], max: 60 })).toEqual({ place: false })
    // the same with a shorter text line above: past 24.5 px of scroll it is fully under the head, so 25 holds
    expect(placeFor({ ...base, edge: 300, bottom: 400, line: { top: 340, bottom: 410 }, lines: [{ top: 310, bottom: 325 }], max: 60 })).toEqual({ place: true, t: 25 })
    // a line taller than the band between the edge + 12 and the bottom: no place
    expect(placeFor({ ...base, line: { top: 120, bottom: 420 }, lines: [] })).toEqual({ place: false })
  })
  it('the read pause: 600 ms, 8 ms a character past 60, at most 1400 ms; the browser check types the same rule', () => {
    expect([0, 60, 61, 110, 160, 400].map(readPause)).toEqual([600, 600, 608, 1000, 1400, 1400])
    for (const n of [0, 61, 110, 160, 400]) expect(checkPause(n)).toBe(readPause(n))
  })
  // a new screen or entry ends a moment of the last one (foundations/part.ts show, ui/panel.ts on a new entry): its
  // hold and read pause let go at once, so the new screen's targets take presses
  it('releaseRight ends a running moment: data-mo-right and data-mo-pause go, the moment resolves', async () => {
    const root = { dataset: {} as Record<string, string>, addEventListener: () => undefined }
    const ctx = { feel: () => undefined, motion: { fx: () => ({ tier: 'full' }) }, root, signal: new AbortController().signal } as never
    vi.stubGlobal('window', { setTimeout, clearTimeout })
    try {
      let done = false
      const p = rightMoment(ctx, { anchor: null, line: null }).then(() => (done = true))
      expect(root.dataset).toEqual({ moRight: '1', moPause: '1' })
      releaseRight(ctx)
      await new Promise((r) => setTimeout(r, 50))
      expect(done).toBe(true)
      expect(root.dataset).toEqual({})
      await p
    } finally {
      vi.unstubAllGlobals()
    }
  })
  // a press on a foundations screen skips its film (DS §5.1) but must not reach the screen's next target before the
  // moment: mo.css takes presses off the screen while a moment holds and no film runs (`data-mo-film`, runFilm)
  // review code r2 C3: a throw in a stage's `committed` (a film or stage error on a right answer) must not leave the
  // answer holding what leads on: the hold lets go and the panel paints again
  it('holdWhile lets go of ui.held and repaints when the run throws, and leaves a hold the moment already let go', async () => {
    const ui: { held?: string | null } = {}
    const seen: string[] = []
    const run = holdWhile(ui, 'k', { on: () => seen.push('on'), off: () => seen.push('off'), settle: () => seen.push(`settle:${ui.held}`) }, async () => {
      expect(ui.held).toBe('k')
      throw new Error('film')
    })
    await expect(run).rejects.toThrow('film')
    expect(ui.held).toBeNull()
    expect(seen).toEqual(['on', 'off', 'settle:null'])
    const seen2: string[] = []
    await holdWhile(ui, 'k', { on: () => seen2.push('on'), off: () => seen2.push('off'), settle: () => seen2.push('settle') }, async () => {
      ui.held = null
    })
    expect(seen2).toEqual(['on', 'off'])
  })
  // R-R3 C2 (PM-2026-12-06-mright): the cue below quotes the question's words with formulas as the panel draws them
  it('cueText draws subscript digits and superscript charges from the question markup, and drops other tags', () => {
    expect(cueText("How many of H<sub>2</sub>'s electrons")).toBe("How many of H₂'s electrons")
    expect(cueText('O<sub>2</sub><sup>2+</sup>')).toBe('O₂²⁺')
    expect(cueText('C<sub>2</sub><sup>−</sup> and N<sub>2</sub><sup>+</sup>')).toBe('C₂⁻ and N₂⁺')
    expect(cueText('How many in <button class="mb-term" data-term="x">bonding orbitals</button>?')).toBe('How many in bonding orbitals?')
    expect(cueText('a &amp; b,\n  c')).toBe('a & b, c')
  })
  it('runFilm marks the root with data-mo-film while its film plays, and takes the mark off at the end', async () => {
    const root = { dataset: {} as Record<string, string> }
    let end: () => void = () => undefined
    const played = new Promise<void>((r) => (end = r))
    const ctx = { root, shots: { beats: () => null, play: () => played } } as never
    const run = runFilm(ctx, { play: 'H1', part: 'add', version: 'end' }, () => undefined)
    expect(root.dataset.moFilm).toBe('1')
    end()
    await run
    expect(root.dataset.moFilm).toBeUndefined()
  })
  // D-0050 part 1: on a phone, when the why-line and Next don't fit, Next sticks to the panel's bottom (`data-mo-pin`)
  // with no foot room under it (a sticky bottom is measured inside the padding: with the 120 px it floated over the line)
  it('mo.css (D-0050): a pinned panel sticks Next to its bottom edge on a phone, with no foot room under it; the cue below sits over the panel bottom edge', () => {
    const css = readFileSync(fileURLToPath(new URL('../src/modules/mo/mo.css', import.meta.url)), 'utf8')
    const block = css.slice(css.indexOf('M-RIGHT (D-0050)'))
    expect(block).toMatch(/@media \(max-width: 880px\), \(max-height: 499px\)/)
    // (R-R3 C3: the pinned row reaches the panel's bottom edge, under the scroll's 8 px padding, with paper 12 px above
    // its button; a foundations Next sits on a full-width paper band)
    expect(block).toMatch(/\.mo-panel\[data-mo-pin\] \.mo-scroll \.mo-footrow \{ position: sticky; bottom: calc\(-8px - env\(safe-area-inset-bottom\)\);[^}]*padding: 12px 0 calc\(12px/)
    // (PM-2026-12-07-mright-b2: a pinned guided Next is the kit's 44 px button floor, so B2's G5.2 line, the row and the
    // ring fit at 320x568)
    expect(block).toMatch(/\.mo-panel\[data-mo-pin\] \.mo-scroll \.mo-footrow \.mb-btn-main \{ min-height: 44px; \}/)
    expect(block).toMatch(/\.mo-panel\[data-mo-pin\] \.mo-scroll:has\(> \.mo-fnext\)::after \{ content: ''; position: sticky; bottom: calc\(-8px[^}]*margin: -72px -16px 0; background: var\(--paper\)/)
    expect(block).toMatch(/\.mo-panel\[data-mo-pin\] \.mo-scroll > \.mo-fnext \{ position: sticky;/)
    expect(block).toMatch(/\.mo-panel\[data-mo-pin\] \.mo-scroll:has\([^{]*\{ padding-bottom: calc\(8px/)
    expect(block).toMatch(/\.mo \.mo-belowcue \{\s*position: absolute;/)
  })
  it('mo.css: the screen takes no press while a moment holds and no film runs, or during the read pause', () => {
    const css = readFileSync(fileURLToPath(new URL('../src/modules/mo/mo.css', import.meta.url)), 'utf8')
    const rule = css.match(/([^{}]*)\{\s*pointer-events:\s*none;\s*\}[^{}]*\/\* ---- end M-RIGHT/g)?.find((r) => r.includes("data-host='screen'")) ?? ''
    expect(rule).toContain(".mo[data-mo-right]:not([data-mo-film]) [data-host='screen']")
    expect(rule).toContain(".mo[data-mo-pause] [data-host='screen']")
  })
})

// M-RIGHT review r1 blocker 1: G5's level counts get their moment (and their line, which lists every level's count)
// only once every level is settled, never while a count is still wrong
import { freshRight } from '../src/modules/mo/ui/panel'
describe('M-RIGHT: G5 faded, the level counts', () => {
  it('one level right and another wrong is no right answer; all settled is', () => {
    // L5's faded phase asks G5 faded; H2^− has two filled levels (2 in σ1s, 1 in σ*1s), so one can be right alone
    const s0 = A.openEntryAt(A.openLesson(initialState('lessons'), 'L5'), 'h2-m1', 'faded')
    const at = { ...s0, step: 'G5.1' as SubStep }
    expect(A.stepMode(at, 'G5.1')).toBe('faded')
    const counts = (star: number) => ({ kind: 'levels' as const, counts: { sigma1s: 2, 'sigma1s-star': star } })
    const wrong = A.answer(at, { step: 'G5.1' }, counts(2))
    expect(wrong.answers['G5.1']?.parts?.sigma1s?.right).toBe(true)
    expect(freshRight(wrong, at)).toBeNull()
    // the panel sends only the levels still open (ui/panel.ts check())
    const right = A.answer(wrong, { step: 'G5.1' }, { kind: 'levels', counts: { 'sigma1s-star': 1 } })
    expect(freshRight(right, wrong)).toEqual({ step: 'G5.1', part: 'levels' })
  })
})
// ---- M-PRACTICE (W5): practice/words.ts through the same scans (MO1)
import { ALL_PRACTICE_WORDS, PRACTICE_OWN, PRACTICE_WORDS, pslotsOf, pt, type PracticeWordId } from '../src/modules/mo/practice/words'

describe('M-PRACTICE: practice/words.ts', () => {
  const pids = Object.keys(ALL_PRACTICE_WORDS) as PracticeWordId[]
  const pbare = (id: string) => (ALL_PRACTICE_WORDS[id] ?? '').replace(/\{[^}]*\}/g, ' ')
  const plabel = (id: string) => /\.(btn|next|back|choice|lbl|part|chip|title|set)(\.|$)|^w\.quiz\.cards\.(next|back|start)$|^w\.series\.next$/.test(id)
  it('holds the draft rows and its own rows, ids in the w.* grammar, no id twice', () => {
    expect(Object.keys(PRACTICE_WORDS).length).toBeGreaterThan(170)
    for (const id of pids) expect(id).toMatch(/^w\.[a-z0-9.-]+$/i)
    for (const id of Object.keys(PRACTICE_OWN)) expect(PRACTICE_WORDS, id).not.toHaveProperty(id)
    for (const id of pids) expect(WORDS, id).not.toHaveProperty(id)
  })
  it('fills every slot and throws on a missing one', () => {
    for (const id of pids) {
      expect(() => pt(id, Object.fromEntries(pslotsOf(id).map((s) => [s, 'x']))), id).not.toThrow()
      if (pslotsOf(id).length) expect(() => pt(id), id).toThrow(/needs/)
    }
  })
  it('passes the wording scan: voiceProblems(), no "species", "tally", "(s)", no "next" in body copy, no em dash, no Hund', () => {
    expect(pids.map((id) => [id, voiceProblems(pbare(id))] as const).filter(([, p]) => p.length)).toEqual([])
    expect(pids.filter((id) => /\b(species|tally|axis|as before|later)\b|\(s\)/i.test(pbare(id)))).toEqual([])
    expect(pids.filter((id) => !plabel(id) && /\bnext\b/i.test(pbare(id)))).toEqual([])
    expect(pids.filter((id) => /—/.test(ALL_PRACTICE_WORDS[id]!))).toEqual([])
    expect(pids.filter((id) => /Hund|\bBO\b|\bPara\b|\bDia\b/.test(pbare(id)))).toEqual([])
  })
  it('writes no Unicode superscript or subscript (DS §2.2)', () => {
    expect(pids.filter((id) => /[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻₀₁₂₃₄₅₆₇₈₉]/.test(ALL_PRACTICE_WORDS[id]!))).toEqual([])
  })
  it('shares no run of 8 words with the homework prompts as the digest paraphrases them (§5.2 rule 5)', () => {
    // digest-ch8.md §4, the homework MO items, as the digest words them
    const HW = [
      'can an odd-electron molecule be diamagnetic? No; at least one electron is unpaired.',
      'can an even-electron molecule be paramagnetic? Yes; example O2 (Hund\'s rule in degenerate π*).',
      'bond order of (σ2s)²(σ*2s)²(σ2p)²(π2p)⁴(π*2p)³. BO = (8 − 5)/2 = 1.5.',
      'bond orders and strongest bond in each group.',
      'what charge on F2 gives BO 2? +2 (F2²⁺, BO = (8 − 4)/2); each electron removed from π* raises BO by ½.',
      'stronger bond and its BO. B2 (1) over B2⁺ (½); F2⁺ (1½) over F2 (1); O2²⁺ (3) over O2 (2); C2⁻ (2½) over C2⁺ (1½), because the extra electron goes into bonding σ2p.',
      'MO configurations. N2²⁺ = (σ2s)²(σ*2s)²(π2py, π2pz)⁴, BO 2, diamagnetic.',
    ]
    const runs = (t: string) => {
      const ws = t.toLowerCase().replace(/[^a-z0-9σπ* ]/g, ' ').split(/\s+/).filter(Boolean)
      return new Set(ws.slice(0, Math.max(0, ws.length - 7)).map((_, i) => ws.slice(i, i + 8).join(' ')))
    }
    const hw = new Set(HW.flatMap((t) => [...runs(t)]))
    expect(pids.filter((id) => [...runs(pbare(id))].some((r) => hw.has(r)))).toEqual([])
  })
})
// ---- end M-PRACTICE
// ======================================================================================
// ---- W6-E (code review 7): a count of 1 reads "1 electron", never "1 electrons" (H2^+ and Li2^+ have 1)
describe('a count of one electron (W6 code review 7)', () => {
  // rows whose {n} is 2 or more on every species: a neutral molecule has 2 or more electrons, and an anion adds some;
  // G3's mixed and π* lines need filled π levels; w.g3.right.p1 needs electrons in σ*1s; one electron on the 1s diagram
  // gets w.right.g3.p1-one before w.g3.right.p1-one is reached (ui/panel.ts G3)
  const NEVER_ONE = new Set(['w.g1b.right', 'w.g1b.right.short', 'w.g1b.right.anion', 'w.g1b.right.p1-neutral', 'w.g3.right.mixed', 'w.g3.right.pistar', 'w.g3.right.p1', 'w.g3.right.p1-one'])
  const fillAll = (id: string, n: number) => Object.fromEntries(slotsOf(id as WordId).map((k) => [k, k === 'n' ? n : `{${k}}`]))
  const counted = Object.keys(WORDS).filter((id) => !id.endsWith('.one') && /\{n\}[^.]*?\belectrons?\b/.test(WORDS[id]!))
  it('finds the rows that count electrons with {n}', () => {
    expect(counted.length).toBeGreaterThan(15)
    for (const id of ['w.g1b.pop', 'w.g1b.ledger', 'w.g3.prompt', 'w.board.empty-bank', 'w.g6.right.p1']) expect(counted).toContain(id)
  })
  it('every such row, with n = 1, reads in the singular', () => {
    const bad = counted
      .filter((id) => !NEVER_ONE.has(id))
      .map((id) => [id, text(id as WordId, fillAll(id, 1)).replace(/ \(n = 1:.*$/, '')] as const)
      .filter(([, t]) => /\b1 (?:[a-zπ]+ )?electrons\b|\bAll 1\b|\b1 of 1\b/.test(t))
    expect(bad).toEqual([])
  })
  it('n = 2 keeps the plural row', () => {
    expect(text('w.g1b.pop', { n: 2 })).toBe('2 valence electrons')
    expect(text('w.g1b.pop', { n: 1 })).toBe('1 valence electron')
  })
  it('H2 and its ions say a hydrogen atom has one electron, in 1s (w.g2.right.p1.h)', () => {
    const h = text('w.g2.right.p1.h' as WordId, { S: 'H2' })
    expect(h).toContain("Hydrogen's electron is in 1s")
    expect(h).not.toMatch(/electrons are all/)
  })
})

// ---- W6-E (W6-L38): a lesson's title can hold a colon ("Oxygen: Lewis structure and MO diagram"), so the practice
// lines that name a lesson put a comma after its number, as free build's w.free.more does
describe('practice lines that name a lesson (W6-L38)', () => {
  it('never put two colons in one line', () => {
    for (const id of ['w.sheet.set.more', 'w.sheet.picker.none'] as const) {
      const line = pt(id, { N: 10, title: lessonTitle('L10') })
      expect(line, id).toContain('Lesson 10, Oxygen: Lewis structure and MO diagram')
      expect(line.split(':').length, line).toBe(2)
    }
  })
})

// ---- W6-E (N5 di, demo-items-review.md): the three Lewis aria rows are fixed strings while the picture comes from
// the Lewis engine (foundations/items.ts lewisOf), so their bond word and lone pairs must match what is drawn
describe('the Lewis aria rows match the drawn structure (N5 di)', () => {
  it('bond word and lone pairs per atom, for N2, F2 and O2', async () => {
    const { lewisOf } = await import('../src/modules/mo/foundations/items')
    const BOND = { 1: 'single', 2: 'double', 3: 'triple' } as Record<number, string>
    for (const x of ['N2', 'F2', 'O2'] as const) {
      const d = lewisOf(x)
      const row = text(`w.di.aria.lewis.${x}` as WordId)
      const order = d.outer[0]!.order
      expect(row, x).toContain(`a ${BOND[order]} bond`)
      // lone electrons on each atom, as pairs; the two atoms match
      expect(d.lone, x).toBe(d.outer[0]!.lone)
      const pairs = d.lone / 2
      expect(row, x).toContain(`${pairs} lone pair${pairs === 1 ? '' : 's'} on each`)
    }
  })
})

// ---- W6-E (W6-L39): the probe's stop lines name the lesson the student starts at, which can be Lesson 10 ("Oxygen:
// Lewis structure and MO diagram"), so a comma follows the number there too
describe('the probe stop lines (W6-L39)', () => {
  it('never put two colons in one line', () => {
    for (const id of ['w.map.probe.stop', 'w.map.probe.stop.one', 'w.map.probe.stop.none'] as const) {
      const line = text(id as WordId, { step: 'ranking a series', N: 1, N2: 9, N3: 10, title: lessonTitle('L10') })
      expect(line, id).toContain('Lesson 10, Oxygen: Lewis structure and MO diagram')
      expect(line.split(':').length, line).toBe(2)
    }
  })
})

// ---- W6-E (lead 2026-12-09): every row that names a lesson by number and title puts a comma between them
describe('lesson names in nav and map lines (W6-E)', () => {
  it('the nav, map and practice rows with {title} never put two colons in one line', () => {
    const ten = lessonTitle('L10')
    for (const id of ['w.map.btn.start.aria', 'w.nav.end.main', 'w.nav.build.more', 'w.map.aria.afterlesson', 'w.map.aria.afterprobe'] as const) {
      const line = text(id as WordId, { N: 10, N2: 10, N3: 10, title: ten })
      expect(line.split(':').length, line).toBe(2)
    }
    expect(pt('w.practice.coach.lesson', { N: 10, title: ten }).split(':').length).toBe(2)
    expect(Object.entries(WORDS).filter(([, t]) => /Lesson \{N\d?\}: \{title\}/.test(t)).map(([id]) => id)).toEqual([])
  })
})
// ======================================================================================// ---- W6-C: practice rows from the W6 words review (plan/reviews/w6-words.md B3, M6, minor 16)
describe('W6-C: practice/words.ts counts and right lines', () => {
  it('a period 2 count says "valence electrons", never reads as all of the molecule\'s electrons (B3, X-08)', () => {
    expect(pt('w.pc.paired.odd.what', { S: 'N2^+', n: 9, electrons: 'electrons' })).toMatch(/\b9 valence electrons, an odd number/)
    expect(pt('w.pc.count.both.ask', { S: 'B2' })).toMatch(/B2's 6 valence electrons/)
    // the series cards: "C2 has 8." and the like carry the noun (minor 16)
    const bare = Object.keys(ALL_PRACTICE_WORDS).filter((id) => id.startsWith('w.quiz.cards.') && /\bhas \d+[.,]/.test(ALL_PRACTICE_WORDS[id]!))
    expect(bare).toEqual([])
  })
  it('no quiz right line starts with "Right." (M6: lesson right lines carry the reason, no praise word)', () => {
    // w.quiz.right.pick is the fallback no quiz question kind reaches (practice/quiz.ts rightLine's default)
    const ids = Object.keys(ALL_PRACTICE_WORDS).filter((id) => id.startsWith('w.quiz.right.') && id !== 'w.quiz.right.pick')
    expect(ids.length).toBeGreaterThan(20)
    expect(ids.filter((id) => /^Right\b/.test(ALL_PRACTICE_WORDS[id]!))).toEqual([])
  })
  it('the board\'s full-bank line reads singular for one electron, and free build\'s shape how-to promises no 3D (w6-code items 7 and 8)', () => {
    expect(text('w.board.empty-bank.one', { n: 1 })).toBe('The 1 electron is already on the diagram.')
    expect(text('w.shape3d.howto', { lvl: 'σ2s' })).not.toMatch(/3D|level's/)
  })
  it('the H10 lineup names each pair by bond order, as the lessons do (W6-L25)', () => {
    expect(text('w.map.lu.unpaired', { S: 'O2', BO: 2, unpaired: '2 unpaired electrons' })).toBe('O2: bond order 2, 2 unpaired electrons')
    expect(text('w.map.lu.bonded', { S: 'N2', BO: 3 })).not.toMatch(/bond line/)
  })
})
// ---- end W6-C
describe('W6 package B: ozone node wording (reviews/w6-chem.md F3, minor 1)', () => {
  // Every π orbital has the molecular plane as a node (terms.ts node card, L6), so ozone's lowest π orbital has no
  // node between the atoms, never "no node". The nonbonding orbital's one node runs through the middle oxygen, so a
  // line about all three node counts can't say "a node between two atoms".
  const ozone = ids.filter((id) => /^w\.(x2|xc\.(nodes|type|where))\./.test(id))
  it('finds the ozone rows', () => expect(ozone.length).toBeGreaterThan(20))
  it.each(ozone)('%s never says "no node" without "between the atoms"', (id) => {
    expect(bare(id)).not.toMatch(/\bno node\b(?! between the atoms)/i)
  })
  it.each(ozone)('%s never says "a node between two atoms" about every node count', (id) => {
    expect(bare(id)).not.toMatch(/node between two atoms/i)
  })
  it('the picture names read the node rows, so the lowest π orbital reads "no node between the atoms"', () => {
    const src = readFileSync(fileURLToPath(new URL('../src/modules/mo/foundations/extras.ts', import.meta.url)), 'utf8')
    expect(src).not.toMatch(/w\.x2\.aria\.pic'[^)]*plural\(/)
    expect(text('w.x2.aria.pic', { nodes: text('w.xc.nodes.n0') })).toBe('A π orbital with no node between the atoms')
  })
})
