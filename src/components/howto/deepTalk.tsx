import { motion } from 'motion/react'
import { ChevronsUp, MessageCircle, MessageCircleHeart, SkipForward } from 'lucide-react'
import { GAMES } from '@/lib/games'
import { Dot, FlipStack, Lines, NAMES, Stage, Tile, useLoop, type Slide } from './primitives'

const A = GAMES['deep-talk']

function DrawCard() {
  return (
    <Stage accent={A}>
      <FlipStack
        accent={A}
        back={<MessageCircleHeart size={40} className="relative text-white/90" />}
        front={
          <>
            <span className="text-[9px] font-bold uppercase tracking-[0.12em]" style={{ color: A.from }}>
              Deep thoughts
            </span>
            <p className="mt-2 text-[13px] font-bold leading-[1.2] tracking-[-0.02em]">What shaped you more than you admit?</p>
            <span className="mt-auto text-[10px] font-semibold text-black/40">#64</span>
          </>
        }
      />
    </Stage>
  )
}

function AnswerFirst() {
  const loop = useLoop()
  return (
    <Stage accent={A}>
      <div className="flex flex-col items-center gap-4">
        <motion.div style={{ originY: 1 }} {...loop({ scale: [0, 1.15, 1, 1, 0], y: [10, -4, 0, 0, 10] }, { duration: 2.4, times: [0, 0.18, 0.28, 0.85, 1] }, { scale: 1, y: 0 })}>
          <Tile icon={MessageCircle} size={74} tone="white" />
        </motion.div>
        <span className="inline-flex items-center gap-2 rounded-full bg-white/20 py-1.5 pl-1.5 pr-4 text-[15px] font-bold text-white ring-1 ring-white/30 backdrop-blur-md">
          <Dot color={0} size={30} label="M" className="ring-0" />
          Maya's turn
        </span>
      </div>
    </Stage>
  )
}

function EveryoneJoins() {
  const loop = useLoop()
  const seats = [0, 1, 2, 3, 4].map((i) => {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2
    return { x: Math.cos(a) * 92, y: Math.sin(a) * 74 }
  })
  return (
    <Stage accent={A}>
      <div className="relative h-[200px] w-[260px]">
        <div className="absolute left-1/2 top-1/2 grid h-[96px] w-[130px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[50%] bg-white/15 ring-1 ring-white/30">
          <div className="h-[44px] w-[34px] rounded-[8px] bg-white p-1.5 shadow-lift">
            <Lines n={3} />
          </div>
        </div>
        {seats.map((s, i) => (
          <div key={i} className="absolute left-1/2 top-1/2" style={{ transform: `translate(calc(${s.x}px - 50%), calc(${s.y}px - 50%))` }}>
            <Dot color={[0, 1, 2, 3, 4][i]} size={38} label={NAMES[i]} />
            <motion.span className="absolute -right-4 -top-4 grid h-7 w-7 place-items-center rounded-full bg-white text-[#1D1D1F] shadow-lift" {...loop({ scale: [0, 1, 1, 0], opacity: [0, 1, 1, 0] }, { duration: 3, times: [0, 0.12, 0.8, 1], delay: i * 0.3 })}>
              <MessageCircle size={14} strokeWidth={2.6} />
            </motion.span>
          </div>
        ))}
      </div>
    </Stage>
  )
}

function SkipOnce() {
  const loop = useLoop()
  const T = { duration: 2.6, times: [0, 0.25, 0.35, 0.6, 0.9, 1] }
  return (
    <Stage accent={A}>
      <div className="flex flex-col items-center gap-4">
        <div className="relative grid h-[84px] w-[84px] place-items-center rounded-full border-2 border-dashed border-white/50">
          <motion.div className="absolute" {...loop({ scale: [1, 1, 0.86, 1.2, 1.2, 1], opacity: [1, 1, 1, 0, 0, 1] }, T, { opacity: 0.2 })}>
            <span className="grid h-[84px] w-[84px] place-items-center rounded-full bg-white text-[#1D1D1F] shadow-lift">
              <SkipForward size={34} strokeWidth={2.4} />
            </span>
          </motion.div>
        </div>
        <span className="rounded-full bg-white/20 px-4 py-1.5 text-[13px] font-bold text-white ring-1 ring-white/30">1 skip per round</span>
      </div>
    </Stage>
  )
}

function GoDeeper() {
  const loop = useLoop()
  const levels = ['Deep', 'Closer', 'Warm up']
  return (
    <Stage accent={A}>
      <div className="flex items-center gap-5">
        <div className="relative flex flex-col gap-2">
          <motion.div className="absolute left-0 top-0 h-11 w-[170px] rounded-full bg-white/35 shadow-lift ring-2 ring-white" {...loop({ y: [104, 104, 52, 52, 0, 0, 104] }, { duration: 3, times: [0, 0.15, 0.3, 0.5, 0.65, 0.9, 1] }, { y: 0 })} />
          {levels.map((l) => (
            <span key={l} className="relative flex h-11 w-[170px] items-center rounded-full bg-white/15 px-5 text-[15px] font-bold text-white ">
              {l}
            </span>
          ))}
        </div>
        <motion.div {...loop({ y: [6, -6, 6] }, { duration: 1.6 })}>
          <Tile icon={ChevronsUp} size={56} />
        </motion.div>
      </div>
    </Stage>
  )
}

const slides: Slide[] = [
  { title: 'Draw a card', text: 'A question flips up. Read it out loud to the group.', Art: DrawCard },
  { title: 'Answer first', text: 'Whoever holds the phone answers first. Be honest.', Art: AnswerFirst },
  { title: 'Everyone joins', text: 'Tap Round table and everyone else answers too.', Art: EveryoneJoins },
  { title: 'Skip once', text: 'Each player gets one skip per round. Use it wisely.', Art: SkipOnce },
  { title: 'Go deeper', text: 'Ready for more? Climb from Warm up to Closer to Deep.', Art: GoDeeper },
]

export default slides
