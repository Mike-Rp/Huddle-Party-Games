import { StrictMode, act, type HTMLAttributes, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Sheet from '../src/components/Sheet'

vi.mock('@/lib/store', () => ({ useMediaQuery: () => false }))
// Keep the real Sheet effects and DOM, without waiting for decorative animations.
vi.mock('motion/react', async () => {
  const { forwardRef } = await import('react')
  const Div = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Div(props, ref) {
    return <div ref={ref} role={props.role} tabIndex={props.tabIndex} aria-modal={props['aria-modal']}
      aria-label={props['aria-label']} className={props.className} style={props.style} onClick={props.onClick}>
      {props.children}
    </div>
  })
  return {
    AnimatePresence: ({ children }: { children: ReactNode }) => children,
    motion: { div: Div },
    useReducedMotion: () => false,
  }
})

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root
let host: HTMLDivElement
let opener: HTMLButtonElement

beforeEach(() => {
  // jsdom has no layout: model visible boxes while respecting hidden ancestors.
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function (this: HTMLElement) {
    let element: HTMLElement | null = this
    while (element) {
      if (getComputedStyle(element).display === 'none' || element.hidden) return [] as unknown as DOMRectList
      element = element.parentElement
    }
    return [{}] as unknown as DOMRectList
  })
  opener = document.createElement('button')
  opener.textContent = 'Open sheet'
  host = document.createElement('div')
  document.body.append(opener, host)
  opener.focus()
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  document.body.replaceChildren()
  document.body.style.overflow = ''
  vi.restoreAllMocks()
})

function render(open: boolean, children: ReactNode, onClose?: () => void, strict = false) {
  const sheet = <Sheet open={open} onClose={onClose} label="Test sheet">{children}</Sheet>
  act(() => root.render(strict ? <StrictMode>{sheet}</StrictMode> : sheet))
}

function tab(shiftKey = false) {
  const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true })
  act(() => document.activeElement?.dispatchEvent(event))
  return event
}

const controls = <><button id="first">First</button><input aria-label="Name" /><button id="last">Last</button></>
const element = (id: string) => document.getElementById(id)!

describe('Sheet keyboard focus', () => {
  it('focuses the first available control and restores the opener on close', () => {
    render(false, controls)
    expect(document.activeElement).toBe(opener)
    render(true, controls)
    expect(document.activeElement).toBe(element('first'))
    render(false, controls)
    expect(document.activeElement).toBe(opener)
    expect(tab().defaultPrevented).toBe(false)
  })

  it('wraps Tab from the last control and Shift+Tab from the first', () => {
    render(true, controls)
    element('last').focus()
    expect(tab().defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(element('first'))
    expect(tab(true).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(element('last'))
    element('first').focus()
    expect(tab().defaultPrevented).toBe(false)
  })

  it('keeps both Tab directions inside a single-control dialog', () => {
    render(true, <button id="only">Only</button>)
    for (const shift of [false, true]) {
      expect(tab(shift).defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(element('only'))
    }
  })

  it('focuses an empty dialog and traps both Tab directions on the container', () => {
    render(true, <p>Instructions</p>)
    const dialog = host.querySelector('[role="dialog"]')
    expect(document.activeElement).toBe(dialog)
    expect(dialog?.getAttribute('tabindex')).toBe('-1')
    expect(tab().defaultPrevented).toBe(true)
    expect(tab(true).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(dialog)
  })

  it('ignores disabled, hidden, inert, and negative-tabindex controls', () => {
    render(true, <>
      <button disabled>Disabled</button>
      <fieldset disabled><button>Disabled by fieldset</button></fieldset>
      <div hidden><button>Hidden ancestor</button></div>
      <div style={{ display: 'none' }}><button>Display none</button></div>
      <button style={{ visibility: 'hidden' }}>Invisible</button>
      <div inert><button>Inert</button></div>
      <button tabIndex={-1}>Programmatic only</button>
      {controls}
    </>)
    expect(document.activeElement).toBe(element('first'))
    tab(true)
    expect(document.activeElement).toBe(element('last'))
  })

  it('recomputes focusable controls after children change', () => {
    render(true, controls)
    render(true, <button id="replacement">Replacement</button>)
    expect(tab().defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(element('replacement'))
    render(true, <p>No controls left</p>)
    tab()
    expect(document.activeElement).toBe(host.querySelector('[role="dialog"]'))
  })

  it('recovers focus from outside the dialog in either Tab direction', () => {
    render(true, controls)
    opener.focus()
    tab()
    expect(document.activeElement).toBe(element('first'))
    opener.focus()
    tab(true)
    expect(document.activeElement).toBe(element('last'))
  })

  it('does not reset focus when the close callback changes', () => {
    render(true, controls, () => {})
    element('last').focus()
    render(true, controls, () => {})
    expect(document.activeElement).toBe(element('last'))
    render(false, controls)
    expect(document.activeElement).toBe(opener)
  })

  it('keeps Tab inside when focus starts on a programmatic-only element', () => {
    render(true, <><p id="description" tabIndex={-1}>Description</p>{controls}</>)
    element('description').focus()
    expect(tab().defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(element('first'))
    element('description').focus()
    tab(true)
    expect(document.activeElement).toBe(element('last'))
  })

  it('respects positive tabindex order when wrapping', () => {
    render(true, <>
      <button id="normal">Normal</button>
      <button id="second" tabIndex={2}>Second</button>
      <button id="priority" tabIndex={1}>Priority</button>
    </>)
    expect(document.activeElement).toBe(element('priority'))
    tab(true)
    expect(document.activeElement).toBe(element('normal'))
    tab()
    expect(document.activeElement).toBe(element('priority'))
  })

  it('cleans up across repeated opens and Strict Mode effect replay', () => {
    for (let cycle = 0; cycle < 3; cycle++) {
      render(true, controls, undefined, true)
      expect(document.activeElement).toBe(element('first'))
      tab(true)
      expect(document.activeElement).toBe(element('last'))
      render(false, controls, undefined, true)
      expect(document.activeElement).toBe(opener)
      expect(tab().defaultPrevented).toBe(false)
    }
  })

  it('restores focus on unmount and tolerates a removed opener', () => {
    render(true, controls)
    act(() => root.render(null))
    expect(document.activeElement).toBe(opener)
    render(true, controls)
    opener.remove()
    const focus = vi.spyOn(opener, 'focus')
    expect(() => render(false, controls)).not.toThrow()
    expect(focus).not.toHaveBeenCalled()
  })

  it('retains Escape dismissal, backdrop dismissal, and body scroll restoration', () => {
    const close = vi.fn()
    document.body.style.overflow = 'auto'
    render(true, controls, close)
    expect(document.body.style.overflow).toBe('hidden')
    act(() => element('first').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    expect(close).toHaveBeenCalledTimes(1)
    act(() => (host.querySelector('.absolute') as HTMLElement).click())
    expect(close).toHaveBeenCalledTimes(2)
    render(false, controls, close)
    expect(document.body.style.overflow).toBe('auto')
  })

  it('traps focus without a dismiss callback', () => {
    render(true, controls)
    expect(() => act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))).not.toThrow()
    expect(host.querySelector('[role="dialog"]')).not.toBeNull()
    tab(true)
    expect(document.activeElement).toBe(element('last'))
  })
})
