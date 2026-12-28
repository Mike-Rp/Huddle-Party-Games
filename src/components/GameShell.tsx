import { ArrowLeft, CircleHelp, Volume2, VolumeX } from 'lucide-react'
import { useContext, useLayoutEffect, useState, type ReactNode } from 'react'
import { GameNavigation } from '@/lib/gameNavigation'
import Sheet from './Sheet'
import GameTile from './GameTile'
import ProgressDots from './ProgressDots'
import { useStore } from '@/lib/store'
import type { GameMeta } from '@/lib/games'
import Button from './Button'

type Props = {
  game: GameMeta
  active?: boolean
  onEditPlayers?: () => void
  onEditorBack?: () => void
  onHelp: () => void
  progress?: { total: number; current: number }
  status?: ReactNode
  subbar?: ReactNode
  actions?: ReactNode
  children: ReactNode
  wide?: boolean
  /** Pin the action bar on mobile only; on larger screens actions live inline in the content. */
  mobileOnlyActions?: boolean
}

export const goHome = () => {
  window.location.hash = '#/'
}

export default function GameShell({ game, active, onEditPlayers, onEditorBack, onHelp, progress, status, subbar, actions, children, wide, mobileOnlyActions }: Props) {
  const { sound, toggleSound } = useStore()
  const guard = useContext(GameNavigation)
  const [exit, setExit] = useState<'home' | 'history' | null>(null)
  useLayoutEffect(() => {
    if (!active) return
    if (guard) guard.current = onEditorBack ?? (() => setExit('history'))
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      if (guard) guard.current = null
      window.removeEventListener('beforeunload', warn)
    }
  }, [active, guard, onEditorBack])

  const leave = () => {
    if (guard) guard.current = null
    if (exit === 'history') history.back()
    else goHome()
  }
  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-bg-game text-fg">
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-[60svh] opacity-[0.16] dark:opacity-[0.14]" style={{ background: `radial-gradient(60% 70% at 50% 100%, ${game.from}, transparent 70%)` }} />
      <header className="glass sticky top-0 z-30 border-b border-sep pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-2 px-4 sm:gap-3 md:px-6">
          <Button size="icon" variant="surface" icon={ArrowLeft} label="Back to home" onClick={() => active ? setExit('home') : goHome()} />
          <div className="flex min-w-0 items-center gap-2.5">
            <GameTile game={game} size={34} />
            <span className="hidden truncate text-[18px] font-bold tracking-[-0.03em] sm:block">{game.name}</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1">
            {progress && <ProgressDots total={progress.total} current={progress.current} color={game.from} />}
            {status && <span className="truncate text-[12px] font-semibold text-fg-2">{status}</span>}
          </div>
          <Button size="icon" variant="surface" icon={sound ? Volume2 : VolumeX} label={sound ? 'Mute sound' : 'Turn sound on'} onClick={toggleSound} />
          <Button size="icon" variant="surface" icon={CircleHelp} label="How to play" onClick={onHelp} />
        </div>
        {subbar}
      </header>
      <main className={`relative z-10 mx-auto flex w-full flex-1 flex-col px-4 pb-6 pt-6 md:px-6 ${wide ? 'max-w-[880px]' : 'max-w-[600px]'}`}>{children}</main>
      {actions && (
        <div className={`action-dock sticky bottom-0 z-30 ${mobileOnlyActions ? 'sm:hidden' : ''}`}>
          <div className={`mx-auto flex w-full flex-col gap-3 px-4 md:px-6 [&>*]:flex-none ${wide ? 'max-w-[880px]' : 'max-w-[600px]'}`}>{actions}</div>
        </div>
      )}
      <Sheet open={exit !== null} onClose={() => setExit(null)} label="Leave game?" maxWidth={420}>
        <div className="flex flex-col gap-3 p-6">
          <h2 className="text-[24px] font-bold tracking-tight">Leave game?</h2>
          <p className="mb-2 text-fg-2">You’re still in the middle of a game.</p>
          <Button size="lg" onClick={() => setExit(null)}>Keep playing</Button>
          {onEditPlayers && (
            <Button variant="secondary" full onClick={() => { setExit(null); onEditPlayers() }}>Edit players</Button>
          )}
          <Button variant="secondary" full onClick={leave}>Leave game</Button>
        </div>
      </Sheet>
    </div>
  )
}
