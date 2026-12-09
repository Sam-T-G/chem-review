# src/modules/mo/practice/: the Practice tab (team mo, package M-PRACTICE, W5)

Exercise sheets, series sheets and the quiz for the MO module, drawn only from finished lessons (plan
`C-practice/practice.md`; tab and holds `C-practice/terms-and-nav.md` §3 and §9.4).

## Files
- `pool.ts`: the 45 species in their tiers, the six exercise sets and their lessons, the parts a sheet asks, the
  series sheets, the 17 quiz rows and the ions each may draw, contrast pairs, saved ids, the seeded source. Pure.
- `items.ts`: one `Ask` per question part (QT0 to QT15), its choices, right answer and answer try; `judge` through the
  engine's checks. Pure.
- `cards.ts`: the card a wrong answer gets on each try: the catalog's (`coach.ts`) on the matching guided face, or
  practice's own for QT1, QT3, QT6, QT14, QT15 and the cross-element pick. Pure.
- `words.ts`: every practice sentence (MO1): words-draft Part C row for row, the reworded rows, practice's own rows.
- `sheet.ts`, `series.ts`, `deck.ts`: the exercise sheet, the series sheet and the quiz as state -> state, drivable
  from a store-level test (P-PLAY).
- `status.ts`: the open parts terms.ts reads for a practice screen (registered per state).
- `picture.ts`: still diagrams and orbital-pair pictures.
- `right.ts`: the right-answer moment through M-RIGHT's shared helper (`../foundations/right.ts` popRight and readPause).
- `part.ts`: `practicePart` (the tab, the picker, the sheet; writes the sheet into the store for M-DIAG's board).
- `quiz.ts`: the series cards, the quiz and the series sheets on screen.

## Read first
- `../AGENTS.md` (the module's rules), `docs/learning/exercises.md`, `docs/learning/shapes-quiz.md`, `docs/learning/wrong-answers.md`.

## Rules
- PR1 Every answer comes from the engine and is checked against `tests/mo-pool.ts` (its M-PRACTICE section).
- PR2 Nothing asks what an unfinished lesson teaches (`pool.ts` holds; `mo-items`, `mo-deck`).
- PR3 No card or line for one part states the answer of a part still open (M-0010; `mo-exercise`'s sweep, and the
  sheet's screens in every `mo-termcards` sweep).
- PR4 The practice part answers presses with `data-px` only, never another part's `data-act`.
- PR5 Durations from `timing.ts` (`practice*`) and the tokens; CSS in `mo.css`'s M-PRACTICE section.

## Check your work
- `pnpm exec vitest run mo-items mo-exercise mo-deck mo-words mo-termcards`, then
  `node scripts/lib/browser.mjs --locked node scripts/check-mo.mjs practice`.

## Update when you change this
- A new file: the list above and `../AGENTS.md`. New words: `words.ts` (learning reviews `PRACTICE_OWN`).
