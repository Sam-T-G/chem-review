// The haptics a module may ask the phone for. A module's contract.ts declares its own union, and the route
// passes onFeel across, so tsc fails at the route when a module asks for a kind the shell cannot play.
// W0 hooks (2026-11-26): the type only. P-PROG (W1) adds the player: land Light, bond Medium, refuse
// Warning, done Success, tick a selection tap.
export type Feel = 'land' | 'bond' | 'refuse' | 'done' | 'tick'
