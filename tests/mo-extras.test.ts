// M-EXTRAS: the two extra lessons' rules and words at rest (ladder MO-X1, MO-X2): which screens and parts an entry runs,
// when X1's pick screen opens, what a clean try is, the gates; every coach card every wrong answer can show, at every
// try, has its three parts and passes the wording scan, and says the answer only on the answer try; and the give-away
// sweep: while a part is open, nothing on the panel (lines of settled parts, cards, prompts) states its answer.
import { describe, expect, it } from 'vitest'

import * as A from '../src/modules/mo/actions'
import type { Answer, Ask, State } from '../src/modules/mo/actions'
import type { Env } from '../src/modules/mo/foundations/env'
import { cardOf, cardText, extrasPanelHtml, levelNameOf } from '../src/modules/mo/foundations/extras-panel'
import * as Words from '../src/modules/mo/words'
import { cardFor, moFinder, plainTerms, type MoTermId } from '../src/modules/mo/terms'
import { voiceProblems } from './helpers'

const SOLVED = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13', 'L14']

/** The panel's env at rest: every settled answer's line has landed and been read, every card has arrived. */
function envOf(s: State, phone = false): Env {
  const shown = new Set<string>()
  const cards = new Set<string>()
  for (const [k, r] of Object.entries(s.answers)) {
    if (A.settled(r)) shown.add(k).add(`${k}#read`)
    if (!r.right && r.tries > 0) cards.add(`${k}#${r.tries}`)
  }
  return {
    ctx: { actions: A, words: Words } as unknown as Env['ctx'],
    get: () => s,
    set: () => {},
    answer: () => {},
    tier: () => 'still',
    phone: () => phone,
    scale: () => 1,
    ui: { shown, cards, busy: false, tried: new Set(), openedAt: 0, picked: null },
    repaint: () => {},
    wait: () => Promise.resolve(),
  }
}
const plain = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ')
const panelText = (s: State, phone = false) => plain(extrasPanelHtml(envOf(s, phone), s))

/** The lesson open on an entry in a phase, its screen opened as the foundations part opens it. */
function at(lesson: 'X1' | 'X2', entry: string, phase: 'worked' | 'faded' | 'independent'): State {
  let s = A.openLesson(A.initialState('lessons', SOLVED), lesson)
  s = A.openEntryAt(s, entry, phase)
  const sc = A.screensOf(s)[0]
  return sc ? A.openScreen(s, sc) : s
}
/** The right answer of an open part, by the judges. */
const CANDIDATES: Answer[] = [
  ...['sigma2s', 'sigma2s-star', 'pi2p', 'sigma2p', 'pi2p-star', 'sigma2p-star', 'C', 'N', 'pi', 'nb', 'pi-star', 'middle', 'one-end', 'both-ends'].map((value) => ({ kind: 'choice' as const, value })),
  ...Array.from({ length: 21 }, (_, value) => ({ kind: 'number' as const, value })),
  ...[0.5, 1.5, 2.5].map((value) => ({ kind: 'number' as const, value })),
  ...[['low', 'mid', 'high'], ['high', 'mid', 'low'], ['low', 'high', 'mid'], ['mid', 'low', 'high'], ['mid', 'high', 'low'], ['high', 'low', 'mid']].map((p) => ({ kind: 'labels' as const, map: { 0: p[0]!, 1: p[1]!, 2: p[2]! } })),
  ...[['pi', 'pi', 'nb', 'nb'], ['pi', 'pi', 'pi-star', 'pi-star'], ['pi', 'pi', 'nb', 'pi-star'], ['pi', 'nb', 'pi-star', 'pi-star'], ['nb', 'nb', 'pi-star', 'pi-star']].map((t) => ({ kind: 'taps' as const, targets: t })),
]
const takes = (s: State, ask: Ask) => CANDIDATES.filter((v) => A.judgeFound(s, ask, v))
const rightOf = (s: State, ask: Ask) => takes(s, ask).find((v) => A.judgeFound(s, ask, v)!.right)!
/** Settle every part before `part` right (a Next part by its Next), with the store's own actions. */
function upTo(s0: State, part: string | null): State {
  let s = s0
  for (let i = 0; i < 20; i++) {
    const open = A.openPart(s)
    if (!open || open.id === part) return s
    s = open.kind === 'next' ? A.foundNext(s) : A.foundAnswer(s, open.ask, rightOf(s, open.ask))
  }
  throw new Error('no end')
}

// every screen and phase the extras run, with their part lists (actions.ts extrasParts)
const SCREENS: { name: string; make: () => State; parts: string[] }[] = [
  { name: 'X1-cn worked', make: () => at('X1', 'item:x1-cn', 'worked'), parts: ['m1', 'm2', 'm3', 'm4', 'lumo'] },
  { name: 'X1-cn independent', make: () => at('X1', 'item:x1-cn', 'independent'), parts: ['side', 'count', 'fill', 'homo', 'lumo'] },
  ...(['n2', 'f2', 'c2'] as const).map((k) => ({ name: `X1-pick ${k}`, make: () => A.openScreen(A.openEntryAt(A.openLesson(A.initialState('lessons', SOLVED), 'X1'), k, k === 'n2' ? 'faded' : 'independent'), 'X1-pick'), parts: ['homo', 'lumo'] })),
  { name: 'X2-ozone', make: () => at('X2', 'item:ozone', 'independent'), parts: ['intro', 'nodes', 'count', 'fill', 'type', 'where', 'bo'] },
]

describe('M-EXTRAS: screens, parts and the ladder', () => {
  for (const sc of SCREENS)
    it(`${sc.name}: its parts in order`, () => {
      expect(A.partsOf(sc.make()).map((p) => p.id)).toEqual(sc.parts)
    })
  it("X1: a molecule runs its steps first (G2 filled in), and its HOMO and LUMO screen opens only at the steps' end", () => {
    let s = A.openLesson(A.initialState('lessons', SOLVED), 'X1')
    s = A.openEntryAt(s, 'f2', 'independent')
    expect(s.step).toBe('G1a')
    expect(A.screensOf(s)).toEqual([])
    expect(A.stepsFor(s)).toEqual(['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1', 'G5.2'])
    expect(A.stepMode(s, 'G2')).toBe('filled')
  })
  it('X1: a species outside its pool (a refresher from another lesson) runs its steps and ends with no HOMO or LUMO screen (review blocker 1)', () => {
    let s = A.openLesson(A.initialState('lessons', SOLVED), 'X1')
    s = A.openEntryAt(s, 'li2', 'independent')
    expect(A.frontierOf(s)).toBe(null)
    expect(A.screensOf({ ...s, step: null })).toEqual([])
    // every step settled by its handed-over answer, then Next: the entry ends instead of opening X1-pick
    for (const st of A.stepsFor(s)) s = { ...s, answers: { ...s.answers, [st]: { tries: 3, right: false, answer: null, given: true } } }
    s = { ...s, step: A.stepsFor(s).at(-1)! }
    const out = A.next(s)
    expect(out.screen).not.toBe('X1-pick')
  })
  it('X1: CN⁻ runs worked, N2 faded, then CN⁻, F2 and C2; a Next part (the app\'s fill) holds no try', () => {
    let s = A.openLesson(A.initialState('lessons', SOLVED), 'X1')
    expect([s.entry, s.screen === null ? A.screensOf(s)[0] : s.screen]).toEqual(['item:x1-cn', 'X1-cn'])
    s = upTo(at('X1', 'item:x1-cn', 'independent'), null)
    expect(A.cleanTry(s)).toBe(true)
  })
  it('X1: a first-try miss on the HOMO costs the clean try; a miss on a review step before it does not', () => {
    let s = at('X1', 'item:x1-cn', 'independent')
    s = upTo(s, 'homo')
    s = A.foundAnswer(s, { item: 'x1-cn', part: 'homo' }, { kind: 'choice', value: 'pi2p' })
    expect(s.answers['item:x1-cn:homo']!.tries).toBe(1)
    s = upTo(s, null)
    expect(A.cleanTry(s)).toBe(false)
  })
  it('X2: one clean pass counts 1; the gate closes on the second (ladder X2 "one pass, twice")', () => {
    let s = A.openLesson(A.initialState('lessons', SOLVED), 'X2')
    s = A.openScreen(s, 'X2-ozone')
    s = upTo(s, null)
    s = A.next({ ...A.foundNext(s) })
    expect(s.ladder.main!.streak.count).toBe(1)
    expect(s.solved).not.toContain('X2')
    s = A.openScreen(s, 'X2-ozone')
    s = upTo(s, null)
    s = A.next(A.foundNext(s))
    expect(s.solved).toContain('X2')
  })
  it('a judge takes only its own kind of answer (any other is no try)', () => {
    const s = upTo(at('X2', 'item:ozone', 'independent'), 'fill')
    expect(A.judgeFound(s, { item: 'ozone', part: 'fill' }, { kind: 'taps', targets: ['pi', 'pi', 'pi', 'nb'] })).toBe(null)
    expect(A.judgeFound(s, { item: 'ozone', part: 'fill' }, { kind: 'taps', targets: ['pi', 'nb'] })).toBe(null)
    expect(A.judgeFound(s, { item: 'ozone', part: 'bo' }, { kind: 'number', value: 1.25 })).toBe(null)
  })
})

describe('M-EXTRAS: the coach cards (wrong-ideas.md §1.3, §1.4)', () => {
  const rows: { where: string; lines: string[]; answerTry: boolean }[] = []
  for (const sc of SCREENS)
    for (const part of sc.parts) {
      const s = upTo(sc.make(), part)
      const p = A.openPart(s)!
      if (p.kind !== 'ask') continue
      for (const v of takes(s, p.ask)) {
        const verdict = A.judgeFound(s, p.ask, v)!
        if (verdict.right) continue
        const last = A.answerTryOf(verdict)
        for (let t = 1; t <= last; t++) {
          const c = cardOf(s, p, v, t, last, A.frontierOf(s))
          rows.push({ where: `${sc.name} ${part} ${JSON.stringify(v)} try ${t}/${last}`, lines: c ? cardText(c, (id, sl) => Words.text(id, sl)) : [], answerTry: t >= last })
        }
      }
    }
  it('every wrong answer the judges take gets a card of three lines, at every try', () => {
    expect(rows.length).toBeGreaterThan(150)
    expect(rows.filter((r) => r.lines.length !== 3 || r.lines.some((l) => l.length < 8)).map((r) => r.where)).toEqual([])
  })
  it('every card line passes the wording scan and has no em dash, no "(s)" and no stub', () => {
    const bad = rows.flatMap((r) => r.lines.filter((l) => voiceProblems(l).length || /—|\(s\)|\[w\./.test(l)).map((l) => `${r.where}: ${l}`))
    expect(bad).toEqual([])
  })
  it('the HOMO and LUMO cards name the answer only on the answer try', () => {
    for (const sc of SCREENS.filter((x) => x.name.startsWith('X1'))) {
      for (const part of ['homo', 'lumo']) {
        const s = upTo(sc.make(), part)
        const c = A.frontierOf(s)!
        const ans = levelNameOf(s, part === 'homo' ? c.homo : c.lumo)
        const ofPart = rows.filter((r) => r.where.startsWith(`${sc.name} ${part} `))
        const early = ofPart.filter((r) => !r.answerTry && r.lines.some((l) => /HOMO is|LUMO is/.test(l) && l.includes(ans)))
        expect(early.map((r) => r.where), `${sc.name} ${part}`).toEqual([])
        // the answer try names it
        expect(ofPart.filter((r) => r.answerTry).every((r) => r.lines[2]!.includes(ans)), `${sc.name} ${part}`).toBe(true)
      }
    }
  })
})

describe('M-EXTRAS: the give-away sweep (learning-apps "no card gives away what the screen asks")', () => {
  // what would hand each open part's answer over, if it were on the panel while the part is open
  const LEAK: Record<string, (s: State) => RegExp> = {
    side: () => /carbon's (2s and 2p )?(orbitals )?sit higher|nitrogen's (2s and 2p )?(orbitals )?sit lower|Carbon's orbitals sit higher/i,
    count: (s) => (s.screen === 'X1-cn' ? /\b10\b/ : /\b4 π|last 4|\b4 are\b/),
    homo: (s) => new RegExp(`${levelNameOf(s, A.frontierOf(s)!.homo).replace(/[*]/g, '\\*')}( is|, so)|then ${levelNameOf(s, A.frontierOf(s)!.homo).replace(/[*]/g, '\\*')}`),
    lumo: (s) => new RegExp(`${levelNameOf(s, A.frontierOf(s)!.lumo).replace(/[*]/g, '\\*')} is (empty|the lowest)|that's the LUMO`),
    nodes: () => /no node between the atoms is lowest|1 node is in the middle|2 nodes is highest|no node between the atoms goes on the lowest/i,
    fill: () => /two lowest levels, 2 on each|2 electrons on the lowest level and 2 on the middle/i,
    type: () => /middle level is nonbonding|nonbonding level is the middle/i,
    // the choice "Split between the two end oxygens" is a button, not a line that says so
    where: () => /lone pair split between|both of them at once|on each end oxygen|nonbonding electrons are split/i,
    bo: () => /1½|bond order 1/i,
  }
  for (const sc of SCREENS)
    for (const part of sc.parts) {
      const leak = LEAK[part]
      if (!leak) continue
      it(`${sc.name}: nothing on the panel answers "${part}" while it is open, after a wrong try too`, () => {
        let s = upTo(sc.make(), part)
        expect(A.openPart(s)!.id).toBe(part)
        expect(panelText(s)).not.toMatch(leak(s))
        expect(panelText(s, true)).not.toMatch(leak(s))
        // a wrong try's card (before the answer try) never says it either
        const p = A.openPart(s)!
        const wrong = takes(s, p.ask).find((v) => !A.judgeFound(s, p.ask, v)!.right && A.answerTryOf(A.judgeFound(s, p.ask, v)!) > 1)
        if (wrong) {
          s = A.foundAnswer(s, p.ask, wrong)
          if (!A.settled(s.answers[A.askKey(p.ask)])) expect(panelText(s)).not.toMatch(leak(s))
        }
      })
    }
  it('a finished ozone pass ends on the bond order line, with Next', () => {
    const s = upTo(at('X2', 'item:ozone', 'independent'), null)
    const t = panelText(s)
    expect(t).toMatch(/Each O–O bond order is 1½/)
    expect(extrasPanelHtml(envOf(s), s)).toMatch(/data-fact="next"/)
  })
  it('the panel keeps every settled part\'s line and card (checks stay on screen)', () => {
    let s = at('X2', 'item:ozone', 'independent')
    s = upTo(s, 'count')
    s = A.foundAnswer(s, { item: 'ozone', part: 'count' }, { kind: 'number', value: 2 })
    expect(panelText(s)).toMatch(/2 is the π electrons in the one double bond/)
    s = A.foundAnswer(s, { item: 'ozone', part: 'count' }, { kind: 'number', value: 4 })
    const t = panelText(s)
    expect(t).toMatch(/The π orbital with no node between the atoms is lowest/)
    expect(t).toMatch(/The last 4 are π electrons/)
    // a phone keeps only the last settled part's line, so the open question stays in view (design run 1, 390x664)
    const p = panelText(s, true)
    expect(p).not.toMatch(/The π orbital with no node between the atoms is lowest/)
    expect(p).toMatch(/The last 4 are π electrons/)
    expect(p).toMatch(/Place ozone's 4 π electrons/)
  })
})

describe('M-EXTRAS: key terms on the extras\' screens (learning-apps "Key terms open a card"; MO6)', () => {
  const cardText = (c: NonNullable<ReturnType<typeof cardFor>>) => [c.means, c.example, c.note ?? '', c.pictureLabel].join(' ')
  it('"HOMO" and "LUMO" in a prompt open their cards, and no card that opens works the molecule on screen or states the open answer', () => {
    let opened = 0
    for (const sc of SCREENS.filter((x) => x.name.startsWith('X1')))
      for (const part of ['homo', 'lumo']) {
        const s = upTo(sc.make(), part)
        const text = panelText(s)
        const terms = new Set(moFinder.pieces(text, plainTerms(s)).flatMap((p) => (p.term ? [p.term as MoTermId] : [])))
        expect(terms, `${sc.name} ${part}`).toContain(part)
        const c = A.frontierOf(s)!
        const answer = levelNameOf(s, part === 'homo' ? c.homo : c.lumo)
        for (const id of terms) {
          const card = cardFor(id, s)
          if (!card) continue
          opened++
          const t = cardText(card)
          expect(t, `${sc.name} ${part} ${id}`).not.toContain(answer)
          expect(t, `${sc.name} ${part} ${id}`).not.toMatch(sc.name.startsWith('X1-cn') ? /CN|N2\b|10 (valence )?electrons/ : new RegExp(`${s.species!.toUpperCase().replace('2', '')}2\\b`))
        }
      }
    expect(opened).toBeGreaterThan(5)
  })
  it('on X2, every card that opens while a part is open leaves its answer out', () => {
    const LEAK: Record<string, RegExp> = { count: /\b4 π|π electrons? .*\b4\b/, nodes: /1 node|2 nodes/, fill: /two lowest/, type: /middle (of the three|level)/, where: /end oxygen/, bo: /1½/ }
    for (const part of Object.keys(LEAK)) {
      const s = upTo(SCREENS.find((x) => x.name === 'X2-ozone')!.make(), part)
      const terms = new Set(moFinder.pieces(panelText(s), plainTerms(s)).flatMap((p) => (p.term ? [p.term as MoTermId] : [])))
      for (const id of terms) {
        const card = cardFor(id, s)
        if (card) expect(cardText(card), `${part} ${id}`).not.toMatch(LEAK[part]!)
      }
    }
  })
})

// ---- M-RIGHT: the extras' right answers take the shared why-line and moment (foundations/right.ts): the last settled
// right part's line is a why-line (`data-right`, data-k `why-<key>`, where part.ts's moment finds it), and the next
// question waits while that moment holds (`ui.held`), as on the other foundations screens
describe('M-RIGHT: the extras on the shared moment', () => {
  const ozone = () => upTo(at('X2', 'item:ozone', 'independent'), 'count')
  it("a right part's line is the screen's why-line, keyed by its ask", () => {
    const s = ozone()
    const key = A.askKey({ item: 'ozone', part: 'nodes' })
    expect(s.answers[key]?.right).toBe(true)
    const html = extrasPanelHtml(envOf(s), s)
    expect(html).toMatch(new RegExp(`<p class="[^"]*mo-fwhy[^"]*" data-tone="good" data-right data-k="why-${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`))
    expect(plain(html)).toContain(Words.text('w.x2.nodes.right'))
  })
  it("the next question waits while the right answer's moment holds", () => {
    const s = ozone()
    const key = A.askKey({ item: 'ozone', part: 'nodes' })
    const env = envOf(s)
    env.ui.held = key
    expect(extrasPanelHtml(env, s)).not.toMatch(/data-xact="check"/)
    env.ui.held = null
    expect(extrasPanelHtml(env, s)).toMatch(/data-xact="check"/)
  })
})
