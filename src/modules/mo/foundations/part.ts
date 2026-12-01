// The foundations part (W4b, M-FOUND): the L0 to L2 and L6 screens in the screen host and the panel while one is open
// (foundations.md §0.1, §4), their cue (foundations.md §6), the Waves tab, F2-5's prediction before L3's faded fill,
// F2-6 before L4's worked H2, and the H1 to H4 shots. The stages draw the board (l0.ts, waves.ts, dia.ts); panel.ts
// writes the panel; this file holds them together: it opens the entry's screen, commits answers through actions.ts,
// times each reveal line and card, leads on with Next, and gives the glow and the hand.
import { fill as moFill, orderFor, parseMoKey } from '../../../chem/mo'
import { assessFill } from '../../../chem/mo-assess'
import { actOut, pose, ROUND, type CueFrame } from '../../../kit/cue'
import { SHOT } from '../../../kit/shot'
import type { Answer, Ask, State } from '../actions'
import { createPairView, PAIR_LOOK, type PairView } from '../diagram/pairview'
import { definePart, type PartCtx } from '../plug'
import { ms } from '../timing'
import { createDia } from './dia'
// M-EXTRAS: the extra lessons' screens
import { createExtras } from './extras'
import { createItems } from './items'
import { centerOf, commitFeel, haloOf, roundOf, type CueSpec, type Env, type Stage, type Ui } from './env'
import { createL0 } from './l0'
import { f24FillHtml, f25FillHtml, isCount, panelHtml } from './panel'
import { foundPick, runFilm } from './shot'
import { createWaves } from './waves'

/** The phone budget of a foundations screen (DS §6.1: the 54 px top bar; a panel of at least 200 px; foundations.md K0). */
const FIT = { topBar: 54, panelMin: 200, boardMin: 220 }
/** F2-5's pick, judged at L3's H3.apart. */
const F25 = 'screen:F2-5:1'

type Found = { cue: () => string | null; frame: (now: number, box: DOMRect, free: boolean) => CueFrame | null; busy: () => boolean; stop: () => void }
let found: Found | null = null

/** The lessons and entries whose screens this part opens (foundations.md §0.1). */
function screenDue(ctx: PartCtx, s: State): string | null {
  const a = ctx.actions
  if (s.mode === 'waves') return 'waves'
  if (!s.lesson || !s.entry) return null
  const list = a.screensOf(s)
  return list.find((sc) => a.partsOf(s, sc).some((p) => !a.partDone(s, p))) ?? null
}

function createFound(ctx: PartCtx): Found {
  const a = ctx.actions
  const host = ctx.host!
  const ui: Ui = { shown: new Set(), cards: new Set(), busy: false, tried: new Set(), openedAt: performance.now(), picked: null }
  const phone = () => !window.matchMedia('(min-width: 881px)').matches
  const tier = () => ctx.motion.fx().tier
  const env: Env = {
    ctx,
    get: () => ctx.store.getState(),
    set: (f) => ctx.store.update(f),
    answer: (ask, value) => void commit(ask, value),
    tier,
    phone,
    ui,
    repaint: () => paint(false),
    // a wait ends early when the module leaves; every caller checks `ctx.signal.aborted` after it (code review 6)
    wait: (t) =>
      tier() === 'still' || t <= 0 || ctx.signal.aborted
        ? Promise.resolve()
        : new Promise((r) => {
            const stop = () => {
              clearTimeout(id)
              r()
            }
            const id = setTimeout(() => {
              ctx.signal.removeEventListener('abort', stop)
              r()
            }, t)
            ctx.signal.addEventListener('abort', stop, { once: true })
          }),
  }
  const gone = () => ctx.signal.aborted
  const stages: Stage[] = [createL0(env), createWaves(env), createDia(env), createItems(env), createExtras(env)]
  let stage: Stage | null = null
  let shownScreen: string | null = null

  /** On a phone the screen takes the height its stage needs (within the board's budget), so the panel gets the rest and
   *  a card and Next stay in view (foundations.md K0, §4.5 phone budgets; DS §6.1 rules 2, 3, 5; design r1). Read only
   *  when no film runs (no layout during a shot). */
  function fitPhone() {
    const root = ctx.root
    const on = !!env.get().screen && phone() && window.innerHeight >= 500
    root.classList.toggle('mo-fscreen-on', on)
    if (!on) return root.style.removeProperty('--mo-fscreen-h')
    const stage = host.firstElementChild as HTMLElement | null
    if (!stage) return
    const top = stage.getBoundingClientRect().top
    // every element counts, absolutely placed ones too ("See it in 3D" hangs under the p pair), so nothing of the stage
    // spills over the panel (PM check: F1-P3 c's chip covered a pill)
    const bottom = Math.max(top, ...[...stage.querySelectorAll<HTMLElement>('*')].map((c) => c.getBoundingClientRect().bottom))
    const want = Math.ceil(bottom - top + 20 + host.scrollTop)
    const max = window.innerHeight - FIT.topBar - FIT.panelMin
    root.style.setProperty('--mo-fscreen-h', `${Math.max(FIT.boardMin, Math.min(max, want))}px`)
  }

  function paint(swap: boolean) {
    const s = env.get()
    if (!s.screen && !a.f25Fill(s) && !a.f24Fill(s)) return
    ctx.painter.paint('panel', s.screen ? panelHtml(env, s) : a.f24Fill(s) ? f24FillHtml(env, s) : f25FillHtml(env, s), swap)
    // a reveal can add to the stage ("See it in 3D"): the phone screen's height follows once no film runs (PM check:
    // F1-P3 c's chip hung over the panel)
    if (s.screen && !ui.busy && !ctx.shots.running()) fitPhone()
    // the newest card or reveal line and the Next under it come into view in the panel (a phone's panel scrolls; design
    // r1: a wrong check showed no card in view at 390 x 664)
    // no scroll (a forced layout) while a shot runs: it waits for the first paint after the shot (design r2)
    const seen = ui.cards.size + ui.shown.size
    if (seen > lastSeen) scrollDue = true
    lastSeen = seen
    if (scrollDue && !ctx.shots.running()) {
      scrollDue = false
      // the newest line first, then Next at the panel's foot, so both end in view (design r2)
      const last = [...ctx.regions.panel.querySelectorAll<HTMLElement>('.mo-fcard, .mo-freveal')].pop()
      const nxt = ctx.regions.panel.querySelector<HTMLElement>('[data-fact="next"]')
      const settle = () => {
        last?.scrollIntoView({ block: 'nearest' })
        nxt?.scrollIntoView({ block: 'end' })
      }
      settle()
      // DEMO-ITEMS: pieces still inflating in grow the panel after this scroll and pushed Next 16 px under a phone's
      // bottom edge (check-mo found-items, Full at 390x664): scroll once more when they have finished
      const growing = ctx.regions.panel.getAnimations({ subtree: true }).filter((x) => Number.isFinite(x.effect?.getComputedTiming().endTime ?? Infinity))
      if (growing.length) void Promise.allSettled(growing.map((x) => x.finished)).then(() => !gone() && !ctx.shots.running() && settle())
    }
    ctx.cue.wake()
  }
  let lastSeen = 0
  let scrollDue = false

  /** A new screen: its stage draws, the reveal state starts empty, the panel swaps. */
  function show(s: State) {
    stage?.stop()
    stage = null
    host.innerHTML = ''
    ui.shown.clear()
    ui.cards.clear()
    ui.tried.clear()
    ui.busy = false
    ui.openedAt = performance.now()
    shownScreen = s.screen
    host.hidden = !s.screen
    if (!s.screen) return
    stage = stages.find((x) => x.screens.includes(s.screen!)) ?? null
    stage?.build(host, s)
    // measured at the content's natural height, before it fills the region again
    ctx.root.style.removeProperty('--mo-fscreen-h')
    fitPhone()
    paint(true)
  }

  async function commit(ask: Ask, value: Answer) {
    const before = env.get()
    if (ui.busy) return
    env.set((s) => a.foundAnswer(s, ask, value))
    const s = env.get()
    if (s === before) return
    const key = a.askKey(ask)
    ui.tried.add(key)
    const rec = s.answers[key]!
    const settled = rec.right || rec.given
    if (!settled) {
      // a wrong try: the card arrives at +160 ms (DS §4.6), no haptic (DS §9 D7)
      await env.wait(ms('coachCard'))
      if (gone()) return
      ui.cards.add(`${key}#${rec.tries}`)
      paint(false)
      return
    }
    ui.busy = true
    paint(false)
    // F2-5's pick is judged by the fill: no verdict, line or card until H3.apart (l3 below)
    const deferred = s.screen === 'F2-5'
    try {
      if (stage?.committed) await stage.committed(key, s, before)
      // one haptic per answer, from one rule (no buzz on F2-5's pick: H3.apart gives it)
      const kind = commitFeel(s.screen, key, rec.right)
      if (kind) ctx.feel(kind)
    } finally {
      // a film that fails still lets the screen lead on
      if (!deferred) ui.shown.add(key)
      ui.busy = false
    }
    if (gone()) return
    stage?.sync(env.get(), env.get())
    // F1-I: Q1's card waits until Q2's shot is over, so nothing names the node while Q2 asks for it (review B7)
    const holdQ1 = s.screen === 'F1-I' && key.endsWith(':q1') && a.setupOf(s).startsWith('anti')
    if (s.screen === 'F1-I' && key.endsWith(':q2')) {
      const q1 = a.askKey({ item: 'F1-I', part: 'q1' })
      const r1 = env.get().answers[q1]
      if (r1 && !r1.right) ui.cards.add(`${q1}#${r1.tries}`)
    }
    if (!rec.right && !holdQ1 && !deferred) {
      await env.wait(ms('coachCard'))
      if (gone()) return
      ui.cards.add(`${key}#${rec.tries}`)
    }
    paint(false)
  }

  function next() {
    const s = env.get()
    // Next can enter during a shot's D (H4); it takes presses once the shot is over (DS §5.1)
    if (ui.busy || ctx.shots.running()) return
    let out = a.foundNext(s, Math.random)
    if (out === s) return
    // a screen of a lesson whose ladder M-GUIDED runs (L4's F2-6): its entry ends through the guided `next`
    if (!out.screen && s.screen !== 'F2-5' && s.lesson && !a.FOUND_LESSONS.includes(s.lesson)) {
      try {
        out = a.next(out)
      } catch {
        // M-GUIDED's step rules are not on this branch: the lesson waits on its entry
      }
    }
    const open = a.openPart(s)
    env.set(() => out)
    // H4's line is written by its own film at C + 120 (waves.ts playH4), never by this timer (design r1)
    if (open?.kind === 'next' && !(s.screen === 'F1-P2' && open.id === 'h4')) {
      const key = a.askKey(open.ask)
      void env.wait(SHOT.wordsAfterC).then(() => {
        if (gone()) return
        ui.shown.add(key)
        paint(false)
      })
    }
  }

  // ---- the panel's controls
  function onPanelClick(e: MouseEvent) {
    const s = env.get()
    if (!s.screen) return
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-fact]')
    if (!b) return
    const fact = b.dataset.fact
    const open = a.openPart(s)
    if (fact === 'next') return next()
    if (!open || open.kind !== 'ask') return
    const key = a.askKey(open.ask)
    if (fact === 'choice') return void commit(open.ask, { kind: 'choice', value: b.dataset.value! })
    if (fact === 'minus' || fact === 'plus') {
      const d = s.draft[key]
      const v = d?.kind === 'number' ? d.value : 0
      const nv = Math.max(0, Math.min(fact === 'plus' ? 16 : 16, v + (fact === 'plus' ? 1 : -1)))
      env.set((x) => a.setDraft(x, open.ask, { kind: 'number', value: nv }))
      return
    }
    if (fact === 'check') {
      if (isCount(s, open)) {
        const d = s.draft[key]
        return void commit(open.ask, d ?? { kind: 'number', value: 0 })
      }
      if (s.atom && (s.screen === 'F0-1' || s.screen === 'F0-1i')) return void commit(open.ask, { kind: 'atomFill', fill: s.atom.fill })
    }
  }
  function onKey(e: KeyboardEvent) {
    const s = env.get()
    if (!s.screen || e.altKey || e.metaKey || e.ctrlKey) return
    const k = Number(e.key)
    if (!Number.isInteger(k) || k < 1 || k > 5) return
    const btn = ctx.regions.panel.querySelector<HTMLElement>(`.mo-fchoice[data-key="${k}"]`) ?? host.querySelector<HTMLElement>(`.mo-ftile[data-key="${k}"], .mo-dichoice[data-key="${k}"]`)
    if (!btn) return
    e.preventDefault()
    btn.click()
  }

  // ---- L3's H3 (foundations.md F2-4, F2-5): the pair view over the board, and the shot when the fill is right
  let pv: PairView | null = null
  let pvEl: HTMLElement | null = null
  const played = new Set<string>()
  let pvFor: string | null = null
  function l3(s: State) {
    const phase = s.set ? s.ladder[s.set]?.phase : null
    // the pair view stays through the entry, so H3.forms' end frame (middle distance, the stick) outlasts the step
    // (design r2); a new entry or lesson takes it away
    const on = s.lesson === 'L3' && !s.screen && (phase === 'worked' || phase === 'faded') && !!s.species && (s.step === 'G3' || pvFor === s.entry)
    if (pvEl && pvFor !== s.entry) {
      pv?.stop()
      pv = null
      pvEl.remove()
      pvEl = null
    }
    if (!on) {
      pv?.stop()
      pv = null
      pvEl?.remove()
      pvEl = null
      return
    }
    if (!pvEl) {
      pvFor = s.entry
      pvEl = document.createElement('div')
      pvEl.className = 'mo-fpvboard'
      ;(host.parentElement ?? ctx.root).append(pvEl)
      const sp = parseMoKey(s.species!)
      const el = sp.ok ? sp.s.atoms[0] : 'H'
      pv = createPairView(pvEl, { atoms: [el, el], look: phone() ? PAIR_LOOK.phone : PAIR_LOOK.desktop, tier, fx: ctx.fx })
      pv.set({ distance: 'far', bondOrder: null, question: false })
    }
    const p = parseMoKey(s.species!)
    if (!p.ok || s.board.bank > 0) return
    const placed = Object.values(s.board.placed).reduce((n, v) => n + (v?.length ?? 0), 0)
    if (placed !== moFill(p.s).electrons || !assessFill(p.s, orderFor(p.s), s.board.placed).complete) return
    const id = `${s.entry}:${phase}`
    if (played.has(id)) return
    played.add(id)
    const shot = phase === 'worked' ? 'H3.forms' : 'H3.apart'
    void env.wait(ms('verdictDelay')).then(async () => {
      if (gone()) return
      const pick = foundPick(shot, { lesson: 'L3', phase, context: 'step' }, tier())
      const b = pick ? ctx.shots.beats(pick) : null
      const end = () => pv?.set({ distance: shot === 'H3.forms' ? 'middle' : 'far', bondOrder: shot === 'H3.forms' ? 1 : null, question: false })
      if (pv && b && pick && pick.version !== 'end') void pv.play(shot === 'H3.forms' ? 'forms' : 'apart', b)
      else end()
      // F2-5's verdict and reveal line land at H3.apart's C + 120, and a wrong pick's card after D (foundations.md F2-5
      // part 2: the verdict stays masked until the bank is empty; design r2)
      const f25 = shot === 'H3.apart' && !!env.get().answers[F25]
      // F2-4's line ("H2 forms") lands the same way on H3.forms (PM-2026-11-28 C3)
      const lineKey = f25 ? F25 : shot === 'H3.forms' ? 'screen:F2-4' : null
      let lined = false
      await runFilm(ctx, pick, (t, bb) => {
        if (!lineKey || lined || !(t === Infinity || (bb && t >= bb.C + SHOT.wordsAfterC))) return
        lined = true
        ui.shown.add(lineKey)
        paint(false)
      })
      if (gone()) return
      end()
      const r = env.get().answers[F25]
      if (f25 && r && !r.right) ui.cards.add(`${F25}#${r.tries}`)
      paint(false)
    })
  }

  // ---- the store
  const unsub = ctx.store.subscribe((s, before) => {
    // an entry opened afresh plays its H3 again; read before the early returns below, which an opening goes through
    // (code review of fix round 3, finding 4)
    if (a.foundOpened(before, s) && s.entry) for (const id of [...played]) if (id.startsWith(`${s.entry}:`)) played.delete(id)
    const due = screenDue(ctx, s)
    if (s.mode !== 'waves' && s.screen === 'waves') return env.set((x) => ({ ...x, screen: null }))
    if (due && !s.screen) return env.set((x) => a.openScreen(x, due))
    // a new entry, or the same entry opened again (F0-3i, F1-I): the screen rebuilds, so nothing carries over (code review 2)
    if (s.screen !== shownScreen || a.foundOpened(before, s)) show(s)
    else if (s.screen) {
      stage?.sync(s, before)
      if (!ui.busy && !ctx.shots.running()) fitPhone()
      paint(false)
    }
    if (!s.screen && ctx.root.classList.contains('mo-fscreen-on')) fitPhone()
    l3(s)
    // L3's faded He2 fill after F2-5: the panel keeps the pick unjudged and asks for the last 2 electrons
    if (!s.screen && (a.f25Fill(s) || a.f24Fill(s))) paint(false)
  })
  // the screen never sits scrolled sideways: a film or a drag that reaches past its sides scrolls it back (PM check:
  // after H2 on the Waves tab at 390 the screen sat 78 px to the left, cutting off the row names)
  host.addEventListener('scroll', () => {
    if (host.scrollLeft !== 0) host.scrollLeft = 0
  }, { signal: ctx.signal, passive: true })
  ctx.regions.panel.addEventListener('click', onPanelClick, { signal: ctx.signal })
  document.addEventListener('keydown', onKey, { signal: ctx.signal })
  // the module can open on the Waves tab
  const first = env.get()
  if (first.mode === 'waves') env.set((x) => a.openScreen(x, 'waves'))

  // ---- the cue (foundations.md §6; DS §4.12): one place glows, and the hand acts out the gesture, never the answer
  function spec(): CueSpec | null {
    const s = env.get()
    if (!s.screen || ui.busy) return null
    const st = stage?.cue(s)
    if (st) return st
    const panel = ctx.regions.panel
    const open = a.openPart(s)
    const q = (sel: string) => [...panel.querySelectorAll(sel)]
    const nxt = panel.querySelector('[data-cue="next"]')
    if (nxt) return { name: 'next', glow: [nxt], demo: { kind: 'none' } }
    if (!open || open.kind !== 'ask') return null
    const choices = q('.mo-fchoice')
    if (choices.length) {
      // a first-pick-final pick gets the glow and no hand (F2-5 part 1, the F1-P picks); elsewhere the round never
      // starts or ends on the right choice (DS §4.12, FD5; design r1)
      const vs = choices.map((el) => a.judgeFound(s, open.ask, { kind: 'choice', value: (el as HTMLElement).dataset.value ?? '' }))
      const final = vs.some((v) => !!v && a.answerTryOf(v) <= 1)
      const els = final ? [] : roundOf(choices, (_, i) => !!vs[i]?.right)
      return { name: 'choices', glow: choices, demo: els.length ? { kind: 'taps', els } : { kind: 'none' } }
    }
    if (isCount(s, open)) {
      const changed = !!s.draft[a.askKey(open.ask)]
      const el = panel.querySelector(changed ? '[data-cue="check"]' : '[data-cue="stepper:count"]')
      return el ? { name: changed ? 'check' : 'stepper:count', glow: [el], demo: { kind: 'point', el } } : null
    }
    const check = panel.querySelector('[data-cue="check"]')
    return check ? { name: 'check', glow: [check], demo: { kind: 'point', el: check } } : null
  }
  function frame(now: number, box: DOMRect, free: boolean): CueFrame | null {
    const sp = spec()
    if (!sp) return null
    const halos = sp.glow.map((el) => haloOf(el, box)).filter((h): h is NonNullable<typeof h> => !!h)
    const s = env.get()
    const tried = [...ui.tried].some((k) => a.partsOf(s).some((p) => a.askKey(p.ask) === k))
    const inPanel = (el: Element) => ctx.regions.panel.contains(el)
    const wait = now - ui.openedAt < ms('handFree')
    let hand: CueFrame['hand'] = null
    let carry: CueFrame['carry'] = null
    let next: number | undefined
    const d = sp.demo
    if (free && !tried && !wait && d.kind !== 'none') {
      const els = d.kind === 'taps' ? d.els : d.kind === 'point' ? [d.el] : [d.from]
      // on a phone the hand points only at board items; panel questions get the glow alone (D-0026)
      if (!(phone() && els.every(inPanel))) {
        const t = (now - ui.openedAt) / 1000
        if (d.kind === 'point') {
          const c = centerOf(d.el, box)
          hand = pose(c.x, c.y + 14, -90, 'point')
        } else if (d.kind === 'taps' && d.els.length) {
          // each target in turn with the same hold; the order the stage gives never ends a round on a right one
          const hold = ms('handTapHold')
          const i = Math.floor((t * 1000) / hold) % d.els.length
          const c = centerOf(d.els[i]!, box)
          hand = pose(c.x, c.y + 10, -90, 'demo', 1, 1)
          // the hand moves on to the next target then: a timed change the cue must be told of (kit cue, M-0032)
          next = hold - ((t * 1000) % hold)
        } else if (d.kind === 'drag' && d.to.length) {
          const legs = [d.from, ...d.to, d.from]
          const leg = Math.floor(t / ROUND) % (legs.length - 1)
          const r = actOut(t % ROUND, centerOf(legs[leg]!, box), centerOf(legs[leg + 1]!, box))
          hand = r.hand
          carry = null
          next = (ROUND - (t % ROUND)) * 1000
        }
      }
    }
    // every timed change is named: the hand's free wait after a screen opens, and its next stop in a demo
    const again = wait ? ms('handFree') - (now - ui.openedAt) : next
    return { halos, hand, carry, line: null, again }
  }

  return {
    cue: () => spec()?.name ?? null,
    frame,
    busy: () => ui.busy,
    stop: () => {
      unsub()
      ctx.root.classList.remove('mo-fscreen-on')
      ctx.root.style.removeProperty('--mo-fscreen-h')
      stage?.stop()
      pv?.stop()
      pvEl?.remove()
    },
  }
}

export const foundPart = definePart({
  id: 'found',
  host: 'screen',
  mount: (ctx) => {
    const mine = createFound(ctx)
    found = mine
    return () => {
      mine.stop()
      if (found === mine) found = null
    }
  },
  cue: () => found?.cue() ?? null,
  cueFrame: (now, box, free) => found?.frame(now, box, free) ?? null,
  busy: () => found?.busy() ?? false,
})
