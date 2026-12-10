import { act, type HTMLAttributes, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LastSip from '../src/screens/LastSip'
import { lastSipDeck, type LastSipCard } from '../src/data/lastSipDeck'
import type { CoinFlipHandle, CoinSide } from '../src/components/CoinFlip'

const state = vi.hoisted(() => ({
  plans: [] as LastSipCard[][], shuffle: vi.fn(), feedback: vi.fn(), bumpStats: vi.fn(), flip: vi.fn(),
  sober: false, family: false,
  tap: undefined as (() => void) | undefined,
  drag: undefined as ((event: unknown, info: { offset: { x: number }; velocity: { x: number } }) => void) | undefined,
}))
vi.mock('@/lib/store', () => ({
  shuffle: (cards: LastSipCard[]) => state.shuffle(cards),
  useStore: () => ({ ageVerified: true, setAgeVerified: () => {}, nonAlcohol: state.sober, setNonAlcohol: () => {},
    contentMode: state.family ? 'family' : 'friends', haptics: false, feedback: state.feedback, bumpStats: state.bumpStats }),
}))
vi.mock('@/lib/useHowTo', () => ({ useHowTo: () => ({ open: false, show: () => {}, close: () => {} }) }))
vi.mock('@/components/HowToPlay', () => ({ default: () => null }))
vi.mock('@/components/Sheet', () => ({ default: () => null }))
vi.mock('@/components/GameShell', () => ({
  default: ({ status, subbar, children, actions }: { status: ReactNode; subbar: ReactNode; children: ReactNode; actions: ReactNode }) =>
    <><output data-testid="status">{status}</output><div data-testid="rules">{subbar}</div>{children}{actions}</>,
  goHome: () => {},
}))
vi.mock('@/components/CoinFlip', async () => {
  const { forwardRef, useImperativeHandle } = await import('react')
  return { default: forwardRef<CoinFlipHandle>(function CoinMock(_props, ref) {
    useImperativeHandle(ref, () => ({ flip: state.flip }), [])
    return <span />
  }) }
})
vi.mock('motion/react', async () => {
  const { createElement } = await import('react')
  type Props = HTMLAttributes<HTMLElement> & {
    initial?: unknown; animate?: unknown; exit?: unknown; transition?: unknown; whileTap?: unknown; layout?: unknown;
    custom?: unknown; drag?: unknown; dragSnapToOrigin?: unknown; dragElastic?: unknown; whileDrag?: unknown;
    onTap?: () => void; onDragEnd?: typeof state.drag
  }
  const mock = (tag: 'div' | 'span' | 'button' | 'p') => function Mock(props: Props) {
    const { initial, animate, exit, transition, whileTap, layout, custom, drag, dragSnapToOrigin, dragElastic, whileDrag,
      onTap, onDragEnd, ...dom } = props
    if (onTap) { state.tap = onTap; state.drag = onDragEnd }
    return createElement(tag, dom)
  }
  return { AnimatePresence: ({ children }: { children: ReactNode }) => children, useReducedMotion: () => false,
    motion: { div: mock('div'), span: mock('span'), button: mock('button'), p: mock('p') } }
})
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root
let host: HTMLDivElement
beforeEach(() => {
  state.plans = []
  state.shuffle.mockReset().mockImplementation((cards: LastSipCard[]) => [...(state.plans.shift() ?? cards)])
  state.feedback.mockClear()
  state.bumpStats.mockClear()
  state.flip.mockReset().mockResolvedValue('heads')
  state.sober = false
  state.family = false
  state.tap = undefined
  state.drag = undefined
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove(); vi.restoreAllMocks() })

const card = (id: string) => lastSipDeck.find((card) => card.id === id)!
function render(...decks: string[][]) {
  state.plans = decks.map((ids) => ids.map(card))
  act(() => root.render(<LastSip />))
}
function findButton(text: string) {
  return Array.from(host.querySelectorAll('button')).find((button) => button.textContent?.trim() === text)!
}
function click(text: string) {
  const button = findButton(text)
  expect(button, `Missing control: ${text}`).toBeDefined()
  act(() => button.click())
}
function tap() { act(() => state.tap?.()) }
const status = () => host.querySelector('[data-testid="status"]')?.textContent
const ruleTexts = () => Array.from(host.querySelectorAll('[data-testid="rules"] .truncate')).map((node) => node.textContent)
const label = (id: string, sober = false) => (sober ? card(id).soberPrompt : card(id).prompt).split('.')[0]

describe('Last Sip deck transitions', () => {
  it('processes a first-card rule from the actual reshuffled deck', () => {
    render(['d1'], ['r4', 'd2'])
    click('Next card')
    expect(status()).toBe('Card 1 of 2')
    expect(host.textContent).toContain(card('r4').prompt)
    expect(ruleTexts()).toEqual([label('r4')])
    expect(state.bumpStats).toHaveBeenCalledExactlyOnceWith({ rounds: 1 })
    expect(state.shuffle).toHaveBeenCalledTimes(2)
  })

  it.each(['sober', 'family'] as const)('uses the %s rule prompt at rollover', (mode) => {
    state[mode] = true
    render(['d1'], ['r4'])
    click('Next card')
    expect(ruleTexts()).toEqual([label('r4', true)])
    expect(host.textContent).toContain(card('r4').soberPrompt)
  })

  it('maintains the three-rule limit when a fresh deck starts with another rule', () => {
    render(['d1', 'r1', 'r2', 'r3'], ['r4', 'd2'])
    for (let i = 0; i < 3; i++) click('Next card')
    expect(ruleTexts()).toEqual([label('r3'), label('r2'), label('r1')])
    click('Next card')
    expect(ruleTexts()).toEqual([label('r4'), label('r3'), label('r2')])
    expect(host.querySelectorAll('[aria-label="Clear rule"]')).toHaveLength(3)
  })

  it('moves a repeated rule to the front without duplication and preserves clearing', () => {
    render(['d1', 'r1', 'r2', 'r3'], ['r2', 'd2'])
    for (let i = 0; i < 4; i++) click('Next card')
    expect(ruleTexts()).toEqual([label('r2'), label('r3'), label('r1')])
    act(() => (host.querySelector('[aria-label="Clear rule"]') as HTMLButtonElement).click())
    expect(ruleTexts()).toEqual([label('r3'), label('r1')])
    expect(status()).toBe('Card 1 of 2')
  })

  it('counts only completed decks, once per rollover', () => {
    render(['d1', 'd2'], ['r1', 'd3'], ['r2', 'd4'])
    click('Next card')
    expect(state.bumpStats).not.toHaveBeenCalled()
    click('Next card')
    expect(state.bumpStats).toHaveBeenCalledTimes(1)
    click('Next card')
    expect(state.bumpStats).toHaveBeenCalledTimes(1)
    click('Next card')
    expect(state.bumpStats.mock.calls).toEqual([[{ rounds: 1 }], [{ rounds: 1 }]])
    expect(ruleTexts()).toEqual([label('r2'), label('r1')])
  })

  it('accepts only one transition from rapid button, tap, and swipe actions in the same render', () => {
    render(['d1'], ['r1', 'r2'])
    const next = findButton('Next card')
    const tapBeforeRender = state.tap!
    const swipeBeforeRender = state.drag!
    act(() => {
      next.click()
      next.click()
      tapBeforeRender()
      swipeBeforeRender(null, { offset: { x: -150 }, velocity: { x: -700 } })
    })
    expect(status()).toBe('Card 1 of 2')
    expect(ruleTexts()).toEqual([label('r1')])
    expect(state.bumpStats).toHaveBeenCalledTimes(1)
    expect(state.shuffle).toHaveBeenCalledTimes(2)
    expect(state.feedback.mock.calls.filter(([kind]) => kind === 'card')).toHaveLength(1)
    // Motion can retain outgoing-card handlers until the exit animation finishes.
    act(() => {
      tapBeforeRender()
      swipeBeforeRender(null, { offset: { x: -150 }, velocity: { x: -700 } })
    })
    expect(status()).toBe('Card 1 of 2')
    expect(state.bumpStats).toHaveBeenCalledTimes(1)
    expect(state.shuffle).toHaveBeenCalledTimes(2)
    click('Next card')
    expect(status()).toBe('Card 2 of 2')
    expect(ruleTexts()).toEqual([label('r2'), label('r1')])
  })

  it('keeps trivia reveal as a separate tap and resets answers for the next deck', () => {
    render(['t1'], ['t2', 'd1'])
    expect(host.textContent).not.toContain(card('t1').answer)
    const reveal = state.tap!
    act(() => { reveal(); reveal(); reveal() })
    expect(status()).toBe('Card 1 of 1')
    expect(host.textContent).toContain(card('t1').answer)
    expect(state.feedback.mock.calls.filter(([kind]) => kind === 'reveal')).toHaveLength(1)
    expect(state.bumpStats).not.toHaveBeenCalled()
    tap()
    expect(status()).toBe('Card 1 of 2')
    expect(host.textContent).toContain(card('t2').prompt)
    expect(host.textContent).not.toContain(card('t2').answer)
    tap()
    expect(host.textContent).toContain(card('t2').answer)
  })

  it('keeps direct next-card and swipe navigation available before trivia is revealed', () => {
    render(['t1', 't2'], ['r1'])
    click('Next card')
    expect(host.textContent).toContain(card('t2').prompt)
    act(() => state.drag?.(null, { offset: { x: 150 }, velocity: { x: 0 } }))
    expect(ruleTexts()).toEqual([label('r1')])
  })

  it('gates taps until the coin resolves and prevents duplicate flips or navigation while flipping', async () => {
    let resolve!: (side: CoinSide) => void
    state.flip.mockReturnValue(new Promise<CoinSide>((res) => { resolve = res }))
    render(['c1'], ['r1', 'd1'])
    tap()
    expect(state.bumpStats).not.toHaveBeenCalled()
    const flip = findButton('Flip the coin')
    act(() => { flip.click(); flip.click(); state.tap?.(); state.drag?.(null, { offset: { x: -150 }, velocity: { x: 0 } }) })
    expect(state.flip).toHaveBeenCalledTimes(1)
    expect(findButton('Next card').disabled).toBe(true)
    expect(status()).toBe('Card 1 of 1')
    expect(state.feedback.mock.calls.filter(([kind]) => kind === 'flip')).toHaveLength(1)
    await act(async () => resolve('tails'))
    expect(findButton('Next card').disabled).toBe(false)
    expect(state.feedback.mock.calls.filter(([kind]) => kind === 'success')).toHaveLength(1)
    tap()
    expect(ruleTexts()).toEqual([label('r1')])
    expect(state.bumpStats).toHaveBeenCalledExactlyOnceWith({ rounds: 1 })
  })

  it('clears a completed coin result when the new deck starts with another coin card', async () => {
    render(['c1'], ['c2', 'r1'])
    await act(async () => findButton('Flip the coin').click())
    tap()
    expect(host.textContent).toContain(card('c2').prompt)
    expect(findButton('Flip the coin')).toBeDefined()
    tap()
    expect(status()).toBe('Card 1 of 2')
    expect(state.bumpStats).toHaveBeenCalledTimes(1)
  })

  it('releases the navigation lock if an optional coin animation fails', async () => {
    state.flip.mockRejectedValue(new Error('Animation unavailable'))
    render(['c1'], ['r1'])
    await act(async () => findButton('Flip the coin').click())
    expect(findButton('Next card').disabled).toBe(false)
    expect(state.feedback.mock.calls.filter(([kind]) => kind === 'success')).toHaveLength(0)
    click('Next card')
    expect(ruleTexts()).toEqual([label('r1')])
  })
})
