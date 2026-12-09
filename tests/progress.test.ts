// Saved progress (D-0040): a list is never written until it has been merged with a successful read, writes per
// list land in the order they were made, and the saved place follows the same rules. The store runs here over a
// fake storage, in plain Node (TS6). Cases from the MO plan's platform.md §3.2, §3.4 and §3.5.
import { describe, expect, it } from 'vitest'

import { createProgressStore, listKey, placeKey, splitByPrefix, watchPage, type KeyValueStorage } from '../src/shell/progressStore'

/** A storage that can fail reads, hold a read until the test lets it go, and slow down writes. */
function fakeStorage(start: Record<string, string> = {}) {
  const data = new Map(Object.entries(start))
  const log: { op: 'get' | 'set'; key: string; value?: string }[] = []
  let failReads = 0
  let held: (() => void)[] | null = null
  let writing = 0
  let overlapped = false
  const writeDelays: number[] = []
  const storage: KeyValueStorage = {
    async getItem(key) {
      log.push({ op: 'get', key })
      if (held) await new Promise<void>((go) => held!.push(go))
      if (failReads > 0) {
        failReads--
        throw new Error('read failed')
      }
      return data.get(key) ?? null
    },
    async setItem(key, value) {
      log.push({ op: 'set', key, value })
      writing++
      if (writing > 1) overlapped = true
      const delay = writeDelays.shift() ?? 0
      if (delay) await new Promise((r) => setTimeout(r, delay))
      data.set(key, value)
      writing--
    },
  }
  return {
    storage,
    data,
    log,
    sets: () => log.filter((l) => l.op === 'set'),
    failNextReads: (n: number) => (failReads = n),
    holdReads: () => (held = []),
    releaseReads: () => {
      const go = held ?? []
      held = null
      for (const g of go) g()
    },
    slowWrites: (...ms: number[]) => writeDelays.push(...ms),
    overlapped: () => overlapped,
  }
}

const read = (s: ReturnType<typeof fakeStorage>, key: string) => {
  const raw = s.data.get(key)
  return raw === undefined ? undefined : JSON.parse(raw)
}
const tick = () => new Promise((r) => setTimeout(r, 0))

describe('saved lists', () => {
  it('keeps the key and the saved shape: a JSON list of strings at chem-review:progress:<id>', async () => {
    expect(listKey('lewis')).toBe('chem-review:progress:lewis')
    const s = fakeStorage({ [listKey('lewis')]: '["CH4"]' })
    const store = createProgressStore(s.storage)
    await store.load('lewis')
    await store.record('lewis', ['H2O'])
    expect(s.data.get(listKey('lewis'))).toBe('["CH4","H2O"]')
  })

  it('reports loading, then read, and only a read list counts as ready', async () => {
    const s = fakeStorage({ [listKey('lewis')]: '["a"]' })
    const store = createProgressStore(s.storage)
    expect(store.list('lewis').state).toBe('loading')
    await store.load('lewis')
    expect(store.list('lewis')).toEqual({ state: 'read', ids: ['a'] })
  })

  it('stored ["a","b"], the read fails once, then record(["c"]): the retry reads first and the list becomes a, b, c', async () => {
    const s = fakeStorage({ [listKey('lewis')]: '["a","b"]' })
    const store = createProgressStore(s.storage)
    s.failNextReads(1)
    await store.load('lewis')
    expect(store.list('lewis').state).toBe('unread')
    expect(s.sets()).toHaveLength(0)
    await store.record('lewis', ['c'])
    expect(read(s, listKey('lewis'))).toEqual(['a', 'b', 'c'])
    expect(store.list('lewis')).toEqual({ state: 'read', ids: ['a', 'b', 'c'] })
  })

  it('the read fails twice, record(["c"]): nothing is written, memory holds c, and the next good read merges', async () => {
    const s = fakeStorage({ [listKey('lewis')]: '["a","b"]' })
    const store = createProgressStore(s.storage)
    s.failNextReads(2)
    await store.load('lewis')
    await store.record('lewis', ['c'])
    expect(s.sets()).toHaveLength(0)
    expect(read(s, listKey('lewis'))).toEqual(['a', 'b'])
    expect(store.list('lewis')).toEqual({ state: 'unread', ids: ['c'] })
    await store.load('lewis')
    await store.settled('lewis')
    expect(read(s, listKey('lewis'))).toEqual(['a', 'b', 'c'])
    expect(store.list('lewis')).toEqual({ state: 'read', ids: ['a', 'b', 'c'] })
  })

  it('a record made before the first read lands waits for it, then writes the merged list', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["a","b"]' })
    const store = createProgressStore(s.storage)
    s.holdReads()
    const loading = store.load('mo')
    const recording = store.record('mo', ['c'])
    await tick()
    expect(s.sets()).toHaveLength(0)
    s.releaseReads()
    await loading
    await recording
    await store.settled('mo')
    expect(read(s, listKey('mo'))).toEqual(['a', 'b', 'c'])
  })

  // review finding: a listener that hears 'unread' and asks for the read again must get a new read
  it('a load asked for by a listener that hears the read fail starts a new read', async () => {
    const s = fakeStorage({ [listKey('lewis')]: '["a"]' })
    const store = createProgressStore(s.storage)
    s.failNextReads(1)
    let again: Promise<void> | null = null
    store.subscribe(() => {
      if (store.list('lewis').state === 'unread' && !again) again = store.load('lewis')
    })
    await store.load('lewis')
    await again
    expect(s.log.filter((l) => l.op === 'get')).toHaveLength(2)
    expect(store.list('lewis')).toEqual({ state: 'read', ids: ['a'] })
  })

  // review finding: a record that waited on the first read, which then failed, reads once more before it gives up
  it('a record made during a read that fails reads once more, and writes after that read', async () => {
    const s = fakeStorage({ [listKey('lewis')]: '["a","b"]' })
    const store = createProgressStore(s.storage)
    s.failNextReads(1)
    s.holdReads()
    const loading = store.load('lewis')
    const recording = store.record('lewis', ['c'])
    s.releaseReads()
    await loading
    await recording
    expect(s.log.filter((l) => l.op === 'get')).toHaveLength(2)
    expect(read(s, listKey('lewis'))).toEqual(['a', 'b', 'c'])
  })

  it('a record with no read asked for yet reads first', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["a"]' })
    const store = createProgressStore(s.storage)
    await store.record('mo', ['b'])
    expect(s.log[0]).toEqual({ op: 'get', key: listKey('mo') })
    expect(read(s, listKey('mo'))).toEqual(['a', 'b'])
  })

  it('two records back to back: the writes land one after the other and the last one holds both', async () => {
    const s = fakeStorage({ [listKey('lewis')]: '["a"]' })
    const store = createProgressStore(s.storage)
    await store.load('lewis')
    // the first write is slow; if the second started before it ended, the first would land last
    s.slowWrites(30, 0)
    const one = store.record('lewis', ['b'])
    await tick()
    const two = store.record('lewis', ['c'])
    await Promise.all([one, two])
    expect(s.overlapped()).toBe(false)
    expect(s.sets().map((w) => w.value)).toEqual(['["a","b"]', '["a","b","c"]'])
    expect(read(s, listKey('lewis'))).toEqual(['a', 'b', 'c'])
  })

  it('a failed write is tried again on the next record', async () => {
    const s = fakeStorage()
    let fail = true
    const storage: KeyValueStorage = {
      getItem: s.storage.getItem,
      async setItem(key, value) {
        if (fail) throw new Error('write failed')
        return s.storage.setItem(key, value)
      },
    }
    const store = createProgressStore(storage)
    await store.record('lewis', ['a'])
    expect(s.data.has(listKey('lewis'))).toBe(false)
    fail = false
    await store.record('lewis', ['a'])
    expect(read(s, listKey('lewis'))).toEqual(['a'])
  })

  it('stored text that does not parse counts as read and empty, and record writes the new ids', async () => {
    const s = fakeStorage({ [listKey('lewis')]: '{bad' })
    const store = createProgressStore(s.storage)
    await store.load('lewis')
    expect(store.list('lewis')).toEqual({ state: 'read', ids: [] })
    await store.record('lewis', ['c'])
    expect(read(s, listKey('lewis'))).toEqual(['c'])
  })

  it('stored ["a", 3, null] reads as ["a"]', async () => {
    const s = fakeStorage({ [listKey('lewis')]: '["a",3,null]' })
    const store = createProgressStore(s.storage)
    await store.load('lewis')
    expect(store.list('lewis')).toEqual({ state: 'read', ids: ['a'] })
  })

  it('a write to one list never touches another', async () => {
    const s = fakeStorage({ [listKey('lewis')]: '["CH4"]', [listKey('mo')]: '["L0"]' })
    const store = createProgressStore(s.storage)
    await store.record('mo', ['L1'])
    await store.record('lewis', ['H2O'])
    expect(s.sets().map((w) => w.key)).toEqual([listKey('mo'), listKey('lewis')])
    expect(read(s, listKey('mo'))).toEqual(['L0', 'L1'])
    expect(read(s, listKey('lewis'))).toEqual(['CH4', 'H2O'])
  })

  it('hands out the same snapshot until a list in it changes', async () => {
    const s = fakeStorage({ [listKey('lewis')]: '["a"]' })
    const store = createProgressStore(s.storage)
    const first = store.snapshot(['lewis', 'shapes'])
    expect(store.snapshot(['lewis', 'shapes'])).toBe(first)
    await store.load('lewis')
    const second = store.snapshot(['lewis', 'shapes'])
    expect(second).not.toBe(first)
    expect(store.snapshot(['lewis', 'shapes'])).toBe(second)
    expect(second.map((e) => e.ids)).toEqual([['a'], []])
  })

  it('tells subscribers when a list changes', async () => {
    const s = fakeStorage()
    const store = createProgressStore(s.storage)
    let heard = 0
    const stop = store.subscribe(() => heard++)
    await store.record('lewis', ['a'])
    expect(heard).toBeGreaterThan(0)
    stop()
    const before = heard
    await store.record('lewis', ['b'])
    expect(heard).toBe(before)
  })
})

describe('more than one list per module, split by prefix', () => {
  const LEWIS = [
    { id: 'lewis', prefix: '' },
    { id: 'shapes', prefix: 'shape:' },
    { id: 'exercises', prefix: 'ex:' },
  ]

  it('files each id under the list with the longest prefix it starts with, and the rest under the empty prefix', () => {
    expect(splitByPrefix(LEWIS, ['CH4', 'shape:4,0', 'ex:H2O', 'CO3 2-'])).toEqual(
      new Map([
        ['lewis', ['CH4', 'CO3 2-']],
        ['shapes', ['shape:4,0']],
        ['exercises', ['ex:H2O']],
      ]),
    )
  })

  it('keeps a list order that does not matter: the empty prefix can come last', () => {
    const order = [LEWIS[1]!, LEWIS[2]!, LEWIS[0]!]
    expect(splitByPrefix(order, ['shape:4,0', 'CH4']).get('lewis')).toEqual(['CH4'])
    expect(splitByPrefix(order, ['shape:4,0', 'CH4']).get('shapes')).toEqual(['shape:4,0'])
  })

  it('drops an id that matches no list when no list has the empty prefix', () => {
    expect(splitByPrefix([{ id: 'shapes', prefix: 'shape:' }], ['CH4', 'shape:4,0'])).toEqual(new Map([['shapes', ['shape:4,0']]]))
  })

  it('one list with the empty prefix takes every id (MO)', () => {
    expect(splitByPrefix([{ id: 'mo', prefix: '' }], ['L0', 'L4:he2-p1', 'q:pair:pp-side-out'])).toEqual(new Map([['mo', ['L0', 'L4:he2-p1', 'q:pair:pp-side-out']]]))
  })
})

describe('the saved place', () => {
  const P1 = { tab: 'lessons', lessons: { lesson: 'L4', molecule: 'he2-p1', step: 'G4.3' } }
  const P2 = { tab: 'build', build: { species: 'o2' } }

  it('is stored at chem-review:place:<id> as one JSON value', async () => {
    expect(placeKey('mo')).toBe('chem-review:place:mo')
    const s = fakeStorage()
    const store = createProgressStore(s.storage)
    await store.savePlace('mo', P1)
    expect(read(s, placeKey('mo'))).toEqual(P1)
    expect(store.place('mo')).toEqual({ state: 'read', place: P1 })
  })

  it('reads as null when nothing is saved', async () => {
    const s = fakeStorage()
    const store = createProgressStore(s.storage)
    expect(store.place('mo').state).toBe('loading')
    await store.loadPlace('mo')
    expect(store.place('mo')).toEqual({ state: 'read', place: null })
  })

  it('stored place, the read fails once, then savePlace(p): the retry reads first and the stored value becomes p', async () => {
    const s = fakeStorage({ [placeKey('mo')]: JSON.stringify(P1) })
    const store = createProgressStore(s.storage)
    s.failNextReads(1)
    await store.loadPlace('mo')
    expect(store.place('mo').state).toBe('unread')
    await store.savePlace('mo', P2)
    expect(s.log.filter((l) => l.op === 'get')).toHaveLength(2)
    expect(read(s, placeKey('mo'))).toEqual(P2)
  })

  it('the read fails twice, savePlace(p): nothing is written, memory holds p, and p is written after the next good read', async () => {
    const s = fakeStorage({ [placeKey('mo')]: JSON.stringify(P1) })
    const store = createProgressStore(s.storage)
    s.failNextReads(2)
    await store.loadPlace('mo')
    await store.savePlace('mo', P2)
    expect(s.sets()).toHaveLength(0)
    expect(store.place('mo')).toEqual({ state: 'unread', place: P2 })
    await store.loadPlace('mo')
    await store.settledPlace('mo')
    expect(read(s, placeKey('mo'))).toEqual(P2)
    expect(store.place('mo')).toEqual({ state: 'read', place: P2 })
  })

  it('a savePlace made before the first read lands waits for it, then stores p', async () => {
    const s = fakeStorage({ [placeKey('mo')]: JSON.stringify(P1) })
    const store = createProgressStore(s.storage)
    s.holdReads()
    const loading = store.loadPlace('mo')
    const saving = store.savePlace('mo', P2)
    await tick()
    expect(s.sets()).toHaveLength(0)
    s.releaseReads()
    await loading
    await saving
    await store.settledPlace('mo')
    expect(read(s, placeKey('mo'))).toEqual(P2)
    expect(store.place('mo').place).toEqual(P2)
  })

  it('a savePlace made during a read that fails reads once more, and writes after that read', async () => {
    const s = fakeStorage({ [placeKey('mo')]: JSON.stringify(P1) })
    const store = createProgressStore(s.storage)
    s.failNextReads(1)
    s.holdReads()
    const loading = store.loadPlace('mo')
    const saving = store.savePlace('mo', P2)
    s.releaseReads()
    await loading
    await saving
    expect(s.log.filter((l) => l.op === 'get')).toHaveLength(2)
    expect(read(s, placeKey('mo'))).toEqual(P2)
  })

  it('two savePlace calls back to back: the writes land in order and the second value is stored', async () => {
    const s = fakeStorage()
    const store = createProgressStore(s.storage)
    await store.loadPlace('mo')
    s.slowWrites(30, 0)
    const one = store.savePlace('mo', P1)
    await tick()
    const two = store.savePlace('mo', P2)
    await Promise.all([one, two])
    expect(s.overlapped()).toBe(false)
    expect(s.sets().map((w) => JSON.parse(w.value!))).toEqual([P1, P2])
    expect(read(s, placeKey('mo'))).toEqual(P2)
  })

  it('stored text that does not parse counts as read, with no place', async () => {
    const s = fakeStorage({ [placeKey('mo')]: '{bad' })
    const store = createProgressStore(s.storage)
    await store.loadPlace('mo')
    expect(store.place('mo')).toEqual({ state: 'read', place: null })
  })

  it('a place write and a list write for mo never touch each other\'s key', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["L0"]', [placeKey('mo')]: JSON.stringify(P1) })
    const store = createProgressStore(s.storage)
    await store.savePlace('mo', P2)
    expect(s.sets().map((w) => w.key)).toEqual([placeKey('mo')])
    expect(read(s, listKey('mo'))).toEqual(['L0'])
    await store.record('mo', ['L1'])
    expect(s.sets().map((w) => w.key)).toEqual([placeKey('mo'), listKey('mo')])
    expect(read(s, placeKey('mo'))).toEqual(P2)
    expect(store.list('mo').ids).toEqual(['L0', 'L1'])
  })
})

// W6-L31: two tabs share one storage. Each write reads the saved list again and merges it first, and a tab that
// hears the web `storage` event merges the other tab's list into its own.
describe('two tabs on one storage (W6-L31)', () => {
  it('tab A records x, tab B records y: the saved list holds both', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["a"]' })
    const tabA = createProgressStore(s.storage)
    const tabB = createProgressStore(s.storage)
    await tabA.load('mo')
    await tabB.load('mo')
    await tabA.record('mo', ['x'])
    await tabB.record('mo', ['y'])
    expect(read(s, listKey('mo'))).toEqual(['a', 'x', 'y'])
    expect(tabB.list('mo').ids).toEqual(expect.arrayContaining(['a', 'x', 'y']))
    // tab A's next write keeps tab B's y
    await tabA.record('mo', ['z'])
    expect(read(s, listKey('mo'))).toEqual(['a', 'x', 'y', 'z'])
  })

  it('a record whose ids the other tab already saved writes nothing', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["a"]' })
    const tabA = createProgressStore(s.storage)
    const tabB = createProgressStore(s.storage)
    await tabA.load('mo')
    await tabB.load('mo')
    await tabA.record('mo', ['x'])
    const before = s.sets().length
    await tabB.record('mo', ['x'])
    expect(s.sets()).toHaveLength(before)
    expect(read(s, listKey('mo'))).toEqual(['a', 'x'])
  })

  it('heard(key, value) from the other tab merges its ids into memory without writing', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["a"]' })
    const tabB = createProgressStore(s.storage)
    await tabB.load('mo')
    let told = 0
    tabB.subscribe(() => told++)
    s.data.set(listKey('mo'), '["a","x"]')
    tabB.heard(listKey('mo'), '["a","x"]')
    await tabB.settled('mo')
    expect(tabB.list('mo')).toEqual({ state: 'read', ids: ['a', 'x'] })
    expect(told).toBeGreaterThan(0)
    expect(s.sets()).toHaveLength(0)
  })

  it('heard ignores other keys, a cleared storage (key null) and lists this tab has not read', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["a"]' })
    const tab = createProgressStore(s.storage)
    tab.heard(listKey('mo'), '["x"]')
    expect(tab.list('mo')).toEqual({ state: 'loading', ids: [] })
    await tab.load('mo')
    tab.heard(null, null)
    tab.heard('something-else', '["y"]')
    tab.heard(listKey('mo'), null)
    expect(tab.list('mo')).toEqual({ state: 'read', ids: ['a'] })
  })

  it('watchPage hands a window storage event to heard', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["a"]' })
    const tab = createProgressStore(s.storage)
    await tab.load('mo')
    const win = new EventTarget()
    const stop = watchPage(tab, win)
    win.dispatchEvent(Object.assign(new Event('storage'), { key: listKey('mo'), newValue: '["a","x"]' }))
    expect(tab.list('mo').ids).toEqual(['a', 'x'])
    stop()
    win.dispatchEvent(Object.assign(new Event('storage'), { key: listKey('mo'), newValue: '["a","x","y"]' }))
    expect(tab.list('mo').ids).toEqual(['a', 'x'])
  })
})

// W6-L32: ids still waiting to be written go to storage when the page or app goes to the background.
describe('saving when the app goes to the background (W6-L32)', () => {
  it('flush writes ids held in memory after failed reads, once a read works', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["a"]' })
    const store = createProgressStore(s.storage)
    s.failNextReads(2)
    await store.load('mo')
    await store.record('mo', ['b'])
    expect(s.sets()).toHaveLength(0)
    await store.flush()
    expect(read(s, listKey('mo'))).toEqual(['a', 'b'])
  })

  it('flush writes a place held in memory after failed reads', async () => {
    const s = fakeStorage({ [placeKey('mo')]: '{"step":1}' })
    const store = createProgressStore(s.storage)
    s.failNextReads(2)
    await store.loadPlace('mo')
    await store.savePlace('mo', { step: 4 })
    expect(s.sets()).toHaveLength(0)
    await store.flush()
    expect(read(s, placeKey('mo'))).toEqual({ step: 4 })
  })

  it('flush with nothing waiting writes nothing', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["a"]' })
    const store = createProgressStore(s.storage)
    await store.record('mo', ['b'])
    await store.settled('mo')
    const before = s.log.length
    await store.flush()
    expect(s.log).toHaveLength(before)
  })

  it('pagehide, and visibilitychange to hidden, flush; visibilitychange to visible does not', async () => {
    const s = fakeStorage({ [listKey('mo')]: '["a"]' })
    const store = createProgressStore(s.storage)
    const doc = { visibilityState: 'visible' }
    const win = Object.assign(new EventTarget(), { document: doc })
    watchPage(store, win)
    s.failNextReads(2)
    await store.load('mo')
    await store.record('mo', ['b'])
    win.dispatchEvent(new Event('visibilitychange'))
    await store.settled('mo')
    expect(s.sets()).toHaveLength(0)
    doc.visibilityState = 'hidden'
    win.dispatchEvent(new Event('visibilitychange'))
    await store.settled('mo')
    expect(read(s, listKey('mo'))).toEqual(['a', 'b'])
    s.failNextReads(2)
    const other = createProgressStore(s.storage)
    watchPage(other, win)
    await other.load('lewis')
    await other.record('lewis', ['c'])
    win.dispatchEvent(new Event('pagehide'))
    await other.settled('lewis')
    expect(read(s, listKey('lewis'))).toEqual(['c'])
  })
})
