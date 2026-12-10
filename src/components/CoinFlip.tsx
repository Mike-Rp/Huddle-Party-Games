import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { Crown, Star } from 'lucide-react'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react'

export type CoinSide = 'heads' | 'tails'

/** Flips resolve with their chosen side, including interrupted flips; interruption skips onResult. */
export type CoinFlipHandle = {
  flip: (forced?: CoinSide) => Promise<CoinSide>
}

type Props = {
  size?: number
  from?: string
  to?: string
  /** Auto-flip on a loop (used in how-to-play illustrations). */
  demo?: boolean
  onFlipStart?: () => void
  onResult?: (side: CoinSide) => void
  className?: string
}

function wait(ms: number, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal.aborted) { resolve(false); return }
    const finish = (completed: boolean) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      resolve(completed)
    }
    const abort = () => finish(false)
    const timer = setTimeout(() => finish(true), ms)
    signal.addEventListener('abort', abort, { once: true })
  })
}

function waitForAnimation(animation: ReturnType<typeof animate>, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const abort = () => resolve(false)
    if (signal.aborted) resolve(false)
    else signal.addEventListener('abort', abort, { once: true })
    // Keep rejection handlers attached even if stopping an animation never settles it.
    animation.then(() => {
      signal.removeEventListener('abort', abort)
      resolve(!signal.aborted)
    }, () => {
      signal.removeEventListener('abort', abort)
      reject(new Error('Coin flip animation failed'))
    })
  })
}

type FlipRun = { promise: Promise<CoinSide>; cancel: () => void; demo: boolean }

function Face({ side, size, from, to }: { side: CoinSide; size: number; from: string; to: string }) {
  const Icon = side === 'heads' ? Crown : Star
  return (
    <div
      className="backface-hidden absolute inset-0 grid place-items-center rounded-full"
      style={{
        transform: side === 'tails' ? 'rotateX(180deg)' : undefined,
        background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.65), rgba(255,255,255,0) 42%), linear-gradient(145deg, ${from}, ${to})`,
        boxShadow: `inset 0 0 0 ${size * 0.045}px rgba(255,255,255,0.35), inset 0 -${size * 0.04}px ${size * 0.08}px rgba(0,0,0,0.25)`,
      }}
    >
      <div className="grid place-items-center rounded-full border-2 border-dashed border-white/50" style={{ width: size * 0.74, height: size * 0.74 }}>
        <div className="flex flex-col items-center text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]">
          <Icon size={size * 0.3} strokeWidth={2.2} fill="rgba(255,255,255,0.25)" />
          <span className="mt-0.5 font-bold uppercase" style={{ fontSize: Math.max(9, size * 0.085), letterSpacing: '0.14em' }}>
            {side}
          </span>
        </div>
      </div>
    </div>
  )
}

const CoinFlip = forwardRef<CoinFlipHandle, Props>(function CoinFlip({ size = 160, from = '#F5B841', to = '#E08A1E', demo, onFlipStart, onResult, className = '' }, ref) {
  const rot = useMotionValue(0)
  const y = useMotionValue(0)
  const reduce = useReducedMotion()
  const busy = useRef<FlipRun | null>(null)
  const mounted = useRef(false)
  const shadowScale = useTransform(y, [-size * 1.2, 0], [0.45, 1])
  const shadowOpacity = useTransform(y, [-size * 1.2, 0], [0.12, 0.35])
  const cb = useRef({ onFlipStart, onResult })
  cb.current = { onFlipStart, onResult }

  const beginFlip = useCallback(
    (forced?: CoinSide, isDemo = false) => {
      if (busy.current) return busy.current.promise
      const side: CoinSide = forced ?? (Math.random() < 0.5 ? 'heads' : 'tails')
      if (!mounted.current) return Promise.resolve(side)
      const controller = new AbortController()
      const animations = new Set<{ stop: () => void }>()
      let settled = false
      let resolve!: (side: CoinSide) => void
      let reject!: (error: unknown) => void
      const promise = new Promise<CoinSide>((res, rej) => { resolve = res; reject = rej })
      const base = Math.ceil(rot.get() / 360) * 360
      const target = base + 360 * 5 + (side === 'tails' ? 180 : 0)
      const stop = () => {
        controller.abort()
        for (const animation of animations) {
          try { animation.stop() } catch { /* Settlement must not depend on animation cleanup. */ }
        }
        animations.clear()
      }
      const release = () => { if (busy.current === run) busy.current = null }
      const run: FlipRun = {
        promise,
        demo: isDemo,
        cancel: () => {
          if (settled) return
          settled = true
          stop()
          if (mounted.current) { rot.set(target); y.set(0) }
          release()
          resolve(side)
        },
      }
      const play = async (animation: ReturnType<typeof animate>) => {
        animations.add(animation)
        try { return await waitForAnimation(animation, controller.signal) }
        finally { animations.delete(animation) }
      }
      // Publish the guard before callbacks, which can synchronously request another flip.
      busy.current = run
      void (async () => {
        try {
          cb.current.onFlipStart?.()
          if (settled) return
          if (reduce) {
            rot.set(target)
            if (!await wait(300, controller.signal)) return
          } else {
            const completed = await Promise.all([
              play(animate(rot, target, { duration: 1.5, ease: [0.15, 0.6, 0.25, 1] })),
              play(animate(y, [0, -size * 1.1, 0], { duration: 1.5, times: [0, 0.42, 1], ease: ['easeOut', 'easeIn'] })),
            ])
            if (settled || completed.some((done) => !done)) return
            if (!await play(animate(y, [0, -size * 0.08, 0], { duration: 0.28, ease: 'easeOut' }))) return
          }
          if (settled) return
          settled = true
          release()
          cb.current.onResult?.(side)
          resolve(side)
        } catch (error: unknown) {
          settled = true
          stop()
          release()
          reject(error)
        }
      })()
      return promise
    },
    [reduce, rot, y, size],
  )

  const flip = useCallback((forced?: CoinSide) => beginFlip(forced), [beginFlip])

  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      busy.current?.cancel()
      mounted.current = false
    }
  }, [demo, reduce, size])

  useImperativeHandle(ref, () => ({ flip }), [flip])

  useEffect(() => {
    if (!demo || reduce) return
    const controller = new AbortController()
    void (async () => {
      if (!await wait(400, controller.signal)) return
      while (!controller.signal.aborted) {
        try { await beginFlip(undefined, true) } catch { return }
        if (!await wait(1100, controller.signal)) return
      }
    })()
    return () => {
      controller.abort()
      if (busy.current?.demo) busy.current.cancel()
    }
  }, [demo, reduce, beginFlip])

  return (
    <div className={`relative inline-flex flex-col items-center ${className}`} style={{ width: size, height: size * 1.18 }}>
      <div style={{ perspective: size * 6, width: size, height: size }}>
        <motion.div className="preserve-3d relative h-full w-full" style={{ rotateX: rot, y }}>
          <Face side="heads" size={size} from={from} to={to} />
          <Face side="tails" size={size} from={from} to={to} />
        </motion.div>
      </div>
      <motion.div className="absolute bottom-0 h-3 rounded-[50%] bg-black blur-[6px]" style={{ width: size * 0.7, scaleX: shadowScale, opacity: shadowOpacity }} />
    </div>
  )
})

export default CoinFlip
