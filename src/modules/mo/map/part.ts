// The map part (M-MAP, W5; plan C-practice/terms-and-nav.md §9.4 to §9.14, A-ladder/ladder.md §2.3 to §2.6 and §5,
// DESIGN-SPEC §4.9, §4.10 S4 and S5, §5.2 H9 and H10). It draws:
//  - the lesson map in the panel (rows, phase pills, the Up next Start button with the one glow and, on desktop, the
//    hand), the Up next lesson's picture on the page's sky (D-0055; a strip over the list on a phone), the placement buttons on a
//    first visit, and the quiet links to free build and practice with their lock line;
//  - what changed since the map was last seen (H9's map part: node pop, glow move, link unlock), and the chips a
//    test-out or a probe marks (H9.chips);
//  - the lesson-finished screen when a gate closes (H9, H9.again) and the module-finished lineup on L14 (H9.lead then
//    H10), each following the director's stamp, so a skip or the Still end frame lands on the same end state.
// It reads the frozen State fields only (lesson, set, entry, species, ladder, refresher.again, solved, tier) and acts
// through the frozen action names. Where M-GUIDED (not merged when this was built) owns a piece, the seam is named
// at the place it meets (openLesson, the gate shot, the lesson panel).
import { confetti } from '../../../kit/celebrate'
import { fill, parseMoKey } from '../../../chem/mo'
import { ball, esc } from '../../../kit/html'
import { pose, type CueFrame } from '../../../kit/cue'
import { SHOT } from '../../../kit/shot'
import type { BallSym } from '../../../theme/balls'
import { motion } from '../../../theme/tokens'
import type { State } from '../actions'
import { LESSONS, type LessonId, type Phase, type ShotContext } from '../flow'
import { definePart, type PartCtx } from '../plug'
import { ms } from '../timing'
import type { WordId } from '../words'
import { isExtra, lessonLine, changedSince, doneTable, endLine, firstVisit, nudgeAct, gateEvent, gatePick, glowTarget, GROUPS, lessonNumber, LINEUP, lineupLayout, LINK_OPENS, MAP_IDS, mapRows, molsOf, needsOf, notation, placementLink, probeStop, rowLabel, tabOpen, testOutMissed, upNext, type Link, type MapPick, type MapRow, type Progress, type Visit, type Words } from './model'
import { mapPicture, pictureKey } from './picture'
import { abandon, afterProbe, entryEnded, PROBES, probeLesson, probeStepName, probeTests, verdict, type ProbeTest } from './probes'
import { setLessonNote, setProbeStatus } from './status'

type View = 'map' | 'done' | 'lesson' | 'other'
const NOTHING: CueFrame = { halos: [], hand: null, carry: null, line: null }
const CHECK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.6 3.6 7.4-8"/></svg>'
const LOCK = '<svg class="mo-lock" viewBox="0 0 20 20" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.5a3 3 0 016 0V9"/></svg>'
/** R4: the head band's bubbles (kit .mb-bubbles). */
const HEAD_BUBBLES = '<span class="mb-bubbles mo-hbub" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
const AGAIN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15.5 8.5A6 6 0 104 11"/><path d="M15.8 4v4.6h-4.6"/></svg>'

/** Whether every set of the lesson is known (L0 closes when its three sets do). */
function closed(s: State, lesson: LessonId): boolean {
  const sets = LESSONS[lesson].sets
  return sets ? sets.every((x) => s.ladder[x.id]?.known === true) : s.ladder[s.set ?? 'main']?.known === true
}
const ladderOf = (s: State) => s.ladder[s.set ?? 'main'] ?? null
/** A probe step's name on the lesson rail (M-GUIDED's RAIL table), for the probe's stop line (learning B3). */
const STEP_NAME: Readonly<Record<string, WordId>> = { G1: 'w.g1.rail', G2: 'w.g2.rail', G3: 'w.g3.rail', G3c: 'w.g3.rail', G4: 'w.g4.check.bo-phone', G5: 'w.g5.check.unpaired-phone', G6: 'w.results.row.config', G7: 'w.l13.title' }
/** The lesson-note shown at the top of a lesson's panel: the probe's lines, the nudge or "I've done this before". */
type Note = { lesson: LessonId; entry: string | null; html: string; liveAt: number }
type VisitMemo = Visit & { lesson: LessonId; species: string[]; testOut?: boolean }

export function createMapPart() {
  let ctx: PartCtx
  // ---- memory for the visit (I-14: nothing here is saved)
  /** The finished ids when the map was last drawn; null before the first draw. */
  let seen: readonly string[] | null = null
  let again: readonly LessonId[] = []
  /** The lesson left part way, the state to resume it from and its visit (§9.8; code review H3). */
  let progress: { info: Progress; state: State; visit: VisitMemo | null } | null = null
  /** The lesson running now: the first phase seen, a probe flag, and the species worked (the done table's rows). */
  let visit: VisitMemo | null = null
  /** The gate that closed and the screen it left: H9's done screen or L14's lineup. */
  let done: { lesson: LessonId; context: ShotContext; species: string[]; pick: MapPick } | null = null
  /** Lessons marked by a test-out or a probe, to pop on the map (H9.chips). */
  let chipsFor: LessonId[] = []
  /** The placement run: the probe, its tests and results so far, the lessons the whole run marked, and a flag while the
   *  map itself moves the store to the next test (so that move is not a student leaving). */
  let probe: { p: number; tests: ProbeTest[]; i: number; results: boolean[]; known: LessonId[]; moving: boolean; pins: Record<number, string> } | null = null
  let note: Note | null = null
  let alive = false
  // ---- what is on screen
  let view: View = 'other'
  let mapHtmlNow = ''
  let openedAt = 0
  let freeAt = Infinity
  let glowAt = 0
  let pressed = false
  let lockOff: (() => void) | null = null
  let board!: HTMLElement
  /** The map's layer in the screen host: the tray picture, H10's lineup and H9's row of molecules (R4). */
  let layer!: HTMLElement
  let tray!: HTMLElement
  let polite!: HTMLElement
  let loud!: HTMLElement
  let wide: MediaQueryList | null = null

  /** The picture on the stage or on its way there (picture.ts pictureKey), and the one made ready ahead of its turn. */
  let picNow = ''
  let picNext: { key: string; el: HTMLElement; ready: Promise<unknown> } | null = null

  /** A fresh visit's memory on every mount (code review B5: one part object serves every mount of the page). */
  function reset() {
    seen = null
    again = []
    progress = null
    visit = null
    done = null
    chipsFor = []
    probe = null
    note = null
    setLessonNote(null)
    view = 'other'
    mapHtmlNow = ''
    pressed = false
    lockOff = null
    picNow = ''
    picNext = null
    setProbeStatus(null)
  }
  /** Work for after this store update, dropped once the module has left (code review M6). */
  const later = (fn: () => void) => queueMicrotask(() => {
    if (alive) fn()
  })

  const st = () => ctx.store.getState()
  const w = (x: Words) => ctx.words.html(x.word, x.slots)
  const h = (id: WordId, slots: Record<string, string | number> = {}) => ctx.words.html(id, slots)
  const desktop = () => (wide ??= window.matchMedia('(min-width: 881px)')).matches
  const still = () => st().tier === 'still'
  const now = () => performance.now()
  const say = (el: HTMLElement, text: string) => {
    el.textContent = ''
    el.textContent = text
  }

  function viewOf(s: State): View {
    if (s.mode !== 'lessons') return 'other'
    if (!s.lesson) return 'map'
    if (done && done.lesson === s.lesson && !s.entry && closed(s, s.lesson)) return 'done'
    return 'lesson'
  }

  // ---------------------------------------------------------------------------------------------
  // the map's HTML (§9.5)

  function rowHtml(r: MapRow, target: LessonId | null): string {
    const n = lessonNumber(r.id)
    // M-EXTRAS: an extra's row says "Extra 1" before its title
    const title = r.id === 'L0' ? h('w.map.row.ready') : isExtra(r.id) ? w(lessonLine(r.id)) : ctx.words.markup(ctx.words.lessonTitle(r.id))
    const mols = molsOf(r.id)
    // a long pool (L13's series, L14's 31) shows its first six and an ellipsis, so a row stays a row (§9.5)
    const molLine = mols === 'sim' ? h('w.map.row.mols.sim') : mols.slice(0, 6).map((m) => ctx.words.markup(m)).join(', ') + (mols.length > 6 ? ', …' : '')
    const node = r.status === 'finished' || r.status === 'again' ? CHECK : r.id === 'L0' ? '' : String(n)
    const tag = r.uses ? `<span class="mo-node-tag">${lessonNumber(r.uses)}</span>` : ''
    const pill = r.pill ? `<span class="mo-piece mo-pill" data-k="pill-${r.id}" data-pill="${r.status === 'progress' ? 'progress' : r.next && r.status === 'open' ? 'next' : r.status}">${r.status === 'again' ? AGAIN : r.status === 'finished' ? CHECK : ''}${w(r.pill)}</span>` : ''
    const name = r.id === 'L0' ? ctx.words.text('w.map.btn.start.ready') : isExtra(r.id) ? ctx.words.text('w.xm.start.aria', { k: n, title: ctx.words.lessonTitle(r.id) }) : ctx.words.text('w.map.btn.start.aria', { N: n, title: ctx.words.lessonTitle(r.id) })
    // the row's name carries its status (design and learning M5)
    const label = rowLabel(r).map((x) => ctx.words.text(x.word, x.slots)).join(', ').replace(/"/g, '&quot;')
    // Practice again says why and what finishes it (learning M3)
    const why = r.status === 'again' ? `<span class="mo-piece mo-again-why" data-k="why-${r.id}">${h('w.map.again.why', { step: stepOf(r.id), N: n })}</span>` : ''
    // the mintDeep rail segment to the row above, on when both are finished (§9.5 ladder look, G-m2)
    const i = MAP_IDS.indexOf(r.id)
    const above = i > 0 ? MAP_IDS[i - 1]! : null
    const seg = above ? `<i class="mo-rail-seg" data-seg="${r.id}"${r.status === 'finished' || r.status === 'again' ? (segOn(above) ? ' data-on=""' : '') : ''} aria-hidden="true"></i>` : ''
    const isTarget = r.id === target
    const startWord = r.action === 'continue' ? 'w.map.btn.continue' : 'w.map.btn.start'
    // R4 (MO rethink, DIRECTION §3.4 Lesson map): the target's Start sits in the panel's pinned foot (footHtml), named in full
    if (isTarget) footStart = `<button type="button" class="mo-piece mb-btn mb-btn-main mo-start" data-k="start-${r.id}" data-act="${r.status === 'again' ? 'again' : r.action}" data-v="${r.id}" data-cue="next" aria-label="${name}">${r.action === 'continue' ? h(startWord) : esc(name)}</button>`
    const start = ''
    return `<li class="mo-row mo-maprow" data-k="row-${r.id}" data-lesson="${r.id}" data-status="${r.status}"${r.next ? ' data-next="1"' : ''}${isTarget ? ' data-target="1"' : ''}>${seg}<span class="mo-node" aria-hidden="true">${node}${tag}</span><button type="button" class="mo-rowcard" data-act="${r.status === 'again' ? 'again' : r.action}" data-v="${r.id}" aria-label="${label}"><span class="mo-piece mo-rowtitle" data-k="t-${r.id}">${title}</span>${molLine ? `<span class="mo-piece mo-mols" data-k="m-${r.id}">${molLine}</span>` : ''}${why}${pill}</button>${start}</li>`
  }
  /** The step a Practice again lesson's refresher asks (its clean step), by its rail name; an item lesson by its title. */
  function stepOf(id: LessonId): string {
    const first = LESSONS[id].clean.steps[0]
    const g = first ? (first.startsWith('G3c') ? 'G3c' : first.split('.')[0]!.replace(/[ab]$/, '')) : null
    return g && STEP_NAME[g] ? ctx.words.text(STEP_NAME[g]!) : ctx.words.lessonTitle(id)
  }
  let segIds: readonly string[] = []
  /** R4: the target row's Start, written by rowHtml for mapHtml's pinned foot. */
  let footStart = ''
  const segOn = (id: LessonId) => segIds.includes(id)

  /** W6-C (W6-L21, lead ruling 2026-12-09): the map's links, Waves added until the tab row comes. */
  const LINK_WORD: Readonly<Record<Link, WordId>> = { waves: 'w.nav.waves.link', build: 'w.map.link.build', practice: 'w.map.link.practice' }
  function linkHtml(link: Link, ids: readonly string[], cue = false): string {
    const open = tabOpen(link, ids)
    return `<button type="button" class="mo-piece mo-link" data-k="link-${link}" data-act="link" data-v="${link}" data-locked="${open ? '0' : '1'}"${cue ? ' data-cue="next"' : ''}${open ? '' : ` aria-describedby="mo-lock-${link}"`}><span class="mo-link-word">${h(LINK_WORD[link])}</span>${LOCK}</button><span id="mo-lock-${link}" class="mo-sr">${open ? '' : h('w.nav.lock.aria')}</span>`
  }

  /** The map for the saved ids `ids` (the after-lesson film draws the old ids first, then each change). */
  function mapHtml(ids: readonly string[], linkIds: readonly string[] = ids): string {
    const rows = mapRows(ids, again, progress?.info ?? null)
    const target = glowTarget(rows)
    segIds = ids
    const first = firstVisit(ids)
    const place = first
      ? `<div class="mo-piece mo-place" data-k="place"><button type="button" class="mb-btn mb-btn-soft" data-act="place-begin">${h('w.map.place.begin')}</button><button type="button" class="mb-btn mb-btn-soft" data-act="place-check">${h('w.map.place.check')}</button></div>`
      : !placementLink(ids)
        ? ''
        : `<button type="button" class="mo-piece mo-link mo-link-place" data-k="place-q" data-act="place-check">${h('w.map.place.check')}</button>`
    const list = GROUPS.map((g) => `<li class="mo-piece mo-group" data-k="g-${g.ids[0]}">${h(g.word)}</li>${g.ids.map((id) => rowHtml(rows.find((r) => r.id === id)!, target)).join('')}`).join('')
    // R4 (DIRECTION §3.4): a grape head with "Lessons" and the lede, the ladder in the scroll, and a pinned foot with one
    // main action (the target's Start) and one quiet link, the first open one of free build and practice
    const quiet = (['build', 'practice'] as const).find((l) => tabOpen(l, linkIds)) ?? null
    const links = (['waves', 'build', 'practice'] as const).filter((l) => l !== quiet).map((l) => linkHtml(l, linkIds, l === 'practice' && target === null && tabOpen('practice', linkIds))).join('')
    const foot = `${quiet ? linkHtml(quiet, linkIds, quiet === 'practice' && target === null) : ''}${footStart}`
    footStart = ''
    return `<header class="mb-head mo-maphead">${HEAD_BUBBLES}<div><h2 class="mo-piece" data-k="map-h">${h('w.map.title')}</h2><p class="mo-piece mo-lede" data-k="map-l">${h('w.map.lede')}</p></div></header><div class="mo-scroll mo-map" data-k="map"><p class="mo-piece mo-howto" data-k="map-how">${h('w.map.howto')}</p>${place}<ol class="mo-ladder">${list}</ol><div class="mo-links">${links}</div></div><div class="mo-pinfoot mb-foot mo-mapfoot">${foot}</div>`
  }

  /** The lesson the map's picture is for: the one the glow points at, or Up next. */
  function pictureOf(ids: readonly string[]): { key: string; html: () => string } {
    const id = glowTarget(mapRows(ids, again, progress?.info ?? null)) ?? upNext(ids) ?? 'L14'
    // the large file where the panel is beside the board, the small one on a phone, either way up
    const size = desktop() ? 'desk' : 'phone'
    return { key: pictureKey(id, ids, size), html: () => mapPicture(id, ids, size) }
  }
  /** Loads and decodes the picture for `ids` off the page, so it can show in one frame when its turn comes. Only the
   *  picture that shows next is ever loaded. An image that fails counts as ready: the map never waits for it. */
  function readyPicture(ids: readonly string[]) {
    const { key, html } = pictureOf(ids)
    if (picNext?.key === key) return picNext
    const box = document.createElement('div')
    box.innerHTML = html()
    const el = box.firstElementChild as HTMLElement
    const ready = Promise.all([...el.querySelectorAll('img')].map((i) => i.decode().catch(() => undefined)))
    return (picNext = { key, el, ready })
  }
  /** The picture on the stage. The one before it stays until the new one is decoded, then fades under it, so a change of
   *  Up next never shows an empty stage. The same picture is never drawn in again (design: it drew in twice after H9). */
  function drawTray(ids: readonly string[]) {
    const { key } = pictureOf(ids)
    if (picNow === key) return
    const { el, ready } = readyPicture(ids)
    picNow = key
    void ready.then(() => {
      if (!alive || picNow !== key || el.isConnected) return
      const old = [...tray.querySelectorAll<HTMLElement>('.mo-mp')]
      if (picNext?.key === key) picNext = null
      tray.append(el)
      if (still()) return old.forEach((o) => o.remove())
      for (const o of old) o.classList.add('is-leaving')
      if (old.length) after(motion.t.fade, () => old.forEach((o) => o.remove()))
    })
  }

  /** The map: an ordinary visit runs the row entrance; after a finished lesson only what changed plays (§9.5). */
  function showMap() {
    const s = st()
    const ids = s.solved
    const changed = seen ? changedSince(seen, ids) : { finished: [], unlocks: [] }
    const chips = chipsFor.filter((id) => ids.includes(id))
    chipsFor = []
    ctx.root.dataset.moView = 'map'
    pressed = false
    openedAt = now()
    const quiet = changed.finished.length > 0 || changed.unlocks.length > 0
    if (!quiet) {
      mapHtmlNow = mapHtml(ids)
      ctx.painter.paint('panel', mapHtmlNow, true)
      drawTray(ids)
      // a short phone: the target's row is brought on screen at once (instant, like H9's map part), so the one thing
      // to press is never under the fold (the row box, since its pieces are still inflating)
      const sc = ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll')
      const row = sc?.querySelector<HTMLElement>('.mo-maprow[data-target]')
      if (sc && row) {
        // above the top or under the fold: the whole row, title included, with a halo's width to spare (design)
        const box = sc.getBoundingClientRect()
        const r = row.getBoundingClientRect()
        const bottom = Math.min(box.bottom, window.innerHeight)
        if (r.top < box.top + 12) sc.scrollTop -= box.top + 12 - r.top
        else if (r.bottom > bottom - 12) sc.scrollTop += Math.min(r.bottom - bottom + 12, r.top - box.top - 12)
      }
      // the Up next button takes taps as its row lands (§9.5): at most 9 visible rows, st.text apart, then t.enter
      freeAt = openedAt + Math.min(9, MAP_ROWS_VISIBLE()) * motion.st.text + motion.t.enter + ms('handFree')
      glowAt = openedAt
      seen = [...ids]
      watchScroll()
      ctx.cue.wake()
      return
    }
    // H9's map part (§9.5, gate G-07): the old map placed at once, scrolled, then the changes on their own clock
    const old = seen!
    mapHtmlNow = mapHtml(old)
    ctx.painter.paint('panel', mapHtmlNow, true)
    const scroller = ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll')
    scroller?.setAttribute('data-quiet', '1')
    drawTray(old)
    // the new Up next lesson's picture loads now, so it is ready for its turn at C
    readyPicture(ids)
    seen = [...ids]
    const focus = chips.length ? chips[0]! : changed.finished[0]!
    const row = scroller?.querySelector<HTMLElement>(`[data-lesson="${focus}"]`)
    const nextRow = scroller?.querySelector<HTMLElement>(`[data-lesson="${upNext(ids) ?? 'L14'}"]`)
    if (scroller && row) {
      // each row's top in the scroller's content, read from the boxes (a row's offsetParent is the ladder)
      const box = scroller.getBoundingClientRect()
      const at = (el: HTMLElement) => el.getBoundingClientRect().top - box.top + scroller.scrollTop
      const third = (el: HTMLElement) => at(el) - scroller.clientHeight / 3
      let top = third(row)
      if (nextRow && at(nextRow) + nextRow.offsetHeight - top > scroller.clientHeight) top = third(nextRow)
      scroller.scrollTop = Math.max(0, top)
      watchScroll()
      ctx.cue.wake()
    }
    glowAt = still() ? openedAt : openedAt + ms('mapGlowIn')
    freeAt = glowAt + ms('handFree')
    // C: the new map is painted over the old one, so only the changed pieces (the new Up next pill and its Start
    // button) arrive through the bubble, and the old Start leaves with it
    const repaint = (links: readonly string[]) => {
      if (!alive || view !== 'map') return
      mapHtmlNow = mapHtml(ids, links)
      ctx.painter.paint('panel', mapHtmlNow)
      drawTray(ids)
      ctx.cue.wake()
    }
    const finale = () => {
      if (!alive || view !== 'map') return
      if (ctx.painter.last('panel') !== mapHtml(ids)) repaint(ids)
      ctx.cue.wake()
    }
    const finished = chips.length ? chips : changed.finished
    // with chips, C waits for the last pop to settle so no pop is wiped (code review H5)
    const nextAt = chips.length ? Math.max(ms('mapNext'), 2 * motion.st.item * (chips.length - 1) + motion.t.pop) : ms('mapNext')
    const glowIn = nextAt + ms('mapGlowIn') - ms('mapNext')
    if (!still()) glowAt = openedAt + glowIn
    freeAt = glowAt + ms('handFree')
    if (still()) {
      repaint(ids)
      if (chips.length) void playChips(chips)
      announceFinished(finished, ids)
      return
    }
    // B: the finished rows' nodes pop (H9.chips plays them 120 ms apart through the director)
    if (chips.length) void playChips(chips)
    let stage = 0
    const run = ctx.motion.tween(glowIn + motion.t.fade, (p) => p, (p) => {
      const t = p * (glowIn + motion.t.fade)
      if (stage === 0 && t >= ms('mapPop')) {
        stage = 1
        if (!chips.length) for (const id of finished) popRow(id, 0)
      }
      if (stage === 1 && t >= nextAt) {
        stage = 2
        // C (MF1, design r2 blocker): the rows that changed are swapped in place in one frame, so the finished row's
        // gone Start never comes back through the painter's leaving copy, and the new Up next row gets its pill, node,
        // lift and Start together. The links keep their old lock until the unlock at 620 ms.
        swapRows(ids, old)
        drawTray(ids)
        announceFinished(finished, ids)
      }
      if (stage === 2 && t >= nextAt + ms('mapUnlock') - ms('mapNext')) {
        stage = 3
        for (const l of changed.unlocks) {
          const el = ctx.regions.panel.querySelector<HTMLElement>(`[data-act="link"][data-v="${l}"]`)
          if (el) {
            el.dataset.locked = '0'
            el.classList.add('is-unlocking')
            say(polite, ctx.words.text('w.nav.unlock.aria', { tab: ctx.words.text(l === 'build' ? 'w.nav.tab.build' : 'w.nav.tab.practice') }))
          }
        }
      }
    })
    void run.done.then(finale)
  }
  const MAP_ROWS_VISIBLE = () => {
    const sc = ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll')
    if (!sc) return 9
    const box = sc.getBoundingClientRect()
    return [...sc.querySelectorAll<HTMLElement>('.mo-maprow')].filter((r) => r.getBoundingClientRect().top < box.bottom).length
  }
  /** Swap each row whose status, Up next or target changed for its new markup, in place (no painter pass). */
  function swapRows(ids: readonly string[], links: readonly string[]) {
    const sc = ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll')
    if (!sc) return
    ctx.regions.panel.querySelectorAll('.mo-start.is-gone').forEach((el) => el.remove())
    const fresh = document.createElement('div')
    fresh.innerHTML = mapHtml(ids, links)
    const key = (li: Element) => ['data-status', 'data-next', 'data-target'].map((a) => li.getAttribute(a) ?? '').join('|') + (li.querySelector('.mo-pill')?.textContent ?? '')
    for (const nu of fresh.querySelectorAll<HTMLElement>('.mo-maprow')) {
      const li = sc.querySelector<HTMLElement>(`.mo-maprow[data-lesson="${nu.dataset.lesson}"]`)
      if (li && key(li) !== key(nu)) li.replaceWith(nu)
    }
    // R4: the pinned foot's Start follows the new target
    const foot = ctx.regions.panel.querySelector<HTMLElement>('.mo-mapfoot')
    const nuFoot = fresh.querySelector<HTMLElement>('.mo-mapfoot')
    if (foot && nuFoot && foot.innerHTML !== nuFoot.innerHTML) foot.replaceWith(nuFoot)
    ctx.cue.wake()
  }
  function popRow(id: LessonId, delay: number) {
    const r = ctx.regions.panel.querySelector<HTMLElement>(`.mo-maprow[data-lesson="${id}"]`)
    if (!r) return
    r.dataset.status = 'finished'
    delete r.dataset.next
    // the finished row never shows Start beside Finished (design); its rail segments fade in (§9.5 B)
    r.querySelector('.mo-start')?.classList.add('is-gone')
    ctx.regions.panel.querySelector(`.mo-mapfoot .mo-start[data-v="${id}"]`)?.classList.add('is-gone')
    const i = MAP_IDS.indexOf(id)
    const fin = (x: string | undefined) => !!x && (segIds.includes(x) || ctx.regions.panel.querySelector(`.mo-maprow[data-lesson="${x}"]`)?.getAttribute('data-status') === 'finished')
    if (fin(MAP_IDS[i - 1])) r.querySelector('.mo-rail-seg')?.setAttribute('data-on', '')
    const below = ctx.regions.panel.querySelector(`.mo-maprow[data-lesson="${MAP_IDS[i + 1]}"]`)
    if (below && fin(MAP_IDS[i + 1])) below.querySelector('.mo-rail-seg')?.setAttribute('data-on', '')
    r.style.setProperty('--mo-pop-delay', `${delay}ms`)
    r.classList.add('is-pop')
    const node = r.querySelector('.mo-node')
    if (node) node.innerHTML = CHECK
    const pill = r.querySelector<HTMLElement>('.mo-pill')
    if (pill) {
      pill.dataset.pill = 'finished'
      pill.innerHTML = `${CHECK}${h('w.map.pill.finished')}`
    }
  }
  /** The map's polite line after lessons finish (learning M2): the ready check's, one lesson's, or a run of them, and
   *  where the Start button went. Nothing when no lesson is Up next. */
  function announceFinished(ids: readonly LessonId[], solved: readonly string[]) {
    // M-EXTRAS: an extra finished is announced by its own line
    if (ids.length === 1 && isExtra(ids[0]!)) return say(polite, ctx.words.text('w.xm.done', { k: lessonNumber(ids[0]!), title: ctx.words.lessonTitle(ids[0]!) }))
    const nid = upNext(solved)
    if (!nid || ids.length === 0) return
    const ns = ids.filter((id) => id !== 'L0' && !isExtra(id)).map(lessonNumber).sort((a, b) => a - b)
    const next = { title: ctx.words.lessonTitle(nid) }
    if (ns.length === 0) return say(polite, ctx.words.text('w.map.aria.afterready'))
    if (ns.length === 1) return say(polite, ctx.words.text('w.map.aria.afterlesson', { N: ns[0]!, N2: lessonNumber(nid), ...next }))
    say(polite, ctx.words.text('w.map.aria.afterprobe', { N: ns[0]!, N2: ns[ns.length - 1]!, N3: lessonNumber(nid), ...next }))
  }
  /** A scroll of the list moves the target under the glow: draw the glow again (design). */
  function watchScroll() {
    const sc = ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll')
    if (!sc || sc.dataset.watched) return
    sc.dataset.watched = '1'
    sc.addEventListener('scroll', () => ctx.cue.wake(), { passive: true, signal: ctx.signal })
  }
  async function playChips(ids: readonly LessonId[]) {
    const n = Math.min(14, ids.length)
    const pick = gatePick(ids[0]!, 'placement', st().tier)
    ids.forEach((id, i) => popRow(id, i * 2 * motion.st.item))
    await ctx.shots.play(pick, { variant: String(n), context: 'placement' })
  }

  // ---------------------------------------------------------------------------------------------
  // the lesson-finished screen (H9, §9.6) and the lineup (H10)

  function marksHtml(lesson: LessonId): string {
    const need = Math.min(4, LESSONS[lesson].streak)
    const marks = Array.from({ length: need }, (_, i) => `<i class="mo-mark${i === need - 1 ? ' is-last' : ''}" data-on="${i < need - 1 ? 1 : 0}">${CHECK}</i>`).join('')
    const dots = (['worked', 'faded', 'independent'] as Phase[]).map((_, i) => `<i class="mo-dot" data-dot="${i < 2 ? 'done' : 'now'}"></i>`).join('')
    // the bar runs from the first dot's left edge to the last mark's right edge (§9.6 B): 3 dots (10, 10, 12 with 8 px
    // gaps), 8 px, then the marks (10 px, 4 px apart); the caps travel half of it
    const width = 48 + 8 + need * 10 + (need - 1) * 4
    // one name for the row (design minor): the current phase now, all three done once B merges them
    const name = ctx.words.text('w.nav.phase.aria', { k: 3, phase: ctx.words.text('w.nav.phase.indep') })
    return `<div class="mo-dots" data-k="dots" role="img" aria-label="${name}" style="--mo-bar-w:${width}px"><span class="mo-dotrow">${dots}<span class="mo-marks">${marks}</span></span><span class="mo-mergebar" aria-hidden="true"><i class="mo-bar-cap is-l"></i><i class="mo-bar-body"></i><i class="mo-bar-cap is-r"></i></span></div>`
  }
  function headHtml(lesson: LessonId): string {
    const line = w(lessonLine(lesson))
    return `<div class="mo-donetop"><div class="mo-donehead" data-k="head"><span class="mo-donechip" aria-hidden="true">${CHECK}</span><span class="mo-doneline">${line}</span></div>${marksHtml(lesson)}</div>`
  }
  function valueHtml(v: string | { word: WordId } | { html: string }): string {
    return typeof v === 'string' ? ctx.words.markup(v) : 'word' in v ? h(v.word) : v.html
  }
  function doneHtml(d: NonNullable<typeof done>): string {
    const l = d.lesson
    if (l === 'L14') {
      return `<div class="mo-scroll mo-done" data-k="done-${l}" data-done="end">${headHtml(l)}<p class="mo-doneend" data-k="end-line">${h('w.nav.module.end')}</p><div class="mo-donebtns"><button type="button" class="mb-btn mb-btn-main mo-donemain" data-act="practice" data-cue="next" disabled>${h('w.nav.module.end.btn')}</button></div></div>`
    }
    const t = doneTable(l, d.species)
    const table = t.rows.length
      ? `<div class="mo-tablewrap"><table class="mo-donetable"><thead><tr><th></th>${t.cols.map((c) => `<th scope="col">${h(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r, i) => `<tr style="--mo-row:${i}"><th scope="row">${ctx.words.markup(r.formula)}</th>${r.values.map((v) => `<td>${valueHtml(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : ''
    const nid = upNext(st().solved)
    const main = nid && nid !== l ? `<button type="button" class="mb-btn mb-btn-main mo-donemain" data-act="start" data-v="${nid}" data-cue="next" disabled>${h('w.nav.end.main', { N: lessonNumber(nid), title: ctx.words.lessonTitle(nid) })}</button>` : `<button type="button" class="mb-btn mb-btn-main mo-donemain" data-act="map" data-cue="next" disabled>${h('w.nav.end.map')}</button>`
    const build = tabOpen('build', st().solved) && t.rows.length ? `<button type="button" class="mb-btn mb-btn-soft mo-donequiet" data-act="link" data-v="build" disabled>${h('w.nav.end.build')}</button>` : ''
    const back = nid && nid !== l ? `<button type="button" class="mb-btn mb-btn-soft mo-donequiet" data-act="map" disabled>${h('w.nav.end.map')}</button>` : ''
    return `<div class="mo-scroll mo-done" data-k="done-${l}" data-done="${d.pick.part ?? 'main'}">${headHtml(l)}${table}<p class="mo-doneend" data-k="end-line">${w(endLine(l, d.species))}</p><div class="mo-donebtns">${main}${build}${back}</div></div>`
  }

  function lineupHtml(): string {
    const W = board.clientWidth
    const H = board.clientHeight
    const dsk = desktop()
    const inner = { w: W - (dsk ? 2 * 14 + 2 * 16 : 2 * 10 + 2 * 8), h: H - (dsk ? 2 * 14 + 2 * 16 : 114) }
    const lay = lineupLayout(inner.w, inner.h, dsk)
    const pairs = LINEUP.map((p, i) => {
      const S = notation(p.key)
      const BO = p.sticks
      const spoken = p.sticks === 0 ? ctx.words.text('w.map.lu.apart', { S }) : p.rings ? ctx.words.text('w.map.lu.unpaired', { S, BO, unpaired: ctx.words.plural(p.rings, 'unpaired electron') }) : ctx.words.text('w.map.lu.bonded', { S, BO })
      const el = p.key.slice(0, -1).replace(/^./, (c) => c.toUpperCase())
      const sticks = Array.from({ length: p.sticks }, (_, k) => `<i class="mo-lu-stick" style="--k:${k - (p.sticks - 1) / 2}"></i>`).join('')
      const rings = Array.from({ length: p.rings }, (_, k) => `<i class="mo-lu-ring" style="--k:${k - 0.5}"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="mo-mp-shaft" d="M8 12.5V6"/><polygon points="5.2,6.8 8,3 10.8,6.8"/></svg></i>`).join('')
      const atom = (side: 'l' | 'r') => `<span class="mo-lu-atom is-${side}">${ball(el as BallSym, 'is-small')}</span>`
      return `<li class="mo-lu-pair" data-key="${p.key}" data-apart="${p.sticks === 0 ? 1 : 0}" style="--i:${i}">${atom('l')}${sticks}${atom('r')}${rings}<i class="mo-lu-shadow"></i><span class="mo-lu-label" aria-hidden="true">${ctx.words.markup(S)}</span><span class="mo-sr">${ctx.words.markup(spoken)}</span></li>`
    })
    // two rows of five, each its own centered line (§9.6 Layout; design: a shared grid widened the columns)
    return `<div class="mo-lineup" data-layout="${lay.layout}" data-d="${lay.d}" style="--d:${lay.d}px"><ol class="mo-lu-row">${pairs.slice(0, 5).join('')}</ol><ol class="mo-lu-row">${pairs.slice(5).join('')}</ol></div>`
  }

  /** Follow the director's stamp for a picked shot: write the beats reached on `el` as data attributes, so CSS runs
   *  each beat's film; a skip marks `data-cut` (C's end state at once, D in 200 ms); an end frame marks every beat. */
  function follow(el: HTMLElement, pick: MapPick, onBeat: (b: string, cut: boolean) => void, only?: readonly string[]) {
    const mark = (b: string, cut: boolean) => {
      if (only && !only.includes(b)) return onBeat(b, cut)
      if (el.hasAttribute(`data-${b}`)) return
      el.setAttribute(`data-${b}`, '')
      if (cut) el.setAttribute('data-cut', '')
      onBeat(b, cut)
    }
    const seen = new Set<string>()
    const once = (b: string, cut: boolean) => {
      if (seen.has(b)) return
      seen.add(b)
      mark(b, cut)
    }
    if (pick.version === 'end' || still()) {
      for (const b of ['a', 'b', 'c', 'd', 'end']) once(b, true)
      return
    }
    // the exact shot (code review M3): H9, H9.again, H9.lead or H10
    const name = pick.part && pick.part !== 'main' ? `${pick.play}.${pick.part}` : pick.play
    let met = false
    const tick = () => {
      if (!el.isConnected || !alive) return false
      const stamp = ctx.shots.stamp()
      // another shot took over after this one started: end here, so the buttons never stay shut (code review M2)
      if (met && stamp?.name !== name) {
        once('end', true)
        return false
      }
      if (!stamp || stamp.name !== name) return true
      met = true
      const cut = stamp.skipped
      for (const b of ['A', 'B', 'C', 'D'] as const) if (stamp.beats[b] !== undefined) once(b.toLowerCase(), cut && b !== 'D')
      if (stamp.done) {
        once('end', cut)
        return false
      }
      return true
    }
    const loop = ctx.motion.tween(motion.t.confetti * 4, (p) => p, () => {
      if (!tick()) loop.stop()
    })
    // the watch window ended with no end beat: end now (code review M2)
    void loop.done.then(() => {
      if (alive && el.isConnected) once('end', true)
    })
  }

  /** The main button takes presses when its D entrance ends (§9.6: D + 320, so 1820 ms in H9, 820 in H9.again and
   *  2360 from H10's 0); a skip makes it live at the shot's end instead. */
  function liveAt(el: HTMLElement) {
    if (still()) return liveButtons(el)
    bringIn(el)
    // a skipped shot's buttons wait for its end and the kit's 250 ms ignore instead (design blocker: skip + 450)
    if (ctx.shots.stamp()?.skipped) return
    after(ms('doneButtonIn'), () => {
      if (el.isConnected && !ctx.shots.stamp()?.skipped) liveButtons(el)
    })
  }
  /** At the shot's end: live at once, or after the kit's ignore window when the shot was skipped (DS §5.1). */
  function liveEnd(el: HTMLElement, cut: boolean) {
    if (!cut || still()) return liveButtons(el)
    after(SHOT.ignoreAfter, () => {
      if (el.isConnected) liveButtons(el)
    })
  }
  const after = (t: number, fn: () => void) => {
    const run = ctx.motion.tween(t, (p) => p, () => {})
    void run.done.then(() => {
      if (alive) fn()
    })
  }
  /** The main button into the panel's view, only as far as needed, so the head stays when everything fits (design). */
  function bringIn(root: HTMLElement) {
    const b = root.querySelector<HTMLElement>('.mo-donemain')
    const sc = root.closest<HTMLElement>('.mo-scroll') ?? root
    if (!b) return
    // as far as needed and no further, with a halo's width under it (12 px) and the screen's edge as the floor
    const r = b.getBoundingClientRect()
    const floor = Math.min(sc.getBoundingClientRect().bottom, window.innerHeight) - 12
    if (r.bottom > floor) sc.scrollTop += Math.ceil(r.bottom - floor)
    sc.scrollLeft = 0
  }
  function liveButtons(root: HTMLElement) {
    if (!root.isConnected) return
    for (const b of root.querySelectorAll<HTMLButtonElement>('.mo-donebtns button')) b.disabled = false
    bringIn(root)
    // on the next frame too, after the painter puts back the panel's scroll from before the redraw
    requestAnimationFrame(() => bringIn(root))
    glowAt = now()
    ctx.cue.wake()
  }

  /** R4 (DIRECTION.md §4 M8; SEAMS.md): H9's board half. The lesson's molecules (the done table's, at most five; the
   *  row is empty when the run named none: L0, L1, L2's items) stand in a row on the tray as faced atom pairs with one stick per whole
   *  bond. They drop in from h9Drop after the shot's start, st.cheer apart, and hop in turn from C; the shot's start and
   *  C come from the director's stamp. Still, a skip or an end frame shows them standing at once. */
  function h9Row(d: NonNullable<typeof done>) {
    const host = layer.querySelector<HTMLElement>('.mo-h9row')!
    const keys = [...new Set(d.species)].filter((k) => parseMoKey(k).ok).slice(0, 5)
    host.innerHTML = keys
      .map((k, i) => {
        const p = parseMoKey(k)
        if (!p.ok) return ''
        const el = p.s.atoms[0] as BallSym
        const bo = fill(p.s).bondOrder
        // one stick per whole bond, and one for a half bond (H2+ stands bonded; DIRECTION §3.4)
        const sticks = bo > 0 ? Math.max(1, Math.floor(bo)) : 0
        const mid = sticks > 0 ? `<span class="mo-h9-sticks">${'<i></i>'.repeat(sticks)}</span>` : '<span class="mo-h9-gap"></span>'
        return `<span class="mo-h9-pair" style="--i:${i}">${ball(el)}${mid}${ball(el)}<i class="mo-h9-shadow"></i></span>`
      })
      .join('')
    host.removeAttribute('data-drop')
    host.removeAttribute('data-hop')
    host.removeAttribute('data-rest')
    const sinceStart = () => {
      const st = ctx.shots.stamp()
      return st ? performance.now() - st.startedAt : 0
    }
    return {
      drop(cut: boolean) {
        if (cut || still() || d.pick.version === 'end') return host.setAttribute('data-rest', '')
        host.style.setProperty('--h9-drop', `${Math.max(0, ms('h9Drop') - sinceStart())}ms`)
        host.setAttribute('data-drop', '')
      },
      hop(cut: boolean) {
        if (cut || still() || d.pick.version === 'end') return host.setAttribute('data-rest', '')
        host.setAttribute('data-hop', '')
      },
      rest() {
        host.setAttribute('data-rest', '')
      },
    }
  }

  async function playGate(d: NonNullable<typeof done>, startedBefore: number) {
    // M-GUIDED plays the gate's shot when it closes the gate (its playGate); M-MAP plays it only when that exact shot
    // did not start since the gate closed, so it plays once whichever part lands first (code review M3)
    const name = d.pick.part && d.pick.part !== 'main' ? `${d.pick.play}.${d.pick.part}` : d.pick.play
    const stamp = ctx.shots.stamp()
    const theirs = stamp && stamp.name === name && stamp.startedAt >= startedBefore
    if (!theirs) void ctx.shots.play(d.pick, { context: d.context })
    const el = ctx.regions.panel.querySelector<HTMLElement>('.mo-done')
    if (!el) return
    // frame 0: the panel from its top, so the head, the bar and the table's headings show (design)
    const sc = el.closest<HTMLElement>('.mo-scroll') ?? el
    sc.scrollTop = 0
    const lite = d.pick.cuts === 'lite'
    const half = (n: number) => (lite ? Math.round(n / 2) : n)
    const merged = () => el.querySelector('.mo-dots')?.setAttribute('aria-label', ctx.words.text('w.map.phases.done'))
    if (d.lesson === 'L14') {
      ctx.root.dataset.moEnd = 'lead'
      // H9.lead fills the last mark (A); its B runs under H10's A. C and D are H10's (design blocker: never at 320 ms)
      follow(el, { ...d.pick, then: undefined }, () => {}, ['a'])
      const then = d.pick.then!
      const host = layer.querySelector<HTMLElement>('.mo-lineup-host')!
      for (const k of ['a', 'b', 'c', 'd', 'end', 'cut']) host.removeAttribute(`data-${k}`)
      host.innerHTML = lineupHtml()
      follow(host, then, (b, cut) => {
        if (b === 'a') {
          ctx.root.dataset.moEnd = 'h10'
          el.setAttribute('data-a', '')
          el.setAttribute('data-b', '')
          merged()
        }
        if (b === 'c') {
          el.setAttribute('data-c', '')
          if (cut) el.setAttribute('data-cut', '')
          if (!cut && !still()) {
            const r = board.getBoundingClientRect()
            confetti(ctx.fx, ctx.root, r.left + r.width / 2, r.top + r.height * 0.45, half(40), Math.min(360, r.width * 0.45))
          }
          say(polite, ctx.words.text('w.nav.module.end'))
        }
        if (b === 'd') {
          el.setAttribute('data-d', '')
          liveAt(el)
        }
        if (b === 'end') liveEnd(el, cut)
      })
      return
    }
    // H9.again draws A's and B's end states at once (§9.6 "Other places")
    if (d.pick.part === 'again') {
      el.setAttribute('data-a', '')
      el.setAttribute('data-b', '')
      el.setAttribute('data-again', '')
      merged()
    }
    // R4 (DIRECTION.md §4 M8): H9's board half, the lesson's molecules in a row on the tray
    const row = h9Row(d)
    follow(el, d.pick, (b, cut) => {
      if (b === 'a') row.drop(cut)
      if (b === 'b') merged()
      if (b === 'c') row.hop(cut)
      if (b === 'end') row.rest()
      // paper only when the shot plays: never on an end frame (a finished lesson done again, DS §4.10). M8: all of it
      // from the tray's middle (it flew from the main button, over the panel's end line)
      if (b === 'c' && !still() && d.pick.version !== 'end') {
        const s = board.getBoundingClientRect()
        const pieces = d.pick.part === 'again' ? [half(14)] : [half(34), half(40)]
        for (const n of pieces) confetti(ctx.fx, ctx.root, s.left + s.width / 2, s.top + s.height * 0.45, n, Math.min(360, s.width * 0.45))
      }
      if (b === 'c') {
        const line = endLine(d.lesson, d.species)
        say(polite, ctx.words.text(line.word, line.slots))
      }
      if (b === 'd') liveAt(el)
      if (b === 'end') liveEnd(el, cut)
    })
  }

  // ---------------------------------------------------------------------------------------------
  // opening lessons, test-out, placement (§9.5, ladder §2.5, §5)


  // ---- M-MAP (lead 2026-11-29), seams 5 and 6: M-GUIDED's openLesson and testOut (both dispatch the foundations
  // lessons to M-FOUND); the map's own fallback is gone
  function openLesson(s: State, id: LessonId): State {
    return ctx.actions.openLesson(s, id)
  }
  function testOut(s: State, id: LessonId): State {
    return ctx.actions.testOut(s, id)
  }
  // ---- end M-MAP
  function begin(id: LessonId, how: 'start' | 'again' | 'continue' | 'test' | 'probe') {
    const s = st()
    // any way into a lesson but the placement's own ends a probe left behind (code review B4)
    if (how !== 'probe') endProbe()
    setNote(null)
    if (how === 'continue' && progress?.info.lesson === id) {
      const back = progress
      progress = null
      // the visit comes back with the place (code review H3)
      visit = back.visit
      ctx.store.set({ ...back.state, solved: s.solved, refresher: s.refresher, tier: s.tier, view: s.view })
      return
    }
    visit = { lesson: id, firstPhase: null, probe: how === 'probe', species: [], testOut: how === 'test' }
    if (how === 'start' && !s.solved.includes(id)) {
      setNote({ lesson: id, entry: null, html: nudgeHtml(id), liveAt: now() + ms('handFree') })
      noteLive()
    }
    ctx.store.set(how === 'again' || how === 'test' ? testOut(s, id) : openLesson(s, id))
  }
  /** The first line of a lesson opened from the map (ladder §2.5, §2.6; code review H1): the nudge when an earlier
   *  lesson is not finished, with its test-out and "Go to"; otherwise "I've done this before". Its buttons take presses
   *  0.7 s after the panel opens (M-0006), Still included. */
  function nudgeHtml(id: LessonId): string {
    const need = needsOf(id, st().solved)
    // the buttons take presses 0.7 s after the panel opens: onPress drops an earlier press (M-0006), and until then they
    // are drawn disabled, so a press that does nothing shows why (W6-C, W6-L24); noteLive turns them on
    const wait = ' disabled'
    if (need) {
      const k = isExtra(id) ? `w.x${id.slice(1)}` : `w.l${id.slice(1)}`
      const M = lessonNumber(need)
      const slot: Record<string, number> = id === 'L14' ? { M } : {}
      return `<p class="mo-notetext">${h(`${k}.nudge` as WordId, slot)}</p><div class="mo-notebtns"><button type="button" class="mb-btn mb-btn-soft" data-act="${nudgeAct(need)}" data-v="${need}"${wait}>${h(`${k}.nudge.test` as WordId, slot)}</button><button type="button" class="mb-btn mb-btn-soft" data-act="open" data-v="${need}"${wait}>${h(`${k}.nudge.go` as WordId, slot)}</button></div>`
    }
    if (id === 'L0' || id === 'L14') return ''
    return `<div class="mo-notebtns"><button type="button" class="mb-btn mb-btn-soft" data-act="test" data-v="${id}"${wait}>${h('w.l.btn.doneBefore')}</button></div>`
  }
  /** The note at the top of the lesson's panel, kept there while its entry runs. M-GUIDED's panel owns the lesson's
   *  first screen; at the merge it renders this note itself (merge seam). */
  /** W6-C (W6-L24): at the note's liveAt its buttons lose `disabled`, in the note M-GUIDED's panel paints from and on
   *  screen (a plain timer, so Still waits the same 0.7 s as Full, as onPress's guard does). */
  function noteLive() {
    const n = note
    if (!n) return
    window.setTimeout(() => {
      if (!alive || note !== n) return
      setNote({ ...n, html: n.html.replaceAll(' disabled>', '>') })
      for (const b of ctx.regions.panel.querySelectorAll<HTMLButtonElement>('.mo-mapnote button')) b.disabled = false
    }, Math.max(0, n.liveAt - now()))
  }
  /** Set the note and publish it for M-GUIDED's panel (seam 12). */
  function setNote(n: Note | null) {
    note = n
    setLessonNote(n && n.html ? { lesson: n.lesson, html: n.html, liveAt: n.liveAt } : null)
  }
  function showNote(s: State) {
    if (!note || s.lesson !== note.lesson || !note.html) return
    if (note.entry === null) note.entry = s.entry
    else if (s.entry !== note.entry || Object.keys(s.answers).length > 0) {
      setNote(null)
      ctx.regions.panel.querySelector('.mo-mapnote')?.remove()
      return
    }
    // M-GUIDED's panel draws the note on a guided screen; a foundations screen's panel does not, so the map puts it there
    const sc = ctx.regions.panel.querySelector<HTMLElement>('.mo-scroll')
    if (!sc || sc.querySelector('.mo-mapnote')) return
    const el = document.createElement('div')
    el.className = 'mo-mapnote'
    el.innerHTML = note.html
    sc.prepend(el)
  }
  const draw = (list: readonly string[]) => list[Math.floor(Math.random() * list.length)]!
  /** The probe's read-only status (lead ruling 2026-11-28): its block's unfinished lessons keep their terms plain, and
   *  the lesson panel hides Hint and plays shorts (root data-mo-probe; M-GUIDED reads either at the merge). */
  function status() {
    if (!probe) {
      setProbeStatus(null)
      delete ctx.root.dataset.moProbe
      return
    }
    const pr = PROBES[probe.p]!
    const solved = st().solved
    const block = probe.i === 0 && probe.results.length === 0 && probe.p === 0 && st().lesson === 'L0' ? ('L0' as const) : pr.id
    setProbeStatus({ probe: block, lessons: block === 'L0' ? [] : pr.marks.filter((l) => !solved.includes(l)), hints: false, shorts: true })
    ctx.root.dataset.moProbe = block
  }
  function endProbe() {
    probe = null
    status()
  }
  /** The probe run (ladder §5): the ready check first, then P1 to P4, each test an entry opened in its lesson. */
  function startPlacement() {
    begin('L0', 'probe')
    const t0 = probeTests(PROBES[0]!, draw)
    probe = { p: 0, tests: t0, i: 0, results: [], known: [], moving: false, pins: pinsOf(t0) }
    setNote({ lesson: 'L0', entry: null, html: `<p class="mo-notetext">${h('w.map.probe.intro')}</p>`, liveAt: now() })
    status()
    showNote(st())
  }
  /** A probe test's entry, opened in its independent phase in the lesson whose steps show what it tests (review B1).
   *  M-GUIDED's openEntryAt and M-FOUND's openFoundEntry take over at the merge (seam 7: masks, pinned setups, skipped
   *  prediction hooks on G3c). */
  // ---- M-MAP (lead 2026-11-29), seam 7: a test opens through its owner's opener, in its independent phase: items of
  // the foundations lessons through M-FOUND's openFoundEntry with the setup pinned (F1-I two of each kind, p-pair
  // S20's three), the others through M-GUIDED's openEntryAt; L12's prediction hooks are skipped (a probe asks no
  // prediction), with their masks lifted
  function openTest(s: State, t: ProbeTest): State {
    const pr = PROBES[probe!.p]!
    const lesson = probeLesson(pr, t)
    const A = ctx.actions
    const at = A.goTo(s, lesson, null)
    const ind = { ...at, ladder: { ...at.ladder, [at.set ?? 'main']: { ...at.ladder[at.set ?? 'main']!, phase: 'independent' as const } } }
    if (t.entry.startsWith('item:') && A.FOUND_LESSONS.includes(lesson)) {
      let out = A.openFoundEntry(ind, t.entry)
      const pin = probe!.pins[t.place]
      if (pin) out = { ...out, draft: { ...out.draft, setup: { kind: 'choice', value: pin } } }
      return out.screen ? A.openScreen(out, out.screen) : out
    }
    let out = A.openEntryAt(ind, t.entry, 'independent')
    const hooks = A.PREDICTS.filter((h) => h.lesson === lesson && h.entry === t.entry)
    // committed with no pick: the probe asks no prediction, so no prediction line follows it (round 3 debt 2)
    if (hooks.length) out = { ...out, masked: [], predictions: { ...out.predictions, ...Object.fromEntries(hooks.map((h) => [h.id, { pick: null, committed: true }])) } }
    return out
  }
  /** The pinned setups of a probe's repeated items: F1-I two bonding and two antibonding, shuffled; p-pair S20's end to
   *  end, no MO, side by side (ladder §5's gate table; code review B2). */
  function pinsOf(tests: readonly ProbeTest[]): Record<number, string> {
    const out: Record<number, string> = {}
    const f1 = ['same+', 'same-', 'anti-l', 'anti-r'].sort(() => Math.random() - 0.5)
    const pair = ['end-same', 'none', 'side-flip']
    for (const t of tests) {
      if (t.entry === 'item:F1-I' && !(t.place in out)) out[t.place] = f1.shift()!
      if (t.entry === 'item:p-pair' && !(t.place in out)) out[t.place] = pair.shift()!
    }
    return out
  }
  // ---- end M-MAP
  function moveTo(t: ProbeTest) {
    later(() => {
      if (!probe) return
      probe.moving = true
      ctx.store.set(openTest(st(), t))
      probe.moving = false
      status()
    })
  }
  /** Mark what a probe run found and save it through the one onSolved (lead ruling 1: onChange saves). */
  function markKnown(ids: readonly LessonId[]) {
    if (!ids.length) return
    chipsFor.push(...ids)
    later(() => ctx.store.set(ctx.actions.markSolved(st(), ids)))
  }
  function probeStep(before: State, s: State) {
    if (!probe || probe.moving) return
    const t = probe.tests[probe.i]
    // the student left the test: to the map, another tab or another lesson (ruling 3: not a miss; end on what ran)
    const left = before.lesson && (!s.lesson || s.mode !== 'lessons' || s.lesson !== before.lesson)
    if (left) {
      const pr = PROBES[probe.p]!
      const v = abandon(pr, probe.tests, probe.results)
      markKnown(v.known)
      endProbe()
      return
    }
    if (!t || before.entry !== t.entry || !entryEnded(before, s)) return
    // the tests of this entry, judged on the record each step left (first try, no hint, not handed over)
    const own = probe.tests.filter((x, k) => k >= probe!.i && x.place === t.place)
    for (const x of own) {
      // an item's answers are kept by the item (guided) or by its screens (M-FOUND, 'screen:<id>:<part>')
      const recs = Object.entries(before.answers).filter(([k]) => (x.step === 'item' ? k.startsWith('item:') || k.startsWith('screen:') : k.startsWith(x.step)))
      const clean = recs.length > 0 && recs.every(([k, r]) => r.right && r.tries <= 1 && !r.given && !before.hints[k])
      probe.results.push(clean)
      probe.i++
      if (!clean) break
    }
    const pr = PROBES[probe.p]!
    const missed = probe.results.includes(false)
    if (!missed && probe.i < probe.tests.length) return moveTo(probe.tests[probe.i]!)
    const v = verdict(pr, probe.tests, probe.results, s.solved)
    probe.known.push(...v.known)
    markKnown(v.known)
    // MF7 (lead 2026-11-29): a review-step miss whose whole block is finished goes on to the next probe
    const next = afterProbe(probe.p, v, [...s.solved, ...v.known])
    if (next.go !== 'probe') {
      const to = next.to
      const failed = probe.tests[probe.results.indexOf(false)]
      const run = [...probe.known]
      endProbe()
      visit = null
      later(() => {
        if (!to) return ctx.store.set(ctx.actions.toMap(st()))
        // the stop line says why the student moved and where they start (learning B3, MF5)
        if (failed) {
          const line = probeStop(run, ctx.words.text(probeStepName(failed)), to)
          setNote({ lesson: to, entry: null, html: `<p class="mo-notetext">${w(line)}</p>`, liveAt: now() })
        }
        visit = { lesson: to, firstPhase: null, species: [] }
        ctx.store.set(openLesson(st(), to))
      })
      return
    }
    const tn = probeTests(PROBES[probe.p + 1]!, draw)
    probe = { p: probe.p + 1, tests: tn, i: 0, results: [], known: probe.known, moving: false, pins: pinsOf(tn) }
    moveTo(probe.tests[0]!)
  }

  // ---------------------------------------------------------------------------------------------
  // the locked links (§9.4: the refusal film and the overlay line; DS §4.4, §4.9)

  function lockLine(el: HTMLElement, link: Link) {
    lockOff?.()
    const opens = LINK_OPENS[link]
    const line = ctx.words.text(`w.nav.lock.${link}` as WordId)
    el.classList.remove('is-no')
    void el.offsetWidth
    el.classList.add('is-no')
    ctx.feel('refuse')
    const r = el.getBoundingClientRect()
    const root = ctx.root.getBoundingClientRect()
    const top = ctx.regions.top.getBoundingClientRect()
    const box = document.createElement('div')
    box.className = 'mo-lockline'
    box.setAttribute('role', 'alert')
    box.style.setProperty('--mo-origin-x', `${r.left + r.width / 2 - root.left - 16}px`)
    box.style.top = `${top.bottom - root.top}px`
    box.innerHTML = `<p>${ctx.words.markup(line)}</p><button type="button" class="mb-btn mb-btn-soft" data-act="lock-go" data-v="${opens}">${h(`w.nav.lock.${link}.btn` as WordId)}</button>`
    ctx.root.appendChild(box)
    say(loud, line)
    const btn = box.querySelector<HTMLButtonElement>('button')!
    const bornAt = now()
    btn.addEventListener('click', () => {
      if (now() - bornAt < motion.t.enter && !still()) return
      close()
      begin(opens, 'start')
    })
    box.addEventListener('pointerdown', (e) => {
      if (e.target === btn || btn.contains(e.target as Node)) return
      close()
    })
    const timer = ctx.motion.tween(ms('lockLine'), (p) => p, () => {})
    void timer.done.then(() => close())
    let gone = false
    const close = () => {
      if (gone) return
      gone = true
      timer.stop()
      lockOff = null
      if (still()) return box.remove()
      box.classList.add('is-going')
      box.addEventListener('animationend', () => box.remove(), { once: true })
    }
    lockOff = close
  }

  // ---------------------------------------------------------------------------------------------
  // the state, the glow and the input

  function onChange(s: State, before: State) {
    onState(s, before)
    showNote(s)
    ctx.cue.wake()
  }
  function onState(s: State, before: State) {
    // lead ruling 1 (code review B6): the map saves finished ids, from any package, whenever the list grows
    if (s.solved !== before.solved && s.solved.some((id) => !before.solved.includes(id))) ctx.onSolved([...s.solved])
    // the lesson visit: the first phase that runs (a test-out starts in independent) and the species worked
    if (visit && s.lesson === visit.lesson) {
      const ph = ladderOf(s)?.phase ?? null
      if (!visit.firstPhase && ph) visit.firstPhase = ph
      if (s.species && !visit.species.includes(s.species)) visit.species.push(s.species)
    }
    if (s.lesson && s.lesson !== visit?.lesson) visit = { lesson: s.lesson, firstPhase: ladderOf(s)?.phase ?? null, probe: !!probe, species: s.species ? [s.species] : [] }
    probeStep(before, s)
    // ---- M-MAP (lead 2026-11-29), seam 6 and code review debt 4: a test-out's miss drops the lesson into its worked
    // phase (ladder §2.5 item 5, lead ruling 4), from its first screen; and any visit that started in the independent
    // phase and sees the phase change is no longer a test-out, so its gate ends with H9
    if (visit?.testOut && !visit.leftIndependent && s.lesson === visit.lesson && testOutMissed(before, s)) {
      visit.leftIndependent = true
      const id = visit.lesson
      later(() => ctx.store.set(openLesson(st(), id)))
    }
    if (visit && s.lesson === visit.lesson && visit.firstPhase === 'independent') {
      const ph = ladderOf(s)?.phase ?? null
      if (ph && ph !== 'independent') visit.leftIndependent = true
    }
    // ---- end M-MAP
    again = s.refresher.again
    // leaving a lesson part way: keep its place for Continue (§9.8)
    if (before.lesson && !s.lesson && !closed(before, before.lesson)) {
      const lad = ladderOf(before)
      if (lad?.phase) progress = { info: { lesson: before.lesson, phase: lad.phase, species: before.species, streak: lad.streak.count, total: LESSONS[before.lesson].streak }, state: before, visit: visit?.lesson === before.lesson ? visit : null }
    }
    if (progress && s.solved.includes(progress.info.lesson)) progress = null
    const ev = visit ? gateEvent(before, s, visit) : null
    if (ev) {
      const pick = gatePick(ev.lesson, ev.context, s.tier)
      if (ev.context === 'done-before' || ev.context === 'placement') {
        if (ev.context === 'done-before') chipsFor.push(ev.lesson)
        // the placement run starts with the ready check either way (ladder §5 item 2); its gate hands on to P1
        if (probe && ev.lesson === 'L0' && probe.p === 0 && probe.i === 0) {
          chipsFor.push('L0')
          moveTo(probe.tests[0]!)
        } else if (!probe) later(() => ctx.store.set(ctx.actions.toMap(st())))
      } else {
        done = { lesson: ev.lesson, context: ev.context, species: [...(visit?.species ?? [])], pick }
        // the map this screen leads back to shows this picture: it loads while the student reads
        readyPicture(s.solved)
        const at = now()
        view = 'done'
        ctx.root.dataset.moView = 'done'
        ctx.painter.paint('panel', doneHtml(done), true)
        const d = done
        later(() => void playGate(d, at))
        return
      }
    }
    if (probe) status()
    const v = viewOf(s)
    const was = view
    view = v
    if (v === 'map' && (was !== 'map' || s.solved !== before.solved || s.refresher.again !== before.refresher.again)) {
      if (was === 'done') done = null
      showMap()
      return
    }
    if (v !== 'map' && v !== 'done') {
      if (was === 'map' || was === 'done') delete ctx.root.dataset.moEnd
      ctx.root.dataset.moView = v
      // the panel still shows the map or the done screen: leave it to the lesson's part (M-GUIDED paints after this)
      if (ctx.painter.last('panel') === mapHtmlNow || (was === 'done' && ctx.regions.panel.querySelector('.mo-done'))) ctx.painter.paint('panel', '<div class="mo-scroll"></div>', true)
    }
  }

  function onPress(e: Event) {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')
    if (!el || !ctx.regions.panel.contains(el) || (el as HTMLButtonElement).disabled) return
    const act = el.dataset.act!
    const v = el.dataset.v ?? ''
    const s = st()
    if (view === 'map' || view === 'done') pressed = true
    // the note's buttons take presses 0.7 s after the lesson opens (M-0006)
    if (el.closest('.mo-mapnote') && note && now() < note.liveAt) return
    switch (act) {
      case 'start':
      case 'open':
        return begin(v as LessonId, 'start')
      case 'continue':
        return begin(v as LessonId, 'continue')
      case 'again':
        return begin(v as LessonId, 'again')
      case 'place-begin':
        return begin('L0', 'start')
      case 'place-check':
        return startPlacement()
      case 'test':
        return begin(v as LessonId, 'test')
      case 'map':
        return ctx.store.set(ctx.actions.toMap(s))
      case 'practice':
        return ctx.store.set(ctx.actions.setMode(ctx.actions.toMap(s), 'practice'))
      case 'link': {
        const link = v as Link
        if (!tabOpen(link, s.solved)) return lockLine(el, link)
        return ctx.store.set(ctx.actions.setMode(ctx.actions.toMap(s), link))
      }
    }
  }

  function cueTarget(): HTMLElement | null {
    if (view !== 'map' && view !== 'done') return null
    // check-mo's ?cue=probe marks its own target on the map (W4a skeleton check): the map's glow stands down for it
    if (ctx.root.querySelector('[data-cue-probe]')) return null
    const el = ctx.regions.panel.querySelector<HTMLElement>('[data-cue="next"]:not([disabled])')
    return el && el.getBoundingClientRect().width > 0 ? el : null
  }

  return definePart({
    id: 'map',
    host: null,
    mount(c) {
      ctx = c
      reset()
      alive = true
      // the tray on the board for the map picture and the lineup, and the two live regions (DS §4.13)
      board = c.root.querySelector<HTMLElement>('[data-region="board"]')!
      layer = document.createElement('div')
      layer.className = 'mo-mapboard'
      layer.innerHTML = '<div class="mo-maptray"><div class="mo-maptray-floor"></div></div><div class="mo-lineup-host"></div><div class="mo-h9row" aria-hidden="true"></div>'
      tray = layer.querySelector<HTMLElement>('.mo-maptray-floor')!
      // R4 (SEAMS.md, lead ruling 2026-12-12): the layer stands in the screen host, so it turns with R2's tray, and is in
      // it only while the map, the done screen or H10 shows; the host is hidden exactly when it holds no layer
      const screenHost = c.hosts.screen
      const place = () => {
        const v = c.root.dataset.moView
        const on = v === 'map' || v === 'done' || c.root.dataset.moEnd === 'h10'
        if (on && layer.parentElement !== screenHost) screenHost.append(layer)
        if (!on && layer.parentElement) layer.remove()
        screenHost.hidden = screenHost.childElementCount === 0
      }
      const watch = new MutationObserver(place)
      watch.observe(c.root, { attributes: true, attributeFilter: ['data-mo-view', 'data-mo-end'] })
      c.signal.addEventListener('abort', () => watch.disconnect())
      place()
      const live = document.createElement('div')
      live.className = 'mo-sr'
      live.innerHTML = '<p role="status" aria-live="polite"></p><p role="alert" aria-live="assertive"></p>'
      c.root.appendChild(live)
      polite = live.children[0] as HTMLElement
      loud = live.children[1] as HTMLElement
      // a live done button takes its press before the shot's skip listener on the panel sees it (§9.6: the main
      // button takes presses from D + 320, while the kit's skip still owns presses during D)
      c.root.addEventListener(
        'pointerdown',
        (e) => {
          const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.mo-done .mo-donebtns button')
          if (b && !b.disabled) e.stopPropagation()
        },
        { capture: true, signal: c.signal },
      )
      // Enter or Space on a live done button is the button's, ahead of the kit's document-level skip key (code review
      // M1, design blocker): window capture runs before the document's
      window.addEventListener(
        'keydown',
        (e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          const b = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null
          if (!b || !c.root.contains(b) || b.disabled || !b.closest('.mo-done .mo-donebtns')) return
          e.stopPropagation()
          e.preventDefault()
          b.click()
        },
        { capture: true, signal: c.signal },
      )
      c.regions.panel.addEventListener('click', onPress, { signal: c.signal })
      // a page that turns between a phone's layout and a wide one shows the file for its size
      desktop()
      wide?.addEventListener('change', () => {
        if (view === 'map') drawTray(st().solved)
      }, { signal: c.signal })
      c.root.addEventListener('pointerdown', (e) => {
        if ((e.target as HTMLElement).closest('.mo-lockline')) return
        if (view === 'map') {
          pressed = true
          c.cue.wake()
        }
        lockOff?.()
      }, { signal: c.signal })
      const off = c.store.subscribe(onChange)
      onChange(c.store.getState(), { ...c.store.getState(), mode: 'build' })
      return () => {
        alive = false
        off()
        lockOff?.()
        setProbeStatus(null)
        view = 'other'
        layer.remove()
        live.remove()
      }
    },
    cue: () => (cueTarget() ? 'next' : null),
    cueFrame: (t, box) => {
      const el = cueTarget()
      if (!el) return null
      if (t < glowAt) return { ...NOTHING, again: glowAt - t }
      const r = el.getBoundingClientRect()
      const halo = { left: r.left - box.left - 5, top: r.top - box.top - 5, width: r.width + 10, height: r.height + 10, radius: 999 }
      // the hand pokes the Start button on desktop only (§9.5), from 0.7 s after the rows land until the first press
      const handOn = view === 'map' && desktop() && !pressed
      if (!handOn) return { halos: [halo], hand: null, carry: null, line: null }
      if (t < freeAt) return { halos: [halo], hand: null, carry: null, line: null, again: freeAt - t }
      return { halos: [halo], hand: pose(r.left - box.left + r.width / 2, r.bottom - box.top + 6, -90, 'point'), carry: null, line: null }
    },
  })
}

export const mapPart = createMapPart()
