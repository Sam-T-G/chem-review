// Saved progress as plain TypeScript, with no React and no storage of its own: the store is built over any
// storage with getItem and setItem, so the tests run it over a fake one in plain Node. progress.ts builds the
// one the app uses, over AsyncStorage (local storage on the web).
//
// The rules (D-0040, M-0022):
// - Each saved list and each saved place is `loading`, `read` (the saved value was read) or `unread` (the read
//   failed). Only `read` counts as ready.
// - Nothing is written until the saved value has been read. A write asked for before that waits for the read; on
//   `unread` the write first reads again, and if that fails too it writes nothing and keeps the value in memory.
// - A list only grows: what is in memory is merged with what was read, and the merged list is written.
// - A place is replaced: the last value saved wins, also over a value read later.
// - The writes for one key run one after another, so they land in the order they were made.
// - Two tabs share one storage (W6-L31): a list write reads the saved list again just before it writes and merges
//   it, unless the write itself just read it, and a tab that hears the other tab write a list merges it in
//   (`heard`, fed by the web `storage` event through `watchPage`).
// - When the page or the app goes to the background, `flush` writes whatever is still waiting (W6-L32).
//
// The keys and the saved shapes are a contract (src/shell/AGENTS.md, S4): a list is a JSON list of strings at
// chem-review:progress:<id>, and a place is one JSON value at chem-review:place:<id>.

export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
}

export type ReadState = 'loading' | 'read' | 'unread'

/** One saved list as the app sees it now. The same object until the list or its state changes. */
export interface ListEntry {
  readonly state: ReadState
  readonly ids: string[]
}

/** One saved place as the app sees it now: any JSON value, or null when there is none. */
export interface PlaceEntry {
  readonly state: ReadState
  readonly place: unknown
}

export const listKey = (id: string) => `chem-review:progress:${id}`
export const placeKey = (id: string) => `chem-review:place:${id}`

/** The strings in a stored list. Text that does not parse, or parses to something other than a list, gives []. */
export function parseList(raw: string | null): string[] {
  if (!raw) return []
  try {
    const list: unknown = JSON.parse(raw)
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** A stored place, or null when there is none or its text does not parse. */
export function parsePlace(raw: string | null): unknown {
  if (!raw) return null
  try {
    return JSON.parse(raw) ?? null
  } catch {
    return null
  }
}

/** Files each id under the list whose prefix it starts with; the longest prefix wins, so a list with the empty
 *  prefix takes the ids no other list takes. An id no list takes is dropped. */
export function splitByPrefix(lists: readonly { id: string; prefix: string }[], ids: readonly string[]): Map<string, string[]> {
  const byLength = [...lists].sort((a, b) => b.prefix.length - a.prefix.length)
  const out = new Map<string, string[]>()
  for (const id of ids) {
    const list = byLength.find((l) => id.startsWith(l.prefix))
    if (!list) continue
    const have = out.get(list.id)
    if (have) have.push(id)
    else out.set(list.id, [id])
  }
  return out
}

const union = (a: readonly string[], b: readonly string[]) => [...new Set([...a, ...b])]

interface Slot<E> {
  entry: E
  /** The read in flight, if any. */
  reading: Promise<void> | null
  /** The writes for this key, one after another. */
  chain: Promise<void>
  /** The text the key holds, as far as the store knows; null when it is not known. */
  stored: string | null
}

interface PlaceSlot extends Slot<PlaceEntry> {
  /** A place was saved before the stored one was read, so memory wins over what the read finds. */
  saved: boolean
}

export interface ProgressStore {
  list(id: string): ListEntry
  /** The entries for several lists, as one array that stays the same object until one of them changes. */
  snapshot(ids: readonly string[]): readonly ListEntry[]
  /** Reads the saved list, unless it has been read. A failed read can be asked for again. */
  load(id: string): Promise<void>
  /** Adds ids to the list, then writes the list once it has been read. */
  record(id: string, ids: readonly string[]): Promise<void>
  /** Resolves when every write asked for so far on this list has landed or been given up. */
  settled(id: string): Promise<void>
  place(id: string): PlaceEntry
  loadPlace(id: string): Promise<void>
  savePlace(id: string, place: unknown): Promise<void>
  settledPlace(id: string): Promise<void>
  subscribe(fn: () => void): () => void
  /** Another tab saved `value` at `key` (the web `storage` event). A list this tab has read takes in the ids. */
  heard(key: string | null, value: string | null): void
  /** Writes every list and place whose saved value is behind memory, reading first where a read failed. */
  flush(): Promise<void>
}

export function createProgressStore(storage: KeyValueStorage): ProgressStore {
  const lists = new Map<string, Slot<ListEntry>>()
  const places = new Map<string, PlaceSlot>()
  const snapshots = new Map<string, readonly ListEntry[]>()
  const listeners = new Set<() => void>()

  const tell = () => {
    for (const fn of listeners) fn()
  }
  const listSlot = (id: string) => {
    let s = lists.get(id)
    if (!s) {
      s = { entry: { state: 'loading', ids: [] }, reading: null, chain: Promise.resolve(), stored: null }
      lists.set(id, s)
    }
    return s
  }
  const placeSlot = (id: string) => {
    let s = places.get(id)
    if (!s) {
      s = { entry: { state: 'loading', place: null }, reading: null, chain: Promise.resolve(), stored: null, saved: false }
      places.set(id, s)
    }
    return s
  }
  const setList = (s: Slot<ListEntry>, entry: ListEntry) => {
    s.entry = entry
    tell()
  }
  const setPlace = (s: PlaceSlot, entry: PlaceEntry) => {
    s.entry = entry
    tell()
  }
  // a write that fails leaves `stored` as it was, so the next write tries again
  const queue = <E>(s: Slot<E>, job: () => Promise<void>) => {
    s.chain = s.chain.then(job).catch(() => {})
    return s.chain
  }

  // Before a write: wait for a read in flight, and read once more if it fails; after a read that already
  // failed, read once more.
  // Returns true when it read just now, so the caller holds what storage holds.
  async function readFirst(state: () => ReadState, read: () => Promise<void>) {
    if (state() === 'read') return false
    const waited = state() === 'loading'
    await read()
    if (waited && state() === 'unread') await read()
    return true
  }

  // Merges a saved list's text into a list that has been read: the saved ids first, then the ones only memory has.
  function takeSaved(s: Slot<ListEntry>, raw: string | null) {
    const saved = parseList(raw)
    const merged = union(saved, s.entry.ids)
    s.stored = JSON.stringify(saved)
    if (JSON.stringify(merged) !== JSON.stringify(s.entry.ids)) setList(s, { state: 'read', ids: merged })
  }

  function load(id: string): Promise<void> {
    const s = listSlot(id)
    if (s.entry.state === 'read') return Promise.resolve()
    if (s.reading) return s.reading
    if (s.entry.state !== 'loading') setList(s, { state: 'loading', ids: s.entry.ids })
    s.reading = storage
      .getItem(listKey(id))
      .then(
        (raw) => {
          // cleared before listeners hear the result, so a listener's load() starts a new read
          s.reading = null
          const saved = parseList(raw)
          const merged = union(saved, s.entry.ids)
          s.stored = JSON.stringify(saved)
          setList(s, { state: 'read', ids: merged })
          // ids recorded while the list was loading or unread go back to storage
          if (merged.length !== saved.length) void queue(s, () => flushList(id))
        },
        () => {
          s.reading = null
          setList(s, { state: 'unread', ids: s.entry.ids })
        },
      )
    return s.reading
  }

  async function flushList(id: string) {
    const s = listSlot(id)
    const fresh = await readFirst(() => s.entry.state, () => load(id))
    if (s.entry.state !== 'read') return
    // another tab may have written since the last read: merge what is saved now (a failed read skips this write)
    if (!fresh) takeSaved(s, await storage.getItem(listKey(id)))
    const text = JSON.stringify(s.entry.ids)
    if (text === s.stored) return
    await storage.setItem(listKey(id), text)
    s.stored = text
  }

  function loadPlace(id: string): Promise<void> {
    const s = placeSlot(id)
    if (s.entry.state === 'read') return Promise.resolve()
    if (s.reading) return s.reading
    if (s.entry.state !== 'loading') setPlace(s, { state: 'loading', place: s.entry.place })
    s.reading = storage
      .getItem(placeKey(id))
      .then(
        (raw) => {
          s.reading = null
          s.stored = raw
          if (s.saved) {
            setPlace(s, { state: 'read', place: s.entry.place })
            void queue(s, () => flushPlace(id))
          } else setPlace(s, { state: 'read', place: parsePlace(raw) })
        },
        () => {
          s.reading = null
          setPlace(s, { state: 'unread', place: s.entry.place })
        },
      )
    return s.reading
  }

  async function flushPlace(id: string) {
    const s = placeSlot(id)
    await readFirst(() => s.entry.state, () => loadPlace(id))
    if (s.entry.state !== 'read') return
    const text = JSON.stringify(s.entry.place ?? null)
    if (text === s.stored) return
    await storage.setItem(placeKey(id), text)
    s.stored = text
  }

  return {
    list: (id) => listSlot(id).entry,
    snapshot(ids) {
      const key = ids.join('\n')
      const next = ids.map((id) => listSlot(id).entry)
      const prev = snapshots.get(key)
      if (prev && prev.length === next.length && prev.every((e, i) => e === next[i])) return prev
      snapshots.set(key, next)
      return next
    },
    load,
    record(id, more) {
      const s = listSlot(id)
      const merged = union(s.entry.ids, more)
      if (merged.length !== s.entry.ids.length) setList(s, { state: s.entry.state, ids: merged })
      else if (s.entry.state === 'read' && JSON.stringify(merged) === s.stored) return s.chain
      return queue(s, () => flushList(id))
    },
    settled: (id) => listSlot(id).chain,
    place: (id) => placeSlot(id).entry,
    loadPlace,
    savePlace(id, place) {
      const s = placeSlot(id)
      s.saved = true
      setPlace(s, { state: s.entry.state, place: place ?? null })
      return queue(s, () => flushPlace(id))
    },
    settledPlace: (id) => placeSlot(id).chain,
    heard(key, value) {
      const prefix = listKey('')
      if (key === null || value === null || !key.startsWith(prefix)) return
      const id = key.slice(prefix.length)
      const s = lists.get(id)
      if (!s || s.entry.state !== 'read') return
      takeSaved(s, value)
      // ids only this tab has go back to storage
      if (JSON.stringify(s.entry.ids) !== s.stored) void queue(s, () => flushList(id))
    },
    async flush() {
      const jobs: Promise<void>[] = []
      for (const [id, s] of lists) {
        const behind = s.entry.state === 'read' ? JSON.stringify(s.entry.ids) !== s.stored : s.entry.ids.length > 0
        if (behind) jobs.push(queue(s, () => flushList(id)))
      }
      for (const [id, s] of places) {
        const behind = s.saved && (s.entry.state !== 'read' || JSON.stringify(s.entry.place ?? null) !== s.stored)
        if (behind) jobs.push(queue(s, () => flushPlace(id)))
      }
      await Promise.all(jobs)
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
  }
}

/** The parts of a browser window `watchPage` uses. */
export interface PageEvents {
  addEventListener(type: string, fn: (event: Event) => void): void
  removeEventListener(type: string, fn: (event: Event) => void): void
  document?: { visibilityState: string }
}

/** On the web: merges lists another tab saves (the `storage` event), and flushes when the page is hidden or left
 *  (`visibilitychange` to hidden, which bubbles from the document to the window, and `pagehide`). Returns a stop. */
export function watchPage(store: ProgressStore, win: PageEvents): () => void {
  const onStorage = (event: Event) => {
    const { key, newValue } = event as Event & { key?: string | null; newValue?: string | null }
    store.heard(key ?? null, newValue ?? null)
  }
  const onHide = () => void store.flush()
  const onVisibility = () => {
    if (win.document?.visibilityState === 'hidden') void store.flush()
  }
  win.addEventListener('storage', onStorage)
  win.addEventListener('pagehide', onHide)
  win.addEventListener('visibilitychange', onVisibility)
  return () => {
    win.removeEventListener('storage', onStorage)
    win.removeEventListener('pagehide', onHide)
    win.removeEventListener('visibilitychange', onVisibility)
  }
}
