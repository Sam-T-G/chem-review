// The MO quiz's deck (M-PRACTICE, W5; plan C-practice/practice.md §7, §8, §12 `mo-deck`): the kinds each row may ask
// for the lessons known, the schedule of D-0034 with the "two different kinds" change, the review of known rows across
// visits, order alternation and the new kind's short block, the order pick always followed by an answer the order
// changes (§8.3), and a seeded replay. Answers from the hand key (tests/mo-pool.ts).
import { describe, expect, it } from 'vitest'

import { fill } from '../src/chem/mo'
import * as D from '../src/modules/mo/practice/deck'
import { knownOf, sp, type Known } from '../src/modules/mo/practice/pool'
import { MO_WORKED } from './mo-pool'

const upTo = (n: number): Known => knownOf(Array.from({ length: n + 1 }, (_, i) => `L${i}`))
const key = (k: string) => MO_WORKED.find((r) => r.key === k)!
/** Answers the open question's parts right on the first try. */
const right = (d: D.Deck): D.Deck => {
  let x = d
  for (let i = 0; i < 6 && x.q && !x.q.done; i++) x = D.answer(x, D.rightOf(x)!).deck
  if (x.q && !x.q.done) throw new Error(`a right answer did not finish ${x.q.row} ${x.q.kind}`)
  return x
}
/** Answers the open question's first part wrong once, then the rest right. */
const missOnce = (d: D.Deck): D.Deck => {
  const a = D.openAsk(d)!
  const wrong = a.choices ? a.choices.find((c) => c.value !== a.right)!.value : a.kind === 'tallies' ? '0:0' : a.kind === 'stack' ? a.right.split(',').reverse().join(',') : '99'
  return right(D.answer(d, wrong).deck)
}

describe('the kinds a row asks for the lessons known (§2.6, §7.3)', () => {
  it('opens Read and Bond order at L4, Magnetism and Odd or even at L5, Order and Level order at L9, Configuration at L11, Change and Charge at L12, Compare at L13', () => {
    expect(D.kindsFor('h2', upTo(4)).sort()).toEqual(['bo', 'mistake', 'read'])
    expect(D.kindsFor('h2', upTo(5)).sort()).toEqual(['bo', 'mag', 'mistake', 'paired', 'read'])
    expect(D.kindsFor('b2', upTo(9))).toContain('order')
    expect(D.kindsFor('b2', upTo(9))).toContain('levels')
    expect(D.kindsFor('h2', upTo(9))).not.toContain('levels')
    expect(D.kindsFor('o2', upTo(11))).toContain('config')
    expect(D.kindsFor('o2', upTo(11))).toContain('c2bo')
    expect(D.kindsFor('o2', upTo(11))).not.toContain('change')
    expect(D.kindsFor('o2', upTo(12))).toEqual(expect.arrayContaining(['change', 'charge']))
    expect(D.kindsFor('o2', upTo(13))).toContain('compare')
    expect(D.kindsFor('pair:ss-in', upTo(4)).sort()).toEqual(['pair', 'pair2'])
  })
  it('asks Li2 and Be2 the order only with 5 or more electrons, and before L11 the order only where the count follows', () => {
    expect(D.kindsFor('li2', upTo(11))).not.toContain('order')
    expect(D.kindsFor('be2', upTo(11))).not.toContain('order')
    expect(D.kindsFor('be2', upTo(12))).toContain('order')
    expect(D.kindsFor('f2', upTo(10))).not.toContain('order')
    expect(D.kindsFor('c2', upTo(9))).toContain('order')
  })
})

describe('every question asks only what a known lesson taught (§2.6)', () => {
  it('for every lesson state from L4 to L14 and 400 draws, no kind, row or species opens early, and O2 waits for L10', () => {
    for (let n = 4; n <= 14; n++) {
      const k = upTo(n)
      let d = D.start(D.fresh(k, [], 7 + n), [])
      for (let i = 0; i < 400 && d.q; i++) {
        const q = d.q
        expect(D.kindsFor(q.row, k), `L${n} ${q.row} ${q.kind}`).toContain(q.kind)
        if (q.key) expect(D.speciesFor(q.row, q.kind, k), `L${n} ${q.row} ${q.kind} ${q.key}`).toContain(q.key)
        if (n < 10) expect([q.row, q.key, ...(q.keys ?? [])], `L${n}`).not.toContain('o2')
        d = i % 3 === 0 ? missOnce(d) : right(d)
        d = D.next(d, [])
      }
    }
  })
  it('the order pick is never asked alone on a period 2 species: the count or the configuration follows (§8.3, §3.3 rules 2 and 3)', () => {
    for (let n = 9; n <= 14; n++) {
      const k = upTo(n)
      let d = D.start(D.fresh(k, [], 3), [])
      for (let i = 0; i < 300 && d.q; i++) {
        const q = d.q
        if (q.kind === 'order' && fill(sp(q.key!)).order !== '1s') {
          expect(q.asks.length, `L${n} ${q.key}`).toBe(2)
          expect(['unpaired', 'config']).toContain(q.asks[1]!.ask.kind)
          if (q.asks[1]!.ask.kind === 'unpaired') expect([6, 8]).toContain(key(q.key!).electrons)
        }
        d = D.next(right(d), [])
      }
    }
  })
  it('QT8 on a π2p-below species with 6 or 8 electrons comes up at least once in every 6 magnetism questions once L8 is known (§3.3 rule 4)', () => {
    let d = D.start(D.fresh(upTo(14), [], 11), [])
    let since = 0
    for (let i = 0; i < 600 && d.q; i++) {
      const q = d.q
      if (q.kind === 'mag') {
        const r = key(q.key!)
        since = r.order === 'mixed' && (r.electrons === 6 || r.electrons === 8) ? 0 : since + 1
        expect(since).toBeLessThan(6)
      }
      d = D.next(right(d), [])
    }
  })
})

describe('known and the schedule (§7.4, D-0034)', () => {
  it('a row is known after 2 first-try questions in a row of two different kinds', () => {
    let d = D.start(D.fresh(upTo(14), [], 5), [])
    const row = d.q!.row
    const firstKind = d.q!.kind
    d = right(d)
    expect(d.knownNow).not.toContain(row)
    // force the row again with the same kind: no known
    d = D.ask(d, row, firstKind)
    d = right(d)
    expect(d.knownNow).not.toContain(row)
    const other = D.kindsFor(row, upTo(14)).find((x) => x !== firstKind)!
    d = D.ask(d, row, other)
    d = right(d)
    expect(d.knownNow).toContain(row)
    expect(D.savedIds(d)).toContain(`q:${row}`)
  })
  it('a miss or a second-try right resets the streak and brings the row back after one other question', () => {
    let d = D.start(D.fresh(upTo(14), [], 9), [])
    const row = d.q!.row
    d = missOnce(d)
    expect(d.rows[row]!.streak).toBe(0)
    d = D.next(d, [])
    expect(d.q!.row).not.toBe(row)
    d = D.next(right(d), [])
    expect(d.q!.row).toBe(row)
  })
  it('gives the 7 bond order choices two tries and a two-way pick one', () => {
    const d = D.ask(D.start(D.fresh(upTo(14), [], 1), []), 'o2', 'bo')
    expect(D.openAsk(d)!.choices!.length).toBe(7)
    expect(D.openAsk(d)!.last).toBe(2)
    const m = D.ask(d, 'o2', 'mag')
    const m2 = D.answer(m, D.rightOf(m)!).deck
    expect(D.openAsk(m2)!.last).toBe(1)
  })
  it('never asks the row just asked while another is open, and no two questions in a row of one kind while another kind is open', () => {
    let d = D.start(D.fresh(upTo(14), [], 21), [])
    let last: D.Question | null = null
    for (let i = 0; i < 200 && d.q; i++) {
      if (last) {
        expect(d.q.row === last.row && !d.contrast, `turn ${i}`).toBe(false)
        expect(d.q.kind === last.kind && !d.block && !d.contrast, `turn ${i}`).toBe(false)
      }
      last = d.q
      d = D.next(right(d), [])
    }
  })
  it('replays the same questions from the same seed', () => {
    const run = () => {
      let d = D.start(D.fresh(upTo(14), [], 42), [])
      const out: string[] = []
      for (let i = 0; i < 40 && d.q; i++) {
        out.push(`${d.q.row}:${d.q.kind}:${d.q.key}`)
        d = D.next(right(d), [])
      }
      return out
    }
    expect(run()).toEqual(run())
  })
})

describe('interleaving and spaced return (§8.1, §8.5)', () => {
  it('prefers a molecule row of the other diagram order from the one just asked', () => {
    let d = D.start(D.fresh(upTo(14), [], 13), [])
    let swaps = 0
    let pairs = 0
    let lastOrder: string | null = null
    for (let i = 0; i < 120 && d.q; i++) {
      const q = d.q
      const o = q.key ? fill(sp(q.key)).order : null
      if (o && o !== '1s' && lastOrder && lastOrder !== '1s') {
        pairs++
        if (o !== lastOrder) swaps++
      }
      if (o) lastOrder = o
      d = D.next(right(d), [])
    }
    expect(swaps / pairs).toBeGreaterThan(0.6)
  })
  it('a new kind comes back to back for its first 2 questions (block, then interleave)', () => {
    const d = D.start(D.fresh(upTo(12), [], 4), [])
    expect(d.q!.kind).toBe(d.block?.kind ?? d.q!.kind)
    const k1 = d.q!.kind
    const d2 = D.next(right(d), [])
    expect(['change', 'charge']).toContain(k1)
    expect(d2.q!.kind).toBe(k1)
  })
  it('on a return visit the first 2 questions and then 1 in every 5 come from rows already known', () => {
    const saved = ['q:h2', 'q:he2', 'q:li2']
    let d = D.start(D.fresh(upTo(14), saved, 8), saved)
    const fromKnown: boolean[] = []
    for (let i = 0; i < 12 && d.q; i++) {
      fromKnown.push(['h2', 'he2', 'li2'].includes(d.q.row))
      d = D.next(right(d), saved)
    }
    expect(fromKnown.slice(0, 2)).toEqual([true, true])
    expect(fromKnown.slice(2).filter(Boolean).length).toBeGreaterThanOrEqual(2)
  })
})

// ---- fix round 1 (code review r1: B1, M2, M3, M4)
describe('fix round 1', () => {
  it('B1: with every answer right the quiz ends, at every lesson state from L4 to L14', () => {
    for (let n = 4; n <= 14; n++) {
      let d = D.start(D.fresh(upTo(n), [], 17 + n), [])
      let i = 0
      for (; i < 600 && d.q; i++) d = D.next(right(d), [])
      expect(d.q, `L${n} still asking after ${i}`).toBeNull()
    }
  })
  it('M2: Odd or even on a species with every electron paired is the pick alone and never counts toward known (§3.3 rule 2)', () => {
    let zero = 0
    let some = 0
    for (let seed = 0; seed < 60; seed++) for (const row of ['h2', 'n2', 'c2', 'o2', 'b2']) {
      const [q] = D.build(row, 'paired', upTo(14), seed, 1)
      if (key(q.key!).unpaired === 0) {
        zero++
        expect(q.asks.length, q.key!).toBe(1)
        expect(q.counts, q.key!).toEqual([])
      } else {
        some++
        expect(q.counts, q.key!).toEqual([1])
      }
    }
    expect(zero).toBeGreaterThan(0)
    expect(some).toBeGreaterThan(0)
  })
  it('M3: after a missed compare pick the bond order part is handed over, since the card named it', () => {
    let d = D.start(D.fresh(upTo(14), [], 3), [])
    d = D.ask(d, 'o2', 'compare')
    const a = D.openAsk(d)!
    const wrong = a.choices!.find((c) => c.value !== a.right)!.value
    let out = D.answer(d, wrong)
    for (let i = 0; i < 3 && out.deck.q!.asks[0]!.state === 'open'; i++) out = D.answer(out.deck, a.choices!.find((c) => c.value !== a.right && c.value !== out.deck.q!.asks[0]!.last)?.value ?? a.right)
    if (out.deck.q!.asks[0]!.state === 'open') out = D.answer(out.deck, a.right)
    expect(out.deck.q!.asks[1]!.state).toBe('given')
    expect(out.deck.q!.done).toBe(true)
  })
  it('M4: across seeds and misses, no 6 magnetism questions in a row miss a π2p-below species with 6 or 8 electrons', () => {
    for (let seed = 0; seed < 40; seed++) {
      let d = D.start(D.fresh(upTo(14), [], seed), [])
      let since = 0
      for (let i = 0; i < 300 && d.q; i++) {
        const q = d.q
        if (q.kind === 'mag') {
          const r = key(q.key!)
          since = r.order === 'mixed' && (r.electrons === 6 || r.electrons === 8) ? 0 : since + 1
          expect(since, `seed ${seed}`).toBeLessThan(6)
        }
        d = D.next(i % 3 === 0 ? missOnce(d) : right(d), [])
      }
    }
  })
})

// ---- the quiz's give-away sweep (code review r1 M3): no card on a question's first part states the second part's answer
import { cardFor } from '../src/modules/mo/practice/cards'
import { judge } from '../src/modules/mo/practice/items'

describe("no card on a quiz question's first part states the answer its second part asks (M-0010)", () => {
  const boWords = (x: number) => (x === 0.5 ? '½' : Number.isInteger(x) ? String(x) : `${Math.floor(x)}½`)
  it('for every kind with two parts, on every row, seeds 0 to 9, every wrong first answer and try', () => {
    const bad: string[] = []
    for (const row of ['pair:ss-in', 'h2', 'he2', 'li2', 'be2', 'b2', 'c2', 'n2', 'o2', 'f2', 'ne2'])
      for (const kind of D.kindsFor(row, upTo(14)))
        for (let seed = 0; seed < 10; seed++) {
          const [q] = D.build(row, kind, upTo(14), seed, 1)
          if (q.asks.length < 2) continue
          const a = q.asks[0]!.ask
          const b = q.asks[1]!.ask
          // what would state the second part's answer
          const re: RegExp[] =
            b.kind === 'bo' ? [new RegExp(`bond order (is |of )?${boWords(Number(b.right))}(?![\\d½])`), new RegExp(`'s is ${boWords(Number(b.right))}(?![\\d½])`)]
            : b.kind === 'unpaired' ? [new RegExp(`has ${b.right} unpaired`), new RegExp(`${b.right} unpaired electrons? (is|are)`)]
            : b.kind === 'magnetism' ? [new RegExp(`is ${b.right}\\b`)]
            : b.kind === 'dir' ? [new RegExp(`bond order ${b.right === 'up' ? 'goes up' : 'goes down'}`)]
            : b.kind === 'rule' ? [new RegExp(`break[s]? the rule`)]
            : b.kind === 'config' ? [new RegExp(b.right.replace(/[()^*]/g, (m) => `\\${m}`))]
            : []
          const values = a.choices ? a.choices.map((c) => c.value) : a.kind === 'tallies' ? ['0:0', '1:1', `${b.right}:0`] : []
          for (const v of values) {
            if (v === a.right) continue
            const vd = judge(a, v)
            if (vd.right) continue
            for (let n = 1; n <= a.last; n++) {
              // a compare pick settled after a miss hands its bond order part over (M3), so its last card may name it
              if (kind === 'compare' && n >= a.last) continue
              const text = cardFor(a, v, vd, n).lines.join(' ')
              for (const r of re) if (r.test(text)) bad.push(`${row} ${kind} ${q.key ?? ''} ${v} t${n}: ${text.slice(0, 140)}`)
            }
          }
        }
    expect(bad.slice(0, 10)).toEqual([])
  })
})
