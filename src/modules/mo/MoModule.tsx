'use dom'
// The molecular orbital (MO) module as one component, written with web tech like the Lewis module. On the
// web it renders in place; in the iOS and Android apps Expo runs it inside a web view, and the props below
// cross over to it as plain data and async calls.
// W0 hooks (2026-11-26): the props are the contract; the module renders an empty root. W4a mounts the
// module here (registerFonts from the kit, kit.css then mo.css, and mount()).
import type { Feel, Mode } from './contract'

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

export default function MoModule(_props: Props) {
  return <div className="mo kit" />
}
