import { StrictMode, act, type HTMLAttributes, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Splash from '../src/components/Splash'
import { waitForReady } from '../src/lib/splashReadiness'

const motionState = vi.hoisted(() => ({ reduce: false, exit: undefined as unknown }))
vi.mock('motion/react', async () => {
  const { createElement } = await import('react')
  type MotionProps = HTMLAttributes<HTMLElement> & { initial?: unknown; animate?: unknown; exit?: unknown; transition?: unknown }
  const mock = (tag: 'div' | 'svg' | 'g' | 'path' | 'p') => function Mock(props: MotionProps) {
    const { initial, animate, exit, transition, ...dom } = props
    if (dom.role === 'status') motionState.exit = exit
    return createElement(tag, dom)
  }
  return {
    AnimatePresence: ({ children }: { children: ReactNode }) => children,
    useReducedMotion: () => motionState.reduce,
    motion: { div: mock('div'), svg: mock('svg'), g: mock('g'), path: mock('path'), p: mock('p') },
  }
})
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root
let host: HTMLDivElement
let readyState: ReturnType<typeof vi.spyOn>
let addLoad: ReturnType<typeof vi.spyOn>
let removeLoad: ReturnType<typeof vi.spyOn>
const fontsDescriptor = Object.getOwnPropertyDescriptor(document, 'fonts')

function fonts(ready?: Promise<unknown>) {
  Object.defineProperty(document, 'fonts', { configurable: true, value: ready ? { ready } : undefined })
}
function deferred() {
  let resolve!: () => void
  let reject!: (error: Error) => void
  const promise = new Promise<void>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}
beforeEach(() => {
  vi.useFakeTimers()
  motionState.reduce = false
  motionState.exit = undefined
  readyState = vi.spyOn(document, 'readyState', 'get').mockReturnValue('complete')
  addLoad = vi.spyOn(window, 'addEventListener')
  removeLoad = vi.spyOn(window, 'removeEventListener')
  fonts(Promise.resolve())
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  if (fontsDescriptor) Object.defineProperty(document, 'fonts', fontsDescriptor)
  else Reflect.deleteProperty(document, 'fonts')
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
})
function render(strict = false) { act(() => root.render(strict ? <StrictMode><Splash /></StrictMode> : <Splash />)) }
const visible = () => host.querySelector('[role="status"]') !== null
const loadAdds = () => addLoad.mock.calls.filter(([type]) => type === 'load')
const loadRemoves = () => removeLoad.mock.calls.filter(([type]) => type === 'load')
async function flush() { await act(async () => { await Promise.resolve() }) }
async function advance(ms: number) { await act(async () => vi.advanceTimersByTimeAsync(ms)) }
function load() { act(() => window.dispatchEvent(new Event('load'))) }

describe('Splash readiness lifecycle', () => {
  it('keeps an already-loaded splash visible for 1300ms and clears its unused maximum timer', async () => {
    render()
    await flush()
    expect(loadAdds()).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(1)
    await advance(1299)
    expect(visible()).toBe(true)
    await advance(1)
    expect(visible()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    expect(motionState.exit).toEqual({ opacity: 0, scale: 1.04, transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] } })
  })

  it('supports documents without the font loading API', async () => {
    fonts()
    render()
    await advance(1300)
    expect(visible()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('waits for delayed fonts and load, then removes the load listener and both timers', async () => {
    readyState.mockReturnValue('loading')
    const pending = deferred()
    fonts(pending.promise)
    render()
    expect(loadAdds()).toHaveLength(1)
    await advance(1500)
    expect(visible()).toBe(true)
    pending.resolve()
    await flush()
    expect(visible()).toBe(true)
    load()
    await flush()
    expect(visible()).toBe(false)
    expect(loadRemoves().some(([, listener]) => listener === loadAdds()[0][1])).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('removes the load listener immediately even when fonts are still loading', async () => {
    readyState.mockReturnValue('loading')
    const pending = deferred()
    fonts(pending.promise)
    render()
    load()
    expect(loadRemoves()).toHaveLength(1)
    await advance(2000)
    expect(visible()).toBe(true)
    pending.resolve()
    await flush()
    expect(visible()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('starts exit at the 3000ms maximum and releases a never-fired load listener', async () => {
    readyState.mockReturnValue('loading')
    const pending = deferred()
    fonts(pending.promise)
    render()
    await advance(2999)
    expect(visible()).toBe(true)
    await advance(1)
    expect(visible()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    expect(loadRemoves().some(([, listener]) => listener === loadAdds()[0][1])).toBe(true)
    pending.resolve()
    load()
    await flush()
    expect(visible()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('unmounts cleanly before the minimum with both readiness inputs pending', async () => {
    readyState.mockReturnValue('loading')
    const pending = deferred()
    fonts(pending.promise)
    render()
    await advance(500)
    act(() => root.render(null))
    expect(vi.getTimerCount()).toBe(0)
    expect(loadRemoves().some(([, listener]) => listener === loadAdds()[0][1])).toBe(true)
    pending.resolve()
    load()
    await advance(10000)
    expect(visible()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not let late readiness from an unmounted splash hide a new mount', async () => {
    const oldFonts = deferred()
    fonts(oldFonts.promise)
    render()
    act(() => root.render(null))
    const newFonts = deferred()
    fonts(newFonts.promise)
    render()
    await advance(1300)
    oldFonts.resolve()
    await flush()
    expect(visible()).toBe(true)
    expect(vi.getTimerCount()).toBe(1)
    newFonts.resolve()
    await flush()
    expect(visible()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('cleans up Strict Mode effect replay and all resources after completion', async () => {
    readyState.mockReturnValue('loading')
    render(true)
    expect(loadAdds()).toHaveLength(2)
    expect(loadRemoves().some(([, listener]) => listener === loadAdds()[0][1])).toBe(true)
    expect(vi.getTimerCount()).toBe(2)
    load()
    await advance(1300)
    expect(visible()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    for (const [, listener] of loadAdds()) {
      expect(loadRemoves().some(([, removed]) => removed === listener)).toBe(true)
    }
  })

  it('contains font readiness rejection and throwing font getters', async () => {
    fonts(Promise.reject(new Error('Fonts unavailable')))
    render()
    await advance(1300)
    expect(visible()).toBe(false)
    act(() => root.render(null))
    Object.defineProperty(document, 'fonts', { configurable: true, get() { throw new Error('Fonts blocked') } })
    render()
    await advance(1300)
    expect(visible()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('preserves reduced-motion minimum duration and the 0.3 second fade', async () => {
    motionState.reduce = true
    render()
    await advance(1299)
    expect(visible()).toBe(true)
    await advance(1)
    expect(visible()).toBe(false)
    expect(motionState.exit).toEqual({ opacity: 0, transition: { duration: 0.3 } })
  })
})

describe('waitForReady cancellation', () => {
  it('cancels before starting without attaching a load listener', async () => {
    readyState.mockReturnValue('loading')
    const controller = new AbortController()
    controller.abort()
    await expect(waitForReady(controller.signal)).resolves.toBeUndefined()
    expect(loadAdds()).toHaveLength(0)
  })

  it('resolves cancellation and removes the exact listener while fonts remain pending', async () => {
    readyState.mockReturnValue('loading')
    const pending = deferred()
    fonts(pending.promise)
    const controller = new AbortController()
    const ready = waitForReady(controller.signal)
    controller.abort()
    await expect(ready).resolves.toBeUndefined()
    expect(loadAdds()).toHaveLength(1)
    expect(loadRemoves()[0][1]).toBe(loadAdds()[0][1])
    const count = loadRemoves().length
    pending.resolve()
    load()
    await Promise.resolve()
    expect(loadRemoves()).toHaveLength(count)
  })
})
