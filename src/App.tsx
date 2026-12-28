import { useEffect, useRef, useState } from 'react'
import { GameNavigation, type LeaveGuard } from '@/lib/gameNavigation'
import { StoreProvider } from '@/lib/store'
import type { GameId } from '@/lib/games'
import Home from '@/screens/Home'
import WhoLikely from '@/screens/WhoLikely'
import DeepTalk from '@/screens/DeepTalk'
import Impostor from '@/screens/Impostor'
import LastSip from '@/screens/LastSip'
import Splash from '@/components/Splash'

const ROUTES: GameId[] = ['who-likely', 'deep-talk', 'impostor', 'last-sip']

function useRoute() {
  const guard = useRef<LeaveGuard>(null)
  const read = () => {
    const r = window.location.hash.replace(/^#\/?/, '')
    return (ROUTES as string[]).includes(r) ? (r as GameId) : null
  }
  const [route, setRoute] = useState<GameId | null>(read)
  useEffect(() => {
    const on = (event: HashChangeEvent) => {
      if (event.newURL !== location.href) return
      if (guard.current && event.oldURL !== event.newURL) {
        // Browser Back already moved the history cursor. Keep the game mounted
        // and restore its entry until the player chooses to leave.
        history.pushState(null, '', event.oldURL)
        guard.current()
        return
      }
      setRoute(read())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return { route, guard }
}

function Router() {
  const { route, guard } = useRoute()
  const open = (id: GameId) => {
    window.location.hash = `#/${id}`
  }
  const games = { 'who-likely': WhoLikely, 'deep-talk': DeepTalk, impostor: Impostor, 'last-sip': LastSip }
  if (!route) return <Home onOpen={open} />
  const Game = games[route]
  return <GameNavigation.Provider value={guard}><Game /></GameNavigation.Provider>
}

export default function App() {
  useEffect(() => {
    document.title = 'Huddle · Party games for one phone'
  }, [])
  return (
    <StoreProvider>
      <Router />
      <Splash />
    </StoreProvider>
  )
}
