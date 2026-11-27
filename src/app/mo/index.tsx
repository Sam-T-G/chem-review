import { useCallback, useState } from 'react'

import MoModule from '@/modules/mo/MoModule'
import { PLACE_ID, SAVED_LIST, type Mode } from '@/modules/mo/contract'
import { ModuleFrame, type ModuleFrameArgs } from '@/shell/ModuleFrame'
import { color } from '@/theme/tokens'

const DOM = { scrollEnabled: false, bounces: false, style: { flex: 1, backgroundColor: color.sky } } as const
const LISTS = [{ id: SAVED_LIST, prefix: '' }] as const

/** The module with what it starts from. Its props never change after it opens: in the native apps every
 *  changed prop is sent across to the web view again. */
function Board({ start, args }: { start: Mode; args: ModuleFrameArgs }) {
  const [first] = useState(() => ({ solved: args.start, place: args.place }))
  const { record, savePlace, onExit, onFeel } = args
  const onSolved = useCallback(async (ids: string[]) => record(ids), [record])
  const onPlace = useCallback(async (place: unknown) => savePlace(place), [savePlace])
  return <MoModule dom={DOM} start={start} solved={first.solved} place={first.place} onSolved={onSolved} onPlace={onPlace} onExit={onExit} onFeel={onFeel} />
}

/** The MO module on one of its four tabs. All four routes share one saved list and one saved place. */
export function MoScreen({ start, title, description }: { start: Mode; title: string; description: string }) {
  return <ModuleFrame title={title} description={description} lists={LISTS} place={PLACE_ID} render={(args) => <Board start={start} args={args} />} />
}

export default function MoRoute() {
  return (
    <MoScreen
      start="lessons"
      title="Molecular orbitals"
      description="Build molecular orbital (MO) diagrams for two-atom molecules and ions, one skill per lesson."
    />
  )
}
