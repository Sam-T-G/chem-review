// Paper pieces thrown when a step is finished, and the bounce of the button that leads on. Moved from the
// Lewis module's ui.ts in K2 (W3). The module decides when (and not at all under reduced motion); these
// take the effects layer, the element whose box the layer covers, and the points to throw from.

/** Throw `n` paper pieces up from a point on the page into `layer`. `origin` is the element the layer
 *  covers (its box is where the layer's coordinates start). */
export function confetti(layer: HTMLElement, origin: HTMLElement, x: number, y: number, n: number, spread: number): void {
  const box = origin.getBoundingClientRect()
  const colors = ['var(--butter)', 'var(--straw)', 'var(--grape)', 'var(--mint-deep)', 'var(--sky-blue)', 'var(--butter-deep)']
  for (let i = 0; i < n; i++) {
    const piece = document.createElement('i')
    const dx = (Math.random() - 0.5) * 2 * spread
    const up = -(60 + Math.random() * spread * 0.9)
    piece.style.cssText = `left:${x - box.left}px;top:${y - box.top}px;background:${colors[i % colors.length]};--dx:${dx.toFixed(0)}px;--up:${up.toFixed(0)}px;--down:${(up + 150 + Math.random() * 130).toFixed(0)}px;--rot:${((Math.random() - 0.5) * 900).toFixed(0)}deg;animation-delay:${(Math.random() * 90).toFixed(0)}ms`
    piece.addEventListener('animationend', () => piece.remove(), { once: true })
    layer.appendChild(piece)
  }
}

/** A step was just finished: paper flies from the button that leads on, and the button bounces. `last`
 *  is the end of a whole problem: more paper, and more again from the middle of `stage`. */
export function celebrate(o: { layer: HTMLElement; origin: HTMLElement; button: HTMLElement | null; stage: HTMLElement; last: boolean }): void {
  const { layer, origin, button, stage, last } = o
  if (button) {
    const r = button.getBoundingClientRect()
    confetti(layer, origin, r.left + r.width / 2, r.top + 8, last ? 34 : 14, last ? 240 : 130)
    button.animate([{ scale: '1 1' }, { scale: '1.06 0.9', offset: 0.3 }, { scale: '0.97 1.08', offset: 0.6 }, { scale: '1 1' }], { duration: 520, easing: 'ease-out' })
  }
  if (last) {
    const s = stage.getBoundingClientRect()
    confetti(layer, origin, s.left + s.width / 2, s.top + s.height * 0.45, 40, Math.min(360, s.width * 0.45))
  }
}
