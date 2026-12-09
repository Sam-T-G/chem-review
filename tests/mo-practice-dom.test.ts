// The Practice tab drawn by the real practice part (practice/part.ts, practice/quiz.ts) in a small DOM
// (tests/mo-aria-dom.ts), at every saved progress a student can have once Practice opens, not only with every lesson
// finished (W6 design review blocker 1: a locked row asked the practice word list for a nav word, so the tab threw
// while drawing and stayed blank for any student between L4 and L14; every practice check seeded all 15 lessons).
//
// A word the practice part looks up that its list does not have throws here, before a student sees a blank screen. Each
// progress draws the home screen, the picker, the quiz and the series, opens every open sheet from the picker with
// presses and works it to its finish (one wrong answer first on every typed or picked part), and plays the quiz's cards
// and questions and the first series sheet. Presses go through the part's own click handler with the pressed element as
// the target; the right answers come from the part's read-only key (window.__moPractice), as check-mo practice reads it.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { fill, type OrbitalKey } from '../src/chem/mo'
import * as A from '../src/modules/mo/actions'
import type { State } from '../src/modules/mo/actions'
import type { PartCtx } from '../src/modules/mo/plug'
import { createPracticePart } from '../src/modules/mo/practice/part'
import { knownOf, openSheets, sp } from '../src/modules/mo/practice/pool'
import { createStore } from '../src/modules/mo/store'
import * as Words from '../src/modules/mo/words'
import { El, FakeDocument } from './mo-aria-dom'

const doc = new FakeDocument()
const g = globalThis as Record<string, unknown>
const kept = { window: g.window, document: g.document, requestAnimationFrame: g.requestAnimationFrame, cancelAnimationFrame: g.cancelAnimationFrame, getComputedStyle: g.getComputedStyle }
let frames: (() => void)[] = []
/** Desktop (every part shows its controls) or a phone (the open part only). */
let wide = false
const fakeWindow = {
  addEventListener() {},
  removeEventListener() {},
  matchMedia: () => ({ matches: wide, addEventListener() {}, removeEventListener() {} }),
  innerWidth: 390,
  innerHeight: 664,
  setTimeout: () => 0,
  clearTimeout: () => {},
}
/** A clock that moves 2 s on every press, so a Next that ignores presses for 400 ms after a finish takes the next one. */
let clock = 1_000_000
beforeAll(() => {
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  g.window = fakeWindow
  g.document = doc
  g.requestAnimationFrame = (cb: () => void) => (frames.push(cb), frames.length)
  g.cancelAnimationFrame = () => {}
  g.getComputedStyle = () => ({ position: 'static', pointerEvents: 'auto' })
})
afterAll(() => {
  vi.restoreAllMocks()
  for (const [k, v] of Object.entries(kept)) g[k] = v
})
const flush = () => {
  for (let i = 0; i < 5 && frames.length; i++) {
    const f = frames
    frames = []
    for (const cb of f) cb()
  }
}

type Key = {
  screen: () => string
  sheet: () => { key: string; done: boolean; open: number | null; parts: { p: number; mode: string; settled: boolean; open: boolean; right: string | null }[] } | null
  quiz: () => Record<string, unknown> | null
}

/** The practice part mounted on the Practice tab with `solved` saved and `place` as the saved place. */
function mount(solved: readonly string[], place: unknown = null) {
  const region = (name: string) => {
    const e = doc.createElement('div')
    e.setAttribute('data-region', name)
    return e
  }
  const root = doc.createElement('div')
  root.className = 'mo'
  const board = region('board')
  board.innerHTML = '<div class="mo-empty-col"></div>'
  const regions = { top: region('top'), ledger: region('ledger'), checks: region('checks'), dock: region('dock'), panel: region('panel') }
  root.append(board, regions.panel, regions.checks)
  let click: ((e: Event) => void) | null = null
  regions.panel.addEventListener = ((type: string, fn: (e: Event) => void) => {
    if (type === 'click') click = fn
  }) as never
  const store = createStore(A.initialState('practice', solved, 'still'))
  const ctx = {
    root,
    host: null,
    hosts: { board, screen: board, sheet: board },
    regions,
    fx: doc.createElement('div'),
    store,
    actions: A,
    words: Words,
    painter: { paint: (r: keyof typeof regions, html: string) => void (regions[r].innerHTML = html) },
    cue: { wake() {} },
    feel() {},
    onSolved() {},
    onPlace() {},
    onExit() {},
    place,
    signal: new AbortController().signal,
    announce() {},
  } as unknown as PartCtx
  const part = createPracticePart()
  const stop = part.mount(ctx)
  flush()
  const key = () => (window as unknown as { __moPractice: Key }).__moPractice
  const panel = regions.panel
  const q = (sel: string) => panel.querySelector(sel) ?? board.querySelector(sel)
  /** A press on the element `sel` finds (the panel, then the board), through the part's click handler. */
  const press = (sel: string) => {
    const el = q(sel)
    if (!el) throw new Error(`no ${sel} on ${key().screen()}: ${panel.textContent.slice(0, 200)}`)
    clock += 2000
    click!({ target: el } as unknown as Event)
    flush()
  }
  const type = (sel: string, value: string) => {
    const el = q(sel)
    if (!el) throw new Error(`no ${sel}`)
    ;(el as unknown as { value: string }).value = value
  }
  return { root, panel, board, store, key, press, type, q, stop: () => (stop as () => void)?.() }
}
type M = ReturnType<typeof mount>

const upTo = (n: number) => Array.from({ length: n + 1 }, (_, i) => `L${i}`)
/** Every saved progress once Practice opens: L0 to Ln for n = 4 to 14, plus L4 alone (a saved list with gaps). */
const PROGRESS: { name: string; solved: string[] }[] = [{ name: 'L4 alone', solved: ['L4'] }, ...Array.from({ length: 11 }, (_, i) => ({ name: `L0 to L${i + 4}`, solved: upTo(i + 4) }))]

/** Works the open part right (after one wrong answer where the part takes typed or picked answers). */
function answerPart(m: M, wrongFirst: boolean) {
  const sh = m.key().sheet()!
  const p = sh.open!
  const part = sh.parts.find((x) => x.p === p)!
  if (m.q(`[data-px="focus"][data-v="${p}"]`)) m.press(`[data-px="focus"][data-v="${p}"]`)
  const right = part.right ?? ''
  if (p === 3) {
    // the right fill on the board, as the board's taps leave it, then the check
    const f = fill(sp(sh.key)).fill
    let s: State = m.store.getState()
    expect(s.board.bank, `${sh.key}: the bank holds the electrons when the fill opens`).toBe(fill(sp(sh.key)).electrons)
    for (const [k, spins] of Object.entries(f)) for (let i = 0; i < (spins?.length ?? 0); i++) s = A.addElectron(s, k as OrbitalKey, 'student')
    m.store.set(s)
    return m.press('[data-px="fill"]')
  }
  if (m.q(`input[data-px-in="${p}"]`)) {
    if (wrongFirst) {
      m.type(`input[data-px-in="${p}"]`, right === '0' ? '1' : '0')
      m.press(`[data-px="check"][data-v="${p}"]`)
    }
    m.type(`input[data-px-in="${p}"]`, right)
    return m.press(`[data-px="check"][data-v="${p}"]`)
  }
  if (m.q('.mo-pminis .mo-mini-pick[data-order]')) {
    const two = m.q('.mo-pminis')!.dataset.two === '1'
    const want = two && right === 'p2' ? 'mixed' : right
    const other = (m.panel.querySelectorAll('.mo-pminis .mo-mini-pick[data-order]') as El[]).map((x) => x.dataset.order).find((x) => x !== want)
    if (wrongFirst && other) m.press(`.mo-pminis .mo-mini-pick[data-order="${other}"]`)
    if (m.key().sheet()!.open === p) m.press(`.mo-pminis .mo-mini-pick[data-order="${want}"]`)
    return
  }
  if (m.q(`[data-px="term"]`)) {
    // part 6: the configuration from its terms (a missing number first, which Check does not take)
    if (wrongFirst) m.press(`[data-px="check"][data-v="6"]`)
    for (const t of fill(sp(sh.key)).config) {
      m.press(`[data-px="term"][data-v="${t.level}"]`)
      m.press(`[data-px="supn"][data-v="${t.count}"]`)
    }
    expect((m.panel.querySelectorAll('.mo-term') as El[]).length, `${sh.key}: every term is in the configuration`).toBe(fill(sp(sh.key)).config.length)
    return m.press(`[data-px="check"][data-v="6"]`)
  }
  const picks = m.panel.querySelectorAll(`[data-px="pick"][data-p="${p}"]`) as El[]
  if (picks.length) {
    // the para or dia pick is final on its first try, so it is never missed here
    const other = picks.map((x) => x.dataset.v).find((x) => x !== right)
    if (wrongFirst && other && picks.length > 2) m.press(`[data-px="pick"][data-p="${p}"][data-v="${other}"]`)
    if (m.key().sheet()!.open === p || m.key().sheet()!.parts.find((x) => x.p === p)!.open) m.press(`[data-px="pick"][data-p="${p}"][data-v="${right}"]`)
    return
  }
  throw new Error(`${sh.key} part ${p}: no control to answer it (${m.panel.textContent.slice(0, 200)})`)
}

describe('the Practice tab at every saved progress (W6 design blocker 1)', () => {
  for (const pr of PROGRESS) {
    for (const size of ['phone', 'desktop'] as const) {
      it(`${pr.name}, ${size}: home, picker, quiz and series draw`, () => {
        wide = size === 'desktop'
        for (const view of ['home', 'picker', 'quiz', 'series']) {
          const m = mount(pr.solved, { practice: { view } })
          expect(m.key().screen(), `${view} opens`).toBe(view === 'home' ? 'home' : view === 'picker' ? 'picker' : view)
          expect(m.panel.querySelector('.mo-scroll'), `${view} draws its panel`).not.toBeNull()
          if (view === 'home') {
            expect((m.panel.querySelectorAll('.mo-prow') as El[]).length, 'the home shows its three rows').toBe(3)
            const series = m.panel.querySelector('[data-k="row-series"]')!
            const locked = !knownOf(pr.solved).lessons.has(13)
            expect(series.dataset.locked, 'the series row is locked until L13').toBe(locked ? '1' : '0')
            if (locked) {
              // a locked row says so to a screen reader in the nav words (words-nav.ts w.nav.lock.aria)
              expect(series.querySelector('.mo-prow-lock')?.getAttribute('aria-label')).toBe(Words.text('w.nav.lock.aria'))
              m.press('[data-px="open"][data-v="series"]')
              expect(m.key().screen(), 'a press on the locked series row keeps the home').toBe('home')
            }
          }
          m.stop()
        }
      })

      it(`${pr.name}, ${size}: every open sheet opens from the picker and works to its finish`, () => {
        wide = size === 'desktop'
        const keys = openSheets(knownOf(pr.solved))
        if (!keys.length) {
          // no set open yet: the picker says which lesson opens the first one
          const m = mount(pr.solved)
          m.press('[data-px="open"][data-v="sheets"]')
          expect(m.panel.querySelector('[data-k="pnone"]'), 'the picker names the lesson that opens the first set').not.toBeNull()
          m.stop()
        }
        for (const k of keys) {
          const m = mount(pr.solved)
          m.press('[data-px="open"][data-v="sheets"]')
          expect(m.key().screen()).toBe('picker')
          m.press(`[data-px="sheet"][data-v="${k}"]`)
          expect(m.key().sheet()?.key).toBe(k)
          const seen = new Map<number, number>()
          for (let i = 0; i < 40 && !m.key().sheet()!.done; i++) {
            const p = m.key().sheet()!.open!
            seen.set(p, (seen.get(p) ?? 0) + 1)
            expect(seen.get(p)!, `${k} part ${p} settles`).toBeLessThan(4)
            answerPart(m, seen.get(p) === 1)
          }
          expect(m.key().sheet()!.done, `${k} finishes`).toBe(true)
          expect(m.panel.querySelector('[data-k="pdone"]'), `${k} shows its finished card`).not.toBeNull()
          m.press('.mo-psheet-head [data-px="picker"]')
          expect(m.key().screen()).toBe('picker')
          m.stop()
        }
      })

      it(`${pr.name}, ${size}: the quiz plays from its cards to a known row, and a series sheet opens`, () => {
        wide = size === 'desktop'
        const m = mount(pr.solved)
        m.press('[data-px="open"][data-v="quiz"]')
        expect(m.key().quiz()?.view).toBe('cards')
        if (m.q('[data-px="cnext"]')) m.press('[data-px="cnext"]')
        m.press(m.q('[data-px="cskip"]') ? '[data-px="cskip"]' : '[data-px="cstart"]')
        let wrong = false
        for (let i = 0; i < 60; i++) {
          const qz = m.key().quiz() as { view: string; done?: boolean; ask?: string; right?: string; choices?: string[] | null; known?: string[] }
          if (qz.view !== 'quiz') break
          if (qz.done) {
            if (qz.known?.length) break
            m.press('[data-px="qnext"]')
            continue
          }
          const right = qz.right ?? ''
          if (qz.ask === 'tallies') {
            const [b, a] = right.split(':')
            m.type('input[data-qin="b"]', b!)
            m.type('input[data-qin="a"]', a!)
            m.press('[data-px="qtally"]')
          } else if (qz.ask === 'stack') {
            for (const lv of right.split(',')) m.press(`[data-px="qstack"][data-v="${lv}"]`)
            m.press('[data-px="qstackcheck"]')
          } else if (qz.ask === 'order') m.press(`.mo-pminis .mo-mini-pick[data-order="${right}"]`)
          else if (qz.ask === 'mistake') m.press(`[data-px="level"][data-v="${right}"]`)
          else {
            const other = qz.choices?.find((x) => x !== right)
            if (!wrong && other && (qz.choices?.length ?? 0) > 2) {
              wrong = true
              m.press(`[data-px="qpick"][data-v="${other}"]`)
              expect(m.panel.querySelector('.mo-pcoach'), 'a wrong quiz pick shows its card').not.toBeNull()
            }
            if (!(m.key().quiz() as { done?: boolean }).done) m.press(`[data-px="qpick"][data-v="${right}"]`)
          }
        }
        expect((m.key().quiz() as { known?: string[] }).known?.length ?? 0, 'a quiz row comes to known').toBeGreaterThan(0)
        m.press('[data-px="home"]')
        expect(m.key().screen()).toBe('home')
        if (knownOf(pr.solved).lessons.has(13)) {
          m.press('[data-px="open"][data-v="series"]')
          m.press('.mo-pseries-list button')
          expect((m.key().quiz() as { view: string }).view).toBe('series')
        }
        m.stop()
      })
    }
  }
})
