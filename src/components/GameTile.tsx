import type { GameId, GameMeta } from '@/lib/games'
import whoLikely from '@/assets/who-likely.jpg'
import deepTalk from '@/assets/deep-talk.jpg'
import impostor from '@/assets/impostor.jpg'
import lastSip from '@/assets/last-sip.jpg'

const logos: Record<GameId, string> = {
  'who-likely': whoLikely,
  'deep-talk': deepTalk,
  impostor,
  'last-sip': lastSip,
}
export default function GameTile({ game, size = 48 }: { game: Pick<GameMeta, 'id'>; size?: number }) {
  return (
    <img
      src={logos[game.id]}
      alt=""
      draggable={false}
      width={size}
      height={size}
      className="relative shrink-0 select-none shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)]"
      style={{ borderRadius: '27%' }}
    />
  )
}
