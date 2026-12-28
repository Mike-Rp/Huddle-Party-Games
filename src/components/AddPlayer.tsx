import { AnimatePresence, motion } from 'motion/react'
import { Check, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { useStore } from '@/lib/store'
import Button from './Button'
import { MAX_PLAYERS } from '@/lib/players'

export default function AddPlayer() {
  const { addPlayer, players, feedback } = useStore()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const full = players.length >= MAX_PLAYERS

  const submit = () => {
    if (name.trim()) {
      addPlayer(name)
      feedback('tap')
      setName('')
      inputRef.current?.focus()
    } else {
      setOpen(false)
    }
  }

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {open && !full ? (
        <motion.form
          key="form"
          layout
          initial={{ opacity: 0, width: 120 }}
          animate={{ opacity: 1, width: 220 }}
          exit={{ opacity: 0, width: 120 }}
          transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="inline-flex h-12 items-center gap-1 rounded-full bg-surface pl-4 pr-1 ring-2 ring-[#0A84FF]"
        >
          <input
            ref={inputRef}
            autoFocus
            value={name}
            maxLength={16}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => !name.trim() && setOpen(false)}
            onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
            placeholder="Name"
            aria-label="Player name"
            className="min-w-0 flex-1 bg-transparent text-[16px] font-semibold text-fg outline-none placeholder:font-medium placeholder:text-fg-2"
          />
          <Button type="submit" size="icon" variant="accent" accent="#0A84FF" icon={Check} label="Save player" className="!text-white" />
        </motion.form>
      ) : (
        <Button key="btn" layout variant="secondary" size="md" icon={Plus} disabled={full} onClick={() => setOpen(true)} className="border-[1.5px] border-dashed !bg-transparent">
          {full ? 'Party is full' : 'Add player'}
        </Button>
      )}
    </AnimatePresence>
  )
}
