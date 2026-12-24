// The lesson board's pictures (D-0055): the board, the arrows and the atom balls that scripts/art/mo rendered into
// art/pieces/. Each is one small image used many times. `loadPieces` fetches and decodes them once, then writes them on
// the module's root as custom properties (`--mo-art-board`), adds the arrows as SVG paints and marks the root `mo-art`;
// mo.css draws every piece from those, so the drawing code never needs an image to be there. Until then, or when an
// image does not come, mo.css shows the same shapes in flat color.
//
// The levels are drawn in diagram/svg.ts and not from level-mo.webp: a level's front is 7 px high on a desktop and
// 6.5 px on a phone, and its length changes with the layout. Team mo; the images are scripts/art/mo's.
import { Asset } from 'expo-asset'

import meta from './pieces/pieces.json'

type Frame = { w: number; h: number; ax: number; ay: number; r?: number }
type Box = { x1: number; y1: number; x2: number; y2: number }

/** Where an arrow's own shape sits around its foot, in scene units (read off the picture: opaque pixels). */
const ARROW: Box = { x1: -0.217, y1: -0.676, x2: 0.145, y2: 0.004 }

const n = (v: number) => Math.round(v * 1000) / 1000

/** An arrow's picture as an SVG paint, `url(#mo-pic-up)`: the picture placed so the arrow in it fills the path it paints,
 *  whatever the path's size (both in shares of the path's box). */
export function arrowPaint(name: string, url: string, f: Frame): string {
  const w = ARROW.x2 - ARROW.x1
  const h = ARROW.y2 - ARROW.y1
  return `<pattern id="mo-pic-${name}" width="1" height="1" patternContentUnits="objectBoundingBox"><image href="${url}" x="${n(-(f.ax + ARROW.x1) / w)}" y="${n(-(f.ay + ARROW.y1) / h)}" width="${n(f.w / w)}" height="${n(f.h / h)}" preserveAspectRatio="none"/></pattern>`
}

const ARROWS = ['up', 'down', 'up-ao', 'down-ao'] as const
const frame = (name: string) => (meta as unknown as Record<string, Frame>)[name]!

/** The files, resolved in the page only (a require at import time would stop the unit tests, which have no bundler). */
function files(): Record<string, string> {
  const uri = (m: number) => Asset.fromModule(m).uri
  return {
    board: uri(require('./pieces/board.webp')),
    up: uri(require('./pieces/up.webp')),
    down: uri(require('./pieces/down.webp')),
    'up-ao': uri(require('./pieces/up-ao.webp')),
    'down-ao': uri(require('./pieces/down-ao.webp')),
    'atom-H': uri(require('./pieces/atom-H.webp')),
    'atom-He': uri(require('./pieces/atom-He.webp')),
    'atom-Li': uri(require('./pieces/atom-Li.webp')),
    'atom-Be': uri(require('./pieces/atom-Be.webp')),
    'atom-B': uri(require('./pieces/atom-B.webp')),
    'atom-C': uri(require('./pieces/atom-C.webp')),
    'atom-N': uri(require('./pieces/atom-N.webp')),
    'atom-O': uri(require('./pieces/atom-O.webp')),
    'atom-F': uri(require('./pieces/atom-F.webp')),
    'atom-Ne': uri(require('./pieces/atom-Ne.webp')),
  }
}

/** The decoded images by address, kept so the browser does not drop them between screens. A second mount reuses them. */
const kept = new Map<string, HTMLImageElement>()

/** Loads and decodes every piece, then switches `root` to them in one step. The board stays hidden until then, at most
 *  `cap` ms (`mo-artless` shows the flat board; the pictures still switch on when they arrive). */
export function loadPieces(root: HTMLElement, cap: number, signal: AbortSignal): void {
  const late = window.setTimeout(() => root.classList.add('mo-artless'), cap)
  signal.addEventListener('abort', () => window.clearTimeout(late), { once: true })
  const urls = files()
  const one = async (url: string) => {
    const img = kept.get(url) ?? new Image()
    if (!img.src) img.src = url
    await img.decode()
    kept.set(url, img)
  }
  Promise.all(Object.values(urls).map(one)).then(
    () => {
      if (signal.aborted) return
      window.clearTimeout(late)
      for (const [name, url] of Object.entries(urls)) root.style.setProperty(`--mo-art-${name}`, `url("${url}")`)
      const defs = document.createElement('div')
      defs.className = 'mo-defs'
      defs.innerHTML = `<svg width="0" height="0" aria-hidden="true" focusable="false"><defs>${ARROWS.map((a) => arrowPaint(a, urls[a]!, frame(a))).join('')}</defs></svg>`
      root.append(defs)
      const a = frame('atom-O')
      // the picture is larger than the ball: `inset` in % of the ball, which mo.css cuts at its edge. Four hundredths
      // inside the rendered ball, so the pale rim light at its edge is cut too
      const r = (a.r ?? 0.68) * 0.96
      const out = [a.ay, a.w - a.ax, a.h - a.ay, a.ax].map((v) => `${n(((r - v) / (2 * r)) * 100)}%`)
      root.style.setProperty('--mo-art-atom-at', out.join(' '))
      root.classList.remove('mo-artless')
      root.classList.add('mo-art')
    },
    () => root.classList.add('mo-artless'),
  )
}
