import { motion } from 'motion/react'
import { Check, EyeOff, Ghost, Pointer, Sparkles, X } from 'lucide-react'
import { useState } from 'react'
import CoinFlip, { type CoinSide } from '../CoinFlip'
import { GAMES } from '@/lib/games'
import { Dot, Lines, NAMES, Stage, Tile, useLoop, type Slide } from './primitives'

const A = GAMES['who-likely']

function OneReader() {
  const loop = useLoop()
  const T = { duration: 2.8, times: [0, 0.22, 0.38, 0.72, 0.88, 1] }
  return (
    <Stage accent={A}>
      <div className="relative">
        <div className="relative h-[196px] w-[116px] rotate-[-6deg] rounded-[26px] bg-[#111218] p-2.5 shadow-lift ring-4 ring-white/25">
          <span className="absolute left-1/2 top-2 h-1.5 w-9 -translate-x-1/2 rounded-full bg-white/20" />
          <div className="mt-4 rounded-[16px] bg-white p-3">
            <p className="text-[8px] font-bold uppercase tracking-[0.12em]" style={{ color: A.from }}>
              Who's most likely
            </p>
            <motion.div className="mt-2" {...loop({ filter: ['blur(5px)', 'blur(5px)', 'blur(0px)', 'blur(0px)', 'blur(5px)', 'blur(5px)'] }, T, { filter: 'blur(0px)' })}>
              <Lines n={4} />
            </motion.div>
          </div>
          <motion.div className="mt-4 h-9 w-full rounded-full" style={{ background: `linear-gradient(135deg, ${A.from}, ${A.to})` }} {...loop({ scale: [1, 1, 0.9, 0.9, 1, 1] }, T)} />
        </div>
        <motion.div className="absolute -right-9 -bottom-3" {...loop({ y: [26, 0, 0, 0, 26, 26], scale: [1, 1, 0.9, 0.9, 1, 1] }, T, { y: 0 })}>
          <Tile icon={Pointer} size={60} tone="white" />
        </motion.div>
      </div>
    </Stage>
  )
}

function PointAt() {
  const loop = useLoop()
  const T = { duration: 2.6, times: [0, 0.25, 0.5, 0.85, 1] }
  return (
    <Stage accent={A}>
      <div className="relative flex flex-col items-center">
        <motion.div className="mb-3" {...loop({ x: [-102, -34, 34, 34, -102] }, T, { x: 34 })}>
          <Tile icon={Pointer} size={56} tone="white" style={{ transform: 'rotate(180deg)' }} />
        </motion.div>
        <div className="flex gap-4">
          {[0, 1, 2, 3].map((i) => (
            <motion.div key={i} {...(i === 2 ? loop({ scale: [1, 1, 1.18, 1.18, 1] }, T) : {})}>
              <Dot color={[4, 1, 0, 3][i]} size={52} label={NAMES[i]} className={i === 2 ? 'ring-white' : ''} />
            </motion.div>
          ))}
        </div>
      </div>
    </Stage>
  )
}

function HideIt() {
  const loop = useLoop()
  return (
    <Stage accent={A}>
      <div className="flex items-end gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col items-center gap-2.5">
            {i === 1 ? (
              <motion.div {...loop({ scale: [1, 1.12, 1], opacity: [0.85, 1, 0.85] }, { duration: 1.8 })}>
                <Tile icon={EyeOff} size={46} tone="dark" />
              </motion.div>
            ) : (
              <motion.div className="h-[58px] w-[46px] rounded-[12px] bg-white p-2 shadow-lift" {...loop({ y: [10, 0, 0, 10], opacity: [0, 1, 1, 0] }, { duration: 2.6, times: [0, 0.2, 0.8, 1], delay: i * 0.15 })}>
                <Lines n={3} />
              </motion.div>
            )}
            <Dot color={[4, 0, 1, 3][i]} size={50} label={NAMES[i]} className={i === 1 ? 'opacity-70' : ''} />
          </div>
        ))}
      </div>
    </Stage>
  )
}

function CallFlip() {
  const [side, setSide] = useState<CoinSide | null>(null)
  return (
    <Stage accent={A}>
      <div className="flex items-center gap-6">
        <CoinFlip size={116} demo from="#FFE29A" to="#F59E0B" onFlipStart={() => setSide(null)} onResult={setSide} />
        <div className="flex flex-col gap-2">
          {(['heads', 'tails'] as const).map((s) => (
            <motion.span
              key={s}
              animate={{ scale: side === s ? 1.08 : 1, opacity: side && side !== s ? 0.45 : 1 }}
              transition={{ type: 'spring', bounce: 0.5, duration: 0.4 }}
              className={`rounded-full px-4 py-2 text-[14px] font-bold capitalize ${side === s ? 'bg-white text-[#1D1D1F]' : 'bg-white/20 text-white'}`}
            >
              {s}
            </motion.span>
          ))}
        </div>
      </div>
    </Stage>
  )
}

function RightOrHaunted() {
  const loop = useLoop()
  return (
    <Stage accent={A}>
      <div className="grid h-full w-full grid-cols-2">
        <div className="relative grid place-items-center">
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2
            return (
              <motion.span key={i} className="absolute text-white" {...loop({ x: [0, Math.cos(a) * 70], y: [0, Math.sin(a) * 60], opacity: [0, 1, 0], scale: [0.4, 1, 0.6] }, { duration: 2, delay: 0.5, repeatDelay: 0.4, ease: 'easeOut' }, { opacity: 0 })}>
                <Sparkles size={18} />
              </motion.span>
            )
          })}
          <div className="flex flex-col items-center gap-3">
            <div className="h-[92px] w-[80px] rounded-[16px] bg-white p-2.5 shadow-lift">
              <motion.div {...loop({ filter: ['blur(5px)', 'blur(0px)', 'blur(0px)', 'blur(5px)'] }, { duration: 2.4, times: [0, 0.25, 0.85, 1] }, { filter: 'blur(0px)' })}>
                <Lines n={4} />
              </motion.div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] font-bold text-[#1D1D1F]">
              <Check size={13} strokeWidth={3} /> Right
            </span>
          </div>
        </div>
        <div className="relative grid place-items-center bg-black/20">
          <div className="flex flex-col items-center gap-3">
            <motion.div {...loop({ y: [0, -10, 0], rotate: [-4, 4, -4] }, { duration: 2.4 })}>
              <Tile icon={Ghost} size={56} />
            </motion.div>
            <span className="rounded-full bg-white/20 px-3 py-1.5 text-[13px] font-bold text-white">Sam</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#111218] px-3 py-1 text-[12px] font-bold text-white">
              <X size={13} strokeWidth={3} /> Wrong
            </span>
          </div>
        </div>
      </div>
    </Stage>
  )
}

const slides: Slide[] = [
  { title: 'One reader', text: 'One player reads the question in secret.', Art: OneReader },
  { title: 'Point to someone', text: "Point at who fits best. Don't say it out loud.", Art: PointAt },
  { title: 'Hide it from them', text: 'Show the question to everyone except the picked player.', Art: HideIt },
  { title: 'Test your luck', text: 'The picked player chooses Coin Flip, Red or Black, Odd or Even, or Surprise Me. Every call is 50/50.', Art: CallFlip },
  { title: 'Right or haunted', text: 'Call it right and you see the question. Call it wrong and it haunts you.', Art: RightOrHaunted },
]

export default slides
