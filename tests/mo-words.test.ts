// The MO module's words (plan platform.md §9.1 `tests/mo-words.test.ts` row), W4a part: the signatures of
// src/modules/mo/words.ts, every row through voiceProblems() and copy.md's list (MO-PLAN §6.5), and the notation
// rule (DS §2.2, §7.5: indices and charges are <sub>/<sup> markup, never Unicode superscripts). The coach-card
// half (every card for every idea id of wrong-ideas.md, cards true per species, no card naming the next answer)
// comes with coach.ts in W4b (M-GUIDED).
import { describe, expect, it } from 'vitest'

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
// M-FOUND (W4b, fix round 1 of plan/reviews/w4b-mfound-learning.md): the foundations cards. Every card a foundations
// screen can show, for every wrong answer and every try up to and including the answer try, rendered the way the panel
// renders it (coach.ts cardText), swept against the answers still open on its screen (learning-apps "no card gives away
// what the screen asks"). A final card is allowed only where the item has one try. The answer try is swept against the
// other parts still open (F2-6's next count, F1-I's node). L6's answer rows are checked true for the pair on screen.
// The detector catches each kind the review planted, proved below with one planted line per kind.
import { atomBoxes as fAtomBoxes, fill as fFill, MO_ATOMS as F_ATOMS, parseMoKey as fParse, type AtomBox as FBox, type AtomFill as FFill, type MoAtom as FAtom } from '../src/chem/mo'
import { answerTryOf, FOUND_JUDGES, initialState as fInit, P_PAIRS, pFive, type Answer as FAnswer, type Ask as FAsk, type PPair } from '../src/modules/mo/actions'
import { cardText, foundCoach, type FoundCase } from '../src/modules/mo/foundations/coach'

type FOpen = { what: string; re: RegExp }
const WORDS_N = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
/** A number standing alone, as a digit or a word (and "a pair" for 2). */
const fNum = (n: number) => `(?:(?<![\\dA-Za-z½^.σπ*/])${n}(?![\\d½A-Za-z])|\\b${WORDS_N[n] ?? 'NONE'}\\b${n === 2 ? '|\\ba pair of\\b' : ''})`
type FSeen = { where: string; text: string; open: FOpen[]; final: boolean; answerTry: number; gives: boolean }

/** The open answers that never change on a screen, by kind (review §4's planted kinds). */
const KIND = {
  /** kind 3: the candidates listed as axis letters */
  axes: { what: 'axis letters', re: /\b(x|y|z)\b|\bx, y,? (or|and) z\b|\bpicture [ABC]\b/ },
  /** kind 4: the right pick named with "make" (the setup's orbital) */
  makes: (name: string): FOpen => ({ what: `makes ${name}`, re: new RegExp(`\\b(makes?|gives?|forms?|is) (an? )?${name.replace('*', '\\*')}(?!\\*)`) }),
  /** kind 8: the out-equals-in rule beside the prompt's own number */
  rule: { what: 'one out for each in', re: /one (molecular orbital )?(out )?for each|gives one molecular orbital|each atomic orbital that combines gives one|out equals in/ },
  /** kind 2: a count confirmed through its parts (each atom brings n, and there are two atoms) */
  parts: (per: number): FOpen => ({ what: `each brings ${per}`, re: new RegExp(`each (one |atom |hydrogen atom |helium atom )?brings (its |only )?${fNum(per)}`) }),
}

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
    const open = [{ what: `${el} has ${v}`, re: new RegExp(`(has|have|is|are) (only )?${fNum(v)}( valence)?\\b(?! (is|are) in)|${fNum(v)} valence|${fNum(v)} electrons? in (its |the )?(outer|1s|2s)|both in`) }]
    for (let a = 0; a <= 10; a++) {
      if (el === 'O') out.push(...fSweep({ screen: 'F0-2', part: '', given: a, atom: el }, { item: 'valence-O' }, { kind: 'number', value: a }, open))
      out.push(...fSweep({ screen: 'F0-4', part: '', given: a, atom: el }, { item: `valence-${el}` }, { kind: 'number', value: a }, open))
    }
  }
  for (const el of ['B', 'C', 'N', 'O', 'F', 'Ne'] as FAtom[]) {
    const z = F_ATOMS[el].z
    const put = (counts: number[]): FFill => Object.fromEntries((['1s', '2s', '2p-x', '2p-y', '2p-z'] as FBox[]).map((b, i) => [b, counts[i] === 0 ? [] : counts[i] === 1 ? ['up'] : ['up', 'down']]))
    const open = [{ what: `${el}'s boxes`, re: /one 2p box gets a pair and the other|one in each 2p box|each 2p box gets one|2 in 1s, 2 in 2s/ }]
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
  for (const h of ['above', 'at']) out.push(...fSweep({ screen: 'F2-1', part: 's', given: h }, { screen: 'F2-1', part: 's' }, { kind: 'choice', value: h }, [{ what: 'σ1s goes below', re: /σ1s (goes |sits |is )?(below|lower)|below the 1s/ }]))
  for (const t of ['sigma1s', '1s-left']) out.push(...fSweep({ screen: 'F2-2', part: 'q1', given: t }, { screen: 'F2-2', part: 'q1' }, { kind: 'choice', value: t }, [{ what: 'σ*1s has the node', re: /σ\*1s (is the orbital with|has) (a|the) node/ }]))
  for (const t of ['sigma1s', 'sigma1s-star']) out.push(...fSweep({ screen: 'F2-2', part: 'q2', given: t }, { screen: 'F2-2', part: 'q2' }, { kind: 'choice', value: t }, [{ what: 'its own 1s', re: /own 1s orbital|tap (a|either) 1s/i }]))
  // F1-I Q1 on an opposite-sign item: its card must not say where the node is (Q2 is open after it, review B7)
  for (const setup of ['anti-l', 'anti-r']) out.push(...fSweep({ screen: 'F1-I', part: 'q1', given: 'bonding' }, { item: 'F1-I', part: 'q1' }, { kind: 'choice', value: 'bonding' }, [], setup, [{ what: 'the node is halfway', re: /halfway|between the (two )?nuclei|in the middle|midpoint|middle of the line/ }]))
  // F1-6's count card, swept against the label sort still to come (code review 5)
  out.push(...fSweep({ screen: 'F1-6', part: 'count', given: '1' }, { screen: 'F1-6', part: 'count' }, { kind: 'choice', value: '1' }, [], '', [{ what: 'where the node or density label goes', re: /\b(node|density|bonding|antibonding)( label)? (goes|belongs|sits|is|lands) (on|with|in|under)\b|\b(added|flipped|in-phase|out-of-phase) (picture|orbital|one) (is|gets|has|takes)\b|\b(added|flipped|in-phase|out-of-phase)[^.]*\b(bonding|antibonding|node)\b/i }]))
  // F2-L's label cards, each swept against the other label still open (code review 5)
  out.push(...fSweep({ screen: 'F2-L', part: 'labels', given: { s: 'high' } as never, label: 's' }, { screen: 'F2-L', part: 'labels' }, { kind: 'labels', map: { s: 'high' } }, [], '', [{ what: 'σ*1s goes on the higher line', re: /σ\*1s (goes|sits|is) (on |at )?(the )?(higher|upper|top)/ }]))
  out.push(...fSweep({ screen: 'F2-L', part: 'labels', given: { ss: 'low' } as never, label: 'ss' }, { screen: 'F2-L', part: 'labels' }, { kind: 'labels', map: { ss: 'low' } }, [], '', [{ what: 'σ1s goes on the lower line', re: /σ1s (goes|sits|is) (on |at )?(the )?(lower|bottom)/ }]))
  for (let n = 0; n <= 8; n++) {
    out.push(...fSweep({ screen: 'F2-3', part: 'count', given: n, species: 'h2' }, { screen: 'F2-3', part: 'count' }, { kind: 'number', value: n }, [{ what: 'H2 has 2', re: new RegExp(`H2 has ${fNum(2)}(?! \\w+ atoms)|so H2 has|${fNum(2)} electrons in all`) }, KIND.parts(1)]))
    out.push(...fSweep({ screen: 'F2-L', part: 'count', given: n, species: 'he2' }, { screen: 'F2-L', part: 'count' }, { kind: 'number', value: n }, [{ what: 'He2 has 4', re: new RegExp(`He2 has ${fNum(4)}(?! \\w+ atoms)|so He2 has|${fNum(4)} electrons in all`) }, KIND.parts(2)]))
    // F2-6: the four counts in order; each answer try is swept against the parts still open after it (review B8)
    const order = ['h2-b', 'h2-a', 'he2-b', 'he2-a']
    const want = (part: string) => {
      const p = fParse(part.split('-')[0]!)
      if (!p.ok) throw new Error(part)
      const f = fFill(p.s)
      return part.endsWith('b') ? f.bonding : f.antibonding
    }
    const countOpen = (part: string): FOpen => ({ what: `${part} is ${want(part)}`, re: new RegExp(`\\b${part.startsWith('he2') ? 'He2' : 'H2'} (has|holds) [^.]*?${fNum(want(part))} (electrons? )?in ${part.endsWith('b') ? 'bonding' : 'antibonding'}`) })
    for (const [i, part] of order.entries()) out.push(...fSweep({ screen: 'F2-6', part, given: n, species: part.split('-')[0] }, { item: 'F2-6', part }, { kind: 'number', value: n }, [countOpen(part)], '', order.slice(i + 1).map(countOpen)))
  }
  for (const t of ['sigma1s-star', '1s-left']) out.push(...fSweep({ screen: 'F2-I', part: 'tap-bonding', given: t }, { item: 'tap-bonding' }, { kind: 'choice', value: t }, [{ what: 'σ1s holds them', re: /σ1s('s electrons)? (is the bonding|hold)|tap σ1s/ }]))
  out.push(...fSweep({ screen: 'F2-I', part: 'mo-count', given: '1' }, { item: 'mo-count' }, { kind: 'choice', value: '1' }, [{ what: '2 molecular orbitals', re: new RegExp(`${fNum(2)} molecular orbitals`) }]))
  for (const r of ['any', 'none']) out.push(...fSweep({ screen: 'F2-6', part: 'rule', given: r }, { item: 'F2-6', part: 'rule' }, { kind: 'choice', value: r }, [{ what: 'more bonding than antibonding', re: /more bonding (electrons )?than antibonding/ }]))
  for (const pair of Object.keys(P_PAIRS) as PPair[]) {
    const right = pFive(pair)
    const name = pairName[right]
    for (const pick of ['sigma', 'sigma-star', 'pi', 'pi-star', 'none']) {
      if (pick === right) continue
      const opens: FOpen[] = name ? [KIND.makes(name), { what: `names ${name}`, re: new RegExp(`${name.replace('*', '\\*')}(?!\\*)`) }] : [{ what: 'they do not combine', re: /no (molecular )?orbital(?! fits)|don't combine/i }]
      out.push(...fSweep({ screen: 'L6-pair', part: 'p-pair', given: pick }, { item: 'p-pair' }, { kind: 'choice', value: pick }, opens.filter((o) => !(name && new RegExp(name.replace('*', '\\*')).test(pairName[pick] ?? ''))), pair))
    }
  }
  for (let n = 0; n <= 10; n++) {
    out.push(...fSweep({ screen: 'L6-count-atom', part: 'p-count-atom', given: n }, { item: 'p-count-atom' }, { kind: 'number', value: n }, [{ what: '3 per atom', re: new RegExp(`${fNum(3)} (2p )?orbitals|x, y and z`) }, KIND.axes]))
    out.push(...fSweep({ screen: 'L6-count-six', part: 'mo-count-six', given: n }, { item: 'mo-count-six' }, { kind: 'number', value: n }, [{ what: '6 come out', re: new RegExp(`${fNum(6)} molecular orbitals`, 'i') }, KIND.rule]))
  }
  return out
}

/** The leaks in one rendered try: an open answer named, or a final card on an item with more than one try. */
function fLeaks(x: FSeen): string[] {
  const out = x.open.filter((o) => o.re.test(x.text)).map((o) => `${x.where} names "${o.what}": ${x.text}`)
  if (x.final && x.answerTry > 1) out.push(`${x.where}: a final card on an item with ${x.answerTry} tries: ${x.text}`)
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
        if (right === 'none') expect(t, `${pair} ${pick}`).toMatch(/no molecular orbital/)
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
