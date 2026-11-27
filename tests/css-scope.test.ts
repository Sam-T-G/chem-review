// On the web every route loads every module's CSS, so a rule that is not inside its own module's root
// class reaches the other modules' screens, and keyframe names are shared by the whole page. This test
// reads each module's and the kit's CSS files and fails on a selector outside its root class, on a
// keyframe name without its prefix, on a keyframe name that two files define, and on a CSS file under
// src/ that has no row in SCOPES. (Plan: platform.md §6.2 and §9.1, package P-LIB.)
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Each CSS folder under src/: the root class every selector starts with, and the keyframe prefixes.
 *  The kit keeps the `mb-` keyframe names it takes over from Lewis (D-0038: names are kept). */
const SCOPES: { dir: string; root: string; keyframes: Record<string, string> }[] = [
  { dir: 'src/kit/', root: 'kit', keyframes: { '': 'mb-' } },
  { dir: 'src/modules/lewis/', root: 'mb', keyframes: { '': 'mb-', 'shapes/': 'sq-', 'exercise/': 'ex-' } },
  { dir: 'src/modules/mo/', root: 'mo', keyframes: { '': 'mo-' } },
]

type Found = { selectors: string[]; keyframes: string[]; problems: string[] }

/** Splits a selector list on its top-level commas (a comma inside :is() or :not() stays). */
function splitList(list: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (const c of list) {
    if (c === '(' || c === '[') depth++
    if (c === ')' || c === ']') depth--
    if (c === ',' && depth === 0) { out.push(cur.trim()); cur = '' } else cur += c
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

/** The style rules' selectors and the keyframe names of one stylesheet. At-rules that hold rules
 *  (@media, @container, @supports, @layer with a block) are read through; @font-face and @property
 *  hold no selector. */
function readCss(css: string): Found {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const found: Found = { selectors: [], keyframes: [], problems: [] }
  const stack: string[] = []
  let buf = ''
  for (const c of text) {
    if (c === '{') {
      const head = buf.trim()
      buf = ''
      const inside = stack[stack.length - 1] ?? ''
      stack.push(head)
      if (inside.startsWith('@keyframes') || inside.startsWith('@font-face') || inside.startsWith('@property')) continue
      if (head.startsWith('@keyframes')) found.keyframes.push(head.replace(/^@keyframes\s+/, '').trim())
      else if (head.startsWith('@')) continue
      else found.selectors.push(...splitList(head))
    } else if (c === '}') {
      stack.pop()
      buf = ''
    } else if (c === ';') buf = ''
    else buf += c
  }
  if (stack.length) found.problems.push('a { has no matching }')
  return found
}

/** A selector is inside the root when it starts with the root class and that class name ends there. */
const insideRoot = (selector: string, root: string) => new RegExp(`^\\.${root}(?![\\w-])`).test(selector)

function cssFiles(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...cssFiles(p))
    else if (name.endsWith('.css')) out.push(p)
  }
  return out
}

describe('the CSS reader', () => {
  it('finds a selector outside the root, inside a media query and in a list', () => {
    const f = readCss('.mb .a { color: red } @media (max-width: 9px) { .mb .b, .c { color: red } } .mb-x { color: red }')
    expect(f.selectors).toEqual(['.mb .a', '.mb .b', '.c', '.mb-x'])
    expect(f.selectors.filter((s) => !insideRoot(s, 'mb'))).toEqual(['.c', '.mb-x'])
  })

  it('reads keyframe names and not their steps, and keeps a comma inside :is() in one selector', () => {
    const f = readCss('@keyframes mb-no { 0% { translate: 0 } 50%, 100% { translate: 1px } } .mb :is(.a, .b) { color: red }')
    expect(f.keyframes).toEqual(['mb-no'])
    expect(f.selectors).toEqual(['.mb :is(.a, .b)'])
  })

  it('skips the inside of @font-face and comments', () => {
    const f = readCss('/* .x { } */ @font-face { font-family: X; src: url(x.woff) } .mo .y { color: red }')
    expect(f.selectors).toEqual(['.mo .y'])
  })
})

describe('every CSS file under src/ stays inside its root class and keyframe prefix', () => {
  const files = cssFiles(join(ROOT, 'src')).map((p) => relative(ROOT, p).split('\\').join('/'))
  const owners = new Map<string, string>()

  it('has a row in SCOPES for every CSS file', () => {
    const loose = files.filter((f) => !SCOPES.some((s) => f.startsWith(s.dir)))
    expect(loose, 'add a row to SCOPES in tests/css-scope.test.ts with the root class and keyframe prefix').toEqual([])
  })

  for (const file of files) {
    const scope = SCOPES.find((s) => file.startsWith(s.dir))
    if (!scope) continue
    it(file, () => {
      const found = readCss(readFileSync(join(ROOT, file), 'utf8'))
      expect(found.problems).toEqual([])
      const outside = found.selectors.filter((s) => !insideRoot(s, scope.root))
      expect(outside, `start each selector with .${scope.root}`).toEqual([])
      const sub = file.slice(scope.dir.length)
      const key = Object.keys(scope.keyframes).filter((k) => sub.startsWith(k)).sort((a, b) => b.length - a.length)[0] ?? ''
      const prefix = scope.keyframes[key]!
      const unprefixed = found.keyframes.filter((k) => !k.startsWith(prefix))
      expect(unprefixed, `start each keyframe name with ${prefix}`).toEqual([])
      const twice = found.keyframes.filter((k) => owners.has(k) && owners.get(k) !== file).map((k) => `${k} (also in ${owners.get(k)})`)
      for (const k of found.keyframes) owners.set(k, owners.get(k) ?? file)
      expect(twice, 'a keyframe name is global on the page: define it in one file').toEqual([])
    })
  }
})
