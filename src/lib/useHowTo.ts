import { useEffect, useRef, useState } from 'react'
import { useStore } from './store'
import type { GameId } from './games'

/** Opens the how-to-play sheet the first time a game is launched this session, unless hidden for good. */
export function useHowTo(game: GameId, ready = true) {
  const { howtoHidden, howtoSeen, markHowtoSeen } = useStore()
  const [openGame, setOpenGame] = useState<GameId | null>(null)
  const previousGame = useRef(game)
  const hidden = !!howtoHidden[game]
  const seen = !!howtoSeen[game]
  useEffect(() => {
    if (previousGame.current !== game) {
      previousGame.current = game
      setOpenGame(null)
    }
    if (!ready || seen || !markHowtoSeen(game)) return
    if (!hidden) setOpenGame(game)
  }, [ready, game, seen, hidden, markHowtoSeen])
  return { open: openGame === game, show: () => setOpenGame(game), close: () => setOpenGame(null) }
}
