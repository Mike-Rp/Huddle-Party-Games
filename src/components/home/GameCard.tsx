import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { useRef } from 'react'
import { useLive } from './landing'
import { useMediaQuery } from '@/lib/store'
import { Play, ShieldAlert } from 'lucide-react'
import GameTile from '../GameTile'
import CardArt, { MobileArt } from './CardArt'
import { GAMES, type GameId } from '@/lib/games'
import Button from '../Button'

type Props = { id: GameId; className?: string; onOpen: (id: GameId) => void }

export default function GameCard({ id, className = '', onOpen }: Props) {
  const g = GAMES[id]
  const ref = useRef<HTMLElement>(null)
  const live = useLive(ref)
  const reduce = useReducedMotion()
  // Below 1024px the artwork gets its own area under the text so they never overlap.
  const wide = useMediaQuery('(min-width: 1024px)')
  const floatT = live ? { duration: 6, repeat: Infinity, ease: 'easeInOut' as const, delay: ['who-likely', 'deep-talk', 'impostor', 'last-sip'].indexOf(id) * 0.7 } : { duration: 0.4 }
  // Subtle pointer tilt (max ~4deg), springing back on leave.
  const rx = useSpring(useMotionValue(0), { stiffness: 220, damping: 22 })
  const ry = useSpring(useMotionValue(0), { stiffness: 220, damping: 22 })
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 6)
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 5)
  }
  const onLeave = () => {
    rx.set(0)
    ry.set(0)
  }
  return (
    <motion.article
      ref={ref}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reduce ? undefined : { y: -4 }}
      transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1200 }}
      className={`group relative isolate flex flex-col overflow-hidden rounded-[30px] bg-[#0E0F14] p-5 text-white shadow-lift ring-1 ring-white/[0.08] lg:h-[340px] lg:flex-row lg:p-6 ${className}`}
    >
      <div className="pointer-events-none absolute -bottom-32 -left-20 -z-10 hidden h-80 w-80 rounded-full opacity-40 lg:block dark:opacity-[0.14] blur-3xl transition-opacity duration-500 group-hover:opacity-60 dark:group-hover:opacity-[0.14]" style={{ background: g.from }} />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-white/[0.04] to-transparent" />
      {wide && (
        <>
          <motion.div className="pointer-events-none absolute inset-0 -z-10" aria-hidden animate={live ? { y: [0, -8, 0] } : { y: 0 }} transition={floatT}>
            <CardArt id={id} />
          </motion.div>
          <div className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-[70%] bg-gradient-to-r from-[#0E0F14] via-[#0E0F14]/80 to-transparent" />
        </>
      )}

      <div className="flex flex-col max-md:contents lg:max-w-[56%]">
        <div className="flex items-center gap-2">
          <GameTile game={g} size={52} />
          {id === 'last-sip' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[14px] font-semibold text-white/85">
              <ShieldAlert size={14} strokeWidth={2.4} /> 18+
            </span>
          ) : (
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-[14px] font-semibold text-white/80">{g.tag}</span>
          )}
        </div>
        <h2 className="mt-5 text-[clamp(32px,8.5vw,40px)] font-bold leading-[0.98] tracking-[-0.045em] lg:mt-auto lg:pt-6 lg:text-[clamp(30px,3.4vw,40px)]">{g.name}</h2>
        <p className="mt-2 line-clamp-3 text-[16px] leading-[1.4] text-white/70">{g.description}</p>
        <div className="mt-5 max-md:order-last max-md:mt-4">
          <Button variant="white" size="lg" className="w-full max-md:!h-12 lg:h-[50px] lg:w-auto lg:text-[16px]" onClick={() => onOpen(id)}>
            <Play size={16} fill="currentColor" /> {g.play}
          </Button>
        </div>
      </div>

      {!wide && (
        <motion.div className="pointer-events-none -mx-5 -mb-5 mt-5 max-md:mb-0" aria-hidden animate={live ? { y: [0, -4, 0] } : { y: 0 }} transition={floatT}>
          <MobileArt id={id} />
        </motion.div>
      )}
    </motion.article>
  )
}
