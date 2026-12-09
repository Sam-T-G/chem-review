// Which problems are finished, per module, and where a module's student was. Saved on the device (AsyncStorage
// on iOS and Android, local storage on the web), so it is there the next time the app opens.
//
// One shared store: the home screen stays mounted while a module is open, so when the module records a
// finished problem the home screen's card has to hear about it too. The rules for reading and writing are in
// progressStore.ts (D-0040): nothing is written before the saved value has been read.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { AppState, Platform } from 'react-native'

import { createProgressStore, splitByPrefix, watchPage, type ListEntry, type PlaceEntry } from './progressStore'

const store = createProgressStore(AsyncStorage)

// For the life of the app: on the web, merge what another tab saves and write what is waiting when the page is
// hidden or left (W6-L31, W6-L32); on a phone, write what is waiting when the app leaves the foreground.
if (Platform.OS === 'web') {
  if (typeof window !== 'undefined') watchPage(store, window)
} else {
  AppState.addEventListener('change', (state) => {
    if (state === 'background' || state === 'inactive') void store.flush()
  })
}

const subscribe = store.subscribe

/** Finished problem ids for one module, and a way to record more. `ready` is false until the saved list has
 *  been read; after a failed read it stays false. */
export function useProgress(moduleId: string): { ids: string[]; ready: boolean; record: (ids: string[]) => void } {
  const get = () => store.list(moduleId)
  const entry = useSyncExternalStore(subscribe, get, get)

  useEffect(() => {
    void store.load(moduleId)
  }, [moduleId])

  const record = useCallback(
    (more: string[]) => {
      if (more.length) void store.record(moduleId, more)
    },
    [moduleId],
  )

  return { ids: entry.ids, ready: entry.state === 'read', record }
}

/** The saved lists of several cards, by id, for the home screen: one subscription for any number of cards. */
export function useProgressIds(ids: readonly string[]): Record<string, ListEntry> {
  const key = ids.join('\n')
  const get = () => store.snapshot(ids)
  const entries = useSyncExternalStore(subscribe, get, get)

  useEffect(() => {
    for (const id of key ? key.split('\n') : []) void store.load(id)
  }, [key])

  return useMemo(() => Object.fromEntries((key ? key.split('\n') : []).map((id, i) => [id, entries[i] ?? store.list(id)])), [key, entries])
}

/** Several saved lists read as one: `start` is every saved id, and `record` files each id under the list whose
 *  prefix it starts with (the longest prefix wins; one list may have the empty prefix). `ready` is true once
 *  every list has been read, and `failed` once a read has failed. `retry` reads the failed lists again. */
export function useProgressLists(lists: readonly { id: string; prefix: string }[]): {
  ready: boolean
  failed: boolean
  /** No list is still loading: each one has been read, or its read failed. */
  settled: boolean
  start: string[]
  record: (ids: string[]) => void
  retry: () => Promise<void>
} {
  const key = lists.map((l) => `${l.id}\t${l.prefix}`).join('\n')
  const spec = useMemo(
    () =>
      (key ? key.split('\n') : []).map((line) => {
        const [id = '', prefix = ''] = line.split('\t')
        return { id, prefix }
      }),
    [key],
  )
  const ids = useMemo(() => spec.map((l) => l.id), [spec])
  const get = () => store.snapshot(ids)
  const entries = useSyncExternalStore(subscribe, get, get)

  useEffect(() => {
    for (const id of ids) void store.load(id)
  }, [ids])

  const record = useCallback(
    (more: string[]) => {
      for (const [id, part] of splitByPrefix(spec, more)) void store.record(id, part)
    },
    [spec],
  )
  const retry = useCallback(async () => {
    await Promise.all(ids.map((id) => store.load(id)))
  }, [ids])

  return useMemo(
    () => ({
      ready: entries.every((e) => e.state === 'read'),
      failed: entries.some((e) => e.state === 'unread'),
      settled: entries.every((e) => e.state !== 'loading'),
      start: [...new Set(entries.flatMap((e) => e.ids))],
      record,
      retry,
    }),
    [entries, record, retry],
  )
}

const NO_PLACE: PlaceEntry = { state: 'read', place: null }

/** A module's saved place: any JSON value, or null. The shell does not know its shape; the module checks it.
 *  With no id there is no place, and the hook is ready at once. */
export function usePlace(id: string | undefined): {
  ready: boolean
  failed: boolean
  settled: boolean
  place: unknown
  savePlace: (place: unknown) => void
  retry: () => Promise<void>
} {
  const get = () => (id === undefined ? NO_PLACE : store.place(id))
  const entry = useSyncExternalStore(subscribe, get, get)

  useEffect(() => {
    if (id !== undefined) void store.loadPlace(id)
  }, [id])

  const savePlace = useCallback(
    (place: unknown) => {
      if (id !== undefined) void store.savePlace(id, place)
    },
    [id],
  )
  const retry = useCallback(async () => {
    if (id !== undefined) await store.loadPlace(id)
  }, [id])

  return { ready: entry.state === 'read', failed: entry.state === 'unread', settled: entry.state !== 'loading', place: entry.place, savePlace, retry }
}
