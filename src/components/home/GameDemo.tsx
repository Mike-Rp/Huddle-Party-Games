import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import ProgressDots from '../ProgressDots'
import { HOWTO_SLIDES } from '../howto/slides'
import { GAMES, type GameId } from '@/lib/games'

/** Autoplaying how-to-play illustrations in a dark card. Only mounts and cycles while on screen. */
export default function GameDemo({ id }: { id: GameId }) {
  const g = GAMES[id]
  const slides = HOWTO_SLIDES[id]
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.25 })
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)

  useEffect(() => {
    if (!inView || reduce) return
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 3800)
    return () => clearInterval(t)
  }, [inView, reduce, slides.length])

  const slide = slides[i]
  const Art = slide.Art
  return (
    <div ref={ref} className="relative flex h-full min-h-[300px] flex-col overflow-hidden rounded-none bg-[#0E0F14] p-3 text-white ring-white/[0.06] md:min-h-[380px] lg:rounded-[30px] lg:shadow-lift lg:ring-1">
      <div className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full opacity-50 dark:opacity-[0.14] blur-3xl" style={{ background: g.from }} />
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[22px]" aria-hidden>
        {inView ? (
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div key={i} className="absolute inset-0" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.5 }}>
              <Art />
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="absolute inset-0" style={{ background: `linear-gradient(140deg, ${g.from}, ${g.to})` }} />
        )}
      </div>
      <div className="relative flex items-center justify-between gap-3 px-2 pb-1 pt-3">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }} className="text-[15px] font-semibold">
            {slide.title}
          </motion.span>
        </AnimatePresence>
        <ProgressDots total={slides.length} current={i} color={g.from} />
      </div>
    </div>
  )
}
