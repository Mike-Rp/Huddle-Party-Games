import { motion } from 'motion/react'
import { Car, House, PartyPopper, Smile, Users, type LucideIcon } from 'lucide-react'
import { GAMES, gradient } from '@/lib/games'
import { SectionHead, Stagger, itemVariants } from './landing'

const ITEMS: { icon: LucideIcon; title: string; text: string; mode: 'Family' | 'Friends'; tile: string }[] = [
  { icon: House, title: 'Family night', text: 'Clean prompts and big laughs for every age at the table.', mode: 'Family', tile: gradient(GAMES['who-likely']) },
  { icon: PartyPopper, title: 'Barkada hangout', text: 'Spicier picks and loud calls for your whole crew.', mode: 'Friends', tile: gradient(GAMES['deep-talk']) },
  { icon: Car, title: 'Road trip', text: 'One phone, passed seat to seat. Miles fly by.', mode: 'Family', tile: gradient(GAMES.impostor) },
]

export default function Occasions() {
  return (
    <section aria-label="Made for every night">
      <SectionHead eyebrow="Occasions" title="Made for every night." />
      <Stagger className="grid gap-4 md:grid-cols-3 md:gap-6">
        {ITEMS.map((it) => (
          <motion.div key={it.title} variants={itemVariants} whileHover={{ y: -4 }} className="flex items-start gap-4 rounded-[28px] bg-surface p-5 shadow-soft transition-shadow hover:shadow-lift">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] text-white" style={{ background: it.tile }}>
              <it.icon size={22} strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[18px] font-bold tracking-[-0.025em]">{it.title}</h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-btn-2 px-2.5 py-1 text-[14px] font-semibold text-fg/80">
                  {it.mode === 'Family' ? <Smile size={14} /> : <Users size={14} />} {it.mode}
                </span>
              </div>
              <p className="mt-1 text-[16px] leading-snug text-fg-2">{it.text}</p>
            </div>
          </motion.div>
        ))}
      </Stagger>
    </section>
  )
}
