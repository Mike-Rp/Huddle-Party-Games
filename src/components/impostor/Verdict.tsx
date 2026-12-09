import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ShieldCheck, VenetianMask, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Avatar from '../Avatar'
import Button from '../Button'
import type { Player } from '@/lib/store'
import type { FeedbackKind } from '@/lib/feedback'
import { GAMES, gradient } from '@/lib/games'

const G = GAMES.impostor

type Props = {
  player: Player
  impostor: boolean
  onDone: () => void
  feedback: (k: FeedbackKind) => void
  /** Render inside its parent (for previews) instead of full screen. */
  contained?: boolean
}

// Timeline (ms): 0 spotlight + name, 1000 heartbeat, 2500 pause, 3000 flip, 4300 done.
const T = { beat1: 1100, beat2: 1800, pause: 2500, flip: 3000, done: 4300, skip: 1000 }
const RT = { beat1: 900, beat2: 900, pause: 1400, flip: 2000, done: 3000, skip: 1000 }

/** About 4 seconds of suspense before revealing whether the voted player was an impostor. Skippable after 1s. */
export default function Verdict({ player, impostor, onDone, feedback, contained }: Props) {
  const reduce = useReducedMotion()
  const t = reduce ? RT : T
  const [stage, setStage] = useState(0) // 0 name, 1 heartbeat, 2 pause, 3 reveal
  const [beats, setBeats] = useState(0)
  const [typed, setTyped] = useState(reduce ? player.name.length : 0)
  const [canSkip, setCanSkip] = useState(false)
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  const fbRef = useRef(feedback)
  fbRef.current = feedback

  useEffect(() => {
    const ids: ReturnType<typeof setTimeout>[] = []
    const at = (ms: number, fn: () => void) => ids.push(setTimeout(fn, ms))
    at(t.skip, () => setCanSkip(true))
    at(t.beat1, () => {
      setStage(1)
      setBeats(1)
      fbRef.current('thump')
    })
    if (!reduce)
      at(t.beat2, () => {
        setBeats(2)
        fbRef.current('thump')
      })
    at(t.pause, () => setStage(2))
    at(t.flip, () => {
      setStage(3)
      fbRef.current(impostor ? 'success' : 'fail')
    })
    at(t.done, () => doneRef.current())
    return () => ids.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Type the name in during the first second.
  useEffect(() => {
    if (reduce || typed >= player.name.length) return
    const id = setTimeout(() => setTyped((n) => n + 1), typed === 0 ? 350 : 60)
    return () => clearTimeout(id)
  }, [typed, reduce, player.name.length])

  const revealed = stage === 3
  const caption = stage === 0 ? 'The group voted out...' : stage < 3 ? 'Were they the impostor?' : impostor ? `${player.name} was an impostor` : `${player.name} was a civilian`

  return (
    <motion.div
      className={`${contained ? 'absolute' : 'fixed'} inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-black/90 text-white backdrop-blur-sm`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0.5 : 0.4 }}
      role="status"
      aria-live="polite"
    >
      {/* Spotlight */}
      <motion.div className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} style={{ background: 'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.16), transparent 38%)' }} />
      {/* Amber flash for impostors */}
      {revealed && impostor && !reduce && <motion.div className="pointer-events-none absolute inset-0" style={{ background: G.from }} initial={{ opacity: 0 }} animate={{ opacity: [0, 0.45, 0] }} transition={{ duration: 0.6 }} />}

      <motion.div
        className="relative flex flex-col items-center"
        animate={revealed && !reduce ? (impostor ? { x: [0, -10, 10, -6, 6, 0] } : { y: [0, 10, 6] }) : { x: 0, y: 0 }}
        transition={{ duration: impostor ? 0.45 : 0.7, ease: 'easeOut' }}
      >
        <div className="relative grid h-[220px] w-[220px] place-items-center">
          {/* Heartbeat rings: second beat is faster */}
          {[1, 2].map((b) =>
            beats >= b && !reduce ? (
              <motion.span key={b} className="absolute h-[140px] w-[140px] rounded-full border-2" style={{ borderColor: G.from }} initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: b === 1 ? 0.7 : 0.45, ease: 'easeOut' }} />
            ) : null,
          )}
          <motion.div
            initial={reduce ? false : { scale: 0.85 }}
            animate={{ scale: stage >= 1 ? 1.12 : 1.05, filter: revealed && !impostor ? 'grayscale(1)' : 'grayscale(0)', opacity: revealed && !impostor ? 0.6 : 1 }}
            transition={{ duration: stage === 0 ? 1 : 0.5, ease: 'easeOut' }}
            className="relative"
          >
            <Avatar player={player} size={128} />
            <AnimatePresence>
              {revealed && (
                <motion.span
                  initial={reduce ? { opacity: 0 } : { scale: 0, rotate: -30 }}
                  animate={reduce ? { opacity: 1 } : { scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', bounce: 0.55, duration: 0.5, delay: reduce ? 0 : 0.35 }}
                  className={`absolute -bottom-1 -right-1 grid h-12 w-12 place-items-center rounded-full ring-4 ring-black ${impostor ? 'text-[#1D1D1F]' : 'bg-white text-[#1D1D1F]'}`}
                  style={impostor ? { background: gradient(G) } : undefined}
                >
                  {impostor ? <VenetianMask size={22} strokeWidth={2.4} /> : <X size={22} strokeWidth={3} />}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Role card flips over the avatar */}
          <AnimatePresence>
            {revealed && (
              <motion.div
                className="pointer-events-none absolute -top-6"
                style={{ perspective: 800 }}
                initial={reduce ? { opacity: 0 } : { opacity: 1, y: 20 }}
                animate={reduce ? { opacity: 1 } : { opacity: [1, 1, 0], y: [20, -10, -30] }}
                transition={reduce ? { duration: 0.3 } : { duration: 1.2, times: [0, 0.6, 1] }}
              >
                <motion.div
                  className={`grid h-[112px] w-[80px] place-items-center rounded-[14px] shadow-lift ${impostor ? 'bg-[#0B0B0E] text-[#F59E0B] ring-1 ring-[#F59E0B]/50' : 'bg-[#FBF7EE] text-[#1D1D1F]'}`}
                  initial={reduce ? false : { rotateY: 180 }}
                  animate={{ rotateY: 0 }}
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                >
                  {impostor ? <VenetianMask size={30} /> : <ShieldCheck size={30} />}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Particle burst for impostors */}
          {revealed && impostor && !reduce && (
            <div className="pointer-events-none absolute inset-0">
              {Array.from({ length: 18 }, (_, i) => {
                const a = (i / 18) * Math.PI * 2
                return <motion.span key={i} className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full" style={{ background: i % 2 ? G.from : G.to }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(a) * 150, y: Math.sin(a) * 150, opacity: 0 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
              })}
            </div>
          )}
        </div>

        <div className="mt-6 flex min-h-[96px] flex-col items-center text-center">
          <AnimatePresence mode="wait">
            <motion.p key={caption} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="text-[15px] font-semibold uppercase tracking-[0.12em] text-white/60">
              {caption}
            </motion.p>
          </AnimatePresence>
          <p className="mt-2 h-[48px] text-[clamp(34px,8vw,44px)] font-bold leading-none tracking-[-0.045em]">
            {player.name.slice(0, typed)}
            {typed < player.name.length && <span className="ml-0.5 inline-block h-[0.8em] w-[3px] translate-y-[2px] animate-pulse bg-white" />}
          </p>
        </div>
      </motion.div>

      <div className="absolute inset-x-0 bottom-0 flex justify-center" style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}>
        <AnimatePresence>
          {canSkip && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Button variant="ghost" size="md" onClick={() => doneRef.current()} className="!text-white/75 hover:!text-white">
                Skip
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
