# mo-shot-places.json: sources, conflicts, TBDs

Hand-typed 2026-11-27 by an author who did not write `flow.ts`. Every place's version in the Full tier was typed from the rows below. The Lite and Still columns were produced by applying DS §5.1's Lite rule as typed into the file's `liteRule` field. That rule came from DS §5.1 and the platform.md §2.2 table, never from `shots.ts` or `shotVersion`. The generator is a 1-file script (scratchpad `gen_shot_places.py`) and contains only the typed places and that rule. 118 entries as typed; 128 after the PM settlement of 2026-11-27 (`final/PM-2026-11-27-shots.md`), which edited the file by hand.

All paths are under `plan/`. Line numbers are as of 2026-11-27.

## Source keys (the `src` field)

| Key | Source line(s) |
|---|---|
| S-L0 | `A-ladder/ladder.md` 202 "H9 when all three sets close" |
| S-L1 | ladder 216-219, 230 (H1 full F1-1/F1-2; H2 full F1-4/F1-5, short on F1-I, Waves tab); pools 226 (F1-1..3 worked, F1-4..6 faded); DS §5.2 H1, H2 rows |
| S-L2 | ladder 259 "none of its own; H9" |
| S-L3 | ladder 291, 294, 304 (H3 full F2-4 forms, F2-5 apart; independent fills play only the G3 cascade); platform.md §6.1 L3 row (`none` in independent) |
| S-L4 | ladder 330, 340 (H-BOND full worked/faded, short independent; H3 short on He2's G4.4) |
| S-L5 | ladder 363 (H-BOND short on G4.3; H3 short on He2's G4.4) |
| S-MAG | ladder 357 (L5 G5.2: magnet 1400 full or 600 short by R5, Lite short); DS §5.2 "H7 magnet" row (full where magnetism is taught, worked and faded; short elsewhere; wrong pick shows end frame at +160); RULINGS X-M10; platform §6.1 play-once row (`H7.magnet` follows R5 after every right G5.2 from L5 on) |
| S-L6 | ladder 374, 376, 392 (H2 short on the flat view for each F1-P reveal; F1-P3 (b) own 700 ms short; 3D short combine after a reveal; H4 full at end of worked); DS §5.2 H2 ("3D combine always plays its short; Play again plays full"); platform §6.1 L6 row |
| S-L7 | ladder 412, 424 (H3 short on Be2's G4.4 and spiral He2's G4.4; H-BOND short) |
| S-L8 | ladder 459 |
| S-L9 | ladder 480, 481, 492, 496 (H5 full worked F2 = `H5.morph`; H5 short on every right period 2 pick after; 1s pick draws in, no H5; H3 short on Ne2's G4.4); platform §6.1 L9 row; mo-flow named cases (platform 590) |
| S-L10 | ladder 507, 510, 523 (H5 short on O2's G2; H-BOND short; H7 full at end of O2's G5.1) |
| S-H5ROW | DS §5.2 H5 "short on every right period 2 G2 pick from L9 on" (F2²⁺ in L10 is not named in L10's row) |
| S-L11 | ladder 562 |
| S-L12 | ladder 587, 590, 603 (H6 part 1 full on the worked O2⁺ only; part 2 full O2⁺/N2⁺, short independent; part 2 replaces H-BOND on an ion from G3c; H5 short on G2); RULINGS X-M9; DS §5.2 H6, H-BOND rows; platform §6.1 L12 row |
| S-L13 | ladder 629, 636, 639 (H8 full worked/faded, short independent; BO 0 members play H3 short; C2⁴⁺ in the worked series has BO 0) |
| S-L14 | ladder 647, 656; DS §5.1 R5 bullet (L14 list, H7 main never in L14, H10 never an item shot); platform §6.1 L14 row; RULINGS X2-M7 |
| S-L14GATE | platform §6.1 L14 row `{ shot: 'H9', contexts: ['gate'], part: 'lead', play: 'full', then: { shot: 'H10', play: 'full' } }`; ladder 647 ("Lite: the chain full with Lite's cuts. Still and reopening: the end frame"); DS §5.2 H10 ("reopening shows the end frame") |
| S-GATE | ladder §2.3 "The gate closes" (H9 2400 ms full); ladder 177 "Every lesson ends with H9" |
| S-X | ladder 678, 693 ("Shots: H9") |
| S-H9MW | platform §6.1 module-wide H9 row (placement/done-before → `chips`, practice-again → `again`, reopened → `end`); ladder §2.3 line 133; DS §5.2 H9 "Other places" |
| S-ONCE | platform §6.1 module-wide play-once row (H4, H7 main, H10: `none` outside their place; reopened shows `end`; `H7.magnet` not caught); DS §5.1 R5 bullet |
| S-3D | platform §6.1 module-wide H2.combine3d row (short wherever the 3D card opens, full in `play-again`) |
| S-FREE | platform §6.1 free build row; DS §5.2 H5 ("free build swap") |
| S-R5 | DS §5.1 R5 bullet / ladder 177 (no lesson row names the place; R5 gives the answer) |
| S-MAG10 | `B-guided/steps-g4-g7.md` §5.2 magnet beat ("full in L5's worked and faded phases and on O2 in L10"); ladder L10 magnet bullet ("1400 ms full here") |
| S-MAG-BO0 | M-SRC, 2026-12-05: lead ruling 2026-11-30 (`final/BUILD-LOG.md`, "skip the magnet beat on bond order 0 species") on `final/SOURCES-2026-11-30.md` §Q36 (OS 8.4: He2, Be2 and Ne2 "do not exist"). Nothing plays in any tier. Changes `L7-faded-Be2-G5.2` (was S-MAG short) and adds `L5-indep-He2-G5.2`, `L14-Ne2-G5.2`, `L13-worked-C2-4plus-G5.2`. Typed from the ruling, not from `flow.ts` |
| S-G2FORM | `B-guided/steps-g1-g3.md` §4.7 rows for L7, L8 (filled in, draw-in) and "After MO-L9, a period 2 species with 4 or fewer valence electrons" (two-way form, "no H5 shot: both orders give these species the same fill") |
| PM-SHOTS | `final/PM-2026-11-27-shots.md` (a product decision where no source names the place; the decision's id is in that file) |

## Conflicts and the choice made (later ruling wins)

1. **H10 on L14.** RULINGS X-M2 (round 1) said H4, H7 and H10 never play in L14. Round 2 ruling X2-M7 (and DP-09) plays `H9.lead` then H10 at L14's gate. Took X2-M7: the gate entry is `H9.lead` full then H10 full. H10 as an item shot inside L14 is `null`.
2. **H7.magnet in L14.** X-M2 listed L14's shots without the magnet. X2-M8 / X2-M7 add `H7.magnet` short after every right G5.2. Took X2-M8: short.
3. **H6 part 1 on the faded N2⁺.** DS H6 v1 edit "in the faded N2⁺ the student's own drag replaces beat A" is superseded by X-M9. Took X-M9: `play: null` for every student removal in L12 and L14. No L12 faded or independent entry lists H6.leave as playing.
4. **H5 in L9 Lite.** The earlier board-gate "stacked short" path for H5 (and platform R2-M3's H5 part) is superseded by X-M3 and gate R3-M1. Took them: `H5.morph` in Lite is full with cuts lite.
5. **L14 gate film.** platform revision R3-M2's first form (gate `instead: 'H10'`) was revised in convergence to `H9.lead` then H10 (DP-09). Took the `then` chain.
6. **Part matching (no fixture impact).** platform §6.1 says "a field left out matches anything, `part` included", while revision R3-M2 says "a part is matched only by a rule that names it". Both lead to the same outcome the fixture checks: the play-once rule names H7's `main` part and `H7.magnet` keeps playing (entries `L14-N2-G5.2`, `MW-magnet-not-once-L13`).

## TBDs: settled 2026-11-27 (`final/PM-2026-11-27-shots.md`)

No entry carries `tbd`. The nine magnet entries that carried `waits` (Q36) lost it on 2026-12-05 (M-SRC): SOURCES-2026-11-30 §Q36 settled the look and lines, and the lead's ruling took bond order 0 species out (S-MAG-BO0). `plan/words/gen_shot_places.py` is retired (it stops with a message): it had drifted from this JSON before M-SRC, and rerunning it would undo the hand edits. Decision ids (S-n) are the PM file's.

- **S-1 Part names.** H1 `add` (F1-1), `cancel` (F1-2). H2 `bloom` (bonding: F1-4, a bonding F1-I item, same-sign F1-P reveals, F1-P3 (a), same-sign Waves combine, σ2p/π2p p-pair pictures), `node` (antibonding: F1-5, an antibonding F1-I item after Q2, flipped F1-P reveals, F1-P3 (c), opposite-sign Waves combine, σ*2p/π*2p pictures), `zero` (F1-P3 (b) and "they don't combine" pictures), `combine3d` (unchanged). H8 `rank` (G7.1), `length` (G7.2 a or d). H1, H2 and H8 have no `main` part. Added siblings so each part has an entry: `L1-indep-F1-I-node`, `L6-worked-F1-P1-flip-reveal`, `L6-faded-F1-P3c-reveal`, `MW-waves-H2-node`.
- **S-2 F1-P3 (b)** is part `H2.zero`, a row of the H2 registry entry with one 700 ms version (`foundations.md` §4.7 F1-P3 row owns its beats); Lite short, Still end.
- **S-3 Magnet placement (Q36 content waits).** Full in L5 worked and faded and on O2 in L10; short everywhere else (L5 independent, later lessons, spiral, L13, L14); Lite short; Still end.
- **S-4 Magnet in L10: full** (S-MAG10; the source existed in `steps-g4-g7.md` §5.2 and was missed). Needs one L10 rule, see S-5.
- **S-5 Wrong G5.2.** New context value `last-miss`; no new field. Entries `L5-indep-He2plus-G5.2-wrong` and `L14-N2-G5.2-wrong` use it.
- **S-6 O2's phase in L10: `faded`.** L10's rules match O2 by species, so the label changes no shot.
- **S-8 Short-form G2 (Li2, Li2⁺, Be2, Be2⁺, C2⁴⁺ from L9 on): nothing plays** (S-G2FORM). `L9-spiral-Li2-G2-shortform` is now `play: null`.
- **S-9 H-BOND on L13 member runs: short** (R5).
- **S-10 H-BOND to `H6.order`.** The G4.3 caller asks `H6` part `order` on any ion reached through G3c, in every lesson; `shotVersion` does no swap. The four L12 G4.3 entries now ask `H6.order` (expect unchanged); `L14-O2plus-G4.3-asked-HBOND` is removed (it duplicated `L14-O2plus-G4.3`); `L7-indep-Li2plus-G4.3` is the guard that an ion filled directly still gets H-BOND.
- **S-11 Reopened L14:** `H9.lead` end then H10 end, as typed (both end frames land in one frame).
- **S-12 `H5.swap`:** kept (DECISIONS Q52 default, taken 2026-11-26).
- **S-7 Still's cut set:** Still plays `end` and has no `cuts` field, `then` included. T-SHOT-VERSION and `mo-flow` compare play, part and version in Still and never read `cuts` there. `__mo.shot()` in Still may report any `cuts` value; the test ignores it.

## Places left out on purpose: settled

- **H-BOND on F2-4: no entry.** The stick is H3.forms' own (DS §5.2 H3 full cell: "one stick, hop, cheeks, 6 sparks, `bond`"); `board-and-sim.md` 811's "F2-4's stick on H2" names the stick's look, not a second shot (S-13).
- **H1's 500 ms independent sum: nothing plays.** H1 has no short; F1-I's sum is H2 short's B beat. DS §5.2 H1 Short cell should read "none (screens run once)" (S-14).
- **G2 filled in (L7, L8, period 1 before L9): nothing plays;** the draw-in is the film. Entries `L7-worked-Li2-G2-filled-in`, `L8-worked-B2-G2-filled-in` (S-15).
- **L6 independent `item('p-pair')`: H2 short** with the part the answer names, after every pick, right or wrong. Entries `L6-indep-p-pair-bloom`, `-node`, `-zero` (S-16).
