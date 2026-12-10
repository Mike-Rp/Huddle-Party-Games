import { useEffect, useLayoutEffect, useRef } from 'react'

/** Each active period starts from the displayed remainder; paused time is never counted. */
export function useDiscussionTimer(remaining: number, active: boolean, onTick: (seconds: number) => void, onComplete: () => void): void {
  const latest = useRef({ remaining, active, onTick, onComplete })
  const completed = useRef(false)
  useLayoutEffect(() => {
    latest.current = { remaining, active, onTick, onComplete }
  }, [remaining, active, onTick, onComplete])

  useEffect(() => {
    if (!active) { completed.current = false; return }
    if (completed.current) return
    const initial = Math.max(0, latest.current.remaining)
    const started = performance.now()
    let last = initial
    let alive = true
    const cleanup = () => {
      alive = false
      clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('pageshow', tick)
      window.removeEventListener('focus', tick)
    }
    const tick = () => {
      if (!alive || completed.current || !latest.current.active) return
      const elapsed = Math.max(0, performance.now() - started)
      const next = Math.min(last, Math.max(0, Math.ceil(initial - elapsed / 1000)))
      if (next === 0) {
        // Stop work before callbacks, including reentrant visibility/focus events.
        completed.current = true
        cleanup()
        latest.current.onTick(0)
        latest.current.onComplete()
      } else if (next !== last) {
        last = next
        latest.current.onTick(next)
      }
    }
    const interval = setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('pageshow', tick)
    window.addEventListener('focus', tick)
    tick()
    return cleanup
  }, [active])
}
