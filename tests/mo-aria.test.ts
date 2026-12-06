// The give-away sweep over what a screen reader is given (P-SHOTS; CHECK-AUDIT-2026-11-30 §5 item 6). The word sweeps
// read the words a student sees; this one reads, on every screen the playthrough reaches (tests/mo-play.ts, L0 to L14
// with one wrong-then-recover per step kind), what a screen reader adds: aria-label, aria-description, aria-valuetext,
// the text aria-labelledby and aria-describedby point at, an SVG's title, the module's visually hidden text (.mo-sr,
// .mo-say, .mo-shout, .mb-sr) and every live and status region. Each is read against the answers still open on that
// screen with the same detectors the word sweeps use (tests/mo-giveaway.ts), the values from the hand key
// (tests/mo-pool.ts) and hand tables typed below. Read from the HTML the parts draw: the guided panel and the
// foundations panel as drawn at rest (mo-play.ts `panelAt`), and the foundations stages drawn into a small DOM
// (tests/mo-aria-dom.ts), because past leaks were labels built in code: F0-3i's orbital along the line was always
// "p orbital 1 of 3" (BUILD-LOG 2026-11-28, M-FOUND design gate r1).
//
// A choice's own name describes the choice (G2's "Diagram with π2p below σ2p" is that picture), so a choice is read
// against every open part but the one it answers; a place number in a choice's name must be its place in reading order.
// Not reached here (no DOM part to draw at rest): the board's live announcements (diagram/board.ts), the map
// (map/part.ts) and practice (practice/part.ts, practice/quiz.ts); scripts/ browser checks own those.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { moKey, type LevelId, type MoSpecies } from '../src/chem/mo'
import * as A from '../src/modules/mo/actions'
import type { State } from '../src/modules/mo/actions'
import { formula } from '../src/modules/mo/coach'
import { LESSONS, SUB_STEPS, type SubStep } from '../src/modules/mo/flow'
import type { Env, Stage } from '../src/modules/mo/foundations/env'
import { createDia } from '../src/modules/mo/foundations/dia'
import { createItems } from '../src/modules/mo/foundations/items'
import { createL0 } from '../src/modules/mo/foundations/l0'
import { createWaves } from '../src/modules/mo/foundations/waves'
import * as Words from '../src/modules/mo/words'
import { PLANTED, type PlantedAria } from './fixtures/planted-mo-aria'
import { El, FakeDocument, fragment, misplacedOrdinals, readerPieces, type Piece } from './mo-aria-dom'
import { boOf, CONFIRMS, fillSlots, FOUND, KIND, OPEN, type Open } from './mo-giveaway'
import { envOf, fresh, panelAt, play, wrongOnce, type World } from './mo-play'
import { MO_WORKED, type MoWorked } from './mo-pool'

// ---------------------------------------------------------------------------------------------
// hand tables

const KEY: Record<string, MoWorked> = Object.fromEntries(MO_WORKED.map((r) => [r.key, r]))
/** Valence electrons of each atom the module uses (OpenStax Chemistry 2e, 6.4: the group's outer s and p electrons). */
const VALENCE: Record<string, number> = { H: 1, He: 2, Li: 1, Be: 2, B: 3, C: 4, N: 5, O: 6, F: 7, Ne: 8 }
/** What each L6 p pair makes (OpenStax 2e, 8.4, Figure 8.31: end to end in phase σ2p, out of phase σ*2p; side by side
 *  π2p and π*2p; a px with a py at right angles makes nothing). */
const PAIR_MAKES: Record<string, string | null> = { 'end-same': 'σ2p', 'end-flip': 'σ*2p', 'side-same': 'π2p', 'side-flip': 'π*2p', none: null }
const LEVEL_ID: Record<string, LevelId> = { 'σ1s': 'sigma1s', 'σ*1s': 'sigma1s-star', 'σ2s': 'sigma2s', 'σ*2s': 'sigma2s-star', 'σ2p': 'sigma2p', 'σ*2p': 'sigma2p-star', 'π2p': 'pi2p', 'π*2p': 'pi2p-star' }
const SUP: Record<string, string> = { '¹': '1', '²': '2', '³': '3', '⁴': '4' }
/** The hand key's configuration as terms: "(σ2s)²(σ*2s)²" is σ2s with 2, σ*2s with 2. */
const termsOf = (r: MoWorked) => [...r.config.matchAll(/\(([σπ]\*?[12][sp])\)([¹²³⁴])/g)].map((m) => ({ level: LEVEL_ID[m[1]!]!, count: Number(SUP[m[2]!]) }))

// ---------------------------------------------------------------------------------------------
// what is open on a screen

/** One open answer, with the part it answers (a choice for that part may name its own option). */
type Opened = Open & { part: string; mask?: (text: string) => string }
const tag = (part: string, ...os: Open[]): Opened[] => os.map((o) => ({ ...o, part }))
const rowOf = (x: MoSpecies | null): MoWorked | null => (x ? (KEY[moKey(x)] ?? null) : null)

const asked = (s: State, step: SubStep) => {
  if (!s.lesson) return false
  const st = LESSONS[s.lesson].steps[step]
  const mode = A.stepMode(s, step)
  return (st === 'N' || st === 'R') && mode !== 'filled' && mode !== 'worked'
}
/** The guided answers still open: every asked step of the entry from the current one on, not yet right or given (a
 *  step before the current one that is not settled was not run on this entry: L3's He2 starts at G3 from F2-5). */
function guidedOpen(s: State): Opened[] {
  if (!s.step || A.worked(s)) return []
  const out: Opened[] = []
  const now = SUB_STEPS.indexOf(s.step as SubStep)
  const open = (step: SubStep) => SUB_STEPS.indexOf(step) >= now && asked(s, step) && !A.settled(s.answers[step])
  const list = A.seriesOf(s)
  if (list && open('G7.1')) {
    const rows = list.map((m) => rowOf(m)!).filter(Boolean)
    const top = Math.max(...rows.map((r) => r.bondOrder))
    for (const m of list) if (rowOf(m)?.bondOrder === top) out.push(...tag('G7.1', OPEN.best(formula(m), /highest/)))
  }
  const x = A.speciesOf(s)
  const r = rowOf(x)
  if (!x || !r) return out
  const S = formula(x)
  if (open('G1a')) out.push(...tag('G1a', OPEN.count(VALENCE[r.atom]!), OPEN.candidates(VALENCE[r.atom]!)))
  if (open('G1b')) out.push(...tag('G1b', OPEN.total(r.electrons, S), OPEN.candidates(r.electrons), OPEN.sum(r.electrons)))
  if (open('G2')) out.push(...tag('G2', OPEN.order(r.order), OPEN.range(r.order, S)))
  if (open('G3c.dir')) {
    const parent = KEY[r.key.replace(/-[pm]\d$/, '')]
    if (parent && parent !== r) out.push(...tag('G3c.dir', OPEN.dir(r.bondOrder > parent.bondOrder ? 'up' : r.bondOrder < parent.bondOrder ? 'down' : 'same')))
  }
  if (open('G3') || open('G6')) out.push(...tag(open('G3') ? 'G3' : 'G6', OPEN.config(termsOf(r))))
  // a question that offers both kinds names neither ("Is σ2p a bonding or an antibonding orbital?", G3c.dir's card)
  if (open('G4.1')) out.push(...tag('G4.1', ...termsOf(r).map((t) => OPEN.kind(t.level))).map((o) => ({ ...o, mask: bothKinds })))
  if (open('G4.2')) out.push(...tag('G4.2', OPEN.ba(r.bonding, r.antibonding)))
  if (open('G4.3')) out.push(...tag('G4.3', OPEN.bo(boOf(r.bondOrder)), OPEN.candidates(boOf(r.bondOrder))))
  if (open('G5.1')) out.push(...tag('G5.1', OPEN.unpaired(r.unpaired)))
  // the G5.2 buttons say Paramagnetic and Diamagnetic, so the panel sweep reads "is paramagnetic" (mo-words openOnPanel)
  if (open('G5.2')) out.push(...tag('G5.2', { what: 'magnetism', re: /\bis (paramagnetic|diamagnetic)\b/i }))
  return out
}
const bothKinds = (t: string) => t.replace(/\b(an? )?(anti)?bonding or (an? )?(anti)?bonding\b/g, 'either kind')
/** F2-1 part 2: σ*1s sits above the 1s levels (the words mo-termcards LATER_PARTS read). */
const STAR_ABOVE: Open = { what: 'σ*1s sits above the 1s levels', re: /higher in energy than the (atomic|1s) orbitals|above the (atomic|1s) (orbitals|levels)/i }
/** The foundations answers still open: every ask of the screen not yet right or given. */
function foundOpen(s: State): Opened[] {
  const out: Opened[] = []
  for (const p of A.partsOf(s)) {
    if (p.kind !== 'ask' || A.partDone(s, p)) continue
    const k = A.askKey(p.ask)
    const item = 'item' in p.ask ? p.ask.item : ''
    const add = (...os: Open[]) => out.push(...tag(k, ...os))
    const el = /^(?:valence|boxes)-([A-Z][a-z]?)$/.exec(item)?.[1]
    if (item.startsWith('valence-') && el) add(FOUND.valence(el, VALENCE[el]!))
    else if (item.startsWith('boxes-') && el) add(FOUND.boxes(el))
    else if (k === 'item:shapes-F0-3:q1' || k === 'item:shapes-F0-3i') add(KIND.axes)
    else if (k === 'screen:F2-1:s') add(FOUND.sigmaBelow())
    else if (k === 'screen:F2-1:ss') add(STAR_ABOVE)
    else if (k === 'screen:F2-2:q1') add(FOUND.node())
    else if (k === 'screen:F2-2:q2') add(FOUND.ownOneS())
    else if (k === 'item:F1-I:q2') add(FOUND.halfway())
    else if (k === 'screen:F1-6:sort') add(FOUND.f16Labels())
    else if (k === 'screen:F2-3:count') add(FOUND.hasCount('H2', KEY.h2!.electrons), KIND.parts(KEY.h2!.electrons / 2))
    else if (k === 'screen:F2-L:count') add(FOUND.hasCount('He2', KEY.he2!.electrons), KIND.parts(KEY.he2!.electrons / 2))
    else if (k === 'screen:F2-L:labels') add(FOUND.starHigher(), FOUND.sLower())
    else if (/^item:F2-6:(h2|he2)-[ab]$/.test(k)) {
      const part = k.slice('item:F2-6:'.length)
      const r = KEY[part.split('-')[0]!]!
      add(FOUND.count(part, part.endsWith('b') ? r.bonding : r.antibonding))
    } else if (k === 'item:F2-6:rule') add(FOUND.rule())
    else if (k === 'item:tap-bonding') add(FOUND.tapBonding())
    else if (k === 'item:mo-count') add(FOUND.twoMos())
    else if (k === 'item:p-pair') {
      const name = PAIR_MAKES[A.setupOf(s)]
      if (name === undefined) throw new Error(`no hand row for the p pair "${A.setupOf(s)}"`)
      if (name) add(KIND.makes(name), FOUND.names(name))
      else add(FOUND.noCombine())
    } else if (k === 'item:p-count-atom') add(FOUND.threePerAtom(), KIND.axes)
    else if (k === 'item:mo-count-six') add(FOUND.six(), KIND.rule)
  }
  return out
}
/** The part the student answers now: a choice for it may name its own option. */
const partNow = (s: State): string | null => (s.screen ? (() => {
  const p = A.openPart(s)
  return p ? A.askKey(p.ask) : null
})() : s.step)

// ---------------------------------------------------------------------------------------------
// drawing a screen at rest

const doc = new FakeDocument()
const g = globalThis as Record<string, unknown>
const saved = { window: g.window, document: g.document, requestAnimationFrame: g.requestAnimationFrame, cancelAnimationFrame: g.cancelAnimationFrame }
const fakeWindow = { addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), innerWidth: 390, innerHeight: 664 }
function installFakes() {
  g.window = fakeWindow
  g.document = doc
  g.requestAnimationFrame = () => 0
  g.cancelAnimationFrame = () => {}
}

/** A foundations stage's screen drawn into a host at rest, on a phone or a desktop. */
function stageAt(w: World, phone: boolean): { root: El | null; error: string | null } {
  const s = w.s
  if (!s.screen) return { root: null, error: null }
  const base = envOf(w, phone)
  const region = () => doc.createElement('div')
  const env = { ...base, ctx: { ...base.ctx, signal: new AbortController().signal, fx: region(), regions: { panel: region(), top: region(), ledger: region(), checks: region(), dock: region() } } } as unknown as Env
  const stages: Stage[] = [createL0(env), createWaves(env), createDia(env), createItems(env)]
  const st = stages.find((x) => x.screens.includes(s.screen!))
  if (!st) return { root: null, error: `${s.screen}: no stage draws it` }
  const host = doc.createElement('div')
  try {
    st.build(host as unknown as HTMLElement, s)
    st.stop()
  } catch (e) {
    return { root: null, error: `${s.screen}: ${(e as Error).message}` }
  }
  return { root: host, error: null }
}

/** A screen as drawn at rest: where it is, its panel and its stage, and what is open on it. */
type Screen = { where: string; s: State; roots: { what: string; root: El }[]; open: Opened[]; now: string | null }
const whereOf = (w: World) => `${w.s.lesson} ${w.s.entry}${w.s.member ? `#${w.s.member}` : ''} ${w.s.screen ?? w.s.step ?? '-'}${A.setupOf(w.s) ? ` (${A.setupOf(w.s)})` : ''}`

/** Every finding on one screen: an open answer named in what a screen reader is given, an answer called right before it
 *  is settled, a place number that is not the choice's place, a reference to no element. */
function findings(x: Screen): string[] {
  const out: string[] = []
  for (const { what, root } of x.roots) {
    const { pieces, broken } = readerPieces(root)
    for (const b of broken) out.push(`${x.where} [${what}] ${b}`)
    for (const m of misplacedOrdinals(root)) out.push(`${x.where} [${what}] ${m}`)
    for (const p of pieces) {
      for (const o of x.open) {
        if (p.choice && o.part === x.now) continue
        const t = o.mask ? o.mask(p.text) : p.text
        if (o.re.test(t) || o.test?.(t)) out.push(`${x.where} [${what}] ${p.how} at ${p.at} names the open ${o.what}: "${p.text}"`)
      }
      if (x.open.length && p.how !== 'live' && CONFIRMS.test(p.text)) out.push(`${x.where} [${what}] ${p.how} at ${p.at} calls an answer right while answers are open: "${p.text}"`)
    }
  }
  return out
}
const piecesOf = (x: Screen): Piece[] => x.roots.flatMap((r) => readerPieces(r.root).pieces)

// ---------------------------------------------------------------------------------------------
// the run: every screen the playthrough reaches, each drawn once per distinct state

type Plant = (html: string, x: { s: State; what: string }) => string
/** Every distinct state the playthrough rests on, with one wrong-then-recover per step kind (mo-play.ts `play`). */
let worlds: World[] | null = null
function worldsOnce(): World[] {
  if (worlds) return worlds
  const out: World[] = []
  const seen = new Set<State>()
  play(fresh(), {
    until: (w) => w.s.mode === 'practice',
    known: () => false,
    wrong: wrongOnce(new Map()),
    seen: (w) => {
      if (seen.has(w.s) || !w.s.lesson) return
      seen.add(w.s)
      out.push(w)
    },
  })
  return (worlds = out)
}
/** Each state drawn as the parts draw it at rest (a plant, when given, edits the HTML first). */
function screensOf(plant?: Plant, only?: (s: State) => boolean): { screens: Screen[]; errors: string[]; stepsSeen: Set<string>; screensSeen: Set<string> } {
  const screens: Screen[] = []
  const errors = new Set<string>()
  const stepsSeen = new Set<string>()
  const screensSeen = new Set<string>()
  installFakes()
  try {
    for (const w of worldsOnce()) {
      const s = w.s
      if (only && !only(s)) continue
      const panel = panelAt(w)
      if (panel.by === 'none') continue
      const roots: Screen['roots'] = []
      const add = (what: string, html: string) => roots.push({ what, root: fragment(plant ? plant(html, { s, what }) : html, doc) })
      add(`${panel.by} panel`, panel.html)
      if (s.screen) {
        screensSeen.add(s.screen)
        for (const phone of [true, false]) {
          const st = stageAt(w, phone)
          if (st.error) errors.add(st.error)
          if (st.root) add(`stage ${phone ? 'phone' : 'desktop'}`, st.root.innerHTML)
        }
      } else if (s.step) stepsSeen.add(s.step)
      screens.push({ where: whereOf(w), s, roots, open: s.screen ? foundOpen(s) : guidedOpen(s), now: partNow(s) })
    }
  } finally {
    restore()
  }
  return { screens, errors: [...errors], stepsSeen, screensSeen }
}
function restore() {
  for (const [k, v] of Object.entries(saved)) if (v === undefined) delete g[k]
  else g[k] = v
}

let run: ReturnType<typeof screensOf> | null = null
const runOnce = () => (run ??= screensOf())

beforeAll(() => void runOnce())
afterAll(restore)

/** Known findings: real leaks this sweep finds on the current code, routed to their owner for W6 (src is outside
 *  P-SHOTS). Each is matched exactly, and 'each known finding still happens' fails once it is fixed, so its row goes then.
 *  Never add a row to make a new finding pass: route it to its owner first (the lead's call). */
const KNOWN_FINDINGS: readonly { id: string; owner: string; what: string; match: (finding: string) => boolean }[] = [
  {
    id: 'ARIA-1',
    owner: 'team mo (M-GUIDED, coach.ts card37or38, W-MO-37), learning reviews; fix in W6',
    what: "L10's O2 G5.1: a wrong first try on the marks shows W-MO-37, whose why line says \"So O2 has 2 unpaired electrons\" while the unpaired count is still open (try 1, before the answer try). The card is a status region, so it is announced too. mo-words' coach sweep never renders W-MO-37: its G5.1 cases do not set predictedPaired.",
    match: (f) => /^L10 o2 G5\.1 \[guided panel\] live at .* names the open unpaired 2: "In O2's Lewis structure, every electron is in a pair\. .*So O2 has 2 unpaired electrons/.test(f),
  },
]
const seenKnown = new Set<string>()
const isKnown = (f: string) => {
  const k = KNOWN_FINDINGS.find((x) => x.match(f))
  if (k) seenKnown.add(k.id)
  return !!k
}

describe('the aria sweep: what a screen reader is given names no answer still open (CHECK-AUDIT §5 item 6)', () => {
  it('reaches every guided step and every foundations screen of the lessons, and draws each stage at rest', () => {
    const r = runOnce()
    expect(r.errors).toEqual([])
    expect(r.screens.length).toBeGreaterThan(1500)
    expect(SUB_STEPS.filter((x) => !r.stepsSeen.has(x))).toEqual([])
    const stageScreens = ['F0-0', 'F0-1', 'F0-1i', 'F0-2', 'F0-3', 'F0-3i', 'F0-4', 'F1-1', 'F1-2', 'F1-3', 'F1-4', 'F1-5', 'F1-6', 'F1-I', 'F1-P1', 'F1-P2', 'F1-P3', 'L6-pair', 'F2-1', 'F2-2', 'F2-3', 'F2-L', 'F2-I', 'F2-5', 'F2-6', 'L6-count-atom', 'L6-count-six', 'L7-hold', 'L10-agree']
    expect(stageScreens.filter((x) => !r.screensSeen.has(x))).toEqual([])
  })
  it('reads aria-labels, hidden text and live regions on most screens, and sweeps an open answer on most', () => {
    const r = runOnce()
    const how = new Set(r.screens.flatMap((x) => piecesOf(x).map((p) => p.how)))
    for (const h of ['aria-label', 'sr-text', 'live'] as const) expect(how.has(h), h).toBe(true)
    expect(r.screens.filter((x) => x.open.length).length).toBeGreaterThan(r.screens.length / 2)
  })
  it('no accessible name, description, hidden text, SVG title or live region names an answer still open; no place number marks a choice; no reference to a missing element', () => {
    const found = [...new Set(runOnce().screens.flatMap(findings))].filter((f) => !isKnown(f))
    expect(found.slice(0, 40)).toEqual([])
  })
  it('each known finding still happens (fixed ones leave KNOWN_FINDINGS)', () => {
    for (const f of runOnce().screens.flatMap(findings)) isKnown(f)
    expect(KNOWN_FINDINGS.map((k) => k.id).filter((id) => !seenKnown.has(id))).toEqual([])
  })
})

// ---------------------------------------------------------------------------------------------
// planted faults (tests/fixtures/planted-mo-aria.ts): each one, put into the HTML as the parts draw it, turns the sweep red

/** A fixture's slots, filled from the hand key for the species on screen (mo-giveaway.ts `fillSlots`). */
function slots(s: State, x: string): string {
  const sp = A.speciesOf(s)
  const r = rowOf(sp)
  return sp && r ? fillSlots(x, formula(sp), r) : x
}
const escRe = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** The fixture put into the HTML it names; `landed` counts the drawings it changed. */
function plantOf(f: PlantedAria, landed: { n: number }): Plant {
  return (html, x) => {
    if (!x.what.startsWith(f.into)) return html
    let out = html
    for (const [key, label] of Object.entries(f.relabel ?? {})) out = out.replace(new RegExp(`(<[^>]*${escRe(key)}[^>]*?aria-label=")[^"]*(")`), (_, a: string, b: string) => `${a}${slots(x.s, label)}${b}`)
    if (f.html) out = slots(x.s, f.html) + out
    if (out !== html) landed.n++
    return out
  }
}
const matchesAt = (f: PlantedAria) => (s: State) =>
  (!f.at.lesson || s.lesson === f.at.lesson) && (!f.at.screen || s.screen === f.at.screen) && (!f.at.step || (s.step === f.at.step && !s.screen)) && (!f.at.setup || A.setupOf(s).startsWith(f.at.setup)) && (!f.at.entry || s.entry === f.at.entry)

describe('planted faults (tests/fixtures/planted-mo-aria.ts): the aria sweep catches each', () => {
  it('has a planted fault for each way a screen reader is given text', () => {
    expect(PLANTED.length).toBeGreaterThanOrEqual(10)
  })
  for (const f of PLANTED)
    it(`${f.kind}${f.missed ? ' (known miss)' : ''}`, () => {
      const landed = { n: 0 }
      const r = screensOf(plantOf(f, landed), matchesAt(f))
      expect(r.screens.length, 'the fixture reaches a screen').toBeGreaterThan(0)
      // the plant changed a drawing (a relabel whose target is gone would test nothing)
      expect(landed.n, 'the plant is in the drawn HTML').toBeGreaterThan(0)
      // only findings the plant made count: the same screens drawn without it (a known finding such as ARIA-1 sits on
      // L10's G5.1) must not stand in for the plant
      const before = new Set(screensOf(undefined, matchesAt(f)).screens.flatMap(findings))
      const found = r.screens.flatMap(findings).filter((x) => !before.has(x))
      if (f.missed) expect(found, `pinned known miss: ${f.missed}`).toEqual([])
      else expect(found.length, `${f.kind}: no finding`).toBeGreaterThan(0)
    })
})

// ---------------------------------------------------------------------------------------------
// F0-3i on every setup (the leak this sweep was asked to catch; BUILD-LOG 2026-11-28, M-FOUND design gate r1: the
// orbital along the line was always "p orbital 1 of 3"). The playthrough meets one or two of F0-3i's 24 setups, so
// each is drawn here, on a phone and a desktop, from the store's own actions alone (no mo-play), which is also how this
// block ran on the commit before the fix (P-SHOTS red run).

describe('F0-3i, every setup: each p orbital is named by its place, and no name gives the answer', () => {
  const ORDERS = ['p,s,two-s', 's,p,two-s', 's,two-s,p', 'two-s,s,p', 'p,two-s,s', 'two-s,p,s']
  const setups = ['along', 'across'].flatMap((k) => ORDERS.flatMap((o) => ['+', '-'].map((sign) => `${k}:${o}:${sign}`)))
  const drawn = (setup: string, phone: boolean): El => {
    const base = A.openScreen({ ...A.initialState('lessons'), lesson: 'L0', entry: 'item:shapes-F0-3i' } as State, 'F0-3i')
    const s = { ...base, draft: { ...base.draft, setup: { kind: 'choice', value: setup } } } as State
    const region = () => doc.createElement('div')
    const env = {
      ctx: { actions: A, words: Words, signal: new AbortController().signal, fx: region(), regions: { panel: region(), top: region(), ledger: region(), checks: region(), dock: region() } },
      get: () => s,
      set: () => {},
      answer: () => {},
      tier: () => 'still',
      phone: () => phone,
      ui: { shown: new Set(), cards: new Set(), busy: false, tried: new Set(), openedAt: 0, picked: null },
      repaint: () => {},
      wait: () => Promise.resolve(),
    } as unknown as Env
    const host = doc.createElement('div')
    installFakes()
    try {
      const st = createL0(env)
      st.build(host as unknown as HTMLElement, s)
      st.stop()
    } finally {
      restore()
    }
    return host
  }
  it('draws the three p orbitals on all 24 setups', () => {
    for (const setup of setups) expect(drawn(setup, true).querySelectorAll('[data-p]').length, setup).toBe(3)
  })
  it('no place number marks a p orbital, and no name or hidden text says an axis letter', () => {
    const found: string[] = []
    for (const setup of setups)
      for (const phone of [true, false]) {
        const root = drawn(setup, phone)
        for (const m of misplacedOrdinals(root)) found.push(`${setup} ${phone ? 'phone' : 'desktop'}: ${m}`)
        for (const p of readerPieces(root).pieces) if (KIND.axes.re.test(p.text)) found.push(`${setup} ${phone ? 'phone' : 'desktop'}: ${p.how} "${p.text}" names an axis letter`)
      }
    expect(found.slice(0, 20)).toEqual([])
  })
})
