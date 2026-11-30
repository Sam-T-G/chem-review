// M-PRACTICE (W5): the Practice tab's evidence path for `evidence.mjs --plan mo-practice`: the tab, the picker, an O2
// sheet at each part (open, a wrong answer's card, the right answer's why-line), mid-fill, the finished card, the quiz's
// first card, a quiz question with a wrong pick and a right one, and a series sheet. Real presses after a hit test; the
// answers from the practice part's read-only key (window.__moPractice). Team mo.
/** A tap on an orbital line, at its box (the diagram report, as check-mo-guided's placeFill), after a hit test. */
async function tapSlot(s, k) {
  const o = await s.eval((k) => window.__mo.diagram().levels.flatMap((l) => l.orbitals).find((x) => x.key === k), k)
  if (!o) throw new Error(`no orbital ${k} on the board`)
  await s.tapAt({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, `.mo-hit[data-slot="${k}"]`, { after: 220 })
}

const KEY = 'chem-review:progress:mo'
const PLACE = 'chem-review:place:mo'
const ALL = Array.from({ length: 15 }, (_, i) => `L${i}`)

async function typeIn(b, sel, text) {
  await b.press(sel, { after: 60 })
  await b.page.keyboard.press('ControlOrMeta+A')
  await b.page.keyboard.press('Backspace')
  await b.page.keyboard.type(text, { delay: 20 })
  await b.key('Enter')
  await b.wait(900)
}

export async function practiceEvidence(b, at) {
  const tier = b.reducedMotion ? 'still' : 'full'
  await b.goto(`/mo/practice?fx=${tier}`)
  await b.eval(({ KEY, PLACE, ids }) => { localStorage.setItem(KEY, JSON.stringify(ids)); localStorage.removeItem(PLACE) }, { KEY, PLACE, ids: ALL })
  await b.goto(`/mo/practice?fx=${tier}`)
  await b.page.waitForFunction(() => !!window.__moPractice, null, { timeout: 15000 })
  await b.wait(900)
  await at('practice-home')
  await b.press('.mo [data-px="open"][data-v="sheets"]', { after: 900 })
  await at('practice-picker')
  await b.press('.mo [data-px="sheet"][data-v="o2"]', { after: 1100 })
  await at('sheet-open')
  await typeIn(b, 'input[data-px-in="1"]', '16')
  await at('sheet-p1-card')
  await b.press('input[data-px-in="1"]', { after: 60 })
  await b.page.keyboard.press('ControlOrMeta+A')
  await b.page.keyboard.type('12', { delay: 20 })
  await b.press('.mo [data-px="check"][data-v="1"]', { after: 1100 })
  await at('sheet-p1-right')
  await b.press('.mo-pminis .mo-mini-pick[data-order="mixed"]', { after: 800 })
  await at('sheet-p2-card')
  await b.press('.mo-pminis .mo-mini-pick[data-order="unmixed"]', { after: 1500 })
  await at('sheet-p2-right')
  for (const k of ['sigma2s', 'sigma2s', 'sigma2s-star', 'sigma2s-star', 'sigma2p', 'sigma2p', 'pi2p-y', 'pi2p-z']) await tapSlot(b, k)
  await at('sheet-mid-fill')
  for (const k of ['pi2p-y', 'pi2p-z', 'pi2p-star-y', 'pi2p-star-y']) await tapSlot(b, k)
  await b.press('[data-px="fill"]', { after: 1000 })
  await at('sheet-p3-card')
  await b.press('[data-key="dock:undo"]', { after: 300 })
  await tapSlot(b, 'pi2p-star-z')
  await b.press('[data-px="fill"]', { after: 1300 })
  await at('sheet-p3-right')
  await typeIn(b, 'input[data-px-in="4"]', '4')
  await at('sheet-p4-card')
  await typeIn(b, 'input[data-px-in="4"]', '2')
  await typeIn(b, 'input[data-px-in="5"]', '2')
  await at('sheet-p5-count-right')
  await b.press('[data-px="pick"][data-p="5"][data-v="paramagnetic"]', { after: 900 })
  for (const [lvl, n] of [['sigma2s', 2], ['sigma2s-star', 2], ['sigma2p', 2], ['pi2p', 4], ['pi2p-star', 2]]) {
    await b.press(`[data-px="term"][data-v="${lvl}"]`, { after: 120 })
    await b.press(`[data-px="supn"][data-v="${n}"]`, { after: 120 })
  }
  await at('sheet-p6-built')
  await b.press('[data-px="check"][data-v="6"]', { after: 900 })
  await b.press('[data-px="pick"][data-p="7"][data-v="pi2p-star"]', { after: 900 })
  await at('sheet-p7-dir')
  await b.press('.mo [data-px="pick"][data-p="7"][data-v="up"]', { after: 1800 })
  await at('sheet-finished')
  await b.press('[data-px="picker"]', { after: 700 })
  await b.press('[data-px="home"]', { after: 700 })
  await b.press('.mo [data-px="open"][data-v="quiz"]', { after: 1000 })
  await at('quiz-card-first')
  await b.press('[data-px="cskip"]', { after: 1000 })
  await at('quiz-question')
  const q = await b.eval(() => window.__moPractice.quiz())
  if (q?.choices && q.choices.length > 2 && !['order', 'mistake', 'stack', 'tallies'].includes(q.ask)) {
    await b.press(`[data-px="qpick"][data-v="${q.choices.find((x) => x !== q.right)}"]`, { after: 900 })
    await at('quiz-wrong')
    await b.press(`[data-px="qpick"][data-v="${q.right}"]`, { after: 1200 })
    await at('quiz-right')
  }
  await b.press('[data-px="home"]', { after: 900 })
  await b.press('.mo [data-px="open"][data-v="series"]', { after: 900 })
  await b.press('.mo [data-px="sopen"][data-v="s28"]', { after: 1100 })
  await at('series-open')
}

export const PRACTICE_MOMENTS = [
  { id: 'p1-right', sel: '.mo [data-px="check"][data-v="1"]', once: true, beats: [0, 120, 400, 700, 1100], next: null },
  { id: 'p2-pick', sel: '.mo-pminis .mo-mini-pick[data-order="unmixed"]', once: true, beats: [0, 120, 400, 940, 1400], next: '[data-px="fill"]' },
  { id: 'finish', sel: '.mo [data-px="pick"][data-p="7"][data-v="up"]', once: true, beats: [0, 200, 600, 1000, 1600], next: '.mo [data-px="next"]', window: 2000 },
]
