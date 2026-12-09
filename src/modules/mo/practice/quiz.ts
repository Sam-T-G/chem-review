// The quiz and the series sheets on screen (M-PRACTICE, W5; plan C-practice/practice.md §6.6, §7.1 to §7.7): the series
// cards before the quiz, then questions until each open row is known (deck.ts), and the nine series sheets (series.ts).
// part.ts owns the tab and hands this file the panel when the Quiz or Compare a series row is open. Pictures go on the
// board in a layer of practice's own (picture.ts); a question with no picture folds the board away on a phone.
import { boText, fill, levelText, moKey, type Fill, type LevelId } from '../../../chem/mo'
import { celebrate } from '../../../kit/celebrate'
import { coachHtml } from '../../../kit/coach'
import { ICON } from '../../../kit/html'
import type { State } from '../actions'
import { formula } from '../coach'
import { miniPicks } from '../diagram/mini'
import type { PartCtx } from '../plug'
import { markup } from '../words'
import { cardFor, combText, pairDesc, pairWhy, ruleFact, ruleName, type Shown } from './cards'
import * as D from './deck'
import { judge, pairResult, type Ask } from './items'
import { diagramPicture, pairPicture } from './picture'
import { has, isPairRow, lessonTitle, openRows, savedPractice, SERIES_SHEETS, seriesOpen, sp, type Known, type PairRow, type RowId } from './pool'
import type { RightMoment } from './right'
import * as R from './series'
import { OPEN_KIND, setPracticeStatus } from './status'
import { pt, type PracticeWordId } from './words'
import { ms } from '../timing'

export type QuizUi = {
  open: (name: string) => void
  html: (say: (t: string) => string, lbl: (t: string) => string) => string
  checks: () => string
  press: (t: HTMLElement) => boolean
  key: (e: KeyboardEvent) => boolean
  cue: () => string | null
  cueTarget: () => HTMLElement | null
  status: (s: State) => void
  stop: () => void
  /** The check's read-only key: the view, the open question's row, kind and right answer, the series' stage. */
  peek: () => unknown
}
export type QuizHost = { ctx: PartCtx; known: () => Known; repaint: () => void; swap: () => void; home: () => void; announce: (t: string) => void; moment: () => RightMoment | null; report: (a: Ask, missed: boolean) => void; lessonLink: (a: Ask) => string; hold: (line: string) => void; sheetCard: (html: string, k: string, sheet: 'always' | 'short') => string }

type QuizView =
  | { kind: 'cards'; i: number; rows: RowId[] }
  | { kind: 'quiz'; deck: D.Deck; card: Shown | null; right: string | null; nextAt: number | null; again: boolean; picked: LevelId | null; stack: string[] }
  | { kind: 'alldone' }
  | { kind: 'seriesPicker' }
  | { kind: 'series'; s: R.Series; card: Shown | null; right: string | null; doneAt: number | null; lifted: string | null }

const ELEMENT: Readonly<Record<string, string>> = { H: 'hydrogen', He: 'helium', Li: 'lithium', Be: 'beryllium', B: 'boron', C: 'carbon', N: 'nitrogen', O: 'oxygen', F: 'fluorine', Ne: 'neon' }
const bo = (x: number) => boText(x)
const S = (k: string) => formula(sp(k))
const h = (id: PracticeWordId, slots: Record<string, string | number> = {}) => markup(pt(id, slots))
const plural = (n: number, one: string) => (n === 1 ? one : `${one}s`)

export function createQuiz(host: QuizHost): QuizUi {
  const { ctx } = host
  let view: QuizView = { kind: 'seriesPicker' }
  let say: (t: string) => string = markup
  let lbl: (t: string) => string = markup
  let pending: string | null = null
  let board: HTMLElement | null = null
  const st = () => ctx.store.getState()
  const desktop = () => window.matchMedia('(min-width: 881px)').matches
  const solved = () => st().solved
  const seed = () => (performance.now() * 1000) >>> 0

  // ---- the board layer (pictures)
  function boardLayer(): HTMLElement {
    if (board && board.isConnected) return board
    const region = ctx.root.querySelector<HTMLElement>('[data-region="board"]')!
    board = document.createElement('div')
    board.className = 'mo-pboard'
    region.appendChild(board)
    board.addEventListener('click', (e) => void press(e.target as HTMLElement), { signal: ctx.signal })
    return board
  }
  function setPicture(html: string) {
    const b = boardLayer()
    if (b.dataset.html !== html) {
      b.innerHTML = html
      b.dataset.html = html
    }
    if (html) delete ctx.root.dataset.moPfold
    else ctx.root.dataset.moPfold = '1'
  }
  const frame = () => ({ width: window.innerWidth, height: window.innerHeight - 54 })

  // ---- opening
  function open(name: string) {
    if (name === 'quiz') {
      const rows = openRows(host.known())
      view = { kind: 'cards', i: 0, rows }
    } else view = seriesOpen(host.known()) ? { kind: 'seriesPicker' } : { kind: 'seriesPicker' }
  }
  function startQuiz(again = false) {
    const saved = again ? [] : solved()
    const deck = D.start(D.fresh(host.known(), saved, seed()), saved)
    view = deck.q ? { kind: 'quiz', deck, card: null, right: null, nextAt: null, again, picked: null, stack: [] } : { kind: 'alldone' }
    host.swap()
  }

  // ---- the series cards (§7.2)
  function cardRowHtml(row: RowId): { panel: string; picture: string } {
    const k = host.known()
    if (isPairRow(row)) {
      const p = row.slice(5) as PairRow
      const r = pairResult(p)
      return {
        picture: `<div class="mo-ppairs">${pairPicture(p, desktop() ? 240 : 180, pt(`w.pair.${p}` as PracticeWordId))}</div>`,
        panel: `<h2 class="mo-piece" data-k="cardh-${row}">${lbl(pairDesc(p))}</h2><p class="mo-piece" data-k="cardl-${row}">${say(r === 'none' ? pt('w.quiz.cards.pair.none') : pt('w.quiz.cards.pair.makes', { orb: combText(r) }))}</p>`,
      }
    }
    const key = row
    const s = sp(key)
    const f = fill(s)
    const lines: [string, string][] = []
    if (has(k, 3)) lines.push([pt(f.order === '1s' ? 'w.sheet.part.1.p1' : 'w.sheet.part.1'), String(f.electrons)])
    if (has(k, 9)) lines.push([pt('w.quiz.cards.lbl.order'), f.order === '1s' ? pt('w.sheet.2.choice.1s') : pt(f.order === 'mixed' ? 'w.sheet.2.choice.pi' : 'w.sheet.2.choice.sigma')])
    if (has(k, 4)) lines.push([pt('w.sheet.part.4'), bo(f.bondOrder)])
    if (has(k, 5)) lines.push([pt('w.sheet.part.5'), String(f.unpaired)], [pt('w.sheet.part.5b'), pt(f.unpaired ? 'w.sheet.5.choice.para' : 'w.sheet.5.choice.dia')])
    const table = lines.map(([l, v]) => `<div class="mo-pdone-r"><span class="mo-pdone-l">${lbl(l)}</span><span class="mo-pdone-v">${lbl(v)}</span></div>`).join('')
    const cfg = has(k, 11) ? `<div class="mo-pdone-r mo-pdone-wide"><span class="mo-pdone-l">${lbl(pt('w.sheet.part.6'))}</span><span class="mo-pdone-v">${lbl(f.config.map((x) => `(${levelText(x.level)})^${x.count}`).join(''))}</span></div>` : ''
    const el = s.atoms[0].toLowerCase()
    const line = el === 'f' && !has(k, 10) ? pt('w.quiz.cards.f2.prel10') : pt(`w.quiz.cards.${el}2` as PracticeWordId)
    const note = has(k, 4) ? (f.bonding === f.antibonding ? pt('w.quiz.cards.bo.zero', { b: f.bonding, a: f.antibonding }) : pt('w.quiz.cards.bo', { b: f.bonding, a: f.antibonding, d: f.bonding - f.antibonding, BO: bo(f.bondOrder) })) : ''
    const pic = diagramPicture(key, f.fill, frame(), { axisWord: ctx.words.text('w.board.axis') })
    return {
      picture: pic.html,
      panel: `<h2 class="mo-piece" data-k="cardh-${row}">${markup(formula(s))}</h2><div class="mo-piece mo-pdone mo-pcardt" data-k="cardt-${row}"><div class="mo-pdone-g">${table}${cfg}</div></div><p class="mo-piece mb-note mo-pcardn" data-k="cardn-${row}">${say(line)}</p>${note ? `<p class="mo-piece mo-small" data-k="cardb-${row}">${say(note)}</p>` : ''}`,
    }
  }
  function cardsHtml(v: Extract<QuizView, { kind: 'cards' }>): string {
    const row = v.rows[v.i]!
    const c = cardRowHtml(row)
    setPicture(c.picture)
    const last = v.i === v.rows.length - 1
    const foot = `<div class="mo-piece mo-pfoot" data-k="cardfoot-${v.i}">${v.i > 0 ? `<button type="button" class="mb-btn mb-btn-soft" data-px="cprev">${h('w.quiz.cards.back')}</button>` : ''}${last ? `<button type="button" class="mb-btn mb-btn-main" data-px="cstart" data-cue="next">${h('w.quiz.cards.start')}</button>` : `<button type="button" class="mb-btn mb-btn-main" data-px="cnext" data-cue="next">${h('w.quiz.cards.next')}</button>`}</div>`
    return `<div class="mo-scroll mo-practice mo-pquiz" data-k="p-cards"><div class="mo-piece mo-pbar" data-k="cbar"><button type="button" class="mb-btn mb-btn-quiet mo-plink" data-px="home">‹ ${h('w.practice.back')}</button><button type="button" class="mb-btn mb-btn-quiet mo-plink" data-px="cskip">${h('w.quiz.cards.skip')}</button></div><p class="mo-piece mo-small" data-k="cnum-${v.i}">${h('w.quiz.cards.count', { i: v.i + 1, n: v.rows.length })}</p>${c.panel}${foot}</div>`
  }

  // ---- a question (§7.3, §7.6, §7.7)
  const promptOf = (q: D.Question, a: Ask, i: number): string => {
    const key = q.key
    const S1 = key ? S(key) : ''
    switch (a.kind) {
      case 'tallies':
        return pt('w.quiz.read.prompt')
      case 'bo':
        if (q.kind === 'c2bo') return pt('w.quiz.c2bo.prompt', { S: S1 })
        if (q.kind === 'compare') return pt('w.quiz.compare.prompt2', { S: S(a.key!) })
        return pt('w.quiz.bo.prompt', { S: S1 })
      case 'unpaired':
        return pt('w.quiz.mag.prompt', { S: S1 })
      case 'magnetism':
        return pt('w.quiz.mag.prompt2', { S: S1 })
      case 'paired':
        return pt('w.quiz.paired.prompt', { S: S1 })
      case 'order':
        return pt('w.quiz.order.prompt', { S: S1 })
      case 'stack':
        return pt('w.quiz.levels.prompt', { X2: `${a.el}2` })
      case 'config':
        return pt('w.quiz.config.prompt', { S: S1 })
      case 'move': {
        const to = { atoms: sp(key!).atoms, charge: sp(key!).charge - a.delta! }
        return pt(a.delta === 1 ? 'w.quiz.change.prompt.add' : 'w.quiz.change.prompt.take', { S: S1, S2: formula(to) })
      }
      case 'dir':
        return pt('w.quiz.change.prompt2')
      case 'charge':
        return pt('w.quiz.charge.prompt', { X2: `${a.el}2`, BO: bo(a.bo!) })
      case 'mistake':
        return pt('w.quiz.mistake.prompt', { S: S1 })
      case 'rule':
        return pt('w.quiz.mistake.prompt2')
      case 'stronger': {
        const ks = a.keys!
        return new Set(ks.map((x) => sp(x).atoms[0])).size > 1 ? pt('w.quiz.compare.prompt.x') : pt('w.quiz.compare.prompt', { S: S(ks[0]!), S2: S(ks[1]!) })
      }
      case 'pair':
        return pt('w.quiz.pair.prompt')
      case 'pairPic':
        return pt('w.quiz.pair.prompt2', { orb: combText(pairResult(a.pair!)) })
      default:
        void i
        return ''
    }
  }
  const labelOf = (a: Ask, v: string): string => {
    switch (a.kind) {
      case 'bo':
        return bo(Number(v))
      case 'magnetism':
        return pt(v === 'paramagnetic' ? 'w.sheet.5.choice.para' : 'w.sheet.5.choice.dia')
      case 'paired':
        return pt(v === 'yes' ? 'w.quiz.paired.choice.yes' : 'w.quiz.paired.choice.no')
      case 'move':
      case 'mistake':
        return levelText(v as LevelId)
      case 'dir':
        return pt(v === 'up' ? 'w.sheet.7.choice.up' : v === 'down' ? 'w.sheet.7.choice.down' : 'w.sheet.7.choice.same')
      case 'rule':
        return ruleName(v)
      case 'pair':
        return v === 'none' ? pt('w.quiz.pair.choice.none') : combText(v)
      case 'charge': {
        const q = Number(v)
        return q === 0 ? pt('w.quiz.charge.choice.0') : `${Math.abs(q)}${q > 0 ? '+' : '−'}`
      }
      case 'stronger':
        return S(v)
      default:
        return v
    }
  }
  /** The right line when a part settles right (the why-line, §7.6). */
  function rightLine(q: D.Question, i: number): string {
    const a = q.asks[i]!.ask
    const key = q.key
    const f = key ? fill(sp(key)) : null
    const last = i === q.asks.length - 1
    const S1 = key ? S(key) : ''
    switch (a.kind) {
      case 'tallies':
        return pt('w.quiz.right.tallies', { S: S1, b: f!.bonding, a: f!.antibonding })
      case 'bo': {
        const k = a.key!
        const ff = fill(sp(k))
        if (q.kind === 'compare' && q.keys!.length === 2) {
          const other = q.keys!.find((x) => x !== k)!
          return pt('w.quiz.right.compare', { S: S(k), BO: bo(ff.bondOrder), S2: S(other), BO2: bo(fill(sp(other)).bondOrder) })
        }
        return pt('w.quiz.right.bo', { S: S(k), b: ff.bonding, a: ff.antibonding, BO: bo(ff.bondOrder) })
      }
      case 'unpaired':
        if (q.kind === 'paired' && f!.electrons % 2 === 1) return pt(f!.order === '1s' ? 'w.quiz.right.paired.odd.p1' : 'w.quiz.right.paired.odd', { S: S1, n: f!.electrons, u: f!.unpaired, electrons: plural(f!.unpaired, 'electron') })
        if (q.kind === 'paired') return f!.unpaired ? pt('w.quiz.right.paired.even', { S: S1, u: f!.unpaired, electrons: plural(f!.unpaired, 'electron') }) : pt('w.quiz.right.paired.all', { S: S1 })
        {
          // the level whose electrons sit alone says why the count is what it is (design gate r1)
          const lone = Object.entries(f!.fill).find(([, e]) => (e?.length ?? 0) === 1)?.[0]
          const lvl = lone ? levelText(lone.replace(/-[yz]$/, '') as LevelId) : ''
          if (!f!.unpaired || !lone) return pt('w.quiz.right.count.zero', { S: S1 })
          return f!.unpaired === 1 ? pt('w.quiz.right.count.one', { S: S1, lvl }) : pt('w.quiz.right.count', { S: S1, lvl, u: f!.unpaired })
        }
      case 'magnetism':
        return f!.unpaired ? pt('w.quiz.right.mag', { S: S1, u: f!.unpaired, electrons: plural(f!.unpaired, 'electron'), magword: 'paramagnetic' }) : pt('w.quiz.right.mag.zero', { S: S1 })
      case 'paired':
        return a.right === 'yes' ? pt('w.quiz.right.paired.yes', { S: S1 }) : pt('w.quiz.right.paired.no', { S: S1, u: f!.unpaired, electrons: plural(f!.unpaired, 'electron') })
      case 'order': {
        const o = f!.order
        if (o === '1s') return pt('w.sheet.2.right.p1', { S: S1 })
        return pt('w.quiz.right.order', { S: S1, order: o === 'mixed' ? 'π2p below σ2p' : 'σ2p below π2p', range: o === 'mixed' ? 'Li2 to N2' : 'O2 to Ne2', sits: o === 'mixed' ? 'the two π2p orbitals sit below σ2p' : 'σ2p sits below the two π2p orbitals' })
      }
      case 'stack':
        return pt('w.quiz.right.levels', { X2: `${a.el}2`, list: a.right.split(',').map((x) => levelText(x as LevelId)).join(', ') })
      case 'config':
        return pt('w.quiz.right.config', { S: S1 })
      case 'move': {
        const to = { atoms: sp(key!).atoms, charge: sp(key!).charge - a.delta! }
        return pt(a.delta === 1 ? 'w.pc.move.answer.add' : 'w.pc.move.answer.take', { S: formula(to), orb: levelText(a.right as LevelId), P: S1 })
      }
      case 'dir': {
        const lvl = q.asks[0]!.ask.right as LevelId
        return pt('w.quiz.right.change', { verb: a.delta === 1 ? 'goes into' : 'leaves', orb: levelText(lvl), kind: lvl.endsWith('-star') ? 'an antibonding' : 'a bonding', dir: a.right === 'up' ? 'goes up' : 'goes down' })
      }
      case 'charge': {
        const s = { atoms: [a.el!, a.el!] as [typeof a.el & string, typeof a.el & string], charge: Number(a.right) }
        return pt('w.quiz.right.charge', { S: formula(s as never), n: fill(s as never).electrons, BO: bo(a.bo!) })
      }
      case 'mistake':
        return pt('w.quiz.right.level', { orb: levelText(a.right as LevelId) })
      case 'rule':
        return `${pt('w.quiz.right.mistake', { orb: levelText(a.plant!.level), rule: ruleName(a.plant!.rule) })} ${ruleFact(a).charAt(0).toUpperCase()}${ruleFact(a).slice(1)}.`
      case 'stronger': {
        const ks = a.keys!
        return new Set(ks.map((x) => sp(x).atoms[0])).size > 1 ? pt('w.quiz.right.highest', { S: S(a.right), k: ks.length }) : pt('w.quiz.right.stronger', { S: S(a.right) })
      }
      case 'pair': {
        const r = pairResult(a.pair!)
        return r === 'none' ? pt('w.pc.pair.answer.none') : pt('w.quiz.right.pair', { ...pairWhy(a.pair!), orb: combText(r) })
      }
      case 'pairPic':
        return pt('w.quiz.right.pic', { ...pairWhy(a.pair!), orb: combText(pairResult(a.pair!)) })
      default:
        void last
        return pt('w.quiz.right.pick')
    }
  }

  function dotsHtml(d: D.Deck): string {
    const saved = savedPractice(solved()).known
    const rows = Object.keys(d.rows)
    let k = 0
    let r = 0
    let m = 0
    const dots = rows
      .map((row) => {
        const st0 = d.rows[row]!
        const state = d.knownNow.includes(row) || (saved.has(row) && !d.reopened.includes(row)) ? 'known' : st0.streak > 0 ? 'once' : st0.misses > 0 ? 'missed' : 'new'
        if (state === 'known') k++
        else if (state === 'once') r++
        else if (state === 'missed') m++
        return `<i class="mo-pdot" data-state="${state}" data-row="${row}"></i>`
      })
      .join('')
    return `<div class="mo-piece mo-pdots" data-k="qdots" data-kv="${k}|${r}|${m}|${rows.length}" role="img" aria-label="${pt('w.quiz.dots.aria', { k, r, m })}">${dots}</div>`
  }

  function questionPicture(q: D.Question, v: Extract<QuizView, { kind: 'quiz' }>): string {
    const a = q.asks.find((x) => x.state === 'open')?.ask ?? q.asks[q.asks.length - 1]!.ask
    if (q.kind === 'pair') return `<div class="mo-ppairs">${pairPicture(q.asks[0]!.ask.pair!, desktop() ? 260 : 200, pt(`w.pair.${q.asks[0]!.ask.pair}` as PracticeWordId))}</div>`
    if (q.kind === 'read' || q.kind === 'change') return diagramPicture(q.key!, fill(sp(q.key!)).fill, frame(), { axisWord: ctx.words.text('w.board.axis') }).html
    if (q.kind === 'mistake') {
      const m = q.asks[0]!
      const open = m.state === 'open'
      return diagramPicture(q.key!, m.ask.plant!.fill as Fill, frame(), { axisWord: ctx.words.text('w.board.axis'), taps: open, picked: v.picked, wrong: m.last ? [m.last] : [], right: open ? null : (m.ask.right as LevelId) }).html
    }
    void a
    return ''
  }

  function controlHtml(q: D.Question, r: D.QRec, v: Extract<QuizView, { kind: 'quiz' }>): string {
    const a = r.ask
    const n = q.n
    if (a.kind === 'tallies')
      return `<div class="mo-piece mo-ptallies" data-k="qt-${n}" data-kv=""><label><span>${h('w.quiz.read.lbl.b')}</span><input class="mo-num" type="text" inputmode="numeric" maxlength="2" data-qin="b" aria-label="${pt('w.quiz.read.lbl.b')}"></label><label><span>${h('w.quiz.read.lbl.a')}</span><input class="mo-num" type="text" inputmode="numeric" maxlength="2" data-qin="a" aria-label="${pt('w.quiz.read.lbl.a')}"></label></div><p class="mo-piece mo-small mo-how" data-k="qth-${n}">${h('w.quiz.read.howto')}</p><div class="mo-piece" data-k="qtb-${n}"><button type="button" class="mb-btn mb-btn-main" data-px="qtally" data-cue="check">${h('w.quiz.read.btn')}</button></div>`
    if (a.kind === 'order') {
      const state: Record<string, 'idle' | 'wrong'> = {}
      if (r.last) state[r.last] = 'wrong'
      const row = Math.min(390, (ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll')?.clientWidth ?? 358) - 32)
      const labels = ['w.sheet.2.choice.1s', 'w.sheet.2.choice.pi', 'w.sheet.2.choice.sigma'].map((x) => `<span>${lbl(pt(x as PracticeWordId))}</span>`).join('')
      return `<p class="mo-piece mo-small mo-how" data-k="qoh-${n}">${h('w.sheet.2.howto')}</p><div class="mo-piece mo-pminis" data-k="qminis-${n}" data-kv="" data-two="0">${miniPicks(ctx.words, { phone: !desktop(), faded: false, state, row })}<div class="mo-pmini-l">${labels}</div></div>`
    }
    if (a.kind === 'stack') {
      const used = new Set(v.stack)
      const slots = Array.from({ length: 6 }, (_, i) => v.stack[i]).map((x, i) => (x ? `<button type="button" class="mo-g6trayl mo-pslot" data-px="qunstack" data-v="${x}" data-i="${i}">${lbl(levelText(x as LevelId))}</button>` : `<span class="mo-pslot mo-pslot-empty"></span>`)).join('')
      const tray = a.choices!.map((c) => `<button type="button" class="mo-g6trayl" data-px="qstack" data-v="${c.value}" aria-pressed="${used.has(c.value)}"${used.has(c.value) ? ' data-used="1" disabled' : ''}>${lbl(levelText(c.value as LevelId))}</button>`).join('')
      return `<p class="mo-piece mo-small mo-how" data-k="qsh-${n}">${h('w.quiz.levels.howto')}</p><div class="mo-piece mo-pstack" data-k="qs-${n}" data-kv=""><div class="mo-pslots">${slots}</div><div class="mo-g6tray">${tray}</div></div><div class="mo-piece" data-k="qsb-${n}"><button type="button" class="mb-btn mb-btn-main" data-px="qstackcheck" data-cue="check"${v.stack.length < 6 ? ' disabled' : ''}>${h('w.quiz.levels.btn')}</button></div>`
    }
    if (a.kind === 'mistake') return `<p class="mo-piece mo-small mo-how" data-k="qmh-${n}">${h('w.quiz.mistake.howto')}</p>`
    if (a.kind === 'pairPic') {
      const pics = a.choices!.map((c, i) => `<button type="button" class="mo-ppick" data-px="qpick" data-v="${c.value}" data-cue="choice:${c.value}" aria-keyshortcuts="${i + 1}" data-state="${r.last === c.value ? 'wrong' : ''}" aria-label="${pt(`w.pair.${c.value}` as PracticeWordId)}">${pairPicture(c.value as PairRow, desktop() ? 125 : 104)}${r.last === c.value ? `<span class="mo-wrongx" aria-hidden="true">${ICON.cross}</span>` : ''}</button>`).join('')
      return `<div class="mo-piece mo-ppicks" data-k="qpp-${n}" data-kv="">${pics}</div>`
    }
    const choices = a.choices!
    const cls = a.kind === 'config' ? 'mo-pcfg' : a.kind === 'bo' ? 'mo-pbo' : ''
    return `<p class="mo-piece mo-small mo-how" data-k="qch-${n}">${h('w.quiz.howto.choice', { k: choices.length })}</p><div class="mo-piece mo-choices ${cls}" data-k="qc-${n}-${q.asks.indexOf(r)}" data-kv="">${choices
      .map((c, i) => `<button type="button" class="mb-btn mb-btn-soft mo-choice" data-px="qpick" data-v="${c.value}" data-cue="choice:${c.value}" aria-keyshortcuts="${i + 1}" data-state="${r.last === c.value ? 'wrong' : ''}">${lbl(labelOf(a, c.value))}${r.last === c.value ? `<span class="mo-wrongx" aria-hidden="true">${ICON.cross}</span>` : ''}</button>`)
      .join('')}</div>`
  }

  function cardBlock(c: Shown, k: string, extra = ''): string {
    const lines = c.lines.filter((x) => x.trim())
    const [lead = '', why = ''] = lines
    return host.sheetCard(`<div class="mo-piece mo-coach mo-pcoach" data-k="${k}" data-card="${c.id}">${coachHtml({ lead: say(lead), why: say(why), ask: say(lines.slice(2).join(' ')) }, (x) => x, () => '').replace(/<\/div>\s*$/, `${extra}</div>`)}</div>`.replace(/<p class="mb-coach-[a-z]+"><\/p>/g, ''), k, 'always')
  }

  function quizHtml(v: Extract<QuizView, { kind: 'quiz' }>): string {
    const q = v.deck.q!
    setPicture(questionPicture(q, v))
    const out: string[] = [`<div class="mo-piece mo-pbar" data-k="qbar"><button type="button" class="mb-btn mb-btn-quiet mo-plink" data-px="home">‹ ${h('w.practice.back')}</button></div>`, dotsHtml(v.deck)]
    // the formula in the question band when no picture is drawn (§7.6)
    if (q.key && !['read', 'change', 'mistake', 'levels'].includes(q.kind)) out.push(`<p class="mo-piece mo-pband" data-k="qband-${q.n}">${markup(formula(sp(q.key)))}</p>`)
    q.asks.forEach((r, i) => {
      const openHere = r.state === 'open' && q.asks.slice(0, i).every((x) => x.state !== 'open')
      if (r.state === 'open' && !openHere) return
      out.push(`<p class="mo-piece mo-pq" data-k="qq-${q.n}-${i}">${say(promptOf(q, r.ask, i))}</p>`)
      if (q.kind === 'c2bo' && i === 0) out.push(`<p class="mo-piece mo-pcfgline" data-k="qcfg-${q.n}">${lbl(fill(sp(q.key!)).config.map((x) => `(${levelText(x.level)})^${x.count}`).join(''))}</p>`)
      if (openHere) out.push(controlHtml(q, r, v))
      else out.push(`<p class="mo-piece mo-pqv" data-k="qv-${q.n}-${i}" data-state="${r.state}">${r.state === 'right' ? ICON.check : ''}${lbl(labelOf(r.ask, r.value ?? r.ask.right))}</p>`)
      if (r.state === 'right') out.push(`<div class="mo-piece mo-pright" data-k="qr-${q.n}-${i}">${fbGood(rightLine(q, i))}</div>`)
    })
    if (v.card) {
      const missedAsk = q.asks.find((r) => r.tries > 0)?.ask
      out.push(cardBlock(v.card, `qcard-${q.n}-${q.asks.reduce((x, r) => x + r.tries, 0)}`, missedAsk ? host.lessonLink(missedAsk) : ''))
    }
    if (q.done) {
      if (q.madeKnown) out.push(`<p class="mo-piece mo-pknown" data-k="qk-${q.n}">${h('w.quiz.known', { row: isPairRow(q.row) ? pairDesc(q.row.slice(5) as PairRow) : formula(sp(q.row)) })}</p>`)
      out.push(`<div class="mo-piece mo-footrow" data-k="qnext-${q.n}"><button type="button" class="mb-btn mb-btn-main mo-foot" data-px="qnext" data-cue="next">${h('w.quiz.next')}</button></div>`)
    }
    return `<div class="mo-scroll mo-practice mo-pquiz" data-k="p-quiz">${out.join('')}</div>`
  }
  const fbGood = (text: string) => `<div class="mb-fb" data-tone="good">${ICON.check}<span>${say(text)}</span></div>`

  function alldoneHtml(): string {
    setPicture('')
    return `<div class="mo-scroll mo-practice" data-k="p-alldone"><div class="mo-piece mo-pbar" data-k="abar"><button type="button" class="mb-btn mb-btn-quiet mo-plink" data-px="home">‹ ${h('w.practice.back')}</button></div><p class="mo-piece" data-k="adone">${say(pt('w.quiz.alldone'))}</p><div class="mo-piece" data-k="aagain"><button type="button" class="mb-btn mb-btn-main" data-px="qagain" data-cue="next">${h('w.quiz.again')}</button></div></div>`
  }

  // ---- the series sheets (§6.6)
  function seriesPickerHtml(): string {
    setPicture('')
    const saved = savedPractice(solved()).series
    const open = seriesOpen(host.known())
    const rows = open
      ? SERIES_SHEETS.map((x) => `<button type="button" class="mb-btn mb-btn-soft mo-pseries" data-px="sopen" data-v="${x.id}" data-state="${saved.has(x.id) ? 'done' : 'open'}">${saved.has(x.id) ? ICON.check : ''}${x.keys.map((k) => markup(S(k))).join(', ')}</button>`).join('')
      : `<p>${h('w.series.picker.none')}</p>`
    return `<div class="mo-scroll mo-practice" data-k="p-spicker"><div class="mo-piece mo-pbar" data-k="sbar"><button type="button" class="mb-btn mb-btn-quiet mo-plink" data-px="home">‹ ${h('w.practice.back')}</button></div><h2 class="mo-piece" data-k="sph">${h('w.series.picker.title')}</h2><div class="mo-piece mo-pseries-list" data-k="spl">${rows}</div></div>`
  }
  function seriesHtml(v: Extract<QuizView, { kind: 'series' }>): string {
    const s = v.s
    const stage = R.stage(s)
    const focus = stage === 'bo' ? s.focus : null
    setPicture(desktop() && (focus ?? s.order[0]) ? diagramPicture(focus ?? s.order[0]!, fill(sp(focus ?? s.order[0]!)).fill, frame(), { axisWord: ctx.words.text('w.board.axis') }).html : '')
    const cards = s.order
      .map((k, i) => {
        const r = s.bo[k]!
        const shown = r.state !== 'open'
        const b = fill(sp(k)).bondOrder
        const pill = shown && b === 0 ? `<span class="mo-nobond">${h('w.series.nobond')}</span>` : ''
        const mv = stage === 'rank' ? `<span class="mo-card-mv"><button type="button" class="mo-pm" data-px="sup" data-v="${k}" aria-label="${pt('w.series.move.up', { S: S(k) }).replace(/\^/g, '')}"${i === 0 ? ' disabled' : ''}>↑</button><button type="button" class="mo-pm" data-px="sdown" data-v="${k}" aria-label="${pt('w.series.move.down', { S: S(k) }).replace(/\^/g, '')}"${i === s.order.length - 1 ? ' disabled' : ''}>↓</button></span>` : ''
        const tap = stage === 'bo' ? 'sfocus' : stage === 'stable' || stage === 'longest' ? 'spick' : 'scard'
        const wrong = (stage === 'stable' && s.stable.last === k) || (stage === 'longest' && s.longest?.last === k)
        return `<li class="mo-card mo-pscard" data-cue="card:${k}" data-focus="${focus === k ? 1 : 0}" data-state="${wrong ? 'wrong' : b === 0 && shown ? 'nobond' : ''}" data-lifted="${v.lifted === k ? 1 : 0}"><button type="button" class="mo-pscard-b" data-px="${tap}" data-v="${k}" aria-label="${(shown ? pt('w.series.card.aria', { S: S(k), bo: bo(b) }) : pt('w.series.card.aria.masked', { S: S(k) })).replace(/\^/g, '')}"><b>${markup(S(k))}</b>${pill}<span class="mo-wellbo" data-shown="${shown ? 1 : 0}">${shown ? bo(b) : ctx.words.text('w.check.masked')}</span></button>${mv}</li>`
      })
      .join('')
    const out: string[] = [`<div class="mo-piece mo-pbar" data-k="ssbar"><button type="button" class="mb-btn mb-btn-quiet mo-plink" data-px="spicker">‹ ${h('w.series.picker.title')}</button></div>`]
    let prompt = ''
    let howto = ''
    if (stage === 'bo') {
      prompt = pt('w.series.bo.prompt', { S: S(s.focus!) })
      howto = pt('w.series.bo.howto')
    } else if (stage === 'rank') {
      prompt = pt('w.series.rank.prompt')
      howto = pt('w.series.rank.howto')
    } else if (stage === 'stable') {
      prompt = pt('w.series.stable.prompt')
      howto = pt('w.series.pick.howto')
    } else if (stage === 'longest') {
      prompt = pt(s.longest!.ask.part === 'd0' ? 'w.series.long.prompt.bo0' : 'w.series.long.prompt')
      howto = pt('w.series.pick.howto')
    }
    if (prompt) out.push(`<p class="mo-piece mo-pq" data-k="sq-${stage}-${s.focus ?? ''}">${say(prompt)}</p><p class="mo-piece mo-small mo-how" data-k="sh-${stage}">${say(howto)}</p>`)
    out.push(`<p class="mo-piece mo-small mo-prail-l" data-k="stop">${h('w.series.top')}</p>`, `<ol class="mo-piece mo-railcards mo-prail" data-k="srail" data-kv="${s.order.join(',')}|${stage}|${s.focus}|${v.lifted}|${Object.values(s.bo).map((r) => r.state).join(',')}|${s.stable.last}|${s.longest?.last}">${cards}</ol>`, `<p class="mo-piece mo-small mo-prail-l" data-k="sbot">${h('w.series.bottom')}</p>`)
    if (stage === 'bo') out.push(`<div class="mo-piece mo-pnumrow" data-k="sbo-${s.focus}" data-kv=""><input class="mo-num" type="text" inputmode="decimal" maxlength="6" data-sin="bo" aria-label="${pt('w.series.bo.prompt', { S: S(s.focus!) }).replace(/\^/g, '')}"><button type="button" class="mb-btn mb-btn-main" data-px="sbocheck" data-cue="check">${h('w.sheet.4.btn')}</button></div>`)
    if (stage === 'rank') out.push(`<div class="mo-piece" data-k="srankb"><button type="button" class="mb-btn mb-btn-main" data-px="srank" data-cue="check">${h('w.series.rank.btn')}</button></div>`)
    if (v.right) out.push(`<div class="mo-piece mo-pright" data-k="sr-${v.right.length}-${stage}">${fbGood(v.right)}</div>`)
    if (v.card) out.push(cardBlock(v.card, `scard-${stage}-${v.card.lines.join('').length}`))
    if (s.done) out.push(`<div class="mo-piece mo-footrow" data-k="snext"><button type="button" class="mb-btn mb-btn-main mo-foot" data-px="snext" data-cue="next">${h('w.series.done.next')}</button></div>`)
    return `<div class="mo-scroll mo-practice mo-pseriesv" data-k="p-series">${out.join('')}</div>`
  }

  // ---- presses
  function answerQuiz(value: string) {
    if (view.kind !== 'quiz') return
    const v = view
    const q = v.deck.q!
    if (q.done) return
    const i = q.asks.findIndex((x) => x.state === 'open')
    const r = q.asks[i]!
    const prev = q.asks[i - 1]
    const given = prev && prev.ask.kind === 'unpaired' && prev.state === 'right' ? Number(prev.value) : undefined
    const verdict = judge(r.ask, value, { unpairedGiven: given })
    const out = D.answer(v.deck, value)
    if (out.event === 'none') return
    if (r.tries === 0) host.report(r.ask, out.event !== 'right')
    let card: Shown | null = null
    if (out.event !== 'right') card = cardFor(r.ask, value, verdict, out.tries)
    view = { ...v, deck: out.deck, card, picked: null }
    if (out.event === 'right') {
      pending = `[data-k="qr-${q.n}-${i}"]`
      host.hold(rightLine(out.deck.q!, i))
    }
    if (out.deck.q?.madeKnown && !q.madeKnown) {
      ctx.store.set(ctx.actions.markSolved(st(), D.savedIds(out.deck)))
      host.announce(pt('w.quiz.known', { row: isPairRow(q.row) ? pairDesc(q.row.slice(5) as PairRow) : formula(sp(q.row)) }))
    }
    if (out.deck.q?.done) view = { ...(view as typeof v), nextAt: performance.now() }
    host.repaint()
    if (out.deck.q?.madeKnown) requestAnimationFrame(() => {
      const b = ctx.regions.panel.querySelector<HTMLElement>('[data-px="qnext"]')
      ctx.feel('done')
      if (b && st().tier !== 'still') celebrate({ layer: ctx.fx, origin: ctx.root, button: b, stage: ctx.root, last: false })
    })
  }
  function seriesOut(o: R.SeriesOutcome, rightText: string | null, sel: string) {
    if (view.kind !== 'series' || o.event === 'none') return
    if (o.event === 'format' || o.event === 'not-half') {
      view = { ...view, card: { id: 'format', lines: [pt(o.event === 'format' ? 'w.sheet.4.fmt.text' : 'w.sheet.4.fmt.half', { w: '3', h: '0.5', hf: '1/2' })], gives: false } }
      return host.repaint()
    }
    const was = view.s
    view = { ...view, s: o.series, card: o.card ?? null, right: o.event === 'right' ? rightText : null, doneAt: o.series.done && !was.done ? performance.now() : view.doneAt }
    if (o.event === 'right') {
      pending = sel
      if (rightText) host.hold(rightText)
    }
    if (o.series.done && !was.done) {
      ctx.store.set(ctx.actions.markSolved(st(), [o.series.saved!]))
      if (!o.series.missed) requestAnimationFrame(() => {
        ctx.feel('done')
        const b = ctx.regions.panel.querySelector<HTMLElement>('[data-px="snext"]')
        if (b && st().tier !== 'still') celebrate({ layer: ctx.fx, origin: ctx.root, button: b, stage: ctx.root, last: false })
      })
    }
    host.repaint()
  }
  function press(t: HTMLElement): boolean {
    if (t.closest('[data-held]')) return true
    const mini = t.closest<HTMLElement>('.mo-mini-pick[data-order]')
    if (mini && view.kind === 'quiz') {
      answerQuiz(mini.dataset.order!)
      return true
    }
    const el = t.closest<HTMLElement>('[data-px]')
    if (!el || (el as HTMLButtonElement).disabled) return false
    const px = el.dataset.px!
    const v = el.dataset.v ?? ''
    switch (px) {
      case 'cnext':
      case 'cprev':
        if (view.kind !== 'cards') return true
        view = { ...view, i: Math.max(0, Math.min(view.rows.length - 1, view.i + (px === 'cnext' ? 1 : -1))) }
        host.swap()
        return true
      case 'cstart':
      case 'cskip':
        startQuiz()
        return true
      case 'qpick':
        answerQuiz(v)
        return true
      case 'level':
        if (view.kind === 'quiz') {
          view = { ...view, picked: v as LevelId }
          answerQuiz(v)
        }
        return true
      case 'qtally': {
        const b = ctx.regions.panel.querySelector<HTMLInputElement>('input[data-qin="b"]')?.value.trim() ?? ''
        const a = ctx.regions.panel.querySelector<HTMLInputElement>('input[data-qin="a"]')?.value.trim() ?? ''
        if (/^\d{1,2}$/.test(b) && /^\d{1,2}$/.test(a)) answerQuiz(`${Number(b)}:${Number(a)}`)
        return true
      }
      case 'qstack':
        if (view.kind === 'quiz' && view.stack.length < 6 && !view.stack.includes(v)) {
          view = { ...view, stack: [...view.stack, v] }
          ctx.feel('tick')
          host.repaint()
        }
        return true
      case 'qunstack':
        if (view.kind === 'quiz') {
          view = { ...view, stack: view.stack.filter((x) => x !== v) }
          host.repaint()
        }
        return true
      case 'qstackcheck':
        if (view.kind === 'quiz' && view.stack.length === 6) {
          const value = view.stack.join(',')
          view = { ...view, stack: [] }
          answerQuiz(value)
        }
        return true
      case 'qnext': {
        if (view.kind !== 'quiz' || !view.deck.q?.done) return true
        if (view.nextAt !== null && performance.now() - view.nextAt < ms('practiceNextIgnore')) return true
        const saved = view.again ? [] : solved()
        const d = D.next(view.deck, saved)
        view = d.q ? { ...view, deck: d, card: null, right: null, nextAt: null, picked: null, stack: [] } : { kind: 'alldone' }
        host.swap()
        return true
      }
      case 'qagain':
        startQuiz(true)
        return true
      case 'sopen':
        view = { kind: 'series', s: R.openSeries(v, seed()), card: null, right: null, doneAt: null, lifted: null }
        host.swap()
        return true
      case 'spicker':
        view = { kind: 'seriesPicker' }
        host.swap()
        return true
      case 'sfocus':
        if (view.kind === 'series') {
          view = { ...view, s: R.focus(view.s, v) }
          host.repaint()
        }
        return true
      case 'sbocheck': {
        if (view.kind !== 'series') return true
        const raw = ctx.regions.panel.querySelector<HTMLInputElement>('input[data-sin="bo"]')?.value ?? ''
        const k = view.s.focus!
        const ff = fill(sp(k))
        seriesOut(R.answerBo(view.s, raw), pt('w.quiz.right.bo', { S: S(k), b: ff.bonding, a: ff.antibonding, BO: bo(ff.bondOrder) }), `[data-k^="sr-"]`)
        return true
      }
      case 'sup':
      case 'sdown':
        if (view.kind === 'series') {
          view = { ...view, s: R.move(view.s, v, px === 'sup' ? -1 : 1) }
          ctx.feel('tick')
          host.repaint()
        }
        return true
      case 'scard':
        // tap a card, then the card whose place it takes (§6.6: tap a card and then the slot it goes to)
        if (view.kind === 'series' && R.stage(view.s) === 'rank') {
          if (view.lifted && view.lifted !== v) view = { ...view, s: R.place(view.s, view.lifted, view.s.order.indexOf(v)), lifted: null }
          else view = { ...view, lifted: view.lifted === v ? null : v }
          host.repaint()
        }
        return true
      case 'srank': {
        if (view.kind !== 'series') return true
        const top = [...view.s.order].sort((a, b) => fill(sp(b)).bondOrder - fill(sp(a)).bondOrder)
        seriesOut(R.checkRank(view.s), ctx.words.text(top.length >= 3 && fill(sp(top[1]!)).bondOrder === fill(sp(top[2]!)).bondOrder ? 'w.g7-1.right.tie' : 'w.g7-1.right', { S1: S(top[0]!), bo1: bo(fill(sp(top[0]!)).bondOrder), S2: S(top[1]!), bo2: bo(fill(sp(top[1]!)).bondOrder), S3: top[2] ? S(top[2]) : '', bo3: top[2] ? bo(fill(sp(top[2])).bondOrder) : '' }), `[data-k^="sr-"]`)
        return true
      }
      case 'spick': {
        if (view.kind !== 'series') return true
        const stage = R.stage(view.s)
        const ask = R.askOfStage(view.s)!
        const k = ask.right
        const line = stage === 'stable' ? ctx.words.text('w.g7-2.right.c', { S: S(k), bo: bo(fill(sp(k)).bondOrder) }) : ask.part === 'd0' ? ctx.words.text('w.g7-2.right.d0', { S: S(k) }) : ctx.words.text('w.g7-2.right.d', { S: S(k), bo: bo(fill(sp(k)).bondOrder) })
        seriesOut(R.pick(view.s, v), line, `[data-k^="sr-"]`)
        return true
      }
      case 'snext': {
        if (view.kind !== 'series') return true
        if (view.doneAt !== null && performance.now() - view.doneAt < ms('practiceNextIgnore')) return true
        const saved = savedPractice(solved()).series
        const at = SERIES_SHEETS.findIndex((x) => x.id === (view as { s: R.Series }).s.id)
        const nextId = [...SERIES_SHEETS.slice(at + 1), ...SERIES_SHEETS.slice(0, at + 1)].find((x) => !saved.has(x.id))?.id ?? SERIES_SHEETS[(at + 1) % SERIES_SHEETS.length]!.id
        view = { kind: 'series', s: R.openSeries(nextId, seed()), card: null, right: null, doneAt: null, lifted: null }
        host.swap()
        return true
      }
      case 'home':
        setPicture('')
        delete ctx.root.dataset.moPfold
        host.home()
        return true
    }
    return false
  }

  function key(e: KeyboardEvent): boolean {
    const t = e.target as HTMLElement
    if (view.kind === 'series' && t instanceof HTMLInputElement && t.dataset.sin && e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      press(ctx.regions.panel.querySelector<HTMLElement>('[data-px="sbocheck"]')!)
      return true
    }
    if (view.kind === 'series' && e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      const k = t.closest<HTMLElement>('.mo-pscard')?.dataset.cue?.slice(5)
      if (k) {
        e.preventDefault()
        view = { ...view, s: R.move(view.s, k, e.key === 'ArrowUp' ? -1 : 1) }
        host.repaint()
        requestAnimationFrame(() => ctx.regions.panel.querySelector<HTMLElement>(`[data-cue="card:${k}"] .mo-pscard-b`)?.focus())
      }
      return true
    }
    if (view.kind !== 'quiz' || !view.deck.q || view.deck.q.done) return false
    if (t instanceof HTMLInputElement && e.key === 'Enter' && t.dataset.qin) {
      e.preventDefault()
      e.stopPropagation()
      press(ctx.regions.panel.querySelector<HTMLElement>('[data-px="qtally"]')!)
      return true
    }
    // Find the mistake: the arrows move the focus between levels, Enter picks (§7.7)
    if (t.classList.contains('mo-plevel') && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      const levels = [...(board?.querySelectorAll<HTMLElement>('.mo-plevel') ?? [])]
      const i = levels.indexOf(t)
      const j = i + (e.key === 'ArrowUp' ? 1 : -1)
      if (levels[j]) {
        e.preventDefault()
        levels.forEach((x) => (x.tabIndex = -1))
        levels[j]!.tabIndex = 0
        levels[j]!.focus()
      }
      return true
    }
    if (t instanceof HTMLInputElement) return false
    const n = Number(e.key)
    if (!Number.isInteger(n) || n < 1 || e.altKey || e.ctrlKey || e.metaKey) return false
    const a = D.openAsk(view.deck)
    if (!a) return false
    if (a.kind === 'order') {
      const m = ctx.regions.panel.querySelectorAll<HTMLElement>('.mo-mini-pick[data-order]')[n - 1]
      if (m) answerQuiz(m.dataset.order!)
      return true
    }
    if (a.kind === 'stack' || a.kind === 'tallies' || a.kind === 'mistake') return false
    const c = a.choices?.[n - 1]
    if (c) {
      e.preventDefault()
      answerQuiz(c.value)
      return true
    }
    return false
  }

  function cueTarget(): HTMLElement | null {
    const sel =
      view.kind === 'quiz'
        ? view.deck.q?.done
          ? '[data-px="qnext"]'
          : '.mo-ptallies, .mo-pminis, .mo-ppicks, [data-k^="qc-"], .mo-pstack, [data-px="qstackcheck"]:not([disabled])'
        : view.kind === 'series'
          ? null
          : '[data-cue="next"], .mo-pseries-list'
    // the series glows what it asks for, in this order: a selector list would pick the first in the page, the rail above
    // the number box (design gate r1)
    const el = sel
      ? ctx.regions.panel.querySelector<HTMLElement>(sel)
      : (['[data-k^="sbo-"] input', '[data-px="snext"]', '.mo-prail', '[data-px="srank"]'].map((x) => ctx.regions.panel.querySelector<HTMLElement>(x)).find((x) => !!x) ?? null)
    if (view.kind === 'quiz' && view.deck.q && !view.deck.q.done && D.openAsk(view.deck)?.kind === 'mistake') return board?.querySelector<HTMLElement>('.mo-ppic') ?? null
    return el && el.getBoundingClientRect().width > 0 ? el : null
  }

  return {
    open(name) {
      open(name)
      pending = null
    },
    html(s, l) {
      say = s
      lbl = l
      if (view.kind === 'cards') return cardsHtml(view)
      if (view.kind === 'quiz') return quizHtml(view)
      if (view.kind === 'alldone') return alldoneHtml()
      if (view.kind === 'seriesPicker') return seriesPickerHtml()
      return seriesHtml(view)
    },
    checks: () => {
      if (pending) {
        const sel = pending
        pending = null
        requestAnimationFrame(() => host.moment()?.right(ctx.regions.panel.querySelector<HTMLElement>(sel)))
      }
      return ''
    },
    press,
    key,
    cue: () => (cueTarget() ? 'ask' : null),
    cueTarget,
    status(s) {
      if (view.kind === 'quiz' && view.deck.q) {
        const q = view.deck.q
        const open = q.asks.filter((x) => x.state === 'open').flatMap((x) => OPEN_KIND[x.ask.kind])
        setPracticeStatus(s, { open, species: q.key ? [q.key] : (q.keys ?? []).map(String) })
      } else if (view.kind === 'series') {
        setPracticeStatus(s, { open: R.stage(view.s) === 'done' ? [] : ['G7.1', 'G7.2', 'G4.3'], species: [...view.s.order] })
      }
    },
    peek() {
      if (view.kind === 'quiz') {
        const q = view.deck.q
        const a = D.openAsk(view.deck)
        return { view: 'quiz', row: q?.row, kind: q?.kind, key: q?.key, done: q?.done, right: a?.right ?? null, ask: a?.kind ?? null, choices: a?.choices?.map((c) => c.value) ?? null, known: [...view.deck.knownNow] }
      }
      if (view.kind === 'series') {
        const a = R.askOfStage(view.s)
        return { view: 'series', id: view.s.id, stage: R.stage(view.s), focus: view.s.focus, right: a?.right ?? null, order: [...view.s.order], done: view.s.done }
      }
      return { view: view.kind }
    },
    stop() {
      board?.remove()
      board = null
      delete ctx.root.dataset.moPfold
    },
  }
}

export { lessonTitle, moKey, ELEMENT }
