# Architecture

How the parts fit, what each may import, and the contracts between them. `pnpm check:repo` enforces the import rules from `docs/ownership.json`. Change this doc and that file in the same change.

## The parts

```
src/app/                  routes (Expo Router): the home screen and one route per module    shell
src/shell/                native pieces of the home screen, and saved progress              shell
src/modules/registry.ts   the list of modules the home screen shows                         shell
src/modules/<id>/         one module, built with web tech                                   that module's team
src/kit/                  web pieces that more than one module uses (DOM, CSS, Three.js)    design
src/chem/                 the chemistry engine                                              chem
src/theme/                colors, radii, spacing, font names                                design
```

A route renders a module. A module calls the engine's functions and draws what they return. The engine imports nothing from modules, screens or drawing code.

## The stack

| Piece | Choice | Why |
|---|---|---|
| App framework | Expo SDK 58 (React Native 0.88, React 19.3) with Expo Router | The routes, the screens and the saved progress are written once for web, iOS and Android. On phones the shell is native UI (D-0002) |
| Modules with heavy graphics | Web tech (Three.js, HTML, CSS) inside an Expo DOM component | On the web the module renders in place. In the native apps Expo runs the same code in a web view, so a module is written once for all three platforms (D-0003) |
| Chemistry engine | Plain TypeScript in `src/chem/` | It imports nothing from React or the DOM, so it runs in tests in milliseconds and any module can use it (D-0004) |
| Animation in the shell | Reanimated 4 | Runs on the UI thread on phones |
| Design tokens | `src/theme/tokens.ts`, and the element ball colors in `src/theme/balls.ts` | One palette for the native shell and, as CSS variables, for web modules (D-0015). The ball colors moved out of the Lewis module in K1 so the shell's atoms read them from here (W-011, D-0039) |
| Tests | Vitest for the engine and the guide, Playwright for real-input browser checks | (D-0013) |

Only the web build and the iOS Simulator have been tried so far (W-003). D-0002 lists the stacks that were considered and turned down.

## What may import what

| Folder | May import from | Packages |
|---|---|---|
| `src/chem/` | itself | none |
| `src/theme/` | itself | none |
| `src/kit/` | itself, `src/theme/` | `three`, `expo-asset`, and the two font packages `font.ts` loads (`@fontsource-variable/nunito`, `@fontsource-variable/fredoka`) |
| `src/modules/<id>/` | itself, `src/chem/`, `src/theme/`, `src/kit/` | any |
| `src/modules/registry.ts` | `src/chem/`, `src/modules/mo/contract.ts` (no other MO file) | `expo-router` |
| `src/shell/` | itself, `src/theme/`, `src/chem/`, `src/modules/registry.ts`, `assets/` | any |
| `src/app/` | itself, `src/shell/`, `src/theme/`, `src/modules/`, `assets/` | any |
| `src/types/` | nothing in the repo | any |
| `scripts/` | itself | any |

- A module never imports another module or the shell, so a module team can change any file inside its folder without reading another team's code.
- The kit imports nothing from `src/modules/`, `src/chem/` or `src/shell/`: it takes data and callbacks. K1 moved the leaf files into it (`font.ts`, `face.ts`, `fx.ts`, `html.ts`, `howto.ts`, and the types of `coach.ts` and `terms.ts`). K2 moved the mount's closures as factories that take the module's elements and callbacks (`createPainter`, `createCue`, `makeTermFinder` and `createRich`, `createTermCard`, `celebrate`, `skyHtml`, `lewisFigure`) and the shared CSS to `kit.css`, which a module loads before its own sheet and names with the `kit` class on its root (`mb kit`). The K-MOTION files are still stubs (W-031, D-0038).
- The shell reads the list of modules from `src/modules/registry.ts` and imports no other file under `src/modules/`.
- Scripts import nothing from `src/`. Tests may import anything.
- By convention, a route imports only its module's top component, the types its props need, and the plain values in the module's `contract.ts` (a file with no imports of its own). The check enforces the folder (`src/modules/`), and a reviewer checks the rest.
- A new folder under `src/` fails the check until it has an owner and a row here.
- No import exception is on file in `docs/ownership.json`. The last one (the shell's atoms reading the Lewis module's ball colors, W-011) went away in K1, when the colors moved to `src/theme/balls.ts`.

## Contracts

A contract is what one team promises another. Changing one needs the lead and a decision record.

### A module (D-0001, D-0003)

- It lives in `src/modules/<id>/`, and its top component is `<Name>Module.tsx` with a default export.
- If it needs canvas, WebGL or CSS, the top component is a DOM component: `'use dom'` on the first line.
- Its props are plain data or async functions, and they do not change after the module opens. The `Props` interface at the top of `src/modules/lewis/LewisModule.tsx` is the pattern: the mode it opens in, what is already finished, a call for each newly finished item, a call to leave, and a call each time the phone should vibrate (a drop, a bond, a refused move, a finished step).
- A route file `src/app/<id>.tsx` renders it inside `ModuleFrame` and passes it the saved ids the frame read. A module with more than one tab may keep its routes in a folder: the MO module's four are in `src/app/mo/`, and each renders `MoScreen` from `src/app/mo/index.tsx` with a start tab.
- `src/shell/ModuleFrame.tsx` is the frame a module route renders: the title, the safe area, the saved lists and place, the way back and the haptics. Its props are fixed. The haptic kinds the shell plays are `Feel` in `src/shell/feel.ts` (`land`, `bond`, `refuse`, `done`, `tick`; `playFeel` plays them on a phone and nothing on the web), and a module's `contract.ts` declares the kinds it asks for.
- An entry in `src/modules/registry.ts` puts it on the home screen once its id is in `OPEN`. An entry may add `mark`, `finished`, `next` and `action`, pure functions of the card's saved ids that pick the card's picture, its count, the line under the meter and the button word. `src/modules/registry.ts` may import a module's `contract.ts` for them, and no other module file.
- A module can have more than one card and route. The Lewis module has three: `/lewis` (the guided molecules), `/shapes` (the shapes quiz) and `/exercises`. All three render `LewisScreen` in `src/app/lewis.tsx` with a start mode (D-0031).
- Anything only a phone can do (its motor, its storage) stays in the shell or the route and reaches the module through a prop.

### A part of the Lewis module (D-0031)

A part is a mode of the Lewis module with its own panel and its own rules for the board: the shapes quiz (`src/modules/lewis/shapes/`) and the exercises (`src/modules/lewis/exercise/`). `src/modules/lewis/parts.ts` is the contract. `ui.ts` asks the part for each region of the screen, for what the board draws, for where the next action is and for the key terms whose card may not open while an answer is open, and hands it the presses and key strokes it does not know. `store.ts` asks the part's `state.ts` what is on the board. A part keeps to its own folder and changes the state with `update()`. Changing `Part` needs the lead. A student can open a part only when it is listed in `OPEN_PARTS` (`parts.ts`) and its card is listed in `OPEN` (`src/modules/registry.ts`): a part that is built but still has review findings to fix stays out of both, its tab is not drawn, and its route opens the guided steps.

### Saved progress

Saved progress lives in `src/shell/progressStore.ts` (plain TypeScript over any storage) and the hooks over it in `src/shell/progress.ts` (D-0040). Each module's finished ids are a JSON list of strings saved on the device under `chem-review:progress:<id>`. A module that keeps a place (where the student was) saves one JSON value under `chem-review:place:<id>`; the shell does not know its shape and the module checks it. A change to a key or to the shape of what is saved loses students' progress, so it needs a decision record first.

- A list or place is `loading`, `read` or `unread` (the read failed), and only `read` is ready. Nothing is written until the saved value has been read: a write asked for earlier waits for the read, a write after a failed read reads again first, and if that read fails too nothing is written and the value stays in memory. Writes to one key land in the order they were made. A list only grows; a place is replaced.
- Two tabs share one storage. A list write reads the saved list again just before it writes and merges it (unless that write just read it), and on the web a tab merges in any list another tab saves (the `storage` event, `watchPage`). A place is not merged: the last one saved wins.
- What is still waiting is written when the page is hidden or left (`visibilitychange` to hidden, `pagehide`) or the phone app leaves the foreground (`AppState`), through `store.flush()`.
- `ModuleFrame` (`src/shell/ModuleFrame.tsx`) opens the module once its lists and place are read. After a failed read it reads once more, then opens the module anyway with what is in memory.
- `useProgressLists(lists)` reads several lists as one and files each id under the list whose prefix it starts with (the longest prefix wins; one list may have the empty prefix). The Lewis module's three cards each have a list (`lewis`, `shapes`, `exercises`): no prefix for a guided problem, `shape:` for a row of the shape table, `ex:` for an exercise. The MO module has one list, `mo`, and one place, `mo`.
- The home screen reads every card's list with `useProgressIds`. `useProgress(moduleId)` reads one list.

The Lewis module also keeps its own copy of the guided list in the browser's storage, under `chem-review:lewis:solved` (`src/modules/lewis/store.ts`). It is a second saved shape, so it stays until a record retires it (W-037). A new module keeps no storage of its own (D-0040).

### The engine (D-0004)

Pure functions over plain data. A `Structure` is never changed in place: every move returns a new one. Each rule has a test with the expected answer written from the textbook.

### Tokens (D-0015)

`src/theme/tokens.ts` exports the colors, radii, spacing and font names, and `cssVars()` hands the colors to web modules as CSS variables.

### The names the browser checks use (D-0013)

`scripts/check-browser.mjs` finds things by `data-key`, `data-act`, `data-tray` and the `.mb-*` class names. Those names are a contract between a module and platform: restyle freely and keep them.

`scripts/check-mo.mjs` finds the MO module by `data-key`, `data-act`, `data-cue`, `data-term`, `data-level`, `data-slot`, `data-region`, `data-host`, `data-lesson`, the `.mo-*` class names and the root's `fx-*` tier class, and reads `window.__mo` (`MoHandle` in `src/modules/mo/ui/mount.ts`, frozen at W4a). `data-cue` values follow the grammar in `src/modules/mo/contract.ts` (`CueName`). `data-level` holds a `LevelId` and `data-slot` an `OrbitalKey` from `src/chem/mo.ts` (plan `platform.md` §6.2).
