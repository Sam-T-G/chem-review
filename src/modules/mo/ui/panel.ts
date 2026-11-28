// The guided part (W4b, M-GUIDED): the panel HTML per step from words.ts, the cue (cue.ts), the check strip and the
// step shots. W4a stub: the name is final (plug.ts). Until M-GUIDED, the panel shows the lesson list placeholder
// that ui/mount.ts paints, and every reader answers null.
import { definePart } from '../plug'

export const guidedPart = definePart({
  id: 'guided',
  host: null,
  mount: () => undefined,
  cue: () => null,
  cueFrame: () => null,
  checks: () => null,
})
