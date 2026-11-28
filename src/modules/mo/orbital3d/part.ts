// The 3D shape part (W4b, M-3D): the orbital-shape card in the sheet host, loaded by dynamic import() (platform.md
// §7), and the `__mo.shape()` reader. W4a stub: the name and the host are final (plug.ts).
import { definePart } from '../plug'

export const shape3dPart = definePart({
  id: 'shape3d',
  host: 'sheet',
  mount: () => undefined,
  shape: () => null,
})
