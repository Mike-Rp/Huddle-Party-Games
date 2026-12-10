import { StrictMode, act, type HTMLAttributes, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Impostor from '../src/screens/Impostor'
import { createInitialState, STORAGE_KEY, type State } from '../src/lib/impostorSession'
import { DEFAULT_PLAYERS } from '../src/lib/players'
import { impostorWords } from '../src/data/impostorWords'

const feedback = vi.hoisted(() => vi.fn())
vi.mock('@/lib/store', async () => {
  const players = await import('../src/lib/players')
  return { ...players, useStore: () => ({ players: players.DEFAULT_PLAYERS, contentMode: 'family', haptics: false, feedback, bumpStats: () => {} }),
    shuffle: (values: unknown[]) => [...values] }
})
vi.mock('@/lib/useHowTo', () => ({ useHowTo: () => ({ open: false, show: () => {}, close: () => {} }) }))
vi.mock('@/components/HowToPlay', () => ({ default: () => null }))
vi.mock('@/components/impostor/RosterEditor', () => ({ default: () => null }))
vi.mock('@/components/impostor/RoleCard', () => ({ default: () => null, CARD_WIDTH: '300px' }))
vi.mock('@/components/impostor/Verdict', () => ({ default: () => null }))
vi.mock('@/screens/ImpostorRoom', () => ({ default: () => null }))
vi.mock('@/components/GameShell', () => ({ default: ({ children, actions }: { children: ReactNode; actions: ReactNode }) => <>{children}{actions}</> }))
vi.mock('motion/react', async () => {
  const { createElement } = await import('react')
  type Props = HTMLAttributes<HTMLElement> & {
    initial?: unknown; animate?: unknown; exit?: unknown; transition?: unknown; whileTap?: unknown; layout?: unknown
  }
  const mock = (tag: 'div' | 'span' | 'button' | 'circle') => function Mock(props: Props) {
    const { initial, animate, exit, transition, whileTap, layout, ...dom } = props
    return createElement(tag, dom)
  }
  return {
    AnimatePresence: ({ children }: { children: ReactNode }) => children,
    useReducedMotion: () => false,
    motion: { div: mock('div'), span: mock('span'), button: mock('button'), circle: mock('circle') },
  }
})
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root
let host: HTMLDivElement
let now: number

beforeEach(() => {
  vi.useFakeTimers()
  now = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  feedback.mockClear()
  sessionStorage.clear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  sessionStorage.clear()
  vi.clearAllTimers()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function render(left = 117, strict = false) {
  const state: State = {
    ...createInitialState(), phase: 'discuss', lineup: structuredClone(DEFAULT_PLAYERS),
    entry: structuredClone(impostorWords[0]), clues: [impostorWords[0].clues[0]], impostorIds: ['p4'],
    alive: ['p1', 'p2', 'p3', 'p4'], dealIdx: 3, viewed: true, starterId: 'p1', timerOn: true, timerLeft: left,
  }
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  act(() => root.render(strict ? <StrictMode><Impostor /></StrictMode> : <Impostor />))
}
function saved(): State { return JSON.parse(sessionStorage.getItem(STORAGE_KEY)!) }
function click(text: string) {
  const button = Array.from(host.querySelectorAll('button')).find((button) => button.textContent?.trim() === text)
  expect(button, `Missing control: ${text}`).toBeDefined()
  act(() => button!.click())
}
async function elapsed(ms: number, deliveredTimerMs = ms) {
  now += ms
  await act(async () => vi.advanceTimersByTimeAsync(deliveredTimerMs))
}
function refresh(event: 'focus' | 'pageshow' | 'visibilitychange') {
  act(() => (event === 'visibilitychange' ? document : window).dispatchEvent(new Event(event)))
}
const expiryCount = () => feedback.mock.calls.filter(([kind]) => kind === 'reveal').length

describe('Impostor discussion clock', () => {
  it('restores paused without counting time away and resumes from the saved remainder', async () => {
    render()
    expect(vi.getTimerCount()).toBe(0)
    await elapsed(60000)
    expect(saved().timerLeft).toBe(117)
    click('Resume')
    expect(vi.getTimerCount()).toBe(1)
    await elapsed(1000)
    expect(saved().timerLeft).toBe(116)
    expect(host.textContent).toContain('1:56')
  })

  it('catches up elapsed time when only one throttled interval callback is delivered', async () => {
    render(180)
    click('Start')
    await elapsed(17300, 1000)
    expect(saved().timerLeft).toBe(163)
    expect(host.textContent).toContain('2:43')
    await elapsed(9700, 1000)
    expect(saved().timerLeft).toBe(153)
  })

  it('preserves pause, resume, and reset semantics', async () => {
    render()
    click('Resume')
    await elapsed(2000)
    expect(saved().timerLeft).toBe(115)
    click('Pause')
    expect(vi.getTimerCount()).toBe(0)
    await elapsed(60000)
    refresh('focus')
    expect(saved().timerLeft).toBe(115)
    click('Resume')
    await elapsed(1000)
    expect(saved().timerLeft).toBe(114)
    click('Reset')
    expect(saved().timerLeft).toBe(180)
    expect(vi.getTimerCount()).toBe(0)
    await elapsed(10000)
    expect(saved().timerLeft).toBe(180)
    click('Start')
    await elapsed(1000)
    expect(saved().timerLeft).toBe(179)
  })

  it('pauses during forgotten-card flow and resumes only the previously running timer on return', async () => {
    render()
    click('Resume')
    await elapsed(2000)
    click('I forgot my card')
    expect(saved().phase).toBe('forgotPick')
    expect(vi.getTimerCount()).toBe(0)
    await elapsed(60000)
    expect(saved().timerLeft).toBe(115)
    click('Cancel')
    expect(saved().phase).toBe('discuss')
    expect(vi.getTimerCount()).toBe(1)
    await elapsed(1000)
    expect(saved().timerLeft).toBe(114)
    click('Pause')
    click('I forgot my card')
    click('Cancel')
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each(['focus', 'pageshow', 'visibilitychange'] as const)('refreshes immediately on %s after throttling', (event) => {
    render(180)
    click('Start')
    now += 65200
    refresh(event)
    expect(saved().timerLeft).toBe(115)
    refresh(event)
    expect(saved().timerLeft).toBe(115)
  })

  it('uses whole-second boundaries without accumulating fractional callback drift', async () => {
    render(180)
    click('Start')
    now = 999
    refresh('focus')
    expect(saved().timerLeft).toBe(180)
    now = 1000
    refresh('focus')
    expect(saved().timerLeft).toBe(179)
    now = 1999
    refresh('focus')
    expect(saved().timerLeft).toBe(179)
    now = 6701
    refresh('focus')
    expect(saved().timerLeft).toBe(174)
    now = 10000
    refresh('focus')
    expect(saved().timerLeft).toBe(170)
  })

  it('expires once at zero, stops scheduled work, and never forces voting', async () => {
    render(2, true)
    click('Resume')
    await elapsed(10000, 1000)
    expect(saved().timerLeft).toBe(0)
    expect(saved().phase).toBe('discuss')
    expect(host.textContent).toContain("Time's up, vote when ready")
    expect(expiryCount()).toBe(1)
    expect(vi.getTimerCount()).toBe(0)
    for (const event of ['focus', 'pageshow', 'visibilitychange'] as const) refresh(event)
    await elapsed(100000)
    expect(saved().timerLeft).toBe(0)
    expect(expiryCount()).toBe(1)
    click('Reset')
    click('Start')
    await elapsed(200000, 1000)
    expect(expiryCount()).toBe(2)
    expect(saved().timerLeft).toBe(0)
  })

  it('restores an expired timer paused without replaying its completion cue', async () => {
    render(0, true)
    await elapsed(10000)
    expect(vi.getTimerCount()).toBe(0)
    expect(expiryCount()).toBe(0)
    expect(saved().phase).toBe('discuss')
    const resume = Array.from(host.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Resume')
    expect(resume?.disabled).toBe(true)
  })

  it('stops the timer on Vote now and ignores later clock events', async () => {
    render()
    click('Resume')
    await elapsed(3000)
    click('Vote now')
    expect(saved().phase).toBe('vote')
    expect(vi.getTimerCount()).toBe(0)
    await elapsed(60000)
    refresh('focus')
    expect(saved().timerLeft).toBe(114)
    expect(expiryCount()).toBe(0)
  })

  it('uses monotonic elapsed time rather than system clock adjustments', async () => {
    render()
    click('Resume')
    vi.setSystemTime(new Date('2030-01-01T00:00:00Z'))
    await elapsed(1000)
    expect(saved().timerLeft).toBe(116)
    vi.setSystemTime(new Date('2000-01-01T00:00:00Z'))
    await elapsed(1000)
    expect(saved().timerLeft).toBe(115)
  })

  it('cleans up on unmount and prevents queued callbacks after Strict Mode mounting', async () => {
    const interval = vi.spyOn(globalThis, 'setInterval')
    const addWindow = vi.spyOn(window, 'addEventListener')
    const removeWindow = vi.spyOn(window, 'removeEventListener')
    const addDocument = vi.spyOn(document, 'addEventListener')
    const removeDocument = vi.spyOn(document, 'removeEventListener')
    render(117, true)
    click('Resume')
    expect(vi.getTimerCount()).toBe(1)
    const queued = interval.mock.calls.at(-1)![0]
    act(() => root.render(null))
    const persisted = sessionStorage.getItem(STORAGE_KEY)
    expect(vi.getTimerCount()).toBe(0)
    now += 200000
    if (typeof queued === 'function') act(() => queued())
    await elapsed(10000)
    expect(sessionStorage.getItem(STORAGE_KEY)).toBe(persisted)
    expect(expiryCount()).toBe(0)
    for (const event of ['focus', 'pageshow']) {
      const handler = addWindow.mock.calls.find(([name]) => name === event)![1]
      expect(removeWindow.mock.calls.some(([name, removed]) => name === event && removed === handler)).toBe(true)
    }
    const visibility = addDocument.mock.calls.find(([name]) => name === 'visibilitychange')![1]
    expect(removeDocument.mock.calls.some(([name, removed]) => name === 'visibilitychange' && removed === visibility)).toBe(true)
  })
})
