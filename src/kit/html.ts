// Small HTML helpers every panel uses: escaping, icons, the speech bubbles, a feedback line, an atom ball.
// W0 stub: K1 (W2) moves them from the Lewis module's ui.ts; ball() reads the theme's ball colors.
function notBuilt(): never {
  throw new Error('not built')
}

export const esc = (_text: string): string => notBuilt()
export const ICON: Readonly<Record<string, string>> = {}
export const BUBBLES = ''
export const fb = (_text: string | null | undefined, _tone: 'info' | 'warn' | 'good'): string => notBuilt()
export const ball = (_el: string, _extra?: string): string => notBuilt()
