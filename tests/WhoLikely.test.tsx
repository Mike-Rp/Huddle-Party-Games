import { act, StrictMode, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../src/App'
import userEvent from '@testing-library/user-event'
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

it('edits the active roster without restarting or dropping the reader', async () => {
  render(5)
  click('Start 5 rounds')
  click('Back to home')
  click('Edit players')
  const user = userEvent.setup()
  expect(host.querySelector<HTMLButtonElement>('[aria-label="Include Guest 1"]')?.disabled).toBe(true)
  click('Include Guest 2')
  click('Include Guest 3')
  click('Include Guest 4')
  expect(Array.from(host.querySelectorAll('button')).find((button) => button.textContent === 'Save changes')?.disabled).toBe(true)
  click('Cancel')
  click('Back to home')
  click('Edit players')
  expect(host.textContent).toContain('5 selected')
  const first = host.querySelector<HTMLInputElement>('[aria-label="Rename Guest 1"]')!
  await act(async () => {
    await user.clear(first)
    await user.type(first, 'Alex')
    await user.type(host.querySelector<HTMLInputElement>('[aria-label="New player name"]')!, 'Jordan')
  })
  click('Save changes')
  expect(host.textContent).toContain('Round 1 of 6')
  expect(host.textContent).toContain("I'm Alex")
  expect(localStorage.getItem('huddle:players')).toContain('Jordan')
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
  click('Edit players')
  click('Include Guest 1')
  click('Save changes')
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
