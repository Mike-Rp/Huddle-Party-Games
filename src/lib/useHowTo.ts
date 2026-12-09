import { useEffect, useState } from 'react'
import { useStore } from './store'
import type { GameId } from './games'

/** Opens the how-to-play sheet the first time a game is launched this session, unless hidden for good. */
export function useHowTo(game: GameId, ready = true) {
  const { howtoHidden, howtoSeen, markHowtoSeen } = useStore()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!ready || howtoSeen[game]) return
    markHowtoSeen(game)
    if (!howtoHidden[game]) setOpen(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, game])
  return { open, show: () => setOpen(true), close: () => setOpen(false) }
}
