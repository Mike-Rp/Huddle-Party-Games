import { act, useState, type HTMLAttributes } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Segmented from '../src/components/Segmented'

vi.mock('motion/react', () => ({
  motion: { span: ({ className }: HTMLAttributes<HTMLSpanElement>) => <span className={className} /> },
}))
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let root: Root
let host: HTMLDivElement
beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

const options = [
  { value: 'family', label: 'Family' },
  { value: 'friends', label: 'Friends' },
  { value: 'after-dark', label: 'After dark' },
]
const radios = () => Array.from(host.querySelectorAll<HTMLButtonElement>('[role="radio"]'))
const tabbable = () => radios().filter((button) => button.tabIndex === 0)

function Controlled({ initial = 'friends', onChange = () => {} }: { initial?: string; onChange?: (value: string) => void }) {
  const [value, setValue] = useState(initial)
  return <Segmented options={options} value={value} label="Content" onChange={(next) => { setValue(next); onChange(next) }} />
}
function press(index: number, key: string, modifiers: KeyboardEventInit = {}) {
  const button = radios()[index]
  button.focus()
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers })
  act(() => button.dispatchEvent(event))
  return event
}
function expectSelected(index: number) {
  expect(radios().map((button) => button.getAttribute('aria-checked'))).toEqual(options.map((_, i) => String(i === index)))
  expect(tabbable()).toEqual([radios()[index]])
  expect(document.activeElement).toBe(radios()[index])
}

describe('Segmented keyboard navigation', () => {
  it('puts only the selected option in the normal tab order', () => {
    act(() => root.render(<Controlled />))
    expect(tabbable()).toEqual([radios()[1]])
    expect(radios().map((button) => button.textContent)).toEqual(['Family', 'Friends', 'After dark'])
    expect(host.querySelector('[role="radiogroup"]')?.getAttribute('aria-label')).toBe('Content')
  })

  for (const [key, expected] of [['ArrowRight', 2], ['ArrowDown', 2], ['ArrowLeft', 0], ['ArrowUp', 0]] as const) {
    it(`${key} moves focus and selection together`, () => {
      const change = vi.fn()
      act(() => root.render(<Controlled onChange={change} />))
      expect(press(1, key).defaultPrevented).toBe(true)
      expectSelected(expected)
      expect(change).toHaveBeenCalledExactlyOnceWith(options[expected].value)
    })
  }

  it('wraps arrow navigation at both ends', () => {
    act(() => root.render(<Controlled initial="family" />))
    press(0, 'ArrowLeft')
    expectSelected(2)
    press(2, 'ArrowRight')
    expectSelected(0)
    press(0, 'ArrowUp')
    expectSelected(2)
    press(2, 'ArrowDown')
    expectSelected(0)
  })

  it('uses Home and End to select and focus the first and last options', () => {
    act(() => root.render(<Controlled />))
    expect(press(1, 'Home').defaultPrevented).toBe(true)
    expectSelected(0)
    expect(press(0, 'End').defaultPrevented).toBe(true)
    expectSelected(2)
  })

  it('preserves pointer selection and moves the single tab stop to the clicked option', () => {
    const change = vi.fn()
    act(() => root.render(<Controlled onChange={change} />))
    act(() => radios()[2].click())
    expect(tabbable()).toEqual([radios()[2]])
    expect(radios()[2].getAttribute('aria-checked')).toBe('true')
    expect(change).toHaveBeenCalledExactlyOnceWith('after-dark')
  })

  it('allows normal Tab traversal without changing the selection', () => {
    const change = vi.fn()
    act(() => root.render(<Controlled onChange={change} />))
    expect(press(1, 'Tab').defaultPrevented).toBe(false)
    expect(press(1, 'Tab', { shiftKey: true }).defaultPrevented).toBe(false)
    expect(change).not.toHaveBeenCalled()
    expect(tabbable()).toEqual([radios()[1]])
  })

  it('leaves modified arrows and unrelated keys alone', () => {
    const change = vi.fn()
    act(() => root.render(<Controlled onChange={change} />))
    for (const modifiers of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
      expect(press(1, 'ArrowRight', modifiers).defaultPrevented).toBe(false)
    }
    expect(press(1, 'a').defaultPrevented).toBe(false)
    expect(change).not.toHaveBeenCalled()
  })

  it('uses the first tab stop for a missing value without pretending it is selected', () => {
    const change = vi.fn()
    act(() => root.render(<Controlled initial="missing" onChange={change} />))
    expect(tabbable()).toEqual([radios()[0]])
    expect(radios().every((button) => button.getAttribute('aria-checked') === 'false')).toBe(true)
    expect(change).not.toHaveBeenCalled()
    press(0, 'Home')
    expectSelected(0)
    expect(change).toHaveBeenCalledExactlyOnceWith('family')
  })

  it('handles empty options and updates safely when options are replaced or reordered', () => {
    const change = vi.fn()
    const render = (items: typeof options, value: string) => act(() => root.render(
      <Segmented options={items} value={value} onChange={change} label="Content" />,
    ))
    render([], 'missing')
    expect(tabbable()).toHaveLength(0)
    render(options, 'friends')
    expect(tabbable()).toEqual([radios()[1]])
    render([options[2], options[0]], 'friends')
    expect(tabbable()).toEqual([radios()[0]])
    press(0, 'End')
    expect(document.activeElement).toBe(radios()[1])
    expect(change).toHaveBeenLastCalledWith('family')
    render([options[2], options[0]], 'family')
    expect(tabbable()).toEqual([radios()[1]])
  })

  it('handles a single option without redundant selection updates', () => {
    const change = vi.fn()
    act(() => root.render(<Segmented options={[options[0]]} value="family" onChange={change} label="Content" />))
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']) {
      expect(press(0, key).defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(radios()[0])
      expect(tabbable()).toEqual([radios()[0]])
    }
    expect(change).not.toHaveBeenCalled()
  })

  it('preserves numeric option values when navigating', () => {
    const change = vi.fn()
    act(() => root.render(<Segmented options={[5, 10, 15].map((value) => ({ value, label: String(value) }))}
      value={10} onChange={change} label="Rounds" />))
    press(1, 'End')
    expect(change).toHaveBeenCalledExactlyOnceWith(15)
    expect(document.activeElement).toBe(radios()[2])
  })
})
