import { motion } from 'motion/react'
import { Check, Ghost, X } from 'lucide-react'
import Button from './Button'
import Avatar from './Avatar'
import type { Player } from '@/lib/store'

type Props = {
  player: Player
  haunted?: number
  onRemove?: () => void
  selected?: boolean
  onToggle?: () => void
  /** Ring color for the selected state. */
  accent?: string
}

export default function AvatarChip({ player, haunted = 0, onRemove, selected, onToggle, accent = '#0A84FF' }: Props) {
  const selectable = onToggle != null
  const content = (
    <>
      <Avatar player={player} size={32} />
      <span className="text-[15px] font-semibold tracking-[-0.01em]">{player.name}</span>
      {haunted > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full bg-btn-2 px-2 py-0.5 text-[12px] font-semibold text-fg-2" title={`Still wondering: ${haunted}`}>
          <Ghost size={12} strokeWidth={2.4} />
          {haunted}
        </span>
      )}
    </>
  )
  const base = 'group inline-flex h-11 items-center gap-2 rounded-full pl-1.5 transition-colors'
  if (selectable) {
    // Selected: white (light) or surface-3 (dark) with an accent ring and check. Unselected: surface-2, text-2.
    return (
      <Button
        layout
        variant="ghost"
        size="sm"
        selected={selected}
        aria-pressed={selected}
        onClick={onToggle}
        className={`gap-2 pl-1.5 pr-3.5 ${selected ? 'bg-surface !text-fg dark:bg-surface-3' : 'border border-sep bg-surface-2 !text-fg/80 dark:!text-fg-2'}`}
        style={selected ? { boxShadow: `0 0 0 1.5px ${accent}` } : undefined}
      >
        {content}
        {selected && <Check size={15} strokeWidth={2.8} style={{ color: accent }} />}
      </Button>
    )
  }
  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ type: 'spring', bounce: 0.35, duration: 0.4 }}
      className={`${base} bg-surface-2 pr-1`}
    >
      {content}
      {onRemove && (
        <Button size="icon" variant="ghost" icon={X} label={`Remove ${player.name}`} onClick={onRemove} className="-mr-1" />
      )}
    </motion.span>
  )
}
