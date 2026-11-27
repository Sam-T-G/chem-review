// Real-input paths through the Lewis module, shared by scripts/snap-dom.mjs and scripts/evidence.mjs.
// Each path calls `at(name)` when a screen is at rest, so the caller can snapshot or screenshot it.
// The page's debug handle (`window.__mb`) is only read here, for the step a screen is on and where the
// atoms are drawn; every action is a real press, drag or key through scripts/lib/browser.mjs.

const VALENCE = { H: 1, C: 4, O: 6 }
const BOARD = '.mb-canvas-wrap'

/** Opens a route of the module and waits for its handle and its entrance. */
export async function open(b, path) {
  await b.goto(path)
  await b.page.waitForFunction(() => !!window.__mb, null, { timeout: 15000 })
  await b.wait(900)
}

const state = (b) => b.eval(() => { const s = window.__mb.store.getState(); return { step: s.step, mode: s.mode, problem: s.problem, atoms: s.s.atoms, bonds: s.s.bonds, view: s.view } })
const problemId = (b) => b.eval(() => window.__mb.store.problemOf().id)
const points = (b) => b.eval(() => window.__mb.scene.debugPoints())
const atomPoint = async (b, id) => { const a = (await points(b)).atoms.find((x) => x.id === id); return { x: a.x, y: a.y } }

/** Waits until the step is `step` (when given), the atoms have stopped moving and the 3D lift has finished or not started. */
async function rest(b, step = null) {
  if (step) await b.page.waitForFunction((step) => window.__mb.store.getState().step === step, step, { timeout: 8000 })
  let before = (await points(b)).atoms
  for (let i = 0; i < 60; i++) {
    await b.wait(200)
    const now = await points(b)
    const still = now.atoms.length === before.length && now.atoms.every((a, k) => Math.hypot(a.x - before[k].x, a.y - before[k].y) < 0.3)
    if (still && (now.lift < 0.001 || now.lift > 0.999)) return
    before = now.atoms
  }
}

/** The middle of the board, where the first atom goes, and points on an oval around it for the rest. */
async function ring(b, n) {
  const on = (await points(b)).board.px
  const cx = on.x + on.w / 2
  const cy = on.y + on.h * 0.52
  const rx = Math.min(on.w * 0.36, 220)
  const ry = Math.min(on.h * 0.38, 150)
  return { mid: { x: cx, y: cy }, spots: Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2 + 0.5; return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) } }) }
}

/** Steps 1 to 5 of a guided problem: count, place, bond, check, both geometries. `at` is called as each step opens. */
async function toPolar(b, p, at, { wrongCount = false, middleTerm = false } = {}) {
  await rest(b, 'count')
  await at(`${p.slug}-count`)
  if (wrongCount) {
    // one short on the middle atom: the coach card opens and names the idea
    for (let k = 0; k < VALENCE[p.center] - 1; k++) await b.press(`[data-key="inc-${p.center}"]`)
    for (const [el] of p.formula) if (el !== p.center) for (let k = 0; k < VALENCE[el]; k++) await b.press(`[data-key="inc-${el}"]`)
    await b.press('[data-key="count-check"]')
    await b.page.waitForSelector('.mb-coach', { timeout: 4000 })
    await b.wait(600)
    await at(`${p.slug}-count-wrong`)
    await b.press(`[data-key="inc-${p.center}"]`)
  } else for (const [el] of p.formula) for (let k = 0; k < VALENCE[el]; k++) await b.press(`[data-key="inc-${el}"]`)
  await b.press('[data-key="count-check"]')
  await b.typeInto('#mb-total', String(p.total))
  await b.press('[data-key="total-check"]')
  await b.press('[data-key="next"]')

  await rest(b, 'place')
  await b.wait(600)
  await at(`${p.slug}-place`)
  await b.press(`[data-key="mid-${p.center}"]`)
  const outer = p.formula.flatMap(([el, n]) => new Array(el === p.center ? n - 1 : n).fill(el))
  const { mid, spots } = await ring(b, outer.length)
  await b.drag(await b.centerOf(`[data-tray="${p.center}"]`), mid, `[data-tray="${p.center}"]`)
  for (let k = 0; k < outer.length; k++) await b.drag(await b.centerOf(`[data-tray="${outer[k]}"]`), spots[k], `[data-tray="${outer[k]}"]`)
  await b.press('[data-key="next"]')

  await rest(b, 'bond')
  await at(`${p.slug}-bond`)
  if (middleTerm) {
    // the card of "outer atoms" (term middle) has a flat Lewis drawing for its picture (lewisFigure)
    await b.press('.mb-panel .mb-term[data-term="middle"]')
    await b.page.waitForFunction(() => { const c = document.querySelector('.mb-termcard'); return !!c && !c.hidden && c.getAnimations().every((a) => a.playState === 'finished') }, null, { timeout: 5000 })
    await b.wait(300)
    await at(`${p.slug}-bond-term-middle`)
    if (b.touch) await b.press('.mb-termcard [data-term-close]')
    else await b.key('Escape')
    await b.page.waitForFunction(() => window.__mb.term() === null, null, { timeout: 4000 })
    await b.wait(300)
  }
  const centerId = (await state(b)).atoms.find((a) => a.el === p.center).id
  for (let guard = 0; guard < 10; guard++) {
    const st = await state(b)
    const bonded = new Set(st.bonds.flatMap((x) => [x.a, x.b]))
    const loose = st.atoms.find((a) => a.id !== centerId && !bonded.has(a.id))
    if (!loose) break
    await b.drag(await atomPoint(b, loose.id), await atomPoint(b, centerId), BOARD)
  }
  await b.press('[data-key="next"]')

  await rest(b, 'check')
  await at(`${p.slug}-check`)
  const box = await b.page.locator(BOARD).boundingBox()
  const empty = { x: box.x + 30, y: box.y + box.height * 0.5 }
  const electron = async (atomId, key) => { await b.tapAt(await atomPoint(b, atomId), BOARD); await b.press(`[data-key="${key}"]`); await b.tapAt(empty, BOARD) }
  for (let guard = 0; guard < 24; guard++) {
    const m = await b.eval(() => window.__mb.nextMove())
    if (!m) break
    if (m.kind === 'add') await electron(m.atomId, 'e-plus')
    else if (m.kind === 'remove') await electron(m.atomId, 'e-minus')
    else throw new Error(`${p.slug}: the path does not make a ${m.kind} move`)
  }
  await b.press('[data-key="next"]')

  await rest(b, 'shape')
  await at(`${p.slug}-shape`)
  await b.press(`[data-key="grp-${p.groups}"]`)
  await b.press(`[data-key="geo-${p.geometry}"]`)
  await b.press(`[data-key="shp-${p.shape}"]`)
  await b.wait(b.touch ? 2400 : 2100)
  await rest(b, 'shape')
  await b.press('[data-key="next"]')
  await rest(b, 'polar')
}

export const METHANE = { slug: 'methane', i: 0, formula: [['C', 1], ['H', 4]], center: 'C', total: 8, groups: 4, geometry: 'tetrahedral', shape: 'tetrahedral', sigma: 4, hybrid: 'sp3' }
export const WATER = { slug: 'water', i: 2, formula: [['H', 2], ['O', 1]], center: 'O', total: 8, groups: 4, geometry: 'tetrahedral', shape: 'bent' }

/** Methane from the count step to the end of step 7, a screen per step. Options add the wrong count and the "middle atom" card. */
export async function methane(b, at, opts = {}) {
  await open(b, '/lewis')
  const id = await problemId(b)
  if (id !== 'CH4') throw new Error(`/lewis opened on ${id}, not CH4: the path expects a fresh browser with nothing saved`)
  await toPolar(b, METHANE, at, opts)
  await b.wait(500)
  await at('methane-polar')
  await b.press('[data-key="pol-H-nonpolar"]')
  await b.press('[data-key="net-nonpolar"]')
  await b.wait(500)
  await b.press('[data-key="next"]')
  await rest(b, 'orbitals')
  await at('methane-orbitals')
  for (let k = 0; k < METHANE.sigma; k++) await b.press('[data-key="inc-sigma"]')
  await b.press('[data-key="bonds-check"]')
  await b.press(`[data-key="hyb-${METHANE.hybrid}"]`)
  await b.wait(800)
  await at('methane-done')
}

/** Water to step 6, then the card of the first highlighted word in the panel. */
export async function waterPolarTerm(b, at) {
  await open(b, '/lewis')
  await b.press('[data-key="picker"]')
  await b.press(`[data-key="pick-${WATER.i}"]`)
  const id = await problemId(b)
  if (id !== 'H2O') throw new Error(`pick-${WATER.i} opened ${id}, not H2O`)
  await toPolar(b, WATER, async () => {})
  await b.wait(500)
  await b.press('.mb-panel .mb-term')
  await b.page.waitForFunction(() => { const c = document.querySelector('.mb-termcard'); return !!c && !c.hidden && c.getAnimations().every((a) => a.playState === 'finished') }, null, { timeout: 5000 })
  await b.wait(300)
  await at('water-polar-term')
}

/** Drags an atom from the tray. Where the tray scrolls, a finger first goes 24 px straight up: where the free-build tray is wider than
 *  the screen (390 x 664 and narrower) it scrolls sideways (the chips are touch-action: pan-x), so a drag that starts
 *  more sideways than up scrolls the tray and the browser cancels the drag, for a student too. */
export async function fromTray(b, el, to) {
  // a chip that is still growing in takes no taps: wait until a press at its middle lands in it
  const from = await b.aim(`[data-tray="${el}"]`)
  // only where the tray scrolls: elsewhere the straight drag keeps the snapshots taken before this change (M-0027)
  const scrolls = b.touch && (await b.eval(() => { const t = document.querySelector('.mb-tray'); return !!t && t.scrollWidth > t.clientWidth + 1 }))
  await b.drag(from, to, `[data-tray="${el}"]`, { via: scrolls ? [{ x: from.x, y: from.y - 24 }] : [] })
}

/** Free build with oxygen, a hydrogen bonded to it and a hydrogen on its own. */
export async function freeThree(b, at) {
  await open(b, '/lewis')
  await b.press('[data-key="mode-free"]')
  // the points the path has always used, from the canvas's box, where they fall on the board; on a short phone
  // (390 x 664, 320 x 568) they fall outside the part of the board that takes atoms, so points inside it are used
  const box = await b.page.locator(BOARD).boundingBox()
  const on = (await points(b)).board.px
  const inside = (p) => p.x > on.x && p.x < on.x + on.w && p.y > on.y && p.y < on.y + on.h
  const pick = (p, alt) => (inside(p) ? p : alt)
  const mid = pick({ x: box.x + box.width / 2, y: box.y + box.height * 0.52 }, { x: on.x + on.w / 2, y: on.y + on.h * 0.52 })
  await fromTray(b, 'O', mid)
  if (!(await state(b)).atoms.length) throw new Error('free build: the oxygen dragged from the tray did not land on the board')
  const o = (await state(b)).atoms[0].id
  await fromTray(b, 'H', await atomPoint(b, o))
  await fromTray(b, 'H', pick({ x: mid.x + (b.touch ? 90 : 190), y: mid.y - 20 }, { x: on.x + on.w * 0.88, y: on.y + on.h * 0.3 }))
  const st = await state(b)
  if (st.atoms.length !== 3) throw new Error(`free build has ${st.atoms.length} atoms after three drags, not 3`)
  await rest(b)
  await at('free-three')
}

/** The shapes quiz's first question. */
export async function shapesFirst(b, at) {
  await open(b, '/shapes')
  await b.press('[data-key="sq-phase-quiz"]')
  await b.wait(900)
  await at('shapes-quiz-first')
}

/** The first exercise, as /exercises opens it. */
export async function exerciseFirst(b, at) {
  await open(b, '/exercises')
  await at('exercise-first')
}
