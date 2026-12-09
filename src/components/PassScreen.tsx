import { motion } from 'motion/react'
import { EyeOff, Smartphone } from 'lucide-react'
import Avatar from './Avatar'
import type { Player } from '@/lib/store'

export default function PassScreen({ player, note, accent }: { player: Player; note: string; accent: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
      <motion.div initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.6 }} className="relative">
        <span className="absolute inset-[-18px] rounded-full opacity-30 dark:opacity-[0.14] blur-2xl" style={{ background: accent }} />
        <Avatar player={player} size={128} className="relative" />
        <span className="absolute -bottom-2 -right-2 grid h-12 w-12 place-items-center rounded-full bg-btn text-btn-fg ring-4 ring-bg-game">
          <Smartphone size={20} />
        </span>
      </motion.div>
      <p className="mt-8 text-[17px] font-medium text-fg-2">Hand the device to</p>
      <h1 className="text-[clamp(44px,12vw,64px)] font-bold leading-none tracking-[-0.05em]">{player.name}</h1>
      <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-btn-2 px-4 py-2 text-[14px] font-medium text-fg-2">
        <EyeOff size={15} /> {note}
      </p>
    </div>
  )
}
