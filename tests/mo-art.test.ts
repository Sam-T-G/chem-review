// The rendered MO art (D-0055): the files on disk match the lists the render scripts wrote, and stay light.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

type Size = [number, number]
type Scene = { size: { desk: Size; phone: Size }; objects: { kind: string; x: number; y: number }[] }

const ART = join(__dirname, '..', 'src', 'modules', 'mo', 'art')
const scenes = JSON.parse(readFileSync(join(ART, 'map', 'scenes.json'), 'utf8')) as Record<string, Scene>
const pieces = JSON.parse(readFileSync(join(ART, 'pieces', 'pieces.json'), 'utf8')) as Record<string, { px: Size }>
const scene = (name: string): Scene => {
  const s = scenes[name]
  if (!s) throw new Error(`scenes.json has no ${name}`)
  return s
}
const LIMIT_KB = { desk: 250, phone: 100 } as const
const webps = (dir: string) => readdirSync(join(ART, dir)).filter((f) => f.endsWith('.webp')).sort()

/** The canvas size of a WebP with transparency, from its VP8X header (bytes 24 to 29, each stored as size - 1). */
function webpSize(file: string): Size {
  const b = readFileSync(file)
  expect(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 16), file).toBe('RIFFWEBPVP8X')
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
}

describe('MO map pictures', () => {
  const names = [...Array.from({ length: 15 }, (_, i) => `L${i}`), 'L14-empty']

  it('scenes.json lists L0 to L14 and the empty L14 cabinet, and no file is unlisted', () => {
    expect(Object.keys(scenes)).toEqual(names)
    expect(webps('map')).toEqual(names.flatMap((n) => [`${n}-desk.webp`, `${n}-phone.webp`]).sort())
  })

  for (const name of names)
    for (const at of ['desk', 'phone'] as const)
      it(`${name} ${at}: the listed pixel size, at most ${LIMIT_KB[at]} KB`, () => {
        const file = join(ART, 'map', `${name}-${at}.webp`)
        expect(existsSync(file)).toBe(true)
        expect(webpSize(file)).toEqual(scene(name).size[at])
        expect(readFileSync(file).length).toBeLessThanOrEqual(LIMIT_KB[at] * 1024)
      })

  it('every picture lists what it shows, inside its frame', () => {
    for (const [name, s] of Object.entries(scenes)) {
      expect(s.objects.length, name).toBeGreaterThan(0)
      for (const o of s.objects)
        for (const v of [o.x, o.y]) {
          expect(v, `${name} ${o.kind}`).toBeGreaterThanOrEqual(0)
          expect(v, `${name} ${o.kind}`).toBeLessThanOrEqual(1)
        }
    }
  })

  it('the empty L14 cabinet lines up with the full one: same size, same cells, no atoms', () => {
    const cells = (n: string) => scene(n).objects.filter((o) => o.kind === 'cell')
    expect(scene('L14-empty').size).toEqual(scene('L14').size)
    expect(cells('L14-empty')).toEqual(cells('L14'))
    expect(cells('L14')).toHaveLength(10)
    expect(scene('L14-empty').objects.map((o) => o.kind)).not.toContain('atom')
  })
})

describe('MO lesson board pieces', () => {
  it('pieces.json and the files match, with a ball for each atom H to Ne', () => {
    expect(webps('pieces')).toEqual(Object.keys(pieces).map((n) => `${n}.webp`).sort())
    for (const el of ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne']) expect(Object.keys(pieces)).toContain(`atom-${el}`)
  })

  for (const [name, p] of Object.entries(pieces))
    it(`${name}: the listed pixel size`, () => expect(webpSize(join(ART, 'pieces', `${name}.webp`))).toEqual(p.px))
})
