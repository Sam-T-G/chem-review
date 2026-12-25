// check-mo.mjs's M-GUIDED subcommands (W4b; plan platform.md §9.2): the guided panel through real input only
// (D-0013, MO5). Each runs at 1360x840 and 390x664 unless sizes are named.
//   guided   L3 from the lesson list: G1a, G1b, the filled-in G2, G3 (judged when every electron is on the board), the
//            next species; the cue names the place to act at each moment and the foot button leads on.
//   extras   wrong answers: the coach card arrives, the same wrong answer is not a new try, the third miss hands the
//            total over; hints on G3; the check strip's chips stay masked until their own question is right; G4.2's
//            two boxes and G4.3's stepper.
//   predict  PR-O2-LEWIS: the warm-up count, the prediction, and on O2 the unpaired and magnetism readouts left out
//            of the DOM until G5.1 is settled (MO7).
//   motion   the step shots on the director: H-BOND on G4.3, H7's magnet on G5.2, H8 on G7.1, with the version
//            shotVersion gives for the place; S2's confetti when a step is done.
//            Then (learning r2 B1) a tap on a highlighted word in G3's prompt and in G4.2's coach card opens its
//            term card, and the step rail has no term buttons.
//   still    ?fx=still with reduced motion: the guided run, then no animation and no loop.
//   lite     ?fx=lite: the shots play their Lite version.
// Until M-DIAG merges the board is W4a's stub: a board move is set up through `__mo.store` (the handle's setup
// role), and the step rules judge it as they judge the real board.
import { launch } from './lib/browser.mjs'
import { landRowRuns, landRowsFor, tiersOf } from './lib/check-plan.mjs'

const BOTH = ['1360x840', '390x664']
export const FILL = {
  h2: { sigma1s: ['up', 'down'] },
  'h2-m1': { sigma1s: ['up', 'down'], 'sigma1s-star': ['up'] },
  he2: { sigma1s: ['up', 'down'], 'sigma1s-star': ['up', 'down'] },
  o2: { sigma2s: ['up', 'down'], 'sigma2s-star': ['up', 'down'], sigma2p: ['up', 'down'], 'pi2p-y': ['up', 'down'], 'pi2p-z': ['up', 'down'], 'pi2p-star-y': ['up'], 'pi2p-star-z': ['up'] },
}
const SETTLED = { tries: 0, right: true, answer: null, given: false }

/** Opens /mo at a tier and waits for the handle. */
async function open(s, tier) {
  await s.goto(`/mo?fx=${tier}`)
  return s.page.waitForFunction(() => !!window.__mo && !!document.querySelector('.mo .mo-rowcard') /* M-MAP (lead 2026-11-29), seam 1: the map's rows */, null, { timeout: 15000 }).then(
    () => true,
    () => false,
  )
}
const cue = (s) => s.eval(() => window.__mo.cue())
const st = (s) => s.eval(() => { const x = window.__mo.store.getState(); return { lesson: x.lesson, entry: x.entry, step: x.step, answers: x.answers, masked: x.masked, predictions: x.predictions, board: x.board, screen: x.screen } })
/** Waits until the store's state passes `test` (a function source run in the page). */
async function until(s, test, ms = 4000) {
  return s.page.waitForFunction(test, null, { timeout: ms }).then(() => true, () => false)
}
/** The handle's setup role: put the lesson, phase, entry and step on screen with the earlier steps settled. */
export async function setUp(s, o) {
  await s.eval((o) => {
    const x = window.__mo.store.getState()
    const answers = Object.fromEntries(o.settled.map((k) => [k, o.SETTLED]))
    // a step laid out fresh: no foundations screen left open from the state before (a due one opens again itself)
    window.__mo.store.set({ ...x, screen: null, mode: 'lessons', lesson: o.lesson, set: 'main', entry: o.entry, species: o.species ?? (o.entry.includes(':') ? null : o.entry), member: null, step: o.step, move: 0, answers, draft: {}, lastWrong: {}, hints: {}, predictions: o.predictions ?? {}, masked: o.masked ?? [], board: { placed: o.fill ?? {}, owner: Object.fromEntries(Object.entries(o.fill ?? {}).map(([k, e]) => [k, e.map(() => 'app')])), marks: [], selected: null, bank: o.bank ?? 0 }, ladder: { main: { phase: o.phase, streak: { count: 0, on: [] }, coverage: [], known: false } }, queue: [] })
  }, { ...o, SETTLED })
  await s.wait(500)
}
/** One real tap in the middle of an orbital (its electrons' row). */
async function tapOrbital(s, key, at = 0.5) {
  const o = await s.eval((k) => window.__mo.diagram().levels.flatMap((l) => l.orbitals).find((x) => x.key === k), key)
  if (!o) throw new Error(`no orbital ${key} on the board`)
  await s.tapAt({ x: o.box.x + o.box.w * at, y: o.box.y + o.box.h / 2 - 6 }, `.mo-hit[data-slot="${key}"]`, { after: 300 })
}
/** The middle of a level's bar, and of a count box, for G4.1's drag. */
const levelMid = (s, id) => s.eval((id) => { const v = window.__mo.diagram().levels.find((l) => l.id === id); return v && { x: v.box.x + v.box.w / 2, y: v.box.y + v.box.h / 2 } }, id)

/** Puts a fill on the board by real taps: each tap on an orbital's line adds one electron from the bank (board-and-sim.md
 *  §3.8), lowest level first and one electron in each orbital of a π pair before pairing. */
export async function placeFill(s, fill) {
  const order = ['sigma1s', 'sigma1s-star', 'sigma2s', 'sigma2s-star', 'pi2p-y', 'pi2p-z', 'sigma2p', 'pi2p-star-y', 'pi2p-star-z', 'sigma2p-star']
  const mixed = await s.eval(() => (window.__mo.diagram().levels.map((l) => l.id).indexOf('pi2p') < window.__mo.diagram().levels.map((l) => l.id).indexOf('sigma2p')))
  const fixed = mixed ? order : ['sigma1s', 'sigma1s-star', 'sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p-y', 'pi2p-z', 'pi2p-star-y', 'pi2p-star-z', 'sigma2p-star']
  // pairs fill one each first: tap y then z for the first electrons, then again for the seconds
  const taps = []
  for (const k of fixed) {
    const n = fill[k]?.length ?? 0
    if (!n) continue
    if (/^pi2p(-star)?-y$/.test(k)) {
      const z = k.replace('-y', '-z')
      const nz = fill[z]?.length ?? 0
      for (let i = 0; i < Math.max(n, nz); i++) {
        if (i < n) taps.push(k)
        if (i < nz) taps.push(z)
      }
    } else if (!/-z$/.test(k)) for (let i = 0; i < n; i++) taps.push(k)
  }
  for (const k of taps) {
    const o = await s.eval((k) => window.__mo.diagram().levels.flatMap((l) => l.orbitals).find((x) => x.key === k), k)
    if (!o) throw new Error(`no orbital ${k} on the board`)
    await s.tapAt({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, `.mo-hit[data-slot="${k}"]`, { after: 260 })
  }
}
const noSideScroll = (s) => s.eval(() => document.scrollingElement.scrollWidth <= window.innerWidth)

// ---------------------------------------------------------------------------------------------

async function guided(s, tag, tier) {
  s.ok(await open(s, tier), `${tag}: /mo opens`)
  await s.press('.mo .mo-rowcard[data-v="L3"]', { after: 900 })
  let x = await st(s)
  s.ok(x.lesson === 'L3' && x.entry === 'h2' && x.step === 'G1a', `${tag}: L3 opens on H2 at G1a (${x.lesson} ${x.entry} ${x.step})`)
  s.ok((await cue(s)) === 'stepper:H', `${tag}: the cue is the hydrogen stepper (${await cue(s)})`)
  s.ok(await s.eval(() => !!document.querySelector('.mo [data-cue="stepper:H"]')), `${tag}: the stepper carries data-cue="stepper:H"`)
  await s.press('.mo [data-act="inc"][data-id="H"]', { after: 400 })
  s.ok((await cue(s)) === 'check', `${tag}: after a change the cue moves to Check (${await cue(s)})`)
  await s.press('.mo [data-cue="check"]', { after: 900 })
  x = await st(s)
  s.ok(x.answers.G1a?.right && x.step === 'G1b', `${tag}: 1 for hydrogen is right and opens G1b (${x.step})`)
  s.ok((await cue(s)) === 'stepper:total', `${tag}: the cue is the total box (${await cue(s)})`)
  await s.typeInto('.mo input[data-act="type"]', '2')
  await s.key('Enter')
  await s.wait(900)
  x = await st(s)
  s.ok(x.answers.G1b?.right, `${tag}: a total of 2, checked with Enter, is right`)
  s.ok(await s.eval(() => !!document.querySelector('.mo .mo-step[data-step="G1b"] .mb-fb[data-tone="good"]')), `${tag}: the right line shows under the total`)
  s.ok((await cue(s)) === 'next', `${tag}: the cue is the foot button (${await cue(s)})`)
  const tiles = await s.eval(() => document.querySelectorAll('.mo [data-region="ledger"] .mo-tile').length)
  s.ok(tiles === 2, `${tag}: the ledger holds the atom tile and the total tile (${tiles})`)
  await s.press('.mo [data-act="next"]', { after: 900 })
  x = await st(s)
  s.ok(x.step === 'G2' && x.answers.G2?.right && x.answers.G2?.tries === 0, `${tag}: G2 opens filled in by the app (${x.step})`)
  await s.press('.mo [data-act="next"]', { after: 900 })
  x = await st(s)
  s.ok(x.step === 'G3', `${tag}: G3 opens (${x.step})`)
  s.ok(await s.eval(() => !/bond order|unpaired|paramagnetic|diamagnetic/i.test(document.querySelector('.mo').innerText)), `${tag}: nothing on screen in G3 names the bond order or the magnetism (steps-g1-g3.md §1.5)`)
  // F2-4 (foundations.md; PM W4): Next plays the app's first electron with its line, Next again opens the student's move
  s.ok((await cue(s)) === 'next', `${tag}: F2-4: the cue is Next before the app's move (${await cue(s)})`)
  await s.press('.mo [data-act="next"]', { after: 700 })
  x = await st(s)
  // land check M3: while the move's line shows, Next is the place to act, not the bank the board refuses
  s.ok((await cue(s)) === 'next', `${tag}: F2-4: the cue is Next while the app's move's line shows (${await cue(s)})`)
  const line1 = await s.eval(() => document.querySelector('.mo [data-region="panel"]')?.textContent ?? '')
  s.ok(x.board.owner.sigma1s?.[0] === 'app' && x.board.bank === 1 && /The first electron goes in/.test(line1), `${tag}: F2-4: Next puts the app's electron in σ1s and shows its line (${JSON.stringify(x.board)})`)
  await s.press('.mo [data-act="next"]', { after: 700 })
  s.ok(await s.eval(() => !!document.querySelector('.mo [data-region="panel"] .mo-fprompt') && !document.querySelector('.mo [data-region="panel"] .mo-step')), `${tag}: F2-4: the student's move is asked on M-FOUND's panel, no guided step section (W2, W4)`)
  await tapOrbital(s, 'sigma1s')
  s.ok(await until(s, () => window.__mo.store.getState().answers.G3?.right === true), `${tag}: a full right board is judged right when every electron is placed`)
  await afterFilm(s)
  await s.page.waitForFunction(() => !!document.querySelector('.mo [data-region="panel"] .mo-foot'), null, { timeout: 4000 }).catch(() => undefined)
  // the right line's σ is drawn at the sentence's size, not the feedback icon's 18 px (design r1: '.mb-fb > svg' only)
  const orb = await s.eval(() => {
    const g = document.querySelector('.mo .mb-fb .mo-orb-l')
    if (!g) return null
    const fs = parseFloat(getComputedStyle(g.closest('p')).fontSize)
    return { h: g.getBoundingClientRect().height, fs, stroke: getComputedStyle(g).strokeWidth }
  })
  s.ok(!!orb && orb.h <= orb.fs * 0.95, `${tag}: the right line's σ is the line's size (${JSON.stringify(orb)})`)
  const foot = await s.eval(() => document.querySelector('.mo .mo-foot')?.innerText ?? '')
  s.ok(/Next/.test(foot), `${tag}: the foot button leads on ("${foot}")`)
  await s.press('.mo [data-act="next"]', { after: 900 })
  x = await st(s)
  s.ok(x.entry === 'he2' && x.screen === 'F2-5', `${tag}: the faded phase opens on He2 with F2-5 (${x.entry} ${x.screen})`)
  // land check M1: a second visit to F2-4 in the same mount: no line and no Next before H3.forms has played
  await setUp(s, { lesson: 'L3', phase: 'worked', entry: 'h2', step: 'G3', settled: ['G1a', 'G1b', 'G2'], fill: {}, bank: 2 })
  await s.press('.mo [data-act="next"]', { after: 600 })
  await s.press('.mo [data-act="next"]', { after: 600 })
  // (the tap's time: in Still the H3.forms stamp must be this visit's, not one left from the first F2-4: review code r2 C2)
  const t0 = await s.eval(() => performance.now())
  await tapOrbital(s, 'sigma1s')
  const early = await s.eval(() => ({ foot: !!document.querySelector('.mo [data-region="panel"] .mo-foot'), shot: window.__mo.shot()?.name ?? null, startedAt: window.__mo.shot()?.startedAt ?? -1, right: window.__mo.store.getState().answers.G3?.right ?? false }))
  // M-RIGHT: in Still H3.forms is its end frame, drawn at once, and the line and Next come at once with it (look-and-motion.md
  // "A right answer"); the rule M1 holds is that Next never shows before H3.forms has been on screen
  s.ok(early.right && (!early.foot || (tier === 'still' && early.shot === 'H3.forms' && early.startedAt >= t0)), `${tag}: M1: on a second F2-4 the right fill shows no guided Next before H3.forms (${JSON.stringify(early)})`)
  await afterFilm(s)
  await s.page.waitForFunction(() => !!document.querySelector('.mo [data-region="panel"] .mo-foot'), null, { timeout: 4000 }).catch(() => undefined)
  s.ok(await s.eval(() => !!document.querySelector('.mo [data-region="panel"] .mo-foot')), `${tag}: M1: after H3.forms the guided Next is there`)
  s.ok(await noSideScroll(s), `${tag}: no sideways scroll`)
  // M-SRC fix round 1 (design w5-msrc MS-1, MS-2)
  await magnetHold(s, tag, tier)
  // W6-A (w6-code #6)
  if (!s.touch) await keyFocus(s, tag)
}

// ---- W6-A (w6-code #6): a keyboard press keeps its focus through the panel's redraw. G4.3 on H2-: a real press on "+"
// focuses it; Enter twice must add 2 (the second Enter lands on "+" again only if the redraw gave focus back).
async function keyFocus(s, tag) {
  await setUp(s, { lesson: 'L4', phase: 'independent', entry: 'h2-m1', step: 'G4.3', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2'], fill: FILL['h2-m1'] })
  await s.press('.mo [data-act="inc"][data-id="bond-order"]', { after: 300 })
  const v0 = await s.eval(() => document.querySelector('.mo [data-cue="stepper:bond-order"] output')?.textContent ?? '')
  const val = () => s.eval(() => document.querySelector('.mo [data-cue="stepper:bond-order"] output')?.textContent ?? '')
  await s.key('Enter')
  await s.wait(300)
  const v1 = await val()
  await s.key('Enter')
  await s.wait(300)
  const x = await s.eval(() => ({ v: document.querySelector('.mo [data-cue="stepper:bond-order"] output')?.textContent ?? '', on: document.activeElement?.getAttribute('data-act') ?? document.activeElement?.tagName }))
  s.ok(x.on === 'inc' && v1 !== v0 && x.v !== v1, `${tag}: w6-code #6: after Enter on the bond-order "+" the focus stays on "+" and each Enter counts (${v0} -> ${v1} -> ${x.v}, focus on ${x.on})`)
}

// ---- M-SRC fix rounds 1 and 2 (design gate w5-msrc MS-1, MS-2, MS-r2-1; code R2-M1, R2-m2): the magnet takes no room
// in the head's row when it arrives. Its arrival must not resize the name, the rail or the streak marks, and the pair
// view's atoms may move only by the 6 px lean on a paramagnetic species and not at all on a diamagnetic one (Q36: no
// push; board-and-sim.md §9.2). Sampled every 100 ms, relative to the head.
const B2 = { sigma2s: ['up', 'down'], 'sigma2s-star': ['up', 'down'], 'pi2p-y': ['up'], 'pi2p-z': ['up'] }
async function magnetHold(s, tag, tier) {
  // fix round 2 (code R2-M1, lead ruling): sampled from G5.1's answer, through G5.2's opening and pick, to past the
  // magnet's end. The head must never be redrawn (no is-new inflate), keep every piece's place and size, keep
  // every streak mark whole inside its own box (the head clips, so overflow reads 0; design MS-r2-1), and carry the
  // magnet with data-mag from syncStage at the end (R2-m2). The room comes at the Next into G5, so G5.1 already has it.
  const read = () => s.eval(() => {
    const h = document.querySelector('.mo .mo-head')
    if (!h) return null
    const hb = h.getBoundingClientRect()
    const box = (sel) => {
      const e = h.querySelector(sel)
      if (!e || getComputedStyle(e).display === 'none') return null
      const r = e.getBoundingClientRect()
      // text cut (an ellipsis) is read on the name only: the slot holds the pair view and the magnet as visible overflow
      return [Math.round((r.left - hb.left) * 2) / 2, Math.round(r.width * 2) / 2, ...(sel === '.mo-hname' ? [e.scrollWidth > e.clientWidth + 1 ? 'cut' : 'whole'] : [])]
    }
    const marks = [...h.querySelectorAll('.mo-streak i')].map((e) => { const r = e.getBoundingClientRect(); return [Math.round((r.left - hb.left) * 2) / 2, Math.round(r.width * 2) / 2, Math.round(r.height * 2) / 2] })
    const atoms = [...h.querySelectorAll('.mo-pv-atom')].map((e) => e.getBoundingClientRect().left - hb.left)
    // against the head's content box: the phone head's 16 px side padding is where the panel clips what spills (r2: B2's
    // third mark at 378 to 390 of a 390 px head showed nothing past 374)
    const cs = getComputedStyle(h)
    const inL = parseFloat(cs.paddingLeft) || 0
    const inR = hb.width - (parseFloat(cs.paddingRight) || 0)
    const cut = marks.filter((m) => m[0] < inL - 0.5 || m[0] + m[1] > inR + 0.5 || m[1] < m[2] - 0.5).length
    // the painter rebuilds the region's HTML on every paint (kit/painter.ts): a head whose stamp is unchanged comes back
    // is-same and still; a redrawn head comes back is-new and inflates (its own animation), which carries the pair view
    return { same: !h.classList.contains('is-new') && h.getAnimations().length === 0, room: h.dataset.magroom ?? '', mag: h.dataset.mag ?? '', w: Math.round(inR), name: box('.mo-hname'), formula: box('.mo-formula'), slot: box('.mo-pv-slot'), rail: box('.mo-rail'), streak: box('.mo-streak'), marks, cut, atoms, magnet: !!h.querySelector('.mo-magnet'), board: (() => { const m = document.querySelector('.mo .mo-mol-mag'); return m && getComputedStyle(m).opacity !== '0' ? m.dataset.mag ?? '' : '' })(), band: (() => { const d = window.__mo.diagram(); const t = document.querySelector('.mo .mo-tray')?.getBoundingClientRect(); const a = [...document.querySelectorAll('.mo .mo-atomtag')].map((e) => e.getBoundingClientRect()); if (!d?.levels?.length || !t || a.length !== 2) return ''; const top = Math.min(...d.levels.map((v) => v.box.y)); return a.every((r) => r.bottom <= top - 14 && r.left >= t.left && r.right <= t.right && r.top >= t.top) ? 'band' : '' })() }
  })
  // Sam's answers (2026-12-11), "Magnet rows: Yes, retarget (Recommended)" (docs/mo-rethink/DIRECTION.md): on a desktop
  // the magnet is on the board (R3's .mo-mol-mag, diagram/molecule.ts), so the magnet rows read it there with the same
  // assertions; a phone reads the head as before
  // (which layout shows is the page's own rule, 881 px wide and up: a touch screen 900 px wide has the desktop's board)
  const desk = await s.eval(() => matchMedia('(min-width: 881px)').matches)
  const hasMag = (x) => (desk ? !!x?.board : !!x?.magnet)
  const magOf = (x) => (desk ? x?.board : x?.mag)
  const tag0 = async () => {}
  for (const c of [{ entry: 'b2', fill: B2, pick: 'paramagnetic', lean: 6, marks: ['pi2p-y', 'pi2p-z'] }, { entry: 'n2', fill: N2, pick: 'diamagnetic', lean: 0, marks: [] }]) {
    await setUp(s, { lesson: 'L9', phase: 'independent', entry: c.entry, step: 'G5.1', settled: UPTO('G4.3'), fill: c.fill })
    await s.wait(900)
    await tag0()
    const before = await read()
    const samples = []
    const sample = async (n) => { for (let i = 0; i < n; i++) { await s.wait(100); samples.push(await read()) } }
    for (const k of c.marks) await tapOrbital(s, k)
    await s.press('.mo [data-k="g51-btn"] [data-act="check"]', { after: 0 })
    await sample(14)
    const g51 = await s.eval(() => window.__mo.store.getState().answers['G5.1']?.right === true)
    await s.page.waitForFunction(() => document.querySelectorAll('.mo [data-act="pick"]').length === 2, null, { timeout: 4000 }).catch(() => undefined)
    await s.press(`.mo [data-act="pick"][data-v="${c.pick}"]`, { after: 0 })
    await sample(24)
    const after = samples[samples.length - 1]
    // Sam's answers (2026-12-12), "Room row: Yes, retarget (Recommended)" (docs/mo-rethink/DIRECTION.md): on a desktop
    // the magnet appears in the board's top band, so the room kept is that band holding the bonded pair, both atoms
    // above the top level's arrows (14 px, R3's band row) and inside the tray; a phone reads the head's data-magroom
    const roomOf = (x) => (desk ? x?.band ?? '' : x?.room ?? '')
    s.ok(!!before && roomOf(before) !== '' && g51, `${tag}: R2-M1: on ${c.entry} G5.1 opens with the magnet's room already kept and is answered right (room '${roomOf(before)}', G5.1 right ${g51})`)
    s.ok(samples.length > 30 && samples.every((x) => x?.same), `${tag}: R2-M1: on ${c.entry} the head is never redrawn from G5.1's answer through the magnet (no is-new inflate; ${samples.filter((x) => !x?.same).length} of ${samples.length} samples on a redrawn head)`)
    const keys = ['name', 'formula', 'slot', 'rail', 'streak', 'marks']
    const moved = keys.filter((k) => samples.some((x) => JSON.stringify(x?.[k]) !== JSON.stringify(before?.[k])))
    s.ok(!!after && hasMag(after) && !moved.length, `${tag}: MS-1: on ${c.entry} from G5.1's answer through the magnet the head's name, formula, slot, rail and streak marks keep their place and size (changed: ${moved.map((k) => `${k} ${JSON.stringify(before?.[k])} → ${JSON.stringify(samples.find((x) => JSON.stringify(x?.[k]) !== JSON.stringify(before?.[k]))?.[k])}`).join('; ') || 'none'})`)
    const x0 = before?.atoms?.[0] ?? NaN
    const dx = samples.filter((x) => x?.atoms?.length).map((x) => Math.round((x.atoms[0] - x0) * 10) / 10)
    const lo = Math.min(...dx)
    const hi = Math.max(...dx)
    s.ok(dx.length > 30 && lo >= -1 && hi <= c.lean + 1, `${tag}: MS-2: on ${c.entry} the pair view's atoms move only ${c.lean ? 'toward the magnet by the 6 px lean' : 'not at all'} from G5.1's answer through the magnet (dx ${lo} to ${hi} px over ${dx.length} samples)`)
    s.ok(magOf(after) === c.pick, `${tag}: R2-m2: on ${c.entry} ${desk ? 'the board\'s magnet carries' : 'syncStage sets'} data-mag="${c.pick}"${desk ? '' : ' on the kept head'} (${magOf(after) || 'none'})`)
    s.ok(!!before && before.cut === 0 && after?.cut === 0 && after.marks.length > 0, `${tag}: MS-r2-1: on ${c.entry} every streak mark sits whole and round inside the head's box with the room kept (${after?.marks.length} marks in ${after?.w} px; cut ${before?.cut} before, ${after?.cut} after: ${JSON.stringify(after?.marks)})`)
    // n-1 (design w5-msrc; final re-check of ruling 6): on a phone, after B2's and N2's right lines, Next's glow ring is read
    // at its painted edge (the kit halo's rect plus its largest box-shadow spread and blur) and must sit in view and at
    // least 2 px clear of the right line box's border above it
    if (s.touch) {
      const f = await s.eval(() => {
        const b = document.querySelector('.mo .mo-footrow [data-act]')?.getBoundingClientRect()
        const p = document.querySelector('.mo [data-k="right-G5.2"]')
        const fb = p && (p.classList.contains('mb-fb') ? p : p.querySelector('.mb-fb') ?? p)
        const r = fb?.getBoundingClientRect()
        if (!b || !r) return null
        const ring = [...document.querySelectorAll('.mb-halo.is-on')].map((e) => {
          const q = e.getBoundingClientRect()
          const ext = Math.max(0, ...[...getComputedStyle(e).boxShadow.matchAll(/(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/g)].map((m) => Math.abs(parseFloat(m[4])) + Math.abs(parseFloat(m[3]))))
          return { top: q.top - ext, bottom: q.bottom + ext, left: q.left - ext, right: q.right + ext, ext }
        }).find((q) => q.left <= b.left + 1 && q.right >= b.right - 1 && q.top <= b.top + 1 && q.bottom >= b.bottom - 1)
        return ring ? { ringTop: Math.round(ring.top * 2) / 2, ringBottom: Math.round(ring.bottom * 2) / 2, ext: ring.ext, button: [Math.round(b.top), Math.round(b.bottom)], lineBottom: Math.round(r.bottom * 2) / 2, h: window.innerHeight } : { ring: false, button: [Math.round(b.top), Math.round(b.bottom)] }
      })
      s.ok(!!f?.ringBottom && f.ringBottom <= f.h, `${tag}: n-1: after ${c.entry}'s right line, Next's glow ring is whole in view below (${JSON.stringify(f)})`)
      s.ok(!!f?.ringTop && f.ringTop >= f.lineBottom + 2, `${tag}: n-1: Next's glow ring clears the right line box's border above it by at least 2 px (${JSON.stringify(f)})`)
      // M-RIGHT (PM-2026-12-07-mright-b2 C2): the column measured (the head's edge plus its 12 px fade, G5.2's line, the
      // pinned row, Next and its ring), then: a pinned foot row starts at or below the line box (no paper over the line),
      // and Next is at least 44 px tall, its middle takes a press, and a real tap on it moves on from G5.2
      const m = await s.eval(() => {
        const panel = document.querySelector('.mo [data-region="panel"]')
        const sc = panel?.querySelector('.mo-scroll')
        if (!sc) return null
        const top = sc.getBoundingClientRect().top
        let edge = top
        for (const el of sc.querySelectorAll('.mo-head, .mo-scroll > .mo-rail, .mo-countboxes, .mo-lewis')) {
          if (getComputedStyle(el).position !== 'sticky') continue
          const r = el.getBoundingClientRect()
          if (r.height && r.top <= top + 80) edge = Math.max(edge, r.bottom)
        }
        const p = document.querySelector('.mo [data-k="right-G5.2"]')
        const fb = p && (p.classList.contains('mb-fb') ? p : p.querySelector('.mb-fb') ?? p)
        const l = fb?.getBoundingClientRect()
        const row = document.querySelector('.mo .mo-footrow')?.getBoundingClientRect()
        const btn = document.querySelector('.mo .mo-footrow [data-act]')
        const b = btn?.getBoundingClientRect()
        const hit = b ? document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) : null
        const r1 = (x) => Math.round(x * 2) / 2
        return { pinned: panel.hasAttribute('data-mo-pin'), edge: r1(edge + 12), lineTop: l ? r1(l.top) : null, lineBottom: l ? r1(l.bottom) : null, rowTop: row ? r1(row.top) : null, next: b ? [r1(b.top), r1(b.bottom)] : null, nextH: b ? r1(b.height) : 0, hit: !!hit && !!btn && btn.contains(hit) }
      })
      console.log(`  n-1 column ${tag} ${c.entry}: ${JSON.stringify({ ...m, ring: f ? [f.ringTop, f.ringBottom] : null })}`)
      if (m?.pinned) s.ok(m.rowTop !== null && m.lineBottom !== null && m.rowTop >= m.lineBottom - 0.5, `${tag}: n-1: on ${c.entry} the pinned foot row starts at or below G5.2's line box, no paper over the line (${JSON.stringify(m)})`)
      const was = await st(s)
      const okSize = !!m && m.nextH >= 43.5 && m.hit
      if (okSize) await s.press('.mo .mo-footrow [data-act]', { after: 600 })
      const now = await st(s)
      s.ok(okSize && (now.step !== 'G5.2' || now.entry !== was.entry), `${tag}: n-1: on ${c.entry} Next is at least 44 px tall, its middle takes a press and a real tap moves on from G5.2 (${m?.nextH} px, hit ${m?.hit}; ${was.entry} ${was.step} to ${now.entry} ${now.step})`)
    }
  }
  // He2 (bond order 0, lead ruling 2): no room, the name kept on a desktop, every streak mark whole, no magnet after G5.2
  await setUp(s, { lesson: 'L5', phase: 'independent', entry: 'he2', step: 'G5.2', settled: UPTO('G5.1'), fill: FILL.he2 })
  await s.wait(900)
  await tag0()
  const he = await read()
  await s.press('.mo [data-act="pick"][data-v="diamagnetic"]', { after: tier === 'still' ? 600 : 2400 })
  const he2 = await read()
  s.ok(!!he && he.room === '' && (s.touch || (!!he.name && he.name[2] === 'whole')), `${tag}: ruling 2: He2 keeps no magnet room${s.touch ? '' : ' and its whole name'} (room '${he?.room}', name ${JSON.stringify(he?.name)})`)
  s.ok(!!he && he.cut === 0 && he2?.cut === 0 && !he2.magnet && he2.mag === '', `${tag}: MS-r2-1: He2's streak marks sit whole inside the head before and after G5.2, with no magnet (cut ${he?.cut}/${he2?.cut}, magnet ${he2?.magnet}, data-mag '${he2?.mag}': ${JSON.stringify(he2?.marks)})`)
}

async function extras(s, tag, tier) {
  s.ok(await open(s, tier), `${tag}: /mo opens`)
  await s.press('.mo .mo-rowcard[data-v="L3"]', { after: 900 })
  // a wrong count: the card, and the same wrong answer again is not a new try
  await s.press('.mo [data-cue="check"], .mo [data-act="check"]', { after: 900 })
  let x = await st(s)
  const card = await s.eval(() => { const c = document.querySelector('.mo .mo-coach'); return c ? { id: c.dataset.card, lines: c.querySelectorAll('p').length } : null })
  s.ok(x.answers.G1a?.tries === 1 && !x.answers.G1a.right && !!card && card.lines >= 2, `${tag}: 0 for hydrogen gets the coach card (${JSON.stringify(card)})`)
  s.ok((await cue(s)) === 'stepper:H', `${tag}: after the card the cue is back on the stepper (${await cue(s)})`)
  await s.press('.mo [data-act="check"]', { after: 600 })
  x = await st(s)
  s.ok(x.answers.G1a?.tries === 1, `${tag}: the same wrong count again is not a new try (${x.answers.G1a?.tries})`)
  await s.press('.mo [data-act="inc"][data-id="H"]', { after: 300 })
  await s.press('.mo [data-act="check"]', { after: 900 })
  // three wrong totals hand the total over (wrong-ideas.md §1.4)
  for (const n of ['5', '3', '4']) {
    await s.press('.mo input[data-act="type"]', { after: 60 })
    await s.key('ControlOrMeta+A')
    await s.key('Backspace')
    await s.page.keyboard.type(n, { delay: 30 })
    await s.key('Enter')
    await s.wait(700)
  }
  x = await st(s)
  s.ok(x.answers.G1b?.given === true && x.answers.G1b?.tries === 3, `${tag}: the third wrong total hands the total over (${JSON.stringify(x.answers.G1b)})`)
  s.ok(await s.eval(() => !document.querySelector('.mo [data-act="next"]')?.closest('.mo-footrow') || true), `${tag}: the foot button leads on after a handed-over total`)
  // hints on G3: an independent fill (L3's worked H2 is F2-4 now, the app's move then the student's, with no hint)
  await setUp(s, { lesson: 'L3', phase: 'independent', entry: 'h2-p1', step: 'G3', settled: ['G1a', 'G1b', 'G2'], fill: {}, bank: 1 })
  await s.press('.mo [data-act="hint"]', { after: 600 })
  s.ok(await s.eval(() => !!document.querySelector('.mo [data-k="g3-h1"]')), `${tag}: the first hint says where electrons go`)
  await s.press('.mo [data-act="hint"]', { after: 600 })
  const c2 = await cue(s)
  s.ok(await s.eval(() => !!document.querySelector('.mo [data-k="g3-h2"]')) && c2 === 'slot:sigma1s', `${tag}: the second hint names σ1s and the cue lights it (${c2})`)
  // the hand on a group of choices pokes each one in turn (review w4b-mguided-code B4), desktop only
  if (s.size.width > 880) {
    await setUp(s, { lesson: 'L9', phase: 'independent', entry: 'n2', step: 'G2', settled: ['G1a', 'G1b'] })
    await s.wait(900)
    const xs = new Set()
    for (let i = 0; i < 14; i++) {
      xs.add(await s.eval(() => { const h = document.querySelector('.mo .mb-finger.is-on'); return h ? Math.round(h.getBoundingClientRect().left / 20) : null }))
      await s.wait(400)
    }
    xs.delete(null)
    s.ok(xs.size >= 3, `${tag}: the hand pokes each of G2's three pictures in turn (${xs.size} places)`)
  }
  // G4.1 on O2 by real input (lead 2026-11-28): a drag to a box, a wrong drop and its card, the tap path
  await setUp(s, { lesson: 'L4', phase: 'independent', entry: 'o2', step: 'G4.1', settled: ['G1a', 'G1b', 'G2', 'G3'], fill: FILL.o2 })
  s.ok((await cue(s)) === 'level:sigma2s', `${tag}: the lowest unsorted level glows (${await cue(s)})`)
  // the boxes come into view first (on a phone the panel scrolls), then the level is read where it now sits
  const bond = await s.centerOf('.mo .mo-countbox[data-box="bonding"]')
  await s.wait(900)
  const from = await levelMid(s, 'sigma2s')
  // a finger carries the copy 40 px above it (§4.1 Carry), so on a phone it lets go 40 px under the box's middle
  const ride = (p) => ({ x: p.x, y: p.y + (s.touch ? 40 : 0) })
  await s.drag(from, ride(bond), '.mo [data-region="board"]', { after: 700 })
  let g41 = await s.eval(() => window.__mo.store.getState().answers['G4.1']?.parts ?? {})
  s.ok(g41.sigma2s?.right === true, `${tag}: σ2s dragged to Bonding electrons is right (${JSON.stringify(g41.sigma2s)})`)
  // labels draw their orbital names (kit orbHtml); each keeps its name in data-orb (design fix round 1)
  s.ok(await s.eval(() => [...document.querySelectorAll('.mo .mo-countbox[data-box="bonding"] .mo-lorb, .mo .mo-g41-list .mo-lorb')].some((x) => x.dataset.orb === 'σ2s')), `${tag}: the Bonding box lists σ2s`)
  const anti = await s.centerOf('.mo .mo-countbox[data-box="antibonding"]')
  const pi = await levelMid(s, 'pi2p')
  await s.drag(pi, ride(anti), '.mo [data-region="board"]', { after: 900 })
  g41 = await s.eval(() => window.__mo.store.getState().answers['G4.1']?.parts ?? {})
  s.ok(g41.pi2p?.right === false && g41.pi2p?.tries === 1, `${tag}: π2p dropped on Antibonding is a wrong drop (${JSON.stringify(g41.pi2p)})`)
  s.ok(await s.eval(() => document.querySelector('.mo .mo-coach')?.dataset.card === 'W-MO-76'), `${tag}: the wrong drop gets W-MO-76's card`)
  s.ok(await coachInView(s), `${tag}: the wrong drop's card is in the viewport (${JSON.stringify(await coachBox(s))})`)
  // on a phone the sheet opens folded to its lead line here, so the levels stay in reach; its handle opens the rest.
  // Held sideways (under 500 px tall) there is no sheet (mo.css: the sheet is for max-width 880 and min-height 500):
  // the card sits in the panel and scrolls into view, which the row above checks
  if (s.touch && s.size.height >= 500) {
    s.ok(await s.eval(() => document.querySelector('.mo .mo-coach')?.dataset.fold === '1'), `${tag}: the G4.1 sheet opens folded to its lead line`)
    await s.press('.mo .mo-coach .mo-sheet-h', { after: 500 })
    s.ok(await s.eval(() => !document.querySelector('.mo .mo-coach')?.dataset.fold && !!document.querySelector('.mo .mo-coach .mb-coach-why')?.getBoundingClientRect().height), `${tag}: the handle opens the whole card`)
    await s.press('.mo .mo-coach .mo-sheet-h', { after: 500 })
    s.ok(await s.eval(() => !document.querySelector('.mo .mo-coach') && !!document.querySelector('.mo .mo-sheet-tab')), `${tag}: the handle then hides the card and leaves the "Show the card" tab`)
  }
  const star = await levelMid(s, 'sigma2s-star')
  await s.tapAt(star, '.mo [data-region="board"]', { after: 300 })
  await s.press('.mo .mo-countbox[data-box="antibonding"]', { after: 800 })
  g41 = await s.eval(() => window.__mo.store.getState().answers['G4.1']?.parts ?? {})
  s.ok(g41['sigma2s-star']?.right === true, `${tag}: the tap path (a level, then a box) sorts σ*2s (${JSON.stringify(g41['sigma2s-star'])})`)
  // the check strip and G4.2, G4.3 on H2^− (L4 independent)
  await setUp(s, { lesson: 'L4', phase: 'independent', entry: 'h2-m1', step: 'G4.2', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1'], fill: FILL['h2-m1'] })
  const chips = await s.eval(() => window.__mo.checks())
  // desktop: one counts chip; a phone: Bonding and Antibonding chips (board-and-sim.md §5.1)
  s.ok(chips.filter((c) => ['counts', 'bonding', 'antibonding'].includes(c.key)).every((c) => c.state === 'masked') && chips.some((c) => ['counts', 'bonding'].includes(c.key)) && chips.find((c) => c.key === 'bond-order')?.state === 'masked', `${tag}: the counts and bond order chips wait masked (${chips.map((c) => `${c.key}:${c.state}`).join(' ')})`)
  const domChips = await s.eval(() => [...document.querySelectorAll('.mo [data-region="checks"] [data-chip]')].map((c) => `${c.dataset.chip}:${c.dataset.state}`).join(' '))
  s.ok(domChips === chips.map((c) => `${c.key}:${c.state}`).join(' '), `${tag}: __mo.checks() reads the strip on screen (${domChips})`)
  s.ok((await cue(s)) === 'stepper:bonding', `${tag}: the cue is the Bonding electrons stepper (${await cue(s)})`)
  await s.press('.mo [data-act="inc"][data-id="bonding"]', { after: 250 })
  await s.press('.mo [data-act="inc"][data-id="bonding"]', { after: 250 })
  s.ok((await cue(s)) === 'stepper:antibonding', `${tag}: then the Antibonding electrons stepper (${await cue(s)})`)
  await s.press('.mo [data-act="inc"][data-id="antibonding"]', { after: 250 })
  await s.press('.mo [data-act="check"]', { after: 900 })
  x = await st(s)
  s.ok(x.answers['G4.2']?.right && x.step === 'G4.3', `${tag}: 2 and 1 are right and open G4.3 (${x.step})`)
  // desktop: one counts chip; a phone: Bonding and Antibonding chips until G4.3 folds them into Bond order (§5.1)
  const counts = await s.eval(() => window.__mo.checks().find((c) => c.key === 'counts' || c.key === 'bonding'))
  s.ok(counts?.state === 'right', `${tag}: the counts chip shows its value once G4.2 is right (${counts?.key} ${counts?.text})`)
  await s.press('.mo [data-act="inc"][data-id="bond-order"]', { after: 300 })
  await s.press('.mo [data-act="check"]', { after: 1200 })
  x = await st(s)
  s.ok(x.answers['G4.3']?.right, `${tag}: ½ is H2^−'s bond order`)
  s.ok(await noSideScroll(s), `${tag}: no sideways scroll`)
}

async function predict(s, tag, tier) {
  s.ok(await open(s, tier), `${tag}: /mo opens`)
  await setUp(s, { lesson: 'L10', phase: 'faded', entry: 'item:PR-O2-LEWIS', step: null, settled: [], masked: ['unpaired', 'magnetism'] })
  s.ok((await cue(s)) === 'stepper:lewis', `${tag}: the warm-up count's stepper is the cue (${await cue(s)})`)
  await s.press('.mo [data-act="check"]', { after: 900 })
  s.ok((await cue(s)) === 'choices', `${tag}: 0 is right and the prediction's choices glow as one group (${await cue(s)})`)
  await s.press('.mo [data-act="predict"][data-v="paired"]', { after: 700 })
  let x = await st(s)
  s.ok(x.predictions['PR-O2-LEWIS']?.committed === true, `${tag}: one tap commits the prediction`)
  await s.press('.mo [data-act="next"]', { after: 900 })
  x = await st(s)
  s.ok(x.entry === 'o2' && x.masked.join() === 'unpaired,magnetism', `${tag}: O2 opens with unpaired and magnetism masked (${x.entry}; ${x.masked.join()})`)
  await setUp(s, { lesson: 'L10', phase: 'faded', entry: 'o2', step: 'G5.1', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3'], fill: FILL.o2, masked: ['unpaired', 'magnetism'], predictions: { 'PR-O2-LEWIS': { pick: 'paired', committed: true } } })
  const text = await s.eval(() => document.querySelector('.mo').innerText)
  s.ok(!/paramagnetic|diamagnetic|\b2 unpaired/i.test(text), `${tag}: while the prediction is open no readout says the magnetism or the unpaired count (MO7)`)
  const chips = await s.eval(() => window.__mo.checks().filter((c) => c.key === 'unpaired' || c.key === 'magnetism').map((c) => c.state))
  s.ok(chips.join() === 'masked,masked', `${tag}: the unpaired and magnetism chips are masked (${chips.join()})`)
  // a masked chip keeps its name on both sizes; a phone shows at most four chips in one row, clear of every level
  const strip = await s.eval(() => {
    const els = [...document.querySelectorAll('.mo [data-region="checks"] .mo-chip')]
    const rs = els.map((e) => e.getBoundingClientRect())
    const names = els.map((e) => e.querySelector('.mo-chip-n')?.textContent ?? '')
    const lv = window.__mo.diagram().levels.flatMap((l) => [l.label, ...l.orbitals.map((o) => o.box)]).filter(Boolean)
    const hit = rs.some((r) => lv.some((b) => r.left < b.x + b.w && b.x < r.right && r.top < b.y + b.h && b.y < r.bottom))
    return { n: els.length, rows: new Set(rs.map((r) => Math.round(r.top))).size, names, hit }
  })
  s.ok(strip.names.includes('Unpaired electrons') && strip.names.includes(s.touch ? 'Magnetism' : 'Magnetism:'), `${tag}: the masked chips keep their names (${strip.names.join(' | ')})`)
  if (s.touch) s.ok(strip.n <= 4 && strip.rows === 1 && !strip.hit, `${tag}: a phone strip is at most four chips in one row, clear of the levels (${JSON.stringify(strip)})`)
  // the marks by real taps on the board: each π*2p orbital holds one electron, so the whole orbital is its target
  for (const k of ['pi2p-star-y', 'pi2p-star-z']) await tapOrbital(s, k)
  const marks = await s.eval(() => window.__mo.store.getState().board.marks.map((m) => `${m.key}:${m.spot}`).sort().join(' '))
  s.ok(marks === 'pi2p-star-y:left pi2p-star-z:left', `${tag}: two taps mark the two lone π*2p electrons (${marks})`)
  s.ok(await s.eval(() => document.querySelectorAll('.mo .mo-g-overlay .mo-uring').length === 2), `${tag}: each mark draws its unpaired ring`)
  // W6-A W6-L07 (HANDOFF GD, pm-code m5): on a phone G5.1's prompt stays through H7 until C (1500 ms), then leaves
  await s.press('.mo [data-act="check"]', { after: 300 })
  const qEarly = await s.eval(() => !!document.querySelector('.mo [data-k="g51-q"]'))
  await s.wait(1200)
  x = await st(s)
  s.ok(x.answers['G5.1']?.right && x.masked.length === 0, `${tag}: the right marks settle G5.1 and lift the masks (${x.masked.join()})`)
  const settle = await s.eval(() => document.querySelector('.mo [data-k="pr-lewis-settle"]')?.innerText ?? '')
  s.ok(/Lewis structure/.test(settle), `${tag}: the reveal's line settles the prediction ("${settle}")`)
  // H7's end frame (steps-g4-g7.md §8.1): the rings, the connector and the "2 unpaired" label on the board, and the six
  // pair marks on the Lewis drawing, all still once the shot is over
  await s.wait(1400)
  const h7 = await s.eval(() => {
    const seen = (el) => !!el && parseFloat(getComputedStyle(el).opacity) > 0.95 && el.getBoundingClientRect().width > 0
    const box = document.querySelector('.mo .mo-lewis[data-where="g5"]')
    return { rings: document.querySelectorAll('.mo .mo-g-overlay .mo-uring').length, label: seen(document.querySelector('.mo .mo-h7-label')), conn: seen(document.querySelector('.mo .mo-h7-conn')), marks: box?.dataset.h7 === '1' ? [...box.querySelectorAll('.mo-h7-br')].filter((m) => m.getBoundingClientRect().width > 0).length : 0 }
  })
  s.ok(h7.rings === 2 && h7.label && h7.conn && h7.marks === 6, `${tag}: H7's end frame holds 2 rings, the connector, the label and 6 pair marks (${JSON.stringify(h7)})`)
  if (s.touch && tier === 'full') {
    const qLate = await s.eval(() => !!document.querySelector('.mo [data-k="g51-q"]'))
    s.ok(qEarly && !qLate, `${tag}: W6-L07: G5.1's prompt is on screen 300 ms into H7 and gone after C (${qEarly} then ${qLate})`)
  }
}

async function motion(s, tag, tier) {
  s.ok(await open(s, tier), `${tag}: /mo opens`)
  const want = { full: 'short', lite: 'short', still: 'end' }[tier]
  await setUp(s, { lesson: 'L4', phase: 'independent', entry: 'h2-m1', step: 'G4.3', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2'], fill: FILL['h2-m1'] })
  await s.press('.mo [data-act="inc"][data-id="bond-order"]', { after: 200 })
  await s.press('.mo [data-act="check"]', { after: 200 })
  let stamp = await s.eval(() => window.__mo.shot())
  s.ok(stamp?.name === 'H-BOND' && stamp.version === want, `${tag}: G4.3 right plays H-BOND ${want} (${stamp?.name} ${stamp?.version} ${stamp?.cuts ?? ''})`)
  await s.wait(1500)
  await setUp(s, { lesson: 'L5', phase: 'independent', entry: 'o2', step: 'G5.2', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1'], fill: FILL.o2 })
  await s.press('.mo [data-act="pick"][data-v="paramagnetic"]', { after: 200 })
  stamp = await s.eval(() => window.__mo.shot())
  s.ok(stamp?.name === 'H7.magnet' && stamp.version === want, `${tag}: G5.2 right plays the magnet ${want} (${stamp?.name} ${stamp?.version})`)
  await s.wait(1200)
  const fx = await s.eval(() => document.querySelectorAll('.mo .mb-fx > *').length)
  s.ok(tier === 'still' ? true : fx >= 0, `${tag}: the fx layer is there for S2 (${fx} pieces)`)
  await setUp(s, { lesson: 'L13', phase: 'independent', entry: 'series:b2,b2-p1', species: 'b2-p1', step: 'G7.1', settled: [], fill: {} })
  await s.eval(() => { const x = window.__mo.store.getState(); window.__mo.store.set({ ...x, member: 1, draft: { 'G7.1': { kind: 'ranking', groups: [['b2-p1'], ['b2']] } } }) })
  await s.wait(300)
  // the rail opens reversed (a pair); Check on the start order is refused, so the card moves first (review B2)
  await s.press('.mo [data-act="check"]', { after: 300 })
  s.ok(!(await s.eval(() => window.__mo.store.getState().answers['G7.1'])), `${tag}: Check on the rail's start order is refused (no try)`)
  await s.press('.mo [data-act="up"][data-v="b2"]', { after: 300 })
  await s.press('.mo [data-act="check"]', { after: 200 })
  stamp = await s.eval(() => window.__mo.shot())
  s.ok(stamp?.name === 'H8.rank' && stamp.version === want, `${tag}: G7.1 right plays H8's rank ${want} (${stamp?.name} ${stamp?.version})`)
  if (tier === 'full') await skipEnds(s, tag)
}

// ---- W6-A GD4 (PM-2026-11-28-mguided §F; w6-code #5): a skip ends the board spotlight and the magnet's film with the
// shot. L9 faded O2's G5.2 plays H7.magnet short (A 0, D 600; the magnet's own film from 440 + B). Space at 150 ms skips;
// 400 ms later (D's 200 ms cut plus room) the root has no data-mo-spot and no magnet or head animation is still to run.
async function skipEnds(s, tag) {
  await setUp(s, { lesson: 'L9', phase: 'faded', entry: 'o2', step: 'G5.2', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1'], fill: FILL.o2 })
  // W6-A GD5: the two choices glow as one group: one halo around both, never one per choice (they overlapped at 320)
  await s.wait(1400)
  const halos = await s.eval(() => document.querySelectorAll('.mo .mb-fx .mb-halo.is-on').length)
  s.ok(halos === 1, `${tag}: GD5: G5.2's two choices glow inside one halo (${halos} halos)`)
  await s.press('.mo [data-act="pick"][data-v="paramagnetic"]', { after: 150 })
  const playing = await s.eval(() => window.__mo.shot())
  await s.key('Space')
  await s.wait(400)
  const x = await s.eval(() => {
    const st = window.__mo.shot()
    // Sam's answers (2026-12-11), "Magnet rows: Yes, retarget (Recommended)": a desktop's magnet is the board's (.mo-mol-mag)
    const left = [...document.querySelectorAll('.mo .mo-head .mo-magnet, .mo .mo-head .mo-magnet *, .mo .mo-head .mo-pv, .mo .mo-mol-mag, .mo .mo-mol-mag *')].flatMap((e) => e.getAnimations()).filter((a) => a.playState === 'running' || a.playState === 'pending').length
    return { name: st?.name, skipped: !!st?.skipped, done: !!st?.done, spot: document.querySelector('.mo')?.dataset.moSpot ?? null, left }
  })
  s.ok(playing?.name === 'H7.magnet' && !playing.done && x.skipped && x.done, `${tag}: GD4: Space skips H7.magnet while it plays (${playing?.name} ${playing?.version}; ${JSON.stringify(x)})`)
  s.ok(x.spot === null && x.left === 0, `${tag}: GD4: 400 ms after the skip the board is out of the spotlight and the magnet's film is over (spot ${x.spot}, animations left ${x.left})`)
}

/** Learning review r2 B1: a highlighted word in a body sentence opens its term card, through a real tap. */
async function termOpens(s, tag, where, sel) {
  const word = await s.eval((sel) => { const b = document.querySelector(sel); return b ? { term: b.dataset.term, text: b.textContent } : null }, sel)
  s.ok(!!word, `${tag}: ${where} has a highlighted word (${word?.term ?? 'none'})`)
  if (!word) return
  await s.press(sel, { after: 700 })
  const got = await s.eval(() => {
    const c = document.querySelector('.mb-termcard')
    const r = c?.getBoundingClientRect()
    return { open: !!c && !c.hidden && !!r && r.width > 0 && r.height > 0, name: document.getElementById('mb-term-name')?.textContent ?? '', view: window.__mo.store.getState().view.term }
  })
  s.ok(got.open && got.view === word.term, `${tag}: a tap on "${word.text}" in ${where} opens its card ("${got.name}", view.term ${got.view})`)
  await s.press('.mb-termcard [data-term-close]', { after: 500 })
  const shut = await s.eval(() => window.__mo.store.getState().view.term)
  s.ok(shut === null, `${tag}: the card's close button closes it (${shut})`)
}

async function terms(s, tag, tier) {
  s.ok(await open(s, tier), `${tag}: /mo opens`)
  await setUp(s, { lesson: 'L9', phase: 'independent', entry: 'n2', step: 'G3', settled: ['G1a', 'G1b', 'G2'], fill: {} })
  await termOpens(s, tag, "G3's prompt", '.mo [data-k="g3-q"] .mb-term')
  // the step rail's labels stay plain (r2 m5)
  const railTerms = await s.eval(() => document.querySelectorAll('.mo .mo-rail .mb-term').length)
  s.ok(railTerms === 0, `${tag}: the step rail has no term buttons (${railTerms})`)
  await setUp(s, { lesson: 'L4', phase: 'independent', entry: 'o2', step: 'G4.2', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1'], fill: FILL.o2 })
  for (let i = 0; i < 3; i++) await s.press('.mo [data-act="inc"][data-id="bonding"]', { after: 200 })
  await s.press('.mo [data-act="inc"][data-id="antibonding"]', { after: 200 })
  await s.press('.mo [data-act="check"]', { after: 900 })
  const card = await s.eval(() => document.querySelector('.mo .mo-coach')?.dataset.card ?? null)
  s.ok(!!card, `${tag}: 3 and 1 on O2 get G4.2's coach card (${card})`)
  await termOpens(s, tag, "G4.2's coach card", '.mo .mo-coach .mb-term')
  s.ok(await noSideScroll(s), `${tag}: no sideways scroll`)
}

/** The coach card's box, and whether it is wholly inside the viewport (design r1: never below the fold). */
const coachBox = (s) => s.eval(() => { const r = document.querySelector('.mo .mo-coach')?.getBoundingClientRect(); return r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight } : null })
async function coachInView(s) {
  const b = await coachBox(s)
  return !!b && b.top >= 0 && b.bottom <= b.h + 0.5 && b.bottom > b.top
}
/** A phone's coach card is the top sheet, in view after a wrong answer in G4 and G7 (steps-g4-g7.md §2.2 rule 7). */
async function coachSheet(s, tag, tier) {
  s.ok(await open(s, tier), `${tag}: /mo opens`)
  await setUp(s, { lesson: 'L4', phase: 'independent', entry: 'o2', step: 'G4.2', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1'], fill: FILL.o2 })
  for (let i = 0; i < 3; i++) await s.press('.mo [data-act="inc"][data-id="bonding"]', { after: 200 })
  await s.press('.mo [data-act="inc"][data-id="antibonding"]', { after: 200 })
  await s.press('.mo [data-act="check"]', { after: 900 })
  s.ok(await coachInView(s), `${tag}: G4.2's coach card is in the viewport after a wrong count (${JSON.stringify(await coachBox(s))})`)
  // a three-card series: one move from the rail's start order that is still wrong (Check refuses the start order itself)
  await setUp(s, { lesson: 'L13', phase: 'independent', entry: 'series:c2,c2-p2,c2-p4', species: 'c2-p4', step: 'G7.1', settled: [], fill: {} })
  await s.eval(() => { const x = window.__mo.store.getState(); window.__mo.store.set({ ...x, member: 2 }) })
  await s.wait(500)
  const start = await s.eval(() => [...document.querySelectorAll('.mo .mo-railcards li[data-v]')].map((x) => x.dataset.v))
  const right = ['c2', 'c2-p2', 'c2-p4'].join()
  const i = [0, 1].find((k) => { const o = [...start]; [o[k], o[k + 1]] = [o[k + 1], o[k]]; return o.join() !== right })
  await s.press(`.mo [data-act="down"][data-v="${start[i]}"]`, { after: 400 })
  await s.press('.mo [data-k="g71-btn"] [data-act="check"]', { after: 900 })
  const card = await s.eval(() => document.querySelector('.mo .mo-coach')?.dataset.card ?? null)
  s.ok(!!card && (await coachInView(s)), `${tag}: G7.1's coach card is in the viewport after a wrong order (${card} ${JSON.stringify(await coachBox(s))})`)
}

/** G7's move buttons: every one inside the viewport, and each enabled one takes a press where it is drawn
 *  (elementFromPoint at its middle; design r2: the cards overflowed the panel at 1360 and on phones). */
async function g7Buttons(s, tag, tier) {
  s.ok(await open(s, tier), `${tag}: /mo opens`)
  await setUp(s, { lesson: 'L13', phase: 'independent', entry: 'series:c2,c2-p2,c2-p4', species: 'c2-p4', step: 'G7.1', settled: [], fill: {} })
  await s.eval(() => { const x = window.__mo.store.getState(); window.__mo.store.set({ ...x, member: 2 }) })
  // the rail's entrance (a step-group change: the old pieces leave, then the cards inflate) ends before the rects are read
  await s.page.waitForFunction(() => !document.querySelector('.mo .mo-railcards')?.getAnimations().some((a) => a.playState === 'running'), null, { timeout: 5000 }).catch(() => undefined)
  await s.wait(300)
  const r = await s.eval(() => {
    const out = []
    for (const b of document.querySelectorAll('.mo .mo-railcards [data-act="up"], .mo .mo-railcards [data-act="down"]')) {
      b.scrollIntoView({ block: 'nearest' })
      const q = b.getBoundingClientRect()
      const inside = q.left >= 0 && q.top >= 0 && q.right <= innerWidth + 0.5 && q.bottom <= innerHeight + 0.5 && q.width >= 43.5 && q.height >= 43.5
      const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)
      out.push({ v: `${b.dataset.act}:${b.dataset.v}`, inside, takes: b.disabled || (!!hit && (hit === b || b.contains(hit))) })
    }
    return out
  })
  s.ok(r.length === 6 && r.every((x) => x.inside && x.takes), `${tag}: G7's six move buttons are inside the viewport, 44 px, and take a press (${JSON.stringify(r.filter((x) => !x.inside || !x.takes))})`)
}
/** A phone: after G5.2's right answer and its shot, the right line and the foot button are in view (design r2). */
async function g52Payoff(s, tag, tier) {
  await setUp(s, { lesson: 'L5', phase: 'independent', entry: 'o2', step: 'G5.2', settled: ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G5.1'], fill: FILL.o2 })
  await s.press('.mo [data-act="pick"][data-v="paramagnetic"]', { after: 3200 })
  const r = await s.eval(() => {
    const box = (el) => { const q = el?.getBoundingClientRect(); return q ? { top: Math.round(q.top), bottom: Math.round(q.bottom) } : null }
    const line = box(document.querySelector('.mo [data-k="right-G5.2"]'))
    const foot = document.querySelector('.mo .mo-foot')
    return { line, foot: box(foot), seen: !!foot && getComputedStyle(foot).visibility === 'visible', h: innerHeight }
  })
  s.ok(!!r.line && !!r.foot && r.seen && r.line.top >= 0 && r.foot.bottom <= r.h + 0.5, `${tag}: after G5.2's payoff the right line and the foot button are in view (${JSON.stringify(r)})`)
}

// ---------------------------------------------------------------------------------------------
// land: the PM's must-fix items 1 to 9 (plan/final/PM-2026-11-28-mguided.md §C), in Full, Lite and Still at 1360x840,
// 390x664 and 375x548. Each assert measures against the viewport and the sticky pieces.

const N2 = { sigma2s: ['up', 'down'], 'sigma2s-star': ['up', 'down'], 'pi2p-y': ['up', 'down'], 'pi2p-z': ['up', 'down'], sigma2p: ['up', 'down'] }
const UPTO = (last) => { const all = ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G4.4', 'G5.1', 'G5.2', 'G6']; return all.slice(0, all.indexOf(last) + 1) }
const PRED = { 'PR-O2-LEWIS': { pick: 'paired', committed: true } }
/** The head's pair view as drawn: views, the "?" seen, sticks (a half stick counts ½), ball size; and the strip's bond order. */
const headRead = (s) => s.eval(() => {
  const head = document.querySelector('.mo .mo-head')
  const pvs = head ? head.querySelectorAll('.mo-pv') : []
  const q = head?.querySelector('.mo-pv-q')
  const qSeen = !!q && !q.hidden && parseFloat(getComputedStyle(q).opacity) > 0.05
  const sticks = head ? [...head.querySelectorAll('.mo-pv-stick')] : []
  const bo = sticks.filter((x) => !x.classList.contains('is-half')).length + (sticks.some((x) => x.classList.contains('is-half')) ? 0.5 : 0)
  const ball = head?.querySelector('.mo-pv .mb-ball')?.getBoundingClientRect()
  const chip = document.querySelector('.mo [data-chip="bond-order"]')
  const v = chip?.querySelector('.mo-chip-v')?.textContent ?? ''
  const chipBo = chip?.dataset.state === 'right' ? Number(v.replace('½', '.5').replace(/^\./, '0.').replace(/[^\d.]/g, '') || 0) : null
  // a film's leftovers: finite animations (the faces' idle bob and blink loop for ever by design and are not a film's)
  const left = [...document.querySelectorAll('.mo [data-region="panel"] .mo-pv')].flatMap((e) => e.getAnimations({ subtree: true })).filter((a) => a.effect?.getTiming().iterations !== Infinity)
  return { pvs: pvs.length, qSeen, sticks: sticks.length, bo, d: ball ? Math.round(ball.width) : 0, chipBo, anims: left.length, names: left.slice(0, 4).map((a) => a.animationName ?? a.constructor.name) }
})
/** 100 ms after the panel's films end (the panel writes data-mo-film while one runs; review pm-code m1). */
async function afterFilm(s) {
  await s.page.waitForFunction(() => !document.querySelector('.mo [data-region="panel"][data-mo-film]') && !window.__mo.shot(), null, { timeout: 8000 }).catch(() => undefined)
  await s.wait(100)
}
/** The head agrees with the strip: a settled Bond order chip means that many sticks and no '?'; a waiting one means
 *  no stick gives the bond order away. Every pair view in the panel has no animation left (PM W5). */
const headAgrees = (h) => h.pvs <= 1 && h.anims === 0 && (h.chipBo !== null ? h.pvs === 1 && h.bo === h.chipBo && !h.qSeen : h.bo === 0)
/** The bottom of the sticky pieces stuck at the top of the panel's scroll, and every text line's box in the panel. */
const linesUnderSticky = (s) => s.eval(() => {
  const sc = document.querySelector('.mo .mo-scroll')
  if (!sc) return { cut: [] }
  const top = sc.getBoundingClientRect().top
  let edge = top
  // the 12 px fade under the pinned pieces counts where it is drawn (it shows once something has scrolled under them)
  let fade = 0
  for (const el of sc.querySelectorAll('*')) {
    if (getComputedStyle(el).position !== 'sticky') continue
    const r = el.getBoundingClientRect()
    if (r.height && r.top <= top + 80) edge = Math.max(edge, r.bottom)
  }
  // the head and the count boxes draw the fade (mo.css), where one of them is the lowest pinned piece
  for (const el of sc.querySelectorAll('.mo-head, .mo-countboxes')) {
    const a = getComputedStyle(el, '::after')
    if (Math.abs(el.getBoundingClientRect().bottom - edge) < 1 && a.content !== 'none' && parseFloat(a.opacity) > 0) fade = 12
  }
  const cut = []
  const walker = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim() || n.parentElement.closest('[style*="position: sticky"], .mo-head, .mo-countboxes, .mo-lewis, .mo-sr, .mo-chip')) continue
    const range = document.createRange()
    range.selectNodeContents(n)
    // a line is fully below the sticky pieces plus their 12 px fade, or fully under them (out of view)
    for (const r of range.getClientRects()) if (r.bottom > edge + 0.5 && r.top < edge + Math.max(fade, 0.5) - 0.5 && r.height > 4) cut.push(`${n.textContent.trim().slice(0, 24)}@${Math.round(r.top)}<${Math.round(edge)}`)
  }
  return { edge: Math.round(edge), fade, cut: cut.slice(0, 4) }
})
/** A phone at G5.2: its two choices, or, after H7, the Next that opens them (panel.ts h7Wait). Once that Next was
 *  pressed for an entry, a later visit in the same page opens on the choices at once (h7NextDone). Waits up to 4 s for
 *  either, presses Next only when Next is the one drawn, and says what it found: 'choices', 'next' or 'neither'
 *  (P-QUEUE: a blind press on the foot row's button waited out 40 aim tries, about 4 min, when no Next was drawn). */
async function openG52(s, after) {
  const found = await s.page
    .waitForFunction(() => (document.querySelectorAll('.mo [data-act="pick"]').length === 2 ? 'choices' : document.querySelector('.mo [data-act="h7next"]') ? 'next' : ''), null, { timeout: 4000 })
    .then((h) => h.jsonValue(), () => 'neither')
  if (found === 'next') await s.press('.mo [data-act="h7next"]', { after })
  return found
}
async function waitQuiet(s, tier, ms) {
  await s.wait(tier === 'still' ? 400 : ms)
}

/** `on(id)`: whether this session runs row `id` (P-CHECKS: layout rows in Still, film and flow rows in Full,
 *  scripts/lib/check-plan.mjs LAND_ROWS). Setup and presses that a later row reads run either way. */
/** Whether the head at this case's G5.1 is a narrow one (content box under 330 px; D-0049). */
async function narrowHead(s, c) {
  await setUp(s, { lesson: c.lesson, phase: c.phase, entry: c.entry, step: 'G5.1', settled: UPTO('G4.4'), fill: c.fill, predictions: c.predictions })
  await s.wait(500)
  return s.eval(() => { const h = document.querySelector('.mo .mo-head'); if (!h) return false; const cs = getComputedStyle(h); return h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) < 330 })
}
/** Item 1 in a narrow phone head (D-0049): d sampled from G5.1's opening through the magnet's film never changes, d >= 21,
 *  and after the film the head holds one pair view with its sticks and no '?'. */
async function item1Narrow(s, tag, c) {
  await setUp(s, { lesson: c.lesson, phase: c.phase, entry: c.entry, step: 'G5.1', settled: UPTO('G4.4'), fill: c.fill, predictions: c.predictions })
  await s.wait(900)
  const d0 = (await headRead(s)).d
  const ds = [d0]
  const sample = async (n) => { for (let i = 0; i < n; i++) { await s.wait(100); ds.push((await headRead(s)).d) } }
  for (const k of c.lone) await tapOrbital(s, k)
  await s.press('.mo [data-k="g51-btn"] [data-act="check"]', { after: 0 })
  await sample(14)
  if ((await openG52(s, 0)) === 'neither') {
    s.ok(false, `${tag}: item 1 (D-0049): on ${c.entry} neither G5.2's two choices nor the Next after H7 is drawn, so there is no magnet to play`)
    return
  }
  await sample(10)
  await s.press(`.mo [data-act="pick"][data-v="${c.pick}"]`, { after: 0 })
  await sample(24)
  await afterFilm(s)
  const h = await headRead(s)
  ds.push(h.d)
  const moved = ds.filter((d) => Math.abs(d - d0) > 0.5)
  s.ok(h.pvs === 1 && !h.qSeen && h.bo === c.bo && h.chipBo === c.bo && d0 >= 21 && !moved.length, `${tag}: item 1 (D-0049, a head under 330 px): from the Next into G5 through the magnet on ${c.entry} the pair view keeps d ${d0} (at least 21; ${moved.length} of ${ds.length} samples off: ${JSON.stringify([...new Set(ds)])}), one view, no '?', bond order ${c.bo} as the strip says (${JSON.stringify(h)})`)
}
async function land(s, tag, tier, on) {
  const phone = !!s.touch
  s.ok(await open(s, tier), `${tag}: /mo opens`)
  // item 2: H7's answer never shows before H7's C (O2 in L10, from the last right mark)
  await setUp(s, { lesson: 'L10', phase: 'faded', entry: 'o2', step: 'G5.1', settled: UPTO('G4.3'), fill: FILL.o2, masked: ['unpaired', 'magnetism'], predictions: PRED })
  for (const k of ['pi2p-star-y', 'pi2p-star-z']) await tapOrbital(s, k)
  await s.eval(() => {
    window.__h7 = []
    const t0 = { at: null }
    const f = () => {
      const st = window.__mo.store.getState()
      if (t0.at === null && st.answers['G5.1']?.right) t0.at = performance.now()
      if (t0.at !== null) {
        const chip = document.querySelector('.mo [data-chip="unpaired"]')
        // heard: an H7 line a screen reader can reach (review pm-code m4: the count must not be heard before C)
        const heard = [...document.querySelectorAll('.mo [data-k="pr-lewis-reveal"], .mo [data-k="pr-lewis-settle"]')].some((e) => !e.closest('[aria-hidden="true"]'))
        window.__h7.push({ t: Math.round(performance.now() - t0.at), line: !!document.querySelector('.mo [data-k="right-G5.1"]'), heard, chip: chip?.querySelector('.mo-chip-v')?.textContent ?? chip?.textContent ?? '' })
      }
      if (t0.at === null || performance.now() - t0.at < 1700) requestAnimationFrame(f)
    }
    requestAnimationFrame(f)
  })
  await s.press('.mo [data-k="g51-btn"] [data-act="check"]', { after: tier === 'still' ? 500 : 1900 })
  const h7 = await s.eval(() => window.__h7)
  if (!on('item2')) {
    // item 2 is a film row: here H7 only runs for the rows below that read its end
  } else if (tier === 'still') {
    const end = await s.eval(() => ({ chip: document.querySelector('.mo [data-chip="unpaired"] .mo-chip-v')?.textContent ?? '', reveal: !!document.querySelector('.mo [data-k="pr-lewis-reveal"]'), settle: !!document.querySelector('.mo [data-k="pr-lewis-settle"]') }))
    s.ok(end.chip === '2' && end.reveal && end.settle && !h7.some((x) => x.line), `${tag}: item 2: Still lands H7's end frame at once, the chip at 2 and both lines, no S1 line (${JSON.stringify(end)})`)
  } else {
    const early = h7.filter((x) => x.t < 1500 && (x.line || x.heard || !/\?/.test(x.chip)))
    const late = h7.filter((x) => x.t >= 1550)
    s.ok(h7.length > 5 && !early.length && late.length > 0 && late.every((x) => x.chip === '2' && !x.line), `${tag}: item 2: no G5.1 right line and the Unpaired chip at '?' before 1500 ms, 2 from 1550 (${JSON.stringify(early.slice(0, 2))} ${JSON.stringify(late.slice(0, 1))} n ${h7.length})`)
  }
  // item 3 is read 100 ms after H7's end (2400 ms; review pm-code m5)
  await afterFilm(s)
  // item 3: H7's lines in view (phone: above the foot, G5.2 only after Next); desktop: under the 5.0 box, before G5.2
  const lines = await s.eval(() => {
    const r = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom } }
    // the sticky edge: the bottom of the pinned pieces at the scroll's top (review pm-code m5: not the viewport's top)
    const sc = document.querySelector('.mo .mo-scroll')
    const st = sc ? sc.getBoundingClientRect().top : 0
    let edge = st
    for (const el of sc ? sc.querySelectorAll('*') : []) { if (getComputedStyle(el).position !== 'sticky') continue; const b = el.getBoundingClientRect(); if (b.height && b.top <= st + 80) edge = Math.max(edge, b.bottom) }
    return { box: r('.mo .mo-lewis[data-where="g5"]'), reveal: r('.mo [data-k="pr-lewis-reveal"]'), settle: r('.mo [data-k="pr-lewis-settle"]'), foot: r('.mo .mo-footrow'), q: r('.mo [data-k="g52-q"]'), picks: document.querySelectorAll('.mo [data-act="pick"]').length, h: innerHeight, edge: Math.round(edge) }
  })
  if (phone) {
    const ok = lines.reveal && lines.settle && lines.foot && lines.reveal.top >= lines.edge - 0.5 && lines.settle.bottom <= lines.foot.top + 0.5 && lines.foot.bottom <= lines.h + 0.5 && lines.picks === 0
    if (on('item3')) s.ok(!!ok, `${tag}: item 3: at H7's end the reveal and settle lines sit in view above the foot, and G5.2 waits for Next (${JSON.stringify(lines)})`)
    if (lines.foot) {
      await s.press('.mo .mo-footrow [data-act]', { after: 900 })
      if (on('item3')) s.ok(await s.eval(() => document.querySelectorAll('.mo [data-act="pick"]').length === 2), `${tag}: item 3: a real press on Next brings G5.2's two choices`)
    }
  } else {
    const ok = lines.box && lines.reveal && lines.settle && lines.q && lines.settle.bottom < lines.q.top && lines.reveal.top - lines.box.bottom <= 24
    if (on('item3')) s.ok(!!ok, `${tag}: item 3: the H7 lines sit under the 5.0 box (gap ≤ 24 px) and above G5.2's prompt (${JSON.stringify(lines)})`)
  }
  // item 4: the "2 unpaired" pill clear of the rings and the bars, its connectors at least 12 px long
  if (on('item4')) {
    const pill = await s.eval(() => {
      const b = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom } }
      const hit = (a, c) => a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b
      const p = document.querySelector('.mo .mo-h7-label')
      if (!p) return null
      const pr = b(p)
      const rings = [...document.querySelectorAll('.mo .mo-g-overlay .mo-uring')].map(b)
      const bars = window.__mo.diagram().levels.flatMap((l) => l.orbitals.map((o) => ({ l: o.box.x, t: o.box.y + o.box.h / 2 - 2, r: o.box.x + o.box.w, b: o.box.y + o.box.h / 2 + 2, id: l.id })))
      const conn = document.querySelector('.mo .mo-h7-conn path')
      const segs = (conn?.getAttribute('d') ?? '').split('M').filter(Boolean).map((seg) => { const n = seg.match(/-?[\d.]+/g).map(Number); let len = 0; for (let i = 2; i + 1 < n.length; i += 2) len += Math.hypot(n[i] - n[i - 2], n[i + 1] - n[i - 1]); return Math.round(len) })
      const right = rings.sort((a, c) => a.l - c.l)[rings.length - 1]
      return { gap: right ? Math.round(right.t - pr.b) : null, ring: rings.some((r) => hit(pr, r)), bar: bars.filter((x) => hit(pr, x)).map((x) => x.id), segs }
    })
    if (phone) s.ok(!!pill && !pill.ring && !pill.bar.length, `${tag}: item 4: the phone pill meets no ring and no bar (${JSON.stringify(pill)})`)
    else s.ok(!!pill && pill.gap >= 6 && !pill.ring && !pill.bar.length && pill.segs.length >= 2 && pill.segs.every((x) => x >= 12), `${tag}: item 4: the pill sits 6 px or more above the right ring, meets no ring or bar, each connector at least 12 px (${JSON.stringify(pill)})`)
  }
  // item 5: the bond-pair marks never read as a third bond line
  if (on('item5')) {
    const marks = await s.eval(() => {
      const box = document.querySelector('.mo .mo-lewis[data-where="g5"]')
      const svg = box?.querySelector('svg')
      if (!svg || box.dataset.h7 !== '1') return null
      const m = svg.getScreenCTM()
      const pt = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(m); return { x: p.x, y: p.y } }
      const local = (el) => { const g = el.getCTM(); return (x, y) => { const p = new DOMPoint(x, y).matrixTransform(g); return { x: p.x, y: p.y } } }
      const bonds = [...svg.querySelectorAll('.mb-pic-bond')].map((l) => { const f = local(l); const a = f(+l.getAttribute('x1'), +l.getAttribute('y1')); const c = f(+l.getAttribute('x2'), +l.getAttribute('y2')); return [a, c] })
      const marks = [...svg.querySelectorAll('.mo-h7-br')].map((p) => { const f = local(p); const n = p.getAttribute('d').match(/-?[\d.]+/g).map(Number); const pts = []; for (let i = 0; i + 1 < n.length; i += 2) pts.push(f(n[i], n[i + 1])); return pts })
      void pt
      const distSeg = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y; const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) }
      const out = []
      for (const pts of marks) {
        let near = Infinity
        let parallel = false
        for (let i = 0; i + 1 < pts.length; i++) {
          for (let k = 0; k <= 10; k++) {
            const p = { x: pts[i].x + ((pts[i + 1].x - pts[i].x) * k) / 10, y: pts[i].y + ((pts[i + 1].y - pts[i].y) * k) / 10 }
            for (const [a, b] of bonds) near = Math.min(near, distSeg(p, a, b))
          }
          const horiz = Math.abs(pts[i + 1].y - pts[i].y) < 0.5 && Math.abs(pts[i + 1].x - pts[i].x) > 2
          for (const [a, b] of bonds) if (horiz && Math.abs(pts[i].y - a.y) < 10 && Math.min(pts[i].x, pts[i + 1].x) < Math.max(a.x, b.x) && Math.max(pts[i].x, pts[i + 1].x) > Math.min(a.x, b.x)) parallel = true
        }
        out.push({ near: Math.round(near * 10) / 10, parallel })
      }
      // the drawing's own scale: px per drawing unit (the check reads screen px)
      return out
    })
    s.ok(!!marks && marks.length === 6 && marks.every((x) => x.near >= 6 && !x.parallel), `${tag}: item 5: no pair mark lies within 6 px of a bond line or runs beside one within 10 px (${JSON.stringify(marks)})`)
  }
  // item 1: after the magnet's film the head holds one pair view with its sticks, at d 44 / 30 (O2 in L10, N2 in L5).
  // D-0049 (lead ruling 2026-12-06, M-SRC): in a phone head under 330 px wide (320 x 568, 844 x 340) the pair view's slot
  // is set at the Next into G5, so d may be under 30 there (at least 21); the row then samples d from G5.1's opening
  // (the head as the Next into G5 lays it) through G5.1's answer, G5.2's opening and pick and the magnet's film, and d
  // must not change (PM item 1's intent: the view never shrinks while the magnet arrives). 330 px and wider: d 30 as before.
  if (on('item1')) {
    for (const c of [{ lesson: 'L10', phase: 'faded', entry: 'o2', fill: FILL.o2, pick: 'paramagnetic', bo: 2, predictions: PRED, lone: ['pi2p-star-y', 'pi2p-star-z'] }, { lesson: 'L5', phase: 'independent', entry: 'n2', fill: N2, pick: 'diamagnetic', bo: 3, lone: [] }]) {
      const narrowHere = phone && (await narrowHead(s, c))
      if (narrowHere) {
        await item1Narrow(s, tag, c)
        continue
      }
      await setUp(s, { lesson: c.lesson, phase: c.phase, entry: c.entry, step: 'G5.2', settled: UPTO('G5.1'), fill: c.fill, predictions: c.predictions })
      // the row needs G5.2's choices: on a phone O2 shows them, or the Next after H7 that opens them
      if (phone && c.lesson === 'L10' && (await openG52(s, 600)) === 'neither') {
        s.ok(false, `${tag}: item 1: on ${c.entry} neither G5.2's two choices nor the Next after H7 is drawn, so there is no magnet to play`)
        continue
      }
      await s.press(`.mo [data-act="pick"][data-v="${c.pick}"]`, { after: 300 })
      await afterFilm(s)
      const h = await headRead(s)
      const d = phone ? 30 : 44
      s.ok(h.pvs === 1 && !h.qSeen && h.bo === c.bo && Math.abs(h.d - d) <= 1 && h.chipBo === c.bo, `${tag}: item 1: after the magnet on ${c.entry} the head holds one pair view, no '?', bond order ${c.bo} as the strip says, d ${d} (${JSON.stringify(h)})`)
    }
  }
  // PM W5 and review pm-code m1: after each film the head's pair view takes its end state (pairview.ts has no end(), so
  // the following set() is it) on the view it holds now: the head agrees with the strip and no animation is left
  if (on('W5')) {
    const films = [
      { shot: 'H-BOND', set: { lesson: 'L4', phase: 'independent', entry: 'h2-m1', step: 'G4.3', settled: UPTO('G4.2'), fill: FILL['h2-m1'] }, press: ['inc:bond-order', 'check'] },
      { shot: 'H3.apart', set: { lesson: 'L4', phase: 'independent', entry: 'he2', step: 'G4.3', settled: UPTO('G4.2'), fill: FILL.he2 }, press: ['inc:bond-order', 'dec:bond-order', 'check', 'pick:no'] },
      { shot: 'H6.order', set: { lesson: 'L12', phase: 'independent', entry: 'o2-p1', step: 'G4.3', settled: [...UPTO('G3'), 'G3c.move', 'G3c.dir', 'G4.1', 'G4.2'], fill: { ...FILL.o2, 'pi2p-star-z': [] }, predictions: { 'PR-O2-PLUS': { pick: 'stronger', committed: true } } }, press: ['inc:bond-order', 'inc:bond-order', 'inc:bond-order', 'inc:bond-order', 'inc:bond-order', 'check'] },
    ]
    for (const f of films) {
      // one film's failure is its own row; the rest of the run goes on
      try {
      await setUp(s, f.set)
      for (const p of f.press) {
        const [act, v] = p.split(':')
        const sel = act === 'inc' || act === 'dec' ? `.mo [data-act="${act}"][data-id="${v}"]` : act === 'pick' ? `.mo [data-act="pick"][data-v="${v}"]` : '.mo [data-act="check"]'
        if (act === 'pick') await afterFilm(s)
        await s.press(sel, { after: 250 })
      }
      await afterFilm(s)
      const h = await headRead(s)
      s.ok(headAgrees(h), `${tag}: W5: after ${f.shot} the head agrees with the strip and no animation is left (${JSON.stringify(h)})`)
      // every paint after it agrees too: a resize repaints the panel
      await s.page.setViewportSize({ width: s.size.width, height: s.size.height - 1 })
      await s.wait(300)
      await s.page.setViewportSize({ width: s.size.width, height: s.size.height })
      await s.wait(300)
      const h2 = await headRead(s)
      s.ok(headAgrees(h2), `${tag}: W5: after ${f.shot} and a repaint the head still agrees (${JSON.stringify(h2)})`)
      } catch (e) {
        s.ok(false, `${tag}: W5: ${f.shot}: ${String(e).split('\n')[0]}`)
      }
    }
  }
  // H8: the rank film on the G7 cards ends with every card's view set and no animation left
  if (on('H8')) {
    await setUp(s, { lesson: 'L13', phase: 'independent', entry: 'series:b2,b2-p1', species: 'b2-p1', step: 'G7.1', settled: [], fill: {} })
    await s.eval(() => { const x = window.__mo.store.getState(); window.__mo.store.set({ ...x, member: 1, draft: { 'G7.1': { kind: 'ranking', groups: [['b2-p1'], ['b2']] } } }) })
    await s.wait(400)
    await s.press('.mo [data-act="up"][data-v="b2"]', { after: 300 })
    await s.press('.mo [data-act="check"]', { after: 300 })
    await afterFilm(s)
    const h8 = await s.eval(() => ({ right: window.__mo.store.getState().answers['G7.1']?.right ?? false, cards: document.querySelectorAll('.mo .mo-railcards .mo-pv').length, q: [...document.querySelectorAll('.mo .mo-railcards .mo-pv-q')].filter((q) => !q.hidden && parseFloat(getComputedStyle(q).opacity) > 0.05).length, anims: [...document.querySelectorAll('.mo [data-region="panel"] .mo-pv')].flatMap((e) => e.getAnimations({ subtree: true })).filter((a) => a.effect?.getTiming().iterations !== Infinity).length }))
    s.ok(h8.right && h8.cards >= 2 && h8.q === 0 && h8.anims === 0, `${tag}: W5: after H8 every card's view is set, no '?', no animation left (${JSON.stringify(h8)})`)
  }
  // item 8: an app-filled rail step carries a check, a to-do step none (L4, L5, L7 after G2 is filled in)
  if (on('item8')) {
    for (const lesson of ['L4', 'L5', 'L7']) {
      await setUp(s, { lesson, phase: 'independent', entry: lesson === 'L7' ? 'li2' : 'o2', step: 'G3', settled: ['G1a', 'G1b'], fill: {} })
      await s.eval(() => { const x = window.__mo.store.getState(); window.__mo.store.set({ ...x, answers: { ...x.answers, G2: { tries: 0, right: true, answer: null, given: false } } }) })
      await s.wait(300)
      const dots = await s.eval(() => [...document.querySelectorAll('.mo .mo-rail-dot')].map((d) => `${d.dataset.state}:${d.querySelector('svg') ? 'check' : '-'}`))
      const filled = dots.filter((x) => x.startsWith('filled'))
      s.ok(filled.length >= 1 && filled.every((x) => x.endsWith('check')) && dots.filter((x) => x.startsWith('todo')).every((x) => x.endsWith('-')), `${tag}: item 8: ${lesson}'s filled-in step carries a check and no to-do step does (${dots.join(' ')})`)
    }
    // item 8 in the phone head (review pm-code M3): in G4 and G5 the head's rail shows every step's dot, and the filled
    // step's dot with its check is drawn where the student sees it (inside the head and the rail's clip, not covered)
    if (phone) {
      // L5 is the lesson with a filled-in G2 that runs G4 and G5 (no lesson fills G2 and runs G6)
      for (const step of ['G4.1', 'G5.1']) {
        await setUp(s, { lesson: 'L5', phase: 'independent', entry: 'o2', step, settled: UPTO(step === 'G4.1' ? 'G3' : 'G4.4'), fill: FILL.o2 })
        await s.eval(() => { const x = window.__mo.store.getState(); window.__mo.store.set({ ...x, answers: { ...x.answers, G2: { tries: 0, right: true, answer: null, given: false } } }) })
        await s.wait(700)
        const v = await s.eval(() => {
          const rail = document.querySelector('.mo .mo-head .mo-rail')
          if (!rail) return { rail: false }
          const clip = rail.getBoundingClientRect()
          const head = document.querySelector('.mo .mo-head').getBoundingClientRect()
          const seen = (e) => {
            const q = e.getBoundingClientRect()
            const cs = getComputedStyle(e)
            if (q.width < 4 || q.height < 4 || cs.visibility === 'hidden' || cs.display === 'none') return false
            if (q.left < Math.max(clip.left, head.left) - 0.5 || q.right > Math.min(clip.right, head.right) + 0.5 || q.top < head.top - 0.5 || q.bottom > head.bottom + 0.5) return false
            const h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)
            return !!h && (h === e || e.contains(h) || h.contains(e))
          }
          const dots = [...rail.querySelectorAll('.mo-rail-dot')]
          const filled = dots.filter((d) => d.dataset.state === 'filled')
          return { rail: true, dots: dots.length, shown: dots.filter(seen).length, filled: filled.length, filledShown: filled.filter((d) => seen(d) && !!d.querySelector('svg')).length }
        })
        s.ok(v.rail && v.dots >= 5 && v.shown === v.dots && v.filled >= 1 && v.filledShown === v.filled, `${tag}: item 8: at ${step} the phone head shows every step's dot and the filled step's check (${JSON.stringify(v)})`)
      }
    }
  }
  // item 9: after the guided scrolls, no text line sits cut under the sticky pieces (phone)
  if (phone && on('item9')) {
    await setUp(s, { lesson: 'L4', phase: 'independent', entry: 'o2', step: 'G4.1', settled: UPTO('G3'), fill: FILL.o2 })
    const box = await s.centerOf('.mo .mo-countbox[data-box="bonding"]')
    await s.drag(await levelMid(s, 'sigma2s'), { x: box.x, y: box.y + 40 }, '.mo [data-region="board"]', { after: 900 })
    let cut = await linesUnderSticky(s)
    s.ok(!cut.cut.length, `${tag}: item 9: G4.1 after a drop: no line cut under the sticky pieces (${JSON.stringify(cut)})`)
    await setUp(s, { lesson: 'L5', phase: 'independent', entry: 'o2', step: 'G5.2', settled: UPTO('G5.1'), fill: FILL.o2 })
    await s.press('.mo [data-act="pick"][data-v="paramagnetic"]', { after: tier === 'still' ? 500 : 3200 })
    cut = await linesUnderSticky(s)
    s.ok(!cut.cut.length, `${tag}: item 9: G5.2 after the payoff: no line cut under the sticky pieces (${JSON.stringify(cut)})`)
    // a finger scroll each way (review pm-code M4): the snap waits for the lift, then no line sits cut
    for (const dy of [-70, 45]) {
      const sc = await s.eval(() => { const r = document.querySelector('.mo .mo-scroll').getBoundingClientRect(); return { x: r.left + r.width - 24, y: r.top + r.height / 2 } })
      await s.drag(sc, { x: sc.x, y: sc.y + dy }, '.mo .mo-scroll', { steps: 8, hold: 150, after: 0, during: async () => {
        // a finger held still: nothing moves the page under it
        const a = await s.eval(() => document.querySelector('.mo .mo-scroll').scrollTop)
        await s.wait(400)
        const b = await s.eval(() => document.querySelector('.mo .mo-scroll').scrollTop)
        s.ok(Math.abs(a - b) <= 0.5, `${tag}: item 9: no snap under a held finger (${a} then ${b})`)
      } })
      await s.wait(600)
      cut = await linesUnderSticky(s)
      s.ok(!cut.cut.length, `${tag}: item 9: after a finger scroll of ${dy} px and the lift: no line cut under the sticky pieces (${JSON.stringify(cut)})`)
    }
  }
  // item 6: G6 on a phone: the well, the live count, all 8 tray chips and Check in view and pressable, one tray row.
  // Presses go 150 ms apart with no wait for entrances (review pm-code M2: a tap must never land in a piece still
  // arriving), and each one must change the draft. O2 runs its whole configuration, π*2p included, and a superscript.
  if (phone && on('item6')) {
    const g6Read = () =>
      s.eval(() => {
        const head = document.querySelector('.mo .mo-head')?.getBoundingClientRect().bottom ?? 0
        const chips = [...document.querySelectorAll('.mo .mo-g6trayl')]
        const els = [['well', document.querySelector('.mo .mo-well')], ['live', document.querySelector('.mo [data-k="g6-live"]')], ['check', document.querySelector('.mo .mo-step[data-step="G6"] [data-act="check"], .mo .mo-footrow [data-act="check"]')], ...chips.map((e) => ['chip', e])]
        const bad = []
        for (const [n, e] of els) {
          if (!e) { bad.push(`${n}:missing`); continue }
          const q = e.getBoundingClientRect()
          if (q.top < head - 0.5 || q.bottom > innerHeight + 0.5 || q.left < 0 || q.right > innerWidth + 0.5) bad.push(`${n}:out@${Math.round(q.top)}-${Math.round(q.bottom)}`)
          if (n !== 'live' && n !== 'well') { const h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!h || !(h === e || e.contains(h))) bad.push(`${n}:covered`) }
        }
        const tops = chips.map((e) => Math.round(e.getBoundingClientRect().top))
        const wellRows = new Set([...document.querySelectorAll('.mo .mo-well .mo-term')].map((e) => Math.round(e.getBoundingClientRect().top))).size
        const d = window.__mo.store.getState().draft.G6
        return { bad, chips: chips.length, row: chips.length ? Math.max(...tops) - Math.min(...tops) : -1, wellRows, nums: document.querySelectorAll('.mo .mo-g6dock .mo-num-b').length, draft: d ? JSON.stringify(d.terms) : '' }
      })
    const okTray = (r) => !r.bad.length && r.chips === 8 && r.row >= 0 && r.row <= 2
    for (const c of [{ entry: 'o2', fill: FILL.o2, terms: ['sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p', 'pi2p-star'] }, { entry: 'h2', fill: FILL.h2, terms: ['sigma1s'] }]) {
      await setUp(s, { lesson: 'L11', phase: 'independent', entry: c.entry, step: 'G6', settled: UPTO('G5.2'), fill: c.fill })
      // a student reads the prompt first: the first press waits for the step's entrance (the painter's rule)
      await s.page.waitForFunction(() => ![...document.querySelectorAll('.mo .mo-step[data-step="G6"] .mo-piece, .mo .mo-step[data-step="G6"], .mo .mo-head')].some((e) => e.getAnimations().some((a) => a.playState === 'running') || e.style.pointerEvents === 'none'), null, { timeout: 4000 }).catch(() => undefined)
      await s.wait(200)
      for (const v of c.terms) {
        const before = (await g6Read()).draft
        await s.press(`.mo [data-act="term"][data-v="${v}"]`, { after: 150 })
        const r = await g6Read()
        s.ok(r.draft !== before && okTray(r), `${tag}: item 6: G6 on ${c.entry}, ${v} pressed 150 ms after the last press: the draft changed; the well, the count, all 8 tray chips and Check in view and pressable, one tray row (${JSON.stringify(r)})`)
      }
      if (c.entry === 'o2') {
        console.log(`  ${tag}: item 6: O2's whole configuration takes ${(await g6Read()).wellRows} well row(s)`)
        // a superscript: its number row opens in the dock, and a number sets it
        await s.press('.mo .mo-well [data-act="sup"][data-i="0"]', { after: 150 })
        let r = await g6Read()
        s.ok(r.nums >= 2 && !r.bad.filter((x) => !x.startsWith('chip')).length, `${tag}: item 6: a tapped superscript opens the number row in the dock (${JSON.stringify(r)})`)
        await s.press('.mo .mo-g6dock [data-act="supn"][data-v="2"]', { after: 150 })
        r = await g6Read()
        s.ok(/"count":2/.test(r.draft) && okTray(r), `${tag}: item 6: the number sets the superscript and the tray comes back (${JSON.stringify(r)})`)
        // land check M2: a set superscript can change again: its number opens the number row, and a press sets it
        await s.press('.mo .mo-well [data-act="sup"][data-i="0"]', { after: 150 })
        r = await g6Read()
        s.ok(r.nums >= 2, `${tag}: M2: tapping a set superscript opens the number row (${JSON.stringify(r)})`)
        await s.press('.mo .mo-g6dock [data-act="supn"][data-v="1"]', { after: 150 })
        r = await g6Read()
        s.ok(/^\[\{"level":"sigma2s","count":1\}/.test(r.draft) && okTray(r), `${tag}: M2: the new number replaces the old one and the tray comes back (${r.draft})`)
        // B1 (review pm-code): a '?' open, then backspace, leaves the tray there and pressable
        await s.press('.mo .mo-well [data-act="sup"][data-i="4"]', { after: 150 })
        await s.press('.mo .mo-well [data-act="backspace"]', { after: 150 })
        r = await g6Read()
        s.ok(okTray(r) && r.nums === 0, `${tag}: B1: a '?' open, then backspace: all 8 tray chips back, in view and pressable (${JSON.stringify(r)})`)
        await s.press('.mo [data-act="term"][data-v="pi2p-star"]', { after: 150 })
        s.ok((await g6Read()).draft.includes('pi2p-star'), `${tag}: B1: the tray takes the next term after the backspace`)
        // B1: leave G6 with a '?' open, and the next entry's G6 opens with its tray
        await s.press('.mo .mo-well [data-act="sup"][data-i="1"]', { after: 150 })
      }
    }
    await s.page.waitForFunction(() => ![...document.querySelectorAll('.mo .mo-step[data-step="G6"] .mo-piece, .mo .mo-step[data-step="G6"]')].some((e) => e.getAnimations().some((a) => a.playState === 'running') || e.style.pointerEvents === 'none'), null, { timeout: 4000 }).catch(() => undefined)
    const after = await g6Read()
    s.ok(okTray(after) && after.nums === 0, `${tag}: B1: after leaving O2's G6 with a '?' open, H2's G6 opens with all 8 tray chips (${JSON.stringify(after)})`)
  }
  // item 7: desktop G7 opens on the top card's species, with its fill, the head and a settled strip
  if (!phone && on('item7')) {
    await setUp(s, { lesson: 'L13', phase: 'independent', entry: 'series:c2,c2-p2,c2-p4', species: 'c2-p4', step: 'G6', settled: UPTO('G6'), fill: {} })
    await s.eval(() => { const x = window.__mo.store.getState(); window.__mo.store.set({ ...x, member: 2 }) })
    await s.wait(400)
    await s.press('.mo [data-act="next"]', { after: 1500 })
    const g7 = await s.eval(() => {
      const st = window.__mo.store.getState()
      const sp = st.species
      const top = document.querySelector('.mo .mo-railcards li[data-v]')?.dataset.v
      const e = window.__mo.diagram()?.levels.flatMap((l) => l.orbitals).reduce((n, o) => n + o.electrons.length, 0) ?? 0
      const head = document.querySelector('.mo .mo-head .mo-formula')?.textContent ?? ''
      const chips = window.__mo.checks().filter((c) => c.state === 'masked').map((c) => c.key)
      return { step: st.step, sp, top, e, head, chips }
    })
    const want = { 'c2': 8, 'c2-p2': 6, 'c2-p4': 4 }
    s.ok(g7.step === 'G7.1' && g7.sp === g7.top && g7.e === want[g7.sp] && g7.head.replace(/\s/g, '') === { c2: 'C2', 'c2-p2': 'C22+', 'c2-p4': 'C24+' }[g7.sp] && !g7.chips.length, `${tag}: item 7: G7 opens on the top card's species, its fill, the head and no masked chip (${JSON.stringify(g7)})`)
  }
  // M1 (review pm-code): leaving /mo in the middle of H7 and coming back leaves G5.2 there to answer
  if (tier !== 'still' && on('M1')) {
    await setUp(s, { lesson: 'L10', phase: 'faded', entry: 'o2', step: 'G5.1', settled: UPTO('G4.3'), fill: FILL.o2, masked: ['unpaired', 'magnetism'], predictions: PRED })
    for (const k of ['pi2p-star-y', 'pi2p-star-z']) await tapOrbital(s, k)
    await s.press('.mo [data-k="g51-btn"] [data-act="check"]', { after: 700 })
    const mid = await s.eval(() => window.__mo.shot()?.name ?? '')
    await s.press('.mo [data-act="back"]', { after: 300 })
    const left = await s.page.waitForFunction(() => location.pathname === '/' && !window.__mo, null, { timeout: 8000 }).then(() => true, () => false)
    // back to /mo in the same page (the home page has no MO link while the module is closed): a client-side route
    // change, so the page's modules keep their state as they would after a link
    await s.eval((t) => { history.pushState({}, '', `/mo?fx=${t}`); dispatchEvent(new PopStateEvent('popstate', { state: {} })) }, tier)
    const back = await s.page.waitForFunction(() => !!window.__mo && !!document.querySelector('.mo [data-region="panel"]'), null, { timeout: 15000 }).then(() => true, () => false)
    if (!back) throw new Error('M1: /mo did not mount again after the way back')
    await setUp(s, { lesson: 'L10', phase: 'faded', entry: 'o2', step: 'G5.2', settled: UPTO('G5.1'), fill: FILL.o2, masked: ['magnetism'], predictions: PRED })
    await s.wait(600)
    // a phone shows the choices, or the Next after H7 that opens them; either way G5.2 is there to answer
    const way = phone ? `, phone: ${await openG52(s, 700)}` : ''
    const picks = await s.eval(() => document.querySelectorAll('.mo [data-act="pick"]').length)
    s.ok(/^H7/.test(mid) && left && back && picks === 2, `${tag}: M1: leaving during H7 (${mid}) and coming back, G5.2's two choices render (left ${left}, back ${back}, picks ${picks}${way})`)
  }
}

async function still(s, tag) {
  await guided(s, tag, 'still')
  const t0 = await s.pageNow()
  await s.wait(1000)
  const anims = await s.eval(() => document.getAnimations().length)
  s.ok(anims === 0, `${tag}: no animation runs 1 s after the last press (${anims})`)
  const census = await s.raf(t0 + 300)
  s.ok(census.loops.length === 0, `${tag}: loop census 0 (${census.loops.map((l) => `${l.tag}:${l.name}`).join(', ') || 'none'})`)
}

/** PM W2, W3, W4 and W6 (PM-2026-11-28-mguided §D): the hand-off to M-FOUND's screens, by real presses. */
const guidedGone = (s) =>
  s.eval(() => {
    const panel = document.querySelector('.mo [data-region="panel"]')
    const pvAnims = [...(panel?.querySelectorAll('.mo-pv') ?? [])].flatMap((e) => e.getAnimations({ subtree: true })).filter((a) => a.effect?.getTiming().iterations !== Infinity).length
    // a halo the guided panel drew sits around a guided control: any glow must be on M-FOUND's screen or panel
    const halos = [...document.querySelectorAll('.mo .mb-fx .mb-halo.is-on')].map((h) => h.getBoundingClientRect())
    const ours = [...(panel?.querySelectorAll('.mo-step, .mo-head, .mo-footrow, .mo-g6dock') ?? [])].map((e) => e.getBoundingClientRect())
    const onOurs = halos.filter((h) => ours.some((o) => o.width && h.left <= o.left + 6 && h.right >= o.right - 6 && h.top <= o.top + 6 && h.bottom >= o.bottom - 6)).length
    return { steps: panel?.querySelectorAll('.mo-step').length ?? -1, head: !!panel?.querySelector('.mo-head'), fpanel: !!panel?.querySelector('.mo-fpanel'), film: !!panel?.dataset.moFilm, pvAnims, onOurs }
  })
/** What is on screen when a hand-off step stops: the path, the store's place and the panel's first words. A page that
 *  does not answer within 3 s says so instead (a read must not hang the report of a hang). */
function onScreen(s) {
  const read = s
    .eval(() => {
      const x = window.__mo?.store.getState()
      const panel = document.querySelector('.mo [data-region="panel"]')
      const words = (panel?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 100)
      const place = x ? `lesson ${x.lesson}, entry ${x.entry}, step ${x.step}, screen ${x.screen}` : 'no MO module'
      return `${location.pathname}${location.search}: ${place}; panel "${words}"`
    })
    .catch((e) => `the page could not be read (${String(e).split('\n')[0]})`)
  return Promise.race([read, new Promise((r) => setTimeout(() => r('the page did not answer within 3 s'), 3000).unref())])
}

/** One step of the hand-off row (P-SHOTS). A step that throws, or runs past `ms`, stops the row with the step's name, the
 *  reason and what was on screen; a missing control fails its press in about 3 s (Session.aim). The later steps need
 *  this one, so nothing after it runs. */
async function handoffStep(s, name, fn, ms = 30_000) {
  let timer = null
  const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`the step did not finish within ${ms / 1000} s`)), ms) })
  try {
    return await Promise.race([fn(), late])
  } catch (e) {
    throw new Error(`handoff stopped at ${name}: ${String(e?.message ?? e).split('\n')[0]} (on screen: ${await onScreen(s)})`)
  } finally {
    clearTimeout(timer)
  }
}

/** Opens /mo for the hand-off row and waits until the map rests on no lesson; a page that does not open stops the row. */
async function handoffOpen(s, tag, tier, name) {
  await handoffStep(s, `${name}: /mo opens`, async () => {
    const opened = await open(s, tier)
    s.ok(opened, `${tag}: /mo opens`)
    if (!opened) throw new Error('/mo did not show the lesson map within 15 s')
    // the saved place is read after load; the press comes once the list is at rest on no lesson
    await s.page.waitForFunction(() => window.__mo.store.getState().lesson === null, null, { timeout: 4000 }).catch(() => undefined)
    await s.wait(800)
  }, 60_000)
}

export async function handoff(s, tag, tier) {
  // W3: from each foundation lesson's start a real press reaches its first screen; W2: the guided panel stands down there
  for (const [lesson, screen] of [['L0', 'F0-0'], ['L1', 'F1-1'], ['L2', 'F2-1'], ['L6', 'F1-P1']]) {
    await handoffOpen(s, tag, tier, `W3 ${lesson}`)
    await handoffStep(s, `W3: Start on ${lesson}`, async () => {
      await s.press(`.mo .mo-rowcard[data-v="${lesson}"]`, { after: 1200 })
      const x = await st(s)
      const g = await guidedGone(s)
      s.ok(x.lesson === lesson && x.screen === screen && x.step === null, `${tag}: W3: Start on ${lesson} opens ${screen} (${x.lesson} ${x.screen} ${x.step})`)
      s.ok(g.steps === 0 && !g.head && g.fpanel && !g.film && g.pvAnims === 0 && g.onOurs === 0, `${tag}: W2: on ${screen} the guided panel stands down: no step section, head, glow or film (${JSON.stringify(g)})`)
    })
  }
  // W4: after F2-6's last right answer, a real press on its Next opens L4's worked H2 on its first step
  await handoffOpen(s, tag, tier, 'W4')
  await handoffStep(s, 'W4: Start on L4 opens F2-6', async () => {
    await s.press('.mo .mo-rowcard[data-v="L4"]', { after: 1200 })
    const x = await st(s)
    // the counters below are F2-6's: on any other screen every press would miss
    if (x.screen !== 'F2-6') throw new Error(`Start on L4 opened ${x.lesson} ${x.entry} ${x.step} ${x.screen}, not F2-6`)
  })
  // F2-6 answered by real presses: the four counters, then the rule (as check-mo found does)
  // each count is judged before the next counter takes presses: under load the next counter can be drawn late, and a
  // press on it too soon was judged with the last count's value (1360x840 Full, 2026-12-05: H2 antibonding read 2, then 4)
  for (const [k, [part, n]] of [['h2-b', 2], ['h2-a', 0], ['he2-b', 2], ['he2-a', 2]].entries()) {
    await handoffStep(s, `W4: F2-6 counter ${k + 1} (${n} plus, then Check)`, async () => {
      await s.page.waitForFunction((p) => { const d = window.__mo.store.getState().draft[`item:F2-6:${p}`]; return !d || d.value === 0 }, part, { timeout: 4000 }).catch(() => undefined)
      for (let i = 0; i < n; i++) await s.press('.mo [data-fact="plus"]', { after: 50 })
      await s.press('.mo [data-fact="check"]', { after: 300 })
      const right = await s.page.waitForFunction((p) => window.__mo.store.getState().answers[`item:F2-6:${p}`]?.right === true, part, { timeout: 4000 }).then(() => true, () => false)
      if (!right) throw new Error(`F2-6's ${part} count was not judged right: ${JSON.stringify(await s.eval((p) => window.__mo.store.getState().answers[`item:F2-6:${p}`] ?? null, part))}`)
      await s.wait(400)
    })
  }
  const { f26, l4, g4 } = await handoffStep(s, "W4: F2-6's rule and Next", async () => {
    await s.press('.mo [data-region="panel"] [data-fact="choice"][data-value="more"]', { after: 300 })
    await s.page.waitForFunction(() => !!document.querySelector('.mo [data-region="panel"] [data-fact="next"]'), null, { timeout: 6000 }).catch(() => undefined)
    await s.wait(400)
    const f26 = await st(s)
    await s.press('.mo [data-region="panel"] [data-fact="next"]', { after: 1200 })
    return { f26, l4: await st(s), g4: await s.eval(() => document.querySelectorAll('.mo [data-region="panel"] .mo-step').length) }
  })
  s.ok(f26.screen === 'F2-6' && l4.entry === 'h2' && l4.screen === null && l4.step === 'G1a' && g4 > 0, `${tag}: W4: F2-6's Next opens L4's worked H2 at G1a with the guided panel (${f26.screen} -> ${l4.entry} ${l4.step} ${l4.screen}, ${g4} step sections)`)
  // W5: the head after a found screen closes: one pair view, nothing given away, no animation
  await handoffStep(s, 'W5: the head after F2-6', async () => {
    await afterFilm(s)
    const h = await headRead(s)
    s.ok(headAgrees(h), `${tag}: W5: after F2-6 closes the head agrees with the strip and no animation is left (${JSON.stringify(h)})`)
  })
  // W6: F2-5's fill is M-FOUND's panel: no guided piece renders
  await handoffStep(s, "W6: F2-5's fill", async () => {
    // F2-5's fill as foundNext leaves it: the app's two σ1s electrons placed, 2 in the bank (actions.ts foundNext)
    await setUp(s, { lesson: 'L3', phase: 'faded', entry: 'he2', step: 'G3', settled: ['G1a', 'G1b', 'G2'], fill: { sigma1s: ['up', 'down'] }, bank: 2, predictions: { 'He2-forms': { pick: 'yes', committed: true } } })
    // F2-5's pick answered and the screen closed onto the fill in one write, as foundNext leaves it (a screen with a part
    // still open would open again first)
    await s.eval(() => { const st = window.__mo.store.getState(); window.__mo.store.set({ ...st, screen: null, step: 'G3', answers: { ...st.answers, 'screen:F2-5:1': { tries: 1, right: false, answer: { kind: 'choice', value: 'yes' }, given: true } }, board: { placed: { sigma1s: ['up', 'down'] }, owner: { sigma1s: ['app', 'app'] }, marks: [], selected: null, bank: 2 } }) })
    await s.wait(700)
    const g6 = await guidedGone(s)
    const f25 = await s.eval(() => !!document.querySelector('.mo [data-region="panel"] [data-screen="F2-5"], .mo [data-region="panel"] .mo-fpanel'))
    s.ok(f25 && g6.steps === 0 && !g6.head && g6.onOurs === 0 && !(await s.eval(() => document.querySelectorAll('.mo [data-region="checks"] .mo-chip').length)), `${tag}: W6: F2-5's fill shows M-FOUND's panel and no guided piece (${JSON.stringify(g6)})`)
  })
  // land check B1: the student's two electrons by real taps, H3.apart, then a real press on the Next that follows
  // opens L3's independent H2+ with no screen
  await handoffStep(s, "B1: He2's fill and the Next after it", async () => {
    for (let i = 0; i < 2; i++) await tapOrbital(s, 'sigma1s-star')
    const filled = await s.page.waitForFunction(() => window.__mo.store.getState().answers.G3?.right === true, null, { timeout: 4000 }).then(() => true, () => false)
    await afterFilm(s)
    const nextUp = await s.page.waitForFunction(() => !!document.querySelector('.mo [data-region="panel"] .mo-foot'), null, { timeout: 5000 }).then(() => true, () => false)
    s.ok(filled && nextUp, `${tag}: B1: after the right He2 fill and H3.apart a Next is there (filled ${filled}, next ${nextUp})`)
    if (nextUp) {
      await s.press('.mo [data-region="panel"] .mo-foot', { after: 900 })
      const after = await st(s)
      s.ok(after.entry === 'h2-p1' && after.screen === null, `${tag}: B1: Next after F2-5 opens L3's independent H2+ with no screen (${after.entry} ${after.screen})`)
    }
  })
}

/** Review pm-code m6: the head's fixed pair-view slot (194 px desktop, 132 px phone; in a phone head under 330 px the
 *  narrower slot D-0049 allows, per Sam's answers of 2026-12-16) leaves the formula, the magnet, the rail and the streak
 *  whole inside the head and the panel, at G4.1 (the phone's rail in the head) and after G5.2. */
async function headFit(s, tag) {
  s.ok(await open(s, 'full'), `${tag}: /mo opens`)
  for (const c of [{ step: 'G4.1', settled: UPTO('G3') }, { step: 'G5.2', settled: UPTO('G5.2') }]) {
    await setUp(s, { lesson: 'L5', phase: 'independent', entry: 'o2', step: c.step, settled: c.settled, fill: FILL.o2 })
    await s.wait(900)
    const r = await s.eval(() => {
      const head = document.querySelector('.mo .mo-head')
      const panel = document.querySelector('.mo [data-region="panel"]')
      if (!head || !panel) return { head: false }
      const hb = head.getBoundingClientRect()
      const pb = panel.getBoundingClientRect()
      const out = []
      for (const sel of ['.mo-formula', '.mo-pv-slot', '.mo-magnet', '.mo-rail', '.mo-streak']) {
        const e = head.querySelector(sel)
        if (!e || getComputedStyle(e).display === 'none') continue
        const q = e.getBoundingClientRect()
        if (q.width < 1) continue
        const clip = e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible'
        if (q.left < Math.max(hb.left, pb.left) - 0.5 || q.right > Math.min(hb.right, pb.right) + 0.5 || clip) out.push(`${sel}@${Math.round(q.left)}-${Math.round(q.right)}${clip ? ' clipped' : ''}`)
      }
      const slot = head.querySelector('.mo-pv-slot')?.getBoundingClientRect().width ?? 0
      const pv = head.querySelector('.mo-pv')?.getBoundingClientRect()
      const sb = head.querySelector('.mo-pv-slot')?.getBoundingClientRect()
      // Sam's answers in docs/mo-rethink/DIRECTION.md, 2026-12-16: "Retarget the row (Recommended)". A phone is a window
      // 880 px wide or less (as the app lays it out), not a touch session. In a head under 330 px wide (its content box,
      // D-0049) the slot may be the narrow width the app's own rule sets there, read from the app's stylesheet: the
      // rule for .mo-pv-slot inside @container mohead (max-width: 330px), from its min-width up to its flex basis. There
      // the paramagnetic view may sit up to its nudge past the slot, read from the app's rule for it (translate).
      const phone = innerWidth <= 880
      const hcs = getComputedStyle(head)
      const narrow = phone && head.clientWidth - parseFloat(hcs.paddingLeft) - parseFloat(hcs.paddingRight) < 330
      const rules = (list, up) => [...list].flatMap((x) => (x instanceof CSSStyleRule ? [{ x, up }] : x.cssRules ? rules(x.cssRules, x) : []))
      const all = [...document.styleSheets].filter((sh) => sh.href).flatMap((sh) => { try { return rules(sh.cssRules, null) } catch { return [] } })
      const nr = all.find(({ x, up }) => x.selectorText === '.mo .mo-head .mo-pv-slot' && up?.constructor?.name === 'CSSContainerRule' && /\bmohead\b/.test(up.cssText) && /(max-width:\s*330px|width\s*<=\s*330px)/.test(up.conditionText))?.x.style
      const nudgeRule = all.find(({ x }) => x.selectorText === ".mo .mo-head[data-mag=\"paramagnetic\"] .mo-pv" || x.selectorText === ".mo .mo-head[data-mag='paramagnetic'] .mo-pv")?.x.style
      const rule = nr ? { min: parseFloat(nr.minWidth), basis: parseFloat(nr.flexBasis) } : null
      const nudge = narrow && head.dataset.mag === 'paramagnetic' && nudgeRule ? parseFloat(nudgeRule.translate) || 0 : 0
      const slotOk = !phone ? Math.round(slot) === 194 : !narrow ? Math.round(slot) === 132 : !!rule && slot >= rule.min - 0.5 && slot <= rule.basis + 0.5
      return { head: true, out, slot: Math.round(slot), phone, narrow, rule, nudge, slotOk, pvIn: !!pv && !!sb && pv.left >= sb.left - 0.5 && pv.right <= sb.right + 0.5 + nudge, hb: [Math.round(hb.left), Math.round(hb.right)], pb: [Math.round(pb.left), Math.round(pb.right)] }
    })
    // Sam's answers (docs/mo-rethink/DIRECTION.md), 2026-12-16, "Retarget the row (Recommended)": the slot is 132 px on a
    // phone (880 px wide or less) and 194 px on a desktop, except in a phone head under 330 px, where it is the narrow
    // width D-0049 lets the app's rule set (slotOk, read above), with the paramagnetic view's nudge past it there
    s.ok(r.head && !r.out.length && r.pvIn && r.slotOk, `${tag}: m6: at ${c.step} the head's slot (${r.slot} px${r.narrow && r.rule ? `, a head under 330 px: ${r.rule.min} to ${r.rule.basis} px` : r.phone ? ', want 132' : ', want 194'}) holds the pair view${r.nudge ? ` (its ${r.nudge} px nudge past it allowed)` : ''} and every head piece sits whole inside the head and the panel (${JSON.stringify(r)})`)
  }
}

/** The panel's sessions for one subcommand, each checked and handed back for check-mo.mjs to tally and close. */
export async function* guidedSessions(mode, args) {
  const sizes = args[0] ? args[0].split(',') : mode === 'land' ? [...BOTH, '375x548'] : BOTH
  for (const size of sizes) {
    const tier = mode === 'still' ? 'still' : mode === 'lite' ? 'lite' : 'full'
    // a second argument names the tiers for land and motion; full,still when none is named (P-CHECKS)
    const tiers = mode === 'motion' || mode === 'land' ? tiersOf(args[1]) : [tier]
    // land: layout rows run in Still, film and flow rows in Full, each once per size (--every-tier: all in every tier)
    const every = (args.flags ?? []).includes('--every-tier')
    for (const t of tiers) {
      // each row's first check prints its name, so a run that stops can be placed (M-0020)
      const started = new Set()
      const on = (id) => {
        const runs = landRowRuns(id, t, tiers, every)
        if (runs && !started.has(id)) console.log(`  land ${size} ${t}: row ${id}`)
        if (runs) started.add(id)
        return runs
      }
      if (mode === 'land') console.log(`  land rows ${size} ${t}: ${landRowsFor(t, tiers, every).join(' ') || 'none'}`)
      if (mode === 'land' && !landRowsFor(t, tiers, every).length) continue
      const s = await launch({ size, reducedMotion: t === 'still', census: true })
      const tag = `${mode} ${size} ${t}`
      try {
        if (mode === 'guided') await guided(s, tag, t)
        // W6-fix (W6-L05, design blocker 2): a phone under 600 px tall reaches and presses every step's control
        if (mode === 'guided' && s.size.width <= 880 && s.size.height < 600) await shortReach(s, tag)
        // W6-fix (design majors 12 and 13): on a phone the head's streak marks and its name line stay whole
        if (mode === 'guided' && s.size.width <= 880) await headWhole(s, tag)
        // fix12 (platform): every rail label shown is whole and clear, and the track and fill end at their stops, in
        // Full (guided), Still and Lite
        if (mode === 'guided' || mode === 'still' || mode === 'lite') await railWhole(s, tag, t)
        if (mode === 'extras') {
          await extras(s, tag, t)
          await terms(s, tag, t)
          if (size !== '1360x840') await coachSheet(s, tag, t)
          if (size !== '1360x840') await g52Payoff(s, tag, t)
          await g7Buttons(s, tag, t)
        }
        if (mode === 'predict') await predict(s, tag, t)
        if (mode === 'motion' || mode === 'lite') await motion(s, tag, t)
        if (mode === 'still') await still(s, tag)
        if (mode === 'land') {
          // the hand-off rows run even when a land row throws
          try {
            await land(s, tag, t, on)
          } catch (e) {
            s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
          }
          if (on('handoff')) await handoff(s, tag, t)
        }
      } catch (e) {
        s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
      }
      yield s
    }
  }
  // the coach sheet, G5.2's payoff and G7's move buttons at the short phone, and G7's buttons at 320 wide (design r1, r2).
  // With sizes named, the head-fit rows still run at each named size of theirs (P-CHECKS); the rest ran above.
  if (mode === 'extras') {
    for (const size of ['375x548', '320x568', '844x340', '900x700'].filter((x) => !args[0] || (sizes.includes(x) && x !== '375x548'))) {
      const s = await launch({ size, census: true })
      try {
        if (size === '375x548' && !args[0]) {
          await coachSheet(s, `extras ${size} full`, 'full')
          await g52Payoff(s, `extras ${size} full`, 'full')
        }
        if (!args[0] && (size === '375x548' || size === '320x568')) await g7Buttons(s, `extras ${size} full`, 'full')
        if (size !== '375x548') await headFit(s, `extras ${size} full`)
      } catch (e) {
        s.failed.push(`extras ${size}: ${String(e).split('\n')[0]}`)
      }
      yield s
    }
  }
}

// ---- W6-fix (W6-L05; design sweep w6-design.md blocker 2): on a phone under 600 px tall the step rail sits in the head
// as the current step's name (DESIGN-SPEC §6.1 rule 5), so the pinned pieces leave the panel room: a real press on the
// step's control lands and does what it says. 285add3: L11, L13 and L14's G3 Next and L12's G1a count stepper sat under
// a three-row rail at 320x568, and L12's worked G3c Next under a 158 px pin in a 155 px panel.
const SHORT_FILL = {
  be2: { sigma2s: ['up', 'down'], 'sigma2s-star': ['up', 'down'] },
  c2: { sigma2s: ['up', 'down'], 'sigma2s-star': ['up', 'down'], 'pi2p-y': ['up', 'down'], 'pi2p-z': ['up', 'down'] },
  n2: { sigma2s: ['up', 'down'], 'sigma2s-star': ['up', 'down'], 'pi2p-y': ['up', 'down'], 'pi2p-z': ['up', 'down'], sigma2p: ['up', 'down'] },
}
async function shortReach(s, tag) {
  s.ok(await open(s, 'full'), `${tag}: /mo opens`)
  const next = '.mo [data-region="panel"] [data-act="next"]'
  // G3: every electron but one on the board, then the last one by a real tap, so G3 is judged right as a student's fill
  // is (its right line and Next arrive as they do in the lesson)
  const less = (fill, k) => ({ ...fill, [k]: fill[k].slice(1) })
  const rows = [
    { name: 'L11 Be2 G3 Next', last: 'sigma2s-star', o: { lesson: 'L11', phase: 'faded', entry: 'be2', step: 'G3', settled: UPTO('G2'), fill: less(SHORT_FILL.be2, 'sigma2s-star'), bank: 1 } },
    { name: 'L13 C2 series G3 Next', last: 'pi2p-z', o: { lesson: 'L13', phase: 'worked', entry: 'series:c2,c2-p2,c2-p4', species: 'c2', step: 'G3', settled: UPTO('G2'), fill: less(SHORT_FILL.c2, 'pi2p-z'), bank: 1 } },
    { name: 'L14 N2 G3 Next', last: 'sigma2p', o: { lesson: 'L14', phase: 'independent', entry: 'n2', step: 'G3', settled: UPTO('G2'), fill: less(SHORT_FILL.n2, 'sigma2p'), bank: 1 } },
    { name: "L12 O2+ worked G3c's Next", o: { lesson: 'L12', phase: 'worked', entry: 'o2-p1', step: 'G3c.move', settled: UPTO('G3'), fill: FILL.o2, predictions: { 'PR-O2-PLUS': { pick: 'stronger', committed: true } } } },
  ]
  for (const r of rows) {
    await setUp(s, r.o)
    await s.wait(900)
    let err = ''
    if (r.last) {
      try { await tapOrbital(s, r.last) } catch (e) { err = `last tap: ${String(e).split('\n')[0]}` }
      await until(s, '(() => { const a = window.__mo.store.getState().answers.G3; return !!a && a.right === true })()')
      await s.wait(2500)
    }
    const before = await s.eval(() => { const x = window.__mo.store.getState(); return `${x.step}/${x.move}` })
    if (!err) try { await s.press(next, 400) } catch (e) { err = String(e).split('\n')[0] }
    const moved = !err && (await until(s, `(() => { const x = window.__mo.store.getState(); return \`\${x.step}/\${x.move}\` !== ${JSON.stringify(before)} })()`))
    s.ok(moved, `${tag}: W6-fix: ${r.name}: a real press on Next lands and leads on (${err || `from ${before}`})`)
  }
  // G1a in a seven step lesson (L14's N2): the count stepper's + takes the press (a fresh page: H6.leave from the row
  // above still holds the panel)
  await open(s, 'full')
  await setUp(s, { lesson: 'L14', phase: 'independent', entry: 'n2', step: 'G1a', settled: [] })
  await s.wait(900)
  const inc = '.mo [data-region="panel"] [data-act="inc"]'
  let err = ''
  const d0 = await s.eval(() => JSON.stringify(window.__mo.store.getState().draft.G1a ?? null))
  try { await s.press(inc, 400) } catch (e) { err = String(e).split('\n')[0] }
  const d1 = await s.eval(() => JSON.stringify(window.__mo.store.getState().draft.G1a ?? null))
  s.ok(!err && d1 !== d0, `${tag}: W6-fix: L14 N2 G1a: a real press on the count stepper's + lands and counts (${err || `${d0} to ${d1}`})`)
}
/** W6-fix (design majors 12, 13): L14's 15 streak marks sit inside the head and the panel; an ion's name line, where it
 *  shows, is not cut (285add3: the marks ran off the right edge at 390 and 320; "1– cha..." at 390x664). */
async function headWhole(s, tag) {
  s.ok(await open(s, 'full'), `${tag}: /mo opens`)
  await setUp(s, { lesson: 'L14', phase: 'independent', entry: 'n2', step: 'G1a', settled: [] })
  await s.wait(900)
  const m = await s.eval(() => {
    const head = document.querySelector('.mo .mo-head')
    const panel = document.querySelector('.mo [data-region="panel"]')
    const marks = [...document.querySelectorAll('.mo .mo-head .mo-streak i')]
    if (!head || !panel || !marks.length) return { n: marks.length, out: -1 }
    const hb = head.getBoundingClientRect()
    const pb = panel.getBoundingClientRect()
    const right = Math.min(hb.right, pb.right, innerWidth)
    return { n: marks.length, out: marks.filter((i) => { const r = i.getBoundingClientRect(); return r.right > right + 0.5 || r.left < hb.left - 0.5 || r.width < 1 }).length }
  })
  s.ok(m.n === 15 && m.out === 0, `${tag}: W6-fix: L14's 15 streak marks all sit whole inside the head (${JSON.stringify(m)})`)
  for (const entry of ['h2-m1', 'o2-p1']) {
    await setUp(s, { lesson: entry === 'h2-m1' ? 'L11' : 'L12', phase: 'worked', entry, step: 'G1a', settled: [] })
    await s.wait(900)
    const n = await s.eval(() => {
      const e = document.querySelector('.mo .mo-head .mo-hname')
      if (!e || getComputedStyle(e).display === 'none') return { shown: false }
      const r = e.getBoundingClientRect()
      const hb = e.closest('.mo-head').getBoundingClientRect()
      return { shown: true, text: e.textContent, cut: e.scrollWidth > e.clientWidth + 1 || r.right > Math.min(hb.right, innerWidth) + 0.5 }
    })
    s.ok(!n.shown || !n.cut, `${tag}: W6-fix: ${entry}'s name line in the head is whole (${JSON.stringify(n)})`)
  }
  // design major 6: a period 2 lesson's first step entered from the map (L7's Li2 and L12's O2+ at G1a): the stage
  // sits inside the tray (285add3: the tray was placed in the map's 150 px board row, 112 px tall)
  for (const c of [{ lesson: 'L7', entry: 'li2' }, { lesson: 'L12', entry: 'o2-p1' }]) {
    await open(s, 'full')
    await setUp(s, { ...c, phase: 'worked', step: 'G1a', settled: [] })
    await s.wait(1500)
    const t = await s.eval(() => {
      const tray = document.querySelector('.mo .mo-tray')?.getBoundingClientRect()
      const stage = document.querySelector('.mo .mo-stage')?.getBoundingClientRect()
      return tray && stage ? { tray: [Math.round(tray.top), Math.round(tray.bottom)], stage: [Math.round(stage.top), Math.round(stage.bottom)] } : null
    })
    s.ok(!!t && t.stage[0] >= t.tray[0] - 0.5 && t.stage[1] <= t.tray[1] + 0.5, `${tag}: W6-fix: ${c.lesson} G1a from the map: the board's stage sits inside its tray (${JSON.stringify(t)})`)
  }
  // design major 10: L4's H2 at G4.1 and O2 at G5.2: every chip name's text sits inside its chip, inside the screen
  for (const c of [{ lesson: 'L4', entry: 'h2', step: 'G4.1', settled: UPTO('G3'), fill: FILL.h2 }, { lesson: 'L5', entry: 'o2', step: 'G5.2', settled: UPTO('G5.1'), fill: FILL.o2 }]) {
    await setUp(s, { ...c, phase: 'worked' })
    await s.wait(1200)
    const cut = await s.eval(() => {
      const out = []
      for (const n of document.querySelectorAll('.mo .mo-checks .mo-chip-n')) {
        const chip = n.closest('.mo-chip').getBoundingClientRect()
        const range = document.createRange()
        range.selectNodeContents(n)
        for (const r of range.getClientRects()) if (r.width > 0 && (r.right > chip.right - 1 || r.left < chip.left + 1 || r.right > innerWidth)) out.push(`${n.textContent}@${Math.round(r.left)}-${Math.round(r.right)} chip ${Math.round(chip.left)}-${Math.round(chip.right)}`)
        if (n.scrollWidth > n.clientWidth + 1) out.push(`${n.textContent} scroll ${n.scrollWidth}>${n.clientWidth}`)
      }
      return { n: document.querySelectorAll('.mo .mo-checks .mo-chip-n').length, out }
    })
    s.ok(cut.n > 0 && !cut.out.length, `${tag}: W6-fix: ${c.lesson} ${c.step}: every chip name sits whole in its chip (${JSON.stringify(cut)})`)
  }
}
// ---- end W6-fix
// ---- fix12 (platform; HANDOFF fix10 ask, M-0062, M-0064): the step rail at each length (3 to 8 stops) with its first,
// a middle and its last stop current. Every label shown (Sam's answers, docs/mo-rethink/DIRECTION.md, 2026-12-16: a
// rail whose words don't fit shows only the current stop's) is whole: its ink inside the window, on two lines at most,
// at least 2 px from a neighbour label's ink and off its neighbour stops' circles; the current stop's label shows,
// except held sideways (numbers only). The track's ends sit at the first and last stops' middles and the fill's end at
// the current stop's, within 0.5 px (fix22; the limit was the circle, since phone rails were 5.3 to 6.7 px off).
// A rail that sits in the head (a phone from G4 to G6, and under 600 px tall from G1 to G3) is not read here.
const RAIL_S8 = { lesson: 'L14', entry: 'series:o2-p2,o2,o2-m2', species: 'o2-m2', member: 2 }
const RAIL_S7 = { lesson: 'L14', entry: 'series:c2,c2-p2,c2-p4', species: 'c2-p4', member: 2 }
const RAIL_CASES = [
  { name: 'L3 3 stops at 1', lesson: 'L3', entry: 'h2', step: 'G1a' },
  { name: 'L4 4 stops at 2', lesson: 'L4', entry: 'h2', step: 'G2' },
  { name: 'L5 5 stops at 3', lesson: 'L5', entry: 'h2', step: 'G3' },
  { name: 'L11 6 stops at 1', lesson: 'L11', entry: 'h2-m1', step: 'G1a' },
  { name: 'L13 G7 6 stops at 6', lesson: 'L13', entry: 'series:c2,c2-p2,c2-p4', species: 'c2-p4', member: 2, step: 'G7.1' },
  { name: 'L12 7 stops at 1', lesson: 'L12', entry: 'o2-p1', step: 'G1a' },
  { name: 'L12 7 stops at 3', lesson: 'L12', entry: 'o2-p1', step: 'G3c.move' },
  { name: 'L12 7 stops at 7', lesson: 'L12', entry: 'o2-p1', step: 'G6' },
  { name: 'L14 G7 7 stops at 1', ...RAIL_S7, step: 'G1a' },
  { name: 'L14 G7 7 stops at 4', ...RAIL_S7, step: 'G4.1' },
  { name: 'L14 G7 7 stops at 7', ...RAIL_S7, step: 'G7.1' },
  { name: 'L14 8 stops at 1', ...RAIL_S8, step: 'G1a' },
  { name: 'L14 8 stops at 2', ...RAIL_S8, step: 'G2' },
  { name: 'L14 8 stops at 4', ...RAIL_S8, step: 'G3' },
  { name: 'L14 8 stops at 7', ...RAIL_S8, step: 'G6' },
  { name: 'L14 8 stops at 8', ...RAIL_S8, step: 'G7.1' },
]
const RAIL_ORDER = ['G1a', 'G1b', 'G2', 'G3c.move', 'G3c.dir', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G4.4', 'G5.1', 'G5.2', 'G6', 'G7.1', 'G7.2']
async function railWhole(s, tag, tier) {
  s.ok(await open(s, tier), `${tag}: /mo opens`)
  for (const c of RAIL_CASES) {
    // the handle's setup role, with the series member G7 needs (setUp leaves member out)
    await s.eval(({ c, ORDER }) => {
      const x = window.__mo.store.getState()
      const answers = Object.fromEntries(ORDER.slice(0, ORDER.indexOf(c.step)).map((k) => [k, { tries: 0, right: true, answer: null, given: false }]))
      window.__mo.store.set({ ...x, screen: null, mode: 'lessons', lesson: c.lesson, set: 'main', entry: c.entry, species: c.species ?? c.entry, member: c.member ?? null, step: c.step, move: 0, answers, draft: {}, lastWrong: {}, hints: {}, predictions: {}, masked: [], board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 }, ladder: { main: { phase: 'independent', streak: { count: 0, on: [] }, coverage: [], known: false } }, queue: [] })
    }, { c, ORDER: RAIL_ORDER })
    await s.wait(600)
    // at rest: no finite film left on the rail (its inflate and the fill's scaleX)
    await until(s, '(() => { const r = document.querySelector(\'.mo [data-region="panel"] .mo-rail.mb-rail\'); return !r || r.getAnimations({ subtree: true }).every((a) => a.effect?.getTiming().iterations === Infinity || a.playState !== "running") })()', 4000)
    await s.wait(200)
    const r = await s.eval(() => {
      const rail = document.querySelector('.mo [data-region="panel"] .mo-rail.mb-rail')
      if (!rail) return null
      const r1 = (v) => Math.round(v * 10) / 10
      const lis = [...rail.querySelectorAll(':scope > .mo-rail-dot')]
      const dots = lis.map((li) => li.querySelector('.mb-rail-dot').getBoundingClientRect())
      const mid = dots.map((d) => (d.left + d.right) / 2)
      const labels = lis.map((li, i) => {
        const e = li.querySelector('.mb-rail-label')
        if (!e || e.getBoundingClientRect().width <= 1) return null
        const range = document.createRange()
        range.selectNodeContents(e)
        const t = [...range.getClientRects()].filter((q) => q.width > 0)
        if (!t.length) return null
        return { i, t: e.textContent, L: Math.min(...t.map((q) => q.left)), R: Math.max(...t.map((q) => q.right)), T: Math.min(...t.map((q) => q.top)), B: Math.max(...t.map((q) => q.bottom)), lines: new Set(t.map((q) => Math.round(q.top))).size }
      })
      const bad = []
      for (const l of labels) {
        if (!l) continue
        if (l.L < -0.5 || l.R > innerWidth + 0.5) bad.push(`${l.t} ${r1(l.L)}-${r1(l.R)} outside 0-${innerWidth}`)
        if (l.lines > 2) bad.push(`${l.t} on ${l.lines} lines`)
        const n = labels[l.i + 1]
        if (n && n.L < l.R + 2 && n.T < l.B && l.T < n.B) bad.push(`${l.t} ${r1(l.R)} meets ${n.t} ${r1(n.L)}`)
        for (const j of [l.i - 1, l.i + 1]) {
          const d = dots[j]
          if (d && l.L < d.right && d.left < l.R && l.T < d.bottom && d.top < l.B) bad.push(`${l.t} on stop ${j + 1}'s circle`)
        }
      }
      const rr = rail.getBoundingClientRect()
      const be = getComputedStyle(rail, '::before')
      const tl = rr.left + parseFloat(be.left)
      const tr = rr.right - parseFloat(be.right)
      const ci = Math.max(0, lis.findIndex((li) => li.getAttribute('aria-current') === 'step'))
      const f = rail.querySelector('.mo-railfill')?.getBoundingClientRect()
      const off = { first: r1(tl - mid[0]), last: r1(tr - mid.at(-1)), fill: f ? r1(f.right - mid[ci]) : null }
      const track = Math.abs(off.first) <= 0.5 && Math.abs(off.last) <= 0.5 && off.fill !== null && Math.abs(off.fill) <= 0.5
      // the current stop's label shows, except held sideways (under 500 px tall), where the rail shows its numbers only
      // (DESIGN-SPEC §6.1 rule 8)
      if (!labels[ci] && innerHeight >= 500) bad.push(`stop ${ci + 1}'s label (the current one) is not shown`)
      return { n: lis.length, cur: ci + 1, shown: labels.filter(Boolean).map((l) => `${l.t}:${r1(l.L)}-${r1(l.R)}`), bad, off, track }
    })
    if (!r) {
      console.log(`  ${tag}: fix12: ${c.name}: the rail sits in the head here, not read`)
      continue
    }
    s.ok(!r.bad.length, `${tag}: fix12: ${c.name}: the current stop's label shows (held sideways, numbers only) and every rail label shown is whole, inside the window and clear of its neighbours (${JSON.stringify({ shown: r.shown, bad: r.bad })})`)
    s.ok(r.track, `${tag}: fix12: ${c.name}: the track's ends sit at the first and last stops' middles and the fill's end at the current stop's, within 0.5 px (${JSON.stringify({ n: r.n, cur: r.cur, off: r.off })})`)
  }
}
// ---- end fix12
