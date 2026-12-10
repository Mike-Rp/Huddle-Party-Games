import { act, type HTMLAttributes, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DeepTalkCategory, DeepTalkQuestion } from '../src/data/deepTalkQuestions'

const data = vi.hoisted(() => ({ questions: [] as DeepTalkQuestion[], categories: [] as DeepTalkCategory[], feedback: vi.fn() }))
vi.mock('@/data/deepTalkQuestions', () => ({ deepTalkQuestions: data.questions, deepTalkCategories: data.categories }))
vi.mock('@/lib/store', async () => {
  const players = await import('../src/lib/players')
  const { shuffle } = await vi.importActual<typeof import('../src/lib/store')>('../src/lib/store')
  return { ...players, shuffle, useStore: () => ({ players: players.DEFAULT_PLAYERS.slice(0, 2), haptics: false,
    feedback: data.feedback, bumpStats: () => {} }) }
})
vi.mock('@/lib/useHowTo', () => ({ useHowTo: () => ({ open: false, show: () => {}, close: () => {} }) }))
vi.mock('@/components/HowToPlay', () => ({ default: () => null }))
vi.mock('@/components/AddPlayer', () => ({ default: () => null }))
vi.mock('@/components/GameShell', () => ({ default: ({ children, actions }: { children: ReactNode; actions: ReactNode }) => <>{children}{actions}</>, goHome: () => {} }))
vi.mock('motion/react', async () => {
  const { createElement } = await import('react')
  type Props = HTMLAttributes<HTMLElement> & {
    initial?: unknown; animate?: unknown; exit?: unknown; transition?: unknown; whileTap?: unknown; layout?: unknown; layoutId?: unknown
  }
  const mock = (tag: 'div' | 'span' | 'button') => function Mock(props: Props) {
    const { initial, animate, exit, transition, whileTap, layout, layoutId, ...dom } = props
    return createElement(tag, dom)
  }
  return { AnimatePresence: ({ children }: { children: ReactNode }) => children,
    useReducedMotion: () => false, motion: { div: mock('div'), span: mock('span'), button: mock('button') } }
})
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root
let host: HTMLDivElement
beforeEach(() => {
  vi.resetModules()
  data.feedback.mockClear()
  data.categories.splice(0, data.categories.length,
    { id: 'warm', name: 'Warm category', icon: 'coffee', level: 'warm-up', range: [10, 10] },
    { id: 'closer', name: 'Closer category', icon: 'heart-handshake', level: 'closer', range: [30, 30] },
    { id: 'deep', name: 'Deep category', icon: 'brain', level: 'deep', range: [90, 90] },
  )
  data.questions.splice(0, data.questions.length,
    { id: 10, categoryId: 'warm', text: 'Warm question text' },
    { id: 30, categoryId: 'closer', text: 'Closer question text' },
    { id: 90, categoryId: 'deep', text: 'Deep question text' },
  )
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.restoreAllMocks()
})
async function render() {
  const { default: DeepTalk } = await import('../src/screens/DeepTalk')
  act(() => root.render(<DeepTalk />))
}
function findButton(label: string) {
  return Array.from(host.querySelectorAll('button')).find((button) =>
    button.getAttribute('aria-label') === label || button.textContent?.trim() === label)!
}
function click(label: string) {
  const button = findButton(label)
  expect(button, `Missing control: ${label}`).toBeDefined()
  act(() => button.click())
}
async function jump(value: string) {
  const user = userEvent.setup()
  const input = host.querySelector<HTMLInputElement>('#jump')!
  await act(async () => { await user.clear(input); if (value) await user.type(input, value) })
}

describe('Deep Talk question flow with sparse datasets', () => {
  it('derives input bounds from the dataset and rejects holes and fractional IDs', async () => {
    await render()
    const input = host.querySelector<HTMLInputElement>('#jump')!
    expect(input.min).toBe('10')
    expect(input.max).toBe('90')
    expect(input.placeholder).toBe('10 to 90')
    for (const invalid of ['20', '10.5', '200']) {
      await jump(invalid)
      expect(findButton('Start talking').disabled).toBe(true)
    }
    await jump('90')
    expect(findButton('Start talking').disabled).toBe(false)
    click('Start talking')
    expect(host.textContent).toContain('Deep question text')
  })

  it('keeps a single-question pool playable across repeated skips, turns, and rounds', async () => {
    await render()
    click('Warm category')
    click('Start talking')
    for (let i = 0; i < 5; i++) {
      click('Skip')
      expect(host.textContent).toContain('Warm question text')
      expect(host.textContent).toContain("Maya's turn")
    }
    expect(host.textContent).toContain('Skipped 5')
    click('Next player')
    expect(host.textContent).toContain("Leo's turn")
    click('Finish round')
    expect(host.textContent).toContain('Everyone spoke.')
    click('Next round')
    expect(host.textContent).toContain('Warm question text')
    expect(host.textContent).toContain("Maya's turn")
  })

  it('blocks empty filters but supports an explicit jump as a safe singleton fallback', async () => {
    await render()
    click('Warm category')
    click('Deep')
    expect(findButton('No cards match. Try Mixed.').disabled).toBe(true)
    await jump('90')
    click('Start talking')
    click('Skip')
    click('Next player')
    expect(host.textContent).toContain('Deep question text')
    expect(host.textContent).toContain("Leo's turn")
    click('Finish round')
    click('Next round')
    expect(host.textContent).toContain('Deep question text')
  })

  it('accepts jumps outside nonempty filters and returns to that filtered deck on skip', async () => {
    await render()
    click('Warm category')
    await jump('90')
    click('Start talking')
    expect(host.textContent).toContain('Deep question text')
    click('Skip')
    expect(host.textContent).toContain('Warm question text')
    expect(host.textContent).not.toContain('Deep question text')
  })

  it('cycles through deeper levels using the existing cross-category fallback', async () => {
    await render()
    click('Warm category')
    click('Start talking')
    for (const text of ['Closer question text', 'Deep question text', 'Warm question text']) {
      click('Deeper')
      expect(host.textContent).toContain(text)
    }
  })

  it('leaves the current card intact if the next level has no questions', async () => {
    const warm = data.questions.filter((q) => q.categoryId === 'warm')
    data.questions.splice(0, data.questions.length, ...warm)
    await render()
    click('Start talking')
    const before = data.feedback.mock.calls.length
    click('Deeper')
    expect(host.textContent).toContain('Warm question text')
    expect(data.feedback.mock.calls).toHaveLength(before)
    click('Skip')
    expect(host.textContent).toContain('Warm question text')
  })

  it('avoids repeats through a normal deck and preserves the player on skips', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    await render()
    click('Start talking')
    const shown: string[] = []
    for (let i = 0; i < 3; i++) {
      shown.push(data.questions.find((q) => host.textContent?.includes(q.text))!.text)
      expect(host.textContent).toContain("Maya's turn")
      click('Skip')
    }
    expect(new Set(shown).size).toBe(3)
    expect(host.textContent).not.toContain(shown[2])
  })

  it('handles an entirely empty dataset without enabling start or showing invalid bounds', async () => {
    data.questions.length = 0
    await render()
    const input = host.querySelector<HTMLInputElement>('#jump')!
    expect(input.min).toBe('')
    expect(input.max).toBe('')
    expect(findButton('No cards match. Try Mixed.').disabled).toBe(true)
    await jump('10')
    expect(findButton('Start talking').disabled).toBe(true)
    expect(host.textContent).not.toContain('undefined')
  })
})
