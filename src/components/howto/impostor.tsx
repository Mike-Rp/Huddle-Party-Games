import { motion } from 'motion/react'
import { ArrowRight, CircleHelp, EyeOff, Layers, Pointer, Users } from 'lucide-react'
import { GAMES } from '@/lib/games'
import { Dot, NAMES, Stage, Tile, useLoop, type Slide } from './primitives'

const A = GAMES.impostor
const XS = [-105, -35, 35, 105]

function SecretRoles() {
  const loop = useLoop()
  return (
    <Stage accent={A}>
      <div className="relative h-[210px] w-[290px]">
        <div className="absolute left-1/2 top-0 -translate-x-1/2">
          <Tile icon={Layers} size={58} tone="dark" />
        </div>
        {XS.map((x, i) => (
          <motion.span
            key={i}
            className={`absolute left-1/2 top-[8px] -ml-[17px] h-[44px] w-[34px] rounded-[8px] shadow-lift ${i === 2 ? 'bg-[#111218]' : 'bg-white'}`}
            {...loop({ x: [0, x, x, x], y: [0, 96, 96, 96], rotate: [0, (i - 1.5) * 8, (i - 1.5) * 8, (i - 1.5) * 8], opacity: [0, 1, 1, 0] }, { duration: 2.8, times: [0, 0.3, 0.85, 1], delay: i * 0.18 }, { x, y: 96, opacity: 1, rotate: (i - 1.5) * 8 })}
          />
        ))}
        <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 gap-[22px]">
          {XS.map((_, i) => (
            <div key={i} className="relative">
              <Dot color={[0, 1, 4, 3][i]} size={48} label={NAMES[i]} />
              {i === 2 && (
                <motion.span className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-[#111218] text-white ring-2 ring-white" {...loop({ scale: [0, 0, 1.25, 1, 1, 0] }, { duration: 2.8, times: [0, 0.4, 0.5, 0.58, 0.9, 1] }, { scale: 1 })}>
                  <CircleHelp size={15} strokeWidth={2.6} />
                </motion.span>
              )}
            </div>
          ))}
        </div>
      </div>
    </Stage>
  )
}

function CheckCard() {
  const loop = useLoop()
  const T = { duration: 2.8, times: [0, 0.22, 0.38, 0.72, 0.88, 1] }
  const blur = loop({ filter: ['blur(5px)', 'blur(5px)', 'blur(0px)', 'blur(0px)', 'blur(5px)', 'blur(5px)'] }, T, { filter: 'blur(0px)' })
  return (
    <Stage accent={A}>
      <div className="relative flex items-center gap-4">
        <div className="flex h-[130px] w-[112px] rotate-[-5deg] flex-col rounded-[18px] bg-white p-3 text-[#1D1D1F] shadow-lift">
          <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-black/40">Civilian</span>
          <motion.p className="mt-auto text-[20px] font-extrabold tracking-[-0.03em]" {...blur}>
            Pizza
          </motion.p>
        </div>
        <div className="flex h-[130px] w-[112px] rotate-[5deg] flex-col rounded-[18px] bg-[#111218] p-3 text-white shadow-lift">
          <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.12em]" style={{ color: A.to }}>
            <EyeOff size={10} /> Impostor
          </span>
          <motion.div className="mt-auto flex flex-wrap gap-1" {...blur}>
            {['slice', 'cheese', 'round'].map((c) => (
              <span key={c} className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                {c}
              </span>
            ))}
          </motion.div>
        </div>
        <motion.div className="absolute -bottom-6 left-1/2 -ml-[28px]" {...loop({ y: [26, 0, 0, 0, 26, 26], scale: [1, 1, 0.9, 0.9, 1, 1] }, T, { y: 0 })}>
          <Tile icon={Pointer} size={56} tone="white" />
        </motion.div>
      </div>
    </Stage>
  )
}

function GiveClues() {
  const loop = useLoop()
  const clues = ['Cheesy', 'Round', 'Hot']
  return (
    <Stage accent={A}>
      <div className="flex items-end gap-6">
        {clues.map((c, i) => (
          <div key={c} className="flex flex-col items-center gap-3">
            <motion.span className="relative rounded-[16px] rounded-bl-[4px] bg-white px-3.5 py-2 text-[14px] font-bold text-[#1D1D1F] shadow-lift" style={{ originX: 0, originY: 1 }} {...loop({ scale: [0, 0, 1, 1, 0], opacity: [0, 0, 1, 1, 0] }, { duration: 3, times: [0, 0.08 + i * 0.22, 0.18 + i * 0.22, 0.88, 1] }, { scale: 1, opacity: 1 })}>
              {c}
            </motion.span>
            <Dot color={[0, 1, 4][i]} size={52} label={NAMES[i]} />
          </div>
        ))}
      </div>
    </Stage>
  )
}

function VoteOut() {
  const loop = useLoop()
  const T = { duration: 2.6, times: [0, 0.2, 0.55, 0.65, 1] }
  const outer = [
    { x: -112, y: -58 },
    { x: 112, y: -58 },
    { x: -112, y: 58 },
    { x: 112, y: 58 },
  ]
  return (
    <Stage accent={A}>
      <div className="relative h-[190px] w-[290px]">
        {outer.map((p, i) => {
          const angle = (Math.atan2(-p.y, -p.x) * 180) / Math.PI
          return (
            <div key={i}>
              <div className="absolute left-1/2 top-1/2" style={{ transform: `translate(calc(${p.x}px - 50%), calc(${p.y}px - 50%))` }}>
                <Dot color={[0, 1, 3, 2][i]} size={42} label={NAMES[i]} />
              </div>
              <motion.span className="absolute left-1/2 top-1/2 -ml-[11px] -mt-[11px] text-white" style={{ rotate: angle }} {...loop({ x: [p.x * 0.7, p.x * 0.7, p.x * 0.32, p.x * 0.32, p.x * 0.7], y: [p.y * 0.7, p.y * 0.7, p.y * 0.32, p.y * 0.32, p.y * 0.7], opacity: [0, 1, 1, 0, 0] }, T, { x: p.x * 0.4, y: p.y * 0.4, opacity: 1 })}>
                <ArrowRight size={22} strokeWidth={3} />
              </motion.span>
            </div>
          )
        })}
        <motion.div className="absolute left-1/2 top-1/2 -ml-[30px] -mt-[30px]" {...loop({ opacity: [1, 1, 1, 0.2, 1], scale: [1, 1, 1.08, 0.8, 1] }, { ...T, times: [0, 0.2, 0.55, 0.8, 1] }, { opacity: 1, scale: 1 })}>
          <Dot color={4} size={60} label="J" className="ring-white" />
        </motion.div>
      </div>
    </Stage>
  )
}

function WhoWins() {
  const loop = useLoop()
  const panels = [
    { icon: Users, title: 'Civilians win', text: 'when every impostor is out' },
    { icon: EyeOff, title: 'Impostors win', text: 'when two players remain' },
  ]
  return (
    <Stage accent={A}>
      <div className="flex gap-3 px-4">
        {panels.map((p, i) => (
          <motion.div
            key={p.title}
            className={`flex w-[150px] flex-col gap-2 rounded-[22px] p-4 shadow-lift ${i === 0 ? 'bg-white text-[#1D1D1F]' : 'bg-[#111218] text-white'}`}
            {...loop({ scale: i === 0 ? [1.04, 1.04, 0.96, 0.96, 1.04] : [0.96, 0.96, 1.04, 1.04, 0.96], opacity: i === 0 ? [1, 1, 0.7, 0.7, 1] : [0.7, 0.7, 1, 1, 0.7] }, { duration: 3, times: [0, 0.4, 0.5, 0.9, 1] }, { scale: 1, opacity: 1 })}
          >
            <span className={`grid h-10 w-10 place-items-center rounded-[12px] ${i === 0 ? 'bg-[#1D1D1F] text-white' : 'text-[#1D1D1F]'}`} style={i === 1 ? { background: `linear-gradient(135deg, ${A.from}, ${A.to})` } : undefined}>
              <p.icon size={20} />
            </span>
            <p className="text-[15px] font-bold leading-tight tracking-[-0.02em]">{p.title}</p>
            <p className={`text-[12px] leading-snug ${i === 0 ? 'text-black/55' : 'text-white/60'}`}>{p.text}</p>
          </motion.div>
        ))}
      </div>
    </Stage>
  )
}

const slides: Slide[] = [
  { title: 'Secret roles', text: 'Everyone gets the secret word, except the impostors.', Art: SecretRoles },
  { title: 'Check your card', text: 'Hold to peek. Civilians see the word, impostors see clue words.', Art: CheckCard },
  { title: 'Give clues', text: 'Sound like you know the word, without making it too obvious.', Art: GiveClues },
  { title: 'Vote someone out', text: 'Agree on one player together and vote them out.', Art: VoteOut },
  { title: 'Who wins', text: 'Civilians win when every impostor is out. Impostors win at two players.', Art: WhoWins },
]

export default slides
