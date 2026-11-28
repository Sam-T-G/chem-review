// The MO key-term path (M-TERMS, W4b), shared by `check-mo.mjs terms` and the evidence plan `mo-terms`
// (scripts/evidence.mjs). Until M-GUIDED's panel lands, a case sets its screen up through __mo.store (setup, as the
// handle allows) and writes one real sentence of words.ts into the panel, read from the source file, with its term as
// the button the kit's rich() makes. Every press after that is real input, by the caller.

/** A row of words.ts by its id, read from the source (the reviewed text, slots unfilled). */
export async function wordRow(id) {
  const { readFileSync } = await import('node:fs')
  for (const f of ['words-steps', 'words-found', 'words-nav']) {
    const src = readFileSync(new URL(`../../src/modules/mo/${f}.ts`, import.meta.url), 'utf8')
    const m = src.match(new RegExp(`'${id.replace(/\./g, '\\.')}': '((?:[^'\\\\]|\\\\.)*)'`))
    if (m) return m[1].replace(/\\'/g, "'")
  }
  throw new Error(`check-mo terms: no row ${id}`)
}

/** Sets the screen up: a lesson, a pool entry and a sub-step, with answered steps and predictions. */
export function setScreen(s, { lesson, entry, step, answered = [], predictions = {}, screen = null }) {
  return s.eval(({ lesson, entry, step, answered, predictions, screen }) => {
    const st = window.__mo.store.getState()
    const answers = Object.fromEntries(answered.map((k) => [k, { tries: 1, right: true, answer: null, given: false }]))
    window.__mo.store.set({ ...st, mode: 'lessons', lesson, set: 'main', entry, species: !entry || entry.startsWith('item:') || entry.startsWith('series:') ? (entry?.startsWith('series:') ? entry.slice(7).split(',')[0] : null) : entry, screen, step, answers, predictions, view: { highlight: null, shape: null, term: null }, ladder: { main: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known: false } } })
  }, { lesson, entry, step, answered, predictions, screen })
}

/** Writes one sentence into the panel with `phrase` as the term button rich() makes. */
export async function writeSentence(s, rowId, slots, term, phrase, { plain = false } = {}) {
  let text = await wordRow(rowId)
  for (const [k, v] of Object.entries(slots)) text = text.replaceAll(`{${k}}`, v)
  if (!text.includes(phrase)) throw new Error(`check-mo terms: "${phrase}" is not in ${rowId}: ${text}`)
  await s.eval(({ text, term, phrase, plain }) => {
    const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const i = text.indexOf(phrase)
    const word = plain ? `<span class="mo-terms-held">${esc(phrase)}</span>` : `<button type="button" class="mb-term" data-term="${term}" data-key="term-0" aria-haspopup="dialog" aria-expanded="false" title="What this word means">${esc(phrase)}</button>`
    const html = `${esc(text.slice(0, i))}${word}${esc(text.slice(i + phrase.length))}`
    const scroll = document.querySelector('.mo [data-region="panel"] .mo-scroll')
    scroll.innerHTML = `<p class="mo-piece mo-terms-check">${html}</p>`
  }, { text, term, phrase, plain })
  return text
}

export const cardState = (s) =>
  s.eval(() => {
    const el = document.querySelector('.mo .mb-termcard')
    const scrim = document.querySelector('.mo .mb-termscrim')
    const r = el.getBoundingClientRect()
    return {
      open: !el.hidden,
      term: el.dataset.term ?? null,
      side: el.dataset.side ?? null,
      name: el.querySelector('#mb-term-name')?.textContent ?? '',
      text: el.innerText,
      handle: window.__mo.term(),
      view: window.__mo.store.getState().view.term,
      scrim: scrim.hidden ? null : { filter: getComputedStyle(scrim).backdropFilter },
      box: { x: r.x, y: r.y, w: r.width, h: r.height },
      inner: (() => { const i = el.querySelector('.mb-termcard-in'); return i ? { sh: i.scrollHeight, ch: i.clientHeight } : null })(),
      orb: !!el.querySelector('.mo-orb'),
      raw: /\^|[⁰-₟]/.test(el.innerText),
      focus: document.activeElement?.className ?? '',
      expanded: document.querySelector('.mo .mo-terms-check .mb-term')?.getAttribute('aria-expanded'),
      panel: document.querySelector('.mo [data-region="panel"]').getBoundingClientRect().left,
      vw: innerWidth,
      vh: innerHeight,
    }
  })


/** The cards the evidence plan shows, one or more per picture kind, each on a set-up screen. The first opens by a real
 *  press on its word in a real sentence (the filmed moment); the rest open through __mo.showTerm (setup only). */
export const EVIDENCE_CARDS = [
  { screen: 'bond-order', setup: { lesson: 'L9', entry: 'n2', step: 'G4.3', answered: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2'] }, row: 'w.g4-3.prompt', slots: { S: 'N2' }, term: 'bond-order', phrase: 'bond order' },
  { screen: 'paramagnetic', setup: { lesson: 'L13', entry: 'series:o2-p2,o2,o2-m2', step: 'G5.1', answered: ['G1a', 'G1b', 'G3', 'G4.1', 'G4.2', 'G4.3'] }, term: 'paramagnetic' },
  { screen: 'bonding-electrons', setup: { lesson: 'L9', entry: 'f2', step: 'G4.2', answered: ['G1a', 'G1b', 'G2', 'G3', 'G4.1'] }, term: 'bonding-electrons' },
  { screen: 'bonding-electrons-counts', setup: { lesson: 'L4', entry: 'h2', step: 'G4.2', answered: ['G1a', 'G1b', 'G3', 'G4.1'] }, term: 'bonding-electrons' },
  { screen: 'antibonding-g41', setup: { lesson: 'L9', entry: 'f2', step: 'G4.1', answered: ['G1a', 'G1b', 'G2', 'G3'] }, term: 'antibonding' },
  { screen: 'bonding-lobes', setup: { lesson: 'L7', entry: 'li2', step: 'G3', answered: ['G1a', 'G1b'] }, term: 'bonding' },
  { screen: 'in-phase-waves', setup: { lesson: 'L1', entry: null, step: null, screen: 'F1-3' }, term: 'in-phase' },
  { screen: 's-p-lobes', setup: { lesson: 'L1', entry: null, step: null, screen: 'F1-3' }, term: 's-p' },
  { screen: 'electron-config-boxes', setup: { lesson: 'L0', entry: 'item:valence-O', step: null, screen: 'F0-2' }, term: 'electron-config' },
  { screen: 'valence-table', setup: { lesson: 'L8', entry: 'c2', step: 'G1b', answered: ['G1a'] }, term: 'valence' },
  { screen: 'core-levels', setup: { lesson: 'L8', entry: 'b2', step: 'G3', answered: ['G1a', 'G1b', 'G2'] }, term: 'core' },
  { screen: 'label-names', setup: { lesson: 'L9', entry: 'n2', step: 'G4.2', answered: ['G1a', 'G1b', 'G2', 'G3', 'G4.1'] }, term: 'label' },
  { screen: 'sp-mixing-table', setup: { lesson: 'L11', entry: 'o2', step: 'G4.3', answered: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2'] }, term: 'sp-mixing' },
  { screen: 'bond-energy-bars', setup: { lesson: 'L14', entry: 'series:o2-p2,o2,o2-m2', step: 'G7.2', answered: ['G7.1', 'G7.2'] }, term: 'bond-energy' },
  { screen: 'pauli-spin', setup: { lesson: 'L9', entry: 'n2', step: 'G3', answered: ['G1a', 'G1b', 'G2'] }, term: 'pauli' },
  { screen: 'lewis', setup: { lesson: 'L7', entry: 'li2', step: 'G3', answered: ['G1a', 'G1b'] }, term: 'lewis' },
  { screen: 'same-count-two', setup: { lesson: 'L12', entry: 'o2-p1', step: 'G4.3', answered: ['G1a', 'G1b', 'G2', 'G3c.move', 'G3c.dir', 'G3', 'G4.1', 'G4.2'] }, term: 'same-count' },
  { screen: 'paramagnetic-atoms', setup: { lesson: 'L5', entry: 'h2', step: 'G5.1', answered: ['G1a', 'G1b', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G4.4'] }, term: 'paramagnetic' },
  { screen: 'node-lobes', setup: { lesson: 'L9', entry: 'n2', step: 'G3', answered: ['G1a', 'G1b', 'G2'] }, term: 'node' },
  { screen: 'phase-lobes', setup: { lesson: 'L1', entry: null, step: null, screen: 'F1-3' }, term: 'phase' },
]

/** Predict-first screens with a held word in a real sentence (terms-and-nav.md §8.4 bullet 2). */
export const HELD_CASES = [
  { screen: 'l8-b2', setup: { lesson: 'L8', entry: 'b2', step: 'G1a', predictions: { B2: { pick: null, committed: false } } }, row: 'w.l8.predict', slots: {}, term: 'paired', phrase: 'unpaired' },
  { screen: 'pr-o2-plus', setup: { lesson: 'L12', entry: 'o2-p1', step: 'G1a', predictions: { 'PR-O2-PLUS': { pick: null, committed: false } } }, row: 'w.pr-plus.q.o2', slots: {}, term: 'bond-order', phrase: 'bond order' },
  { screen: 'g5-2', setup: { lesson: 'L5', entry: 'h2-p1', step: 'G5.2', answered: ['G1a', 'G1b', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1'] }, row: 'w.g5-2.prompt', slots: { S: 'H2^+' }, term: 'paramagnetic', phrase: 'paramagnetic' },
]

/** The evidence path: each card above at rest, named `terms-<screen>-<tier>`; Full and Lite with motion, Still reduced. */
export async function termsEvidence(b, at) {
  const tiers = b.reducedMotion ? ['still'] : ['full', 'lite']
  for (const tier of tiers) {
    await b.goto(`/mo?fx=${tier}`)
    await b.page.waitForFunction(() => !!window.__mo && !!document.querySelector('.mo'), null, { timeout: 15000 })
    for (const [i, c] of EVIDENCE_CARDS.entries()) {
      await setScreen(b, c.setup)
      if (i === 0) {
        await writeSentence(b, c.row, c.slots, c.term, c.phrase)
        await b.press('.mo .mo-terms-check .mb-term', { after: 500 })
      } else {
        const shown = await b.eval((id) => window.__mo.showTerm(id), c.term)
        if (!shown) throw new Error(`evidence mo-terms: ${c.term} is held on its set-up screen ${c.screen}`)
        await b.wait(450)
      }
      await at(`terms-${c.screen}-${tier}`)
      await b.key('Escape')
      await b.wait(200)
    }
    // held words on the predict-first screens: a real press on the word opens nothing, and the word stays plain
    for (const h of HELD_CASES) {
      // the sentence as makeRich(state) writes it on this screen: the held word plain (mo-termcards proves the plain
      // list; the real panel is M-GUIDED's), then a real press where the word is, which opens nothing
      await setScreen(b, h.setup)
      await writeSentence(b, h.row, h.slots, h.term, h.phrase, { plain: true })
      await b.press('.mo .mo-terms-check .mo-terms-held', { after: 450 })
      await at(`terms-held-${h.screen}-${tier}`)
    }
  }
}
