// The diagram part (W4b, M-DIAG): the board host's SVG diagram, layer.ts, hits.ts and input, and the `__mo.diagram()`
// reader. W4a stub: the name and the host are final (plug.ts); M-DIAG fills mount and the readers in this file.
import { definePart } from '../plug'

export const diagramPart = definePart({
  id: 'diagram',
  host: 'board',
  mount: () => undefined,
  diagram: () => null,
})
