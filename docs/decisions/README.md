# Decisions

One file per decision: what was chosen, who chose it, and why. Read the index to learn why the repo is the way it is. Write a record when you choose between options that another team has to follow, and whenever Sam says something that sets direction.

## Statuses

| Status | It means |
|---|---|
| `proposed` | Written down and not built. Waiting for the person or role that decides this kind of thing |
| `provisional` | Built on an agent's reading. Sam has not confirmed it. Ask him before building further on it |
| `accepted` | Decided by the person or role that `docs/org.md` names for this kind of decision |
| `superseded` | Replaced. Its "Superseded by" line names the new record |
| `rejected` | Considered and turned down. Kept so nobody proposes it again without new facts |

## Write one

1. Copy [template.md](template.md) to the next number, as `NNNN-short-name.md`.
2. When the decision is Sam's, quote him word for word in a quote block and mark any words you cut with `[...]`. Put under "Decision" only what his words say. What an agent decided or added is named as the agent's, under "Decided by" or "Consequences".
3. Under "Teams", list the teams the decision binds. `pnpm who <path>` shows it to anyone working in those teams' folders.
4. Run `pnpm docs:index` to rewrite the table below.

An accepted record is never rewritten. Only its "Status" and "Superseded by" lines may change, and `pnpm check:repo` enforces that. To change the decision, write a new record and set the old one to `superseded`.

## Index

<!-- index:start -->
| ID | Decision | Status | Decided by | Teams |
|---|---|---|---|---|
| [D-0001](0001-parent-app-with-modules.md) | The app gets its own repo, as the home for an entire parent app | accepted | Sam | lead, shell |
| [D-0002](0002-one-expo-codebase.md) | One Expo codebase for web, iOS and Android | accepted | Lead (the build session), with the stack handed over by Sam | lead, shell, platform |
| [D-0003](0003-web-tech-modules-in-dom-components.md) | A module with heavy graphics is web tech inside an Expo DOM component | accepted | Lead (the build session) | lead, lewis, shell |
| [D-0004](0004-plain-engine-tested-from-the-textbook.md) | The chemistry engine is plain TypeScript, and every rule is tested against the textbook | accepted | Lead (the build session) | chem |
| [D-0005](0005-formal-charge-and-expanded-octets.md) | Formal charge decides between drawings, and period 3 atoms may hold more than 8 | accepted | Sam | chem, learning |
| [D-0006](0006-guide-students-through-the-steps.md) | The app guides a student through the method step by step and shows what each action changes | accepted | Sam | learning, lewis |
| [D-0007](0007-five-steps-twenty-molecules.md) | Five steps, twenty guided molecules, a free build mode, and bonding by dragging one atom onto another | provisional | Lead (the build session), reading D-0006 | learning, lewis |
| [D-0008](0008-no-angle-read-from-the-model.md) | The app never prints an angle read from the 3D model | accepted | Lead (the build session) | chem, lewis |
| [D-0009](0009-cozy-palette-from-the-physics-sims.md) | The look carries over the cozy elements and color palettes of the physics sims, with a more refined UI | accepted | Sam | design |
| [D-0010](0010-the-app-looks-alive.md) | The first design is redone with idle animations, interactive elements and more visual appeal | accepted | Sam | design, lewis, shell |
| [D-0011](0011-faces-with-solid-eyes.md) | The atoms' faces lose their googly eyes and follow a Fall Guys look | accepted | Sam | design, lewis, shell |
| [D-0012](0012-wrong-answers-name-the-idea.md) | When a student gets something wrong, the app explains the wrong assumption and guides them to the right intuition | accepted | Sam | learning, lewis |
| [D-0013](0013-real-input-checks.md) | A UI change is checked with real pointer, touch and key events at two screen sizes | accepted | Lead (the build session), following a standing rule of Sam's | platform, lewis, shell |
| [D-0014](0014-public-repo-push-with-go-ahead.md) | The code is public on GitHub | accepted | Sam | lead, platform |
| [D-0015](0015-one-set-of-design-tokens.md) | One set of design tokens for the native shell and the web modules | accepted | Lead (the build session) | design, lewis, shell |
| [D-0016](0016-teams-scopes-and-doc-channels.md) | Teams own folders, each folder carries its own rules, and each kind of knowledge has one home | accepted | Sam | lead, chem, lewis, shell, design, learning, platform |
| [D-0017](0017-three-part-card-answer-last.md) | A wrong answer gets a card in three parts, and the right answer comes last | provisional | The build session, reading D-0012 | learning, lewis |
| [D-0018](0018-explain-how-a-total-is-built.md) | A wrong electron count is answered with how the count is worked out, before any number | accepted | Sam | learning, lewis |
| [D-0019](0019-text-changes-one-way-without-blinking.md) | Text on screen arrives and leaves in one consistent way, without blinking | accepted | Sam | design, lewis |
| [D-0020](0020-live-demo-on-github-pages.md) | The work is committed, pushed, and published at a live GitHub link | accepted | Sam | lead, platform |
| [D-0021](0021-polarity-and-orbitals-as-two-more-steps.md) | Polarity and bonding are two more steps on each guided molecule, worked the way Sam's course slides work them | provisional | Lead (the build session), reading Sam's request below | learning, lewis, chem |
| [D-0022](0022-students-draw-the-dipole.md) | In the polar segment a student draws a line and is assessed on where the dipole points | accepted | Sam | learning, lewis |
| [D-0023](0023-dipole-arrows-drawn-on-the-board.md) | A student drags each bond's dipole arrow from one atom to the other, then drags the net dipole out of the middle atom | provisional | The build session, reading D-0022 | learning, lewis, chem |
| [D-0024](0024-prompts-are-noticeable-and-checks-stay-on-screen.md) | A question is made noticeable, the app shows how to act on the board, and the checks stay on screen | accepted | Sam | learning, design, lewis |
| [D-0025](0025-one-move-controls-and-a-guided-dipole-drawing.md) | Atoms and bonds are added and removed in one move, the dipole drawing is guided, and the board can be cleared in 3D | accepted | Sam | learning, design, lewis |
| [D-0026](0026-glow-hand-check-strip-and-aim-points.md) | A glow and a pointing hand show the next action, a strip of checks stays over the board, bonds are cut with a swipe, and the net dipole is aimed at dots | provisional | The build session, reading D-0024 and D-0025 | learning, design, lewis |
| [D-0027](0027-key-terms-open-a-card.md) | Key terms are highlighted, and a student can open each one to learn what it means, with examples | accepted | Sam | learning, design, lewis, chem |
| [D-0028](0028-term-cards-with-an-example-on-another-molecule.md) | A highlighted word opens a card with a meaning, an example worked on another molecule, a picture and one thing to keep in mind | provisional | The build session, reading D-0027 | learning, design, lewis, chem |
| [D-0029](0029-free-build-shows-electronegativity-and-dipoles.md) | Free build shows electronegativity, each bond's ΔEN and the dipoles, with nothing asked | accepted | Sam | lewis, learning, design |
| [D-0030](0030-geometry-quiz-exercises-two-geometries-two-atom-models.md) | A geometry quiz, less guided exercises from a wider pool, electron and molecular geometry told apart, and 3D models for molecules with no center atom | accepted | Sam | lewis, chem, learning, design, shell, platform |
| [D-0031](0031-parts-of-the-lewis-module-three-routes-three-saved-lists.md) | The quiz and the exercises are parts of the Lewis module, each with its own route, home-screen card and saved list | provisional | Lead (the session that ran the parallel build), on Sam's ask in D-0030 | lead, lewis, shell, platform |
| [D-0032](0032-exercise-pool-two-atoms-and-short-centers.md) | The exercise pool holds 43 molecules in six sets, every problem names its electron geometry, and a middle atom the electron count leaves short is finished short | provisional | the chem build session (package CHEM), reading Sam's ask of 2026-11-17 (D-0030, quoted below). Sam has not confirmed it. | chem, learning, lewis |
| [D-0033](0033-electron-and-molecular-geometry-in-the-guided-steps.md) | Step 5 asks for the electron geometry, then the molecular geometry, and every sentence uses those two names | provisional | The build session (package FLOW), reading D-0030 | lewis, learning |
| [D-0034](0034-shapes-quiz-series-then-quiz-until-known.md) | The shapes quiz shows the 13 rows one at a time, then asks four kinds of question until each row is right on the first try twice in a row | provisional | The QUIZ build session (2026-11-17), reading Sam's ask of the same day. The lead's record of that ask is D-0030. | lewis, learning, design |
| [D-0035](0035-exercises-one-sheet-per-molecule.md) | An exercise is the worksheet's row for one molecule, answered part by part with no steps and no hints | provisional | The build session for package EXERCISE, reading Sam's request of 2026-11-17 below (D-0030) | lewis, learning, design |
| [D-0036](0036-board-shows-either-geometry-and-two-atom-models.md) | The lifted model has a switch between the electron geometry and the molecular geometry, and a molecule of two atoms lifts as a level pair | provisional | the build session for package BOARD (team lewis), on Sam's asks of 2026-11-17 (D-0030) | lewis, design, learning |
| [D-0037](0037-sam-asks-for-the-mo-module.md) | Sam asks for the MO module, built as small skills one after another | accepted | Sam | lead, mo, chem, learning, design, shell, platform |
| [D-0038](0038-shared-web-kit-in-src-kit.md) | A shared web kit in src/kit/, owned by design, with the motion kit, the motion tokens and three motion tiers | proposed | Lead, taking the Q1 default under Sam's 2026-11-26 delegation ("make your best judgement on the open questions and begin"); Sam may still change it. | lead, design, lewis, mo |
| [D-0039](0039-ball-colors-in-the-theme.md) | The atoms' ball colors move to src/theme/balls.ts, with colors for He, Li and Ne and six phase colors | superseded | Lead for the move; Sam for the new hues (rule T3, the design spec's D11) | design, lewis, shell, mo |
| [D-0040](0040-saved-progress-reads-before-it-writes.md) | Saved progress reads before it writes, lists are split by prefix, and a module may save one place | accepted | Lead (team shell) | shell, lewis, mo |
| [D-0041](0041-mo-conventions.md) | MO conventions: where the diagram switches, which diagram ions use, valence only, the bond order formula, and how configurations and bond orders are written | proposed | Sam (a chemistry convention where courses differ, `docs/org.md`) | chem, learning, mo |
| [D-0042](0042-mo-engine-keeps-its-own-atom-table.md) | The MO engine keeps its own table of atoms H to Ne, and the app's element list stays closed | accepted | Lead with chem | chem, mo |
| [D-0043](0043-mo-is-its-own-module.md) | MO is its own module, with four routes in src/app/mo/, one saved list and one id grammar | proposed | Lead; card and names proposed by plan cluster C, waiting for Sam. | lead, mo, shell, platform |
| [D-0044](0044-energy-diagram-is-a-still-svg.md) | The energy diagram is a still SVG between HTML layers, and the 3D orbital shapes are a separate scene | proposed | Lead with design | mo, design |
| [D-0045](0045-mo-lesson-ladder.md) | The MO lesson ladder and the order of the steps | proposed | learning proposes, Sam confirms | learning, mo |
| [D-0046](0046-mo-guided-screens-and-wrong-ideas.md) | The MO guided screens and the wrong ideas they answer | proposed | learning proposes, Sam confirms | learning, design, mo |
| [D-0047](0047-mo-practice-and-terms.md) | MO practice, key terms and the lesson map | proposed | learning proposes, Sam confirms | learning, mo |
| [D-0048](0048-he-li-ne-and-phase-colors.md) | He, Li and Ne get their own ball colors, and the two signs of a wave or lobe are plum (+) and amber (−) | accepted | Lead, under Sam's delegation of 2026-11-30 (quoted below). Sam handed over the choice; the lead picked candidate 3. | design, mo, lewis, shell |
| [D-0049](0049-mo-narrow-head-pair-view.md) | In an MO phone head under 330 px wide, the pair view keeps the size set at the Next into G5 | accepted | Lead (the MO build's coordinator), ruling on the conflict M-SRC's fix round 2 reported | mo, design |
| [D-0050](0050-a-why-line-never-leaves-the-view.md) | After a right answer on a phone, the why-line stays in view and what leads on is pinned or pointed to | provisional | Lead, reading the M-RIGHT design gate round 2 (plan `reviews/w5-mright-design-r2.md`, option c). Sam has not confirmed it. | mo, design |
| [D-0051](0051-g3-bank-glows-while-it-holds-electrons.md) | During G3 the bank glows as the step's cue while it still holds electrons | provisional | Lead, at DEMO-FIX 3 (BUILD-LOG 2026-11-29 "DEMO-FIX (6845d04)"), reading the learning-apps rule that every prompt has a glow. Sam has not confirmed it. Written down on 2026-12-09 (W6-L42). | mo |
| [D-0052](0052-mo-redesign-packages-meet-at-regions-and-root-attributes.md) | The MO redesign's packages R2, R3 and R4 meet at the region boxes and at two root attributes | provisional | Lead (cloud session), reading `docs/mo-rethink/DIRECTION.md` §6. Sam has not confirmed it; it is an agent's reading of how to split his approved direction. | mo, design |
| [D-0053](0053-board-pieces-look-like-the-lewis-board.md) | The MO board's atoms, orbital boxes and electron arrows get depth that matches the Lewis board | superseded | Sam. The split into kit, map and lesson packages and the contract between them are the lead's (cloud session). | design, mo, lewis |
| [D-0054](0054-mo-pictures-are-real-3d-renders.md) | The MO pictures are redesigned from the ground up as real 3D, rendered ahead of time as images | accepted | Sam. The order of work and the four concepts are the lead's (cloud session). | design, mo |
| [D-0055](0055-real-3d-goes-into-the-map-and-the-mo-lesson-screens.md) | The real 3D look is built into the MO map and the MO lesson screens together | accepted | Sam. The package split and the list of what each picture is rendered from are the lead's (cloud session). | design, mo, platform |
<!-- index:end -->
