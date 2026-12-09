import { motion } from 'motion/react'
import { Moon, Sun, Users, Volume2, VolumeX } from 'lucide-react'
import Logo from './Logo'
import { useStore } from '@/lib/store'
import { GAMES, GAME_ORDER } from '@/lib/games'
import Button from '../Button'

export default function TopBar() {
  const { sound, toggleSound, theme, toggleTheme, players } = useStore()
  return (
    <header className="box-content flex h-16 items-center gap-4 pt-[env(safe-area-inset-top)] md:gap-6">
      <Button href="#/" variant="ghost" size="sm" label="Huddle home" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }) }} className="!px-0 !text-fg">
        <Logo />
      </Button>
      <nav className="hidden items-center gap-1 md:flex" aria-label="Games">
        {GAME_ORDER.map((id) => (
          <Button key={id} variant="ghost" size="sm" onClick={() => document.getElementById(`play-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="px-3 font-medium hover:bg-btn-2">
            {GAMES[id].navLabel}
          </Button>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <Button size="icon" variant="surface" icon={sound ? Volume2 : VolumeX} label={sound ? 'Mute sound' : 'Turn sound on'} onClick={toggleSound} />
        <Button size="icon" variant="surface" icon={theme === 'dark' ? Sun : Moon} label={theme === 'dark' ? 'Light mode' : 'Dark mode'} onClick={toggleTheme} />
        <Button variant="primary" size="sm" icon={Users} label={`Players (${players.length})`} onClick={() => document.getElementById('party')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="pl-3.5 pr-1.5">
          <span className="hidden sm:inline">Players</span>
          <span className="grid h-7 min-w-7 place-items-center rounded-full bg-btn-fg/20 px-1.5 text-[13px] tabular-nums">{players.length}</span>
        </Button>
      </div>
    </header>
  )
}
