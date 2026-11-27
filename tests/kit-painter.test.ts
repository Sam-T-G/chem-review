// The pure parts of the kit painter's leaving copy (src/kit/painter.ts, K2): the box a copy is drawn at,
// taken from the original's layout size so a piece caught while growing into place leaves at its full
// size, and the stand-ins that keep a copy's place among its siblings for :first-child and like rules.
import { describe, expect, it } from 'vitest'

import { layoutBox, siblingSlots } from '../src/kit/painter'

const never = (): readonly [number, number] => {
  throw new Error('the origin is read only for a scaled element')
}

describe('layoutBox', () => {
  it('keeps the seen box when nothing scales the element', () => {
    expect(layoutBox({ left: 10.25, top: 20.5, width: 372.6, height: 40.2 }, 373, 40, never)).toEqual({ left: 10.25, top: 20.5, width: 372.6, height: 40.2 })
  })

  it('takes the layout size of a piece caught while growing in, and moves its corner back about the origin', () => {
    // a checklist line 373 x 40 at scale 0.4 0.45 about 18% 50%, as the free build caught it (seen 149.2 x 18)
    const ox = 0.18 * 373
    const oy = 20
    const left = 100
    const top = 200
    const rect = { left: left + ox * (1 - 0.4), top: top + oy * (1 - 0.45), width: 373 * 0.4, height: 40 * 0.45 }
    const box = layoutBox(rect, 373, 40, () => [ox, oy])
    expect(box.width).toBe(373)
    expect(box.height).toBe(40)
    expect(box.left).toBeCloseTo(left, 9)
    expect(box.top).toBeCloseTo(top, 9)
  })

  it('keeps the seen box of an element with no layout box (display: contents, or not rendered)', () => {
    expect(layoutBox({ left: 1, top: 2, width: 30, height: 4 }, 0, 0, never)).toEqual({ left: 1, top: 2, width: 30, height: 4 })
  })
})

describe('siblingSlots', () => {
  it('puts the copy where the original was among its siblings', () => {
    expect(siblingSlots(['a', 'b', 'c'], 'a')).toEqual([null, 'b', 'c'])
    expect(siblingSlots(['a', 'b', 'c'], 'c')).toEqual(['a', 'b', null])
  })

  it('gives the copy alone when the original is not among the siblings', () => {
    expect(siblingSlots(['a', 'b'], 'z')).toEqual([null])
  })
})
