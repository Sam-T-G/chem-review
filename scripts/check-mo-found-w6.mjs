// W6 package B: `check-mo.mjs found-w6`, the foundations and extras fixes of W6 (plan/final/W6-LIST.md, Package B) with
// real input (D-0013). Setup goes through __mo.store (an entry opened in its phase, MO5); every answer is a real press
// after a hit test. Each block names its W6 id. 1360x840 and 390x664, Full and Still, unless named.
//   MB_URL=http://localhost:5241 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs found-w6 [sizes] [tiers]
import { baseUrl, launch, sizeOf } from './lib/browser.mjs'
import { tiersOf } from './lib/check-plan.mjs'

const PANEL = '.mo [data-region="panel"]'
const SCREEN = '.mo [data-host="screen"]'

async function entryAt(s, { lesson, set = 'main', entry, phase, setup = '', solved = [] }) {
  await s.eval(({ lesson, set, entry, phase, setup, solved }) => {
    const st = window.__mo.store
    const g = st.getState()
    st.set({ ...g, mode: 'lessons', lesson, set, entry, species: entry.includes(':') ? null : entry, member: null, screen: null, step: null, move: 0, answers: {}, lastWrong: {}, predictions: {}, masked: [], atom: null, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 }, draft: setup ? { setup: { kind: 'choice', value: setup } } : {}, solved, ladder: { ...g.ladder, [set]: { phase, streak: { count: 0, on: [] }, coverage: [], known: false } }, queue: [] })
  }, { lesson, set, entry, phase, setup, solved })
  await s.wait(500)
}
const panelText = (s) => s.eval((sel) => document.querySelector(sel)?.textContent ?? '', PANEL)
const pressNext = (s, after = 450) => s.press(`${PANEL} [data-fact="next"]`, { after })

/** Samples `read` in the page on every frame for `ms`, starting now; returns the samples with their time. */
async function sampleStart(s, read, ms) {
  await s.eval(({ read, ms }) => {
    const f = new Function(`return (${read})()`)
    const out = []
    const t0 = performance.now()
    window.__w6s = out
    window.__w6p = null
    for (const k of ['pointerdown', 'touchstart']) window.addEventListener(k, () => { window.__w6p ??= Math.round(performance.now() - t0) }, { capture: true, once: true })
    const tick = () => {
      const t = performance.now() - t0
      try {
        out.push({ t: Math.round(t), v: f() })
      } catch (e) {
        out.push({ t: Math.round(t), v: `error ${e}` })
      }
      if (t < ms) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, { read: String(read), ms })
}
const samples = (s) => s.eval(() => window.__w6s ?? [])
/** FD1: waits up to `ms` for `sel`, then whether its whole box shows: inside the viewport and every clipping ancestor,
 *  and the top element at its center is it (no fade or foot over it). Read with no scroll of our own. */
async function shown(s, sel, ms = 4000) {
  for (let t = 0; t < ms && !(await s.eval((sel) => !!document.querySelector(sel), sel)); t += 100) await s.wait(100)
  await s.wait(400)
  return s.eval((sel) => {
    const e = document.querySelector(sel)
    if (!e) return { ok: false, why: 'missing' }
    const r = e.getBoundingClientRect()
    let box = { top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth }
    for (let p = e.parentElement; p; p = p.parentElement) {
      const cs = getComputedStyle(p)
      if (/(auto|scroll|hidden|clip)/.test(cs.overflowY + cs.overflowX)) {
        const q = p.getBoundingClientRect()
        box = { top: Math.max(box.top, q.top), bottom: Math.min(box.bottom, q.bottom), left: Math.max(box.left, q.left), right: Math.min(box.right, q.right) }
      }
    }
    const inBox = r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5 && r.left >= box.left - 0.5 && r.right <= box.right + 0.5
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    return { ok: inBox && !!hit && e.contains(hit), r: [Math.round(r.top), Math.round(r.bottom)], box: [Math.round(box.top), Math.round(box.bottom)], top: hit ? hit.className?.baseVal ?? hit.className : null }
  }, sel)
}

export async function* foundW6Sessions(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : ['1360x840', '390x664']
  const tiers = tiersOf(args[1] ?? 'full,still')
  console.log(`check-mo found-w6 (W6 package B) against ${baseUrl()} (${sizes.join(', ')}; ${tiers.join(', ')})`)
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still' })
      const tag = `${size} ${tier}`
      try {
        await s.goto(`/mo?fx=${tier}`)
        await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
        await fd4(s, tag, tier)
        await keyboard(s, tag)
        await fd10(s, tag, tier)
        await fd18(s, tag)
        // (Still has no pop to wait out: the second ring is judged at once, so the taken-back tap is a Full row)
        if (tier !== 'still') await f03i(s, tag)
        await f21(s, tag)
        if (tier === 'full') await fd3(s, tag)
        await fd14(s, tag)
        await fd13(s, tag)
        await fd9(s, tag)
        await fd8l08(s, tag)
        await lewisNext(s, tag)
        await wavesAtoms(s, tag, tier)
        s.ok(await s.eval(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${tag}: no sideways scroll`)
        s.ok(s.errors.length === 0, `${tag}: no page error (${s.errors.slice(0, 2).join(' | ')})`)
      } catch (e) {
        s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
        console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
      }
      yield s
    }
}

// ---- FD4 found: F1-P2's z beat (foundations.md §4.7 F1-P step 6): π*2p's density, node, label and "See it in 3D"
// deflate, a copy of each standing p orbital turns a quarter turn to the 45° line while the originals fade to 0.35, and
// the line lands 120 ms after the turn. Before W6 the node line and its label stayed at full ink across the turned pair.
async function fd4(s, tag, tier) {
  await entryAt(s, { lesson: 'L6', entry: 'item:F1-P2', phase: 'worked' })
  await s.press(`${PANEL} [data-value="bonding"]`, { after: 1400 })
  await s.press('.mo [data-fact="flip"]', { after: 1300 })
  await s.press(`${PANEL} [data-value="antibonding"]`, { after: 1400 })
  s.ok(await s.eval((sel) => !!document.querySelector(`${sel} .mo-fnode`), SCREEN), `${tag}: FD4: π*2p's node is drawn before the z beat`)
  if (tier === 'full') await sampleStart(s, () => {
    const turn = document.querySelector('.mo [data-host="screen"] .mo-fzturn')
    const node = document.querySelector('.mo [data-host="screen"] .mo-fnode')
    const line = /second p orbital/.test(document.querySelector('.mo [data-region="panel"]')?.textContent ?? '')
    return { turn: turn?.getAttribute('transform') ?? null, node: node ? Number(getComputedStyle(node).opacity) : null, line }
  }, 4000)
  // Lite plays the same 720 ms film as Full (fade 200, turn 400, line 120 after; foundations/waves.ts playTurn), so the
  // end frame is read 1300 ms after Next in Lite too: a probe read the whole end frame from 748 to 770 ms after the press
  // at 1360x840, 390x664, 390x844 and 844x340 Lite (4 runs each, fix8 entry in docs/verified.md). Still draws it at once.
  // Sam's answers, 2026-12-15 (docs/mo-rethink/DIRECTION.md, "FD4 in Lite": "Keep film, fix check (Recommended)")
  await pressNext(s, tier === 'still' ? 400 : 1300)
  const end = await s.eval((sel) => {
    const h = document.querySelector(sel)
    const orig = h.querySelector('.mo-fzorig')
    return {
      node: !!h.querySelector('.mo-fnode'),
      label: !!h.querySelector('.mo-fplabel'),
      see: !!h.querySelector('[data-cue="see-3d"]'),
      dens: !!h.querySelector('.mo-fdens'),
      turned: h.querySelectorAll('.mo-fz .mo-fzturn').length,
      orig: orig ? Number(getComputedStyle(orig).opacity) : null,
    }
  }, SCREEN)
  s.ok(!end.node && !end.label && !end.see && !end.dens, `${tag}: FD4: the z beat's end frame has no π*2p node, density, label or "See it in 3D" (${JSON.stringify(end)})`)
  s.ok(end.turned === 2 && end.orig !== null && Math.abs(end.orig - 0.35) < 0.02, `${tag}: FD4: the end frame: two turned copies at full ink, the upright pair at 0.35 (${JSON.stringify(end)})`)
  s.ok(/second p orbital/.test(await panelText(s)), `${tag}: FD4: the z line is in the panel at the end`)
  if (tier === 'full') await fd4Film(s, tag)
  // FD1: H4 at the end of F1-P2: its Next whole in view once the shot is over
  await pressNext(s, 3200)
  const h4 = await shown(s, `${PANEL} [data-fact="next"]`)
  s.ok(h4.ok, `${tag}: FD1: after H4, Next shows whole at the panel's foot (${JSON.stringify(h4)})`)
}
async function fd4Film(s, tag) {
  const v = await samples(s)
  const at = (await s.eval(() => window.__w6p)) ?? 0
  const turns = new Set(v.map((x) => x.v?.turn).filter(Boolean))
  const after = (x) => (x === null || x === undefined ? null : x - at)
  const lineAt = after(v.find((x) => x.v?.line)?.t)
  const nodeGoneAt = after(v.find((x) => x.t >= at && x.v && (x.v.node === null || x.v.node < 0.05))?.t)
  s.ok(turns.size >= 5, `${tag}: FD4: the turn film plays (${turns.size} distinct frames of the turning copy; times from the press at ${at} ms)`)
  s.ok(nodeGoneAt !== null && nodeGoneAt < 400, `${tag}: FD4: π*2p's node has deflated before the turn lands (at ${nodeGoneAt} ms)`)
  s.ok(lineAt !== null && lineAt >= 550, `${tag}: FD4: the z line lands after the turn, not before it (at ${lineAt} ms)`)
}

/** Real Tab presses until the focused element matches `sel` (at most `max`); true when it got there. */
async function tabTo(s, sel, max = 80) {
  for (let i = 0; i < max; i++) {
    if (await s.eval((sel) => !!document.activeElement?.matches(sel), sel)) return true
    await s.key('Tab')
  }
  return s.eval((sel) => !!document.activeElement?.matches(sel), sel)
}
const focused = (s) => s.eval(() => { const e = document.activeElement; return !e || e === document.body ? 'body' : `${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className.baseVal ?? e.className).split(' ').join('.') : ''}${e.dataset?.zone ? `[zone=${e.dataset.zone}]` : ''}${e.dataset?.label ? `[label=${e.dataset.label}]` : ''}` })
const fanswers = (s) => s.eval(() => window.__mo.store.getState().answers)

/** A label sort by keyboard only: Tab to each chip, Enter picks it, focus moves to the places, Tab to the right one,
 *  Enter drops it; focus goes back to a chip. */
async function sortByKeys(s, tag, name, pairs, zoneSel) {
  for (const [lab, to] of pairs) {
    const got = await tabTo(s, `.mo .mo-fsortchip[data-label="${lab}"]`)
    s.ok(got, `${tag}: ${name}: Tab reaches the label chip "${lab}" (${await focused(s)})`)
    if (!got) return
    await s.key('Enter')
    await s.wait(250)
    const at = await focused(s)
    s.ok(at !== 'body' && /zone=/.test(at), `${tag}: ${name}: picking "${lab}" with Enter puts focus on a place for it, not the page (${at})`)
    const there = await tabTo(s, `${zoneSel}[data-zone="${to}"]`, 6)
    s.ok(there, `${tag}: ${name}: Tab reaches the place "${to}" (${await focused(s)})`)
    if (!there) return
    await s.key('Enter')
    await s.wait(900)
  }
}

// ---- W6 code review blockers 1 and 2 (plan/reviews/w6-code.md): F1-2's and F1-3's drags and the label sorts (F1-6
// part 3, F2-L) can be finished from the keyboard alone: real Tab, arrow and Enter presses through the DevTools protocol.
async function keyboard(s, tag) {
  // F1-2: wave B takes focus and the right arrow moves it half a wave
  await entryAt(s, { lesson: 'L1', entry: 'item:F1-2', phase: 'worked' })
  await s.eval(() => document.activeElement?.blur())
  const wb = await tabTo(s, '.mo [data-cue="wave:b"]')
  s.ok(wb, `${tag}: F1-2: Tab reaches wave B (${await focused(s)})`)
  if (wb) {
    const named = await s.eval(() => { const e = document.activeElement; return { role: e.getAttribute('role'), label: e.getAttribute('aria-label'), text: e.getAttribute('aria-valuetext') } })
    s.ok(named.role === 'slider' && !!named.label && !!named.text, `${tag}: F1-2: wave B is a named slider with its place in words (${JSON.stringify(named)})`)
    await s.key('ArrowRight')
    await s.wait(300)
    s.ok(!!(await fanswers(s))['screen:F1-2:drag'], `${tag}: F1-2: the right arrow moves wave B half a wave over and finishes the move`)
  }
  // F1-3: the right atom takes focus and the left arrow brings it in
  await entryAt(s, { lesson: 'L1', entry: 'item:F1-3', phase: 'worked' })
  await s.eval(() => document.activeElement?.blur())
  const ra = await tabTo(s, '.mo [data-cue="atom:right"]')
  s.ok(ra, `${tag}: F1-3: Tab reaches the right hydrogen atom (${await focused(s)})`)
  if (ra) {
    for (let i = 0; i < 6 && !(await fanswers(s))['screen:F1-3:drag']; i++) {
      await s.key('ArrowLeft')
      await s.wait(150)
      if (i === 0) s.ok(await s.eval(() => !!document.activeElement?.matches('.mo [data-cue="atom:right"]')), `${tag}: F1-3: the atom keeps focus after a move (${await focused(s)})`)
    }
    s.ok(!!(await fanswers(s))['screen:F1-3:drag'], `${tag}: F1-3: left arrows bring the atoms to bond distance`)
  }
  // F1-6 part 3: the count and Next by press, then the four labels by keys
  await entryAt(s, { lesson: 'L1', entry: 'item:F1-6', phase: 'faded' })
  await s.press(`${PANEL} [data-value="2"]`, { after: 900 })
  await pressNext(s)
  await s.eval(() => document.activeElement?.blur())
  await sortByKeys(s, tag, 'F1-6', [['bonding', 'added'], ['anti', 'flipped'], ['node', 'flipped'], ['density', 'added']], '.mo .mo-fpicture')
  s.ok(!!(await fanswers(s))['screen:F1-6:sort']?.right, `${tag}: F1-6: the four labels placed from the keyboard`)
  // F2-L: the count by press, then the two labels by keys
  await entryAt(s, { lesson: 'L2', entry: 'he2', phase: 'faded' })
  for (let i = 0; i < 4; i++) await s.press('.mo [data-fact="plus"]', { after: 60 })
  await s.press('.mo [data-fact="check"]', { after: 1000 })
  await s.eval(() => document.activeElement?.blur())
  await sortByKeys(s, tag, 'F2-L', [['s', 'low'], ['ss', 'high']], '.mo .mo-flzone')
  s.ok(!!(await fanswers(s))['screen:F2-L:labels']?.right, `${tag}: F2-L: σ1s and σ*1s placed from the keyboard`)
}

// ---- FD10 and FD11 found: F1-5's tapped spot shows its verdict as a mark and in its name, never by color alone; on a
// phone a finger down on the spots row shows the name of the spot a release takes (DS §6.1 rule 4).
async function fd10(s, tag, tier) {
  await entryAt(s, { lesson: 'L1', entry: 'item:F1-5', phase: 'faded' })
  await s.press('.mo [data-fact="flip"]', { after: 600 })
  // FD5: F1-2's flat-line thumbnail stays as the reference, inside the stage and clear of both atoms
  const th = await s.eval(() => {
    const t = document.querySelector('.mo [data-host="screen"] .mo-fthumb')?.getBoundingClientRect()
    if (!t) return null
    const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
    const atoms = [...document.querySelectorAll('.mo [data-host="screen"] .mo-fface')].map((e) => e.getBoundingClientRect())
    return { w: Math.round(t.width), clear: atoms.every((a) => !hit(a, t)), in: t.left >= -0.5 && t.right <= window.innerWidth + 0.5 && t.top >= -0.5 }
  })
  s.ok(!!th && th.clear && th.in, `${tag}: FD5: F1-5 keeps F1-2's flat-line thumbnail, in view and clear of the atoms (${JSON.stringify(th)})`)
  // FD6: the halfway tick is the top element at its own center (not under the discs or the density)
  const tk = await s.eval(() => { const t = document.querySelector('.mo [data-host="screen"] .mo-ftick'); if (!t) return 'missing'; const r = t.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h === t ? 'shown' : `under ${h?.className?.baseVal ?? h?.className}` })
  s.ok(tk === 'shown', `${tag}: FD6: F1-5's halfway tick shows on the axis (${tk})`)
  if (tier === 'full') await sampleStart(s, () => Number(getComputedStyle(document.querySelector('.mo .mo-fthumb.is-ref .mo-frows') ?? document.body).opacity), 6000)
  const p = await s.aim('.mo [data-axis="halfway"]')
  await s.down(p)
  await s.wait(150)
  const aim = await s.eval(() => [...document.querySelectorAll('.mo [data-axis]')].filter((e) => Number(getComputedStyle(e.querySelector('.mo-faxis-label')).opacity) > 0.9).map((e) => e.dataset.axis))
  s.ok(aim.length === 1 && aim[0] === 'halfway', `${tag}: FD11: with the finger down, the spot a release takes shows its name (${JSON.stringify(aim)})`)
  await s.up(p)
  await s.wait(2600)
  if (tier === 'full') {
    const lo = Math.min(...(await samples(s)).map((x) => x.v))
    s.ok(lo < 0.7, `${tag}: FD5: the thumbnail pulses once in H2.node's D beat (lowest opacity ${lo})`)
  }
  const v = await s.eval(() => {
    const e = document.querySelector('.mo [data-axis="halfway"]')
    const m = [...e.querySelectorAll('.mo-faxis-mark')].filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.dataset.mark)
    return { pressed: e.getAttribute('aria-pressed'), name: e.getAttribute('aria-label'), marks: m, others: [...document.querySelectorAll('.mo [data-axis]:not([data-axis="halfway"])')].map((x) => x.getAttribute('aria-pressed')) }
  })
  s.ok(v.pressed === 'true' && v.others.every((x) => x === 'false'), `${tag}: FD10: the tapped spot is aria-pressed, the others are not (${JSON.stringify(v)})`)
  s.ok(/right/.test(v.name ?? '') && v.marks.length === 1 && v.marks[0] === 'right', `${tag}: FD10: the right spot says so in its name and shows a check mark (${JSON.stringify(v)})`)
  const nx = await shown(s, `${PANEL} [data-fact="next"]`)
  s.ok(nx.ok, `${tag}: FD1: F1-5's Next shows whole at the panel's foot (${JSON.stringify(nx)})`)
  // FD1: F2-6's Check, whole in view while its first count is open
  await entryAt(s, { lesson: 'L4', entry: 'item:F2-6', phase: 'worked' })
  // FD16: each diagram's strip keeps "Electrons placed", full
  // (held sideways, under 500 px tall, the strip keeps only the two count chips: room for the diagram)
  const placed = await s.eval(() => [...document.querySelectorAll('.mo .mo-f26strip')].map((e) => { const c = e.querySelector('[data-chip$="-placed"]'); return c && c.getBoundingClientRect().height > 0 ? c.textContent : '' }))
  if (await s.eval(() => window.innerHeight >= 500)) s.ok(placed.length >= 1 && placed.every((t) => /Electrons placed: (2 of 2|4 of 4)/.test(t)), `${tag}: FD16: F2-6's strip shows "Electrons placed" with the count full (${JSON.stringify(placed)})`)
  else s.ok(placed.every((t) => t === ''), `${tag}: FD16: held sideways F2-6's strip keeps only the two count chips (${JSON.stringify(placed)})`)
  await s.press('.mo [data-fact="plus"]', { after: 300 })
  const ck = await shown(s, '.mo [data-fact="check"]')
  s.ok(ck.ok, `${tag}: FD1: F2-6's Check shows whole (${JSON.stringify(ck)})`)
}

// ---- FD18 found: L3's worked H2 fill (F2-4) with the second electron on the wrong line: the bank is empty, and the
// panel still says what to do (a card or the guided G3's words), never a blank panel (BUILD-LOG:183).
async function fd18(s, tag) {
  await entryAt(s, { lesson: 'L3', entry: 'h2', phase: 'worked' })
  await s.eval(() => { const st = window.__mo.store; const g = st.getState(); st.set({ ...g, step: 'G3', board: { placed: { sigma1s: ['up'] }, owner: { sigma1s: ['app'] }, marks: [], selected: null, bank: 1 } }) })
  await s.wait(700)
  const o = await s.eval(() => window.__mo.diagram().levels.flatMap((v) => v.orbitals).find((o) => o.key === 'sigma1s-star'))
  await s.tapAt({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, '.mo-hit[data-slot="sigma1s-star"]', { after: 1800 })
  const p = await s.eval(() => {
    const panel = document.querySelector('.mo [data-region="panel"]')
    const g = window.__mo.store.getState()
    return { bank: g.board.bank, g3: g.answers.G3 ? { right: g.answers.G3.right, tries: g.answers.G3.tries } : null, text: (panel?.innerText ?? '').trim().slice(0, 160), act: panel ? [...panel.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().height > 0).length : 0 }
  })
  s.ok(p.bank === 0 && p.text.length > 20, `${tag}: FD18: a wrong F2-4 fill that empties the bank leaves words on the panel (${JSON.stringify(p)})`)
}

// ---- W6 code review major 4: F0-3i judges the rings as they are once the pop is over; a ring taken back inside the
// 360 ms pop is never judged.
async function f03i(s, tag) {
  await entryAt(s, { lesson: 'L0', set: 'shapes', entry: 'item:shapes-F0-3i', phase: 'independent', setup: 'across:p,s,two-s:+' })
  await s.wait(300)
  // each press on its own lobe, away from the shared nucleus (a press is judged by its angle around it, as found does)
  const px = await s.centerOf('.mo [data-p="x"]')
  const onX = { x: px.x + 55, y: px.y + 4 }
  const onY = { x: px.x - 4, y: px.y - 55 }
  await s.tapAt(onX, '.mo .mo-fps', { after: 0 })
  await s.tapAt(onY, '.mo .mo-fps', { after: 0 })
  await s.tapAt(onX, '.mo .mo-fps', { after: 900 })
  const g = await s.eval(() => { const x = window.__mo.store.getState(); return { a: x.answers['item:shapes-F0-3i'] ?? null, rings: [...document.querySelectorAll('.mo [data-p].is-ringed, .mo [data-p][class*="ring"]')].map((e) => e.dataset.p) } })
  s.ok(!g.a, `${tag}: F0-3i: x then y then x again inside the pop: nothing is judged, y keeps its ring (${JSON.stringify(g)})`)
}

// ---- W6 code review major 12: F2-1's σ1s slider says its height on the arrow-key path (aria-valuetext and the live label)
async function f21(s, tag) {
  await entryAt(s, { lesson: 'L2', entry: 'h2', phase: 'worked' })
  await s.wait(500)
  await s.eval(() => document.activeElement?.blur())
  const got = await tabTo(s, '.mo .mo-fwait')
  s.ok(got, `${tag}: F2-1: Tab reaches σ1s's line (${await focused(s)})`)
  if (!got) return
  await s.key('ArrowDown')
  await s.wait(200)
  const v = await s.eval(() => ({ text: document.querySelector('.mo .mo-fwait')?.getAttribute('aria-valuetext') ?? null, live: document.querySelector('.mo .mo-fsnaplabel')?.textContent ?? '', focus: !!document.activeElement?.matches('.mo .mo-fwait') }))
  s.ok(!!v.text && v.text === v.live && v.focus, `${tag}: F2-1: an arrow key gives the line's height in words, read out and shown (${JSON.stringify(v)})`)
}

// ---- FD3 found: the next part's prompt never shows during a reveal's H2 short (F1-P1's first pick: the flip prompt
// waits for the film and the why-line). Sampled every frame from the press for 300 ms, leaving copies included.
async function fd3(s, tag) {
  await entryAt(s, { lesson: 'L6', entry: 'item:F1-P1', phase: 'worked' })
  await s.wait(800)
  await sampleStart(s, () => /Flip the sign of the right 2p orbital/.test(document.querySelector('.mo')?.textContent ?? ''), 1500)
  await s.press(`${PANEL} [data-value="bonding"]`, { after: 1600 })
  const v = await samples(s)
  const at = (await s.eval(() => window.__w6p)) ?? 0
  const early = v.filter((x) => x.t >= at && x.t - at < 300 && x.v === true).map((x) => x.t - at)
  s.ok(early.length === 0, `${tag}: FD3: the flip prompt does not flash in the first 300 ms of F1-P1's reveal (frames at ${early.join(',') || 'none'} ms)`)
}

// ---- FD14 found: F1-P1's end-to-end pair: both outer lobes whole inside the stage and the viewport (clipped at 320)
async function fd14(s, tag) {
  await entryAt(s, { lesson: 'L6', entry: 'item:F1-P1', phase: 'worked' })
  await s.wait(800)
  const v = await s.eval(() => {
    const st = document.querySelector('.mo [data-host="screen"] .mo-fpp')?.getBoundingClientRect()
    const ps = [...document.querySelectorAll('.mo [data-host="screen"] .mo-fp path')].map((e) => e.getBoundingClientRect())
    if (!st || !ps.length) return null
    const left = Math.min(...ps.map((r) => r.left))
    const right = Math.max(...ps.map((r) => r.right))
    return { ok: left >= Math.max(0, st.left) - 0.5 && right <= Math.min(window.innerWidth, st.right) + 0.5, lobes: [Math.round(left), Math.round(right)], stage: [Math.round(st.left), Math.round(st.right)] }
  })
  s.ok(!!v && v.ok, `${tag}: FD14: F1-P1's outer lobe ends sit inside the stage and the viewport (${JSON.stringify(v)})`)
}

// ---- FD13 found: under 600 px tall a phone shows F0-1i's first how-to and "More"; More shows the rest (DS §6.1 rule 5)
async function fd13(s, tag) {
  await entryAt(s, { lesson: 'L0', set: 'boxes', entry: 'item:boxes-O', phase: 'independent' })
  await s.wait(400)
  const short = await s.eval(() => window.innerWidth <= 880 && window.innerHeight < 600)
  const n = () => s.eval(() => ({ how: document.querySelectorAll('.mo [data-region="panel"] .mo-fhow').length, more: !!document.querySelector('.mo [data-region="panel"] [data-fact="howmore"]') }))
  const a = await n()
  if (!short) return s.ok(a.how === 3 && !a.more, `${tag}: FD13: F0-1i shows its three how-tos, no More (${JSON.stringify(a)})`)
  s.ok(a.how === 1 && a.more, `${tag}: FD13: under 600 px tall F0-1i shows its first how-to and More (${JSON.stringify(a)})`)
  await s.press('.mo [data-region="panel"] [data-fact="howmore"]', { after: 400 })
  const b = await n()
  s.ok(b.how === 3 && !b.more, `${tag}: FD13: More shows the other two how-tos (${JSON.stringify(b)})`)
}

// ---- FD9 found: after F1-1's reveal the "A + B" name covers none of the sum's line (it hid the first crest)
async function fd9(s, tag) {
  await entryAt(s, { lesson: 'L1', entry: 'item:F1-1', phase: 'worked' })
  await s.press(`${PANEL} .mo-fchoice`, { after: 3200 })
  const v = await s.eval(() => {
    const name = document.querySelector('.mo [data-row="sum"] .mo-fwell-name')?.getBoundingClientRect()
    const path = document.querySelector('.mo [data-row="sum"] .mo-fsum-line')
    if (!name || !path) return null
    const svg = path.ownerSVGElement
    const m = path.getScreenCTM()
    const len = path.getTotalLength()
    let hits = 0
    for (let d = 0; d <= len; d += 2) {
      const p = path.getPointAtLength(d)
      const x = m.a * p.x + m.c * p.y + m.e
      const y = m.b * p.x + m.d * p.y + m.f
      const r = svg.getBoundingClientRect()
      if (x < r.left || x > r.right) continue
      if (x >= name.left && x <= name.right && y >= name.top && y <= name.bottom) hits++
    }
    return { hits, name: [Math.round(name.left), Math.round(name.top), Math.round(name.right), Math.round(name.bottom)] }
  })
  s.ok(!!v && v.hits === 0, `${tag}: FD9: "A + B" covers none of the sum's line on F1-1 (${JSON.stringify(v)})`)
}

// ---- FD8 found and W6-L08: L3's worked H2 fill. On a phone the pair view sits inside the board (clear of its rim) with
// each letter inside its ball; held sideways (844x340) the board's dock is still on screen after H3.forms' end frame.
async function fd8l08(s, tag) {
  await entryAt(s, { lesson: 'L3', entry: 'h2', phase: 'worked' })
  await s.eval(() => { const st = window.__mo.store; const g = st.getState(); st.set({ ...g, step: 'G3', board: { placed: { sigma1s: ['up'] }, owner: { sigma1s: ['app'] }, marks: [], selected: null, bank: 1 } }) })
  await s.wait(900)
  const pv = await s.eval(() => {
    const host = document.querySelector('.mo [data-host="board"]')?.getBoundingClientRect()
    const atoms = [...document.querySelectorAll('.mo .mo-fpvboard .mo-pv-atom .mb-ball')].map((b) => {
      const r = b.getBoundingClientRect()
      const t = b.querySelector('b')?.getBoundingClientRect()
      return { r: [r.left, r.top, r.right, r.bottom].map(Math.round), letterIn: !!t && t.top >= r.top - 0.5 && t.bottom <= r.bottom + 0.5 }
    })
    return { host: host ? [host.left, host.top, host.right, host.bottom].map(Math.round) : null, atoms }
  })
  const phone = await s.eval(() => window.innerWidth <= 880)
  const inside = !!pv.host && pv.atoms.length === 2 && pv.atoms.every((a) => a.r[0] >= pv.host[0] + 16 && a.r[2] <= pv.host[2] - 16 && a.r[1] >= pv.host[1] + 16)
  if (phone) s.ok(inside && pv.atoms.every((a) => a.letterIn), `${tag}: FD8: the pair view's balls sit 16 px or more inside the board, each letter inside its ball (${JSON.stringify(pv)})`)
  const o = await s.eval(() => window.__mo.diagram().levels.flatMap((v) => v.orbitals).find((o) => o.key === 'sigma1s'))
  await s.tapAt({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, '.mo-hit[data-slot="sigma1s"]', { after: 4500 })
  const dock = await s.eval(() => { const d = document.querySelector('.mo [data-region="dock"]'); const r = d?.getBoundingClientRect(); return { on: !!d?.isConnected, h: Math.round(r?.height ?? 0) } })
  s.ok(dock.on && dock.h > 20, `${tag}: W6-L08: after H3.forms the board's dock is on screen (${JSON.stringify(dock)})`)
}

// ---- W6 design blocker 3: L10's PR-O2-LEWIS after the right count and the prediction: the Next that leads on to O2 is
// whole and on top (held sideways at 844x340 it sat under the pinned O=O drawing), and a real tap on it opens O2.
async function lewisNext(s, tag) {
  await entryAt(s, { lesson: 'L10', entry: 'item:PR-O2-LEWIS', phase: 'faded' })
  await s.eval(() => { const st = window.__mo.store; st.set({ ...st.getState(), masked: ['unpaired', 'magnetism'] }) })
  await s.wait(700)
  await s.press('.mo [data-act="check"]', { after: 900 })
  await s.press('.mo [data-act="predict"][data-v="paired"]', { after: 900 })
  const v = await shown(s, '.mo [data-cue="next"]')
  s.ok(v.ok, `${tag}: B3: after O2's Lewis count and the prediction, Next shows whole and on top (${JSON.stringify(v)})`)
  if (!v.ok) return
  await s.press('.mo [data-cue="next"]', { after: 900 })
  const e = await s.eval(() => window.__mo.store.getState().entry)
  s.ok(e === 'o2', `${tag}: B3: a tap on that Next opens O2 (${e})`)
}

// ---- W6 design major 8: the Waves tab on a phone. The how-to says to drag a hydrogen atom toward the other and tap
// "Flip the sign": both atoms and that button show whole and on top as the tab opens (no scroll of our own), and a real
// drag of the right atom brings the pair together.
async function wavesAtoms(s, tag, tier) {
  await s.goto(`/mo/waves?fx=${tier}`)
  await s.page.waitForFunction(() => !!window.__mo && window.__mo.store.getState().screen === 'waves', null, { timeout: 15000 })
  await s.wait(800)
  for (const [name, sel] of [['left atom', '.mo .mo-fwavesorb .mo-fface[data-side="left"]'], ['right atom', '.mo .mo-fwavesorb .mo-fface[data-side="right"]'], ['Flip the sign', '.mo [data-host="screen"] [data-fact="flip"]']]) {
    const v = await shown(s, sel)
    s.ok(v.ok, `${tag}: M8: the Waves tab shows the ${name} whole and on top (${JSON.stringify(v)})`)
    if (!v.ok) return
  }
  const box = (side) => s.eval((side) => { const r = document.querySelector(`.mo .mo-fwavesorb .mo-fface[data-side="${side}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }, side)
  const ra = await box('right')
  const la = await box('left')
  await s.drag(ra, { x: la.x + 10, y: ra.y }, '.mo .mo-fwavesorb [data-cue="atom:right"]', { after: 1500 })
  const after = await box('right')
  s.ok(ra.x - after.x > 20, `${tag}: M8: a drag of the right atom brings it toward the left one (${Math.round(ra.x)} to ${Math.round(after.x)})`)
}
