import { gradient, type GameMeta } from '@/lib/games'

export default function GameTile({ game, size = 48 }: { game: Pick<GameMeta, 'icon' | 'from' | 'to'>; size?: number }) {
  const Icon = game.icon
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-8px_rgba(0,0,0,0.5)]"
      style={{ width: size, height: size, borderRadius: size * 0.27, background: gradient(game) }}
    >
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
      <Icon size={size * 0.5} strokeWidth={2.2} className="relative" />
    </span>
  )
}
