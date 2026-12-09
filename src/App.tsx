import { useEffect, useState } from 'react'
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
  const read = () => {
    const r = window.location.hash.replace(/^#\/?/, '')
    return (ROUTES as string[]).includes(r) ? (r as GameId) : null
  }
  const [route, setRoute] = useState<GameId | null>(read)
  useEffect(() => {
    const on = () => {
      setRoute(read())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

function Router() {
  const route = useRoute()
  const open = (id: GameId) => {
    window.location.hash = `#/${id}`
  }
  if (route === 'who-likely') return <WhoLikely />
  if (route === 'deep-talk') return <DeepTalk />
  if (route === 'impostor') return <Impostor />
  if (route === 'last-sip') return <LastSip />
  return <Home onOpen={open} />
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
