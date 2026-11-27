// The glow and the pointing hand on the next action (D-0024, D-0026). W0 stub: K2 (W3) builds the factory
// from the Lewis module's cue loop; target(now) says what to glow and where the hand goes. With sleep on,
// the loop stops scheduling frames while nothing glows.
function notBuilt(): never {
  throw new Error('not built')
}

export function createCue(_opts: { layer: HTMLElement; target: (now: number) => unknown; sleep: boolean; busy?: () => boolean }): never {
  return notBuilt()
}
