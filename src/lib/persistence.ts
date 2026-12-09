import type { ContentMode } from './store'
import type { GameId } from './games'
export { isPlayers } from './players.ts'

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

export function readPersistent<T>(key: string, initial: T | (() => T), validate: Validator<T>, normalize?: (value: unknown) => unknown): T {
  try {
    const raw = localStorage.getItem(`huddle:${key}`)
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw)
      const candidate = normalize ? normalize(parsed) : parsed
      if (validate(candidate)) return candidate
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
