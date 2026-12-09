import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { Crown, Star } from 'lucide-react'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react'

export type CoinSide = 'heads' | 'tails'

/** Imperative API so any game can trigger a flip: `ref.current.flip()` resolves with the side it landed on. */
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

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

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
  const busy = useRef<Promise<CoinSide> | null>(null)
  const shadowScale = useTransform(y, [-size * 1.2, 0], [0.45, 1])
  const shadowOpacity = useTransform(y, [-size * 1.2, 0], [0.12, 0.35])
  const cb = useRef({ onFlipStart, onResult })
  cb.current = { onFlipStart, onResult }

  const flip = useCallback(
    (forced?: CoinSide) => {
      if (busy.current) return busy.current
      const run = (async () => {
        const side: CoinSide = forced ?? (Math.random() < 0.5 ? 'heads' : 'tails')
        cb.current.onFlipStart?.()
        const base = Math.ceil(rot.get() / 360) * 360
        const target = base + 360 * 5 + (side === 'tails' ? 180 : 0)
        if (reduce) {
          rot.set(target)
          await wait(300)
        } else {
          await Promise.all([
            animate(rot, target, { duration: 1.5, ease: [0.15, 0.6, 0.25, 1] }),
            animate(y, [0, -size * 1.1, 0], { duration: 1.5, times: [0, 0.42, 1], ease: ['easeOut', 'easeIn'] }),
          ])
          await animate(y, [0, -size * 0.08, 0], { duration: 0.28, ease: 'easeOut' })
        }
        busy.current = null
        cb.current.onResult?.(side)
        return side
      })()
      busy.current = run
      return run
    },
    [reduce, rot, y, size],
  )

  useImperativeHandle(ref, () => ({ flip }), [flip])

  useEffect(() => {
    if (!demo || reduce) return
    let alive = true
    ;(async () => {
      await wait(400)
      while (alive) {
        await flip()
        await wait(1100)
      }
    })()
    return () => {
      alive = false
    }
  }, [demo, reduce, flip])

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
