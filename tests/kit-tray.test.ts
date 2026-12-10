// The MO rethink's package R1 (plan/rethink/DIRECTION.md §3, §6): the CSS tray (src/kit/tray.ts and .mb-tray3d in
// kit.css) against the Lewis 3D tray it copies, the sky's page option, the new color tokens against their Lewis
// sources, and the Lewis rules R1 moved into kit.css.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { curveOf } from '../src/kit/motion'
import { SKY_BUBBLES, skyHtml } from '../src/kit/sky'
import { farNearRatio, pivotPose, setTrayPose, TRAY, trayHtml, trayPerspective, trayPose, trayTransform, viewPose } from '../src/kit/tray'
import { color, cssVars, motion } from '../src/theme/tokens'

const ROOT = join(__dirname, '..')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')
const scene = read('src/modules/lewis/scene.ts')
const styles = read('src/modules/lewis/styles.css')
const kit = read('src/kit/kit.css')

/** The text of kit.css from a section's heading to the next section heading. */
const section = (title: string) => {
  const start = kit.indexOf(`/* ---------------------------------------------------------------- ${title}`)
  expect(start, title).toBeGreaterThan(-1)
  const next = kit.indexOf('/* ----------------------------------------------------------------', start + 10)
  return kit.slice(start, next === -1 ? undefined : next)
}
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`
const rgbOf = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

describe('the tray tokens and numbers against the Lewis 3D tray (scene.ts)', () => {
  it('slab, rim and floor are the colors scene.ts gives its tray', () => {
    expect(scene).toMatch(new RegExp(`new THREE\\.MeshStandardMaterial\\(\\{ color: 0x${color.traySlab.slice(1)}, roughness: 0\\.8 \\}\\)`))
    expect(scene).toMatch(new RegExp(`new THREE\\.MeshStandardMaterial\\(\\{ color: 0x${color.trayRim.slice(1)}, roughness: 0\\.55 \\}\\)`))
    expect(scene).toContain(`g.fillStyle = '${color.trayFloor}'`)
    expect([hex(0x8fcdb0), hex(0xb4e2cc), '#d3eede']).toEqual([color.traySlab, color.trayRim, color.trayFloor])
  })
  it("the dots and the inner shadow are scene.ts's floor paint colors", () => {
    expect(scene).toContain(`g.fillStyle = 'rgba(${rgbOf(color.trayDot).join(', ')}, 0.42)'`)
    expect(scene).toContain(`addColorStop(0, 'rgba(${rgbOf(color.trayShade).join(', ')}, 0.22)')`)
  })
  it('skyDeep is the last stop of the Lewis page gradient', () => {
    expect(styles).toContain(`var(--sky) 55%, ${color.skyDeep} 100%)`)
  })
  it('tilt, field of view and dot size are scene.ts numbers', () => {
    expect(scene).toMatch(new RegExp(`^const TILT = ${TRAY.tilt} `, 'm'))
    expect(scene).toContain(`new THREE.PerspectiveCamera(${TRAY.fov}, 1, 0.5, 200)`)
    expect(scene).toContain(`px * ${TRAY.dotRadius}, 0, Math.PI * 2`)
  })
  it('hands every tray and sky token to a module as a CSS variable', () => {
    const vars = cssVars()
    expect([vars['--sky-deep'], vars['--tray-slab'], vars['--tray-rim'], vars['--tray-floor'], vars['--tray-dot'], vars['--tray-shade'], vars['--t-pivot']]).toEqual([
      '#e1e6ff',
      '#8fcdb0',
      '#b4e2cc',
      '#d3eede',
      '#58a886',
      '#3c8264',
      '1250ms',
    ])
  })
})

describe('tray poses', () => {
  it('the diagram view has no transform at all and the atom view has the Lewis tilt, backed off to 0.9', () => {
    expect(trayTransform(0)).toBe('none')
    expect(trayTransform(viewPose('diagram'))).toBe('none')
    expect(trayTransform(1)).toBe('rotateX(19.4806deg) scale(0.9)')
    expect(trayPose(1)).toEqual({ tilt: 19.4806, zoom: 0.9, dots: 1 })
    expect(trayPose(0)).toEqual({ tilt: 0, zoom: 1, dots: 0.28 })
  })
  it('clamps k to 0..1, so a tween that overshoots never tips the tray past either view', () => {
    expect(trayTransform(-0.2)).toBe('none')
    expect(trayPose(1.3)).toEqual(trayPose(1))
  })
  it('moves linearly between the views, so the tween owns the curve', () => {
    expect(trayPose(0.5)).toEqual({ tilt: 9.7403, zoom: 0.95, dots: 0.64 })
    expect(trayTransform(0.5)).toBe('rotateX(9.7403deg) scale(0.95)')
  })
})

describe('the camera', () => {
  it('puts the perspective where a 30° field of view spans the view height', () => {
    expect(trayPerspective(840)).toBeCloseTo(840 / (2 * Math.tan(Math.PI / 12)), 6)
    expect(trayPerspective(1) / 1).toBeCloseTo(1.866, 3)
    // kit.css's default is the same factor, in container-height units
    expect(section('the tray')).toContain('perspective: var(--tray3d-persp, 186.6cqh)')
  })
  it('farNearRatio matches a straight projection of the tilted tray', () => {
    // project the top and bottom edges of a tray 600 px tall, seen by a camera framing 760 px, turned about its middle
    const H = 600
    const V = 760
    const d = trayPerspective(V)
    const a = (TRAY.tilt * 180) / Math.PI
    const rad = (a * Math.PI) / 180
    const zTop = -(H / 2) * TRAY.atomZoom * Math.sin(rad) // the far edge goes away from the viewer
    const zBottom = (H / 2) * TRAY.atomZoom * Math.sin(rad)
    const widthAt = (z: number) => d / (d - z)
    expect(farNearRatio(H, V, 1)).toBeCloseTo(widthAt(zTop) / widthAt(zBottom), 4)
    expect(farNearRatio(H, V, 0)).toBe(1)
    expect(farNearRatio(H, V, 1)).toBeLessThan(1)
  })
})

describe('the pivot', () => {
  const move = curveOf(motion.ease.move)
  it('takes motion.t.pivot on ease.move, from either view to the other', () => {
    expect(pivotPose(0, 'diagram', 'atom')).toBe(0)
    expect(pivotPose(motion.t.pivot, 'diagram', 'atom')).toBe(1)
    expect(pivotPose(motion.t.pivot / 4, 'diagram', 'atom')).toBeCloseTo(move(0.25), 9)
    expect(pivotPose(0, 'atom', 'diagram')).toBe(1)
    expect(pivotPose(motion.t.pivot, 'atom', 'diagram')).toBe(0)
  })
  it('holds its end poses outside the turn and never runs backward inside it', () => {
    expect(pivotPose(-100, 'atom', 'diagram')).toBe(1)
    expect(pivotPose(motion.t.pivot + 500, 'atom', 'diagram')).toBe(0)
    let last = -1
    for (let t = 0; t <= motion.t.pivot; t += 25) {
      const k = pivotPose(t, 'diagram', 'atom')
      expect(k).toBeGreaterThanOrEqual(last)
      last = k
    }
  })
  it('is 1.25 s, the Lewis lift time', () => {
    expect(motion.t.pivot).toBe(1250)
  })
})

describe('trayHtml and setTrayPose', () => {
  it('stacks slab, rim, floor and what stands on the floor inside the turning box, in the diagram view by default', () => {
    const html = trayHtml({ inner: '<b>x</b>' })
    expect(html).toBe(
      '<div class="mb-tray3d" data-view="diagram"><div class="mb-tray3d-turn" style="transform:none">' +
        '<i class="mb-tray3d-slab" aria-hidden="true"></i><i class="mb-tray3d-rim" aria-hidden="true"></i>' +
        '<div class="mb-tray3d-floor" style="--tray3d-dots:0.28" aria-hidden="true"></div>' +
        '<div class="mb-tray3d-on"><b>x</b></div></div></div>',
    )
  })
  it('draws the atom view with the tilt and full dots', () => {
    const html = trayHtml({ view: 'atom' })
    expect(html).toContain('data-view="atom"')
    expect(html).toContain('style="transform:rotateX(19.4806deg) scale(0.9)"')
    expect(html).toContain('--tray3d-dots:1"')
    expect(html).toContain('<div class="mb-tray3d-on"></div>')
  })
  it('writes one pose onto a mounted tray', () => {
    const turn = { style: { transform: '' } }
    const props: Record<string, string> = {}
    const floor = { style: { setProperty: (k: string, v: string) => (props[k] = v) } }
    const tray = {
      dataset: {} as Record<string, string>,
      querySelector: (sel: string) => (sel === '.mb-tray3d-turn' ? turn : sel === '.mb-tray3d-floor' ? floor : null),
    }
    setTrayPose(tray as unknown as HTMLElement, 0.5)
    expect([turn.style.transform, props['--tray3d-dots'], tray.dataset.view]).toEqual(['rotateX(9.7403deg) scale(0.95)', '0.64', 'atom'])
    setTrayPose(tray as unknown as HTMLElement, 0)
    expect([turn.style.transform, props['--tray3d-dots'], tray.dataset.view]).toEqual(['none', '0.28', 'diagram'])
  })
})

describe('the tray and sky CSS', () => {
  const tray = section('the tray')
  const sky = section('the sky for a module page')
  it('uses token colors only: no hex, rgb() or hsl() in the R1 blocks', () => {
    for (const block of [tray, sky]) {
      const rules = block.replace(/\/\*[\s\S]*?\*\//g, '')
      expect(rules).not.toMatch(/#[0-9a-f]{3,8}\b/i)
      expect(rules).not.toMatch(/\b(rgba?|hsla?)\(/)
      for (const [, name] of rules.matchAll(/var\(--([a-z0-9-]+)/g)) {
        if (name!.startsWith('tray3d-')) continue
        expect(Object.keys(cssVars()), name).toContain(`--${name}`)
      }
    }
  })
  it('gives the tray no animation or transition of its own, so Still and reduced motion see only the pose', () => {
    const rules = tray.replace(/\/\*[\s\S]*?\*\//g, '')
    expect(rules).not.toMatch(/\b(animation|transition)\s*:/)
  })
  it('stills the sky under fx-still: no cloud drifts and no bubble rises', () => {
    expect(sky).toContain('.kit.fx-still .mb-sky i { animation: none; }')
    expect(sky).toContain('.kit.fx-still .mb-bub { display: none; }')
  })
  it('names no geometry variable the same as a color token', () => {
    for (const [, name] of tray.matchAll(/--(tray3d-[a-z-]+)/g)) expect(Object.keys(cssVars())).not.toContain(`--${name}`)
  })
})

describe('skyHtml', () => {
  // the markup as K2 wrote it (src/kit/sky.ts before R1), which Lewis's root still gets
  const k2 = `<div class="mb-sky" aria-hidden="true"><i class="mb-blob"></i><i class="mb-blob"></i><i class="mb-blob"></i>${[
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
  it('gives Lewis the same markup as before', () => {
    expect(skyHtml()).toBe(k2)
    expect(SKY_BUBBLES).toHaveLength(7)
  })
  it('adds the page background with `page`', () => {
    expect(skyHtml({ page: true })).toBe(k2.replace('class="mb-sky"', 'class="mb-sky is-page"'))
  })
})

describe('the Lewis stage rules moved into kit.css (R1, KIT3)', () => {
  // each base rule R1 moved, as it opens in kit.css; none may come back to styles.css as an .mb rule
  const moved = [
    'mb-back {',
    'mb-modes, .kit .mb-views {',
    'mb-center {',
    'mb-ledger {',
    'mb-tile {',
    'mb-checkbar {',
    'mb-chk {',
    'mb-bead {',
    'mb-panel {',
    'mb-head {',
    'mb-bubbles {',
    'mb-formula {',
    'mb-name {',
    'mb-crew {',
    'mb-rail {',
    'mb-rail-step {',
    'mb-rail-dot {',
    'mb-rail-label {',
    'mb-scroll {',
    'mb-title {',
    'mb-body {',
    'mb-foot {',
  ]
  it('each rule is in kit.css under .kit and gone from styles.css', () => {
    const stage = section('the Lewis stage')
    for (const r of moved) {
      expect(stage, r).toContain(`.kit .${r}`)
      // only the base rule leaves: the container rules that place the counter under the Lewis top bar stay, indented
      expect(styles.split('\n').some((line) => line.startsWith(`.mb .${r}`)), r).toBe(false)
    }
  })
  it('their keyframes are defined once, in kit.css', () => {
    for (const k of ['mb-hop', 'mb-yes', 'mb-tick', 'mb-bob', 'mb-sway', 'mb-glow', 'mb-tip']) {
      expect(kit.match(new RegExp(`@keyframes ${k} `, 'g')), k).toHaveLength(1)
      expect(styles, k).not.toContain(`@keyframes ${k} `)
    }
  })
  it('come after every other kit rule, so a Lewis rule they beat on order before still loses to them', () => {
    const stage = kit.indexOf('/* ---------------------------------------------------------------- the Lewis stage')
    for (const earlier of ['.kit .is-new {', '.kit .mb-btn-main {', '.kit .mb-fb {', '.kit .mo-spark {']) expect(kit.indexOf(earlier), earlier).toBeLessThan(stage)
  })
})
