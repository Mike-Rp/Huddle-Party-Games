import { act, useState, type HTMLAttributes } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import userEvent from '@testing-library/user-event'
import { computeAccessibleName } from 'dom-accessibility-api'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Toggle from '../src/components/Toggle'

vi.mock('motion/react', () => ({
  motion: { span: ({ className, style }: HTMLAttributes<HTMLSpanElement>) => <span className={className} style={style} /> },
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

function Controlled({ showLabel, disabled = false, initial = false, onChange }: {
  showLabel: boolean; disabled?: boolean; initial?: boolean; onChange: (value: boolean) => void
}) {
  const [checked, setChecked] = useState(initial)
  return <Toggle checked={checked} onChange={(next) => { setChecked(next); onChange(next) }}
    label="Sound effects" showLabel={showLabel} disabled={disabled} />
}
const control = () => host.querySelector<HTMLButtonElement>('[role="switch"]')!

for (const showLabel of [true, false]) {
  describe(`Toggle with ${showLabel ? 'visible' : 'hidden'} label`, () => {
    it('has exactly the supplied accessible name and reports its checked state', () => {
      act(() => root.render(<Toggle checked={false} onChange={() => {}} label="Sound effects" showLabel={showLabel} />))
      expect(computeAccessibleName(control())).toBe('Sound effects')
      expect(control().getAttribute('aria-checked')).toBe('false')
      if (showLabel) {
        expect(control().hasAttribute('aria-label')).toBe(false)
        const label = document.getElementById(control().getAttribute('aria-labelledby')!)
        expect(label?.textContent).toBe('Sound effects')
      } else {
        expect(control().hasAttribute('aria-labelledby')).toBe(false)
        expect(control().getAttribute('aria-label')).toBe('Sound effects')
      }
      expect(host.textContent).toBe(showLabel ? 'Sound effects' : '')
      act(() => root.render(<Toggle checked onChange={() => {}} label="Sound effects" showLabel={showLabel} />))
      expect(control().getAttribute('aria-checked')).toBe('true')
      expect(computeAccessibleName(control())).toBe('Sound effects')
    })

    for (const [name, key] of [['Space', '[Space]'], ['Enter', '[Enter]']] as const) {
      it(`${name} activates once and toggles in both directions`, async () => {
        const change = vi.fn()
        const user = userEvent.setup()
        act(() => root.render(<Controlled showLabel={showLabel} onChange={change} />))
        await act(async () => user.tab())
        expect(document.activeElement).toBe(control())
        await act(async () => user.keyboard(key))
        expect(change).toHaveBeenCalledExactlyOnceWith(true)
        expect(control().getAttribute('aria-checked')).toBe('true')
        await act(async () => user.keyboard(key))
        expect(change.mock.calls).toEqual([[true], [false]])
        expect(control().getAttribute('aria-checked')).toBe('false')
      })
    }

    it('preserves pointer activation without duplicate callbacks', async () => {
      const change = vi.fn()
      const user = userEvent.setup()
      act(() => root.render(<Controlled showLabel={showLabel} onChange={change} />))
      await act(async () => user.click(control()))
      expect(change).toHaveBeenCalledExactlyOnceWith(true)
      expect(control().getAttribute('aria-checked')).toBe('true')
    })

    it('keeps disabled switches named and checked but rejects clicks and keyboard activation', async () => {
      const change = vi.fn()
      const user = userEvent.setup()
      act(() => root.render(<Controlled showLabel={showLabel} disabled initial onChange={change} />))
      expect(control().disabled).toBe(true)
      expect(control().getAttribute('aria-checked')).toBe('true')
      expect(computeAccessibleName(control())).toBe('Sound effects')
      await act(async () => user.click(control()))
      await act(async () => user.tab())
      expect(document.activeElement).not.toBe(control())
      await act(async () => user.keyboard('[Space][Enter]'))
      expect(change).not.toHaveBeenCalled()
      expect(control().getAttribute('aria-checked')).toBe('true')
    })
  })
}

it('preserves visible-label click activation', async () => {
  const change = vi.fn()
  const user = userEvent.setup()
  act(() => root.render(<Controlled showLabel onChange={change} />))
  const label = document.getElementById(control().getAttribute('aria-labelledby')!)!
  await act(async () => user.click(label))
  expect(change).toHaveBeenCalledExactlyOnceWith(true)
})

it('keeps independent names for multiple switches and updates names when label mode changes', () => {
  act(() => root.render(<>
    <Toggle checked={false} onChange={() => {}} label="Sound" />
    <Toggle checked onChange={() => {}} label="Haptics" />
  </>))
  const switches = Array.from(host.querySelectorAll('[role="switch"]'))
  expect(switches.map((button) => computeAccessibleName(button))).toEqual(['Sound', 'Haptics'])
  expect(new Set(switches.map((button) => button.getAttribute('aria-labelledby'))).size).toBe(2)
  act(() => root.render(<Toggle checked={false} onChange={() => {}} label="New label" showLabel={false} />))
  expect(computeAccessibleName(control())).toBe('New label')
  expect(control().hasAttribute('aria-labelledby')).toBe(false)
  act(() => root.render(<Toggle checked={false} onChange={() => {}} label="Visible again" />))
  expect(computeAccessibleName(control())).toBe('Visible again')
  expect(control().hasAttribute('aria-label')).toBe(false)
})
