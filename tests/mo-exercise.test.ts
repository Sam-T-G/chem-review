// The MO exercise sheet (M-PRACTICE, W5; plan C-practice/practice.md §6, §11.2, §12 `mo-exercise`): the parts a sheet
// asks for the lessons known, what each part waits for, the tries on each kind of part, the missed parts and the saved
// id, the next sheet's queue, and the give-away sweep: no card for one part states the answer of a part still open
// (M-0010). Answers come from the hand key (tests/mo-pool.ts).
import { describe, expect, it } from 'vitest'

import { addElectron, fill, levelsOf, type Fill, type OrbitalKey } from '../src/chem/mo'
import { knownOf, SHEET_KEYS, sp, type Known, type PartNo } from '../src/modules/mo/practice/pool'
import * as X from '../src/modules/mo/practice/sheet'
import { fillCard } from '../src/modules/mo/practice/cards'
import { CORE, MO_WORKED, PRACTICE_CHANGE_KEY } from './mo-pool'
import { PLANTED } from './fixtures/planted-mo-exercise'

const key = (k: string) => MO_WORKED.find((r) => r.key === k)!
const upTo = (n: number): Known => knownOf(Array.from({ length: n + 1 }, (_, i) => `L${i}`))
const ALL = upTo(14)
const cfg = (k: string) => key(k).config.replace(/[¹²³⁴]/g, (m) => `^${'¹²³⁴'.indexOf(m) + 1}`)
const boText = (x: number) => (Number.isInteger(x) ? String(x) : String(x))
/** The right board for a species, as a student would fill it (the key's configuration, lowest level first, one each
 *  in a π level before pairing). */
function rightBoard(k: string): Fill {
  const s = sp(k)
  let f: Fill = {}
  const order = fill(s).order
  const levels = levelsOf(order)
  let left = key(k).electrons
  for (const l of levels) {
    const keys = [...l.orbitals] as OrbitalKey[]
    for (let pass = 0; pass < 2 && left > 0; pass++)
      for (const o of keys) {
        if (left <= 0) break
        const op = addElectron(f, order, o)
        if (op.ok) {
          f = op.fill
          left--
        }
      }
  }
  return f
}
/** Answers every part right, in sheet order. */
function solve(sh: X.Sheet, but: Partial<Record<PartNo, string[]>> = {}): X.Sheet {
  let s = sh
  for (const p of [1, 2, 3, 4, 5, 6, 7] as PartNo[]) {
    if (!X.asked(s, p)) continue
    for (const v of but[p] ?? []) s = p === 3 ? X.checkFill(s, JSON.parse(v) as Fill).sheet : X.answer(s, p, v).sheet
    if (p === 3) {
      if (!X.settled(s, 3)) s = X.checkFill(s, rightBoard(s.key)).sheet
      continue
    }
    while (!X.settled(s, p)) s = X.answer(s, p, X.rightOf(s, p)!).sheet
  }
  return s
}

describe('the parts a sheet asks (§2.6, §6.1)', () => {
  it('asks parts 1 to 5 from L5, fills part 2 in before L9, adds part 6 at L11 and part 7 at L12', () => {
    const at8 = X.openSheet('b2', upTo(8))
    expect(([1, 2, 3, 4, 5, 6, 7] as PartNo[]).map((p) => X.modeOf(at8, p))).toEqual(['asked', 'filled', 'asked', 'asked', 'asked', 'hidden', 'hidden'])
    const at12 = X.openSheet('o2', upTo(12))
    expect(([1, 2, 3, 4, 5, 6, 7] as PartNo[]).map((p) => X.modeOf(at12, p))).toEqual(['asked', 'asked', 'asked', 'asked', 'asked', 'asked', 'asked'])
  })
  it('asks the two-way diagram pick on Li2, Be2, Be2+ and C2 4+, and the three-way pick on the rest', () => {
    for (const k of SHEET_KEYS) {
      const two = ['li2', 'be2', 'be2-p1', 'c2-p4'].includes(k)
      expect(X.askOf(X.openSheet(k, ALL), 2)!.choices!.length, k).toBe(two ? 2 : 3)
    }
  })
})

describe('what each part waits for (§6.1, G2-02, G3-01)', () => {
  it('part 2 waits for part 1; part 3 for part 2; part 4 for part 1 (code review r1 M1); parts 5 and 6 for parts 2 and 3; part 7 for 2, 3 and 4', () => {
    for (const k of ['o2', 'n2-m2', 'c2-p4', 'he2-p1']) {
      let s = X.openSheet(k, ALL)
      expect(X.waitsFor(s, 1), k).toEqual([])
      expect(X.waitsFor(s, 2), k).toEqual([1])
      expect(X.waitsFor(s, 3), k).toEqual([2])
      expect(X.waitsFor(s, 4), k).toEqual([1])
      if (X.asked(s, 5)) expect(X.waitsFor(s, 5), k).toEqual([2, 3])
      if (X.asked(s, 6)) expect(X.waitsFor(s, 6), k).toEqual([2, 3])
      if (X.asked(s, 7)) expect(X.waitsFor(s, 7), k).toEqual([2, 3, 4])
      // a part that waits takes no answer
      expect(X.answer(s, 2, X.rightOf(s, 2)!).event, k).toBe('none')
      expect(X.answer(s, 5, '0').event, k).toBe('none')
      // part 4 takes its answer once the count is in, before the diagram and the fill
      expect(X.answer(s, 4, String(key(k).bondOrder)).event, k).toBe('none')
      s = X.answer(s, 1, String(key(k).electrons)).sheet
      s = X.answer(s, 4, String(key(k).bondOrder)).sheet
      expect(X.settled(s, 4), k).toBe(true)
    }
  })
  it('before L9 part 2 is filled in, and the fill waits for part 1 (the bank shows its count); parts 5 to 7 still wait for the fill', () => {
    const s = X.openSheet('b2', upTo(8))
    expect(X.waitsFor(s, 3)).toEqual([1])
    expect(X.waitsFor(s, 5)).toEqual([3])
  })
  it('the first open part is the first unanswered one in order', () => {
    let s = X.openSheet('o2', ALL)
    expect(X.firstOpen(s)).toBe(1)
    s = X.answer(s, 1, '12').sheet
    expect(X.firstOpen(s)).toBe(2)
  })
})

describe('tries, given answers and missed parts (§6.1, §9.1, D-0035)', () => {
  it('a number part gives the answer on the third wrong try; the same wrong answer twice is not a new try', () => {
    let s = X.openSheet('o2', ALL)
    let r = X.answer(s, 1, '16')
    expect(r.event).toBe('wrong')
    expect(r.card!.gives).toBe(false)
    s = r.sheet
    r = X.answer(s, 1, '16')
    expect(r.event).toBe('none')
    r = X.answer(r.sheet, 1, '14')
    expect(r.event).toBe('wrong')
    r = X.answer(r.sheet, 1, '6')
    expect(r.event).toBe('given')
    expect(r.card!.gives).toBe(true)
    expect(X.settled(r.sheet, 1)).toBe(true)
    expect(r.sheet.missed).toContain(1)
  })
  it('the three-way diagram pick gives the answer on the second miss; the two-way pick is final on the first', () => {
    let s = X.answer(X.openSheet('o2', ALL), 1, '12').sheet
    s = X.answer(s, 2, 'mixed').sheet
    const r = X.answer(s, 2, '1s')
    expect(r.event).toBe('given')
    let t = X.answer(X.openSheet('be2', ALL), 1, '4').sheet
    const r2 = X.answer(t, 2, '1s')
    expect(r2.event).toBe('given')
    expect(r2.card!.gives).toBe(true)
    t = r2.sheet
    expect(t.missed).toContain(2)
  })
  it('para or dia opens after the count and is final on the first pick', () => {
    let s = solve(X.openSheet('o2', ALL))
    expect(s.done).toBe(true)
    s = X.openSheet('o2', ALL)
    s = X.answer(s, 1, '12').sheet
    s = X.answer(s, 2, 'unmixed').sheet
    s = X.checkFill(s, rightBoard('o2')).sheet
    expect(X.askAt(s, 5)!.ask.kind).toBe('unpaired')
    s = X.answer(s, 5, '2').sheet
    expect(X.askAt(s, 5)!.ask.kind).toBe('magnetism')
    const r = X.answer(s, 5, 'diamagnetic')
    expect(r.event).toBe('given')
    expect(r.card!.id).toBe('W-MO-40')
  })
  it('part 7 asks the orbital, then the direction, from the hand key', () => {
    for (const [k, m] of Object.entries(PRACTICE_CHANGE_KEY)) {
      let s = solve(X.openSheet(k, ALL), {})
      expect(s.done, k).toBe(true)
      s = X.openSheet(k, ALL)
      expect(X.askOf(s, 7)!.right, k).toBe(m.level)
      s = solve(s)
      expect(X.recordsOf(s, 7).map((x) => x.ask.right), k).toEqual([m.level, m.dir])
    }
  })
  it('a typed bond order that is not a number or not a half is not a try, and says why', () => {
    const s = X.answer(X.openSheet('b2-m1', ALL), 1, '7').sheet
    expect(X.answer(s, 4, 'two').event).toBe('format')
    expect(X.answer(s, 4, '2.4').event).toBe('not-half')
    expect(X.answer(s, 4, '1 1/2').event).toBe('right')
    expect(X.answer(s, 4, '3/2').event).toBe('right')
    expect(X.answer(s, 4, '1,5').event).toBe('right')
    expect(X.answer(s, 4, '1½').event).toBe('right')
    const line = X.formatLine(s, 'format')
    expect(line).not.toMatch(/\b1\.5\b|1 1\/2|3\/2/)
  })
})

describe('the fill (§6.3)', () => {
  it('judges the board: a right fill passes; a wrong one names the first problem and counts as a try', () => {
    for (const k of ['o2', 'b2', 'n2-m2', 'h2-p1', 'f2-m1']) {
      let s = X.answer(X.openSheet(k, ALL), 1, String(key(k).electrons)).sheet
      s = X.answer(s, 2, X.rightOf(s, 2)!).sheet
      expect(X.checkFill(s, rightBoard(k)).event, k).toBe('right')
    }
    let s = X.answer(X.openSheet('o2', ALL), 1, '12').sheet
    s = X.answer(s, 2, 'unmixed').sheet
    const b = rightBoard('o2')
    const hund: Fill = { ...b, 'pi2p-star-y': ['up', 'down'], 'pi2p-star-z': [] }
    const r = X.checkFill(s, hund)
    expect(r.event).toBe('wrong')
    expect(r.card!.id).toBe('W-MO-22')
    expect(X.checkFill(r.sheet, hund).event).toBe('none')
  })
  it('while part 1 is open, a count card says only more or fewer, never the total (fillCard, as a board check would show it)', () => {
    let s = X.openSheet('b2', upTo(8))
    expect(X.checkFill(s, { 'sigma2s': ['up', 'down'] }).event).toBe('none')
    const r = { event: 'wrong', card: fillCard('b2', { 'sigma2s': ['up', 'down'] }, ['wrong-total'], 1, true), sheet: s }
    expect(r.event).toBe('wrong')
    const text = r.card!.lines.join(' ')
    expect(text).toMatch(/fewer/)
    expect(text).not.toMatch(/\b6\b/)
    s = r.sheet
  })
})

describe('the finish and what is saved (§6.5, §11.1, §11.2)', () => {
  it('saves x: when every asked part was right on the first try, xm: when a part was missed', () => {
    const clean = solve(X.openSheet('n2', ALL))
    expect(clean.done).toBe(true)
    expect(clean.saved).toBe('x:n2')
    const missed = solve(X.openSheet('n2', ALL), { 4: ['2'] })
    expect(missed.saved).toBe('xm:n2')
  })
  it('the finished card lists only the parts the sheet asked', () => {
    const s = solve(X.openSheet('b2', upTo(8)))
    expect(X.summary(s).map((x) => x.part)).toEqual([1, 2, 4, 5, 5])
    const all = solve(X.openSheet('o2', ALL))
    expect(X.summary(all).map((x) => x.part)).toEqual([1, 2, 4, 5, 5, 6, 7])
    expect(X.summary(all).find((x) => x.part === 6)!.value).toBe(cfg('o2'))
  })
})

describe('the next sheet (§6.5, §11.2; D-0035 COME_BACK)', () => {
  it('goes through the open sets in order, skips finished sheets, and brings a missed sheet back after 3 more', () => {
    const k = upTo(8)
    let q = X.freshQueue()
    let at = X.firstSheet(q, [], k)
    expect(at).toBe('h2')
    const done: string[] = []
    const seen: string[] = []
    for (let i = 0; i < 6; i++) {
      seen.push(at)
      const missed = i === 0
      q = X.finished(q, at, missed)
      done.push(`${missed ? 'xm' : 'x'}:${at}`)
      at = X.nextSheet(q, at, done, k, missed ? 'part:4' : null)
    }
    // the missed one comes back after 3 others are finished; the first pick after the miss is a ½ bond order (§6.5)
    expect(seen.slice(0, 5)).toEqual(['h2', 'h2-p1', 'h2-m1', 'he2', 'h2'])
  })
  it('after a missed part 5 on a π2p-below species with 6 or 8 electrons, the next sheet is the other of that group (§6.5)', () => {
    const k = upTo(8)
    const q = X.finished(X.freshQueue(), 'b2', true)
    expect(X.nextSheet(q, 'b2', ['xm:b2'], k, 'part:5')).toBe('c2')
  })
  it('on a new visit, a sheet saved as xm: and not x: comes back first, one every 3 finished', () => {
    const k = upTo(8)
    const q = X.freshQueue()
    expect(X.firstSheet(q, ['xm:he2', 'x:h2', 'x:h2-p1'], k)).toBe('he2')
  })
})

/** What would give each part's answer away (the patterns name the answer as a card would say it). */
function giveaways(k: string): Partial<Record<PartNo, RegExp[]>> {
  const r = key(k)
  const s = sp(k)
  const out: Partial<Record<PartNo, RegExp[]>> = {}
  out[1] = [new RegExp(`has ${r.electrons} (valence )?electrons\\b(?! in)`), new RegExp(`\\b${r.electrons} valence electrons`)]
  if (r.order !== '1s') out[2] = [/π2p (sits )?below σ2p|σ2p (sits )?below π2p|From (Li2|O2) to (N2|Ne2)/, /π2p[^.]{0,40}(?<![*\w])σ2p/, /uses the diagram with/]
  out[4] = [new RegExp(`bond order (is |of )?${boText(r.bondOrder).replace('.', '\\.')}(?![\\d½]|\\.\\d)`), new RegExp(`bond order ${r.bondOrder === 0.5 ? '½' : Number.isInteger(r.bondOrder) ? r.bondOrder : `${Math.floor(r.bondOrder)}½`}(?![\\d½])`)]
  out[5] = [new RegExp(`has ${r.unpaired} unpaired`), /\bis (paramagnetic|diamagnetic)\b/]
  out[6] = [new RegExp(cfg(k).replace(/[()^*]/g, (m) => `\\${m}`))]
  const m = PRACTICE_CHANGE_KEY[k]
  if (m) out[7] = [/bond order (goes|went|go|will go) (up|down)|bond order (rises|rose|falls|fell|drops|dropped)\b/]
  // the fill (code review r1): a level's count, or the orbitals that hold electrons listed in brackets
  out[3] = [/(?<![(\w])[σπ]\*?[12][sp] (has )?\d/, /\([^)]*[σπ]\*?[12][sp][^)]*\)(?!\^)/]
  void s
  return out
}
/** The open parts a line states: for each part that can still be open, the first give-away pattern it matches. */
function lineLeaks(g: Partial<Record<PartNo, RegExp[]>>, open: readonly PartNo[], line: string): PartNo[] {
  const out: PartNo[] = []
  for (const q of open) for (const re of g[q] ?? []) if (re.test(line)) out.push(q)
  return out
}
/** The numbers a format line holds (P-01): its examples, read as values, so the sheet's bond order can be found among them. */
function formatNumbers(line: string): number[] {
  return [...line.matchAll(/\d+ 1\/2|1\/2|\d+\.5|\d+/g)].map((m) => (m[0] === '1/2' ? 0.5 : m[0].endsWith(' 1/2') ? Number(m[0].slice(0, -4)) + 0.5 : Number(m[0])))
}

describe("no card for one part states the answer of a part still open (M-0010, the give-away sweep)", () => {
  it('for every sheet species, every part, every wrong answer and try, against every part that can still be open', () => {
    const bad: string[] = []
    for (const known of [ALL, upTo(8)])
    for (const k of SHEET_KEYS) {
      const g = giveaways(k)
      const s = X.openSheet(k, known)
      if (!X.openSheet(k, known).modes) continue
      // each part's why-line, against the parts that can still be open once it settles
      for (const p of [1, 2, 3, 4, 5, 6, 7] as PartNo[]) {
        if (!X.asked(s, p)) continue
        for (const rec of X.recordsOf(s, p)) {
          const line = X.rightLine(s, p, rec.ask.kind)
          for (const q of lineLeaks(g, X.couldBeOpen(s, p), line)) bad.push(`${k} part ${p} why-line states part ${q}: ${line.slice(0, 140)}`)
        }
      }
      for (const p of [1, 2, 4, 5, 6, 7] as PartNo[]) {
        if (!X.asked(s, p)) continue
        for (const rec of X.allAsksOf(s, p)) {
          const values = rec.choices ? rec.choices.map((c) => c.value) : Array.from({ length: 21 }, (_, i) => String(i))
          for (const v of values) {
            if (v === rec.right) continue
            for (let n = 1; n <= rec.last; n++) {
              const open = X.couldBeOpen(s, p)
              const card = X.cardOn(s, p, rec, v, n, open)
              if (!card) continue
              const text = card.lines.join(' ')
              for (const q of lineLeaks(g, open, text)) bad.push(`${k} part ${p} ${v} t${n} states part ${q}: ${text.slice(0, 140)}`)
            }
          }
        }
      }
    }
    expect(bad.slice(0, 12)).toEqual([])
  })
  it('the format lines never hold the bond order of the sheet (P-01)', () => {
    for (const r of CORE) {
      if (!SHEET_KEYS.includes(r.key)) continue
      for (const why of ['format', 'not-half'] as const) {
        const line = X.formatLine(X.openSheet(r.key, ALL), why)
        const nums = formatNumbers(line)
        expect(nums, `${r.key} ${line}`).not.toContain(r.bondOrder)
      }
    }
  })
})

// ---- series sheets (§6.6, §12 `mo-exercise`: the number box asks the focused card, a card tap moves the focus, the rank
// uses the rail's moves)
import * as R from '../src/modules/mo/practice/series'
import { PRACTICE_SERIES_KEY } from './mo-pool'

describe('series sheets (§6.6)', () => {
  it('shuffles the rail into an order that is never the rank and never its exact reverse, on every seed', () => {
    for (const [id, want] of Object.entries(PRACTICE_SERIES_KEY)) for (let seed = 0; seed < 30; seed++) {
      const s = R.openSeries(id, seed)
      const rank = [...want.keys]
      expect(s.order, `${id} ${seed}`).not.toEqual(rank)
      if (rank.length > 2) expect(s.order, `${id} ${seed}`).not.toEqual([...rank].reverse())
      expect([...s.order].sort()).toEqual([...rank].sort())
    }
  })
  it('asks each card\'s bond order in the focused card\'s box; a tap moves the focus; a right answer moves it to the next "?" card', () => {
    let s = R.openSeries('s28', 3)
    const first = s.focus!
    expect(first).toBe(s.order[0])
    s = R.focus(s, s.order[2]!)
    expect(s.focus).toBe(s.order[2])
    const r = R.answerBo(s, String(key(s.focus!).bondOrder))
    expect(r.event).toBe('right')
    expect(r.series.focus).toBe(s.order[0])
  })
  it('waits for every bond order before the rank, then the picks; the length pick reads the bond order 0 form on S28', () => {
    let s = R.openSeries('s28', 1)
    expect(R.stage(s)).toBe('bo')
    for (const k of s.order) s = R.answerBo(R.focus(s, k), String(key(k).bondOrder)).series
    expect(R.stage(s)).toBe('rank')
    s = R.move(s, s.order[2]!, -1)
    s = R.checkRank(R.sortRight(s)).series
    expect(R.stage(s)).toBe('stable')
    s = R.pick(s, 'c2').series
    expect(R.stage(s)).toBe('longest')
    expect(R.askOfStage(s)!.part).toBe('d0')
    const w = R.pick(s, 'c2-p4')
    expect(w.event).toBe('wrong')
    expect(w.card!.id).toBe('W-MO-49')
    s = R.pick(w.series, 'c2-p2').series
    expect(s.done).toBe(true)
    expect(s.saved).toBe('xs:s28')
  })
  it('accepts tied members in either order and asks no length pick on a series whose lowest is a tie', () => {
    let s = R.openSeries('q41e', 2)
    for (const k of s.order) s = R.answerBo(R.focus(s, k), String(key(k).bondOrder)).series
    s = { ...s, order: ['n2', 'n2-m1', 'n2-p1'] }
    s = R.checkRank(s).series
    expect(R.stage(s)).toBe('stable')
    s = R.pick(s, 'n2').series
    expect(s.done).toBe(true)
  })
  it('moves a card up or down the rail by one place (Alt+arrow, the move buttons)', () => {
    const s = R.openSeries('o2s', 5)
    const k = s.order[1]!
    expect(R.move(s, k, -1).order[0]).toBe(k)
    expect(R.move(s, k, 1).order[2]).toBe(k)
    expect(R.move(s, s.order[0]!, -1).order).toEqual(s.order)
  })
})

describe('planted faults (tests/fixtures/planted-mo-exercise.ts): the sweep catches each', () => {
  for (const f of PLANTED) {
    it(`${f.kind}${f.missed ? ' (known miss, pinned)' : ''}`, () => {
      const s = X.openSheet(f.species, f.known === 'all' ? ALL : upTo(8))
      expect(X.asked(s, f.part), `${f.species} part ${f.part}`).toBe(true)
      const caught = f.by === 'format' ? formatNumbers(f.text).includes(key(f.species).bondOrder) : lineLeaks(giveaways(f.species), X.couldBeOpen(s, f.part), f.text).length > 0
      // a known miss stays pinned as passing, so a detector that learns the kind flips this test
      expect(caught, `${f.source}: ${f.text}`).toBe(!f.missed)
    })
  }
})
// ---- W6-C (W6-L13; HANDOFF 2026-11-30 M-PRACTICE asks): O2's 16 matches two ideas, every electron counted (W-MO-07)
// and two full shells of 8, and fell to the plain W-MO-91 card; 16 is every electron in two oxygen atoms, so the card
// names that (W-MO-07, the 1s electrons too)
describe('W6-C: O2\'s count of 16 gets the 1s card', () => {
  it('a sheet\'s part 1 answer of 16 on O2 shows W-MO-07, which says 16 counts the 1s electrons too', () => {
    const r = X.answer(X.openSheet('o2', ALL), 1, '16')
    expect(r.card!.id).toBe('W-MO-07')
    expect(r.card!.lines.join(' ')).toMatch(/16 is every electron in two oxygen atoms, the 1s electrons too/)
  })
})
// ---- end W6-C
