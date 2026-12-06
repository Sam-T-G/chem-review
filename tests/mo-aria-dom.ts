// A small DOM for the aria sweep (tests/mo-aria.test.ts, P-SHOTS): enough of Element for the MO foundations stages to
// draw a screen at rest in plain Node (TS6), and the reader that collects what a screen reader is given. No `.test.` in
// the name, so Vitest never runs it alone.
//
// Why a DOM and not the HTML string: a stage edits its own HTML after drawing it (foundations/dia.ts takes the level
// labels' aria-label off while the F2-L and F2-I labels are open), and the pair view is built with createElement. The
// reader walks the tree those edits leave. Selectors: tags, classes, ids, [attr], [attr="v"], ^=, *=, ~=, and the
// descendant and child combinators, in comma lists; anything else throws, so a stage that needs more fails loudly.

type Node = El | Txt
export class Txt {
  parent: El | null = null
  constructor(public raw: string) {}
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const TOKEN = /<!--[\s\S]*?-->|<\/([A-Za-z][\w:-]*)\s*>|<([A-Za-z][\w:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|[^<]+|</g
const ATTR = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g

export const decode = (x: string) =>
  x
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&#x([\da-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

function parseInto(host: El, html: string) {
  const stack: El[] = [host]
  for (const m of html.matchAll(TOKEN)) {
    const top = stack[stack.length - 1]!
    if (m[0].startsWith('<!--')) continue
    if (m[1]) {
      const tag = m[1].toLowerCase()
      const i = stack.map((e) => e.tag).lastIndexOf(tag)
      if (i > 0) stack.length = i
      continue
    }
    if (m[2]) {
      const el = new El(m[2].toLowerCase(), host.ownerDocument)
      for (const a of (m[3] ?? '').matchAll(ATTR)) el.attrs.set(a[1]!.toLowerCase(), a[2] ?? a[3] ?? a[4] ?? '')
      top.appendChild(el)
      if (!m[4] && !VOID.has(el.tag)) stack.push(el)
      continue
    }
    top.appendChild(new Txt(m[0]))
  }
}

const escAttr = (v: string) => v.replace(/&(?![#\w]+;)/g, '&amp;').replace(/"/g, '&quot;')
function serialize(n: Node): string {
  if (n instanceof Txt) return n.raw
  const attrs = [...n.attrs].map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('')
  return VOID.has(n.tag) ? `<${n.tag}${attrs}>` : `<${n.tag}${attrs}>${n.kids.map(serialize).join('')}</${n.tag}>`
}

// ---- selectors

type Simple = { tag?: string; ids: string[]; classes: string[]; attrs: { name: string; op?: string; value?: string }[] }
type Step = { combinator: ' ' | '>'; simple: Simple }
function parseSimple(x: string): Simple {
  const out: Simple = { ids: [], classes: [], attrs: [] }
  const re = /^([A-Za-z*][\w-]*)|\.([\w-]+)|#([\w-]+)|\[([\w-]+)(?:([~^*$]?=)"?([^"\]]*)"?)?\]/y
  let i = 0
  while (i < x.length) {
    re.lastIndex = i
    const m = re.exec(x)
    if (!m || m[0] === '') throw new Error(`mo-aria-dom: selector not supported: "${x}"`)
    if (m[1] && m[1] !== '*') out.tag = m[1].toLowerCase()
    if (m[2]) out.classes.push(m[2])
    if (m[3]) out.ids.push(m[3])
    if (m[4]) out.attrs.push({ name: m[4].toLowerCase(), op: m[5], value: m[6] })
    i = re.lastIndex
  }
  return out
}
function parseSelector(sel: string): Step[][] {
  return sel.split(',').map((one) => {
    const parts = one.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/)
    const steps: Step[] = []
    let comb: ' ' | '>' = ' '
    for (const p of parts) {
      if (p === '>') {
        comb = '>'
        continue
      }
      steps.push({ combinator: comb, simple: parseSimple(p) })
      comb = ' '
    }
    return steps
  })
}
function matchSimple(e: El, s: Simple): boolean {
  if (s.tag && e.tag !== s.tag) return false
  const cls = (e.attrs.get('class') ?? '').split(/\s+/)
  if (s.classes.some((c) => !cls.includes(c))) return false
  if (s.ids.some((id) => e.attrs.get('id') !== id)) return false
  for (const a of s.attrs) {
    const v = e.attrs.get(a.name)
    if (v === undefined) return false
    if (!a.op) continue
    const want = a.value ?? ''
    if (a.op === '=' && v !== want) return false
    if (a.op === '^=' && !v.startsWith(want)) return false
    if (a.op === '$=' && !v.endsWith(want)) return false
    if (a.op === '*=' && !v.includes(want)) return false
    if (a.op === '~=' && !v.split(/\s+/).includes(want)) return false
  }
  return true
}
function matches(e: El, steps: Step[], scope: El | null): boolean {
  const last = steps[steps.length - 1]!
  if (!matchSimple(e, last.simple)) return false
  if (steps.length === 1) return true
  const rest = steps.slice(0, -1)
  if (last.combinator === '>') return !!e.parent && e.parent !== scope && matches(e.parent, rest, scope)
  for (let p = e.parent; p && p !== scope; p = p.parent) if (matches(p, rest, scope)) return true
  return false
}

// ---- the element

export class El {
  attrs = new Map<string, string>()
  kids: Node[] = []
  parent: El | null = null
  style: Record<string, unknown> & { setProperty: () => void; removeProperty: () => void } = { setProperty() {}, removeProperty() {}, cssText: '' }
  dataset: Record<string, string>
  classList = {
    add: (...c: string[]) => this.setClass([...new Set([...this.classes(), ...c])]),
    remove: (...c: string[]) => this.setClass(this.classes().filter((x) => !c.includes(x))),
    toggle: (c: string, on?: boolean) => {
      const has = this.classes().includes(c)
      const want = on ?? !has
      if (want !== has) (want ? this.classList.add : this.classList.remove)(c)
      return want
    },
    contains: (c: string) => this.classes().includes(c),
  }
  constructor(
    public tag: string,
    public ownerDocument: FakeDocument | null = null,
  ) {
    const attrs = this.attrs
    const key = (k: string) => `data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`
    this.dataset = new Proxy({} as Record<string, string>, {
      get: (_, k) => (typeof k === 'string' ? attrs.get(key(k)) : undefined),
      set: (_, k, v) => (typeof k === 'string' && attrs.set(key(k), String(v)), true),
      deleteProperty: (_, k) => (typeof k === 'string' && attrs.delete(key(k)), true),
    })
  }
  private classes = () => (this.attrs.get('class') ?? '').split(/\s+/).filter(Boolean)
  private setClass = (c: string[]) => void this.attrs.set('class', c.join(' '))
  get className() {
    return this.attrs.get('class') ?? ''
  }
  set className(v: string) {
    this.attrs.set('class', v)
  }
  get id() {
    return this.attrs.get('id') ?? ''
  }
  get hidden() {
    return this.attrs.has('hidden')
  }
  set hidden(v: boolean) {
    if (v) this.attrs.set('hidden', '')
    else this.attrs.delete('hidden')
  }
  get innerHTML() {
    return this.kids.map(serialize).join('')
  }
  set innerHTML(html: string) {
    for (const k of this.kids) k.parent = null
    this.kids = []
    parseInto(this, html)
  }
  get outerHTML() {
    return serialize(this)
  }
  get textContent(): string {
    return this.kids.map((k) => (k instanceof Txt ? decode(k.raw) : k.textContent)).join('')
  }
  set textContent(v: string) {
    this.kids = []
    this.appendChild(new Txt(v.replace(/&/g, '&amp;').replace(/</g, '&lt;')))
  }
  get children(): El[] {
    return this.kids.filter((k): k is El => k instanceof El)
  }
  get firstElementChild(): El | null {
    return this.children[0] ?? null
  }
  get parentElement(): El | null {
    return this.parent
  }
  getAttribute = (k: string) => this.attrs.get(k.toLowerCase()) ?? null
  setAttribute = (k: string, v: unknown) => void this.attrs.set(k.toLowerCase(), String(v))
  removeAttribute = (k: string) => void this.attrs.delete(k.toLowerCase())
  hasAttribute = (k: string) => this.attrs.has(k.toLowerCase())
  toggleAttribute = (k: string, on?: boolean) => {
    const want = on ?? !this.attrs.has(k)
    if (want) this.attrs.set(k, '')
    else this.attrs.delete(k)
    return want
  }
  appendChild<T extends Node>(n: T): T {
    if (n.parent) n.parent.kids = n.parent.kids.filter((k) => k !== n)
    n.parent = this
    this.kids.push(n)
    return n
  }
  append = (...ns: (Node | string)[]) => void ns.forEach((n) => this.appendChild(typeof n === 'string' ? new Txt(n) : n))
  prepend = (...ns: (Node | string)[]) => {
    const add = ns.map((n) => (typeof n === 'string' ? new Txt(n) : n))
    for (const n of add) n.parent = this
    this.kids = [...add, ...this.kids]
  }
  replaceChildren = (...ns: (Node | string)[]) => {
    this.kids = []
    this.append(...ns)
  }
  insertAdjacentHTML = (where: string, html: string) => {
    const tmp = new El('div', this.ownerDocument)
    tmp.innerHTML = html
    const add = tmp.kids
    for (const n of add) n.parent = this
    if (where === 'afterbegin') this.kids = [...add, ...this.kids]
    else if (where === 'beforeend') this.kids = [...this.kids, ...add]
    else throw new Error(`mo-aria-dom: insertAdjacentHTML ${where}`)
  }
  remove = () => {
    if (this.parent) this.parent.kids = this.parent.kids.filter((k) => k !== this)
    this.parent = null
  }
  contains = (n: Node | null): boolean => !!n && (n === this || this.children.some((c) => c.contains(n)));
  // a generator method after a field: the semicolon above keeps `*` from reading as a multiplication
  *descendants(): Generator<El> {
    for (const k of this.kids)
      if (k instanceof El) {
        yield k
        yield* k.descendants()
      }
  }
  querySelectorAll = (sel: string): El[] => {
    const groups = parseSelector(sel)
    return [...this.descendants()].filter((e) => groups.some((g) => matches(e, g, this)))
  }
  querySelector = (sel: string): El | null => this.querySelectorAll(sel)[0] ?? null
  closest = (sel: string): El | null => {
    const groups = parseSelector(sel)
    for (let e: El | null = this; e; e = e.parent) if (groups.some((g) => matches(e!, g, null))) return e
    return null
  }
  matches = (sel: string) => parseSelector(sel).some((g) => matches(this, g, null))
  addEventListener() {}
  removeEventListener() {}
  focus() {}
  blur() {}
  scrollIntoView() {}
  getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0, x: 0, y: 0 })
  get offsetWidth() {
    return 0
  }
  get offsetHeight() {
    return 0
  }
  get clientWidth() {
    return 0
  }
  get clientHeight() {
    return 0
  }
  animate = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, onfinish: null, playState: 'finished' })
  getAnimations = () => []
}

export class FakeDocument {
  activeElement: El | null = null
  body = new El('body', this)
  createElement = (tag: string) => new El(tag.toLowerCase(), this)
  createElementNS = (_ns: string, tag: string) => new El(tag.toLowerCase(), this)
  createTextNode = (t: string) => new Txt(t)
  addEventListener() {}
  removeEventListener() {}
}

/** An element in a fresh document, with HTML in it. */
export function fragment(html: string, doc = new FakeDocument()): El {
  const el = new El('div', doc)
  el.innerHTML = html
  return el
}

// ---- what a screen reader is given

/** The classes the module hides visually and leaves to screen readers (mo.css .mo-sr, .mo-say, .mo-shout; kit.css .mb-sr;
 *  kit.css .mo-orb-say, the spoken name of a drawn σ or π). */
export const SR_CLASSES = ['mo-sr', 'mo-say', 'mo-shout', 'mb-sr', 'mo-orb-say'] as const

/** A spoken orbital name read back as the name on screen ("sigma star 2p" is σ*2p, kit greek.ts `orbSpoken`), so the
 *  give-away patterns, written with σ and π, read the screen-reader text too. */
export const unspeak = (x: string) => x.replace(/\b(sigma|pi)( star)? ?([12]) ?([sp])\b/g, (_, l: string, star: string | undefined, n: string, sp: string) => `${l === 'pi' ? 'π' : 'σ'}${star ? '*' : ''}${n}${sp}`)

export type Piece = {
  /** How it is given: a name or description attribute, a referenced element, hidden text, or a live or status region. */
  how: 'aria-label' | 'aria-description' | 'aria-valuetext' | 'alt' | 'title' | 'labelledby' | 'describedby' | 'sr-text' | 'live'
  text: string
  /** The element is a choice the student picks (its name describes the choice, as the picture does). */
  choice: boolean
  /** A short path to the element, for messages. */
  at: string
}

const INLINE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'code', 'em', 'i', 'kbd', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'u'])
const hiddenFromAt = (e: El) => e.attrs.get('aria-hidden') === 'true' || e.attrs.has('hidden')
/** The text a screen reader reads inside an element: hidden subtrees skipped, a drawn σ or π read by its spoken name. */
export function spokenText(e: El): string {
  if (hiddenFromAt(e)) return ''
  if (e.tag === 'svg') {
    const t = e.children.find((c) => c.tag === 'title')
    return t ? ` ${t.textContent} ` : ''
  }
  if (e.tag === 'style' || e.tag === 'script' || e.tag === 'template') return ''
  const label = e.attrs.get('aria-label')
  if (label !== undefined && e !== undefined && e.attrs.get('role') === 'img') return ` ${decode(label)} `
  // inline tags run on ("O<sub>2</sub>" reads O2); other elements are their own phrase
  return e.kids.map((k) => (k instanceof Txt ? decode(k.raw) : INLINE.has(k.tag) ? spokenText(k) : ` ${spokenText(k)} `)).join('')
}
const tidy = (x: string) => unspeak(x.replace(/\s+/g, ' ').trim())
const isChoice = (e: El) => /^(radio|option|checkbox|menuitemradio|tab)$/.test(e.attrs.get('role') ?? '') || /^(choice|card|p|level|name|atombox|chip|slot|axis|label):/.test(e.attrs.get('data-cue') ?? '') || e.attrs.has('data-p') || e.attrs.get('data-act') === 'pick' || e.attrs.get('data-fact') === 'choice' || e.attrs.has('data-pick')
const pathOf = (e: El) => {
  const out: string[] = []
  for (let x: El | null = e; x && out.length < 3; x = x.parent) out.unshift(`${x.tag}${x.attrs.get('class') ? `.${x.attrs.get('class')!.split(/\s+/)[0]}` : ''}${x.attrs.get('data-cue') ? `[${x.attrs.get('data-cue')}]` : ''}`)
  return out.join(' > ')
}

/** Everything a screen reader is given in `root` that a sighted student does not read as text on screen, plus every
 *  live and status region (announced when it changes). Pieces under aria-hidden are left out: a screen reader skips them. */
export function readerPieces(root: El): { pieces: Piece[]; broken: string[] } {
  const pieces: Piece[] = []
  const broken: string[] = []
  const byId = new Map<string, El>()
  for (const e of root.descendants()) if (e.attrs.get('id')) byId.set(e.attrs.get('id')!, e)
  const walk = (e: El) => {
    if (hiddenFromAt(e)) return
    const at = pathOf(e)
    const choice = isChoice(e)
    for (const how of ['aria-label', 'aria-description', 'aria-valuetext', 'alt', 'title'] as const) {
      const v = e.attrs.get(how)
      if (v !== undefined && v.trim()) pieces.push({ how, text: tidy(decode(v)), choice, at })
    }
    for (const [attr, how] of [['aria-labelledby', 'labelledby'], ['aria-describedby', 'describedby']] as const) {
      for (const id of (e.attrs.get(attr) ?? '').split(/\s+/).filter(Boolean)) {
        const t = byId.get(id)
        if (!t) broken.push(`${at}: ${attr}="${id}" names no element on the screen`)
        else pieces.push({ how, text: tidy(t.textContent), choice, at })
      }
    }
    // an SVG's <title> and <desc> are its name and description
    if (e.tag === 'svg') for (const c of e.children) if ((c.tag === 'title' || c.tag === 'desc') && c.textContent.trim()) pieces.push({ how: 'title', text: tidy(c.textContent), choice, at })
    const cls = (e.attrs.get('class') ?? '').split(/\s+/)
    // a drawn σ or π's spoken name is read inside its sentence; the sentence is swept, so it is not a piece of its own
    if (SR_CLASSES.some((c) => c !== 'mo-orb-say' && cls.includes(c))) pieces.push({ how: 'sr-text', text: tidy(spokenText(e)), choice, at })
    const live = e.attrs.get('aria-live')
    if ((live && live !== 'off') || /^(status|alert|log)$/.test(e.attrs.get('role') ?? '') || e.tag === 'output') pieces.push({ how: 'live', text: tidy(spokenText(e)), choice, at })
    for (const k of e.children) walk(k)
  }
  for (const k of root.children) walk(k)
  return { pieces: pieces.filter((p) => p.text), broken }
}

/** The ordinal in an accessible name: "p orbital 2 of 3", "Picture B", or a bare letter. */
export function ordinalOf(name: string): { n: number; of: number | null; kind: string } | null {
  const m = /\b(\d+) of (\d+)\b/.exec(name)
  if (m) return { n: Number(m[1]), of: Number(m[2]), kind: 'n of m' }
  const p = /^(?:Picture|Choice|Option) ([A-Z])\b/.exec(name) ?? /^([A-Z])$/.exec(name.trim())
  if (p) return { n: p[1]!.charCodeAt(0) - 64, of: null, kind: 'letter' }
  return null
}

/** Choices whose accessible name carries a place ("2 of 3", "Picture B") that is not their place in reading order:
 *  the number then follows the choice itself and can mark the answer (the F0-3i leak: the orbital along the line was
 *  always "p orbital 1 of 3", BUILD-LOG 2026-11-28 M-FOUND design r1). */
export function misplacedOrdinals(root: El): string[] {
  const out: string[] = []
  const groups = new Map<El, { e: El; o: NonNullable<ReturnType<typeof ordinalOf>> }[]>()
  for (const e of root.descendants()) {
    if (!isChoice(e) || hiddenFromAt(e)) continue
    const o = ordinalOf(decode(e.attrs.get('aria-label') ?? ''))
    if (!o || !e.parent) continue
    const g = groups.get(e.parent) ?? []
    g.push({ e, o })
    groups.set(e.parent, g)
  }
  for (const g of groups.values())
    g.forEach(({ e, o }, i) => {
      if (o.n !== i + 1 || (o.of !== null && o.of !== g.length)) out.push(`${pathOf(e)} is named "${decode(e.attrs.get('aria-label')!)}" at place ${i + 1} of ${g.length}`)
    })
  return out
}
