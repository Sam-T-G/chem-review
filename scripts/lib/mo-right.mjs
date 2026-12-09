// M-RIGHT: what a student sees after every right answer in the MO module, read in the page. Shared by
// `check-mo-demo.mjs --audit` (the audit table: step by step, what shows after a right answer) and `check-mo.mjs right`
// (the asserts on every row of that table). Team mo.
//
// `installRight` runs in the page before its scripts (page.addInitScript). It finds `window.__mo` (and a new one after a
// remount), listens to its store, and on every change that makes an answer, or a part of one, right, it samples the
// screen every 40 ms until the student's next input (pointer, touch or key) or 12 s: which right line is drawn and in
// view (its box inside the viewport and the panel's scroll box, and `document.elementFromPoint` at three points of it
// landing in it, so a line under the foot, the coach card or a pinned piece is not in view), whether it is still
// inflating, the control that leads on (the cue's target) and when a press would reach it, the shot playing, the sparks
// on screen and the CSS animations that ran. It only reads the page: nothing is written to the store or the DOM.
// `take(s)` returns the finished moments; `rowOf` names a moment's row of the audit table.

/** In-page: install once per document. */
export function installRight(w) {
  if (w.__moRight) return
  const done = []
  let live = null
  let handle = null
  let unsub = null
  let lastInput = -1
  const now = () => w.performance.now()
  for (const type of ['pointerdown', 'touchstart', 'keydown', 'mousedown']) w.addEventListener(type, (e) => { if (e.isTrusted) lastInput = now() }, true)

  const LINE = '.mo [data-region="panel"] [data-right], .mo [data-region="panel"] .mb-fb[data-tone="good"], .mo [data-region="panel"] .mo-freveal'
  const shown = (el) => {
    const b = el.getBoundingClientRect()
    if (b.width <= 0 || b.height <= 0) return false
    let o = 1
    for (let e = el; e && e !== w.document.body; e = e.parentElement) {
      const cs = w.getComputedStyle(e)
      if (cs.visibility === 'hidden' || cs.display === 'none') return false
      o *= Number(cs.opacity)
    }
    return o
  }
  // in view: inside the viewport and every scrolling ancestor's box, and a press at three points of it lands in it
  const inView = (el) => {
    const b = el.getBoundingClientRect()
    if (b.top < -0.5 || b.bottom > w.innerHeight + 0.5 || b.left < -0.5 || b.right > w.innerWidth + 0.5) return false
    for (let e = el.parentElement; e && e !== w.document.body; e = e.parentElement) {
      const cs = w.getComputedStyle(e)
      if (!/(auto|scroll|hidden)/.test(cs.overflowY + cs.overflowX)) continue
      const r = e.getBoundingClientRect()
      if (b.top < r.top - 0.5 || b.bottom > r.bottom + 0.5) return false
    }
    // five points: the middle, near each side, and near the top and the bottom (a line half under a pinned head fails)
    const pts = [[0.5, 0.5], [0.12, 0.5], [0.88, 0.5], [0.5, 0.18], [0.5, 0.82]].map(([fx, fy]) => [b.left + Math.min(b.width * fx, b.width - 2), b.top + b.height * fy])
    return pts.every(([x, y]) => {
      const hit = w.document.elementFromPoint(x, y)
      return !!hit && (hit === el || el.contains(hit))
    })
  }
  const textOf = (el) => el.textContent.trim().replace(/\s+/g, ' ').slice(0, 160)
  // the lines on screen a moment ago (read every 150 ms), so a moment knows which lines its answer brought
  let pre = []
  // and the controls a press reached a moment ago (by data-cue name), so a moment knows which controls its answer brought
  const CTL = '.mo [data-region="panel"] [data-cue], .mo [data-host="screen"] [data-cue]'
  const ctlHit = (el) => {
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false
    const o = shown(el)
    if (!o || o < 0.5) return false
    const q = el.getBoundingClientRect()
    if (q.bottom < 0 || q.top > w.innerHeight) return false
    const hit = w.document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)
    return !!hit && el.contains(hit)
  }
  let preCtl = []
  const snap = () => {
    pre = [...w.document.querySelectorAll(LINE)].map(textOf)
    preCtl = [...w.document.querySelectorAll(CTL)].filter(ctlHit).map((e) => e.dataset.cue)
  }
  setInterval(snap, 150)
  // and at the student's press itself, which comes before the answer it makes (a control that arrived under 150 ms
  // before the press is not one the answer brought)
  for (const type of ['pointerdown', 'touchstart', 'keydown']) w.addEventListener(type, (e) => { if (e.isTrusted) snap() }, true)
  const busy = (el) => el.getAnimations({ subtree: true }).some((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity))
  const groups = { choices: 'choice', levels: 'level', slots: 'slot', axes: 'axis', ps: 'p', atomboxes: 'atombox', labels: 'label', cards: 'card', boxes: 'box' }
  // the cue's target: some element it names (or a control inside it) is drawn and a press at its middle lands in it
  const cueHit = (name) => {
    if (!name) return false
    const sel = groups[name] ? `.mo [data-cue^="${groups[name]}:"]` : `.mo [data-cue="${name}"]`
    for (const el of w.document.querySelectorAll(sel)) {
      const o = shown(el)
      if (!o || o < 0.5) continue
      for (const p of [el, ...el.querySelectorAll('button, input, [data-act], [data-fact]')]) {
        const q = p.getBoundingClientRect()
        if (q.width <= 0 || q.bottom < 0 || q.top > w.innerHeight) continue
        const hit = w.document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)
        const onBoard = (/^(slot|level)/.test(name) && !!hit?.closest('.mo [data-region="board"]')) || (name === 'ps' && !!hit?.closest('.mo .mo-fps'))
        if (hit && (el.contains(hit) || onBoard)) return true
      }
    }
    return false
  }
  const next = () => {
    const el = w.document.querySelector('.mo [data-cue="next"]')
    return !!el && (shown(el) || 0) > 0.5 && cueHit('next')
  }
  function sample(ev) {
    const t = Math.round(now() - ev.t0)
    const m = w.__mo
    // this answer's lines: the ones whose text was not on screen just before it (a line kept from an earlier part is not it)
    const lines = [...w.document.querySelectorAll(LINE)].filter((el) => !ev.pre.includes(textOf(el))).map((el) => {
      const o = shown(el)
      return { el, o, view: !!o && o > 0.9 && inView(el) }
    })
    const vis = lines.filter((l) => l.o && l.o > 0.05)
    // the why-line (data-right) when the page marks one; an unmarked page (the old build) is read by every new line
    const marked = lines.filter((l) => l.el.hasAttribute('data-right'))
    const inv = (marked.length ? marked : lines).filter((l) => l.view)
    for (const l of vis) {
      const text = textOf(l.el)
      if (!ev.lines.includes(text)) ev.lines.push(text)
    }
    const right = inv.filter((l) => l.el.hasAttribute('data-right'))
    if (inv.length) {
      if (ev.lineInView === null) ev.lineInView = t
      if (ev.lineSettled === null && !inv.some((l) => busy(l.el))) ev.lineSettled = t
      ev.lastInView = t
      ev.inViewTexts = inv.map((l) => textOf(l.el))
    } else if (ev.lineInView !== null && ev.gone === null) ev.gone = t
    if (right.length && ev.markedInView === null) ev.markedInView = t
    if (vis.length && ev.lineShown === null) ev.lineShown = t
    const cue = m?.cue?.() ?? null
    if (cue && !ev.cues.includes(cue)) ev.cues.push(cue)
    // `see-3d` ("See it in 3D" after an F1-P reveal) is a glow on a side control, never what leads on (contract.ts)
    if (ev.cueHit === null && cue && cue !== 'see-3d' && cueHit(cue)) {
      ev.cueHit = t
      ev.cueAt = cue
    }
    if (ev.nextHit === null && next()) ev.nextHit = t
    // C1 (PM-2026-12-08-mright-scope; Sam 2026-12-08 S1): a pinned Next or a cue below on the panel, until the student moves on
    if (w.document.querySelector('.mo [data-region="panel"][data-mo-pin]')) ev.pinSeen = true
    if (w.document.querySelector('.mo [data-region="panel"] .mo-belowcue')) ev.cueSeen = true
    // D-0050: on a short phone the cue below (a tap brings the control under the fold into view) is what leads on
    const below = w.document.querySelector('.mo .mo-belowcue')
    if (ev.belowHit === null && below && ctlHit(below)) ev.belowHit = t
    // a control the answer brought (one no press reached just before it): the next part, Next, a Check; while a film the
    // answer started runs, a press on the screen skips the film (DS §5.1), so the screen's targets are not counted then
    // (the panel's are: review code r2 C1)
    const now0 = m?.shot?.()
    const filming = !!now0 && !now0.done
    if (ev.ctlHit === null)
      for (const el of w.document.querySelectorAll(CTL)) {
        if (filming && el.closest('.mo [data-host="screen"]')) continue
        // (Undo takes a move back and never leads on from a right answer: at 844x340 the board's dock, with its Undo
        // enabled by the last electron, sits where this reads)
        if (ev.preCtl.includes(el.dataset.cue) || el.dataset.cue === 'see-3d' || el.dataset.cue === 'undo' || !ctlHit(el)) continue
        ev.ctlHit = t
        ev.ctlAt = el.dataset.cue
        break
      }
    const sh = m?.shot?.()
    if (sh && !sh.done && sh.startedAt >= ev.t0 - 50) {
      const nm = `${sh.name}${sh.version ? `/${sh.version}` : ''}`
      if (!ev.shots.includes(nm)) ev.shots.push(nm)
      ev.shotEnd = null
    } else if (ev.shots.length && ev.shotEnd === null) ev.shotEnd = t
    const sparks = [...w.document.querySelectorAll('.mo .mo-spark')].filter((x) => Number(w.getComputedStyle(x).opacity) > 0.05).length
    ev.sparks = Math.max(ev.sparks, sparks)
    for (const a of w.document.getAnimations()) {
      const n = a.animationName || ''
      if (n && !ev.anims.includes(n) && a.playState === 'running' && !/^(mo-bob|mb-halo|mo-blink|mb-blink|mo-drift)/.test(n)) ev.anims.push(n)
    }
    // what the one live region said (DS §4.13): a screen reader hears the why-line there
    const say = w.document.querySelector('.mo .mo-rightsay')?.textContent?.trim()
    if (say && !ev.said.includes(say)) ev.said.push(say)
    const flash = w.document.querySelector('.mo .mo-rightflash')
    if (flash) {
      ev.flash = true
      ev.rightSparks = Math.max(ev.rightSparks, Number(flash.dataset.sparks ?? 0))
    }
    ev.hold = ev.hold || w.document.querySelector('.mo')?.dataset.moHold === '1'
    ev.right = ev.right || w.document.querySelector('.mo')?.dataset.moRight !== undefined
  }
  function finish(ev, why) {
    ev.end = Math.round(now() - ev.t0)
    ev.why = why
    clearInterval(ev.timer)
    delete ev.timer
    delete ev.t0
    ev.kept = ev.pre.length
    delete ev.pre
    delete ev.preCtl
    done.push(ev)
    if (live === ev) live = null
  }
  function start(s, before, keys) {
    if (live) finish(live, 'next right answer')
    const ev = {
      at: { lesson: s.lesson, entry: s.entry, phase: s.lesson && s.ladder?.[s.set ?? 'main']?.phase, screen: before.screen ?? s.screen, step: before.step ?? s.step, stepAfter: s.step, keys, member: s.member, tier: w.__mo?.fx?.().tier ?? null },
      t0: now(),
      // the wall clock of the answer, for a screencast's frame times (Date.now may be pinned by a seeded run)
      wall: w.performance.timeOrigin + now(),
      pre: [...pre],
      preCtl: [...preCtl],
      lines: [], inViewTexts: [], cues: [], shots: [], anims: [], said: [],
      lineShown: null, lineInView: null, lineSettled: null, markedInView: null, lastInView: null, gone: null,
      cueHit: null, cueAt: null, nextHit: null, ctlHit: null, ctlAt: null, belowHit: null, pinSeen: false, cueSeen: false, shotEnd: null, sparks: 0, rightSparks: 0, hold: false, right: false, flash: false,
    }
    live = ev
    sample(ev)
    ev.timer = setInterval(() => {
      if (lastInput > ev.t0 + 30) return finish(ev, 'input')
      if (now() - ev.t0 > 12000) return finish(ev, 'timeout')
      sample(ev)
    }, 40)
  }
  const newRights = (s, before) => {
    const keys = []
    for (const [k, a] of Object.entries(s.answers ?? {})) {
      const b = before.answers?.[k]
      if (a?.right && !b?.right) keys.push(k)
      for (const [p, x] of Object.entries(a?.parts ?? {})) if (x?.right && !b?.parts?.[p]?.right) keys.push(`${k}:${p}`)
    }
    return keys
  }
  setInterval(() => {
    const m = w.__mo
    if (!m || m === handle) return
    unsub?.()
    handle = m
    unsub = m.store.subscribe((s, before) => {
      if (s.entry !== before.entry && live) finish(live, 'entry changed')
      const keys = newRights(s, before)
      if (keys.length) start(s, before, keys)
    })
  }, 100)
  w.__moRight = {
    take: () => done.splice(0),
    live: () => !!live,
    /** Where the moment being sampled now was answered (its `at`), or null. */
    liveAt: () => (live ? JSON.parse(JSON.stringify(live.at)) : null),
    /** Ends the moment being sampled now (a check that has seen enough), as if the student had moved on. */
    cut: () => { if (live) finish(live, 'cut') },
  }
}

/** Installs the reader in a session's page (every page it loads from now on). */
export async function watchRight(s) {
  await s.page.addInitScript({ content: `(${installRight})(window);` })
}
/** The finished moments since the last call. */
export const take = (s) => s.eval(() => window.__moRight?.take() ?? [])
/** Waits until no moment is being sampled (or `ms` pass). */
export async function quiet(s, ms = 13000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if (!(await s.eval(() => window.__moRight?.live() ?? false))) return
    await s.wait(80)
  }
}

/** A moment's row of the audit table: the step (and part) that was answered. */
export function rowOf(ev) {
  const { screen, step, keys } = ev.at
  const k = keys.find((x) => !x.includes(':') || x.startsWith('item:') || x.startsWith('screen:')) ?? keys[0]
  if (screen) {
    const part = k.split(':').slice(2).join(':') || k.split(':')[1] || ''
    // an item's own id (boxes-N, valence-O, shapes-F0-3i, p-pair) says no more than the screen
    const p = /^(boxes|valence)-\w+$|^shapes-F0-3i?$|^(p-pair|p-count-atom|mo-count-six)$/.test(part) ? '' : part.replace(/^shapes-F0-3:/, '')
    return `${screen}${p && p !== screen ? ` ${p}` : ''}`
  }
  if (k.startsWith('item:')) return k.replace(/:(N2|F2|O2)$/, '').replace(/^item:agree-\w+/, 'item:agree')
  const sub = keys.map((x) => x.split(':')[1]).filter(Boolean)
  const tag = step === 'G4.1' ? ' (one drop)' : step === 'G5.1' && sub.some((x) => x.includes('2') || x.includes('1s')) && !keys.includes('G5.1') ? ' (levels)' : step === 'G7.2' ? ` ${sub.filter((x) => /^(a|b|c|d|d0)$/.test(x)).join('')}` : step === 'G3c.move' ? ' (one electron)' : ''
  return `${step ?? keys[0]}${tag}`
}

/** The read pause for a why-line of `chars` characters (src/modules/mo/timing.ts rightPause, rightPausePerChar,
 *  rightPauseMax; look-and-motion.md "A right answer"): typed here by hand, as the checks import nothing from src/. */
export const readPause = (chars) => Math.min(1400, 600 + 8 * Math.max(0, chars - 60))

/**
 * What is wrong with one right answer's moment, against the M-RIGHT rule (look-and-motion.md "A right answer"):
 *  - the why-line (`data-right`) is drawn and in view (in the viewport and the panel's scroll box, a press at three
 *    points of it lands on it), and stays in view until the student moves on;
 *  - Full: the mint flash and sparks play, and the control that leads on (the cue's target) takes no press before the
 *    line has settled plus the read pause (`hold` false: a part judged while its step stays open, which leads on to
 *    nothing new);
 *  - Still: no sparks, and the line and the control that leads on are there at once (400 ms: a paint and a frame).
 * Returns the failures, each a line that says what is wrong.
 */
export function judgeMoment(ev, tier, { hold = true, guidedPhone = false, place = null, noLine = false } = {}) {
  const out = []
  const said = noLine ? '' : (ev.inViewTexts?.[0] ?? ev.lines?.[0] ?? '')
  // W6-A W6-L41: a G4.1 level's drop states nothing until the sort is done (its line handed over the other levels)
  if (noLine) {
    if (ev.markedInView !== null) out.push(`W6-L41: a why-line showed after one level's drop (${JSON.stringify(ev.lines.slice(0, 1))})`)
  } else if (!guidedPhone) {
    if (ev.markedInView === null) out.push(`no why-line (data-right) in view (lines drawn: ${JSON.stringify(ev.lines.slice(0, 2))})`)
    if (ev.markedInView !== null && ev.gone !== null) out.push(`the why-line left the view at ${ev.gone} ms, before the student moved on`)
  } else {
    // the guided panel on a phone, until W6 (PM-2026-12-08-mright-scope C1 to C3, RW1; Sam 2026-12-08 S1 approved it):
    // no pinned Next and no cue below (C1); the why-line whole in view by the moment's end wherever some scroll position
    // holds it whole with no line cut under the head (C3); in Full it stays whole from when it settles until its read
    // pause ends, and in Still it is whole at its first frame (C2: the Still rule below); after that it may scroll under
    // the head like the panel's other lines
    if (ev.pinSeen) out.push('C1: a pinned Next on the guided panel on a phone')
    if (ev.cueSeen) out.push('C1: a cue below on the guided panel on a phone')
    if (ev.markedInView === null && place?.place) out.push(`C3: no why-line (data-right) in view, though a scroll position holds it whole with no line cut (${place.t} px)`)
    if (tier !== 'still' && ev.markedInView !== null && ev.gone !== null && ev.lineSettled !== null && ev.gone < ev.lineSettled + readPause(said.length) - 60) out.push(`C2: the why-line left the view at ${ev.gone} ms, before it settled (${ev.lineSettled} ms) plus its ${readPause(said.length)} ms read pause`)
  }
  // a screen reader hears the why-line from the one live region (DS §4.13; design gate r1)
  const plain = (x) => x.replace(/\s+/g, '').slice(0, 40)
  if (said && !(ev.said ?? []).some((x) => plain(x).startsWith(plain(said).slice(0, 20)))) out.push(`the live region never said the why-line (said: ${JSON.stringify((ev.said ?? []).slice(0, 2))})`)
  // what leads on: the first of the cue's target, Next, or a control the answer brought, to take a press
  const leads = [[ev.cueHit, `the cue's ${ev.cueAt}`], [ev.nextHit, 'Next'], [ev.ctlHit, `the new ${ev.ctlAt}`], [ev.belowHit, 'the cue below']].filter(([t]) => t !== null && t !== undefined).sort((a, b) => a[0] - b[0])
  const [lead, leadName] = leads[0] ?? [null, '']
  if (tier === 'still') {
    if (ev.rightSparks || ev.flash) out.push(`a flash or ${ev.rightSparks} sparks in Still`)
    if (ev.markedInView !== null && ev.markedInView > 400) out.push(`Still: the line came in view at ${ev.markedInView} ms, not at once`)
    if (hold && (lead === null || lead > 400)) out.push(`Still: what leads on took presses at ${lead} ms, not at once`)
  } else {
    if (!ev.flash) out.push('no mint flash on the answered control')
    if (!ev.rightSparks) out.push('no sparks from the answered control')
    if (hold) {
      const want = ev.lineSettled === null ? null : ev.lineSettled + readPause(said.length)
      if (lead === null) out.push(`nothing that leads on took a press (cues ${ev.cues.join(',')})`)
      else if (want === null || lead < want - 60) out.push(`${leadName} took presses at ${lead} ms, before the line settled (${ev.lineSettled} ms) plus the ${readPause(said.length)} ms read pause`)
    }
  }
  return out
}

// ---- the rows of the audit table, found from the module's own flow (E: check-mo-demo.mjs `loadEngine()`), and the
// way to one row's right answer: the store set to its lesson, entry and phase (setup only), then the demo's players
// answer by real input until the row's answer is in. Shared by `check-mo.mjs right` and the `mo-right` evidence plan.
const SETUPS = { 'item:F1-I': ['same+', 'anti-l'], 'item:shapes-F0-3i': ['along:p,s,two-s:+', 'across:p,s,two-s:+', 'picture:p,s,two-s:+'], 'item:p-pair': ['end-same', 'end-flip', 'side-same', 'side-flip', 'none'], 'item:label': ['h2', 'he2'], 'item:tap-bonding': ['h2', 'he2'] }
export function rightRows(E) {
  const A = E.A
  const LIDS = E.F.LESSON_IDS
  const rows = []
  const add = (row) => { if (!rows.some((r) => r.name === row.name)) rows.push(row) }
  for (const L of LIDS) {
    const pools = E.F.LESSONS[L].pools
    for (const ph of ['worked', 'faded', 'independent']) {
      for (const entry of [...(pools[ph] ?? []), ...(ph === 'independent' ? (pools.spiral ?? []) : [])]) {
        const solved = LIDS.slice(0, LIDS.indexOf(L))
        if (A.FOUND_LESSONS.includes(L) || /^item:(hold-be2|agree-|PR-O2-LEWIS|F2-6)/.test(entry)) {
          for (const setup of SETUPS[entry] ?? ['']) {
            const g = A.initialState('lessons', solved)
            const s0 = { ...g, lesson: L, set: 'main', entry, species: entry.includes(':') ? null : entry, ladder: { ...g.ladder, main: { phase: ph, streak: { count: 0, on: [] }, coverage: [], known: false } }, draft: setup ? { setup: { kind: 'choice', value: setup } } : {} }
            if (entry === 'item:PR-O2-LEWIS') add({ name: 'item:PR-O2-LEWIS', L, entry, ph, solved, match: (at) => at.keys.includes('item:PR-O2-LEWIS') })
            for (const screen of A.screensOf(s0))
              for (const p of A.partsOf({ ...s0, screen }, screen).filter((x) => x.kind === 'ask')) {
                const key = A.askKey(p.ask)
                const labels = screen === 'F1-6' && p.id === 'sort' ? ['bonding'] : (screen === 'F2-L' && p.id === 'labels') || (screen === 'F2-I' && entry === 'item:label') ? ['s'] : []
                const kind = setup ? ` ${setup.split(':')[0]}` : ''
                // one row per kind of ask: an item's atom (boxes-N, valence-He) is not a kind of its own
                add({ name: `${screen} ${p.id.replace(/^(boxes|valence)-\w+$/, '$1')}${kind}`, L, entry, ph, setup, solved, match: (at) => at.screen === screen && at.keys.includes(key) })
                // a label drop judged on its own, while the sort stays open (nothing new leads on: no hold)
                for (const l of labels) add({ name: `${screen} ${p.id}:${l}`, L, entry, ph, setup, solved, hold: false, match: (at) => at.screen === screen && at.keys.includes(`${key}:${l}`) && !at.keys.includes(key) })
              }
          }
          continue
        }
        if (entry.startsWith('item:')) continue
        let s0
        try { s0 = A.openEntryAt(A.openLesson(A.initialState('lessons', solved), L), entry, ph) } catch { continue }
        const series = A.seriesOf(s0)
        for (const step of A.stepsFor(series ? { ...s0, member: series.length - 1 } : s0)) {
          const mode = A.stepMode({ ...s0, step }, step)
          if (mode === 'worked' || mode === 'filled') continue
          const base = { L, entry, ph, solved }
          // L3's fills are F2-4's and F2-5's (the line lands with H3), rows of their own
          add({ ...base, name: `${step} ${mode}${L === 'L3' && step === 'G3' && ph !== 'independent' ? ` (${ph === 'worked' ? 'F2-4' : 'F2-5'})` : ''}`, match: (at) => at.step === step && at.keys.includes(step) })
          // (W6-A W6-L41, give-away ruling 2026-12-09: a level's drop shows no line; `noLine` asks for none)
          if (step === 'G4.1') add({ ...base, name: 'G4.1 one level', hold: false, noLine: true, match: (at) => at.step === 'G4.1' && !at.keys.includes('G4.1') && at.keys.some((k) => k.startsWith('G4.1:')) })
          if (step === 'G5.1' && mode === 'faded') add({ ...base, name: 'G5.1 level counts', match: (at) => at.step === 'G5.1' && !at.keys.includes('G5.1') && at.keys.some((k) => k.startsWith('G5.1:')) })
          if (step === 'G3c.move' && (A.changesOf(s0)?.length ?? 0) > 1) add({ ...base, name: 'G3c.move one electron', hold: false, match: (at) => at.step === 'G3c.move' && !at.keys.includes('G3c.move') })
          if (step === 'G7.2') add({ ...base, name: 'G7.2 one question', match: (at) => at.step === 'G7.2' && !at.keys.includes('G7.2') })
        }
      }
    }
  }
  return rows
}

/** Sets the store to the row's lesson, entry and phase (setup only, MO5). */
export async function setRow(s, E, row) {
  const A = E.A
  const found = A.FOUND_LESSONS.includes(row.L)
  let st = found ? A.openFound(A.initialState('lessons', row.solved), row.L) : A.openLesson(A.initialState('lessons', row.solved), row.L)
  st = found ? A.openFoundEntry({ ...st, ladder: { ...st.ladder, [st.set ?? 'main']: { ...st.ladder[st.set ?? 'main'], phase: row.ph } } }, row.entry) : A.openEntryAt(st, row.entry, row.ph)
  if (row.setup) st = { ...st, draft: { ...st.draft, setup: { kind: 'choice', value: row.setup } } }
  await s.eval((st) => {
    const store = window.__mo.store
    store.set({ ...st, tier: store.getState().tier })
  }, JSON.parse(JSON.stringify(st)))
  await s.wait(600)
  await take(s)
}

/** Answers right by real input (check-mo-demo.mjs's players) until the row's right answer is in; its `at`, or null. */
export async function playTo(s, R, row, { foundAct, guidedAct, settle, look }, { actions = row.entry.startsWith('series:') ? 400 : 120, ms = row.entry.startsWith('series:') ? 360000 : 150000 } = {}) {
  const t0 = Date.now()
  for (let n = 0; n < actions && Date.now() - t0 < ms; n++) {
    await settle(s)
    const at = await s.eval(() => window.__moRight?.liveAt() ?? null)
    if (at && row.match(at)) return at
    // D-0050: on a short phone the cue below sits over the panel's foot after an earlier right answer; a student taps it
    // to bring the next control into view, and so does the player
    if (await s.eval(() => !!document.querySelector('.mo .mo-belowcue'))) {
      await s.press('.mo .mo-belowcue', { after: 300 }).catch((e) => R.note(`cue below refused: ${String(e.message ?? e).split('\n')[0]}`))
      continue
    }
    const r = await look(s)
    let did = false
    try {
      did = r.st?.screen ? await foundAct(R, r, false) : await guidedAct(R, r, false)
      if (!did && r.cue === 'next') did = await R.press('.mo [data-cue="next"]')
    } catch (e) {
      R.note(`press refused: ${String(e.message ?? e).split('\n')[0]}`)
    }
    // a move that answers after a short film of its own (F0-3i's ring, 360 ms) is not pressed twice
    await s.wait(did ? 450 : 300)
  }
  return null
}

/** Lets the row's moment run out, then 700 ms with no input, and returns it (the line must still be in view then). */
export async function finishMoment(s, row, settle) {
  await settle(s)
  // a hand-back (F2-4, F2-5: the guided Next after H3) arrives a poll after the film: wait for a cue, up to 3 s
  for (let i = 0; i < 30 && !(await s.eval(() => !!window.__mo?.cue())); i++) await s.wait(100)
  await s.wait(700)
  await s.eval(() => window.__moRight.cut())
  return (await take(s)).find((e) => row.match(e.at)) ?? null
}

/** The rows the `mo-right` evidence plan films: one of each kind of right answer a student meets (a count, a pick, a
 *  part judged alone, a film, a foundations screen, a phone's G4 to G6). */
export const EVIDENCE_ROWS = ['G1a asked', 'G1b asked', 'G3 asked', 'G4.2 asked', 'G4.3 faded', 'G5.1 level counts', 'G7.2 one question', 'F0-2 valence', 'F1-4 pick', 'F1-6 sort:bonding', 'F2-6 h2-b', 'L6-count-six mo-count-six',
  // D-0050 (design gate r2): the rows where the line and what leads on did not fit at 320x568 and 844x340
  'F1-5 tap', 'G3 faded (F2-5)', 'F2-6 he2-b', 'G4.1 asked', 'G3c.dir asked']

/** The `mo-right` evidence plan (scripts/evidence.mjs): each row's right answer filmed by one screencast, kept at the
 *  answer (0 ms), the why-line settled and the control that leads on taking presses; a still of the end too. */
export async function rightEvidence(b, at, { keep, out, dir }) {
  const { writeFileSync } = await import('node:fs')
  const { join } = await import('node:path')
  const { Buffer } = await import('node:buffer')
  const players = await import('../check-mo-demo.mjs')
  const E = await players.loadEngine()
  const tier = b.reducedMotion ? 'still' : 'full'
  try {
    await b.goto(`/mo?fx=${tier}`)
    await b.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
    const R = new players.Run(b, E, `evidence ${tier}`, join(out, dir))
    for (const row of rightRows(E).filter((r) => EVIDENCE_ROWS.includes(r.name))) {
      const slug = row.name.replace(/[^A-Za-z0-9.-]+/g, '-')
      await setRow(b, E, row)
      const frames = []
      const onFrame = async (f) => {
        frames.push({ t: f.metadata.timestamp * 1000, data: f.data })
        while (frames.length > 600) frames.shift()
        await b.cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
      }
      b.cdp.on('Page.screencastFrame', onFrame)
      await b.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: b.size.width * 2, maxHeight: b.size.height * 2, everyNthFrame: 1 })
      const hit = await playTo(b, R, row, players)
      const ev = hit ? await finishMoment(b, row, players.settle) : null
      await b.cdp.send('Page.stopScreencast')
      b.cdp.off('Page.screencastFrame', onFrame)
      if (!ev) {
        keep({ moment: `right ${row.name}`, beats: [], failed: 'the row\'s right answer never came' })
        continue
      }
      const beats = []
      // (the pop and the ring peak about 180 ms in: 0.35 of t.celebrate)
      for (const [label, ms] of [['answer', 0], ['pop', 180], ['line', ev.lineSettled ?? ev.markedInView ?? 0], ['next', ev.cueHit ?? ev.end]]) {
        // a beat older than the frames kept is marked missing, never filled with another frame
        const shown = frames[0] && frames[0].t <= ev.wall + ms + 40 ? frames.filter((f) => f.t <= ev.wall + ms + 40).pop() : null
        const file = `${dir}/strip-right-${slug}-${label}-${ms}ms.jpg`
        if (shown) writeFileSync(join(out, file), Buffer.from(shown.data, 'base64'))
        beats.push({ at: ms, label, file: shown ? file : null })
      }
      keep({ moment: `right ${row.name}`, beats, judged: judgeMoment(ev, tier, { hold: row.hold !== false }) })
      await at(`right-${slug}-end`)
    }
  } finally {
    await E.close()
  }
}

// ---- R-R3 (PM-2026-12-06-mright, section C): the cue below against the why-line, on every row it can show on
/**
 * Reads the panel after a right answer: the newest why-line and every reveal line drawn right under it, each whole by
 * hit test (the middle and four points near the corners land in the line); the cue below, if drawn, with its box,
 * whether it meets any of those lines, how far its top sits above the panel's visible bottom, and its visible words.
 */
export function readCue(s) {
  return s.eval(() => {
    const panel = document.querySelector('.mo [data-region="panel"]')
    const sc = panel?.querySelector('.mo-scroll')
    const line = [...(panel?.querySelectorAll('[data-right]') ?? [])].pop() ?? null
    const lines = []
    if (line) {
      lines.push(line)
      for (let e = line.nextElementSibling; e && e.matches('.mo-freveal:not([data-right])'); e = e.nextElementSibling) lines.push(e)
    }
    const whole = (el) => {
      const b = el.getBoundingClientRect()
      // the middle and four points near the corners, inside the box's rounded corners (a hit test follows the radius)
      const ix = Math.min(22, b.width / 4)
      const iy = Math.min(18, b.height / 4)
      const pts = [[b.left + b.width / 2, b.top + b.height / 2], [b.left + ix, b.top + iy], [b.right - ix, b.top + iy], [b.left + ix, b.bottom - iy], [b.right - ix, b.bottom - iy]]
      return b.height > 0 && pts.every(([x, y]) => { const h = document.elementFromPoint(x, y); return !!h && (h === el || el.contains(h)) })
    }
    const box = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)] }
    const cue = panel?.querySelector('.mo-belowcue') ?? null
    const meet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
    const bottom = Math.min(innerHeight, (sc ?? panel)?.getBoundingClientRect().bottom ?? innerHeight)
    const c = cue?.getBoundingClientRect()
    const pb = panel?.getBoundingClientRect()
    const inside = !!c && !!pb && c.left >= Math.max(0, pb.left) - 0.5 && c.right <= Math.min(innerWidth, pb.right) + 0.5 && c.top >= Math.max(0, pb.top) - 0.5 && c.bottom <= Math.min(innerHeight, pb.bottom) + 0.5
    return {
      lines: lines.map((el) => ({ k: el.dataset.k ?? el.className.slice(0, 20), box: box(el), whole: whole(el) })),
      cue: c ? { box: [Math.round(c.top), Math.round(c.bottom)], meets: lines.filter((el) => meet(c, el.getBoundingClientRect())).map((el) => el.dataset.k ?? el.className.slice(0, 20)), fromBottom: Math.round(bottom - c.top), height: Math.round(c.height), inside, text: cue.querySelector('span')?.textContent ?? '' } : null,
    }
  })
}
/** The asserts of R-R3 item 1 on one read: the lines whole, and a cue clear of them, near the panel's bottom edge. */
export function cueClear(r) {
  const bad = []
  for (const l of r.lines) if (!l.whole) bad.push(`${l.k} not whole ${l.box}`)
  if (r.cue) {
    if (r.cue.meets.length) bad.push(`the cue ${r.cue.box} meets ${r.cue.meets.join(', ')}`)
    if (r.cue.fromBottom > 64 + r.cue.height) bad.push(`the cue's top is ${r.cue.fromBottom} px above the panel's bottom (at most ${64 + r.cue.height})`)
  }
  return bad
}
/**
 * R-R3 item 4: a real tap on the cue, then 300 ms later the control the glow is on is whole in view and takes a press
 * at its middle (hit test). Returns null with no cue.
 */
export async function tapCue(s) {
  if (!(await s.eval(() => !!document.querySelector('.mo .mo-belowcue')))) return null
  await s.press('.mo .mo-belowcue', { after: 300 })
  return s.eval(() => {
    const groups = { choices: 'choice', levels: 'level', slots: 'slot', axes: 'axis', ps: 'p', atomboxes: 'atombox', labels: 'label', cards: 'card', boxes: 'box' }
    const name = window.__mo.cue()
    const el = name && (document.querySelector(`.mo [data-cue="${name}"]`) ?? (groups[name] ? document.querySelector(`.mo [data-cue^="${groups[name]}:"]`) : null))
    if (!el) return { name, el: false }
    const b = el.getBoundingClientRect()
    const sc = el.closest('.mo-scroll')
    const bottom = Math.min(innerHeight, sc ? sc.getBoundingClientRect().bottom : innerHeight)
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
    return { name, el: true, whole: b.top >= 0 && b.bottom <= bottom + 0.5, hit: !!hit && el.contains(hit), box: [Math.round(b.top), Math.round(b.bottom), Math.round(bottom)], focus: document.activeElement === el || el.contains(document.activeElement) }
  })
}
// ---- end R-R3

// ---- PM-2026-12-08-mright-scope (C1 to C3): the guided panel on a phone, until W6 (RW1)
/**
 * C3's search, pure: the first scroll position (whole px from 0 to `max`) that holds the why-line `line` whole below
 * the head's edge plus 12 px and above the visible `bottom`, with no text line in `lines` cut under the head by land
 * item 9's rule (a line is fully below the edge plus its fade, or fully under the edge; the 12 px fade shows once the
 * panel has scrolled). Boxes are viewport px read at scroll `t0`. `{ place: true, t }` or `{ place: false }`.
 */
export function placeFor({ line, lines, edge, bottom, t0, max }) {
  for (let t = 0; t <= Math.max(0, Math.floor(max)); t++) {
    const d = t - t0
    if (line.top - d < edge + 12 - 0.5 || line.bottom - d > bottom + 0.5) continue
    const fade = t > 0.5 ? 12 : 0.5
    if (lines.some((l) => l.bottom - d > edge + 0.5 && l.top - d < edge + fade - 0.5)) continue
    return { place: true, t }
  }
  return { place: false }
}
/** Reads the guided panel for `placeFor`: the newest why-line's box, every text line outside the pinned pieces, the
 *  pinned pieces' edge, the visible bottom, the scroll and its end. Null with no why-line. */
export function readPlace(s) {
  return s.eval(() => {
    const sc = document.querySelector('.mo [data-region="panel"] .mo-scroll')
    const el = sc ? [...sc.querySelectorAll('[data-right]')].pop() : null
    if (!sc || !el) return null
    const top = sc.getBoundingClientRect().top
    let edge = top
    for (const x of sc.querySelectorAll('*')) {
      if (getComputedStyle(x).position !== 'sticky') continue
      const r = x.getBoundingClientRect()
      if (r.height && r.top <= top + 80) edge = Math.max(edge, r.bottom)
    }
    const lines = []
    const walker = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || n.parentElement.closest('[style*="position: sticky"], .mo-head, .mo-countboxes, .mo-lewis, .mo-sr, .mo-chip')) continue
      const range = document.createRange()
      range.selectNodeContents(n)
      for (const r of range.getClientRects()) if (r.height > 4) lines.push({ top: r.top, bottom: r.bottom })
    }
    const b = el.getBoundingClientRect()
    return { line: { top: b.top, bottom: b.bottom }, lines, edge, bottom: Math.min(innerHeight, sc.getBoundingClientRect().bottom), t0: sc.scrollTop, max: sc.scrollHeight - sc.clientHeight }
  })
}
// ---- end PM-2026-12-08-mright-scope
