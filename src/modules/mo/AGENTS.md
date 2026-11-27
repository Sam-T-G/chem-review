# src/modules/mo/: the molecular orbital module (team mo)

A student builds the MO energy diagram of a two-atom molecule or ion one skill at a time: combine the atoms'
orbitals, fill them, then read the bond order and the unpaired electrons (D-0037). The module is being built
(W-030). Its card is not in `OPEN` in `src/modules/registry.ts`, so students cannot reach it from home.

## Files
- `MoModule.tsx`: the top component, a DOM component (`'use dom'`). Its props are the contract with the route.
  Renders an empty root until W4a mounts the module.
- `contract.ts`: the tab names, the lessons and their titles (`MO_LESSONS`), the saved list and place ids, the
  saved id prefixes and the haptic kinds. No imports, so a route and `src/modules/registry.ts` may read it.
  Frozen at W0; a change goes through the lead.
- `diagram/layout.ts`: the engine's diagram and the screen frame in, the diagram's coordinates out: the row pitch
  rule, the columns, rows, bars, labels, axis, correlation lines, zones, order box and the G2 pictures. Pure.
- `diagram/svg.ts`: the still SVG of the diagram (and of a G2 picture) from those coordinates, one `data-row` group
  per row; nothing in it moves (D-0044). Pure.

## Read first
- `docs/learning/mo-steps.md`: the lessons and the steps, as they land.
- `docs/learning/wrong-answers.md` and `docs/design/look-and-motion.md`.
- `src/modules/AGENTS.md`: the rules every module follows.
- `src/kit/AGENTS.md`: the shared pieces this module builds on.

## Rules
- MO1 Every sentence a student reads sits in `words.ts` (and `practice/words.ts`) as pure functions, with a test
  that scans the wording. (MD5)
- MO2 Chemistry is decided in `src/chem/mo.ts` and `src/chem/mo-assess.ts`: whether a fill breaks a rule, the
  bond order, the unpaired count, the configuration. The module decides when a move is allowed and what to say.
  It names the idea the engine returns and detects none itself. (MD4)
- MO3 The module keeps no storage of its own: no `localStorage`, no `AsyncStorage`. It gets the saved ids and
  the place in its props and reports through `onSolved` and `onPlace`.
- MO4 Every rule in the module's CSS starts with `.mo`, every class is `mo-*` and every keyframe `mo-*`. The root
  is `class="mo kit"` and never `mb`, because the Lewis rules on `.mb` would restyle every SVG inside it.
- MO5 The `data-*` names and the `window.__mo` handle are a contract with the browser checks. Restyle freely and
  keep them. [D-0013]
- MO6 A key-term card never works the species on screen. Its example is another molecule. [D-0028]
- MO7 While a prediction is open, the readouts that carry its answer are left out of the DOM, not hidden by CSS,
  and nothing that moves on its own gives the answer away.
- MO8 Every duration, curve and distance comes from the `motion` tokens or the module's timing file. [D-0038]
- MO9 MO builds on three provisional records: D-0017 (the three-part card), D-0026 (glow, hand, check strip) and
  D-0028 (term cards). D-0038 records the go-ahead: the lead took that default on 2026-11-26 under Sam's
  delegation, and Sam may still change it. A change to any of the three goes to Sam first (R8).

## Check your work
- The team check that `pnpm who src/modules/mo` prints (the MO vitest files by name; each new MO test file adds
  its name there), then `pnpm verify`.

## Update when you change this
- A new file here: the list above, and an owners row in `docs/ownership.json` when its reviewers differ.
- A new subfolder with rules of its own: its `AGENTS.md`, its `CLAUDE.md` and a scope in `docs/ownership.json`.
- What a route passes the module: `contract.ts` and `docs/architecture.md`, with the lead.
- The steps or the words: `docs/learning/mo-steps.md`, with learning as reviewer.
