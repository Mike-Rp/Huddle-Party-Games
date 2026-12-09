import { AnimatePresence } from 'motion/react'
import { Coins, Ghost, Moon, Repeat, ShieldAlert, Smile, Trophy, Users, Vibrate } from 'lucide-react'
import AvatarChip from '../AvatarChip'
import AddPlayer from '../AddPlayer'
import Segmented from '../Segmented'
import Toggle from '../Toggle'
import { useStore, type ContentMode } from '@/lib/store'
import type { LucideIcon } from 'lucide-react'

function Stat({ icon: Icon, label, value, tint }: { icon: LucideIcon; label: string; value: number | string; tint: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-[20px] bg-surface-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[28px] font-bold leading-none tracking-[-0.03em] tabular-nums">{value}</span>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] text-white" style={{ background: tint }}>
          <Icon size={16} strokeWidth={2.3} />
        </span>
      </div>
      <span className="text-[13px] font-medium leading-snug text-fg/80">{label}</span>
    </div>
  )
}

export default function PartyPanel() {
  const { players, removePlayer, haunted, stats, contentMode, setContentMode, haptics, toggleHaptics } = useStore()
  const hauntCount = (id: string) => haunted.filter((h) => h.playerId === id).length
  return (
    <section id="party" className="scroll-mt-4 rounded-[30px] bg-surface p-5 shadow-soft md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-btn text-btn-fg">
            <Users size={20} strokeWidth={2.3} />
          </span>
          <div>
            <h2 className="text-[24px] font-bold leading-none tracking-[-0.035em]">Who's playing</h2>
            <p className="mt-1.5 text-[15px] leading-snug text-fg-2">
              Add everyone once. Every game uses the same list.
            </p>
          </div>
        </div>
        <Segmented<ContentMode>
          label="Content mode"
          value={contentMode}
          onChange={setContentMode}
          options={[
            { value: 'family', label: 'Family', icon: Smile },
            { value: 'friends', label: 'Friends', icon: Users },
            { value: 'after-dark', label: 'After Dark', icon: Moon },
          ]}
          full
          className="h-11 md:w-auto"
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <AnimatePresence mode="popLayout">
          {players.map((p) => (
            <AvatarChip key={p.id} player={p} haunted={hauntCount(p.id)} onRemove={() => removePlayer(p.id)} />
          ))}
        </AnimatePresence>
        <AddPlayer />
      </div>
      {contentMode === 'after-dark' && (
        <p className="mt-3 flex items-start gap-1.5 text-[14px] font-medium text-fg-2">
          <ShieldAlert size={15} className="mt-0.5 shrink-0" /> After Dark unlocks 18+ prompts. Adults only.
        </p>
      )}

      <div className="mt-5 border-t border-sep pt-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[14px] font-semibold uppercase tracking-[0.08em] text-fg-2">Session recap</h3>
          <span className="inline-flex items-center gap-2 text-fg-2">
            <Vibrate size={16} />
            <Toggle label="Haptics" checked={haptics} onChange={toggleHaptics} className="text-fg" />
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={Repeat} label="Rounds" value={stats.rounds} tint="linear-gradient(135deg,#2563EB,#7DD3FC)" />
          <Stat icon={Trophy} label="Flips won" value={stats.flipsWon} tint="linear-gradient(135deg,#10B981,#5EEAD4)" />
          <Stat icon={Coins} label="Flips lost" value={stats.flipsLost} tint="linear-gradient(135deg,#F59E0B,#FCD34D)" />
          <Stat icon={Ghost} label="Haunted" value={haunted.length} tint="linear-gradient(135deg,#7C4DFF,#C084FC)" />
        </div>
      </div>
    </section>
  )
}
