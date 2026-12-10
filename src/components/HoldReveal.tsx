import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { EyeOff, Fingerprint, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import Button from './Button'

type Props = {
  children: ReactNode
  eyebrow?: string
  from: string
  to: string
  celebrate?: boolean
  onReveal?: () => void
  /** Changing this swaps the card content with an animation and re-hides it. */
  contentKey?: string | number
  /** Direction of the swap animation: 1 = new card rises from below, -1 = restored card drops from above. */
  swapDir?: number
  /** Hold Space on noninteractive page content to reveal. */
  spaceHold?: boolean
}

type Hold = { kind: 'pointer'; pointerId: number } | { kind: 'keyboard'; code: string; global: boolean }
const INTERACTIVE = 'input, textarea, select, button, a[href], summary, [contenteditable]:not([contenteditable="false"]), [tabindex], [role="button"], [role="link"], [role="switch"], [role="checkbox"], [role="radio"], [role="textbox"], [role="combobox"], [role="listbox"], [role="slider"], [role="spinbutton"], [role="menuitem"], [role="tab"], [role="treeitem"]'

/** A card whose content is only readable while the button is held down. Releasing blurs it again. */
export default function HoldReveal({ children, eyebrow, from, to, celebrate, onReveal, contentKey, swapDir = 1, spaceHold }: Props) {
  const [heldContent, setHeldContent] = useState<{ key: Props['contentKey'] } | null>(null)
  const held = heldContent !== null && heldContent.key === contentKey
  const reduce = useReducedMotion()
  const holdRef = useRef<Hold | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const onRevealRef = useRef(onReveal)
  onRevealRef.current = onReveal

  const blocked = useCallback((global = false) => Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"], dialog[open]'))
    .some((modal) => global || !modal.contains(containerRef.current)), [])
  const start = useCallback((hold: Hold) => {
    if (holdRef.current || document.hidden || blocked(hold.kind === 'keyboard' && hold.global)) return
    holdRef.current = hold
    setHeldContent({ key: contentKey })
    onRevealRef.current?.()
  }, [blocked, contentKey])
  const end = useCallback(() => {
    holdRef.current = null
    setHeldContent(null)
  }, [])
  const endPointer = (pointerId: number) => {
    const hold = holdRef.current
    if (hold?.kind === 'pointer' && hold.pointerId === pointerId) end()
  }

  // A new question always starts hidden.
  useLayoutEffect(() => {
    end()
  }, [contentKey, end])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const hold = holdRef.current
      if (hold?.kind === 'keyboard' && (e.code !== hold.code || e.altKey || e.ctrlKey || e.metaKey)) end()
      if (!spaceHold || e.code !== 'Space' || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || blocked(true)) return
      const target = e.target instanceof Element ? e.target : document.activeElement
      if (target?.closest(INTERACTIVE)) return
      e.preventDefault()
      if (!e.repeat) start({ kind: 'keyboard', code: 'Space', global: true })
    }
    const up = (e: KeyboardEvent) => {
      const hold = holdRef.current
      if (hold?.kind === 'keyboard' && e.code === hold.code) end()
    }
    const pointerEnd = (e: PointerEvent) => {
      const hold = holdRef.current
      if (hold?.kind === 'pointer' && hold.pointerId === e.pointerId) end()
    }
    const focusChanged = () => { if (holdRef.current?.kind === 'keyboard') end() }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('pointerup', pointerEnd)
    window.addEventListener('pointercancel', pointerEnd)
    document.addEventListener('focusin', focusChanged)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('pointerup', pointerEnd)
      window.removeEventListener('pointercancel', pointerEnd)
      document.removeEventListener('focusin', focusChanged)
    }
  }, [spaceHold, blocked, start, end])

  useLayoutEffect(() => {
    if (!spaceHold && holdRef.current?.kind === 'keyboard' && holdRef.current.global) end()
  }, [spaceHold, end])

  useEffect(() => {
    if (!held) return
    const check = () => {
      const hold = holdRef.current
      if (hold && blocked(hold.kind === 'keyboard' && hold.global)) end()
    }
    const observer = new MutationObserver(check)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['role', 'aria-modal', 'open'] })
    check()
    return () => observer.disconnect()
  }, [held, blocked, end])

  // Hide the moment the app loses focus (tab switch, app switcher, lock screen).
  useEffect(() => {
    const vis = () => document.hidden && end()
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('pagehide', end)
    window.addEventListener('blur', end)
    return () => {
      document.removeEventListener('visibilitychange', vis)
      window.removeEventListener('pagehide', end)
      window.removeEventListener('blur', end)
      holdRef.current = null
    }
  }, [end])

  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.2 } }
    : {
        initial: { opacity: 0, y: swapDir * 48 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: swapDir * -48 },
        transition: { type: 'spring' as const, bounce: 0.2, duration: 0.45 },
      }

  return (
    <div ref={containerRef} className="flex w-full flex-col gap-3">
      <div className="relative overflow-hidden rounded-[30px] bg-[#111218] px-7 py-8 text-white shadow-lift">
        <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full opacity-60 dark:opacity-[0.14] blur-3xl" style={{ background: from }} />
        <div className="pointer-events-none absolute -left-20 -top-24 h-52 w-52 rounded-full opacity-25 dark:opacity-[0.14] blur-3xl" style={{ background: to }} />
        {celebrate && held && !reduce && (
          <div className="pointer-events-none absolute inset-0">
            {Array.from({ length: 10 }, (_, i) => {
              const angle = (i / 10) * Math.PI * 2
              return (
                <motion.span
                  key={i}
                  className="absolute left-1/2 top-1/2"
                  initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                  animate={{ x: Math.cos(angle) * 170, y: Math.sin(angle) * 110, opacity: [0, 1, 0], scale: 1 }}
                  transition={{ duration: 1.1, ease: 'easeOut' }}
                  style={{ color: i % 2 ? to : '#fff' }}
                >
                  <Sparkles size={18} />
                </motion.span>
              )
            })}
          </div>
        )}
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={contentKey ?? 'card'} {...swap} className="relative">
            {eyebrow && <p className="relative mb-3 text-[13px] font-semibold uppercase tracking-[0.12em] text-white/50">{eyebrow}</p>}
            <motion.div
              className="no-callout relative min-h-[132px] text-[clamp(26px,6vw,34px)] font-bold leading-[1.12] tracking-[-0.03em]"
              initial={false}
              animate={{ filter: held ? 'blur(0px)' : 'blur(16px)', opacity: held ? 1 : 0.75 }}
              transition={{ duration: reduce ? 0 : 0.22 }}
              aria-hidden={!held}
            >
              {children}
            </motion.div>
            {!held && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[14px] font-semibold backdrop-blur-md">
                  <EyeOff size={16} /> Hidden
                </span>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <Button
        variant="accent"
        size="lg"
        accent={`linear-gradient(135deg, ${from}, ${to})`}
        icon={Fingerprint}
        onPointerDown={(e) => {
          if (e.button !== 0 || e.isPrimary === false) return
          try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* Window listeners handle releases if capture is unavailable. */ }
          start({ kind: 'pointer', pointerId: e.pointerId })
        }}
        onPointerUp={(e) => endPointer(e.pointerId)}
        onPointerCancel={(e) => endPointer(e.pointerId)}
        onLostPointerCapture={(e) => endPointer(e.pointerId)}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            if (e.altKey || e.ctrlKey || e.metaKey) return
            e.preventDefault()
            if (!e.repeat) start({ kind: 'keyboard', code: e.code, global: false })
          }
        }}
        onKeyUp={(e) => {
          const hold = holdRef.current
          if (hold?.kind === 'keyboard' && e.code === hold.code) end()
        }}
        onBlur={end}
        animate={{ scale: held ? 0.96 : 1 }}
        className="gap-2.5"
      >
        {held ? 'Release to hide' : 'Hold to reveal'}
        {spaceHold && !held && <kbd className="ml-1 hidden rounded-md bg-black/10 px-1.5 py-0.5 font-sans text-[11px] font-semibold sm:inline">Space</kbd>}
      </Button>
    </div>
  )
}
