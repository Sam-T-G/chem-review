// The cards on the home screen, as the shell browser check reads them (`node scripts/check-browser.mjs <size> shell`).
// Scripts import nothing from src/, so this list is kept by hand, and tests/shell-cards.test.ts fails when it
// and the open cards in src/modules/registry.ts differ.
//
// Each row: the card's id and route, its title as a pattern, the page title its route sets, the word its meter
// counts, the tab its module opens on, and the test handle its module sets on window (`__mb` for Lewis, `__mo`
// for MO).

/** The cards a student can open now. */
export const CARDS = [
  { id: 'lewis', title: /Lewis structures and shapes/, route: '/lewis', mode: 'guided', word: 'molecules', page: 'Lewis structures and shapes', handle: '__mb' },
  { id: 'shapes', title: /^Shapes quiz/, route: '/shapes', mode: 'shapes', word: 'shapes', page: 'Shapes quiz', handle: '__mb' },
  { id: 'exercises', title: /^Exercises/, route: '/exercises', mode: 'exercise', word: 'molecules', page: 'Exercises', handle: '__mb' },
]

/** Cards that are built and not open yet. Opening one in the registry means moving its row up to CARDS. The
 *  shell check opens each of these by its address only. */
export const WAITING = [
  { id: 'mo', title: /^Molecular orbitals/, route: '/mo', mode: 'lessons', word: 'lessons', page: 'Molecular orbitals', handle: '__mo' },
]
