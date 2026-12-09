import { motion, useInView, useReducedMotion, type Variants } from 'motion/react'
import { useRef, type ReactNode, type RefObject } from 'react'

export const spring = { type: 'spring' as const, bounce: 0.2, duration: 0.6 }

/** True while the element is on screen and motion is allowed: used to lazy-play and pause loops. */
export function useLive<T extends Element>(ref: RefObject<T | null>, amount = 0.2) {
  const inView = useInView(ref, { amount })
  const reduce = useReducedMotion()
  return inView && !reduce
}

export function useInViewRef<T extends Element>(amount = 0.2) {
  const ref = useRef<T>(null)
  const inView = useInView(ref, { amount })
  return [ref, inView] as const
}

/** Container that staggers its `Item` children in when scrolled into view. */
export function Stagger({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion()
  const v: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: delay } } }
  return (
    <motion.div className={className} variants={v} initial={reduce ? false : 'hidden'} whileInView="show" viewport={{ once: true, amount: 0.2 }}>
      {children}
    </motion.div>
  )
}

export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: spring },
}

export function Item({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={itemVariants}>
      {children}
    </motion.div>
  )
}

export function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <Stagger className="mb-5 md:mb-6">
      <Item>
        <p className="text-[14px] font-semibold uppercase tracking-[0.1em] text-fg-2">{eyebrow}</p>
      </Item>
      <Item>
        <h2 className="mt-1 text-[clamp(26px,3.2vw,36px)] font-bold leading-[1.05] tracking-[-0.04em]">{title}</h2>
      </Item>
      {sub && (
        <Item>
          <p className="mt-1 text-[16px] text-fg-2">{sub}</p>
        </Item>
      )}
    </Stagger>
  )
}
