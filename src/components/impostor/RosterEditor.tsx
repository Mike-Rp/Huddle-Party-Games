import { AnimatePresence, motion } from 'motion/react'
import { Check, FolderOpen, Save, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import Avatar from '../Avatar'
import AddPlayer from '../AddPlayer'
import { useStore, type Player } from '@/lib/store'
import Button from '../Button'

const KEY = 'huddle:savedRoster'

function NameInput({ player }: { player: Player }) {
  const { renamePlayer } = useStore()
  const [v, setV] = useState(player.name)
  useEffect(() => setV(player.name), [player.name])
  return (
    <input
      value={v}
      maxLength={16}
      aria-label={`Rename ${player.name}`}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => (v.trim() ? renamePlayer(player.id, v) : setV(player.name))}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      className="min-w-0 flex-1 rounded-[10px] bg-transparent px-1 py-1 text-[16px] font-semibold outline-none ring-[#F59E0B] focus:bg-btn-2 focus:ring-2"
    />
  )
}

/** "Who's playing" list for Impostor: rename inline, remove, add, and save/load a roster on this device. */
export default function RosterEditor() {
  const { players, removePlayer, replacePlayers, feedback } = useStore()
  const [note, setNote] = useState<string | null>(null)
  const [hasSaved, setHasSaved] = useState(() => !!localStorage.getItem(KEY))

  const flash = (msg: string) => {
    setNote(msg)
    setTimeout(() => setNote(null), 1800)
  }
  const save = () => {
    localStorage.setItem(KEY, JSON.stringify(players))
    setHasSaved(true)
    feedback('success')
    flash('Roster saved on this device')
  }
  const load = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Player[]
      if (saved.length) {
        replacePlayers(saved)
        feedback('tap')
        flash(`Loaded ${saved.length} players`)
      }
    } catch {
      flash('Could not load roster')
    }
  }

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {players.map((p) => (
            <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ type: 'spring', bounce: 0.25, duration: 0.4 }} className="flex items-center gap-2 rounded-[18px] bg-surface-2 p-1.5 pr-1">
              <Avatar player={p} size={34} />
              <NameInput player={p} />
              <Button size="icon" variant="ghost" icon={X} label={`Remove ${p.name}`} onClick={() => removePlayer(p.id)} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <AddPlayer />
        <div className="flex w-full gap-3">
          <Button variant="secondary" size="md" full onClick={save}>
            <Save size={16} /> Save roster
          </Button>
          <Button variant="secondary" size="md" full onClick={load} disabled={!hasSaved}>
            <FolderOpen size={16} /> Load roster
          </Button>
        </div>
      </div>
      <AnimatePresence>
        {note && (
          <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-2">
            <Check size={14} /> {note}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
