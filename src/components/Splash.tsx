import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useState } from 'react'
import { GAMES, type GameId } from '@/lib/games'
import { waitForReady } from '@/lib/splashReadiness'

type Corner = { sx: 1 | -1; sy: 1 | -1; game: GameId }

// Same geometry and colors as the Huddle logo mark.
const CORNERS: Corner[] = [
  { sx: -1, sy: -1, game: 'who-likely' },
  { sx: 1, sy: -1, game: 'deep-talk' },
  { sx: 1, sy: 1, game: 'last-sip' },
  { sx: -1, sy: 1, game: 'impostor' },
]
const TAIL = 'M52.4 23.2 Q57.5 25.6 59.6 29.4 Q55.2 29.6 50.2 26.9 Z'

/** Shapes land by 0.7s, the mark pops by 1.0s, the wordmark settles by 1.3s, then the splash fades out. */
const MIN_MS = 1300
const EXIT_S = 0.3
/** Never hold the app hostage to a slow font or asset server. */
const MAX_MS = 3000

/** Full-screen loading animation: four friends huddle into the logo, then the app fades in underneath. */
export default function Splash() {
  const reduce = useReducedMotion()
  const uid = useId().replace(/:/g, '')
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    let minimumElapsed = false
    let ready = false
    const cleanup = () => {
      active = false
      clearTimeout(minimum)
      clearTimeout(maximum)
      controller.abort()
    }
    const finish = () => {
      if (!active || !minimumElapsed || !ready) return
      cleanup()
      setVisible(false)
    }
    const minimum = setTimeout(() => { minimumElapsed = true; finish() }, MIN_MS)
    const maximum = setTimeout(() => { ready = true; finish() }, MAX_MS)
    const onReady = () => {
      if (!active) return
      ready = true
      clearTimeout(maximum)
      finish()
    }
    void waitForReady(controller.signal).then(onReady, onReady)
    return cleanup
  }, [])

  const spring = { type: 'spring' as const, bounce: 0.4, duration: 0.7 }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash"
          role="status"
          aria-label="Loading Huddle"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F5F5F7] dark:bg-[#0A0A0B]"
          style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
          initial={false}
          exit={reduce ? { opacity: 0, transition: { duration: EXIT_S } } : { opacity: 0, scale: 1.04, transition: { duration: EXIT_S, ease: [0.4, 0, 0.2, 1] } }}
        >
          {/* Very faint center glow */}
          <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 46%, rgba(124,77,255,0.10), transparent 45%)' }} />

          <motion.div
            className="relative grid place-items-center"
            initial={false}
            animate={reduce ? undefined : { y: [0, -3, 0] }}
            transition={reduce ? undefined : { delay: MIN_MS / 1000, duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Glow pulse when the shapes snap together */}
            <motion.div
              className="pointer-events-none absolute h-[180px] w-[180px] rounded-full blur-2xl"
              style={{ background: `conic-gradient(from 45deg, ${GAMES['who-likely'].from}, ${GAMES['deep-talk'].from}, ${GAMES['last-sip'].from}, ${GAMES.impostor.from}, ${GAMES['who-likely'].from})` }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={reduce ? { opacity: 0.12, scale: 1 } : { opacity: [0, 0, 0.32, 0.14], scale: [0.6, 0.6, 1.1, 1] }}
              transition={reduce ? { duration: 0.4 } : { duration: 1.1, times: [0, 0.63, 0.8, 1] }}
            />

            {/* The pop: 1 -> 1.08 -> 1 as the huddle closes */}
            <motion.svg
              viewBox="0 0 64 64"
              className="relative h-24 w-24 overflow-visible"
              aria-hidden
              initial={reduce ? { opacity: 0 } : false}
              animate={reduce ? { opacity: 1 } : { scale: [1, 1, 1.08, 1] }}
              transition={reduce ? { duration: 0.4 } : { duration: 1.0, times: [0, 0.7, 0.85, 1], ease: 'easeOut' }}
            >
              <defs>
                {CORNERS.map((c, i) => (
                  <linearGradient key={c.game} id={`${uid}-g${i}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor={GAMES[c.game].to} />
                    <stop offset="1" stopColor={GAMES[c.game].from} />
                  </linearGradient>
                ))}
                <radialGradient id={`${uid}-hl`} cx="0.36" cy="0.26" r="0.55">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </radialGradient>
              </defs>
              {CORNERS.map((c, i) => {
                const cx = 32 + c.sx * 12
                const cy = 32 + c.sy * 12
                const rot = c.sx === c.sy ? -45 : 45
                return (
                  <motion.g
                    key={c.game}
                    initial={reduce ? false : { x: c.sx * 30, y: c.sy * 30, scale: 0.45, opacity: 0, filter: 'blur(3px)' }}
                    animate={{ x: 0, y: 0, scale: 1, opacity: 1, filter: 'blur(0px)' }}
                    transition={{ ...spring, delay: i * 0.04 }}
                    style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                  >
                    <ellipse cx={cx} cy={cy} rx={10.5} ry={13} transform={`rotate(${rot} ${cx} ${cy})`} fill={`url(#${uid}-g${i})`} />
                    <ellipse cx={cx} cy={cy} rx={10.5} ry={13} transform={`rotate(${rot} ${cx} ${cy})`} fill={`url(#${uid}-hl)`} />
                  </motion.g>
                )
              })}
              <motion.path
                d={TAIL}
                fill={`url(#${uid}-g1)`}
                initial={reduce ? false : { scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', bounce: 0.5, duration: 0.4, delay: reduce ? 0 : 0.8 }}
                style={{ transformBox: 'fill-box', transformOrigin: 'left bottom' }}
              />
            </motion.svg>
          </motion.div>

          <motion.p
            className="mt-5 text-[34px] font-bold leading-none text-fg"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8, letterSpacing: '0.02em' }}
            animate={{ opacity: 1, y: 0, letterSpacing: '-0.045em' }}
            transition={reduce ? { duration: 0.4 } : { type: 'spring', bounce: 0, duration: 0.35, delay: 1.0 }}
          >
            Huddle
          </motion.p>
          <motion.p
            className="mt-2 text-[15px] font-medium text-fg-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: reduce ? 0.1 : 1.1 }}
          >
            games for the whole crew.
          </motion.p>

          {/* Fills over the minimum display time, finishing as the splash leaves */}
          <div className="mt-6 h-[2px] w-20 overflow-hidden rounded-full bg-fg/10">
            <motion.div
              className="h-full origin-left rounded-full"
              style={{ background: `linear-gradient(90deg, ${GAMES['who-likely'].from}, ${GAMES['deep-talk'].from}, ${GAMES.impostor.from}, ${GAMES['last-sip'].from})` }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: (MIN_MS + EXIT_S * 1000) / 1000, ease: [0.3, 0.7, 0.4, 1] }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
