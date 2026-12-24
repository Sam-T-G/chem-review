// The MO module's one-off durations in ms: every DESIGN-SPEC (DS) value that is neither a `motion.t` key in
// src/theme/tokens.ts nor a shot beat (the beats live in ui/shots.ts). Each constant names the section that
// owns its number. Imports nothing, so any module file may import it (plan platform.md §6.1 "The timing file").
// The mount writes each value on the module root as a `--mo-<name>` custom property, so mo.css and the
// practice CSS read var(--mo-*) and never a raw time. The `mo-motion` scan (tests/mo-motion.test.ts) makes this
// file and ui/shots.ts the only places a raw duration may sit (gate M1, KIT5).
// W4a (2026-11-27): the starting list of platform.md §6.1, value for value.

/** One duration and the section that owns it. */
export type Timing = { readonly ms: number; readonly ds: string }

const t = (ms: number, ds: string): Timing => ({ ms, ds })

export const TIMING = {
  // Landing (DS §4.2 steps 2 to 5)
  dropMin: t(90, 'DS §4.2 step 2'),
  dropMax: t(160, 'DS §4.2 step 2'),
  arcMin: t(220, 'DS §4.2 step 2'),
  arcMax: t(340, 'DS §4.2 step 2'),
  impact: t(40, 'DS §4.2 step 3'),
  grow: t(220, 'DS §4.2 step 4'),
  dip: t(60, 'DS §4.2 step 5'),
  ripple: t(320, 'DS §4.2 step 5'),

  // Pair, refusal, coach (DS §4.3, §4.4, §4.6)
  puff: t(280, 'DS §4.3'),
  refuseLift: t(80, 'DS §4.4'),
  refuseStill: t(600, 'DS §4.4 (reduced motion: the overlay shows for 600 ms)'),
  coachCard: t(160, 'DS §4.6'),
  coachPicture: t(400, 'DS §4.6'),
  coachPulse: t(1500, 'DS §4.6'),

  // G3 (DS §4.7, gate n2; board-and-sim.md §13.2 for bankDone)
  bankLift: t(80, 'DS §4.7'),
  bankArc: t(240, 'DS §4.7'),
  bankPop: t(240, 'DS §4.7'),
  /** The stagger is min(st.item, bankSpread / (n - 1)). */
  bankSpread: t(300, 'DS §4.7'),
  /** Desktop: the last bank ball lands by this time. */
  bankDone: t(680, 'DS §4.7; board-and-sim.md §13.2'),
  /** Lite's straight bank moves. */
  bankLite: t(160, 'DS §4.7'),
  verdictDelay: t(150, 'DS §4.7 (gate n2)'),
  verdictStep: t(90, 'DS §4.7 (gate n2)'),
  rightHopAfter: t(120, 'DS §4.7 (gate n2)'),
  rightNextAfter: t(200, 'DS §4.7 (gate n2)'),
  wrongRingsAfter: t(120, 'DS §4.7 (gate n2)'),
  wrongCardAfter: t(120, 'DS §4.7 (gate n2)'),

  // G2 and G4 to G7 (DS §4.7, §4.8; board-and-sim.md §2.8, §2.10, §3.4, §7, §9.2; RULINGS X-M4, X-M10, gate n2)
  /** Each of a wrong G2 pick's two strawDeep blinks, in and out (240 ms in all). */
  pickBlink: t(60, 'board-and-sim.md §2.8; DS §5.2 H5'),
  /** Fly-to-tally: each copy's arc. */
  flyArc: t(240, 'board-and-sim.md §7 (RULINGS X-M4)'),
  /** Fly-to-tally stagger: min(flyGapMax, flySpread / (n - 1)); the last copy lands by flySpread + flyArc. */
  flySpread: t(160, 'board-and-sim.md §7 (RULINGS X-M4)'),
  flyGapMax: t(80, 'board-and-sim.md §7 (RULINGS X-M4)'),
  unmark: t(160, 'DS §4.8 G5.1 row'),
  g6Flight: t(240, 'DS §4.8 G6 row'),
  g6WorkedFly: t(360, 'DS §4.8 G6 row'),
  workedLift: t(80, 'DS §4.8 "Worked move"'),
  workedMax: t(600, 'DS §4.8 "Worked move"'),
  nextIgnore: t(250, 'DS §4.8 "Worked move" (Enter twice makes one move)'),
  speciesOut: t(300, 'DS §4.8 "Species to species"'),
  speciesOutStep: t(30, 'DS §4.8 "Species to species"'),
  /** Clear: each arrow's arc on `move`, clearStep apart top down, ending under clearMax. */
  clearStep: t(25, 'DS §4.8 Clear row; board-and-sim.md §3.4'),
  clearArc: t(240, 'DS §4.8 Clear row; board-and-sim.md §3.4'),
  clearMax: t(700, 'DS §4.8 Clear row; board-and-sim.md §3.4'),
  /** A 2- species' charge batch: 2 balls drop from the badge, bankArc, st.item apart (60 + 240). */
  chargeAddMinus: t(300, 'board-and-sim.md §2.10'),
  /** A 2+ species' charge batch: 2 balls lift, arc to the badge, st.item apart (60 + 80 + 240). */
  chargeAddPlus: t(380, 'board-and-sim.md §2.10'),
  fillForMe: t(180, 'DS §4.8 "Fill for me"'),
  fillForMeLite: t(90, 'DS §4.8 "Fill for me"'),
  /** The step-group clock: FLIP on HTML boxes and the snapshot crossfade (platform.md §7, gate m2). */
  foldFlip: t(320, 'DS §4.8 "Step-group change"; board-and-sim.md §2.2 (RULINGS X-M1)'),
  /** H7.magnet starts at G5.2's payoff + 440. */
  magnetAfter: t(440, 'board-and-sim.md §9.2 (RULINGS X-M10)'),
  /** H7.main: the two rings pop, and the two π*2p electrons hop, this far apart (A and B2). */
  h7Step: t(120, 'steps-g4-g7.md §8.1 H7 table A, B2'),
  /** H7.main: the connector draws from B + this (520 ms) to 820 ms. */
  h7Connector: t(120, 'steps-g4-g7.md §8.1 H7 table B2'),
  /** H7.main: the reveal line at C + this, the settle line at C + h7Settle. */
  h7Reveal: t(120, 'steps-g4-g7.md §8.1 H7 table C'),
  h7Settle: t(150, 'steps-g4-g7.md §8.1 H7 table C'),
  /** M-GUIDED: a step-group change's new pieces wait for the old ones to deflate (painter deflate 200 + 80, then the
   *  wait) before a glow; a new control's entrance (the kit inflate, 420 ms) before its glow. */
  guidedTurn: t(700, 'DS §4.8 Step-group change; design r1'),
  guidedEnter: t(450, 'DS §4.12 glow on a control that can be pressed; design r1'),
  /** G5.1: the glow moves to Check this long after the diagram's glow began. */
  g51ToCheck: t(4000, 'steps-g4-g7.md §5.1'),
  /** M-GUIDED hand-off W4: how often the guided panel looks for H3.forms' end on F2-4, and how long after the verdict's
   *  delay it takes the panel when no shot plays (Still, the end frame). */
  handoffPoll: t(100, 'PM-2026-11-28-mguided.md §D W4'),
  handoffQuiet: t(400, 'PM-2026-11-28-mguided.md §D W4'),
  /** A wrong G5.2 pick shows the magnet's end frame at the card's + 160. */
  magnetWrongEnd: t(160, 'board-and-sim.md §9.2 (RULINGS X-M10)'),
  /** M-TERMS: a card's one-shot picture film (the refused third arrow) starts once the card has settled: after
   *  mb-inflate beside the panel, after mb-sheet in the phone sheet. Written on the root as --mo-term-settle-*. */
  termSettleBeside: t(320, 'terms-and-nav.md §7 boxes row (G-m7: +320 beside)'),
  termSettleSheet: t(300, 'terms-and-nav.md §7 boxes row (G-m7: +300 sheet)'),

  // Lesson level (DS §4.9, §4.10, gate n2)
  streakFill: t(320, 'DS §4.9'),
  /** S3 starts 300 ms after S2. */
  streakAfter: t(300, 'DS §4.10'),
  missStep: t(80, 'DS §4.9'),
  phaseHop: t(200, 'DS §4.9'),
  lockLine: t(6000, 'DS §4.9'),

  /** The board waits at most this long for its pictures, then shows flat (art/pieces.ts). */
  artCap: t(800, 'D-0055; DIRECTION.md §3.1 (the board)'),

  // Foundations (DS §5.2 H2 edits, gate n2; foundations.md §4.7 H4 table, RULINGS X-M7)
  /** Each half of the sign flip's coin turn (2 x 130). */
  signFlip: t(130, 'DS §5.2 H2 edits'),
  /** H4: each icon's flight on `move`. */
  h4Fly: t(450, 'foundations.md §4.7 H4 table (RULINGS X-M7)'),
  /** H4: the flights leave this far apart, bottom up. */
  h4Step: t(150, 'foundations.md §4.7 H4 table (RULINGS X-M7)'),
  /** H4: each line grows from its center on `spring`. */
  h4Grow: t(220, 'foundations.md §4.7 H4 table (RULINGS X-M7)'),
  /** H4: a label starts this long after its icon lands. */
  h4LabelAfter: t(60, 'foundations.md §4.7 H4 table (RULINGS X-M7)'),
  /** H4: a label or a "×2" tag inflates through the kit bubble (`mb-inflate`) over this. */
  h4Bubble: t(400, 'foundations.md §4.7 H4 table (RULINGS X-M7)'),
  /** H4: the counter's pop on "6" at C (scale 1 → 1.12 → 1 on `spring`). */
  h4Pop: t(320, 'foundations.md §4.7 H4 table (RULINGS X-M7)'),
  /** A right count settles, then its reveal line inflates (DS §4.10 S1: the line 120 ms after the pop). */
  countLine: t(120, 'DS §4.10 S1'),
  /** G5.2's right line inflates this long after the pick's commit (S1), before the magnet starts at the payoff + 440
   *  (M-SRC: once the head stopped being redrawn on the answer, nothing left on a desktop and the line came at once). */
  rightLineAfter: t(120, 'steps-g4-g7.md §5.2 (the line 120 ms after the payoff); DS §4.10 S1'),
  /** An L0 arrow grows from the box floor in Lite (Full: `grow`). */
  landLite: t(200, 'DS §4.2 step 4 (Lite)'),
  /** The hand's hold on each target of a tap round (DS §4.12). */
  handTapHold: t(1200, 'DS §4.12'),

  // Idle (DS §3 "Electron glow", §4.11)
  glowPulse: t(2400, 'DS §3 "Electron glow"'),
  bob: t(3200, 'DS §4.11'),
  bobPhase: t(370, 'DS §4.11'),
  waveBreath: t(2800, 'DS §4.11'),

  // Haptics (DS §4.10): passed to throttleFeel
  feelGap: t(100, 'DS §4.10'),

  // 3D card (DS §6.1 rule 10, P §7; platform.md §7; board-and-sim.md §8.1, §8.2, §8.8)
  sheetSlide: t(320, 'board-and-sim.md §8.2'),
  diagramShift: t(250, 'board-and-sim.md §8.2'),
  hoverWarm: t(120, 'platform.md §7 "Load"'),
  hoverPreview: t(250, 'board-and-sim.md §8.1'),
  previewClose: t(400, 'board-and-sim.md §8.1'),
  idleWarm: t(2000, 'platform.md §7 "Load"'),
  slowTurnAfter: t(2500, 'board-and-sim.md §8.5; platform.md §7 "Cost and tiers"'),
  closedDispose: t(60000, 'board-and-sim.md §8.8; platform.md §7 "Context loss and dispose"'),
  hiddenDispose: t(30000, 'board-and-sim.md §8.8; platform.md §7 "Context loss and dispose"'),

  // M-DIAG (W4b): the board's own one-offs (board-and-sim.md, steps-g1-g3.md)
  /** A board toast (refusal, empty bank, app-given) stays this long, then deflates. */
  toastHold: t(2500, 'steps-g1-g3.md §5.7 "Refused move" (2.5 s)'),
  /** The G3 fill demo round (steps-g1-g3.md §5.3 table): the hand fades in, presses, travels to a stop, holds there. */
  demoIn: t(300, 'steps-g1-g3.md §5.3 demo table, 0 to 300'),
  demoPress: t(150, 'steps-g1-g3.md §5.3 demo table, 300 to 450'),
  demoTravel: t(600, 'steps-g1-g3.md §5.3 demo table, 450 to 1050'),
  demoHold: t(450, 'steps-g1-g3.md §5.3 demo table, each hold and each later travel'),
  demoBack: t(700, 'steps-g1-g3.md §5.3 demo table, 3300 to 4000'),
  demoDrop: t(350, 'steps-g1-g3.md §5.3 demo table, 4000 to 4350'),
  demoRound: t(5500, 'steps-g1-g3.md §5.3 demo table, the round with its rest'),
  /** The hand is free this long after a step opens (DS §4.12, Lewis rule). */
  handFree: t(700, 'DS §4.12'),
  /** H5's crossing label rule: π2p's label fades out and back in over this, each way (board-and-sim.md §2.8). */
  h5LabelFade: t(80, 'board-and-sim.md §2.8 "The crossing label rule"'),
  /** The "spins the other way" label deflates this long after it arrives (steps-g1-g3.md §5.5, R2-m3). */
  spinLabelHold: t(2000, 'steps-g1-g3.md §5.5 (R2-m3)'),
  /** H3-forms: the one stick scales in from its center on spring (board-and-sim.md §9.1 H3-forms C). */
  h3Stick: t(320, 'board-and-sim.md §9.1 H3-forms C'),
  /** H-BOND full: the sticks start this far apart (board-and-sim.md §9.1 H-BOND B). */
  bondStickStep: t(70, 'board-and-sim.md §9.1 H-BOND B'),
  /** Board §3.2 "Carry": the stretch is smoothed over this window and gone this long after the ball stops. */
  stretchSmooth: t(80, 'board-and-sim.md §3.2 Carry'),
  // M-3D: the 3D combine's beats. The card runs them on its own render clock, because orbital3d/ may not import
  // ui/shots.ts and the kit's shot player refuses a short over 900 ms (the lead's named exception, BUILD-LOG W4a
  // calls (1)); tests/mo-shape3d.test.ts keeps them equal to the H2.combine3d row of ui/shots.ts.
  combineShortB: t(250, 'board-and-sim.md §8.5 short, B starts'),
  combineShortC: t(900, 'board-and-sim.md §8.5 short, C starts'),
  combineShort: t(1250, 'board-and-sim.md §8.5 short, C ends (no D)'),
  combineFullB: t(500, 'board-and-sim.md §8.5 full ("Play again"), the morph starts'),
  combineFullC: t(1200, 'board-and-sim.md §8.5 full, the dots fade in'),
  combineFull: t(1600, 'board-and-sim.md §8.5 full, ends'),
  combineNodeFrom: t(800, 'board-and-sim.md §8.5 full, the node plane fades in'),
  combineNodeTo: t(1100, 'board-and-sim.md §8.5 full, the node plane at 0.3'),
  // M-MAP (W5): H9's map part on its own clock (terms-and-nav.md §9.5 "After a finished lesson", gate G-07), the lock
  // line's life (§9.4, DS §4.9 F-23) and the done screen's main button entrance (§9.6 D: mb-inflate, 320 ms)
  mapPop: t(120, 'terms-and-nav.md §9.5 H9 map part B: the finished row pops'),
  mapGlowOut: t(370, 'terms-and-nav.md §9.5 H9 map part: the old glow fades out'),
  mapNext: t(420, 'terms-and-nav.md §9.5 H9 map part C: the next row becomes Up next'),
  mapUnlock: t(620, 'terms-and-nav.md §9.5 H9 map part: a link this lesson opens unlocks (§9.4)'),
  mapGlowIn: t(870, 'terms-and-nav.md §9.5 H9 map part D: the new glow fades in'),
  doneButtonIn: t(320, 'terms-and-nav.md §9.6 H9 D and H10 D: the main button inflates over 320 ms, then takes presses'),
  doneChipIn: t(450, 'terms-and-nav.md §9.6 H9 B: the mint check chip scales 1.6 to 1 over 450 ms'),
  mapHop: t(2600, 'terms-and-nav.md §9.5 Up next: the Lewis rail hop (styles.css mb-hop, 2.6 s)'),
  mapYes: t(420, 'terms-and-nav.md §9.5 H9 map part B: the node pop (Lewis mb-yes, 0.42 s)'),
  // M-RIGHT (Sam 2026-11-30, the lead's brief): a right answer's moment. The control that leads on waits for the
  // why-line to finish inflating, then a read pause of 600 ms plus 8 ms per character past 60, at most 1400 ms
  rightPause: t(600, 'look-and-motion.md §A right answer: the read pause after the why-line has inflated, from 600 ms'),
  rightPausePerChar: t(8, 'look-and-motion.md §A right answer: the read pause grows 8 ms per character past 60'),
  rightPauseMax: t(1400, 'look-and-motion.md §A right answer: the read pause is capped at 1.4 s'),
  doneMergeFade: t(150, 'terms-and-nav.md §9.6 H9 B: the dots and marks fade over the merge\'s last 150 ms'),
  // ---- M-PRACTICE (W5): practice.md §6.5, §6.9, §7.6 and the right-answer moment (M-RIGHT's rule: the why-line in view,
  // then Next after a read pause)
  practiceLine: t(120, 'practice.md §7.6: the right line inflates at +120 ms'),
  practiceRead: t(600, 'practice.md §7.6 with M-RIGHT\'s rule (look-and-motion.md "A right answer"): the read pause after the why-line, from 600 ms'),
  practiceInflate: t(420, 'DS §4.6, the kit bubble: the why-line inflates over 420 ms (kit.css mb-fb)'),
  practiceBreathe: t(2400, 'practice.md §6.7: the open part\'s mark breathes on Lewis\'s 2.4 s loop'),
  practiceNextIgnore: t(400, 'practice.md §6.5, §7.6 (M-0016): Next and Enter ignore presses for 400 ms from the first frame drawn'),
  practiceLive: t(700, 'practice.md §6.7, §7.6 (DS P1): a new control takes presses by 700 ms'),
  practiceHop: t(200, 'practice.md §6.5 step 2: the diagram-finished hop starts at +200 ms'),
  practiceCard: t(160, 'DS §4.6: the coach card arrives at +160 ms'),
  // ---- end M-PRACTICE
  // M-FREE (W5, lead fix round 1, ruling 5): the diagram-finished hop after Fill for me's last electron (levels 40 ms
  // apart, board-and-sim.md §4 "Diagram finished") and an added electron's arc from the charge into the bank (§10.2:
  // "240 ms arcs on move, 60 ms apart"; the 60 is st.item)
  freeHopGap: t(40, 'board-and-sim.md §4 "Diagram finished": levels 40 ms apart'),
  freeAddArc: t(240, 'board-and-sim.md §10.2: an added electron drops from the charge badge into the bank, 240 ms on move'),
  // M-FREE (gate r2 NM2, code r3 M1 and M2, PM-2026-12-05-mfree items 2 to 4): the panel scrolls once after a press, so
  // no row is left cut under the pinned head, and never against the student's own scroll
  freeUserScroll: t(800, 'PM-2026-12-05-mfree.md §C item 4: after a wheel turn or a key the student is taken to be scrolling the panel for this long, and the settle waits'),
  freeSettleLate: t(900, 'PM-2026-12-05-mfree.md §C item 3: one settle after the films that change the layout have ended: H3 apart short (800 ms, ui/shots.ts), the pair view\'s move (t.move 600) and the finishing hop (5 x freeHopGap + t.pop = 560); longer than freeUserScroll, so a key press still gets its settle'),
  // ---- R2 (MO rethink, the stage and camera; plan/rethink/DIRECTION.md §4, docs/mo-rethink/SEAMS.md). The pivot's own
  // length is the token motion.t.pivot (Lewis's 1.25 s lift).
  /** M2 before M1: a new molecule's atoms drop onto the tray and squash (spring.bouncy, about 570 ms) 90 ms apart
   *  (st.cheer), then the pivot starts. */
  pivotAfter: t(660, 'DIRECTION.md §4 M2 (spring.bouncy about 0.57 s, 90 ms apart) before M1'),
  /** M9: the camera dives 1.25 into the map's up-next picture over 400 ms on ease.move (Full only). */
  dive: t(400, 'DIRECTION.md §4 M9 (a lead call Sam was not asked, "Sam\'s answers" last bullet)'),
  /** M5: the push-in starts this long after A, so a shot's own films start their clocks on frames with no new layer
   *  (H7's chip comes at C on its film's clock, land item 2). It still reaches its top by 520 ms, before every
   *  push-in shot's C, and returns from D as before. */
  pushAfter: t(120, 'DIRECTION.md §4 M5 (R2: after the films\' first frames; DS §5.1 "at least 400 ms each way" kept)'),
  /** M8: H9's A runs 0 to 320 while the last streak mark fills; the pivot back to the atom view starts after it. */
  h9Wait: t(320, 'DIRECTION.md §4 M8: A 0 to 320, pivot 320 to 1570'),
  // ---- end R2
  // ---- R4 (MO rethink, H9's board half)
  /** M8: the lesson's molecules drop onto the tray from this time in H9 (st.cheer apart); they hop at C. */
  h9Drop: t(900, 'DIRECTION.md §4 M8: drops from 900, 90 ms apart'),
  // ---- end R4
} as const satisfies Record<string, Timing>

export type TimingName = keyof typeof TIMING

/** The value in ms. */
export function ms(name: TimingName): number {
  return TIMING[name].ms
}

/** `--mo-<kebab name>` for each constant, as the mount writes them on the root. */
export function timingVars(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [name, v] of Object.entries(TIMING)) out[`--mo-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`] = `${v.ms}ms`
  return out
}
