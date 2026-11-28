// The orbital name in running text, measured in Chrome (review w3-k-motion R2-M1). It builds one page from
// the real `orbHtml()` (src/kit/greek.ts) and the real src/kit/kit.css, with Nunito and Fredoka loaded from
// node_modules, and puts σ2p, σ*2p, π2p and π*2p inside a sentence at 12, 14, 17 and 28 px, in Nunito 600 and
// 700 with the letter drawn to that weight (`orbHtml(name, weight)`). For each it checks:
//   - the letter is the drawn svg with no text in it, so no system font sets it (review W3 D1);
//   - the letter's baseline equals the sentence's baseline, within 1 px (the svg's y = 0, read from its
//     screen matrix);
//   - the line box is as tall as the same sentence without the orbital name, within 1 px;
//   - the subscript sits below the baseline and the star above the subscript.
// A baseline is read from a 0 × 0 inline-block marker put on it (an empty inline-block's baseline is its
// bottom edge). Takes the shared browser lock through scripts/lib/browser.mjs and writes a screenshot.
//
//   node scripts/check-orb.mjs <out.png> [--before <git ref>]   # --before also measures that commit, report only
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { acquireLock, launch, releaseLock } from './lib/browser.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(join(ROOT, 'package.json'))
const ts = require('typescript')

const NAMES = ['σ2p', 'σ*2p', 'π2p', 'π*2p']
const SIZES = [12, 14, 17, 28]
const WEIGHTS = [600, 700]
const TOL = 1

/** greek.ts and kit.css as they are on disk, or at a git ref. */
function sources(ref) {
  const read = (path) => (ref ? execFileSync('git', ['-C', ROOT, 'show', `${ref}:${path}`], { encoding: 'utf8' }) : readFileSync(join(ROOT, path), 'utf8'))
  return { greek: read('src/kit/greek.ts'), css: read('src/kit/kit.css') }
}

/** The page: one row per size and name, each with a control sentence that has no orbital name. */
async function page(ref) {
  const { greek, css } = sources(ref)
  const dir = mkdtempSync(join(tmpdir(), 'check-orb-'))
  const js = join(dir, 'greek.mjs')
  writeFileSync(js, ts.transpileModule(greek, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText)
  const { orbHtml } = await import(pathToFileURL(js).href)
  const font = (pkg, file) => pathToFileURL(require.resolve(`${pkg}/files/${file}`)).href
  const rows = SIZES.flatMap((px) =>
    WEIGHTS.flatMap((wt) =>
      NAMES.map(
        (name) =>
          `<div class="row" style="font-size:${px}px;font-weight:${wt}" data-px="${px}" data-wt="${wt}" data-name="${name}"><p class="with">Put two electrons<i class="bl"></i> in ${orbHtml(name, wt)} now.</p><p class="without">Put two electrons<i class="bl"></i> in it now.</p></div>`,
      ),
    ),
  )
  const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:'Nunito Variable';font-weight:200 1000;src:url("${font('@fontsource-variable/nunito', 'nunito-latin-wght-normal.woff2')}") format('woff2-variations')}
${css}
body{margin:12px;background:#cfebdb;color:#3a3358;font-family:'Nunito Variable';font-weight:600}
.row{display:flex;gap:24px;align-items:flex-start;margin:0 0 4px}
p{margin:0;white-space:nowrap;outline:1px dotted rgba(58,51,88,.25)}
.bl{display:inline-block;width:0;height:0;vertical-align:baseline}
</style><div class="kit">${rows.join('')}</div>`
  const file = join(dir, 'page.html')
  writeFileSync(file, html)
  return pathToFileURL(file).href
}

/** Runs in the page: every row's measurements. */
function measure() {
  const bottom = (el) => el.getBoundingClientRect().bottom
  const mark = (host) => {
    const m = document.createElement('i')
    m.className = 'bl'
    host.append(m)
    return m
  }
  return [...document.querySelectorAll('.row')].map((row) => {
    const withP = row.querySelector('.with')
    const withoutP = row.querySelector('.without')
    const orb = withP.querySelector('.mo-orb')
    const text = bottom(withP.querySelector('.bl'))
    const l = orb.querySelector('.mo-orb-l')
    const drawn = l.tagName.toLowerCase() === 'svg' && l.textContent === ''
    // the svg's y = 0 is the glyph's baseline; a text letter (before D1) gets the marker
    const letter = drawn ? l.getScreenCTM().f : bottom(mark(l))
    const sub = bottom(mark(orb.querySelector('sub')))
    const sup = orb.querySelector('sup')
    const star = sup.textContent ? bottom(mark(sup)) : null
    return {
      px: Number(row.dataset.px),
      wt: Number(row.dataset.wt),
      name: row.dataset.name,
      drawn,
      letterOff: +(letter - text).toFixed(2),
      lineWith: +withP.getBoundingClientRect().height.toFixed(2),
      lineWithout: +withoutP.getBoundingClientRect().height.toFixed(2),
      subDrop: +(sub - text).toFixed(2),
      starOverSub: star === null ? null : +(sub - star).toFixed(2),
    }
  })
}

function problems(rows) {
  const out = []
  for (const r of rows) {
    const at = `${r.name} at ${r.px} px, weight ${r.wt}`
    if (!r.drawn) out.push(`${at}: the letter is not the drawn svg, so a system font sets it. orbHtml must draw it with greekSvg`)
    if (Math.abs(r.letterOff) > TOL) out.push(`${at}: the letter's baseline is ${r.letterOff} px from the sentence's. Keep .mo-orb-l inline with no vertical-align or grid in kit.css`)
    if (Math.abs(r.lineWith - r.lineWithout) > TOL) out.push(`${at}: the line is ${r.lineWith} px tall, ${r.lineWithout} px without the orbital name. Move the star and subscript with position: relative, not vertical-align or margins`)
    if (!(r.subDrop > 0)) out.push(`${at}: the subscript's baseline is not below the sentence's (${r.subDrop} px). Raise the top offset of .mo-orb-ix > sub in kit.css`)
    if (r.starOverSub !== null && !(r.starOverSub > 0.3 * r.px)) out.push(`${at}: the star is not above the subscript (${r.starOverSub} px). Make the top offset of .mo-orb-ix > sup more negative in kit.css`)
  }
  return out
}

const args = process.argv.slice(2)
const out = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--before')
const before = args.includes('--before') ? args[args.indexOf('--before') + 1] : null
if (!out) {
  console.error('usage: node scripts/check-orb.mjs <out.png> [--before <git ref>]')
  process.exit(2)
}

await acquireLock()
let failed = false
try {
  const s = await launch({ size: 'desktop', scale: 2 })
  try {
    if (before) {
      await s.page.goto(await page(before))
      await s.page.evaluate(() => document.fonts.ready)
      const rows = await s.page.evaluate(measure)
      console.log(`before (${before}):`)
      for (const r of rows) console.log('  ' + JSON.stringify(r))
      await s.page.screenshot({ path: out.replace(/\.png$/, '-before.png'), fullPage: true })
    }
    await s.page.goto(await page(null))
    await s.page.evaluate(() => document.fonts.ready)
    if (!(await s.page.evaluate(() => document.fonts.check("600 17px 'Nunito Variable'")))) throw new Error('Nunito did not load')
    const rows = await s.page.evaluate(measure)
    console.log('now:')
    for (const r of rows) console.log('  ' + JSON.stringify(r))
    await s.page.screenshot({ path: out, fullPage: true })
    const found = problems(rows)
    for (const p of found) console.log(`FAIL ${p}`)
    failed = found.length > 0
    console.log(failed ? `check-orb: ${found.length} problems` : `check-orb: ok, ${rows.length} names measured; ${out}`)
  } finally {
    await s.close()
  }
} finally {
  releaseLock()
}
process.exit(failed ? 1 : 0)
