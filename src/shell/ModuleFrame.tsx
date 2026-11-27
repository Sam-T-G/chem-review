// The frame a module's route sits in: the page title, the safe area, the saved lists and place, the way
// back and the haptics. The shell never imports a module, so the route passes the module in through render.
// W0 hooks (2026-11-26): the props are the contract. The body is a stub: it reads and saves nothing and
// plays no haptic. P-PROG (W1) wires useProgressLists, usePlace and feel.ts, waits for both to load, and
// retries a failed read once.
import { useRouter } from 'expo-router'
import Head from 'expo-router/head'
import { useCallback, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { color } from '@/theme/tokens'

import type { Feel } from './feel'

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

const NONE: string[] = []

export function ModuleFrame({ title, description, render }: ModuleFrameProps) {
  const router = useRouter()
  const record = useCallback((_ids: string[]) => {}, [])
  const savePlace = useCallback((_place: unknown) => {}, [])
  const onExit = useCallback(async () => {
    if (router.canGoBack()) router.back()
    else router.replace('/')
  }, [router])
  const onFeel = useCallback(async (_kind: Feel) => {}, [])

  return (
    <View style={styles.page}>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
      </Head>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        {render({ start: NONE, record, place: null, savePlace, onExit, onFeel })}
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.sky },
  safe: { flex: 1 },
})
