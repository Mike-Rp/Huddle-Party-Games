import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { afterEach, test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { readMediaQuery, subscribeMediaQuery } from '../src/lib/mediaQuery.ts'

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
afterEach(() => {
  if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
  else delete globalThis.window
})
function setWindow(value) {
  Object.defineProperty(globalThis, 'window', { configurable: true, value })
}

function mediaList(legacy = false) {
  const listeners = new Set()
  const removed = []
  const mq = { matches: true }
  const add = (callback) => listeners.add(callback)
  const remove = (callback) => { removed.push(callback); listeners.delete(callback) }
  if (legacy) Object.assign(mq, { addListener: add, removeListener: remove })
  else Object.assign(mq, {
    addEventListener(event, callback) { assert.equal(event, 'change'); add(callback) },
    removeEventListener(event, callback) { assert.equal(event, 'change'); remove(callback) },
  })
  return { mq, listeners, removed, emit(value) { mq.matches = value; for (const callback of listeners) callback() } }
}

test('initial reads and effect setup are safe without window or matchMedia', () => {
  delete globalThis.window
  const cases = [undefined, {}, { matchMedia: undefined }, { matchMedia: null }, { matchMedia: true }]
  for (const value of cases) {
    if (value !== undefined) setWindow(value)
    assert.equal(readMediaQuery('(min-width: 640px)'), false)
    const values = []
    const cleanup = subscribeMediaQuery('(min-width: 640px)', (match) => values.push(match))
    assert.deepEqual(values, [false])
    assert.doesNotThrow(cleanup)
  }
})

test('throwing matchMedia and empty results fall back safely', () => {
  for (const matchMedia of [() => { throw new Error('Unavailable') }, () => null, () => undefined]) {
    setWindow({ matchMedia })
    assert.equal(readMediaQuery('screen'), false)
    const values = []
    subscribeMediaQuery('screen', (value) => values.push(value))()
    assert.deepEqual(values, [false])
  }
})

for (const legacy of [false, true]) {
  test(`${legacy ? 'legacy' : 'modern'} listeners update live and clean up across repeated effect mounts`, () => {
    const list = mediaList(legacy)
    setWindow({ matchMedia(query) { assert.equal(query, 'screen'); assert.strictEqual(this, globalThis.window); return list.mq } })
    assert.equal(readMediaQuery('screen'), true)
    for (let mount = 0; mount < 3; mount++) {
      const values = []
      list.mq.matches = true
      const cleanup = subscribeMediaQuery('screen', (value) => values.push(value))
      assert.equal(list.listeners.size, 1)
      const queuedCallback = [...list.listeners][0]
      list.emit(false)
      list.emit(true)
      assert.deepEqual(values, [true, false, true])
      cleanup()
      cleanup()
      assert.equal(list.listeners.size, 0)
      assert.strictEqual(list.removed.at(-1), queuedCallback)
      assert.equal(list.removed.length, mount + 1)
      list.emit(false)
      queuedCallback()
      assert.deepEqual(values, [true, false, true])
    }
  })
}

test('query changes detach the old list and read the new list', () => {
  const first = mediaList()
  const second = mediaList()
  second.mq.matches = false
  setWindow({ matchMedia: (query) => query === 'first' ? first.mq : second.mq })
  const values = []
  const unmount = subscribeMediaQuery('first', (value) => values.push(value))
  unmount()
  const cleanup = subscribeMediaQuery('second', (value) => values.push(value))
  first.emit(false)
  second.emit(true)
  assert.deepEqual(values, [true, false, true])
  cleanup()
  assert.equal(first.listeners.size + second.listeners.size, 0)
})

test('effect setup rechecks capability and the current match after initialization', () => {
  const list = mediaList()
  setWindow({ matchMedia: () => list.mq })
  assert.equal(readMediaQuery('screen'), true)
  list.mq.matches = false
  const values = []
  subscribeMediaQuery('screen', (value) => values.push(value))()
  assert.deepEqual(values, [false])
  setWindow({})
  subscribeMediaQuery('screen', (value) => values.push(value))()
  assert.deepEqual(values, [false, false])
})

test('static media-query results remain usable without listener APIs', () => {
  setWindow({ matchMedia: () => ({ matches: true }) })
  const values = []
  assert.equal(readMediaQuery('screen'), true)
  assert.doesNotThrow(() => subscribeMediaQuery('screen', (value) => values.push(value))())
  assert.deepEqual(values, [true])
})

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const themeScript = html.match(/<script>\s*([\s\S]*?)<\/script>/)?.[1]
assert.ok(themeScript, 'The actual inline theme script must be present')

function bootTheme({ raw = null, matchMedia, blockedStorage = false, missingWindow = false } = {}) {
  const classes = new Set()
  const context = {
    document: { documentElement: { classList: { add: (name) => classes.add(name) } } },
    localStorage: { getItem(key) {
      assert.equal(key, 'huddle:themePref')
      if (blockedStorage) throw new Error('Storage blocked')
      return raw
    } },
  }
  if (!missingWindow) context.window = { matchMedia }
  runInNewContext(themeScript, context)
  return classes.has('dark')
}

test('early theme script honors saved light/dark even without matchMedia', () => {
  for (const matchMedia of [undefined, null, () => { throw new Error('Unavailable') }]) {
    assert.equal(bootTheme({ raw: '"dark"', matchMedia }), true)
    assert.equal(bootTheme({ raw: '"light"', matchMedia }), false)
  }
})

test('early theme script detects system theme for absent or invalid saved values', () => {
  for (const raw of [null, 'null', '{', 'true', '"invalid"', '[]']) {
    for (const matches of [true, false]) {
      assert.equal(bootTheme({ raw, matchMedia: () => ({ matches }) }), matches)
    }
  }
  assert.equal(bootTheme({ blockedStorage: true, matchMedia: () => ({ matches: true }) }), true)
})

test('early theme script defaults safely when system detection is unavailable', () => {
  for (const matchMedia of [undefined, null, true, () => null, () => { throw new Error('Unavailable') }]) {
    assert.equal(bootTheme({ matchMedia }), false)
  }
  assert.equal(bootTheme({ missingWindow: true }), false)
})
