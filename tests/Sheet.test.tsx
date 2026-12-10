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

type StackOptions = {
  lowerOpen?: boolean
  upperOpen?: boolean
  lowerMounted?: boolean
  upperMounted?: boolean
  lowerClose?: () => void
  upperClose?: () => void
  strict?: boolean
}

function renderStack({ lowerOpen = true, upperOpen = true, lowerMounted = true,
  upperMounted = true, lowerClose, upperClose, strict = false }: StackOptions = {}) {
  const sheets = <>
    {lowerMounted && <Sheet key="lower" open={lowerOpen} onClose={lowerClose} label="Lower sheet">
      <button id="lower-first">Lower first</button><button id="lower-last">Lower last</button>
    </Sheet>}
    {upperMounted && <Sheet key="upper" open={upperOpen} onClose={upperClose} label="Upper sheet">
      <button id="upper-first">Upper first</button><button id="upper-last">Upper last</button>
    </Sheet>}
  </>
  act(() => root.render(strict ? <StrictMode>{sheets}</StrictMode> : sheets))
}

function escape() {
  act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })))
}

describe('Overlapping sheets', () => {
  it('keeps scrolling locked when the upper sheet closes and restores the original overflow last', () => {
    document.body.style.overflow = 'scroll'
    renderStack({ upperOpen: false })
    element('lower-last').focus()
    renderStack()
    expect(document.activeElement).toBe(element('upper-first'))
    renderStack({ upperOpen: false })
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.activeElement).toBe(element('lower-last'))
    renderStack({ lowerOpen: false, upperOpen: false })
    expect(document.body.style.overflow).toBe('scroll')
    expect(document.activeElement).toBe(opener)
  })

  it('keeps scrolling and focus in the upper sheet when the lower sheet closes first', () => {
    renderStack({ upperOpen: false })
    renderStack()
    element('upper-last').focus()
    renderStack({ lowerOpen: false })
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.activeElement).toBe(element('upper-last'))
    renderStack({ lowerOpen: false, upperOpen: false })
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(opener)
  })

  it('dispatches Escape to exactly the topmost dismissible sheet', () => {
    const lowerClose = vi.fn()
    const upperClose = vi.fn()
    renderStack({ lowerClose, upperClose })
    escape()
    expect(upperClose).toHaveBeenCalledTimes(1)
    expect(lowerClose).not.toHaveBeenCalled()
    renderStack({ upperOpen: false, lowerClose, upperClose })
    escape()
    expect(lowerClose).toHaveBeenCalledTimes(1)
    expect(upperClose).toHaveBeenCalledTimes(1)
  })

  it('skips non-dismissible sheets when finding the topmost dismissible sheet', () => {
    const lowerClose = vi.fn()
    renderStack({ lowerClose })
    escape()
    expect(lowerClose).toHaveBeenCalledTimes(1)
    renderStack({ lowerOpen: false })
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.activeElement).toBe(element('upper-first'))
    expect(() => escape()).not.toThrow()
  })

  it('keeps Tab and Shift+Tab inside the upper sheet and resumes the lower trap on close', () => {
    renderStack()
    tab(true)
    expect(document.activeElement).toBe(element('upper-last'))
    tab()
    expect(document.activeElement).toBe(element('upper-first'))
    renderStack({ upperOpen: false })
    element('lower-first').focus()
    tab(true)
    expect(document.activeElement).toBe(element('lower-last'))
  })

  it('updates callbacks without promoting lower sheets or disturbing focus', () => {
    const oldLower = vi.fn()
    const newLower = vi.fn()
    const oldUpper = vi.fn()
    const newUpper = vi.fn()
    renderStack({ lowerClose: oldLower, upperClose: oldUpper })
    element('upper-last').focus()
    renderStack({ lowerClose: newLower, upperClose: newUpper })
    expect(document.activeElement).toBe(element('upper-last'))
    expect(document.body.style.overflow).toBe('hidden')
    escape()
    expect(newUpper).toHaveBeenCalledTimes(1)
    expect(oldUpper).not.toHaveBeenCalled()
    expect(oldLower).not.toHaveBeenCalled()
    expect(newLower).not.toHaveBeenCalled()
  })

  it('allows only the top backdrop to dismiss its sheet', () => {
    const lowerClose = vi.fn()
    const upperClose = vi.fn()
    renderStack({ lowerClose, upperClose })
    const backdrops = host.querySelectorAll<HTMLElement>('.absolute')
    act(() => backdrops[0].click())
    expect(lowerClose).not.toHaveBeenCalled()
    act(() => backdrops[1].click())
    expect(upperClose).toHaveBeenCalledTimes(1)
  })

  it('cleans up out-of-order unmounts without losing the original overflow priority', () => {
    const lowerClose = vi.fn()
    const upperClose = vi.fn()
    document.body.style.setProperty('overflow', 'auto', 'important')
    renderStack({ lowerClose, upperClose })
    renderStack({ lowerMounted: false, lowerClose, upperClose })
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.activeElement).toBe(element('upper-first'))
    act(() => root.render(null))
    expect(document.body.style.overflow).toBe('auto')
    expect(document.body.style.getPropertyPriority('overflow')).toBe('important')
    expect(document.activeElement).toBe(opener)
    escape()
    expect(lowerClose).not.toHaveBeenCalled()
    expect(upperClose).not.toHaveBeenCalled()
    expect(tab().defaultPrevented).toBe(false)
  })

  it('survives Strict Mode replay and repeated simultaneous mounts and unmounts', () => {
    document.body.style.overflow = 'clip'
    for (let cycle = 0; cycle < 3; cycle++) {
      const lowerClose = vi.fn()
      const upperClose = vi.fn()
      renderStack({ lowerClose, upperClose, strict: true })
      expect(document.body.style.overflow).toBe('hidden')
      expect(document.activeElement).toBe(element('upper-first'))
      tab(true)
      expect(document.activeElement).toBe(element('upper-last'))
      escape()
      expect(upperClose).toHaveBeenCalledTimes(1)
      expect(lowerClose).not.toHaveBeenCalled()
      act(() => root.render(null))
      expect(document.body.style.overflow).toBe('clip')
      expect(document.activeElement).toBe(opener)
      escape()
      expect(upperClose).toHaveBeenCalledTimes(1)
    }
  })

  it('installs one shared Escape listener and removes it after the final sheet closes', () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    renderStack()
    const keyAdds = add.mock.calls.filter(([type]) => type === 'keydown')
    expect(keyAdds).toHaveLength(1)
    renderStack({ upperOpen: false })
    expect(remove.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(0)
    renderStack({ lowerOpen: false, upperOpen: false })
    const keyRemoves = remove.mock.calls.filter(([type]) => type === 'keydown')
    expect(keyRemoves).toHaveLength(1)
    expect(keyRemoves[0][1]).toBe(keyAdds[0][1])
  })
})
