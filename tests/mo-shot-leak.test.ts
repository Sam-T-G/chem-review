// No payoff before the commit, at the model level (P-SHOTS; CHECK-AUDIT-2026-11-30 §5 item 3, its half the DOM cannot
// see). The browser's shot guard (scripts/lib/shot-guard.mjs) judges what shows between a commit and the shot's C; a
// payoff drawn before the commit itself (L3's verdict while electrons were still in the bank, BUILD-LOG 2026-11-28 M-FOUND
// gate r2) is part of the page the guard starts from, so it cannot see it. The panels as drawn at rest can: over the
// playthrough of tests/mo-play.ts (L0 to L14 with every answer right), each sentence a commit brings onto a panel must
// be absent from every state of that question before the commit.
//
// A question is the place on screen (lesson, entry, member, screen or step) between two commits; a commit is a press
// that changes the answers (a part of a step counts). The payoff is the sentences of the panel's right lines (the guided
// panel's `data-tone="good"` lines, foundations' `mo-freveal` reveals). A sentence is a run of panel text with four
// words or more that ends with . ! or ?, so the student's own typed values and counts never count.
import { describe, expect, it } from 'vitest'

import { fresh, panelAt, play, type World } from './mo-play'

/** The panel's text runs: a block element or a line break ends one. */
export function sentencesOf(html: string): string[] {
  const text = html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, ' ')
    // an orbital name drawn by the kit (orbHtml: the letter as an svg, the drawn index, the spoken name) reads as its
    // plain name, so one sentence reads the same from any panel
    .replace(/<span class="mo-orb-ix"[^>]*>[\s\S]*?<\/span>/g, '')
    .replace(/<span class="mo-orb-say">([^<]*)<\/span>/g, (_m, say: string) => say.replace(/^sigma /, 'σ').replace(/^pi /, 'π').replace(/^([σπ])star /, '$1*'))
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/g, '')
    .replace(/<\/?(p|div|li|ul|ol|h\d|section|header|footer|figure|figcaption|table|tr|td|th|br)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
  return text
    .split('\n')
    .map((x) => x.replace(/\s+/g, ' ').trim())
    .filter((x) => /[.!?]$/.test(x) && x.split(' ').length >= 4)
}

/** The sentences of the right lines and reveals in a panel's HTML. */
export function payoffOf(html: string): string[] {
  return [...html.matchAll(/<p\b[^>]*(?:mo-freveal|data-tone="good")[^>]*>([\s\S]*?)<\/p>/g)].flatMap((m) => sentencesOf(`<p>${m[1]}</p>`))
}
const answersOf = (w: World) => JSON.stringify(w.s.answers)
const placeOf = (w: World) => `${w.s.lesson}|${w.s.entry}|${w.s.member}|${w.s.screen ?? w.s.step}`

/** The leaks of one run: a sentence the commit brought that a state of the same question showed before it. */
export function leaksOf(states: readonly { place: string; settled: string; lines: readonly string[]; payoff: readonly string[] }[], stats = { compared: 0, payoffs: 0 }): string[] {
  const out: string[] = []
  let open: { place: string; settled: string; lines: Set<string> } | null = null
  let before = new Set<string>()
  for (const st of states) {
    if (!open || st.place !== open.place) {
      open = { place: st.place, settled: st.settled, lines: new Set(st.lines) }
      before = new Set()
      continue
    }
    if (st.settled === open.settled) {
      for (const l of st.lines) before.add(l)
      continue
    }
    // the commit: what it brought that the question's first state did not show, seen in a state before it
    stats.compared++
    stats.payoffs += st.payoff.length
    for (const l of st.payoff) if (!open.lines.has(l) && before.has(l)) out.push(`${st.place}: "${l.slice(0, 100)}" shows before the answer is in`)
    open = { place: st.place, settled: st.settled, lines: new Set(st.lines) }
    before = new Set()
  }
  return [...new Set(out)]
}

describe('no payoff before the commit (the panels at rest)', () => {
  it('the detector catches a planted verdict shown while the bank still holds electrons (L3, M-FOUND gate r2)', () => {
    const verdict = 'He2 does not form: its antibonding electrons cancel its bonding ones.'
    const ask = 'Put the 4 electrons on the diagram.'
    const q = (n: string, lines: string[], payoff: string[] = []) => ({ place: 'L3|he2|null|G3', settled: n, lines, payoff })
    expect(leaksOf([q('a', [ask]), q('a', [ask, verdict]), q('b', [verdict], [verdict])])).toHaveLength(1)
    // the same verdict only after the commit is right
    expect(leaksOf([q('a', [ask]), q('a', [ask]), q('b', [verdict], [verdict])])).toEqual([])
    // a line the question showed from its first state is not the commit's payoff
    expect(leaksOf([q('a', [verdict]), q('a', [verdict]), q('b', [verdict], [verdict])])).toEqual([])
    // a question line that shows late (the phone's Next after H7) is no payoff
    expect(leaksOf([q('a', []), q('a', ['Is O2 paramagnetic or diamagnetic?']), q('b', ['Is O2 paramagnetic or diamagnetic?'])])).toEqual([])
  })

  it('payoffOf reads the right lines and reveals only', () => {
    expect(payoffOf('<p class="mo-piece" data-k="q">What is the bond order of O2 here?</p><p class="mo-piece mb-fb" role="status" data-tone="good" data-k="r"><span>The bond order of O2 is 2.</span></p><p class="mo-piece mo-fline mo-freveal">The waves add up to a taller wave.</p>')).toEqual(['The bond order of O2 is 2.', 'The waves add up to a taller wave.'])
  })

  it('sentencesOf reads a kit orbital name as its plain name', () => {
    const orb = '<span class="mo-orb"><svg class="mo-orb-l"><path d="M0 0"/></svg><span class="mo-orb-ix" aria-hidden="true"><sup>*</sup><sub>1s</sub></span><span class="mo-orb-say">sigma star 1s</span></span>'
    expect(sentencesOf(`<p>Both electrons went into ${orb} here.</p>`)).toEqual(['Both electrons went into σ*1s here.'])
  })

  it('sentencesOf keeps sentences and drops counts, labels and typed values', () => {
    expect(sentencesOf('<p class="mo-piece">The bond order is <b>2</b>.</p><span>σ2s</span><p><button>Next</button></p><p>2</p><p>So H2 is <button class="mb-term">lower in energy</button> than two atoms.</p>')).toEqual(['The bond order is 2.', 'So H2 is lower in energy than two atoms.'])
  })

  it('L0 to L14 with every answer right: no commit brings a sentence a state before it already showed', () => {
    const states: { place: string; settled: string; lines: string[]; payoff: string[] }[] = []
    play(fresh(), {
      until: (w) => w.s.mode === 'practice',
      seen: (w) => {
        const p = panelAt(w)
        if (p.by === 'none') return
        states.push({ place: placeOf(w), settled: answersOf(w), lines: sentencesOf(p.html), payoff: payoffOf(p.html) })
      },
    })
    expect(states.length).toBeGreaterThan(500)
    const stats = { compared: 0, payoffs: 0 }
    expect(leaksOf(states, stats)).toEqual([])
    // the sweep judged real commits with real right lines, so a change in how places or answers are read cannot leave it
    // comparing nothing
    expect(stats.compared, 'commits compared').toBeGreaterThan(100)
    expect(stats.payoffs, 'right lines and reveals read at a commit').toBeGreaterThan(50)
  })
})
