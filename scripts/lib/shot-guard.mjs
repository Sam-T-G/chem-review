// The shot guard (P-SHOTS; CHECK-AUDIT-2026-11-30 §5 items 2 and 3): two checks that ride along with any MO browser
// path and need no code per shot. Installed on a session before its first page (`guardSession`), it watches the
// director's stamp (`__mo.shot()`) every frame and, for every shot the path plays:
//  - the end frame survives a redraw: once the shot is over and the page is at rest, it reads the end frame (every
//    element in the module's root, seen or not, and every piece of text a student or a screen reader meets), forces the
//    store's redraw (a new state object with a new `view`, as found-motion's M-0035 row does), waits for rest and reads
//    it again. Any difference in what is drawn is a finding: the end frame was drawn by the film and the state draws
//    something else (M-0035, the head "?" after G5.2, MF1's stale map rows).
//  - no answer before C: the answer pieces (PAYOFF: feedback lines, reveals, verdict marks, done words, chips) new in
//    the end frame (against the page just before the input or store write that started the shot) are the shot's
//    payoff. A payoff piece seen in any frame before the shot's C
//    beat, carrying a word the page did not show before the trigger (or a chip's new state), is an early answer
//    (H7's lines 1.1 s early, H10's words 1.7 s early).
// A piece is the visible text under one text holder (a paragraph, a button, a list item, a painter piece, a chip...),
// `aria:<label>` for an aria-label a screen reader can reach, `live:<text>` for a live region's text (read out even
// when it is transparent) and `chip:<name>=<state>` for a check chip. "Visible" is checkVisibility() with opacity and
// visibility, plus a box: a text line or element squashed to nothing by a transform counts as not drawn.
//
// The path never races the guard: every input, store write and page open through the session first waits until the
// guard's end check is over (`idle()`), and a record whose check was cut short says so instead of passing.
// The guard reads only; the one write is the redraw, a state equal in value to the one it replaces.

/** Never read: the kit's fx layer (glow, hand, sparks), the term card and scrim, the safe-area probe. */
export const GUARD_SKIP = '.mb-fx, .mb-termcard, .mb-termscrim, .mo-safe-probe'
/** The elements whose text forms one piece. */
export const HOLDERS = 'p, li, h1, h2, h3, h4, h5, h6, button, label, figcaption, caption, td, th, dt, dd, legend, text, [role], [data-k], [data-chip], .mo-piece'
/**
 * The pieces that carry an answer, the only ones judged for "no payoff before C": feedback lines (`mb-fb`, the guided
 * panel's right line with `data-tone="good"`), foundations' reveals and verdict marks, the done screen's line, end line, table
 * and buttons (not its title), the board's spoken line, and every check chip. DESIGN-SPEC P2: "chips change at the payoff; words start at
 * least 120 ms after the payoff frame". A label, question or choice that arrives with the shot's action (H10's lineup
 * names in its B, the next step's question after a worked move) is not one.
 */
export const PAYOFF = '.mb-fb, .mo-freveal, .is-right, .is-wrong, .mo-doneline, .mo-doneend, .mo-donetable, .mo-donebtns, .mo-say'
/** A piece first seen this many ms before C still counts as at C (one frame of the stamp's own lag, and the sampling). */
export const EARLY_TOLERANCE_MS = 100
/**
 * Shots whose step answer comes first by design: the step's own right line and chip (S1) show at the commit and the
 * shot follows, with no words of its own. Its words are the step's, and so is a chip first seen before it starts.
 */
export const AFTER_S1 = {
  'H7.magnet': 'DESIGN-SPEC §4.10 "G5.2 right": the S1 pop, then the magnet starts at the payoff + 440 ms',
  'H-BOND': 'lead ruling 2026-12-05, DS §4.10 S1 + P2: G4.3 is an S1 step, its payoff is the S1 pop at the commit',
  'H6.order': 'lead ruling 2026-12-05, DS §4.10 S1 + P2: G4.3 is an S1 step, its payoff is the S1 pop at the commit',
  'H5.pick': 'lead ruling 2026-12-05, DS §4.10 S1 + P2: G2 is an S1 step, its payoff is the S1 pop at the commit',
  'H8.length': 'lead ruling 2026-12-05, DS §4.10 S1 + P2: each G7.2 is an S1 step, its payoff is the S1 pop at the commit',
}
/** P2: words start at least this many ms after the payoff frame; after an S1 step that frame is the commit (S1). */
export const S1_WORDS_MS = 120
/** Sampling lag allowed against S1 + 120 ms: about one frame. */
export const S1_TOLERANCE_MS = 20

/**
 * Whether a payoff piece `k` first seen at `t` is early for shot `o` ({ name, C, startedAt }), with `s1` the commit's time
 * (the input or store write that started the chain): `{ ms, ref }`, or null. After an S1 step (AFTER_S1) a chip may
 * change at S1 and words wait until S1 + 120 ms (lead ruling 2026-12-05); any other shot shows its payoff from its C.
 * Stringified into the page with the guard, so it uses nothing outside itself.
 */
export function earlyOf(t, k, o, s1, cfg) {
  if (cfg.afterS1.includes(o.name)) {
    if (k.startsWith('chip:')) return null
    const at = s1 + 120 // S1_WORDS_MS; the 20 below is S1_TOLERANCE_MS (no module scope in the page)
    return t < at - 20 ? { ms: Math.round(at - t), ref: 'S1 + 120 ms' } : null
  }
  return o.C !== null && t < o.C - cfg.tolerance ? { ms: Math.round(o.C - t), ref: 'C' } : null
}
/**
 * Shots that reveal nothing of their own and lead into the shot after them (a `then` pick). A piece first seen while one
 * of them runs is judged against the C of the shot that follows. H9.lead: terms-and-nav.md §9.6 "Hand-off from H9 on
 * L14" (the done screen steps aside for H10; H10's words are H10's payoff, BUILD-LOG 2026-11-29 M-MAP r1).
 */
export const LEADS = { 'H9.lead': 'terms-and-nav.md §9.6: the hand-off into H10; its words are H10\'s payoff' }

/** At rest: no shot, tween, film or finite animation in the module (the `skip` layers and endless idle loops aside), and
 *  no right answer's moment holding what leads on (M-RIGHT `data-mo-right`: the end frame is drawn when it lets go).
 *  `m` is `window.__mo`, `r` the module root. Pure over its arguments, so it is stringified into the page and unit
 *  tested here (W6 RD5). */
export function restRule(m, r, skip) {
  if (!m || !r) return true
  if (m.motion.busy) return false
  if (r.dataset.moRight !== undefined) return false
  const st = m.shot()
  if (st && !st.done) return false
  if (r.querySelector('[data-mo-film]')) return false
  return !r.getAnimations({ subtree: true }).some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity && !a.effect?.target?.closest?.(skip))
}

/** Runs in the page (stringified into an init script): the watcher. `cfg` carries the selectors above. */
function installShotGuard(win, cfg, earlyOf, restRule) {
  if (win.__shotGuard) return
  const doc = win.document
  const now = () => win.performance.now()
  const raf = (fn) => { fn.censusTag = 'probe'; return win.requestAnimationFrame(fn) }
  const root = () => doc.querySelector('.mo')
  const done = [] // finished records, handed to node by take()
  let chain = null // the shots playing as one chain: { recs: [...], baseline, seen: Map piece -> { t, shot } }
  let lastKey = null
  let check = null // the end check in progress (a promise)
  let snap = null // the last snapshot taken at an input or a store write: { t, pieces: Map }
  let ownUntil = 0 // store changes before this time are the guard's own redraw
  let poked = false
  let wrapped = null

  const exposed = (el) => !el.closest('[aria-hidden="true"]') && el.checkVisibility({ visibilityProperty: true })
  /** The pieces drawn now: piece -> count. */
  function pieces() {
    const out = new Map()
    const r = root()
    if (!r) return out
    const add = (k) => out.set(k, (out.get(k) ?? 0) + 1)
    const seen = new Map()
    const visible = (el) => {
      if (!seen.has(el)) seen.set(el, el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      return seen.get(el)
    }
    const range = doc.createRange()
    const byHolder = new Map()
    const walker = doc.createTreeWalker(r, win.NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent.replace(/\s+/g, ' ').trim()
      if (!t) continue
      const p = n.parentElement
      if (!p || p.closest(cfg.skip) || !visible(p)) continue
      range.selectNodeContents(n)
      if (![...range.getClientRects()].some((q) => q.width > 0.5 && q.height > 0.5)) continue
      const h = p.closest(cfg.holders) ?? p
      if (!byHolder.has(h)) byHolder.set(h, [])
      byHolder.get(h).push(t)
    }
    // the pieces that carry an answer (PAYOFF), kept beside the map so the redraw comparison reads the same keys
    out.pay = new Set()
    for (const [h, list] of byHolder) {
      const k = list.join(' ')
      add(k)
      if (h.closest(cfg.payoff)) out.pay.add(k)
    }
    for (const el of r.querySelectorAll('[data-chip]')) if (!el.closest(cfg.skip) && visible(el)) add(`chip:${el.dataset.chip}=${el.dataset.state ?? ''}`)
    for (const el of r.querySelectorAll('[aria-label]')) if (!el.closest(cfg.skip) && exposed(el)) add(`aria:${el.getAttribute('aria-label').replace(/\s+/g, ' ').trim()}`)
    for (const el of r.querySelectorAll('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"]')) {
      const t = el.textContent.replace(/\s+/g, ' ').trim()
      if (t && !el.closest(cfg.skip) && exposed(el)) add(`live:${t}`)
    }
    return out
  }

  const ATTRS = ['data-k', 'data-cue', 'data-act', 'data-v', 'data-value', 'data-fact', 'data-slot', 'data-chip', 'data-state', 'data-dot', 'data-box', 'data-axis', 'data-lesson', 'data-done', 'data-tone']
  const keyOf = (el) => `${el.tagName.toLowerCase()}${[...el.classList].sort().map((c) => `.${c}`).join('')}${ATTRS.filter((a) => el.hasAttribute(a)).map((a) => `[${a}=${el.getAttribute(a)}]`).join('')}`
  /** The end frame: each element's key with how many of its kind are drawn and how many are not, the keys that were
   *  moving (an idle bob or blink, or any running animation, on them or above them), and the pieces. */
  function frame() {
    const r = root()
    const els = new Map()
    const moving = new Set()
    if (!r) return { els, moving, pieces: new Map() }
    const anim = new Map()
    const animating = (el) => {
      if (!el || el === r.parentElement) return false
      if (!anim.has(el)) anim.set(el, el.getAnimations().some((a) => a.playState === 'running') || animating(el.parentElement))
      return anim.get(el)
    }
    for (const el of r.querySelectorAll('*')) {
      if (el.closest(cfg.skip)) continue
      const k = keyOf(el)
      if (animating(el)) { moving.add(k); continue }
      const b = el.getBoundingClientRect()
      const v = el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && b.width > 0.5 && b.height > 0.5
      const c = els.get(k) ?? [0, 0]
      c[v ? 0 : 1]++
      els.set(k, c)
    }
    return { els, moving, pieces: pieces() }
  }
  /** What differs between two frames, leaving out keys that were moving in either. */
  function diff(a, b) {
    const out = []
    for (const k of new Set([...a.els.keys(), ...b.els.keys()])) {
      if (a.moving.has(k) || b.moving.has(k)) continue
      const x = a.els.get(k) ?? [0, 0]
      const y = b.els.get(k) ?? [0, 0]
      // only what is drawn: an element the redraw adds or drops while it stays hidden changes nothing on screen
      if (x[0] !== y[0]) out.push(`${k}: drawn ${x[0]}->${y[0]}, hidden ${x[1]}->${y[1]}`)
    }
    for (const k of new Set([...a.pieces.keys(), ...b.pieces.keys()])) {
      const x = a.pieces.get(k) ?? 0
      const y = b.pieces.get(k) ?? 0
      if (x !== y) out.push(`"${k.slice(0, 90)}": ${x}->${y}`)
    }
    return out
  }

  const handle = () => win.__mo
  /** At rest: no shot, tween, film or finite animation in the module (the fx layer and endless idle loops aside), and no
   *  right answer's moment holding what leads on (M-RIGHT `data-mo-right`: the end frame is drawn when it lets go). */
  function restNow() {
    return restRule(handle(), root(), cfg.skip)
  }
  const frameP = () => new Promise((res) => raf(() => res(now())))
  /** Resolves once the page has been at rest for `hold` ms, or after `max` ms (then `calm` is false). */
  async function settle(hold, max) {
    const t0 = now()
    let since = null
    for (;;) {
      const t = await frameP()
      if (restNow()) { since ??= t; if (t - since >= hold) return true } else since = null
      if (t - t0 > max) return false
    }
  }

  function where() {
    const s = handle()?.store.getState()
    return s ? `${s.lesson ?? '-'}/${s.entry ?? '-'} ${s.screen ?? s.step ?? '-'}` : '-'
  }
  function takeSnap() {
    snap = { t: now(), pieces: pieces(), seen: new Map() }
  }
  // the page just before an input reaches the app: capture listeners on the window run before the module's own
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown']) win.addEventListener(type, () => { if (!chain || chain.over) takeSnap() }, true)

  function wrapStore() {
    const m = handle()
    if (!m || wrapped === m.store) return
    wrapped = m.store
    const set = m.store.set
    // a write from outside the module (the path's setup) is a trigger too: the page as it was just before it
    m.store.set = (next) => {
      if (now() >= ownUntil && (!chain || chain.over) && (!snap || now() - snap.t > 150)) takeSnap()
      return set(next)
    }
    m.store.subscribe(() => { if (now() >= ownUntil) poked = true })
  }

  async function endCheck(c) {
    const calm = await settle(250, 4000)
    if (chain !== c) return
    const last = c.recs[c.recs.length - 1]
    const before = frame()
    c.end = before.pieces
    poked = false
    const n = c.recs.length
    const st = handle().store
    const g = st.getState()
    ownUntil = now() + 80
    st.set({ ...g, view: { ...g.view } })
    const calm2 = await settle(300, 4000)
    const after = frame()
    // a shot that starts on the redraw is a finding of its own: the state plays the film again
    if (c.recs.length !== n) last.redraw = { diff: [`the redraw started ${c.recs.slice(n).map((r) => r.name).join(', ')}`] }
    else if (poked) last.redraw = { cut: 'the state changed during the redraw check' }
    else last.redraw = { diff: diff(before, after).slice(0, 12), calm: calm && calm2 }
    c.over = true
    finish(c)
  }
  function finish(c) {
    const base = c.baseline?.pieces ?? new Map()
    // the visible payoff only: an aria label or live text is for a screen reader, which hears the commit at once (no
    // film to wait for); both still count in the redraw comparison above
    const payoff = [...c.end.keys()].filter((k) => !base.has(k) && (k.startsWith('chip:') || c.end.pay?.has(k)))
    // a piece tells something new only with a word the page did not show before the trigger: a holder whose text was
    // regrouped (a stepper gone from beside a question) or that lost a word (the head's "?") shows nothing early
    const words = (k) => k.toLowerCase().split(/[\s.,:;!?()]+/).filter(Boolean)
    const known = new Set([...base.keys()].filter((k) => !k.startsWith('chip:')).flatMap(words))
    const novel = (k) => (k.startsWith('chip:') ? [k] : words(k).filter((w) => !known.has(w)))
    const ownerAt = (t) => {
      // the shot running at t; a lead-in passes its pieces to the shot after it
      let i = c.recs.findIndex((r, j) => t < (c.recs[j + 1]?.startedAt ?? Infinity))
      if (i < 0) i = 0
      while (cfg.leads.includes(c.recs[i].name) && i + 1 < c.recs.length) i++
      return c.recs[i]
    }
    for (const r of c.recs) r.early = []
    for (const k of payoff) {
      const s = c.seen.get(k)
      if (!s) continue
      const o = ownerAt(s.t)
      const nw = novel(k)
      if (!nw.length) continue
      const e = earlyOf(s.t, k, o, c.baseline?.t ?? o.startedAt, cfg)
      if (e) o.early.push({ piece: k.slice(0, 120), novel: nw.slice(0, 6).join(' '), ms: e.ms, ref: e.ref })
    }
    for (const r of c.recs) done.push({ ...r, payoff: payoff.slice(0, 8).map((k) => k.slice(0, 60)), baseline: c.baseline ? c.baseline.pieces.size : null, baseAge: c.baseline ? Math.round(c.recs[0].startedAt - c.baseline.t) : null })
  }

  function sample(c) {
    const t = now()
    for (const k of pieces().keys()) if (!c.seen.has(k)) c.seen.set(k, { t })
  }
  function tick() {
    raf(tick)
    const m = handle()
    if (!m) return
    wrapStore()
    const st = m.shot()
    // between an input and the shot it starts (H7.magnet starts 440 ms after S1), each new piece's first frame
    if (snap && (!chain || chain.over) && now() - snap.t < 3000) for (const k of pieces().keys()) if (!snap.pieces.has(k) && !snap.seen.has(k)) snap.seen.set(k, { t: now() })
    const key = st ? `${st.name}@${st.startedAt}` : null
    if (key && key !== lastKey) {
      lastKey = key
      const rec = { name: st.name, version: st.version, cuts: st.cuts, startedAt: st.startedAt, C: null, where: where(), redraw: null, early: [] }
      if (chain && !chain.over) {
        // a `then` pick or a shot started before the last one came to rest: one chain, judged at its end
        chain.recs.push(rec)
      } else {
        const base = snap && snap.t <= st.startedAt && st.startedAt - snap.t < 3000 ? snap : null
        chain = { recs: [rec], baseline: base, seen: new Map(), end: null, over: false }
        // what showed between the trigger and the first frame: the pieces new since the trigger, at the trigger's time
        if (base) {
          for (const [k, v] of base.seen) chain.seen.set(k, v)
          for (const k of pieces().keys()) if (!base.pieces.has(k) && !chain.seen.has(k)) chain.seen.set(k, { t: now() })
        }
      }
    }
    if (!chain || chain.over) return
    const rec = chain.recs[chain.recs.length - 1]
    if (st && `${st.name}@${st.startedAt}` === `${rec.name}@${rec.startedAt}`) {
      if (st.beats.C !== undefined) rec.C = st.beats.C
      if (st.skipped) rec.skipped = true
      if (st.beats.C === undefined && !st.done && st.version !== 'end') sample(chain)
      if (st.done && !check) {
        const c = chain
        check = endCheck(c).catch((e) => { c.recs[c.recs.length - 1].redraw = { cut: `the check threw: ${e}` }; c.over = true; finish(c) }).finally(() => { check = null })
      }
    }
  }
  raf(tick)

  win.__shotGuard = {
    /** Resolves once no end check is running and the last shot's check is over (or 8 s pass). */
    async idle() {
      const t0 = now()
      while ((check || (chain && !chain.over && handle()?.shot()?.done)) && now() - t0 < 8000) await (check ?? frameP())
      return true
    },
    /** The finished records since the last take. */
    take() {
      // a chain still playing when the path leaves the page or ends its block is a record with no check, never nothing
      if (chain && !chain.over) {
        chain.over = true
        for (const r of chain.recs) done.push({ ...r, redraw: { cut: 'the path went on before the shot ended' }, early: [], payoff: [], baseline: null, baseAge: null })
      }
      return done.splice(0)
    },
  }
}

/**
 * Puts the guard on a session: the init script for every page it opens, and its input, store and page-open calls
 * wait for the guard's end check first. Call before the session's first `goto`. `s.shotRecords` collects every
 * finished record (each page's are taken before the next page opens, and by `takeRecords`).
 */
export async function guardSession(s) {
  const cfg = { skip: GUARD_SKIP, holders: HOLDERS, payoff: PAYOFF, tolerance: EARLY_TOLERANCE_MS, leads: Object.keys(LEADS), afterS1: Object.keys(AFTER_S1) }
  await s.page.addInitScript({ content: `(${installShotGuard})(window, ${JSON.stringify(cfg)}, ${earlyOf}, ${restRule});` })
  s.shotRecords = []
  const idle = () => s.page.evaluate(() => window.__shotGuard?.idle()).catch(() => undefined)
  const pull = async () => {
    await idle()
    const got = await s.page.evaluate(() => window.__shotGuard?.take() ?? []).catch(() => [])
    s.shotRecords.push(...got)
  }
  const goto = s.goto.bind(s)
  const down = s.down.bind(s)
  const key = s.key.bind(s)
  const ev = s.eval.bind(s)
  s.goto = async (path) => { await pull(); return goto(path) }
  s.down = async (p) => { await idle(); return down(p) }
  s.key = async (name) => { await idle(); return key(name) }
  // reads wait too: a path's store write goes through eval, and a read during the redraw would see it half done
  s.eval = async (fn, arg) => { await idle(); return ev(fn, arg) }
  s.takeShots = async () => { await pull(); return s.shotRecords.splice(0) }
  return s
}

/** The checks for the records of one session: [{ ok, label }]. `tier` decides whether early answers are judged (not in
 *  Still, where every shot is its end frame). */
export function judgeRecords(records, tag, tier) {
  const out = []
  for (const r of records) {
    const at = `${r.name} (${r.version}) at ${r.where}`
    if (r.redraw?.cut) out.push({ ok: false, label: `${tag}: ${at}: the redraw check could not run: ${r.redraw.cut}` })
    else if (r.redraw && r.redraw.calm === false) out.push({ ok: false, label: `${tag}: ${at}: the redraw check could not run: the page did not come to rest within 4 s, so the frames would be read mid-motion` })
    else if (r.redraw) out.push({ ok: r.redraw.diff.length === 0, label: `${tag}: ${at}: the end frame survives a redraw${r.redraw.diff.length ? ` (${r.redraw.diff.join('; ')})` : ''}` })
    // a shot in a chain that the next shot cut short before its C: nothing of it was judged, so it fails (a lead-in
    // hands over by design)
    else if (r.C === null && r.version !== 'end' && !(r.name in LEADS)) out.push({ ok: false, label: `${tag}: ${at}: not judged: the next shot started before this one reached C` })
    if (tier !== 'still' && r.version !== 'end' && r.C !== null) {
      out.push({ ok: r.early.length === 0, label: `${tag}: ${at}: no payoff piece before ${r.name in AFTER_S1 ? 'S1 + 120 ms (words; lead ruling 2026-12-05)' : 'C'}${r.early.length ? ` (${r.early.map((e) => `"${e.piece}" ${e.ms} ms early (before ${e.ref ?? 'C'})`).join('; ')})` : ''}` })
    }
  }
  return out
}
