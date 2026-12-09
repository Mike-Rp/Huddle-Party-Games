import { motion, useReducedMotion } from 'motion/react'
import { Gavel, GlassWater, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import CoinFlip from '../CoinFlip'
import { GAMES } from '@/lib/games'
import { FlipStack, Stage, Tile, useLoop, type Slide } from './primitives'

const A = GAMES['last-sip']

function DrawCard() {
  return (
    <Stage accent={A}>
      <FlipStack
        accent={A}
        back={<GlassWater size={40} className="relative text-white/90" />}
        front={
          <>
            <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.12em]" style={{ color: A.from }}>
              <Gavel size={11} /> Rule
            </span>
            <p className="mt-2 text-[13px] font-bold leading-[1.2] tracking-[-0.02em]">No first names until the next rule.</p>
            <span className="mt-auto text-[10px] font-semibold text-black/40">Card 3</span>
          </>
        }
      />
    </Stage>
  )
}

const PROMPT = 'Everyone with a pet takes a sip.'

function DoWhatItSays() {
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce ? PROMPT.length : 0)
  useEffect(() => {
    if (reduce) return
    const id = setInterval(() => setN((v) => (v >= PROMPT.length + 18 ? 0 : v + 1)), 55)
    return () => clearInterval(id)
  }, [reduce])
  return (
    <Stage accent={A}>
      <div className="w-[260px] rounded-[24px] bg-[#111218] p-5 text-white shadow-lift">
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em]" style={{ color: A.to }}>
          Group
        </span>
        <p className="mt-3 min-h-[60px] text-[22px] font-bold leading-[1.15] tracking-[-0.03em]">
          {PROMPT.slice(0, Math.min(n, PROMPT.length))}
          <span className="ml-0.5 inline-block h-[20px] w-[2px] translate-y-[3px] animate-pulse bg-white" />
        </p>
      </div>
    </Stage>
  )
}

function RulesStick() {
  const loop = useLoop()
  return (
    <Stage accent={A}>
      <div className="flex flex-col items-center gap-5">
        <div className="flex h-14 w-[280px] items-center gap-2 rounded-full bg-white/20 px-2 ring-1 ring-white/30 backdrop-blur-md">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white/25 text-white">
            <GlassWater size={18} />
          </span>
          <motion.span
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13px] font-bold text-[#1D1D1F] shadow-lift"
            {...loop({ y: [-70, 0, 0, 0], opacity: [0, 1, 1, 0], scale: [0.8, 1, 1, 1] }, { duration: 3, times: [0, 0.18, 0.9, 1], ease: ['backOut', 'linear', 'linear'] }, { y: 0, opacity: 1, scale: 1 })}
          >
            <Gavel size={14} /> No first names
          </motion.span>
        </div>
        <Tile icon={Gavel} size={64} tone="dark" />
      </div>
    </Stage>
  )
}

function FlipForIt() {
  return (
    <Stage accent={A}>
      <CoinFlip size={124} demo from="#A7F3D0" to="#059669" />
    </Stage>
  )
}

function KnowLimit() {
  const loop = useLoop()
  return (
    <Stage accent={A}>
      <div className="flex flex-col items-center gap-4">
        <motion.div {...loop({ scale: [1, 1.06, 1] }, { duration: 2.2 })}>
          <Tile icon={ShieldCheck} size={72} tone="white" />
        </motion.div>
        <motion.div className="flex items-center gap-3 rounded-full bg-white py-2 pl-4 pr-2 text-[#1D1D1F] shadow-lift" {...loop({ boxShadow: ['0 0 0 0px rgba(255,255,255,0.7)', '0 0 0 12px rgba(255,255,255,0)'] }, { duration: 2, ease: 'easeOut' }, { boxShadow: '0 0 0 4px rgba(255,255,255,0.5)' })}>
          <span className="text-[14px] font-bold">Non-alcohol mode</span>
          <span className="relative h-[26px] w-[44px] rounded-full bg-[#34C759]">
            <motion.span className="absolute top-[2px] h-[22px] w-[22px] rounded-full bg-white shadow" {...loop({ left: [2, 2, 20, 20, 2] }, { duration: 3, times: [0, 0.2, 0.3, 0.9, 1] }, { left: 20 })} />
          </span>
        </motion.div>
      </div>
    </Stage>
  )
}

const slides: Slide[] = [
  { title: 'Draw a card', text: 'Tap or swipe to flip the next card from the deck.', Art: DrawCard },
  { title: 'Do what it says', text: 'Trivia, dares, group calls. Read it out and play it.', Art: DoWhatItSays },
  { title: 'Rules stick', text: 'Rule cards stay pinned up top until a new one lands.', Art: RulesStick },
  { title: 'Flip for it', text: 'Coin cards decide who drinks. Heads or tails, no arguing.', Art: FlipForIt },
  { title: 'Know your limit', text: 'Water counts. Switch on Non-alcohol mode for forfeits instead.', Art: KnowLimit },
]

export default slides
