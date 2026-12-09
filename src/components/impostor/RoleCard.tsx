import { motion, useReducedMotion } from 'motion/react'
import { Fingerprint, ShieldCheck, VenetianMask, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Button from '../Button'
import { GAMES, gradient } from '@/lib/games'

const G = GAMES.impostor
const AMBER = G.from

/** Portrait 5:7 card that never exceeds 300px wide or clamp(320px, 52dvh, 440px) tall. */
export const CARD_WIDTH = 'min(80vw, 300px, calc(clamp(320px, 52dvh, 440px) * 5 / 7))'

export type RoleFace = {
  role: 'civilian' | 'impostor'
  word: string
  category: string
  categoryIcon: LucideIcon
  showCategory: boolean
  clues: string[]
  impostorCount: number
}

/** Shrinks the word to fit at most two lines on the card face. */
function wordSize(word: string) {
  const longest = Math.max(...word.split(/\s+/).map((w) => w.length))
  const perLine = Math.max(longest, Math.ceil(word.length / 2))
  return Math.round(Math.max(26, Math.min(58, 250 / (perLine * 0.6))))
}

function Pip({ className }: { className: string }) {
  return <span className={`absolute h-2.5 w-2.5 rotate-45 rounded-[2px] ${className}`} style={{ background: AMBER }} />
}

export function CardBack() {
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-[24px] bg-[#121216] shadow-lift"
      style={{
        backgroundImage: `repeating-linear-gradient(45deg, rgba(245,158,11,0.16) 0 1px, transparent 1px 18px), repeating-linear-gradient(-45deg, rgba(245,158,11,0.16) 0 1px, transparent 1px 18px)`,
      }}
    >
      <div className="absolute inset-[10px] rounded-[16px] border border-[#F59E0B]/35" />
      <Pip className="left-5 top-5" />
      <Pip className="right-5 top-5" />
      <Pip className="bottom-5 left-5" />
      <Pip className="bottom-5 right-5" />
      <div className="absolute inset-0 grid place-items-center">
        <span className="grid h-[92px] w-[92px] place-items-center rounded-full bg-[#121216] text-[#1D1D1F] ring-[6px] ring-[#121216]" style={{ boxShadow: `0 0 0 1px ${AMBER}55, 0 10px 40px -10px ${AMBER}` }}>
          <span className="grid h-[76px] w-[76px] place-items-center rounded-full" style={{ background: gradient(G) }}>
            <VenetianMask size={38} strokeWidth={2} />
          </span>
        </span>
      </div>
      <p className="absolute inset-x-0 bottom-7 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F59E0B]/70">Hold to reveal</p>
    </div>
  )
}

export function CardFace({ face }: { face: RoleFace }) {
  if (face.role === 'impostor') {
    const n = face.impostorCount
    return (
      <div className="absolute inset-0 flex flex-col overflow-hidden rounded-[24px] bg-[#0B0B0E] p-5 text-white shadow-lift ring-1 ring-inset ring-white/10">
        <div className="pointer-events-none absolute -bottom-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full opacity-50 dark:opacity-[0.14] blur-3xl" style={{ background: AMBER }} />
        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-[13px] text-[#1D1D1F]" style={{ background: gradient(G) }}>
            <VenetianMask size={22} strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-[22px] font-bold leading-none tracking-[-0.03em]">Impostor</p>
            <p className="mt-1 text-[12px] font-medium text-white/55">{n === 1 ? "You're the only impostor" : `${n} impostors this round`}</p>
          </div>
        </div>
        <div className="relative my-auto flex flex-col gap-2 py-3">
          {face.clues.map((c) => (
            <span key={c} className="flex h-11 w-full items-center justify-center rounded-full bg-white/[0.08] px-4 text-center text-[19px] font-bold leading-tight tracking-[-0.02em] ring-1 ring-white/15">
              {c}
            </span>
          ))}
        </div>
        <p className="relative text-center text-[12px] font-semibold uppercase tracking-[0.14em] text-[#F59E0B]">Clues, not the word.</p>
      </div>
    )
  }
  const Icon = face.categoryIcon
  const cat = face.showCategory ? face.category : 'Mystery'
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden rounded-[24px] bg-[#FBF7EE] p-5 text-[#1D1D1F] shadow-lift ring-1 ring-inset ring-black/10">
      <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#B45309]">
        <Icon size={15} strokeWidth={2.4} /> {cat}
      </div>
      <div className="my-auto flex flex-col items-center gap-3 text-center">
        <p className="line-clamp-2 font-extrabold leading-[1.02] tracking-[-0.04em]" style={{ fontSize: wordSize(face.word) }}>
          {face.word}
        </p>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] px-2.5 py-1 text-[12px] font-semibold text-fg-2">
          <ShieldCheck size={13} strokeWidth={2.4} /> Civilian
        </span>
      </div>
      <div className="flex rotate-180 items-center gap-1.5 self-start text-[12px] font-bold uppercase tracking-[0.08em] text-[#B45309]" aria-hidden>
        <Icon size={15} strokeWidth={2.4} /> {cat}
      </div>
    </div>
  )
}

/** The card itself: tilts and floats, flips to its face while `held`. */
export function PlayingCard({ face, held, float = true, style }: { face: RoleFace; held: boolean; float?: boolean; style?: CSSProperties }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className="relative"
      style={{ width: CARD_WIDTH, aspectRatio: '5 / 7', perspective: 1200, ...style }}
      initial={false}
      animate={reduce || !float ? { rotate: -2, y: 0 } : { rotate: -2, y: [0, -6, 0] }}
      transition={reduce || !float ? undefined : { duration: 4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <motion.div className="preserve-3d absolute inset-0" initial={false} animate={{ rotateY: held ? 180 : 0 }} transition={reduce ? { duration: 0 } : { type: 'spring', bounce: 0.15, duration: 0.35 }}>
        <div className="backface-hidden absolute inset-0">
          <CardBack />
        </div>
        <div className="backface-hidden absolute inset-0" style={{ transform: 'rotateY(180deg)' }} aria-hidden={!held}>
          <CardFace face={face} />
        </div>
      </motion.div>
    </motion.div>
  )
}

/**
 * Role card with hold-to-reveal: pointer hold on the card or pill, or Spacebar.
 * Flips back the moment input is released or the tab/app loses focus.
 */
export default function RoleCard({ face, onViewed }: { face: RoleFace; onViewed: () => void }) {
  const [held, setHeld] = useState(false)
  const heldRef = useRef(false)
  const viewedRef = useRef(onViewed)
  viewedRef.current = onViewed

  const start = () => {
    if (!heldRef.current) viewedRef.current()
    heldRef.current = true
    setHeld(true)
  }
  const end = () => {
    heldRef.current = false
    setHeld(false)
  }

  useEffect(() => {
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || isField(e.target)) return
      e.preventDefault()
      if (!e.repeat) start()
    }
    const up = (e: KeyboardEvent) => e.code === 'Space' && end()
    const vis = () => document.hidden && end()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', end)
    window.addEventListener('pagehide', end)
    document.addEventListener('visibilitychange', vis)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', end)
      window.removeEventListener('pagehide', end)
      document.removeEventListener('visibilitychange', vis)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const bind = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      start()
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div {...bind} className="no-callout py-2" role="presentation">
        <PlayingCard face={face} held={held} />
      </div>
      <Button
        variant="accent"
        size="lg"
        full={false}
        accent={gradient(G)}
        {...bind}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (!e.repeat) start()
          }
        }}
        onKeyUp={(e) => e.key === 'Enter' && end()}
        onBlur={end}
        animate={{ scale: held ? 0.96 : 1 }}
        icon={Fingerprint}
        className="gap-2.5"
        style={{ width: CARD_WIDTH }}
      >
        {held ? 'Release to hide' : 'Hold to reveal'}
        {!held && <kbd className="ml-1 hidden rounded-md bg-black/10 px-1.5 py-0.5 font-sans text-[11px] font-semibold sm:inline">Space</kbd>}
      </Button>
    </div>
  )
}
