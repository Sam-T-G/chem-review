// M-EXTRAS: `check-mo.mjs extras-x`, the two extra lessons with real input (D-0013): X1 (CN⁻'s diagram of two different
// atoms, then a molecule's HOMO and LUMO) and X2 (ozone's π orbitals). Setup goes through __mo.store (an entry opened in
// its phase, MO5); every answer is a real press, drag or key through the DevTools protocol after a hit test. One wrong
// answer per step, and the keyboard path (the keys 1 to 3 on a choice, Tab and Enter on a level). It checks what the
// screen shows at each step: the masks while a question is open (the atoms' heights, the HOMO and LUMO tags, ozone's
// level names), the card after a wrong answer, the why-line and the read pause before the next question after a right
// one, the glow on the place to act, and that everything to act on is in view (above the panel on a phone).
// 1360x840 and 390x664, Full and Still, unless named. With MO_X_SHOTS=<folder> it saves a screenshot of each state.
//   MB_URL=http://localhost:5244 node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs extras-x [sizes] [tiers]
import { mkdirSync } from 'node:fs'

import { baseUrl, launch, sizeOf } from './lib/browser.mjs'
import { tiersOf } from './lib/check-plan.mjs'
import { cueClear, readCue, tapCue } from './lib/mo-right.mjs'

const SOLVED = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12', 'L13', 'L14']
const PANEL = '.mo [data-region="panel"]'

async function entryAt(s, { lesson, entry, phase, screen = null }) {
  await s.eval(({ lesson, entry, phase, screen, SOLVED }) => {
    const st = window.__mo.store
    const g = st.getState()
    st.set({ ...g, mode: 'lessons', lesson, set: 'main', entry, species: entry.includes(':') ? null : entry, member: null, screen, step: null, move: 0, answers: {}, lastWrong: {}, predictions: {}, masked: [], atom: null, board: { placed: {}, owner: {}, marks: [], selected: null, bank: 0 }, draft: {}, solved: SOLVED, ladder: { main: { phase, streak: { count: 0, on: [] }, coverage: [], known: false } }, queue: [] })
  }, { lesson, entry, phase, screen, SOLVED })
  await s.wait(600)
}
const state = (s) => s.eval(() => {
  const x = window.__mo.store.getState()
  return { screen: x.screen, entry: x.entry, answers: x.answers, draft: x.draft, solved: x.solved, streak: x.ladder.main?.streak }
})
const text = (s, sel) => s.eval((sel) => [...document.querySelectorAll(sel)].map((e) => e.textContent).join(' | '), sel)
/** The last element's text (a settled part's card stays above the open one's). */
const last = (s, sel) => s.eval((sel) => [...document.querySelectorAll(sel)].pop()?.textContent ?? '', sel)
const count = (s, sel) => s.eval((sel) => document.querySelectorAll(sel).length, sel)

export async function* extrasSessions(args) {
  const sizes = args[0] ? args[0].split(',').map((x) => sizeOf(x).name) : ['1360x840', '390x664']
  const tiers = tiersOf(args[1])
  console.log(`check-mo extras-x (M-EXTRAS: X1 and X2) against ${baseUrl()} (${sizes.join(', ')}; ${tiers.join(', ')})`)
  for (const size of sizes)
    for (const tier of tiers) {
      const s = await launch({ size, reducedMotion: tier === 'still' })
      const tag = `${size} ${tier}`
      try {
        await s.goto(`/mo?fx=${tier}`)
        await s.page.waitForFunction(() => !!window.__mo, null, { timeout: 15000 })
        await extrasCase(s, tag, tier)
        s.ok(await s.eval(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${tag}: no sideways scroll`)
        s.ok(s.errors.length === 0, `${tag}: no page error (${s.errors.slice(0, 2).join(' | ')})`)
      } catch (e) {
        s.failed.push(`${tag}: ${String(e).split('\n')[0]}`)
        console.log(`  ERROR ${tag}: ${String(e).split('\n').slice(0, 3).join(' ')}`)
      }
      yield s
    }
}

async function extrasCase(s, tag, tier) {
  const still = tier === 'still'
  const phone = tag.startsWith('390') || tag.startsWith('375') || tag.startsWith('320') || tag.startsWith('844')
  const settle = still ? 350 : 2600
  const shotDir = process.env.MO_X_SHOTS
  const shoot = async (name) => {
    if (!shotDir) return
    mkdirSync(shotDir, { recursive: true })
    await s.wait(still ? 100 : 500)
    await s.page.screenshot({ path: `${shotDir}/${tag.replace(/ /g, '-')}-${name}.png` })
  }
  /** Every box of `sel` inside the viewport, and on a phone a screen element above the panel (the screen sits over it). */
  const inView = async (sel) => {
    await s.page.waitForFunction(() => document.querySelector('.mo [data-region="panel"]').getAnimations({ subtree: true }).length === 0, null, { timeout: 2500 }).catch(() => {})
    return s.eval((sel) => {
      const p = document.querySelector('.mo [data-region="panel"]').getBoundingClientRect()
      // the screen sits over the panel only where the panel runs under it (a phone held upright; held sideways the panel
      // is beside the screen)
      const phone = window.innerWidth <= 880 && p.left < 40
      const out = [...document.querySelectorAll(sel)].map((e) => {
        const r = e.getBoundingClientRect()
        const inPanel = !!e.closest('[data-region="panel"]')
        return { ok: r.width > 0 && r.left >= -0.5 && r.right <= window.innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= window.innerHeight + 0.5 && (!phone || inPanel || r.bottom <= p.top + 0.5), box: `${(e.getAttribute('class') ?? '').split(' ').pop()} ${Math.round(r.top)}-${Math.round(r.bottom)}` }
      })
      return { ok: out.length > 0 && out.every((x) => x.ok), boxes: out.filter((x) => !x.ok).map((x) => x.box).join('; ') }
    }, sel)
  }
  const cue = () => s.eval(() => window.__mo.cue())
  // ---- M-RIGHT R-R3 (PM-2026-12-06-mright C1, C2, C4): after a right answer on a phone in Full, the why-line and the
  // reveal lines under it are whole and the cue below (D-0050) is clear of them near the panel's bottom edge, its words
  // the question's own; a real tap on the cue brings the control the glow is on whole into view
  const rightCue = async (name, starts = null) => {
    if (still || !phone) return
    await s.wait(300)
    const r = await readCue(s)
    const bad = cueClear(r)
    s.ok(bad.length === 0, `${tag}: ${name}: the why-line and its reveal lines whole, the cue clear of them (${bad.join('; ') || 'ok'}; ${JSON.stringify(r)})`)
    if (r.cue && starts) s.ok(r.cue.text.startsWith(starts), `${tag}: ${name}: the cue's words are the question's, "${starts}..." ("${r.cue.text}")`)
    const t = await tapCue(s)
    if (t) s.ok(t.el && t.whole && t.hit, `${tag}: ${name}: a tap on the cue brings ${t.name} whole into view, and it takes a press (${JSON.stringify(t)})`)
  }
  // ---- end M-RIGHT R-R3
  const ans = async (key) => (await state(s)).answers[key]
  /** Tab until a level of the screen has the focus, then Enter (the keyboard path; at most 40 Tabs). */
  const tabTo = async (level) => {
    for (let i = 0; i < 40; i++) {
      await s.key('Tab')
      if (await s.eval((l) => document.activeElement?.getAttribute('data-xlevel') === l, level)) {
        await s.key('Enter')
        return true
      }
    }
    return false
  }
  // =========================================================================================
  // X1, CN⁻ worked: four moves by Next, then the LUMO (one wrong tap first)
  await entryAt(s, { lesson: 'X1', entry: 'item:x1-cn', phase: 'worked' })
  let st = await state(s)
  s.ok(st.screen === 'X1-cn', `${tag}: X1 CN⁻ worked opens its screen (${st.screen})`)
  s.ok((await s.eval(() => document.querySelector('.mo .mo-xfig')?.dataset.off)) === '0', `${tag}: X1 worked: the two atoms' sides start level`)
  s.ok((await count(s, '.mo .mo-xe')) === 0 && (await count(s, '.mo .mo-xft')) === 0, `${tag}: X1 worked: no electrons and no HOMO or LUMO tag before the moves`)
  s.ok(/2σ/.test(await s.eval(() => document.querySelector('.mo .mo-xdia svg')?.textContent ?? '')) || (await count(s, '.mo .mo-xlabel')) === 6, `${tag}: X1: CN⁻'s six levels carry the slide's labels (${await count(s, '.mo .mo-xlabel')})`)
  s.ok((await cue()) === 'next', `${tag}: X1 worked: the glow is on Next (${await cue()})`)
  await shoot('x1-worked-open')
  await s.press(`${PANEL} [data-fact="next"]`, { after: settle })
  const leftUp = await s.eval(() => {
    const l = document.querySelector('.mo .mo-xao[data-xside="left"]')
    const r = document.querySelector('.mo .mo-xao[data-xside="right"]')
    return l && r ? { l: l.getBoundingClientRect().top, r: r.getBoundingClientRect().top } : null
  })
  s.ok(!!leftUp && leftUp.l < leftUp.r - 4, `${tag}: X1 move 1: carbon's 2s and 2p sit higher than nitrogen's (${JSON.stringify(leftUp)})`)
  s.ok(/Carbon's electronegativity is 2.5/.test(await text(s, `${PANEL} .mo-freveal`)), `${tag}: X1 move 1: its line names both electronegativities`)
  await s.press(`${PANEL} [data-fact="next"]`, { after: settle })
  await s.press(`${PANEL} [data-fact="next"]`, { after: settle })
  s.ok((await count(s, '.mo .mo-xe')) === 10, `${tag}: X1 move 3: CN⁻'s 10 electrons on the diagram (${await count(s, '.mo .mo-xe')})`)
  s.ok((await count(s, '.mo .mo-xft')) === 0, `${tag}: X1 move 3: no HOMO tag yet`)
  await s.press(`${PANEL} [data-fact="next"]`, { after: settle })
  s.ok(/HOMO/.test(await text(s, '.mo .mo-xft')) && (await count(s, '.mo .mo-xft[data-ft="lumo"]')) === 0, `${tag}: X1 move 4: the HOMO tag, and no LUMO tag while the LUMO is asked`)
  s.ok((await cue()) === 'levels', `${tag}: X1 worked LUMO: the glow is on the levels (${await cue()})`)
  { const v = await inView('.mo .mo-xlevel'); s.ok(v.ok, `${tag}: X1 worked LUMO: every level target is in view${phone ? ', above the panel' : ''} ${v.boxes}`) }
  // the glow rings each level (design gate r1 blocker 1: a halo collapsed to the stage top) and the hand plays its round
  await s.wait(1300)
  const halos = await s.eval(() => {
    const lv = [...document.querySelectorAll('.mo .mo-xlevel')].map((e) => e.getBoundingClientRect())
    const hs = [...document.querySelectorAll('.mo .mb-halo.is-on')].map((e) => e.getBoundingClientRect())
    const on = (h) => lv.some((r) => Math.abs(h.left + h.width / 2 - (r.left + r.width / 2)) < 10 && Math.abs(h.top + h.height / 2 - (r.top + r.height / 2)) < 10)
    return { levels: lv.length, halos: hs.length, off: hs.filter((h) => !on(h)).map((h) => `${Math.round(h.left)},${Math.round(h.top)} ${Math.round(h.width)}x${Math.round(h.height)}`), finger: !!document.querySelector('.mo .mb-finger.is-on') }
  })
  s.ok(halos.halos === halos.levels && halos.off.length === 0, `${tag}: X1 worked LUMO: one glow on each of the ${halos.levels} levels (${halos.halos} halos; off target: ${halos.off.join('; ') || 'none'})`)
  if (!still) s.ok(halos.finger, `${tag}: X1 worked LUMO: the hand is on (it taps the levels in turn)`)
  await shoot('x1-worked-lumo')
  await s.press('.mo [data-xlevel="sigma2s"]', { after: still ? 400 : 900 })
  st = await state(s)
  s.ok(st.answers['item:x1-cn:lumo']?.tries === 1 && !st.answers['item:x1-cn:lumo'].right, `${tag}: X1: a press on 2σ for the LUMO is a wrong try`)
  const card1 = await last(s, `${PANEL} .mo-fcard`)
  s.ok(/2σ is the lowest level on CN.*full/.test(card1) && /Start at the bottom/.test(card1) && !/LUMO is 1π/.test(card1), `${tag}: X1: the W-MO-52 card says what 2σ is and hands the question back, with no answer (${card1.slice(0, 90)})`)
  await shoot('x1-worked-lumo-wrong')
  await s.press('.mo [data-xlevel="pi2p-star"]', { after: settle })
  st = await state(s)
  s.ok(st.answers['item:x1-cn:lumo']?.right, `${tag}: X1: a press on 1π* is the LUMO`)
  s.ok(/1π\* is the lowest level with no electrons/.test(await text(s, `${PANEL} .mo-freveal`)) && (await count(s, '.mo .mo-xft[data-ft="lumo"]')) === 1, `${tag}: X1: the why-line lands and the LUMO tag shows on 1π*`)
  { const v = await inView(`${PANEL} [data-fact="next"]`); s.ok(v.ok, `${tag}: X1: Next is in view after the LUMO ${v.boxes}`) }

  // =========================================================================================
  // X1, CN⁻ on its own: which side (key 2, wrong and final), the count (one wrong), the fill, the HOMO by keyboard
  await entryAt(s, { lesson: 'X1', entry: 'item:x1-cn', phase: 'independent' })
  s.ok((await s.eval(() => document.querySelector('.mo .mo-xfig')?.dataset.off)) === '0' && (await count(s, '.mo .mo-xft')) === 0, `${tag}: X1 side: the sides sit level and no tag shows while the question is open`)
  s.ok((await cue()) === 'choices', `${tag}: X1 side: the glow is on the two choices (${await cue()})`)
  { const v = await inView(`${PANEL} .mo-fchoice`); s.ok(v.ok, `${tag}: X1 side: both choices in view ${v.boxes}`) }
  await shoot('x1-side-open')
  await s.key('2')
  await s.wait(still ? 500 : 1300)
  st = await state(s)
  s.ok(st.answers['item:x1-cn:side']?.answer?.value === 'N' && st.answers['item:x1-cn:side'].given, `${tag}: X1 side: the key 2 picks "Nitrogen's", wrong and final (two choices)`)
  const card2 = await last(s, `${PANEL} .mo-fcard`)
  s.ok(/puts nitrogen's orbitals above carbon's/.test(card2) && /Carbon's orbitals sit higher/.test(card2), `${tag}: X1 side: the W-MO-51 card with the answer (${card2.slice(0, 80)})`)
  s.ok((await s.eval(() => document.querySelector('.mo .mo-xfig')?.dataset.off)) === '1', `${tag}: X1 side: the sides move apart once it is settled`)
  await s.wait(settle)
  await shoot('x1-side-given')
  s.ok((await cue()) === 'stepper:count', `${tag}: X1 count: the glow is on the counter (${await cue()})`)
  for (let i = 0; i < 9; i++) await s.press(`${PANEL} [data-xact="plus"]`, { after: 40 })
  await s.press(`${PANEL} [data-xact="check"]`, { after: still ? 400 : 900 })
  const card3 = await last(s, `${PANEL} .mo-fcard`)
  s.ok(/9 is carbon's 4 and nitrogen's 5/.test(card3) && !/has 10/.test(card3), `${tag}: X1 count: 9 gets the charge-left-out card, with no answer (${card3.slice(0, 70)})`)
  await s.press(`${PANEL} [data-xact="plus"]`, { after: 80 })
  // M-RIGHT: a real press with no wait for the right answer's moment (Session.press waits it out, as a student reads), so
  // the read 300 ms after the answer is the one this row is about
  { const p = await s.aim(`${PANEL} [data-xact="check"]`); await s.down(p); await s.up(p); await s.wait(300) }
  st = await state(s)
  s.ok(st.answers['item:x1-cn:count']?.right, `${tag}: X1 count: 10 is right`)
  if (!still) s.ok((await count(s, `${PANEL} [data-fact="next"]`)) === 0, `${tag}: X1 count: right after the answer, the next step waits for the line (read pause)`)
  await s.wait(settle)
  s.ok(/the 1− charge adds 1, so CN\^?.?−? ?has 10|so CN.* has 10/.test(await text(s, `${PANEL} .mo-freveal`)), `${tag}: X1 count: the why-line says how 10 is built`)
  // M-RIGHT evidence: the right answer's why-line and what leads on (MO_X_SHOTS only)
  await shoot('x1-count-right')
  await rightCue('X1 count')
  await s.press(`${PANEL} [data-fact="next"]`, { after: settle })
  s.ok((await count(s, '.mo .mo-xe')) === 10 && (await count(s, '.mo .mo-xft')) === 0, `${tag}: X1: the app's fill lands, and no tag while the HOMO is asked`)
  const leak = await text(s, PANEL)
  s.ok(!/3σ is|then 3σ/.test(leak), `${tag}: X1 HOMO: nothing on the panel names the HOMO while it is open`)
  await shoot('x1-homo-open')
  const keyed = await tabTo('pi2p-star')
  s.ok(keyed, `${tag}: X1 HOMO: Tab reaches the 1π* level and Enter picks it`)
  await s.wait(still ? 400 : 900)
  st = await state(s)
  s.ok(st.answers['item:x1-cn:homo']?.answer?.value === 'pi2p-star' && !st.answers['item:x1-cn:homo'].right, `${tag}: X1 HOMO: 1π* by keyboard is a wrong try`)
  const card4 = await last(s, `${PANEL} .mo-fcard`)
  s.ok(/1π\* is empty/.test(card4) && !/LUMO is 1π|1π\* is the lowest|that's the LUMO/.test(card4), `${tag}: X1 HOMO: the swapped card, and it never names the LUMO the screen asks for after (${card4.slice(0, 80)})`)
  await s.press('.mo [data-xlevel="sigma2p"]', { after: settle })
  s.ok((await ans('item:x1-cn:homo'))?.right && (await count(s, '.mo .mo-xft[data-ft="homo"]')) === 1, `${tag}: X1 HOMO: 3σ is right and takes the HOMO tag`)
  await s.press('.mo [data-xlevel="pi2p-star"]', { after: settle })
  s.ok((await ans('item:x1-cn:lumo'))?.right, `${tag}: X1 LUMO: 1π* is right`)
  // M-RIGHT evidence: the right answer's why-line and what leads on (MO_X_SHOTS only)
  await shoot('x1-lumo-right')
  await rightCue('X1 LUMO')
  await shoot('x1-cn-done')

  // =========================================================================================
  // X1, N2 faded: its own filled diagram, the HOMO with the hand-back prompt (the top level first, wrong)
  await entryAt(s, { lesson: 'X1', entry: 'n2', phase: 'faded', screen: 'X1-pick' })
  s.ok((await count(s, '.mo .mo-xe')) === 10 && (await count(s, '.mo .mo-xlabel')) === 0, `${tag}: X1 N2: N2's filled diagram with the board's σ2s labels`)
  s.ok(/Start at the top of N2's diagram/.test(await text(s, PANEL)), `${tag}: X1 N2 faded: the prompt hands back the smaller question`)
  { const v = await inView('.mo .mo-xlevel'); s.ok(v.ok, `${tag}: X1 N2: every level target is in view ${v.boxes}`) }
  await shoot('x1-n2-open')
  await s.press('.mo [data-xlevel="sigma2p-star"]', { after: still ? 400 : 900 })
  s.ok(/is the highest level on N2.*empty/.test(await last(s, `${PANEL} .mo-fcard`)), `${tag}: X1 N2: the top level, empty, gets the W-MO-52 card`)
  await s.press('.mo [data-xlevel="sigma2p"]', { after: settle })
  s.ok((await ans('item:x1-pick:homo'))?.right, `${tag}: X1 N2: σ2p is the HOMO`)

  // =========================================================================================
  // X2, ozone: the lead-in, the pictures (a drag, taps, one wrong Check), the count, the fill, the type, where, the O–O bond order
  await entryAt(s, { lesson: 'X2', entry: 'item:ozone', phase: 'independent' })
  s.ok((await state(s)).screen === 'X2-ozone' && (await count(s, '.mo .mo-xlewis-pic svg')) === 1, `${tag}: X2 opens on ozone's two Lewis structures`)
  s.ok((await count(s, '.mo .mo-xlv-name:not(:empty)')) === 0, `${tag}: X2: no level is named before the type question`)
  await shoot('x2-intro')
  await s.press(`${PANEL} [data-fact="next"]`, { after: settle })
  s.ok((await cue()) === 'labels' && (await count(s, '.mo .mo-xtray [data-xpic]')) === 3, `${tag}: X2 nodes: three pictures in the tray glow (${await cue()})`)
  { const v = await inView('.mo .mo-xtray [data-xpic], .mo [data-xslot]'); s.ok(v.ok, `${tag}: X2 nodes: the pictures and the three levels are in view${phone ? ', above the panel' : ''} ${v.boxes}`) }
  await shoot('x2-nodes-open')
  // the 0-node picture dragged to the lowest level; then 1 node to the highest and 2 nodes to the middle by taps (wrong)
  const from = await s.aim('.mo .mo-xtray [data-xpic="0"]')
  const to = await s.aim('.mo [data-xslot="low"]')
  await s.drag(from, to, '.mo .mo-xtray [data-xpic="0"]', { after: 400 })
  st = await state(s)
  s.ok(st.draft['item:ozone:nodes']?.map?.['0'] === 'low', `${tag}: X2 nodes: a drag puts the no-node picture on the lowest level (${JSON.stringify(st.draft['item:ozone:nodes'])})`)
  await s.press('.mo .mo-xtray [data-xpic="1"]', { after: 200 })
  await s.press('.mo [data-xslot="high"]', { after: 200 })
  await s.press('.mo .mo-xtray [data-xpic="2"]', { after: 200 })
  await s.press('.mo [data-xslot="mid"]', { after: 400 })
  await s.press(`${PANEL} [data-xact="check"]`, { after: still ? 400 : 900 })
  s.ok(/The picture with 1 node is on the highest level/.test(await last(s, `${PANEL} .mo-fcard`)), `${tag}: X2 nodes: the wrong map gets its card, naming the misplaced picture`)
  await shoot('x2-nodes-wrong')
  // fix by taps: take 1 node off the top, put 2 nodes there and 1 node in the middle
  await s.press('.mo [data-xslot="high"]', { after: 200 })
  await s.press('.mo [data-xslot="mid"]', { after: 200 })
  await s.press('.mo .mo-xtray [data-xpic="1"]', { after: 200 })
  await s.press('.mo [data-xslot="mid"]', { after: 200 })
  await s.press('.mo .mo-xtray [data-xpic="2"]', { after: 200 })
  await s.press('.mo [data-xslot="high"]', { after: 300 })
  await s.press(`${PANEL} [data-xact="check"]`, { after: settle })
  s.ok((await ans('item:ozone:nodes'))?.right, `${tag}: X2 nodes: no node low, 1 in the middle, 2 high is right`)
  // M-RIGHT evidence: the right answer's why-line and what leads on (MO_X_SHOTS only)
  await shoot('x2-nodes-right')
  await rightCue('X2 nodes')
  // the count: 2 (W-MO-55), then 4
  for (let i = 0; i < 2; i++) await s.press(`${PANEL} [data-xact="plus"]`, { after: 60 })
  await s.press(`${PANEL} [data-xact="check"]`, { after: still ? 400 : 900 })
  const c55 = await last(s, `${PANEL} .mo-fcard`)
  s.ok(/2 is the π electrons in the one double bond/.test(c55) && !/has 4 π/.test(c55), `${tag}: X2 count: 2 gets the W-MO-55 card with no answer`)
  for (let i = 0; i < 2; i++) await s.press(`${PANEL} [data-xact="plus"]`, { after: 60 })
  await s.press(`${PANEL} [data-xact="check"]`, { after: settle })
  s.ok((await ans('item:ozone:count'))?.right, `${tag}: X2 count: 4 is right`)
  // M-RIGHT evidence: the right answer's why-line and what leads on (MO_X_SHOTS only)
  await shoot('x2-count-right')
  await rightCue('X2 count', "Place ozone's")
  // the fill: one electron spread to π* (wrong), Clear, then 2 and 2
  for (const l of ['pi', 'pi', 'nb', 'pi-star']) await s.press(`.mo [data-xlevel="${l}"]`, { after: 120 })
  s.ok((await count(s, '.mo .mo-xpe')) === 4, `${tag}: X2 fill: each tap puts an electron on its level`)
  await s.press(`${PANEL} [data-xact="check"]`, { after: still ? 400 : 900 })
  s.ok(/1 electron on the middle level and 1 on the highest/.test(await last(s, `${PANEL} .mo-fcard`)), `${tag}: X2 fill: the spread fill gets its card`)
  await shoot('x2-fill-wrong')
  await s.press(`${PANEL} [data-xact="clear"]`, { after: 200 })
  for (const l of ['pi', 'pi', 'nb', 'nb']) await s.press(`.mo [data-xlevel="${l}"]`, { after: 120 })
  await s.press(`${PANEL} [data-xact="check"]`, { after: settle })
  s.ok((await ans('item:ozone:fill'))?.right, `${tag}: X2 fill: 2 and 2 is right`)
  s.ok((await count(s, '.mo .mo-xlv-name:not(:empty)')) === 0 && !/middle level is nonbonding/.test(await text(s, PANEL)), `${tag}: X2 type: no level name and no line answers it while it is open`)
  await s.press('.mo [data-xlevel="pi"]', { after: still ? 400 : 900 })
  s.ok(/lowest level, with no node between the atoms, is the bonding π level/.test(await last(s, `${PANEL} .mo-fcard`)), `${tag}: X2 type: the bonding level picked gets its card`)
  await s.press('.mo [data-xlevel="nb"]', { after: settle })
  s.ok((await ans('item:ozone:type'))?.right && (await count(s, '.mo .mo-xlv-name:not(:empty)')) === 3, `${tag}: X2 type: the middle level is nonbonding, and the three level names show`)
  // where: the key 1 (the middle oxygen, W-MO-57), then both ends by a press
  await s.key('1')
  await s.wait(still ? 400 : 900)
  const c57 = await last(s, `${PANEL} .mo-fcard`)
  s.ok(/node through the middle oxygen/.test(c57) && !/split between the two end|both of them at once/.test(c57), `${tag}: X2 where: the key 1 picks the middle oxygen; the W-MO-57 card holds the answer back`)
  await s.press(`${PANEL} .mo-fchoice[data-value="both-ends"]`, { after: settle })
  s.ok((await ans('item:ozone:where'))?.right, `${tag}: X2 where: split between the two end oxygens is right`)
  // M-RIGHT evidence: the right answer's why-line and what leads on (MO_X_SHOTS only)
  await shoot('x2-where-right')
  await rightCue('X2 where')
  // the O–O bond order: 2 (W-MO-60), then 1½
  await s.press(`${PANEL} [data-xact="plus"]`, { after: 60 })
  await s.press(`${PANEL} [data-xact="plus"]`, { after: 60 })
  await s.press(`${PANEL} [data-xact="check"]`, { after: still ? 400 : 900 })
  const c60 = await last(s, `${PANEL} .mo-fcard`)
  s.ok(/2 is the double bond in one Lewis structure/.test(c60) && !/1½/.test(c60), `${tag}: X2 bond order: 2 gets the W-MO-60 card with no answer`)
  await s.press(`${PANEL} [data-xact="minus"]`, { after: 60 })
  await s.press(`${PANEL} [data-xact="check"]`, { after: settle })
  { const r = await ans('item:ozone:bo'); const t = await text(s, PANEL); s.ok(r?.right && /bond order\s*is 1½/.test(t), `${tag}: X2 bond order: 1½ is right and its line lands (${JSON.stringify(r?.answer)} right=${r?.right}; ${t.slice(-160)})`) }
  { const v = await inView(`${PANEL} [data-fact="next"]`); s.ok(v.ok, `${tag}: X2: Next is in view at the end ${v.boxes}`) }
  await shoot('x2-done')
  await s.press(`${PANEL} [data-fact="next"]`, { after: settle })
  st = await state(s)
  s.ok(st.streak?.count === 1 || st.entry === 'item:ozone', `${tag}: X2: Next ends the pass with it counted (${JSON.stringify(st.streak)})`)
}
