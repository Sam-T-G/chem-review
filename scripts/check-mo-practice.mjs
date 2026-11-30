// M-PRACTICE (W5): `check-mo.mjs practice`, the Practice tab with real input (D-0013; plan C-practice/practice.md §12).
// The saved list is seeded in the shell's storage (every lesson finished) and every press is a real press after a hit
// test; the answers come from the practice part's read-only key (window.__moPractice), as the demo pass reads the
// engine. One case per size and tier:
//   - the tab's three rows, reached and opened by keyboard (Tab, Enter);
//   - an O2 sheet worked with one wrong answer on every part (a typed count, a diagram pick, a fill with one each
//     before pairing broken, a bond order, an unpaired count, the paramagnetic pick final on its first try, a
//     configuration in the other order, the orbital and the direction of the move), each wrong answer showing its card,
//     each right one its why-line; nothing on screen states the answer of a part still open; the finish saves xm:o2;
//   - a reload lands back on the O2 sheet with xm:o2 still saved, and the picker marks O2 to try again;
//   - the quiz from its cards to a row known (q:<row> saved), with one wrong pick showing its card and keys 1 to 7;
//   - no console error, no page error, no sideways scroll.
//   MB_URL=http://localhost:5230 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs practice [sizes] [tiers]
import { baseUrl, launch, sizeOf } from './lib/browser.mjs'

/** A tap on an orbital line, at its box (the diagram report, as check-mo-guided's placeFill), after a hit test. */
async function tapSlot(s, k) {
  const o = await s.eval((k) => window.__mo.diagram().levels.flatMap((l) => l.orbitals).find((x) => x.key === k), k)
  if (!o) throw new Error(`no orbital ${k} on the board`)
  await s.tapAt({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, `.mo-hit[data-slot="${k}"]`, { after: 220 })
}

/** Whether a piece is in view: its center is hit-testable and inside it, or (`whole`) its whole box is in the window. */
async function inView(s, sel, whole = false) {
  return s.eval(({ sel, whole }) => {
    const el = [...document.querySelectorAll(sel)].pop()
    if (!el) return { ok: false, why: 'missing' }
    const r = el.getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 20))
    const inside = !!hit && (el === hit || el.contains(hit))
    const fits = r.top >= -1 && r.bottom <= innerHeight + 1
    return { ok: inside && (!whole || fits), why: `top ${Math.round(r.top)} bottom ${Math.round(r.bottom)} of ${innerHeight}, hit ${hit?.className ?? null}` }
  }, { sel, whole })
}

/** A press on a control in the sheet's panel, after a real wheel scroll over the panel when the control sits under the
 *  pinned head or foot (a phone): Playwright counts a control under a sticky piece as in view and does not scroll it. */
async function pressSeen(s, sel, opts) {
  for (let i = 0; i < 4; i++) {
    const at = await s.eval((sel) => {
      const el = document.querySelector(`.mo [data-region="panel"] ${sel}`) ?? document.querySelector(sel)
      const sc = document.querySelector('.mo [data-region="panel"] .mo-scroll')
      if (!el || !sc || !sc.contains(el)) return null
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      if (hit && (hit === el || el.contains(hit))) return null
      const v = sc.getBoundingClientRect()
      const head = sc.querySelector('.mo-psheet-head')
      const bar = document.querySelector('.mo .mo-top')?.getBoundingClientRect()
      const barH = bar && bar.left < v.right && bar.right > v.left && bar.bottom > v.top ? bar.bottom - v.top : 0
      const top = v.top + Math.max(barH, head && getComputedStyle(head).position === 'sticky' ? head.offsetHeight - 16 : 0)
      // the scroll that puts the control in the middle of what is left under the head
      const dy = r.top + r.height / 2 - (top + v.bottom) / 2
      return Math.abs(dy) < 2 ? null : { x: v.left + v.width / 2, y: (top + v.bottom) / 2, dy }
    }, sel)
    if (!at) break
    await s.page.mouse.move(at.x, at.y)
    await s.page.mouse.wheel(0, at.dy)
    await s.wait(250)
  }
  return s.press(sel, opts)
}

const KEY = 'chem-review:progress:mo'
const PLACE = 'chem-review:place:mo'
const ALL = Array.from({ length: 15 }, (_, i) => `L${i}`)

async function open(s, tier, ids, clearPlace = true) {
  await s.goto(`/mo/practice?fx=${tier}`)
  await s.eval(({ KEY, PLACE, ids, clearPlace }) => {
    localStorage.setItem(KEY, JSON.stringify(ids))
    if (clearPlace) localStorage.removeItem(PLACE)
  }, { KEY, PLACE, ids, clearPlace })
  await s.goto(`/mo/practice?fx=${tier}`)
  await s.page.waitForFunction(() => !!window.__moPractice && document.querySelector('.mo')?.dataset.moPractice, null, { timeout: 15000 })
  await s.wait(700)
}
const P = (s) => s.eval(() => ({ screen: window.__moPractice.screen(), sheet: window.__moPractice.sheet(), quiz: window.__moPractice.quiz() }))
const saved = (s) => s.eval((KEY) => JSON.parse(localStorage.getItem(KEY) ?? '[]'), KEY)
/** Everything a student sees: the panel, the check strip and the board's own text. */
const screenText = (s) => s.eval(() => document.querySelector('.mo')?.innerText ?? '')

/** What would state each O2 part's answer (the unit sweep's patterns, on the whole screen). */
const O2_OPEN = {
  1: [/has 12 (valence )?electrons(?! in)/],
  2: [/uses the diagram with/, /σ2p sits below/],
  4: [/bond order (is )?2(?![\d½.])/],
  5: [/has 2 unpaired/, /is paramagnetic/],
  6: [/\(σ2s\)\s*2\s*\(σ\*2s\)\s*2\s*\(σ2p\)\s*2\s*\(π2p\)\s*4\s*\(π\*2p\)\s*2/],
  7: [/bond order goes up/],
}
async function noGiveaway(s, tag, when) {
  const p = await P(s)
  const text = await screenText(s)
  const parts = (p.sheet?.parts ?? []).filter((x) => x.mode === 'asked' && !x.settled)
  const open = parts.map((x) => x.p)
  // part 5 with its count answered asks only the word; part 7 with its orbital answered asks only the direction
  const pats = (x) => (x.p === 5 && /magnetic/.test(x.right ?? '') ? [/is paramagnetic/] : O2_OPEN[x.p] ?? [])
  const hits = parts.flatMap((x) => pats(x).filter((re) => re.test(text)).map((re) => `part ${x.p} ${re}`))
  s.ok(hits.length === 0, `${tag}: ${when}: nothing on screen states an open part's answer (${hits.join('; ')})`)
  // the bands and the unpaired rings wait for parts 4 and 5 (§6.4, T-LEAK)
  const marks = await s.eval(() => ({ bands: document.querySelectorAll('.mo [data-region="board"] .mo-band, .mo [data-region="board"] [data-band]').length, rings: document.querySelectorAll('.mo [data-region="board"] .mo-unpaired-ring, .mo [data-region="board"] [data-ring]').length }))
  if (open.includes(4)) s.ok(marks.bands === 0, `${tag}: ${when}: no bonding or antibonding band while the bond order is open (${marks.bands})`)
  if (open.includes(5)) s.ok(marks.rings === 0, `${tag}: ${when}: no unpaired ring while the unpaired count is open (${marks.rings})`)
}
async function typeIn(s, sel, text) {
  await pressSeen(s, sel, { after: 60 })
  await s.page.keyboard.press('ControlOrMeta+A')
  await s.page.keyboard.press('Backspace')
  await s.page.keyboard.type(text, { delay: 20 })
}
async function cardOn(s) {
  return s.eval(() => {
    const c = [...document.querySelectorAll('.mo .mo-pcoach')].pop()
    const r = c?.getBoundingClientRect()
    return c ? { id: c.dataset.card, text: c.innerText, seen: !!r && r.width > 0 && r.height > 0 } : null
  })
}
async function rightLine(s, sel) {
  return s.eval((sel) => {
    const el = [...document.querySelectorAll(sel)].pop()
    return el ? el.innerText : ''
  }, sel)
}

async function sheetCase(s, tag, tier) {
  // the tab's first screen, reached by keyboard
  const home = await s.eval(() => ({ rows: document.querySelectorAll('.mo .mo-prow').length, sideways: document.scrollingElement.scrollWidth > innerWidth }))
  s.ok(home.rows === 3 && !home.sideways, `${tag}: the Practice tab shows its three rows with no sideways scroll (${JSON.stringify(home)})`)
  let reached = false
  for (let i = 0; i < 25 && !reached; i++) {
    await s.key('Tab')
    reached = await s.eval(() => document.activeElement?.matches('[data-px="open"][data-v="sheets"]') ?? false)
  }
  s.ok(reached, `${tag}: Tab reaches the Exercise sheets row`)
  await s.key('Enter')
  await s.wait(900)
  s.ok((await P(s)).screen === 'picker', `${tag}: Enter on the row opens the picker`)
  await pressSeen(s, '[data-px="sheet"][data-v="o2"]', { after: 1100 })
  let p = await P(s)
  s.ok(p.screen === 'sheet' && p.sheet?.key === 'o2', `${tag}: a press on O2 opens its sheet`)
  await noGiveaway(s, tag, 'the sheet opens')

  // part 1: a wrong count (core electrons counted), then the right one by keyboard
  await typeIn(s, 'input[data-px-in="1"]', '16')
  await s.key('Enter')
  await s.wait(500)
  let c = await cardOn(s)
  s.ok(!!c?.seen && /16/.test(c.text) && !/\b12\b/.test(c.text), `${tag}: part 1's wrong count shows its card, without the total (${c?.id}: ${c?.text.slice(0, 80)})`)
  // design gate r1: the card is in view whole (a phone: the top sheet hung from the top bar, §6.7)
  let seen = await inView(s, '.mo .mo-pcoach', true)
  s.ok(seen.ok, `${tag}: part 1's card is in view whole (${seen.why}; a phone shows it as the top sheet)`)
  await noGiveaway(s, tag, 'part 1 missed')
  await typeIn(s, 'input[data-px-in="1"]', '12')
  await s.key('Enter')
  await s.wait(900)
  // design gate r1: the why-line is in view while what leads on waits (Still: nothing waits, so it is not asked)
  if (tier === 'full') {
    seen = await inView(s, '.mo .mo-pright')
    s.ok(seen.ok, `${tag}: part 1's why-line is in view after the right answer (${seen.why})`)
  }
  await s.wait(1100)
  s.ok(/brings 6/.test(await rightLine(s, '.mo-pright')), `${tag}: part 1 right shows its why-line`)
  // design gate r1 and PM ruling A1: then the open part's control (the diagram minis) is in view under the pinned head;
  // where the panel has room (1360x840) the part's header is in view too; on a phone the minis come first (PM A1)
  seen = await inView(s, '.mo .mo-pminis')
  const head = await inView(s, '.mo .mo-psheet-h')
  s.ok(seen.ok && head.ok, `${tag}: after the read pause the diagram minis and the sheet's head are in view (${seen.why}; head ${head.why})`)
  if (tag.startsWith('1360x840')) {
    const hdr = await inView(s, '.mo [data-k="pp-2"]')
    s.ok(hdr.ok, `${tag}: after the read pause the diagram part's header is in view (${hdr.why})`)
  }
  await noGiveaway(s, tag, 'part 1 right')

  // part 2: the other order, then the right one with key 3
  await pressSeen(s, '.mo-pminis .mo-mini-pick[data-order="mixed"]', { after: 600 })
  c = await cardOn(s)
  s.ok(!!c?.seen && c.id === 'W-MO-35', `${tag}: part 2's other-order pick shows W-MO-35's card (${c?.id})`)
  // a press on the sheet's head takes the focus off any box (the question's text holds key-term buttons), then the key picks
  await s.press('.mo .mo-psheet-h', { after: 60 })
  await s.key('3')
  await s.wait(1400)
  p = await P(s)
  s.ok(p.sheet.parts[1].settled, `${tag}: key 3 picks σ2p below π2p and part 2 settles`)
  const outline = await s.eval(() => document.querySelector('.mo [data-region="board"] .mo-empty-col') === null)
  s.ok(outline, `${tag}: the board draws O2's diagram once part 2 is answered`)

  // part 3: one each before pairing broken in π*2p, then the right fill
  const fill = ['sigma2s', 'sigma2s', 'sigma2s-star', 'sigma2s-star', 'sigma2p', 'sigma2p', 'pi2p-y', 'pi2p-z', 'pi2p-y', 'pi2p-z', 'pi2p-star-y', 'pi2p-star-y']
  // with motion on, wait for the bank's fill demo to be carrying its ball, then fill over it (design gate r1 blocker:
  // the demo stayed on the board for the rest of the session when the first electron landed mid-carry)
  let demoSeen = false
  if (tier === 'full' && (await P(s)).screen === 'sheet') {
    for (let i = 0; i < 60 && !demoSeen; i++) {
      demoSeen = await s.eval(() => !!document.querySelector('.mo-ghost.is-demo'))
      if (!demoSeen) await s.wait(100)
    }
  }
  for (const k of fill) await tapSlot(s, k)
  await noGiveaway(s, tag, 'mid-fill')
  const chips0 = await s.eval(() => [...document.querySelectorAll('.mo [data-region="checks"] .mo-chip')].map((x) => x.dataset.state))
  s.ok(chips0.length === 3 && chips0[1] === 'wait' && chips0[2] === 'wait', `${tag}: the rule chips wait until the check (${chips0})`)
  await pressSeen(s, '[data-px="fill"]', { after: 900 })
  c = await cardOn(s)
  s.ok(!!c?.seen && c.id === 'W-MO-22', `${tag}: the fill check names one each before pairing (${c?.id})`)
  const chips1 = await s.eval(() => [...document.querySelectorAll('.mo [data-region="checks"] .mo-chip')].map((x) => x.dataset.state))
  s.ok(chips1.includes('wrong'), `${tag}: a chip turns wrong on the check (${chips1})`)
  await pressSeen(s, '[data-key="dock:undo"]', { after: 300 })
  await pressSeen(s, '[data-key="dock:undo"]', { after: 300 })
  await tapSlot(s, 'pi2p-star-y')
  await tapSlot(s, 'pi2p-star-z')
  await pressSeen(s, '[data-px="fill"]', { after: 1300 })
  p = await P(s)
  s.ok(p.sheet.parts[2].settled, `${tag}: the right fill settles part 3`)
  // design gate r1 blocker: the board's fill demo (a ball and its orbital tag) leaves with the bank's glow
  await s.wait(300)
  if (tier === 'full') console.log(`  ${tag}: the fill demo was ${demoSeen ? '' : 'not '}seen carrying before the fill`)
  const demo = await s.eval(() => [...document.querySelectorAll('.mo-ghost.is-demo, .mo-snap.is-on')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && Number(getComputedStyle(e).opacity) > 0.05 }).length)
  s.ok(demo === 0, `${tag}: no fill demo left on the board after the fill (${demo}; the demo was ${demoSeen ? '' : 'not '}seen carrying first)`)
  await noGiveaway(s, tag, 'fill right')

  // part 4: every electron counted as bonding (n ÷ 2 = 6; on O2 b ÷ 2 and b − a both give 4, the §9.3 collision card)
  await typeIn(s, 'input[data-px-in="4"]', '6')
  await s.key('Enter')
  await s.wait(500)
  c = await cardOn(s)
  s.ok(!!c?.seen && c.id === 'W-MO-30' && !/bond order is 2|bond order 2\b/.test(c.text), `${tag}: part 4's n ÷ 2 shows W-MO-30's card, without the bond order (${c?.id})`)
  await typeIn(s, 'input[data-px-in="4"]', 'two')
  await s.key('Enter')
  await s.wait(400)
  const note = await rightLine(s, '.mo-pnote')
  s.ok(/for example/.test(note) && !/\b2\b(?![.,]5| 1\/2)/.test(note.replace(/2\.5|2 1\/2/g, '')), `${tag}: text that is not a number says how to type it, never with O2's own bond order (${note})`)
  await typeIn(s, 'input[data-px-in="4"]', '2')
  await s.key('Enter')
  await s.wait(900)
  p = await P(s)
  s.ok(p.sheet.parts[3].settled, `${tag}: part 4 settles`)

  // part 5: 0 (W-MO-22), then 2; the para or dia pick wrong and final on its first try
  await typeIn(s, 'input[data-px-in="5"]', '0')
  await s.key('Enter')
  await s.wait(500)
  c = await cardOn(s)
  s.ok(!!c?.seen && c.id === 'W-MO-22', `${tag}: part 5's 0 shows W-MO-22's card (${c?.id})`)
  await typeIn(s, 'input[data-px-in="5"]', '2')
  await s.key('Enter')
  await s.wait(900)
  await noGiveaway(s, tag, 'count right, word open')
  await pressSeen(s, '[data-px="pick"][data-p="5"][data-v="diamagnetic"]', { after: 900 })
  p = await P(s)
  c = await cardOn(s)
  s.ok(p.sheet.parts[4].settled && !!c?.seen && /paramagnetic/i.test(c.text), `${tag}: the wrong word is final and its card gives the answer with the reason (${c?.id})`)

  // part 6: the other order's configuration, then the right one
  // PM ruling A1: when part 6 opens, its Check (the only way to answer) is on screen with no scroll
  await s.wait(1200)
  seen = await inView(s, '.mo [data-px="check"][data-v="6"]')
  s.ok(seen.ok, `${tag}: part 6's Check is on screen when the part opens (${seen.why})`)
  const build = async (terms) => {
    for (const [lvl, n] of terms) {
      await pressSeen(s, `[data-px="term"][data-v="${lvl}"]`, { after: 120 })
      await pressSeen(s, `[data-px="supn"][data-v="${n}"]`, { after: 120 })
    }
    await pressSeen(s, '[data-px="check"][data-v="6"]', { after: 900 })
  }
  await build([['sigma2s', 2], ['sigma2s-star', 2], ['pi2p', 4], ['sigma2p', 2], ['pi2p-star', 2]])
  c = await cardOn(s)
  s.ok(!!c?.seen && c.id === 'W-MO-45', `${tag}: part 6 in the other order shows W-MO-45's card (${c?.id})`)
  for (let i = 0; i < 5; i++) await pressSeen(s, '[data-px="back"]', { after: 100 })
  await build([['sigma2s', 2], ['sigma2s-star', 2], ['sigma2p', 2], ['pi2p', 4], ['pi2p-star', 2]])
  p = await P(s)
  s.ok(p.sheet.parts[5].settled, `${tag}: the right configuration settles part 6`)

  // PM ruling A1: when part 7 opens, its choices are on screen with no scroll
  await s.wait(1200)
  seen = await inView(s, '.mo [data-px="pick"][data-p="7"]')
  s.ok(seen.ok, `${tag}: part 7's choices are on screen when the part opens (${seen.why})`)
  // part 7: the orbital from the bottom (W-MO-44), the right one; the direction backwards, the right one
  await pressSeen(s, '[data-px="pick"][data-p="7"][data-v="sigma2s"]', { after: 600 })
  c = await cardOn(s)
  s.ok(!!c?.seen && c.id === 'W-MO-44', `${tag}: part 7's orbital from the bottom shows W-MO-44's card (${c?.id})`)
  await pressSeen(s, '[data-px="pick"][data-p="7"][data-v="pi2p-star"]', { after: 900 })
  await pressSeen(s, '[data-px="pick"][data-p="7"][data-v="down"]', { after: 600 })
  c = await cardOn(s)
  s.ok(!!c?.seen && c.id === 'W-MO-42', `${tag}: "goes down" after an antibonding electron leaves shows W-MO-42's card (${c?.id})`)
  await pressSeen(s, '[data-px="pick"][data-p="7"][data-v="up"]', { after: 1500 })
  p = await P(s)
  const done = await s.eval(() => !!document.querySelector('.mo .mo-pdone'))
  s.ok(p.sheet.done && done, `${tag}: the sheet finishes and shows its finished card`)
  await s.wait(2000)
  seen = await inView(s, '.mo [data-px="next"]')
  const card = await inView(s, '.mo .mo-pdone')
  s.ok(seen.ok && card.ok, `${tag}: "Next molecule or ion" and the finished card are in view (${seen.why}; card ${card.why})`)
  await s.wait(600)
  s.ok((await saved(s)).includes('xm:o2'), `${tag}: the finish saves xm:o2 (a part was missed)`)
  const sideways = await s.eval(() => document.scrollingElement.scrollWidth > innerWidth)
  s.ok(!sideways, `${tag}: no sideways scroll on the finished sheet`)
  // the panel itself: a settled row's value (the configuration) fits, and no markup leaks as text (evidence r1 found both)
  const panel = await s.eval(() => {
    const els = [...document.querySelectorAll('.mo [data-region="panel"], .mo [data-region="panel"] .mo-scroll')]
    const over = Math.max(0, ...els.map((e) => e.scrollWidth - e.clientWidth))
    const text = document.querySelector('.mo [data-region="panel"]')?.textContent ?? ''
    const leak = /">|\|false|\|true|<span|class=/.exec(text)?.[0] ?? null
    return { over, leak }
  })
  s.ok(panel.over <= 1, `${tag}: the finished sheet's panel has no sideways overflow (${panel.over} px; a settled row's value must wrap)`)
  s.ok(!panel.leak, `${tag}: no markup shows as text in the panel (${panel.leak}; escape markup put in an attribute)`)
  void tier
}

async function reloadCase(s, tag, tier) {
  // (held sideways the top bar sits over the panel's top, so presses go through pressSeen)
  await s.goto(`/mo/practice?fx=${tier}`)
  await s.page.waitForFunction(() => !!window.__moPractice && window.__moPractice.screen() === 'sheet', null, { timeout: 15000 }).catch(() => {})
  await s.wait(600)
  const p = await P(s)
  s.ok(p.screen === 'sheet' && p.sheet?.key === 'o2', `${tag}: a reload lands back on the O2 sheet (${p.screen} ${p.sheet?.key})`)
  s.ok((await saved(s)).includes('xm:o2'), `${tag}: xm:o2 is still saved after the reload`)
  // the restored sheet's pieces take presses once their entrance has ended (the painter's settle)
  await s.page.waitForFunction(() => { const b = document.querySelector('.mo [data-px="picker"]'); return !!b && getComputedStyle(b.closest('.mo-piece') ?? b).pointerEvents !== 'none' }, null, { timeout: 4000 }).catch(() => {})
  const links = await s.eval(() => [...document.querySelectorAll('[data-px="picker"]')].map((x) => `${x.closest('[data-region]')?.dataset.region ?? 'outside'}:${Math.round(x.getBoundingClientRect().height)}`).join(' '))
  if (links.split(' ').length > 1) console.log(`  ${tag}: back links on the page: ${links}`)
  await pressSeen(s, '.mo-psheet-head [data-px="picker"]', { after: 900 })
  const again = await s.eval(() => document.querySelector('.mo [data-px="sheet"][data-v="o2"]')?.dataset.state)
  s.ok(again === 'again', `${tag}: the picker marks O2 to try again (${again})`)
}

/** Answers the quiz's open part right (or with `wrong`, a wrong choice), with real presses or keys. */
async function answerQuiz(s, wrong = false, useKeys = false) {
  const q = (await P(s)).quiz
  if (!q || q.view !== 'quiz' || q.done) return q
  const value = wrong && q.choices ? q.choices.find((x) => x !== q.right) : q.right
  if (q.ask === 'tallies') {
    const [b, a] = (wrong ? '0:0' : q.right).split(':')
    await typeIn(s, 'input[data-qin="b"]', b)
    await typeIn(s, 'input[data-qin="a"]', a)
    await s.press('[data-px="qtally"]', { after: 700 })
  } else if (q.ask === 'stack') {
    for (const lv of q.right.split(',')) await s.press(`[data-px="qstack"][data-v="${lv}"]`, { after: 120 })
    await s.press('[data-px="qstackcheck"]', { after: 700 })
  } else if (q.ask === 'order') await s.press(`.mo-pminis .mo-mini-pick[data-order="${value}"]`, { after: 700 })
  else if (q.ask === 'mistake') await s.press(`.mo-pboard [data-px="level"][data-v="${value}"]`, { after: 700 })
  else if (useKeys && q.choices) {
    // a digit typed into a number box is the box's: with a box focused, a press on the choices' how-to line takes the
    // focus off it first (only then: a press on the question's text can land on a key-term word)
    if (await s.eval(() => document.activeElement instanceof HTMLInputElement)) await pressSeen(s, '.mo [data-k^="qch-"]', { after: 40 })
    await s.key(String(q.choices.indexOf(value) + 1))
    await s.wait(700)
  } else await s.press(`[data-px="qpick"][data-v="${value}"]`, { after: 700 })
  return q
}

async function quizCase(s, tag) {
  // from the picker (the reload case ends there) its back link goes home
  if ((await P(s)).screen === 'sheet') await pressSeen(s, '.mo-psheet-head [data-px="picker"]', { after: 900 })
  if ((await P(s)).screen !== 'home') await pressSeen(s, '[data-px="home"]', { after: 900 })
  await s.press('[data-px="open"][data-v="quiz"]', { after: 1000 })
  let q = (await P(s)).quiz
  s.ok(q?.view === 'cards', `${tag}: the quiz opens on its cards (${q?.view})`)
  // the card's picture is drawn on the board (the orbital pair on the first card)
  const pic = await s.eval(() => {
    const el = document.querySelector('.mo .mo-pboard > *')
    const r = el?.getBoundingClientRect()
    return { seen: !!r && r.width > 0 && r.height > 0, kind: el?.className ?? null }
  })
  s.ok(pic.seen, `${tag}: the first card's picture is on the board (${pic.kind})`)
  await s.press('[data-px="cnext"]', { after: 800 })
  await s.press('[data-px="cskip"]', { after: 1000 })
  q = (await P(s)).quiz
  s.ok(q?.view === 'quiz', `${tag}: "Skip to the quiz" starts the questions`)
  // one wrong pick shows its card
  let wrongSeen = false
  let knownRow = null
  for (let i = 0; i < 90 && !knownRow; i++) {
    q = (await P(s)).quiz
    if (!q || q.view !== 'quiz') break
    if (q.done) {
      if (q.known?.length) knownRow = q.known[0]
      await s.press('[data-px="qnext"]', { after: 900 })
      continue
    }
    // a pick with a wrong choice to press (the level stack is built, never picked, so answerQuiz builds it right)
    const tryWrong = !wrongSeen && q.choices && q.choices.length > 2 && q.ask !== 'order' && q.ask !== 'mistake' && q.ask !== 'pairPic' && q.ask !== 'stack'
    await answerQuiz(s, tryWrong, i % 3 === 1)
    if (tryWrong) {
      const c = await cardOn(s)
      wrongSeen = !!c?.seen
      s.ok(wrongSeen, `${tag}: a wrong quiz pick shows its card (${q.kind} ${c?.id})`)
    }
  }
  s.ok(!!knownRow, `${tag}: answering right brings a quiz row to known (${knownRow})`)
  await s.wait(600)
  if (knownRow) s.ok((await saved(s)).includes(`q:${knownRow}`), `${tag}: the known row is saved as q:${knownRow}`)
  const sideways = await s.eval(() => document.scrollingElement.scrollWidth > innerWidth)
  s.ok(!sideways, `${tag}: no sideways scroll in the quiz`)
  // design gate r1: a series sheet glows the number box first (a selector list had picked the rail above it)
  await s.press('[data-px="home"]', { after: 900 })
  await s.press('[data-px="open"][data-v="series"]', { after: 1000 })
  const first = await s.eval(() => document.querySelector('.mo [data-px="series"], .mo [data-px="sopen"], .mo .mo-pseries-list button')?.outerHTML.slice(0, 120) ?? null)
  await s.press('.mo .mo-pseries-list button', { after: 1200 })
  const cue = await s.eval(() => window.__moPractice.cue())
  s.ok(/^sbo-/.test(cue ?? ''), `${tag}: the series sheet glows the bond order box (${cue}; ${first ? 'list' : 'no list'})`)
}

export async function* practiceSessions(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : ['desktop', '390x664']
  const tiers = args[1] ? args[1].split(',') : ['full', 'still']
  console.log(`check-mo practice (M-PRACTICE) against ${baseUrl()} (${sizes.join(', ')}; ${tiers.join(', ')})`)
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still' })
      const tag = `${size} ${tier}`
      try {
        await open(s, tier, ALL)
        await sheetCase(s, tag, tier)
        await reloadCase(s, tag, tier)
        await quizCase(s, tag)
      } catch (e) {
        s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
        console.log(`  FAIL ${tag}: ${String(e).split('\n')[0]}`)
      }
      console.log(`  ${tag}: ${s.passed} passed, ${s.failed.length} failed`)
      yield s
    }
}
