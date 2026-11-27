# D-0040: Saved progress reads before it writes, lists are split by prefix, and a module may save one place

- Status: accepted
- Date: 2026-11-26
- Decided by: Lead (team shell)
- Teams: shell, lewis, mo

## Context
The MO plan's `D-platform/platform.md` §11 (on Sam's machine) gives this record to the lead, accepted on writing; the plan's wave W1 package P-PROG wrote it. Sam's delegation for the MO build is in D-0037.

`src/shell/progress.ts` published an empty list after a failed read, and the next record then wrote over everything saved before (M-0022). Text in storage that was not valid JSON took the same path. A write made before the first read landed could cut the stored list short, and two quick writes had no order between them. The MO module needs one list (`mo`) and a saved place (where the student was, per tab). The plan's `D-platform/platform.md` §3 has the cases.

## Decision
- Saved progress is a store in `src/shell/progressStore.ts`, plain TypeScript over any storage with `getItem` and `setItem`, and hooks in `src/shell/progress.ts` over one store on AsyncStorage.
- Each list and each place is `loading`, `read` or `unread` (the read failed). Only `read` is ready.
- Nothing is written until the saved value has been read. A write asked for before the read lands waits for it. A write after a failed read reads again first; if that read fails too, nothing is written and the value stays in memory until a later read works. A list only grows: memory is merged with what was read, and the merged list is written. A place is replaced: the last value saved wins.
- Writes to one key run one after another, so they land in the order they were made. A write that fails is tried again on the next one.
- Text that does not parse reads as an empty list, or as no place, and counts as `read`: nothing in it can be recovered, and a backup key would change the saved shape. A list's entries that are not strings are dropped, as before.
- `useProgressLists(lists)` reads several lists as one and files each id under the list whose prefix it starts with. The longest prefix wins, so one list may have the empty prefix.
- A module may save one place: one JSON value at `chem-review:place:<id>`. The shell does not know its shape; the module checks it. The MO module saves its place at `chem-review:place:mo`. The Lewis module has none.
- `ModuleFrame` opens a module once its lists and place are read. After a failed read it reads once more, then opens the module anyway with what is in memory.
- A new module keeps no storage of its own: it gets its saved ids and place through `ModuleFrame` and reports through its props.
- The key `chem-review:progress:<id>` and the saved shape of every existing list stay as they are (`src/shell/AGENTS.md`, S4). `useProgress(moduleId)` keeps its signature.

## Consequences
- A failed read no longer wipes a saved list. While storage cannot be read, a student's new progress lives in memory only and is lost if the app closes before a read works. That is the price of never writing a list that was not merged with the saved one.
- A Lewis route opens after a failed read once the second read fails, with the ids in memory (before, it opened at once with an empty list). `scripts/check-browser.mjs` (shell) checks both halves: the board opens, nothing is written over the saved list, and once reads work again the list keeps the old ids and adds the new ones.
- The Lewis module's own key `chem-review:lewis:solved` stays (W-037).
- Changing either key or the saved shape needs a new record that supersedes this one.
