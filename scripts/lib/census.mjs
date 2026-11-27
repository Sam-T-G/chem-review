// The census wrappers and the trace reader of the browser checks (plan platform.md §9.2, package
// P-LIB). `installCensus` runs inside the page, installed before the app's own scripts through
// `Page.addScriptToEvaluateOnNewDocument` (scripts/lib/browser.mjs does that), so it must not use
// anything from this file's scope: it is sent to the page as its source text. The summaries run in
// Node on what the page hands back. tests/browser-lib.test.ts tests all of it on a made-up window.

/**
 * Wraps `requestAnimationFrame` and `HTMLCanvasElement.prototype.getContext` on `win`, and puts the
 * reader at `win.__census.read(since)`.
 *
 * A loop is one callback that asks for the next frame from inside its own run. A callback is the same
 * loop as before when it is the same function, or when a fresh function with the same source text is
 * asked for from inside that loop's run (`requestAnimationFrame((t) => step(t))` every frame). Two
 * copies of one loop running side by side are two loops, which is how a loop leaked by a remount shows.
 * The tag of a loop is the `censusTag` string property the caller sets on its callback (`motion`, `cue`,
 * `three`); `probe` marks the checks' own frames, which the summaries leave out.
 */
export function installCensus(win) {
  if (win.__census) return
  const raf = win.requestAnimationFrame.bind(win)
  const now = () => win.performance.now()
  const idOf = new WeakMap()
  const loops = []
  const log = []
  let running = 0
  win.requestAnimationFrame = function requestAnimationFrame(cb) {
    if (typeof cb !== 'function') return raf(cb)
    let id = idOf.get(cb)
    if (!id) {
      const src = String(cb)
      const inside = running ? loops[running - 1] : null
      if (inside && inside.src === src) id = inside.id
      else {
        id = loops.length + 1
        loops.push({ id, tag: null, name: cb.name || '', src, requests: 0, fromItself: 0 })
      }
      idOf.set(cb, id)
    }
    const loop = loops[id - 1]
    loop.requests++
    if (running === id) loop.fromItself++
    if (typeof cb.censusTag === 'string') loop.tag = cb.censusTag
    return raf(function censusFrame(t) {
      const before = running
      running = id
      log.push(now(), id)
      // keep the log to the last 100 000 callbacks
      if (log.length > 400000) log.splice(0, 200000)
      try {
        return cb(t)
      } finally {
        running = before
      }
    })
  }

  const gl = []
  const seen = new WeakSet()
  const wrap = (proto) => {
    if (!proto || !proto.getContext) return
    const getContext = proto.getContext
    proto.getContext = function (type, ...rest) {
      const ctx = getContext.call(this, type, ...rest)
      if (ctx && /webgl/i.test(String(type)) && !seen.has(ctx)) {
        seen.add(ctx)
        const rec = { type: String(type), lost: false, at: now() }
        gl.push(rec)
        if (this.addEventListener) this.addEventListener('webglcontextlost', () => { rec.lost = true })
      }
      return ctx
    }
  }
  wrap(win.HTMLCanvasElement && win.HTMLCanvasElement.prototype)
  wrap(win.OffscreenCanvas && win.OffscreenCanvas.prototype)

  win.__census = {
    now,
    /** The loops seen so far, the callbacks run at or after `since` (pairs of time and loop id), and the WebGL contexts. */
    read(since = -Infinity) {
      const calls = []
      for (let i = 0; i < log.length; i += 2) if (log[i] >= since) calls.push(log[i], log[i + 1])
      return {
        now: now(),
        since,
        loops: loops.map((l) => ({ id: l.id, tag: l.tag, name: l.name, src: l.src.slice(0, 160), requests: l.requests, fromItself: l.fromItself })),
        calls,
        webgl: gl.map((g) => ({ type: g.type, lost: g.lost, at: g.at })),
      }
    },
  }
}

/**
 * The rAF census over a window: the loops that ran in it (a loop that asked for itself at least once),
 * with their callbacks and callbacks per second, the callbacks per second by tag, and the number of
 * one-off callbacks. The window runs from `from` (default: the read's `since`, or the first callback)
 * to `to` (default: the time of the read). Probe callbacks are left out.
 */
export function summarizeRaf(read, { from, to } = {}) {
  const start = from ?? (Number.isFinite(read.since) ? read.since : read.calls[0] ?? read.now)
  const end = to ?? read.now
  const byId = new Map(read.loops.map((l) => [l.id, { ...l, calls: 0, first: null, last: null }]))
  for (let i = 0; i < read.calls.length; i += 2) {
    const t = read.calls[i]
    if (t < start || t > end) continue
    const l = byId.get(read.calls[i + 1])
    if (!l || l.tag === 'probe') continue
    l.calls++
    l.first ??= t
    l.last = t
  }
  const ran = [...byId.values()].filter((l) => l.calls > 0)
  const seconds = Math.max(1e-9, ((from === undefined && to === undefined ? null : end - start) ?? spanOf(ran)) / 1000)
  const loops = ran
    .filter((l) => l.fromItself > 0)
    .map((l) => ({ id: l.id, tag: l.tag ?? 'untagged', name: l.name, src: l.src, calls: l.calls, perSecond: l.calls / seconds }))
  /** @type {Record<string, number>} */
  const byTag = {}
  for (const l of loops) byTag[l.tag] = (byTag[l.tag] ?? 0) + l.perSecond
  const oneShots = ran.filter((l) => l.fromItself === 0).reduce((n, l) => n + l.calls, 0)
  const all = ran.reduce((n, l) => n + l.calls, 0)
  return { seconds, loops, byTag, oneShots, perSecond: all / seconds }
}

/** The time from the first callback to the last, across the loops that ran. */
function spanOf(ran) {
  if (!ran.length) return 0
  return Math.max(...ran.map((l) => l.last)) - Math.min(...ran.map((l) => l.first))
}

/** WebGL contexts made so far, how many are still live, and how many were lost. */
export function summarizeWebgl(read) {
  const lost = read.webgl.filter((g) => g.lost).length
  return { made: read.webgl.length, live: read.webgl.length - lost, lost }
}

/**
 * Counts in a list of trace events (the `devtools.timeline` category): `Layout` events, `Paint`
 * events, and `paintOn`, the Paint events of one part of the page. That part is named by
 * `nodeIds` (backend DOM node ids: a Paint event names the node that owns the painted layer, so this
 * fits a part that is its own layer) or by `rect` in CSS pixels (a Paint event whose clip overlaps
 * it, for a part that paints into its parent's layer). `from` and `to` bound the events' `ts`
 * (microseconds, the trace clock).
 * @param {any[]} events
 * @param {{ nodeIds?: number[] | null, rect?: { x: number, y: number, width: number, height: number } | null, from?: number, to?: number }} [opts]
 */
export function countTrace(events, { nodeIds = null, rect = null, from = -Infinity, to = Infinity } = {}) {
  const ids = nodeIds ? new Set(nodeIds) : null
  let layout = 0
  let paint = 0
  let paintOn = 0
  for (const e of events) {
    if (e.ts < from || e.ts > to) continue
    if (e.ph === 'E') continue
    if (e.name === 'Layout') layout++
    else if (e.name === 'Paint') {
      paint++
      const d = (e.args && e.args.data) || {}
      if (ids && ids.has(d.nodeId)) paintOn++
      else if (rect && Array.isArray(d.clip) && overlaps(d.clip, rect)) paintOn++
    }
  }
  return { layout, paint, paintOn }
}

/** Whether a Paint event's clip (a quad: four x, y pairs) overlaps a rectangle. */
function overlaps(quad, r) {
  const xs = [quad[0], quad[2], quad[4], quad[6]]
  const ys = [quad[1], quad[3], quad[5], quad[7]]
  return Math.min(...xs) < r.x + r.width && Math.max(...xs) > r.x && Math.min(...ys) < r.y + r.height && Math.max(...ys) > r.y
}
