// M-MAP's evidence path (scripts/evidence.mjs plan `mo-map`; plan design/PRODUCTION-LOOP.md step 2): the lesson map on a
// first visit and part way through, the lock line, H9 (Full and Lite) with its map part, H9.again, H9.chips and
// L14's H9.lead then H10, each shot filmed at its DS §5.2 / terms-and-nav.md §9.6 beat times. Saved ids are seeded in
// the shell's storage and gates closed through __mo.store (setup only, MO5); presses are real.
const KEY = 'chem-review:progress:mo'
const upTo = (n) => Array.from({ length: n + 1 }, (_, i) => `L${i}`)

async function open(b, ids, fx = '') {
  await b.goto(`/mo${fx ? `?fx=${fx}` : ''}`)
  await b.eval(({ KEY, ids }) => localStorage.setItem(KEY, JSON.stringify(ids)), { KEY, ids })
  await b.goto(`/mo${fx ? `?fx=${fx}` : ''}`)
  await b.page.waitForFunction(() => document.querySelector('.mo')?.dataset.moView === 'map', null, { timeout: 15000 })
  await b.wait(1300)
}

/** A lesson run from its worked phase to its independent phase, then its gate closing (as M-GUIDED leaves the state). */
async function gate(b, lesson, entries, opts = {}) {
  await openRun(b, lesson, entries, opts)
  // a gate closes minutes into a lesson, never while the map's text is still leaving
  await b.wait(900)
  return closeRun(b, lesson)
}
function openRun(b, lesson, entries, { again = null, start = 'worked' } = {}) {
  return b.eval(({ lesson, entries, again, start }) => {
    const st = window.__mo.store
    const lad = { phase: start, streak: { count: 0, on: [] }, coverage: [], known: false }
    const g = st.getState()
    const sp = (e) => (e.includes(':') ? null : e)
    st.set({ ...g, mode: 'lessons', lesson, set: 'main', entry: entries[0], species: sp(entries[0]), step: null, ladder: { main: lad }, refresher: again ? { ...g.refresher, again } : g.refresher })
    for (const e of entries.slice(1)) st.set({ ...st.getState(), entry: e, species: sp(e), ladder: { main: { ...lad, phase: 'independent' } } })
  }, { lesson, entries, again, start })
}
function closeRun(b, lesson) {
  return b.eval((lesson) => {
    const st = window.__mo.store
    const h = st.getState()
    st.set({ ...h, entry: null, species: null, solved: [...h.solved, lesson], ladder: { main: { ...h.ladder.main, phase: 'independent', known: true } }, refresher: { ...h.refresher, again: h.refresher.again.filter((x) => x !== lesson) } })
  }, lesson)
}

export async function mapEvidence(b, at, film) {
  const still = b.reducedMotion
  // the map on a first visit, and its Lite form
  await open(b, [])
  await at('map-first')
  if (!still) {
    await open(b, [], 'lite')
    await at('map-first-lite')
  }
  await b.press('.mo [data-cue="next"]')
  await b.wait(600)
  await at('lesson-opened')

  // part way: L0 to L3 finished, then the lock line
  await open(b, upTo(3))
  await at('map-progress')
  await b.press('.mo .mo-link[data-v="practice"]', { after: 500 })
  await at('map-lockline')

  // H9 on Lesson 4's gate, then the map's part after it
  await open(b, upTo(3))
  await openRun(b, 'L4', ['h2-p1', 'he2'])
  await b.wait(900)
  await film('h9', [0, 160, 320, 660, 1000, 1250, 1500, 1820, 2400], () => closeRun(b, 'L4'))
  await at('h9-end')
  await film('h9-map', [0, 120, 300, 420, 620, 870, 1200], () => b.press('.mo .mo-donequiet[data-act="map"]', { after: 0 }))
  await at('map-after-h9')
  if (!still) {
    await open(b, upTo(3), 'lite')
    await openRun(b, 'L4', ['h2-p1', 'he2'])
    await b.wait(900)
    await film('h9-lite', [0, 320, 1000, 1500, 1820, 2400], () => closeRun(b, 'L4'))
    await at('h9-end-lite')
  }

  // the long main buttons at narrow widths (design: 'Start Lesson 8: Two orbitals at the same height' wraps)
  await open(b, upTo(6))
  await gate(b, 'L7', ['li2', 'be2'])
  await b.wait(still ? 300 : 2800)
  await at('h9-end-l7')

  // Practice again and H9.again
  await open(b, upTo(5))
  await b.eval(() => {
    const st = window.__mo.store
    st.set({ ...st.getState(), refresher: { ...st.getState().refresher, again: ['L3'] } })
  })
  await b.wait(900)
  await at('map-again')
  await openRun(b, 'L3', ['h2-m1'], { again: ['L3'], start: 'independent' })
  await b.wait(900)
  await film('h9-again', [0, 250, 500, 820, 900], () => closeRun(b, 'L3'))
  await at('h9-again-end')

  // "I've done this before": the map pops the chip (H9.chips)
  await open(b, upTo(5))
  await openRun(b, 'L6', ['item:p-pair'], { start: 'independent' })
  await b.wait(900)
  await film('h9-chips', [0, 60, 120, 240, 360, 600], () => closeRun(b, 'L6'))
  await at('map-chips')

  // L14's gate: H9.lead, then H10's lineup
  await open(b, upTo(13))
  await openRun(b, 'L14', ['o2'])
  await b.wait(900)
  await film('h10', [0, 160, 320, 720, 1040, 1360, 1860, 2360, 2680, 2960], () => closeRun(b, 'L14'))
  await b.wait(400)
  await at('h10-end')
  if (!still) {
    await open(b, upTo(13), 'lite')
    await gate(b, 'L14', ['o2'])
    await b.wait(3400)
    await at('h10-end-lite')
  }
}
