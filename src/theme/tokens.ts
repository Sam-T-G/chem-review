// The app's palette, radii and type, in one place. The native shell reads these directly; web
// modules get the colors as CSS variables through cssVars().
//
// The look carries over from Sam's physics sims: blueberry-milk sky, mint board, grape controls,
// butter electrons, strawberry for mistakes. Nunito for reading, Fredoka for titles and numbers.

export const color = {
  sky: '#e9e7ff',
  sky2: '#f7eaf5',
  paper: '#fffdfb',
  tint: '#f4f1ff',
  tint2: '#e6e1fa',
  ink: '#3a3358',
  ink2: '#5f577f', // 6.4:1 on paper
  inkDim: '#9a93b8',
  grape: '#7467c2',
  grapeDeep: '#5a4daa',
  butter: '#ffd15c',
  butterSoft: '#fff1c4',
  butterLine: '#f3da8c',
  butterDeep: '#8a5a00',
  mint: '#cfebdb',
  mintSoft: '#e6f6ed',
  mintLine: '#bfe3cf',
  mintDeep: '#256b48',
  straw: '#ff8fa3',
  strawSoft: '#fff0f2',
  strawLine: '#ffcdd6',
  strawDeep: '#b9324f',
  blueSoft: '#e6edff',
  blueDeep: '#2f4fb0',
  // the darker edge a raised control sits on (it sinks onto it when pressed)
  grapeLip: '#40357f',
  paperLip: '#d5cdf0',
  butterLip: '#e3b63c',
  mintLip: '#9bd0b4',
  // soft clouds of color that drift behind the board
  skyRose: '#ffd6e6',
  skyBlue: '#cbd9ff',
  // the far corner of the page background (the Lewis .mb gradient's last stop, styles.css)
  skyDeep: '#e1e6ff',
  // The board's tray, copied from the Lewis 3D tray in src/modules/lewis/scene.ts (MO rethink R1,
  // plan/rethink/DIRECTION.md §3.1): slab 0x8fcdb0, raised rim 0xb4e2cc, floor #d3eede, the floor's dots
  // rgba(88, 168, 134, 0.42) and its inner shadow rgba(60, 130, 100, …). The CSS tray is .mb-tray3d in kit.css.
  traySlab: '#8fcdb0',
  trayRim: '#b4e2cc',
  trayFloor: '#d3eede',
  trayDot: '#58a886',
  trayShade: '#3c8264',
  // The two signs of a wave or an orbital lobe, for the MO module (DESIGN-SPEC §2.1). Never used on the
  // diagram, chips or anything that is not a wave or a lobe. Plum for + and amber for −: the lead's pick under Sam's
  // 2026-11-30 delegation (D-0048); tests/theme-colors.test.ts pins them and the bars below.
  // Two rules come with them: a butter electron sits only on a full lobe color, never on a soft fill (butter on either
  // soft is about 1.2:1), and a soft fill always carries its + or − in the deep color (under deuteranopia the + soft
  // looks the same as the key-term highlight fill, so the glyph carries the sign there).
  phasePlus: '#a8329a', // 5.77:1 on paper; butter 4.05:1 on it
  phasePlusSoft: '#f6dcf2',
  phasePlusDeep: '#962c86', // + glyph and wave stroke; 5.48:1 on phasePlusSoft, 6.90:1 on paper
  phaseMinus: '#a8661a', // 4.52:1 on paper; butter 3.17:1 on it
  phaseMinusSoft: '#f8e8cc',
  phaseMinusDeep: '#6e420c', // − glyph and wave stroke; 7.11:1 on phaseMinusSoft, 8.46:1 on paper
  // The MO board's material (D-0055): a white frame around a pale lilac field, violet levels, gold electrons in the
  // MOs and violet ones in the atoms. The values are read off the approved pictures (D-0055); the two
  // rims and boardInk are darker so an edge is 3:1 and a label 4.5:1 or more on boardField (tests/mo-board-look.test.ts).
  // Only the MO module reads them.
  boardRim: '#fbf5fa',
  boardRimLip: '#d9cdf0',
  boardField: '#c8baf4',
  boardFieldSoft: '#ddd0f9',
  boardPanel: '#b4a3ea',
  boardShade: '#6b57c4',
  boardInk: '#40366f',
  level: '#523cb5',
  levelTop: '#9486de',
  levelLip: '#43319c',
  gold: '#f3bb3c',
  goldSoft: '#ffdc82',
  goldRim: '#7a5200',
  violet: '#8473d4',
  violetSoft: '#a89aea',
  violetRim: '#40318f',
  // the lobes and orbitals of the approved pictures, plum and amber, shaded and without an outline; their signs stay
  // phasePlusDeep and phaseMinusDeep on a paper disc
  lobePlus: '#a8329a',
  lobePlusSoft: '#d877cc',
  lobePlusShade: '#7c1f72',
  lobeMinus: '#e8872b',
  lobeMinusSoft: '#ffc07a',
  lobeMinusShade: '#c4610f',
} as const

export const radius = { s: 12, m: 18, l: 30, pill: 999 } as const
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const

/** Font family names registered in src/app/_layout.tsx. React Native picks a weight by family name. */
export const font = {
  semi: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extra: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
  // Fredoka is the display face: titles, formulas, big numbers, buttons
  display: 'Fredoka_600SemiBold',
  displayBold: 'Fredoka_700Bold',
} as const

/**
 * Durations, curves, staggers, springs, distances and scales (DESIGN-SPEC §2.4). Every key that names a
 * Lewis value equals it, so Lewis can adopt the tokens later with no visible change; `move` and `nudge`
 * are new. tests/kit-motion.test.ts checks each key against its Lewis source, file and line.
 */
export const motion = {
  /** Durations in ms. */
  // pivot: the board's turn between the atom view and the diagram view (MO rethink M1), Lewis's lift time:
  // scene.ts moves the lift at `speed = 1 / 1.25` per second, eased in and out (its `ease`, the cubic that
  // ease.move draws in CSS)
  t: { press: 120, quick: 180, fade: 200, nudge: 240, slide: 260, pop: 360, enter: 400, celebrate: 520, move: 600, pivot: 1250, confetti: 1300 },
  ease: {
    ease: 'cubic-bezier(0.2, 0.7, 0.2, 1)', // arrivals, slides that end at rest, dims, settles
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)', // pops, chips, payoffs, about 10% overshoot
    move: 'cubic-bezier(0.65, 0, 0.35, 1)', // new: travel between two rest places, swaps, camera, hand travel
    fall: 'cubic-bezier(0.5, 0, 0.9, 0.5)', // departures, lift-offs, the last 90 to 160 ms into an impact
    ripple: 'cubic-bezier(0.33, 1, 0.68, 1)', // the landing ripple only: the CSS form of 1 - (1 - k) ** 3 in src/kit/fx.ts
    // linear: idle loops, the wave sweep cursor, confetti phases only
  },
  /** Staggers in ms between pieces. */
  st: { text: 30, item: 60, fly: 80, cheer: 90, count: 150 },
  /** Springs for src/kit/motion.ts, mass 1: stiffness k and damping c. */
  spring: {
    carry: { k: 600, c: 49 }, // ratio 1.0, no overshoot, about 0.24 s
    snap: { k: 420, c: 24 }, // ratio 0.59, about 10%, about 0.33 s
    bouncy: { k: 190, c: 14 }, // ratio 0.51, about 16%, about 0.57 s (the numbers of the Lewis squash spring)
    soft: { k: 90, c: 15 }, // ratio 0.79, about 2%, about 0.53 s
  },
  /** Distances in px. */
  px: { lift: 2, hop: 6, shake: [-6, 5, -3, 0], nudge: [-3, 2, -1, 0], leanBond: 4, leanMagnet: 6, ride: 40, dragMouse: 6, dragTouch: 8, hysteresis: 6 },
  scale: { press: 0.94, carried: 1.15, hover: 1.1, bankHover: 1.06, pushIn: 1.06 }, // pushIn: desktop only
} as const

const kebab = (name: string) => name.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase()

/**
 * The palette as CSS custom properties (`--grape-deep`, ...), for modules written with web tech, and the
 * motion tokens as `--t-<name>` (ms), `--ease-<name>` and `--st-<name>` (ms). Lewis's own `--ease` and
 * `--spring` live in its stylesheet and are not written here; `--ease-ease` carries the same curve.
 */
export function cssVars(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [name, value] of Object.entries(color)) out[`--${kebab(name)}`] = value
  for (const [name, ms] of Object.entries(motion.t)) out[`--t-${kebab(name)}`] = `${ms}ms`
  for (const [name, curve] of Object.entries(motion.ease)) out[`--ease-${kebab(name)}`] = curve
  for (const [name, ms] of Object.entries(motion.st)) out[`--st-${kebab(name)}`] = `${ms}ms`
  return out
}
