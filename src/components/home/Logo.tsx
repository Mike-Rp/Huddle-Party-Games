import { motion, useReducedMotion, type Variants } from 'motion/react'
import { useId } from 'react'
import { GAMES, type GameId } from '@/lib/games'

type Corner = { sx: 1 | -1; sy: 1 | -1; game: GameId }

// Clockwise from top-left: coral, violet, emerald, amber.
const CORNERS: Corner[] = [
  { sx: -1, sy: -1, game: 'who-likely' },
  { sx: 1, sy: -1, game: 'deep-talk' },
  { sx: 1, sy: 1, game: 'last-sip' },
  { sx: -1, sy: 1, game: 'impostor' },
]

// Speech-bubble tail on the top-right shape.
const TAIL = 'M52.4 23.2 Q57.5 25.6 59.6 29.4 Q55.2 29.6 50.2 26.9 Z'

type Props = {
  size?: number
  /** tile: app-icon tile with light surface. flat: single color (currentColor) for dark backgrounds and favicon. */
  variant?: 'tile' | 'flat'
  className?: string
  /** Play the load-in animation. */
  animated?: boolean
}

/** The Huddle mark: four soft shapes in a tight ring seen from above, one with a speech-bubble tail. */
export function LogoMark({ size = 24, variant = 'tile', className = '', animated = true }: Props) {
  const uid = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const flat = variant === 'flat'
  const rx = flat ? 9.8 : 10.5
  const ry = flat ? 12.4 : 13
  const still = reduce || !animated

  const group = (c: Corner): Variants => ({
    hidden: { x: c.sx * 16, y: c.sy * 16, opacity: 0 },
    show: { x: 0, y: 0, opacity: 1, transition: { type: 'spring', bounce: 0.35, duration: 0.6 } },
    hover: { x: -c.sx * 1.4, y: -c.sy * 1.4, opacity: 1, transition: { type: 'spring', bounce: 0.4, duration: 0.4 } },
  })
  const tail: Variants = {
    hidden: { scale: 0, opacity: 0 },
    show: { scale: 1, opacity: 1, transition: { type: 'spring', bounce: 0.55, duration: 0.45, delay: still ? 0 : 0.6 } },
    hover: { scale: 1, opacity: 1 },
  }

  const mark = (
    <g filter={flat ? undefined : `url(#${uid}-shadow)`}>
      {CORNERS.map((c, i) => {
        const cx = 32 + c.sx * 12
        const cy = 32 + c.sy * 12
        // Long axis points at the center so each shape leans in.
        const rot = c.sx === c.sy ? -45 : 45
        return (
          <motion.g key={c.game} variants={group(c)}>
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${rot} ${cx} ${cy})`} fill={flat ? 'currentColor' : `url(#${uid}-g${i})`} />
            {!flat && <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${rot} ${cx} ${cy})`} fill={`url(#${uid}-hl)`} />}
            {c.game === 'deep-talk' && <motion.path d={TAIL} variants={tail} fill={flat ? 'currentColor' : `url(#${uid}-g${i})`} />}
          </motion.g>
        )
      })}
    </g>
  )

  return (
    <motion.svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`shrink-0 overflow-visible ${className}`}
      role="img"
      aria-label="Huddle"
      initial={still ? false : 'hidden'}
      animate="show"
      whileHover={reduce ? undefined : 'hover'}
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
        <linearGradient id={`${uid}-tile`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E8E8ED" />
        </linearGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.2" stdDeviation="1.3" floodColor="#000" floodOpacity="0.16" />
        </filter>
      </defs>
      {flat ? (
        mark
      ) : (
        <>
          <rect width="64" height="64" rx="16" fill={`url(#${uid}-tile)`} />
          <rect x="0.5" y="0.5" width="63" height="63" rx="15.5" fill="none" stroke="#000" strokeOpacity="0.06" />
          <g transform="translate(32 32) scale(0.74) translate(-32 -32)">{mark}</g>
        </>
      )}
    </motion.svg>
  )
}

export default function Logo({ small }: { small?: boolean }) {
  if (small) {
    return (
      <span className="inline-flex items-center gap-2 text-fg-2">
        <LogoMark size={20} variant="tile" animated={false} className="dark:hidden" />
        <LogoMark size={20} variant="flat" animated={false} className="hidden dark:block" />
        <span className="text-[15px] font-bold leading-none tracking-[-0.035em]">Huddle</span>
      </span>
    )
  }
  // Mark height = wordmark cap height (~0.72em of 22px) + 8px.
  return (
    <span className="inline-flex items-center gap-[10px]">
      <LogoMark size={24} variant="tile" />
      <span className="text-[22px] font-bold leading-none tracking-[-0.045em]">Huddle</span>
    </span>
  )
}
