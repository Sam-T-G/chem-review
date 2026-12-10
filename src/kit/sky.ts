// The sky behind a module: three soft clouds of color that drift, and bubbles that rise through them
// (MD6 item 1, idle motion). Moved from the Lewis module's ui.ts in K2 (W3); the CSS is .mb-sky in kit.css.
// MO rethink R1 added `page`, for a module whose root has no background of its own (plan/rethink/DIRECTION.md §3.1).

/** Each bubble: where it rises (x, % of the width), its size (px), how long one rise takes (s) and where in its
 *  loop it starts (s, negative). */
export const SKY_BUBBLES: readonly (readonly [x: number, d: number, sec: number, wait: number])[] = [
  [7, 22, 19, 0],
  [18, 12, 24, -9],
  [31, 30, 17, -4],
  [46, 14, 22, -15],
  [63, 24, 20, -11],
  [78, 16, 26, -2],
  [90, 34, 18, -7],
]

/** The sky's markup, as the first child of the module's root. With `page`, the sky also paints the page
 *  background (the Lewis gradient, `.mb-sky.is-page`); Lewis paints it on its root and leaves `page` off.
 *  The clouds and bubbles stand still in Still (`fx-still`) and are off under reduced motion (kit.css). */
export const skyHtml = (o: { page?: boolean } = {}) =>
  `<div class="mb-sky${o.page ? ' is-page' : ''}" aria-hidden="true"><i class="mb-blob"></i><i class="mb-blob"></i><i class="mb-blob"></i>${SKY_BUBBLES.map(
    ([x, d, sec, wait]) => `<i class="mb-bub" style="--x:${x}%;--d:${d}px;--t:${sec}s;--w:${wait}s"></i>`,
  ).join('')}</div>`
