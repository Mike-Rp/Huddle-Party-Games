import { StrictMode, act, type HTMLAttributes, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import HoldReveal from '../src/components/HoldReveal'

vi.mock('@/lib/store', () => ({ useStore: () => ({ haptics: false }) }))
vi.mock('motion/react', async () => {
  const { createElement, forwardRef } = await import('react')
  type Props = HTMLAttributes<HTMLElement> & {
    initial?: unknown; animate?: { filter?: string }; exit?: unknown; transition?: unknown; whileTap?: unknown
  }
  const mock = (tag: 'div' | 'span' | 'button' | 'a') => forwardRef<HTMLElement, Props>(function Mock(props, ref) {
    const { initial, animate, exit, transition, whileTap, ...dom } = props
    return createElement(tag, { ...dom, ref, style: { ...dom.style, filter: animate?.filter } })
  })
  return {
    AnimatePresence: ({ children }: { children: ReactNode }) => children,
    motion: { div: mock('div'), span: mock('span'), button: mock('button'), a: mock('a') },
    useReducedMotion: () => false,
  }
})
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let root: Root
let host: HTMLDivElement
const captureDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'setPointerCapture')

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', { configurable: true, value: vi.fn() })
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  document.querySelectorAll('[data-test-external]').forEach((node) => node.remove())
  if (captureDescriptor) Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', captureDescriptor)
  else Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture')
  vi.restoreAllMocks()
})

function render({ spaceHold = false, contentKey = 1, onReveal = vi.fn(), strict = false }: {
  spaceHold?: boolean; contentKey?: number; onReveal?: () => void; strict?: boolean
} = {}) {
  const card = <HoldReveal from="#FF5A4E" to="#FF9A62" spaceHold={spaceHold} contentKey={contentKey} onReveal={onReveal}>
    <span data-testid="secret">Secret {contentKey}</span>
  </HoldReveal>
  act(() => root.render(strict ? <StrictMode>{card}</StrictMode> : card))
  return onReveal
}
const button = () => host.querySelector<HTMLButtonElement>('button')!
function expectHeld(held: boolean) {
  const content = host.querySelector('[data-testid="secret"]')!.parentElement!
  expect(content.getAttribute('aria-hidden')).toBe(String(!held))
  expect(content.style.filter).toBe(held ? 'blur(0px)' : 'blur(16px)')
  expect(button().textContent).toContain(held ? 'Release to hide' : 'Hold to reveal')
}
function pointer(type: string, target: EventTarget = button(), pointerId = 1, init: PointerEventInit = {}) {
  act(() => target.dispatchEvent(new PointerEvent(type, { pointerId, button: 0, isPrimary: true, bubbles: true, ...init })))
}
function key(type: 'keydown' | 'keyup', target: EventTarget = document.body, code = 'Space', init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent(type, { code, key: code === 'Space' ? ' ' : code, bubbles: true, cancelable: true, ...init })
  act(() => target.dispatchEvent(event))
  return event
}
function external(tag: string, attributes: Record<string, string> = {}) {
  const node = document.createElement(tag)
  node.setAttribute('data-test-external', '')
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value)
  document.body.append(node)
  return node
}

describe('HoldReveal interruption handling', () => {
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    it(`hides on ${event} and reveals once per pointer hold`, () => {
      const reveal = render()
      pointer('pointerdown')
      pointer('pointerdown')
      expectHeld(true)
      expect(reveal).toHaveBeenCalledTimes(1)
      pointer(event)
      expectHeld(false)
      pointer('pointerdown')
      expect(reveal).toHaveBeenCalledTimes(2)
    })
  }

  it('ignores secondary pointers and unrelated releases', () => {
    const reveal = render()
    pointer('pointerdown', button(), 1, { button: 2 })
    pointer('pointerdown', button(), 2, { isPrimary: false })
    expectHeld(false)
    expect(reveal).not.toHaveBeenCalled()
    pointer('pointerdown')
    pointer('pointerup', window, 2)
    key('keyup')
    expectHeld(true)
    pointer('pointerup', window)
    expectHeld(false)
  })

  it('handles capture failure and release outside the control', () => {
    render()
    vi.spyOn(HTMLElement.prototype, 'setPointerCapture').mockImplementation(() => { throw new Error('No capture') })
    expect(() => pointer('pointerdown')).not.toThrow()
    expectHeld(true)
    pointer('pointerup', window)
    expectHeld(false)
  })

  for (const spaceHold of [false, true]) {
    for (const code of ['Space', 'Enter']) {
      it(`supports local ${code} holds with global Space ${spaceHold ? 'enabled' : 'disabled'}`, () => {
        const reveal = render({ spaceHold })
        button().focus()
        key('keydown', button(), code)
        key('keydown', button(), code, { repeat: true })
        expectHeld(true)
        expect(reveal).toHaveBeenCalledTimes(1)
        key('keyup', window, code)
        expectHeld(false)
        key('keydown', button(), code)
        expect(reveal).toHaveBeenCalledTimes(2)
      })
    }
  }

  for (const interruption of ['blur', 'pagehide', 'visibilitychange']) {
    it(`hides pointer holds on ${interruption} without needing the global shortcut`, () => {
      render()
      pointer('pointerdown')
      if (interruption === 'visibilitychange') vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
      act(() => (interruption === 'visibilitychange' ? document : window).dispatchEvent(new Event(interruption)))
      expectHeld(false)
    })
  }

  it('hides after the reveal control loses focus', () => {
    render()
    button().focus()
    pointer('pointerdown')
    act(() => external('button').focus())
    expectHeld(false)
  })

  it('hides replaced content and ignores the old held key repeating', () => {
    const reveal = render({ spaceHold: true })
    key('keydown')
    expectHeld(true)
    render({ contentKey: 2, spaceHold: true, onReveal: reveal })
    expectHeld(false)
    key('keydown', document.body, 'Space', { repeat: true })
    expectHeld(false)
    expect(reveal).toHaveBeenCalledTimes(1)
    key('keyup')
    key('keydown')
    expectHeld(true)
    expect(reveal).toHaveBeenCalledTimes(2)
  })

  it('uses the latest reveal callback without restarting a hold on rerender', () => {
    const first = render()
    pointer('pointerdown')
    const second = vi.fn()
    render({ onReveal: second })
    expectHeld(true)
    pointer('pointerup')
    pointer('pointerdown')
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('marks the hold active before invoking a callback that triggers another input', () => {
    const reveal = vi.fn(() => {
      button().dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, button: 0, isPrimary: true, bubbles: true }))
    })
    render({ onReveal: reveal })
    pointer('pointerdown')
    expectHeld(true)
    expect(reveal).toHaveBeenCalledTimes(1)
  })
})

describe('HoldReveal global Space shortcut', () => {
  it('reveals from a noninteractive page target and releases once', () => {
    const reveal = render({ spaceHold: true })
    expect(key('keydown').defaultPrevented).toBe(true)
    key('keydown', document.body, 'Space', { repeat: true })
    expectHeld(true)
    expect(reveal).toHaveBeenCalledTimes(1)
    key('keyup')
    expectHeld(false)
  })

  for (const [tag, attributes] of [
    ['input', {}], ['textarea', {}], ['select', {}], ['button', {}], ['a', { href: '#test' }],
    ['summary', {}], ['div', { contenteditable: 'true' }], ['div', { role: 'switch', tabindex: '0' }],
  ] as [string, Record<string, string>][]) {
    it(`does not consume Space on ${tag} ${JSON.stringify(attributes)}`, () => {
      const reveal = render({ spaceHold: true })
      const target = external(tag, attributes)
      const child = tag === 'div' || tag === 'a' || tag === 'button' ? target.appendChild(document.createElement('span')) : target
      expect(key('keydown', child).defaultPrevented).toBe(false)
      expectHeld(false)
      expect(reveal).not.toHaveBeenCalled()
    })
  }

  it('respects prevented events and modified keyboard shortcuts', () => {
    const reveal = render({ spaceHold: true })
    for (const modifiers of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
      expect(key('keydown', document.body, 'Space', modifiers).defaultPrevented).toBe(false)
    }
    const event = new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true })
    event.preventDefault()
    act(() => document.body.dispatchEvent(event))
    expectHeld(false)
    expect(reveal).not.toHaveBeenCalled()
  })

  it('does not reveal behind ARIA or native open dialogs', () => {
    const reveal = render({ spaceHold: true })
    for (const [tag, attrs] of [['div', { role: 'dialog', 'aria-modal': 'true' }], ['dialog', { open: '' }]] as [string, Record<string, string>][]) {
      const modal = external(tag, attrs)
      expect(key('keydown').defaultPrevented).toBe(false)
      key('keydown', button())
      pointer('pointerdown')
      expectHeld(false)
      expect(reveal).not.toHaveBeenCalled()
      modal.remove()
    }
  })

  it('hides an active hold when a modal appears without moving focus', async () => {
    render({ spaceHold: true })
    key('keydown')
    expectHeld(true)
    await act(async () => { external('div', { role: 'dialog', 'aria-modal': 'true' }) })
    expectHeld(false)
  })

  it('allows deliberate local holds inside a modal while blocking its global shortcut', () => {
    const reveal = render({ spaceHold: true })
    const modal = external('div', { role: 'dialog', 'aria-modal': 'true' })
    modal.append(host)
    key('keydown', modal)
    expectHeld(false)
    pointer('pointerdown')
    expectHeld(true)
    pointer('pointerup')
    button().focus()
    key('keydown', button())
    expectHeld(true)
    expect(reveal).toHaveBeenCalledTimes(2)
  })

  it('hides global holds on focus changes, shortcut disabling, and other key presses', () => {
    const reveal = render({ spaceHold: true })
    key('keydown')
    act(() => external('button').focus())
    expectHeld(false)
    key('keydown')
    expectHeld(true)
    key('keydown', document.body, 'Tab')
    expectHeld(false)
    key('keydown')
    render({ spaceHold: false, onReveal: reveal })
    expectHeld(false)
  })

  it('does not restart interrupted keyboard holds from repeat events', () => {
    const reveal = render({ spaceHold: true })
    key('keydown')
    act(() => window.dispatchEvent(new Event('blur')))
    expectHeld(false)
    key('keydown', document.body, 'Space', { repeat: true })
    expectHeld(false)
    expect(reveal).toHaveBeenCalledTimes(1)
  })

  it('removes global listeners on unmount and survives Strict Mode remounts', () => {
    const reveal = vi.fn()
    for (let cycle = 0; cycle < 3; cycle++) {
      render({ spaceHold: true, onReveal: reveal, strict: true })
      key('keydown')
      expectHeld(true)
      expect(reveal).toHaveBeenCalledTimes(cycle + 1)
      act(() => root.render(null))
      key('keydown')
      expect(reveal).toHaveBeenCalledTimes(cycle + 1)
    }
  })
})
