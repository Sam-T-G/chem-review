'use dom'
// The molecular orbital (MO) module as one component, written with web tech like the Lewis module. On the
// web it renders in place; in the iOS and Android apps Expo runs it inside a web view, and the props below
// cross over to it as plain data and async calls.
// W0 hooks (2026-11-26): the props are the contract. W4a (2026-11-27): registerFonts from the kit, kit.css then
// mo.css, and mount(), following src/modules/lewis/LewisModule.tsx.
import { useEffect, useRef } from 'react'

import { registerFonts } from '../../kit/font'
// the kit's sheet first, so this module's own rules win a tie (src/kit/kit.css)
import '../../kit/kit.css'
import './mo.css'
import type { Feel, Mode } from './contract'
import { mount } from './ui/mount'

interface Props {
  /** The tab the module opens in. */
  start: Mode
  /** The saved ids the app already has (the grammar is in saved.ts, from W4a). */
  solved: string[]
  /** Called with every finished id each time one more is finished. */
  onSolved: (ids: string[]) => Promise<void>
  /** Where the student was last time: any JSON value the module saved, or null. The module checks its shape. */
  place: unknown
  /** Called with the place to save. The last one saved wins. */
  onPlace: (place: unknown) => Promise<void>
  /** Back to the app's list of modules. */
  onExit: () => Promise<void>
  /** Something happened that a phone can answer with a tap of its motor. */
  onFeel: (kind: Feel) => Promise<void>
  dom?: import('expo/dom').DOMProps
}

export default function MoModule({ start, solved, onSolved, place, onPlace, onExit, onFeel }: Props) {
  const root = useRef<HTMLDivElement>(null)
  // the latest callbacks, without remounting the module when the parent re-renders
  const calls = useRef({ onSolved, onPlace, onExit, onFeel })
  useEffect(() => {
    calls.current = { onSolved, onPlace, onExit, onFeel }
  })
  // props are frozen at mount (MD3)
  const first = useRef({ start, solved, place })

  useEffect(() => {
    if (!root.current) return
    registerFonts()
    return mount(root.current, {
      start: first.current.start,
      solved: first.current.solved,
      place: first.current.place,
      onSolved: (ids) => void calls.current.onSolved(ids),
      onPlace: (p) => void calls.current.onPlace(p),
      onExit: () => void calls.current.onExit(),
      onFeel: (kind) => void calls.current.onFeel(kind),
    })
  }, [])

  return <div ref={root} />
}
