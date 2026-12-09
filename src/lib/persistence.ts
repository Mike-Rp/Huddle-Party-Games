import type { ContentMode, Player } from './store'
import type { GameId } from './games'

export type Validator<T> = (value: unknown) => value is T

export const isBoolean: Validator<boolean> = (value) => typeof value === 'boolean'

export const isThemePreference: Validator<'light' | 'dark' | null> = (value) =>
  value === null || value === 'light' || value === 'dark'

export const isContentMode: Validator<ContentMode> = (value) =>
  value === 'family' || value === 'friends' || value === 'after-dark'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const gameIds: readonly GameId[] = ['who-likely', 'deep-talk', 'impostor', 'last-sip']

export const isHowtoPreferences = (value: unknown): value is Partial<Record<GameId, boolean>> =>
  isRecord(value) && Object.entries(value).every(([key, hidden]) =>
    gameIds.some((id) => id === key) && isBoolean(hidden),
  )

// Player normalization is separate; reject data that cannot support the current store operations.
export const isPlayers = (value: unknown): value is Player[] =>
  Array.isArray(value) && value.every((player: unknown) =>
    isRecord(player) && typeof player.id === 'string' && typeof player.name === 'string' &&
    typeof player.color === 'number' && Number.isInteger(player.color) && player.color >= 0,
  )

export function readPersistent<T>(key: string, initial: T | (() => T), validate: Validator<T>): T {
  try {
    const raw = localStorage.getItem(`huddle:${key}`)
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw)
      if (validate(parsed)) return parsed
    }
  } catch {
    // Storage may be blocked or contain malformed JSON; keep the app usable in memory.
  }
  return typeof initial === 'function' ? (initial as () => T)() : initial
}

export function writePersistent<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`huddle:${key}`, JSON.stringify(value))
  } catch {
    // Storage is optional, including when it is unavailable or full.
  }
}
