// The motion kit: springs on one shared ticker, busy, the motion tier (full, lite, still) and the ?fx=
// reader, the HUD, and throttleFeel. W0 stub: K-MOTION (W3) builds it and names the rest of its exports.
function notBuilt(): never {
  throw new Error('not built')
}

/** Passes one haptic per gap and drops a later one. */
export function throttleFeel<K extends string>(_onFeel: (kind: K) => void, _gapMs: number): (kind: K) => void {
  return notBuilt()
}
