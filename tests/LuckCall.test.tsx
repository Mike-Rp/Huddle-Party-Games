import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import LuckCall from '../src/components/LuckCall'
import * as luck from '../src/lib/luck'

const feedback = vi.hoisted(() => vi.fn())
vi.mock('@/lib/store', () => ({ useStore: () => ({ feedback, haptics: false }) }))
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  feedback.mockClear()
})

it('splits every possible card, die face and coin side equally between the two calls', () => {
  for (const [game, size] of [['coin', 2], ['card', 52], ['die', 6]] as const) {
    const draws = Array.from({ length: size }, (_, i) => luck.drawLuck(game, () => (i + 0.5) / size))
    expect(new Set(draws.map((result) => JSON.stringify(result))).size).toBe(size)
    for (const side of luck.games[game].options) {
      expect(draws.filter((draw) => draw.side === side)).toHaveLength(size / 2)
    }
    for (const draw of draws) {
      if (draw.game === 'card') expect(draw.side).toBe('♥♦'.includes(draw.suit) ? 'red' : 'black')
      if (draw.game === 'die') expect(draw.side).toBe([1, 3, 5].includes(draw.value) ? 'odd' : 'even')
    }
  }
})

it('offers all three games through Surprise Me', () => {
  expect([0, 0.5, 0.999].map(n => luck.surprise(() => n))).toEqual(['coin', 'card', 'die'])
})

function render() {
  vi.useFakeTimers()
  const host = document.createElement('div')
  const root = createRoot(host)
  const result = vi.fn()
  act(() => root.render(<StrictMode><LuckCall name="Alex" onResult={result} /></StrictMode>))
  const button = (text: string) => Array.from(host.querySelectorAll('button')).find(b => b.textContent?.trim() === text)!
  return { host, button, result, unmount: () => act(() => root.unmount()) }
}

it.each([
  ['Red or Black', 'red', 'black', 'card', 'deal', true],
  ['Surprise Me', 'even', 'odd', 'die', 'roll', false],
] as const)('settles %s once even on rapid double taps', (label, first, second, game, cue, won) => {
  const outcome = luck.drawLuck(game, () => 0)
  const draw = vi.spyOn(luck, 'drawLuck').mockReturnValue(outcome)
  vi.spyOn(luck, 'surprise').mockReturnValue(game)
  const { button, result, host, unmount } = render()
  act(() => button(label).click())
  expect(draw).not.toHaveBeenCalled()
  act(() => {
    button(first).click()
    button(second).click()
  })
  expect(draw).toHaveBeenCalledExactlyOnceWith(game)
  expect(feedback).toHaveBeenCalledWith(cue)
  expect(result).not.toHaveBeenCalled()
  act(() => { vi.advanceTimersByTime(2000) })
  expect(result).toHaveBeenCalledExactlyOnceWith(won)
  expect(host.textContent).toContain(won ? 'You called it.' : 'Not this time.')
  unmount()
})

it('does not score a pending roll after leaving the game', () => {
  const { button, result, unmount } = render()
  act(() => button('Odd or Even').click())
  act(() => button('odd').click())
  unmount()
  act(() => { vi.advanceTimersByTime(2000) })
  expect(result).not.toHaveBeenCalled()
})
