import { StrictMode, act, createRef, type HTMLAttributes } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CoinFlip, { type CoinFlipHandle, type CoinSide } from '../src/components/CoinFlip'

type Value = { get: () => number; set: (value: number) => void }
type Control = { stop: ReturnType<typeof vi.fn>; then: Promise<void>['then']; fail: () => void }
const state = vi.hoisted(() => ({ reduce: false, controls: [] as Control[], animate: vi.fn() }))
vi.mock('motion/react', async () => {
  const { useRef } = await import('react')
  state.animate.mockImplementation((value: Value, target: number | number[], options: { duration: number }) => {
    let resolve!: () => void
    let reject!: () => void
    const promise = new Promise<void>((res, rej) => { resolve = res; reject = () => rej(new Error('Animation failed')) })
    const timer = setTimeout(() => {
      value.set(Array.isArray(target) ? target[target.length - 1] : target)
      resolve()
    }, options.duration * 1000)
    const control = {
      then: promise.then.bind(promise),
      // Match Motion's stop behavior: do not assume stopping settles the thenable.
      stop: vi.fn(() => clearTimeout(timer)),
      fail: () => { clearTimeout(timer); reject() },
    }
    state.controls.push(control)
    return control
  })
  return {
    animate: state.animate,
    useMotionValue: (initial: number) => {
      const value = useRef(initial)
      const api = useRef({ get: () => value.current, set: (next: number) => { value.current = next } })
      return api.current
    },
    useTransform: () => 0,
    useReducedMotion: () => state.reduce,
    motion: { div: ({ children, className }: HTMLAttributes<HTMLDivElement>) => <div className={className}>{children}</div> },
  }
})
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root
let host: HTMLDivElement
let ref: ReturnType<typeof createRef<CoinFlipHandle>>

beforeEach(() => {
  vi.useFakeTimers()
  state.reduce = false
  state.controls = []
  state.animate.mockClear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  ref = createRef<CoinFlipHandle>()
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

type RenderOptions = { demo?: boolean; onFlipStart?: () => void; onResult?: (side: CoinSide) => void; strict?: boolean; size?: number }
function render({ demo = false, onFlipStart, onResult, strict = false, size = 160 }: RenderOptions = {}) {
  const coin = <CoinFlip ref={ref} demo={demo} onFlipStart={onFlipStart} onResult={onResult} size={size} />
  act(() => root.render(strict ? <StrictMode>{coin}</StrictMode> : coin))
}
async function advance(ms: number) { await act(async () => vi.advanceTimersByTimeAsync(ms)) }
function unmount() { act(() => root.render(null)) }

describe('CoinFlip lifecycle', () => {
  it('preserves normal flight and bounce timing and forced outcomes', async () => {
    const result = vi.fn()
    const start = vi.fn()
    render({ onFlipStart: start, onResult: result })
    const random = vi.spyOn(Math, 'random')
    const flip = ref.current!.flip('tails')
    expect(random).not.toHaveBeenCalled()
    random.mockRestore()
    const settled = vi.fn()
    void flip.then(settled)
    expect(start).toHaveBeenCalledTimes(1)
    expect(state.animate).toHaveBeenCalledTimes(2)
    expect(state.animate.mock.calls[0][1]).toBe(1980)
    expect(state.animate.mock.calls[0][2]).toEqual({ duration: 1.5, ease: [0.15, 0.6, 0.25, 1] })
    expect(state.animate.mock.calls[1][1]).toEqual([0, -176, 0])
    await advance(1500)
    expect(state.animate).toHaveBeenCalledTimes(3)
    expect(state.animate.mock.calls[2][1]).toEqual([0, -12.8, 0])
    expect(state.animate.mock.calls[2][2]).toEqual({ duration: 0.28, ease: 'easeOut' })
    await advance(279)
    expect(settled).not.toHaveBeenCalled()
    await advance(1)
    await expect(flip).resolves.toBe('tails')
    expect(result).toHaveBeenCalledExactlyOnceWith('tails')
  })

  it('preserves random heads/tails selection and starts a new flip after completion', async () => {
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.49).mockReturnValueOnce(0.5)
    render()
    const first = ref.current!.flip()
    await advance(1780)
    await expect(first).resolves.toBe('heads')
    const second = ref.current!.flip()
    expect(second).not.toBe(first)
    await advance(1780)
    await expect(second).resolves.toBe('tails')
  })

  it('shares the pending promise, including reentrant calls from onFlipStart', async () => {
    let reentrant: Promise<CoinSide> | undefined
    const start = vi.fn(() => { reentrant = ref.current!.flip('tails') })
    render({ onFlipStart: start })
    const flip = ref.current!.flip('heads')
    expect(reentrant).toBe(flip)
    expect(ref.current!.flip('tails')).toBe(flip)
    expect(start).toHaveBeenCalledTimes(1)
    await advance(1780)
    await expect(flip).resolves.toBe('heads')
  })

  for (const elapsed of [0, 1500]) {
    it(`stops animations and settles immediately when unmounted after ${elapsed}ms`, async () => {
      const result = vi.fn()
      render({ onResult: result })
      const handle = ref.current!
      const flip = handle.flip('tails')
      await advance(elapsed)
      const active = state.controls.filter((_, i) => elapsed === 0 ? i < 2 : i === 2)
      unmount()
      await expect(flip).resolves.toBe('tails')
      for (const control of active) expect(control.stop).toHaveBeenCalledTimes(1)
      expect(vi.getTimerCount()).toBe(0)
      await advance(10000)
      expect(result).not.toHaveBeenCalled()
      await expect(handle.flip('heads')).resolves.toBe('heads')
      expect(state.animate).toHaveBeenCalledTimes(elapsed === 0 ? 2 : 3)
    })
  }

  it('keeps the 300ms reduced-motion timing and cancels its pending delay', async () => {
    state.reduce = true
    const result = vi.fn()
    render({ onResult: result })
    const flip = ref.current!.flip('heads')
    await advance(299)
    expect(result).not.toHaveBeenCalled()
    await advance(1)
    await expect(flip).resolves.toBe('heads')
    expect(result).toHaveBeenCalledExactlyOnceWith('heads')
    expect(state.animate).not.toHaveBeenCalled()
    const interrupted = ref.current!.flip('tails')
    unmount()
    await expect(interrupted).resolves.toBe('tails')
    expect(vi.getTimerCount()).toBe(0)
    await advance(1000)
    expect(result).toHaveBeenCalledTimes(1)
  })

  it('uses updated result callbacks without restarting an active flip', async () => {
    const oldResult = vi.fn()
    const newResult = vi.fn()
    render({ onResult: oldResult })
    const flip = ref.current!.flip('heads')
    render({ onResult: newResult })
    expect(state.animate).toHaveBeenCalledTimes(2)
    await advance(1780)
    await expect(flip).resolves.toBe('heads')
    expect(oldResult).not.toHaveBeenCalled()
    expect(newResult).toHaveBeenCalledExactlyOnceWith('heads')
  })

  it('clears the busy guard and other animations if an animation fails', async () => {
    const result = vi.fn()
    render({ onResult: result })
    const flip = ref.current!.flip('heads')
    const rejection = expect(flip).rejects.toThrow('Coin flip animation failed')
    state.controls[0].fail()
    await rejection
    expect(result).not.toHaveBeenCalled()
    expect(state.controls[1].stop).toHaveBeenCalledTimes(1)
    const retry = ref.current!.flip('tails')
    await advance(1780)
    await expect(retry).resolves.toBe('tails')
  })

  it('clears the busy guard after a throwing start callback', async () => {
    render({ onFlipStart: () => { throw new Error('Start failed') } })
    await expect(ref.current!.flip('heads')).rejects.toThrow('Start failed')
    render()
    const retry = ref.current!.flip('tails')
    await advance(1780)
    await expect(retry).resolves.toBe('tails')
  })
})

describe('CoinFlip demo lifecycle', () => {
  it('keeps the initial 400ms delay and 1100ms gap between completed flips', async () => {
    const start = vi.fn()
    render({ demo: true, onFlipStart: start })
    await advance(399)
    expect(start).not.toHaveBeenCalled()
    await advance(1)
    expect(start).toHaveBeenCalledTimes(1)
    await advance(1780 + 1099)
    expect(start).toHaveBeenCalledTimes(1)
    await advance(1)
    expect(start).toHaveBeenCalledTimes(2)
  })

  it('cancels the initial delay when demo is disabled or unmounted', async () => {
    const start = vi.fn()
    render({ demo: true, onFlipStart: start })
    await advance(200)
    render({ demo: false, onFlipStart: start })
    expect(vi.getTimerCount()).toBe(0)
    await advance(5000)
    expect(start).not.toHaveBeenCalled()
    render({ demo: true, onFlipStart: start })
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('settles an interrupted demo flip and does not deliver a delayed result', async () => {
    const result = vi.fn()
    const start = vi.fn()
    render({ demo: true, onResult: result, onFlipStart: start })
    await advance(400)
    const pending = ref.current!.flip()
    render({ demo: false, onResult: result, onFlipStart: start })
    await expect(pending).resolves.toMatch(/heads|tails/)
    await advance(10000)
    expect(result).not.toHaveBeenCalled()
    expect(start).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
    const manual = ref.current!.flip('tails')
    await advance(1780)
    await expect(manual).resolves.toBe('tails')
    expect(result).toHaveBeenCalledExactlyOnceWith('tails')
  })

  it('settles a manual flip on demo mode changes and starts one new loop', async () => {
    const result = vi.fn()
    const start = vi.fn()
    render({ onResult: result, onFlipStart: start })
    const manual = ref.current!.flip('heads')
    render({ demo: true, onResult: result, onFlipStart: start })
    await expect(manual).resolves.toBe('heads')
    expect(state.animate.mock.calls[0][0].get()).toBe(1800)
    expect(state.animate.mock.calls[1][0].get()).toBe(0)
    expect(result).not.toHaveBeenCalled()
    await advance(400)
    expect(start).toHaveBeenCalledTimes(2)
  })

  it('has only one demo loop after Strict Mode replay, callback updates, and rapid toggles', async () => {
    const start = vi.fn()
    render({ demo: true, onFlipStart: start, strict: true })
    render({ demo: false, onFlipStart: start, strict: true })
    render({ demo: true, onFlipStart: start, strict: true })
    render({ demo: true, onFlipStart: start, onResult: () => {}, strict: true })
    await advance(400)
    expect(start).toHaveBeenCalledTimes(1)
    await advance(1780 + 1100)
    expect(start).toHaveBeenCalledTimes(2)
    unmount()
    await advance(10000)
    expect(start).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('cancels the inter-flip gap and runs no demo in reduced-motion mode', async () => {
    const start = vi.fn()
    render({ demo: true, onFlipStart: start })
    await advance(400 + 1780)
    expect(start).toHaveBeenCalledTimes(1)
    render({ demo: false, onFlipStart: start })
    expect(vi.getTimerCount()).toBe(0)
    state.reduce = true
    render({ demo: true, onFlipStart: start })
    await advance(10000)
    expect(start).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('contains animation failures in the demo loop without scheduling another cycle', async () => {
    const result = vi.fn()
    render({ demo: true, onResult: result })
    await advance(400)
    state.controls[0].fail()
    await advance(10000)
    expect(result).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
    expect(state.animate).toHaveBeenCalledTimes(2)
  })
})
