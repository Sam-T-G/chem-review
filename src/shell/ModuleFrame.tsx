// The frame a module's route sits in: the page title, the safe area, the saved lists and place, the way back
// and the haptics. The shell never imports a module, so the route passes the module in through render.
// The props are a contract (W0 hooks, 2026-11-26); changing them goes through the lead.
//
// The module opens once every saved list and the place have been read, so it starts with the right things
// finished. When a read fails, the frame reads once more; if that fails too, the module opens anyway with what
// is in memory, and nothing is written over the saved lists until a later read succeeds (D-0040).
import { useRouter } from 'expo-router'
import Head from 'expo-router/head'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { color } from '@/theme/tokens'

import { playFeel, type Feel } from './feel'
import { usePlace, useProgressLists } from './progress'

/** One saved list and the prefix its ids start with. One list may have the empty prefix. */
export interface SavedList {
  id: string
  prefix: string
}

/** What the frame hands the module. */
export interface ModuleFrameArgs {
  /** The saved ids of every list, merged. */
  start: string[]
  /** Files each id under the list whose prefix it starts with. */
  record: (ids: string[]) => void
  /** The saved place: any JSON value, or null when there is none. The module checks its shape. */
  place: unknown
  savePlace: (place: unknown) => void
  onExit: () => Promise<void>
  onFeel: (kind: Feel) => Promise<void>
}

export interface ModuleFrameProps {
  title: string
  description: string
  lists: readonly SavedList[]
  /** The id of the saved place, when the module keeps one. */
  place?: string
  render: (args: ModuleFrameArgs) => ReactNode
}

export function ModuleFrame({ title, description, lists, place: placeId, render }: ModuleFrameProps) {
  const router = useRouter()
  const saved = useProgressLists(lists)
  const place = usePlace(placeId)
  const onExit = useCallback(async () => {
    if (router.canGoBack()) router.back()
    else router.replace('/')
  }, [router])

  // once no read is still running and one has failed: one more read of each, then open with what is in memory
  const failed = saved.failed || place.failed
  const settled = saved.settled && place.settled
  const retried = useRef(false)
  const [gaveUp, setGaveUp] = useState(false)
  const { retry: retryLists } = saved
  const { retry: retryPlace } = place
  useEffect(() => {
    if (!failed || !settled || retried.current) return
    retried.current = true
    void Promise.all([retryLists(), retryPlace()]).then(() => setGaveUp(true))
  }, [failed, settled, retryLists, retryPlace])
  const open = (saved.ready && place.ready) || gaveUp

  return (
    <View style={styles.page}>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
      </Head>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        {open && render({ start: saved.start, record: saved.record, place: place.place, savePlace: place.savePlace, onExit, onFeel: playFeel })}
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.sky },
  safe: { flex: 1 },
})
