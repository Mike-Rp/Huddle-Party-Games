import { act, StrictMode, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../src/App'
import { DEFAULT_PLAYERS, normalizePlayers, restorePlayers } from '../src/lib/players'

vi.mock('@/components/Splash', () => ({ default: () => null }))
vi.mock('@/screens/Home', () => ({ default: () => <p>Home screen</p> }))
vi.mock('motion/react', async (original) => ({
  ...await original<typeof import('motion/react')>(),
  AnimatePresence: ({ children }: { children: ReactNode }) => children,
}))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root
let host: HTMLDivElement
beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  localStorage.clear()
  localStorage.setItem('huddle:howtoHidden', JSON.stringify({ 'who-likely': true }))
  history.replaceState(null, '', '#/')
  history.pushState(null, '', '#/who-likely')
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  localStorage.clear()
  vi.unstubAllGlobals()
})

function render(count: number) {
  const players = normalizePlayers(Array.from({ length: count }, (_, i) => ({ name: `Guest ${i + 1}` })))
  localStorage.setItem('huddle:players', JSON.stringify(players))
  act(() => root.render(<StrictMode><App /></StrictMode>))
}
function click(label: string) {
  const button = Array.from(host.querySelectorAll('button')).find((el) =>
    (el.getAttribute('aria-label') ?? el.textContent?.trim()) === label)
  expect(button, label).toBeDefined()
  act(() => button!.click())
}

it('retires only the untouched sample group', () => {
  expect(restorePlayers(DEFAULT_PLAYERS)).toEqual([])
  const edited = DEFAULT_PLAYERS.map((p, i) => i ? p : { ...p, name: 'Alex' })
  expect(restorePlayers(edited)).toEqual(edited)
})

it.each([7, 12])('offers enough rounds for all %i selected readers', (count) => {
  render(count)
  click('Guest 1')
  expect(host.textContent).toContain(`Start ${count - 1} rounds`)
  click('Guest 1')
  click(`Start ${count} rounds`)
  expect(host.textContent).toContain(`Round 1 of ${count}`)
  expect(host.textContent).toContain("I'm Guest 1")
})

it('keeps the reader after cancelling both Back controls and allows a confirmed exit', async () => {
  render(7)
  click('Guest 1')
  click('Start 6 rounds')
  click('Back to home')
  click('Keep playing')
  expect(host.textContent).toContain("I'm Guest 2")
  await act(async () => {
    const changed = new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }))
    history.back()
    await changed
  })
  click('Keep playing')
  expect(location.hash).toBe('#/who-likely')
  expect(host.textContent).toContain("I'm Guest 2")
  click('Back to home')
  await act(async () => {
    const changed = new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }))
    click('Leave game')
    await changed
  })
  expect(host.textContent).toContain('Home screen')
})
