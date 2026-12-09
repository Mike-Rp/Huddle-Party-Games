import { motion } from 'motion/react'
import { useId } from 'react'
import type { LucideIcon } from 'lucide-react'

type Option<T> = { value: T; label: string; icon?: LucideIcon }

type Props<T> = { options: Option<T>[]; value: T; onChange: (v: T) => void; label: string; tone?: 'auto' | 'dark'; className?: string; full?: boolean }

export default function Segmented<T extends string | number>({ options, value, onChange, label, tone = 'auto', className = '', full }: Props<T>) {
  const id = useId()
  // Track: surface-2. Thumb: white with a soft shadow (light), translucent white with an inner highlight (dark).
  const track = tone === 'dark' ? 'bg-white/10' : 'bg-surface-2'
  const thumb =
    tone === 'dark'
      ? 'bg-white/[0.22] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
      : 'bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.04)] dark:bg-white/[0.22] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
  return (
    <div role="radiogroup" aria-label={label} className={`relative flex h-11 rounded-full ${track} ${full ? 'w-full' : 'inline-flex'} ${className}`}>
      {options.map((o) => {
        const active = o.value === value
        const Icon = o.icon
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`no-callout relative flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[15px] font-semibold transition-colors ${active ? (tone === 'dark' ? 'text-white' : 'text-fg') : tone === 'dark' ? 'text-white/70' : 'text-fg/80 hover:text-fg dark:text-fg-2'}`}
          >
            {active && <motion.span layoutId={`seg-${id}`} className={`absolute inset-[3px] rounded-full ${thumb}`} transition={{ type: 'spring', bounce: 0.25, duration: 0.45 }} />}
            {Icon && <Icon size={15} strokeWidth={2.3} className="relative" />}
            <span className="relative">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}
