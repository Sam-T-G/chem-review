// The foundations part (W4b, M-FOUND): the L0 to L2 and L6 screens in the screen host (foundations.md §0.1, §4),
// their cue (foundations.md §6) and their shots. W4a stub: the name and the host are final (plug.ts).
import { definePart } from '../plug'

export const foundPart = definePart({
  id: 'found',
  host: 'screen',
  mount: () => undefined,
  cue: () => null,
  cueFrame: () => null,
})
