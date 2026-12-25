import { describe, expect, it } from 'vitest'

import { dockTight } from '../src/modules/mo/diagram/dock'

// The desktop dock's buttons give up their words where the row is too narrow for them (fix23). Widths are the dock's:
// the board less 16 px at each side, read at 1360x840 (893), 1024x768 (622) and 900x700 (498).
describe('dockTight: how the desktop dock fits its width', () => {
  it('every button keeps its words where the row holds them', () => {
    expect(dockTight(893, false)).toBe(0)
    expect(dockTight(893, true)).toBe(0)
    expect(dockTight(622, false)).toBe(0)
  })
  it('with the what-if switch, a 1024 px window draws the switch, Undo and Clear as icons', () => {
    expect(dockTight(622, true)).toBe(1)
  })
  it('a 900 px window draws every button as an icon', () => {
    expect(dockTight(498, false)).toBe(2)
    expect(dockTight(498, true)).toBe(2)
  })
  it('a dock with no width yet keeps the words', () => expect(dockTight(0, true)).toBe(0))
})
