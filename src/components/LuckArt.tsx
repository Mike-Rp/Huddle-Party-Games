import { motion } from 'motion/react'
import { Sparkles } from 'lucide-react'
import type { Outcome } from '@/lib/luck'

const faces = [
  { x: 0, y: 0, dots: [4] },
  { x: 0, y: 90, dots: [0, 8] },
  { x: 90, y: 0, dots: [0, 4, 8] },
  { x: -90, y: 0, dots: [0, 2, 6, 8] },
  { x: 0, y: -90, dots: [0, 2, 4, 6, 8] },
  { x: 0, y: 180, dots: [0, 2, 3, 5, 6, 8] },
]

type Props = { game: 'card' | 'die'; outcome: Outcome | null; duration: number }

export default function LuckArt({ game, outcome, duration }: Props) {
  const card = outcome?.game === 'card' ? outcome : null
  const face = outcome?.game === 'die' ? faces[outcome.value - 1] : null
  const reduced = duration < 0.5
  return (
    <div aria-hidden="true" className="relative grid h-52 w-full place-items-center [perspective:850px]">
      <div className="absolute bottom-1 h-4 w-32 rounded-full bg-black/25 blur-md" />
      {game === 'card' ? (
        <motion.div className="relative h-48 w-36 [transform-style:preserve-3d]"
          initial={false}
          animate={card ? { rotateY: reduced ? 180 : 540, rotate: 0, y: reduced ? 0 : [0, -25, 0] } : { rotateY: 0, rotate: -7, y: 0 }}
          transition={{ duration, ease: 'easeInOut' }}>
          <div className="absolute inset-0 rounded-[18px] border-[5px] border-white bg-gradient-to-br from-[#FF9A62] to-[#FF5A4E] p-2 shadow-lift [backface-visibility:hidden]">
            <div className="grid h-full place-items-center rounded-xl border-2 border-white/70 text-white"
              style={{ backgroundImage: 'radial-gradient(#ffffff45 1px, transparent 1px)', backgroundSize: '10px 10px' }}>
              <Sparkles size={44} />
            </div>
          </div>
          {card && (
            <div className={`absolute inset-0 grid place-items-center rounded-[18px] bg-white text-[74px] font-bold shadow-lift [backface-visibility:hidden] [transform:rotateY(180deg)] ${card.side === 'red' ? 'text-[#D72840]' : 'text-[#17171C]'}`}>
              <span className="absolute left-3 top-2 text-[24px]">{card.rank}</span>
              <span style={{ fontFamily: 'serif' }}>{card.suit}</span>
              <span className="absolute bottom-2 right-3 rotate-180 text-[24px]">{card.rank}</span>
            </div>
          )}
        </motion.div>
      ) : (
        <motion.div className="relative size-28 [transform-style:preserve-3d]" initial={false}
          animate={face ? {
            rotateX: (reduced ? 0 : 720) - face.x, rotateY: (reduced ? 0 : 720) - face.y,
            y: reduced ? 0 : [0, -42, 14, -10, 0],
          } : { rotateX: -22, rotateY: -30, y: 0 }}
          transition={{ duration, ease: 'easeOut' }}>
          {faces.map(({ x, y, dots }, index) => (
            <div key={index} className="absolute inset-0 grid grid-cols-3 grid-rows-3 place-items-center rounded-[16px] border border-black/10 bg-gradient-to-br from-white to-[#E4E4EB] p-3 [backface-visibility:hidden]"
              style={{ transform: `rotateX(${x}deg) rotateY(${y}deg) translateZ(56px)` }}>
              {dots.map((dot) => (
                <span key={dot} className={`size-5 rounded-full shadow-inner ${index === 0 ? 'bg-[#FF5A4E]' : 'bg-[#19191F]'}`}
                  style={{ gridColumn: dot % 3 + 1, gridRow: Math.floor(dot / 3) + 1 }} />
              ))}
            </div>
          ))}
        </motion.div>
      )}
    </div>
  )
}
