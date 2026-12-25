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
import { f24FillHtml, f25FillHtml, frameFound, isCount, panelHtml } from './panel'
import { belowCue, firstShown, fitIn, focusOn, holdOff, holdOn, holdWhile, lastPressed, pinFoot, unpinFoot, releaseRight, rightMoment, scrollerOf, trackPress } from './right'
import { foundPick, runFilm } from './shot'
import { createWaves } from './waves'

/** The phone budget of a foundations screen (DS §6.1: the 54 px top bar; a panel of at least 200 px; foundations.md K0). */
const FIT = { topBar: 54, panelMin: 200, boardMin: 220 }
/** fix24: the pieces of a desktop's screen as drawn at size 1, [least width, height] over all its parts, and the most
 *  they grow. The screen's element is drawn that much larger, so the pieces fill the board and stay in its middle
 *  (`fitDesk`, mo.css fix24). A screen that is not here fits its own drawing to the board (the diagrams, L7, L10, X1), or
 *  fills it already (the ready check's boxes, the Waves tab). */
const DESK: Record<string, { w: number; h: number; max?: number }> = {
  'F0-3': { w: 588, h: 260 },
  'F0-3i': { w: 560, h: 300 },
  'F0-4': { w: 120, h: 130, max: 2 },
  'F1-1': { w: 520, h: 380 },
  'F1-2': { w: 520, h: 380 },
  'F1-3': { w: 540, h: 480 },
  'F1-4': { w: 540, h: 400 },
  'F1-5': { w: 540, h: 400 },
  'F1-6': { w: 400, h: 440 },
  'F1-I': { w: 540, h: 260 },
  'F1-P1': { w: 497, h: 352 },
  'F1-P2': { w: 497, h: 352 },
  'F1-P3': { w: 497, h: 352 },
  'L6-pair': { w: 497, h: 352 },
  'L6-count-atom': { w: 160, h: 160, max: 2.4 },
  'L6-count-six': { w: 304, h: 140, max: 2.4 },
  'X2-ozone': { w: 460, h: 640 },
}
const DESK_MAX = 1.6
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
  // R4 (MO rethink, SEAMS.md, lead ruling 2026-12-12): the screen host is shared with the map, practice and free
  // build's atom-view layers, so foundations draws into its own element and puts it in the host only while a screen is
  // open; the host is hidden exactly when it holds no layer (syncScreenHost)
  const screenHost = ctx.host!
  const host = document.createElement('div')
  host.className = 'mo-fhost'
  const mountHost = (on: boolean) => {
    if (on && host.parentElement !== screenHost) screenHost.prepend(host)
    if (!on) host.remove()
    screenHost.hidden = screenHost.childElementCount === 0
  }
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
    scale: () => deskK,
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
  trackPress(ctx)
  const stages: Stage[] = [createL0(env), createWaves(env), createDia(env), createItems(env), createExtras(env)]
  let stage: Stage | null = null
  let shownScreen: string | null = null
  /** fix9: the entry the panel was last painted for (a new item on the same screen keeps the screen, not its scroll). */
  let paintedEntry: string | null = null

  /** fix24: on a desktop the screen's element is drawn `deskK` times larger (mo.css): set before the stage reads its size,
   *  the same through the screen's parts, so nothing moves when a part ends. 1 on a phone. */
  let deskK = 1
  function fitDesk(screen: string | null) {
    const d = screen && !phone() ? DESK[screen] : undefined
    const w = screenHost.clientWidth - 32
    const h = screenHost.clientHeight - 36
    deskK = d && w > 0 && h > 0 ? Math.floor(Math.max(1, Math.min(d.max ?? DESK_MAX, w / d.w, h / d.h)) * 100) / 100 : 1
    host.style.setProperty('--mo-fk', String(deskK))
  }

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
    // fix1 (R2's camera): the box reads below are the screen as drawn, so they are true only on the flat tray. A
    // molecule's opening poses the tray in the atom view (0.9 and a tilt) before it goes flat, and measured then the
    // stage read about 35 px short (X1 N2 at 390x664: the board row 233 px, its lowest level under the panel). The
    // tray's turn is taken off for these reads and put back before the frame is drawn, so nothing shows of it
    const turn = host.closest('.mb-tray3d')?.querySelector<HTMLElement>('.mb-tray3d-turn') ?? null
    const turned = turn ? turn.style.transform : ''
    if (turn && turned && turned !== 'none') turn.style.transform = 'none'
    const top = stage.getBoundingClientRect().top
    // every element counts, absolutely placed ones too ("See it in 3D" hangs under the p pair), so nothing of the stage
    // spills over the panel (PM check: F1-P3 c's chip covered a pill); what F2-6's own box clips does not count
    const bottom = Math.max(top, ...[...stage.querySelectorAll<HTMLElement>(':not(.mo-f26fit *)')].map((c) => c.getBoundingClientRect().bottom))
    if (turn && turned && turned !== 'none') turn.style.transform = turned
    // the pieces stand a little lower inside the board's frame (mo.css --mo-frame-in); the panel does not move for it
    const inset = Number(getComputedStyle(stage).getPropertyValue('--mo-frame-in')) || 0
    const want = Math.ceil(bottom - top + 20 - inset + screenHost.scrollTop)
    const max = window.innerHeight - FIT.topBar - FIT.panelMin
    root.style.setProperty('--mo-fscreen-h', `${Math.max(FIT.boardMin, Math.min(max, want))}px`)
  }

  function paint(swap: boolean) {
    const s = env.get()
    if (!s.screen && !a.f25Fill(s) && !a.f24Fill(s)) return
    // W6-L08: held sideways the board puts its dock at the panel's top (diagram/board.ts size()); painting the panel took
    // it out, so at 844x340 H3's end frames had no dock until the board redrew. It goes back where it was.
    const dock = ctx.regions.dock
    const dockInPanel = dock.parentElement === ctx.regions.panel
    // R4: a desktop's panel in the Lewis frame (frameFound)
    ctx.painter.paint('panel', frameFound(env, s, s.screen ? panelHtml(env, s) : a.f24Fill(s) ? f24FillHtml(env, s) : f25FillHtml(env, s), !phone()), swap)
    if (dockInPanel && dock.parentElement !== ctx.regions.panel) ctx.regions.panel.prepend(dock)
    // a reveal can add to the stage ("See it in 3D"): the phone screen's height follows once no film runs (PM check:
    // F1-P3 c's chip hung over the panel)
    if (s.screen && !ui.busy && !ctx.shots.running()) fitPhone()
    // fix9: on a phone a new screen or entry starts at the panel's top, as a guided sub-step does (ui/panel.ts). The
    // painter keeps the scroll across a redraw, so the screen before's scroll carried over: L10's compare items at 844x340
    // opened at the most the panel could scroll (5 px, carried from the map's 145, or from the item before's Next at 74,
    // where Next opens the next item on the same screen with no swap) and cut the lesson title's first line at the
    // panel's top. The scrolls below (a card, Next, a control) still run after this
    // (fix24: an entry's next pass, worked to faded, is an opening too)
    const opened = `${s.entry} ${a.phaseOfState(s)}`
    const newEntry = opened !== paintedEntry
    paintedEntry = opened
    const fresh = (swap || newEntry) && phone()
    // Where the screen's first control (L10's two choices, a Check) and its glow ring (10.5 px past it) would sit under the
    // fold, the panel scrolls as far as brings them in, but only past the whole title and never past the question
    // (fix24: scrolled just far enough, it cut the title in half, and at L0's boxes the question's first line). Where
    // that is not enough it stays at its top
    if (fresh) {
      openAt()
      // the module's other parts (the head, the ledger, the tray) take their places for the new screen after this one, so
      // the board's height and the panel's place are read once more before the frame is drawn (F2-6 after a guided step
      // kept a board 85 px too tall, over the question)
      const at = ui.openedAt
      requestAnimationFrame(() => {
        if (gone() || ui.openedAt !== at || ui.busy || ctx.shots.running() || !env.get().screen) return
        fitPhone()
        if (!userScrolled) openAt()
      })
    }
    // M-RIGHT: the verdict shows: the right answer's moment starts now, while its film (if any) plays on
    if (momentFor && !momentFor.run && ui.shown.has(momentFor.key) && ctx.regions.panel.querySelector('[data-right]')) momentFor.run = moment(momentFor.key)
    // the newest card or reveal line and the Next under it come into view in the panel (a phone's panel scrolls; design
    // r1: a wrong check showed no card in view at 390 x 664)
    // no scroll (a forced layout) while a shot runs: it waits for the first paint after the shot (design r2)
    // (D-0050: a film after the moment, H4 at L6's end, brings its own reveal: the earlier why-line is no longer the one
    // the panel keeps in view)
    if (ctx.shots.running() && !ui.held && !momentFor && rightKey) {
      rightKey = null
      unpinFoot(ctx.regions.panel)
    }
    const seen = ui.cards.size + ui.shown.size
    if (seen > lastSeen) scrollDue = true
    lastSeen = seen
    if (scrollDue && !ctx.shots.running()) {
      scrollDue = false
      // the newest line first, then Next at the panel's foot, so both end in view (design r2)
      // (M-RIGHT: a why-line, `[data-right]`, is one of them)
      const last = [...ctx.regions.panel.querySelectorAll<HTMLElement>('.mo-fcard, .mo-freveal, [data-right]')].pop()
      const nxt = ctx.regions.panel.querySelector<HTMLElement>('[data-fact="next"]')
      // M-RIGHT: with no Next yet, the open part's control (the next count, pick or Check) comes in under the line, so
      // after a right answer's moment the next question is in view on a phone (F2-6's four counts outgrew the panel)
      // (a coach card that just arrived is what is read, so it keeps the view: design r1)
      // (only that paint: after a plain Next the panel scrolls as before, so a control a student is about to press does
      // not move under them a beat later; M-0049 round, found's F1-6 sort chips at 320x568)
      const ctl = !afterRight || nxt || last?.classList.contains('mo-fcard') ? null : [...ctx.regions.panel.querySelectorAll<HTMLElement>('.mo-fchoices, .mo-fcount, .mo-fcounts, .mo-fcheckbtn, .mo-fpaneltray')].pop()
      // fix24: where the next part is done on the board (F1-P1's flip), its question comes in under the line
      const ask = afterRight && !nxt && !ctl ? ([...ctx.regions.panel.querySelectorAll<HTMLElement>('.mo-fprompt')].pop() ?? null) : null
      afterRight = false
      // D-0050: the why-line of the answer just given is what stays in view, also when a reveal line follows it (F1-5);
      // on a phone Next sticks to the panel's bottom (mo.css), and a control under the fold gets the cue below
      const why = rightKey ? ctx.regions.panel.querySelector<HTMLElement>(`[data-right][data-k="why-${CSS.escape(rightKey)}"]`) : null
      const keep = why ?? (last?.hasAttribute('data-right') ? last : null)
      const settle = () => {
        // a why-line stays fully in view with what leads on under it (foundations/right.ts fitIn); else as before
        const sc = keep ? scrollerOf(keep) : null
        if (keep && sc) {
          const top = sc.getBoundingClientRect().top
          // Next: pinned to the panel's bottom on a phone when the two don't fit (D-0050 part 1)
          if (nxt) return pinFoot(ctx.regions.panel, sc, keep, nxt, top)
          fitIn(sc, keep, ctl ?? ask, top)
          // the control the glow is on (the next count's stepper, a pick, Check), when it is under the fold (part 2)
          const lead = spec()?.glow.find((e): e is HTMLElement => e instanceof HTMLElement && sc.contains(e)) ?? ctl
          // (a turn of the phone places it again at the new size: R-R3 C6)
          const cueAgain = (): void => {
            const sc2 = keep.isConnected ? scrollerOf(keep) : null
            if (sc2 && lead?.isConnected) belowCue(ctx.regions.panel, sc2, keep, lead, cueAgain)
          }
          if (ctl && lead) belowCue(ctx.regions.panel, sc, keep, lead, cueAgain)
          return
        }
        last?.scrollIntoView({ block: 'nearest' })
        nxt?.scrollIntoView({ block: 'end' })
        ctl?.scrollIntoView({ block: 'end' })
      }
      const place = () => {
        settle()
        titleWhole(ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll'), keep ?? last ?? null, nxt ?? ctl ?? ask)
      }
      place()
      // DEMO-ITEMS: pieces still inflating in grow the panel after this scroll and pushed Next 16 px under a phone's
      // bottom edge (check-mo found-items, Full at 390x664): scroll once more when they have finished
      // (W6 N3 di: only if the student has not scrolled the panel since, so a long film never pulls them back down)
      const growing = ctx.regions.panel.getAnimations({ subtree: true }).filter((x) => Number.isFinite(x.effect?.getComputedTiming().endTime ?? Infinity))
      const sc0 = last ?? nxt ? scrollerOf((last ?? nxt)!) : null
      const top0 = sc0?.scrollTop ?? 0
      if (growing.length) void Promise.allSettled(growing.map((x) => x.finished)).then(() => !gone() && !ctx.shots.running() && (!sc0 || Math.abs(sc0.scrollTop - top0) < 2) && place())
    }
    // W6 FD1: a Check or Next cut at the panel's foot (its top in view, its bottom past the scroller's edge) scrolls in
    // whole, its scroll margin keeping the lip clear (F2-6's Check sat 1 px under the edge at 390x664); one only partly in
    // view, never one the student scrolled away from
    // (also one wholly under the edge, as F2-6's Check at 375x548, until the student scrolls the panel themselves)
    // (never while a why-line is the line kept in view, D-0050: its own fit places what leads on)
    if (!ctx.shots.running() && !ui.busy && !ui.held && !rightKey) {
      const foot = [...ctx.regions.panel.querySelectorAll<HTMLElement>('[data-fact="next"], [data-fact="check"]')].pop()
      const sc = foot ? scrollerOf(foot) : null
      if (foot && sc) {
        watchScroll(sc)
        const r = foot.getBoundingClientRect()
        const q = sc.getBoundingClientRect()
        if (r.bottom > q.bottom + 0.5 && (r.top < q.bottom - 8 || !userScrolled) && !reach(sc, foot) && !fresh) foot.scrollIntoView({ block: 'nearest' })
      }
    }
    ctx.cue.wake()
  }
  /** A phone's new screen: the panel at its top, or where `reach` puts its button (or its first control). */
  function openAt() {
    const sc = ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll')
    if (!sc) return
    sc.scrollTop = 0
    const g = sc.querySelector<HTMLElement>('.mo-fchoices, .mo-fcount, .mo-fcounts, .mo-fcheckbtn')
    // the ring goes round a button (a group's last one), not round the group's lip under it
    const c = g ? ([...g.querySelectorAll<HTMLElement>('button')].pop() ?? g) : null
    const foot = [...sc.querySelectorAll<HTMLElement>('[data-fact="next"], [data-fact="check"]')].pop() ?? null
    if (!(foot && reach(sc, foot)) && c) reach(sc, c)
  }
  /** The top of `e` in the panel's content: layout boxes, not drawn ones, as in Full and Lite new pieces are still
   *  inflating in (a scale). */
  function topIn(sc: HTMLElement, el: HTMLElement): number {
    let top = 0
    for (let e: HTMLElement | null = el; e && e !== sc; ) {
      const p = e.offsetParent as HTMLElement | null
      top += e.offsetTop - (p && p !== sc && !sc.contains(p) ? sc.offsetTop + sc.clientTop : 0)
      e = p && sc.contains(p) ? p : null
    }
    return top
  }
  /** The bottom of a phone's lesson title in the panel's content, 0 where there is none. */
  function titleEnd(sc: HTMLElement): number {
    const t = sc.querySelector<HTMLElement>('.mo-fhead-row')
    return t && phone() ? topIn(sc, t) + t.offsetHeight : 0
  }
  /** Scrolls `sc` to `y`, with room at its end when the content is too short for it (right.ts keeps the same room). */
  function scrollFar(sc: HTMLElement, y: number) {
    const panel = ctx.regions.panel
    const had = parseFloat(panel.style.getPropertyValue('--mo-cue-room') || '0')
    const short = y - (sc.scrollHeight - sc.clientHeight)
    if (short > 0) {
      panel.style.setProperty('--mo-cue-room', `${Math.ceil(had + short)}px`)
      panel.dataset.moRoom = '1'
    }
    sc.scrollTop = Math.ceil(y)
  }
  /** fix24: brings `el` and its 10.5 px glow ring in at the panel's foot with the title whole or fully out and the open
   *  question whole. False, and no scroll, when the panel has no such place. */
  function reach(sc: HTMLElement, el: HTMLElement): boolean {
    const need = topIn(sc, el) + el.offsetHeight + 10.5 - sc.clientHeight
    if (need <= 0.5) return true
    const q = [...sc.querySelectorAll<HTMLElement>('.mo-fprompt')].pop()
    const y = Math.max(need, titleEnd(sc))
    if (y > (q ? topIn(sc, q) : topIn(sc, el))) return false
    scrollFar(sc, y)
    return true
  }
  /** fix24: a panel the app has scrolled never rests with the lesson's title cut: back to its top where `keep` and `foot`
   *  show there too, else on until the title is out. */
  function titleWhole(sc: HTMLElement | null, keep: HTMLElement | null, foot: HTMLElement | null) {
    if (!sc?.isConnected || !phone()) return
    const end = titleEnd(sc)
    if (sc.scrollTop < 0.5 || sc.scrollTop >= end - 0.5) return
    const pinned = ctx.regions.panel.dataset.moPin !== undefined && foot ? foot.offsetHeight + 20 : 0
    const fits = (e: HTMLElement | null, over: number) => !e || topIn(sc, e) + e.offsetHeight + over <= sc.clientHeight
    if (fits(keep, 8 + pinned) && (pinned || fits(foot, 10.5))) sc.scrollTop = 0
    else scrollFar(sc, end)
  }
  let lastSeen = 0
  /** W6 FD1: the student has scrolled the panel by hand on this screen (wheel, touch or keys), so a hidden foot stays put. */
  let userScrolled = false
  const watched = new WeakSet<HTMLElement>()
  function watchScroll(sc: HTMLElement) {
    if (watched.has(sc)) return
    watched.add(sc)
    for (const k of ['wheel', 'touchmove', 'keydown'] as const) sc.addEventListener(k, () => (userScrolled = true), { passive: true, signal: ctx.signal })
  }
  let scrollDue = false
  /** M-RIGHT: the next scroll is the one after a right answer's moment (what leads on comes in under the why-line). */
  let afterRight = false
  /** D-0050: the right answer on this screen whose why-line the panel keeps in view, until the next answer or screen. */
  let rightKey: string | null = null
  /** M-RIGHT: the right answer whose moment starts once its why-line is drawn (its verdict), and the running moment. */
  let momentFor: { key: string; run: Promise<void> | null } | null = null

  /** A new screen: its stage draws, the reveal state starts empty, the panel swaps. */
  function show(s: State) {
    stage?.stop()
    stage = null
    // M-RIGHT: a moment of the last screen ends with it
    releaseRight(ctx)
    rightKey = null
    unpinFoot(ctx.regions.panel)
    host.innerHTML = ''
    ui.shown.clear()
    ui.cards.clear()
    ui.tried.clear()
    ui.busy = false
    ui.held = null
    ui.lastLabel = null
    ui.howMore = false
    userScrolled = false
    ui.openedAt = performance.now()
    shownScreen = s.screen
    mountHost(!!s.screen)
    if (!s.screen) return
    stage = stages.find((x) => x.screens.includes(s.screen!)) ?? null
    fitDesk(s.screen)
    stage?.build(host, s)
    // measured at the content's natural height, before it fills the region again
    ctx.root.style.removeProperty('--mo-fscreen-h')
    fitPhone()
    paint(true)
  }

  async function commit(ask: Ask, value: Answer) {
    const before = env.get()
    // M-RIGHT: nor while a right answer's moment holds what leads on (a key or a focused board button would answer the
    // next part early; design gate r1)
    if (ui.busy || ui.held) return
    // M-RIGHT: a right answer holds what leads on from its first frame (the next part's controls and the cue), so it is
    // judged before the store hears it; a label drop judged on its own holds nothing, F2-5's pick waits for H3.apart
    // (D-0050: a new answer's line or card is what the panel shows next)
    rightKey = null
    unpinFoot(ctx.regions.panel)
    const judged = a.foundAnswer(before, ask, value)
    const jr = judged.answers[a.askKey(ask)]
    const holding = !!jr?.right && !before.answers[a.askKey(ask)]?.right && judged.screen !== 'F2-5'
    if (!holding) return commitJudged(ask, value, before, judged)
    // (a throw on the way lets go of the hold and paints again: review code r2 C3)
    await holdWhile(ui, a.askKey(ask), { on: () => holdOn(ctx), off: () => holdOff(ctx), settle: () => !gone() && paint(false) }, () => commitJudged(ask, value, before, judged))
  }
  async function commitJudged(ask: Ask, value: Answer, before: State, judged: State) {
    // W6 FD3: an answer that settles the part holds the panel busy from the store write, so the next part's prompt and
    // controls never paint for a frame before the reveal's film (the H2 short flashed the next prompt)
    const pre = judged.answers[a.askKey(ask)]
    if (pre && (pre.right || pre.given)) ui.busy = true
    env.set(() => judged)
    const s = env.get()
    if (s === before) {
      ui.busy = false
      return
    }
    const key = a.askKey(ask)
    ui.tried.add(key)
    const rec = s.answers[key]!
    const settled = rec.right || rec.given
    // M-RIGHT: a label sort's drop judged on its own (F1-6 part 3, F2-L, F2-I's labels): a right one gets its line and
    // the moment; the sort stays open, so nothing waits on it
    const label = value.kind === 'labels' ? Object.keys(value.map)[0] : undefined
    if (label && rec.parts?.[label]?.right && !before.answers[key]?.parts?.[label]?.right) {
      ui.lastLabel = { key, label }
      if (!settled) {
        paint(false)
        const line = ctx.regions.panel.querySelector<HTMLElement>(`[data-right][data-k="why-${CSS.escape(key)}-${CSS.escape(label)}"]`) ?? [...ctx.regions.panel.querySelectorAll<HTMLElement>('[data-right]')].pop() ?? null
        // the line comes into the panel's view with the labels still to place under it (a phone's tray is in the panel)
        const sc = line ? scrollerOf(line) : null
        if (line && sc) requestAnimationFrame(() => {
          const tray = ctx.regions.panel.querySelector<HTMLElement>('.mo-fpaneltray')
          fitIn(sc, line, tray, sc.getBoundingClientRect().top)
          titleWhole(sc, line, tray)
        })
        const zone = rec.answer?.kind === 'labels' ? rec.answer.map[label] : undefined
        void rightMoment(ctx, { anchor: firstShown(host.querySelector(`[data-zone="${zone}"]`), lastPressed(ctx), line?.querySelector('svg'), line), line, hold: false })
        return
      }
    }
    if (!settled) {
      // a wrong try: the card arrives at +160 ms (DS §4.6), no haptic (DS §9 D7)
      await env.wait(ms('coachCard'))
      if (gone()) return
      ui.cards.add(`${key}#${rec.tries}`)
      paint(false)
      return
    }
    ui.busy = true
    // M-RIGHT: the moment starts the frame its why-line shows (a film's C + 120 ms, paint() below), not at the film's
    // end (design gate r1, DS §5.1)
    if (rec.right && s.screen !== 'F2-5') momentFor = { key, run: null }
    paint(false)
    // F2-5's pick is judged by the fill: no verdict, line or card until H3.apart (l3 below)
    const deferred = s.screen === 'F2-5'
    try {
      if (stage?.committed) await stage.committed(key, s, before)
      // one haptic per answer, from one rule (no buzz on F2-5's pick: H3.apart gives it); M-RIGHT: a right answer's
      // haptic is its moment's success (below), so here only what the rule gives a handed-over answer
      const kind = rec.right ? null : commitFeel(s.screen, key, rec.right)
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
    // M-RIGHT: a right answer's moment, once its verdict shows (after the film that shows the answer): what leads on
    // (the next part, Next) waits for the why-line and the read pause; F2-5's verdict is H3.apart's (l3 below)
    if (rec.right && !deferred) {
      ui.held = key
      paint(false)
      const run = momentFor?.key === key ? (momentFor.run ?? (momentFor.run = moment(key))) : moment(key)
      try {
        await run
      } finally {
        if (momentFor?.key === key) momentFor = null
        if (ui.held === key) ui.held = null
      }
      if (gone()) return
      scrollDue = true
      afterRight = true
    }
    paint(false)
    // a keyboard user's focus, gone with the answered control, goes to what leads on (design gate r1)
    if (rec.right) focusOn(ctx.regions.panel.querySelector<HTMLElement>('[data-fact="next"]') ?? [...ctx.regions.panel.querySelectorAll<HTMLElement>('.mo-fchoices, .mo-fcount, .mo-fcheckbtn')].shift() ?? null)
  }
  /** M-RIGHT: the moment of the right answer `key` (foundations/right.ts), on its why-line and the control it answered. */
  function moment(key: string): Promise<void> {
    rightKey = key
    const panel = ctx.regions.panel
    const line = panel.querySelector<HTMLElement>(`[data-right][data-k="why-${CSS.escape(key)}"]`) ?? [...panel.querySelectorAll<HTMLElement>('[data-right]')].pop() ?? null
    const p = lastPressed(ctx)
    // the control pressed when it is still drawn, else the newest right pill (a pick's button leaves for its pill)
    const anchor = firstShown(stage?.rightAnchor?.(key, env.get()), p && (panel.contains(p) || host.contains(p)) ? p : null, [...panel.querySelectorAll('.mo-fpill.is-right')].pop(), line?.querySelector('svg'), line)
    const sc = line ? scrollerOf(line) : null
    if (line && sc) {
      fitIn(sc, line, null, sc.getBoundingClientRect().top)
      titleWhole(sc, line, null)
    }
    // the read pause counts the reveal lines drawn right under the why-line too (X2's two-line answers; review code r2)
    const more: string[] = []
    for (let e = line?.nextElementSibling; e instanceof HTMLElement && e.matches('.mo-freveal:not([data-right])'); e = e.nextElementSibling) more.push(e.textContent ?? '')
    return rightMoment(ctx, { anchor, line, text: [line?.textContent ?? '', ...more].join(' ').trim() })
  }

  function next() {
    const s = env.get()
    // Next can enter during a shot's D (H4); it takes presses once the shot is over (DS §5.1)
    if (ui.busy || ctx.shots.running()) return
    let out = a.foundNext(s, Math.random)
    if (out === s) return
    // D-0050: past Next, the last answer's why-line is not what the panel keeps in view (F1-6's sort after its count)
    rightKey = null
    unpinFoot(ctx.regions.panel)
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
    // H4's line is written by its own film at C + 120 (waves.ts playH4), never by this timer (design r1); the z beat's
    // by its turn film, 120 ms after the turn lands (waves.ts playTurn, W6 FD4)
    if (open?.kind === 'next' && !(s.screen === 'F1-P2' && (open.id === 'h4' || open.id === 'z'))) {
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
    if (fact === 'howmore') {
      ui.howMore = true
      paint(false)
      return
    }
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
    // M-RIGHT: no digit-key answer while a right answer's moment holds what leads on
    if (!s.screen || e.altKey || e.metaKey || e.ctrlKey || ui.held) return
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
      ;(screenHost.parentElement ?? ctx.root).append(pvEl)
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
      // M-RIGHT: F2-4's and a right F2-5's verdict is here: its moment starts with the line
      let held: Promise<void> | null = null
      // a right fill's (or a right F2-5 pick's) film plays quiet: the moment gives the success haptic
      const quiet = lineKey === 'screen:F2-4' || !!env.get().answers[F25]?.right
      await runFilm(ctx, pick, (t, bb) => {
        if (!lineKey || lined || !(t === Infinity || (bb && t >= bb.C + SHOT.wordsAfterC))) return
        lined = true
        ui.shown.add(lineKey)
        paint(false)
        if (quiet) held = moment(lineKey)
      }, { quiet })
      if (held) await held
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
  screenHost.addEventListener('scroll', () => {
    if (screenHost.scrollLeft !== 0) screenHost.scrollLeft = 0
  }, { signal: ctx.signal, passive: true })
  // fix24: a desktop window of another size: the pieces take the new board
  window.addEventListener('resize', () => {
    const s = env.get()
    const k = deskK
    if (!s.screen || ui.busy || ctx.shots.running()) return
    fitDesk(s.screen)
    if (deskK !== k) stage?.sync(s, s)
  }, { signal: ctx.signal })
  ctx.regions.panel.addEventListener('click', onPanelClick, { signal: ctx.signal })
  document.addEventListener('keydown', onKey, { signal: ctx.signal })
  // the module can open on the Waves tab
  const first = env.get()
  if (first.mode === 'waves') env.set((x) => a.openScreen(x, 'waves'))

  // ---- the cue (foundations.md §6; DS §4.12): one place glows, and the hand acts out the gesture, never the answer
  function spec(): CueSpec | null {
    const s = env.get()
    if (!s.screen || ui.busy || ui.held) return null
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
