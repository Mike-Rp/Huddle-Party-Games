import { motion } from 'motion/react'
import { ArrowUp } from 'lucide-react'
import { useRef } from 'react'
import GameTile from '../GameTile'
import { GAMES, GAME_ORDER } from '@/lib/games'
import { Item, Stagger, useLive } from './landing'
import Button from '../Button'

const SPOTS = [
  { right: '30%', top: '14%', size: 64, rot: -10 },
  { right: '8%', top: '10%', size: 76, rot: 8 },
  { right: '20%', top: '56%', size: 70, rot: 6 },
  { right: '2%', top: '62%', size: 58, rot: -8 },
]

export default function FinalCta() {
  const ref = useRef<HTMLDivElement>(null)
  const live = useLive(ref)
  return (
    <section ref={ref} aria-label="Get started" className="relative isolate overflow-hidden rounded-[32px] bg-[#0E0F14] p-5 text-white shadow-lift ring-1 ring-white/[0.08] md:p-10">
      <div className="pointer-events-none absolute -bottom-32 -left-20 -z-10 h-80 w-80 rounded-full opacity-40 dark:opacity-[0.14] blur-3xl" style={{ background: GAMES['who-likely'].from }} />
      <div className="pointer-events-none absolute -right-20 -top-24 -z-10 h-80 w-80 rounded-full opacity-30 dark:opacity-[0.14] blur-3xl" style={{ background: GAMES['deep-talk'].from }} />
      <div className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-1/2 md:block" aria-hidden>
        {GAME_ORDER.map((id, i) => (
          <motion.div
            key={id}
            className="absolute"
            style={{ right: SPOTS[i].right, top: SPOTS[i].top, rotate: SPOTS[i].rot }}
            animate={live ? { y: [0, -10, 0] } : { y: 0 }}
            transition={live ? { duration: 4 + i * 0.6, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 } : undefined}
          >
            <GameTile game={GAMES[id]} size={SPOTS[i].size} />
          </motion.div>
        ))}
      </div>
      <Stagger className="max-w-[520px]">
        <Item>
          <h2 className="text-[clamp(30px,4vw,46px)] font-bold leading-[1.02] tracking-[-0.045em]">Pick a game and start in seconds.</h2>
        </Item>
        <Item>
          <p className="mt-3 text-[17px] text-white/70">No sign-in, no downloads. Just one phone and your people.</p>
        </Item>
        <Item className="mt-6">
          <Button variant="white" size="lg" className="w-full sm:w-auto" onClick={() => document.getElementById('games')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
            Choose a game <ArrowUp size={18} />
          </Button>
        </Item>
      </Stagger>
    </section>
  )
}
