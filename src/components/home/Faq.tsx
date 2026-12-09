import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import Button from '../Button'
import { SectionHead, Stagger, itemVariants } from './landing'

const FAQ = [
  { q: 'Do I need to sign in?', a: 'No. Open the page and play. Your players and settings stay on this device.' },
  { q: 'How many people can play?', a: 'Most games work best with 3 to 12 players. Deep talk works with just 2.' },
  { q: 'Can kids play?', a: 'Yes. Family mode keeps prompts clean, and Last sip stays behind an 18+ age check.' },
  { q: 'Does it work on one phone?', a: "That's the whole idea. Pass it around. Private screens stay hidden until the right person holds to reveal." },
]

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  const reduce = useReducedMotion()
  return (
    <section aria-label="Frequently asked questions">
      <SectionHead eyebrow="FAQ" title="Quick answers." />
      <Stagger className="overflow-hidden rounded-[28px] bg-surface shadow-soft">
        {FAQ.map((f, i) => {
          const on = open === i
          return (
            <motion.div key={f.q} variants={itemVariants} className="border-b border-sep last:border-0">
              <Button variant="ghost" size="lg" aria-expanded={on} onClick={() => setOpen(on ? null : i)} className="!h-auto min-h-14 justify-between gap-3 !rounded-none whitespace-normal px-5 py-4 text-left !text-fg md:px-6">
                <span className="flex-1 text-[17px] font-semibold tracking-[-0.02em]">{f.q}</span>
                <motion.span animate={{ rotate: on ? 180 : 0 }} transition={{ type: 'spring', bounce: 0.3, duration: 0.4 }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-btn-2">
                  <ChevronDown size={17} strokeWidth={2.4} />
                </motion.span>
              </Button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }} exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.35 }} className="overflow-hidden">
                    <p className="px-5 pb-4 text-[16px] leading-relaxed text-fg-2 md:px-6">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}
      </Stagger>
    </section>
  )
}
