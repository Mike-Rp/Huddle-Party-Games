import { StrictMode, act, useEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreProvider, useStore } from '../src/lib/store'
import { useHowTo } from '../src/lib/useHowTo'
import type { GameId } from '../src/lib/games'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root
let host: HTMLDivElement
let api: ReturnType<typeof useHowTo>
let store: ReturnType<typeof useStore>
let second: ReturnType<typeof useHowTo>

beforeEach(() => {
  localStorage.clear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  localStorage.clear()
  document.documentElement.classList.remove('dark')
})

function Harness({ game, ready, onOpen }: { game: GameId; ready: boolean; onOpen?: () => void }) {
  api = useHowTo(game, ready)
  store = useStore()
  useEffect(() => { if (api.open) onOpen?.() }, [api.open, onOpen])
  return <output>{String(api.open)}</output>
}
function Second({ game, ready }: { game: GameId; ready: boolean }) {
  second = useHowTo(game, ready)
  return <output>{String(second.open)}</output>
}
type Options = { game?: GameId; ready?: boolean; strict?: boolean; mounted?: boolean; onOpen?: () => void; duplicate?: boolean }
function render({ game = 'who-likely', ready = true, strict = false, mounted = true, onOpen, duplicate = false }: Options = {}) {
  const tree = <StoreProvider>
    {mounted && <Harness game={game} ready={ready} onOpen={onOpen} />}
    {duplicate && <Second game={game} ready={ready} />}
  </StoreProvider>
  act(() => root.render(strict ? <StrictMode>{tree}</StrictMode> : tree))
}

describe('useHowTo automatic opening', () => {
  it('opens when first ready and never reopens automatically after closing', () => {
    const onOpen = vi.fn()
    render({ ready: false, onOpen })
    expect(api.open).toBe(false)
    expect(store.howtoSeen['who-likely']).toBeUndefined()
    render({ ready: true, onOpen })
    expect(api.open).toBe(true)
    expect(store.howtoSeen['who-likely']).toBe(true)
    expect(onOpen).toHaveBeenCalledTimes(1)
    act(() => api.close())
    render({ ready: false, onOpen })
    render({ ready: true, onOpen })
    expect(api.open).toBe(false)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('respects saved hidden preferences but still allows manual reopening', () => {
    localStorage.setItem('huddle:howtoHidden', JSON.stringify({ 'deep-talk': true }))
    render({ game: 'deep-talk' })
    expect(api.open).toBe(false)
    expect(store.howtoSeen['deep-talk']).toBe(true)
    act(() => api.show())
    expect(api.open).toBe(true)
    act(() => api.close())
    expect(api.open).toBe(false)
    act(() => store.setHowtoHidden('deep-talk', false))
    expect(api.open).toBe(false)
    act(() => api.show())
    expect(api.open).toBe(true)
  })

  it('uses current hidden preferences when readiness changes', () => {
    render({ ready: false })
    act(() => store.setHowtoHidden('who-likely', true))
    render({ ready: true })
    expect(api.open).toBe(false)
    expect(store.howtoSeen['who-likely']).toBe(true)
    act(() => store.setHowtoHidden('who-likely', false))
    render({ ready: false })
    render({ ready: true })
    expect(api.open).toBe(false)
  })

  it('opens each new game once while changing identities and readiness', () => {
    render()
    expect(api.open).toBe(true)
    act(() => api.close())
    render({ game: 'deep-talk', ready: false })
    expect(api.open).toBe(false)
    expect(store.howtoSeen['deep-talk']).toBeUndefined()
    render({ game: 'deep-talk' })
    expect(api.open).toBe(true)
    act(() => api.close())
    render({ game: 'who-likely' })
    expect(api.open).toBe(false)
    render({ game: 'deep-talk' })
    expect(api.open).toBe(false)
    render({ game: 'impostor' })
    expect(api.open).toBe(true)
  })

  it('does not carry an open sheet into a hidden game or reopen it on returning', () => {
    render()
    expect(api.open).toBe(true)
    act(() => store.setHowtoHidden('deep-talk', true))
    render({ game: 'deep-talk' })
    expect(api.open).toBe(false)
    render({ game: 'who-likely' })
    expect(api.open).toBe(false)
    act(() => api.show())
    expect(api.open).toBe(true)
  })

  it('keeps manual reopening available before readiness and after automatic opening', () => {
    render({ ready: false })
    act(() => api.show())
    expect(api.open).toBe(true)
    act(() => api.close())
    expect(api.open).toBe(false)
    render({ ready: true })
    expect(api.open).toBe(true)
    act(() => api.close())
    act(() => api.show())
    expect(api.open).toBe(true)
  })

  it('preserves the session claim when the hook unmounts and mounts again', () => {
    render()
    expect(api.open).toBe(true)
    render({ mounted: false })
    render()
    expect(api.open).toBe(false)
    act(() => api.show())
    expect(api.open).toBe(true)
  })

  it('starts a fresh seen session with a new provider while preserving saved hidden preferences', () => {
    render()
    act(() => api.close())
    act(() => store.setHowtoHidden('deep-talk', true))
    act(() => root.render(null))
    render()
    expect(api.open).toBe(true)
    expect(store.howtoSeen['deep-talk']).toBeUndefined()
    render({ game: 'deep-talk' })
    expect(api.open).toBe(false)
    expect(store.howtoHidden['deep-talk']).toBe(true)
  })

  it('does not repeatedly open during Strict Mode replay or readiness toggles', () => {
    const onOpen = vi.fn()
    render({ strict: true, onOpen })
    expect(api.open).toBe(true)
    expect(onOpen).toHaveBeenCalledTimes(1)
    act(() => api.close())
    for (let i = 0; i < 3; i++) {
      render({ ready: false, strict: true, onOpen })
      render({ ready: true, strict: true, onOpen })
      expect(api.open).toBe(false)
    }
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('allows only one automatic opener among simultaneous consumers of the same game', () => {
    render({ duplicate: true, strict: true })
    expect([api.open, second.open].filter(Boolean)).toHaveLength(1)
    expect(store.howtoSeen['who-likely']).toBe(true)
    act(() => { api.close(); second.close() })
    render({ duplicate: true, strict: true, ready: false })
    render({ duplicate: true, strict: true, ready: true })
    expect(api.open).toBe(false)
    expect(second.open).toBe(false)
  })

  it('keeps the seen callback stable and idempotent across unrelated store changes', () => {
    render({ ready: false })
    const mark = store.markHowtoSeen
    act(() => { store.toggleSound(); store.toggleTheme() })
    expect(store.markHowtoSeen).toBe(mark)
    let claimed: boolean | undefined
    act(() => { claimed = mark('impostor') })
    expect(claimed).toBe(true)
    const seen = store.howtoSeen
    act(() => { claimed = mark('impostor') })
    expect(claimed).toBe(false)
    expect(store.howtoSeen).toBe(seen)
    expect(store.markHowtoSeen).toBe(mark)
    render({ game: 'impostor' })
    expect(api.open).toBe(false)
  })
})
