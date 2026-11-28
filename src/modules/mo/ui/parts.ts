// The five W4b parts, in the order the mount asks them (plug.ts `Part`). The lead keeps this list; a package fills
// its own part file and never edits this one or ui/mount.ts.
import { diagramPart } from '../diagram/part'
import { foundPart } from '../foundations/part'
import { shape3dPart } from '../orbital3d/part'
import type { Part } from '../plug'
import { termsPart } from '../terms'
import { guidedPart } from './panel'

/** Screen first: a foundations screen's cue wins over the guided panel's while it is open. */
export const PARTS: readonly Part[] = [foundPart, diagramPart, guidedPart, shape3dPart, termsPart]
