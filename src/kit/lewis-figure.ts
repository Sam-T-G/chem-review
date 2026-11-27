// The flat Lewis drawing as plain data in, SVG markup out, so the MO module can show O2's Lewis structure
// beside its MO diagram. W0 stub: K2 (W3) moves it from the Lewis module's ui.ts; the drawing's data
// (atoms as ball symbols with their radius, bond orders, lone electrons, formal charges) comes in from
// the module, because the kit imports nothing from src/chem/.
function notBuilt(): never {
  throw new Error('not built')
}

export function lewisFigure(..._args: unknown[]): string {
  return notBuilt()
}
export function lewisGroup(..._args: unknown[]): string {
  return notBuilt()
}
