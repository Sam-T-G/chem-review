// The map pictures (D-0054, D-0055): real 3D renders, one per lesson L0 to L14 at two sizes, and scenes.json, the list of
// the objects each one is rendered from. The render script writes both from one scene file, so nothing here is typed by
// hand. L14-empty is L14's cabinet with no atoms, from the same camera (map/picture.ts shows the finished cells of
// L14 over it). Pure: addresses and data only. The bundler puts the site's base path in each address, and gives an
// image as an address or as { uri, width, height } (installed @expo/metro-config 58, asset-transformer.js).
import L0Desk from './map/L0-desk.webp'
import L0Phone from './map/L0-phone.webp'
import L1Desk from './map/L1-desk.webp'
import L1Phone from './map/L1-phone.webp'
import L2Desk from './map/L2-desk.webp'
import L2Phone from './map/L2-phone.webp'
import L3Desk from './map/L3-desk.webp'
import L3Phone from './map/L3-phone.webp'
import L4Desk from './map/L4-desk.webp'
import L4Phone from './map/L4-phone.webp'
import L5Desk from './map/L5-desk.webp'
import L5Phone from './map/L5-phone.webp'
import L6Desk from './map/L6-desk.webp'
import L6Phone from './map/L6-phone.webp'
import L7Desk from './map/L7-desk.webp'
import L7Phone from './map/L7-phone.webp'
import L8Desk from './map/L8-desk.webp'
import L8Phone from './map/L8-phone.webp'
import L9Desk from './map/L9-desk.webp'
import L9Phone from './map/L9-phone.webp'
import L10Desk from './map/L10-desk.webp'
import L10Phone from './map/L10-phone.webp'
import L11Desk from './map/L11-desk.webp'
import L11Phone from './map/L11-phone.webp'
import L12Desk from './map/L12-desk.webp'
import L12Phone from './map/L12-phone.webp'
import L13Desk from './map/L13-desk.webp'
import L13Phone from './map/L13-phone.webp'
import L14Desk from './map/L14-desk.webp'
import L14Phone from './map/L14-phone.webp'
import L14emptyDesk from './map/L14-empty-desk.webp'
import L14emptyPhone from './map/L14-empty-phone.webp'
import scenes from './map/scenes.json'

/** `desk`: the large file, for a wide page. `phone`: the small one. */
export type ArtSize = 'desk' | 'phone'
export type ArtId = keyof typeof ART
/** One thing a picture shows. x, y, w, h and r are fractions of the image, y down; `height` is the scene's own height,
 *  the same for pieces at one energy; x and y are an object's middle (units: scripts/art/mo/README.md). `placed` says an
 *  electron stands in a box or on a level, and `html` marks a label the page draws over the image. */
export type SceneObject = { kind: string; x: number; y: number; w?: number; h?: number; r?: number; height?: number; el?: string; up?: boolean; phase?: number; sign?: string; text?: string; html?: boolean; pair?: string; placed?: boolean }
export type Scene = {
  size: Record<ArtSize, number[]>
  /** The subject without its shadow: left, top, right, bottom, as fractions of the image. */
  box: Record<ArtSize, number[]>
  /** Where each level's HTML label goes, as fractions of the image. */
  labels: Record<ArtSize, Record<string, number[]>>
  objects: SceneObject[]
}

const ART = {
  L0: { desk: L0Desk, phone: L0Phone },
  L1: { desk: L1Desk, phone: L1Phone },
  L2: { desk: L2Desk, phone: L2Phone },
  L3: { desk: L3Desk, phone: L3Phone },
  L4: { desk: L4Desk, phone: L4Phone },
  L5: { desk: L5Desk, phone: L5Phone },
  L6: { desk: L6Desk, phone: L6Phone },
  L7: { desk: L7Desk, phone: L7Phone },
  L8: { desk: L8Desk, phone: L8Phone },
  L9: { desk: L9Desk, phone: L9Phone },
  L10: { desk: L10Desk, phone: L10Phone },
  L11: { desk: L11Desk, phone: L11Phone },
  L12: { desk: L12Desk, phone: L12Phone },
  L13: { desk: L13Desk, phone: L13Phone },
  L14: { desk: L14Desk, phone: L14Phone },
  'L14-empty': { desk: L14emptyDesk, phone: L14emptyPhone },
} as const

export const mapArt = (id: ArtId, size: ArtSize): string => {
  const a = ART[id][size]
  return typeof a === 'string' ? a : a.uri
}
export const SCENES = scenes as unknown as Record<string, Scene>
