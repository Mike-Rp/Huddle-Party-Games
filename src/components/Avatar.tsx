import { Ghost } from 'lucide-react'
import { avatarGradient, type Player } from '@/lib/store'

type Props = { player: Pick<Player, 'name' | 'color'>; size?: number; ring?: boolean; haunted?: number; className?: string }

export default function Avatar({ player, size = 36, ring, haunted, className = '' }: Props) {
  const initials = player.name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return (
    <span className={`relative inline-grid shrink-0 ${className}`} style={{ width: size, height: size }}>
      <span
        className={`grid h-full w-full place-items-center rounded-full font-semibold text-white ${ring ? 'ring-[3px] ring-surface' : ''}`}
        style={{ background: avatarGradient(player.color), fontSize: size * 0.38, letterSpacing: '-0.02em' }}
      >
        {initials}
      </span>
      {haunted ? (
        <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-btn px-1 text-btn-fg ring-2 ring-surface" title={`Still wondering: ${haunted}`}>
          <Ghost size={11} strokeWidth={2.4} />
        </span>
      ) : null}
    </span>
  )
}
