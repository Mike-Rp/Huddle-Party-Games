import { motion } from 'motion/react'
import type { ReactNode } from 'react'

/** Shared building blocks for game screens: a sliding screen wrapper, eyebrow label, and big title. */
export function Screen({ k, children }: { k: string; children: ReactNode }) {
  return (
    <motion.div key={k} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ type: 'spring', bounce: 0, duration: 0.4 }} className="flex flex-1 flex-col">
      {children}
    </motion.div>
  )
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-fg-2">{children}</p>
}

export function Title({ children }: { children: ReactNode }) {
  return <h1 className="mt-1 text-[clamp(30px,7vw,42px)] font-bold leading-[1.02] tracking-[-0.045em]">{children}</h1>
}
