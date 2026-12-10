import { motion } from 'motion/react'
import { useId } from 'react'

type Props = { checked: boolean; onChange: (v: boolean) => void; label: string; accent?: string; disabled?: boolean; showLabel?: boolean; className?: string }

export default function Toggle({ checked, onChange, label, accent = '#34C759', disabled, showLabel = true, className = '' }: Props) {
  const labelId = useId()
  return (
    <label className={`inline-flex select-none items-center gap-3 ${disabled ? 'opacity-50' : 'cursor-pointer'} ${className}`}>
      {showLabel && <span id={labelId} className="text-[14px] font-medium">{label}</span>}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={showLabel ? labelId : undefined}
        aria-label={showLabel ? undefined : label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="no-callout -my-[7px] grid h-11 w-[54px] shrink-0 place-items-center"
      >
        {/* 44px tap target around the 50x30 track */}
        <span className="relative h-[30px] w-[50px] rounded-full transition-colors duration-200" style={{ background: checked ? accent : 'rgba(120,120,128,0.32)' }}>
          <motion.span
            className="absolute top-[2px] h-[26px] w-[26px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.25)]"
            animate={{ left: checked ? 22 : 2 }}
            transition={{ type: 'spring', bounce: 0.35, duration: 0.35 }}
          />
        </span>
      </button>
    </label>
  )
}
