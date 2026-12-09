import { motion, type HTMLMotionProps } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { useStore } from '@/lib/store'
import { vibrate } from '@/lib/feedback'

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'white' | 'ghost' | 'surface' | 'dark' | 'chip' | 'tile'
export type ButtonSize = 'lg' | 'md' | 'sm' | 'icon' | 'icon-lg'

type Props = Omit<HTMLMotionProps<'button'>, 'children' | 'style' | 'className'> & {
  children?: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  /** Full width. Defaults to true for size lg. */
  full?: boolean
  /** Gradient or color for the accent variant. */
  accent?: string
  /** Selected state for chip and tile variants. */
  selected?: boolean
  /** Lucide icon rendered alone (icon sizes) or before the label. */
  icon?: LucideIcon
  /** Accessible label; required for icon-only buttons. */
  label?: string
  /** Renders a link instead of a button. */
  href?: string
  external?: boolean
  className?: string
  style?: CSSProperties
}

const SIZES: Record<ButtonSize, string> = {
  lg: 'h-14 px-6 text-[17px] gap-2 rounded-full',
  md: 'h-[50px] px-5 text-[16px] gap-2 rounded-full',
  sm: 'h-11 px-4 text-[15px] gap-1.5 rounded-full',
  icon: 'h-11 w-11 shrink-0 rounded-full',
  'icon-lg': 'h-14 w-14 shrink-0 rounded-full',
}

function variantClass(v: ButtonVariant, selected?: boolean) {
  switch (v) {
    case 'primary':
      return 'bg-btn text-btn-fg shadow-soft'
    case 'secondary':
      return 'border border-sep bg-btn-2 text-btn-2-fg backdrop-blur-xl'
    case 'accent':
      return 'text-on-accent shadow-[0_10px_24px_-10px_rgba(0,0,0,0.45)]'
    case 'white':
      return 'bg-white text-[#1D1D1F] shadow-[0_6px_20px_-6px_rgba(0,0,0,0.5)]'
    case 'ghost':
      return 'bg-transparent text-fg-2 hover:text-fg'
    case 'surface':
      return 'bg-surface text-fg shadow-soft hover:bg-surface-2'
    case 'dark':
      return 'bg-white/10 text-white hover:bg-white/15'
    case 'chip':
      return selected ? 'bg-surface text-fg ring-[1.5px] ring-fg dark:bg-surface-3' : 'bg-surface-2 text-fg/80 ring-1 ring-sep hover:ring-fg-2'
    case 'tile':
      return `!h-auto flex-col !rounded-[26px] p-5 ${selected ? 'bg-btn text-btn-fg' : 'bg-surface text-fg shadow-soft'}`
  }
}

/** The one button used across the app: consistent heights, token colors, press feedback. */
export default function Button({ children, variant = 'primary', size = 'md', full, accent, selected, icon: Icon, label, href, external, className = '', style, disabled, onPointerDown, ...rest }: Props) {
  const { haptics } = useStore()
  const isFull = full ?? size === 'lg'
  const iconOnly = size === 'icon' || size === 'icon-lg'
  const cls = `no-callout relative inline-flex select-none items-center justify-center whitespace-nowrap font-semibold tracking-[-0.01em] transition-[opacity,background-color,box-shadow,color] disabled:cursor-not-allowed disabled:opacity-50 ${SIZES[size]} ${variantClass(variant, selected)} ${isFull ? 'w-full' : ''} ${className}`
  const s: CSSProperties = { ...(variant === 'accent' && accent ? { background: accent } : {}), ...style }
  const content = (
    <>
      {Icon && <Icon size={iconOnly ? (size === 'icon-lg' ? 22 : 18) : size === 'lg' ? 18 : 16} strokeWidth={2.2} />}
      {children}
    </>
  )
  const tap = disabled ? undefined : { scale: 0.97 }
  const spring = { type: 'spring', bounce: 0.35, duration: 0.3 } as const
  if (href) {
    return (
      <motion.a
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        aria-label={label}
        title={iconOnly ? label : undefined}
        className={cls}
        style={s}
        whileTap={tap}
        transition={spring}
        onPointerDown={() => haptics && vibrate('tap')}
        onClick={rest.onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>}
      >
        {content}
      </motion.a>
    )
  }
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={iconOnly ? label : undefined}
      aria-pressed={variant === 'chip' || variant === 'tile' ? !!selected : rest['aria-pressed']}
      disabled={disabled}
      className={cls}
      style={s}
      whileTap={tap}
      transition={spring}
      onPointerDown={(e) => {
        if (!disabled && haptics) vibrate('tap')
        onPointerDown?.(e)
      }}
      {...rest}
    >
      {content}
    </motion.button>
  )
}
