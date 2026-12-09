import { motion } from 'motion/react'

export default function ProgressDots({ total, current, color = 'currentColor', className = '' }: { total: number; current: number; color?: string; className?: string }) {
  return (
    <div className={`flex items-center gap-1.5 ${className}`} role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={current + 1}>
      {Array.from({ length: total }, (_, i) => (
        <motion.span
          key={i}
          className="h-1.5 rounded-full"
          animate={{ width: i === current ? 22 : 6, opacity: i <= current ? 1 : 0.25 }}
          transition={{ type: 'spring', bounce: 0.3, duration: 0.45 }}
          style={{ background: color }}
        />
      ))}
    </div>
  )
}
