// The five W4b parts, in the order the mount asks them (plug.ts `Part`). The lead keeps this list; a package fills
// its own part file and never edits this one or ui/mount.ts.
import { diagramPart } from '../diagram/part'
import { foundPart } from '../foundations/part'
import { mapPart } from '../map/part'
import { shape3dPart } from '../orbital3d/part'
import type { Part } from '../plug'
import { practicePart } from '../practice/part'
import { termsPart } from '../terms'
import { guidedPart } from './panel'

/** Screen first: a foundations screen's cue wins over the guided panel's while it is open. W5's map comes after the
 *  guided part, so on the map and the done screen its paint lands last (M-MAP; lead brief 2026-11-28). */
/** M-PRACTICE (W5): practice last, so on the Practice tab its paint lands after the others stand down. */
export const PARTS: readonly Part[] = [foundPart, diagramPart, guidedPart, shape3dPart, termsPart, mapPart, practicePart]
