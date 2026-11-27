// The DOM and computed-style snapshot behind scripts/snap-dom.mjs (plan platform.md §2.4 step 3):
// `capture` runs in the page (it is sent there as source text, so it uses nothing from this file's
// scope), and `diffSnaps` compares two snapshots of one screen in Node. tests/browser-lib.test.ts
// tests both (`capture` on a made-up page).

/** The computed properties a snapshot records for every element and for its `::before` and `::after`:
 *  box, font, color, background, border, shadow, filter, clip, transform, opacity and animation name
 *  (plan §2.4), the layout properties that move boxes, and `content`. */
export const PROPS = [
  'display', 'position', 'top', 'right', 'bottom', 'left', 'width', 'height', 'box-sizing', 'z-index', 'visibility', 'overflow-x', 'overflow-y',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'gap', 'grid-template-columns', 'grid-template-rows',
  'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-transform', 'text-align', 'white-space', 'text-shadow',
  'color', 'background-color', 'background-image', 'background-size', 'background-position',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
  'box-shadow', 'outline-style', 'outline-color', 'outline-width', 'filter', 'clip-path',
  'transform', 'translate', 'scale', 'rotate', 'opacity', 'animation-name', 'pointer-events', 'cursor', 'content',
  'fill', 'stroke', 'stroke-width', 'stroke-dasharray',
]

/** How far apart, in px, the box of an element the scene places may be in two snapshots of one build. */
export const SCENE_NEAR = 0.5

/**
 * Runs in the page, called with `{ root, props, scene, sceneBoxes, near }` (`env` is the page's window; the unit
 * tests pass a made-up one). The HTML of the subtree under `root` (a canvas is kept as a bare `<canvas>`,
 * since what it draws is not DOM), and for each element its path from the root, its box rounded to
 * 0.1 px, and the computed value of each property in `props`. A path is the root's tag and classes, then
 * `>tag:n.class` for each step down, n being the element's place among its parent's elements.
 *
 * - `::before` and `::after` are recorded as `<path>::before` and `<path>::after` (styles only, a
 *   pseudo-element has no box of its own to read) whenever their `content` is not `none`.
 * - Under reduced motion every element reads `animation-name: none`, so each element and pseudo-element
 *   also gets `animation-name (motion on)`: the keyframe names that the style rules matching it name
 *   (read from the stylesheets, leaving out `@media (prefers-reduced-motion: reduce)`), plus its inline
 *   style's, sorted. It says which names its rules use, not which of them the cascade picks. Each
 *   `@keyframes` named that way is recorded as a node `@keyframes <name>` holding its rule text.
 * - `scene` lists the containers whose children the 3D scene or the cue loop places, frame by frame (the
 *   board's labels and hit areas, the glows over atoms). Two runs of the same build leave the model turned
 *   a little differently, so inside those containers a property the element's inline style sets (for a
 *   pseudo-element, its host's) is recorded as `set by the scene`, and so are the insets that follow
 *   from a size it sets (`left` and `right` from `width`, `top` and `bottom` from `height`). Every other
 *   property is kept. Their boxes are compared within `near` px (`SCENE_NEAR`), or left out when
 *   `sceneBoxes` is false (the caller's call: after the 3D lift, or where the scene lays the atoms out
 *   itself). Their children are named by what they are (tag, classes,
 *   label and text) instead of their place among their siblings, and in the HTML their inline styles
 *   and `data-box` attributes (where a glow sits) are dropped and the children sorted. `--now`, the
 *   clock the module writes on a region it redraws, is dropped too.
 */
export function capture({ root: rootSel, props, scene = [], sceneBoxes = true, near = 0.5 }, env = globalThis) {
  const { document, getComputedStyle } = env
  const root = document.querySelector(rootSel)
  if (!root) return null
  const r1 = (n) => Math.round(n * 10) / 10
  const label = (el) => [...el.classList].map((c) => `.${c}`).join('')
  const sig = (el) => `${el.tagName.toLowerCase()}${label(el)}[${el.getAttribute('aria-label') ?? ''}]"${(el.textContent ?? '').trim().slice(0, 40)}"`
  const isScene = (el) => scene.some((sel) => el.matches(sel))

  // the style rules that name an animation, and the keyframes, from every stylesheet the page can read
  const named = []
  const frames = new Map()
  const conditionHolds = (r) => {
    const text = r.conditionText ?? r.media?.mediaText ?? ''
    if (/prefers-reduced-motion\s*:\s*reduce/.test(text)) return false
    if (/prefers-reduced-motion/.test(text)) return true
    if (r.type === 4) return env.matchMedia ? env.matchMedia(text).matches : true
    if (r.type === 12) return env.CSS?.supports ? env.CSS.supports(text) : true
    return true
  }
  const splitTop = (sel) => {
    const out = []
    let depth = 0
    let cur = ''
    for (const ch of sel) {
      if (ch === '(') depth++
      if (ch === ')') depth--
      if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = '' } else cur += ch
    }
    return [...out, cur.trim()].filter(Boolean)
  }
  const readRules = (rules) => {
    for (const r of rules ?? []) {
      if (r.type === 7 || typeof r.findRule === 'function') { frames.set(r.name, r.cssText); continue }
      if ((r.type === 4 || r.type === 12) && !conditionHolds(r)) continue
      if (r.type === 1 || typeof r.selectorText === 'string') {
        const longhand = r.style.getPropertyValue('animation-name')
        const shorthand = longhand ? '' : r.style.getPropertyValue('animation')
        if (longhand || shorthand) named.push({ parts: splitTop(r.selectorText), longhand, shorthand })
      }
      if (r.cssRules) readRules(r.cssRules)
    }
  }
  for (const sheet of [...(document.styleSheets ?? [])]) {
    try { readRules(sheet.cssRules) } catch { /* a stylesheet from another origin cannot be read */ }
  }
  const namesIn = (rule) => {
    if (rule.longhand) return rule.longhand.split(',').map((n) => n.trim())
    // a shorthand with var() leaves its longhands empty in the CSSOM: take the words that name keyframes
    const words = rule.shorthand.split(/[\s,()]+/)
    return words.length === 1 && words[0] === 'none' ? ['none'] : words.filter((w) => frames.has(w))
  }
  const used = new Set()
  const animationOf = (el, pseudo) => {
    const names = new Set()
    for (const rule of named) {
      const hit = rule.parts.some((part) => {
        const m = part.match(/^(.*?)(::?(before|after))$/)
        const host = m ? m[1] || '*' : part
        if ((m ? `::${m[3]}` : '') !== pseudo || /::/.test(host)) return false
        try { return el.matches(host) } catch { return false }
      })
      if (hit) for (const n of namesIn(rule)) names.add(n)
    }
    if (!pseudo) { const inline = el.style.getPropertyValue('animation-name'); if (inline) for (const n of inline.split(',')) names.add(n.trim()) }
    for (const n of names) if (frames.has(n)) used.add(n)
    return names.size ? [...names].sort().join(', ') : 'none'
  }

  const nodes = []
  const FOLLOW = { left: 'width', right: 'width', top: 'height', bottom: 'height' }
  const setInline = (inline, p) => inline.getPropertyValue(p) !== '' || (FOLLOW[p] !== undefined && inline.getPropertyValue(FOLLOW[p]) !== '')
  const styleOf = (cs, inline, inScene) => {
    const style = {}
    for (const p of props) style[p] = inScene && setInline(inline, p) ? 'set by the scene' : cs.getPropertyValue(p)
    return style
  }
  const walk = (el, path, inScene) => {
    if (el.tagName === 'CANVAS') return
    const b = el.getBoundingClientRect()
    const box = [r1(b.x), r1(b.y), r1(b.width), r1(b.height)]
    const node = { path, rect: inScene && !sceneBoxes ? ['placed by the scene'] : box, style: styleOf(getComputedStyle(el), el.style, inScene) }
    node.style['animation-name (motion on)'] = animationOf(el, '')
    if (inScene && sceneBoxes) node.near = near
    nodes.push(node)
    for (const pseudo of ['::before', '::after']) {
      const cs = getComputedStyle(el, pseudo)
      const content = cs.getPropertyValue('content')
      if (!content || content === 'none' || content === 'normal') continue
      const style = styleOf(cs, el.style, inScene)
      style['animation-name (motion on)'] = animationOf(el, pseudo)
      nodes.push({ path: `${path}${pseudo}`, rect: [], style })
    }
    if (isScene(el)) {
      const seen = new Map()
      for (const c of [...el.children].sort((x, y) => (sig(x) < sig(y) ? -1 : sig(x) > sig(y) ? 1 : 0))) {
        const k = seen.get(sig(c)) ?? 0
        seen.set(sig(c), k + 1)
        walk(c, `${path}>~${sig(c)}#${k}`, true)
      }
    } else [...el.children].forEach((c, i) => walk(c, `${path}>${c.tagName.toLowerCase()}:${i}${label(c)}`, inScene))
  }
  walk(root, `${root.tagName.toLowerCase()}${label(root)}`, false)
  for (const name of [...used].sort()) nodes.push({ path: `@keyframes ${name}`, rect: [], style: { rule: frames.get(name) } })
  const copy = root.cloneNode(true)
  for (const c of copy.querySelectorAll('canvas')) c.replaceWith(document.createElement('canvas'))
  for (const box of [...copy.querySelectorAll(scene.join(',') || ':not(*)')]) {
    for (const d of box.querySelectorAll('*')) for (const a of ['style', 'data-box']) d.removeAttribute(a)
    const kids = [...box.children].sort((x, y) => (x.outerHTML < y.outerHTML ? -1 : x.outerHTML > y.outerHTML ? 1 : 0))
    for (const k of kids) box.appendChild(k)
  }
  for (const el of [copy, ...copy.querySelectorAll('[style]')]) {
    const st = el.getAttribute('style')
    if (st && st.includes('--now')) el.setAttribute('style', st.split(';').filter((d) => !d.trim().startsWith('--now')).join(';').trim())
  }
  return { html: copy.outerHTML, sceneBoxes, nodes }
}

/** The root's opening tag and the rest of the HTML. */
const splitRoot = (html) => {
  const end = html.indexOf('>')
  return [html.slice(0, end + 1), html.slice(end + 1)]
}
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) ?? [])[1]
const setAttr = (tag, name, value) => tag.replace(new RegExp(`\\s${name}="[^"]*"`), ` ${name}="${value}"`)
const decls = (style = '') => style.split(';').map((d) => d.trim()).filter(Boolean)

/** Takes the allowed differences out of snapshot `b`, measured against `a`. */
function allowFor(a, b, allow) {
  let [tag, rest] = splitRoot(b.html)
  let nodes = b.nodes
  if (allow.includes('kit-class')) {
    const cls = attr(tag, 'class')
    const aCls = attr(splitRoot(a.html)[0], 'class') ?? ''
    if (cls !== undefined && !aCls.split(/\s+/).includes('kit')) {
      tag = setAttr(tag, 'class', cls.split(/\s+/).filter((c) => c !== 'kit').join(' '))
      const drop = (path) => {
        const [first, ...down] = path.split('>')
        return [first.split('.').filter((t) => t !== 'kit').join('.'), ...down].join('>')
      }
      nodes = nodes.map((n) => ({ ...n, path: drop(n.path) }))
    }
  }
  if (allow.includes('root-vars')) {
    const style = attr(tag, 'style')
    if (style !== undefined) {
      const had = new Set(decls(attr(splitRoot(a.html)[0], 'style')).map((d) => d.split(':')[0].trim()))
      const kept = decls(style).filter((d) => { const name = d.split(':')[0].trim(); return !name.startsWith('--') || had.has(name) })
      tag = setAttr(tag, 'style', kept.length ? `${kept.join('; ')};` : '')
      const aStyle = attr(splitRoot(a.html)[0], 'style')
      if (aStyle !== undefined && decls(aStyle).join(';') === kept.join(';')) tag = setAttr(tag, 'style', aStyle)
    }
  }
  return { ...b, html: tag + rest, nodes }
}

/** Where two strings first differ, with a little text on each side. */
function firstDifference(a, b) {
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  const from = Math.max(0, i - 60)
  return { at: i, was: a.slice(from, i + 100), now: b.slice(from, i + 100) }
}

/** Two boxes agree when they are equal, or, for an element the scene places (`near` set in both), when
 *  each number is within `near` px. */
function sameBox(n, m) {
  if (n.rect.join() === m.rect.join()) return true
  const near = Math.min(n.near ?? 0, m.near ?? 0)
  return near > 0 && n.rect.length === m.rect.length && n.rect.every((v, i) => typeof v === 'number' && Math.abs(v - m.rect[i]) <= near)
}

/**
 * Every difference between two snapshots of one screen: the HTML (the first place it differs), an
 * element that is new or gone, a box that moved or changed size, and each computed property that
 * changed. `allow` names differences a proof expects and are then left out: `kit-class` (the root's
 * class gains `kit`, plan §2.4 step 3) and `root-vars` (the root's inline style gains custom
 * properties it did not have, plan §2.2 K-MOTION's proof; a changed value is still reported).
 * @param {any} a
 * @param {any} b
 * @param {{ allow?: string[] }} [opts]
 */
export function diffSnaps(a, b, { allow = [] } = {}) {
  const found = []
  const bb = allowFor(a, b, allow)
  if (a.html !== bb.html) found.push({ kind: 'html', ...firstDifference(a.html, bb.html) })
  const was = new Map(a.nodes.map((n) => [n.path, n]))
  const now = new Map(bb.nodes.map((n) => [n.path, n]))
  for (const [path, n] of was) {
    const m = now.get(path)
    if (!m) { found.push({ kind: 'removed', path }); continue }
    if (!sameBox(n, m)) found.push({ kind: 'box', path, was: n.rect, now: m.rect })
    for (const prop of new Set([...Object.keys(n.style), ...Object.keys(m.style)])) {
      if (n.style[prop] !== m.style[prop]) found.push({ kind: 'style', path, prop, was: n.style[prop], now: m.style[prop] })
    }
  }
  for (const path of now.keys()) if (!was.has(path)) found.push({ kind: 'added', path })
  return found
}
