import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  isBoolean, isContentMode, isHowtoPreferences, isPlayers, isThemePreference,
  readPersistent, writePersistent,
} from '../src/lib/persistence.ts'
import { DEFAULT_PLAYERS, normalizePlayers } from '../src/lib/players.ts'

const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
afterEach(() => {
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage)
  else delete globalThis.localStorage
})

function mockStorage(raw) {
  const writes = []
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(key) { assert.ok(key.startsWith('huddle:')); return raw },
      setItem(key, value) { writes.push([key, value]) },
    },
  })
  return writes
}

const preferences = [
  { key: 'themePref', initial: null, validate: isThemePreference, valid: [null, 'light', 'dark'], invalid: ['system', true, 1, [], {}] },
  { key: 'contentMode', initial: 'family', validate: isContentMode, valid: ['family', 'friends', 'after-dark'], invalid: ['adult', null, false, [], {}] },
  ...['sound', 'haptics', 'ageVerified', 'nonAlcohol'].map((key) => ({
    key, initial: key === 'sound' || key === 'haptics', validate: isBoolean,
    valid: [true, false], invalid: ['true', 'false', 0, 1, null, [], {}],
  })),
  {
    key: 'howtoHidden', initial: {}, validate: isHowtoPreferences,
    valid: [{}, { 'who-likely': true, 'deep-talk': false, impostor: true, 'last-sip': false }],
    invalid: [null, [], true, { impostor: 'false' }, { unknown: true }, JSON.parse('{"__proto__":true}')],
  },
]

for (const { key, initial, validate, valid, invalid } of preferences) {
  test(`${key}: preserves valid values and rejects incorrect types`, () => {
    for (const value of valid) {
      mockStorage(JSON.stringify(value))
      assert.deepEqual(readPersistent(key, initial, validate), value)
    }
    for (const value of invalid) {
      mockStorage(JSON.stringify(value))
      assert.deepEqual(readPersistent(key, initial, validate), initial)
    }
  })

  test(`${key}: malformed JSON and absent values use the default`, () => {
    for (const raw of ['{', '', 'undefined', null]) {
      mockStorage(raw)
      assert.deepEqual(readPersistent(key, initial, validate), initial)
    }
  })
}

test('preserves storage keys and serialized values when writing', () => {
  const writes = mockStorage(null)
  for (const { key, valid } of preferences) {
    for (const value of valid) writePersistent(key, value)
  }
  assert.deepEqual(writes, preferences.flatMap(({ key, valid }) =>
    valid.map((value) => [`huddle:${key}`, JSON.stringify(value)]),
  ))
})

test('unavailable storage and a blocked storage getter use defaults without throwing', () => {
  delete globalThis.localStorage
  for (const blocked of [false, true]) {
    if (blocked) Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('Storage blocked', 'SecurityError') },
    })
    for (const { key, initial, validate } of preferences) {
      assert.deepEqual(readPersistent(key, initial, validate), initial)
      assert.doesNotThrow(() => writePersistent(key, initial))
    }
  }
})

test('storage read errors and write quota errors are contained', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem() { throw new Error('Read denied') },
      setItem() { throw new DOMException('Full', 'QuotaExceededError') },
    },
  })
  assert.equal(readPersistent('sound', true, isBoolean), true)
  assert.doesNotThrow(() => writePersistent('sound', false))
})

test('lazy defaults are evaluated only when needed', () => {
  let calls = 0
  const initial = () => { calls++; return true }
  mockStorage('false')
  assert.equal(readPersistent('sound', initial, isBoolean), false)
  assert.equal(calls, 0)
  mockStorage('null')
  assert.equal(readPersistent('sound', initial, isBoolean), true)
  assert.equal(calls, 1)
})

test('player shape validation preserves valid rosters and rejects unusable data', () => {
  const players = [{ id: 'p1', name: 'Maya', color: 0 }]
  mockStorage(JSON.stringify(players))
  assert.deepEqual(readPersistent('players', [], isPlayers), players)
  for (const value of [null, {}, [null], [{ id: 'p1', name: 'Maya', color: -1 }], [{ id: 1, name: 'Maya', color: 0 }]]) {
    mockStorage(JSON.stringify(value))
    assert.deepEqual(readPersistent('players', [], isPlayers), [])
  }
})

test('saved player loading normalizes recoverable data before validation', () => {
  const load = () => readPersistent('players', DEFAULT_PLAYERS, isPlayers, (value) => normalizePlayers(value, DEFAULT_PLAYERS))
  mockStorage(JSON.stringify([
    { id: 'p1', name: ' Maya ', color: -1 },
    { id: 'p1', name: 'abcdefghijklmnopq', color: 99 },
    { name: ' ' },
  ]))
  const players = load()
  assert.equal(players.length, 2)
  assert.equal(players[0].name, 'Maya')
  assert.equal(players[1].name, 'abcdefghijklmnop')
  assert.notEqual(players[0].id, players[1].id)
  assert.ok(isPlayers(players))
  for (const raw of ['null', '{}', '{']) {
    mockStorage(raw)
    assert.deepEqual(load(), DEFAULT_PLAYERS)
  }
  mockStorage('[]')
  assert.deepEqual(load(), [])
})
