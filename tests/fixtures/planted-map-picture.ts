// Planted faults for the map picture leak tests in tests/mo-flow.test.ts (M-MAP, T-LEAK §9.14): each is an edit on a copy
// of the real list of objects the lesson's picture is rendered from (mapScene, src/modules/mo/art/map/scenes.json) that
// draws part of the lesson's first answer, run through `pictureLeaks`. `insert` adds objects; `set` changes every object
// of a kind; `label` adds an HTML level label over the picture. The first eleven are the code review's plants
// (w5-mmap-code.md L1), one at a time as it ran them. The pictures were SVG until D-0055, and each plant is the same fault
// as it was there (Sam's answers 2026-12-24, "Real 3D in the app", docs/mo-rethink/DIRECTION.md).
import type { SceneObject } from '../../src/modules/mo/art/map'

export interface PlantedPicture {
  kind: string
  source: string
  lesson: 'L1' | 'L2' | 'L3' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9' | 'L10' | 'L11' | 'L12' | 'L13'
  insert?: SceneObject[]
  /** Every object of the kind gets these fields; `onLevel` puts it at the height of the lesson's lowest level. */
  set?: { of: string; to?: Partial<SceneObject>; onLevel?: true }
  label?: string
  missed?: string
}

const e = (height: number, x = 0.4): SceneObject => ({ kind: 'electron', up: true, placed: true, x, y: 0.5, height })
const level = (x: number): SceneObject => ({ kind: 'level', x, y: 0.8, w: 0.2, height: 0.5 })
const text = (t: string, x = 0.4): SceneObject => ({ kind: 'text', text: t, x, y: 0.6, height: 2 })

export const PLANTED: readonly PlantedPicture[] = [
  // L3: H2's two electrons drawn on the bars instead of the bank
  { kind: 'L3 electrons on the bars', source: 'reviews/w5-mmap-code.md L1 (caught in round 1)', lesson: 'L3', set: { of: 'electron', onLevel: true } },
  // L8: the held electron dropped onto the π pair
  { kind: 'L8 electron on the π pair', source: 'reviews/w5-mmap-code.md L1 (caught in round 1)', lesson: 'L8', set: { of: 'electron', onLevel: true } },
  // L1: the sum row F1-1 asks for
  { kind: 'L1 a third sum wave', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L1', insert: [{ kind: 'wave', phase: 0, x: 0.45, y: 0.9, height: 0.4 }] },
  // L5: H2+'s electron on the 1s diagram
  { kind: 'L5 an H2+ electron on the diagram', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L5', insert: [e(1.65)] },
  // L6: MO bars under the p lobes
  { kind: 'L6 MO bars under the lobes', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L6', insert: [level(0.3), level(0.6)] },
  // L7: σ2s filled on Li2's diagram
  { kind: 'L7 σ2s filled', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L7', insert: [e(1, 0.43), e(1, 0.47)] },
  // L12: an electron lifted off the π* pair (the answer to G3c)
  { kind: 'L12 the lifted ghost arrow', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L12', insert: [e(3.4, 0.3)] },
  // L13: a bond order in a masked well
  { kind: 'L13 "2.5" in a bond-order well', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L13', set: { of: 'text', to: { text: '2.5' } } },
  // L11: a configuration term with no σ in it
  { kind: 'L11 a configuration text without σ', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L11', insert: [text('(2s)^2')] },
  // L2: the 1s labels F2-1 asks the student to place, in the render and as the HTML labels L0 and L3 may carry
  { kind: 'L2 "1s" labels', source: 'reviews/w5-mmap-code.md L1 (missed in round 1)', lesson: 'L2', insert: [text('1s', 0.3), text('1s', 0.6)] },
  { kind: 'L2 "1s" listed as an HTML label', source: 'the labels Sam allowed on L0 and L3 only (2026-12-24)', lesson: 'L2', insert: [{ ...text('1s', 0.3), html: true }] },
  { kind: 'L2 "1s" as an HTML label', source: 'the labels Sam allowed on L0 and L3 only (2026-12-24)', lesson: 'L2', label: '1s' },
  // L10: an MO bar with a ringed (unpaired) electron beside the closed card
  { kind: 'L10 a ring and a bar beside the card', source: 'reviews/w5-mmap-code.md L1 (missed in round 1 and still in round 2, line 138)', lesson: 'L10', insert: [level(0.8), { kind: 'ring', x: 0.8, y: 0.75, r: 0.02, height: 0.7 }] },
  { kind: 'L10 the ring alone', source: 'w5-mmap-code.md round 2: a ring beside the card passed', lesson: 'L10', insert: [{ kind: 'ring', x: 0.8, y: 0.75, r: 0.02, height: 0.7 }] },
  // L9: one of the three G2 boards marked as picked
  { kind: 'L9 a picked mark', source: 'reviews/w5-mmap-code.md L1 fix list ("L9: no picked mark")', lesson: 'L9', insert: [{ kind: 'pick', x: 0.75, y: 0.5, w: 0.25, h: 0.7 }] },
]
