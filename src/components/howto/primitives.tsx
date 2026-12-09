import { motion } from 'motion/react'
import { useReducedMotion, type TargetAndTransition, type Transition } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { avatarGradient } from '@/lib/store'

export type Accent = { from: string; to: string }

/**
 * Builds looping motion props. With reduced motion it returns the static `still` frame instead.
 * Illustrations remount whenever their slide enters, so loops replay from the start.
 */
export function useLoop() {
  const reduce = useReducedMotion()
  return (keyframes: TargetAndTransition, transition: Transition & { duration: number }, still?: TargetAndTransition) => {
    if (reduce) {
      const s: Record<string, unknown> = {}
      for (const [k, v] of Object.entries(still ?? keyframes)) s[k] = Array.isArray(v) ? v[v.length - 1] : v
      return { initial: false as const, animate: s as TargetAndTransition }
    }
    return {
      animate: keyframes,
      transition: { repeat: Infinity, ease: 'easeInOut', ...transition } as Transition,
    }
  }
}

export function Stage({ accent, children }: { accent: Accent; children: ReactNode }) {
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: `linear-gradient(140deg, ${accent.from}, ${accent.to})` }}>
      <div className="absolute -left-16 -top-20 h-56 w-56 rounded-full bg-white/20 blur-2xl" />
      <div className="absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-black/15 blur-2xl" />
      <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: 'radial-gradient(white 1px, transparent 1px)', backgroundSize: '18px 18px' }} />
      <div className="relative grid h-full w-full place-items-center">{children}</div>
    </div>
  )
}

export function Tile({ icon: Icon, size = 72, className = '', style, tone = 'glass' }: { icon: LucideIcon; size?: number; className?: string; style?: CSSProperties; tone?: 'glass' | 'white' | 'dark' }) {
  const toneCls = tone === 'white' ? 'bg-white text-[#1D1D1F]' : tone === 'dark' ? 'bg-[#111218] text-white' : 'bg-white/20 text-white ring-1 ring-white/40 backdrop-blur-md'
  return (
    <span className={`grid place-items-center shadow-[0_10px_30px_-10px_rgba(0,0,0,0.4)] ${toneCls} ${className}`} style={{ width: size, height: size, borderRadius: size * 0.28, ...style }}>
      <Icon size={size * 0.5} strokeWidth={2} />
    </span>
  )
}

export function Dot({ color, size = 48, label, className = '', style }: { color: number; size?: number; label?: string; className?: string; style?: CSSProperties }) {
  return (
    <span className={`grid place-items-center rounded-full font-bold text-white ring-[3px] ring-white/70 ${className}`} style={{ width: size, height: size, background: avatarGradient(color), fontSize: size * 0.36, ...style }}>
      {label}
    </span>
  )
}

export function Lines({ n = 3, light }: { n?: number; light?: boolean }) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`h-2 rounded-full ${light ? 'bg-white/70' : 'bg-[#1D1D1F]/80'}`} style={{ width: `${100 - i * 22}%` }} />
      ))}
    </div>
  )
}

export const NAMES = ['M', 'L', 'A', 'S', 'J']

export type Slide = { title: string; text: string; Art: () => ReactNode }

/** A card stack whose top card flips from its back to its face, used by several games. */
export function FlipStack({ accent, back, front }: { accent: Accent; back: ReactNode; front: ReactNode }) {
  const loop = useLoop()
  return (
    <div className="relative h-[170px] w-[128px]" style={{ perspective: 900 }}>
      <div className="absolute inset-0 translate-x-5 translate-y-2 rotate-[10deg] rounded-[20px] bg-white/30" />
      <div className="absolute inset-0 -translate-x-4 translate-y-1 rotate-[-8deg] rounded-[20px] bg-white/45" />
      <MotionDiv
        className="preserve-3d absolute inset-0"
        {...loop({ rotateY: [0, 0, 180, 180, 360] }, { duration: 3, times: [0, 0.2, 0.42, 0.85, 1] }, { rotateY: 180 })}
      >
        <div className="backface-hidden absolute inset-0 grid place-items-center rounded-[20px] shadow-lift" style={{ background: `linear-gradient(150deg, #1a1b22, #0E0F14)` }}>
          <div className="absolute inset-2 rounded-[14px] border border-white/10" style={{ boxShadow: `inset 0 -40px 60px -30px ${accent.from}` }} />
          {back}
        </div>
        <div className="backface-hidden absolute inset-0 flex flex-col rounded-[20px] bg-white p-3.5 text-[#1D1D1F] shadow-lift" style={{ transform: 'rotateY(180deg)' }}>
          {front}
        </div>
      </MotionDiv>
    </div>
  )
}
const MotionDiv = motion.div
