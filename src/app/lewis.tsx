import { useCallback, useState } from 'react'

import LewisModule from '@/modules/lewis/LewisModule'
import { PART_IDS, type Mode } from '@/modules/lewis/contract'
import { ModuleFrame, type ModuleFrameArgs } from '@/shell/ModuleFrame'
import { color } from '@/theme/tokens'

const DOM = { scrollEnabled: false, bounces: false, style: { flex: 1, backgroundColor: color.sky } } as const

/** The three saved lists: guided problems under 'lewis', shapes under 'shapes', exercises under 'exercises'.
 *  The module gets them as one list and reports them as one, and the prefix of an id says which list it
 *  belongs to (D-0031). */
const LISTS = [
  { id: 'lewis', prefix: '' },
  { id: 'shapes', prefix: PART_IDS.shapes },
  { id: 'exercises', prefix: PART_IDS.exercise },
] as const

/** The module with the progress it starts from. Its props never change after it opens: in the
 *  native apps every changed prop is sent across to the web view again. */
function Board({ mode, args }: { mode: Mode; args: ModuleFrameArgs }) {
  const [solved] = useState(args.start)
  const { record, onExit, onFeel } = args
  const onSolved = useCallback(async (ids: string[]) => record(ids), [record])
  return <LewisModule dom={DOM} start={mode} solved={solved} onSolved={onSolved} onExit={onExit} onFeel={onFeel} />
}

/** The module on one of its three screens, inside the shell's frame, which waits for the saved lists so the
 *  module opens with the right molecules ticked. */
export function LewisScreen({ mode, title, description }: { mode: Mode; title: string; description: string }) {
  return <ModuleFrame title={title} description={description} lists={LISTS} render={(args) => <Board mode={mode} args={args} />} />
}

export default function LewisRoute() {
  return (
    <LewisScreen
      mode="guided"
      title="Lewis structures and shapes"
      description="Build Lewis structures on a 3D board: count the valence electrons, place the atoms, bond them, check every atom, then see the molecule's 3D shape."
    />
  )
}

