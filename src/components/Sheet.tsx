import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useMediaQuery } from '@/lib/store'
import { manageDialogFocus } from '@/lib/dialogFocus'

type Props = { open: boolean; onClose?: () => void; children: ReactNode; label: string; className?: string; maxWidth?: number }

export default function Sheet({ open, onClose, children, label, className = '', maxWidth = 560 }: Props) {
  const desktop = useMediaQuery('(min-width: 640px)')
  const reduce = useReducedMotion()
  const dialogRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (open && dialogRef.current) return manageDialogFocus(dialogRef.current)
  }, [open])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const hidden = reduce ? { opacity: 0 } : desktop ? { opacity: 0, scale: 0.94, y: 16, filter: 'blur(6px)' } : { y: '100%' }
  const shown = reduce ? { opacity: 1 } : desktop ? { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' } : { y: 0 }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-black/35 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
          />
          <motion.div
            ref={dialogRef}
            role="dialog"
            tabIndex={-1}
            aria-modal="true"
            aria-label={label}
            initial={hidden}
            animate={shown}
            exit={hidden}
            transition={{ type: 'spring', bounce: desktop ? 0.15 : 0.1, duration: 0.45 }}
            style={{ maxWidth }}
            className={`relative w-full overflow-hidden rounded-t-[32px] bg-surface text-fg shadow-lift sm:rounded-[32px] ${className}`}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
