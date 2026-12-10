import { afterEach, describe, expect, it, vi } from 'vitest'
import { drawDeepTalkQuestion, pickDeepTalkQuestion } from '../src/lib/deepTalkSelection'
import type { DeepTalkQuestion } from '../src/data/deepTalkQuestions'

afterEach(() => vi.restoreAllMocks())
const questions = (ids: number[]): DeepTalkQuestion[] => ids.map((id) => ({ id, categoryId: 'test', text: `Question ${id}` }))

describe('Deep Talk selection', () => {
  it('returns null for empty pools without sampling randomness or changing history', () => {
    const random = vi.spyOn(Math, 'random')
    const used = new Set([90])
    expect(drawDeepTalkQuestion([], [90, 10], used, 90)).toBeNull()
    expect(pickDeepTalkQuestion([], used, 90)).toBeNull()
    expect([...used]).toEqual([90])
    expect(random).not.toHaveBeenCalled()
  })

  it('repeats a single question safely after each exhaustion', () => {
    const pool = questions([10])
    const used = new Set<number>()
    const deck: number[] = []
    for (let i = 0; i < 20; i++) {
      expect(drawDeepTalkQuestion(pool, deck, used, 10)).toBe(pool[0])
      expect(pickDeepTalkQuestion(pool, used, 10)).toBe(pool[0])
      expect([...used]).toEqual([10])
    }
  })

  it('exhausts each shuffled deck without repeating and avoids an immediate repeat at the boundary', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const pool = questions([10, 30, 90])
    const used = new Set<number>()
    const deck: number[] = []
    let current: number | undefined
    const initial: number[] = []
    for (let i = 0; i < pool.length; i++) {
      const next = drawDeepTalkQuestion(pool, deck, used, current)!
      initial.push(next.id)
      current = next.id
    }
    expect(new Set(initial).size).toBe(pool.length)
    const next = drawDeepTalkQuestion(pool, deck, used, current)!
    expect(next.id).not.toBe(current)
    const following = drawDeepTalkQuestion(pool, deck, used, next.id)!
    expect(following.id).not.toBe(next.id)
  })

  it('discards stale, already-used, and out-of-filter deck entries in a finite pass', () => {
    const pool = questions([30, 90])
    const used = new Set([30, 500])
    const deck = [999, 30, 999, 90]
    expect(drawDeepTalkQuestion(pool, deck, used, 30)).toBe(pool[1])
    expect(deck).toEqual([])
    expect(used.has(500)).toBe(true)
  })

  it('includes unqueued fresh questions before clearing the used set', () => {
    const pool = questions([10, 30, 90])
    const used = new Set([10, 30, 500])
    expect(drawDeepTalkQuestion(pool, [], used, 30)).toBe(pool[2])
    expect([...used]).toEqual([10, 30, 500, 90])
  })

  it('keeps a jumped or deeper-picked question used when its ID remains in the deck', () => {
    const pool = questions([10, 30, 90])
    const used = new Set([30])
    const deck = [30, 10, 90]
    expect(drawDeepTalkQuestion(pool, deck, used, 30)?.id).toBe(10)
    expect(drawDeepTalkQuestion(pool, deck, used, 10)?.id).toBe(90)
  })

  it('resets only the exhausted pool, preserving questions used in other levels', () => {
    const pool = questions([10, 30])
    const used = new Set([10, 30, 90])
    expect(pickDeepTalkQuestion(pool, used, 30)?.id).toBe(10)
    expect(used.has(90)).toBe(true)
    expect(pickDeepTalkQuestion(pool, used, 10)?.id).toBe(30)
  })

  it('uses all fresh deeper questions before repeating any', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const pool = questions([10, 30, 90])
    const used = new Set<number>()
    const selected = [pickDeepTalkQuestion(pool, used), pickDeepTalkQuestion(pool, used), pickDeepTalkQuestion(pool, used)]
    expect(selected.map((q) => q?.id)).toEqual([10, 30, 90])
    expect(pickDeepTalkQuestion(pool, used, 90)?.id).not.toBe(90)
  })

  it('deduplicates question IDs and leaves the question content untouched', () => {
    const pool = questions([10, 10, 30])
    const before = structuredClone(pool)
    const used = new Set<number>()
    const deck: number[] = []
    const first = drawDeepTalkQuestion(pool, deck, used)!
    const second = drawDeepTalkQuestion(pool, deck, used, first.id)!
    expect(first.id).not.toBe(second.id)
    expect(pool).toEqual(before)
  })
})
