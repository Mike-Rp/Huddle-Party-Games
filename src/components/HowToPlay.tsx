import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'motion/react'
import { ChevronLeft, Play } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import Sheet from './Sheet'
import Toggle from './Toggle'
import GameTile from './GameTile'
import ProgressDots from './ProgressDots'
import { HOWTO_SLIDES } from './howto/slides'
import { useStore } from '@/lib/store'
import { GAMES, gradient, type GameId } from '@/lib/games'
import Button from './Button'

type Props = { game: GameId; open: boolean; onClose: () => void }

export default function HowToPlay({ game, open, onClose }: Props) {
  const meta = GAMES[game]
  const slides = HOWTO_SLIDES[game]
  const { howtoHidden, setHowtoHidden, feedback } = useStore()
  const reduce = useReducedMotion()
  const [[index, dir], setState] = useState<[number, number]>([0, 0])

  useEffect(() => {
    if (open) setState([0, 0])
  }, [open])

  const last = index === slides.length - 1
  const goTo = useCallback(
    (n: number) => {
      if (n < 0 || n >= slides.length) return
      feedback('tap')
      setState(([cur]) => [n, n > cur ? 1 : -1])
    },
    [slides.length, feedback],
  )
  const next = () => (last ? onClose() : goTo(index + 1))
  const back = () => goTo(index - 1)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goTo(index + 1)
      if (e.key === 'ArrowLeft') goTo(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, index, goTo])

  const onPanEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -50 || info.velocity.x < -400) goTo(index + 1)
    else if (info.offset.x > 50 || info.velocity.x > 400) goTo(index - 1)
  }

  const variants = {
    enter: (d: number) => (reduce ? { opacity: 0 } : { x: d >= 0 ? 80 : -80, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => (reduce ? { opacity: 0 } : { x: d >= 0 ? -80 : 80, opacity: 0 }),
  }
  const transition = reduce ? { duration: 0.2 } : { type: 'spring' as const, bounce: 0, duration: 0.45 }
  const slide = slides[index]
  const Art = slide.Art

  return (
    <Sheet open={open} onClose={onClose} label={`How to play ${meta.name}`}>
      <div className="flex h-[min(548px,90dvh)] flex-col">
        {/* Illustration: 45% of the sheet */}
        <motion.div className="relative h-[45%] shrink-0 touch-pan-y overflow-hidden" onPanEnd={onPanEnd} style={{ background: gradient(meta) }}>
          <AnimatePresence initial={false} custom={dir}>
            <motion.div key={index} custom={dir} variants={variants} initial="enter" animate="center" exit="exit" transition={transition} className="absolute inset-0">
              <Art />
            </motion.div>
          </AnimatePresence>
          <span className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/50 sm:hidden" />
          <div className="absolute inset-x-4 top-3 z-10 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-black/20 py-1 pl-1 pr-3 text-[13px] font-semibold text-white backdrop-blur-md">
              <GameTile game={meta} size={24} />
              How to play
            </div>
            <Button variant="dark" size="sm" onClick={onClose} className="shrink-0 bg-black/25 backdrop-blur-md">
              Skip
            </Button>
          </div>
        </motion.div>

        {/* Copy */}
        <motion.div className="relative min-h-0 flex-1 touch-pan-y overflow-hidden" onPanEnd={onPanEnd}>
          <AnimatePresence initial={false} custom={dir}>
            <motion.div key={index} custom={dir} variants={variants} initial="enter" animate="center" exit="exit" transition={transition} className="absolute inset-0 flex flex-col justify-center px-6 sm:px-8">
              <div className="mb-3 flex items-center gap-3">
                <ProgressDots total={slides.length} current={index} color={meta.from} />
                <span className="text-[12px] font-semibold text-fg-2">
                  {index + 1} of {slides.length}
                </span>
              </div>
              <h2 className="text-[30px] font-bold leading-[1.05] tracking-[-0.035em]">{slide.title}</h2>
              <p className="mt-2 text-[17px] leading-[1.4] text-fg-2">{slide.text}</p>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Controls */}
        <div className="flex flex-col gap-3 border-t border-sep px-6 pt-3 sm:px-8" style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}>
          <Toggle label="Don't show again" checked={!!howtoHidden[game]} onChange={(v) => setHowtoHidden(game, v)} accent={meta.from} className="justify-between text-fg-2" />
          <div className="flex gap-3">
            <Button variant="secondary" size="lg" onClick={back} disabled={index === 0} className="px-5" label="Back">
              <ChevronLeft size={20} strokeWidth={2.4} /> Back
            </Button>
            <Button variant="accent" accent={gradient(meta)} size="lg" onClick={next} className="flex-1">
              {last ? (
                <>
                  <Play size={18} fill="currentColor" /> Start playing
                </>
              ) : (
                'Next'
              )}
            </Button>
          </div>
        </div>
      </div>
    </Sheet>
  )
}
