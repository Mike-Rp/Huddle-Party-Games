import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  AVATAR_COLORS, DEFAULT_PLAYERS, MAX_PLAYERS, addNormalizedPlayer, avatarGradient,
  isAvatarColor, isPlayers, normalizePlayerName, normalizePlayers, renameNormalizedPlayer,
} from '../src/lib/players.ts'

test('the default roster, palette, and valid player identities are preserved', () => {
  assert.deepEqual(DEFAULT_PLAYERS, [
    { id: 'p1', name: 'Maya', color: 0 }, { id: 'p2', name: 'Leo', color: 1 },
    { id: 'p3', name: 'Ava', color: 2 }, { id: 'p4', name: 'Sam', color: 3 },
  ])
  assert.deepEqual(normalizePlayers(DEFAULT_PLAYERS), DEFAULT_PLAYERS)
  assert.equal(AVATAR_COLORS.length, 10)
  for (let color = 0; color < AVATAR_COLORS.length; color++) {
    const [a, b] = AVATAR_COLORS[color]
    assert.equal(avatarGradient(color), `linear-gradient(135deg, ${a}, ${b})`)
  }
})

test('names are trimmed, limited to 16 characters, and never blank', () => {
  assert.equal(normalizePlayerName('  Maya  '), 'Maya')
  assert.equal(normalizePlayerName('abcdefghijklmnopq'), 'abcdefghijklmnop')
  assert.equal(normalizePlayerName('abcdefghijklmno  z'), 'abcdefghijklmno')
  for (const value of ['', ' \t\n ', null, 123, {}]) assert.equal(normalizePlayerName(value), '')
  const players = normalizePlayers([null, {}, { name: ' ' }, { name: 5 }, { name: '  Leo  ' }])
  assert.equal(players.length, 1)
  assert.equal(players[0].name, 'Leo')
  assert.ok(isPlayers(players))
})

test('normalization limits valid entries to 12 without mutating the input', () => {
  const input = Array.from({ length: 20 }, (_, index) => ({ id: `p${index}`, name: ` Player ${index} `, color: index }))
  const before = structuredClone(input)
  const result = normalizePlayers(input)
  assert.equal(result.length, MAX_PLAYERS)
  assert.deepEqual(input, before)
  assert.deepEqual(result.map((p) => p.id), input.slice(0, 12).map((p) => p.id))
  assert.ok(isPlayers(result))
})

test('ID repairs avoid duplicate, blank, and later reserved IDs', () => {
  const result = normalizePlayers([
    { id: 'p1', name: 'Maya', color: 0 }, { id: 'p1', name: 'Leo', color: 1 },
    { id: ' ', name: 'Ava', color: 2 }, { id: 'player-1', name: 'Sam', color: 3 },
    { id: 5, name: 'Alex', color: 4 },
  ])
  assert.equal(result[0].id, 'p1')
  assert.equal(result[3].id, 'player-1')
  assert.equal(new Set(result.map((p) => p.id)).size, result.length)
  assert.ok(isPlayers(result))
  assert.deepEqual(normalizePlayers(result), result)
})

test('invalid colors are repaired and gradients always have a safe fallback', () => {
  const invalid = [-1, 10, 100, 0.5, NaN, Infinity, -Infinity, null, undefined, '1', {}]
  for (const color of invalid) {
    assert.equal(isAvatarColor(color), false)
    assert.equal(avatarGradient(color), avatarGradient(0))
  }
  const result = normalizePlayers(invalid.map((color, index) => ({ id: `p${index}`, name: 'Player', color })))
  assert.ok(isPlayers(result))
  assert.ok(result.every((p) => isAvatarColor(p.color)))
})

test('ID generation remains unique even when random values collide', (t) => {
  t.mock.method(Math, 'random', () => 0.5)
  const result = normalizePlayers([
    { id: 'player-i', name: 'Reserved', color: 0 },
    { name: 'Maya' }, { name: 'Leo' }, { name: 'Ava' },
  ])
  assert.equal(result[0].id, 'player-i')
  assert.equal(new Set(result.map((player) => player.id)).size, result.length)
  assert.ok(isPlayers(result))
})

test('adding players trims names, assigns unique IDs and unused colors, and enforces capacity', () => {
  let players = structuredClone(DEFAULT_PLAYERS)
  players = addNormalizedPlayer(players, '  abcdefghijklmnopq  ')
  assert.equal(players.at(-1).name, 'abcdefghijklmnop')
  assert.equal(players.at(-1).color, 4)
  while (players.length < MAX_PLAYERS) players = addNormalizedPlayer(players, 'Next')
  assert.ok(isPlayers(players))
  assert.equal(new Set(players.map((p) => p.id)).size, MAX_PLAYERS)
  assert.strictEqual(addNormalizedPlayer(players, 'Overflow'), players)
  assert.strictEqual(addNormalizedPlayer(DEFAULT_PLAYERS, '  '), DEFAULT_PLAYERS)
})

test('renaming shares normalization while blank names preserve the existing player', () => {
  const before = structuredClone(DEFAULT_PLAYERS)
  const result = renameNormalizedPlayer(DEFAULT_PLAYERS, 'p2', '  abcdefghijklmnopq  ')
  assert.deepEqual(result[1], { id: 'p2', name: 'abcdefghijklmnop', color: 1 })
  assert.deepEqual(result[0], DEFAULT_PLAYERS[0])
  assert.strictEqual(renameNormalizedPlayer(DEFAULT_PLAYERS, 'p2', ' \n '), DEFAULT_PLAYERS)
  assert.deepEqual(renameNormalizedPlayer(DEFAULT_PLAYERS, 'missing', 'Alex'), DEFAULT_PLAYERS)
  assert.deepEqual(DEFAULT_PLAYERS, before)
})

test('non-array saved rosters fall back safely and intentionally empty rosters stay empty', () => {
  for (const value of [null, {}, 'players', 12]) {
    assert.deepEqual(normalizePlayers(value, DEFAULT_PLAYERS), DEFAULT_PLAYERS)
    assert.deepEqual(normalizePlayers(value), [])
  }
  assert.deepEqual(normalizePlayers([], DEFAULT_PLAYERS), [])
})
