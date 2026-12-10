import { afterEach, describe, expect, it, vi } from 'vitest'
import { ADULT_CATEGORIES, IMPOSTOR_CATEGORIES } from '../src/data/impostorWords'
import { allowedCategories, maxImpostors, pickImpostors, checkWinner, tallyVotes } from '../src/lib/impostor'

afterEach(() => vi.restoreAllMocks())
const ids = (count: number) => Array.from({ length: count }, (_, i) => `p${i + 1}`)

describe('allowedCategories', () => {
  it('excludes adult categories in Family mode without reordering or mutating the dataset', () => {
    const original = [...IMPOSTOR_CATEGORIES]
    const family = allowedCategories('family')
    expect(family).toEqual(IMPOSTOR_CATEGORIES.filter((category) => !ADULT_CATEGORIES.includes(category)))
    expect(family).not.toContain('Liquor Brands')
    expect(IMPOSTOR_CATEGORIES).toEqual(original)
    family.pop()
    expect(allowedCategories('family')).toHaveLength(original.length - ADULT_CATEGORIES.length)
  })

  for (const mode of ['friends', 'after-dark'] as const) {
    it(`includes all categories in ${mode} mode`, () => {
      expect(allowedCategories(mode)).toEqual([...IMPOSTOR_CATEGORIES])
      expect(allowedCategories(mode)).toContain('Liquor Brands')
    })
  }
})

describe('maxImpostors', () => {
  it.each([[3, 1], [4, 3], [5, 3], [6, 3], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4], [12, 4]])
    ('allows %i players to choose up to %i impostors', (players, expected) => {
      expect(maxImpostors(players)).toBe(expected)
    })

  it.each([NaN, Infinity, -Infinity, -1, 0, 1, 2, 2.9])('returns zero for unplayable player counts: %s', (players) => {
    expect(maxImpostors(players)).toBe(0)
  })

  it('normalizes fractional counts and keeps the upper limit bounded', () => {
    expect(maxImpostors(3.9)).toBe(1)
    expect(maxImpostors(6.9)).toBe(3)
    expect(maxImpostors(100)).toBe(4)
  })
})

describe('pickImpostors', () => {
  it('uses the existing shuffle with controlled Math.random and leaves input untouched', () => {
    const players = ['p1', 'p2', 'p3', 'p4']
    const original = [...players]
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(pickImpostors(players, 3)).toEqual(['p2', 'p3', 'p4'])
    expect(random).toHaveBeenCalledTimes(players.length - 1)
    expect(players).toEqual(original)
    random.mockReturnValue(0.999999)
    expect(pickImpostors(players, 3)).toEqual(['p1', 'p2', 'p3'])
  })

  it.each([[3, 1], [4, 3], [6, 3], [7, 4], [12, 4]])
    ('selects the requested valid number for a %i-player roster', (players, count) => {
      vi.spyOn(Math, 'random').mockReturnValue(0.4)
      const roster = ids(players)
      const selected = pickImpostors(roster, count)
      expect(selected).toHaveLength(count)
      expect(new Set(selected).size).toBe(count)
      expect(selected.every((id) => roster.includes(id))).toBe(true)
    })

  it.each([NaN, Infinity, -Infinity, -5, 0, 0.9])('returns no roles for invalid or zero requested counts: %s', (count) => {
    const random = vi.spyOn(Math, 'random')
    expect(pickImpostors(ids(6), count)).toEqual([])
    expect(random).not.toHaveBeenCalled()
  })

  it('caps oversized requests by the documented roster limit and floors fractions', () => {
    expect(pickImpostors(ids(3), 99)).toHaveLength(1)
    expect(pickImpostors(ids(4), 99)).toHaveLength(3)
    expect(pickImpostors(ids(7), 99)).toHaveLength(4)
    expect(pickImpostors(ids(6), 2.9)).toHaveLength(2)
  })

  it('deduplicates player IDs before applying roster limits and excludes blank IDs', () => {
    const roster = ['p1', 'p1', '', ' ', 'p2', 'p3', 'p3']
    expect(pickImpostors(roster, 4)).toHaveLength(1)
    expect(pickImpostors(['p1', 'p1', 'p2', ''], 1)).toEqual([])
    expect(pickImpostors([], 1)).toEqual([])
    const selected = pickImpostors(['p1', 'p2', 'p3', 'p4', 'p4'], 3)
    expect(new Set(selected).size).toBe(3)
    expect(selected.every((id) => id.trim() !== '')).toBe(true)
  })
})

describe('checkWinner', () => {
  it('awards civilians the win as soon as all impostors are eliminated', () => {
    expect(checkWinner(['p1', 'p2', 'p3'], ['p4'])).toBe('civilians')
    expect(checkWinner(['p1', 'p2'], ['p3'])).toBe('civilians')
    expect(checkWinner(['p1'], [])).toBe('civilians')
    expect(checkWinner([], ['p1'])).toBe('civilians')
  })

  it('preserves the two-player victory condition, including one surviving impostor', () => {
    expect(checkWinner(['p1', 'p2'], ['p2'])).toBe('impostors')
    expect(checkWinner(['p1', 'p2'], ['p1', 'p2'])).toBe('impostors')
    expect(checkWinner(['p1'], ['p1'])).toBe('impostors')
  })

  it('does not replace the documented rule with a parity-based impostor victory', () => {
    expect(checkWinner(['p1', 'p2', 'p3'], ['p1', 'p2'])).toBeNull()
    expect(checkWinner(['p1', 'p2', 'p3', 'p4'], ['p1', 'p2'])).toBeNull()
  })

  it('counts surviving identities once and does not mutate either roster', () => {
    const alive = ['p1', 'p1', 'p2', '', ' ']
    const impostors = ['p2', 'p2', 'p3']
    expect(checkWinner(alive, impostors)).toBe('impostors')
    expect(alive).toEqual(['p1', 'p1', 'p2', '', ' '])
    expect(impostors).toEqual(['p2', 'p2', 'p3'])
  })
})

describe('tallyVotes', () => {
  it('returns no outcome for an empty tally', () => {
    const random = vi.spyOn(Math, 'random')
    expect(tallyVotes({})).toEqual({ outId: null, tied: [] })
    expect(random).not.toHaveBeenCalled()
  })

  it('counts repeated targets as distinct votes and returns only the outcome', () => {
    const votes = { voter1: 'p2', voter2: 'p2', voter3: 'p3' }
    const before = { ...votes }
    expect(tallyVotes(votes)).toEqual({ outId: 'p2', tied: [] })
    expect(votes).toEqual(before)
    expect(Object.keys(tallyVotes(votes)).sort()).toEqual(['outId', 'tied'])
  })

  it('breaks ties randomly only among the candidates sharing the highest vote count', () => {
    const votes = { a: 'p1', b: 'p2', c: 'p1', d: 'p2', e: 'p3' }
    const random = vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(tallyVotes(votes)).toEqual({ outId: 'p1', tied: ['p1', 'p2'] })
    random.mockReturnValue(0.999999)
    expect(tallyVotes(votes)).toEqual({ outId: 'p2', tied: ['p1', 'p2'] })
    expect(random).toHaveBeenCalledTimes(2)
  })

  it('can select every participant in a three-way tie using deterministic random values', () => {
    const random = vi.spyOn(Math, 'random')
    const votes = { a: 'p1', b: 'p2', c: 'p3' }
    for (const [sample, expected] of [[0, 'p1'], [0.5, 'p2'], [0.999999, 'p3']] as const) {
      random.mockReturnValue(sample)
      expect(tallyVotes(votes)).toEqual({ outId: expected, tied: ['p1', 'p2', 'p3'] })
    }
  })

  it('ignores blank voters and invalid targets without exposing ballot data', () => {
    const votes = { '': 'p1', ' ': 'p1', a: '', b: ' ', c: null, d: 4, e: 'p2' } as unknown as Record<string, string>
    expect(tallyVotes(votes)).toEqual({ outId: 'p2', tied: [] })
    expect(tallyVotes({ a: '', b: ' ' })).toEqual({ outId: null, tied: [] })
  })

  it('handles IDs that match object property names without prototype collisions', () => {
    expect(tallyVotes({ a: 'constructor', b: 'constructor', c: 'toString' })).toEqual({ outId: 'constructor', tied: [] })
  })
})
