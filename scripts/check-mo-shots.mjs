// `check-mo.mjs shots` (P-SHOTS; CHECK-AUDIT-2026-11-30 §5 items 2 and 3): every shot row of ui/shots.ts played by
// real input on its own path, with the shot guard (scripts/lib/shot-guard.mjs) riding along: each shot's end frame
// read, the store's redraw forced and the frame read again (they must match), and no payoff piece (the text, aria
// labels, live text and chips new in the end frame) drawn before the shot's C beat. No row of this file names what a
// shot shows: the guard finds the payoff and the end frame from the page, so a new shot needs only a path here.
// Setup goes through `__mo.store` (the handle's setup role, MO5); every commit that starts a shot is a real press, tap
// or key, except where a path names a store write (the map's gates close minutes into a lesson; foundations' L3 fill).
// Every row of SHOT_ROWS has a block below or a line in NOT_HERE; tests/check-plan.test.ts holds the two lists to the
// table, and a run fails a row its blocks never played.
//   MB_URL=http://localhost:5247 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs shots [sizes] [tiers] [--only=<block>,...]
// Defaults: 1360x840 and 390x664, Full and Still. Not a timing run: it reads beat order, never durations.
import { FILL, setUp } from './check-mo-guided.mjs'
import { baseUrl, launch, sizeOf, SIZES } from './lib/browser.mjs'
import { tiersOf } from './lib/check-plan.mjs'
import { foundPath } from './lib/mo-found-path.mjs'
import { mapEvidence } from './lib/mo-map-path.mjs'
import { guardSession, judgeRecords } from './lib/shot-guard.mjs'

const UPTO = (last) => { const all = ['G1a', 'G1b', 'G2', 'G3', 'G4.1', 'G4.2', 'G4.3', 'G4.4', 'G5.1', 'G5.2', 'G6']; return all.slice(0, all.indexOf(last) + 1) }
const PRED = { 'PR-O2-LEWIS': { pick: 'paired', committed: true } }
const FILLED_O2 = { placed: FILL.o2, owner: Object.fromEntries(Object.entries(FILL.o2).map(([k, e]) => [k, e.map(() => 'student')])), marks: [], selected: null, bank: 0 }
const N2 = { sigma2s: ['up', 'down'], 'sigma2s-star': ['up', 'down'], 'pi2p-y': ['up', 'down'], 'pi2p-z': ['up', 'down'], sigma2p: ['up', 'down'] }

/** Rows no block here plays, each with where it is checked instead. */
export const NOT_HERE = {
  'H2.combine3d': 'the 3D card runs its combine on its own clock, never through the director (ui/shots.ts OVER_CAP), so no stamp exists to follow; check-mo.mjs 3d owns it',
}

async function open(s, tier) {
  await s.goto(`/mo?fx=${tier}`)
  await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
  await s.wait(600)
}
/** Waits for the director's shot to end and the guard's check after it. */
async function over(s, ms = 6000) {
  await s.page.waitForFunction(() => { const st = window.__mo?.shot(); return !!st && st.done }, null, { timeout: ms }).catch(() => undefined)
  await s.wait(200)
  await s.eval(() => true)
}
const press = (s, sel, after = 250) => s.press(sel, { after })
/** Runs `act`, then waits for a shot that starts after it to end (the evidence paths film a shot at its beat times; here
 *  the next step of the path must not open a page while the shot is still to come, or it never plays). */
async function shotAfter(s, act, ms = 8000) {
  const key = () => s.page.evaluate(() => { const st = window.__mo?.shot(); return st ? `${st.name}@${st.startedAt}` : null })
  const before = await key()
  await act()
  await s.page.waitForFunction((k) => { const st = window.__mo?.shot(); return !!st && `${st.name}@${st.startedAt}` !== k && st.done }, before, { timeout: ms }).catch(() => undefined)
  await s.wait(200)
  await s.eval(() => true)
}
async function tapOrbital(s, key) {
  const o = await s.eval((k) => window.__mo.diagram().levels.flatMap((l) => l.orbitals).find((x) => x.key === k), key)
  if (!o) throw new Error(`no orbital ${key} on the board`)
  await s.tapAt({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 - 6 }, `.mo-hit[data-slot="${key}"]`, { after: 300 })
}

/** Rows Still never stamps, with why: the director gives a `then` chain's end frame as the last shot's end only. */
export const NOT_IN_STILL = {
  'H9.lead': "L14's H9.lead then H10 is one chain; in Still it is H10's end frame (map/model.ts gatePick, terms-and-nav.md §9.6)",
}

/** The blocks: each plays the rows it names, from its own setup, so one block's failure leaves the rest to run. */
export const BLOCKS = [
  {
    id: 'found',
    rows: ['H1.add', 'H1.cancel', 'H2.bloom', 'H2.node', 'H2.zero', 'H3.forms', 'H3.apart', 'H4'],
    // the foundations walk of the evidence plan (scripts/lib/mo-found-path.mjs) with every screen at rest
    run: (s, tier) => foundPath(s, async () => {}, tier),
  },
  {
    id: 'bond',
    rows: ['H-BOND', 'H3.apart'],
    run: async (s, tier) => {
      await open(s, tier)
      // G4.3 right on H2- (bond order ½): H-BOND
      await setUp(s, { lesson: 'L4', phase: 'independent', entry: 'h2-m1', step: 'G4.3', settled: UPTO('G4.2'), fill: FILL['h2-m1'] })
      await press(s, '.mo [data-act="inc"][data-id="bond-order"]')
      await press(s, '.mo [data-act="check"]')
      await over(s)
      // He2: bond order 0, then G4.4's "no" plays H3.apart
      await setUp(s, { lesson: 'L4', phase: 'independent', entry: 'he2', step: 'G4.3', settled: UPTO('G4.2'), fill: FILL.he2 })
      await press(s, '.mo [data-act="inc"][data-id="bond-order"]')
      await press(s, '.mo [data-act="dec"][data-id="bond-order"]')
      await press(s, '.mo [data-act="check"]', 600)
      await over(s)
      await press(s, '.mo [data-act="pick"][data-v="no"]')
      await over(s)
    },
  },
  {
    id: 'ions',
    rows: ['H6.order'],
    run: async (s, tier) => {
      await open(s, tier)
      // O2+ from G3c in L12: G4.3's right bond order (2½) plays H6 part 2
      await setUp(s, { lesson: 'L12', phase: 'independent', entry: 'o2-p1', step: 'G4.3', settled: [...UPTO('G3'), 'G3c.move', 'G3c.dir', 'G4.1', 'G4.2'], fill: { ...FILL.o2, 'pi2p-star-z': [] }, predictions: { 'PR-O2-PLUS': { pick: 'stronger', committed: true } } })
      for (let i = 0; i < 5; i++) await press(s, '.mo [data-act="inc"][data-id="bond-order"]', 150)
      await press(s, '.mo [data-act="check"]')
      await over(s)
    },
  },
  {
    id: 'magnet',
    rows: ['H7.magnet'],
    run: async (s, tier) => {
      await open(s, tier)
      for (const c of [{ entry: 'o2', fill: FILL.o2, pick: 'paramagnetic' }, { entry: 'n2', fill: N2, pick: 'diamagnetic' }]) {
        await setUp(s, { lesson: 'L5', phase: 'independent', entry: c.entry, step: 'G5.2', settled: UPTO('G5.1'), fill: c.fill })
        await press(s, `.mo [data-act="pick"][data-v="${c.pick}"]`)
        await over(s)
      }
    },
  },
  {
    id: 'h7',
    rows: ['H7'],
    run: async (s, tier) => {
      await open(s, tier)
      // L10's O2 after PR-O2-LEWIS: G5.1's two marks by real taps, then Check plays H7 (steps-g4-g7.md §8.1)
      await setUp(s, { lesson: 'L10', phase: 'faded', entry: 'o2', step: 'G5.1', settled: UPTO('G4.3'), fill: FILL.o2, masked: ['unpaired', 'magnetism'], predictions: PRED })
      for (const k of ['pi2p-star-y', 'pi2p-star-z']) await tapOrbital(s, k)
      await press(s, '.mo [data-k="g51-btn"] [data-act="check"]')
      await over(s)
    },
  },
  {
    id: 'diagram',
    rows: ['H5.pick', 'H5.morph'],
    run: async (s, tier) => {
      await open(s, tier)
      // L9 independent O2: G2's right pick (the unmixed order) plays H5.pick
      await setUp(s, { lesson: 'L9', phase: 'independent', entry: 'o2', step: 'G2', settled: ['G1a', 'G1b'], fill: {} })
      await press(s, '.mo .mo-mini-pick[data-order="unmixed"]')
      await over(s)
      // L9 worked F2: the Next into G2 plays H5.morph (ladder L9)
      await setUp(s, { lesson: 'L9', phase: 'worked', entry: 'f2', step: 'G1b', settled: ['G1a', 'G1b'], fill: {} })
      await press(s, '.mo [data-region="panel"] [data-act="next"]')
      await over(s)
    },
  },
  {
    id: 'swap',
    rows: ['H5.swap'],
    // the what-if switch sits in free build's dock on desktop only (check-mo.mjs motion, lead r3)
    when: (s) => !s.touch,
    run: async (s, tier) => {
      await open(s, tier)
      // free build opens after L3, O2 after L10 and the switch after L9 (M-FREE rulings 1 and 2), so L0 to L10 finished
      await s.eval((board) => { const st = window.__mo.store; st.set({ ...st.getState(), mode: 'build', set: 'main', member: null, screen: null, history: [], lesson: null, entry: 'o2', species: 'o2', step: null, answers: {}, board, solved: ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10'] }) }, FILLED_O2)
      await s.wait(500)
      await press(s, '.mo [data-act="whatif"]')
      await over(s)
    },
  },
  {
    id: 'leave',
    rows: ['H6.leave'],
    run: async (s, tier) => {
      await open(s, tier)
      // L12 worked O2+: after PR-O2-PLUS, the worked move's Next takes the app's electron out (RULINGS X-M9)
      await setUp(s, { lesson: 'L12', phase: 'worked', entry: 'o2-p1', step: 'G3c.move', settled: UPTO('G3'), fill: FILL.o2, predictions: { 'PR-O2-PLUS': { pick: 'stronger', committed: true } } })
      await press(s, '.mo [data-region="panel"] [data-act="next"]')
      await over(s)
    },
  },
  {
    id: 'length',
    rows: ['H8.length'],
    run: async (s, tier) => {
      await open(s, tier)
      // L13's B2 and B2+ series at G7.2: parts a to c pick B2 (the stronger, more stable bond), part d picks B2+ (the
      // longer bond); the length part's answer plays H8.length
      await setUp(s, { lesson: 'L13', phase: 'independent', entry: 'series:b2,b2-p1', species: 'b2-p1', step: 'G7.2', settled: ['G7.1'], fill: {} })
      await s.eval(() => { const x = window.__mo.store.getState(); window.__mo.store.set({ ...x, member: 1 }) })
      await s.wait(500)
      for (let i = 0; i < 4; i++) {
        const part = await s.eval(() => document.querySelector('.mo [data-k^="g72-q-"]')?.dataset.k.slice(6) ?? null)
        if (!part) break
        await press(s, `.mo [data-k="g72-${part}"] [data-act="pick"][data-v="${part.startsWith('d') ? 'b2-p1' : 'b2'}"]`, 400)
        if (part.startsWith('d')) await over(s)
        else await s.wait(600)
      }
    },
  },
  {
    id: 'rank',
    rows: ['H8.rank'],
    run: async (s, tier) => {
      await open(s, tier)
      await setUp(s, { lesson: 'L13', phase: 'independent', entry: 'series:b2,b2-p1', species: 'b2-p1', step: 'G7.1', settled: [], fill: {} })
      await s.eval(() => { const x = window.__mo.store.getState(); window.__mo.store.set({ ...x, member: 1, draft: { 'G7.1': { kind: 'ranking', groups: [['b2-p1'], ['b2']] } } }) })
      await s.wait(400)
      await press(s, '.mo [data-act="up"][data-v="b2"]')
      await press(s, '.mo [data-act="check"]')
      await over(s)
    },
  },
  {
    id: 'map',
    rows: ['H9', 'H9.again', 'H9.chips', 'H9.lead', 'H10'],
    // the map's evidence path (scripts/lib/mo-map-path.mjs): gates closed through the store, presses real
    run: (s) => mapEvidence(s, async () => {}, async (_name, _beats, act) => shotAfter(s, act)),
  },
]

/** The shot names a set of blocks plays. */
export const rowsOf = (blocks) => new Set(blocks.flatMap((b) => b.rows))

export async function* shotsSessions(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : [SIZES.desktop, '390x664']
  const tiers = tiersOf(args[1])
  const only = (args.flags ?? []).find((f) => f.startsWith('--only='))?.slice(7).split(',') ?? null
  const blocks = only ? BLOCKS.filter((b) => only.includes(b.id)) : BLOCKS
  console.log(`check-mo shots (P-SHOTS) against ${baseUrl()} (${sizes.join(', ')}; ${tiers.join(', ')}; blocks ${blocks.map((b) => b.id).join(' ')})`)
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still' })
      // a dry run (MB_DRY=1) has no page to put the guard on: it prints the session and each block stops at once
      if (process.env.MB_DRY === '1') {
        await s.goto(`/mo?fx=${tier}`).catch(() => undefined)
        yield s
        continue
      }
      await guardSession(s)
      const tag = `shots ${size} ${tier}`
      const played = new Set()
      const here = blocks.filter((b) => !b.when || b.when(s))
      for (const b of here) {
        const t0 = Date.now()
        try {
          await b.run(s, tier)
        } catch (e) {
          s.ok(false, `${tag}: block ${b.id} stopped: ${String(e).split('\n')[0]}`)
        }
        const recs = await s.takeShots()
        for (const r of recs) played.add(r.name)
        // each block plays the rows it names (a row in two blocks counts in each)
        const own = new Set(recs.map((r) => r.name))
        const gone = b.rows.filter((r) => !own.has(r) && !(tier === 'still' && r in NOT_IN_STILL))
        s.ok(gone.length === 0, `${tag}: block ${b.id} played every row it names (missing: ${gone.join(' ') || 'none'})`)
        for (const c of judgeRecords(recs, `${tag} ${b.id}`, tier)) s.ok(c.ok, c.label)
        console.log(`  ${tag}: block ${b.id}: ${recs.length} shots (${[...new Set(recs.map((r) => r.name))].join(' ') || 'none'}) in ${Math.round((Date.now() - t0) / 1000)} s`)
      }
      // every row the blocks name was played: a path that stops playing its shot no longer guards it
      const missing = [...rowsOf(here)].filter((r) => !played.has(r) && !(tier === 'still' && r in NOT_IN_STILL))
      s.ok(missing.length === 0, `${tag}: every shot the blocks name was played (missing: ${missing.join(' ') || 'none'})`)
      yield s
    }
}
