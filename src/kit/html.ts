// Small HTML helpers every panel uses: escaping, icons, the speech bubbles and an atom ball. Moved from
// the Lewis module's ui.ts in K1 (W2) as they were; ball() reads the theme's ball colors. fb() moved in K2
// (W3): it highlights key terms with the module's rich() (createRich in terms.ts), passed in.
import { ballStyle, type BallSym } from '../theme/balls'

// A bond's name ("S–F") must not break across two lines at its dash, so a word joiner follows the dash.
export const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/–(?=[A-Z])/g, '–\u2060')

export const ICON = {
  check: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.6 3.6 7.4-8"/></svg>',
  cross: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/></svg>',
  undo: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5L3.5 8.5l4 4"/><path d="M4 8.5h7.5a5 5 0 010 10H9"/></svg>',
  clear: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2M6 6l.8 10h6.4L14 6"/></svg>',
  hint: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 14.5h5M8.3 17h3.4M10 3a5 5 0 00-2.8 9.1c.5.4.8.9.8 1.4h4c0-.5.3-1 .8-1.4A5 5 0 0010 3z"/></svg>',
  swap: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 8l4-4 4 4M6 12l4 4 4-4"/></svg>',
  back: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5L7 10l5.5 5.5"/></svg>',
}

// An atom as drawn in the panel and the tray: its symbol under a pale patch with two eyes, like the balls on the board.
// Each element blinks on its own beat.
export const ball = (el: BallSym, extra = '') =>
  `<span class="mb-ball ${extra}" style="${ballStyle(el)};--blink:${((el.charCodeAt(0) * 37 + el.length * 11) % 50) / 10}s" aria-hidden="true"><i class="mb-eyes"></i><b>${el}</b></span>`
export const BUBBLES = '<span class="mb-bubbles" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'

/** A feedback line: a check for a right answer, a cross for a wrong one. `rich` marks the key terms in it; left out, the text is only escaped. */
export const fb = (text: string | null | undefined, tone: 'info' | 'warn' | 'good', rich: (text: string) => string = esc) =>
  text ? `<p class="mb-fb" role="status" data-tone="${tone}">${tone === 'good' ? ICON.check : tone === 'warn' ? ICON.cross : ''}<span>${rich(text)}</span></p>` : ''
