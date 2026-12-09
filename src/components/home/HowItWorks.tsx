import { motion } from 'motion/react'
import { Hand, Layers, Smartphone, UserPlus, Users, type LucideIcon } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { AVATAR_COLORS } from '@/lib/store'
import { GAMES, gradient } from '@/lib/games'
import { Item, SectionHead, Stagger, useLive } from './landing'

function Card({ n, icon: Icon, tile, title, text, children }: { n: number; icon: LucideIcon; tile: string; title: string; text: string; children: ReactNode }) {
  return (
    <Item className="flex shrink-0 basis-[85%] snap-center flex-col overflow-hidden rounded-[28px] bg-surface shadow-soft md:basis-auto">
      <div className="relative grid h-[140px] place-items-center overflow-hidden bg-surface-2">{children}</div>
      <div className="p-5">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-[9px] text-white" style={{ background: tile }}>
            <Icon size={15} strokeWidth={2.4} />
          </span>
          <span className="text-[14px] font-semibold text-fg-2">Step {n}</span>
        </div>
        <h3 className="mt-2 text-[20px] font-bold tracking-[-0.025em]">{title}</h3>
        <p className="mt-0.5 text-[16px] leading-snug text-fg-2">{text}</p>
      </div>
    </Item>
  )
}

function AvatarsPop({ live }: { live: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {[0, 1, 2, 3].map((i) => (
        <motion.span
          key={i}
          className="h-10 w-10 rounded-full"
          style={{ background: `linear-gradient(135deg, ${AVATAR_COLORS[i][0]}, ${AVATAR_COLORS[i][1]})` }}
          animate={live ? { scale: [0, 1.15, 1, 1, 0] } : { scale: 1 }}
          transition={live ? { duration: 2.6, times: [0, 0.12, 0.2, 0.85, 1], delay: i * 0.18, repeat: Infinity, repeatDelay: 0.2 } : undefined}
        />
      ))}
    </div>
  )
}

function CardFlip({ live }: { live: boolean }) {
  const g = GAMES['deep-talk']
  return (
    <div style={{ perspective: 400 }}>
      <motion.div className="preserve-3d relative h-[60px] w-[46px]" animate={live ? { rotateY: [0, 0, 180, 180, 360] } : { rotateY: 0 }} transition={live ? { duration: 2.8, times: [0, 0.2, 0.42, 0.85, 1], repeat: Infinity } : undefined}>
        <span className="backface-hidden absolute inset-0 grid place-items-center rounded-[10px] text-white shadow-lift" style={{ background: gradient(g) }}>
          <Layers size={20} />
        </span>
        <span className="backface-hidden absolute inset-0 flex flex-col gap-1 rounded-[10px] bg-[#111218] p-2 shadow-lift" style={{ transform: 'rotateY(180deg)' }}>
          {[100, 80, 60].map((w) => (
            <span key={w} className="h-1.5 rounded-full bg-white/70" style={{ width: `${w}%` }} />
          ))}
        </span>
      </motion.div>
    </div>
  )
}

function PassPhone({ live }: { live: boolean }) {
  return (
    <div className="relative h-full w-full">
      <Hand size={32} className="absolute bottom-7 left-[calc(50%-88px)] -scale-x-100 text-fg-2" />
      <Hand size={32} className="absolute bottom-7 right-[calc(50%-88px)] text-fg-2" />
      <motion.span
        className="absolute left-1/2 top-[34px] -ml-[18px] grid h-[56px] w-[36px] place-items-center rounded-[10px] bg-btn text-btn-fg shadow-lift"
        animate={live ? { x: [-50, -50, 50, 50, -50], y: [0, -14, 0, 0, 0], rotate: [-10, 0, 10, 10, -10] } : { x: 0 }}
        transition={live ? { duration: 2.8, times: [0, 0.2, 0.45, 0.8, 1], repeat: Infinity, ease: 'easeInOut' } : undefined}
      >
        <Smartphone size={20} />
      </motion.span>
    </div>
  )
}

export default function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null)
  const live = useLive(ref)
  const [active, setActive] = useState(0)
  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    const max = el.scrollWidth - el.clientWidth
    setActive(max > 0 ? Math.round((el.scrollLeft / max) * 2) : 0)
  }
  return (
    <section aria-label="How it works">
      <SectionHead eyebrow="How it works" title="Three steps. Zero setup." />
      <div ref={ref} onScroll={onScroll} className="-mx-5 snap-x snap-mandatory scroll-px-5 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
        <Stagger className="flex gap-3 md:grid md:grid-cols-3 md:gap-6">
          <Card n={1} icon={UserPlus} tile={gradient(GAMES['who-likely'])} title="Add your players" text="Type names once. Every game shares the list.">
            <AvatarsPop live={live} />
          </Card>
          <Card n={2} icon={Layers} tile={gradient(GAMES['deep-talk'])} title="Pick a game" text="Four games, from silly to sincere.">
            <CardFlip live={live} />
          </Card>
          <Card n={3} icon={Users} tile={gradient(GAMES['last-sip'])} title="Pass the phone" text="One device, handed around the room.">
            <PassPhone live={live} />
          </Card>
        </Stagger>
      </div>
      <div className="mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1.5 rounded-full bg-fg transition-all" style={{ width: i === active ? 18 : 6, opacity: i === active ? 0.9 : 0.25 }} />
        ))}
      </div>
    </section>
  )
}
