import { createContext, type RefObject } from 'react'

// The router can ask the mounted game to confirm a hash change before unmounting it.
export type LeaveGuard = (() => void) | null
export const GameNavigation = createContext<RefObject<LeaveGuard> | null>(null)
