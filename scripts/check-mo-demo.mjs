// The MO demo pass (plan final/OVERNIGHT.md S6): a scripted playthrough of every lesson, L0 to L14, from the lesson
// map, the way a student plays it: real presses, drags and keys only, each after a hit test (D-0013). It proves there is
// no dead end before Sam sees the demo.
//   node scripts/lib/browser.mjs --locked node scripts/check-mo-demo.mjs [sizes] [tiers] [--from L5] [--to L7]
// Defaults: 1360x840 and 390x664 in Full, plus 1360x840 in Still. MB_URL names the served build; MO_DEMO_OUT the folder
// for the screenshots and the action log (default: the system temp folder, mo-demo/).
//
// The run opens /mo with empty saved progress and starts each lesson with the map's Start (the Up next row). The page
// is read through `window.__mo` only (the store's state, the cue, the shot stamp), never written. The right answer of
// each open question comes from the module's own judges (src/modules/mo/actions.ts `judge`, `judgeFound`), loaded at
// run time through Vite's module loader: each candidate answer is judged and the right one is entered by real input.
// On every screen: the cue's target is visible and hit-testable, nothing stays 20 s with no progress (a dead end: the
// lesson, step, screen and a screenshot are recorded and that lesson stops), and no page error. After each finished
// lesson: no Finished row shows a Start at any H9 map beat (MF1, every 40 ms) and the saved progress grows. After L14:
// H10 plays and the module-finished state shows. In L0 (foundations), L3 (guided), L7 and L10 the first answer is wrong
// once: the coach card shows and the lesson still finishes.
// M-RIGHT: `--audit` also records what shows after every right answer (scripts/lib/mo-right.mjs: the right line drawn
// and in view, how long it stays, the shot, the sparks, when the control that leads on takes a press) into
// <out>/<size>-<tier>/right.jsonl, one moment per line, for the audit table (scratch M-RIGHT/audit.md).
// `--from Ln` seeds the saved progress with L0 to Ln-1 (a development shortcut through the shell's storage, as the map
// checks seed it); the demo pass itself runs with no flag.
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { createServer } from 'vite'

import { baseUrl, launch, PressError, sizeOf } from './lib/browser.mjs'
import { take as takeRight, watchRight } from './lib/mo-right.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = process.env.MO_DEMO_OUT ?? join(tmpdir(), 'mo-demo')
const KEY = 'chem-review:progress:mo'
const LESSONS = Array.from({ length: 15 }, (_, i) => `L${i}`)
const STUCK_MS = 20000
const LESSON_MS = 20 * 60 * 1000
/** A lesson that has opened this many entries (species, items, series) with its gate still open does not finish. */
const MAX_ENTRIES = 40
/** The lessons that take one wrong first answer, one per kind. */
// L12 and L14: one wrong G3c move (DEMO-FIX review), then the way back by the cue (Undo) and the right move
const WRONG_IN = { L0: 'foundations', L3: 'guided', L7: 'L7', L10: 'L10', L12: 'G3c', L14: 'G3c' }

// ---- arguments
const argv = process.argv.slice(2)
const flag = (name) => {
  const i = argv.indexOf(name)
  if (i < 0) return null
  const v = argv[i + 1]
  argv.splice(i, 2)
  return v
}
// M-RIGHT
const AUDIT = argv.includes('--audit')
if (AUDIT) argv.splice(argv.indexOf('--audit'), 1)
const FROM = flag('--from') ?? 'L0'
const TO = flag('--to') ?? 'L14'
// read only when this file runs as the script (check-mo.mjs right imports the players with its own arguments)
const runsOf = () => {
  const sizes = argv[0] ? argv[0].split(',').map((x) => sizeOf(x).name) : null
  const tiers = argv[1] ? argv[1].split(',') : null
  if (!sizes && !tiers) return [['1360x840', 'full'], ['390x664', 'full'], ['1360x840', 'still']]
  return (sizes ?? ['1360x840', '390x664']).flatMap((sz) => (tiers ?? ['full']).map((t) => [sz, t]))
}

// ---- the answer key: the module's own judges, loaded through Vite (never bundled into this script)
export async function loadEngine() {
  const v = await createServer({
    root: ROOT,
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
    resolve: { alias: { '@': join(ROOT, 'src') } },
  })
  const A = await v.ssrLoadModule('/src/modules/mo/actions.ts')
  const M = await v.ssrLoadModule('/src/chem/mo.ts')
  const F = await v.ssrLoadModule('/src/modules/mo/flow.ts')
  return { A, M, F, close: () => v.close() }
}

// ---- page reads (read only)
export const look = (s) =>
  s.eval(() => {
    const m = window.__mo
    const st = m?.store.getState() ?? null
    const sh = m?.shot() ?? null
    return {
      view: document.querySelector('.mo')?.dataset.moView ?? null,
      st: st && JSON.parse(JSON.stringify(st)),
      cue: m?.cue() ?? null,
      shot: sh && { name: sh.name, done: !!sh.done },
      busy: !!m?.motion.busy,
      done: !!document.querySelector('.mo .mo-donemain'),
      coach: !!document.querySelector('.mo .mo-coach, .mo .mo-fcard'),
    }
  })
/** Everything a student's move can change. The same key for 20 s is a dead end. */
const keyOf = (st) => JSON.stringify(st && [st.mode, st.lesson, st.set, st.entry, st.member, st.screen, st.step, st.move, st.answers, st.draft, st.predictions, st.board, st.atom, st.ladder, st.queue, st.solved, st.hints, st.refresher])
const saved = (s) => s.eval((k) => { try { return JSON.parse(localStorage.getItem(k) ?? '[]') } catch { return [] } }, KEY)

/** Waits until no shot is playing and the motion layer is quiet (or `max` ms). */
export async function settle(s, max = 7000) {
  const t0 = Date.now()
  while (Date.now() - t0 < max) {
    // M-RIGHT: a right answer's moment (line, read pause) holds the control that leads on: `data-mo-right` on the root
    const quiet = await s.eval(() => { const m = window.__mo; const sh = m?.shot(); return !m || ((!sh || sh.done) && !m.motion.busy && document.querySelector('.mo')?.dataset.moRight === undefined) })
    if (quiet) return
    await s.wait(80)
  }
}

/** The cue's target: some element it names (or a control inside it) is visible and a press at its middle lands in it.
 *  A piece still arriving gets up to 3 s, as `aim` gives a press. */
async function cueTarget(s) {
  let r = null
  for (let i = 0; i < 12; i++) {
    r = await s.eval(() => {
      const name = window.__mo?.cue()
      if (!name) return { name: null, ok: true }
      const groups = { choices: 'choice', levels: 'level', slots: 'slot', axes: 'axis', ps: 'p', atomboxes: 'atombox', labels: 'label', cards: 'card', boxes: 'box' }
      const sel = groups[name] ? `.mo [data-cue^="${groups[name]}:"]` : `.mo [data-cue="${name}"]`
      const shown = (e) => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' }
      const els = [...document.querySelectorAll(sel)].filter(shown)
      if (!els.length) return { name, ok: false, why: `no visible element for ${sel}` }
      const nm = (e) => (e ? `${e.tagName.toLowerCase()}${[...e.classList].map((c) => `.${c}`).join('')}` : 'nothing')
      let last = 'nothing'
      for (const el of els) {
        let b = el.getBoundingClientRect()
        if (b.bottom > innerHeight || b.top < 0) { el.scrollIntoView({ block: 'nearest' }); b = el.getBoundingClientRect() }
        const slot = name.startsWith('slot:') ? name.slice(5) : null
        const parts = [el, ...el.querySelectorAll('button, input, [data-act], [data-fact]')].filter(shown)
        for (const p of parts) {
          const q = p.getBoundingClientRect()
          // a group of overlapping pictures (F0-3i's p orbitals) shares a middle: a quarter point is the picture's own
          for (const [fx, fy] of [[0.5, 0.5], [0.8, 0.5], [0.5, 0.2]]) {
            const hit = document.elementFromPoint(q.left + q.width * fx, q.top + q.height * fy)
            // a level or an orbital is drawn under the board's own hit layer: a press there is the board's (diagram/board.ts)
            // F0-3i's three p orbitals: a press anywhere on the stage is judged by its angle (foundations/l0.ts pAt)
            const onBoard = (/^(slot|level)/.test(name) && !!hit?.closest('.mo [data-region="board"]')) || (name === 'ps' && !!hit?.closest('.mo .mo-fps'))
            if (hit && (el.contains(hit) || onBoard || (slot && hit.closest(`.mo-hit[data-slot="${slot}"]`)))) return { name, ok: true }
            last = nm(hit)
          }
        }
      }
      return { name, ok: false, why: `a press on ${sel} lands on ${last}` }
    })
    if (r.ok) return r
    await s.wait(250)
  }
  return r
}

const exists = (s, sel) => s.eval((sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled }, sel)
const values = (s, sel, attr) => s.eval(({ sel, attr }) => [...document.querySelectorAll(sel)].filter((e) => !e.disabled && e.getBoundingClientRect().width > 0).map((e) => e.getAttribute(attr)), { sel, attr })
const stepperValue = (s, id) =>
  s.eval((id) => {
    const t = document.querySelector(`.mo [data-cue="stepper:${id}"] .mo-stepper-v, .mo [data-cue="stepper:${id}"] .mo-fnum`)?.textContent?.trim() ?? null
    if (t === null || t === '?' || t === '') return null
    const m = /^(\d*)(½)?$/.exec(t)
    return m ? Number(m[1] || 0) + (m[2] ? 0.5 : 0) : Number(t)
  }, id)

// ---------------------------------------------------------------------------------------------------------------------
// one run: a size and a tier

export class Run {
  constructor(s, E, tag, dir) {
    Object.assign(this, { s, E, tag, dir })
    this.findings = []
    this.cueMisses = new Map()
    this.finished = []
    this.coachSeen = {}
    this.log = join(dir, 'actions.log')
    writeFileSync(this.log, '')
  }
  note(line) { appendFileSync(this.log, `${new Date().toISOString().slice(11, 23)} ${line}\n`) }
  // M-RIGHT: the right moments the page finished since the last call, one JSON line each
  async pullRight() {
    if (!this.audit) return []
    const got = await takeRight(this.s).catch(() => [])
    for (const ev of got) appendFileSync(join(this.dir, 'right.jsonl'), `${JSON.stringify({ run: this.tag, ...ev })}\n`)
    return got
  }
  async shot(name) {
    const p = join(this.dir, `${name}.png`)
    await this.s.page.screenshot({ path: p }).catch(() => undefined)
    return p
  }
  /** A press after the hit test; the log names it. */
  async press(sel, after = 260) {
    this.note(`press ${sel}`)
    // a control that is not drawn fails fast (the library's aim waits up to 6 s a try on a hidden element)
    const shown = await this.s.page.waitForFunction((sel) => [...document.querySelectorAll(sel)].some((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' }), sel, { timeout: 2500 }).then(() => true, () => false)
    if (!shown) throw new PressError(`${sel} is not on screen`)
    await this.s.press(sel, { after })
    return true
  }
}

// ---- the judges as an answer key
const ask = (step) => ({ step })
function pickRight(E, st, a, kind, list, wrong = false) {
  for (const v of list) {
    const ans = kind === 'choice' ? { kind, value: String(v) } : kind === 'number' ? { kind, value: v } : v
    const r = 'step' in a ? E.A.judge(st, a, ans) : (E.A.judgeFound(st, a, ans) ?? E.A.judge(st, a, ans))
    if (r && r.right !== wrong) return v
  }
  return null
}
const RANGE = Array.from({ length: 41 }, (_, i) => i / 2)

/** Presses + or − on a stepper until it reads `target` (a '?' stepper takes a + first). */
async function stepTo(R, id, target, inc, dec) {
  for (let i = 0; i < 40; i++) {
    const v = await stepperValue(R.s, id)
    if (v === target) return true
    await R.press(v === null || v < target ? inc : dec, 120)
  }
  return false
}

// ---- foundations screens (M-FOUND): the open part of the screen, answered by its judge
const PANEL = '.mo [data-region="panel"]'
export async function foundAct(R, r, wrong) {
  const { s, E } = R
  const st = r.st
  const part = E.A.openPart(st)
  if (r.cue === 'next' && (!part || part.kind === 'next' || part.kind === 'move')) return R.press('.mo [data-cue="next"]')
  if (!part) return (await exists(s, `${PANEL} [data-fact="next"]`)) ? R.press(`${PANEL} [data-fact="next"]`) : false
  const a = part.ask
  const sc = st.screen
  if (part.kind === 'act') {
    if (part.id === 'flip') return R.press('.mo [data-fact="flip"]')
    if (sc === 'F1-2') {
      const wb = await s.aim('.mo [data-cue="wave:b"]')
      const lam = await s.eval(() => Math.max(120, Math.min(260, Math.max(280, Math.min(900, document.querySelector('.mo [data-host="screen"]').clientWidth - (window.innerWidth > 880 ? 64 : 32))) / 3)))
      R.note('drag wave B half a wave')
      await s.drag(wb, { x: wb.x + lam / 2, y: wb.y }, '.mo [data-cue="wave:b"]')
      return true
    }
    if (sc === 'F1-3') {
      const ra = await s.aim('.mo [data-cue="atom:right"]')
      const la = await s.aim('.mo .mo-fface[data-side="left"]')
      R.note('drag the right atom in')
      await s.drag(ra, { x: la.x + 10, y: ra.y }, '.mo [data-cue="atom:right"]')
      return true
    }
    return false
  }
  if (part.kind !== 'ask') return false
  // a choice row (the panel's, or L7's hold item on the board): each value judged
  const CH = '.mo .mo-fchoice[data-value]'
  const choices = await values(s, CH, 'data-value')
  if (choices.length) {
    const v = pickRight(E, st, a, 'choice', choices, wrong)
    if (v === null) return false
    return R.press(`.mo .mo-fchoice[data-value="${v}"]`)
  }
  // a counter
  if (await exists(s, '.mo [data-cue="stepper:count"]')) {
    const n = pickRight(E, st, a, 'number', RANGE.filter(Number.isInteger), wrong)
    if (n === null) return false
    for (let i = 0; i < 30; i++) {
      const v = (await stepperValue(s, 'count')) ?? 0
      if (v === n) break
      await R.press(`.mo [data-fact="${v < n ? 'plus' : 'minus'}"]`, 90)
    }
    return R.press('.mo [data-fact="check"]')
  }
  switch (sc) {
    case 'F0-0': {
      const v = pickRight(E, st, a, 'choice', ['2p-x', '2p-y', '2p-z'], wrong)
      return v && R.press(`.mo [data-box="${v}"]`)
    }
    case 'F0-1':
    case 'F0-1i': {
      // the ground state by Hund's rule, from what the tray holds: one in each 2p box before any pairs
      const atom = st.atom
      if (atom.tray === 0) return R.press('.mo [data-fact="check"]')
      const order = ['1s', '1s', '2s', '2s', '2p-x', '2p-y', '2p-z', '2p-x', '2p-y', '2p-z']
      const have = { ...Object.fromEntries(Object.entries(atom.fill).map(([k, v]) => [k, v.length])) }
      const left = [...order]
      for (const [k, n] of Object.entries(have)) for (let i = 0; i < n; i++) left.splice(left.indexOf(k), 1)
      const box = left.find((b) => b in atom.fill)
      if (!box) return false
      const c = await s.aim(`.mo [data-box="${box}"]`)
      R.note(`tap box ${box}`)
      await s.tapAt({ x: c.x - 15, y: c.y + 14 }, `.mo [data-box="${box}"]`, { after: 140 })
      return true
    }
    case 'F0-3': {
      const v = pickRight(E, st, a, 'choice', ['p', 's', 'two-s'], wrong)
      return v && R.press(`.mo .mo-ftile[data-value="${v}"]`)
    }
    case 'F0-3i': {
      if (await exists(s, '.mo .mo-ftile[data-value="p"]')) {
        const v = pickRight(E, st, a, 'choice', ['p', 's', 'two-s'], wrong)
        return v && R.press(`.mo .mo-ftile[data-value="${v}"]`)
      }
      const sets = [['x'], ['y'], ['z'], ['y', 'z'], ['x', 'y'], ['x', 'z']]
      const want = pickRight(E, st, a, 'taps', sets.map((t) => ({ kind: 'taps', targets: t })), wrong)
      if (!want) return false
      const nuc = await s.eval(() => { const r = document.querySelector('.mo .mo-fnuc[data-nuc="left"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
      const at = { x: [60, 0], y: [0, -60], z: [42, -42] }
      // the rings are judged once the last ring's pop (t.pop) is over, and a tap inside it starts the wait again
      // (foundations/l0.ts tapP), so tap each lobe once, then wait for the verdict as a student would
      const verdict = () => s.eval(() => { const x = window.__mo.store.getState(); return JSON.stringify([x.entry, x.screen, x.answers, x.lastWrong]) })
      const before = await verdict()
      for (const k of want.targets) {
        R.note(`tap lobe ${k}`)
        await s.tapAt({ x: nuc.x + at[k][0], y: nuc.y + at[k][1] }, '.mo .mo-fps', { after: 200 })
      }
      for (let t = 0; t < 3000 && (await verdict()) === before; t += 80) await s.wait(80)
      return true
    }
    case 'F1-5':
    case 'F1-I': {
      const v = pickRight(E, st, a, 'taps', ['left-nucleus', 'halfway', 'right-nucleus', 'past-right'].map((t) => ({ kind: 'taps', targets: [t] })), wrong)
      return v && R.press(`.mo [data-axis="${v.targets[0]}"]`)
    }
    case 'F2-1': {
      const v = pickRight(E, st, a, 'choice', ['below', 'at', 'above'], wrong)
      if (!v) return false
      if (part.id === 's') {
        const w = await s.aim('.mo .mo-fwait')
        const to = await s.centerOf(`.mo [data-height="${v}"]`)
        R.note(`drag the waiting line to ${v}`)
        await s.drag(w, { x: to.x, y: to.y + (s.touch ? 40 : 0) }, '.mo .mo-fwait', { after: 800 })
        return true
      }
      // the second line by keys: a press takes it, the arrows move it, Enter puts it down
      await R.press('.mo .mo-fwait', 100)
      for (let i = 0; i < (v === 'above' ? 2 : v === 'at' ? 1 : 0); i++) await s.key('ArrowUp')
      await s.key('Enter')
      await s.wait(700)
      return true
    }
    case 'F2-2':
    case 'F2-I': {
      const orbs = await values(s, '.mo [data-orb]', 'data-orb')
      if (orbs.length) {
        const v = pickRight(E, st, a, 'choice', orbs, wrong)
        return v && R.press(`.mo [data-orb="${v}"]`)
      }
      break
    }
  }
  // labels dragged onto their places (F1-6 part 3, F2-L, F2-I's label item)
  if (await exists(s, '.mo .mo-fsortchip[data-label]')) {
    const labels = await values(s, '.mo .mo-fsortchip[data-label]', 'data-label')
    const zones = await values(s, '.mo [data-zone]:not([data-zone="tray"])', 'data-zone')
    for (const l of labels) {
      const z = pickRight(E, st, a, 'labels', zones.map((zz) => ({ kind: 'labels', map: { [l]: zz } })), wrong)
      if (!z) continue
      const to = Object.values(z.map)[0]
      const from = await s.aim(`.mo .mo-fsortchip[data-label="${l}"]`)
      const zone = await s.aim(`.mo [data-zone="${to}"]`)
      R.note(`drag label ${l} to ${to}`)
      await s.drag(from, { x: zone.x, y: zone.y + (s.touch ? 40 : 0) }, `.mo .mo-fsortchip[data-label="${l}"]`, { after: 500 })
      return true
    }
  }
  return false
}

// ---- the guided panel (M-GUIDED) and the board (M-DIAG)
const orbitalAt = (s, key) => s.eval((k) => window.__mo.diagram().levels.flatMap((l) => l.orbitals).find((x) => x.key === k) ?? null, key)
async function tapOrbital(R, key) {
  const o = await orbitalAt(R.s, key)
  if (!o) throw new PressError(`no orbital ${key} on the board`)
  R.note(`tap orbital ${key}`)
  await R.s.tapAt({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, `.mo-hit[data-slot="${key}"]`, { after: 300 })
}
/** The orbitals in the order a student fills them: lowest level first, one in each orbital of a π pair before pairs. */
function tapOrder(fill, order, placed) {
  const mixed = order === 'mixed'
  const keys = mixed
    ? ['sigma1s', 'sigma1s-star', 'sigma2s', 'sigma2s-star', 'pi2p-y', 'pi2p-z', 'sigma2p', 'pi2p-star-y', 'pi2p-star-z', 'sigma2p-star']
    : ['sigma1s', 'sigma1s-star', 'sigma2s', 'sigma2s-star', 'sigma2p', 'pi2p-y', 'pi2p-z', 'pi2p-star-y', 'pi2p-star-z', 'sigma2p-star']
  const need = (k) => (fill[k]?.length ?? 0) - (placed[k]?.length ?? 0)
  const taps = []
  for (const k of keys) {
    if (/-z$/.test(k)) continue
    if (/-y$/.test(k)) {
      const z = k.replace('-y', '-z')
      for (let i = 0; i < Math.max(need(k), need(z)); i++) {
        if (i < need(k)) taps.push(k)
        if (i < need(z)) taps.push(z)
      }
    } else for (let i = 0; i < need(k); i++) taps.push(k)
  }
  return taps
}

export async function guidedAct(R, r, wrong) {
  const { s, E } = R
  const st = r.st
  const W = E.A.WORKED[st.lesson]
  // a prediction (never graded) and a worked example's pick
  if (await exists(s, '.mo [data-act="predict"]')) {
    const v = (await values(s, '.mo [data-act="predict"]', 'data-v'))[0]
    return R.press(`.mo [data-act="predict"][data-v="${v}"]`)
  }
  if (await exists(s, '.mo [data-act="worked"]')) return R.press(`.mo [data-act="worked"][data-v="${W?.predict?.right}"]`)
  if (r.cue === 'next') return R.press('.mo [data-cue="next"]')
  // PR-O2-LEWIS's warm-up count
  if (st.entry === 'item:PR-O2-LEWIS' && (await exists(s, '.mo [data-cue="stepper:lewis"]'))) {
    const n = pickRight(E, st, { item: 'PR-O2-LEWIS' }, 'number', RANGE.filter(Number.isInteger), wrong)
    await stepTo(R, 'lewis', n, '.mo [data-act="inc"][data-id="lewis"]', '.mo [data-act="dec"][data-id="lewis"]')
    return R.press('.mo [data-cue="check"], .mo [data-act="check"]')
  }
  const sp = E.A.speciesOf(st)
  const step = st.step
  if (!sp || !step) return false
  const f = E.M.fill(sp)
  const a = ask(step)
  const inc = (id) => `.mo [data-act="inc"][data-id="${id}"]`
  const dec = (id) => `.mo [data-act="dec"][data-id="${id}"]`
  const check = '.mo [data-region="panel"] [data-act="check"]'
  switch (step) {
    case 'G1a': {
      const el = sp.atoms[0]
      const n = pickRight(E, st, a, 'atoms', RANGE.filter(Number.isInteger).map((k) => ({ kind: 'atoms', counts: { [el]: k } })), wrong)
      if (!n) return false
      if (!(await stepTo(R, el, n.counts[el], inc(el), dec(el)))) return false
      return R.press(check)
    }
    case 'G1b': {
      const n = pickRight(E, st, a, 'number', RANGE.filter(Number.isInteger), wrong)
      if (n === null) return false
      await R.press('.mo input[data-act="type"]', 60)
      await s.key('ControlOrMeta+A')
      await s.key('Backspace')
      R.note(`type ${n}`)
      await s.page.keyboard.type(String(n), { delay: 30 })
      await s.key('Enter')
      await s.wait(500)
      return true
    }
    case 'G2': {
      // the three-way form is M-DIAG's mini boards; the two-way form is a pick row
      const minis = await values(s, '.mo [data-region="panel"] .mo-mini-pick[data-order]', 'data-order')
      if (minis.length) {
        const v = pickRight(E, st, a, 'choice', minis, wrong)
        return v !== null && R.press(`.mo [data-region="panel"] .mo-mini-pick[data-order="${v}"]`)
      }
    }
    // falls through
    case 'G3c.dir':
    case 'G4.4':
    case 'G5.2': {
      const vs = await values(s, '.mo [data-region="panel"] [data-act="pick"]', 'data-v')
      const v = pickRight(E, st, a, 'choice', vs, wrong)
      return v !== null && R.press(`.mo [data-region="panel"] [data-act="pick"][data-v="${v}"]`)
    }
    case 'G3': {
      if (st.board.bank === 0) return false
      const taps = tapOrder(f.fill, f.order, st.board.placed)
      if (!taps.length) return false
      await tapOrbital(R, taps[0])
      return true
    }
    case 'G3c.move': {
      const ch = E.A.changesOf(st)?.[E.A.g3cIndex(st)]
      if (!ch) return false
      // after a wrong move the cue is Undo: the way back, by a real press on it
      if (E.A.g3cOff(st)) {
        R.note('Undo after the wrong G3c move')
        return await R.press('.mo [data-key="dock:undo"]')
      }
      const all = await s.eval(() => window.__mo.diagram().levels.flatMap((l) => l.orbitals).map((o) => o.key))
      if (wrong) {
        // the planned wrong move: an electron off (or onto) another level than the one the ion changes
        const other = all.filter((k) => k.replace(/-[yz]$/, '') !== ch.level)
        const k = ch.delta === 1 ? other.find((x) => (st.board.placed[x]?.length ?? 0) < 2) : other.find((x) => (st.board.placed[x]?.length ?? 0) > 0)
        if (!k) return false
        if (ch.delta === 1) {
          R.note(`wrong G3c move: add on ${k}`)
          await tapOrbital(R, k)
          return true
        }
        const o = await orbitalAt(s, k)
        const bank = await s.aim('.mo .mo-bank')
        R.note(`wrong G3c move: drag an electron off ${k} to the bank`)
        await s.drag({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, { x: bank.x, y: bank.y + (s.touch ? 40 : 0) }, `.mo-hit[data-slot="${k}"]`, { after: 600 })
        return true
      }
      const keys = all.filter((k) => k.replace(/-[yz]$/, '') === ch.level)
      if (ch.delta === 1) {
        const k = keys.find((x) => (st.board.placed[x]?.length ?? 0) < 2)
        await tapOrbital(R, k)
        return true
      }
      // a removal: the electron carried off the board to the bank
      const k = [...keys].reverse().find((x) => (st.board.placed[x]?.length ?? 0) > 0)
      const o = await orbitalAt(s, k)
      const bank = await s.aim('.mo .mo-bank')
      R.note(`drag an electron off ${k} to the bank`)
      await s.drag({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, { x: bank.x, y: bank.y + (s.touch ? 40 : 0) }, `.mo-hit[data-slot="${k}"]`, { after: 600 })
      return true
    }
    case 'G4.1': {
      const sorted = st.answers['G4.1']?.answer?.kind === 'sort' ? st.answers['G4.1'].answer.sort : {}
      const level = f.tally.find((x) => x.n > 0 && !sorted[x.level])?.level
      if (!level) return false
      const box = (level.endsWith('-star') ? 'antibonding' : 'bonding')
      const to = wrong ? (box === 'bonding' ? 'antibonding' : 'bonding') : box
      const v = await s.eval((id) => { const l = window.__mo.diagram().levels.find((x) => x.id === id); return l && { x: l.box.x + l.box.w / 2, y: l.box.y + l.box.h / 2 } }, level)
      const b = await s.aim(`.mo .mo-countbox[data-box="${to}"]`)
      R.note(`sort ${level} into ${to}`)
      if (s.touch) {
        await s.tapAt(v, '.mo [data-region="board"]', { after: 300 })
        await R.press(`.mo .mo-countbox[data-box="${to}"]`, 600)
      } else await s.drag(v, b, '.mo [data-region="board"]', { after: 700 })
      return true
    }
    case 'G4.2': {
      const want = pickRight(E, st, a, 'tallies', [{ kind: 'tallies', bonding: f.bonding, antibonding: f.antibonding }, { kind: 'tallies', bonding: f.bonding + 1, antibonding: f.antibonding }], wrong)
      if (!want) return false
      for (const id of ['bonding', 'antibonding']) if (!(await stepTo(R, id, want[id], inc(id), dec(id)))) return false
      return R.press(check)
    }
    case 'G4.3': {
      const n = pickRight(E, st, a, 'number', RANGE, wrong)
      if (n === null || !(await stepTo(R, 'bond-order', n, inc('bond-order'), dec('bond-order')))) return false
      return R.press(check)
    }
    case 'G5.1': {
      if (E.A.stepMode(st, 'G5.1') === 'faded') {
        for (const t of f.tally.filter((x) => x.n > 0)) {
          if (!(await exists(s, `.mo [data-cue="stepper:${t.level}"]`))) continue
          const n = pickRight(E, st, a, 'levels', RANGE.filter(Number.isInteger).slice(0, 7).map((k) => ({ kind: 'levels', counts: { [t.level]: k } })), wrong)
          if (n && (await stepperValue(s, t.level)) !== n.counts[t.level]) {
            await stepTo(R, t.level, n.counts[t.level], inc(t.level), dec(t.level))
            return true
          }
        }
        if (await exists(s, '.mo [data-cue="stepper:unpaired"]')) {
          const n = pickRight(E, st, a, 'number', RANGE.filter(Number.isInteger), wrong)
          if ((await stepperValue(s, 'unpaired')) !== n) await stepTo(R, 'unpaired', n, inc('unpaired'), dec('unpaired'))
        }
        return R.press(check)
      }
      // marks: a tap on each orbital that holds one electron
      const singles = Object.entries(st.board.placed).filter(([, e]) => e.length === 1).map(([k]) => k)
      const marked = new Set((st.board.marks ?? []).map((m) => m.key))
      const k = singles.find((x) => !marked.has(x))
      if (k) {
        await tapOrbital(R, k)
        return true
      }
      return R.press(check)
    }
    case 'G6': {
      // faded: the terms are there in order and only the numbers are asked (ui/panel.ts configWell)
      const terms = st.draft.G6?.kind === 'config' ? st.draft.G6.terms : E.A.stepMode(st, 'G6') === 'faded' ? f.config.map((x) => ({ level: x.level, count: null })) : []
      const i = terms.findIndex((t) => t.count === null)
      const want = f.config
      if (terms.length === want.length && i < 0) return R.press(check)
      if (i >= 0) {
        const n = want.find((w) => w.level === terms[i].level)?.count ?? 1
        if (!(await exists(s, `.mo [data-act="supn"][data-v="${n}"]`))) await R.press(`.mo [data-act="sup"][data-i="${i}"]`)
        return R.press(`.mo [data-act="supn"][data-v="${n}"]`)
      }
      const next = want[terms.length]
      return next && R.press(`.mo [data-act="term"][data-v="${next.level}"]`)
    }
    case 'G7.1': {
      const list = E.A.seriesOf(st)
      const want = E.M.rank(list, 'bond-order').groups.flat()
      const have = st.draft['G7.1']?.kind === 'ranking' ? st.draft['G7.1'].groups.flat() : list.map((x) => E.M.moKey(x))
      const i = want.findIndex((k, j) => have[j] !== k)
      if (i < 0) return R.press(check)
      const k = want[i]
      return R.press(`.mo [data-act="up"][data-v="${k}"]`)
    }
    case 'G7.2': {
      const vs = await values(s, '.mo [data-region="panel"] .mo-card[data-act="pick"]', 'data-v')
      const v = pickRight(E, st, a, 'choice', vs, wrong)
      return v !== null && R.press(`.mo [data-region="panel"] .mo-card[data-act="pick"][data-v="${v}"]`)
    }
  }
  return false
}

/** Whether the open question takes an answer now (so a planned wrong answer goes in here). */
export function answerable(E, st, L) {
  // the G3c lessons spend their one wrong answer on G3c's first move
  if (WRONG_IN[L] === 'G3c') return st.step === 'G3c.move' && E.A.stepMode(st, 'G3c.move') !== 'worked' && !E.A.settled(st.answers['G3c.move']) && E.A.g3cIndex(st) === 0 && !E.A.g3cOff(st)
  if (st.screen) {
    const p = E.A.openPart(st)
    return !!p && p.kind === 'ask'
  }
  return !!st.step && ['G1a', 'G1b', 'G2', 'G4.3', 'G4.4', 'G5.2'].includes(st.step) && !E.A.settled(st.answers[st.step])
}

// ---------------------------------------------------------------------------------------------------------------------
// one lesson, from the map's Start to its gate

async function playLesson(R, L) {
  const { s, E } = R
  const tag = `${R.tag} ${L}`
  // the map: L is Up next and its Start is the target (R4: the Start sits in the panel's pinned foot, `.mo-mapfoot .mo-start`
  // with the lesson in data-v; it was in the Up next row)
  await s.page.waitForFunction(() => document.querySelector('.mo')?.dataset.moView === 'map', null, { timeout: 15000 }).catch(() => undefined)
  await s.wait(s.reducedMotion ? 300 : 1200)
  const map = await s.eval(() => ({ next: document.querySelector('.mo .mo-maprow[data-next]')?.dataset.lesson ?? null, target: ((t) => t?.closest('.mo-maprow')?.dataset.lesson ?? (t?.classList.contains('mo-start') ? t.dataset.v : null))(document.querySelector('.mo [data-cue="next"]')), cue: window.__mo.cue() }))
  const before = await saved(s)
  // Up next is the first lesson not finished: L itself, unless an earlier lesson stopped at a dead end in this run
  const first = LESSONS.find((x) => !before.includes(x))
  s.ok(map.next === first && map.target === first, `${tag}: the map's Up next and Start are ${first} (${JSON.stringify(map)})`)
  try {
    if (map.target === L) await R.press('.mo [data-cue="next"]', 900)
    else await R.press(`.mo .mo-rowcard[data-v="${L}"]`, 900)
  } catch (e) {
    R.findings.push({ lesson: L, kind: 'dead end', where: 'map', why: String(e).split('\n')[0], shot: await R.shot(`${L}-map`) })
    return false
  }
  let lastKey = null
  let lastAt = Date.now()
  const t0 = Date.now()
  let wrongLeft = !!WRONG_IN[L] && !R.coachSeen[L]
  let coachWatch = false
  let n = 0
  let lastPressError = ''
  let lastEntry = null
  const entries = []
  const covAt = []
  for (;;) {
    await settle(s)
    const r = await look(s)
    // the gate closed: the lesson is solved and H9 (or the map) is on screen
    if (r.st?.solved.includes(L) && (r.done || r.view === 'map' || /^H9|^H10/.test(r.shot?.name ?? ''))) break
    const k = keyOf(r.st)
    if (k !== lastKey) {
      lastKey = k
      lastAt = Date.now()
      lastPressError = ''
      // a screen or step already found with this cue miss is not waited on again (each check waits up to 3 s)
      const known = r.cue && R.cueMisses.get(`${r.st.screen ?? r.st.step} ${r.cue}`)
      if (known && !known.at.includes(`${L} ${r.st.entry}`)) known.at.push(`${L} ${r.st.entry}`)
      if (r.cue && !known) {
        const c = await cueTarget(s)
        if (!c.ok) {
          // one row per screen or step and cue name; the row lists every lesson and entry it was seen on
          const where = `${r.st.screen ?? r.st.step} ${c.name}`
          const seen = `${L} ${r.st.entry}`
          if (!R.cueMisses.has(where)) R.cueMisses.set(where, { cue: c.name, why: c.why, at: [seen], shot: await R.shot(`cue-${L}-${where.replace(/[^A-Za-z0-9.-]+/g, '_')}`) })
          else if (!R.cueMisses.get(where).at.includes(seen)) R.cueMisses.get(where).at.push(seen)
        }
      }
    } else if (Date.now() - lastAt > STUCK_MS) {
      const where = { lesson: L, entry: r.st?.entry, screen: r.st?.screen, step: r.st?.step, set: r.st?.set, phase: r.st?.ladder?.[r.st?.set ?? 'main']?.phase, cue: r.cue }
      R.findings.push({ lesson: L, kind: 'dead end', where, why: lastPressError || 'no progress for 20 s', shot: await R.shot(`${L}-dead-end`) })
      console.log(`  DEAD END ${tag}: ${JSON.stringify(where)} ${lastPressError}`)
      return false
    }
    const lad = r.st?.ladder?.[r.st?.set ?? 'main']
    if (r.st?.entry && r.st.entry !== lastEntry) {
      lastEntry = r.st.entry
      entries.push(r.st.entry)
      // the streak is long enough and the coverage has not grown over the last 8 entries: the gate waits on a kind
      // that the entry order never brings (only the gate's coverage is left)
      // L14's gate is 3 clean runs of 5 (actions.ts gateClosed, L14_RUN): 15 in a row, not its streak of 3
      const need = (E.F.LESSONS[L].sets?.find((x) => x.id === r.st.set)?.streak ?? E.F.LESSONS[L].streak) * (L === 'L14' ? E.A.L14_RUN : 1)
      covAt.push((lad?.streak?.count ?? 0) >= need ? (lad?.coverage?.length ?? 0) : -1)
    }
    const stalled = covAt.length >= 9 && covAt.slice(-9).every((c) => c >= 0 && c === covAt[covAt.length - 9])
    if (Date.now() - t0 > LESSON_MS || entries.length > MAX_ENTRIES || stalled) {
      const why = `the gate is still open after ${Math.round((Date.now() - t0) / 60000)} min, ${n} actions and ${entries.length} entries, answered as the judges call right (streak ${JSON.stringify(lad?.streak)}, coverage ${JSON.stringify(lad?.coverage)}); entries in order: ${entries.join(' ')}`
      R.findings.push({ lesson: L, kind: 'no finish', why, shot: await R.shot(`${L}-no-finish`) })
      console.log(`  NO FINISH ${tag}: ${why.slice(0, 400)}`)
      return false
    }
    if (coachWatch && r.coach) {
      R.coachSeen[L] = true
      coachWatch = false
      s.ok(true, `${tag}: the coach card shows after a wrong first answer`)
    }
    const wrong = wrongLeft && answerable(E, r.st, L)
    let did = false
    try {
      did = r.st?.screen ? await foundAct(R, r, wrong) : await guidedAct(R, r, wrong)
      if (!did && r.cue === 'next') did = await R.press('.mo [data-cue="next"]')
    } catch (e) {
      lastPressError = String(e.message ?? e).split('\n')[0]
      R.note(`press refused: ${lastPressError}`)
    }
    if (did) n++
    await R.pullRight()
    if (did && wrong) {
      wrongLeft = false
      coachWatch = true
      R.note('(that answer was the planned wrong one)')
      await s.wait(900)
      if ((await look(s)).coach) {
        R.coachSeen[L] = true
        coachWatch = false
        s.ok(true, `${tag}: the coach card shows after a wrong first answer`)
      }
    }
    if (!did) await s.wait(400)
  }
  if (WRONG_IN[L]) s.ok(!!R.coachSeen[L], `${tag}: a wrong first answer showed the coach card and the lesson still finished`)
  R.note(`${L}: gate closed after ${n} actions, ${Math.round((Date.now() - t0) / 1000)} s`)
  console.log(`  ${tag}: finished in ${Math.round((Date.now() - t0) / 1000)} s, ${n} actions`)
  R.finished.push(L)

  if (L === 'L14') return h10(R, before)
  // H9, then the map: no Finished row shows a Start at any sampled beat (MF1), the saved progress grows
  await settle(s, 4000)
  const after = await saved(s)
  s.ok(after.length > before.length && after.includes(L), `${tag}: the saved progress grows (${before.length} to ${after.length})`)
  if (!(await exists(s, '.mo .mo-donequiet[data-act="map"]'))) {
    R.findings.push({ lesson: L, kind: 'broken flow', why: 'no way back to the map after H9', shot: await R.shot(`${L}-h9`) })
    return false
  }
  await R.press('.mo .mo-donequiet[data-act="map"]', 0)
  const bad = new Set()
  for (let i = 0; i < 40; i++) {
    const rows = await s.eval(() => [...document.querySelectorAll('.mo .mo-maprow')].filter((row) => {
      const b = row.querySelector('.mo-start')
      return row.dataset.status === 'finished' && !!b && b.isConnected && getComputedStyle(b).opacity !== '0' && !b.classList.contains('is-gone')
    }).map((row) => row.dataset.lesson))
    rows.forEach((x) => bad.add(x))
    await s.wait(40)
  }
  s.ok(bad.size === 0, `${tag}: MF1: no Finished row shows a Start in H9's map part (${[...bad].join(',')})`)
  return true
}

/** L14's gate: H9.lead, H10, and the module finished. */
async function h10(R, before) {
  const { s } = R
  const tag = `${R.tag} L14`
  let seen = false
  for (let i = 0; i < 80 && !seen; i++) {
    seen = (await s.eval(() => window.__mo.shot()?.name)) === 'H10'
    if (!seen) await s.wait(50)
  }
  await settle(s, 6000)
  await s.wait(600)
  const end = await s.eval(() => ({ line: document.querySelector('.mo .mo-doneend')?.textContent ?? '', button: document.querySelector('.mo .mo-donemain')?.disabled === false, pairs: document.querySelectorAll('.mo .mo-lu-pair').length }))
  s.ok(seen, `${tag}: H10 plays after L14's gate`)
  s.ok(/You finished all 14 lessons/.test(end.line) && end.button && end.pairs === 10, `${tag}: the module-finished state shows (${JSON.stringify(end)})`)
  const after = await saved(s)
  s.ok(after.includes('L14') && after.length > before.length, `${tag}: the saved progress holds L14 (${after.length})`)
  await R.shot('L14-h10-end')
  return true
}

// ---------------------------------------------------------------------------------------------------------------------

async function run(E, size, tier) {
  const tag = `${size} ${tier}`
  const dir = join(OUT, `${size}-${tier}`)
  mkdirSync(dir, { recursive: true })
  const s = await launch({ size, reducedMotion: tier === 'still' })
  // M-RIGHT: the reader goes in before the first page loads
  if (AUDIT) await watchRight(s)
  const R = new Run(s, E, tag, dir)
  R.audit = AUDIT
  if (AUDIT) writeFileSync(join(dir, 'right.jsonl'), '')
  const from = LESSONS.indexOf(FROM)
  const to = LESSONS.indexOf(TO)
  try {
    await s.goto(`/mo?fx=${tier}`)
    await s.eval((k) => localStorage.removeItem(k), KEY)
    if (from > 0) await s.eval(({ k, ids }) => localStorage.setItem(k, JSON.stringify(ids)), { k: KEY, ids: LESSONS.slice(0, from) })
    await s.goto(`/mo?fx=${tier}`)
    s.ok(await s.page.waitForFunction(() => !!window.__mo && document.querySelector('.mo')?.dataset.moView === 'map', null, { timeout: 15000 }).then(() => true, () => false), `${tag}: /mo opens on the map`)
    for (const L of LESSONS.slice(from, to + 1)) {
      const ok = await playLesson(R, L)
      if (!ok) {
        // the next lesson starts from a fresh page, as a student who reloads (the saved progress stays)
        await s.goto(`/mo?fx=${tier}`)
      }
    }
  } catch (e) {
    R.findings.push({ kind: 'error', why: String(e).split('\n')[0], shot: await R.shot('error') })
    console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
  }
  await R.pullRight()
  for (const [where, c] of R.cueMisses) s.ok(false, `${tag}: the cue has no hit-testable target at ${where}: ${c.why}; seen on ${c.at.slice(0, 6).join(', ')}${c.at.length > 6 ? ` and ${c.at.length - 6} more` : ''} (${c.shot})`)
  for (const f of R.findings) s.ok(false, `${tag}: ${f.kind} in ${f.lesson ?? '-'}: ${JSON.stringify(f.where ?? '')} ${f.why} (${f.shot})`)
  s.ok(s.errors.length === 0, `${tag}: no page error (${s.errors.slice(0, 3).join(' | ')})`)
  console.log(`  ${tag}: finished ${R.finished.length} of ${to - from + 1} lessons (${R.finished.join(' ')}); log ${R.log}`)
  writeFileSync(join(dir, 'summary.json'), JSON.stringify({ tag, finished: R.finished, findings: R.findings, cueMisses: [...R.cueMisses], errors: s.errors, failed: s.failed }, null, 2))
  const code = s.summary(`check-mo-demo ${tag}`)
  await s.close()
  return code
}

// run only as a script: check-mo.mjs right (M-RIGHT) imports the players above
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const RUNS = runsOf()
  console.log(`check-mo-demo against ${baseUrl()} (${RUNS.map((x) => x.join(' ')).join(', ')}; ${FROM} to ${TO}${AUDIT ? '; audit' : ''}); out ${OUT}`)
  const E = await loadEngine()
  let code = 0
  for (const [size, tier] of RUNS) code = (await run(E, size, tier)) || code
  await E.close()
  process.exit(code)
}
