// The sky behind a module: three soft clouds of color that drift, and bubbles that rise through them
// (MD6 item 1, idle motion). Moved from the Lewis module's ui.ts in K2 (W3); the CSS is .mb-sky in kit.css.

/** The sky's markup. Each bubble: where it rises (x, % of the width), its size (px), how long one rise
 *  takes (s) and where in its loop it starts (s, negative). */
export const skyHtml = () =>
  `<div class="mb-sky" aria-hidden="true"><i class="mb-blob"></i><i class="mb-blob"></i><i class="mb-blob"></i>${[
    [7, 22, 19, 0],
    [18, 12, 24, -9],
    [31, 30, 17, -4],
    [46, 14, 22, -15],
    [63, 24, 20, -11],
    [78, 16, 26, -2],
    [90, 34, 18, -7],
  ]
    .map(([x, d, sec, wait]) => `<i class="mb-bub" style="--x:${x}%;--d:${d}px;--t:${sec}s;--w:${wait}s"></i>`)
    .join('')}</div>`
