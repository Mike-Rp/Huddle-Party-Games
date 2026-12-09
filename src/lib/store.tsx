import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { whoLikelyQuestions, type WhoLikelyQuestion } from '@/data/whoLikelyQuestions'
import { playSound, vibrate, type FeedbackKind } from './feedback'
import type { GameId } from './games'
import { isBoolean, isContentMode, isHowtoPreferences, isPlayers, isThemePreference, readPersistent, writePersistent, type Validator } from './persistence'

export type Player = { id: string; name: string; color: number }
export type ContentMode = 'family' | 'friends' | 'after-dark'
export type WhoPack = 'family' | 'friends'
export type Haunt = { id: string; playerId: string; questionId: number; text: string }
export type Stats = { rounds: number; flipsWon: number; flipsLost: number }

export const AVATAR_COLORS: [string, string][] = [
  ['#FF5A4E', '#FF9A62'],
  ['#7C4DFF', '#C084FC'],
  ['#F59E0B', '#FCD34D'],
  ['#10B981', '#5EEAD4'],
  ['#2563EB', '#7DD3FC'],
  ['#EC4899', '#F9A8D4'],
  ['#0D9488', '#99F6E4'],
  ['#4F46E5', '#A5B4FC'],
  ['#E11D48', '#FDA4AF'],
  ['#65A30D', '#D9F99D'],
]

const DEFAULT_PLAYERS: Player[] = [
  { id: 'p1', name: 'Maya', color: 0 },
  { id: 'p2', name: 'Leo', color: 1 },
  { id: 'p3', name: 'Ava', color: 2 },
  { id: 'p4', name: 'Sam', color: 3 },
]

type Store = {
  players: Player[]
  addPlayer: (name: string) => void
  removePlayer: (id: string) => void
  renamePlayer: (id: string, name: string) => void
  replacePlayers: (players: Player[]) => void
  theme: 'light' | 'dark'
  toggleTheme: () => void
  sound: boolean
  toggleSound: () => void
  haptics: boolean
  toggleHaptics: () => void
  contentMode: ContentMode
  setContentMode: (m: ContentMode) => void
  stats: Stats
  bumpStats: (delta: Partial<Stats>) => void
  haunted: Haunt[]
  addHaunt: (h: Omit<Haunt, 'id'>) => void
  drawWhoLikely: (pack: WhoPack) => WhoLikelyQuestion
  howtoHidden: Partial<Record<GameId, boolean>>
  setHowtoHidden: (game: GameId, hidden: boolean) => void
  howtoSeen: Partial<Record<GameId, boolean>>
  markHowtoSeen: (game: GameId) => void
  ageVerified: boolean
  setAgeVerified: (v: boolean) => void
  nonAlcohol: boolean
  setNonAlcohol: (v: boolean) => void
  feedback: (kind: FeedbackKind) => void
}

const StoreContext = createContext<Store | null>(null)

function usePersistent<T>(key: string, initial: T | (() => T), validate: Validator<T>) {
  const [value, setValue] = useState<T>(() => readPersistent(key, initial, validate))
  useEffect(() => {
    writePersistent(key, value)
  }, [key, value])
  return [value, setValue] as const
}

const uid = () => Math.random().toString(36).slice(2, 9)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [players, setPlayers] = usePersistent<Player[]>('players', DEFAULT_PLAYERS, isPlayers)
  const [themePref, setThemePref] = usePersistent<'light' | 'dark' | null>('themePref', null, isThemePreference)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const theme: 'light' | 'dark' = themePref ?? (systemDark ? 'dark' : 'light')
  const [sound, setSound] = usePersistent('sound', true, isBoolean)
  const [haptics, setHaptics] = usePersistent('haptics', true, isBoolean)
  const [contentMode, setContentMode] = usePersistent<ContentMode>('contentMode', 'family', isContentMode)
  const [howtoHidden, setHidden] = usePersistent<Partial<Record<GameId, boolean>>>('howtoHidden', {}, isHowtoPreferences)
  const [ageVerified, setAgeVerified] = usePersistent('ageVerified', false, isBoolean)
  const [nonAlcohol, setNonAlcohol] = usePersistent('nonAlcohol', false, isBoolean)

  // Session-only state: resets when the tab closes.
  const [stats, setStats] = useState<Stats>({ rounds: 0, flipsWon: 0, flipsLost: 0 })
  const [haunted, setHaunted] = useState<Haunt[]>([])
  const [howtoSeen, setHowtoSeen] = useState<Partial<Record<GameId, boolean>>>({})
  const usedWho = useRef(new Set<number>())

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#000000' : '#F5F5F7')
  }, [theme])

  const feedback = useCallback(
    (kind: FeedbackKind) => {
      if (sound) playSound(kind)
      if (haptics) vibrate(kind)
    },
    [sound, haptics],
  )

  const addPlayer = useCallback(
    (name: string) => {
      const trimmed = name.trim().slice(0, 16)
      if (!trimmed) return
      setPlayers((prev) => {
        if (prev.length >= 12) return prev
        const used = new Set(prev.map((p) => p.color))
        let color = AVATAR_COLORS.findIndex((_, i) => !used.has(i))
        if (color < 0) color = prev.length % AVATAR_COLORS.length
        return [...prev, { id: uid(), name: trimmed, color }]
      })
    },
    [setPlayers],
  )

  const removePlayer = useCallback((id: string) => setPlayers((prev) => prev.filter((p) => p.id !== id)), [setPlayers])
  const renamePlayer = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim().slice(0, 16)
      if (trimmed) setPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, name: trimmed } : p)))
    },
    [setPlayers],
  )
  const replacePlayers = useCallback((next: Player[]) => setPlayers(next.slice(0, 12)), [setPlayers])

  const drawWhoLikely = useCallback((pack: WhoPack) => {
    const pool = whoLikelyQuestions.filter((q) => pack === 'friends' || q.pack === 'all')
    let fresh = pool.filter((q) => !usedWho.current.has(q.id))
    if (fresh.length === 0) {
      // Deck used up: reshuffle this pack only.
      pool.forEach((q) => usedWho.current.delete(q.id))
      fresh = pool
    }
    const q = fresh[Math.floor(Math.random() * fresh.length)]
    usedWho.current.add(q.id)
    return q
  }, [])

  const value = useMemo<Store>(
    () => ({
      players,
      addPlayer,
      removePlayer,
      renamePlayer,
      replacePlayers,
      theme,
      toggleTheme: () => setThemePref(theme === 'dark' ? 'light' : 'dark'),
      sound,
      toggleSound: () => setSound((s) => !s),
      haptics,
      toggleHaptics: () => setHaptics((h) => !h),
      contentMode,
      setContentMode,
      stats,
      bumpStats: (d) =>
        setStats((s) => ({
          rounds: s.rounds + (d.rounds ?? 0),
          flipsWon: s.flipsWon + (d.flipsWon ?? 0),
          flipsLost: s.flipsLost + (d.flipsLost ?? 0),
        })),
      haunted,
      addHaunt: (h) => setHaunted((prev) => [...prev, { ...h, id: uid() }]),
      drawWhoLikely,
      howtoHidden,
      setHowtoHidden: (g, v) => setHidden((prev) => ({ ...prev, [g]: v })),
      howtoSeen,
      markHowtoSeen: (g) => setHowtoSeen((prev) => ({ ...prev, [g]: true })),
      ageVerified,
      setAgeVerified,
      nonAlcohol,
      setNonAlcohol,
      feedback,
    }),
    [players, addPlayer, removePlayer, renamePlayer, replacePlayers, theme, sound, setSound, haptics, setHaptics, contentMode, setContentMode, stats, setThemePref, haunted, drawWhoLikely, howtoHidden, setHidden, howtoSeen, ageVerified, setAgeVerified, nonAlcohol, setNonAlcohol, feedback],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const s = useContext(StoreContext)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}

export const avatarGradient = (color: number) => {
  const [a, b] = AVATAR_COLORS[color % AVATAR_COLORS.length]
  return `linear-gradient(135deg, ${a}, ${b})`
}

export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia?.(query).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

export function shuffle<T>(arr: T[]) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
