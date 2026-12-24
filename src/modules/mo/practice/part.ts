// The practice part (M-PRACTICE, W5; plan C-practice/practice.md §6, §7, §9.1, §11; terms-and-nav.md §9.4): the Practice
// tab's first screen, the sheet picker and the exercise sheet (this file), the series sheets and the quiz (quiz.ts).
// The rules are pure (sheet.ts, deck.ts, series.ts); this file keeps the screen in memory, writes the sheet into the
// store so M-DIAG's board draws it (diagram/model.ts practiceBoard), paints the panel and the check strip, and saves
// the finished ids through the store's solved list (the map part's onSolved, lead ruling 1). Every press is a real
// control with `data-px`; the practice part never acts on another part's `data-act`.
import { fill, levelText, moKey, type Fill, type LevelId, type OrbitalKey } from '../../../chem/mo'
import { celebrate } from '../../../kit/celebrate'
import { coachHtml } from '../../../kit/coach'
import { orbHtml } from '../../../kit/greek'
import { esc, fb, ICON } from '../../../kit/html'
import { atomBall as ball } from '../diagram/glyphs'
import type { BallSym } from '../../../theme/balls'
import { motion } from '../../../theme/tokens'
import type { State } from '../actions'
import { formula } from '../coach'
import { boardCue, boardCueFrame } from '../diagram/part'
import { miniPicks } from '../diagram/mini'
import { definePart, type PartCtx } from '../plug'
import { decorateHtml, makeRich } from '../terms'
import { ms } from '../timing'
import { markup, type WordId } from '../words'
import { type Shown } from './cards'
import { lessonOfAsk, type Ask } from './items'
import { EXERCISE_SETS, has, knownOf, lessonTitle, nextSet, openRows, openSets, openSheets, PRACTICE_OPENS, savedPractice, SERIES_SHEETS, seriesOpen, sp, type Known, type PartNo } from './pool'
import { createQuiz, type QuizUi } from './quiz'
import { createRightMoment, readPause, type RightMoment } from './right'
import * as X from './sheet'
import { setPracticeStatus } from './status'
import { ALL_PRACTICE_WORDS, ph, pt, type PracticeWordId } from './words'

// ---------------------------------------------------------------------------------------------
// what the tab shows

export type SheetView = {
  kind: 'sheet'
  sheet: X.Sheet
  /** The part the phone has open (the desktop shows every part). */
  focus: PartNo | null
  /** The card or right line each part shows now. */
  cards: Partial<Record<PartNo, Shown>>
  right: Partial<Record<PartNo, string>>
  /** The line under the bond order box after an entry that is not a try (§6.2). */
  note: string | null
  /** The configuration being built (part 6). */
  terms: { level: LevelId; count: number | null }[]
  supAt: number
  /** The strip's verdict on the last check of the board (§6.3), cleared by any move. */
  chips: { lowest: 'wait' | 'right' | 'wrong'; one: 'wait' | 'right' | 'wrong' }
  /** When the finish was drawn (Next ignores presses for 400 ms from then). */
  doneAt: number | null
  /** The part answered last: its why-line or its handed-over card stays in view until another part is answered. */
  last: PartNo | null
}
export type Screen = { kind: 'home' } | { kind: 'picker' } | SheetView | { kind: 'other'; name: string }

const PART_NAME: Record<PartNo, PracticeWordId> = { 1: 'w.sheet.part.1', 2: 'w.sheet.part.2', 3: 'w.sheet.part.3', 4: 'w.sheet.part.4', 5: 'w.sheet.part.5', 6: 'w.sheet.part.6', 7: 'w.sheet.part.7' }
/** The store's sub-step for a part (terms and the board read it; practice/status.ts carries the union). */
const STEP_OF: Record<PartNo, State['step']> = { 1: 'G1b', 2: 'G2', 3: 'G3', 4: 'G4.3', 5: 'G5.1', 6: 'G6', 7: 'G3c.move' }
const ORB_NAME = /[σπ]\*?[12][sp]/g
const supRange = (level: string): number[] => (level.startsWith('pi') ? [1, 2, 3, 4] : [1, 2])

export function createPracticePart() {
  let ctx: PartCtx
  let screen: Screen = { kind: 'home' }
  let queue = X.freshQueue()
  let everything = false
  let writing = false
  let rich = makeRich()
  let moment: RightMoment | null = null
  let quiz: QuizUi | null = null
  let live: HTMLElement | null = null
  /** What the press that answered asks the right moment to play on, after the paint. */
  let pending: { sel: string; kind: 'right' | 'given' } | null = null
  /** A sheet saved at its finish, for the place (a reload lands back on the picker with it ticked). */
  let lastSaved: string | null = null
  /** The sheet and part the phone panel was last scrolled to. */
  let pinned = ''
  /** Until when what leads on waits for a why-line and its read pause (M-RIGHT's rule), and its timer. */
  let heldUntil = 0
  /** The board's fill demo ran on the last cue frame (its next frame clears it). */
  let demoLive = false
  let holdTimer = 0
  const HELD = '[data-k^="pin-"], [data-k^="pchk-"], .mo-pminis, [data-k^="pch-"], [data-k^="pwell-"], [data-k^="pfb-"], [data-px="next"], [data-px="qnext"], [data-px="snext"], [data-k^="qc-"], [data-k^="qt-"], [data-k^="qtb-"], .mo-ppicks, .mo-pstack, [data-k^="qsb-"], [data-k^="sbo-"], [data-px="srank"], .mo-pboard .mo-plevel'
  /** What leads on waits for the why-line `line` (the next part's controls, Next). */
  function hold(line: string) {
    const wait = readPause(line, st().tier)
    heldUntil = performance.now() + wait
    window.clearTimeout(holdTimer)
    if (wait > 0) holdTimer = window.setTimeout(() => {
      applyHold()
      place()
      ctx.cue.wake()
    }, wait)
  }
  function applyHold() {
    const on = performance.now() < heldUntil
    for (const el of ctx.root.querySelectorAll<HTMLElement>(HELD)) {
      if (on) el.dataset.held = '1'
      else delete el.dataset.held
    }
  }

  const st = () => ctx.store.getState()
  const desktop = () => window.matchMedia('(min-width: 881px)').matches
  const known = (): Known => knownOf(st().solved, everything)
  const say = (plain: string) => decorateHtml(rich(plain), markup)
  const sayIn = (plain: string, seen: Set<string>) => decorateHtml(rich(plain, seen), markup)
  const lbl = (plain: string) => markup(plain).replace(ORB_NAME, (n) => `<span class="mo-lorb" data-orb="${n}">${orbHtml(n)}</span>`)
  // the key value is escaped: a part's value is markup (an orbital name), and a quote in it would end the attribute
  const piece = (k: string, inner: string, cls = '', kv?: string) => `<div class="mo-piece ${cls}" data-k="${k}"${kv !== undefined ? ` data-kv="${esc(kv)}"` : ''}>${inner}</div>`
  /** R4: the head band's bubbles (kit .mb-bubbles). */
  const BUBBLES = '<span class="mb-bubbles mo-hbub" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
  const para = (k: string, inner: string, cls = '') => `<p class="mo-piece ${cls}" data-k="${k}">${inner}</p>`
  const btn = (px: string, v: string, label: string, cls = 'mb-btn mb-btn-soft', extra = '') => `<button type="button" class="${cls}" data-px="${px}" data-v="${v}" ${extra}>${label}</button>`
  const announce = (text: string) => {
    if (!live) return
    live.textContent = ''
    live.textContent = text
  }

  // -------------------------------------------------------------------------------------------
  // the store: the sheet as the board and the term rules read it

  function sync() {
    const s = st()
    let next: State
    if (screen.kind === 'sheet') {
      const sh = screen.sheet
      const fillOpen = X.partOpen(sh, 3)
      const step = fillOpen ? 'G3' : X.asked(sh, 1) && !X.settled(sh, 1) ? 'G1b' : (STEP_OF[screen.focus ?? X.firstOpen(sh) ?? 4] ?? 'G4.3')
      const answers: Record<string, State['answers'][string]> = {}
      const rec = { tries: 0, right: true, answer: null, given: false }
      if (X.settled(sh, 1)) answers.G1b = rec
      if (X.settled(sh, 2)) answers.G2 = rec
      if (X.settled(sh, 3)) answers.G3 = rec
      if (X.settled(sh, 4)) answers['G4.3'] = rec
      next = { ...s, mode: 'practice', lesson: null, set: null, entry: sh.key, species: sh.key, member: null, screen: null, step, answers, predictions: {}, masked: [] }
      setPracticeStatus(next, { open: X.openKinds(sh), species: [sh.key] })
    } else {
      next = { ...s, mode: 'practice', lesson: null, set: null, entry: null, species: null, member: null, screen: null, step: null, answers: {}, predictions: {}, masked: [], board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 }, history: [] }
      if (screen.kind === 'other' && quiz) quiz.status(next)
    }
    writing = true
    ctx.store.set(next)
    writing = false
  }

  /** The board for a new sheet: empty, the bank holding the species' electrons once the fill opens. */
  function resetBoard(key: string | null, bank = 0) {
    writing = true
    ctx.store.set({ ...st(), board: { placed: {}, owner: {}, marks: [], selected: null, bank }, history: [] })
    writing = false
    void key
  }
  /** The fill handed over (§6.9 "given"): the right fill as the app's electrons. */
  function giveFill(key: string) {
    const f = fill(sp(key)).fill
    let s = { ...st(), board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 }, history: [] } as State
    for (const [k, spins] of Object.entries(f)) for (let i = 0; i < (spins?.length ?? 0); i++) s = ctx.actions.addElectron(s, k as OrbitalKey, 'app')
    writing = true
    ctx.store.set({ ...s, board: { ...s.board, bank: 0 } })
    writing = false
  }

  // -------------------------------------------------------------------------------------------
  // the first screen (terms-and-nav §9.4)

  function homeHtml(): string {
    const k = known()
    const saved = savedPractice(st().solved)
    const open = has(k, PRACTICE_OPENS)
    const sheets = openSheets(k)
    const done = sheets.filter((x) => saved.done.has(x)).length
    const again = sheets.filter((x) => saved.due.has(x)).length
    const rows = openRows(k)
    const rowsKnown = rows.filter((r) => saved.known.has(r)).length
    const series = SERIES_SHEETS.filter((x) => saved.series.has(x.id)).length
    const row = (id: string, name: PracticeWordId, sub: PracticeWordId, count: string, locked: boolean, extra = '') =>
      `<button type="button" class="mo-piece mo-prow" data-k="row-${id}" data-px="open" data-v="${id}" data-locked="${locked ? 1 : 0}"${locked ? '' : ` data-cue="next"`}><span class="mo-prow-n">${h(name)}</span><span class="mo-prow-s">${lbl(pt(sub))}</span><span class="mo-prow-c" data-kv="${count}">${count}</span>${extra}${locked ? `<span class="mo-prow-lock" aria-label="${esc(ctx.words.text('w.nav.lock.aria'))}">${ICON.cross}</span>` : ''}</button>`
    const lines: string[] = []
    const top = `<h2 class="mo-piece" data-k="ph">${h('w.practice.title')}</h2>`
    if (!open) {
      lines.push(para('plock', ctx.words.html('w.nav.lock.practice')), piece('plock-b', `<button type="button" class="mb-btn mb-btn-main" data-px="lesson" data-v="L4" data-cue="next">${ctx.words.html('w.nav.lock.practice.btn')}</button>`))
    } else {
      lines.push(para('phow', h('w.practice.howto'), 'mo-small'))
      lines.push(row('sheets', 'w.practice.row.sheets', 'w.practice.row.sheets.sub', pt('w.practice.count.sheets', { k: done, total: sheets.length }), false, again ? `<span class="mo-prow-a">${h('w.practice.count.again', { k: again })}</span>` : ''))
      lines.push(row('series', 'w.practice.row.series', 'w.practice.row.series.sub', pt('w.practice.count.series', { k: series }), !seriesOpen(k)))
      lines.push(row('quiz', 'w.practice.row.quiz', 'w.practice.row.quiz.sub', pt('w.practice.count.quiz', { k: rowsKnown, total: rows.length }), false))
      lines.push(piece('pevery', `<label class="mo-pevery"><input type="checkbox" data-px="everything"${everything ? ' checked' : ''}> ${h('w.practice.everything')}</label>${everything ? `<span class="mo-small">${h('w.practice.everything.on')}</span>` : ''}`, '', `${everything}`))
    }
    lines.push(piece('plessons', btn('lessons', '', h('w.practice.lessons'), 'mb-btn mb-btn-quiet mo-plink')))
    const lede = open ? para('plede', say(pt('w.practice.lede')), 'mo-lede') : ''
    // R4: a desktop's home has the grape head (the title and the lede), as the map's
    if (desktop()) return `<header class="mb-head mo-phead">${BUBBLES}<div>${top}${lede}</div></header><div class="mo-scroll mo-practice" data-k="p-home">${lines.join('')}</div>`
    return `<div class="mo-scroll mo-practice" data-k="p-home">${top}${lede}${lines.join('')}</div>`
  }
  const h = (id: PracticeWordId, slots: Record<string, string | number> = {}) => ph(id, slots)

  // -------------------------------------------------------------------------------------------
  // the picker (§2.5, §2.6)

  function pickerHtml(): string {
    const k = known()
    const saved = savedPractice(st().solved)
    const lines: string[] = [piece('pback', btn('home', '', `‹ ${h('w.practice.back')}`, 'mb-btn mb-btn-quiet mo-plink')), `<h2 class="mo-piece" data-k="pkh">${h('w.sheet.picker.title')}</h2>`]
    const sets = openSets(k)
    if (!sets.length) {
      const ns = nextSet(k)
      if (ns) lines.push(para('pnone', h('w.sheet.picker.none', { N: ns.opens, title: lessonTitle(ns.opens) })))
    }
    for (const set of sets) {
      lines.push(`<h3 class="mo-piece mo-pset" data-k="set-${set.id}">${h(`w.sheet.set.${set.id}` as PracticeWordId)}</h3>`)
      const buttons = set.keys
        .map((key) => {
          const state = saved.clean.has(key) ? 'done' : saved.due.has(key) ? 'again' : 'open'
          const mark = state === 'done' ? ICON.check : ''
          const word = state === 'done' ? h('w.sheet.picker.done') : state === 'again' ? h('w.sheet.picker.again') : ''
          return `<button type="button" class="mb-btn mb-btn-soft mo-pspecies" data-px="sheet" data-v="${key}" data-state="${state}" aria-label="${markup(formula(sp(key))).replace(/<[^>]+>/g, '')}${word ? `, ${word}` : ''}">${mark}<span class="mo-pspecies-f">${markup(formula(sp(key)))}</span></button>`
        })
        .join('')
      lines.push(piece(`setb-${set.id}`, `<div class="mo-pspecies-row">${buttons}</div>`))
    }
    const ns = nextSet(k)
    if (ns && sets.length) lines.push(para('pmore', h('w.sheet.set.more', { N: ns.opens, title: lessonTitle(ns.opens) }), 'mo-small'))
    return `<div class="mo-scroll mo-practice" data-k="p-picker">${lines.join('')}</div>`
  }

  // -------------------------------------------------------------------------------------------
  // the sheet (§6.1 to §6.9)

  function openSheetFor(key: string) {
    const sheet = X.openSheet(key, known())
    screen = { kind: 'sheet', sheet, focus: X.firstOpen(sheet), cards: {}, right: {}, note: null, terms: [], supAt: -1, chips: { lowest: 'wait', one: 'wait' }, doneAt: null, last: null }
    resetBoard(key)
    afterChange(true)
  }

  function partState(v: SheetView, p: PartNo): 'done' | 'given' | 'open' | 'wait' | 'filled' {
    const sh = v.sheet
    if (sh.modes[p] === 'filled') return 'filled'
    if (X.settled(sh, p)) return X.recordsOf(sh, p).some((r) => r.state === 'given') ? 'given' : 'done'
    return X.partOpen(sh, p) ? 'open' : 'wait'
  }
  /** Which parts show their controls: every open part on desktop, the open one the student chose on a phone. */
  // R4 (MO rethink, DIRECTION §3.4 Practice): one open part at a time on a desktop too, the one in focus or else the
  // first open one, so its Check is the panel's one main action
  const oneOpen = (v: SheetView): PartNo | undefined => (v.focus && partState(v, v.focus) === 'open' ? v.focus : X.PART_ORDER.find((p) => v.sheet.modes[p] !== 'hidden' && partState(v, p) === 'open'))
  const expanded = (v: SheetView, p: PartNo) => partState(v, p) === 'open' && (desktop() ? oneOpen(v) === p : v.focus === p)

  function headHtml(key: string): string {
    const s = sp(key)
    // the back link and the formula are one compact head, pinned at the panel's top on a phone (§6.7)
    return piece('shead', `${btn('picker', '', `‹ ${h('w.practice.back')}`, 'mb-btn mb-btn-quiet mo-plink')}<div class="mo-psheet-h"><span class="mo-psheet-f">${markup(formula(s))}</span><span class="mo-psheet-n">${lbl(X.nameLine(key).replace(/^[^:]+: /, ''))}</span></div>`, 'mo-psheet-head')
  }

  function partValue(v: SheetView, p: PartNo): string {
    const recs = X.recordsOf(v.sheet, p)
    if (v.sheet.modes[p] === 'filled') return lbl(X.summary(v.sheet).find((x) => x.part === 2)!.value)
    if (!X.settled(v.sheet, p)) return ''
    if (p === 3) return ''
    if (p === 7) return lbl(X.summary(v.sheet).find((x) => x.part === 7)!.value)
    return recs.map((r) => lbl(X.valueText(v.sheet, p, r))).join(', ')
  }

  function partHeader(v: SheetView, p: PartNo): string {
    const state = partState(v, p)
    const period1 = fill(sp(v.sheet.key)).order === '1s'
    const name = p === 1 && period1 ? h('w.sheet.part.1.p1') : h(PART_NAME[p])
    const mark = state === 'done' ? ICON.check : state === 'given' ? ICON.check : ''
    const waits = state === 'wait' ? X.waitsFor(v.sheet, p).filter((q) => !X.settled(v.sheet, q)) : []
    const aria = waits.length ? ` aria-describedby="pw-${p}"` : ''
    const waitText = waits.length ? `<span class="mo-sr" id="pw-${p}">${h('w.sheet.wait.aria', { part: pt(PART_NAME[waits[0]!]) })}</span>` : ''
    const value = partValue(v, p)
    return `<button type="button" class="mo-pp-h" data-px="focus" data-v="${p}" data-state="${state}"${aria} aria-expanded="${expanded(v, p)}"><span class="mo-pp-mark" data-state="${state}">${mark}</span><span class="mo-pp-name">${name}</span>${value ? `<span class="mo-pp-val">${value}</span>` : ''}${waitText}</button>`
  }

  /** Hidden phone sheets, by card key (the handle hides one, its tab shows it again). */
  let sheetHidden: string | null = null
  /** A coach card as the phone's top sheet (practice.md §6.7, the guided panel's sheet CSS, steps-g1-g3.md §1.2 rule 6):
   *  `always` hangs it from the top bar at every phone height, with a 44 px handle that hides it and a tab that shows it
   *  again; `short` (the fill, whose answer is on the board) only under 600 px tall. Desktop keeps it in the panel. */
  function sheetCard(html: string, k: string, sheet: 'always' | 'short'): string {
    if (sheet === 'always' && sheetHidden === k) return `<button type="button" class="mo-piece mo-sheet-tab" data-k="${k}-tab" data-px="csheet" data-v="show">${ctx.words.html('w.sheet.show')}</button>`
    const handle = sheet === 'always' ? `<button type="button" class="mo-sheet-h" data-px="csheet" data-v="hide" aria-label="${ctx.words.text('w.sheet.hide')}"><svg viewBox="0 0 20 12" aria-hidden="true"><path d="M3 9l7-6 7 6"/></svg></button>` : ''
    return html.replace(/^<div class="([^"]*)" data-k="([^"]*)"/, `<div class="$1" data-k="$2" data-sheet="${sheet}"`).replace(/<\/div>$/, `${handle}</div>`)
  }

  function cardHtml(v: SheetView, p: PartNo, c: Shown, picture = ''): string {
    const lines = c.lines.filter((x) => x.trim())
    const seen = new Set<string>()
    const [lead = '', why = ''] = lines
    const ask = lines.slice(2).join(' ')
    const html = coachHtml({ lead: sayIn(lead, seen), why: sayIn(why, seen), ask: sayIn(ask, seen) }, (x) => x, () => '')
    const tries = X.recordsOf(v.sheet, p).reduce((a, r) => a + r.tries, 0)
    // the picture sits inside the card's box (wrong-answers.md "Pictures")
    const withPic = picture ? html.replace(/<\/div>\s*$/, `${picture}</div>`) : html
    // the fill's card stays in the panel at every height: hung over the board it covers the orbitals the student taps
    // (§6.7 asks for the sheet under 600 px tall; check-mo practice at 320x568 pressed the card instead of π*2p)
    const k = `pc-${p}-${tries}`
    const box = `<div class="mo-piece mo-coach mo-pcoach" data-k="${k}" data-card="${c.id}">${withPic}</div>`
    return p === 3 ? box : sheetCard(box, k, 'always')
  }

  /** The count picture on a part 1 miss (§9.1; Lewis totalCoach): one ball per atom with what it brings, a row for the
   *  charge; the sums on the second miss, the total on the third. */
  function countPicture(key: string, tries: number): string {
    const s = sp(key)
    const el = s.atoms[0]
    const f = fill(s)
    const v = (f.electrons + s.charge) / 2
    const atom = () => `<span class="mo-pcp-atom"><span class="mb-ball" data-el="${el}">${el}</span><span>${tries >= 2 ? h('w.pc.pic.atom', { v }) : ''}</span></span>`
    const charge = s.charge === 0 ? '' : `<span class="mo-pcp-q">${h('w.pc.pic.charge', { q: `${Math.abs(s.charge)}${s.charge > 0 ? '+' : '−'}` })}${tries >= 2 ? ` · ${h(s.charge > 0 ? 'w.pc.pic.charge.take' : 'w.pc.pic.charge.add', { k: Math.abs(s.charge) })}` : ''}</span>`
    const total = tries >= 3 ? `<span class="mo-pcp-t">${h('w.pc.pic.total', { n: f.electrons })}</span>` : ''
    return `<div class="mo-pcp" aria-hidden="true">${atom()}${atom()}${charge}${total}</div>`
  }
  /** The order-free picture on a part 4 miss (§9.1, M-0010): two boxes of orbital names in one fixed order, never energy
   *  order; each box's total from the second miss. */
  function boxesPicture(key: string, tries: number): string {
    const f = fill(sp(key))
    const p1 = f.order === '1s'
    const b = p1 ? ['σ1s'] : ['σ2s', 'σ2p', 'π2p']
    const a = p1 ? ['σ*1s'] : ['σ*2s', 'σ*2p', 'π*2p']
    const box = (title: PracticeWordId, names: string[], n: number) =>
      `<div class="mo-pbox"><span class="mo-pbox-t">${h(title)}</span><span class="mo-pbox-c">${names.map((x) => `<span class="mo-pchip">${lbl(x)}</span>`).join('')}</span>${tries >= 2 ? `<span class="mo-pbox-n">${h('w.practice.coach.box.total', { k: n })}</span>` : ''}</div>`
    return `<div class="mo-pboxes" aria-hidden="true">${box('w.practice.coach.box.b', b, f.bonding)}${box('w.practice.coach.box.a', a, f.antibonding)}</div>`
  }

  function controlHtml(v: SheetView, p: PartNo): string {
    const sh = v.sheet
    const key = sh.key
    const s = sp(key)
    const S = formula(s)
    const r = X.askAt(sh, p)
    if (!r) return ''
    const live = `data-kv=""`
    // a how-to line from the lesson words (w.g...) or practice's own; typed, so an id neither list has fails tsc
    const how = (id: WordId | PracticeWordId) => para(`ph-${p}-${id}`, say(id in ALL_PRACTICE_WORDS ? pt(id as PracticeWordId) : ctx.words.text(id as WordId)), 'mo-small mo-how')
    const choices = (vals: { value: string; label: string }[], ask: string) =>
      `<div class="mo-choices mo-piece" data-k="pch-${p}-${ask}" data-kv="">${vals
        .map((c, i) => `<button type="button" class="mb-btn mb-btn-soft mo-choice" data-px="pick" data-p="${p}" data-v="${c.value}" data-cue="choice:${c.value}" aria-keyshortcuts="${i + 1}" data-state="${r.last === c.value ? 'wrong' : ''}">${lbl(c.label)}${r.last === c.value ? `<span class="mo-wrongx" aria-hidden="true">${ICON.cross}</span>` : ''}</button>`)
        .join('')}</div>`
    switch (r.ask.kind) {
      case 'valence': {
        const period1 = fill(s).order === '1s'
        return [
          para(`pq-${p}`, say(pt(period1 ? 'w.sheet.1.prompt.p1' : 'w.sheet.1.prompt', { S }))),
          piece(`pin-${p}`, `<input class="mo-num" type="text" inputmode="numeric" maxlength="2" data-px-in="${p}" data-cue="stepper:total" aria-label="${pt(period1 ? 'w.sheet.1.prompt.p1' : 'w.sheet.1.prompt', { S }).replace(/\^/g, '')}">${btn('check', String(p), h('w.sheet.1.btn'), 'mb-btn mb-btn-main', 'data-cue="check"')}`, 'mo-pnumrow', ''),
        ].join('')
      }
      case 'order': {
        const two = r.ask.choices!.length === 2
        const row = Math.min(390, (ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll')?.clientWidth ?? 358) - 32)
        const state: Record<string, 'idle' | 'wrong'> = {}
        if (r.last) state[r.last === 'p2' ? 'mixed' : r.last] = 'wrong'
        let picks = miniPicks(ctx.words, { phone: !desktop(), faded: false, state, row })
        if (two) picks = picks.replace(/<button[^>]*data-order="unmixed"[\s\S]*?<\/button>/, '')
        const labels = (two ? ['w.sheet.2.choice.1s', 'w.sheet.2.choice.p2'] : ['w.sheet.2.choice.1s', 'w.sheet.2.choice.pi', 'w.sheet.2.choice.sigma']).map((x) => `<span>${lbl(pt(x as PracticeWordId))}</span>`).join('')
        return [para(`pq-${p}`, say(pt('w.sheet.2.prompt', { S }))), how(two ? 'w.sheet.2.howto.two' : 'w.sheet.2.howto'), `<div class="mo-piece mo-pminis" data-k="pminis-${p}" data-kv="" data-two="${two ? 1 : 0}">${picks}<div class="mo-pmini-l">${labels}</div></div>`].join('')
      }
      case 'fill':
        return [para(`pq-${p}`, say(pt('w.sheet.3.prompt', { S }))), how('w.g3.howto.drag'), how('w.g3.howto.off'), piece(`pfb-${p}`, btn('fill', '3', h('w.sheet.3.btn'), 'mb-btn mb-btn-main', 'data-cue="check"'))].join('')
      case 'bo':
        return [
          para(`pq-${p}`, say(pt('w.sheet.4.prompt', { S }))),
          piece(`pin-${p}`, `<input class="mo-num" type="text" inputmode="decimal" maxlength="6" data-px-in="${p}" data-cue="stepper:bond-order" aria-label="${pt('w.sheet.4.prompt', { S }).replace(/\^/g, '')}">${btn('check', String(p), h('w.sheet.4.btn'), 'mb-btn mb-btn-main', 'data-cue="check"')}`, 'mo-pnumrow', ''),
          // how to type a half shows from the start (its examples leave out this sheet's own bond order, P-01); a
          // typed miss puts its own line in its place (design gate r1)
          v.note ? para(`pnote-${p}`, say(v.note), 'mo-small mo-pnote') : para(`pfmt-${p}`, say(X.formatLine(sh, 'format')), 'mo-small mo-how'),
        ].join('')
      case 'unpaired':
        return [para(`pq-${p}`, say(pt('w.sheet.5.prompt', { S }))), piece(`pin-${p}`, `<input class="mo-num" type="text" inputmode="numeric" maxlength="2" data-px-in="${p}" data-cue="stepper:unpaired" aria-label="${pt('w.sheet.5.prompt', { S }).replace(/\^/g, '')}">${btn('check', String(p), h('w.sheet.5.btn'), 'mb-btn mb-btn-main', 'data-cue="check"')}`, 'mo-pnumrow', '')].join('')
      case 'magnetism':
        return [para(`pq-${p}b`, say(pt('w.sheet.5.prompt2', { S }))), choices([{ value: 'paramagnetic', label: pt('w.sheet.5.choice.para') }, { value: 'diamagnetic', label: pt('w.sheet.5.choice.dia') }], 'mag')].join('')
      case 'config': {
        const terms = v.terms
        const chips = terms.map((x, i) => `<span class="mo-term" data-cue="chip:${i}">(${lbl(levelText(x.level))})<button type="button" class="mo-sup" data-px="sup" data-v="${i}" data-cue="sup:${i}" aria-label="${ctx.words.text('w.g6.aria.sup.masked', { orb: levelText(x.level) })}">${x.count ?? '?'}</button></span>`).join('')
        const used = new Set(terms.map((x) => x.level))
        const supFor = v.supAt >= 0 && terms[v.supAt] ? terms[v.supAt] : terms.find((x) => x.count === null)
        const nums = supFor ? `<div class="mo-nums">${supRange(supFor.level).map((n) => `<button type="button" class="mo-num-b" data-px="supn" data-v="${n}">${n}</button>`).join('')}</div>` : ''
        const tray = `<div class="mo-g6tray">${ctx.actions.G6_TRAY.map((l) => `<button type="button" class="mo-g6trayl" data-px="term" data-v="${l}" aria-pressed="${used.has(l)}"${used.has(l) ? ' data-used="1"' : ''}>${lbl(levelText(l))}</button>`).join('')}</div>`
        const written = terms.reduce((a, x) => a + (x.count ?? 0), 0)
        const liveLine = `<p class="mo-small">${lbl(ctx.words.text('w.g6.live', { w: written, n: fill(s).electrons }))}</p>`
        const well = `<div class="mo-well" data-cue="well">${chips || '&nbsp;'}<button type="button" class="mo-back-key" data-px="back" data-v="" data-cue="backspace" aria-label="${ctx.words.html('w.g6.aria.backspace')}">⌫</button></div>`
        const check = btn('check', String(p), ctx.words.html('w.g6.btn.check'), 'mb-btn mb-btn-main', 'data-cue="check"')
        const head = [para(`pq-${p}`, say(pt('w.sheet.6.prompt', { S }))), how('w.g6.howto.add'), how('w.g6.howto.number')]
        // Check is pinned in the foot (PM ruling A1: the only way to answer must be on screen when the part opens). On a
        // phone the foot also holds the orbital row (or the number keys while a term waits for its number) and the count,
        // as guided G6's dock does: in the scroll they sat under the pinned Check and the board (W6 design review blocker
        // 5, at 390x664, 375x548 and 320x568)
        if (!desktop()) return [...head, piece(`pwell-${p}`, well, '', ''), piece(`pchk-${p}`, `${supFor ? nums : tray}<div class="mo-pg6row">${liveLine}${check}</div>`, 'mo-pfootchk mo-pg6foot', '')].join('')
        return [...head, piece(`pwell-${p}`, `${well}${nums}${tray}${liveLine}`, '', ''), piece(`pchk-${p}`, check, 'mo-pfootchk', '')].join('')
      }
      case 'move': {
        const ch = X.recordsOf(sh, 7)[0]!.ask
        const e = sp(key)
        const to = { atoms: e.atoms, charge: e.charge - ch.delta! }
        const prompt = pt(ch.delta === 1 ? 'w.sheet.7.prompt.add' : 'w.sheet.7.prompt.take', { S, S2: formula(to) })
        return [para(`pq-${p}`, say(prompt)), para(`ph-${p}-k`, h('w.quiz.howto.choice', { k: r.ask.choices!.length }), 'mo-small mo-how'), choices(r.ask.choices!.map((c) => ({ value: c.value, label: levelText(c.value as LevelId) })), 'move')].join('')
      }
      case 'dir':
        return [para(`pq-${p}b`, say(pt('w.sheet.7.prompt2'))), choices([{ value: 'up', label: pt('w.sheet.7.choice.up') }, { value: 'down', label: pt('w.sheet.7.choice.down') }, { value: 'same', label: pt('w.sheet.7.choice.same') }], 'dir')].join('')
      default:
        void live
        return ''
    }
  }

  function sheetHtml(v: SheetView): string {
    const sh = v.sheet
    // R4: a desktop's sheet head sits on the grape band above the scroll
    const out: string[] = desktop() ? [] : [headHtml(sh.key)]
    for (const p of X.PART_ORDER) {
      if (sh.modes[p] === 'hidden') continue
      const state = partState(v, p)
      // a part's row is one box whose mark and value change in place (an empty key): a right answer no longer makes
      // every row it touches leave and arrive again with bubbles (design gate r1); the answer's own moment marks it
      out.push(piece(`pp-${p}`, partHeader(v, p), `mo-pp mo-pp-${state}`, ''))
      if (state === 'filled') {
        const s = sp(sh.key)
        const f = fill(s)
        // the filled-in diagram's line; the small sheet's states the count, so it waits for part 1 (§6.1)
        const line = f.order === '1s' ? pt('w.sheet.2.pre.p1') : f.electrons <= 4 ? (X.settled(sh, 1) ? (f.electrons === 1 ? pt('w.sheet.2.pre.set2.one', { S: formula(s) }) : pt('w.sheet.2.pre.set2', { S: formula(s), n: f.electrons })) : '') : ctx.words.text('w.l8.g2.filled', { S: formula(s) })
        if (line) out.push(para(`pfill-${p}`, say(line), 'mo-small mo-pp-line'))
        continue
      }
      if (v.right[p] && (v.last === p || state === 'open')) out.push(`<div class="mo-piece mo-pright" data-k="pr-${p}">${fb(v.right[p], 'good', (t) => say(t))}</div>`)
      if (expanded(v, p)) out.push(controlHtml(v, p))
      const card = v.cards[p]
      if (card && (state === 'open' || (state === 'given' && v.last === p))) {
        const tries = X.recordsOf(sh, p).reduce((a, r) => a + r.tries, 0)
        const pic = p === 1 ? countPicture(sh.key, tries) : p === 4 ? boxesPicture(sh.key, tries) : ''
        const ask = X.recordsOf(sh, p).find((r) => r.tries > 0)?.ask
        out.push(cardHtml(v, p, card, pic + (ask ? lessonLink(ask) : '')))
      }
    }
    if (sh.done) {
      const rows = X.summary(sh)
        .map((x) => `<div class="mo-pdone-r${x.part === 6 || x.part === 7 ? ' mo-pdone-wide' : ''}"><span class="mo-pdone-l">${lbl(x.label)}</span><span class="mo-pdone-v">${lbl(x.value)}</span></div>`)
        .join('')
      out.push(piece('pdone', `<p class="mo-pdone-h">${lbl(pt('w.sheet.done.title', { S: formula(sp(sh.key)) }))}</p><div class="mo-pdone-g">${rows}</div>`, 'mo-pdone'))
      out.push(piece('pnext', btn('next', '', h('w.sheet.next'), 'mb-btn mb-btn-main mo-foot', 'data-cue="next"'), 'mo-footrow'))
    }
    if (desktop()) return `<header class="mb-head mo-phead">${BUBBLES}${headHtml(sh.key)}</header><div class="mo-scroll mo-practice mo-psheet" data-k="p-sheet">${out.join('')}</div>`
    return `<div class="mo-scroll mo-practice mo-psheet" data-k="p-sheet">${out.join('')}</div>`
  }

  // -------------------------------------------------------------------------------------------
  // the check strip (§6.4 strip row): count only while part 1 is open, rule chips that wait for "Check the diagram"

  function chipsHtml(v: SheetView): string {
    const sh = v.sheet
    const s = st()
    const placed = Object.values(s.board.placed).reduce((a, e) => a + (e?.length ?? 0), 0)
    const n = fill(sp(sh.key)).electrons
    const chip = (k: string, state: string, name: string, value = '') =>
      `<li class="mo-chip mo-piece" data-k="pchip-${k}" data-chip="${k}" data-state="${state}">${state === 'right' ? ICON.check : '<svg class="mo-ring" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="8"/></svg>'}<span class="mo-chip-t"><span class="mo-chip-n">${lbl(name)}</span>${value ? `<span class="mo-chip-v">${lbl(value)}</span>` : ''}</span></li>`
    if (X.settled(sh, 3)) {
      const bo = X.settled(sh, 4) ? lbl(X.valueText(sh, 4, X.recordsOf(sh, 4)[0]!)) : ctx.words.text('w.check.masked')
      const mag = X.settled(sh, 5) ? X.valueText(sh, 5, X.recordsOf(sh, 5)[1]!) : ctx.words.text('w.check.masked')
      return [chip('done', 'right', pt('w.sheet.3.check.done')), chip('bo', X.settled(sh, 4) ? 'right' : 'masked', pt('w.sheet.4.chip'), bo), chip('mag', X.settled(sh, 5) ? 'right' : 'masked', pt('w.sheet.part.5b'), mag)].join('')
    }
    if (!X.partOpen(sh, 3)) return ''
    const count = X.settled(sh, 1) ? pt('w.sheet.3.check.placed.val', { k: placed, n }) : String(placed)
    // W6-C (W6-L16): green once every electron is on the board, as guided's chip (board-and-sim.md §5.1); the count's
    // total shows only after part 1, so before that it stays a ring
    const all = X.settled(sh, 1) && placed === n
    return [chip('placed', all ? 'right' : 'wait', pt('w.sheet.3.check.placed'), count), chip('lowest', v.chips.lowest, pt('w.sheet.3.check.lowest')), chip('one', v.chips.one, pt('w.sheet.3.check.oneeach'))].join('')
  }

  // -------------------------------------------------------------------------------------------
  // R4 (MO rethink, DIRECTION §3.1 Pinned foot, §3.4 Practice): on a desktop the panel's one main action (the open part's
  // Check, a footrow's Next, the home's lock button) sits in a pinned foot under the scroll (kit .mb-foot)

  const FOOT_BTN = /<button type="button" class="mb-btn mb-btn-main(?: mo-foot)?" data-px="(?:check|fill|next|qnext|snext|lesson)"[^>]*>[\s\S]*?<\/button>/
  function framePractice(html: string): string {
    if (!desktop()) return html
    let main = ''
    const body = html.replace(FOOT_BTN, (m) => ((main = m), ''))
    const i = body.lastIndexOf('</div>')
    if (i < 0) return html
    return `${body}<div class="mo-pinfoot mb-foot mo-pfootpin">${main}</div>`
  }

  // -------------------------------------------------------------------------------------------
  // painting

  function paint(swap = false) {
    rich = makeRich(() => st())
    rich.screen([])
    let html: string
    if (screen.kind === 'home') html = homeHtml()
    else if (screen.kind === 'picker') html = pickerHtml()
    else if (screen.kind === 'sheet') html = sheetHtml(screen)
    else html = quiz?.html(say, lbl) ?? '<div class="mo-scroll"></div>'
    html = framePractice(html)
    markView()
    // held sideways the board keeps its dock (bank, undo, clear) at the panel's top (diagram/board.ts size()); a redraw
    // of the panel would drop it, so it goes back where it was (check-mo practice at 844x340: no undo to press)
    const dock = ctx.regions.dock
    const docked = dock.parentElement === ctx.regions.panel
    ctx.painter.paint('panel', html, swap)
    if (docked && dock.parentElement !== ctx.regions.panel) ctx.regions.panel.prepend(dock)
    ctx.painter.paint('checks', screen.kind === 'sheet' ? chipsHtml(screen) : screen.kind === 'other' ? (quiz?.checks() ?? '') : '')
    ctx.painter.paint('ledger', '')
    syncTray()
    waitLine()
    applyHold()
    // a phone pins the sheet's head: a scroll that brings a control into view lands it below the head (the panel's
    // scroll-padding reads --mo-sticky-h, as the guided panel's head does)
    const stick = screen.kind === 'sheet' ? ctx.regions.panel.querySelector<HTMLElement>('.mo-psheet-head') : null
    ctx.regions.panel.style.setProperty('--mo-sticky-h', stick && getComputedStyle(stick).position === 'sticky' ? `${Math.max(0, stick.offsetHeight - 16)}px` : '0px')
    // the fill demo leaves with the bank's glow, also when no cue frame follows (the glow held, another screen)
    if (demoLive && !(screen.kind === 'sheet' && X.partOpen(screen.sheet, 3) && boardCue() === 'bank')) {
      demoLive = false
      boardCueFrame(performance.now(), ctx.root.getBoundingClientRect(), false)
    }
    place()
    if (pending) {
      const el = ctx.regions.panel.querySelector<HTMLElement>(pending.sel)
      if (pending.kind === 'right') moment?.right(el)
      pending = null
    }
    ctx.cue.wake()
  }

  /** Where the panel's scroll sits (§6.7; design gate r1): after a right answer the why-line is in view until what leads
   *  on arrives; then the open part's header sits under the pinned head (a phone) or comes into view (desktop); a new
   *  coach card comes into view whole when it fits; the finished card comes into view once the sheet is done. */
  function place() {
    if (screen.kind !== 'sheet') {
      pinned = ''
      return
    }
    const sc = ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll')
    if (!sc) return
    const sh = screen.sheet
    const q = (k: string) => ctx.regions.panel.querySelector<HTMLElement>(`[data-k="${k}"]`)
    const held = performance.now() < heldUntil
    const why = screen.last ? q(`pr-${screen.last}`) : null
    // a card in the panel's flow (a hung sheet is fixed and needs no scroll)
    const card = [...ctx.regions.panel.querySelectorAll<HTMLElement>('.mo-pcoach')].find((x) => getComputedStyle(x).position !== 'fixed') ?? null
    const done = sh.done ? q('pdone') : null
    const open = screen.focus ? q(`pp-${screen.focus}`) : null
    let target: HTMLElement | null = null
    let key = ''
    if (held && why) [target, key] = [why, `why|${screen.last}|${why.textContent?.length}`]
    else if (done) [target, key] = [done, 'done']
    else if (card) [target, key] = [card, `card|${card.dataset.k}`]
    else if (open) [target, key] = [open, `open|${screen.focus}`]
    // the control that answers the open part: part 6's Check (the last of its controls, so the rest are above it), or the
    // glowing control
    // (desktop keeps the orbital row in the scroll above the pinned Check, so the row is what comes into view; W6
    // fix-practice: part 6 opened with the row below the panel at 1360x840. A phone has it in the pinned foot.)
    const ctlNow = target === open && !held ? (screen.focus === 6 ? (sc.querySelector<HTMLElement>('[data-k^="pwell-"] .mo-g6tray') ?? sc.querySelector<HTMLElement>('[data-k^="pchk-"]') ?? cueTarget()) : cueTarget()) : null
    key = `${sh.key}|${key}`
    if (!target || pinned === key) return
    pinned = key
    // where a piece sits in the scroll's content, from layout (offsetTop), so a piece still rising into place (a transform)
    // is placed where it lands (check-mo practice at 844x340 put the why-line 22 px above the panel)
    const top = (el: HTMLElement) => {
      let y = 0
      let n: HTMLElement | null = el
      while (n && n !== sc && sc.contains(n)) {
        y += n.offsetTop
        n = n.offsetParent as HTMLElement | null
      }
      return n === sc ? y : y - sc.offsetTop - sc.clientTop
    }
    const stick = ctx.regions.panel.querySelector<HTMLElement>('.mo-psheet-head')
    // what covers the scroll's top: the pinned head (a phone), or the top bar over the panel (a phone held sideways)
    const bar = ctx.root.querySelector<HTMLElement>('.mo-top')?.getBoundingClientRect()
    const scBox = sc.getBoundingClientRect()
    const barH = bar && bar.left < scBox.right && bar.right > scBox.left && bar.bottom > scBox.top ? bar.bottom - scBox.top : 0
    const stickH = Math.max(barH, !desktop() && stick && getComputedStyle(stick).position === 'sticky' ? stick.offsetHeight : 0)
    const t0 = top(target)
    const hi = t0 - stickH - 8
    let want = hi
    if (target === card || target === done) {
      // a card comes into view whole when it fits, moving the scroll as little as it can; a taller one shows its top
      const lo = t0 + target.offsetHeight - sc.clientHeight + 8
      want = lo <= hi ? Math.min(hi, Math.max(lo, sc.scrollTop)) : hi
      // the control that answers the part stays out from under the pinned head (a phone's short panel)
      const ctl = cueTarget()
      if (ctl && target === card && sc.contains(ctl)) want = Math.min(want, top(ctl) - stickH - 8)
    }
    // the open part's answering control comes into view whole when the header at the top would leave it below the panel
    // (PM ruling A1: part 7's choices at 390x664); the header may then go under the pinned head
    if (ctlNow && sc.contains(ctlNow) && getComputedStyle(ctlNow).position !== 'sticky') {
      const foot = sc.querySelector<HTMLElement>('.mo-pfootchk')
      const footH = foot && getComputedStyle(foot).position === 'sticky' ? foot.offsetHeight : 0
      const need = top(ctlNow) + ctlNow.offsetHeight - (sc.clientHeight - footH) + 8
      if (need > want) want = Math.min(need, top(ctlNow) - stickH - 8)
    }
    // desktop moves only when the target is not already in view
    const ctlSeen = !ctlNow || (top(ctlNow) >= sc.scrollTop && top(ctlNow) + ctlNow.offsetHeight <= sc.scrollTop + sc.clientHeight)
    if (desktop() && target !== card && target !== done && t0 >= sc.scrollTop && t0 + 44 <= sc.scrollTop + sc.clientHeight && ctlSeen) return
    want = Math.max(0, want)
    if (Math.abs(want - sc.scrollTop) < 2) return
    // at once: a smooth scroll is cut short by the next redraw, which puts the scroll back where it was (check-mo practice)
    sc.scrollTop = want
  }

  /** "Pick the diagram first." in the board's empty column while the diagram part is open (§6.1, V §13). */
  function waitLine() {
    const col = ctx.root.querySelector<HTMLElement>('[data-region="board"] .mo-empty-col')
    if (!col) return
    const want = screen.kind === 'sheet' && X.partOpen(screen.sheet, 2) ? h('w.sheet.2.wait') : ''
    if (col.dataset.pwait === want) return
    col.dataset.pwait = want
    col.innerHTML = want ? `<span class="mo-pwait">${want}</span>` : ''
  }

  /** The root's view marks, which mo.css's phone grid reads (home and the picker fold the board away). */
  function markView() {
    ctx.root.dataset.moView = 'practice'
    ctx.root.dataset.moPractice = screen.kind === 'other' ? screen.name : screen.kind
  }
  /** After the sheet changed: write it into the store, paint, place the focus. The marks go first: the store write
   *  draws the board, which sizes its tray from the grid row the marks set (W6 design review major 6: a sheet opened
   *  from the folded picker drew the tray at the folded row's height). */
  function afterChange(swap = false) {
    markView()
    sync()
    paint(swap)
    savePlace()
  }

  function savePlace() {
    const base = ctx.place && typeof ctx.place === 'object' ? (ctx.place as Record<string, unknown>) : {}
    const practice = screen.kind === 'sheet' ? { view: 'sheet', key: screen.sheet.key } : screen.kind === 'picker' ? { view: 'picker' } : screen.kind === 'other' ? { view: screen.name } : { view: 'home' }
    ctx.onPlace({ ...base, practice })
    void lastSaved
  }

  // -------------------------------------------------------------------------------------------
  // A's "practice again" rule (§11.3): a first-try answer on a practice part is a review try for the lesson that teaches
  // it; the last 3 per lesson sit in the store's refresher.misses (memory only), which the lessons read

  /** First-try misses this visit by the lesson that teaches them (§9.1 "A way back to the lesson"). */
  const visitMisses = new Map<number, number>()
  /** The button a card adds after 2 missed parts on one lesson's skill this visit: "Open Lesson 4: Bond order". */
  function lessonLink(a: Ask): string {
    const n = lessonOfAsk(a)
    if (n === null || (visitMisses.get(n) ?? 0) < 2) return ''
    return `<button type="button" class="mb-btn mb-btn-soft mo-plesson" data-px="lesson" data-v="L${n}">${markup(pt('w.practice.coach.lesson', { N: n, title: lessonTitle(n) }))}</button>`
  }
  function report(a: Ask, missed: boolean) {
    const n = lessonOfAsk(a)
    if (n === null) return
    if (missed) visitMisses.set(n, (visitMisses.get(n) ?? 0) + 1)
    const id = `L${n}` as keyof State['refresher']['misses']
    const s = st()
    if (!s.solved.includes(id)) return
    const was = s.refresher.misses[id] ?? []
    writing = true
    ctx.store.set({ ...s, refresher: { ...s.refresher, misses: { ...s.refresher.misses, [id]: [...was, missed].slice(-3) } } })
    writing = false
  }

  // -------------------------------------------------------------------------------------------
  // answering

  function settleFocus(v: SheetView) {
    if (v.focus === null || !X.partOpen(v.sheet, v.focus)) v.focus = X.firstOpen(v.sheet)
  }
  function onOutcome(v: SheetView, p: PartNo, o: X.Outcome, kind: string) {
    if (o.event === 'none') return
    if (o.event === 'format' || o.event === 'not-half') {
      screen = { ...v, note: X.formatLine(v.sheet, o.event) }
      return afterChange()
    }
    const next: SheetView = { ...v, sheet: o.sheet, note: null, cards: { ...v.cards }, right: { ...v.right }, last: o.event === 'wrong' ? v.last : p }
    if (o.event === 'right') {
      delete next.cards[p]
      next.right[p] = X.rightLine(o.sheet, p, kind)
      hold(next.right[p]!)
      pending = { sel: `[data-k="pr-${p}"]`, kind: 'right' }
      announce(pt('w.sheet.right.aria', { part: pt(PART_NAME[p]) }))
    } else {
      next.cards[p] = o.card
      if (o.event === 'given') announce(pt('w.sheet.given.aria', { value: o.value ? '' : '' }).replace(/\s+\.$/, '.'))
    }
    settleFocus(next)
    screen = next
    if (p === 3 && o.event === 'given') giveFill(v.sheet.key)
    if (o.sheet.done && !v.sheet.done) finish(next)
    afterChange()
    // the fill opening: the bank holds the electrons (DS §4.7)
    if (X.partOpen(next.sheet, 3) && !X.partOpen(v.sheet, 3)) openFill(next)
  }
  function openFill(v: SheetView) {
    const n = fill(sp(v.sheet.key)).electrons
    const placed = Object.values(st().board.placed).reduce((a, e) => a + (e?.length ?? 0), 0)
    writing = true
    ctx.store.set({ ...st(), board: { ...st().board, bank: Math.max(0, n - placed) } })
    writing = false
    paint()
  }
  function finish(v: SheetView) {
    const id = v.sheet.saved!
    queue = X.finished(queue, v.sheet.key, v.sheet.missed.length > 0)
    v.doneAt = performance.now()
    lastSaved = id
    writing = true
    ctx.store.set(ctx.actions.markSolved(st(), [id]))
    writing = false
    announce(pt('w.sheet.done.aria', { S: formula(sp(v.sheet.key)) }))
    // the finish: clean sheets get the celebration (S2); a missed part, no confetti (DS §4.10)
    requestAnimationFrame(() => {
      const b = ctx.regions.panel.querySelector<HTMLButtonElement>('[data-px="next"]')
      if (!b) return
      b.disabled = true
      window.setTimeout(() => (b.disabled = false), ms('practiceNextIgnore'))
      if (v.sheet.missed.length === 0) {
        ctx.feel('done')
        if (st().tier !== 'still') celebrate({ layer: ctx.fx, origin: ctx.root, button: b, stage: ctx.root, last: false })
      }
    })
  }

  function answerPart(p: PartNo, raw: string) {
    if (screen.kind !== 'sheet') return
    const v = screen
    const r = X.askAt(v.sheet, p)
    if (!r) return
    const o = X.answer(v.sheet, p, raw)
    if (r.tries === 0 && (o.event === 'right' || o.event === 'wrong' || o.event === 'given')) report(r.ask, o.event !== 'right')
    onOutcome(v, p, o, r.ask.kind)
  }
  function checkFill() {
    if (screen.kind !== 'sheet') return
    const v = screen
    const board: Fill = st().board.placed
    const o = X.checkFill(v.sheet, board)
    if (o.event === 'none') return
    const r = X.askAt(v.sheet, 3)
    if (r && r.tries === 0) report(r.ask, o.event !== 'right')
    // the rule chips judge on the press (§6.3): lowest first and one each from the engine's issues
    const ideas = o.card?.id ?? ''
    const lowest = o.event === 'right' ? 'right' : /W-MO-(20|21|24|34|35|44|72)/.test(ideas) ? 'wrong' : 'right'
    const one = o.event === 'right' ? 'right' : /W-MO-(22|23)/.test(ideas) ? 'wrong' : lowest === 'wrong' ? 'wait' : 'right'
    onOutcome({ ...v, chips: { lowest, one } }, 3, o, 'fill')
  }

  // -------------------------------------------------------------------------------------------
  // presses and keys

  function readInput(p: PartNo): string {
    return ctx.regions.panel.querySelector<HTMLInputElement>(`input[data-px-in="${p}"]`)?.value ?? ''
  }
  function onPress(e: Event) {
    const t = e.target as HTMLElement
    if (st().mode !== 'practice') return
    if (quiz && screen.kind === 'other' && quiz.press(t)) return
    const mini = t.closest<HTMLElement>('.mo-mini-pick[data-order]')
    if (mini && screen.kind === 'sheet' && ctx.regions.panel.contains(mini)) {
      const two = mini.closest<HTMLElement>('.mo-pminis')?.dataset.two === '1'
      const o = mini.dataset.order!
      return answerPart(2, two && o === 'mixed' ? 'p2' : o)
    }
    const el = t.closest<HTMLElement>('[data-px]')
    if (!el || !ctx.regions.panel.contains(el) || (el as HTMLButtonElement).disabled) return
    if (performance.now() < heldUntil && el.closest('[data-held]')) return
    const px = el.dataset.px!
    const v = el.dataset.v ?? ''
    switch (px) {
      case 'open':
        if (v === 'sheets') {
          screen = { kind: 'picker' }
          return afterChange(true)
        }
        if (v === 'series' && !seriesOpen(known())) return lockLine(el, pt('w.practice.lock.series'), 'L13', pt('w.practice.lock.series.btn'))
        screen = { kind: 'other', name: v }
        quiz?.open(v)
        return afterChange(true)
      case 'everything':
        everything = (el as HTMLInputElement).checked
        return afterChange()
      case 'csheet': {
        const card = ctx.regions.panel.querySelector<HTMLElement>('.mo-pcoach[data-sheet="always"]')
        sheetHidden = v === 'hide' ? (card?.dataset.k ?? null) : null
        return paint()
      }
      case 'lessons':
        return ctx.store.set(ctx.actions.toMap(st()))
      case 'lesson':
        return ctx.store.set(ctx.actions.goTo(ctx.actions.toMap(st()), v as never, null))
      case 'home':
        screen = { kind: 'home' }
        return afterChange(true)
      case 'picker':
        screen = { kind: 'picker' }
        resetBoard(null)
        return afterChange(true)
      case 'sheet':
        return openSheetFor(v)
      case 'focus': {
        if (screen.kind !== 'sheet') return
        const p = Number(v) as PartNo
        if (X.partOpen(screen.sheet, p)) {
          screen = { ...screen, focus: p }
          afterChange()
        } else if (!X.settled(screen.sheet, p)) {
          const w = X.waitsFor(screen.sheet, p).find((q) => !X.settled((screen as SheetView).sheet, q))
          if (w) announce(pt('w.sheet.wait.aria', { part: pt(PART_NAME[w]) }))
        }
        return
      }
      case 'check': {
        const p = Number(v) as PartNo
        if (screen.kind !== 'sheet') return
        if (p === 6) return answerPart(6, screen.terms.some((x) => x.count === null) || !screen.terms.length ? '' : screen.terms.map((x) => `(${levelText(x.level)})^${x.count}`).join(''))
        return answerPart(p, readInput(p))
      }
      case 'pick':
        return answerPart(Number(el.dataset.p) as PartNo, v)
      case 'fill':
        return checkFill()
      case 'term':
      case 'sup':
      case 'supn':
      case 'back':
        return configEdit(px, v)
      case 'next': {
        if (screen.kind !== 'sheet' || !screen.sheet.done) return
        if (screen.doneAt !== null && performance.now() - screen.doneAt < ms('practiceNextIgnore')) return
        const sh = screen.sheet
        const hint = sh.missed.length ? `part:${sh.missed[sh.missed.length - 1]}` : null
        return openSheetFor(X.nextSheet(queue, sh.key, st().solved, known(), hint))
      }
    }
  }
  function configEdit(px: string, v: string) {
    if (screen.kind !== 'sheet' || !X.partOpen(screen.sheet, 6)) return
    const terms = [...screen.terms]
    let supAt = screen.supAt
    if (px === 'term') {
      const at = terms.findIndex((x) => x.level === v)
      if (at >= 0) terms.splice(at, 1)
      else terms.push({ level: v as LevelId, count: null })
      supAt = -1
    } else if (px === 'sup') supAt = Number(v)
    else if (px === 'supn') {
      const i = supAt >= 0 && terms[supAt] ? supAt : terms.findIndex((x) => x.count === null)
      if (i >= 0) terms[i] = { ...terms[i]!, count: Number(v) }
      supAt = -1
    } else if (px === 'back') {
      terms.pop()
      supAt = -1
    }
    screen = { ...screen, terms, supAt }
    paint()
  }

  /** A closed row's line (terms-and-nav §9.4: the same overlay as a locked tab, 0 px of layout). */
  function lockLine(el: HTMLElement, line: string, lesson: string, label: string) {
    ctx.feel('refuse')
    if (st().tier !== 'still') el.animate([{ translate: '0 0' }, { translate: `${motion.px.shake[0]}px 0` }, { translate: `${motion.px.shake[1]}px 0` }, { translate: `${motion.px.shake[2]}px 0` }, { translate: '0 0' }], { duration: motion.t.enter, easing: motion.ease.ease })
    ctx.root.querySelector('.mo-plock')?.remove()
    const box = document.createElement('div')
    box.className = 'mo-plock mb-toast'
    box.setAttribute('role', 'alert')
    box.innerHTML = `<p>${markup(line)}</p><button type="button" class="mb-btn mb-btn-soft" data-px="lesson" data-v="${lesson}">${markup(label)}</button>`
    box.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-px="lesson"]')
      box.remove()
      if (b) ctx.store.set(ctx.actions.goTo(ctx.actions.toMap(st()), lesson as never, null))
    })
    ctx.regions.panel.appendChild(box)
    window.setTimeout(() => box.remove(), ms('practiceRead') * 8)
  }

  function onKey(e: KeyboardEvent) {
    if (st().mode !== 'practice') return
    const t = e.target as HTMLElement
    if (t !== document.body && !ctx.root.contains(t)) return
    // a key on the board (an orbital, the bank) is the board's
    if (t.closest?.('[data-region="board"] .mo-host')) return
    if (t instanceof HTMLInputElement && t.dataset.pxIn && e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      return answerPart(Number(t.dataset.pxIn) as PartNo, t.value)
    }
    if (quiz && screen.kind === 'other' && quiz.key(e)) return
    if (screen.kind !== 'sheet' || t instanceof HTMLInputElement || e.altKey || e.metaKey || e.ctrlKey) return
    const n = Number(e.key)
    if (!Number.isInteger(n) || n < 1) return
    const v = screen
    const p = v.focus ?? X.firstOpen(v.sheet)
    if (!p) return
    if (p === 2) {
      const minis = [...ctx.regions.panel.querySelectorAll<HTMLElement>('.mo-mini-pick[data-order]')]
      const m = minis[n - 1]
      if (m) {
        e.preventDefault()
        const two = m.closest<HTMLElement>('.mo-pminis')?.dataset.two === '1'
        answerPart(2, two && m.dataset.order === 'mixed' ? 'p2' : m.dataset.order!)
      }
      return
    }
    const r = X.askAt(v.sheet, p)
    const c = r?.ask.choices?.[n - 1]
    if (r && c && ['magnetism', 'move', 'dir'].includes(r.ask.kind)) {
      e.preventDefault()
      answerPart(p, c.value)
    }
  }

  // ---- W6-C (W6-L18): the Practice tab's home and the sheet picker draw no board, so the board shows the empty mint
  // tray with a period 2 diagram's empty levels faded on its floor, as free build's does before a pick
  let tray: HTMLElement | null = null
  function syncTray() {
    const show = st().mode === 'practice' && (screen.kind === 'home' || screen.kind === 'picker')
    if (!show && !tray) return
    if (!tray) {
      tray = document.createElement('div')
      tray.className = 'mo-ptray'
      tray.setAttribute('aria-hidden', 'true')
    }
    tray.hidden = !show
    // R4 (SEAMS.md, lead ruling 2026-12-12): the tray layer stands in the screen host only while it shows, so it turns
    // with R2's tray; the host is hidden exactly when it holds no layer
    const screenHost = ctx.hosts.screen
    if (show && tray.parentElement !== screenHost) screenHost.append(tray)
    if (!show && tray.parentElement) tray.remove()
    screenHost.hidden = screenHost.childElementCount === 0
    // R4 (MO rethink, DIRECTION §3.4 Practice): the home and the picker show a molecule standing on the tray, the first
    // open sheet's (H2 while none is open), its two faced atoms at Lewis size with one stick per whole bond
    const key = openSheets(known())[0] ?? 'h2'
    if (show && tray.dataset.key !== key) {
      tray.dataset.key = key
      const m = sp(key)
      const sticks = Math.floor(fill(m).bondOrder)
      const el = m.atoms[0] as BallSym
      const mid = sticks > 0 ? `<span class="mo-pwait-sticks" style="--n:${sticks}">${'<i></i>'.repeat(sticks)}</span>` : '<span class="mo-pwait-gap"></span>'
      tray.innerHTML = `<div class="mo-maptray"><div class="mo-maptray-floor"><span class="mo-pwait">${ball(el)}${mid}${ball(el)}<i class="mo-pwait-shadow"></i></span></div></div>`
    }
  }
  // ---- end W6-C

  /** The store changed outside practice's own writes: the board moved (the strip's count and its verdicts), or the tab
   *  changed. */
  function onStore(s: State, before: State) {
    if (writing) return
    if (s.mode !== 'practice') {
      if (before.mode === 'practice') {
        delete ctx.root.dataset.moPractice
        delete ctx.root.dataset.moPfold
        ctx.root.querySelector('.mo-plock')?.remove()
        ctx.painter.paint('checks', '')
        syncTray()
      }
      return
    }
    if (before.mode !== 'practice') {
      screen = { kind: 'home' }
      return afterChange(true)
    }
    if (screen.kind === 'sheet' && s.board !== before.board) {
      if (screen.chips.lowest !== 'wait' || screen.chips.one !== 'wait') screen = { ...screen, chips: { lowest: 'wait', one: 'wait' } }
      ctx.painter.paint('checks', chipsHtml(screen))
      ctx.cue.wake()
    }
    waitLine()
  }

  // -------------------------------------------------------------------------------------------
  // the glow: the fill's bank and its hand (the board's own, M-DIAG), else the open part's first control

  function cueTarget(): HTMLElement | null {
    if (st().mode !== 'practice') return null
    // the glow waits with what leads on (M-RIGHT's rule)
    if (performance.now() < heldUntil) return null
    if (screen.kind === 'other') return quiz?.cueTarget() ?? null
    // a pick glows as one group, never one choice (learning-apps: the glow must not hint at the answer)
    const el = ctx.regions.panel.querySelector<HTMLElement>(screen.kind === 'sheet' ? '[data-k^="pin-"] input, .mo-pminis, [data-k^="pch-"], [data-k^="pwell-"] .mo-well, [data-k^="pfb-"] button, [data-cue="next"]' : '[data-cue="next"]')
    return el && el.getBoundingClientRect().width > 0 ? el : null
  }

  return definePart({
    id: 'practice',
    host: null,
    mount(c) {
      ctx = c
      screen = { kind: 'home' }
      queue = X.freshQueue()
      moment = createRightMoment(c, () => c.store.getState().tier)
      const layer = document.createElement('div')
      layer.className = 'mo-sr'
      layer.innerHTML = '<p role="status" aria-live="polite"></p>'
      c.root.appendChild(layer)
      live = layer.firstElementChild as HTMLElement
      quiz = createQuiz({
        ctx: c,
        known: () => known(),
        repaint: () => afterChange(),
        swap: () => afterChange(true),
        home: () => {
          screen = { kind: 'home' }
          afterChange(true)
        },
        announce,
        moment: () => moment,
        report,
        lessonLink,
        hold,
        sheetCard,
      })
      c.regions.panel.addEventListener('click', onPress, { signal: c.signal })
      // on the window: a digit typed with nothing focused (after a press on the sheet's text) reaches the body, not the root
      window.addEventListener('keydown', onKey, { capture: true, signal: c.signal })
      const off = c.store.subscribe(onStore)
      // the browser check's read-only answer key (scripts/check-mo.mjs practice; MO5's contract style): which screen is
      // open, the sheet's parts, and the open question's right answer. Reading only; every press stays real input
      ;(window as unknown as { __moPractice?: unknown }).__moPractice = {
        screen: () => (screen.kind === 'other' ? screen.name : screen.kind),
        sheet: () => (screen.kind === 'sheet' ? { key: screen.sheet.key, done: screen.sheet.done, saved: screen.sheet.saved, missed: [...screen.sheet.missed], open: X.firstOpen(screen.sheet), parts: X.PART_ORDER.map((p) => ({ p, mode: (screen as SheetView).sheet.modes[p], settled: X.settled((screen as SheetView).sheet, p), open: X.partOpen((screen as SheetView).sheet, p), right: X.rightOf((screen as SheetView).sheet, p) })) } : null),
        quiz: () => quiz?.peek() ?? null,
        // what the glow is on: the nearest piece key (read-only, for check-mo practice)
        cue: () => {
          const el = screen.kind === 'other' ? (quiz?.cueTarget() ?? null) : cueTarget()
          return el ? (el.closest<HTMLElement>('[data-k]')?.dataset.k ?? el.className) : null
        },
      }
      if (c.store.getState().mode === 'practice') {
        // the saved place: the tab lands where the student was (terms-and-nav §9.4)
        const pl = (c.place as { practice?: { view?: string; key?: string } } | null)?.practice
        requestAnimationFrame(() => {
          if (pl?.view === 'sheet' && pl.key && openSheets(known()).includes(pl.key)) return openSheetFor(pl.key)
          if (pl?.view === 'picker') screen = { kind: 'picker' }
          else if (pl?.view === 'quiz' || pl?.view === 'series') {
            screen = { kind: 'other', name: pl.view }
            quiz?.open(pl.view)
          }
          afterChange(true)
        })
      }
      return () => {
        off()
        delete (window as unknown as { __moPractice?: unknown }).__moPractice
        quiz?.stop()
        layer.remove()
      }
    },
    cue: () => {
      if (st().mode !== 'practice') return null
      if (screen.kind === 'sheet' && X.partOpen(screen.sheet, 3) && (desktop() || screen.focus === 3)) return boardCue() ?? 'check'
      if (screen.kind === 'other') return quiz?.cue() ?? null
      const el = cueTarget()
      return el?.dataset.cue ?? (el ? 'ask' : null)
    },
    cueFrame: (now, box, free) => {
      if (st().mode !== 'practice') return null
      if (screen.kind === 'sheet' && X.partOpen(screen.sheet, 3) && boardCue() === 'bank') {
        demoLive = true
        return boardCueFrame(now, box, free)
      }
      // the board's own frame clears its fill demo (the ball and its tag) once the bank's glow ends; call it once more so
      // the demo never stays on the board after the first electron (design gate r1 blocker 1)
      if (demoLive) {
        demoLive = false
        boardCueFrame(now, box, free)
      }
      const el = cueTarget()
      if (!el) return null
      const r = el.getBoundingClientRect()
      const halo = { left: r.left - box.left - 5, top: r.top - box.top - 5, width: r.width + 10, height: r.height + 10, radius: 14 }
      return { halos: [halo], hand: null, carry: null, line: null }
    },
  })
}

export const practicePart = createPracticePart()
export { moKey, EXERCISE_SETS }
